// Public page about the organization (root /).
// Ektazept, Inc. is the company this whole demo belongs to — its profile
// lives in lib/seeds.js (companyProfile, departments, locations, services
// catalog with plan tiers, client projects). Every name, price and number
// on this page comes from there: founded 2021, Portland OR + Austin TX,
// 91 people, six departments, SaaS platforms (POS / CRM / LMS) with their
// full tier ladders, plus rollout services and client projects.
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
    description: 'Ektazept, Inc. — business software & services. Founded 2021 in Portland, OR. 91 people, offices in Portland and Austin. SaaS plans from $39/mo; client projects in flight.',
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

// Platforms teaser — the three SaaS platforms (services seeds SRV-001/002/
// 003) with their real entry price and tier count. Full ladders in #plans.
const PLATFORMS = [
    { icon: 'box', name: 'POS System', sub: 'Retail & hospitality', price: 'from $59/mo', pill: '4 tiers' },
    { icon: 'customer', name: 'CRM Suite', sub: 'Sales & contacts', price: 'from $39/mo', pill: '4 tiers' },
    { icon: 'barChart', name: 'LMS Platform', sub: 'Courses & students', price: 'from $49/mo', pill: '4 tiers' },
];

// Full plan ladders — every tier and price verbatim from the services
// catalog. $0 renders as "Custom", matching ServicesView's convention.
// img: abstract product concept art per platform (AI-generated, same
// icy-blue glass language as the project banners, no readable text).
const PLANS_TIERS = [
    {
        icon: 'box', name: 'POS System', sub: 'Retail & hospitality', from: 59, img: '/images/landing/plan-pos.webp',
        desc: 'Point-of-sale platform for retail and hospitality, with inventory sync and offline mode.',
        tiers: [
            { name: 'Starter', price: '$59/mo' },
            { name: 'Shop', price: '$129/mo' },
            { name: 'Business', price: '$299/mo' },
            { name: 'Custom', price: 'Custom' },
        ],
    },
    {
        icon: 'customer', name: 'CRM Suite', sub: 'Sales & contacts', from: 39, img: '/images/landing/plan-crm.webp',
        desc: 'Sales pipeline, contact management, and marketing automation in one place.',
        tiers: [
            { name: 'Solo', price: '$39/mo' },
            { name: 'Pro', price: '$89/mo' },
            { name: 'Team', price: '$149/mo' },
            { name: 'Agency', price: '$299/mo' },
        ],
    },
    {
        icon: 'barChart', name: 'LMS Platform', sub: 'Courses & students', from: 49, img: '/images/landing/plan-lms.webp',
        desc: 'Course builder, student management, and payments for tutors and academies.',
        tiers: [
            { name: 'Tutor', price: '$49/mo' },
            { name: 'Academy', price: '$149/mo' },
            { name: 'Institute', price: '$399/mo' },
            { name: 'Enterprise', price: '$799/mo' },
        ],
    },
];

// Service engagements are quoted per project — these anchors are the real
// catalog prices (SRV-006…011), lowest tier where there are several.
const SVC_ANCHORS = [
    { label: 'System build', price: 'from $3,000' },
    { label: 'Setup & onboarding', price: '$500' },
    { label: 'Customization', price: '$40/hr' },
    { label: 'Data migration', price: 'from $1,000' },
    { label: 'Maintenance retainer', price: 'from $300/mo' },
    { label: 'Team training', price: '$300/session' },
];

