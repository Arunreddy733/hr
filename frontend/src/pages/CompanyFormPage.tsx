import { useEffect, useState } from 'react'
import { getDoc, insertDoc, updateDoc } from '../api/client'
import {
  FormPageHeader,
  FormSection,
  Field,
  EditField,
  LinkField,
  Loading,
  btnPrimary,
  EmptyState,
} from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { showError, showSuccess } from '../components/Toast'

interface CompanyDoc {
  name: string
  abbr: string
  default_currency: string
  country: string
  tax_id?: string | null
  phone_no?: string | null
  email?: string | null
  website?: string | null
  default_payroll_payable_account?: string | null
  default_expense_claim_payable_account?: string | null
  default_holiday_list?: string | null
  creation?: string
  owner?: string
}

/** Company management for admins without Desk access. Creating a company here runs
 * ERPNext's full company setup (chart of accounts, cost center, defaults) exactly as
 * Desk's quick-entry would — name/abbr/currency/country are the same four fields Desk
 * requires. Abbr/currency/country lock after creation (ERPNext restricts changing them
 * once accounts exist). */
export function CompanyFormPage({
  name,
  onBack,
  isSystemManager,
}: {
  name?: string
  onBack: () => void
  isSystemManager: boolean
}) {
  const isNew = !name
  const [loading, setLoading] = useState(!isNew)
  const [doc, setDoc] = useState<CompanyDoc | null>(null)
  const [editing, setEditing] = useState(isNew)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<Record<string, any>>({
    company_name: '',
    abbr: '',
    default_currency: '',
    country: '',
    tax_id: '',
    phone_no: '',
    email: '',
    website: '',
    default_payroll_payable_account: '',
    default_expense_claim_payable_account: '',
    default_holiday_list: '',
  })

  function load() {
    if (isNew) return
    setLoading(true)
    return getDoc<CompanyDoc>('Company', name!)
      .then((d) => {
        setDoc(d)
        setForm({
          company_name: d.name,
          abbr: d.abbr || '',
          default_currency: d.default_currency || '',
          country: d.country || '',
          tax_id: d.tax_id || '',
          phone_no: d.phone_no || '',
          email: d.email || '',
          website: d.website || '',
          default_payroll_payable_account: d.default_payroll_payable_account || '',
          default_expense_claim_payable_account: d.default_expense_claim_payable_account || '',
          default_holiday_list: d.default_holiday_list || '',
        })
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load company'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name])

  const set = (k: string) => (v: string) => setForm((f) => ({ ...f, [k]: v }))

  async function save() {
    setSaving(true)
    try {
      if (isNew) {
        await insertDoc('Company', {
          company_name: form.company_name,
          abbr: form.abbr,
          default_currency: form.default_currency,
          country: form.country,
          tax_id: form.tax_id || undefined,
          phone_no: form.phone_no || undefined,
          email: form.email || undefined,
          website: form.website || undefined,
        })
        showSuccess('Company created — chart of accounts and defaults were set up automatically')
        onBack()
      } else {
        await updateDoc('Company', name!, {
          tax_id: form.tax_id || null,
          phone_no: form.phone_no || null,
          email: form.email || null,
          website: form.website || null,
          default_payroll_payable_account: form.default_payroll_payable_account || null,
          default_expense_claim_payable_account: form.default_expense_claim_payable_account || null,
          default_holiday_list: form.default_holiday_list || null,
        })
        showSuccess('Company updated')
        setEditing(false)
        await load()
      }
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to save company')
    } finally {
      setSaving(false)
    }
  }

  if (!isSystemManager && isNew) return <EmptyState text="Only a System Manager can create companies." />
  if (loading) return <Loading />
  if (!isNew && !doc) return null

  const canEditFields = editing

  return (
    <DetailPageLayout
      header={
        <FormPageHeader
          backLabel="← Back to Companies"
          onBack={onBack}
          canEdit={isSystemManager && !isNew}
          editing={editing}
          onEdit={() => setEditing(true)}
          onCancelEdit={() => {
            setEditing(false)
            if (doc) load()
          }}
          onSave={isNew ? undefined : save}
          saving={saving}
        />
      }
      doctype="Company"
      docname={isNew ? undefined : doc!.name}
      docCreation={doc?.creation}
      docOwner={doc?.owner}
      main={
        <>
          <FormSection title="Company Details">
            {isNew ? (
              <EditField label="Company Name" value={form.company_name} reqd onChange={set('company_name')} />
            ) : (
              <Field label="Company Name" value={doc!.name} />
            )}
            {isNew ? (
              <EditField
                label="Abbreviation"
                value={form.abbr}
                reqd
                hint="Short code appended to account names, e.g. 'DHC' → 'Salary - DHC'. Cannot be changed later."
                onChange={set('abbr')}
              />
            ) : (
              <Field label="Abbreviation" value={doc!.abbr} />
            )}
            {isNew ? (
              <LinkField label="Default Currency" value={form.default_currency} doctype="Currency" reqd onChange={set('default_currency')} />
            ) : (
              <Field label="Default Currency" value={doc!.default_currency} />
            )}
            {isNew ? (
              <LinkField label="Country" value={form.country} doctype="Country" reqd onChange={set('country')} />
            ) : (
              <Field label="Country" value={doc!.country} />
            )}
            {canEditFields ? (
              <EditField label="Tax ID" value={form.tax_id} onChange={set('tax_id')} />
            ) : (
              <Field label="Tax ID" value={doc?.tax_id} />
            )}
            {canEditFields ? (
              <EditField label="Phone" value={form.phone_no} onChange={set('phone_no')} />
            ) : (
              <Field label="Phone" value={doc?.phone_no} />
            )}
            {canEditFields ? (
              <EditField label="Email" type="email" value={form.email} onChange={set('email')} />
            ) : (
              <Field label="Email" value={doc?.email} />
            )}
            {canEditFields ? (
              <EditField label="Website" value={form.website} onChange={set('website')} />
            ) : (
              <Field label="Website" value={doc?.website} />
            )}
          </FormSection>

          {!isNew && (
            <FormSection
              title="HR & Payroll Defaults"
              hint="Used to prefill new Payroll Entries, Salary Structure Assignments and Expense Claims"
            >
              {canEditFields ? (
                <LinkField
                  label="Default Payroll Payable Account"
                  value={form.default_payroll_payable_account}
                  doctype="Account"
                  filters={{ company: doc!.name, is_group: 0 }}
                  onChange={set('default_payroll_payable_account')}
                />
              ) : (
                <Field label="Default Payroll Payable Account" value={doc?.default_payroll_payable_account} />
              )}
              {canEditFields ? (
                <LinkField
                  label="Default Expense Claim Payable Account"
                  value={form.default_expense_claim_payable_account}
                  doctype="Account"
                  filters={{ company: doc!.name, is_group: 0 }}
                  onChange={set('default_expense_claim_payable_account')}
                />
              ) : (
                <Field label="Default Expense Claim Payable Account" value={doc?.default_expense_claim_payable_account} />
              )}
              {canEditFields ? (
                <LinkField
                  label="Default Holiday List"
                  value={form.default_holiday_list}
                  doctype="Holiday List"
                  onChange={set('default_holiday_list')}
                />
              ) : (
                <Field label="Default Holiday List" value={doc?.default_holiday_list} />
              )}
            </FormSection>
          )}

          {isNew && (
            <div>
              <div
                style={{
                  fontSize: 12.5,
                  color: '#4b5563',
                  background: '#eef2ff',
                  borderRadius: 8,
                  padding: '10px 14px',
                  marginBottom: 14,
                }}
              >
                Creating a company automatically sets up its chart of accounts, cost center and defaults —
                same as Frappe would. Payroll for this company also needs its Salary Component accounts
                (Salary Components → Accounts table) before salary slips can be submitted.
              </div>
              <button style={{ ...btnPrimary }} disabled={saving} onClick={save}>
                {saving ? 'Creating…' : 'Create Company'}
              </button>
            </div>
          )}
        </>
      }
    />
  )
}
