// Invoices Module — CRUD, line items, tax totals, email, payment, print, CSV
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import Menu from '../components/menu.js';
import FormUtils from '../utils/forms.js';
import TableUtils from '../utils/table.js';

const STATUS_COLORS = {
    'Paid': 'success', 'Pending': 'warning', 'Sent': 'info', 'Overdue': 'error', 'Draft': 'neutral',
};

function itemsSubtotal(items) {
    return (items || []).reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0), 0);
}

function taxAmount(subtotal, taxPct) {
    return subtotal * ((Number(taxPct) || 0) / 100);
}

function fmtDate(iso) {
    if (!iso) return '—';
    return new Date(iso + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function currencySymbol(currency) {
    return String(currency || 'USD ($)').match(/\((.+)\)/)?.[1] || '$';
}

function fmtMoney(n, cur = '$') {
    return `${cur}${Number(n).toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
}

export function render() {
    const invoices = Storage.load('invoices');
    const paid = invoices.filter(i => i.status === 'Paid');
    const pending = invoices.filter(i => ['Pending', 'Sent'].includes(i.status));
    const overdue = invoices.filter(i => i.status === 'Overdue');
    const outstanding = pending.reduce((s, i) => s + i.amount, 0);

    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Invoices</h1>
                <p class="page-description">Create, send, and track invoices</p>
            </div>
            <button class="btn btn-primary" id="invoiceCreateBtn">
                <svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                Create invoice
            </button>
        </div>

        <!-- Invoice stats -->
        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-label">Billed this month</div>
                <div class="kpi-value">$${invoices.reduce((s, i) => s + i.amount, 0).toLocaleString()}</div>
                <div class="kpi-change">across ${invoices.length} invoices</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Paid</div>
                <div class="kpi-value">${paid.length}</div>
                <div class="kpi-change">${invoices.length ? ((paid.length / invoices.length) * 100).toFixed(1) : '0.0'}% paid rate</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Outstanding</div>
                <div class="kpi-value">$${outstanding.toLocaleString()}</div>
                <div class="kpi-change">${pending.length} invoices pending</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Overdue</div>
                <div class="kpi-value">${overdue.length}</div>
                <div class="kpi-change">needs attention</div>
            </div>
        </div>

        <!-- Filters -->
        <div class="filters-bar">
            <div class="filter-tabs">
                <button class="filter-tab active" data-status="all">All invoices <span class="count">${invoices.length}</span></button>
                <button class="filter-tab" data-status="paid">Paid <span class="count">${paid.length}</span></button>
                <button class="filter-tab" data-status="pending">Pending <span class="count">${pending.length}</span></button>
                <button class="filter-tab" data-status="overdue">Overdue <span class="count">${overdue.length}</span></button>
                <button class="filter-tab" data-status="draft">Draft</button>
            </div>
            <div class="filter-actions">
                <div class="search-box">
                    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
                    <input type="text" placeholder="Search invoices" class="search-box-input" id="invoiceSearch">
                </div>
            </div>
        </div>

        <!-- Invoice Table -->
        <div class="table-container" id="invoiceTable">
            <div class="table-scroll">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th><input type="checkbox" class="checkbox" data-select-all aria-label="Select all"></th>
                            <th>Invoice</th>
                            <th>Customer</th>
                            <th>Issued</th>
                            <th>Due</th>
                            <th>Amount</th>
                            <th>Status</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        ${renderInvoices(invoices)}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function renderInvoices(invoices) {
    if (!invoices.length) {
        return `<tr><td colspan="8"><div class="empty-state">
            <div class="es-title">No invoices match</div>
            <div class="es-text">Try clearing the search or filters, or create a new invoice.</div>
        </div></td></tr>`;
    }
    return invoices.map(invoice => `
        <tr data-invoice-id="${invoice.id}">
            <td><input type="checkbox" class="checkbox" data-select-id="${invoice.id}" aria-label="Select ${invoice.id}"></td>
            <td class="mono table-primary">${invoice.id}</td>
            <td>
                <div class="table-cell-with-avatar">
                    <div class="table-avatar">${esc(invoice.customer.charAt(0))}</div>
                    <span>${esc(invoice.customer)}</span>
                </div>
            </td>
            <td class="table-secondary mono">${fmtDate(invoice.date)}</td>
            <td class="table-secondary mono">${fmtDate(invoice.dueDate)}</td>
            <td class="table-value">$${Number(invoice.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
            <td><span class="status-badge status-${STATUS_COLORS[invoice.status] || 'neutral'}">${invoice.status}</span></td>
            <td>
                <div class="table-actions">
                    <button class="icon-btn" data-view="${invoice.id}" title="View invoice">
                        <svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    </button>
                    <button class="icon-btn" data-download="${invoice.id}" title="Download CSV">
                        <svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/></svg>
                    </button>
                    <button class="icon-btn" data-email="${invoice.id}" title="Send email">
                        <svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg>
                    </button>
                    <button class="icon-btn" data-menu="${invoice.id}" title="More options">
                        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

/* ---------- Create / Edit form with line items ---------- */
function openInvoiceForm(invoice = null) {
    const customers = Storage.load('customers').map(c => c.name);
    const customerOptions = customers.length ? customers : ['Acme Corporation', 'TechStart Inc'];
    const items = invoice?.items?.length ? invoice.items : [{ description: '', qty: 1, price: 0 }];
    const todayIso = isoDate(new Date());

    const fields = `
        ${FormUtils.field({ name: 'customer', label: 'Customer', type: 'select', required: true, value: invoice?.customer || '', options: customerOptions })}
        <div class="form-row">
            ${FormUtils.field({ name: 'date', label: 'Invoice date', type: 'date', required: true, value: invoice?.date || todayIso, half: true })}
            ${FormUtils.field({ name: 'dueDate', label: 'Due date', type: 'date', required: true, value: invoice?.dueDate || '', half: true })}
        </div>
        ${FormUtils.field({ name: 'status', label: 'Status', type: 'select', required: true, value: invoice?.status || 'Draft', options: ['Draft', 'Sent', 'Pending', 'Paid', 'Overdue'] })}
        <div class="form-field">
            <label>Line items</label>
            <div class="item-editor" id="invItems">
                <div class="item-editor-head"><span>Description</span><span>Qty</span><span>Unit price</span><span style="text-align:right">Amount</span><span></span></div>
                <div id="invItemsRows"></div>
                <button type="button" class="item-editor-add" id="invAddItem">+ Add line item</button>
                <div class="item-editor-totals">
                    <span><span class="t-label">Subtotal</span><span class="t-value" id="invSubtotal">$0.00</span></span>
                    <span><span class="t-label">Tax %</span><span class="t-value"><input type="number" id="invTaxPct" min="0" max="100" step="0.5" value="${invoice?.taxPct ?? 0}" style="width:56px;border:1px solid var(--line);border-radius:6px;padding:3px 6px;font-family:var(--mono);font-size:12.5px;">%</span></span>
                    <span><span class="t-label">Tax</span><span class="t-value" id="invTaxAmt">$0.00</span></span>
                    <span class="grand"><span class="t-label">Total</span><span class="t-value" id="invTotal">$0.00</span></span>
                </div>
            </div>
        </div>
        ${FormUtils.field({ name: 'notes', label: 'Notes', type: 'textarea', value: invoice?.notes || '' })}
    `;

    Modal.form({
        title: invoice ? `Edit ${invoice.id}` : 'Create invoice',
        fields,
        submitLabel: invoice ? 'Save changes' : 'Create invoice',
        wide: true,
        onSubmit: (form, root) => {
            if (!FormUtils.validate(form)) return false;
            const data = FormUtils.getData(form);
            const items = collectItems(root);
            if (!items.length) { Toast.error('Add at least one line item'); return false; }
            if (data.dueDate < data.date) { Toast.error('Due date cannot be before the invoice date'); return false; }

            const subtotal = itemsSubtotal(items);
            const taxPct = parseFloat(root.querySelector('#invTaxPct').value) || 0;
            const amount = subtotal + taxAmount(subtotal, taxPct);

            if (invoice) {
                Storage.update('invoices', invoice.id, { ...data, items, taxPct, amount });
                Toast.success(`Invoice ${invoice.id} updated`);
            } else {
                const record = {
                    id: Storage.nextId('invoices', 'INV'),
                    ...data, items, taxPct, amount,
                };
                Storage.create('invoices', record);
                Toast.success(`Invoice ${record.id} created — $${amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`);
            }
            window.erpApp.reload();
        },
        onMount: (root) => {
            const rows = root.querySelector('#invItemsRows');
            const addRow = (item = { description: '', qty: 1, price: 0 }) => {
                const row = document.createElement('div');
                row.className = 'item-editor-row';
                row.innerHTML = `
                    <input type="text" placeholder="Description" value="${esc(item.description)}">
                    <input type="number" min="1" step="1" value="${item.qty}">
                    <input type="number" min="0" step="0.01" value="${item.price}">
                    <span class="item-total">$0.00</span>
                    <button type="button" class="item-remove" aria-label="Remove line"><svg viewBox="0 0 24 24"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
                `;
                row.querySelector('.item-remove').addEventListener('click', () => { row.remove(); updateTotals(root); });
                rows.appendChild(row);
                updateTotals(root);
            };
            items.forEach(addRow);
            root.querySelector('#invAddItem').addEventListener('click', () => addRow());
            rows.addEventListener('input', () => updateTotals(root));
            root.querySelector('#invTaxPct').addEventListener('input', () => updateTotals(root));
        },
    });
}

function collectItems(root) {
    return [...root.querySelectorAll('.item-editor-row')].map(row => {
        const [description, qty, price] = row.querySelectorAll('input');
        return { description: description.value.trim(), qty: parseInt(qty.value) || 0, price: parseFloat(price.value) || 0 };
    }).filter(i => i.description && i.qty > 0);
}

function updateTotals(root) {
    const items = [...root.querySelectorAll('.item-editor-row')];
    let subtotal = 0;
    items.forEach(row => {
        const [description, qty, price] = row.querySelectorAll('input');
        const total = (parseFloat(qty.value) || 0) * (parseFloat(price.value) || 0);
        subtotal += total;
        row.querySelector('.item-total').textContent = `$${total.toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
    });
    const taxPct = parseFloat(root.querySelector('#invTaxPct')?.value) || 0;
    const tax = taxAmount(subtotal, taxPct);
    root.querySelector('#invSubtotal').textContent = `$${subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
    root.querySelector('#invTaxAmt').textContent = `$${tax.toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
    root.querySelector('#invTotal').textContent = `$${(subtotal + tax).toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
}

/* ---------- Invoice preview ---------- */
function viewInvoice(id) {
    const inv = Storage.load('invoices').find(i => i.id === id);
    if (!inv) return;
    const subtotal = itemsSubtotal(inv.items);
    const tax = taxAmount(subtotal, inv.taxPct);
    // Compute from line items so the document is always internally consistent
    // (falls back to the stored amount for itemless invoices)
    const total = (inv.items || []).length ? subtotal + tax : Number(inv.amount);
    const profile = Storage.load('companyProfile');
    const customer = Storage.load('customers').find(c => c.name === inv.customer);
    const cur = currencySymbol(profile.currency);

    Modal.detail({
        title: `Invoice ${inv.id}`,
        wide: true,
        content: `
            <div class="print-area">
                <div class="invoice-doc" id="invoiceDoc" data-status="${esc(inv.status)}">
                    <header class="inv-head">
                        <div class="inv-head-left">
                            <div class="inv-title">INVOICE</div>
                            <div class="inv-meta">
                                <div class="inv-meta-row"><span class="inv-meta-label">No.</span><span class="inv-meta-value mono">${esc(inv.id)}</span></div>
                                <div class="inv-meta-row"><span class="inv-meta-label">Issued</span><span class="inv-meta-value mono">${fmtDate(inv.date)}, ${new Date(inv.date + 'T00:00:00').getFullYear()}</span></div>
                                <div class="inv-meta-row"><span class="inv-meta-label">Due</span><span class="inv-meta-value mono">${fmtDate(inv.dueDate)}, ${new Date(inv.dueDate + 'T00:00:00').getFullYear()}</span></div>
                            </div>
                            <div class="inv-status"><span class="inv-status-dot"></span>${esc(inv.status)}</div>
                        </div>
                        <div class="inv-head-right">
                            <div class="inv-from-name">${esc(profile.name)}</div>
                            <div class="inv-from-lines">
                                ${esc(profile.domain)}<br>
                                ${esc(profile.billingEmail)}
                            </div>
                        </div>
                    </header>

                    <div class="inv-bill-to">
                        <div class="inv-bill-label">BILLED TO</div>
                        <div class="inv-bill-name">${esc(inv.customer)}</div>
                        ${customer?.contact ? `<div class="inv-bill-lines">${esc(customer.contact)}</div>` : ''}
                        ${customer?.address ? `<div class="inv-bill-lines">${esc(customer.address)}</div>` : ''}
                        ${customer?.phone ? `<div class="inv-bill-lines mono">${esc(customer.phone)}</div>` : ''}
                        ${customer?.email ? `<div class="inv-bill-lines mono">${esc(customer.email)}</div>` : ''}
                    </div>

                    <table class="inv-table">
                        <thead>
                            <tr>
                                <th class="inv-col-desc">Description</th>
                                <th class="inv-col-qty">Qty</th>
                                <th class="inv-col-price">Unit price</th>
                                <th class="inv-col-amt">Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${(inv.items || []).map(it => `
                                <tr>
                                    <td class="inv-col-desc">${esc(it.description)}</td>
                                    <td class="inv-col-qty mono">${it.qty}</td>
                                    <td class="inv-col-price mono">${fmtMoney(it.price, cur)}</td>
                                    <td class="inv-col-amt mono">${fmtMoney(it.qty * it.price, cur)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>

                    <div class="inv-totals">
                        <div class="inv-totals-inner">
                            <div class="inv-totals-row"><span>Subtotal</span><span class="mono">${fmtMoney(subtotal, cur)}</span></div>
                            <div class="inv-totals-row"><span>Tax (${inv.taxPct || 0}%)</span><span class="mono">${fmtMoney(tax, cur)}</span></div>
                            <div class="inv-totals-row inv-totals-final"><span>TOTAL</span><span class="mono">${fmtMoney(total, cur)}</span></div>
                        </div>
                    </div>

                    ${inv.notes ? `
                    <div class="inv-notes">
                        <div class="inv-notes-label">NOTES</div>
                        <p>${esc(inv.notes)}</p>
                    </div>` : ''}

                    <footer class="inv-foot">
                        <div class="inv-sign">
                            <div class="inv-sign-script">Ektazept</div>
                            <div class="inv-sign-rule"></div>
                            <div class="inv-sign-caption">Authorized signature</div>
                        </div>
                        <div class="inv-thanks">Thank you for your business.</div>
                    </footer>

                    <div class="inv-stripe"><span>EKTAZEPT · ${esc((profile.tagline || '').toUpperCase())}</span></div>
                </div>
            </div>
        `,
        actions: [
            { label: 'Print', onClick: () => window.print() },
            { label: 'Record payment', onClick: () => recordPayment(id) },
            { label: 'Email', onClick: () => openEmailModal(inv) },
            { label: 'Edit', primary: true, onClick: () => openInvoiceForm(inv) },
            { label: 'Delete', danger: true, onClick: () => deleteInvoice(id) },
        ],
    });
}

/* ---------- Send email ---------- */
function openEmailModal(inv) {
    const fields = `
        ${FormUtils.field({ name: 'to', label: 'To', value: emailOf(inv.customer), required: true })}
        ${FormUtils.field({ name: 'subject', label: 'Subject', required: true, value: `Invoice ${inv.id} from Ektazept` })}
        ${FormUtils.field({ name: 'body', label: 'Message', type: 'textarea', rows: 5, value: `Hello,\n\nPlease find attached invoice ${inv.id} for $${Number(inv.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}, due ${fmtDate(inv.dueDate)}.\n\nThank you,\nEktazept` })}
        <label class="form-field form-check"><input type="checkbox" name="attach" checked><span>Attach invoice (PDF)</span></label>
    `;
    Modal.form({
        title: `Send invoice ${inv.id}`,
        fields,
        submitLabel: 'Send',
        onSubmit: (form) => {
            if (!FormUtils.validate(form)) return false;
            if (inv.status === 'Draft') {
                Storage.update('invoices', inv.id, { status: 'Sent' });
            }
            Toast.success(`Invoice ${inv.id} sent to ${emailOf(inv.customer)}`);
            window.erpApp.reload();
        },
    });
}

function emailOf(customerName) {
    const c = Storage.load('customers').find(c => c.name === customerName);
    return c?.email || `billing@${customerName.toLowerCase().replace(/[^a-z]/g, '')}.com`;
}

/* ---------- Record payment ---------- */
function recordPayment(id) {
    const inv = Storage.load('invoices').find(i => i.id === id);
    if (!inv) return;
    const fields = `
        ${FormUtils.field({ name: 'amount', label: 'Amount received (USD)', type: 'number', min: 0, step: 0.01, required: true, value: inv.amount })}
        ${FormUtils.field({ name: 'method', label: 'Method', type: 'select', required: true, options: ['Bank transfer', 'Credit card', 'Cash'], value: 'Bank transfer' })}
        ${FormUtils.field({ name: 'date', label: 'Payment date', type: 'date', required: true, value: isoDate(new Date()) })}
    `;
    Modal.form({
        title: `Record payment for ${inv.id}`,
        fields,
        submitLabel: 'Record payment',
        onSubmit: (form) => {
            if (!FormUtils.validate(form)) return false;
            const data = FormUtils.getData(form);
            if (data.amount < inv.amount) {
                Toast.warning(`Partial payment of $${data.amount.toLocaleString()} recorded`);
            }
            Storage.update('invoices', inv.id, { status: 'Paid' });
            Storage.create('payments', {
                id: Storage.nextId('payments', 'PAY'),
                invoice: inv.id,
                customer: inv.customer,
                method: data.method,
                amount: data.amount,
                fee: data.method === 'Credit card' ? data.amount * 0.03 : 0,
                date: data.date,
                status: 'Completed',
            });
            Toast.success(`Payment recorded — ${inv.id} marked Paid`);
            window.erpApp.reload();
        },
    });
}

/* ---------- Delete ---------- */
function deleteInvoice(id) {
    Modal.confirm({
        title: 'Delete invoice',
        message: `Are you sure you want to delete invoice ${id}? This cannot be undone.`,
        confirmLabel: 'Delete',
        danger: true,
        onConfirm: () => {
            if (Storage.delete('invoices', id)) {
                Toast.success(`Invoice ${id} deleted`);
                window.erpApp.reload();
            }
        },
    });
}

function isoDate(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function init() {
    document.getElementById('invoiceCreateBtn')?.addEventListener('click', () => openInvoiceForm());

    // Row actions
    document.getElementById('invoiceTable')?.addEventListener('click', (e) => {
        const view = e.target.closest('[data-view]');
        const download = e.target.closest('[data-download]');
        const emailBtn = e.target.closest('[data-email]');
        const menuBtn = e.target.closest('[data-menu]');

        if (view) { viewInvoice(view.dataset.view); return; }
        if (download) {
            const inv = Storage.load('invoices').find(i => i.id === download.dataset.download);
            if (inv) {
                TableUtils.exportCSV([inv], `${inv.id}.csv`);
                Toast.success(`${inv.id} downloaded as CSV`);
            }
            return;
        }
        if (emailBtn) {
            const inv = Storage.load('invoices').find(i => i.id === emailBtn.dataset.email);
            if (inv) openEmailModal(inv);
            return;
        }
        if (menuBtn) {
            const id = menuBtn.dataset.menu;
            const inv = Storage.load('invoices').find(i => i.id === id);
            if (!inv) return;
            Menu.open(menuBtn, [
                { label: 'View invoice', icon: ICONS.eye, onClick: () => viewInvoice(id) },
                { label: 'Edit invoice', icon: ICONS.edit, onClick: () => openInvoiceForm(inv) },
                '-',
                { label: 'Send email', icon: ICONS.mail, onClick: () => openEmailModal(inv) },
                ...(inv.status !== 'Paid' ? [{ label: 'Record payment', icon: ICONS.card, onClick: () => recordPayment(id) }] : []),
                { label: 'Print', icon: ICONS.print, onClick: () => { viewInvoice(id); setTimeout(() => window.print(), 300); } },
                '-',
                { label: 'Delete invoice', icon: ICONS.trash, danger: true, onClick: () => deleteInvoice(id) },
            ]);
        }
    });

    // Filter tabs
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            filterInvoices(tab.dataset.status);
        });
    });

    // Search
    document.getElementById('invoiceSearch')?.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        document.querySelectorAll('#invoiceTable tbody tr').forEach(row => {
            if (row.querySelector('.empty-state')) return;
            row.style.display = row.textContent.toLowerCase().includes(query) ? '' : 'none';
        });
    });
}

function filterInvoices(status) {
    document.querySelectorAll('#invoiceTable tbody tr').forEach(row => {
        if (row.querySelector('.empty-state')) return;
        const badge = row.querySelector('.status-badge');
        const rowStatus = badge ? badge.textContent.toLowerCase() : '';
        if (status === 'all') { row.style.display = ''; return; }
        const isPending = ['pending', 'sent'].includes(rowStatus);
        const show = status === 'pending' ? isPending : rowStatus === status;
        row.style.display = show ? '' : 'none';
    });
}

const ICONS = {
    eye: '<svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    mail: '<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg>',
    card: '<svg viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M2 10h20"/></svg>',
    print: '<svg viewBox="0 0 24 24"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v8H6z"/></svg>',
};
