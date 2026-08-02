import { card, colors } from './common'

export function StatCard({
  label,
  value,
  hint,
  accent,
}: {
  label: string
  value: string | number
  hint?: string
  accent?: string
}) {
  return (
    <div
      style={{
        ...card,
        padding: '16px 18px',
        minWidth: 160,
        flex: '1 1 160px',
        borderTop: `3px solid ${accent || colors.accent}`,
      }}
    >
      <div style={{ fontSize: 12.5, fontWeight: 600, color: colors.textMuted, marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 700, color: accent || colors.text }}>{value}</div>
      {hint && <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 4 }}>{hint}</div>}
    </div>
  )
}
