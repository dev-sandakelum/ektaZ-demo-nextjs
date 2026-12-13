'use client';

// Orders view — React port of js/modules/orders.js: card grid, CRUD with an
// items editor, status flow, bulk select/complete/export/delete.

import { useMemo, useState } from 'react';
import { useCollection, useModal } from '@/components/modules/hooks';
import ScrollCue from '@/components/ui/ScrollCue';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { exportCSV } from '@/lib/csv';
import { itemsTotal } from '@/lib/format';
import { Field, collector } from '@/components/ui/Field';
import { ItemEditor } from '@/components/ui/ItemEditor';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import {
    PageHeader, Btn, IconBtn, KpiGrid, FiltersBar, SearchBox, EmptyState,
    DetailGrid, DetailItem, DetailList, DetailRow, StatusBadge,
} from '@/components/ui/primitives';

const STATUS_FLOW = { 'In progress': 'Ready', Ready: 'Completed', Attention: 'In progress', Completed: null };
const STATUS_TONE = { Ready: 'success', 'In progress': 'info', Completed: 'success', Attention: 'warning' };
const nextAction = (s) => ({ 'In progress': 'Mark ready', Ready: 'Complete', Attention: 'Resume' }[s] || 'Process');

export default function OrdersView() {
    const modal = useModal();
    const orders = useCollection('orders');
    const customers = useCollection('customers');
    const [tab, setTab] = useState('all');
    const [query, setQuery] = useState('');
    const [selected, setSelected] = useState(() => new Set());

    const counts = {
        all: orders.length,
        'in progress': orders.filter((o) => o.status === 'In progress').length,
        completed: orders.filter((o) => o.status === 'Completed').length,
        ready: orders.filter((o) => o.status === 'Ready').length,
    };

    const visible = useMemo(() => {
        let list = orders;
        if (tab !== 'all') list = list.filter((o) => o.status.toLowerCase() === tab);
        if (query) {
            const q = query.toLowerCase();
            list = list.filter((o) => `${o.id} ${o.customer} ${o.channel} ${o.status}`.toLowerCase().includes(q));
        }
        return list;
    }, [orders, tab, query]);

    const customerOptions = customers.length ? customers.map((c) => c.name) : ['Acme Corporation', 'TechStart Inc', 'Global Solutions'];

    const toggle = (id) => setSelected((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id); else next.add(id);
        return next;
    });
    const allVisibleSelected = visible.length > 0 && visible.every((o) => selected.has(o.id));
    const toggleAll = () => setSelected((prev) => {
        const next = new Set(prev);
        if (allVisibleSelected) visible.forEach((o) => next.delete(o.id));
        else visible.forEach((o) => next.add(o.id));
        return next;
    });

    /* ---------- create / edit ---------- */
    const openOrderForm = (order = null) => {
        const items0 = order?.items?.length ? order.items : [{ name: '', qty: 1, price: 0 }];
        const form = collector({
            customer: order?.customer || '',
            channel: order?.channel || 'Online',
            status: order?.status || 'In progress',
        });
        let items = [...items0];

        modal.form({
            title: order ? `Edit ${order.id}` : 'Create order',
            submitLabel: order ? 'Save changes' : 'Create order',
            children: (
                <OrderFormFields form={form} customerOptions={customerOptions} items={items0} onItems={(v) => (items = v)} />
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.customer || !v.channel || !v.status) { Toast.error('Fill in the required fields'); return false; }
                const clean = items
                    .map((it) => ({ name: String(it.name || '').trim(), qty: parseInt(it.qty) || 0, price: parseFloat(it.price) || 0 }))
                    .filter((it) => it.name && it.qty > 0);
                if (!clean.length) { Toast.error('Add at least one item'); return false; }
                const total = itemsTotal(clean);
                if (order) {
                    Store.update('orders', order.id, {
                        customer: v.customer, channel: v.channel, status: v.status,
                        items: clean, quantity: clean.reduce((s, i) => s + i.qty, 0), price: total,
                    });
                    Toast.success(`Order ${order.id} updated`);
                } else {
                    const now = new Date();
                    const record = {
                        id: Store.nextId('orders', 'ORD'),
                        customer: v.customer, channel: v.channel, status: v.status,
                        date: now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                        time: now.toTimeString().slice(0, 5),
                        items: clean, quantity: clean.reduce((s, i) => s + i.qty, 0), price: total,
                        createdAt: now.toISOString(),
                    };
                    Store.create('orders', record);
                    Toast.success(`Order ${record.id} created`);
                }
            },
        });
    };

    const viewOrder = (id) => {
        const order = orders.find((o) => o.id === id);
        if (!order) return;
        const subtotal = itemsTotal(order.items);
        const tax = 0;
        modal.detail({
            title: `Order ${order.id}`,
            wide: true,
            content: (
                <>
                    <DetailGrid>
                        <DetailItem label="Status"><StatusBadge status={order.status} tone={STATUS_TONE[order.status]} /></DetailItem>
                        <DetailItem label="Channel">{order.channel}</DetailItem>
                        <DetailItem label="Customer">{order.customer}</DetailItem>
                        <DetailItem label="Placed"><span className="mono">{order.date} · {order.time}</span></DetailItem>
                    </DetailGrid>
                    <h3>Items</h3>
                    <ScrollCue className="table-scroll">
                        <table className="data-table">
                            <thead><tr><th>Item</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead>
                            <tbody>
                                {(order.items || []).map((it, i) => (
                                    <tr key={i}>
                                        <td>{it.name}</td>
                                        <td className="mono">{it.qty}</td>
                                        <td className="mono">${Number(it.price).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                                        <td className="table-value">${(it.qty * it.price).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </ScrollCue>
                    <h3>Summary</h3>
                    <DetailList>
                        <DetailRow label="Subtotal"><span className="mono">${subtotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span></DetailRow>
                        <DetailRow label="Tax"><span className="mono">${tax.toFixed(2)}</span></DetailRow>
                        <DetailRow label="Total"><span className="mono">${(subtotal + tax).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span></DetailRow>
                    </DetailList>
                </>
            ),
            actions: [
                { label: 'Edit', primary: true, onClick: () => openOrderForm(order) },
                { label: 'Delete', danger: true, onClick: () => deleteOrder(id) },
            ],
        });
    };

    const deleteOrder = (id) => {
        modal.confirm({
            title: 'Delete order',
            message: `Are you sure you want to delete order ${id}? This cannot be undone.`,
            confirmLabel: 'Delete',
            danger: true,
            onConfirm: () => {
                if (Store.delete('orders', id)) Toast.success(`Order ${id} deleted`);
                else Toast.error('Failed to delete order');
            },
        });
    };

    const processOrder = (id) => {
        const order = orders.find((o) => o.id === id);
        if (!order) return;
        const next = STATUS_FLOW[order.status];
        if (!next) { Toast.info('Order is already completed'); return; }
        modal.confirm({
            title: 'Update status',
            message: `Move order ${id} from "${order.status}" to "${next}"?`,
            confirmLabel: nextAction(order.status),
            onConfirm: () => {
                Store.update('orders', id, { status: next });
                Toast.success(`Order ${id} → ${next}`);
            },
        });
    };

    const bulkStatus = (status) => {
        if (!selected.size) { Toast.warning('Select orders first'); return; }
        selected.forEach((id) => Store.update('orders', id, { status }));
        Toast.success(`${selected.size} orders marked ${status.toLowerCase()}`);
        setSelected(new Set());
    };

    const bulkExport = () => {
        const list = orders.filter((o) => selected.has(o.id));
        if (!list.length) { Toast.warning('Select orders first'); return; }
        exportCSV(list, 'orders-export.csv');
        Toast.success(`${list.length} orders exported`);
    };

    const bulkDelete = () => {
        if (!selected.size) { Toast.warning('Select orders first'); return; }
        modal.confirm({
            title: 'Delete orders',
            message: `Delete ${selected.size} selected order${selected.size === 1 ? '' : 's'}? This cannot be undone.`,
            confirmLabel: 'Delete',
            danger: true,
            onConfirm: () => {
                selected.forEach((id) => Store.delete('orders', id));
                Toast.success(`${selected.size} orders deleted`);
                setSelected(new Set());
            },
        });
    };

    return (
        <>
            <PageHeader title="Orders" description="Process and track customer orders and fulfillment">
                <Btn variant="primary" icon="plus" onClick={() => openOrderForm()}>Create order</Btn>
            </PageHeader>

            <div className={`bulk-bar${selected.size ? ' show' : ''}`} id="ordersBulkBar">
                <span className="bulk-count" id="ordersBulkCount">{selected.size} selected</span>
                <div className="spacer" />
                <Btn size="sm" onClick={() => bulkStatus('Completed')}>Mark completed</Btn>
                <Btn size="sm" onClick={bulkExport}>Export selected</Btn>
                <Btn size="sm" variant="danger" onClick={bulkDelete}>Delete</Btn>
            </div>

            <FiltersBar
                active={tab}
                onTab={setTab}
                tabs={[
                    { key: 'all', label: 'All orders', count: counts.all },
                    { key: 'in progress', label: 'In progress', count: counts['in progress'] },
                    { key: 'completed', label: 'Completed', count: counts.completed },
                    { key: 'ready', label: 'Ready', count: counts.ready },
                ]}
            >
                <SearchBox placeholder="Search orders" value={query} onChange={setQuery} />
            </FiltersBar>

            {!visible.length ? (
                <EmptyState title="No orders match" text="Try clearing the search or filters, or create a new order.">
                    <Btn variant="primary" onClick={() => openOrderForm()}>Create order</Btn>
                </EmptyState>
            ) : (
                <div className="orders-grid" id="ordersGrid">
                    {visible.map((order) => (
                        <div className="order-card" data-order-id={order.id} key={order.id}>
                            <div className="order-header">
                                <div className="order-customer">
                                    <input
                                        type="checkbox"
                                        className="checkbox"
                                        checked={selected.has(order.id)}
                                        onChange={() => toggle(order.id)}
                                        aria-label={`Select ${order.id}`}
                                    />
                                    <div className="customer-avatar">{order.customer.charAt(0)}</div>
                                    <div>
                                        <div className="customer-name">{order.customer}</div>
                                        <div className="order-id">{order.id}</div>
                                    </div>
                                </div>
                                <StatusBadge status={order.status} tone={STATUS_TONE[order.status] || 'neutral'} />
                            </div>
                            <div className="order-details">
                                <div className="order-detail-item">
                                    <div className="order-detail-label">Channel</div>
                                    <div className="order-detail-value">{order.channel}</div>
                                </div>
                                <div className="order-detail-item">
                                    <div className="order-detail-label">Placed</div>
                                    <div className="order-detail-value">{order.date} · {order.time}</div>
                                </div>
                                <div className="order-detail-item">
                                    <div className="order-detail-label">Items</div>
                                    <div className="order-detail-value">{(order.items || []).length} · {order.quantity} units</div>
                                </div>
                                <div className="order-detail-item">
                                    <div className="order-detail-label">Total</div>
                                    <div className="order-detail-value order-price">${Number(order.price).toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
                                </div>
                            </div>
                            <div className="order-actions">
                                <Btn size="sm" onClick={() => viewOrder(order.id)}>View</Btn>
                                <Btn
                                    size="sm" variant="primary"
                                    disabled={order.status === 'Completed'}
                                    onClick={() => processOrder(order.id)}
                                >
                                    {order.status === 'Completed' ? 'Done' : nextAction(order.status)}
                                </Btn>
                                <DropdownMenu
                                    items={[
                                        { label: 'View details', icon: 'eye', onClick: () => viewOrder(order.id) },
                                        { label: 'Edit order', icon: 'edit', onClick: () => openOrderForm(order) },
                                        '-',
                                        {
                                            label: 'Export as CSV', icon: 'download',
                                            onClick: () => { exportCSV([order], `${order.id}.csv`); Toast.success(`${order.id} exported`); },
                                        },
                                        { label: 'Delete order', icon: 'trash', danger: true, onClick: () => deleteOrder(order.id) },
                                    ]}
                                >
                                    <IconBtn title="More options" icon="dots" />
                                </DropdownMenu>
                            </div>
                        </div>
                    ))}
                </div>
            )}
            {/* select-all control lives visually with the grid header when needed */}
            {visible.length ? (
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 12, fontSize: 13, color: 'var(--ink-2)', cursor: 'pointer' }}>
                    <input type="checkbox" className="checkbox" aria-label="Select all orders" checked={allVisibleSelected} onChange={toggleAll} />
                    {allVisibleSelected ? 'Deselect all' : 'Select all visible orders'}
                </label>
            ) : null}
        </>
    );
}

function OrderFormFields({ form, customerOptions, items, onItems }) {
    const [rows, setRows] = useState(items);
    const apply = (next) => { setRows(next); onItems(next); };
    return (
        <>
            <Field name="customer" label="Customer" type="select" required options={customerOptions} {...form.bind('customer')} />
            <Field name="channel" label="Channel" type="select" required options={['Online', 'Phone', 'Email']} {...form.bind('channel')} />
            <Field name="status" label="Status" type="select" required options={['In progress', 'Ready', 'Completed', 'Attention']} {...form.bind('status')} />
            <div className="form-field">
                <label>Items</label>
                <ItemEditor
                    items={rows}
                    onChange={apply}
                    labels={{ desc: 'Item', descKey: 'name', descPlaceholder: 'Item name', add: '+ Add item', total: 'Total' }}
                />
            </div>
        </>
    );
}
