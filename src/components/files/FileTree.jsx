import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import SidePanel from '../layout/SidePanel';
import IconButton from '../ui/IconButton';
import ConfirmModal from '../ui/ConfirmModal';
import EntryModal from './EntryModal';
import { baseName, buildTree, checkName, countDescendants, isInside, joinPath, parentOf, stripExt } from '../../lib/fileTree';

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function Rename({ node, ext, initial, onMove, onDone }) {
  const [value, setValue] = useState(initial);
  const [err, setErr] = useState('');
  const finish = async () => {
    const name = node.type === 'file' ? `${stripExt(value.trim(), ext)}${ext}` : value.trim();
    if (name === node.name) return onDone();
    const problem = checkName(node.type === 'file' ? stripExt(name, ext) : name);
    if (problem) return setErr(problem);
    const e = await onMove(node.path, joinPath(parentOf(node.path), name));
    e ? setErr(e) : onDone();
  };
  return (
    <div className="ft-edit">
      <input className="input" autoFocus value={value} aria-label={`Renommer ${node.name}`} aria-invalid={!!err}
        onFocus={(e) => e.target.select()} onChange={(e) => { setValue(e.target.value); setErr(''); }}
        onBlur={finish} onKeyDown={(e) => { if (e.key === 'Enter') finish(); if (e.key === 'Escape') onDone(); }} />
      {err && <small className="ft-err">{err}</small>}
    </div>
  );
}

/**
 * Arbre de fichiers et de dossiers réutilisable (notes, fichiers SQL…).
 *   entries    liste à plat du backend ([{ path, name, type }]) · null pendant le chargement
 *   activePath chemin du fichier ouvert
 *   to(path)   URL d'un fichier
 *   ext        extension imposée aux fichiers (« .md », « .sql »)
 *   onCreate({ path, type }) · onMove(path, newPath) · onDelete(entry) renvoient un message d'erreur, ou rien si tout s'est bien passé
 */
