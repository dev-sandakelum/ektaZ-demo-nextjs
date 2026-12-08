'use client';

// Services view — implements upstream issue #5: Services Management Module
// with CRM integration. Four tabs:
//   Catalog    — service cards with plan grids, full CRUD + plan builder
//   Bundles    — packaged offerings with automatic discount pricing
//   Quotes     — multi-service quote builder, discounts, status, print doc
//   Analytics  — MRR/ARR, churn, revenue breakdown, subscription health,
//                renewal pipeline, delivery tracking
//
// Integrations live in the other views: Sales deals carry services (value
// auto-calculated), Invoices generates invoices from quotes and posts
// recurring billing, Reports has a services report.

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCollection, useModal } from '@/components/modules/hooks';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { exportCSV } from '@/lib/csv';
import { fmtDate, fmtMoney, itemsTotal, isoDate } from '@/lib/format';
import { Field, collector } from '@/components/ui/Field';
import { ItemEditor } from '@/components/ui/ItemEditor';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import { BarChart, PieChart } from '@/components/charts/Charts';
import {
    PageHeader, Btn, IconBtn, KpiGrid, KpiCard, Card, FiltersBar, SearchBox,
    TableContainer, DataTable, StatusBadge, DetailGrid, DetailItem, DetailList,
    DetailRow, EmptyState, ProgressBar,
} from '@/components/ui/primitives';

const STATUS_TONE = { Active: 'success', Retired: 'neutral', Draft: 'neutral' };
const DELIVERY_TONE = { Delivered: 'success', 'In delivery': 'info', 'On hold': 'warning', Cancelled: 'error' };
const QUOTE_TONE = { Draft: 'neutral', Sent: 'info', Accepted: 'success', Declined: 'error', Expired: 'warning' };
const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;
const money2 = (n) => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

/* Recurring value of a service order (annual plans normalized to monthly). */
const monthlyValue = (o) => (o.recurring ? (o.cycle === 'Annual' ? o.price / 12 : o.price) : 0);

