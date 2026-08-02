import { useEffect, useState } from 'react'
import { getDoc, getList, insertDoc, updateDoc, submitDoc, cancelDoc } from '../api/client'
import type { LeaveEncashment } from '../types'
import {
  FormPageHeader,
  FormSection,
  Field,
  EditField,
  LinkField,
  CheckDisplay,
  Loading,
  StatusBadge,
  btnPrimary,
  btnSecondary,
  colors,
} from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { useT } from '../i18n'
import { todayStr } from '../utils/date'
import { showError, showSuccess } from '../components/Toast'

const DOCSTATUS = ['Draft', 'Submitted', 'Cancelled']

export function LeaveEncashmentFormPage({
  name,
  onBack,
  isHRAdmin,
}: {
  name?: string
  onBack: () => void
  isHRAdmin: boolean
}) {
  const t = useT()
  const isNew = !name
  const [loading, setLoading] = useState(!isNew)
  const [doc, setDoc] = useState<LeaveEncashment | null>(null)
  const [editing, setEditing] = useState(isNew)
  const [saving, setSaving] = useState(false)
  const [acting, setActing] = useState(false)
  const [form, setForm] = useState({
    leave_period: '',
    employee: '',
    leave_type: '',
    encashment_date: todayStr(),
    encashment_days: '',
    company: '',
    currency: '',
  })

  function seed(d: LeaveEncashment) {
    setForm({
      leave_period: d.leave_period || '',
      employee: d.employee || '',
      leave_type: d.leave_type || '',
      encashment_date: d.encashment_date || todayStr(),
      encashment_days: String(d.encashment_days ?? ''),
      company: d.company || '',
      currency: d.currency || '',
    })
  }

  function reload() {
    return getDoc<LeaveEncashment>('Leave Encashment', name!).then((d) => {
      setDoc(d)
      seed(d)
      return d
    })
  }

  useEffect(() => {
    if (isNew) return
    setLoading(true)
    reload()
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load leave encashment'))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name])

  // Company follows the employee, currency follows the company — currency is a
  // required-but-read-only field, so the form supplies it (as Desk's client script does).
  useEffect(() => {
    if (!form.employee || form.company) return
    getList<{ name: string; company: string }>('Employee', { fields: ['name', 'company'], filters: { name: form.employee } })
      .then((r) => r[0] && setForm((f) => ({ ...f, company: r[0].company })))
      .catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.employee])
  useEffect(() => {
    if (!form.company) return
    getList<{ name: string; default_currency: string }>('Company', {
      fields: ['name', 'default_currency'],
      filters: { name: form.company },
    })
      .then((r) => r[0] && setForm((f) => ({ ...f, currency: r[0].default_currency })))
      .catch(() => {})
  }, [form.company])

  const set = (k: keyof typeof form) => (v: any) => setForm((f) => ({ ...f, [k]: v }))

  function payload() {
    return {
      leave_period: form.leave_period,
      employee: form.employee,
      leave_type: form.leave_type,
      encashment_date: form.encashment_date || undefined,
      // Blank days = let HRMS default to the full encashable balance.
      encashment_days: form.encashment_days ? Number(form.encashment_days) : undefined,
      company: form.company,
      currency: form.currency,
    }
  }

  async function save() {
    const missing = [
      !form.leave_period && 'Leave Period',
      !form.employee && 'Employee',
      !form.leave_type && 'Leave Type',
    ].filter(Boolean)
    if (missing.length) {
      showError(`Please fill all mandatory fields: ${missing.join(', ')}`)
      return
    }
    setSaving(true)
    try {
      if (isNew) {
        await insertDoc('Leave Encashment', payload())
        showSuccess('Leave encashment created as Draft — open it to review the amount and submit')
        onBack()
      } else {
        await updateDoc('Leave Encashment', name!, payload())
        showSuccess('Leave encashment updated')
        await reload()
        setEditing(false)
      }
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to save leave encashment')
    } finally {
      setSaving(false)
    }
  }

  async function act(fn: () => Promise<any>, label: string) {
    setActing(true)
    try {
      await fn()
      showSuccess(`Leave encashment ${label}`)
      await reload()
    } catch (e) {
      showError(e instanceof Error ? e.message : `Failed — ${label}`)
    } finally {
      setActing(false)
    }
  }

  if (loading) return <Loading />

  const view = !isNew && !editing
  const docstatus = Number(doc?.docstatus ?? 0)
  const canEdit = !isNew && isHRAdmin && docstatus === 0

  const header = (
    <FormPageHeader
      backLabel={`← Back to ${t.nav.leaveEncashments}`}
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
            borderLeft: `3px solid ${colors.teal}`,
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
              {doc.name} · {doc.leave_type}
            </div>
          </div>
          <StatusBadge status={doc.status || DOCSTATUS[docstatus]} />
        </div>
      )}

      <div>
        <FormSection
          title="Encashment"
          hint={isNew ? 'Needs an encashable Leave Type and a Salary Structure with a per-day encashment amount' : undefined}
        >
          {view ? (
            <Field label="Leave Period" value={form.leave_period} />
          ) : (
            <LinkField label="Leave Period" value={form.leave_period} doctype="Leave Period" reqd onChange={set('leave_period')} />
          )}
          {view || !isNew ? (
            <Field label={t.fields.employee} value={doc?.employee_name || form.employee} />
          ) : (
            <LinkField
              label={t.fields.employee}
              value={form.employee}
              doctype="Employee"
              filters={{ status: 'Active' }}
              reqd
              onChange={(v) => setForm((f) => ({ ...f, employee: v, company: '', currency: '' }))}
            />
          )}
          {view ? (
            <Field label={t.fields.leaveType} value={form.leave_type} />
          ) : (
            <LinkField label={t.fields.leaveType} value={form.leave_type} doctype="Leave Type" reqd onChange={set('leave_type')} />
          )}
          {view ? (
            <Field label="Encashment Date" value={form.encashment_date} />
          ) : (
            <EditField label="Encashment Date" type="date" value={form.encashment_date} onChange={set('encashment_date')} />
          )}
          {view ? (
            <Field label="Encashment Days" value={form.encashment_days} />
          ) : (
            <EditField
              label="Encashment Days"
              type="number"
              step="0.5"
              value={form.encashment_days}
              hint="Leave blank to encash the full encashable balance."
              onChange={set('encashment_days')}
            />
          )}
          <Field label={t.fields.company} value={form.company} />
          <Field label={t.fields.currency} value={form.currency} />
        </FormSection>

        {/* Everything below is computed by the HRMS controller on save/submit. */}
        {doc && (
          <FormSection title="Computed" hint="Maintained by HRMS from the leave ledger and salary structure">
            <Field label="Leave Balance" value={doc.leave_balance ?? 0} />
            <Field label="Actual Encashable Days" value={doc.actual_encashable_days ?? 0} />
            <Field label="Encashment Amount" value={doc.encashment_amount ?? 0} />
            <Field label="Leave Allocation" value={doc.leave_allocation} />
            <Field label="Additional Salary" value={doc.additional_salary} />
            <Field label={t.fields.department} value={doc.department} />
            <CheckDisplay label="Pay via Payment Entry" value={doc.pay_via_payment_entry} />
            <Field label="Paid Amount" value={doc.paid_amount ?? 0} />
            <Field label={t.fields.amendedFrom} value={doc.amended_from} />
          </FormSection>
        )}
      </div>

      {isNew && (
        <button style={{ ...btnPrimary }} disabled={saving} onClick={save}>
          {saving ? t.common.creating : 'Create Leave Encashment'}
        </button>
      )}

      {!isNew && isHRAdmin && !editing && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {docstatus === 0 && (
            <button
              style={{ ...btnPrimary }}
              disabled={acting}
              onClick={() => act(() => submitDoc('Leave Encashment', name!), 'submitted')}
            >
              {t.common.submit}
            </button>
          )}
          {docstatus === 1 && (
            <button
              style={{ ...btnSecondary }}
              disabled={acting}
              onClick={() => act(() => cancelDoc('Leave Encashment', name!), 'cancelled')}
            >
              Cancel Encashment
            </button>
          )}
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

  return <DetailPageLayout header={header} main={main} doctype="Leave Encashment" docname={doc?.name} />
}
