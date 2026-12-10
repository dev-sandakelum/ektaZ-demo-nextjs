'use client';

// Projects view — multi-view module inspired by the maydin.co reference:
// Board (kanban by stage with drag & drop), List (grouped table rows) and
// Timeline (Gantt with a "today" marker). Extends the original card view
// with progress rings, priority badges, avatar stacks and view persistence.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useCollection, useModal } from '@/components/modules/hooks';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { exportCSV } from '@/lib/csv';
import { fmtDate, fmtDateFull, initials } from '@/lib/format';
import { Field, collector } from '@/components/ui/Field';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import {
    PageHeader, Btn, IconBtn, KpiGrid, KpiCard, FiltersBar, SearchBox, SelectInput,
    EmptyState, StatusBadge, PriorityTag, DetailGrid, DetailItem, DetailList, DetailRow,
    TeamAvatar,
} from '@/components/ui/primitives';

const STATUS_TONE = { 'In progress': 'info', Planning: 'warning', Completed: 'success', Archived: 'neutral' };
const VIEW_STORAGE_KEY = 'ektaz.projects.view';
const VIEWS = ['board', 'list', 'timeline'];
const TODAY = new Date('2026-12-10T00:00:00');

/** Preferred view from localStorage; matches the server default on first paint. */
function initialView() {
    if (typeof window === 'undefined') return 'board';
    try {
        const saved = window.localStorage.getItem(VIEW_STORAGE_KEY);
        if (VIEWS.includes(saved)) return saved;
    } catch { /* storage unavailable */ }
    return 'board';
}
const STAGES = [
    { key: 'Planning', label: 'To do' },
    { key: 'In progress', label: 'In progress' },
    { key: 'Completed', label: 'Done' },
];

