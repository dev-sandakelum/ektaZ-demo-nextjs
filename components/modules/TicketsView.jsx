'use client';

// Tickets view — React port of js/modules/tickets.js: support queue with
// status flow, priorities, SLA, reply box in the detail modal.

import { useMemo, useState } from 'react';
import { useCollection, useModal } from '@/components/modules/hooks';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { isoDate } from '@/lib/format';
import { Field, collector } from '@/components/ui/Field';
import {
    PageHeader, Btn, KpiGrid, KpiCard, FiltersBar, SearchBox,
    TableContainer, DataTable, StatusBadge, PriorityTag, DetailGrid, DetailItem,
} from '@/components/ui/primitives';

const STATUSES = ['Open', 'In progress', 'Resolved', 'Closed'];
const STATUS_TONE = { Open: 'warning', 'In progress': 'info', Resolved: 'success', Closed: 'neutral' };
const PRIORITY_CLASS = { Urgent: 'Urgent', High: 'High', Medium: 'Medium', Low: 'Low' };

export default function TicketsView() {
    const modal = useModal();
    const tickets = useCollection('tickets');
    const customers = useCollection('customers');
    const employees = useCollection('employees');
    const [tab, setTab] = useState('all');
    const [query, setQuery] = useState('');

    const open = tickets.filter((t) => ['Open', 'In progress'].includes(t.status));

    const visible = useMemo(() => {
        let list = tickets;
        if (tab !== 'all') list = list.filter((t) => t.status === tab);
        if (query) {
            const q = query.toLowerCase();
            list = list.filter((t) => `${t.id} ${t.subject} ${t.customer} ${t.assignee}`.toLowerCase().includes(q));
        }
        return list;
    }, [tickets, tab, query]);

    const openTicketForm = (ticket = null) => {
        const form = collector({
            subject: ticket?.subject || '',
            customer: ticket?.customer || '',
            priority: ticket?.priority || 'Medium',
            assignee: ticket?.assignee && ticket.assignee !== 'Unassigned' ? ticket.assignee : '',
            status: ticket?.status || 'Open',
        });
        modal.form({
            title: ticket ? `Edit ${ticket.id}` : 'New ticket',
            submitLabel: ticket ? 'Save changes' : 'Create ticket',
            children: (
                <>
                    <Field name="subject" label="Subject" required {...form.bind('subject')} />
                    <Field name="customer" label="Customer" type="select" required options={customers.map((c) => c.name)} {...form.bind('customer')} />
                    <div className="form-row">
                        <Field name="priority" label="Priority" type="select" required options={['Urgent', 'High', 'Medium', 'Low']} {...form.bind('priority')} half />
                        <Field name="assignee" label="Assignee" type="select" options={employees.map((e) => e.name)} {...form.bind('assignee')} half />
                    </div>
                    <Field name="status" label="Status" type="select" required options={STATUSES} {...form.bind('status')} />
                </>
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.subject || !v.customer) { Toast.error('Fill in the required fields'); return false; }
                if (ticket) {
                    Store.update('tickets', ticket.id, v);
                    Toast.success(`Ticket ${ticket.id} updated`);
                } else {
                    Store.create('tickets', {
                        ...v,
                        assignee: v.assignee || 'Unassigned',
                        id: Store.nextId('tickets', 'TKT'),
                        createdAt: isoDate(),
                        sla: v.priority === 'Urgent' ? 'At risk' : 'Within SLA',
                    });
                    Toast.success('Ticket created');
                }
            },
        });
    };

    const viewTicket = (id) => {
        const t = tickets.find((x) => x.id === id);
        if (!t) return;
        const nextStatus = { Open: 'In progress', 'In progress': 'Resolved', Resolved: 'Closed', Closed: null }[t.status];
        modal.detail({
            title: `${t.id} — ${t.subject}`,
            wide: true,
            content: (
                <>
                    <DetailGrid>
                        <DetailItem label="Customer">{t.customer}</DetailItem>
                        <DetailItem label="Status"><StatusBadge status={t.status} tone={STATUS_TONE[t.status]} /></DetailItem>
                        <DetailItem label="Priority"><PriorityTag label={t.priority} tone={PRIORITY_CLASS[t.priority]} /></DetailItem>
                        <DetailItem label="Assignee">{t.assignee}</DetailItem>
                        <DetailItem label="Created"><span className="mono">{t.createdAt}</span></DetailItem>
                        <DetailItem label="SLA">{t.sla}</DetailItem>
                    </DetailGrid>
                    <h3>Reply to customer</h3>
                    <textarea
                        name="reply"
                        rows={4}
                        placeholder="Write a response…"
                        style={{ width: '100%', border: '1px solid var(--line)', borderRadius: 'var(--radius-s)', padding: '10px 12px', fontFamily: 'inherit', fontSize: 14, resize: 'vertical' }}
                    />
                    <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={(e) => {
                                const reply = e.target.closest('.modal-detail')?.querySelector('[name="reply"]');
                                if (!reply?.value.trim()) { Toast.error('Write a reply first'); return; }
                                reply.value = '';
                                Toast.success('Reply sent to customer');
                            }}
                        >Send reply</button>
                    </div>
                </>
            ),
            actions: [
                ...(nextStatus ? [{
                    label: `Mark ${nextStatus.toLowerCase()}`, primary: true,
                    onClick: () => { Store.update('tickets', id, { status: nextStatus }); Toast.success(`${id} → ${nextStatus}`); },
                }] : []),
                { label: 'Edit', onClick: () => openTicketForm(t) },
                {
                    label: 'Delete', danger: true,
                    onClick: () => modal.confirm({
                        title: 'Delete ticket',
                        message: `Delete ticket ${id}?`,
                        confirmLabel: 'Delete',
                        danger: true,
                        onConfirm: () => { Store.delete('tickets', id); Toast.success('Ticket deleted'); },
                    }),
                },
            ],
        });
    };

    return (
        <>
            <PageHeader title="Tickets" description="Customer support with SLA tracking">
                <Btn variant="primary" icon="plus" onClick={() => openTicketForm()}>New ticket</Btn>
            </PageHeader>

            <KpiGrid>
                <KpiCard label="Open tickets" value={open.length} change={`${open.filter((t) => t.status === 'Open').length} unassigned or waiting`} />
                <KpiCard label="Urgent / high" value={tickets.filter((t) => ['Urgent', 'High'].includes(t.priority) && t.status !== 'Closed').length} change="needs attention first" />
                <KpiCard label="Resolved (all time)" value={tickets.filter((t) => t.status === 'Resolved').length} change={`plus ${tickets.filter((t) => t.status === 'Closed').length} closed`} />
                <KpiCard label="SLA at risk" value={tickets.filter((t) => t.sla === 'At risk' && t.status !== 'Closed').length} change="breach within 4h" />
            </KpiGrid>

            <FiltersBar
                active={tab}
                onTab={setTab}
                tabs={[{ key: 'all', label: 'All' }, ...STATUSES.map((s) => ({ key: s, label: s }))]}
            >
                <SearchBox placeholder="Search tickets" value={query} onChange={setQuery} />
            </FiltersBar>

            <TableContainer id="ticketTable">
                <DataTable head={[
                    { label: 'Ticket' }, { label: 'Subject' }, { label: 'Customer' }, { label: 'Priority' },
                    { label: 'Assignee' }, { label: 'Status' }, { label: 'SLA' }, { label: '' },
                ]}>
                    {visible.map((t) => (
                        <tr key={t.id} data-ticket-id={t.id} style={{ cursor: 'pointer' }} onClick={() => viewTicket(t.id)}>
                            <td className="mono table-primary">{t.id}</td>
                            <td>{t.subject}</td>
                            <td className="table-secondary">{t.customer}</td>
                            <td><PriorityTag label={t.priority} tone={PRIORITY_CLASS[t.priority]} /></td>
                            <td className="table-secondary">{t.assignee}</td>
                            <td><StatusBadge status={t.status} tone={STATUS_TONE[t.status]} /></td>
                            <td><span style={{ fontSize: '12.5px', color: t.sla === 'At risk' ? 'var(--negative)' : 'var(--positive)' }}>{t.sla}</span></td>
                            <td onClick={(e) => e.stopPropagation()}>
                                <div className="table-actions">
                                    <Btn size="sm" variant="secondary" onClick={() => viewTicket(t.id)}>View</Btn>
                                </div>
                            </td>
                        </tr>
                    ))}
                </DataTable>
            </TableContainer>
        </>
    );
}
