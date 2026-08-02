import { useEffect, useMemo, useState } from 'react'
import { getAttendanceCalendarEvents, getTodayCheckins, checkInOut as apiCheckInOut, type TodayCheckin } from '../api/hr'
import { getList, deleteDoc } from '../api/client'
import type { CurrentEmployee, Page } from '../types'
import {
  card,
  colors,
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
import { addDaysStr, todayStr } from '../utils/date'
import { showError } from '../components/Toast'

interface AttendanceRow {
  name: string
  employee: string
  employee_name: string
  attendance_date: string
  status: string
  department?: string
}

export function AttendancePage({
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
  const [calendar, setCalendar] = useState<Record<string, string>>({})
  const [loadingCal, setLoadingCal] = useState(true)
  const [checkingIn, setCheckingIn] = useState(false)
  const [todayCheckins, setTodayCheckins] = useState<TodayCheckin[]>([])

  const [adminRows, setAdminRows] = useState<AttendanceRow[]>([])
  const [loadingAdmin, setLoadingAdmin] = useState(isHRAdmin)
  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('')
  const [status, setStatus] = useState('')

  const from = useMemo(() => addDaysStr(todayStr(), -30), [])
  const to = todayStr()

  function loadAdmin() {
    setLoadingAdmin(true)
    return getList<AttendanceRow>('Attendance', {
      fields: ['name', 'employee', 'employee_name', 'attendance_date', 'status', 'department'],
      order_by: 'attendance_date desc',
      limit_page_length: 100,
    })
      .then(setAdminRows)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load attendance records'))
      .finally(() => setLoadingAdmin(false))
  }

  function loadCalendar() {
    setLoadingCal(true)
    return getAttendanceCalendarEvents(from, to)
      .then((c) => setCalendar(c || {}))
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load attendance calendar'))
      .finally(() => setLoadingCal(false))
  }

  useEffect(() => {
    if (!employee) {
      setLoadingCal(false)
      return
    }
    loadCalendar()
    getTodayCheckins()
      .then(setTodayCheckins)
      .catch((e) => showError(e instanceof Error ? e.message : "Failed to load today's check-ins"))
  }, [employee, from, to])

  useEffect(() => {
    if (!isHRAdmin) return
    loadAdmin()
  }, [isHRAdmin])

  function openView(r: AttendanceRow) {
    onSelect(r.name)
    onNavigate('attendance-form')
  }

  async function handleDelete(name: string) {
    try {
      await deleteDoc('Attendance', name)
      await loadAdmin()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to delete attendance record')
    }
  }

  async function handleCheckInOut(logType: 'IN' | 'OUT') {
    if (!employee) return
    setCheckingIn(true)
    try {
      await apiCheckInOut(logType)
      await Promise.all([getTodayCheckins().then(setTodayCheckins), loadCalendar()])
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Check-in failed')
    } finally {
      setCheckingIn(false)
    }
  }

  const lastCheckin = todayCheckins.length ? todayCheckins[todayCheckins.length - 1] : null
  const canCheckIn = !lastCheckin || lastCheckin.log_type === 'OUT'
  const canCheckOut = !!lastCheckin && lastCheckin.log_type === 'IN'

  const departments = useMemo(
    () => Array.from(new Set(adminRows.map((r) => r.department).filter(Boolean))) as string[],
    [adminRows]
  )
  const statuses = useMemo(
    () => Array.from(new Set(adminRows.map((r) => r.status).filter(Boolean))) as string[],
    [adminRows]
  )
  const filteredRows = useMemo(() => {
    return adminRows.filter((r) => {
      if (department && r.department !== department) return false
      if (status && r.status !== status) return false
      if (search) {
        const q = search.toLowerCase()
        if (!r.employee_name?.toLowerCase().includes(q) && !r.employee?.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [adminRows, search, department, status])

  const days = useMemo(() => {
    const out: { date: string; status?: string }[] = []
    let d = from
    while (d <= to) {
      out.push({ date: d, status: calendar[d] })
      d = addDaysStr(d, 1)
    }
    return out.reverse()
  }, [calendar, from, to])

  return (
    <div>
      {employee && (
        <div style={{ ...card, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>Mark Attendance</div>
            <div style={{ fontSize: 13, color: colors.textMuted }}>
              {lastCheckin
                ? `Last recorded: Check-${lastCheckin.log_type === 'IN' ? 'in' : 'out'} at ${new Date(lastCheckin.time).toLocaleTimeString()}`
                : 'Record your check-in / check-out for today.'}
            </div>
          </div>
          <button
            style={{ ...btnPrimary, opacity: !canCheckIn ? 0.5 : 1, cursor: checkingIn || !canCheckIn ? 'not-allowed' : 'pointer' }}
            disabled={checkingIn || !canCheckIn}
            onClick={() => handleCheckInOut('IN')}
          >
            Check In
          </button>
          <button
            style={{
              ...btnPrimary,
              background: colors.textMuted,
              opacity: !canCheckOut ? 0.5 : 1,
              cursor: checkingIn || !canCheckOut ? 'not-allowed' : 'pointer',
            }}
            disabled={checkingIn || !canCheckOut}
            onClick={() => handleCheckInOut('OUT')}
          >
            Check Out
          </button>
        </div>
      )}

      {employee && (
        <div style={{ ...card, marginBottom: 24 }}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>My Attendance — last 30 days</div>
          <div style={{ fontSize: 12, color: colors.textMuted, marginBottom: 14 }}>
            Today's cell fills in automatically once your shift ends and is processed — check-ins are recorded
            immediately, but a day's Attendance can't be finalized before the shift is over.
          </div>
          {loadingCal ? (
            <Loading />
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {days.map((d) => (
                <div
                  key={d.date}
                  style={{
                    width: 92,
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: `1px solid ${colors.border}`,
                    fontSize: 11.5,
                  }}
                >
                  <div style={{ color: colors.textMuted, marginBottom: 4 }}>{d.date.slice(5)}</div>
                  {d.status ? <StatusBadge status={d.status} /> : <span style={{ color: colors.textMuted }}>—</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {isHRAdmin && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div style={{ fontWeight: 700 }}>All Attendance Records</div>
            <button
              style={{ ...btnPrimary }}
              onClick={() => {
                onSelect('')
                onNavigate('attendance-form')
              }}
            >
              + New Attendance Record
            </button>
          </div>
          {loadingAdmin ? (
            <Loading />
          ) : (
            <>
              <FilterSection>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px 14px' }}>
                  <div>
                    <label style={{ ...fLbl }}>{t.common.search}</label>
                    <input style={{ ...fInp }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.filter.searchEmployee} />
                  </div>
                  <div>
                    <label style={{ ...fLbl }}>{t.filter.department}</label>
                    <select style={{ ...fInp }} value={department} onChange={(e) => setDepartment(e.target.value)}>
                      <option value="">{t.filter.allDepartments}</option>
                      {departments.map((o) => (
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
                      <th style={{ ...th }}>Employee</th>
                      <th style={{ ...th }}>Date</th>
                      <th style={{ ...th }}>Department</th>
                      <th style={{ ...th }}>Status</th>
                      <th style={{ ...th }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRows.map((r) => (
                      <tr key={r.name} style={{ cursor: 'pointer' }} onClick={() => openView(r)}>
                        <td style={{ ...td }}>{r.employee_name}</td>
                        <td style={{ ...td }}>{r.attendance_date}</td>
                        <td style={{ ...td }}>{r.department || ''}</td>
                        <td style={{ ...td }}>
                          <StatusBadge status={r.status} />
                        </td>
                        <td style={{ ...td }}>
                          <RowActions onView={() => openView(r)} onEdit={() => openView(r)} onDelete={() => handleDelete(r.name)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredRows.length === 0 && <EmptyState text="No attendance records match your filters." />}
              </div>
            </>
          )}
        </div>
      )}

      {!employee && !isHRAdmin && <EmptyState text="No Employee record linked to your account." />}
    </div>
  )
}
