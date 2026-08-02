import { useEffect, useMemo, useState } from 'react'
import { getList, deleteDoc } from '../api/client'
import type { Appraisal, CurrentEmployee, Page } from '../types'
import {
  Loading,
  EmptyState,
  StatusBadge,
  tableWrap,
  table,
  th,
  td,
  btnPrimary,
  RowActions,
} from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { useT } from '../i18n'
import { showError } from '../components/Toast'
import { takeListPrefilter } from '../utils/prefill'

/** Appraisal has no `status` Select field in HRMS — only `docstatus` (0/1/2). Requesting a
 * non-existent field from the REST API throws "Field not permitted in query", which was
 * silently swallowed here before (no .catch()) and rendered as an empty list. */
const DOCSTATUS_LABEL: Record<number, string> = { 0: 'Draft', 1: 'Submitted', 2: 'Cancelled' }

export function AppraisalsPage({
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
  const [rows, setRows] = useState<Appraisal[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  // Seeded once from the Connections-panel handoff (read + cleared on mount).
  const [appraisalCycle, setAppraisalCycle] = useState(() => takeListPrefilter().appraisal_cycle || '')
  const [status, setStatus] = useState('')

  function load() {
    setLoading(true)
    getList<Appraisal>('Appraisal', {
      fields: ['name', 'employee', 'employee_name', 'appraisal_cycle', 'docstatus', 'final_score'],
      filters: isHRAdmin ? {} : employee ? { employee: employee.name } : { employee: '' },
      order_by: 'modified desc',
    })
      .then((data) => setRows(data.map((r: any) => ({ ...r, status: DOCSTATUS_LABEL[r.docstatus] ?? 'Draft' }))))
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load appraisals'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [employee, isHRAdmin])

  async function handleDelete(name: string) {
    try {
      await deleteDoc('Appraisal', name)
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to delete appraisal')
    }
  }

  const appraisalCycles = useMemo(
    () => Array.from(new Set(rows.map((r) => r.appraisal_cycle).filter(Boolean))) as string[],
    [rows]
  )
  const statuses = useMemo(
    () => Array.from(new Set(rows.map((r) => r.status).filter(Boolean))) as string[],
    [rows]
  )

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (appraisalCycle && r.appraisal_cycle !== appraisalCycle) return false
      if (status && r.status !== status) return false
      if (search) {
        const q = search.toLowerCase()
        if (!r.employee_name?.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [rows, search, appraisalCycle, status])

  return (
    <div>
      {(employee || isHRAdmin) && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
          <button style={{ ...btnPrimary }} onClick={() => onNavigate('appraisal-create')}>
            {isHRAdmin ? '+ New Appraisal' : '+ Start Self-Appraisal'}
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
            <label style={{ ...fLbl }}>{t.filter.appraisalCycle}</label>
            <select style={{ ...fInp }} value={appraisalCycle} onChange={(e) => setAppraisalCycle(e.target.value)}>
              <option value="">{t.filter.allCycles}</option>
              {appraisalCycles.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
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
        </div>
      </FilterSection>

      {loading ? (
        <Loading />
      ) : (
        <div style={{ ...tableWrap }}>
          <table style={{ ...table }}>
            <thead>
              <tr>
                {isHRAdmin && <th style={{ ...th }}>Employee</th>}
                <th style={{ ...th }}>Cycle</th>
                <th style={{ ...th }}>Final Score</th>
                <th style={{ ...th }}>Status</th>
                <th style={{ ...th }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr
                  key={r.name}
                  style={{ cursor: 'pointer' }}
                  onClick={() => {
                    onSelect(r.name)
                    onNavigate('appraisal-form')
                  }}
                >
                  {isHRAdmin && <td style={{ ...td }}>{r.employee_name}</td>}
                  <td style={{ ...td }}>{r.appraisal_cycle}</td>
                  <td style={{ ...td }}>{r.final_score ?? ''}</td>
                  <td style={{ ...td }}>
                    <StatusBadge status={r.status} />
                  </td>
                  <td style={{ ...td }}>
                    <RowActions
                      onView={() => {
                        onSelect(r.name)
                        onNavigate('appraisal-form')
                      }}
                      onEdit={
                        isHRAdmin
                          ? () => {
                              onSelect(r.name)
                              onNavigate('appraisal-form')
                            }
                          : undefined
                      }
                      onDelete={isHRAdmin ? () => handleDelete(r.name) : undefined}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <EmptyState text="No appraisals match your filters." />}
        </div>
      )}
    </div>
  )
}
