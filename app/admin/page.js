import { redirect } from 'next/navigation';

// /admin -> dashboard. The dashboard itself is rendered by app/admin/[module].
export default function AdminIndexPage() {
    redirect('/admin/dashboard');
}
