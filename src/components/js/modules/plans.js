// Plans Module — pricing tiers, feature matrix, subscriber counts
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import FormUtils from '../utils/forms.js';

export function render() {
    const plans = Storage.load('plans');
    const subs = Storage.load('subscriptions');
    const totalSubs = plans.reduce((s, p) => s + p.subscribers, 0);
    const revenue = plans.reduce((s, p) => s + p.subscribers * p.price, 0);

    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Plans</h1>
                <p class="page-description">Pricing tiers, features, and distribution</p>
            </div>
            <button class="btn btn-primary" id="planCreateBtn">
                <svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                New plan
            </button>
        </div>

        <!-- KPIs -->
        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-label">Plans</div>
                <div class="kpi-value">${plans.length}</div>
                <div class="kpi-change">public tiers</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Subscribers</div>
                <div class="kpi-value">${totalSubs.toLocaleString()}</div>
                <div class="kpi-change">across all plans</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">MRR (if monthly)</div>
                <div class="kpi-value">$${revenue.toLocaleString()}</div>
                <div class="kpi-change">at list prices</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Most popular</div>
                <div class="kpi-value">${esc([...plans].sort((a, b) => b.subscribers - a.subscribers)[0]?.name || '—')}</div>
                <div class="kpi-change">${[...plans].sort((a, b) => b.subscribers - a.subscribers)[0]?.subscribers.toLocaleString() || 0} subscribers</div>
            </div>
        </div>

        <!-- Plan cards -->
        <div class="projects-grid" id="planGrid">
            ${plans.map(plan => {
                const share = totalSubs ? Math.round((plan.subscribers / totalSubs) * 100) : 0;
                const activeCount = subs.filter(s => s.plan === plan.name && s.status === 'Active').length;
                return `
                    <div class="project-card" data-plan-id="${plan.id}">
                        <div class="project-header">
                            <div>
                                <h3 class="project-name">${esc(plan.name)}</h3>
                                <p class="project-client">$${Number(plan.price).toLocaleString()} / month</p>
                            </div>
                            <span class="status-badge status-info">${share}% share</span>
                        </div>

                        <div class="project-progress-section">
                            <div class="project-progress-header">
                                <span class="progress-label">Subscribers</span>
                                <span class="progress-value">${plan.subscribers.toLocaleString()}</span>
                            </div>
                            <div class="progress-bar"><div class="progress-fill" style="width:${share}%"></div></div>
                        </div>

                        <div class="project-details-grid">
                            <div class="project-detail">
                                <div class="detail-label">Features</div>
                                <div class="detail-value">${plan.features.length}</div>
                            </div>
                            <div class="project-detail">
                                <div class="detail-label">Active in demo</div>
                                <div class="detail-value mono">${activeCount}</div>
                            </div>
                        </div>

                        <ul style="list-style:none;display:flex;flex-direction:column;gap:6px;border-top:1px solid var(--hairline);padding-top:12px;">
                            ${plan.features.map(f => `
                                <li style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--ink-2);">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--positive)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 13 4 4L19 7"/></svg>
                                    ${esc(f)}
                                </li>
                            `).join('')}
                        </ul>

                        <div class="project-actions">
                            <button class="btn btn-secondary btn-sm" data-edit="${plan.id}">Edit plan</button>
                            <button class="icon-btn" data-del="${plan.id}" title="Delete plan"><svg viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

function openPlanForm(plan = null) {
    Modal.form({
        title: plan ? `Edit ${plan.name} plan` : 'New plan',
        fields: `
            ${FormUtils.field({ name: 'name', label: 'Plan name', required: true, value: plan?.name || '' })}
            ${FormUtils.field({ name: 'price', label: 'Monthly price (USD)', type: 'number', min: 0, required: true, value: plan?.price ?? '' })}
            ${FormUtils.field({ name: 'features', label: 'Features (one per line)', type: 'textarea', rows: 5, value: (plan?.features || []).join('\n'), hint: 'Each line becomes a checklist item on the pricing page' })}
        `,
        submitLabel: plan ? 'Save changes' : 'Create plan',
        onSubmit: (form) => {
            if (!FormUtils.validate(form)) return false;
            const d = FormUtils.getData(form);
            d.price = Number(d.price);
            d.features = d.features.split('\n').map(f => f.trim()).filter(Boolean);
            if (!d.features.length) { Toast.error('Add at least one feature'); return false; }
            if (plan) {
                Storage.update('plans', plan.id, d);
                Toast.success(`Plan ${d.name} updated`);
            } else {
                Storage.create('plans', { ...d, subscribers: 0, id: Storage.nextId('plans', 'PLN') });
                Toast.success(`Plan ${d.name} created`);
            }
            window.erpApp.reload();
        },
    });
}

export function init() {
    document.getElementById('planCreateBtn')?.addEventListener('click', () => openPlanForm());

    document.getElementById('planGrid')?.addEventListener('click', (e) => {
        const edit = e.target.closest('[data-edit]');
        const del = e.target.closest('[data-del]');
        if (edit) {
            openPlanForm(Storage.load('plans').find(p => p.id === edit.dataset.edit));
        } else if (del) {
            const plan = Storage.load('plans').find(p => p.id === del.dataset.del);
            Modal.confirm({
                title: 'Delete plan',
                message: `Delete the ${plan?.name} plan? Existing subscribers keep their terms.`,
                confirmLabel: 'Delete',
                danger: true,
                onConfirm: () => {
                    Storage.delete('plans', plan.id);
                    Toast.success(`Plan ${plan?.name} deleted`);
                    window.erpApp.reload();
                },
            });
        }
    });
}