export default function ProjectsView() {
    const modal = useModal();
    const allProjects = useCollection('projects');
    const customers = useCollection('customers');
    const employees = useCollection('employees');
    const [tab, setTab] = useState('all');
    const [query, setQuery] = useState('');
    const [client, setClient] = useState('all');
    const [view, setView] = useState('board');

    // Sync the persisted view after mount — the first client paint matches the
    // server (board), then the saved preference takes over without a mismatch.
    // Scheduling on a microtask/timeout keeps React's lint happy and matches
    // how the reference app restores state after first paint.
    useEffect(() => {
        const id = requestAnimationFrame(() => {
            const saved = initialView();
            setView((cur) => (cur === saved ? cur : saved));
        });
        return () => cancelAnimationFrame(id);
    }, []);
    const changeView = (next) => {
        setView(next);
        try { window.localStorage.setItem(VIEW_STORAGE_KEY, next); } catch { /* ignore */ }
    };

    const projects = allProjects.filter((p) => p.status !== 'Archived');
    const archived = allProjects.filter((p) => p.status === 'Archived');
    const totalBudget = projects.reduce((s, p) => s + p.budget, 0);
    const totalSpent = projects.reduce((s, p) => s + p.spent, 0);
    const avgProgress = projects.length ? projects.reduce((s, p) => s + p.progress, 0) / projects.length : 0;

    const visible = useMemo(() => {
        let list = projects;
        if (tab !== 'all') list = list.filter((p) => p.status.toLowerCase() === tab);
        if (client !== 'all') list = list.filter((p) => p.client === client);
        if (query) {
            const q = query.toLowerCase();
            list = list.filter((p) => `${p.name} ${p.client}`.toLowerCase().includes(q));
        }
        return list;
    }, [projects, tab, client, query]);

    const clientOptions = customers.length ? customers.map((c) => c.name) : ['Acme Corp', 'TechStart'];

    const openProjectForm = (project = null) => {
        const form = collector({
            name: project?.name || '',
            client: project?.client || '',
            status: project?.status || 'Planning',
            priority: project?.priority || 'Medium',
            dueDate: project?.dueDate || '',
            startDate: project?.startDate || '',
            budget: project?.budget ?? '',
            spent: project?.spent ?? 0,
            description: project?.description || '',
            progress: project?.progress ?? 0,
        });
        const team0 = new Set(project?.team || []);
        modal.form({
            title: project ? `Edit ${project.name}` : 'New project',
            submitLabel: project ? 'Save changes' : 'Create project',
            children: (
                <ProjectFormFields
                    form={form}
                    clientOptions={clientOptions}
                    employees={employees}
                    team0={team0}
                    progress0={form.values.progress}
                />
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.name || !v.client || !v.dueDate || !v.budget) { Toast.error('Fill in the required fields'); return false; }
                if (Number(v.budget) <= 0) { Toast.error('Budget must be greater than zero'); return false; }
                if (v.startDate && v.dueDate && v.startDate > v.dueDate) { Toast.error('Start date must be before the due date'); return false; }
                const team = [...team0];
                const record = {
                    name: v.name, client: v.client, status: v.status, priority: v.priority,
                    dueDate: v.dueDate, startDate: v.startDate, budget: Number(v.budget), spent: Number(v.spent || 0),
                    description: v.description, progress: Number(v.progress || 0), team,
                };
                if (project) {
                    Store.update('projects', project.id, record);
                    Toast.success(`Project ${record.name} updated`);
                } else {
                    Store.create('projects', { ...record, id: Store.nextId('projects', 'PRJ') });
                    Toast.success(`Project ${record.name} created`);
                }
            },
        });
    };

    const viewProject = (id) => {
        const p = allProjects.find((x) => x.id === id);
        if (!p) return;
        const overBudget = p.spent > p.budget;
        modal.detail({
            title: p.name,
            wide: true,
            content: (
                <>
                    <DetailGrid>
                        <DetailItem label="Client">{p.client}</DetailItem>
                        <DetailItem label="Status"><StatusBadge status={p.status} tone={STATUS_TONE[p.status]} /></DetailItem>
                        <DetailItem label="Due"><span className="mono">{fmtDateFull(p.dueDate)}</span></DetailItem>
                        <DetailItem label="Priority"><PriorityTag label={p.priority} tone={p.priority} /></DetailItem>
                    </DetailGrid>
                    <h3>Progress</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <ProgressRing value={p.progress} size={44} />
                        <span className="mono" style={{ color: 'var(--ink-2)' }}>{p.progress}% complete</span>
                    </div>
                    <h3>Budget</h3>
                    <DetailList>
                        <DetailRow label="Allocated"><span className="mono">${Number(p.budget).toLocaleString('en-US')}</span></DetailRow>
                        <DetailRow label="Spent"><span className="mono" style={overBudget ? { color: 'var(--negative)' } : undefined}>${Number(p.spent).toLocaleString('en-US')}</span></DetailRow>
                        <DetailRow label="Remaining"><span className="mono">${(p.budget - p.spent).toLocaleString('en-US')}</span></DetailRow>
                        <DetailRow label="Utilization">{((p.spent / p.budget) * 100).toFixed(0)}%</DetailRow>
                    </DetailList>
                    {overBudget ? <p style={{ color: 'var(--negative)', fontWeight: 600, marginTop: 8 }}>Over budget by ${(p.spent - p.budget).toLocaleString('en-US')}</p> : null}
                    <h3>Team</h3>
                    <div className="team-avatars" style={{ marginBottom: 4 }}>
                        {(p.team || []).length
                            ? p.team.map((m) => <TeamAvatar key={m} title={m}>{m}</TeamAvatar>)
                            : <span style={{ color: 'var(--ink-3)' }}>No members assigned</span>}
                    </div>
                    {p.description ? <><h3>Description</h3><p>{p.description}</p></> : null}
                </>
            ),
            actions: [
                { label: 'Update progress', onClick: () => openProgressModal(p) },
                { label: 'Edit', primary: true, onClick: () => openProjectForm(p) },
                { label: 'Delete', danger: true, onClick: () => deleteProject(id) },
            ],
        });
    };

    const openProgressModal = (project) => {
        const form = collector({ progress: project.progress, spent: project.spent });
        modal.form({
            title: `Update ${project.name}`,
            submitLabel: 'Save',
            children: (
                <ProgressFields form={form} progress0={project.progress} />
            ),
            onSubmit: () => {
                Store.update('projects', project.id, { progress: Number(form.values.progress), spent: Number(form.values.spent || 0) });
                Toast.success(`${project.name} → ${form.values.progress}% complete`);
            },
        });
    };

    const deleteProject = (id) => {
        const p = allProjects.find((x) => x.id === id);
        modal.confirm({
            title: 'Delete project',
            message: `Permanently delete "${p?.name}"? Consider archiving instead to keep the history.`,
            confirmLabel: 'Delete forever',
            danger: true,
            onConfirm: () => {
                if (Store.delete('projects', id)) Toast.success(`Project "${p?.name}" deleted`);
            },
        });
    };

    const archiveProject = (id) => {
        const p = allProjects.find((x) => x.id === id);
        Store.update('projects', id, { status: 'Archived' });
        Toast.success(`"${p?.name}" archived`);
    };

    const showArchive = () => {
        modal.detail({
            title: `Archived projects (${archived.length})`,
            content: (
                <div className="detail-list">
                    {archived.length ? archived.map((p) => (
                        <div className="detail-row" key={p.id}>
                            <span className="dr-label">{p.name} · {p.client}</span>
                            <Btn size="sm" onClick={() => {
                                Store.update('projects', p.id, { status: 'Completed' });
                                Toast.success('Project restored');
                            }}>Restore</Btn>
                        </div>
                    )) : <p>No archived projects.</p>}
                </div>
            ),
        });
    };

    // Kanban: move a project between stages by drag & drop or menu.
    const moveToStage = (projectId, stage) => {
        const p = allProjects.find((x) => x.id === projectId);
        if (!p || p.status === stage) return;
        const patch = { status: stage };
        if (stage === 'Completed') patch.progress = 100;
        Store.update('projects', projectId, patch);
        Toast.success(`${p.name} moved to ${STAGES.find((s) => s.key === stage)?.label || stage}`);
    };

    const projectActions = (project) => ([
        { label: 'View details', icon: 'eye', onClick: () => viewProject(project.id) },
        { label: 'Edit project', icon: 'edit', onClick: () => openProjectForm(project) },
        {
            label: 'Duplicate project', icon: 'copy',
            onClick: () => {
                Store.create('projects', {
                    ...project, id: Store.nextId('projects', 'PRJ'),
                    name: `${project.name} (copy)`, progress: 0, spent: 0, status: 'Planning',
                });
                Toast.success(`Project duplicated as "${project.name} (copy)"`);
            },
        },
        '-',
        {
            label: 'Export report', icon: 'download',
            onClick: () => { exportCSV([project], `${project.id}-report.csv`); Toast.success(`${project.name} report exported`); },
        },
        { label: 'Archive project', icon: 'archive', onClick: () => archiveProject(project.id) },
        '-',
        { label: 'Delete project', icon: 'trash', danger: true, onClick: () => deleteProject(project.id) },
    ]);

    return (
        <>
            <PageHeader title="Projects" description={`Plan, track, and collaborate across teams — ${projects.length} ${projects.length === 1 ? 'project' : 'projects'} across ${new Set(projects.map((p) => p.status)).size} stages`}>
                {archived.length ? <Btn variant="secondary" onClick={showArchive}>Archive ({archived.length})</Btn> : null}
                <Btn variant="primary" icon="plus" onClick={() => openProjectForm()}>New project</Btn>
            </PageHeader>

            <KpiGrid>
                <KpiCard label="Active projects" value={projects.filter((p) => p.status === 'In progress').length} change={`${projects.length} not archived`} />
                <KpiCard label="Average progress" value={`${avgProgress.toFixed(0)}%`} change="on track" />
                <KpiCard label="Budget" value={`$${(totalBudget / 1000).toFixed(0)}K`} change={`$${(totalSpent / 1000).toFixed(0)}K spent · ${totalBudget ? ((totalSpent / totalBudget) * 100).toFixed(0) : 0}%`} />
                <KpiCard label="Team members" value={new Set(projects.flatMap((p) => p.team || [])).size} change="across all projects" />
            </KpiGrid>

            <FiltersBar
                active={tab}
                onTab={setTab}
                tabs={[
                    { key: 'all', label: 'All projects', count: projects.length },
                    { key: 'in progress', label: 'In progress', count: projects.filter((p) => p.status === 'In progress').length },
                    { key: 'planning', label: 'Planning', count: projects.filter((p) => p.status === 'Planning').length },
                    { key: 'completed', label: 'Completed', count: projects.filter((p) => p.status === 'Completed').length },
                ]}
            >
                <SearchBox placeholder="Search projects" value={query} onChange={setQuery} />
                <SelectInput value={client} onChange={setClient} ariaLabel="Client filter">
                    <option value="all">All clients</option>
                    {[...new Set(allProjects.map((p) => p.client))].map((c) => <option key={c} value={c}>{c}</option>)}
                </SelectInput>
                <div className="segmented" id="projectViewToggle" role="tablist" aria-label="Project view">
                    {[['board', 'Board'], ['list', 'List'], ['timeline', 'Timeline']].map(([key, label]) => (
                        <button
                            key={key}
                            type="button"
                            role="tab"
                            aria-selected={view === key}
                            className={view === key ? 'active' : ''}
                            onClick={() => changeView(key)}
                        >{label}</button>
                    ))}
                </div>
            </FiltersBar>

            {!visible.length ? (
                <EmptyState title="No projects match" text="Try clearing the search or filters, or create a new project." />
            ) : view === 'board' ? (
                <BoardView projects={visible} onMove={moveToStage} onOpen={viewProject} onProgress={openProgressModal} actions={projectActions} />
            ) : view === 'list' ? (
                <ListView projects={visible} onOpen={viewProject} onProgress={openProgressModal} actions={projectActions} />
            ) : (
                <TimelineView projects={visible} onOpen={viewProject} onProgress={openProgressModal} actions={projectActions} />
            )}
        </>
    );
}

