// Named wrappers around the whitelisted hr.api / hrms.api methods used across pages.
import { callMethod, insertDoc } from './client'
import type { Bootstrap, DashboardData, UpcomingEvent } from '../types'

export const getBootstrap = () => callMethod('hr.api.get_bootstrap') as Promise<Bootstrap>
export const getDashboardData = () => callMethod('hr.api.get_dashboard_data') as Promise<DashboardData>
export const getUpcomingEvents = (days = 30) =>
  callMethod('hr.api.get_upcoming_events', { days }) as Promise<UpcomingEvent[]>
export const getLeaveBalanceReport = () =>
  callMethod('hr.api.get_leave_balance_report') as Promise<{ columns: string[]; rows: Record<string, any>[] }>

// ── Link-field option lists ──────────────────────────────────────────────────────
export interface LinkOption {
  value: string
  label: string
}
/** Value/label pairs for a Link field's dropdown. Use this rather than `getList` whenever
 * the docname isn't the human-readable value — an Employee picker built from `getList`
 * shows `HR-EMP-00001` instead of the person's name. */
export const getLinkOptions = (doctype: string, filters?: Record<string, any>) =>
  callMethod('hr.api.get_link_options', { doctype, filters }) as Promise<LinkOption[]>

export interface QuickCreateExtraLink {
  fieldname: string
  doctype: string
  label: string
}

export interface QuickCreateConfig {
  extra_links: QuickCreateExtraLink[]
}

/** Doctypes `LinkField`'s "+ Create New" affordance may offer, with each one's extra
 * required Link fields (e.g. Department needs Company + Organization on this site) — kept
 * server-side (`hr.api.QUICK_CREATE_DOCTYPES`) so the frontend never carries its own copy. */
export const getQuickCreateDoctypes = () =>
  callMethod('hr.api.get_quick_create_doctypes') as Promise<Record<string, QuickCreateConfig>>

/** Creates a new `doctype` record from its name/title plus any declared extra Link fields.
 * Only valid for doctypes returned by `getQuickCreateDoctypes` — see
 * `hr.api.quick_create_link` for the allowlist and why. */
export const quickCreateLink = (doctype: string, value: string, extra?: Record<string, string>) =>
  callMethod('hr.api.quick_create_link', { doctype, value, extra }, 'POST') as Promise<string>

// ── Employee Connections ─────────────────────────────────────────────────────────
export interface EmployeeConnection {
  doctype: string
  count: number
}
export const getEmployeeConnections = (employee: string) =>
  callMethod('hr.api.get_employee_connections', { employee }) as Promise<EmployeeConnection[]>

// ── Generic doc Connections (Salary Structure, Shift Type, …) ────────────────────
export interface DocConnection {
  doctype: string
  fieldname: string
  count: number
}
/** Counts of linked records for a detail page's Connections panel — driven by the
 * server-side `hr.api.CONNECTIONS` allowlist. */
export const getDocConnections = (doctype: string, name: string) =>
  callMethod('hr.api.get_doc_connections', { doctype, name }) as Promise<DocConnection[]>

// ── Holiday List ─────────────────────────────────────────────────────────────────
export interface HolidayRow {
  holiday_date: string
  description: string
  weekly_off: number
}
/** Mirrors the Holiday List form's "Add to Holidays" / "Clear Table" buttons. Runs the real
 * controller method against an unsaved list, so it works before the doc has ever been saved. */
export const holidayListAutofill = (params: {
  action: 'weekly_off' | 'local' | 'clear'
  from_date: string
  to_date: string
  weekly_off?: string
  country?: string
  subdivision?: string
  holidays: HolidayRow[]
}) => callMethod('hr.api.holiday_list_autofill', params, 'POST') as Promise<HolidayRow[]>

export const holidayListCountries = () =>
  callMethod('hr.api.holiday_list_countries') as Promise<{
    countries: { value: string; label: string }[]
    subdivisions_by_country: Record<string, string[]>
  }>

// ── Reports ──────────────────────────────────────────────────────────────────────
export interface ReportFilterSpec {
  fieldname: string
  label: string
  fieldtype: 'Date' | 'Select' | 'Link' | 'Check' | 'Int' | 'Float' | 'Data'
  options?: string | (string | { value: string | number; label: string })[]
  default?: string | number | null
  reqd?: number
}
export interface HRReport {
  name: string
  report_type: string
  ref_doctype: string
  module: string
  is_standard: string
  group: string
  description: string | null
  filters: ReportFilterSpec[]
}
export interface ReportColumn {
  fieldname: string
  label: string
  fieldtype: string
  options?: string | null
  width?: number | null
}
export interface ReportResult {
  columns: ReportColumn[]
  rows: (string | number | null)[][]
  total: number
}
/** Only the reports the current user is allowed to run — the backend applies each report's
 * own `Has Role` table, so this matches the subset Desk would show them. */
