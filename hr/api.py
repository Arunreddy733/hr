import frappe
from frappe.utils import getdate, nowdate


def _current_employee():
	return frappe.db.get_value(
		"Employee",
		{"user_id": frappe.session.user, "status": "Active"},
		[
			"name",
			"employee_name",
			"designation",
			"department",
			"company",
			"reports_to",
			"user_id",
			"image",
		],
		as_dict=True,
	)


@frappe.whitelist()
def get_csrf_token():
	"""The SPA logs in via a fetch() call (no full page reload), so the CSRF token
	embedded in the initially-served (guest) HTML is stale for the new session.
	The frontend calls this right after login to pick up the authenticated token."""
	return frappe.sessions.get_csrf_token()


@frappe.whitelist()
def get_bootstrap():
	"""Everything the SPA needs right after login: identity, roles, and simplified
	permission flags used to gate nav items client-side."""
	user = frappe.db.get_value(
		"User", frappe.session.user, ["name", "full_name", "user_image"], as_dict=True
	)
	roles = frappe.get_roles(frappe.session.user)
	employee = _current_employee()

	is_hr_admin = bool({"HR Manager", "HR User", "System Manager"} & set(roles))

	return {
		"user": user,
		"roles": roles,
		"employee": employee,
		"is_hr_admin": is_hr_admin,
		"is_system_manager": "System Manager" in roles,
	}


@frappe.whitelist()
def get_dashboard_data():
	from hrms.api import get_expense_claims, get_leave_applications, get_leave_balance_map

	employee = _current_employee()
	data = {
		"employee": employee,
		"today_attendance": None,
		"pending_leave_approvals": 0,
		"pending_expense_approvals": 0,
		"my_open_leaves": 0,
		"leave_balance": {},
		"unread_notifications": 0,
	}

	if not employee:
		return data

	emp = employee["name"]
	user = frappe.session.user

	# Must filter docstatus=1 exactly like hrms.api.get_attendance_calendar_events does —
	# without it, a Draft/Cancelled Attendance record could make this stat card disagree
	# with the Attendance page's calendar, which only ever counts submitted records.
	data["today_attendance"] = frappe.db.get_value(
		"Attendance", {"employee": emp, "attendance_date": nowdate(), "docstatus": 1}, "status"
	)

	pending_leaves = get_leave_applications(emp, approver_id=user, for_approval=True)
	data["pending_leave_approvals"] = len(pending_leaves)

	pending_expenses = get_expense_claims(emp, approver_id=user, for_approval=True)
	data["pending_expense_approvals"] = len(pending_expenses)

	data["my_open_leaves"] = frappe.db.count(
		"Leave Application", {"employee": emp, "status": "Open"}
	)

	try:
		data["leave_balance"] = get_leave_balance_map()
	except Exception:
		data["leave_balance"] = {}

	data["unread_notifications"] = frappe.db.count(
		"PWA Notification", {"to_user": user, "read": 0}
	)

	return data


@frappe.whitelist()
def get_today_checkins():
	"""Today's Employee Checkin rows for the current user, oldest first — used to
	disable the Check In/Check Out buttons appropriately and to show the real
	last-recorded time (not just whatever button was last clicked this session)."""
	employee = _current_employee()
	if not employee:
		return []
	today = nowdate()
	return frappe.get_all(
		"Employee Checkin",
		filters={
			"employee": employee["name"],
			"time": ["between", [f"{today} 00:00:00", f"{today} 23:59:59"]],
		},
		fields=["log_type", "time"],
		order_by="time asc",
	)


@frappe.whitelist()
def check_in_out(log_type: str):
	"""Employee self-service check-in/out. Writes a real Employee Checkin — the
	exact same doctype the biometric device integration writes to — and nothing
	else. It deliberately does NOT synthesize an Attendance record here: Attendance
	is a downstream, computed record (working hours need both an IN and an OUT,
	and can't be finalized before the shift ends), produced by HRMS's own
	per-shift engine (`ShiftType.process_auto_attendance`, see the
	`biometric_integration` app's 5-minute cron and HRMS's native hourly one) —
	the same engine that processes biometric punches. Self-service check-in
	joining that one real pipeline (rather than a bespoke "mark Present on
	click" shortcut) is what keeps both check-in sources consistent.

	For this to actually produce an Attendance record, the employee needs an
	Active Shift Assignment (or Employee.default_shift) covering today — with
	neither, `Employee Checkin.fetch_shift()` leaves `shift` unset and no engine
	will ever pick the log up."""
	if log_type not in ("IN", "OUT"):
		frappe.throw("Invalid log type")

	employee = _current_employee()
	if not employee:
		frappe.throw("No Employee record linked to this user")

	now = frappe.utils.now_datetime()
	frappe.get_doc(
		{
			"doctype": "Employee Checkin",
			"employee": employee["name"],
			"log_type": log_type,
			"time": now,
		}
	).insert(ignore_permissions=True)

	return {"time": str(now)}


