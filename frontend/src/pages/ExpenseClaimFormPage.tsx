import { useEffect, useState } from 'react'
import { getDoc, getList, insertDoc, updateDoc } from '../api/client'
import { getExpenseClaimTypes, getCompanyCostCenterAndExpenseAccount } from '../api/hr'
import type { CurrentUser, ExpenseClaim, ExpenseClaimDetailRow } from '../types'
import { card, Loading, FormPageHeader, inp, lbl, btnPrimary, btnSecondary, LinkField } from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { WorkflowPanel } from '../components/WorkflowPanel'
import { showError } from '../components/Toast'

interface EmployeeOption {
  name: string
  employee_name: string
  company?: string
}

export function ExpenseClaimFormPage({
  name,
  onBack,
  isHRAdmin,
  user,
}: {
  name?: string
  onBack: () => void
  isHRAdmin: boolean
  user?: CurrentUser | null
}) {
  const isNew = !name
  const [loading, setLoading] = useState(!isNew)
  const [doc, setDoc] = useState<ExpenseClaim | null>(null)
  const [editing, setEditing] = useState(isNew)
  const [saving, setSaving] = useState(false)
  const [acting, setActing] = useState(false)
  const [employees, setEmployees] = useState<EmployeeOption[]>([])
  const [types, setTypes] = useState<{ name: string }[]>([])
  const [employee, setEmployee] = useState('')
  const [company, setCompany] = useState('')
  const [rows, setRows] = useState<ExpenseClaimDetailRow[]>([{ expense_type: '', amount: 0, description: '' }])

  useEffect(() => {
    getList<EmployeeOption>('Employee', { fields: ['name', 'employee_name', 'company'], filters: { status: 'Active' } })
      .then(setEmployees)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load employees'))
    getExpenseClaimTypes()
      .then((t) => {
        setTypes(t || [])
        if (isNew) setRows([{ expense_type: (t || [])[0]?.name || '', amount: 0, description: '' }])
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load expense claim types'))
  }, [])

  function load() {
    if (isNew) return
    setLoading(true)
    return getDoc<ExpenseClaim>('Expense Claim', name!)
      .then((d) => {
        setDoc(d)
        setEmployee(d.employee)
        setCompany(d.company)
        setRows(d.expenses && d.expenses.length ? d.expenses : [{ expense_type: '', amount: 0, description: '' }])
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load expense claim'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [name])

  function updateRow(i: number, patch: Partial<ExpenseClaimDetailRow>) {
    setRows((r) => r.map((row, idx) => (idx === i ? { ...row, ...patch } : row)))
  }
  function addRow() {
    setRows((r) => [...r, { expense_type: types[0]?.name || '', amount: 0, description: '' }])
  }
  function removeRow(i: number) {
    setRows((r) => r.filter((_, idx) => idx !== i))
  }

  async function save() {
    setSaving(true)
    try {
      const expenses = rows.filter((r) => r.expense_type && r.amount).map((r) => ({ expense_type: r.expense_type, amount: Number(r.amount), description: r.description }))
      if (isNew) {
        const emp = employees.find((e) => e.name === employee)
        const empCompany = emp?.company || company
        const accountInfo = empCompany
          ? await getCompanyCostCenterAndExpenseAccount(empCompany)
          : { cost_center: null, default_expense_claim_payable_account: null }
        await insertDoc<ExpenseClaim>('Expense Claim', {
          employee,
          company: empCompany,
          posting_date: new Date().toISOString().slice(0, 10),
          cost_center: accountInfo.cost_center,
          payable_account: accountInfo.default_expense_claim_payable_account,
          expenses,
        })
        onBack()
      } else {
        await updateDoc('Expense Claim', name!, { expenses })
        await load()
        setEditing(false)
      }
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to save expense claim')
    } finally {
      setSaving(false)
    }
  }

  async function act(approval_status: 'Approved' | 'Rejected') {
    if (!name) return
    setActing(true)
    try {
      await updateDoc('Expense Claim', name, { approval_status, docstatus: approval_status === 'Approved' ? 1 : 0 })
      await load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Action failed')
    } finally {
      setActing(false)
    }
  }

  if (loading) return <Loading />

  const total = rows.reduce((s, r) => s + (Number(r.amount) || 0), 0)
  const viewMode = !isNew && !editing
  const canAct = !!doc && doc.approval_status === 'Draft' && (isHRAdmin || (!!user && doc.expense_approver === user.name))

  const header = (
    <FormPageHeader
      backLabel="← Back to Expense Claims"
      onBack={onBack}
      canEdit={isHRAdmin && !isNew}
      editing={editing && !isNew}
      onEdit={() => setEditing(true)}
      onCancelEdit={() => {
        setEditing(false)
        if (doc) setRows(doc.expenses && doc.expenses.length ? doc.expenses : rows)
      }}
      onSave={save}
      saving={saving}
    />
  )

  const main = (
    <>
      {doc && (
        <div style={{ ...card }}>
          <div style={{ fontSize: 18, fontWeight: 700 }}>{doc.employee_name}</div>
          <div style={{ fontSize: 13 }}>{doc.name} · {doc.posting_date}</div>
        </div>
      )}

      <div style={{ ...card }}>
        {isNew && (
          <div style={{ marginBottom: 18 }}>
            <LinkField
              label="Employee"
              value={employee}
              doctype="Employee"
              filters={{ status: 'Active' }}
              reqd
              onChange={(v) => {
                setEmployee(v)
                setCompany(employees.find((x) => x.name === v)?.company || '')
              }}
            />
          </div>
        )}

        <div style={{ fontWeight: 700, marginBottom: 12 }}>Expense Line Items</div>
        {rows.map((row, i) => (
          <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 10, alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>
              {i === 0 && <label style={{ ...lbl }}>Expense Type</label>}
              {viewMode ? (
                <div style={{ ...inp }}>{row.expense_type}</div>
              ) : (
                <select style={{ ...inp }} value={row.expense_type} onChange={(e) => updateRow(i, { expense_type: e.target.value })}>
                  {types.map((t) => (
                    <option key={t.name} value={t.name}>{t.name}</option>
                  ))}
                </select>
              )}
            </div>
            <div style={{ width: 140 }}>
              {i === 0 && <label style={{ ...lbl }}>Amount</label>}
              <input
                style={{ ...inp }}
                type="number"
                disabled={viewMode}
                value={row.amount}
                onChange={(e) => updateRow(i, { amount: parseFloat(e.target.value) || 0 })}
              />
            </div>
            <div style={{ flex: 1 }}>
              {i === 0 && <label style={{ ...lbl }}>Description</label>}
              <input style={{ ...inp }} disabled={viewMode} value={row.description || ''} onChange={(e) => updateRow(i, { description: e.target.value })} />
            </div>
            {!viewMode && rows.length > 1 && (
              <button style={{ ...btnSecondary, padding: '9px 12px' }} onClick={() => removeRow(i)}>
                ✕
              </button>
            )}
          </div>
        ))}
        {!viewMode && (
          <button style={{ ...btnSecondary, marginTop: 4 }} onClick={addRow}>
            + Add Line
          </button>
        )}
        <div style={{ marginTop: 18, fontSize: 15, fontWeight: 700 }}>Total: {total.toFixed(2)}</div>

        {isNew && (
          <button style={{ ...btnPrimary, marginTop: 20 }} disabled={saving} onClick={save}>
            {saving ? 'Creating…' : 'Create Expense Claim'}
          </button>
        )}
      </div>
    </>
  )

  if (isNew) {
    return (
      <div>
        {header}
        {main}
      </div>
    )
  }

  return (
    <DetailPageLayout
      header={header}
      main={main}
      doctype="Expense Claim"
      docname={doc?.name}
      docCreation={(doc as any)?.creation}
      docOwner={(doc as any)?.owner}
      sidebar={
        doc && (
          <WorkflowPanel
            currentState={doc.status}
            description={
              doc.approval_status === 'Draft'
                ? canAct
                  ? 'You can approve or reject this expense claim.'
                  : 'Awaiting action from the assigned expense approver.'
                : `This claim has already been ${doc.approval_status.toLowerCase()}.`
            }
            actions={
              canAct
                ? [
                    { label: 'Approve', variant: 'primary', loading: acting, onClick: () => act('Approved') },
                    { label: 'Reject', variant: 'danger', loading: acting, onClick: () => act('Rejected') },
                  ]
                : []
            }
          />
        )
      }
    />
  )
}
