import { useEffect, useState } from 'react'
import { getDoc, getList, cancelDoc } from '../api/client'
import { runPayrollEntryAction } from '../api/hr'
import type { Page, PayrollEntry } from '../types'
import { FormPageHeader, FormSection, Field, CheckDisplay, Loading, StatusBadge, colors, tableWrap, table, th, td } from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { WorkflowPanel, type WorkflowAction } from '../components/WorkflowPanel'
import { useT } from '../i18n'
import { showError, showSuccess } from '../components/Toast'

const DOCSTATUS = ['Draft', 'Submitted', 'Cancelled']

interface LinkedSlipRow {
  name: string
  employee: string
  employee_name?: string
  status: string
  gross_pay?: number
  total_deduction?: number
  net_pay?: number
}

export function PayrollEntryDetailPage({
  name,
  onBack,
  isHRAdmin,
  onNavigate,
  onSelectSalarySlip,
}: {
  name: string
  onBack: () => void
  isHRAdmin: boolean
  onNavigate?: (p: Page) => void
  onSelectSalarySlip?: (name: string) => void
}) {
  const t = useT()
  const [doc, setDoc] = useState<PayrollEntry | null>(null)
  const [slips, setSlips] = useState<LinkedSlipRow[]>([])
  const [loading, setLoading] = useState(true)
  const [acting, setActing] = useState<string | null>(null)
  // Set once "Fill Employee Details" has been run in this session and came back with zero
  // rows — that's the moment the user needs the "why is this empty?" guidance most.
  const [fillReturnedNone, setFillReturnedNone] = useState(false)

  function load() {
    setLoading(true)
    const docLoad = getDoc<PayrollEntry>('Payroll Entry', name).then(setDoc)
    const slipLoad = getList<LinkedSlipRow>('Salary Slip', {
      fields: ['name', 'employee', 'employee_name', 'status', 'gross_pay', 'total_deduction', 'net_pay'],
      filters: { payroll_entry: name },
      order_by: 'employee_name asc',
    })
      .then(setSlips)
      // Non-fatal: the entry itself is the page's subject; a slips query failure (e.g. no
      // read permission on Salary Slip) must not blank the whole page.
      .catch(() => setSlips([]))
    return Promise.all([docLoad, slipLoad])
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load payroll entry'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name])

  async function runAction(action: 'fill_employee_details' | 'create_salary_slips' | 'submit_salary_slips', label: string) {
    setActing(action)
    try {
      const updated = await runPayrollEntryAction(name, action)
      if (action === 'fill_employee_details') {
        const count = (updated?.employees || []).length
        setFillReturnedNone(count === 0)
        showSuccess(count === 0 ? 'Fill Employee Details found no matching employees' : `${label} completed — ${count} employee(s)`)
      } else {
        showSuccess(`${label} completed`)
      }
      await load()
    } catch (e) {
      showError(e instanceof Error ? e.message : `Failed to run ${label}`)
    } finally {
      setActing(null)
    }
  }

  async function cancelEntry() {
    setActing('cancel')
    try {
      await cancelDoc('Payroll Entry', name)
      showSuccess('Payroll entry cancelled')
      await load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to cancel payroll entry')
    } finally {
      setActing(null)
    }
  }

  function openSlip(slipName: string) {
    if (!onNavigate || !onSelectSalarySlip) return
    onSelectSalarySlip(slipName)
    onNavigate('salary-slip-detail')
  }

  if (loading) return <Loading />
  if (!doc) return null

  const docstatus = Number(doc.docstatus ?? 0)
  const employees = doc.employees || []
  const hasEmployees = employees.length > 0
  const slipsCreated = !!Number(doc.salary_slips_created || 0)
  const slipsSubmitted = !!Number(doc.salary_slips_submitted || 0)
  const singleDay = doc.start_date === doc.end_date

  const actions: WorkflowAction[] = []
  if (isHRAdmin && docstatus === 0 && doc.status !== 'Queued') {
    actions.push({
      label: hasEmployees ? 'Re-fetch Employee Details' : 'Fill Employee Details',
      onClick: () => runAction('fill_employee_details', 'Fill Employee Details'),
      loading: acting === 'fill_employee_details',
    })
  }
  if (isHRAdmin && hasEmployees && !slipsCreated && docstatus === 0) {
    actions.push({
      label: 'Create Salary Slips',
      onClick: () => runAction('create_salary_slips', 'Create Salary Slips'),
      loading: acting === 'create_salary_slips',
    })
  }
  if (isHRAdmin && slipsCreated && !slipsSubmitted) {
    actions.push({
      label: 'Submit Salary Slips',
      onClick: () => runAction('submit_salary_slips', 'Submit Salary Slips'),
      loading: acting === 'submit_salary_slips',
    })
  }
  if (isHRAdmin && (docstatus === 0 || docstatus === 1)) {
    actions.push({
      label: 'Cancel Payroll Entry',
      onClick: cancelEntry,
      variant: 'danger',
      loading: acting === 'cancel',
    })
  }

  return (
    <DetailPageLayout
      header={<FormPageHeader backLabel={`← Back to ${t.nav.payrollEntries}`} onBack={onBack} />}
      doctype="Payroll Entry"
      docname={doc.name}
      sidebar={
        <WorkflowPanel
          currentState={doc.status}
          description="Run these in order: Fill Employee Details → Create Salary Slips → Submit Salary Slips. Fill Employee Details only picks up employees whose Salary Structure Assignment matches this entry's Company, Currency and Payroll Payable Account exactly."
          actions={actions}
        />
      }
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
              <div style={{ fontSize: 18, fontWeight: 700, color: colors.text }}>{doc.name}</div>
              <div style={{ fontSize: 12.5, color: colors.textMuted }}>
                {doc.start_date} → {doc.end_date} · {doc.company}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
              <StatusBadge status={doc.status} />
              <StatusBadge status={DOCSTATUS[docstatus]} />
            </div>
          </div>

          {doc.error_message && (
            <div style={{ background: colors.dangerSoft, color: colors.danger, borderRadius: 8, padding: '11px 15px', fontSize: 12.5 }}>
              {/* Frappe embeds Desk links (<a href="/app/...">) in error messages — render as plain text. */}
              {doc.error_message.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()}
            </div>
          )}

          <FormSection title="Overview">
            <Field label={t.fields.company} value={doc.company} />
            <Field label="Posting Date" value={doc.posting_date} />
            <Field label={t.fields.payrollFrequency} value={doc.payroll_frequency} />
            <Field label="Start Date" value={doc.start_date} />
            <Field label="End Date" value={doc.end_date} />
            <Field label={t.fields.status} value={doc.status} />
          </FormSection>

          <FormSection title="Progress" hint="Updated by each workflow step">
            <Field label="Number of Employees" value={doc.number_of_employees ?? 0} />
            <CheckDisplay label="Salary Slips Created" value={doc.salary_slips_created} />
            <CheckDisplay label="Salary Slips Submitted" value={doc.salary_slips_submitted} />
          </FormSection>

          <FormSection title="Filters" collapsed>
            <Field label={t.fields.department} value={doc.department} />
            <Field label={t.fields.designation} value={doc.designation} />
            <Field label="Branch" value={doc.branch} />
          </FormSection>

          <FormSection title="Accounting & Payment" collapsed>
            <Field label="Cost Center" value={doc.cost_center} />
            <Field label={t.fields.currency} value={doc.currency} />
            <Field label="Exchange Rate" value={doc.exchange_rate} />
            <Field label="Payroll Payable Account" value={doc.payroll_payable_account} />
            <Field label="Payment Account" value={doc.payment_account} />
          </FormSection>

          <div>
            <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 8, color: colors.text }}>
              Employees ({employees.length})
            </div>
            {employees.length === 0 ? (
              <>
                <div style={{ color: colors.textMuted, fontSize: 13, marginBottom: 10 }}>
                  No employees yet — run "Fill Employee Details" from the panel on the right.
                </div>
                {(fillReturnedNone || docstatus === 0) && (
                  <div
                    style={{
                      background: colors.warningSoft,
                      color: colors.warning,
                      borderRadius: 9,
                      padding: '11px 15px',
                      fontSize: 12.5,
                      lineHeight: 1.55,
                    }}
                  >
                    <div style={{ fontWeight: 700, marginBottom: 4 }}>
                      {fillReturnedNone ? 'Why did Fill Employee Details find nobody?' : 'Before you run Fill Employee Details'}
                    </div>
                    <div>
                      Employees are matched via their <strong>submitted Salary Structure Assignment</strong>, which must agree with this
                      entry on Company, Currency and — most often missed — the <strong>Payroll Payable Account</strong> (this entry uses{' '}
                      <strong>{doc.payroll_payable_account || 'not set'}</strong>; an assignment pointing at a different account, e.g.
                      "Creditors" instead of "Payroll Payable", is silently skipped).
                      {singleDay && (
                        <>
                          {' '}
                          Also note this entry's period is a <strong>single day</strong> ({doc.start_date}) — only assignments effective on
                          exactly that date qualify, so single-day ranges rarely match anyone. Widen Start/End Date to the full payroll
                          period if that isn't intentional.
                        </>
                      )}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div style={{ ...tableWrap }}>
                <table style={{ ...table }}>
                  <thead>
                    <tr>
                      <th style={{ ...th }}>#</th>
                      <th style={{ ...th }}>Employee</th>
                      <th style={{ ...th }}>Employee Name</th>
                      <th style={{ ...th }}>Department</th>
                      <th style={{ ...th }}>Designation</th>
                      <th style={{ ...th }}>Salary Withheld?</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employees.map((e, i) => (
                      <tr key={i}>
                        <td style={{ ...td }}>{i + 1}</td>
                        <td style={{ ...td }}>{e.employee}</td>
                        <td style={{ ...td }}>{e.employee_name || ''}</td>
                        <td style={{ ...td }}>{e.department || ''}</td>
                        <td style={{ ...td }}>{e.designation || ''}</td>
                        <td style={{ ...td }}>{Number(e.is_salary_withheld || 0) ? 'Yes' : 'No'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div>
            <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 8, color: colors.text }}>
              Salary Slips ({slips.length})
            </div>
            {slips.length === 0 ? (
              <div style={{ color: colors.textMuted, fontSize: 13 }}>
                No salary slips linked to this payroll entry yet — they appear here after "Create Salary Slips".
              </div>
            ) : (
              <div style={{ ...tableWrap }}>
                <table style={{ ...table }}>
                  <thead>
                    <tr>
                      <th style={{ ...th }}>Salary Slip</th>
                      <th style={{ ...th }}>Employee</th>
                      <th style={{ ...th }}>Gross Pay</th>
                      <th style={{ ...th }}>Total Deduction</th>
                      <th style={{ ...th }}>Net Pay</th>
                      <th style={{ ...th }}>{t.fields.status}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {slips.map((s) => (
                      <tr
                        key={s.name}
                        style={{ cursor: onNavigate ? 'pointer' : 'default' }}
                        onClick={() => openSlip(s.name)}
                      >
                        <td style={{ ...td }}>{s.name}</td>
                        <td style={{ ...td }}>{s.employee_name || s.employee}</td>
                        <td style={{ ...td }}>{s.gross_pay ?? 0}</td>
                        <td style={{ ...td }}>{s.total_deduction ?? 0}</td>
                        <td style={{ ...td }}>{s.net_pay ?? 0}</td>
                        <td style={{ ...td }}>
                          <StatusBadge status={s.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      }
    />
  )
}
