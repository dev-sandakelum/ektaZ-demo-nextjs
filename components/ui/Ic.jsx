// Icon components — every SVG used across the demo, as React elements.
// Usage: <Ic name="eye" /> or <Ic d="M12 5v14" /> for one-offs.

const PATHS = {
    // nav + general
    search: ['circle:11,11,7', 'm21 21-4.3-4.3'],
    plus: ['M12 5v14', 'M5 12h14'],
    close: ['M18 6 6 18', 'm6 6 12 12'],
    dots: ['circle:12,12,1', 'circle:12,5,1', 'circle:12,19,1'],
    chevronDown: ['m6 9 6 6 6-6'],
    chevronLeft: ['m15 18-6-6 6-6'],
    chevronRight: ['m9 18 6-6-6-6'],
    download: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'm7 10 5 5 5-5', 'M12 15V3'],
    eye: ['M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z', 'circle:12,12,3'],
    edit: ['M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z'],
    trash: ['M3 6h18', 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6', 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'],
    mail: ['rect:2,4,20,16,2', 'm22 7-10 6L2 7'],
    phone: ['M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.13.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.27a2 2 0 0 1 2.1-.45c.9.34 1.84.57 2.8.7A2 2 0 0 1 22 16.9z'],
    box: ['M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z', 'm3.3 7 8.7 5 8.7-5', 'M12 22V12'],
    doc: ['M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z', 'M14 2v6h6'],
    print: ['M6 9V2h12v7', 'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2', 'M6 14h12v8H6z'],
    card: ['rect:2,6,20,12,2', 'M2 10h20'],
    copy: ['rect:9,9,13,13,2', 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1'],
    archive: ['rect:2,3,20,5,1', 'M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8', 'M10 12h4'],
    clock: ['circle:12,12,9', 'M12 7v5l3 3'],
    plane: ['M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z'],
    move: ['M7 16V4m0 0L3 8m4-4 4 4', 'M17 8v12m0 0 4-4m-4 4-4-4'],
    undo: ['M3 7v6h6', 'M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13'],
    check: ['m5 13 4 4L19 7'],
    warn: ['M10.3 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.7 3.86a2 2 0 0 0-3.4 0z', 'M12 9v4', 'M12 17h.01'],
    info: ['circle:12,12,9', 'M12 8h.01', 'M12 12v4'],
    up: ['M4 17 10 11l4 4 6-6', 'M14 5h6v6'],
    down: ['M4 7l6 6 4-4 6 6', 'M14 19h6v-6'],
    upArrow: ['M12 19V5', 'm5 12 7-7 7 7'],
    // activity icons
    payment: ['rect:2,6,20,12,2', 'circle:12,12,2.5'],
    customer: ['circle:12,8,4', 'M4 21c0-4 3.6-6 8-6s8 2 8 6'],
    order: 'box',
    ticketX: ['circle:12,12,9', 'm9 9 6 6', 'm15 9-6 6'],
    renewal: ['M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8', 'M21 3v5h-5'],
    idBadge: ['rect:2,4,20,16,2', 'circle:8.5,11,2.5', 'M13 15h5', 'M13 10h5'],
    chat: ['M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'],
    sidebar: ['rect:3,4,18,16,3', 'M9 4v16'],
    menu: ['M3 12h18M3 6h18M3 18h18'],
    bell: ['M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9', 'M13.73 21a2 2 0 0 1-3.46 0'],
    user: ['M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2', 'circle:12,7,4'],
    logout: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'm16 17 5-5-5-5', 'M21 12H9'],
};

export function Ic({ name, d, paths, width = 18, height = 18, ...rest }) {
    let list;
    if (d) list = [d];
    else if (paths) {
        // paths may be an array of path strings, or an alias string into PATHS
        // (e.g. 'box' / 'plane') — resolve the alias to its path array.
        list = typeof paths === 'string' ? (PATHS[paths] || PATHS.info) : paths;
    } else {
        const spec = PATHS[name] || PATHS.info;
        list = Array.isArray(spec) ? spec : (PATHS[spec] || PATHS.info);
    }
    return (
        <svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
            {list.map((p, i) => {
                if (typeof p !== 'string') return null;
                if (p.startsWith('circle:')) {
                    const [cx, cy, r] = p.slice(7).split(',').map(Number);
                    return <circle key={i} cx={cx} cy={cy} r={r} />;
                }
                if (p.startsWith('rect:')) {
                    const [x, y, w, h, rx] = p.slice(5).split(',').map(Number);
                    return <rect key={i} x={x} y={y} width={w} height={h} rx={rx} />;
                }
                return <path key={i} d={p} />;
            })}
        </svg>
    );
}

export default Ic;
