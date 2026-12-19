import { useEffect, useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Field from '../ui/Field';
import { checkName, stripExt } from '../../lib/fileTree';

/**
 * Création d'un fichier ou d'un dossier. onSubmit({ name, parent }) renvoie un message d'erreur, ou rien si tout s'est bien passé.
 * folders : chemins des dossiers existants (pour choisir l'emplacement).
 */
export default function EntryModal({ open, type = 'file', ext, parent = '', folders = [], fileLabel = 'fichier', onClose, onSubmit }) {
  const isFolder = type === 'folder';
  const [name, setName] = useState('');
  const [where, setWhere] = useState(parent);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setName(''); setError(''); setWhere(parent); } }, [open, parent]);

  const submit = async (e) => {
    e.preventDefault();
    const clean = isFolder ? name.trim() : stripExt(name.trim(), ext);
    const problem = checkName(clean);
    if (problem) return setError(problem);
    setBusy(true);
    const message = await onSubmit({ name: isFolder ? clean : `${clean}${ext}`, parent: where });
    setBusy(false);
    message ? setError(message) : onClose?.();
  };

  return (
    <Modal open={open} title={isFolder ? 'Nouveau dossier' : `Nouveau ${fileLabel}`} onClose={onClose} width={440}
      footer={<>
        <Button variant="ghost" onClick={onClose}>Annuler</Button>
        <Button variant="primary" type="submit" form="entry-form" disabled={busy || !name.trim()}>Créer</Button>
      </>}>
      <form id="entry-form" onSubmit={submit} noValidate style={{ display: 'grid', gap: 14 }}>
        <Field label={isFolder ? 'Nom du dossier' : `Nom du ${fileLabel}`} value={name} autoFocus error={error}
          hint={isFolder ? undefined : `L’extension ${ext} est ajoutée automatiquement.`}
          onChange={(e) => { setName(e.target.value); setError(''); }} />
        <Field label="Emplacement" as="select" value={where} onChange={(e) => setWhere(e.target.value)}>
          <option value="">/ (racine)</option>
          {folders.map((f) => <option key={f} value={f}>/ {f.split('/').join(' / ')}</option>)}
        </Field>
      </form>
    </Modal>
  );
}
