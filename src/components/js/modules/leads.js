// Leads Module — kanban pipeline with drag & drop, table view, lead scoring
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import FormUtils from '../utils/forms.js';
import TableUtils from '../utils/table.js';

const STAGES = [
    { key: 'New', label: 'New' },
    { key: 'Contacted', label: 'Contacted' },
    { key: 'Qualified', label: 'Qualified' },
    { key: 'Converted', label: 'Converted' },
];

let view = 'kanban';

export function render() {
    const leads = Storage.load('leads');

    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Leads</h1>
                <p class="page-description">Pipeline, scoring, and conversion tracking</p>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
                <div class="segmented" id="leadViewToggle">
                    <button data-v="kanban" ${view === 'kanban' ? 'class="active"' : ''}>Board</button>
                    <button data-v="table" ${view === 'table' ? 'class="active"' : ''}>Table</button>
                </div>
                <button class="btn btn-primary" id="leadCreateBtn">
                    <svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                    Add lead
                </button>
            </div>
        </div>

        <!-- KPIs -->
        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-label">Open leads</div>
                <div class="kpi-value">${leads.filter(l => l.stage !== 'Converted').length}</div>
                <div class="kpi-change">across ${STAGES.length - 1} stages</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Pipeline value</div>
                <div class="kpi-value">$${(leads.filter(l => l.stage !== 'Converted').reduce((s, l) => s + l.value, 0) / 1000).toFixed(0)}K</div>
                <div class="kpi-change">weighted by score</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Avg score</div>
                <div class="kpi-value">${leads.length ? Math.round(leads.reduce((s, l) => s + l.score, 0) / leads.length) : 0}</div>
                <div class="kpi-change">out of 100</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Converted</div>
                <div class="kpi-value">${leads.filter(l => l.stage === 'Converted').length}</div>
                <div class="kpi-change">${leads.length ? ((leads.filter(l => l.stage === 'Converted').length / leads.length) * 100).toFixed(0) : 0}% conversion</div>
            </div>
        </div>

        ${view === 'kanban' ? renderKanban(leads) : renderTable(leads)}
    `;
}

function scoreClass(score) {
    if (score >= 80) return 'priority-Urgent';
    if (score >= 60) return 'priority-High';
    if (score >= 40) return 'priority-Medium';
    return 'priority-Low';
}

function renderKanban(leads) {
    return `
        <div class="kanban-board cols-4" id="leadBoard">
            ${STAGES.map(stage => {
                const colLeads = leads.filter(l => l.stage === stage.key);
                return `
                    <div class="kanban-col" data-stage="${stage.key}">
                        <div class="kanban-col-header">
                            <span class="kanban-col-title">${stage.label}</span>
                            <span class="kanban-count">${colLeads.length}</span>
                        </div>
                        ${colLeads.map(lead => `
                            <div class="kanban-card" draggable="true" data-lead-id="${lead.id}" role="button" tabindex="0">
                                <div class="kanban-card-title">${esc(lead.name)}</div>
                                <div style="font-size:12px;color:var(--ink-3);margin-bottom:8px;">${esc(lead.company)}</div>
                                <div class="kanban-card-meta">
                                    <span class="priority-tag ${scoreClass(lead.score)}">Score ${lead.score}</span>
                                    <span class="mono" style="font-size:12px;color:var(--ink);">$${(lead.value / 1000).toFixed(0)}K</span>
                                </div>
                                <div class="kanban-card-foot">
                                    <span>${esc(lead.source)}</span>
                                    <span style="margin-left:auto;">${esc(lead.owner?.split(' ')[0] || '')}</span>
                                </div>
                            </div>
                        `).join('') || `<div style="color:var(--ink-3);font-size:12.5px;padding:8px 4px;">Drop leads here</div>`}
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

function renderTable(leads) {
    return `
        <div class="filters-bar">
            <div class="filter-tabs">
                <button class="filter-tab active" data-stage="all">All leads</button>
                ${STAGES.map(s => `<button class="filter-tab" data-stage="${s.key}">${s.label}</button>`).join('')}
            </div>
            <div class="filter-actions">
                <div class="search-box">
                    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
                    <input type="text" placeholder="Search leads" class="search-box-input" id="leadSearch">
                </div>
            </div>
        </div>
        <div class="table-container" id="leadTable">
            <div class="table-scroll">
                <table class="data-table">
                    <thead>
                        <tr><th>Name</th><th>Company</th><th>Source</th><th>Score</th><th>Value</th><th>Stage</th><th>Owner</th><th></th></tr>
                    </thead>
                    <tbody>
                        ${leads.map(l => `
                            <tr data-lead-id="${l.id}">
                                <td class="table-primary">${esc(l.name)}</td>
                                <td>${esc(l.company)}</td>
                                <td class="table-secondary">${esc(l.source)}</td>
                                <td><span class="priority-tag ${scoreClass(l.score)}">${l.score}</span></td>
                                <td class="table-value">$${Number(l.value).toLocaleString()}</td>
                                <td><span class="status-badge ${l.stage === 'Converted' ? 'status-success' : (l.stage === 'Qualified' ? 'status-info' : 'status-neutral')}">${l.stage}</span></td>
                                <td class="table-secondary">${esc(l.owner)}</td>
                                <td>
                                    <div class="table-actions">
                                        <button class="icon-btn" data-view="${l.id}" title="View lead"><svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
                                    </div>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

/* ---------- Create / Edit ---------- */
function openLeadForm(lead = null) {
    const employees = Storage.load('employees').map(e => e.name);
    const fields = `
        ${FormUtils.field({ name: 'name', label: 'Contact name', required: true, value: lead?.name || '' })}
        ${FormUtils.field({ name: 'company', label: 'Company', required: true, value: lead?.company || '' })}
        <div class="form-row">
            ${FormUtils.field({ name: 'email', label: 'Email', type: 'email', required: true, value: lead?.email || '', half: true })}
            ${FormUtils.field({ name: 'phone', label: 'Phone', type: 'tel', required: true, value: lead?.phone || '', half: true })}
        </div>
        <div class="form-row">
            ${FormUtils.field({ name: 'source', label: 'Source', type: 'select', required: true, value: lead?.source || 'Website', options: ['Website', 'Referral', 'LinkedIn', 'Trade show', 'Cold call'], half: true })}
            ${FormUtils.field({ name: 'stage', label: 'Stage', type: 'select', required: true, value: lead?.stage || 'New', options: STAGES.map(s => s.key), half: true })}
        </div>
        <div class="form-row">
            ${FormUtils.field({ name: 'value', label: 'Potential value (USD)', type: 'number', min: 0, required: true, value: lead?.value ?? '', half: true })}
            ${FormUtils.field({ name: 'owner', label: 'Owner', type: 'select', required: true, value: lead?.owner || '', options: employees.length ? employees : ['Mike Chen'], half: true })}
        </div>
        ${FormUtils.field({ name: 'score', label: `Score: <span id="scoreOut">${lead?.score ?? 50}</span> / 100`, type: 'range', min: 0, max: 100, step: 5, value: lead?.score ?? 50 })}
    `;

    Modal.form({
        title: lead ? `Edit ${lead.name}` : 'Add lead',
        fields,
        submitLabel: lead ? 'Save changes' : 'Add lead',
        onSubmit: (form) => {
            if (!FormUtils.validate(form)) return false;
            const data = FormUtils.getData(form);
            data.score = Number(data.score || 0);
            data.value = Number(data.value || 0);
            if (lead) {
                Storage.update('leads', lead.id, data);
                Toast.success(`Lead ${data.name} updated`);
            } else {
                Storage.create('leads', { ...data, id: Storage.nextId('leads', 'LEA'), createdAt: isoDate(new Date()) });
                Toast.success(`Lead ${data.name} added`);
            }
            window.erpApp.reload();
        },
        onMount: (root) => {
            const slider = root.querySelector('input[name="score"]');
            slider.addEventListener('input', () => root.querySelector('#scoreOut').textContent = slider.value);
        },
    });
}

/* ---------- Lead details ---------- */
function viewLead(id) {
    const lead = Storage.load('leads').find(l => l.id === id);
    if (!lead) return;
    Modal.detail({
        title: lead.name,
        content: `
            <div class="detail-grid">
                <div class="detail-item"><div class="di-label">Company</div><div class="di-value">${esc(lead.company)}</div></div>
                <div class="detail-item"><div class="di-label">Stage</div><div class="di-value">${lead.stage}</div></div>
                <div class="detail-item"><div class="di-label">Email</div><div class="di-value mono">${esc(lead.email)}</div></div>
                <div class="detail-item"><div class="di-label">Phone</div><div class="di-value mono">${esc(lead.phone)}</div></div>
                <div class="detail-item"><div class="di-label">Source</div><div class="di-value">${esc(lead.source)}</div></div>
                <div class="detail-item"><div class="di-label">Owner</div><div class="di-value">${esc(lead.owner)}</div></div>
                <div class="detail-item"><div class="di-label">Score</div><div class="di-value"><span class="priority-tag ${scoreClass(lead.score)}">${lead.score}/100</span></div></div>
                <div class="detail-item"><div class="di-label">Potential value</div><div class="di-value mono">$${Number(lead.value).toLocaleString()}</div></div>
            </div>
            <h3>Stage progression</h3>
            <p>${stageHint(lead.stage)}</p>
        `,
        actions: [
            { label: 'Edit', primary: true, onClick: () => openLeadForm(lead) },
            { label: 'Delete', danger: true, onClick: () => deleteLead(id) },
        ],
    });
}

function stageHint(stage) {
    return {
        'New': 'New lead — reach out within 24 hours to qualify interest.',
        'Contacted': 'First contact made. Schedule a discovery call.',
        'Qualified': 'Budget and need confirmed. Move to a deal in Sales.',
        'Converted': 'Converted to a customer. See CRM for the account.',
    }[stage] || '';
}

function deleteLead(id) {
    const lead = Storage.load('leads').find(l => l.id === id);
    Modal.confirm({
        title: 'Delete lead',
        message: `Delete lead ${lead?.name}? This cannot be undone.`,
        confirmLabel: 'Delete',
        danger: true,
        onConfirm: () => {
            Storage.delete('leads', id);
            Toast.success(`Lead ${lead?.name} deleted`);
            window.erpApp.reload();
        },
    });
}

export function init() {
    document.getElementById('leadCreateBtn')?.addEventListener('click', () => openLeadForm());

    // View toggle
    document.querySelectorAll('#leadViewToggle button').forEach(btn => {
        btn.addEventListener('click', () => {
            view = btn.dataset.v;
            window.erpApp.reload();
        });
    });

    // Kanban drag & drop
    const board = document.getElementById('leadBoard');
    if (board) {
        let draggedId = null;
        board.querySelectorAll('.kanban-card').forEach(card => {
            card.addEventListener('dragstart', (e) => {
                draggedId = card.dataset.leadId;
                card.classList.add('dragging');
                e.dataTransfer.effectAllowed = 'move';
            });
            card.addEventListener('dragend', () => {
                card.classList.remove('dragging');
                board.querySelectorAll('.kanban-col').forEach(c => c.classList.remove('drag-over'));
            });
            card.addEventListener('click', () => viewLead(card.dataset.leadId));
        });
        board.querySelectorAll('.kanban-col').forEach(col => {
            col.addEventListener('dragover', (e) => {
                e.preventDefault();
                col.classList.add('drag-over');
            });
            col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
            col.addEventListener('drop', (e) => {
                e.preventDefault();
                col.classList.remove('drag-over');
                const stage = col.dataset.stage;
                const lead = Storage.load('leads').find(l => l.id === draggedId);
                if (lead && lead.stage !== stage) {
                    Storage.update('leads', draggedId, { stage });
                    Toast.success(`${lead.name} → ${stage}`);
                    window.erpApp.reload();
                }
            });
        });
    }

    // Table interactions
    document.getElementById('leadTable')?.addEventListener('click', (e) => {
        const view = e.target.closest('[data-view]');
        if (view) { viewLead(view.dataset.view); return; }
        const row = e.target.closest('tr[data-lead-id]');
        if (row) viewLead(row.dataset.leadId);
    });

    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const stage = tab.dataset.stage;
            document.querySelectorAll('#leadTable tbody tr').forEach(row => {
                const badge = row.querySelector('.status-badge');
                row.style.display = (stage === 'all' || badge?.textContent === stage) ? '' : 'none';
            });
        });
    });

    document.getElementById('leadSearch')?.addEventListener('input', (e) => {
        const q = e.target.value.toLowerCase();
        document.querySelectorAll('#leadTable tbody tr').forEach(row => {
            row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
        });
    });
}

function isoDate(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
