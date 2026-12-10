import { Link, useParams } from 'react-router';
import SidePanel from './SidePanel';
import IconButton from '../ui/IconButton';
import { useEffect } from 'react';

import useFetch from '../../hooks/useFetch';
import { SQL_FILES } from '../../mock';

export default function SqlFileList({ onCreate }) {
  const { file } = useParams();

  const API = 'http://127.0.0.1:8000';
  const { data, reload } = useFetch(`${API}/sql-files`);
  const { execute: request } = useFetch(null, { method: 'POST' }); // l'URL et la méthode sont passées à l'appel
  const files = data ?? [];

  useEffect(() => {
    window.addEventListener('sql-files-changed', reload);
    return () => window.removeEventListener('sql-files-changed', reload);
  }, [reload]);

  const createFile = async (name) => {            // name se termine par .sql
    const { error } = await request({ url: `${API}/sql-files`, body: { name, content: '' } });
    if (error) return error.message;              // 409 : existe déjà, 422 : nom invalide
    window.dispatchEvent(new Event('sql-files-changed'));
    navigate(`/sql/${encodeURIComponent(name)}`);
  };

  return (
    <SidePanel title="Fichiers SQL" actions={<IconButton icon="file-earmark-plus" label="Nouveau fichier" onClick={onCreate} />}>
      {files.map((f) => (
        <div key={f.name} className={`tree-row${file === f.name ? ' active' : ''}`}>
          <Link to={`/sql/${f.name}`} className="tree-link" style={{ paddingLeft: 10 }}><i className="bi bi-filetype-sql" />{f.name}</Link>
        </div>
      ))}
    </SidePanel>
  );
}
