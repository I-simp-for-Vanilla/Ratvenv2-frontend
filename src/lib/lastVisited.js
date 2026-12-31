import { useEffect, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router';

/**
 * Dernière page visitée dans chaque section (persistée dans localStorage) :
 * { data: '/data/ratven/clients', notes: '/notes/ToDo.md', scholar: '/scholar/article?url=…', … }
 * L'accueil d'une section (« /notes ») n'est pas mémorisé : il ne remplace jamais la dernière page utile.
 */
const STORAGE_KEY = 'ratven-last-visited-v1';
const SECTIONS = ['data', 'sql', 'assistant', 'notes', 'scholar'];
const SCHOLAR_RESULTS = '/scholar/results';

const load = () => {
    try {
        const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
        return s && typeof s === 'object' ? s : {};
    } catch { return {}; }
};

let visits = load();
const listeners = new Set();
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
function update(next) {
    visits = next;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(visits)); } catch {}
    listeners.forEach((l) => l());
}

const sectionOf = (path) => path.split('/')[1];
const decode = (path) => { try { return decodeURIComponent(path); } catch { return path; } };

function record(pathname, search) {
    const section = sectionOf(pathname);
    if (!SECTIONS.includes(section) || !pathname.split('/')[2]) return;
    const path = pathname + search;
    const patch = { [section]: path };
    if (pathname === SCHOLAR_RESULTS) patch.scholarResults = path; // pour revenir d'un article à ses résultats
    if (Object.keys(patch).some((k) => visits[k] !== patch[k])) update({ ...visits, ...patch });
}

/** La page (ou tout ce que contient ce dossier) n'existe plus. `path` peut être encodé ou non. */
export function forgetVisit(path) {
    const section = sectionOf(path);
    const last = decode(visits[section] ?? '');
    const target = decode(path);
    if (last === target || last.startsWith(`${target}/`)) update({ ...visits, [section]: undefined });
}

/** Un fichier ou un dossier a changé de chemin. `toUrl` transforme un chemin de fichier en adresse. */
export function moveVisit(path, newPath, toUrl) {
    const from = toUrl(path);
    const section = sectionOf(from);
    const last = visits[section];
    if (last === from || last?.startsWith(`${from}/`)) update({ ...visits, [section]: toUrl(newPath) + last.slice(from.length) });
}

/** Derniers résultats Scholar consultés, ou l'accueil Scholar. */
export const lastScholarResults = () => visits.scholarResults ?? '/scholar';

/** Pour le menu : mémorise la page courante et renvoie la dernière page de chaque section. */
export function useLastVisited() {
    const { pathname, search } = useLocation();
    useEffect(() => record(pathname, search), [pathname, search]);
    return useSyncExternalStore(subscribe, () => visits);
}
