'use client';

// Reports view — React port of js/modules/reports.js: six pre-built reports
// generated from live store data, preview modal + CSV export.

import { useCollection, useModal } from '@/components/modules/hooks';
import ScrollCue from '@/components/ui/ScrollCue';
import { Toast } from '@/lib/toast';
import { exportCSV } from '@/lib/csv';
import { PageHeader, Btn, KpiGrid, KpiCard, DetailList, DetailRow } from '@/components/ui/primitives';

export default function ReportsView() {
    const modal = useModal();
    const orders = useCollection('orders');
    const invoices = useCollection('invoices');
    const payments = useCollection('payments');
    const customers = useCollection('customers');
    const employees = useCollection('employees');
    const leaveRequests = useCollection('leaveRequests');
    const products = useCollection('products');
    const subscriptions = useCollection('subscriptions');
    const services = useCollection('services');
    const serviceOrders = useCollection('serviceOrders');
    const quotes = useCollection('quotes');

    const REPORTS = {
        sales: {
            title: 'Sales report', source: 'Orders',
            description: 'Every order with customer, channel, status, and totals.',
            load: () => orders.map((o) => ({
                order: o.id, customer: o.customer, channel: o.channel,
                status: o.status, units: o.quantity, total_usd: o.price, placed: `${o.date} ${o.time}`,
            })),
            summary: (rows) => [
                ['Total orders', String(rows.length)],
                ['Total revenue', '$' + rows.reduce((s, r) => s + r.total_usd, 0).toLocaleString('en-US')],
                ['Completed', String(rows.filter((r) => r.status === 'Completed').length)],
                ['Awaiting action', String(rows.filter((r) => ['In progress', 'Attention'].includes(r.status)).length)],
            ],
        },
        financial: {
            title: 'Financial report', source: 'Invoices + Payments',
            description: 'Invoices, payments, outstanding balances, and fees.',
            load: () => invoices.map((i) => ({
                invoice: i.id, customer: i.customer, issued: i.date, due: i.dueDate,
                amount_usd: i.amount, status: i.status,
                paid_usd: payments.filter((p) => p.invoice === i.id).reduce((s, p) => s + p.amount, 0),
            })),
            summary: (rows) => [
                ['Billed', '$' + rows.reduce((s, r) => s + r.amount_usd, 0).toLocaleString('en-US')],
                ['Collected', '$' + rows.reduce((s, r) => s + r.paid_usd, 0).toLocaleString('en-US')],
                ['Outstanding', '$' + rows.filter((r) => ['Pending', 'Sent', 'Overdue'].includes(r.status)).reduce((s, r) => s + r.amount_usd, 0).toLocaleString('en-US')],
                ['Overdue invoices', String(rows.filter((r) => r.status === 'Overdue').length)],
            ],
        },
        customers: {
            title: 'Customer report', source: 'CRM',
            description: 'Pipeline value by company, stage, and last contact.',
            load: () => customers.map((c) => ({
                id: c.id, company: c.name, contact: c.contact, email: c.email,
                stage: c.stage, value_usd: c.value, last_contact: c.lastContact,
            })),
            summary: (rows) => [
                ['Total customers', String(rows.length)],
                ['Pipeline value', '$' + rows.reduce((s, r) => s + r.value_usd, 0).toLocaleString('en-US')],
                ['Active customers', String(rows.filter((r) => r.stage === 'Customer').length)],
                ['Leads in pipeline', String(rows.filter((r) => r.stage !== 'Customer').length)],
            ],
        },
        hr: {
            title: 'HR report', source: 'Employees + Leave',
            description: 'Headcount, departments, roles, and leave history.',
            load: () => employees.map((e) => ({
                id: e.id, name: e.name, role: e.role, department: e.department,
                status: e.status, joined: e.joinDate,
                leave_days: leaveRequests.filter((l) => l.employee === e.name && l.status === 'Approved').reduce((s, l) => s + l.days, 0),
            })),
            summary: (rows) => [
                ['Headcount', String(rows.length)],
                ['Active', String(rows.filter((r) => r.status === 'Active').length)],
                ['Departments', String(new Set(rows.map((r) => r.department)).size)],
                ['Approved leave days', String(rows.reduce((s, r) => s + r.leave_days, 0))],
            ],
        },
        inventory: {
            title: 'Inventory report', source: 'Inventory',
            description: 'Stock levels, reorder points, and inventory value.',
            load: () => products.map((p) => ({
                sku: p.sku, product: p.name, category: p.category, warehouse: p.warehouse,
                stock: p.stock, reorder_at: p.reorder,
                value_usd: Math.round(p.stock * p.price),
            })),
            summary: (rows) => [
                ['Products', String(rows.length)],
                ['Inventory value', '$' + rows.reduce((s, r) => s + r.value_usd, 0).toLocaleString('en-US')],
                ['Below reorder point', String(rows.filter((r) => r.stock <= r.reorder_at).length)],
                ['Warehouses', String(new Set(rows.map((r) => r.warehouse)).size)],
            ],
        },
        subscriptions: {
            title: 'Subscription report', source: 'Subscriptions',
            description: 'MRR, churn, and per-customer subscription terms.',
            load: () => subscriptions.map((s) => ({
                id: s.id, customer: s.customer, plan: s.plan, cycle: s.cycle,
                amount_usd: s.amount, status: s.status, renewal: s.renewal,
            })),
            summary: (rows) => [
                ['Subscriptions', String(rows.length)],
                ['Active', String(rows.filter((r) => r.status === 'Active').length)],
                ['Monthly value', '$' + rows.filter((r) => r.status === 'Active' && r.cycle === 'Monthly').reduce((s, r) => s + r.amount_usd, 0).toLocaleString('en-US')],
                ['Cancelled', String(rows.filter((r) => r.status === 'Cancelled').length)],
            ],
        },
        services: {
            title: 'Services report', source: 'Services + Quotes + Delivery',
            description: 'Catalog health, service orders, delivery status, and quote conversion.',
            load: () => services.map((s) => {
                const sold = serviceOrders.filter((o) => o.serviceId === s.id);
                const recurring = sold.filter((o) => o.recurring && o.status !== 'Cancelled');
                const mrr = recurring.reduce((sum, o) => sum + (o.cycle === 'Annual' ? o.price / 12 : o.price), 0);
                return {
                    id: s.id, service: s.name, category: s.category, type: s.type, status: s.status,
                    plans: s.plans.length,
                    from_price: s.plans.length ? Math.min(...s.plans.map((p) => p.price)) : 0,
                    sold_on_deals: sold.length,
                    in_delivery: sold.filter((o) => o.status === 'In delivery').length,
                    recurring_mrr: Math.round(mrr),
                };
            }),
            summary: (rows) => {
                const mrr = rows.reduce((s, r) => s + r.recurring_mrr, 0);
                return [
                    ['Services', String(rows.length)],
                    ['Recurring MRR', '$' + mrr.toLocaleString('en-US')],
                    ['Service orders', String(rows.reduce((s, r) => s + r.sold_on_deals, 0))],
                    ['Quotes accepted', String(quotes.filter((q) => q.status === 'Accepted').length) + ' of ' + quotes.length],
                ];
            },
        },
    };

    const previewReport = (key) => {
        const report = REPORTS[key];
        const rows = report.load();
        const cols = rows.length ? Object.keys(rows[0]) : [];
        modal.detail({
            title: report.title,
            wide: true,
            content: (
                <>
                    <h3>Summary</h3>
                    <DetailList>
                        {report.summary(rows).map(([label, value]) => (
                            <DetailRow key={label} label={label}><span className="mono">{value}</span></DetailRow>
                        ))}
                    </DetailList>
                    <h3>Details</h3>
                    {rows.length ? (
                        <ScrollCue className="table-scroll">
                            <table className="data-table">
                                <thead><tr>{cols.map((c) => <th key={c}>{c.replace(/_/g, ' ')}</th>)}</tr></thead>
                                <tbody>
                                    {rows.slice(0, 12).map((r, i) => (
                                        <tr key={i}>{cols.map((c) => <td key={c} className="mono">{String(r[c])}</td>)}</tr>
                                    ))}
                                </tbody>
                            </table>
                        </ScrollCue>
                    ) : <p>No data.</p>}
                    {rows.length > 12 ? (
                        <p className="form-hint" style={{ marginTop: 8 }}>Showing 12 of {rows.length} rows — export for the full dataset.</p>
                    ) : null}
                </>
            ),
            actions: [{
                label: 'Export CSV', primary: true,
                onClick: () => {
                    if (!rows.length) { Toast.warning('No data to export'); return; }
                    if (exportCSV(rows, `ektazept-${key}-report.csv`)) Toast.success(`${report.title} exported (${rows.length} rows)`);
                },
            }],
        });
    };

    const runReport = (key) => {
        const report = REPORTS[key];
        const rows = report.load();
        if (!rows.length) { Toast.warning('No data to export'); return; }
        if (exportCSV(rows, `ektazept-${key}-report.csv`)) Toast.success(`${report.title} exported (${rows.length} rows)`);
    };

    const cards = [
        ['sales', 'Sales report', 'Every order with customer, channel, status, and totals.', 'Orders'],
        ['financial', 'Financial report', 'Invoices, payments, outstanding balances, and fees.', 'Invoices + Payments'],
        ['customers', 'Customer report', 'Pipeline value by company, stage, and last contact.', 'CRM'],
        ['hr', 'HR report', 'Headcount, departments, roles, and leave history.', 'Employees + Leave'],
        ['inventory', 'Inventory report', 'Stock levels, reorder points, and inventory value.', 'Inventory'],
        ['subscriptions', 'Subscription report', 'MRR, churn, and per-customer subscription terms.', 'Subscriptions'],
        ['services', 'Services report', 'Catalog health, delivery status, and quote conversion.', 'Services + Quotes'],
    ];

    return (
        <>
            <PageHeader title="Reports" description="Pre-built reports generated from your live data" />

            <KpiGrid>
                <KpiCard label="Sales report" value={`${orders.length} orders`} change="by status and channel" />
                <KpiCard label="Financial report" value={`$${invoices.reduce((s, i) => s + i.amount, 0).toLocaleString('en-US')}`} change="billed across invoices" />
                <KpiCard label="HR report" value={`${employees.length} employees`} change="headcount and departments" />
                <KpiCard label="Inventory report" value={`${products.length} products`} change="stock and valuation" />
            </KpiGrid>

            <div className="projects-grid" id="reportGrid">
                {cards.map(([key, title, description, source]) => (
                    <div className="project-card" key={key}>
                        <div className="project-header">
                            <div>
                                <h3 className="project-name">{title}</h3>
                                <p className="project-client">{source}</p>
                            </div>
                        </div>
                        <p style={{ fontSize: '13.5px', color: 'var(--ink-2)', lineHeight: 1.6 }}>{description}</p>
                        <div className="project-actions">
                            <Btn size="sm" onClick={() => previewReport(key)}>Preview</Btn>
                            <Btn size="sm" variant="primary" onClick={() => runReport(key)}>Run + export CSV</Btn>
                        </div>
                    </div>
                ))}
            </div>
        </>
    );
}
