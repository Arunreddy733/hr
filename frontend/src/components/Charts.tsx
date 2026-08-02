import { useState } from 'react'
import { colors } from './common'
import type { ChartPoint } from '../api/hr'

// Fixed-order categorical palette (validated for CVD-safe adjacent contrast —
// see the dataviz skill's reference palette). Never cycle/reassign by rank.
const CATEGORICAL = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#4a3aa7', '#e34948']

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

function arcPath(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle)
  const end = polarToCartesian(cx, cy, r, startAngle)
  const largeArc = endAngle - startAngle > 180 ? 1 : 0
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`
}

export function DonutChart({ data, title }: { data: ChartPoint[]; title?: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const total = data.reduce((s, d) => s + d.value, 0)

  if (!data.length || total === 0) {
    return (
      <div style={{ padding: '30px 0', textAlign: 'center', color: colors.textMuted, fontSize: 13 }}>
        No data to chart yet.
      </div>
    )
  }

  const cx = 90
  const cy = 90
  const r = 70
  const strokeWidth = 26
  let cursor = 0
  const segments = data.map((d, i) => {
    const angle = (d.value / total) * 360
    const gap = data.length > 1 ? 2 : 0
    const start = cursor + gap / 2
    const end = cursor + angle - gap / 2
    cursor += angle
    return { ...d, start, end, color: CATEGORICAL[i % CATEGORICAL.length] }
  })

  return (
    <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
      <div style={{ position: 'relative', flexShrink: 0 }}>
        <svg width={180} height={180} viewBox="0 0 180 180">
          {segments.map((s, i) => (
            <path
              key={s.label}
              d={arcPath(cx, cy, r, s.start, s.end)}
              fill="none"
              stroke={s.color}
              strokeWidth={hover === i ? strokeWidth + 4 : strokeWidth}
              strokeLinecap="round"
              style={{ transition: 'stroke-width 0.12s', cursor: 'pointer' }}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            />
          ))}
          <text x={cx} y={cy - 4} textAnchor="middle" fontSize={22} fontWeight={700} fill={colors.text}>
            {hover !== null ? segments[hover].value : total}
          </text>
          <text x={cx} y={cy + 16} textAnchor="middle" fontSize={11} fill={colors.textMuted}>
            {hover !== null ? segments[hover].label : title || 'Total'}
          </text>
        </svg>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7, minWidth: 140 }}>
        {segments.map((s, i) => (
          <div
            key={s.label}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'default', opacity: hover === null || hover === i ? 1 : 0.5 }}
          >
            <span style={{ width: 10, height: 10, borderRadius: 3, background: s.color, flexShrink: 0 }} />
            <span style={{ color: colors.text, flex: 1 }}>{s.label}</span>
            <span style={{ color: colors.textMuted, fontWeight: 600 }}>{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function BarChart({ data }: { data: ChartPoint[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(1, ...data.map((d) => d.value))

  if (!data.length) {
    return (
      <div style={{ padding: '30px 0', textAlign: 'center', color: colors.textMuted, fontSize: 13 }}>
        No data to chart yet.
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {data.map((d, i) => (
        <div
          key={d.label}
          onMouseEnter={() => setHover(i)}
          onMouseLeave={() => setHover(null)}
          style={{ display: 'flex', alignItems: 'center', gap: 10 }}
        >
          <div style={{ width: 110, fontSize: 12, color: colors.textMuted, flexShrink: 0, textAlign: 'right' }}>{d.label}</div>
          <div style={{ flex: 1, background: colors.bg, borderRadius: 4, height: 18, position: 'relative' }}>
            <div
              style={{
                width: `${(d.value / max) * 100}%`,
                height: '100%',
                borderRadius: 4,
                background: CATEGORICAL[i % CATEGORICAL.length],
                opacity: hover === null || hover === i ? 1 : 0.5,
                transition: 'width 0.2s',
                minWidth: d.value > 0 ? 4 : 0,
              }}
            />
          </div>
          <div style={{ width: 32, fontSize: 12.5, fontWeight: 700, color: colors.text }}>{d.value}</div>
        </div>
      ))}
    </div>
  )
}
