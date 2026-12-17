'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowUpRight, Camera, CheckCircle2, ImagePlus, LogOut, Package, Trash2 } from 'lucide-react'
import {
  PRODUCT_CATEGORIES,
  formatPrice,
  normalizeProductRow,
  type CatalogProduct,
} from '@/lib/catalog'
import SiteContentEditor from '@/app/admin/SiteContentEditor'

function mediaSrc(path: string) {
  if (!path) return ''
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('/')) return path
  return `/${path}`
}

async function prepareImageFile(file: File): Promise<File> {
  if (!file.type.startsWith('image/') && file.type !== '') return file
  if (file.size < 1.5 * 1024 * 1024) return file

  try {
    const bitmap = await createImageBitmap(file)
    const maxEdge = 1600
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(bitmap, 0, 0, width, height)
    bitmap.close()

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.82)
    )
    if (!blob) return file
    const name = file.name.replace(/\.\w+$/, '') || 'photo'
    return new File([blob], `${name}.jpg`, { type: 'image/jpeg' })
  } catch {
    return file
  }
}

export default function AdminDashboard() {
  const [products, setProducts] = useState<CatalogProduct[]>([])
  const [uploadedImages, setUploadedImages] = useState<string[]>([])
  const [adminName, setAdminName] = useState('Studio Admin')
  const [dbStatus, setDbStatus] = useState<'checking' | 'ok' | 'error'>('checking')
  const [dbHint, setDbHint] = useState('')
  const [form, setForm] = useState({
    title: '',
    category: 'Seating',
    price: '',
    description: '',
    imageUrl: '',
  })
  const [previewUrl, setPreviewUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [usingLocal, setUsingLocal] = useState(false)
  const [studioTab, setStudioTab] = useState<'products' | 'website'>('products')
  const galleryInputRef = useRef<HTMLInputElement>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const pendingFileRef = useRef<File | null>(null)
  const router = useRouter()

  const step = !form.imageUrl ? 1 : !form.title || !form.price ? 2 : 3

  const fetchSession = async () => {
    try {
      const res = await fetch('/api/auth/me')
      if (!res.ok) {
        router.push('/login')
        return
      }
      const data = await res.json()
      if (data.admin?.name) setAdminName(data.admin.name)
    } catch {
      router.push('/login')
    }
  }

  const checkDb = async () => {
    try {
      const res = await fetch('/api/health/db')
      const data = await res.json()
      if (res.ok && data.ok) {
        setDbStatus('ok')
        setDbHint(data.message || 'Database connected')
      } else {
        setDbStatus('error')
        setDbHint(data.hint || data.message || 'Database unavailable')
      }
    } catch {
      setDbStatus('error')
      setDbHint('Could not reach database health check.')
    }
  }

  const fetchUploads = async () => {
    try {
      const res = await fetch('/api/upload', { credentials: 'include' })
      const data = await res.json()
      if (res.ok && Array.isArray(data.images)) {
        setUploadedImages(data.images)
        // Auto-select the newest upload so Publish is not stuck on "photo missing".
        setForm((prev) => {
          if (prev.imageUrl || !data.images.length) return prev
          return { ...prev, imageUrl: data.images[0] }
        })
      }
    } catch {
      // ignore
    }
  }

  const fetchProducts = async () => {
    try {
      const res = await fetch('/api/products', { credentials: 'include' })
      const data = await res.json()
      if (res.ok && Array.isArray(data)) {
        setProducts(data.map((row: Record<string, unknown>) => normalizeProductRow(row)))
        setUsingLocal(false)
        return
      }
      setError(data?.message || data?.error || 'Could not load products from Hostinger.')
    } catch {
      setError('Could not load products from Hostinger.')
    }
    // Do not replace with sample catalog — that hides real uploads.
    setProducts([])
    setUsingLocal(false)
  }

  useEffect(() => {
    fetchSession()
    checkDb()
    fetchProducts()
    fetchUploads()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    return () => {
      if (previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const handleUpload = async (file: File) => {
    setUploading(true)
    setError('')
    setSuccess('')
    if (previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(URL.createObjectURL(file))

    try {
      const prepared = await prepareImageFile(file)
      pendingFileRef.current = prepared
      const body = new FormData()
      body.append('file', prepared)
      const res = await fetch('/api/upload', { method: 'POST', credentials: 'include', body })
      const data = await res.json()
      if (!res.ok) {
        throw new Error([data.error, data.hint].filter(Boolean).join(' — ') || 'Upload failed')
      }
      // Photo is already in Hostinger media — do not re-upload it on Publish.
      pendingFileRef.current = null
      setForm((prev) => ({ ...prev, imageUrl: data.imageUrl }))
      setSuccess('Photo saved. It is not on the shop yet — fill name, price, category, then tap Publish.')
      await fetchUploads()
      await checkDb()
      requestAnimationFrame(() => {
        document.querySelector('.admin-fields')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      })
    } catch (err: any) {
      setError(err.message || 'Could not upload image')
      setForm((prev) => ({ ...prev, imageUrl: '' }))
      pendingFileRef.current = null
    } finally {
      setUploading(false)
      if (galleryInputRef.current) galleryInputRef.current.value = ''
      if (cameraInputRef.current) cameraInputRef.current.value = ''
    }
  }

  const onFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) void handleUpload(file)
  }

  const handleAddProduct = async (e?: React.FormEvent | React.MouseEvent) => {
    e?.preventDefault()
    e?.stopPropagation()

    const selectedImage =
      form.imageUrl.trim() ||
      uploadedImages[0] ||
      ''
    const showPublishError = (message: string) => {
      setError(message)
      setSuccess('')
      requestAnimationFrame(() => {
        document.querySelector('.admin-alert--error')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      })
    }

    if (!selectedImage && !pendingFileRef.current) {
      showPublishError('Upload a photo first (from your phone or computer), or tap a recent photo.')
      return
    }
    if (!form.title.trim()) {
      showPublishError('Enter a product name.')
      return
    }
    if (!form.price || Number(form.price) <= 0) {
      showPublishError('Enter a price in UGX.')
      return
    }
    if (!form.category.trim()) {
      showPublishError('Enter a category (e.g. Seating).')
      return
    }

    setLoading(true)
    setError('')
    setSuccess('')
    try {
      const title = form.title.trim()
      const category = form.category.trim()
      const description = form.description.trim()
      const price = Number(form.price)
      const imageUrl = selectedImage
      const pendingFile = pendingFileRef.current
      if (imageUrl && form.imageUrl !== imageUrl) {
        setForm((prev) => ({ ...prev, imageUrl }))
      }

      let res: Response
      let data: any = {}

      // Prefer lightweight JSON when the photo is already uploaded (avoids Vercel body limits).
      if (imageUrl && !pendingFile) {
        res = await fetch('/api/products/publish', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, category, price, description, imageUrl }),
        })
        data = await res.json().catch(() => ({}))

        // Fallback to the classic products POST if publish route is unavailable.
        if (!res.ok && res.status !== 401) {
          const fallback = await fetch('/api/products', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, category, price, description, imageUrl }),
          })
          if (fallback.ok) {
            res = fallback
            data = await fallback.json().catch(() => ({ success: true }))
          } else {
            const fallbackData = await fallback.json().catch(() => ({}))
            data = {
              error: data.error || fallbackData.error,
              message: data.message || fallbackData.message,
              hint: data.hint || fallbackData.hint,
              code: data.code || fallbackData.code,
            }
          }
        }
      } else {
        const body = new FormData()
        body.append('title', title)
        body.append('category', category)
        body.append('price', String(price))
        body.append('description', description)
        if (imageUrl) body.append('imageUrl', imageUrl)
        if (pendingFile) body.append('file', pendingFile)

        res = await fetch('/api/products/publish', {
          method: 'POST',
          credentials: 'include',
          body,
        })
        data = await res.json().catch(() => ({}))
      }

      if (res.ok) {
        setForm({ title: '', category: 'Seating', price: '', description: '', imageUrl: '' })
        pendingFileRef.current = null
        if (previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl)
        setPreviewUrl('')
        setSuccess('Published. Your product is now live on the shop page.')
        await fetchProducts()
        await fetchUploads()
        requestAnimationFrame(() => {
          document.querySelector('.admin-inventory')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        })
      } else {
        if (res.status === 401) {
          setError('Session expired. Please sign in again, then publish.')
          router.push('/login')
          return
        }
        setError(
          [data.error, data.message, data.hint, data.code ? `Code: ${data.code}` : '']
            .filter(Boolean)
            .join(' — ')
        )
      }
    } catch {
      setError('Could not publish product. Check the Hostinger database connection.')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteProduct = async (id: string) => {
    if (!confirm('Remove this product from the shop?')) return
    try {
      const res = await fetch(`/api/products/${id}`, { method: 'DELETE', credentials: 'include' })
      if (res.status === 401) {
        router.push('/login')
        return
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error || 'Could not delete product.')
        return
      }
      setSuccess('Product removed from the shop.')
      fetchProducts()
    } catch (err) {
      console.error('Failed to delete', err)
      setError('Could not delete product.')
    }
  }

  const handleDeletePhoto = async (imagePath: string, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const id = imagePath.split('/').pop()
    if (!id || !/^\d+$/.test(id)) return
    if (!confirm('Delete this uploaded photo?')) return
    try {
      const res = await fetch(`/api/media/${id}`, { method: 'DELETE', credentials: 'include' })
      if (res.status === 401) {
        router.push('/login')
        return
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error || 'Could not delete photo.')
        return
      }
      if (form.imageUrl === imagePath) {
        setForm((prev) => ({ ...prev, imageUrl: '' }))
        pendingFileRef.current = null
      }
      setSuccess('Photo deleted.')
      fetchUploads()
    } catch {
      setError('Could not delete photo.')
    }
  }

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
    router.refresh()
  }

  const displayImage = form.imageUrl ? mediaSrc(form.imageUrl) : previewUrl

  return (
    <div className="admin-shell">
      <div className="admin-glow" aria-hidden="true" />
      <div className="admin-wrap">
        <header className="admin-top">
          <div>
            <p className="admin-kicker">Soothing Interiors · Studio</p>
            <h1>Content studio</h1>
            <p className="admin-sub">
              Welcome, {adminName}. Manage shop products and edit website text.
            </p>
          </div>
          <div className="admin-top-actions">
            <Link href="/products" className="admin-btn ghost">
              View shop <ArrowUpRight size={14} />
            </Link>
            <Link href="/" className="admin-btn ghost">Website</Link>
            <button type="button" onClick={handleLogout} className="admin-btn danger">
              <LogOut size={14} /> Sign out
            </button>
          </div>
        </header>

        <div className="admin-tabs" role="tablist" aria-label="Studio sections">
          <button
            type="button"
            role="tab"
            aria-selected={studioTab === 'products'}
            className={`admin-tab ${studioTab === 'products' ? 'is-active' : ''}`}
            onClick={() => setStudioTab('products')}
          >
            Products
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={studioTab === 'website'}
            className={`admin-tab ${studioTab === 'website' ? 'is-active' : ''}`}
            onClick={() => setStudioTab('website')}
          >
            Website text
          </button>
        </div>

        {studioTab === 'website' ? (
          <div className="admin-panel">
            <SiteContentEditor />
          </div>
        ) : null}

        {studioTab === 'products' ? (
        <>
        <div className={`admin-status admin-status--${dbStatus}`}>
          <span className="admin-status-dot" />
          {dbStatus === 'checking' && 'Checking Hostinger database…'}
          {dbStatus === 'ok' && (dbHint || 'Hostinger database connected — uploads will save permanently.')}
          {dbStatus === 'error' && (
            <>
              Database issue: {dbHint}{' '}
              <button type="button" className="admin-linkish" onClick={checkDb}>Retry</button>
            </>
          )}
        </div>

        <div className="admin-steps" aria-label="Progress">
          <div className={`admin-step ${step >= 1 ? 'is-active' : ''} ${form.imageUrl ? 'is-done' : ''}`}>
            <span>1</span> Photo
          </div>
          <div className={`admin-step ${step >= 2 ? 'is-active' : ''} ${form.title && form.price ? 'is-done' : ''}`}>
            <span>2</span> Details & price
          </div>
          <div className={`admin-step ${step >= 3 ? 'is-active' : ''}`}>
            <span>3</span> Publish
          </div>
        </div>

        {error && <div className="admin-alert admin-alert--error">{error}</div>}
        {success && <div className="admin-alert admin-alert--ok"><CheckCircle2 size={16} /> {success}</div>}
        {usingLocal && dbStatus !== 'ok' && (
          <div className="admin-alert admin-alert--warn">
            Showing sample catalog until Hostinger DB products load. Fix DB_HOST (remote MySQL host, not localhost on Vercel).
          </div>
        )}

        <form
          onSubmit={handleAddProduct}
          className="admin-panel"
          noValidate
        >
          <section className="admin-photo-block">
            <div className="admin-section-head">
              <h2>1. Choose a photo</h2>
              <p>Tap an existing photo below, or upload a new one. The preview must show before you can publish.</p>
            </div>

            <div className={`admin-drop ${displayImage ? 'has-image' : ''}`}>
              {displayImage ? (
                <img src={displayImage} alt="Product preview" />
              ) : (
                <div className="admin-drop-empty">
                  <ImagePlus size={28} />
                  <strong>No photo selected yet</strong>
                  <span>Upload below, or tap a recent photo</span>
                </div>
              )}
              {uploading && <div className="admin-drop-busy">Uploading to Hostinger…</div>}
            </div>

            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
              onChange={onFilePicked}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
              onChange={onFilePicked}
            />

            <div className="admin-photo-actions">
              <button type="button" className="admin-btn primary" disabled={uploading} onClick={() => galleryInputRef.current?.click()}>
                <ImagePlus size={16} /> Choose from device
              </button>
              <button type="button" className="admin-btn secondary" disabled={uploading} onClick={() => cameraInputRef.current?.click()}>
                <Camera size={16} /> Take photo
              </button>
            </div>

            {uploadedImages.length > 0 && (
              <div className="admin-recent admin-recent-inline">
                <h3>Tap a recent photo to use it — or delete</h3>
                <div className="admin-thumbs">
                  {uploadedImages.slice(0, 12).map((img) => (
                    <div key={img} className={`admin-thumb ${form.imageUrl === img ? 'is-selected' : ''}`}>
                      <button
                        type="button"
                        className="admin-thumb-pick"
                        onClick={() => {
                          pendingFileRef.current = null
                          setForm((prev) => ({ ...prev, imageUrl: img }))
                          setPreviewUrl('')
                          setError('')
                          setSuccess('Photo selected. Now fill name, price, category, then Publish.')
                        }}
                      >
                        <img src={mediaSrc(img)} alt="" />
                      </button>
                      <button
                        type="button"
                        className="admin-thumb-delete"
                        aria-label="Delete photo"
                        title="Delete photo"
                        onClick={(e) => handleDeletePhoto(img, e)}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          <section className="admin-fields">
            <div className="admin-section-head">
              <h2>2. Name, price & category</h2>
              <p>Type into the boxes (placeholders are only examples).</p>
            </div>

            <label className="admin-field">
              <span>Product name</span>
              <input
                type="text"
                placeholder="e.g. Kigo Lounge Chair"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </label>

            <label className="admin-field">
              <span>Price (UGX)</span>
              <div className="admin-price">
                <em>UGX</em>
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  placeholder="1850000"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
              </div>
            </label>

            <label className="admin-field">
              <span>Category</span>
              <input
                type="text"
                list="product-categories"
                placeholder="e.g. Seating, Lighting, Hospitality"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
              <datalist id="product-categories">
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
              <small className="admin-field-hint">Interiors categories suggested — you can still type your own.</small>
            </label>

            <label className="admin-field">
              <span>Short description (optional)</span>
              <textarea
                rows={3}
                placeholder="e.g. Hand-finished timber with soft ivory upholstery"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </label>
          </section>

          <div className="admin-publish-box">
            <h2>3. Publish to the shop</h2>
            <ul className="admin-checklist">
              <li className={(form.imageUrl || uploadedImages.length > 0) ? 'is-done' : ''}>
                {form.imageUrl
                  ? 'Photo selected'
                  : uploadedImages.length > 0
                    ? 'Latest upload will be used — or tap another photo'
                    : 'Photo missing — upload or tap a recent photo'}
              </li>
              <li className={form.title.trim() ? 'is-done' : ''}>{form.title.trim() ? `Name: ${form.title}` : 'Name missing'}</li>
              <li className={form.price ? 'is-done' : ''}>{form.price ? `Price: UGX ${form.price}` : 'Price missing'}</li>
              <li className={form.category.trim() ? 'is-done' : ''}>{form.category.trim() ? `Category: ${form.category}` : 'Category missing'}</li>
            </ul>
            <button
              type="button"
              className="admin-btn primary admin-submit"
              disabled={loading || uploading}
              onClick={handleAddProduct}
            >
              <Package size={16} />
              {loading ? 'Publishing…' : 'Publish product with price'}
            </button>
            <p className="admin-field-hint">
              Tap Publish after photo, name, and price are filled. Any missing field will show a red message above.
            </p>
          </div>
        </form>

        <section className="admin-inventory">
          <div className="admin-section-head row">
            <div>
              <h2>Live inventory</h2>
              <p>{products.length} item{products.length === 1 ? '' : 's'}</p>
            </div>
          </div>
          <ul className="admin-list">
            {products.length === 0 ? (
              <li className="admin-empty">No products yet. Add a photo and price above to get started.</li>
            ) : (
              products.map((p) => (
                <li key={p.id}>
                  <img src={mediaSrc(p.image)} alt="" onError={(e) => { (e.target as HTMLElement).style.opacity = '0.2' }} />
                  <div>
                    <strong>{p.title}</strong>
                    <span>{p.category}</span>
                    <em>{formatPrice(p.price, p.currency)}</em>
                  </div>
                  <button type="button" className="admin-btn danger slim" onClick={() => handleDeleteProduct(p.id)} aria-label={`Delete ${p.title}`}>
                    <Trash2 size={14} /> Delete
                  </button>
                </li>
              ))
            )}
          </ul>
        </section>
        </>
        ) : null}
      </div>
    </div>
  )
}
