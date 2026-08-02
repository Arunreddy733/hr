import { useEffect, useState } from 'react'
import { getList, insertDoc } from '../api/client'
import type { CurrentEmployee } from '../types'
import { FormPageHeader, EditField, btnPrimary } from '../components/common'
import { showError } from '../components/Toast'
import { useT } from '../i18n'
import { takeFormPrefill } from '../utils/prefill'

export function AppraisalCreatePage({
  employee,
  isHRAdmin,
  onBack,
}: {
  employee: CurrentEmployee | null
  isHRAdmin: boolean
  onBack: () => void
}) {
  const t = useT()
  const [cycles, setCycles] = useState<string[]>([])
  const [employees, setEmployees] = useState<{ name: string; employee_name: string; company: string }[]>([])
  // Seeded once from the Connections-panel "+" handoff (read + cleared on mount).
  const [cycle, setCycle] = useState(() => takeFormPrefill().appraisal_cycle || '')
  const [forEmployee, setForEmployee] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getList<{ name: string }>('Appraisal Cycle', { fields: ['name'] })
      .then((r) => setCycles(r.map((c) => c.name)))
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load appraisal cycles'))
    if (isHRAdmin) {
      getList<{ name: string; employee_name: string; company: string }>('Employee', {
        fields: ['name', 'employee_name', 'company'],
        filters: { status: 'Active' },
      })
        .then(setEmployees)
        .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load employees'))
    }
  }, [isHRAdmin])

  async function create() {
    const targetName = isHRAdmin ? forEmployee : employee?.name
    const targetCompany = isHRAdmin ? employees.find((e) => e.name === forEmployee)?.company : employee?.company
    if (!targetName || !cycle) return
    setSaving(true)
    try {
      await insertDoc('Appraisal', {
        employee: targetName,
        company: targetCompany,
        appraisal_cycle: cycle,
      })
      onBack()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to create appraisal')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <FormPageHeader backLabel="← Back to Appraisals" onBack={onBack} />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
        {isHRAdmin && (
          <EditField
            label={t.fields.employee}
            value={forEmployee}
            onChange={setForEmployee}
            options={[{ value: '', label: 'Select Employee' }, ...employees.map((e) => ({ value: e.name, label: e.employee_name }))]}
          />
        )}
        <EditField label={t.fields.appraisalCycle} value={cycle} options={cycles} onChange={setCycle} />
      </div>

      <div style={{ marginTop: 20 }}>
        <button style={{ ...btnPrimary }} disabled={saving} onClick={create}>
          {saving ? 'Creating…' : 'Create'}
        </button>
      </div>
    </div>
  )
}
