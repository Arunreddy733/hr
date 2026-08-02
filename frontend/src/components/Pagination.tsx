import { btnSecondary, colors } from './common'

export const PAGE_SIZE = 20

export function Pagination({
  page,
  setPage,
  total,
}: {
  page: number
  setPage: (p: number) => void
  total: number
}) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  if (total === 0) return null
  const from = (page - 1) * PAGE_SIZE + 1
  const to = Math.min(page * PAGE_SIZE, total)

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '12px 14px',
        fontSize: 13,
        color: colors.textMuted,
      }}
    >
      <span>
        Showing {from} to {to} of {total}
      </span>
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          style={{ ...btnSecondary, padding: '5px 12px', opacity: page <= 1 ? 0.5 : 1 }}
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          Prev
        </button>
        <span style={{ padding: '5px 4px' }}>
          {page} / {pages}
        </span>
        <button
          style={{ ...btnSecondary, padding: '5px 12px', opacity: page >= pages ? 0.5 : 1 }}
          disabled={page >= pages}
          onClick={() => setPage(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  )
}
