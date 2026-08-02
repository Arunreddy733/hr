import { useEffect, useMemo, useState } from 'react'
import { getList, deleteDoc } from '../api/client'
import type { AppraisalCycle, Page } from '../types'
import { Loading, EmptyState, StatusBadge, tableWrap, table, th, td, btnPrimary, RowActions } from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

interface CycleRow extends AppraisalCycle {
  cycle_name: string
  status: string
  company: string
}

export function AppraisalCyclesPage({ onNavigate, onSelect }: { onNavigate: (p: Page) => void; onSelect: (name: string) => void }) {
  const t = useT()
  const [rows, setRows] = useState<CycleRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [company, setCompany] = useState('')

  function load() {
    setLoading(true)
    getList<CycleRow>('Appraisal Cycle', {
      fields: ['name', 'cycle_name', 'start_date', 'end_date', 'status', 'company'],
      order_by: 'start_date desc',
    })
      .then(setRows)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load appraisal cycles'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  async function handleDelete(name: string) {
    try {
      await deleteDoc('Appraisal Cycle', name)
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to delete cycle')
    }
  }

  function openView(r: CycleRow) {
    onSelect(r.name)
    onNavigate('appraisal-cycle-form')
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
        if (!r.cycle_name?.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [rows, search, status, company])

  if (loading) return <Loading />

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
        <button
          style={{ ...btnPrimary }}
          onClick={() => {
            onSelect('')
            onNavigate('appraisal-cycle-form')
          }}
        >
          + New Appraisal Cycle
        </button>
      </div>

      <FilterSection>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px 14px' }}>
          <div>
            <label style={{ ...fLbl }}>{t.common.search}</label>
            <input style={{ ...fInp }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.filter.searchCycles} />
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
              <th style={{ ...th }}>Cycle</th>
              <th style={{ ...th }}>Period</th>
              <th style={{ ...th }}>Company</th>
              <th style={{ ...th }}>Status</th>
              <th style={{ ...th }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.name} style={{ cursor: 'pointer' }} onClick={() => openView(r)}>
                <td style={{ ...td }}>{r.cycle_name}</td>
                <td style={{ ...td }}>{r.start_date} → {r.end_date}</td>
                <td style={{ ...td }}>{r.company}</td>
                <td style={{ ...td }}>
                  <StatusBadge status={r.status} />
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
        {filtered.length === 0 && <EmptyState text="No appraisal cycles match your filters." />}
      </div>
    </div>
  )
}