// export const getHRReports = () => callMethod('hr.reports_api.get_hr_reports') as Promise<HRReport[]>
export const getHRReports = async () => {
  const reports = await callMethod(
    'hr.reports_api.get_hr_reports'
  ) as HRReport[]

  const HIDDEN_REPORTS = [
    "Salary Register",
    "Leave Ledger",
    "Employee Exits",
    "Employee Analytics",
    "Recruitment Analytics",
    "Income Tax Computation",
    "Salary Register",
    "Income Tax Deductions",
    "Salary Payments via ECS",
    "Project Profitability",
    "Recruitment Funnel",
    "Provident Fund Deductions",
    "Professional Tax Deductions",
    "Salary Payments Based On Payment Mode",
    "Bank Remittance",
    "Monthly Attendance Sheet",
    "Employee Leave Balance",
    // Add more report names here
  ]

  return reports.filter(
    report => !HIDDEN_REPORTS.includes(report.name)
  )
}
export const runHRReport = (report_name: string, filters: Record<string, any>) =>
  callMethod('hr.reports_api.run_hr_report', { report_name, filters }, 'POST') as Promise<ReportResult>

/** Same report data as `runHRReport`, packaged server-side as an .xlsx and returned as a
 * plain base64 string (not a file response — see `hr.api.export_report_excel` for why). */
export const exportReportExcel = (report_name: string, filters: Record<string, any>) =>
  callMethod('hr.api.export_report_excel', { report_name, filters }, 'POST') as Promise<string>

export interface ChartPoint {
  label: string
  value: number
}
export const getAttendanceSummary = (days = 30) =>
  callMethod('hr.api.get_attendance_summary', { days }) as Promise<ChartPoint[]>
export const getLeaveTypeSummary = () => callMethod('hr.api.get_leave_type_summary') as Promise<ChartPoint[]>
export const getExpenseClaimSummaryByStatus = () =>
  callMethod('hr.api.get_expense_claim_summary_by_status') as Promise<ChartPoint[]>
export const getRecruitmentFunnel = () => callMethod('hr.api.get_recruitment_funnel') as Promise<ChartPoint[]>

export interface HRNotification {
  name: string
  subject: string
  read: number
  document_type?: string
  document_name?: string
  creation: string
}
export const getNotificationCount = () => callMethod('hr.api.get_notification_count') as Promise<number>
export const getNotifications = (limit = 30) =>
  callMethod('hr.api.get_notifications', { limit }) as Promise<HRNotification[]>
export const markNotificationRead = (name: string) =>
  callMethod('hr.api.mark_notification_read', { name }, 'POST')
export const markAllNotificationsRead = () => callMethod('hr.api.mark_all_notifications_read', {}, 'POST')

export interface DocComment {
  name: string
  owner: string
  creation: string
  content: string
  comment_by: string
  comment_email: string
}
export const getDocComments = (doctype: string, docname: string) =>
  callMethod('hr.api.get_doc_comments', { doctype, docname }) as Promise<DocComment[]>
export const postDocComment = (doctype: string, docname: string, content: string) =>
  callMethod('hr.api.post_doc_comment', { doctype, docname, content }, 'POST')

export interface DocVersion {
  name: string
  owner: string
  creation: string
  data: string
}
export const getDocVersions = (doctype: string, docname: string) =>
  callMethod('hr.api.get_doc_versions', { doctype, docname }) as Promise<DocVersion[]>

export const getCurrentEmployeeInfo = () => callMethod('hrms.api.get_current_employee_info')
export const getAllEmployees = () => callMethod('hrms.api.get_all_employees')

export const getLeaveApplications = (employee: string, approver_id?: string, for_approval = false, limit?: number) =>
  callMethod('hrms.api.get_leave_applications', { employee, approver_id, for_approval, limit })
export const getLeaveBalanceMap = () => callMethod('hrms.api.get_leave_balance_map')
export const getLeaveTypes = (employee: string, date: string) =>
  callMethod('hrms.api.get_leave_types', { employee, date })
export const getLeaveApprovalDetails = (employee: string) =>
  callMethod('hrms.api.get_leave_approval_details', { employee })
export const getHolidaysForEmployee = (employee: string) =>
  callMethod('hrms.api.get_holidays_for_employee', { employee })

export const getExpenseClaims = (employee: string, approver_id?: string, for_approval = false, limit?: number) =>
  callMethod('hrms.api.get_expense_claims', { employee, approver_id, for_approval, limit })
export const getExpenseClaimTypes = () => callMethod('hrms.api.get_expense_claim_types')
export const getExpenseApprovalDetails = (employee: string) =>
  callMethod('hrms.api.get_expense_approval_details', { employee })
export const getCompanyCostCenterAndExpenseAccount = (company: string) =>
  callMethod('hrms.api.get_company_cost_center_and_expense_account', { company }) as Promise<{
    cost_center: string | null
    default_expense_claim_payable_account: string | null
  }>

