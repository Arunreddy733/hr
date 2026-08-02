import { useEffect, useState } from 'react'
import { getDoc, insertDoc, updateDoc, deleteDoc } from '../api/client'
import { ComponentAccountsTable } from '../components/ComponentAccountsTable'
import type { SalaryComponentAccountRow } from '../types'
import type { SalaryComponent } from '../types'
import {
  FormPageHeader,
  FormSection,
  Field,
  EditField,
  CheckField,
  CheckDisplay,
  TextAreaField,
  Loading,
  btnPrimary,
  btnDanger,
  colors,
  lbl,
  inp,
} from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { showError, showSuccess } from '../components/Toast'

const TYPES = ['Earning', 'Deduction']

const emptyForm = {
  salary_component: '',
  salary_component_abbr: '',
  type: 'Earning',
  is_tax_applicable: 1,
  depends_on_payment_days: 0,
  do_not_include_in_total: 0,
  statistical_component: 0,
  is_flexible_benefit: 0,
  variable_based_on_taxable_salary: 0,
  amount_based_on_formula: 0,
  formula: '',
  amount: '',
  round_to_the_nearest_integer: 0,
  exempted_from_income_tax: 0,
  is_income_tax_component: 0,
  remove_if_zero_valued: 0,
  disabled: 0,
  description: '',
}

