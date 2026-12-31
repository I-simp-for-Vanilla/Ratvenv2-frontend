import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import SidePanel from './SidePanel';
import IconButton from '../ui/IconButton';
import ConfirmModal from '../ui/ConfirmModal';
import { deleteConversation, renameConversation, useConversations } from '../../lib/conversationStore';
import { forgetVisit } from '../../lib/lastVisited';
import { forgetScroll } from '../../lib/scrollMemory';

const DAY = 86400000;
const GROUPS = ['Aujourd’hui', 'Hier', '7 derniers jours', 'Plus ancien'];
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function groupOf(ts) {
    const today = new Date().setHours(0, 0, 0, 0);
    return ts >= today ? GROUPS[0] : ts >= today - DAY ? GROUPS[1] : ts >= today - 7 * DAY ? GROUPS[2] : GROUPS[3];
}

function Row({ conv, active, onDelete }) {
    const [editing, setEditing] = useState(false);
    const [title, setTitle] = useState(conv.title);
    const save = () => { renameConversation(conv.id, title); setEditing(false); };

    if (editing) {
        return (
            <div className="conv-row editing">
                <input className="input" autoFocus value={title} aria-label="Nom de la conversation" onChange={(e) => setTitle(e.target.value)} onBlur={save}
                    onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') { setTitle(conv.title); setEditing(false); } }} />
            </div>
        );
    }
    return (
        <div className={`tree-row conv-row${active ? ' active' : ''}`}>
            <Link to={`/assistant/${conv.id}`} className="tree-link" style={{ paddingLeft: 10 }} title={conv.title}>
                <i className="bi bi-chat-left-text" aria-hidden="true" /><span className="conv-title">{conv.title}</span>
            </Link>
            <span className="conv-actions">
                <IconButton icon="pencil" label="Renommer" onClick={() => { setTitle(conv.title); setEditing(true); }} />
                <IconButton icon="trash" label="Supprimer" onClick={onDelete} />
            </span>
        </div>
    );
}

export default function ConversationList() {
    const { id } = useParams();
    const navigate = useNavigate();
    const conversations = useConversations();
    const [query, setQuery] = useState('');
    const [toDelete, setToDelete] = useState(null);

    const groups = useMemo(() => {
        const q = norm(query);
        const out = Object.fromEntries(GROUPS.map((g) => [g, []]));
        [...conversations].sort((a, b) => b.updatedAt - a.updatedAt)
            .filter((c) => !q || norm(c.title).includes(q))
            .forEach((c) => out[groupOf(c.updatedAt)].push(c));
        return GROUPS.map((g) => [g, out[g]]).filter(([, list]) => list.length > 0);
    }, [conversations, query]);

    return (
        <SidePanel title="Conversations" actions={<IconButton icon="plus-lg" label="Nouvelle conversation" onClick={() => navigate('/assistant')} />}>
          {conversations.length > 0 && (
              <div className="input-wrap conv-search">
                  <i className="bi bi-search" aria-hidden="true" />
                  <input className="input" type="search" placeholder="Rechercher…" aria-label="Rechercher une conversation" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
          )}
          {conversations.length === 0 && <p className="muted" style={{ padding: 8 }}>Vos conversations apparaîtront ici.</p>}
          {conversations.length > 0 && groups.length === 0 && <p className="muted" style={{ padding: 8 }}>Aucune conversation trouvée.</p>}
          {groups.map(([name, list]) => (
              <div key={name}>
                  <div className="conv-group">{name}</div>
                  {list.map((c) => <Row key={c.id} conv={c} active={c.id === id} onDelete={() => setToDelete(c)} />)}
              </div>
          ))}
          <ConfirmModal open={!!toDelete} title="Supprimer la conversation" confirmLabel="Supprimer"
              text={`« ${toDelete?.title} » sera supprimée définitivement.`} onClose={() => setToDelete(null)}
              onConfirm={() => { deleteConversation(toDelete.id); forgetVisit(`/assistant/${toDelete.id}`); forgetScroll(`/assistant/${toDelete.id}`); if (toDelete.id === id) navigate('/assistant'); setToDelete(null); }} />
        </SidePanel>
    );
}