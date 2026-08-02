import { useEffect, useMemo, useState } from 'react'
import { getList, updateDoc, deleteDoc } from '../api/client'
import type { JobApplicant, Page } from '../types'
import { Loading, EmptyState, StatusBadge, tableWrap, table, th, td, inp, btnPrimary, RowActions } from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

const STATUSES = ['Open', 'Replied', 'Rejected', 'Hold', 'Accepted']

export function JobApplicantsPage({ onNavigate, onSelect }: { onNavigate: (p: Page) => void; onSelect: (name: string) => void }) {
  const t = useT()
  const [rows, setRows] = useState<JobApplicant[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [jobTitle, setJobTitle] = useState('')

  function load() {
    setLoading(true)
    getList<JobApplicant>('Job Applicant', {
      fields: ['name', 'applicant_name', 'email_id', 'job_title', 'status', 'phone_number'],
      order_by: 'modified desc',
    })
      .then(setRows)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load job applicants'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  async function changeStatus(name: string, status: string) {
    try {
      await updateDoc('Job Applicant', name, { status })
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Update failed')
    }
  }

  async function handleDelete(name: string) {
    try {
      await deleteDoc('Job Applicant', name)
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to delete applicant')
    }
  }

  function openView(r: JobApplicant) {
    onSelect(r.name)
    onNavigate('job-applicant-form')
  }

  const statuses = useMemo(
    () => Array.from(new Set(rows.map((r) => r.status).filter(Boolean))) as string[],
    [rows]
  )
  const jobTitles = useMemo(
    () => Array.from(new Set(rows.map((r) => r.job_title).filter(Boolean))) as string[],
    [rows]
  )

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (status && r.status !== status) return false
      if (jobTitle && r.job_title !== jobTitle) return false
      if (search) {
        const q = search.toLowerCase()
        if (!r.applicant_name?.toLowerCase().includes(q) && !r.email_id?.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [rows, search, status, jobTitle])

  if (loading) return <Loading />

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
        <button
          style={{ ...btnPrimary }}
          onClick={() => {
            onSelect('')
            onNavigate('job-applicant-form')
          }}
        >
          + New Applicant
        </button>
      </div>
      <FilterSection>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px 14px' }}>
          <div>
            <label style={{ ...fLbl }}>{t.common.search}</label>
            <input style={{ ...fInp }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.filter.searchApplicants} />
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
          <div>
            <label style={{ ...fLbl }}>{t.filter.jobTitle}</label>
            <select style={{ ...fInp }} value={jobTitle} onChange={(e) => setJobTitle(e.target.value)}>
              <option value="">{t.filter.allJobTitles}</option>
              {jobTitles.map((o) => (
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
              <th style={{ ...th }}>Applicant</th>
              <th style={{ ...th }}>Email</th>
              <th style={{ ...th }}>Job Opening</th>
              <th style={{ ...th }}>Status</th>
              <th style={{ ...th }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.name} style={{ cursor: 'pointer' }} onClick={() => openView(r)}>
                <td style={{ ...td }}>{r.applicant_name}</td>
                <td style={{ ...td }}>{r.email_id}</td>
                <td style={{ ...td }}>{r.job_title || ''}</td>
                <td style={{ ...td }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} onClick={(e) => e.stopPropagation()}>
                    <StatusBadge status={r.status} />
                    <select
                      style={{ ...inp, width: 130, padding: '4px 8px' }}
                      value={r.status}
                      onChange={(e) => changeStatus(r.name, e.target.value)}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </td>
                <td style={{ ...td }}>
                  <div onClick={(e) => e.stopPropagation()}>
                    <RowActions onView={() => openView(r)} onEdit={() => openView(r)} onDelete={() => handleDelete(r.name)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <EmptyState text="No applicants match your filters." />}
      </div>
    </div>
  )
}