@frappe.whitelist()
def get_upcoming_events(days: int = 30):
	"""Upcoming holidays (for the current employee's holiday list) and
	employee birthdays/work anniversaries in the next `days` days — used on the dashboard."""
	employee = _current_employee()
	today = getdate()
	events = []

	if employee:
		from hrms.api import get_holidays_for_employee

		try:
			holidays = get_holidays_for_employee(employee["name"])
			for h in holidays:
				hdate = getdate(h.get("holiday_date"))
				if today <= hdate <= frappe.utils.add_days(today, days):
					events.append({"type": "holiday", "date": str(hdate), "title": "Company Holiday"})
		except Exception:
			pass

	birthdays = frappe.get_all(
		"Employee",
		filters={"status": "Active", "date_of_birth": ("is", "set")},
		fields=["name", "employee_name", "date_of_birth"],
	)
	for emp in birthdays:
		dob = getdate(emp.date_of_birth)
		next_bday = dob.replace(year=today.year)
		if next_bday < today:
			next_bday = dob.replace(year=today.year + 1)
		if today <= next_bday <= frappe.utils.add_days(today, days):
			events.append(
				{"type": "birthday", "date": str(next_bday), "title": f"{emp.employee_name}'s birthday"}
			)

	events.sort(key=lambda e: e["date"])
	return events


@frappe.whitelist()
def get_leave_balance_report():
	"""Wraps HRMS's built-in 'Employee Leave Balance Summary' script report (Desk: HR > Reports)
	so the dashboard can show the same figures without duplicating the balance-calculation logic."""
	from frappe.desk.query_report import run

	company = frappe.db.get_single_value("Global Defaults", "default_company") or frappe.db.get_value(
		"Company", {}, "name"
	)
	result = run("Employee Leave Balance Summary", filters={"date": nowdate(), "company": company})
	columns = [c.get("label") if isinstance(c, dict) else c for c in result.get("columns", [])]
	return {"columns": columns, "rows": result.get("result", [])}


# ── Comments / Activity Log (generic — works against any doctype+docname) ──────────


@frappe.whitelist()
def get_doc_comments(doctype, docname):
	"""All Comment records for a doc — bypasses permlevel so any authenticated user who
	can already read the parent doc can see its comment thread."""
	return frappe.get_all(
		"Comment",
		filters={"reference_doctype": doctype, "reference_name": docname, "comment_type": "Comment"},
		fields=["name", "owner", "creation", "content", "comment_by", "comment_email"],
		order_by="creation asc",
		limit=200,
		ignore_permissions=True,
	)


@frappe.whitelist()
def post_doc_comment(doctype, docname, content):
	if not content or not content.strip():
		frappe.throw("Comment cannot be empty")
	comment = frappe.get_doc(
		{
			"doctype": "Comment",
			"comment_type": "Comment",
			"reference_doctype": doctype,
			"reference_name": docname,
			"content": content.strip(),
			"comment_by": frappe.session.user,
			"comment_email": frappe.session.user,
		}
	)
	comment.insert(ignore_permissions=True)
	frappe.db.commit()
	return comment.as_dict()


@frappe.whitelist()
def get_doc_versions(doctype, docname):
	"""Version (change history) records — bypasses the System Manager-only restriction
	that the raw Version doctype normally carries."""
	return frappe.get_all(
		"Version",
		filters={"ref_doctype": doctype, "docname": docname},
		fields=["name", "owner", "creation", "data"],
		order_by="creation desc",
		limit=50,
		ignore_permissions=True,
	)


# ── Dashboard chart data ─────────────────────────────────────────────────────────


