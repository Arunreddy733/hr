import React, { useEffect, useState, type CSSProperties } from 'react'
import { getLinkOptions, getQuickCreateDoctypes, quickCreateLink, type LinkOption, type QuickCreateConfig } from '../api/hr'

export const HR_ROLE_OPTIONS = ['HR Manager', 'HR User', 'Employee', 'System Manager']

const LIGHT_PALETTE = {
  bg: '#f5f6fa',
  surface: '#ffffff',
  border: '#e5e7eb',
  text: '#0a0e14',
  textMuted: '#4b5563',
  accentSoft: '#eef2ff',
  dangerSoft: '#fee2e2',
  warningSoft: '#fef3c7',
  successSoft: '#dcfce7',
  fieldBg: '#f5f7fa',   // instead of #eef1f6
  fieldLabel: '#6b7280',
}

const DARK_PALETTE = {
  bg: '#0f172a',
  surface: '#1e293b',
  border: '#2d3748',
  text: '#e2e8f0',
  textMuted: '#94a3b8',
  accentSoft: 'rgba(79,70,229,0.22)',
  dangerSoft: 'rgba(239,68,68,0.18)',
  warningSoft: 'rgba(245,158,11,0.18)',
  successSoft: 'rgba(22,163,74,0.18)',
  fieldBg: 'rgba(255,255,255,0.06)',
  fieldLabel: '#93a3b8',
}


// Mutated in place (not reassigned) by applyTheme() so every page/component that
// reads `colors.xxx` or one of the shared style objects below picks up the new
// palette on next render — see applyTheme() for why this must stay a mutation.
export const colors = {
  ...LIGHT_PALETTE,
  accent: '#4f46e5',
  danger: '#ef4444',
  warning: '#f59e0b',
  success: '#16a34a',
  purple: '#7c3aed',
  blue: '#2563eb',
  teal: '#0d9488',
  sidebar: 'linear-gradient(175deg, #1a0f42 0%, #2a1260 45%, #102840 100%)',
  sidebarActive: 'rgba(139,92,246,0.28)',
}

export const statusColor = (status?: string): { color: string; bg: string } => {
  const s = (status || '').toLowerCase()
  if (['approved', 'active', 'present', 'submitted', 'paid', 'selected', 'accepted'].includes(s)) {
    return { color: colors.success, bg: colors.successSoft }
  }
  if (['rejected', 'cancelled', 'absent', 'inactive'].includes(s)) {
    return { color: colors.danger, bg: colors.dangerSoft }
  }
  if (['open', 'draft', 'pending', 'on leave', 'half day'].includes(s)) {
    return { color: colors.warning, bg: colors.warningSoft }
  }
  return { color: colors.textMuted, bg: '#eef0ef' }
}

// ── Row action icon buttons (View / Edit / Delete) — matches Sidrah's common.tsx ──
const EyeIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
  </svg>
)
const PencilIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
)
const TrashIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6M14 11v6" /><path d="M9 6V4h6v2" />
  </svg>
)

interface RowActionsProps {
  onView?: () => void
  onEdit?: () => void
  onDelete?: () => void
}

