'use client';

// ToastHost — renders the top-right toast stack. Any code can raise toasts
// through lib/toast (Toast.success(...)), matching the original API.

import { useEffect, useState } from 'react';
import { onToast } from '@/lib/toast';
import Ic from './Ic';

const ICONS = { success: 'check', error: 'close', warning: 'warn', info: 'info' };

export function ToastHost() {
    const [toasts, setToasts] = useState([]);

    useEffect(() => {
        const off = onToast((t) => {
            setToasts((list) => [...list, t]);
            if (t.duration > 0) {
                setTimeout(() => {
                    setToasts((list) => list.map((x) => (x.id === t.id ? { ...x, leaving: true } : x)));
                    setTimeout(() => setToasts((list) => list.filter((x) => x.id !== t.id)), 400);
                }, t.duration);
            }
        });
        return off;
    }, []);

    const dismiss = (id) => setToasts((list) => list.filter((t) => t.id !== id));

    return (
        <div className="toast-stack" role="status" aria-live="polite">
            {toasts.map((t) => (
                <div key={t.id} className={`toast toast-${t.type}${t.leaving ? ' leaving' : ''}`}>
                    <span className="toast-icon"><Ic name={ICONS[t.type] || 'info'} width={16} height={16} /></span>
                    <span className="toast-text">{t.message}</span>
                    <button className="toast-close" aria-label="Dismiss notification" onClick={() => dismiss(t.id)}>
                        <Ic name="close" width={14} height={14} />
                    </button>
                </div>
            ))}
        </div>
    );
}

export default ToastHost;
