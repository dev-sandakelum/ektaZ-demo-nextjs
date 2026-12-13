'use client';

// Route error boundary for /admin/[module]: a module that throws while
// rendering (e.g. corrupted stored data) shows this panel inside the admin
// shell, with a retry and a demo-data reset — the rest of the admin area
// keeps working.

import { useState } from 'react';
import { Store } from '@/lib/store';
import Ic from '@/components/ui/Ic';

export default function ModuleError({ error, reset }) {
    const [confirming, setConfirming] = useState(false);
    return (
        <div className="admin-error" role="alert">
            <div className="admin-error-icon"><Ic name="warn" width={22} height={22} /></div>
            <h1>This page couldn’t load</h1>
            <p>Something went wrong while displaying this module. The rest of the admin area keeps working.</p>
            <div className="admin-error-actions">
                <button type="button" className="btn btn-primary" onClick={() => reset()}>Try again</button>
                <button type="button" className="btn btn-secondary" onClick={() => setConfirming(true)}>Reset demo data</button>
            </div>
            {confirming ? (
                <div className="admin-error-confirm">
                    <p>Resetting clears the stored demo data in this browser and reloads the page.</p>
                    <div className="admin-error-actions">
                        <button
                            type="button"
                            className="btn btn-danger"
                            onClick={() => { Store.reset(); window.location.reload(); }}
                        >
                            Reset and reload
                        </button>
                        <button type="button" className="btn btn-secondary" onClick={() => setConfirming(false)}>Cancel</button>
                    </div>
                </div>
            ) : null}
        </div>
    );
}
