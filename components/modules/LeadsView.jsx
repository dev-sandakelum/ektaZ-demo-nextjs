'use client';

// Leads view — React port of js/modules/leads.js: kanban board with HTML5
// drag & drop between stages, table view toggle, scoring, CRUD.

import { useMemo, useState } from 'react';
import { useCollection, useModal } from '@/components/modules/hooks';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { isoDate } from '@/lib/format';
import { Field, collector } from '@/components/ui/Field';
import {
    PageHeader, Btn, KpiGrid, KpiCard, FiltersBar, SearchBox, TableContainer, DataTable,
    Segmented, StatusBadge, DetailGrid, DetailItem, PriorityTag,
} from '@/components/ui/primitives';

const STAGES = [
    { key: 'New', label: 'New' },
    { key: 'Contacted', label: 'Contacted' },
    { key: 'Qualified', label: 'Qualified' },
    { key: 'Converted', label: 'Converted' },
];

const scoreClass = (score) => (score >= 80 ? 'Urgent' : score >= 60 ? 'High' : score >= 40 ? 'Medium' : 'Low');
const stageHint = (stage) => ({
    New: 'New lead — reach out within 24 hours to qualify interest.',
    Contacted: 'First contact made. Schedule a discovery call.',
    Qualified: 'Budget and need confirmed. Move to a deal in Sales.',
    Converted: 'Converted to a customer. See CRM for the account.',
}[stage] || '');

