// Floating notifications — badge + dropdown derived from real demo data
// Usage: import Notifications from './components/notifications.js';
//        Notifications.mount();

import Storage from '../utils/storage.js';

const READ_KEY = 'ektazept:notif-read';

function loadRead() {
    try { return new Set(JSON.parse(localStorage.getItem(READ_KEY)) || []); } catch { return new Set(); }
}

function saveRead(set) {
    try { localStorage.setItem(READ_KEY, JSON.stringify([...set])); } catch { /* private mode */ }
}

function timeAgo(dateStr) {
    const then = new Date(dateStr).getTime();
    if (isNaN(then)) return '';
    const days = Math.floor((Date.now() - then) / 86400000);
    if (days <= 0) return 'today';
    if (days === 1) return 'yesterday';
    if (days < 30) return `${days}d ago`;
    return new Date(then).toLocaleDateString();
}

/** Collect notifications from live storage — each has a stable id so read-state persists. */
function collect() {
    const items = [];

    Storage.load('invoices')
        .filter(inv => inv.status === 'Overdue')
        .forEach(inv => items.push({
            id: `inv-overdue-${inv.id}`,
            module: 'invoices',
            title: `Invoice ${inv.id} is overdue`,
            desc: `${inv.customer} · $${Number(inv.amount).toLocaleString()} was due ${inv.dueDate}`,
            time: inv.dueDate,
        }));

    Storage.load('leaveRequests')
        .filter(lr => lr.status === 'Pending')
        .forEach(lr => items.push({
            id: `leave-pending-${lr.id}`,
            module: 'leave',
            title: `Leave request from ${lr.employee}`,
            desc: `${lr.type} · ${lr.days} day${lr.days > 1 ? 's' : ''} starting ${lr.from} — awaiting approval`,
            time: lr.from,
        }));

    Storage.load('tickets')
        .filter(t => t.status === 'Open' && t.assignee === 'Unassigned')
        .forEach(t => items.push({
            id: `ticket-open-${t.id}`,
            module: 'tickets',
            title: `Unassigned ticket ${t.id}`,
            desc: t.subject,
            time: t.createdAt,
        }));

    return items;
}

const Notifications = {
    btn: null,
    badge: null,
    dropdown: null,
    readSet: null,

    mount() {
        this.btn = document.getElementById('notifBtn');
        this.badge = document.getElementById('notifBadge');
        if (!this.btn || !this.badge) return;
        this.readSet = loadRead();

        this.btn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.dropdown ? this.close() : this.open();
        });

        // Close on outside click / Escape
        document.addEventListener('click', (e) => {
            if (this.dropdown && !this.dropdown.contains(e.target) && e.target !== this.btn) {
                this.close();
            }
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.dropdown) this.close();
        });

        this.updateBadge();
    },

    /** Re-derive items and refresh the badge (call after data changes / module load). */
    refresh() {
        if (!this.btn) this.mount();
        this.updateBadge();
    },

    updateBadge() {
        if (!this.badge) return;
        const unread = collect().filter(n => !this.readSet.has(n.id)).length;
        this.badge.classList.toggle('hidden', unread === 0);
        this.btn.title = unread > 0 ? `${unread} unread notification${unread > 1 ? 's' : ''}` : 'Notifications';
    },

    open() {
        this.close(true);
        const items = collect();
        const dd = document.createElement('div');
        dd.className = 'notif-dropdown';
        dd.setAttribute('role', 'menu');
        dd.setAttribute('aria-label', 'Notifications');

        const unreadCount = items.filter(n => !this.readSet.has(n.id)).length;
        dd.innerHTML = `
            <div class="notif-header">
                <span>Notifications ${unreadCount ? `<span class="notif-count">${unreadCount} unread</span>` : ''}</span>
                ${unreadCount ? '<button type="button" class="notif-mark-all">Mark all read</button>' : ''}
            </div>
            <div class="notif-list">
                ${items.length === 0
                    ? '<div class="notif-empty">You’re all caught up 🎉</div>'
                    : items.map(n => `
                        <div class="notif-item ${this.readSet.has(n.id) ? 'read' : 'unread'}" data-module="${n.module}" role="menuitem" tabindex="0">
                            <span class="notif-dot"></span>
                            <div class="notif-body">
                                <div class="notif-title">${n.title}</div>
                                <div class="notif-desc">${n.desc}</div>
                                <div class="notif-time">${timeAgo(n.time)}</div>
                            </div>
                        </div>
                    `).join('')}
            </div>
        `;
        document.body.appendChild(dd);
        this.dropdown = dd;

        dd.querySelector('.notif-mark-all')?.addEventListener('click', () => {
            items.forEach(n => this.readSet.add(n.id));
            saveRead(this.readSet);
            this.updateBadge();
            this.close();
        });

        dd.querySelectorAll('.notif-item').forEach(el => {
            const openIt = () => {
                const id = items.find(n => n.module === el.dataset.module)?.id;
                if (id) { this.readSet.add(id); saveRead(this.readSet); this.updateBadge(); }
                this.close();
                window.erpApp?.navigate(el.dataset.module);
            };
            el.addEventListener('click', openIt);
            el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openIt(); } });
        });
    },

    close(silent) {
        this.dropdown?.remove();
        this.dropdown = null;
    },
};

export default Notifications;
