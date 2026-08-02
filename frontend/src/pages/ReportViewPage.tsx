import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getHRReports,
  runHRReport,
  exportReportExcel,
  type HRReport,
  type ReportColumn,
  type ReportFilterSpec,
  type ReportResult,
} from '../api/hr'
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
  EditField,
  CheckField,
  LinkField,
  FieldGrid,
} from '../components/common'
import { Pagination, PAGE_SIZE } from '../components/Pagination'
import { useT } from '../i18n'

type FilterValues = Record<string, any>

function initialValues(specs: ReportFilterSpec[]): FilterValues {
  const v: FilterValues = {}
  for (const s of specs) {
    v[s.fieldname] = s.default ?? (s.fieldtype === 'Check' ? 0 : '')
  }
  return v
}

/** Desk won't run a report until every `reqd` filter has a value — a required filter left
 * blank there just leaves the report empty rather than firing a query. Mirroring that is
 * what stops e.g. Income Tax Computation from being run with no Payroll Period and throwing
 * its own "No employees found with selected filters" validation at the user. */
function missingRequired(specs: ReportFilterSpec[], values: FilterValues): string[] {
  return specs
    .filter((s) => s.reqd && (values[s.fieldname] === '' || values[s.fieldname] === null || values[s.fieldname] === undefined))
    .map((s) => s.label)
}

