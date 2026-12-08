'use client';

// Help view — React port of js/modules/help.js: quick start guides, FAQ
// accordions, keyboard shortcuts, system status, contact support.

import { useState } from 'react';
import { useModal } from '@/components/modules/hooks';
import { Toast } from '@/lib/toast';
import { PageHeader, Btn, Card, DetailList, DetailRow, EmptyState } from '@/components/ui/primitives';
import Ic from '@/components/ui/Ic';

const FAQS = [
    { q: 'Where is my data stored?', a: 'Everything in this demo lives in your browser\'s localStorage. Nothing is sent to a server, and you can reset to the original demo data from Settings → Data.' },
    { q: 'How do I create an invoice with line items?', a: 'Go to Invoices, click "Create invoice", and add line items with the "+ Add line item" button. Subtotal, tax, and total update as you type. On submit the invoice is validated and saved.' },
    { q: 'Can I move deals between stages?', a: 'Yes. In Sales (and Leads, and Tasks), drag any card to another column. The change is saved immediately and reflected in the pipeline totals.' },
    { q: 'How does the calendar handle conflicts?', a: 'When you create an event that overlaps an existing one on the same day, a warning toast names the conflicting event. You can still save if the overlap is intentional.' },
    { q: 'How do I export data?', a: 'Most list views have an Export button (CSV), Reports can run and export six pre-built reports, and Settings → Data downloads a full JSON backup of every collection.' },
    { q: 'What does "Record payment" do?', a: 'It marks the invoice as Paid, logs the payment in the Payments module with any card fee, and updates the invoice stats on the Dashboard.' },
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

export default function HelpView() {
    const modal = useModal();
    const [faqOpen, setFaqOpen] = useState(() => ({}));

    const openGuide = (guide) => modal.detail({
        title: guide.title,
        content: (
            <>
                <h3>Steps</h3>
                <div className="detail-list">
                    {guide.steps.map((s, i) => (
                        <div className="detail-row" key={i}>
                            <span className="dr-label">{i + 1}. {s}</span>
                        </div>
                    ))}
                </div>
            </>
        ),
    });

    const contactSupport = () => {
        const form = { topic: '', message: '' };
        modal.form({
            title: 'Contact support',
            submitLabel: 'Send message',
            children: (
                <>
                    <div className="form-field">
                        <label htmlFor="f-topic">Topic</label>
                        <select id="f-topic" defaultValue="" onChange={(e) => (form.topic = e.target.value)}>
                            <option value="">Select…</option>
                            <option>Billing question</option>
                            <option>Technical issue</option>
                            <option>Feature request</option>
                            <option>Other</option>
                        </select>
                        <p className="form-error" />
                    </div>
                    <div className="form-field">
                        <label htmlFor="f-message">Message</label>
                        <textarea id="f-message" rows={5} placeholder="Describe the problem or question…" onChange={(e) => (form.message = e.target.value)} />
                        <p className="form-error" />
                    </div>
                </>
            ),
            onSubmit: () => {
                if (!form.topic || !form.message.trim()) { Toast.error('Fill in the topic and message'); return false; }
                Toast.success('Support request sent — we reply within one business day');
            },
        });
    };

    return (
        <>
            <PageHeader title="Help &amp; support" description="Guides, answers, and shortcuts">
                <Btn variant="primary" icon="chat" onClick={contactSupport}>Contact support</Btn>
            </PageHeader>

            <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <Card className="span-2" title="Quick start" subtitle="four guided walkthroughs of the core flows">
                    <div className="projects-grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))' }}>
                        {GUIDES.map((g) => (
                            <div
                                className="project-card"
                                key={g.title}
                                role="button"
                                tabIndex={0}
                                style={{ cursor: 'pointer' }}
                                onClick={() => openGuide(g)}
                                onKeyDown={(e) => { if (e.key === 'Enter') openGuide(g); }}
                            >
                                <div className="project-header">
                                    <div>
                                        <h3 className="project-name">{g.title}</h3>
                                        <p className="project-client">{g.steps.length} steps</p>
                                    </div>
                                </div>
                                <div className="project-actions">
                                    <Btn size="sm">Open guide</Btn>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>

                <Card className="span-2" title="Frequently asked questions" subtitle="click a question to expand it">
                    <div className="accordion">
                        {FAQS.map((f, i) => (
                            <div className={`accordion-item${faqOpen[i] ? ' open' : ''}`} key={i}>
                                <button type="button" className="accordion-trigger" onClick={() => setFaqOpen((s) => ({ ...s, [i]: !s[i] }))}>
                                    {f.q}
                                    <Ic name="chevronDown" width={16} height={16} />
                                </button>
                                <div className="accordion-panel">
                                    <p style={{ fontSize: '13.5px', color: 'var(--ink-2)', lineHeight: 1.6 }}>{f.a}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>

                <Card title="Keyboard shortcuts">
                    <DetailList>
                        {SHORTCUTS.map(([key, desc]) => (
                            <DetailRow key={key} label={desc}>
                                <kbd style={{ fontFamily: 'var(--mono)', fontSize: 12, background: 'var(--bg)', border: '1px solid var(--line)', borderRadius: 5, padding: '2px 7px' }}>
                                    {key}
                                </kbd>
                            </DetailRow>
                        ))}
                    </DetailList>
                </Card>

                <Card title="System status">
                    <DetailList>
                        <DetailRow label="Application"><span style={{ color: 'var(--positive)' }}>Operational</span></DetailRow>
                        <DetailRow label="Local storage"><span style={{ color: 'var(--positive)' }}>Connected</span></DetailRow>
                        <DetailRow label="Version"><span className="mono">2.0.0 (demo)</span></DetailRow>
                        <DetailRow label="Modules"><span className="mono">27 / 27</span></DetailRow>
                    </DetailList>
                    <EmptyState text="This is an offline demo — everything runs in your browser." />
                </Card>
            </div>
        </>
    );
}
