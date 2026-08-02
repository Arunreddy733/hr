import { useEffect, useMemo, useState } from 'react'
import { getLeaveApplications } from '../api/hr'
import { updateDoc } from '../api/client'
import type { CurrentEmployee, CurrentUser, LeaveApplication } from '../types'
import { Loading, EmptyState, tableWrap, table, th, td, btnSecondary, btnDanger } from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

export function LeaveApprovalsPage({
  employee,
  user,
}: {
  employee: CurrentEmployee | null
  user: CurrentUser | null
}) {
  const t = useT()
  const [rows, setRows] = useState<LeaveApplication[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [leaveType, setLeaveType] = useState('')

  function load() {
    if (!user) return
    setLoading(true)
    getLeaveApplications(employee?.name || '', user.name, true)
      .then((r) => setRows(r || []))
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load leave application approvals'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [employee, user])

  async function act(name: string, status: 'Approved' | 'Rejected') {
    try {
      await updateDoc('Leave Application', name, { status, docstatus: 1 })
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Action failed')
    }
  }

  const leaveTypes = useMemo(
    () => Array.from(new Set(rows.map((r) => r.leave_type).filter(Boolean))) as string[],
    [rows]
  )

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (leaveType && r.leave_type !== leaveType) return false
      if (search) {
        const q = search.toLowerCase()
        if (!r.employee_name?.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [rows, search, leaveType])

  if (loading) return <Loading />

  return (
    <div>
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
        </div>
      </FilterSection>
      <div style={{ ...tableWrap }}>
        <table style={{ ...table }}>
          <thead>
            <tr>
              <th style={{ ...th }}>Employee</th>
              <th style={{ ...th }}>Leave Type</th>
              <th style={{ ...th }}>From</th>
              <th style={{ ...th }}>To</th>
              <th style={{ ...th }}>Days</th>
              <th style={{ ...th }}>Reason</th>
              <th style={{ ...th }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.name}>
                <td style={{ ...td }}>{r.employee_name}</td>
                <td style={{ ...td }}>{r.leave_type}</td>
                <td style={{ ...td }}>{r.from_date}</td>
                <td style={{ ...td }}>{r.to_date}</td>
                <td style={{ ...td }}>{r.total_leave_days}</td>
                <td style={{ ...td }}>{r.description || ''}</td>
                <td style={{ ...td }}>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button style={{ ...btnSecondary, padding: '5px 10px' }} onClick={() => act(r.name, 'Approved')}>
                      Approve
                    </button>
                    <button style={{ ...btnDanger, padding: '5px 10px' }} onClick={() => act(r.name, 'Rejected')}>
                      Reject
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <EmptyState text="Nothing pending your approval." />}
      </div>
    </div>
  )
}
