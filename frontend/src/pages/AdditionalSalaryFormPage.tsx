import { useEffect, useState } from 'react'
import { getDoc, getList, insertDoc, updateDoc, submitDoc, cancelDoc } from '../api/client'
import type { AdditionalSalary } from '../types'
import {
  FormPageHeader,
  FormSection,
  Field,
  EditField,
  LinkField,
  CheckField,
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

export function AdditionalSalaryFormPage({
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
  const [doc, setDoc] = useState<AdditionalSalary | null>(null)
  const [editing, setEditing] = useState(isNew)
  const [saving, setSaving] = useState(false)
  const [acting, setActing] = useState(false)
  const [form, setForm] = useState({
    employee: '',
    company: '',
    currency: '',
    salary_component: '',
    amount: '',
    payroll_date: todayStr(),
    is_recurring: 0 as number,
    from_date: '',
    to_date: '',
    overwrite_salary_structure_amount: 1 as number,
    deduct_full_tax_on_selected_payroll_date: 0 as number,
    disabled: 0 as number,
  })

  function seed(d: AdditionalSalary) {
    setForm({
      employee: d.employee || '',
      company: d.company || '',
      currency: d.currency || '',
      salary_component: d.salary_component || '',
      amount: String(d.amount ?? ''),
      payroll_date: d.payroll_date || todayStr(),
      is_recurring: Number(d.is_recurring || 0),
      from_date: d.from_date || '',
      to_date: d.to_date || '',
      overwrite_salary_structure_amount: Number(d.overwrite_salary_structure_amount ?? 1),
      deduct_full_tax_on_selected_payroll_date: Number(d.deduct_full_tax_on_selected_payroll_date || 0),
      disabled: Number(d.disabled || 0),
    })
  }

  function reload() {
    return getDoc<AdditionalSalary>('Additional Salary', name!).then((d) => {
      setDoc(d)
      seed(d)
      return d
    })
  }

  useEffect(() => {
    if (isNew) return
    setLoading(true)
    reload()
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load additional salary'))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name])

  // Company follows the picked employee, and Currency follows the company — the same
  // resolution Desk's client script does. Currency is a required-but-read-only field on
  // this doctype, so the form must supply it itself.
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
    const recurring = Number(form.is_recurring || 0)
    return {
      employee: form.employee,
      company: form.company,
      currency: form.currency,
      salary_component: form.salary_component,
      amount: Number(form.amount || 0),
      is_recurring: recurring,
      payroll_date: recurring ? undefined : form.payroll_date || undefined,
      from_date: recurring ? form.from_date || undefined : undefined,
      to_date: recurring ? form.to_date || undefined : undefined,
      overwrite_salary_structure_amount: form.overwrite_salary_structure_amount,
      deduct_full_tax_on_selected_payroll_date: form.deduct_full_tax_on_selected_payroll_date,
      disabled: form.disabled,
    }
  }

  async function save() {
    const missing = [
      !form.employee && 'Employee',
      !form.salary_component && 'Salary Component',
      !form.amount && 'Amount',
    ].filter(Boolean)
    if (missing.length) {
      showError(`Please fill all mandatory fields: ${missing.join(', ')}`)
      return
    }
    setSaving(true)
    try {
      if (isNew) {
        await insertDoc('Additional Salary', payload())
        showSuccess('Additional salary created as Draft — open it to submit')
        onBack()
      } else {
        await updateDoc('Additional Salary', name!, payload())
        showSuccess('Additional salary updated')
        await reload()
        setEditing(false)
      }
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to save additional salary')
    } finally {
      setSaving(false)
    }
  }

  async function act(fn: () => Promise<any>, label: string) {
    setActing(true)
    try {
      await fn()
      showSuccess(`Additional salary ${label}`)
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
  const recurring = !!Number(form.is_recurring || 0)

  const header = (
    <FormPageHeader
      backLabel={`← Back to ${t.nav.additionalSalaries}`}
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
              {doc.name} · {doc.salary_component}
            </div>
          </div>
          <StatusBadge status={DOCSTATUS[docstatus]} />
        </div>
      )}

      <div>
        <FormSection title="Employee">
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
          <Field label={t.fields.company} value={form.company} />
          <Field label={t.fields.currency} value={form.currency} />
          {doc && <Field label={t.fields.department} value={doc.department} />}
        </FormSection>

        <FormSection title="Salary Details">
          {view ? (
            <Field label={t.fields.salaryComponent} value={form.salary_component} />
          ) : (
            <LinkField
              label={t.fields.salaryComponent}
              value={form.salary_component}
              doctype="Salary Component"
              reqd
              onChange={set('salary_component')}
            />
          )}
          {doc && <Field label="Type" value={doc.type} />}
          {view ? (
            <Field label="Amount" value={form.amount} />
          ) : (
            <EditField label="Amount" type="number" step="0.01" value={form.amount} reqd onChange={set('amount')} />
          )}
          {view ? (
            <CheckDisplay label="Overwrite Salary Structure Amount" value={form.overwrite_salary_structure_amount} />
          ) : (
            <CheckField
              label="Overwrite Salary Structure Amount"
              value={form.overwrite_salary_structure_amount}
              hint="Replaces the component's structure amount in the slip instead of adding to it."
              onChange={set('overwrite_salary_structure_amount')}
            />
          )}
          {view ? (
            <CheckDisplay label="Deduct Full Tax on Selected Payroll Date" value={form.deduct_full_tax_on_selected_payroll_date} />
          ) : (
            <CheckField
              label="Deduct Full Tax on Selected Payroll Date"
              value={form.deduct_full_tax_on_selected_payroll_date}
              onChange={set('deduct_full_tax_on_selected_payroll_date')}
            />
          )}
        </FormSection>

        <FormSection title="Timing">
          {view ? (
            <CheckDisplay label="Is Recurring" value={form.is_recurring} />
          ) : (
            <CheckField
              label="Is Recurring"
              value={form.is_recurring}
              hint="Recurring runs every payroll between From and To Date; one-off uses a single Payroll Date."
              onChange={set('is_recurring')}
            />
          )}
          {!recurring &&
            (view ? (
              <Field label={t.fields.payrollDate} value={form.payroll_date} />
            ) : (
              <EditField label={t.fields.payrollDate} type="date" value={form.payroll_date} reqd onChange={set('payroll_date')} />
            ))}
          {recurring &&
            (view ? (
              <Field label={t.fields.fromDate} value={form.from_date} />
            ) : (
              <EditField label={t.fields.fromDate} type="date" value={form.from_date} reqd onChange={set('from_date')} />
            ))}
          {recurring &&
            (view ? (
              <Field label={t.fields.toDate} value={form.to_date} />
            ) : (
              <EditField label={t.fields.toDate} type="date" value={form.to_date} reqd onChange={set('to_date')} />
            ))}
          {recurring &&
            (view ? (
              <CheckDisplay label="Disabled" value={form.disabled} />
            ) : (
              <CheckField label="Disabled" value={form.disabled} onChange={set('disabled')} />
            ))}
        </FormSection>

        {doc && (doc.ref_doctype || doc.amended_from) && (
          <FormSection title="References" collapsed>
            <Field label="Reference Document Type" value={doc.ref_doctype} />
            <Field label="Reference Document" value={doc.ref_docname} />
            <Field label={t.fields.amendedFrom} value={doc.amended_from} />
          </FormSection>
        )}
      </div>

      {isNew && (
        <button style={{ ...btnPrimary }} disabled={saving} onClick={save}>
          {saving ? t.common.creating : 'Create Additional Salary'}
        </button>
      )}

      {!isNew && isHRAdmin && !editing && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {docstatus === 0 && (
            <button
              style={{ ...btnPrimary }}
              disabled={acting}
              onClick={() => act(() => submitDoc('Additional Salary', name!), 'submitted')}
            >
              {t.common.submit}
            </button>
          )}
          {docstatus === 1 && (
            <button
              style={{ ...btnSecondary }}
              disabled={acting}
              onClick={() => act(() => cancelDoc('Additional Salary', name!), 'cancelled')}
            >
              Cancel Additional Salary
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

  return <DetailPageLayout header={header} main={main} doctype="Additional Salary" docname={doc?.name} />
}
