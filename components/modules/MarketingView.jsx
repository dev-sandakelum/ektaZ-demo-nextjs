'use client';

// Marketing view — React port of js/modules/marketing.js: campaign cards with
// budget bars, ROI stats, pause/resume, CRUD, CSV export.

import { useMemo, useState } from 'react';
import { useCollection, useModal } from '@/components/modules/hooks';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { exportCSV } from '@/lib/csv';
import { Field, collector } from '@/components/ui/Field';
import { PageHeader, Btn, IconBtn, KpiGrid, KpiCard, FiltersBar, SearchBox, StatusBadge } from '@/components/ui/primitives';

const CHANNELS = ['Email', 'Social', 'Events', 'Search', 'Content'];
const STATUS_TONE = { Active: 'success', Scheduled: 'info', Completed: 'neutral', Paused: 'warning' };

export default function MarketingView() {
    const modal = useModal();
    const campaigns = useCollection('campaigns');
    const [tab, setTab] = useState('all');
    const [query, setQuery] = useState('');

    const active = campaigns.filter((c) => c.status === 'Active');
    const totalSpent = campaigns.reduce((s, c) => s + c.spent, 0);
    const totalLeads = campaigns.reduce((s, c) => s + c.leads, 0);
    const totalConv = campaigns.reduce((s, c) => s + c.conversions, 0);

    const visible = useMemo(() => {
        let list = campaigns;
        if (tab !== 'all') list = list.filter((c) => c.status === tab);
        if (query) {
            const q = query.toLowerCase();
            list = list.filter((c) => `${c.name} ${c.channel}`.toLowerCase().includes(q));
        }
        return list;
    }, [campaigns, tab, query]);

    const openCampaignForm = (campaign = null) => {
        const form = collector({
            name: campaign?.name || '',
            channel: campaign?.channel || 'Email',
            status: campaign?.status || 'Scheduled',
            budget: campaign?.budget ?? '',
            spent: campaign?.spent ?? 0,
            leads: campaign?.leads ?? 0,
            conversions: campaign?.conversions ?? 0,
        });
        modal.form({
            title: campaign ? `Edit ${campaign.name}` : 'New campaign',
            submitLabel: campaign ? 'Save changes' : 'Create campaign',
            children: (
                <>
                    <Field name="name" label="Campaign name" required {...form.bind('name')} />
                    <div className="form-row">
                        <Field name="channel" label="Channel" type="select" required options={CHANNELS} {...form.bind('channel')} half />
                        <Field name="status" label="Status" type="select" required options={['Scheduled', 'Active', 'Paused', 'Completed']} {...form.bind('status')} half />
                    </div>
                    <div className="form-row">
                        <Field name="budget" label="Budget (USD)" type="number" min={1} required {...form.bind('budget')} half />
                        <Field name="spent" label="Spent (USD)" type="number" min={0} {...form.bind('spent')} half />
                    </div>
                    <div className="form-row">
                        <Field name="leads" label="Leads generated" type="number" min={0} {...form.bind('leads')} half />
                        <Field name="conversions" label="Conversions" type="number" min={0} {...form.bind('conversions')} half />
                    </div>
                </>
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.name || !v.budget) { Toast.error('Fill in the required fields'); return false; }
                const d = { ...v, budget: Number(v.budget || 0), spent: Number(v.spent || 0), leads: Number(v.leads || 0), conversions: Number(v.conversions || 0) };
                if (d.spent > d.budget) Toast.warning('Spend exceeds budget');
                if (campaign) {
                    Store.update('campaigns', campaign.id, d);
                    Toast.success('Campaign updated');
                } else {
                    Store.create('campaigns', { ...d, id: Store.nextId('campaigns', 'CMP') });
                    Toast.success(`Campaign "${d.name}" created`);
                }
            },
        });
    };

    const del = (c) => modal.confirm({
        title: 'Delete campaign',
        message: `Delete "${c?.name}"?`,
        confirmLabel: 'Delete',
        danger: true,
        onConfirm: () => { Store.delete('campaigns', c.id); Toast.success('Campaign deleted'); },
    });

    return (
        <>
            <PageHeader title="Marketing" description="Campaigns, spend, and return on investment">
                <Btn variant="secondary" onClick={() => { exportCSV(campaigns, 'ektazept-campaigns.csv'); Toast.success('Campaigns exported'); }}>Export</Btn>
                <Btn variant="primary" icon="plus" onClick={() => openCampaignForm()}>New campaign</Btn>
            </PageHeader>

            <KpiGrid>
                <KpiCard label="Active campaigns" value={active.length} change={`of ${campaigns.length} total`} />
                <KpiCard label="Spend to date" value={`$${totalSpent.toLocaleString('en-US')}`} change={`$${campaigns.reduce((s, c) => s + c.budget, 0).toLocaleString('en-US')} budgeted`} />
                <KpiCard label="Leads generated" value={totalLeads.toLocaleString('en-US')} change="across all campaigns" />
                <KpiCard label="Conversions" value={totalConv} change={`${totalLeads ? ((totalConv / totalLeads) * 100).toFixed(1) : 0}% lead → customer`} />
            </KpiGrid>

            <FiltersBar
                active={tab}
                onTab={setTab}
                tabs={[
                    { key: 'all', label: 'All' },
                    { key: 'Active', label: 'Active' },
                    { key: 'Scheduled', label: 'Scheduled' },
                    { key: 'Completed', label: 'Completed' },
                ]}
            >
                <SearchBox placeholder="Search campaigns" value={query} onChange={setQuery} />
            </FiltersBar>

            <div className="projects-grid" id="campaignGrid">
                {visible.map((c) => {
                    const pct = c.budget ? Math.min(100, Math.round((c.spent / c.budget) * 100)) : 0;
                    const cpl = c.leads ? (c.spent / c.leads).toFixed(2) : '—';
                    return (
                        <div className="project-card" data-status={c.status} key={c.id}>
                            <div className="project-header">
                                <div>
                                    <h3 className="project-name">{c.name}</h3>
                                    <p className="project-client">{c.channel}</p>
                                </div>
                                <StatusBadge status={c.status} tone={STATUS_TONE[c.status] || 'neutral'} />
                            </div>
                            <div className="project-progress-section">
                                <div className="project-progress-header">
                                    <span className="progress-label">Budget used</span>
                                    <span className="progress-value">${c.spent.toLocaleString('en-US')} / ${c.budget.toLocaleString('en-US')}</span>
                                </div>
                                <div className="progress-bar"><div className="progress-fill" style={{ width: `${pct}%` }} /></div>
                            </div>
                            <div className="project-details-grid">
                                <div className="project-detail"><div className="detail-label">Leads</div><div className="detail-value mono">{c.leads}</div></div>
                                <div className="project-detail"><div className="detail-label">Conversions</div><div className="detail-value mono">{c.conversions}</div></div>
                                <div className="project-detail"><div className="detail-label">Cost / lead</div><div className="detail-value mono">{cpl !== '—' ? `$${cpl}` : '—'}</div></div>
                                <div className="project-detail"><div className="detail-label">Conv. rate</div><div className="detail-value">{c.leads ? ((c.conversions / c.leads) * 100).toFixed(1) : 0}%</div></div>
                            </div>
                            <div className="project-actions">
                                <Btn size="sm" onClick={() => openCampaignForm(c)}>Edit</Btn>
                                <Btn size="sm" onClick={() => {
                                    Store.update('campaigns', c.id, { status: c.status === 'Paused' ? 'Active' : 'Paused' });
                                    Toast.success(`${c.name} ${c.status === 'Paused' ? 'resumed' : 'paused'}`);
                                }}>{c.status === 'Paused' ? 'Resume' : 'Pause'}</Btn>
                                <IconBtn title="Delete campaign" icon="trash" onClick={() => del(c)} />
                            </div>
                        </div>
                    );
                })}
            </div>
        </>
    );
}
