import { useEffect, useState } from 'react'
import { getDoc, insertDoc, updateDoc } from '../api/client'
import { holidayListAutofill, holidayListCountries, type HolidayRow } from '../api/hr'
import {
  FormPageHeader,
  FormSection,
  Field,
  EditField,
  Loading,
  btnPrimary,
  btnSecondary,
  colors,
  inp,
  table,
  tableWrap,
  th,
  td,
  EmptyState,
} from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { useT } from '../i18n'
import { todayStr } from '../utils/date'
import { showError } from '../components/Toast'

const WEEKLY_OFF = ['', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export function HolidayListFormPage({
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
  const [busy, setBusy] = useState('')
  const [countries, setCountries] = useState<{ value: string; label: string }[]>([])
  const [subdivisions, setSubdivisions] = useState<Record<string, string[]>>({})

  const [form, setForm] = useState({
    holiday_list_name: '',
    from_date: `${new Date().getFullYear()}-01-01`,
    to_date: `${new Date().getFullYear()}-12-31`,
    weekly_off: '',
    color: '',
    country: '',
    subdivision: '',
  })
  const [holidays, setHolidays] = useState<HolidayRow[]>([])

  useEffect(() => {
    holidayListCountries()
      .then((r) => {
        setCountries(r.countries || [])
        setSubdivisions(r.subdivisions_by_country || {})
      })
      .catch(() => {})
  }, [])

  function seed(d: Record<string, any>) {
    setForm({
      holiday_list_name: d.holiday_list_name || d.name || '',
      from_date: d.from_date || todayStr(),
      to_date: d.to_date || todayStr(),
      weekly_off: d.weekly_off || '',
      color: d.color || '',
      country: d.country || '',
      subdivision: d.subdivision || '',
    })
    setHolidays(
      (d.holidays || []).map((h: any) => ({
        holiday_date: h.holiday_date,
        description: h.description || '',
        weekly_off: Number(h.weekly_off || 0),
      }))
    )
  }

  useEffect(() => {
    if (isNew) return
    setLoading(true)
    // Must be getDoc, not a list row — Frappe's list API can't return child tables, so the
    // `holidays` rows only ever arrive on the full document.
    getDoc<Record<string, any>>('Holiday List', name!)
      .then((d) => {
        setDoc(d)
        seed(d)
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load holiday list'))
      .finally(() => setLoading(false))
  }, [name])

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }))

  async function autofill(action: 'weekly_off' | 'local' | 'clear') {
    setBusy(action)
    try {
      setHolidays(
        await holidayListAutofill({
          action,
          from_date: form.from_date,
          to_date: form.to_date,
          weekly_off: form.weekly_off || undefined,
          country: form.country || undefined,
          subdivision: form.subdivision || undefined,
          holidays,
        })
      )
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to add holidays')
    } finally {
      setBusy('')
    }
  }

  function addRow() {
    setHolidays((h) => [...h, { holiday_date: form.from_date, description: '', weekly_off: 0 }])
  }
  function updateRow(i: number, patch: Partial<HolidayRow>) {
    setHolidays((h) => h.map((r, idx) => (idx === i ? { ...r, ...patch } : r)))
  }
  function removeRow(i: number) {
    setHolidays((h) => h.filter((_, idx) => idx !== i))
  }

  async function save() {
    if (!form.holiday_list_name.trim()) {
      showError('Holiday List Name is required')
      return
    }
    setSaving(true)
    try {
      const payload: Record<string, any> = {
        holiday_list_name: form.holiday_list_name,
        from_date: form.from_date,
        to_date: form.to_date,
        weekly_off: form.weekly_off || undefined,
        color: form.color || undefined,
        country: form.country || undefined,
        subdivision: form.subdivision || undefined,
        holidays: holidays.map((h) => ({
          doctype: 'Holiday',
          holiday_date: h.holiday_date,
          description: h.description || h.holiday_date,
          weekly_off: h.weekly_off,
        })),
      }
      if (isNew) {
        await insertDoc('Holiday List', payload)
        onBack()
      } else {
        await updateDoc('Holiday List', name!, payload)
        const refreshed = await getDoc<Record<string, any>>('Holiday List', name!)
        setDoc(refreshed)
        seed(refreshed)
        setEditing(false)
      }
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to save holiday list')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loading />
  const view = !isNew && !editing
  const subOptions = ['', ...(subdivisions[form.country] || [])]

  const header = (
    <FormPageHeader
      backLabel={`← Back to ${t.nav.holidayLists}`}
      onBack={onBack}
      canEdit={!isNew && isHRAdmin}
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
            borderLeft: `3px solid ${form.color || colors.teal}`,
            borderRadius: 10,
            padding: '13px 17px',
          }}
        >
          <div style={{ fontSize: 18, fontWeight: 700, color: colors.text }}>{doc.name}</div>
          <div style={{ fontSize: 12.5, color: colors.textMuted }}>
            {form.from_date} → {form.to_date} · {holidays.length} {t.fields.holidays.toLowerCase()}
          </div>
        </div>
      )}

      <div>
        <FormSection title="Holiday List">
          {view || !isNew ? (
            <Field label={t.fields.holidayListName} value={form.holiday_list_name} />
          ) : (
            <EditField label={t.fields.holidayListName} value={form.holiday_list_name} reqd onChange={set('holiday_list_name')} />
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
          {/* total_holidays is read-only — the controller recomputes it from the child table on save. */}
          <Field label={t.fields.totalHolidays} value={holidays.length} />
          {view ? (
            <Field label={t.fields.color} value={form.color} />
          ) : (
            <EditField label={t.fields.color} type="color" value={form.color || '#4f46e5'} onChange={set('color')} />
          )}
        </FormSection>

        <FormSection title="Add Weekly Holidays" collapsed={view}>
          {view ? (
            <Field label={t.fields.weeklyOff} value={form.weekly_off} />
          ) : (
            <>
              <EditField label={t.fields.weeklyOff} value={form.weekly_off} options={WEEKLY_OFF} onChange={set('weekly_off')} />
              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button style={{ ...btnSecondary }} disabled={!form.weekly_off || !!busy} onClick={() => autofill('weekly_off')}>
                  {busy === 'weekly_off' ? '…' : 'Add to Holidays'}
                </button>
              </div>
            </>
          )}
        </FormSection>

        {!view && countries.length > 0 && (
          <FormSection title="Add Local Holidays" collapsed>
            <EditField
              label={t.fields.country}
              value={form.country}
              options={['', ...countries.map((c) => ({ value: c.value, label: c.label }))]}
              onChange={(v) => setForm((f) => ({ ...f, country: v, subdivision: '' }))}
            />
            <EditField
              label={t.fields.subdivision}
              value={form.subdivision}
              options={subOptions}
              disabled={!form.country}
              onChange={set('subdivision')}
            />
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button style={{ ...btnSecondary }} disabled={!form.country || !!busy} onClick={() => autofill('local')}>
                {busy === 'local' ? '…' : 'Add to Holidays'}
              </button>
            </div>
          </FormSection>
        )}
      </div>

      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, gap: 10, flexWrap: 'wrap' }}>
          <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.4, color: colors.textMuted }}>
            {t.fields.holidays} ({holidays.length})
          </div>
          {!view && (
            <div style={{ display: 'flex', gap: 8 }}>
              <button style={{ ...btnSecondary }} onClick={addRow}>
                + {t.common.add}
              </button>
              <button style={{ ...btnSecondary }} disabled={!holidays.length || !!busy} onClick={() => autofill('clear')}>
                Clear Table
              </button>
            </div>
          )}
        </div>

        <div style={{ ...tableWrap }}>
          <table style={{ ...table }}>
            <thead>
              <tr>
                <th style={{ ...th, width: 150 }}>{t.fields.date}</th>
                <th style={{ ...th }}>{t.fields.description}</th>
                <th style={{ ...th, width: 90 }}>{t.fields.weeklyOff}</th>
                {!view && <th style={{ ...th, width: 70 }}>{t.common.actions}</th>}
              </tr>
            </thead>
            <tbody>
              {holidays.map((h, i) => (
                <tr key={i}>
                  <td style={{ ...td }}>
                    {view ? (
                      h.holiday_date
                    ) : (
                      <input
                        style={{ ...inp, padding: '5px 8px' }}
                        type="date"
                        value={h.holiday_date}
                        onChange={(e) => updateRow(i, { holiday_date: e.target.value })}
                      />
                    )}
                  </td>
                  <td style={{ ...td }}>
                    {view ? (
                      h.description
                    ) : (
                      <input
                        style={{ ...inp, padding: '5px 8px' }}
                        value={h.description}
                        onChange={(e) => updateRow(i, { description: e.target.value })}
                      />
                    )}
                  </td>
                  <td style={{ ...td }}>
                    {view ? (
                      h.weekly_off ? '✓' : ''
                    ) : (
                      <input
                        type="checkbox"
                        checked={!!h.weekly_off}
                        onChange={(e) => updateRow(i, { weekly_off: e.target.checked ? 1 : 0 })}
                        style={{ width: 15, height: 15, accentColor: colors.accent }}
                      />
                    )}
                  </td>
                  {!view && (
                    <td style={{ ...td }}>
                      <button
                        onClick={() => removeRow(i)}
                        style={{ ...btnSecondary, padding: '3px 9px', fontSize: 12, color: colors.danger }}
                      >
                        ✕
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {holidays.length === 0 && <EmptyState text="No holidays yet — pick a weekly off day and press Add to Holidays." />}
        </div>
      </div>

      {isNew && (
        <button style={{ ...btnPrimary }} disabled={saving} onClick={save}>
          {saving ? t.common.creating : `${t.common.create} ${t.fields.holidayList}`}
        </button>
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

  return <DetailPageLayout header={header} main={main} doctype="Holiday List" docname={doc?.name} />
}
