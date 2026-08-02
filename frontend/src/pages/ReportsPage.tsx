import { useEffect, useMemo, useState } from 'react'
import { getHRReports, type HRReport } from '../api/hr'
import type { Page } from '../types'
import { colors, Loading, EmptyState, btnSecondary } from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { useT } from '../i18n'

// The order groups appear in. Anything the backend reports under a group not listed here
// still renders — it just sorts to the end.
const GROUP_ORDER = [
  'Attendance & Shift',
  'Leaves',
  'Employee',
  'Recruitment',
  'Performance',
  'Expense Claims',
  'Payroll',
  'HR App',
  'Other',
]

const GROUP_ACCENT: Record<string, string> = {
  'Attendance & Shift': colors.blue,
  Leaves: colors.teal,
  Employee: colors.accent,
  Recruitment: colors.purple,
  Performance: colors.warning,
  'Expense Claims': colors.danger,
  Payroll: colors.success,
  'HR App': colors.accent,
  Other: colors.textMuted,
}

export function ReportsPage({
  onNavigate,
  onSelect,
}: {
  onNavigate: (p: Page) => void
  onSelect: (name: string) => void
}) {
  const t = useT()
  const [reports, setReports] = useState<HRReport[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [group, setGroup] = useState('')

  useEffect(() => {
    getHRReports()
      .then(setReports)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load reports'))
      .finally(() => setLoading(false))
  }, [])

  const groups = useMemo(() => {
    const present = [...new Set(reports.map((r) => r.group))]
    return present.sort((a, b) => {
      const ai = GROUP_ORDER.indexOf(a)
      const bi = GROUP_ORDER.indexOf(b)
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi)
    })
  }, [reports])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return reports.filter((r) => {
      if (group && r.group !== group) return false
      if (!q) return true
      return (
        r.name.toLowerCase().includes(q) ||
        (r.description || '').toLowerCase().includes(q) ||
        (r.ref_doctype || '').toLowerCase().includes(q)
      )
    })
  }, [reports, search, group])

  function open(r: HRReport) {
    onSelect(r.name)
    onNavigate('report-view')
  }

  if (loading) return <Loading />
  if (error) {
    return (
      <div style={{ padding: 20, background: colors.dangerSoft, color: colors.danger, borderRadius: 10, fontSize: 14 }}>
        {error}
      </div>
    )
  }

  return (
    <div>
      <div style={{ fontSize: 13.5, color: colors.textMuted, marginBottom: 14 }}>
        {t.reports.intro} <strong>{reports.length}</strong> {t.reports.introTail}
      </div>

      <FilterSection>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px 14px' }}>
          <div>
            <label style={{ ...fLbl }}>{t.common.search}</label>
            <input style={{ ...fInp }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search reports…" />
          </div>
          <div>
            <label style={{ ...fLbl }}>{t.reports.category}</label>
            <select style={{ ...fInp }} value={group} onChange={(e) => setGroup(e.target.value)}>
              <option value="">{t.common.all}</option>
              {groups.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        </div>
      </FilterSection>

      {groups
        .filter((g) => filtered.some((r) => r.group === g))
        .map((g) => (
          <div key={g} style={{ marginBottom: 24 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 9,
                fontSize: 12,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
                color: colors.textMuted,
                marginBottom: 10,
              }}
            >
              <span style={{ width: 9, height: 9, borderRadius: '50%', background: GROUP_ACCENT[g] || colors.textMuted }} />
              {g}
              <span style={{ fontWeight: 500, textTransform: 'none', letterSpacing: 0 }}>
                ({filtered.filter((r) => r.group === g).length})
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 12 }}>
              {filtered
                .filter((r) => r.group === g)
                .map((r) => (
                  <div
                    key={r.name}
                    onClick={() => open(r)}
                    style={{
                      background: colors.surface,
                      border: `1px solid ${colors.border}`,
                      borderTop: `3px solid ${GROUP_ACCENT[g] || colors.accent}`,
                      borderRadius: 10,
                      padding: '14px 16px',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                      transition: 'box-shadow 0.15s',
                    }}
                    onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.boxShadow = '0 3px 12px rgba(0,0,0,0.10)')}
                    onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.boxShadow = 'none')}
                  >
                    <div style={{ fontSize: 14.5, fontWeight: 700, color: colors.text }}>{r.name}</div>
                    {r.description && (
                      <div style={{ fontSize: 12.5, color: colors.textMuted, lineHeight: 1.45 }}>{r.description}</div>
                    )}
                    <div style={{ display: 'flex', gap: 6, marginTop: 'auto', paddingTop: 8, flexWrap: 'wrap' }}>
                      <Tag text={r.ref_doctype} />
                      <Tag text={r.filters.length ? `${r.filters.length} ${t.reports.filtersTag}` : t.reports.noFilters} />
                      {r.is_standard === 'No' && <Tag text={t.reports.custom} accent />}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        ))}

      {filtered.length === 0 && <EmptyState text={t.reports.none} />}

      <div style={{ marginTop: 8 }}>
        <button style={{ ...btnSecondary }} onClick={() => setSearch('')} hidden={!search}>
          {t.common.clear}
        </button>
      </div>
    </div>
  )
}

function Tag({ text, accent }: { text: string; accent?: boolean }) {
  return (
    <span
      style={{
        fontSize: 11,
        fontWeight: 600,
        padding: '2px 8px',
        borderRadius: 999,
        background: accent ? colors.accentSoft : colors.fieldBg,
        color: accent ? colors.accent : colors.textMuted,
        whiteSpace: 'nowrap',
      }}
    >
      {text}
    </span>
  )
}
