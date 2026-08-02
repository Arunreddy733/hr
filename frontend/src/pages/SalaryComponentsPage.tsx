import { useEffect, useMemo, useState } from 'react'
import { getList, deleteDoc } from '../api/client'
import type { Page } from '../types'
import { Loading, EmptyState, StatusBadge, tableWrap, table, th, td, RowActions, btnPrimary } from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { useT } from '../i18n'
import { showError, showSuccess } from '../components/Toast'

interface Row {
  name: string
  type: 'Earning' | 'Deduction'
  salary_component_abbr: string
  disabled: number
}

export function SalaryComponentsPage({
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
  const [type, setType] = useState('')

  function load() {
    setLoading(true)
    return getList<Row>('Salary Component', {
      fields: ['name', 'type', 'salary_component_abbr', 'disabled'],
      order_by: 'modified desc',
    })
      .then(setRows)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load salary components'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  function openForm(name?: string) {
    onSelect(name || '')
    onNavigate('salary-component-form')
  }

  async function remove(name: string) {
    try {
      await deleteDoc('Salary Component', name)
      showSuccess('Salary component deleted')
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to delete salary component')
    }
  }

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (type && r.type !== type) return false
      if (search && !r.name?.toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
  }, [rows, search, type])

  if (loading) return <Loading />

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
        {isHRAdmin && (
          <button style={{ ...btnPrimary }} onClick={() => openForm()}>
            + {t.common.new} Salary Component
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
            <label style={{ ...fLbl }}>Type</label>
            <select style={{ ...fInp }} value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">{t.common.all}</option>
              <option value="Earning">Earning</option>
              <option value="Deduction">Deduction</option>
            </select>
          </div>
        </div>
      </FilterSection>
      <div style={{ ...tableWrap }}>
        <table style={{ ...table }}>
          <thead>
            <tr>
              <th style={{ ...th }}>Name</th>
              <th style={{ ...th }}>Abbr</th>
              <th style={{ ...th }}>Type</th>
              <th style={{ ...th }}>Status</th>
              <th style={{ ...th }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.name} style={{ cursor: 'pointer' }} onClick={() => openForm(r.name)}>
                <td style={{ ...td }}>{r.name}</td>
                <td style={{ ...td }}>{r.salary_component_abbr}</td>
                <td style={{ ...td }}>{r.type}</td>
                <td style={{ ...td }}>
                  <StatusBadge status={r.disabled ? 'Inactive' : 'Active'} />
                </td>
                <td style={{ ...td }}>
                  <RowActions
                    onView={() => openForm(r.name)}
                    onEdit={isHRAdmin ? () => openForm(r.name) : undefined}
                    onDelete={isHRAdmin ? () => remove(r.name) : undefined}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <EmptyState text="No salary components match your filters." />}
      </div>
    </div>
  )
}
