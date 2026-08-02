"""HR & Payroll report catalogue for the React SPA.

Frappe Desk builds a report's filter form from that report's `.js` file
(`frappe.query_reports["<name>"].filters`). That file is browser-side JavaScript full of
callbacks — `get_query`, `on_change`, `formatter`, and an `onload` that back-fills the Year
dropdown over a `frappe.call` — so it can neither be evaluated nor reliably parsed on the
server. The SPA therefore needs its own declaration of what filters each report takes, and
that is all REPORT_CATALOGUE below is: a Python mirror of each report's JS filter list.

Only the *filter metadata* is mirrored. Running a report always goes through Frappe's own
engine (`Report.get_data()` -> `frappe.desk.query_report.run()`), so no report's actual
calculation is duplicated here and the figures always match what Desk shows.

Reports with `is_standard = "No"` (authored in the Desk UI, filters stored in the
`Report Filter` child table) are read straight from the database instead — for those there is
nothing to mirror, so they show up automatically without needing an entry below.
"""

import frappe
from frappe.utils import add_months, cint, get_first_day, get_last_day, getdate, nowdate

# Modules whose reports this app surfaces. "HR App" is this app's own module, holding the
# four Desk-authored reports that mirror the SPA dashboard charts.
HR_REPORT_MODULES = ("HR", "Payroll", "HR App")

MONTHS = [
	{"value": 1, "label": "Jan"},
	{"value": 2, "label": "Feb"},
	{"value": 3, "label": "Mar"},
	{"value": 4, "label": "Apr"},
	{"value": 5, "label": "May"},
	{"value": 6, "label": "June"},
	{"value": 7, "label": "July"},
	{"value": 8, "label": "Aug"},
	{"value": 9, "label": "Sep"},
	{"value": 10, "label": "Oct"},
	{"value": 11, "label": "Nov"},
	{"value": 12, "label": "Dec"},
]
MONTH_ABBRS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
EMPLOYEE_STATUS = ["", "Active", "Inactive", "Suspended", "Left"]


# ── filter-spec shorthands ───────────────────────────────────────────────────────────


def _f(fieldname, label, fieldtype, **kw):
	spec = {"fieldname": fieldname, "label": label, "fieldtype": fieldtype}
	spec.update(kw)
	return spec


def _company(reqd=1):
	return _f("company", "Company", "Link", options="Company", default="@company", reqd=reqd)


def _employee(label="Employee", fieldname="employee"):
	return _f(fieldname, label, "Link", options="Employee")


def _department():
	return _f("department", "Department", "Link", options="Department")


def _designation():
	return _f("designation", "Designation", "Link", options="Designation")


def _branch():
	return _f("branch", "Branch", "Link", options="Branch")


def _date(fieldname, label, default=None, reqd=0):
	return _f(fieldname, label, "Date", default=default, reqd=reqd)


def _emp_status(fieldname="employee_status"):
	return _f(fieldname, "Employee Status", "Select", options=EMPLOYEE_STATUS, default="Active")


def _month(reqd=0):
	return _f("month", "Month", "Select", options=MONTHS, default="@month_num", reqd=reqd)


def _year(reqd=0, source="@payroll_years"):
	return _f("year", "Year", "Select", options=source, default="@current_year", reqd=reqd)


# The shared filter set behind hrms.salary_slip_deductions_report_filters — four payroll
# reports extend it wholesale and declare nothing of their own.
def _salary_deduction_filters():
	return [_company(), _month(reqd=1), _year(reqd=1), _department(), _branch()]


# ── the catalogue ────────────────────────────────────────────────────────────────────
# `group` only drives how the SPA groups the report list in the sidebar/landing page.

