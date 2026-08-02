// Single consolidated API client for the HR SPA.
// Talks to Frappe's native REST resource API (/api/resource/<doctype>) for CRUD
// and to whitelisted method endpoints (/api/method/<dotted.path>) for everything else.
// Auth is Frappe's own cookie session (sid), set via /api/method/login.

declare global {
  interface Window {
    csrf_token?: string
    site_name?: string
  }
}

let csrfToken = window.csrf_token || ''

/** Fetches a CSRF token that's guaranteed to belong to the CURRENT session. Uses
 * `cache: 'no-store'` so no intermediary (browser bfcache, dev-tunnel, proxy) can ever
 * serve back a stale token for this GET — that stale-cache path is what causes
 * CSRFTokenError even when the client-side logic re-fetches correctly. */
export async function refreshCsrfToken(): Promise<string> {
  const res = await fetch('/api/method/hr.api.get_csrf_token', {
    credentials: 'include',
    cache: 'no-store',
  })
  const data = await res.json().catch(() => ({}))
  if (data?.message) {
    csrfToken = data.message
  }
  return csrfToken
}

function isCSRFError(status: number, data: any): boolean {
  return status === 400 && (data?.exc_type === 'CSRFTokenError' || /CSRFTokenError/.test(data?.exception || ''))
}

async function doFetch(path: string, options: RequestInit, method: string): Promise<{ res: Response; data: any }> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.headers as Record<string, string>),
  }
  if (method !== 'GET' && csrfToken) {
    headers['X-Frappe-CSRF-Token'] = csrfToken
  }
  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
  }

  const res = await fetch(path, {
    ...options,
    method,
    headers,
    credentials: 'include',
    cache: 'no-store',
  })

  const text = await res.text()
  let data: any = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = text
  }
  return { res, data }
}

async function request(path: string, options: RequestInit = {}): Promise<any> {
  const method = (options.method || 'GET').toUpperCase()
  if (!csrfToken) await refreshCsrfToken()

  let { res, data } = await doFetch(path, options, method)

  // Self-heal: a mismatched/stale CSRF token (session rotated, multi-tab, dev-tunnel
  // caching) shows up as a 400 CSRFTokenError — refresh the token once and retry.
  if (!res.ok && isCSRFError(res.status, data) && method !== 'GET') {
    await refreshCsrfToken()
    ;({ res, data } = await doFetch(path, options, method))
  }

  if (!res.ok) {
    throw new Error(extractErrorMessage(data, res.status))
  }

  return data
}

/** Turns Frappe's raw error response shapes into a single clean, human-readable line —
 * used everywhere instead of surfacing `data.exception`'s dotted Python module path
 * (e.g. "hrms.hr.doctype.shift_request.shift_request.OverlappingShiftRequestError: ...")
 * or a JSON-encoded `_server_messages` blob straight to the user. */
export function extractErrorMessage(data: any, status?: number): string {
  let message: string | undefined

  // Frappe's MandatoryError message is machine-shaped ("[Doctype, name]: field1, field2") —
  // turn it into a plain instruction so every form in the app gets a clear "fill the
  // mandatory fields" popup without per-page validation code.
  if (data?.exc_type === 'MandatoryError' || /MandatoryError/.test(data?.exception || '')) {
    const raw = (typeof data?.exception === 'string' ? data.exception : '') || data?._server_messages || ''
    const fieldsMatch = String(raw).match(/\]\s*:\s*([\w, ]+)/)
    const fields = fieldsMatch
      ? fieldsMatch[1]
          .split(',')
          .map((f: string) => f.trim().replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase()))
          .filter(Boolean)
          .join(', ')
      : ''
    return fields
      ? `Please fill all mandatory fields: ${fields}`
      : 'Please fill all mandatory fields (marked with *).'
  }

  // "Please set the document name" (autoname: Prompt doctypes) — same treatment.
  if (/Please set the document name/i.test(data?.exception || '')) {
    return 'Please fill the Name field — this record needs a name.'
  }

  // frappe.throw()/validation errors land in `_server_messages`: a JSON-encoded array of
  // JSON-encoded {message, title, indicator} objects (or plain strings).
  if (!message && data?._server_messages) {
    try {
      const parsed = JSON.parse(data._server_messages)
      const parts = (Array.isArray(parsed) ? parsed : [parsed]).map((m: any) => {
        try {
          const inner = typeof m === 'string' ? JSON.parse(m) : m
          return typeof inner === 'string' ? inner : inner?.message
        } catch {
          return typeof m === 'string' ? m : undefined
        }
      })
      message = parts.filter(Boolean).join(' ')
    } catch {
      // not JSON — fall through to the other fields
    }
  }

  if (!message && typeof data?.exception === 'string') {
    message = data.exception
  }
  if (!message && typeof data?.message === 'string') {
    message = data.message
  }
  if (!message && data?.message) {
    message = JSON.stringify(data.message)
  }
  if (!message) {
    message = `Request failed${status ? ` (${status})` : ''}`
  }

  // Strip HTML tags Frappe sometimes embeds in messages.
  message = message.replace(/<[^>]*>/g, '')

  // Strip a leading dotted Python exception path, e.g.
  // "hrms.hr.doctype.shift_request.shift_request.OverlappingShiftRequestError: " → "".
  message = message.replace(/^[\w.]+(Error|Exception):\s*/, '')

  message = message.trim()

  if (message.includes('DuplicateEntryError') && message.includes('Appraisal')) {
    return 'An appraisal already exists for this employee in the selected Appraisal Cycle.'
  }

  return message || `Request failed${status ? ` (${status})` : ''}`
}