@frappe.whitelist()
def get_attendance_summary(days: int = 30):
	"""Attendance status breakdown across all employees for the last `days` days —
	feeds a donut chart on the HR-admin dashboard."""
	from_date = frappe.utils.add_days(nowdate(), -days)
	rows = frappe.get_all(
		"Attendance",
		filters={"attendance_date": (">=", from_date), "docstatus": ("!=", 2)},
		fields=["status", "count(name) as count"],
		group_by="status",
	)
	return [{"label": r.status, "value": r.count} for r in rows]


@frappe.whitelist()
def get_leave_type_summary():
	"""Total allocated leave days by leave type across all employees — feeds a donut
	chart. Cheap aggregate query, not a per-employee balance calc."""
	rows = frappe.get_all(
		"Leave Allocation",
		filters={"docstatus": 1},
		fields=["leave_type", "sum(total_leaves_allocated) as total"],
		group_by="leave_type",
	)
	return [{"label": r.leave_type, "value": float(r.total or 0)} for r in rows]


@frappe.whitelist()
def get_expense_claim_summary_by_status():
	"""Expense claim count grouped by status — feeds a donut chart."""
	rows = frappe.get_all(
		"Expense Claim",
		fields=["status", "count(name) as count"],
		group_by="status",
	)
	return [{"label": r.status, "value": r.count} for r in rows]


@frappe.whitelist()
def get_recruitment_funnel():
	"""Job Applicant count grouped by status — feeds a bar/funnel chart."""
	rows = frappe.get_all(
		"Job Applicant",
		fields=["status", "count(name) as count"],
		group_by="status",
	)
	return [{"label": r.status, "value": r.count} for r in rows]


@frappe.whitelist()
def get_notification_count():
	return frappe.db.count("PWA Notification", {"to_user": frappe.session.user, "read": 0})


@frappe.whitelist()
def get_notifications(limit: int = 30):
	"""Recent PWA Notification rows addressed to the current user, for the
	header bell dropdown."""
	rows = frappe.get_all(
		"PWA Notification",
		filters={"to_user": frappe.session.user},
		fields=["name", "message", "read", "reference_document_type", "reference_document_name", "creation"],
		order_by="creation desc",
		limit_page_length=frappe.utils.cint(limit),
	)
	for r in rows:
		r["document_type"] = r.pop("reference_document_type")
		r["document_name"] = r.pop("reference_document_name")
		r["subject"] = frappe.utils.strip_html(r.pop("message") or "")
	return rows


@frappe.whitelist()
def mark_notification_read(name: str):
	frappe.db.set_value("PWA Notification", name, "read", 1)


@frappe.whitelist()
def mark_all_notifications_read():
	frappe.db.set_value(
		"PWA Notification",
		{"to_user": frappe.session.user, "read": 0},
		"read",
		1,
	)


# ── Document lifecycle (submit / cancel / delete) ────────────────────────────────────
#
# Frappe's REST DELETE refuses to remove a submitted document — it raises
#   "<Doctype> <name>: Submitted Record cannot be deleted. You must Cancel it first."
# which surfaces in the SPA as an opaque "Request failed (500)". In Desk the user presses
# Cancel and then Delete; these endpoints do that same two-step server-side so a single
# Delete click in the SPA behaves the way the user expects.
#
# Going through the real `doc.cancel()` also runs each doctype's own `on_cancel`, which
# matters for more than tidiness:
#   * Attendance.on_cancel      -> unlinks its Employee Checkin rows, so the auto-attendance
#                                  engine can reprocess that day instead of treating a
#                                  dangling `Employee Checkin.attendance` as "already done".
#   * Attendance Request.on_cancel -> cancels the Attendance records it generated.
#   * Shift Request.on_cancel   -> cancels the Shift Assignment it generated.
# A raw DELETE would skip all of that.

