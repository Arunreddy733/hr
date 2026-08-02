import { useEffect, useMemo, useState } from 'react'
import { getList, deleteDoc } from '../api/client'
import type { Page } from '../types'
import { Loading, EmptyState, tableWrap, table, th, td, RowActions, btnPrimary } from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { useT } from '../i18n'
import { showError, showSuccess } from '../components/Toast'

interface Row {
  name: string
  company: string
  start_date: string
  end_date: string
}

export function PayrollPeriodsPage({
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

  function load() {
    setLoading(true)
    return getList<Row>('Payroll Period', {
      fields: ['name', 'company', 'start_date', 'end_date'],
      order_by: 'start_date desc',
    })
      .then(setRows)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load payroll periods'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  function openForm(name?: string) {
    onSelect(name || '')
    onNavigate('payroll-period-form')
  }

  async function remove(name: string) {
    try {
      await deleteDoc('Payroll Period', name)
      showSuccess('Payroll period deleted')
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to delete payroll period')
    }
  }

  const filtered = useMemo(() => rows.filter((r) => !search || r.name?.toLowerCase().includes(search.toLowerCase())), [rows, search])

  if (loading) return <Loading />

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
        {isHRAdmin && (
          <button style={{ ...btnPrimary }} onClick={() => openForm()}>
            + {t.common.new} Payroll Period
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
              <th style={{ ...th }}>Company</th>
              <th style={{ ...th }}>Start Date</th>
              <th style={{ ...th }}>End Date</th>
              <th style={{ ...th }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.name} style={{ cursor: 'pointer' }} onClick={() => openForm(r.name)}>
                <td style={{ ...td }}>{r.name}</td>
                <td style={{ ...td }}>{r.company}</td>
                <td style={{ ...td }}>{r.start_date}</td>
                <td style={{ ...td }}>{r.end_date}</td>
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
        {filtered.length === 0 && <EmptyState text="No payroll periods match your filters." />}
      </div>
    </div>
  )
}
