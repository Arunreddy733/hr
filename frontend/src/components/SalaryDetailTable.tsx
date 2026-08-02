import { useEffect, useState } from 'react'
import { getLinkOptions, type LinkOption } from '../api/hr'
import { getDoc } from '../api/client'
import { colors, btnSecondary, tableWrap, table, th, td } from './common'
import type { SalaryComponent, SalaryDetailRow } from '../types'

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

/** Minimal repeatable-row editor for a Salary Structure's `earnings`/`deductions` child
 * table (doctype `Salary Detail`) and reused nowhere else — deliberately not a generic
 * table-editor component, just enough for this one shape: pick a Salary Component, then
 * either a flat Amount or a computed Formula. */
export function SalaryDetailTable({
  title,
  rows,
  onChange,
  disabled,
}: {
  title: string
  rows: SalaryDetailRow[]
  onChange: (rows: SalaryDetailRow[]) => void
  disabled?: boolean
}) {
  const [components, setComponents] = useState<LinkOption[]>([])

  useEffect(() => {
    getLinkOptions('Salary Component').then(setComponents).catch(() => {})
  }, [])

  function updateRow(i: number, patch: Partial<SalaryDetailRow>) {
    onChange(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)))
  }

  /** Mirrors Desk: picking a Salary Component pulls the component master's own defaults
   * (formula / amount / condition / flags) into the row, so a component defined with a
   * formula shows that formula immediately instead of an empty Amount box. Overwrites the
   * row's values on every component change — same as Desk's fetch — since the freshly
   * picked component's defaults are what the user is asking for. */
  async function pickComponent(i: number, component: string) {
    if (!component) {
      updateRow(i, { salary_component: '' })
      return
    }
    try {
      const c = await getDoc<SalaryComponent>('Salary Component', component)
      onChange(
        rows.map((r, idx) =>
          idx === i
            ? {
                ...r,
                salary_component: component,
                amount_based_on_formula: Number(c.amount_based_on_formula || 0),
                formula: c.formula || '',
                amount: c.amount != null && c.amount !== 0 ? String(c.amount) : '',
                statistical_component: Number(c.statistical_component || 0),
                do_not_include_in_total: Number(c.do_not_include_in_total || 0),
              }
            : r
        )
      )
    } catch {
      // Master fetch failing shouldn't block picking the component itself.
      updateRow(i, { salary_component: component })
    }
  }
  function addRow() {
    onChange([...rows, { salary_component: '', amount: '' }])
  }
  function removeRow(i: number) {
    onChange(rows.filter((_, idx) => idx !== i))
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <div style={{ fontWeight: 700, fontSize: 13.5, color: colors.text }}>{title}</div>
        {!disabled && (
          <button type="button" style={{ ...btnSecondary, padding: '5px 12px', fontSize: 12.5 }} onClick={addRow}>
            + Add Row
          </button>
        )}
      </div>
      {rows.length === 0 ? (
        <div style={{ color: colors.textMuted, fontSize: 13, padding: '8px 0 4px' }}>No components added.</div>
      ) : (
        <div style={{ ...tableWrap }}>
          <table style={{ ...table }}>
            <thead>
              <tr>
                <th style={{ ...th }}>Component</th>
                <th style={{ ...th }}>Formula?</th>
                <th style={{ ...th }}>Formula / Amount</th>
                {!disabled && <th style={{ ...th }} />}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const useFormula = !!Number(r.amount_based_on_formula || 0)
                return (
                  <tr key={i}>
                    <td style={{ ...td, minWidth: 180 }}>
                      {disabled ? (
                        r.salary_component
                      ) : (
                        <select
                          style={cellInp}
                          value={r.salary_component}
                          onChange={(e) => pickComponent(i, e.target.value)}
                        >
                          <option value="">— select —</option>
                          {components.map((c) => (
                            <option key={c.value} value={c.value}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td style={{ ...td, textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        checked={useFormula}
                        disabled={disabled}
                        onChange={(e) => updateRow(i, { amount_based_on_formula: e.target.checked ? 1 : 0 })}
                        style={{ width: 15, height: 15, accentColor: colors.accent }}
                      />
                    </td>
                    <td style={{ ...td, minWidth: 200 }}>
                      {useFormula ? (
                        <input
                          style={cellInp}
                          placeholder="e.g. base * 0.4"
                          value={r.formula || ''}
                          disabled={disabled}
                          onChange={(e) => updateRow(i, { formula: e.target.value })}
                        />
                      ) : (
                        <input
                          style={cellInp}
                          type="number"
                          placeholder="Amount"
                          value={r.amount ?? ''}
                          disabled={disabled}
                          onChange={(e) => updateRow(i, { amount: e.target.value })}
                        />
                      )}
                    </td>
                    {!disabled && (
                      <td style={{ ...td, textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => removeRow(i)}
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
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
