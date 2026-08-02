import { useEffect, useMemo, useState } from 'react'
import { getList, deleteDoc } from '../api/client'
import type { Page, ShiftType } from '../types'
import { Loading, EmptyState, StatusBadge, tableWrap, table, th, td, btnPrimary, RowActions } from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

export function ShiftTypesPage({ onNavigate, onSelect }: { onNavigate: (p: Page) => void; onSelect: (name: string) => void }) {
  const t = useT()
  const [rows, setRows] = useState<ShiftType[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  function load() {
    setLoading(true)
    getList<ShiftType>('Shift Type', {
      fields: ['name', 'start_time', 'end_time', 'enable_auto_attendance'],
      order_by: 'name asc',
    })
      .then(setRows)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load shift types'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  async function handleDelete(name: string) {
    try {
      await deleteDoc('Shift Type', name)
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to delete shift type')
    }
  }

  function openView(r: ShiftType) {
    onSelect(r.name)
    onNavigate('shift-type-form')
  }

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (search && !r.name.toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
  }, [rows, search])

  if (loading) return <Loading />

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
        <button
          style={{ ...btnPrimary }}
          onClick={() => {
            onSelect('')
            onNavigate('shift-type-form')
          }}
        >
          + New Shift Type
        </button>
      </div>

      <FilterSection>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px 14px' }}>
          <div>
            <label style={{ ...fLbl }}>{t.common.search}</label>
            <input style={{ ...fInp }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search shift type…" />
          </div>
        </div>
      </FilterSection>

      <div style={{ ...tableWrap }}>
        <table style={{ ...table }}>
          <thead>
            <tr>
              <th style={{ ...th }}>{t.fields.shiftType}</th>
              <th style={{ ...th }}>{t.fields.startTime}</th>
              <th style={{ ...th }}>{t.fields.endTime}</th>
              <th style={{ ...th }}>Auto Attendance</th>
              <th style={{ ...th }}>{t.common.actions}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.name} style={{ cursor: 'pointer' }} onClick={() => openView(r)}>
                <td style={{ ...td }}>{r.name}</td>
                <td style={{ ...td }}>{r.start_time}</td>
                <td style={{ ...td }}>{r.end_time}</td>
                <td style={{ ...td }}>
                  <StatusBadge status={r.enable_auto_attendance ? 'Active' : 'Inactive'} />
                </td>
                <td style={{ ...td }}>
                  <div onClick={(e) => e.stopPropagation()}>
                    <RowActions onView={() => openView(r)} onEdit={() => openView(r)} onDelete={() => handleDelete(r.name)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <EmptyState text="No shift types match your filters." />}
      </div>
    </div>
  )
}
