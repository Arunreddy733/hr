app_name = "hr"
app_title = "HR"
app_publisher = "Sidrah Business"
app_description = "Custom HR module frontend for hrms"
app_email = "sspl.3101@gmail.com"
app_license = "mit"

# HR Manager needs real DocType permission on the core "Data Import" doctype to run the
# Employee-Checkin-only Data Import flow (frontend restricts it to that one reference
# doctype, but Frappe's own `form_start_import` checks `check_permission("write")` on the
# Data Import doctype itself before that). Added via Custom DocPerm (the standard way to
# extend a core doctype's permissions from a custom app without touching its own .json) —
# fixture here so this survives a fresh `bench migrate` / site rebuild rather than only
# existing as a one-off DB row from this session.
fixtures = [
	{"doctype": "Custom DocPerm", "filters": [["parent", "=", "Data Import"], ["role", "=", "HR Manager"]]},
	# Several stock doctypes ship with change-tracking off (Payroll Entry, Salary Slip,
	# Expense Claim, Leave Application, ...), which leaves the SPA's Activity Log empty for
	# them — these Property Setters turn `track_changes` on so every doctype the app exposes
	# writes Version records.
	{"doctype": "Property Setter", "filters": [["property", "=", "track_changes"]]},
]

# Apps
# ------------------

# required_apps = []

# Each item in the list will be shown as an app in the apps page
# add_to_apps_screen = [
# 	{
# 		"name": "hr",
# 		"logo": "/assets/hr/logo.png",
# 		"title": "HR",
# 		"route": "/hr",
# 		"has_permission": "hr.api.permission.has_app_permission"
# 	}
# ]

# Includes in <head>
# ------------------

# include js, css files in header of desk.html
# app_include_css = "/assets/hr/css/hr.css"
# app_include_js = "/assets/hr/js/hr.js"

# include js, css files in header of web template
# web_include_css = "/assets/hr/css/hr.css"
# web_include_js = "/assets/hr/js/hr.js"

# include custom scss in every website theme (without file extension ".scss")
# website_theme_scss = "hr/public/scss/website"

# include js, css files in header of web form
# webform_include_js = {"doctype": "public/js/doctype.js"}
# webform_include_css = {"doctype": "public/css/doctype.css"}

# include js in page
# page_js = {"page" : "public/js/file.js"}

# include js in doctype views
# doctype_js = {"doctype" : "public/js/doctype.js"}
# doctype_list_js = {"doctype" : "public/js/doctype_list.js"}
# doctype_tree_js = {"doctype" : "public/js/doctype_tree.js"}
# doctype_calendar_js = {"doctype" : "public/js/doctype_calendar.js"}

# Svg Icons
# ------------------
# include app icons in desk
# app_include_icons = "hr/public/icons.svg"

# Home Pages
# ----------

# application home page (will override Website Settings)
# home_page = "login"

# website user home page (by Role)
# role_home_page = {
# 	"Role": "home_page"
# }

# Website Route Rules
# --------------------
# Serves the React SPA at /hr-app (NOT /hr — that URL is already claimed by
# the hrms app's own "roster" Vue frontend; using /hr here would collide with it).

website_route_rules = [
	{"from_route": "/hr-app", "to_route": "hr_app"},
	{"from_route": "/hr-app/<path:app_path>", "to_route": "hr_app"},
]

# Generators
# ----------

# automatically create page for each record of this doctype
# website_generators = ["Web Page"]

# Jinja
# ----------

# add methods and filters to jinja environment
# jinja = {
# 	"methods": "hr.utils.jinja_methods",
# 	"filters": "hr.utils.jinja_filters"
# }

# Installation
# ------------

# before_install = "hr.install.before_install"
# after_install = "hr.install.after_install"

# Uninstallation
# ------------

# before_uninstall = "hr.uninstall.before_uninstall"
# after_uninstall = "hr.uninstall.after_uninstall"

# Integration Setup
# ------------------
# To set up dependencies/integrations with other apps
# Name of the app being installed is passed as an argument

# before_app_install = "hr.utils.before_app_install"
# after_app_install = "hr.utils.after_app_install"

# Integration Cleanup
# -------------------
# To clean up dependencies/integrations with other apps
# Name of the app being uninstalled is passed as an argument

