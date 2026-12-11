import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import SidePanel from './SidePanel';
import IconButton from '../ui/IconButton';
import Button from '../ui/Button';
import CreateSqlFileModal from '../sql/CreateSqlFileModal';
import useFetch from '../../hooks/useFetch';
import useCreateSqlFile from '../../hooks/useCreateSqlFile';
import { API, SQL_FILES_CHANGED } from '../../lib/sqlFiles';

export default function SqlFileList() {
    const { file } = useParams();
    const [creating, setCreating] = useState(false);
    const { data, loading, error, reload } = useFetch(`${API}/sql-files`);
    const createFile = useCreateSqlFile();
    const files = data ?? [];

    // Rechargement quand un fichier est créé, renommé ou supprimé ailleurs dans l'application
    useEffect(() => {
        window.addEventListener(SQL_FILES_CHANGED, reload);
        return () => window.removeEventListener(SQL_FILES_CHANGED, reload);
    }, [reload]);

    return (
        <SidePanel title="Fichiers SQL" actions={<IconButton icon="file-earmark-plus" label="Nouveau fichier" onClick={() => setCreating(true)} />}>
            {loading && !data && <p className="muted" style={{ padding: 8 }}>Chargement…</p>}
            {error && <p style={{ padding: 8, color: 'var(--danger)' }}>Impossible de charger les fichiers ({error.message}).</p>}
            {data && files.length === 0 && (
                <div style={{ padding: 8, display: 'grid', gap: 10 }}>
                    <p className="muted">Aucun fichier pour le moment.</p>
                    <Button icon="plus-lg" onClick={() => setCreating(true)}>Créer un fichier</Button>
                </div>
            )}
            {files.map((f) => (
                <div key={f.name} className={`tree-row${file === f.name ? ' active' : ''}`}>
                    <Link to={`/sql/${encodeURIComponent(f.name)}`} className="tree-link" style={{ paddingLeft: 10 }}>
                        <i className="bi bi-filetype-sql" />{f.name}
                    </Link>
                </div>
            ))}
            <CreateSqlFileModal open={creating} onClose={() => setCreating(false)} onCreate={(name) => createFile(name)} />
        </SidePanel>
    );
}
