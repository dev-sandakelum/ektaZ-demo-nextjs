'use client';

// Leave view — React port of js/modules/leave.js: requests with approve/
// reject workflow, balances, request form with overlap warnings.

import { useMemo, useState } from 'react';
import { useCollection, useModal } from '@/components/modules/hooks';
import ScrollCue from '@/components/ui/ScrollCue';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { isoDate } from '@/lib/format';
import { Field, collector } from '@/components/ui/Field';
import {
    PageHeader, Btn, KpiGrid, KpiCard, Card, TableContainer, DataTable,
    StatusBadge, DetailGrid, DetailItem, IconBtn,
} from '@/components/ui/primitives';

const TYPES = ['Annual', 'Sick', 'Personal', 'Parental', 'Unpaid'];
const STATUS_TONE = { Pending: 'warning', Approved: 'success', Rejected: 'error' };
const ENTITLEMENT = { Annual: 25, Sick: 10, Personal: 5, Parental: 90, Unpaid: 30 };

export default function LeaveView() {
    const modal = useModal();
    const requests = useCollection('leaveRequests');
    const employees = useCollection('employees');
    const [tab, setTab] = useState('all');

    const pending = requests.filter((r) => r.status === 'Pending');
    const visible = useMemo(() => (tab === 'all' ? requests : requests.filter((r) => r.status === tab)), [requests, tab]);

    const openRequestForm = () => {
        const form = collector({ employee: '', type: 'Annual', from: '', to: '', reason: '' });
        modal.form({
            title: 'Request leave',
            submitLabel: 'Submit request',
            children: (
                <>
                    <Field name="employee" label="Employee" type="select" required options={employees.map((e) => e.name)} {...form.bind('employee')} />
                    <Field name="type" label="Leave type" type="select" required options={TYPES} {...form.bind('type')} />
                    <div className="form-row">
                        <Field name="from" label="From" type="date" required {...form.bind('from')} half />
                        <Field name="to" label="To" type="date" required {...form.bind('to')} half />
                    </div>
                    <Field name="reason" label="Reason" placeholder="Optional context for the approver" {...form.bind('reason')} />
                </>
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.employee || !v.from || !v.to) { Toast.error('Fill in the required fields'); return false; }
                if (v.to < v.from) { Toast.error('End date must be after the start date'); return false; }
                const days = Math.max(1, Math.round((new Date(v.to) - new Date(v.from)) / 86400000) + 1);
                const overlap = requests.find((r) => r.employee === v.employee && r.status === 'Approved' && v.from <= r.to && v.to >= r.from);
                if (overlap) Toast.warning(`Overlaps approved ${overlap.type.toLowerCase()} leave (${overlap.from} → ${overlap.to})`);
                Store.create('leaveRequests', { id: Store.nextId('leaveRequests', 'LR'), ...v, days, status: 'Pending' });
                Toast.success(`Leave request submitted (${days} days)`);
            },
        });
    };

    const decide = (id, approve) => {
        const req = requests.find((r) => r.id === id);
        if (!req) return;
        modal.confirm({
            title: approve ? 'Approve leave' : 'Reject leave',
            message: `${approve ? 'Approve' : 'Reject'} ${req.employee}'s ${req.type.toLowerCase()} leave (${req.from} → ${req.to}, ${req.days} days)?`,
            confirmLabel: approve ? 'Approve' : 'Reject',
            danger: !approve,
            onConfirm: () => {
                Store.update('leaveRequests', id, { status: approve ? 'Approved' : 'Rejected' });
                if (approve) {
                    const today = isoDate();
                    if (req.from <= today && req.to >= today) {
                        const emp = employees.find((e) => e.name === req.employee);
                        if (emp) Store.update('employees', emp.id, { status: 'On leave' });
                    }
                }
                Toast.success(`Request ${approve ? 'approved' : 'rejected'}`);
            },
        });
    };

    const viewRequest = (r) => modal.detail({
        title: `${r.type} leave — ${r.employee}`,
        content: (
            <DetailGrid>
                <DetailItem label="Dates"><span className="mono">{r.from} → {r.to}</span></DetailItem>
                <DetailItem label="Days">{r.days}</DetailItem>
                <DetailItem label="Status">{r.status}</DetailItem>
                <DetailItem label="Reason">{r.reason || '—'}</DetailItem>
            </DetailGrid>
        ),
    });

    return (
        <>
            <PageHeader title="Leave" description="Requests, approvals, and balances">
                <Btn variant="primary" icon="plus" onClick={openRequestForm}>Request leave</Btn>
            </PageHeader>

            <KpiGrid>
                <KpiCard label="Pending approvals" value={pending.length} change="awaiting decision" />
                <KpiCard label="Approved (2026)" value={requests.filter((r) => r.status === 'Approved').length} change={`${requests.filter((r) => r.status === 'Approved').reduce((s, r) => s + r.days, 0)} days total`} />
                <KpiCard label="On leave today" value={employees.filter((e) => e.status === 'On leave').length} change="see attendance" />
                <KpiCard label="Team availability" value={`${employees.length ? Math.round(((employees.length - employees.filter((e) => e.status === 'On leave').length) / employees.length) * 100) : 0}%`} change="working today" />
            </KpiGrid>

            <div className="dashboard-grid" style={{ '--dashboard-cols': '1.7fr 1fr'  }}>
                <Card
                    title="Leave requests"
                    subtitle="approve or reject pending requests"
                    actions={
                        <div className="filter-tabs">
                            {[['all', 'All'], ['Pending', 'Pending'], ['Approved', 'Approved']].map(([key, label]) => (
                                <button key={key} type="button" className={`filter-tab${tab === key ? ' active' : ''}`} onClick={() => setTab(key)}>
                                    {label}
                                </button>
                            ))}
                        </div>
                    }
                    flush
                >
                    <ScrollCue className="table-scroll">
                        <DataTable head={[
                            { label: 'Employee' }, { label: 'Type' }, { label: 'Dates' }, { label: 'Days' }, { label: 'Status' }, { label: '' },
                        ]}>
                            {visible.map((r) => (
                                <tr key={r.id} data-status={r.status}>
                                    <td className="table-primary">{r.employee}</td>
                                    <td>{r.type}</td>
                                    <td className="table-secondary mono">{r.from} → {r.to}</td>
                                    <td className="mono">{r.days}</td>
                                    <td><StatusBadge status={r.status} tone={STATUS_TONE[r.status]} /></td>
                                    <td>
                                        <div className="table-actions">
                                            {r.status === 'Pending' ? (
                                                <>
                                                    <Btn size="sm" variant="primary" onClick={() => decide(r.id, true)}>Approve</Btn>
                                                    <Btn size="sm" onClick={() => decide(r.id, false)}>Reject</Btn>
                                                </>
                                            ) : (
                                                <IconBtn title="View request" icon="eye" onClick={() => viewRequest(r)} />
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </DataTable>
                    </ScrollCue>
                </Card>

                <Card title="Leave balances" subtitle="remaining days">
                    <div className="product-list">
                        {TYPES.filter((t) => t !== 'Parental' && t !== 'Unpaid').map((type) => {
                            const used = requests.filter((r) => r.type === type && r.status === 'Approved').reduce((s, r) => s + r.days, 0);
                            const total = ENTITLEMENT[type] * Math.max(1, employees.length);
                            const pct = Math.round((used / total) * 100);
                            return (
                                <div className="product-item" key={type}>
                                    <div className="product-row">
                                        <span className="product-name">{type}</span>
                                        <span className="product-amount">{used} / {total} d</span>
                                    </div>
                                    <div className="product-bar"><div className="product-bar-fill" style={{ width: `${pct}%` }} /></div>
                                </div>
                            );
                        })}
                    </div>
                </Card>
            </div>
        </>
    );
}
