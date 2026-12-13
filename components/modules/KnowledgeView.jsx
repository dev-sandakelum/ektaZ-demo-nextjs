'use client';

// Knowledge base view — React port of js/modules/knowledge.js: articles
// sorted by views, category distribution, article CRUD.

import { useMemo, useState } from 'react';
import { useCollection, useModal } from '@/components/modules/hooks';
import ScrollCue from '@/components/ui/ScrollCue';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { isoDate } from '@/lib/format';
import { Field, collector } from '@/components/ui/Field';
import {
    PageHeader, Btn, IconBtn, KpiGrid, KpiCard, FiltersBar, SearchBox,
    Card, TableContainer, DataTable, StatusBadge, DetailGrid, DetailItem,
} from '@/components/ui/primitives';

const CATEGORIES = ['Basics', 'Invoicing', 'Payments', 'HR', 'Developers', 'Integrations'];

export default function KnowledgeView() {
    const modal = useModal();
    const articles = useCollection('articles');
    const [tab, setTab] = useState('all');
    const [query, setQuery] = useState('');

    const published = articles.filter((a) => a.status === 'Published');
    const totalViews = articles.reduce((s, a) => s + a.views, 0);

    const visible = useMemo(() => {
        let list = [...articles].sort((a, b) => b.views - a.views);
        if (tab !== 'all') list = list.filter((a) => a.category === tab);
        if (query) {
            const q = query.toLowerCase();
            list = list.filter((a) => `${a.title} ${a.category}`.toLowerCase().includes(q));
        }
        return list;
    }, [articles, tab, query]);

    const openArticleForm = (article = null) => {
        const form = collector({
            title: article?.title || '',
            category: article?.category || '',
            status: article?.status || 'Published',
            body: article?.body || '',
        });
        modal.form({
            title: article ? `Edit "${article.title}"` : 'New article',
            submitLabel: article ? 'Save changes' : 'Create article',
            children: (
                <>
                    <Field name="title" label="Title" required {...form.bind('title')} />
                    <Field name="category" label="Category" type="select" required options={CATEGORIES} {...form.bind('category')} />
                    <Field name="status" label="Status" type="select" required options={['Published', 'Internal']} {...form.bind('status')} />
                    <Field name="body" label="Body" type="textarea" rows={6} hint="Supports plain paragraphs" {...form.bind('body')} />
                </>
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.title || !v.category) { Toast.error('Fill in the required fields'); return false; }
                if (article) {
                    Store.update('articles', article.id, { ...v, updated: isoDate() });
                    Toast.success('Article updated');
                } else {
                    Store.create('articles', { ...v, views: 0, helpful: 0, updated: isoDate(), id: Store.nextId('articles', 'KB') });
                    Toast.success('Article created');
                }
            },
        });
    };

    const viewArticle = (a) => modal.detail({
        title: a.title,
        wide: true,
        content: (
            <>
                <DetailGrid>
                    <DetailItem label="Category">{a.category}</DetailItem>
                    <DetailItem label="Status">{a.status}</DetailItem>
                    <DetailItem label="Views"><span className="mono">{a.views.toLocaleString('en-US')}</span></DetailItem>
                    <DetailItem label="Helpful votes">{a.helpful}%</DetailItem>
                    <DetailItem label="Last updated"><span className="mono">{a.updated}</span></DetailItem>
                </DetailGrid>
                <h3>Content</h3>
                {(a.body || 'This article has no body yet — open the editor to add content.').split('\n').map((p, i) => <p key={i}>{p}</p>)}
            </>
        ),
        actions: [
            { label: 'Edit', primary: true, onClick: () => openArticleForm(a) },
            {
                label: 'Delete', danger: true,
                onClick: () => modal.confirm({
                    title: 'Delete article',
                    message: `Delete "${a.title}"?`,
                    confirmLabel: 'Delete',
                    danger: true,
                    onConfirm: () => { Store.delete('articles', a.id); Toast.success('Article deleted'); },
                }),
            },
        ],
    });

    return (
        <>
            <PageHeader title="Knowledge base" description="Help articles for customers and staff">
                <Btn variant="primary" icon="plus" onClick={() => openArticleForm()}>New article</Btn>
            </PageHeader>

            <KpiGrid>
                <KpiCard label="Published articles" value={published.length} change={`${articles.length - published.length} internal drafts`} />
                <KpiCard label="Total views" value={totalViews.toLocaleString('en-US')} change="all articles" />
                <KpiCard label="Avg helpfulness" value={`${articles.length ? Math.round(articles.reduce((s, a) => s + a.helpful, 0) / articles.length) : 0}%`} change="reader votes" />
                <KpiCard label="Categories" value={new Set(articles.map((a) => a.category)).size} change="topics covered" />
            </KpiGrid>

            <FiltersBar
                active={tab}
                onTab={setTab}
                tabs={[{ key: 'all', label: 'All' }, ...CATEGORIES.map((c) => ({ key: c, label: c }))]}
            >
                <SearchBox placeholder="Search articles" value={query} onChange={setQuery} />
            </FiltersBar>

            <div className="dashboard-grid" style={{ '--dashboard-cols': '1.6fr 1fr'  }}>
                <Card title="Articles" subtitle="sorted by views" flush>
                    <ScrollCue className="table-scroll">
                        <DataTable head={[
                            { label: 'Title' }, { label: 'Category' }, { label: 'Views' }, { label: 'Helpful' },
                            { label: 'Updated' }, { label: 'Status' }, { label: '' },
                        ]}>
                            {visible.map((a) => (
                                <tr key={a.id} data-article-id={a.id} style={{ cursor: 'pointer' }} onClick={() => viewArticle(a)}>
                                    <td className="table-primary">{a.title}</td>
                                    <td className="table-secondary">{a.category}</td>
                                    <td className="mono">{a.views.toLocaleString('en-US')}</td>
                                    <td>{a.helpful}%</td>
                                    <td className="table-secondary mono">{a.updated}</td>
                                    <td><StatusBadge status={a.status} tone={a.status === 'Published' ? 'success' : 'neutral'} /></td>
                                    <td onClick={(e) => { e.stopPropagation(); }}>
                                        <div className="table-actions">
                                            <IconBtn title="Edit article" icon="edit" onClick={() => openArticleForm(a)} />
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </DataTable>
                    </ScrollCue>
                </Card>

                <Card title="Views by category">
                    <div className="product-list">
                        {CATEGORIES.map((cat) => {
                            const catViews = articles.filter((a) => a.category === cat).reduce((s, a) => s + a.views, 0);
                            if (!catViews) return null;
                            const pct = Math.round((catViews / totalViews) * 100);
                            return (
                                <div className="product-item" key={cat}>
                                    <div className="product-row">
                                        <span className="product-name">{cat}</span>
                                        <span className="product-amount">{pct}%</span>
                                    </div>
                                    <div className="product-bar"><div className="product-bar-fill" style={{ width: `${pct}%` }} /></div>
                                </div>
                            );
                        })}
                    </div>
                </Card>
            </div>
        </>
    );
}
