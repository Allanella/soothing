'use client'

import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Save } from 'lucide-react'
import {
  DEFAULT_SITE_CONTENT,
  SITE_CONTENT_FIELDS,
  type SiteContent,
} from '@/lib/site-content'

const SECTIONS = Array.from(new Set(SITE_CONTENT_FIELDS.map((f) => f.section)))

export default function SiteContentEditor() {
  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT)
  const [activeSection, setActiveSection] = useState(SECTIONS[0])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch('/api/site-content', { cache: 'no-store' })
        const data = await res.json()
        if (!cancelled && data && typeof data === 'object') {
          setContent({ ...DEFAULT_SITE_CONTENT, ...data })
        }
      } catch {
        if (!cancelled) setError('Could not load website content.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const fields = useMemo(
    () => SITE_CONTENT_FIELDS.filter((f) => f.section === activeSection),
    [activeSection]
  )

  const save = async () => {
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const res = await fetch('/api/site-content', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(content),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error([data.error, data.message, data.hint].filter(Boolean).join(' — ') || 'Save failed')
      }
      if (data.content) setContent({ ...DEFAULT_SITE_CONTENT, ...data.content })
      setSuccess('Website content saved. Refresh the homepage to see changes.')
    } catch (err: any) {
      setError(err.message || 'Could not save website content.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <p className="admin-field-hint">Loading website content…</p>
  }

  return (
    <div className="admin-site-editor">
      <div className="admin-section-head">
        <h2>Edit website text</h2>
        <p>Update home page copy, contact details, and studio messaging. Products stay in the Products tab.</p>
      </div>

      {error && <div className="admin-alert admin-alert--error">{error}</div>}
      {success && (
        <div className="admin-alert admin-alert--ok">
          <CheckCircle2 size={16} /> {success}
        </div>
      )}

      <div className="admin-site-sections" role="tablist" aria-label="Website sections">
        {SECTIONS.map((section) => (
          <button
            key={section}
            type="button"
            role="tab"
            aria-selected={activeSection === section}
            className={`admin-site-section ${activeSection === section ? 'is-active' : ''}`}
            onClick={() => setActiveSection(section)}
          >
            {section}
          </button>
        ))}
      </div>

      <div className="admin-site-fields">
        {fields.map((field) => (
          <label className="admin-field" key={field.key}>
            <span>{field.label}</span>
            {field.multiline ? (
              <textarea
                rows={4}
                value={content[field.key]}
                onChange={(e) => setContent((prev) => ({ ...prev, [field.key]: e.target.value }))}
              />
            ) : (
              <input
                type="text"
                value={content[field.key]}
                onChange={(e) => setContent((prev) => ({ ...prev, [field.key]: e.target.value }))}
              />
            )}
          </label>
        ))}
      </div>

      <button type="button" className="admin-btn primary admin-submit" disabled={saving} onClick={save}>
        <Save size={16} />
        {saving ? 'Saving…' : 'Save website content'}
      </button>
    </div>
  )
}
