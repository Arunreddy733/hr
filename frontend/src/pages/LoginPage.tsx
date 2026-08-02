import { useState } from 'react'
import { login } from '../api/client'
import { colors, inp, lbl, btnPrimary, card } from '../components/common'

export function LoginPage({ onLoggedIn }: { onLoggedIn: () => void }) {
  const [usr, setUsr] = useState('')
  const [pwd, setPwd] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(usr, pwd)
      onLoggedIn()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: colors.bg,
      }}
    >
      <form onSubmit={submit} style={{ ...card, width: 360 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              background: colors.accent,
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
            }}
          >
            HR
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 17 }}>HR Portal</div>
            <div style={{ fontSize: 12.5, color: colors.textMuted }}>Sign in to continue</div>
          </div>
        </div>

        <div style={{ marginBottom: 14 }}>
          <label style={{ ...lbl }}>Email</label>
          <input
            style={{ ...inp }}
            type="text"
            autoFocus
            value={usr}
            onChange={(e) => setUsr(e.target.value)}
            placeholder="you@company.com"
          />
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={{ ...lbl }}>Password</label>
          <input
            style={{ ...inp }}
            type="password"
            value={pwd}
            onChange={(e) => setPwd(e.target.value)}
            placeholder="••••••••"
          />
        </div>

        {error && (
          <div style={{ color: colors.danger, fontSize: 13, marginBottom: 14 }}>{error}</div>
        )}

        <button type="submit" style={{ ...btnPrimary, width: '100%' }} disabled={loading}>
          {loading ? 'Signing in…' : 'Sign In'}
        </button>
      </form>
    </div>
  )
}
