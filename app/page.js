// Public landing page — now the root of the site (/).
// Design refs in upload/ + spec in docs/DESIGN_AUDIT.md:
//   · "Ektazept Glassmorphism Startup Homepage" — icy-blue gradient, glass
//     panels, frosted 4-item strip, tech tile grid, dark banner CTA
//   · "Blue Parrot Fintech (NIVORA)" — giant brand watermark behind the hero,
//     flanking glass data cards, all-caps headings, deep-navy bottom CTA
// Content is real: module names/descriptions mirror the ERP modules in
// lib/store.js; the CTA routes to /admin/dashboard, which exists.

import Link from 'next/link';
import './styles/landing.css';
import Ic from '@/components/ui/Ic';

export const metadata = {
    title: 'Ektazept — Run your entire business in one workspace',
    description: 'CRM, sales, orders, invoicing, finance, projects, HR and support in one modern workspace. Built for teams that move fast.',
};

const MODULES = [
    { icon: 'customer', name: 'CRM & Sales', blurb: 'Pipelines, quotes and follow-ups without the spreadsheet gymnastics.' },
    { icon: 'box', name: 'Orders & Invoices', blurb: 'Fulfilment and billing that stay in step, from quote to paid.' },
    { icon: 'payment', name: 'Finance', blurb: 'Expenses and payments with live budget utilisation.' },
    { icon: 'barChart', name: 'Projects & Analytics', blurb: 'Board, list and timeline views with live KPIs on top.' },
    { icon: 'idBadge', name: 'HR & Support', blurb: 'People, leave and helpdesk tickets in the same place.' },
];

const LEDGER = [
    { icon: 'customer', name: 'Acme Corp', sub: 'INV-1042 · Web renewal', amount: '$2,450.00', status: 'Paid' },
    { icon: 'box', name: 'Bluefin Ltd', sub: 'INV-1041 · Order #3326', amount: '$1,890.00', status: 'Paid' },
    { icon: 'barChart', name: 'Northwind', sub: 'INV-1040 · Retainer', amount: '$3,200.00', status: 'Paid' },
];

// Modules data card — "Team payments", from the NIVORA reference (Design /
// Development / Marketing rows with Paid pills). Distinct from the hero LEDGER.
const PAYROLL = [
    { icon: 'user', name: 'Design Team', sub: '4 people · May cycle', amount: '$8,400.00', status: 'Paid' },
    { icon: 'edit', name: 'Development', sub: '6 people · May cycle', amount: '$12,750.00', status: 'Paid' },
    { icon: 'barChart', name: 'Marketing', sub: '3 people · May cycle', amount: '$4,200.00', status: 'Paid' },
];

const TECH = [
    { initials: 'Nx', bg: '#1B1D26', name: 'Next.js', sub: 'App router' },
    { initials: 'Re', bg: '#0E74C4', name: 'React', sub: 'UI runtime' },
    { initials: 'Js', bg: '#E8B324', name: 'Node.js', sub: 'Services' },
    { initials: 'Pg', bg: '#2F6DA3', name: 'PostgreSQL', sub: 'System of record' },
    { initials: 'Py', bg: '#316EA0', name: 'Python', sub: 'Data & jobs' },
    { initials: 'Aw', bg: '#D25404', name: 'AWS', sub: 'Infrastructure' },
    { initials: 'Dk', bg: '#2496ED', name: 'Docker', sub: 'Containers' },
    { initials: 'Gh', bg: '#1B1D26', name: 'GitHub Actions', sub: 'CI/CD' },
];

const Spark = () => {
    // 8-bar mini chart; heights are a fixed, hand-tuned series
    const heights = [28, 44, 36, 58, 50, 66, 60, 74];
    return (
        <div className="l-card-spark" aria-hidden="true">
            {heights.map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}
        </div>
    );
};

