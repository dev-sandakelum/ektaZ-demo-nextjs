'use client';

// Invoices view — React port of js/modules/invoices.js: CRUD with line items
// + live totals + tax, the document-grade preview (print-ready), email,
// record payment, CSV export, per-row menus.

import { useMemo, useState } from 'react';
import { useCollection, useModal } from '@/components/modules/hooks';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { exportCSV } from '@/lib/csv';
import { fmtDate, fmtMoney, itemsTotal, taxAmount, currencySymbol, isoDate } from '@/lib/format';
import { Field, collector } from '@/components/ui/Field';
import { ItemEditor } from '@/components/ui/ItemEditor';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import {
    PageHeader, Btn, IconBtn, KpiGrid, KpiCard, FiltersBar, SearchBox, TableContainer, DataTable,
    CellWithAvatar, StatusBadge, DetailGrid, DetailItem,
} from '@/components/ui/primitives';

const STATUS_TONE = { Paid: 'success', Pending: 'warning', Sent: 'info', Overdue: 'error', Draft: 'neutral' };

export default function InvoicesView() {
    const modal = useModal();
    const invoices = useCollection('invoices');
    const customers = useCollection('customers');
    const subscriptions = useCollection('subscriptions');
    const companyProfile = useCollection('companyProfile');
    const payments = useCollection('payments');
    const locations = useCollection('locations');
    const [tab, setTab] = useState('all');
    const [query, setQuery] = useState('');

    const paid = invoices.filter((i) => i.status === 'Paid');
    const pending = invoices.filter((i) => ['Pending', 'Sent'].includes(i.status));
    const overdue = invoices.filter((i) => i.status === 'Overdue');
    const outstanding = pending.reduce((s, i) => s + i.amount, 0);

    const visible = useMemo(() => {
        let list = invoices;
        if (tab === 'pending') list = list.filter((i) => ['Pending', 'Sent'].includes(i.status));
        else if (tab !== 'all') list = list.filter((i) => i.status.toLowerCase() === tab);
        if (query) {
            const q = query.toLowerCase();
            list = list.filter((i) => `${i.id} ${i.customer} ${i.status} ${i.amount}`.toLowerCase().includes(q));
        }
        return list;
    }, [invoices, tab, query]);

    const customerOptions = customers.length ? customers.map((c) => c.name) : ['Acme Corporation', 'TechStart Inc'];
    const emailOf = (name) => customers.find((c) => c.name === name)?.email || `billing@${name.toLowerCase().replace(/[^a-z]/g, '')}.com`;

    /* ---------- recurring billing (issue #5) ---------- */
    const billRecurring = () => {
        const subs = subscriptions.filter((s) => s.status === 'Active');
        if (!subs.length) { Toast.warning('No active subscriptions to bill'); return; }
        const monthLabel = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        const lines = subs.map((s) => ({
            subscription: s, description: `${s.plan} plan (${monthLabel})`,
            qty: 1, price: s.cycle === 'Annual' ? s.amount / 12 : s.amount,
        }));
        let billed = 0;
        modal.form({
            title: `Recurring billing — ${monthLabel}`,
            submitLabel: `Generate ${subs.length} invoice${subs.length > 1 ? 's' : ''}`,
            wide: true,
            children: (
                <div className="form-field">
                    <label>Active subscriptions to bill</label>
                    <TableContainer>
                        <DataTable head={[{ label: 'Customer' }, { label: 'Plan' }, { label: 'Cycle' }, { label: 'Amount', style: { textAlign: 'right' } }]}>
                            {lines.map((l, i) => (
                                <tr key={i}>
                                    <td>{l.subscription.customer}</td>
                                    <td className="table-secondary">{l.subscription.plan}</td>
                                    <td className="table-secondary">{l.subscription.cycle === 'Annual' ? 'Annual (1/12)' : 'Monthly'}</td>
                                    <td className="table-value mono" style={{ textAlign: 'right' }}>{fmtMoney(l.price)}</td>
                                </tr>
                            ))}
                        </DataTable>
                    </TableContainer>
                </div>
            ),
            onSubmit: () => {
                const due = new Date();
                due.setDate(due.getDate() + 14);
                lines.forEach((l) => {
                    const amount = Math.round(l.price * 100) / 100;
                    Store.create('invoices', {
                        id: Store.nextId('invoices', 'INV'),
                        customer: l.subscription.customer,
                        amount, tax: 0, taxPct: 0,
                        date: isoDate(),
                        dueDate: due.toISOString().slice(0, 10),
                        status: 'Sent',
                        notes: `Recurring billing — ${l.description}`,
                        items: [{ description: l.description, qty: 1, price: amount }],
                    });
                    billed += amount;
                });
                Toast.success(`${lines.length} invoices generated — $${billed.toLocaleString('en-US')} billed`);
            },
        });
    };

    /* ---------- create / edit with line items ---------- */
    const openInvoiceForm = (invoice = null) => {
        const items0 = invoice?.items?.length ? invoice.items : [{ description: '', qty: 1, price: 0 }];
        const form = collector({
            customer: invoice?.customer || '',
            date: invoice?.date || isoDate(),
            dueDate: invoice?.dueDate || '',
            status: invoice?.status || 'Draft',
            notes: invoice?.notes || '',
        });
        let items = [...items0];
        let taxPct = invoice?.taxPct ?? 0;

        const setItems = (next) => { items = next; };
        const setTax = (v) => { taxPct = v; };

        modal.form({
            title: invoice ? `Edit ${invoice.id}` : 'Create invoice',
            submitLabel: invoice ? 'Save changes' : 'Create invoice',
            wide: true,
            children: (
                <InvoiceFormFields
                    form={form}
                    customerOptions={customerOptions}
                    items={items0}
                    onItems={setItems}
                    taxPct0={taxPct}
                    onTax={setTax}
                />
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.customer || !v.date || !v.dueDate || !v.status) { Toast.error('Fill in the required fields'); return false; }
                const cleanItems = items
                    .map((it) => ({ description: String(it.description || '').trim(), qty: parseInt(it.qty) || 0, price: parseFloat(it.price) || 0 }))
                    .filter((it) => it.description && it.qty > 0);
                if (!cleanItems.length) { Toast.error('Add at least one line item'); return false; }
                if (v.dueDate < v.date) { Toast.error('Due date cannot be before the invoice date'); return false; }
                const subtotal = itemsTotal(cleanItems);
                const pct = parseFloat(taxPct) || 0;
                const amount = subtotal + taxAmount(subtotal, pct);
                if (invoice) {
                    Store.update('invoices', invoice.id, { ...v, items: cleanItems, taxPct: pct, amount });
                    Toast.success(`Invoice ${invoice.id} updated`);
                } else {
                    const record = { id: Store.nextId('invoices', 'INV'), ...v, items: cleanItems, taxPct: pct, amount };
                    Store.create('invoices', record);
                    Toast.success(`Invoice ${record.id} created — $${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`);
                }
            },
        });
    };

    /* ---------- document preview ---------- */
    // Matches the corporate-blue reference design: notched header band with
    // the real org logo, org identity block, INVOICE TO + meta, badge/banding
    // table, payment block from real payment records, totals pill, signature.
    const viewInvoice = (id) => {
        const inv = invoices.find((i) => i.id === id);
        if (!inv) return;
        const subtotal = itemsTotal(inv.items);
        const tax = taxAmount(subtotal, inv.taxPct);
        const total = (inv.items || []).length ? subtotal + tax : Number(inv.amount);
        const customer = customers.find((c) => c.name === inv.customer);
        const cur = currencySymbol(companyProfile.currency);
        const pay = payments.find((p) => p.invoice === inv.id);
        const hq = locations.find((l) => l.isPrimary) || locations[0];

        modal.detail({
            title: `Invoice ${inv.id}`,
            wide: true,
            content: (
                <div className="print-area">
                    <div className="invoice-doc" data-status={inv.status}>
                        <header className="inv-head">
                            <div className="inv-brand">
                                {/* fixed-size logo inside the printable invoice document */}
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img className="inv-logo" src="/images/favicon.png" alt={`${companyProfile.name} logo`} />
                                <div className="inv-brand-text">
                                    <div className="inv-brand-name">{companyProfile.name}</div>
                                    <div className="inv-brand-tag">{(companyProfile.tagline || '').toUpperCase()}</div>
                                </div>
                            </div>
                            <div className="inv-head-title">INVOICE</div>
                            <div className="inv-status"><span className="inv-status-dot" />{inv.status}</div>
                        </header>

                        <div className="inv-meta-grid">
                            <div className="inv-bill">
                                <div className="inv-bill-label">INVOICE TO:</div>
                                <div className="inv-bill-name">{inv.customer}</div>
                                {customer?.contact ? <div className="inv-bill-lines">{customer.contact}</div> : null}
                                {customer?.address ? <div className="inv-bill-lines">{customer.address}</div> : null}
                                {customer?.phone ? <div className="inv-bill-lines mono">{customer.phone}</div> : null}
                                {customer?.email ? <div className="inv-bill-lines mono">{customer.email}</div> : null}
                            </div>
                            <div className="inv-meta">
                                <div className="inv-meta-row"><span className="inv-meta-label">Invoice No.</span><span className="inv-meta-value mono">{inv.id}</span></div>
                                <div className="inv-meta-row"><span className="inv-meta-label">Invoice Date</span><span className="inv-meta-value mono">{fmtDate(inv.date)}, {new Date(inv.date + 'T00:00:00').getFullYear()}</span></div>
                                <div className="inv-meta-row"><span className="inv-meta-label">Due Date</span><span className="inv-meta-value mono">{fmtDate(inv.dueDate)}, {new Date(inv.dueDate + 'T00:00:00').getFullYear()}</span></div>
                            </div>
                        </div>

                        <table className="inv-table">
                            <thead>
                                <tr>
                                    <th className="inv-col-no">NO.</th>
                                    <th className="inv-col-desc">PRODUCT DESCRIPTION</th>
                                    <th className="inv-col-price">PRICE</th>
                                    <th className="inv-col-qty">QUANTITY</th>
                                    <th className="inv-col-amt">TOTAL</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(inv.items || []).map((it, i) => (
                                    <tr key={i}>
                                        <td className="inv-col-no"><span className="inv-no-badge">{String(i + 1).padStart(2, '0')}</span></td>
                                        <td className="inv-col-desc">{it.description}</td>
                                        <td className="inv-col-price mono">{fmtMoney(it.price, cur)}</td>
                                        <td className="inv-col-qty mono">{it.qty}</td>
                                        <td className="inv-col-amt mono">{fmtMoney(it.qty * it.price, cur)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        <div className="inv-summary">
                            <div className="inv-pay">
                                <div className="inv-sec-label">PAYMENT METHOD</div>
                                {pay ? (
                                    <dl className="inv-pay-rows">
                                        <div><dt>Method</dt><dd>{pay.method}</dd></div>
                                        <div><dt>Amount</dt><dd className="mono">{fmtMoney(pay.amount, cur)}</dd></div>
                                        <div><dt>Date</dt><dd className="mono">{pay.date}</dd></div>
                                        <div><dt>Status</dt><dd>{pay.status}</dd></div>
                                    </dl>
                                ) : (
                                    <p className="inv-pay-hint">Payment instructions accompany this invoice.</p>
                                )}
                            </div>
                            <div className="inv-totals">
                                <div className="inv-totals-inner">
                                    <div className="inv-totals-row"><span>Subtotal</span><span className="mono">{fmtMoney(subtotal, cur)}</span></div>
                                    <div className="inv-totals-row"><span>Tax ({inv.taxPct || 0}%)</span><span className="mono">{fmtMoney(tax, cur)}</span></div>
                                    <div className="inv-totals-pill inv-totals-final"><span>Total:</span><span className="mono">{fmtMoney(total, cur)}</span></div>
                                </div>
                            </div>
                        </div>

                        {inv.notes ? (
                            <div className="inv-notes">
                                <div className="inv-notes-label">TERMS &amp; CONDITIONS</div>
                                <p>{inv.notes}</p>
                            </div>
                        ) : null}

                        <footer className="inv-foot">
                            <div className="inv-sign">
                                <div className="inv-sign-script">Ektazept</div>
                                <div className="inv-sign-rule" />
                                <div className="inv-sign-caption">Authorized signature</div>
                            </div>
                            <div className="inv-thanks">Thank You For Your Business</div>
                        </footer>

                        <div className="inv-stripe">
                            <span>{(companyProfile.name || '').toUpperCase()} · {hq ? `${hq.address} · ` : ''}{companyProfile.billingEmail}</span>
                        </div>
                    </div>
                </div>
            ),
            actions: [
                { label: 'Print', onClick: () => window.print() },
                { label: 'Record payment', onClick: () => recordPayment(id) },
                { label: 'Email', onClick: () => openEmailModal(inv) },
                { label: 'Edit', primary: true, onClick: () => openInvoiceForm(inv) },
                { label: 'Delete', danger: true, onClick: () => deleteInvoice(id) },
            ],
        });
    };

    /* ---------- email ---------- */
    const openEmailModal = (inv) => {
        const form = collector({
            to: emailOf(inv.customer),
            subject: `Invoice ${inv.id} from Ektazept`,
            body: `Hello,\n\nPlease find attached invoice ${inv.id} for $${Number(inv.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}, due ${fmtDate(inv.dueDate)}.\n\nThank you,\nEktazept`,
            attach: true,
        });
        modal.form({
            title: `Send invoice ${inv.id}`,
            submitLabel: 'Send',
            children: (
                <>
                    <Field name="to" label="To" required {...form.bind('to')} />
                    <Field name="subject" label="Subject" required {...form.bind('subject')} />
                    <Field name="body" label="Message" type="textarea" rows={5} {...form.bind('body')} />
                    <label className="form-field form-check">
                        <input type="checkbox" defaultChecked aria-label="Attach invoice (PDF)" onChange={(e) => (form.values.attach = e.target.checked)} />
                        <span>Attach invoice (PDF)</span>
                    </label>
                </>
            ),
            onSubmit: () => {
                if (!form.values.to || !form.values.subject) { Toast.error('Fill in the required fields'); return false; }
                if (inv.status === 'Draft') Store.update('invoices', inv.id, { status: 'Sent' });
                Toast.success(`Invoice ${inv.id} sent to ${emailOf(inv.customer)}`);
            },
        });
    };

    /* ---------- record payment ---------- */
    const recordPayment = (id) => {
        const inv = invoices.find((i) => i.id === id);
        if (!inv) return;
        const form = collector({ amount: inv.amount, method: 'Bank transfer', date: isoDate() });
        modal.form({
            title: `Record payment for ${inv.id}`,
            submitLabel: 'Record payment',
            children: (
                <>
                    <Field name="amount" label="Amount received (USD)" type="number" min={0} step={0.01} required {...form.bind('amount')} />
                    <Field name="method" label="Method" type="select" required options={['Bank transfer', 'Credit card', 'Cash']} {...form.bind('method')} />
                    <Field name="date" label="Payment date" type="date" required {...form.bind('date')} />
                </>
            ),
            onSubmit: () => {
                if (!form.values.amount) { Toast.error('Fill in the amount'); return false; }
                const amount = Number(form.values.amount);
                if (amount < inv.amount) Toast.warning(`Partial payment of $${amount.toLocaleString('en-US')} recorded`);
                Store.update('invoices', inv.id, { status: 'Paid' });
                Store.create('payments', {
                    id: Store.nextId('payments', 'PAY'),
                    invoice: inv.id,
                    customer: inv.customer,
                    method: form.values.method,
                    amount,
                    fee: form.values.method === 'Credit card' ? amount * 0.03 : 0,
                    date: form.values.date,
                    status: 'Completed',
                });
                Toast.success(`Payment recorded — ${inv.id} marked Paid`);
            },
        });
    };

    const deleteInvoice = (id) => {
        modal.confirm({
            title: 'Delete invoice',
            message: `Are you sure you want to delete invoice ${id}? This cannot be undone.`,
            confirmLabel: 'Delete',
            danger: true,
            onConfirm: () => {
                if (Store.delete('invoices', id)) Toast.success(`Invoice ${id} deleted`);
            },
        });
    };

    const download = (inv) => {
        exportCSV([inv], `${inv.id}.csv`);
        Toast.success(`${inv.id} downloaded as CSV`);
    };

    return (
        <>
            <PageHeader title="Invoices" description="Create, send, and track invoices">
                <Btn variant="secondary" onClick={billRecurring}>Bill recurring</Btn>
                <Btn variant="primary" icon="plus" onClick={() => openInvoiceForm()}>Create invoice</Btn>
            </PageHeader>

            <KpiGrid>
                <KpiCard label="Billed this month" value={`$${invoices.reduce((s, i) => s + i.amount, 0).toLocaleString('en-US')}`} change={`across ${invoices.length} invoices`} />
                <KpiCard label="Paid" value={paid.length} change={`${invoices.length ? ((paid.length / invoices.length) * 100).toFixed(1) : '0.0'}% paid rate`} />
                <KpiCard label="Outstanding" value={`$${outstanding.toLocaleString('en-US')}`} change={`${pending.length} invoices pending`} />
                <KpiCard label="Overdue" value={overdue.length} change="needs attention" />
            </KpiGrid>

            <FiltersBar
                active={tab}
                onTab={setTab}
                tabs={[
                    { key: 'all', label: 'All invoices', count: invoices.length },
                    { key: 'paid', label: 'Paid', count: paid.length },
                    { key: 'pending', label: 'Pending', count: pending.length },
                    { key: 'overdue', label: 'Overdue', count: overdue.length },
                    { key: 'draft', label: 'Draft' },
                ]}
            >
                <SearchBox placeholder="Search invoices" value={query} onChange={setQuery} />
            </FiltersBar>

            <TableContainer id="invoiceTable">
                <DataTable
                    head={[
                        { label: 'Invoice' }, { label: 'Customer' }, { label: 'Issued' }, { label: 'Due' },
                        { label: 'Amount' }, { label: 'Status' }, { label: '' },
                    ]}
                >
                    {!visible.length ? (
                        <tr><td colSpan={7}>
                            <div className="empty-state">
                                <div className="es-title">No invoices match</div>
                                <div className="es-text">Try clearing the search or filters, or create a new invoice.</div>
                            </div>
                        </td></tr>
                    ) : visible.map((invoice) => (
                        <tr key={invoice.id} data-invoice-id={invoice.id}>
                            <td className="mono table-primary">
                                {invoice.id}
                                {invoice.quoteId ? <div style={{ fontSize: 11, color: 'var(--ink-3)' }}>from {invoice.quoteId}</div> : null}
                            </td>
                            <td><CellWithAvatar avatar={invoice.customer.charAt(0)}>{invoice.customer}</CellWithAvatar></td>
                            <td className="table-secondary mono">{fmtDate(invoice.date)}</td>
                            <td className="table-secondary mono">{fmtDate(invoice.dueDate)}</td>
                            <td className="table-value">${Number(invoice.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                            <td><StatusBadge status={invoice.status} tone={STATUS_TONE[invoice.status] || 'neutral'} /></td>
                            <td>
                                <div className="table-actions">
                                    <IconBtn title="View invoice" icon="eye" data-view={invoice.id} onClick={() => viewInvoice(invoice.id)} />
                                    <IconBtn title="Download CSV" icon="download" onClick={() => download(invoice)} />
                                    <IconBtn title="Send email" icon="mail" onClick={() => openEmailModal(invoice)} />
                                    <DropdownMenu
                                        items={[
                                            { label: 'View invoice', icon: 'eye', onClick: () => viewInvoice(invoice.id) },
                                            { label: 'Edit invoice', icon: 'edit', onClick: () => openInvoiceForm(invoice) },
                                            '-',
                                            { label: 'Send email', icon: 'mail', onClick: () => openEmailModal(invoice) },
                                            ...(invoice.status !== 'Paid'
                                                ? [{ label: 'Record payment', icon: 'card', onClick: () => recordPayment(invoice.id) }]
                                                : []),
                                            { label: 'Print', icon: 'print', onClick: () => { viewInvoice(invoice.id); setTimeout(() => window.print(), 300); } },
                                            '-',
                                            { label: 'Delete invoice', icon: 'trash', danger: true, onClick: () => deleteInvoice(invoice.id) },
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

/* The form body with live item totals — rendered inside the modal */
function InvoiceFormFields({ form, customerOptions, items, onItems, taxPct0, onTax }) {
    const [rows, setRows] = useState(items);
    const [taxPct, setTaxPct] = useState(taxPct0);
    const applyItems = (next) => { setRows(next); onItems(next); };
    const applyTax = (v) => { setTaxPct(v); onTax(v); };

    return (
        <>
            <Field name="customer" label="Customer" type="select" required options={customerOptions} {...form.bind('customer')} />
            <div className="form-row">
                <Field name="date" label="Invoice date" type="date" required {...form.bind('date')} half />
                <Field name="dueDate" label="Due date" type="date" required {...form.bind('dueDate')} half />
            </div>
            <Field name="status" label="Status" type="select" required options={['Draft', 'Sent', 'Pending', 'Paid', 'Overdue']} {...form.bind('status')} />
            <div className="form-field">
                <label>Line items</label>
                <ItemEditor
                    items={rows}
                    onChange={applyItems}
                    totals={{ taxPct, onTaxChange: applyTax }}
                />
            </div>
            <Field name="notes" label="Notes" type="textarea" {...form.bind('notes')} />
        </>
    );
}
