import { useEffect, useState } from 'react'
import { getDoc, getList, insertDoc, updateDoc } from '../api/client'
import type { Interview } from '../types'
import { FormPageHeader, Field, EditField, Loading, btnPrimary } from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { WorkflowPanel, type WorkflowAction } from '../components/WorkflowPanel'
import { todayStr } from '../utils/date'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

export function InterviewFormPage({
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
  const [doc, setDoc] = useState<Interview | null>(null)
  const [editing, setEditing] = useState(isNew)
  const [saving, setSaving] = useState(false)
  const [acting, setActing] = useState(false)
  const [applicants, setApplicants] = useState<{ name: string; applicant_name: string }[]>([])
  const [rounds, setRounds] = useState<string[]>([])
  const [form, setForm] = useState({
    job_applicant: '',
    interview_round: '',
    scheduled_on: todayStr(),
    from_time: '10:00',
    to_time: '10:30',
  })

  useEffect(() => {
    getList<{ name: string; applicant_name: string }>('Job Applicant', {
      fields: ['name', 'applicant_name'],
      filters: { status: ['in', ['Open', 'Replied', 'Hold']] },
    })
      .then(setApplicants)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load job applicants'))
    getList<{ name: string }>('Interview Round', { fields: ['name'] })
      .then((r) => setRounds(r.map((x) => x.name)))
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load interview rounds'))
  }, [])

  function load() {
    if (isNew) return
    setLoading(true)
    return getDoc<Interview>('Interview', name!)
      .then((d) => {
        setDoc(d)
        setForm({
          job_applicant: d.job_applicant,
          interview_round: d.interview_round,
          scheduled_on: d.scheduled_on,
          from_time: (d.from_time || '').slice(0, 5),
          to_time: (d.to_time || '').slice(0, 5),
        })
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load interview'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [name])

  async function save() {
    setSaving(true)
    try {
      if (isNew) {
        await insertDoc('Interview', {
          job_applicant: form.job_applicant,
          interview_round: form.interview_round,
          scheduled_on: form.scheduled_on,
          from_time: form.from_time + ':00',
          to_time: form.to_time + ':00',
        })
        onBack()
      } else {
        // scheduled_on/from_time/to_time are `set_only_once` in hrms — resending them
        // (even unchanged) throws CannotChangeConstantError. Only interview_round is
        // safe to edit post-creation; use the workflow actions below to change status.
        await updateDoc('Interview', name!, {
          interview_round: form.interview_round,
        })
        await load()
        setEditing(false)
      }
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to save interview')
    } finally {
      setSaving(false)
    }
  }

  async function setStatus(status: string) {
    if (!name) return
    setActing(true)
    try {
      await updateDoc('Interview', name, { status })
      await load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Action failed')
    } finally {
      setActing(false)
    }
  }

  if (loading) return <Loading />

  const viewMode = !isNew && !editing

  const actions: WorkflowAction[] = []
  if (isHRAdmin && doc) {
    if (doc.status === 'Pending') {
      actions.push({ label: 'Move to Under Review', variant: 'primary', loading: acting, onClick: () => setStatus('Under Review') })
    }
    if (doc.status === 'Under Review') {
      actions.push({ label: 'Clear Candidate', variant: 'primary', loading: acting, onClick: () => setStatus('Cleared') })
      actions.push({ label: 'Reject Candidate', variant: 'danger', loading: acting, onClick: () => setStatus('Rejected') })
    }
  }

  const header = (
    <FormPageHeader
      backLabel="← Back to Interviews"
      onBack={onBack}
      canEdit={isHRAdmin && !isNew}
      editing={editing && !isNew}
      onEdit={() => setEditing(true)}
      onCancelEdit={() => {
        setEditing(false)
        if (doc)
          setForm({
            job_applicant: doc.job_applicant,
            interview_round: doc.interview_round,
            scheduled_on: doc.scheduled_on,
            from_time: (doc.from_time || '').slice(0, 5),
            to_time: (doc.to_time || '').slice(0, 5),
          })
      }}
      onSave={save}
      saving={saving}
    />
  )

  const main = (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
      {isNew ? (
        <EditField
          label={t.fields.applicant}
          value={form.job_applicant}
          options={[{ value: '', label: 'Select…' }, ...applicants.map((a) => ({ value: a.name, label: a.applicant_name }))]}
          reqd
          onChange={(v) => setForm((f) => ({ ...f, job_applicant: v }))}
        />
      ) : (
        <Field label={t.fields.applicant} value={doc?.job_applicant} />
      )}
      {viewMode ? (
        <Field label={t.fields.round} value={form.interview_round} />
      ) : (
        <EditField label={t.fields.round} value={form.interview_round} options={rounds} onChange={(v) => setForm((f) => ({ ...f, interview_round: v }))} />
      )}
      <Field label={t.fields.date} value={form.scheduled_on} />
      <Field label={t.fields.from} value={form.from_time} />
      <Field label={t.fields.to} value={form.to_time} />

      {isNew && (
        <div style={{ gridColumn: '1 / -1' }}>
          <button style={{ ...btnPrimary }} disabled={saving} onClick={save}>
            {saving ? 'Scheduling…' : 'Schedule Interview'}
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
      doctype="Interview"
      docname={doc?.name}
      docCreation={(doc as any)?.creation}
      docOwner={(doc as any)?.owner}
      sidebar={
        doc && (
          <WorkflowPanel
            currentState={doc.status}
            description={
              actions.length > 0
                ? 'Move the candidate through the interview pipeline.'
                : doc.status === 'Cleared' || doc.status === 'Rejected'
                ? 'This interview has reached a final outcome.'
                : 'No actions available for this state.'
            }
            actions={actions}
          />
        )
      }
    />
  )
}
