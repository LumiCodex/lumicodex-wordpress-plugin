/* Load bundles for embeds rendered outside WordPress post_content. */
(function () {
    'use strict';

    var assets = window.LumiCodexFrontendAssets || {};
    var requested = {};

    function hasAsset(id, selector, attribute, url) {
        if (document.getElementById(id)) return true;
        var expected = new URL(url, document.baseURI);
        return Array.prototype.some.call(document.querySelectorAll(selector), function (element) {
            var existing = new URL(element.getAttribute(attribute), document.baseURI);
            // A manually included bundle may use a different cache-busting query.
            return existing.origin === expected.origin && existing.pathname === expected.pathname;
        });
    }

    function load(kind) {
        if (requested[kind] || !assets[kind]) return;
        requested[kind] = true;

        if (kind === 'legacy' && assets.legacyStyle && !hasAsset('lca-legacy-theme-black-css', 'link[href]', 'href', assets.legacyStyle)) {
            var style = document.createElement('link');
            style.id = 'lca-legacy-theme-black-css';
            style.rel = 'stylesheet';
            style.href = assets.legacyStyle;
            document.head.appendChild(style);
        }

        var id = kind === 'coreui' ? 'lca-coreui-js' : 'lca-legacy-components-js';
        var tag = kind === 'coreui' ? 'lc-embed' : 'lc-grid';
        if ((window.customElements && window.customElements.get(tag)) || hasAsset(id, 'script[src]', 'src', assets[kind])) return;

        var script = document.createElement('script');
        script.id = id;
        script.src = assets[kind];
        document.head.appendChild(script);
    }

    function inspect(element) {
        var tag = element.localName || '';
        if (tag === 'lc-grid' || tag.indexOf('lumicodex-') === 0) {
            load('legacy');
        } else if (tag.indexOf('lc-') === 0) {
            load('coreui');
        }
    }

    function scan(root) {
        if (root.nodeType === 1) inspect(root);
        if (root.querySelectorAll) Array.prototype.forEach.call(root.querySelectorAll('*'), inspect);
    }

    function start() {
        scan(document);
        // Builders can insert a gallery later, for example when opening a popup.
        var observer = new MutationObserver(function (mutations) {
            mutations.forEach(function (mutation) {
                Array.prototype.forEach.call(mutation.addedNodes, scan);
            });
            if ((!assets.coreui || requested.coreui) && (!assets.legacy || requested.legacy)) observer.disconnect();
        });
        if ((assets.coreui && !requested.coreui) || (assets.legacy && !requested.legacy)) {
            observer.observe(document.documentElement, { childList: true, subtree: true });
        }
    }

    // Let WordPress finish printing its scripts before checking for duplicates.
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
}());
