// /admin — the dashboard root. Redirects to /admin/dashboard.
import { redirect } from 'next/navigation';

export default function AdminIndexPage() {
    redirect('/admin/dashboard');
}
