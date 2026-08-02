import { useState, type ReactNode } from 'react'
import { colors } from './common'

// Mutable, like `lbl`/`inp` in common.tsx — `applyFilterTheme()` below updates these two so
// filter boxes actually go dark in dark mode instead of staying hardcoded white/light-gray.
// Starts with plain light-mode literals (NOT `colors.X`): `common.tsx` doesn't import from
// this file, but reading `colors.textMuted` etc. at this file's own module top level would
// still be live-evaluated the moment this module loads — and since `App.tsx` renders (and so
// calls `applyFilterTheme()`) well after both modules are fully initialized, there's no need
// to read `colors` before that point at all. (An earlier version of this had `common.tsx`
// import these two back from here to auto-register them in `applyTheme()` — that created an
// import cycle where this file's top-level `colors.textMuted` read ran before `common.tsx` had
// finished defining `colors`, throwing "Cannot access 'colors' before initialization" and
// crashing the whole app to a blank page on load. Keep this one-directional: only `colors` ->
// this file, and only used inside a function body here, never at module top level.)
export const fLbl: React.CSSProperties = {
  fontSize: 10,
  color: '#6b7280',
  fontWeight: 600,
  marginBottom: 3,
  display: 'block',
  textTransform: 'uppercase',
  letterSpacing: 0.4,
}

export const fInp: React.CSSProperties = {
  width: '100%',
  padding: '4px 8px',
  border: '1px solid #d1d5db',
  borderRadius: 6,
  fontSize: 11,
  background: 'white',
  color: '#374151',
  boxSizing: 'border-box',
  fontFamily: 'Segoe UI, Arial, sans-serif',
  height: 28,
}

/** Called from `App.tsx` right after `applyTheme()` on every render — deferred to a function
 * body (not module top level), so it's always safe regardless of module load order. */
export function applyFilterTheme() {
  Object.assign(fLbl, { color: colors.textMuted })
  Object.assign(fInp, { border: `1px solid ${colors.border}`, background: colors.surface, color: colors.text })
}

export default function FilterSection({ children, label = 'Filters' }: { children: ReactNode; label?: string }) {
  const [open, setOpen] = useState(false)

  return (
    <div style={{ borderRadius: 8, overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', marginBottom: 14, flexShrink: 0 }}>
      <div
        onClick={() => setOpen((v) => !v)}
        style={{
          background: colors.accent,
          color: 'white',
          padding: '9px 18px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          userSelect: 'none',
        }}
      >
        <span style={{ fontSize: 13, opacity: 0.9 }}>{open ? '▲' : '▼'}</span>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
          <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
        </svg>
        <span style={{ fontSize: 13, fontWeight: 600 }}>{label}</span>
      </div>
      {open && <div style={{ background: colors.surface, padding: '12px 16px', borderTop: `1px solid ${colors.border}` }}>{children}</div>}
    </div>
  )
}
