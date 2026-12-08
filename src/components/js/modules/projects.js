// Projects Module — CRUD, client filter, team management, progress updates, archive
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import Menu from '../components/menu.js';
import FormUtils from '../utils/forms.js';
import TableUtils from '../utils/table.js';

const STATUS_COLORS = { 'In progress': 'info', 'Planning': 'warning', 'Completed': 'success', 'Archived': 'neutral' };

function initials(name) {
    return name.split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase();
}

function fmtDate(iso) {
    if (!iso) return '—';
    return new Date(iso + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function render() {
    const projects = Storage.load('projects').filter(p => p.status !== 'Archived');
    const archived = Storage.load('projects').filter(p => p.status === 'Archived');
    const totalBudget = projects.reduce((s, p) => s + p.budget, 0);
    const totalSpent = projects.reduce((s, p) => s + p.spent, 0);
    const avgProgress = projects.length ? projects.reduce((s, p) => s + p.progress, 0) / projects.length : 0;

    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Projects</h1>
                <p class="page-description">Plan, track, and collaborate across teams</p>
            </div>
            <div style="display:flex;gap:8px;">
                ${archived.length ? `<button class="btn btn-secondary" id="showArchive">Archive (${archived.length})</button>` : ''}
                <button class="btn btn-primary" id="projectCreateBtn">
                    <svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                    New project
                </button>
            </div>
        </div>

        <!-- Project stats -->
        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-label">Active projects</div>
                <div class="kpi-value">${projects.filter(p => p.status === 'In progress').length}</div>
                <div class="kpi-change">${projects.length} not archived</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Average progress</div>
                <div class="kpi-value">${avgProgress.toFixed(0)}%</div>
                <div class="kpi-change">on track</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Budget</div>
                <div class="kpi-value">$${(totalBudget / 1000).toFixed(0)}K</div>
                <div class="kpi-change">$${(totalSpent / 1000).toFixed(0)}K spent · ${totalBudget ? ((totalSpent / totalBudget) * 100).toFixed(0) : 0}%</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Team members</div>
                <div class="kpi-value">${new Set(projects.flatMap(p => p.team || [])).size}</div>
                <div class="kpi-change">across all projects</div>
            </div>
        </div>

        <!-- Filters -->
        <div class="filters-bar">
            <div class="filter-tabs">
                <button class="filter-tab active" data-filter="all">All projects</button>
                <button class="filter-tab" data-filter="in progress">In progress</button>
                <button class="filter-tab" data-filter="planning">Planning</button>
                <button class="filter-tab" data-filter="completed">Completed</button>
            </div>
            <div class="filter-actions">
                <div class="search-box">
                    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
                    <input type="text" placeholder="Search projects" class="search-box-input" id="projectSearch">
                </div>
                <select class="select-input" id="clientFilter" aria-label="Client filter">
                    <option value="all">All clients</option>
                    ${[...new Set(Storage.load('projects').map(p => p.client))].map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
                </select>
            </div>
        </div>

        <!-- Projects Grid -->
        <div class="projects-grid" id="projectsGrid">
            ${renderProjects(projects)}
        </div>
    `;
}

function renderProjects(projects) {
    if (!projects.length) {
        return `<div class="empty-state" style="grid-column: 1 / -1;">
            <div class="es-title">No projects match</div>
            <div class="es-text">Try clearing the search or filters, or create a new project.</div>
        </div>`;
    }
    return projects.map(project => {
        const overBudget = project.spent > project.budget;
        return `
        <div class="project-card" data-status="${project.status.toLowerCase()}" data-client="${esc(project.client)}" data-project-id="${project.id}">
            <div class="project-header">
                <div>
                    <h3 class="project-name">${esc(project.name)}</h3>
                    <p class="project-client">${esc(project.client)}</p>
                </div>
                <span class="status-badge status-${STATUS_COLORS[project.status] || 'neutral'}">${project.status}</span>
            </div>

            <div class="project-progress-section">
                <div class="project-progress-header">
                    <span class="progress-label">Progress</span>
                    <span class="progress-value" data-progress-value>${project.progress}%</span>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${project.progress}%"></div>
                </div>
            </div>

            <div class="project-details-grid">
                <div class="project-detail">
                    <div class="detail-label">Due</div>
                    <div class="detail-value mono">${fmtDate(project.dueDate)}</div>
                </div>
                <div class="project-detail">
                    <div class="detail-label">Budget</div>
                    <div class="detail-value mono">$${Number(project.budget).toLocaleString()}</div>
                </div>
                <div class="project-detail">
                    <div class="detail-label">Spent</div>
                    <div class="detail-value mono" ${overBudget ? 'style="color:var(--negative);"' : ''}>$${Number(project.spent).toLocaleString()}</div>
                </div>
                <div class="project-detail">
                    <div class="detail-label">Team</div>
                    <div class="detail-value">
                        <div class="team-avatars">
                            ${(project.team || []).map(member => `<div class="team-avatar-sm" title="${esc(member)}">${esc(member)}</div>`).join('')}
                        </div>
                    </div>
                </div>
            </div>

            <div class="project-actions">
                <button class="btn btn-secondary btn-sm" data-view="${project.id}">View details</button>
                <button class="btn btn-secondary btn-sm" data-progress="${project.id}">Update progress</button>
                <button class="icon-btn" data-menu="${project.id}" title="More options">
                    <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>
                </button>
            </div>
        </div>
    `;
    }).join('');
}

/* ---------- Create / Edit form ---------- */
function openProjectForm(project = null) {
    const clients = Storage.load('customers').map(c => c.name);
    const clientOptions = clients.length ? clients : ['Acme Corp', 'TechStart'];
    const employees = Storage.load('employees');

    const fields = `
        ${FormUtils.field({ name: 'name', label: 'Project name', required: true, value: project?.name || '' })}
        ${FormUtils.field({ name: 'client', label: 'Client', type: 'select', required: true, value: project?.client || '', options: clientOptions })}
        <div class="form-row">
            ${FormUtils.field({ name: 'status', label: 'Status', type: 'select', required: true, value: project?.status || 'Planning', options: ['Planning', 'In progress', 'Completed'], half: true })}
            ${FormUtils.field({ name: 'priority', label: 'Priority', type: 'select', value: project?.priority || 'Medium', options: ['Low', 'Medium', 'High'], half: true })}
        </div>
        <div class="form-row">
            ${FormUtils.field({ name: 'dueDate', label: 'Due date', type: 'date', required: true, value: project?.dueDate || '', half: true })}
            ${FormUtils.field({ name: 'budget', label: 'Budget (USD)', type: 'number', min: 1, required: true, value: project?.budget ?? '', half: true })}
        </div>
        ${FormUtils.field({ name: 'spent', label: 'Spent so far (USD)', type: 'number', min: 0, value: project?.spent ?? 0 })}
        <div class="form-field">
            <label>Team members</label>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
                ${employees.map(emp => `
                    <label class="form-check" style="border:1px solid var(--line);border-radius:var(--radius-s);padding:6px 10px;">
                        <input type="checkbox" name="team_${initials(emp.name)}" ${project?.team?.includes(initials(emp.name)) ? 'checked' : ''}>
                        <span>${esc(emp.name)}</span>
                    </label>
                `).join('')}
            </div>
        </div>
        ${FormUtils.field({ name: 'description', label: 'Description', type: 'textarea', value: project?.description || '' })}
        ${FormUtils.field({ name: 'progress', label: `Progress: <span id="progressOut">${project?.progress ?? 0}</span>%`, type: 'range', min: 0, max: 100, step: 5, value: project?.progress ?? 0, hint: 'You can also update this later from the card' })}
    `;

    Modal.form({
        title: project ? `Edit ${project.name}` : 'New project',
        fields,
        submitLabel: project ? 'Save changes' : 'Create project',
        onSubmit: (form, root) => {
            if (!FormUtils.validate(form)) return false;
            const data = FormUtils.getData(form);
            if (Number(data.budget) <= 0) { Toast.error('Budget must be greater than zero'); return false; }

            // Collect team from checkboxes
            const team = [...form.querySelectorAll('input[name^="team_"]:checked')]
                .map(cb => cb.name.slice(5));

            const record = {
                name: data.name, client: data.client, status: data.status, priority: data.priority,
                dueDate: data.dueDate, budget: Number(data.budget), spent: Number(data.spent || 0),
                description: data.description, progress: Number(data.progress || 0), team,
            };

            if (project) {
                Storage.update('projects', project.id, record);
                Toast.success(`Project ${record.name} updated`);
            } else {
                Storage.create('projects', { ...record, id: Storage.nextId('projects', 'PRJ') });
                Toast.success(`Project ${record.name} created`);
            }
            window.erpApp.reload();
        },
        onMount: (root) => {
            const slider = root.querySelector('input[name="progress"]');
            slider.addEventListener('input', () => {
                root.querySelector('#progressOut').textContent = slider.value;
            });
        },
    });
}

/* ---------- Project details ---------- */
function viewProject(id) {
    const p = Storage.load('projects').find(x => x.id === id);
    if (!p) return;
    const overBudget = p.spent > p.budget;

    Modal.detail({
        title: p.name,
        wide: true,
        content: `
            <div class="detail-grid">
                <div class="detail-item"><div class="di-label">Client</div><div class="di-value">${esc(p.client)}</div></div>
                <div class="detail-item"><div class="di-label">Status</div><div class="di-value"><span class="status-badge status-${STATUS_COLORS[p.status]}">${p.status}</span></div></div>
                <div class="detail-item"><div class="di-label">Due</div><div class="di-value mono">${fmtDate(p.dueDate)}</div></div>
                <div class="detail-item"><div class="di-label">Priority</div><div class="di-value"><span class="priority-tag priority-${p.priority}">${p.priority}</span></div></div>
            </div>
            <h3>Progress — ${p.progress}%</h3>
            <div class="progress-bar" style="height:8px;"><div class="progress-fill" style="width:${p.progress}%"></div></div>
            <h3>Budget</h3>
            <div class="detail-list">
                <div class="detail-row"><span class="dr-label">Budget</span><span class="dr-value mono">$${Number(p.budget).toLocaleString()}</span></div>
                <div class="detail-row"><span class="dr-label">Spent</span><span class="dr-value mono" ${overBudget ? 'style="color:var(--negative);"' : ''}>$${Number(p.spent).toLocaleString()}</span></div>
                <div class="detail-row"><span class="dr-label">Remaining</span><span class="dr-value mono">$${(p.budget - p.spent).toLocaleString()}</span></div>
                <div class="detail-row"><span class="dr-label">Utilization</span><span class="dr-value">${((p.spent / p.budget) * 100).toFixed(0)}%</span></div>
            </div>
            ${overBudget ? `<p style="color:var(--negative);font-weight:600;margin-top:8px;">Over budget by $${(p.spent - p.budget).toLocaleString()}</p>` : ''}
            <h3>Team</h3>
            <div class="team-avatars" style="margin-bottom:4px;">
                ${(p.team || []).map(m => `<div class="team-avatar-sm" title="${esc(m)}">${esc(m)}</div>`).join('') || '<span style="color:var(--ink-3);">No members assigned</span>'}
            </div>
            ${p.description ? `<h3>Description</h3><p>${esc(p.description)}</p>` : ''}
        `,
        actions: [
            { label: 'Update progress', onClick: () => openProgressModal(p) },
            { label: 'Edit', primary: true, onClick: () => openProjectForm(p) },
            { label: 'Delete', danger: true, onClick: () => deleteProject(id) },
        ],
    });
}

/* ---------- Update progress ---------- */
function openProgressModal(project) {
    const fields = `
        ${FormUtils.field({ name: 'progress', label: `Progress: <span id="progressOut">${project.progress}</span>%`, type: 'range', min: 0, max: 100, step: 5, value: project.progress })}
        ${FormUtils.field({ name: 'spent', label: 'Spent so far (USD)', type: 'number', min: 0, value: project.spent })}
    `;
    Modal.form({
        title: `Update ${project.name}`,
        fields,
        submitLabel: 'Save',
        onSubmit: (form) => {
            if (!FormUtils.validate(form)) return false;
            const d = FormUtils.getData(form);
            Storage.update('projects', project.id, { progress: Number(d.progress), spent: Number(d.spent || 0) });
            Toast.success(`${project.name} → ${d.progress}% complete`);
            window.erpApp.reload();
        },
        onMount: (root) => {
            const slider = root.querySelector('input[name="progress"]');
            slider.addEventListener('input', () => {
                root.querySelector('#progressOut').textContent = slider.value;
            });
        },
    });
}

/* ---------- Delete / Archive ---------- */
function deleteProject(id) {
    const p = Storage.load('projects').find(x => x.id === id);
    Modal.confirm({
        title: 'Delete project',
        message: `Permanently delete "${p?.name}"? Consider archiving instead to keep the history.`,
        confirmLabel: 'Delete forever',
        danger: true,
        onConfirm: () => {
            if (Storage.delete('projects', id)) {
                Toast.success(`Project "${p?.name}" deleted`);
                window.erpApp.reload();
            }
        },
    });
}

function archiveProject(id) {
    const p = Storage.load('projects').find(x => x.id === id);
    Storage.update('projects', id, { status: 'Archived' });
    Toast.success(`"${p?.name}" archived`);
    window.erpApp.reload();
}

function showArchive() {
    const archived = Storage.load('projects').filter(p => p.status === 'Archived');
    Modal.detail({
        title: `Archived projects (${archived.length})`,
        content: `
            <div class="detail-list">
                ${archived.map(p => `
                    <div class="detail-row">
                        <span class="dr-label">${esc(p.name)} · ${esc(p.client)}</span>
                        <button class="btn btn-secondary btn-sm" data-restore="${p.id}">Restore</button>
                    </div>
                `).join('') || '<p>No archived projects.</p>'}
            </div>
        `,
        onMount: (root) => {
            root.querySelectorAll('[data-restore]').forEach(btn => {
                btn.addEventListener('click', () => {
                    Storage.update('projects', btn.dataset.restore, { status: 'Completed' });
                    Toast.success('Project restored');
                    Modal.close();
                    window.erpApp.reload();
                });
            });
        },
    });
}

export function init() {
    document.getElementById('projectCreateBtn')?.addEventListener('click', () => openProjectForm());
    document.getElementById('showArchive')?.addEventListener('click', showArchive);

    // Card actions
    document.getElementById('projectsGrid')?.addEventListener('click', (e) => {
        const view = e.target.closest('[data-view]');
        const progress = e.target.closest('[data-progress]');
        const menuBtn = e.target.closest('[data-menu]');

        if (view) {
            viewProject(view.dataset.view);
            return;
        }
        if (progress) {
            const p = Storage.load('projects').find(x => x.id === progress.dataset.progress);
            if (p) openProgressModal(p);
            return;
        }
        if (menuBtn) {
            const id = menuBtn.dataset.menu;
            const p = Storage.load('projects').find(x => x.id === id);
            if (!p) return;
            Menu.open(menuBtn, [
                { label: 'View details', icon: ICONS.eye, onClick: () => viewProject(id) },
                { label: 'Edit project', icon: ICONS.edit, onClick: () => openProjectForm(p) },
                { label: 'Duplicate project', icon: ICONS.copy, onClick: () => {
                    Storage.create('projects', {
                        ...p, id: Storage.nextId('projects', 'PRJ'),
                        name: `${p.name} (copy)`, progress: 0, spent: 0, status: 'Planning',
                    });
                    Toast.success(`Project duplicated as "${p.name} (copy)"`);
                    window.erpApp.reload();
                } },
                '-',
                { label: 'Export report', icon: ICONS.download, onClick: () => {
                    TableUtils.exportCSV([p], `${p.id}-report.csv`);
                    Toast.success(`${p.name} report exported`);
                } },
                { label: 'Archive project', icon: ICONS.archive, onClick: () => archiveProject(id) },
                '-',
                { label: 'Delete project', icon: ICONS.trash, danger: true, onClick: () => deleteProject(id) },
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

    // Client dropdown filter
    document.getElementById('clientFilter')?.addEventListener('change', applyFilters);

    function applyFilters() {
        const status = document.querySelector('.filter-tab.active')?.dataset.filter || 'all';
        const client = document.getElementById('clientFilter')?.value || 'all';
        document.querySelectorAll('.project-card').forEach(card => {
            const okStatus = status === 'all' || card.dataset.status === status;
            const okClient = client === 'all' || card.dataset.client === client;
            card.style.display = okStatus && okClient ? '' : 'none';
        });
    }

    // Search
    document.getElementById('projectSearch')?.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        document.querySelectorAll('.project-card').forEach(card => {
            card.style.display = card.textContent.toLowerCase().includes(query) ? '' : 'none';
        });
    });
}

const ICONS = {
    eye: '<svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    download: '<svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/></svg>',
    archive: '<svg viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
};