export function ReportViewPage({ reportName, onBack }: { reportName: string; onBack: () => void }) {
  const t = useT()
  const [report, setReport] = useState<HRReport | null>(null)
  const [values, setValues] = useState<FilterValues>({})
  const [result, setResult] = useState<ReportResult | null>(null)
  const [loadingMeta, setLoadingMeta] = useState(true)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [exportingExcel, setExportingExcel] = useState(false)

  // The catalogue carries each report's filter spec, so one fetch covers both the list page
  // and this one — no separate per-report metadata endpoint.
  useEffect(() => {
    getHRReports()
      .then((all) => {
        const r = all.find((x) => x.name === reportName) || null
        setReport(r)
        if (r) setValues(initialValues(r.filters))
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load report'))
      .finally(() => setLoadingMeta(false))
  }, [reportName])

  const run = useCallback(
    async (vals: FilterValues, specs: ReportFilterSpec[]) => {
      const missing = missingRequired(specs, vals)
      if (missing.length) {
        setResult(null)
        setError(`${t.reports.required}: ${missing.join(', ')}`)
        return
      }
      setRunning(true)
      setError('')
      try {
        setResult(await runHRReport(reportName, vals))
        setPage(1)
      } catch (e) {
        setResult(null)
        setError(e instanceof Error ? e.message : 'Failed to run report')
      } finally {
        setRunning(false)
      }
    },
    [reportName, t.reports.required]
  )

  // Auto-run once the spec is in, so opening a report shows numbers immediately rather than
  // an empty shell waiting on a button press.
  useEffect(() => {
    if (report) run(initialValues(report.filters), report.filters)
  }, [report, run])

  const pageRows = useMemo(() => {
    if (!result) return []
    return result.rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  }, [result, page])

  function set(fieldname: string, v: any) {
    setValues((prev) => ({ ...prev, [fieldname]: v }))
  }

  function exportCsv() {
    if (!result) return
    const esc = (v: any) => {
      const s = v === null || v === undefined ? '' : String(v)
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
    }
    const csv = [
      result.columns.map((c) => esc(c.label)).join(','),
      ...result.rows.map((row) => row.map(esc).join(',')),
    ].join('\n')
    const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${reportName.replace(/[^\w-]+/g, '_')}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function exportExcel() {
    if (!result) return
    setExportingExcel(true)
    try {
      // The server runs the report itself and returns the workbook as a base64 string inside
      // the normal JSON envelope (see hr.api.export_report_excel) — decode + Blob it exactly
      // like exportCsv() does, rather than navigating to a file-download URL, since there is
      // no `frappe.local.response.type` file response here to navigate to.
      const b64 = await exportReportExcel(reportName, values)
      const binary = atob(b64)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
      const url = URL.createObjectURL(
        new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      )
      const a = document.createElement('a')
      a.href = url
      a.download = `${reportName.replace(/[^\w-]+/g, '_')}.xlsx`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to export Excel')
    } finally {
      setExportingExcel(false)
    }
  }

  if (loadingMeta) return <Loading />

  if (!report) {
    return (
      <div>
        <button style={{ ...btnSecondary }} onClick={onBack}>
          {t.reports.backToReports}
        </button>
        <div style={{ marginTop: 16 }}>
          <EmptyState text={error || `Report "${reportName}" is not available to you.`} />
        </div>
      </div>
    )
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14, flexWrap: 'wrap' }}>
        <button style={{ ...btnSecondary }} onClick={onBack}>
          {t.reports.backToReports}
        </button>
        <div style={{ display: 'flex', gap: 8 }}>
          <button style={{ ...btnSecondary }} disabled={!result || !result.total} onClick={exportCsv}>
            {t.reports.exportCsv}
          </button>
          <button style={{ ...btnSecondary }} disabled={!result || !result.total || exportingExcel} onClick={exportExcel}>
            {exportingExcel ? t.reports.exporting : t.reports.exportExcel}
          </button>
          <button style={{ ...btnPrimary }} disabled={running} onClick={() => run(values, report.filters)}>
            {running ? t.reports.running : t.reports.run}
          </button>
        </div>
      </div>

      <div
        style={{
          background: colors.surface,
          border: `1px solid ${colors.border}`,
          borderLeft: `3px solid ${colors.accent}`,
          borderRadius: 10,
          padding: '13px 17px',
          marginBottom: 16,
        }}
      >
        <div style={{ fontSize: 16, fontWeight: 700, color: colors.text }}>{report.name}</div>
        {report.description && (
          <div style={{ fontSize: 13, color: colors.textMuted, marginTop: 4 }}>{report.description}</div>
        )}
        <div style={{ fontSize: 11.5, color: colors.textMuted, marginTop: 6 }}>
          {report.report_type} · {report.ref_doctype} · {report.module}
        </div>
      </div>

      {report.filters.length > 0 && (
        <div style={{ marginBottom: 16 }}>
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
            {t.reports.filters}
          </div>
          <FieldGrid min={220}>
            {report.filters.map((f) => (
              <FilterInput key={f.fieldname} spec={f} value={values[f.fieldname]} onChange={(v) => set(f.fieldname, v)} />
            ))}
          </FieldGrid>
        </div>
      )}

      {error && (
        <div
          style={{
            padding: '12px 16px',
            background: colors.warningSoft,
            color: colors.warning,
            borderRadius: 9,
            fontSize: 13,
            marginBottom: 14,
            lineHeight: 1.5,
          }}
        >
          {stripHtml(error)}
        </div>
      )}

      {running && <Loading />}

      {!running && result && (
        <>
          <div style={{ fontSize: 12.5, color: colors.textMuted, marginBottom: 8 }}>
            {result.total} {result.total === 1 ? t.reports.row : t.reports.rows}
          </div>
          <div style={{ ...tableWrap }}>
            <table style={{ ...table }}>
              <thead>
                <tr>
                  {result.columns.map((c, i) => (
                    <th key={`${c.fieldname}-${i}`} style={{ ...th, textAlign: isNumeric(c) ? 'right' : 'left' }}>
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageRows.map((row, ri) => (
                  <tr key={ri}>
                    {result.columns.map((c, ci) => (
                      <td key={ci} style={{ ...td, textAlign: isNumeric(c) ? 'right' : 'left', whiteSpace: 'nowrap' }}>
                        {formatCell(row[ci], c)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {result.total === 0 && <EmptyState text={t.reports.noData} />}
            <Pagination page={page} setPage={setPage} total={result.total} />
          </div>
        </>
      )}
    </div>
  )
}

function FilterInput({
  spec,
  value,
  onChange,
}: {
  spec: ReportFilterSpec
  value: any
  onChange: (v: any) => void
}) {
  const reqd = !!spec.reqd

  if (spec.fieldtype === 'Check') {
    return <CheckField label={spec.label} value={value} onChange={onChange} />
  }
  if (spec.fieldtype === 'Link' && typeof spec.options === 'string') {
    return <LinkField label={spec.label} value={value} onChange={onChange} doctype={spec.options} reqd={reqd} />
  }
  if (spec.fieldtype === 'Select') {
    const opts = Array.isArray(spec.options) ? spec.options : []
    // A required Select whose spec has no blank option must not offer one.
    const withBlank = reqd || opts.some((o) => (typeof o === 'string' ? o === '' : false)) ? opts : ['', ...opts]
    return <EditField label={spec.label} value={value} options={withBlank} reqd={reqd} onChange={onChange} />
  }
  if (spec.fieldtype === 'Date') {
    return <EditField label={spec.label} type="date" value={value} reqd={reqd} onChange={onChange} />
  }
  if (spec.fieldtype === 'Int' || spec.fieldtype === 'Float') {
    return (
      <EditField
        label={spec.label}
        type="number"
        step={spec.fieldtype === 'Float' ? '0.01' : '1'}
        value={value}
        reqd={reqd}
        onChange={onChange}
      />
    )
  }
  return <EditField label={spec.label} value={value} reqd={reqd} onChange={onChange} />
}

const NUMERIC = new Set(['Currency', 'Float', 'Int', 'Percent'])
function isNumeric(c: ReportColumn) {
  return NUMERIC.has(c.fieldtype)
}

/** Script reports sometimes embed markup in a cell (coloured indicators, form links). The
 * report output is never injected as HTML — tags are stripped and the text kept. */
function stripHtml(v: string) {
  return v.replace(/<[^>]*>/g, '').trim()
}

function formatCell(v: any, c: ReportColumn) {
  if (v === null || v === undefined || v === '') return ''
  if (c.fieldtype === 'Check') return Number(v) ? '✓' : ''
  if (NUMERIC.has(c.fieldtype)) {
    const n = Number(v)
    if (Number.isNaN(n)) return stripHtml(String(v))
    if (c.fieldtype === 'Int') return n.toLocaleString()
    return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }
  return stripHtml(String(v)) || ''
}
