'use client';

// Marketing view — two tabs:
//   Campaigns   — campaign cards with budget bars, ROI stats, pause/resume,
//                 CRUD, CSV export (React port of js/modules/marketing.js)
//   Social posts— social post management: draft/schedule/publish posts for
//                 Facebook, Instagram, LinkedIn, X, YouTube, and TikTok,
//                 share via each platform's share dialog (or copy the caption
//                 where no web intent exists), attach a 1:1 / 4:5 image, and
//                 track per-platform analytics (reach, likes, comments,
//                 shares, clicks per network) with an insights dialog.

import { useMemo, useState } from 'react';
import { useCollection, useModal } from '@/components/modules/hooks';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { exportCSV } from '@/lib/csv';
import { fmtDateFull, fmtNum, isoDate } from '@/lib/format';
import {
    PLATFORMS, platformByName, captionOf, openShareWindow, copyToClipboard, SITE_URL,
    RATIOS, COVERS, coverUrl, imageOf,
    STAT_KEYS, STAT_LABELS, emptyStats, statsFor, statsTotals,
    engagementOf, engagementRate, platformMix, trendOf,
} from '@/lib/social';
import { Field, collector } from '@/components/ui/Field';
import {
    PageHeader, Btn, IconBtn, KpiGrid, KpiCard, FiltersBar, SearchBox,
    StatusBadge, EmptyState,
} from '@/components/ui/primitives';
import Ic from '@/components/ui/Ic';

const CHANNELS = ['Email', 'Social', 'Events', 'Search', 'Content'];
const STATUS_TONE = { Active: 'success', Scheduled: 'info', Completed: 'neutral', Paused: 'warning' };
const POST_TONE = { Published: 'success', Scheduled: 'info', Draft: 'neutral' };

/** '2026-12-12T09:00' → 'Dec 12, 9:00 AM' */
const fmtDateTime = (dt) => {
    if (!dt) return '—';
    const d = new Date(dt);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
};

