// ModuleSkeletons — the loading placeholders shown while a module chunk
// downloads (app/admin/[module]/loading.js). Ported from the skeleton
// renderers in the vanilla app.js.

export function KpiSkeleton() {
    return (
        <div className="skeleton-dashboard">
            <div className="skeleton-kpi-row">
                {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="skeleton-kpi-card">
                        <div className="skeleton" />
                        <div className="skeleton" />
                        <div className="skeleton" />
                    </div>
                ))}
            </div>
            <div className="module-loader">
                <div className="loader-spinner" />
                <p>Loading…</p>
            </div>
        </div>
    );
}

export function TableSkeleton() {
    return (
        <>
            <div className="skeleton-table">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                    <div key={i} className="skeleton-table-row">
                        {[0, 1, 2, 3, 4].map((j) => <div key={j} className="skeleton" />)}
                    </div>
                ))}
            </div>
            <div className="module-loader">
                <div className="loader-spinner" />
                <p>Loading…</p>
            </div>
        </>
    );
}

export function CardSkeleton() {
    return (
        <>
            <div className="skeleton-cards">
                {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="skeleton-card">
                        <div className="skeleton" style={{ height: 16, width: '60%', marginBottom: 14 }} />
                        <div className="skeleton" style={{ height: 12, width: '90%', marginBottom: 8 }} />
                        <div className="skeleton" style={{ height: 12, width: '40%' }} />
                    </div>
                ))}
            </div>
            <div className="module-loader">
                <div className="loader-spinner" />
                <p>Loading…</p>
            </div>
        </>
    );
}

export function GenericSkeleton() {
    return (
        <>
            <div className="skeleton" style={{ height: 32, width: 220, marginBottom: 20 }} />
            <div className="skeleton" style={{ height: 280, width: '100%' }} />
            <div className="module-loader">
                <div className="loader-spinner" />
                <p>Loading…</p>
            </div>
        </>
    );
}

export function ModuleSkeleton({ kind = 'generic' }) {
    if (kind === 'kpi') return <KpiSkeleton />;
    if (kind === 'table') return <TableSkeleton />;
    if (kind === 'cards') return <CardSkeleton />;
    return <GenericSkeleton />;
}

export default ModuleSkeleton;
