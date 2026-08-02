import { useEffect, useMemo, useState } from 'react'
import { getList } from '../api/client'
import type { Page } from '../types'
import { Loading, EmptyState, StatusBadge, tableWrap, table, th, td, RowActions, btnPrimary } from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

interface Row {
  name: string
  effective_from: string
  company?: string | null
  currency: string
  disabled: number
  docstatus: number
}

const DOCSTATUS = ['Draft', 'Submitted', 'Cancelled']

export function IncomeTaxSlabsPage({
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

  useEffect(() => {
    getList<Row>('Income Tax Slab', {
      fields: ['name', 'effective_from', 'company', 'currency', 'disabled', 'docstatus'],
      order_by: 'effective_from desc',
    })
      .then(setRows)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load income tax slabs'))
      .finally(() => setLoading(false))
  }, [])

  function openForm(name?: string) {
    onSelect(name || '')
    onNavigate('income-tax-slab-form')
  }

  const filtered = useMemo(() => rows.filter((r) => !search || r.name?.toLowerCase().includes(search.toLowerCase())), [rows, search])

  if (loading) return <Loading />

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
        {isHRAdmin && (
          <button style={{ ...btnPrimary }} onClick={() => openForm()}>
            + {t.common.new} Income Tax Slab
          </button>
        )}
      </div>
      <FilterSection>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px 14px' }}>
          <div>
            <label style={{ ...fLbl }}>{t.common.search}</label>
            <input style={{ ...fInp }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.filter.searchName} />
          </div>
        </div>
      </FilterSection>
      <div style={{ ...tableWrap }}>
        <table style={{ ...table }}>
          <thead>
            <tr>
              <th style={{ ...th }}>Name</th>
              <th style={{ ...th }}>Effective From</th>
              <th style={{ ...th }}>Company</th>
              <th style={{ ...th }}>Currency</th>
              <th style={{ ...th }}>Status</th>
              <th style={{ ...th }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.name} style={{ cursor: 'pointer' }} onClick={() => openForm(r.name)}>
                <td style={{ ...td }}>{r.name}</td>
                <td style={{ ...td }}>{r.effective_from}</td>
                <td style={{ ...td }}>{r.company || ''}</td>
                <td style={{ ...td }}>{r.currency}</td>
                <td style={{ ...td }}>
                  <StatusBadge status={r.disabled ? 'Inactive' : DOCSTATUS[r.docstatus]} />
                </td>
                <td style={{ ...td }}>
                  <RowActions onView={() => openForm(r.name)} onEdit={isHRAdmin ? () => openForm(r.name) : undefined} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <EmptyState text="No income tax slabs match your filters." />}
      </div>
    </div>
  )
}
