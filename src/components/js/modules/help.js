// Help Module — quick start, FAQs, keyboard shortcuts, support contact
import Toast from '../components/toast.js';
import Modal from '../components/modal.js';

const FAQS = [
    {
        q: 'Where is my data stored?',
        a: 'Everything in this demo lives in your browser\'s localStorage. Nothing is sent to a server, and you can reset to the original demo data from Settings → Data.',
    },
    {
        q: 'How do I create an invoice with line items?',
        a: 'Go to Invoices, click "Create invoice", and add line items with the "+ Add line item" button. Subtotal, tax, and total update as you type. On submit the invoice is validated and saved.',
    },
    {
        q: 'Can I move deals between stages?',
        a: 'Yes. In Sales (and Leads, and Tasks), drag any card to another column. The change is saved immediately and reflected in the pipeline totals.',
    },
    {
        q: 'How does the calendar handle conflicts?',
        a: 'When you create an event that overlaps an existing one on the same day, a warning toast names the conflicting event. You can still save if the overlap is intentional.',
    },
    {
        q: 'How do I export data?',
        a: 'Most list views have an Export button (CSV), Reports can run and export six pre-built reports, and Settings → Data downloads a full JSON backup of every collection.',
    },
    {
        q: 'What does "Record payment" do?',
        a: 'It marks the invoice as Paid, logs the payment in the Payments module with any card fee, and updates the invoice stats on the Dashboard.',
    },
];

const SHORTCUTS = [
    ['⌘K / Ctrl+K', 'Focus the global search'],
    ['Esc', 'Close any modal or menu'],
    ['Tab', 'Move between fields (trapped inside modals)'],
    ['Enter', 'Open the focused item (rows, cards, KPIs)'],
    ['Space', 'Toggle a task checkbox'],
];

const GUIDES = [
    { title: 'Create your first order', steps: ['Open Orders from the sidebar', 'Click "Create order"', 'Pick a customer and channel', 'Add one or more items with quantity and price', 'Submit — the total is calculated automatically'] },
    { title: 'Send an invoice', steps: ['Open Invoices and click "Create invoice"', 'Add line items; totals update live', 'Save, then use the email icon to send it', 'When payment arrives, use "Record payment"'] },
    { title: 'Plan your week', steps: ['Open Calendar', 'Click any empty hour slot to prefill that time', 'Drag between Week and Month views with the toggle', 'Check off tasks in the left rail — they persist'] },
    { title: 'Track a project', steps: ['Open Projects and click "New project"', 'Assign team members from the employee list', 'Update progress from the card or detail view', 'Archive finished projects to keep the grid clean'] },
];

