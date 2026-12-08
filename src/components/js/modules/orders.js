// Orders Module — full CRUD, items editor, status flow, bulk actions
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import Menu from '../components/menu.js';
import FormUtils from '../utils/forms.js';
import TableUtils from '../utils/table.js';

const STATUS_FLOW = {
    'In progress': 'Ready',
    'Ready': 'Completed',
    'Attention': 'In progress',
    'Completed': null, // terminal
};

const STATUS_COLORS = {
    'Ready': 'success', 'In progress': 'info', 'Completed': 'success', 'Attention': 'warning',
};

export function render() {
    const orders = Storage.load('orders');
    const counts = countBy(orders);

    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Orders</h1>
                <p class="page-description">Process and track customer orders and fulfillment</p>
            </div>
            <button class="btn btn-primary" id="orderCreateBtn">
                <svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                Create order
            </button>
        </div>

        <!-- Bulk actions -->
        <div class="bulk-bar" id="ordersBulkBar">
            <span class="bulk-count" id="ordersBulkCount">0 selected</span>
            <div class="spacer"></div>
            <button class="btn btn-secondary btn-sm" id="bulkComplete">Mark completed</button>
            <button class="btn btn-secondary btn-sm" id="bulkExport">Export selected</button>
            <button class="btn btn-danger btn-sm" id="bulkDelete">Delete</button>
        </div>

        <!-- Filters -->
        <div class="filters-bar">
            <div class="filter-tabs">
                <button class="filter-tab active" data-status="all">All orders <span class="count">${counts.all}</span></button>
                <button class="filter-tab" data-status="in progress">In progress <span class="count">${counts['in progress']}</span></button>
                <button class="filter-tab" data-status="completed">Completed <span class="count">${counts.completed}</span></button>
                <button class="filter-tab" data-status="ready">Ready <span class="count">${counts.ready}</span></button>
            </div>
            <div class="filter-actions">
                <div class="search-box">
                    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
                    <input type="text" placeholder="Search orders" class="search-box-input" id="orderSearch">
                </div>
            </div>
        </div>

        <!-- Orders Grid -->
        <div class="orders-grid" id="ordersGrid">
            ${renderOrders(orders)}
        </div>
    `;
}

function countBy(orders) {
    return {
        all: orders.length,
        'in progress': orders.filter(o => o.status === 'In progress').length,
        completed: orders.filter(o => o.status === 'Completed').length,
        ready: orders.filter(o => o.status === 'Ready').length,
    };
}

function itemsTotal(items) {
    return (items || []).reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0), 0);
}

function renderOrders(orders) {
    if (!orders.length) return emptyState();
    return orders.map(order => `
        <div class="order-card" data-order-id="${order.id}">
            <div class="order-header">
                <div class="order-customer">
                    <input type="checkbox" class="checkbox" data-select-id="${order.id}" aria-label="Select ${order.id}">
                    <div class="customer-avatar">${esc(order.customer.charAt(0))}</div>
                    <div>
                        <div class="customer-name">${esc(order.customer)}</div>
                        <div class="order-id">${order.id}</div>
                    </div>
                </div>
                <span class="status-badge status-${STATUS_COLORS[order.status] || 'neutral'}">${order.status}</span>
            </div>
            <div class="order-details">
                <div class="order-detail-item">
                    <div class="order-detail-label">Channel</div>
                    <div class="order-detail-value">${esc(order.channel)}</div>
                </div>
                <div class="order-detail-item">
                    <div class="order-detail-label">Placed</div>
                    <div class="order-detail-value">${esc(order.date)} · ${esc(order.time)}</div>
                </div>
                <div class="order-detail-item">
                    <div class="order-detail-label">Items</div>
                    <div class="order-detail-value">${(order.items || []).length} · ${order.quantity} units</div>
                </div>
                <div class="order-detail-item">
                    <div class="order-detail-label">Total</div>
                    <div class="order-detail-value order-price">$${Number(order.price).toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                </div>
            </div>
            <div class="order-actions">
                <button class="btn btn-secondary btn-sm" data-view="${order.id}">View</button>
                <button class="btn btn-primary btn-sm" data-process="${order.id}" ${order.status === 'Completed' ? 'disabled' : ''}>
                    ${order.status === 'Completed' ? 'Done' : nextAction(order.status)}
                </button>
                <button class="icon-btn" data-menu="${order.id}" title="More options">
                    <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>
                </button>
            </div>
        </div>
    `).join('');
}

function nextAction(status) {
    return { 'In progress': 'Mark ready', 'Ready': 'Complete', 'Attention': 'Resume' }[status] || 'Process';
}

function emptyState() {
    return `
        <div class="empty-state" style="grid-column: 1 / -1;">
            <div class="es-icon"><svg viewBox="0 0 24 24"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg></div>
            <div class="es-title">No orders match</div>
            <div class="es-text">Try clearing the search or filters, or create a new order.</div>
            <button class="btn btn-primary" id="emptyCreateBtn">Create order</button>
        </div>
    `;
}

/* ---------- Create / Edit form ---------- */
function openOrderForm(order = null) {
    const customers = Storage.load('customers').map(c => c.name);
    const customerOptions = customers.length ? customers : ['Acme Corporation', 'TechStart Inc', 'Global Solutions'];
    const items = order?.items?.length ? order.items : [{ name: '', qty: 1, price: 0 }];

    const fields = `
        ${FormUtils.field({ name: 'customer', label: 'Customer', type: 'select', required: true, value: order?.customer || '', options: customerOptions })}
        ${FormUtils.field({ name: 'channel', label: 'Channel', type: 'select', required: true, value: order?.channel || 'Online', options: ['Online', 'Phone', 'Email'] })}
        ${FormUtils.field({ name: 'status', label: 'Status', type: 'select', required: true, value: order?.status || 'In progress', options: ['In progress', 'Ready', 'Completed', 'Attention'] })}
        <div class="form-field">
            <label>Items</label>
            <div class="item-editor" id="orderItems">
                <div class="item-editor-head"><span>Item</span><span>Qty</span><span>Unit price</span><span style="text-align:right">Total</span><span></span></div>
                <div id="orderItemsRows"></div>
                <button type="button" class="item-editor-add" id="addItemBtn">+ Add item</button>
            </div>
        </div>
    `;

    Modal.form({
        title: order ? `Edit ${order.id}` : 'Create order',
        fields,
        submitLabel: order ? 'Save changes' : 'Create order',
        onSubmit: (form, root) => {
            if (!FormUtils.validate(form)) return false;
            const data = FormUtils.getData(form);
            const items = collectItems(root);
            if (!items.length) { Toast.error('Add at least one item'); return false; }
            const total = itemsTotal(items);

            if (order) {
                Storage.update('orders', order.id, {
                    customer: data.customer, channel: data.channel, status: data.status,
                    items, quantity: items.reduce((s, i) => s + i.qty, 0), price: total,
                });
                Toast.success(`Order ${order.id} updated`);
            } else {
                const now = new Date();
                const record = {
                    id: Storage.nextId('orders', 'ORD'),
                    customer: data.customer, channel: data.channel, status: data.status,
                    date: now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                    time: now.toTimeString().slice(0, 5),
                    items, quantity: items.reduce((s, i) => s + i.qty, 0), price: total,
                    createdAt: now.toISOString(),
                };
                Storage.create('orders', record);
                Toast.success(`Order ${record.id} created`);
            }
            window.erpApp.reload();
        },
        onMount: (root) => {
            const rows = root.querySelector('#orderItemsRows');
            const addRow = (item = { name: '', qty: 1, price: 0 }) => {
                const row = document.createElement('div');
                row.className = 'item-editor-row';
                row.innerHTML = `
                    <input type="text" placeholder="Item name" value="${esc(item.name)}">
                    <input type="number" min="1" step="1" value="${item.qty}">
                    <input type="number" min="0" step="0.01" value="${item.price}">
                    <span class="item-total">$0.00</span>
                    <button type="button" class="item-remove" aria-label="Remove item"><svg viewBox="0 0 24 24"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
                `;
                row.querySelector('.item-remove').addEventListener('click', () => {
                    row.remove();
                    updateTotals(root);
                });
                rows.appendChild(row);
                updateTotals(root);
            };
            items.forEach(addRow);
            root.querySelector('#addItemBtn').addEventListener('click', () => addRow());
            rows.addEventListener('input', () => updateTotals(root));
        },
    });
}

function collectItems(root) {
    return [...root.querySelectorAll('.item-editor-row')].map(row => {
        const [name, qty, price] = row.querySelectorAll('input');
        return { name: name.value.trim(), qty: parseInt(qty.value) || 0, price: parseFloat(price.value) || 0 };
    }).filter(i => i.name && i.qty > 0);
}

function updateTotals(root) {
    root.querySelectorAll('.item-editor-row').forEach(row => {
        const [name, qty, price] = row.querySelectorAll('input');
        const total = (parseFloat(qty.value) || 0) * (parseFloat(price.value) || 0);
        row.querySelector('.item-total').textContent = `$${total.toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
    });
}

