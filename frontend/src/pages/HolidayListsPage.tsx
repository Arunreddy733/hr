import { useEffect, useMemo, useState } from 'react'
import { getList, deleteDoc } from '../api/client'
import type { Page } from '../types'
import { Loading, EmptyState, tableWrap, table, th, td, btnPrimary, RowActions } from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { Pagination, PAGE_SIZE } from '../components/Pagination'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

interface HolidayListRow {
  name: string
  from_date: string
  to_date: string
  total_holidays?: number
  weekly_off?: string
  country?: string
}

export function HolidayListsPage({
  onNavigate,
  onSelect,
  isHRAdmin,
}: {
  onNavigate: (p: Page) => void
  onSelect: (name: string) => void
  isHRAdmin: boolean
}) {
  const t = useT()
  const [rows, setRows] = useState<HolidayListRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  function load() {
    setLoading(true)
    getList<HolidayListRow>('Holiday List', {
      fields: ['name', 'from_date', 'to_date', 'total_holidays', 'weekly_off', 'country'],
      order_by: 'from_date desc',
    })
      .then(setRows)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load holiday lists'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])
  useEffect(() => setPage(1), [search])

  async function handleDelete(name: string) {
    try {
      await deleteDoc('Holiday List', name)
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to delete holiday list')
    }
  }

  function open(name: string) {
    onSelect(name)
    onNavigate('holiday-list-form')
  }

  const filtered = useMemo(
    () => rows.filter((r) => !search || r.name.toLowerCase().includes(search.toLowerCase())),
    [rows, search]
  )
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  if (loading) return <Loading />

  return (
    <div>
      {isHRAdmin && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
          <button style={{ ...btnPrimary }} onClick={() => open('')}>
            + {t.common.new} {t.fields.holidayList}
          </button>
        </div>
      )}

      <FilterSection>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px 14px' }}>
          <div>
            <label style={{ ...fLbl }}>{t.common.search}</label>
            <input style={{ ...fInp }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search holiday list…" />
          </div>
        </div>
      </FilterSection>

      <div style={{ ...tableWrap }}>
        <table style={{ ...table }}>
          <thead>
            <tr>
              <th style={{ ...th }}>{t.fields.holidayListName}</th>
              <th style={{ ...th }}>{t.fields.fromDate}</th>
              <th style={{ ...th }}>{t.fields.toDate}</th>
              <th style={{ ...th }}>{t.fields.totalHolidays}</th>
              <th style={{ ...th }}>{t.fields.weeklyOff}</th>
              <th style={{ ...th }}>{t.fields.country}</th>
              <th style={{ ...th }}>{t.common.actions}</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((r) => (
              <tr key={r.name} style={{ cursor: 'pointer' }} onClick={() => open(r.name)}>
                <td style={{ ...td }}>{r.name}</td>
                <td style={{ ...td }}>{r.from_date}</td>
                <td style={{ ...td }}>{r.to_date}</td>
                <td style={{ ...td }}>{r.total_holidays ?? 0}</td>
                <td style={{ ...td }}>{r.weekly_off || ''}</td>
                <td style={{ ...td }}>{r.country || ''}</td>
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
        {filtered.length === 0 && <EmptyState text="No holiday lists match your filters." />}
        <Pagination page={page} setPage={setPage} total={filtered.length} />
      </div>
    </div>
  )
}
