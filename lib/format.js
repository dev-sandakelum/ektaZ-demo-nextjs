// Formatting helpers — ported from the vanilla modules' local fmt functions.

export function fmtMoney(n, cur = '$') {
    return `${cur}${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
}

export function fmtNum(n) {
    return Number(n).toLocaleString('en-US');
}

export function fmtDate(iso) {
    if (!iso) return '—';
    return new Date(iso + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function fmtDateFull(iso) {
    if (!iso) return '—';
    return new Date(iso + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function isoDate(d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function initials(name) {
    return String(name || '').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}

export function itemsTotal(items) {
    return (items || []).reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0), 0);
}

export function taxAmount(subtotal, taxPct) {
    return subtotal * ((Number(taxPct) || 0) / 100);
}

export function currencySymbol(currency) {
    return String(currency || 'USD ($)').match(/\((.+)\)/)?.[1] || '$';
}

export function hoursBetween(inTime, outTime) {
    if (inTime === '—' || outTime === '—' || !inTime || !outTime) return '—';
    const [ih, im] = inTime.split(':').map(Number);
    const [oh, om] = outTime.split(':').map(Number);
    const mins = oh * 60 + om - (ih * 60 + im);
    return `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m`;
}

export function tenure(iso) {
    if (!iso) return '';
    const years = (Date.now() - new Date(iso).getTime()) / (365.25 * 24 * 3600 * 1000);
    if (years < 1) return `${Math.max(1, Math.round(years * 12))} mo`;
    return `${years.toFixed(1)} yr`;
}

export function timeAgo(dateStr) {
    const then = new Date(dateStr).getTime();
    if (isNaN(then)) return '';
    const days = Math.floor((Date.now() - then) / 86400000);
    if (days <= 0) return 'today';
    if (days === 1) return 'yesterday';
    if (days < 30) return `${days}d ago`;
    return new Date(then).toLocaleDateString('en-US');
}
