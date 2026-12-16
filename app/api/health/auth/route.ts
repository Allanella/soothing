import { NextResponse } from 'next/server'

function present(value?: string) {
  if (!value) return false
  const v = value.trim()
  return v.length > 0
}

/**
 * Safe public diagnostics for login setup (no secrets returned).
 */
export async function GET() {
  const host = (process.env.DB_HOST || '').trim().toLowerCase()
  return NextResponse.json({
    adminEmailSet: present(process.env.ADMIN_EMAIL),
    adminPasswordSet: present(process.env.ADMIN_PASSWORD),
    jwtSecretSet: present(process.env.JWT_SECRET),
    dbHostSet: present(process.env.DB_HOST),
    dbHostLooksLocal: !host || host === 'localhost' || host === '127.0.0.1',
    tip: 'If adminEmailSet/adminPasswordSet are false, add them in Vercel → Settings → Environment Variables, then Redeploy.',
  })
}
