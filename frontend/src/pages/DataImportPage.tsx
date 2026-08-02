import { useEffect, useRef, useState } from 'react'
import {
  createCheckinDataImport,
  startDataImport,
  getDataImportStatus,
  getDataImportLogs,
  checkinImportTemplateUrl,
  type DataImportStatus,
  type DataImportLog,
} from '../api/hr'
import { updateDoc, uploadFile } from '../api/client'
import { card, colors, btnPrimary, btnSecondary, Field, tableWrap, table, th, td, EmptyState } from '../components/common'
import { showError, showSuccess } from '../components/Toast'
import { useT } from '../i18n'

type Phase = 'idle' | 'working' | 'done'

/** Human message for a failed import row — same as Desk's import log, which shows the
 * validation message ("This employee already has a log with the same timestamp"), never the
 * raw Python traceback. `messages` is a JSON array of JSON-encoded {message, title} blobs;
 * `exception` (the traceback) is only mined for its last line as a fallback. */
function logMessage(l: DataImportLog): string {
  try {
    const parsed = JSON.parse(l.messages || '[]')
    const msgs = (Array.isArray(parsed) ? parsed : [parsed])
      .map((m: any) => {
        try {
          const o = typeof m === 'string' ? JSON.parse(m) : m
          return typeof o === 'string' ? o : o?.message || ''
        } catch {
          return typeof m === 'string' ? m : ''
        }
      })
      .filter(Boolean)
    if (msgs.length) return msgs.join(' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
  } catch {
    // fall through to the exception tail
  }
  const lastLine = (l.exception || '').trim().split('\n').pop() || ''
  return (
    lastLine
      .replace(/^[\w.]+(Error|Exception):\s*/, '')
      .replace(/<[^>]*>/g, ' ')
      .trim() || 'Row failed to import'
  )
}

const TERMINAL_STATUSES = new Set(['Success', 'Partial Success', 'Error', 'Timed Out'])

/** A deliberately narrower version of Frappe's generic "Data Import" tool (Desk), locked to
 * `Employee Checkin` only — the Document Type is a fixed display value, never a real
 * doctype picker, so this page can never be used to bulk-import into anything else. */
export function DataImportPage({ isHRAdmin }: { isHRAdmin: boolean }) {
  const t = useT()
  const [file, setFile] = useState<File | null>(null)
  const [phase, setPhase] = useState<Phase>('idle')
  const [stepLabel, setStepLabel] = useState('')
  const [status, setStatus] = useState<DataImportStatus | null>(null)
  const [logs, setLogs] = useState<DataImportLog[]>([])
  const [templateMenuOpen, setTemplateMenuOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const liveRef = useRef(true)

  useEffect(() => {
    liveRef.current = true
    return () => {
      liveRef.current = false
    }
  }, [])

  if (!isHRAdmin) {
    return <EmptyState text="You don't have access to this page." />
  }

  const STATUS_LABEL: Record<string, string> = {
    Pending: t.dataImport.statusPending,
    Success: t.dataImport.statusSuccess,
    'Partial Success': t.dataImport.statusPartial,
    Error: t.dataImport.statusError,
    'Timed Out': t.dataImport.statusTimedOut,
  }

  function reset() {
    setFile(null)
    setPhase('idle')
    setStepLabel('')
    setStatus(null)
    setLogs([])
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  /** Polls `get_import_status` until it reaches a terminal status — covers both the case
   * where `form_start_import` already ran the import inline (dev sites / inactive
   * scheduler) and the case where it's a genuine background job still `Pending`. */
  async function pollStatus(name: string): Promise<DataImportStatus | null> {
    for (let attempt = 0; attempt < 20 && liveRef.current; attempt++) {
      const s = await getDataImportStatus(name)
      if (!liveRef.current) return null
      setStatus(s)
      if (TERMINAL_STATUSES.has(s.status)) return s
      await new Promise((r) => setTimeout(r, 1500))
    }
    return null
  }

  async function handleStart() {
    if (!file) {
      showError(t.dataImport.selectFileFirst)
      return
    }
    setPhase('working')
    setLogs([])
    setStatus(null)
    try {
      setStepLabel(t.common.creating)
      const di = await createCheckinDataImport()

      setStepLabel(t.dataImport.importing)
      const uploaded = await uploadFile('Data Import', di.name, 'import_file', file)
      // upload_file only links the File record to the doc's timeline — it does not write
      // file_url back onto the Attach field itself, so that still needs an explicit save.
      await updateDoc('Data Import', di.name, { import_file: uploaded.file_url })

      setStepLabel(t.dataImport.starting)
      await startDataImport(di.name)

      setStepLabel(t.dataImport.importing)
      const final = await pollStatus(di.name)
      if (!liveRef.current) return

      if (final && (final.failed || 0) > 0) {
        getDataImportLogs(di.name)
          .then((l) => liveRef.current && setLogs(l.filter((x) => !x.success)))
          .catch(() => {})
      }

      if (final?.status === 'Success') {
        showSuccess(`${final.success ?? 0} ${t.dataImport.rowsImported}`)
      } else if (final?.status === 'Partial Success') {
        showError(`${final.success ?? 0} ${t.dataImport.rowsImported}, ${final.failed ?? 0} ${t.dataImport.rowsFailed}`)
      } else if (final?.status === 'Error' || final?.status === 'Timed Out') {
        showError(STATUS_LABEL[final.status] || final.status)
      }
      setPhase('done')
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to import file')
      setPhase('done')
    }
  }

  return (
    <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>
      <div style={{ ...card, flex: '2 1 480px', minWidth: 0, borderTop: `3px solid ${colors.blue}` }}>
        <div style={{ fontSize: 13, color: colors.textMuted, marginBottom: 18 }}>{t.dataImport.intro}</div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 20 }}>
          <Field label={t.dataImport.documentType} value="Employee Checkin" />
          <Field label={t.dataImport.importType} value={t.dataImport.insertNewRecords} />
        </div>

        <div style={{ fontSize: 12.5, fontWeight: 600, color: colors.text, marginBottom: 8 }}>{t.dataImport.importFile}</div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 6, flexWrap: 'wrap' }}>
          <label
            style={{
              ...btnSecondary,
              cursor: phase === 'working' ? 'default' : 'pointer',
              opacity: phase === 'working' ? 0.6 : 1,
            }}
          >
            {t.dataImport.chooseFile}
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xls,.xlsx"
              disabled={phase === 'working'}
              style={{ display: 'none' }}
              onChange={(e) => {
                setFile(e.target.files?.[0] || null)
                setPhase('idle')
                setStatus(null)
                setLogs([])
              }}
            />
          </label>
          {file ? (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 13,
                color: colors.text,
                background: colors.fieldBg,
                border: `1px solid ${colors.border}`,
                borderRadius: 999,
                padding: '4px 6px 4px 12px',
              }}
            >
              {file.name}
              <button
                type="button"
                title="Remove file"
                disabled={phase === 'working'}
                onClick={() => {
                  setFile(null)
                  setPhase('idle')
                  setStatus(null)
                  setLogs([])
                  if (fileInputRef.current) fileInputRef.current.value = ''
                }}
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: '50%',
                  border: 'none',
                  background: colors.dangerSoft,
                  color: colors.danger,
                  fontSize: 11,
                  fontWeight: 700,
                  lineHeight: 1,
                  cursor: phase === 'working' ? 'default' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                ✕
              </button>
            </span>
          ) : (
            <span style={{ fontSize: 13, color: colors.textMuted }}>{t.dataImport.noFileChosen}</span>
          )}
        </div>
        <div style={{ fontSize: 11.5, color: colors.textMuted, marginBottom: 20 }}>{t.dataImport.hint}</div>

        <div style={{ display: 'flex', gap: 10 }}>
          <div style={{ position: 'relative' }}>
            <button style={{ ...btnSecondary }} onClick={() => setTemplateMenuOpen((v) => !v)}>
              {t.dataImport.downloadTemplate} ▾
            </button>
            {templateMenuOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  left: 0,
                  background: colors.surface,
                  border: `1px solid ${colors.border}`,
                  borderRadius: 8,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
                  zIndex: 20,
                  minWidth: 160,
                  overflow: 'hidden',
                }}
              >
                {(['CSV', 'Excel'] as const).map((fmt) => (
                  <div
                    key={fmt}
                    onClick={() => {
                      setTemplateMenuOpen(false)
                      window.open(checkinImportTemplateUrl(fmt), '_blank')
                    }}
                    style={{ padding: '9px 14px', fontSize: 13, cursor: 'pointer', color: colors.text }}
                    onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = colors.fieldBg)}
                    onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = 'transparent')}
                  >
                    {fmt === 'CSV' ? '📄 CSV (.csv)' : '📊 Excel (.xlsx)'}
                  </div>
                ))}
              </div>
            )}
          </div>
          {phase !== 'done' ? (
            <button
              style={{
                ...btnPrimary,
                // Visibly read-only until a file is attached, not just silently unclickable.
                opacity: phase === 'working' || !file ? 0.45 : 1,
                cursor: phase === 'working' || !file ? 'not-allowed' : 'pointer',
              }}
              disabled={phase === 'working' || !file}
              onClick={handleStart}
            >
              {phase === 'working' ? stepLabel || t.dataImport.importing : t.dataImport.startImport}
            </button>
          ) : (
            <button style={{ ...btnPrimary }} onClick={reset}>
              {t.dataImport.newImport}
            </button>
          )}
        </div>

        {status && (
          <div style={{ marginTop: 22, padding: 14, borderRadius: 8, background: colors.fieldBg }}>
            <div style={{ fontWeight: 700, marginBottom: 6, color: colors.text }}>
              {STATUS_LABEL[status.status] || status.status}
            </div>
            <div style={{ fontSize: 13, color: colors.textMuted }}>
              {status.success ?? 0} {t.dataImport.rowsImported}
              {typeof status.failed === 'number' && status.failed > 0 && `, ${status.failed} ${t.dataImport.rowsFailed}`}
              {typeof status.total_records === 'number' && status.total_records > 0
                ? ` (${t.dataImport.ofTotal} ${status.total_records})`
                : ''}
            </div>
          </div>
        )}

        {logs.length > 0 && (
          <div style={{ marginTop: 20 }}>
            <div style={{ fontWeight: 700, marginBottom: 8, color: colors.text }}>{t.dataImport.errorDetails}</div>
            <div style={{ ...tableWrap }}>
              <table style={{ ...table }}>
                <thead>
                  <tr>
                    <th style={{ ...th }}>{t.dataImport.row}</th>
                    <th style={{ ...th }}>{t.dataImport.error}</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l, i) => (
                    <tr key={i}>
                      <td style={{ ...td }}>{l.row_indexes || l.docname || ''}</td>
                      <td style={{ ...td }}>{logMessage(l)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <div style={{ flex: '1 1 280px', minWidth: 260, maxWidth: 340, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ ...card, background: colors.accentSoft, border: 'none' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: colors.accent, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 18 }}>📥</span> {t.dataImport.howItWorksTitle}
          </div>
          {[t.dataImport.step1, t.dataImport.step2, t.dataImport.step3, t.dataImport.step4].map((step, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 10, alignItems: 'flex-start' }}>
              <span
                style={{
                  flexShrink: 0,
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  background: colors.accent,
                  color: 'white',
                  fontSize: 11,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {i + 1}
              </span>
              <span style={{ fontSize: 12.5, color: colors.text, lineHeight: 1.5 }}>{step}</span>
            </div>
          ))}
        </div>
        <div style={{ ...card, borderLeft: `3px solid ${colors.warning}` }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: colors.warning, marginBottom: 6 }}>⚠ {t.common.note}</div>
          <div style={{ fontSize: 12, color: colors.textMuted, lineHeight: 1.5 }}>{t.dataImport.scopeNote}</div>
        </div>
      </div>
    </div>
  )
}
