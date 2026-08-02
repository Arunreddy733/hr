import { useEffect, useState } from 'react'
import type { Bootstrap, Page } from './types'
import { getBootstrap, getNotificationCount } from './api/hr'
import { logout as apiLogout, refreshCsrfToken } from './api/client'
import { AppSidebar } from './components/AppSidebar'
import { TopBar } from './components/TopBar'
import { colors, Loading, applyTheme } from './components/common'
import { applyFilterTheme } from './components/FilterSection'
import { ToastHost } from './components/Toast'
import { applyStoredLang, useT } from './i18n'
import { PAGE_ID_KEY, DOCTYPE_ROUTE, parseHash, buildHash } from './routing'

import { LoginPage } from './pages/LoginPage'
import { DashboardPage } from './pages/DashboardPage'
import { EmployeesPage } from './pages/EmployeesPage'
import { EmployeeDetailPage } from './pages/EmployeeDetailPage'
import { EmployeeFormPage } from './pages/EmployeeFormPage'
import { AttendancePage } from './pages/AttendancePage'
import { AttendanceFormPage } from './pages/AttendanceFormPage'
import { AttendanceRequestsPage } from './pages/AttendanceRequestsPage'
import { AttendanceRequestDetailPage } from './pages/AttendanceRequestDetailPage'
import { AttendanceRequestFormPage } from './pages/AttendanceRequestFormPage'
import { LeaveApplyPage } from './pages/LeaveApplyPage'
import { LeavesPage } from './pages/LeavesPage'
import { LeaveApplicationFormPage } from './pages/LeaveApplicationFormPage'
import { LeaveApprovalsPage } from './pages/LeaveApprovalsPage'
import { LeaveTypesPage } from './pages/LeaveTypesPage'
import { LeaveTypeFormPage } from './pages/LeaveTypeFormPage'
import { LeaveAllocationsPage } from './pages/LeaveAllocationsPage'
import { LeaveAllocationFormPage } from './pages/LeaveAllocationFormPage'
import { HolidayListsPage } from './pages/HolidayListsPage'
import { HolidayListFormPage } from './pages/HolidayListFormPage'
import { ReportsPage } from './pages/ReportsPage'
import { ReportViewPage } from './pages/ReportViewPage'
import { ExpenseApplyPage } from './pages/ExpenseApplyPage'
import { ExpensesPage } from './pages/ExpensesPage'
import { ExpenseClaimFormPage } from './pages/ExpenseClaimFormPage'
import { ExpenseApprovalsPage } from './pages/ExpenseApprovalsPage'
import { SalarySlipsPage } from './pages/SalarySlipsPage'
import { SalarySlipDetailPage } from './pages/SalarySlipDetailPage'
import { SalaryComponentsPage } from './pages/SalaryComponentsPage'
import { SalaryComponentFormPage } from './pages/SalaryComponentFormPage'
import { SalaryStructuresPage } from './pages/SalaryStructuresPage'
import { SalaryStructureFormPage } from './pages/SalaryStructureFormPage'
import { SalaryStructureDetailPage } from './pages/SalaryStructureDetailPage'
import { SalaryStructureAssignmentsPage } from './pages/SalaryStructureAssignmentsPage'
import { SalaryStructureAssignmentFormPage } from './pages/SalaryStructureAssignmentFormPage'
import { SalaryStructureAssignmentDetailPage } from './pages/SalaryStructureAssignmentDetailPage'
import { PayrollEntriesPage } from './pages/PayrollEntriesPage'
import { PayrollEntryFormPage } from './pages/PayrollEntryFormPage'
import { PayrollEntryDetailPage } from './pages/PayrollEntryDetailPage'
import { IncomeTaxSlabsPage } from './pages/IncomeTaxSlabsPage'
import { IncomeTaxSlabFormPage } from './pages/IncomeTaxSlabFormPage'
import { PayrollPeriodsPage } from './pages/PayrollPeriodsPage'
import { PayrollPeriodFormPage } from './pages/PayrollPeriodFormPage'
import { AdditionalSalariesPage } from './pages/AdditionalSalariesPage'
import { AdditionalSalaryFormPage } from './pages/AdditionalSalaryFormPage'
import { LeaveEncashmentsPage } from './pages/LeaveEncashmentsPage'
import { LeaveEncashmentFormPage } from './pages/LeaveEncashmentFormPage'
import { EmployeeBenefitApplicationsPage } from './pages/EmployeeBenefitApplicationsPage'
import { EmployeeBenefitApplicationFormPage } from './pages/EmployeeBenefitApplicationFormPage'
import { EmployeeBenefitClaimsPage } from './pages/EmployeeBenefitClaimsPage'
import { EmployeeBenefitClaimFormPage } from './pages/EmployeeBenefitClaimFormPage'
import { PayrollSettingsPage } from './pages/PayrollSettingsPage'
import { JobOpeningsPage } from './pages/JobOpeningsPage'
import { JobOpeningFormPage } from './pages/JobOpeningFormPage'
import { JobApplicantsPage } from './pages/JobApplicantsPage'
import { JobApplicantFormPage } from './pages/JobApplicantFormPage'
import { InterviewsPage } from './pages/InterviewsPage'
import { InterviewFormPage } from './pages/InterviewFormPage'
import { AppraisalCyclesPage } from './pages/AppraisalCyclesPage'
import { AppraisalCycleFormPage } from './pages/AppraisalCycleFormPage'
import { AppraisalsPage } from './pages/AppraisalsPage'
import { AppraisalFormPage } from './pages/AppraisalFormPage'
import { AppraisalCreatePage } from './pages/AppraisalCreatePage'
import { ShiftTypesPage } from './pages/ShiftTypesPage'
import { ShiftTypeFormPage } from './pages/ShiftTypeFormPage'
import { ShiftAssignmentsPage } from './pages/ShiftAssignmentsPage'
import { ShiftAssignmentFormPage } from './pages/ShiftAssignmentFormPage'
import { ShiftAssignmentDetailPage } from './pages/ShiftAssignmentDetailPage'
import { ShiftRequestsPage } from './pages/ShiftRequestsPage'
import { ShiftRequestDetailPage } from './pages/ShiftRequestDetailPage'
import { ShiftRequestFormPage } from './pages/ShiftRequestFormPage'
import { UsersPage } from './pages/UsersPage'
import { CompaniesPage } from './pages/CompaniesPage'
import { CompanyFormPage } from './pages/CompanyFormPage'
import { UserProfileFormPage } from './pages/UserProfileFormPage'
import { DataImportPage } from './pages/DataImportPage'
import { BiometricUploadPage } from './pages/BiometricUploadPage'

