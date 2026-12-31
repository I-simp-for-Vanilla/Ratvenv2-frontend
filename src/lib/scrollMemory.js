import { useLayoutEffect, useRef } from 'react';

/**
 * Position de défilement par page (persistée dans localStorage) : { '/notes/ToDo.md#notion': 1240, '/assistant/<id>': 300, … }
 * Les plus anciennes sont oubliées au-delà de MAX.
 */
const STORAGE_KEY = 'ratven-scroll-v1';
const MAX = 200;
const SETTLE = 3000; // ms pendant lesquelles le contenu peut encore grandir (formules, graphiques, images…)
const END_GAP = 40;  // px : en dessous, on considère que la page est tout en bas

const load = () => {
    try {
        const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
        return new Map(s && typeof s === 'object' ? Object.entries(s) : []);
    } catch { return new Map(); }
};

const positions = load();
let timer = null;
function flush() {
    clearTimeout(timer); timer = null;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(positions))); } catch {}
}
const persist = () => { clearTimeout(timer); timer = setTimeout(flush, 400); };
window.addEventListener('pagehide', () => { if (timer) flush(); });

function put(key, top) {
    positions.delete(key); // réinsérée à la fin : la plus récente
    if (top !== null) positions.set(key, top);
    if (positions.size > MAX) positions.delete(positions.keys().next().value);
    persist();
}

const isUnder = (key, url) => key === url || key.startsWith(`${url}#`) || key.startsWith(`${url}/`);

/** La page (ou tout ce que contient ce dossier) n'existe plus. */
export function forgetScroll(url) {
    for (const key of [...positions.keys()]) if (isUnder(key, url)) put(key, null);
}
/** Un fichier ou un dossier a changé d'adresse. */
export function moveScroll(from, to) {
    for (const [key, top] of [...positions]) if (isUnder(key, from)) { put(key, null); put(to + key.slice(from.length), top); }
}

/**
 * Renvoie la ref à poser sur un conteneur défilant (avec un seul enfant) : sa position est mémorisée sous `key` et
 * retrouvée au retour. key = null : rien à faire. toEnd : sans position mémorisée, on se place en bas (conversations).
 */
export function useScrollMemory(key, { toEnd = false } = {}) {
    const ref = useRef(null);
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el || !key) return;
        const saved = positions.get(key);
        let restoring = saved !== undefined || toEnd;
        const apply = () => { if (restoring) el.scrollTop = saved ?? el.scrollHeight; };
        if (restoring) el.style.overflowAnchor = 'none'; // sinon le navigateur ajuste aussi la position de son côté, et elle dérive
        apply();

        // Le contenu grandit encore : on se replace, jusqu'à ce que l'utilisateur agisse
        const observer = new ResizeObserver(apply);
        if (restoring && el.firstElementChild) observer.observe(el.firstElementChild);
        const stop = () => { restoring = false; el.style.overflowAnchor = ''; observer.disconnect(); };
        const settle = setTimeout(stop, SETTLE);
        const actions = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
        actions.forEach((a) => window.addEventListener(a, stop, { capture: true, passive: true }));

        const onScroll = () => {
            if (restoring) return;
            const atEnd = toEnd && el.scrollHeight - el.scrollTop - el.clientHeight < END_GAP;
            put(key, atEnd ? null : Math.round(el.scrollTop));
        };
        el.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            stop();
            clearTimeout(settle);
            actions.forEach((a) => window.removeEventListener(a, stop, { capture: true }));
            el.removeEventListener('scroll', onScroll);
        };
    }, [key, toEnd]);
    return ref;
}
