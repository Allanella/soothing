import { NextResponse } from 'next/server'
import pool, { ensureSchema } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'

export async function GET() {
  try {
    await ensureSchema()
    // Hostinger table uses snake_case: image_url, created_at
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
    const title = body.title
    const category = body.category
    const price = body.price
    const description = body.description ?? ''
    const imageUrl = body.imageUrl ?? body.image_url ?? ''

    if (!title || !category || price === undefined || price === null || price === '') {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }
    if (!imageUrl) {
      return NextResponse.json({ error: 'Please upload a product photo first' }, { status: 400 })
    }

    const [result]: any = await pool.query(
      `
      INSERT INTO products (title, category, price, image_url, description, created_at)
      VALUES (?, ?, ?, ?, ?, NOW())
    `,
      [title, category, price, imageUrl, description]
    )

    return NextResponse.json({
      success: true,
      id: result.insertId,
      product: { title, category, price, imageUrl, description },
    })
  } catch (error: any) {
    return NextResponse.json(
      {
        error: 'Failed to save product',
        message: error?.message,
        hint: 'Hostinger database may be unreachable, or the products columns do not match.',
      },
      { status: 500 }
    )
  }
}