# before_app_uninstall = "hr.utils.before_app_uninstall"
# after_app_uninstall = "hr.utils.after_app_uninstall"

# Desk Notifications
# ------------------
# See frappe.core.notifications.get_notification_config

# notification_config = "hr.notifications.get_notification_config"

# Permissions
# -----------
# Permissions evaluated in scripted ways

# permission_query_conditions = {
# 	"Event": "frappe.desk.doctype.event.event.get_permission_query_conditions",
# }
#
# has_permission = {
# 	"Event": "frappe.desk.doctype.event.event.has_permission",
# }

# DocType Class
# ---------------
# Override standard doctype classes

# override_doctype_class = {
# 	"ToDo": "custom_app.overrides.CustomToDo"
# }

# Document Events
# ---------------
# Hook on document methods and events

# HRMS's own `PWANotificationsMixin` only wires notification-bell events for Leave
# Application / Expense Claim / Shift Request. These add the same "raised for approval" /
# "resolved" pattern for the doctypes this app's SPA also has an approve/reject or
# create flow for, so every workflow step surfaces a clickable notification.
doc_events = {
	"Attendance Request": {
		"after_insert": "hr.notifications.on_attendance_request_created",
		"on_submit": "hr.notifications.on_attendance_request_resolved",
		"on_cancel": "hr.notifications.on_attendance_request_resolved",
	},
	"Appraisal": {
		"after_insert": "hr.notifications.on_appraisal_created",
		"on_submit": "hr.notifications.on_appraisal_submitted",
	},
	"Shift Assignment": {
		"after_insert": "hr.notifications.on_shift_assignment_created",
	},
	"Interview": {
		"on_update": "hr.notifications.on_interview_scheduled",
	},
	"Leave Allocation": {
		"on_submit": "hr.notifications.on_leave_allocation_submitted",
	},
	"Salary Slip": {
		"on_submit": "hr.notifications.on_salary_slip_submitted",
	},
	"Attendance": {
		"on_submit": "hr.notifications.on_attendance_submitted",
	},
	"Job Applicant": {
		"on_update": "hr.notifications.on_job_applicant_status_changed",
	},
}

# Scheduled Tasks
# ---------------

# scheduler_events = {
# 	"all": [
# 		"hr.tasks.all"
# 	],
# 	"daily": [
# 		"hr.tasks.daily"
# 	],
# 	"hourly": [
# 		"hr.tasks.hourly"
# 	],
# 	"weekly": [
# 		"hr.tasks.weekly"
# 	],
# 	"monthly": [
# 		"hr.tasks.monthly"
# 	],
# }

# Testing
# -------

# before_tests = "hr.install.before_tests"

# Overriding Methods
# ------------------------------
#
# override_whitelisted_methods = {
# 	"frappe.desk.doctype.event.event.get_events": "hr.event.get_events"
# }
#
# each overriding function accepts a `data` argument;
# generated from the base implementation of the doctype dashboard,
# along with any modifications made in other Frappe apps
# override_doctype_dashboards = {
# 	"Task": "hr.task.get_dashboard_data"
# }

# exempt linked doctypes from being automatically cancelled
#
# auto_cancel_exempted_doctypes = ["Auto Repeat"]

# Ignore links to specified DocTypes when deleting documents
# -----------------------------------------------------------

# ignore_links_on_delete = ["Communication", "ToDo"]

# Request Events
# ----------------
# before_request = ["hr.utils.before_request"]
# after_request = ["hr.utils.after_request"]

# Job Events
# ----------
# before_job = ["hr.utils.before_job"]
# after_job = ["hr.utils.after_job"]

# User Data Protection
# --------------------

# user_data_fields = [
# 	{
# 		"doctype": "{doctype_1}",
# 		"filter_by": "{filter_by}",
# 		"redact_fields": ["{field_1}", "{field_2}"],
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_2}",
# 		"filter_by": "{filter_by}",
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_3}",
# 		"strict": False,
# 	},
# 	{
# 		"doctype": "{doctype_4}"
# 	}
# ]

# Authentication and authorization
# --------------------------------

# auth_hooks = [
# 	"hr.auth.validate"
# ]

# Automatically update python controller files with type annotations for this app.
# export_python_type_annotations = True

# default_log_clearing_doctypes = {
# 	"Logging DocType Name": 30  # days to retain logs
# }