/* ---------- View details ---------- */
function viewOrder(id) {
    const order = Storage.load('orders').find(o => o.id === id);
    if (!order) return;
    const subtotal = itemsTotal(order.items);
    const tax = 0;

    Modal.detail({
        title: `Order ${order.id}`,
        wide: true,
        content: `
            <div class="detail-grid">
                <div class="detail-item"><div class="di-label">Status</div><div class="di-value"><span class="status-badge status-${STATUS_COLORS[order.status]}">${order.status}</span></div></div>
                <div class="detail-item"><div class="di-label">Channel</div><div class="di-value">${esc(order.channel)}</div></div>
                <div class="detail-item"><div class="di-label">Customer</div><div class="di-value">${esc(order.customer)}</div></div>
                <div class="detail-item"><div class="di-label">Placed</div><div class="di-value mono">${esc(order.date)} · ${esc(order.time)}</div></div>
            </div>
            <h3>Items</h3>
            <div class="table-container">
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr><th>Item</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead>
                        <tbody>
                            ${(order.items || []).map(it => `
                                <tr>
                                    <td>${esc(it.name)}</td>
                                    <td class="mono">${it.qty}</td>
                                    <td class="mono">$${Number(it.price).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                                    <td class="table-value">$${(it.qty * it.price).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
            <h3>Summary</h3>
            <div class="detail-list">
                <div class="detail-row"><span class="dr-label">Subtotal</span><span class="dr-value mono">$${subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></div>
                <div class="detail-row"><span class="dr-label">Tax</span><span class="dr-value mono">$${tax.toFixed(2)}</span></div>
                <div class="detail-row"><span class="dr-label">Total</span><span class="dr-value mono">$${(subtotal + tax).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></div>
            </div>
        `,
        actions: [
            { label: 'Edit', primary: true, onClick: () => openOrderForm(order) },
            { label: 'Delete', danger: true, onClick: () => deleteOrder(id) },
        ],
    });
}

/* ---------- Delete ---------- */
function deleteOrder(id) {
    Modal.confirm({
        title: 'Delete order',
        message: `Are you sure you want to delete order ${id}? This cannot be undone.`,
        confirmLabel: 'Delete',
        danger: true,
        onConfirm: () => {
            if (Storage.delete('orders', id)) {
                Toast.success(`Order ${id} deleted`);
                window.erpApp.reload();
            } else {
                Toast.error('Failed to delete order');
            }
        },
    });
}

/* ---------- Process (status flow) ---------- */
function processOrder(id) {
    const order = Storage.load('orders').find(o => o.id === id);
    if (!order) return;
    const next = STATUS_FLOW[order.status];
    if (!next) { Toast.info('Order is already completed'); return; }

    Modal.confirm({
        title: 'Update status',
        message: `Move order ${id} from "${order.status}" to "${next}"?`,
        confirmLabel: nextAction(order.status),
        onConfirm: () => {
            Storage.update('orders', id, { status: next });
            Toast.success(`Order ${id} → ${next}`);
            window.erpApp.reload();
        },
    });
}

export function init() {
    // Create button
    document.getElementById('orderCreateBtn')?.addEventListener('click', () => openOrderForm());
    document.getElementById('emptyCreateBtn')?.addEventListener('click', () => openOrderForm());

    // Card actions (delegated)
    document.getElementById('ordersGrid')?.addEventListener('click', (e) => {
        const view = e.target.closest('[data-view]');
        const process = e.target.closest('[data-process]');
        const menu = e.target.closest('[data-menu]');
        if (view) viewOrder(view.dataset.view);
        else if (process) processOrder(process.dataset.process);
        else if (menu) {
            const id = menu.dataset.menu;
            const order = Storage.load('orders').find(o => o.id === id);
            if (!order) return;
            Menu.open(menu, [
                { label: 'View details', icon: ICONS.eye, onClick: () => viewOrder(id) },
                { label: 'Edit order', icon: ICONS.edit, onClick: () => openOrderForm(order) },
                '-',
                { label: 'Export as CSV', icon: ICONS.download, onClick: () => {
                    TableUtils.exportCSV([order], `${order.id}.csv`);
                    Toast.success(`${order.id} exported`);
                } },
                { label: 'Delete order', icon: ICONS.trash, danger: true, onClick: () => deleteOrder(id) },
            ]);
        }
    });

    // Filter tabs
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            filterOrders(tab.dataset.status);
        });
    });

    // Search
    document.getElementById('orderSearch')?.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        document.querySelectorAll('.order-card').forEach(card => {
            card.style.display = card.textContent.toLowerCase().includes(query) ? '' : 'none';
        });
    });

    // Bulk selection
    const grid = document.getElementById('ordersGrid');
    if (grid) {
        TableUtils.setupBulkSelect(grid, (ids) => updateBulkBar(ids));
    }
    document.getElementById('bulkComplete')?.addEventListener('click', () => bulkStatus('Completed'));
    document.getElementById('bulkExport')?.addEventListener('click', () => {
        const ids = TableUtils.selectedIds(grid);
        const selected = Storage.load('orders').filter(o => ids.includes(o.id));
        if (!selected.length) { Toast.warning('Select orders first'); return; }
        TableUtils.exportCSV(selected, 'orders-export.csv');
        Toast.success(`${selected.length} orders exported`);
    });
    document.getElementById('bulkDelete')?.addEventListener('click', () => {
        const ids = TableUtils.selectedIds(grid);
        if (!ids.length) { Toast.warning('Select orders first'); return; }
        Modal.confirm({
            title: 'Delete orders',
            message: `Delete ${ids.length} selected order${ids.length === 1 ? '' : 's'}? This cannot be undone.`,
            confirmLabel: 'Delete',
            danger: true,
            onConfirm: () => {
                ids.forEach(id => Storage.delete('orders', id));
                Toast.success(`${ids.length} orders deleted`);
                window.erpApp.reload();
            },
        });
    });

    function bulkStatus(status) {
        const ids = TableUtils.selectedIds(grid);
        if (!ids.length) { Toast.warning('Select orders first'); return; }
        ids.forEach(id => Storage.update('orders', id, { status }));
        Toast.success(`${ids.length} orders marked ${status.toLowerCase()}`);
        window.erpApp.reload();
    }

    function updateBulkBar(ids) {
        const bar = document.getElementById('ordersBulkBar');
        document.getElementById('ordersBulkCount').textContent = `${ids.length} selected`;
        bar.classList.toggle('show', ids.length > 0);
    }
}

function filterOrders(status) {
    document.querySelectorAll('.order-card').forEach(card => {
        const badge = card.querySelector('.status-badge');
        const rowStatus = badge ? badge.textContent.toLowerCase() : '';
        card.style.display = (status === 'all' || rowStatus === status) ? '' : 'none';
    });
}

const ICONS = {
    eye: '<svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    download: '<svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/></svg>',
};
