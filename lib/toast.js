// Toast emitter — a tiny pub/sub so any component (or lib code) can raise
// toasts without prop drilling. ToastHost (in the admin layout) renders them.

let seq = 0;
const listeners = new Set();

export function onToast(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
}

export function show(message, type = 'info', opts = {}) {
    const toast = { id: ++seq, message, type, duration: opts.duration ?? 4000 };
    listeners.forEach((fn) => fn(toast));
}

export const Toast = {
    success: (msg, opts) => show(msg, 'success', opts),
    error: (msg, opts) => show(msg, 'error', opts),
    warning: (msg, opts) => show(msg, 'warning', opts),
    info: (msg, opts) => show(msg, 'info', opts),
};

export default Toast;
