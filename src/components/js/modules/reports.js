// Reports Module — pre-built reports from live module data, CSV export
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import TableUtils from '../utils/table.js';

export function render() {
    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Reports</h1>
                <p class="page-description">Pre-built reports generated from your live data</p>
            </div>
        </div>

        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-label">Sales report</div>
                <div class="kpi-value">${Storage.load('orders').length} orders</div>
                <div class="kpi-change">by status and channel</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Financial report</div>
                <div class="kpi-value">$${Storage.load('invoices').reduce((s, i) => s + i.amount, 0).toLocaleString()}</div>
                <div class="kpi-change">billed across invoices</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">HR report</div>
                <div class="kpi-value">${Storage.load('employees').length} employees</div>
                <div class="kpi-change">headcount and departments</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Inventory report</div>
                <div class="kpi-value">${Storage.load('products').length} products</div>
                <div class="kpi-change">stock and valuation</div>
            </div>
        </div>

        <div class="projects-grid" id="reportGrid">
            ${reportCard('sales', 'Sales report', 'Every order with customer, channel, status, and totals.', 'Orders')}
            ${reportCard('financial', 'Financial report', 'Invoices, payments, outstanding balances, and fees.', 'Invoices + Payments')}
            ${reportCard('customers', 'Customer report', 'Pipeline value by company, stage, and last contact.', 'CRM')}
            ${reportCard('hr', 'HR report', 'Headcount, departments, roles, and leave history.', 'Employees + Leave')}
            ${reportCard('inventory', 'Inventory report', 'Stock levels, reorder points, and inventory value.', 'Inventory')}
            ${reportCard('subscriptions', 'Subscription report', 'MRR, churn, and per-customer subscription terms.', 'Subscriptions')}
        </div>
    `;
}

function reportCard(key, title, description, source) {
    return `
        <div class="project-card">
            <div class="project-header">
                <div>
                    <h3 class="project-name">${title}</h3>
                    <p class="project-client">${source}</p>
                </div>
            </div>
            <p style="font-size:13.5px;color:var(--ink-2);line-height:1.6;">${description}</p>
            <div class="project-actions">
                <button class="btn btn-secondary btn-sm" data-preview="${key}">Preview</button>
                <button class="btn btn-primary btn-sm" data-run="${key}">Run + export CSV</button>
            </div>
        </div>
    `;
}

const REPORTS = {
    sales: {
        title: 'Sales report',
        load: () => Storage.load('orders').map(o => ({
            order: o.id, customer: o.customer, channel: o.channel,
            status: o.status, units: o.quantity, total_usd: o.price, placed: `${o.date} ${o.time}`,
        })),
        summary: (rows) => [
            ['Total orders', String(rows.length)],
            ['Total revenue', '$' + rows.reduce((s, r) => s + r.total_usd, 0).toLocaleString()],
            ['Completed', String(rows.filter(r => r.status === 'Completed').length)],
            ['Awaiting action', String(rows.filter(r => ['In progress', 'Attention'].includes(r.status)).length)],
        ],
    },
    financial: {
        title: 'Financial report',
        load: () => {
            const invoices = Storage.load('invoices');
            const payments = Storage.load('payments');
            const rows = invoices.map(i => ({
                invoice: i.id, customer: i.customer, issued: i.date, due: i.dueDate,
                amount_usd: i.amount, status: i.status,
                paid_usd: payments.filter(p => p.invoice === i.id).reduce((s, p) => s + p.amount, 0),
            }));
            return rows;
        },
        summary: (rows) => [
            ['Billed', '$' + rows.reduce((s, r) => s + r.amount_usd, 0).toLocaleString()],
            ['Collected', '$' + rows.reduce((s, r) => s + r.paid_usd, 0).toLocaleString()],
            ['Outstanding', '$' + rows.filter(r => ['Pending', 'Sent', 'Overdue'].includes(r.status)).reduce((s, r) => s + r.amount_usd, 0).toLocaleString()],
            ['Overdue invoices', String(rows.filter(r => r.status === 'Overdue').length)],
        ],
    },
    customers: {
        title: 'Customer report',
        load: () => Storage.load('customers').map(c => ({
            id: c.id, company: c.name, contact: c.contact, email: c.email,
            stage: c.stage, value_usd: c.value, last_contact: c.lastContact,
        })),
        summary: (rows) => [
            ['Total customers', String(rows.length)],
            ['Pipeline value', '$' + rows.reduce((s, r) => s + r.value_usd, 0).toLocaleString()],
            ['Active customers', String(rows.filter(r => r.stage === 'Customer').length)],
            ['Leads in pipeline', String(rows.filter(r => r.stage !== 'Customer').length)],
        ],
    },
    hr: {
        title: 'HR report',
        load: () => Storage.load('employees').map(e => ({
            id: e.id, name: e.name, role: e.role, department: e.department,
            status: e.status, joined: e.joinDate,
            leave_days: Storage.load('leaveRequests').filter(l => l.employee === e.name && l.status === 'Approved').reduce((s, l) => s + l.days, 0),
        })),
        summary: (rows) => [
            ['Headcount', String(rows.length)],
            ['Active', String(rows.filter(r => r.status === 'Active').length)],
            ['Departments', String(new Set(rows.map(r => r.department)).size)],
            ['Approved leave days', String(rows.reduce((s, r) => s + r.leave_days, 0))],
        ],
    },
    inventory: {
        title: 'Inventory report',
        load: () => Storage.load('products').map(p => ({
            sku: p.sku, product: p.name, category: p.category, warehouse: p.warehouse,
            stock: p.stock, reorder_at: p.reorder,
            value_usd: Math.round(p.stock * p.price),
        })),
        summary: (rows) => [
            ['Products', String(rows.length)],
            ['Inventory value', '$' + rows.reduce((s, r) => s + r.value_usd, 0).toLocaleString()],
            ['Below reorder point', String(rows.filter(r => r.stock <= r.reorder_at).length)],
            ['Warehouses', String(new Set(rows.map(r => r.warehouse)).size)],
        ],
    },
    subscriptions: {
        title: 'Subscription report',
        load: () => Storage.load('subscriptions').map(s => ({
            id: s.id, customer: s.customer, plan: s.plan, cycle: s.cycle,
            amount_usd: s.amount, status: s.status, renewal: s.renewal,
        })),
        summary: (rows) => [
            ['Subscriptions', String(rows.length)],
            ['Active', String(rows.filter(r => r.status === 'Active').length)],
            ['Monthly value', '$' + rows.filter(r => r.status === 'Active' && r.cycle === 'Monthly').reduce((s, r) => s + r.amount_usd, 0).toLocaleString()],
            ['Cancelled', String(rows.filter(r => r.status === 'Cancelled').length)],
        ],
    },
};

function tableHTML(rows, maxRows = 12) {
    if (!rows.length) return '<p>No data.</p>';
    const cols = Object.keys(rows[0]);
    const shown = rows.slice(0, maxRows);
    return `
        <div class="table-container"><div class="table-scroll"><table class="data-table">
            <thead><tr>${cols.map(c => `<th>${c.replace(/_/g, ' ')}</th>`).join('')}</tr></thead>
            <tbody>
                ${shown.map(r => `<tr>${cols.map(c => `<td class="mono">${esc(String(r[c]))}</td>`).join('')}</tr>`).join('')}
            </tbody>
        </table></div></div>
        ${rows.length > maxRows ? `<p class="form-hint" style="margin-top:8px;">Showing ${maxRows} of ${rows.length} rows — export for the full dataset.</p>` : ''}
    `;
}

function previewReport(key) {
    const report = REPORTS[key];
    const rows = report.load();
    Modal.detail({
        title: report.title,
        wide: true,
        content: `
            <h3>Summary</h3>
            <div class="detail-list">
                ${report.summary(rows).map(([label, value]) => `<div class="detail-row"><span class="dr-label">${label}</span><span class="dr-value mono">${value}</span></div>`).join('')}
            </div>
            <h3>Details</h3>
            ${tableHTML(rows)}
        `,
        actions: [{ label: 'Export CSV', primary: true, onClick: () => runReport(key) }],
    });
}

function runReport(key) {
    const report = REPORTS[key];
    const rows = report.load();
    if (!rows.length) { Toast.warning('No data to export'); return; }
    const ok = TableUtils.exportCSV(rows, `ektazept-${key}-report.csv`);
    if (ok) Toast.success(`${report.title} exported (${rows.length} rows)`);
}

export function init() {
    document.getElementById('reportGrid')?.addEventListener('click', (e) => {
        const preview = e.target.closest('[data-preview]');
        const run = e.target.closest('[data-run]');
        if (preview) previewReport(preview.dataset.preview);
        else if (run) runReport(run.dataset.run);
    });
}
