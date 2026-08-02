import { useEffect, useState } from 'react'
import {
  getDashboardData,
  getUpcomingEvents,
  getLeaveBalanceReport,
  getAttendanceSummary,
  getLeaveTypeSummary,
  getExpenseClaimSummaryByStatus,
  getRecruitmentFunnel,
  type ChartPoint,
} from '../api/hr'
import type { DashboardData, Page, UpcomingEvent } from '../types'
import { StatCard } from '../components/StatCard'
import { DonutChart, BarChart } from '../components/Charts'
import { card, colors, EmptyState, Loading, StatusBadge } from '../components/common'
import { showError } from '../components/Toast'

export function DashboardPage({ onNavigate, isHRAdmin }: { onNavigate: (p: Page) => void; isHRAdmin: boolean }) {
  const [data, setData] = useState<DashboardData | null>(null)
  const [events, setEvents] = useState<UpcomingEvent[]>([])
  const [, setReport] = useState<{ columns: string[]; rows: Record<string, any>[] } | null>(null)
  const [attendanceChart, setAttendanceChart] = useState<ChartPoint[]>([])
  const [leaveTypeChart, setLeaveTypeChart] = useState<ChartPoint[]>([])
  const [expenseChart, setExpenseChart] = useState<ChartPoint[]>([])
  const [recruitmentChart, setRecruitmentChart] = useState<ChartPoint[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const calls: Promise<any>[] = [getDashboardData(), getUpcomingEvents(30)]
    if (isHRAdmin) {
      calls.push(getLeaveBalanceReport(), getAttendanceSummary(30), getLeaveTypeSummary(), getExpenseClaimSummaryByStatus(), getRecruitmentFunnel())
    }
    Promise.all(calls)
      .then(([d, e, r, att, lt, exp, rec]) => {
        setData(d)
        setEvents(e || [])
        if (r) setReport(r)
        if (att) setAttendanceChart(att)
        if (lt) setLeaveTypeChart(lt)
        if (exp) setExpenseChart(exp)
        if (rec) setRecruitmentChart(rec)
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load dashboard data'))
      .finally(() => setLoading(false))
  }, [isHRAdmin])

  if (loading) return <Loading />
  if (!data) return null

  const balanceEntries = Object.entries(data.leave_balance || {})

  return (
    <div>
      {!data.employee && (
        <div style={{ ...card, marginBottom: 20 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>No Employee record linked</div>
          <div style={{ color: colors.textMuted, fontSize: 13.5 }}>
            Your user account isn't linked to an Employee record, so self-service data (leave
            balance, attendance, salary slips) isn't available. Use the sections in the sidebar
            to manage Employees, Recruitment and Payroll instead.
          </div>
        </div>
      )}

      {data.employee && (
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 24 }}>
          <StatCard
            label="Today's Attendance"
            value={data.today_attendance || 'Not marked'}
            accent={data.today_attendance === 'Present' ? colors.accent : undefined}
          />
          <StatCard label="Open Leave Requests" value={data.my_open_leaves} />
          <StatCard
            label="Pending Leave Approvals"
            value={data.pending_leave_approvals}
            hint={data.pending_leave_approvals ? 'Awaiting your action' : undefined}
          />
          <StatCard
            label="Pending Expense Approvals"
            value={data.pending_expense_approvals}
            hint={data.pending_expense_approvals ? 'Awaiting your action' : undefined}
          />
        </div>
      )}

      {data.employee && (
        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', marginBottom: 24 }}>
          <div style={{ ...card, flex: '2 1 380px' }}>
            <div style={{ fontWeight: 700, marginBottom: 14 }}>Leave Balance</div>
            {balanceEntries.length === 0 ? (
              <EmptyState text="No leave allocation found." />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {balanceEntries.map(([type, bal]) => (
                  <div
                    key={type}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '8px 0',
                      borderBottom: `1px solid ${colors.border}`,
                      fontSize: 13.5,
                    }}
                  >
                    <span>{type}</span>
                    <span style={{ fontWeight: 600 }}>
                      {bal.balance_leaves} / {bal.allocated_leaves} days
                    </span>
                  </div>
                ))}
              </div>
            )}
            <div style={{ marginTop: 16, display: 'flex', gap: 10 }}>
              <QuickLink label="Apply Leave" onClick={() => onNavigate('leave-apply')} />
              <QuickLink label="Submit Claim" onClick={() => onNavigate('expense-apply')} />
            </div>
          </div>

          <div style={{ ...card, flex: '1 1 280px' }}>
            <div style={{ fontWeight: 700, marginBottom: 14 }}>Upcoming (30 days)</div>
            {events.length === 0 ? (
              <EmptyState text="Nothing coming up." />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {events.slice(0, 8).map((ev, i) => (
                  <div
                    key={i}
                    style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}
                  >
                    <span>{ev.title}</span>
                    <StatusBadge status={ev.date} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {isHRAdmin && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20, marginBottom: 24 }}>
          <div style={{ ...card }}>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>Attendance — last 30 days</div>
            <div style={{ color: colors.textMuted, fontSize: 12.5, marginBottom: 14 }}>All employees, by status</div>
            <DonutChart data={attendanceChart} title="Records" />
          </div>
          <div style={{ ...card }}>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>Leave Allocated by Type</div>
            <div style={{ color: colors.textMuted, fontSize: 12.5, marginBottom: 14 }}>Total days allocated, this period</div>
            <DonutChart data={leaveTypeChart} title="Days" />
          </div>
          <div style={{ ...card }}>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>Expense Claims by Status</div>
            <div style={{ color: colors.textMuted, fontSize: 12.5, marginBottom: 14 }}>All-time claim count</div>
            <DonutChart data={expenseChart} title="Claims" />
          </div>
          <div style={{ ...card }}>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>Recruitment Funnel</div>
            <div style={{ color: colors.textMuted, fontSize: 12.5, marginBottom: 14 }}>Applicants by stage</div>
            <BarChart data={recruitmentChart} />
          </div>
        </div>
      )}

      {/* {isHRAdmin && report && (
        <div style={{ ...card }}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>Employee Leave Balance Summary</div>
          <div style={{ color: colors.textMuted, fontSize: 12.5, marginBottom: 14 }}>
            From HRMS's built-in "Employee Leave Balance Summary" report — Reports → HR in Desk.
          </div>
          {report.rows.length === 0 ? (
            <EmptyState text="No data available." />
          ) : (
            <div style={{ ...tableWrap }}>
              <table style={{ ...table }}>
                <thead>
                  <tr>
                    {report.columns.map((c) => (
                      <th key={c} style={{ ...th }}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((row, i) => (
                    <tr key={i}>
                      {Object.values(row).map((v, j) => (
                        <td key={j} style={{ ...td }}>{v ?? ''}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )} */}
    </div>
  )
}

function QuickLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        border: `1px solid ${colors.border}`,
        background: colors.accentSoft,
        color: colors.accent,
        borderRadius: 7,
        padding: '8px 14px',
        fontSize: 13,
        fontWeight: 600,
        cursor: 'pointer',
      }}
    >
      {label}
    </button>
  )
}
