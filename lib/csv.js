// CSV export — ported from js/utils/table.js (TableUtils.exportCSV).

export function exportCSV(data, filename = 'export.csv') {
    if (typeof window === 'undefined' || !Array.isArray(data) || data.length === 0) return false;
    const columns = Object.keys(data[0]);
    const cell = (v) => {
        const s = v === null || v === undefined ? '' : String(v);
        return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csv = [columns.join(','), ...data.map((row) => columns.map((c) => cell(row[c])).join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
}

export function downloadJSON(obj, filename = 'backup.json') {
    if (typeof window === 'undefined') return;
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
