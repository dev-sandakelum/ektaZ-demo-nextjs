// Marketing Module — campaigns with ROI, budget tracking, lead sources
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import FormUtils from '../utils/forms.js';
import TableUtils from '../utils/table.js';

const CHANNELS = ['Email', 'Social', 'Events', 'Search', 'Content'];
const STATUS_BADGE = { 'Active': 'status-success', 'Scheduled': 'status-info', 'Completed': 'status-neutral', 'Paused': 'status-warning' };

export function render() {
    const campaigns = Storage.load('campaigns');
    const active = campaigns.filter(c => c.status === 'Active');
    const totalSpent = campaigns.reduce((s, c) => s + c.spent, 0);
    const totalLeads = campaigns.reduce((s, c) => s + c.leads, 0);
    const totalConv = campaigns.reduce((s, c) => s + c.conversions, 0);

    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Marketing</h1>
                <p class="page-description">Campaigns, spend, and return on investment</p>
            </div>
            <div style="display:flex;gap:8px;">
                <button class="btn btn-secondary" id="mktExport">Export</button>
                <button class="btn btn-primary" id="campaignCreateBtn">
                    <svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                    New campaign
                </button>
            </div>
        </div>

        <!-- KPIs -->
        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-label">Active campaigns</div>
                <div class="kpi-value">${active.length}</div>
                <div class="kpi-change">of ${campaigns.length} total</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Spend to date</div>
                <div class="kpi-value">$${totalSpent.toLocaleString()}</div>
                <div class="kpi-change">$${campaigns.reduce((s, c) => s + c.budget, 0).toLocaleString()} budgeted</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Leads generated</div>
                <div class="kpi-value">${totalLeads.toLocaleString()}</div>
                <div class="kpi-change">across all campaigns</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Conversions</div>
                <div class="kpi-value">${totalConv}</div>
                <div class="kpi-change">${totalLeads ? ((totalConv / totalLeads) * 100).toFixed(1) : 0}% lead → customer</div>
            </div>
        </div>

        <!-- Campaigns -->
        <div class="filters-bar">
            <div class="filter-tabs">
                <button class="filter-tab active" data-status="all">All</button>
                <button class="filter-tab" data-status="Active">Active</button>
                <button class="filter-tab" data-status="Scheduled">Scheduled</button>
                <button class="filter-tab" data-status="Completed">Completed</button>
            </div>
            <div class="filter-actions">
                <div class="search-box">
                    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
                    <input type="text" placeholder="Search campaigns" class="search-box-input" id="mktSearch">
                </div>
            </div>
        </div>

        <div class="projects-grid" id="campaignGrid">
            ${campaigns.map(c => {
                const pct = c.budget ? Math.min(100, Math.round((c.spent / c.budget) * 100)) : 0;
                const cpl = c.leads ? (c.spent / c.leads).toFixed(2) : '—';
                return `
                    <div class="project-card" data-status="${c.status}">
                        <div class="project-header">
                            <div>
                                <h3 class="project-name">${esc(c.name)}</h3>
                                <p class="project-client">${c.channel}</p>
                            </div>
                            <span class="status-badge ${STATUS_BADGE[c.status]}">${c.status}</span>
                        </div>
                        <div class="project-progress-section">
                            <div class="project-progress-header">
                                <span class="progress-label">Budget used</span>
                                <span class="progress-value">$${c.spent.toLocaleString()} / $${c.budget.toLocaleString()}</span>
                            </div>
                            <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
                        </div>
                        <div class="project-details-grid">
                            <div class="project-detail"><div class="detail-label">Leads</div><div class="detail-value mono">${c.leads}</div></div>
                            <div class="project-detail"><div class="detail-label">Conversions</div><div class="detail-value mono">${c.conversions}</div></div>
                            <div class="project-detail"><div class="detail-label">Cost / lead</div><div class="detail-value mono">${cpl !== '—' ? '$' + cpl : '—'}</div></div>
                            <div class="project-detail"><div class="detail-label">Conv. rate</div><div class="detail-value">${c.leads ? ((c.conversions / c.leads) * 100).toFixed(1) : 0}%</div></div>
                        </div>
                        <div class="project-actions">
                            <button class="btn btn-secondary btn-sm" data-edit="${c.id}">Edit</button>
                            <button class="btn btn-secondary btn-sm" data-toggle="${c.id}">${c.status === 'Paused' ? 'Resume' : 'Pause'}</button>
                            <button class="icon-btn" data-del="${c.id}" title="Delete campaign"><svg viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

function openCampaignForm(campaign = null) {
    const fields = `
        ${FormUtils.field({ name: 'name', label: 'Campaign name', required: true, value: campaign?.name || '' })}
        <div class="form-row">
            ${FormUtils.field({ name: 'channel', label: 'Channel', type: 'select', required: true, value: campaign?.channel || 'Email', options: CHANNELS, half: true })}
            ${FormUtils.field({ name: 'status', label: 'Status', type: 'select', required: true, value: campaign?.status || 'Scheduled', options: ['Scheduled', 'Active', 'Paused', 'Completed'], half: true })}
        </div>
        <div class="form-row">
            ${FormUtils.field({ name: 'budget', label: 'Budget (USD)', type: 'number', min: 1, required: true, value: campaign?.budget ?? '', half: true })}
            ${FormUtils.field({ name: 'spent', label: 'Spent (USD)', type: 'number', min: 0, value: campaign?.spent ?? 0, half: true })}
        </div>
        <div class="form-row">
            ${FormUtils.field({ name: 'leads', label: 'Leads generated', type: 'number', min: 0, value: campaign?.leads ?? 0, half: true })}
            ${FormUtils.field({ name: 'conversions', label: 'Conversions', type: 'number', min: 0, value: campaign?.conversions ?? 0, half: true })}
        </div>
    `;
    Modal.form({
        title: campaign ? `Edit ${campaign.name}` : 'New campaign',
        fields,
        submitLabel: campaign ? 'Save changes' : 'Create campaign',
        onSubmit: (form) => {
            if (!FormUtils.validate(form)) return false;
            const d = FormUtils.getData(form);
            ['budget', 'spent', 'leads', 'conversions'].forEach(k => d[k] = Number(d[k] || 0));
            if (d.spent > d.budget) Toast.warning('Spend exceeds budget');
            if (campaign) {
                Storage.update('campaigns', campaign.id, d);
                Toast.success('Campaign updated');
            } else {
                Storage.create('campaigns', { ...d, id: Storage.nextId('campaigns', 'CMP') });
                Toast.success(`Campaign "${d.name}" created`);
            }
            window.erpApp.reload();
        },
    });
}

export function init() {
    document.getElementById('campaignCreateBtn')?.addEventListener('click', () => openCampaignForm());
    document.getElementById('mktExport')?.addEventListener('click', () => {
        TableUtils.exportCSV(Storage.load('campaigns'), 'ektazept-campaigns.csv');
        Toast.success('Campaigns exported');
    });

    document.getElementById('campaignGrid')?.addEventListener('click', (e) => {
        const edit = e.target.closest('[data-edit]');
        const toggle = e.target.closest('[data-toggle]');
        const del = e.target.closest('[data-del]');
        if (edit) {
            openCampaignForm(Storage.load('campaigns').find(c => c.id === edit.dataset.edit));
        } else if (toggle) {
            const c = Storage.load('campaigns').find(x => x.id === toggle.dataset.toggle);
            if (c) {
                Storage.update('campaigns', c.id, { status: c.status === 'Paused' ? 'Active' : 'Paused' });
                Toast.success(`${c.name} ${c.status === 'Paused' ? 'resumed' : 'paused'}`);
                window.erpApp.reload();
            }
        } else if (del) {
            const c = Storage.load('campaigns').find(x => x.id === del.dataset.del);
            Modal.confirm({
                title: 'Delete campaign',
                message: `Delete "${c?.name}"?`,
                confirmLabel: 'Delete',
                danger: true,
                onConfirm: () => { Storage.delete('campaigns', c.id); Toast.success('Campaign deleted'); window.erpApp.reload(); },
            });
        }
    });

    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const s = tab.dataset.status;
            document.querySelectorAll('.project-card').forEach(card => {
                card.style.display = (s === 'all' || card.dataset.status === s) ? '' : 'none';
            });
        });
    });
    document.getElementById('mktSearch')?.addEventListener('input', (e) => {
        const q = e.target.value.toLowerCase();
        document.querySelectorAll('.project-card').forEach(card => {
            card.style.display = card.textContent.toLowerCase().includes(q) ? '' : 'none';
        });
    });
}