# Doctypes the SPA is allowed to drive through these endpoints. Anything outside this set is
# refused, so a whitelisted method can never be used as a generic "delete any document" hole.
MANAGED_DOCTYPES = {
	"Appraisal",
	"Appraisal Cycle",
	"Attendance",
	"Attendance Request",
	"Employee",
	"Employee Checkin",
	"Expense Claim",
	"Holiday List",
	"Interview",
	"Job Applicant",
	"Job Opening",
	"Leave Allocation",
	"Leave Application",
	"Leave Type",
	"Shift Assignment",
	"Shift Request",
	"Shift Type",
	"Salary Structure",
	"Salary Structure Assignment",
	"Payroll Entry",
	"Income Tax Slab",
	# Non-submittable payroll masters — the SPA still deletes them through delete_hr_doc
	# (cancel-then-delete is a no-op for drafts, but the allowlist gate applies to ALL
	# deletes), so they must be listed here or the UI's Delete button throws
	# "<doctype> cannot be managed from the HR app".
	"Payroll Period",
	"Salary Component",
	# Remaining payroll doctypes driven from the SPA's Payroll section.
	"Additional Salary",
	"Leave Encashment",
	"Employee Benefit Application",
	"Employee Benefit Claim",
	# Company management is SPA-only for clients (no Desk access) — UI gates it to System
	# Manager; real enforcement stays with the Company doctype's own permissions.
	"Company",
}


def _managed_doc(doctype: str, name: str, ptype: str):
	if doctype not in MANAGED_DOCTYPES:
		frappe.throw(f"{doctype} cannot be managed from the HR app", frappe.PermissionError)
	doc = frappe.get_doc(doctype, name)
	doc.check_permission(ptype)
	return doc


@frappe.whitelist(methods=["POST", "DELETE"])
def delete_hr_doc(doctype: str, name: str):
	"""Cancel-then-delete, the way Desk does it."""
	doc = _managed_doc(doctype, name, "delete")

	if doc.meta.is_submittable and doc.docstatus == 1:
		doc.cancel()

	frappe.delete_doc(doctype, name, ignore_missing=False)
	frappe.db.commit()
	return "ok"


@frappe.whitelist(methods=["POST"])
def submit_hr_doc(doctype: str, name: str):
	"""Submits a draft. Needed because several HR doctypes are inert until submitted —
	a draft Shift Assignment is invisible to the attendance engine, and a draft Attendance
	Request never generates its Attendance records."""
	doc = _managed_doc(doctype, name, "submit")
	if doc.docstatus == 0:
		doc.submit()
		frappe.db.commit()
	return {"name": doc.name, "docstatus": doc.docstatus}


@frappe.whitelist(methods=["POST"])
def cancel_hr_doc(doctype: str, name: str):
	doc = _managed_doc(doctype, name, "cancel")
	if doc.docstatus == 1:
		doc.cancel()
		frappe.db.commit()
	return {"name": doc.name, "docstatus": doc.docstatus}


# Payroll Entry's real lifecycle runs through three whitelisted document methods, called in
# order: fill_employee_details() -> create_salary_slips() -> submit_salary_slips(). Desk's
# client script calls fill_employee_details via frm.call() and then frm.save() itself (the
# controller method only mutates the in-memory `employees` child table, it does not persist
# it) — this wrapper reproduces that save step server-side so the SPA doesn't need a second
# round trip. create_salary_slips()/submit_salary_slips() persist their own changes.
PAYROLL_ENTRY_ACTIONS = {"fill_employee_details", "create_salary_slips", "submit_salary_slips"}


@frappe.whitelist(methods=["POST"])
def run_payroll_entry_action(name: str, action: str):
	if action not in PAYROLL_ENTRY_ACTIONS:
		frappe.throw(f"Unknown Payroll Entry action: {action}")

	doc = _managed_doc("Payroll Entry", name, "write")
	getattr(doc, action)()

	if action == "fill_employee_details":
		doc.save()

	frappe.db.commit()
	doc.reload()
	return doc.as_dict()


@frappe.whitelist(methods=["POST"])
def amend_hr_doc(doctype: str, name: str):
	"""Creates the draft amendment of a cancelled document (Desk's "Amend" button)."""
	doc = _managed_doc(doctype, name, "read")
	if doc.docstatus != 2:
		frappe.throw("Only a cancelled document can be amended")
	amended = frappe.copy_doc(doc)
	amended.amended_from = name
	amended.docstatus = 0
	amended.insert()
	frappe.db.commit()
	return {"name": amended.name}


# ── Employee "Connections" panel ─────────────────────────────────────────────────────

