import { useEffect, useMemo, useState } from 'react'
import { getLeaveApplications } from '../api/hr'
import { getList, deleteDoc } from '../api/client'
import type { CurrentEmployee, LeaveApplication, Page } from '../types'
import { Loading, EmptyState, StatusBadge, tableWrap, table, th, td, RowActions, btnPrimary } from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

export function LeavesPage({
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
  const [rows, setRows] = useState<LeaveApplication[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [leaveType, setLeaveType] = useState('')
  const [status, setStatus] = useState('')

  function load() {
    setLoading(true)
    const req = isHRAdmin
      ? getList<LeaveApplication>('Leave Application', {
          fields: ['name', 'employee', 'employee_name', 'leave_type', 'from_date', 'to_date', 'total_leave_days', 'description', 'status', 'posting_date'],
          order_by: 'from_date desc',
        })
      : employee
        ? getLeaveApplications(employee.name).then((r) => r || [])
        : Promise.resolve([])
    return req
      .then((r) => setRows(r || []))
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load leave applications'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [employee, isHRAdmin])

  async function handleDelete(name: string) {
    try {
      await deleteDoc('Leave Application', name)
      await load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to delete leave application')
    }
  }

  function openView(r: LeaveApplication) {
    onSelect(r.name)
    onNavigate('leave-application-form')
  }

  const leaveTypes = useMemo(
    () => Array.from(new Set(rows.map((r) => r.leave_type).filter(Boolean))) as string[],
    [rows]
  )
  const statuses = useMemo(
    () => Array.from(new Set(rows.map((r) => r.status).filter(Boolean))) as string[],
    [rows]
  )

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (leaveType && r.leave_type !== leaveType) return false
      if (status && r.status !== status) return false
      if (search) {
        const q = search.toLowerCase()
        if (!r.employee_name?.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [rows, search, leaveType, status])

  if (!employee && !isHRAdmin) return <EmptyState text="No Employee record linked to your account." />
  if (loading) return <Loading />

  return (
    <div>
      {isHRAdmin && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
          <button
            style={{ ...btnPrimary }}
            onClick={() => {
              onSelect('')
              onNavigate('leave-application-form')
            }}
          >
            + New Leave Application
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
            <label style={{ ...fLbl }}>{t.filter.leaveType}</label>
            <select style={{ ...fInp }} value={leaveType} onChange={(e) => setLeaveType(e.target.value)}>
              <option value="">{t.filter.allLeaveTypes}</option>
              {leaveTypes.map((o) => (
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
      <div style={{ ...tableWrap }}>
        <table style={{ ...table }}>
          <thead>
            <tr>
              {isHRAdmin && <th style={{ ...th }}>Employee</th>}
              <th style={{ ...th }}>Leave Type</th>
              <th style={{ ...th }}>From</th>
              <th style={{ ...th }}>To</th>
              <th style={{ ...th }}>Days</th>
              <th style={{ ...th }}>Status</th>
              <th style={{ ...th }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.name} style={{ cursor: 'pointer' }} onClick={() => openView(r)}>
                {isHRAdmin && <td style={{ ...td }}>{r.employee_name}</td>}
                <td style={{ ...td }}>{r.leave_type}</td>
                <td style={{ ...td }}>{r.from_date}</td>
                <td style={{ ...td }}>{r.to_date}</td>
                <td style={{ ...td }}>{r.total_leave_days}</td>
                <td style={{ ...td }}>
                  <StatusBadge status={r.status} />
                </td>
                <td style={{ ...td }}>
                  <RowActions
                    onView={() => openView(r)}
                    onEdit={isHRAdmin ? () => openView(r) : undefined}
                    onDelete={isHRAdmin ? () => handleDelete(r.name) : undefined}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <EmptyState text="No leave applications match your filters." />}
      </div>
    </div>
  )
}