export function RowActions({ onView, onEdit, onDelete }: RowActionsProps) {
  const [confirmDelete, setConfirmDelete] = useState(false)

  const btn = (bg: string, color: string, handler: (() => void) | undefined, icon: React.ReactNode, title: string) =>
    handler ? (
      <button
        key={title}
        onClick={(e) => { e.stopPropagation(); handler() }}
        title={title}
        style={{ width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', border: 'none', cursor: 'pointer', background: bg, color, flexShrink: 0, transition: 'opacity 0.15s' }}
        onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.opacity = '0.75')}
        onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.opacity = '1')}
      >
        {icon}
      </button>
    ) : null

  const handleDelete = onDelete
    ? () => {
        if (confirmDelete) {
          setConfirmDelete(false)
          onDelete()
        } else {
          setConfirmDelete(true)
        }
      }
    : undefined

  return (
    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
      {btn('#e0f7fa', '#0891b2', onView, <EyeIcon />, 'View')}
      {btn('#dcfce7', '#16a34a', onEdit, <PencilIcon />, 'Edit')}
      {onDelete && (
        <button
          onClick={(e) => { e.stopPropagation(); handleDelete?.() }}
          title={confirmDelete ? 'Click again to confirm delete' : 'Delete'}
          style={{
            minWidth: 32,
            height: 32,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: confirmDelete ? 8 : '50%',
            padding: confirmDelete ? '0 8px' : 0,
            border: 'none',
            cursor: 'pointer',
            background: confirmDelete ? '#ef4444' : '#fee2e2',
            color: confirmDelete ? 'white' : '#ef4444',
            flexShrink: 0,
            fontSize: confirmDelete ? 11 : 14,
            fontWeight: 700,
            transition: 'all 0.15s',
            gap: 4,
          }}
          onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.opacity = '0.8')}
          onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.opacity = '1')}
          onBlur={() => setConfirmDelete(false)}
        >
          {confirmDelete ? '✓ Sure?' : <TrashIcon />}
        </button>
      )}
    </div>
  )
}

export const card: CSSProperties = {
  background: colors.surface,
  border: `1px solid ${colors.border}`,
  borderRadius: 10,
  padding: 20,
  color: colors.text,
}

export const inp: CSSProperties = {
  width: '100%',
  padding: '9px 11px',
  borderRadius: 7,
  border: `1px solid ${colors.border}`,
  fontSize: 14,
  color: colors.text,
  background: colors.surface,
  outline: 'none',
  boxSizing: 'border-box',
}

// Uniform height for every form control (text, number, date, select, link picker, checkbox
// box) so mixed field types in one FieldGrid row all align — native selects/date inputs
// otherwise render taller than plain text inputs.
export const CONTROL_H = 38

export const lbl: CSSProperties = {
  display: 'block',
  fontSize: 12.5,
  fontWeight: 600,
  color: colors.textMuted,
  marginBottom: 6,
}

export const btnPrimary: CSSProperties = {
  padding: '9px 18px',
  borderRadius: 7,
  border: 'none',
  background: colors.accent,
  color: '#fff',
  fontSize: 14,
  fontWeight: 600,
  cursor: 'pointer',
}

export const btnSecondary: CSSProperties = {
  padding: '9px 18px',
  borderRadius: 7,
  border: `1px solid ${colors.border}`,
  background: colors.surface,
  color: colors.text,
  fontSize: 14,
  fontWeight: 600,
  cursor: 'pointer',
}

export const btnDanger: CSSProperties = {
  ...btnSecondary,
  color: colors.danger,
  borderColor: colors.dangerSoft,
}

export function StatusBadge({ status }: { status?: string }) {
  // No status → render nothing at all, not an empty pill.
  if (!status) return null
  const { color, bg } = statusColor(status)
  return (
    <span
      style={{
        color,
        background: bg,
        padding: '3px 10px',
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 600,
        whiteSpace: 'nowrap',
      }}
    >
      {status || ''}
    </span>
  )
}

export function EmptyState({ text }: { text: string }) {
  return (
    <div style={{ padding: '40px 0', textAlign: 'center', color: colors.textMuted, fontSize: 14 }}>
      {text}
    </div>
  )
}

export function Loading() {
  return (
    <div style={{ padding: '40px 0', textAlign: 'center', color: colors.textMuted, fontSize: 14 }}>
      Loading…
    </div>
  )
}

export const tableWrap: CSSProperties = {
  overflowX: 'auto',
  border: `1px solid ${colors.border}`,
  borderRadius: 10,
  background: colors.surface,
}

export const table: CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
  fontSize: 13.5,
}