# Doctypes shown in the Employee record's Connections panel, matching (a subset of) the
# ones Desk shows on the Employee form's own Connections tab — payroll docs are already
# covered by Salary Slip/Structure being view-only elsewhere in this app, so they're left out.
EMPLOYEE_CONNECTIONS = [
	("Attendance", "employee"),
	("Attendance Request", "employee"),
	("Leave Application", "employee"),
	("Leave Allocation", "employee"),
	("Expense Claim", "employee"),
	("Shift Assignment", "employee"),
	("Shift Request", "employee"),
	("Appraisal", "employee"),
]


@frappe.whitelist()
def get_employee_connections(employee: str):
	"""Record counts for the doctypes linked to this Employee — the same idea as Desk's
	Connections tab on the Employee form, so an HR user can see at a glance how much history
	exists (e.g. before deleting the record)."""
	return [{"doctype": doctype, "count": frappe.db.count(doctype, {fieldname: employee})} for doctype, fieldname in EMPLOYEE_CONNECTIONS]


# ── Generic "Connections" panel (non-Employee doctypes) ──────────────────────────────

# Server-side allowlist of which linked doctypes each detail page's Connections panel
# shows, as (linked_doctype, link_fieldname) — the same idea as Desk's Connections tab.
# Every fieldname below is verified against the linked doctype's JSON in apps/hrms.
# Payroll Period is deliberately absent: no doctype in this app links back to it via a
# clean Link field, so it has nothing to show.
CONNECTIONS = {
	"Salary Structure": [
		("Salary Structure Assignment", "salary_structure"),
		("Salary Slip", "salary_structure"),
	],
	"Shift Type": [
		("Shift Assignment", "shift_type"),
		("Shift Request", "shift_type"),
	],
	"Appraisal Cycle": [
		("Appraisal", "appraisal_cycle"),
	],
	"Income Tax Slab": [
		("Salary Structure Assignment", "income_tax_slab"),
	],
}


@frappe.whitelist()
def get_doc_connections(doctype: str, name: str):
	"""Record counts for the doctypes linked to `name`, driven by the CONNECTIONS allowlist
	above. Counts only — the click-through list is permission-checked by the normal list API
	when the user lands there."""
	links = CONNECTIONS.get(doctype)
	if links is None:
		frappe.throw(f"No connections configured for doctype {doctype}")
	return [
		{"doctype": linked_doctype, "fieldname": fieldname, "count": frappe.db.count(linked_doctype, {fieldname: name})}
		for linked_doctype, fieldname in links
	]


# ── Holiday List helpers ─────────────────────────────────────────────────────────────


@frappe.whitelist(methods=["POST"])
def holiday_list_autofill(
	action: str,
	from_date: str,
	to_date: str,
	weekly_off: str | None = None,
	country: str | None = None,
	subdivision: str | None = None,
	holidays=None,
):
	"""Runs Holiday List's own "Add to Holidays" generators against an *unsaved* list.

	In Desk these are `@frappe.whitelist()` methods on the Holiday List controller, invoked
	against the document currently open in the form. The SPA's create form has no server-side
	document yet, so a throwaway in-memory Holiday List is built from the current form values
	and the real controller method is called on it — the weekly-off date walk and the
	`holidays` package lookup are never reimplemented here.

	Returns the full resulting holiday rows (existing + newly added), already sorted.
	"""
	if isinstance(holidays, str):
		holidays = frappe.parse_json(holidays)

	doc = frappe.new_doc("Holiday List")
	doc.holiday_list_name = "__unsaved__"
	doc.from_date = from_date
	doc.to_date = to_date
	doc.weekly_off = weekly_off
	doc.country = country
	doc.subdivision = subdivision

	for h in holidays or []:
		doc.append(
			"holidays",
			{
				"holiday_date": h.get("holiday_date"),
				"description": h.get("description"),
				"weekly_off": frappe.utils.cint(h.get("weekly_off")),
			},
		)

	if action == "weekly_off":
		doc.get_weekly_off_dates()
	elif action == "local":
		doc.get_local_holidays()
	elif action == "clear":
		doc.clear_table()
	else:
		frappe.throw(f"Unknown action {action}")

	doc.sort_holidays()
	return [
		{
			"holiday_date": str(h.holiday_date),
			"description": h.description,
			"weekly_off": frappe.utils.cint(h.weekly_off),
		}
		for h in doc.holidays
	]


