import { useEffect, useMemo, useState } from 'react'
import { getList, submitDoc, cancelDoc, deleteDoc } from '../api/client'
import type { CurrentEmployee, Page } from '../types'
import FilterSection, { fLbl, fInp } from '../components/FilterSection'
import { useT } from '../i18n'
import {
  colors,
  Loading,
  EmptyState,
  tableWrap,
  table,
  th,
  td,
  btnPrimary,
  btnSecondary,
  btnDanger,
  RowActions,
} from '../components/common'
import { showError } from '../components/Toast'

interface AttReq {
  name: string
  employee: string
  employee_name: string
  from_date: string
  to_date: string
  reason: string
  docstatus: number
  explanation?: string
  half_day?: number
  shift?: string | null
  include_holidays?: number
  department?: string | null
}

const docstatusLabel = (d: number) => (d === 1 ? 'Approved' : d === 2 ? 'Cancelled' : 'Pending')

export function AttendanceRequestsPage({
  employee,
  isHRAdmin,
  onNavigate,
  onSelect,
}: {
  employee: CurrentEmployee | null
  isHRAdmin: boolean
  onNavigate: (p: Page) => void
  onSelect: (name: string) => void
}) {
  const t = useT()
  const [rows, setRows] = useState<AttReq[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [reason, setReason] = useState('')

  function load() {
    setLoading(true)
    getList<AttReq>('Attendance Request', {
      fields: [
        'name',
        'employee',
        'employee_name',
        'from_date',
        'to_date',
        'reason',
        'docstatus',
        'half_day',
        'shift',
        'include_holidays',
        'department',
      ],
      filters: isHRAdmin ? {} : employee ? { employee: employee.name } : { employee: '' },
      order_by: 'creation desc',
    })
      .then(setRows)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load attendance requests'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [employee, isHRAdmin])

  async function approve(name: string) {
    try {
      await submitDoc('Attendance Request', name)
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Approve failed')
    }
  }

  /** Frappe can only cancel a *submitted* document, so a draft has no "rejected" state —
   * deleting it is the only real option. Cancelling a submitted request is what tells HRMS
   * to cancel the Attendance records it generated. */
  async function removeDraft(name: string) {
    if (!confirm('Delete this draft request? This cannot be undone.')) return
    try {
      await deleteDoc('Attendance Request', name)
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Delete failed')
    }
  }

  async function cancelRequest(name: string) {
    if (!confirm('Cancel this request? The Attendance records it created will be cancelled too.')) return
    try {
      await cancelDoc('Attendance Request', name)
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Cancel failed')
    }
  }

  function openView(r: AttReq) {
    onSelect(r.name)
    onNavigate('attendance-request-detail')
  }

  const reasons = useMemo(
    () => Array.from(new Set(rows.map((r) => r.reason).filter(Boolean))) as string[],
    [rows]
  )

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (reason && r.reason !== reason) return false
      if (search) {
        const q = search.toLowerCase()
        if (!r.employee_name?.toLowerCase().includes(q) && !r.employee?.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [rows, search, reason])

  return (
    <div>
      {employee && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
          <button
            style={{ ...btnPrimary }}
            onClick={() => {
              onSelect('')
              onNavigate('attendance-request-form')
            }}
          >
            + New Attendance Request
          </button>
        </div>
      )}

      <FilterSection>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px 14px' }}>
          <div>
            <label style={{ ...fLbl }}>{t.common.search}</label>
            <input style={{ ...fInp }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.filter.searchEmployee} />
          </div>
          <div>
            <label style={{ ...fLbl }}>{t.filter.reason}</label>
            <select style={{ ...fInp }} value={reason} onChange={(e) => setReason(e.target.value)}>
              <option value="">{t.filter.allReasons}</option>
              {reasons.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
        </div>
      </FilterSection>

      {loading ? (
        <Loading />
      ) : (
        <div style={{ ...tableWrap }}>
          <table style={{ ...table }}>
            <thead>
              <tr>
                {isHRAdmin && <th style={{ ...th }}>{t.fields.employee}</th>}
                <th style={{ ...th }}>{t.fields.fromDate}</th>
                <th style={{ ...th }}>{t.fields.toDate}</th>
                <th style={{ ...th }}>{t.fields.reason}</th>
                <th style={{ ...th }}>{t.fields.shift}</th>
                <th style={{ ...th }}>{t.fields.halfDay}</th>
                <th style={{ ...th }}>{t.fields.status}</th>
                <th style={{ ...th }}>{t.common.actions}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.name} style={{ cursor: 'pointer' }} onClick={() => openView(r)}>
                  {isHRAdmin && <td style={{ ...td }}>{r.employee_name}</td>}
                  <td style={{ ...td }}>{r.from_date}</td>
                  <td style={{ ...td }}>{r.to_date}</td>
                  <td style={{ ...td }}>{r.reason}</td>
                  <td style={{ ...td }}>{r.shift || ''}</td>
                  <td style={{ ...td }}>{Number(r.half_day || 0) ? '✓' : ''}</td>
                  <td style={{ ...td }} >
                    <span style={{ color: r.docstatus === 1 ? colors.accent : r.docstatus === 2 ? colors.danger : colors.warning, fontWeight: 600 }}>
                      {docstatusLabel(r.docstatus)}
                    </span>
                  </td>
                  <td style={{ ...td }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
                      <RowActions
                        onView={() => openView(r)}
                        onEdit={
                          isHRAdmin && r.docstatus === 0
                            ? () => {
                                onSelect(r.name)
                                onNavigate('attendance-request-form')
                              }
                            : undefined
                        }
                      />
                      {isHRAdmin && r.docstatus === 0 && (
                        <>
                          <button style={{ ...btnSecondary, padding: '5px 10px' }} onClick={() => approve(r.name)}>
                            Approve
                          </button>
                          <button style={{ ...btnDanger, padding: '5px 10px' }} onClick={() => removeDraft(r.name)}>
                            Delete
                          </button>
                        </>
                      )}
                      {isHRAdmin && r.docstatus === 1 && (
                        <button style={{ ...btnDanger, padding: '5px 10px' }} onClick={() => cancelRequest(r.name)}>
                          Cancel
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <EmptyState text="No attendance requests match your filters." />}
        </div>
      )}
    </div>
  )
}
