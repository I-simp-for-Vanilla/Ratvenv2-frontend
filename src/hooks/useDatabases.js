import { useEffect } from 'react';
import useFetch from './useFetch';
import { API } from '../lib/fileTree';

const EVENT = 'databases-changed';

/** À appeler après une modification des bases ou des tables : toutes les listes affichées se rechargent. */
export const notifyDatabasesChanged = () => window.dispatchEvent(new Event(EVENT));

/** Liste des bases et de leurs tables, rechargée à chaque notifyDatabasesChanged(). */
export default function useDatabases() {
    const databases = useFetch(`${API}/databases/`);
    const { reload } = databases;
    useEffect(() => {
        window.addEventListener(EVENT, reload);
        return () => window.removeEventListener(EVENT, reload);
    }, [reload]);
    return databases;
}
