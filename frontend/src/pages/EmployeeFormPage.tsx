import { useState } from 'react'
import { insertDoc } from '../api/client'
import { FormPageHeader, FormSection, EditField, LinkField, TextAreaField, btnPrimary } from '../components/common'
import { EMPLOYEE_SECTIONS, ALL_EMPLOYEE_FIELDS, type EmpFieldSpec } from './employeeFields'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

const emptyForm = () => {
  const f: Record<string, any> = {}
  for (const spec of ALL_EMPLOYEE_FIELDS) f[spec.fieldname] = ''
  f.status = 'Active'
  f.follow_via_email = 1
  return f
}

export function EmployeeFormPage({ onBack }: { onBack: () => void }) {
  const t = useT()
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState<Record<string, any>>(emptyForm)

  const set = (k: string) => (v: string) => setForm((f) => ({ ...f, [k]: v }))

  async function handleCreate() {
    setCreating(true)
    try {
      const payload: Record<string, any> = { naming_series: 'HR-EMP-' }
      for (const spec of ALL_EMPLOYEE_FIELDS) {
        const v = form[spec.fieldname]
        if (v !== '' && v !== undefined && v !== null) payload[spec.fieldname] = v
      }
      await insertDoc('Employee', payload)
      onBack()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to create employee')
    } finally {
      setCreating(false)
    }
  }

  function renderField(spec: EmpFieldSpec) {
    const value = form[spec.fieldname]
    if (spec.link) {
      return (
        <LinkField
          key={spec.fieldname}
          label={spec.label}
          value={value}
          doctype={spec.link}
          filters={spec.linkFilters}
          reqd={spec.reqd}
          onChange={set(spec.fieldname)}
        />
      )
    }
    if (spec.textarea) {
      return <TextAreaField key={spec.fieldname} label={spec.label} value={value} onChange={set(spec.fieldname)} />
    }
    return (
      <EditField
        key={spec.fieldname}
        label={spec.label}
        value={value}
        type={spec.type === 'date' ? 'date' : spec.type === 'number' ? 'number' : spec.type === 'email' ? 'email' : 'text'}
        options={spec.select}
        reqd={spec.reqd}
        onChange={set(spec.fieldname)}
      />
    )
  }

  return (
    <div>
      <FormPageHeader backLabel={`← Back to ${t.nav.directory}`} onBack={onBack} />

      {EMPLOYEE_SECTIONS.map((section) => (
        <FormSection key={section.title} title={section.title} collapsed={section.collapsed}>
          {section.fields.map(renderField)}
        </FormSection>
      ))}

      <button style={{ ...btnPrimary }} disabled={creating} onClick={handleCreate}>
        {creating ? t.common.creating : 'Create Employee'}
      </button>
    </div>
  )
}
