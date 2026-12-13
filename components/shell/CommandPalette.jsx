'use client';

// CommandPalette — React port of components/command-palette.js.
// Ctrl+K / "/" opens; fuzzy scores label > keywords > section; remembers
// recent items in localStorage; arrow keys navigate; Enter opens the module.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MODULES, MODULE_IDS } from '@/lib/modules';
import Ic from '@/components/ui/Ic';

const HISTORY_KEY = 'ektazept:cp-history';
const MAX_HISTORY = 5;

function loadHistory() {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; } catch { return []; }
}
function saveHistory(list) {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, MAX_HISTORY))); } catch { /* private mode */ }
}

// nav icon SVG paths per module (shared with the Sidebar)
import { NAV_ICONS } from './navIcons';
export function CommandPalette({ open, onClose }) {
    const router = useRouter();
    const [query, setQuery] = useState('');
    const [selected, setSelected] = useState(0);
    // Lazy initializer: reads localStorage on the client (server renders the
    // palette closed, so there is nothing to hydrate against).
    const [history] = useState(loadHistory);
    const inputRef = useRef(null);
    const listRef = useRef(null);

    // Reset query/selection each time the palette opens. State is adjusted
    // during render (the React pattern for prop-driven resets).
    const [prevOpen, setPrevOpen] = useState(open);
    if (prevOpen !== open) {
        setPrevOpen(open);
        if (open) {
            setQuery('');
            setSelected(0);
        }
    }

    // DOM side effects only: lock scroll, focus the input, keep focus inside
    useEffect(() => {
        if (!open) return;
        document.body.style.overflow = 'hidden';
        const app = document.querySelector('.app-container');
        const opener = document.activeElement;
        if (app) app.inert = true; // the page behind the palette is not focusable
        const t = setTimeout(() => inputRef.current?.focus(), 30);
        return () => {
            clearTimeout(t);
            document.body.style.overflow = '';
            if (app) app.inert = false;
            if (opener instanceof HTMLElement) opener.focus();
        };
    }, [open]);

    const entries = useMemo(() => {
        if (!query.trim()) {
            const histCmds = history
                .map((id) => (MODULE_IDS.includes(id) ? { id, isHistory: true } : null))
                .filter(Boolean);
            const rest = MODULE_IDS.filter((id) => !histCmds.some((h) => h.id === id)).map((id) => ({ id, isHistory: false }));
            return [...histCmds, ...rest];
        }
        const q = query.toLowerCase();
        return MODULE_IDS
            .map((id) => {
                const m = MODULES[id];
                const hay = `${m.label} ${m.keywords} ${m.section}`.toLowerCase();
                const score = m.label.toLowerCase().startsWith(q) ? 3
                    : m.label.toLowerCase().includes(q) ? 2
                    : hay.includes(q) ? 1 : 0;
                return { id, score, isHistory: false };
            })
            .filter((e) => e.score > 0)
            .sort((a, b) => b.score - a.score)
            .map(({ id, isHistory }) => ({ id, isHistory }));
    }, [query, history]);

    const run = useCallback((id) => {
        const h = loadHistory().filter((x) => x !== id);
        h.unshift(id);
        saveHistory(h);
        onClose();
        router.push(`/admin/${id}`);
    }, [onClose, router]);

    const move = useCallback((dir) => {
        if (!entries.length) return;
        setSelected((s) => (s + dir + entries.length) % entries.length);
    }, [entries]);

    useEffect(() => {
        if (!open) return;
        const onKey = (e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
            else if (e.key === 'Enter') { e.preventDefault(); if (entries[selected]) run(entries[selected].id); }
            else if (e.key === 'Escape') { e.preventDefault(); onClose(); }
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [open, entries, selected, run, onClose, move]);

    useEffect(() => {
        listRef.current?.querySelectorAll('.cp-item')[selected]?.scrollIntoView({ block: 'nearest' });
    }, [selected, entries]);

    // group entries for display when no query: "Recent" + sections
    let groups = null;
    if (!query.trim() && entries.length) {
        const hist = entries.filter((e) => e.isHistory);
        const rest = entries.filter((e) => !e.isHistory);
        const bySection = new Map();
        rest.forEach((e) => {
            const s = MODULES[e.id].section;
            if (!bySection.has(s)) bySection.set(s, []);
            bySection.get(s).push(e);
        });
        groups = [];
        if (hist.length) groups.push({ title: 'Recent', items: hist });
        for (const [section, items] of bySection) groups.push({ title: section, items });
    }

    const Highlight = ({ text }) => {
        if (!query) return <>{text}</>;
        const idx = text.toLowerCase().indexOf(query.toLowerCase());
        if (idx === -1) return <>{text}</>;
        return (
            <>
                {text.slice(0, idx)}
                <mark>{text.slice(idx, idx + query.length)}</mark>
                {text.slice(idx + query.length)}
            </>
        );
    };

    if (!open) return null;

    return (
        <div className="command-palette" data-open="true" role="dialog" aria-modal="true" aria-label="Command palette"
            onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div className="cp-dialog">
                <div className="cp-input-row">
                    <Ic name="search" width={18} height={18} />
                    <input
                        ref={inputRef}
                        type="text"
                        className="cp-input"
                        placeholder="Search modules…"
                        aria-label="Search modules"
                        autoComplete="off"
                        spellCheck={false}
                        value={query}
                        onChange={(e) => { setQuery(e.target.value.trim()); setSelected(0); }}
                    />
                    <span className="cp-kbd">esc</span>
                </div>
                <div className="cp-results" role="listbox" aria-label="Results" ref={listRef}>
                    {!entries.length ? (
                        <div className="cp-empty">No results for &ldquo;{query}&rdquo;</div>
                    ) : groups ? (
                        groups.map((g) => (
                            <div key={g.title}>
                                <div className="cp-section-title">{g.title}</div>
                                {g.items.map((e, i) => (
                                    <PaletteItem key={e.id} entry={e} index={entries.indexOf(e)} selected={selected} onSelect={setSelected} onRun={run} Highlight={Highlight} />
                                ))}
                            </div>
                        ))
                    ) : (
                        entries.map((e, i) => (
                            <PaletteItem key={e.id} entry={e} index={i} selected={selected} onSelect={setSelected} onRun={run} Highlight={Highlight} />
                        ))
                    )}
                </div>
                <div className="cp-footer">
                    <span><span className="cp-kbd">↑↓</span> navigate</span>
                    <span><span className="cp-kbd">↵</span> open</span>
                    <span><span className="cp-kbd">esc</span> close</span>
                </div>
            </div>
        </div>
    );
}

function PaletteItem({ entry, index, selected, onSelect, onRun, Highlight }) {
    const m = MODULES[entry.id];
    return (
        <button
            type="button"
            className={`cp-item${index === selected ? ' selected' : ''}`}
            role="option"
            aria-selected={index === selected}
            data-id={entry.id}
            onClick={() => onRun(entry.id)}
            onMouseMove={() => { if (selected !== index) onSelect(index); }}
        >
            <span className="cp-item-icon">
                <Ic name={null} paths={NAV_ICONS[entry.id]} width={18} height={18} />
            </span>
            <span className="cp-item-label"><Highlight text={m.label} /></span>
            <span className="cp-item-hint">{m.section}</span>
        </button>
    );
}

export default CommandPalette;
