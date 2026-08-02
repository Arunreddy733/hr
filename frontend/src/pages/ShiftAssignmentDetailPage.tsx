import { useEffect, useState } from 'react'
import { getDoc, updateDoc, submitDoc, cancelDoc } from '../api/client'
import {
  FormPageHeader,
  FormSection,
  Field,
  EditField,
  LinkField,
  Loading,
  StatusBadge,
  colors,
  btnPrimary,
  btnSecondary,
} from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

const STATUSES = ['Active', 'Inactive']
const DOCSTATUS = ['Draft', 'Submitted', 'Cancelled']

export function ShiftAssignmentDetailPage({
  name,
  onBack,
  isHRAdmin,
}: {
  name: string
  onBack: () => void
  isHRAdmin: boolean
}) {
  const t = useT()
  const [doc, setDoc] = useState<Record<string, any> | null>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [acting, setActing] = useState(false)
  const [form, setForm] = useState<Record<string, any>>({})

  function load() {
    setLoading(true)
    return getDoc<Record<string, any>>('Shift Assignment', name)
      .then((d) => {
        setDoc(d)
        setForm(d)
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load shift assignment'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [name])

  const set = (k: string) => (v: string) => setForm((f) => ({ ...f, [k]: v }))

  async function save() {
    setSaving(true)
    try {
      const payload: Record<string, any> = {
        end_date: form.end_date || null,
        status: form.status,
        shift_location: form.shift_location || null,
      }
      // Shift Type and Start Date raise UpdateAfterSubmitError once submitted — verified
      // against the live site — so they're only sent while the assignment is still a draft.
      if (Number(doc?.docstatus ?? 0) === 0) {
        payload.shift_type = form.shift_type
        payload.start_date = form.start_date
      }
      await updateDoc('Shift Assignment', name, payload)
      setEditing(false)
      await load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to update shift assignment')
    } finally {
      setSaving(false)
    }
  }

  async function act(fn: () => Promise<any>, label: string) {
    setActing(true)
    try {
      await fn()
      await load()
    } catch (e) {
      showError(e instanceof Error ? e.message : `Failed to ${label}`)
    } finally {
      setActing(false)
    }
  }

  if (loading) return <Loading />
  if (!doc) return null

  const docstatus = Number(doc.docstatus ?? 0)
  const isDraft = docstatus === 0

  return (
    <DetailPageLayout
      header={
        <FormPageHeader
          backLabel={`← Back to ${t.nav.shiftAssignments}`}
          onBack={onBack}
          canEdit={isHRAdmin && docstatus !== 2}
          editing={editing}
          onEdit={() => setEditing(true)}
          onCancelEdit={() => {
            setEditing(false)
            setForm(doc)
          }}
          onSave={save}
          saving={saving}
        />
      }
      doctype="Shift Assignment"
      docname={doc.name}
      docCreation={doc.creation}
      docOwner={doc.owner}
      main={
        <>
          <div
            style={{
              background: colors.surface,
              border: `1px solid ${colors.border}`,
              borderLeft: `3px solid ${colors.blue}`,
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
                {doc.name} · {doc.shift_type}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
              <StatusBadge status={doc.status} />
              <StatusBadge status={DOCSTATUS[docstatus]} />
            </div>
          </div>

          <div>
            <FormSection title="Employee Details">
              <Field label={t.fields.employee} value={doc.employee_name || doc.employee} />
              <Field label={t.fields.company} value={doc.company} />
              <Field label={t.fields.department} value={doc.department} />
            </FormSection>

            <FormSection title="Shift Details">
              {/* Locked after submission by Frappe itself, so shown read-only even in edit mode. */}
              {editing && isDraft ? (
                <LinkField label={t.fields.shiftType} value={form.shift_type} doctype="Shift Type" reqd onChange={set('shift_type')} />
              ) : (
                <Field label={t.fields.shiftType} value={doc.shift_type} />
              )}
              {editing && isDraft ? (
                <EditField label={t.fields.startDate} type="date" value={form.start_date} reqd onChange={set('start_date')} />
              ) : (
                <Field label={t.fields.startDate} value={doc.start_date} />
              )}
              {editing ? (
                <EditField label={t.fields.endDate} type="date" value={form.end_date || ''} onChange={set('end_date')} />
              ) : (
                <Field label={t.fields.endDate} value={doc.end_date} />
              )}
              {editing ? (
                <EditField label={t.fields.status} value={form.status} options={STATUSES} onChange={set('status')} />
              ) : (
                <Field label={t.fields.status} value={doc.status} />
              )}
              {editing ? (
                <LinkField
                  label={t.fields.shiftLocation}
                  value={form.shift_location || ''}
                  doctype="Shift Location"
                  onChange={set('shift_location')}
                />
              ) : (
                <Field label={t.fields.shiftLocation} value={doc.shift_location} />
              )}
            </FormSection>

            <FormSection title="References" collapsed>
              <Field label="Shift Request" value={doc.shift_request} />
              <Field label="Shift Schedule Assignment" value={doc.shift_schedule_assignment} />
              <Field label={t.fields.amendedFrom} value={doc.amended_from} />
            </FormSection>
          </div>

          {isHRAdmin && !editing && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {docstatus === 0 && (
                <button style={{ ...btnPrimary }} disabled={acting} onClick={() => act(() => submitDoc('Shift Assignment', name), 'submit')}>
                  {t.common.submit}
                </button>
              )}
              {docstatus === 1 && (
                <button style={{ ...btnSecondary }} disabled={acting} onClick={() => act(() => cancelDoc('Shift Assignment', name), 'cancel')}>
                  Cancel Assignment
                </button>
              )}
            </div>
          )}

          {isDraft && (
            <div style={{ fontSize: 12.5, color: colors.warning, lineHeight: 1.5 }}>
              This assignment is still a draft, so auto attendance cannot see it — submit it for
              the attendance engine to resolve shifts from it.
            </div>
          )}
        </>
      }
    />
  )
}
