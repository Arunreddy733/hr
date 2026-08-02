// One-shot cross-page handoff used by the Connections panel (components/ConnectionsPanel.tsx).
//
// The SPA has no router state to carry "open this list filtered to X" / "open this create
// form with X preselected" through a navigation, so the panel drops a small JSON payload in
// sessionStorage right before navigating and the target page reads-and-clears it on mount.
// Both keys hold `{ link_fieldname: value }`, e.g. `{ "salary_structure": "SS-0001" }`.

const LIST_PREFILTER_KEY = 'hr_list_prefilter'
const FORM_PREFILL_KEY = 'hr_form_prefill'

function take(key: string): Record<string, string> {
  try {
    const raw = sessionStorage.getItem(key)
    if (!raw) return {}
    // Removal is deferred to a macrotask instead of happening synchronously: these are read
    // from useState initializers, and React StrictMode double-invokes component bodies in
    // dev — a synchronous read-and-clear would hand the value to the first (discarded)
    // invocation and an empty object to the second (kept) one. Both synchronous reads see
    // the value; the key is gone before any later navigation or refresh.
    setTimeout(() => sessionStorage.removeItem(key), 0)
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

/** Read + clear the pending list-page prefilter (set by a Connections row click). */
export const takeListPrefilter = () => take(LIST_PREFILTER_KEY)

/** Read + clear the pending create-form prefill (set by a Connections "+" click). */
export const takeFormPrefill = () => take(FORM_PREFILL_KEY)

export function setListPrefilter(filters: Record<string, string>) {
  try {
    sessionStorage.setItem(LIST_PREFILTER_KEY, JSON.stringify(filters))
  } catch {
    /* sessionStorage unavailable — navigation still works, just unfiltered */
  }
}

export function setFormPrefill(values: Record<string, string>) {
  try {
    sessionStorage.setItem(FORM_PREFILL_KEY, JSON.stringify(values))
  } catch {
    /* ignore */
  }
}
