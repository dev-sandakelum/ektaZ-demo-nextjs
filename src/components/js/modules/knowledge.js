// Knowledge Base Module — articles, categories, search, ratings
import Storage from '../utils/storage.js';
import Toast from '../components/toast.js';
import Modal, { esc } from '../components/modal.js';
import FormUtils from '../utils/forms.js';

const CATEGORIES = ['Basics', 'Invoicing', 'Payments', 'HR', 'Developers', 'Integrations'];

export function render() {
    const articles = Storage.load('articles');
    const published = articles.filter(a => a.status === 'Published');
    const totalViews = articles.reduce((s, a) => s + a.views, 0);

    return `
        <div class="page-header">
            <div>
                <h1 class="page-title">Knowledge base</h1>
                <p class="page-description">Help articles for customers and staff</p>
            </div>
            <button class="btn btn-primary" id="articleCreateBtn">
                <svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                New article
            </button>
        </div>

        <!-- KPIs -->
        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-label">Published articles</div>
                <div class="kpi-value">${published.length}</div>
                <div class="kpi-change">${articles.length - published.length} internal drafts</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Total views</div>
                <div class="kpi-value">${totalViews.toLocaleString()}</div>
                <div class="kpi-change">all articles</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Avg helpfulness</div>
                <div class="kpi-value">${articles.length ? Math.round(articles.reduce((s, a) => s + a.helpful, 0) / articles.length) : 0}%</div>
                <div class="kpi-change">reader votes</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Categories</div>
                <div class="kpi-value">${new Set(articles.map(a => a.category)).size}</div>
                <div class="kpi-change">topics covered</div>
            </div>
        </div>

        <div class="filters-bar">
            <div class="filter-tabs">
                <button class="filter-tab active" data-cat="all">All</button>
                ${CATEGORIES.map(c => `<button class="filter-tab" data-cat="${c}">${c}</button>`).join('')}
            </div>
            <div class="filter-actions">
                <div class="search-box">
                    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
                    <input type="text" placeholder="Search articles" class="search-box-input" id="kbSearch">
                </div>
            </div>
        </div>

        <!-- Popular articles -->
        <div class="dashboard-grid" style="grid-template-columns: 1.6fr 1fr;">
            <div class="dashboard-card">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">Articles</h3>
                        <p class="card-subtitle">sorted by views</p>
                    </div>
                </div>
                <div class="card-content flush">
                    <div class="table-scroll">
                        <table class="data-table">
                            <thead><tr><th>Title</th><th>Category</th><th>Views</th><th>Helpful</th><th>Updated</th><th>Status</th><th></th></tr></thead>
                            <tbody>
                                ${[...articles].sort((a, b) => b.views - a.views).map(a => `
                                    <tr data-article-id="${a.id}" data-cat="${esc(a.category)}" style="cursor:pointer">
                                        <td class="table-primary">${esc(a.title)}</td>
                                        <td class="table-secondary">${esc(a.category)}</td>
                                        <td class="mono">${a.views.toLocaleString()}</td>
                                        <td>${a.helpful}%</td>
                                        <td class="table-secondary mono">${a.updated}</td>
                                        <td><span class="status-badge ${a.status === 'Published' ? 'status-success' : 'status-neutral'}">${a.status}</span></td>
                                        <td>
                                            <div class="table-actions">
                                                <button class="icon-btn" data-edit="${a.id}" title="Edit article"><svg viewBox="0 0 24 24"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg></button>
                                            </div>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <!-- Category distribution -->
            <div class="dashboard-card">
                <div class="card-header"><h3 class="card-title">Views by category</h3></div>
                <div class="card-content">
                    <div class="product-list">
                        ${CATEGORIES.map(cat => {
                            const catViews = articles.filter(a => a.category === cat).reduce((s, a) => s + a.views, 0);
                            if (!catViews) return '';
                            const pct = Math.round((catViews / totalViews) * 100);
                            return `
                                <div class="product-item">
                                    <div class="product-row">
                                        <span class="product-name">${cat}</span>
                                        <span class="product-amount">${pct}%</span>
                                    </div>
                                    <div class="product-bar"><div class="product-bar-fill" style="width:${pct}%"></div></div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            </div>
        </div>
    `;
}

function openArticleForm(article = null) {
    Modal.form({
        title: article ? `Edit "${article.title}"` : 'New article',
        fields: `
            ${FormUtils.field({ name: 'title', label: 'Title', required: true, value: article?.title || '' })}
            ${FormUtils.field({ name: 'category', label: 'Category', type: 'select', required: true, value: article?.category || '', options: CATEGORIES })}
            ${FormUtils.field({ name: 'status', label: 'Status', type: 'select', required: true, value: article?.status || 'Published', options: ['Published', 'Internal'] })}
            ${FormUtils.field({ name: 'body', label: 'Body', type: 'textarea', rows: 6, value: article?.body || '', hint: 'Supports plain paragraphs' })}
        `,
        submitLabel: article ? 'Save changes' : 'Create article',
        onSubmit: (form) => {
            if (!FormUtils.validate(form)) return false;
            const d = FormUtils.getData(form);
            if (article) {
                Storage.update('articles', article.id, { ...d, updated: new Date().toISOString().slice(0, 10) });
                Toast.success('Article updated');
            } else {
                Storage.create('articles', {
                    ...d, views: 0, helpful: 0,
                    updated: new Date().toISOString().slice(0, 10),
                    id: Storage.nextId('articles', 'KB'),
                });
                Toast.success('Article created');
            }
            window.erpApp.reload();
        },
    });
}

function viewArticle(id) {
    const a = Storage.load('articles').find(x => x.id === id);
    if (!a) return;
    Modal.detail({
        title: a.title,
        wide: true,
        content: `
            <div class="detail-grid">
                <div class="detail-item"><div class="di-label">Category</div><div class="di-value">${esc(a.category)}</div></div>
                <div class="detail-item"><div class="di-label">Status</div><div class="di-value">${a.status}</div></div>
                <div class="detail-item"><div class="di-label">Views</div><div class="di-value mono">${a.views.toLocaleString()}</div></div>
                <div class="detail-item"><div class="di-label">Helpful votes</div><div class="di-value">${a.helpful}%</div></div>
                <div class="detail-item"><div class="di-label">Last updated</div><div class="di-value mono">${a.updated}</div></div>
            </div>
            <h3>Content</h3>
            <p>${esc(a.body || 'This article has no body yet — open the editor to add content.').split('\n').join('</p><p>')}</p>
        `,
        actions: [
            { label: 'Edit', primary: true, onClick: () => openArticleForm(a) },
            { label: 'Delete', danger: true, onClick: () => {
                Modal.confirm({
                    title: 'Delete article',
                    message: `Delete "${a.title}"?`,
                    confirmLabel: 'Delete',
                    danger: true,
                    onConfirm: () => { Storage.delete('articles', a.id); Toast.success('Article deleted'); window.erpApp.reload(); },
                });
            } },
        ],
    });
}

export function init() {
    document.getElementById('articleCreateBtn')?.addEventListener('click', () => openArticleForm());

    document.querySelector('.table-container')?.addEventListener('click', (e) => {
        const edit = e.target.closest('[data-edit]');
        if (edit) {
            e.stopPropagation();
            openArticleForm(Storage.load('articles').find(a => a.id === edit.dataset.edit));
            return;
        }
        const row = e.target.closest('tr[data-article-id]');
        if (row) viewArticle(row.dataset.articleId);
    });

    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const c = tab.dataset.cat;
            document.querySelectorAll('tr[data-article-id]').forEach(row => {
                row.style.display = (c === 'all' || row.dataset.cat === c) ? '' : 'none';
            });
        });
    });
    document.getElementById('kbSearch')?.addEventListener('input', (e) => {
        const q = e.target.value.toLowerCase();
        document.querySelectorAll('tr[data-article-id]').forEach(row => {
            row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
        });
    });
}
