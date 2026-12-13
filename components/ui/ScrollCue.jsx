'use client';

// ScrollCue — wraps a horizontally scrollable area (tables, boards) and adds
// a shadow cue on the edge that still has content off-screen. The cue fades
// when the wrapper is scrolled to that end. Purely visual: pointer events
// pass through, and nothing changes for screen readers.

import { useEffect, useRef, useState } from 'react';

export function ScrollCue({ children, className = '', id }) {
    const ref = useRef(null);
    const [left, setLeft] = useState(false);
    const [right, setRight] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el) return undefined;
        const sync = () => {
            const more = el.scrollWidth - el.clientWidth > 4;
            setLeft(more && el.scrollLeft > 4);
            setRight(more && el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
        };
        sync();
        el.addEventListener('scroll', sync, { passive: true });
        const ro = new ResizeObserver(sync);
        ro.observe(el);
        return () => {
            el.removeEventListener('scroll', sync);
            ro.disconnect();
        };
    }, []);

    return (
        <div className={`scroll-cue${className ? ' ' + className : ''}`} id={id} ref={ref}>
            {children}
            <span className="scroll-cue-edge left" aria-hidden="true" style={{ opacity: left ? 1 : 0 }} />
            <span className="scroll-cue-edge right" aria-hidden="true" style={{ opacity: right ? 1 : 0 }} />
        </div>
    );
}

export default ScrollCue;
