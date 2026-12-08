// Payroll Module — payroll runs, salary list, payslip viewer, CSV bank file
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import TableUtils from '../utils/table.js';

const TAX_RATE = 0.3; // flat simulation rate

export function render() {
    const runs = Storage.load('payrollRuns');
    const employees = Storage.load('employees');
    const monthlyGross = employees.reduce((s, e) => s + (e.salary || 0), 0) / 12;

    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Payroll</h1>
                <p class="page-description">Payroll runs, payslips, and bank file exports</p>
            </div>
            <div style="display:flex;gap:8px;">
                <button class="btn btn-secondary" id="bankFileBtn">Bank file (CSV)</button>
                <button class="btn btn-primary" id="payrollRunBtn">
                    <svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                    Run payroll
                </button>
            </div>
        </div>

        <!-- KPIs -->
        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-label">Monthly gross</div>
                <div class="kpi-value">$${Math.round(monthlyGross).toLocaleString()}</div>
                <div class="kpi-change">${employees.length} employees</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Estimated tax</div>
                <div class="kpi-value">$${Math.round(monthlyGross * TAX_RATE).toLocaleString()}</div>
                <div class="kpi-change">flat ${(TAX_RATE * 100).toFixed(0)}% simulation</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Estimated net</div>
                <div class="kpi-value">$${Math.round(monthlyGross * (1 - TAX_RATE)).toLocaleString()}</div>
                <div class="kpi-change">paid to employees</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Payroll runs</div>
                <div class="kpi-value">${runs.length}</div>
                <div class="kpi-change">latest: ${runs[0]?.period || '—'}</div>
            </div>
        </div>

        <!-- Salary list -->
        <div class="dashboard-grid" style="grid-template-columns: 1.6fr 1fr;">
            <div class="dashboard-card">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">Salary list</h3>
                        <p class="card-subtitle">annual salaries, click a row for the payslip</p>
                    </div>
                </div>
                <div class="card-content flush">
                    <div class="table-scroll">
                        <table class="data-table">
                            <thead><tr><th>Employee</th><th>Role</th><th>Annual</th><th>Monthly net</th></tr></thead>
                            <tbody>
                                ${employees.map(emp => `
                                    <tr data-payslip="${emp.id}" style="cursor:pointer">
                                        <td>
                                            <div class="table-cell-with-avatar">
                                                <div class="table-avatar">${esc(emp.name.split(' ').map(p => p[0]).slice(0, 2).join(''))}</div>
                                                <span class="table-primary">${esc(emp.name)}</span>
                                            </div>
                                        </td>
                                        <td class="table-secondary">${esc(emp.role)}</td>
                                        <td class="table-value">$${Number(emp.salary || 0).toLocaleString()}</td>
                                        <td class="table-value">$${Math.round((emp.salary || 0) / 12 * (1 - TAX_RATE)).toLocaleString()}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <!-- Run history -->
            <div class="dashboard-card">
                <div class="card-header"><h3 class="card-title">Run history</h3></div>
                <div class="card-content">
                    <div class="detail-list">
                        ${runs.map(r => `
                            <div class="detail-row">
                                <span class="dr-label">${esc(r.period)} · ${r.employees} employees</span>
                                <span class="dr-value mono">$${Number(r.net).toLocaleString()} net</span>
                            </div>
                        `).join('') || '<p>No payroll runs yet.</p>'}
                    </div>
                </div>
            </div>
        </div>
    `;
}

function showPayslip(empId) {
    const emp = Storage.load('employees').find(e => e.id === empId);
    if (!emp) return;
    const monthlyGross = (emp.salary || 0) / 12;
    const tax = monthlyGross * TAX_RATE;
    const net = monthlyGross - tax;
    const period = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    Modal.detail({
        title: `Payslip — ${emp.name}`,
        content: `
            <div class="detail-grid">
                <div class="detail-item"><div class="di-label">Period</div><div class="di-value">${period}</div></div>
                <div class="detail-item"><div class="di-label">Employee</div><div class="di-value mono">${emp.id}</div></div>
                <div class="detail-item"><div class="di-label">Role</div><div class="di-value">${esc(emp.role)}</div></div>
                <div class="detail-item"><div class="di-label">Department</div><div class="di-value">${esc(emp.department)}</div></div>
            </div>
            <h3>Breakdown</h3>
            <div class="detail-list">
                <div class="detail-row"><span class="dr-label">Gross (monthly)</span><span class="dr-value mono">$${monthlyGross.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></div>
                <div class="detail-row"><span class="dr-label">Income tax (${(TAX_RATE * 100).toFixed(0)}%)</span><span class="dr-value mono">-$${tax.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></div>
                <div class="detail-row"><span class="dr-label"><strong>Net pay</strong></span><span class="dr-value mono">$${net.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></div>
            </div>
            <p class="form-hint" style="margin-top:12px;">Figures are a flat-rate simulation for the demo.</p>
        `,
        actions: [{ label: 'Download payslip (CSV)', primary: true, onClick: () => {
            TableUtils.exportCSV([{
                employee: emp.name, id: emp.id, period,
                gross: monthlyGross.toFixed(2), tax: tax.toFixed(2), net: net.toFixed(2),
            }], `payslip-${emp.id}-${period.replace(' ', '-')}.csv`);
            Toast.success('Payslip downloaded');
        } }],
    });
}

export function init() {
    // Payslip rows
    document.querySelectorAll('[data-payslip]').forEach(row => {
        row.addEventListener('click', () => showPayslip(row.dataset.payslip));
    });

    // Run payroll
    document.getElementById('payrollRunBtn')?.addEventListener('click', () => {
        const employees = Storage.load('employees');
        Modal.confirm({
            title: 'Run payroll',
            message: `Create a payroll run for ${employees.length} employees? Gross $${Math.round(employees.reduce((s, e) => s + (e.salary || 0), 0) / 12).toLocaleString()} / month.`,
            confirmLabel: 'Run payroll',
            onConfirm: () => {
                const gross = employees.reduce((s, e) => s + (e.salary || 0), 0) / 12;
                const tax = gross * TAX_RATE;
                Storage.create('payrollRuns', {
                    id: `PR-${new Date().toISOString().slice(0, 7)}`,
                    period: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
                    employees: employees.length,
                    gross: Math.round(gross),
                    tax: Math.round(tax),
                    net: Math.round(gross - tax),
                    status: 'Paid',
                    date: new Date().toISOString().slice(0, 10),
                });
                Toast.success('Payroll run completed');
                window.erpApp.reload();
            },
        });
    });

    // Bank file
    document.getElementById('bankFileBtn')?.addEventListener('click', () => {
        const employees = Storage.load('employees');
        const rows = employees.map(e => ({
            employee: e.name, id: e.id,
            net_monthly: ((e.salary || 0) / 12 * (1 - TAX_RATE)).toFixed(2),
            currency: 'USD',
        }));
        if (TableUtils.exportCSV(rows, 'ektazept-bank-file.csv')) {
            Toast.success('Bank file exported');
        }
    });
}
