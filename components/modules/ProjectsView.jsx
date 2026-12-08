'use client';

// Projects view — React port of js/modules/projects.js: cards with progress,
// client/status filters, CRUD with team checkboxes, progress updates,
// duplicate/archive/delete, archive restore modal.

import { useMemo, useState } from 'react';
import { useCollection, useModal } from '@/components/modules/hooks';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { exportCSV } from '@/lib/csv';
import { fmtDateFull, initials } from '@/lib/format';
import { Field, collector } from '@/components/ui/Field';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import {
    PageHeader, Btn, IconBtn, KpiGrid, KpiCard, FiltersBar, SearchBox, SelectInput,
    EmptyState, StatusBadge, PriorityTag, DetailGrid, DetailItem, DetailList, DetailRow,
    ProgressBar, TeamAvatar,
} from '@/components/ui/primitives';

const STATUS_TONE = { 'In progress': 'info', Planning: 'warning', Completed: 'success', Archived: 'neutral' };

export default function ProjectsView() {
    const modal = useModal();
    const allProjects = useCollection('projects');
    const customers = useCollection('customers');
    const employees = useCollection('employees');
    const [tab, setTab] = useState('all');
    const [query, setQuery] = useState('');
    const [client, setClient] = useState('all');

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
                const team = [...team0];
                const record = {
                    name: v.name, client: v.client, status: v.status, priority: v.priority,
                    dueDate: v.dueDate, budget: Number(v.budget), spent: Number(v.spent || 0),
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
                    <h3>Progress — {p.progress}%</h3>
                    <ProgressBar value={p.progress} style={{ height: 8 }} />
                    <h3>Budget</h3>
                    <DetailList>
                        <DetailRow label="Budget"><span className="mono">${Number(p.budget).toLocaleString('en-US')}</span></DetailRow>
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

    return (
        <>
            <PageHeader title="Projects" description="Plan, track, and collaborate across teams">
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
                    { key: 'all', label: 'All projects' },
                    { key: 'in progress', label: 'In progress' },
                    { key: 'planning', label: 'Planning' },
                    { key: 'completed', label: 'Completed' },
                ]}
            >
                <SearchBox placeholder="Search projects" value={query} onChange={setQuery} />
                <SelectInput value={client} onChange={setClient} ariaLabel="Client filter">
                    <option value="all">All clients</option>
                    {[...new Set(allProjects.map((p) => p.client))].map((c) => <option key={c} value={c}>{c}</option>)}
                </SelectInput>
            </FiltersBar>

            {!visible.length ? (
                <EmptyState title="No projects match" text="Try clearing the search or filters, or create a new project." />
            ) : (
                <div className="projects-grid" id="projectsGrid">
                    {visible.map((project) => {
                        const overBudget = project.spent > project.budget;
                        return (
                            <div className="project-card" data-project-id={project.id} key={project.id}>
                                <div className="project-header">
                                    <div>
                                        <h3 className="project-name">{project.name}</h3>
                                        <p className="project-client">{project.client}</p>
                                    </div>
                                    <StatusBadge status={project.status} tone={STATUS_TONE[project.status] || 'neutral'} />
                                </div>
                                <div className="project-progress-section">
                                    <div className="project-progress-header">
                                        <span className="progress-label">Progress</span>
                                        <span className="progress-value">{project.progress}%</span>
                                    </div>
                                    <ProgressBar value={project.progress} />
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
                                    <Btn size="sm" onClick={() => viewProject(project.id)}>View details</Btn>
                                    <Btn size="sm" onClick={() => openProgressModal(project)}>Update progress</Btn>
                                    <DropdownMenu
                                        items={[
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
                                        ]}
                                    >
                                        <IconBtn title="More options" icon="dots" />
                                    </DropdownMenu>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </>
    );
}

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
                <Field name="dueDate" label="Due date" type="date" required {...form.bind('dueDate')} half />
                <Field name="budget" label="Budget (USD)" type="number" min={1} required {...form.bind('budget')} half />
            </div>
            <Field name="spent" label="Spent so far (USD)" type="number" min={0} {...form.bind('spent')} />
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
                onChange={(e) => { setProgress(Number(e.target.value)); form.values.progress = e.target.value; }}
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
                onChange={(e) => { setProgress(Number(e.target.value)); form.values.progress = e.target.value; }}
            />
            <Field name="spent" label="Spent so far (USD)" type="number" min={0} {...form.bind('spent')} />
        </>
    );
}
