// Social platform registry + share helpers for the Marketing social-posts tab.
//
// Real share behavior, no fake APIs:
//   - Platforms with a public web share intent (Facebook, LinkedIn, X) open the
//     platform's official share dialog in a new tab.
//   - Instagram, TikTok, and YouTube have no web share intent — the caption is
//     copied to the clipboard so it can be pasted into their apps.
//
// Per-platform analytics: every post carries a `stats` map keyed by platform
// name ({ Facebook: { reach, likes, comments, shares, clicks }, ... }). The
// helpers below total, rate, and rank them for the card strips, the insights
// dialog, and the reach-mix bar.
//
// Creative attachments: posts can attach one image in a feed ratio (1:1 or
// 4:5). Cover presets are generated as pure SVG data URIs — no network, no
// binary assets — and custom links or uploads are stored on the post.

export const SITE_URL = 'https://ektazept.io';

export const PLATFORMS = [
    {
        id: 'facebook', name: 'Facebook', icon: 'facebook', color: '#1877F2',
        shareUrl: (text, url) =>
            `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(text)}`,
    },
    { id: 'instagram', name: 'Instagram', icon: 'instagram', color: '#E4405F' },
    {
        id: 'linkedin', name: 'LinkedIn', icon: 'linkedin', color: '#0A66C2',
        shareUrl: (text, url) =>
            `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    },
    {
        id: 'x', name: 'X', icon: 'twitter', color: '#0f1419',
        shareUrl: (text, url) =>
            `https://twitter.com/intent/tweet?text=${encodeURIComponent(`${text}\n${url}`)}`,
    },
    { id: 'youtube', name: 'YouTube', icon: 'youtube', color: '#FF0000' },
    { id: 'tiktok', name: 'TikTok', icon: 'tiktok', color: '#111111' },
];

export const PLATFORM_NAMES = PLATFORMS.map((p) => p.name);

/** Look up a platform descriptor by display name ('Facebook' → {...}). */
export function platformByName(name) {
    return PLATFORMS.find((p) => p.name === name) || null;
}

/* =================================================================
 * Image ratios (feed-standard crops)
 * ================================================================= */
export const RATIOS = [
    { id: '1:1', label: 'Square', px: '1080 × 1080', note: 'Facebook, Instagram & LinkedIn feed' },
    { id: '4:5', label: 'Portrait', px: '1080 × 1350', note: 'Instagram & Facebook — tallest feed crop' },
];

/** Deterministic cover presets — generated below as SVG data URIs. */
export const COVERS = [
    { id: 'midnight', label: 'Midnight', from: '#2B4ACB', to: '#7C3AED' },
    { id: 'aurora', label: 'Aurora', from: '#0EA5A5', to: '#2B4ACB' },
    { id: 'sunset', label: 'Sunset', from: '#F97316', to: '#DB2777' },
    { id: 'citrus', label: 'Citrus', from: '#F59E0B', to: '#EF4444' },
    { id: 'mint', label: 'Mint', from: '#10B981', to: '#06B6D4' },
    { id: 'grape', label: 'Grape', from: '#8B5CF6', to: '#D946EF' },
    { id: 'ember', label: 'Ember', from: '#EF4444', to: '#7C2D12' },
    { id: 'tide', label: 'Tide', from: '#0EA5E9', to: '#1E3A8A' },
];

