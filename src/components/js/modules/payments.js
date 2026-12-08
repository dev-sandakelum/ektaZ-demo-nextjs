// Payments Module — payment history, methods, refunds, fees
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import Menu from '../components/menu.js';
import FormUtils from '../utils/forms.js';
import TableUtils from '../utils/table.js';

const STATUS_BADGE = { 'Completed': 'status-success', 'Processing': 'status-info', 'Failed': 'status-error', 'Refunded': 'status-warning' };

export function render() {
    const payments = Storage.load('payments');
    const completed = payments.filter(p => p.status === 'Completed');
    const fees = payments.reduce((s, p) => s + p.fee, 0);
    const byMethod = ['Credit card', 'Bank transfer', 'Cash'].map(method => ({
        method,
        total: payments.filter(p => p.method === method).reduce((s, p) => s + p.amount, 0),
        count: payments.filter(p => p.method === method).length,
    }));

    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Payments</h1>
                <p class="page-description">Processed payments, fees, and refunds</p>
            </div>
            <button class="btn btn-primary" id="paymentCreateBtn">
                <svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                Record payment
            </button>
        </div>

        <!-- KPIs -->
        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-label">Collected</div>
                <div class="kpi-value">$${completed.reduce((s, p) => s + p.amount, 0).toLocaleString()}</div>
                <div class="kpi-change">${completed.length} completed payments</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Processing</div>
                <div class="kpi-value">$${payments.filter(p => p.status === 'Processing').reduce((s, p) => s + p.amount, 0).toLocaleString()}</div>
                <div class="kpi-change">${payments.filter(p => p.status === 'Processing').length} in flight</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Transaction fees</div>
                <div class="kpi-value">$${fees.toFixed(2)}</div>
                <div class="kpi-change">3% on card payments</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Refunded</div>
                <div class="kpi-value">$${payments.filter(p => p.status === 'Refunded').reduce((s, p) => s + p.amount, 0).toLocaleString()}</div>
                <div class="kpi-change">${payments.filter(p => p.status === 'Refunded').length} refunds</div>
            </div>
        </div>

        <div class="dashboard-grid" style="grid-template-columns: 1.7fr 1fr;">
            <!-- Payments table -->
            <div class="dashboard-card">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">Payment history</h3>
                        <p class="card-subtitle">click a row for details</p>
                    </div>
                    <button class="btn btn-secondary btn-sm" id="payExportBtn">Export</button>
                </div>
                <div class="card-content flush">
                    <div class="table-scroll">
                        <table class="data-table">
                            <thead><tr><th>Payment</th><th>Invoice</th><th>Customer</th><th>Method</th><th>Amount</th><th>Fee</th><th>Status</th><th></th></tr></thead>
                            <tbody>
                                ${payments.map(p => `
                                    <tr data-payment-id="${p.id}" style="cursor:pointer">
                                        <td class="mono table-primary">${p.id}</td>
                                        <td class="mono">${p.invoice}</td>
                                        <td>${esc(p.customer)}</td>
                                        <td class="table-secondary">${p.method}</td>
                                        <td class="table-value">$${Number(p.amount).toLocaleString()}</td>
                                        <td class="mono">${p.fee ? '$' + Number(p.fee).toFixed(2) : '—'}</td>
                                        <td><span class="status-badge ${STATUS_BADGE[p.status]}">${p.status}</span></td>
                                        <td>
                                            <div class="table-actions">
                                                <button class="icon-btn" data-menu="${p.id}" title="More options"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg></button>
                                            </div>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <!-- Methods breakdown -->
            <div class="dashboard-card">
                <div class="card-header"><h3 class="card-title">By method</h3></div>
                <div class="card-content">
                    <div class="product-list">
                        ${byMethod.map(m => {
                            const max = Math.max(...byMethod.map(x => x.total), 1);
                            return `
                                <div class="product-item">
                                    <div class="product-row">
                                        <span class="product-name">${m.method}</span>
                                        <span class="product-amount">$${m.total.toLocaleString()}</span>
                                    </div>
                                    <div class="product-bar"><div class="product-bar-fill" style="width:${(m.total / max) * 100}%"></div></div>
                                    <div class="product-row"><span class="product-count">${m.count} payments</span></div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                    <h3 class="card-title" style="font-size:13px;margin:20px 0 8px;">Gateway settings</h3>
                    <div class="detail-list">
                        <div class="detail-row"><span class="dr-label">Card processor</span><span class="dr-value">Stripe (simulated)</span></div>
                        <div class="detail-row"><span class="dr-label">Bank feed</span><span class="dr-value">Connected</span></div>
                        <div class="detail-row"><span class="dr-label">Auto-reconcile</span><span class="dr-value">On</span></div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function viewPayment(id) {
    const p = Storage.load('payments').find(x => x.id === id);
    if (!p) return;
    Modal.detail({
        title: `Payment ${p.id}`,
        content: `
            <div class="detail-grid">
                <div class="detail-item"><div class="di-label">Invoice</div><div class="di-value mono">${p.invoice}</div></div>
                <div class="detail-item"><div class="di-label">Customer</div><div class="di-value">${esc(p.customer)}</div></div>
                <div class="detail-item"><div class="di-label">Method</div><div class="di-value">${p.method}</div></div>
                <div class="detail-item"><div class="di-label">Date</div><div class="di-value mono">${p.date}</div></div>
                <div class="detail-item"><div class="di-label">Amount</div><div class="di-value mono">$${Number(p.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</div></div>
                <div class="detail-item"><div class="di-label">Fee</div><div class="di-value mono">$${Number(p.fee).toFixed(2)}</div></div>
                <div class="detail-item"><div class="di-label">Net</div><div class="di-value mono">$${(p.amount - p.fee).toLocaleString(undefined, { minimumFractionDigits: 2 })}</div></div>
                <div class="detail-item"><div class="di-label">Status</div><div class="di-value"><span class="status-badge ${STATUS_BADGE[p.status]}">${p.status}</span></div></div>
            </div>
        `,
        actions: p.status === 'Completed' ? [{ label: 'Refund', danger: true, onClick: () => refundPayment(p) }] : [],
    });
}

function refundPayment(p) {
    Modal.confirm({
        title: 'Refund payment',
        message: `Refund $${Number(p.amount).toLocaleString()} to ${p.customer} (${p.id})?`,
        confirmLabel: 'Refund',
        danger: true,
        onConfirm: () => {
            Storage.update('payments', p.id, { status: 'Refunded' });
            if (p.invoice) {
                Storage.update('invoices', p.invoice, { status: 'Pending' });
            }
            Toast.success(`Payment ${p.id} refunded`);
            window.erpApp.reload();
        },
    });
}

export function init() {
    document.getElementById('paymentCreateBtn')?.addEventListener('click', () => {
        const invoices = Storage.load('invoices').filter(i => i.status !== 'Paid');
        if (!invoices.length) { Toast.info('No unpaid invoices — create one first'); return; }
        Modal.form({
            title: 'Record payment',
            fields: `
                ${FormUtils.field({ name: 'invoice', label: 'Invoice', type: 'select', required: true, options: invoices.map(i => ({ value: i.id, label: `${i.id} — ${i.customer} ($${i.amount.toLocaleString()})` })) })}
                ${FormUtils.field({ name: 'method', label: 'Method', type: 'select', required: true, options: ['Bank transfer', 'Credit card', 'Cash'] })}
                ${FormUtils.field({ name: 'date', label: 'Date', type: 'date', required: true, value: new Date().toISOString().slice(0, 10) })}
            `,
            submitLabel: 'Record',
            onSubmit: (form) => {
                if (!FormUtils.validate(form)) return false;
                const d = FormUtils.getData(form);
                const inv = Storage.load('invoices').find(i => i.id === d.invoice);
                if (!inv) return false;
                const fee = d.method === 'Credit card' ? inv.amount * 0.03 : 0;
                Storage.create('payments', {
                    id: Storage.nextId('payments', 'PAY'),
                    invoice: inv.id, customer: inv.customer, method: d.method,
                    amount: inv.amount, fee, date: d.date, status: 'Completed',
                });
                Storage.update('invoices', inv.id, { status: 'Paid' });
                Toast.success(`Payment recorded — ${inv.id} marked Paid`);
                window.erpApp.reload();
            },
        });
    });

    document.getElementById('payExportBtn')?.addEventListener('click', () => {
        TableUtils.exportCSV(Storage.load('payments'), 'ektazept-payments.csv');
        Toast.success('Payments exported');
    });

    const paymentsTable = document.querySelector('.dashboard-card .table-container');
    paymentsTable?.addEventListener('click', (e) => {
        const menuBtn = e.target.closest('[data-menu]');
        if (menuBtn) {
            const p = Storage.load('payments').find(x => x.id === menuBtn.dataset.menu);
            if (!p) return;
            Menu.open(menuBtn, [
                { label: 'View payment', icon: ICONS.eye, onClick: () => viewPayment(p.id) },
                ...(p.status === 'Completed' ? [{ label: 'Refund', icon: ICONS.undo, danger: true, onClick: () => refundPayment(p) }] : []),
                ...(p.status === 'Processing' ? [{ label: 'Mark completed', icon: ICONS.check, onClick: () => {
                    Storage.update('payments', p.id, { status: 'Completed' });
                    Toast.success(`${p.id} completed`);
                    window.erpApp.reload();
                } }] : []),
            ]);
            return;
        }
        const row = e.target.closest('tr[data-payment-id]');
        if (row) viewPayment(row.dataset.paymentId);
    });
}

const ICONS = {
    eye: '<svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    undo: '<svg viewBox="0 0 24 24"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="m5 13 4 4L19 7"/></svg>',
};
