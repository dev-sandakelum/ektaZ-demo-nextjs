// Attendance Module — daily roster, clock in/out, history
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import FormUtils from '../utils/forms.js';

export function render() {
    const records = Storage.load('attendance');
    const employees = Storage.load('employees');
    const today = new Date().toISOString().slice(0, 10);
    const present = records.filter(r => ['Present', 'Late'].includes(r.status)).length;
    const late = records.filter(r => r.status === 'Late').length;

    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Attendance</h1>
                <p class="page-description">Daily roster, clock in/out, and punctuality</p>
            </div>
            <button class="btn btn-primary" id="clockBtn">
                <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>
                Clock in / out
            </button>
        </div>

        <!-- KPIs -->
        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-label">Present today</div>
                <div class="kpi-value">${present}</div>
                <div class="kpi-change">of ${employees.length} employees</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Late arrivals</div>
                <div class="kpi-value">${late}</div>
                <div class="kpi-change">after 09:00</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">On leave</div>
                <div class="kpi-value">${records.filter(r => r.status === 'On leave').length}</div>
                <div class="kpi-change">approved leave</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Attendance rate</div>
                <div class="kpi-value">${employees.length ? ((present / employees.length) * 100).toFixed(1) : 0}%</div>
                <div class="kpi-change">today</div>
            </div>
        </div>

        <!-- Roster -->
        <div class="filters-bar">
            <div class="filter-tabs">
                <button class="filter-tab active" data-filter="all">All</button>
                <button class="filter-tab" data-filter="present">Present</button>
                <button class="filter-tab" data-filter="late">Late</button>
                <button class="filter-tab" data-filter="on leave">On leave</button>
            </div>
            <div class="filter-actions">
                <div class="search-box">
                    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
                    <input type="text" placeholder="Search" class="search-box-input" id="attSearch">
                </div>
            </div>
        </div>

        <div class="table-container">
            <div class="table-scroll">
                <table class="data-table">
                    <thead>
                        <tr><th>Employee</th><th>Date</th><th>Clock in</th><th>Clock out</th><th>Status</th><th>Hours</th><th></th></tr>
                    </thead>
                    <tbody>
                        ${records.map(r => `
                            <tr data-att-id="${r.id}" data-status="${r.status.toLowerCase()}">
                                <td>
                                    <div class="table-cell-with-avatar">
                                        <div class="table-avatar">${esc(r.employee.charAt(0))}</div>
                                        <span class="table-primary">${esc(r.employee)}</span>
                                    </div>
                                </td>
                                <td class="table-secondary mono">${r.date}</td>
                                <td class="mono">${r.clockIn}</td>
                                <td class="mono">${r.clockOut}</td>
                                <td><span class="status-badge ${statusBadge(r.status)}">${r.status}</span></td>
                                <td class="mono">${hoursBetween(r.clockIn, r.clockOut)}</td>
                                <td>
                                    <div class="table-actions">
                                        <button class="icon-btn" data-edit="${r.id}" title="Edit record"><svg viewBox="0 0 24 24"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg></button>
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

function statusBadge(status) {
    return { 'Present': 'status-success', 'Late': 'status-warning', 'On leave': 'status-info', 'Early out': 'status-neutral' }[status] || 'status-neutral';
}

function hoursBetween(inTime, outTime) {
    if (inTime === '—' || outTime === '—') return '—';
    const [ih, im] = inTime.split(':').map(Number);
    const [oh, om] = outTime.split(':').map(Number);
    const mins = oh * 60 + om - (ih * 60 + im);
    return `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m`;
}

export function init() {
    // Clock in/out: applies to the logged-in admin, simulated as the first employee
    document.getElementById('clockBtn')?.addEventListener('click', () => {
        const employees = Storage.load('employees');
        if (!employees.length) { Toast.error('No employees to clock in'); return; }
        const who = employees[0];
        const fields = FormUtils.field({ name: 'employee', label: 'Employee', type: 'select', required: true, options: employees.map(e => e.name), value: who.name });
        Modal.form({
            title: 'Clock in / out',
            fields,
            submitLabel: 'Record',
            onSubmit: (form) => {
                if (!FormUtils.validate(form)) return false;
                const { employee } = FormUtils.getData(form);
                const now = new Date();
                const time = now.toTimeString().slice(0, 5);
                const today = now.toISOString().slice(0, 10);
                const existing = Storage.load('attendance').find(a => a.employee === employee && a.date === today);

                if (existing && existing.clockIn === '—') {
                    Storage.update('attendance', existing.id, { clockIn: time, status: now.getHours() >= 9 ? 'Late' : 'Present' });
                    Toast.success(`${employee} clocked in at ${time}`);
                } else if (existing) {
                    Storage.update('attendance', existing.id, { clockOut: time });
                    Toast.success(`${employee} clocked out at ${time}`);
                } else {
                    Storage.create('attendance', {
                        id: Storage.nextId('attendance', 'ATT'),
                        employee, date: today, clockIn: time, clockOut: '—',
                        status: now.getHours() >= 9 ? 'Late' : 'Present',
                    });
                    Toast.success(`${employee} clocked in at ${time}`);
                }
                window.erpApp.reload();
            },
        });
    });

    // Edit a record
    document.querySelectorAll('[data-edit]').forEach(btn => {
        btn.addEventListener('click', () => {
            const record = Storage.load('attendance').find(r => r.id === btn.dataset.edit);
            if (!record) return;
            Modal.form({
                title: `Edit — ${record.employee}`,
                fields: `
                    ${FormUtils.field({ name: 'clockIn', label: 'Clock in', type: 'time', value: record.clockIn === '—' ? '' : record.clockIn })}
                    ${FormUtils.field({ name: 'clockOut', label: 'Clock out', type: 'time', value: record.clockOut === '—' ? '' : record.clockOut })}
                    ${FormUtils.field({ name: 'status', label: 'Status', type: 'select', value: record.status, options: ['Present', 'Late', 'On leave', 'Early out'] })}
                `,
                submitLabel: 'Save',
                onSubmit: (form) => {
                    if (!FormUtils.validate(form)) return false;
                    const d = FormUtils.getData(form);
                    Storage.update('attendance', record.id, {
                        clockIn: d.clockIn || '—', clockOut: d.clockOut || '—', status: d.status,
                    });
                    Toast.success('Attendance updated');
                    window.erpApp.reload();
                },
            });
        });
    });

    // Filters + search
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const f = tab.dataset.filter;
            document.querySelectorAll('tbody tr[data-att-id]').forEach(row => {
                row.style.display = (f === 'all' || row.dataset.status === f) ? '' : 'none';
            });
        });
    });
    document.getElementById('attSearch')?.addEventListener('input', (e) => {
        const q = e.target.value.toLowerCase();
        document.querySelectorAll('tbody tr[data-att-id]').forEach(row => {
            row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
        });
    });
}
