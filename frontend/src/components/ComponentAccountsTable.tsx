import { useEffect, useState } from 'react'
import { getLinkOptions, type LinkOption } from '../api/hr'
import { colors, btnSecondary, tableWrap, table, th, td } from './common'
import type { SalaryComponentAccountRow } from '../types'

const cellInp: React.CSSProperties = {
  width: '100%',
  padding: '6px 8px',
  borderRadius: 6,
  border: `1px solid ${colors.border}`,
  fontSize: 13,
  color: colors.text,
  background: colors.surface,
  boxSizing: 'border-box',
}

/** Editor for Salary Component's `accounts` child table — the per-company GL account each
 * component posts to when salary slips are submitted. Without a row for the payroll run's
 * company, `submit_salary_slips` fails with "Please set account in Salary Component X",
 * which is exactly why this table needs to be visible and editable in the SPA. The Account
 * picker is filtered to the row's company (leaf accounts only) — accounts are per-company
 * in ERPNext, so an unfiltered list would offer accounts the save would then reject. */
export function ComponentAccountsTable({
  rows,
  onChange,
  disabled,
}: {
  rows: SalaryComponentAccountRow[]
  onChange: (rows: SalaryComponentAccountRow[]) => void
  disabled?: boolean
}) {
  const [companies, setCompanies] = useState<LinkOption[]>([])
  const [accountsByCompany, setAccountsByCompany] = useState<Record<string, LinkOption[]>>({})

  useEffect(() => {
    getLinkOptions('Company').then(setCompanies).catch(() => {})
  }, [])

  // Fetch account options lazily per company represented in the rows.
  useEffect(() => {
    const wanted = [...new Set(rows.map((r) => r.company).filter(Boolean))]
    for (const c of wanted) {
      if (accountsByCompany[c]) continue
      getLinkOptions('Account', { company: c, is_group: 0 })
        .then((opts) => setAccountsByCompany((m) => ({ ...m, [c]: opts })))
        .catch(() => {})
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows.map((r) => r.company).join('|')])

  function update(i: number, patch: Partial<SalaryComponentAccountRow>) {
    onChange(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)))
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <div style={{ fontWeight: 700, fontSize: 13.5, color: colors.text }}>Accounts (per company)</div>
        {!disabled && (
          <button
            type="button"
            style={{ ...btnSecondary, padding: '5px 12px', fontSize: 12.5 }}
            onClick={() => onChange([...rows, { company: companies.length === 1 ? companies[0].value : '', account: '' }])}
          >
            + Add Row
          </button>
        )}
      </div>
      {rows.length === 0 ? (
        <div style={{ color: colors.textMuted, fontSize: 13, padding: '8px 0 4px' }}>
          No accounts set — payroll for a company can't post accounting entries for this component until its
          account is added here.
        </div>
      ) : (
        <div style={{ ...tableWrap }}>
          <table style={{ ...table }}>
            <thead>
              <tr>
                <th style={{ ...th }}>Company</th>
                <th style={{ ...th }}>Account</th>
                {!disabled && <th style={{ ...th }} />}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td style={{ ...td, minWidth: 170 }}>
                    {disabled ? (
                      r.company
                    ) : (
                      <select
                        style={cellInp}
                        value={r.company}
                        onChange={(e) => update(i, { company: e.target.value, account: '' })}
                      >
                        <option value="">Select Company</option>
                        {companies.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td style={{ ...td, minWidth: 210 }}>
                    {disabled ? (
                      r.account
                    ) : (
                      <select
                        style={cellInp}
                        value={r.account}
                        disabled={!r.company}
                        onChange={(e) => update(i, { account: e.target.value })}
                      >
                        <option value="">{r.company ? 'Select Account' : 'Pick a company first'}</option>
                        {(accountsByCompany[r.company] || []).map((a) => (
                          <option key={a.value} value={a.value}>
                            {a.label}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                  {!disabled && (
                    <td style={{ ...td, textAlign: 'center' }}>
                      <button
                        type="button"
                        onClick={() => onChange(rows.filter((_, idx) => idx !== i))}
                        style={{
                          border: 'none',
                          background: colors.dangerSoft,
                          color: colors.danger,
                          borderRadius: 6,
                          width: 26,
                          height: 26,
                          cursor: 'pointer',
                          fontWeight: 700,
                        }}
                      >
                        ×
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
