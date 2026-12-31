import Modal from './Modal';
import Button from './Button';
import Notice from './Notice';

/** `error` : message affiché dans la fenêtre. `busy` : action en cours, boutons désactivés. */
export default function ConfirmModal({ open, title, text, confirmLabel = 'Supprimer', danger = true, error, busy = false, onConfirm, onClose }) {
    return (
        <Modal open={open} title={title} onClose={onClose} width={440}
            footer={<>
                <Button variant="ghost" onClick={onClose} disabled={busy}>Annuler</Button>
                <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} disabled={busy}>{confirmLabel}</Button>
            </>}>
            <p className="muted">{text}</p>
            {error && <Notice icon="exclamation-triangle">{error}</Notice>}
        </Modal>
    );
}
