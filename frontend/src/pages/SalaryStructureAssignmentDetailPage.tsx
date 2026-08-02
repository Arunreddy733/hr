import { useEffect, useState } from 'react'
import { getDoc, updateDoc, submitDoc, cancelDoc } from '../api/client'
import {
  FormPageHeader,
  FormSection,
  Field,
  EditField,
  LinkField,
  Loading,
  StatusBadge,
  colors,
  btnPrimary,
  btnSecondary,
} from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { useT } from '../i18n'
import { showError, showSuccess } from '../components/Toast'

const DOCSTATUS = ['Draft', 'Submitted', 'Cancelled']

export function SalaryStructureAssignmentDetailPage({
  name,
  onBack,
  isHRAdmin,
}: {
  name: string
  onBack: () => void
  isHRAdmin: boolean
}) {
  const t = useT()
  const [doc, setDoc] = useState<Record<string, any> | null>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [acting, setActing] = useState(false)
  const [form, setForm] = useState<Record<string, any>>({})

  function load() {
    setLoading(true)
    return getDoc<Record<string, any>>('Salary Structure Assignment', name)
      .then((d) => {
        setDoc(d)
        setForm(d)
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load salary structure assignment'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name])

  const set = (k: string) => (v: string) => setForm((f: any) => ({ ...f, [k]: v }))

  async function save() {
    setSaving(true)
    try {
      // Every field on this doctype is locked once submitted except the (rarely used) opening
      // balance fields — draft-only edit, matching Shift Assignment's approach for its own
      // post-submit-locked fields.
      const payload: Record<string, any> = {
        base: form.base ? Number(form.base) : null,
        variable: form.variable ? Number(form.variable) : null,
        income_tax_slab: form.income_tax_slab || null,
        payroll_payable_account: form.payroll_payable_account || null,
      }
      if (docstatus === 0) {
        payload.salary_structure = form.salary_structure
        payload.from_date = form.from_date
        payload.company = form.company
        payload.currency = form.currency
      }
      await updateDoc('Salary Structure Assignment', name, payload)
      showSuccess('Salary structure assignment updated')
      setEditing(false)
      await load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to update salary structure assignment')
    } finally {
      setSaving(false)
    }
  }

  async function act(fn: () => Promise<any>, label: string) {
    setActing(true)
    try {
      await fn()
      showSuccess(`Salary structure assignment ${label}ed`)
      await load()
    } catch (e) {
      showError(e instanceof Error ? e.message : `Failed to ${label} salary structure assignment`)
    } finally {
      setActing(false)
    }
  }

  if (loading) return <Loading />
  if (!doc) return null

  const docstatus = Number(doc.docstatus ?? 0)
  const isDraft = docstatus === 0

  return (
    <DetailPageLayout
      header={
        <FormPageHeader
          backLabel="← Back to Salary Structure Assignments"
          onBack={onBack}
          canEdit={isHRAdmin && docstatus !== 2}
          editing={editing}
          onEdit={() => setEditing(true)}
          onCancelEdit={() => {
            setEditing(false)
            setForm(doc)
          }}
          onSave={save}
          saving={saving}
        />
      }
      doctype="Salary Structure Assignment"
      docname={doc.name}
      docCreation={doc.creation}
      docOwner={doc.owner}
      main={
        <>
          <div
            style={{
              background: colors.surface,
              border: `1px solid ${colors.border}`,
              borderLeft: `3px solid ${colors.blue}`,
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
                {doc.name} · {doc.salary_structure}
              </div>
            </div>
            <StatusBadge status={DOCSTATUS[docstatus]} />
          </div>

          <FormSection title="Employee Details">
            <Field label={t.fields.employee} value={doc.employee_name || doc.employee} />
            <Field label={t.fields.company} value={doc.company} />
            <Field label={t.fields.department} value={doc.department} />
            <Field label={t.fields.designation} value={doc.designation} />
          </FormSection>

          <FormSection title="Structure & Dates">
            {editing && isDraft ? (
              <LinkField label="Salary Structure" value={form.salary_structure} doctype="Salary Structure" filters={{ docstatus: 1, is_active: 'Yes' }} reqd onChange={set('salary_structure')} />
            ) : (
              <Field label="Salary Structure" value={doc.salary_structure} />
            )}
            {editing && isDraft ? (
              <EditField label="From Date" type="date" value={form.from_date} reqd onChange={set('from_date')} />
            ) : (
              <Field label="From Date" value={doc.from_date} />
            )}
          </FormSection>

          <FormSection title="Base, Variable & Tax">
            {editing ? (
              <EditField label="Base" type="number" value={form.base} onChange={set('base')} />
            ) : (
              <Field label="Base" value={doc.base} />
            )}
            {editing ? (
              <EditField label="Variable" type="number" value={form.variable} onChange={set('variable')} />
            ) : (
              <Field label="Variable" value={doc.variable} />
            )}
            {editing ? (
              <LinkField label="Income Tax Slab" value={form.income_tax_slab} doctype="Income Tax Slab" filters={{ docstatus: 1 }} onChange={set('income_tax_slab')} />
            ) : (
              <Field label="Income Tax Slab" value={doc.income_tax_slab} />
            )}
            {editing && isDraft ? (
              <LinkField label={t.fields.currency} value={form.currency} doctype="Currency" reqd onChange={set('currency')} />
            ) : (
              <Field label={t.fields.currency} value={doc.currency} />
            )}
          </FormSection>

          <FormSection title="Payroll Account" collapsed={!editing}>
            {editing ? (
              <LinkField
                label="Payroll Payable Account"
                value={form.payroll_payable_account}
                doctype="Account"
                filters={doc.company ? { company: doc.company } : undefined}
                onChange={set('payroll_payable_account')}
              />
            ) : (
              <Field label="Payroll Payable Account" value={doc.payroll_payable_account} />
            )}
          </FormSection>

          <div style={{ fontSize: 12.5, color: colors.textMuted, lineHeight: 1.5 }}>
            The Payroll Payable Account here must match the account used on the Payroll Entry
            run for this employee's period, or Payroll Entry's "Fill Employee Details" step
            silently returns zero employees for this employee.
          </div>

          <FormSection title="References" collapsed>
            <Field label={t.fields.amendedFrom} value={doc.amended_from} />
          </FormSection>

          {isHRAdmin && !editing && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {docstatus === 0 && (
                <button style={{ ...btnPrimary }} disabled={acting} onClick={() => act(() => submitDoc('Salary Structure Assignment', name), 'submit')}>
                  {t.common.submit}
                </button>
              )}
              {docstatus === 1 && (
                <button style={{ ...btnSecondary }} disabled={acting} onClick={() => act(() => cancelDoc('Salary Structure Assignment', name), 'cancel')}>
                  Cancel Assignment
                </button>
              )}
            </div>
          )}

          {isDraft && (
            <div style={{ fontSize: 12.5, color: colors.warning, lineHeight: 1.5 }}>
              This assignment is still a draft, so payroll cannot see it — submit it for the
              employee to be picked up by a Payroll Entry.
            </div>
          )}
        </>
      }
    />
  )
}
