import { useEffect, useMemo, useState } from 'react'
import { getList, deleteDoc } from '../api/client'
import { getLinkOptions, type LinkOption } from '../api/hr'
import type { Page } from '../types'
import { Loading, EmptyState, StatusBadge, tableWrap, table, th, td, btnPrimary, RowActions } from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { Pagination, PAGE_SIZE } from '../components/Pagination'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

interface AdditionalSalaryRow {
  name: string
  employee: string
  employee_name?: string
  salary_component: string
  type?: string
  amount: number
  payroll_date?: string | null
  is_recurring?: number
  from_date?: string | null
  to_date?: string | null
  company: string
  docstatus: number
}

const DOCSTATUS = ['Draft', 'Submitted', 'Cancelled']

export function AdditionalSalariesPage({
  onNavigate,
  onSelect,
  isHRAdmin,
}: {
  onNavigate: (p: Page) => void
  onSelect: (name: string) => void
  isHRAdmin: boolean
}) {
  const t = useT()
  const [rows, setRows] = useState<AdditionalSalaryRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [component, setComponent] = useState('')
  const [status, setStatus] = useState('')
  const [components, setComponents] = useState<LinkOption[]>([])
  const [page, setPage] = useState(1)

  function load() {
    setLoading(true)
    getList<AdditionalSalaryRow>('Additional Salary', {
      fields: [
        'name',
        'employee',
        'employee_name',
        'salary_component',
        'type',
        'amount',
        'payroll_date',
        'is_recurring',
        'from_date',
        'to_date',
        'company',
        'docstatus',
      ],
      order_by: 'modified desc',
    })
      .then(setRows)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load additional salaries'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])
  useEffect(() => {
    getLinkOptions('Salary Component').then(setComponents).catch(() => {})
  }, [])
  useEffect(() => setPage(1), [search, component, status])

  async function handleDelete(name: string) {
    try {
      await deleteDoc('Additional Salary', name)
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to delete additional salary')
    }
  }

  function open(name: string) {
    onSelect(name)
    onNavigate('additional-salary-form')
  }

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        if (search && !(r.employee_name || r.employee || '').toLowerCase().includes(search.toLowerCase())) return false
        if (component && r.salary_component !== component) return false
        if (status && DOCSTATUS[r.docstatus] !== status) return false
        return true
      }),
    [rows, search, component, status]
  )
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  if (loading) return <Loading />

  return (
    <div>
      {isHRAdmin && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
          <button style={{ ...btnPrimary }} onClick={() => open('')}>
            + {t.common.new} Additional Salary
          </button>
        </div>
      )}

      <FilterSection>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px 14px' }}>
          <div>
            <label style={{ ...fLbl }}>{t.filter.searchEmployee}</label>
            <input style={{ ...fInp }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.filter.searchEmployee} />
          </div>
          <div>
            <label style={{ ...fLbl }}>{t.fields.salaryComponent}</label>
            <select style={{ ...fInp }} value={component} onChange={(e) => setComponent(e.target.value)}>
              <option value="">{t.common.all}</option>
              {components.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ ...fLbl }}>{t.fields.docstatus}</label>
            <select style={{ ...fInp }} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">{t.common.all}</option>
              {DOCSTATUS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>
      </FilterSection>

      <div style={{ ...tableWrap }}>
        <table style={{ ...table }}>
          <thead>
            <tr>
              <th style={{ ...th }}>{t.fields.employee}</th>
              <th style={{ ...th }}>{t.fields.salaryComponent}</th>
              <th style={{ ...th }}>Type</th>
              <th style={{ ...th }}>Amount</th>
              <th style={{ ...th }}>{t.fields.payrollDate}</th>
              <th style={{ ...th }}>{t.fields.docstatus}</th>
              <th style={{ ...th }}>{t.common.actions}</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((r) => (
              <tr key={r.name} style={{ cursor: 'pointer' }} onClick={() => open(r.name)}>
                <td style={{ ...td }}>{r.employee_name || r.employee}</td>
                <td style={{ ...td }}>{r.salary_component}</td>
                <td style={{ ...td }}>{r.type || ''}</td>
                <td style={{ ...td }}>{r.amount ?? 0}</td>
                <td style={{ ...td }}>{Number(r.is_recurring || 0) ? `${r.from_date} → ${r.to_date}` : r.payroll_date || ''}</td>
                <td style={{ ...td }}>
                  <StatusBadge status={DOCSTATUS[r.docstatus]} />
                </td>
                <td style={{ ...td }}>
                  <div onClick={(e) => e.stopPropagation()}>
                    <RowActions
                      onView={() => open(r.name)}
                      onEdit={isHRAdmin ? () => open(r.name) : undefined}
                      onDelete={isHRAdmin ? () => handleDelete(r.name) : undefined}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <EmptyState text="No additional salaries match your filters." />}
        <Pagination page={page} setPage={setPage} total={filtered.length} />
      </div>
    </div>
  )
}
