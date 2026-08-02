export type Page =
  | 'dashboard'
  | 'employees'
  | 'employee-detail'
  | 'employee-form'
  | 'attendance'
  | 'attendance-form'
  | 'attendance-requests'
  | 'attendance-request-detail'
  | 'attendance-request-form'
  | 'leaves'
  | 'leave-apply'
  | 'leave-application-form'
  | 'leave-approvals'
  | 'leave-types'
  | 'leave-type-form'
  | 'leave-allocations'
  | 'leave-allocation-form'
  | 'holiday-lists'
  | 'holiday-list-form'
  | 'reports'
  | 'report-view'
  | 'expenses'
  | 'expense-apply'
  | 'expense-claim-form'
  | 'expense-approvals'
  | 'salary-slips'
  | 'salary-slip-detail'
  | 'salary-components'
  | 'salary-component-form'
  | 'salary-structures'
  | 'salary-structure-form'
  | 'salary-structure-detail'
  | 'salary-structure-assignments'
  | 'salary-structure-assignment-form'
  | 'salary-structure-assignment-detail'
  | 'payroll-entries'
  | 'payroll-entry-form'
  | 'payroll-entry-detail'
  | 'income-tax-slabs'
  | 'income-tax-slab-form'
  | 'payroll-periods'
  | 'payroll-period-form'
  | 'additional-salaries'
  | 'additional-salary-form'
  | 'leave-encashments'
  | 'leave-encashment-form'
  | 'benefit-applications'
  | 'benefit-application-form'
  | 'benefit-claims'
  | 'benefit-claim-form'
  | 'payroll-settings'
  | 'job-openings'
  | 'job-opening-form'
  | 'job-applicants'
  | 'job-applicant-form'
  | 'interviews'
  | 'interview-form'
  | 'appraisal-cycles'
  | 'appraisal-cycle-form'
  | 'appraisals'
  | 'appraisal-form'
  | 'appraisal-create'
  | 'shift-types'
  | 'shift-type-form'
  | 'shift-assignments'
  | 'shift-assignment-form'
  | 'shift-assignment-detail'
  | 'shift-requests'
  | 'shift-request-detail'
  | 'shift-request-form'
  | 'users'
  | 'companies'
  | 'company-form'
  | 'users-form'
  | 'data-import'
  | 'biometric-upload'

export interface CurrentUser {
  name: string
  full_name: string
  user_image: string | null
}

export interface CurrentEmployee {
  name: string
  employee_name: string
  designation: string | null
  department: string | null
  company: string | null
  reports_to: string | null
  user_id: string | null
  image?: string | null
}

export interface Bootstrap {
  user: CurrentUser
  roles: string[]
  employee: CurrentEmployee | null
  is_hr_admin: boolean
  is_system_manager: boolean
}

export interface DashboardData {
  employee: CurrentEmployee | null
  today_attendance: string | null
  pending_leave_approvals: number
  pending_expense_approvals: number
  my_open_leaves: number
  leave_balance: Record<string, { allocated_leaves: number; balance_leaves: number }>
  unread_notifications: number
}

export interface UpcomingEvent {
  type: 'holiday' | 'birthday'
  date: string
  title: string
}

export interface Employee {
  name: string
  employee_name: string
  designation?: string | null
  department?: string | null
  company?: string | null
  status?: string
  user_id?: string | null
  image?: string | null
  date_of_joining?: string | null
  cell_number?: string | null
  company_email?: string | null
  personal_email?: string | null
  reports_to?: string | null
  gender?: string | null
}

export interface LeaveApplication {
  name: string
  employee: string
  employee_name: string
  leave_type: string
  from_date: string
  to_date: string
  half_day?: number
  total_leave_days: number
  leave_balance?: number
  description?: string
  leave_approver?: string
  status: 'Open' | 'Approved' | 'Rejected' | 'Cancelled'
  posting_date: string
}

export interface ExpenseClaimDetailRow {
  expense_type: string
  amount: number
  description?: string
}

export interface ExpenseClaim {
  name: string
  employee: string
  employee_name: string
  approval_status: 'Draft' | 'Approved' | 'Rejected'
  status: string
  expense_approver?: string
  total_claimed_amount: number
  total_sanctioned_amount?: number
  grand_total?: number
  posting_date: string
  company: string
  expenses?: ExpenseClaimDetailRow[]
}

