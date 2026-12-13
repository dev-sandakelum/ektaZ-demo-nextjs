// verify-invoice.js — opens the admin invoice module, clicks View on the first
// invoice row, waits for the print sheet, and captures:
//   /tmp/uc/invoice-screen.png   (screen preview, 2x)
//   /tmp/uc/invoice-print.pdf    (window.print() to file via page.pdf)
// plus asserts key reference elements are present and laid out sanely.
const fs = require('fs');
const { chromium } = require('playwright');

(async () => {
    const browser = await chromium.launch();
    const ctx = await browser.newContext({
        viewport: { width: 1440, height: 1600 },
        deviceScaleFactor: 2,
    });
    const page = await ctx.newPage();
    await page.goto('http://localhost:3000/admin/invoices', { waitUntil: 'networkidle' });
    await page.waitForSelector('.invoice-doc, table tbody tr', { timeout: 20000 });

    // open the first invoice's detail (View) — the eye IconBtn or row menu
    const firstRow = page.locator('table tbody tr').first();
    await firstRow.locator('[title="View invoice"], [title="View"]').first().click();
    await page.waitForSelector('.invoice-doc', { timeout: 10000 });
    await page.waitForTimeout(400); // fonts + logo

    const checks = await page.evaluate(() => {
        const q = (s) => document.querySelector(s);
        const qa = (s) => document.querySelectorAll(s);
        const out = [];
        const push = (ok, label) => out.push(`${ok ? 'OK ' : 'BAD'} ${label}`);
        push(!!q('.inv-logo'), 'logo img present');
        push(q('.inv-logo') && q('.inv-logo').naturalWidth > 0, 'logo actually loaded');
        push(!!q('.inv-brand-name'), 'org name block present');
        push((q('.inv-brand-name')?.textContent || '').includes('Ektazept'), 'org name is Ektazept');
        push(qa('.inv-table tbody tr').length >= 1, 'line-item rows present');
        push(!!q('.inv-totals-pill'), 'total pill present');
        push(!!q('.inv-no-badge'), 'row number badge present');
        push(!!q('.inv-stripe'), 'footer band present');
        push((q('.inv-stripe')?.textContent || '').includes('Portland'), 'stripe carries org address');
        push(!!q('.inv-pay-rows, .inv-pay-hint'), 'payment block rendered');
        const band = getComputedStyle(q('.inv-head'));
        push(band.clipPath !== 'none', `header notch clip-path (${band.clipPath.slice(0, 40)}…)`);
        const badge = q('.inv-no-badge');
        if (badge) {
            const s = getComputedStyle(badge);
            push(s.borderRadius === '50%' && s.backgroundColor !== 'rgba(0, 0, 0, 0)',
                `badge is a filled circle (${s.backgroundColor})`);
        }
        // no horizontal overflow at 1440 and at 375
        const over = () => document.documentElement.scrollWidth - document.documentElement.clientWidth;
        push(over() <= 1, `no page horizontal overflow (${over()}px)`);
        // every element inside the sheet fits the sheet
        const sheet = q('.invoice-doc');
        if (sheet) {
            const r = sheet.getBoundingClientRect();
            const bad = [...sheet.querySelectorAll('*')].filter((el) => {
                const b = el.getBoundingClientRect();
                return b.width > 0 && (b.right > r.right + 1 || b.left < r.left - 1);
            }).length;
            push(bad === 0, `all sheet children inside bounds (${bad} out)`);
            // the whole sheet incl. its footer band must be on-screen (not
            // clipped by the modal): bottom of stripe above viewport bottom
            const stripe = q('.inv-stripe');
            if (stripe) {
                const sb = stripe.getBoundingClientRect();
                push(sb.bottom <= window.innerHeight - 5,
                    `footer band fully visible (${Math.round(sb.bottom)}/${window.innerHeight})`);
            }
        }
        return out;
    });
    console.log(checks.join('\n'));

    // screen capture of the document
    await page.locator('.invoice-doc').screenshot({ path: '/tmp/uc/invoice-screen.png' });

    // print to PDF via CDP (page.pdf only on headless chromium)
    await page.pdf({
        path: '/tmp/uc/invoice-print.pdf',
        printBackground: true,
        format: 'A4',
    });

    const png = fs.statSync('/tmp/uc/invoice-screen.png').size;
    const pdf = fs.statSync('/tmp/uc/invoice-print.pdf').size;
    console.log(`screen png: ${(png / 1024).toFixed(0)} KB, print pdf: ${(pdf / 1024).toFixed(0)} KB`);

    // 375px phone check of the modal sheet
    await page.setViewportSize({ width: 375, height: 800 });
    await page.waitForTimeout(300);
    const mob = await page.evaluate(() => {
        const over = document.documentElement.scrollWidth - document.documentElement.clientWidth;
        const sheet = document.querySelector('.invoice-doc');
        const r = sheet.getBoundingClientRect();
        const bad = [...sheet.querySelectorAll('*')].filter((el) => {
            const b = el.getBoundingClientRect();
            return b.width > 0 && (b.right > r.right + 1 || b.left < r.left - 1);
        }).length;
        return `overflow=${over}px, out-of-bounds=${bad}`;
    });
    console.log(`mobile 375px: ${mob}`);

    await ctx.close();
    await browser.close();
    if (checks.some((c) => c.startsWith('BAD'))) process.exit(1);
})().catch((e) => { console.error('VERIFY CRASH', e); process.exit(2); });
