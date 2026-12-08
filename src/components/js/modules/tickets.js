// Tickets Module — support tickets with status, priority, SLA
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import FormUtils from '../utils/forms.js';

const STATUSES = ['Open', 'In progress', 'Resolved', 'Closed'];
const STATUS_BADGE = { 'Open': 'status-warning', 'In progress': 'status-info', 'Resolved': 'status-success', 'Closed': 'status-neutral' };
const PRIORITY_CLASS = { Urgent: 'priority-Urgent', High: 'priority-High', Medium: 'priority-Medium', Low: 'priority-Low' };

export function render() {
    const tickets = Storage.load('tickets');
    const employees = Storage.load('employees').map(e => e.name);
    const open = tickets.filter(t => ['Open', 'In progress'].includes(t.status));

    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Tickets</h1>
                <p class="page-description">Customer support with SLA tracking</p>
            </div>
            <button class="btn btn-primary" id="ticketCreateBtn">
                <svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                New ticket
            </button>
        </div>

        <!-- KPIs -->
        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-label">Open tickets</div>
                <div class="kpi-value">${open.length}</div>
                <div class="kpi-change">${open.filter(t => t.status === 'Open').length} unassigned or waiting</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Urgent / high</div>
                <div class="kpi-value">${tickets.filter(t => ['Urgent', 'High'].includes(t.priority) && t.status !== 'Closed').length}</div>
                <div class="kpi-change">needs attention first</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Resolved (all time)</div>
                <div class="kpi-value">${tickets.filter(t => t.status === 'Resolved').length}</div>
                <div class="kpi-change">plus ${tickets.filter(t => t.status === 'Closed').length} closed</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">SLA at risk</div>
                <div class="kpi-value">${tickets.filter(t => t.sla === 'At risk' && t.status !== 'Closed').length}</div>
                <div class="kpi-change">breach within 4h</div>
            </div>
        </div>

        <div class="filters-bar">
            <div class="filter-tabs">
                <button class="filter-tab active" data-status="all">All</button>
                ${STATUSES.map(s => `<button class="filter-tab" data-status="${s}">${s}</button>`).join('')}
            </div>
            <div class="filter-actions">
                <div class="search-box">
                    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
                    <input type="text" placeholder="Search tickets" class="search-box-input" id="ticketSearch">
                </div>
            </div>
        </div>

        <div class="table-container" id="ticketTable">
            <div class="table-scroll">
                <table class="data-table">
                    <thead><tr><th>Ticket</th><th>Subject</th><th>Customer</th><th>Priority</th><th>Assignee</th><th>Status</th><th>SLA</th><th></th></tr></thead>
                    <tbody>
                        ${tickets.map(t => `
                            <tr data-ticket-id="${t.id}" data-status="${t.status}">
                                <td class="mono table-primary">${t.id}</td>
                                <td>${esc(t.subject)}</td>
                                <td class="table-secondary">${esc(t.customer)}</td>
                                <td><span class="priority-tag ${PRIORITY_CLASS[t.priority]}">${t.priority}</span></td>
                                <td class="table-secondary">${esc(t.assignee)}</td>
                                <td><span class="status-badge ${STATUS_BADGE[t.status]}">${t.status}</span></td>
                                <td><span style="font-size:12.5px;color:${t.sla === 'At risk' ? 'var(--negative)' : 'var(--positive)'};">${t.sla}</span></td>
                                <td>
                                    <div class="table-actions">
                                        <button class="icon-btn" data-view="${t.id}" title="Open ticket"><svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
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

function openTicketForm(ticket = null) {
    const customers = Storage.load('customers').map(c => c.name);
    const employees = Storage.load('employees').map(e => e.name);
    Modal.form({
        title: ticket ? `Edit ${ticket.id}` : 'New ticket',
        fields: `
            ${FormUtils.field({ name: 'subject', label: 'Subject', required: true, value: ticket?.subject || '' })}
            ${FormUtils.field({ name: 'customer', label: 'Customer', type: 'select', required: true, value: ticket?.customer || '', options: customers })}
            <div class="form-row">
                ${FormUtils.field({ name: 'priority', label: 'Priority', type: 'select', required: true, value: ticket?.priority || 'Medium', options: ['Urgent', 'High', 'Medium', 'Low'], half: true })}
                ${FormUtils.field({ name: 'assignee', label: 'Assignee', type: 'select', value: ticket?.assignee && ticket.assignee !== 'Unassigned' ? ticket.assignee : '', options: employees, half: true })}
            </div>
            ${FormUtils.field({ name: 'status', label: 'Status', type: 'select', required: true, value: ticket?.status || 'Open', options: STATUSES })}
        `,
        submitLabel: ticket ? 'Save changes' : 'Create ticket',
        onSubmit: (form) => {
            if (!FormUtils.validate(form)) return false;
            const d = FormUtils.getData(form);
            if (ticket) {
                Storage.update('tickets', ticket.id, d);
                Toast.success(`Ticket ${ticket.id} updated`);
            } else {
                Storage.create('tickets', {
                    ...d,
                    assignee: d.assignee || 'Unassigned',
                    id: Storage.nextId('tickets', 'TKT'),
                    createdAt: new Date().toISOString().slice(0, 10),
                    sla: d.priority === 'Urgent' ? 'At risk' : 'Within SLA',
                });
                Toast.success('Ticket created');
            }
            window.erpApp.reload();
        },
    });
}

function viewTicket(id) {
    const t = Storage.load('tickets').find(x => x.id === id);
    if (!t) return;
    const nextStatus = { 'Open': 'In progress', 'In progress': 'Resolved', 'Resolved': 'Closed', 'Closed': null }[t.status];
    Modal.detail({
        title: `${t.id} — ${t.subject}`,
        wide: true,
        content: `
            <div class="detail-grid">
                <div class="detail-item"><div class="di-label">Customer</div><div class="di-value">${esc(t.customer)}</div></div>
                <div class="detail-item"><div class="di-label">Status</div><div class="di-value"><span class="status-badge ${STATUS_BADGE[t.status]}">${t.status}</span></div></div>
                <div class="detail-item"><div class="di-label">Priority</div><div class="di-value"><span class="priority-tag ${PRIORITY_CLASS[t.priority]}">${t.priority}</span></div></div>
                <div class="detail-item"><div class="di-label">Assignee</div><div class="di-value">${esc(t.assignee)}</div></div>
                <div class="detail-item"><div class="di-label">Created</div><div class="di-value mono">${t.createdAt}</div></div>
                <div class="detail-item"><div class="di-label">SLA</div><div class="di-value">${t.sla}</div></div>
            </div>
            <h3>Reply to customer</h3>
            ${FormUtils.field({ name: 'reply', label: '', type: 'textarea', rows: 4, placeholder: 'Write a response…' }).replace('style=', 'style=')}
        `,
        actions: [
            ...(nextStatus ? [{ label: `Mark ${nextStatus.toLowerCase()}`, primary: true, onClick: () => {
                Storage.update('tickets', id, { status: nextStatus });
                Toast.success(`${id} → ${nextStatus}`);
                window.erpApp.reload();
            } }] : []),
            { label: 'Edit', onClick: () => openTicketForm(t) },
            { label: 'Delete', danger: true, onClick: () => {
                Modal.confirm({
                    title: 'Delete ticket',
                    message: `Delete ticket ${id}?`,
                    confirmLabel: 'Delete',
                    danger: true,
                    onConfirm: () => { Storage.delete('tickets', id); Toast.success('Ticket deleted'); window.erpApp.reload(); },
                });
            } },
        ],
        onMount: (root) => {
            const send = root.querySelector('.modal-footer');
            const replyBtn = document.createElement('button');
            replyBtn.type = 'button';
            replyBtn.className = 'btn btn-primary';
            replyBtn.textContent = 'Send reply';
            replyBtn.addEventListener('click', () => {
                const reply = root.querySelector('[name="reply"]');
                if (!reply.value.trim()) { Toast.error('Write a reply first'); return; }
                reply.value = '';
                Toast.success('Reply sent to customer');
            });
            send.insertBefore(replyBtn, send.firstChild);
        },
    });
}

export function init() {
    document.getElementById('ticketCreateBtn')?.addEventListener('click', () => openTicketForm());

    document.getElementById('ticketTable')?.addEventListener('click', (e) => {
        const view = e.target.closest('[data-view]');
        const row = e.target.closest('tr[data-ticket-id]');
        if (view) { viewTicket(view.dataset.view); return; }
        if (row) viewTicket(row.dataset.ticketId);
    });

    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const s = tab.dataset.status;
            document.querySelectorAll('#ticketTable tbody tr').forEach(row => {
                row.style.display = (s === 'all' || row.dataset.status === s) ? '' : 'none';
            });
        });
    });
    document.getElementById('ticketSearch')?.addEventListener('input', (e) => {
        const q = e.target.value.toLowerCase();
        document.querySelectorAll('#ticketTable tbody tr').forEach(row => {
            row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
        });
    });
}
