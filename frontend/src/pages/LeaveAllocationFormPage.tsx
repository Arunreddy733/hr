import { useEffect, useState } from 'react'
import { getDoc, insertDoc, updateDoc, submitDoc, cancelDoc } from '../api/client'
import {
  FormPageHeader,
  FormSection,
  Field,
  EditField,
  CheckField,
  CheckDisplay,
  LinkField,
  TextAreaField,
  Loading,
  StatusBadge,
  btnPrimary,
  btnSecondary,
  colors,
} from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { useT } from '../i18n'
import { todayStr } from '../utils/date'
import { showError } from '../components/Toast'

const DOCSTATUS = ['Draft', 'Submitted', 'Cancelled']

export function LeaveAllocationFormPage({
  name,
  onBack,
  isHRAdmin,
}: {
  name?: string
  onBack: () => void
  isHRAdmin: boolean
}) {
  const t = useT()
  const isNew = !name
  const [loading, setLoading] = useState(!isNew)
  const [doc, setDoc] = useState<Record<string, any> | null>(null)
  const [editing, setEditing] = useState(isNew)
  const [saving, setSaving] = useState(false)
  const [acting, setActing] = useState(false)
  const [form, setForm] = useState({
    employee: '',
    leave_type: '',
    from_date: `${new Date().getFullYear()}-01-01`,
    to_date: `${new Date().getFullYear()}-12-31`,
    new_leaves_allocated: '0',
    carry_forward: 0 as number,
    description: '',
  })

  function seed(d: Record<string, any>) {
    setForm({
      employee: d.employee || '',
      leave_type: d.leave_type || '',
      from_date: d.from_date || todayStr(),
      to_date: d.to_date || todayStr(),
      new_leaves_allocated: String(d.new_leaves_allocated ?? 0),
      carry_forward: Number(d.carry_forward || 0),
      description: d.description || '',
    })
  }

  function reload() {
    return getDoc<Record<string, any>>('Leave Allocation', name!).then((d) => {
      setDoc(d)
      seed(d)
      return d
    })
  }

  useEffect(() => {
    if (isNew) return
    setLoading(true)
    reload()
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load leave allocation'))
      .finally(() => setLoading(false))
  }, [name])

  const set = (k: keyof typeof form) => (v: any) => setForm((f) => ({ ...f, [k]: v }))

  async function save() {
    const missing = [!form.employee && 'Employee', !form.leave_type && 'Leave Type'].filter(Boolean)
    if (missing.length) {
      showError(`Please fill all mandatory fields: ${missing.join(', ')}`)
      return
    }
    setSaving(true)
    try {
      const payload = {
        employee: form.employee,
        leave_type: form.leave_type,
        from_date: form.from_date,
        to_date: form.to_date,
        new_leaves_allocated: Number(form.new_leaves_allocated || 0),
        carry_forward: form.carry_forward,
        description: form.description || undefined,
      }
      if (isNew) {
        // Submitted, not left as a draft: a draft allocation creates no Leave Ledger Entry, so
        // the employee's balance would stay at zero and every Leave Application would be
        // rejected for insufficient balance.
        const created = await insertDoc<{ name: string }>('Leave Allocation', payload)
        await submitDoc('Leave Allocation', created.name)
        onBack()
      } else {
        await updateDoc('Leave Allocation', name!, payload)
        await reload()
        setEditing(false)
      }
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to save leave allocation')
    } finally {
      setSaving(false)
    }
  }

  async function act(fn: () => Promise<any>, label: string) {
    setActing(true)
    try {
      await fn()
      await reload()
    } catch (e) {
      showError(e instanceof Error ? e.message : `Failed to ${label}`)
    } finally {
      setActing(false)
    }
  }

  if (loading) return <Loading />
  const view = !isNew && !editing
  const docstatus = Number(doc?.docstatus ?? 0)
  // A submitted allocation is locked by the framework — the only lawful change is Cancel.
  const canEdit = !isNew && isHRAdmin && docstatus === 0

  const header = (
    <FormPageHeader
      backLabel={`← Back to ${t.nav.leaveAllocations}`}
      onBack={onBack}
      canEdit={canEdit}
      editing={editing && !isNew}
      onEdit={() => setEditing(true)}
      onCancelEdit={() => {
        setEditing(false)
        if (doc) seed(doc)
      }}
      onSave={save}
      saving={saving}
    />
  )

  const main = (
    <>
      {doc && (
        <div
          style={{
            background: colors.surface,
            border: `1px solid ${colors.border}`,
            borderLeft: `3px solid ${colors.teal}`,
            borderRadius: 10,
            padding: '13px 17px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, color: colors.text }}>{doc.employee_name || doc.employee}</div>
            <div style={{ fontSize: 12.5, color: colors.textMuted }}>
              {doc.name} · {doc.leave_type}
            </div>
          </div>
          <StatusBadge status={doc.expired ? 'Expired' : DOCSTATUS[docstatus]} />
        </div>
      )}

      <div>
        <FormSection title="Allocation">
          {view || !isNew ? (
            <Field label={t.fields.employee} value={doc?.employee_name || form.employee} />
          ) : (
            <LinkField
              label={t.fields.employee}
              value={form.employee}
              doctype="Employee"
              filters={{ status: 'Active' }}
              reqd
              onChange={set('employee')}
            />
          )}
          {view ? (
            <Field label={t.fields.leaveType} value={form.leave_type} />
          ) : (
            <LinkField label={t.fields.leaveType} value={form.leave_type} doctype="Leave Type" reqd onChange={set('leave_type')} />
          )}
          {view ? (
            <Field label={t.fields.fromDate} value={form.from_date} />
          ) : (
            <EditField label={t.fields.fromDate} type="date" value={form.from_date} reqd onChange={set('from_date')} />
          )}
          {view ? (
            <Field label={t.fields.toDate} value={form.to_date} />
          ) : (
            <EditField label={t.fields.toDate} type="date" value={form.to_date} reqd onChange={set('to_date')} />
          )}
          {view ? (
            <Field label={t.fields.newLeavesAllocated} value={form.new_leaves_allocated} />
          ) : (
            <EditField
              label={t.fields.newLeavesAllocated}
              type="number"
              step="0.5"
              value={form.new_leaves_allocated}
              onChange={set('new_leaves_allocated')}
            />
          )}
          {view ? (
            <CheckDisplay label={t.fields.carryForward} value={form.carry_forward} />
          ) : (
            <CheckField
              label="Add unused leaves from previous allocations"
              value={form.carry_forward}
              hint="Only allowed when the Leave Type has Is Carry Forward enabled."
              onChange={set('carry_forward')}
            />
          )}
        </FormSection>

        {/* All computed by the controller from the leave ledger — never editable. */}
        {doc && (
          <FormSection title="Computed" hint="Maintained by HRMS from the leave ledger">
            <Field label="Unused Leaves" value={doc.unused_leaves ?? 0} />
            <Field label={t.fields.totalLeavesAllocated} value={doc.total_leaves_allocated ?? 0} />
            <Field label="Total Leaves Encashed" value={doc.total_leaves_encashed ?? 0} />
            <Field label="Carry Forwarded Leaves" value={doc.carry_forwarded_leaves_count ?? 0} />
            <Field label={t.fields.company} value={doc.company} />
            <Field label={t.fields.department} value={doc.department} />
            <CheckDisplay label="Expired" value={doc.expired} />
            <Field label="Leave Period" value={doc.leave_period} />
            <Field label="Leave Policy" value={doc.leave_policy} />
            <Field label={t.fields.amendedFrom} value={doc.amended_from} />
          </FormSection>
        )}

        <FormSection title="Notes" collapsed={view && !form.description}>
          {view ? (
            <Field label={t.fields.description} value={form.description} />
          ) : (
            <TextAreaField label={t.fields.description} value={form.description} onChange={set('description')} />
          )}
        </FormSection>
      </div>

      {isNew && (
        <button style={{ ...btnPrimary }} disabled={saving} onClick={save}>
          {saving ? t.common.creating : 'Create & Submit Allocation'}
        </button>
      )}

      {!isNew && isHRAdmin && !editing && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {docstatus === 0 && (
            <button style={{ ...btnPrimary }} disabled={acting} onClick={() => act(() => submitDoc('Leave Allocation', name!), 'submit')}>
              {t.common.submit}
            </button>
          )}
          {docstatus === 1 && (
            <button style={{ ...btnSecondary }} disabled={acting} onClick={() => act(() => cancelDoc('Leave Allocation', name!), 'cancel')}>
              Cancel Allocation
            </button>
          )}
        </div>
      )}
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

  return <DetailPageLayout header={header} main={main} doctype="Leave Allocation" docname={doc?.name} />
}
