// Company selector on login page — injected via web_include_js
(function () {
    "use strict";

    if (!window.location.pathname.match(/^\/?login\/?$/)) return;

    function fetchCompanies() {
        return fetch("/api/method/whitelabel.api.get_companies", {
            method: "GET",
            headers: {
                Accept: "application/json",
                "X-Frappe-Site-Name": window.location.hostname,
            },
        })
            .then(function (r) { return r.json(); })
            .then(function (data) { return data.message || []; })
            .catch(function () { return []; });
    }

    function buildSelect(companies) {
        var options = companies
            .map(function (c) {
                return (
                    '<option value="' +
                    escHtml(c.name) +
                    '">' +
                    escHtml(c.company_name || c.name) +
                    "</option>"
                );
            })
            .join("");
        return (
            '<div class="form-group" id="cl-company-group" style="margin-top:10px">' +
            '<label class="form-label sr-only" for="login_company">Company</label>' +
            '<div style="position:relative">' +
            '<select id="login_company" class="form-control" required>' +
            '<option value="">— Select Company —</option>' +
            options +
            "</select>" +
            // building icon svg same style as email icon
            '<svg class="field-icon" style="right:10px;top:50%;transform:translateY(-50%);position:absolute;pointer-events:none" width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">' +
            '<path d="M2 4h12v9H2z" stroke="#74808B" stroke-width="1.2" fill="none" stroke-linejoin="round"/>' +
            '<path d="M5 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1" stroke="#74808B" stroke-width="1.2" fill="none"/>' +
            '<path d="M6 8h4M6 10h2" stroke="#74808B" stroke-width="1.2" stroke-linecap="round"/>' +
            "</svg>" +
            "</div>" +
            "</div>"
        );
    }

    function escHtml(str) {
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function injectDropdown(companies) {
        // Find the password field's parent .form-group and insert company above it
        var $pwdGroup = $(".form-login #login_password").closest(".form-group");
        if (!$pwdGroup.length) {
            // Fallback: prepend inside page-card-body
            $(".form-login .page-card-body").prepend(buildSelect(companies));
        } else {
            $pwdGroup.before(buildSelect(companies));
        }
        // Clear invalid state when user changes company
        $("#login_company").on("change", function () {
            $(".page-card-body").removeClass("invalid");
            $(".login-content").removeClass("invalid-login");
        });
    }

    function patchLoginCall() {
        // login.call is defined synchronously in the inline login.js <script> block.
        // We wrap it so company is injected into the POST args.
        if (!window.login || !window.login.call) return;
        var _orig = window.login.call;
        window.login.call = function (args, callback, url) {
            if (args && args.cmd === "login") {
                var co = $("#login_company").val();
                if (!co) {
                    window.login.set_status("Please select a company", "red");
                    $(".login-content").addClass("invalid-login");
                    setTimeout(function () {
                        $(".login-content").removeClass("invalid-login");
                    }, 500);
                    $("#login_company").focus();
                    return Promise.resolve();
                }
                args.company = co;
            }
            return _orig.apply(this, arguments);
        };
    }

    // frappe.ready fires when DOM is ready (jQuery document.ready).
    // By that time, login.js inline script has already defined window.login.
    // Our web_include_js handler registers BEFORE login.js's frappe.ready handler,
    // so we run first — the submit handler in login.bind_events() hasn't fired yet,
    // but login.call is already defined and we can wrap it now.
    frappe.ready(function () {
        fetchCompanies().then(function (companies) {
            if (!companies.length) return;
            injectDropdown(companies);
            // Patch may happen after login.bind_events() runs — that's fine because
            // login.js's submit handler calls window.login.call at invocation time (not bind time).
            patchLoginCall();
            // If login.call isn't defined yet (edge case), wait for it.
            if (!window.login || !window.login.call) {
                var _t = setInterval(function () {
                    if (window.login && window.login.call) {
                        clearInterval(_t);
                        patchLoginCall();
                    }
                }, 30);
            }
        });
    });
})();
