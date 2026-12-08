// Command palette (Ctrl+K) — global search + module navigation
// Usage: import CommandPalette from './components/command-palette.js';
//        CommandPalette.mount();  // once, after DOM ready

const HISTORY_KEY = 'ektazept:cp-history';
const MAX_HISTORY = 5;

const MODULE_COMMANDS = [
    { id: 'dashboard', label: 'Dashboard', keywords: 'overview home kpi metrics', section: 'Overview' },
    { id: 'analytics', label: 'Analytics', keywords: 'charts insights trends', section: 'Overview' },
    { id: 'crm', label: 'CRM', keywords: 'customers accounts', section: 'Sales & CRM' },
    { id: 'leads', label: 'Leads', keywords: 'prospects scoring pipeline', section: 'Sales & CRM' },
    { id: 'sales', label: 'Sales', keywords: 'deals opportunities revenue', section: 'Sales & CRM' },
    { id: 'marketing', label: 'Marketing', keywords: 'campaigns ads email', section: 'Sales & CRM' },
    { id: 'orders', label: 'Orders', keywords: 'fulfillment purchase', section: 'Operations' },
    { id: 'inventory', label: 'Inventory', keywords: 'stock warehouse items', section: 'Operations' },
    { id: 'purchasing', label: 'Purchasing', keywords: 'suppliers procurement po', section: 'Operations' },
    { id: 'accounting', label: 'Accounting', keywords: 'ledger finance books', section: 'Finance' },
    { id: 'invoices', label: 'Invoices', keywords: 'billing receivables', section: 'Finance' },
    { id: 'payments', label: 'Payments', keywords: 'transactions gateway', section: 'Finance' },
    { id: 'projects', label: 'Projects', keywords: 'planning milestones', section: 'Projects' },
    { id: 'tasks', label: 'Tasks', keywords: 'todos kanban work', section: 'Projects' },
    { id: 'calendar', label: 'Calendar', keywords: 'events schedule meetings', section: 'Projects' },
    { id: 'employees', label: 'Employees', keywords: 'staff hr people team', section: 'Human Resources' },
    { id: 'attendance', label: 'Attendance', keywords: 'time clock shifts', section: 'Human Resources' },
    { id: 'payroll', label: 'Payroll', keywords: 'salary wages taxes', section: 'Human Resources' },
    { id: 'leave', label: 'Leave', keywords: 'vacation time off pto', section: 'Human Resources' },
    { id: 'subscriptions', label: 'Subscriptions', keywords: 'recurring billing saas', section: 'SaaS' },
    { id: 'plans', label: 'Plans', keywords: 'pricing tiers packages', section: 'SaaS' },
    { id: 'tickets', label: 'Tickets', keywords: 'support issues helpdesk', section: 'Support' },
    { id: 'knowledge', label: 'Knowledge base', keywords: 'docs articles faq', section: 'Support' },
    { id: 'reports', label: 'Reports', keywords: 'bi exports data', section: 'Reports' },
    { id: 'organization', label: 'Organization', keywords: 'company profile departments locations', section: 'System' },
    { id: 'settings', label: 'Settings', keywords: 'config preferences api keys', section: 'System' },
    { id: 'help', label: 'Help & support', keywords: 'documentation contact', section: 'Help' },
];

function loadHistory() {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; } catch { return []; }
}

function saveHistory(list) {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, MAX_HISTORY))); } catch { /* private mode */ }
}

function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Highlight matched substring with <mark>. */
function highlight(text, query) {
    const t = esc(text);
    if (!query) return t;
    const idx = text.toLowerCase().indexOf(query.toLowerCase());
    if (idx === -1) return t;
    return esc(text.slice(0, idx)) +
        `<mark>${esc(text.slice(idx, idx + query.length))}</mark>` +
        esc(text.slice(idx + query.length));
}