REPORT_CATALOGUE = {
	# ── Attendance & Shift ──
	"Monthly Attendance Sheet": {
		"group": "Attendance & Shift",
		"description": "Day-by-day attendance grid for a month or date range, optionally summarised.",
		"filters": [
			_f(
				"filter_based_on",
				"Filter Based On",
				"Select",
				options=["Month", "Date Range"],
				default="Month",
				reqd=1,
			),
			_month(),
			_year(source="@attendance_years"),
			_date("start_date", "Start Date"),
			_date("end_date", "End Date"),
			_employee(),
			_company(),
			_department(),
			_branch(),
			_f("group_by", "Group By", "Select", options=["", "Branch", "Grade", "Department", "Designation"]),
			_f("include_company_descendants", "Include Company Descendants", "Check", default=1),
			_f("summarized_view", "Summarized View", "Check", default=0),
		],
	},
	"Shift Attendance": {
		"group": "Attendance & Shift",
		"description": "Attendance with shift timings, check-in/out, late entry and early exit.",
		"filters": [
			_date("from_date", "From Date", default="@month_start", reqd=1),
			_date("to_date", "To Date", default="@month_end", reqd=1),
			_employee(),
			_f("shift", "Shift Type", "Link", options="Shift Type"),
			_department(),
			_company(),
			_f("late_entry", "Late Entry", "Check"),
			_f("early_exit", "Early Exit", "Check"),
			_f("consider_grace_period", "Consider Grace Period", "Check", default=1),
			_f("include_attendance_without_checkins", "Include Attendance Without Checkins", "Check", default=0),
		],
	},
	"Employees working on a holiday": {
		"group": "Attendance & Shift",
		"description": "Employees who have attendance marked on a day in their holiday list.",
		"filters": [
			_date("from_date", "From Date", default="@year_start", reqd=1),
			_date("to_date", "To Date", default="@year_end", reqd=1),
			_f("holiday_list", "Holiday List", "Link", options="Holiday List"),
			_department(),
			_company(),
		],
	},
	# ── Leaves ──
	"Employee Leave Balance": {
		"group": "Leaves",
		"description": "Opening balance, leaves taken and closing balance per employee and leave type.",
		"filters": [
			_date("from_date", "From Date", default="@year_start", reqd=1),
			_date("to_date", "To Date", default="@year_end", reqd=1),
			_company(reqd=0),
			_department(),
			_employee(),
			_emp_status(),
			_f("consolidate_leave_types", "Consolidate Leave Types", "Check", default=1),
		],
	},
	"Employee Leave Balance Summary": {
		"group": "Leaves",
		"description": "One row per employee with the remaining balance of every leave type as at a date.",
		"filters": [
			_date("date", "Date", default="@today", reqd=1),
			_company(),
			_employee(),
			_department(),
			_emp_status(),
		],
	},
	"Leave Ledger": {
		"group": "Leaves",
		"description": "Every leave ledger entry — allocations, applications and encashments.",
		"filters": [
			_date("from_date", "From Date", default="@year_start", reqd=1),
			_date("to_date", "To Date", default="@year_end", reqd=1),
			_f("leave_type", "Leave Type", "Link", options="Leave Type"),
			_employee(),
			_emp_status("status"),
			_department(),
			_f(
				"transaction_type",
				"Transaction Type",
				"Select",
				options=["", "Leave Allocation", "Leave Application", "Leave Encashment"],
			),
			_f("transaction_name", "Transaction Name", "Data"),
		],
	},
	# ── Employee ──
	"Employee Information": {
		"group": "Employee",
		"description": "The full employee master list — a Report Builder view over the Employee doctype.",
		"filters": [],
	},
	"Employee Analytics": {
		"group": "Employee",
		"description": "Headcount grouped by branch, grade, department, designation or employment type.",
		"filters": [
			_company(),
			_f(
				"parameter",
				"Parameter",
				"Select",
				options=["Branch", "Grade", "Department", "Designation", "Employment Type"],
				default="Department",
				reqd=1,
			),
		],
	},
	"Employee Birthday": {
		"group": "Employee",
		"description": "Employees with a birthday in the selected month.",
		"filters": [
			_f("month", "Month", "Select", options=MONTH_ABBRS, default="@month_abbr"),
			_company(reqd=0),
		],
	},
	"Employee Exits": {
		"group": "Employee",
		"description": "Resignations and exits with interview status, final decision and pending steps.",
		"filters": [
			_date("from_date", "From Date", default="@months_ago:12"),
			_date("to_date", "To Date", default="@today"),
			_company(reqd=0),
			_department(),
			_designation(),
			_employee(),
			_employee("Reports To", "reports_to"),
			_f("interview_status", "Interview Status", "Select", options=["", "Pending", "Scheduled", "Completed"]),
			_f("final_decision", "Final Decision", "Select", options=["", "Employee Retained", "Exit Confirmed"]),
			_f("exit_interview_pending", "Exit Interview Pending", "Check"),
			_f("questionnaire_pending", "Questionnaire Pending", "Check"),
			_f("fnf_pending", "FnF Pending", "Check"),
		],
	},
	# ── Recruitment ──
	"Recruitment Analytics": {
		"group": "Recruitment",
		"description": "Staffing plan vs. actual hiring progress per designation as at a date.",
		"filters": [_company(), _date("on_date", "On Date", default="@today", reqd=1)],
	},
	# ── Performance ──
	"Appraisal Overview": {
		"group": "Performance",
		"description": "Appraisal scores per employee across a cycle, broken down by KRA.",
		"filters": [
			_company(),
			_f("appraisal_cycle", "Appraisal Cycle", "Link", options="Appraisal Cycle"),
			_employee(),
			_department(),
			_designation(),
		],
	},
	# ── Expense Claims ──
	"Unpaid Expense Claim": {
		"group": "Expense Claims",
		"description": "Approved expense claims that have not been paid yet.",
		"filters": [_employee()],
	},
	"Employee Advance Summary": {
		"group": "Expense Claims",
		"description": "Employee advances with paid, claimed and returned amounts.",
		"filters": [
			_employee(),
			_date("from_date", "From Date", default="@fy_start"),
			_date("to_date", "To Date", default="@today"),
			_company(),
			_f("status", "Status", "Select", options=["", "Draft", "Paid", "Unpaid", "Claimed", "Cancelled"]),
		],
	},
	# ── Payroll ──
	"Salary Register": {
		"group": "Payroll",
		"description": "Every salary slip in the period with all earning and deduction components.",
		"filters": [
			_date("from_date", "From Date", default="@months_ago:1", reqd=1),
			_date("to_date", "To Date", default="@today", reqd=1),
			_f("currency", "Currency", "Link", options="Currency", default="@currency"),
			_employee(),
			_company(),
			_f("docstatus", "Document Status", "Select", options=["Draft", "Submitted", "Cancelled"], default="Submitted"),
			_department(),
			_designation(),
			_branch(),
		],
	},
	"Income Tax Computation": {
		"group": "Payroll",
		"description": "Taxable income, exemptions and computed tax per employee for a payroll period.",
		"filters": [
			_company(),
			_f("payroll_period", "Payroll Period", "Link", options="Payroll Period", reqd=1),
			_employee(),
			_department(),
			_emp_status(),
			_f("consider_tax_exemption_declaration", "Consider Tax Exemption Declaration", "Check"),
		],
	},
	"Income Tax Deductions": {
		"group": "Payroll",
		"description": "Income tax deducted per employee for a month.",
		"filters": _salary_deduction_filters(),
	},
	"Professional Tax Deductions": {
		"group": "Payroll",
		"description": "Professional tax deducted per employee for a month.",
		"filters": _salary_deduction_filters(),
	},
	"Provident Fund Deductions": {
		"group": "Payroll",
		"description": "Provident fund contributions per employee for a month.",
		"filters": _salary_deduction_filters(),
	},
	"Salary Payments Based On Payment Mode": {
		"group": "Payroll",
		"description": "Net pay totalled by payment mode (bank, cash, cheque) for a month.",
		"filters": _salary_deduction_filters(),
	},
	"Salary Payments via ECS": {
		"group": "Payroll",
		"description": "Bank details and net pay per employee, for an ECS/bank upload file.",
		"filters": _salary_deduction_filters(),
	},
	"Bank Remittance": {
		"group": "Payroll",
		"description": "Payment entries generated from payroll, for a bank remittance advice.",
		"filters": [_company(), _date("from_date", "From Date"), _date("to_date", "To Date")],
	},
	# ── Timesheet & Other ──
	"Employee Hours Utilization Based On Timesheet": {
		"group": "Other",
		"description": "Billed vs. non-billed vs. untracked hours per employee, from timesheets.",
		"filters": [
			_company(),
			_date("from_date", "From Date", default="@months_ago:1", reqd=1),
			_date("to_date", "To Date", default="@today", reqd=1),
			_employee(),
			_department(),
			_f("project", "Project", "Link", options="Project"),
		],
	},
	"Project Profitability": {
		"group": "Other",
		"description": "Timesheet cost vs. billed amount per project and employee.",
		"filters": [
			_company(),
			_date("start_date", "Start Date", default="@months_ago:1", reqd=1),
			_date("end_date", "End Date", default="@today", reqd=1),
			_f("customer", "Customer", "Link", options="Customer"),
			_employee(),
			_f("project", "Project", "Link", options="Project"),
		],
	},
	"Vehicle Expenses": {
		"group": "Other",
		"description": "Fuel and service expenses per vehicle over a fiscal year or date range.",
		"filters": [
			_f(
				"filter_based_on",
				"Filter Based On",
				"Select",
				options=["Fiscal Year", "Date Range"],
				default="Fiscal Year",
				reqd=1,
			),
			_f("fiscal_year", "Fiscal Year", "Link", options="Fiscal Year", default="@fiscal_year"),
			_date("from_date", "From Date", default="@months_ago:12"),
			_date("to_date", "To Date", default="@today"),
			_f("vehicle", "Vehicle", "Link", options="Vehicle"),
			_employee(),
		],
	},
	"Daily Work Summary Replies": {
		"group": "Other",
		"description": "Replies employees sent to the daily work summary email.",
		"filters": [
			_f("group", "Daily Work Summary Group", "Link", options="Daily Work Summary Group", reqd=1),
			_date("from_date", "From Date", default="@months_ago:1", reqd=1),
			_date("to_date", "To Date", default="@today", reqd=1),
		],
	},
}

