import Link from 'next/link';

export default function NotFound() {
    return (
        <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#F4F5F8', fontFamily: 'Figtree, system-ui, sans-serif' }}>
            <div style={{ background: '#fff', border: '1px solid #E6E8EF', borderRadius: 14, padding: 48, maxWidth: 420, textAlign: 'center' }}>
                <h1 style={{ fontSize: 22, fontWeight: 600, color: '#1B1D26', marginBottom: 8 }}>Page not found</h1>
                <p style={{ color: '#54586B', fontSize: 14, lineHeight: 1.6, marginBottom: 24 }}>
                    The page you are looking for does not exist. The dashboard lives under <code>/admin</code>.
                </p>
                <Link
                    href="/admin/dashboard"
                    style={{ display: 'inline-block', background: '#2B4ACB', color: '#fff', textDecoration: 'none', fontWeight: 600, fontSize: 14, padding: '10px 18px', borderRadius: 10 }}
                >
                    Go to dashboard
                </Link>
            </div>
        </div>
    );
}