export function render() {
    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Help &amp; support</h1>
                <p class="page-description">Guides, answers, and shortcuts</p>
            </div>
            <button class="btn btn-primary" id="contactSupportBtn">
                <svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                Contact support
            </button>
        </div>

        <div class="dashboard-grid" style="grid-template-columns: 1fr 1fr;">
            <!-- Quick start guides -->
            <div class="dashboard-card span-2">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">Quick start</h3>
                        <p class="card-subtitle">four guided walkthroughs of the core flows</p>
                    </div>
                </div>
                <div class="card-content">
                    <div class="projects-grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr));">
                        ${GUIDES.map((g, i) => `
                            <div class="project-card" data-guide="${i}" role="button" tabindex="0">
                                <div class="project-header">
                                    <div>
                                        <h3 class="project-name">${g.title}</h3>
                                        <p class="project-client">${g.steps.length} steps</p>
                                    </div>
                                </div>
                                <div class="project-actions">
                                    <button class="btn btn-secondary btn-sm">Open guide</button>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>

            <!-- FAQs -->
            <div class="dashboard-card span-2">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">Frequently asked questions</h3>
                        <p class="card-subtitle">click a question to expand it</p>
                    </div>
                </div>
                <div class="card-content">
                    <div class="accordion">
                        ${FAQS.map((f, i) => `
                            <div class="accordion-item">
                                <button class="accordion-trigger">${f.q}
                                    <svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>
                                </button>
                                <div class="accordion-panel"><p style="font-size:13.5px;color:var(--ink-2);line-height:1.6;">${f.a}</p></div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>

            <!-- Keyboard shortcuts -->
            <div class="dashboard-card">
                <div class="card-header"><h3 class="card-title">Keyboard shortcuts</h3></div>
                <div class="card-content">
                    <div class="detail-list">
                        ${SHORTCUTS.map(([key, desc]) => `
                            <div class="detail-row">
                                <span class="dr-label">${desc}</span>
                                <span class="dr-value"><kbd style="font-family:var(--mono);font-size:12px;background:var(--bg);border:1px solid var(--line);border-radius:5px;padding:2px 7px;">${key}</kbd></span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>

            <!-- System status -->
            <div class="dashboard-card">
                <div class="card-header"><h3 class="card-title">System status</h3></div>
                <div class="card-content">
                    <div class="detail-list">
                        <div class="detail-row"><span class="dr-label">Application</span><span class="dr-value" style="color:var(--positive);">Operational</span></div>
                        <div class="detail-row"><span class="dr-label">Local storage</span><span class="dr-value" style="color:var(--positive);">Connected</span></div>
                        <div class="detail-row"><span class="dr-label">Version</span><span class="dr-value mono">2.0.0 (demo)</span></div>
                        <div class="detail-row"><span class="dr-label">Modules</span><span class="dr-value mono">27 / 27</span></div>
                    </div>
                    <div class="empty-state" style="padding:24px;">
                        <div class="es-icon"><svg viewBox="0 0 24 24"><path d="M12 8v4"/><path d="M12 16h.01"/><path d="M10.3 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.7 3.86a2 2 0 0 0-3.4 0z"/></svg></div>
                        <div class="es-text">This is an offline demo — everything runs in your browser.</div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

export function init() {
    // Guides
    document.querySelectorAll('[data-guide]').forEach(card => {
        const open = () => {
            const guide = GUIDES[+card.dataset.guide];
            Modal.detail({
                title: guide.title,
                content: `
                    <h3>Steps</h3>
                    <div class="detail-list">
                        ${guide.steps.map((s, i) => `
                            <div class="detail-row">
                                <span class="dr-label">${i + 1}. ${s}</span>
                            </div>
                        `).join('')}
                    </div>
                `,
            });
        };
        card.addEventListener('click', open);
        card.addEventListener('keydown', (e) => { if (e.key === 'Enter') open(); });
    });

    // FAQ accordions
    document.querySelectorAll('.accordion-trigger').forEach(trigger => {
        trigger.addEventListener('click', () => {
            trigger.closest('.accordion-item').classList.toggle('open');
        });
    });

    // Contact support
    document.getElementById('contactSupportBtn')?.addEventListener('click', () => {
        Modal.form({
            title: 'Contact support',
            fields: `
                <div class="form-field">
                    <label for="f-topic">Topic</label>
                    <select name="topic" id="f-topic" data-required>
                        <option value="">Select…</option>
                        <option>Billing question</option>
                        <option>Technical issue</option>
                        <option>Feature request</option>
                        <option>Other</option>
                    </select>
                    <p class="form-error" data-error-for="topic"></p>
                </div>
                <div class="form-field">
                    <label for="f-message">Message</label>
                    <textarea name="message" id="f-message" rows="5" data-required placeholder="Describe the problem or question…"></textarea>
                    <p class="form-error" data-error-for="message"></p>
                </div>
            `,
            submitLabel: 'Send message',
            onSubmit: (form) => {
                if (!form.querySelector('[name="topic"]').value || !form.querySelector('[name="message"]').value.trim()) {
                    Toast.error('Fill in the topic and message');
                    return false;
                }
                Toast.success('Support request sent — we reply within one business day');
            },
        });
    });
}
