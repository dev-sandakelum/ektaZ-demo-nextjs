'use client';

// Purchasing view — React port of js/modules/purchasing.js: PO table with
// approve/receive/cancel workflow + supplier list.

import { useMemo, useState } from 'react';
import { useCollection, useModal } from '@/components/modules/hooks';
import ScrollCue from '@/components/ui/ScrollCue';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { isoDate } from '@/lib/format';
import { Field, collector } from '@/components/ui/Field';
import {
    PageHeader, Btn, IconBtn, KpiGrid, KpiCard, Card, TableContainer, DataTable, StatusBadge,
} from '@/components/ui/primitives';

const STATUS_FLOW = { Pending: 'Approved', Approved: 'Received', Received: null };
const STATUS_TONE = { Pending: 'warning', Approved: 'info', Received: 'success', Cancelled: 'error' };

export default function PurchasingView() {
    const modal = useModal();
    const pos = useCollection('purchaseOrders');
    const suppliers = useCollection('suppliers');
    const [tab, setTab] = useState('all');

    const pending = pos.filter((p) => p.status === 'Pending');
    const visible = useMemo(() => (tab === 'all' ? pos : pos.filter((p) => p.status === tab)), [pos, tab]);

    const openPOForm = () => {
        const form = collector({ supplier: '', items: '', amount: '', expected: '' });
        modal.form({
            title: 'New purchase order',
            submitLabel: 'Create PO',
            children: (
                <>
                    <Field name="supplier" label="Supplier" type="select" required options={suppliers.map((s) => s.name)} {...form.bind('supplier')} />
                    <Field name="items" label="Items" required placeholder="Monitors (4), docks (2)" {...form.bind('items')} />
                    <div className="form-row">
                        <Field name="amount" label="Amount (USD)" type="number" min={1} required {...form.bind('amount')} half />
                        <Field name="expected" label="Expected delivery" type="date" required {...form.bind('expected')} half />
                    </div>
                </>
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.supplier || !v.items || !v.amount || !v.expected) { Toast.error('Fill in the required fields'); return false; }
                Store.create('purchaseOrders', {
                    ...v, amount: Number(v.amount),
                    id: Store.nextId('purchaseOrders', 'PO'),
                    status: 'Pending', date: isoDate(),
                });
                Toast.success('Purchase order created — pending approval');
            },
        });
    };

    const openSupplierForm = () => {
        const form = collector({ name: '', contact: '', phone: '', rating: 4 });
        modal.form({
            title: 'Add supplier',
            submitLabel: 'Add supplier',
            children: (
                <>
                    <Field name="name" label="Supplier name" required {...form.bind('name')} />
                    <Field name="contact" label="Contact email" type="email" required {...form.bind('contact')} />
                    <Field name="phone" label="Phone" type="tel" required {...form.bind('phone')} />
                    <Field name="rating" label="Rating (1–5)" type="number" min={1} max={5} step={0.1} required {...form.bind('rating')} />
                </>
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.name || !v.contact || !v.phone) { Toast.error('Fill in the required fields'); return false; }
                Store.create('suppliers', { ...v, rating: Number(v.rating), orders: 0, id: Store.nextId('suppliers', 'SUP') });
                Toast.success(`Supplier ${v.name} added`);
            },
        });
    };

    const advance = (po) => {
        const next = STATUS_FLOW[po.status];
        if (!next) return;
        modal.confirm({
            title: next === 'Approved' ? 'Approve PO' : 'Receive goods',
            message: next === 'Approved'
                ? `Approve ${po.id} (${po.items}) for $${po.amount.toLocaleString('en-US')}?`
                : `Mark ${po.id} as received? Stock will be updated in Inventory.`,
            confirmLabel: next,
            onConfirm: () => {
                Store.update('purchaseOrders', po.id, { status: next });
                Toast.success(next === 'Received' ? `${po.id} received — goods booked in` : `${po.id} approved`);
            },
        });
    };

    const cancel = (id) => modal.confirm({
        title: 'Cancel PO',
        message: `Cancel purchase order ${id}?`,
        confirmLabel: 'Cancel PO',
        danger: true,
        onConfirm: () => { Store.update('purchaseOrders', id, { status: 'Cancelled' }); Toast.success(`${id} cancelled`); },
    });

    return (
        <>
            <PageHeader title="Purchasing" description="Purchase orders, approvals, and suppliers">
                <Btn variant="primary" icon="plus" onClick={openPOForm}>New purchase order</Btn>
            </PageHeader>

            <KpiGrid>
                <KpiCard label="Open POs" value={pos.filter((p) => p.status !== 'Received' && p.status !== 'Cancelled').length} change={`${pending.length} awaiting approval`} />
                <KpiCard label="Committed spend" value={`$${pos.filter((p) => !['Received', 'Cancelled'].includes(p.status)).reduce((s, p) => s + p.amount, 0).toLocaleString('en-US')}`} change="pending + approved" />
                <KpiCard label="Suppliers" value={suppliers.length} change={`avg rating ${(suppliers.reduce((s, x) => s + x.rating, 0) / (suppliers.length || 1)).toFixed(1)}/5`} />
                <KpiCard label="Received (all time)" value={pos.filter((p) => p.status === 'Received').length} change="completed orders" />
            </KpiGrid>

            <div className="dashboard-grid" style={{ '--dashboard-cols': '1.7fr 1fr'  }}>
                <Card
                    title="Purchase orders"
                    subtitle="approve, receive, or cancel"
                    actions={
                        <div className="filter-tabs">
                            {[['all', 'All'], ['Pending', 'Pending'], ['Approved', 'Approved']].map(([key, label]) => (
                                <button
                                    key={key}
                                    type="button"
                                    className={`filter-tab${tab === key ? ' active' : ''}`}
                                    onClick={() => setTab(key)}
                                >{label}</button>
                            ))}
                        </div>
                    }
                    flush
                >
                    <ScrollCue className="table-scroll">
                        <DataTable head={[
                            { label: 'PO' }, { label: 'Supplier' }, { label: 'Items' }, { label: 'Amount' },
                            { label: 'Status' }, { label: 'Expected' }, { label: '' },
                        ]}>
                            {visible.map((po) => (
                                <tr key={po.id} data-status={po.status}>
                                    <td className="mono table-primary">{po.id}</td>
                                    <td>{po.supplier}</td>
                                    <td className="table-secondary">{po.items}</td>
                                    <td className="table-value">${Number(po.amount).toLocaleString('en-US')}</td>
                                    <td><StatusBadge status={po.status} tone={STATUS_TONE[po.status] || 'neutral'} /></td>
                                    <td className="table-secondary mono">{po.expected}</td>
                                    <td>
                                        <div className="table-actions">
                                            {STATUS_FLOW[po.status] ? (
                                                <>
                                                    <Btn size="sm" variant="primary" onClick={() => advance(po)}>
                                                        {STATUS_FLOW[po.status] === 'Approved' ? 'Approve' : 'Receive'}
                                                    </Btn>
                                                    <IconBtn title="Cancel PO" icon="close" onClick={() => cancel(po.id)} />
                                                </>
                                            ) : null}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </DataTable>
                    </ScrollCue>
                </Card>

                <Card
                    title="Suppliers"
                    actions={<Btn size="sm" onClick={openSupplierForm}>Add</Btn>}
                >
                    <div className="product-list">
                        {suppliers.map((s) => (
                            <div className="product-item" key={s.id}>
                                <div className="product-row">
                                    <div>
                                        <span className="product-name">{s.name}</span>
                                        <span className="product-category">{s.orders} orders</span>
                                    </div>
                                    <div className="product-amount">{s.rating.toFixed(1)} ★</div>
                                </div>
                                <div className="product-row">
                                    <span className="product-count mono">{s.contact}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>
        </>
    );
}
