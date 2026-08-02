import { useEffect, useMemo, useState } from 'react'
import { getList, deleteDoc } from '../api/client'
import { getLinkOptions, type LinkOption } from '../api/hr'
import type { Page } from '../types'
import { Loading, EmptyState, StatusBadge, tableWrap, table, th, td, btnPrimary, RowActions } from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { Pagination, PAGE_SIZE } from '../components/Pagination'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

interface AllocationRow {
  name: string
  employee: string
  employee_name: string
  leave_type: string
  from_date: string
  to_date: string
  new_leaves_allocated?: number
  carry_forward?: number
  total_leaves_allocated?: number
  total_leaves_encashed?: number
  expired?: number
  docstatus: number
}

const DOCSTATUS = ['Draft', 'Submitted', 'Cancelled']

export function LeaveAllocationsPage({
  onNavigate,
  onSelect,
  isHRAdmin,
}: {
  onNavigate: (p: Page) => void
  onSelect: (name: string) => void
  isHRAdmin: boolean
}) {
  const t = useT()
  const [rows, setRows] = useState<AllocationRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [leaveType, setLeaveType] = useState('')
  const [status, setStatus] = useState('')
  const [leaveTypes, setLeaveTypes] = useState<LinkOption[]>([])
  const [page, setPage] = useState(1)

  function load() {
    setLoading(true)
    getList<AllocationRow>('Leave Allocation', {
      fields: [
        'name',
        'employee',
        'employee_name',
        'leave_type',
        'from_date',
        'to_date',
        'new_leaves_allocated',
        'carry_forward',
        'total_leaves_allocated',
        'total_leaves_encashed',
        'expired',
        'docstatus',
      ],
      order_by: 'from_date desc',
    })
      .then(setRows)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load leave allocations'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])
  useEffect(() => {
    getLinkOptions('Leave Type').then(setLeaveTypes).catch(() => {})
  }, [])
  useEffect(() => setPage(1), [search, leaveType, status])

  async function handleDelete(name: string) {
    try {
      await deleteDoc('Leave Allocation', name)
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to delete leave allocation')
    }
  }

  function open(name: string) {
    onSelect(name)
    onNavigate('leave-allocation-form')
  }

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        if (search && !(r.employee_name || '').toLowerCase().includes(search.toLowerCase())) return false
        if (leaveType && r.leave_type !== leaveType) return false
        if (status && DOCSTATUS[r.docstatus] !== status) return false
        return true
      }),
    [rows, search, leaveType, status]
  )
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  if (loading) return <Loading />

  return (
    <div>
      {isHRAdmin && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
          <button style={{ ...btnPrimary }} onClick={() => open('')}>
            + {t.common.new} Leave Allocation
          </button>
        </div>
      )}

      <FilterSection>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px 14px' }}>
          <div>
            <label style={{ ...fLbl }}>{t.filter.searchEmployee}</label>
            <input style={{ ...fInp }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.filter.searchEmployee} />
          </div>
          <div>
            <label style={{ ...fLbl }}>{t.filter.leaveType}</label>
            <select style={{ ...fInp }} value={leaveType} onChange={(e) => setLeaveType(e.target.value)}>
              <option value="">{t.filter.allLeaveTypes}</option>
              {leaveTypes.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ ...fLbl }}>{t.fields.docstatus}</label>
            <select style={{ ...fInp }} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">{t.common.all}</option>
              {DOCSTATUS.map((s) => (
                <option key={s} value={s}>
                  {s}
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
              <th style={{ ...th }}>{t.fields.employee}</th>
              <th style={{ ...th }}>{t.fields.leaveType}</th>
              <th style={{ ...th }}>{t.fields.fromDate}</th>
              <th style={{ ...th }}>{t.fields.toDate}</th>
              <th style={{ ...th }}>{t.fields.newLeavesAllocated}</th>
              <th style={{ ...th }}>{t.fields.totalLeavesAllocated}</th>
              <th style={{ ...th }}>{t.fields.docstatus}</th>
              <th style={{ ...th }}>{t.common.actions}</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((r) => (
              <tr key={r.name} style={{ cursor: 'pointer' }} onClick={() => open(r.name)}>
                <td style={{ ...td }}>{r.employee_name || r.employee}</td>
                <td style={{ ...td }}>{r.leave_type}</td>
                <td style={{ ...td }}>{r.from_date}</td>
                <td style={{ ...td }}>{r.to_date}</td>
                <td style={{ ...td }}>{r.new_leaves_allocated ?? 0}</td>
                <td style={{ ...td }}>{r.total_leaves_allocated ?? 0}</td>
                <td style={{ ...td }}>
                  <StatusBadge status={r.expired ? 'Expired' : DOCSTATUS[r.docstatus]} />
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
        {filtered.length === 0 && <EmptyState text="No leave allocations match your filters." />}
        <Pagination page={page} setPage={setPage} total={filtered.length} />
      </div>
    </div>
  )
}
