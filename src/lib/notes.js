import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

const API = 'http://127.0.0.1:8000';
const NOTES_CHANGED = 'notes-changed';

async function request(path, { method = 'GET', body } = {}) {
  const res = await fetch(`${API}/notes${path}`, {
    method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try { const d = (await res.json()).detail; if (typeof d === 'string') message = d; } catch {}
    throw new Error(message);
  }
  return res.status === 204 ? null : res.json();
}

const enc = encodeURIComponent;
export const listNotes = () => request('');
export const readNote = (name) => request(`/${enc(name)}`).then((d) => d.content);
export const createNote = (name, content = '') => request('', { method: 'POST', body: { name, content } });
export const saveNote = (name, content) => request(`/${enc(name)}`, { method: 'PUT', body: { content } });
export const renameNote = (name, newName) => request(`/${enc(name)}`, { method: 'PATCH', body: { new_name: newName } });
export const deleteNote = (name) => request(`/${enc(name)}`, { method: 'DELETE' });

export const notifyNotesChanged = () => window.dispatchEvent(new Event(NOTES_CHANGED));
export const displayName = (name) => name.replace(/\.md$/i, '');

/** Liste des notes, rechargée à chaque création, renommage ou suppression. */
export function useNotes() {
  const [state, setState] = useState({ notes: null, error: null });
  const reload = useCallback(() => {
    listNotes().then((notes) => setState({ notes, error: null })).catch((error) => setState((s) => ({ ...s, error })));
  }, []);
  useEffect(() => {
    reload();
    window.addEventListener(NOTES_CHANGED, reload);
    return () => window.removeEventListener(NOTES_CHANGED, reload);
  }, [reload]);
  return { ...state, reload };
}

/** createFile(name) crée la note (avec un titre) puis l'ouvre. Renvoie un message d'erreur, sinon rien. */
export function useCreateNote() {
  const navigate = useNavigate();
  return async (name) => {
    try { await createNote(name, `# ${displayName(name)}\n\n`); } catch (e) { return e.message; }
    notifyNotesChanged();
    navigate(`/notes/${enc(name)}`);
  };
}
