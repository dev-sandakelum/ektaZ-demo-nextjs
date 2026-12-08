// Calendar Module
// Week grid with pastel event blocks (ref2) + tasks rail (ref1).
// Full functionality: create/edit/delete events, week navigation, today,
// month view, event click details, persistent tasks with add/remove.
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import FormUtils from '../utils/forms.js';

const HOURS = [9, 10, 11, 12, 13, 14, 15, 16]; // 9:00 → 17:00
const ROW_H = 56; // px per hour

// Week state: Monday of the displayed week (Date object)
let weekStart = mondayOf(new Date());
let view = 'week'; // 'week' | 'month'
let monthCursor = new Date();

const TYPE_OPTIONS = [
    { value: 'blue', label: 'Meeting (blue)' },
    { value: 'green', label: 'Personal (green)' },
    { value: 'peach', label: 'Work (peach)' },
    { value: 'lilac', label: 'Demo (lilac)' },
];

function mondayOf(d) {
    const date = new Date(d);
    const day = (date.getDay() + 6) % 7; // Mon = 0
    date.setDate(date.getDate() - day);
    date.setHours(0, 0, 0, 0);
    return date;
}

function isoDate(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function isSameDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function fmtHour(h) {
    const hour = Math.floor(h);
    const minutes = Math.round((h - hour) * 60);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hr12 = hour % 12 === 0 ? 12 : hour % 12;
    return minutes ? `${hr12}:${String(minutes).padStart(2, '0')} ${ampm}` : `${hr12} ${ampm}`;
}

export function render() {
    const today = new Date();
    const isThisWeek = isSameDay(weekStart, mondayOf(today));

    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">${today.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</h1>
                <p class="page-description">${Storage.load('events').length} events stored · ${countToday()} today</p>
            </div>
            <button class="btn btn-primary" id="eventCreateBtn">
                <svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                Create event
            </button>
        </div>

        <div class="calendar-container">
            <!-- Toolbar -->
            <div class="calendar-header">
                <div class="calendar-nav">
                    <span class="calendar-title" id="calTitle">${titleText()}</span>
                    <button class="btn btn-secondary btn-sm" id="calPrev" aria-label="Previous">
                        <svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg>
                    </button>
                    <button class="btn btn-secondary btn-sm" id="calToday">Today</button>
                    <button class="btn btn-secondary btn-sm" id="calNext" aria-label="Next">
                        <svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>
                    </button>
                </div>
                <div class="calendar-views" id="calViews">
                    <button class="filter-tab ${view === 'week' ? 'active' : ''}" data-view="week">Week</button>
                    <button class="filter-tab ${view === 'month' ? 'active' : ''}" data-view="month">Month</button>
                </div>
            </div>

            ${view === 'week' ? renderWeek(isThisWeek) : renderMonth()}
        </div>
    `;
}

function titleText() {
    if (view === 'month') {
        return monthCursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }
    const end = new Date(weekStart);
    end.setDate(end.getDate() + 4); // Friday
    const fmt = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `${fmt(weekStart)} – ${fmt(end)}, ${weekStart.getFullYear()}`;
}

function countToday() {
    const todayIso = isoDate(new Date());
    return Storage.load('events').filter(e => e.date === todayIso).length;
}

/* ---------- Week view ---------- */
function renderWeek(isThisWeek) {
    const days = Array.from({ length: 5 }, (_, i) => {
        const d = new Date(weekStart);
        d.setDate(d.getDate() + i);
        return d;
    });
    const today = new Date();

    return `
        <div class="calendar-grid-container">
            <!-- Left rail: today + tasks -->
            <div class="calendar-sidebar">
                <div>
                    <h3 class="calendar-sidebar-title">Agenda <span class="sidebar-sub">${days[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} week</span></h3>
                    <div class="calendar-events-list">
                        ${renderAgenda(days)}
                    </div>
                </div>

                <div class="calendar-filters">
                    <h4 class="filter-title">Tasks <span class="sidebar-sub" id="taskSummary"></span></h4>
                    <div id="taskGroups">${renderTasks()}</div>
                </div>
            </div>

            <!-- Week grid -->
            <div class="calendar-main">
                <div class="week-head">
                    <div class="week-head-cell"></div>
                    ${days.map(d => {
                        const isToday = isThisWeek && isSameDay(d, today);
                        return `
                            <div class="week-head-cell ${isToday ? 'today' : ''}">
                                <span class="day-num">${String(d.getDate()).padStart(2, '0')}</span>${d.toLocaleDateString('en-US', { weekday: 'short' })}
                            </div>
                        `;
                    }).join('')}
                </div>
                <div class="week-scroll">
                    <div class="week-grid">
                        <div class="week-gutter">
                            ${HOURS.map(h => `<div class="gutter-cell"><span>${fmtHour(h)}</span></div>`).join('')}
                        </div>
                        ${days.map((d, i) => renderDayColumn(d, isThisWeek && isSameDay(d, today), i)).join('')}
                    </div>
                </div>
            </div>
        </div>
    `;
}

function renderAgenda(days) {
    const events = Storage.load('events')
        .filter(e => days.some(d => isoDate(d) === e.date))
        .sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start);
    if (!events.length) {
        return `<div class="empty-state" style="padding:24px 8px;"><div class="es-title">No events this week</div></div>`;
    }
    return events.slice(0, 8).map(ev => `
        <div class="event-list-item" data-event-id="${ev.id}" role="button" tabindex="0">
            <div class="event-time">${fmtHour(ev.start).replace(' ', '')}</div>
            <div class="event-details">
                <div class="event-title">${esc(ev.title)}</div>
                <div class="event-meta"><span>${new Date(ev.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' })} · ${fmtHour(ev.start)} – ${fmtHour(ev.end)}</span></div>
            </div>
        </div>
    `).join('');
}

function renderDayColumn(date, isToday) {
    const dateIso = isoDate(date);
    const events = Storage.load('events').filter(e => e.date === dateIso);
    return `
        <div class="week-col ${isToday ? 'today-col' : ''}" data-date="${dateIso}">
            ${HOURS.map(h => `<div class="week-cell" data-hour="${h}" title="Click to add an event at ${fmtHour(h)}"></div>`).join('')}
            ${events.map(e => {
                // Clamp to the visible 9–17 window
                const start = Math.max(e.start, HOURS[0]);
                const end = Math.min(e.end, HOURS[HOURS.length - 1] + 1);
                const top = (start - HOURS[0]) * ROW_H;
                const height = Math.max(28, (end - start) * ROW_H - 4);
                return `
                    <div class="week-event ev-${e.type}" data-event-id="${e.id}" style="top: ${top}px; height: ${height}px;" role="button" tabindex="0">
                        <span class="ev-title">${esc(e.title)}</span>
                        <span class="ev-time">${fmtHour(e.start)} – ${fmtHour(e.end)}</span>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

/* ---------- Month view ---------- */
function renderMonth() {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const first = new Date(year, month, 1);
    const start = mondayOf(first);
    const today = new Date();
    const weeks = [];
    for (let w = 0; w < 6; w++) {
        const row = [];
        for (let d = 0; d < 7; d++) {
            const date = new Date(start);
            date.setDate(start.getDate() + w * 7 + d);
            row.push(date);
        }
        weeks.push(row);
        if (row[6].getMonth() !== month && w >= 4) break;
    }

    return `
        <div style="padding:20px;overflow-x:auto;">
            <div style="min-width:640px;">
                <div style="display:grid;grid-template-columns:repeat(7,1fr);border-bottom:1px solid var(--line);">
                    ${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d => `
                        <div style="padding:8px;text-align:center;font-size:12.5px;color:var(--ink-3);font-weight:500;">${d}</div>
                    `).join('')}
                </div>
                ${weeks.map(row => `
                    <div style="display:grid;grid-template-columns:repeat(7,1fr);border-bottom:1px solid var(--hairline);">
                        ${row.map(date => {
                            const inMonth = date.getMonth() === month;
                            const isToday = isSameDay(date, today);
                            const dayEvents = Storage.load('events').filter(e => e.date === isoDate(date));
                            return `
                                <div style="min-height:96px;padding:6px;border-left:1px solid var(--hairline);${inMonth ? '' : 'opacity:0.38;'}${isToday ? 'background:color-mix(in srgb, var(--accent-soft) 45%, var(--surface));' : ''}" data-month-day="${isoDate(date)}">
                                    <div style="font-family:var(--mono);font-size:12px;color:${isToday ? 'var(--accent)' : 'var(--ink-3)'};font-weight:${isToday ? '600' : '400'};margin-bottom:4px;">${date.getDate()}</div>
                                    ${dayEvents.slice(0, 3).map(e => `
                                        <div class="week-event ev-${e.type}" data-event-id="${e.id}" style="position:static;height:auto;margin-bottom:3px;padding:2px 6px;font-size:11px;">
                                            <span class="ev-title" style="font-size:11px;">${esc(e.title)}</span>
                                        </div>
                                    `).join('')}
                                    ${dayEvents.length > 3 ? `<div style="font-size:11px;color:var(--ink-3);">+${dayEvents.length - 3} more</div>` : ''}
                                </div>
                            `;
                        }).join('')}
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

/* ---------- Tasks rail (persistent) ---------- */
const TASK_GROUPS = ['This week', 'Team tasks', 'Books to read'];

function renderTasks() {
    const tasks = Storage.load('tasks');
    return TASK_GROUPS.map(groupName => {
        const group = tasks.filter(t => t.group === groupName);
        const done = group.filter(t => t.done).length;
        return `
            <div class="task-group" data-group="${esc(groupName)}">
                <div class="task-group-header">
                    <span class="task-dot" style="background: ${groupDot(groupName)}"></span>
                    ${groupName}
                    <span class="task-count">${done}/${group.length}</span>
                    <button class="icon-btn" data-add-task="${esc(groupName)}" title="Add task to ${esc(groupName)}" style="width:22px;height:22px;margin-left:4px;">
                        <svg viewBox="0 0 24 24" style="width:12px;height:12px;"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                    </button>
                </div>
                ${group.map(item => `
                    <div class="task-item ${item.done ? 'done' : ''}" data-task-id="${item.id}" role="checkbox" aria-checked="${item.done}" tabindex="0">
                        <span class="task-check"><svg viewBox="0 0 24 24"><path d="m5 13 4 4L19 7"/></svg></span>
                        <span class="task-label">${esc(item.label)}</span>
                        <button class="icon-btn" data-del-task="${item.id}" title="Delete task" style="width:20px;height:20px;margin-left:auto;opacity:0;">
                            <svg viewBox="0 0 24 24" style="width:11px;height:11px;"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                        </button>
                    </div>
                `).join('')}
            </div>
        `;
    }).join('');
}

function groupDot(name) {
    return { 'This week': 'var(--positive)', 'Team tasks': 'var(--accent)', 'Books to read': 'var(--warning)' }[name] || 'var(--ink-3)';
}

function refreshTaskSummary() {
    const tasks = Storage.load('tasks');
    const done = tasks.filter(t => t.done).length;
    const el = document.getElementById('taskSummary');
    if (el) el.textContent = `${done}/${tasks.length} done`;
}

/* ---------- Event form (create/edit) ---------- */
function openEventForm(event = null, presetDate = null, presetHour = null) {
    const fields = `
        ${FormUtils.field({ name: 'title', label: 'Title', required: true, value: event?.title || '' })}
        <div class="form-row">
            ${FormUtils.field({ name: 'date', label: 'Date', type: 'date', required: true, value: event?.date || presetDate || isoDate(new Date()), half: true })}
            ${FormUtils.field({ name: 'type', label: 'Type', type: 'select', required: true, value: event?.type || 'blue', options: TYPE_OPTIONS, half: true })}
        </div>
        <div class="form-row">
            ${FormUtils.field({ name: 'startH', label: 'Starts (hour)', type: 'number', min: 0, max: 23, step: 1, required: true, value: event ? Math.floor(event.start) : (presetHour ?? 9), half: true, hint: '9 = 9 AM, 14 = 2 PM' })}
            ${FormUtils.field({ name: 'startM', label: 'Start minutes', type: 'number', min: 0, max: 59, step: 15, value: event ? Math.round((event.start % 1) * 60) : 0, half: true })}
        </div>
        <div class="form-row">
            ${FormUtils.field({ name: 'endH', label: 'Ends (hour)', type: 'number', min: 0, max: 23, step: 1, required: true, value: event ? Math.floor(event.end) : 10, half: true })}
            ${FormUtils.field({ name: 'endM', label: 'End minutes', type: 'number', min: 0, max: 59, step: 15, value: event ? Math.round((event.end % 1) * 60) : 0, half: true })}
        </div>
        ${FormUtils.field({ name: 'attendees', label: 'Attendees', value: event?.attendees || '', placeholder: 'SJ, MC' })}
        ${FormUtils.field({ name: 'location', label: 'Location', value: event?.location || '', placeholder: 'HQ, room 2' })}
        ${FormUtils.field({ name: 'description', label: 'Description', type: 'textarea', value: event?.description || '' })}
    `;

    Modal.form({
        title: event ? `Edit "${event.title}"` : 'Create event',
        fields,
        submitLabel: event ? 'Save changes' : 'Create event',
        onSubmit: (form) => {
            if (!FormUtils.validate(form)) return false;
            const d = FormUtils.getData(form);
            const start = Number(d.startH) + Number(d.startM || 0) / 60;
            const end = Number(d.endH) + Number(d.endM || 0) / 60;
            if (end <= start) {
                Toast.error('End time must be after start time');
                form.querySelector('[name="endH"]').classList.add('invalid');
                return false;
            }
            // Conflict check
            const conflict = Storage.load('events').find(e =>
                e.date === d.date && e.id !== event?.id && start < e.end && end > e.start
            );
            if (conflict) {
                Toast.warning(`Overlaps "${conflict.title}" (${fmtHour(conflict.start)} – ${fmtHour(conflict.end)})`);
            }
            const record = { ...d, start, end };
            if (event) {
                Storage.update('events', event.id, record);
                Toast.success(`Event "${record.title}" updated`);
            } else {
                Storage.create('events', { ...record, id: Storage.nextId('events', 'EVT') });
                Toast.success(`Event "${record.title}" created`);
            }
            // Jump the week view to the event's week so it is visible
            const dObj = new Date(d.date + 'T00:00:00');
            weekStart = mondayOf(dObj);
            monthCursor = dObj;
            window.erpApp.reload();
        },
    });
}

/* ---------- Event details ---------- */
function viewEvent(id) {
    const ev = Storage.load('events').find(e => e.id === id);
    if (!ev) return;
    const dateObj = new Date(ev.date + 'T00:00:00');
    Modal.detail({
        title: ev.title,
        content: `
            <div class="detail-grid">
                <div class="detail-item"><div class="di-label">Date</div><div class="di-value mono">${dateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</div></div>
                <div class="detail-item"><div class="di-label">Time</div><div class="di-value mono">${fmtHour(ev.start)} – ${fmtHour(ev.end)}</div></div>
                <div class="detail-item"><div class="di-label">Duration</div><div class="di-value">${fmtDuration(ev.end - ev.start)}</div></div>
                <div class="detail-item"><div class="di-label">Attendees</div><div class="di-value">${esc(ev.attendees || '—')}</div></div>
                <div class="detail-item"><div class="di-label">Location</div><div class="di-value">${esc(ev.location || '—')}</div></div>
            </div>
            ${ev.description ? `<h3>Description</h3><p>${esc(ev.description)}</p>` : ''}
        `,
        actions: [
            { label: 'Edit', primary: true, onClick: () => openEventForm(ev) },
            { label: 'Delete', danger: true, onClick: () => deleteEvent(id) },
        ],
    });
}

function fmtDuration(hours) {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return m ? `${h}h ${m}m` : `${h}h`;
}

function deleteEvent(id) {
    const ev = Storage.load('events').find(e => e.id === id);
    Modal.confirm({
        title: 'Delete event',
        message: `Delete "${ev?.title}"? This cannot be undone.`,
        confirmLabel: 'Delete',
        danger: true,
        onConfirm: () => {
            if (Storage.delete('events', id)) {
                Toast.success(`Event "${ev?.title}" deleted`);
                window.erpApp.reload();
            }
        },
    });
}

export function init() {
    // Create event
    document.getElementById('eventCreateBtn')?.addEventListener('click', () => openEventForm());

    // Navigation
    document.getElementById('calPrev')?.addEventListener('click', () => {
        if (view === 'week') {
            weekStart.setDate(weekStart.getDate() - 7);
        } else {
            monthCursor.setMonth(monthCursor.getMonth() - 1);
        }
        window.erpApp.reload();
    });
    document.getElementById('calNext')?.addEventListener('click', () => {
        if (view === 'week') {
            weekStart.setDate(weekStart.getDate() + 7);
        } else {
            monthCursor.setMonth(monthCursor.getMonth() + 1);
        }
        window.erpApp.reload();
    });
    document.getElementById('calToday')?.addEventListener('click', () => {
        const now = new Date();
        weekStart = mondayOf(now);
        monthCursor = now;
        window.erpApp.reload();
    });

    // View toggle
    document.querySelectorAll('#calViews [data-view]').forEach(btn => {
        btn.addEventListener('click', () => {
            view = btn.dataset.view;
            window.erpApp.reload();
        });
    });

    // Event clicks (week blocks, month blocks, agenda rows)
    document.addEventListener('click', onClickEvent);
    function onClickEvent(e) {
        // Only handle while calendar module is active
        if (window.erpApp?.currentModule !== 'calendar') return;
        const addBtn = e.target.closest('[data-add-task]');
        const delBtn = e.target.closest('[data-del-task]');
        const taskItem = e.target.closest('.task-item');
        const emptyCell = e.target.closest('.week-cell');
        const monthDay = e.target.closest('[data-month-day]');
        const eventBlock = e.target.closest('[data-event-id]');

        if (addBtn) { addTask(addBtn.dataset.addTask); return; }
        if (delBtn) {
            e.stopPropagation();
            const id = delBtn.dataset.delTask;
            Modal.confirm({
                title: 'Delete task',
                message: 'Remove this task from the list?',
                confirmLabel: 'Remove',
                danger: true,
                onConfirm: () => {
                    Storage.delete('tasks', id);
                    Toast.success('Task removed');
                    window.erpApp.reload();
                },
            });
            return;
        }
        if (taskItem && !delBtn) {
            const id = taskItem.dataset.taskId;
            const tasks = Storage.load('tasks');
            const task = tasks.find(t => t.id === id);
            if (task) {
                Storage.update('tasks', id, { done: !task.done });
                taskItem.classList.toggle('done');
                taskItem.setAttribute('aria-checked', String(!task.done));
                const group = taskItem.closest('.task-group');
                if (group) {
                    const done = Storage.load('tasks').filter(t => t.group === group.dataset.group && t.done).length;
                    const total = Storage.load('tasks').filter(t => t.group === group.dataset.group).length;
                    group.querySelector('.task-count').textContent = `${done}/${total}`;
                }
                refreshTaskSummary();
            }
            return;
        }
        if (eventBlock) { viewEvent(eventBlock.dataset.eventId); return; }
        if (emptyCell) {
            // Click an empty cell → prefill create form with that date/hour
            const col = emptyCell.closest('.week-col');
            const date = col?.dataset.date;
            openEventForm(null, date, parseInt(emptyCell.dataset.hour, 10));
            return;
        }
        if (monthDay && e.target === monthDay || (monthDay && !e.target.closest('[data-event-id]') && e.target === monthDay.querySelector('div'))) {
            // Clicking the day number area in month view
            if (e.target.style.fontFamily) openEventForm(null, monthDay.dataset.monthDay, 9);
            return;
        }
    }

    // Show task summary on first render
    refreshTaskSummary();
}

function addTask(group) {
    Modal.form({
        title: `Add task to "${group}"`,
        fields: FormUtils.field({ name: 'label', label: 'Task', required: true, placeholder: 'What needs doing?' }),
        submitLabel: 'Add task',
        onSubmit: (form) => {
            if (!FormUtils.validate(form)) return false;
            const { label } = FormUtils.getData(form);
            Storage.create('tasks', { id: Storage.nextId('tasks', 'TSK'), label, group, done: false });
            Toast.success('Task added');
            window.erpApp.reload();
        },
    });
}
