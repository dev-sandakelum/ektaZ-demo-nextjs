'use client';

// /admin layout — Next.js port of the vanilla ERP shell (app.js + ektazept-erp.html).
// The 27 module files (src/components/js/modules/*.js) are reused unmodified:
// each exposes render() -> HTML string and init() -> event binding, talking to
// window.erpApp and localStorage. This shell re-implements ERPApp with the
// router replacing the hash-style module switching: navigate() pushes
// /admin/<module> and the [module] page renders the module into the same
// content area.

import { useEffect, useRef, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import CommandPalette from '@/components/js/components/command-palette.js';
import Notifications from '@/components/js/components/notifications.js';

import '../styles/modules.css';
import '../styles/table.css';
import '../styles/components.css';
import '../styles/invoice.css';
import '../styles/orders.css';
import '../styles/employees.css';
import '../styles/calendar.css';
import '../styles/projects.css';

const MODULES = ['dashboard','analytics','crm','leads','sales','marketing','orders','inventory','purchasing','accounting','invoices','payments','projects','tasks','calendar','employees','attendance','payroll','leave','subscriptions','plans','tickets','knowledge','reports','organization','settings','help'];

const MODULE_IMPORTS = {
    dashboard: () => import('@/components/js/modules/dashboard.js'),
    analytics: () => import('@/components/js/modules/analytics.js'),
    crm: () => import('@/components/js/modules/crm.js'),
    leads: () => import('@/components/js/modules/leads.js'),
    sales: () => import('@/components/js/modules/sales.js'),
    marketing: () => import('@/components/js/modules/marketing.js'),
    orders: () => import('@/components/js/modules/orders.js'),
    inventory: () => import('@/components/js/modules/inventory.js'),
    purchasing: () => import('@/components/js/modules/purchasing.js'),
    accounting: () => import('@/components/js/modules/accounting.js'),
    invoices: () => import('@/components/js/modules/invoices.js'),
    payments: () => import('@/components/js/modules/payments.js'),
    projects: () => import('@/components/js/modules/projects.js'),
    tasks: () => import('@/components/js/modules/tasks.js'),
    calendar: () => import('@/components/js/modules/calendar.js'),
    employees: () => import('@/components/js/modules/employees.js'),
    attendance: () => import('@/components/js/modules/attendance.js'),
    payroll: () => import('@/components/js/modules/payroll.js'),
    leave: () => import('@/components/js/modules/leave.js'),
    subscriptions: () => import('@/components/js/modules/subscriptions.js'),
    plans: () => import('@/components/js/modules/plans.js'),
    tickets: () => import('@/components/js/modules/tickets.js'),
    knowledge: () => import('@/components/js/modules/knowledge.js'),
    reports: () => import('@/components/js/modules/reports.js'),
    organization: () => import('@/components/js/modules/organization.js'),
    settings: () => import('@/components/js/modules/settings.js'),
    help: () => import('@/components/js/modules/help.js'),
};

export default function AdminLayout({ children }) {
    const router = useRouter();
    const pathname = usePathname();
    const contentRef = useRef(null);
    const loadSeq = useRef(0);

    // The module id from the URL: /admin or /admin/<module>
    const moduleName = MODULES.includes(pathname?.split('/')[2]) ? pathname.split('/')[2] : 'dashboard';

    /* ---------- erpApp shim: window.erpApp backed by the Next router ---------- */
    useEffect(() => {
        window.erpApp = {
            currentModule: moduleName,
            navigate: (m) => { if (MODULES.includes(m)) router.push(`/admin/${m}`); },
            reload: () => {
                // Re-run the current module's render+init (same contract as app.js)
                loadModule(moduleName, true);
            },
            loadModule: (m) => { if (MODULES.includes(m)) router.push(`/admin/${m}`); },
        };
        return () => { delete window.erpApp; };
    }, [router, moduleName]);

    /* ---------- module render + init (ports ERPApp.loadModule) ---------- */
    const loadModule = useCallback(async (name, isReload = false) => {
        const seq = ++loadSeq.current;
        const contentArea = contentRef.current;
        if (!contentArea) return;

        try {
            const mod = await MODULE_IMPORTS[name]();
            if (seq !== loadSeq.current) return; // superseded by a newer navigation

            if (mod.render) {
                contentArea.innerHTML = mod.render();
                await new Promise((r) => setTimeout(r, 50));
                if (seq !== loadSeq.current) return;
                if (mod.init) mod.init();
                Notifications.refresh();

                if (!isReload) {
                    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                    if (!reduced) {
                        contentArea.animate?.(
                            [
                                { opacity: 0, transform: 'translateY(6px)' },
                                { opacity: 1, transform: 'translateY(0)' },
                            ],
                            { duration: 240, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
                        );
                    }
                }
            }
        } catch (error) {
            console.error(`Error loading module ${name}:`, error);
            contentArea.innerHTML = `<div class="page-header"><div><h1 class="page-title">Error</h1>
                <p class="page-description">This module failed to load.</p></div></div>`;
        }
    }, []);

    /* ---------- mount: palette + notifications, once ---------- */
    useEffect(() => {
        document.body.classList.add('has-sidebar');
        CommandPalette.mount();
        Notifications.mount();
        const navSearchBtn = document.getElementById('navSearchBtn');
        const openPalette = () => CommandPalette.open();
        navSearchBtn?.addEventListener('click', openPalette);
        return () => {
            document.body.classList.remove('has-sidebar', 'sidebar-collapsed', 'modal-open');
            navSearchBtn?.removeEventListener('click', openPalette);
        };
    }, []);

    /* ---------- render module on route change ---------- */
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'instant' });
        document.querySelector('.sidebar-nav')?.scrollTo(0, 0);
        loadModule(moduleName);
    }, [moduleName, loadModule]);

    /* ---------- keyboard shortcuts (ports setupKeyboardShortcuts) ---------- */
    useEffect(() => {
        const onKey = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                CommandPalette.toggle();
            }
            if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
                e.preventDefault();
                CommandPalette.open();
            }
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, []);

    /* ---------- sidebar behavior: collapse + mobile menu ---------- */
    useEffect(() => {
        const sidebar = document.getElementById('sidebar');
        const sidebarToggle = document.getElementById('sidebarToggle');
        const mobileMenuBtn = document.getElementById('mobileMenuBtn');

        const onToggle = () => {
            sidebar.classList.toggle('collapsed');
            document.body.classList.toggle('sidebar-collapsed', sidebar.classList.contains('collapsed'));
        };
        const onMobile = (e) => { e.stopPropagation(); sidebar.classList.toggle('mobile-open'); };
        const onOutside = (e) => {
            if (window.innerWidth <= 768 && !sidebar.contains(e.target) && !mobileMenuBtn?.contains(e.target)) {
                sidebar.classList.remove('mobile-open');
            }
        };
        let resizeTimer;
        const onResize = () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                if (window.innerWidth > 768) sidebar.classList.remove('mobile-open');
            }, 250);
        };

        sidebarToggle?.addEventListener('click', onToggle);
        mobileMenuBtn?.addEventListener('click', onMobile);
        document.addEventListener('click', onOutside);
        window.addEventListener('resize', onResize);
        return () => {
            sidebarToggle?.removeEventListener('click', onToggle);
            mobileMenuBtn?.removeEventListener('click', onMobile);
            document.removeEventListener('click', onOutside);
            window.removeEventListener('resize', onResize);
            clearTimeout(resizeTimer);
        };
    }, []);

    /* ---------- active nav from URL ---------- */
    useEffect(() => {
        document.querySelectorAll('.nav-item').forEach((item) => {
            item.classList.toggle('active', item.dataset.module === moduleName);
        });
        document.querySelector(`.nav-item[data-module="${moduleName}"]`)?.scrollIntoView({ block: 'nearest' });
    }, [moduleName]);

    return (
        <div className="app-container">
            {/* Sidebar Navigation */}
            <aside className="sidebar" id="sidebar">
                <div className="sidebar-header">
                    <a href="/admin" className="logo" aria-label="Ektazept home">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/images/favicon.png" alt="Ektazept Logo" />
                        <span className="logo-text">Ektazept</span>
                    </a>
                    <button className="sidebar-toggle" id="sidebarToggle" aria-label="Toggle sidebar">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                            <rect x="3" y="4" width="18" height="16" rx="3" />
                            <path d="M9 4v16" />
                        </svg>
                    </button>
                </div>

                <nav className="sidebar-nav" aria-label="Modules">
                    <button type="button" className="nav-search-btn" id="navSearchBtn" aria-label="Open command palette (Ctrl+K)">
                        <span className="nav-icon"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg></span>
                        <span className="nav-label">Search</span>
                        <span className="nav-search-kbd">⌘K</span>
                    </button>
                    <div className="nav-section">
                        <div className="nav-section-title">Overview</div>
                        <a href="/admin/dashboard" className="nav-item" data-module="dashboard">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="7" height="7" rx="1.8" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.8" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.8" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.8" /></svg></span>
                            <span className="nav-label">Dashboard</span>
                        </a>
                        <a href="/admin/analytics" className="nav-item" data-module="analytics">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><path d="M3 3v18h18" /><path d="m7 14 4-4 3 3 5-6" /></svg></span>
                            <span className="nav-label">Analytics</span>
                        </a>
                    </div>

                    <div className="nav-section">
                        <div className="nav-section-title">Sales &amp; CRM</div>
                        <a href="/admin/crm" className="nav-item" data-module="crm">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg></span>
                            <span className="nav-label">CRM</span>
                        </a>
                        <a href="/admin/leads" className="nav-item" data-module="leads">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></svg></span>
                            <span className="nav-label">Leads</span>
                        </a>
                        <a href="/admin/sales" className="nav-item" data-module="sales">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6 12h.01M18 12h.01" /></svg></span>
                            <span className="nav-label">Sales</span>
                        </a>
                        <a href="/admin/marketing" className="nav-item" data-module="marketing">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><path d="m3 11 18-5v12L3 14v-3z" /><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" /></svg></span>
                            <span className="nav-label">Marketing</span>
                        </a>
                    </div>

                    <div className="nav-section">
                        <div className="nav-section-title">Operations</div>
                        <a href="/admin/orders" className="nav-item" data-module="orders">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" /><path d="m3.3 7 8.7 5 8.7-5" /><path d="M12 22V12" /></svg></span>
                            <span className="nav-label">Orders</span>
                            <span className="nav-badge">6</span>
                        </a>
                        <a href="/admin/inventory" className="nav-item" data-module="inventory">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><rect x="8" y="2" width="8" height="4" rx="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><path d="M12 11h4" /><path d="M12 16h4" /><path d="M8 11h.01" /><path d="M8 16h.01" /></svg></span>
                            <span className="nav-label">Inventory</span>
                        </a>
                        <a href="/admin/purchasing" className="nav-item" data-module="purchasing">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><circle cx="8" cy="21" r="1" /><circle cx="19" cy="21" r="1" /><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" /></svg></span>
                            <span className="nav-label">Purchasing</span>
                        </a>
                    </div>

                    <div className="nav-section">
                        <div className="nav-section-title">Finance</div>
                        <a href="/admin/accounting" className="nav-item" data-module="accounting">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></svg></span>
                            <span className="nav-label">Accounting</span>
                        </a>
                        <a href="/admin/invoices" className="nav-item" data-module="invoices">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" /><path d="M14 2v6h6" /><path d="M16 13H8" /><path d="M16 17H8" /><path d="M10 9H8" /></svg></span>
                            <span className="nav-label">Invoices</span>
                        </a>
                        <a href="/admin/payments" className="nav-item" data-module="payments">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" /><path d="M8 7h8" /><path d="M8 11h8" /><path d="M8 15h5" /></svg></span>
                            <span className="nav-label">Payments</span>
                        </a>
                    </div>

                    <div className="nav-section">
                        <div className="nav-section-title">Projects</div>
                        <a href="/admin/projects" className="nav-item" data-module="projects">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></svg></span>
                            <span className="nav-label">Projects</span>
                        </a>
                        <a href="/admin/tasks" className="nav-item" data-module="tasks">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><path d="m9 11 3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg></span>
                            <span className="nav-label">Tasks</span>
                        </a>
                        <a href="/admin/calendar" className="nav-item" data-module="calendar">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4" /><path d="M8 2v4" /><path d="M3 10h18" /></svg></span>
                            <span className="nav-label">Calendar</span>
                        </a>
                    </div>

                    <div className="nav-section">
                        <div className="nav-section-title">Human Resources</div>
                        <a href="/admin/employees" className="nav-item" data-module="employees">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg></span>
                            <span className="nav-label">Employees</span>
                        </a>
                        <a href="/admin/attendance" className="nav-item" data-module="attendance">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 3" /></svg></span>
                            <span className="nav-label">Attendance</span>
                        </a>
                        <a href="/admin/payroll" className="nav-item" data-module="payroll">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" /><path d="M3 5v14a2 2 0 0 0 2 2h16v-5" /><path d="M18 12a2 2 0 0 0 0 4h4v-4Z" /></svg></span>
                            <span className="nav-label">Payroll</span>
                        </a>
                        <a href="/admin/leave" className="nav-item" data-module="leave">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" /></svg></span>
                            <span className="nav-label">Leave</span>
                        </a>
                    </div>

                    <div className="nav-section">
                        <div className="nav-section-title">SaaS &amp; Subscriptions</div>
                        <a href="/admin/subscriptions" className="nav-item" data-module="subscriptions">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /></svg></span>
                            <span className="nav-label">Subscriptions</span>
                        </a>
                        <a href="/admin/plans" className="nav-item" data-module="plans">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><path d="m12 2 10 5-10 5L2 7l10-5z" /><path d="m2 17 10 5 10-5" /><path d="m2 12 10 5 10-5" /></svg></span>
                            <span className="nav-label">Plans</span>
                        </a>
                    </div>

                    <div className="nav-section">
                        <div className="nav-section-title">Support</div>
                        <a href="/admin/tickets" className="nav-item" data-module="tickets">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" /><path d="M13 5v2" /><path d="M13 17v2" /><path d="M13 11v2" /></svg></span>
                            <span className="nav-label">Tickets</span>
                        </a>
                        <a href="/admin/knowledge" className="nav-item" data-module="knowledge">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></svg></span>
                            <span className="nav-label">Knowledge base</span>
                        </a>
                    </div>

                    <div className="nav-section">
                        <div className="nav-section-title">Reports</div>
                        <a href="/admin/reports" className="nav-item" data-module="reports">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><path d="M3 3v18h18" /><path d="M8 16v-5" /><path d="M13 16V6" /><path d="M18 16v-8" /></svg></span>
                            <span className="nav-label">Reports</span>
                        </a>
                    </div>

                    <div className="nav-section">
                        <div className="nav-section-title">System</div>
                        <a href="/admin/organization" className="nav-item" data-module="organization">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><rect x="4" y="2" width="16" height="20" rx="2" /><path d="M9 22v-4h6v4" /><path d="M8 6h.01" /><path d="M16 6h.01" /><path d="M12 6h.01" /><path d="M8 10h.01" /><path d="M16 10h.01" /><path d="M12 10h.01" /><path d="M8 14h.01" /><path d="M16 14h.01" /><path d="M12 14h.01" /></svg></span>
                            <span className="nav-label">Organization</span>
                        </a>
                        <a href="/admin/settings" className="nav-item" data-module="settings">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg></span>
                            <span className="nav-label">Settings</span>
                        </a>
                    </div>

                    <div className="nav-section">
                        <div className="nav-section-title">Help</div>
                        <a href="/admin/help" className="nav-item" data-module="help">
                            <span className="nav-icon"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" /><path d="M12 17h.01" /></svg></span>
                            <span className="nav-label">Help &amp; support</span>
                        </a>
                    </div>
                </nav>

                <div className="sidebar-footer">
                    <div className="side-user" role="button" tabIndex={0}>
                        <div className="side-avatar">AD</div>
                        <div className="side-user-info">
                            <div className="side-user-name">Admin</div>
                            <div className="side-user-email">admin@ektazept.io</div>
                        </div>
                        <svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></svg>
                    </div>
                </div>
            </aside>

            {/* Main Content Area — children render here; the [module] page
                component mounts nothing itself, the layout above loads the
                module's HTML into #contentArea exactly like app.js did. */}
            <main className="main-content">
                <div className="content-area" id="contentArea" ref={contentRef}>
                    {children}
                </div>

                {/* Floating actions (notification bell + mobile menu) */}
                <div className="floating-actions">
                    <button className="floating-btn" id="mobileMenuBtn" aria-label="Open menu" title="Menu">
                        <svg viewBox="0 0 24 24"><path d="M3 12h18M3 6h18M3 18h18" /></svg>
                    </button>
                    <button className="floating-btn" id="notifBtn" aria-label="Notifications" title="Notifications">
                        <svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>
                        <span className="notification-badge" id="notifBadge"></span>
                    </button>
                </div>
            </main>
        </div>
    );
}
