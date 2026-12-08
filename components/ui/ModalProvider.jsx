'use client';

// Modal system — React port of components/modal.js (form / confirm / detail).
// Exposed through ModalContext so any view can call useModal().form({...})
// with the same API shape as the original Modal.form / Modal.confirm /
// Modal.detail, minus the DOM plumbing.
//
// Modals stack (issue #6): opening a new modal while one is open pushes it
// on top of the stack instead of replacing the parent. Each level gets its
// own overlay (backdrop click closes that level only), ascending z-index,
// and ESC closes the top modal first. Parents stay mounted but dimmed
// (.modal-overlay.under) until the stack unwinds.

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import Ic from './Ic';

const ModalContext = createContext(null);

let modalSeq = 0;

/**
 * A modal descriptor:
 *   { type: 'form'|'confirm'|'detail', title, wide, body (ReactNode),
 *     footer (ReactNode), onMount, stack: true|false }
 * The provider renders a stack: modal.open() pushes (nested) unless the
 * spec passes stack: false, which replaces the whole stack (legacy
 * single-modal behavior used by non-nested flows).
 */
export function ModalProvider({ children }) {
    const [stack, setStack] = useState([]);
    const lastFocused = useRef([]);

    const open = useCallback((spec) => {
        // replaceTop: swap the top modal in place (refresh after a mutation)
        // without touching deeper levels — used by nested detail flows.
        if (spec.replaceTop) {
            setStack((s) => (s.length
                ? [...s.slice(0, -1), { ...spec, key: ++modalSeq }]
                : [{ ...spec, key: ++modalSeq }]));
            return;
        }
        const nested = spec.stack !== false && typeof document !== 'undefined';
        if (nested) {
            // push on top of whatever is open (popup-on-popup)
            lastFocused.current.push(document.activeElement);
            setStack((s) => [...s, { ...spec, key: ++modalSeq }]);
        } else {
            // replace the stack (legacy single-modal behavior)
            lastFocused.current = [typeof document !== 'undefined' ? document.activeElement : null];
            setStack([{ ...spec, key: ++modalSeq }]);
        }
    }, []);

    /** Close the top modal only. `all: true` (or no spec) unwinds everything. */
    const close = useCallback((opts) => {
        const unwindAll = !opts || opts.all || typeof opts === 'object' === false;
        setStack((s) => {
            if (s.length <= 1) return [];
            return unwindAll ? [] : s.slice(0, -1);
        });
        // restore focus to the element that opened this level
        const el = unwindAll ? lastFocused.current[0] : lastFocused.current.pop();
        if (el && document.contains(el)) setTimeout(() => el.focus?.(), 0);
        else if (!unwindAll) lastFocused.current.pop();
    }, []);

    const api = {
        open,
        close,
        /** How many modals are currently open. */
        depth: stack.length,
        form: ({ title, children, submitLabel = 'Save', cancelLabel = 'Cancel', wide, onSubmit, stack: nested = true, replaceTop }) =>
            open({ type: 'form', title, wide, children, submitLabel, cancelLabel, onSubmit, stack: nested, replaceTop }),
        confirm: ({ title = 'Are you sure?', message, confirmLabel = 'Confirm', danger, onConfirm, onCancel, stack: nested = true, replaceTop }) =>
            open({ type: 'confirm', title, message, confirmLabel, danger, onConfirm, onCancel, stack: nested, replaceTop }),
        detail: ({ title, content, actions = [], wide, stack: nested = true, replaceTop }) =>
            open({ type: 'detail', title, content, actions, wide, stack: nested, replaceTop }),
    };

    // body scroll lock while any modal is open (original: body.modal-open)
    useEffect(() => {
        if (!stack.length) return;
        document.body.classList.add('modal-open');
        return () => document.body.classList.remove('modal-open');
    }, [stack.length === 0]);

    return (
        <ModalContext.Provider value={api}>
            {children}
            {stack.map((spec, i) => (
                <ModalDialog
                    key={spec.key}
                    spec={spec}
                    level={i}
                    top={i === stack.length - 1}
                    onClose={() => close({ all: false })}
                    onCloseAll={() => close({ all: true })}
                />
            ))}
        </ModalContext.Provider>
    );
}

export function useModal() {
    return useContext(ModalContext);
}