// Client projects (projects seeds) — name, client, status, progress, team
// and window are public; budget/spent stay internal, off this page.
// Team initials map to the employees seeds (JS = John Smith, …).
// Banners are AI-generated abstract illustrations in the site's icy-blue
// glass language (no product claims); 1080w WebP in public/images/projects/.
const PROJECTS = [
    { icon: 'edit', client: 'Acme Corporation', name: 'Website redesign', status: 'In progress', cls: 'live', progress: 65, dates: 'Nov 2026 – Jan 2027', team: ['JS', 'MC', 'ED'], desc: 'Full redesign of the public site with a new design system.', img: '/images/projects/prj-website.webp' },
    { icon: 'phone', client: 'TechStart Inc', name: 'Mobile app', status: 'In progress', cls: 'live', progress: 40, dates: 'Dec 2026 – Feb 2027', team: ['SJ', 'DW'], desc: 'Cross-platform companion app for the main product.', img: '/images/projects/prj-mobile.webp' },
    { icon: 'link', client: 'Global Solutions', name: 'API integration', status: 'Completed', cls: 'done', progress: 100, dates: 'Oct 2026 – Dec 2026', team: ['JS', 'LA'], desc: 'Integrate billing webhooks with their ERP.', img: '/images/projects/prj-api.webp' },
    { icon: 'move', client: 'Innovation Labs', name: 'Cloud migration', status: 'Planning', cls: 'plan', progress: 15, dates: 'Jan 2027 – Mar 2027', team: ['MC', 'ED', 'DW'], desc: 'Move on-prem workloads to managed cloud.', img: '/images/projects/prj-cloud.webp' },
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
                        <a href="#projects">Projects</a>
                        <a href="#plans">Plans</a>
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
                        <a href="#plans" className="l-btn l-btn-glass">See plans</a>
                    </div>

                    {/* Platform-suite art — one visual band above the fact
                        cards; same glass language as the banners below. */}
                    <div className="l-hero-art">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/images/landing/hero-suite.webp" alt="Abstract illustration of the three Ektazept platforms" loading="eager" />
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
                            <b>Our platforms</b>
                            <span className="l-data-period">3 SaaS</span>
                        </div>
                        <p className="l-data-sub">Built in-house. Every tier and price lives in #plans below.</p>
                        <div className="l-data-rows">
                            {PLATFORMS.map((p) => (
                                <div className="l-data-row" key={p.name}>
                                    <span className="l-flow-icon"><Ic name={p.icon} width={18} height={18} /></span>
                                    <span className="l-data-name">{p.name}<small>{p.sub}</small></span>
                                    <span className="l-data-amount">{p.price}</span>
                                    <span className="l-plan">{p.pill}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* Projects we did */}
            <section className="l-section l-container" id="projects">
                <div className="l-section-head">
                    <span className="l-kicker">Projects</span>
                    <h2>Work in flight, <span className="l-accent-word">work delivered.</span></h2>
                    <p className="l-lede">
                        Four engagements right now across our clients — two in flight, one delivered
                        and one ramping. The same delivery teams that built the platforms run these.
                    </p>
                </div>
                <div className="l-projects-grid">
                    {PROJECTS.map((p) => (
                        <article className="l-project" key={p.name}>
                            <div className="l-project-banner">
                                {/* AI-generated abstract illustration — same
                                    no-next/image idiom as the brand logo. */}
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={p.img} alt="" loading="lazy" />
                                <span className={`l-status l-status-${p.cls}`}>{p.status}</span>
                            </div>
                            <div className="l-project-body">
                                <div className="l-project-top">
                                    <span className="l-project-icon"><Ic name={p.icon} width={20} height={20} /></span>
                                    <span className="l-project-window">{p.dates}</span>
                                </div>
                                <h3>{p.name}</h3>
                                <p className="l-project-client">{p.client}</p>
                                <p className="l-project-desc">{p.desc}</p>
                                <div className="l-project-progress">
                                    <div className="l-progress-track"><i style={{ width: `${p.progress}%` }} /></div>
                                    <span className="l-progress-num">{p.progress}%</span>
                                </div>
                                <div className="l-project-meta">
                                    <span className="l-project-team">
                                        {p.team.map((t) => <i key={t}>{t}</i>)}
                                    </span>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            </section>

            {/* Plans */}
            <section className="l-section l-container" id="plans">
                <div className="l-section-head">
                    <span className="l-kicker">Plans</span>
                    <h2>Pick a tier. <span className="l-accent-word">Or talk to us.</span></h2>
                    <p className="l-lede">
                        Every platform ships in four tiers, from a first workspace to an unlimited
                        roll-out — and services are quoted per engagement.
                    </p>
                </div>
                <div className="l-plans-grid">
                    {PLANS_TIERS.map((pl) => (
                        <div className="l-plan-card" key={pl.name}>
                            <div className="l-plan-card-banner">
                                {/* AI-generated abstract concept art; same
                                    no-next/image idiom as the rest. */}
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={pl.img} alt="" loading="lazy" />
                            </div>
                            <div className="l-plan-card-body">
                                <div className="l-plan-card-head">
                                    <span className="l-flow-icon"><Ic name={pl.icon} width={18} height={18} /></span>
                                    <div>
                                        <b>{pl.name}</b>
                                        <small>{pl.sub}</small>
                                    </div>
                                    <span className="l-plan">from ${pl.from}/mo</span>
                                </div>
                                <p className="l-plan-card-desc">{pl.desc}</p>
                                <ul className="l-tier-list">
                                    {pl.tiers.map((t) => (
                                        <li key={t.name}>
                                            <span>{t.name}</span>
                                            <b>{t.price}</b>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    ))}
                </div>
                <div className="l-svc-strip">
                    <span className="l-svc-title">Services, per engagement</span>
                    <div className="l-svc-rows">
                        {SVC_ANCHORS.map((a) => (
                            <div className="l-svc-row" key={a.label}>
                                <span>{a.label}</span>
                                <b>{a.price}</b>
                            </div>
                        ))}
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

            {/* Contact — art backdrop under the navy banner */}
            <section className="l-banner" id="contact">
                <div className="l-banner-inner">
                    <div className="l-banner-art" aria-hidden="true">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/images/landing/contact-wave.webp" alt="" loading="lazy" />
                    </div>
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
