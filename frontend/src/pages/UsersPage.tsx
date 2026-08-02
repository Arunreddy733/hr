import { useEffect, useMemo, useState } from 'react'
import { getList, updateDoc } from '../api/client'
import type { Page } from '../types'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { useT } from '../i18n'
import { Pagination, PAGE_SIZE } from '../components/Pagination'
import {
  Loading,
  EmptyState,
  tableWrap,
  table,
  th,
  td,
  colors,
  inp,
  btnPrimary,
  btnSecondary,
  RowActions,
  HR_ROLE_OPTIONS,
} from '../components/common'
import { showError } from '../components/Toast'

interface UserRow {
  name: string
  full_name: string
  enabled: number
  mobile_no?: string | null
}

export function UsersPage({ onNavigate, onSelect }: { onNavigate: (p: Page) => void; onSelect: (name: string) => void }) {
  const t = useT()
  const [rows, setRows] = useState<UserRow[]>([])
  const [roleMap, setRoleMap] = useState<Record<string, string[]>>({})
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pwdUser, setPwdUser] = useState<string | null>(null)
  const [newPwd, setNewPwd] = useState('')
  const [pwdSaving, setPwdSaving] = useState(false)

  function load() {
    setLoading(true)
    return getList<UserRow>('User', {
      fields: ['name', 'full_name', 'enabled', 'mobile_no'],
      filters: { user_type: 'System User' },
      order_by: 'full_name asc',
    })
      .then(async (users) => {
        setRows(users)
        const names = users.map((u) => u.name)
        if (names.length) {
          const roles = await getList<{ parent: string; role: string }>('Has Role', {
            fields: ['parent', 'role'],
            filters: { parent: ['in', names] },
            limit_page_length: 0,
            parent: 'User',
          })
          const map: Record<string, string[]> = {}
          roles.forEach((r) => {
            map[r.parent] = map[r.parent] || []
            map[r.parent].push(r.role)
          })
          setRoleMap(map)
        }
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    return rows.filter((u) => {
      if (status === 'active' && !u.enabled) return false
      if (status === 'inactive' && u.enabled) return false
      if (search) {
        const q = search.toLowerCase()
        if (!u.full_name?.toLowerCase().includes(q) && !u.name.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [rows, search, status])

  useEffect(() => setPage(1), [search, status])
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function openView(name: string) {
    onSelect(name)
    onNavigate('users-form')
  }

  async function toggleEnabled(u: UserRow) {
    try {
      await updateDoc('User', u.name, { enabled: u.enabled ? 0 : 1 })
      await load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to update user')
    }
  }

  async function savePassword() {
    if (!pwdUser || !newPwd.trim()) return
    setPwdSaving(true)
    try {
      await updateDoc('User', pwdUser, { new_password: newPwd.trim() })
      setPwdUser(null)
      setNewPwd('')
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to set password')
    } finally {
      setPwdSaving(false)
    }
  }

  if (loading) return <Loading />

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
        <button
          style={{ ...btnPrimary }}
          onClick={() => {
            onSelect('')
            onNavigate('users-form')
          }}
        >
          + New User
        </button>
      </div>
      <FilterSection>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px 14px' }}>
          <div>
            <label style={{ ...fLbl }}>{t.common.search}</label>
            <input style={{ ...fInp }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.filter.searchUsers} />
          </div>
          <div>
            <label style={{ ...fLbl }}>{t.common.status}</label>
            <select style={{ ...fInp }} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">{t.filter.allStatuses}</option>
              <option value="active">active</option>
              <option value="inactive">inactive</option>
            </select>
          </div>
        </div>
      </FilterSection>
      <div style={{ ...tableWrap }}>
        <table style={{ ...table }}>
          <thead>
            <tr>
              <th style={{ ...th }}>Name</th>
              <th style={{ ...th }}>Email</th>
              <th style={{ ...th }}>Roles</th>
              <th style={{ ...th }}>Status</th>
              <th style={{ ...th }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((u) => (
              <tr key={u.name} style={{ cursor: 'pointer' }} onClick={() => openView(u.name)}>
                <td style={{ ...td }}>{u.full_name}</td>
                <td style={{ ...td }}>{u.name}</td>
                <td style={{ ...td, maxWidth: 260 }}>
                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                    {(roleMap[u.name] || [])
                      .filter((r) => HR_ROLE_OPTIONS.includes(r))
                      .map((r) => (
                        <span
                          key={r}
                          style={{
                            fontSize: 11,
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: colors.accentSoft,
                            color: colors.accent,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {r}
                        </span>
                      ))}
                    {(roleMap[u.name] || []).filter((r) => HR_ROLE_OPTIONS.includes(r)).length === 0 && (
                      <span style={{ fontSize: 12, color: colors.textMuted }}>—</span>
                    )}
                  </div>
                </td>
                <td style={{ ...td, whiteSpace: 'nowrap' }}>
                  <span style={{ color: u.enabled ? colors.success : colors.danger, fontWeight: 600 }}>
                    {u.enabled ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td style={{ ...td, whiteSpace: 'nowrap' }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
                    <RowActions onView={() => openView(u.name)} onEdit={() => openView(u.name)} />
                    <button
                      style={{ ...btnSecondary, padding: '5px 10px' }}
                      onClick={() => {
                        setPwdUser(u.name)
                        setNewPwd('')
                      }}
                    >
                      Set Password
                    </button>
                    <button style={{ ...btnSecondary, padding: '5px 10px' }} onClick={() => toggleEnabled(u)}>
                      {u.enabled ? 'Disable' : 'Enable'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {pageRows.length === 0 && <EmptyState text="No users match your filters." />}
        <Pagination page={page} setPage={setPage} total={filtered.length} />
      </div>

      {pwdUser && (
        <div style={overlayStyle} onClick={() => setPwdUser(null)}>
          <div style={dialogStyle} onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>Set Password</div>
            <div style={{ fontSize: 13, color: colors.textMuted, marginBottom: 16 }}>
              User: <strong>{pwdUser}</strong>
            </div>
            <input
              style={{ ...inp, marginBottom: 16 }}
              type="password"
              placeholder="New password"
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
              autoFocus
            />
            <div style={{ display: 'flex', gap: 10 }}>
              <button style={{ ...btnPrimary }} disabled={pwdSaving || !newPwd.trim()} onClick={savePassword}>
                {pwdSaving ? 'Saving…' : 'Save'}
              </button>
              <button style={{ ...btnSecondary }} onClick={() => setPwdUser(null)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const overlayStyle: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(15,23,42,0.45)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1000,
}

const dialogStyle: React.CSSProperties = {
  background: colors.surface,
  color: colors.text,
  borderRadius: 12,
  width: 460,
  maxWidth: '92vw',
  padding: 24,
  boxShadow: '0 12px 40px rgba(0,0,0,0.25)',
}