function App() {
  const t = useT()
  const [checkingSession, setCheckingSession] = useState(true)
  const [boot, setBoot] = useState<Bootstrap | null>(null)
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('hr_dark') === '1')
  const [unreadCount, setUnreadCount] = useState(0)
  const [viewingOwnProfile, setViewingOwnProfile] = useState(false)

  // Restore page + selected-record id from the URL hash on first mount, so a refresh or a
  // browser back/forward click lands back on the same doctype record instead of always
  // resetting to the dashboard.
  const [initialRoute] = useState(() => parseHash())
  const idFor = (key: string) => (PAGE_ID_KEY[initialRoute.page] === key ? initialRoute.id : '')

  const [page, setPage] = useState<Page>(initialRoute.page)
  const [selectedEmployee, setSelectedEmployee] = useState<string>(idFor('employee'))
  const [selectedSalarySlip, setSelectedSalarySlip] = useState<string>(idFor('salarySlip'))
  const [selectedSalaryComponent, setSelectedSalaryComponent] = useState<string>(idFor('salaryComponent'))
  const [selectedSalaryStructure, setSelectedSalaryStructure] = useState<string>(idFor('salaryStructure'))
  const [selectedSalaryStructureAssignment, setSelectedSalaryStructureAssignment] = useState<string>(idFor('salaryStructureAssignment'))
  const [selectedPayrollEntry, setSelectedPayrollEntry] = useState<string>(idFor('payrollEntry'))
  const [selectedIncomeTaxSlab, setSelectedIncomeTaxSlab] = useState<string>(idFor('incomeTaxSlab'))
  const [selectedPayrollPeriod, setSelectedPayrollPeriod] = useState<string>(idFor('payrollPeriod'))
  const [selectedAdditionalSalary, setSelectedAdditionalSalary] = useState<string>(idFor('additionalSalary'))
  const [selectedLeaveEncashment, setSelectedLeaveEncashment] = useState<string>(idFor('leaveEncashment'))
  const [selectedBenefitApplication, setSelectedBenefitApplication] = useState<string>(idFor('benefitApplication'))
  const [selectedBenefitClaim, setSelectedBenefitClaim] = useState<string>(idFor('benefitClaim'))
  const [selectedAppraisal, setSelectedAppraisal] = useState<string>(idFor('appraisal'))
  const [selectedAppraisalCycle, setSelectedAppraisalCycle] = useState<string>(idFor('appraisalCycle'))
  const [selectedLeaveApplication, setSelectedLeaveApplication] = useState<string>(idFor('leaveApplication'))
  const [selectedExpenseClaim, setSelectedExpenseClaim] = useState<string>(idFor('expenseClaim'))
  const [selectedAttendance, setSelectedAttendance] = useState<string>(idFor('attendance'))
  const [selectedAttendanceRequest, setSelectedAttendanceRequest] = useState<string>(idFor('attendanceRequest'))
  const [selectedJobOpening, setSelectedJobOpening] = useState<string>(idFor('jobOpening'))
  const [selectedJobApplicant, setSelectedJobApplicant] = useState<string>(idFor('jobApplicant'))
  const [selectedInterview, setSelectedInterview] = useState<string>(idFor('interview'))
  const [selectedShiftType, setSelectedShiftType] = useState<string>(idFor('shiftType'))
  const [selectedShiftAssignment, setSelectedShiftAssignment] = useState<string>(idFor('shiftAssignment'))
  const [selectedShiftRequest, setSelectedShiftRequest] = useState<string>(idFor('shiftRequest'))
  const [selectedUser, setSelectedUser] = useState<string>(idFor('user'))
  const [selectedCompany, setSelectedCompany] = useState<string>(idFor('company'))
  const [selectedLeaveType, setSelectedLeaveType] = useState<string>(idFor('leaveType'))
  const [selectedLeaveAllocation, setSelectedLeaveAllocation] = useState<string>(idFor('leaveAllocation'))
  const [selectedHolidayList, setSelectedHolidayList] = useState<string>(idFor('holidayList'))
  const [selectedReport, setSelectedReport] = useState<string>(idFor('report'))

  const idValues: Record<string, string> = {
    employee: selectedEmployee,
    salarySlip: selectedSalarySlip,
    salaryComponent: selectedSalaryComponent,
    salaryStructure: selectedSalaryStructure,
    salaryStructureAssignment: selectedSalaryStructureAssignment,
    payrollEntry: selectedPayrollEntry,
    incomeTaxSlab: selectedIncomeTaxSlab,
    payrollPeriod: selectedPayrollPeriod,
    additionalSalary: selectedAdditionalSalary,
    leaveEncashment: selectedLeaveEncashment,
    benefitApplication: selectedBenefitApplication,
    benefitClaim: selectedBenefitClaim,
    appraisal: selectedAppraisal,
    appraisalCycle: selectedAppraisalCycle,
    leaveApplication: selectedLeaveApplication,
    expenseClaim: selectedExpenseClaim,
    attendance: selectedAttendance,
    attendanceRequest: selectedAttendanceRequest,
    jobOpening: selectedJobOpening,
    jobApplicant: selectedJobApplicant,
    interview: selectedInterview,
    shiftType: selectedShiftType,
    shiftAssignment: selectedShiftAssignment,
    shiftRequest: selectedShiftRequest,
    user: selectedUser,
    company: selectedCompany,
    leaveType: selectedLeaveType,
    leaveAllocation: selectedLeaveAllocation,
    holidayList: selectedHolidayList,
    report: selectedReport,
  }
  const idSetters: Record<string, (v: string) => void> = {
    employee: setSelectedEmployee,
    salarySlip: setSelectedSalarySlip,
    salaryComponent: setSelectedSalaryComponent,
    salaryStructure: setSelectedSalaryStructure,
    salaryStructureAssignment: setSelectedSalaryStructureAssignment,
    payrollEntry: setSelectedPayrollEntry,
    incomeTaxSlab: setSelectedIncomeTaxSlab,
    payrollPeriod: setSelectedPayrollPeriod,
    additionalSalary: setSelectedAdditionalSalary,
    leaveEncashment: setSelectedLeaveEncashment,
    benefitApplication: setSelectedBenefitApplication,
    benefitClaim: setSelectedBenefitClaim,
    appraisal: setSelectedAppraisal,
    appraisalCycle: setSelectedAppraisalCycle,
    leaveApplication: setSelectedLeaveApplication,
    expenseClaim: setSelectedExpenseClaim,
    attendance: setSelectedAttendance,
    attendanceRequest: setSelectedAttendanceRequest,
    jobOpening: setSelectedJobOpening,
    jobApplicant: setSelectedJobApplicant,
    interview: setSelectedInterview,
    shiftType: setSelectedShiftType,
    shiftAssignment: setSelectedShiftAssignment,
    shiftRequest: setSelectedShiftRequest,
    user: setSelectedUser,
    company: setSelectedCompany,
    leaveType: setSelectedLeaveType,
    leaveAllocation: setSelectedLeaveAllocation,
    holidayList: setSelectedHolidayList,
    report: setSelectedReport,
  }

  const currentIdKey = PAGE_ID_KEY[page]
  const currentId = currentIdKey ? idValues[currentIdKey] : ''

  // Keep the URL hash in sync with page/id — creates a history entry on every navigation
  // so refresh and back/forward land on the same record instead of the dashboard.
  useEffect(() => {
    const hash = buildHash(page, currentId)
    if (window.location.hash !== hash) {
      window.history.pushState(null, '', hash)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, currentId])

  // Browser back/forward fires 'popstate' (not 'hashchange', since we navigate via
  // pushState) — sync React state back from the URL.
  useEffect(() => {
    function onPopState() {
      const r = parseHash()
      setPage(r.page)
      const key = PAGE_ID_KEY[r.page]
      if (key) idSetters[key](r.id)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function loadBootstrap() {
    // Also refreshes the CSRF token for the current session — covers the case where the
    // page is opened fresh while already logged in (e.g. after a browser restart or a
    // long-lived tab) so the very first write of the session never hits a stale token.
    return getBootstrap()
      .then((b) => {
        setBoot(b)
        refreshCsrfToken().catch(() => {})
      })
      .catch(() => setBoot(null))
  }

  useEffect(() => {
    applyStoredLang()
    loadBootstrap().finally(() => setCheckingSession(false))
  }, [])

  // Re-applied on EVERY render, not just when `darkMode` changes. `colors`/`card`/`tableWrap`/
  // etc. are plain mutable module-level objects — that's what lets every page pick up a theme
  // switch without individually subscribing to anything. The fragile part: Vite's dev-server
  // hot-reload re-executes a module (resetting `export const colors = {...}` back to its
  // light-mode literal) whenever a file in its dependency graph is saved, but React Fast
  // Refresh preserves component state (`darkMode` stays `true`) — so a HMR update while dark
  // mode is on silently desyncs the mutable singleton from the React state that's supposed to
  // drive it, and nothing re-applies it because the effect below only fires on a `darkMode`
  // value CHANGE, not on a HMR remount. Calling it unconditionally in the render body (not an
  // effect) makes it self-healing: the very next render after any such reset re-applies the
  // correct palette immediately, rather than needing another click or a hard refresh. This is
  // cheap (plain property assignment, no I/O) so doing it every render is not a performance
  // concern.
  applyTheme(darkMode)
  applyFilterTheme()

  useEffect(() => {
    localStorage.setItem('hr_dark', darkMode ? '1' : '0')
  }, [darkMode])

  useEffect(() => {
    if (!boot) return
    getNotificationCount().then(setUnreadCount).catch(() => {})
  }, [boot])

  function toggleDark() {
    setDarkMode((v) => !v)
  }

  if (checkingSession) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loading />
      </div>
    )
  }

  if (!boot) {
    return (
      <LoginPage
        onLoggedIn={() => {
          setCheckingSession(true)
          loadBootstrap().finally(() => setCheckingSession(false))
        }}
      />
    )
  }

  async function handleLogout() {
    await apiLogout().catch(() => {})
    setBoot(null)
  }

  const employee = boot.employee
  const isHRAdmin = boot.is_hr_admin

  function navigate(p: Page) {
    setPage(p)
  }

  /** Resolves a notification's `document_type`/`document_name` (or any doctype we know a
   * route for) to the right page + selected-record id, and navigates there. */
  function navigateToDoc(doctype: string, name: string) {
    const route = DOCTYPE_ROUTE[doctype]
    if (!route) return
    idSetters[route.idKey]?.(name)
    navigate(route.page)
  }

  /** Clears the selected-record id for a doctype — used by the Connections panel before it
   * opens a create form, so form pages that take a `name` prop (e.g. Shift Request) open
   * blank instead of reopening the last-viewed record in edit mode. */
  function resetDocSelection(doctype: string) {
    const route = DOCTYPE_ROUTE[doctype]
    if (route) idSetters[route.idKey]?.('')
  }

  let body: React.ReactNode = null
  switch (page) {
    case 'dashboard':
      body = <DashboardPage onNavigate={navigate} isHRAdmin={isHRAdmin} />
      break
    case 'employees':
      body = (
        <EmployeesPage
          onNavigate={navigate}
          onSelectEmployee={(name) => setSelectedEmployee(name)}
          isHRAdmin={isHRAdmin}
        />
      )
      break
    case 'employee-detail':
      body = (
        <EmployeeDetailPage name={selectedEmployee} onBack={() => navigate('employees')} isHRAdmin={isHRAdmin} onNavigate={navigate} />
      )
      break
    case 'employee-form':
      body = <EmployeeFormPage onBack={() => navigate('employees')} />
      break
    case 'attendance':
      body = (
        <AttendancePage
          employee={employee}
          isHRAdmin={isHRAdmin}
          onNavigate={navigate}
          onSelect={setSelectedAttendance}
        />
      )
      break
    case 'attendance-form':
      body = (
        <AttendanceFormPage
          name={selectedAttendance || undefined}
          onBack={() => navigate('attendance')}
          isHRAdmin={isHRAdmin}
          onSelect={setSelectedAttendance}
        />
      )
      break
    case 'attendance-requests':
      body = (
        <AttendanceRequestsPage
          employee={employee}
          isHRAdmin={isHRAdmin}
          onNavigate={navigate}
          onSelect={setSelectedAttendanceRequest}
        />
      )
      break
    case 'attendance-request-detail':
      body = (
        <AttendanceRequestDetailPage
          name={selectedAttendanceRequest}
          onBack={() => navigate('attendance-requests')}
          isHRAdmin={isHRAdmin}
          onNavigate={navigate}
          onSelectAttendance={setSelectedAttendance}
        />
      )
      break
    case 'attendance-request-form':
      body = (
        <AttendanceRequestFormPage
          employee={employee}
          name={selectedAttendanceRequest || undefined}
          onBack={() => navigate('attendance-requests')}
          isHRAdmin={isHRAdmin}
        />
      )
      break
    case 'leave-apply':
      body = (
        <LeaveApplyPage
          employee={employee}
          onNavigate={navigate}
          isHRAdmin={isHRAdmin}
          onCreateForEmployee={() => {
            setSelectedLeaveApplication('')
            navigate('leave-application-form')
          }}
        />
      )
      break
    case 'leaves':
      body = (
        <LeavesPage
          employee={employee}
          isHRAdmin={isHRAdmin}
          onNavigate={navigate}
          onSelect={setSelectedLeaveApplication}
        />
      )
      break
    case 'leave-application-form':
      body = (
        <LeaveApplicationFormPage
          name={selectedLeaveApplication || undefined}
          onBack={() => navigate('leaves')}
          isHRAdmin={isHRAdmin}
          user={boot.user}
        />
      )
      break
    case 'leave-approvals':
      body = <LeaveApprovalsPage employee={employee} user={boot.user} />
      break
    case 'leave-types':
      body = <LeaveTypesPage onNavigate={navigate} onSelect={setSelectedLeaveType} isHRAdmin={isHRAdmin} />
      break
    case 'leave-type-form':
      body = (
        <LeaveTypeFormPage
          name={selectedLeaveType || undefined}
          onBack={() => navigate('leave-types')}
          isHRAdmin={isHRAdmin}
        />
      )
      break
    case 'leave-allocations':
      body = <LeaveAllocationsPage onNavigate={navigate} onSelect={setSelectedLeaveAllocation} isHRAdmin={isHRAdmin} />
      break
    case 'leave-allocation-form':
      body = (
        <LeaveAllocationFormPage
          name={selectedLeaveAllocation || undefined}
          onBack={() => navigate('leave-allocations')}
          isHRAdmin={isHRAdmin}
        />
      )
      break
    case 'holiday-lists':
      body = <HolidayListsPage onNavigate={navigate} onSelect={setSelectedHolidayList} isHRAdmin={isHRAdmin} />
      break
    case 'holiday-list-form':
      body = (
        <HolidayListFormPage
          name={selectedHolidayList || undefined}
          onBack={() => navigate('holiday-lists')}
          isHRAdmin={isHRAdmin}
        />
      )
      break
    case 'reports':
      body = <ReportsPage onNavigate={navigate} onSelect={setSelectedReport} />
      break
    case 'report-view':
      body = <ReportViewPage reportName={selectedReport} onBack={() => navigate('reports')} />
      break
    case 'expense-apply':
      body = (
        <ExpenseApplyPage
          employee={employee}
          onNavigate={navigate}
          isHRAdmin={isHRAdmin}
          onCreateForEmployee={() => {
            setSelectedExpenseClaim('')
            navigate('expense-claim-form')
          }}
        />
      )
      break
    case 'expenses':
      body = (
        <ExpensesPage
          employee={employee}
          isHRAdmin={isHRAdmin}
          onNavigate={navigate}
          onSelect={setSelectedExpenseClaim}
        />
      )
      break
    case 'expense-claim-form':
      body = (
        <ExpenseClaimFormPage
          name={selectedExpenseClaim || undefined}
          onBack={() => navigate('expenses')}
          isHRAdmin={isHRAdmin}
        />
      )
      break
    case 'expense-approvals':
      body = <ExpenseApprovalsPage employee={employee} user={boot.user} />
      break
    case 'salary-slips':
      body = (
        <SalarySlipsPage
          employee={employee}
          isHRAdmin={isHRAdmin}
          onNavigate={navigate}
          onSelect={setSelectedSalarySlip}
        />
      )
      break
    case 'salary-slip-detail':
      body = <SalarySlipDetailPage name={selectedSalarySlip} onBack={() => navigate('salary-slips')} />
      break
    case 'salary-components':
      body = <SalaryComponentsPage onNavigate={navigate} onSelect={setSelectedSalaryComponent} isHRAdmin={isHRAdmin} />
      break
    case 'salary-component-form':
      body = (
        <SalaryComponentFormPage
          name={selectedSalaryComponent || undefined}
          onBack={() => navigate('salary-components')}
          isHRAdmin={isHRAdmin}
        />
      )
      break
    case 'salary-structures':
      body = <SalaryStructuresPage onNavigate={navigate} onSelect={setSelectedSalaryStructure} isHRAdmin={isHRAdmin} />
      break
    case 'salary-structure-form':
      body = <SalaryStructureFormPage onBack={() => navigate('salary-structures')} />
      break
    case 'salary-structure-detail':
      body = (
        <SalaryStructureDetailPage
          name={selectedSalaryStructure}
          onBack={() => navigate('salary-structures')}
          isHRAdmin={isHRAdmin}
          onNavigate={navigate}
          onResetSelection={resetDocSelection}
        />
      )
      break
    case 'salary-structure-assignments':
      body = (
        <SalaryStructureAssignmentsPage
          onNavigate={navigate}
          onSelect={setSelectedSalaryStructureAssignment}
          isHRAdmin={isHRAdmin}
        />
      )
      break
    case 'salary-structure-assignment-form':
      body = <SalaryStructureAssignmentFormPage onBack={() => navigate('salary-structure-assignments')} />
      break
    case 'salary-structure-assignment-detail':
      body = (
        <SalaryStructureAssignmentDetailPage
          name={selectedSalaryStructureAssignment}
          onBack={() => navigate('salary-structure-assignments')}
          isHRAdmin={isHRAdmin}
        />
      )
      break
    case 'payroll-entries':
      body = <PayrollEntriesPage onNavigate={navigate} onSelect={setSelectedPayrollEntry} isHRAdmin={isHRAdmin} />
      break
    case 'payroll-entry-form':
      body = <PayrollEntryFormPage onBack={() => navigate('payroll-entries')} onSelect={setSelectedPayrollEntry} />
      break
    case 'payroll-entry-detail':
      body = (
        <PayrollEntryDetailPage
          name={selectedPayrollEntry}
          onBack={() => navigate('payroll-entries')}
          isHRAdmin={isHRAdmin}
          onNavigate={navigate}
          onSelectSalarySlip={setSelectedSalarySlip}
        />
      )
      break
    case 'income-tax-slabs':
      body = <IncomeTaxSlabsPage onNavigate={navigate} onSelect={setSelectedIncomeTaxSlab} isHRAdmin={isHRAdmin} />
      break
    case 'income-tax-slab-form':
      body = (
        <IncomeTaxSlabFormPage
          name={selectedIncomeTaxSlab || undefined}
          onBack={() => navigate('income-tax-slabs')}
          isHRAdmin={isHRAdmin}
          onNavigate={navigate}
          onResetSelection={resetDocSelection}
        />
      )
      break
    case 'payroll-periods':
      body = <PayrollPeriodsPage onNavigate={navigate} onSelect={setSelectedPayrollPeriod} isHRAdmin={isHRAdmin} />
      break
    case 'payroll-period-form':
      body = (
        <PayrollPeriodFormPage
          name={selectedPayrollPeriod || undefined}
          onBack={() => navigate('payroll-periods')}
          isHRAdmin={isHRAdmin}
        />
      )
      break
    case 'additional-salaries':
      body = <AdditionalSalariesPage onNavigate={navigate} onSelect={setSelectedAdditionalSalary} isHRAdmin={isHRAdmin} />
      break
    case 'additional-salary-form':
      body = (
        <AdditionalSalaryFormPage
          name={selectedAdditionalSalary || undefined}
          onBack={() => navigate('additional-salaries')}
          isHRAdmin={isHRAdmin}
        />
      )
      break
    case 'leave-encashments':
      body = <LeaveEncashmentsPage onNavigate={navigate} onSelect={setSelectedLeaveEncashment} isHRAdmin={isHRAdmin} />
      break
    case 'leave-encashment-form':
      body = (
        <LeaveEncashmentFormPage
          name={selectedLeaveEncashment || undefined}
          onBack={() => navigate('leave-encashments')}
          isHRAdmin={isHRAdmin}
        />
      )
      break
    case 'benefit-applications':
      body = <EmployeeBenefitApplicationsPage onNavigate={navigate} onSelect={setSelectedBenefitApplication} isHRAdmin={isHRAdmin} />
      break
    case 'benefit-application-form':
      body = (
        <EmployeeBenefitApplicationFormPage
          name={selectedBenefitApplication || undefined}
          onBack={() => navigate('benefit-applications')}
          isHRAdmin={isHRAdmin}
        />
      )
      break
    case 'benefit-claims':
      body = <EmployeeBenefitClaimsPage onNavigate={navigate} onSelect={setSelectedBenefitClaim} isHRAdmin={isHRAdmin} />
      break
    case 'benefit-claim-form':
      body = (
        <EmployeeBenefitClaimFormPage
          name={selectedBenefitClaim || undefined}
          onBack={() => navigate('benefit-claims')}
          isHRAdmin={isHRAdmin}
        />
      )
      break
    case 'payroll-settings':
      body = <PayrollSettingsPage isSystemManager={boot.is_system_manager} />
      break
    case 'job-openings':
      body = <JobOpeningsPage onNavigate={navigate} onSelect={setSelectedJobOpening} />
      break
    case 'job-opening-form':
      body = (
        <JobOpeningFormPage
          name={selectedJobOpening || undefined}
          onBack={() => navigate('job-openings')}
          isHRAdmin={isHRAdmin}
        />
      )
      break
    case 'job-applicants':
      body = <JobApplicantsPage onNavigate={navigate} onSelect={setSelectedJobApplicant} />
      break
    case 'job-applicant-form':
      body = (
        <JobApplicantFormPage
          name={selectedJobApplicant || undefined}
          onBack={() => navigate('job-applicants')}
          isHRAdmin={isHRAdmin}
        />
      )
      break
    case 'interviews':
      body = <InterviewsPage onNavigate={navigate} onSelect={setSelectedInterview} />
      break
    case 'interview-form':
      body = (
        <InterviewFormPage
          name={selectedInterview || undefined}
          onBack={() => navigate('interviews')}
          isHRAdmin={isHRAdmin}
        />
      )
      break
    case 'appraisal-cycles':
      body = <AppraisalCyclesPage onNavigate={navigate} onSelect={setSelectedAppraisalCycle} />
      break
    case 'appraisal-cycle-form':
      body = (
        <AppraisalCycleFormPage
          name={selectedAppraisalCycle || undefined}
          onBack={() => navigate('appraisal-cycles')}
          isHRAdmin={isHRAdmin}
          onNavigate={navigate}
          onResetSelection={resetDocSelection}
        />
      )
      break
    case 'appraisals':
      body = (
        <AppraisalsPage
          employee={employee}
          isHRAdmin={isHRAdmin}
          onNavigate={navigate}
          onSelect={setSelectedAppraisal}
        />
      )
      break
    case 'appraisal-form':
      body = <AppraisalFormPage name={selectedAppraisal} onBack={() => navigate('appraisals')} />
      break
    case 'appraisal-create':
      body = <AppraisalCreatePage employee={employee} isHRAdmin={isHRAdmin} onBack={() => navigate('appraisals')} />
      break
    case 'shift-types':
      body = <ShiftTypesPage onNavigate={navigate} onSelect={setSelectedShiftType} />
      break
    case 'shift-type-form':
      body = (
        <ShiftTypeFormPage
          name={selectedShiftType || undefined}
          onBack={() => navigate('shift-types')}
          isHRAdmin={isHRAdmin}
          onNavigate={navigate}
          onResetSelection={resetDocSelection}
        />
      )
      break
    case 'shift-assignments':
      body = (
        <ShiftAssignmentsPage
          employee={employee}
          isHRAdmin={isHRAdmin}
          onNavigate={navigate}
          onSelect={setSelectedShiftAssignment}
        />
      )
      break
    case 'shift-assignment-form':
      body = <ShiftAssignmentFormPage onBack={() => navigate('shift-assignments')} />
      break
    case 'shift-assignment-detail':
      body = <ShiftAssignmentDetailPage name={selectedShiftAssignment} onBack={() => navigate('shift-assignments')} isHRAdmin={isHRAdmin} />
      break
    case 'shift-requests':
      body = (
        <ShiftRequestsPage
          employee={employee}
          user={boot.user}
          isHRAdmin={isHRAdmin}
          onNavigate={navigate}
          onSelect={setSelectedShiftRequest}
        />
      )
      break
    case 'shift-request-detail':
      body = (
        <ShiftRequestDetailPage
          name={selectedShiftRequest}
          onBack={() => navigate('shift-requests')}
          isHRAdmin={isHRAdmin}
          user={boot.user}
          onNavigate={navigate}
          onSelectAssignment={setSelectedShiftAssignment}
        />
      )
      break
    case 'shift-request-form':
      body = (
        <ShiftRequestFormPage
          employee={employee}
          name={selectedShiftRequest || undefined}
          onBack={() => navigate('shift-requests')}
          isHRAdmin={isHRAdmin}
        />
      )
      break
    case 'data-import':
      body = <DataImportPage isHRAdmin={isHRAdmin} />
      break
    case 'biometric-upload':
      body = <BiometricUploadPage isHRAdmin={isHRAdmin} />
      break
    case 'companies':
      body = <CompaniesPage onNavigate={navigate} onSelect={setSelectedCompany} isSystemManager={boot.is_system_manager} />
      break
    case 'company-form':
      body = (
        <CompanyFormPage
          name={selectedCompany || undefined}
          onBack={() => navigate('companies')}
          isSystemManager={boot.is_system_manager}
        />
      )
      break
    case 'users':
      body = <UsersPage onNavigate={navigate} onSelect={setSelectedUser} />
      break
    case 'users-form':
      body = (
        <UserProfileFormPage
          name={selectedUser || undefined}
          onBack={() => {
            if (viewingOwnProfile) {
              setViewingOwnProfile(false)
              navigate('dashboard')
            } else {
              navigate('users')
            }
          }}
        />
      )
      break
    default:
      body = null
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: colors.bg }}>
      <AppSidebar page={page} onNavigate={navigate} isHRAdmin={isHRAdmin} isSystemManager={boot.is_system_manager} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <TopBar
          title={t.pages[page]}
          user={boot.user}
          unreadCount={unreadCount}
          darkMode={darkMode}
          onCountChange={setUnreadCount}
          onToggleDark={toggleDark}
          onViewProfile={() => {
            setSelectedUser(boot.user.name)
            setViewingOwnProfile(true)
            navigate('users-form')
          }}
          onNavigateToDoc={navigateToDoc}
          onLogout={handleLogout}
        />
        <main style={{ padding: 28 }}>{body}</main>
      </div>
      <ToastHost />
    </div>
  )
}

export default App
