import { useEffect, useMemo, useState } from 'react'
import { getExpenseClaims } from '../api/hr'
import { getList, deleteDoc } from '../api/client'
import type { CurrentEmployee, ExpenseClaim, Page } from '../types'
import {
  Loading,
  EmptyState,
  StatusBadge,
  tableWrap,
  table,
  th,
  td,
  RowActions,
  btnPrimary,
} from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

export function ExpensesPage({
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
  const [rows, setRows] = useState<ExpenseClaim[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [company, setCompany] = useState('')

  function load() {
    setLoading(true)
    const req = isHRAdmin
      ? getList<ExpenseClaim>('Expense Claim', {
          fields: ['name', 'employee', 'employee_name', 'posting_date', 'total_claimed_amount', 'approval_status', 'status', 'company'],
          order_by: 'posting_date desc',
        })
      : employee
        ? getExpenseClaims(employee.name).then((r) => r || [])
        : Promise.resolve([])
    return req
      .then((r) => setRows(r || []))
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load expense claims'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [employee, isHRAdmin])

  async function handleDelete(name: string) {
    try {
      await deleteDoc('Expense Claim', name)
      await load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to delete expense claim')
    }
  }

  function openView(r: ExpenseClaim) {
    onSelect(r.name)
    onNavigate('expense-claim-form')
  }

  const statuses = useMemo(
    () => Array.from(new Set(rows.map((r) => r.status).filter(Boolean))) as string[],
    [rows]
  )
  const companies = useMemo(
    () => Array.from(new Set(rows.map((r) => r.company).filter(Boolean))) as string[],
    [rows]
  )

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (status && r.status !== status) return false
      if (company && r.company !== company) return false
      if (search) {
        const q = search.toLowerCase()
        if (!r.employee_name?.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [rows, search, status, company])

  if (!employee && !isHRAdmin) return <EmptyState text="No Employee record linked to your account." />
  if (loading) return <Loading />

  return (
    <div>
      {isHRAdmin && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
          <button
            style={{ ...btnPrimary }}
            onClick={() => {
              onSelect('')
              onNavigate('expense-claim-form')
            }}
          >
            + New Expense Claim
          </button>
        </div>
      )}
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
              <th style={{ ...th }}>Date</th>
              <th style={{ ...th }}>Total Claimed</th>
              <th style={{ ...th }}>Approval Status</th>
              <th style={{ ...th }}>Status</th>
              <th style={{ ...th }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.name} style={{ cursor: 'pointer' }} onClick={() => openView(r)}>
                {isHRAdmin && <td style={{ ...td }}>{r.employee_name}</td>}
                <td style={{ ...td }}>{r.posting_date}</td>
                <td style={{ ...td }}>{r.total_claimed_amount}</td>
                <td style={{ ...td }}>
                  <StatusBadge status={r.approval_status} />
                </td>
                <td style={{ ...td }}>
                  <StatusBadge status={r.status} />
                </td>
                <td style={{ ...td }}>
                  <RowActions
                    onView={() => openView(r)}
                    onEdit={isHRAdmin ? () => openView(r) : undefined}
                    onDelete={isHRAdmin ? () => handleDelete(r.name) : undefined}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <EmptyState text="No expense claims match your filters." />}
      </div>
    </div>
  )
}
