import { useEffect, useState } from 'react'
import { getDoc, getList, submitDoc, cancelDoc, deleteDoc } from '../api/client'
import type { Page } from '../types'
import {
  FormPageHeader,
  FormSection,
  Field,
  CheckDisplay,
  Loading,
  EmptyState,
  StatusBadge,
  colors,
  tableWrap,
  table,
  th,
  td,
  btnPrimary,
} from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { WorkflowPanel } from '../components/WorkflowPanel'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

interface GeneratedAttendance {
  name: string
  attendance_date: string
  status: string
  docstatus: number
}

const docstatusLabel = (d: number) => (d === 1 ? 'Approved' : d === 2 ? 'Cancelled' : 'Pending')

export function AttendanceRequestDetailPage({
  name,
  onBack,
  isHRAdmin,
  onNavigate,
  onSelectAttendance,
}: {
  name: string
  onBack: () => void
  isHRAdmin: boolean
  onNavigate?: (p: Page) => void
  onSelectAttendance?: (name: string) => void
}) {
  const t = useT()
  const [doc, setDoc] = useState<Record<string, any> | null>(null)
  const [generated, setGenerated] = useState<GeneratedAttendance[]>([])
  const [loading, setLoading] = useState(true)
  const [acting, setActing] = useState(false)

  function load() {
    setLoading(true)
    return Promise.all([
      getDoc<Record<string, any>>('Attendance Request', name)
        .then(setDoc)
        .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load attendance request')),
      // The Attendance records HRMS created from this request, via their back-link.
      getList<GeneratedAttendance>('Attendance', {
        fields: ['name', 'attendance_date', 'status', 'docstatus'],
        filters: { attendance_request: name },
        order_by: 'attendance_date asc',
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

  if (loading) return <Loading />
  if (!doc) return null

  const docstatus = Number(doc.docstatus ?? 0)
  const canApprove = isHRAdmin && docstatus === 0
  const canCancel = isHRAdmin && docstatus === 1

  const main = (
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
            {doc.name} · {doc.from_date} → {doc.to_date}
          </div>
        </div>
        <StatusBadge status={docstatusLabel(docstatus)} />
      </div>

      <div>
        <FormSection title="Request">
          <Field label={t.fields.employee} value={doc.employee_name || doc.employee} />
          <Field label={t.fields.company} value={doc.company} />
          <Field label={t.fields.department} value={doc.department} />
          <Field label={t.fields.fromDate} value={doc.from_date} />
          <Field label={t.fields.toDate} value={doc.to_date} />
          <Field label={t.fields.reason} value={doc.reason} />
          <Field label={t.fields.shift} value={doc.shift} />
          <CheckDisplay label={t.fields.halfDay} value={doc.half_day} />
          {!!Number(doc.half_day || 0) && <Field label={t.fields.halfDayDate} value={doc.half_day_date} />}
          <CheckDisplay label={t.fields.includeHolidays} value={doc.include_holidays} />
          <Field label={t.fields.amendedFrom} value={doc.amended_from} />
        </FormSection>

        <FormSection title={t.fields.explanation} collapsed={!doc.explanation}>
          <Field label={t.fields.explanation} value={doc.explanation} />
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
          Generated Attendance ({generated.length})
        </div>
        <div style={{ ...tableWrap }}>
          <table style={{ ...table }}>
            <thead>
              <tr>
                <th style={{ ...th }}>{t.fields.name}</th>
                <th style={{ ...th }}>{t.fields.date}</th>
                <th style={{ ...th }}>{t.fields.status}</th>
                <th style={{ ...th }}>{t.fields.docstatus}</th>
              </tr>
            </thead>
            <tbody>
              {generated.map((a) => {
                const clickable = !!(onNavigate && onSelectAttendance)
                return (
                  <tr
                    key={a.name}
                    style={{ cursor: clickable ? 'pointer' : 'default' }}
                    onClick={() => {
                      if (!clickable) return
                      onSelectAttendance!(a.name)
                      onNavigate!('attendance-form')
                    }}
                  >
                    <td style={{ ...td }}>{a.name}</td>
                    <td style={{ ...td }}>{a.attendance_date}</td>
                    <td style={{ ...td }}>
                      <StatusBadge status={a.status} />
                    </td>
                    <td style={{ ...td }}>
                      <StatusBadge status={['Draft', 'Submitted', 'Cancelled'][a.docstatus]} />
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
                  ? 'None yet — Attendance records are created when this request is approved.'
                  : 'No Attendance records are linked to this request. Every day in the range was a holiday, a weekly off, or already covered by a leave.'
              }
            />
          )}
        </div>
      </div>

      {docstatus === 2 && (
        <div style={{ fontSize: 12.5, color: colors.textMuted, lineHeight: 1.5 }}>
          This request was cancelled, so HRMS cancelled the Attendance records it had created.
        </div>
      )}
    </>
  )

  return (
    <DetailPageLayout
      header={<FormPageHeader backLabel={`← Back to ${t.nav.attendanceRequests}`} onBack={onBack} />}
      main={main}
      doctype="Attendance Request"
      docname={doc.name}
      docCreation={doc.creation}
      docOwner={doc.owner}
      sidebar={
        <>
          <WorkflowPanel
            currentState={docstatusLabel(docstatus)}
            description={
              canApprove
                ? 'Approving submits the request, which creates the Attendance records for its date range. A draft cannot be cancelled — only deleted.'
                : canCancel
                  ? 'Cancelling also cancels the Attendance records this request created.'
                  : 'This request has already been actioned.'
            }
            actions={[
              ...(canApprove
                ? [
                    {
                      label: 'Approve',
                      variant: 'primary' as const,
                      loading: acting,
                      onClick: () => act(() => submitDoc('Attendance Request', name), 'Approve'),
                    },
                    {
                      label: 'Delete Draft',
                      variant: 'danger' as const,
                      loading: acting,
                      // Frappe can only *cancel* a submitted document, so there is no
                      // "reject" state for a draft — deleting it is the only real option.
                      onClick: () => {
                        if (!confirm('Delete this draft request? This cannot be undone.')) return
                        act(async () => {
                          await deleteDoc('Attendance Request', name)
                          onBack()
                        }, 'Delete')
                      },
                    },
                  ]
                : []),
              ...(canCancel
                ? [
                    {
                      label: 'Cancel Request',
                      variant: 'danger' as const,
                      loading: acting,
                      onClick: () => act(() => cancelDoc('Attendance Request', name), 'Cancel'),
                    },
                  ]
                : []),
            ]}
          />
          {docstatus === 0 && isHRAdmin && onNavigate && (
            <button style={{ ...btnPrimary }} onClick={() => onNavigate('attendance-request-form')}>
              {t.common.edit}
            </button>
          )}
        </>
      }
    />
  )
}
