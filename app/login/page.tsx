'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowRight, Lock, Mail } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to login')
      }

      router.push('/admin/dashboard')
      router.refresh()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-shell">
      <div className="login-glow" aria-hidden="true" />
      <div className="login-layout">
        <section className="login-brand">
          <p className="login-kicker">Soothing Interiors</p>
          <h1>Client Studio</h1>
          <p className="login-lede">
            Upload product photos, set prices in UGX, and publish them to your live shop.
          </p>
          <ul className="login-points">
            <li>Add photos from phone or computer</li>
            <li>Set name, category, and price</li>
            <li>Publish straight to /products</li>
          </ul>
        </section>

        <section className="login-card">
          <div className="login-card-head">
            <h2>Sign in</h2>
            <p>Use your studio email and password.</p>
          </div>

          {error && <div className="login-alert">{error}</div>}

          <form onSubmit={handleLogin} className="login-form">
            <label className="login-field">
              <span>Email address</span>
              <div className="login-input-wrap">
                <Mail size={16} aria-hidden="true" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="username"
                  placeholder="you@email.com"
                />
              </div>
            </label>

            <label className="login-field">
              <span>Password</span>
              <div className="login-input-wrap">
                <Lock size={16} aria-hidden="true" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                />
              </div>
            </label>

            <button type="submit" className="login-submit" disabled={loading}>
              {loading ? 'Signing in…' : 'Enter studio'}
              {!loading && <ArrowRight size={16} aria-hidden="true" />}
            </button>
          </form>

          <Link href="/" className="login-back">
            ← Back to website
          </Link>
        </section>
      </div>
    </main>
  )
}
