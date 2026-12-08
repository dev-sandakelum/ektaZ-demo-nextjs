// Dashboard Module
// Quiet chrome, one blue accent, mono figures. The revenue chart is the moment.
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import TableUtils from '../utils/table.js';

const UP = `<svg viewBox="0 0 24 24"><path d="M4 17 10 11l4 4 6-6"/><path d="M14 5h6v6"/></svg>`;
const DOWN = `<svg viewBox="0 0 24 24"><path d="M4 7l6 6 4-4 6 6"/><path d="M14 19h6v-6"/></svg>`;

// Monthly revenue 2026 vs 2025, in thousands of dollars
const REVENUE = {
    '2026': [78, 82, 91, 88, 97, 104, 109, 116, 112, 118, 121, 124.5],
    '2025': [66, 68, 72, 73, 76, 79, 81, 84, 82, 85, 88, 90],
};
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

let range = 12; // months shown

export function render() {
    const orders = Storage.load('orders');
    const invoices = Storage.load('invoices');
    const overdue = invoices.filter(i => i.status === 'Overdue').length;
    const revenue = REVENUE['2026'][11];
    const kpis = [
        { key: 'revenue', label: 'Revenue this month', value: `$${Math.round(revenue * 1000).toLocaleString()}`, change: '+12.5% vs November', dir: 'positive' },
        { key: 'customers', label: 'Active customers', value: '2,543', change: '+8.2% vs November', dir: 'positive', module: 'crm' },
        { key: 'subscriptions', label: 'Active subscriptions', value: '1,234', change: '+5.7% vs November', dir: 'positive', module: 'subscriptions' },
        { key: 'conversion', label: 'Conversion rate', value: '24.8%', change: '2.1 pt vs November', dir: 'negative' },
    ];

    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">December 2026</h1>
                <p class="page-description">${invoices.filter(i => i.status === 'Paid').length} payments received, ${orders.filter(o => o.status !== 'Completed').length} open orders, ${overdue} invoice${overdue === 1 ? '' : 's'} overdue</p>
            </div>
            <button class="btn btn-secondary" id="dashExport">
                <svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/></svg>
                Export
            </button>
        </div>

        <!-- Stat row: numbers only -->
        <div class="kpi-grid">
            ${kpis.map(k => `
                <div class="kpi-card" data-kpi="${k.key}" ${k.module ? `data-module-link="${k.module}"` : 'role="button" tabindex="0"'}>
                    <div class="kpi-label">${k.label}</div>
                    <div class="kpi-value">${k.value}</div>
                    <div class="kpi-change ${k.dir}">${k.dir === 'positive' ? UP : DOWN}${k.change}</div>
                </div>
            `).join('')}
        </div>

        <!-- Main chart + side lists -->
        <div class="dashboard-grid">
            <!-- Revenue chart: the moment of this screen -->
            <div class="dashboard-card">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">Revenue overview</h3>
                        <p class="card-subtitle">Monthly revenue, 2026 vs 2025</p>
                    </div>
                    <select class="select-input" id="chartRange" aria-label="Period">
                        <option value="12" ${range === 12 ? 'selected' : ''}>Last 12 months</option>
                        <option value="6" ${range === 6 ? 'selected' : ''}>Last 6 months</option>
                        <option value="3" ${range === 3 ? 'selected' : ''}>Last 3 months</option>
                    </select>
                </div>
                <div class="card-content">
                    <div class="chart-placeholder" id="revenueChart"></div>
                </div>
            </div>

            <!-- Recent activity -->
            <div class="dashboard-card">
                <div class="card-header">
                    <h3 class="card-title">Recent activity</h3>
                </div>
                <div class="card-content">
                    <div class="activity-list">
                        ${activityRow('payment', 'Payment received', 'INV-1234 · $2,450.00', '14:32', 'invoices')}
                        ${activityRow('customer', 'Customer registered', 'Acme Corporation', '14:19', 'crm')}
                        ${activityRow('order', 'Order shipped', 'ORD-5678', '13:05', 'orders')}
                        ${activityRow('ticket', 'Ticket resolved', 'TKT-9012', '12:40', 'tickets')}
                        ${activityRow('renewal', 'Subscription renewed', 'Pro plan · $99/mo', '11:18', 'subscriptions')}
                    </div>
                </div>
            </div>

            <!-- Top products: ranked list with thin bars -->
            <div class="dashboard-card">
                <div class="card-header">
                    <h3 class="card-title">Top products</h3>
                    <span class="card-subtitle">by revenue, this quarter</span>
                </div>
                <div class="card-content">
                    <div class="product-list">
                        ${productRow('Enterprise plan', 'Subscription', '$45,320', '234 sales', 100)}
                        ${productRow('Professional services', 'Consulting', '$32,100', '87 projects', 71)}
                        ${productRow('Premium support', 'Support package', '$28,450', '156 subscriptions', 63)}
                        ${productRow('API access', 'Add-on', '$18,920', '421 licenses', 42)}
                    </div>
                </div>
            </div>

            <!-- Open orders mini table -->
            <div class="dashboard-card">
                <div class="card-header">
                    <h3 class="card-title">Open orders</h3>
                    <a href="#" class="table-link" data-module-link="orders">View all</a>
                </div>
                <div class="card-content flush">
                    <div class="table-scroll">
                        <table class="data-table">
                            <thead>
                                <tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr>
                            </thead>
                            <tbody>
                                ${orders.filter(o => o.status !== 'Completed').slice(0, 4).map(o => `
                                    <tr data-order-id="${o.id}" style="cursor:pointer">
                                        <td class="mono">${o.id}</td>
                                        <td>${esc(o.customer)}</td>
                                        <td class="table-value">$${Number(o.price).toLocaleString()}</td>
                                        <td><span class="status-badge status-${statusColor(o.status)}">${o.status}</span></td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function statusColor(status) {
    return { 'Ready': 'success', 'In progress': 'info', 'Completed': 'success', 'Attention': 'warning' }[status] || 'neutral';
}

/* ---------- Chart: SVG line with hover tooltips + click details ---------- */
function renderChart() {
    const el = document.getElementById('revenueChart');
    if (!el) return;

    const n = range;
    const months = MONTHS.slice(12 - n);
    const cur = REVENUE['2026'].slice(12 - n);
    const prev = REVENUE['2025'].slice(12 - n);
    const maxVal = Math.ceil(Math.max(...cur, ...prev) / 20) * 20;
    const minVal = Math.floor(Math.min(...cur, ...prev) / 20) * 20;

    const W = 720, H = 300, PAD_L = 52, PAD_R = 20, PAD_T = 20, PAD_B = 40;
    const x = (i) => PAD_L + (i * (W - PAD_L - PAD_R)) / Math.max(1, n - 1);
    const y = (v) => PAD_T + (1 - (v - minVal) / (maxVal - minVal || 1)) * (H - PAD_T - PAD_B);
    const line = (vals) => vals.map((v, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');

    const ticks = 4;
    const gridlines = Array.from({ length: ticks + 1 }, (_, i) => minVal + ((maxVal - minVal) * i) / ticks);

    el.innerHTML = `
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Monthly revenue for 2026 compared with 2025">
            ${gridlines.map(v => `
                <line x1="${PAD_L}" y1="${y(v)}" x2="${W - PAD_R}" y2="${y(v)}" stroke="var(--hairline)" stroke-width="1"/>
                <text x="${PAD_L - 8}" y="${y(v) + 4}" fill="var(--ink-3)" font-size="11" text-anchor="end" font-family="JetBrains Mono, monospace">${Math.round(v)}K</text>
            `).join('')}
            <path d="${line(prev)}" fill="none" stroke="var(--ink-3)" stroke-width="1.6" stroke-dasharray="1 4" stroke-linecap="round" opacity="0.7"/>
            <path d="${line(cur)}" fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
            ${months.map((m, i) => `
                <g class="chart-hit" data-i="${i}" style="cursor:pointer">
                    <rect x="${x(i) - (W - PAD_L - PAD_R) / (2 * Math.max(1, n - 1))}" y="${PAD_T}" width="${(W - PAD_L - PAD_R) / Math.max(1, n - 1)}" height="${H - PAD_T - PAD_B}" fill="transparent"/>
                    <circle cx="${x(i)}" cy="${y(cur[i])}" r="8" fill="transparent">
                        <title>${m} 2026: $${(cur[i] * 1000).toLocaleString()} · ${m} 2025: $${(prev[i] * 1000).toLocaleString()}</title>
                    </circle>
                    <text x="${x(i)}" y="${H - 12}" fill="var(--ink-3)" font-size="11" text-anchor="middle">${m}</text>
                </g>
            `).join('')}
        </svg>
    `;

    // Click a point for month details
    el.querySelectorAll('.chart-hit').forEach(hit => {
        hit.addEventListener('click', () => {
            const i = +hit.dataset.i;
            const m = months[i];
            Modal.detail({
                title: `${m} 2026 revenue`,
                content: `
                    <div class="detail-grid">
                        <div class="detail-item"><div class="di-label">2026</div><div class="di-value mono">$${(cur[i] * 1000).toLocaleString()}</div></div>
                        <div class="detail-item"><div class="di-label">2025</div><div class="di-value mono">$${(prev[i] * 1000).toLocaleString()}</div></div>
                        <div class="detail-item"><div class="di-label">Change</div><div class="di-value">${cur[i] > prev[i] ? '+' : ''}${(((cur[i] - prev[i]) / prev[i]) * 100).toFixed(1)}%</div></div>
                        <div class="detail-item"><div class="di-label">Difference</div><div class="di-value mono">$${Math.round((cur[i] - prev[i]) * 1000).toLocaleString()}</div></div>
                    </div>
                `,
            });
        });
    });
}

const ACTIVITY_ICONS = {
    payment: '<svg viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/></svg>',
    customer: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/></svg>',
    order: '<svg viewBox="0 0 24 24"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>',
    ticket: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m9 9 6 6"/><path d="m15 9-6 6"/></svg>',
    renewal: '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>',
};

function activityRow(icon, title, meta, time, moduleLink) {
    return `
        <div class="activity-item" data-module-link="${moduleLink}" role="button" tabindex="0">
            <div class="activity-icon">${ACTIVITY_ICONS[icon]}</div>
            <div class="activity-content">
                <div class="activity-title">${title}</div>
                <div class="activity-meta">${meta}</div>
            </div>
            <div class="activity-time">${time}</div>
        </div>
    `;
}

function productRow(name, category, amount, count, pct) {
    return `
        <div class="product-item">
            <div class="product-row">
                <div><span class="product-name">${name}</span><span class="product-category">${category}</span></div>
                <div class="product-amount">${amount}</div>
            </div>
            <div class="product-bar"><div class="product-bar-fill" style="width: ${pct}%"></div></div>
            <div class="product-row">
                <span class="product-count">${count}</span>
            </div>
        </div>
    `;
}

export function init() {
    renderChart();

    // Chart range filter
    document.getElementById('chartRange')?.addEventListener('change', (e) => {
        range = parseInt(e.target.value, 10);
        renderChart();
        Toast.info(`Showing last ${range} months`);
    });

    // Export dashboard data
    document.getElementById('dashExport')?.addEventListener('click', () => {
        const data = MONTHS.map((m, i) => ({
            month: `${m} 2026`,
            revenue_2026: Math.round(REVENUE['2026'][i] * 1000),
            revenue_2025: Math.round(REVENUE['2025'][i] * 1000),
        }));
        if (TableUtils.exportCSV(data, 'ektazept-dashboard-2026.csv')) {
            Toast.success('Dashboard data exported to CSV');
        } else {
            Toast.error('Nothing to export');
        }
    });

    // Module links (activity rows, KPI cards, view-all)
    document.querySelectorAll('[data-module-link]').forEach(el => {
        if (!el.dataset.moduleLink) return;
        const go = (e) => {
            e.preventDefault();
            e.stopPropagation();
            window.erpApp.navigate(el.dataset.moduleLink);
        };
        el.addEventListener('click', go);
        el.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(e); });
    });

    // KPI cards without a module target open a detail modal
    document.querySelectorAll('.kpi-card[data-kpi]').forEach(card => {
        const open = () => {
            const key = card.dataset.kpi;
            if (key === 'revenue') {
                Modal.detail({
                    title: 'Revenue this month',
                    content: `
                        <div class="detail-grid">
                            <div class="detail-item"><div class="di-label">December 2026</div><div class="di-value mono">$124,500</div></div>
                            <div class="detail-item"><div class="di-label">November 2026</div><div class="di-value mono">$110,600</div></div>
                            <div class="detail-item"><div class="di-label">Change</div><div class="di-value">+12.5%</div></div>
                            <div class="detail-item"><div class="di-label">Year to date</div><div class="di-value mono">$1,190,800</div></div>
                        </div>
                        <h3>Top contributors</h3>
                        <div class="detail-list">
                            <div class="detail-row"><span class="dr-label">Enterprise plan</span><span class="dr-value mono">$45,320</span></div>
                            <div class="detail-row"><span class="dr-label">Professional services</span><span class="dr-value mono">$32,100</span></div>
                            <div class="detail-row"><span class="dr-label">Premium support</span><span class="dr-value mono">$28,450</span></div>
                        </div>
                    `,
                });
            } else if (key === 'conversion') {
                Modal.detail({
                    title: 'Conversion funnel',
                    content: `
                        <div class="detail-list">
                            <div class="detail-row"><span class="dr-label">Visitors</span><span class="dr-value mono">48,210</span></div>
                            <div class="detail-row"><span class="dr-label">Sign-ups</span><span class="dr-value mono">11,948</span></div>
                            <div class="detail-row"><span class="dr-label">Trials started</span><span class="dr-value mono">6,014</span></div>
                            <div class="detail-row"><span class="dr-label">Paid conversions</span><span class="dr-value mono">1,492</span></div>
                            <div class="detail-row"><span class="dr-label">Visitor → paid</span><span class="dr-value">3.1%</span></div>
                            <div class="detail-row"><span class="dr-label">Trial → paid</span><span class="dr-value">24.8%</span></div>
                        </div>
                    `,
                });
            }
        };
        card.addEventListener('click', (e) => {
            if (card.dataset.moduleLink) return; // module cards navigate instead
            open();
        });
        card.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !card.dataset.moduleLink) open(); });
    });

    // Open-order rows navigate to Orders
    document.querySelectorAll('tr[data-order-id]').forEach(tr => {
        tr.addEventListener('click', () => window.erpApp.navigate('orders'));
    });
}
