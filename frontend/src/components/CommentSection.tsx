import { useEffect, useState, useCallback } from 'react'
import { getDocComments, postDocComment, type DocComment } from '../api/hr'
import { colors } from './common'
import { showError } from './Toast'

function timeAgo(dateStr: string): string {
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000
  if (diff < 60) return `${Math.floor(diff)}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function initials(name: string): string {
  if (!name) return 'U'
  const parts = name.replace(/@.*/, '').replace(/[._-]/g, ' ').split(' ').filter(Boolean)
  return parts.slice(0, 2).map((p) => p[0].toUpperCase()).join('')
}

export function CommentSection({ doctype, docname }: { doctype: string; docname: string }) {
  const [comments, setComments] = useState<DocComment[]>([])
  const [loading, setLoading] = useState(true)
  const [collapsed, setCollapsed] = useState(false)
  const [text, setText] = useState('')
  const [posting, setPosting] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    getDocComments(doctype, docname)
      .then((r) => setComments(r || []))
      .finally(() => setLoading(false))
  }, [doctype, docname])

  useEffect(load, [load])

  async function submit() {
    const trimmed = text.trim()
    if (!trimmed || posting) return
    setPosting(true)
    try {
      await postDocComment(doctype, docname, trimmed)
      setText('')
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to post comment')
    } finally {
      setPosting(false)
    }
  }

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
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 700, color: colors.text }}>
          Comments
          {comments.length > 0 && (
            <span style={{ background: colors.accentSoft, color: colors.accent, fontSize: 11, fontWeight: 700, borderRadius: 10, padding: '2px 8px' }}>
              {comments.length}
            </span>
          )}
        </div>
        <span style={{ color: colors.textMuted, fontSize: 11 }}>{collapsed ? '▼' : '▲'}</span>
      </div>

      {!collapsed && (
        <div style={{ padding: '16px 18px' }}>
          {loading && <div style={{ textAlign: 'center', color: colors.textMuted, fontSize: 13, padding: '12px 0' }}>Loading…</div>}
          {!loading && comments.length === 0 && (
            <div style={{ textAlign: 'center', color: colors.textMuted, fontSize: 13, padding: '8px 0', fontStyle: 'italic' }}>
              No comments yet.
            </div>
          )}
          {!loading && comments.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
              {comments.map((c) => {
                const displayName = c.comment_by || c.comment_email || c.owner
                return (
                  <div key={c.name} style={{ display: 'flex', gap: 10, padding: '10px 12px', background: colors.bg, borderRadius: 8 }}>
                    <div
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: '50%',
                        background: colors.accent,
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 11,
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    >
                      {initials(displayName)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 3 }}>
                        <span style={{ fontSize: 12.5, fontWeight: 700, color: colors.text }}>{displayName}</span>
                        <span style={{ fontSize: 11, color: colors.textMuted }}>{timeAgo(c.creation)}</span>
                      </div>
                      <div style={{ fontSize: 13, color: colors.text, lineHeight: 1.5, wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
                        {c.content}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          <div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit()
              }}
              placeholder="Add a comment…"
              rows={2}
              style={{
                width: '100%',
                padding: '9px 11px',
                border: `1px solid ${colors.border}`,
                borderRadius: 7,
                fontSize: 13,
                fontFamily: 'inherit',
                resize: 'vertical',
                boxSizing: 'border-box',
                outline: 'none',
                color: colors.text,
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
              <button
                onClick={submit}
                disabled={!text.trim() || posting}
                style={{
                  padding: '7px 16px',
                  background: colors.accent,
                  color: '#fff',
                  border: 'none',
                  borderRadius: 7,
                  cursor: !text.trim() || posting ? 'not-allowed' : 'pointer',
                  fontSize: 13,
                  fontWeight: 600,
                  opacity: !text.trim() || posting ? 0.6 : 1,
                }}
              >
                {posting ? 'Posting…' : 'Post'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
