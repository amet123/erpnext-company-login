import json

import frappe
from frappe import _
from frappe.utils import cint, floor, flt, today


def whitelabel_patch():
	# delete erpnext welcome page
	frappe.delete_doc_if_exists("Page", "welcome-to-erpnext", force=1)
	# update Welcome Blog Post
	if frappe.db.exists("Blog Post", "Welcome"):
		frappe.db.set_value("Blog Post", "Welcome", "content", "")
	update_field_label()
	if cint(get_frappe_version()) >= 13 and not frappe.db.get_single_value(
		"Whitelabel Setting", "ignore_onboard_whitelabel"
	):
		update_onboard_details()
		frappe.db.set_single_value("System Settings", "disable_system_update_notification", 1)
		frappe.db.set_single_value("System Settings", "disable_change_log_notification", 1)


def update_field_label():
	"""Update label of section break in employee doctype"""
	frappe.db.sql(
		"""Update `tabDocField` set label='ERP' where fieldname='erpnext_user' and parent='Employee'"""
	)


def get_frappe_version():
	return frappe.db.get_value("Installed Application", {"app_name": "frappe"}, "app_version").split(".")[0]


def update_onboard_details():
	"""Disable onboarding in System Settings"""
	frappe.db.set_single_value("System Settings", "enable_onboarding", 0)


def boot_session(bootinfo):
	"""boot session - send website info if guest"""
	if frappe.session["user"] != "Guest":
		bootinfo.whitelabel_setting = frappe.get_doc("Whitelabel Setting", "Whitelabel Setting")
		# Expose selected company from session data to the desk boot
		selected = frappe.session.get("data", {}).get("selected_company")
		if selected:
			bootinfo.selected_company = selected


@frappe.whitelist()
def ignore_update_popup():
	if not frappe.db.get_single_value("Whitelabel Setting", "disable_new_update_popup"):
		show_update_popup_update()


@frappe.whitelist()
def show_update_popup_update():
	# Disable all system update and change log notifications by default
	return


# ---------------------------------------------------------------------------
# Company Login
# ---------------------------------------------------------------------------

@frappe.whitelist(allow_guest=True)
def get_companies():
	"""Return list of active companies for the login page dropdown."""
	companies = frappe.get_all(
		"Company",
		filters={"is_group": 0},
		fields=["name", "company_name", "abbr"],
		order_by="company_name asc",
	)
	return companies


def on_session_creation(login_manager):
	"""
	Frappe hook: fires after a new session is created (post-login).
	Reads the 'company' field submitted with the login form, validates
	the user is authorised for that company, then stores it in session data.
	"""
	company = frappe.form_dict.get("company", "").strip()
	if not company:
		return

	# Verify the company exists
	if not frappe.db.exists("Company", company):
		frappe.throw(_("Invalid company selected."), frappe.AuthenticationError)

	# Check whether this user is allowed to access the selected company.
	# System Manager and Administrator have unrestricted access.
	user = frappe.session.user
	roles = frappe.get_roles(user)
	if "System Manager" not in roles and user != "Administrator":
		# Check UserPermission restrictions for the Company doctype
		restricted = frappe.db.get_all(
			"User Permission",
			filters={
				"user": user,
				"allow": "Company",
				"is_default": 0,
			},
			pluck="for_value",
		)
		# If company-level permissions are defined, enforce them
		if restricted and company not in restricted:
			# Also check default permission
			default_perm = frappe.db.get_value(
				"User Permission",
				{"user": user, "allow": "Company", "is_default": 1},
				"for_value",
			)
			if default_perm and company != default_perm:
				frappe.throw(
					_("You are not authorised to access {0}.").format(company),
					frappe.AuthenticationError,
				)

	# Store selected company in persistent session data
	if frappe.local.session_obj:
		frappe.session.data["selected_company"] = company
		frappe.local.session_obj.update(force=True)
