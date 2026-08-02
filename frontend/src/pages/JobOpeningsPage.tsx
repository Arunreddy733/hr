import { useEffect, useMemo, useState } from 'react'
import { getList, updateDoc, deleteDoc } from '../api/client'
import type { JobOpening, Page } from '../types'
import { colors, Loading, EmptyState, StatusBadge, tableWrap, table, th, td, btnPrimary, btnSecondary, RowActions } from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

export function JobOpeningsPage({ onNavigate, onSelect }: { onNavigate: (p: Page) => void; onSelect: (name: string) => void }) {
  const t = useT()
  const [rows, setRows] = useState<JobOpening[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('')
  const [status, setStatus] = useState('')

  function load() {
    setLoading(true)
    getList<JobOpening>('Job Opening', {
      fields: ['name', 'job_title', 'designation', 'department', 'status', 'company'],
      order_by: 'modified desc',
    })
      .then(setRows)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load job openings'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  async function toggleStatus(r: JobOpening) {
    try {
      await updateDoc('Job Opening', r.name, { status: r.status === 'Open' ? 'Closed' : 'Open' })
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Update failed')
    }
  }

  async function handleDelete(name: string) {
    try {
      await deleteDoc('Job Opening', name)
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to delete job opening')
    }
  }

  function openView(r: JobOpening) {
    onSelect(r.name)
    onNavigate('job-opening-form')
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
        if (!r.job_title?.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [rows, search, department, status])

  if (loading) return <Loading />

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
        <button
          style={{ ...btnPrimary }}
          onClick={() => {
            onSelect('')
            onNavigate('job-opening-form')
          }}
        >
          + New Job Opening
        </button>
      </div>

      <FilterSection>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px 14px' }}>
          <div>
            <label style={{ ...fLbl }}>{t.common.search}</label>
            <input style={{ ...fInp }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.filter.searchJobOpenings} />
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
              <th style={{ ...th }}>Job Title</th>
              <th style={{ ...th }}>Designation</th>
              <th style={{ ...th }}>Department</th>
              <th style={{ ...th }}>Status</th>
              <th style={{ ...th }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.name} style={{ cursor: 'pointer' }} onClick={() => openView(r)}>
                <td style={{ ...td }}>{r.job_title}</td>
                <td style={{ ...td }}>{r.designation || ''}</td>
                <td style={{ ...td }}>{r.department || ''}</td>
                <td style={{ ...td }}>
                  <StatusBadge status={r.status} />
                </td>
                <td style={{ ...td }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
                    <button style={{ ...btnSecondary, padding: '5px 10px', color: colors.textMuted }} onClick={() => toggleStatus(r)}>
                      Mark {r.status === 'Open' ? 'Closed' : 'Open'}
                    </button>
                    <RowActions onView={() => openView(r)} onEdit={() => openView(r)} onDelete={() => handleDelete(r.name)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <EmptyState text="No job openings match your filters." />}
      </div>
    </div>
  )
}
