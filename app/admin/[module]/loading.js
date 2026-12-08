// Route-level loading UI for /admin/[module] — the shape-matched skeleton
// of the module being opened (same shapes as the vanilla demo).

import { MODULES } from '@/lib/modules';
import { ModuleSkeleton } from '@/components/ui/ModuleSkeleton';

export default function Loading({ params }) {
    const kind = params?.module && MODULES[params.module] ? MODULES[params.module].skeleton : 'generic';
    return <ModuleSkeleton kind={kind} />;
}
