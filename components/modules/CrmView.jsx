'use client';

// CRM view — React port of js/modules/crm.js.

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCollection, useModal } from '@/components/modules/hooks';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { Field, collector } from '@/components/ui/Field';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import {
    PageHeader, Btn, IconBtn, KpiGrid, KpiCard, FiltersBar, SearchBox, TableContainer, DataTable,
    CellWithAvatar, StatusBadge, DetailGrid, DetailItem, ProgressBar,
} from '@/components/ui/primitives';

const STAGE_BADGE = { Customer: 'success', Negotiation: 'info', Qualification: 'warning' };
// Service status tones (issue #6): Active green · Paused yellow · Cancelled red
// · Expired gray · Trial blue
const SVC_TONE = { Active: 'success', Paused: 'warning', Cancelled: 'error', Expired: 'neutral', Trial: 'info' };

export default function CrmView() {
    const router = useRouter();
    const modal = useModal();
    const customers = useCollection('customers');
    const orders = useCollection('orders');
    const invoices = useCollection('invoices');
    const services = useCollection('services');
    const customerServices = useCollection('customerServices');
    const [filter, setFilter] = useState('all');
    const [query, setQuery] = useState('');

    const visible = useMemo(() => {
        let list = customers;
        if (filter === 'customer') list = list.filter((c) => c.stage === 'Customer');
        else if (filter === 'lead') list = list.filter((c) => ['Qualification', 'Negotiation'].includes(c.stage));
        if (query) {
            const q = query.toLowerCase();
            list = list.filter((c) => `${c.name} ${c.contact} ${c.email} ${c.stage} ${c.lastContact}`.toLowerCase().includes(q));
        }
        return list;
    }, [customers, filter, query]);

    /* ---------- create / edit ---------- */
    const openCustomerForm = (customer = null) => {
        const init = customer || { name: '', contact: '', email: '', phone: '', value: '', stage: 'Qualification', status: 'Active', notes: '' };
        const form = collector(init);
        modal.form({
            title: customer ? `Edit ${customer.name}` : 'Add customer',
            submitLabel: customer ? 'Save changes' : 'Add customer',
            children: (
                <>
                    <Field name="name" label="Company name" required {...form.bind('name')} />
                    <Field name="contact" label="Contact person" required {...form.bind('contact')} />
                    <Field name="email" label="Email" type="email" required {...form.bind('email')} />
                    <Field name="phone" label="Phone" type="tel" required {...form.bind('phone')} hint="Format: +1 (555) 123-4567" />
                    <div className="form-row">
                        <Field name="value" label="Customer value (USD)" type="number" min={0} {...form.bind('value')} half />
                        <Field name="stage" label="Stage" type="select" required options={['Qualification', 'Negotiation', 'Customer']} {...form.bind('stage')} half />
                    </div>
                    <Field name="status" label="Status" type="select" options={['Active', 'Inactive']} {...form.bind('status')} />
                    <Field name="notes" label="Notes" type="textarea" {...form.bind('notes')} />
                </>
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.name || !v.contact || !v.email || !v.phone) { Toast.error('Fill in the required fields'); return false; }
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) { Toast.error('Enter a valid email address'); return false; }
                const data = { ...v, value: Number(v.value || 0) };
                if (customer) {
                    Store.update('customers', customer.id, data);
                    Toast.success(`Customer ${data.name} updated`);
                } else {
                    Store.create('customers', {
                        ...data,
                        id: Store.nextId('customers', 'CUS'),
                        lastContact: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                    });
                    Toast.success(`Customer ${data.name} added`);
                }
            },
        });
    };

    /* ---------- detail ---------- */
    const viewCustomer = (id) => {
        const customer = customers.find((c) => c.id === id);
        if (!customer) return;
        const cOrders = orders.filter((o) => o.customer === customer.name);
        const cInvoices = invoices.filter((i) => i.customer === customer.name);
        const cServices = customerServices.filter((s) => s.customer === customer.name);
        modal.detail({
            title: customer.name,
            wide: true,
            content: (
                <>
                    <DetailGrid>
                        <DetailItem label="Contact">{customer.contact}</DetailItem>
                        <DetailItem label="Email"><span className="mono">{customer.email}</span></DetailItem>
                        <DetailItem label="Phone"><span className="mono">{customer.phone}</span></DetailItem>
                        <DetailItem label="Stage"><StatusBadge status={customer.stage} tone={STAGE_BADGE[customer.stage] || 'neutral'} /></DetailItem>
                        <DetailItem label="Value"><span className="mono">${Number(customer.value).toLocaleString('en-US')}</span></DetailItem>
                        <DetailItem label="Last contact"><span className="mono">{customer.lastContact}</span></DetailItem>
                    </DetailGrid>
                    {customer.notes ? <><h3>Notes</h3><p>{customer.notes}</p></> : null}
                    <h3>Orders ({cOrders.length})</h3>
                    {cOrders.length ? (
                        <TableContainer>
                            <DataTable head={[{ label: 'Order' }, { label: 'Date' }, { label: 'Total' }, { label: 'Status' }]}>
                                {cOrders.map((o) => (
                                    <tr key={o.id}>
                                        <td className="mono">{o.id}</td>
                                        <td className="mono">{o.date}</td>
                                        <td className="table-value">${Number(o.price).toLocaleString('en-US')}</td>
                                        <td>{o.status}</td>
                                    </tr>
                                ))}
                            </DataTable>
                        </TableContainer>
                    ) : <p>No orders yet.</p>}
                    <h3>Services &amp; subscriptions ({cServices.length})</h3>
                    {cServices.length ? (
                        <div className="svc-list">
                            {cServices.map((s) => (
                                <div className="svc-list-row" key={s.id} data-cs-id={s.id}>
                                    <div>
                                        <div className="svc-name">{s.serviceName}</div>
                                        <div className="svc-plan">{s.plan} plan · {s.billingCycle}</div>
                                    </div>
                                    <StatusBadge status={s.status} tone={SVC_TONE[s.status] || 'neutral'} />
                                    <span className="svc-mrr-cell">{s.mrr ? `$${s.mrr.toLocaleString('en-US')}/mo` : '—'}</span>
                                    <span className="svc-next">{s.nextBilling && s.nextBilling !== '—' ? `next: ${s.nextBilling}` : '—'}</span>
                                    <Btn size="sm" variant="primary" onClick={() => viewCustomerService(s)}>View</Btn>
                                </div>
                            ))}
                        </div>
                    ) : <p>No services or subscriptions yet.</p>}
                    <h3>Invoices ({cInvoices.length})</h3>
                    {cInvoices.length ? (
                        <TableContainer>
                            <DataTable head={[{ label: 'Invoice' }, { label: 'Issued' }, { label: 'Amount' }, { label: 'Status' }]}>
                                {cInvoices.map((i) => (
                                    <tr key={i.id}>
                                        <td className="mono">{i.id}</td>
                                        <td className="mono">{i.date}</td>
                                        <td className="table-value">${Number(i.amount).toLocaleString('en-US')}</td>
                                        <td>{i.status}</td>
                                    </tr>
                                ))}
                            </DataTable>
                        </TableContainer>
                    ) : <p>No invoices yet.</p>}
                </>
            ),
            actions: [
                { label: 'Email', onClick: () => openEmailModal(customer) },
                { label: 'Edit', primary: true, onClick: () => openCustomerForm(customer) },
                { label: 'Delete', danger: true, onClick: () => deleteCustomer(id) },
            ],
        });
    };

    /* ---------- nested service detail (issue #6: popup on popup) ---------- */
    const viewCustomerService = (cs, refresh = false) => {
        const svc = services.find((s) => s.id === cs.serviceId);
        const plan = svc?.plans.find((p) => p.name === cs.plan);
        const relatedOrders = orders.filter((o) => o.customer === cs.customer);
        const relatedInvoices = invoices.filter((i) => i.customer === cs.customer && i.status !== 'Draft');
        const planIndex = svc ? svc.plans.findIndex((p) => p.name === cs.plan) : -1;
        const canUpgrade = planIndex !== -1 && planIndex < svc.plans.length - 1;
        const canDowngrade = planIndex > 0;

        const setServiceStatus = (status, toast) => {
            Store.update('customerServices', cs.id, { status, mrr: status === 'Active' ? (plan?.price || cs.mrr) : 0 });
            Toast.success(toast);
            // refresh the service detail in place (replaceTop keeps the stack depth)
            const fresh = Store.load('customerServices').find((x) => x.id === cs.id);
            if (fresh) viewCustomerService(fresh, true);
        };

        const changePlan = (direction) => {
            const nextPlan = svc.plans[planIndex + direction];
            if (!nextPlan) return;
            Store.update('customerServices', cs.id, {
                plan: nextPlan.name,
                mrr: cs.billingCycle === 'Monthly' ? nextPlan.price : cs.mrr,
                history: [...(cs.history || []), { date: new Date().toISOString().slice(0, 10), text: `Plan changed ${cs.plan} → ${nextPlan.name}`, tone: 'default' }],
            });
            Toast.success(`Plan changed to ${nextPlan.name} ($${nextPlan.price.toLocaleString('en-US')}/mo)`);
            const fresh = Store.load('customerServices').find((x) => x.id === cs.id);
            if (fresh) viewCustomerService(fresh, true);
        };

        modal.detail({
            title: `${cs.serviceName} — ${cs.plan}`,
            wide: true,
            replaceTop: refresh,
            content: (
                <>
                    <div className="svc-detail-badges">
                        <StatusBadge status={cs.status} tone={SVC_TONE[cs.status] || 'neutral'} />
                        {cs.mrr ? <span className="svc-mrr">${cs.mrr.toLocaleString('en-US')}/mo</span> : null}
                        <span style={{ fontSize: 12.5, color: 'var(--ink-3)' }}>{cs.customer}</span>
                    </div>
                    <DetailGrid>
                        <DetailItem label="Status"><StatusBadge status={cs.status} tone={SVC_TONE[cs.status] || 'neutral'} /></DetailItem>
                        <DetailItem label="Plan">{cs.plan}</DetailItem>
                        <DetailItem label="Billing cycle">{cs.billingCycle}</DetailItem>
                        <DetailItem label="Start date"><span className="mono">{cs.startDate}</span></DetailItem>
                        <DetailItem label="Next billing"><span className="mono">{cs.nextBilling}</span></DetailItem>
                        <DetailItem label="Payment method"><span className="mono">{cs.paymentMethod}</span></DetailItem>
                    </DetailGrid>

                    <div className="svc-section">
                        <div className="svc-section-title">Plan features</div>
                        {plan ? (
                            <ul className="plan-features">
                                {plan.features.map((f) => <li key={f}>{f}</li>)}
                            </ul>
                        ) : <p>Plan details unavailable.</p>}
                    </div>

                    {(cs.usage || []).length ? (
                        <div className="svc-section">
                            <div className="svc-section-title">Usage &amp; limits</div>
                            {cs.usage.map((u) => {
                                const pct = Math.min(100, Math.round((u.used / (u.limit || 1)) * 100));
                                const cls = pct >= 100 ? ' over' : pct >= 80 ? ' near' : '';
                                return (
                                    <div className={`svc-usage-row${cls}`} key={u.label}>
                                        <div className="svc-usage-head">
                                            <span>{u.label}</span>
                                            <span className="mono">{u.used.toLocaleString('en-US')} / {u.limit.toLocaleString('en-US')}</span>
                                        </div>
                                        <ProgressBar value={pct} style={{ height: 6 }} />
                                    </div>
                                );
                            })}
                        </div>
                    ) : null}

                    {(cs.addOns?.length || cs.availableAddOns?.length) ? (
                        <div className="svc-section">
                            <div className="svc-section-title">Add-ons</div>
                            <div className="svc-addons">
                                {cs.addOns.map((a) => (
                                    <span className="svc-addon" key={a.name}>{a.name} <span className="addon-price">+${a.price.toLocaleString('en-US')}/mo</span></span>
                                ))}
                                {cs.availableAddOns.map((a) => (
                                    <button
                                        key={a.name} type="button" className="svc-addon available"
                                        title={`Activate ${a.name} for $${a.price.toLocaleString('en-US')}/mo`}
                                        onClick={() => {
                                            Store.update('customerServices', cs.id, {
                                                addOns: [...(cs.addOns || []), { ...a, active: true }],
                                                availableAddOns: cs.availableAddOns.filter((x) => x.name !== a.name),
                                                mrr: (cs.mrr || 0) + a.price,
                                                history: [...(cs.history || []), { date: new Date().toISOString().slice(0, 10), text: `${a.name} add-on activated`, tone: 'default' }],
                                            });
                                            Toast.success(`${a.name} add-on activated`);
                                            const fresh = Store.load('customerServices').find((x) => x.id === cs.id);
                                            if (fresh) viewCustomerService(fresh, true);
                                        }}
                                    >
                                        + {a.name} <span className="addon-price">${a.price.toLocaleString('en-US')}/mo</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    ) : null}

                    <div className="svc-section">
                        <div className="svc-section-title">Service history</div>
                        <div className="svc-timeline">
                            {(cs.history || []).slice().reverse().map((h, i) => (
                                <div className={`svc-timeline-item${h.tone === 'warn' ? ' warn' : h.tone === 'negative' ? ' negative' : ''}`} key={i}>
                                    <span className="svc-timeline-dot" />
                                    <span className="svc-timeline-date">{h.date}</span>
                                    <span className="svc-timeline-text">{h.text}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="svc-section">
                        <div className="svc-section-title">Related items</div>
                        {relatedOrders.length ? (
                            <>
                                <p style={{ fontSize: 12.5, color: 'var(--ink-3)', margin: '0 0 6px' }}>Linked orders</p>
                                <TableContainer>
                                    <DataTable head={[{ label: 'Order' }, { label: 'Date' }, { label: 'Items' }, { label: 'Total' }]}>
                                        {relatedOrders.slice(0, 3).map((o) => (
                                            <tr key={o.id}>
                                                <td className="mono">{o.id}</td>
                                                <td className="mono">{o.date}</td>
                                                <td className="table-secondary">{o.items?.[0]?.name || '—'}</td>
                                                <td className="table-value">${Number(o.price).toLocaleString('en-US')}</td>
                                            </tr>
                                        ))}
                                    </DataTable>
                                </TableContainer>
                            </>
                        ) : <p>No linked orders.</p>}
                        {relatedInvoices.length ? (
                            <>
                                <p style={{ fontSize: 12.5, color: 'var(--ink-3)', margin: '12px 0 6px' }}>Related invoices</p>
                                <TableContainer>
                                    <DataTable head={[{ label: 'Invoice' }, { label: 'Issued' }, { label: 'Amount' }, { label: 'Status' }]}>
                                        {relatedInvoices.slice(0, 3).map((inv) => (
                                            <tr key={inv.id}>
                                                <td className="mono">{inv.id}</td>
                                                <td className="mono">{inv.date}</td>
                                                <td className="table-value">${Number(inv.amount).toLocaleString('en-US')}</td>
                                                <td><StatusBadge status={inv.status} tone={{ Paid: 'success', Pending: 'warning', Sent: 'info', Overdue: 'error' }[inv.status] || 'neutral'} /></td>
                                            </tr>
                                        ))}
                                    </DataTable>
                                </TableContainer>
                            </>
                        ) : <p>No related invoices.</p>}
                    </div>
                </>
            ),
            actions: [
                ...(svc && canUpgrade ? [{ label: `Upgrade to ${svc.plans[planIndex + 1].name}`, primary: true, keepOpen: true, onClick: () => changePlan(1) }] : []),
                ...(svc && canDowngrade ? [{ label: `Downgrade to ${svc.plans[planIndex - 1].name}`, keepOpen: true, onClick: () => changePlan(-1) }] : []),
                ...(cs.status === 'Active' ? [
                    { label: 'Pause', keepOpen: true, onClick: () => setServiceStatus('Paused', `${cs.serviceName} paused`) },
                    { label: 'Cancel', danger: true, keepOpen: true, onClick: () => modal.confirm({
                        title: 'Cancel subscription',
                        message: `Cancel the ${cs.serviceName} subscription for ${cs.customer}? Recurring billing stops immediately.`,
                        confirmLabel: 'Cancel subscription',
                        danger: true,
                        onConfirm: () => setServiceStatus('Cancelled', `${cs.serviceName} subscription cancelled`),
                    }) },
                ] : cs.status !== 'Cancelled' ? [
                    { label: 'Reactivate', primary: true, keepOpen: true, onClick: () => setServiceStatus('Active', `${cs.serviceName} reactivated`) },
                ] : []),
            ],
        });
    };

    /* ---------- email / call ---------- */
    const openEmailModal = (customer) => {
        const form = collector({ to: customer.email, subject: '', body: `Hi ${customer.contact},\n\n` });
        modal.form({
            title: `Email ${customer.contact}`,
            submitLabel: 'Send',
            children: (
                <>
                    <Field name="to" label="To" required {...form.bind('to')} />
                    <Field name="subject" label="Subject" placeholder="Quick follow-up" required {...form.bind('subject')} />
                    <Field name="body" label="Message" type="textarea" rows={5} {...form.bind('body')} />
                </>
            ),
            onSubmit: () => {
                if (!form.values.to || !form.values.subject) { Toast.error('Fill in the required fields'); return false; }
                Store.update('customers', customer.id, {
                    lastContact: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                });
                Toast.success(`Email sent to ${customer.email}`);
            },
        });
    };

    const openCallModal = (customer) => {
        modal.detail({
            title: `Call ${customer.contact}`,
            content: (
                <div className="detail-list">
                    <div className="detail-row"><span className="dr-label">Phone</span><span className="dr-value mono">{customer.phone}</span></div>
                    <div className="detail-row"><span className="dr-label">Company</span><span className="dr-value">{customer.name}</span></div>
                </div>
            ),
            actions: [{ label: 'Open dialer', primary: true, onClick: () => Toast.info(`Dialing ${customer.phone}…`) }],
        });
    };

    const deleteCustomer = (id) => {
        const customer = customers.find((c) => c.id === id);
        modal.confirm({
            title: 'Delete customer',
            message: `Are you sure you want to delete ${customer?.name || 'this customer'}? Their orders and invoices will remain.`,
            confirmLabel: 'Delete',
            danger: true,
            onConfirm: () => {
                if (Store.delete('customers', id)) Toast.success(`Customer ${customer?.name} deleted`);
                else Toast.error('Failed to delete customer');
            },
        });
    };

    return (
        <>
            <PageHeader title="CRM" description="Manage customers, leads, and the sales pipeline">
                <Btn variant="primary" icon="plus" onClick={() => openCustomerForm()}>Add customer</Btn>
            </PageHeader>

            <KpiGrid>
                <KpiCard label="Total customers" value={customers.length} change="+127 this month" />
                <KpiCard label="Active leads" value={customers.filter((c) => c.stage !== 'Customer').length} change="+34 this week" />
                <KpiCard label="Pipeline value" value={`$${(customers.reduce((s, c) => s + c.value, 0) / 1000).toFixed(0)}K`} change="+18.5% vs last month" />
                <KpiCard label="Conversion rate" value="28.4%" change="+3.2 pt vs last month" />
            </KpiGrid>

            <FiltersBar
                active={filter}
                onTab={setFilter}
                tabs={[
                    { key: 'all', label: 'All contacts' },
                    { key: 'customer', label: 'Customers' },
                    { key: 'lead', label: 'Leads' },
                ]}
            >
                <SearchBox placeholder="Search customers" value={query} onChange={setQuery} />
            </FiltersBar>

            <TableContainer id="crmTable">
                <DataTable
                    head={[
                        { label: '' }, { label: 'Company' }, { label: 'Contact person' }, { label: 'Email' },
                        { label: 'Value' }, { label: 'Stage' }, { label: 'Last contact' }, { label: '' },
                    ]}
                >
                    {!visible.length ? (
                        <tr><td colSpan={8}>
                            <div className="empty-state">
                                <div className="es-title">No customers match</div>
                                <div className="es-text">Try clearing the search or filters, or add a new customer.</div>
                            </div>
                        </td></tr>
                    ) : visible.map((c) => (
                        <tr
                            key={c.id}
                            data-customer-id={c.id}
                            style={{ cursor: 'pointer' }}
                            onClick={(e) => { if (!e.target.matches('input[type="checkbox"]') && !e.target.closest('.table-actions')) viewCustomer(c.id); }}
                        >
                            <td><input type="checkbox" className="checkbox" aria-label={`Select ${c.name}`} onClick={(e) => e.stopPropagation()} /></td>
                            <td><CellWithAvatar avatar={c.name.charAt(0)} primary>{c.name}</CellWithAvatar></td>
                            <td>{c.contact}</td>
                            <td>
                                <a
                                    href="#" className="table-link"
                                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); openEmailModal(c); }}
                                >{c.email}</a>
                            </td>
                            <td className="table-value">${Number(c.value).toLocaleString('en-US')}</td>
                            <td><StatusBadge status={c.stage} tone={STAGE_BADGE[c.stage] || 'neutral'} /></td>
                            <td className="table-secondary mono">{c.lastContact}</td>
                            <td onClick={(e) => e.stopPropagation()}>
                                <div className="table-actions">
                                    <IconBtn title="Open customer" icon="eye" onClick={() => viewCustomer(c.id)} />
                                    <DropdownMenu
                                        items={[
                                            { label: 'Open customer', icon: 'eye', onClick: () => viewCustomer(c.id) },
                                            { label: 'Edit customer', icon: 'edit', onClick: () => openCustomerForm(c) },
                                            '-',
                                            { label: 'Send email', icon: 'mail', onClick: () => openEmailModal(c) },
                                            { label: 'Call', icon: 'phone', onClick: () => openCallModal(c) },
                                            { label: 'View orders', icon: 'box', onClick: () => router.push('/admin/orders') },
                                            { label: 'View invoices', icon: 'doc', onClick: () => router.push('/admin/invoices') },
                                            '-',
                                            { label: 'Delete customer', icon: 'trash', danger: true, onClick: () => deleteCustomer(c.id) },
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
