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

/** Recurring monthly value of a deal's service selections. */
function dealServiceMrr(deal, services) {
    return (deal.services || []).reduce((sum, sel) => {
        const svc = services.find((s) => s.id === sel.serviceId);
        const plan = svc?.plans.find((p) => p.name === sel.plan);
        if (!plan || !plan.price) return sum;
        const rec = svc?.type === 'Recurring';
        return sum + (rec ? plan.price * (Number(sel.qty) || 1) : 0);
    }, 0);
}

export default function SalesView() {
    const modal = useModal();
    const deals = useCollection('deals');
    const customers = useCollection('customers');
    const employees = useCollection('employees');
    const services = useCollection('services');
    const serviceOrders = useCollection('serviceOrders');
    const [draggedId, setDraggedId] = useState(null);
    const [dragOver, setDragOver] = useState(null);

    const open = deals.filter((d) => !d.stage.startsWith('Closed'));
    const won = deals.filter((d) => d.stage === 'Closed won');
    const pipeline = open.reduce((s, d) => s + d.value, 0);
    const weighted = open.reduce((s, d) => s + (d.value * d.probability) / 100, 0);
    const closed = deals.filter((d) => d.stage.startsWith('Closed'));
    const serviceMrr = open.reduce((s, d) => s + dealServiceMrr(d, services), 0)
        + won.reduce((s, d) => s + dealServiceMrr(d, services), 0);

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
            if (stage === 'Closed won') {
                patch.probability = 100;
                // CRM integration (issue #5): winning a deal kicks off service delivery.
                const existing = new Set(serviceOrders.filter((o) => o.dealId === deal.id).map((o) => `${o.serviceId}::${o.plan}`));
                const fresh = (deal.services || []).filter((sel) => !existing.has(`${sel.serviceId}::${sel.plan}`));
                fresh.forEach((sel) => {
                    const svc = services.find((s) => s.id === sel.serviceId);
                    const plan = svc?.plans.find((p) => p.name === sel.plan);
                    Store.create('serviceOrders', {
                        id: Store.nextId('serviceOrders', 'SO'),
                        dealId: deal.id, deal: deal.name, customer: deal.customer,
                        serviceId: sel.serviceId, serviceName: svc?.name || sel.serviceName || '',
                        plan: sel.plan, price: (plan?.price || 0) * (Number(sel.qty) || 1),
                        recurring: svc?.type === 'Recurring',
                        status: 'In delivery',
                        start: new Date().toISOString().slice(0, 10),
                    });
                });
                if (fresh.length) Toast.success(`${fresh.length} service order(s) created for delivery`);
            }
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
        const services0 = (deal?.services || []).map((s) => ({ ...s }));
        modal.form({
            title: deal ? `Edit ${deal.name}` : 'New deal',
            submitLabel: deal ? 'Save changes' : 'Create deal',
            wide: true,
            children: (
                <DealFormFields
                    form={form}
                    customerOptions={customers.map((c) => c.name)}
                    employeeOptions={employees.map((e) => e.name)}
                    prob0={form.values.probability}
                    services={services}
                    services0={services0}
                />
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.name || !v.customer || !v.value || !v.owner || !v.closeDate) { Toast.error('Fill in the required fields'); return false; }
                const data = { ...v, value: Number(v.value), probability: Number(v.probability), services: services0 };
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
        const dealOrders = serviceOrders.filter((o) => o.dealId === deal.id);
        const mrr = dealServiceMrr(deal, services);
        modal.detail({
            title: deal.name,
            wide: true,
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
                    {(deal.services || []).length ? (
                        <>
                            <h3>Services ({deal.services.length}){mrr > 0 ? ` — ${mrr.toLocaleString('en-US')}/mo recurring` : ''}</h3>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                {deal.services.map((sel, i) => (
                                    <span key={i} className="plan-chip">{sel.serviceName} — {sel.plan}{sel.qty > 1 ? ` ×${sel.qty}` : ''}</span>
                                ))}
                            </div>
                        </>
                    ) : null}
                    {dealOrders.length ? (
                        <>
                            <h3>Delivery ({dealOrders.length})</h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                {dealOrders.map((o) => (
                                    <div key={o.id} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5 }}>
                                        <span className="mono" style={{ color: 'var(--ink-3)' }}>{o.id}</span>
                                        <span>{o.serviceName} — {o.plan}</span>
                                        <StatusBadge status={o.status} tone={{ Delivered: 'success', 'In delivery': 'info', 'On hold': 'warning', Cancelled: 'error' }[o.status] || 'neutral'} />
                                    </div>
                                ))}
                            </div>
                        </>
                    ) : null}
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
                <KpiCard label="Service MRR" value={`$${serviceMrr.toLocaleString('en-US')}`} change="recurring from deal services" dir="positive" />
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

function DealFormFields({ form, customerOptions, employeeOptions, prob0, services, services0 }) {
    const [prob, setProb] = useState(prob0);
    const [selected, setSelected] = useState(services0.map((s) => ({ ...s })));
    const activeServices = services.filter((s) => s.status === 'Active');
    const serviceValue = selected.reduce((sum, sel) => {
        const svc = services.find((s) => s.id === sel.serviceId);
        const plan = svc?.plans.find((p) => p.name === sel.plan);
        return sum + (plan?.price || 0) * (Number(sel.qty) || 1);
    }, 0);

    const addService = (value) => {
        if (!value) return;
        const [serviceId, plan] = value.split('::');
        const svc = services.find((s) => s.id === serviceId);
        if (!svc) return;
        setSelected((prev) => [...prev, { serviceId, serviceName: svc.name, plan, qty: 1 }]);
    };
    const updateSel = (i, patch) => setSelected((prev) => prev.map((s, j) => (j === i ? { ...s, ...patch } : s)));
    // keep the closure array in sync so onSubmit reads fresh data
    services0.length = 0;
    services0.push(...selected);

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
            <div className="form-field">
                <label>Services on this deal</label>
                <Field
                    name="addDealService"
                    type="select"
                    value=""
                    onChange={(e) => { addService(e.target.value); e.target.value = ''; }}
                    options={activeServices.flatMap((s) => s.plans.map((p) => ({
                        value: `${s.id}::${p.name}`,
                        label: `${s.name} — ${p.name} (${p.price ? `$${p.price.toLocaleString('en-US')}` : 'Custom'})`,
                    })))}
                    hint="Selecting services doesn't change the deal value — it tracks what's being sold and starts delivery when the deal is won."
                />
                {selected.length ? (
                    <div className="plan-editor" style={{ marginTop: 8 }}>
                        {selected.map((sel, i) => (
                            <div className="plan-editor-row" key={i}>
                                <span style={{ fontSize: 13 }}>{sel.serviceName} — {sel.plan}</span>
                                <input
                                    type="number" min={1} aria-label="Quantity"
                                    value={sel.qty}
                                    onChange={(e) => updateSel(i, { qty: e.target.value })}
                                />
                                <span className="item-total mono" style={{ textAlign: 'right', fontSize: 12.5 }}>
                                    ${(((services.find((s) => s.id === sel.serviceId)?.plans.find((p) => p.name === sel.plan))?.price || 0) * (Number(sel.qty) || 1)).toLocaleString('en-US')}
                                </span>
                                <button type="button" className="item-remove" aria-label="Remove service" onClick={() => setSelected((prev) => prev.filter((_, j) => j !== i))}>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                                </button>
                            </div>
                        ))}
                        <div style={{ padding: '8px 10px', fontSize: 12.5, color: 'var(--ink-3)', background: 'var(--bg)' }}>
                            Services total: <span className="mono" style={{ color: 'var(--ink)', fontWeight: 500 }}>${serviceValue.toLocaleString('en-US')}</span>
                        </div>
                    </div>
                ) : null}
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