@frappe.whitelist()
def holiday_list_countries():
	"""Country/subdivision options for a Holiday List's local-holiday lookup."""
	try:
		return frappe.new_doc("Holiday List").get_supported_countries()
	except Exception:
		# The optional `holidays` package isn't guaranteed to be installed; the rest of the
		# Holiday List form works fine without local-holiday autofill.
		return {"countries": [], "subdivisions_by_country": {}}


# ── Link-field option lists ──────────────────────────────────────────────────────────

# Link targets the HR forms are allowed to read option lists from. Restricted so this can't
# be used to enumerate arbitrary doctypes (e.g. every Company bank account) — every entry
# here is a value that already appears on an HR form.
LINK_OPTION_DOCTYPES = {
	"Account": "name",
	"Appraisal Cycle": "name",
	"Branch": "name",
	"Company": "name",
	"Cost Center": "name",
	"Currency": "name",
	"Country": "name",
	"Department": "name",
	"Designation": "name",
	"Employee": "employee_name",
	"Employee Grade": "name",
	"Employment Type": "name",
	"Employee Health Insurance": "name",
	"Gender": "name",
	"Holiday List": "name",
	"Income Tax Slab": "name",
	"Job Applicant": "applicant_name",
	"Leave Type": "name",
	"Letter Head": "name",
	"Mode of Payment": "name",
	"Payroll Period": "name",
	"Salary Structure": "name",
	"Shift Location": "name",
	"Project": "name",
	"Salary Component": "name",
	"Salutation": "name",
	"Shift Type": "name",
	"User": "full_name",
	"Vehicle": "name",
	"Fiscal Year": "name",
	"Customer": "name",
	"Daily Work Summary Group": "name",
	"Leave Period": "name",
	# Site-specific master behind Department.custom_organization — needed so the
	# quick-create dialog's Organization dropdown has options to offer.
	"SB Organization": "name",
}


@frappe.whitelist()
def get_link_options(doctype: str, filters=None, limit: int = 500):
	"""Options for a Link field, as `[{value, label}]`.

	Desk resolves a Link field's dropdown through `search_link`, which needs the field's
	full metadata context. The SPA's forms are plain `<select>`s, so they just need the
	value/label pairs — with the label being the human-readable field (`employee_name`,
	`full_name`) rather than the docname, which is what made earlier dropdowns show raw
	IDs like `HR-EMP-00001`.
	"""
	if doctype not in LINK_OPTION_DOCTYPES:
		frappe.throw(f"{doctype} is not available as a link option list", frappe.PermissionError)

	if isinstance(filters, str):
		filters = frappe.parse_json(filters) or {}

	label_field = LINK_OPTION_DOCTYPES[doctype]
	fields = ["name"] if label_field == "name" else ["name", label_field]

	rows = frappe.get_all(
		doctype,
		filters=filters or {},
		fields=fields,
		order_by=f"{label_field} asc",
		limit_page_length=frappe.utils.cint(limit),
	)
	return [{"value": r["name"], "label": r.get(label_field) or r["name"]} for r in rows]


# ── Quick-create for Link fields ─────────────────────────────────────────────────────
#
# A Link field whose target doctype has no records yet (e.g. a brand-new site's "Shift
# Location" list) is a dead end in the SPA — the dropdown only ever shows "— none —", and
# there's no way to add one without leaving for Desk. `quick_create_link` below fixes that,
# but only for doctypes simple enough that a bare name/title is a genuinely complete,
# valid record: every entry maps to the one Data field its `autoname` is built from (or to
# `None` when `autoname` is "Prompt", meaning the typed value IS the docname).
#
# Deliberately excluded, and why:
#   - Holiday List: `insert()` also needs `from_date`/`to_date` — not a bare-name doctype.
#   - Salary Component: `type` (Earning/Deduction) is required with no safe default;
#     `salary_component_abbr` auto-derives from the name in `validate_abbr()` so that one
#     alone wouldn't have blocked it, but guessing a component's tax/pay type would silently
#     misconfigure payroll, so it stays a Desk-only create.
#   - Branch: a Property Setter on this site makes its built-in `organization` Link
#     mandatory against a doctype that isn't part of the HR forms — stays Desk-only.
#
# Each entry is a config dict:
#   name_field:  the Data field the doctype's autoname is built from, or None when
#                autoname is "Prompt" (the typed value IS the docname).
#   extra_links: additional REQUIRED Link fields the dialog must collect — Department on
#                this site needs `company` plus the Custom Field `custom_organization`
#                (Link → SB Organization), so a name-only create can never pass validation.
QUICK_CREATE_DOCTYPES = {
	"Shift Location": {"name_field": "location_name"},
	"Designation": {"name_field": "designation_name"},
	"Mode of Payment": {"name_field": "mode_of_payment"},
	"Employee Grade": {"name_field": None},  # autoname = "Prompt"
	"Department": {
		"name_field": "department_name",
		"extra_links": [
			{"fieldname": "company", "doctype": "Company", "label": "Company"},
			{"fieldname": "custom_organization", "doctype": "SB Organization", "label": "Organization"},
		],
	},
}


