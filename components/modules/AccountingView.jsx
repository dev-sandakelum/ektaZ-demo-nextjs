'use client';

// Accounting view — React port of js/modules/accounting.js: chart of accounts,
// journal, balanced double-entry posting, trial balance modal, exports.

import { useCollection, useModal } from '@/components/modules/hooks';
import ScrollCue from '@/components/ui/ScrollCue';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { exportCSV } from '@/lib/csv';
import { isoDate } from '@/lib/format';
import { Field, collector } from '@/components/ui/Field';
import {
    PageHeader, Btn, KpiGrid, KpiCard, Card, TableContainer, DataTable, StatusBadge,
    DetailList, DetailRow,
} from '@/components/ui/primitives';

const TYPE_TONE = { Asset: 'info', Liability: 'warning', Equity: 'neutral', Revenue: 'success', Expense: 'error' };

export default function AccountingView() {
    const modal = useModal();
    const accounts = useCollection('accounts');
    const journal = useCollection('journal');

    const assets = accounts.filter((a) => a.type === 'Asset').reduce((s, a) => s + a.balance, 0);
    const liabilities = accounts.filter((a) => a.type === 'Liability').reduce((s, a) => s + a.balance, 0);
    const revenue = -accounts.filter((a) => a.type === 'Revenue').reduce((s, a) => s + a.balance, 0);
    const expenses = accounts.filter((a) => a.type === 'Expense').reduce((s, a) => s + a.balance, 0);
    const debits = journal.reduce((s, j) => s + j.debit, 0);
    const credits = journal.reduce((s, j) => s + j.credit, 0);

    const openJournalForm = () => {
        const names = accounts.map((a) => a.name);
        const form = collector({ description: '', date: isoDate(), debitAccount: '', creditAccount: '', amount: '' });
        modal.form({
            title: 'New journal entry',
            submitLabel: 'Post entry',
            children: (
                <>
                    <Field name="description" label="Description" required {...form.bind('description')} />
                    <Field name="date" label="Date" type="date" required {...form.bind('date')} />
                    <div className="form-row">
                        <Field name="debitAccount" label="Debit account" type="select" required options={names} {...form.bind('debitAccount')} half />
                        <Field name="creditAccount" label="Credit account" type="select" required options={names} {...form.bind('creditAccount')} half />
                    </div>
                    <Field name="amount" label="Amount (USD)" type="number" min={0.01} step={0.01} required {...form.bind('amount')} />
                </>
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.description || !v.debitAccount || !v.creditAccount || !v.amount) { Toast.error('Fill in the required fields'); return false; }
                if (v.debitAccount === v.creditAccount) { Toast.error('Debit and credit accounts must differ'); return false; }
                const amount = Number(v.amount);
                Store.create('journal', { id: Store.nextId('journal', 'JE'), date: v.date, description: v.description, account: v.debitAccount, debit: amount, credit: 0 });
                Store.create('journal', { id: Store.nextId('journal', 'JE'), date: v.date, description: v.description, account: v.creditAccount, debit: 0, credit: amount });
                const dr = accounts.find((a) => a.name === v.debitAccount);
                const cr = accounts.find((a) => a.name === v.creditAccount);
                if (dr) Store.update('accounts', dr.id, { balance: dr.balance + amount });
                if (cr) Store.update('accounts', cr.id, { balance: cr.balance - amount });
                Toast.success(`Journal entry posted — $${amount.toLocaleString('en-US')}`);
            },
        });
    };

    const openAccountForm = () => {
        const form = collector({ name: '', type: '', balance: 0 });
        modal.form({
            title: 'Add account',
            submitLabel: 'Add account',
            children: (
                <>
                    <Field name="name" label="Account name" required {...form.bind('name')} />
                    <Field name="type" label="Type" type="select" required options={['Asset', 'Liability', 'Equity', 'Revenue', 'Expense']} {...form.bind('type')} />
                    <Field name="balance" label="Opening balance (USD)" type="number" required {...form.bind('balance')} />
                </>
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.name || !v.type) { Toast.error('Fill in the required fields'); return false; }
                Store.create('accounts', { ...v, balance: Number(v.balance), id: Store.nextId('accounts', 'ACC') });
                Toast.success(`Account ${v.name} added`);
            },
        });
    };

    const trialBalance = () => {
        const byAccount = {};
        journal.forEach((j) => {
            byAccount[j.account] = byAccount[j.account] || { debit: 0, credit: 0 };
            byAccount[j.account].debit += j.debit;
            byAccount[j.account].credit += j.credit;
        });
        const rows = Object.entries(byAccount).map(([account, v]) => ({ account, debit: v.debit, credit: v.credit }));
        const totalDr = rows.reduce((s, r) => s + r.debit, 0);
        const totalCr = rows.reduce((s, r) => s + r.credit, 0);
        modal.detail({
            title: 'Trial balance',
            wide: true,
            content: (
                <>
                    <TableContainer>
                        <DataTable head={[{ label: 'Account' }, { label: 'Debits', style: { textAlign: 'right' } }, { label: 'Credits', style: { textAlign: 'right' } }]}>
                            {rows.map((r) => (
                                <tr key={r.account}>
                                    <td>{r.account}</td>
                                    <td className="mono" style={{ textAlign: 'right' }}>${r.debit.toLocaleString('en-US')}</td>
                                    <td className="mono" style={{ textAlign: 'right' }}>${r.credit.toLocaleString('en-US')}</td>
                                </tr>
                            ))}
                            <tr>
                                <td><strong>Totals</strong></td>
                                <td className="table-value" style={{ textAlign: 'right' }}>${totalDr.toLocaleString('en-US')}</td>
                                <td className="table-value" style={{ textAlign: 'right' }}>${totalCr.toLocaleString('en-US')}</td>
                            </tr>
                        </DataTable>
                    </TableContainer>
                    <p style={{ marginTop: 12, color: Math.abs(totalDr - totalCr) < 0.01 ? 'var(--positive)' : 'var(--negative)', fontWeight: 600 }}>
                        {Math.abs(totalDr - totalCr) < 0.01 ? '✓ Books balance' : `⚠ Out of balance by $${(totalDr - totalCr).toLocaleString('en-US')}`}
                    </p>
                </>
            ),
            actions: [{
                label: 'Export CSV', primary: true,
                onClick: () => { exportCSV(rows, 'ektazept-trial-balance.csv'); Toast.success('Trial balance exported'); },
            }],
        });
    };

    return (
        <>
            <PageHeader title="Accounting" description="Chart of accounts, journal, and trial balance">
                <Btn variant="secondary" onClick={trialBalance}>Trial balance</Btn>
                <Btn variant="primary" icon="plus" onClick={openJournalForm}>Journal entry</Btn>
            </PageHeader>

            <KpiGrid>
                <KpiCard label="Total assets" value={`$${assets.toLocaleString('en-US')}`} change={`assets − liabilities = $${(assets + liabilities).toLocaleString('en-US')} equity`} />
                <KpiCard label="Revenue (2026)" value={`$${revenue.toLocaleString('en-US')}`} change={`net of expenses: $${(revenue - expenses).toLocaleString('en-US')}`} />
                <KpiCard label="Expenses (2026)" value={`$${expenses.toLocaleString('en-US')}`} change={`${((expenses / (revenue || 1)) * 100).toFixed(0)}% of revenue`} />
                <KpiCard label="Journal balance" value={Math.abs(debits - credits) < 0.01 ? 'Balanced' : 'Off'} change={`$${debits.toLocaleString('en-US')} Dr = $${credits.toLocaleString('en-US')} Cr`} />
            </KpiGrid>

            <div className="dashboard-grid" style={{ '--dashboard-cols': '1fr 1.4fr'  }}>
                <Card
                    title="Chart of accounts"
                    actions={<Btn size="sm" onClick={openAccountForm}>Add account</Btn>}
                    flush
                >
                    <ScrollCue className="table-scroll">
                        <DataTable head={[{ label: 'Account' }, { label: 'Type' }, { label: 'Balance', style: { textAlign: 'right' } }]}>
                            {accounts.map((a) => (
                                <tr key={a.id}>
                                    <td>
                                        <span className="mono table-primary">{a.id}</span>
                                        <div className="table-secondary">{a.name}</div>
                                    </td>
                                    <td><StatusBadge status={a.type} tone={TYPE_TONE[a.type]} /></td>
                                    <td className="table-value" style={{ textAlign: 'right' }}>${Number(a.balance).toLocaleString('en-US')}</td>
                                </tr>
                            ))}
                        </DataTable>
                    </ScrollCue>
                </Card>

                <Card
                    title="Journal entries"
                    subtitle="double-entry bookkeeping"
                    actions={<Btn size="sm" onClick={() => { exportCSV(journal, 'ektazept-journal.csv'); Toast.success('Journal exported'); }}>Export</Btn>}
                    flush
                >
                    <ScrollCue className="table-scroll">
                        <DataTable head={[
                            { label: 'Date' }, { label: 'Description' }, { label: 'Account' },
                            { label: 'Debit', style: { textAlign: 'right' } }, { label: 'Credit', style: { textAlign: 'right' } },
                        ]}>
                            {journal.map((j) => (
                                <tr key={j.id}>
                                    <td className="table-secondary mono">{j.date}</td>
                                    <td>{j.description}</td>
                                    <td className="table-secondary">{j.account}</td>
                                    <td className="mono" style={{ textAlign: 'right' }}>{j.debit ? `$${j.debit.toLocaleString('en-US')}` : ''}</td>
                                    <td className="mono" style={{ textAlign: 'right' }}>{j.credit ? `$${j.credit.toLocaleString('en-US')}` : ''}</td>
                                </tr>
                            ))}
                        </DataTable>
                    </ScrollCue>
                </Card>
            </div>
        </>
    );
}