/** `hrms.api.download_salary_slip` internally calls `download_pdf()`, which sets
 * `frappe.local.response.type = "pdf"` as a side effect — Frappe's whitelisted-method
 * dispatcher checks that BEFORE building a response, and when it's set to a
 * binary/file type it streams `frappe.local.response.filecontent` raw and skips the
 * normal `{"message": ...}` JSON envelope entirely, ignoring whatever the Python
 * function actually returned. So fetching this through the generic JSON `callMethod`
 * (which does `res.text()` then `JSON.parse()`) reads raw PDF bytes as UTF-8 text,
 * mangling them — that's what produced the "damaged file" Adobe Acrobat error. The
 * fix is to not fetch it via JS at all: point the browser straight at the endpoint URL
 * and let it handle the binary response as a normal file download, same as any plain
 * download link. */
export function salarySlipDownloadUrl(name: string): string {
  return `/api/method/hrms.api.download_salary_slip?name=${encodeURIComponent(name)}`
}

// ── Payroll Entry lifecycle (Fill Employee Details / Create Salary Slips / Submit Salary Slips) ──
export const runPayrollEntryAction = (
  name: string,
  action: 'fill_employee_details' | 'create_salary_slips' | 'submit_salary_slips'
) => callMethod('hr.api.run_payroll_entry_action', { name, action }, 'POST') as Promise<Record<string, any>>

export const getAttendanceCalendarEvents = (from_date: string, to_date: string) =>
  callMethod('hrms.api.get_attendance_calendar_events', { from_date, to_date })
export interface TodayCheckin {
  log_type: 'IN' | 'OUT'
  time: string
}
export const getTodayCheckins = () => callMethod('hr.api.get_today_checkins') as Promise<TodayCheckin[]>
export const checkInOut = (log_type: 'IN' | 'OUT') =>
  callMethod('hr.api.check_in_out', { log_type }, 'POST') as Promise<{ time: string }>
export const getShifts = () => callMethod('hrms.api.get_shifts')
export const getAttendanceRequests = (employee: string, for_approval = false, limit?: number) =>
  callMethod('hrms.api.get_attendance_requests', { employee, for_approval, limit })
export const getShiftRequestApprovers = (employee: string) =>
  callMethod('hrms.api.get_shift_request_approvers', { employee }) as Promise<{ name: string; full_name: string }[]>

// ── Data Import (locked to Employee Checkin — see DataImportPage) ───────────────────
// Frappe's native "Data Import" doctype/engine is reused as-is, just always pinned to
// `reference_doctype: "Employee Checkin"` and `import_type: "Insert New Records"` from the
// client side — this app deliberately doesn't expose arbitrary-doctype import.
export interface DataImportStatus {
  status: 'Pending' | 'Success' | 'Partial Success' | 'Error' | 'Timed Out'
  success?: number
  failed?: number
  total_records?: number
}
export const createCheckinDataImport = () =>
  insertDoc<{ name: string }>('Data Import', {
    reference_doctype: 'Employee Checkin',
    import_type: 'Insert New Records',
  })

/** Kicks off the actual import. Runs as a background job unless the site is in developer
 * mode or the scheduler is inactive (in which case Frappe runs it inline) — so by the time
 * this resolves the import may already be done, or may still be Pending; callers must poll
 * `getDataImportStatus` either way. Returns `true` if a new job was enqueued, `false` if one
 * for this Data Import was already running. */
export const startDataImport = (data_import: string) =>
  callMethod('frappe.core.doctype.data_import.data_import.form_start_import', { data_import }, 'POST') as Promise<boolean>

export const getDataImportStatus = (data_import_name: string) =>
  callMethod('frappe.core.doctype.data_import.data_import.get_import_status', { data_import_name }) as Promise<DataImportStatus>

export interface DataImportLog {
  success: number
  docname?: string
  messages?: string
  exception?: string
  row_indexes?: string
}
export const getDataImportLogs = (data_import: string) =>
  callMethod('frappe.core.doctype.data_import.data_import.get_import_logs', { data_import }) as Promise<DataImportLog[]>

/** Same response-type trap fixed for `salarySlipDownloadUrl` above — `download_template`
 * calls `Exporter.build_response()`, which sets `frappe.response.type = "csv"`/`"xlsx"`
 * directly instead of returning JSON, so it must be opened as a plain URL/download link,
 * never fetched through the JSON `callMethod` helper. */
export function checkinImportTemplateUrl(fileType: 'CSV' | 'Excel' = 'CSV'): string {
  const exportFields = { 'Employee Checkin': ['employee', 'time', 'log_type'] }
  const qs = new URLSearchParams({
    doctype: 'Employee Checkin',
    export_fields: JSON.stringify(exportFields),
    export_records: 'blank_template',
    file_type: fileType,
  })
  return `/api/method/frappe.core.doctype.data_import.data_import.download_template?${qs.toString()}`
}

// ── Biometric Upload (biometric_integration app — already-existing manual-import path) ──
export interface BiometricProcessResult {
  created: number
  skipped: number
  message?: string
}
export const processBiometricFile = (docname: string) =>
  callMethod('biometric_integration.api.biometric.process_biometric_file', { docname }, 'POST') as Promise<BiometricProcessResult>
