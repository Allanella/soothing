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

async function saveMedia(file: File) {
  const filename = sanitizeFilename(file.name) || `photo-${Date.now()}.jpg`
  const mimeType = file.type || 'image/jpeg'
  if (file.size > MAX_BYTES) {
    throw Object.assign(new Error('Image must be 8MB or smaller'), { code: 'FILE_TOO_LARGE' })
  }
  if (
    !ALLOWED_TYPES.has(mimeType) &&
    mimeType !== '' &&
    mimeType !== 'application/octet-stream'
  ) {
    throw Object.assign(new Error('Only JPG, PNG, WEBP, or GIF images are allowed'), {
      code: 'BAD_FILE_TYPE',
    })
  }
  const bytes = Buffer.from(await file.arrayBuffer())
  const [result]: any = await pool.query(
    'INSERT INTO media (filename, mimeType, data, createdAt) VALUES (?, ?, ?, NOW())',
    [filename.slice(0, 240), mimeType, bytes]
  )
  return `/api/media/${result.insertId}`
}

async function insertProduct(values: {
  title: string
  category: string
  price: number
  imageUrl: string
  description: string
}) {
  const title = values.title.slice(0, 190)
  const category = values.category.slice(0, 90)
  const { price, imageUrl, description } = values
  try {
    const [result]: any = await pool.query(
      `INSERT INTO products (title, category, price, image_url, description, created_at)
       VALUES (?, ?, ?, ?, ?, NOW())`,
      [title, category, price, imageUrl, description]
    )
    return result.insertId as number
  } catch (error: any) {
    if (!String(error?.message || '').includes('Unknown column')) throw error
    const [result]: any = await pool.query(
      `INSERT INTO products (title, category, price, imageUrl, description, createdAt)
       VALUES (?, ?, ?, ?, ?, NOW())`,
      [title, category, price, imageUrl, description]
    )
    return result.insertId as number
  }
}

async function readPublishInput(request: Request) {
  const contentType = request.headers.get('content-type') || ''

  if (contentType.includes('application/json')) {
    const body = await request.json()
    return {
      title: String(body.title || '').trim(),
      category: String(body.category || '').trim(),
      description: String(body.description || '').trim(),
      price: Number(body.price),
      imageUrl: String(body.imageUrl ?? body.image_url ?? '').trim(),
      file: null as File | null,
    }
  }

  const form = await request.formData()
  const fileValue = form.get('file')
  return {
    title: String(form.get('title') || '').trim(),
    category: String(form.get('category') || '').trim(),
    description: String(form.get('description') || '').trim(),
    price: Number(form.get('price')),
    imageUrl: String(form.get('imageUrl') || '').trim(),
    file: fileValue instanceof File && fileValue.size > 0 ? fileValue : null,
  }
}

export async function POST(request: Request) {
  const { error } = await requireAdmin()
  if (error) return error

  try {
    await ensureSchema()

    const input = await readPublishInput(request)
    let { title, category, description, price, imageUrl, file } = input

    if (!title || !category || !Number.isFinite(price) || price <= 0) {
      return NextResponse.json(
        { error: 'Please provide product name, category, and a valid price.' },
        { status: 400 }
      )
    }

    // Prefer an already-uploaded media URL. Only save a new file when needed.
    if (!imageUrl && file) {
      imageUrl = await saveMedia(file)
    }

    if (!imageUrl) {
      return NextResponse.json(
        { error: 'Please choose or upload a product photo first.' },
        { status: 400 }
      )
    }

    const id = await insertProduct({ title, category, price, imageUrl, description })

    return NextResponse.json({
      success: true,
      id,
      product: { id, title, category, price, imageUrl, description },
    })
  } catch (err: any) {
    console.error('Publish failed:', err)
    return NextResponse.json(
      {
        error: 'Failed to publish product',
        message: err?.message,
        code: err?.code,
        hint: 'Sign in again if needed, then retry. Confirm Vercel DB_* env vars if this continues.',
      },
      { status: 500 }
    )
  }
}
