import { useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Field from '../ui/Field';

const NAME = /^[\p{L}\p{N}_\- .]{1,96}$/u;

/** onCreate(name) renvoie un message d'erreur, ou rien si tout s'est bien passé. */
export default function CreateNoteModal({ open, onClose, onCreate }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const close = () => { setName(''); setError(''); onClose?.(); };

  const submit = async (e) => {
    e.preventDefault();
    const base = name.trim().replace(/\.md$/i, '');
    if (!NAME.test(base) || base.startsWith('.')) return setError('Lettres, chiffres, espaces, - _ . uniquement (96 caractères maximum).');
    setBusy(true);
    const message = await onCreate(`${base}.md`);
    setBusy(false);
    message ? setError(message) : close();
  };

  return (
    <Modal open={open} title="Nouvelle note" onClose={close} width={440}
      footer={<>
        <Button variant="ghost" onClick={close}>Annuler</Button>
        <Button variant="primary" type="submit" form="create-note-form" disabled={busy || !name.trim()}>Créer</Button>
      </>}>
      <form id="create-note-form" onSubmit={submit} noValidate>
        <Field label="Titre de la note" value={name} onChange={(e) => { setName(e.target.value); setError(''); }}
          error={error} hint="L’extension .md est ajoutée automatiquement." placeholder="ex. Procédure de sauvegarde" autoFocus />
      </form>
    </Modal>
  );
}
