import { useEffect, useRef, useState } from 'react'
import { getList, insertDoc, updateDoc, uploadFile } from '../api/client'
import { processBiometricFile } from '../api/hr'
import { card, colors, btnPrimary, tableWrap, table, th, td, Loading, EmptyState } from '../components/common'
import { showError, showSuccess } from '../components/Toast'
import { useT } from '../i18n'

interface BiometricUploadRow {
  name: string
  processed: number
  creation: string
}

/** Manual-upload UI for the `biometric_integration` app's existing `Biometric Upload`
 * doctype + `process_biometric_file` whitelisted method — no new backend logic here, this
 * page just drives the already-working pipeline (resolve employee_code → Employee, create
 * alternating IN/OUT Employee Checkins, skip duplicates). Unrelated to the app's separate
 * 2-minute folder-scan scheduler job — this is an on-demand, one-file-at-a-time action. */
export function BiometricUploadPage({ isHRAdmin }: { isHRAdmin: boolean }) {
  const t = useT()
  const [rows, setRows] = useState<BiometricUploadRow[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [stepLabel, setStepLabel] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  function load() {
    setLoading(true)
    getList<BiometricUploadRow>('Biometric Upload', {
      fields: ['name', 'processed', 'creation'],
      order_by: 'creation desc',
    })
      .then(setRows)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load upload history'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  if (!isHRAdmin) {
    return <EmptyState text="You don't have access to this page." />
  }

  async function handleFile(file: File) {
    setBusy(true)
    try {
      setStepLabel(t.biometricUpload.uploading)
      const doc = await insertDoc<{ name: string }>('Biometric Upload', {})
      const uploaded = await uploadFile('Biometric Upload', doc.name, 'biometric_file', file)
      // Same as the Data Import flow — upload_file links the File to the doc's timeline but
      // does not set the Attach field itself, so that still needs an explicit update.
      await updateDoc('Biometric Upload', doc.name, { biometric_file: uploaded.file_url })

      setStepLabel(t.biometricUpload.processing)
      const result = await processBiometricFile(doc.name)

      if (result.message) {
        showSuccess(result.message)
      } else {
        showSuccess(`${result.created} ${t.biometricUpload.checkinsCreated}, ${result.skipped} ${t.biometricUpload.skipped}`)
      }
      load()
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Failed to process biometric file')
    } finally {
      setBusy(false)
      setStepLabel('')
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>
      <div style={{ flex: '2 1 480px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ ...card, borderTop: `3px solid ${colors.purple}` }}>
          <div style={{ fontSize: 13, color: colors.textMuted, marginBottom: 18 }}>{t.biometricUpload.intro}</div>
          <label
            style={{
              ...btnPrimary,
              cursor: busy ? 'default' : 'pointer',
              opacity: busy ? 0.6 : 1,
              display: 'inline-block',
            }}
          >
            {busy ? stepLabel || t.biometricUpload.uploading : `+ ${t.biometricUpload.uploadFile}`}
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,.txt"
              disabled={busy}
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) handleFile(f)
              }}
            />
          </label>
        </div>

        <div>
          <div style={{ fontWeight: 700, marginBottom: 10, color: colors.text }}>{t.biometricUpload.history}</div>
          {loading ? (
            <Loading />
          ) : (
            <div style={{ ...tableWrap }}>
              <table style={{ ...table }}>
                <thead>
                  <tr>
                    <th style={{ ...th }}>{t.biometricUpload.file}</th>
                    <th style={{ ...th }}>{t.biometricUpload.processed}</th>
                    <th style={{ ...th }}>{t.biometricUpload.uploadedOn}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.name}>
                      <td style={{ ...td }}>{r.name}</td>
                      <td style={{ ...td }}>{Number(r.processed) ? t.common.yes : t.common.no}</td>
                      <td style={{ ...td }}>{r.creation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.length === 0 && <EmptyState text={t.biometricUpload.noUploads} />}
            </div>
          )}
        </div>
      </div>

      <div style={{ flex: '1 1 280px', minWidth: 260, maxWidth: 340 }}>
        <div style={{ ...card, background: colors.accentSoft, border: 'none' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: colors.accent, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 18 }}>👆</span> {t.biometricUpload.howItWorksTitle}
          </div>
          {[t.biometricUpload.step1, t.biometricUpload.step2, t.biometricUpload.step3].map((step, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 10, alignItems: 'flex-start' }}>
              <span
                style={{
                  flexShrink: 0,
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  background: colors.purple,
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
      </div>
    </div>
  )
}
