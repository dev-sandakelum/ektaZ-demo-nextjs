'use client';

// DropdownMenu — React port of components/menu.js. Anchored to a trigger
// button, closes on outside click / ESC, flips up when there is no room
// below, stays inside the viewport width, arrow-key navigation, focus
// returns to the trigger on close.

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
    const [pos, setPos] = useState({ top: 0, right: 0 });

    useLayoutEffect(() => {
        if (!open || !anchorRef.current || !menuRef.current) return;
        const rect = anchorRef.current.getBoundingClientRect();
        const menuRect = menuRef.current.getBoundingClientRect();
        // room below the anchor? otherwise open upwards
        const flip = menuRect.bottom > window.innerHeight;
        const maxRight = document.documentElement.clientWidth;
        const top = flip ? Math.max(8, rect.top - menuRect.height - 6) : rect.bottom + 6;
        // clamp to the viewport width (fixed positioning, no page overflow)
        const right = Math.min(Math.max(8, window.innerWidth - rect.right), Math.max(8, maxRight - menuRect.width - 8));
        setPos({ top, right });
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

    // arrow keys move through the items; closing returns focus to the trigger
    const onMenuKeyDown = (e) => {
        const buttons = Array.from(menuRef.current?.querySelectorAll('.menu-item') || []);
        if (!buttons.length) return;
        const idx = buttons.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') { e.preventDefault(); (buttons[idx + 1] || buttons[0]).focus(); }
        if (e.key === 'ArrowUp') { e.preventDefault(); (buttons[idx - 1] || buttons[buttons.length - 1]).focus(); }
    };

    const closeFromItem = () => {
        const trigger = anchorRef.current?.querySelector('button, [role="button"]');
        setOpen(false);
        if (trigger instanceof HTMLElement) trigger.focus();
    };

    return (
        <>
            <span
                ref={anchorRef}
                onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
                style={{ display: 'inline-flex' }}
                aria-haspopup="menu"
                aria-expanded={open}
            >
                {children}
            </span>
            {open ? (
                <div
                    ref={menuRef}
                    className="menu-popup"
                    role="menu"
                    style={{ position: 'fixed', top: pos.top, right: pos.right }}
                    onKeyDown={onMenuKeyDown}
                >
                    {items.map((item, i) => {
                        if (item === '-') return <div key={i} className="menu-separator" />;
                        return (
                            <button
                                key={i}
                                type="button"
                                role="menuitem"
                                className={`menu-item${item.danger ? ' danger' : ''}`}
                                onClick={(e) => { e.stopPropagation(); closeFromItem(); item.onClick?.(); }}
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
