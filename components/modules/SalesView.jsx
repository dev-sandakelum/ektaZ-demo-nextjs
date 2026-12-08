'use client';

// Sales view — React port of js/modules/sales.js: deal pipeline kanban with
// drag & drop (auto probability on Closed), leaderboard, forecast, CRUD.

import { useState } from 'react';
import { useCollection, useModal } from '@/components/modules/hooks';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { exportCSV } from '@/lib/csv';
import { Field, collector } from '@/components/ui/Field';
import {
    PageHeader, Btn, KpiGrid, KpiCard, Card, StatusBadge, DetailGrid, DetailItem, DetailList, DetailRow, PriorityTag,
} from '@/components/ui/primitives';

const STAGES = ['Prospecting', 'Proposal', 'Negotiation', 'Closed won', 'Closed lost'];
const STAGE_TONE = { Prospecting: 'neutral', Proposal: 'info', Negotiation: 'warning', 'Closed won': 'success', 'Closed lost': 'error' };

export default function SalesView() {
    const modal = useModal();
    const deals = useCollection('deals');
    const customers = useCollection('customers');
    const employees = useCollection('employees');
    const [draggedId, setDraggedId] = useState(null);
    const [dragOver, setDragOver] = useState(null);

    const open = deals.filter((d) => !d.stage.startsWith('Closed'));
    const won = deals.filter((d) => d.stage === 'Closed won');
    const pipeline = open.reduce((s, d) => s + d.value, 0);
    const weighted = open.reduce((s, d) => s + (d.value * d.probability) / 100, 0);
    const closed = deals.filter((d) => d.stage.startsWith('Closed'));

    const leaderboard = (() => {
        const owners = [...new Set(deals.map((d) => d.owner))];
        const rows = owners.map((name) => {
            const mine = deals.filter((d) => d.owner === name);
            const wonRev = mine.filter((d) => d.stage === 'Closed won').reduce((s, d) => s + d.value, 0);
            return {
                name, revenue: wonRev,
                won: mine.filter((d) => d.stage === 'Closed won').length,
                open: mine.filter((d) => !d.stage.startsWith('Closed')).length,
            };
        }).sort((a, b) => b.revenue - a.revenue);
        const max = Math.max(...rows.map((r) => r.revenue), 1);
        return rows.map((r) => ({ ...r, pct: (r.revenue / max) * 100 }));
    })();

    const drop = (stage) => {
        setDragOver(null);
        const deal = deals.find((d) => d.id === draggedId);
        if (deal && deal.stage !== stage) {
            const patch = { stage };
            if (stage === 'Closed won') patch.probability = 100;
            if (stage === 'Closed lost') patch.probability = 0;
            Store.update('deals', draggedId, patch);
            Toast.success(`${deal.name} → ${stage}`);
        }
        setDraggedId(null);
    };

    const openDealForm = (deal = null) => {
        const form = collector({
            name: deal?.name || '',
            customer: deal?.customer || '',
            stage: deal?.stage || 'Prospecting',
            value: deal?.value ?? '',
            owner: deal?.owner || '',
            closeDate: deal?.closeDate || '',
            probability: deal?.probability ?? 50,
        });
        modal.form({
            title: deal ? `Edit ${deal.name}` : 'New deal',
            submitLabel: deal ? 'Save changes' : 'Create deal',
            children: (
                <DealFormFields
                    form={form}
                    customerOptions={customers.map((c) => c.name)}
                    employeeOptions={employees.map((e) => e.name)}
                    prob0={form.values.probability}
                />
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.name || !v.customer || !v.value || !v.owner || !v.closeDate) { Toast.error('Fill in the required fields'); return false; }
                const data = { ...v, value: Number(v.value), probability: Number(v.probability) };
                if (data.stage === 'Closed won') data.probability = 100;
                if (data.stage === 'Closed lost') data.probability = 0;
                if (deal) {
                    Store.update('deals', deal.id, data);
                    Toast.success(`Deal ${data.name} updated`);
                } else {
                    Store.create('deals', { ...data, id: Store.nextId('deals', 'DEA') });
                    Toast.success(`Deal ${data.name} created`);
                }
            },
        });
    };

    const viewDeal = (id) => {
        const deal = deals.find((d) => d.id === id);
        if (!deal) return;
        modal.detail({
            title: deal.name,
            content: (
                <>
                    <DetailGrid>
                        <DetailItem label="Customer">{deal.customer}</DetailItem>
                        <DetailItem label="Stage"><StatusBadge status={deal.stage} tone={STAGE_TONE[deal.stage]} /></DetailItem>
                        <DetailItem label="Value"><span className="mono">${Number(deal.value).toLocaleString('en-US')}</span></DetailItem>
                        <DetailItem label="Probability">{deal.probability}%</DetailItem>
                        <DetailItem label="Owner">{deal.owner}</DetailItem>
                        <DetailItem label="Expected close"><span className="mono">{deal.closeDate}</span></DetailItem>
                    </DetailGrid>
                    <h3>Weighted value</h3>
                    <p>${Math.round((deal.value * deal.probability) / 100).toLocaleString('en-US')} ({deal.probability}% of ${Number(deal.value).toLocaleString('en-US')})</p>
                </>
            ),
            actions: [
                { label: 'Edit', primary: true, onClick: () => openDealForm(deal) },
                {
                    label: 'Delete', danger: true,
                    onClick: () => modal.confirm({
                        title: 'Delete deal',
                        message: `Delete deal "${deal.name}"?`,
                        confirmLabel: 'Delete',
                        danger: true,
                        onConfirm: () => { Store.delete('deals', deal.id); Toast.success('Deal deleted'); },
                    }),
                },
            ],
        });
    };

    return (
        <>
            <PageHeader title="Sales" description="Pipeline, forecasting, and team performance">
                <Btn variant="secondary" onClick={() => { exportCSV(deals, 'ektazept-deals.csv'); Toast.success('Deals exported'); }}>Export</Btn>
                <Btn variant="primary" icon="plus" onClick={() => openDealForm()}>New deal</Btn>
            </PageHeader>

            <KpiGrid>
                <KpiCard label="Open pipeline" value={`$${(pipeline / 1000).toFixed(0)}K`} change={`${open.length} active deals`} />
                <KpiCard label="Weighted forecast" value={`$${(weighted / 1000).toFixed(0)}K`} change="probability-adjusted" />
                <KpiCard label="Won this quarter" value={`$${(won.reduce((s, d) => s + d.value, 0) / 1000).toFixed(0)}K`} change={`${won.length} closed won`} />
                <KpiCard label="Win rate" value={`${closed.length ? Math.round((won.length / closed.length) * 100) : 0}%`} change="won / all closed" />
            </KpiGrid>

            <div className="dashboard-grid" style={{ gridTemplateColumns: '1.6fr 1fr', marginBottom: 16 }}>
                <Card className="span-2" title="Pipeline" subtitle="Drag deals between stages">
                    <div className="kanban-board cols-5" id="dealBoard" style={{ gridTemplateColumns: 'repeat(5,minmax(150px,1fr))' }}>
                        {STAGES.map((stage) => {
                            const colDeals = deals.filter((d) => d.stage === stage);
                            const total = colDeals.reduce((s, d) => s + d.value, 0);
                            return (
                                <div
                                    className={`kanban-col${dragOver === stage ? ' drag-over' : ''}`}
                                    data-stage={stage}
                                    key={stage}
                                    onDragOver={(e) => { e.preventDefault(); setDragOver(stage); }}
                                    onDragLeave={() => setDragOver((s) => (s === stage ? null : s))}
                                    onDrop={(e) => { e.preventDefault(); drop(stage); }}
                                >
                                    <div className="kanban-col-header">
                                        <span className="kanban-col-title">{stage}</span>
                                        <span className="kanban-count">${(total / 1000).toFixed(0)}K</span>
                                    </div>
                                    {colDeals.map((d) => (
                                        <div
                                            className={`kanban-card${draggedId === d.id ? ' dragging' : ''}`}
                                            draggable
                                            data-deal-id={d.id}
                                            role="button"
                                            tabIndex={0}
                                            key={d.id}
                                            onDragStart={() => setDraggedId(d.id)}
                                            onDragEnd={() => { setDraggedId(null); setDragOver(null); }}
                                            onClick={() => viewDeal(d.id)}
                                            onKeyDown={(e) => { if (e.key === 'Enter') viewDeal(d.id); }}
                                        >
                                            <div className="kanban-card-title">{d.name}</div>
                                            <div style={{ fontSize: 12, color: 'var(--ink-3)', marginBottom: 6 }}>{d.customer}</div>
                                            <div className="kanban-card-meta">
                                                <span className="mono" style={{ fontSize: 12, fontWeight: 500 }}>${(d.value / 1000).toFixed(0)}K</span>
                                                <PriorityTag label={`${d.probability}%`} tone={d.probability >= 70 ? 'Urgent' : d.probability >= 40 ? 'High' : 'Low'} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            );
                        })}
                    </div>
                </Card>

                <Card title="Team leaderboard" subtitle="by closed revenue">
                    <div className="product-list">
                        {leaderboard.map((row) => (
                            <div className="product-item" key={row.name}>
                                <div className="product-row">
                                    <div>
                                        <span className="product-name">{row.name}</span>
                                        <span className="product-category">{row.won} won · {row.open} open</span>
                                    </div>
                                    <div className="product-amount">${(row.revenue / 1000).toFixed(0)}K</div>
                                </div>
                                <div className="product-bar"><div className="product-bar-fill" style={{ width: `${row.pct}%` }} /></div>
                            </div>
                        ))}
                    </div>
                </Card>

                <Card title="Quarterly forecast" subtitle="weighted by probability">
                    <DetailList>
                        {['Prospecting', 'Proposal', 'Negotiation'].map((stage) => {
                            const stageDeals = deals.filter((d) => d.stage === stage);
                            const w = stageDeals.reduce((s, d) => s + (d.value * d.probability) / 100, 0);
                            const t = stageDeals.reduce((s, d) => s + d.value, 0);
                            return (
                                <DetailRow key={stage} label={`${stage} (${stageDeals.length})`}>
                                    <span className="mono">${Math.round(w / 1000)}K of ${Math.round(t / 1000)}K</span>
                                </DetailRow>
                            );
                        })}
                        <DetailRow label={<strong>Total forecast</strong>}>
                            <span className="mono">${Math.round(weighted / 1000)}K</span>
                        </DetailRow>
                    </DetailList>
                </Card>
            </div>
        </>
    );
}

function DealFormFields({ form, customerOptions, employeeOptions, prob0 }) {
    const [prob, setProb] = useState(prob0);
    return (
        <>
            <Field name="name" label="Deal name" required {...form.bind('name')} />
            <Field name="customer" label="Customer" type="select" required options={customerOptions} {...form.bind('customer')} />
            <div className="form-row">
                <Field name="stage" label="Stage" type="select" required options={STAGES} {...form.bind('stage')} half />
                <Field name="value" label="Value (USD)" type="number" min={1} required {...form.bind('value')} half />
            </div>
            <div className="form-row">
                <Field name="owner" label="Owner" type="select" required options={employeeOptions} {...form.bind('owner')} half />
                <Field name="closeDate" label="Expected close" type="date" required {...form.bind('closeDate')} half />
            </div>
            <Field
                name="probability"
                label={`Probability: ${prob}%`}
                type="range" min={0} max={100} step={5}
                value={prob}
                onChange={(e) => { setProb(Number(e.target.value)); form.values.probability = e.target.value; }}
            />
        </>
    );
}
