// UI primitives — React versions of the shared CSS classes.
// They render the exact same markup the vanilla demo produced, so the
// ported CSS files (app/styles/*.css) style them unchanged.

export function PageHeader({ title, description, children }) {
    return (
        <div className="page-header">
            <div>
                <h1 className="page-title">{title}</h1>
                {description ? <p className="page-description">{description}</p> : null}
            </div>
            {children ? <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>{children}</div> : null}
        </div>
    );
}

export function Btn({ variant = 'secondary', size, icon, children, type = 'button', ...rest }) {
    const cls = ['btn', `btn-${variant}`, size === 'sm' ? 'btn-sm' : ''].filter(Boolean).join(' ');
    return (
        <button type={type} className={cls} {...rest}>
            {icon ? <Ic name={icon} width={16} height={16} /> : null}
            {children}
        </button>
    );
}

export function IconBtn({ title, icon, d, ...rest }) {
    return (
        <button type="button" className="icon-btn" title={title} aria-label={title} {...rest}>
            <Ic name={icon} d={d} width={16} height={16} />
        </button>
    );
}

export function KpiGrid({ children }) {
    return <div className="kpi-grid">{children}</div>;
}

export function KpiCard({ label, value, change, dir, onClick, badge, style }) {
    const clickable = typeof onClick === 'function';
    return (
        <div
            className="kpi-card"
            onClick={onClick}
            onKeyDown={clickable ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } } : undefined}
            role={clickable ? 'button' : undefined}
            tabIndex={clickable ? 0 : undefined}
            style={style}
        >
            <div className="kpi-label">{label}</div>
            <div className="kpi-value">{value}</div>
            {change !== undefined ? (
                <div className={`kpi-change${dir ? ` ${dir}` : ''}`}>
                    {dir === 'positive' ? <Ic name="up" width={14} height={14} />
                        : dir === 'negative' ? <Ic name="down" width={14} height={14} /> : null}
                    {change}
                </div>
            ) : null}
            {badge}
        </div>
    );
}

export function StatusBadge({ status, tone = 'neutral' }) {
    return <span className={`status-badge status-${tone}`}>{status}</span>;
}

export function PriorityTag({ label, tone = 'Low' }) {
    return <span className={`priority-tag priority-${tone}`}>{label}</span>;
}

export function Card({ title, subtitle, actions, flush, children, className = '', style }) {
    return (
        <div className={`dashboard-card ${className}`} style={style}>
            <div className="card-header">
                <div>
                    {title ? <h2 className="card-title">{title}</h2> : null}
                    {subtitle ? <p className="card-subtitle">{subtitle}</p> : null}
                </div>
                {actions ? <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>{actions}</div> : null}
            </div>
            <div className={`card-content${flush ? ' flush' : ''}`}>{children}</div>
        </div>
    );
}

export function FiltersBar({ tabs, active, onTab, children }) {
    return (
        <div className="filters-bar">
            <div className="filter-tabs">
                {tabs.map((t) => (
                    <button
                        key={t.key}
                        type="button"
                        className={`filter-tab${active === t.key ? ' active' : ''}`}
                        aria-pressed={active === t.key}
                        onClick={() => onTab?.(t.key)}
                    >
                        {t.label}
                        {t.count !== undefined ? <span className="count">{t.count}</span> : null}
                    </button>
                ))}
            </div>
            {children ? <div className="filter-actions">{children}</div> : null}
        </div>
    );
}

export function SearchBox({ placeholder, value, onChange, id }) {
    return (
        <div className="search-box">
            <Ic name="search" width={16} height={16} />
            <input
                id={id}
                type="text"
                placeholder={placeholder}
                aria-label={placeholder || 'Search'}
                className="search-box-input"
                value={value ?? ''}
                onChange={onChange ? (e) => onChange(e.target.value) : undefined}
            />
        </div>
    );
}

export function SelectInput({ value, onChange, children, ariaLabel, id }) {
    return (
        <select
            id={id}
            className="select-input"
            aria-label={ariaLabel}
            value={value}
            onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        >
            {children}
        </select>
    );
}

export function Segmented({ options, value, onChange, id }) {
    return (
        <div className="segmented" id={id}>
            {options.map((o) => (
                <button
                    key={o.value}
                    type="button"
                    className={value === o.value ? 'active' : ''}
                    aria-pressed={value === o.value}
                    onClick={() => onChange?.(o.value)}
                >
                    {o.label}
                </button>
            ))}
        </div>
    );
}

export function EmptyState({ title = 'Nothing here', text, children }) {
    return (
        <div className="empty-state">
            {title ? <div className="es-title">{title}</div> : null}
            {text ? <div className="es-text">{text}</div> : null}
            {children}
        </div>
    );
}

export function TableContainer({ children, id }) {
    return (
        <div className="table-container" id={id}>
            <ScrollCue className="table-scroll">{children}</ScrollCue>
        </div>
    );
}

export function DataTable({ head, children }) {
    return (
        <table className="data-table">
            <thead><tr>{head.map((h, i) => <th key={i} style={h.style}>{h.label}</th>)}</tr></thead>
            <tbody>{children}</tbody>
        </table>
    );
}

export function Avatar({ children }) {
    return <div className="table-avatar">{children}</div>;
}

export function CellWithAvatar({ avatar, children, primary }) {
    return (
        <div className="table-cell-with-avatar">
            <Avatar>{avatar}</Avatar>
            <span className={primary ? 'table-primary' : undefined}>{children}</span>
        </div>
    );
}

export function DetailGrid({ children }) {
    return <div className="detail-grid">{children}</div>;
}

export function DetailItem({ label, children }) {
    return (
        <div className="detail-item">
            <div className="di-label">{label}</div>
            <div className="di-value">{children}</div>
        </div>
    );
}

export function DetailList({ children }) {
    return <div className="detail-list">{children}</div>;
}

export function DetailRow({ label, children }) {
    return (
        <div className="detail-row">
            <span className="dr-label">{label}</span>
            {children !== undefined && children !== null ? <span className="dr-value">{children}</span> : null}
        </div>
    );
}

export function ProgressBar({ value, style }) {
    return (
        <div className="progress-bar" style={style}>
            <div className="progress-fill" style={{ width: `${value}%` }} />
        </div>
    );
}

export function TeamAvatar({ children, title, size }) {
    return (
        <div className="team-avatar-sm" title={title} style={size ? { width: size, height: size, fontSize: size / 2.2 } : undefined}>
            {children}
        </div>
    );
}

export function Switch({ checked, onChange, id }) {
    return (
        <label className="switch">
            <input
                id={id}
                type="checkbox"
                checked={!!checked}
                onChange={onChange ? (e) => onChange(e.target.checked) : undefined}
            />
            <span className="switch-track" />
        </label>
    );
}

export function Accordion({ items, defaultOpen = 0 }) {
    // items: [{ title, content }]
    const [open, setOpen] = useReactState(items.map((_, i) => i === defaultOpen));
    return (
        <div className="accordion">
            {items.map((item, i) => (
                <div key={i} className={`accordion-item${open[i] ? ' open' : ''}`}>
                    <button type="button" className="accordion-trigger" onClick={() => setOpen(open.map((v, j) => (j === i ? !v : v)))}>
                        {item.title}
                        <Ic name="chevronDown" width={16} height={16} />
                    </button>
                    <div className="accordion-panel">{item.content}</div>
                </div>
            ))}
        </div>
    );
}

// local React import (kept here so the primitives file is self-contained)
import { useState as useReactState } from 'react';
import Ic from './Ic';
import ScrollCue from './ScrollCue';
