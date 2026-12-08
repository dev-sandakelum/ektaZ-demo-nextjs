'use client';

// Employees view — React port of js/modules/employees.js: profile cards,
// CRUD, profile modal with leave history, message modal, dept filter.

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCollection, useModal } from '@/components/modules/hooks';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { fmtDateFull, initials, tenure } from '@/lib/format';
import { Field, collector } from '@/components/ui/Field';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import {
    PageHeader, Btn, IconBtn, KpiGrid, KpiCard, FiltersBar, SearchBox, SelectInput,
    EmptyState, StatusBadge, DetailGrid, DetailItem,
} from '@/components/ui/primitives';
import Ic from '@/components/ui/Ic';

const DEPARTMENTS = ['Engineering', 'Product', 'Sales', 'Marketing', 'Human Resources', 'Finance'];

export default function EmployeesView() {
    const router = useRouter();
    const modal = useModal();
    const employees = useCollection('employees');
    const leaveRequests = useCollection('leaveRequests');
    const [tab, setTab] = useState('all');
    const [query, setQuery] = useState('');
    const [dept, setDept] = useState('all');

    const present = employees.filter((e) => e.status === 'Active').length;
    const onLeave = employees.filter((e) => e.status === 'On leave').length;

    const visible = useMemo(() => {
        let list = employees;
        if (tab === 'active') list = list.filter((e) => e.status === 'Active');
        else if (tab === 'on leave') list = list.filter((e) => e.status === 'On leave');
        if (dept !== 'all') list = list.filter((e) => e.department === dept);
        if (query) {
            const q = query.toLowerCase();
            list = list.filter((e) => `${e.name} ${e.role} ${e.email} ${e.department}`.toLowerCase().includes(q));
        }
        return list;
    }, [employees, tab, dept, query]);

    const openEmployeeForm = (employee = null) => {
        const nextId = employee?.id || Store.nextId('employees', 'EMP');
        const form = collector({
            name: employee?.name || '',
            role: employee?.role || '',
            department: employee?.department || '',
            joinDate: employee?.joinDate || '',
            email: employee?.email || '',
            phone: employee?.phone || '',
            status: employee?.status || 'Active',
            salary: employee?.salary ?? '',
        });
        modal.form({
            title: employee ? `Edit ${employee.name}` : 'Add employee',
            submitLabel: employee ? 'Save changes' : 'Add employee',
            children: (
                <>
                    <Field name="name" label="Full name" required {...form.bind('name')} />
                    <Field name="role" label="Role" required placeholder="Senior Developer" {...form.bind('role')} />
                    <div className="form-row">
                        <Field name="department" label="Department" type="select" required options={DEPARTMENTS} {...form.bind('department')} half />
                        <Field name="joinDate" label="Join date" type="date" required {...form.bind('joinDate')} half />
                    </div>
                    <Field name="email" label="Email" type="email" required {...form.bind('email')} />
                    <Field name="phone" label="Phone" type="tel" required {...form.bind('phone')} />
                    <div className="form-row">
                        <Field name="status" label="Status" type="select" options={['Active', 'On leave', 'Inactive']} {...form.bind('status')} half />
                        <Field name="salary" label="Annual salary (USD)" type="number" min={0} {...form.bind('salary')} half />
                    </div>
                </>
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.name || !v.role || !v.department || !v.joinDate || !v.email || !v.phone) { Toast.error('Fill in the required fields'); return false; }
                const data = { ...v, salary: Number(v.salary || 0) };
                if (employee) {
                    Store.update('employees', employee.id, data);
                    Toast.success(`Employee ${data.name} updated`);
                } else {
                    Store.create('employees', { ...data, id: nextId });
                    Toast.success(`Employee ${data.name} added (${nextId})`);
                }
            },
        });
    };

    const viewProfile = (id) => {
        const emp = employees.find((e) => e.id === id);
        if (!emp) return;
        const leave = leaveRequests.filter((l) => l.employee === emp.name);
        modal.detail({
            title: emp.name,
            content: (
                <>
                    <div className="table-cell-with-avatar" style={{ marginBottom: 16 }}>
                        <div className="employee-avatar-large" style={{ width: 52, height: 52, fontSize: 17 }}>{initials(emp.name)}</div>
                        <div>
                            <div style={{ fontWeight: 600, fontSize: 15 }}>{emp.role}</div>
                            <div style={{ color: 'var(--ink-3)', fontSize: 13 }}>
                                {emp.department} · <StatusBadge status={emp.status} tone={emp.status === 'Active' ? 'success' : 'warning'} />
                            </div>
                        </div>
                    </div>
                    <DetailGrid>
                        <DetailItem label="Email"><span className="mono">{emp.email}</span></DetailItem>
                        <DetailItem label="Phone"><span className="mono">{emp.phone}</span></DetailItem>
                        <DetailItem label="Employee ID"><span className="mono">{emp.id}</span></DetailItem>
                        <DetailItem label="Joined"><span className="mono">{fmtDateFull(emp.joinDate)} · {tenure(emp.joinDate)}</span></DetailItem>
                    </DetailGrid>
                    <h3>Leave history</h3>
                    {leave.length ? (
                        <div className="detail-list">
                            {leave.map((l) => (
                                <div className="detail-row" key={l.id}>
                                    <span className="dr-label">{l.type} · {l.from} → {l.to} ({l.days} d)</span>
                                    <span className="dr-value">{l.status}</span>
                                </div>
                            ))}
                        </div>
                    ) : <p>No leave records.</p>}
                </>
            ),
            actions: [
                { label: 'Message', onClick: () => openMessageModal(emp) },
                { label: 'Edit', primary: true, onClick: () => openEmployeeForm(emp) },
                { label: 'Delete', danger: true, onClick: () => deleteEmployee(id) },
            ],
        });
    };

    const openMessageModal = (emp) => {
        const form = collector({ to: `${emp.name} <${emp.email}>`, subject: '', body: '' });
        modal.form({
            title: `Message ${emp.name}`,
            submitLabel: 'Send',
            children: (
                <>
                    <Field name="to" label="To" {...form.bind('to')} />
                    <Field name="subject" label="Subject" required {...form.bind('subject')} />
                    <Field name="body" label="Message" type="textarea" rows={5} required {...form.bind('body')} />
                </>
            ),
            onSubmit: () => {
                if (!form.values.subject || !form.values.body) { Toast.error('Fill in the subject and message'); return false; }
                Toast.success(`Message sent to ${emp.name}`);
            },
        });
    };

    const deleteEmployee = (id) => {
        const emp = employees.find((e) => e.id === id);
        modal.confirm({
            title: 'Remove employee',
            message: `Remove ${emp?.name || 'this employee'} from employees? This cannot be undone.`,
            confirmLabel: 'Remove',
            danger: true,
            onConfirm: () => {
                if (Store.delete('employees', id)) Toast.success(`${emp?.name} removed`);
                else Toast.error('Failed to remove employee');
            },
        });
    };

    return (
        <>
            <PageHeader title="Employees" description="Profiles, onboarding, and HR records">
                <Btn variant="primary" icon="plus" onClick={() => openEmployeeForm()}>Add employee</Btn>
            </PageHeader>

            <KpiGrid>
                <KpiCard label="Total employees" value={employees.length} change="+12 this quarter" />
                <KpiCard label="Active" value={present} change={`${((present / (employees.length || 1)) * 100).toFixed(1)}% of headcount`} />
                <KpiCard label="On leave" value={onLeave} change="see Leave module" />
                <KpiCard label="Open positions" value="12" change="across 5 departments" />
            </KpiGrid>

            <FiltersBar
                active={tab}
                onTab={setTab}
                tabs={[
                    { key: 'all', label: 'All employees' },
                    { key: 'active', label: 'Active' },
                    { key: 'on leave', label: 'On leave' },
                ]}
            >
                <SearchBox placeholder="Search employees" value={query} onChange={setQuery} />
                <SelectInput value={dept} onChange={setDept} ariaLabel="Department filter">
                    <option value="all">All departments</option>
                    {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </SelectInput>
            </FiltersBar>

            {!visible.length ? (
                <EmptyState title="No employees match" text="Try clearing the search or filters, or add a new employee." />
            ) : (
                <div className="employee-grid" id="employeeGrid">
                    {visible.map((emp) => (
                        <div className="employee-card" key={emp.id}>
                            <div className="employee-card-header">
                                <div className="employee-avatar-large">{initials(emp.name)}</div>
                                <StatusBadge status={emp.status} tone={emp.status === 'Active' ? 'success' : 'warning'} />
                            </div>
                            <div className="employee-info">
                                <h3 className="employee-name">{emp.name}</h3>
                                <p className="employee-role">{emp.role}</p>
                                <p className="employee-department">{emp.department} · joined {fmtDateFull(emp.joinDate)}</p>
                            </div>
                            <div className="employee-details">
                                <div className="employee-detail-row"><Ic name="mail" width={15} height={15} /><span className="mono">{emp.email}</span></div>
                                <div className="employee-detail-row"><Ic name="phone" width={15} height={15} /><span className="mono">{emp.phone}</span></div>
                                <div className="employee-detail-row"><Ic name="idBadge" width={15} height={15} /><span className="mono">{emp.id}</span></div>
                            </div>
                            <div className="employee-card-actions">
                                <Btn size="sm" onClick={() => viewProfile(emp.id)}>View profile</Btn>
                                <Btn size="sm" onClick={() => openMessageModal(emp)}>Message</Btn>
                                <DropdownMenu
                                    items={[
                                        { label: 'View profile', icon: 'eye', onClick: () => viewProfile(emp.id) },
                                        { label: 'Edit employee', icon: 'edit', onClick: () => openEmployeeForm(emp) },
                                        { label: 'Send message', icon: 'mail', onClick: () => openMessageModal(emp) },
                                        '-',
                                        { label: 'View attendance', icon: 'clock', onClick: () => router.push('/admin/attendance') },
                                        { label: 'View leave', icon: 'plane', onClick: () => router.push('/admin/leave') },
                                        '-',
                                        { label: 'Delete employee', icon: 'trash', danger: true, onClick: () => deleteEmployee(emp.id) },
                                    ]}
                                >
                                    <IconBtn title="More options" icon="dots" />
                                </DropdownMenu>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </>
    );
}
