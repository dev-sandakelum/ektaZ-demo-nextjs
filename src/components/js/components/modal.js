// Modal — form / confirm / detail variants, focus trap, ESC + backdrop close
let activeModal = null;

function esc(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function build({ title, body, footer, type = 'form', wide = false }) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
        <div class="modal ${wide ? 'modal-wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
            <header class="modal-header">
                <h2 class="modal-title">${esc(title)}</h2>
                <button class="modal-close" type="button" aria-label="Close dialog">
                    <svg viewBox="0 0 24 24"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                </button>
            </header>
            <div class="modal-body">${body}</div>
            ${footer ? `<footer class="modal-footer">${footer}</footer>` : ''}
        </div>
    `;
    return overlay;
}

function openModal({ title, body, footer, type = 'form', wide = false, onMount }) {
    if (activeModal) close();
    const overlay = build({ title, body, footer, type, wide });
    document.body.appendChild(overlay);
    document.body.classList.add('modal-open');
    activeModal = overlay;

    // Animate in
    requestAnimationFrame(() => overlay.classList.add('open'));

    // Close triggers
    overlay.querySelector('.modal-close').addEventListener('click', () => close());
    overlay.addEventListener('mousedown', (e) => {
        if (e.target === overlay) close();
    });

    // Focus trap + ESC
    const focusables = () => overlay.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    overlay.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { e.preventDefault(); close(); return; }
        if (e.key === 'Tab') {
            const items = [...focusables()].filter(el => !el.disabled && el.offsetParent !== null);
            if (!items.length) return;
            const first = items[0];
            const last = items[items.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
    });

    // Restore focus to previously focused element on close
    const previouslyFocused = document.activeElement;

    if (onMount) onMount(overlay);

    // Initial focus: first field, else first focusable
    const firstField = overlay.querySelector('input, select, textarea');
    setTimeout(() => (firstField || overlay.querySelector('.modal-close')).focus(), 60);

    const onClose = () => previouslyFocused?.focus?.();
    return { overlay, close: () => { close(); onClose(); } };
}

function close() {
    const overlay = activeModal;
    if (!overlay) return;
    activeModal = null;
    overlay.classList.remove('open');
    overlay.addEventListener('transitionend', () => {
        overlay.remove();
        if (!document.querySelector('.modal-overlay')) document.body.classList.remove('modal-open');
    }, { once: true });
    setTimeout(() => {
        overlay.remove();
        if (!document.querySelector('.modal-overlay')) document.body.classList.remove('modal-open');
    }, 350);
}

const BTN_PRIMARY = 'btn btn-primary';
const BTN_SECONDARY = 'btn btn-secondary';
const BTN_DANGER = 'btn btn-danger';

const Modal = {
    open: openModal,
    close,

    /** Form modal: fields = HTML string; onSubmit receives the <form>. */
    form({ title, fields, submitLabel = 'Save', cancelLabel = 'Cancel', onSubmit, wide = false, onMount }) {
        const footer = `
            <button type="button" class="${BTN_SECONDARY}" data-modal-cancel>${esc(cancelLabel)}</button>
            <button type="submit" class="${BTN_PRIMARY}" form="modal-form">${esc(submitLabel)}</button>
        `;
        const body = `<form id="modal-form" novalidate>${fields}</form>`;
        const { overlay } = openModal({
            title, body, footer, type: 'form', wide,
            onMount: (root) => {
                if (onMount) onMount(root);
                root.querySelector('[data-modal-cancel]').addEventListener('click', () => close());
                const form = root.querySelector('#modal-form');
                form.addEventListener('submit', (e) => {
                    e.preventDefault();
                    const ok = onSubmit?.(form, root);
                    if (ok !== false) close();
                });
            },
        });
        return overlay;
    },

    /** Confirmation modal for destructive or important actions. */
    confirm({ title = 'Are you sure?', message, confirmLabel = 'Confirm', danger = false, onConfirm, onCancel }) {
        const footer = `
            <button type="button" class="${BTN_SECONDARY}" data-modal-cancel>Cancel</button>
            <button type="button" class="${danger ? BTN_DANGER : BTN_PRIMARY}" data-modal-confirm>${esc(confirmLabel)}</button>
        `;
        const body = `<p class="confirm-message">${esc(message)}</p>`;
        openModal({
            title, body, footer, type: 'confirm',
            onMount: (root) => {
                root.querySelector('[data-modal-cancel]').addEventListener('click', () => { close(); onCancel?.(); });
                root.querySelector('[data-modal-confirm]').addEventListener('click', () => { close(); onConfirm?.(); });
                const confirmBtn = root.querySelector('[data-modal-confirm]');
                setTimeout(() => confirmBtn.focus(), 60);
            },
        });
    },

    /** Detail modal: read-only content, optional extra footer buttons. */
    detail({ title, content, actions = [], wide = false, onMount }) {
        const footer = actions.length
            ? actions.map((a, i) => `<button type="button" class="${a.danger ? BTN_DANGER : (a.primary ? BTN_PRIMARY : BTN_SECONDARY)}" data-action="${i}">${esc(a.label)}</button>`).join('') +
              `<button type="button" class="${BTN_SECONDARY}" data-modal-cancel>Close</button>`
            : `<button type="button" class="${BTN_SECONDARY}" data-modal-cancel>Close</button>`;
        openModal({
            title, body: `<div class="modal-detail">${content}</div>`, footer, type: 'detail', wide,
            onMount: (root) => {
                if (onMount) onMount(root);
                root.querySelector('[data-modal-cancel]')?.addEventListener('click', () => close());
                actions.forEach((a, i) => {
                    root.querySelector(`[data-action="${i}"]`)?.addEventListener('click', () => { close(); a.onClick?.(); });
                });
            },
        });
    },
};

export { Modal, esc };
export default Modal;
