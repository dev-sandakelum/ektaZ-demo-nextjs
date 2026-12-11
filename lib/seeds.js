// Seed datasets — ported 1:1 from the vanilla demo (js/utils/storage.js).
// Shared between the server (SSR snapshot) and the client (localStorage hydration).

export const PREFIX = 'ektazept:';

export const SEEDS = {
    orders: [
        { id: 'ORD-1234', customer: 'Acme Corporation', channel: 'Online', date: 'Dec 7', time: '10:30', items: [{ name: 'Enterprise plan', qty: 12, price: 2450 }], quantity: 12, price: 2450, status: 'Ready', createdAt: '2026-12-07T10:30:00' },
        { id: 'ORD-1235', customer: 'TechStart Inc', channel: 'Phone', date: 'Dec 7', time: '09:15', items: [{ name: 'API access', qty: 5, price: 170 }], quantity: 5, price: 850, status: 'In progress', createdAt: '2026-12-07T09:15:00' },
        { id: 'ORD-1236', customer: 'Global Solutions', channel: 'Email', date: 'Dec 6', time: '16:45', items: [{ name: 'Professional services', qty: 28, price: 5230 }], quantity: 28, price: 5230, status: 'Completed', createdAt: '2026-12-06T16:45:00' },
        { id: 'ORD-1237', customer: 'Innovation Labs', channel: 'Online', date: 'Dec 6', time: '14:20', items: [{ name: 'Premium support', qty: 8, price: 167.5 }], quantity: 8, price: 1340, status: 'Ready', createdAt: '2026-12-06T14:20:00' },
        { id: 'ORD-1238', customer: 'Metro Systems', channel: 'Phone', date: 'Dec 6', time: '11:50', items: [{ name: 'API access', qty: 15, price: 206.67 }], quantity: 15, price: 3100, status: 'Attention', createdAt: '2026-12-06T11:50:00' },
        { id: 'ORD-1239', customer: 'Digital Dynamics', channel: 'Online', date: 'Dec 5', time: '15:30', items: [{ name: 'Enterprise plan', qty: 22, price: 208.18 }], quantity: 22, price: 4580, status: 'Completed', createdAt: '2026-12-05T15:30:00' },
    ],
    customers: [
        { id: 'CUS-001', name: 'Acme Corporation', contact: 'John Smith', email: 'john@acme.com', phone: '+1 (555) 123-4567', value: 125000, stage: 'Customer', status: 'Active', lastContact: 'Dec 5', notes: 'Key account since 2024. Quarterly business review in January.' },
        { id: 'CUS-002', name: 'TechStart Inc', contact: 'Sarah Johnson', email: 'sarah@techstart.com', phone: '+1 (555) 234-5678', value: 85000, stage: 'Negotiation', status: 'Active', lastContact: 'Nov 30', notes: 'Evaluating the enterprise tier. Legal review in progress.' },
        { id: 'CUS-003', name: 'Global Solutions', contact: 'Mike Chen', email: 'mike@global.com', phone: '+1 (555) 345-6789', value: 250000, stage: 'Customer', status: 'Active', lastContact: 'Dec 4', notes: 'Renewal due March 2027.' },
        { id: 'CUS-004', name: 'Innovation Labs', contact: 'Emily Davis', email: 'emily@innovation.com', phone: '+1 (555) 456-7890', value: 45000, stage: 'Qualification', status: 'Lead', lastContact: 'Dec 2', notes: 'Referred by Global Solutions.' },
        { id: 'CUS-005', name: 'Metro Systems', contact: 'Alan Ray', email: 'alan@metrosys.com', phone: '+1 (555) 567-8901', value: 67000, stage: 'Customer', status: 'Active', lastContact: 'Dec 1', notes: 'Invoice INV-1238 is overdue. Follow up scheduled.' },
        { id: 'CUS-006', name: 'Digital Dynamics', contact: 'Priya Nair', email: 'priya@digdyn.com', phone: '+1 (555) 678-9012', value: 92000, stage: 'Customer', status: 'Active', lastContact: 'Nov 28', notes: 'Interested in the analytics add-on.' },
    ],
    employees: [
        { id: 'EMP-001', name: 'John Smith', role: 'Senior Developer', department: 'Engineering', email: 'john.smith@ektazept.io', phone: '+1 (555) 123-4567', status: 'Active', joinDate: '2024-01-15', salary: 95000 },
        { id: 'EMP-002', name: 'Sarah Johnson', role: 'Product Manager', department: 'Product', email: 'sarah.j@ektazept.io', phone: '+1 (555) 234-5678', status: 'Active', joinDate: '2023-06-20', salary: 105000 },
        { id: 'EMP-003', name: 'Mike Chen', role: 'Sales Manager', department: 'Sales', email: 'mike.chen@ektazept.io', phone: '+1 (555) 345-6789', status: 'Active', joinDate: '2023-03-10', salary: 88000 },
        { id: 'EMP-004', name: 'Emily Davis', role: 'HR Specialist', department: 'Human Resources', email: 'emily.d@ektazept.io', phone: '+1 (555) 456-7890', status: 'Active', joinDate: '2024-08-01', salary: 72000 },
        { id: 'EMP-005', name: 'David Wilson', role: 'Marketing Lead', department: 'Marketing', email: 'david.w@ektazept.io', phone: '+1 (555) 567-8901', status: 'Active', joinDate: '2023-11-15', salary: 90000 },
        { id: 'EMP-006', name: 'Lisa Anderson', role: 'Finance Manager', department: 'Finance', email: 'lisa.a@ektazept.io', phone: '+1 (555) 678-9012', status: 'On leave', joinDate: '2022-05-20', salary: 110000 },
    ],
    invoices: [
        { id: 'INV-1234', customer: 'Acme Corporation', amount: 2450, tax: 0, date: '2026-12-01', dueDate: '2026-12-31', status: 'Paid', notes: 'Enterprise plan, December cycle.', items: [{ description: 'Enterprise plan (Dec)', qty: 1, price: 2450 }] },
        { id: 'INV-1235', customer: 'TechStart Inc', amount: 1850, tax: 0, date: '2026-12-03', dueDate: '2027-01-02', status: 'Pending', notes: '', items: [{ description: 'Professional services', qty: 1, price: 1850 }] },
        { id: 'INV-1236', customer: 'Global Solutions', amount: 5230, tax: 0, date: '2026-11-28', dueDate: '2026-12-28', status: 'Paid', notes: '', items: [{ description: 'API access (annual)', qty: 1, price: 5230 }] },
        { id: 'INV-1237', customer: 'Innovation Labs', amount: 3100, tax: 0, date: '2026-12-05', dueDate: '2027-01-04', status: 'Sent', notes: '', items: [{ description: 'Premium support', qty: 1, price: 3100 }] },
        { id: 'INV-1238', customer: 'Metro Systems', amount: 890, tax: 0, date: '2026-11-25', dueDate: '2026-12-05', status: 'Overdue', notes: 'Second reminder sent Dec 6.', items: [{ description: 'Consulting (Nov)', qty: 1, price: 890 }] },
        { id: 'INV-1239', customer: 'Digital Dynamics', amount: 4580, tax: 0, date: '2026-12-02', dueDate: '2027-01-01', status: 'Draft', notes: '', items: [{ description: 'Enterprise plan (Dec)', qty: 1, price: 4580 }] },
    ],
    projects: [
        { id: 'PRJ-001', name: 'Website redesign', client: 'Acme Corporation', status: 'In progress', progress: 65, priority: 'High', team: ['JS', 'MC', 'ED'], startDate: '2026-11-02', dueDate: '2027-01-15', budget: 45000, spent: 29250, description: 'Full redesign of the public site with a new design system.' },
        { id: 'PRJ-002', name: 'Mobile app', client: 'TechStart Inc', status: 'In progress', progress: 40, priority: 'High', team: ['SJ', 'DW'], startDate: '2026-12-01', dueDate: '2027-02-20', budget: 85000, spent: 34000, description: 'Cross-platform companion app for the main product.' },
        { id: 'PRJ-003', name: 'API integration', client: 'Global Solutions', status: 'Completed', progress: 100, priority: 'Medium', team: ['JS', 'LA'], startDate: '2026-10-05', dueDate: '2026-12-01', budget: 25000, spent: 24500, description: 'Integrate billing webhooks with their ERP.' },
        { id: 'PRJ-004', name: 'Cloud migration', client: 'Innovation Labs', status: 'Planning', progress: 15, priority: 'Medium', team: ['MC', 'ED', 'DW'], startDate: '2027-01-04', dueDate: '2027-03-30', budget: 120000, spent: 18000, description: 'Move on-prem workloads to managed cloud.' },
    ],
    events: [
        { id: 'EVT-001', title: 'Board meeting', date: '2026-12-07', start: 9, end: 10.5, type: 'blue', description: 'Quarterly review with the board.', attendees: 'Leadership team', location: 'HQ, room 4' },
        { id: 'EVT-002', title: 'Lunch break', date: '2026-12-07', start: 12, end: 13, type: 'green', description: '', attendees: '', location: '' },
        { id: 'EVT-003', title: 'Client call', date: '2026-12-07', start: 15, end: 16, type: 'peach', description: 'Acme Corporation, renewal discussion.', attendees: 'MC, SJ', location: '' },
        { id: 'EVT-004', title: 'Weekly team sync', date: '2026-12-08', start: 10, end: 11.5, type: 'blue', description: '', attendees: 'Engineering', location: 'HQ, room 2' },
        { id: 'EVT-005', title: 'Product demo', date: '2026-12-08', start: 14, end: 15, type: 'lilac', description: 'Demo for TechStart.', attendees: 'SJ, DW', location: '' },
        { id: 'EVT-006', title: 'Pipeline review', date: '2026-12-09', start: 9, end: 10, type: 'blue', description: '', attendees: 'Sales', location: '' },
        { id: 'EVT-007', title: 'Design workshop', date: '2026-12-09', start: 13, end: 14.5, type: 'peach', description: 'Design system rollout planning.', attendees: 'SJ, ED', location: 'HQ, room 4' },
        { id: 'EVT-008', title: '1:1 with Sarah', date: '2026-12-10', start: 11, end: 12, type: 'green', description: '', attendees: 'SJ', location: '' },
        { id: 'EVT-009', title: 'Sprint planning', date: '2026-12-10', start: 15, end: 16, type: 'blue', description: 'Sprint 42 planning.', attendees: 'Engineering', location: 'HQ, room 2' },
        { id: 'EVT-010', title: 'Chores', date: '2026-12-11', start: 10, end: 11, type: 'peach', description: 'Inbox zero and admin catch-up.', attendees: '', location: '' },
        { id: 'EVT-011', title: 'Retro', date: '2026-12-11', start: 14, end: 15.5, type: 'lilac', description: 'Sprint 41 retrospective.', attendees: 'Engineering', location: 'HQ, room 2' },
    ],
    tasks: [
        { id: 'TSK-001', label: 'Shop for groceries', group: 'This week', done: true },
        { id: 'TSK-002', label: 'Finalize portfolio', group: 'This week', done: false },
        { id: 'TSK-003', label: 'Prepare goals for January', group: 'This week', done: false },
        { id: 'TSK-004', label: 'Buy client gifts', group: 'This week', done: false },
        { id: 'TSK-005', label: 'Review Q1 roadmap draft', group: 'Team tasks', done: false },
        { id: 'TSK-006', label: 'Send invoice to Metro Systems', group: 'Team tasks', done: true },
        { id: 'TSK-007', label: 'Shape Up', group: 'Books to read', done: true },
        { id: 'TSK-008', label: 'Steal Like an Artist', group: 'Books to read', done: false },
        { id: 'TSK-009', label: 'Lean UX', group: 'Books to read', done: false },
    ],
    leads: [
        { id: 'LEA-001', name: 'Nora Vale', company: 'Vale & Partners', email: 'nora@valepartners.com', phone: '+1 (555) 908-1122', source: 'Website', score: 72, stage: 'New', owner: 'Mike Chen', value: 18000, createdAt: '2026-12-04' },
        { id: 'LEA-002', name: 'Tom Becker', company: 'Becker Logistics', email: 'tom@beckerlog.com', phone: '+1 (555) 908-2233', source: 'Referral', score: 88, stage: 'Qualified', owner: 'Sarah Johnson', value: 42000, createdAt: '2026-12-01' },
        { id: 'LEA-003', name: 'Iris Kim', company: 'Northline Health', email: 'iris@northline.io', phone: '+1 (555) 908-3344', source: 'LinkedIn', score: 54, stage: 'New', owner: 'Mike Chen', value: 26000, createdAt: '2026-12-06' },
        { id: 'LEA-004', name: 'Paul Adeyemi', company: 'Adeyemi Retail', email: 'paul@adeyemi.shop', phone: '+1 (555) 908-4455', source: 'Trade show', score: 95, stage: 'Converted', owner: 'Sarah Johnson', value: 65000, createdAt: '2026-11-20' },
        { id: 'LEA-005', name: 'Lena Fischer', company: 'Fischer Analytics', email: 'lena@fischer.ai', phone: '+1 (555) 908-5566', source: 'Website', score: 61, stage: 'Contacted', owner: 'David Wilson', value: 30000, createdAt: '2026-11-28' },
        { id: 'LEA-006', name: 'Ravi Patel', company: 'Patel Textiles', email: 'ravi@pateltex.com', phone: '+1 (555) 908-6677', source: 'Cold call', score: 38, stage: 'New', owner: 'Mike Chen', value: 12000, createdAt: '2026-12-05' },
    ],
    deals: [
        { id: 'DEA-001', name: 'Enterprise rollout', customer: 'TechStart Inc', stage: 'Negotiation', value: 85000, owner: 'Sarah Johnson', closeDate: '2027-01-15', probability: 70, services: [{ serviceId: 'SRV-002', serviceName: 'CRM Suite', plan: 'Team', qty: 5 }] },
        { id: 'DEA-002', name: 'Analytics add-on', customer: 'Digital Dynamics', stage: 'Proposal', value: 24000, owner: 'Mike Chen', closeDate: '2026-12-20', probability: 50, services: [{ serviceId: 'SRV-009', serviceName: 'Maintenance retainer', plan: 'Standard', qty: 1 }] },
        { id: 'DEA-003', name: 'Support retainer', customer: 'Innovation Labs', stage: 'Prospecting', value: 18000, owner: 'David Wilson', closeDate: '2027-02-01', probability: 20, services: [{ serviceId: 'SRV-005', serviceName: 'Support Tools', plan: 'Pro', qty: 2 }] },
        { id: 'DEA-004', name: 'Cloud migration', customer: 'Global Solutions', stage: 'Closed won', value: 120000, owner: 'Sarah Johnson', closeDate: '2026-11-30', probability: 100, services: [{ serviceId: 'SRV-006', serviceName: 'System build', plan: 'Enterprise build', qty: 1 }, { serviceId: 'SRV-011', serviceName: 'Data migration', plan: 'Complex migration', qty: 1 }] },
        { id: 'DEA-005', name: 'Pilot program', customer: 'Metro Systems', stage: 'Prospecting', value: 15000, owner: 'Mike Chen', closeDate: '2027-01-30', probability: 15, services: [] },
        { id: 'DEA-006', name: 'Legacy migration', customer: 'Acme Corporation', stage: 'Closed lost', value: 40000, owner: 'David Wilson', closeDate: '2026-11-12', probability: 0, services: [] },
    ],
    campaigns: [
        { id: 'CMP-001', name: 'Q4 enterprise push', channel: 'Email', status: 'Active', budget: 12000, spent: 8400, leads: 145, conversions: 23 },
        { id: 'CMP-002', name: 'Product launch (v3)', channel: 'Social', status: 'Active', budget: 20000, spent: 17750, leads: 312, conversions: 41 },
        { id: 'CMP-003', name: 'Holiday discount', channel: 'Email', status: 'Scheduled', budget: 6000, spent: 0, leads: 0, conversions: 0 },
        { id: 'CMP-004', name: 'Trade show follow-up', channel: 'Events', status: 'Completed', budget: 15000, spent: 14200, leads: 89, conversions: 31 },
    ],
    posts: [
        {
            id: 'PST-001', title: 'Q4 webinar: scaling teams without scaling chaos',
            content: 'Join our Q4 webinar on Dec 12 — how fast-growing teams scale operations without the overhead. Live walkthrough, real dashboards, Q&A at the end.',
            platforms: ['LinkedIn', 'X'], status: 'Published', scheduledAt: '', publishedAt: '2026-12-01',
            author: 'David Wilson', campaign: 'CMP-001', hashtags: '#webinar #scaling #b2b',
            image: { ratio: '1:1', cover: 'midnight' },
            stats: {
                LinkedIn: { reach: 7400, likes: 118, comments: 33, shares: 52, clicks: 141 },
                X: { reach: 1800, likes: 38, comments: 9, shares: 12, clicks: 47 },
            },
            sharedOn: ['LinkedIn', 'X'],
        },
        {
            id: 'PST-002', title: 'v3 is live — see what shipped',
            content: 'Version 3.0 is here: a rebuilt dashboard, 2x faster reports, and the new services module. Watch the 90-second launch tour and tell us what to build next.',
            platforms: ['Facebook', 'Instagram', 'LinkedIn', 'X'], status: 'Published', scheduledAt: '', publishedAt: '2026-12-04',
            author: 'Sarah Johnson', campaign: 'CMP-002', hashtags: '#launch #v3 #productupdate',
            image: { ratio: '4:5', cover: 'sunset' },
            stats: {
                Facebook: { reach: 8200, likes: 154, comments: 41, shares: 63, clicks: 188 },
                Instagram: { reach: 5100, likes: 96, comments: 22, shares: 18, clicks: 74 },
                LinkedIn: { reach: 3400, likes: 58, comments: 16, shares: 29, clicks: 97 },
                X: { reach: 1700, likes: 34, comments: 8, shares: 11, clicks: 45 },
            },
            sharedOn: ['Facebook', 'LinkedIn', 'X'],
        },
        {
            id: 'PST-003', title: 'Holiday discount — 20% off annual plans',
            content: 'Give your team an early present: 20% off every annual plan until Dec 24. Existing customers keep their rate — the discount applies to upgrades too.',
            platforms: ['Facebook', 'Instagram', 'X'], status: 'Scheduled', scheduledAt: '2026-12-12T09:00', publishedAt: '',
            author: 'David Wilson', campaign: 'CMP-003', hashtags: '#holidaysale #saas #discount',
            image: { ratio: '4:5', cover: 'citrus' },
            stats: {}, sharedOn: [],
        },
        {
            id: 'PST-004', title: 'Case study: Global Solutions cut reporting time 31%',
            content: 'How Global Solutions went from week-long reporting cycles to same-day insights after moving their finance stack to Ektazept. Read the full case study on our blog.',
            platforms: ['LinkedIn', 'Facebook'], status: 'Published', scheduledAt: '', publishedAt: '2026-12-07',
            author: 'David Wilson', campaign: 'CMP-001', hashtags: '#casestudy #analytics #finance',
            image: { ratio: '1:1', cover: 'aurora' },
            stats: {
                LinkedIn: { reach: 9050, likes: 168, comments: 24, shares: 45, clicks: 156 },
                Facebook: { reach: 2200, likes: 35, comments: 7, shares: 13, clicks: 61 },
            },
            sharedOn: ['LinkedIn'],
        },
        {
            id: 'PST-005', title: 'Behind the build: engineering notes from v3',
            content: 'Draft: our engineering team writes up the architecture behind the new reporting engine — what we rewrote, what we kept, and the benchmarks that decided it.',
            platforms: ['LinkedIn', 'X'], status: 'Draft', scheduledAt: '', publishedAt: '',
            author: 'Sarah Johnson', campaign: 'CMP-002', hashtags: '#engineering #behindthescenes',
            stats: {}, sharedOn: [],
        },
        {
            id: 'PST-006', title: '2026 year in review reel',
            content: '12 months, 3 releases, 214 new customers — a 45-second look back at 2026. Thank you for building with us.',
            platforms: ['Instagram', 'TikTok', 'YouTube'], status: 'Scheduled', scheduledAt: '2026-12-15T10:00', publishedAt: '',
            author: 'David Wilson', campaign: 'CMP-002', hashtags: '#2026wrapped #yearinreview #ektazept',
            image: { ratio: '4:5', cover: 'grape' },
            stats: {}, sharedOn: [],
        },
    ],
    boardTasks: [
        { id: 'KB-001', title: 'Migrate billing webhooks', column: 'todo', priority: 'High', assignee: 'JS', due: '2026-12-12', description: 'Move from v1 to v2 endpoint, keep retry semantics.' },
        { id: 'KB-002', title: 'Update pricing page copy', column: 'todo', priority: 'Medium', assignee: 'DW', due: '2026-12-15', description: 'New tiers go live in January.' },
        { id: 'KB-003', title: 'Fix invoice PDF layout', column: 'inprogress', priority: 'Urgent', assignee: 'JS', due: '2026-12-09', description: 'Line items overflow page 2.' },
        { id: 'KB-004', title: 'Sprint 42 planning', column: 'inprogress', priority: 'Medium', assignee: 'SJ', due: '2026-12-10', description: 'Scope the analytics module work.' },
        { id: 'KB-005', title: 'Publish release notes v3.1', column: 'done', priority: 'Low', assignee: 'ED', due: '2026-12-05', description: '' },
        { id: 'KB-006', title: 'Renew SSL certificates', column: 'done', priority: 'High', assignee: 'JS', due: '2026-12-01', description: '' },
    ],
    products: [
        { id: 'PRD-001', name: 'Enterprise plan', sku: 'ENT-001', category: 'Subscription', price: 2450, stock: 999, reorder: 0, warehouse: 'Digital' },
        { id: 'PRD-002', name: 'Professional services', sku: 'SVC-002', category: 'Consulting', price: 1850, stock: 40, reorder: 10, warehouse: 'Main' },
        { id: 'PRD-003', name: 'Premium support', sku: 'SUP-003', category: 'Support', price: 3100, stock: 25, reorder: 5, warehouse: 'Main' },
        { id: 'PRD-004', name: 'API access', sku: 'API-004', category: 'Add-on', price: 206.67, stock: 8, reorder: 20, warehouse: 'Digital' },
        { id: 'PRD-005', name: 'Onboarding workshop', sku: 'EDU-005', category: 'Training', price: 890, stock: 3, reorder: 4, warehouse: 'Main' },
    ],
    movements: [
        { id: 'MOV-001', product: 'API access', type: 'Out', qty: 15, date: '2026-12-06', ref: 'ORD-1238' },
        { id: 'MOV-002', product: 'Premium support', type: 'In', qty: 20, date: '2026-12-05', ref: 'PO-0031' },
        { id: 'MOV-003', product: 'Onboarding workshop', type: 'Out', qty: 2, date: '2026-12-04', ref: 'ORD-1231' },
        { id: 'MOV-004', product: 'Professional services', type: 'Out', qty: 28, date: '2026-12-06', ref: 'ORD-1236' },
    ],
    suppliers: [
        { id: 'SUP-001', name: 'CloudHost Co', contact: 'ops@cloudhost.com', phone: '+1 (555) 200-1000', rating: 4.6, orders: 12 },
        { id: 'SUP-002', name: 'OfficePro Supplies', contact: 'sales@officepro.com', phone: '+1 (555) 200-2000', rating: 4.1, orders: 34 },
        { id: 'SUP-003', name: 'TechParts Ltd', contact: 'b2b@techparts.com', phone: '+1 (555) 200-3000', rating: 3.8, orders: 8 },
    ],
    purchaseOrders: [
        { id: 'PO-0031', supplier: 'TechParts Ltd', items: 'Workstations (5)', amount: 8750, status: 'Pending', date: '2026-12-04', expected: '2026-12-18' },
        { id: 'PO-0030', supplier: 'OfficePro Supplies', items: 'Office chairs (12)', amount: 4300, status: 'Approved', date: '2026-12-01', expected: '2026-12-12' },
        { id: 'PO-0029', supplier: 'CloudHost Co', items: 'Compute upgrade', amount: 15600, status: 'Received', date: '2026-11-20', expected: '2026-11-30' },
        { id: 'PO-0028', supplier: 'TechParts Ltd', items: 'Monitors (8)', amount: 3200, status: 'Received', date: '2026-11-12', expected: '2026-11-25' },
    ],
    accounts: [
        { id: 'ACC-1000', name: 'Cash', type: 'Asset', balance: 42300 },
        { id: 'ACC-1100', name: 'Accounts receivable', type: 'Asset', balance: 13120 },
        { id: 'ACC-1200', name: 'Inventory', type: 'Asset', balance: 18600 },
        { id: 'ACC-2000', name: 'Accounts payable', type: 'Liability', balance: -7800 },
        { id: 'ACC-3000', name: 'Retained earnings', type: 'Equity', balance: 210400 },
        { id: 'ACC-4000', name: 'Revenue', type: 'Revenue', balance: -124563 },
        { id: 'ACC-5000', name: 'Salaries expense', type: 'Expense', balance: 68400 },
        { id: 'ACC-5100', name: 'Software expense', type: 'Expense', balance: 9800 },
    ],
    journal: [
        { id: 'JE-001', date: '2026-12-07', description: 'Payment received, INV-1234', account: 'Cash', debit: 2450, credit: 0 },
        { id: 'JE-002', date: '2026-12-07', description: 'Payment received, INV-1234', account: 'Accounts receivable', debit: 0, credit: 2450 },
        { id: 'JE-003', date: '2026-12-05', description: 'December payroll accrual', account: 'Salaries expense', debit: 12800, credit: 0 },
        { id: 'JE-004', date: '2026-12-05', description: 'December payroll accrual', account: 'Accounts payable', debit: 0, credit: 12800 },
    ],
    payments: [
        { id: 'PAY-001', invoice: 'INV-1234', customer: 'Acme Corporation', method: 'Bank transfer', amount: 2450, fee: 0, date: '2026-12-02', status: 'Completed' },
        { id: 'PAY-002', invoice: 'INV-1236', customer: 'Global Solutions', method: 'Credit card', amount: 5230, fee: 156.9, date: '2026-11-30', status: 'Completed' },
        { id: 'PAY-003', invoice: 'INV-1235', customer: 'TechStart Inc', method: 'Bank transfer', amount: 1850, fee: 0, date: '2026-12-06', status: 'Processing' },
        { id: 'PAY-004', invoice: 'INV-1237', customer: 'Innovation Labs', method: 'Credit card', amount: 3100, fee: 93, date: '2026-12-07', status: 'Processing' },
    ],
    attendance: [
        { id: 'ATT-001', employee: 'John Smith', date: '2026-12-07', clockIn: '08:56', clockOut: '17:32', status: 'Present' },
        { id: 'ATT-002', employee: 'Sarah Johnson', date: '2026-12-07', clockIn: '09:12', clockOut: '17:05', status: 'Late' },
        { id: 'ATT-003', employee: 'Mike Chen', date: '2026-12-07', clockIn: '08:45', clockOut: '17:10', status: 'Present' },
        { id: 'ATT-004', employee: 'Emily Davis', date: '2026-12-07', clockIn: '—', clockOut: '—', status: 'On leave' },
        { id: 'ATT-005', employee: 'David Wilson', date: '2026-12-07', clockIn: '08:30', clockOut: '16:20', status: 'Early out' },
        { id: 'ATT-006', employee: 'Lisa Anderson', date: '2026-12-07', clockIn: '—', clockOut: '—', status: 'On leave' },
    ],
    payrollRuns: [
        { id: 'PR-2026-11', period: 'November 2026', employees: 6, gross: 46083, tax: 13825, net: 32258, status: 'Paid', date: '2026-11-28' },
        { id: 'PR-2026-10', period: 'October 2026', employees: 6, gross: 45250, tax: 13575, net: 31675, status: 'Paid', date: '2026-10-28' },
    ],
    leaveRequests: [
        { id: 'LR-001', employee: 'Lisa Anderson', type: 'Annual', from: '2026-12-01', to: '2026-12-15', days: 11, reason: 'Family trip', status: 'Approved' },
        { id: 'LR-002', employee: 'Emily Davis', type: 'Sick', from: '2026-12-07', to: '2026-12-08', days: 2, reason: 'Flu', status: 'Approved' },
        { id: 'LR-003', employee: 'David Wilson', type: 'Personal', from: '2026-12-21', to: '2026-12-22', days: 2, reason: 'Moving apartments', status: 'Pending' },
        { id: 'LR-004', employee: 'John Smith', type: 'Annual', from: '2027-01-04', to: '2027-01-08', days: 5, reason: 'Ski week', status: 'Pending' },
    ],
    subscriptions: [
        { id: 'SUB-001', customer: 'Acme Corporation', plan: 'Enterprise', cycle: 'Monthly', amount: 2450, status: 'Active', renewal: '2027-01-01' },
        { id: 'SUB-002', customer: 'Global Solutions', plan: 'Enterprise', cycle: 'Annual', amount: 26400, status: 'Active', renewal: '2027-03-01' },
        { id: 'SUB-003', customer: 'Digital Dynamics', plan: 'Professional', cycle: 'Monthly', amount: 890, status: 'Active', renewal: '2027-01-01' },
        { id: 'SUB-004', customer: 'TechStart Inc', plan: 'Professional', cycle: 'Monthly', amount: 890, status: 'Paused', renewal: '2027-01-15' },
        { id: 'SUB-005', customer: 'Metro Systems', plan: 'Starter', cycle: 'Monthly', amount: 290, status: 'Cancelled', renewal: '—' },
    ],
    plans: [
        { id: 'PLN-001', name: 'Starter', price: 290, features: ['5 users', '1,000 orders/mo', 'Email support'], subscribers: 412 },
        { id: 'PLN-002', name: 'Professional', price: 890, features: ['25 users', '10,000 orders/mo', 'Priority support', 'API access'], subscribers: 386 },
        { id: 'PLN-003', name: 'Enterprise', price: 2450, features: ['Unlimited users', 'Unlimited orders', 'Dedicated CSM', 'SLA 99.9%', 'Custom integrations'], subscribers: 108 },
    ],
    tickets: [
        { id: 'TKT-9012', subject: 'Cannot export CSV from Orders', customer: 'Acme Corporation', priority: 'High', status: 'Resolved', assignee: 'John Smith', createdAt: '2026-12-05', sla: 'Within SLA' },
        { id: 'TKT-9013', subject: 'Invoice PDF missing tax line', customer: 'Global Solutions', priority: 'Urgent', status: 'In progress', assignee: 'John Smith', createdAt: '2026-12-06', sla: 'At risk' },
        { id: 'TKT-9014', subject: 'How to add a second warehouse?', customer: 'Innovation Labs', priority: 'Low', status: 'Open', assignee: 'Unassigned', createdAt: '2026-12-07', sla: 'Within SLA' },
        { id: 'TKT-9015', subject: 'Subscription paused by mistake', customer: 'TechStart Inc', priority: 'Medium', status: 'Open', assignee: 'Sarah Johnson', createdAt: '2026-12-07', sla: 'Within SLA' },
        { id: 'TKT-9016', subject: 'Request: SSO for our domain', customer: 'Digital Dynamics', priority: 'Medium', status: 'Closed', assignee: 'Emily Davis', createdAt: '2026-11-28', sla: 'Within SLA' },
    ],
    articles: [
        { id: 'KB-101', title: 'Getting started with Ektazept', category: 'Basics', views: 12480, helpful: 98, updated: '2026-11-30', status: 'Published' },
        { id: 'KB-102', title: 'Creating your first invoice', category: 'Invoicing', views: 8342, helpful: 95, updated: '2026-12-02', status: 'Published' },
        { id: 'KB-103', title: 'Connecting a payment gateway', category: 'Payments', views: 5109, helpful: 91, updated: '2026-11-18', status: 'Published' },
        { id: 'KB-104', title: 'Managing employee leave', category: 'HR', views: 3987, helpful: 89, updated: '2026-10-25', status: 'Published' },
        { id: 'KB-105', title: 'REST API authentication guide', category: 'Developers', views: 7215, helpful: 96, updated: '2026-12-01', status: 'Internal' },
    ],
    departments: [
        { id: 'DEP-001', name: 'Engineering', head: 'John Smith', people: 42, budget: 520000 },
        { id: 'DEP-002', name: 'Product', head: 'Sarah Johnson', people: 11, budget: 180000 },
        { id: 'DEP-003', name: 'Sales', head: 'Mike Chen', people: 18, budget: 240000 },
        { id: 'DEP-004', name: 'Marketing', head: 'David Wilson', people: 9, budget: 160000 },
        { id: 'DEP-005', name: 'Human Resources', head: 'Emily Davis', people: 5, budget: 90000 },
        { id: 'DEP-006', name: 'Finance', head: 'Lisa Anderson', people: 6, budget: 110000 },
    ],
    // Services catalog (issue #5): SaaS products (recurring) + service
    // offerings (one-time / hourly / retainer). Plans are embedded per
    // service — the demo counterpart of the service_plans table.
    services: [
        {
            id: 'SRV-001', name: 'POS System', category: 'SaaS', type: 'Recurring', status: 'Active',
            unit: 'per month', description: 'Point-of-sale platform for retail and hospitality, with inventory sync and offline mode.',
            plans: [
                { name: 'Starter', price: 59, cycle: 'mo', features: ['1 terminal', '500 items', 'Email support'] },
                { name: 'Shop', price: 129, cycle: 'mo', features: ['3 terminals', '5,000 items', 'Inventory sync'] },
                { name: 'Business', price: 299, cycle: 'mo', features: ['10 terminals', 'Unlimited items', 'Multi-location', 'API access'] },
                { name: 'Custom', price: 0, cycle: 'mo', features: ['Tailored to your flow', 'SLA 99.9%', 'Dedicated CSM'] },
            ],
        },
        {
            id: 'SRV-002', name: 'CRM Suite', category: 'SaaS', type: 'Recurring', status: 'Active',
            unit: 'per month', description: 'Sales pipeline, contact management, and marketing automation in one place.',
            plans: [
                { name: 'Solo', price: 39, cycle: 'mo', features: ['1 user', '500 contacts', 'Email support'] },
                { name: 'Pro', price: 89, cycle: 'mo', features: ['5 users', '10,000 contacts', 'Automation', 'API access'] },
                { name: 'Team', price: 149, cycle: 'mo', features: ['15 users', 'Unlimited contacts', 'Team inbox', 'Reporting'] },
                { name: 'Agency', price: 299, cycle: 'mo', features: ['Unlimited users', 'White-label', 'Client portals', 'SLA 99.9%'] },
            ],
        },
        {
            id: 'SRV-003', name: 'LMS Platform', category: 'SaaS', type: 'Recurring', status: 'Active',
            unit: 'per month', description: 'Course builder, student management, and payments for tutors and academies.',
            plans: [
                { name: 'Tutor', price: 49, cycle: 'mo', features: ['100 students', '5 courses', 'Quiz builder'] },
                { name: 'Academy', price: 149, cycle: 'mo', features: ['1,000 students', 'Unlimited courses', 'Certificates', 'Payments'] },
                { name: 'Institute', price: 399, cycle: 'mo', features: ['10,000 students', 'Branded portal', 'SSO', 'Gradebook API'] },
                { name: 'Enterprise', price: 799, cycle: 'mo', features: ['Unlimited students', 'Multi-campus', 'Dedicated CSM', 'SLA 99.9%'] },
            ],
        },
        {
            id: 'SRV-004', name: 'Freelancer Toolkit', category: 'SaaS', type: 'Recurring', status: 'Active',
            unit: 'per month', description: 'Invoicing, time tracking, and client portals built for solo freelancers.',
            plans: [
                { name: 'Solo', price: 19, cycle: 'mo', features: ['1 user', 'Invoicing', 'Time tracking'] },
                { name: 'Studio', price: 49, cycle: 'mo', features: ['5 users', 'Client portals', 'Recurring billing', 'Priority support'] },
            ],
        },
        {
            id: 'SRV-005', name: 'Support Tools', category: 'SaaS', type: 'Recurring', status: 'Active',
            unit: 'per month', description: 'Helpdesk, live chat, and knowledge base for small support teams.',
            plans: [
                { name: 'Basic', price: 29, cycle: 'mo', features: ['2 agents', 'Helpdesk', 'Knowledge base'] },
                { name: 'Pro', price: 79, cycle: 'mo', features: ['10 agents', 'Live chat', 'CSAT surveys', 'SLA tracking'] },
            ],
        },
        {
            id: 'SRV-006', name: 'System build', category: 'Service', type: 'One-time', status: 'Active',
            unit: 'per project', description: 'Custom system development, from discovery workshop to deployment and handover.',
            plans: [
                { name: 'Standard build', price: 3000, cycle: 'one-time', features: ['Discovery workshop', 'MVP build', 'Handover docs'] },
                { name: 'Enterprise build', price: 8000, cycle: 'one-time', features: ['Dedicated team', 'Phased rollout', '90-day warranty', 'On-site training'] },
            ],
        },
        {
            id: 'SRV-007', name: 'Setup & onboarding', category: 'Service', type: 'One-time', status: 'Active',
            unit: 'per engagement', description: 'Guided setup of any plan: data, users, workflows, and a launch checklist.',
            plans: [
                { name: 'Guided setup', price: 500, cycle: 'one-time', features: ['Data import', 'User training', 'Launch checklist'] },
            ],
        },
        {
            id: 'SRV-008', name: 'Customization', category: 'Service', type: 'Hourly', status: 'Active',
            unit: 'per hour', description: 'Custom features, integrations, and workflow changes billed by the hour.',
            plans: [
                { name: 'Development hours', price: 40, cycle: 'hourly', features: ['Senior developer', 'Weekly demos', 'Fixed scope per sprint'] },
            ],
        },
        {
            id: 'SRV-009', name: 'Maintenance retainer', category: 'Service', type: 'Recurring', status: 'Active',
            unit: 'per month', description: 'Ongoing maintenance, monitoring, and small fixes for systems we built.',
            plans: [
                { name: 'Standard', price: 300, cycle: 'mo', features: ['8h/month', 'Monitoring', 'Next-day fixes'] },
                { name: 'Extended', price: 600, cycle: 'mo', features: ['20h/month', 'Monitoring', 'Same-day fixes', 'Quarterly review'] },
            ],
        },
        {
            id: 'SRV-010', name: 'Training', category: 'Service', type: 'One-time', status: 'Active',
            unit: 'per session', description: 'Hands-on training sessions for teams, on-site or remote.',
            plans: [
                { name: 'Team training', price: 300, cycle: 'one-time', features: ['Up to 10 people', '3-hour session', 'Recording included'] },
            ],
        },
        {
            id: 'SRV-011', name: 'Data migration', category: 'Service', type: 'One-time', status: 'Active',
            unit: 'per migration', description: 'Move your data from legacy systems with validation and rollback safety.',
            plans: [
                { name: 'Standard migration', price: 1000, cycle: 'one-time', features: ['Up to 3 sources', 'Field mapping', 'Validation report'] },
                { name: 'Complex migration', price: 2500, cycle: 'one-time', features: ['Unlimited sources', 'Custom transforms', 'Dry runs', 'Rollback plan'] },
            ],
        },
        {
            id: 'SRV-012', name: 'Legacy portal', category: 'SaaS', type: 'Recurring', status: 'Retired',
            unit: 'per month', description: 'First-generation client portal, superseded by the CRM Suite.',
            plans: [
                { name: 'Legacy', price: 25, cycle: 'mo', features: ['Legacy accounts only'] },
            ],
        },
    ],
    // Service orders — delivery tracking for services sold on deals.
    serviceOrders: [
        { id: 'SO-0001', dealId: 'DEA-004', deal: 'Cloud migration', customer: 'Global Solutions', serviceId: 'SRV-006', serviceName: 'System build', plan: 'Enterprise build', price: 8000, recurring: false, status: 'In delivery', start: '2026-12-01' },
        { id: 'SO-0002', dealId: 'DEA-004', deal: 'Cloud migration', customer: 'Global Solutions', serviceId: 'SRV-011', serviceName: 'Data migration', plan: 'Complex migration', price: 2500, recurring: false, status: 'Delivered', start: '2026-11-20' },
        { id: 'SO-0003', dealId: 'DEA-001', deal: 'Enterprise rollout', customer: 'TechStart Inc', serviceId: 'SRV-002', serviceName: 'CRM Suite', plan: 'Team', price: 149, recurring: true, status: 'In delivery', start: '2026-12-03' },
        { id: 'SO-0004', dealId: 'DEA-002', deal: 'Analytics add-on', customer: 'Digital Dynamics', serviceId: 'SRV-009', serviceName: 'Maintenance retainer', plan: 'Standard', price: 300, recurring: true, status: 'On hold', start: '2026-12-05' },
    ],
    bundles: [
        {
            id: 'BND-001', name: 'Shop-in-a-Box', description: 'Everything a new shop needs to open in two weeks: POS, setup, and staff training.',
            discountPct: 15, status: 'Active',
            items: [
                { serviceId: 'SRV-001', serviceName: 'POS System', plan: 'Business', price: 299 },
                { serviceId: 'SRV-007', serviceName: 'Setup & onboarding', plan: 'Guided setup', price: 500 },
                { serviceId: 'SRV-010', serviceName: 'Training', plan: 'Team training', price: 300 },
            ],
        },
        {
            id: 'BND-002', name: 'Freelancer Starter Pack', description: 'CRM, toolkit, and onboarding for freelancers going professional.',
            discountPct: 20, status: 'Active',
            items: [
                { serviceId: 'SRV-002', serviceName: 'CRM Suite', plan: 'Solo', price: 39 },
                { serviceId: 'SRV-004', serviceName: 'Freelancer Toolkit', plan: 'Studio', price: 49 },
                { serviceId: 'SRV-007', serviceName: 'Setup & onboarding', plan: 'Guided setup', price: 500 },
            ],
        },
        {
            id: 'BND-003', name: 'Academy Pack', description: 'LMS, support desk, and instructor training for new academies.',
            discountPct: 10, status: 'Active',
            items: [
                { serviceId: 'SRV-003', serviceName: 'LMS Platform', plan: 'Academy', price: 149 },
                { serviceId: 'SRV-005', serviceName: 'Support Tools', plan: 'Basic', price: 29 },
                { serviceId: 'SRV-010', serviceName: 'Training', plan: 'Team training', price: 300 },
            ],
        },
    ],
    quotes: [
        {
            id: 'QUO-0001', customer: 'Metro Systems', date: '2026-12-02', validUntil: '2026-12-16', status: 'Sent', discountPct: 5,
            notes: 'Includes on-site training for two shifts.',
            items: [
                { description: 'POS System — Business plan (monthly)', qty: 1, price: 299 },
                { description: 'Setup & onboarding — Guided setup', qty: 1, price: 500 },
                { description: 'Training — Team training', qty: 2, price: 300 },
            ],
        },
        {
            id: 'QUO-0002', customer: 'Innovation Labs', date: '2026-11-28', validUntil: '2026-12-12', status: 'Accepted', discountPct: 0,
            notes: 'Annual LMS plan billed upfront; migration in January.',
            items: [
                { description: 'LMS Platform — Institute plan (annual)', qty: 1, price: 3990 },
                { description: 'Data migration — Standard migration', qty: 1, price: 1000 },
            ],
        },
        {
            id: 'QUO-0003', customer: 'Digital Dynamics', date: '2026-12-06', validUntil: '2026-12-20', status: 'Draft', discountPct: 10,
            notes: 'Pilot pricing for the first three months.',
            items: [
                { description: 'CRM Suite — Pro plan (monthly)', qty: 3, price: 89 },
            ],
        },
    ],
    // Customer services (issue #6): the per-customer services/subscriptions
    // shown in the CRM customer detail popup, each with usage, add-ons,
    // and an event history for the nested service detail modal.
    customerServices: [
        {
            id: 'CS-001', customerId: 'CUS-001', customer: 'Acme Corporation',
            serviceId: 'SRV-001', serviceName: 'POS System', plan: 'Business',
            status: 'Active', mrr: 299, currency: 'USD', billingCycle: 'Monthly',
            startDate: '2025-03-01', nextBilling: '2027-01-01', paymentMethod: 'Credit card •••• 4242',
            seats: 12, usage: [
                { label: 'Terminals', used: 9, limit: 10 },
                { label: 'Items', used: 4200, limit: 5000 },
                { label: 'API calls', used: 81000, limit: 100000 },
            ],
            addOns: [
                { name: 'Inventory sync', price: 49, active: true },
                { name: 'Offline mode', price: 29, active: true },
            ],
            availableAddOns: [{ name: 'Multi-location', price: 79 }, { name: 'Priority support', price: 59 }],
            history: [
                { date: '2025-03-01', text: 'Subscription started on Business plan', tone: 'default' },
                { date: '2025-09-14', text: 'Upgraded from Shop to Business plan', tone: 'default' },
                { date: '2026-04-02', text: 'Support ticket #TKT-0021 resolved — terminal offline', tone: 'warn' },
                { date: '2026-10-01', text: 'Inventory sync add-on activated', tone: 'default' },
            ],
        },
        {
            id: 'CS-002', customerId: 'CUS-001', customer: 'Acme Corporation',
            serviceId: 'SRV-002', serviceName: 'CRM Suite', plan: 'Team',
            status: 'Active', mrr: 149, currency: 'USD', billingCycle: 'Monthly',
            startDate: '2025-06-15', nextBilling: '2027-01-01', paymentMethod: 'Bank transfer',
            seats: 15, usage: [
                { label: 'Users', used: 11, limit: 15 },
                { label: 'Contacts', used: 6800, limit: 10000 },
            ],
            addOns: [{ name: 'Marketing automation', price: 39, active: true }],
            availableAddOns: [{ name: 'Client portals', price: 49 }],
            history: [
                { date: '2025-06-15', text: 'Subscription started on Solo plan', tone: 'default' },
                { date: '2026-01-20', text: 'Upgraded Solo → Team as headcount grew', tone: 'default' },
                { date: '2026-08-05', text: 'Marketing automation add-on activated', tone: 'default' },
            ],
        },
        {
            id: 'CS-003', customerId: 'CUS-002', customer: 'TechStart Inc',
            serviceId: 'SRV-003', serviceName: 'LMS Platform', plan: 'Academy',
            status: 'Trial', mrr: 0, currency: 'USD', billingCycle: 'Monthly',
            startDate: '2026-11-24', nextBilling: '2026-12-24', paymentMethod: '—',
            seats: 4, usage: [
                { label: 'Students', used: 86, limit: 100 },
                { label: 'Courses', used: 5, limit: 10 },
            ],
            addOns: [],
            availableAddOns: [{ name: 'Certificates', price: 25 }, { name: 'Payments', price: 39 }],
            history: [
                { date: '2026-11-24', text: '14-day trial started on Academy plan', tone: 'default' },
                { date: '2026-12-02', text: 'Onboarding call with solutions team', tone: 'default' },
            ],
        },
        {
            id: 'CS-004', customerId: 'CUS-003', customer: 'Global Solutions',
            serviceId: 'SRV-006', serviceName: 'System build', plan: 'Enterprise build',
            status: 'Active', mrr: 0, currency: 'USD', billingCycle: 'One-time',
            startDate: '2026-11-20', nextBilling: '—', paymentMethod: 'Bank transfer',
            seats: 0, usage: [
                { label: 'Sprint budget (hours)', used: 118, limit: 160 },
            ],
            addOns: [{ name: 'Data migration (complex)', price: 2500, active: true }],
            availableAddOns: [{ name: 'Extended warranty', price: 1200 }],
            history: [
                { date: '2026-11-20', text: 'Enterprise build kicked off — deal DEA-004', tone: 'default' },
                { date: '2026-11-30', text: 'Deal closed won; delivery started', tone: 'default' },
                { date: '2026-12-01', text: 'Complex data migration completed', tone: 'default' },
            ],
        },
        {
            id: 'CS-005', customerId: 'CUS-003', customer: 'Global Solutions',
            serviceId: 'SRV-009', serviceName: 'Maintenance retainer', plan: 'Extended',
            status: 'Active', mrr: 600, currency: 'USD', billingCycle: 'Monthly',
            startDate: '2026-12-01', nextBilling: '2027-01-01', paymentMethod: 'Bank transfer',
            seats: 0, usage: [
                { label: 'Support hours (Dec)', used: 6, limit: 20 },
            ],
            addOns: [],
            availableAddOns: [{ name: 'Quarterly review', price: 150 }],
            history: [
                { date: '2026-12-01', text: 'Extended retainer started after build handover', tone: 'default' },
            ],
        },
        {
            id: 'CS-006', customerId: 'CUS-005', customer: 'Metro Systems',
            serviceId: 'SRV-001', serviceName: 'POS System', plan: 'Starter',
            status: 'Paused', mrr: 0, currency: 'USD', billingCycle: 'Monthly',
            startDate: '2026-05-10', nextBilling: '2027-01-15', paymentMethod: 'Credit card •••• 8810',
            seats: 1, usage: [
                { label: 'Terminals', used: 1, limit: 1 },
                { label: 'Items', used: 380, limit: 500 },
            ],
            addOns: [],
            availableAddOns: [{ name: 'Inventory sync', price: 49 }],
            history: [
                { date: '2026-05-10', text: 'Subscription started on Starter plan', tone: 'default' },
                { date: '2026-11-18', text: 'Paused pending store renovation', tone: 'warn' },
            ],
        },
        {
            id: 'CS-007', customerId: 'CUS-006', customer: 'Digital Dynamics',
            serviceId: 'SRV-004', serviceName: 'Freelancer Toolkit', plan: 'Studio',
            status: 'Cancelled', mrr: 0, currency: 'USD', billingCycle: 'Monthly',
            startDate: '2026-02-01', nextBilling: '—', paymentMethod: '—',
            seats: 5, usage: [],
            addOns: [],
            availableAddOns: [],
            history: [
                { date: '2026-02-01', text: 'Subscription started on Studio plan', tone: 'default' },
                { date: '2026-09-12', text: 'Cancelled — migrated to in-house tooling', tone: 'negative' },
            ],
        },
        {
            id: 'CS-008', customerId: 'CUS-004', customer: 'Innovation Labs',
            serviceId: 'SRV-005', serviceName: 'Support Tools', plan: 'Basic',
            status: 'Expired', mrr: 0, currency: 'USD', billingCycle: 'Monthly',
            startDate: '2026-06-01', nextBilling: '2026-12-01', paymentMethod: 'Credit card •••• 0031',
            seats: 2, usage: [
                { label: 'Agents', used: 2, limit: 2 },
            ],
            addOns: [],
            availableAddOns: [{ name: 'Live chat', price: 39 }],
            history: [
                { date: '2026-06-01', text: 'Subscription started on Basic plan', tone: 'default' },
                { date: '2026-12-01', text: 'Expired — payment not renewed', tone: 'negative' },
            ],
        },
    ],
    // Company profile — single object (not an array); Organization module edits it
    companyProfile: {
        name: 'Ektazept, Inc.',
        tagline: 'est. 2026 · Portland, OR',
        domain: 'ektazept.io',
        billingEmail: 'billing@ektazept.io',
        currency: 'USD ($)',
        fiscalYear: 'Jan 1 – Dec 31',
    },
    locations: [
        { id: 'LOC-001', name: 'HQ — Portland', address: '1200 SW Market St, Portland, OR', people: 71, isPrimary: true },
        { id: 'LOC-002', name: 'Austin office', address: '3300 Congress Ave, Austin, TX', people: 20, isPrimary: false },
    ],
    apiKeys: [
        { id: 'KEY-001', label: 'Production server', key: 'ek_live_8f2a…c41d', created: '2026-08-14', lastUsed: '2026-12-07' },
        { id: 'KEY-002', label: 'Staging', key: 'ek_test_51b7…9e08', created: '2026-10-02', lastUsed: '2026-12-06' },
    ],
    activity: [],
};

export function seedFor(name) {
    const seed = SEEDS[name];
    return seed === undefined ? [] : JSON.parse(JSON.stringify(seed));
}
