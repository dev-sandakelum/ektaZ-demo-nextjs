// /admin layout — wraps every admin route in the application shell.
// The shell (client) owns the sidebar, floating actions, command palette,
// notifications, toasts, and modals; the page below it renders the module.

import AdminShell from '@/components/shell/AdminShell';

import '../styles/modules.css';
import '../styles/table.css';
import '../styles/components.css';
import '../styles/invoice.css';
import '../styles/orders.css';
import '../styles/employees.css';
import '../styles/calendar.css';
import '../styles/projects.css';

export default function AdminLayout({ children }) {
    return <AdminShell>{children}</AdminShell>;
}
