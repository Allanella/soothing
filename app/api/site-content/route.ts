import { NextResponse } from 'next/server'
import pool, { ensureSchema } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import {
  DEFAULT_SITE_CONTENT,
  mergeSiteContent,
  type SiteContent,
} from '@/lib/site-content'

const CONTENT_KEY = 'homepage'

async function readContent(): Promise<SiteContent> {
  await ensureSchema()
  const [rows]: any = await pool.query(
    'SELECT content_json FROM site_content WHERE content_key = ? LIMIT 1',
    [CONTENT_KEY]
  )
  if (!rows?.length) return DEFAULT_SITE_CONTENT
  try {
    const parsed = JSON.parse(rows[0].content_json)
    return mergeSiteContent(parsed)
  } catch {
    return DEFAULT_SITE_CONTENT
  }
}

export async function GET() {
  try {
    const content = await readContent()
    return NextResponse.json(content, {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (error: any) {
    return NextResponse.json(
      {
        ...DEFAULT_SITE_CONTENT,
        error: 'Failed to load site content',
        message: error?.message,
      },
      { status: 200 }
    )
  }
}

export async function PUT(request: Request) {
  const { error } = await requireAdmin()
  if (error) return error

  try {
    await ensureSchema()
    const body = await request.json()
    const content = mergeSiteContent(body as Partial<SiteContent>)
    const json = JSON.stringify(content)

    await pool.query(
      `INSERT INTO site_content (content_key, content_json, updated_at)
       VALUES (?, ?, NOW())
       ON DUPLICATE KEY UPDATE content_json = VALUES(content_json), updated_at = NOW()`,
      [CONTENT_KEY, json]
    )

    return NextResponse.json({ success: true, content })
  } catch (err: any) {
    return NextResponse.json(
      {
        error: 'Failed to save website content',
        message: err?.message,
        hint: 'Check Hostinger DB connection and Redeploy if tables are missing.',
      },
      { status: 500 }
    )
  }
}
