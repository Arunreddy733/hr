// The Employee doctype's editable fields, grouped the way Desk's tabs group them.
// Shared by EmployeeFormPage (create) and EmployeeDetailPage (view/edit) so the two can
// never drift apart on field coverage.

export interface EmpFieldSpec {
  fieldname: string
  label: string
  type?: 'text' | 'date' | 'number' | 'email'
  select?: string[]
  /** Link target — rendered with LinkField so the label is human-readable. */
  link?: string
  linkFilters?: Record<string, any>
  textarea?: boolean
  reqd?: boolean
}

export interface EmpSection {
  title: string
  collapsed?: boolean
  fields: EmpFieldSpec[]
}

export const EMPLOYEE_SECTIONS: EmpSection[] = [
  {
    title: 'Basic Information',
    fields: [
      { fieldname: 'salutation', label: 'Salutation', link: 'Salutation' },
      { fieldname: 'first_name', label: 'First Name', reqd: true },
      { fieldname: 'middle_name', label: 'Middle Name' },
      { fieldname: 'last_name', label: 'Last Name' },
      { fieldname: 'company', label: 'Company', link: 'Company', reqd: true },
      { fieldname: 'status', label: 'Status', select: ['Active', 'Inactive', 'Suspended', 'Left'], reqd: true },
      { fieldname: 'gender', label: 'Gender', link: 'Gender', reqd: true },
      { fieldname: 'date_of_birth', label: 'Date of Birth', type: 'date', reqd: true },
      { fieldname: 'date_of_joining', label: 'Date of Joining', type: 'date', reqd: true },
      { fieldname: 'employee_number', label: 'Employee Number' },
      // { fieldname: 'image', label: 'Image URL' },
    ],
  },
  {
    title: 'Company Details',
    fields: [
      { fieldname: 'department', label: 'Department', link: 'Department' },
      { fieldname: 'designation', label: 'Designation', link: 'Designation' },
      { fieldname: 'reports_to', label: 'Reports To', link: 'Employee', linkFilters: { status: 'Active' } },
      { fieldname: 'branch', label: 'Branch', link: 'Branch' },
      { fieldname: 'grade', label: 'Grade', link: 'Employee Grade' },
      { fieldname: 'employment_type', label: 'Employment Type', link: 'Employment Type' },
      { fieldname: 'job_applicant', label: 'Job Applicant', link: 'Job Applicant' },
    ],
  },
  {
    title: 'Attendance & Shift',
    fields: [
      { fieldname: 'holiday_list', label: 'Holiday List', link: 'Holiday List' },
      { fieldname: 'default_shift', label: 'Default Shift', link: 'Shift Type' },
      { fieldname: 'attendance_device_id', label: 'Attendance Device ID (Biometric/RF tag ID)' },
    ],
  },
  {
    title: 'Approvers',
    fields: [
      { fieldname: 'leave_approver', label: 'Leave Approver', link: 'User', linkFilters: { enabled: 1, user_type: 'System User' } },
      { fieldname: 'expense_approver', label: 'Expense Approver', link: 'User', linkFilters: { enabled: 1, user_type: 'System User' } },
      { fieldname: 'shift_request_approver', label: 'Shift Request Approver', link: 'User', linkFilters: { enabled: 1, user_type: 'System User' } },
    ],
  },
  {
    title: 'Joining Details',
    collapsed: true,
    fields: [
      { fieldname: 'scheduled_confirmation_date', label: 'Offer Date', type: 'date' },
      { fieldname: 'final_confirmation_date', label: 'Confirmation Date', type: 'date' },
      { fieldname: 'contract_end_date', label: 'Contract End Date', type: 'date' },
      { fieldname: 'notice_number_of_days', label: 'Notice (days)', type: 'number' },
      { fieldname: 'date_of_retirement', label: 'Date of Retirement', type: 'date' },
    ],
  },
  {
    title: 'Address & Contacts',
    collapsed: true,
    fields: [
      { fieldname: 'cell_number', label: 'Mobile' },
      { fieldname: 'company_email', label: 'Company Email', type: 'email' },
      { fieldname: 'personal_email', label: 'Personal Email', type: 'email' },
      { fieldname: 'prefered_contact_email', label: 'Preferred Contact Email', select: ['', 'Company Email', 'Personal Email', 'User ID'] },
      { fieldname: 'current_accommodation_type', label: 'Current Address Is', select: ['', 'Rented', 'Owned'] },
      { fieldname: 'current_address', label: 'Current Address', textarea: true },
      { fieldname: 'permanent_accommodation_type', label: 'Permanent Address Is', select: ['', 'Rented', 'Owned'] },
      { fieldname: 'permanent_address', label: 'Permanent Address', textarea: true },
    ],
  },
  {
    title: 'Emergency Contact',
    collapsed: true,
    fields: [
      { fieldname: 'person_to_be_contacted', label: 'Emergency Contact Name' },
      { fieldname: 'emergency_phone_number', label: 'Emergency Phone' },
      { fieldname: 'relation', label: 'Relation' },
    ],
  },
  {
    title: 'Personal Details',
    collapsed: true,
    fields: [
      { fieldname: 'marital_status', label: 'Marital Status', select: ['', 'Single', 'Married', 'Divorced', 'Widowed'] },
      { fieldname: 'blood_group', label: 'Blood Group', select: ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] },
      { fieldname: 'family_background', label: 'Family Background', textarea: true },
      { fieldname: 'health_details', label: 'Health Details', textarea: true },
      { fieldname: 'passport_number', label: 'Passport Number' },
      { fieldname: 'date_of_issue', label: 'Date of Issue', type: 'date' },
      { fieldname: 'valid_upto', label: 'Valid Upto', type: 'date' },
      { fieldname: 'place_of_issue', label: 'Place of Issue' },
      { fieldname: 'bio', label: 'Bio / Cover Letter', textarea: true },
    ],
  },
  {
    title: 'Salary & Bank',
    collapsed: true,
    fields: [
      { fieldname: 'salary_currency', label: 'Salary Currency', link: 'Currency' },
      { fieldname: 'ctc', label: 'Cost to Company (CTC)', type: 'number' },
      { fieldname: 'salary_mode', label: 'Salary Mode', select: ['', 'Bank', 'Cash', 'Cheque'] },
      { fieldname: 'bank_name', label: 'Bank Name' },
      { fieldname: 'bank_ac_no', label: 'Bank A/C No.' },
      { fieldname: 'iban', label: 'IBAN' },
      { fieldname: 'ifsc_code', label: 'IFSC Code' },
      { fieldname: 'micr_code', label: 'MICR Code' },
      { fieldname: 'pan_number', label: 'PAN Number' },
      { fieldname: 'provident_fund_account', label: 'Provident Fund Account' },
      { fieldname: 'payroll_cost_center', label: 'Payroll Cost Center', link: 'Cost Center' },
    ],
  },
  {
    title: 'Health Insurance',
    collapsed: true,
    fields: [
      { fieldname: 'health_insurance_provider', label: 'Health Insurance Provider', link: 'Employee Health Insurance' },
      { fieldname: 'health_insurance_no', label: 'Health Insurance No' },
    ],
  },
  {
    title: 'Employee Exit',
    collapsed: true,
    fields: [
      { fieldname: 'resignation_letter_date', label: 'Resignation Letter Date', type: 'date' },
      { fieldname: 'relieving_date', label: 'Relieving Date', type: 'date' },
      { fieldname: 'reason_for_leaving', label: 'Reason for Leaving', textarea: true },
      { fieldname: 'leave_encashed', label: 'Leave Encashed?', select: ['', 'Yes', 'No'] },
      { fieldname: 'encashment_date', label: 'Encashment Date', type: 'date' },
      { fieldname: 'held_on', label: 'Exit Interview Held On', type: 'date' },
      { fieldname: 'new_workplace', label: 'New Workplace' },
      { fieldname: 'feedback', label: 'Feedback', textarea: true },
    ],
  },
]

export const ALL_EMPLOYEE_FIELDS: EmpFieldSpec[] = EMPLOYEE_SECTIONS.flatMap((s) => s.fields)
