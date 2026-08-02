import { colors, statusColor } from './common'

export interface WorkflowAction {
  label: string
  onClick: () => void
  variant?: 'primary' | 'danger' | 'secondary'
  loading?: boolean
}

export function WorkflowPanel({
  currentState,
  description,
  actions,
}: {
  currentState: string
  description?: string
  actions: WorkflowAction[]
}) {
  const { color, bg } = statusColor(currentState)

  const btnStyle = (variant: WorkflowAction['variant'] = 'primary'): React.CSSProperties => {
    const base: React.CSSProperties = {
      width: '100%',
      padding: '11px 16px',
      borderRadius: 8,
      border: 'none',
      fontSize: 13.5,
      fontWeight: 700,
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    }
    if (variant === 'danger') return { ...base, background: colors.danger, color: '#fff' }
    if (variant === 'secondary') return { ...base, background: colors.bg, color: colors.text, border: `1px solid ${colors.border}` }
    return { ...base, background: colors.accent, color: '#fff' }
  }

  return (
    <div style={{ background: colors.surface, borderRadius: 10, border: `1px solid ${colors.border}`, overflow: 'hidden' }}>
      <div style={{ padding: '14px 18px', borderBottom: `1px solid ${colors.border}`, fontSize: 14, fontWeight: 700, color: colors.text }}>
        Workflow Actions
      </div>

      <div style={{ padding: 18 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 8 }}>
          Current State
        </div>
        <div
          style={{
            background: bg,
            color,
            borderRadius: 8,
            padding: '14px 16px',
            fontSize: 17,
            fontWeight: 700,
            marginBottom: description ? 14 : 18,
          }}
        >
          {currentState}
        </div>

        {description && (
          <div style={{ fontSize: 12.5, color: colors.textMuted, lineHeight: 1.5, marginBottom: 18 }}>{description}</div>
        )}

        <div style={{ fontSize: 11.5, color: colors.textMuted, marginBottom: 12 }}>
          Available Actions ({actions.length})
        </div>

        {actions.length === 0 ? (
          <div style={{ fontSize: 12.5, color: colors.textMuted, fontStyle: 'italic' }}>
            No actions available for this state.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {actions.map((a) => (
              <button key={a.label} style={btnStyle(a.variant)} disabled={a.loading} onClick={a.onClick}>
                {a.loading ? 'Working…' : a.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
