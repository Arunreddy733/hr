import { useEffect, useState } from 'react'
import { getDoc, getList, insertDoc, updateDoc } from '../api/client'
import type { Page, ShiftType } from '../types'
import { FormPageHeader, Field, EditField, CheckField, CheckDisplay, Loading, btnPrimary, colors, lbl, inp } from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { ConnectionsPanel } from '../components/ConnectionsPanel'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

const CHECK_IN_OUT_OPTIONS = [
  'Alternating entries as IN and OUT during the same shift',
  'Strictly based on Log Type in Employee Checkin',
]
const WORKING_HOURS_BASIS_OPTIONS = ['First Check-in and Last Check-out', 'Every Valid Check-in and Check-out']
const ROSTER_COLORS = ['', 'Blue', 'Cyan', 'Fuchsia', 'Green', 'Lime', 'Orange', 'Pink', 'Red', 'Violet', 'Yellow']

const emptyForm = {
  name: '',
  start_time: '',
  end_time: '',
  holiday_list: '',
  determine_check_in_and_check_out: CHECK_IN_OUT_OPTIONS[0],
  working_hours_calculation_based_on: WORKING_HOURS_BASIS_OPTIONS[0],
  working_hours_threshold_for_half_day: '',
  working_hours_threshold_for_absent: '',
  begin_check_in_before_shift_start_time: '60',
  allow_check_out_after_shift_end_time: '60',
  enable_auto_attendance: false,
  process_attendance_after: '',
  mark_auto_attendance_on_holidays: false,
  enable_late_entry_marking: false,
  late_entry_grace_period: '0',
  enable_early_exit_marking: false,
  early_exit_grace_period: '0',
  auto_update_last_sync: false,
  color: '',
}