# Reports we deliberately do not surface, with the reason. Kept explicit so the SPA's list
# is never silently shorter than Desk's without a stated cause.
EXCLUDED_REPORTS = {}


# ── default-token resolution ─────────────────────────────────────────────────────────


def _default_company():
	return (
		frappe.defaults.get_user_default("Company")
		or frappe.db.get_single_value("Global Defaults", "default_company")
		or frappe.db.get_value("Company", {}, "name")
	)


def _fiscal_year():
	try:
		from erpnext.accounts.utils import get_fiscal_year

		return get_fiscal_year(nowdate(), as_dict=True)
	except Exception:
		return None


def _resolve_default(token):
	"""Turns an `@token` default into a concrete value. Desk computes these in the browser
	(`frappe.datetime.month_start()`, `frappe.defaults.get_user_default("Company")`, ...);
	the SPA gets them pre-computed so a report can run the moment it is opened."""
	if not isinstance(token, str) or not token.startswith("@"):
		return token

	name, _, arg = token[1:].partition(":")
	today = getdate(nowdate())

	if name == "today":
		return nowdate()
	if name == "month_start":
		return str(get_first_day(today))
	if name == "month_end":
		return str(get_last_day(today))
	if name == "year_start":
		return f"{today.year}-01-01"
	if name == "year_end":
		return f"{today.year}-12-31"
	if name == "months_ago":
		return str(add_months(today, -cint(arg or 1)))
	if name == "month_num":
		return today.month
	if name == "month_abbr":
		return MONTH_ABBRS[today.month - 1]
	if name == "current_year":
		return str(today.year)
	if name == "company":
		return _default_company()
	if name == "currency":
		company = _default_company()
		return (company and frappe.db.get_value("Company", company, "default_currency")) or None
	if name == "fiscal_year":
		fy = _fiscal_year()
		return fy and fy.name
	if name == "fy_start":
		fy = _fiscal_year()
		return str(fy.year_start_date) if fy else f"{today.year}-01-01"
	return None


