'use client';

// Analytics view — React port of js/modules/analytics.js.

import { useState } from 'react';
import { useModal } from '@/components/modules/hooks';
import { exportCSV } from '@/lib/csv';
import { Toast } from '@/lib/toast';
import { LineChart, PieChart, BarChart } from '@/components/charts/Charts';
import { PageHeader, Btn, KpiGrid, KpiCard, Card, Segmented, DetailGrid } from '@/components/ui/primitives';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DATA = {
    revenue: [78, 82, 91, 88, 97, 104, 109, 116, 112, 118, 121, 124.5],
    revenuePrev: [66, 68, 72, 73, 76, 79, 81, 84, 82, 85, 88, 90],
    customers: [1820, 1860, 1905, 1960, 2010, 2075, 2130, 2205, 2260, 2340, 2420, 2543],
    visitors: [32, 35, 38, 36, 42, 45, 47, 51, 46, 49, 54, 58],
};

const CATS = [
    { label: 'Subscriptions', value: 96, color: '#2B4ACB' },
    { label: 'Services', value: 52, color: '#7A96E8' },
    { label: 'Support', value: 34, color: '#B9C9F2' },
    { label: 'Add-ons', value: 18, color: '#DCE4FA' },
];

export default function AnalyticsView() {
    const [range, setRange] = useState(12);

    const months = MONTHS.slice(12 - range);
    const rev = DATA.revenue.slice(12 - range);
    const revPrev = DATA.revenuePrev.slice(12 - range);
    const cust = DATA.customers.slice(12 - range);
    const visitors = DATA.visitors.slice(12 - range);

    const revSum = rev.reduce((a, b) => a + b, 0);
    const revPrevSum = revPrev.reduce((a, b) => a + b, 0);
    const delta = ((revSum - revPrevSum) / revPrevSum) * 100;
    const custDelta = ((cust[cust.length - 1] - cust[0]) / cust[0]) * 100;
    const visSum = visitors.reduce((a, b) => a + b, 0);

    const exportCsv = () => {
        const rows = MONTHS.map((m, i) => ({
            month: m,
            revenue_k_usd: DATA.revenue[i],
            revenue_prev_k_usd: DATA.revenuePrev[i],
            total_customers: DATA.customers[i],
            visitors_k: DATA.visitors[i],
        })).slice(12 - range);
        exportCSV(rows, 'ektazept-analytics.csv');
        Toast.success(`Analytics exported (${range} months)`);
    };

    return (
        <>
            <PageHeader title="Analytics" description="Business performance across revenue, customers, and acquisition">
                <Segmented
                    id="anRange"
                    options={[{ value: 3, label: '3 mo' }, { value: 6, label: '6 mo' }, { value: 12, label: '12 mo' }]}
                    value={range}
                    onChange={setRange}
                />
                <Btn variant="secondary" onClick={exportCsv}>Export CSV</Btn>
            </PageHeader>

            <KpiGrid>
                <KpiCard
                    label={`Revenue, last ${range} mo`}
                    value={`$${Math.round(revSum * 1000).toLocaleString('en-US')}`}
                    change={`${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta).toFixed(1)}% vs previous ${range} mo`}
                    dir={delta >= 0 ? 'positive' : 'negative'}
                />
                <KpiCard
                    label="Customer growth"
                    value={`+${(cust[cust.length - 1] - cust[0]).toLocaleString('en-US')}`}
                    change={`+${custDelta.toFixed(1)}% over period`}
                    dir="positive"
                />
                <KpiCard
                    label={`Visitors, last ${range} mo`}
                    value={(visSum * 1000).toLocaleString('en-US')}
                    change={`+11.2% vs previous ${range} mo`}
                />
                <KpiCard label="Trial → paid" value="24.8%" change={`-2.1 pt vs previous ${range} mo`} dir="negative" />
            </KpiGrid>

            <div className="dashboard-grid" style={{ marginTop: 4 }}>
                <Card className="span-2" title="Revenue trend" subtitle={`Monthly revenue, 2026 (solid) vs 2025 (dashed), last ${range} months`}>
                    <LineChart current={rev} previous={revPrev} labels={months} height={280} padL={52} padR={16} padT={16} padB={36} />
                </Card>

                <Card title="Sales by category">
                    <PieChart data={CATS} />
                </Card>

                <Card title="Customer acquisition">
                    <BarChart
                        values={visitors}
                        labels={months}
                        titleOf={(i, v) => `${months[i]}: ${v * 1000} visitors`}
                    />
                </Card>

                <Card title="Conversion funnel">
                    <div className="product-list">
                        {[
                            ['Visitors', 48210, 100],
                            ['Sign-ups', 11948, 25],
                            ['Trials started', 6014, 12.5],
                            ['Paid conversions', 1492, 3.1],
                        ].map(([label, value, pct]) => (
                            <div className="product-item" key={label} style={{ marginBottom: 10 }}>
                                <div className="product-row">
                                    <span className="product-name">{label}</span>
                                    <span className="product-amount">{value.toLocaleString('en-US')}</span>
                                </div>
                                <div className="product-bar"><div className="product-bar-fill" style={{ width: `${pct}%` }} /></div>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>
        </>
    );
}