export interface SalarySlip {
  name: string
  employee: string
  employee_name: string
  posting_date: string
  start_date: string
  end_date: string
  status: string
  gross_pay: number
  net_pay: number
  total_deduction: number
  company: string
  salary_structure?: string | null
}

export interface SalaryComponentAccountRow {
  company: string
  account: string
}

export interface SalaryComponent {
  name: string
  salary_component_abbr: string
  type: 'Earning' | 'Deduction'
  is_tax_applicable?: number
  depends_on_payment_days?: number
  do_not_include_in_total?: number
  statistical_component?: number
  is_flexible_benefit?: number
  variable_based_on_taxable_salary?: number
  amount_based_on_formula?: number
  formula?: string | null
  amount?: number | null
  round_to_the_nearest_integer?: number
  exempted_from_income_tax?: number
  is_income_tax_component?: number
  remove_if_zero_valued?: number
  disabled?: number
  description?: string | null
  accounts?: SalaryComponentAccountRow[]
}

export interface SalaryDetailRow {
  salary_component: string
  amount_based_on_formula?: number
  formula?: string | null
  amount?: number | string | null
  condition?: string | null
  statistical_component?: number
  do_not_include_in_total?: number
}

export interface SalaryStructure {
  name: string
  company: string
  letter_head?: string | null
  is_active: 'Yes' | 'No'
  payroll_frequency?: string
  is_default?: 'Yes' | 'No'
  salary_slip_based_on_timesheet?: number
  hour_rate?: number | null
  earnings?: SalaryDetailRow[]
  deductions?: SalaryDetailRow[]
  mode_of_payment?: string | null
  payment_account?: string | null
  currency: string
  docstatus?: number
  amended_from?: string | null
}

export interface SalaryStructureAssignment {
  name: string
  employee: string
  employee_name?: string
  department?: string | null
  designation?: string | null
  salary_structure: string
  from_date: string
  company: string
  base?: number | null
  variable?: number | null
  income_tax_slab?: string | null
  currency: string
  payroll_payable_account?: string | null
  docstatus?: number
  amended_from?: string | null
}

export interface PayrollEmployeeDetail {
  employee: string
  employee_name?: string
  department?: string | null
  designation?: string | null
  is_salary_withheld?: number
}

export interface PayrollEntry {
  name: string
  posting_date: string
  payroll_frequency?: string
  company: string
  branch?: string | null
  department?: string | null
  designation?: string | null
  number_of_employees?: number
  employees?: PayrollEmployeeDetail[]
  start_date: string
  end_date: string
  cost_center: string
  project?: string | null
  payment_account?: string | null
  currency: string
  exchange_rate: number
  payroll_payable_account: string
  status: string
  error_message?: string | null
  salary_slips_created?: number
  salary_slips_submitted?: number
  docstatus?: number
  amended_from?: string | null
}

export interface TaxableSalarySlabRow {
  from_amount: number | string
  to_amount?: number | string | null
  percent_deduction: number | string
  condition?: string | null
}

export interface IncomeTaxSlab {
  name: string
  effective_from: string
  company?: string | null
  currency: string
  allow_tax_exemption?: number
  standard_tax_exemption_amount?: number | null
  disabled?: number
  tax_relief_limit?: number | null
  slabs?: TaxableSalarySlabRow[]
  docstatus?: number
  amended_from?: string | null
}

export interface AdditionalSalary {
  name: string
  employee: string
  employee_name?: string
  department?: string | null
  company: string
  salary_component: string
  /** Earning/Deduction — copied server-side from the Salary Component, always read-only. */
  type?: string
  amount: number
  currency: string
  overwrite_salary_structure_amount?: number
  deduct_full_tax_on_selected_payroll_date?: number
  payroll_date?: string | null
  is_recurring?: number
  from_date?: string | null
  to_date?: string | null
  disabled?: number
  ref_doctype?: string | null
  ref_docname?: string | null
  docstatus?: number
  amended_from?: string | null
}

