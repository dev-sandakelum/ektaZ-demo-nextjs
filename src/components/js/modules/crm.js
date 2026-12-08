// CRM Module — CRUD, customer details with related orders/invoices, email/call
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import Menu from '../components/menu.js';
import FormUtils from '../utils/forms.js';
import TableUtils from '../utils/table.js';

const STAGE_BADGE = {
    'Customer': 'status-success',
    'Negotiation': 'status-info',
    'Qualification': 'status-warning',
};

export function render() {
    const customers = Storage.load('customers');

    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">CRM</h1>
                <p class="page-description">Manage customers, leads, and the sales pipeline</p>
            </div>
            <button class="btn btn-primary" id="customerCreateBtn">
                <svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                Add customer
            </button>
        </div>

        <!-- Pipeline stats -->
        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-label">Total customers</div>
                <div class="kpi-value">${customers.length}</div>
                <div class="kpi-change">+127 this month</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Active leads</div>
                <div class="kpi-value">${customers.filter(c => c.stage !== 'Customer').length}</div>
                <div class="kpi-change">+34 this week</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Pipeline value</div>
                <div class="kpi-value">$${(customers.reduce((s, c) => s + c.value, 0) / 1000).toFixed(0)}K</div>
                <div class="kpi-change">+18.5% vs last month</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Conversion rate</div>
                <div class="kpi-value">28.4%</div>
                <div class="kpi-change">+3.2 pt vs last month</div>
            </div>
        </div>

        <!-- Filters -->
        <div class="filters-bar">
            <div class="filter-tabs">
                <button class="filter-tab active" data-filter="all">All contacts</button>
                <button class="filter-tab" data-filter="customer">Customers</button>
                <button class="filter-tab" data-filter="lead">Leads</button>
            </div>
            <div class="filter-actions">
                <div class="search-box">
                    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
                    <input type="text" placeholder="Search customers" class="search-box-input" id="crmSearch">
                </div>
            </div>
        </div>

        <!-- CRM Table -->
        <div class="table-container" id="crmTable">
            <div class="table-scroll">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th><input type="checkbox" class="checkbox" data-select-all aria-label="Select all"></th>
                            <th>Company</th>
                            <th>Contact person</th>
                            <th>Email</th>
                            <th>Value</th>
                            <th>Stage</th>
                            <th>Last contact</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        ${renderCustomers(customers)}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function renderCustomers(customers) {
    if (!customers.length) {
        return `<tr><td colspan="8"><div class="empty-state">
            <div class="es-title">No customers match</div>
            <div class="es-text">Try clearing the search or filters, or add a new customer.</div>
        </div></td></tr>`;
    }
    return customers.map(c => `
        <tr data-customer-id="${c.id}">
            <td><input type="checkbox" class="checkbox" data-select-id="${c.id}" aria-label="Select ${esc(c.name)}"></td>
            <td>
                <div class="table-cell-with-avatar">
                    <div class="table-avatar">${esc(c.name.charAt(0))}</div>
                    <span class="table-primary">${esc(c.name)}</span>
                </div>
            </td>
            <td>${esc(c.contact)}</td>
            <td><a href="#" class="table-link" data-email="${c.id}">${esc(c.email)}</a></td>
            <td class="table-value">$${Number(c.value).toLocaleString()}</td>
            <td><span class="status-badge ${STAGE_BADGE[c.stage] || 'status-neutral'}">${esc(c.stage)}</span></td>
            <td class="table-secondary mono">${esc(c.lastContact)}</td>
            <td>
                <div class="table-actions">
                    <button class="icon-btn" data-view="${c.id}" title="Open customer">
                        <svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    </button>
                    <button class="icon-btn" data-menu="${c.id}" title="More options">
                        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

/* ---------- Create / Edit form ---------- */
function openCustomerForm(customer = null) {
    const fields = `
        ${FormUtils.field({ name: 'name', label: 'Company name', required: true, value: customer?.name || '' })}
        ${FormUtils.field({ name: 'contact', label: 'Contact person', required: true, value: customer?.contact || '' })}
        ${FormUtils.field({ name: 'email', label: 'Email', type: 'email', required: true, value: customer?.email || '' })}
        ${FormUtils.field({ name: 'phone', label: 'Phone', type: 'tel', required: true, value: customer?.phone || '', hint: 'Format: +1 (555) 123-4567' })}
        <div class="form-row">
            ${FormUtils.field({ name: 'value', label: 'Customer value (USD)', type: 'number', min: 0, value: customer?.value ?? '', half: true })}
            ${FormUtils.field({ name: 'stage', label: 'Stage', type: 'select', required: true, value: customer?.stage || 'Qualification', options: ['Qualification', 'Negotiation', 'Customer'], half: true })}
        </div>
        ${FormUtils.field({ name: 'status', label: 'Status', type: 'select', value: customer?.status || 'Active', options: ['Active', 'Inactive'] })}
        ${FormUtils.field({ name: 'notes', label: 'Notes', type: 'textarea', value: customer?.notes || '' })}
    `;

    Modal.form({
        title: customer ? `Edit ${customer.name}` : 'Add customer',
        fields,
        submitLabel: customer ? 'Save changes' : 'Add customer',
        onSubmit: (form) => {
            if (!FormUtils.validate(form)) return false;
            const data = FormUtils.getData(form);

            if (customer) {
                Storage.update('customers', customer.id, data);
                Toast.success(`Customer ${data.name} updated`);
            } else {
                Storage.create('customers', {
                    ...data,
                    id: Storage.nextId('customers', 'CUS'),
                    lastContact: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                });
                Toast.success(`Customer ${data.name} added`);
            }
            window.erpApp.reload();
        },
    });
}

/* ---------- Customer details (with related orders + invoices) ---------- */
function viewCustomer(id) {
    const customer = Storage.load('customers').find(c => c.id === id);
    if (!customer) return;
    const orders = Storage.load('orders').filter(o => o.customer === customer.name);
    const invoices = Storage.load('invoices').filter(i => i.customer === customer.name);

    Modal.detail({
        title: customer.name,
        wide: true,
        content: `
            <div class="detail-grid">
                <div class="detail-item"><div class="di-label">Contact</div><div class="di-value">${esc(customer.contact)}</div></div>
                <div class="detail-item"><div class="di-label">Email</div><div class="di-value mono">${esc(customer.email)}</div></div>
                <div class="detail-item"><div class="di-label">Phone</div><div class="di-value mono">${esc(customer.phone)}</div></div>
                <div class="detail-item"><div class="di-label">Stage</div><div class="di-value"><span class="status-badge ${STAGE_BADGE[customer.stage] || 'status-neutral'}">${esc(customer.stage)}</span></div></div>
                <div class="detail-item"><div class="di-label">Value</div><div class="di-value mono">$${Number(customer.value).toLocaleString()}</div></div>
                <div class="detail-item"><div class="di-label">Last contact</div><div class="di-value mono">${esc(customer.lastContact)}</div></div>
            </div>
            ${customer.notes ? `<h3>Notes</h3><p>${esc(customer.notes)}</p>` : ''}
            <h3>Orders (${orders.length})</h3>
            ${orders.length ? `
            <div class="table-container"><div class="table-scroll"><table class="data-table">
                <thead><tr><th>Order</th><th>Date</th><th>Total</th><th>Status</th></tr></thead>
                <tbody>
                    ${orders.map(o => `<tr><td class="mono">${o.id}</td><td class="mono">${esc(o.date)}</td><td class="table-value">$${Number(o.price).toLocaleString()}</td><td>${esc(o.status)}</td></tr>`).join('')}
                </tbody>
            </table></div></div>` : '<p>No orders yet.</p>'}
            <h3>Invoices (${invoices.length})</h3>
            ${invoices.length ? `
            <div class="table-container"><div class="table-scroll"><table class="data-table">
                <thead><tr><th>Invoice</th><th>Issued</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>
                    ${invoices.map(i => `<tr><td class="mono">${i.id}</td><td class="mono">${esc(i.date)}</td><td class="table-value">$${Number(i.amount).toLocaleString()}</td><td>${esc(i.status)}</td></tr>`).join('')}
                </tbody>
            </table></div></div>` : '<p>No invoices yet.</p>'}
        `,
        actions: [
            { label: 'Email', onClick: () => openEmailModal(customer) },
            { label: 'Edit', primary: true, onClick: () => openCustomerForm(customer) },
            { label: 'Delete', danger: true, onClick: () => deleteCustomer(id) },
        ],
    });
}

/* ---------- Email / Call ---------- */
function openEmailModal(customer) {
    const fields = `
        ${FormUtils.field({ name: 'to', label: 'To', value: customer.email, required: true })}
        ${FormUtils.field({ name: 'subject', label: 'Subject', required: true, placeholder: 'Quick follow-up' })}
        ${FormUtils.field({ name: 'body', label: 'Message', type: 'textarea', rows: 5, value: `Hi ${customer.contact},\n\n` })}
    `;
    Modal.form({
        title: `Email ${customer.contact}`,
        fields,
        submitLabel: 'Send',
        onSubmit: (form) => {
            if (!FormUtils.validate(form)) return false;
            Storage.update('customers', customer.id, {
                lastContact: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            });
            Toast.success(`Email sent to ${customer.email}`);
        },
    });
}

function openCallModal(customer) {
    Modal.detail({
        title: `Call ${customer.contact}`,
        content: `
            <div class="detail-list">
                <div class="detail-row"><span class="dr-label">Phone</span><span class="dr-value mono">${esc(customer.phone)}</span></div>
                <div class="detail-row"><span class="dr-label">Company</span><span class="dr-value">${esc(customer.name)}</span></div>
            </div>
            <p style="margin-top:12px;">Opening the dialer is simulated in this demo.</p>
        `,
        actions: [{ label: 'Open dialer', primary: true, onClick: () => Toast.info(`Dialing ${customer.phone}…`) }],
    });
}

/* ---------- Delete ---------- */
function deleteCustomer(id) {
    const customer = Storage.load('customers').find(c => c.id === id);
    Modal.confirm({
        title: 'Delete customer',
        message: `Are you sure you want to delete ${customer?.name || 'this customer'}? Their orders and invoices will remain.`,
        confirmLabel: 'Delete',
        danger: true,
        onConfirm: () => {
            if (Storage.delete('customers', id)) {
                Toast.success(`Customer ${customer?.name} deleted`);
                window.erpApp.reload();
            } else {
                Toast.error('Failed to delete customer');
            }
        },
    });
}

export function init() {
    document.getElementById('customerCreateBtn')?.addEventListener('click', () => openCustomerForm());

    // Row actions
    document.getElementById('crmTable')?.addEventListener('click', (e) => {
        const view = e.target.closest('[data-view]');
        const menuBtn = e.target.closest('[data-menu]');
        const emailLink = e.target.closest('[data-email]');
        const row = e.target.closest('tr[data-customer-id]');

        if (view) { viewCustomer(view.dataset.view); return; }
        if (emailLink) {
            e.preventDefault();
            const c = Storage.load('customers').find(x => x.id === emailLink.dataset.email);
            if (c) openEmailModal(c);
            return;
        }
        if (menuBtn) {
            const id = menuBtn.dataset.menu;
            const customer = Storage.load('customers').find(c => c.id === id);
            if (!customer) return;
            Menu.open(menuBtn, [
                { label: 'Open customer', icon: ICONS.eye, onClick: () => viewCustomer(id) },
                { label: 'Edit customer', icon: ICONS.edit, onClick: () => openCustomerForm(customer) },
                '-',
                { label: 'Send email', icon: ICONS.mail, onClick: () => openEmailModal(customer) },
                { label: 'Call', icon: ICONS.phone, onClick: () => openCallModal(customer) },
                { label: 'View orders', icon: ICONS.box, onClick: () => window.erpApp.navigate('orders') },
                { label: 'View invoices', icon: ICONS.doc, onClick: () => window.erpApp.navigate('invoices') },
                '-',
                { label: 'Delete customer', icon: ICONS.trash, danger: true, onClick: () => deleteCustomer(id) },
            ]);
            return;
        }
        // Click anywhere else in the row opens the customer
        if (row && !e.target.matches('input[type="checkbox"]')) {
            viewCustomer(row.dataset.customerId);
        }
    });

    // Filter tabs: match stage column
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const filter = tab.dataset.filter;
            document.querySelectorAll('#crmTable tbody tr').forEach(row => {
                if (filter === 'all') { row.style.display = ''; return; }
                const stage = (row.querySelector('.status-badge')?.textContent || '').toLowerCase();
                const isLead = ['qualification', 'negotiation'].includes(stage);
                const show = filter === 'customer' ? stage === 'customer' : isLead;
                row.style.display = show ? '' : 'none';
            });
        });
    });

    // Search
    document.getElementById('crmSearch')?.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        document.querySelectorAll('#crmTable tbody tr').forEach(row => {
            if (row.querySelector('.empty-state')) return;
            row.style.display = row.textContent.toLowerCase().includes(query) ? '' : 'none';
        });
    });
}

const ICONS = {
    eye: '<svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    mail: '<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg>',
    phone: '<svg viewBox="0 0 24 24"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.13.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.27a2 2 0 0 1 2.1-.45c.9.34 1.84.57 2.8.7A2 2 0 0 1 22 16.9z"/></svg>',
    box: '<svg viewBox="0 0 24 24"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>',
    doc: '<svg viewBox="0 0 24 24"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><path d="M14 2v6h6"/></svg>',
};
