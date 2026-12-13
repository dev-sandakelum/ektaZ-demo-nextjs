'use client';

// Tasks view — React port of js/modules/tasks.js: kanban with drag & drop,
// list view, priorities, assignees.

import { useMemo, useState } from 'react';
import { useCollection, useModal } from '@/components/modules/hooks';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { initials } from '@/lib/format';
import { Field, collector } from '@/components/ui/Field';
import {
    PageHeader, Btn, KpiGrid, FiltersBar, SearchBox, TableContainer, DataTable,
    Segmented, StatusBadge, PriorityTag, DetailGrid, DetailItem,
} from '@/components/ui/primitives';

const COLUMNS = [
    { key: 'todo', label: 'To do' },
    { key: 'inprogress', label: 'In progress' },
    { key: 'done', label: 'Done' },
];
const PRIORITIES = ['Urgent', 'High', 'Medium', 'Low'];
const PRIORITY_CLASS = { Urgent: 'Urgent', High: 'High', Medium: 'Medium', Low: 'Low' };

export default function TasksView() {
    const modal = useModal();
    const tasks = useCollection('boardTasks');
    const employees = useCollection('employees');
    const [view, setView] = useState('kanban');
    const [query, setQuery] = useState('');
    const [colFilter, setColFilter] = useState('all');
    const [draggedId, setDraggedId] = useState(null);
    const [dragOver, setDragOver] = useState(null);

    const done = tasks.filter((t) => t.column === 'done').length;

    const visibleList = useMemo(() => {
        const sorted = [...tasks].sort((a, b) => {
            const colOrder = { todo: 0, inprogress: 1, done: 2 };
            return colOrder[a.column] - colOrder[b.column] || PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority);
        });
        let list = sorted;
        if (colFilter !== 'all') list = list.filter((t) => t.column === colFilter);
        if (query) {
            const q = query.toLowerCase();
            list = list.filter((t) => `${t.title} ${t.description} ${t.assignee}`.toLowerCase().includes(q));
        }
        return list;
    }, [tasks, colFilter, query]);

    const drop = (column) => {
        setDragOver(null);
        const task = tasks.find((t) => t.id === draggedId);
        if (task && task.column !== column) {
            Store.update('boardTasks', draggedId, { column });
            Toast.success(`"${task.title}" → ${COLUMNS.find((c) => c.key === column)?.label}`);
        }
        setDraggedId(null);
    };

    const openTaskForm = (task = null) => {
        const form = collector({
            title: task?.title || '',
            description: task?.description || '',
            column: task?.column || 'todo',
            priority: task?.priority || 'Medium',
            assigneeName: employees.some((e) => initials(e.name) === task?.assignee)
                ? employees.find((e) => initials(e.name) === task.assignee).name
                : '',
            due: task?.due || '',
        });
        const assignees = employees.length ? employees.map((e) => e.name) : ['John Smith'];
        modal.form({
            title: task ? `Edit "${task.title}"` : 'Add task',
            submitLabel: task ? 'Save changes' : 'Add task',
            children: (
                <>
                    <Field name="title" label="Task title" required {...form.bind('title')} />
                    <Field name="description" label="Description" type="textarea" {...form.bind('description')} />
                    <div className="form-row">
                        <Field name="column" label="Status" type="select" required options={COLUMNS.map((c) => ({ value: c.key, label: c.label }))} {...form.bind('column')} half />
                        <Field name="priority" label="Priority" type="select" required options={PRIORITIES} {...form.bind('priority')} half />
                    </div>
                    <div className="form-row">
                        <Field name="assigneeName" label="Assignee" type="select" required options={assignees} {...form.bind('assigneeName')} half />
                        <Field name="due" label="Due date" type="date" required {...form.bind('due')} half />
                    </div>
                </>
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.title || !v.assigneeName || !v.due) { Toast.error('Fill in the required fields'); return false; }
                const record = {
                    title: v.title, description: v.description, column: v.column,
                    priority: v.priority, assignee: initials(v.assigneeName), due: v.due,
                };
                if (task) {
                    Store.update('boardTasks', task.id, record);
                    Toast.success('Task updated');
                } else {
                    Store.create('boardTasks', { ...record, id: Store.nextId('boardTasks', 'KB') });
                    Toast.success(`Task "${record.title}" added`);
                }
            },
        });
    };

    const viewTask = (id) => {
        const task = tasks.find((t) => t.id === id);
        if (!task) return;
        modal.detail({
            title: task.title,
            content: (
                <>
                    <DetailGrid>
                        <DetailItem label="Status">{COLUMNS.find((c) => c.key === task.column)?.label}</DetailItem>
                        <DetailItem label="Priority"><PriorityTag label={task.priority} tone={PRIORITY_CLASS[task.priority]} /></DetailItem>
                        <DetailItem label="Assignee">{task.assignee}</DetailItem>
                        <DetailItem label="Due"><span className="mono">{task.due}</span></DetailItem>
                    </DetailGrid>
                    {task.description ? <><h3>Description</h3><p>{task.description}</p></> : null}
                </>
            ),
            actions: [
                { label: 'Edit', primary: true, onClick: () => openTaskForm(task) },
                {
                    label: 'Delete', danger: true,
                    onClick: () => modal.confirm({
                        title: 'Delete task',
                        message: `Delete "${task.title}"?`,
                        confirmLabel: 'Delete',
                        danger: true,
                        onConfirm: () => { Store.delete('boardTasks', task.id); Toast.success('Task deleted'); },
                    }),
                },
            ],
        });
    };

    return (
        <>
            <PageHeader title="Tasks" description={`${done}/${tasks.length} tasks completed`}>
                <Segmented
                    id="taskViewToggle"
                    options={[{ value: 'kanban', label: 'Board' }, { value: 'list', label: 'List' }]}
                    value={view}
                    onChange={setView}
                />
                <Btn variant="primary" icon="plus" onClick={() => openTaskForm()}>Add task</Btn>
            </PageHeader>

            {view === 'kanban' ? (
                <div className="kanban-board" id="taskBoard">
                    {COLUMNS.map((col) => {
                        const colTasks = tasks
                            .filter((t) => t.column === col.key)
                            .sort((a, b) => PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority));
                        return (
                            <div
                                className={`kanban-col${dragOver === col.key ? ' drag-over' : ''}`}
                                data-column={col.key}
                                key={col.key}
                                onDragOver={(e) => { e.preventDefault(); setDragOver(col.key); }}
                                onDragLeave={() => setDragOver((s) => (s === col.key ? null : s))}
                                onDrop={(e) => { e.preventDefault(); drop(col.key); }}
                            >
                                <div className="kanban-col-header">
                                    <span className="kanban-col-title">{col.label}</span>
                                    <span className="kanban-count">{colTasks.length}</span>
                                </div>
                                {colTasks.map((task) => (
                                    <div
                                        className={`kanban-card${draggedId === task.id ? ' dragging' : ''}`}
                                        draggable
                                        data-task-id={task.id}
                                        role="button"
                                        tabIndex={0}
                                        key={task.id}
                                        onDragStart={() => setDraggedId(task.id)}
                                        onDragEnd={() => { setDraggedId(null); setDragOver(null); }}
                                        onClick={() => viewTask(task.id)}
                                        onKeyDown={(e) => { if (e.key === 'Enter') viewTask(task.id); }}
                                    >
                                        <div className="kanban-card-title">{task.title}</div>
                                        {task.description ? (
                                            <div style={{ fontSize: 12, color: 'var(--ink-3)', marginBottom: 8, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{task.description}</div>
                                        ) : null}
                                        <div className="kanban-card-meta">
                                            <PriorityTag label={task.priority} tone={PRIORITY_CLASS[task.priority]} />
                                            <span className="mono" style={{ fontSize: '11.5px', color: 'var(--ink-3)' }}>{task.due}</span>
                                        </div>
                                        <div className="kanban-card-foot">
                                            <span className="team-avatar-sm" style={{ width: 22, height: 22, fontSize: 11 }}>{task.assignee}</span>
                                            <span style={{ marginLeft: 'auto', color: 'var(--ink-3)' }}>assigned</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        );
                    })}
                </div>
            ) : (
                <>
                    <FiltersBar
                        active={colFilter}
                        onTab={setColFilter}
                        tabs={[{ key: 'all', label: 'All tasks' }, ...COLUMNS.map((c) => ({ key: c.key, label: c.label }))]}
                    >
                        <SearchBox placeholder="Search tasks" value={query} onChange={setQuery} />
                    </FiltersBar>
                    <TableContainer id="taskListTable">
                        <DataTable head={[
                            { label: 'Task' }, { label: 'Priority' }, { label: 'Assignee' }, { label: 'Due' }, { label: 'Status' }, { label: '' },
                        ]}>
                            {visibleList.map((t) => (
                                <tr key={t.id} data-task-id={t.id} style={{ cursor: 'pointer' }} onClick={() => viewTask(t.id)}>
                                    <td>
                                        <div className="table-primary">{t.title}</div>
                                        {t.description ? <div className="table-secondary" style={{ marginTop: 2 }}>{t.description}</div> : null}
                                    </td>
                                    <td><PriorityTag label={t.priority} tone={PRIORITY_CLASS[t.priority]} /></td>
                                    <td>
                                        <div className="table-cell-with-avatar">
                                            <span className="team-avatar-sm">{t.assignee}</span>
                                            <span>{t.assignee}</span>
                                        </div>
                                    </td>
                                    <td className="table-secondary mono">{t.due}</td>
                                    <td><StatusBadge status={COLUMNS.find((c) => c.key === t.column)?.label} tone={t.column === 'done' ? 'success' : t.column === 'inprogress' ? 'info' : 'neutral'} /></td>
                                    <td onClick={(e) => e.stopPropagation()}>
                                        <div className="table-actions">
                                            <Btn size="sm" variant="secondary" onClick={() => viewTask(t.id)}>View</Btn>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </DataTable>
                    </TableContainer>
                </>
            )}
        </>
    );
}
