export const API = 'http://127.0.0.1:8000';
export const SQL_FILES_CHANGED = 'sql-files-changed';

// Prévient la liste de fichiers qu'elle doit se recharger
export const notifySqlFilesChanged = () => window.dispatchEvent(new Event(SQL_FILES_CHANGED));