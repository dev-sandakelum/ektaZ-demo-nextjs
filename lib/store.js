// Data store — the React heart of the port.
//
// The vanilla demo read/wrote localStorage through Storage.load/save and
// re-rendered imperatively. Here the same localStorage keys back a tiny
// external store with subscribe/getSnapshot, consumed through
// useSyncExternalStore:
//
//   - Server snapshot: the seed data (lib/seeds.js) — so every route renders
//     its full HTML on the server (real SSR, meaningful first paint).
//   - Client: localStorage hydrated on module init; any mutation writes
//     through and emits, and every mounted view re-renders automatically.
//
// This replaces window.erpApp.reload(): components subscribe instead of being
// told to re-render.

import { PREFIX, seedFor } from './seeds';

const isServer = typeof window === 'undefined';

// ---- in-memory client cache (authoritative between mutations) ----
const cache = new Map();
const listeners = new Set();
let hydrated = false;

function readLocal(name) {
    try {
        const raw = window.localStorage.getItem(PREFIX + name);
        if (raw !== null) return JSON.parse(raw);
    } catch { /* private mode */ }
    return null;
}

function writeLocal(name, data) {
    try {
        window.localStorage.setItem(PREFIX + name, JSON.stringify(data));
    } catch { /* private mode */ }
}

/** Hydrate the cache from localStorage (seed any missing collection). */
export function hydrate() {
    if (isServer || hydrated) return;
    for (const key of Object.keys(window.localStorage)) {
        if (!key.startsWith(PREFIX)) continue;
        const name = key.slice(PREFIX.length);
        try { cache.set(name, JSON.parse(window.localStorage.getItem(key))); } catch { /* skip */ }
    }
    hydrated = true;
    emit();
}

function emit() {
    listeners.forEach((fn) => fn());
}

function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
}

/** Snapshot for useSyncExternalStore. Arrays are copied defensively. */
function collection(name) {
    if (isServer) return serverSnapshot(name);
    if (!hydrated) hydrate();
    if (!cache.has(name)) {
        const data = readLocal(name);
        cache.set(name, data !== null ? data : seedFor(name));
        if (data === null) writeLocal(name, cache.get(name));
    }
    return cache.get(name);
}

let serverCache = new Map();
function serverSnapshot(name) {
    if (!serverCache.has(name)) serverCache.set(name, seedFor(name));
    return serverCache.get(name);
}

// ---- public API (mirrors the original Storage) ----

export const Store = {
    subscribe,
    getServerSnapshot: (name) => serverSnapshot(name),

    load(name) {
        return collection(name);
    },

    save(name, data) {
        if (!isServer) {
            cache.set(name, data);
            writeLocal(name, data);
            emit();
        }
    },

    nextId(collectionName, prefix) {
        let max = 0;
        if (!isServer) {
            for (const key of Object.keys(window.localStorage)) {
                if (!key.startsWith(PREFIX)) continue;
                const cname = key.slice(PREFIX.length);
                try {
                    (cache.get(cname) ?? readLocal(cname) ?? []).forEach((r) => {
                        const n = parseInt(String(r?.id ?? '').split('-').pop(), 10);
                        if (!isNaN(n) && n > max) max = n;
                    });
                } catch { /* skip */ }
            }
        }
        return `${prefix}-${String(max + 1).padStart(4, '0')}`;
    },

    create(name, record) {
        const data = [...collection(name)];
        data.unshift(record);
        this.save(name, data);
        return record;
    },

    update(name, id, patch) {
        const data = [...collection(name)];
        const idx = data.findIndex((r) => String(r.id) === String(id));
        if (idx === -1) return null;
        data[idx] = { ...data[idx], ...patch };
        this.save(name, data);
        return data[idx];
    },

    delete(name, id) {
        const data = [...collection(name)];
        const next = data.filter((r) => String(r.id) !== String(id));
        const changed = data.length !== next.length;
        if (changed) this.save(name, next);
        return changed;
    },

    reset(name) {
        if (isServer) return;
        if (name) {
            window.localStorage.removeItem(PREFIX + name);
            cache.delete(name);
        } else {
            Object.keys(window.localStorage)
                .filter((k) => k.startsWith(PREFIX))
                .forEach((k) => window.localStorage.removeItem(k));
            cache.clear();
            hydrated = false;
        }
        emit();
    },

    backup() {
        const out = {};
        if (!isServer) {
            Object.keys(window.localStorage)
                .filter((k) => k.startsWith(PREFIX))
                .forEach((k) => {
                    try { out[k] = JSON.parse(window.localStorage.getItem(k)); } catch { /* skip */ }
                });
        }
        return out;
    },
};

/** React hook: live collection from the store (SSR-safe). */
export function useCollection(name) {
    return useSyncExternalStore(
        Store.subscribe,
        () => Store.load(name),
        () => Store.getServerSnapshot(name),
    );
}

// small local import to avoid circular deps in edge tooling
import { useSyncExternalStore } from 'react';

export default Store;
