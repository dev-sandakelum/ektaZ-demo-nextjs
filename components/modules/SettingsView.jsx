'use client';

import { useState } from 'react';
// Settings view — React port of js/modules/settings.js: five tabs (general,
// notifications, security, API keys, data) as accordions with forms,
// toggles, API key management, backup/reset.

import { useCollection, useModal } from '@/components/modules/hooks';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { downloadJSON } from '@/lib/csv';
import { Field } from '@/components/ui/Field';
import { PageHeader, Btn, Switch, TableContainer, DataTable, DetailList, DetailRow } from '@/components/ui/primitives';
import Ic from '@/components/ui/Ic';

const TABS = [
    { key: 'general', label: 'General' },
    { key: 'notifications', label: 'Notifications' },
    { key: 'security', label: 'Security' },
    { key: 'api', label: 'API keys' },
    { key: 'data', label: 'Data' },
];

/** Collapsible settings section. Module-level so accordion subtrees keep
 *  their state across re-renders of the view (no remount on every toggle). */
function Accordion({ id, title, children, defaultOpen = false, open, setOpen }) {
    return (
        <div className={`accordion-item${open[id] ?? defaultOpen ? ' open' : ''}`}>
            <button type="button" className="accordion-trigger" onClick={() => setOpen((s) => ({ ...s, [id]: !(s[id] ?? defaultOpen) }))}>
                {title}
                <Ic name="chevronDown" width={16} height={16} />
            </button>
            <div className="accordion-panel">{children}</div>
        </div>
    );
}