export const th: CSSProperties = {
  textAlign: 'left',
  padding: '11px 14px',
  fontSize: 12,
  fontWeight: 700,
  color: colors.textMuted,
  textTransform: 'uppercase',
  letterSpacing: 0.3,
  borderBottom: `1px solid ${colors.border}`,
  whiteSpace: 'nowrap',
}

export const td: CSSProperties = {
  padding: '11px 14px',
  borderBottom: `1px solid ${colors.border}`,
  color: colors.text,
  verticalAlign: 'middle',
}

// Switches the whole app's theme by mutating `colors` and the derived style
// consts above in place — every page reads these same object references at
// render time (as `style={{ ...card }}` / `colors.bg` etc.), so no page file needs
// touching for a dark-mode toggle to reach it.
// IMPORTANT: never render these shared mutable objects directly as `style={{ ...inp }}` — always
// spread a copy (`style={{ ...inp }}`). React's DEVELOPMENT build calls Object.freeze() on
// any object passed as a style prop (to catch style-mutation bugs), which permanently
// freezes the shared const itself — and the next applyTheme() render then crashes the whole
// app with "Cannot assign to read only property". Production React doesn't freeze, which is
// why this class of bug shows up only against the dev server and passes tsc/build cleanly.
export function applyTheme(dark: boolean) {
  Object.assign(colors, dark ? DARK_PALETTE : LIGHT_PALETTE)
  Object.assign(card, { background: colors.surface, border: `1px solid ${colors.border}`, color: colors.text })
  Object.assign(inp, { border: `1px solid ${colors.border}`, color: colors.text, background: colors.surface })
  Object.assign(lbl, { color: colors.textMuted })
  Object.assign(btnSecondary, { border: `1px solid ${colors.border}`, background: colors.surface, color: colors.text })
  Object.assign(btnDanger, { color: colors.danger, borderColor: colors.dangerSoft })
  Object.assign(tableWrap, { border: `1px solid ${colors.border}`, background: colors.surface })
  Object.assign(th, { color: colors.textMuted, borderBottom: `1px solid ${colors.border}` })
  Object.assign(td, { borderBottom: `1px solid ${colors.border}`, color: colors.text })
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
  // index.css hardcodes a light background/text color on <body> (outside React's tree, so
  // no component re-render ever touches it) — without this, dark mode leaves body's text
  // color stuck near-black, and since not every element sets an explicit `color`, inherited
  // text goes near-invisible on the new dark background. This was the "toggling dark mode
  // goes blank" bug.
  document.body.style.background = colors.bg
  document.body.style.color = colors.text
}

// ── Shared form-page building blocks (View/Edit/Create pages navigated to
// from a list, replacing the old popup-modal pattern) ──────────────────────
export function Field({ label, value }: { label: string; value?: string | number | null }) {
  const empty = value === null || value === undefined || value === ''
  return (
    <div>
      <div style={{ fontSize: 12.5, fontWeight: 600, color: colors.text, marginBottom: 5 }}>{label}</div>
      <div
        style={{
          background: colors.fieldBg,
          border: `1px solid ${colors.border}`,
          borderRadius: 7,
          padding: '7px 12px',
          fontSize: 14,
          fontWeight: 500,
          color: colors.text,
          // minHeight (not a locked height) so a long value can wrap taller instead of
          // clipping, while single-line values still align with the 38px input controls.
          minHeight: CONTROL_H,
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
          overflowWrap: 'anywhere',
        }}
      >
        {/* Blank (not an em-dash) when the field has no value — the box itself already
            communicates "empty", and a dash reads as literal data in exports/screenshots. */}
        {empty ? ' ' : value}
      </div>
    </div>
  )
}

/** Options may be plain strings, or `{value, label}` pairs where the stored value differs
 * from what's shown (report Month filters store 1–12 but display "Jan"–"Dec"). */
export type SelectOption = string | { value: string | number; label: string }

