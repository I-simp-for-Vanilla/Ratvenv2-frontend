import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import MarkdownEditor from '../components/notes/MarkdownEditor';
import NoteViewer from '../components/notes/NoteViewer';
import CreateNoteModal from '../components/notes/CreateNoteModal';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';
import { displayName, readNote, saveNote, useCreateNote } from '../lib/notes';

const MODES = [{ id: 'edit', label: 'Éditer' }, { id: 'split', label: 'Scinder' }, { id: 'read', label: 'Lire' }];

export default function NotesPage() {
  const { name } = useParams(); // /notes = aucune note ouverte, /notes/:name = note ouverte
  const create = useCreateNote();
  const [creating, setCreating] = useState(false);
  const [mode, setMode] = useState(() => { try { return localStorage.getItem('ratven-notes-mode') || 'split'; } catch { return 'split'; } });
  const [doc, setDoc] = useState({ name: null, text: '', saved: '' }); // la note chargée (peut retarder sur l'adresse)
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const docRef = useRef(doc);
  docRef.current = doc;

  const ready = doc.name === name;
  const dirty = ready && doc.text !== doc.saved;

  useEffect(() => { // chargement
    if (!name) return;
    let cancelled = false;
    setError(null);
    readNote(name).then((text) => { if (!cancelled) setDoc({ name, text, saved: text }); })
      .catch((e) => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, [name]);

  const save = async () => {
    const { name: n, text } = docRef.current;
    if (!n) return;
    setSaving(true);
    try { await saveNote(n, text); setDoc((d) => (d.name === n ? { ...d, saved: text } : d)); setError(null); }
    catch (e) { setError(e.message); }
    finally { setSaving(false); }
  };

  useEffect(() => { // enregistrement automatique 800 ms après la dernière frappe
    if (!dirty) return;
    const t = setTimeout(save, 800);
    return () => clearTimeout(t);
  }, [doc.text, dirty]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => { // changement de note ou sortie de la page : on enregistre ce qui est en attente
    const d = docRef.current;
    if (d.name && d.text !== d.saved) saveNote(d.name, d.text).catch(() => {});
  }, [name]);

  const pickMode = (m) => { setMode(m); try { localStorage.setItem('ratven-notes-mode', m); } catch {} };

  if (!name) {
    return (
      <>
        <EmptyState icon="journal-text" title="Aucune note ouverte" text="Choisissez une note dans la liste ou créez-en une."
          action={<Button variant="primary" icon="plus-lg" onClick={() => setCreating(true)}>Nouvelle note</Button>} />
        <CreateNoteModal open={creating} onClose={() => setCreating(false)} onCreate={create} />
      </>
    );
  }
  if (error && !ready) return <EmptyState icon="file-earmark-x" title="Note introuvable" text={error} />;

  const state = saving ? 'Enregistrement…' : error ? error : dirty ? 'Modifié' : 'Enregistré';
  return (
    <div className="nt">
      <header className="nt-top">
        <i className="bi bi-file-earmark-text" style={{ color: 'var(--violet-hi)' }} aria-hidden="true" />
        <h1 className="nt-name">{displayName(name)}</h1>
        <span className="nt-state" style={error ? { color: 'var(--danger)' } : undefined}>{state}</span>
        <span style={{ flex: 1 }} />
        <div className="segmented" role="tablist" aria-label="Affichage">
          {MODES.map((m) => <button key={m.id} role="tab" type="button" aria-selected={mode === m.id} onClick={() => pickMode(m.id)}>{m.label}</button>)}
        </div>
      </header>
      {!ready ? <p className="muted" style={{ padding: 24 }}>Chargement…</p> : (
        <div className={`nt-body mode-${mode}`}>
          {mode !== 'read' && <div className="nt-pane nt-edit"><MarkdownEditor value={doc.text} onChange={(text) => setDoc((d) => ({ ...d, text }))} onSave={save} /></div>}
          {mode !== 'edit' && <div className="nt-pane"><div className="nt-doc"><NoteViewer>{doc.text}</NoteViewer></div></div>}
        </div>
      )}
    </div>
  );
}