export default function LeadsView() {
    const modal = useModal();
    const leads = useCollection('leads');
    const employees = useCollection('employees');
    const [view, setView] = useState('kanban');
    const [query, setQuery] = useState('');
    const [stageFilter, setStageFilter] = useState('all');
    const [draggedId, setDraggedId] = useState(null);
    const [dragOver, setDragOver] = useState(null);

    const visibleTable = useMemo(() => {
        let list = leads;
        if (stageFilter !== 'all') list = list.filter((l) => l.stage === stageFilter);
        if (query) {
            const q = query.toLowerCase();
            list = list.filter((l) => `${l.name} ${l.company} ${l.source} ${l.owner}`.toLowerCase().includes(q));
        }
        return list;
    }, [leads, stageFilter, query]);

    const drop = (stage) => {
        setDragOver(null);
        const lead = leads.find((l) => l.id === draggedId);
        if (lead && lead.stage !== stage) {
            Store.update('leads', draggedId, { stage });
            Toast.success(`${lead.name} → ${stage}`);
        }
        setDraggedId(null);
    };

    const openLeadForm = (lead = null) => {
        const form = collector({
            name: lead?.name || '',
            company: lead?.company || '',
            email: lead?.email || '',
            phone: lead?.phone || '',
            source: lead?.source || 'Website',
            stage: lead?.stage || 'New',
            value: lead?.value ?? '',
            owner: lead?.owner || '',
            score: lead?.score ?? 50,
        });
        const employeeOptions = employees.length ? employees.map((e) => e.name) : ['Mike Chen'];
        modal.form({
            title: lead ? `Edit ${lead.name}` : 'Add lead',
            submitLabel: lead ? 'Save changes' : 'Add lead',
            children: (
                <LeadFormFields form={form} employeeOptions={employeeOptions} score0={form.values.score} />
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.name || !v.company || !v.email || !v.phone || !v.value || !v.owner) { Toast.error('Fill in the required fields'); return false; }
                const data = { ...v, score: Number(v.score || 0), value: Number(v.value || 0) };
                if (lead) {
                    Store.update('leads', lead.id, data);
                    Toast.success(`Lead ${data.name} updated`);
                } else {
                    Store.create('leads', { ...data, id: Store.nextId('leads', 'LEA'), createdAt: isoDate() });
                    Toast.success(`Lead ${data.name} added`);
                }
            },
        });
    };

    const viewLead = (id) => {
        const lead = leads.find((l) => l.id === id);
        if (!lead) return;
        modal.detail({
            title: lead.name,
            content: (
                <>
                    <DetailGrid>
                        <DetailItem label="Company">{lead.company}</DetailItem>
                        <DetailItem label="Stage">{lead.stage}</DetailItem>
                        <DetailItem label="Email"><span className="mono">{lead.email}</span></DetailItem>
                        <DetailItem label="Phone"><span className="mono">{lead.phone}</span></DetailItem>
                        <DetailItem label="Source">{lead.source}</DetailItem>
                        <DetailItem label="Owner">{lead.owner}</DetailItem>
                        <DetailItem label="Score"><PriorityTag label={`${lead.score}/100`} tone={scoreClass(lead.score)} /></DetailItem>
                        <DetailItem label="Potential value"><span className="mono">${Number(lead.value).toLocaleString('en-US')}</span></DetailItem>
                    </DetailGrid>
                    <h3>Stage progression</h3>
                    <p>{stageHint(lead.stage)}</p>
                </>
            ),
            actions: [
                { label: 'Edit', primary: true, onClick: () => openLeadForm(lead) },
                {
                    label: 'Delete', danger: true,
                    onClick: () => modal.confirm({
                        title: 'Delete lead',
                        message: `Delete lead ${lead.name}? This cannot be undone.`,
                        confirmLabel: 'Delete',
                        danger: true,
                        onConfirm: () => { Store.delete('leads', lead.id); Toast.success(`Lead ${lead.name} deleted`); },
                    }),
                },
            ],
        });
    };

    return (
        <>
            <PageHeader title="Leads" description="Pipeline, scoring, and conversion tracking">
                <Segmented
                    id="leadViewToggle"
                    options={[{ value: 'kanban', label: 'Board' }, { value: 'table', label: 'Table' }]}
                    value={view}
                    onChange={setView}
                />
                <Btn variant="primary" icon="plus" onClick={() => openLeadForm()}>Add lead</Btn>
            </PageHeader>

            <KpiGrid>
                <KpiCard label="Open leads" value={leads.filter((l) => l.stage !== 'Converted').length} change={`across ${STAGES.length - 1} stages`} />
                <KpiCard label="Pipeline value" value={`$${(leads.filter((l) => l.stage !== 'Converted').reduce((s, l) => s + l.value, 0) / 1000).toFixed(0)}K`} change="weighted by score" />
                <KpiCard label="Avg score" value={leads.length ? Math.round(leads.reduce((s, l) => s + l.score, 0) / leads.length) : 0} change="out of 100" />
                <KpiCard label="Converted" value={leads.filter((l) => l.stage === 'Converted').length} change={`${leads.length ? ((leads.filter((l) => l.stage === 'Converted').length / leads.length) * 100).toFixed(0) : 0}% conversion`} />
            </KpiGrid>

            {view === 'kanban' ? (
                <div className="kanban-board cols-4" id="leadBoard">
                    {STAGES.map((stage) => {
                        const colLeads = leads.filter((l) => l.stage === stage.key);
                        return (
                            <div
                                className={`kanban-col${dragOver === stage.key ? ' drag-over' : ''}`}
                                data-stage={stage.key}
                                key={stage.key}
                                onDragOver={(e) => { e.preventDefault(); setDragOver(stage.key); }}
                                onDragLeave={() => setDragOver((s) => (s === stage.key ? null : s))}
                                onDrop={(e) => { e.preventDefault(); drop(stage.key); }}
                            >
                                <div className="kanban-col-header">
                                    <span className="kanban-col-title">{stage.label}</span>
                                    <span className="kanban-count">{colLeads.length}</span>
                                </div>
                                {colLeads.length ? colLeads.map((lead) => (
                                    <div
                                        className={`kanban-card${draggedId === lead.id ? ' dragging' : ''}`}
                                        draggable
                                        data-lead-id={lead.id}
                                        role="button"
                                        tabIndex={0}
                                        key={lead.id}
                                        onDragStart={() => setDraggedId(lead.id)}
                                        onDragEnd={() => { setDraggedId(null); setDragOver(null); }}
                                        onClick={() => viewLead(lead.id)}
                                        onKeyDown={(e) => { if (e.key === 'Enter') viewLead(lead.id); }}
                                    >
                                        <div className="kanban-card-title">{lead.name}</div>
                                        <div style={{ fontSize: 12, color: 'var(--ink-3)', marginBottom: 8 }}>{lead.company}</div>
                                        <div className="kanban-card-meta">
                                            <PriorityTag label={`Score ${lead.score}`} tone={scoreClass(lead.score)} />
                                            <span className="mono" style={{ fontSize: 12, color: 'var(--ink)' }}>${(lead.value / 1000).toFixed(0)}K</span>
                                        </div>
                                        <div className="kanban-card-foot">
                                            <span>{lead.source}</span>
                                            <span style={{ marginLeft: 'auto' }}>{lead.owner?.split(' ')[0] || ''}</span>
                                        </div>
                                    </div>
                                )) : (
                                    <div style={{ color: 'var(--ink-3)', fontSize: '12.5px', padding: '8px 4px' }}>Drop leads here</div>
                                )}
                            </div>
                        );
                    })}
                </div>
            ) : (
                <>
                    <FiltersBar
                        active={stageFilter}
                        onTab={setStageFilter}
                        tabs={[{ key: 'all', label: 'All leads' }, ...STAGES.map((s) => ({ key: s.key, label: s.label }))]}
                    >
                        <SearchBox placeholder="Search leads" value={query} onChange={setQuery} />
                    </FiltersBar>
                    <TableContainer id="leadTable">
                        <DataTable head={[
                            { label: 'Name' }, { label: 'Company' }, { label: 'Source' }, { label: 'Score' },
                            { label: 'Value' }, { label: 'Stage' }, { label: 'Owner' }, { label: '' },
                        ]}>
                            {visibleTable.map((l) => (
                                <tr key={l.id} data-lead-id={l.id} style={{ cursor: 'pointer' }} onClick={() => viewLead(l.id)}>
                                    <td className="table-primary">{l.name}</td>
                                    <td>{l.company}</td>
                                    <td className="table-secondary">{l.source}</td>
                                    <td><PriorityTag label={l.score} tone={scoreClass(l.score)} /></td>
                                    <td className="table-value">${Number(l.value).toLocaleString('en-US')}</td>
                                    <td><StatusBadge status={l.stage} tone={l.stage === 'Converted' ? 'success' : l.stage === 'Qualified' ? 'info' : 'neutral'} /></td>
                                    <td className="table-secondary">{l.owner}</td>
                                    <td onClick={(e) => e.stopPropagation()}>
                                        <div className="table-actions">
                                            <Btn size="sm" variant="secondary" onClick={() => viewLead(l.id)}>View</Btn>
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

function LeadFormFields({ form, employeeOptions, score0 }) {
    const [score, setScore] = useState(score0);
    return (
        <>
            <Field name="name" label="Contact name" required {...form.bind('name')} />
            <Field name="company" label="Company" required {...form.bind('company')} />
            <div className="form-row">
                <Field name="email" label="Email" type="email" required {...form.bind('email')} half />
                <Field name="phone" label="Phone" type="tel" required {...form.bind('phone')} half />
            </div>
            <div className="form-row">
                <Field name="source" label="Source" type="select" required options={['Website', 'Referral', 'LinkedIn', 'Trade show', 'Cold call']} {...form.bind('source')} half />
                <Field name="stage" label="Stage" type="select" required options={STAGES.map((s) => s.key)} {...form.bind('stage')} half />
            </div>
            <div className="form-row">
                <Field name="value" label="Potential value (USD)" type="number" min={0} required {...form.bind('value')} half />
                <Field name="owner" label="Owner" type="select" required options={employeeOptions} {...form.bind('owner')} half />
            </div>
            <Field
                name="score"
                label={`Score: ${score} / 100`}
                type="range" min={0} max={100} step={5}
                value={score}
                onChange={(e) => { setScore(Number(e.target.value)); form.values.score = e.target.value; }}
            />
        </>
    );
}