export function SalaryComponentFormPage({
  name,
  onBack,
  isHRAdmin,
}: {
  name?: string
  onBack: () => void
  isHRAdmin: boolean
}) {
  const isNew = !name
  const [loading, setLoading] = useState(!isNew)
  const [doc, setDoc] = useState<SalaryComponent | null>(null)
  const [editing, setEditing] = useState(isNew)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [accounts, setAccounts] = useState<SalaryComponentAccountRow[]>([])

  function load() {
    if (isNew) return
    setLoading(true)
    return getDoc<SalaryComponent>('Salary Component', name!)
      .then((d) => {
        setDoc(d)
        setForm({
          salary_component: d.name,
          salary_component_abbr: d.salary_component_abbr || '',
          type: d.type || 'Earning',
          is_tax_applicable: Number(d.is_tax_applicable ?? 1),
          depends_on_payment_days: Number(d.depends_on_payment_days || 0),
          do_not_include_in_total: Number(d.do_not_include_in_total || 0),
          statistical_component: Number(d.statistical_component || 0),
          is_flexible_benefit: Number(d.is_flexible_benefit || 0),
          variable_based_on_taxable_salary: Number(d.variable_based_on_taxable_salary || 0),
          amount_based_on_formula: Number(d.amount_based_on_formula || 0),
          formula: d.formula || '',
          amount: String(d.amount ?? ''),
          round_to_the_nearest_integer: Number(d.round_to_the_nearest_integer || 0),
          exempted_from_income_tax: Number(d.exempted_from_income_tax || 0),
          is_income_tax_component: Number(d.is_income_tax_component || 0),
          remove_if_zero_valued: Number(d.remove_if_zero_valued || 0),
          disabled: Number(d.disabled || 0),
          description: d.description || '',
        })
        setAccounts((d.accounts || []).map((r) => ({ company: r.company, account: r.account })))
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load salary component'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name])

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }))
  const setCheck = (k: keyof typeof form) => (v: number) => setForm((f) => ({ ...f, [k]: v }))

  async function save() {
    setSaving(true)
    try {
      const payload: Record<string, any> = {
        salary_component_abbr: form.salary_component_abbr,
        type: form.type,
        is_tax_applicable: form.is_tax_applicable,
        depends_on_payment_days: form.depends_on_payment_days,
        do_not_include_in_total: form.do_not_include_in_total,
        statistical_component: form.statistical_component,
        is_flexible_benefit: form.is_flexible_benefit,
        variable_based_on_taxable_salary: form.variable_based_on_taxable_salary,
        amount_based_on_formula: form.amount_based_on_formula,
        formula: form.amount_based_on_formula ? form.formula || undefined : undefined,
        amount: form.amount_based_on_formula ? undefined : Number(form.amount || 0),
        round_to_the_nearest_integer: form.round_to_the_nearest_integer,
        exempted_from_income_tax: form.exempted_from_income_tax,
        is_income_tax_component: form.is_income_tax_component,
        remove_if_zero_valued: form.remove_if_zero_valued,
        disabled: form.disabled,
        description: form.description || undefined,
        accounts: accounts
          .filter((r) => r.company && r.account)
          .map((r) => ({ company: r.company, account: r.account })),
      }
      if (isNew) {
        await insertDoc('Salary Component', { salary_component: form.salary_component, ...payload })
        showSuccess('Salary component created')
        onBack()
      } else {
        await updateDoc('Salary Component', name!, payload)
        showSuccess('Salary component updated')
        await load()
        setEditing(false)
      }
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to save salary component')
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    try {
      await deleteDoc('Salary Component', name!)
      showSuccess('Salary component deleted')
      onBack()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to delete salary component')
    }
  }

  if (loading) return <Loading />

  const viewMode = !isNew && !editing

  const header = (
    <FormPageHeader
      backLabel="← Back to Salary Components"
      onBack={onBack}
      canEdit={isHRAdmin && !isNew}
      editing={editing && !isNew}
      onEdit={() => setEditing(true)}
      onCancelEdit={() => {
        setEditing(false)
        load()
      }}
      onSave={save}
      saving={saving}
    />
  )

  const main = (
    <>
      <FormSection title="Basic Details">
        {isNew ? (
          <div>
            <label style={{ ...lbl, color: colors.text, marginBottom: 6 }}>
              Component Name <span style={{ color: colors.danger }}>*</span>
            </label>
            <div style={{ background: colors.fieldBg, border: `1px solid ${colors.border}`, borderRadius: 8 }}>
              <input
                style={{ ...inp, border: 'none', background: 'transparent', padding: '8px 10px' }}
                value={form.salary_component}
                onChange={(e) => set('salary_component')(e.target.value)}
              />
            </div>
          </div>
        ) : (
          <Field label="Component Name" value={doc?.name} />
        )}
        {viewMode ? (
          <Field label="Abbreviation" value={form.salary_component_abbr} />
        ) : (
          <EditField label="Abbreviation" value={form.salary_component_abbr} reqd onChange={set('salary_component_abbr')} />
        )}
        {viewMode ? (
          <Field label="Type" value={form.type} />
        ) : (
          <EditField label="Type" value={form.type} options={TYPES} reqd onChange={set('type')} />
        )}
        {viewMode ? <CheckDisplay label="Disabled" value={form.disabled} /> : <CheckField label="Disabled" value={form.disabled} onChange={setCheck('disabled')} />}
      </FormSection>

      <FormSection title="Amount">
        {viewMode ? (
          <CheckDisplay label="Amount Based on Formula" value={form.amount_based_on_formula} />
        ) : (
          <CheckField label="Amount Based on Formula" value={form.amount_based_on_formula} onChange={setCheck('amount_based_on_formula')} />
        )}
        {Number(form.amount_based_on_formula) ? (
          viewMode ? (
            <Field label="Formula" value={form.formula} />
          ) : (
            <EditField label="Formula" value={form.formula} onChange={set('formula')} hint="e.g. base * 0.4" />
          )
        ) : viewMode ? (
          <Field label="Amount" value={form.amount} />
        ) : (
          <EditField label="Amount" type="number" value={form.amount} onChange={set('amount')} />
        )}
        {viewMode ? (
          <CheckDisplay label="Round to Nearest Integer" value={form.round_to_the_nearest_integer} />
        ) : (
          <CheckField label="Round to Nearest Integer" value={form.round_to_the_nearest_integer} onChange={setCheck('round_to_the_nearest_integer')} />
        )}
      </FormSection>

      <FormSection title="Tax & Behaviour" collapsed>
        {viewMode ? (
          <CheckDisplay label="Is Tax Applicable" value={form.is_tax_applicable} />
        ) : (
          <CheckField label="Is Tax Applicable" value={form.is_tax_applicable} onChange={setCheck('is_tax_applicable')} />
        )}
        {viewMode ? (
          <CheckDisplay label="Exempted from Income Tax" value={form.exempted_from_income_tax} />
        ) : (
          <CheckField label="Exempted from Income Tax" value={form.exempted_from_income_tax} onChange={setCheck('exempted_from_income_tax')} />
        )}
        {viewMode ? (
          <CheckDisplay label="Is Income Tax Component" value={form.is_income_tax_component} />
        ) : (
          <CheckField label="Is Income Tax Component" value={form.is_income_tax_component} onChange={setCheck('is_income_tax_component')} />
        )}
        {viewMode ? (
          <CheckDisplay label="Variable Based on Taxable Salary" value={form.variable_based_on_taxable_salary} />
        ) : (
          <CheckField label="Variable Based on Taxable Salary" value={form.variable_based_on_taxable_salary} onChange={setCheck('variable_based_on_taxable_salary')} />
        )}
        {viewMode ? (
          <CheckDisplay label="Depends on Payment Days" value={form.depends_on_payment_days} />
        ) : (
          <CheckField label="Depends on Payment Days" value={form.depends_on_payment_days} onChange={setCheck('depends_on_payment_days')} />
        )}
        {viewMode ? (
          <CheckDisplay label="Do Not Include in Total" value={form.do_not_include_in_total} />
        ) : (
          <CheckField label="Do Not Include in Total" value={form.do_not_include_in_total} onChange={setCheck('do_not_include_in_total')} />
        )}
        {viewMode ? (
          <CheckDisplay label="Statistical Component" value={form.statistical_component} />
        ) : (
          <CheckField label="Statistical Component" value={form.statistical_component} onChange={setCheck('statistical_component')} />
        )}
        {viewMode ? (
          <CheckDisplay label="Is Flexible Benefit" value={form.is_flexible_benefit} />
        ) : (
          <CheckField label="Is Flexible Benefit" value={form.is_flexible_benefit} onChange={setCheck('is_flexible_benefit')} />
        )}
        {viewMode ? (
          <CheckDisplay label="Remove if Zero Valued" value={form.remove_if_zero_valued} />
        ) : (
          <CheckField label="Remove if Zero Valued" value={form.remove_if_zero_valued} onChange={setCheck('remove_if_zero_valued')} />
        )}
      </FormSection>

      {viewMode ? (
        <Field label="Description" value={form.description} />
      ) : (
        <TextAreaField label="Description" value={form.description} onChange={set('description')} />
      )}

      <div style={{ marginTop: 18 }}>
        <ComponentAccountsTable rows={accounts} onChange={setAccounts} disabled={viewMode} />
      </div>

      {isNew && (
        <div>
          <button
            style={{ ...btnPrimary }}
            disabled={saving}
            onClick={save}
          >
            {saving ? 'Creating…' : 'Create Salary Component'}
          </button>
        </div>
      )}

      {!isNew && isHRAdmin && !editing && (
        <div>
          <button style={{ ...btnDanger }} onClick={remove}>
            Delete Salary Component
          </button>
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

  return <DetailPageLayout header={header} main={main} doctype="Salary Component" docname={doc?.name} />
}
