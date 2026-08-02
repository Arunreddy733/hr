import { useEffect, useState, useCallback } from 'react'
import { getDocVersions, type DocVersion } from '../api/hr'
import { colors } from './common'

interface Change {
  field: string
  oldVal: string
  newVal: string
}

interface ParsedEntry {
  name: string
  owner: string
  creation: string
  changes: Change[]
  added: number
  removed: number
}

function timeAgo(dateStr: string): string {
  if (!dateStr) return ''
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000
  if (diff < 60) return `${Math.floor(diff)}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function fmtField(f: string): string {
  return (f || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

function fmtVal(v: unknown): string {
  if (v === null || v === undefined || v === '') return '(empty)'
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

function userLabel(owner: string): string {
  return (owner || 'Unknown').replace(/@.*/, '').replace(/[._]/g, ' ')
}

function userInitials(owner: string): string {
  return userLabel(owner).split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('')
}

function parseEntry(entry: DocVersion): ParsedEntry {
  let data: any = {}
  try {
    data = JSON.parse(entry.data || '{}')
  } catch {
    /* ignore */
  }
  const changes: Change[] = (data.changed || []).map((c: any[]) => ({
    field: c[0] || '',
    oldVal: fmtVal(c[1]),
    newVal: fmtVal(c[2]),
  }))
  return {
    name: entry.name,
    owner: entry.owner,
    creation: entry.creation,
    changes,
    added: (data.added || []).length,
    removed: (data.removed || []).length,
  }
}

export function ActivityLog({
  doctype,
  docname,
  docCreation,
  docOwner,
}: {
  doctype: string
  docname: string
  docCreation?: string
  docOwner?: string
}) {
  const [entries, setEntries] = useState<ParsedEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [collapsed, setCollapsed] = useState(true)

  const load = useCallback(() => {
    setLoading(true)
    getDocVersions(doctype, docname)
      .then((r) => setEntries((r || []).map(parseEntry)))
      .finally(() => setLoading(false))
  }, [doctype, docname])

  useEffect(() => {
    if (!collapsed) load()
  }, [collapsed, load])

  const dot = (color: string): React.CSSProperties => ({
    position: 'absolute',
    left: -14,
    top: 14,
    width: 9,
    height: 9,
    borderRadius: '50%',
    background: color,
    border: `2px solid ${colors.surface}`,
  })

  return (
    <div style={{ background: colors.surface, borderRadius: 10, border: `1px solid ${colors.border}`, overflow: 'hidden' }}>
      <div
        onClick={() => setCollapsed((c) => !c)}
        style={{
          padding: '12px 18px',
          borderBottom: collapsed ? 'none' : `1px solid ${colors.border}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          cursor: 'pointer',
          userSelect: 'none',
        }}
      >
        <div style={{ fontSize: 13.5, fontWeight: 700, color: colors.text }}>Activity Log</div>
        <span style={{ color: colors.textMuted, fontSize: 11 }}>{collapsed ? '▼' : '▲'}</span>
      </div>

      {!collapsed && (
        <div style={{ padding: '16px 18px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', color: colors.textMuted, fontSize: 13, padding: '12px 0' }}>Loading…</div>
          ) : (
            <div style={{ position: 'relative', paddingLeft: 18 }}>
              <div style={{ position: 'absolute', left: 8, top: 0, bottom: 0, width: 2, background: colors.border }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {entries.map((entry, idx) => (
                  <div key={entry.name} style={{ position: 'relative', paddingLeft: 10 }}>
                    <div style={dot(idx === 0 ? colors.accent : colors.textMuted)} />
                    <div style={{ background: colors.bg, borderRadius: 8, padding: '9px 12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                        <div
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: '50%',
                            background: colors.accent,
                            color: '#fff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 9,
                            fontWeight: 700,
                            flexShrink: 0,
                          }}
                        >
                          {userInitials(entry.owner)}
                        </div>
                        <span style={{ fontSize: 12, fontWeight: 600, color: colors.text }}>{userLabel(entry.owner)}</span>
                        <span style={{ fontSize: 11, color: colors.textMuted, marginLeft: 'auto' }}>{timeAgo(entry.creation)}</span>
                      </div>
                      {entry.changes.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                          {entry.changes.map((ch, i) => (
                            <div key={i} style={{ fontSize: 12, lineHeight: 1.5 }}>
                              <span style={{ fontWeight: 600, color: colors.accent }}>{fmtField(ch.field)}</span>
                              <span style={{ color: colors.textMuted }}> changed from </span>
                              <span style={{ padding: '1px 5px', background: colors.dangerSoft, color: colors.danger, borderRadius: 3, fontSize: 11 }}>
                                {ch.oldVal}
                              </span>
                              <span style={{ color: colors.textMuted }}> → </span>
                              <span style={{ padding: '1px 5px', background: colors.successSoft, color: colors.success, borderRadius: 3, fontSize: 11 }}>
                                {ch.newVal}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div style={{ fontSize: 12, color: colors.textMuted, fontStyle: 'italic' }}>
                          Document updated
                          {entry.added > 0 && <span> · +{entry.added} row(s)</span>}
                          {entry.removed > 0 && <span> · -{entry.removed} row(s)</span>}
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {docCreation && docOwner && (
                  <div style={{ position: 'relative', paddingLeft: 10 }}>
                    <div style={dot(colors.success)} />
                    <div style={{ background: colors.successSoft, borderRadius: 8, padding: '9px 12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                        <span style={{ fontSize: 12, fontWeight: 600, color: colors.text }}>{userLabel(docOwner)}</span>
                        <span style={{ fontSize: 11, color: colors.textMuted, marginLeft: 'auto' }}>{timeAgo(docCreation)}</span>
                      </div>
                      <div style={{ fontSize: 12, color: colors.success, fontWeight: 600 }}>✓ Created</div>
                    </div>
                  </div>
                )}

                {entries.length === 0 && !docCreation && (
                  <div style={{ textAlign: 'center', color: colors.textMuted, fontSize: 13, padding: '8px 0', fontStyle: 'italic' }}>
                    No activity recorded.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
