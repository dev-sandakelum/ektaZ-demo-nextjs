// Public page about the organization (root /).
// Ektazept, Inc. is the company this whole demo belongs to — its profile
// lives in lib/seeds.js (companyProfile, departments, locations, service
// catalog). Every name and number on this page comes from there:
// founded 2021, Portland OR + Austin TX, 91 people, six departments,
// SaaS platforms (POS / CRM / LMS) plus rollout services.
//
// This page is for visitors who just want to know about Ektazept. The
// internal system that runs the company is a separate thing at /admin
// (staff only) — it appears here solely as a quiet "Staff sign-in" link.
//
// Visual language from upload/ refs: icy-blue glass, brand watermark,
// frosted strip, navy banner.

import Link from 'next/link';
import './styles/landing.css';
import Ic from '@/components/ui/Ic';

export const metadata = {
    title: 'Ektazept — about us',
    description: 'Ektazept, Inc. — business software & services. Founded 2021 in Portland, OR. 91 people across six departments, with offices in Portland and Austin.',
};

// Company facts — lib/seeds.js: companyProfile, departments, locations.
const GLANCE = [
    { icon: 'clock', name: 'Founded', sub: 'Portland, Oregon', value: '2021' },
    { icon: 'user', name: 'People', sub: 'Six departments', value: '91' },
    { icon: 'box', name: 'Offices', sub: 'Portland HQ · Austin, TX', value: '2' },
];

const OFFICES = [
    { name: 'HQ — Portland', sub: '1200 SW Market St, Portland, OR', value: '71 people' },
    { name: 'Austin office', sub: '3300 Congress Ave, Austin, TX', value: '20 people' },
];

// What we do — one line each (service catalog, lib/seeds.js).
const LINES = [
    { icon: 'box', b: 'SaaS platforms', span: 'POS, CRM & LMS — built in-house' },
    { icon: 'edit', b: 'System build', span: 'Design & rollout' },
    { icon: 'move', b: 'Data migration', span: 'Legacy systems, moved over' },
    { icon: 'star', b: 'Care & retainers', span: 'Support that stays' },
];

// The five things we do, in detail (services + deals seeds).
const SERVICES = [
    { icon: 'box', b: 'SaaS platforms', span: 'POS System, CRM Suite and LMS Platform — our own products, built and run in-house.' },
    { icon: 'edit', b: 'System build', span: 'Design and rollout of the full platform for each customer.' },
    { icon: 'move', b: 'Data migration', span: 'Moving customers off legacy systems onto the new stack.' },
    { icon: 'star', b: 'Maintenance retainers', span: 'Ongoing care plans after go-live.' },
    { icon: 'chat', b: 'Support tools', span: 'Multi-channel helpdesk for every customer.' },
];

// Entry plans from the public catalog (services seeds: Starter/Solo/Tutor).
const PLANS = [
    { icon: 'box', name: 'POS System', sub: 'Point of sale', price: '$59/mo', plan: 'Starter' },
    { icon: 'customer', name: 'CRM Suite', sub: 'Sales & contacts', price: '$39/mo', plan: 'Solo' },
    { icon: 'barChart', name: 'LMS Platform', sub: 'Learning platform', price: '$49/mo', plan: 'Tutor' },
];

// Departments with their heads (departments seeds) — dot colors echo the
// original tech-tile palette.
const DEPARTMENTS = [
    { code: 'En', bg: '#1B1D26', name: 'Engineering', head: 'John Smith', people: 42 },
    { code: 'Pr', bg: '#0E74C4', name: 'Product', head: 'Sarah Johnson', people: 11 },
    { code: 'Sa', bg: '#E8B324', name: 'Sales', head: 'Mike Chen', people: 18 },
    { code: 'Ma', bg: '#2F6DA3', name: 'Marketing', head: 'David Wilson', people: 9 },
    { code: 'Hr', bg: '#12805C', name: 'Human Resources', head: 'Emily Davis', people: 5 },
    { code: 'Fi', bg: '#D25404', name: 'Finance', head: 'Lisa Anderson', people: 6 },
];

