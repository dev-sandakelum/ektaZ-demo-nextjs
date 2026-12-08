// Analytics Module — charts, date range comparison, KPIs, export
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import TableUtils from '../utils/table.js';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DATA = {
    revenue: [78, 82, 91, 88, 97, 104, 109, 116, 112, 118, 121, 124.5],
    revenuePrev: [66, 68, 72, 73, 76, 79, 81, 84, 82, 85, 88, 90],
    customers: [1820, 1860, 1905, 1960, 2010, 2075, 2130, 2205, 2260, 2340, 2420, 2543],
    visitors: [32, 35, 38, 36, 42, 45, 47, 51, 46, 49, 54, 58],
};

let range = 12;

export function render() {
    const orders = Storage.load('orders');
    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Analytics</h1>
                <p class="page-description">Business performance across revenue, customers, and acquisition</p>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
                <div class="segmented" id="anRange">
                    <button data-r="3" ${range === 3 ? 'class="active"' : ''}>3 mo</button>
                    <button data-r="6" ${range === 6 ? 'class="active"' : ''}>6 mo</button>
                    <button data-r="12" ${range === 12 ? 'class="active"' : ''}>12 mo</button>
                </div>
                <button class="btn btn-secondary" id="anExport">Export CSV</button>
            </div>
        </div>

        <!-- KPIs with comparison vs previous period -->
        <div class="kpi-grid" id="anKpis"></div>

        <div class="dashboard-grid" style="margin-top:4px;">
            <div class="dashboard-card span-2">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">Revenue trend</h3>
                        <p class="card-subtitle" id="anChartSub"></p>
                    </div>
                </div>
                <div class="card-content"><div id="anLineChart"></div></div>
            </div>

            <div class="dashboard-card">
                <div class="card-header"><h3 class="card-title">Sales by category</h3></div>
                <div class="card-content"><div id="anPieChart"></div></div>
            </div>

            <div class="dashboard-card">
                <div class="card-header"><h3 class="card-title">Customer acquisition</h3></div>
                <div class="card-content"><div id="anBarChart"></div></div>
            </div>

            <div class="dashboard-card">
                <div class="card-header"><h3 class="card-title">Conversion funnel</h3></div>
                <div class="card-content">
                    ${funnelRow('Visitors', 48210, 100)}
                    ${funnelRow('Sign-ups', 11948, 25)}
                    ${funnelRow('Trials started', 6014, 12.5)}
                    ${funnelRow('Paid conversions', 1492, 3.1)}
                </div>
            </div>
        </div>
    `;
}

function funnelRow(label, value, pct) {
    return `
        <div class="product-item" style="margin-bottom:10px;">
            <div class="product-row">
                <span class="product-name">${label}</span>
                <span class="product-amount">${value.toLocaleString()}</span>
            </div>
            <div class="product-bar"><div class="product-bar-fill" style="width:${pct}%"></div></div>
        </div>
    `;
}

function updateCharts() {
    const n = range;
    const months = MONTHS.slice(12 - n);
    const rev = DATA.revenue.slice(12 - n);
    const revPrev = DATA.revenuePrev.slice(12 - n);
    const cust = DATA.customers.slice(12 - n);
    const visitors = DATA.visitors.slice(12 - n);

    // KPIs: current vs previous period sums
    const revSum = rev.reduce((a, b) => a + b, 0);
    const revPrevSum = revPrev.reduce((a, b) => a + b, 0);
    const delta = ((revSum - revPrevSum) / revPrevSum) * 100;
    const custDelta = ((cust[cust.length - 1] - cust[0]) / cust[0]) * 100;
    const visSum = visitors.reduce((a, b) => a + b, 0);

    document.getElementById('anKpis').innerHTML = `
        <div class="kpi-card">
            <div class="kpi-label">Revenue, last ${n} mo</div>
            <div class="kpi-value">$${Math.round(revSum * 1000).toLocaleString()}</div>
            <div class="kpi-change ${delta >= 0 ? 'positive' : 'negative'}">${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta).toFixed(1)}% vs previous ${n} mo</div>
        </div>
        <div class="kpi-card">
            <div class="kpi-label">Customer growth</div>
            <div class="kpi-value">+${(cust[cust.length - 1] - cust[0]).toLocaleString()}</div>
            <div class="kpi-change positive">+${custDelta.toFixed(1)}% over period</div>
        </div>
        <div class="kpi-card">
            <div class="kpi-label">Visitors, last ${n} mo</div>
            <div class="kpi-value">${(visSum * 1000).toLocaleString()}</div>
            <div class="kpi-change">+11.2% vs previous ${n} mo</div>
        </div>
        <div class="kpi-card">
            <div class="kpi-label">Trial → paid</div>
            <div class="kpi-value">24.8%</div>
            <div class="kpi-change">-2.1 pt vs previous ${n} mo</div>
        </div>
    `;

    document.getElementById('anChartSub').textContent = `Monthly revenue, 2026 (solid) vs 2025 (dashed), last ${n} months`;

    // Line chart
    const maxV = Math.ceil(Math.max(...rev, ...revPrev) / 20) * 20;
    const minV = Math.floor(Math.min(...rev, ...revPrev) / 20) * 20;
    const W = 720, H = 280, PL = 52, PR = 16, PT = 16, PB = 36;
    const x = (i) => PL + (i * (W - PL - PR)) / Math.max(1, n - 1);
    const y = (v) => PT + (1 - (v - minV) / (maxV - minV || 1)) * (H - PT - PB);
    const line = (vals) => vals.map((v, i) => `${i ? 'L' : 'M'} ${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');

    document.getElementById('anLineChart').innerHTML = `
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Revenue trend">
            ${[0, 1, 2, 3, 4].map(t => {
                const v = minV + ((maxV - minV) * t) / 4;
                return `<line x1="${PL}" y1="${y(v)}" x2="${W - PR}" y2="${y(v)}" stroke="var(--hairline)"/>
                <text x="${PL - 8}" y="${y(v) + 4}" fill="var(--ink-3)" font-size="11" text-anchor="end" font-family="JetBrains Mono,monospace">${Math.round(v)}K</text>`;
            }).join('')}
            <path d="${line(revPrev)}" fill="none" stroke="var(--ink-3)" stroke-width="1.6" stroke-dasharray="1 4" opacity="0.7"/>
            <path d="${line(rev)}" fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round"/>
            ${months.map((m, i) => `<text x="${x(i)}" y="${H - 12}" fill="var(--ink-3)" font-size="11" text-anchor="middle">${m}</text>`).join('')}
        </svg>
    `;

    // Pie chart (category share, drawn as SVG arcs)
    const cats = [
        { label: 'Subscriptions', value: 96, color: '#2B4ACB' },
        { label: 'Services', value: 52, color: '#7A96E8' },
        { label: 'Support', value: 34, color: '#B9C9F2' },
        { label: 'Add-ons', value: 18, color: '#DCE4FA' },
    ];
    const total = cats.reduce((s, c) => s + c.value, 0);
    let angle = -Math.PI / 2;
    const cx = 90, cy = 90, r = 72;
    const arcs = cats.map(c => {
        const frac = c.value / total;
        const end = angle + frac * Math.PI * 2;
        const large = frac > 0.5 ? 1 : 0;
        const x1 = cx + r * Math.cos(angle), y1 = cy + r * Math.sin(angle);
        const x2 = cx + r * Math.cos(end), y2 = cy + r * Math.sin(end);
        const path = `M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
        angle = end;
        return `<path d="${path}" fill="${c.color}"><title>${c.label}: $${c.value}K (${(frac * 100).toFixed(0)}%)</title></path>`;
    }).join('');

    document.getElementById('anPieChart').innerHTML = `
        <div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap;">
            <svg viewBox="0 0 180 180" width="180" height="180" role="img" aria-label="Sales by category">${arcs}</svg>
            <div style="display:flex;flex-direction:column;gap:8px;">
                ${cats.map(c => `
                    <div style="display:flex;align-items:center;gap:8px;font-size:13px;">
                        <span style="width:10px;height:10px;border-radius:3px;background:${c.color};"></span>
                        <span style="color:var(--ink-2);">${c.label}</span>
                        <span class="mono" style="margin-left:auto;color:var(--ink);">$${c.value}K</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `;

    // Bar chart (visitors)
    const maxB = Math.max(...visitors);
    document.getElementById('anBarChart').innerHTML = `
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Monthly visitors in thousands">
            ${visitors.map((v, i) => {
                const bw = (W - PL - PR) / n - 10;
                const h = (v / maxB) * (H - PT - PB);
                return `
                    <rect x="${PL + (i * (W - PL - PR)) / n + 5}" y="${H - PB - h}" width="${Math.max(8, bw)}" height="${h}" rx="4" fill="var(--accent)" opacity="0.85">
                        <title>${months[i]}: ${v * 1000} visitors</title>
                    </rect>
                    <text x="${PL + (i * (W - PL - PR)) / n + 5 + Math.max(8, bw) / 2}" y="${H - 12}" fill="var(--ink-3)" font-size="11" text-anchor="middle">${months[i]}</text>
                `;
            }).join('')}
        </svg>
    `;
}

export function init() {
    updateCharts();

    document.querySelectorAll('#anRange button').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#anRange button').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            range = parseInt(btn.dataset.r, 10);
            updateCharts();
        });
    });

    document.getElementById('anExport')?.addEventListener('click', () => {
        const rows = MONTHS.map((m, i) => ({
            month: m,
            revenue_k_usd: DATA.revenue[i],
            revenue_prev_k_usd: DATA.revenuePrev[i],
            total_customers: DATA.customers[i],
            visitors_k: DATA.visitors[i],
        })).slice(12 - range);
        TableUtils.exportCSV(rows, 'ektazept-analytics.csv');
        Toast.success(`Analytics exported (${range} months)`);
    });
}
