import { useEffect, useState } from 'react'
import { getDoc, getList, insertDoc, updateDoc } from '../api/client'
import type { JobApplicant, JobOpening } from '../types'
import { FormPageHeader, Field, EditField, Loading, btnPrimary } from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { WorkflowPanel, type WorkflowAction } from '../components/WorkflowPanel'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

const NEXT_STEPS: Record<string, { label: string; status: string; variant: WorkflowAction['variant'] }[]> = {
  Open: [
    { label: 'Mark as Replied', status: 'Replied', variant: 'primary' },
    { label: 'Put on Hold', status: 'Hold', variant: 'secondary' },
    { label: 'Reject', status: 'Rejected', variant: 'danger' },
  ],
  Replied: [
    { label: 'Accept Applicant', status: 'Accepted', variant: 'primary' },
    { label: 'Put on Hold', status: 'Hold', variant: 'secondary' },
    { label: 'Reject', status: 'Rejected', variant: 'danger' },
  ],
  Hold: [
    { label: 'Resume — Mark Replied', status: 'Replied', variant: 'primary' },
    { label: 'Reject', status: 'Rejected', variant: 'danger' },
  ],
}

export function JobApplicantFormPage({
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
  const [doc, setDoc] = useState<JobApplicant | null>(null)
  const [editing, setEditing] = useState(isNew)
  const [saving, setSaving] = useState(false)
  const [acting, setActing] = useState(false)
  const [jobOpenings, setJobOpenings] = useState<JobOpening[]>([])
  const [form, setForm] = useState({ applicant_name: '', email_id: '', phone_number: '', job_title: '', status: 'Open' })

  useEffect(() => {
    getList<JobOpening>('Job Opening', { fields: ['name', 'job_title'], filters: { status: 'Open' } })
      .then(setJobOpenings)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load job openings'))
  }, [])

  function load() {
    if (isNew) return
    setLoading(true)
    return getDoc<JobApplicant>('Job Applicant', name!)
      .then((d) => {
        setDoc(d)
        setForm({ applicant_name: d.applicant_name, email_id: d.email_id, phone_number: d.phone_number || '', job_title: d.job_title || '', status: d.status })
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load job applicant'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [name])

  async function save() {
    setSaving(true)
    try {
      if (isNew) {
        await insertDoc('Job Applicant', form)
        onBack()
      } else {
        await updateDoc('Job Applicant', name!, {
          applicant_name: form.applicant_name,
          phone_number: form.phone_number,
        })
        await load()
        setEditing(false)
      }
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to save applicant')
    } finally {
      setSaving(false)
    }
  }

  async function setStatus(status: string) {
    if (!name) return
    setActing(true)
    try {
      await updateDoc('Job Applicant', name, { status })
      await load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Action failed')
    } finally {
      setActing(false)
    }
  }

  if (loading) return <Loading />

  const viewMode = !isNew && !editing
  const actions: WorkflowAction[] = isHRAdmin && doc
    ? (NEXT_STEPS[doc.status] || []).map((s) => ({ label: s.label, variant: s.variant, loading: acting, onClick: () => setStatus(s.status) }))
    : []

  const header = (
    <FormPageHeader
      backLabel="← Back to Applicants"
      onBack={onBack}
      canEdit={isHRAdmin && !isNew}
      editing={editing && !isNew}
      onEdit={() => setEditing(true)}
      onCancelEdit={() => {
        setEditing(false)
        if (doc) setForm({ applicant_name: doc.applicant_name, email_id: doc.email_id, phone_number: doc.phone_number || '', job_title: doc.job_title || '', status: doc.status })
      }}
      onSave={save}
      saving={saving}
    />
  )

  const main = (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
      {viewMode ? (
        <Field label={t.fields.name} value={form.applicant_name} />
      ) : (
        <EditField label={t.fields.name} value={form.applicant_name} onChange={(v) => setForm((f) => ({ ...f, applicant_name: v }))} />
      )}
      {isNew ? (
        <EditField label={t.fields.email} value={form.email_id} onChange={(v) => setForm((f) => ({ ...f, email_id: v }))} />
      ) : (
        <Field label={t.fields.email} value={form.email_id} />
      )}
      {viewMode ? (
        <Field label={t.fields.phone} value={form.phone_number} />
      ) : (
        <EditField label={t.fields.phone} value={form.phone_number} onChange={(v) => setForm((f) => ({ ...f, phone_number: v }))} />
      )}
      {isNew ? (
        <EditField
          label={t.fields.jobOpening}
          value={form.job_title}
          options={[{ value: '', label: 'Select…' }, ...jobOpenings.map((j) => ({ value: j.name, label: j.job_title }))]}
          onChange={(v) => setForm((f) => ({ ...f, job_title: v }))}
        />
      ) : (
        <Field label={t.fields.jobOpening} value={jobOpenings.find((j) => j.name === form.job_title)?.job_title || form.job_title} />
      )}

      {isNew && (
        <div style={{ gridColumn: '1 / -1' }}>
          <button style={{ ...btnPrimary }} disabled={saving} onClick={save}>
            {saving ? 'Adding…' : 'Add Applicant'}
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
      doctype="Job Applicant"
      docname={doc?.name}
      docCreation={(doc as any)?.creation}
      docOwner={(doc as any)?.owner}
      sidebar={
        doc && (
          <WorkflowPanel
            currentState={doc.status}
            description={actions.length > 0 ? 'Move this applicant through the recruitment pipeline.' : 'This is a final state — no further actions.'}
            actions={actions}
          />
        )
      }
    />
  )
}