export interface LeaveEncashment {
  name: string
  leave_period: string
  employee: string
  employee_name?: string
  department?: string | null
  leave_type: string
  leave_allocation?: string | null
  leave_balance?: number
  actual_encashable_days?: number
  encashment_days?: number
  encashment_amount?: number
  encashment_date?: string | null
  additional_salary?: string | null
  currency: string
  company: string
  pay_via_payment_entry?: number
  paid_amount?: number
  status?: string
  docstatus?: number
  amended_from?: string | null
}

export interface EmployeeBenefitDetailRow {
  earning_component: string
  pay_against_benefit_claim?: number
  max_benefit_amount?: number
  amount: number | string
}

export interface EmployeeBenefitApplication {
  name: string
  employee: string
  employee_name?: string
  department?: string | null
  date: string
  payroll_period: string
  max_benefits?: number
  remaining_benefit?: number
  employee_benefits?: EmployeeBenefitDetailRow[]
  total_amount?: number
  pro_rata_dispensed_amount?: number
  currency: string
  company: string
  docstatus?: number
  amended_from?: string | null
}

export interface EmployeeBenefitClaim {
  name: string
  employee: string
  employee_name?: string
  department?: string | null
  claim_date: string
  earning_component: string
  max_amount_eligible?: number
  pay_against_benefit_claim?: number
  claimed_amount: number
  salary_slip?: string | null
  attachments?: string | null
  currency: string
  company: string
  docstatus?: number
  amended_from?: string | null
}

export interface PayrollSettings {
  payroll_based_on?: string
  consider_unmarked_attendance_as?: string
  include_holidays_in_total_working_days?: number
  consider_marked_attendance_on_holidays?: number
  daily_wages_fraction_for_half_day?: number
  max_working_hours_against_timesheet?: number
  email_salary_slip_to_employee?: number
  encrypt_salary_slips_in_emails?: number
  password_policy?: string | null
  sender?: string | null
  sender_email?: string | null
  email_template?: string | null
  disable_rounded_total?: number
  show_leave_balances_in_salary_slip?: number
  process_payroll_accounting_entry_based_on_employee?: number
}

export interface PayrollPeriod {
  name: string
  company: string
  start_date: string
  end_date: string
}

export interface JobOpening {
  name: string
  job_title: string
  designation?: string
  department?: string
  status: string
  company?: string
  no_of_positions?: number
}

export interface JobApplicant {
  name: string
  applicant_name: string
  email_id: string
  job_title: string
  status: string
  designation?: string
  phone_number?: string
}

export interface Interview {
  name: string
  job_applicant: string
  interview_round: string
  scheduled_on: string
  from_time?: string
  to_time?: string
  status: string
}

export interface AppraisalCycle {
  name: string
  start_date: string
  end_date: string
  kra_evaluation_method?: string
}

export interface Appraisal {
  name: string
  employee: string
  employee_name: string
  appraisal_cycle: string
  /** Appraisal has no real `status` field in HRMS — this is derived client-side from
   * `docstatus` (Draft/Submitted/Cancelled), never fetched from the API directly. */
  status: string
  docstatus?: number
  final_score?: number
}

export interface ShiftAssignment {
  name: string
  employee: string
  employee_name: string
  shift_type: string
  start_date: string
  end_date?: string
  status: string
}

export interface ShiftType {
  name: string
  start_time: string
  end_time: string
  holiday_list?: string | null
  determine_check_in_and_check_out?: string
  working_hours_calculation_based_on?: string
  working_hours_threshold_for_half_day?: number
  working_hours_threshold_for_absent?: number
  begin_check_in_before_shift_start_time?: number
  allow_check_out_after_shift_end_time?: number
  enable_auto_attendance?: number
  process_attendance_after?: string
  mark_auto_attendance_on_holidays?: number
  enable_late_entry_marking?: number
  late_entry_grace_period?: number
  enable_early_exit_marking?: number
  early_exit_grace_period?: number
  auto_update_last_sync?: number
  color?: string | null
  last_sync_of_checkin?: string | null
}

export interface ShiftRequest {
  name: string
  employee: string
  employee_name: string
  shift_type: string
  from_date: string
  to_date?: string
  status: string
}
