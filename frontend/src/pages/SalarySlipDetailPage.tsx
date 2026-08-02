import { useEffect, useState } from 'react'
import { getDoc } from '../api/client'
import { salarySlipDownloadUrl } from '../api/hr'
import { card, colors, Loading, btnPrimary, FormPageHeader, tableWrap, table, th, td } from '../components/common'
import { DetailPageLayout } from '../components/DetailPageLayout'
import { showError } from '../components/Toast'

interface SalaryDetailRow {
  salary_component: string
  amount: number
}

interface SalarySlipDoc {
  name: string
  employee_name: string
  start_date: string
  end_date: string
  gross_pay: number
  net_pay: number
  total_deduction: number
  status: string
  earnings: SalaryDetailRow[]
  deductions: SalaryDetailRow[]
}

export function SalarySlipDetailPage({ name, onBack }: { name: string; onBack: () => void }) {
  const [doc, setDoc] = useState<SalarySlipDoc | null>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    getDoc<SalarySlipDoc>('Salary Slip', name)
      .then(setDoc)
      .catch((e) => showError(e instanceof Error ? e.message : 'Failed to load salary slip'))
      .finally(() => setLoading(false))
  }, [name])

  function download() {
    // A plain navigation, not a fetch — see the comment on `salarySlipDownloadUrl` for why.
    window.open(salarySlipDownloadUrl(name), '_blank')
  }

  if (loading) return <Loading />
  if (!doc) return null

  return (
    <DetailPageLayout
      header={<FormPageHeader backLabel="← Back to Salary Slips" onBack={onBack} />}
      doctype="Salary Slip"
      docname={doc.name}
      main={
        <>
          <div style={{ ...card }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 17 }}>{doc.employee_name}</div>
                <div style={{ color: colors.textMuted, fontSize: 13 }}>
                  {doc.start_date} → {doc.end_date}
                </div>
              </div>
              <button style={{ ...btnPrimary }} onClick={download}>
                Download PDF
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 260px' }}>
              <div style={{ fontWeight: 700, marginBottom: 10 }}>Earnings</div>
              <div style={{ ...tableWrap }}>
                <table style={{ ...table }}>
                  <tbody>
                    {(doc.earnings || []).map((e, i) => (
                      <tr key={i}>
                        <td style={{ ...td }}>{e.salary_component}</td>
                        <td style={{ ...td, textAlign: 'right' }}>{e.amount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div style={{ flex: '1 1 260px' }}>
              <div style={{ fontWeight: 700, marginBottom: 10 }}>Deductions</div>
              <div style={{ ...tableWrap }}>
                <table style={{ ...table }}>
                  <tbody>
                    {(doc.deductions || []).map((d, i) => (
                      <tr key={i}>
                        <td style={{ ...td }}>{d.salary_component}</td>
                        <td style={{ ...td, textAlign: 'right' }}>{d.amount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div style={{ ...card, display: 'flex', justifyContent: 'space-between' }}>
            <div>
              <div style={{ ...th }}>Gross Pay</div>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{doc.gross_pay}</div>
            </div>
            <div>
              <div style={{ ...th }}>Deductions</div>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{doc.total_deduction}</div>
            </div>
            <div>
              <div style={{ ...th }}>Net Pay</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: colors.accent }}>{doc.net_pay}</div>
            </div>
          </div>
        </>
      }
    />
  )
}