function ModalDialog({ spec, level, top, onClose, onCloseAll }) {
    const overlayRef = useRef(null);
    const modalRef = useRef(null);
    const [visible, setVisible] = useState(false);

    // animate in on mount
    useEffect(() => {
        const raf = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(raf);
    }, []);

    // dim/undim transition when a nested modal opens above or closes
    useEffect(() => {
        if (!top) setVisible(true);
    }, [top]);

    // initial focus: first field, else close button
    useEffect(() => {
        if (!top) return; // only the top modal holds focus
        const t = setTimeout(() => {
            const root = modalRef.current;
            if (!root) return;
            (root.querySelector('input, select, textarea') || root.querySelector('.modal-close'))?.focus();
        }, 60);
        return () => clearTimeout(t);
    }, [top]);

    // ESC + focus trap — only the TOP modal listens; ESC closes it first
    useEffect(() => {
        if (!top) return;
        const onKey = (e) => {
            if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); return; }
            if (e.key !== 'Tab') return;
            const root = modalRef.current;
            if (!root) return;
            const items = [...root.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
                .filter((el) => !el.disabled && el.offsetParent !== null);
            if (!items.length) return;
            const first = items[0];
            const last = items[items.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        };
        document.addEventListener('keydown', onKey, true); // capture: top modal wins
        return () => document.removeEventListener('keydown', onKey, true);
    }, [top, onClose]);

    const submit = (e) => {
        e.preventDefault();
        if (spec.type === 'form' && spec.onSubmit) {
            const ok = spec.onSubmit();
            if (ok === false) return; // validation failed — keep open
        }
        onClose();
    };

    const footer = (() => {
        if (spec.type === 'form') {
            return (
                <>
                    <button type="button" className="btn btn-secondary" onClick={onClose}>{spec.cancelLabel}</button>
                    <button type="submit" form="modal-form" className="btn btn-primary">{spec.submitLabel}</button>
                </>
            );
        }
        if (spec.type === 'confirm') {
            return (
                <>
                    <button type="button" className="btn btn-secondary" onClick={() => { onClose(); spec.onCancel?.(); }}>Cancel</button>
                    <button
                        type="button"
                        autoFocus
                        className={`btn ${spec.danger ? 'btn-danger' : 'btn-primary'}`}
                        onClick={() => { onClose(); spec.onConfirm?.(); }}
                    >
                        {spec.confirmLabel}
                    </button>
                </>
            );
        }
        // detail: actions + close
        return (
            <>
                {spec.actions?.map((a, i) => (
                    <button
                        key={i}
                        type="button"
                        className={`btn ${a.danger ? 'btn-danger' : a.primary ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => {
                            // keepParent: run without closing (for "open nested modal" actions)
                            if (a.keepOpen) { a.onClick?.(); return; }
                            onClose();
                            a.onClick?.();
                        }}
                    >
                        {a.label}
                    </button>
                ))}
                <button type="button" className="btn btn-secondary" onClick={onClose}>Close</button>
            </>
        );
    })();

    // non-top modals: inert (pointer-events none, dimmed by CSS)
    return (
        <div
            ref={overlayRef}
            className={`modal-overlay${visible ? ' open' : ''}${top ? '' : ' under'}`}
            style={{ zIndex: 1000 + level * 10 }}
            aria-hidden={!top || undefined}
            onMouseDown={top ? (e) => { if (e.target === overlayRef.current) onClose(); } : undefined}
        >
            <div className={`modal${spec.wide ? ' modal-wide' : ''}`} role="dialog" aria-modal={top ? 'true' : undefined} aria-label={spec.title} ref={modalRef}>
                <header className="modal-header">
                    <h2 className="modal-title">{spec.title}</h2>
                    <button className="modal-close" type="button" aria-label="Close dialog" onClick={top ? onClose : onCloseAll} tabIndex={top ? 0 : -1}>
                        <Ic name="close" width={18} height={18} />
                    </button>
                </header>
                <div className="modal-body">
                    {spec.type === 'confirm' ? (
                        <p className="confirm-message">{spec.message}</p>
                    ) : spec.type === 'detail' ? (
                        <div className="modal-detail">{spec.content}</div>
                    ) : (
                        <form id="modal-form" noValidate onSubmit={submit}>{spec.children}</form>
                    )}
                </div>
                <footer className="modal-footer">{footer}</footer>
            </div>
        </div>
    );
}
