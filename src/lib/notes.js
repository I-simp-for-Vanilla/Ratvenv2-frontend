import { useNavigate } from 'react-router';
import { baseName, createFilesApi, enc, stripExt, useFileList } from './fileTree';

export const notesApi = createFilesApi('/notes');
export const noteUrl = (path) => `/notes/${enc(path)}`;
export const displayName = (path) => stripExt(baseName(path), '.md');
export const noteTemplate = (path) => `# ${displayName(path)}\n\n`;

export const readNote = notesApi.read;
export const saveNote = notesApi.save;
export const useNotes = () => useFileList(notesApi);

/** create(path) crée la note à ce chemin (avec un titre) puis l'ouvre. Renvoie un message d'erreur, sinon rien. */
export function useCreateNote() {
  const navigate = useNavigate();
  return async (path) => {
    try { await notesApi.create(path, 'file', noteTemplate(path)); } catch (e) { return e.message; }
    notesApi.notify();
    navigate(noteUrl(path));
  };
}
