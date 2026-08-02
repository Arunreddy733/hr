import { useEffect, useState } from 'react'
import { getDoc, getList, insertDoc, updateDoc } from '../api/client'
import type { JobOpening } from '../types'
import { FormPageHeader, Field, EditField, Loading, btnPrimary } from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { WorkflowPanel } from '../components/WorkflowPanel'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

export function JobOpeningFormPage({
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
  const [doc, setDoc] = useState<(JobOpening & { creation?: string; owner?: string }) | null>(null)
  const [editing, setEditing] = useState(isNew)
  const [saving, setSaving] = useState(false)
  const [acting, setActing] = useState(false)
  const [companies, setCompanies] = useState<string[]>([])
  const [designations, setDesignations] = useState<string[]>([])
  const [form, setForm] = useState({ job_title: '', company: '', designation: '', department: '' })

  useEffect(() => {
    getList<{ name: string }>('Company', { fields: ['name'] })
      .then((r) => setCompanies(r.map((c) => c.name)))
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load companies'))
    getList<{ name: string }>('Designation', { fields: ['name'] })
      .then((r) => setDesignations(r.map((d) => d.name)))
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load designations'))
  }, [])

  function load() {
    if (isNew) return
    setLoading(true)
    return getDoc<JobOpening & { creation?: string; owner?: string }>('Job Opening', name!)
      .then((d) => {
        setDoc(d)
        setForm({ job_title: d.job_title, company: d.company || '', designation: d.designation || '', department: d.department || '' })
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load job opening'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [name])

  async function save() {
    setSaving(true)
    try {
      if (isNew) {
        await insertDoc('Job Opening', { ...form, status: 'Open' })
        onBack()
      } else {
        await updateDoc('Job Opening', name!, {
          job_title: form.job_title,
          designation: form.designation,
          department: form.department,
        })
        await load()
        setEditing(false)
      }
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to save job opening')
    } finally {
      setSaving(false)
    }
  }

  async function toggleStatus() {
    if (!doc) return
    setActing(true)
    try {
      await updateDoc('Job Opening', name!, { status: doc.status === 'Open' ? 'Closed' : 'Open' })
      await load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Action failed')
    } finally {
      setActing(false)
    }
  }

  if (loading) return <Loading />

  const viewMode = !isNew && !editing

  const header = (
    <FormPageHeader
      backLabel="← Back to Job Openings"
      onBack={onBack}
      canEdit={isHRAdmin && !isNew}
      editing={editing && !isNew}
      onEdit={() => setEditing(true)}
      onCancelEdit={() => {
        setEditing(false)
        if (doc) setForm({ job_title: doc.job_title, company: doc.company || '', designation: doc.designation || '', department: doc.department || '' })
      }}
      onSave={save}
      saving={saving}
    />
  )

  const main = (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
      {viewMode ? <Field label={t.fields.jobTitle} value={form.job_title} /> : <EditField label={t.fields.jobTitle} value={form.job_title} onChange={(v) => setForm((f) => ({ ...f, job_title: v }))} />}
      {isNew ? (
        <EditField label={t.fields.company} value={form.company} options={companies} onChange={(v) => setForm((f) => ({ ...f, company: v }))} />
      ) : (
        <Field label={t.fields.company} value={form.company} />
      )}
      {viewMode ? (
        <Field label={t.fields.designation} value={form.designation} />
      ) : (
        <EditField label={t.fields.designation} value={form.designation} options={designations} onChange={(v) => setForm((f) => ({ ...f, designation: v }))} />
      )}
      {viewMode ? (
        <Field label={t.fields.department} value={form.department} />
      ) : (
        <EditField label={t.fields.department} value={form.department} onChange={(v) => setForm((f) => ({ ...f, department: v }))} />
      )}

      {isNew && (
        <div style={{ gridColumn: '1 / -1' }}>
          <button style={{ ...btnPrimary }} disabled={saving} onClick={save}>
            {saving ? 'Creating…' : 'Create Job Opening'}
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
      doctype="Job Opening"
      docname={doc?.name}
      docCreation={doc?.creation}
      docOwner={doc?.owner}
      sidebar={
        doc && (
          <WorkflowPanel
            currentState={doc.status}
            description={doc.status === 'Open' ? 'Close this opening once hiring is complete or the role is withdrawn.' : 'Reopen this posting if hiring resumes.'}
            actions={
              isHRAdmin
                ? [
                    {
                      label: doc.status === 'Open' ? 'Close Opening' : 'Reopen',
                      variant: doc.status === 'Open' ? 'danger' : 'primary',
                      loading: acting,
                      onClick: toggleStatus,
                    },
                  ]
                : []
            }
          />
        )
      }
    />
  )
}
