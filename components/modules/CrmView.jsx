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
    CellWithAvatar, StatusBadge, DetailGrid, DetailItem,
} from '@/components/ui/primitives';

const STAGE_BADGE = { Customer: 'success', Negotiation: 'info', Qualification: 'warning' };

export default function CrmView() {
    const router = useRouter();
    const modal = useModal();
    const customers = useCollection('customers');
    const orders = useCollection('orders');
    const invoices = useCollection('invoices');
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
