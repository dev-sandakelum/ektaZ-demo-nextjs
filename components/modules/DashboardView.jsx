'use client';

import { useState } from 'react';
// Dashboard view — React port of js/modules/dashboard.js.
// KPI cards, revenue chart (SVG, hover + click details), recent activity,
// top products, open orders — all wired to the live store.

import { useRouter } from 'next/navigation';
import { useCollection, useModal } from '@/components/modules/hooks';
import { exportCSV } from '@/lib/csv';
import { Toast } from '@/lib/toast';
import { LineChart } from '@/components/charts/Charts';
import {
    PageHeader, Btn, KpiGrid, KpiCard, Card, DataTable, StatusBadge, DetailGrid, DetailItem, DetailList, DetailRow,
} from '@/components/ui/primitives';
import Ic from '@/components/ui/Ic';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const REVENUE = {
    '2026': [78, 82, 91, 88, 97, 104, 109, 116, 112, 118, 121, 124.5],
    '2025': [66, 68, 72, 73, 76, 79, 81, 84, 82, 85, 88, 90],
};

const ACTIVITY = [
    { icon: 'payment', title: 'Payment received', meta: 'INV-1234 · $2,450.00', time: '14:32', module: 'invoices' },
    { icon: 'customer', title: 'Customer registered', meta: 'Acme Corporation', time: '14:19', module: 'crm' },
    { icon: 'order', title: 'Order shipped', meta: 'ORD-5678', time: '13:05', module: 'orders' },
    { icon: 'ticketX', title: 'Ticket resolved', meta: 'TKT-9012', time: '12:40', module: 'tickets' },
    { icon: 'renewal', title: 'Subscription renewed', meta: 'Pro plan · $99/mo', time: '11:18', module: 'subscriptions' },
];

const TOP_PRODUCTS = [
    { name: 'Enterprise plan', category: 'Subscription', amount: '$45,320', count: '234 sales', pct: 100 },
    { name: 'Professional services', category: 'Consulting', amount: '$32,100', count: '87 projects', pct: 71 },
    { name: 'Premium support', category: 'Support package', amount: '$28,450', count: '156 subscriptions', pct: 63 },
    { name: 'API access', category: 'Add-on', amount: '$18,920', count: '421 licenses', pct: 42 },
];

const ORDER_STATUS_TONE = { Ready: 'success', 'In progress': 'info', Completed: 'success', Attention: 'warning' };

