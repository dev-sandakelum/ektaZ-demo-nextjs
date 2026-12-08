// Table utilities — sort, paginate, CSV export, bulk select helpers

export const TableUtils = {
    /** Sort an array of records by a column key */
    sort(data, column, direction = 'asc') {
        const factor = direction === 'desc' ? -1 : 1;
        return [...data].sort((a, b) => {
            const av = a[column], bv = b[column];
            const an = parseFloat(String(av).replace(/[$,\s]/g, ''));
            const bn = parseFloat(String(bv).replace(/[$,\s]/g, ''));
            if (!isNaN(an) && !isNaN(bn)) return (an - bn) * factor;
            return String(av ?? '').localeCompare(String(bv ?? ''), undefined, { numeric: true }) * factor;
        });
    },

    paginate(data, page = 1, perPage = 10) {
        const total = data.length;
        const pages = Math.max(1, Math.ceil(total / perPage));
        const current = Math.min(Math.max(1, page), pages);
        const slice = data.slice((current - 1) * perPage, current * perPage);
        return { rows: slice, page: current, pages, total, from: (current - 1) * perPage + 1, to: Math.min(current * perPage, total) };
    },

    /** Export records to CSV and trigger a download */
    exportCSV(data, filename = 'export.csv') {
        if (!Array.isArray(data) || data.length === 0) return false;
        const columns = Object.keys(data[0]);
        const cell = (v) => {
            const s = v === null || v === undefined ? '' : String(v);
            return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        };
        const csv = [
            columns.join(','),
            ...data.map(row => columns.map(c => cell(row[c])).join(',')),
        ].join('\n');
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
    },

    /** Wire header checkboxes for select-all behavior inside a container */
    setupBulkSelect(container, onChange) {
        const header = container.querySelector('input[data-select-all]');
        const rowBoxes = () => [...container.querySelectorAll('input[data-select-id]')];
        header?.addEventListener('change', () => {
            rowBoxes().forEach(cb => { cb.checked = header.checked; });
            header.setAttribute('aria-checked', header.checked);
            onChange?.(TableUtils.selectedIds(container));
        });
        container.addEventListener('change', (e) => {
            if (!e.target.matches('input[data-select-id]')) return;
            const boxes = rowBoxes();
            if (header) header.checked = boxes.length > 0 && boxes.every(b => b.checked);
            onChange?.(TableUtils.selectedIds(container));
        });
    },

    selectedIds(container) {
        return [...container.querySelectorAll('input[data-select-id]:checked')].map(cb => cb.dataset.selectId);
    },
};

export default TableUtils;