/** Build one preset cover as an inline SVG data URI, drawn in the given ratio. */
export function coverUrl(coverId, ratio = '1:1') {
    const c = COVERS.find((x) => x.id === coverId) || COVERS[0];
    const w = 1080;
    const h = ratio === '4:5' ? 1350 : 1080;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`
        + '<defs>'
        + '<linearGradient id="g" x1="0" y1="0" x2="1" y2="1">'
        + `<stop offset="0" stop-color="${c.from}"/><stop offset="1" stop-color="${c.to}"/>`
        + '</linearGradient>'
        + '<linearGradient id="v" x1="0" y1="0" x2="0" y2="1">'
        + '<stop offset="0.55" stop-color="#000000" stop-opacity="0"/>'
        + '<stop offset="1" stop-color="#000000" stop-opacity="0.22"/>'
        + '</linearGradient>'
        + '</defs>'
        + `<rect width="${w}" height="${h}" fill="url(#g)"/>`
        + `<circle cx="${w * 0.86}" cy="${h * 0.13}" r="${w * 0.24}" fill="#ffffff" opacity="0.10"/>`
        + `<circle cx="${w * 0.79}" cy="${h * 0.72}" r="${w * 0.11}" fill="#ffffff" opacity="0.08"/>`
        + `<circle cx="${w * 0.10}" cy="${h * 0.85}" r="${w * 0.30}" fill="#000000" opacity="0.10"/>`
        + `<path d="M0 ${h * 0.80} L ${w * 0.56} ${h * 0.50} L ${w} ${h * 0.74} L ${w} ${h} L 0 ${h} Z" fill="#ffffff" opacity="0.06"/>`
        + `<rect width="${w}" height="${h}" fill="url(#v)"/>`
        + '</svg>';
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/** Resolve a post's image attachment to { src, ratio } — null when it has none. */
export function imageOf(post) {
    const img = post?.image;
    if (!img) return null;
    const ratio = RATIOS.some((r) => r.id === img.ratio) ? img.ratio : '1:1';
    if (img.url) return { src: img.url, ratio };
    if (img.cover) return { src: coverUrl(img.cover, ratio), ratio };
    return null;
}

/* =================================================================
 * Per-platform analytics helpers
 * ================================================================= */
export const STAT_KEYS = ['reach', 'likes', 'comments', 'shares', 'clicks'];
export const STAT_LABELS = { reach: 'Reach', likes: 'Likes', comments: 'Comments', shares: 'Shares', clicks: 'Clicks' };

export function emptyStats() {
    return { reach: 0, likes: 0, comments: 0, shares: 0, clicks: 0 };
}

/** One platform's stats for one post (zeros when missing / not tracked). */
export function statsFor(post, platformName) {
    const s = post?.stats?.[platformName];
    return { ...emptyStats(), ...((s && typeof s === 'object') ? s : {}) };
}

/** Totals across every platform on a post. Falls back to the legacy flat
 *  fields (likes/comments/shares/reach) for posts created before
 *  per-platform stats existed, so old localStorage data still shows. */
export function statsTotals(post) {
    const out = emptyStats();
    let seen = 0;
    for (const [name, s] of Object.entries(post?.stats || {})) {
        if (!s || typeof s !== 'object') continue;
        seen += 1;
        for (const k of STAT_KEYS) out[k] += Number(s[k]) || 0;
    }
    if (!seen) {
        out.reach = Number(post?.reach) || 0;
        out.likes = Number(post?.likes) || 0;
        out.comments = Number(post?.comments) || 0;
        out.shares = Number(post?.shares) || 0;
        out.clicks = Number(post?.clicks) || 0;
    }
    return out;
}

/** Engagement = likes + comments + shares (clicks tracked separately). */
export function engagementOf(stats) {
    return (Number(stats?.likes) || 0) + (Number(stats?.comments) || 0) + (Number(stats?.shares) || 0);
}

/** Engagement rate as a percentage of reach (0 when there is no reach). */
export function engagementRate(stats) {
    const reach = Number(stats?.reach) || 0;
    return reach ? (engagementOf(stats) / reach) * 100 : 0;
}

/** Reach share per platform across published posts — powers the mix bar. */
export function platformMix(posts) {
    const map = new Map();
    for (const p of posts) {
        if (p.status !== 'Published') continue;
        for (const name of p.platforms || []) {
            map.set(name, (map.get(name) || 0) + statsFor(p, name).reach);
        }
    }
    const rows = [...map.entries()]
        .map(([name, reach]) => ({ name, reach, platform: platformByName(name) }))
        .filter((r) => r.platform && r.reach > 0)
        .sort((a, b) => b.reach - a.reach);
    const total = rows.reduce((s, r) => s + r.reach, 0);
    return { rows, total };
}

/** Deterministic 7-point engagement series for the insights sparkline.
 *  Derived from the post id + its totals — a stable sample trend, clearly
 *  labelled as a sample in the UI. Empty for posts with no engagement. */
export function trendOf(post) {
    const total = engagementOf(statsTotals(post));
    if (!total) return [];
    let h = 2166136261;
    for (const ch of String(post?.id || 'post')) h = (Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0);
    return Array.from({ length: 7 }, (_, i) => {
        h = (Math.imul(h ^ 0x9e3779b9, 2654435761) >>> 0);
        const jitter = 0.45 + 0.55 * (((h >>> 8) % 1000) / 1000);
        return Math.max(1, Math.round((total / 7) * jitter * (0.85 + 0.3 * (i / 6))));
    });
}

/* =================================================================
 * Sharing helpers
 * ================================================================= */

/** Full caption for a post: content plus hashtags on a new line. */
export function captionOf(post) {
    const tags = String(post?.hashtags || '').trim();
    const body = String(post?.content || '').trim();
    return tags ? `${body}\n\n${tags}` : body;
}

/** Open a share-intent URL in a small centered window (popup-blocker safe:
 *  called directly from a click handler, plus noopener hardening). */
export function openShareWindow(url) {
    window.open(url, '_blank', 'noopener,noreferrer,width=680,height=640');
}

/** Copy text to the clipboard with a legacy fallback for non-secure contexts. */
export async function copyToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        try {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            return true;
        } catch {
            return false;
        }
    }
}
