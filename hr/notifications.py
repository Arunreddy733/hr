# PWA Notification triggers for doctypes HRMS's own `PWANotificationsMixin` doesn't cover
# (that mixin only handles Leave Application / Expense Claim / Shift Request). Wired via
# `doc_events` in hooks.py rather than editing the vendored `hrms` app, so these survive a
# `bench update`. Same shape as the mixin: notify the approver/HR team when an employee
# raises a request, notify the employee when it's resolved.
import frappe
from frappe import bold


def _employee_user(employee: str | None) -> str | None:
	if not employee:
		return None
	return frappe.db.get_value("Employee", employee, "user_id", cache=False)


def _hr_manager_users() -> list[str]:
	return frappe.get_all(
		"Has Role",
		filters={"role": "HR Manager", "parenttype": "User"},
		pluck="parent",
	)


def _notify(to_user: str | None, message: str, doctype: str, name: str, from_user: str | None = None):
	from_user = from_user or frappe.session.user
	if not to_user or to_user == from_user:
		return
	notification = frappe.new_doc("PWA Notification")
	notification.from_user = from_user
	notification.to_user = to_user
	notification.message = message
	notification.reference_document_type = doctype
	notification.reference_document_name = name
	notification.insert(ignore_permissions=True)


def _notify_many(to_users: list[str], message: str, doctype: str, name: str, from_user: str | None = None):
	for user in set(to_users or []):
		_notify(user, message, doctype, name, from_user)


def on_attendance_request_created(doc, method=None):
	_notify_many(
		_hr_manager_users(),
		f"{bold(doc.get('employee_name') or doc.employee)} raised a new {bold('Attendance Request')} for approval: {doc.name}",
		doc.doctype,
		doc.name,
		from_user=_employee_user(doc.employee),
	)


def on_attendance_request_resolved(doc, method=None):
	status = "Approved" if doc.docstatus == 1 else "Cancelled"
	_notify(
		_employee_user(doc.employee),
		f"{bold('Your')} {bold('Attendance Request')} {doc.name} has been {bold(status)}",
		doc.doctype,
		doc.name,
	)


def on_appraisal_created(doc, method=None):
	_notify(
		_employee_user(doc.employee),
		f"An {bold('Appraisal')} {doc.name} has been created for you ({doc.get('appraisal_cycle') or ''})",
		doc.doctype,
		doc.name,
	)


def on_appraisal_submitted(doc, method=None):
	_notify_many(
		_hr_manager_users(),
		f"{bold(doc.get('employee_name') or doc.employee)} submitted their {bold('Appraisal')} {doc.name} for review",
		doc.doctype,
		doc.name,
		from_user=_employee_user(doc.employee),
	)


def on_shift_assignment_created(doc, method=None):
	_notify(
		_employee_user(doc.employee),
		f"You've been assigned to the {bold(doc.shift_type)} shift starting {bold(str(doc.start_date))} ({doc.name})",
		doc.doctype,
		doc.name,
	)


def on_leave_allocation_submitted(doc, method=None):
	leaves = doc.get("new_leaves_allocated") or doc.get("total_leaves_allocated") or 0
	_notify(
		_employee_user(doc.employee),
		f"You've been allocated {bold('%g' % leaves)} {bold(doc.leave_type)} leaves ({doc.name})",
		doc.doctype,
		doc.name,
	)


def on_salary_slip_submitted(doc, method=None):
	_notify(
		_employee_user(doc.employee),
		f"Your {bold('Salary Slip')} {doc.name} for {bold(str(doc.start_date))}–{bold(str(doc.end_date))} has been generated",
		doc.doctype,
		doc.name,
	)


def on_attendance_submitted(doc, method=None):
	# Only surface the exceptions — notifying every Present day would drown the bell.
	if doc.status not in ("Absent", "Half Day"):
		return
	_notify(
		_employee_user(doc.employee),
		f"You've been marked {bold(doc.status)} on {bold(str(doc.attendance_date))} ({doc.name})",
		doc.doctype,
		doc.name,
	)


def on_job_applicant_status_changed(doc, method=None):
	# `on_update` fires on every save — only notify when the status actually moved
	# (and not on first insert, where "moved to" wouldn't make sense).
	if doc.is_new() or not doc.has_value_changed("status"):
		return
	_notify_many(
		_hr_manager_users(),
		f"Applicant {bold(doc.get('applicant_name') or doc.name)} moved to {bold(doc.status)}",
		doc.doctype,
		doc.name,
	)


def on_interview_scheduled(doc, method=None):
	# `on_update` fires on every save — only notify when the schedule actually changed
	# (or this is the first save), so editing unrelated fields doesn't re-spam interviewers.
	if not (doc.is_new() or doc.has_value_changed("scheduled_on") or doc.has_value_changed("from_time")):
		return
	for row in doc.get("interview_details") or []:
		interviewer_user = row.get("interviewer")
		if interviewer_user:
			_notify(
				interviewer_user,
				f"You've been scheduled as an interviewer for {bold(doc.get('job_applicant') or doc.name)} on {bold(str(doc.get('scheduled_on') or ''))} ({doc.name})",
				doc.doctype,
				doc.name,
			)
