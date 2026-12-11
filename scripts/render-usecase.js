// render-usecase.js — renders /tmp/uc/render.html to PNG with quality gates.
// Gates (all must pass, else exit 1 and print the offending elements):
//   G1 every text fits its declared data-maxw (scrollWidth <= maxw)
//   G2 no two [data-cls="uc"] ellipse groups overlap
//   G3 no [data-cls="line"] passes through a uc group it isn't allowed to touch
//      (data-skip="uc:x|uc:y" whitelists its endpoints)
//   G4 ext boxes sit fully in the right corridor (x >= 1088)
// Then: PNG at device_scale_factor=2 + PIL non-blank check in Python.
const fs = require('fs');
const { chromium } = require('playwright');

(async () => {
    // read the diagram's intrinsic size from the SVG file so the page is
    // created once with the right viewport + deviceScaleFactor 2 (calling
    // setViewportSize later would drop the scale factor).
    const html = fs.readFileSync('/tmp/uc/render.html', 'utf8');
    const m = html.match(/<svg[^>]*width="(\d+)"[^>]*height="(\d+)"/);
    if (!m) { console.error('no svg size found'); process.exit(2); }
    const W = +m[1], H = +m[2];

    const browser = await chromium.launch();
    // newPage() ignores deviceScaleFactor in this Chromium; create a context.
    const ctx = await browser.newContext({
        viewport: { width: W + 40, height: Math.min(H + 40, 20000) },
        deviceScaleFactor: 2,
    });
    const page = await ctx.newPage();
    await page.goto('file:///tmp/uc/render.html', { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);

    const failures = [];
    const report = await page.evaluate(() => {
        const out = { overflow: [], overlaps: [], crossings: [], corridor: [] };
        const pad = 4; // px slack on both gates

        // G1 text fit (SVG: measure with getComputedTextLength, not scrollWidth)
        document.querySelectorAll('svg text[data-maxw]').forEach((t) => {
            const maxw = parseFloat(t.getAttribute('data-maxw'));
            const need = t.getComputedTextLength();
            if (need > maxw + pad) {
                out.overflow.push({
                    name: t.getAttribute('data-name') || t.textContent.trim().slice(0, 40),
                    need: Math.round(need), maxw,
                });
            }
        });

        // collect rects
        const ucs = [...document.querySelectorAll('[data-cls="uc"]')].map((g) => ({
            name: g.getAttribute('data-name'),
            r: g.getBBox(),
            el: g,
        }));

        // G2 uc-vs-uc overlap
        for (let i = 0; i < ucs.length; i++) {
            for (let j = i + 1; j < ucs.length; j++) {
                const a = ucs[i].r, b = ucs[j].r;
                const ox = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
                const oy = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
                if (ox > pad && oy > pad) {
                    out.overlaps.push(`${ucs[i].name} ↔ ${ucs[j].name} (${ox.toFixed(0)}x${oy.toFixed(0)}px)`);
                }
            }
        }

        // G3 line-through-uc
        document.querySelectorAll('[data-cls="line"]').forEach((ln) => {
            const x1 = +ln.getAttribute('x1'), y1 = +ln.getAttribute('y1');
            const x2 = +ln.getAttribute('x2'), y2 = +ln.getAttribute('y2');
            const skip = (ln.getAttribute('data-skip') || '').split('|').filter(Boolean);
            const name = ln.getAttribute('data-name');
            // sample along the line
            for (let s = 0.08; s < 0.99; s += 0.03) {
                const px = x1 + (x2 - x1) * s, py = y1 + (y2 - y1) * s;
                for (const u of ucs) {
                    if (skip.includes(`uc:${u.name}`)) continue;
                    const b = u.r;
                    if (px > b.x - 2 && px < b.x + b.width + 2 && py > b.y - 2 && py < b.y + b.height + 2) {
                        out.crossings.push(`${name} passes through ${u.name} at (${px.toFixed(0)},${py.toFixed(0)})`);
                        s = 2; break;
                    }
                }
                if (s === 2) break;
            }
        });

        // G4 external boxes in corridor
        document.querySelectorAll('[data-cls="ext"]').forEach((g) => {
            const b = g.getBBox();
            if (b.x < 1088) out.corridor.push(`${g.getAttribute('data-name')} starts at x=${b.x}`);
        });

        // G5 external boxes must not overlap each other (min 4px vertical gap)
        const exts = [...document.querySelectorAll('[data-cls="ext"]')].map((g) => ({
            name: g.getAttribute('data-name'),
            r: g.getBBox(),
        }));
        for (let i = 0; i < exts.length; i++) {
            for (let j = i + 1; j < exts.length; j++) {
                const a = exts[i].r, b = exts[j].r;
                const ox = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
                const oy = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
                if (ox > -4 && oy > -4) {
                    out.corridor.push(`ext overlap: ${exts[i].name} ↔ ${exts[j].name} (v-gap ${(-oy).toFixed(0)}px)`);
                }
            }
        }

        return out;
    });

    if (report.overflow.length) failures.push(['G1 text overflow', report.overflow]);
    if (report.overlaps.length) failures.push(['G2 use-case overlap', report.overlaps]);
    if (report.crossings.length) failures.push(['G3 line crossings', report.crossings]);
    if (report.corridor.length) failures.push(['G4/G5 corridor + ext overlap', report.corridor]);

    if (failures.length) {
        for (const [gate, items] of failures) {
            console.log(`FAIL ${gate}:`);
            items.slice(0, 12).forEach((it) => {
                console.log('  -', typeof it === 'string' ? it
                    : `${it.name}: needs ${it.need}px, has ${it.maxw}px`);
            });
            if (items.length > 12) console.log(`  … ${items.length - 12} more`);
        }
        await ctx.close(); await browser.close();
        process.exit(1);
    }

    console.log('G1 text fit: ok');
    console.log('G2 zero uc overlap: ok');
    console.log('G3 no line crossings: ok');
    console.log('G4/G5 corridor + externals clear: ok');

    await page.locator('#root').screenshot({ path: '/home/z/my-project/download/ektazept-use-case-diagram.png' });
    const kb = (fs.statSync('/home/z/my-project/download/ektazept-use-case-diagram.png').size / 1024).toFixed(0);
    console.log(`PNG saved: ${kb} KB`);
    await ctx.close(); await browser.close();
})().catch((e) => { console.error('RENDER CRASH', e); process.exit(2); });
