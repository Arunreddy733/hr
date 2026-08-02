import { useEffect, useState } from 'react'
import { getDoc, getList, insertDoc, updateDoc, submitDoc, cancelDoc } from '../api/client'
import { getLinkOptions, type LinkOption } from '../api/hr'
import type { EmployeeBenefitApplication, EmployeeBenefitDetailRow } from '../types'
import {
  FormPageHeader,
  FormSection,
  Field,
  EditField,
  LinkField,
  Loading,
  StatusBadge,
  btnPrimary,
  btnSecondary,
  colors,
  tableWrap,
  table,
  th,
  td,
} from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { useT } from '../i18n'
import { todayStr } from '../utils/date'
import { showError, showSuccess } from '../components/Toast'

const DOCSTATUS = ['Draft', 'Submitted', 'Cancelled']

/** Editor for the `employee_benefits` child table (doctype `Employee Benefit Application
 * Detail`) — one flexible-benefit earning component + amount per row, same minimal-table
 * approach as Income Tax Slab's slabs editor. */
function BenefitsTable({
  rows,
  components,
  onChange,
  disabled,
}: {
  rows: EmployeeBenefitDetailRow[]
  components: LinkOption[]
  onChange: (rows: EmployeeBenefitDetailRow[]) => void
  disabled?: boolean
}) {
  const cellInp: React.CSSProperties = {
    width: '100%',
    padding: '6px 8px',
    borderRadius: 6,
    border: `1px solid ${colors.border}`,
    fontSize: 13,
    color: colors.text,
    background: colors.surface,
    boxSizing: 'border-box',
  }
  function update(i: number, patch: Partial<EmployeeBenefitDetailRow>) {
    onChange(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)))
  }
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <div style={{ fontWeight: 700, fontSize: 13.5, color: colors.text }}>
          Employee Benefits <span style={{ color: colors.danger }}>*</span>
        </div>
        {!disabled && (
          <button
            type="button"
            style={{ ...btnSecondary, padding: '5px 12px', fontSize: 12.5 }}
            onClick={() => onChange([...rows, { earning_component: '', amount: '' }])}
          >
            + Add Row
          </button>
        )}
      </div>
      {rows.length === 0 ? (
        <div style={{ color: colors.textMuted, fontSize: 13, padding: '8px 0 4px' }}>
          No benefits added — at least one row (a flexible-benefit Salary Component + amount) is required.
        </div>
      ) : (
        <div style={{ ...tableWrap }}>
          <table style={{ ...table }}>
            <thead>
              <tr>
                <th style={{ ...th }}>Earning Component</th>
                <th style={{ ...th }}>Max Benefit Amount</th>
                <th style={{ ...th }}>Amount</th>
                {!disabled && <th style={{ ...th }} />}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td style={{ ...td, minWidth: 220 }}>
                    {disabled ? (
                      r.earning_component
                    ) : (
                      <select
                        style={cellInp}
                        value={r.earning_component}
                        onChange={(e) => update(i, { earning_component: e.target.value })}
                      >
                        <option value="">Select Earning Component</option>
                        {components.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td style={{ ...td }}>{r.max_benefit_amount ?? ''}</td>
                  <td style={{ ...td }}>
                    {disabled ? (
                      r.amount
                    ) : (
                      <input
                        style={cellInp}
                        type="number"
                        value={r.amount ?? ''}
                        onChange={(e) => update(i, { amount: e.target.value })}
                      />
                    )}
                  </td>
                  {!disabled && (
                    <td style={{ ...td, textAlign: 'center' }}>
                      <button
                        type="button"
                        onClick={() => onChange(rows.filter((_, idx) => idx !== i))}
                        style={{ border: 'none', background: colors.dangerSoft, color: colors.danger, borderRadius: 6, width: 26, height: 26, cursor: 'pointer', fontWeight: 700 }}
                      >
                        ×
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export function EmployeeBenefitApplicationFormPage({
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
  const [doc, setDoc] = useState<EmployeeBenefitApplication | null>(null)
  const [editing, setEditing] = useState(isNew)
  const [saving, setSaving] = useState(false)
  const [acting, setActing] = useState(false)
  const [flexComponents, setFlexComponents] = useState<LinkOption[]>([])
  const [form, setForm] = useState({
    employee: '',
    date: todayStr(),
    payroll_period: '',
    company: '',
    currency: '',
  })
  const [benefits, setBenefits] = useState<EmployeeBenefitDetailRow[]>([])

  function seed(d: EmployeeBenefitApplication) {
    setForm({
      employee: d.employee || '',
      date: d.date || todayStr(),
      payroll_period: d.payroll_period || '',
      company: d.company || '',
      currency: d.currency || '',
    })
    setBenefits(d.employee_benefits || [])
  }

  function reload() {
    return getDoc<EmployeeBenefitApplication>('Employee Benefit Application', name!).then((d) => {
      setDoc(d)
      seed(d)
      return d
    })
  }

  useEffect(() => {
    if (isNew) return
    setLoading(true)
    reload()
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load benefit application'))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name])

  // Only flexible-benefit components are valid rows here — a plain earning component makes
  // HRMS reject the application.
  useEffect(() => {
    getLinkOptions('Salary Component', { is_flexible_benefit: 1 }).then(setFlexComponents).catch(() => {})
  }, [])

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
      date: form.date,
      payroll_period: form.payroll_period,
      company: form.company,
      currency: form.currency,
      employee_benefits: benefits
        .filter((b) => b.earning_component)
        .map((b) => ({ earning_component: b.earning_component, amount: Number(b.amount || 0) })),
    }
  }

  async function save() {
    const missing = [
      !form.employee && 'Employee',
      !form.payroll_period && 'Payroll Period',
      benefits.filter((b) => b.earning_component).length === 0 && 'Employee Benefits',
    ].filter(Boolean)
    if (missing.length) {
      showError(`Please fill all mandatory fields: ${missing.join(', ')}`)
      return
    }
    setSaving(true)
    try {
      if (isNew) {
        await insertDoc('Employee Benefit Application', payload())
        showSuccess('Benefit application created as Draft — open it to submit')
        onBack()
      } else {
        await updateDoc('Employee Benefit Application', name!, payload())
        showSuccess('Benefit application updated')
        await reload()
        setEditing(false)
      }
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to save benefit application')
    } finally {
      setSaving(false)
    }
  }

  async function act(fn: () => Promise<any>, label: string) {
    setActing(true)
    try {
      await fn()
      showSuccess(`Benefit application ${label}`)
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
  const canEditFields = isNew || (editing && docstatus === 0)

  const header = (
    <FormPageHeader
      backLabel={`← Back to ${t.nav.benefitApplications}`}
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
              {doc.name} · {doc.payroll_period}
            </div>
          </div>
          <StatusBadge status={DOCSTATUS[docstatus]} />
        </div>
      )}

      <div>
        <FormSection
          title="Application"
          hint={isNew ? "Needs a Salary Structure with Max Benefits and flexible-benefit components" : undefined}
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
          {canEditFields ? (
            <EditField label={t.fields.date} type="date" value={form.date} reqd onChange={set('date')} />
          ) : (
            <Field label={t.fields.date} value={form.date} />
          )}
          {canEditFields ? (
            <LinkField
              label={t.fields.payrollPeriod}
              value={form.payroll_period}
              doctype="Payroll Period"
              reqd
              onChange={set('payroll_period')}
            />
          ) : (
            <Field label={t.fields.payrollPeriod} value={form.payroll_period} />
          )}
          <Field label={t.fields.company} value={form.company} />
          <Field label={t.fields.currency} value={form.currency} />
        </FormSection>

        {doc && (
          <FormSection title="Totals" hint="Computed by HRMS from the salary structure">
            <Field label="Max Benefits" value={doc.max_benefits ?? 0} />
            <Field label="Remaining Benefit" value={doc.remaining_benefit ?? 0} />
            <Field label="Total Amount" value={doc.total_amount ?? 0} />
            <Field label="Pro-rata Dispensed Amount" value={doc.pro_rata_dispensed_amount ?? 0} />
            <Field label={t.fields.department} value={doc.department} />
            <Field label={t.fields.amendedFrom} value={doc.amended_from} />
          </FormSection>
        )}

        <BenefitsTable
          rows={canEditFields ? benefits : doc?.employee_benefits || []}
          components={flexComponents}
          onChange={setBenefits}
          disabled={!canEditFields}
        />
      </div>

      {isNew && (
        <button style={{ ...btnPrimary }} disabled={saving} onClick={save}>
          {saving ? t.common.creating : 'Create Benefit Application'}
        </button>
      )}

      {!isNew && isHRAdmin && !editing && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {docstatus === 0 && (
            <button
              style={{ ...btnPrimary }}
              disabled={acting}
              onClick={() => act(() => submitDoc('Employee Benefit Application', name!), 'submitted')}
            >
              {t.common.submit}
            </button>
          )}
          {docstatus === 1 && (
            <button
              style={{ ...btnSecondary }}
              disabled={acting}
              onClick={() => act(() => cancelDoc('Employee Benefit Application', name!), 'cancelled')}
            >
              Cancel Application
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

  return <DetailPageLayout header={header} main={main} doctype="Employee Benefit Application" docname={doc?.name} />
}
