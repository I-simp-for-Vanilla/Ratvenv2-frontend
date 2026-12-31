import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import SqlEditorForm from '../components/sql/SqlEditorForm';
import DataTable from '../components/data/DataTable';
import EmptyState from '../components/ui/EmptyState';
import { CONNECTORS } from '../mock';           // remplace par ta vraie liste de connecteurs
import { API } from '../lib/fileTree';
import { sqlApi, sqlUrl } from '../lib/sqlFiles';
import { forgetVisit } from '../lib/lastVisited';

const DEFAULT_SQL = "SELECT *\nFROM clients\nLIMIT 100;";
const baseName = (p) => p.slice(p.lastIndexOf('/') + 1);

export default function SqlPage() {
  const file = useParams()['*'] || null;        // chemin complet, ex. « Rapports/top_clients.sql »
  const [sql, setSql] = useState(DEFAULT_SQL);
  const [saved, setSaved] = useState(DEFAULT_SQL);   // dernier contenu enregistré
  const [loading, setLoading] = useState(!!file);
  const [error, setError] = useState(null);
  const [connectorId, setConnectorId] = useState(CONNECTORS[0]?.id);
  const [results, setResults] = useState(null);
  const [running, setRunning] = useState(false);
  const [tab, setTab] = useState(0);
  const current = useRef({ file, sql, saved });
  current.current = { file, sql, saved };

  // Chargement du fichier à chaque changement de chemin
  useEffect(() => {
    setResults(null);
    setError(null);
    setTab(0);
    if (!file) { setSql(DEFAULT_SQL); setSaved(DEFAULT_SQL); setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    sqlApi.read(file)
      .then((text) => { if (!cancelled) { setSql(text); setSaved(text); } })
      .catch((e) => { if (cancelled) return; setError(e.message); if (e.status === 404) forgetVisit(sqlUrl(file)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [file]);

  const save = async () => {
    const { file: f, sql: text } = current.current;
    if (!f) return;
    try { await sqlApi.save(f, text); setSaved(text); setError(null); }
    catch (e) { setError(e.message); }
  };

  // Ctrl+S enregistre
  useEffect(() => {
    const onKey = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []); // eslint-disable-line

  // Enregistre les modifications en attente quand on change de fichier ou quitte la page
  useEffect(() => () => {
    const { file: f, sql: text, saved: s } = current.current;
    if (f && text !== s) sqlApi.save(f, text).catch(() => {});
  }, [file]);

  // À adapter à ton endpoint d'exécution (celui de routers/sql_exec.py)
  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      await save();
      const t0 = performance.now();
      const res = await fetch(`${API}/sql/execute`, {          // ← ton URL réelle
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ connector_id: connectorId, sql }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).detail || `HTTP ${res.status}`);
      const data = await res.json();                           // attendu : { columns: [...], rows: [...] }
      setResults(data.results);
    } catch (e) {
      setError(e.message);
    } finally {
      setRunning(false);
    }
  };

  if (file && error && loading === false && sql === DEFAULT_SQL && saved === DEFAULT_SQL) {
    return <EmptyState icon="file-earmark-x" title="Fichier introuvable" text={error} />;
  }
  if (loading) return <p className="muted" style={{ padding: 24 }}>Chargement…</p>;

  const dirty = sql !== saved;
  const title = file ? `${baseName(file)}${dirty ? ' •' : ''}` : 'Nouvelle requête';

  const currentTab = results?.[tab];
  return (
      <div className="page-fill">
        <SqlEditorForm title={title} value={sql} onChange={setSql}
          connectors={CONNECTORS} connectorId={connectorId} onConnectorChange={setConnectorId}
          running={running} onSubmit={run} />
  
        <div className="sql-result">
          {error && <EmptyState icon="exclamation-triangle" title="Exécution impossible" text={error.message} />}
          {results?.length > 1 && (
            <div className="segmented" role="tablist" style={{ width: 'fit-content', marginBottom: 12 }}>
              {results.map((r, i) => (
                <button key={i} role="tab" aria-selected={i === tab} onClick={() => setTab(i)}>Requête {i + 1}{r.error ? ' (erreur)' : ''}</button>
              ))}
            </div>
          )}
          {currentTab?.error && <EmptyState icon="exclamation-triangle" title="Erreur SQL" text={currentTab.error} />}
          {currentTab?.columns && (
            <DataTable key={tab} columns={currentTab.columns} rows={currentTab.rows}
              toolbarExtra={<span className="sql-status">{currentTab.truncated && 'Limité à 1000 lignes · '}{currentTab.ms} ms</span>} />
          )}
          {currentTab && !currentTab.columns && !currentTab.error && (
            <EmptyState icon="check-circle" title="Instruction exécutée" text={`${currentTab.rowcount} ligne(s) affectée(s) · ${currentTab.ms} ms`} />
          )}
          {!results && !error && <EmptyState icon="play-circle" title="Aucun résultat" text="Exécutez la requête (Ctrl + Entrée) pour afficher ses résultats ici." />}
        </div>
      </div>
    );
}

// return (
//   <div className="page-fill">
//     <SqlEditorForm title={title} value={sql} onChange={setSql}
//       connectors={CONNECTORS} connectorId={connectorId} onConnectorChange={setConnectorId}
//       running={running} onSubmit={run} />
//     <div className="sql-result">
//       {error ? (
//         <EmptyState icon="exclamation-triangle" title="Erreur" text={error} />
//       ) : result ? (
//         <DataTable columns={result.columns} rows={result.rows}
//           toolbarExtra={<span className="sql-status"><i className="bi bi-check-circle" style={{ color: 'var(--ok)' }} />Exécutée en {result.ms} ms</span>} />
//       ) : (
//         <EmptyState icon="play-circle" title="Aucun résultat" text="Exécutez la requête (Ctrl + Entrée) pour afficher ses résultats ici." />
//       )}
//     </div>
//   </div>
// );