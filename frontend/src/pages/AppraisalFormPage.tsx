import { useEffect, useState } from 'react'
import { getDoc, updateDoc } from '../api/client'
import { card, colors, Loading, btnSecondary, inp, lbl, FormPageHeader } from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { WorkflowPanel } from '../components/WorkflowPanel'
import { showError } from '../components/Toast'

interface AppraisalDoc {
  name: string
  employee_name: string
  appraisal_cycle: string
  self_score?: number
  final_score?: number
  reflections?: string
  remarks?: string
  docstatus: number
  creation?: string
  owner?: string
}

// Appraisal has no `status` field in HRMS — only `docstatus`.
const DOCSTATUS_LABEL: Record<number, string> = { 0: 'Draft', 1: 'Submitted', 2: 'Cancelled' }

export function AppraisalFormPage({ name, onBack }: { name: string; onBack: () => void }) {
  const [doc, setDoc] = useState<AppraisalDoc | null>(null)
  const [loading, setLoading] = useState(true)
  const [reflections, setReflections] = useState('')
  const [saving, setSaving] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  function load() {
    setLoading(true)
    return getDoc<AppraisalDoc>('Appraisal', name)
      .then((d) => {
        setDoc(d)
        setReflections(d.reflections || '')
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load appraisal'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [name])

  async function save() {
    setSaving(true)
    try {
      await updateDoc('Appraisal', name, { reflections })
      await load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  async function submit() {
    setSubmitting(true)
    try {
      await updateDoc('Appraisal', name, { reflections, docstatus: 1 })
      await load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Submit failed')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <Loading />
  if (!doc) return null

  const header = <FormPageHeader backLabel="← Back to Appraisals" onBack={onBack} />

  const main = (
    <>
      <div style={{ ...card }}>
        <div style={{ fontWeight: 700, fontSize: 17 }}>{doc.employee_name}</div>
        <div style={{ color: colors.textMuted, fontSize: 13 }}>{doc.appraisal_cycle}</div>
      </div>

      <div style={{ ...card }}>
        <label style={{ ...lbl }}>Self Reflections</label>
        <textarea
          style={{ ...inp, minHeight: 140, resize: 'vertical' }}
          value={reflections}
          disabled={doc.docstatus === 1}
          onChange={(e) => setReflections(e.target.value)}
        />
        {doc.docstatus !== 1 && (
          <button style={{ ...btnSecondary, marginTop: 14 }} disabled={saving} onClick={save}>
            {saving ? 'Saving…' : 'Save Draft'}
          </button>
        )}
        {doc.docstatus === 1 && (
          <div style={{ fontSize: 13, color: colors.textMuted, marginTop: 14 }}>
            Final Score: <strong>{doc.final_score ?? ''}</strong>
          </div>
        )}
      </div>
    </>
  )

  return (
    <DetailPageLayout
      header={header}
      main={main}
      doctype="Appraisal"
      docname={doc.name}
      docCreation={doc.creation}
      docOwner={doc.owner}
      sidebar={
        <WorkflowPanel
          currentState={DOCSTATUS_LABEL[doc.docstatus] ?? 'Draft'}
          description={doc.docstatus !== 1 ? 'Submit your self-appraisal once you’ve completed your reflections.' : 'This appraisal has been submitted and finalized.'}
          actions={
            doc.docstatus !== 1
              ? [{ label: 'Submit Appraisal', variant: 'primary', loading: submitting, onClick: submit }]
              : []
          }
        />
      }
    />
  )
}
