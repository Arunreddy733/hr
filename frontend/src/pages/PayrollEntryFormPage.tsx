import { useEffect, useState } from 'react'
import { getList, insertDoc } from '../api/client'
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
import { showError, showSuccess } from '../components/Toast'

const FREQUENCIES = ['Monthly', 'Fortnightly', 'Bimonthly', 'Weekly', 'Daily']

interface CompanyRow {
  name: string
  default_currency?: string | null
  default_payroll_payable_account?: string | null
}

export function PayrollEntryFormPage({ onBack, onSelect }: { onBack: () => void; onSelect: (name: string) => void }) {
  const t = useT()
  const [creating, setCreating] = useState(false)
  const [companies, setCompanies] = useState<CompanyRow[]>([])
  const [form, setForm] = useState({
    posting_date: todayStr(),
    payroll_frequency: 'Monthly',
    company: '',
    branch: '',
    department: '',
    designation: '',
    start_date: todayStr(),
    end_date: todayStr(),
    cost_center: '',
    project: '',
    payment_account: '',
    currency: '',
    exchange_rate: '1',
    payroll_payable_account: '',
  })

  useEffect(() => {
    getList<CompanyRow>('Company', { fields: ['name', 'default_currency', 'default_payroll_payable_account'] })
      .then(setCompanies)
      .catch(() => {})
  }, [])

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }))

  useEffect(() => {
    if (!form.company) return
    const c = companies.find((co) => co.name === form.company)
    if (!c) return
    setForm((f) => ({
      ...f,
      currency: f.currency || c.default_currency || '',
      payroll_payable_account: f.payroll_payable_account || c.default_payroll_payable_account || '',
    }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.company, companies.length])

  async function create() {
    setCreating(true)
    try {
      const created = await insertDoc<{ name: string }>('Payroll Entry', {
        posting_date: form.posting_date,
        payroll_frequency: form.payroll_frequency,
        company: form.company,
        branch: form.branch || undefined,
        department: form.department || undefined,
        designation: form.designation || undefined,
        start_date: form.start_date,
        end_date: form.end_date,
        cost_center: form.cost_center,
        project: form.project || undefined,
        payment_account: form.payment_account || undefined,
        currency: form.currency,
        exchange_rate: Number(form.exchange_rate || 1),
        payroll_payable_account: form.payroll_payable_account,
      })
      showSuccess('Payroll entry created as draft — use Fill Employee Details next.')
      onSelect(created.name)
      onBack()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to create payroll entry')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div>
      <FormPageHeader backLabel={`← Back to ${t.nav.payrollEntries}`} onBack={onBack} />

      <FormSection title="Overview">
        <LinkField label={t.fields.company} value={form.company} doctype="Company" reqd onChange={set('company')} />
        <EditField label="Posting Date" type="date" value={form.posting_date} reqd onChange={set('posting_date')} />
        <EditField label={t.fields.payrollFrequency} value={form.payroll_frequency} options={FREQUENCIES} onChange={set('payroll_frequency')} />
        <EditField label="Start Date" type="date" value={form.start_date} reqd onChange={set('start_date')} />
        <EditField label="End Date" type="date" value={form.end_date} reqd onChange={set('end_date')} />
      </FormSection>

      <FormSection title="Filter Employees (optional)" collapsed>
        <LinkField label={t.fields.department} value={form.department} doctype="Department" filters={form.company ? { company: form.company } : undefined} onChange={set('department')} />
        <LinkField label={t.fields.designation} value={form.designation} doctype="Designation" onChange={set('designation')} />
        <LinkField label="Branch" value={form.branch} doctype="Branch" onChange={set('branch')} />
      </FormSection>

      <FormSection title="Accounting & Payment">
        <LinkField label="Cost Center" value={form.cost_center} doctype="Cost Center" filters={form.company ? { company: form.company } : undefined} reqd onChange={set('cost_center')} />
        <LinkField label={t.fields.currency} value={form.currency} doctype="Currency" reqd onChange={set('currency')} />
        <EditField label="Exchange Rate" type="number" step="0.000001" value={form.exchange_rate} reqd onChange={set('exchange_rate')} />
        <LinkField
          label="Payroll Payable Account"
          value={form.payroll_payable_account}
          doctype="Account"
          filters={form.company ? { company: form.company } : undefined}
          reqd
          onChange={set('payroll_payable_account')}
        />
        <LinkField label="Payment Account" value={form.payment_account} doctype="Account" filters={form.company ? { company: form.company } : undefined} onChange={set('payment_account')} />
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
        <strong>Important:</strong> "Fill Employee Details" only picks up employees whose
        Salary Structure Assignment has this exact Company, Currency and Payroll Payable
        Account for the selected date range — a mismatch (most often the Payroll Payable
        Account) silently returns zero employees instead of an error.
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button style={{ ...btnPrimary }} disabled={creating} onClick={create}>
          {creating ? t.common.creating : 'Create Payroll Entry'}
        </button>
      </div>
    </div>
  )
}
