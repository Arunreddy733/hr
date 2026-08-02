import { useEffect, useState } from 'react'
import { getDoc, updateDoc } from '../api/client'
import type { PayrollSettings } from '../types'
import {
  FormSection,
  Field,
  EditField,
  CheckField,
  CheckDisplay,
  Loading,
  btnPrimary,
  btnSecondary,
  colors,
} from '../components/common'
import { useT } from '../i18n'
import { showError, showSuccess } from '../components/Toast'

/** The site-wide Payroll Settings Single doctype — how payroll days are counted, unmarked
 * attendance handling, salary-slip emailing, rounding. View-only for HR staff; System
 * Managers get the standard view/edit toggle (clients on this deployment have no Desk
 * access, so this page is the only place these can be maintained). Only the commonly
 * needed fields are editable — the email sender/template Links stay display-only. */
export function PayrollSettingsPage({ isSystemManager }: { isSystemManager: boolean }) {
  const t = useT()
  const [doc, setDoc] = useState<PayrollSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    payroll_based_on: 'Leave',
    consider_unmarked_attendance_as: '',
    daily_wages_fraction_for_half_day: '0.5',
    max_working_hours_against_timesheet: '',
    include_holidays_in_total_working_days: 0 as number,
    consider_marked_attendance_on_holidays: 0 as number,
    email_salary_slip_to_employee: 0 as number,
    encrypt_salary_slips_in_emails: 0 as number,
    password_policy: '',
    disable_rounded_total: 0 as number,
    show_leave_balances_in_salary_slip: 0 as number,
    process_payroll_accounting_entry_based_on_employee: 0 as number,
  })

  function seed(d: PayrollSettings) {
    setForm({
      payroll_based_on: d.payroll_based_on || 'Leave',
      consider_unmarked_attendance_as: d.consider_unmarked_attendance_as || '',
      daily_wages_fraction_for_half_day: String(d.daily_wages_fraction_for_half_day ?? '0.5'),
      max_working_hours_against_timesheet: String(d.max_working_hours_against_timesheet ?? ''),
      include_holidays_in_total_working_days: Number(d.include_holidays_in_total_working_days || 0),
      consider_marked_attendance_on_holidays: Number(d.consider_marked_attendance_on_holidays || 0),
      email_salary_slip_to_employee: Number(d.email_salary_slip_to_employee || 0),
      encrypt_salary_slips_in_emails: Number(d.encrypt_salary_slips_in_emails || 0),
      password_policy: d.password_policy || '',
      disable_rounded_total: Number(d.disable_rounded_total || 0),
      show_leave_balances_in_salary_slip: Number(d.show_leave_balances_in_salary_slip || 0),
      process_payroll_accounting_entry_based_on_employee: Number(d.process_payroll_accounting_entry_based_on_employee || 0),
    })
  }

  function load() {
    setLoading(true)
    // A Single doctype is fetched (and updated) with its doctype as the docname.
    return getDoc<PayrollSettings>('Payroll Settings', 'Payroll Settings')
      .then((d) => {
        setDoc(d)
        seed(d)
        return d
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load payroll settings'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const set = (k: keyof typeof form) => (v: any) => setForm((f) => ({ ...f, [k]: v }))

  async function save() {
    setSaving(true)
    try {
      await updateDoc('Payroll Settings', 'Payroll Settings', {
        payroll_based_on: form.payroll_based_on,
        consider_unmarked_attendance_as: form.consider_unmarked_attendance_as || undefined,
        daily_wages_fraction_for_half_day: Number(form.daily_wages_fraction_for_half_day || 0.5),
        max_working_hours_against_timesheet: form.max_working_hours_against_timesheet
          ? Number(form.max_working_hours_against_timesheet)
          : 0,
        include_holidays_in_total_working_days: form.include_holidays_in_total_working_days,
        consider_marked_attendance_on_holidays: form.consider_marked_attendance_on_holidays,
        email_salary_slip_to_employee: form.email_salary_slip_to_employee,
        encrypt_salary_slips_in_emails: form.encrypt_salary_slips_in_emails,
        password_policy: form.password_policy || '',
        disable_rounded_total: form.disable_rounded_total,
        show_leave_balances_in_salary_slip: form.show_leave_balances_in_salary_slip,
        process_payroll_accounting_entry_based_on_employee: form.process_payroll_accounting_entry_based_on_employee,
      })
      showSuccess('Payroll settings saved')
      setEditing(false)
      await load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to save payroll settings')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loading />
  if (!doc) return null

  const view = !editing

  return (
    <div style={{ maxWidth: 980 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <div style={{ fontSize: 13, color: colors.textMuted }}>
          Site-wide payroll settings — they apply to every payroll entry and salary slip.
        </div>
        {isSystemManager && view && (
          <button style={{ ...btnPrimary }} onClick={() => setEditing(true)}>
            {t.common.edit}
          </button>
        )}
        {editing && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              style={{ ...btnSecondary }}
              onClick={() => {
                setEditing(false)
                if (doc) seed(doc)
              }}
            >
              {t.common.cancel}
            </button>
            <button style={{ ...btnPrimary }} disabled={saving} onClick={save}>
              {saving ? t.common.saving : t.common.save}
            </button>
          </div>
        )}
      </div>

      <FormSection title="Payroll Calculation">
        {view ? (
          <Field label="Calculate Payroll Working Days Based On" value={form.payroll_based_on} />
        ) : (
          <EditField
            label="Calculate Payroll Working Days Based On"
            value={form.payroll_based_on}
            options={['Leave', 'Attendance']}
            onChange={set('payroll_based_on')}
          />
        )}
        {view ? (
          <Field label="Consider Unmarked Attendance As" value={form.consider_unmarked_attendance_as} />
        ) : (
          <EditField
            label="Consider Unmarked Attendance As"
            value={form.consider_unmarked_attendance_as}
            options={['', 'Present', 'Absent']}
            hint="Only used when payroll is based on Attendance."
            onChange={set('consider_unmarked_attendance_as')}
          />
        )}
        {view ? (
          <Field label="Fraction of Daily Salary for Half Day" value={form.daily_wages_fraction_for_half_day} />
        ) : (
          <EditField
            label="Fraction of Daily Salary for Half Day"
            type="number"
            step="0.1"
            value={form.daily_wages_fraction_for_half_day}
            onChange={set('daily_wages_fraction_for_half_day')}
          />
        )}
        {view ? (
          <Field label="Max Working Hours Against Timesheet" value={form.max_working_hours_against_timesheet} />
        ) : (
          <EditField
            label="Max Working Hours Against Timesheet"
            type="number"
            value={form.max_working_hours_against_timesheet}
            onChange={set('max_working_hours_against_timesheet')}
          />
        )}
      </FormSection>

      <FormSection title="Working Days & Holidays">
        {view ? (
          <CheckDisplay label="Include Holidays in Total Working Days" value={form.include_holidays_in_total_working_days} />
        ) : (
          <CheckField
            label="Include Holidays in Total Working Days"
            value={form.include_holidays_in_total_working_days}
            onChange={set('include_holidays_in_total_working_days')}
          />
        )}
        {view ? (
          <CheckDisplay label="Consider Marked Attendance on Holidays" value={form.consider_marked_attendance_on_holidays} />
        ) : (
          <CheckField
            label="Consider Marked Attendance on Holidays"
            value={form.consider_marked_attendance_on_holidays}
            onChange={set('consider_marked_attendance_on_holidays')}
          />
        )}
      </FormSection>

      <FormSection title="Salary Slip Emails">
        {view ? (
          <CheckDisplay label="Email Salary Slip to Employee" value={form.email_salary_slip_to_employee} />
        ) : (
          <CheckField
            label="Email Salary Slip to Employee"
            value={form.email_salary_slip_to_employee}
            onChange={set('email_salary_slip_to_employee')}
          />
        )}
        {view ? (
          <CheckDisplay label="Encrypt Salary Slips in Emails" value={form.encrypt_salary_slips_in_emails} />
        ) : (
          <CheckField
            label="Encrypt Salary Slips in Emails"
            value={form.encrypt_salary_slips_in_emails}
            onChange={set('encrypt_salary_slips_in_emails')}
          />
        )}
        {view ? (
          <Field label="Password Policy" value={form.password_policy} />
        ) : (
          <EditField
            label="Password Policy"
            value={form.password_policy}
            hint="Example: SAL-{first_name}-{date_of_birth} — used when encryption is on."
            onChange={set('password_policy')}
          />
        )}
        <Field label="Sender" value={doc.sender} />
        <Field label="Sender Email" value={doc.sender_email} />
        <Field label="Email Template" value={doc.email_template} />
      </FormSection>

      <FormSection title="Other Settings">
        {view ? (
          <CheckDisplay label="Disable Rounded Total" value={form.disable_rounded_total} />
        ) : (
          <CheckField label="Disable Rounded Total" value={form.disable_rounded_total} onChange={set('disable_rounded_total')} />
        )}
        {view ? (
          <CheckDisplay label="Show Leave Balances in Salary Slip" value={form.show_leave_balances_in_salary_slip} />
        ) : (
          <CheckField
            label="Show Leave Balances in Salary Slip"
            value={form.show_leave_balances_in_salary_slip}
            onChange={set('show_leave_balances_in_salary_slip')}
          />
        )}
        {view ? (
          <CheckDisplay
            label="Process Payroll Accounting Entry Based on Employee"
            value={form.process_payroll_accounting_entry_based_on_employee}
          />
        ) : (
          <CheckField
            label="Process Payroll Accounting Entry Based on Employee"
            value={form.process_payroll_accounting_entry_based_on_employee}
            onChange={set('process_payroll_accounting_entry_based_on_employee')}
          />
        )}
      </FormSection>
    </div>
  )
}
