// Organization Module — company profile, departments, org chart, locations
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import FormUtils from '../utils/forms.js';

export function render() {
    const departments = Storage.load('departments');
    const locations = Storage.load('locations');
    const employees = Storage.load('employees');
    const profile = Storage.load('companyProfile');

    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Organization</h1>
                <p class="page-description">Company profile, departments, and locations</p>
            </div>
            <div style="display:flex;gap:8px;">
                <button class="btn btn-secondary" id="locAddBtn">Add location</button>
                <button class="btn btn-primary" id="deptAddBtn">
                    <svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                    Add department
                </button>
            </div>
        </div>

        <div class="dashboard-grid" style="grid-template-columns: 1fr 1.6fr;">
            <!-- Company profile -->
            <div class="dashboard-card">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">Company profile</h3>
                        <p class="card-subtitle">shown on invoices and emails</p>
                    </div>
                    <button class="btn btn-secondary btn-sm" id="profileEditBtn">Edit</button>
                </div>
                <div class="card-content">
                    <div class="table-cell-with-avatar" style="margin-bottom:16px;">
                        <img src="assets/images/favicon.png" alt="Ektazept logo" style="width:48px;height:48px;border-radius:var(--radius-m);">
                        <div>
                            <div style="font-weight:600;font-size:15px;">${esc(profile.name)}</div>
                            <div style="color:var(--ink-3);font-size:13px;">${esc(profile.tagline)}</div>
                        </div>
                    </div>
                    <div class="detail-list">
                        <div class="detail-row"><span class="dr-label">Legal name</span><span class="dr-value">${esc(profile.name)}</span></div>
                        <div class="detail-row"><span class="dr-label">Domain</span><span class="dr-value mono">${esc(profile.domain)}</span></div>
                        <div class="detail-row"><span class="dr-label">Billing email</span><span class="dr-value mono">${esc(profile.billingEmail)}</span></div>
                        <div class="detail-row"><span class="dr-label">Currency</span><span class="dr-value">${esc(profile.currency)}</span></div>
                        <div class="detail-row"><span class="dr-label">Fiscal year</span><span class="dr-value">${esc(profile.fiscalYear)}</span></div>
                        <div class="detail-row"><span class="dr-label">Locations</span><span class="dr-value">${locations.length}</span></div>
                        <div class="detail-row"><span class="dr-label">Headcount</span><span class="dr-value">${employees.length} in demo</span></div>
                    </div>
                </div>
            </div>

            <!-- Departments -->
            <div class="dashboard-card">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">Departments</h3>
                        <p class="card-subtitle">heads, headcount, and budgets</p>
                    </div>
                </div>
                <div class="card-content flush">
                    <div class="table-scroll">
                        <table class="data-table">
                            <thead><tr><th>Department</th><th>Head</th><th>People</th><th>Annual budget</th><th>Budget / person</th><th></th></tr></thead>
                            <tbody>
                                ${departments.map(d => `
                                    <tr data-dept-id="${d.id}">
                                        <td class="table-primary">${esc(d.name)}</td>
                                        <td class="table-secondary">${esc(d.head)}</td>
                                        <td class="mono">${d.people}</td>
                                        <td class="table-value">$${Number(d.budget).toLocaleString()}</td>
                                        <td class="mono">$${Math.round(d.budget / d.people).toLocaleString()}</td>
                                        <td>
                                            <div class="table-actions">
                                                <button class="icon-btn" data-edit="${d.id}" title="Edit department"><svg viewBox="0 0 24 24"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg></button>
                                                <button class="icon-btn" data-del="${d.id}" title="Delete department"><svg viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
                                            </div>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <!-- Locations -->
            <div class="dashboard-card span-2">
                <div class="card-header">
                    <h3 class="card-title">Locations</h3>
                </div>
                <div class="card-content">
                    <div class="projects-grid" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr));">
                        ${locations.map(loc => `
                            <div class="project-card">
                                <div class="project-header">
                                    <div>
                                        <h3 class="project-name">${esc(loc.name)}</h3>
                                        <p class="project-client">${esc(loc.address)}</p>
                                    </div>
                                    ${loc.isPrimary ? '<span class="status-badge status-success">Primary</span>' : ''}
                                </div>
                                <div class="project-details-grid">
                                    <div class="project-detail">
                                        <div class="detail-label">People</div>
                                        <div class="detail-value mono">${loc.people}</div>
                                    </div>
                                    <div class="project-detail">
                                        <div class="detail-label">Timezone</div>
                                        <div class="detail-value mono">${loc.name.includes('Austin') ? 'CST' : 'PST'}</div>
                                    </div>
                                </div>
                                <div class="project-actions">
                                    ${loc.isPrimary ? '' : `<button class="btn btn-secondary btn-sm" data-del-loc="${loc.id}">Remove</button>`}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        </div>
    `;
}

export function init() {
    // Company profile edit
    document.getElementById('profileEditBtn')?.addEventListener('click', () => {
        const p = Storage.load('companyProfile');
        Modal.form({
            title: 'Edit company profile',
            fields: `
                ${FormUtils.field({ name: 'name', label: 'Legal name', required: true, value: p.name })}
                ${FormUtils.field({ name: 'tagline', label: 'Tagline', placeholder: 'est. 2021 · Portland, OR', value: p.tagline })}
                ${FormUtils.field({ name: 'domain', label: 'Domain', required: true, value: p.domain })}
                ${FormUtils.field({ name: 'billingEmail', label: 'Billing email', type: 'email', required: true, value: p.billingEmail })}
                ${FormUtils.field({ name: 'currency', label: 'Currency', type: 'select', required: true, value: p.currency, options: ['USD ($)', 'EUR (€)', 'GBP (£)', 'INR (₹)', 'AUD (A$)', 'CAD (C$)'] })}
                ${FormUtils.field({ name: 'fiscalYear', label: 'Fiscal year', required: true, value: p.fiscalYear, placeholder: 'Jan 1 – Dec 31' })}
            `,
            submitLabel: 'Save profile',
            onSubmit: (form) => {
                if (!FormUtils.validate(form)) return false;
                const d = FormUtils.getData(form);
                Storage.save('companyProfile', { ...p, ...d });
                Toast.success('Company profile updated');
                window.erpApp.reload();
            },
        });
    });

    // Department CRUD
    document.getElementById('deptAddBtn')?.addEventListener('click', () => {
        const employees = Storage.load('employees').map(e => e.name);
        Modal.form({
            title: 'Add department',
            fields: `
                ${FormUtils.field({ name: 'name', label: 'Department name', required: true })}
                ${FormUtils.field({ name: 'head', label: 'Department head', type: 'select', required: true, options: employees })}
                ${FormUtils.field({ name: 'people', label: 'People', type: 'number', min: 1, required: true, value: 1 })}
                ${FormUtils.field({ name: 'budget', label: 'Annual budget (USD)', type: 'number', min: 0, required: true, value: 50000 })}
            `,
            submitLabel: 'Add department',
            onSubmit: (form) => {
                if (!FormUtils.validate(form)) return false;
                const d = FormUtils.getData(form);
                Storage.create('departments', { ...d, people: Number(d.people), budget: Number(d.budget), id: Storage.nextId('departments', 'DEP') });
                Toast.success(`Department ${d.name} added`);
                window.erpApp.reload();
            },
        });
    });

    document.querySelectorAll('[data-edit]').forEach(btn => {
        btn.addEventListener('click', () => {
            const dept = Storage.load('departments').find(d => d.id === btn.dataset.edit);
            if (!dept) return;
            const employees = Storage.load('employees').map(e => e.name);
            Modal.form({
                title: `Edit ${dept.name}`,
                fields: `
                    ${FormUtils.field({ name: 'name', label: 'Department name', required: true, value: dept.name })}
                    ${FormUtils.field({ name: 'head', label: 'Department head', type: 'select', required: true, value: dept.head, options: employees })}
                    ${FormUtils.field({ name: 'people', label: 'People', type: 'number', min: 1, required: true, value: dept.people })}
                    ${FormUtils.field({ name: 'budget', label: 'Annual budget (USD)', type: 'number', min: 0, required: true, value: dept.budget })}
                `,
                submitLabel: 'Save changes',
                onSubmit: (form) => {
                    if (!FormUtils.validate(form)) return false;
                    const d = FormUtils.getData(form);
                    Storage.update('departments', dept.id, { ...d, people: Number(d.people), budget: Number(d.budget) });
                    Toast.success('Department updated');
                    window.erpApp.reload();
                },
            });
        });
    });

    document.querySelectorAll('[data-del]').forEach(btn => {
        btn.addEventListener('click', () => {
            const dept = Storage.load('departments').find(d => d.id === btn.dataset.del);
            Modal.confirm({
                title: 'Delete department',
                message: `Delete ${dept?.name}? Employees keep their records.`,
                confirmLabel: 'Delete',
                danger: true,
                onConfirm: () => {
                    Storage.delete('departments', dept.id);
                    Toast.success('Department deleted');
                    window.erpApp.reload();
                },
            });
        });
    });

    // Locations
    document.getElementById('locAddBtn')?.addEventListener('click', () => {
        Modal.form({
            title: 'Add location',
            fields: `
                ${FormUtils.field({ name: 'name', label: 'Location name', required: true, placeholder: 'Berlin office' })}
                ${FormUtils.field({ name: 'address', label: 'Address', required: true })}
                ${FormUtils.field({ name: 'people', label: 'People', type: 'number', min: 1, required: true, value: 1 })}
            `,
            submitLabel: 'Add location',
            onSubmit: (form) => {
                if (!FormUtils.validate(form)) return false;
                const d = FormUtils.getData(form);
                Storage.create('locations', { ...d, people: Number(d.people), isPrimary: false, id: Storage.nextId('locations', 'LOC') });
                Toast.success(`Location ${d.name} added`);
                window.erpApp.reload();
            },
        });
    });

    document.querySelectorAll('[data-del-loc]').forEach(btn => {
        btn.addEventListener('click', () => {
            Modal.confirm({
                title: 'Remove location',
                message: 'Remove this location?',
                confirmLabel: 'Remove',
                danger: true,
                onConfirm: () => {
                    Storage.delete('locations', btn.dataset.delLoc);
                    Toast.success('Location removed');
                    window.erpApp.reload();
                },
            });
        });
    });
}
