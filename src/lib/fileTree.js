import { useCallback, useEffect, useState } from 'react';

export const API = 'http://127.0.0.1:8000';

/** Encode chaque segment d'un chemin mais garde les « / » : « Mes notes/Idée.md » → « Mes%20notes/Id%C3%A9e.md ». */
export const enc = (path) => path.split('/').map(encodeURIComponent).join('/');
export const parentOf = (path) => (path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '');
export const baseName = (path) => path.slice(path.lastIndexOf('/') + 1);
export const joinPath = (parent, name) => (parent ? `${parent}/${name}` : name);
export const stripExt = (name, ext) => (name.toLowerCase().endsWith(ext) ? name.slice(0, -ext.length) : name);
export const isInside = (path, folder) => path === folder || path.startsWith(`${folder}/`);

/** Un nom de fichier ou de dossier (sans « / »), même règle que le backend. */
export const NAME_RULE = /^[\p{L}\p{N}_\- .]{1,100}$/u;
export const checkName = (name) => (NAME_RULE.test(name) && !name.startsWith('.') && name === name.trim() ? '' : 'Lettres, chiffres, espaces, - _ . uniquement (100 caractères maximum, sans « / »).');

async function request(url, { method = 'GET', body } = {}) {
  const res = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try { const d = (await res.json()).detail; if (typeof d === 'string') message = d; } catch {}
    throw Object.assign(new Error(message), { status: res.status });
  }
  return res.status === 204 ? null : res.json();
}

/** Client des routes créées par make_files_router (ex. base = '/notes' ou '/sql-files'). */
export function createFilesApi(base) {
  const url = (path = '') => `${API}${base}${path ? `/${enc(path)}` : ''}`;
  return {
    event: `files-changed:${base}`,
    list: () => request(url()),
    read: (path) => request(url(path)).then((d) => d.content),
    create: (path, type = 'file', content = '') => request(url(), { method: 'POST', body: { path, type, content } }),
    save: (path, content) => request(url(path), { method: 'PUT', body: { content } }),
    move: (path, newPath) => request(url(path), { method: 'PATCH', body: { new_path: newPath } }),
    remove: (path) => request(url(path), { method: 'DELETE' }),
    notify() { window.dispatchEvent(new Event(this.event)); },
  };
}

/** Liste à plat renvoyée par le backend, rechargée à chaque notify(). */
export function useFileList(api) {
  const [state, setState] = useState({ entries: null, error: null });
  const reload = useCallback(() => {
    api.list().then((entries) => setState({ entries, error: null })).catch((error) => setState((s) => ({ ...s, error })));
  }, [api]);
  useEffect(() => {
    reload();
    window.addEventListener(api.event, reload);
    return () => window.removeEventListener(api.event, reload);
  }, [api, reload]);
  return { ...state, reload };
}

const byName = (a, b) => a.name.localeCompare(b.name, 'fr', { numeric: true, sensitivity: 'base' });

/** Liste à plat → arbre : [{ ...entry, children: [...] }], dossiers d'abord. */
export function buildTree(entries) {
  const nodes = new Map(entries.map((e) => [e.path, { ...e, children: [] }]));
  const roots = [];
  for (const node of nodes.values()) (nodes.get(parentOf(node.path))?.children ?? roots).push(node);
  const sort = (list) => { list.sort((a, b) => (a.type === b.type ? byName(a, b) : a.type === 'folder' ? -1 : 1)); list.forEach((n) => sort(n.children)); };
  sort(roots);
  return roots;
}

export const countDescendants = (entries, folder) => entries.filter((e) => e.path.startsWith(`${folder}/`)).length;
