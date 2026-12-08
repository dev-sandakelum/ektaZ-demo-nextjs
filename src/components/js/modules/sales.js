// Sales Module — deal pipeline, forecast chart, team leaderboard
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import FormUtils from '../utils/forms.js';
import TableUtils from '../utils/table.js';

const STAGES = ['Prospecting', 'Proposal', 'Negotiation', 'Closed won', 'Closed lost'];
const STAGE_BADGE = {
    'Prospecting': 'status-neutral', 'Proposal': 'status-info', 'Negotiation': 'status-warning',
    'Closed won': 'status-success', 'Closed lost': 'status-error',
};

export function render() {
    const deals = Storage.load('deals');
    const open = deals.filter(d => !d.stage.startsWith('Closed'));
    const won = deals.filter(d => d.stage === 'Closed won');
    const pipeline = open.reduce((s, d) => s + d.value, 0);
    const weighted = open.reduce((s, d) => s + (d.value * d.probability) / 100, 0);

    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Sales</h1>
                <p class="page-description">Pipeline, forecasting, and team performance</p>
            </div>
            <div style="display:flex;gap:8px;">
                <button class="btn btn-secondary" id="dealsExport">Export</button>
                <button class="btn btn-primary" id="dealCreateBtn">
                    <svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                    New deal
                </button>
            </div>
        </div>

        <!-- KPIs -->
        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-label">Open pipeline</div>
                <div class="kpi-value">$${(pipeline / 1000).toFixed(0)}K</div>
                <div class="kpi-change">${open.length} active deals</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Weighted forecast</div>
                <div class="kpi-value">$${(weighted / 1000).toFixed(0)}K</div>
                <div class="kpi-change">probability-adjusted</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Won this quarter</div>
                <div class="kpi-value">$${(won.reduce((s, d) => s + d.value, 0) / 1000).toFixed(0)}K</div>
                <div class="kpi-change">${won.length} closed won</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Win rate</div>
                <div class="kpi-value">${deals.filter(d => d.stage.startsWith('Closed')).length ? Math.round((won.length / deals.filter(d => d.stage.startsWith('Closed')).length) * 100) : 0}%</div>
                <div class="kpi-change">won / all closed</div>
            </div>
        </div>

        <div class="dashboard-grid" style="grid-template-columns: 1.6fr 1fr; margin-bottom:16px;">
            <!-- Pipeline board -->
            <div class="dashboard-card span-2">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">Pipeline</h3>
                        <p class="card-subtitle">Drag deals between stages</p>
                    </div>
                </div>
                <div class="card-content">
                    <div class="kanban-board cols-5" id="dealBoard" style="grid-template-columns:repeat(5,minmax(150px,1fr));">
                        ${STAGES.map(stage => {
                            const colDeals = deals.filter(d => d.stage === stage);
                            const total = colDeals.reduce((s, d) => s + d.value, 0);
                            return `
                                <div class="kanban-col" data-stage="${stage}">
                                    <div class="kanban-col-header">
                                        <span class="kanban-col-title">${stage}</span>
                                        <span class="kanban-count">$${(total / 1000).toFixed(0)}K</span>
                                    </div>
                                    ${colDeals.map(d => `
                                        <div class="kanban-card" draggable="true" data-deal-id="${d.id}" role="button" tabindex="0">
                                            <div class="kanban-card-title">${esc(d.name)}</div>
                                            <div style="font-size:12px;color:var(--ink-3);margin-bottom:6px;">${esc(d.customer)}</div>
                                            <div class="kanban-card-meta">
                                                <span class="mono" style="font-size:12px;font-weight:500;">$${(d.value / 1000).toFixed(0)}K</span>
                                                <span class="priority-tag priority-${d.probability >= 70 ? 'Urgent' : d.probability >= 40 ? 'High' : 'Low'}">${d.probability}%</span>
                                            </div>
                                        </div>
                                    `).join('')}
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            </div>

            <!-- Team leaderboard -->
            <div class="dashboard-card">
                <div class="card-header"><h3 class="card-title">Team leaderboard</h3><span class="card-subtitle">by closed revenue</span></div>
                <div class="card-content">
                    <div class="product-list">
                        ${leaderboard(deals).map((row, i) => `
                            <div class="product-item">
                                <div class="product-row">
                                    <div><span class="product-name">${esc(row.name)}</span><span class="product-category">${row.won} won · ${row.open} open</span></div>
                                    <div class="product-amount">$${(row.revenue / 1000).toFixed(0)}K</div>
                                </div>
                                <div class="product-bar"><div class="product-bar-fill" style="width:${row.pct}%"></div></div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>

            <!-- Forecast chart -->
            <div class="dashboard-card">
                <div class="card-header"><h3 class="card-title">Quarterly forecast</h3><span class="card-subtitle">weighted by probability</span></div>
                <div class="card-content">
                    <div class="detail-list">
                        ${['Prospecting', 'Proposal', 'Negotiation'].map(stage => {
                            const stageDeals = deals.filter(d => d.stage === stage);
                            const w = stageDeals.reduce((s, d) => s + (d.value * d.probability) / 100, 0);
                            const t = stageDeals.reduce((s, d) => s + d.value, 0);
                            return `<div class="detail-row"><span class="dr-label">${stage} (${stageDeals.length})</span><span class="dr-value mono">$${Math.round(w / 1000)}K of $${Math.round(t / 1000)}K</span></div>`;
                        }).join('')}
                        <div class="detail-row"><span class="dr-label"><strong>Total forecast</strong></span><span class="dr-value mono">$${Math.round(weighted / 1000)}K</span></div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function leaderboard(deals) {
    const owners = [...new Set(deals.map(d => d.owner))];
    const rows = owners.map(name => {
        const mine = deals.filter(d => d.owner === name);
        const wonRev = mine.filter(d => d.stage === 'Closed won').reduce((s, d) => s + d.value, 0);
        return { name, revenue: wonRev, won: mine.filter(d => d.stage === 'Closed won').length, open: mine.filter(d => !d.stage.startsWith('Closed')).length };
    }).sort((a, b) => b.revenue - a.revenue);
    const max = Math.max(...rows.map(r => r.revenue), 1);
    return rows.map(r => ({ ...r, pct: (r.revenue / max) * 100 }));
}

/* ---------- Create / Edit deal ---------- */
function openDealForm(deal = null) {
    const customers = Storage.load('customers').map(c => c.name);
    const employees = Storage.load('employees').map(e => e.name);
    const fields = `
        ${FormUtils.field({ name: 'name', label: 'Deal name', required: true, value: deal?.name || '' })}
        ${FormUtils.field({ name: 'customer', label: 'Customer', type: 'select', required: true, value: deal?.customer || '', options: customers })}
        <div class="form-row">
            ${FormUtils.field({ name: 'stage', label: 'Stage', type: 'select', required: true, value: deal?.stage || 'Prospecting', options: STAGES, half: true })}
            ${FormUtils.field({ name: 'value', label: 'Value (USD)', type: 'number', min: 1, required: true, value: deal?.value ?? '', half: true })}
        </div>
        <div class="form-row">
            ${FormUtils.field({ name: 'owner', label: 'Owner', type: 'select', required: true, value: deal?.owner || '', options: employees, half: true })}
            ${FormUtils.field({ name: 'closeDate', label: 'Expected close', type: 'date', required: true, value: deal?.closeDate || '', half: true })}
        </div>
        ${FormUtils.field({ name: 'probability', label: `Probability: <span id="probOut">${deal?.probability ?? 50}</span>%`, type: 'range', min: 0, max: 100, step: 5, value: deal?.probability ?? 50 })}
    `;

    Modal.form({
        title: deal ? `Edit ${deal.name}` : 'New deal',
        fields,
        submitLabel: deal ? 'Save changes' : 'Create deal',
        onSubmit: (form) => {
            if (!FormUtils.validate(form)) return false;
            const data = FormUtils.getData(form);
            data.value = Number(data.value);
            data.probability = Number(data.probability);
            if (data.stage === 'Closed won') data.probability = 100;
            if (data.stage === 'Closed lost') data.probability = 0;
            if (deal) {
                Storage.update('deals', deal.id, data);
                Toast.success(`Deal ${data.name} updated`);
            } else {
                Storage.create('deals', { ...data, id: Storage.nextId('deals', 'DEA') });
                Toast.success(`Deal ${data.name} created`);
            }
            window.erpApp.reload();
        },
        onMount: (root) => {
            const slider = root.querySelector('input[name="probability"]');
            slider.addEventListener('input', () => root.querySelector('#probOut').textContent = slider.value);
        },
    });
}

function viewDeal(id) {
    const deal = Storage.load('deals').find(d => d.id === id);
    if (!deal) return;
    Modal.detail({
        title: deal.name,
        content: `
            <div class="detail-grid">
                <div class="detail-item"><div class="di-label">Customer</div><div class="di-value">${esc(deal.customer)}</div></div>
                <div class="detail-item"><div class="di-label">Stage</div><div class="di-value"><span class="status-badge ${STAGE_BADGE[deal.stage]}">${deal.stage}</span></div></div>
                <div class="detail-item"><div class="di-label">Value</div><div class="di-value mono">$${Number(deal.value).toLocaleString()}</div></div>
                <div class="detail-item"><div class="di-label">Probability</div><div class="di-value">${deal.probability}%</div></div>
                <div class="detail-item"><div class="di-label">Owner</div><div class="di-value">${esc(deal.owner)}</div></div>
                <div class="detail-item"><div class="di-label">Expected close</div><div class="di-value mono">${deal.closeDate}</div></div>
            </div>
            <h3>Weighted value</h3>
            <p>$${Math.round((deal.value * deal.probability) / 100).toLocaleString()} (${deal.probability}% of $${Number(deal.value).toLocaleString()})</p>
        `,
        actions: [
            { label: 'Edit', primary: true, onClick: () => openDealForm(deal) },
            { label: 'Delete', danger: true, onClick: () => {
                Modal.confirm({
                    title: 'Delete deal',
                    message: `Delete deal "${deal.name}"?`,
                    confirmLabel: 'Delete',
                    danger: true,
                    onConfirm: () => { Storage.delete('deals', deal.id); Toast.success('Deal deleted'); window.erpApp.reload(); },
                });
            } },
        ],
    });
}

export function init() {
    document.getElementById('dealCreateBtn')?.addEventListener('click', () => openDealForm());
    document.getElementById('dealsExport')?.addEventListener('click', () => {
        TableUtils.exportCSV(Storage.load('deals'), 'ektazept-deals.csv');
        Toast.success('Deals exported');
    });

    // Kanban DnD
    const board = document.getElementById('dealBoard');
    if (board) {
        let draggedId = null;
        board.querySelectorAll('.kanban-card').forEach(card => {
            card.addEventListener('dragstart', (e) => {
                draggedId = card.dataset.dealId;
                card.classList.add('dragging');
                e.dataTransfer.effectAllowed = 'move';
            });
            card.addEventListener('dragend', () => {
                card.classList.remove('dragging');
                board.querySelectorAll('.kanban-col').forEach(c => c.classList.remove('drag-over'));
            });
            card.addEventListener('click', () => viewDeal(card.dataset.dealId));
        });
        board.querySelectorAll('.kanban-col').forEach(col => {
            col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('drag-over'); });
            col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
            col.addEventListener('drop', (e) => {
                e.preventDefault();
                col.classList.remove('drag-over');
                const stage = col.dataset.stage;
                const deal = Storage.load('deals').find(d => d.id === draggedId);
                if (deal && deal.stage !== stage) {
                    const patch = { stage };
                    if (stage === 'Closed won') patch.probability = 100;
                    if (stage === 'Closed lost') patch.probability = 0;
                    Storage.update('deals', draggedId, patch);
                    Toast.success(`${deal.name} → ${stage}`);
                    window.erpApp.reload();
                }
            });
        });
    }
}
