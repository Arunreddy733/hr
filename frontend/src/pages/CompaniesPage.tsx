import { useEffect, useState } from 'react'
import { getList, deleteDoc } from '../api/client'
import type { Page } from '../types'
import { Loading, EmptyState, tableWrap, table, th, td, btnPrimary, RowActions } from '../components/common'
import { showError, showSuccess } from '../components/Toast'

interface CompanyRow {
  name: string
  abbr: string
  default_currency: string
  country: string
}

export function CompaniesPage({
  onNavigate,
  onSelect,
  isSystemManager,
}: {
  onNavigate: (p: Page) => void
  onSelect: (name: string) => void
  isSystemManager: boolean
}) {
  const [rows, setRows] = useState<CompanyRow[]>([])
  const [loading, setLoading] = useState(true)

  function load() {
    setLoading(true)
    getList<CompanyRow>('Company', {
      fields: ['name', 'abbr', 'default_currency', 'country'],
      order_by: 'name asc',
    })
      .then(setRows)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load companies'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  async function remove(name: string) {
    try {
      await deleteDoc('Company', name)
      showSuccess('Company deleted')
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to delete company')
    }
  }

  if (loading) return <Loading />

  return (
    <div>
      {isSystemManager && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
          <button
            style={{ ...btnPrimary }}
            onClick={() => {
              onSelect('')
              onNavigate('company-form')
            }}
          >
            + New Company
          </button>
        </div>
      )}
      <div style={{ ...tableWrap }}>
        <table style={{ ...table }}>
          <thead>
            <tr>
              <th style={{ ...th }}>Company</th>
              <th style={{ ...th }}>Abbr</th>
              <th style={{ ...th }}>Currency</th>
              <th style={{ ...th }}>Country</th>
              <th style={{ ...th }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name}>
                <td style={{ ...td, fontWeight: 600 }}>{r.name}</td>
                <td style={{ ...td }}>{r.abbr}</td>
                <td style={{ ...td }}>{r.default_currency}</td>
                <td style={{ ...td }}>{r.country}</td>
                <td style={{ ...td }}>
                  <RowActions
                    onView={() => {
                      onSelect(r.name)
                      onNavigate('company-form')
                    }}
                    onEdit={
                      isSystemManager
                        ? () => {
                            onSelect(r.name)
                            onNavigate('company-form')
                          }
                        : undefined
                    }
                    onDelete={isSystemManager ? () => remove(r.name) : undefined}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <EmptyState text="No companies yet." />}
      </div>
    </div>
  )
}
