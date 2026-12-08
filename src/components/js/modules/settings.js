// Settings Module — tabbed settings: general, notifications, security, API keys, data
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import FormUtils from '../utils/forms.js';

let activeTab = 'general';

const TABS = [
    { key: 'general', label: 'General' },
    { key: 'notifications', label: 'Notifications' },
    { key: 'security', label: 'Security' },
    { key: 'api', label: 'API keys' },
    { key: 'data', label: 'Data' },
];

export function render() {
    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Settings</h1>
                <p class="page-description">Workspace configuration and preferences</p>
            </div>
        </div>

        <div class="filters-bar" style="margin-bottom:16px;">
            <div class="filter-tabs">
                ${TABS.map(t => `<button class="filter-tab ${t.key === activeTab ? 'active' : ''}" data-tab="${t.key}">${t.label}</button>`).join('')}
            </div>
        </div>

        <div id="settingsPanel">${renderTab(activeTab)}</div>
    `;
}

function renderTab(tab) {
    switch (tab) {
        case 'notifications': return notificationsTab();
        case 'security': return securityTab();
        case 'api': return apiTab();
        case 'data': return dataTab();
        default: return generalTab();
    }
}

/* ---------- Tabs ---------- */
function generalTab() {
    return `
        <div class="accordion">
            <div class="accordion-item open">
                <button class="accordion-trigger">Workspace
                    <svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>
                </button>
                <div class="accordion-panel">
                    <form id="generalForm">
                        <div class="form-row">
                            ${FormUtils.field({ name: 'workspace', label: 'Workspace name', value: 'Ektazept', required: true, half: true })}
                            ${FormUtils.field({ name: 'timezone', label: 'Timezone', type: 'select', value: 'America/Los_Angeles', options: ['America/Los_Angeles', 'America/Chicago', 'America/New_York', 'Europe/London', 'Europe/Berlin'], half: true })}
                        </div>
                        <div class="form-row">
                            ${FormUtils.field({ name: 'currency', label: 'Currency', type: 'select', value: 'USD', options: ['USD', 'EUR', 'GBP'], half: true })}
                            ${FormUtils.field({ name: 'weekStart', label: 'Week starts on', type: 'select', value: 'Monday', options: ['Monday', 'Sunday'], half: true })}
                        </div>
                        <button type="submit" class="btn btn-primary">Save workspace settings</button>
                    </form>
                </div>
            </div>
            <div class="accordion-item">
                <button class="accordion-trigger">Invoicing defaults
                    <svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>
                </button>
                <div class="accordion-panel">
                    <form id="invoiceDefaultsForm">
                        <div class="form-row">
                            ${FormUtils.field({ name: 'paymentTerms', label: 'Payment terms (days)', type: 'number', min: 1, value: 30, required: true, half: true })}
                            ${FormUtils.field({ name: 'defaultTax', label: 'Default tax rate (%)', type: 'number', min: 0, max: 100, step: 0.5, value: 0, half: true })}
                        </div>
                        ${FormUtils.field({ name: 'invoiceNotes', label: 'Default invoice note', value: 'Thank you for your business.' })}
                        <button type="submit" class="btn btn-primary">Save invoicing defaults</button>
                    </form>
                </div>
            </div>
            <div class="accordion-item">
                <button class="accordion-trigger">Email templates
                    <svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>
                </button>
                <div class="accordion-panel">
                    <form id="emailTemplateForm">
                        ${FormUtils.field({ name: 'invoiceSubject', label: 'Invoice email subject', value: 'Invoice {id} from Ektazept', required: true })}
                        ${FormUtils.field({ name: 'invoiceBody', label: 'Invoice email body', type: 'textarea', rows: 4, value: 'Hello,\n\nPlease find attached invoice {id} for {amount}, due {due}.\n\nThank you,\nEktazept' })}
                        <button type="submit" class="btn btn-primary">Save template</button>
                    </form>
                </div>
            </div>
        </div>
    `;
}

function notificationsTab() {
    const toggles = [
        ['Payment received', 'paymentNotify', true],
        ['New order placed', 'orderNotify', true],
        ['Invoice overdue', 'overdueNotify', true],
        ['Leave request submitted', 'leaveNotify', false],
        ['Ticket assigned to me', 'ticketNotify', true],
        ['Weekly summary email', 'summaryNotify', false],
        ['Low stock alerts', 'stockNotify', true],
    ];
    return `
        <div class="accordion">
            <div class="accordion-item open">
                <button class="accordion-trigger">Email notifications
                    <svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>
                </button>
                <div class="accordion-panel">
                    <div style="display:flex;flex-direction:column;gap:14px;">
                        ${toggles.map(([label, key, on]) => `
                            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
                                <span style="font-size:14px;">${label}</span>
                                <label class="switch">
                                    <input type="checkbox" data-notify="${key}" ${on ? 'checked' : ''}>
                                    <span class="switch-track"></span>
                                </label>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        </div>
    `;
}

function securityTab() {
    return `
        <div class="accordion">
            <div class="accordion-item open">
                <button class="accordion-trigger">Password
                    <svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>
                </button>
                <div class="accordion-panel">
                    <form id="passwordForm">
                        ${FormUtils.field({ name: 'current', label: 'Current password', type: 'password', required: true })}
                        <div class="form-row">
                            ${FormUtils.field({ name: 'next', label: 'New password', type: 'password', required: true, half: true })}
                            ${FormUtils.field({ name: 'confirm', label: 'Confirm new password', type: 'password', required: true, half: true })}
                        </div>
                        <button type="submit" class="btn btn-primary">Update password</button>
                    </form>
                </div>
            </div>
            <div class="accordion-item">
                <button class="accordion-trigger">Two-factor authentication
                    <svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>
                </button>
                <div class="accordion-panel">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
                        <div>
                            <div style="font-size:14px;font-weight:500;">Authenticator app</div>
                            <div style="font-size:12.5px;color:var(--ink-3);">Require a one-time code at sign-in</div>
                        </div>
                        <label class="switch">
                            <input type="checkbox" id="twoFactor" checked>
                            <span class="switch-track"></span>
                        </label>
                    </div>
                </div>
            </div>
            <div class="accordion-item">
                <button class="accordion-trigger">Active sessions
                    <svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>
                </button>
                <div class="accordion-panel">
                    <div class="detail-list">
                        <div class="detail-row"><span class="dr-label">Chrome · Portland, OR</span><span class="dr-value">Current session</span></div>
                        <div class="detail-row"><span class="dr-label">Safari · iPhone</span><span class="dr-value">2 hours ago</span></div>
                    </div>
                    <button class="btn btn-secondary" id="revokeSessionsBtn" style="margin-top:12px;">Sign out other sessions</button>
                </div>
            </div>
        </div>
    `;
}

function apiTab() {
    const keys = Storage.load('apiKeys');
    return `
        <div class="accordion">
            <div class="accordion-item open">
                <button class="accordion-trigger">API keys
                    <svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>
                </button>
                <div class="accordion-panel">
                    <div class="table-container" style="margin-bottom:16px;">
                        <div class="table-scroll">
                            <table class="data-table">
                                <thead><tr><th>Label</th><th>Key</th><th>Created</th><th>Last used</th><th></th></tr></thead>
                                <tbody>
                                    ${keys.map(k => `
                                        <tr>
                                            <td class="table-primary">${esc(k.label)}</td>
                                            <td class="mono">${k.key}</td>
                                            <td class="table-secondary mono">${k.created}</td>
                                            <td class="table-secondary mono">${k.lastUsed}</td>
                                            <td>
                                                <div class="table-actions">
                                                    <button class="btn btn-secondary btn-sm" data-revoke-key="${k.id}">Revoke</button>
                                                </div>
                                            </td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    <button class="btn btn-primary" id="generateKeyBtn">Generate new key</button>
                </div>
            </div>
        </div>
    `;
}

function dataTab() {
    const collections = ['orders', 'customers', 'employees', 'invoices', 'projects', 'events', 'tasks', 'leads', 'deals', 'campaigns', 'boardTasks', 'products', 'purchaseOrders', 'subscriptions', 'tickets', 'articles', 'attendance', 'payments'];
    const counts = collections.map(c => ({ c, n: Storage.load(c).length }));
    return `
        <div class="accordion">
            <div class="accordion-item open">
                <button class="accordion-trigger">Stored data
                    <svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>
                </button>
                <div class="accordion-panel">
                    <p style="font-size:13.5px;color:var(--ink-2);margin-bottom:12px;">All demo data lives in your browser's localStorage. ${counts.reduce((s, x) => s + x.n, 0)} records across ${collections.length} collections.</p>
                    <div class="detail-list">
                        ${counts.map(({ c, n }) => `<div class="detail-row"><span class="dr-label">${c}</span><span class="dr-value mono">${n} records</span></div>`).join('')}
                    </div>
                </div>
            </div>
            <div class="accordion-item">
                <button class="accordion-trigger">Backup &amp; restore
                    <svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>
                </button>
                <div class="accordion-panel">
                    <div style="display:flex;gap:8px;flex-wrap:wrap;">
                        <button class="btn btn-secondary" id="backupBtn">Download backup (JSON)</button>
                        <button class="btn btn-danger" id="resetBtn">Reset demo data</button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

export function init() {
    // Tab switching
    document.querySelectorAll('[data-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
            activeTab = btn.dataset.tab;
            window.erpApp.reload();
        });
    });

    // Accordions
    document.querySelectorAll('.accordion-trigger').forEach(trigger => {
        trigger.addEventListener('click', () => {
            trigger.closest('.accordion-item').classList.toggle('open');
        });
    });

    // General form
    document.getElementById('generalForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        Toast.success('Workspace settings saved');
    });
    document.getElementById('invoiceDefaultsForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        Toast.success('Invoicing defaults saved');
    });
    document.getElementById('emailTemplateForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        Toast.success('Email template saved');
    });

    // Notification toggles
    document.querySelectorAll('[data-notify]').forEach(toggle => {
        toggle.addEventListener('change', () => {
            Toast.info(`${toggle.closest('div').querySelector('span').textContent} ${toggle.checked ? 'enabled' : 'disabled'}`);
        });
    });

    // Password form
    document.getElementById('passwordForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const form = e.target;
        if (!FormUtils.validate(form)) return;
        const d = FormUtils.getData(form);
        if (d.next !== d.confirm) {
            Toast.error('New passwords do not match');
            form.querySelector('[name="confirm"]').classList.add('invalid');
            return;
        }
        if (d.next.length < 8) {
            Toast.error('Password must be at least 8 characters');
            return;
        }
        form.reset();
        Toast.success('Password updated');
    });

    document.getElementById('twoFactor')?.addEventListener('change', (e) => {
        Toast.success(`Two-factor authentication ${e.target.checked ? 'enabled' : 'disabled'}`);
    });

    document.getElementById('revokeSessionsBtn')?.addEventListener('click', () => {
        Toast.success('All other sessions signed out');
    });

    // API keys
    document.getElementById('generateKeyBtn')?.addEventListener('click', () => {
        const random = Math.random().toString(36).slice(2, 6) + Math.random().toString(36).slice(2, 6);
        Storage.create('apiKeys', {
            id: Storage.nextId('apiKeys', 'KEY'),
            label: 'New key',
            key: `ek_live_${random}…${Math.random().toString(36).slice(2, 6)}`,
            created: new Date().toISOString().slice(0, 10),
            lastUsed: '—',
        });
        Toast.success('API key generated');
        window.erpApp.reload();
    });
    document.querySelectorAll('[data-revoke-key]').forEach(btn => {
        btn.addEventListener('click', () => {
            Modal.confirm({
                title: 'Revoke API key',
                message: 'Applications using this key will stop working immediately.',
                confirmLabel: 'Revoke',
                danger: true,
                onConfirm: () => {
                    Storage.delete('apiKeys', btn.dataset.revokeKey);
                    Toast.success('API key revoked');
                    window.erpApp.reload();
                },
            });
        });
    });

    // Data: backup + reset
    document.getElementById('backupBtn')?.addEventListener('click', () => {
        const backup = {};
        Object.keys(localStorage).filter(k => k.startsWith('ektazept:')).forEach(k => {
            backup[k] = JSON.parse(localStorage.getItem(k));
        });
        const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'ektazept-backup.json';
        a.click();
        Toast.success('Backup downloaded');
    });

    document.getElementById('resetBtn')?.addEventListener('click', () => {
        Modal.confirm({
            title: 'Reset demo data',
            message: 'Delete all local changes and restore the original demo data? This cannot be undone.',
            confirmLabel: 'Reset everything',
            danger: true,
            onConfirm: () => {
                Storage.reset();
                Toast.success('Demo data reset — reloading');
                setTimeout(() => window.erpApp.loadModule('settings'), 600);
            },
        });
    });
}
