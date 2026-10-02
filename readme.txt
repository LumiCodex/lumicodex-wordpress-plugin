=== LumiCodex Advanced Embed Manager ===
Contributors: lumicodex
Tags: lumicodex, web components, albums, embed, block editor
Requires at least: 5.8
Tested up to: 7.0
Requires PHP: 7.2
Stable tag: 1.1.1
License: GPL-2.0-or-later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Adds LumiCodex admin tools, a published-album picker for the block editor, and frontend support for legacy and modern LumiCodex embeds.

== Description ==

This advanced plugin includes:

* A WordPress admin menu page at LumiCodex that links to, or loads, the hosted LumiCodex admin panel.
* A LumiCodex Album block available from the normal block inserter.
* A visual grid of published albums with cover images and photo counts.
* A live album preview in the editor after selection.
* Conditional frontend loading for CoreUI `lc-*` components, including `lc-embed`.
* Backward-compatible loading for legacy `lc-grid`, `lumicodex-*` components and `[lumicodex_generic_media_view]`.
* A small frontend detector for embeds in custom fields, theme templates, page builders and dynamically inserted content. Component bundles load only when their tags are present.

Add the LumiCodex Album block to a post, choose an album from the visual picker, and publish. The block handles the embed automatically; authors do not need to work with web-component markup or shortcodes. If needed, Choose Connect LumiCodex in the block or plugin page. A hosted LumiCodex popup handles sign-in, account creation, OTP/MFA, and consent. It returns a short-lived PKCE authorization code to this WordPress origin; access and refresh tokens are never placed in URLs or sent through cross-origin messages.

== License Scope ==

The WordPress plugin integration code is licensed under GPL-2.0-or-later.

LumiCodex service APIs, hosted applications, and CDN web components are separate LumiCodex products. They are not licensed under GPL-2.0-or-later unless explicitly stated by LumiCodex.

See `LICENSES.md` for the file-level licensing inventory.

== External Services ==

This plugin connects to LumiCodex services to authenticate users, list albums, upload/manage media, publish albums, and load frontend web components used to render LumiCodex embeds.

The production service URLs are centralized in `lumicodex-advanced.php` and can
be overridden with the documented filters:

* `LCA_LUMICODEX_SITE_URL`
* `LCA_LUMICODEX_TERMS_URL`
* `LCA_LUMICODEX_PRIVACY_URL`
* `LCA_LUMICODEX_ADMIN_APP_URL`
* `LCA_ADMIN_APP_SCRIPT_URL`
* `LCA_ADMIN_APP_STYLE_URL`
* `LCA_API_BASE_URL`
* `LCA_COREUI_BASE_URL`
* `LCA_LEGACY_BASE_URL`
* `LCA_ADMIN_FONT_INTER_URL`
* `LCA_ADMIN_MATERIAL_SYMBOLS_URL`

== Shortcodes ==

Modern album embed:

`[lumicodex_embed account_id="ACCOUNT_ID" container_id="CONTAINER_ID"]`

Equivalent raw web component:

`<lc-embed account-id="ACCOUNT_ID" container-id="CONTAINER_ID"></lc-embed>`

Legacy media view:

`[lumicodex_generic_media_view account_id="ACCOUNT_ID" container_id="CONTAINER_ID"]`

Existing `<lc-grid account-id="ACCOUNT_ID" container-id="CONTAINER_ID"></lc-grid>` embeds load the frozen legacy bundle and theme. Use `lc-embed` for new embeds.

== Troubleshooting ==

After updating the plugin, purge the WordPress page cache and any CDN cache serving the site so cached pages receive the updated script loader.

If a theme renders galleries outside normal post content, the frontend detector loads their scripts from the rendered tags. For sites that need to force-load a bundle through WordPress, add `add_filter('lca_should_enqueue_lc_embed', '__return_true');` for CoreUI or `add_filter('lca_should_enqueue_legacy', '__return_true');` for legacy embeds to a site plugin or child theme. Returning false also disables the corresponding frontend fallback.

== Developer Filters ==

Use `lca_should_enqueue_lc_embed` or `lca_should_enqueue_legacy` to force-load assets when embeds are rendered outside normal post content.

Use `lca_api_base_url`, `lca_coreui_base_url`, and `lca_legacy_base_url` to override service and CDN URLs.

Use `lca_lumicodex_admin_app_url`, `lca_admin_app_script_url`, `lca_admin_app_style_url`, `lca_lumicodex_terms_url`, `lca_lumicodex_privacy_url`, `lca_admin_font_inter_url`, and `lca_admin_material_symbols_url` to override related external links.

== Changelog ==

= 1.1.1 =
* Detect `lc-grid` as a legacy component and preserve it when WordPress sanitizes post content.
* Detect other CoreUI `lc-*` tags as well as `lc-embed`.
* Load missing bundles for embeds rendered by custom fields, templates, page builders or client-side insertion, without duplicating existing scripts or styles.

= 1.1.0 =
* Load the latest CoreUI channel and frozen legacy 0.9.5 assets from the Cloudflare edge host.
* Keep the existing CoreUI and legacy base-URL filters for controlled overrides.

= 1.0.2 =
* Add secure popup-based PKCE connection from the plugin page and block editor.
* Add browser-local connection status and disconnect controls.
* Add a native LumiCodex Album block with a visual album picker and live editor preview.

= 1.0.1 =
* Point the WordPress admin link to the hosted LumiCodex admin application.

= 1.0.0 =
* Add LumiCodex admin menu page.
* Add block editor picker for published albums.
* Add modern `lc-embed` and legacy LumiCodex frontend compatibility.
