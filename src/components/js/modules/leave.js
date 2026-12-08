// Leave Module — requests with approval workflow, balances, team calendar
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import FormUtils from '../utils/forms.js';

const TYPES = ['Annual', 'Sick', 'Personal', 'Parental', 'Unpaid'];
const STATUS_BADGE = { 'Pending': 'status-warning', 'Approved': 'status-success', 'Rejected': 'status-error' };

// Annual entitlement per type (days)
const ENTITLEMENT = { Annual: 25, Sick: 10, Personal: 5, Parental: 90, Unpaid: 30 };

export function render() {
    const requests = Storage.load('leaveRequests');
    const employees = Storage.load('employees');
    const pending = requests.filter(r => r.status === 'Pending');

    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Leave</h1>
                <p class="page-description">Requests, approvals, and balances</p>
            </div>
            <button class="btn btn-primary" id="leaveRequestBtn">
                <svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                Request leave
            </button>
        </div>

        <!-- KPIs -->
        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-label">Pending approvals</div>
                <div class="kpi-value">${pending.length}</div>
                <div class="kpi-change">awaiting decision</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Approved (2026)</div>
                <div class="kpi-value">${requests.filter(r => r.status === 'Approved').length}</div>
                <div class="kpi-change">${requests.filter(r => r.status === 'Approved').reduce((s, r) => s + r.days, 0)} days total</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">On leave today</div>
                <div class="kpi-value">${employees.filter(e => e.status === 'On leave').length}</div>
                <div class="kpi-change">see attendance</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Team availability</div>
                <div class="kpi-value">${employees.length ? Math.round(((employees.length - employees.filter(e => e.status === 'On leave').length) / employees.length) * 100) : 0}%</div>
                <div class="kpi-change">working today</div>
            </div>
        </div>

        <div class="dashboard-grid" style="grid-template-columns: 1.7fr 1fr;">
            <!-- Requests table -->
            <div class="dashboard-card">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">Leave requests</h3>
                        <p class="card-subtitle">approve or reject pending requests</p>
                    </div>
                    <div class="filter-tabs">
                        <button class="filter-tab active" data-status="all">All</button>
                        <button class="filter-tab" data-status="Pending">Pending</button>
                        <button class="filter-tab" data-status="Approved">Approved</button>
                    </div>
                </div>
                <div class="card-content flush">
                    <div class="table-scroll">
                        <table class="data-table">
                            <thead><tr><th>Employee</th><th>Type</th><th>Dates</th><th>Days</th><th>Status</th><th></th></tr></thead>
                            <tbody>
                                ${requests.map(r => `
                                    <tr data-status="${r.status}">
                                        <td class="table-primary">${esc(r.employee)}</td>
                                        <td>${r.type}</td>
                                        <td class="table-secondary mono">${r.from} → ${r.to}</td>
                                        <td class="mono">${r.days}</td>
                                        <td><span class="status-badge ${STATUS_BADGE[r.status]}">${r.status}</span></td>
                                        <td>
                                            <div class="table-actions">
                                                ${r.status === 'Pending' ? `
                                                    <button class="btn btn-primary btn-sm" data-approve="${r.id}">Approve</button>
                                                    <button class="btn btn-secondary btn-sm" data-reject="${r.id}">Reject</button>
                                                ` : `<button class="icon-btn" data-view="${r.id}" title="View request"><svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>`}
                                            </div>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <!-- Balances -->
            <div class="dashboard-card">
                <div class="card-header"><h3 class="card-title">Leave balances</h3><span class="card-subtitle">remaining days</span></div>
                <div class="card-content">
                    <div class="product-list">
                        ${TYPES.filter(t => t !== 'Parental' && t !== 'Unpaid').map(type => {
                            const used = requests.filter(r => r.type === type && r.status === 'Approved').reduce((s, r) => s + r.days, 0);
                            const total = ENTITLEMENT[type] * Math.max(1, employees.length);
                            const pct = Math.round((used / total) * 100);
                            return `
                                <div class="product-item">
                                    <div class="product-row">
                                        <span class="product-name">${type}</span>
                                        <span class="product-amount">${used} / ${total} d</span>
                                    </div>
                                    <div class="product-bar"><div class="product-bar-fill" style="width:${pct}%"></div></div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            </div>
        </div>
    `;
}

/* ---------- New request ---------- */
function openRequestForm() {
    const employees = Storage.load('employees').map(e => e.name);
    const fields = `
        ${FormUtils.field({ name: 'employee', label: 'Employee', type: 'select', required: true, options: employees })}
        ${FormUtils.field({ name: 'type', label: 'Leave type', type: 'select', required: true, options: TYPES })}
        <div class="form-row">
            ${FormUtils.field({ name: 'from', label: 'From', type: 'date', required: true, half: true })}
            ${FormUtils.field({ name: 'to', label: 'To', type: 'date', required: true, half: true })}
        </div>
        ${FormUtils.field({ name: 'reason', label: 'Reason', value: '', placeholder: 'Optional context for the approver' })}
    `;

    Modal.form({
        title: 'Request leave',
        fields,
        submitLabel: 'Submit request',
        onSubmit: (form) => {
            if (!FormUtils.validate(form)) return false;
            const d = FormUtils.getData(form);
            if (d.to < d.from) { Toast.error('End date must be after the start date'); return false; }
            const days = Math.max(1, Math.round((new Date(d.to) - new Date(d.from)) / 86400000) + 1);
            const overlap = Storage.load('leaveRequests').find(r =>
                r.employee === d.employee && r.status === 'Approved' && d.from <= r.to && d.to >= r.from
            );
            if (overlap) {
                Toast.warning(`Overlaps approved ${overlap.type.toLowerCase()} leave (${overlap.from} → ${overlap.to})`);
            }
            Storage.create('leaveRequests', {
                id: Storage.nextId('leaveRequests', 'LR'),
                ...d, days, status: 'Pending',
            });
            Toast.success(`Leave request submitted (${days} days)`);
            window.erpApp.reload();
        },
    });
}

function decide(id, approve) {
    const req = Storage.load('leaveRequests').find(r => r.id === id);
    if (!req) return;
    Modal.confirm({
        title: approve ? 'Approve leave' : 'Reject leave',
        message: `${approve ? 'Approve' : 'Reject'} ${req.employee}'s ${req.type.toLowerCase()} leave (${req.from} → ${req.to}, ${req.days} days)?`,
        confirmLabel: approve ? 'Approve' : 'Reject',
        danger: !approve,
        onConfirm: () => {
            Storage.update('leaveRequests', id, { status: approve ? 'Approved' : 'Rejected' });
            // Reflect "On leave" status on the Employees module for approved leave today
            if (approve) {
                const today = new Date().toISOString().slice(0, 10);
                if (req.from <= today && req.to >= today) {
                    const emp = Storage.load('employees').find(e => e.name === req.employee);
                    if (emp) Storage.update('employees', emp.id, { status: 'On leave' });
                }
            }
            Toast.success(`Request ${approve ? 'approved' : 'rejected'}`);
            window.erpApp.reload();
        },
    });
}

