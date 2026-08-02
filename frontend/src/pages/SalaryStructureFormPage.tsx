import { useState } from 'react'
import { insertDoc } from '../api/client'
import type { SalaryDetailRow } from '../types'
import {
  FormPageHeader,
  FormSection,
  EditField,
  LinkField,
  btnPrimary,
  colors,
  lbl,
  inp,
} from '../components/common'
import { SalaryDetailTable } from '../components/SalaryDetailTable'
import { showError, showSuccess } from '../components/Toast'

const IS_ACTIVE = ['Yes', 'No']
const FREQUENCIES = ['Monthly', 'Fortnightly', 'Bimonthly', 'Weekly', 'Daily']

export function SalaryStructureFormPage({ onBack }: { onBack: () => void }) {
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [form, setForm] = useState({
    company: '',
    letter_head: '',
    is_active: 'Yes',
    payroll_frequency: 'Monthly',
    max_benefits: '',
    currency: '',
    mode_of_payment: '',
    payment_account: '',
  })
  const [earnings, setEarnings] = useState<SalaryDetailRow[]>([])
  const [deductions, setDeductions] = useState<SalaryDetailRow[]>([])

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }))

  async function create() {
    setCreating(true)
    try {
      const payload = {
        company: form.company,
        letter_head: form.letter_head || undefined,
        is_active: form.is_active,
        payroll_frequency: form.payroll_frequency,
        max_benefits: form.max_benefits ? Number(form.max_benefits) : 0,
        currency: form.currency,
        mode_of_payment: form.mode_of_payment || undefined,
        payment_account: form.payment_account || undefined,
        earnings: earnings
          .filter((r) => r.salary_component)
          .map((r) => ({
            salary_component: r.salary_component,
            amount_based_on_formula: r.amount_based_on_formula ? 1 : 0,
            formula: r.amount_based_on_formula ? r.formula || undefined : undefined,
            amount: r.amount_based_on_formula ? undefined : Number(r.amount || 0),
          })),
        deductions: deductions
          .filter((r) => r.salary_component)
          .map((r) => ({
            salary_component: r.salary_component,
            amount_based_on_formula: r.amount_based_on_formula ? 1 : 0,
            formula: r.amount_based_on_formula ? r.formula || undefined : undefined,
            amount: r.amount_based_on_formula ? undefined : Number(r.amount || 0),
          })),
      }
      const created = await insertDoc<{ name: string }>('Salary Structure', name ? { name, ...payload } : payload)
      showSuccess('Salary structure created as draft — submit it from the detail page once earnings/deductions look right.')
      onBack()
      void created
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to create salary structure')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div>
      <FormPageHeader backLabel="← Back to Salary Structures" onBack={onBack} />

      <FormSection title="Basic Details">
        <div>
          <label style={{ ...lbl, color: colors.text, marginBottom: 6 }}>
            Structure Name <span style={{ color: colors.danger }}>*</span>
          </label>
          <div style={{ background: colors.fieldBg, border: `1px solid ${colors.border}`, borderRadius: 8 }}>
            <input
              style={{ ...inp, border: 'none', background: 'transparent', padding: '8px 10px' }}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Standard Structure"
            />
          </div>
        </div>
        <LinkField label="Company" value={form.company} doctype="Company" reqd onChange={set('company')} />
        <LinkField label="Currency" value={form.currency} doctype="Currency" reqd onChange={set('currency')} />
        <EditField label="Is Active" value={form.is_active} options={IS_ACTIVE} reqd onChange={set('is_active')} />
        <EditField label="Payroll Frequency" value={form.payroll_frequency} options={FREQUENCIES} onChange={set('payroll_frequency')} />
        <EditField
          label="Max Benefits (Amount)"
          type="number"
          value={form.max_benefits}
          hint="Required (> 0) if any component is a Flexible Benefit, e.g. Travel/Medical Benefit — it caps the total benefits an employee can claim."
          onChange={set('max_benefits')}
        />
        <LinkField label="Letter Head" value={form.letter_head} doctype="Letter Head" onChange={set('letter_head')} />
      </FormSection>

      <FormSection title="Payment" collapsed>
        <LinkField label="Mode of Payment" value={form.mode_of_payment} doctype="Mode of Payment" onChange={set('mode_of_payment')} />
        <LinkField label="Payment Account" value={form.payment_account} doctype="Account" filters={form.company ? { company: form.company } : undefined} onChange={set('payment_account')} />
      </FormSection>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <SalaryDetailTable title="Earnings" rows={earnings} onChange={setEarnings} />
        <SalaryDetailTable title="Deductions" rows={deductions} onChange={setDeductions} />
      </div>

      <div
        style={{
          background: colors.accentSoft,
          color: colors.accent,
          borderRadius: 9,
          padding: '11px 15px',
          fontSize: 12.5,
          lineHeight: 1.5,
          margin: '16px 0',
        }}
      >
        A Salary Structure only affects payroll once it's <strong>submitted</strong> and an employee
        is linked to it via a <strong>Salary Structure Assignment</strong>. This creates it as a
        draft first — review the earnings/deductions and submit from the detail page.
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button style={{ ...btnPrimary }} disabled={creating} onClick={create}>
          {creating ? 'Creating…' : 'Create Salary Structure'}
        </button>
      </div>
    </div>
  )
}
