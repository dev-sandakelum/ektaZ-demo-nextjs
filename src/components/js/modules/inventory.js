// Inventory Module — product catalog, stock levels, low-stock alerts, movements
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import Menu from '../components/menu.js';
import FormUtils from '../utils/forms.js';
import TableUtils from '../utils/table.js';

export function render() {
    const products = Storage.load('products');
    const movements = Storage.load('movements');
    const lowStock = products.filter(p => p.stock <= p.reorder);

    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Inventory</h1>
                <p class="page-description">Stock levels, products, and movement history</p>
            </div>
            <div style="display:flex;gap:8px;">
                <button class="btn btn-secondary" id="invExport">Export</button>
                <button class="btn btn-primary" id="productCreateBtn">
                    <svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                    Add product
                </button>
            </div>
        </div>

        <!-- KPIs -->
        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-label">Products</div>
                <div class="kpi-value">${products.length}</div>
                <div class="kpi-change">across ${new Set(products.map(p => p.category)).size} categories</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Low stock</div>
                <div class="kpi-value">${lowStock.length}</div>
                <div class="kpi-change">at or below reorder point</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Inventory value</div>
                <div class="kpi-value">$${Math.round(products.reduce((s, p) => s + p.stock * p.price, 0)).toLocaleString()}</div>
                <div class="kpi-change">at current prices</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Movements (recent)</div>
                <div class="kpi-value">${movements.length}</div>
                <div class="kpi-change">${movements.filter(m => m.type === 'In').length} in / ${movements.filter(m => m.type === 'Out').length} out</div>
            </div>
        </div>

        <!-- Alerts -->
        ${lowStock.length ? `
        <div class="bulk-bar show" style="background:var(--warning-soft);border-color:var(--warning);">
            <span style="font-size:14px;color:var(--warning);font-weight:600;">${lowStock.length} product${lowStock.length === 1 ? '' : 's'} at or below the reorder point</span>
            <div class="spacer"></div>
            <button class="btn btn-secondary btn-sm" id="reorderAllBtn">Create purchase orders</button>
        </div>
        ` : ''}

        <div class="filters-bar">
            <div class="filter-tabs">
                <button class="filter-tab active" data-filter="all">All products</button>
                <button class="filter-tab" data-filter="low">Low stock</button>
                <button class="filter-tab" data-filter="ok">In stock</button>
            </div>
            <div class="filter-actions">
                <div class="search-box">
                    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
                    <input type="text" placeholder="Search products" class="search-box-input" id="invSearch">
                </div>
                <select class="select-input" id="warehouseFilter" aria-label="Warehouse">
                    <option value="all">All warehouses</option>
                    ${[...new Set(products.map(p => p.warehouse))].map(w => `<option>${esc(w)}</option>`).join('')}
                </select>
            </div>
        </div>

        <div class="table-container" id="productTable">
            <div class="table-scroll">
                <table class="data-table">
                    <thead>
                        <tr><th><input type="checkbox" class="checkbox" data-select-all aria-label="Select all"></th><th>Product</th><th>SKU</th><th>Category</th><th>Price</th><th>Stock</th><th>Reorder at</th><th>Warehouse</th><th></th></tr>
                    </thead>
                    <tbody>
                        ${products.map(p => {
                            const low = p.stock <= p.reorder;
                            return `
                                <tr data-product-id="${p.id}" data-low="${low}" data-warehouse="${esc(p.warehouse)}">
                                    <td><input type="checkbox" class="checkbox" data-select-id="${p.id}" aria-label="Select ${esc(p.name)}"></td>
                                    <td>
                                        <div class="table-cell-with-avatar">
                                            <div class="table-avatar">${esc(p.name.charAt(0))}</div>
                                            <span class="table-primary">${esc(p.name)}</span>
                                        </div>
                                    </td>
                                    <td class="mono">${p.sku}</td>
                                    <td class="table-secondary">${esc(p.category)}</td>
                                    <td class="table-value">$${Number(p.price).toFixed(2)}</td>
                                    <td><span class="priority-tag ${low ? 'priority-Urgent' : 'priority-Low'}">${p.stock}</span></td>
                                    <td class="mono">${p.reorder}</td>
                                    <td class="table-secondary">${esc(p.warehouse)}</td>
                                    <td>
                                        <div class="table-actions">
                                            <button class="icon-btn" data-move="${p.id}" title="Record stock movement"><svg viewBox="0 0 24 24"><path d="M7 16V4m0 0L3 8m4-4 4 4"/><path d="M17 8v12m0 0 4-4m-4 4-4-4"/></svg></button>
                                            <button class="icon-btn" data-menu="${p.id}" title="More options"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg></button>
                                        </div>
                                    </td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        </div>

        <!-- Recent movements -->
        <div class="dashboard-card" style="margin-top:16px;">
            <div class="card-header"><h3 class="card-title">Recent movements</h3><span class="card-subtitle">stock in and out</span></div>
            <div class="card-content flush">
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr><th>Date</th><th>Product</th><th>Type</th><th>Qty</th><th>Reference</th></tr></thead>
                        <tbody>
                            ${movements.map(m => `
                                <tr>
                                    <td class="table-secondary mono">${m.date}</td>
                                    <td>${esc(m.product)}</td>
                                    <td><span class="status-badge ${m.type === 'In' ? 'status-success' : 'status-warning'}">${m.type}</span></td>
                                    <td class="mono">${m.qty}</td>
                                    <td class="table-secondary mono">${esc(m.ref)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

function openProductForm(product = null) {
    const fields = `
        ${FormUtils.field({ name: 'name', label: 'Product name', required: true, value: product?.name || '' })}
        <div class="form-row">
            ${FormUtils.field({ name: 'sku', label: 'SKU', required: true, value: product?.sku || '', half: true })}
            ${FormUtils.field({ name: 'category', label: 'Category', required: true, value: product?.category || '', options: ['Subscription', 'Consulting', 'Support', 'Add-on', 'Training', 'Hardware'], half: true })}
        </div>
        <div class="form-row">
            ${FormUtils.field({ name: 'price', label: 'Price (USD)', type: 'number', min: 0, step: 0.01, required: true, value: product?.price ?? '', half: true })}
            ${FormUtils.field({ name: 'warehouse', label: 'Warehouse', type: 'select', required: true, value: product?.warehouse || 'Main', options: ['Main', 'Digital', 'Austin'], half: true })}
        </div>
        <div class="form-row">
            ${FormUtils.field({ name: 'stock', label: 'Current stock', type: 'number', min: 0, required: true, value: product?.stock ?? 0, half: true })}
            ${FormUtils.field({ name: 'reorder', label: 'Reorder point', type: 'number', min: 0, value: product?.reorder ?? 0, half: true })}
        </div>
    `;
    Modal.form({
        title: product ? `Edit ${product.name}` : 'Add product',
        fields,
        submitLabel: product ? 'Save changes' : 'Add product',
        onSubmit: (form) => {
            if (!FormUtils.validate(form)) return false;
            const d = FormUtils.getData(form);
            ['price', 'stock', 'reorder'].forEach(k => d[k] = Number(d[k] || 0));
            if (product) {
                Storage.update('products', product.id, d);
                Toast.success(`Product ${d.name} updated`);
            } else {
                Storage.create('products', { ...d, id: Storage.nextId('products', 'PRD') });
                Toast.success(`Product ${d.name} added`);
            }
            window.erpApp.reload();
        },
    });
}

function openMovementForm(product) {
    Modal.form({
        title: `Stock movement — ${product.name}`,
        fields: `
            ${FormUtils.field({ name: 'type', label: 'Type', type: 'select', required: true, options: [{ value: 'In', label: 'Stock in' }, { value: 'Out', label: 'Stock out' }] })}
            ${FormUtils.field({ name: 'qty', label: 'Quantity', type: 'number', min: 1, required: true, value: 1 })}
            ${FormUtils.field({ name: 'ref', label: 'Reference', value: '', placeholder: 'ORD-XXXX or PO-XXXX', required: true })}
        `,
        submitLabel: 'Record movement',
        onSubmit: (form) => {
            if (!FormUtils.validate(form)) return false;
            const d = FormUtils.getData(form);
            d.qty = Number(d.qty);
            if (d.type === 'Out' && d.qty > product.stock) {
                Toast.error(`Only ${product.stock} in stock — cannot move out ${d.qty}`);
                return false;
            }
            const newStock = d.type === 'In' ? product.stock + d.qty : product.stock - d.qty;
            Storage.update('products', product.id, { stock: newStock });
            Storage.create('movements', {
                id: Storage.nextId('movements', 'MOV'),
                product: product.name, type: d.type, qty: d.qty,
                date: new Date().toISOString().slice(0, 10), ref: d.ref,
            });
            Toast.success(`${d.type === 'In' ? '+' : '−'}${d.qty} ${product.name} → ${newStock} in stock`);
            window.erpApp.reload();
        },
    });
}

export function init() {
    document.getElementById('productCreateBtn')?.addEventListener('click', () => openProductForm());
    document.getElementById('invExport')?.addEventListener('click', () => {
        TableUtils.exportCSV(Storage.load('products'), 'ektazept-inventory.csv');
        Toast.success('Inventory exported');
    });

    // Reorder all low-stock
    document.getElementById('reorderAllBtn')?.addEventListener('click', () => {
        const low = Storage.load('products').filter(p => p.stock <= p.reorder);
        Modal.confirm({
            title: 'Create purchase orders',
            message: `Create draft purchase orders to restock ${low.length} product${low.length === 1 ? '' : 's'}?`,
            confirmLabel: 'Create POs',
            onConfirm: () => {
                low.forEach(p => {
                    const qty = Math.max(p.reorder, p.reorder * 2 - p.stock);
                    Storage.create('purchaseOrders', {
                        id: Storage.nextId('purchaseOrders', 'PO'),
                        supplier: 'TechParts Ltd',
                        items: `${p.name} (${qty})`,
                        amount: qty * p.price,
                        status: 'Pending',
                        date: new Date().toISOString().slice(0, 10),
                        expected: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
                    });
                });
                Toast.success(`${low.length} purchase order${low.length === 1 ? '' : 's'} created — see Purchasing`);
            },
        });
    });

    document.getElementById('productTable')?.addEventListener('click', (e) => {
        const move = e.target.closest('[data-move]');
        const menuBtn = e.target.closest('[data-menu]');
        if (move) {
            const p = Storage.load('products').find(x => x.id === move.dataset.move);
            if (p) openMovementForm(p);
        } else if (menuBtn) {
            const id = menuBtn.dataset.menu;
            const p = Storage.load('products').find(x => x.id === id);
            if (!p) return;
            Menu.open(menuBtn, [
                { label: 'Edit product', icon: ICONS.edit, onClick: () => openProductForm(p) },
                { label: 'Record movement', icon: ICONS.move, onClick: () => openMovementForm(p) },
                '-',
                { label: 'Delete product', icon: ICONS.trash, danger: true, onClick: () => {
                    Modal.confirm({
                        title: 'Delete product',
                        message: `Delete ${p.name}? Movement history stays.`,
                        confirmLabel: 'Delete',
                        danger: true,
                        onConfirm: () => { Storage.delete('products', id); Toast.success('Product deleted'); window.erpApp.reload(); },
                    });
                } },
            ]);
        }
    });

    // Filters
    const apply = () => {
        const f = document.querySelector('.filter-tab.active')?.dataset.filter || 'all';
        const w = document.getElementById('warehouseFilter')?.value || 'all';
        document.querySelectorAll('#productTable tbody tr').forEach(row => {
            const okF = f === 'all' || (f === 'low' ? row.dataset.low === 'true' : row.dataset.low === 'false');
            const okW = w === 'all' || row.dataset.warehouse === w;
            row.style.display = okF && okW ? '' : 'none';
        });
    };
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            apply();
        });
    });
    document.getElementById('warehouseFilter')?.addEventListener('change', apply);
    document.getElementById('invSearch')?.addEventListener('input', (e) => {
        const q = e.target.value.toLowerCase();
        document.querySelectorAll('#productTable tbody tr').forEach(row => {
            row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
        });
    });
}

const ICONS = {
    edit: '<svg viewBox="0 0 24 24"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
    move: '<svg viewBox="0 0 24 24"><path d="M7 16V4m0 0L3 8m4-4 4 4"/><path d="M17 8v12m0 0 4-4m-4 4-4-4"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
};
