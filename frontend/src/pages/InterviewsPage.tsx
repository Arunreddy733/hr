import { useEffect, useMemo, useState } from 'react'
import { getList, updateDoc, deleteDoc } from '../api/client'
import type { Interview, Page } from '../types'
import { Loading, EmptyState, StatusBadge, tableWrap, table, th, td, inp, btnPrimary, RowActions } from '../components/common'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { useT } from '../i18n'
import { showError } from '../components/Toast'

const STATUSES = ['Pending', 'Under Review', 'Cleared', 'Rejected']

export function InterviewsPage({ onNavigate, onSelect }: { onNavigate: (p: Page) => void; onSelect: (name: string) => void }) {
  const t = useT()
  const [rows, setRows] = useState<Interview[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [interviewRound, setInterviewRound] = useState('')

  function load() {
    setLoading(true)
    getList<Interview>('Interview', {
      fields: ['name', 'job_applicant', 'interview_round', 'scheduled_on', 'from_time', 'to_time', 'status'],
      order_by: 'scheduled_on desc',
    })
      .then(setRows)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load interviews'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  async function changeStatus(name: string, status: string) {
    try {
      await updateDoc('Interview', name, { status })
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Update failed')
    }
  }

  async function handleDelete(name: string) {
    try {
      await deleteDoc('Interview', name)
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to delete interview')
    }
  }

  function openView(r: Interview) {
    onSelect(r.name)
    onNavigate('interview-form')
  }

  const statuses = useMemo(
    () => Array.from(new Set(rows.map((r) => r.status).filter(Boolean))) as string[],
    [rows]
  )
  const interviewRounds = useMemo(
    () => Array.from(new Set(rows.map((r) => r.interview_round).filter(Boolean))) as string[],
    [rows]
  )

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (status && r.status !== status) return false
      if (interviewRound && r.interview_round !== interviewRound) return false
      if (search) {
        const q = search.toLowerCase()
        if (!r.job_applicant?.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [rows, search, status, interviewRound])

  if (loading) return <Loading />

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
        <button
          style={{ ...btnPrimary }}
          onClick={() => {
            onSelect('')
            onNavigate('interview-form')
          }}
        >
          + Schedule Interview
        </button>
      </div>
      <FilterSection>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px 14px' }}>
          <div>
            <label style={{ ...fLbl }}>{t.common.search}</label>
            <input style={{ ...fInp }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.filter.searchInterviews} />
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
            <label style={{ ...fLbl }}>{t.filter.interviewRound}</label>
            <select style={{ ...fInp }} value={interviewRound} onChange={(e) => setInterviewRound(e.target.value)}>
              <option value="">{t.filter.allRounds}</option>
              {interviewRounds.map((o) => (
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
              <th style={{ ...th }}>Round</th>
              <th style={{ ...th }}>Date</th>
              <th style={{ ...th }}>Time</th>
              <th style={{ ...th }}>Status</th>
              <th style={{ ...th }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.name} style={{ cursor: 'pointer' }} onClick={() => openView(r)}>
                <td style={{ ...td }}>{r.job_applicant}</td>
                <td style={{ ...td }}>{r.interview_round}</td>
                <td style={{ ...td }}>{r.scheduled_on}</td>
                <td style={{ ...td }}>{r.from_time} - {r.to_time}</td>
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
        {filtered.length === 0 && <EmptyState text="No interviews match your filters." />}
      </div>
    </div>
  )
}
