import mysql from 'mysql2/promise'

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 15000,
  enableKeepAlive: true,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
})

let schemaReady: Promise<void> | null = null

export async function ensureSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      // Prefer Hostinger-style snake_case so it matches existing remote tables.
      await pool.query(`
        CREATE TABLE IF NOT EXISTS products (
          id INT AUTO_INCREMENT PRIMARY KEY,
          title VARCHAR(255) NOT NULL,
          category VARCHAR(120) NOT NULL DEFAULT 'Accessories',
          price DECIMAL(15, 2) NOT NULL DEFAULT 0,
          image_url TEXT,
          description TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
      `)
      await pool.query(`
        CREATE TABLE IF NOT EXISTS media (
          id INT AUTO_INCREMENT PRIMARY KEY,
          filename VARCHAR(255) NOT NULL,
          mimeType VARCHAR(120) NOT NULL DEFAULT 'image/jpeg',
          data LONGBLOB NOT NULL,
          createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `)
      await pool.query(`
        CREATE TABLE IF NOT EXISTS admins (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(120),
          email VARCHAR(255) NOT NULL UNIQUE,
          password VARCHAR(255) NOT NULL,
          createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `)
      await pool.query(`
        CREATE TABLE IF NOT EXISTS site_content (
          id INT AUTO_INCREMENT PRIMARY KEY,
          content_key VARCHAR(64) NOT NULL UNIQUE,
          content_json LONGTEXT NOT NULL,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
      `)
      // Existing Hostinger tables may still be varchar(255); widen safely.
      try {
        await pool.query('ALTER TABLE products MODIFY image_url TEXT NULL')
      } catch {
        // ignore
      }
      try {
        await pool.query('ALTER TABLE media MODIFY filename VARCHAR(255) NOT NULL')
      } catch {
        // ignore
      }
    })().catch((err) => {
      schemaReady = null
      throw err
    })
  }
  await schemaReady
}

export async function testDbConnection() {
  const connection = await pool.getConnection()
  try {
    await connection.ping()
    return true
  } finally {
    connection.release()
  }
}

export default pool
