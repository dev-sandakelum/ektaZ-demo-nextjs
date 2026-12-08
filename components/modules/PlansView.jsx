'use client';

// Plans view — React port of js/modules/plans.js: pricing tier cards with
// feature checklists, subscriber share bars, CRUD.

import { useCollection, useModal } from '@/components/modules/hooks';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { Field, collector } from '@/components/ui/Field';
import { PageHeader, Btn, IconBtn, KpiGrid, KpiCard, StatusBadge } from '@/components/ui/primitives';
import Ic from '@/components/ui/Ic';

export default function PlansView() {
    const modal = useModal();
    const plans = useCollection('plans');
    const subs = useCollection('subscriptions');

    const totalSubs = plans.reduce((s, p) => s + p.subscribers, 0);
    const revenue = plans.reduce((s, p) => s + p.subscribers * p.price, 0);
    const sorted = [...plans].sort((a, b) => b.subscribers - a.subscribers);

    const openPlanForm = (plan = null) => {
        const form = collector({
            name: plan?.name || '',
            price: plan?.price ?? '',
            features: (plan?.features || []).join('\n'),
        });
        modal.form({
            title: plan ? `Edit ${plan.name} plan` : 'New plan',
            submitLabel: plan ? 'Save changes' : 'Create plan',
            children: (
                <>
                    <Field name="name" label="Plan name" required {...form.bind('name')} />
                    <Field name="price" label="Monthly price (USD)" type="number" min={0} required {...form.bind('price')} />
                    <Field name="features" label="Features (one per line)" type="textarea" rows={5} hint="Each line becomes a checklist item on the pricing page" {...form.bind('features')} />
                </>
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.name || v.price === '') { Toast.error('Fill in the required fields'); return false; }
                const features = String(v.features || '').split('\n').map((f) => f.trim()).filter(Boolean);
                if (!features.length) { Toast.error('Add at least one feature'); return false; }
                const d = { name: v.name, price: Number(v.price), features };
                if (plan) {
                    Store.update('plans', plan.id, d);
                    Toast.success(`Plan ${d.name} updated`);
                } else {
                    Store.create('plans', { ...d, subscribers: 0, id: Store.nextId('plans', 'PLN') });
                    Toast.success(`Plan ${d.name} created`);
                }
            },
        });
    };

    return (
        <>
            <PageHeader title="Plans" description="Pricing tiers, features, and distribution">
                <Btn variant="primary" icon="plus" onClick={() => openPlanForm()}>New plan</Btn>
            </PageHeader>

            <KpiGrid>
                <KpiCard label="Plans" value={plans.length} change="public tiers" />
                <KpiCard label="Subscribers" value={totalSubs.toLocaleString('en-US')} change="across all plans" />
                <KpiCard label="MRR (if monthly)" value={`$${revenue.toLocaleString('en-US')}`} change="at list prices" />
                <KpiCard label="Most popular" value={sorted[0]?.name || '—'} change={`${sorted[0]?.subscribers.toLocaleString('en-US') || 0} subscribers`} />
            </KpiGrid>

            <div className="projects-grid" id="planGrid">
                {plans.map((plan) => {
                    const share = totalSubs ? Math.round((plan.subscribers / totalSubs) * 100) : 0;
                    const activeCount = subs.filter((s) => s.plan === plan.name && s.status === 'Active').length;
                    return (
                        <div className="project-card" key={plan.id}>
                            <div className="project-header">
                                <div>
                                    <h3 className="project-name">{plan.name}</h3>
                                    <p className="project-client">${Number(plan.price).toLocaleString('en-US')} / month</p>
                                </div>
                                <StatusBadge status={`${share}% share`} tone="info" />
                            </div>

                            <div className="project-progress-section">
                                <div className="project-progress-header">
                                    <span className="progress-label">Subscribers</span>
                                    <span className="progress-value">{plan.subscribers.toLocaleString('en-US')}</span>
                                </div>
                                <div className="progress-bar"><div className="progress-fill" style={{ width: `${share}%` }} /></div>
                            </div>

                            <div className="project-details-grid">
                                <div className="project-detail">
                                    <div className="detail-label">Features</div>
                                    <div className="detail-value">{plan.features.length}</div>
                                </div>
                                <div className="project-detail">
                                    <div className="detail-label">Active in demo</div>
                                    <div className="detail-value mono">{activeCount}</div>
                                </div>
                            </div>

                            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 6, borderTop: '1px solid var(--hairline)', paddingTop: 12 }}>
                                {plan.features.map((f) => (
                                    <li key={f} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--ink-2)' }}>
                                        <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="var(--positive)" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                                            <path d="m5 13 4 4L19 7" />
                                        </svg>
                                        {f}
                                    </li>
                                ))}
                            </ul>

                            <div className="project-actions">
                                <Btn size="sm" onClick={() => openPlanForm(plan)}>Edit plan</Btn>
                                <IconBtn
                                    title="Delete plan" icon="trash"
                                    onClick={() => modal.confirm({
                                        title: 'Delete plan',
                                        message: `Delete the ${plan?.name} plan? Existing subscribers keep their terms.`,
                                        confirmLabel: 'Delete',
                                        danger: true,
                                        onConfirm: () => { Store.delete('plans', plan.id); Toast.success(`Plan ${plan?.name} deleted`); },
                                    })}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>
        </>
    );
}
