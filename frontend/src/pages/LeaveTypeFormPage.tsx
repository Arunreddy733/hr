import { useEffect, useState } from 'react'
import { getDoc, insertDoc, updateDoc } from '../api/client'
import {
  FormPageHeader,
  FormSection,
  Field,
  EditField,
  CheckField,
  CheckDisplay,
  LinkField,
  Loading,
  btnPrimary,
  colors,
} from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

const EARNED_FREQUENCY = ['Monthly', 'Quarterly', 'Half-Yearly', 'Yearly']
const ROUNDING = ['', '0.25', '0.5', '1.0']
const ALLOCATE_ON_DAY = ['First Day', 'Last Day', 'Date of Joining']

// Every field on the Leave Type doctype, in the order Desk shows them. Numeric fields are
// held as strings in form state (that's what an <input> gives back) and coerced on save.
const DEFAULTS: Record<string, any> = {
  leave_type_name: '',
  max_leaves_allowed: '0',
  applicable_after: '0',
  max_continuous_days_allowed: '0',
  is_carry_forward: 0,
  is_lwp: 0,
  is_optional_leave: 0,
  allow_negative: 0,
  include_holiday: 0,
  is_compensatory: 0,
  allow_over_allocation: 0,
  expire_carry_forwarded_leaves_after_days: '0',
  maximum_carry_forwarded_leaves: '0',
  allow_encashment: 0,
  earning_component: '',
  max_encashable_leaves: '0',
  non_encashable_leaves: '0',
  is_earned_leave: 0,
  earned_leave_frequency: 'Monthly',
  rounding: '0.5',
  allocate_on_day: 'Last Day',
  is_ppl: 0,
  fraction_of_daily_salary_per_leave: '0',
}

const NUMERIC = [
  'max_leaves_allowed',
  'applicable_after',
  'max_continuous_days_allowed',
  'expire_carry_forwarded_leaves_after_days',
  'maximum_carry_forwarded_leaves',
  'max_encashable_leaves',
  'non_encashable_leaves',
  'fraction_of_daily_salary_per_leave',
]

