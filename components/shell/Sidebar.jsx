'use client';

// Sidebar — React port of the original aside#sidebar: logo, search entry
// (opens the command palette), 11 nav sections with the same icons, and the
// admin user footer. Active item derives from the URL.

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NAV_SECTIONS, MODULES } from '@/lib/modules';
import Ic from '@/components/ui/Ic';
import { NAV_ICONS } from './navIcons';
import { useCollection } from '@/lib/store';

export function Sidebar({ onOpenPalette }) {
    const pathname = usePathname();
    const active = MODULES[pathname?.split('/')[2]] ? pathname.split('/')[2] : 'dashboard';
    // Orders badge: live count of orders not yet completed (falls back to the
    // static value until the store hydrates).
    const orders = useCollection('orders');
    const ordersBadge = MODULES.orders.badge;
    const liveOrdersBadge = orders.length ? String(orders.filter((o) => o.status && o.status !== 'Completed').length) : null;
    const badge = (id) => (id === 'orders' ? (liveOrdersBadge ?? String(ordersBadge)) : (MODULES[id].badge ? String(MODULES[id].badge) : null));

    return (
        <aside className="sidebar" id="sidebar">
            <div className="sidebar-header">
                <Link href="/admin/dashboard" className="logo" aria-label="Ektazept home">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/images/favicon.png" alt="Ektazept Logo" />
                    <span className="logo-text">Ektazept</span>
                </Link>
                <button className="sidebar-toggle" id="sidebarToggle" aria-label="Toggle sidebar">
                    <Ic name="sidebar" width={18} height={18} />
                </button>
            </div>

            <nav className="sidebar-nav" aria-label="Modules">
                <button type="button" className="nav-search-btn" id="navSearchBtn" aria-label="Open command palette (Ctrl+K)" onClick={onOpenPalette}>
                    <span className="nav-icon"><Ic name="search" width={18} height={18} /></span>
                    <span className="nav-label">Search</span>
                    <span className="nav-search-kbd">⌘K</span>
                </button>
                {NAV_SECTIONS.map((section) => (
                    <div className="nav-section" key={section.title}>
                        <div className="nav-section-title">{section.title}</div>
                        {section.items.map((id) => (
                            <Link
                                key={id}
                                href={`/admin/${id}`}
                                className={`nav-item${id === active ? ' active' : ''}`}
                                data-module={id}
                            >
                                <span className="nav-icon">
                                    <NavIcon name={NAV_ICONS[id]} />
                                </span>
                                <span className="nav-label">{MODULES[id].label}</span>
                                {badge(id) ? <span className="nav-badge">{badge(id)}</span> : null}
                            </Link>
                        ))}
                    </div>
                ))}
            </nav>

            <div className="sidebar-footer">
                <div className="side-user" role="button" tabIndex={0}>
                    <div className="side-avatar">AD</div>
                    <div className="side-user-info">
                        <div className="side-user-name">Admin</div>
                        <div className="side-user-email">admin@ektazept.io</div>
                    </div>
                    <Ic name="logout" width={16} height={16} />
                </div>
            </div>
        </aside>
    );
}

function NavIcon({ name }) {
    return <Ic name={null} paths={name} width={18} height={18} />;
}

export default Sidebar;
