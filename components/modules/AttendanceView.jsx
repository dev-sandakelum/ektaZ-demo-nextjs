'use client';

// Attendance view — React port of js/modules/attendance.js: daily roster,
// clock in/out, record editing.

import { useMemo, useState } from 'react';
import { useCollection, useModal } from '@/components/modules/hooks';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { hoursBetween, isoDate } from '@/lib/format';
import { Field, collector } from '@/components/ui/Field';
import {
    PageHeader, Btn, IconBtn, KpiGrid, KpiCard, FiltersBar, SearchBox,
    TableContainer, DataTable, CellWithAvatar, StatusBadge,
} from '@/components/ui/primitives';

const statusBadge = (status) => ({ Present: 'success', Late: 'warning', 'On leave': 'info', 'Early out': 'neutral' }[status] || 'neutral');

export default function AttendanceView() {
    const modal = useModal();
    const records = useCollection('attendance');
    const employees = useCollection('employees');
    const [tab, setTab] = useState('all');
    const [query, setQuery] = useState('');

    const present = records.filter((r) => ['Present', 'Late'].includes(r.status)).length;
    const late = records.filter((r) => r.status === 'Late').length;

    const visible = useMemo(() => {
        let list = records;
        if (tab !== 'all') list = list.filter((r) => r.status.toLowerCase() === tab);
        if (query) {
            const q = query.toLowerCase();
            list = list.filter((r) => `${r.employee} ${r.date} ${r.status}`.toLowerCase().includes(q));
        }
        return list;
    }, [records, tab, query]);

    const clockInOut = () => {
        if (!employees.length) { Toast.error('No employees to clock in'); return; }
        const form = collector({ employee: employees[0].name });
        modal.form({
            title: 'Clock in / out',
            submitLabel: 'Record',
            children: (
                <Field name="employee" label="Employee" type="select" required options={employees.map((e) => e.name)} {...form.bind('employee')} />
            ),
            onSubmit: () => {
                const employee = form.values.employee;
                if (!employee) { Toast.error('Select an employee'); return false; }
                const now = new Date();
                const time = now.toTimeString().slice(0, 5);
                const today = isoDate(now);
                const existing = records.find((a) => a.employee === employee && a.date === today);
                if (existing && existing.clockIn === '—') {
                    Store.update('attendance', existing.id, { clockIn: time, status: now.getHours() >= 9 ? 'Late' : 'Present' });
                    Toast.success(`${employee} clocked in at ${time}`);
                } else if (existing) {
                    Store.update('attendance', existing.id, { clockOut: time });
                    Toast.success(`${employee} clocked out at ${time}`);
                } else {
                    Store.create('attendance', {
                        id: Store.nextId('attendance', 'ATT'),
                        employee, date: today, clockIn: time, clockOut: '—',
                        status: now.getHours() >= 9 ? 'Late' : 'Present',
                    });
                    Toast.success(`${employee} clocked in at ${time}`);
                }
            },
        });
    };

    const editRecord = (record) => {
        const form = collector({
            clockIn: record.clockIn === '—' ? '' : record.clockIn,
            clockOut: record.clockOut === '—' ? '' : record.clockOut,
            status: record.status,
        });
        modal.form({
            title: `Edit — ${record.employee}`,
            submitLabel: 'Save',
            children: (
                <>
                    <Field name="clockIn" label="Clock in" type="time" {...form.bind('clockIn')} />
                    <Field name="clockOut" label="Clock out" type="time" {...form.bind('clockOut')} />
                    <Field name="status" label="Status" type="select" options={['Present', 'Late', 'On leave', 'Early out']} {...form.bind('status')} />
                </>
            ),
            onSubmit: () => {
                Store.update('attendance', record.id, {
                    clockIn: form.values.clockIn || '—',
                    clockOut: form.values.clockOut || '—',
                    status: form.values.status,
                });
                Toast.success('Attendance updated');
            },
        });
    };

    return (
        <>
            <PageHeader title="Attendance" description="Daily roster, clock in/out, and punctuality">
                <Btn variant="primary" icon="clock" onClick={clockInOut}>Clock in / out</Btn>
            </PageHeader>

            <KpiGrid>
                <KpiCard label="Present today" value={present} change={`of ${employees.length} employees`} />
                <KpiCard label="Late arrivals" value={late} change="after 09:00" />
                <KpiCard label="On leave" value={records.filter((r) => r.status === 'On leave').length} change="approved leave" />
                <KpiCard label="Attendance rate" value={`${employees.length ? ((present / employees.length) * 100).toFixed(1) : 0}%`} change="today" />
            </KpiGrid>

            <FiltersBar
                active={tab}
                onTab={setTab}
                tabs={[
                    { key: 'all', label: 'All' },
                    { key: 'present', label: 'Present' },
                    { key: 'late', label: 'Late' },
                    { key: 'on leave', label: 'On leave' },
                ]}
            >
                <SearchBox placeholder="Search" value={query} onChange={setQuery} />
            </FiltersBar>

            <TableContainer>
                <DataTable head={[
                    { label: 'Employee' }, { label: 'Date' }, { label: 'Clock in' }, { label: 'Clock out' },
                    { label: 'Status' }, { label: 'Hours' }, { label: '' },
                ]}>
                    {visible.map((r) => (
                        <tr key={r.id} data-att-id={r.id}>
                            <td><CellWithAvatar avatar={r.employee.charAt(0)} primary>{r.employee}</CellWithAvatar></td>
                            <td className="table-secondary mono">{r.date}</td>
                            <td className="mono">{r.clockIn}</td>
                            <td className="mono">{r.clockOut}</td>
                            <td><StatusBadge status={r.status} tone={statusBadge(r.status)} /></td>
                            <td className="mono">{hoursBetween(r.clockIn, r.clockOut)}</td>
                            <td>
                                <div className="table-actions">
                                    <IconBtn title="Edit record" icon="edit" onClick={() => editRecord(r)} />
                                </div>
                            </td>
                        </tr>
                    ))}
                </DataTable>
            </TableContainer>
        </>
    );
}