def _resolve_options(options):
	"""Year dropdowns are populated in Desk by the report's `onload` hook calling back into
	Python; those same functions are called directly here."""
	if options == "@attendance_years":
		from hrms.hr.report.monthly_attendance_sheet.monthly_attendance_sheet import get_attendance_years

		return [y for y in (get_attendance_years() or "").split("\n") if y]
	if options == "@payroll_years":
		from hrms.payroll.report.provident_fund_deductions.provident_fund_deductions import get_years

		return [y for y in (get_years() or "").split("\n") if y]
	return options


def _hydrate_filters(specs):
	"""Copies each spec and swaps `@token` defaults/options for real values."""
	out = []
	for spec in specs:
		f = dict(spec)
		if "default" in f:
			f["default"] = _resolve_default(f["default"])
		if isinstance(f.get("options"), str) and f["options"].startswith("@"):
			f["options"] = _resolve_options(f["options"])
		out.append(f)
	return out


def _db_filters(report_name):
	"""Filters for a Desk-authored (`is_standard = "No"`) report, read from its
	`Report Filter` child table — nothing to mirror in Python for these."""
	rows = frappe.get_all(
		"Report Filter",
		filters={"parent": report_name, "parenttype": "Report"},
		fields=["fieldname", "label", "fieldtype", "options", "default"],
		order_by="idx asc",
	)
	specs = []
	for r in rows:
		spec = {"fieldname": r.fieldname, "label": r.label or r.fieldname, "fieldtype": r.fieldtype}
		if r.options:
			spec["options"] = r.options if r.fieldtype == "Link" else [o for o in r.options.split("\n")]
		if r.default not in (None, ""):
			spec["default"] = r.default
		specs.append(spec)
	return specs


