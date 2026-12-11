import { useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Field from '../ui/Field';

const NAME = /^[\p{L}\p{N}_\- .]{1,96}$/u; // nom sans l'extension

/** onCreate(name) doit renvoyer un message d'erreur, ou rien si tout s'est bien passé. */
export default function CreateSqlFileModal({ open, onClose, onCreate, title = 'Nouveau fichier SQL', submitLabel = 'Créer' }) {
    const [name, setName] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const close = () => { setName(''); setError(''); onClose?.(); };

    const submit = async (e) => {
        e.preventDefault();
        const base = name.trim().replace(/\.sql$/i, '');
        if (!NAME.test(base) || base.startsWith('.')) {
            return setError('Lettres, chiffres, espaces, - _ . uniquement (96 caractères maximum).');
        }
        setBusy(true);
        const message = await onCreate(`${base}.sql`);
        setBusy(false);
        message ? setError(message) : close();
    };

    return (
        <Modal open={open} title={title} onClose={close} width={440}
            footer={<>
                <Button variant="ghost" onClick={close}>Annuler</Button>
                <Button variant="primary" type="submit" form="create-sql-form" disabled={busy || !name.trim()}>{submitLabel}</Button>
            </>}>
            <form id="create-sql-form" onSubmit={submit} noValidate>
                <Field label="Nom du fichier" value={name} onChange={(e) => { setName(e.target.value); setError(''); }}
                    error={error} hint="L’extension .sql est ajoutée automatiquement." placeholder="ex. nettoyage_clients" autoFocus />
            </form>
        </Modal>
    );
}