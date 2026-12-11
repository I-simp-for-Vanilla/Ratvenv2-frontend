import { useNavigate } from 'react-router';
import useFetch from './useFetch';
import { API, notifySqlFilesChanged } from '../lib/sqlFiles';

/** Renvoie createFile(name, content) : crée le fichier, rafraîchit la liste puis l'ouvre.
 *  Retourne un message d'erreur (string) en cas d'échec, sinon undefined. */
export default function useCreateSqlFile() {
    const navigate = useNavigate();
    const { execute } = useFetch(null, { method: 'POST' });

    return async (name, content = '') => {
        const { error } = await execute({ url: `${API}/sql-files`, body: { name, content } });
        if (error) return error.message; // 409 : existe déjà, 422 : nom invalide
        notifySqlFilesChanged();
        navigate(`/sql/${encodeURIComponent(name)}`);
    };
}