export function init() {
    document.getElementById('leaveRequestBtn')?.addEventListener('click', openRequestForm);

    // Approve / reject / view
    document.querySelectorAll('[data-approve]').forEach(btn => btn.addEventListener('click', () => decide(btn.dataset.approve, true)));
    document.querySelectorAll('[data-reject]').forEach(btn => btn.addEventListener('click', () => decide(btn.dataset.reject, false)));
    document.querySelectorAll('[data-view]').forEach(btn => {
        btn.addEventListener('click', () => {
            const r = Storage.load('leaveRequests').find(x => x.id === btn.dataset.view);
            if (!r) return;
            Modal.detail({
                title: `${r.type} leave — ${r.employee}`,
                content: `
                    <div class="detail-grid">
                        <div class="detail-item"><div class="di-label">Dates</div><div class="di-value mono">${r.from} → ${r.to}</div></div>
                        <div class="detail-item"><div class="di-label">Days</div><div class="di-value">${r.days}</div></div>
                        <div class="detail-item"><div class="di-label">Status</div><div class="di-value">${r.status}</div></div>
                        <div class="detail-item"><div class="di-label">Reason</div><div class="di-value">${esc(r.reason) || '—'}</div></div>
                    </div>
                `,
            });
        });
    });

    // Status filter
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const s = tab.dataset.status;
            document.querySelectorAll('tbody tr[data-status]').forEach(row => {
                row.style.display = (s === 'all' || row.dataset.status === s) ? '' : 'none';
            });
        });
    });
}
