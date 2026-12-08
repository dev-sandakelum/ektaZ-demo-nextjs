'use client';

// Subscriptions view — React port of js/modules/subscriptions.js: recurring
// billing table, pause/resume, upgrade, cancel.

import { useMemo, useState } from 'react';
import { useCollection, useModal } from '@/components/modules/hooks';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { exportCSV } from '@/lib/csv';
import { Field, collector } from '@/components/ui/Field';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import {
    PageHeader, Btn, IconBtn, KpiGrid, KpiCard, FiltersBar, SearchBox,
    TableContainer, DataTable, CellWithAvatar, StatusBadge,
} from '@/components/ui/primitives';

const STATUS_TONE = { Active: 'success', Paused: 'warning', Cancelled: 'error' };

export default function SubscriptionsView() {
    const modal = useModal();
    const subs = useCollection('subscriptions');
    const customers = useCollection('customers');
    const [tab, setTab] = useState('all');
    const [query, setQuery] = useState('');

    const active = subs.filter((s) => s.status === 'Active');
    const mrr = active.filter((s) => s.cycle === 'Monthly').reduce((s, x) => s + x.amount, 0)
        + active.filter((s) => s.cycle === 'Annual').reduce((s, x) => s + x.amount, 0) / 12;

    const visible = useMemo(() => {
        let list = subs;
        if (tab !== 'all') list = list.filter((s) => s.status === tab);
        if (query) {
            const q = query.toLowerCase();
            list = list.filter((s) => `${s.id} ${s.customer} ${s.plan}`.toLowerCase().includes(q));
        }
        return list;
    }, [subs, tab, query]);

    const openSubForm = (sub = null) => {
        const form = collector({
            customer: sub?.customer || '',
            plan: sub?.plan || 'Professional',
            cycle: sub?.cycle || 'Monthly',
            amount: sub?.amount ?? '',
            renewal: sub?.renewal && sub.renewal !== '—' ? sub.renewal : '',
        });
        modal.form({
            title: sub ? `Edit ${sub.id}` : 'Add subscription',
            submitLabel: sub ? 'Save changes' : 'Add subscription',
            children: (
                <>
                    <Field name="customer" label="Customer" type="select" required options={customers.map((c) => c.name)} {...form.bind('customer')} />
                    <div className="form-row">
                        <Field name="plan" label="Plan" type="select" required options={['Starter', 'Professional', 'Enterprise']} {...form.bind('plan')} half />
                        <Field name="cycle" label="Billing cycle" type="select" required options={['Monthly', 'Annual']} {...form.bind('cycle')} half />
                    </div>
                    <Field name="amount" label="Amount (USD per cycle)" type="number" min={1} required {...form.bind('amount')} />
                    <Field name="renewal" label="Next renewal" type="date" required {...form.bind('renewal')} />
                </>
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.customer || !v.amount || !v.renewal) { Toast.error('Fill in the required fields'); return false; }
                const d = { ...v, amount: Number(v.amount) };
                if (sub) {
                    Store.update('subscriptions', sub.id, d);
                    Toast.success('Subscription updated');
                } else {
                    Store.create('subscriptions', { ...d, status: 'Active', id: Store.nextId('subscriptions', 'SUB') });
                    Toast.success(`Subscription added for ${d.customer}`);
                }
            },
        });
    };

    const upgrade = (s) => {
        const next = { Starter: 'Professional', Professional: 'Enterprise' }[s.plan];
        const newAmount = { Starter: 890, Professional: 2450 }[s.plan] ?? s.amount;
        modal.confirm({
            title: 'Upgrade plan',
            message: `Upgrade ${s.customer} from ${s.plan} to ${next}? The amount becomes $${newAmount.toLocaleString('en-US')}/${s.cycle === 'Monthly' ? 'mo' : 'yr'}.`,
            confirmLabel: 'Upgrade',
            onConfirm: () => {
                Store.update('subscriptions', s.id, { plan: next, amount: newAmount });
                Toast.success(`${s.customer} upgraded to ${next}`);
            },
        });
    };

    return (
        <>
            <PageHeader title="Subscriptions" description="Recurring billing, renewals, and churn">
                <Btn variant="secondary" onClick={() => { exportCSV(subs, 'ektazept-subscriptions.csv'); Toast.success('Subscriptions exported'); }}>Export</Btn>
                <Btn variant="primary" icon="plus" onClick={() => openSubForm()}>Add subscription</Btn>
            </PageHeader>

            <KpiGrid>
                <KpiCard label="Active subscriptions" value={active.length} change={`of ${subs.length} total`} />
                <KpiCard label="Monthly recurring revenue" value={`$${Math.round(mrr).toLocaleString('en-US')}`} change="annual plans normalized" />
                <KpiCard label="Annual run rate" value={`$${Math.round(mrr * 12).toLocaleString('en-US')}`} change="MRR × 12" />
                <KpiCard label="Churn" value={`${subs.length ? ((subs.filter((s) => s.status === 'Cancelled').length / subs.length) * 100).toFixed(1) : 0}%`} change={`${subs.filter((s) => s.status === 'Cancelled').length} cancelled`} />
            </KpiGrid>

            <FiltersBar
                active={tab}
                onTab={setTab}
                tabs={[
                    { key: 'all', label: 'All' },
                    { key: 'Active', label: 'Active' },
                    { key: 'Paused', label: 'Paused' },
                    { key: 'Cancelled', label: 'Cancelled' },
                ]}
            >
                <SearchBox placeholder="Search subscriptions" value={query} onChange={setQuery} />
            </FiltersBar>

            <TableContainer id="subTable">
                <DataTable head={[
                    { label: 'Subscription' }, { label: 'Customer' }, { label: 'Plan' }, { label: 'Billing' },
                    { label: 'Amount' }, { label: 'Renewal' }, { label: 'Status' }, { label: '' },
                ]}>
                    {visible.map((s) => (
                        <tr key={s.id} data-sub-id={s.id}>
                            <td className="mono table-primary">{s.id}</td>
                            <td><CellWithAvatar avatar={s.customer.charAt(0)}>{s.customer}</CellWithAvatar></td>
                            <td>{s.plan}</td>
                            <td className="table-secondary">{s.cycle}</td>
                            <td className="table-value">${Number(s.amount).toLocaleString('en-US')}{s.cycle === 'Monthly' ? '/mo' : '/yr'}</td>
                            <td className="table-secondary mono">{s.renewal}</td>
                            <td><StatusBadge status={s.status} tone={STATUS_TONE[s.status]} /></td>
                            <td>
                                <div className="table-actions">
                                    {s.status === 'Active' ? (
                                        <Btn size="sm" onClick={() => { Store.update('subscriptions', s.id, { status: 'Paused' }); Toast.success('Subscription paused'); }}>Pause</Btn>
                                    ) : s.status === 'Paused' ? (
                                        <Btn size="sm" variant="primary" onClick={() => { Store.update('subscriptions', s.id, { status: 'Active' }); Toast.success('Subscription resumed'); }}>Resume</Btn>
                                    ) : null}
                                    <DropdownMenu
                                        items={[
                                            { label: 'Edit subscription', icon: 'edit', onClick: () => openSubForm(s) },
                                            ...(s.plan !== 'Enterprise' ? [{ label: 'Upgrade plan', icon: 'upArrow', onClick: () => upgrade(s) }] : []),
                                            '-',
                                            {
                                                label: 'Cancel subscription', icon: 'trash', danger: true,
                                                onClick: () => modal.confirm({
                                                    title: 'Cancel subscription',
                                                    message: `Cancel ${s.customer}'s ${s.plan} subscription? Billing stops at the end of the cycle.`,
                                                    confirmLabel: 'Cancel subscription',
                                                    danger: true,
                                                    onConfirm: () => {
                                                        Store.update('subscriptions', s.id, { status: 'Cancelled', renewal: '—' });
                                                        Toast.success('Subscription cancelled');
                                                    },
                                                }),
                                            },
                                        ]}
                                    >
                                        <IconBtn title="More options" icon="dots" />
                                    </DropdownMenu>
                                </div>
                            </td>
                        </tr>
                    ))}
                </DataTable>
            </TableContainer>
        </>
    );
}
