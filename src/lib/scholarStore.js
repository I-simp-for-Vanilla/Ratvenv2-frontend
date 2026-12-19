import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router';
import { extractInfo, extractResults, toSearchParams } from './scholar';

/**
 * Mémoire de la section Scholar (persistée dans localStorage) :
 *  - cache     : résultats déjà récupérés, par URL d'API (30 max, périmés après 24 h)
 *  - history   : recherches récentes (30 max)
 *  - last      : dernière page Scholar visitée (pour y revenir depuis le menu)
 */
const STORAGE_KEY = 'ratven-scholar-v1';
const MAX_CACHE = 30;
const MAX_HISTORY = 30;
const TTL = 24 * 60 * 60 * 1000;

const EMPTY = { cache: {}, history: [], last: null };
const load = () => {
    try {
        const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
        return s && typeof s === 'object' ? { ...EMPTY, ...s } : EMPTY;
    } catch { return EMPTY; }
};

let state = load();
const listeners = new Set();
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
const notify = () => listeners.forEach((l) => l());

function persist() {
    for (let i = 0; i < 3; i++) {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); return; } catch {
            // quota dépassé : on supprime la moitié la plus ancienne du cache et on réessaie
            const entries = Object.entries(state.cache).sort((a, b) => b[1].ts - a[1].ts);
            state = { ...state, cache: Object.fromEntries(entries.slice(0, Math.floor(entries.length / 2))) };
        }
    }
}
function update(patch) { state = { ...state, ...patch }; persist(); notify(); }

// Synchronisation entre onglets
window.addEventListener('storage', (e) => { if (e.key === STORAGE_KEY) { state = load(); notify(); } });

/* ---------- cache ---------- */
export const getCached = (key) => {
    const e = state.cache[key];
    return e && Date.now() - e.ts < TTL ? e : null;
};
function putCached(key, data) {
    const cache = Object.fromEntries(
        Object.entries({ ...state.cache, [key]: { data, ts: Date.now() } }).sort((a, b) => b[1].ts - a[1].ts).slice(0, MAX_CACHE)
    );
    update({ cache });
}

/* ---------- historique ---------- */
export function addHistory(q, filters) {
    const key = toSearchParams(q, filters).toString();
    if (state.history[0]?.key === key) return;
    const clean = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '' && v != null));
    update({ history: [{ key, q: q.trim(), filters: clean, ts: Date.now() }, ...state.history.filter((h) => h.key !== key)].slice(0, MAX_HISTORY) });
}
export const removeHistory = (key) => update({ history: state.history.filter((h) => h.key !== key) });
export const clearHistory = () => update({ history: [] });
export const useScholarHistory = () => useSyncExternalStore(subscribe, () => state.history);

/* ---------- retour dans la section ---------- */
const setLast = (path) => { if (state.last !== path) update({ last: path }); };

/** Pour le lien du menu : mémorise la page Scholar courante et renvoie où aller. */
export function useScholarEntryPath() {

    const { pathname, search } = useLocation();
    const last = useSyncExternalStore(subscribe, () => state.last);
    const inScholar = pathname.startsWith('/scholar');
    useEffect(() => { if (inScholar) setLast(pathname + search); }, [inScholar, pathname, search]);
    console.log(inScholar ? (pathname + search) : (last ?? '/scholar'))
    return inScholar ? (pathname + search) : (last ?? '/scholar');
}

/* ---------- recherche avec cache ---------- */
/**
 * Remplace useFetch pour les résultats : sert le cache s'il existe, sinon appelle l'API puis mémorise.
 * url = null → rien à faire. reload() force un nouvel appel.
 */
export function useScholarSearch(url) {
    const entry = useSyncExternalStore(subscribe, () => (url ? state.cache[url] : undefined));
    const fresh = entry && Date.now() - entry.ts < TTL ? entry : null;
    const [local, setLocal] = useState({ url: null, data: null, error: null }); // dernier résultat réseau (même vide)
    const [reloading, setReloading] = useState(false);
    const [tick, setTick] = useState(0);
    const forced = useRef(false);

    useEffect(() => {
        if (!url) return;
        if (getCached(url) && !forced.current) return; // déjà en mémoire : aucun appel
        forced.current = false;
        const controller = new AbortController();
        fetch(url, { signal: controller.signal })
            .then((res) => { if (!res.ok) throw new Error(`HTTP ${res.status}`); return res.json(); })
            .then((raw) => {
                const data = { results: extractResults(raw), ...extractInfo(raw) };
                if (data.results.length > 0) putCached(url, data); // on ne mémorise pas un « aucun résultat »
                setLocal({ url, data, error: null });
                setReloading(false);
            })
            .catch((error) => {
                if (error.name === 'AbortError') return;
                setLocal({ url, data: null, error });
                setReloading(false);
            });
        return () => controller.abort();
    }, [url, tick]);

    const data = fresh?.data ?? (local.url === url ? local.data : null);
    const error = local.url === url ? local.error : null;
    return {
        results: data?.results ?? [], total: data?.total, time: data?.time, error,
        loading: !!url && ((!data && !error) || reloading),
        cachedAt: fresh?.ts ?? null,
        reload: () => { forced.current = true; setReloading(true); setLocal((l) => ({ ...l, error: null })); setTick((t) => t + 1); },
    };
}

export function timeAgo(ts) {
    const s = Math.round((Date.now() - ts) / 1000);
    if (s < 60) return 'à l’instant';
    const m = Math.round(s / 60);
    if (m < 60) return `il y a ${m} min`;
    const h = Math.round(m / 60);
    if (h < 24) return `il y a ${h} h`;
    return `il y a ${Math.round(h / 24)} j`;
}