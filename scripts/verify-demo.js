// verify-demo.js — headless verification of demo.html.
// Checks: boot, every one of the 28 modules renders real content, key
// interactions (command palette, notifications, sidebar collapse, modal),
// and mobile 375px has no horizontal overflow. Prints PASS/FAIL per check.
const { chromium } = require('playwright');

const URL = 'http://127.0.0.1:8123/demo.html';
const MODULE_IDS = ['dashboard','analytics','crm','leads','sales','marketing','services','orders','inventory','purchasing','accounting','invoices','payments','projects','tasks','calendar','employees','attendance','payroll','leave','subscriptions','plans','tickets','knowledge','reports','organization','settings','help'];

const results = [];
function record(name, ok, detail = '') {
    results.push({ name, ok, detail });
    console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : ''));
}

(async () => {
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

    // 1. boot
    await page.goto(URL, { waitUntil: 'load' });
    await page.waitForSelector('#root .app-container', { timeout: 15000 });
    await page.waitForTimeout(400);
    record('boot: app-container rendered', true);

    // sidebar content
    const navItems = await page.locator('.sidebar .nav-item').count();
    const searchBtn = await page.locator('.sidebar .nav-search-btn').count();
    record('sidebar: 28 nav items + search', navItems === 28 && searchBtn === 1, `items=${navItems} search=${searchBtn}`);
    const sections = await page.locator('.sidebar .nav-section-title').count();
    record('sidebar: 11 sections', sections === 11, `got ${sections}`);

    // 2. every module renders (hash navigation, like the real router)
    let contentOk = [];
    for (const id of MODULE_IDS) {
        await page.goto(URL + '#/admin/' + id, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(350);
        const txt = (await page.locator('.content-area').innerText()).trim();
        const len = txt.length;
        const hasSkeleton = await page.locator('.content-area .skeleton').count();
        const ok = len > 40 && hasSkeleton === 0;
        contentOk.push(ok);
        if (!ok) record(`module ${id} renders`, false, `text=${len} skeleton=${hasSkeleton}`);
    }
    record('all 28 modules render content', contentOk.every(Boolean) && contentOk.length === 28, contentOk.filter(Boolean).length + '/28 ok');

    // 3. interactions
    // command palette
    await page.goto(URL + '#/admin/dashboard', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(300);
    await page.keyboard.press('Control+k');
    await page.waitForTimeout(300);
    const paletteVisible = await page.locator('.command-palette').count();
    await page.fill('.cp-input', 'inv');
    await page.waitForTimeout(250);
    const cpResults = await page.locator('.cp-item').count();
    record('command palette: opens + fuzzy search', paletteVisible === 1 && cpResults >= 2, `items=${cpResults}`);
    await page.keyboard.press('Escape');

    // notifications
    await page.waitForTimeout(200);
    await page.click('#notifBtn');
    await page.waitForTimeout(300);
    const notifItems = await page.locator('.notif-item').count();
    const notifOpen = await page.locator('.notif-dropdown').count();
    record('notifications: panel + derived items', notifOpen === 1 && notifItems >= 2, `items=${notifItems} (overdue invoice, pending leave, unassigned ticket)`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);

    // sidebar collapse (id wiring — the AdminShell syncs classes)
    await page.click('#sidebarToggle');
    await page.waitForTimeout(400);
    const collapsed = await page.locator('#sidebar.collapsed').count();
    record('sidebar: collapse toggle works', collapsed === 1);
    await page.click('#sidebarToggle');
    await page.waitForTimeout(300);

    // a module with a form modal — invoices "Create invoice" (real ItemEditor flow)
    await page.goto(URL + '#/admin/invoices', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(600);
    const allBtns = await page.locator('.content-area button').allTextContents();
    const createBtn = page.locator('.content-area button').filter({ hasText: /create|new/i }).first();
    if (await createBtn.count()) {
        await createBtn.click();
        await page.waitForTimeout(400);
        const modal = await page.locator('.modal-overlay').count();
        const formFields = await page.locator('.modal-overlay input, .modal-overlay select, .modal-overlay textarea').count();
        record('modal: create form opens', modal >= 1 && formFields >= 2, `overlays=${modal} fields=${formFields}`);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(250);
    } else {
        record('modal: create form opens', false, 'no create button found; buttons=' + JSON.stringify(allBtns.slice(0, 8)));
    }

    // charts render as SVG (dashboard + analytics)
    await page.goto(URL + '#/admin/analytics', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
    const svgs = await page.locator('.content-area svg[role="img"], .content-area svg').count();
    record('charts: SVG charts present (analytics)', svgs >= 2, `svgs=${svgs}`);

    // 4. mobile 375px — no horizontal overflow on a few representative modules
    await page.setViewportSize({ width: 375, height: 812 });
    for (const id of ['dashboard', 'crm', 'invoices', 'calendar', 'settings']) {
        await page.goto(URL + '#/admin/' + id, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(350);
        const overflow = await page.evaluate(() => {
            const de = document.documentElement;
            return { sw: de.scrollWidth, cw: de.clientWidth, bodyW: document.body.scrollWidth };
        });
        const ok = overflow.sw <= overflow.cw + 1;
        record(`mobile 375px ${id}: no h-overflow`, ok, `scroll=${overflow.sw} client=${overflow.cw}`);
    }
    // mobile menu button visible
    const menuBtn = await page.locator('#mobileMenuBtn:visible').count();
    record('mobile: menu button visible', menuBtn === 1);

    // 5. js errors
    const fatal = errors.filter((e) => !/favicon|net::|Failed to load resource/.test(e));
    record('no runtime errors', fatal.length === 0, fatal.slice(0, 3).join(' | ') || 'clean');

    await browser.close();

    const failed = results.filter((r) => !r.ok);
    console.log('\n==== ' + (failed.length ? failed.length + ' FAILURES' : 'ALL ' + results.length + ' CHECKS PASSED') + ' ====');
    process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error('VERIFY CRASH', e); process.exit(2); });
