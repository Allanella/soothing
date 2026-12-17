import { cookies } from 'next/headers'
import { SignJWT, jwtVerify, type JWTPayload } from 'jose'
import { NextResponse } from 'next/server'

export type AdminSession = {
  id: string | number
  email: string
  name: string
}

const COOKIE_NAME = 'admin_token'

function getJwtSecret() {
  let secret = process.env.JWT_SECRET || 'fallback_super_secret_key_change_me'
  secret = secret.trim()
  if (
    (secret.startsWith('"') && secret.endsWith('"')) ||
    (secret.startsWith("'") && secret.endsWith("'"))
  ) {
    secret = secret.slice(1, -1)
  }
  return new TextEncoder().encode(secret)
}

export async function createAdminToken(admin: AdminSession) {
  return new SignJWT({
    id: admin.id,
    email: admin.email,
    name: admin.name,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(getJwtSecret())
}

export function setAdminCookie(response: NextResponse, token: string) {
  response.cookies.set({
    name: COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24,
    path: '/',
  })
}

export function clearAdminCookie(response: NextResponse) {
  response.cookies.set({
    name: COOKIE_NAME,
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 0,
    path: '/',
  })
}

export async function verifyToken(token: string): Promise<AdminSession | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret())
    return sessionFromPayload(payload)
  } catch {
    return null
  }
}

function sessionFromPayload(payload: JWTPayload): AdminSession | null {
  if (!payload.email || typeof payload.email !== 'string') return null
  return {
    id: (payload.id as string | number) ?? 'admin',
    email: payload.email,
    name: typeof payload.name === 'string' ? payload.name : 'Studio Admin',
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const jar = await cookies()
  const token = jar.get(COOKIE_NAME)?.value
  if (!token) return null
  return verifyToken(token)
}

export async function requireAdmin() {
  const session = await getAdminSession()
  if (!session) {
    return { session: null, error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  }
  return { session, error: null }
}