export function LeaveTypeFormPage({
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
  const [doc, setDoc] = useState<Record<string, any> | null>(null)
  const [editing, setEditing] = useState(isNew)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<Record<string, any>>(DEFAULTS)

  function seed(d: Record<string, any>) {
    const next: Record<string, any> = { ...DEFAULTS }
    for (const k of Object.keys(DEFAULTS)) {
      if (d[k] !== undefined && d[k] !== null) next[k] = NUMERIC.includes(k) ? String(d[k]) : d[k]
    }
    next.leave_type_name = d.leave_type_name || d.name || ''
    setForm(next)
  }

  useEffect(() => {
    if (isNew) return
    setLoading(true)
    getDoc<Record<string, any>>('Leave Type', name!)
      .then((d) => {
        setDoc(d)
        seed(d)
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load leave type'))
      .finally(() => setLoading(false))
  }, [name])

  const set = (k: string) => (v: any) => setForm((f) => ({ ...f, [k]: v }))

  async function save() {
    if (!form.leave_type_name.trim()) {
      showError('Leave Type Name is required')
      return
    }
    setSaving(true)
    try {
      const payload: Record<string, any> = {}
      for (const k of Object.keys(DEFAULTS)) {
        payload[k] = NUMERIC.includes(k) ? Number(form[k] || 0) : form[k]
      }
      // `is_lwp` and `is_ppl` are mutually exclusive on the doctype (each depends on the
      // other being 0) — send only the one that is set so the server never sees both.
      if (payload.is_ppl) payload.is_lwp = 0
      payload.earning_component = payload.allow_encashment ? form.earning_component || undefined : undefined

      if (isNew) {
        // `autoname: field:leave_type_name` — the name comes from this field, no series.
        await insertDoc('Leave Type', payload)
        onBack()
      } else {
        await updateDoc('Leave Type', name!, payload)
        const refreshed = await getDoc<Record<string, any>>('Leave Type', name!)
        setDoc(refreshed)
        seed(refreshed)
        setEditing(false)
      }
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to save leave type')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loading />
  const view = !isNew && !editing

  const num = (k: string, label: string, hint?: string, step?: string) =>
    view ? (
      <Field label={label} value={form[k]} />
    ) : (
      <EditField label={label} type="number" step={step} value={form[k]} hint={hint} onChange={set(k)} />
    )

  const chk = (k: string, label: string, hint?: string) =>
    view ? <CheckDisplay label={label} value={form[k]} /> : <CheckField label={label} value={form[k]} hint={hint} onChange={set(k)} />

  const sel = (k: string, label: string, options: string[]) =>
    view ? <Field label={label} value={form[k]} /> : <EditField label={label} value={form[k]} options={options} onChange={set(k)} />

  const header = (
    <FormPageHeader
      backLabel={`← Back to ${t.nav.leaveTypes}`}
      onBack={onBack}
      canEdit={!isNew && isHRAdmin}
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
            marginBottom: 18,
          }}
        >
          <div style={{ fontSize: 18, fontWeight: 700, color: colors.text }}>{doc.name}</div>
          <div style={{ fontSize: 12.5, color: colors.textMuted }}>Leave Type</div>
        </div>
      )}

      <FormSection title="Basic Settings">
        {view || !isNew ? (
          // The docname is derived from this field, so it can't be edited after creation.
          <Field label={t.fields.leaveTypeName} value={form.leave_type_name} />
        ) : (
          <EditField label={t.fields.leaveTypeName} value={form.leave_type_name} reqd onChange={set('leave_type_name')} />
        )}
        {num('max_leaves_allowed', 'Maximum Leave Allocation Allowed per Leave Period', undefined, '0.5')}
        {num('applicable_after', 'Allow Leave Application After (Working Days)')}
        {num('max_continuous_days_allowed', 'Maximum Consecutive Leaves Allowed')}
        {chk('is_carry_forward', 'Is Carry Forward', 'Unused leaves roll into the next allocation.')}
        {chk('is_optional_leave', 'Is Optional Leave', 'Employee picks these from the optional holiday list.')}
        {chk('allow_negative', 'Allow Negative Balance')}
        {chk('include_holiday', 'Include holidays within leaves as leaves')}
        {chk('is_compensatory', 'Is Compensatory')}
        {chk('allow_over_allocation', 'Allow Over Allocation')}
      </FormSection>

      {/* depends_on: is_carry_forward == 1 */}
      {!!Number(form.is_carry_forward) && (
        <FormSection title="Carry Forward">
          {num('expire_carry_forwarded_leaves_after_days', 'Expire Carry Forwarded Leaves (Days)')}
          {num('maximum_carry_forwarded_leaves', 'Maximum Carry Forwarded Leaves', undefined, '0.5')}
        </FormSection>
      )}

      <FormSection title="Encashment">
        {chk('allow_encashment', 'Allow Encashment')}
        {!!Number(form.allow_encashment) &&
          (view ? (
            <Field label="Earning Component" value={form.earning_component} />
          ) : (
            <LinkField
              label="Earning Component"
              value={form.earning_component}
              doctype="Salary Component"
              filters={{ type: 'Earning' }}
              onChange={set('earning_component')}
            />
          ))}
        {!!Number(form.allow_encashment) && num('max_encashable_leaves', 'Maximum Encashable Leaves')}
        {!!Number(form.allow_encashment) && num('non_encashable_leaves', 'Non-Encashable Leaves')}
      </FormSection>

      <FormSection title="Earned Leave" hint="Accrued over the period instead of allocated up front">
        {chk('is_earned_leave', 'Is Earned Leave')}
        {!!Number(form.is_earned_leave) && sel('earned_leave_frequency', 'Earned Leave Frequency', EARNED_FREQUENCY)}
        {!!Number(form.is_earned_leave) && sel('rounding', 'Rounding', ROUNDING)}
        {!!Number(form.is_earned_leave) && sel('allocate_on_day', 'Allocate on Day', ALLOCATE_ON_DAY)}
      </FormSection>

      <FormSection title="Unpaid & Partially Paid">
        {/* is_lwp depends_on is_ppl == 0, and is_ppl depends_on is_lwp == 0 */}
        {!Number(form.is_ppl) && chk('is_lwp', 'Is Leave Without Pay')}
        {!Number(form.is_lwp) && chk('is_ppl', 'Is Partially Paid Leave')}
        {!!Number(form.is_ppl) &&
          num('fraction_of_daily_salary_per_leave', 'Fraction of Daily Salary per Leave', undefined, '0.01')}
      </FormSection>

      {isNew && (
        <button style={{ ...btnPrimary }} disabled={saving} onClick={save}>
          {saving ? t.common.creating : `${t.common.create} ${t.fields.leaveType}`}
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

  return <DetailPageLayout header={header} main={main} doctype="Leave Type" docname={doc?.name} />
}