const CommandPalette = {
    root: null,
    input: null,
    resultsEl: null,
    items: [],          // currently rendered commands [{ id, label, run }]
    selected: 0,
    lastFocused: null,

    mount() {
        if (this.root) return;
        const root = document.createElement('div');
        root.className = 'command-palette';
        root.dataset.open = 'false';
        root.setAttribute('role', 'dialog');
        root.setAttribute('aria-modal', 'true');
        root.setAttribute('aria-label', 'Command palette');
        root.innerHTML = `
            <div class="cp-dialog" role="dialog" aria-label="Search modules">
                <div class="cp-input-row">
                    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
                    <input type="text" class="cp-input" placeholder="Search modules…" aria-label="Search modules" autocomplete="off" spellcheck="false">
                    <span class="cp-kbd">esc</span>
                </div>
                <div class="cp-results" role="listbox" aria-label="Results"></div>
                <div class="cp-footer">
                    <span><span class="cp-kbd">↑↓</span> navigate</span>
                    <span><span class="cp-kbd">↵</span> open</span>
                    <span><span class="cp-kbd">esc</span> close</span>
                </div>
            </div>
        `;
        document.body.appendChild(root);
        this.root = root;
        this.input = root.querySelector('.cp-input');
        this.resultsEl = root.querySelector('.cp-results');

        this.input.addEventListener('input', () => this.render(this.input.value.trim()));
        this.input.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); this.move(1); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); this.move(-1); }
            else if (e.key === 'Enter') { e.preventDefault(); this.runSelected(); }
            else if (e.key === 'Escape') { e.preventDefault(); this.close(); }
        });
        // Click on backdrop closes
        root.addEventListener('mousedown', (e) => {
            if (e.target === root) this.close();
        });
    },

    open() {
        this.mount();
        this.lastFocused = document.activeElement;
        this.root.dataset.open = 'true';
        this.input.value = '';
        this.render('');
        document.body.style.overflow = 'hidden';
        setTimeout(() => this.input.focus(), 30);
    },

    close() {
        if (!this.root || this.root.dataset.open !== 'true') return;
        this.root.dataset.open = 'false';
        document.body.style.overflow = '';
        this.lastFocused?.focus?.();
    },

    toggle() {
        this.root && this.root.dataset.open === 'true' ? this.close() : this.open();
    },

    move(dir) {
        if (!this.items.length) return;
        this.selected = (this.selected + dir + this.items.length) % this.items.length;
        this.updateSelection();
    },

    runSelected() {
        const item = this.items[this.selected];
        if (item) this.execute(item);
    },

    execute(item) {
        this.close();
        this.remember(item.id);
        item.run();
    },

    remember(id) {
        const history = loadHistory().filter(h => h !== id);
        history.unshift(id);
        saveHistory(history);
    },

    /** Build the flat item list for a query and paint it. */
    render(query) {
        const history = loadHistory();
        let entries; // [{ command, isHistory }]

        if (!query) {
            const historyCmds = history
                .map(id => MODULE_COMMANDS.find(c => c.id === id))
                .filter(Boolean);
            const rest = MODULE_COMMANDS.filter(c => !historyCmds.includes(c));
            entries = [
                ...historyCmds.map(c => ({ command: c, isHistory: true })),
                ...rest.map(c => ({ command: c, isHistory: false })),
            ];
        } else {
            const q = query.toLowerCase();
            entries = MODULE_COMMANDS
                .map(c => {
                    const hay = `${c.label} ${c.keywords} ${c.section}`.toLowerCase();
                    const score = c.label.toLowerCase().startsWith(q) ? 3
                        : c.label.toLowerCase().includes(q) ? 2
                        : hay.includes(q) ? 1 : 0;
                    return { command: c, score, isHistory: false };
                })
                .filter(e => e.score > 0)
                .sort((a, b) => b.score - a.score)
                .map(({ command }) => ({ command, isHistory: false }));
        }

        this.items = entries.map(e => ({
            id: e.command.id,
            label: e.command.label,
            run: () => window.erpApp?.navigate(e.command.id),
        }));
        this.selected = this.items.length ? 0 : -1;

        if (!this.items.length) {
            this.resultsEl.innerHTML = `<div class="cp-empty">No results for “${esc(query)}”</div>`;
            return;
        }

        // Group for display: "Recent" then each section
        let html = '';
        if (!query) {
            const hist = entries.filter(e => e.isHistory);
            const rest = entries.filter(e => !e.isHistory);
            if (hist.length) {
                html += `<div class="cp-section-title">Recent</div>`;
                html += hist.map(e => this.itemHtml(e.command, query)).join('');
            }
            const bySection = new Map();
            rest.forEach(e => {
                if (!bySection.has(e.command.section)) bySection.set(e.command.section, []);
                bySection.get(e.command.section).push(e.command);
            });
            for (const [section, cmds] of bySection) {
                html += `<div class="cp-section-title">${esc(section)}</div>`;
                html += cmds.map(c => this.itemHtml(c, query)).join('');
            }
        } else {
            html = entries.map(e => this.itemHtml(e.command, query)).join('');
        }
        this.resultsEl.innerHTML = html;
        this.updateSelection();

        // Click handlers
        this.resultsEl.querySelectorAll('.cp-item').forEach((el, i) => {
            el.addEventListener('click', () => this.execute(this.items[i]));
            el.addEventListener('mousemove', () => {
                if (this.selected !== i) { this.selected = i; this.updateSelection(); }
            });
        });
    },

    itemHtml(cmd, query) {
        const icon = document.querySelector(`.nav-item[data-module="${cmd.id}"] .nav-icon`)?.innerHTML || '';
        return `
            <button type="button" class="cp-item" role="option" data-id="${esc(cmd.id)}">
                <span class="cp-item-icon">${icon}</span>
                <span class="cp-item-label">${highlight(cmd.label, query)}</span>
                <span class="cp-item-hint">${esc(cmd.section)}</span>
            </button>
        `;
    },

    updateSelection() {
        this.resultsEl.querySelectorAll('.cp-item').forEach((el, i) => {
            el.classList.toggle('selected', i === this.selected);
            el.setAttribute('aria-selected', i === this.selected ? 'true' : 'false');
            if (i === this.selected) el.scrollIntoView({ block: 'nearest' });
        });
    },
};

export default CommandPalette;
