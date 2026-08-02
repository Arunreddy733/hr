import { useEffect, useState } from 'react'
import { getDoc, getList, insertDoc, updateDoc, submitDoc } from '../api/client'
import type { CurrentEmployee } from '../types'
import {
  FormPageHeader,
  FormSection,
  Field,
  EditField,
  CheckField,
  LinkField,
  TextAreaField,
  Loading,
  btnPrimary,
  btnSecondary,
  colors,
} from '../components/common'
import { useT } from '../i18n'
import { todayStr } from '../utils/date'
import { showError } from '../components/Toast'

const REASONS = ['Work From Home', 'On Duty']

export function AttendanceRequestFormPage({
  employee,
  name,
  onBack,
  isHRAdmin,
}: {
  employee: CurrentEmployee | null
  /** Set when editing an existing draft; undefined means create. */
  name?: string
  onBack: () => void
  isHRAdmin: boolean
}) {
  const t = useT()
  const isNew = !name
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    employee: employee?.name || '',
    company: employee?.company || '',
    from_date: todayStr(),
    to_date: todayStr(),
    half_day: 0 as number,
    half_day_date: '',
    reason: REASONS[0],
    explanation: '',
    shift: '',
    include_holidays: 0 as number,
  })

  useEffect(() => {
    if (isNew) return
    setLoading(true)
    getDoc<Record<string, any>>('Attendance Request', name!)
      .then((d) =>
        setForm({
          employee: d.employee || '',
          company: d.company || '',
          from_date: d.from_date || todayStr(),
          to_date: d.to_date || todayStr(),
          half_day: Number(d.half_day || 0),
          half_day_date: d.half_day_date || '',
          reason: d.reason || REASONS[0],
          explanation: d.explanation || '',
          shift: d.shift || '',
          include_holidays: Number(d.include_holidays || 0),
        })
      )
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load attendance request'))
      .finally(() => setLoading(false))
  }, [name])

  // `company` is reqd on the doctype but isn't auto-filled by the REST API the way the Desk
  // form's fetch_from does, so it's resolved from whichever employee is selected.
  useEffect(() => {
    if (!form.employee || form.company) return
    getList<{ name: string; company: string }>('Employee', {
      fields: ['name', 'company'],
      filters: { name: form.employee },
    })
      .then((r) => r[0] && setForm((f) => ({ ...f, company: r[0].company })))
      .catch(() => {})
  }, [form.employee])

  const set = (k: keyof typeof form) => (v: any) => setForm((f) => ({ ...f, [k]: v }))

  function payload() {
    const p: Record<string, any> = {
      employee: form.employee,
      company: form.company,
      from_date: form.from_date,
      to_date: form.to_date,
      half_day: form.half_day,
      reason: form.reason,
      explanation: form.explanation || undefined,
      shift: form.shift || undefined,
      include_holidays: form.include_holidays,
    }
    // depends_on: half_day
    if (form.half_day) p.half_day_date = form.half_day_date || form.from_date
    return p
  }

  async function save(alsoSubmit: boolean) {
    if (!form.employee) {
      showError('Employee is required')
      return
    }
    setSaving(true)
    try {
      if (isNew) {
        const created = await insertDoc<{ name: string }>('Attendance Request', payload())
        // Submitting is what makes HRMS generate (or restatus) the Attendance records for
        // every date in the range — a draft request has no effect on attendance at all.
        if (alsoSubmit) await submitDoc('Attendance Request', created.name)
      } else {
        await updateDoc('Attendance Request', name!, payload())
        if (alsoSubmit) await submitDoc('Attendance Request', name!)
      }
      onBack()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to save attendance request')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loading />

  return (
    <div>
      <FormPageHeader backLabel={`← Back to ${t.nav.attendanceRequests}`} onBack={onBack} />

      <FormSection title="Request">
        {isHRAdmin ? (
          <LinkField
            label={t.fields.employee}
            value={form.employee}
            doctype="Employee"
            filters={{ status: 'Active' }}
            reqd
            onChange={(v) => setForm((f) => ({ ...f, employee: v, company: '' }))}
          />
        ) : (
          <Field label={t.fields.employee} value={employee?.employee_name} />
        )}
        <Field label={t.fields.company} value={form.company} />
        <EditField label={t.fields.fromDate} type="date" value={form.from_date} reqd onChange={set('from_date')} />
        <EditField label={t.fields.toDate} type="date" value={form.to_date} reqd onChange={set('to_date')} />
        <EditField label={t.fields.reason} value={form.reason} options={REASONS} reqd onChange={set('reason')} />
        <LinkField label={t.fields.shift} value={form.shift} doctype="Shift Type" onChange={set('shift')} />
        <CheckField label={t.fields.halfDay} value={form.half_day} onChange={set('half_day')} />
        {!!form.half_day && (
          <EditField
            label={t.fields.halfDayDate}
            type="date"
            value={form.half_day_date || form.from_date}
            onChange={set('half_day_date')}
          />
        )}
        <CheckField
          label={t.fields.includeHolidays}
          value={form.include_holidays}
          hint="Otherwise holidays and weekly offs inside the range are skipped."
          onChange={set('include_holidays')}
        />
        <TextAreaField label={t.fields.explanation} value={form.explanation} onChange={set('explanation')} />
      </FormSection>

      <div
        style={{
          background: colors.accentSoft,
          color: colors.accent,
          borderRadius: 9,
          padding: '11px 15px',
          fontSize: 12.5,
          lineHeight: 1.5,
          marginBottom: 16,
        }}
      >
        On approval HRMS creates and submits an Attendance record for every working day in this
        range — <strong>Work From Home</strong> for a work-from-home request, <strong>Present</strong>{' '}
        for on duty, or <strong>Half Day</strong> on the half-day date. Cancelling the request cancels
        those Attendance records again.
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button style={{ ...btnSecondary }} disabled={saving} onClick={() => save(false)}>
          {saving ? t.common.saving : 'Save as Draft'}
        </button>
        {isHRAdmin && (
          <button style={{ ...btnPrimary }} disabled={saving} onClick={() => save(true)}>
            {saving ? t.common.submitting : 'Save & Approve'}
          </button>
        )}
      </div>
    </div>
  )
}
