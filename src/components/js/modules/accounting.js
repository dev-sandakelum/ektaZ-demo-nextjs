// Accounting Module — chart of accounts, journal entries, trial balance
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import FormUtils from '../utils/forms.js';
import TableUtils from '../utils/table.js';

const TYPE_BADGE = {
    'Asset': 'status-info', 'Liability': 'status-warning', 'Equity': 'status-neutral',
    'Revenue': 'status-success', 'Expense': 'status-error',
};

export function render() {
    const accounts = Storage.load('accounts');
    const journal = Storage.load('journal');
    const assets = accounts.filter(a => a.type === 'Asset').reduce((s, a) => s + a.balance, 0);
    const liabilities = accounts.filter(a => a.type === 'Liability').reduce((s, a) => s + a.balance, 0);
    const equity = accounts.filter(a => a.type === 'Equity').reduce((s, a) => s + a.balance, 0);
    const revenue = -accounts.filter(a => a.type === 'Revenue').reduce((s, a) => s + a.balance, 0);
    const expenses = accounts.filter(a => a.type === 'Expense').reduce((s, a) => s + a.balance, 0);
    const debits = journal.reduce((s, j) => s + j.debit, 0);
    const credits = journal.reduce((s, j) => s + j.credit, 0);

    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Accounting</h1>
                <p class="page-description">Chart of accounts, journal, and trial balance</p>
            </div>
            <div style="display:flex;gap:8px;">
                <button class="btn btn-secondary" id="trialBalanceBtn">Trial balance</button>
                <button class="btn btn-primary" id="journalEntryBtn">
                    <svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                    Journal entry
                </button>
            </div>
        </div>

        <!-- KPIs -->
        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-label">Total assets</div>
                <div class="kpi-value">$${assets.toLocaleString()}</div>
                <div class="kpi-change">assets − liabilities = $${(assets + liabilities).toLocaleString()} equity</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Revenue (2026)</div>
                <div class="kpi-value">$${revenue.toLocaleString()}</div>
                <div class="kpi-change">net of expenses: $${(revenue - expenses).toLocaleString()}</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Expenses (2026)</div>
                <div class="kpi-value">$${expenses.toLocaleString()}</div>
                <div class="kpi-change">${((expenses / (revenue || 1)) * 100).toFixed(0)}% of revenue</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Journal balance</div>
                <div class="kpi-value">${Math.abs(debits - credits) < 0.01 ? 'Balanced' : 'Off'}</div>
                <div class="kpi-change">$${debits.toLocaleString()} Dr = $${credits.toLocaleString()} Cr</div>
            </div>
        </div>

        <div class="dashboard-grid" style="grid-template-columns: 1fr 1.4fr;">
            <!-- Chart of accounts -->
            <div class="dashboard-card">
                <div class="card-header">
                    <h3 class="card-title">Chart of accounts</h3>
                    <button class="btn btn-secondary btn-sm" id="accountAddBtn">Add account</button>
                </div>
                <div class="card-content flush">
                    <div class="table-scroll">
                        <table class="data-table">
                            <thead><tr><th>Account</th><th>Type</th><th style="text-align:right">Balance</th></tr></thead>
                            <tbody>
                                ${accounts.map(a => `
                                    <tr>
                                        <td>
                                            <span class="mono table-primary">${a.id}</span>
                                            <div class="table-secondary">${esc(a.name)}</div>
                                        </td>
                                        <td><span class="status-badge ${TYPE_BADGE[a.type]}">${a.type}</span></td>
                                        <td class="table-value" style="text-align:right;">$${Number(a.balance).toLocaleString()}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <!-- Journal -->
            <div class="dashboard-card">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">Journal entries</h3>
                        <p class="card-subtitle">double-entry bookkeeping</p>
                    </div>
                    <button class="btn btn-secondary btn-sm" id="journalExportBtn">Export</button>
                </div>
                <div class="card-content flush">
                    <div class="table-scroll">
                        <table class="data-table">
                            <thead><tr><th>Date</th><th>Description</th><th>Account</th><th style="text-align:right">Debit</th><th style="text-align:right">Credit</th></tr></thead>
                            <tbody>
                                ${journal.map(j => `
                                    <tr>
                                        <td class="table-secondary mono">${j.date}</td>
                                        <td>${esc(j.description)}</td>
                                        <td class="table-secondary">${esc(j.account)}</td>
                                        <td class="mono" style="text-align:right;">${j.debit ? '$' + j.debit.toLocaleString() : ''}</td>
                                        <td class="mono" style="text-align:right;">${j.credit ? '$' + j.credit.toLocaleString() : ''}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    `;
}

export function init() {
    // Journal entry (balanced double entry)
    document.getElementById('journalEntryBtn')?.addEventListener('click', () => {
        const accounts = Storage.load('accounts').map(a => a.name);
        Modal.form({
            title: 'New journal entry',
            fields: `
                ${FormUtils.field({ name: 'description', label: 'Description', required: true })}
                ${FormUtils.field({ name: 'date', label: 'Date', type: 'date', required: true, value: new Date().toISOString().slice(0, 10) })}
                <div class="form-row">
                    ${FormUtils.field({ name: 'debitAccount', label: 'Debit account', type: 'select', required: true, options: accounts, half: true })}
                    ${FormUtils.field({ name: 'creditAccount', label: 'Credit account', type: 'select', required: true, options: accounts, half: true })}
                </div>
                ${FormUtils.field({ name: 'amount', label: 'Amount (USD)', type: 'number', min: 0.01, step: 0.01, required: true })}
            `,
            submitLabel: 'Post entry',
            onSubmit: (form) => {
                if (!FormUtils.validate(form)) return false;
                const d = FormUtils.getData(form);
                if (d.debitAccount === d.creditAccount) {
                    Toast.error('Debit and credit accounts must differ');
                    return false;
                }
                const amount = Number(d.amount);
                Storage.create('journal', { id: Storage.nextId('journal', 'JE'), date: d.date, description: d.description, account: d.debitAccount, debit: amount, credit: 0 });
                Storage.create('journal', { id: Storage.nextId('journal', 'JE'), date: d.date, description: d.description, account: d.creditAccount, debit: 0, credit: amount });
                // Update account balances
                const accounts = Storage.load('accounts');
                const dr = accounts.find(a => a.name === d.debitAccount);
                const cr = accounts.find(a => a.name === d.creditAccount);
                if (dr) Storage.update('accounts', dr.id, { balance: dr.balance + amount });
                if (cr) Storage.update('accounts', cr.id, { balance: cr.balance - amount });
                Toast.success(`Journal entry posted — $${amount.toLocaleString()}`);
                window.erpApp.reload();
            },
        });
    });

    // Add account
    document.getElementById('accountAddBtn')?.addEventListener('click', () => {
        Modal.form({
            title: 'Add account',
            fields: `
                ${FormUtils.field({ name: 'name', label: 'Account name', required: true })}
                ${FormUtils.field({ name: 'type', label: 'Type', type: 'select', required: true, options: ['Asset', 'Liability', 'Equity', 'Revenue', 'Expense'] })}
                ${FormUtils.field({ name: 'balance', label: 'Opening balance (USD)', type: 'number', value: 0, required: true })}
            `,
            submitLabel: 'Add account',
            onSubmit: (form) => {
                if (!FormUtils.validate(form)) return false;
                const d = FormUtils.getData(form);
                Storage.create('accounts', { ...d, balance: Number(d.balance), id: Storage.nextId('accounts', 'ACC') });
                Toast.success(`Account ${d.name} added`);
                window.erpApp.reload();
            },
        });
    });

    // Trial balance report
    document.getElementById('trialBalanceBtn')?.addEventListener('click', () => {
        const journal = Storage.load('journal');
        const byAccount = {};
        journal.forEach(j => {
            byAccount[j.account] = byAccount[j.account] || { debit: 0, credit: 0 };
            byAccount[j.account].debit += j.debit;
            byAccount[j.account].credit += j.credit;
        });
        const rows = Object.entries(byAccount).map(([account, v]) => ({ account, debit: v.debit, credit: v.credit }));
        const totalDr = rows.reduce((s, r) => s + r.debit, 0);
        const totalCr = rows.reduce((s, r) => s + r.credit, 0);
        Modal.detail({
            title: 'Trial balance',
            wide: true,
            content: `
                <div class="table-container"><div class="table-scroll"><table class="data-table">
                    <thead><tr><th>Account</th><th style="text-align:right">Debits</th><th style="text-align:right">Credits</th></tr></thead>
                    <tbody>
                        ${rows.map(r => `<tr><td>${esc(r.account)}</td><td class="mono" style="text-align:right;">$${r.debit.toLocaleString()}</td><td class="mono" style="text-align:right;">$${r.credit.toLocaleString()}</td></tr>`).join('')}
                        <tr><td><strong>Totals</strong></td><td class="table-value" style="text-align:right;">$${totalDr.toLocaleString()}</td><td class="table-value" style="text-align:right;">$${totalCr.toLocaleString()}</td></tr>
                    </tbody>
                </table></div></div>
                <p style="margin-top:12px;color:${Math.abs(totalDr - totalCr) < 0.01 ? 'var(--positive)' : 'var(--negative)'};font-weight:600;">
                    ${Math.abs(totalDr - totalCr) < 0.01 ? '✓ Books balance' : '⚠ Out of balance by $' + (totalDr - totalCr).toLocaleString()}
                </p>
            `,
            actions: [{ label: 'Download CSV', primary: true, onClick: () => {
                TableUtils.exportCSV(rows, 'ektazept-trial-balance.csv');
                Toast.success('Trial balance exported');
            } }],
        });
    });

    document.getElementById('journalExportBtn')?.addEventListener('click', () => {
        TableUtils.exportCSV(Storage.load('journal'), 'ektazept-journal.csv');
        Toast.success('Journal exported');
    });
}
