'use client';

// Organization view — React port of js/modules/organization.js: company
// profile, departments, locations.

import { useCollection, useModal } from '@/components/modules/hooks';
import ScrollCue from '@/components/ui/ScrollCue';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { Field, collector } from '@/components/ui/Field';
import {
    PageHeader, Btn, IconBtn, Card, TableContainer, DataTable, DetailList, DetailRow, StatusBadge,
} from '@/components/ui/primitives';

export default function OrganizationView() {
    const modal = useModal();
    const departments = useCollection('departments');
    const locations = useCollection('locations');
    const employees = useCollection('employees');
    const profile = useCollection('companyProfile');

    const editProfile = () => {
        const form = collector({
            name: profile.name, tagline: profile.tagline, domain: profile.domain,
            billingEmail: profile.billingEmail, currency: profile.currency, fiscalYear: profile.fiscalYear,
        });
        modal.form({
            title: 'Edit company profile',
            submitLabel: 'Save profile',
            children: (
                <>
                    <Field name="name" label="Legal name" required {...form.bind('name')} />
                    <Field name="tagline" label="Tagline" placeholder="est. 2021 · Portland, OR" {...form.bind('tagline')} />
                    <Field name="domain" label="Domain" required {...form.bind('domain')} />
                    <Field name="billingEmail" label="Billing email" type="email" required {...form.bind('billingEmail')} />
                    <Field name="currency" label="Currency" type="select" required options={['USD ($)', 'EUR (€)', 'GBP (£)', 'INR (₹)', 'AUD (A$)', 'CAD (C$)']} {...form.bind('currency')} />
                    <Field name="fiscalYear" label="Fiscal year" required placeholder="Jan 1 – Dec 31" {...form.bind('fiscalYear')} />
                </>
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.name || !v.domain || !v.billingEmail || !v.fiscalYear) { Toast.error('Fill in the required fields'); return false; }
                Store.save('companyProfile', { ...profile, ...v });
                Toast.success('Company profile updated');
            },
        });
    };

    const addDepartment = () => {
        const form = collector({ name: '', head: '', people: 1, budget: 50000 });
        modal.form({
            title: 'Add department',
            submitLabel: 'Add department',
            children: (
                <>
                    <Field name="name" label="Department name" required {...form.bind('name')} />
                    <Field name="head" label="Department head" type="select" required options={employees.map((e) => e.name)} {...form.bind('head')} />
                    <Field name="people" label="People" type="number" min={1} required {...form.bind('people')} />
                    <Field name="budget" label="Annual budget (USD)" type="number" min={0} required {...form.bind('budget')} />
                </>
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.name || !v.head) { Toast.error('Fill in the required fields'); return false; }
                Store.create('departments', { ...v, people: Number(v.people), budget: Number(v.budget), id: Store.nextId('departments', 'DEP') });
                Toast.success(`Department ${v.name} added`);
            },
        });
    };

    const editDepartment = (dept) => {
        const form = collector({ name: dept.name, head: dept.head, people: dept.people, budget: dept.budget });
        modal.form({
            title: `Edit ${dept.name}`,
            submitLabel: 'Save changes',
            children: (
                <>
                    <Field name="name" label="Department name" required {...form.bind('name')} />
                    <Field name="head" label="Department head" type="select" required value={dept.head} options={employees.map((e) => e.name)} {...form.bind('head')} />
                    <Field name="people" label="People" type="number" min={1} required {...form.bind('people')} />
                    <Field name="budget" label="Annual budget (USD)" type="number" min={0} required {...form.bind('budget')} />
                </>
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.name || !v.head) { Toast.error('Fill in the required fields'); return false; }
                Store.update('departments', dept.id, { ...v, people: Number(v.people), budget: Number(v.budget) });
                Toast.success('Department updated');
            },
        });
    };

    const deleteDepartment = (dept) => modal.confirm({
        title: 'Delete department',
        message: `Delete ${dept?.name}? Employees keep their records.`,
        confirmLabel: 'Delete',
        danger: true,
        onConfirm: () => { Store.delete('departments', dept.id); Toast.success('Department deleted'); },
    });

    const addLocation = () => {
        const form = collector({ name: '', address: '', people: 1 });
        modal.form({
            title: 'Add location',
            submitLabel: 'Add location',
            children: (
                <>
                    <Field name="name" label="Location name" required placeholder="Berlin office" {...form.bind('name')} />
                    <Field name="address" label="Address" required {...form.bind('address')} />
                    <Field name="people" label="People" type="number" min={1} required {...form.bind('people')} />
                </>
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.name || !v.address) { Toast.error('Fill in the required fields'); return false; }
                Store.create('locations', { ...v, people: Number(v.people), isPrimary: false, id: Store.nextId('locations', 'LOC') });
                Toast.success(`Location ${v.name} added`);
            },
        });
    };

    const removeLocation = (id) => modal.confirm({
        title: 'Remove location',
        message: 'Remove this location?',
        confirmLabel: 'Remove',
        danger: true,
        onConfirm: () => { Store.delete('locations', id); Toast.success('Location removed'); },
    });

    return (
        <>
            <PageHeader title="Organization" description="Company profile, departments, and locations">
                <Btn variant="secondary" onClick={addLocation}>Add location</Btn>
                <Btn variant="primary" icon="plus" onClick={addDepartment}>Add department</Btn>
            </PageHeader>

            <div className="dashboard-grid" style={{ '--dashboard-cols': '1fr 1.6fr'  }}>
                <Card
                    title="Company profile"
                    subtitle="shown on invoices and emails"
                    actions={<Btn size="sm" onClick={editProfile}>Edit</Btn>}
                >
                    <div className="table-cell-with-avatar" style={{ marginBottom: 16 }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/images/favicon.png" alt="Ektazept logo" style={{ width: 48, height: 48, borderRadius: 'var(--radius-m)' }} />
                        <div>
                            <div style={{ fontWeight: 600, fontSize: 15 }}>{profile.name}</div>
                            <div style={{ color: 'var(--ink-3)', fontSize: 13 }}>{profile.tagline}</div>
                        </div>
                    </div>
                    <DetailList>
                        <DetailRow label="Legal name">{profile.name}</DetailRow>
                        <DetailRow label="Domain"><span className="mono">{profile.domain}</span></DetailRow>
                        <DetailRow label="Billing email"><span className="mono">{profile.billingEmail}</span></DetailRow>
                        <DetailRow label="Currency">{profile.currency}</DetailRow>
                        <DetailRow label="Fiscal year">{profile.fiscalYear}</DetailRow>
                        <DetailRow label="Locations">{locations.length}</DetailRow>
                        <DetailRow label="Headcount">{employees.length} in demo</DetailRow>
                    </DetailList>
                </Card>

                <Card title="Departments" subtitle="heads, headcount, and budgets" flush>
                    <ScrollCue className="table-scroll">
                        <DataTable head={[
                            { label: 'Department' }, { label: 'Head' }, { label: 'People' },
                            { label: 'Annual budget' }, { label: 'Budget / person' }, { label: '' },
                        ]}>
                            {departments.map((d) => (
                                <tr key={d.id} data-dept-id={d.id}>
                                    <td className="table-primary">{d.name}</td>
                                    <td className="table-secondary">{d.head}</td>
                                    <td className="mono">{d.people}</td>
                                    <td className="table-value">${Number(d.budget).toLocaleString('en-US')}</td>
                                    <td className="mono">${Math.round(d.budget / d.people).toLocaleString('en-US')}</td>
                                    <td>
                                        <div className="table-actions">
                                            <IconBtn title="Edit department" icon="edit" onClick={() => editDepartment(d)} />
                                            <IconBtn title="Delete department" icon="trash" onClick={() => deleteDepartment(d)} />
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </DataTable>
                    </ScrollCue>
                </Card>

                <Card className="span-2" title="Locations">
                    <div className="projects-grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))' }}>
                        {locations.map((loc) => (
                            <div className="project-card" key={loc.id}>
                                <div className="project-header">
                                    <div>
                                        <h3 className="project-name">{loc.name}</h3>
                                        <p className="project-client">{loc.address}</p>
                                    </div>
                                    {loc.isPrimary ? <StatusBadge status="Primary" tone="success" /> : null}
                                </div>
                                <div className="project-details-grid">
                                    <div className="project-detail">
                                        <div className="detail-label">People</div>
                                        <div className="detail-value mono">{loc.people}</div>
                                    </div>
                                    <div className="project-detail">
                                        <div className="detail-label">Timezone</div>
                                        <div className="detail-value mono">{loc.name.includes('Austin') ? 'CST' : 'PST'}</div>
                                    </div>
                                </div>
                                <div className="project-actions">
                                    {!loc.isPrimary ? <Btn size="sm" onClick={() => removeLocation(loc.id)}>Remove</Btn> : null}
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>
        </>
    );
}
