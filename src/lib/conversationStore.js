import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'ratven-conversations-v1';
const MAX = 100;

export const newId = () => crypto.randomUUID?.() ?? `${Date.now()}${Math.random().toString(36).slice(2)}`;

function load() {
    try {
        const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (Array.isArray(s?.list)) {
            return { list: s.list.map((c) => ({ ...c, messages: (c.messages ?? []).map((m) => (m.pending ? { ...m, pending: false } : m)) })) };
        }
    } catch {}
    return { list: [] };
}

let state = load();
let timer = null;
const listeners = new Set();
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };

function flush() {
    clearTimeout(timer); timer = null;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {
        state = { list: state.list.slice(0, Math.max(1, Math.floor(state.list.length / 2))) };
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
    }
}
const set = (list) => { state = { list }; listeners.forEach((l) => l()); clearTimeout(timer); timer = setTimeout(flush, 400); };
window.addEventListener('pagehide', () => { if (timer) flush(); });

const makeTitle = (text) => {
    const t = text.replace(/\s+/g, ' ').trim();
    return t.length > 48 ? `${t.slice(0, 47)}…` : t || 'Nouvelle conversation';
};

export function createConversation(firstText) {
    const now = Date.now();
    const conv = { id: newId(), title: makeTitle(firstText), createdAt: now, updatedAt: now, messages: [] };
    set([conv, ...state.list].slice(0, MAX));
    return conv.id;
}
export const addMessages = (id, msgs) =>
    set(state.list.map((c) => (c.id === id ? { ...c, updatedAt: Date.now(), messages: [...c.messages, ...msgs] } : c)));

export const patchMessage = (id, msgId, patch, touch = false) =>
    set(state.list.map((c) => (c.id !== id ? c : {
        ...c, ...(touch ? { updatedAt: Date.now() } : {}),
        messages: c.messages.map((m) => (m.id === msgId ? { ...m, ...patch(m) } : m)),
    })));

export const renameConversation = (id, title) =>
    set(state.list.map((c) => (c.id === id ? { ...c, title: title.trim() || c.title } : c)));
export const deleteConversation = (id) => set(state.list.filter((c) => c.id !== id));

export const useConversations = () => useSyncExternalStore(subscribe, () => state.list);
export function useConversation(id) {
    const list = useConversations();
    return id ? list.find((c) => c.id === id) ?? null : null;
}