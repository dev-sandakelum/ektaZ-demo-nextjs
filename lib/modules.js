// Module registry — single source of truth for the 28 modules:
// navigation (sections, icons, badge), metadata (title/description for
// <title>/SEO), and the dynamic import map for route-level code splitting.
//
// next/dynamic in components/shell/ModuleLoader.js picks the loader from
// MODULES[id].load — each module's JS is only fetched when its route is
// visited.

export const MODULES = {
    dashboard: {
        label: 'Dashboard', title: 'Dashboard', description: 'Real-time business analytics and key performance indicators',
        section: 'Overview', keywords: 'overview home kpi metrics', skeleton: 'kpi',
        load: () => import('@/components/modules/DashboardView'),
    },
    analytics: {
        label: 'Analytics', title: 'Analytics', description: 'Advanced analytics and predictive insights',
        section: 'Overview', keywords: 'charts insights trends', skeleton: 'kpi',
        load: () => import('@/components/modules/AnalyticsView'),
    },
    crm: {
        label: 'CRM', title: 'CRM', description: 'Manage customers, leads, and the sales pipeline',
        section: 'Sales & CRM', keywords: 'customers accounts', skeleton: 'table',
        load: () => import('@/components/modules/CrmView'),
    },
    leads: {
        label: 'Leads', title: 'Leads', description: 'Lead scoring, qualification, and follow-ups',
        section: 'Sales & CRM', keywords: 'prospects scoring pipeline', skeleton: 'cards',
        load: () => import('@/components/modules/LeadsView'),
    },
    sales: {
        label: 'Sales', title: 'Sales', description: 'Sales pipeline, opportunities, and revenue tracking',
        section: 'Sales & CRM', keywords: 'deals opportunities revenue', skeleton: 'cards',
        load: () => import('@/components/modules/SalesView'),
    },
    marketing: {
        label: 'Marketing', title: 'Marketing', description: 'Campaigns, social posts, and marketing analytics',
        section: 'Sales & CRM', keywords: 'campaigns ads email social posts facebook instagram linkedin share', skeleton: 'cards',
        load: () => import('@/components/modules/MarketingView'),
    },
    services: {
        label: 'Services', title: 'Services', description: 'Service catalog, bundles, quotes, and subscription analytics',
        section: 'Sales & CRM', keywords: 'services catalog plans bundles quotes mrr arr',
        skeleton: 'cards',
        load: () => import('@/components/modules/ServicesView'),
    },
    orders: {
        label: 'Orders', title: 'Orders', description: 'Process and track customer orders and fulfillment',
        section: 'Operations', keywords: 'fulfillment purchase', skeleton: 'table', badge: 6,
        load: () => import('@/components/modules/OrdersView'),
    },
    inventory: {
        label: 'Inventory', title: 'Inventory', description: 'Stock tracking, warehouse management, and inventory optimization',
        section: 'Operations', keywords: 'stock warehouse items', skeleton: 'table',
        load: () => import('@/components/modules/InventoryView'),
    },
    purchasing: {
        label: 'Purchasing', title: 'Purchasing', description: 'Supplier management, purchase orders, and procurement workflow',
        section: 'Operations', keywords: 'suppliers procurement po', skeleton: 'table',
        load: () => import('@/components/modules/PurchasingView'),
    },
    accounting: {
        label: 'Accounting', title: 'Accounting', description: 'General ledger, accounts payable/receivable, and financial reporting',
        section: 'Finance', keywords: 'ledger finance books', skeleton: 'table',
        load: () => import('@/components/modules/AccountingView'),
    },
    invoices: {
        label: 'Invoices', title: 'Invoices', description: 'Create, send, and track invoices',
        section: 'Finance', keywords: 'billing receivables', skeleton: 'table',
        load: () => import('@/components/modules/InvoicesView'),
    },
    payments: {
        label: 'Payments', title: 'Payments', description: 'Multi-gateway payment processing and reconciliation',
        section: 'Finance', keywords: 'transactions gateway', skeleton: 'table',
        load: () => import('@/components/modules/PaymentsView'),
    },
    projects: {
        label: 'Projects', title: 'Projects', description: 'Project planning, tracking, and team collaboration',
        section: 'Projects', keywords: 'planning milestones', skeleton: 'cards',
        load: () => import('@/components/modules/ProjectsView'),
    },
    tasks: {
        label: 'Tasks', title: 'Tasks', description: 'Task assignment, tracking, and workflow automation',
        section: 'Projects', keywords: 'todos kanban work', skeleton: 'cards',
        load: () => import('@/components/modules/TasksView'),
    },
    calendar: {
        label: 'Calendar', title: 'Calendar', description: 'Event scheduling, meeting management, and calendar integration',
        section: 'Projects', keywords: 'events schedule meetings', skeleton: 'generic',
        load: () => import('@/components/modules/CalendarView'),
    },
    employees: {
        label: 'Employees', title: 'Employees', description: 'Employee profiles, onboarding, and HR records',
        section: 'Human Resources', keywords: 'staff hr people team', skeleton: 'table',
        load: () => import('@/components/modules/EmployeesView'),
    },
    attendance: {
        label: 'Attendance', title: 'Attendance', description: 'Time tracking, shift scheduling, and attendance analytics',
        section: 'Human Resources', keywords: 'time clock shifts', skeleton: 'table',
        load: () => import('@/components/modules/AttendanceView'),
    },
    payroll: {
        label: 'Payroll', title: 'Payroll', description: 'Payroll processing, tax calculations, and compliance',
        section: 'Human Resources', keywords: 'salary wages taxes', skeleton: 'table',
        load: () => import('@/components/modules/PayrollView'),
    },
    leave: {
        label: 'Leave', title: 'Leave', description: 'Leave requests, approvals, and balance tracking',
        section: 'Human Resources', keywords: 'vacation time off pto', skeleton: 'table',
        load: () => import('@/components/modules/LeaveView'),
    },
    subscriptions: {
        label: 'Subscriptions', title: 'Subscriptions', description: 'Customer subscriptions and recurring billing',
        section: 'SaaS & Subscriptions', keywords: 'recurring billing saas', skeleton: 'table',
        load: () => import('@/components/modules/SubscriptionsView'),
    },
    plans: {
        label: 'Plans', title: 'Plans', description: 'Pricing tiers and subscription plans',
        section: 'SaaS & Subscriptions', keywords: 'pricing tiers packages', skeleton: 'cards',
        load: () => import('@/components/modules/PlansView'),
    },
    tickets: {
        label: 'Tickets', title: 'Tickets', description: 'Multi-channel customer support and ticket management',
        section: 'Support', keywords: 'support issues helpdesk', skeleton: 'table',
        load: () => import('@/components/modules/TicketsView'),
    },
    knowledge: {
        label: 'Knowledge base', title: 'Knowledge base', description: 'Self-service portal and documentation management',
        section: 'Support', keywords: 'docs articles faq', skeleton: 'table',
        load: () => import('@/components/modules/KnowledgeView'),
    },
    reports: {
        label: 'Reports', title: 'Reports', description: 'Custom reports, dashboards, and business intelligence',
        section: 'Reports', keywords: 'bi exports data', skeleton: 'cards',
        load: () => import('@/components/modules/ReportsView'),
    },
    organization: {
        label: 'Organization', title: 'Organization', description: 'Multi-tenant organization structure and department management',
        section: 'System', keywords: 'company profile departments locations', skeleton: 'table',
        load: () => import('@/components/modules/OrganizationView'),
    },
    settings: {
        label: 'Settings', title: 'Settings', description: 'Configuration, permissions, and system preferences',
        section: 'System', keywords: 'config preferences api keys', skeleton: 'generic',
        load: () => import('@/components/modules/SettingsView'),
    },
    help: {
        label: 'Help & support', title: 'Help & support', description: 'Documentation, tutorials, and support resources',
        section: 'Help', keywords: 'documentation contact', skeleton: 'generic',
        load: () => import('@/components/modules/HelpView'),
    },
};

export const MODULE_IDS = Object.keys(MODULES);

export function isModule(id) {
    return Object.prototype.hasOwnProperty.call(MODULES, id);
}

/** Sidebar structure: [{ title, items: [moduleId] }] in original order. */
export const NAV_SECTIONS = [
    { title: 'Overview', items: ['dashboard', 'analytics'] },
    { title: 'Sales & CRM', items: ['crm', 'leads', 'sales', 'marketing', 'services'] },
    { title: 'Operations', items: ['orders', 'inventory', 'purchasing'] },
    { title: 'Finance', items: ['accounting', 'invoices', 'payments'] },
    { title: 'Projects', items: ['projects', 'tasks', 'calendar'] },
    { title: 'Human Resources', items: ['employees', 'attendance', 'payroll', 'leave'] },
    { title: 'SaaS & Subscriptions', items: ['subscriptions', 'plans'] },
    { title: 'Support', items: ['tickets', 'knowledge'] },
    { title: 'Reports', items: ['reports'] },
    { title: 'System', items: ['organization', 'settings'] },
    { title: 'Help', items: ['help'] },
];
