'use client';

// NotificationsPanel — React port of components/notifications.js.
// Derives items from the live store (overdue invoices, pending leave,
// unassigned tickets); read-state persists in localStorage.

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCollection } from '@/lib/store';
import { timeAgo } from '@/lib/format';

const READ_KEY = 'ektazept:notif-read';

function loadRead() {
    try { return new Set(JSON.parse(localStorage.getItem(READ_KEY)) || []); } catch { return new Set(); }
}
function saveRead(set) {
    try { localStorage.setItem(READ_KEY, JSON.stringify([...set])); } catch { /* private mode */ }
}

export function NotificationsPanel({ open, onClose }) {
    const router = useRouter();
    const invoices = useCollection('invoices');
    const leaveRequests = useCollection('leaveRequests');
    const tickets = useCollection('tickets');
    const [readSet, setReadSet] = useState(null);
    const panelRef = useRef(null);

    useEffect(() => { setReadSet(loadRead()); }, []);

    useEffect(() => {
        if (!open) return;
        const onDown = (e) => {
            if (!panelRef.current?.contains(e.target) && !e.target.closest?.('#notifBtn')) onClose();
        };
        const onEsc = (e) => { if (e.key === 'Escape') onClose(); };
        document.addEventListener('mousedown', onDown);
        document.addEventListener('keydown', onEsc);
        return () => {
            document.removeEventListener('mousedown', onDown);
            document.removeEventListener('keydown', onEsc);
        };
    }, [open, onClose]);

    if (!open) return null;

    const items = [];
    invoices.filter((inv) => inv.status === 'Overdue').forEach((inv) => items.push({
        id: `inv-overdue-${inv.id}`, module: 'invoices',
        title: `Invoice ${inv.id} is overdue`,
        desc: `${inv.customer} · $${Number(inv.amount).toLocaleString('en-US')} was due ${inv.dueDate}`,
        time: inv.dueDate,
    }));
    leaveRequests.filter((lr) => lr.status === 'Pending').forEach((lr) => items.push({
        id: `leave-pending-${lr.id}`, module: 'leave',
        title: `Leave request from ${lr.employee}`,
        desc: `${lr.type} · ${lr.days} day${lr.days > 1 ? 's' : ''} starting ${lr.from} — awaiting approval`,
        time: lr.from,
    }));
    tickets.filter((t) => t.status === 'Open' && t.assignee === 'Unassigned').forEach((t) => items.push({
        id: `ticket-open-${t.id}`, module: 'tickets',
        title: `Unassigned ticket ${t.id}`,
        desc: t.subject,
        time: t.createdAt,
    }));

    const unread = items.filter((n) => !readSet?.has(n.id)).length;

    const markAll = () => {
        const next = new Set(readSet || []);
        items.forEach((n) => next.add(n.id));
        saveRead(next);
        setReadSet(next);
        onClose();
    };

    const openItem = (n) => {
        const next = new Set(readSet || []);
        next.add(n.id);
        saveRead(next);
        setReadSet(next);
        onClose();
        router.push(`/admin/${n.module}`);
    };

    return (
        <div className="notif-dropdown" role="menu" aria-label="Notifications" ref={panelRef}>
            <div className="notif-header">
                <span>
                    Notifications {unread ? <span className="notif-count">{unread} unread</span> : null}
                </span>
                {unread ? <button type="button" className="notif-mark-all" onClick={markAll}>Mark all read</button> : null}
            </div>
            <div className="notif-list">
                {!items.length ? (
                    <div className="notif-empty">You&rsquo;re all caught up 🎉</div>
                ) : items.map((n) => {
                    const isRead = readSet?.has(n.id);
                    return (
                        <div
                            key={n.id}
                            className={`notif-item ${isRead ? 'read' : 'unread'}`}
                            role="menuitem"
                            tabIndex={0}
                            onClick={() => openItem(n)}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openItem(n); } }}
                        >
                            <span className="notif-dot" />
                            <div className="notif-body">
                                <div className="notif-title">{n.title}</div>
                                <div className="notif-desc">{n.desc}</div>
                                <div className="notif-time">{timeAgo(n.time)}</div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

/** Floating bell + badge. Badge count derives from the store. */
export function NotificationBell({ onToggle, open }) {
    const invoices = useCollection('invoices');
    const leaveRequests = useCollection('leaveRequests');
    const tickets = useCollection('tickets');
    const [readSet, setReadSet] = useState(null);

    useEffect(() => {
        setReadSet(loadRead());
        const t = setInterval(() => setReadSet(loadRead()), 2000); // cheap poll for external changes
        return () => clearInterval(t);
    }, []);

    const count = (() => {
        if (!readSet) return 0;
        const ids = [
            ...invoices.filter((i) => i.status === 'Overdue').map((i) => `inv-overdue-${i.id}`),
            ...leaveRequests.filter((l) => l.status === 'Pending').map((l) => `leave-pending-${l.id}`),
            ...tickets.filter((t) => t.status === 'Open' && t.assignee === 'Unassigned').map((t) => `ticket-open-${t.id}`),
        ];
        return ids.filter((id) => !readSet.has(id)).length;
    })();

    return (
        <button className="floating-btn" id="notifBtn" aria-label="Notifications"
            title={count > 0 ? `${count} unread notification${count > 1 ? 's' : ''}` : 'Notifications'}
            onClick={(e) => { e.stopPropagation(); onToggle(); }}>
            <Ic name="bell" width={18} height={18} />
            <span className={`notification-badge${count === 0 ? ' hidden' : ''}`} id="notifBadge" />
        </button>
    );
}

import Ic from '@/components/ui/Ic';
