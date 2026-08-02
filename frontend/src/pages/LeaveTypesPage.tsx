import { useEffect, useMemo, useState } from 'react'
import { getList, deleteDoc } from '../api/client'
import type { Page } from '../types'
import { Loading, EmptyState, StatusBadge, tableWrap, table, th, td, btnPrimary, RowActions } from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { Pagination, PAGE_SIZE } from '../components/Pagination'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

interface LeaveTypeRow {
  name: string
  max_leaves_allowed?: number
  max_continuous_days_allowed?: number
  is_carry_forward?: number
  is_lwp?: number
  is_earned_leave?: number
  allow_encashment?: number
  is_optional_leave?: number
}

const FLAGS: { key: keyof LeaveTypeRow; label: string }[] = [
  { key: 'is_carry_forward', label: 'Carry Forward' },
  { key: 'is_lwp', label: 'Without Pay' },
  { key: 'is_earned_leave', label: 'Earned' },
  { key: 'allow_encashment', label: 'Encashable' },
  { key: 'is_optional_leave', label: 'Optional' },
]

export function LeaveTypesPage({
  onNavigate,
  onSelect,
  isHRAdmin,
}: {
  onNavigate: (p: Page) => void
  onSelect: (name: string) => void
  isHRAdmin: boolean
}) {
  const t = useT()
  const [rows, setRows] = useState<LeaveTypeRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [flag, setFlag] = useState('')
  const [page, setPage] = useState(1)

  function load() {
    setLoading(true)
    getList<LeaveTypeRow>('Leave Type', {
      fields: [
        'name',
        'max_leaves_allowed',
        'max_continuous_days_allowed',
        'is_carry_forward',
        'is_lwp',
        'is_earned_leave',
        'allow_encashment',
        'is_optional_leave',
      ],
      order_by: 'name asc',
    })
      .then(setRows)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load leave types'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])
  useEffect(() => setPage(1), [search, flag])

  async function handleDelete(name: string) {
    try {
      await deleteDoc('Leave Type', name)
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to delete leave type')
    }
  }

  function open(name: string) {
    onSelect(name)
    onNavigate('leave-type-form')
  }

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        if (search && !r.name.toLowerCase().includes(search.toLowerCase())) return false
        if (flag && !Number(r[flag as keyof LeaveTypeRow] || 0)) return false
        return true
      }),
    [rows, search, flag]
  )
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  if (loading) return <Loading />

  return (
    <div>
      {isHRAdmin && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
          <button style={{ ...btnPrimary }} onClick={() => open('')}>
            + {t.common.new} {t.fields.leaveType}
          </button>
        </div>
      )}

      <FilterSection>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px 14px' }}>
          <div>
            <label style={{ ...fLbl }}>{t.common.search}</label>
            <input style={{ ...fInp }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search leave type…" />
          </div>
          <div>
            <label style={{ ...fLbl }}>Behaviour</label>
            <select style={{ ...fInp }} value={flag} onChange={(e) => setFlag(e.target.value)}>
              <option value="">{t.common.all}</option>
              {FLAGS.map((f) => (
                <option key={f.key as string} value={f.key as string}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </FilterSection>

      <div style={{ ...tableWrap }}>
        <table style={{ ...table }}>
          <thead>
            <tr>
              <th style={{ ...th }}>{t.fields.leaveTypeName}</th>
              <th style={{ ...th }}>Max Allocation</th>
              <th style={{ ...th }}>Max Consecutive</th>
              <th style={{ ...th }}>Behaviour</th>
              <th style={{ ...th }}>{t.common.actions}</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((r) => (
              <tr key={r.name} style={{ cursor: 'pointer' }} onClick={() => open(r.name)}>
                <td style={{ ...td }}>{r.name}</td>
                <td style={{ ...td }}>{r.max_leaves_allowed || ''}</td>
                <td style={{ ...td }}>{r.max_continuous_days_allowed || ''}</td>
                <td style={{ ...td }}>
                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                    {FLAGS.filter((f) => Number(r[f.key] || 0)).map((f) => (
                      <StatusBadge key={f.key as string} status={f.label} />
                    ))}
                    {!FLAGS.some((f) => Number(r[f.key] || 0)) && ''}
                  </div>
                </td>
                <td style={{ ...td }}>
                  <div onClick={(e) => e.stopPropagation()}>
                    <RowActions
                      onView={() => open(r.name)}
                      onEdit={isHRAdmin ? () => open(r.name) : undefined}
                      onDelete={isHRAdmin ? () => handleDelete(r.name) : undefined}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <EmptyState text="No leave types match your filters." />}
        <Pagination page={page} setPage={setPage} total={filtered.length} />
      </div>
    </div>
  )
}
