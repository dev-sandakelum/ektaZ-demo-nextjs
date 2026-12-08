// Tasks Module — kanban board with drag & drop, list view, priorities
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import FormUtils from '../utils/forms.js';

const COLUMNS = [
    { key: 'todo', label: 'To do' },
    { key: 'inprogress', label: 'In progress' },
    { key: 'done', label: 'Done' },
];

const PRIORITIES = ['Urgent', 'High', 'Medium', 'Low'];
const PRIORITY_CLASS = { Urgent: 'priority-Urgent', High: 'priority-High', Medium: 'priority-Medium', Low: 'priority-Low' };

let view = 'kanban';

export function render() {
    const tasks = Storage.load('boardTasks');
    const done = tasks.filter(t => t.column === 'done').length;

    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Tasks</h1>
                <p class="page-description">${done}/${tasks.length} tasks completed</p>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
                <div class="segmented" id="taskViewToggle">
                    <button data-v="kanban" ${view === 'kanban' ? 'class="active"' : ''}>Board</button>
                    <button data-v="list" ${view === 'list' ? 'class="active"' : ''}>List</button>
                </div>
                <button class="btn btn-primary" id="taskCreateBtn">
                    <svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                    Add task
                </button>
            </div>
        </div>

        ${view === 'kanban' ? renderKanban(tasks) : renderList(tasks)}
    `;
}

function renderKanban(tasks) {
    return `
        <div class="kanban-board" id="taskBoard">
            ${COLUMNS.map(col => {
                const colTasks = tasks.filter(t => t.column === col.key)
                    .sort((a, b) => PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority));
                return `
                    <div class="kanban-col" data-column="${col.key}">
                        <div class="kanban-col-header">
                            <span class="kanban-col-title">${col.label}</span>
                            <span class="kanban-count">${colTasks.length}</span>
                        </div>
                        ${colTasks.map(task => `
                            <div class="kanban-card" draggable="true" data-task-id="${task.id}" role="button" tabindex="0">
                                <div class="kanban-card-title">${esc(task.title)}</div>
                                ${task.description ? `<div style="font-size:12px;color:var(--ink-3);margin-bottom:8px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${esc(task.description)}</div>` : ''}
                                <div class="kanban-card-meta">
                                    <span class="priority-tag ${PRIORITY_CLASS[task.priority]}">${task.priority}</span>
                                    <span class="mono" style="font-size:11.5px;color:var(--ink-3);">${task.due}</span>
                                </div>
                                <div class="kanban-card-foot">
                                    <span class="team-avatar-sm" style="width:20px;height:20px;font-size:9px;">${esc(task.assignee)}</span>
                                    <span style="margin-left:auto;color:var(--ink-3);">assigned</span>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

function renderList(tasks) {
    const sorted = [...tasks].sort((a, b) => {
        const colOrder = { todo: 0, inprogress: 1, done: 2 };
        return colOrder[a.column] - colOrder[b.column] || PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority);
    });
    return `
        <div class="filters-bar">
            <div class="filter-tabs">
                <button class="filter-tab active" data-col="all">All tasks</button>
                ${COLUMNS.map(c => `<button class="filter-tab" data-col="${c.key}">${c.label}</button>`).join('')}
            </div>
            <div class="filter-actions">
                <div class="search-box">
                    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
                    <input type="text" placeholder="Search tasks" class="search-box-input" id="taskSearch">
                </div>
            </div>
        </div>
        <div class="table-container" id="taskListTable">
            <div class="table-scroll">
                <table class="data-table">
                    <thead><tr><th>Task</th><th>Priority</th><th>Assignee</th><th>Due</th><th>Status</th><th></th></tr></thead>
                    <tbody>
                        ${sorted.map(t => `
                            <tr data-task-id="${t.id}">
                                <td>
                                    <div class="table-primary">${esc(t.title)}</div>
                                    ${t.description ? `<div class="table-secondary" style="margin-top:2px;">${esc(t.description)}</div>` : ''}
                                </td>
                                <td><span class="priority-tag ${PRIORITY_CLASS[t.priority]}">${t.priority}</span></td>
                                <td><div class="table-cell-with-avatar"><span class="team-avatar-sm">${esc(t.assignee)}</span><span>${esc(t.assignee)}</span></div></td>
                                <td class="table-secondary mono">${t.due}</td>
                                <td><span class="status-badge ${t.column === 'done' ? 'status-success' : t.column === 'inprogress' ? 'status-info' : 'status-neutral'}">${COLUMNS.find(c => c.key === t.column)?.label}</span></td>
                                <td>
                                    <div class="table-actions">
                                        <button class="icon-btn" data-view="${t.id}" title="View task"><svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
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

/* ---------- Create / Edit ---------- */
function openTaskForm(task = null) {
    const employees = Storage.load('employees');
    const assignees = employees.length ? employees.map(e => e.name) : ['John Smith'];
    const initialsOf = (name) => name.split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase();

    const fields = `
        ${FormUtils.field({ name: 'title', label: 'Task title', required: true, value: task?.title || '' })}
        ${FormUtils.field({ name: 'description', label: 'Description', type: 'textarea', value: task?.description || '' })}
        <div class="form-row">
            ${FormUtils.field({ name: 'column', label: 'Status', type: 'select', required: true, value: task?.column || 'todo', options: COLUMNS.map(c => ({ value: c.key, label: c.label })), half: true })}
            ${FormUtils.field({ name: 'priority', label: 'Priority', type: 'select', required: true, value: task?.priority || 'Medium', options: PRIORITIES, half: true })}
        </div>
        <div class="form-row">
            ${FormUtils.field({ name: 'assigneeName', label: 'Assignee', type: 'select', required: true, value: assignees.includes(task?.assignee) ? task.assignee : '', options: assignees, half: true })}
            ${FormUtils.field({ name: 'due', label: 'Due date', type: 'date', required: true, value: task?.due || '', half: true })}
        </div>
    `;

    Modal.form({
        title: task ? `Edit "${task.title}"` : 'Add task',
        fields,
        submitLabel: task ? 'Save changes' : 'Add task',
        onSubmit: (form) => {
            if (!FormUtils.validate(form)) return false;
            const data = FormUtils.getData(form);
            const record = {
                title: data.title,
                description: data.description,
                column: data.column,
                priority: data.priority,
                assignee: initialsOf(data.assigneeName),
                due: data.due,
            };
            if (task) {
                Storage.update('boardTasks', task.id, record);
                Toast.success('Task updated');
            } else {
                Storage.create('boardTasks', { ...record, id: Storage.nextId('boardTasks', 'KB') });
                Toast.success(`Task "${record.title}" added`);
            }
            window.erpApp.reload();
        },
    });
}

function viewTask(id) {
    const task = Storage.load('boardTasks').find(t => t.id === id);
    if (!task) return;
    Modal.detail({
        title: task.title,
        content: `
            <div class="detail-grid">
                <div class="detail-item"><div class="di-label">Status</div><div class="di-value">${COLUMNS.find(c => c.key === task.column)?.label}</div></div>
                <div class="detail-item"><div class="di-label">Priority</div><div class="di-value"><span class="priority-tag ${PRIORITY_CLASS[task.priority]}">${task.priority}</span></div></div>
                <div class="detail-item"><div class="di-label">Assignee</div><div class="di-value">${esc(task.assignee)}</div></div>
                <div class="detail-item"><div class="di-label">Due</div><div class="di-value mono">${task.due}</div></div>
            </div>
            ${task.description ? `<h3>Description</h3><p>${esc(task.description)}</p>` : ''}
        `,
        actions: [
            { label: 'Edit', primary: true, onClick: () => openTaskForm(task) },
            { label: 'Delete', danger: true, onClick: () => {
                Modal.confirm({
                    title: 'Delete task',
                    message: `Delete "${task.title}"?`,
                    confirmLabel: 'Delete',
                    danger: true,
                    onConfirm: () => { Storage.delete('boardTasks', task.id); Toast.success('Task deleted'); window.erpApp.reload(); },
                });
            } },
        ],
    });
}

export function init() {
    document.getElementById('taskCreateBtn')?.addEventListener('click', () => openTaskForm());

    // View toggle
    document.querySelectorAll('#taskViewToggle button').forEach(btn => {
        btn.addEventListener('click', () => { view = btn.dataset.v; window.erpApp.reload(); });
    });

    // Kanban DnD
    const board = document.getElementById('taskBoard');
    if (board) {
        let draggedId = null;
        board.querySelectorAll('.kanban-card').forEach(card => {
            card.addEventListener('dragstart', (e) => {
                draggedId = card.dataset.taskId;
                card.classList.add('dragging');
                e.dataTransfer.effectAllowed = 'move';
            });
            card.addEventListener('dragend', () => {
                card.classList.remove('dragging');
                board.querySelectorAll('.kanban-col').forEach(c => c.classList.remove('drag-over'));
            });
            card.addEventListener('click', () => viewTask(card.dataset.taskId));
        });
        board.querySelectorAll('.kanban-col').forEach(col => {
            col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('drag-over'); });
            col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
            col.addEventListener('drop', (e) => {
                e.preventDefault();
                col.classList.remove('drag-over');
                const column = col.dataset.column;
                const task = Storage.load('boardTasks').find(t => t.id === draggedId);
                if (task && task.column !== column) {
                    Storage.update('boardTasks', draggedId, { column });
                    Toast.success(`"${task.title}" → ${COLUMNS.find(c => c.key === column)?.label}`);
                    window.erpApp.reload();
                }
            });
        });
    }

    // List interactions
    document.getElementById('taskListTable')?.addEventListener('click', (e) => {
        const v = e.target.closest('[data-view]');
        if (v) { viewTask(v.dataset.view); return; }
        const row = e.target.closest('tr[data-task-id]');
        if (row) viewTask(row.dataset.taskId);
    });
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const col = tab.dataset.col;
            document.querySelectorAll('#taskListTable tbody tr').forEach(row => {
                const badge = row.querySelector('.status-badge');
                row.style.display = (col === 'all' || badge?.textContent === COLUMNS.find(c => c.key === col)?.label) ? '' : 'none';
            });
        });
    });
    document.getElementById('taskSearch')?.addEventListener('input', (e) => {
        const q = e.target.value.toLowerCase();
        document.querySelectorAll('#taskListTable tbody tr').forEach(row => {
            row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
        });
    });
}
