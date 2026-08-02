import type { Page } from '../types'
import { colors } from './common'
import { useT } from '../i18n'

interface NavItem {
  page: Page
  labelKey: keyof ReturnType<typeof useT>['nav']
  hrOnly?: boolean
  sysAdminOnly?: boolean
}

interface NavGroup {
  titleKey?: keyof ReturnType<typeof useT>['nav']
  items: NavItem[]
}

const NAV: NavGroup[] = [
  { items: [{ page: 'dashboard', labelKey: 'dashboard' }] },
  {
    titleKey: 'employeeLifecycle',
    items: [{ page: 'employees', labelKey: 'directory' }],
  },
  {
    titleKey: 'recruitment',
    items: [
      { page: 'job-openings', labelKey: 'jobOpenings', hrOnly: true },
      { page: 'job-applicants', labelKey: 'applicants', hrOnly: true },
      { page: 'interviews', labelKey: 'interviews', hrOnly: true },
    ],
  },
  {
    titleKey: 'performance',
    items: [
      { page: 'appraisal-cycles', labelKey: 'appraisalCycles', hrOnly: true },
      { page: 'appraisals', labelKey: 'appraisals' },
    ],
  },
  {
    titleKey: 'shiftAttendance',
    items: [
      { page: 'attendance', labelKey: 'attendance' },
      { page: 'attendance-requests', labelKey: 'attendanceRequests' },
      { page: 'shift-types', labelKey: 'shiftTypes', hrOnly: true },
      { page: 'shift-assignments', labelKey: 'shiftAssignments' },
      { page: 'shift-requests', labelKey: 'shiftRequests' },
      { page: 'data-import', labelKey: 'dataImport', hrOnly: true },
      { page: 'biometric-upload', labelKey: 'biometricUpload', hrOnly: true },
    ],
  },
  {
    titleKey: 'expenseClaims',
    items: [
      { page: 'expense-apply', labelKey: 'submitClaim' },
      { page: 'expenses', labelKey: 'myClaims' },
      { page: 'expense-approvals', labelKey: 'approvals' },
    ],
  },
  {
    titleKey: 'leaves',
    items: [
      { page: 'leave-apply', labelKey: 'applyLeave' },
      { page: 'leaves', labelKey: 'myLeaves' },
      { page: 'leave-approvals', labelKey: 'approvals' },
      { page: 'leave-allocations', labelKey: 'leaveAllocations', hrOnly: true },
      { page: 'leave-types', labelKey: 'leaveTypes', hrOnly: true },
      { page: 'holiday-lists', labelKey: 'holidayLists', hrOnly: true },
    ],
  },
  {
    titleKey: 'payroll',
    items: [
      { page: 'salary-slips', labelKey: 'salarySlips' },
      { page: 'salary-structures', labelKey: 'salaryStructures', hrOnly: true },
      { page: 'salary-structure-assignments', labelKey: 'salaryStructureAssignments', hrOnly: true },
      { page: 'payroll-entries', labelKey: 'payrollEntries', hrOnly: true },
      { page: 'salary-components', labelKey: 'salaryComponents', hrOnly: true },
      { page: 'additional-salaries', labelKey: 'additionalSalaries', hrOnly: true },
      { page: 'leave-encashments', labelKey: 'leaveEncashments', hrOnly: true },
      { page: 'benefit-applications', labelKey: 'benefitApplications', hrOnly: true },
      { page: 'benefit-claims', labelKey: 'benefitClaims', hrOnly: true },
      { page: 'income-tax-slabs', labelKey: 'incomeTaxSlabs', hrOnly: true },
      { page: 'payroll-periods', labelKey: 'payrollPeriods', hrOnly: true },
      { page: 'payroll-settings', labelKey: 'payrollSettings', hrOnly: true },
    ],
  },
  {
    titleKey: 'reportsGroup',
    items: [{ page: 'reports', labelKey: 'allReports' }],
  },
  {
    titleKey: 'administration',
    items: [
      { page: 'users', labelKey: 'users', sysAdminOnly: true },
      { page: 'companies', labelKey: 'companies', sysAdminOnly: true },
    ],
  },
]

export function AppSidebar({
  page,
  onNavigate,
  isHRAdmin,
  isSystemManager,
}: {
  page: Page
  onNavigate: (p: Page) => void
  isHRAdmin: boolean
  isSystemManager: boolean
}) {
  const t = useT()

  return (
    <div
      style={{
        width: 226,
        flexShrink: 0,
        height: '100vh',
        position: 'sticky',
        top: 0,
        background: colors.sidebar,
        color: 'white',
        overflowY: 'auto',
        padding: '18px 12px',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 9,
          padding: '0 8px',
          marginBottom: 22,
        }}
      >
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: 7,
            background: 'linear-gradient(135deg, #312e81 0%, #4f46e5 100%)',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            fontSize: 13,
            flexShrink: 0,
          }}
        >
          HR
        </div>
        <span style={{ fontWeight: 700, fontSize: 15, color: 'white' }}>{t.nav.portalName}</span>
      </div>

      {NAV.map((group, gi) => {
        const items = group.items.filter((i) => (!i.hrOnly || isHRAdmin) && (!i.sysAdminOnly || isSystemManager))
        if (items.length === 0) return null
        return (
          <div key={group.titleKey || `root-${gi}`} style={{ marginBottom: 14 }}>
            {group.titleKey && (
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: 'rgba(255,255,255,0.6)',
                  textTransform: 'uppercase',
                  letterSpacing: 0.4,
                  padding: '0 10px',
                  marginBottom: 6,
                }}
              >
                {t.nav[group.titleKey]}
              </div>
            )}
            {items.map((item) => {
              const active = page === item.page
              return (
                <div
                  key={item.page}
                  onClick={() => onNavigate(item.page)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 7,
                    fontSize: 13.5,
                    fontWeight: active ? 600 : 500,
                    color: 'white',
                    background: active ? colors.sidebarActive : 'transparent',
                    cursor: 'pointer',
                    marginBottom: 2,
                    transition: 'background 0.15s',
                  }}
                >
                  {t.nav[item.labelKey]}
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
