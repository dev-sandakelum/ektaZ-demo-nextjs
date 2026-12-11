// bisect-demo.js — builds a demo variant containing only the given modules
// (plus nothing else); writes /tmp/bisect/<name>.html + <name>.json manifest.
// Usage: node scripts/bisect-demo.js <outName> <moduleId> [moreIds...]
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const ESBUILD = '/tmp/esb/node_modules/esbuild/bin/esbuild';
const BUILD = path.join(ROOT, '.demo-build');
const name = process.argv[2];
const ids = process.argv.slice(3);
if (!name || !ids.length) { console.error('usage: node bisect-demo.js <outName> <moduleId...>'); process.exit(2); }

const importLines = ids.map((m) => {
    const file = m.charAt(0).toUpperCase() + m.slice(1) + 'View';
    return `import * as __${m} from 'components/modules/${file}.jsx';`;
}).join('\n');
const viewEntries = ids.map((m) => `    ${m}: __${m}.default || __${m}.${m.charAt(0).toUpperCase() + m.slice(1)}View,`).join('\n');

const entry = `'use strict';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { AdminShell } from 'components/shell/AdminShell.jsx';
import { hydrate } from 'lib/store.js';
import { isModule } from 'lib/modules.js';
${importLines}
const VIEWS = {
${viewEntries}
};
function currentPath() {
    const h = location.hash.slice(1);
    return /^\\/admin\\//.test(h) ? h : '/admin/dashboard';
}
let current = currentPath();
function Page({ moduleId }) {
    React.useEffect(() => { hydrate(); }, []);
    return React.createElement(VIEWS[moduleId]);
}
function App() {
    const [, force] = React.useReducer((x) => x + 1, 0);
    React.useEffect(() => {
        const fn = () => force();
        window.addEventListener('hashchange', fn);
        return () => window.removeEventListener('hashchange', fn);
    }, []);
    const moduleId = isModule(current.split('/')[2]) ? current.split('/')[2] : 'dashboard';
    return React.createElement(AdminShell, null, React.createElement(Page, { key: moduleId, moduleId }));
}
createRoot(document.getElementById('root')).render(React.createElement(App));
`;
fs.writeFileSync(path.join(BUILD, 'bisect-entry.js'), entry);

execFileSync(ESBUILD, [
    '--bundle', path.join(BUILD, 'bisect-entry.js'),
    '--outfile=' + path.join(BUILD, 'bisect.js'),
    '--loader:.jsx=jsx', '--jsx=automatic', '--platform=browser', '--format=iife', '--minify',
    '--define:process.env.NODE_ENV="production"',
    '--alias:next/navigation=' + path.join(BUILD, 'next-shims.js'),
    '--alias:next/link=' + path.join(BUILD, 'next-link.js'),
    '--alias:next/dynamic=' + path.join(BUILD, 'next-dynamic.js'),
], { encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 });

// reuse the css+head from the real demo.html, swap the <script> body
const html = fs.readFileSync(path.join(ROOT, 'demo.html'), 'utf8');
const i = html.indexOf('<script>');
const j = html.lastIndexOf('</script>');
const out = html.slice(0, i) + '<script>' + fs.readFileSync(path.join(BUILD, 'bisect.js'), 'utf8') + html.slice(j);
fs.mkdirSync('/tmp/bisect', { recursive: true });
fs.writeFileSync('/tmp/bisect/' + name + '.html', out);
fs.writeFileSync('/tmp/bisect/' + name + '.json', JSON.stringify({ ids }));
console.log(name + ': [' + ids.join(',') + '] -> ' + (out.length / 1024).toFixed(0) + ' KB');
