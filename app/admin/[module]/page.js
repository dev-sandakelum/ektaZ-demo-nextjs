'use client';

// The [module] route page renders nothing itself. The admin layout (which
// receives this page as children) detects the module from the URL and loads
// the matching module's render()/init() into #contentArea — the same contract
// the vanilla app.js used. Client-side navigation between /admin/<module>
// routes remounts only this page; the layout persists, so sidebar state,
// the command palette, and notifications stay mounted.

export default function ModulePage() {
    return null;
}
