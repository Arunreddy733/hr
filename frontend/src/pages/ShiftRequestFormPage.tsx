import { useEffect, useState } from 'react'
import { getDoc, getList, insertDoc, updateDoc } from '../api/client'
import { getShiftRequestApprovers } from '../api/hr'
import type { CurrentEmployee } from '../types'
import {
  FormPageHeader,
  FormSection,
  Field,
  EditField,
  LinkField,
  Loading,
  btnPrimary,
  colors,
  lbl,
  inp,
} from '../components/common'
import { useT } from '../i18n'
import { todayStr } from '../utils/date'
import { showError } from '../components/Toast'
import { takeFormPrefill } from '../utils/prefill'

export function ShiftRequestFormPage({
  employee,
  name,
  onBack,
  isHRAdmin,
}: {
  employee: CurrentEmployee | null
  /** Set when editing an existing draft; undefined means create. */
  name?: string
  onBack: () => void
  isHRAdmin: boolean
}) {
  const t = useT()
  const isNew = !name
  const [loading, setLoading] = useState(!isNew)
  const [approvers, setApprovers] = useState<{ name: string; full_name: string }[]>([])
  const [saving, setSaving] = useState(false)
  // Seeded once from the Connections-panel "+" handoff (read + cleared on mount; only
  // meaningful for a new request — an existing one is overwritten by getDoc below anyway).
  const [form, setForm] = useState(() => ({
    employee: employee?.name || '',
    company: employee?.company || '',
    shift_type: takeFormPrefill().shift_type || '',
    from_date: todayStr(),
    to_date: '',
    approver: '',
  }))

  useEffect(() => {
    // The approver list is the employee's own Shift Request Approver / department approvers,
    // resolved by HRMS — not any System User.
    const target = form.employee || employee?.name
    if (target) getShiftRequestApprovers(target).then(setApprovers).catch(() => setApprovers([]))
  }, [form.employee, employee])

  useEffect(() => {
    if (!form.employee || form.company) return
    getList<{ name: string; company: string }>('Employee', { fields: ['name', 'company'], filters: { name: form.employee } })
      .then((r) => r[0] && setForm((f) => ({ ...f, company: r[0].company })))
      .catch(() => {})
  }, [form.employee])

  useEffect(() => {
    if (isNew) return
    setLoading(true)
    getDoc<Record<string, any>>('Shift Request', name!)
      .then((d) =>
        setForm({
          employee: d.employee || '',
          company: d.company || '',
          shift_type: d.shift_type || '',
          from_date: d.from_date || todayStr(),
          to_date: d.to_date || '',
          approver: d.approver || '',
        })
      )
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load shift request'))
      .finally(() => setLoading(false))
  }, [name])

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }))

  async function save() {
    const missing = [
      !form.employee && 'Employee',
      !form.shift_type && 'Shift Type',
      !form.approver && 'Approver',
    ].filter(Boolean)
    if (missing.length) {
      showError(`Please fill all mandatory fields: ${missing.join(', ')}`)
      return
    }
    setSaving(true)
    try {
      const payload = {
        employee: form.employee,
        company: form.company,
        shift_type: form.shift_type,
        from_date: form.from_date,
        to_date: form.to_date || undefined,
        approver: form.approver,
        // Created as a Draft: HRMS refuses to submit a Shift Request whose status is still
        // "Draft", so approval happens on the detail page where the status is set to
        // Approved and submitted in one step.
        status: 'Draft',
      }
      if (isNew) await insertDoc('Shift Request', payload)
      else await updateDoc('Shift Request', name!, payload)
      onBack()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to save shift request')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loading />

  return (
    <div>
      <FormPageHeader backLabel={`← Back to ${t.nav.shiftRequests}`} onBack={onBack} />

      <FormSection title="Shift Request">
        {isHRAdmin && isNew ? (
          <LinkField
            label={t.fields.employee}
            value={form.employee}
            doctype="Employee"
            filters={{ status: 'Active' }}
            reqd
            onChange={(v) => setForm((f) => ({ ...f, employee: v, company: '', approver: '' }))}
          />
        ) : (
          <Field label={t.fields.employee} value={employee?.employee_name || form.employee} />
        )}
        <Field label={t.fields.company} value={form.company} />
        <LinkField label={t.fields.shiftType} value={form.shift_type} doctype="Shift Type" reqd onChange={set('shift_type')} />
        <EditField label={t.fields.fromDate} type="date" value={form.from_date} reqd onChange={set('from_date')} />
        <EditField
          label={t.fields.toDate}
          type="date"
          value={form.to_date}
          hint="Leave blank to request the shift open-ended."
          onChange={set('to_date')}
        />
        {/* Hand-rolled select rather than LinkField: the options come from HRMS's approver
            resolution, not from a plain doctype query. */}
        <div>
          <label style={{ ...lbl, color: colors.text, marginBottom: 6 }}>
            {t.fields.approver}
            <span style={{ color: colors.danger }}> *</span>
          </label>
          <div style={{ background: colors.fieldBg, border: `1px solid ${colors.border}`, borderRadius: 8 }}>
            <select
              style={{ ...inp, border: 'none', background: 'transparent', padding: '8px 10px' }}
              value={form.approver}
              onChange={(e) => set('approver')(e.target.value)}
            >
              {/* Mirrors LinkField's placeholder wording — "— none —" here read like a
                  legitimate selectable value rather than a prompt to pick an approver. */}
              <option value="">{`Select ${t.fields.approver}`}</option>
              {approvers.map((a) => (
                <option key={a.name} value={a.name}>
                  {a.full_name}
                </option>
              ))}
            </select>
          </div>
          {approvers.length === 0 && (
            <div style={{ fontSize: 11.5, color: colors.warning, marginTop: 6 }}>
              No approver is configured for this employee — set a Shift Request Approver on their
              Employee record, or a department approver.
            </div>
          )}
        </div>
      </FormSection>

      <div
        style={{
          background: colors.accentSoft,
          color: colors.accent,
          borderRadius: 9,
          padding: '11px 15px',
          fontSize: 12.5,
          lineHeight: 1.5,
          marginBottom: 16,
        }}
      >
        On approval HRMS creates and submits a matching <strong>Shift Assignment</strong> for the
        requested dates, which is what makes auto attendance start using the new shift. Cancelling
        the request cancels that assignment again.
      </div>

      <button style={{ ...btnPrimary }} disabled={saving} onClick={save}>
        {saving ? t.common.saving : isNew ? 'Create Request' : t.common.save}
      </button>
    </div>
  )
}
