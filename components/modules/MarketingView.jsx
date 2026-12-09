'use client';

// Marketing view — two tabs:
//   Campaigns   — campaign cards with budget bars, ROI stats, pause/resume,
//                 CRUD, CSV export (React port of js/modules/marketing.js)
//   Social posts— social post management: draft/schedule/publish posts for
//                 Facebook, Instagram, LinkedIn, X, YouTube, and TikTok,
//                 share via each platform's share dialog (or copy the caption
//                 where no web intent exists), track engagement + sharing.

import { useMemo, useState } from 'react';
import { useCollection, useModal } from '@/components/modules/hooks';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { exportCSV } from '@/lib/csv';
import { fmtDateFull, fmtNum, isoDate } from '@/lib/format';
import {
    PLATFORMS, platformByName, captionOf, openShareWindow, copyToClipboard, SITE_URL,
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
    const totalReach = posts.reduce((s, p) => s + (p.reach || 0), 0);
    const totalEng = posts.reduce((s, p) => s + (p.likes || 0) + (p.comments || 0) + (p.shares || 0), 0);
    const nextSched = useMemo(
        () => scheduled.filter((p) => p.scheduledAt).sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))[0],
        [scheduled],
    );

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
            likes: post?.likes ?? 0,
            comments: post?.comments ?? 0,
            shares: post?.shares ?? 0,
            reach: post?.reach ?? 0,
        });
        let platforms = post?.platforms?.length ? [...post.platforms] : [];

        modal.form({
            title: post ? `Edit ${post.title}` : 'New social post',
            submitLabel: post ? 'Save changes' : 'Create post',
            wide: true,
            children: (
                <>
                    <Field name="title" label="Post title" required placeholder="Holiday sale announcement" {...form.bind('title')} />
                    <Field name="content" label="Caption" type="textarea" rows={5} required placeholder="What should this post say?" {...form.bind('content')} />
                    <PlatformPicker
                        initial={platforms}
                        onChange={(next) => { platforms = next; }}
                    />
                    <div className="form-row">
                        <Field name="campaign" label="Campaign" type="select" options={campaigns.map((c) => ({ value: c.id, label: c.name }))} {...form.bind('campaign')} half />
                        <Field name="status" label="Status" type="select" required options={['Draft', 'Scheduled', 'Published']} {...form.bind('status')} half />
                    </div>
                    <div className="form-row">
                        <Field name="scheduledAt" label="Schedule for" type="datetime-local" hint="Shown while the post is scheduled" {...form.bind('scheduledAt')} half />
                        <Field name="hashtags" label="Hashtags" placeholder="#launch #saas" {...form.bind('hashtags')} half />
                    </div>
                    <div className="form-row">
                        <Field name="author" label="Author" type="select" required options={marketingTeam.length ? marketingTeam : ['Marketing team']} {...form.bind('author')} half />
                        <Field name="reach" label="Reach" type="number" min={0} {...form.bind('reach')} half />
                    </div>
                    <div className="form-row">
                        <Field name="likes" label="Likes" type="number" min={0} {...form.bind('likes')} half />
                        <Field name="comments" label="Comments" type="number" min={0} {...form.bind('comments')} half />
                    </div>
                    <div className="form-row">
                        <Field name="shares" label="Shares" type="number" min={0} {...form.bind('shares')} half />
                    </div>
                </>
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.title.trim() || !v.content.trim()) { Toast.error('Add a title and caption'); return false; }
                if (!platforms.length) { Toast.error('Pick at least one platform'); return false; }
                if (v.status === 'Scheduled' && !v.scheduledAt) { Toast.error('Pick a schedule date and time'); return false; }
                const num = (x) => Number(x) || 0;
                const d = {
                    title: v.title.trim(),
                    content: v.content.trim(),
                    platforms: [...platforms],
                    campaign: v.campaign || '',
                    status: v.status,
                    scheduledAt: v.scheduledAt || '',
                    hashtags: v.hashtags.trim(),
                    author: v.author,
                    likes: num(v.likes), comments: num(v.comments), shares: num(v.shares), reach: num(v.reach),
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
                            exportCSV(posts.map((p) => ({
                                id: p.id, title: p.title, status: p.status,
                                platforms: p.platforms.join(' / '),
                                sharedOn: (p.sharedOn || []).join(' / '),
                                campaign: campaignName[p.campaign] || '', author: p.author,
                                scheduledAt: p.scheduledAt, publishedAt: p.publishedAt,
                                likes: p.likes, comments: p.comments, shares: p.shares, reach: p.reach,
                            })), 'ektazept-posts.csv');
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
                <KpiGrid>
                    <KpiCard label="Social posts" value={posts.length} change={`${drafts.length} in draft`} />
                    <KpiCard label="Published" value={published.length} change={`${fmtNum(totalEng)} engagements`} />
                    <KpiCard label="Scheduled" value={scheduled.length} change={nextSched ? `next ${fmtDateTime(nextSched.scheduledAt)}` : 'none scheduled'} />
                    <KpiCard label="Total reach" value={fmtNum(totalReach)} change={totalReach ? `${((totalEng / totalReach) * 100).toFixed(1)}% engagement` : 'no reach data yet'} />
                </KpiGrid>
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
                        {visiblePosts.map((p) => (
                            <div className="project-card" data-status={p.status} key={p.id}>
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
                                <div className="post-meta">
                                    {p.status === 'Scheduled'
                                        ? <span className="post-meta-date"><Ic name="calendarCheck" width={13} height={13} /> {fmtDateTime(p.scheduledAt)}</span>
                                        : p.status === 'Published'
                                            ? <span className="post-meta-date"><Ic name="check" width={13} height={13} /> {fmtDateFull(p.publishedAt)}</span>
                                            : <span className="post-meta-date">Not scheduled yet</span>}
                                    <span className="post-meta-share">
                                        {p.sharedOn?.length
                                            ? `shared on ${p.sharedOn.length} of ${p.platforms.length} platforms`
                                            : p.status === 'Published' ? 'not shared yet' : ''}
                                    </span>
                                </div>
                                {p.status === 'Published' ? (
                                    <div className="project-details-grid">
                                        <div className="project-detail"><div className="detail-label">Likes</div><div className="detail-value mono">{fmtNum(p.likes)}</div></div>
                                        <div className="project-detail"><div className="detail-label">Comments</div><div className="detail-value mono">{fmtNum(p.comments)}</div></div>
                                        <div className="project-detail"><div className="detail-label">Shares</div><div className="detail-value mono">{fmtNum(p.shares)}</div></div>
                                        <div className="project-detail"><div className="detail-label">Reach</div><div className="detail-value mono">{fmtNum(p.reach)}</div></div>
                                    </div>
                                ) : null}
                                <div className="project-actions">
                                    <Btn size="sm" variant="primary" icon="share" onClick={() => openShareDialog(p)}>Share</Btn>
                                    <Btn size="sm" onClick={() => openPostForm(p)}>Edit</Btn>
                                    {p.status !== 'Published' ? <Btn size="sm" onClick={() => publishNow(p)}>Publish</Btn> : null}
                                    <IconBtn title="Delete post" icon="trash" onClick={() => delPost(p)} />
                                </div>
                            </div>
                        ))}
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
 * PlatformPicker — the multi-select of share platforms inside the post form.
 * Owns its checked state (the modal content is a static snapshot, so a plain
 * closure variable would never re-render) and reports every change up to the
 * form through onChange.
 */
function PlatformPicker({ initial, onChange }) {
    const [sel, setSel] = useState(initial || []);
    const toggle = (name, on) => {
        const next = on ? [...sel, name] : sel.filter((n) => n !== name);
        setSel(next);
        onChange(next);
    };
    return (
        <div className="form-field">
            <label>Platforms <span className="req" aria-hidden="true"> *</span></label>
            <div className="platform-picker">
                {PLATFORMS.map((pf) => (
                    <label key={pf.id} className={`platform-option${sel.includes(pf.name) ? ' on' : ''}`}>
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
            <p className="form-hint">Pick where this post will be shared — Facebook, Instagram, LinkedIn, X, YouTube, TikTok.</p>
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

    const markShared = (name) => {
        setShared((prev) => (prev.includes(name) ? prev : [...prev, name]));
        const fresh = (Store.load('posts') || []).find((x) => x.id === post.id);
        Store.update('posts', post.id, { sharedOn: [...new Set([...(fresh?.sharedOn || []), name])] });
    };

    return (
        <div>
            <div className="share-preview">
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
