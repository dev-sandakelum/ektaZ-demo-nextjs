'use client';

// Payroll view — React port of js/modules/payroll.js: salary list, payslip
// modal, run payroll, bank file export.

import { useCollection, useModal } from '@/components/modules/hooks';
import ScrollCue from '@/components/ui/ScrollCue';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { exportCSV } from '@/lib/csv';
import { initials, isoDate } from '@/lib/format';
import {
    PageHeader, Btn, KpiGrid, KpiCard, Card, TableContainer, DataTable,
    CellWithAvatar, DetailGrid, DetailItem, DetailList, DetailRow,
} from '@/components/ui/primitives';

const TAX_RATE = 0.3;

export default function PayrollView() {
    const modal = useModal();
    const runs = useCollection('payrollRuns');
    const employees = useCollection('employees');

    const monthlyGross = employees.reduce((s, e) => s + (e.salary || 0), 0) / 12;

    const showPayslip = (empId) => {
        const emp = employees.find((e) => e.id === empId);
        if (!emp) return;
        const gross = (emp.salary || 0) / 12;
        const tax = gross * TAX_RATE;
        const net = gross - tax;
        const period = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        modal.detail({
            title: `Payslip — ${emp.name}`,
            content: (
                <>
                    <DetailGrid>
                        <DetailItem label="Period">{period}</DetailItem>
                        <DetailItem label="Employee"><span className="mono">{emp.id}</span></DetailItem>
                        <DetailItem label="Role">{emp.role}</DetailItem>
                        <DetailItem label="Department">{emp.department}</DetailItem>
                    </DetailGrid>
                    <h3>Breakdown</h3>
                    <DetailList>
                        <DetailRow label="Gross (monthly)"><span className="mono">${gross.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span></DetailRow>
                        <DetailRow label={`Income tax (${(TAX_RATE * 100).toFixed(0)}%)`}><span className="mono">-${tax.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span></DetailRow>
                        <DetailRow label={<strong>Net pay</strong>}><span className="mono">${net.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span></DetailRow>
                    </DetailList>
                    <p className="form-hint" style={{ marginTop: 12 }}>Figures are a flat-rate simulation for the demo.</p>
                </>
            ),
            actions: [{
                label: 'Download payslip (CSV)', primary: true,
                onClick: () => {
                    exportCSV([{
                        employee: emp.name, id: emp.id, period,
                        gross: gross.toFixed(2), tax: tax.toFixed(2), net: net.toFixed(2),
                    }], `payslip-${emp.id}-${period.replace(' ', '-')}.csv`);
                    Toast.success('Payslip downloaded');
                },
            }],
        });
    };

    const runPayroll = () => modal.confirm({
        title: 'Run payroll',
        message: `Create a payroll run for ${employees.length} employees? Gross $${Math.round(employees.reduce((s, e) => s + (e.salary || 0), 0) / 12).toLocaleString('en-US')} / month.`,
        confirmLabel: 'Run payroll',
        onConfirm: () => {
            const gross = employees.reduce((s, e) => s + (e.salary || 0), 0) / 12;
            const tax = gross * TAX_RATE;
            Store.create('payrollRuns', {
                id: `PR-${new Date().toISOString().slice(0, 7)}`,
                period: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
                employees: employees.length,
                gross: Math.round(gross),
                tax: Math.round(tax),
                net: Math.round(gross - tax),
                status: 'Paid',
                date: isoDate(),
            });
            Toast.success('Payroll run completed');
        },
    });

    const bankFile = () => {
        const rows = employees.map((e) => ({
            employee: e.name, id: e.id,
            net_monthly: ((e.salary || 0) / 12 * (1 - TAX_RATE)).toFixed(2),
            currency: 'USD',
        }));
        if (exportCSV(rows, 'ektazept-bank-file.csv')) Toast.success('Bank file exported');
    };

    return (
        <>
            <PageHeader title="Payroll" description="Payroll runs, payslips, and bank file exports">
                <Btn variant="secondary" onClick={bankFile}>Bank file (CSV)</Btn>
                <Btn variant="primary" icon="plus" onClick={runPayroll}>Run payroll</Btn>
            </PageHeader>

            <KpiGrid>
                <KpiCard label="Monthly gross" value={`$${Math.round(monthlyGross).toLocaleString('en-US')}`} change={`${employees.length} employees`} />
                <KpiCard label="Estimated tax" value={`$${Math.round(monthlyGross * TAX_RATE).toLocaleString('en-US')}`} change={`flat ${(TAX_RATE * 100).toFixed(0)}% simulation`} />
                <KpiCard label="Estimated net" value={`$${Math.round(monthlyGross * (1 - TAX_RATE)).toLocaleString('en-US')}`} change="paid to employees" />
                <KpiCard label="Payroll runs" value={runs.length} change={`latest: ${runs[0]?.period || '—'}`} />
            </KpiGrid>

            <div className="dashboard-grid" style={{ '--dashboard-cols': '1.6fr 1fr'  }}>
                <Card title="Salary list" subtitle="annual salaries, click a row for the payslip" flush>
                    <ScrollCue className="table-scroll">
                        <DataTable head={[{ label: 'Employee' }, { label: 'Role' }, { label: 'Annual' }, { label: 'Monthly net' }]}>
                            {employees.map((emp) => (
                                <tr key={emp.id} data-payslip={emp.id} style={{ cursor: 'pointer' }} onClick={() => showPayslip(emp.id)}>
                                    <td>
                                        <CellWithAvatar avatar={initials(emp.name)} primary>{emp.name}</CellWithAvatar>
                                    </td>
                                    <td className="table-secondary">{emp.role}</td>
                                    <td className="table-value">${Number(emp.salary || 0).toLocaleString('en-US')}</td>
                                    <td className="table-value">${Math.round((emp.salary || 0) / 12 * (1 - TAX_RATE)).toLocaleString('en-US')}</td>
                                </tr>
                            ))}
                        </DataTable>
                    </ScrollCue>
                </Card>

                <Card title="Run history">
                    <DetailList>
                        {runs.length ? runs.map((r) => (
                            <DetailRow key={r.id} label={`${r.period} · ${r.employees} employees`}>
                                <span className="mono">${Number(r.net).toLocaleString('en-US')} net</span>
                            </DetailRow>
                        )) : <p>No payroll runs yet.</p>}
                    </DetailList>
                </Card>
            </div>
        </>
    );
}
