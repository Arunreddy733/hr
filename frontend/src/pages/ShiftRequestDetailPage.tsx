import { useEffect, useState } from 'react'
import { getDoc, getList, updateDoc, cancelDoc } from '../api/client'
import type { CurrentUser, Page } from '../types'
import {
  FormPageHeader,
  FormSection,
  Field,
  Loading,
  EmptyState,
  StatusBadge,
  colors,
  tableWrap,
  table,
  th,
  td,
} from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { WorkflowPanel } from '../components/WorkflowPanel'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

interface GeneratedAssignment {
  name: string
  shift_type: string
  start_date: string
  end_date?: string | null
  status: string
  docstatus: number
}

const DOCSTATUS = ['Draft', 'Submitted', 'Cancelled']

export function ShiftRequestDetailPage({
  name,
  onBack,
  isHRAdmin,
  user,
  onNavigate,
  onSelectAssignment,
}: {
  name: string
  onBack: () => void
  isHRAdmin: boolean
  user?: CurrentUser | null
  onNavigate?: (p: Page) => void
  onSelectAssignment?: (name: string) => void
}) {
  const t = useT()
  const [doc, setDoc] = useState<Record<string, any> | null>(null)
  const [generated, setGenerated] = useState<GeneratedAssignment[]>([])
  const [loading, setLoading] = useState(true)
  const [acting, setActing] = useState(false)

  function load() {
    setLoading(true)
    return Promise.all([
      getDoc<Record<string, any>>('Shift Request', name)
        .then(setDoc)
        .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load shift request')),
      // The Shift Assignment HRMS created from this request, via its back-link.
      getList<GeneratedAssignment>('Shift Assignment', {
        fields: ['name', 'shift_type', 'start_date', 'end_date', 'status', 'docstatus'],
        filters: { shift_request: name },
        order_by: 'start_date asc',
      })
        .then(setGenerated)
        .catch(() => setGenerated([])),
    ]).finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [name])

  async function act(fn: () => Promise<any>, label: string) {
    setActing(true)
    try {
      await fn()
      await load()
    } catch (e) {
      showError(e instanceof Error ? e.message : `${label} failed`)
    } finally {
      setActing(false)
    }
  }

  /** HRMS refuses to submit a Shift Request still marked "Draft" — the status has to become
   * Approved or Rejected in the same save that submits it, which is exactly what `on_submit`
   * checks before generating the Shift Assignment. */
  const decide = (status: 'Approved' | 'Rejected') =>
    act(() => updateDoc('Shift Request', name, { status, docstatus: 1 }), status)

  if (loading) return <Loading />
  if (!doc) return null

  const docstatus = Number(doc.docstatus ?? 0)
  const canAct = docstatus === 0 && (isHRAdmin || (!!user && doc.approver === user.name))
  const canCancel = docstatus === 1 && (isHRAdmin || (!!user && doc.approver === user.name))

  return (
    <DetailPageLayout
      header={<FormPageHeader backLabel={`← Back to ${t.nav.shiftRequests}`} onBack={onBack} />}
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
            <FormSection title="Shift Request">
              <Field label={t.fields.employee} value={doc.employee_name || doc.employee} />
              <Field label={t.fields.company} value={doc.company} />
              <Field label={t.fields.department} value={doc.department} />
              <Field label={t.fields.shiftType} value={doc.shift_type} />
              <Field label={t.fields.fromDate} value={doc.from_date} />
              <Field label={t.fields.toDate} value={doc.to_date} />
              <Field label={t.fields.approver} value={doc.approver} />
              <Field label={t.fields.status} value={doc.status} />
              <Field label={t.fields.amendedFrom} value={doc.amended_from} />
            </FormSection>
          </div>

          <div>
            <div
              style={{
                fontSize: 12,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: 0.4,
                color: colors.textMuted,
                marginBottom: 10,
              }}
            >
              Generated Shift Assignment ({generated.length})
            </div>
            <div style={{ ...tableWrap }}>
              <table style={{ ...table }}>
                <thead>
                  <tr>
                    <th style={{ ...th }}>{t.fields.name}</th>
                    <th style={{ ...th }}>{t.fields.shiftType}</th>
                    <th style={{ ...th }}>{t.fields.startDate}</th>
                    <th style={{ ...th }}>{t.fields.endDate}</th>
                    <th style={{ ...th }}>{t.fields.status}</th>
                    <th style={{ ...th }}>{t.fields.docstatus}</th>
                  </tr>
                </thead>
                <tbody>
                  {generated.map((a) => {
                    const clickable = !!(onNavigate && onSelectAssignment)
                    return (
                      <tr
                        key={a.name}
                        style={{ cursor: clickable ? 'pointer' : 'default' }}
                        onClick={() => {
                          if (!clickable) return
                          onSelectAssignment!(a.name)
                          onNavigate!('shift-assignment-detail')
                        }}
                      >
                        <td style={{ ...td }}>{a.name}</td>
                        <td style={{ ...td }}>{a.shift_type}</td>
                        <td style={{ ...td }}>{a.start_date}</td>
                        <td style={{ ...td }}>{a.end_date || ''}</td>
                        <td style={{ ...td }}>
                          <StatusBadge status={a.status} />
                        </td>
                        <td style={{ ...td }}>
                          <StatusBadge status={DOCSTATUS[a.docstatus]} />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {generated.length === 0 && (
                <EmptyState
                  text={
                    docstatus === 0
                      ? 'None yet — a Shift Assignment is created when this request is approved.'
                      : doc.status === 'Rejected'
                        ? 'The request was rejected, so no Shift Assignment was created.'
                        : 'No Shift Assignment is linked to this request.'
                  }
                />
              )}
            </div>
          </div>
        </>
      }
      doctype="Shift Request"
      docname={doc.name}
      docCreation={doc.creation}
      docOwner={doc.owner}
      sidebar={
        <WorkflowPanel
          currentState={doc.status}
          description={
            canAct
              ? 'Approving creates and submits the matching Shift Assignment.'
              : canCancel
                ? 'Cancelling also cancels the Shift Assignment this request created.'
                : 'Awaiting action from the assigned approver.'
          }
          actions={[
            ...(canAct
              ? [
                  { label: 'Approve', variant: 'primary' as const, loading: acting, onClick: () => decide('Approved') },
                  { label: 'Reject', variant: 'danger' as const, loading: acting, onClick: () => decide('Rejected') },
                ]
              : []),
            ...(canCancel
              ? [
                  {
                    label: 'Cancel Request',
                    variant: 'danger' as const,
                    loading: acting,
                    onClick: () => act(() => cancelDoc('Shift Request', name), 'Cancel'),
                  },
                ]
              : []),
          ]}
        />
      }
    />
  )
}
