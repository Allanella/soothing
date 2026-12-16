import { NextResponse } from 'next/server'
import pool, { ensureSchema } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'])
const MAX_BYTES = 8 * 1024 * 1024

function sanitizeFilename(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

export async function GET() {
  const { error } = await requireAdmin()
  if (error) return error

  try {
    await ensureSchema()
    const [rows]: any = await pool.query(
      'SELECT id, filename, mimeType, createdAt FROM media ORDER BY id DESC LIMIT 40'
    )
    const images = (rows || []).map((row: any) => `/api/media/${row.id}`)
    return NextResponse.json({ images, count: images.length })
  } catch (err: any) {
    return NextResponse.json(
      { images: [], error: err?.message || 'Could not load uploads', hint: 'Check Hostinger database connection.' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  const { error } = await requireAdmin()
  if (error) return error

  try {
    const formData = await request.formData()
    const file = formData.get('file')

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No image file provided' }, { status: 400 })
    }

    const filename = sanitizeFilename(file.name) || `photo-${Date.now()}.jpg`
    const ext = filename.includes('.') ? `.${filename.split('.').pop()}` : '.jpg'
    const mimeType = file.type || (
      ext === '.png' ? 'image/png' :
      ext === '.webp' ? 'image/webp' :
      ext === '.gif' ? 'image/gif' :
      'image/jpeg'
    )

    const looksLikeImage =
      ALLOWED_TYPES.has(mimeType) ||
      file.type === '' ||
      file.type === 'application/octet-stream'

    if (!looksLikeImage) {
      return NextResponse.json({ error: 'Only JPG, PNG, WEBP, or GIF images are allowed' }, { status: 400 })
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'Image must be 8MB or smaller' }, { status: 400 })
    }

    await ensureSchema()
    const bytes = Buffer.from(await file.arrayBuffer())
    const [result]: any = await pool.query(
      'INSERT INTO media (filename, mimeType, data, createdAt) VALUES (?, ?, ?, NOW())',
      [filename, mimeType, bytes]
    )

    const id = result.insertId
    const imageUrl = `/api/media/${id}`
    return NextResponse.json({ success: true, imageUrl, id, filename })
  } catch (err: any) {
    console.error('Upload failed:', err)
    const code = err?.code || 'UPLOAD_ERROR'
    let hint = 'Make sure Hostinger DB credentials are set on the server.'
    if (code === 'ECONNREFUSED' || code === 'ENOTFOUND') {
      hint = 'Cannot reach Hostinger MySQL. Enable remote MySQL and use the remote host (not localhost) in DB_HOST.'
    }
    return NextResponse.json(
      { error: 'Failed to upload image to database', code, hint },
      { status: 500 }
    )
  }
}
