import { useEffect, useState } from 'react'
import { getDoc, insertDoc, updateDoc, deleteDoc } from '../api/client'
import type { PayrollPeriod } from '../types'
import { FormPageHeader, FormSection, Field, EditField, LinkField, Loading, btnPrimary, btnDanger, colors, lbl, inp } from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { showError, showSuccess } from '../components/Toast'

export function PayrollPeriodFormPage({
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
  const [doc, setDoc] = useState<PayrollPeriod | null>(null)
  const [editing, setEditing] = useState(isNew)
  const [saving, setSaving] = useState(false)
  const [periodName, setPeriodName] = useState('')
  const [form, setForm] = useState({ company: '', start_date: '', end_date: '' })

  function load() {
    if (isNew) return
    setLoading(true)
    return getDoc<PayrollPeriod>('Payroll Period', name!)
      .then((d) => {
        setDoc(d)
        setForm({ company: d.company, start_date: d.start_date, end_date: d.end_date })
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load payroll period'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name])

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }))

  async function save() {
    setSaving(true)
    try {
      if (isNew) {
        await insertDoc('Payroll Period', { name: periodName, ...form })
        showSuccess('Payroll period created')
        onBack()
      } else {
        await updateDoc('Payroll Period', name!, form)
        showSuccess('Payroll period updated')
        setEditing(false)
        await load()
      }
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to save payroll period')
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    try {
      await deleteDoc('Payroll Period', name!)
      showSuccess('Payroll period deleted')
      onBack()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to delete payroll period')
    }
  }

  if (loading) return <Loading />

  const viewMode = !isNew && !editing

  const header = (
    <FormPageHeader
      backLabel="← Back to Payroll Periods"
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
    <FormSection title="Basic Details">
      {isNew ? (
        <div>
          <label style={{ ...lbl, color: colors.text, marginBottom: 6 }}>
            Period Name <span style={{ color: colors.danger }}>*</span>
          </label>
          <div style={{ background: colors.fieldBg, border: `1px solid ${colors.border}`, borderRadius: 8 }}>
            <input
              style={{ ...inp, border: 'none', background: 'transparent', padding: '8px 10px' }}
              value={periodName}
              onChange={(e) => setPeriodName(e.target.value)}
              placeholder="e.g. 2026"
            />
          </div>
        </div>
      ) : (
        <Field label="Period Name" value={doc?.name} />
      )}
      {viewMode ? (
        <Field label="Company" value={form.company} />
      ) : (
        <LinkField label="Company" value={form.company} doctype="Company" reqd onChange={set('company')} />
      )}
      {viewMode ? (
        <Field label="Start Date" value={form.start_date} />
      ) : (
        <EditField label="Start Date" type="date" value={form.start_date} reqd onChange={set('start_date')} />
      )}
      {viewMode ? (
        <Field label="End Date" value={form.end_date} />
      ) : (
        <EditField label="End Date" type="date" value={form.end_date} reqd onChange={set('end_date')} />
      )}
      {isNew && (
        <div style={{ gridColumn: '1 / -1' }}>
          <button style={{ ...btnPrimary }} disabled={saving} onClick={save}>
            {saving ? 'Creating…' : 'Create Payroll Period'}
          </button>
        </div>
      )}
      {!isNew && isHRAdmin && !editing && (
        <div style={{ gridColumn: '1 / -1' }}>
          <button style={{ ...btnDanger }} onClick={remove}>
            Delete Payroll Period
          </button>
        </div>
      )}
    </FormSection>
  )

  if (isNew) {
    return (
      <div>
        {header}
        {main}
      </div>
    )
  }

  return <DetailPageLayout header={header} main={main} doctype="Payroll Period" docname={doc?.name} />
}
