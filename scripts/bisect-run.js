// bisect-run.js — visits each /tmp/bisect/<name>.html at every module hash
// listed in the matching .json manifest; reports which views crash.
// A view fails if: pageerror fires, or #root stays empty for that route.
const fs = require('fs');
const { chromium } = require('playwright');

const port = process.argv[2] || '8124';
const dir = '/tmp/bisect';
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.html'));

(async () => {
    const b = await chromium.launch();
    for (const f of files) {
        const name = f.replace('.html', '');
        let ids = [];
        try { ids = JSON.parse(fs.readFileSync(dir + '/' + name + '.json', 'utf8')).ids; } catch { /* no manifest */ }
        const p = await b.newPage();
        const errs = [];
        p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
        await p.goto(`http://127.0.0.1:${port}/bisect/${f}#/admin/${ids[0]}`, { waitUntil: 'load' });
        await p.waitForTimeout(800);

        if (errs.length) { console.log(`${name}: BOOT CRASH — ${errs[0]}`); await p.close(); continue; }

        const bad = [];
        for (const id of ids) {
            await p.evaluate((mid) => { location.hash = '/admin/' + mid; }, id).catch(() => {});
            await p.waitForTimeout(300);
            const len = await p.evaluate(() => document.querySelector('.content-area')?.innerHTML.length || 0);
            if (errs.length || len < 100) bad.push(id);
            if (errs.length) break;
        }
        console.log(`${name}: ${bad.length ? 'FAIL at ' + bad.join(',') + ' — ' + (errs[0] || 'empty render') : 'ok (' + ids.length + ' views)'}`);
        await p.close();
    }
    await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
