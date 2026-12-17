import { NextResponse } from 'next/server'
import pool, { ensureSchema } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params
    if (!/^\d+$/.test(id)) {
      return NextResponse.json({ error: 'Invalid media id' }, { status: 400 })
    }

    await ensureSchema()
    const [rows]: any = await pool.query(
      'SELECT mimeType, data FROM media WHERE id = ? LIMIT 1',
      [id]
    )
    if (!rows?.length) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    const row = rows[0]
    const raw = row.data
    const body = Buffer.isBuffer(raw)
      ? raw
      : raw instanceof Uint8Array
        ? Buffer.from(raw)
        : Buffer.from(raw)
    if (!body.length) {
      return NextResponse.json({ error: 'Empty image data' }, { status: 404 })
    }

    return new NextResponse(body, {
      status: 200,
      headers: {
        'Content-Type': row.mimeType || 'image/jpeg',
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Content-Length': String(body.length),
      },
    })
  } catch (error) {
    console.error('Media fetch failed:', error)
    return NextResponse.json({ error: 'Failed to load image' }, { status: 500 })
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin()
  if (error) return error

  try {
    const { id } = await context.params
    if (!/^\d+$/.test(id)) {
      return NextResponse.json({ error: 'Invalid media id' }, { status: 400 })
    }

    await ensureSchema()
    await pool.query('DELETE FROM media WHERE id = ?', [id])
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json(
      { error: 'Failed to delete image', message: err?.message },
      { status: 500 }
    )
  }
}
