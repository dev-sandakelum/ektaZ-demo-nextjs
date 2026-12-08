// Toast notifications — top-right stack, auto-dismiss, dismiss button
const TOAST_ICONS = {
    success: '<svg viewBox="0 0 24 24"><path d="m5 13 4 4L19 7"/></svg>',
    error: '<svg viewBox="0 0 24 24"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
    warning: '<svg viewBox="0 0 24 24"><path d="M10.3 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.7 3.86a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>',
    info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8h.01"/><path d="M12 12v4"/></svg>',
};

const TOAST_ARIA = { success: 'Success', error: 'Error', warning: 'Warning', info: 'Info' };

function ensureContainer() {
    let c = document.querySelector('.toast-stack');
    if (!c) {
        c = document.createElement('div');
        c.className = 'toast-stack';
        c.setAttribute('role', 'status');
        c.setAttribute('aria-live', 'polite');
        document.body.appendChild(c);
    }
    return c;
}

function show(message, type = 'info', { duration = 4000, actionLabel = null, onAction = null } = {}) {
    const container = ensureContainer();
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    const icon = document.createElement('span');
    icon.className = 'toast-icon';
    icon.innerHTML = TOAST_ICONS[type] || TOAST_ICONS.info;

    const text = document.createElement('span');
    text.className = 'toast-text';
    text.textContent = message;

    toast.appendChild(icon);
    toast.appendChild(text);

    if (actionLabel && typeof onAction === 'function') {
        const action = document.createElement('button');
        action.className = 'toast-action';
        action.textContent = actionLabel;
        action.addEventListener('click', () => { dismiss(); onAction(); });
        toast.appendChild(action);
    }

    const close = document.createElement('button');
    close.className = 'toast-close';
    close.setAttribute('aria-label', 'Dismiss notification');
    close.innerHTML = '<svg viewBox="0 0 24 24"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
    close.addEventListener('click', () => dismiss());
    toast.appendChild(close);

    container.appendChild(toast);

    let timer = null;
    if (duration > 0) timer = setTimeout(() => dismiss(), duration);

    function dismiss() {
        if (timer) clearTimeout(timer);
        if (!toast.isConnected) return;
        toast.classList.add('leaving');
        toast.addEventListener('transitionend', () => toast.remove(), { once: true });
        setTimeout(() => toast.remove(), 400); // fallback
    }

    return dismiss;
}

export const Toast = {
    success: (msg, opts) => show(msg, 'success', opts),
    error: (msg, opts) => show(msg, 'error', opts),
    warning: (msg, opts) => show(msg, 'warning', opts),
    info: (msg, opts) => show(msg, 'info', opts),
};

export default Toast;
