import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import SidePanel from './SidePanel';
import IconButton from '../ui/IconButton';
import ConfirmModal from '../ui/ConfirmModal';
import CreateNoteModal from '../notes/CreateNoteModal';
import { deleteNote, displayName, notifyNotesChanged, renameNote, useCreateNote, useNotes } from '../../lib/notes';

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function Row({ note, active, onRenamed, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(displayName(note.name));
  const [error, setError] = useState('');

  const save = async () => {
    const next = `${title.trim().replace(/\.md$/i, '')}.md`;
    if (next === note.name || !title.trim()) return setEditing(false);
    try { await renameNote(note.name, next); setEditing(false); onRenamed(next); }
    catch (e) { setError(e.message); }
  };

  if (editing) {
    return (
      <div className="conv-row editing">
        <input className="input" autoFocus value={title} aria-label="Titre de la note" aria-invalid={!!error} onChange={(e) => { setTitle(e.target.value); setError(''); }}
          onBlur={save} onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') { setEditing(false); setError(''); } }} />
        {error && <small style={{ color: 'var(--danger)', padding: '2px 4px' }}>{error}</small>}
      </div>
    );
  }
  return (
    <div className={`tree-row conv-row${active ? ' active' : ''}`}>
      <Link to={`/notes/${encodeURIComponent(note.name)}`} className="tree-link" style={{ paddingLeft: 10 }} title={displayName(note.name)}>
        <i className="bi bi-file-earmark-text" aria-hidden="true" /><span className="conv-title">{displayName(note.name)}</span>
      </Link>
      <span className="conv-actions">
        <IconButton icon="pencil" label="Renommer" onClick={() => { setTitle(displayName(note.name)); setEditing(true); }} />
        <IconButton icon="trash" label="Supprimer" onClick={onDelete} />
      </span>
    </div>
  );
}

/** Seconde sidebar de la section Notes. Réutilise les classes .conv-* de assistant.css. */
export default function NoteList() {
  const { name } = useParams();
  const navigate = useNavigate();
  const { notes, error } = useNotes();
  const create = useCreateNote();
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const list = (notes ?? []).filter((n) => norm(n.name).includes(norm(query)));

  return (
    <SidePanel title="Notes" actions={<IconButton icon="file-earmark-plus" label="Nouvelle note" onClick={() => setCreating(true)} />}>
      {error && <p style={{ padding: 8, color: 'var(--danger)' }}>Impossible de charger les notes ({error.message}).</p>}
      {notes?.length > 0 && (
        <div className="input-wrap conv-search">
          <i className="bi bi-search" aria-hidden="true" />
          <input className="input" type="search" placeholder="Rechercher…" aria-label="Rechercher une note" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      )}
      {notes?.length === 0 && <p className="muted" style={{ padding: 8 }}>Aucune note pour le moment.</p>}
      {notes?.length > 0 && list.length === 0 && <p className="muted" style={{ padding: 8 }}>Aucune note trouvée.</p>}
      {list.map((n) => (
        <Row key={n.name} note={n} active={n.name === name} onDelete={() => setToDelete(n)}
          onRenamed={(next) => { notifyNotesChanged(); if (n.name === name) navigate(`/notes/${encodeURIComponent(next)}`, { replace: true }); }} />
      ))}
      <CreateNoteModal open={creating} onClose={() => setCreating(false)} onCreate={create} />
      <ConfirmModal open={!!toDelete} title="Supprimer la note" confirmLabel="Supprimer"
        text={`« ${toDelete && displayName(toDelete.name)} » sera supprimée définitivement.`} onClose={() => setToDelete(null)}
        onConfirm={async () => { await deleteNote(toDelete.name).catch(() => {}); notifyNotesChanged(); if (toDelete.name === name) navigate('/notes'); setToDelete(null); }} />
    </SidePanel>
  );
}
