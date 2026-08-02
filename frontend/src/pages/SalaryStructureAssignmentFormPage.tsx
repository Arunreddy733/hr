import { useEffect, useState } from 'react'
import { getList, insertDoc, submitDoc } from '../api/client'
import {
  FormPageHeader,
  FormSection,
  EditField,
  LinkField,
  btnPrimary,
  colors,
} from '../components/common'
import { useT } from '../i18n'
import { todayStr } from '../utils/date'
import { showError } from '../components/Toast'
import { takeFormPrefill } from '../utils/prefill'

interface CompanyRow {
  name: string
  default_currency?: string | null
  default_payroll_payable_account?: string | null
}

export function SalaryStructureAssignmentFormPage({ onBack }: { onBack: () => void }) {
  const t = useT()
  const [creating, setCreating] = useState(false)
  const [employees, setEmployees] = useState<{ name: string; company: string; department?: string | null; designation?: string | null }[]>([])
  const [companies, setCompanies] = useState<CompanyRow[]>([])
  // Seeded once from the Connections-panel "+" handoff (read + cleared on mount).
  const [form, setForm] = useState(() => {
    const prefill = takeFormPrefill()
    return {
      employee: '',
      salary_structure: prefill.salary_structure || '',
      from_date: todayStr(),
      company: '',
      base: '',
      variable: '',
      income_tax_slab: prefill.income_tax_slab || '',
      currency: '',
      payroll_payable_account: '',
    }
  })

  useEffect(() => {
    getList<{ name: string; company: string; department?: string | null; designation?: string | null }>('Employee', {
      fields: ['name', 'company', 'department', 'designation'],
      filters: { status: 'Active' },
    })
      .then(setEmployees)
      .catch(() => {})
    getList<CompanyRow>('Company', { fields: ['name', 'default_currency', 'default_payroll_payable_account'] })
      .then(setCompanies)
      .catch(() => {})
  }, [])

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }))
  const emp = employees.find((e) => e.name === form.employee)
  const companyDefaults = companies.find((c) => c.name === (form.company || emp?.company))

  // When the employee changes, default company/currency/payroll payable account from the
  // employee's company — the SPA form has no fetch_from, so this reproduces what Desk does
  // automatically when you pick an Employee on this form.
  useEffect(() => {
    if (!emp) return
    setForm((f) => {
      const c = companies.find((co) => co.name === emp.company)
      return {
        ...f,
        company: emp.company,
        currency: f.currency || c?.default_currency || '',
        payroll_payable_account: f.payroll_payable_account || c?.default_payroll_payable_account || '',
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.employee, companies.length])

  async function handleCreate() {
    setCreating(true)
    try {
      const created = await insertDoc<{ name: string }>('Salary Structure Assignment', {
        employee: form.employee,
        salary_structure: form.salary_structure,
        from_date: form.from_date,
        company: form.company,
        base: form.base ? Number(form.base) : undefined,
        variable: form.variable ? Number(form.variable) : undefined,
        income_tax_slab: form.income_tax_slab || undefined,
        currency: form.currency,
        payroll_payable_account: form.payroll_payable_account || undefined,
      })
      // A draft Salary Structure Assignment is inert: Payroll Entry.fill_employee_details()
      // (and every other payroll computation) only ever considers a SUBMITTED assignment —
      // same trap as Shift Assignment, so submitting is part of creation, not a follow-up step.
      await submitDoc('Salary Structure Assignment', created.name)
      onBack()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to create salary structure assignment')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div>
      <FormPageHeader backLabel={`← Back to Salary Structure Assignments`} onBack={onBack} />

      <FormSection title="Employee Details">
        <LinkField label={t.fields.employee} value={form.employee} doctype="Employee" filters={{ status: 'Active' }} reqd onChange={set('employee')} />
        <LinkField
          label="Salary Structure"
          value={form.salary_structure}
          doctype="Salary Structure"
          filters={{ docstatus: 1, is_active: 'Yes' }}
          reqd
          onChange={set('salary_structure')}
        />
        <EditField label="From Date" type="date" value={form.from_date} reqd onChange={set('from_date')} />
        <LinkField label={t.fields.company} value={form.company} doctype="Company" reqd onChange={set('company')} />
      </FormSection>

      <FormSection title="Base, Variable & Tax">
        <EditField label="Base" type="number" value={form.base} onChange={set('base')} />
        <EditField label="Variable" type="number" value={form.variable} onChange={set('variable')} />
        <LinkField label="Income Tax Slab" value={form.income_tax_slab} doctype="Income Tax Slab" filters={{ docstatus: 1 }} onChange={set('income_tax_slab')} />
        <LinkField label={t.fields.currency} value={form.currency} doctype="Currency" reqd onChange={set('currency')} />
      </FormSection>

      <FormSection title="Payroll Account">
        <LinkField
          label="Payroll Payable Account"
          value={form.payroll_payable_account}
          doctype="Account"
          filters={form.company ? { company: form.company } : undefined}
          onChange={set('payroll_payable_account')}
        />
      </FormSection>

      <div
        style={{
          background: colors.warningSoft,
          color: colors.warning,
          borderRadius: 9,
          padding: '11px 15px',
          fontSize: 12.5,
          lineHeight: 1.5,
          marginBottom: 16,
        }}
      >
        <strong>Important:</strong> this Payroll Payable Account must match the one used on the
        Payroll Entry run for this employee's period — a mismatch makes{' '}
        <em>Fill Employee Details</em> silently return zero employees, with no error shown. It
        defaults to the employee's company default ({companyDefaults?.default_payroll_payable_account || '— none set —'}
        ) — change it only if your Payroll Entries use a different account.
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button style={{ ...btnPrimary }} disabled={creating} onClick={handleCreate}>
          {creating ? t.common.creating : 'Create & Submit'}
        </button>
      </div>
    </div>
  )
}