export default function FileTree({ title, entries, error, activePath, to, ext, fileLabel = 'fichier', fileIcon = 'file-earmark', hideExt = true, storageKey, onCreate, onMove, onDelete }) {
  const [open, setOpen] = useState(() => { try { return new Set(JSON.parse(localStorage.getItem(storageKey) || '[]')); } catch { return new Set(); } });
  const [selected, setSelected] = useState('');          // dossier qui reçoit les créations
  const [creating, setCreating] = useState(null);        // { type, parent }
  const [renaming, setRenaming] = useState(null);        // chemin
  const [toDelete, setToDelete] = useState(null);
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState('');
  const [dropTarget, setDropTarget] = useState(null);    // chemin du dossier survolé, '' = racine
  const dragged = useRef(null);

  const list = entries ?? [];
  const folders = useMemo(() => list.filter((e) => e.type === 'folder').map((e) => e.path).sort((a, b) => a.localeCompare(b, 'fr')), [entries]); // eslint-disable-line
  const q = norm(query.trim());
  const visible = useMemo(() => { // recherche : entrées trouvées + leurs dossiers parents
    if (!q) return null;
    const keep = new Set();
    for (const e of list) {
      if (!norm(e.name).includes(q)) continue;
      for (let p = e.path; p; p = parentOf(p)) keep.add(p);
    }
    return keep;
  }, [entries, q]); // eslint-disable-line
  const roots = useMemo(() => buildTree(visible ? list.filter((e) => visible.has(e.path)) : list), [entries, visible]); // eslint-disable-line

  const persist = (set) => { try { localStorage.setItem(storageKey, JSON.stringify([...set])); } catch {} };
  const toggle = (path) => setOpen((s) => { const n = new Set(s); n.has(path) ? n.delete(path) : n.add(path); persist(n); return n; });
  const expand = (path) => setOpen((s) => { const n = new Set(s); for (let p = path; p; p = parentOf(p)) n.add(p); persist(n); return n; });

  useEffect(() => { if (activePath) { expand(parentOf(activePath)); setSelected(parentOf(activePath)); } }, [activePath]); // eslint-disable-line

  const run = async (fn) => { setMessage(''); const err = await fn(); if (err) setMessage(err); return err; };

  const submitCreate = async ({ name, parent }) => {
    const err = await onCreate({ path: joinPath(parent, name), type: creating.type });
    if (!err) expand(parent);
    return err;
  };

  const move = (path, targetFolder) => {
    setDropTarget(null);
    if (!path || parentOf(path) === targetFolder || isInside(targetFolder, path)) return; // déjà là, ou dossier dans lui-même
    run(async () => { const err = await onMove(path, joinPath(targetFolder, baseName(path))); if (!err) expand(targetFolder); return err; });
  };

  const dropProps = (folder) => ({
    onDragOver: (e) => { if (!dragged.current || isInside(folder, dragged.current)) return; e.preventDefault(); e.stopPropagation(); setDropTarget(folder); },
    onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDropTarget((t) => (t === folder ? null : t)); },
    onDrop: (e) => { e.preventDefault(); e.stopPropagation(); move(dragged.current, folder); dragged.current = null; },
  });

  const label = (n) => (n.type === 'file' && hideExt ? stripExt(n.name, ext) : n.name);
  const startCreate = (type, parent = selected) => { setMessage(''); setCreating({ type, parent: folders.includes(parent) ? parent : '' }); };

  const renderNode = (node, depth) => {
    const isFolder = node.type === 'folder';
    const expanded = isFolder && (visible ? true : open.has(node.path));
    const active = !isFolder && node.path === activePath;
    const pad = 6 + depth * 14;
    return (
      <div key={node.path} role="treeitem" aria-expanded={isFolder ? expanded : undefined} aria-selected={active}>
        {renaming === node.path ? (
          <div style={{ paddingLeft: pad }}><Rename node={node} ext={ext} initial={label(node)} onMove={onMove} onDone={() => setRenaming(null)} /></div>
        ) : (
          <div className={`tree-row ft-row${active ? ' active' : ''}${isFolder && selected === node.path ? ' ft-sel' : ''}${dropTarget === node.path ? ' ft-drop' : ''}`}
            draggable onDragStart={(e) => { dragged.current = node.path; e.dataTransfer?.setData('text/plain', node.path); }} onDragEnd={() => { dragged.current = null; setDropTarget(null); }}
            {...(isFolder ? dropProps(node.path) : {})}>
            {isFolder ? (
              <button type="button" className="ft-main" style={{ paddingLeft: pad }} aria-label={`${expanded ? 'Replier' : 'Déplier'} ${node.name}`}
                onClick={() => { setSelected(node.path); toggle(node.path); }}>
                <i className={`bi bi-chevron-right ft-chev${expanded ? ' on' : ''}`} aria-hidden="true" />
                <i className={`bi bi-folder${expanded ? '2-open' : ''}`} aria-hidden="true" style={{ color: 'var(--violet-hi)' }} />
                <span className="ft-name">{label(node)}</span>
              </button>
            ) : (
              <Link to={to(node.path)} className="tree-link ft-main" style={{ paddingLeft: pad + 22 }} title={node.path}>
                <i className={`bi bi-${fileIcon}`} aria-hidden="true" /><span className="ft-name">{label(node)}</span>
              </Link>
            )}
            <span className="ft-actions">
              {isFolder && <IconButton icon="file-earmark-plus" label={`Nouveau ${fileLabel} dans ${node.name}`} onClick={() => startCreate('file', node.path)} />}
              {isFolder && <IconButton icon="folder-plus" label={`Nouveau dossier dans ${node.name}`} onClick={() => startCreate('folder', node.path)} />}
              <IconButton icon="pencil" label={`Renommer ${node.name}`} onClick={() => setRenaming(node.path)} />
              <IconButton icon="trash" label={`Supprimer ${node.name}`} onClick={() => setToDelete(node)} />
            </span>
          </div>
        )}
        {expanded && node.children.length > 0 && <div role="group">{node.children.map((c) => renderNode(c, depth + 1))}</div>}
        {expanded && isFolder && node.children.length === 0 && !visible && <div className="ft-empty" style={{ paddingLeft: pad + 40 }}>Dossier vide</div>}
      </div>
    );
  };

  const deleteText = toDelete && (toDelete.type === 'folder'
    ? (() => { const n = countDescendants(list, toDelete.path); return `Le dossier « ${toDelete.name} »${n ? ` et ${n > 1 ? `ses ${n} éléments` : 'son élément'}` : ''} seront supprimés définitivement.`; })()
    : `« ${label(toDelete)} » sera supprimé définitivement.`);

  return (
    <SidePanel title={title} actions={<>
      <IconButton icon="file-earmark-plus" label={`Nouveau ${fileLabel}`} onClick={() => startCreate('file')} />
      <IconButton icon="folder-plus" label="Nouveau dossier" onClick={() => startCreate('folder')} />
    </>}>
      {error && <p className="ft-err" style={{ padding: 8 }}>Impossible de charger la liste ({error.message}).</p>}
      {list.length > 0 && (
        <div className="input-wrap ft-search">
          <i className="bi bi-search" aria-hidden="true" />
          <input className="input" type="search" placeholder="Rechercher…" aria-label="Rechercher" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      )}
      {message && <p className="ft-err" role="alert" style={{ padding: '4px 8px' }}>{message}</p>}
      <div role="tree" aria-label={title} className={`ft-tree${dropTarget === '' ? ' ft-drop-root' : ''}`} {...dropProps('')}>
        {roots.map((n) => renderNode(n, 0))}
        {entries && list.length === 0 && <p className="muted" style={{ padding: 8 }}>Rien pour le moment.</p>}
        {visible && roots.length === 0 && <p className="muted" style={{ padding: 8 }}>Aucun résultat.</p>}
        {dragged.current && !visible && <div className="ft-rootzone" {...dropProps('')}>Déposer ici pour déplacer à la racine</div>}
      </div>
      <EntryModal open={!!creating} type={creating?.type} parent={creating?.parent} folders={folders} ext={ext} fileLabel={fileLabel}
        onClose={() => setCreating(null)} onSubmit={submitCreate} />
      <ConfirmModal open={!!toDelete} title={toDelete?.type === 'folder' ? 'Supprimer le dossier' : `Supprimer le ${fileLabel}`} confirmLabel="Supprimer" text={deleteText}
        onClose={() => setToDelete(null)} onConfirm={async () => { const n = toDelete; setToDelete(null); await run(() => onDelete(n)); }} />
    </SidePanel>
  );
}
