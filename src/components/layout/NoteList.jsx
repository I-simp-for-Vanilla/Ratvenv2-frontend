import FileTree from '../files/FileTree';
import { useFileTreeActions } from '../../hooks/useFileTreeActions';
import { notesApi, noteTemplate, useNotes } from '../../lib/notes';

/** Seconde sidebar de la section Notes : dossiers et notes. */
export default function NoteList() {
  const { entries, error } = useNotes();
  const actions = useFileTreeActions(notesApi, '/notes', noteTemplate);
  return (
    <FileTree title="Notes" entries={entries} error={error} ext=".md" fileLabel="note" fileIcon="file-earmark-text" storageKey="ratven-notes-open" {...actions} />
  );
}
