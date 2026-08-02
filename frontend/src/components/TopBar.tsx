import { useEffect, useRef, useState } from 'react'
import { getNotifications, markAllNotificationsRead, markNotificationRead, type HRNotification } from '../api/hr'
import { toggleLang, isRTL, useT } from '../i18n'
import { colors } from './common'
import type { CurrentUser } from '../types'

interface Props {
  title: string
  user: CurrentUser | null
  unreadCount: number
  darkMode: boolean
  onCountChange: (n: number) => void
  onToggleDark: () => void
  onViewProfile: () => void
  onNavigateToDoc?: (doctype: string, name: string) => void
  onLogout: () => void
}

function timeAgo(dateStr: string): string {
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000
  if (diff < 60) return `${Math.floor(diff)}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

export function TopBar({ title, user, unreadCount, darkMode, onCountChange, onToggleDark, onViewProfile, onNavigateToDoc, onLogout }: Props) {
  const t = useT()
  const [bellOpen, setBellOpen] = useState(false)
  const [notifs, setNotifs] = useState<HRNotification[]>([])
  const [loading, setLoading] = useState(false)
  const bellRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) setBellOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const loadNotifs = async () => {
    setLoading(true)
    const data = await getNotifications(30)
    setNotifs(data)
    setLoading(false)
  }

  const handleBellOpen = () => {
    const next = !bellOpen
    setBellOpen(next)
    if (next) loadNotifs()
  }

  const handleMarkAll = async () => {
    await markAllNotificationsRead()
    setNotifs((prev) => prev.map((n) => ({ ...n, read: 1 })))
    onCountChange(0)
  }

  const handleNotifClick = (n: HRNotification) => {
    if (!n.read) {
      markNotificationRead(n.name)
      setNotifs((prev) => prev.map((x) => (x.name === n.name ? { ...x, read: 1 } : x)))
      onCountChange(Math.max(0, unreadCount - 1))
    }
    if (n.document_type && n.document_name && onNavigateToDoc) {
      setBellOpen(false)
      onNavigateToDoc(n.document_type, n.document_name)
    }
  }

  const unread = notifs.filter((n) => !n.read).length

  // Plain/transparent by default (matches the reference: only the profile avatar carries a
  // filled circle) — a hover handler adds a subtle background instead of a permanent one.
  const iconBtn = (overrides?: React.CSSProperties): React.CSSProperties => ({
    position: 'relative',
    width: 34,
    height: 34,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '50%',
    border: 'none',
    cursor: 'pointer',
    background: 'transparent',
    color: darkMode ? '#94a3b8' : '#6b7280',
    fontSize: 14,
    transition: 'background 0.15s',
    flexShrink: 0,
    ...overrides,
  })
  const hoverBg = darkMode ? '#2d3748' : '#f3f4f6'
  const withHover = (e: React.MouseEvent<HTMLButtonElement>, on: boolean) => {
    ;(e.currentTarget as HTMLElement).style.background = on ? hoverBg : 'transparent'
  }

  const dropBg = darkMode ? '#1a202c' : 'white'
  const dropBorder = darkMode ? '#2d3748' : '#e5e7eb'
  const textColor = darkMode ? '#e2e8f0' : '#1a2332'

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '14px 28px',
        borderBottom: `1px solid ${colors.border}`,
        background: colors.surface,
        position: 'sticky',
        top: 0,
        zIndex: 5,
      }}
    >
      <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700, color: colors.text }}>{title}</h2>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {/* Profile avatar */}
        <button style={iconBtn({ background: colors.accent, color: 'white', overflow: 'hidden' })} onClick={onViewProfile} title={t.common.myProfile}>
          {user?.user_image ? (
            <img src={user.user_image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" fill="currentColor" />
            </svg>
          )}
        </button>

        {/* Notification bell */}
        <div ref={bellRef} style={{ position: 'relative' }}>
          <button style={iconBtn()} onClick={handleBellOpen} title={t.common.notifications} onMouseEnter={(e) => withHover(e, true)} onMouseLeave={(e) => withHover(e, false)}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            {unreadCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: 2,
                  right: 2,
                  background: '#ef4444',
                  color: 'white',
                  fontSize: 9,
                  fontWeight: 700,
                  borderRadius: 999,
                  minWidth: 16,
                  height: 16,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 3px',
                  lineHeight: 1,
                }}
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {bellOpen && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: 'calc(100% + 8px)',
                width: 340,
                background: dropBg,
                borderRadius: 12,
                boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
                zIndex: 10000,
                border: `1px solid ${dropBorder}`,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  padding: '12px 16px',
                  borderBottom: `1px solid ${dropBorder}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: dropBg,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 700, color: textColor }}>
                  {t.common.notifications}
                  {unread > 0 && (
                    <span style={{ background: '#ef4444', color: 'white', fontSize: 10, fontWeight: 700, borderRadius: 999, padding: '2px 7px' }}>
                      {unread} new
                    </span>
                  )}
                </div>
                {unread > 0 && (
                  <button
                    onClick={handleMarkAll}
                    style={{ fontSize: 12, color: colors.accent, background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}
                  >
                    {t.common.markAllRead}
                  </button>
                )}
              </div>
              <div style={{ maxHeight: 380, overflowY: 'auto' }}>
                {loading && <div style={{ padding: 20, textAlign: 'center', color: '#aaa', fontSize: 13 }}>Loading…</div>}
                {!loading && notifs.length === 0 && (
                  <div style={{ padding: '36px 20px', textAlign: 'center', color: '#aaa' }}>
                    <div style={{ fontSize: 28, marginBottom: 8 }}>🔔</div>
                    <div style={{ fontSize: 13 }}>{t.common.noNotifications}</div>
                  </div>
                )}
                {!loading &&
                  notifs.map((n) => (
                    <div
                      key={n.name}
                      onClick={() => handleNotifClick(n)}
                      style={{
                        padding: '11px 16px',
                        borderBottom: `1px solid ${darkMode ? '#2d3748' : '#f5f5f5'}`,
                        display: 'flex',
                        gap: 10,
                        background: n.read ? dropBg : darkMode ? '#1e3a5f' : '#eff6ff',
                        cursor: 'pointer',
                        transition: 'background 0.12s',
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: 13,
                            fontWeight: n.read ? 400 : 600,
                            color: textColor,
                            marginBottom: 3,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {n.subject || `${n.document_type}: ${n.document_name}`}
                        </div>
                        {n.document_type && (
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              color: '#3b82f6',
                              background: darkMode ? 'rgba(59,130,246,0.15)' : '#eff6ff',
                              padding: '1px 7px',
                              borderRadius: 8,
                            }}
                          >
                            {n.document_type}
                            {n.document_name ? ` · ${n.document_name}` : ''}
                          </span>
                        )}
                        <div style={{ fontSize: 11, color: '#aaa', marginTop: 3 }}>{timeAgo(n.creation)}</div>
                      </div>
                      {!n.read && <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#3498db', flexShrink: 0, marginTop: 5 }} />}
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* Language toggle */}
        <button style={iconBtn()} onClick={toggleLang} title={isRTL() ? 'English' : 'العربية'} onMouseEnter={(e) => withHover(e, true)} onMouseLeave={(e) => withHover(e, false)}>
          <span style={{ fontSize: 13, fontWeight: 700, fontFamily: 'serif' }}>عA</span>
        </button>

        {/* Dark mode toggle */}
        <button style={iconBtn()} onClick={onToggleDark} title={darkMode ? t.common.lightMode : t.common.darkMode} onMouseEnter={(e) => withHover(e, true)} onMouseLeave={(e) => withHover(e, false)}>
          {darkMode ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" />
              <line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" />
              <line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          )}
        </button>

        {/* Logout */}
        <button
          style={iconBtn({ color: '#ef4444' })}
          onClick={onLogout}
          title={t.common.logout}
          onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = darkMode ? '#3d1515' : '#fee2e2')}
          onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = 'transparent')}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16,17 21,12 16,7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
        </button>
      </div>
    </div>
  )
}
