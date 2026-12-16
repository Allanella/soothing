import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import pool from '@/lib/db'
import { createAdminToken, setAdminCookie, type AdminSession } from '@/lib/auth'

async function authenticateWithDatabase(email: string, password: string): Promise<AdminSession | null> {
  try {
    const [rows]: any = await pool.query('SELECT * FROM admins WHERE email = ? LIMIT 1', [email])
    if (!rows || rows.length === 0) return null
    const admin = rows[0]
    const passwordMatch = await bcrypt.compare(password, admin.password)
    if (!passwordMatch) return null
    return {
      id: admin.id,
      email: admin.email,
      name: admin.name || 'Studio Admin',
    }
  } catch {
    return null
  }
}

function readEnvSecret(value?: string) {
  if (!value) return ''
  let v = value.trim()
  if (
    (v.startsWith('"') && v.endsWith('"')) ||
    (v.startsWith("'") && v.endsWith("'"))
  ) {
    v = v.slice(1, -1)
  }
  return v
}

async function authenticateWithEnv(email: string, password: string): Promise<AdminSession | null> {
  const envEmail = readEnvSecret(process.env.ADMIN_EMAIL)
  const envPassword = readEnvSecret(process.env.ADMIN_PASSWORD)
  if (!envEmail || !envPassword) return null
  if (email.trim().toLowerCase() !== envEmail.toLowerCase()) return null
  if (password !== envPassword) return null
  return {
    id: 'env-admin',
    email: envEmail,
    name: readEnvSecret(process.env.ADMIN_NAME) || 'Studio Admin',
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null)
    if (!body?.email || !body?.password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 })
    }

    const email = String(body.email).trim()
    const password = String(body.password)

    // Prefer .env / Vercel studio credentials, then Hostinger admins table.
    const admin =
      (await authenticateWithEnv(email, password)) ||
      (await authenticateWithDatabase(email, password))

    if (!admin) {
      const envConfigured = Boolean(
        readEnvSecret(process.env.ADMIN_EMAIL) && readEnvSecret(process.env.ADMIN_PASSWORD)
      )
      if (!envConfigured) {
        return NextResponse.json(
          {
            error:
              'Studio login is not configured on the live server. In Vercel → Settings → Environment Variables, add ADMIN_EMAIL and ADMIN_PASSWORD, then Redeploy.',
          },
          { status: 401 }
        )
      }
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    const token = await createAdminToken(admin)
    const response = NextResponse.json({
      success: true,
      message: 'Logged in successfully',
      admin: { email: admin.email, name: admin.name },
    })
    setAdminCookie(response, token)
    return response
  } catch (error: any) {
    console.error('Login server error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
