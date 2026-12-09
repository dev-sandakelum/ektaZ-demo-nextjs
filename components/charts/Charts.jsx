// Charts — React ports of the hand-rolled SVG charts in the vanilla demo
// (dashboard revenue line, analytics line/pie/bar). Pure components, SSR-safe.

export function LineChart({ current, previous, labels, unit = 'K', height = 300, padL = 52, padR = 20, padT = 20, padB = 40, hits }) {
    const n = current.length;
    const maxVal = Math.ceil(Math.max(...current, ...previous) / 20) * 20;
    const minVal = Math.floor(Math.min(...current, ...previous) / 20) * 20;
    const W = 720, H = height;
    const x = (i) => padL + (i * (W - padL - padR)) / Math.max(1, n - 1);
    const y = (v) => padT + (1 - (v - minVal) / (maxVal - minVal || 1)) * (H - padT - padB);
    const line = (vals) => vals.map((v, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
    const ticks = 4;
    const gridlines = Array.from({ length: ticks + 1 }, (_, i) => minVal + ((maxVal - minVal) * i) / ticks);

    return (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Monthly revenue for 2026 compared with 2025" style={{ width: '100%', height: 'auto', display: 'block' }}>
            {gridlines.map((v, i) => (
                <g key={i}>
                    <line x1={padL} y1={y(v)} x2={W - padR} y2={y(v)} stroke="var(--hairline)" strokeWidth={1} />
                    <text x={padL - 8} y={y(v) + 4} fill="var(--ink-3)" fontSize={11} textAnchor="end" fontFamily="JetBrains Mono, monospace">
                        {Math.round(v)}{unit}
                    </text>
                </g>
            ))}
            <path d={line(previous)} fill="none" stroke="var(--ink-3)" strokeWidth={1.6} strokeDasharray="1 4" strokeLinecap="round" opacity={0.7} />
            <path d={line(current)} fill="none" stroke="var(--accent)" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
            {labels.map((m, i) => (
                <g key={m} className="chart-hit" style={{ cursor: 'pointer' }} onClick={hits ? () => hits(i) : undefined}>
                    <rect
                        x={x(i) - (W - padL - padR) / (2 * Math.max(1, n - 1))}
                        y={padT}
                        width={(W - padL - padR) / Math.max(1, n - 1)}
                        height={H - padT - padB}
                        fill="transparent"
                    />
                    <circle cx={x(i)} cy={y(current[i])} r={8} fill="transparent">
                        <title>{`${m}: $${(current[i] * 1000).toLocaleString('en-US')}${previous[i] !== undefined ? ` · prev $${(previous[i] * 1000).toLocaleString('en-US')}` : ''}`}</title>
                    </circle>
                    <text x={x(i)} y={H - 12} fill="var(--ink-3)" fontSize={11} textAnchor="middle">{m}</text>
                </g>
            ))}
        </svg>
    );
}

export function PieChart({ data, size = 180, radius = 72 }) {
    // data: [{ label, value, color }]
    const total = data.reduce((s, c) => s + c.value, 0);
    const cx = size / 2, cy = size / 2;
    const arcs = data.map((c, i) => {
        // pure angle math: each slice starts where the previous ones ended
        const startAngle = -Math.PI / 2 + (data.slice(0, i).reduce((s, d) => s + d.value, 0) / total) * Math.PI * 2;
        const endAngle = startAngle + (c.value / total) * Math.PI * 2;
        const frac = c.value / total;
        const large = frac > 0.5 ? 1 : 0;
        const x1 = cx + radius * Math.cos(startAngle), y1 = cy + radius * Math.sin(startAngle);
        const x2 = cx + radius * Math.cos(endAngle), y2 = cy + radius * Math.sin(endAngle);
        const path = `M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${radius} ${radius} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
        return { path, c, frac };
    });
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
            <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label="Share by category">
                {arcs.map((a, i) => (
                    <path key={i} d={a.path} fill={a.c.color}>
                        <title>{`${a.c.label}: $${a.c.value}K (${(a.frac * 100).toFixed(0)}%)`}</title>
                    </path>
                ))}
            </svg>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {data.map((c, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                        <span style={{ width: 10, height: 10, borderRadius: 3, background: c.color }} />
                        <span style={{ color: 'var(--ink-2)' }}>{c.label}</span>
                        <span className="mono" style={{ marginLeft: 'auto', color: 'var(--ink)' }}>${c.value}K</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

export function BarChart({ values, labels, height = 280, padL = 52, padR = 16, padT = 16, padB = 36, titleOf }) {
    const n = values.length;
    const max = Math.max(...values);
    const W = 720, H = height;
    return (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Monthly values" style={{ width: '100%', height: 'auto', display: 'block' }}>
            {values.map((v, i) => {
                const bw = (W - padL - padR) / n - 10;
                const h = (v / max) * (H - padT - padB);
                const bx = padL + (i * (W - padL - padR)) / n + 5;
                return (
                    <g key={i}>
                        <rect x={bx} y={H - padB - h} width={Math.max(8, bw)} height={h} rx={4} fill="var(--accent)" opacity={0.85}>
                            <title>{titleOf ? titleOf(i, v) : `${labels[i]}: ${v}`}</title>
                        </rect>
                        <text x={bx + Math.max(8, bw) / 2} y={H - 12} fill="var(--ink-3)" fontSize={11} textAnchor="middle">{labels[i]}</text>
                    </g>
                );
            })}
        </svg>
    );
}