# ── whitelisted endpoints ────────────────────────────────────────────────────────────


@frappe.whitelist()
def get_hr_reports():
	"""Every HR/Payroll report the *current user* is allowed to run, with its filter
	definitions, grouped for the SPA's Reports section.

	Permission is Frappe's own `Report.is_permitted()` (the report's `Has Role` table), so an
	Employee-only user sees exactly the subset Desk would show them — no separate rule here.
	"""
	reports = frappe.get_all(
		"Report",
		filters={"module": ("in", HR_REPORT_MODULES), "disabled": 0},
		fields=["name", "report_type", "ref_doctype", "module", "is_standard"],
		order_by="name asc",
		ignore_permissions=True,
	)

	out = []
	for r in reports:
		if r.name in EXCLUDED_REPORTS:
			continue
		if not frappe.get_cached_doc("Report", r.name).is_permitted():
			continue

		entry = REPORT_CATALOGUE.get(r.name)
		if entry:
			filters = _hydrate_filters(entry["filters"])
			group = entry["group"]
			description = entry.get("description")
		elif r.is_standard == "No":
			filters = _hydrate_filters(_db_filters(r.name))
			group = "HR App"
			description = f"Custom report on {r.ref_doctype}, editable in Desk."
		else:
			# A standard report that exists in this bench but has no mirrored filter spec:
			# still offer it (many run fine with no filters) rather than hiding it.
			filters = []
			group = "Other"
			description = None

		out.append(
			{
				"name": r.name,
				"report_type": r.report_type,
				"ref_doctype": r.ref_doctype,
				"module": r.module,
				"is_standard": r.is_standard,
				"group": group,
				"description": description,
				"filters": filters,
			}
		)
	return out


@frappe.whitelist()
def run_hr_report(report_name: str, filters=None):
	"""Runs a report through Frappe's real engine and returns it in a shape a plain HTML
	table can render: normalised column dicts plus rows as flat lists aligned to them.

	Script reports return rows as either dicts or lists depending on the report, and columns
	as either dicts or `"Label:Fieldtype/Options:width"` strings — `Report.get_data()`
	normalises the columns, and the row flattening below normalises the rest.
	"""
	if isinstance(filters, str):
		filters = frappe.parse_json(filters) or {}
	filters = filters or {}

	report = frappe.get_doc("Report", report_name)
	if report.module not in HR_REPORT_MODULES:
		frappe.throw(f"{report_name} is not an HR report")
	if not report.is_permitted():
		frappe.throw(f"You are not permitted to run {report_name}", frappe.PermissionError)

	# Blank strings mean "no filter" in Desk; passing them through makes reports that build
	# SQL conditions from `filters.get(x)` filter on the empty string instead.
	filters = {k: v for k, v in filters.items() if v not in (None, "")}

	columns, result = report.get_data(
		filters=filters,
		ignore_prepared_report=True,
		are_default_filters=False,
	)

	cols = []
	for c in columns:
		c = frappe._dict(c) if isinstance(c, dict) else frappe._dict(label=str(c), fieldname=str(c))
		cols.append(
			{
				"fieldname": c.get("fieldname") or c.get("label"),
				"label": c.get("label") or c.get("fieldname"),
				"fieldtype": c.get("fieldtype") or "Data",
				"options": c.get("options"),
				"width": c.get("width"),
			}
		)

	rows = []
	for row in result or []:
		if isinstance(row, dict):
			rows.append([row.get(c["fieldname"]) for c in cols])
		elif isinstance(row, (list, tuple)):
			rows.append(list(row) + [None] * (len(cols) - len(row)))
		else:
			rows.append([row] + [None] * (len(cols) - 1))

	return {"columns": cols, "rows": rows, "total": len(rows)}