export default function DashboardView() {
    const router = useRouter();
    const modal = useModal();
    const orders = useCollection('orders');
    const invoices = useCollection('invoices');
    const [range, setRange] = useState(12);

    const overdue = invoices.filter((i) => i.status === 'Overdue').length;
    const revenue = REVENUE['2026'][11];

    const kpis = [
        {
            key: 'revenue', label: 'Revenue this month', value: `$${Math.round(revenue * 1000).toLocaleString('en-US')}`,
            change: '+12.5% vs November', dir: 'positive',
            onClick: () => modal.detail({
                title: 'Revenue this month',
                content: (
                    <>
                        <DetailGrid>
                            <DetailItem label="December 2026"><span className="mono">$124,500</span></DetailItem>
                            <DetailItem label="November 2026"><span className="mono">$110,600</span></DetailItem>
                            <DetailItem label="Change">+12.5%</DetailItem>
                            <DetailItem label="Year to date"><span className="mono">$1,190,800</span></DetailItem>
                        </DetailGrid>
                        <h3>Top contributors</h3>
                        <DetailList>
                            <DetailRow label="Enterprise plan"><span className="mono">$45,320</span></DetailRow>
                            <DetailRow label="Professional services"><span className="mono">$32,100</span></DetailRow>
                            <DetailRow label="Premium support"><span className="mono">$28,450</span></DetailRow>
                        </DetailList>
                    </>
                ),
            }),
        },
        { key: 'customers', label: 'Active customers', value: '2,543', change: '+8.2% vs November', dir: 'positive', onClick: () => router.push('/admin/crm') },
        { key: 'subscriptions', label: 'Active subscriptions', value: '1,234', change: '+5.7% vs November', dir: 'positive', onClick: () => router.push('/admin/subscriptions') },
        {
            key: 'conversion', label: 'Conversion rate', value: '24.8%', change: '2.1 pt vs November', dir: 'negative',
            onClick: () => modal.detail({
                title: 'Conversion funnel',
                content: (
                    <DetailList>
                        <DetailRow label="Visitors"><span className="mono">48,210</span></DetailRow>
                        <DetailRow label="Sign-ups"><span className="mono">11,948</span></DetailRow>
                        <DetailRow label="Trials started"><span className="mono">6,014</span></DetailRow>
                        <DetailRow label="Paid conversions"><span className="mono">1,492</span></DetailRow>
                        <DetailRow label="Visitor → paid">3.1%</DetailRow>
                        <DetailRow label="Trial → paid">24.8%</DetailRow>
                    </DetailList>
                ),
            }),
        },
    ];

    const months = MONTHS.slice(12 - range);
    const cur = REVENUE['2026'].slice(12 - range);
    const prev = REVENUE['2025'].slice(12 - range);

    const exportDashboard = () => {
        const data = MONTHS.map((m, i) => ({
            month: `${m} 2026`,
            revenue_2026: Math.round(REVENUE['2026'][i] * 1000),
            revenue_2025: Math.round(REVENUE['2025'][i] * 1000),
        }));
        if (exportCSV(data, 'ektazept-dashboard-2026.csv')) Toast.success('Dashboard data exported to CSV');
        else Toast.error('Nothing to export');
    };

    return (
        <>
            <PageHeader
                title="December 2026"
                description={`${invoices.filter((i) => i.status === 'Paid').length} payments received, ${orders.filter((o) => o.status !== 'Completed').length} open orders, ${overdue} invoice${overdue === 1 ? '' : 's'} overdue`}
            >
                <Btn variant="secondary" icon="download" onClick={exportDashboard}>Export</Btn>
            </PageHeader>

            <KpiGrid>
                {kpis.map((k) => (
                    <KpiCard key={k.key} label={k.label} value={k.value} change={k.change} dir={k.dir} onClick={k.onClick} />
                ))}
            </KpiGrid>

            <div className="dashboard-grid">
                <Card
                    title="Revenue overview"
                    subtitle="Monthly revenue, 2026 vs 2025"
                    actions={
                        <select
                            className="select-input"
                            aria-label="Period"
                            value={range}
                            onChange={(e) => { setRange(Number(e.target.value)); Toast.info(`Showing last ${e.target.value} months`); }}
                        >
                            <option value={12}>Last 12 months</option>
                            <option value={6}>Last 6 months</option>
                            <option value={3}>Last 3 months</option>
                        </select>
                    }
                >
                    <div className="chart-placeholder">
                        <LineChart
                            current={cur}
                            previous={prev}
                            labels={months}
                            hits={(i) => modal.detail({
                                title: `${months[i]} 2026 revenue`,
                                content: (
                                    <DetailGrid>
                                        <DetailItem label="2026"><span className="mono">${(cur[i] * 1000).toLocaleString('en-US')}</span></DetailItem>
                                        <DetailItem label="2025"><span className="mono">${(prev[i] * 1000).toLocaleString('en-US')}</span></DetailItem>
                                        <DetailItem label="Change">{cur[i] > prev[i] ? '+' : ''}{(((cur[i] - prev[i]) / prev[i]) * 100).toFixed(1)}%</DetailItem>
                                        <DetailItem label="Difference"><span className="mono">${Math.round((cur[i] - prev[i]) * 1000).toLocaleString('en-US')}</span></DetailItem>
                                    </DetailGrid>
                                ),
                            })}
                        />
                    </div>
                </Card>

                <Card title="Recent activity">
                    <div className="activity-list">
                        {ACTIVITY.map((a, i) => (
                            <div
                                key={i}
                                className="activity-item"
                                role="button"
                                tabIndex={0}
                                onClick={() => router.push(`/admin/${a.module}`)}
                                onKeyDown={(e) => { if (e.key === 'Enter') router.push(`/admin/${a.module}`); }}
                            >
                                <div className="activity-icon"><Ic name={a.icon} width={18} height={18} /></div>
                                <div className="activity-content">
                                    <div className="activity-title">{a.title}</div>
                                    <div className="activity-meta">{a.meta}</div>
                                </div>
                                <div className="activity-time">{a.time}</div>
                            </div>
                        ))}
                    </div>
                </Card>

                <Card title="Top products" subtitle="by revenue, this quarter">
                    <div className="product-list">
                        {TOP_PRODUCTS.map((p) => (
                            <div className="product-item" key={p.name}>
                                <div className="product-row">
                                    <div><span className="product-name">{p.name}</span><span className="product-category">{p.category}</span></div>
                                    <div className="product-amount">{p.amount}</div>
                                </div>
                                <div className="product-bar"><div className="product-bar-fill" style={{ width: `${p.pct}%` }} /></div>
                                <div className="product-row">
                                    <span className="product-count">{p.count}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>

                <Card
                    title="Open orders"
                    actions={
                        <a
                            href="/admin/orders"
                            className="table-link"
                            onClick={(e) => { e.preventDefault(); router.push('/admin/orders'); }}
                        >View all</a>
                    }
                    flush
                >
                    <div className="table-scroll">
                        <DataTable head={[{ label: 'Order' }, { label: 'Customer' }, { label: 'Total' }, { label: 'Status' }]}>
                            {orders.filter((o) => o.status !== 'Completed').slice(0, 4).map((o) => (
                                <tr key={o.id} style={{ cursor: 'pointer' }} onClick={() => router.push('/admin/orders')}>
                                    <td className="mono">{o.id}</td>
                                    <td>{o.customer}</td>
                                    <td className="table-value">${Number(o.price).toLocaleString('en-US')}</td>
                                    <td><StatusBadge status={o.status} tone={ORDER_STATUS_TONE[o.status] || 'neutral'} /></td>
                                </tr>
                            ))}
                        </DataTable>
                    </div>
                </Card>
            </div>
        </>
    );
}
