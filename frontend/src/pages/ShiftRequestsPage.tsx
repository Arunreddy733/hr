import { useEffect, useMemo, useState } from 'react'
import { getList, updateDoc, deleteDoc } from '../api/client'
import type { CurrentEmployee, CurrentUser, Page, ShiftRequest } from '../types'
import {
  Loading,
  EmptyState,
  StatusBadge,
  tableWrap,
  table,
  th,
  td,
  btnPrimary,
  btnSecondary,
  btnDanger,
  RowActions,
} from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { useT } from '../i18n'
import { showError } from '../components/Toast'
import { takeListPrefilter } from '../utils/prefill'

interface Row extends ShiftRequest {
  approver: string
  docstatus: number
}

export function ShiftRequestsPage({
  employee,
  user,
  isHRAdmin,
  onNavigate,
  onSelect,
}: {
  employee: CurrentEmployee | null
  user: CurrentUser | null
  isHRAdmin: boolean
  onNavigate: (p: Page) => void
  onSelect: (name: string) => void
}) {
  const t = useT()
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  // Seeded once from the Connections-panel handoff (read + cleared on mount).
  const [shiftTypeFilter, setShiftTypeFilter] = useState(() => takeListPrefilter().shift_type || '')
  const [status, setStatus] = useState('')

  function openView(r: Row) {
    onSelect(r.name)
    onNavigate('shift-request-detail')
  }

  function load() {
    setLoading(true)
    getList<Row>('Shift Request', {
      fields: ['name', 'employee', 'employee_name', 'shift_type', 'from_date', 'to_date', 'status', 'approver', 'docstatus'],
      filters: isHRAdmin ? {} : employee ? { employee: employee.name } : { employee: '' },
      order_by: 'creation desc',
    })
      .then(setRows)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load shift requests'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [employee, isHRAdmin])

  async function act(name: string, status: 'Approved' | 'Rejected') {
    try {
      await updateDoc('Shift Request', name, { status, docstatus: 1 })
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Action failed')
    }
  }

  async function handleDelete(name: string) {
    try {
      await deleteDoc('Shift Request', name)
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to delete shift request')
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
      {employee && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
          <button
            style={{ ...btnPrimary }}
            onClick={() => {
              // Clear any previously selected request, or the form opens in edit mode on it.
              onSelect('')
              onNavigate('shift-request-form')
            }}
          >
            + New Shift Request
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
                <th style={{ ...th }}>From</th>
                <th style={{ ...th }}>To</th>
                <th style={{ ...th }}>Status</th>
                <th style={{ ...th }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => {
                const canAct = r.docstatus === 0 && (isHRAdmin || r.approver === user?.name)
                return (
                  <tr key={r.name} style={{ cursor: 'pointer' }} onClick={() => openView(r)}>
                    {isHRAdmin && <td style={{ ...td }}>{r.employee_name}</td>}
                    <td style={{ ...td }}>{r.shift_type}</td>
                    <td style={{ ...td }}>{r.from_date}</td>
                    <td style={{ ...td }}>{r.to_date || ''}</td>
                    <td style={{ ...td }}>
                      <StatusBadge status={r.status} />
                    </td>
                    <td style={{ ...td }}>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
                        <RowActions
                          onView={() => openView(r)}
                          onEdit={isHRAdmin && r.docstatus === 0 ? () => openView(r) : undefined}
                          onDelete={isHRAdmin && r.docstatus === 0 ? () => handleDelete(r.name) : undefined}
                        />
                        {canAct && (
                          <>
                            <button style={{ ...btnSecondary, padding: '5px 10px' }} onClick={() => act(r.name, 'Approved')}>
                              Approve
                            </button>
                            <button style={{ ...btnDanger, padding: '5px 10px' }} onClick={() => act(r.name, 'Rejected')}>
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {filtered.length === 0 && <EmptyState text="No shift requests match your filters." />}
        </div>
      )}
    </div>
  )
}
