import { useCallback, useEffect, useState } from 'react';
import { Link, useInRouterContext } from 'react-router';
import { loadTablePreview } from '../../../lib/tablePreview';

const KEYS = { PRI: ['Clé primaire', 'key-fill'], UNI: ['Unique', 'gem'], MUL: ['Index', 'diagram-2'] };
const Cell = ({ v }) => (v === null || v === undefined ? <em className="ts-null">NULL</em> : <>{typeof v === 'object' ? JSON.stringify(v) : String(v)}</>);

/** ::table-schema{db="ecole" table="eleves"} — schéma de la table et ses premières lignes (rows="5" par défaut, 20 maximum). */
export default function TableSchema({ db, table, limit }) {
  const n = Math.min(20, Math.max(1, Number.parseInt(limit, 10) || 5));
  const [state, setState] = useState({ status: 'loading' });
  const inRouter = useInRouterContext();

  const load = useCallback((fresh = false) => {
    if (!db || !table) return () => {};
    let cancelled = false;
    setState({ status: 'loading' });
    loadTablePreview(db, table, n, { fresh })
      .then((data) => !cancelled && setState({ status: 'ok', data }))
      .catch((e) => !cancelled && setState({ status: 'error', message: e.message }));
    return () => { cancelled = true; };
  }, [db, table, n]);
  useEffect(() => load(), [load]);

  if (!db || !table) {
    return <div className="blk-card blk-error" role="alert"><i className="bi bi-exclamation-triangle" aria-hidden="true" /><span><strong>Schéma de table.</strong> Indiquez la base et la table : <code>::table-schema{'{'}db="base" table="table"{'}'}</code></span></div>;
  }
  const href = `/data/${encodeURIComponent(db)}/${encodeURIComponent(table)}`;
  const { data } = state;

  return (
    <section className="blk-card ts" aria-label={`Schéma de ${db}.${table}`}>
      <header className="ts-head">
        <i className="bi bi-table" aria-hidden="true" />
        <span className="ts-name"><span className="ts-db">{db}</span>.{table}</span>
        {data && <span className="ts-badge">{data.columns.length} colonne{data.columns.length > 1 ? 's' : ''}</span>}
        <span className="grow" />
        <button type="button" className="ts-btn" onClick={() => load(true)} aria-label="Actualiser" title="Actualiser"><i className="bi bi-arrow-clockwise" aria-hidden="true" /></button>
        {inRouter ? <Link to={href} className="ts-btn" title="Ouvrir la table"><i className="bi bi-box-arrow-up-right" aria-hidden="true" /></Link> : <a href={href} className="ts-btn" title="Ouvrir la table"><i className="bi bi-box-arrow-up-right" aria-hidden="true" /></a>}
      </header>

      {state.status === 'loading' && <div className="ts-body" aria-busy="true"><div className="sk" style={{ height: 14, width: '60%', margin: '8px 0' }} /><div className="sk" style={{ height: 14, width: '85%', margin: '8px 0' }} /><div className="sk" style={{ height: 14, width: '40%', margin: '8px 0' }} /></div>}
      {state.status === 'error' && (
        <p className="ts-body ts-err" role="alert"><i className="bi bi-exclamation-triangle" aria-hidden="true" /> Impossible de charger la table : {state.message}</p>
      )}
      {state.status === 'ok' && (
        <div className="ts-body">
          <h4 className="ts-h">Schéma</h4>
          <div className="md-table"><table>
            <thead><tr><th>Colonne</th><th>Type</th><th>Null</th><th>Clé</th><th>Défaut</th><th>Extra</th></tr></thead>
            <tbody>
              {data.columns.map((c) => (
                <tr key={c.name}>
                  <td><code className="md-inline">{c.name}</code></td><td className="ts-type">{c.type}</td><td>{c.nullable ? 'oui' : 'non'}</td>
                  <td>{KEYS[c.key] ? <span className={`ts-key ts-${c.key}`} title={KEYS[c.key][0]}><i className={`bi bi-${KEYS[c.key][1]}`} aria-hidden="true" />{c.key}</span> : ''}</td>
                  <td>{c.default === null ? <em className="ts-null">NULL</em> : String(c.default)}</td><td>{c.extra}</td>
                </tr>
              ))}
            </tbody>
          </table></div>

          <h4 className="ts-h">Aperçu · {data.rows.length === 0 ? 'aucune ligne' : `${data.rows.length} première${data.rows.length > 1 ? 's' : ''} ligne${data.rows.length > 1 ? 's' : ''}`}</h4>
          {data.rows.length > 0 && (
            <div className="md-table"><table>
              <thead><tr>{data.rowColumns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
              <tbody>{data.rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}><Cell v={v} /></td>)}</tr>)}</tbody>
            </table></div>
          )}
        </div>
      )}
    </section>
  );
}
