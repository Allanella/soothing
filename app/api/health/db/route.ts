import { NextResponse } from 'next/server'
import { ensureSchema, testDbConnection } from '@/lib/db'

export async function GET() {
  try {
    await testDbConnection()
    await ensureSchema()
    return NextResponse.json({
      ok: true,
      message: 'Connected to Hostinger database. Tables are ready.',
    })
  } catch (error: any) {
    const code = error?.code || 'DB_ERROR'
    let hint = 'Check DB_HOST, DB_USER, DB_PASSWORD, DB_NAME in your environment.'
    if (code === 'ECONNREFUSED' || code === 'ENOTFOUND') {
      hint = 'Hostinger MySQL host may be wrong, or remote access is not enabled for this IP.'
    } else if (code === 'ER_ACCESS_DENIED_ERROR') {
      hint = 'Database username or password is incorrect.'
    } else if (code === 'ER_BAD_DB_ERROR') {
      hint = 'Database name does not exist on Hostinger.'
    }
    return NextResponse.json(
      {
        ok: false,
        code,
        message: error?.message || 'Database connection failed',
        hint,
      },
      { status: 500 }
    )
  }
}
