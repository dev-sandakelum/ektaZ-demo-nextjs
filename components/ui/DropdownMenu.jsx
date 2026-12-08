'use client';

// DropdownMenu — React port of components/menu.js. Anchored to a trigger
// button, closes on outside click / ESC, flips up on viewport overflow.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Ic from './Ic';

/**
 * items: [{ label, icon, danger, onClick }] with '-' strings as separators.
 * Renders its children as the trigger; menu opens on click.
 */
export function DropdownMenu({ items, align = 'end', children }) {
    const [open, setOpen] = useState(false);
    const anchorRef = useRef(null);
    const menuRef = useRef(null);
    const [pos, setPos] = useState({ top: 0, right: 0, flip: false });

    useLayoutEffect(() => {
        if (!open || !anchorRef.current || !menuRef.current) return;
        const rect = anchorRef.current.getBoundingClientRect();
        const menuRect = menuRef.current.getBoundingClientRect();
        const flip = menuRect.bottom > window.innerHeight;
        setPos({
            top: flip ? undefined : rect.bottom + 6,
            bottom: flip ? window.innerHeight - rect.top + 6 : undefined,
            right: window.innerWidth - rect.right,
        });
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const onDown = (e) => {
            if (!menuRef.current?.contains(e.target) && !anchorRef.current?.contains(e.target)) setOpen(false);
        };
        const onEsc = (e) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('mousedown', onDown);
        document.addEventListener('keydown', onEsc);
        return () => {
            document.removeEventListener('mousedown', onDown);
            document.removeEventListener('keydown', onEsc);
        };
    }, [open]);

    return (
        <>
            <span
                ref={anchorRef}
                onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
                style={{ display: 'inline-flex' }}
            >
                {children}
            </span>
            {open ? (
                <div
                    ref={menuRef}
                    className="menu-popup"
                    role="menu"
                    style={{ position: 'fixed', top: pos.top, bottom: pos.bottom, right: pos.right }}
                >
                    {items.map((item, i) => {
                        if (item === '-') return <div key={i} className="menu-separator" />;
                        return (
                            <button
                                key={i}
                                type="button"
                                role="menuitem"
                                className={`menu-item${item.danger ? ' danger' : ''}`}
                                onClick={(e) => { e.stopPropagation(); setOpen(false); item.onClick?.(); }}
                            >
                                {item.icon ? <span className="menu-icon"><Ic name={item.icon} width={15} height={15} /></span> : null}
                                <span>{item.label}</span>
                            </button>
                        );
                    })}
                </div>
            ) : null}
        </>
    );
}

export default DropdownMenu;
