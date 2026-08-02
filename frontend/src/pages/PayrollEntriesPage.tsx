import { useEffect, useMemo, useState } from 'react'
import { getList } from '../api/client'
import type { Page } from '../types'
import { Loading, EmptyState, StatusBadge, tableWrap, table, th, td, RowActions, btnPrimary } from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

interface Row {
  name: string
  posting_date: string
  start_date: string
  end_date: string
  company: string
  status: string
}

export function PayrollEntriesPage({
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
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [company, setCompany] = useState('')

  useEffect(() => {
    getList<Row>('Payroll Entry', {
      fields: ['name', 'posting_date', 'start_date', 'end_date', 'company', 'status'],
      order_by: 'posting_date desc',
    })
      .then(setRows)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load payroll entries'))
      .finally(() => setLoading(false))
  }, [])

  function openView(name: string) {
    onSelect(name)
    onNavigate('payroll-entry-detail')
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
        if (!r.name?.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [rows, search, status, company])

  if (loading) return <Loading />

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
        {isHRAdmin && (
          <button style={{ ...btnPrimary }} onClick={() => onNavigate('payroll-entry-form')}>
            + {t.common.new} Payroll Entry
          </button>
        )}
      </div>
      <FilterSection>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px 14px' }}>
          <div>
            <label style={{ ...fLbl }}>{t.common.search}</label>
            <input style={{ ...fInp }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.filter.searchName} />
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
              <th style={{ ...th }}>Name</th>
              <th style={{ ...th }}>Period</th>
              <th style={{ ...th }}>Company</th>
              <th style={{ ...th }}>Status</th>
              <th style={{ ...th }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.name} style={{ cursor: 'pointer' }} onClick={() => openView(r.name)}>
                <td style={{ ...td }}>{r.name}</td>
                <td style={{ ...td }}>
                  {r.start_date} → {r.end_date}
                </td>
                <td style={{ ...td }}>{r.company}</td>
                <td style={{ ...td }}>
                  <StatusBadge status={r.status} />
                </td>
                <td style={{ ...td }}>
                  <RowActions onView={() => openView(r.name)} onEdit={isHRAdmin ? () => openView(r.name) : undefined} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <EmptyState text="No payroll runs match your filters." />}
      </div>
    </div>
  )
}
