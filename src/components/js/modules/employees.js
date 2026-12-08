// Employees Module — CRUD, profile modal, message, department filter
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import Menu from '../components/menu.js';
import FormUtils from '../utils/forms.js';

const MAIL = '<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg>';
const PHONE = '<svg viewBox="0 0 24 24"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.13.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.27a2 2 0 0 1 2.1-.45c.9.34 1.84.57 2.8.7A2 2 0 0 1 22 16.9z"/></svg>';
const ID_BADGE = '<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><circle cx="8.5" cy="11" r="2.5"/><path d="M13 15h5"/><path d="M13 10h5"/></svg>';

const DEPARTMENTS = ['Engineering', 'Product', 'Sales', 'Marketing', 'Human Resources', 'Finance'];

function initials(name) {
    return name.split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase();
}

function fmtDate(iso) {
    if (!iso) return '—';
    return new Date(iso + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function tenure(iso) {
    if (!iso) return '';
    const years = (Date.now() - new Date(iso).getTime()) / (365.25 * 24 * 3600 * 1000);
    if (years < 1) return `${Math.max(1, Math.round(years * 12))} mo`;
    return `${years.toFixed(1)} yr`;
}

export function render() {
    const employees = Storage.load('employees');
    const present = employees.filter(e => e.status === 'Active').length;
    const onLeave = employees.filter(e => e.status === 'On leave').length;

    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Employees</h1>
                <p class="page-description">Profiles, onboarding, and HR records</p>
            </div>
            <button class="btn btn-primary" id="employeeCreateBtn">
                <svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                Add employee
            </button>
        </div>

        <!-- HR stats -->
        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-label">Total employees</div>
                <div class="kpi-value">${employees.length}</div>
                <div class="kpi-change">+12 this quarter</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Active</div>
                <div class="kpi-value">${present}</div>
                <div class="kpi-change">${((present / employees.length) * 100).toFixed(1)}% of headcount</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">On leave</div>
                <div class="kpi-value">${onLeave}</div>
                <div class="kpi-change">see Leave module</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Open positions</div>
                <div class="kpi-value">12</div>
                <div class="kpi-change">across 5 departments</div>
            </div>
        </div>

        <!-- Filters -->
        <div class="filters-bar">
            <div class="filter-tabs">
                <button class="filter-tab active" data-filter="all">All employees</button>
                <button class="filter-tab" data-filter="active">Active</button>
                <button class="filter-tab" data-filter="on leave">On leave</button>
            </div>
            <div class="filter-actions">
                <div class="search-box">
                    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
                    <input type="text" placeholder="Search employees" class="search-box-input" id="employeeSearch">
                </div>
                <select class="select-input" id="departmentFilter" aria-label="Department filter">
                    <option value="all">All departments</option>
                    ${DEPARTMENTS.map(d => `<option value="${d}">${d}</option>`).join('')}
                </select>
            </div>
        </div>

        <!-- Employee Cards -->
        <div class="employee-grid" id="employeeGrid">
            ${renderEmployees(employees)}
        </div>
    `;
}

function renderEmployees(employees) {
    if (!employees.length) {
        return `<div class="empty-state" style="grid-column: 1 / -1;">
            <div class="es-title">No employees match</div>
            <div class="es-text">Try clearing the search or filters, or add a new employee.</div>
        </div>`;
    }
    return employees.map(emp => `
        <div class="employee-card" data-status="${emp.status.toLowerCase()}" data-department="${esc(emp.department)}" data-employee-id="${emp.id}">
            <div class="employee-card-header">
                <div class="employee-avatar-large">${initials(emp.name)}</div>
                <span class="status-badge ${emp.status === 'Active' ? 'status-success' : 'status-warning'}">${emp.status}</span>
            </div>
            <div class="employee-info">
                <h3 class="employee-name">${esc(emp.name)}</h3>
                <p class="employee-role">${esc(emp.role)}</p>
                <p class="employee-department">${esc(emp.department)} · joined ${fmtDate(emp.joinDate)}</p>
            </div>
            <div class="employee-details">
                <div class="employee-detail-row">${MAIL}<span class="mono">${esc(emp.email)}</span></div>
                <div class="employee-detail-row">${PHONE}<span class="mono">${esc(emp.phone)}</span></div>
                <div class="employee-detail-row">${ID_BADGE}<span class="mono">${emp.id}</span></div>
            </div>
            <div class="employee-card-actions">
                <button class="btn btn-secondary btn-sm" data-view="${emp.id}">View profile</button>
                <button class="btn btn-secondary btn-sm" data-message="${emp.id}">Message</button>
                <button class="icon-btn" data-menu="${emp.id}" title="More options">
                    <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>
                </button>
            </div>
        </div>
    `).join('');
}

/* ---------- Create / Edit form ---------- */
function openEmployeeForm(employee = null) {
    const nextId = employee?.id || Storage.nextId('employees', 'EMP');
    const fields = `
        ${FormUtils.field({ name: 'name', label: 'Full name', required: true, value: employee?.name || '' })}
        ${FormUtils.field({ name: 'role', label: 'Role', required: true, value: employee?.role || '', placeholder: 'Senior Developer' })}
        <div class="form-row">
            ${FormUtils.field({ name: 'department', label: 'Department', type: 'select', required: true, value: employee?.department || '', options: DEPARTMENTS, half: true })}
            ${FormUtils.field({ name: 'joinDate', label: 'Join date', type: 'date', required: true, value: employee?.joinDate || '', half: true })}
        </div>
        ${FormUtils.field({ name: 'email', label: 'Email', type: 'email', required: true, value: employee?.email || '' })}
        ${FormUtils.field({ name: 'phone', label: 'Phone', type: 'tel', required: true, value: employee?.phone || '' })}
        <div class="form-row">
            ${FormUtils.field({ name: 'status', label: 'Status', type: 'select', value: employee?.status || 'Active', options: ['Active', 'On leave', 'Inactive'], half: true })}
            ${FormUtils.field({ name: 'salary', label: 'Annual salary (USD)', type: 'number', min: 0, value: employee?.salary ?? '', half: true })}
        </div>
    `;

    Modal.form({
        title: employee ? `Edit ${employee.name}` : 'Add employee',
        fields,
        submitLabel: employee ? 'Save changes' : 'Add employee',
        onSubmit: (form) => {
            if (!FormUtils.validate(form)) return false;
            const data = FormUtils.getData(form);
            if (employee) {
                Storage.update('employees', employee.id, data);
                Toast.success(`Employee ${data.name} updated`);
            } else {
                Storage.create('employees', { ...data, id: nextId });
                Toast.success(`Employee ${data.name} added (${nextId})`);
            }
            window.erpApp.reload();
        },
    });
}

/* ---------- Profile modal ---------- */
function viewProfile(id) {
    const emp = Storage.load('employees').find(e => e.id === id);
    if (!emp) return;
    const leave = Storage.load('leaveRequests').filter(l => l.employee === emp.name);

    Modal.detail({
        title: emp.name,
        content: `
            <div class="table-cell-with-avatar" style="margin-bottom:16px;">
                <div class="employee-avatar-large" style="width:52px;height:52px;font-size:17px;">${initials(emp.name)}</div>
                <div>
                    <div style="font-weight:600;font-size:15px;">${esc(emp.role)}</div>
                    <div style="color:var(--ink-3);font-size:13px;">${esc(emp.department)} · <span class="status-badge ${emp.status === 'Active' ? 'status-success' : 'status-warning'}">${emp.status}</span></div>
                </div>
            </div>
            <div class="detail-grid">
                <div class="detail-item"><div class="di-label">Email</div><div class="di-value mono">${esc(emp.email)}</div></div>
                <div class="detail-item"><div class="di-label">Phone</div><div class="di-value mono">${esc(emp.phone)}</div></div>
                <div class="detail-item"><div class="di-label">Employee ID</div><div class="di-value mono">${emp.id}</div></div>
                <div class="detail-item"><div class="di-label">Joined</div><div class="di-value mono">${fmtDate(emp.joinDate)} · ${tenure(emp.joinDate)}</div></div>
            </div>
            <h3>Leave history</h3>
            ${leave.length ? `
            <div class="detail-list">
                ${leave.map(l => `
                    <div class="detail-row">
                        <span class="dr-label">${esc(l.type)} · ${l.from} → ${l.to} (${l.days} d)</span>
                        <span class="dr-value">${esc(l.status)}</span>
                    </div>
                `).join('')}
            </div>` : '<p>No leave records.</p>'}
        `,
        actions: [
            { label: 'Message', onClick: () => openMessageModal(emp) },
            { label: 'Edit', primary: true, onClick: () => openEmployeeForm(emp) },
            { label: 'Delete', danger: true, onClick: () => deleteEmployee(id) },
        ],
    });
}

/* ---------- Message modal ---------- */
function openMessageModal(emp) {
    const fields = `
        ${FormUtils.field({ name: 'to', label: 'To', value: `${emp.name} <${emp.email}>` })}
        ${FormUtils.field({ name: 'subject', label: 'Subject', required: true })}
        ${FormUtils.field({ name: 'body', label: 'Message', type: 'textarea', rows: 5, required: true })}
    `;
    Modal.form({
        title: `Message ${emp.name}`,
        fields,
        submitLabel: 'Send',
        onSubmit: (form) => {
            if (!FormUtils.validate(form)) return false;
            Toast.success(`Message sent to ${emp.name}`);
        },
    });
}

/* ---------- Delete ---------- */
function deleteEmployee(id) {
    const emp = Storage.load('employees').find(e => e.id === id);
    Modal.confirm({
        title: 'Remove employee',
        message: `Remove ${emp?.name || 'this employee'} from employees? This cannot be undone.`,
        confirmLabel: 'Remove',
        danger: true,
        onConfirm: () => {
            if (Storage.delete('employees', id)) {
                Toast.success(`${emp?.name} removed`);
                window.erpApp.reload();
            } else {
                Toast.error('Failed to remove employee');
            }
        },
    });
}

export function init() {
    document.getElementById('employeeCreateBtn')?.addEventListener('click', () => openEmployeeForm());

    // Card actions
    document.getElementById('employeeGrid')?.addEventListener('click', (e) => {
        const view = e.target.closest('[data-view]');
        const msg = e.target.closest('[data-message]');
        const menuBtn = e.target.closest('[data-menu]');
        if (view) { viewProfile(view.dataset.view); return; }
        if (msg) {
            const emp = Storage.load('employees').find(x => x.id === msg.dataset.message);
            if (emp) openMessageModal(emp);
            return;
        }
        if (menuBtn) {
            const id = menuBtn.dataset.menu;
            const emp = Storage.load('employees').find(x => x.id === id);
            if (!emp) return;
            Menu.open(menuBtn, [
                { label: 'View profile', icon: ICONS.eye, onClick: () => viewProfile(id) },
                { label: 'Edit employee', icon: ICONS.edit, onClick: () => openEmployeeForm(emp) },
                { label: 'Send message', icon: ICONS.mail, onClick: () => openMessageModal(emp) },
                '-',
                { label: 'View attendance', icon: ICONS.clock, onClick: () => window.erpApp.navigate('attendance') },
                { label: 'View leave', icon: ICONS.plane, onClick: () => window.erpApp.navigate('leave') },
                '-',
                { label: 'Delete employee', icon: ICONS.trash, danger: true, onClick: () => deleteEmployee(id) },
            ]);
        }
    });

    // Status filter tabs
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            applyFilters();
        });
    });

    // Department dropdown filter
    document.getElementById('departmentFilter')?.addEventListener('change', applyFilters);

    function applyFilters() {
        const status = document.querySelector('.filter-tab.active')?.dataset.filter || 'all';
        const dept = document.getElementById('departmentFilter')?.value || 'all';
        document.querySelectorAll('.employee-card').forEach(card => {
            const okStatus = status === 'all' || card.dataset.status === status;
            const okDept = dept === 'all' || card.dataset.department === dept;
            card.style.display = okStatus && okDept ? '' : 'none';
        });
    }

    // Search
    document.getElementById('employeeSearch')?.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        document.querySelectorAll('.employee-card').forEach(card => {
            card.style.display = card.textContent.toLowerCase().includes(query) ? '' : 'none';
        });
    });
}

const ICONS = {
    eye: '<svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    mail: '<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>',
    plane: '<svg viewBox="0 0 24 24"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>',
};