export default function AboutPage() {
    return (
        <div id="landing">
            <div className="blob blob-a" aria-hidden="true" />
            <div className="blob blob-b" aria-hidden="true" />
            <div className="blob blob-c" aria-hidden="true" />

            {/* Nav */}
            <header className="l-nav">
                <div className="l-container l-nav-inner">
                    <Link href="/" className="l-brand" aria-label="Ektazept home">
                        {/* Real project logo (same file the admin sidebar and
                            OrganizationView use), rounded like a tile. */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img className="l-brand-logo" src="/images/favicon.png" alt="Ektazept logo" />
                        Ektazept
                    </Link>
                    <nav className="l-nav-links" aria-label="About this company">
                        <a href="#about">About</a>
                        <a href="#work">Work</a>
                        <a href="#team">Team</a>
                        <a href="#contact">Contact</a>
                    </nav>
                    {/* Quiet staff entry — the internal system is not this
                        page's business; it just needs a door. */}
                    <div className="l-nav-cta">
                        <Link href="/admin/dashboard" className="l-signin">
                            <Ic name="user" width={14} height={14} />
                            Staff sign-in
                        </Link>
                    </div>
                </div>
            </header>

            {/* Hero — who Ektazept is */}
            <section className="l-hero" id="about">
                {/* watermark is a direct child of .l-hero (NOT .l-hero-inner,
                    which is position:relative) so it anchors to the hero's
                    padding box, above the content band */}
                <span className="l-watermark" aria-hidden="true">EKTazept</span>
                <div className="l-container l-hero-inner">
                    <span className="l-badge">Ektazept, Inc. · est. 2021</span>
                    <h1>We build business software. <span className="l-accent-word">We run on it too.</span></h1>
                    <p className="l-hero-sub">
                        Ektazept, Inc. is a business-software company founded in Portland in 2021.
                        From offices in Portland and Austin, 91 people across six departments build
                        SaaS platforms — POS, CRM and LMS — and deliver the services that roll them out.
                    </p>
                    <div className="l-hero-ctas">
                        <a href="#work" className="l-btn l-btn-primary">
                            See what we do
                            <Ic name="upArrow" width={15} height={15} className="l-arrow" />
                        </a>
                        <a href="#team" className="l-btn l-btn-glass">Meet the team</a>
                    </div>

                    <div className="l-hero-cards">
                        <div className="l-glass-card l-card-flow">
                            <span className="l-card-label">At a glance</span>
                            {GLANCE.map((r) => (
                                <div className="l-flow-row" key={r.name}>
                                    <span className="l-flow-icon"><Ic name={r.icon} width={18} height={18} /></span>
                                    <span className="l-flow-main">
                                        <span className="l-flow-name">{r.name}</span>
                                        <span className="l-flow-sub">{r.sub}</span>
                                    </span>
                                    <span className="l-flow-amount">{r.value}</span>
                                </div>
                            ))}
                        </div>
                        <div className="l-glass-card l-card-flow">
                            <span className="l-card-label">Where we are</span>
                            {OFFICES.map((o) => (
                                <div className="l-flow-row" key={o.name}>
                                    <span className="l-flow-icon"><Ic name="box" width={18} height={18} /></span>
                                    <span className="l-flow-main">
                                        <span className="l-flow-name">{o.name}</span>
                                        <span className="l-flow-sub">{o.sub}</span>
                                    </span>
                                    <span className="l-flow-amount">{o.value}</span>
                                </div>
                            ))}
                            <p className="l-card-note">Both offices run the company on the same internal system — sales to support.</p>
                        </div>
                    </div>

                    <div className="l-strip">
                        <div className="l-strip-inner">
                            {LINES.map((s) => (
                                <div className="l-strip-item" key={s.b}>
                                    <Ic name={s.icon} width={26} height={26} />
                                    <b>{s.b}</b>
                                    <span>{s.span}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* What we do */}
            <section className="l-section l-container" id="work">
                <div className="l-section-head">
                    <span className="l-kicker">What we do</span>
                    <h2>Products first. <span className="l-accent-word">Services around them.</span></h2>
                    <p className="l-lede">
                        Our platforms are built in-house and billed as simple entry plans. Around
                        them, our services teams design the rollout, move the data and stay on as
                        support.
                    </p>
                </div>
                <div className="l-modules-grid">
                    <div className="l-modules-list">
                        {SERVICES.map((s) => (
                            <div className="l-module" key={s.b}>
                                <span className="l-module-icon"><Ic name={s.icon} width={22} height={22} /></span>
                                <div>
                                    <b>{s.b}</b>
                                    <span>{s.span}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="l-data-card">
                        <div className="l-data-head">
                            <b>Product catalog</b>
                            <span className="l-data-period">entry plans</span>
                        </div>
                        <p className="l-data-sub">SaaS entry plans from the catalog — where every product starts.</p>
                        <div className="l-data-rows">
                            {PLANS.map((p) => (
                                <div className="l-data-row" key={p.name}>
                                    <span className="l-flow-icon"><Ic name={p.icon} width={18} height={18} /></span>
                                    <span className="l-data-name">{p.name}<small>{p.sub}</small></span>
                                    <span className="l-data-amount">{p.price}</span>
                                    <span className="l-plan">{p.plan}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* Team */}
            <section className="l-section l-container" id="team">
                <div className="l-section-head">
                    <span className="l-kicker">Team</span>
                    <h2>Six departments, <span className="l-accent-word">91 people.</span></h2>
                    <p className="l-lede">
                        Engineering builds the platforms; Product, Sales, Marketing, HR and Finance
                        take them to customers and keep the company running.
                    </p>
                </div>
                <div className="l-team-grid">
                    {DEPARTMENTS.map((d) => (
                        <div className="l-tech-tile" key={d.name}>
                            <span className="l-tech-dot" style={{ background: d.bg }}>{d.code}</span>
                            <div>
                                <b>{d.name}</b>
                                <span>{d.head} · {d.people} people</span>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Contact */}
            <section className="l-banner" id="contact">
                <div className="l-banner-inner">
                    <svg className="l-banner-globe" viewBox="0 0 200 200" aria-hidden="true">
                        <circle cx="100" cy="100" r="96" fill="none" stroke="currentColor" strokeWidth="1.4" />
                        <ellipse cx="100" cy="100" rx="96" ry="38" fill="none" stroke="currentColor" strokeWidth="1.1" />
                        <ellipse cx="100" cy="100" rx="40" ry="96" fill="none" stroke="currentColor" strokeWidth="1.1" />
                        <path d="M18 88c30 8 56-6 84 2s54 26 80 18" fill="none" stroke="currentColor" strokeWidth="1.6" />
                        <path d="M22 118c28-6 52 10 80 4s56-22 76-14" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
                    </svg>
                    <h2>Get in touch.</h2>
                    <p>
                        Questions about plans, product or support — write to us and the right
                        team answers.
                    </p>
                    <a href="mailto:billing@ektazept.io" className="l-btn l-btn-glass">
                        <Ic name="mail" width={15} height={15} className="l-arrow" />
                        billing@ektazept.io
                    </a>
                </div>
            </section>

            {/* Footer */}
            <footer className="l-footer">
                <div className="l-container l-footer-inner">
                    <span className="l-footer-brand">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/images/favicon.png" alt="" />
                        Ektazept
                    </span>
                    <div className="l-footer-right">
                        <span>© 2026 Ektazept, Inc.</span>
                        <a href="mailto:billing@ektazept.io">billing@ektazept.io</a>
                        <Link href="/admin/dashboard" className="l-signin">Staff sign-in</Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
