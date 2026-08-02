import { useEffect, useState } from 'react'
import { getDoc, updateDoc, submitDoc, cancelDoc } from '../api/client'
import type { Page, SalaryStructure, SalaryDetailRow } from '../types'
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
import { SalaryDetailTable } from '../components/SalaryDetailTable'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { ConnectionsPanel } from '../components/ConnectionsPanel'
import { showError, showSuccess } from '../components/Toast'

const IS_ACTIVE = ['Yes', 'No']
const FREQUENCIES = ['Monthly', 'Fortnightly', 'Bimonthly', 'Weekly', 'Daily']
const DOCSTATUS = ['Draft', 'Submitted', 'Cancelled']

export function SalaryStructureDetailPage({
  name,
  onBack,
  isHRAdmin,
  onNavigate,
  onResetSelection,
}: {
  name: string
  onBack: () => void
  isHRAdmin: boolean
  /** Optional: lets the Connections panel jump to related list/create pages. */
  onNavigate?: (p: Page) => void
  onResetSelection?: (doctype: string) => void
}) {
  const [doc, setDoc] = useState<SalaryStructure | null>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [acting, setActing] = useState(false)
  const [form, setForm] = useState<Record<string, any>>({})
  const [earnings, setEarnings] = useState<SalaryDetailRow[]>([])
  const [deductions, setDeductions] = useState<SalaryDetailRow[]>([])

  function load() {
    setLoading(true)
    return getDoc<SalaryStructure>('Salary Structure', name)
      .then((d) => {
        setDoc(d)
        setForm(d)
        setEarnings(d.earnings || [])
        setDeductions(d.deductions || [])
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load salary structure'))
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
      const payload: Record<string, any> = {
        letter_head: form.letter_head || null,
        is_active: form.is_active,
      }
      // Everything below raises UpdateAfterSubmitError once submitted (verified against the
      // doctype's `allow_on_submit` flags), so it's only sent while the doc is still a draft.
      if (isDraft) {
        payload.company = form.company
        payload.currency = form.currency
        payload.payroll_frequency = form.payroll_frequency
        payload.max_benefits = form.max_benefits ? Number(form.max_benefits) : 0
        payload.mode_of_payment = form.mode_of_payment || null
        payload.payment_account = form.payment_account || null
        payload.earnings = earnings
          .filter((r) => r.salary_component)
          .map((r) => ({
            salary_component: r.salary_component,
            amount_based_on_formula: r.amount_based_on_formula ? 1 : 0,
            formula: r.amount_based_on_formula ? r.formula || undefined : undefined,
            amount: r.amount_based_on_formula ? undefined : Number(r.amount || 0),
          }))
        payload.deductions = deductions
          .filter((r) => r.salary_component)
          .map((r) => ({
            salary_component: r.salary_component,
            amount_based_on_formula: r.amount_based_on_formula ? 1 : 0,
            formula: r.amount_based_on_formula ? r.formula || undefined : undefined,
            amount: r.amount_based_on_formula ? undefined : Number(r.amount || 0),
          }))
      }
      await updateDoc('Salary Structure', name, payload)
      showSuccess('Salary structure updated')
      setEditing(false)
      await load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to update salary structure')
    } finally {
      setSaving(false)
    }
  }

  async function act(fn: () => Promise<any>, label: string) {
    setActing(true)
    try {
      await fn()
      showSuccess(`Salary structure ${label}ed`)
      await load()
    } catch (e) {
      showError(e instanceof Error ? e.message : `Failed to ${label} salary structure`)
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
          backLabel="← Back to Salary Structures"
          onBack={onBack}
          canEdit={isHRAdmin && docstatus !== 2}
          editing={editing}
          onEdit={() => setEditing(true)}
          onCancelEdit={() => {
            setEditing(false)
            setForm(doc)
            setEarnings(doc.earnings || [])
            setDeductions(doc.deductions || [])
          }}
          onSave={save}
          saving={saving}
        />
      }
      doctype="Salary Structure"
      docname={doc.name}
      sidebar={
        <ConnectionsPanel
          doctype="Salary Structure"
          name={doc.name}
          onNavigate={onNavigate}
          isHRAdmin={isHRAdmin}
          onResetSelection={onResetSelection}
        />
      }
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
              <div style={{ fontSize: 18, fontWeight: 700, color: colors.text }}>{doc.name}</div>
              <div style={{ fontSize: 12.5, color: colors.textMuted }}>
                {doc.company} · {doc.currency}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
              <StatusBadge status={doc.is_active === 'Yes' ? 'Active' : 'Inactive'} />
              <StatusBadge status={DOCSTATUS[docstatus]} />
            </div>
          </div>

          <FormSection title="Basic Details">
            {editing && isDraft ? (
              <LinkField label="Company" value={form.company} doctype="Company" reqd onChange={set('company')} />
            ) : (
              <Field label="Company" value={doc.company} />
            )}
            {editing && isDraft ? (
              <LinkField label="Currency" value={form.currency} doctype="Currency" reqd onChange={set('currency')} />
            ) : (
              <Field label="Currency" value={doc.currency} />
            )}
            {editing ? (
              <EditField label="Is Active" value={form.is_active} options={IS_ACTIVE} onChange={set('is_active')} />
            ) : (
              <Field label="Is Active" value={doc.is_active} />
            )}
            {editing && isDraft ? (
              <EditField label="Payroll Frequency" value={form.payroll_frequency} options={FREQUENCIES} onChange={set('payroll_frequency')} />
            ) : (
              <Field label="Payroll Frequency" value={doc.payroll_frequency} />
            )}
            {editing && isDraft ? (
              <EditField label="Max Benefits (Amount)" type="number" value={form.max_benefits ?? ''} hint="Required (> 0) when a Flexible Benefit component is included." onChange={set('max_benefits')} />
            ) : (
              <Field label="Max Benefits (Amount)" value={(doc as any).max_benefits} />
            )}
            {editing ? (
              <LinkField label="Letter Head" value={form.letter_head} doctype="Letter Head" onChange={set('letter_head')} />
            ) : (
              <Field label="Letter Head" value={doc.letter_head} />
            )}
          </FormSection>

          <FormSection title="Payment" collapsed>
            {editing && isDraft ? (
              <LinkField label="Mode of Payment" value={form.mode_of_payment} doctype="Mode of Payment" onChange={set('mode_of_payment')} />
            ) : (
              <Field label="Mode of Payment" value={doc.mode_of_payment} />
            )}
            {editing && isDraft ? (
              <LinkField label="Payment Account" value={form.payment_account} doctype="Account" filters={{ company: doc.company }} onChange={set('payment_account')} />
            ) : (
              <Field label="Payment Account" value={doc.payment_account} />
            )}
          </FormSection>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <SalaryDetailTable title="Earnings" rows={editing && isDraft ? earnings : doc.earnings || []} onChange={setEarnings} disabled={!(editing && isDraft)} />
            <SalaryDetailTable title="Deductions" rows={editing && isDraft ? deductions : doc.deductions || []} onChange={setDeductions} disabled={!(editing && isDraft)} />
          </div>

          {!isDraft && (
            <div style={{ fontSize: 12.5, color: colors.textMuted }}>
              Earnings/Deductions and Company/Currency/Payroll Frequency can no longer be edited
              once a Salary Structure is submitted — cancel and amend it instead.
            </div>
          )}

          {isHRAdmin && !editing && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {docstatus === 0 && (
                <button style={{ ...btnPrimary }} disabled={acting} onClick={() => act(() => submitDoc('Salary Structure', name), 'submit')}>
                  Submit
                </button>
              )}
              {docstatus === 1 && (
                <button style={{ ...btnSecondary }} disabled={acting} onClick={() => act(() => cancelDoc('Salary Structure', name), 'cancel')}>
                  Cancel Structure
                </button>
              )}
            </div>
          )}

          {isDraft && (
            <div style={{ fontSize: 12.5, color: colors.warning, lineHeight: 1.5 }}>
              This structure is still a draft — it cannot be assigned to an employee (Salary
              Structure Assignment requires a submitted structure) until you submit it.
            </div>
          )}
        </>
      }
    />
  )
}
