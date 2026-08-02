import { useEffect, useState } from 'react'
import { getCompanyCostCenterAndExpenseAccount, getExpenseApprovalDetails, getExpenseClaimTypes } from '../api/hr'
import { insertDoc } from '../api/client'
import type { CurrentEmployee, Page } from '../types'
import { card, colors, inp, lbl, btnPrimary, btnSecondary } from '../components/common'
import { todayStr } from '../utils/date'
import { showError } from '../components/Toast'

interface Row {
  expense_type: string
  amount: string
  description: string
}

export function ExpenseApplyPage({
  employee,
  onNavigate,
  isHRAdmin,
  onCreateForEmployee,
}: {
  employee: CurrentEmployee | null
  onNavigate: (p: Page) => void
  isHRAdmin?: boolean
  onCreateForEmployee?: () => void
}) {
  const [types, setTypes] = useState<{ name: string }[]>([])
  const [approver, setApprover] = useState<{ expense_approver?: string; expense_approver_name?: string }>({})
  const [accountInfo, setAccountInfo] = useState<{ cost_center: string | null; default_expense_claim_payable_account: string | null }>({
    cost_center: null,
    default_expense_claim_payable_account: null,
  })
  const [rows, setRows] = useState<Row[]>([{ expense_type: '', amount: '', description: '' }])
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    if (!employee) return
    getExpenseClaimTypes()
      .then((t) => {
        setTypes(t || [])
        setRows((r) => [{ ...r[0], expense_type: (t || [])[0]?.name || '' }])
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load expense claim types'))
    getExpenseApprovalDetails(employee.name)
      .then(setApprover)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load approver details'))
    if (employee.company)
      getCompanyCostCenterAndExpenseAccount(employee.company)
        .then(setAccountInfo)
        .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load cost center info'))
  }, [employee])

  if (!employee) {
    if (isHRAdmin) {
      return (
        <div style={{ ...card, maxWidth: 560 }}>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>No Employee record linked to your account</div>
          <div style={{ fontSize: 13, color: colors.textMuted, marginBottom: 16 }}>
            As an HR admin you can still submit an expense claim on behalf of any employee.
          </div>
          <button style={{ ...btnPrimary }} onClick={() => (onCreateForEmployee ? onCreateForEmployee() : onNavigate('expense-claim-form'))}>
            + New Expense Claim (any employee)
          </button>
        </div>
      )
    }
    return <div style={{ color: colors.textMuted }}>No Employee record linked to your account.</div>
  }

  function updateRow(i: number, patch: Partial<Row>) {
    setRows((r) => r.map((row, idx) => (idx === i ? { ...row, ...patch } : row)))
  }

  // A type picked on one line disappears from the other lines' dropdowns — one line per
  // expense type. (Multiple costs of the same type belong summed on one line; Frappe would
  // accept duplicates but they read as double-entry mistakes.)
  const usedTypes = new Set(rows.map((r) => r.expense_type).filter(Boolean))
  const allTypesUsed = types.length > 0 && types.every((t) => usedTypes.has(t.name))

  function addRow() {
    const firstUnused = types.find((t) => !usedTypes.has(t.name))
    if (!firstUnused) return
    setRows((r) => [...r, { expense_type: firstUnused.name, amount: '', description: '' }])
  }

  function removeRow(i: number) {
    setRows((r) => r.filter((_, idx) => idx !== i))
  }

  const total = rows.reduce((sum, r) => sum + (parseFloat(r.amount) || 0), 0)

  async function submit() {
    if (total === 0) {
      showError('Please add at least one expense line with an amount.')
      return
    }
    setSaving(true)
    try {
      await insertDoc('Expense Claim', {
        employee: employee!.name,
        company: employee!.company,
        posting_date: todayStr(),
        expense_approver: approver.expense_approver,
        cost_center: accountInfo.cost_center,
        payable_account: accountInfo.default_expense_claim_payable_account,
        expenses: rows
          .filter((r) => r.expense_type && r.amount)
          .map((r) => ({ expense_type: r.expense_type, amount: parseFloat(r.amount), description: r.description })),
      })
      setSuccess(true)
      setTimeout(() => onNavigate('expenses'), 1200)
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to submit claim')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div style={{ ...card }}>
        <div style={{ fontWeight: 700, marginBottom: 14 }}>Expense Line Items</div>
        {rows.map((row, i) => (
          <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 10, alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>
              {i === 0 && <label style={{ ...lbl }}>Expense Type</label>}
              <select style={{ ...inp }} value={row.expense_type} onChange={(e) => updateRow(i, { expense_type: e.target.value })}>
                {/* Show the row's own selection plus only the not-yet-used types. */}
                {types
                  .filter((t) => t.name === row.expense_type || !usedTypes.has(t.name))
                  .map((t) => (
                    <option key={t.name} value={t.name}>
                      {t.name}
                    </option>
                  ))}
              </select>
            </div>
            <div style={{ width: 130 }}>
              {i === 0 && <label style={{ ...lbl }}>Amount</label>}
              <input
                style={{ ...inp }}
                type="number"
                min="0"
                value={row.amount}
                onChange={(e) => updateRow(i, { amount: e.target.value })}
              />
            </div>
            <div style={{ flex: 1 }}>
              {i === 0 && <label style={{ ...lbl }}>Description</label>}
              <input
                style={{ ...inp }}
                value={row.description}
                onChange={(e) => updateRow(i, { description: e.target.value })}
              />
            </div>
            {rows.length > 1 && (
              <button style={{ ...btnSecondary, padding: '9px 12px' }} onClick={() => removeRow(i)}>
                ✕
              </button>
            )}
          </div>
        ))}
        <button
          style={{
            ...btnSecondary,
            marginTop: 4,
            opacity: allTypesUsed ? 0.45 : 1,
            cursor: allTypesUsed ? 'not-allowed' : 'pointer',
          }}
          disabled={allTypesUsed}
          title={allTypesUsed ? 'Every expense type already has a line' : undefined}
          onClick={addRow}
        >
          + Add Line
        </button>

        <div style={{ marginTop: 20, fontSize: 14, fontWeight: 700 }}>
          Total: {total.toFixed(2)}
        </div>

        {approver.expense_approver_name && (
          <div style={{ fontSize: 12.5, color: colors.textMuted, marginTop: 6 }}>
            Approver: <strong>{approver.expense_approver_name}</strong>
          </div>
        )}

        {success ? (
          <div style={{ color: colors.accent, fontWeight: 600, marginTop: 16 }}>Expense claim submitted ✓</div>
        ) : (
          <button style={{ ...btnPrimary, marginTop: 18 }} disabled={saving} onClick={submit}>
            {saving ? 'Submitting…' : 'Submit Claim'}
          </button>
        )}
      </div>
    </div>
  )
}
