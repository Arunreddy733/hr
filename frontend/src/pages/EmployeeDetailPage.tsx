import { useEffect, useState } from 'react'
import { getDoc, updateDoc } from '../api/client'
import { getEmployeeConnections, type EmployeeConnection } from '../api/hr'
import type { Page } from '../types'
import { card, colors, Loading, StatusBadge, Field, EditField, LinkField, TextAreaField, FormPageHeader, FormSection } from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { Avatar } from './EmployeesPage'
import { EMPLOYEE_SECTIONS, ALL_EMPLOYEE_FIELDS, type EmpFieldSpec } from './employeeFields'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

export function EmployeeDetailPage({
  name,
  onBack,
  isHRAdmin,
  onNavigate,
}: {
  name: string
  onBack: () => void
  isHRAdmin: boolean
  /** Optional: lets the Connections panel jump straight to a related list page. */
  onNavigate?: (p: Page) => void
}) {
  const t = useT()
  const [emp, setEmp] = useState<Record<string, any> | null>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<Record<string, any>>({})
  const [connections, setConnections] = useState<EmployeeConnection[]>([])

  function seed(e: Record<string, any>) {
    const f: Record<string, any> = {}
    for (const spec of ALL_EMPLOYEE_FIELDS) f[spec.fieldname] = e[spec.fieldname] ?? ''
    setForm(f)
  }

  function load() {
    setLoading(true)
    return getDoc<Record<string, any>>('Employee', name)
      .then((e) => {
        setEmp(e)
        seed(e)
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load employee'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [name])

  useEffect(() => {
    getEmployeeConnections(name).then(setConnections).catch(() => setConnections([]))
  }, [name])

  const set = (k: string) => (v: string) => setForm((f) => ({ ...f, [k]: v }))

  async function save() {
    setSaving(true)
    try {
      const payload: Record<string, any> = {}
      for (const spec of ALL_EMPLOYEE_FIELDS) payload[spec.fieldname] = form[spec.fieldname] || undefined
      await updateDoc('Employee', name, payload)
      setEditing(false)
      await load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to update employee')
    } finally {
      setSaving(false)
    }
  }

  function renderField(spec: EmpFieldSpec) {
    if (!editing) {
      return <Field key={spec.fieldname} label={spec.label} value={emp?.[spec.fieldname]} />
    }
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

  if (loading) return <Loading />
  if (!emp) return null

  return (
    <DetailPageLayout
      header={
        <FormPageHeader
          backLabel={`← Back to ${t.nav.directory}`}
          onBack={onBack}
          canEdit={isHRAdmin}
          editing={editing}
          onEdit={() => setEditing(true)}
          onCancelEdit={() => {
            setEditing(false)
            seed(emp)
          }}
          onSave={save}
          saving={saving}
        />
      }
      doctype="Employee"
      docname={emp.name}
      docCreation={emp.creation}
      docOwner={emp.owner}
      main={
        <>
          <div style={{ ...card, display: 'flex', gap: 14, alignItems: 'center', padding: '12px 16px' }}>
            <Avatar name={emp.employee_name} image={emp.image} size={44} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ fontSize: 17, fontWeight: 700 }}>{emp.employee_name}</div>
              <div style={{ color: colors.textMuted, fontSize: 13.5 }}>
                {[emp.designation, emp.department].filter(Boolean).join(' · ')}
              </div>
              <StatusBadge status={emp.status} />
            </div>
          </div>

          <div>
            <Field label={t.fields.employeeId} value={emp.name} />
          </div>

          {EMPLOYEE_SECTIONS.map((section) => (
            <FormSection key={section.title} title={section.title} collapsed={section.collapsed && !editing}>
              {section.fields.map(renderField)}
            </FormSection>
          ))}

          {/* user_id has no dedicated section above — HR admins link a User to this
              Employee here, which is what makes the person able to log into the SPA. */}
          <FormSection title="Linked User">
            {editing ? (
              <LinkField
                label={t.fields.linkedUser}
                value={form.user_id}
                doctype="User"
                filters={{ user_type: 'System User', enabled: 1 }}
                onChange={set('user_id')}
              />
            ) : (
              <Field label={t.fields.linkedUser} value={emp.user_id} />
            )}
          </FormSection>
        </>
      }
      sidebar={
        <div style={{ ...card, padding: 16 }}>
          <div
            style={{
              fontSize: 12,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: 0.4,
              color: colors.textMuted,
              marginBottom: 10,
            }}
          >
            {t.common.connections}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {connections.map((c) => (
              <div
                key={c.doctype}
                onClick={() => onNavigate && c.count > 0 && onNavigate(navTargetFor(c.doctype))}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '7px 6px',
                  borderRadius: 7,
                  cursor: onNavigate && c.count > 0 ? 'pointer' : 'default',
                  fontSize: 13,
                }}
                onMouseEnter={(e) => {
                  if (onNavigate && c.count > 0) (e.currentTarget as HTMLElement).style.background = colors.accentSoft
                }}
                onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = 'transparent')}
              >
                <span style={{ color: colors.text }}>{c.doctype}</span>
                <span style={{ color: c.count ? colors.accent : colors.textMuted, fontWeight: 700 }}>{c.count}</span>
              </div>
            ))}
          </div>
        </div>
      }
    />
  )
}

function navTargetFor(doctype: string): Page {
  const map: Record<string, Page> = {
    Attendance: 'attendance',
    'Attendance Request': 'attendance-requests',
    'Leave Application': 'leaves',
    'Leave Allocation': 'leave-allocations',
    'Expense Claim': 'expenses',
    'Shift Assignment': 'shift-assignments',
    'Shift Request': 'shift-requests',
    Appraisal: 'appraisals',
  }
  return map[doctype] || 'dashboard'
}
