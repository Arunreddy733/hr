import { useEffect, useMemo, useState } from 'react'
import { getExpenseClaims } from '../api/hr'
import { updateDoc } from '../api/client'
import type { CurrentEmployee, CurrentUser, ExpenseClaim } from '../types'
import { Loading, EmptyState, tableWrap, table, th, td, btnSecondary, btnDanger } from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

export function ExpenseApprovalsPage({
  employee,
  user,
}: {
  employee: CurrentEmployee | null
  user: CurrentUser | null
}) {
  const t = useT()
  const [rows, setRows] = useState<ExpenseClaim[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  function load() {
    if (!user) return
    setLoading(true)
    getExpenseClaims(employee?.name || '', user.name, true)
      .then((r) => setRows(r || []))
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load expense claim approvals'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [employee, user])

  async function act(name: string, approval_status: 'Approved' | 'Rejected') {
    try {
      await updateDoc('Expense Claim', name, { approval_status, docstatus: approval_status === 'Approved' ? 1 : 0 })
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Action failed')
    }
  }

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (search) {
        const q = search.toLowerCase()
        if (!r.employee_name?.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [rows, search])

  if (loading) return <Loading />

  return (
    <div>
      <FilterSection>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px 14px' }}>
          <div>
            <label style={{ ...fLbl }}>{t.common.search}</label>
            <input style={{ ...fInp }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.filter.searchEmployee} />
          </div>
        </div>
      </FilterSection>
      <div style={{ ...tableWrap }}>
        <table style={{ ...table }}>
          <thead>
            <tr>
              <th style={{ ...th }}>Employee</th>
              <th style={{ ...th }}>Date</th>
              <th style={{ ...th }}>Amount</th>
              <th style={{ ...th }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.name}>
                <td style={{ ...td }}>{r.employee_name}</td>
                <td style={{ ...td }}>{r.posting_date}</td>
                <td style={{ ...td }}>{r.total_claimed_amount}</td>
                <td style={{ ...td }}>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button style={{ ...btnSecondary, padding: '5px 10px' }} onClick={() => act(r.name, 'Approved')}>
                      Approve
                    </button>
                    <button style={{ ...btnDanger, padding: '5px 10px' }} onClick={() => act(r.name, 'Rejected')}>
                      Reject
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <EmptyState text="Nothing pending your approval." />}
      </div>
    </div>
  )
}