export function ShiftTypeFormPage({
  name,
  onBack,
  isHRAdmin,
  onNavigate,
  onResetSelection,
}: {
  name?: string
  onBack: () => void
  isHRAdmin: boolean
  /** Optional: lets the Connections panel jump to related list/create pages. */
  onNavigate?: (p: Page) => void
  onResetSelection?: (doctype: string) => void
}) {
  const t = useT()
  const isNew = !name
  const [loading, setLoading] = useState(!isNew)
  const [doc, setDoc] = useState<ShiftType | null>(null)
  const [editing, setEditing] = useState(isNew)
  const [saving, setSaving] = useState(false)
  const [holidayLists, setHolidayLists] = useState<string[]>([])
  const [form, setForm] = useState(emptyForm)

  useEffect(() => {
    getList<{ name: string }>('Holiday List', { fields: ['name'] })
      .then((r) => setHolidayLists(r.map((h) => h.name)))
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load holiday lists'))
  }, [])

  useEffect(() => {
    if (isNew) return
    setLoading(true)
    getDoc<ShiftType>('Shift Type', name!)
      .then((d) => {
        setDoc(d)
        setForm({
          name: d.name,
          start_time: (d.start_time || '').slice(0, 5),
          end_time: (d.end_time || '').slice(0, 5),
          holiday_list: d.holiday_list || '',
          determine_check_in_and_check_out: d.determine_check_in_and_check_out || CHECK_IN_OUT_OPTIONS[0],
          working_hours_calculation_based_on: d.working_hours_calculation_based_on || WORKING_HOURS_BASIS_OPTIONS[0],
          working_hours_threshold_for_half_day: String(d.working_hours_threshold_for_half_day ?? ''),
          working_hours_threshold_for_absent: String(d.working_hours_threshold_for_absent ?? ''),
          begin_check_in_before_shift_start_time: String(d.begin_check_in_before_shift_start_time ?? '60'),
          allow_check_out_after_shift_end_time: String(d.allow_check_out_after_shift_end_time ?? '60'),
          enable_auto_attendance: !!d.enable_auto_attendance,
          process_attendance_after: d.process_attendance_after || '',
          mark_auto_attendance_on_holidays: !!d.mark_auto_attendance_on_holidays,
          enable_late_entry_marking: !!d.enable_late_entry_marking,
          late_entry_grace_period: String(d.late_entry_grace_period ?? '0'),
          enable_early_exit_marking: !!d.enable_early_exit_marking,
          early_exit_grace_period: String(d.early_exit_grace_period ?? '0'),
          auto_update_last_sync: !!d.auto_update_last_sync,
          color: d.color || '',
        })
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load shift type'))
      .finally(() => setLoading(false))
  }, [name])

  async function save() {
    setSaving(true)
    try {
      const payload = {
        start_time: form.start_time,
        end_time: form.end_time,
        holiday_list: form.holiday_list || undefined,
        determine_check_in_and_check_out: form.determine_check_in_and_check_out,
        working_hours_calculation_based_on: form.working_hours_calculation_based_on,
        working_hours_threshold_for_half_day: Number(form.working_hours_threshold_for_half_day || 0),
        working_hours_threshold_for_absent: Number(form.working_hours_threshold_for_absent || 0),

        begin_check_in_before_shift_start_time: Number(
          form.begin_check_in_before_shift_start_time || 0
        ),

        allow_check_out_after_shift_end_time: Number(
          form.allow_check_out_after_shift_end_time || 0
        ),

        late_entry_grace_period: Number(
          form.late_entry_grace_period || 0
        ),

        early_exit_grace_period: Number(
          form.early_exit_grace_period || 0
        ),
        enable_auto_attendance: form.enable_auto_attendance ? 1 : 0,
        process_attendance_after: form.process_attendance_after || undefined,
        mark_auto_attendance_on_holidays: form.mark_auto_attendance_on_holidays ? 1 : 0,
        enable_late_entry_marking: form.enable_late_entry_marking ? 1 : 0,
        enable_early_exit_marking: form.enable_early_exit_marking ? 1 : 0,
        auto_update_last_sync: form.auto_update_last_sync ? 1 : 0,
        color: form.color || undefined,
      }
      if (isNew) {
        await insertDoc('Shift Type', { name: form.name, ...payload })
        onBack()
      } else {
        await updateDoc('Shift Type', name!, payload)
        const refreshed = await getDoc<ShiftType>('Shift Type', name!)
        setDoc(refreshed)
        setEditing(false)
      }
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to save shift type')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loading />

  const viewMode = !isNew && !editing

  const header = (
    <FormPageHeader
      backLabel="← Back to Shift Types"
      onBack={onBack}
      canEdit={isHRAdmin && !isNew}
      editing={editing && !isNew}
      onEdit={() => setEditing(true)}
      onCancelEdit={() => {
        setEditing(false)
        if (doc)
          setForm((f) => ({
            ...f,
            start_time: (doc.start_time || '').slice(0, 5),
            end_time: (doc.end_time || '').slice(0, 5),
          }))
      }}
      onSave={save}
      saving={saving}
    />
  )

  const main = (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
      {isNew ? (
        <div>
          <label style={{ ...lbl, color: colors.text, marginBottom: 6 }}>Name (e.g. "Morning")</label>
          <div style={{ background: colors.fieldBg, border: `1px solid ${colors.border}`, borderRadius: 8 }}>
            <input
              style={{ ...inp, border: 'none', background: 'transparent', padding: '8px 10px' }}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
        </div>
      ) : (
        <Field label="Name" value={doc?.name} />
      )}

      {viewMode ? (
        <>
          <Field label={t.fields.startTime} value={form.start_time} />
          <Field label={t.fields.endTime} value={form.end_time} />
        </>
      ) : (
        <>
          <EditField label={t.fields.startTime} type="time" value={form.start_time} onChange={(v) => setForm((f) => ({ ...f, start_time: v }))} />
          <EditField label={t.fields.endTime} type="time" value={form.end_time} onChange={(v) => setForm((f) => ({ ...f, end_time: v }))} />
        </>
      )}

      {viewMode ? (
        <Field label="Roster Color" value={form.color} />
      ) : (
        <EditField
          label="Roster Color"
          value={form.color}
          options={ROSTER_COLORS}
          onChange={(v) => setForm((f) => ({ ...f, color: v }))}
        />
      )}

      {/* Written by the attendance engine as it advances through the shift's checkins —
          read-only, and the single best indicator of whether auto attendance is running. */}
      {!isNew && <Field label="Last Sync of Checkin" value={doc?.last_sync_of_checkin} />}

      {viewMode ? (
        <Field label="Holiday List" value={form.holiday_list || ''} />
      ) : (
        <EditField label="Holiday List" value={form.holiday_list} options={holidayLists} onChange={(v) => setForm((f) => ({ ...f, holiday_list: v }))} />
      )}

      {viewMode ? (
        <Field label="Process Attendance After" value={form.process_attendance_after} />
      ) : (
        <EditField
          label="Process Attendance After"
          type="date"
          value={form.process_attendance_after}
          onChange={(v) => setForm((f) => ({ ...f, process_attendance_after: v }))}
        />
      )}

      {viewMode ? (
        <CheckDisplay label="Enable Auto Attendance" value={form.enable_auto_attendance} />
      ) : (
        <CheckField
          label="Enable Auto Attendance"
          value={form.enable_auto_attendance}
          onChange={(v) => setForm((f) => ({ ...f, enable_auto_attendance: !!v }))}
        />
      )}

      {viewMode ? (
        <Field label="Determine Check-in and Check-out" value={form.determine_check_in_and_check_out} />
      ) : (
        <EditField
          label="Determine Check-in and Check-out"
          value={form.determine_check_in_and_check_out}
          options={CHECK_IN_OUT_OPTIONS}
          onChange={(v) => setForm((f) => ({ ...f, determine_check_in_and_check_out: v }))}
        />
      )}
      {viewMode ? (
        <Field label="Working Hours Calculation Based On" value={form.working_hours_calculation_based_on} />
      ) : (
        <EditField
          label="Working Hours Calculation Based On"
          value={form.working_hours_calculation_based_on}
          options={WORKING_HOURS_BASIS_OPTIONS}
          onChange={(v) => setForm((f) => ({ ...f, working_hours_calculation_based_on: v }))}
        />
      )}

      {viewMode ? (
        <>
          <Field label="Working Hours Threshold for Half Day" value={form.working_hours_threshold_for_half_day} />
          <Field label="Working Hours Threshold for Absent" value={form.working_hours_threshold_for_absent} />
        </>
      ) : (
        <>
          <EditField
            label="Working Hours Threshold for Half Day"
            type="number"
            value={form.working_hours_threshold_for_half_day}
            onChange={(v) => setForm((f) => ({ ...f, working_hours_threshold_for_half_day: v }))}
          />
          <EditField
            label="Working Hours Threshold for Absent"
            type="number"
            value={form.working_hours_threshold_for_absent}
            onChange={(v) => setForm((f) => ({ ...f, working_hours_threshold_for_absent: v }))}
          />
        </>
      )}

      {viewMode ? (
        <>
          <Field label="Begin Check-in Before Shift Start (min)" value={form.begin_check_in_before_shift_start_time} />
          <Field label="Allow Check-out After Shift End (min)" value={form.allow_check_out_after_shift_end_time} />
        </>
      ) : (
        <>
          <EditField
            label="Begin Check-in Before Shift Start (min)"
            type="number"
            value={form.begin_check_in_before_shift_start_time}
            onChange={(v) => setForm((f) => ({ ...f, begin_check_in_before_shift_start_time: v }))}
          />
          <EditField
            label="Allow Check-out After Shift End (min)"
            type="number"
            value={form.allow_check_out_after_shift_end_time}
            onChange={(v) => setForm((f) => ({ ...f, allow_check_out_after_shift_end_time: v }))}
          />
        </>
      )}

      {viewMode ? (
        <CheckDisplay label="Enable Late Entry Marking" value={form.enable_late_entry_marking} />
      ) : (
        <CheckField
          label="Enable Late Entry Marking"
          value={form.enable_late_entry_marking}
          onChange={(v) => setForm((f) => ({ ...f, enable_late_entry_marking: !!v }))}
        />
      )}
      {viewMode ? (
        <Field label="Late Entry Grace Period (min)" value={form.late_entry_grace_period} />
      ) : (
        <EditField
          label="Late Entry Grace Period (min)"
          type="number"
          value={form.late_entry_grace_period}
          onChange={(v) => setForm((f) => ({ ...f, late_entry_grace_period: v }))}
        />
      )}

      {viewMode ? (
        <CheckDisplay label="Enable Early Exit Marking" value={form.enable_early_exit_marking} />
      ) : (
        <CheckField
          label="Enable Early Exit Marking"
          value={form.enable_early_exit_marking}
          onChange={(v) => setForm((f) => ({ ...f, enable_early_exit_marking: !!v }))}
        />
      )}
      {viewMode ? (
        <Field label="Early Exit Grace Period (min)" value={form.early_exit_grace_period} />
      ) : (
        <EditField
          label="Early Exit Grace Period (min)"
          type="number"
          value={form.early_exit_grace_period}
          onChange={(v) => setForm((f) => ({ ...f, early_exit_grace_period: v }))}
        />
      )}

      {viewMode ? (
        <CheckDisplay label="Mark Auto Attendance on Holidays" value={form.mark_auto_attendance_on_holidays} />
      ) : (
        <CheckField
          label="Mark Auto Attendance on Holidays"
          value={form.mark_auto_attendance_on_holidays}
          onChange={(v) => setForm((f) => ({ ...f, mark_auto_attendance_on_holidays: !!v }))}
        />
      )}
      {viewMode ? (
        <CheckDisplay label="Automatically Update Last Sync of Checkin" value={form.auto_update_last_sync} />
      ) : (
        <CheckField
          label="Automatically Update Last Sync of Checkin"
          value={form.auto_update_last_sync}
          onChange={(v) => setForm((f) => ({ ...f, auto_update_last_sync: !!v }))}
        />
      )}

      {isNew && (
        <div style={{ gridColumn: '1 / -1' }}>
          <button style={{ ...btnPrimary }} disabled={saving} onClick={save}>
            {saving ? 'Creating…' : 'Create Shift Type'}
          </button>
        </div>
      )}
    </div>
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
      doctype="Shift Type"
      docname={doc?.name}
      sidebar={
        doc && (
          <ConnectionsPanel
            doctype="Shift Type"
            name={doc.name}
            onNavigate={onNavigate}
            isHRAdmin={isHRAdmin}
            onResetSelection={onResetSelection}
          />
        )
      }
    />
  )
}
