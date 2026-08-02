import { useEffect, useState } from 'react'
import { getDoc, insertDoc, updateDoc, submitDoc, cancelDoc, amendDoc } from '../api/client'
import {
  card,
  colors,
  Loading,
  StatusBadge,
  FormPageHeader,
  FormSection,
  Field,
  EditField,
  CheckField,
  CheckDisplay,
  LinkField,
  btnPrimary,
  btnSecondary,
} from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { useT } from '../i18n'
import { todayStr } from '../utils/date'
import { showError } from '../components/Toast'

const ATTENDANCE_STATUSES = ['Present', 'Absent', 'On Leave', 'Half Day', 'Work From Home']
const HALF_DAY_STATUSES = ['', 'Present', 'Absent']
const DOCSTATUS = ['Draft', 'Submitted', 'Cancelled']

export function AttendanceFormPage({
  name,
  onBack,
  isHRAdmin,
  onSelect,
}: {
  name?: string
  onBack: () => void
  isHRAdmin: boolean
  /** Lets an Amend jump straight to the newly created draft. */
  onSelect?: (name: string) => void
}) {
  const t = useT()
  const isNew = !name
  const [loading, setLoading] = useState(!isNew)
  const [doc, setDoc] = useState<Record<string, any> | null>(null)
  const [editing, setEditing] = useState(isNew)
  const [saving, setSaving] = useState(false)
  const [acting, setActing] = useState(false)

  const [form, setForm] = useState({
    employee: '',
    attendance_date: todayStr(),
    status: 'Present',
    shift: '',
    leave_type: '',
    late_entry: 0 as number,
    early_exit: 0 as number,
    half_day_status: '',
  })

  function seed(d: Record<string, any>) {
    setForm({
      employee: d.employee || '',
      attendance_date: d.attendance_date || todayStr(),
      status: d.status || 'Present',
      shift: d.shift || '',
      leave_type: d.leave_type || '',
      late_entry: Number(d.late_entry || 0),
      early_exit: Number(d.early_exit || 0),
      half_day_status: d.half_day_status || '',
    })
  }

  function reload() {
    return getDoc<Record<string, any>>('Attendance', name!).then((d) => {
      setDoc(d)
      seed(d)
      return d
    })
  }

  useEffect(() => {
    if (isNew) return
    setLoading(true)
    reload()
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load attendance record'))
      .finally(() => setLoading(false))
  }, [name])

  const set = (k: keyof typeof form) => (v: any) => setForm((f) => ({ ...f, [k]: v }))

  async function save() {
    if (!form.employee) {
      showError('Employee is required')
      return
    }
    setSaving(true)
    try {
      const payload: Record<string, any> = {
        employee: form.employee,
        attendance_date: form.attendance_date,
        status: form.status,
        shift: form.shift || undefined,
        late_entry: form.late_entry,
        early_exit: form.early_exit,
      }
      // leave_type only applies to On Leave / Half Day (the doctype's own depends_on).
      if (form.status === 'On Leave' || form.status === 'Half Day') {
        payload.leave_type = form.leave_type || undefined
      }
      if (form.status === 'Half Day') {
        payload.half_day_status = form.half_day_status || undefined
      }

      if (isNew) {
        payload.naming_series = 'HR-ATT-.YYYY.-'
        // Submitted immediately, matching HRMS's own `mark_attendance()`. A draft Attendance
        // is excluded from Monthly Attendance Sheet and every other attendance report, so a
        // record left as a draft looks like it was never marked at all.
        const created = await insertDoc<{ name: string }>('Attendance', payload)
        await submitDoc('Attendance', created.name)
        onBack()
      } else {
        await updateDoc('Attendance', name!, payload)
        await reload()
        setEditing(false)
      }
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to save attendance record')
    } finally {
      setSaving(false)
    }
  }

  async function act(fn: () => Promise<any>, label: string) {
    setActing(true)
    try {
      const r = await fn()
      if (label === 'amend' && r?.name && onSelect) {
        onSelect(r.name)
        return
      }
      await reload()
    } catch (e) {
      showError(e instanceof Error ? e.message : `Failed to ${label}`)
    } finally {
      setActing(false)
    }
  }

  if (loading) return <Loading />

  const docstatus = Number(doc?.docstatus ?? 0)
  const view = !isNew && !editing
  // Attendance declares no `allow_on_submit` fields, so once submitted nothing on it can be
  // changed — Frappe rejects the write. Editing is therefore offered on drafts only; a
  // submitted record must be Cancelled and Amended, exactly as in Desk.
  const canEdit = !isNew && isHRAdmin && docstatus === 0
  const isHalfDay = form.status === 'Half Day'
  const isLeave = form.status === 'On Leave' || isHalfDay

  const header = (
    <FormPageHeader
      backLabel={`← Back to ${t.nav.attendance}`}
      onBack={onBack}
      canEdit={canEdit}
      editing={editing && !isNew}
      onEdit={() => setEditing(true)}
      onCancelEdit={() => {
        setEditing(false)
        if (doc) seed(doc)
      }}
      onSave={save}
      saving={saving}
    />
  )

  const main = (
    <>
      {doc && (
        <div style={{ ...card, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{doc.employee_name || doc.employee}</div>
            <div style={{ color: colors.textMuted, fontSize: 13 }}>
              {doc.name} · {doc.attendance_date}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
            <StatusBadge status={doc.status} />
            <StatusBadge status={DOCSTATUS[docstatus]} />
          </div>
        </div>
      )}

      <div>
        <FormSection title="Attendance Details">
          {view || !isNew ? (
            <Field label={t.fields.employee} value={doc?.employee_name || form.employee} />
          ) : (
            <LinkField
              label={t.fields.employee}
              value={form.employee}
              doctype="Employee"
              filters={{ status: 'Active' }}
              reqd
              onChange={set('employee')}
            />
          )}
          {view ? (
            <Field label={t.fields.date} value={form.attendance_date} />
          ) : (
            <EditField label={t.fields.date} type="date" value={form.attendance_date} reqd onChange={set('attendance_date')} />
          )}
          {view ? (
            <Field label={t.fields.status} value={form.status} />
          ) : (
            <EditField label={t.fields.status} value={form.status} options={ATTENDANCE_STATUSES} reqd onChange={set('status')} />
          )}
          {view ? (
            <Field label={t.fields.shift} value={form.shift} />
          ) : (
            <LinkField label={t.fields.shift} value={form.shift} doctype="Shift Type" onChange={set('shift')} />
          )}
          {/* depends_on: status in ("On Leave", "Half Day") */}
          {isLeave &&
            (view ? (
              <Field label={t.fields.leaveType} value={form.leave_type} />
            ) : (
              <LinkField label={t.fields.leaveType} value={form.leave_type} doctype="Leave Type" onChange={set('leave_type')} />
            ))}
          {/* depends_on: status == "Half Day" */}
          {isHalfDay &&
            (view ? (
              <Field label={t.fields.halfDayStatus} value={form.half_day_status} />
            ) : (
              <EditField
                label={t.fields.halfDayStatus}
                value={form.half_day_status}
                options={HALF_DAY_STATUSES}
                onChange={set('half_day_status')}
              />
            ))}
          {view ? (
            <CheckDisplay label={t.fields.lateEntry} value={form.late_entry} />
          ) : (
            <CheckField label={t.fields.lateEntry} value={form.late_entry} onChange={set('late_entry')} />
          )}
          {view ? (
            <CheckDisplay label={t.fields.earlyExit} value={form.early_exit} />
          ) : (
            <CheckField label={t.fields.earlyExit} value={form.early_exit} onChange={set('early_exit')} />
          )}
        </FormSection>

        {/* Everything below is set by the auto-attendance engine, not by hand: working
            hours and in/out times come from the Employee Checkin rows for the shift, and
            the two link fields point back at whatever generated this record. */}
        {doc && (
          <FormSection title="Computed by Auto Attendance" hint="Derived from Employee Checkins — read-only">
            <Field label={t.fields.workingHours} value={doc.working_hours ?? 0} />
            <Field label={t.fields.inTime} value={doc.in_time} />
            <Field label={t.fields.outTime} value={doc.out_time} />
            <Field label={t.fields.company} value={doc.company} />
            <Field label={t.fields.department} value={doc.department} />
            <Field label={t.fields.leaveApplication} value={doc.leave_application} />
            <Field label={t.fields.attendanceRequest} value={doc.attendance_request} />
            <Field label={t.fields.amendedFrom} value={doc.amended_from} />
          </FormSection>
        )}
      </div>

      {isNew && (
        <button style={{ ...btnPrimary }} disabled={saving} onClick={save}>
          {saving ? t.common.creating : 'Create & Submit Attendance'}
        </button>
      )}

      {!isNew && isHRAdmin && !editing && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {docstatus === 0 && (
            <button style={{ ...btnPrimary }} disabled={acting} onClick={() => act(() => submitDoc('Attendance', name!), 'submit')}>
              {t.common.submit}
            </button>
          )}
          {docstatus === 1 && (
            <button style={{ ...btnSecondary }} disabled={acting} onClick={() => act(() => cancelDoc('Attendance', name!), 'cancel')}>
              Cancel Record
            </button>
          )}
          {docstatus === 2 && onSelect && (
            <button style={{ ...btnPrimary }} disabled={acting} onClick={() => act(() => amendDoc('Attendance', name!), 'amend')}>
              Amend
            </button>
          )}
        </div>
      )}

      {docstatus === 1 && (
        <div style={{ fontSize: 12.5, color: colors.textMuted, lineHeight: 1.5 }}>
          This record is submitted. Attendance has no fields that Frappe allows changing after
          submission — cancel it first (which also releases its linked Employee Checkins so
          auto-attendance can recompute the day), then amend.
        </div>
      )}
    </>
  )

  if (isNew) {
    return (
      <div>
        {header}
        {main}
      </div>
    )
  }

  return <DetailPageLayout header={header} main={main} doctype="Attendance" docname={doc?.name} />
}