export function EditField({
  label,
  value,
  onChange,
  type = 'text',
  options,
  disabled,
  reqd,
  hint,
  step,
}: {
  label: string
  value?: string | number | null
  onChange: (v: string) => void
  type?: string
  options?: SelectOption[]
  disabled?: boolean
  reqd?: boolean
  hint?: string
  step?: string
}) {
  const boxInp: CSSProperties = { ...inp, border: 'none', background: 'transparent', padding: '0 10px', height: CONTROL_H }
  return (
    <div>
      <label style={{ ...lbl, color: colors.text, marginBottom: 6 }}>
        {label}
        {reqd && <span style={{ color: colors.danger }}> *</span>}
      </label>
      <div
        style={{
          background: colors.fieldBg,
          border: `1px solid ${colors.border}`,
          borderRadius: 8,
        }}
      >
        {options ? (
          <select style={boxInp} value={value ?? ''} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
            {options.map((o) => {
              const val = typeof o === 'string' ? o : String(o.value)
              const text = typeof o === 'string' ? o || 'Select…' : o.label
              return (
                <option key={val} value={val}>
                  {text}
                </option>
              )
            })}
          </select>
        ) : (
          <input
            style={boxInp}
            type={type}
            step={step}
            value={value ?? ''}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
          />
        )}
      </div>
      {hint && <div style={{ fontSize: 11.5, color: colors.textMuted, marginTop: 6 }}>{hint}</div>}
    </div>
  )
}

/** A Frappe "Section Break" — groups the fields under it the way the Desk form does, so a
 * long doctype (Employee has 9 tabs' worth of fields) stays navigable instead of becoming
 * one flat wall of inputs. Collapsible, and collapsed by default for secondary sections. */
export function FormSection({
  title,
  children,
  collapsed: initialCollapsed = false,
  hint,
}: {
  title: string
  children: React.ReactNode
  collapsed?: boolean
  hint?: string
}) {
  const [collapsed, setCollapsed] = useState(initialCollapsed)
  // The whole section — header AND fields — lives inside one white surface card, so gray
  // field boxes sit on a white card on the gray page (matching the reference app), instead
  // of white-ish boxes floating directly on the gray page background.
  return (
    <div
      style={{
        marginBottom: 18,
        background: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: 10,
        overflow: 'hidden',
      }}
    >
      <div
        onClick={() => setCollapsed((c) => !c)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          cursor: 'pointer',
          padding: '10px 16px',
          background: colors.accentSoft,
          color: colors.accent,
          fontSize: 13,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: 0.4,
          userSelect: 'none',
        }}
      >
        <span style={{ fontSize: 11, transform: collapsed ? 'rotate(-90deg)' : 'none', transition: 'transform 0.15s' }}>
          ▼
        </span>
        {title}
        {hint && (
          <span style={{ marginLeft: 'auto', fontWeight: 500, textTransform: 'none', letterSpacing: 0, fontSize: 12, opacity: 0.85 }}>
            {hint}
          </span>
        )}
      </div>
      {!collapsed && (
        <div style={{ padding: 16 }}>
          <FieldGrid>{children}</FieldGrid>
        </div>
      )}
    </div>
  )
}