export default function ServicesView() {
    const modal = useModal();
    const router = useRouter();
    const services = useCollection('services');
    const bundles = useCollection('bundles');
    const quotes = useCollection('quotes');
    const serviceOrders = useCollection('serviceOrders');
    const deals = useCollection('deals');
    const customers = useCollection('customers');
    const subscriptions = useCollection('subscriptions');
    const [tab, setTab] = useState('catalog');
    const [query, setQuery] = useState('');

    const filterByQuery = (list, text) => (query
        ? list.filter((x) => text(x).toLowerCase().includes(query.toLowerCase()))
        : list);

    const visibleServices = useMemo(
        () => filterByQuery(services, (s) => `${s.name} ${s.category} ${s.type} ${s.status} ${s.description}`),
        [services, query],
    );
    const visibleBundles = useMemo(
        () => filterByQuery(bundles, (b) => `${b.name} ${b.description}`),
        [bundles, query],
    );
    const visibleQuotes = useMemo(
        () => filterByQuery(quotes, (q) => `${q.id} ${q.customer} ${q.status}`),
        [quotes, query],
    );

    /* ---------- shared derived metrics ---------- */
    const metrics = useMemo(() => {
        const activeSubs = subscriptions.filter((s) => s.status === 'Active');
        const subMrr = activeSubs.reduce((s, x) => s + (x.cycle === 'Annual' ? x.amount / 12 : x.amount), 0);
        const orderMrr = serviceOrders.filter((o) => o.recurring && o.status !== 'Cancelled').reduce((s, o) => s + monthlyValue(o), 0);
        const churned = subscriptions.filter((s) => s.status === 'Cancelled').length;
        return {
            mrr: subMrr + orderMrr,
            serviceCount: services.filter((s) => s.status === 'Active').length,
            recurringCount: services.filter((s) => s.type === 'Recurring' && s.status === 'Active').length,
            activeSubs: activeSubs.length,
            churnRate: subscriptions.length ? (churned / subscriptions.length) * 100 : 0,
            churned,
            orderMrr,
            subMrr,
        };
    }, [subscriptions, serviceOrders, services]);

    /* =================================================================
     * Catalog tab
     * ================================================================= */
    const openServiceForm = (service = null) => {
        const form = collector({
            name: service?.name || '',
            category: service?.category || 'SaaS',
            type: service?.type || 'Recurring',
            status: service?.status || 'Active',
            unit: service?.unit || 'per month',
            description: service?.description || '',
        });
        let plans = service?.plans?.length
            ? service.plans.map((p) => ({ ...p }))
            : [{ name: '', price: '', cycle: 'mo', features: '' }];
        modal.form({
            title: service ? `Edit ${service.name}` : 'Add service',
            submitLabel: service ? 'Save changes' : 'Add service',
            wide: true,
            children: (
                <ServiceFormFields
                    form={form}
                    plans0={plans}
                    onPlans={(next) => { plans = next; }}
                />
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.name || !v.unit) { Toast.error('Fill in the service name and unit'); return false; }
                const cleanPlans = plans
                    .map((p) => ({
                        name: String(p.name || '').trim(),
                        price: Number(p.price) || 0,
                        cycle: v.type === 'Recurring' ? 'mo' : p.cycle || 'one-time',
                        features: String(p.features || '').split(',').map((f) => f.trim()).filter(Boolean),
                    }))
                    .filter((p) => p.name);
                if (!cleanPlans.length) { Toast.error('Add at least one plan'); return false; }
                if (service) {
                    Store.update('services', service.id, { ...v, plans: cleanPlans });
                    Toast.success(`Service ${v.name} updated`);
                } else {
                    Store.create('services', { ...v, plans: cleanPlans, id: Store.nextId('services', 'SRV') });
                    Toast.success(`Service ${v.name} added`);
                }
            },
        });
    };

    const viewService = (id) => {
        const s = services.find((x) => x.id === id);
        if (!s) return;
        const sold = serviceOrders.filter((o) => o.serviceId === s.id);
        const recurringMrr = sold.filter((o) => o.recurring && o.status !== 'Cancelled').reduce((sum, o) => sum + monthlyValue(o), 0);
        modal.detail({
            title: s.name,
            wide: true,
            content: (
                <>
                    <DetailGrid>
                        <DetailItem label="Category">{s.category}</DetailItem>
                        <DetailItem label="Type"><StatusBadge status={s.type} tone={s.type === 'Recurring' ? 'info' : 'neutral'} /></DetailItem>
                        <DetailItem label="Status"><StatusBadge status={s.status} tone={STATUS_TONE[s.status] || 'neutral'} /></DetailItem>
                        <DetailItem label="Unit"><span className="mono">{s.unit}</span></DetailItem>
                    </DetailGrid>
                    {s.description ? <><h3>Description</h3><p>{s.description}</p></> : null}
                    <h3>Plans ({s.plans.length})</h3>
                    <div className="plan-grid">
                        {s.plans.map((p) => (
                            <div className="plan-card" key={p.name}>
                                <div className="plan-name">{p.name}</div>
                                <div className="plan-price mono">
                                    {p.price ? money2(p.price) : 'Custom'}
                                    <span className="plan-cycle">{p.cycle === 'hourly' ? '/hr' : p.cycle === 'mo' ? '/mo' : ''}</span>
                                </div>
                                <ul className="plan-features">
                                    {p.features.map((f) => <li key={f}>{f}</li>)}
                                </ul>
                            </div>
                        ))}
                    </div>
                    <h3>Sold on deals ({sold.length})</h3>
                    {sold.length ? (
                        <TableContainer>
                            <DataTable head={[{ label: 'Order' }, { label: 'Customer' }, { label: 'Plan' }, { label: 'Price' }, { label: 'Delivery' }]}>
                                {sold.map((o) => (
                                    <tr key={o.id}>
                                        <td className="mono">{o.id}</td>
                                        <td>{o.customer}</td>
                                        <td className="table-secondary">{o.plan}</td>
                                        <td className="table-value mono">{money2(o.price)}</td>
                                        <td><StatusBadge status={o.status} tone={DELIVERY_TONE[o.status] || 'neutral'} /></td>
                                    </tr>
                                ))}
                            </DataTable>
                        </TableContainer>
                    ) : <p>Not sold on any deal yet.</p>}
                    {recurringMrr > 0 ? (
                        <p style={{ marginTop: 10 }}><strong>{money(recurringMrr)}/mo</strong> recurring from this service's orders.</p>
                    ) : null}
                </>
            ),
            actions: [
                { label: 'Edit', primary: true, onClick: () => openServiceForm(s) },
                { label: 'Delete', danger: true, onClick: () => deleteService(s.id) },
            ],
        });
    };

    const deleteService = (id) => {
        const s = services.find((x) => x.id === id);
        const inUse = serviceOrders.some((o) => o.serviceId === id);
        modal.confirm({
            title: 'Delete service',
            message: inUse
                ? `${s?.name} is attached to ${serviceOrders.filter((o) => o.serviceId === id).length} service order(s). Delete it anyway? Existing orders keep their data.`
                : `Are you sure you want to delete ${s?.name || 'this service'}?`,
            confirmLabel: 'Delete',
            danger: true,
            onConfirm: () => {
                if (Store.delete('services', id)) Toast.success(`Service ${s?.name} deleted`);
            },
        });
    };

    /* =================================================================
     * Bundles tab
     * ================================================================= */
    const bundleTotals = (b) => {
        const gross = (b.items || []).reduce((s, it) => s + (Number(it.price) || 0), 0);
        const discount = (gross * (Number(b.discountPct) || 0)) / 100;
        return { gross, discount, net: gross - discount };
    };

    const openBundleForm = (bundle = null) => {
        const form = collector({
            name: bundle?.name || '',
            description: bundle?.description || '',
            discountPct: bundle?.discountPct ?? 10,
            status: bundle?.status || 'Active',
        });
        let items = bundle?.items?.length
            ? bundle.items.map((it) => ({ ...it }))
            : [{ serviceId: '', plan: '', price: '' }];
        modal.form({
            title: bundle ? `Edit ${bundle.name}` : 'Create bundle',
            submitLabel: bundle ? 'Save changes' : 'Create bundle',
            wide: true,
            children: (
                <BundleFormFields
                    form={form}
                    services={services}
                    items0={items}
                    onItems={(next) => { items = next; }}
                />
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.name) { Toast.error('Fill in the bundle name'); return false; }
                const clean = items
                    .map((it) => {
                        const svc = services.find((x) => x.id === it.serviceId);
                        return {
                            serviceId: it.serviceId,
                            serviceName: svc?.name || '',
                            plan: it.plan || svc?.plans?.[0]?.name || '',
                            price: Number(it.price) || 0,
                        };
                    })
                    .filter((it) => it.serviceId && it.plan);
                if (!clean.length) { Toast.error('Add at least one service to the bundle'); return false; }
                if (Number(v.discountPct) < 0 || Number(v.discountPct) > 90) { Toast.error('Discount must be between 0 and 90%'); return false; }
                if (bundle) {
                    Store.update('bundles', bundle.id, { ...v, discountPct: Number(v.discountPct), items: clean });
                    Toast.success(`Bundle ${v.name} updated`);
                } else {
                    Store.create('bundles', { ...v, discountPct: Number(v.discountPct), items: clean, id: Store.nextId('bundles', 'BND') });
                    Toast.success(`Bundle ${v.name} created`);
                }
            },
        });
    };

    const viewBundle = (id) => {
        const b = bundles.find((x) => x.id === id);
        if (!b) return;
        const t = bundleTotals(b);
        modal.detail({
            title: b.name,
            wide: true,
            content: (
                <>
                    <DetailGrid>
                        <DetailItem label="Status"><StatusBadge status={b.status} tone={STATUS_TONE[b.status] || 'neutral'} /></DetailItem>
                        <DetailItem label="Discount"><span className="mono">{b.discountPct}%</span></DetailItem>
                        <DetailItem label="Services"><span className="mono">{b.items.length}</span></DetailItem>
                        <DetailItem label="Bundle price"><span className="mono">{money(t.net)}</span></DetailItem>
                    </DetailGrid>
                    {b.description ? <><h3>Description</h3><p>{b.description}</p></> : null}
                    <h3>Contents</h3>
                    <TableContainer>
                        <DataTable head={[{ label: 'Service' }, { label: 'Plan' }, { label: 'List price', style: { textAlign: 'right' } }]}>
                            {b.items.map((it, i) => (
                                <tr key={i}>
                                    <td>{it.serviceName}</td>
                                    <td className="table-secondary">{it.plan}</td>
                                    <td className="table-value mono" style={{ textAlign: 'right' }}>{money2(it.price)}</td>
                                </tr>
                            ))}
                            <tr>
                                <td colSpan={2}><strong>Bundle total (−{b.discountPct}%)</strong></td>
                                <td className="table-value mono" style={{ textAlign: 'right' }}><strong>{money2(t.net)}</strong></td>
                            </tr>
                        </DataTable>
                    </TableContainer>
                    <h3>Quote it</h3>
                    <p>Start a quote with this bundle from the Quotes tab — the discounted price is carried over as a line item.</p>
                </>
            ),
            actions: [
                { label: 'Quote this bundle', primary: true, onClick: () => openQuoteForm(null, b) },
                { label: 'Edit', onClick: () => openBundleForm(b) },
                { label: 'Delete', danger: true, onClick: () => { Store.delete('bundles', b.id); Toast.success('Bundle deleted'); } },
            ],
        });
    };

    /* =================================================================
     * Quotes tab
     * ================================================================= */
    const quoteTotals = (q) => {
        const subtotal = itemsTotal(q.items || []);
        const discount = (subtotal * (Number(q.discountPct) || 0)) / 100;
        return { subtotal, discount, total: subtotal - discount };
    };

    const openQuoteForm = (quote = null, bundle = null) => {
        const fromBundle = !!bundle && !quote;
        const items0 = quote?.items?.length
            ? quote.items.map((it) => ({ ...it }))
            : fromBundle
                ? [{ description: `${bundle.name} bundle`, qty: 1, price: Math.round(bundleTotals(bundle).net) }]
                : [{ description: '', qty: 1, price: 0 }];
        const form = collector({
            customer: quote?.customer || '',
            date: quote?.date || isoDate(),
            validUntil: quote?.validUntil || '',
            status: quote?.status || 'Draft',
            discountPct: quote?.discountPct ?? 0,
            notes: quote?.notes || '',
        });
        let items = [...items0];
        modal.form({
            title: quote ? `Edit ${quote.id}` : fromBundle ? `Quote ${bundle.name}` : 'New quote',
            submitLabel: quote ? 'Save changes' : 'Create quote',
            wide: true,
            children: (
                <QuoteFormFields
                    form={form}
                    customerOptions={customers.map((c) => c.name)}
                    services={services}
                    bundles={bundles}
                    items0={items}
                    onItems={(next) => { items = next; }}
                />
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.customer || !v.date || !v.validUntil) { Toast.error('Fill in the required fields'); return false; }
                if (v.validUntil < v.date) { Toast.error('Valid-until date cannot be before the quote date'); return false; }
                const cleanItems = items
                    .map((it) => ({ description: String(it.description || '').trim(), qty: parseInt(it.qty) || 0, price: parseFloat(it.price) || 0 }))
                    .filter((it) => it.description && it.qty > 0);
                if (!cleanItems.length) { Toast.error('Add at least one line item'); return false; }
                const record = { ...v, discountPct: Number(v.discountPct) || 0, items: cleanItems };
                if (quote) {
                    Store.update('quotes', quote.id, record);
                    Toast.success(`Quote ${quote.id} updated`);
                } else {
                    const created = Store.create('quotes', { ...record, id: Store.nextId('quotes', 'QUO') });
                    Toast.success(`Quote ${created.id} created — ${money(quoteTotals(created).total)}`);
                }
            },
        });
    };

    const viewQuote = (id) => {
        const q = quotes.find((x) => x.id === id);
        if (!q) return;
        const t = quoteTotals(q);
        const customer = customers.find((c) => c.name === q.customer);
        const generated = invoicesForQuote(q).length;
        modal.detail({
            title: `Quote ${q.id}`,
            wide: true,
            content: (
                <div className="print-area">
                    <div className="quote-doc">
                        <header className="inv-head">
                            <div className="inv-head-left">
                                <div className="inv-title" style={{ fontSize: 24 }}>QUOTE</div>
                                <div className="inv-meta">
                                    <div className="inv-meta-row"><span className="inv-meta-label">No.</span><span className="inv-meta-value mono">{q.id}</span></div>
                                    <div className="inv-meta-row"><span className="inv-meta-label">Date</span><span className="inv-meta-value mono">{fmtDate(q.date)}, {new Date(q.date + 'T00:00:00').getFullYear()}</span></div>
                                    <div className="inv-meta-row"><span className="inv-meta-label">Valid until</span><span className="inv-meta-value mono">{fmtDate(q.validUntil)}, {new Date(q.validUntil + 'T00:00:00').getFullYear()}</span></div>
                                </div>
                                <div className="inv-status"><span className="inv-status-dot" />{q.status}</div>
                            </div>
                            <div className="inv-head-right">
                                <div className="inv-from-name">Ektazept, Inc.</div>
                                <div className="inv-from-lines">ektazept.io<br />billing@ektazept.io</div>
                            </div>
                        </header>
                        <div className="inv-bill-to">
                            <div className="inv-bill-label">PREPARED FOR</div>
                            <div className="inv-bill-name">{q.customer}</div>
                            {customer?.contact ? <div className="inv-bill-lines">{customer.contact}</div> : null}
                            {customer?.email ? <div className="inv-bill-lines mono">{customer.email}</div> : null}
                        </div>
                        <table className="inv-table">
                            <thead>
                                <tr>
                                    <th className="inv-col-desc">Description</th>
                                    <th className="inv-col-qty">Qty</th>
                                    <th className="inv-col-price">Unit price</th>
                                    <th className="inv-col-amt">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                {q.items.map((it, i) => (
                                    <tr key={i}>
                                        <td className="inv-col-desc">{it.description}</td>
                                        <td className="inv-col-qty mono">{it.qty}</td>
                                        <td className="inv-col-price mono">{money2(it.price)}</td>
                                        <td className="inv-col-amt mono">{money2(it.qty * it.price)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <div className="inv-totals">
                            <div className="inv-totals-inner">
                                <div className="inv-totals-row"><span>Subtotal</span><span className="mono">{money2(t.subtotal)}</span></div>
                                <div className="inv-totals-row"><span>Discount ({q.discountPct}%)</span><span className="mono">−{money2(t.discount)}</span></div>
                                <div className="inv-totals-row inv-totals-final"><span>TOTAL</span><span className="mono">{money2(t.total)}</span></div>
                            </div>
                        </div>
                        {q.notes ? (
                            <div className="inv-notes">
                                <div className="inv-notes-label">NOTES</div>
                                <p>{q.notes}</p>
                            </div>
                        ) : null}
                        <div className="inv-stripe"><span>EKTAZEPT · SERVICES &amp; SAAS</span></div>
                    </div>
                </div>
            ),
            actions: [
                { label: 'Print', onClick: () => window.print() },
                { label: 'Generate invoice', primary: true, onClick: () => generateInvoiceFromQuote(q) },
                {
                    label: 'Mark accepted', onClick: () => {
                        Store.update('quotes', q.id, { status: 'Accepted' });
                        Toast.success(`Quote ${q.id} marked Accepted`);
                    },
                },
                { label: 'Edit', onClick: () => openQuoteForm(q) },
                {
                    label: 'Delete', danger: true,
                    onClick: () => modal.confirm({
                        title: 'Delete quote',
                        message: `Delete quote ${q.id}? This cannot be undone.`,
                        confirmLabel: 'Delete',
                        danger: true,
                        onConfirm: () => { Store.delete('quotes', q.id); Toast.success(`Quote ${q.id} deleted`); },
                    }),
                },
            ],
        });
    };

    /** Invoices carrying this quote's id (created by "Generate invoice"). */
    const invoicesForQuote = (q) => invoices.filter((i) => i.quoteId === q.id);
    const invoices = useCollection('invoices');

    const generateInvoiceFromQuote = (q) => {
        const t = quoteTotals(q);
        const existing = invoicesForQuote(q);
        if (existing.length) {
            Toast.info(`Invoice ${existing[0].id} already exists for ${q.id}`);
            return;
        }
        const due = new Date(q.date + 'T00:00:00');
        due.setDate(due.getDate() + 14);
        const inv = {
            id: Store.nextId('invoices', 'INV'),
            customer: q.customer,
            amount: Math.round(t.total * 100) / 100,
            tax: 0,
            taxPct: 0,
            date: isoDate(),
            dueDate: due.toISOString().slice(0, 10),
            status: 'Draft',
            notes: `Generated from quote ${q.id}.`,
            items: q.items.map((it) => ({ description: it.description, qty: it.qty, price: it.price })),
            quoteId: q.id,
        };
        Store.create('invoices', inv);
        if (q.status === 'Sent') Store.update('quotes', q.id, { status: 'Accepted' });
        Toast.success(`Invoice ${inv.id} created from ${q.id} — ${money(t.total)}`);
        router.push('/admin/invoices');
    };

    /* =================================================================
     * Analytics tab
     * ================================================================= */
    const analytics = useMemo(() => {
        const activeSubs = subscriptions.filter((s) => s.status === 'Active');
        const mrr = metrics.mrr;

        // revenue breakdown: subscriptions by plan + service orders
        const byPlan = {};
        activeSubs.forEach((s) => {
            const norm = s.cycle === 'Annual' ? s.amount / 12 : s.amount;
            byPlan[s.plan] = (byPlan[s.plan] || 0) + norm;
        });
        const colors = ['var(--accent)', 'var(--positive)', '#f59e0b', '#8b5cf6', '#06b6d4', '#ef4444'];
        const pie = Object.entries(byPlan).map(([label, value], i) => ({ label, value: Math.round(value), color: colors[i % colors.length] }));

        // MRR trend (static demo data around the live value)
        const trend = [0.82, 0.86, 0.9, 0.95, 1.0, 1.05, 1.1].map((f) => Math.round(mrr * f));
        const trendLabels = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

        // renewal pipeline: upcoming renewals in the next 90 days
        const today = new Date('2026-12-08');
        const renewals = activeSubs
            .filter((s) => s.renewal && s.renewal !== '—')
            .map((s) => ({ ...s, days: Math.round((new Date(s.renewal + 'T00:00:00') - today) / 86400000) }))
            .sort((a, b) => a.days - b.days);

        return { pie, trend, trendLabels, renewals };
    }, [subscriptions, metrics.mrr]);

    /* =================================================================
     * Render
     * ================================================================= */
    return (
        <>
            <PageHeader title="Services" description="Service catalog, bundles, quotes, and subscription analytics">
                <Btn variant="secondary" onClick={() => { exportCSV(services.map((s) => ({ id: s.id, name: s.name, category: s.category, type: s.type, status: s.status, plans: s.plans.length, from_price: Math.min(...s.plans.map((p) => p.price)) })), 'ektazept-services.csv'); Toast.success('Services exported'); }}>Export</Btn>
                <Btn variant="primary" icon="plus" onClick={() => openServiceForm()}>Add service</Btn>
            </PageHeader>

            <KpiGrid>
                <KpiCard label="MRR" value={money(metrics.mrr)} change={`ARR ${money(metrics.mrr * 12)}`} dir="positive" />
                <KpiCard label="ARR" value={money(metrics.mrr * 12)} change="MRR × 12" dir="positive" />
                <KpiCard label="Active services" value={metrics.serviceCount} change={`${metrics.recurringCount} recurring`} />
                <KpiCard label="Churn rate" value={`${metrics.churnRate.toFixed(1)}%`} change={`${metrics.churned} cancelled`} dir={metrics.churnRate > 5 ? 'negative' : 'neutral'} />
            </KpiGrid>

            <FiltersBar
                active={tab}
                onTab={setTab}
                tabs={[
                    { key: 'catalog', label: 'Catalog', count: services.length },
                    { key: 'bundles', label: 'Bundles', count: bundles.length },
                    { key: 'quotes', label: 'Quotes', count: quotes.length },
                    { key: 'analytics', label: 'Analytics' },
                ]}
            >
                {tab !== 'analytics' ? <SearchBox placeholder={TAB_SEARCH[tab]} value={query} onChange={setQuery} /> : null}
            </FiltersBar>

            {tab === 'catalog' ? (
                visibleServices.length ? (
                    <div className="projects-grid" id="serviceGrid">
                        {visibleServices.map((s) => {
                            const minPrice = s.plans.length ? Math.min(...s.plans.map((p) => p.price)) : 0;
                            return (
                                <div className="project-card" key={s.id} data-service-id={s.id}>
                                    <div className="project-header">
                                        <div>
                                            <h3 className="project-name">{s.name}</h3>
                                            <p className="project-client">{s.category} · {s.type}</p>
                                        </div>
                                        <StatusBadge status={s.status} tone={STATUS_TONE[s.status] || 'neutral'} />
                                    </div>
                                    <p style={{ fontSize: 13.5, color: 'var(--ink-2)', lineHeight: 1.6, minHeight: 44 }}>{s.description}</p>
                                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                                        {s.plans.map((p) => (
                                            <span key={p.name} className="plan-chip mono">
                                                {p.name} · {p.price ? money2(p.price) : 'Custom'}
                                            </span>
                                        ))}
                                    </div>
                                    <div className="project-actions">
                                        <span className="table-value mono">from {minPrice ? money2(minPrice) : 'Custom'}</span>
                                        <div style={{ display: 'flex', gap: 6 }}>
                                            <Btn size="sm" onClick={() => viewService(s.id)}>View</Btn>
                                            <Btn size="sm" variant="primary" onClick={() => openServiceForm(s)}>Edit</Btn>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <EmptyState title="No services match" text="Try clearing the search, or add a new service to the catalog." />
                )
            ) : null}

            {tab === 'bundles' ? (
                visibleBundles.length ? (
                    <div className="projects-grid" id="bundleGrid">
                        {visibleBundles.map((b) => {
                            const t = bundleTotals(b);
                            return (
                                <div className="project-card" key={b.id} data-bundle-id={b.id}>
                                    <div className="project-header">
                                        <div>
                                            <h3 className="project-name">{b.name}</h3>
                                            <p className="project-client">{b.items.length} services · −{b.discountPct}%</p>
                                        </div>
                                        <StatusBadge status={b.status} tone={STATUS_TONE[b.status] || 'neutral'} />
                                    </div>
                                    <p style={{ fontSize: 13.5, color: 'var(--ink-2)', lineHeight: 1.6, minHeight: 44 }}>{b.description}</p>
                                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                                        {b.items.map((it, i) => (
                                            <span key={i} className="plan-chip">{it.serviceName} — {it.plan}</span>
                                        ))}
                                    </div>
                                    <div className="project-actions">
                                        <span className="table-value mono">{money(t.net)}<span style={{ color: 'var(--ink-3)', fontSize: 12, marginLeft: 6 }}><s>{money(t.gross)}</s></span></span>
                                        <div style={{ display: 'flex', gap: 6 }}>
                                            <Btn size="sm" onClick={() => viewBundle(b.id)}>View</Btn>
                                            <Btn size="sm" variant="primary" onClick={() => openQuoteForm(null, b)}>Quote</Btn>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <EmptyState title="No bundles match" text="Try clearing the search, or create a bundle from your services." />
                )
            ) : null}

            {tab === 'quotes' ? (
                <>
                    <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'flex-end' }}>
                        <Btn variant="primary" icon="plus" onClick={() => openQuoteForm()}>New quote</Btn>
                    </div>
                    <TableContainer id="quoteTable">
                        <DataTable head={[
                            { label: 'Quote' }, { label: 'Customer' }, { label: 'Issued' }, { label: 'Valid until' },
                            { label: 'Total' }, { label: 'Status' }, { label: '' },
                        ]}>
                            {!visibleQuotes.length ? (
                                <tr><td colSpan={7}>
                                    <EmptyState title="No quotes match" text="Try clearing the search, or create a quote for a customer." />
                                </td></tr>
                            ) : visibleQuotes.map((q) => {
                                const t = quoteTotals(q);
                                const inv = invoicesForQuote(q);
                                return (
                                    <tr key={q.id} data-quote-id={q.id}>
                                        <td className="mono table-primary">{q.id}</td>
                                        <td>{q.customer}</td>
                                        <td className="table-secondary mono">{fmtDate(q.date)}</td>
                                        <td className="table-secondary mono">{fmtDate(q.validUntil)}</td>
                                        <td className="table-value mono">{money2(t.total)}</td>
                                        <td><StatusBadge status={q.status} tone={QUOTE_TONE[q.status] || 'neutral'} /></td>
                                        <td>
                                            <div className="table-actions">
                                                <IconBtn title="View quote" icon="eye" onClick={() => viewQuote(q.id)} />
                                                <DropdownMenu
                                                    items={[
                                                        { label: 'View quote', icon: 'eye', onClick: () => viewQuote(q.id) },
                                                        { label: 'Edit quote', icon: 'edit', onClick: () => openQuoteForm(q) },
                                                        '-',
                                                        { label: 'Generate invoice', icon: 'doc', onClick: () => generateInvoiceFromQuote(q) },
                                                        ...(q.status === 'Sent' ? [{ label: 'Mark accepted', icon: 'check', onClick: () => { Store.update('quotes', q.id, { status: 'Accepted' }); Toast.success(`Quote ${q.id} accepted`); } }] : []),
                                                        ...(inv.length ? [{ label: `Open invoice ${inv[0].id}`, icon: 'doc', onClick: () => router.push('/admin/invoices') }] : []),
                                                        '-',
                                                        { label: 'Delete quote', icon: 'trash', danger: true, onClick: () => modal.confirm({ title: 'Delete quote', message: `Delete quote ${q.id}?`, confirmLabel: 'Delete', danger: true, onConfirm: () => { Store.delete('quotes', q.id); Toast.success(`Quote ${q.id} deleted`); } }) },
                                                    ]}
                                                >
                                                    <IconBtn title="More options" icon="dots" />
                                                </DropdownMenu>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </DataTable>
                    </TableContainer>
                </>
            ) : null}

            {tab === 'analytics' ? (
                <div className="dashboard-grid" style={{ gridTemplateColumns: '1.5fr 1fr' }}>
                    <Card className="span-2" title="MRR trend" subtitle="last 7 months, annual plans normalized">
                        <BarChart
                            values={analytics.trend}
                            labels={analytics.trendLabels}
                            height={260}
                            titleOf={(i, v) => `${analytics.trendLabels[i]}: $${v.toLocaleString('en-US')}/mo`}
                        />
                    </Card>

                    <Card title="Recurring revenue by plan" subtitle="active subscriptions">
                        <PieChart data={analytics.pie} />
                    </Card>

                    <Card title="Renewal pipeline" subtitle="upcoming renewals, soonest first">
                        {analytics.renewals.length ? (
                            <div className="product-list">
                                {analytics.renewals.slice(0, 6).map((s) => (
                                    <div className="product-item" key={s.id}>
                                        <div className="product-row">
                                            <div>
                                                <span className="product-name">{s.customer}</span>
                                                <span className="product-category">{s.plan} · {s.days >= 0 ? `in ${s.days} days` : `${Math.abs(s.days)} days ago`}</span>
                                            </div>
                                            <div className="product-amount">{money(s.amount)}</div>
                                        </div>
                                        <div className="product-bar"><div className="product-bar-fill" style={{ width: `${Math.max(4, 100 - Math.min(100, s.days))}%` }} /></div>
                                    </div>
                                ))}
                            </div>
                        ) : <p>No upcoming renewals.</p>}
                    </Card>

                    <Card className="span-2" title="Delivery tracking" subtitle="services sold on deals" actions={<Btn size="sm" onClick={() => router.push('/admin/sales')}>Open pipeline</Btn>}>
                        <TableContainer>
                            <DataTable head={[{ label: 'Order' }, { label: 'Deal' }, { label: 'Customer' }, { label: 'Service' }, { label: 'Plan' }, { label: 'Price' }, { label: 'Delivery' }]}>
                                {serviceOrders.length ? serviceOrders.map((o) => (
                                    <tr key={o.id} data-delivery-id={o.id}>
                                        <td className="mono">{o.id}</td>
                                        <td className="table-secondary">{o.deal}</td>
                                        <td>{o.customer}</td>
                                        <td>{o.serviceName}</td>
                                        <td className="table-secondary">{o.plan}</td>
                                        <td className="table-value mono">{money2(o.price)}{o.recurring ? '/mo' : ''}</td>
                                        <td><StatusBadge status={o.status} tone={DELIVERY_TONE[o.status] || 'neutral'} /></td>
                                    </tr>
                                )) : (
                                    <tr><td colSpan={7}><EmptyState title="No service orders" text="Services attached to deals appear here — add them from the Sales module." /></td></tr>
                                )}
                            </DataTable>
                        </TableContainer>
                    </Card>

                    <Card className="span-2" title="Subscription health" subtitle={`${metrics.activeSubs} active · ${money(metrics.subMrr)}/mo from plans + ${money(metrics.orderMrr)}/mo from service orders`}>
                        <DetailList>
                            <DetailRow label="MRR from subscriptions"><span className="mono">{money(metrics.subMrr)}</span></DetailRow>
                            <DetailRow label="MRR from service orders"><span className="mono">{money(metrics.orderMrr)}</span></DetailRow>
                            <DetailRow label="Total MRR"><span className="mono"><strong>{money(metrics.mrr)}</strong></span></DetailRow>
                            <DetailRow label="Annual run rate (ARR)"><span className="mono">{money(metrics.mrr * 12)}</span></DetailRow>
                            <DetailRow label="Churn rate"><span className="mono">{metrics.churnRate.toFixed(1)}%</span></DetailRow>
                        </DetailList>
                        <div style={{ marginTop: 12 }}>
                            <div style={{ fontSize: 12.5, color: 'var(--ink-3)', marginBottom: 6 }}>Retention {subscriptions.length ? (100 - metrics.churnRate).toFixed(1) : '100'}%</div>
                            <ProgressBar value={subscriptions.length ? 100 - metrics.churnRate : 100} style={{ height: 8 }} />
                        </div>
                    </Card>
                </div>
                ) : null}
        </>
    );
}

const TAB_SEARCH = { catalog: 'Search services', bundles: 'Search bundles', quotes: 'Search quotes' };

/* =====================================================================
 * Form field components (rendered inside modals)
 * ===================================================================== */

function ServiceFormFields({ form, plans0, onPlans }) {
    const [plans, setPlans] = useState(plans0);
    const apply = (next) => { setPlans(next); onPlans(next); };
    const update = (i, patch) => apply(plans.map((p, j) => (j === i ? { ...p, ...patch } : p)));
    return (
        <>
            <div className="form-row">
                <Field name="name" label="Service name" required half {...form.bind('name')} />
                <Field name="unit" label="Pricing unit" required half hint="e.g. per month, per project, per hour" {...form.bind('unit')} />
            </div>
            <div className="form-row">
                <Field name="category" label="Category" type="select" required options={['SaaS', 'Service']} half {...form.bind('category')} />
                <Field name="type" label="Billing type" type="select" required options={['Recurring', 'One-time', 'Hourly']} half {...form.bind('type')} />
            </div>
            <Field name="status" label="Status" type="select" required options={['Active', 'Retired']} {...form.bind('status')} />
            <Field name="description" label="Description" type="textarea" rows={2} {...form.bind('description')} />
            <div className="form-field">
                <label>Plans &amp; pricing</label>
                <div className="plan-editor">
                    {plans.map((p, i) => (
                        <div className="plan-editor-row" key={i}>
                            <input
                                type="text" placeholder="Plan name" aria-label="Plan name"
                                value={p.name} onChange={(e) => update(i, { name: e.target.value })}
                            />
                            <input
                                type="number" min={0} placeholder="Price" aria-label="Price"
                                value={p.price} onChange={(e) => update(i, { price: e.target.value })}
                            />
                            <input
                                type="text" placeholder="Features, comma-separated" aria-label="Features"
                                value={p.features} onChange={(e) => update(i, { features: e.target.value })}
                            />
                            <button type="button" className="item-remove" aria-label="Remove plan" onClick={() => apply(plans.filter((_, j) => j !== i))}>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                            </button>
                        </div>
                    ))}
                    <button type="button" className="item-editor-add" onClick={() => apply([...plans, { name: '', price: '', features: '' }])}>+ Add plan</button>
                </div>
                <p className="form-hint">0 price shows as "Custom" (contact sales).</p>
            </div>
        </>
    );
}

function BundleFormFields({ form, services, items0, onItems }) {
    const [items, setItems] = useState(items0);
    const apply = (next) => { setItems(next); onItems(next); };
    const update = (i, patch) => apply(items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
    const serviceOptions = services.filter((s) => s.status === 'Active');
    return (
        <>
            <Field name="name" label="Bundle name" required {...form.bind('name')} />
            <Field name="description" label="Description" type="textarea" rows={2} {...form.bind('description')} />
            <div className="form-row">
                <Field name="discountPct" label="Discount (%)" type="number" min={0} max={90} required half {...form.bind('discountPct')} />
                <Field name="status" label="Status" type="select" required options={['Active', 'Retired']} half {...form.bind('status')} />
            </div>
            <div className="form-field">
                <label>Services in this bundle</label>
                <div className="plan-editor">
                    {items.map((it, i) => {
                        const svc = services.find((s) => s.id === it.serviceId);
                        const plans = svc?.plans || [];
                        return (
                            <div className="bundle-editor-row" key={i}>
                                <select
                                    aria-label="Service"
                                    value={it.serviceId}
                                    onChange={(e) => {
                                        const s = services.find((x) => x.id === e.target.value);
                                        update(i, { serviceId: e.target.value, plan: s?.plans?.[0]?.name || '', price: s?.plans?.[0]?.price ?? '' });
                                    }}
                                >
                                    <option value="">Select service…</option>
                                    {serviceOptions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                                </select>
                                <select
                                    aria-label="Plan"
                                    value={it.plan}
                                    onChange={(e) => {
                                        const p = plans.find((x) => x.name === e.target.value);
                                        update(i, { plan: e.target.value, price: p ? p.price : it.price });
                                    }}
                                >
                                    <option value="">Select plan…</option>
                                    {plans.map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
                                </select>
                                <input
                                    type="number" min={0} placeholder="Price" aria-label="Price"
                                    value={it.price} onChange={(e) => update(i, { price: e.target.value })}
                                />
                                <button type="button" className="item-remove" aria-label="Remove service" onClick={() => apply(items.filter((_, j) => j !== i))}>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                                </button>
                            </div>
                        );
                    })}
                    <button type="button" className="item-editor-add" onClick={() => apply([...items, { serviceId: '', plan: '', price: '' }])}>+ Add service</button>
                </div>
            </div>
        </>
    );
}

function QuoteFormFields({ form, customerOptions, services, bundles, items0, onItems }) {
    const [items, setItems] = useState(items0);
    const [discountPct, setDiscountPct] = useState(form.values.discountPct);
    const apply = (next) => { setItems(next); onItems(next); };
    const subtotal = itemsTotal(items.map((it) => ({ ...it, qty: Number(it.qty) || 0, price: Number(it.price) || 0 })));
    const discount = (subtotal * (Number(discountPct) || 0)) / 100;

    /** Add a service plan or bundle as a line item. */
    const addService = (serviceId, planName) => {
        const s = services.find((x) => x.id === serviceId);
        const p = s?.plans.find((x) => x.name === planName);
        if (!s || !p) return;
        const suffix = s.type === 'Recurring' ? ' (monthly)' : s.type === 'Hourly' ? ' (per hour)' : '';
        apply([...items, { description: `${s.name} — ${p.name} plan${suffix}`, qty: 1, price: p.price }]);
    };
    const addBundle = (bundleId) => {
        const b = bundles.find((x) => x.id === bundleId);
        if (!b) return;
        const gross = (b.items || []).reduce((s2, it) => s2 + (Number(it.price) || 0), 0);
        const net = Math.round(gross * (1 - (Number(b.discountPct) || 0) / 100));
        apply([...items, { description: `${b.name} bundle (−${b.discountPct}%)`, qty: 1, price: net }]);
    };

    return (
        <>
            <Field name="customer" label="Customer" type="select" required options={customerOptions} {...form.bind('customer')} />
            <div className="form-row">
                <Field name="date" label="Quote date" type="date" required half {...form.bind('date')} />
                <Field name="validUntil" label="Valid until" type="date" required half {...form.bind('validUntil')} />
            </div>
            <div className="form-row">
                <Field name="status" label="Status" type="select" required options={['Draft', 'Sent', 'Accepted', 'Declined', 'Expired']} half {...form.bind('status')} />
                <Field
                    name="discountPct" label="Discount (%)" type="number" min={0} max={90} half
                    value={discountPct}
                    onChange={(e) => { setDiscountPct(e.target.value); form.values.discountPct = e.target.value; }}
                />
            </div>
            <div className="form-row">
                <Field
                    name="addService" label="Quick add service" type="select"
                    labelNode={<>Quick add service</>}
                    value=""
                    onChange={(e) => { if (e.target.value) addService(...e.target.value.split('::')); e.target.value = ''; }}
                    options={services.flatMap((s) => s.plans.map((p) => ({ value: `${s.id}::${p.name}`, label: `${s.name} — ${p.name} (${p.price ? money2(p.price) : 'Custom'})` })))}
                    half
                />
                <Field
                    name="addBundle" label="Quick add bundle" type="select"
                    value=""
                    onChange={(e) => { if (e.target.value) addBundle(e.target.value); e.target.value = ''; }}
                    options={bundles.map((b) => {
                        const gross = (b.items || []).reduce((s2, it) => s2 + (Number(it.price) || 0), 0);
                        const net = Math.round(gross * (1 - (Number(b.discountPct) || 0) / 100));
                        return { value: b.id, label: `${b.name} (${money2(net)})` };
                    })}
                    half
                />
            </div>
            <div className="form-field">
                <label>Line items</label>
                <ItemEditor items={items} onChange={apply} labels={{ desc: 'Description', add: '+ Add line item' }} />
                <div className="item-editor-totals" style={{ marginTop: -1 }}>
                    <span><span className="t-label">Subtotal</span><span className="t-value">{money2(subtotal)}</span></span>
                    <span><span className="t-label">Discount ({Number(discountPct) || 0}%)</span><span className="t-value">−{money2(discount)}</span></span>
                    <span className="grand"><span className="t-label">Total</span><span className="t-value">{money2(subtotal - discount)}</span></span>
                </div>
            </div>
            <Field name="notes" label="Notes" type="textarea" rows={2} {...form.bind('notes')} />
        </>
    );
}
