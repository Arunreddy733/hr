import { useEffect, useMemo, useState } from 'react'
import { getList, deleteDoc } from '../api/client'
import type { Employee, Page } from '../types'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { useT } from '../i18n'
import { Pagination, PAGE_SIZE } from '../components/Pagination'
import {
  Loading,
  EmptyState,
  StatusBadge,
  tableWrap,
  table,
  th,
  td,
  colors,
  RowActions,
  btnPrimary,
} from '../components/common'
import { showError } from '../components/Toast'

const FIELDS = [
  'name',
  'employee_name',
  'designation',
  'department',
  'company',
  'status',
  'image',
  'user_id',
]

export function EmployeesPage({
  onNavigate,
  onSelectEmployee,
  isHRAdmin,
}: {
  onNavigate: (p: Page) => void
  onSelectEmployee: (name: string) => void
  isHRAdmin: boolean
}) {
  const t = useT()
  const [rows, setRows] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)

  function load() {
    setLoading(true)
    return getList<Employee>('Employee', { fields: FIELDS, order_by: 'employee_name asc' })
      .then(setRows)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load employees'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  async function handleDelete(name: string) {
    try {
      await deleteDoc('Employee', name)
      await load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to delete employee')
    }
  }

  const departments = useMemo(
    () => Array.from(new Set(rows.map((r) => r.department).filter(Boolean))) as string[],
    [rows]
  )
  const statuses = useMemo(
    () => Array.from(new Set(rows.map((r) => r.status).filter(Boolean))) as string[],
    [rows]
  )

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (department && r.department !== department) return false
      if (status && r.status !== status) return false
      if (search) {
        const q = search.toLowerCase()
        if (
          !r.employee_name?.toLowerCase().includes(q) &&
          !r.designation?.toLowerCase().includes(q) &&
          !r.name?.toLowerCase().includes(q)
        )
          return false
      }
      return true
    })
  }, [rows, search, department, status])

  useEffect(() => setPage(1), [search, department, status])

  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  if (loading) return <Loading />

  return (
    <div>
      {isHRAdmin && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
          <button style={{ ...btnPrimary }} onClick={() => onNavigate('employee-form')}>
            + New Employee
          </button>
        </div>
      )}
      <FilterSection>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px 14px' }}>
          <div>
            <label style={{ ...fLbl }}>{t.common.search}</label>
            <input style={{ ...fInp }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.filter.searchEmployees} />
          </div>
          <div>
            <label style={{ ...fLbl }}>{t.filter.department}</label>
            <select style={{ ...fInp }} value={department} onChange={(e) => setDepartment(e.target.value)}>
              <option value="">{t.filter.allDepartments}</option>
              {departments.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ ...fLbl }}>{t.common.status}</label>
            <select style={{ ...fInp }} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">{t.filter.allStatuses}</option>
              {statuses.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
        </div>
      </FilterSection>
      <div style={{ ...tableWrap }}>
        <table style={{ ...table }}>
          <thead>
            <tr>
              <th style={{ ...th }}>Employee</th>
              <th style={{ ...th }}>Designation</th>
              <th style={{ ...th }}>Department</th>
              <th style={{ ...th }}>Status</th>
              <th style={{ ...th }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((r) => (
              <tr
                key={r.name}
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  onSelectEmployee(r.name)
                  onNavigate('employee-detail')
                }}
              >
                <td style={{ ...td }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Avatar name={r.employee_name} image={r.image} />
                    <div>
                      <div style={{ fontWeight: 600 }}>{r.employee_name}</div>
                      <div style={{ fontSize: 12, color: colors.textMuted }}>{r.name}</div>
                    </div>
                  </div>
                </td>
                <td style={{ ...td }}>{r.designation || ''}</td>
                <td style={{ ...td }}>{r.department || ''}</td>
                <td style={{ ...td }}>
                  <StatusBadge status={r.status} />
                </td>
                <td style={{ ...td }}>
                  <div onClick={(e) => e.stopPropagation()}>
                    <RowActions
                      onView={() => {
                        onSelectEmployee(r.name)
                        onNavigate('employee-detail')
                      }}
                      onEdit={
                        isHRAdmin
                          ? () => {
                              onSelectEmployee(r.name)
                              onNavigate('employee-detail')
                            }
                          : undefined
                      }
                      onDelete={isHRAdmin ? () => handleDelete(r.name) : undefined}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {pageRows.length === 0 && <EmptyState text="No employees match your filters." />}
        <Pagination page={page} setPage={setPage} total={filtered.length} />
      </div>
    </div>
  )
}

export function Avatar({ name, image, size = 30 }: { name?: string; image?: string | null; size?: number }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: colors.accentSoft,
        color: colors.accent,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 700,
        fontSize: size * 0.4,
        overflow: 'hidden',
        flexShrink: 0,
      }}
    >
      {image ? (
        <img src={image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : (
        (name || '?').slice(0, 1).toUpperCase()
      )}
    </div>
  )
}
