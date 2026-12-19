import { createFilesApi, enc, useFileList } from './fileTree';

export const sqlApi = createFilesApi('/sql-files');
export const sqlUrl = (path) => `/sql/${enc(path)}`;
export const useSqlFiles = () => useFileList(sqlApi);
