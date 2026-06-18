$(window).on('load', function() {
    frappe.after_ajax(function () {
        const ws = (frappe.boot && frappe.boot.whitelabel_setting) || {};

        // Help menu: show OR hide based on the setting (previously only ever showed it)
        if (ws.show_help_menu) {
            $('.dropdown-help').attr('style', 'display: block !important');
        } else {
            $('.dropdown-help').attr('style', 'display: none !important');
        }

        if (ws.logo_width) {
            $('.app-logo').css('width', ws.logo_width + 'px');
        }
        if (ws.logo_height) {
            $('.app-logo').css('height', ws.logo_height + 'px');
        }
        if (ws.navbar_background_color) {
            $('.navbar').css('background-color', ws.navbar_background_color);
        }

        // Custom navbar title — style is optional (previously required, so an empty
        // style silently suppressed the title). De-duped so re-renders don't stack it.
        if (ws.custom_navbar_title && !$('#whitelabel-navbar-title').length) {
            const style = (ws.custom_navbar_title_style || '').replace(/\n/g, '');
            $(`<span id="whitelabel-navbar-title" style="${style}" class="hidden-xs hidden-sm">${frappe.utils.escape_html(ws.custom_navbar_title)}</span>`).insertAfter('#navbar-breadcrumbs');
        }

        applyWhitelabelTheme(ws);
    });
});

// Settings-driven desk theme. Everything comes from the Whitelabel Setting single
// doctype (frappe.boot.whitelabel_setting), so an admin recolours the UI from one
// page with no code change and no image rebuild — the values live in the DB.
function applyWhitelabelTheme(ws) {
    if (!ws || !ws.enable_custom_theme) {
        return;
    }
    const root = document.documentElement;
    const setVar = (name, val) => { if (val) root.style.setProperty(name, val); };

    // Core Frappe design tokens — cascade to buttons, links, active states, navbar.
    setVar('--primary-color', ws.primary_color);
    setVar('--brand-color', ws.primary_color);
    setVar('--btn-primary', ws.primary_color);
    setVar('--navbar-bg', ws.navbar_background_color);

    // Surface overrides for things that aren't a single token.
    let css = '';
    if (ws.primary_color) {
        css += `.btn-primary{background-color:${ws.primary_color}!important;border-color:${ws.primary_color}!important;}`;
        css += `a:not(.btn), .text-primary{color:${ws.primary_color};}`;
    }
    if (ws.navbar_text_color) {
        css += `.navbar .nav-link, .navbar .navbar-brand, .navbar .nav-item{color:${ws.navbar_text_color}!important;}`;
        css += `.navbar .nav-link svg, .navbar .navbar-brand svg{stroke:${ws.navbar_text_color}!important;}`;
    }
    if (ws.sidebar_bg_color) {
        css += `.desk-sidebar, .standard-sidebar{background-color:${ws.sidebar_bg_color}!important;}`;
    }
    if (ws.sidebar_text_color) {
        css += `.standard-sidebar-item, .standard-sidebar-label, .sidebar-item-label{color:${ws.sidebar_text_color}!important;}`;
    }

    let style = document.getElementById('whitelabel-theme');
    if (!style) {
        style = document.createElement('style');
        style.id = 'whitelabel-theme';
        document.head.appendChild(style);
    }
    style.textContent = css;
}
