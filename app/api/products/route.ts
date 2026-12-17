import { NextResponse } from 'next/server'
import pool, { ensureSchema } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'

async function listProducts() {
  // Prefer Hostinger snake_case; fall back to camelCase if needed.
  try {
    const [rows] = await pool.query(`
      SELECT
        id,
        title,
        category,
        price,
        description,
        image_url AS imageUrl,
        image_url,
        created_at AS createdAt
      FROM products
      ORDER BY created_at DESC
    `)
    return rows
  } catch (error: any) {
    if (!String(error?.message || '').includes('Unknown column')) throw error
    const [rows] = await pool.query(`
      SELECT
        id,
        title,
        category,
        price,
        description,
        imageUrl,
        imageUrl AS image_url,
        createdAt
      FROM products
      ORDER BY createdAt DESC
    `)
    return rows
  }
}

async function insertProduct(values: {
  title: string
  category: string
  price: number
  imageUrl: string
  description: string
}) {
  const { title, category, price, imageUrl, description } = values
  try {
    const [result]: any = await pool.query(
      `
      INSERT INTO products (title, category, price, image_url, description, created_at)
      VALUES (?, ?, ?, ?, ?, NOW())
    `,
      [title, category, price, imageUrl, description]
    )
    return result
  } catch (error: any) {
    if (!String(error?.message || '').includes('Unknown column')) throw error
    const [result]: any = await pool.query(
      `
      INSERT INTO products (title, category, price, imageUrl, description, createdAt)
      VALUES (?, ?, ?, ?, ?, NOW())
    `,
      [title, category, price, imageUrl, description]
    )
    return result
  }
}

export async function GET() {
  try {
    await ensureSchema()
    const rows = await listProducts()
    return NextResponse.json(rows)
  } catch (error: any) {
    return NextResponse.json(
      {
        error: 'Failed to fetch products',
        message: error?.message,
        hint: 'Check Hostinger DB connection and that the products table exists.',
      },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  const { error } = await requireAdmin()
  if (error) return error

  try {
    await ensureSchema()
    const body = await request.json()
    const title = String(body.title || '').trim()
    const category = String(body.category || '').trim()
    const description = String(body.description ?? '').trim()
    const imageUrl = String(body.imageUrl ?? body.image_url ?? '').trim()
    const price = Number(body.price)

    if (!title || !category || !Number.isFinite(price)) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }
    if (price <= 0) {
      return NextResponse.json({ error: 'Price must be greater than 0' }, { status: 400 })
    }
    if (!imageUrl) {
      return NextResponse.json({ error: 'Please upload a product photo first' }, { status: 400 })
    }

    const result = await insertProduct({ title, category, price, imageUrl, description })

    return NextResponse.json({
      success: true,
      id: result.insertId,
      product: { title, category, price, imageUrl, description },
    })
  } catch (error: any) {
    console.error('Product save failed:', error)
    return NextResponse.json(
      {
        error: 'Failed to save product',
        message: error?.message,
        code: error?.code,
        hint: 'If this keeps failing, confirm Vercel DB_* env vars and Redeploy.',
      },
      { status: 500 }
    )
  }
}
