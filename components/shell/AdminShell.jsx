'use client';

// AdminShell — the /admin application shell. Client component that owns all
// the chrome (sidebar, floating actions, command palette, notifications,
// toasts, modals) and renders the active module view inside .content-area.
//
// This is the React replacement for the original ERPApp controller:
//   - URL (/admin/<module>) is the source of truth
//   - no window.erpApp — views use the router and store hooks directly

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { hydrate } from '@/lib/store';
import { MODULES, isModule } from '@/lib/modules';
import { ModalProvider } from '@/components/ui/ModalProvider';
import { ToastHost } from '@/components/ui/ToastHost';
import { ModuleSkeleton } from '@/components/ui/ModuleSkeleton';
import Ic from '@/components/ui/Ic';
import Sidebar from './Sidebar';
import CommandPalette from './CommandPalette';
import { NotificationsPanel, NotificationBell } from './NotificationsPanel';

export function AdminShell({ children }) {
    const pathname = usePathname();
    const moduleId = isModule(pathname?.split('/')[2]) ? pathname.split('/')[2] : 'dashboard';
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [paletteOpen, setPaletteOpen] = useState(false);
    const [notifOpen, setNotifOpen] = useState(false);
    const contentRef = useRef(null);

    // Hydrate the store from localStorage once, on the client.
    useEffect(() => { hydrate(); }, []);

    // Reset transient UI when the module changes. State is adjusted during
    // render (the React pattern for resets driven by the current URL) — no
    // setState-in-effect needed.
    const [prevModuleId, setPrevModuleId] = useState(moduleId);
    if (prevModuleId !== moduleId) {
        setPrevModuleId(moduleId);
        setMobileOpen(false);
        setNotifOpen(false);
    }

    // Scroll the window and the sidebar nav back to the top on navigation
    useEffect(() => {
        window.scrollTo({ top: 0 });
        contentRef.current?.querySelector('.sidebar-nav')?.scrollTo(0, 0);
    }, [moduleId]);

    // Global keyboard shortcuts: Ctrl/Cmd+K and "/" open the palette
    useEffect(() => {
        const onKey = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setPaletteOpen((v) => !v);
            }
            if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
                e.preventDefault();
                setPaletteOpen(true);
            }
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, []);

    const toggleSidebar = useCallback(() => setCollapsed((v) => !v), []);

    // body classes the CSS depends on (body.has-sidebar / sidebar-collapsed)
    useEffect(() => {
        document.body.classList.add('has-sidebar');
        document.body.classList.toggle('sidebar-collapsed', collapsed);
        return () => {
            document.body.classList.remove('has-sidebar', 'sidebar-collapsed');
        };
    }, [collapsed]);

    // close mobile menu on resize past the breakpoint
    useEffect(() => {
        let timer;
        const onResize = () => {
            clearTimeout(timer);
            timer = setTimeout(() => { if (window.innerWidth > 768) setMobileOpen(false); }, 250);
        };
        window.addEventListener('resize', onResize);
        return () => { window.removeEventListener('resize', onResize); clearTimeout(timer); };
    }, []);

    return (
        <ModalProvider>
            <div className={`app-container${mobileOpen ? ' mobile-menu-open' : ''}`}>
                <Sidebar onOpenPalette={() => setPaletteOpen(true)} />
                {/* sidebar behaviors are driven by classes the CSS expects */}
                <SidebarEffects collapsed={collapsed} mobileOpen={mobileOpen} onToggle={toggleSidebar} onMobileClose={() => setMobileOpen(false)} />

                <main className="main-content">
                    <div className="content-area" id="contentArea" ref={contentRef} tabIndex={-1}>
                        <a className="skip-link" href="#contentArea">Skip to content</a>
                        {children}
                    </div>

                    <div className="floating-actions">
                        <button
                            className="floating-btn"
                            id="mobileMenuBtn"
                            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
                            aria-expanded={mobileOpen}
                            aria-controls="sidebar"
                            title="Menu"
                            onClick={(e) => { e.stopPropagation(); setMobileOpen((v) => !v); }}
                        >
                            <Ic name="menu" width={18} height={18} />
                        </button>
                        <NotificationBell open={notifOpen} onToggle={() => setNotifOpen((v) => !v)} />
                    </div>
                </main>
            </div>

            <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
            <NotificationsPanel open={notifOpen} onClose={() => setNotifOpen(false)} />
            <ToastHost />
        </ModalProvider>
    );
}

/**
 * The ported CSS toggles .collapsed / .mobile-open on the sidebar element.
 * Rather than rewriting that CSS, this tiny component syncs those classes
 * from React state (and wires the toggle button once).
 */
function SidebarEffects({ collapsed, mobileOpen, onToggle, onMobileClose }) {
    useEffect(() => {
        const sidebar = document.getElementById('sidebar');
        if (!sidebar) return;
        sidebar.classList.toggle('collapsed', collapsed);
        sidebar.classList.toggle('mobile-open', mobileOpen);

        const btn = document.getElementById('sidebarToggle');
        btn?.addEventListener('click', onToggle);
        // clicking outside the sidebar on mobile closes it
        const onDoc = (e) => {
            if (window.innerWidth <= 768 && !sidebar.contains(e.target) && !document.getElementById('mobileMenuBtn')?.contains(e.target)) {
                onMobileClose();
            }
        };
        document.addEventListener('click', onDoc);
        // Escape closes the open mobile menu
        const onEsc = (e) => { if (e.key === 'Escape') onMobileClose(); };
        document.addEventListener('keydown', onEsc);
        // the closed mobile sidebar must not keep focus: inert while hidden
        const mobile = window.matchMedia('(max-width: 768px)');
        const syncInert = () => { sidebar.inert = mobile.matches && !mobileOpen; };
        syncInert();
        mobile.addEventListener('change', syncInert);
        return () => {
            btn?.removeEventListener('click', onToggle);
            document.removeEventListener('click', onDoc);
            document.removeEventListener('keydown', onEsc);
            mobile.removeEventListener('change', syncInert);
        };
    }, [collapsed, mobileOpen, onToggle, onMobileClose]);
    return null;
}

export default AdminShell;