export default function LandingPage() {
    return (
        <div id="landing">
            <div className="blob blob-a" aria-hidden="true" />
            <div className="blob blob-b" aria-hidden="true" />
            <div className="blob blob-c" aria-hidden="true" />

            {/* Nav */}
            <header className="l-nav">
                <div className="l-container l-nav-inner">
                    <Link href="/" className="l-brand" aria-label="Ektazept home">
                        <svg className="l-brand-mark" viewBox="0 0 40 40" aria-hidden="true">
                            <rect x="2" y="2" width="36" height="36" rx="11" fill="#2B4ACB" />
                            <rect x="2" y="2" width="36" height="36" rx="11" fill="url(#lg)" opacity="0.35" />
                            <defs>
                                <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
                                    <stop offset="0" stopColor="#7EA6F2" />
                                    <stop offset="1" stopColor="#2B4ACB" stopOpacity="0" />
                                </linearGradient>
                            </defs>
                            <path d="M12 28.5V11.5h8.6c3.4 0 5.5 1.5 5.5 4.1 0 1.9-1 3.2-2.7 3.8 2.2.5 3.6 2 3.6 4.4 0 3-2.3 4.7-6 4.7H12Zm4-10.1h4.2c1.7 0 2.7-.8 2.7-2.1s-1-2-2.7-2H16v4.1Zm0 6.9h4.7c1.9 0 3-.9 3-2.3s-1.1-2.3-3-2.3H16v4.6Z" fill="#fff" />
                        </svg>
                        Ektazept
                    </Link>
                    <nav className="l-nav-links" aria-label="Site">
                        <a href="#modules">Modules</a>
                        <a href="#stack">Stack</a>
                        <a href="#start">Get started</a>
                    </nav>
                    <div className="l-nav-cta">
                        <Link href="/admin/dashboard" className="l-btn l-btn-primary">
                            Open workspace
                            <Ic name="upArrow" width={14} height={14} className="l-arrow" />
                        </Link>
                    </div>
                </div>
            </header>

            {/* Hero */}
            <section className="l-hero">
                {/* watermark is a direct child of .l-hero (NOT .l-hero-inner,
                    which is position:relative) so it anchors to the hero's
                    padding box, above the content band */}
                <span className="l-watermark" aria-hidden="true">EKTazept</span>
                <div className="l-container l-hero-inner">
                    <span className="l-badge">One workspace · Every team</span>
                    <h1>Run the whole business, <span className="l-accent-word">not the admin.</span></h1>
                    <p className="l-hero-sub">
                        CRM, sales, orders, invoicing, finance, projects, HR and support — one
                        login, one source of truth. Built for teams that move fast.
                    </p>
                    <div className="l-hero-ctas">
                        <Link href="/admin/dashboard" className="l-btn l-btn-primary">
                            Explore the demo
                            <Ic name="upArrow" width={15} height={15} className="l-arrow" />
                        </Link>
                        <a href="#modules" className="l-btn l-btn-glass">See modules</a>
                    </div>

                    <div className="l-hero-cards">
                        <div className="l-glass-card l-card-balance">
                            <span className="l-card-label">Revenue · this month</span>
                            <span className="l-card-value">$86,420 <span className="l-up">+18%</span></span>
                            <Spark />
                        </div>
                        <div className="l-glass-card l-card-flow">
                            {LEDGER.map((r) => (
                                <div className="l-flow-row" key={r.name}>
                                    <span className="l-flow-icon"><Ic name={r.icon} width={18} height={18} /></span>
                                    <span className="l-flow-main">
                                        <span className="l-flow-name">{r.name}</span>
                                        <span className="l-flow-sub">{r.sub}</span>
                                    </span>
                                    <span className="l-flow-amount">{r.amount}</span>
                                    <span className="l-paid">{r.status} ✓</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="l-strip">
                        <div className="l-strip-inner">
                            <div className="l-strip-item">
                                <Ic name="barChart" width={26} height={26} />
                                <b>Live KPIs</b>
                                <span>Every module, real data</span>
                            </div>
                            <div className="l-strip-item">
                                <Ic name="card" width={26} height={26} />
                                <b>Invoicing built-in</b>
                                <span>Quote to payment</span>
                            </div>
                            <div className="l-strip-item">
                                <Ic name="calendarCheck" width={26} height={26} />
                                <b>Team calendar</b>
                                <span>Leave and bookings</span>
                            </div>
                            <div className="l-strip-item">
                                <Ic name="warn" width={26} height={26} />
                                <b>Overdue alerts</b>
                                <span>Nothing slips</span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Modules */}
            <section className="l-section l-container" id="modules">
                <div className="l-section-head">
                    <span className="l-kicker">Modules</span>
                    <h2>Every team, <span className="l-accent-word">one login.</span></h2>
                    <p className="l-lede">
                        The modules below ship in the demo workspace — no add-ons, no
                        integrations to wire first. Open the workspace and every screen is
                        already populated and working.
                    </p>
                </div>
                <div className="l-modules-grid">
                    <div className="l-modules-list">
                        {MODULES.map((m) => (
                            <div className="l-module" key={m.name}>
                                <span className="l-module-icon"><Ic name={m.icon} width={22} height={22} /></span>
                                <div>
                                    <b>{m.name}</b>
                                    <span>{m.blurb}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="l-data-card">
                        <div className="l-data-head">
                            <b>Team payments</b>
                            <span className="l-data-period">This month ▾</span>
                        </div>
                        <p className="l-data-sub">Payroll runs cleared across teams — HR view.</p>
                        <div className="l-data-rows">
                            {PAYROLL.map((r) => (
                                <div className="l-data-row" key={r.name}>
                                    <span className="l-flow-icon"><Ic name={r.icon} width={18} height={18} /></span>
                                    <span className="l-data-name">{r.name}<small>{r.sub}</small></span>
                                    <span className="l-data-amount">{r.amount}</span>
                                    <span className="l-paid">{r.status} ✓</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* Stack */}
            <section className="l-section l-container" id="stack">
                <div className="l-section-head">
                    <span className="l-kicker">Stack</span>
                    <h2>Boring where it counts. <span className="l-accent-word">Modern everywhere else.</span></h2>
                    <p className="l-lede">
                        A conventional, well-lit stack — the same technologies this demo runs on
                        in production. Fewer surprises at 2am.
                    </p>
                </div>
                <div className="l-tech-grid">
                    {TECH.map((t) => (
                        <div className="l-tech-tile" key={t.name}>
                            <span className="l-tech-dot" style={{ background: t.bg }}>{t.initials}</span>
                            <div>
                                <b>{t.name}</b>
                                <span>{t.sub}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Dark CTA */}
            <section className="l-banner" id="start">
                <div className="l-banner-inner">
                    <svg className="l-banner-globe" viewBox="0 0 200 200" aria-hidden="true">
                        <circle cx="100" cy="100" r="96" fill="none" stroke="currentColor" strokeWidth="1.4" />
                        <ellipse cx="100" cy="100" rx="96" ry="38" fill="none" stroke="currentColor" strokeWidth="1.1" />
                        <ellipse cx="100" cy="100" rx="40" ry="96" fill="none" stroke="currentColor" strokeWidth="1.1" />
                        <path d="M18 88c30 8 56-6 84 2s54 26 80 18" fill="none" stroke="currentColor" strokeWidth="1.6" />
                        <path d="M22 118c28-6 52 10 80 4s56-22 76-14" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
                    </svg>
                    <h2>Start running the business today.</h2>
                    <p>
                        The full workspace is open in this demo — every module populated, every
                        flow working. Take it for a spin; no signup wall.
                    </p>
                    <Link href="/admin/dashboard" className="l-btn l-btn-glass">
                        Open workspace
                        <Ic name="upArrow" width={15} height={15} className="l-arrow" />
                    </Link>
                </div>
            </section>

            {/* Footer */}
            <footer className="l-footer">
                <div className="l-container l-footer-inner">
                    <span>© 2026 Ektazept. Built as a demo workspace.</span>
                    <a href="mailto:hello@ektazept.example">hello@ektazept.example</a>
                </div>
            </footer>
        </div>
    );
}
