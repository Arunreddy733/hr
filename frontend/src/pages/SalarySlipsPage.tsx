import { useEffect, useMemo, useState } from 'react'
import { getList } from '../api/client'
import type { CurrentEmployee, Page, SalarySlip } from '../types'
import { Loading, EmptyState, StatusBadge, tableWrap, table, th, td, RowActions } from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { useT } from '../i18n'
import { takeListPrefilter } from '../utils/prefill'

const FIELDS = ['name', 'employee', 'employee_name', 'posting_date', 'start_date', 'end_date', 'status', 'gross_pay', 'net_pay', 'total_deduction', 'company', 'salary_structure']

export function SalarySlipsPage({
  employee,
  isHRAdmin,
  onNavigate,
  onSelect,
}: {
  employee: CurrentEmployee | null
  isHRAdmin: boolean
  onNavigate: (p: Page) => void
  onSelect: (name: string) => void
}) {
  const t = useT()
  const [rows, setRows] = useState<SalarySlip[]>([])
  const [loading, setLoading] = useState(true)
  // Seeded once from the Connections-panel handoff (read + cleared on mount).
  const [prefilter] = useState(() => takeListPrefilter())
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [company, setCompany] = useState('')
  const [salaryStructure, setSalaryStructure] = useState(prefilter.salary_structure || '')

  useEffect(() => {
    getList<SalarySlip>('Salary Slip', {
      fields: FIELDS,
      filters: isHRAdmin ? {} : employee ? { employee: employee.name } : { employee: '' },
      order_by: 'posting_date desc',
      limit_page_length: 100,
    })
      .then(setRows)
      .finally(() => setLoading(false))
  }, [employee, isHRAdmin])

  const statuses = useMemo(
    () => Array.from(new Set(rows.map((r) => r.status).filter(Boolean))) as string[],
    [rows]
  )
  const companies = useMemo(
    () => Array.from(new Set(rows.map((r) => r.company).filter(Boolean))) as string[],
    [rows]
  )
  const salaryStructures = useMemo(
    () => Array.from(new Set(rows.map((r) => r.salary_structure).filter(Boolean))) as string[],
    [rows]
  )

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (status && r.status !== status) return false
      if (company && r.company !== company) return false
      if (salaryStructure && r.salary_structure !== salaryStructure) return false
      if (search) {
        const q = search.toLowerCase()
        if (!r.employee_name?.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [rows, search, status, company, salaryStructure])

  if (loading) return <Loading />

  return (
    <div>
      <FilterSection>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px 14px' }}>
          <div>
            <label style={{ ...fLbl }}>{t.common.search}</label>
            <input style={{ ...fInp }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.filter.searchEmployee} />
          </div>
          <div>
            <label style={{ ...fLbl }}>{t.common.status}</label>
            <select style={{ ...fInp }} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">{t.filter.allStatuses}</option>
              {statuses.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ ...fLbl }}>{t.filter.salaryStructure}</label>
            <select style={{ ...fInp }} value={salaryStructure} onChange={(e) => setSalaryStructure(e.target.value)}>
              <option value="">{t.filter.allSalaryStructures}</option>
              {salaryStructures.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ ...fLbl }}>{t.filter.company}</label>
            <select style={{ ...fInp }} value={company} onChange={(e) => setCompany(e.target.value)}>
              <option value="">{t.filter.allCompanies}</option>
              {companies.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
        </div>
      </FilterSection>
      <div style={{ ...tableWrap }}>
      <table style={{ ...table }}>
        <thead>
          <tr>
            {isHRAdmin && <th style={{ ...th }}>Employee</th>}
            <th style={{ ...th }}>Period</th>
            <th style={{ ...th }}>Gross Pay</th>
            <th style={{ ...th }}>Deductions</th>
            <th style={{ ...th }}>Net Pay</th>
            <th style={{ ...th }}>Status</th>
            <th style={{ ...th }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((r) => (
            <tr
              key={r.name}
              style={{ cursor: 'pointer' }}
              onClick={() => {
                onSelect(r.name)
                onNavigate('salary-slip-detail')
              }}
            >
              {isHRAdmin && <td style={{ ...td }}>{r.employee_name}</td>}
              <td style={{ ...td }}>
                {r.start_date} → {r.end_date}
              </td>
              <td style={{ ...td }}>{r.gross_pay}</td>
              <td style={{ ...td }}>{r.total_deduction}</td>
              <td style={{ ...td }}>
                <strong>{r.net_pay}</strong>
              </td>
              <td style={{ ...td }}>
                <StatusBadge status={r.status} />
              </td>
              <td style={{ ...td }}>
                <RowActions
                  onView={() => {
                    onSelect(r.name)
                    onNavigate('salary-slip-detail')
                  }}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {filtered.length === 0 && <EmptyState text="No salary slips match your filters." />}
      </div>
    </div>
  )
}
