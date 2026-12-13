'use client';

// Payments view — React port of js/modules/payments.js: history table, method
// breakdown, refunds, record payment, mark completed.

import { useCollection, useModal } from '@/components/modules/hooks';
import ScrollCue from '@/components/ui/ScrollCue';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { exportCSV } from '@/lib/csv';
import { isoDate } from '@/lib/format';
import { Field, collector } from '@/components/ui/Field';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import {
    PageHeader, Btn, IconBtn, KpiGrid, KpiCard, Card, TableContainer, DataTable,
    StatusBadge, DetailGrid, DetailItem,
} from '@/components/ui/primitives';

const STATUS_TONE = { Completed: 'success', Processing: 'info', Failed: 'error', Refunded: 'warning' };

export default function PaymentsView() {
    const modal = useModal();
    const payments = useCollection('payments');
    const invoices = useCollection('invoices');

    const completed = payments.filter((p) => p.status === 'Completed');
    const fees = payments.reduce((s, p) => s + p.fee, 0);
    const byMethod = ['Credit card', 'Bank transfer', 'Cash'].map((method) => ({
        method,
        total: payments.filter((p) => p.method === method).reduce((s, p) => s + p.amount, 0),
        count: payments.filter((p) => p.method === method).length,
    }));
    const maxMethod = Math.max(...byMethod.map((x) => x.total), 1);

    const viewPayment = (id) => {
        const p = payments.find((x) => x.id === id);
        if (!p) return;
        modal.detail({
            title: `Payment ${p.id}`,
            content: (
                <DetailGrid>
                    <DetailItem label="Invoice"><span className="mono">{p.invoice}</span></DetailItem>
                    <DetailItem label="Customer">{p.customer}</DetailItem>
                    <DetailItem label="Method">{p.method}</DetailItem>
                    <DetailItem label="Date"><span className="mono">{p.date}</span></DetailItem>
                    <DetailItem label="Amount"><span className="mono">${Number(p.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span></DetailItem>
                    <DetailItem label="Fee"><span className="mono">${Number(p.fee).toFixed(2)}</span></DetailItem>
                    <DetailItem label="Net"><span className="mono">${(p.amount - p.fee).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span></DetailItem>
                    <DetailItem label="Status"><StatusBadge status={p.status} tone={STATUS_TONE[p.status]} /></DetailItem>
                </DetailGrid>
            ),
            actions: p.status === 'Completed'
                ? [{ label: 'Refund', danger: true, onClick: () => refundPayment(p) }]
                : [],
        });
    };

    const refundPayment = (p) => modal.confirm({
        title: 'Refund payment',
        message: `Refund $${Number(p.amount).toLocaleString('en-US')} to ${p.customer} (${p.id})?`,
        confirmLabel: 'Refund',
        danger: true,
        onConfirm: () => {
            Store.update('payments', p.id, { status: 'Refunded' });
            if (p.invoice) Store.update('invoices', p.invoice, { status: 'Pending' });
            Toast.success(`Payment ${p.id} refunded`);
        },
    });

    const openCreate = () => {
        const unpaid = invoices.filter((i) => i.status !== 'Paid');
        if (!unpaid.length) { Toast.info('No unpaid invoices — create one first'); return; }
        const form = collector({ invoice: '', method: 'Bank transfer', date: isoDate() });
        modal.form({
            title: 'Record payment',
            submitLabel: 'Record',
            children: (
                <>
                    <Field
                        name="invoice" label="Invoice" type="select" required
                        options={unpaid.map((i) => ({ value: i.id, label: `${i.id} — ${i.customer} ($${i.amount.toLocaleString('en-US')})` }))}
                        {...form.bind('invoice')}
                    />
                    <Field name="method" label="Method" type="select" required options={['Bank transfer', 'Credit card', 'Cash']} {...form.bind('method')} />
                    <Field name="date" label="Date" type="date" required {...form.bind('date')} />
                </>
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.invoice) { Toast.error('Select an invoice'); return false; }
                const inv = invoices.find((i) => i.id === v.invoice);
                if (!inv) return false;
                const fee = v.method === 'Credit card' ? inv.amount * 0.03 : 0;
                Store.create('payments', {
                    id: Store.nextId('payments', 'PAY'),
                    invoice: inv.id, customer: inv.customer, method: v.method,
                    amount: inv.amount, fee, date: v.date, status: 'Completed',
                });
                Store.update('invoices', inv.id, { status: 'Paid' });
                Toast.success(`Payment recorded — ${inv.id} marked Paid`);
            },
        });
    };

    return (
        <>
            <PageHeader title="Payments" description="Processed payments, fees, and refunds">
                <Btn variant="primary" icon="plus" onClick={openCreate}>Record payment</Btn>
            </PageHeader>

            <KpiGrid>
                <KpiCard label="Collected" value={`$${completed.reduce((s, p) => s + p.amount, 0).toLocaleString('en-US')}`} change={`${completed.length} completed payments`} />
                <KpiCard label="Processing" value={`$${payments.filter((p) => p.status === 'Processing').reduce((s, p) => s + p.amount, 0).toLocaleString('en-US')}`} change={`${payments.filter((p) => p.status === 'Processing').length} in flight`} />
                <KpiCard label="Transaction fees" value={`$${fees.toFixed(2)}`} change="3% on card payments" />
                <KpiCard label="Refunded" value={`$${payments.filter((p) => p.status === 'Refunded').reduce((s, p) => s + p.amount, 0).toLocaleString('en-US')}`} change={`${payments.filter((p) => p.status === 'Refunded').length} refunds`} />
            </KpiGrid>

            <div className="dashboard-grid" style={{ '--dashboard-cols': '1.7fr 1fr'  }}>
                <Card
                    title="Payment history"
                    subtitle="click a row for details"
                    actions={<Btn size="sm" onClick={() => { exportCSV(payments, 'ektazept-payments.csv'); Toast.success('Payments exported'); }}>Export</Btn>}
                    flush
                >
                    <ScrollCue className="table-scroll">
                        <DataTable head={[
                            { label: 'Payment' }, { label: 'Invoice' }, { label: 'Customer' }, { label: 'Method' },
                            { label: 'Amount' }, { label: 'Fee' }, { label: 'Status' }, { label: '' },
                        ]}>
                            {payments.map((p) => (
                                <tr key={p.id} data-payment-id={p.id} style={{ cursor: 'pointer' }} onClick={() => viewPayment(p.id)}>
                                    <td className="mono table-primary">{p.id}</td>
                                    <td className="mono">{p.invoice}</td>
                                    <td>{p.customer}</td>
                                    <td className="table-secondary">{p.method}</td>
                                    <td className="table-value">${Number(p.amount).toLocaleString('en-US')}</td>
                                    <td className="mono">{p.fee ? `$${Number(p.fee).toFixed(2)}` : '—'}</td>
                                    <td><StatusBadge status={p.status} tone={STATUS_TONE[p.status]} /></td>
                                    <td onClick={(e) => e.stopPropagation()}>
                                        <div className="table-actions">
                                            <DropdownMenu
                                                items={[
                                                    { label: 'View payment', icon: 'eye', onClick: () => viewPayment(p.id) },
                                                    ...(p.status === 'Completed' ? [{ label: 'Refund', icon: 'undo', danger: true, onClick: () => refundPayment(p) }] : []),
                                                    ...(p.status === 'Processing' ? [{
                                                        label: 'Mark completed', icon: 'check',
                                                        onClick: () => { Store.update('payments', p.id, { status: 'Completed' }); Toast.success(`${p.id} completed`); },
                                                    }] : []),
                                                ]}
                                            >
                                                <IconBtn title="More options" icon="dots" />
                                            </DropdownMenu>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </DataTable>
                    </ScrollCue>
                </Card>

                <Card title="By method">
                    <div className="product-list">
                        {byMethod.map((m) => (
                            <div className="product-item" key={m.method}>
                                <div className="product-row">
                                    <span className="product-name">{m.method}</span>
                                    <span className="product-amount">${m.total.toLocaleString('en-US')}</span>
                                </div>
                                <div className="product-bar"><div className="product-bar-fill" style={{ width: `${(m.total / maxMethod) * 100}%` }} /></div>
                                <div className="product-row"><span className="product-count">{m.count} payments</span></div>
                            </div>
                        ))}
                    </div>
                    <h3 className="card-title" style={{ fontSize: 13, margin: '20px 0 8px' }}>Gateway settings</h3>
                    <div className="detail-list">
                        <div className="detail-row"><span className="dr-label">Card processor</span><span className="dr-value">Stripe (simulated)</span></div>
                        <div className="detail-row"><span className="dr-label">Bank feed</span><span className="dr-value">Connected</span></div>
                        <div className="detail-row"><span className="dr-label">Auto-reconcile</span><span className="dr-value">On</span></div>
                    </div>
                </Card>
            </div>
        </>
    );
}
