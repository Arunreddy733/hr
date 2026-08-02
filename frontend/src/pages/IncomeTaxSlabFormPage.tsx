import { useEffect, useState } from 'react'
import { getDoc, insertDoc, updateDoc, submitDoc, cancelDoc } from '../api/client'
import type { IncomeTaxSlab, Page, TaxableSalarySlabRow } from '../types'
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
  colors,
  btnPrimary,
  btnSecondary,
  tableWrap,
  table,
  th,
  td,
} from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { ConnectionsPanel } from '../components/ConnectionsPanel'
import { showError, showSuccess } from '../components/Toast'

const DOCSTATUS = ['Draft', 'Submitted', 'Cancelled']

/** Minimal editor for Income Tax Slab's `slabs` child table (doctype `Taxable Salary Slab`) —
 * from/to amount + percent, small enough not to warrant a shared generic table component. */
function SlabsTable({
  rows,
  onChange,
  disabled,
}: {
  rows: TaxableSalarySlabRow[]
  onChange: (rows: TaxableSalarySlabRow[]) => void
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
  function update(i: number, patch: Partial<TaxableSalarySlabRow>) {
    onChange(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)))
  }
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <div style={{ fontWeight: 700, fontSize: 13.5, color: colors.text }}>
          Taxable Salary Slabs <span style={{ color: colors.danger }}>*</span>
        </div>
        {!disabled && (
          <button
            type="button"
            style={{ ...btnSecondary, padding: '5px 12px', fontSize: 12.5 }}
            onClick={() => onChange([...rows, { from_amount: '', to_amount: '', percent_deduction: '' }])}
          >
            + Add Row
          </button>
        )}
      </div>
      {rows.length === 0 ? (
        <div style={{ color: colors.textMuted, fontSize: 13, padding: '8px 0 4px' }}>
          No slabs added — at least one slab row is required.
        </div>
      ) : (
        <div style={{ ...tableWrap }}>
          <table style={{ ...table }}>
            <thead>
              <tr>
                <th style={{ ...th }}>From Amount</th>
                <th style={{ ...th }}>To Amount</th>
                <th style={{ ...th }}>Percent Deduction</th>
                {!disabled && <th style={{ ...th }} />}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td style={{ ...td }}>
                    <input
                      style={cellInp}
                      type="number"
                      value={r.from_amount ?? ''}
                      disabled={disabled}
                      onChange={(e) => update(i, { from_amount: e.target.value })}
                    />
                  </td>
                  <td style={{ ...td }}>
                    <input
                      style={cellInp}
                      type="number"
                      placeholder="blank = no upper limit"
                      value={r.to_amount ?? ''}
                      disabled={disabled}
                      onChange={(e) => update(i, { to_amount: e.target.value })}
                    />
                  </td>
                  <td style={{ ...td }}>
                    <input
                      style={cellInp}
                      type="number"
                      value={r.percent_deduction ?? ''}
                      disabled={disabled}
                      onChange={(e) => update(i, { percent_deduction: e.target.value })}
                    />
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

export function IncomeTaxSlabFormPage({
  name,
  onBack,
  isHRAdmin,
  onNavigate,
  onResetSelection,
}: {
  name?: string
  onBack: () => void
  isHRAdmin: boolean
  /** Optional: lets the Connections panel jump to related list/create pages. */
  onNavigate?: (p: Page) => void
  onResetSelection?: (doctype: string) => void
}) {
  const isNew = !name
  const [loading, setLoading] = useState(!isNew)
  const [doc, setDoc] = useState<IncomeTaxSlab | null>(null)
  const [editing, setEditing] = useState(isNew)
  const [saving, setSaving] = useState(false)
  const [acting, setActing] = useState(false)
  // Income Tax Slab has `autoname: Prompt` — the document name is typed by the user, same
  // as Payroll Period. Without sending it, Frappe rejects the insert with "Please set the
  // document name" (this was the create-500 bug on this page).
  const [slabName, setSlabName] = useState('')
  const [form, setForm] = useState<Record<string, any>>({
    effective_from: '',
    company: '',
    currency: '',
    allow_tax_exemption: 0,
    standard_tax_exemption_amount: '',
    disabled: 0,
    tax_relief_limit: '',
  })
  const [slabs, setSlabs] = useState<TaxableSalarySlabRow[]>([])

  function load() {
    if (isNew) return
    setLoading(true)
    return getDoc<IncomeTaxSlab>('Income Tax Slab', name!)
      .then((d) => {
        setDoc(d)
        setForm({
          effective_from: d.effective_from,
          company: d.company || '',
          currency: d.currency,
          allow_tax_exemption: Number(d.allow_tax_exemption || 0),
          standard_tax_exemption_amount: String(d.standard_tax_exemption_amount ?? ''),
          disabled: Number(d.disabled || 0),
          tax_relief_limit: String(d.tax_relief_limit ?? ''),
        })
        setSlabs(d.slabs || [])
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load income tax slab'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name])

  const set = (k: string) => (v: string) => setForm((f: any) => ({ ...f, [k]: v }))
  const setCheck = (k: string) => (v: number) => setForm((f: any) => ({ ...f, [k]: v }))

  async function save() {
    setSaving(true)
    try {
      const payload = {
        effective_from: form.effective_from,
        company: form.company || undefined,
        currency: form.currency,
        allow_tax_exemption: form.allow_tax_exemption,
        standard_tax_exemption_amount: form.standard_tax_exemption_amount ? Number(form.standard_tax_exemption_amount) : undefined,
        disabled: form.disabled,
        tax_relief_limit: form.tax_relief_limit ? Number(form.tax_relief_limit) : undefined,
        slabs: slabs
          .filter((s) => s.from_amount !== '' && s.percent_deduction !== '')
          .map((s) => ({
            from_amount: Number(s.from_amount),
            to_amount: s.to_amount !== '' && s.to_amount != null ? Number(s.to_amount) : undefined,
            percent_deduction: Number(s.percent_deduction),
          })),
      }
      if (isNew) {
        if (!slabName.trim()) {
          showError('Please fill all mandatory fields: Name')
          setSaving(false)
          return
        }
        await insertDoc('Income Tax Slab', { name: slabName.trim(), ...payload })
        showSuccess('Income tax slab created')
        onBack()
      } else {
        await updateDoc('Income Tax Slab', name!, payload)
        showSuccess('Income tax slab updated')
        setEditing(false)
        await load()
      }
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to save income tax slab')
    } finally {
      setSaving(false)
    }
  }

  async function act(fn: () => Promise<any>, label: string) {
    setActing(true)
    try {
      await fn()
      showSuccess(`Income tax slab ${label}ed`)
      await load()
    } catch (e) {
      showError(e instanceof Error ? e.message : `Failed to ${label} income tax slab`)
    } finally {
      setActing(false)
    }
  }

  if (loading) return <Loading />

  const docstatus = Number(doc?.docstatus ?? 0)
  const isDraft = isNew || docstatus === 0
  const viewMode = !isNew && !editing

  const header = (
    <FormPageHeader
      backLabel="← Back to Income Tax Slabs"
      onBack={onBack}
      canEdit={isHRAdmin && !isNew && docstatus !== 2}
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

  const canEditFields = isNew || (editing && isDraft)

  const main = (
    <>
      {!isNew && doc && (
        <div style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
          <StatusBadge status={DOCSTATUS[docstatus]} />
        </div>
      )}

      <FormSection title="Basic Details">
        {isNew && <EditField label="Name" value={slabName} reqd hint="e.g. Standard Tax Slab 2026" onChange={setSlabName} />}
        {canEditFields ? (
          <EditField label="Effective From" type="date" value={form.effective_from} reqd onChange={set('effective_from')} />
        ) : (
          <Field label="Effective From" value={form.effective_from} />
        )}
        {canEditFields ? (
          <LinkField label="Company" value={form.company} doctype="Company" onChange={set('company')} />
        ) : (
          <Field label="Company" value={form.company} />
        )}
        {canEditFields ? (
          <LinkField label="Currency" value={form.currency} doctype="Currency" reqd onChange={set('currency')} />
        ) : (
          <Field label="Currency" value={form.currency} />
        )}
        {viewMode ? <CheckDisplay label="Disabled" value={form.disabled} /> : <CheckField label="Disabled" value={form.disabled} onChange={setCheck('disabled')} />}
      </FormSection>

      <FormSection title="Exemption">
        {viewMode ? (
          <CheckDisplay label="Allow Tax Exemption" value={form.allow_tax_exemption} />
        ) : (
          <CheckField label="Allow Tax Exemption" value={form.allow_tax_exemption} onChange={setCheck('allow_tax_exemption')} />
        )}
        {canEditFields ? (
          <EditField label="Standard Tax Exemption Amount" type="number" value={form.standard_tax_exemption_amount} onChange={set('standard_tax_exemption_amount')} />
        ) : (
          <Field label="Standard Tax Exemption Amount" value={form.standard_tax_exemption_amount} />
        )}
        {canEditFields ? (
          <EditField label="Taxable Income Relief Threshold Limit" type="number" value={form.tax_relief_limit} onChange={set('tax_relief_limit')} />
        ) : (
          <Field label="Taxable Income Relief Threshold Limit" value={form.tax_relief_limit} />
        )}
      </FormSection>

      <SlabsTable rows={isNew || editing ? slabs : doc?.slabs || []} onChange={setSlabs} disabled={!canEditFields} />

      {isNew && (
        <div>
          <button style={{ ...btnPrimary }} disabled={saving} onClick={save}>
            {saving ? 'Creating…' : 'Create Income Tax Slab'}
          </button>
        </div>
      )}

      {!isNew && isHRAdmin && !editing && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {docstatus === 0 && (
            <button style={{ ...btnPrimary }} disabled={acting} onClick={() => act(() => submitDoc('Income Tax Slab', name!), 'submit')}>
              Submit
            </button>
          )}
          {docstatus === 1 && (
            <button style={{ ...btnSecondary }} disabled={acting} onClick={() => act(() => cancelDoc('Income Tax Slab', name!), 'cancel')}>
              Cancel Slab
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

  return (
    <DetailPageLayout
      header={header}
      main={main}
      doctype="Income Tax Slab"
      docname={doc?.name}
      sidebar={
        doc && (
          <ConnectionsPanel
            doctype="Income Tax Slab"
            name={doc.name}
            onNavigate={onNavigate}
            isHRAdmin={isHRAdmin}
            onResetSelection={onResetSelection}
          />
        )
      }
    />
  )
}