export default function SettingsView() {
    const modal = useModal();
    const apiKeys = useCollection('apiKeys');
    const [tab, setTab] = useState('general');
    const [open, setOpen] = useState(() => ({ general0: true }));

    const collections = ['orders', 'customers', 'employees', 'invoices', 'projects', 'events', 'tasks', 'leads', 'deals', 'campaigns', 'boardTasks', 'products', 'purchaseOrders', 'subscriptions', 'tickets', 'articles', 'attendance', 'payments'];
    const store = Store.load;

    return (
        <>
            <PageHeader title="Settings" description="Workspace configuration and preferences" />

            <div className="filters-bar" style={{ marginBottom: 16 }}>
                <div className="filter-tabs">
                    {TABS.map((t) => (
                        <button key={t.key} type="button" className={`filter-tab${tab === t.key ? ' active' : ''}`} onClick={() => setTab(t.key)}>
                            {t.label}
                        </button>
                    ))}
                </div>
            </div>

            <div id="settingsPanel">
                {tab === 'general' ? (
                    <div className="accordion">
                        <Accordion open={open} setOpen={setOpen} id="workspace" title="Workspace" defaultOpen>
                            <form onSubmit={(e) => { e.preventDefault(); Toast.success('Workspace settings saved'); }}>
                                <div className="form-row">
                                    <Field name="workspace" label="Workspace name" defaultValue="Ektazept" required half />
                                    <Field name="timezone" label="Timezone" type="select" defaultValue="America/Los_Angeles" options={['America/Los_Angeles', 'America/Chicago', 'America/New_York', 'Europe/London', 'Europe/Berlin']} half />
                                </div>
                                <div className="form-row">
                                    <Field name="currency" label="Currency" type="select" defaultValue="USD" options={['USD', 'EUR', 'GBP']} half />
                                    <Field name="weekStart" label="Week starts on" type="select" defaultValue="Monday" options={['Monday', 'Sunday']} half />
                                </div>
                                <button type="submit" className="btn btn-primary">Save workspace settings</button>
                            </form>
                        </Accordion>
                        <Accordion open={open} setOpen={setOpen} id="invoicing" title="Invoicing defaults">
                            <form onSubmit={(e) => { e.preventDefault(); Toast.success('Invoicing defaults saved'); }}>
                                <div className="form-row">
                                    <Field name="paymentTerms" label="Payment terms (days)" type="number" min={1} defaultValue={30} required half />
                                    <Field name="defaultTax" label="Default tax rate (%)" type="number" min={0} max={100} step={0.5} defaultValue={0} half />
                                </div>
                                <Field name="invoiceNotes" label="Default invoice note" defaultValue="Thank you for your business." />
                                <button type="submit" className="btn btn-primary">Save invoicing defaults</button>
                            </form>
                        </Accordion>
                        <Accordion open={open} setOpen={setOpen} id="emailTpl" title="Email templates">
                            <form onSubmit={(e) => { e.preventDefault(); Toast.success('Email template saved'); }}>
                                <Field name="invoiceSubject" label="Invoice email subject" defaultValue="Invoice {id} from Ektazept" required />
                                <Field name="invoiceBody" label="Invoice email body" type="textarea" rows={4} defaultValue={'Hello,\n\nPlease find attached invoice {id} for {amount}, due {due}.\n\nThank you,\nEktazept'} />
                                <button type="submit" className="btn btn-primary">Save template</button>
                            </form>
                        </Accordion>
                    </div>
                ) : null}

                {tab === 'notifications' ? (
                    <div className="accordion">
                        <Accordion open={open} setOpen={setOpen} id="emailNotif" title="Email notifications" defaultOpen>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                                {[
                                    ['Payment received', 'paymentNotify', true],
                                    ['New order placed', 'orderNotify', true],
                                    ['Invoice overdue', 'overdueNotify', true],
                                    ['Leave request submitted', 'leaveNotify', false],
                                    ['Ticket assigned to me', 'ticketNotify', true],
                                    ['Weekly summary email', 'summaryNotify', false],
                                    ['Low stock alerts', 'stockNotify', true],
                                ].map(([label, key, on]) => (
                                    <div key={key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                                        <span style={{ fontSize: 14 }}>{label}</span>
                                        <Switch
                                            defaultChecked={on}
                                            onChange={(checked) => Toast.info(`${label} ${checked ? 'enabled' : 'disabled'}`)}
                                        />
                                    </div>
                                ))}
                            </div>
                        </Accordion>
                    </div>
                ) : null}

                {tab === 'security' ? (
                    <div className="accordion">
                        <Accordion open={open} setOpen={setOpen} id="password" title="Password" defaultOpen>
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    const fd = new FormData(e.target);
                                    const next = fd.get('next'), confirm = fd.get('confirm');
                                    if (!fd.get('current') || !next || !confirm) { Toast.error('Fill in all password fields'); return; }
                                    if (next !== confirm) { Toast.error('New passwords do not match'); return; }
                                    if (next.length < 8) { Toast.error('Password must be at least 8 characters'); return; }
                                    e.target.reset();
                                    Toast.success('Password updated');
                                }}
                            >
                                <Field name="current" label="Current password" type="password" required />
                                <div className="form-row">
                                    <Field name="next" label="New password" type="password" required half />
                                    <Field name="confirm" label="Confirm new password" type="password" required half />
                                </div>
                                <button type="submit" className="btn btn-primary">Update password</button>
                            </form>
                        </Accordion>
                        <Accordion open={open} setOpen={setOpen} id="twoFactor" title="Two-factor authentication">
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                                <div>
                                    <div style={{ fontSize: 14, fontWeight: 500 }}>Authenticator app</div>
                                    <div style={{ fontSize: '12.5px', color: 'var(--ink-3)' }}>Require a one-time code at sign-in</div>
                                </div>
                                <Switch defaultChecked onChange={(c) => Toast.success(`Two-factor authentication ${c ? 'enabled' : 'disabled'}`)} />
                            </div>
                        </Accordion>
                        <Accordion open={open} setOpen={setOpen} id="sessions" title="Active sessions">
                            <DetailList>
                                <DetailRow label="Chrome · Portland, OR">Current session</DetailRow>
                                <DetailRow label="Safari · iPhone">2 hours ago</DetailRow>
                            </DetailList>
                            <Btn onClick={() => Toast.success('All other sessions signed out')} style={{ marginTop: 12 }}>Sign out other sessions</Btn>
                        </Accordion>
                    </div>
                ) : null}

                {tab === 'api' ? (
                    <div className="accordion">
                        <Accordion open={open} setOpen={setOpen} id="apiKeys" title="API keys" defaultOpen>
                            <TableContainer>
                                <DataTable head={[{ label: 'Label' }, { label: 'Key' }, { label: 'Created' }, { label: 'Last used' }, { label: '' }]}>
                                    {apiKeys.map((k) => (
                                        <tr key={k.id}>
                                            <td className="table-primary">{k.label}</td>
                                            <td className="mono">{k.key}</td>
                                            <td className="table-secondary mono">{k.created}</td>
                                            <td className="table-secondary mono">{k.lastUsed}</td>
                                            <td>
                                                <div className="table-actions">
                                                    <Btn size="sm" onClick={() => modal.confirm({
                                                        title: 'Revoke API key',
                                                        message: 'Applications using this key will stop working immediately.',
                                                        confirmLabel: 'Revoke',
                                                        danger: true,
                                                        onConfirm: () => { Store.delete('apiKeys', k.id); Toast.success('API key revoked'); },
                                                    })}>Revoke</Btn>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </DataTable>
                            </TableContainer>
                            <Btn
                                variant="primary" style={{ marginTop: 16 }}
                                onClick={() => {
                                    const random = Math.random().toString(36).slice(2, 6) + Math.random().toString(36).slice(2, 6);
                                    Store.create('apiKeys', {
                                        id: Store.nextId('apiKeys', 'KEY'),
                                        label: 'New key',
                                        key: `ek_live_${random}…${Math.random().toString(36).slice(2, 6)}`,
                                        created: new Date().toISOString().slice(0, 10),
                                        lastUsed: '—',
                                    });
                                    Toast.success('API key generated');
                                }}
                            >Generate new key</Btn>
                        </Accordion>
                    </div>
                ) : null}

                {tab === 'data' ? (
                    <div className="accordion">
                        <Accordion open={open} setOpen={setOpen} id="storedData" title="Stored data" defaultOpen>
                            <p style={{ fontSize: '13.5px', color: 'var(--ink-2)', marginBottom: 12 }}>
                                All demo data lives in your browser&rsquo;s localStorage. {collections.reduce((s, c) => s + (store(c)?.length || 0), 0)} records across {collections.length} collections.
                            </p>
                            <DetailList>
                                {collections.map((c) => (
                                    <DetailRow key={c} label={c}><span className="mono">{store(c)?.length || 0} records</span></DetailRow>
                                ))}
                            </DetailList>
                        </Accordion>
                        <Accordion open={open} setOpen={setOpen} id="backup" title="Backup & restore">
                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                <Btn onClick={() => { downloadJSON(Store.backup(), 'ektazept-backup.json'); Toast.success('Backup downloaded'); }}>
                                    Download backup (JSON)
                                </Btn>
                                <Btn
                                    variant="danger"
                                    onClick={() => modal.confirm({
                                        title: 'Reset demo data',
                                        message: 'Delete all local changes and restore the original demo data? This cannot be undone.',
                                        confirmLabel: 'Reset everything',
                                        danger: true,
                                        onConfirm: () => { Store.reset(); Toast.success('Demo data reset — reloading'); setTimeout(() => window.location.reload(), 600); },
                                    })}
                                >Reset demo data</Btn>
                            </div>
                        </Accordion>
                    </div>
                ) : null}
            </div>
        </>
    );
}