export async function login(usr: string, pwd: string): Promise<void> {
  const form = new FormData()
  form.append('usr', usr)
  form.append('pwd', pwd)
  const res = await fetch('/api/method/login', {
    method: 'POST',
    credentials: 'include',
    cache: 'no-store',
    body: form,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data?.message || 'Invalid email or password')
  }
  // The SPA logs in via fetch() (no full page reload), so the CSRF token embedded in the
  // initially-served guest HTML is stale for the newly authenticated session — fetch a fresh one.
  await refreshCsrfToken()
}

export async function logout(): Promise<void> {
  await request('/api/method/logout', { method: 'POST' })
}

export async function callMethod(method: string, params: Record<string, any> = {}, httpMethod: 'GET' | 'POST' = 'GET'): Promise<any> {
  if (httpMethod === 'GET') {
    const qs = new URLSearchParams(
      Object.entries(params).reduce((acc, [k, v]) => {
        if (v !== undefined && v !== null) acc[k] = typeof v === 'string' ? v : JSON.stringify(v)
        return acc
      }, {} as Record<string, string>)
    ).toString()
    const data = await request(`/api/method/${method}${qs ? `?${qs}` : ''}`)
    return data?.message
  }
  const data = await request(`/api/method/${method}`, {
    method: 'POST',
    body: JSON.stringify(params),
  })
  return data?.message
}

export interface ListParams {
  fields?: string[]
  filters?: Record<string, any> | any[]
  order_by?: string
  limit_page_length?: number
  limit_start?: number
  /** Required by Frappe's REST API when querying a child-table doctype directly
   * (e.g. "Has Role") — the name of the PARENT DOCTYPE (e.g. "User"), not a document name. */
  parent?: string
}

export async function getList<T = any>(doctype: string, params: ListParams = {}): Promise<T[]> {
  const qs = new URLSearchParams()
  qs.set('fields', JSON.stringify(params.fields || ['name']))
  if (params.filters) qs.set('filters', JSON.stringify(params.filters))
  if (params.order_by) qs.set('order_by', params.order_by)
  qs.set('limit_page_length', String(params.limit_page_length ?? 0))
  if (params.limit_start) qs.set('limit_start', String(params.limit_start))
  if (params.parent) qs.set('parent', params.parent)

  const data = await request(`/api/resource/${encodeURIComponent(doctype)}?${qs.toString()}`)
  return data?.data || []
}

export async function getDoc<T = any>(doctype: string, name: string): Promise<T> {
  const data = await request(`/api/resource/${encodeURIComponent(doctype)}/${encodeURIComponent(name)}`)
  return data?.data
}

export async function insertDoc<T = any>(doctype: string, values: Record<string, any>): Promise<T> {
  const data = await request(`/api/resource/${encodeURIComponent(doctype)}`, {
    method: 'POST',
    body: JSON.stringify(values),
  })
  return data?.data
}

export async function updateDoc<T = any>(doctype: string, name: string, values: Record<string, any>): Promise<T> {
  const data = await request(`/api/resource/${encodeURIComponent(doctype)}/${encodeURIComponent(name)}`, {
    method: 'PUT',
    body: JSON.stringify(values),
  })
  return data?.data
}

/** Submits a draft through the real `doc.submit()` (so `on_submit` runs) rather than by
 * PUT-ing `docstatus: 1`, which bypasses the controller. Several HR doctypes are inert
 * until submitted: a draft Shift Assignment is invisible to the attendance engine, and a
 * draft Attendance Request never generates its Attendance records. */
export async function submitDoc(doctype: string, name: string): Promise<{ name: string; docstatus: number }> {
  return callMethod('hr.api.submit_hr_doc', { doctype, name }, 'POST')
}

export async function cancelDoc(doctype: string, name: string): Promise<{ name: string; docstatus: number }> {
  return callMethod('hr.api.cancel_hr_doc', { doctype, name }, 'POST')
}

export async function amendDoc(doctype: string, name: string): Promise<{ name: string }> {
  return callMethod('hr.api.amend_hr_doc', { doctype, name }, 'POST')
}

/** Routed through `hr.api.delete_hr_doc` rather than a plain REST DELETE, because Frappe
 * refuses to delete a *submitted* document — the raw call fails with "Submitted Record
 * cannot be deleted. You must Cancel it first", which reached the UI as an opaque
 * "Request failed (500)". The endpoint cancels first (running each doctype's real
 * `on_cancel`, which also releases linked Employee Checkins) and then deletes. */
export async function deleteDoc(doctype: string, name: string): Promise<void> {
  await callMethod('hr.api.delete_hr_doc', { doctype, name }, 'POST')
}

export interface UploadedFile {
  name: string
  file_url: string
  file_name: string
  is_private: number
}

/** Uploads a file to Frappe's standard `/api/method/upload_file` endpoint (multipart
 * `FormData`) and attaches it to an EXISTING document — `doctype`/`docname` must already
 * refer to a saved doc, since Frappe's upload handler only checks write-permission and
 * links the resulting File record to it (via `attached_to_doctype/name/field`, plus a
 * timeline comment); it does NOT write `file_url` back onto the target doc's own field.
 * Callers must follow this up with `updateDoc(doctype, name, { [fieldname]: file_url })`
 * to actually populate the Attach field — see DataImportPage/BiometricUploadPage. */
export async function uploadFile(
  doctype: string,
  docname: string,
  fieldname: string,
  file: File,
  isPrivate = true
): Promise<UploadedFile> {
  const form = new FormData()
  form.append('file', file)
  form.append('doctype', doctype)
  form.append('docname', docname)
  form.append('fieldname', fieldname)
  form.append('is_private', isPrivate ? '1' : '0')
  const data = await request('/api/method/upload_file', { method: 'POST', body: form })
  return data?.message
}
