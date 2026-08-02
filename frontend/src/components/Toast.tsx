import { useEffect, useState } from 'react'
import { colors } from './common'

type ToastKind = 'error' | 'success' | 'info'
interface ToastItem {
  id: number
  kind: ToastKind
  message: string
}

let toasts: ToastItem[] = []
let listeners: Array<(items: ToastItem[]) => void> = []
let counter = 0

function emit() {
  listeners.forEach((l) => l(toasts))
}

function push(kind: ToastKind, message: string, ttl = 7000) {
  const id = ++counter
  toasts = [...toasts, { id, kind, message }]
  emit()
  setTimeout(() => dismiss(id), ttl)
  return id
}

function dismiss(id: number) {
  toasts = toasts.filter((t) => t.id !== id)
  emit()
}

/** Shows a clean, dismissible toast for a caught error instead of a native `alert()`. */
export function showError(message: string) {
  push('error', message || 'Something went wrong.')
}

export function showSuccess(message: string) {
  push('success', message, 4500)
}

export function showInfo(message: string) {
  push('info', message)
}

const KIND_STYLE: Record<ToastKind, { bg: string; border: string; icon: string }> = {
  error: { bg: '#fef2f2', border: '#ef4444', icon: '⚠' },
  success: { bg: '#f0fdf4', border: '#16a34a', icon: '✓' },
  info: { bg: '#eff6ff', border: '#2563eb', icon: 'ℹ' },
}

/** Mounted once at the app root. Subscribes to the module-level toast list so any page or
 * API helper can call `showError`/`showSuccess` without needing React context threaded
 * through 40+ page components. */
export function ToastHost() {
  const [items, setItems] = useState<ToastItem[]>(toasts)

  useEffect(() => {
    listeners.push(setItems)
    return () => {
      listeners = listeners.filter((l) => l !== setItems)
    }
  }, [])

  if (items.length === 0) return null

  return (
    <div
      style={{
        position: 'fixed',
        top: 20,
        right: 20,
        zIndex: 100000,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        maxWidth: 420,
      }}
    >
      {items.map((t) => {
        const s = KIND_STYLE[t.kind]
        return (
          <div
            key={t.id}
            onClick={() => dismiss(t.id)}
            style={{
              background: s.bg,
              border: `1px solid ${s.border}`,
              borderLeft: `4px solid ${s.border}`,
              borderRadius: 8,
              padding: '12px 16px',
              boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
              cursor: 'pointer',
              display: 'flex',
              gap: 10,
              alignItems: 'flex-start',
              color: colors.text,
              fontSize: 13.5,
              lineHeight: 1.4,
              animation: 'hr-toast-in 0.15s ease-out',
            }}
          >
            <span style={{ color: s.border, fontWeight: 700, flexShrink: 0 }}>{s.icon}</span>
            <span style={{ flex: 1, wordBreak: 'break-word' }}>{t.message}</span>
            <span style={{ color: colors.textMuted, fontWeight: 700, flexShrink: 0 }}>×</span>
          </div>
        )
      })}
    </div>
  )
}
