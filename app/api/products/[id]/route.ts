import { NextResponse } from 'next/server'
import pool, { ensureSchema } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin()
  if (error) return error

  try {
    await ensureSchema()
    const { id } = await context.params
    await pool.query('DELETE FROM products WHERE id = ?', [id])
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Failed to delete product' }, { status: 500 })
  }
}