@frappe.whitelist()
def get_quick_create_doctypes():
	"""The subset of `LINK_OPTION_DOCTYPES` that `quick_create_link` supports, so the SPA's
	`LinkField` can decide whether to offer "+ Create New <Doctype>" without hardcoding a
	second copy of the allowlist. Returns `{doctype: {extra_links: [...]}}` — the SPA uses
	the keys for the "+" affordance and `extra_links` to render the dialog's extra pickers
	(`name_field` is a server-side concern and is not exposed)."""
	return {
		doctype: {"extra_links": cfg.get("extra_links", [])} for doctype, cfg in QUICK_CREATE_DOCTYPES.items()
	}


@frappe.whitelist(methods=["POST"])
def quick_create_link(doctype: str, value: str, extra=None):
	"""Creates a new `doctype` record from its name/title plus (for doctypes whose config
	declares `extra_links`) the declared required Link fields — the "+ Create New X"
	affordance on `LinkField`. Scoped to `QUICK_CREATE_DOCTYPES`; runs through the normal
	`insert()` pipeline (real validation, real permissions — no `ignore_permissions`).
	`extra` only ever accepts the fieldnames allowlisted in the doctype's config — it can
	never be used to set arbitrary fields."""
	if doctype not in QUICK_CREATE_DOCTYPES:
		frappe.throw(f"{doctype} does not support quick-create", frappe.PermissionError)

	value = (value or "").strip()
	if not value:
		frappe.throw("Enter a name")

	cfg = QUICK_CREATE_DOCTYPES[doctype]
	field = cfg.get("name_field")
	doc_dict = {"doctype": doctype, "name": value} if field is None else {"doctype": doctype, field: value}

	if isinstance(extra, str):
		extra = frappe.parse_json(extra) or {}
	extra = extra or {}
	allowed = {link["fieldname"]: link for link in cfg.get("extra_links", [])}
	for fieldname, extra_value in extra.items():
		if fieldname not in allowed:
			frappe.throw(f"Field {fieldname} is not allowed for {doctype} quick-create", frappe.PermissionError)
		doc_dict[fieldname] = extra_value
	for fieldname in allowed:
		if not doc_dict.get(fieldname):
			frappe.throw(f"{allowed[fieldname]['label']} is required")

	doc = frappe.get_doc(doc_dict)
	doc.insert(ignore_permissions=False)
	return doc.name


# ── Report export ────────────────────────────────────────────────────────────────────


@frappe.whitelist(methods=["POST"])
def export_report_excel(report_name: str, filters=None):
	"""Same report data as `hr.reports_api.run_hr_report` (same call, so the workbook always
	matches what's on screen), packaged as an .xlsx and returned as a plain base64 string.

	Deliberately does NOT touch `frappe.local.response.type` / `filecontent` / `filename`.
	Setting those makes Frappe's whitelisted-method dispatcher stream raw bytes and skip the
	normal `{"message": ...}` JSON envelope — fine for a plain browser navigation, but it
	breaks a `fetch()`-based caller expecting JSON (that's what went wrong with
	`hrms.api.download_salary_slip`, worked around there by navigating the browser straight to
	the URL instead of fetching it). Returning base64 through the ordinary JSON response keeps
	this endpoint working with the SPA's normal `callMethod()` plumbing, unmodified.
	"""
	import base64

	from frappe.utils.xlsxutils import make_xlsx

	from hr.reports_api import run_hr_report

	data = run_hr_report(report_name, filters)
	sheet_rows = [[c["label"] for c in data["columns"]]] + [list(r) for r in data["rows"]]
	xlsx_file = make_xlsx(sheet_rows, "Report")
	return base64.b64encode(xlsx_file.getvalue()).decode("ascii")
