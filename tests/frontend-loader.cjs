// Run with Playwright installed: node tests/frontend-loader.cjs
// PLAYWRIGHT_MODULE and CHROME_PATH can select an existing local installation.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const path = require('node:path');

(async () => {
    const browser = await chromium.launch({
        headless: true,
        ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
    });
    const assets = {
        coreui: 'https://cdn.test/core.js?ver=latest',
        legacy: 'https://cdn.test/legacy.js?ver=0.9.5',
        legacyStyle: 'https://cdn.test/legacy.css?ver=0.9.5',
    };
    const fixtures = [
        { name: 'theme-rendered universal embed', html: '<lc-embed></lc-embed>', expected: [1, 0, 0] },
        { name: 'theme-rendered legacy alias', html: '<lc-grid></lc-grid>', expected: [0, 1, 1] },
        { name: 'oldest legacy component', html: '<lumicodex-generic-mediaview></lumicodex-generic-mediaview>', expected: [0, 1, 1] },
        { name: 'other CoreUI component', html: '<lc-picture></lc-picture>', expected: [1, 0, 0] },
        { name: 'mixed generations and repeated embeds', html: '<lc-embed></lc-embed><lc-grid></lc-grid><lc-embed></lc-embed><lumicodex-generic-mediaview></lumicodex-generic-mediaview>', expected: [1, 1, 1] },
        { name: 'page without embeds', html: '<p>Ordinary page</p>', expected: [0, 0, 0] },
        { name: 'dynamically inserted subtree', html: '', later: '<section><lc-grid></lc-grid><lc-embed></lc-embed></section>', expected: [1, 1, 1] },
        { name: 'already enqueued WordPress script', html: '<script id="lca-coreui-js" src="https://cdn.test/core.js?ver=latest"></script><lc-embed></lc-embed>', expected: [1, 0, 0] },
        { name: 'manually included assets with different versions', html: '<script src="https://cdn.test/legacy.js?ver=old"></script><link rel="stylesheet" href="https://cdn.test/legacy.css"><lc-grid></lc-grid>', expected: [0, 1, 1] },
        { name: 'explicit legacy opt-out', html: '<lc-grid></lc-grid><lc-embed></lc-embed>', config: { coreui: assets.coreui }, expected: [1, 0, 0] },
    ];
    try {
        for (const fixture of fixtures) {
            const page = await browser.newPage();
            const counts = [0, 0, 0];
            const errors = [];
            page.on('pageerror', error => errors.push(error.message));
            await page.route('https://cdn.test/**', async route => {
                const url = route.request().url();
                const index = url.includes('/core.js') ? 0 : url.includes('/legacy.js') ? 1 : 2;
                counts[index]++;
                // Leave scripts in flight so duplicate prevention cannot rely on registration.
                await new Promise(resolve => setTimeout(resolve, 50));
                await route.fulfill({ contentType: index === 2 ? 'text/css' : 'application/javascript', body: '' });
            });
            await page.setContent(fixture.html);
            await page.evaluate(config => { window.LumiCodexFrontendAssets = config; }, fixture.config || assets);
            await page.addScriptTag({ path: path.join(__dirname, '../assets/frontend/loader.js') });
            if (fixture.later) await page.evaluate(html => { document.body.insertAdjacentHTML('beforeend', html); }, fixture.later);
            await page.waitForTimeout(250);
            assert.deepEqual(counts, fixture.expected, fixture.name);
            assert.deepEqual(errors, [], fixture.name + ' must have no browser errors');
            // A subsequent gallery must reuse the already requested assets.
            if (fixture.expected[0]) {
                await page.evaluate(() => document.body.appendChild(document.createElement('lc-embed')));
                await page.waitForTimeout(50);
                assert.deepEqual(counts, fixture.expected, fixture.name + ' must not duplicate bundles');
            }
            console.log('PASS', fixture.name);
            await page.close();
        }
    } finally {
        await browser.close();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
