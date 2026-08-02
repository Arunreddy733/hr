import { useEffect, useState } from 'react'
import { getDoc, getList, insertDoc, updateDoc } from '../api/client'
import { card, colors, btnPrimary, btnSecondary, Loading, FormPageHeader, EditField, HR_ROLE_OPTIONS as ROLE_OPTIONS } from '../components/common'
import { showError } from '../components/Toast'

interface UserDoc {
  name: string
  email: string
  first_name: string
  middle_name?: string
  last_name?: string
  full_name: string
  mobile_no?: string
  enabled: number
  user_image?: string | null
}

export function UserProfileFormPage({ name, onBack }: { name?: string; onBack: () => void }) {
  const isNew = !name
  const [loading, setLoading] = useState(!isNew)
  const [doc, setDoc] = useState<UserDoc | null>(null)
  const [roles, setRoles] = useState<string[]>([])
  const [editing, setEditing] = useState(isNew)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ email: '', first_name: '', middle_name: '', last_name: '', mobile_no: '' })
  const [formRoles, setFormRoles] = useState<string[]>([])

  const [pwOpen, setPwOpen] = useState(false)
  const [pw, setPw] = useState({ new: '', confirm: '' })
  const [pwStatus, setPwStatus] = useState('')

  useEffect(() => {
    if (isNew) return
    setLoading(true)
    Promise.all([
      getDoc<UserDoc>('User', name!),
      getList<{ role: string }>('Has Role', { fields: ['role'], filters: { parent: name! }, parent: 'User' }),
    ])
      .then(([d, r]) => {
        setDoc(d)
        setForm({ email: d.email || d.name, first_name: d.first_name || '', middle_name: d.middle_name || '', last_name: d.last_name || '', mobile_no: d.mobile_no || '' })
        const roleNames = r.map((x) => x.role).filter((x) => ROLE_OPTIONS.includes(x))
        setRoles(roleNames)
        setFormRoles(roleNames)
      })
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load user profile'))
      .finally(() => setLoading(false))
  }, [name])

  async function save() {
    setSaving(true)
    try {
      if (isNew) {
        // Frappe silently drops the "roles" child table when it's part of the initial
        // insert payload for a brand-new User — insert first, then set roles via update.
        const created = await insertDoc<{ name: string }>('User', {
          email: form.email,
          first_name: form.first_name,
          middle_name: form.middle_name,
          last_name: form.last_name,
          mobile_no: form.mobile_no,
          send_welcome_email: 0,
        })
        if (formRoles.length) {
          await updateDoc('User', created.name, { roles: formRoles.map((r) => ({ role: r })) })
        }
        onBack()
      } else {
        await updateDoc('User', name!, {
          first_name: form.first_name,
          middle_name: form.middle_name,
          last_name: form.last_name,
          mobile_no: form.mobile_no,
          roles: formRoles.map((r) => ({ role: r })),
        })
        const [d, r] = await Promise.all([
          getDoc<UserDoc>('User', name!),
          getList<{ role: string }>('Has Role', { fields: ['role'], filters: { parent: name! }, parent: 'User' }),
        ])
        setDoc(d)
        const roleNames = r.map((x) => x.role).filter((x) => ROLE_OPTIONS.includes(x))
        setRoles(roleNames)
        setEditing(false)
      }
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to save user')
    } finally {
      setSaving(false)
    }
  }

  async function changePassword() {
    if (!pw.new) {
      setPwStatus('Enter a new password')
      return
    }
    if (pw.new !== pw.confirm) {
      setPwStatus('Passwords do not match')
      return
    }
    setPwStatus('saving')
    try {
      await updateDoc('User', name!, { new_password: pw.new })
      setPwStatus('done')
      setPw({ new: '', confirm: '' })
      setTimeout(() => {
        setPwStatus('')
        setPwOpen(false)
      }, 1500)
    } catch (e) {
      setPwStatus(e instanceof Error ? e.message : 'Failed to update password')
    }
  }

  function toggleRole(r: string) {
    setFormRoles((prev) => (prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r]))
  }

  if (loading) return <Loading />

  const viewMode = !isNew && !editing
  const fullName = [form.first_name, form.middle_name, form.last_name].filter(Boolean).join(' ')

  return (
    <div>
      <FormPageHeader
        backLabel="← Back to Users"
        onBack={onBack}
        canEdit={!isNew}
        editing={editing}
        onEdit={() => setEditing(true)}
        onCancelEdit={() => {
          setEditing(false)
          setFormRoles(roles)
          if (doc) setForm({ email: doc.email || doc.name, first_name: doc.first_name || '', middle_name: doc.middle_name || '', last_name: doc.last_name || '', mobile_no: doc.mobile_no || '' })
        }}
        onSave={save}
        saving={saving}
      />

      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 20 }}>
        {/* Left profile card */}
        <div style={{ borderRadius: 12, overflow: 'hidden', border: `1px solid ${colors.border}`, alignSelf: 'start' }}>
          <div
            style={{
              background: 'linear-gradient(135deg, #312e81 0%, #4f46e5 100%)',
              padding: '32px 20px 26px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.2)',
                border: '3px solid rgba(255,255,255,0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 26,
                fontWeight: 700,
                color: 'white',
                overflow: 'hidden',
              }}
            >
              {doc?.user_image ? (
                <img src={doc.user_image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                (fullName || form.email || '?').slice(0, 1).toUpperCase()
              )}
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, color: 'white', textAlign: 'center' }}>{fullName || form.email || 'New User'}</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)' }}>{form.email}</div>
          </div>

          {!isNew && (
            <div style={{ background: colors.surface }}>
              <ProfileRow label="Roles" value={roles.length ? roles.join(', ') : ''} />
              <ProfileRow label="Status" value={doc?.enabled ? 'Active' : 'Inactive'} valueColor={doc?.enabled ? colors.success : colors.danger} />
              <ProfileRow label="Phone" value={form.mobile_no || ''} />
            </div>
          )}
        </div>

        {/* Right panels */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ ...card }}>
            <div style={{ fontWeight: 700, marginBottom: 16 }}>Basic Information</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, alignItems: 'start' }}>
              <EditField
                label="Email"
                type="email"
                value={form.email}
                disabled={!isNew}
                reqd={isNew}
                onChange={(v) => setForm((f) => ({ ...f, email: v }))}
              />
              <EditField
                label="First Name"
                value={form.first_name}
                disabled={viewMode}
                reqd={isNew}
                onChange={(v) => setForm((f) => ({ ...f, first_name: v }))}
              />
              <EditField
                label="Middle Name"
                value={form.middle_name}
                disabled={viewMode}
                onChange={(v) => setForm((f) => ({ ...f, middle_name: v }))}
              />
              <EditField
                label="Last Name"
                value={form.last_name}
                disabled={viewMode}
                onChange={(v) => setForm((f) => ({ ...f, last_name: v }))}
              />
              <EditField
                label="Phone Number"
                value={form.mobile_no}
                disabled={viewMode}
                onChange={(v) => setForm((f) => ({ ...f, mobile_no: v }))}
              />
            </div>
          </div>

          <div style={{ ...card }}>
            <div style={{ fontWeight: 700, marginBottom: 16 }}>Roles</div>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              {ROLE_OPTIONS.map((r) => (
                <label key={r} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13.5 }}>
                  <input type="checkbox" checked={formRoles.includes(r)} disabled={viewMode} onChange={() => toggleRole(r)} />
                  {r}
                </label>
              ))}
            </div>
            {formRoles.includes('Employee') && (
              <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 12 }}>
                Note: Frappe only keeps the "Employee" role on users linked to an actual Employee
                record (via that Employee's "User" field) — it will be dropped automatically
                otherwise.
              </div>
            )}
            {isNew && formRoles.length === 0 && (
              <div style={{ fontSize: 12, color: colors.danger, marginTop: 12 }}>
                Pick at least one role — a user with no role becomes a "Website User" in Frappe
                (no desk access), and won't show up in this Users list at all, even though it was
                created successfully.
              </div>
            )}
          </div>

          {isNew && (
            <button
              style={{ ...btnPrimary }}
              disabled={saving}
              onClick={save}
            >
              {saving ? 'Creating…' : 'Create User'}
            </button>
          )}

          {!isNew && (
            <div style={{ ...card }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ fontWeight: 700 }}>Change Password</div>
                <button
                  style={{ border: 'none', background: 'transparent', color: colors.accent, fontWeight: 600, fontSize: 13, cursor: 'pointer' }}
                  onClick={() => {
                    setPwOpen((o) => !o)
                    setPwStatus('')
                  }}
                >
                  {pwOpen ? 'Cancel' : 'Change Password'}
                </button>
              </div>
              {pwOpen && (
                <div style={{ marginTop: 16, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                  <div style={{ flex: '1 1 180px' }}>
                    <EditField label="New Password" type="password" value={pw.new} onChange={(v) => setPw((p) => ({ ...p, new: v }))} />
                  </div>
                  <div style={{ flex: '1 1 180px' }}>
                    <EditField label="Confirm Password" type="password" value={pw.confirm} onChange={(v) => setPw((p) => ({ ...p, confirm: v }))} />
                  </div>
                  <button style={{ ...btnSecondary }} disabled={pwStatus === 'saving'} onClick={changePassword}>
                    {pwStatus === 'saving' ? 'Saving…' : 'Update'}
                  </button>
                  {pwStatus && pwStatus !== 'saving' && (
                    <div style={{ fontSize: 12.5, color: pwStatus === 'done' ? colors.success : colors.danger, width: '100%' }}>
                      {pwStatus === 'done' ? 'Password updated successfully' : pwStatus}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function ProfileRow({ label, value, valueColor }: { label: string; value: string; valueColor?: string }) {
  return (
    <div style={{ padding: '10px 16px', borderBottom: `1px solid ${colors.border}` }}>
      <div style={{ fontSize: 11, color: colors.textMuted, marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 13, fontWeight: 600, color: valueColor || colors.text }}>{value}</div>
    </div>
  )
}
