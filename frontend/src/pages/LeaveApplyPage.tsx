import { useEffect, useState } from 'react'
import { getLeaveApprovalDetails, getLeaveBalanceMap, getLeaveTypes } from '../api/hr'
import { insertDoc } from '../api/client'
import type { CurrentEmployee, Page } from '../types'
import { card, colors, btnPrimary, EmptyState, FieldGrid, EditField, CheckField, TextAreaField } from '../components/common'
import { todayStr } from '../utils/date'
import { showError } from '../components/Toast'

export function LeaveApplyPage({
  employee,
  onNavigate,
  isHRAdmin,
  onCreateForEmployee,
}: {
  employee: CurrentEmployee | null
  onNavigate: (p: Page) => void
  isHRAdmin?: boolean
  onCreateForEmployee?: () => void
}) {
  const [leaveTypes, setLeaveTypes] = useState<string[]>([])
  const [balance, setBalance] = useState<Record<string, { allocated_leaves: number; balance_leaves: number }>>({})
  const [approver, setApprover] = useState<{ leave_approver?: string; leave_approver_name?: string }>({})
  const [form, setForm] = useState({ leave_type: '', from_date: todayStr(), to_date: todayStr(), half_day: false, description: '' })
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    if (!employee) return
    getLeaveTypes(employee.name, todayStr())
      .then((types) => {
        setLeaveTypes(types || [])
        setForm((f) => ({ ...f, leave_type: (types || [])[0] || '' }))
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load leave types'))
    getLeaveBalanceMap()
      .then(setBalance)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load leave balance'))
    getLeaveApprovalDetails(employee.name)
      .then(setApprover)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load approver details'))
  }, [employee])

  if (!employee) {
    // Admin accounts often have no Employee record of their own — instead of a dead end,
    // route them to the full Leave Application form, which has an Employee picker.
    if (isHRAdmin) {
      return (
        <div style={{ ...card, maxWidth: 560 }}>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>No Employee record linked to your account</div>
          <div style={{ fontSize: 13, color: colors.textMuted, marginBottom: 16 }}>
            As an HR admin you can still create a leave application on behalf of any employee.
          </div>
          <button style={{ ...btnPrimary }} onClick={() => (onCreateForEmployee ? onCreateForEmployee() : onNavigate('leave-application-form'))}>
            + New Leave Application (any employee)
          </button>
        </div>
      )
    }
    return <EmptyState text="No Employee record linked to your account." />
  }

  async function submit() {
    setSaving(true)
    try {
      await insertDoc('Leave Application', {
        employee: employee!.name,
        leave_type: form.leave_type,
        from_date: form.from_date,
        to_date: form.to_date,
        half_day: form.half_day ? 1 : 0,
        description: form.description,
        leave_approver: approver.leave_approver,
        posting_date: todayStr(),
        company: employee!.company,
      })
      setSuccess(true)
      setTimeout(() => onNavigate('leaves'), 1200)
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to apply for leave')
    } finally {
      setSaving(false)
    }
  }

  const bal = form.leave_type ? balance[form.leave_type] : undefined

  return (
    <div>
      <div style={{ ...card }}>
        <FieldGrid>
          <EditField
            label="Leave Type"
            value={form.leave_type}
            options={leaveTypes}
            hint={bal ? `Balance: ${bal.balance_leaves} of ${bal.allocated_leaves} days` : undefined}
            onChange={(v) => setForm((f) => ({ ...f, leave_type: v }))}
          />
          <EditField
            label="From Date"
            type="date"
            value={form.from_date}
            onChange={(v) => setForm((f) => ({ ...f, from_date: v }))}
          />
          <EditField
            label="To Date"
            type="date"
            value={form.to_date}
            onChange={(v) => setForm((f) => ({ ...f, to_date: v }))}
          />
          <CheckField
            label="Half Day"
            value={form.half_day}
            onChange={(v) => setForm((f) => ({ ...f, half_day: !!v }))}
          />
          <TextAreaField
            label="Reason"
            value={form.description}
            onChange={(v) => setForm((f) => ({ ...f, description: v }))}
          />
        </FieldGrid>

        {approver.leave_approver_name && (
          <div style={{ fontSize: 12.5, color: colors.textMuted, marginTop: 18, marginBottom: 16 }}>
            Approver: <strong>{approver.leave_approver_name}</strong>
          </div>
        )}

        {success ? (
          <div style={{ color: colors.accent, fontWeight: 600, marginTop: approver.leave_approver_name ? 0 : 18 }}>Leave application submitted ✓</div>
        ) : (
          <button style={{ ...btnPrimary, marginTop: approver.leave_approver_name ? 0 : 18 }} disabled={saving} onClick={submit}>
            {saving ? 'Submitting…' : 'Apply for Leave'}
          </button>
        )}
      </div>
    </div>
  )
}
