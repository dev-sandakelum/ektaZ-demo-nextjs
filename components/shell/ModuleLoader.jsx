'use client';

// ModuleLoader — route-level dynamic loading. Each of the 28 module views is
// wrapped in next/dynamic AT MODULE SCOPE (required for App Router SSR),
// giving every route its own code-split chunk that streams in with the
// module's shape-matched skeleton while downloading.

import dynamic from 'next/dynamic';
import { ModuleSkeleton } from '@/components/ui/ModuleSkeleton';



// One dynamic wrapper per module, created once at module scope.
const VIEWS = {
    dashboard: dynamic(() => import('@/components/modules/DashboardView'), { loading: () => <ModuleSkeleton kind="kpi" /> }),
    analytics: dynamic(() => import('@/components/modules/AnalyticsView'), { loading: () => <ModuleSkeleton kind="kpi" /> }),
    crm: dynamic(() => import('@/components/modules/CrmView'), { loading: () => <ModuleSkeleton kind="table" /> }),
    leads: dynamic(() => import('@/components/modules/LeadsView'), { loading: () => <ModuleSkeleton kind="cards" /> }),
    sales: dynamic(() => import('@/components/modules/SalesView'), { loading: () => <ModuleSkeleton kind="cards" /> }),
    marketing: dynamic(() => import('@/components/modules/MarketingView'), { loading: () => <ModuleSkeleton kind="cards" /> }),
    services: dynamic(() => import('@/components/modules/ServicesView'), { loading: () => <ModuleSkeleton kind="cards" /> }),
    orders: dynamic(() => import('@/components/modules/OrdersView'), { loading: () => <ModuleSkeleton kind="table" /> }),
    inventory: dynamic(() => import('@/components/modules/InventoryView'), { loading: () => <ModuleSkeleton kind="table" /> }),
    purchasing: dynamic(() => import('@/components/modules/PurchasingView'), { loading: () => <ModuleSkeleton kind="table" /> }),
    accounting: dynamic(() => import('@/components/modules/AccountingView'), { loading: () => <ModuleSkeleton kind="table" /> }),
    invoices: dynamic(() => import('@/components/modules/InvoicesView'), { loading: () => <ModuleSkeleton kind="table" /> }),
    payments: dynamic(() => import('@/components/modules/PaymentsView'), { loading: () => <ModuleSkeleton kind="table" /> }),
    projects: dynamic(() => import('@/components/modules/ProjectsView'), { loading: () => <ModuleSkeleton kind="cards" /> }),
    tasks: dynamic(() => import('@/components/modules/TasksView'), { loading: () => <ModuleSkeleton kind="cards" /> }),
    calendar: dynamic(() => import('@/components/modules/CalendarView'), { loading: () => <ModuleSkeleton kind="generic" /> }),
    employees: dynamic(() => import('@/components/modules/EmployeesView'), { loading: () => <ModuleSkeleton kind="table" /> }),
    attendance: dynamic(() => import('@/components/modules/AttendanceView'), { loading: () => <ModuleSkeleton kind="table" /> }),
    payroll: dynamic(() => import('@/components/modules/PayrollView'), { loading: () => <ModuleSkeleton kind="table" /> }),
    leave: dynamic(() => import('@/components/modules/LeaveView'), { loading: () => <ModuleSkeleton kind="table" /> }),
    subscriptions: dynamic(() => import('@/components/modules/SubscriptionsView'), { loading: () => <ModuleSkeleton kind="table" /> }),
    plans: dynamic(() => import('@/components/modules/PlansView'), { loading: () => <ModuleSkeleton kind="cards" /> }),
    tickets: dynamic(() => import('@/components/modules/TicketsView'), { loading: () => <ModuleSkeleton kind="table" /> }),
    knowledge: dynamic(() => import('@/components/modules/KnowledgeView'), { loading: () => <ModuleSkeleton kind="table" /> }),
    reports: dynamic(() => import('@/components/modules/ReportsView'), { loading: () => <ModuleSkeleton kind="cards" /> }),
    organization: dynamic(() => import('@/components/modules/OrganizationView'), { loading: () => <ModuleSkeleton kind="table" /> }),
    settings: dynamic(() => import('@/components/modules/SettingsView'), { loading: () => <ModuleSkeleton kind="generic" /> }),
    help: dynamic(() => import('@/components/modules/HelpView'), { loading: () => <ModuleSkeleton kind="generic" /> }),
};

export function ModuleLoader({ moduleId }) {
    const View = VIEWS[moduleId] || VIEWS.dashboard;
    return <View />;
}

export default ModuleLoader;