/* ---------------- Board (kanban) ---------------- */

function BoardView({ projects, onMove, onOpen, onEdit, onProgress, actions }) {
    const [dragging, setDragging] = useState(null);
    const [over, setOver] = useState(null);

    const onDragStart = (e, project) => {
        setDragging(project.id);
        e.dataTransfer.setData('text/plain', project.id);
        e.dataTransfer.effectAllowed = 'move';
    };
    const onDrop = (e, stage) => {
        e.preventDefault();
        setOver(null);
        setDragging(null);
        const id = e.dataTransfer.getData('text/plain') || dragging;
        if (id) onMove(id, stage);
    };

    return (
        <div className="kanban-board">
            {STAGES.map((stage) => {
                const items = projects.filter((p) => p.status === stage.key);
                return (
                    <div
                        key={stage.key}
                        className={`kanban-column${over === stage.key ? ' over' : ''}`}
                        onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setOver(stage.key); }}
                        onDragLeave={() => setOver((o) => (o === stage.key ? null : o))}
                        onDrop={(e) => onDrop(e, stage.key)}
                    >
                        <div className="kanban-column-head">
                            <span className="kanban-column-title">{stage.label}</span>
                            <span className="kanban-count">{items.length}</span>
                        </div>
                        {items.length ? items.map((p) => (
                            <div
                                key={p.id}
                                className={`project-card kanban-card${dragging === p.id ? ' dragging' : ''}`}
                                draggable
                                onDragStart={(e) => onDragStart(e, p)}
                                onDragEnd={() => setDragging(null)}
                            >
                                <ProjectCardBody project={p} onOpen={onOpen} onProgress={onProgress} actions={actions} />
                            </div>
                        )) : (
                            <div className="kanban-empty">Drop projects here</div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}

/* ---------------- List (grouped rows) ---------------- */

function ListView({ projects, onOpen, onProgress, actions }) {
    return (
        <div className="projects-list">
            {STAGES.map((stage) => {
                const items = projects.filter((p) => p.status === stage.key);
                if (!items.length) return null;
                return (
                    <div key={stage.key} className="project-group">
                        <div className="project-group-head">
                            <StatusBadge status={stage.label} tone={STATUS_TONE[stage.key] || 'neutral'} />
                            <span className="project-group-count">{items.length}</span>
                        </div>
                        {items.map((p) => (
                            <div key={p.id} className="project-row" onClick={() => onOpen(p.id)}>
                                <div className="project-row-main">
                                    <span className="project-row-name">{p.name}</span>
                                    <span className="project-row-client">{p.client}</span>
                                </div>
                                <PriorityTag label={p.priority} tone={p.priority} />
                                <div className="project-row-progress">
                                    <ProgressRing value={p.progress} size={34} />
                                </div>
                                <div className="project-row-team">
                                    {(p.team || []).map((m) => <TeamAvatar key={m} title={m}>{m}</TeamAvatar>)}
                                </div>
                                <span className="project-row-date mono">{fmtDateFull(p.dueDate)}</span>
                                <div className="project-row-actions" onClick={(e) => e.stopPropagation()}>
                                    <Btn size="sm" onClick={() => onProgress(p)}>Update progress</Btn>
                                    <DropdownMenu items={actions(p)}><IconBtn title="More options" icon="dots" /></DropdownMenu>
                                </div>
                            </div>
                        ))}
                    </div>
                );
            })}
        </div>
    );
}

/* ---------------- Timeline (Gantt) ---------------- */

const ZOOMS = { S: 16, M: 34, L: 56 };

function TimelineView({ projects, onOpen, onProgress, actions }) {
    const wrapRef = useRef(null);
    // 'fit' (default) scales day width so the whole range fits the viewport —
    // the reference app shows all bars at once; S/M/L are fixed overrides.
    const [zoom, setZoom] = useState('fit');
    const [fitWidth, setFitWidth] = useState(34); // SSR-safe default, measured after mount
    const colWidth = zoom === 'fit' ? fitWidth : ZOOMS[zoom];

    const parsed = projects.map((p) => {
        const due = new Date(`${p.dueDate}T00:00:00`);
        const start = p.startDate ? new Date(`${p.startDate}T00:00:00`)
            : new Date(due.getTime() - 14 * 86400000); // default 2-week bar
        return { ...p, start, due };
    });
    const { first, last, days, width } = useMemo(() => {
        const mn = parsed.reduce((m, p) => (p.start < m ? p.start : m), parsed[0].start);
        const mx = parsed.reduce((m, p) => (p.due > m ? p.due : m), parsed[0].due);
        const f = new Date(mn.getTime() - 7 * 86400000); // pad one week each side
        const l = new Date(mx.getTime() + 7 * 86400000);
        const d = Math.max(1, Math.round((l - f) / 86400000));
        return { first: f, last: l, days: d, width: d * colWidth };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- dates recompute is cheap; colWidth is the real input
    }, [projects, colWidth]);

    const pos = (d) => Math.round((d - first) / 86400000) * colWidth;
    const dayIndex = (d) => Math.round((d - first) / 86400000);

    // Date ticks: every Monday.
    const ticks = [];
    for (let i = 0; i <= days; i++) {
        const d = new Date(first.getTime() + i * 86400000);
        if (d.getDay() === 1) ticks.push({ date: d, left: i * colWidth });
    }
    // Month labels above the ticks.
    const months = [];
    for (let i = 0; i <= days; i++) {
        const d = new Date(first.getTime() + i * 86400000);
        if (d.getDate() === 1) months.push({ label: d.toLocaleDateString('en-US', { month: 'short' }), left: i * colWidth });
    }

    const rows = STAGES.flatMap((stage) => parsed
        .filter((p) => p.status === stage.key)
        .map((p) => ({ ...p, stage: stage.label })));

    const todayLeft = pos(TODAY);
    const showToday = TODAY >= first && TODAY <= last;

    // Scroll target: put "today" one third into the viewport, accounting for
    // the sticky label column so it is not hidden behind it.
    const headOffset = () => wrapRef.current?.querySelector('.gantt-row-head')?.offsetWidth || 206;
    const scrollTarget = () => {
        const wrap = wrapRef.current;
        if (!wrap) return 0;
        if (!(TODAY >= first && TODAY <= last)) return 0;
        return Math.max(0, todayLeft + headOffset() - Math.round(wrap.clientWidth / 3));
    };

    // Measure the viewport and pick a day width that fits the whole range.
    useEffect(() => {
        const wrap = wrapRef.current;
        if (!wrap) return;
        const head = wrap.querySelector('.gantt-row-head')?.offsetWidth || 206;
        const usable = wrap.clientWidth - head - 14;
        const w = Math.max(4, Math.min(56, Math.floor(usable / Math.max(1, days))));
        const raf = requestAnimationFrame(() => setFitWidth(w));
        return () => cancelAnimationFrame(raf);
    }, [days]);

    // On mount, zoom change or re-fit, jump (without animation) so "today"
    // sits in the left third of the viewport.
    useEffect(() => {
        const wrap = wrapRef.current;
        if (!wrap) return;
        wrap.style.scrollBehavior = 'auto';
        wrap.scrollLeft = scrollTarget();
        wrap.style.scrollBehavior = '';
        // eslint-disable-next-line react-hooks/exhaustive-deps -- todayLeft/first/last derive from projects+colWidth
    }, [colWidth, todayLeft, first, last]);

    const scrollToday = () => {
        const wrap = wrapRef.current;
        if (!wrap) return;
        wrap.scrollTo({ left: scrollTarget(), behavior: 'smooth' });
    };

    return (
        <div className="gantt-shell">
            <div className="gantt-toolbar">
                <Btn size="sm" variant="secondary" icon="clock" onClick={scrollToday}>Today</Btn>
                <div className="segmented" role="group" aria-label="Timeline zoom">
                    <button type="button" className={zoom === 'fit' ? 'active' : ''} onClick={() => setZoom('fit')}>Fit</button>
                    {Object.keys(ZOOMS).map((z) => (
                        <button key={z} type="button" className={zoom === z ? 'active' : ''} onClick={() => setZoom(z)}>{z}</button>
                    ))}
                </div>
            </div>
            <div className="gantt-wrap" ref={wrapRef}>
                <div className="gantt-inner" style={{ width }}>
                    <div className="gantt-months">
                        {months.map((m) => <span key={m.label + m.left} className="gantt-month" style={{ left: m.left }}>{m.label}</span>)}
                    </div>
                    <div className="gantt-ticks">
                        {ticks.map((t) => (
                            <span key={t.left} className="gantt-tick" style={{ left: t.left }}>
                                <i className="gantt-tick-date">{t.date.getDate()}</i>
                            </span>
                        ))}
                    </div>
                    <div className="gantt-rows">
                        {rows.map((p) => {
                            const left = pos(p.start);
                            const w = Math.max(colWidth, pos(p.due) - left + colWidth);
                            const isToday = dayIndex(TODAY) >= dayIndex(p.start) && dayIndex(TODAY) <= dayIndex(p.due) + 1 && p.status !== 'Completed';
                            return (
                                <div key={p.id} className="gantt-row">
                                    <div className="gantt-row-head">
                                        <span className="gantt-row-name" onClick={() => onOpen(p.id)}>{p.name}</span>
                                        <span className="gantt-row-meta">{p.stage}</span>
                                    </div>
                                    <div className="gantt-row-track">
                                        <div
                                            className={`gantt-bar${isToday ? ' today' : ''}${p.status === 'Completed' ? ' done' : ''}${p.status === 'Planning' ? ' planned' : ''}`}
                                            style={{ left, width: w }}
                                            onClick={() => onOpen(p.id)}
                                        >
                                            <span className="gantt-bar-fill" style={{ width: `${p.progress}%` }} />
                                            {/* Label pinned to the right (due) end: always in view
                                                because the auto-scroll keeps "today" on screen. */}
                                            <span className="gantt-bar-label">
                                                {p.status === 'Completed' ? 'Done · 100%' : `${p.progress}% · ${fmtDate(p.dueDate)}`}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                        {showToday ? <div className="gantt-today" style={{ left: todayLeft }} title="Today" /> : null}
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ---------------- shared card body (kanban cards) ---------------- */

function ProjectCardBody({ project, onOpen, onProgress, actions }) {
    const overBudget = project.spent > project.budget;
    return (
        <>
            <div className="project-header">
                <div>
                    <h3 className="project-name">{project.name}</h3>
                    <p className="project-client">{project.client}</p>
                    <div className="project-card-tags">
                        <PriorityTag label={project.priority} tone={project.priority} />
                    </div>
                </div>
                {/* Single progress indicator: the ring carries the value,
                    the old linear bar + standalone % text were redundant. */}
                <ProgressRing value={project.progress} size={40} />
            </div>
            <div className="project-details-grid">
                <div className="project-detail">
                    <div className="detail-label">Due</div>
                    <div className="detail-value mono">{fmtDateFull(project.dueDate)}</div>
                </div>
                <div className="project-detail">
                    <div className="detail-label">Budget</div>
                    <div className="detail-value mono">${Number(project.budget).toLocaleString('en-US')}</div>
                </div>
                <div className="project-detail">
                    <div className="detail-label">Spent</div>
                    <div className="detail-value mono" style={overBudget ? { color: 'var(--negative)' } : undefined}>${Number(project.spent).toLocaleString('en-US')}</div>
                </div>
                <div className="project-detail">
                    <div className="detail-label">Team</div>
                    <div className="detail-value">
                        <div className="team-avatars">
                            {(project.team || []).map((member) => (
                                <TeamAvatar key={member} title={member}>{member}</TeamAvatar>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
            <div className="project-actions">
                <Btn size="sm" onClick={() => onOpen(project.id)}>View</Btn>
                <Btn size="sm" onClick={() => onProgress(project)}>Progress</Btn>
                <DropdownMenu items={actions(project)}><IconBtn title="More options" icon="dots" /></DropdownMenu>
            </div>
        </>
    );
}

/* ---------------- progress ring (SVG, no deps) ---------------- */

function ProgressRing({ value, size = 36 }) {
    const r = (size - 6) / 2;
    const c = 2 * Math.PI * r;
    const dash = (Math.min(100, Math.max(0, value)) / 100) * c;
    return (
        <svg className="progress-ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${value}% complete`}>
            <circle cx={size / 2} cy={size / 2} r={r} className="progress-ring-bg" />
            <circle
                cx={size / 2} cy={size / 2} r={r}
                className="progress-ring-fill"
                strokeDasharray={`${dash} ${c - dash}`}
                strokeLinecap="round"
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
            <text x={size / 2} y={size / 2} className="progress-ring-text" dominantBaseline="central" textAnchor="middle">
                {value}%
            </text>
        </svg>
    );
}

/* ---------------- form fields (unchanged behavior + startDate) ---------------- */

function ProjectFormFields({ form, clientOptions, employees, team0, progress0 }) {
    const [progress, setProgress] = useState(progress0);
    const [team, setTeam] = useState(team0);
    return (
        <>
            <Field name="name" label="Project name" required {...form.bind('name')} />
            <Field name="client" label="Client" type="select" required options={clientOptions} {...form.bind('client')} />
            <div className="form-row">
                <Field name="status" label="Status" type="select" required options={['Planning', 'In progress', 'Completed']} {...form.bind('status')} half />
                <Field name="priority" label="Priority" type="select" options={['Low', 'Medium', 'High']} {...form.bind('priority')} half />
            </div>
            <div className="form-row">
                <Field name="startDate" label="Start date" type="date" hint="Used for the Timeline bars" {...form.bind('startDate')} half />
                <Field name="dueDate" label="Due date" type="date" required {...form.bind('dueDate')} half />
            </div>
            <div className="form-row">
                <Field name="budget" label="Budget (USD)" type="number" min={1} required {...form.bind('budget')} half />
                <Field name="spent" label="Spent so far (USD)" type="number" min={0} {...form.bind('spent')} half />
            </div>
            <div className="form-field">
                <label>Team members</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {employees.map((emp) => {
                        const ini = initials(emp.name);
                        return (
                            <label key={emp.id} className="form-check" style={{ border: '1px solid var(--line)', borderRadius: 'var(--radius-s)', padding: '6px 10px' }}>
                                <input
                                    type="checkbox"
                                    checked={team.has(ini)}
                                    onChange={(e) => {
                                        const next = new Set(team);
                                        if (e.target.checked) next.add(ini); else next.delete(ini);
                                        setTeam(next);
                                        team0.clear();
                                        next.forEach((v) => team0.add(v));
                                    }}
                                />
                                <span>{emp.name}</span>
                            </label>
                        );
                    })}
                </div>
            </div>
            <Field name="description" label="Description" type="textarea" {...form.bind('description')} />
            <Field
                name="progress"
                label={`Progress: ${progress}%`}
                type="range" min={0} max={100} step={5}
                value={progress}
                onChange={(e) => { setProgress(Number(e.target.value)); form.set('progress', e.target.value); }}
                hint="You can also update this later from the card"
            />
        </>
    );
}

function ProgressFields({ form, progress0 }) {
    const [progress, setProgress] = useState(progress0);
    return (
        <>
            <Field
                name="progress"
                label={`Progress: ${progress}%`}
                type="range" min={0} max={100} step={5}
                value={progress}
                onChange={(e) => { setProgress(Number(e.target.value)); form.set('progress', e.target.value); }}
            />
            <Field name="spent" label="Spent so far (USD)" type="number" min={0} {...form.bind('spent')} />
        </>
    );
}
