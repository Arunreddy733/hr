import { useEffect, useMemo, useState } from 'react'
import { getList, deleteDoc } from '../api/client'
import type { Page } from '../types'
import { Loading, EmptyState, StatusBadge, tableWrap, table, th, td, btnPrimary, RowActions } from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { Pagination, PAGE_SIZE } from '../components/Pagination'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

interface BenefitClaimRow {
  name: string
  employee: string
  employee_name?: string
  claim_date: string
  earning_component: string
  claimed_amount: number
  salary_slip?: string | null
  docstatus: number
}

const DOCSTATUS = ['Draft', 'Submitted', 'Cancelled']

export function EmployeeBenefitClaimsPage({
  onNavigate,
  onSelect,
  isHRAdmin,
}: {
  onNavigate: (p: Page) => void
  onSelect: (name: string) => void
  isHRAdmin: boolean
}) {
  const t = useT()
  const [rows, setRows] = useState<BenefitClaimRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)

  function load() {
    setLoading(true)
    getList<BenefitClaimRow>('Employee Benefit Claim', {
      fields: ['name', 'employee', 'employee_name', 'claim_date', 'earning_component', 'claimed_amount', 'salary_slip', 'docstatus'],
      order_by: 'modified desc',
    })
      .then(setRows)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load benefit claims'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])
  useEffect(() => setPage(1), [search, status])

  async function handleDelete(name: string) {
    try {
      await deleteDoc('Employee Benefit Claim', name)
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to delete benefit claim')
    }
  }

  function open(name: string) {
    onSelect(name)
    onNavigate('benefit-claim-form')
  }

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        if (search && !(r.employee_name || r.employee || '').toLowerCase().includes(search.toLowerCase())) return false
        if (status && DOCSTATUS[r.docstatus] !== status) return false
        return true
      }),
    [rows, search, status]
  )
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  if (loading) return <Loading />

  return (
    <div>
      {isHRAdmin && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
          <button style={{ ...btnPrimary }} onClick={() => open('')}>
            + {t.common.new} Benefit Claim
          </button>
        </div>
      )}

      <FilterSection>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px 14px' }}>
          <div>
            <label style={{ ...fLbl }}>{t.filter.searchEmployee}</label>
            <input style={{ ...fInp }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.filter.searchEmployee} />
          </div>
          <div>
            <label style={{ ...fLbl }}>{t.fields.docstatus}</label>
            <select style={{ ...fInp }} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">{t.common.all}</option>
              {DOCSTATUS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>
      </FilterSection>

      <div style={{ ...tableWrap }}>
        <table style={{ ...table }}>
          <thead>
            <tr>
              <th style={{ ...th }}>{t.fields.employee}</th>
              <th style={{ ...th }}>Claim Date</th>
              <th style={{ ...th }}>Earning Component</th>
              <th style={{ ...th }}>Claimed Amount</th>
              <th style={{ ...th }}>Salary Slip</th>
              <th style={{ ...th }}>{t.fields.docstatus}</th>
              <th style={{ ...th }}>{t.common.actions}</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((r) => (
              <tr key={r.name} style={{ cursor: 'pointer' }} onClick={() => open(r.name)}>
                <td style={{ ...td }}>{r.employee_name || r.employee}</td>
                <td style={{ ...td }}>{r.claim_date}</td>
                <td style={{ ...td }}>{r.earning_component}</td>
                <td style={{ ...td }}>{r.claimed_amount ?? 0}</td>
                <td style={{ ...td }}>{r.salary_slip || ''}</td>
                <td style={{ ...td }}>
                  <StatusBadge status={DOCSTATUS[r.docstatus]} />
                </td>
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
        {filtered.length === 0 && <EmptyState text="No benefit claims match your filters." />}
        <Pagination page={page} setPage={setPage} total={filtered.length} />
      </div>
    </div>
  )
}
