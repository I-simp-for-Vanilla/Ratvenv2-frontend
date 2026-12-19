import { API } from './fileTree';

// ⚠ À ADAPTER À TON API. Deux appels GET, renvoyant du JSON :
//   schema(db, table) → colonnes   : [{ name|Field, type|Type, nullable|Null, key|Key, default|Default, extra|Extra }]
//                                    (le résultat brut de « DESCRIBE table » convient, éventuellement dans { columns: [...] })
//   rows(db, table, n) → les n premières lignes : { columns: ['id','nom'], rows: [{...}] }, ou [{...}, ...], ou { rows: [[...]] }
export const ENDPOINTS = {
  schema: (db, table) => `${API}/databases/${encodeURIComponent(db)}/tables/${encodeURIComponent(table)}/columns`,
  rows: (db, table, n) => `${API}/databases/${encodeURIComponent(db)}/tables/${encodeURIComponent(table)}/rows?limit=${n}`,
};

const get = async (url) => {
  const res = await fetch(url);
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try { const d = (await res.json()).detail; if (typeof d === 'string') msg = d; } catch {}
    throw new Error(msg);
  }
  return res.json();
};

const yes = (v) => v === true || /^(yes|oui|true|1)$/i.test(String(v ?? ''));
export function normalizeColumns(data) {
  const list = Array.isArray(data) ? data : data?.columns ?? data?.schema ?? [];
  return list.map((c) => Array.isArray(c)
    ? { name: String(c[0]), type: String(c[1] ?? ''), nullable: yes(c[2]), key: String(c[3] ?? ''), default: c[4] ?? null, extra: String(c[5] ?? '') }
    : { name: String(c.name ?? c.Field ?? c.column_name ?? ''), type: String(c.type ?? c.Type ?? c.column_type ?? ''), nullable: yes(c.nullable ?? c.Null ?? c.is_nullable),
        key: String(c.key ?? c.Key ?? c.column_key ?? ''), default: c.default ?? c.Default ?? c.column_default ?? null, extra: String(c.extra ?? c.Extra ?? '') });
}

export function normalizeRows(data, fallbackColumns = []) {
  const rows = Array.isArray(data) ? data : data?.rows ?? data?.data ?? [];
  const columns = data?.columns?.map?.((c) => (typeof c === 'string' ? c : c.name ?? c.key)) ?? (rows[0] && !Array.isArray(rows[0]) ? Object.keys(rows[0]) : fallbackColumns);
  return { columns, rows: rows.map((r) => (Array.isArray(r) ? r : columns.map((c) => r[c]))) };
}

const cache = new Map(); // évite de relancer les requêtes à chaque réaffichage du bloc
const TTL = 20_000;
export function loadTablePreview(db, table, n = 5, { fresh = false } = {}) {
  const key = `${db}.${table}.${n}`;
  const hit = cache.get(key);
  if (hit && !fresh && Date.now() - hit.t < TTL) return hit.promise;
  const promise = Promise.all([get(ENDPOINTS.schema(db, table)), get(ENDPOINTS.rows(db, table, n))]).then(([s, r]) => {
    const columns = normalizeColumns(s);
    const preview = normalizeRows(r, columns.map((c) => c.name));
    return { columns, rowColumns: preview.columns, rows: preview.rows };
  });
  cache.set(key, { t: Date.now(), promise });
  promise.catch(() => cache.delete(key));
  return promise;
}
