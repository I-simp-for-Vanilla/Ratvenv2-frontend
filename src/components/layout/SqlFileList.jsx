import FileTree from '../files/FileTree';
import { useFileTreeActions } from '../../hooks/useFileTreeActions';
import { sqlApi, useSqlFiles } from '../../lib/sqlFiles';

/** Seconde sidebar de la section Fichiers SQL : dossiers et fichiers .sql. */
export default function SqlFileList() {
  const { entries, error } = useSqlFiles();
  const actions = useFileTreeActions(sqlApi, '/sql');
  return (
    <FileTree title="Fichiers SQL" entries={entries} error={error} ext=".sql" hideExt={false} fileLabel="fichier SQL" fileIcon="filetype-sql" storageKey="ratven-sql-open" {...actions} />
  );
}
