// Subscriptions Module — recurring billing, renewals, churn
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import Menu from '../components/menu.js';
import FormUtils from '../utils/forms.js';
import TableUtils from '../utils/table.js';

const STATUS_BADGE = { 'Active': 'status-success', 'Paused': 'status-warning', 'Cancelled': 'status-error' };

export function render() {
    const subs = Storage.load('subscriptions');
    const active = subs.filter(s => s.status === 'Active');
    const mrr = active.filter(s => s.cycle === 'Monthly').reduce((s, x) => s + x.amount, 0)
        + active.filter(s => s.cycle === 'Annual').reduce((s, x) => s + x.amount, 0) / 12;

    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Subscriptions</h1>
                <p class="page-description">Recurring billing, renewals, and churn</p>
            </div>
            <div style="display:flex;gap:8px;">
                <button class="btn btn-secondary" id="subExport">Export</button>
                <button class="btn btn-primary" id="subCreateBtn">
                    <svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                    Add subscription
                </button>
            </div>
        </div>

        <!-- KPIs -->
        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-label">Active subscriptions</div>
                <div class="kpi-value">${active.length}</div>
                <div class="kpi-change">of ${subs.length} total</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Monthly recurring revenue</div>
                <div class="kpi-value">$${Math.round(mrr).toLocaleString()}</div>
                <div class="kpi-change">annual plans normalized</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Annual run rate</div>
                <div class="kpi-value">$${Math.round(mrr * 12).toLocaleString()}</div>
                <div class="kpi-change">MRR × 12</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Churn</div>
                <div class="kpi-value">${subs.length ? ((subs.filter(s => s.status === 'Cancelled').length / subs.length) * 100).toFixed(1) : 0}%</div>
                <div class="kpi-change">${subs.filter(s => s.status === 'Cancelled').length} cancelled</div>
            </div>
        </div>

        <div class="filters-bar">
            <div class="filter-tabs">
                <button class="filter-tab active" data-status="all">All</button>
                <button class="filter-tab" data-status="Active">Active</button>
                <button class="filter-tab" data-status="Paused">Paused</button>
                <button class="filter-tab" data-status="Cancelled">Cancelled</button>
            </div>
            <div class="filter-actions">
                <div class="search-box">
                    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
                    <input type="text" placeholder="Search subscriptions" class="search-box-input" id="subSearch">
                </div>
            </div>
        </div>

        <div class="table-container" id="subTable">
            <div class="table-scroll">
                <table class="data-table">
                    <thead><tr><th>Subscription</th><th>Customer</th><th>Plan</th><th>Billing</th><th>Amount</th><th>Renewal</th><th>Status</th><th></th></tr></thead>
                    <tbody>
                        ${subs.map(s => `
                            <tr data-status="${s.status}" data-sub-id="${s.id}">
                                <td class="mono table-primary">${s.id}</td>
                                <td>
                                    <div class="table-cell-with-avatar">
                                        <div class="table-avatar">${esc(s.customer.charAt(0))}</div>
                                        <span>${esc(s.customer)}</span>
                                    </div>
                                </td>
                                <td>${esc(s.plan)}</td>
                                <td class="table-secondary">${s.cycle}</td>
                                <td class="table-value">$${Number(s.amount).toLocaleString()}${s.cycle === 'Monthly' ? '/mo' : '/yr'}</td>
                                <td class="table-secondary mono">${s.renewal}</td>
                                <td><span class="status-badge ${STATUS_BADGE[s.status]}">${s.status}</span></td>
                                <td>
                                    <div class="table-actions">
                                        ${s.status === 'Active' ? `
                                            <button class="btn btn-secondary btn-sm" data-pause="${s.id}">Pause</button>
                                        ` : s.status === 'Paused' ? `
                                            <button class="btn btn-primary btn-sm" data-resume="${s.id}">Resume</button>
                                        ` : ''}
                                        <button class="icon-btn" data-menu="${s.id}" title="More options"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg></button>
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

function openSubForm(sub = null) {
    const customers = Storage.load('customers').map(c => c.name);
    Modal.form({
        title: sub ? `Edit ${sub.id}` : 'Add subscription',
        fields: `
            ${FormUtils.field({ name: 'customer', label: 'Customer', type: 'select', required: true, value: sub?.customer || '', options: customers })}
            <div class="form-row">
                ${FormUtils.field({ name: 'plan', label: 'Plan', type: 'select', required: true, value: sub?.plan || 'Professional', options: ['Starter', 'Professional', 'Enterprise'], half: true })}
                ${FormUtils.field({ name: 'cycle', label: 'Billing cycle', type: 'select', required: true, value: sub?.cycle || 'Monthly', options: ['Monthly', 'Annual'], half: true })}
            </div>
            ${FormUtils.field({ name: 'amount', label: 'Amount (USD per cycle)', type: 'number', min: 1, required: true, value: sub?.amount ?? '' })}
            ${FormUtils.field({ name: 'renewal', label: 'Next renewal', type: 'date', required: true, value: sub?.renewal && sub.renewal !== '—' ? sub.renewal : '' })}
        `,
        submitLabel: sub ? 'Save changes' : 'Add subscription',
        onSubmit: (form) => {
            if (!FormUtils.validate(form)) return false;
            const d = FormUtils.getData(form);
            d.amount = Number(d.amount);
            if (sub) {
                Storage.update('subscriptions', sub.id, d);
                Toast.success('Subscription updated');
            } else {
                Storage.create('subscriptions', { ...d, status: 'Active', id: Storage.nextId('subscriptions', 'SUB') });
                Toast.success(`Subscription added for ${d.customer}`);
            }
            window.erpApp.reload();
        },
    });
}

export function init() {
    document.getElementById('subCreateBtn')?.addEventListener('click', () => openSubForm());
    document.getElementById('subExport')?.addEventListener('click', () => {
        TableUtils.exportCSV(Storage.load('subscriptions'), 'ektazept-subscriptions.csv');
        Toast.success('Subscriptions exported');
    });

    document.getElementById('subTable')?.addEventListener('click', (e) => {
        const pause = e.target.closest('[data-pause]');
        const resume = e.target.closest('[data-resume]');
        const menuBtn = e.target.closest('[data-menu]');
        if (pause) {
            Storage.update('subscriptions', pause.dataset.pause, { status: 'Paused' });
            Toast.success('Subscription paused');
            window.erpApp.reload();
        } else if (resume) {
            Storage.update('subscriptions', resume.dataset.resume, { status: 'Active' });
            Toast.success('Subscription resumed');
            window.erpApp.reload();
        } else if (menuBtn) {
            const s = Storage.load('subscriptions').find(x => x.id === menuBtn.dataset.menu);
            if (!s) return;
            Menu.open(menuBtn, [
                { label: 'Edit subscription', icon: ICONS.edit, onClick: () => openSubForm(s) },
                ...(s.plan !== 'Enterprise' ? [{ label: 'Upgrade plan', icon: ICONS.up, onClick: () => {
                    const next = { Starter: 'Professional', Professional: 'Enterprise' }[s.plan];
                    const newAmount = { Starter: 890, Professional: 2450 }[s.plan] ?? s.amount;
                    Modal.confirm({
                        title: 'Upgrade plan',
                        message: `Upgrade ${s.customer} from ${s.plan} to ${next}? The amount becomes $${newAmount.toLocaleString()}/${s.cycle === 'Monthly' ? 'mo' : 'yr'}.`,
                        confirmLabel: 'Upgrade',
                        onConfirm: () => {
                            Storage.update('subscriptions', s.id, { plan: next, amount: newAmount });
                            Toast.success(`${s.customer} upgraded to ${next}`);
                            window.erpApp.reload();
                        },
                    });
                } }] : []),
                '-',
                { label: 'Cancel subscription', icon: ICONS.trash, danger: true, onClick: () => {
                    Modal.confirm({
                        title: 'Cancel subscription',
                        message: `Cancel ${s.customer}'s ${s.plan} subscription? Billing stops at the end of the cycle.`,
                        confirmLabel: 'Cancel subscription',
                        danger: true,
                        onConfirm: () => {
                            Storage.update('subscriptions', s.id, { status: 'Cancelled', renewal: '—' });
                            Toast.success('Subscription cancelled');
                            window.erpApp.reload();
                        },
                    });
                } },
            ]);
        }
    });

    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const s = tab.dataset.status;
            document.querySelectorAll('#subTable tbody tr').forEach(row => {
                row.style.display = (s === 'all' || row.dataset.status === s) ? '' : 'none';
            });
        });
    });
    document.getElementById('subSearch')?.addEventListener('input', (e) => {
        const q = e.target.value.toLowerCase();
        document.querySelectorAll('#subTable tbody tr').forEach(row => {
            row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
        });
    });
}

const ICONS = {
    edit: '<svg viewBox="0 0 24 24"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
};
