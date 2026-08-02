import { useEffect, useState } from 'react'
import { getDoc, insertDoc, updateDoc } from '../api/client'
import type { CurrentUser } from '../types'
import {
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
  TextAreaField,
  btnPrimary,
} from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { WorkflowPanel } from '../components/WorkflowPanel'
import { useT } from '../i18n'
import { todayStr } from '../utils/date'
import { showError } from '../components/Toast'

const STATUSES = ['Open', 'Approved', 'Rejected', 'Cancelled']
const DOCSTATUS = ['Draft', 'Submitted', 'Cancelled']

export function LeaveApplicationFormPage({
  name,
  onBack,
  isHRAdmin,
  user,
}: {
  name?: string
  onBack: () => void
  isHRAdmin: boolean
  user?: CurrentUser | null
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
    leave_type: '',
    from_date: todayStr(),
    to_date: todayStr(),
    half_day: 0 as number,
    half_day_date: '',
    description: '',
    leave_approver: '',
    status: 'Open',
    posting_date: todayStr(),
    follow_via_email: 1 as number,
    letter_head: '',
    color: '',
  })

  function seed(d: Record<string, any>) {
    setForm({
      employee: d.employee || '',
      leave_type: d.leave_type || '',
      from_date: d.from_date || todayStr(),
      to_date: d.to_date || todayStr(),
      half_day: Number(d.half_day || 0),
      half_day_date: d.half_day_date || '',
      description: d.description || '',
      leave_approver: d.leave_approver || '',
      status: d.status || 'Open',
      posting_date: d.posting_date || todayStr(),
      follow_via_email: Number(d.follow_via_email ?? 1),
      letter_head: d.letter_head || '',
      color: d.color || '',
    })
  }

  function load() {
    if (isNew) return Promise.resolve(null)
    setLoading(true)
    return getDoc<Record<string, any>>('Leave Application', name!)
      .then((d) => {
        setDoc(d)
        seed(d)
        return d
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load leave application'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [name])

  const set = (k: keyof typeof form) => (v: any) => setForm((f) => ({ ...f, [k]: v }))

  async function save() {
    const missing = [
      !form.employee && 'Employee',
      !form.leave_type && 'Leave Type',
      !form.from_date && 'From Date',
      !form.to_date && 'To Date',
    ].filter(Boolean)
    if (missing.length) {
      showError(`Please fill all mandatory fields: ${missing.join(', ')}`)
      return
    }
    setSaving(true)
    try {
      const payload: Record<string, any> = {
        leave_type: form.leave_type,
        from_date: form.from_date,
        to_date: form.to_date,
        half_day: form.half_day,
        description: form.description || undefined,
        leave_approver: form.leave_approver || undefined,
        posting_date: form.posting_date,
        follow_via_email: form.follow_via_email,
        letter_head: form.letter_head || undefined,
        color: form.color || undefined,
      }
      // depends_on: half_day && from_date != to_date
      if (form.half_day && form.from_date !== form.to_date) {
        payload.half_day_date = form.half_day_date || form.from_date
      }

      if (isNew) {
        await insertDoc('Leave Application', { ...payload, employee: form.employee, status: 'Open' })
        onBack()
      } else {
        // `status` is only sent by an admin edit; an approver changes it through the
        // Approve/Reject actions below so the submit that creates the ledger entry runs too.
        if (isHRAdmin) payload.status = form.status
        await updateDoc('Leave Application', name!, payload)
        await load()
        setEditing(false)
      }
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to save leave application')
    } finally {
      setSaving(false)
    }
  }

  async function act(status: 'Approved' | 'Rejected') {
    if (!name) return
    setActing(true)
    try {
      // Setting status and docstatus in one save is what Frappe itself does for an approval:
      // the 0 -> 1 transition runs `on_submit`, which writes the Leave Ledger Entry that
      // actually moves the employee's balance. Verified against the live site.
      await updateDoc('Leave Application', name, { status, docstatus: 1 })
      await load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Action failed')
    } finally {
      setActing(false)
    }
  }

  if (loading) return <Loading />

  const docstatus = Number(doc?.docstatus ?? 0)
  const view = !isNew && !editing
  const canEdit = !isNew && isHRAdmin && docstatus === 0
  const canAct = !!doc && doc.status === 'Open' && docstatus === 0 && (isHRAdmin || (!!user && doc.leave_approver === user.name))
  const showHalfDayDate = !!form.half_day && form.from_date !== form.to_date

  const header = (
    <FormPageHeader
      backLabel={`← Back to ${t.nav.myLeaves}`}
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
        <div
          style={{
            background: colors.surface,
            border: `1px solid ${colors.border}`,
            borderLeft: `3px solid ${form.color || colors.teal}`,
            borderRadius: 10,
            padding: '13px 17px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, color: colors.text }}>{doc.employee_name || doc.employee}</div>
            <div style={{ fontSize: 12.5, color: colors.textMuted }}>
              {doc.name} · {doc.leave_type} · {doc.total_leave_days} day(s)
            </div>
          </div>
          <div style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
            <StatusBadge status={doc.status} />
            <StatusBadge status={DOCSTATUS[docstatus]} />
          </div>
        </div>
      )}

      <div>
        <FormSection title="Employee & Leave Type">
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
            <Field label={t.fields.leaveType} value={form.leave_type} />
          ) : (
            <LinkField label={t.fields.leaveType} value={form.leave_type} doctype="Leave Type" reqd onChange={set('leave_type')} />
          )}
          <Field label={t.fields.department} value={doc?.department} />
          {/* Computed in validate() from the leave ledger — never editable. */}
          <Field label={t.fields.leaveBalance} value={doc?.leave_balance ?? ''} />
        </FormSection>

        <FormSection title="Dates & Reason">
          {view ? (
            <Field label={t.fields.fromDate} value={form.from_date} />
          ) : (
            <EditField label={t.fields.fromDate} type="date" value={form.from_date} reqd onChange={set('from_date')} />
          )}
          {view ? (
            <Field label={t.fields.toDate} value={form.to_date} />
          ) : (
            <EditField label={t.fields.toDate} type="date" value={form.to_date} reqd onChange={set('to_date')} />
          )}
          {view ? (
            <CheckDisplay label={t.fields.halfDay} value={form.half_day} />
          ) : (
            <CheckField label={t.fields.halfDay} value={form.half_day} onChange={set('half_day')} />
          )}
          {showHalfDayDate &&
            (view ? (
              <Field label={t.fields.halfDayDate} value={form.half_day_date} />
            ) : (
              <EditField
                label={t.fields.halfDayDate}
                type="date"
                value={form.half_day_date || form.from_date}
                onChange={set('half_day_date')}
              />
            ))}
          <Field label={t.fields.totalLeaveDays} value={doc?.total_leave_days ?? ''} />
          {view ? (
            <Field label={t.fields.description} value={form.description} />
          ) : (
            <TextAreaField label={t.fields.description} value={form.description} onChange={set('description')} />
          )}
        </FormSection>

        <FormSection title="Approval">
          {view ? (
            <Field label={t.fields.leaveApprover} value={doc?.leave_approver_name || form.leave_approver} />
          ) : (
            <LinkField
              label={t.fields.leaveApprover}
              value={form.leave_approver}
              doctype="User"
              filters={{ enabled: 1, user_type: 'System User' }}
              onChange={set('leave_approver')}
            />
          )}
          {view || !isHRAdmin || isNew ? (
            <Field label={t.fields.status} value={form.status} />
          ) : (
            <EditField label={t.fields.status} value={form.status} options={STATUSES} reqd onChange={set('status')} />
          )}
          {view ? (
            <Field label={t.fields.postingDate} value={form.posting_date} />
          ) : (
            <EditField label={t.fields.postingDate} type="date" value={form.posting_date} reqd onChange={set('posting_date')} />
          )}
          <Field label={t.fields.company} value={doc?.company} />
        </FormSection>

        <FormSection title="Other Details" collapsed={view}>
          {view ? (
            <CheckDisplay label={t.fields.followViaEmail} value={form.follow_via_email} />
          ) : (
            <CheckField label={t.fields.followViaEmail} value={form.follow_via_email} onChange={set('follow_via_email')} />
          )}
          {view ? (
            <Field label={t.fields.letterHead} value={form.letter_head} />
          ) : (
            <LinkField label={t.fields.letterHead} value={form.letter_head} doctype="Letter Head" onChange={set('letter_head')} />
          )}
          {view ? (
            <Field label={t.fields.color} value={form.color} />
          ) : (
            <EditField label={t.fields.color} type="color" value={form.color || '#4f46e5'} onChange={set('color')} />
          )}
          <Field label="Salary Slip" value={doc?.salary_slip} />
          <Field label={t.fields.amendedFrom} value={doc?.amended_from} />
        </FormSection>
      </div>

      {isNew && (
        <button
          style={{ ...btnPrimary }}
          disabled={saving}
          onClick={save}
        >
          {saving ? t.common.creating : 'Create Leave Application'}
        </button>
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

  return (
    <DetailPageLayout
      header={header}
      main={main}
      doctype="Leave Application"
      docname={doc?.name}
      docCreation={doc?.creation}
      docOwner={doc?.owner}
      sidebar={
        doc && (
          <WorkflowPanel
            currentState={doc.status}
            description={
              doc.status === 'Open'
                ? canAct
                  ? 'Approving submits the application, which writes the Leave Ledger Entry that moves the balance.'
                  : 'Awaiting action from the assigned leave approver.'
                : `This leave application has already been ${String(doc.status).toLowerCase()}.`
            }
            actions={
              canAct
                ? [
                    { label: 'Approve', variant: 'primary', loading: acting, onClick: () => act('Approved') },
                    { label: 'Reject', variant: 'danger', loading: acting, onClick: () => act('Rejected') },
                  ]
                : []
            }
          />
        )
      }
    />
  )
}
