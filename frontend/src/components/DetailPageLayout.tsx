import type { ReactNode } from 'react'
import { CommentSection } from './CommentSection'
import { ActivityLog } from './ActivityLog'

/** Standard two-column shell for every detail/form page: header on top, main content
 * on the left, and a right rail carrying workflow actions (optional) + comments +
 * activity log — every doctype gets the same collaboration surface. */
export function DetailPageLayout({
  header,
  main,
  sidebar,
  doctype,
  docname,
  docCreation,
  docOwner,
}: {
  header: ReactNode
  main: ReactNode
  sidebar?: ReactNode
  doctype: string
  docname?: string
  docCreation?: string
  docOwner?: string
}) {
  return (
    <div>
      {header}
      <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div style={{ flex: '2 1 480px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 20 }}>{main}</div>
        <div style={{ flex: '1 1 300px', minWidth: 280, maxWidth: 360, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {sidebar}
          {docname && <CommentSection doctype={doctype} docname={docname} />}
          {docname && <ActivityLog doctype={doctype} docname={docname} docCreation={docCreation} docOwner={docOwner} />}
        </div>
      </div>
    </div>
  )
}
