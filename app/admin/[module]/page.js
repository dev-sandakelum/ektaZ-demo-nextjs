// /admin/[module] — the dynamic route for all 28 modules.
//
// Next.js patterns used here:
//   - generateStaticParams: every module route is prerendered at build time
//   - generateMetadata: per-module <title> + description (SEO/SSR)
//   - Server Component wrapper: renders immediately, streams the client
//     module (code-split via next/dynamic in ModuleLoader) with a Suspense
//     skeleton for the chunk download

import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { MODULES, MODULE_IDS, isModule } from '@/lib/modules';
import ModuleLoader from '@/components/shell/ModuleLoader';
import { ModuleSkeleton } from '@/components/ui/ModuleSkeleton';

export function generateStaticParams() {
    return MODULE_IDS.map((module) => ({ module }));
}

export async function generateMetadata({ params }) {
    const { module } = await params;
    if (!isModule(module)) return { title: 'Not found' };
    const m = MODULES[module];
    return {
        title: m.title,
        description: m.description,
    };
}

export default async function ModulePage({ params }) {
    const { module } = await params;
    if (!isModule(module)) notFound();

    return (
        <Suspense fallback={<ModuleSkeleton kind={MODULES[module].skeleton} />}>
            <ModuleLoader moduleId={module} />
        </Suspense>
    );
}
