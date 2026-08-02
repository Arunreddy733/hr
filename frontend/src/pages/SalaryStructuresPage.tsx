import { useEffect, useMemo, useState } from 'react'
import { getList } from '../api/client'
import type { Page } from '../types'
import { Loading, EmptyState, StatusBadge, tableWrap, table, th, td, RowActions, btnPrimary } from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

interface Row {
  name: string
  is_active: string
  company: string
  currency: string
  docstatus: number
}

export function SalaryStructuresPage({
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
  const [isActive, setIsActive] = useState('')
  const [company, setCompany] = useState('')

  useEffect(() => {
    getList<Row>('Salary Structure', {
      fields: ['name', 'is_active', 'company', 'currency', 'docstatus'],
      order_by: 'modified desc',
    })
      .then(setRows)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load salary structures'))
      .finally(() => setLoading(false))
  }, [])

  function openView(name: string) {
    onSelect(name)
    onNavigate('salary-structure-detail')
  }

  const isActiveOptions = useMemo(
    () => Array.from(new Set(rows.map((r) => r.is_active).filter(Boolean))) as string[],
    [rows]
  )
  const companies = useMemo(
    () => Array.from(new Set(rows.map((r) => r.company).filter(Boolean))) as string[],
    [rows]
  )

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (isActive && r.is_active !== isActive) return false
      if (company && r.company !== company) return false
      if (search) {
        const q = search.toLowerCase()
        if (!r.name?.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [rows, search, isActive, company])

  if (loading) return <Loading />

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
        {isHRAdmin && (
          <button style={{ ...btnPrimary }} onClick={() => onNavigate('salary-structure-form')}>
            + {t.common.new} Salary Structure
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
            <label style={{ ...fLbl }}>{t.filter.isActive}</label>
            <select style={{ ...fInp }} value={isActive} onChange={(e) => setIsActive(e.target.value)}>
              <option value="">{t.common.all}</option>
              {isActiveOptions.map((o) => (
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
            <th style={{ ...th }}>Company</th>
            <th style={{ ...th }}>Currency</th>
            <th style={{ ...th }}>Status</th>
            <th style={{ ...th }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((r) => (
            <tr key={r.name} style={{ cursor: 'pointer' }} onClick={() => openView(r.name)}>
              <td style={{ ...td }}>{r.name}</td>
              <td style={{ ...td }}>{r.company}</td>
              <td style={{ ...td }}>{r.currency}</td>
              <td style={{ ...td }}>
                <StatusBadge status={r.is_active === 'Yes' ? 'Active' : 'Inactive'} />
              </td>
              <td style={{ ...td }}>
                <RowActions onView={() => openView(r.name)} onEdit={isHRAdmin ? () => openView(r.name) : undefined} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {filtered.length === 0 && <EmptyState text="No salary structures match your filters." />}
      </div>
    </div>
  )
}
