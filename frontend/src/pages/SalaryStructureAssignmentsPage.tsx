import { useEffect, useMemo, useState } from 'react'
import { getList } from '../api/client'
import type { Page } from '../types'
import { Loading, EmptyState, StatusBadge, tableWrap, table, th, td, RowActions, btnPrimary } from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { useT } from '../i18n'
import { showError } from '../components/Toast'
import { takeListPrefilter } from '../utils/prefill'

interface Row {
  name: string
  employee: string
  employee_name: string
  salary_structure: string
  income_tax_slab: string | null
  from_date: string
  company: string
  docstatus: number
}

const DOCSTATUS = ['Draft', 'Submitted', 'Cancelled']

export function SalaryStructureAssignmentsPage({
  onNavigate,
  onSelect,
  isHRAdmin,
}: {
  onNavigate: (p: Page) => void
  onSelect: (name: string) => void
  isHRAdmin: boolean
}) {
  const t = useT()
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  // Seeded once from the Connections-panel handoff (read + cleared on mount).
  const [prefilter] = useState(() => takeListPrefilter())
  const [search, setSearch] = useState('')
  const [company, setCompany] = useState('')
  const [salaryStructure, setSalaryStructure] = useState(prefilter.salary_structure || '')
  const [incomeTaxSlab, setIncomeTaxSlab] = useState(prefilter.income_tax_slab || '')

  useEffect(() => {
    getList<Row>('Salary Structure Assignment', {
      fields: ['name', 'employee', 'employee_name', 'salary_structure', 'income_tax_slab', 'from_date', 'company', 'docstatus'],
      order_by: 'from_date desc',
    })
      .then(setRows)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load salary structure assignments'))
      .finally(() => setLoading(false))
  }, [])

  function openView(name: string) {
    onSelect(name)
    onNavigate('salary-structure-assignment-detail')
  }

  const companies = useMemo(() => Array.from(new Set(rows.map((r) => r.company).filter(Boolean))) as string[], [rows])
  const salaryStructures = useMemo(
    () => Array.from(new Set(rows.map((r) => r.salary_structure).filter(Boolean))) as string[],
    [rows]
  )
  const incomeTaxSlabs = useMemo(
    () => Array.from(new Set(rows.map((r) => r.income_tax_slab).filter(Boolean))) as string[],
    [rows]
  )

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (company && r.company !== company) return false
      if (salaryStructure && r.salary_structure !== salaryStructure) return false
      if (incomeTaxSlab && r.income_tax_slab !== incomeTaxSlab) return false
      if (search) {
        const q = search.toLowerCase()
        if (!r.employee_name?.toLowerCase().includes(q) && !r.employee?.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [rows, search, company, salaryStructure, incomeTaxSlab])

  if (loading) return <Loading />

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
        {isHRAdmin && (
          <button style={{ ...btnPrimary }} onClick={() => onNavigate('salary-structure-assignment-form')}>
            + {t.common.new} Salary Structure Assignment
          </button>
        )}
      </div>
      <FilterSection>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px 14px' }}>
          <div>
            <label style={{ ...fLbl }}>{t.common.search}</label>
            <input style={{ ...fInp }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.filter.searchEmployee} />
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
            <label style={{ ...fLbl }}>{t.filter.incomeTaxSlab}</label>
            <select style={{ ...fInp }} value={incomeTaxSlab} onChange={(e) => setIncomeTaxSlab(e.target.value)}>
              <option value="">{t.filter.allIncomeTaxSlabs}</option>
              {incomeTaxSlabs.map((o) => (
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
              <th style={{ ...th }}>Employee</th>
              <th style={{ ...th }}>Salary Structure</th>
              <th style={{ ...th }}>From Date</th>
              <th style={{ ...th }}>Company</th>
              <th style={{ ...th }}>Status</th>
              <th style={{ ...th }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.name} style={{ cursor: 'pointer' }} onClick={() => openView(r.name)}>
                <td style={{ ...td }}>{r.employee_name || r.employee}</td>
                <td style={{ ...td }}>{r.salary_structure}</td>
                <td style={{ ...td }}>{r.from_date}</td>
                <td style={{ ...td }}>{r.company}</td>
                <td style={{ ...td }}>
                  <StatusBadge status={DOCSTATUS[r.docstatus]} />
                </td>
                <td style={{ ...td }}>
                  <RowActions onView={() => openView(r.name)} onEdit={isHRAdmin ? () => openView(r.name) : undefined} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <EmptyState text="No salary structure assignments match your filters." />}
      </div>
    </div>
  )
}
