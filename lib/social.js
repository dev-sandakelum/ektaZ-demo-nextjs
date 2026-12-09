// Social platform registry + share helpers for the Marketing social-posts tab.
//
// Real share behavior, no fake APIs:
//   - Platforms with a public web share intent (Facebook, LinkedIn, X) open the
//     platform's official share dialog in a new tab.
//   - Instagram, TikTok, and YouTube have no web share intent — the caption is
//     copied to the clipboard so it can be pasted into their apps.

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