/** The responsive column grid every form section uses. */
export function FieldGrid({ children, min = 240 }: { children: React.ReactNode; min?: number }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(${min}px, 1fr))`, gap: 14, alignItems: 'start' }}>
      {children}
    </div>
  )
}

// const fieldBox: CSSProperties = { borderRadius: 10, padding: '12px 16px' }
const fieldBox: CSSProperties = {
  borderRadius: 8,
  padding: '12px 16px',
  border: `1px solid ${colors.border}`,
}

/** A Check field. Shares the same label-above-box shape as `Field`/`EditField` (label
 * line, then a `colors.fieldBg` rounded box below it) so it keeps consistent vertical
 * rhythm when it sits next to them in the same `FieldGrid` row — previously this rendered
 * as a single flat box with the checkbox+label side by side inside it, which was visibly
 * shorter than neighboring fields and looked disconnected from the row. The whole thing is
 * one `<label>` so clicking the label text (above the box) still toggles the checkbox. */
export function CheckField({
  label,
  value,
  onChange,
  disabled,
  reqd,
  hint,
}: {
  label: string
  value?: number | boolean | null
  onChange: (v: number) => void
  disabled?: boolean
  reqd?: boolean
  hint?: string
}) {
  const checked = !!Number(value || 0)
  return (
    <label style={{ display: 'block', cursor: disabled ? 'default' : 'pointer' }}>
      <div style={{ ...lbl, color: colors.text, marginBottom: 6 }}>
        {label}
        {reqd && <span style={{ color: colors.danger }}> *</span>}
      </div>
      <div
        style={{
          background: colors.fieldBg,
          border: `1px solid ${colors.border}`,
          borderRadius: 7,
          padding: '0 12px',
          height: CONTROL_H,
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked ? 1 : 0)}
          style={{ width: 16, height: 16, accentColor: colors.accent, cursor: disabled ? 'default' : 'pointer', flexShrink: 0 }}
        />
      </div>
      {hint && <div style={{ fontSize: 11.5, color: colors.textMuted, marginTop: 6 }}>{hint}</div>}
    </label>
  )
}

/** A multi-line (Small Text / Text Editor) field. */
export function TextAreaField({
  label,
  value,
  onChange,
  rows = 3,
  disabled,
}: {
  label: string
  value?: string | null
  onChange: (v: string) => void
  rows?: number
  disabled?: boolean
}) {
  return (
    <div style={{ gridColumn: '1 / -1' }}>
      <label style={{ ...lbl, color: colors.text, marginBottom: 6 }}>{label}</label>
      <div style={{ ...fieldBox, background: colors.fieldBg, padding: 0 }}>
        <textarea
          style={{ ...inp, border: 'none', background: 'transparent', resize: 'vertical', fontFamily: 'inherit', padding: '9px 10px' }}
          rows={rows}
          value={value ?? ''}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </div>
  )
}

// Cached across every `LinkField` instance for the session — the quick-create allowlist is
// effectively static server config, and every Link field on a form would otherwise re-fetch
// it independently the moment it mounts.
let quickCreateDoctypesPromise: Promise<Record<string, QuickCreateConfig>> | null = null
function loadQuickCreateDoctypes(): Promise<Record<string, QuickCreateConfig>> {
  if (!quickCreateDoctypesPromise) {
    quickCreateDoctypesPromise = getQuickCreateDoctypes().catch(() => ({}) as Record<string, QuickCreateConfig>)
  }
  return quickCreateDoctypesPromise
}

/** A Link field: a `<select>` whose options are fetched from `hr.api.get_link_options`, so
 * the dropdown shows the human-readable label (employee name, user full name) while
 * submitting the docname. `EditField`'s `options` prop only takes a flat string array with
 * no separate label, which is what made earlier pickers display raw IDs.
 *
 * For doctypes the server allows quick-creating (`hr.api.QUICK_CREATE_DOCTYPES` — simple
 * master data such as Shift Location or Department), this also renders a "+" button that
 * opens a small "Create New <Doctype>" dialog, so a form never has to be abandoned for Desk
 * just because a Link target doctype happens to have zero records yet. This is automatic,
 * not opt-in — every `LinkField` call site gets it for free once its `doctype` qualifies. */
export function LinkField({
  label,
  value,
  onChange,
  doctype,
  filters,
  disabled,
  reqd,
  extraOptions,
}: {
  label: string
  value?: string | null
  onChange: (v: string) => void
  doctype: string
  filters?: Record<string, any>
  disabled?: boolean
  reqd?: boolean
  /** Values that must stay selectable even if the option query doesn't return them —
   * e.g. the doc's current value when it points at an Inactive record. */
  extraOptions?: (string | null | undefined)[]
}) {
  const [options, setOptions] = useState<LinkOption[]>([])
  const [failed, setFailed] = useState(false)
  const [quickCreateConfig, setQuickCreateConfig] = useState<QuickCreateConfig | null>(null)
  const [creating, setCreating] = useState(false)
  const filterKey = JSON.stringify(filters || {})

  function reload() {
    setFailed(false)
    return getLinkOptions(doctype, filters)
      .then((o) => setOptions(o))
      .catch(() => setFailed(true))
  }

  useEffect(() => {
    let live = true
    setFailed(false)
    getLinkOptions(doctype, filters)
      .then((o) => live && setOptions(o))
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [doctype, filterKey])

  useEffect(() => {
    let live = true
    loadQuickCreateDoctypes().then((map) => live && setQuickCreateConfig(map[doctype] || null))
    return () => {
      live = false
    }
  }, [doctype])

  const known = new Set(options.map((o) => o.value))
  const orphans = (extraOptions || []).concat(value ? [value] : []).filter((v): v is string => !!v && !known.has(v))

  return (
    <div>
      <label style={{ ...lbl, color: colors.text, marginBottom: 6 }}>
        {label}
        {reqd && <span style={{ color: colors.danger }}> *</span>}
      </label>
      <div style={{ display: 'flex', gap: 8, alignItems: 'stretch' }}>
        <div style={{ ...fieldBox, background: colors.fieldBg, padding: 0, flex: 1, minWidth: 0 }}>
          <select
            style={{ ...inp, border: 'none', background: 'transparent', padding: '0 10px', height: CONTROL_H }}
            value={value ?? ''}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
          >
            <option value="">{failed ? 'Unavailable' : `Select ${label}`}</option>
            {[...new Set(orphans)].map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        {quickCreateConfig && !disabled && (
          <button
            type="button"
            title={`Create New ${doctype}`}
            onClick={() => setCreating(true)}
            style={{
              width: 38,
              flexShrink: 0,
              border: `1px solid ${colors.border}`,
              borderRadius: 8,
              background: colors.fieldBg,
              color: colors.accent,
              fontSize: 18,
              fontWeight: 700,
              cursor: 'pointer',
              lineHeight: 1,
            }}
          >
            +
          </button>
        )}
      </div>
      {creating && quickCreateConfig && (
        <QuickCreateModal
          doctype={doctype}
          extraLinks={quickCreateConfig.extra_links || []}
          onCancel={() => setCreating(false)}
          onCreated={async (name) => {
            setCreating(false)
            onChange(name)
            await reload()
          }}
        />
      )}
    </div>
  )
}

/** One extra required Link picker inside the quick-create dialog (e.g. Department's
 * Company and Organization on this site) — options come through the same
 * `get_link_options` endpoint the full-size `LinkField` uses. Auto-picks the only option
 * when there is exactly one, so the common single-company case needs no extra click. */
function QuickCreateExtraSelect({
  label,
  doctype,
  value,
  onChange,
}: {
  label: string
  doctype: string
  value: string
  onChange: (v: string) => void
}) {
  const [options, setOptions] = useState<LinkOption[]>([])

  useEffect(() => {
    let live = true
    getLinkOptions(doctype)
      .then((o) => {
        if (!live) return
        setOptions(o)
        if (o.length === 1) onChange(o[0].value)
      })
      .catch(() => {})
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctype])

  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ ...lbl, color: colors.text, marginBottom: 6 }}>
        {label}
        <span style={{ color: colors.danger }}> *</span>
      </label>
      <div style={{ background: colors.fieldBg, border: `1px solid ${colors.border}`, borderRadius: 8 }}>
        <select
          style={{ ...inp, border: 'none', background: 'transparent', padding: '0 10px', height: CONTROL_H }}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">{`Select ${label}`}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

/** Small centered-overlay dialog behind `LinkField`'s "+ Create New <Doctype>" button —
 * mirrors the overlay/dialog pattern already used elsewhere in the app (e.g. the Users
 * page's "Set Password" dialog), so it reads as a native part of the app rather than a
 * one-off popup, and no new dependency was needed to build it. Doctypes whose server
 * config declares `extra_links` (Department: Company + Organization) get one required
 * picker per extra field. */
function QuickCreateModal({
  doctype,
  extraLinks,
  onCancel,
  onCreated,
}: {
  doctype: string
  extraLinks: { fieldname: string; doctype: string; label: string }[]
  onCancel: () => void
  onCreated: (name: string) => void
}) {
  const [value, setValue] = useState('')
  const [extra, setExtra] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const extrasComplete = extraLinks.every((l) => extra[l.fieldname])

  async function create() {
    if (!value.trim() || !extrasComplete || saving) return
    setSaving(true)
    setError('')
    try {
      const name = await quickCreateLink(doctype, value.trim(), extraLinks.length ? extra : undefined)
      onCreated(name)
    } catch (e) {
      setError(e instanceof Error ? e.message : `Failed to create ${doctype}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15,23,42,0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
      onClick={onCancel}
    >
      <div
        style={{
          background: colors.surface,
          color: colors.text,
          borderRadius: 12,
          width: 380,
          maxWidth: '92vw',
          padding: 24,
          boxShadow: '0 12px 40px rgba(0,0,0,0.25)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Create New {doctype}</div>
        <label style={{ ...lbl, color: colors.text, marginBottom: 6 }}>{doctype} Name</label>
        <div
          style={{
            background: colors.fieldBg,
            border: `1px solid ${colors.border}`,
            borderRadius: 8,
            marginBottom: error ? 8 : 18,
          }}
        >
          <input
            style={{ ...inp, border: 'none', background: 'transparent', padding: '8px 10px' }}
            value={value}
            autoFocus
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') create()
            }}
          />
        </div>
        {extraLinks.map((l) => (
          <QuickCreateExtraSelect
            key={l.fieldname}
            label={l.label}
            doctype={l.doctype}
            value={extra[l.fieldname] || ''}
            onChange={(v) => setExtra((e) => ({ ...e, [l.fieldname]: v }))}
          />
        ))}
        {error && <div style={{ fontSize: 12.5, color: colors.danger, marginBottom: 18 }}>{error}</div>}
        <div style={{ display: 'flex', gap: 10 }}>
          <button style={{ ...btnPrimary }} disabled={saving || !value.trim() || !extrasComplete} onClick={create}>
            {saving ? 'Creating…' : 'Create'}
          </button>
          <button style={{ ...btnSecondary }} onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

/** View-mode counterpart of CheckField. */
export function CheckDisplay({ label, value }: { label: string; value?: number | boolean | null }) {
  return <Field label={label} value={Number(value || 0) ? 'Yes' : 'No'} />
}

export function FormPageHeader({
  backLabel = '← Back',
  onBack,
  canEdit,
  editing,
  onEdit,
  onCancelEdit,
  onSave,
  saving,
}: {
  backLabel?: string
  onBack: () => void
  canEdit?: boolean
  editing?: boolean
  onEdit?: () => void
  onCancelEdit?: () => void
  onSave?: () => void
  saving?: boolean
}) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
      <button style={{ ...btnSecondary }} onClick={onBack}>
        {backLabel}
      </button>
      {canEdit && !editing && onEdit && (
        <button style={{ ...btnPrimary }} onClick={onEdit}>
          Edit
        </button>
      )}
      {editing && (
        <div style={{ display: 'flex', gap: 8 }}>
          <button style={{ ...btnSecondary }} onClick={onCancelEdit}>
            Cancel
          </button>
          <button style={{ ...btnPrimary }} disabled={saving} onClick={onSave}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      )}
    </div>
  )
}
