'use client';

// Modal system — React port of components/modal.js (form / confirm / detail).
// Exposed through ModalContext so any view can call useModal().form({...})
// with the same API shape as the original Modal.form / Modal.confirm /
// Modal.detail, minus the DOM plumbing.

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import Ic from './Ic';

const ModalContext = createContext(null);

let modalSeq = 0;

/**
 * A modal descriptor:
 *   { type: 'form'|'confirm'|'detail', title, wide, body (ReactNode),
 *     footer (ReactNode), onMount }
 * The provider renders a stack of one (opening a new one replaces the old,
 * matching the original's activeModal behavior).
 */
export function ModalProvider({ children }) {
    const [modal, setModal] = useState(null);
    const lastFocused = useRef(null);

    const open = useCallback((spec) => {
        lastFocused.current = typeof document !== 'undefined' ? document.activeElement : null;
        setModal({ ...spec, key: ++modalSeq });
    }, []);

    const close = useCallback(() => {
        setModal(null);
        // restore focus like the original
        setTimeout(() => lastFocused.current?.focus?.(), 0);
    }, []);

    const api = {
        open,
        close,
        form: ({ title, children, submitLabel = 'Save', cancelLabel = 'Cancel', wide, onSubmit }) =>
            open({ type: 'form', title, wide, children, submitLabel, cancelLabel, onSubmit }),
        confirm: ({ title = 'Are you sure?', message, confirmLabel = 'Confirm', danger, onConfirm, onCancel }) =>
            open({ type: 'confirm', title, message, confirmLabel, danger, onConfirm, onCancel }),
        detail: ({ title, content, actions = [], wide }) =>
            open({ type: 'detail', title, content, actions, wide }),
    };

    // body scroll lock while a modal is open (original: body.modal-open)
    useEffect(() => {
        if (!modal) return;
        document.body.classList.add('modal-open');
        return () => document.body.classList.remove('modal-open');
    }, [modal]);

    return (
        <ModalContext.Provider value={api}>
            {children}
            {modal ? <ModalDialog spec={modal} onClose={close} /> : null}
        </ModalContext.Provider>
    );
}

export function useModal() {
    return useContext(ModalContext);
}

function ModalDialog({ spec, onClose }) {
    const overlayRef = useRef(null);
    const modalRef = useRef(null);
    const [visible, setVisible] = useState(false);

    // animate in on mount
    useEffect(() => {
        const raf = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(raf);
    }, []);

    // initial focus: first field, else close button
    useEffect(() => {
        const t = setTimeout(() => {
            const root = modalRef.current;
            if (!root) return;
            (root.querySelector('input, select, textarea') || root.querySelector('.modal-close'))?.focus();
        }, 60);
        return () => clearTimeout(t);
    }, []);

    // ESC + focus trap
    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') { e.preventDefault(); onClose(); return; }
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
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onClose]);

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
                        onClick={() => { onClose(); a.onClick?.(); }}
                    >
                        {a.label}
                    </button>
                ))}
                <button type="button" className="btn btn-secondary" onClick={onClose}>Close</button>
            </>
        );
    })();

    return (
        <div
            ref={overlayRef}
            className={`modal-overlay${visible ? ' open' : ''}`}
            onMouseDown={(e) => { if (e.target === overlayRef.current) onClose(); }}
        >
            <div className={`modal${spec.wide ? ' modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={spec.title} ref={modalRef}>
                <header className="modal-header">
                    <h2 className="modal-title">{spec.title}</h2>
                    <button className="modal-close" type="button" aria-label="Close dialog" onClick={onClose}>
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
