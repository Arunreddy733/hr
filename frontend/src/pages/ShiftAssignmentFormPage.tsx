import { useEffect, useState } from 'react'
import { getList, insertDoc, submitDoc } from '../api/client'
import {
  FormPageHeader,
  FormSection,
  Field,
  EditField,
  LinkField,
  btnPrimary,
  btnSecondary,
  colors,
} from '../components/common'
import { useT } from '../i18n'
import { todayStr } from '../utils/date'
import { showError } from '../components/Toast'
import { takeFormPrefill } from '../utils/prefill'

const STATUSES = ['Active', 'Inactive']

export function ShiftAssignmentFormPage({ onBack }: { onBack: () => void }) {
  const t = useT()
  const [creating, setCreating] = useState(false)
  const [employees, setEmployees] = useState<{ name: string; company: string; department?: string | null }[]>([])
  // Seeded once from the Connections-panel "+" handoff (read + cleared on mount).
  const [form, setForm] = useState(() => ({
    employee: '',
    shift_type: takeFormPrefill().shift_type || '',
    start_date: todayStr(),
    end_date: '',
    status: 'Active',
    shift_location: '',
  }))

  // company/department are `reqd`/fetch_from on the doctype; the REST API doesn't run the
  // Desk form's fetch_from, so they're resolved from the chosen employee.
  useEffect(() => {
    getList<{ name: string; company: string; department?: string | null }>('Employee', {
      fields: ['name', 'company', 'department'],
      filters: { status: 'Active' },
    })
      .then(setEmployees)
      .catch(() => {})
  }, [])

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }))
  const emp = employees.find((e) => e.name === form.employee)

  async function handleCreate(alsoSubmit: boolean) {
    setCreating(true)
    try {
      const created = await insertDoc<{ name: string }>('Shift Assignment', {
        employee: form.employee,
        shift_type: form.shift_type,
        start_date: form.start_date,
        end_date: form.end_date || undefined,
        status: form.status,
        shift_location: form.shift_location || undefined,
        company: emp?.company,
        department: emp?.department || undefined,
      })
      // Shift Assignment is submittable, and `get_shifts_for_date` only considers submitted
      // (docstatus=1) assignments — a draft is silently invisible to the attendance engine,
      // so submitting is part of creation rather than a separate step to forget.
      if (alsoSubmit) await submitDoc('Shift Assignment', created.name)
      onBack()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to create shift assignment')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div>
      <FormPageHeader backLabel={`← Back to ${t.nav.shiftAssignments}`} onBack={onBack} />

      <FormSection title="Employee Details">
        <LinkField
          label={t.fields.employee}
          value={form.employee}
          doctype="Employee"
          filters={{ status: 'Active' }}
          reqd
          onChange={set('employee')}
        />
        <Field label={t.fields.company} value={emp?.company} />
        <Field label={t.fields.department} value={emp?.department} />
      </FormSection>

      <FormSection title="Shift Details">
        <LinkField label={t.fields.shiftType} value={form.shift_type} doctype="Shift Type" reqd onChange={set('shift_type')} />
        <LinkField
          label={t.fields.shiftLocation}
          value={form.shift_location}
          doctype="Shift Location"
          onChange={set('shift_location')}
        />
        <EditField label={t.fields.startDate} type="date" value={form.start_date} reqd onChange={set('start_date')} />
        <EditField
          label={t.fields.endDate}
          type="date"
          value={form.end_date}
          hint="Leave blank for an open-ended assignment."
          onChange={set('end_date')}
        />
        <EditField label={t.fields.status} value={form.status} options={STATUSES} onChange={set('status')} />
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
        Auto attendance only resolves a shift from a <strong>submitted, Active</strong> assignment.
        HRMS also flips an assignment to Inactive automatically once its End Date passes.
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button style={{ ...btnSecondary }} disabled={creating} onClick={() => handleCreate(false)}>
          Save as Draft
        </button>
        <button style={{ ...btnPrimary }} disabled={creating} onClick={() => handleCreate(true)}>
          {creating ? t.common.creating : 'Create & Submit'}
        </button>
      </div>
    </div>
  )
}
