import { useDeferredValue, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import NoteEditor, { SourceEditor } from '../components/notes/NoteEditor';
import NoteViewer from '../components/notes/NoteViewer';
import EntryModal from '../components/files/EntryModal';
import ExportMenu from '../components/notes/ExportMenu';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';
import { displayName, readNote, saveNote, noteUrl, useCreateNote, useNotes } from '../lib/notes';
import { forgetVisit } from '../lib/lastVisited';
import { useScrollMemory } from '../lib/scrollMemory';

// notion : document rendu, édité bloc par bloc · split : markdown à gauche, aperçu à droite · source : markdown seul · read : lecture seule
const MODES = [{ id: 'notion', label: 'Notion' }, { id: 'split', label: 'Scinder' }, { id: 'source', label: 'Source' }, { id: 'read', label: 'Lecture' }];

function Preview({ text }) {
  const deferred = useDeferredValue(text); // l'aperçu ne ralentit pas la frappe
  return <div className="pv"><NoteViewer>{deferred}</NoteViewer></div>;
}

/** Zone défilante d'une note, qui retrouve sa position de lecture (une par note et par affichage). */
function NoteScroll({ id, children }) {
  return <div ref={useScrollMemory(id)} className="nt-scroll">{children}</div>;
}

export default function NotesPage() {
  const name = useParams()['*'] || null; // /notes = aucune note ouverte, /notes/dossier/note.md = note ouverte (chemin complet)
  const { entries } = useNotes();
  const create = useCreateNote();
  const [creating, setCreating] = useState(false);
  const [mode, setMode] = useState(() => { try { const m = localStorage.getItem('ratven-notes-mode'); return MODES.some((x) => x.id === m) ? m : 'notion'; } catch { return 'notion'; } });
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
      .catch((e) => { if (cancelled) return; setError(e.message); if (e.status === 404) forgetVisit(noteUrl(name)); });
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
  const onText = (text) => setDoc((d) => ({ ...d, text }));

  if (!name) {
    return (
      <>
        <EmptyState icon="journal-text" title="Aucune note ouverte" text="Choisissez une note dans la liste ou créez-en une."
          action={<Button variant="primary" icon="plus-lg" onClick={() => setCreating(true)}>Nouvelle note</Button>} />
        <EntryModal open={creating} ext=".md" fileLabel="note" folders={(entries ?? []).filter((e) => e.type === 'folder').map((e) => e.path)}
          onClose={() => setCreating(false)} onSubmit={({ name: n, parent }) => create(parent ? `${parent}/${n}` : n)} />
      </>
    );
  }
  if (error && !ready) return <EmptyState icon="file-earmark-x" title="Note introuvable" text={error} />;

  const scrollId = (part) => `${noteUrl(name)}#${mode}${part}`;
  const source = <NoteScroll key={scrollId('-source')} id={scrollId('-source')}><SourceEditor value={doc.text} onChange={onText} onSave={save} /></NoteScroll>;
  const preview = <NoteScroll key={scrollId('-preview')} id={scrollId('-preview')}><Preview text={doc.text} /></NoteScroll>;
  const body = {
    notion: <NoteScroll key={scrollId('')} id={scrollId('')}><NoteEditor key={doc.name} value={doc.text} onChange={onText} onSave={save} autoFocus={doc.text.trim().split('\n').length <= 1} /></NoteScroll>,
    split: <div className="nt-split">{source}{preview}</div>,
    source,
    read: preview,
  }[mode];

  const state = saving ? 'Enregistrement…' : error ? error : dirty ? 'Modifié' : 'Enregistré';
  return (
    <div className="nt">
      <header className="nt-top">
        <i className="bi bi-file-earmark-text" style={{ color: 'var(--violet-hi)' }} aria-hidden="true" />
        <h1 className="nt-name">{displayName(name)}</h1>
        <span className="nt-state" style={error ? { color: 'var(--danger)' } : undefined}>{state}</span>
        <ExportMenu name={ready ? name : null} text={doc.text} />
        <div className="segmented" role="tablist" aria-label="Affichage">
          {MODES.map((m) => <button key={m.id} role="tab" type="button" aria-selected={mode === m.id} onClick={() => pickMode(m.id)}>{m.label}</button>)}
        </div>
      </header>
      {!ready ? <p className="muted" style={{ padding: 24 }}>Chargement…</p> : body}
    </div>
  );
}