export default function MarketingView() {
    const modal = useModal();
    const campaigns = useCollection('campaigns');
    const posts = useCollection('posts');
    const employees = useCollection('employees');
    const [view, setView] = useState('campaigns');   // campaigns | posts
    const [campTab, setCampTab] = useState('all');   // campaign status filter
    const [postTab, setPostTab] = useState('all');    // post status filter
    const [query, setQuery] = useState('');

    const marketingTeam = useMemo(
        () => employees.filter((e) => e.department === 'Marketing').map((e) => e.name),
        [employees],
    );
    const campaignName = useMemo(
        () => Object.fromEntries(campaigns.map((c) => [c.id, c.name])),
        [campaigns],
    );

    /* =================================================================
     * Campaigns tab (unchanged logic from the original port)
     * ================================================================= */
    const active = campaigns.filter((c) => c.status === 'Active');
    const totalSpent = campaigns.reduce((s, c) => s + c.spent, 0);
    const totalLeads = campaigns.reduce((s, c) => s + c.leads, 0);
    const totalConv = campaigns.reduce((s, c) => s + c.conversions, 0);

    const visibleCampaigns = useMemo(() => {
        let list = campaigns;
        if (campTab !== 'all') list = list.filter((c) => c.status === campTab);
        if (query) {
            const q = query.toLowerCase();
            list = list.filter((c) => `${c.name} ${c.channel}`.toLowerCase().includes(q));
        }
        return list;
    }, [campaigns, campTab, query]);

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

    const delCampaign = (c) => modal.confirm({
        title: 'Delete campaign',
        message: `Delete "${c?.name}"?`,
        confirmLabel: 'Delete',
        danger: true,
        onConfirm: () => { Store.delete('campaigns', c.id); Toast.success('Campaign deleted'); },
    });

    /* =================================================================
     * Social posts tab
     * ================================================================= */
    const published = posts.filter((p) => p.status === 'Published');
    const scheduled = posts.filter((p) => p.status === 'Scheduled');
    const drafts = posts.filter((p) => p.status === 'Draft');
    const totalReach = posts.reduce((s, p) => s + statsTotals(p).reach, 0);
    const totalEng = posts.reduce((s, p) => s + engagementOf(statsTotals(p)), 0);
    const totalClicks = posts.reduce((s, p) => s + statsTotals(p).clicks, 0);
    const nextSched = useMemo(
        () => scheduled.filter((p) => p.scheduledAt).sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))[0],
        [scheduled],
    );
    const mix = useMemo(() => platformMix(posts), [posts]);

    const visiblePosts = useMemo(() => {
        let list = posts;
        if (postTab !== 'all') list = list.filter((p) => p.status === postTab);
        if (query) {
            const q = query.toLowerCase();
            list = list.filter((p) => `${p.title} ${p.content} ${p.hashtags} ${p.author} ${p.status}`.toLowerCase().includes(q));
        }
        return list;
    }, [posts, postTab, query]);

    const openPostForm = (post = null) => {
        const form = collector({
            title: post?.title || '',
            content: post?.content || '',
            campaign: post?.campaign || '',
            status: post?.status || 'Draft',
            scheduledAt: post?.scheduledAt || '',
            hashtags: post?.hashtags || '',
            author: post?.author || marketingTeam[0] || 'Marketing team',
        });
        let platforms = post?.platforms?.length ? [...post.platforms] : [];
        let stats = post?.stats ? JSON.parse(JSON.stringify(post.stats)) : {};
        let image = post?.image ? { ...post.image } : null;

        modal.form({
            title: post ? `Edit ${post.title}` : 'New social post',
            submitLabel: post ? 'Save changes' : 'Create post',
            wide: true,
            children: (
                <>
                    <Field name="title" label="Post title" required placeholder="Holiday sale announcement" {...form.bind('title')} />
                    <Field name="content" label="Caption" type="textarea" rows={4} required placeholder="What should this post say?" {...form.bind('content')} />
                    <PlatformComposer
                        initial={platforms}
                        initialStats={stats}
                        onChange={(next) => { platforms = next.platforms; stats = next.stats; }}
                    />
                    <ImageComposer
                        initial={image}
                        onChange={(next) => { image = next; }}
                    />
                    <div className="form-row">
                        <Field name="campaign" label="Campaign" type="select" options={campaigns.map((c) => ({ value: c.id, label: c.name }))} {...form.bind('campaign')} half />
                        <Field name="status" label="Status" type="select" required options={['Draft', 'Scheduled', 'Published']} {...form.bind('status')} half />
                    </div>
                    <div className="form-row">
                        <Field name="scheduledAt" label="Schedule for" type="datetime-local" hint="Shown while the post is scheduled" {...form.bind('scheduledAt')} half />
                        <Field name="hashtags" label="Hashtags" placeholder="#launch #saas" {...form.bind('hashtags')} half />
                    </div>
                    <Field name="author" label="Author" type="select" required options={marketingTeam.length ? marketingTeam : ['Marketing team']} {...form.bind('author')} />
                </>
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.title.trim() || !v.content.trim()) { Toast.error('Add a title and caption'); return false; }
                if (!platforms.length) { Toast.error('Pick at least one platform'); return false; }
                if (v.status === 'Scheduled' && !v.scheduledAt) { Toast.error('Pick a schedule date and time'); return false; }
                const d = {
                    title: v.title.trim(),
                    content: v.content.trim(),
                    platforms: [...platforms],
                    // keep stats only for the platforms still on the post
                    stats: Object.fromEntries(platforms.map((name) => [name, statsFor({ stats }, name)])),
                    image: image && (image.url || image.cover) ? image : null,
                    campaign: v.campaign || '',
                    status: v.status,
                    scheduledAt: v.scheduledAt || '',
                    hashtags: v.hashtags.trim(),
                    author: v.author,
                };
                if (post) {
                    Store.update('posts', post.id, d);
                    Toast.success('Post updated');
                } else {
                    Store.create('posts', {
                        ...d,
                        id: Store.nextId('posts', 'PST'),
                        sharedOn: [],
                        publishedAt: v.status === 'Published' ? isoDate() : '',
                    });
                    Toast.success(`Post "${d.title}" created`);
                }
            },
        });
    };

    const delPost = (p) => modal.confirm({
        title: 'Delete post',
        message: `Delete "${p?.title}"?`,
        confirmLabel: 'Delete',
        danger: true,
        onConfirm: () => { Store.delete('posts', p.id); Toast.success('Post deleted'); },
    });

    const publishNow = (p) => {
        Store.update('posts', p.id, { status: 'Published', publishedAt: isoDate() });
        Toast.success(`"${p.title}" published`);
    };

    /** Share dialog — SharePanel keeps its own live shared-state; every
     *  action persists sharedOn through the store so the card reflects it. */
    const openShareDialog = (p) => {
        modal.detail({
            title: `Share — ${p.title}`,
            wide: true,
            content: <SharePanel post={p} />,
            actions: [
                {
                    label: 'Copy caption',
                    keepOpen: true,
                    onClick: async () => {
                        const ok = await copyToClipboard(`${captionOf(p)}\n${SITE_URL}`);
                        if (ok) Toast.success('Caption copied to clipboard');
                        else Toast.error('Could not copy to clipboard');
                    },
                },
            ],
        });
    };

    /** Insights dialog — per-platform analytics breakdown for one post:
     *  totals, a 7-day sample trend, and a row per network with reach bars,
     *  every metric, and that network's engagement rate. */
    const openInsights = (p) => {
        const t = statsTotals(p);
        const rows = p.platforms
            .map((name) => ({ name, pf: platformByName(name), s: statsFor(p, name) }))
            .filter((r) => r.pf);
        const maxReach = Math.max(1, ...rows.map((r) => r.s.reach));
        const best = [...rows].sort((a, b) => engagementOf(b.s) - engagementOf(a.s))[0];
        const trend = trendOf(p);
        const trendMax = Math.max(1, ...trend);
        modal.detail({
            title: `Insights — ${p.title}`,
            wide: true,
            content: (
                <div className="insights">
                    <div className="ins-kpis">
                        <div className="ins-kpi"><small>Reach</small><b className="mono">{fmtNum(t.reach)}</b></div>
                        <div className="ins-kpi"><small>Engagements</small><b className="mono">{fmtNum(engagementOf(t))}</b></div>
                        <div className="ins-kpi"><small>Clicks</small><b className="mono">{fmtNum(t.clicks)}</b></div>
                        <div className="ins-kpi"><small>Engagement rate</small><b className="mono">{t.reach ? engagementRate(t).toFixed(1) : '0.0'}%</b></div>
                        {best && engagementOf(best.s) > 0 ? (
                            <div className="ins-kpi ins-best" style={{ borderColor: best.pf.color }}>
                                <small><Ic name="star" width={11} height={11} /> Top platform</small>
                                <b>{best.name}</b>
                            </div>
                        ) : null}
                    </div>
                    {trend.length ? (
                        <div className="ins-trend">
                            <div className="ins-trend-head">
                                <span>Engagements, last 7 days</span>
                                <span className="ins-trend-note">sample series</span>
                            </div>
                            <svg viewBox="0 0 320 64" className="ins-spark" role="img" aria-label="Engagement over the last 7 days">
                                <polyline fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                                    points={trend.map((v, i) => `${(8 + i * (304 / 6)).toFixed(1)},${(56 - (v / trendMax) * 46).toFixed(1)}`).join(' ')} />
                                {trend.map((v, i) => (
                                    <circle key={i} cx={8 + i * (304 / 6)} cy={56 - (v / trendMax) * 46} r="2.6" fill="var(--accent)" />
                                ))}
                            </svg>
                        </div>
                    ) : null}
                    <div className="ins-table">
                        <div className="ins-row ins-head-row">
                            <span>Platform</span><span>Reach</span><span>Likes</span><span>Comments</span><span>Shares</span><span>Clicks</span><span>ER</span>
                        </div>
                        {rows.map(({ name, pf, s }) => (
                            <div className="ins-row" key={name}>
                                <span className="ins-pf"><Ic name={pf.icon} width={14} height={14} style={{ color: pf.color }} />{name}</span>
                                <span className="ins-reach">
                                    <span className="mono ins-reach-num">{fmtNum(s.reach)}</span>
                                    <span className="ins-bar"><span style={{ width: `${(s.reach / maxReach) * 100}%`, background: pf.color }} /></span>
                                </span>
                                <span className="mono">{fmtNum(s.likes)}</span>
                                <span className="mono">{fmtNum(s.comments)}</span>
                                <span className="mono">{fmtNum(s.shares)}</span>
                                <span className="mono">{fmtNum(s.clicks)}</span>
                                <span className="mono">{s.reach ? `${engagementRate(s).toFixed(1)}%` : '—'}</span>
                            </div>
                        ))}
                    </div>
                    <p className="form-hint" style={{ marginTop: 10 }}>
                        Edit the post to adjust any platform&apos;s numbers — insights update with the post.
                    </p>
                </div>
            ),
        });
    };

    /* =================================================================
     * Render
     * ================================================================= */
    return (
        <>
            <PageHeader title="Marketing" description="Campaigns, social posts, and return on investment">
                {view === 'campaigns' ? (
                    <>
                        <Btn variant="secondary" onClick={() => { exportCSV(campaigns, 'ektazept-campaigns.csv'); Toast.success('Campaigns exported'); }}>Export</Btn>
                        <Btn variant="primary" icon="plus" onClick={() => openCampaignForm()}>New campaign</Btn>
                    </>
                ) : (
                    <>
                        <Btn variant="secondary" onClick={() => {
                            exportCSV(posts.map((p) => {
                                const t = statsTotals(p);
                                const row = {
                                    id: p.id, title: p.title, status: p.status,
                                    platforms: p.platforms.join(' / '),
                                    sharedOn: (p.sharedOn || []).join(' / '),
                                    campaign: campaignName[p.campaign] || '', author: p.author,
                                    scheduledAt: p.scheduledAt, publishedAt: p.publishedAt,
                                    image: p.image ? `${p.image.ratio}${p.image.cover ? ` (${p.image.cover} cover)` : ''}` : '',
                                    reach: t.reach, engagements: engagementOf(t), clicks: t.clicks,
                                    engagementRate: t.reach ? `${engagementRate(t).toFixed(1)}%` : '0.0%',
                                };
                                for (const pf of PLATFORMS) {
                                    const s = statsFor(p, pf.name);
                                    row[`${pf.name} reach`] = p.platforms.includes(pf.name) ? s.reach : '';
                                    row[`${pf.name} engagement`] = p.platforms.includes(pf.name) ? engagementOf(s) : '';
                                }
                                return row;
                            }), 'ektazept-posts.csv');
                            Toast.success('Posts exported');
                        }}>Export</Btn>
                        <Btn variant="primary" icon="plus" onClick={() => openPostForm()}>New post</Btn>
                    </>
                )}
            </PageHeader>

            <FiltersBar
                active={view}
                onTab={setView}
                tabs={[
                    { key: 'campaigns', label: 'Campaigns', count: campaigns.length },
                    { key: 'posts', label: 'Social posts', count: posts.length },
                ]}
            />

            {view === 'campaigns' ? (
                <KpiGrid>
                    <KpiCard label="Active campaigns" value={active.length} change={`of ${campaigns.length} total`} />
                    <KpiCard label="Spend to date" value={`$${totalSpent.toLocaleString('en-US')}`} change={`$${campaigns.reduce((s, c) => s + c.budget, 0).toLocaleString('en-US')} budgeted`} />
                    <KpiCard label="Leads generated" value={totalLeads.toLocaleString('en-US')} change="across all campaigns" />
                    <KpiCard label="Conversions" value={totalConv} change={`${totalLeads ? ((totalConv / totalLeads) * 100).toFixed(1) : 0}% lead → customer`} />
                </KpiGrid>
            ) : (
                <>
                    <KpiGrid>
                        <KpiCard label="Social posts" value={posts.length} change={`${drafts.length} in draft`} />
                        <KpiCard label="Published" value={published.length} change={`${fmtNum(totalEng)} engagements`} />
                        <KpiCard label="Scheduled" value={scheduled.length} change={nextSched ? `next ${fmtDateTime(nextSched.scheduledAt)}` : 'none scheduled'} />
                        <KpiCard label="Total reach" value={fmtNum(totalReach)} change={totalReach ? `${engagementRate({ reach: totalReach, likes: totalEng }).toFixed(1)}% ER · ${fmtNum(totalClicks)} clicks` : 'no reach data yet'} />
                    </KpiGrid>
                    {mix.rows.length ? (
                        <div className="mix-panel" id="platformMix">
                            <div className="mix-head">
                                <span className="mix-title"><Ic name="barChart" width={14} height={14} /> Reach by platform</span>
                                <span className="mix-sub">{published.length} published · {fmtNum(mix.total)} reach</span>
                            </div>
                            <div className="mix-bar" role="img" aria-label="Share of reach by platform">
                                {mix.rows.map((r) => (
                                    <span key={r.name} className="mix-seg" style={{ width: `${(r.reach / mix.total) * 100}%`, background: r.platform.color }} title={`${r.name} — ${((r.reach / mix.total) * 100).toFixed(0)}%`} />
                                ))}
                            </div>
                            <div className="mix-legend">
                                {mix.rows.map((r) => (
                                    <span key={r.name} className="mix-item">
                                        <Ic name={r.platform.icon} width={12} height={12} style={{ color: r.platform.color }} />
                                        {r.name}
                                        <b className="mono">{((r.reach / mix.total) * 100).toFixed(0)}%</b>
                                        <span className="mix-reach mono">{fmtNum(r.reach)}</span>
                                    </span>
                                ))}
                            </div>
                        </div>
                    ) : null}
                </>
            )}

            {view === 'campaigns' ? (
                <FiltersBar
                    active={campTab}
                    onTab={setCampTab}
                    tabs={[
                        { key: 'all', label: 'All' },
                        { key: 'Active', label: 'Active' },
                        { key: 'Scheduled', label: 'Scheduled' },
                        { key: 'Completed', label: 'Completed' },
                    ]}
                >
                    <SearchBox placeholder="Search campaigns" value={query} onChange={setQuery} />
                </FiltersBar>
            ) : (
                <FiltersBar
                    active={postTab}
                    onTab={setPostTab}
                    tabs={[
                        { key: 'all', label: 'All', count: posts.length },
                        { key: 'Published', label: 'Published', count: published.length },
                        { key: 'Scheduled', label: 'Scheduled', count: scheduled.length },
                        { key: 'Draft', label: 'Drafts', count: drafts.length },
                    ]}
                >
                    <SearchBox placeholder="Search posts" value={query} onChange={setQuery} />
                </FiltersBar>
            )}

            {view === 'campaigns' ? (
                <div className="projects-grid" id="campaignGrid">
                    {visibleCampaigns.map((c) => {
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
                                    <IconBtn title="Delete campaign" icon="trash" onClick={() => delCampaign(c)} />
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : null}

            {view === 'posts' ? (
                visiblePosts.length ? (
                    <div className="projects-grid" id="postGrid">
                        {visiblePosts.map((p) => {
                            const t = statsTotals(p);
                            const img = imageOf(p);
                            const hasData = p.status === 'Published' && t.reach > 0;
                            const maxReach = Math.max(1, ...p.platforms.map((n) => statsFor(p, n).reach));
                            return (
                                <div className="project-card" data-status={p.status} key={p.id}>
                                    {img ? (
                                        <div className="post-media">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img src={img.src} alt="" />
                                            <span className="ratio-tag">{img.ratio}</span>
                                        </div>
                                    ) : null}
                                    <div className="project-header">
                                        <div>
                                            <h3 className="project-name">{p.title}</h3>
                                            <p className="project-client">{campaignName[p.campaign] || 'No campaign'} · {p.author}</p>
                                        </div>
                                        <StatusBadge status={p.status} tone={POST_TONE[p.status] || 'neutral'} />
                                    </div>
                                    <p className="post-preview">{p.content}</p>
                                    {p.hashtags ? <p className="post-hashtags mono">{p.hashtags}</p> : null}
                                    <div className="post-platforms">
                                        {p.platforms.map((name) => {
                                            const pf = platformByName(name);
                                            if (!pf) return null;
                                            return (
                                                <span key={name} className="platform-chip" style={{ color: pf.color, background: `${pf.color}14` }}>
                                                    <Ic name={pf.icon} width={13} height={13} />
                                                    {name}
                                                </span>
                                            );
                                        })}
                                    </div>
                                    {hasData ? (
                                        <div className="pf-strip" title="Reach per platform">
                                            {p.platforms.map((name) => {
                                                const pf = platformByName(name);
                                                if (!pf) return null;
                                                const s = statsFor(p, name);
                                                return (
                                                    <span key={name} className="pf-strip-item" title={`${name}: ${fmtNum(s.reach)} reach · ${fmtNum(s.likes)} likes · ${fmtNum(s.comments)} comments · ${fmtNum(s.shares)} shares · ${fmtNum(s.clicks)} clicks`}>
                                                        <span className="pf-strip-top"><Ic name={pf.icon} width={11} height={11} style={{ color: pf.color }} />{fmtNum(s.reach)}</span>
                                                        <span className="pf-strip-bar"><span style={{ width: `${Math.max(6, (s.reach / maxReach) * 100)}%`, background: pf.color }} /></span>
                                                    </span>
                                                );
                                            })}
                                        </div>
                                    ) : null}
                                    <div className="post-meta">
                                        {p.status === 'Scheduled'
                                            ? <span className="post-meta-date"><Ic name="calendarCheck" width={13} height={13} /> {fmtDateTime(p.scheduledAt)}</span>
                                            : p.status === 'Published'
                                                ? <span className="post-meta-date"><Ic name="check" width={13} height={13} /> {fmtDateFull(p.publishedAt)}</span>
                                                : <span className="post-meta-date">Not scheduled yet</span>}
                                        {hasData ? <span className="er-chip">{engagementRate(t).toFixed(1)}% ER</span> : null}
                                        <span className="post-meta-share">
                                            {p.sharedOn?.length
                                                ? `shared on ${p.sharedOn.length} of ${p.platforms.length} platforms`
                                                : p.status === 'Published' ? 'not shared yet' : ''}
                                        </span>
                                    </div>
                                    {hasData ? (
                                        <div className="project-details-grid">
                                            <div className="project-detail"><div className="detail-label">Reach</div><div className="detail-value mono">{fmtNum(t.reach)}</div></div>
                                            <div className="project-detail"><div className="detail-label">Engagements</div><div className="detail-value mono">{fmtNum(engagementOf(t))}</div></div>
                                            <div className="project-detail"><div className="detail-label">Clicks</div><div className="detail-value mono">{fmtNum(t.clicks)}</div></div>
                                            <div className="project-detail"><div className="detail-label">Top network</div><div className="detail-value">{[...p.platforms].sort((a, b) => statsFor(p, b).reach - statsFor(p, a).reach)[0]}</div></div>
                                        </div>
                                    ) : null}
                                    <div className="project-actions">
                                        {p.status === 'Published'
                                            ? <Btn size="sm" variant="primary" icon="barChart" onClick={() => openInsights(p)}>Insights</Btn>
                                            : null}
                                        <Btn size="sm" variant={p.status === 'Published' ? 'secondary' : 'primary'} icon="share" onClick={() => openShareDialog(p)}>Share</Btn>
                                        <Btn size="sm" onClick={() => openPostForm(p)}>Edit</Btn>
                                        {p.status !== 'Published' ? <Btn size="sm" onClick={() => publishNow(p)}>Publish</Btn> : null}
                                        <IconBtn title="Delete post" icon="trash" onClick={() => delPost(p)} />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <EmptyState title="No posts match" text="Try clearing the search or a different filter, or create a new social post." >
                        <Btn variant="primary" icon="plus" onClick={() => openPostForm()}>New post</Btn>
                    </EmptyState>
                )
            ) : null}
        </>
    );
}

/**
 * PlatformComposer — platforms + their individual analytics, in one
 * self-contained stateful block (the modal content is a static snapshot, so
 * state must live inside the component). Selecting a network adds a stats
 * row for it; every change is reported up through onChange so the form can
 * persist { platforms, stats } on submit.
 */
function PlatformComposer({ initial, initialStats, onChange }) {
    const [sel, setSel] = useState(initial || []);
    const [stats, setStats] = useState(() => {
        const out = {};
        for (const p of PLATFORMS) out[p.name] = { ...emptyStats(), ...(initialStats?.[p.name] || {}) };
        return out;
    });

    const report = (nextSel, nextStats) => onChange({ platforms: [...nextSel], stats: { ...nextStats } });

    const toggle = (name, on) => {
        const next = on ? [...sel, name] : sel.filter((n) => n !== name);
        setSel(next);
        report(next, stats);
    };
    const setStat = (name, key, raw) => {
        const next = { ...stats, [name]: { ...stats[name], [key]: Math.max(0, Number(raw) || 0) } };
        setStats(next);
        report(sel, next);
    };

    return (
        <div className="form-field">
            <label>Platforms <span className="req" aria-hidden="true"> *</span></label>
            <div className="platform-picker">
                {PLATFORMS.map((pf) => (
                    <label
                        key={pf.id}
                        className={`platform-option${sel.includes(pf.name) ? ' on' : ''}`}
                        style={sel.includes(pf.name) ? { borderColor: pf.color, background: `${pf.color}10` } : undefined}
                    >
                        <input
                            type="checkbox"
                            checked={sel.includes(pf.name)}
                            onChange={(e) => toggle(pf.name, e.target.checked)}
                        />
                        <Ic name={pf.icon} width={14} height={14} style={{ color: pf.color }} />
                        {pf.name}
                    </label>
                ))}
            </div>
            {sel.length ? (
                <div className="pf-stats">
                    <div className="pf-stats-title">Individual analytics per platform</div>
                    <div className="pf-stats-grid pf-stats-caption">
                        <span />
                        {STAT_KEYS.map((k) => <span key={k}>{STAT_LABELS[k]}</span>)}
                    </div>
                    {sel.map((name) => {
                        const pf = platformByName(name);
                        if (!pf) return null;
                        return (
                            <div className="pf-stats-grid pf-stats-row" key={name}>
                                <span className="pf-stats-name">
                                    <Ic name={pf.icon} width={13} height={13} style={{ color: pf.color }} />
                                    {name}
                                </span>
                                {STAT_KEYS.map((k) => (
                                    <input
                                        key={k} type="number" min={0} step={1}
                                        value={stats[name]?.[k] ?? 0}
                                        onChange={(e) => setStat(name, k, e.target.value)}
                                        aria-label={`${name} ${STAT_LABELS[k]}`}
                                    />
                                ))}
                            </div>
                        );
                    })}
                    <p className="form-hint">Reach, likes, comments, shares and clicks for this post on each network — they power the insights dialog.</p>
                </div>
            ) : (
                <p className="form-hint">Pick where this post will be shared — Facebook, Instagram, LinkedIn, X, YouTube, TikTok.</p>
            )}
        </div>
    );
}

/**
 * ImageComposer — the post's image attachment. Chooses a feed ratio
 * (1:1 square or 4:5 portrait), then the source: one of the generated cover
 * styles, a pasted image link, or an upload (resized on a canvas to 720px so
 * localStorage stays small). Live crop preview in the chosen ratio.
 * Self-contained stateful — reports { ratio, cover?, url? } up on change.
 */
function ImageComposer({ initial, onChange }) {
    const [ratio, setRatio] = useState(RATIOS.some((r) => r.id === initial?.ratio) ? initial.ratio : '1:1');
    const [mode, setMode] = useState(initial?.url ? 'link' : 'preset');
    const [cover, setCover] = useState(initial?.cover || COVERS[0].id);
    const [url, setUrl] = useState(initial?.url || '');
    const [dataUrl, setDataUrl] = useState('');
    const [err, setErr] = useState('');
    const [dragOver, setDragOver] = useState(false);

    const build = (r, m, c, u, d) => {
        if (m === 'preset') return { ratio: r, cover: c, url: '' };
        if (m === 'link') return { ratio: r, cover: '', url: u.trim() };
        return { ratio: r, cover: '', url: d };
    };
    const emit = (next) => onChange(next);
    const pickRatio = (id) => { setRatio(id); emit(build(id, mode, cover, url, dataUrl)); };
    const pickMode = (m) => { setMode(m); emit(build(ratio, m, cover, url, dataUrl)); };
    const pickCover = (id) => { setCover(id); emit(build(ratio, 'preset', id, url, dataUrl)); };
    const onUrl = (v) => { setUrl(v); emit(build(ratio, 'link', cover, v, dataUrl)); };

    const onFile = (file) => {
        setErr('');
        if (!file) return;
        if (!/^image\//.test(file.type)) { setErr('That file is not an image.'); return; }
        const reader = new FileReader();
        reader.onload = () => {
            const img = new Image();
            img.onload = () => {
                const max = 720;
                const scale = Math.min(1, max / Math.max(img.width, img.height));
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(img.width * scale));
                canvas.height = Math.max(1, Math.round(img.height * scale));
                canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
                const out = canvas.toDataURL('image/jpeg', 0.82);
                setDataUrl(out);
                emit(build(ratio, 'upload', cover, url, out));
            };
            img.onerror = () => setErr('Could not read that image.');
            img.src = reader.result;
        };
        reader.onerror = () => setErr('Could not read that file.');
        reader.readAsDataURL(file);
    };

    const src = mode === 'preset'
        ? coverUrl(cover, ratio)
        : mode === 'link' ? (url.trim() || null)
            : (dataUrl || null);

    return (
        <div className="form-field">
            <label>Image <span className="opt">· optional</span></label>
            <div className="ratio-picker">
                {RATIOS.map((r) => (
                    <button type="button" key={r.id} className={`ratio-option${ratio === r.id ? ' on' : ''}`} onClick={() => pickRatio(r.id)}>
                        <span className={`ratio-thumb ratio-thumb-${r.id.replace(':', '')}`}><span /></span>
                        <span className="ratio-txt">
                            <b>{r.label} · {r.id}</b>
                            <small>{r.px} — {r.note}</small>
                        </span>
                    </button>
                ))}
            </div>
            <div className="img-source" role="tablist" aria-label="Image source">
                {[
                    ['preset', 'Cover styles'],
                    ['link', 'Image link'],
                    ['upload', 'Upload'],
                ].map(([m, label]) => (
                    <button type="button" key={m} className={`img-source-tab${mode === m ? ' on' : ''}`} onClick={() => pickMode(m)}>{label}</button>
                ))}
            </div>
            {mode === 'preset' ? (
                <div className="cover-gallery">
                    {COVERS.map((c) => (
                        <button type="button" key={c.id} className={`cover-tile${cover === c.id ? ' on' : ''}`} onClick={() => pickCover(c.id)} title={`${c.label} cover`}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={coverUrl(c.id, ratio)} alt={`${c.label} cover`} />
                            <span>{c.label}</span>
                        </button>
                    ))}
                </div>
            ) : null}
            {mode === 'link' ? (
                <>
                    <input
                        type="url" className="img-url-input" placeholder="https://example.com/banner.jpg"
                        value={url} onChange={(e) => onUrl(e.target.value)}
                    />
                    <p className="form-hint">Paste a direct image link — jpg, png, webp or svg.</p>
                </>
            ) : null}
            {mode === 'upload' ? (
                <>
                    {dataUrl ? (
                        <div className="img-file-card">
                            <span className="img-file-badge">
                                <svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5" /><path d="M12 15V3" /></svg>
                            </span>
                            <div className="img-file-meta">
                                <div className="img-file-name">Uploaded image</div>
                                <div className="img-file-size">Resized to 720px · JPEG</div>
                                <div className="img-file-progress" aria-hidden="true"><span /></div>
                            </div>
                            <button
                                type="button" className="img-file-x" title="Remove upload"
                                aria-label="Remove upload"
                                onClick={() => { setDataUrl(''); emit(build(ratio, 'upload', cover, url, '')); }}
                            >
                                <svg viewBox="0 0 24 24"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                            </button>
                        </div>
                    ) : (
                        <label
                            className={`img-drop${dragOver ? ' over' : ''}`}
                            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                            onDragLeave={() => setDragOver(false)}
                            onDrop={(e) => { e.preventDefault(); setDragOver(false); onFile(e.dataTransfer.files?.[0]); }}
                        >
                            <input
                                type="file" accept="image/*"
                                onChange={(e) => onFile(e.target.files?.[0])}
                                aria-label="Upload an image"
                            />
                            <span className="img-drop-tile">
                                <svg viewBox="0 0 24 24">
                                    <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
                                    <path d="M12 12v9" /><path d="m8 16 4-4 4 4" />
                                </svg>
                            </span>
                            <span className="img-drop-title">Drop your image here or <b>browse</b></span>
                            <span className="img-drop-sub">JPG, PNG, WebP or GIF — resized to 720px before it is stored</span>
                        </label>
                    )}
                </>
            ) : null}
            {err ? <p className="form-hint img-err">{err}</p> : null}
            <div className="img-preview-wrap">
                {src ? (
                    <div className="img-preview" style={{ aspectRatio: ratio === '4:5' ? '4 / 5' : '1 / 1' }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt="Attachment preview" />
                        <span className="ratio-tag">{ratio}</span>
                    </div>
                ) : (
                    <div className="img-preview-empty">No image yet — pick a cover style, paste a link, or upload one.</div>
                )}
                <span className="img-preview-note">Feed crop preview — exactly how the {ratio} frame shows.</span>
            </div>
        </div>
    );
}

/**
 * SharePanel — the body of the share dialog. Manages its own live shared
 * state (the modal content is a static snapshot) while persisting every
 * change to the store immediately.
 */
function SharePanel({ post }) {
    const [shared, setShared] = useState(post.sharedOn || []);
    const caption = captionOf(post);
    const img = imageOf(post);

    const markShared = (name) => {
        setShared((prev) => (prev.includes(name) ? prev : [...prev, name]));
        const fresh = (Store.load('posts') || []).find((x) => x.id === post.id);
        Store.update('posts', post.id, { sharedOn: [...new Set([...(fresh?.sharedOn || []), name])] });
    };

    return (
        <div>
            <div className="share-preview">
                {img ? (
                    <div className="share-media">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={img.src} alt="" />
                        <span className="ratio-tag">{img.ratio}</span>
                    </div>
                ) : null}
                <p>{post.content}</p>
                {post.hashtags ? <p className="share-hashtags mono">{post.hashtags}</p> : null}
                <p className="share-link mono">{SITE_URL}</p>
            </div>
            <div className="share-list">
                {post.platforms.map((name) => {
                    const pf = platformByName(name);
                    if (!pf) return null;
                    const done = shared.includes(name);
                    return (
                        <div key={name} className={`share-row${done ? ' done' : ''}`}>
                            <span className="share-platform">
                                <Ic name={pf.icon} width={16} height={16} style={{ color: pf.color }} />
                                {name}
                                {done ? <span className="share-done"><Ic name="check" width={12} height={12} /> shared</span> : null}
                            </span>
                            {pf.shareUrl ? (
                                <Btn size="sm" variant={done ? 'secondary' : 'primary'} icon="share" onClick={() => {
                                    openShareWindow(pf.shareUrl(caption, SITE_URL));
                                    markShared(name);
                                    Toast.success(`Opening ${name} share dialog`);
                                }}>{done ? 'Share again' : 'Share'}</Btn>
                            ) : (
                                <Btn size="sm" variant={done ? 'secondary' : 'primary'} icon="copy" onClick={async () => {
                                    const ok = await copyToClipboard(`${caption}\n${SITE_URL}`);
                                    if (ok) { markShared(name); Toast.success(`${name} caption copied — paste it in the app`); }
                                    else Toast.error('Could not copy to clipboard');
                                }}>{done ? 'Copy again' : 'Copy caption'}</Btn>
                            )}
                        </div>
                    );
                })}
            </div>
            <p className="form-hint" style={{ marginTop: 12 }}>
                Instagram, TikTok, and YouTube don&apos;t support web share links — copy the caption and post it from their apps.
            </p>
        </div>
    );
}
