import { useEffect, useMemo, useState } from 'react'
import { getList, deleteDoc } from '../api/client'
import type { CurrentEmployee, Page, ShiftAssignment } from '../types'
import {
  Loading,
  EmptyState,
  StatusBadge,
  tableWrap,
  table,
  th,
  td,
  btnPrimary,
  RowActions,
} from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { useT } from '../i18n'
import { showError } from '../components/Toast'
import { takeListPrefilter } from '../utils/prefill'

export function ShiftAssignmentsPage({
  employee,
  isHRAdmin,
  onNavigate,
  onSelect,
}: {
  employee: CurrentEmployee | null
  isHRAdmin: boolean
  onNavigate: (p: Page) => void
  onSelect: (name: string) => void
}) {
  const t = useT()
  const [rows, setRows] = useState<ShiftAssignment[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  // Seeded once from the Connections-panel handoff (read + cleared on mount).
  const [shiftTypeFilter, setShiftTypeFilter] = useState(() => takeListPrefilter().shift_type || '')
  const [status, setStatus] = useState('')

  function openView(r: ShiftAssignment) {
    onSelect(r.name)
    onNavigate('shift-assignment-detail')
  }

  function load() {
    setLoading(true)
    getList<ShiftAssignment>('Shift Assignment', {
      fields: ['name', 'employee', 'employee_name', 'shift_type', 'start_date', 'end_date', 'status'],
      filters: isHRAdmin ? {} : employee ? { employee: employee.name } : { employee: '' },
      order_by: 'start_date desc',
    })
      .then(setRows)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load shift assignments'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [employee, isHRAdmin])

  async function handleDelete(name: string) {
    try {
      await deleteDoc('Shift Assignment', name)
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to delete shift assignment')
    }
  }

  const shiftTypeOptions = useMemo(
    () => Array.from(new Set(rows.map((r) => r.shift_type).filter(Boolean))) as string[],
    [rows]
  )
  const statuses = useMemo(
    () => Array.from(new Set(rows.map((r) => r.status).filter(Boolean))) as string[],
    [rows]
  )

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (shiftTypeFilter && r.shift_type !== shiftTypeFilter) return false
      if (status && r.status !== status) return false
      if (search) {
        const q = search.toLowerCase()
        if (!r.employee_name?.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [rows, search, shiftTypeFilter, status])

  return (
    <div>
      {isHRAdmin && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
          <button
            style={{ ...btnPrimary }}
            onClick={() => {
              onSelect('')
              onNavigate('shift-assignment-form')
            }}
          >
            + New Shift Assignment
          </button>
        </div>
      )}

      <FilterSection>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px 14px' }}>
          <div>
            <label style={{ ...fLbl }}>{t.common.search}</label>
            <input style={{ ...fInp }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.filter.searchEmployee} />
          </div>
          <div>
            <label style={{ ...fLbl }}>{t.filter.shiftType}</label>
            <select style={{ ...fInp }} value={shiftTypeFilter} onChange={(e) => setShiftTypeFilter(e.target.value)}>
              <option value="">{t.filter.allShiftTypes}</option>
              {shiftTypeOptions.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ ...fLbl }}>{t.common.status}</label>
            <select style={{ ...fInp }} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">{t.filter.allStatuses}</option>
              {statuses.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
        </div>
      </FilterSection>

      {loading ? (
        <Loading />
      ) : (
        <div style={{ ...tableWrap }}>
          <table style={{ ...table }}>
            <thead>
              <tr>
                {isHRAdmin && <th style={{ ...th }}>Employee</th>}
                <th style={{ ...th }}>Shift Type</th>
                <th style={{ ...th }}>Start</th>
                <th style={{ ...th }}>End</th>
                <th style={{ ...th }}>Status</th>
                <th style={{ ...th }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.name} style={{ cursor: 'pointer' }} onClick={() => openView(r)}>
                  {isHRAdmin && <td style={{ ...td }}>{r.employee_name}</td>}
                  <td style={{ ...td }}>{r.shift_type}</td>
                  <td style={{ ...td }}>{r.start_date}</td>
                  <td style={{ ...td }}>{r.end_date || ''}</td>
                  <td style={{ ...td }}>
                    <StatusBadge status={r.status} />
                  </td>
                  <td style={{ ...td }}>
                    <div onClick={(e) => e.stopPropagation()}>
                      <RowActions onView={() => openView(r)} onEdit={isHRAdmin ? () => openView(r) : undefined} onDelete={isHRAdmin ? () => handleDelete(r.name) : undefined} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <EmptyState text="No shift assignments match your filters." />}
        </div>
      )}
    </div>
  )
}
