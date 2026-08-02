import { useEffect, useState } from 'react'
import { getDoc, getList, insertDoc, updateDoc } from '../api/client'
import type { AppraisalCycle, Page } from '../types'
import { FormPageHeader, Field, EditField, Loading, btnPrimary } from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { ConnectionsPanel } from '../components/ConnectionsPanel'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

interface CycleDoc extends AppraisalCycle {
  cycle_name: string
  status: string
  company: string
}

export function AppraisalCycleFormPage({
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
  const t = useT()
  const isNew = !name
  const [loading, setLoading] = useState(!isNew)
  const [doc, setDoc] = useState<CycleDoc | null>(null)
  const [editing, setEditing] = useState(isNew)
  const [saving, setSaving] = useState(false)
  const [companies, setCompanies] = useState<string[]>([])
  const [form, setForm] = useState({ cycle_name: '', company: '', start_date: '', end_date: '' })

  useEffect(() => {
    getList<{ name: string }>('Company', { fields: ['name'] })
      .then((r) => setCompanies(r.map((c) => c.name)))
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load companies'))
  }, [])

  useEffect(() => {
    if (isNew) return
    setLoading(true)
    getDoc<CycleDoc>('Appraisal Cycle', name!)
      .then((d) => {
        setDoc(d)
        setForm({ cycle_name: d.cycle_name, company: d.company, start_date: d.start_date, end_date: d.end_date })
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load appraisal cycle'))
      .finally(() => setLoading(false))
  }, [name])

  async function save() {
    setSaving(true)
    try {
      if (isNew) {
        await insertDoc('Appraisal Cycle', { ...form, kra_evaluation_method: 'Manual Rating' })
        onBack()
      } else {
        await updateDoc('Appraisal Cycle', name!, form)
        const refreshed = await getDoc<CycleDoc>('Appraisal Cycle', name!)
        setDoc(refreshed)
        setEditing(false)
      }
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to save appraisal cycle')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loading />

  const viewMode = !isNew && !editing

  const header = (
    <FormPageHeader
      backLabel="← Back to Appraisal Cycles"
      onBack={onBack}
      canEdit={isHRAdmin && !isNew}
      editing={editing && !isNew}
      onEdit={() => setEditing(true)}
      onCancelEdit={() => {
        setEditing(false)
        if (doc) setForm({ cycle_name: doc.cycle_name, company: doc.company, start_date: doc.start_date, end_date: doc.end_date })
      }}
      onSave={save}
      saving={saving}
    />
  )

  const main = (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
      {viewMode ? (
        <Field label={t.fields.cycleName} value={form.cycle_name} />
      ) : (
        <EditField label={t.fields.cycleName} value={form.cycle_name} onChange={(v) => setForm((f) => ({ ...f, cycle_name: v }))} />
      )}
      {isNew ? (
        <EditField
          label={t.fields.company}
          value={form.company}
          options={['', ...companies]}
          onChange={(v) => setForm((f) => ({ ...f, company: v }))}
        />
      ) : (
        <Field label={t.fields.company} value={form.company} />
      )}
      {viewMode ? (
        <Field label={t.fields.startDate} value={form.start_date} />
      ) : (
        <EditField label={t.fields.startDate} type="date" value={form.start_date} onChange={(v) => setForm((f) => ({ ...f, start_date: v }))} />
      )}
      {viewMode ? (
        <Field label={t.fields.endDate} value={form.end_date} />
      ) : (
        <EditField label={t.fields.endDate} type="date" value={form.end_date} onChange={(v) => setForm((f) => ({ ...f, end_date: v }))} />
      )}
      {doc && <Field label={t.fields.status} value={doc.status} />}

      {isNew && (
        <div style={{ gridColumn: '1 / -1' }}>
          <button style={{ ...btnPrimary }} disabled={saving} onClick={save}>
            {saving ? 'Creating…' : 'Create Appraisal Cycle'}
          </button>
        </div>
      )}
    </div>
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
      doctype="Appraisal Cycle"
      docname={doc?.name}
      sidebar={
        doc && (
          <ConnectionsPanel
            doctype="Appraisal Cycle"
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
