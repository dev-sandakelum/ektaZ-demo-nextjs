// Purchasing Module — purchase orders with approval workflow, suppliers
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import FormUtils from '../utils/forms.js';

const STATUS_FLOW = { 'Pending': 'Approved', 'Approved': 'Received', 'Received': null };
const STATUS_BADGE = { 'Pending': 'status-warning', 'Approved': 'status-info', 'Received': 'status-success', 'Cancelled': 'status-error' };

export function render() {
    const pos = Storage.load('purchaseOrders');
    const suppliers = Storage.load('suppliers');
    const pending = pos.filter(p => p.status === 'Pending');

    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Purchasing</h1>
                <p class="page-description">Purchase orders, approvals, and suppliers</p>
            </div>
            <button class="btn btn-primary" id="poCreateBtn">
                <svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                New purchase order
            </button>
        </div>

        <!-- KPIs -->
        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-label">Open POs</div>
                <div class="kpi-value">${pos.filter(p => p.status !== 'Received' && p.status !== 'Cancelled').length}</div>
                <div class="kpi-change">${pending.length} awaiting approval</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Committed spend</div>
                <div class="kpi-value">$${pos.filter(p => !['Received', 'Cancelled'].includes(p.status)).reduce((s, p) => s + p.amount, 0).toLocaleString()}</div>
                <div class="kpi-change">pending + approved</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Suppliers</div>
                <div class="kpi-value">${suppliers.length}</div>
                <div class="kpi-change">avg rating ${(suppliers.reduce((s, x) => s + x.rating, 0) / (suppliers.length || 1)).toFixed(1)}/5</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Received (all time)</div>
                <div class="kpi-value">${pos.filter(p => p.status === 'Received').length}</div>
                <div class="kpi-change">completed orders</div>
            </div>
        </div>

        <div class="dashboard-grid" style="grid-template-columns: 1.7fr 1fr;">
            <!-- PO table -->
            <div class="dashboard-card">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">Purchase orders</h3>
                        <p class="card-subtitle">approve, receive, or cancel</p>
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
                            <thead><tr><th>PO</th><th>Supplier</th><th>Items</th><th>Amount</th><th>Status</th><th>Expected</th><th></th></tr></thead>
                            <tbody>
                                ${pos.map(po => `
                                    <tr data-status="${po.status}">
                                        <td class="mono table-primary">${po.id}</td>
                                        <td>${esc(po.supplier)}</td>
                                        <td class="table-secondary">${esc(po.items)}</td>
                                        <td class="table-value">$${Number(po.amount).toLocaleString()}</td>
                                        <td><span class="status-badge ${STATUS_BADGE[po.status]}">${po.status}</span></td>
                                        <td class="table-secondary mono">${po.expected}</td>
                                        <td>
                                            <div class="table-actions">
                                                ${STATUS_FLOW[po.status] ? `
                                                    <button class="btn btn-primary btn-sm" data-advance="${po.id}">${STATUS_FLOW[po.status] === 'Approved' ? 'Approve' : 'Receive'}</button>
                                                    <button class="icon-btn" data-cancel="${po.id}" title="Cancel PO"><svg viewBox="0 0 24 24"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
                                                ` : ''}
                                            </div>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <!-- Suppliers -->
            <div class="dashboard-card">
                <div class="card-header">
                    <h3 class="card-title">Suppliers</h3>
                    <button class="btn btn-secondary btn-sm" id="supplierAddBtn">Add</button>
                </div>
                <div class="card-content">
                    <div class="product-list">
                        ${suppliers.map(s => `
                            <div class="product-item">
                                <div class="product-row">
                                    <div><span class="product-name">${esc(s.name)}</span><span class="product-category">${s.orders} orders</span></div>
                                    <div class="product-amount">${s.rating.toFixed(1)} ★</div>
                                </div>
                                <div class="product-row">
                                    <span class="product-count mono">${esc(s.contact)}</span>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        </div>
    `;
}

function openPOForm() {
    const suppliers = Storage.load('suppliers').map(s => s.name);
    Modal.form({
        title: 'New purchase order',
        fields: `
            ${FormUtils.field({ name: 'supplier', label: 'Supplier', type: 'select', required: true, options: suppliers })}
            ${FormUtils.field({ name: 'items', label: 'Items', required: true, placeholder: 'Monitors (4), docks (2)' })}
            <div class="form-row">
                ${FormUtils.field({ name: 'amount', label: 'Amount (USD)', type: 'number', min: 1, required: true, half: true })}
                ${FormUtils.field({ name: 'expected', label: 'Expected delivery', type: 'date', required: true, half: true })}
            </div>
        `,
        submitLabel: 'Create PO',
        onSubmit: (form) => {
            if (!FormUtils.validate(form)) return false;
            const d = FormUtils.getData(form);
            d.amount = Number(d.amount);
            Storage.create('purchaseOrders', {
                ...d, id: Storage.nextId('purchaseOrders', 'PO'),
                status: 'Pending', date: new Date().toISOString().slice(0, 10),
            });
            Toast.success(`Purchase order created — pending approval`);
            window.erpApp.reload();
        },
    });
}

function openSupplierForm() {
    Modal.form({
        title: 'Add supplier',
        fields: `
            ${FormUtils.field({ name: 'name', label: 'Supplier name', required: true })}
            ${FormUtils.field({ name: 'contact', label: 'Contact email', type: 'email', required: true })}
            ${FormUtils.field({ name: 'phone', label: 'Phone', type: 'tel', required: true })}
            ${FormUtils.field({ name: 'rating', label: 'Rating (1–5)', type: 'number', min: 1, max: 5, step: 0.1, value: 4, required: true })}
        `,
        submitLabel: 'Add supplier',
        onSubmit: (form) => {
            if (!FormUtils.validate(form)) return false;
            const d = FormUtils.getData(form);
            Storage.create('suppliers', { ...d, rating: Number(d.rating), orders: 0, id: Storage.nextId('suppliers', 'SUP') });
            Toast.success(`Supplier ${d.name} added`);
            window.erpApp.reload();
        },
    });
}

export function init() {
    document.getElementById('poCreateBtn')?.addEventListener('click', openPOForm);
    document.getElementById('supplierAddBtn')?.addEventListener('click', openSupplierForm);

    // PO actions
    document.querySelectorAll('[data-advance]').forEach(btn => {
        btn.addEventListener('click', () => {
            const po = Storage.load('purchaseOrders').find(p => p.id === btn.dataset.advance);
            if (!po) return;
            const next = STATUS_FLOW[po.status];
            if (!next) return;
            Modal.confirm({
                title: next === 'Approved' ? 'Approve PO' : 'Receive goods',
                message: next === 'Approved'
                    ? `Approve ${po.id} (${po.items}) for $${po.amount.toLocaleString()}?`
                    : `Mark ${po.id} as received? Stock will be updated in Inventory.`,
                confirmLabel: next,
                onConfirm: () => {
                    Storage.update('purchaseOrders', po.id, { status: next });
                    if (next === 'Received') {
                        Toast.success(`${po.id} received — goods booked in`);
                    } else {
                        Toast.success(`${po.id} approved`);
                    }
                    window.erpApp.reload();
                },
            });
        });
    });

    document.querySelectorAll('[data-cancel]').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.dataset.cancel;
            Modal.confirm({
                title: 'Cancel PO',
                message: `Cancel purchase order ${id}?`,
                confirmLabel: 'Cancel PO',
                danger: true,
                onConfirm: () => {
                    Storage.update('purchaseOrders', id, { status: 'Cancelled' });
                    Toast.success(`${id} cancelled`);
                    window.erpApp.reload();
                },
            });
        });
    });

    // Filters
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
