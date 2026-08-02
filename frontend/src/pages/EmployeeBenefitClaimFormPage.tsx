import { useEffect, useState } from 'react'
import { getDoc, getList, insertDoc, updateDoc, submitDoc, cancelDoc } from '../api/client'
import type { EmployeeBenefitClaim } from '../types'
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

export function EmployeeBenefitClaimFormPage({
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
  const [doc, setDoc] = useState<EmployeeBenefitClaim | null>(null)
  const [editing, setEditing] = useState(isNew)
  const [saving, setSaving] = useState(false)
  const [acting, setActing] = useState(false)
  const [form, setForm] = useState({
    employee: '',
    claim_date: todayStr(),
    earning_component: '',
    claimed_amount: '',
    company: '',
    currency: '',
  })

  function seed(d: EmployeeBenefitClaim) {
    setForm({
      employee: d.employee || '',
      claim_date: d.claim_date || todayStr(),
      earning_component: d.earning_component || '',
      claimed_amount: String(d.claimed_amount ?? ''),
      company: d.company || '',
      currency: d.currency || '',
    })
  }

  function reload() {
    return getDoc<EmployeeBenefitClaim>('Employee Benefit Claim', name!).then((d) => {
      setDoc(d)
      seed(d)
      return d
    })
  }

  useEffect(() => {
    if (isNew) return
    setLoading(true)
    reload()
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load benefit claim'))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name])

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
      employee: form.employee,
      claim_date: form.claim_date,
      earning_component: form.earning_component,
      claimed_amount: Number(form.claimed_amount || 0),
      company: form.company,
      currency: form.currency,
    }
  }

  async function save() {
    const missing = [
      !form.employee && 'Employee',
      !form.earning_component && 'Earning Component',
      !form.claimed_amount && 'Claimed Amount',
    ].filter(Boolean)
    if (missing.length) {
      showError(`Please fill all mandatory fields: ${missing.join(', ')}`)
      return
    }
    setSaving(true)
    try {
      if (isNew) {
        await insertDoc('Employee Benefit Claim', payload())
        showSuccess('Benefit claim created as Draft — open it to submit')
        onBack()
      } else {
        await updateDoc('Employee Benefit Claim', name!, payload())
        showSuccess('Benefit claim updated')
        await reload()
        setEditing(false)
      }
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to save benefit claim')
    } finally {
      setSaving(false)
    }
  }

  async function act(fn: () => Promise<any>, label: string) {
    setActing(true)
    try {
      await fn()
      showSuccess(`Benefit claim ${label}`)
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
      backLabel={`← Back to ${t.nav.benefitClaims}`}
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
              {doc.name} · {doc.earning_component}
            </div>
          </div>
          <StatusBadge status={DOCSTATUS[docstatus]} />
        </div>
      )}

      <div>
        <FormSection
          title="Claim"
          hint={isNew ? 'The component must be a flexible benefit payable against claims, applied for in a Benefit Application' : undefined}
        >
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
            <Field label="Claim Date" value={form.claim_date} />
          ) : (
            <EditField label="Claim Date" type="date" value={form.claim_date} reqd onChange={set('claim_date')} />
          )}
          {view ? (
            <Field label="Earning Component" value={form.earning_component} />
          ) : (
            <LinkField
              label="Earning Component"
              value={form.earning_component}
              doctype="Salary Component"
              filters={{ is_flexible_benefit: 1 }}
              reqd
              onChange={set('earning_component')}
            />
          )}
          {view ? (
            <Field label="Claimed Amount" value={form.claimed_amount} />
          ) : (
            <EditField label="Claimed Amount" type="number" step="0.01" value={form.claimed_amount} reqd onChange={set('claimed_amount')} />
          )}
          <Field label={t.fields.company} value={form.company} />
          <Field label={t.fields.currency} value={form.currency} />
        </FormSection>

        {doc && (
          <FormSection title="Eligibility & References" hint="Maintained by HRMS">
            <Field label="Max Amount Eligible" value={doc.max_amount_eligible ?? 0} />
            <CheckDisplay label="Pay Against Benefit Claim" value={doc.pay_against_benefit_claim} />
            <Field label="Salary Slip" value={doc.salary_slip} />
            <Field label={t.fields.department} value={doc.department} />
            <Field label={t.fields.amendedFrom} value={doc.amended_from} />
          </FormSection>
        )}
      </div>

      {isNew && (
        <button style={{ ...btnPrimary }} disabled={saving} onClick={save}>
          {saving ? t.common.creating : 'Create Benefit Claim'}
        </button>
      )}

      {!isNew && isHRAdmin && !editing && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {docstatus === 0 && (
            <button
              style={{ ...btnPrimary }}
              disabled={acting}
              onClick={() => act(() => submitDoc('Employee Benefit Claim', name!), 'submitted')}
            >
              {t.common.submit}
            </button>
          )}
          {docstatus === 1 && (
            <button
              style={{ ...btnSecondary }}
              disabled={acting}
              onClick={() => act(() => cancelDoc('Employee Benefit Claim', name!), 'cancelled')}
            >
              Cancel Claim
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

  return <DetailPageLayout header={header} main={main} doctype="Employee Benefit Claim" docname={doc?.name} />
}
