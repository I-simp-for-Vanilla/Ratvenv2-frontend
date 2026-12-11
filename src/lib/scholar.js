import { isHttpUrl } from './url';

// ← Adapte l'URL de ton endpoint (les paramètres ci-dessous portent les noms de SerpApi)
export const SCHOLAR_ENDPOINT = 'http://127.0.0.1:8000/scholar';
export const PAGE_SIZE = 10;

/** Filtres Google Scholar (noms des paramètres SerpApi). '' = non défini. */
export const DEFAULT_FILTERS = {
    as_ylo: '', as_yhi: '',          // période : année min / max
    scisbd: '',                      // '1' = trier par date
    lr: '',                          // langue : lang_fr, lang_en…
    as_sdt: '',                      // '7' = inclure les brevets
    as_vis: '',                      // '1' = exclure les citations
    as_rr: '',                       // '1' = articles de synthèse uniquement
    as_epq: '', as_oq: '', as_eq: '', as_occt: '', as_sauthors: '', as_publication: '', // recherche avancée
    cites: '', cluster: '',          // venus des liens « Cité par » et « versions »
};
export const BASIC_KEYS = ['as_ylo', 'as_yhi', 'scisbd', 'lr', 'as_sdt', 'as_vis', 'as_rr'];
export const ADVANCED_KEYS = ['as_epq', 'as_oq', 'as_eq', 'as_occt', 'as_sauthors', 'as_publication'];

export const activeFilterCount = (filters, keys = [...BASIC_KEYS, ...ADVANCED_KEYS]) =>
    keys.filter((k) => filters[k] !== '' && filters[k] != null).length;

/** URLSearchParams de la page → { q, filters, start } */
export function readParams(sp) {
    const filters = { ...DEFAULT_FILTERS };
    for (const k of Object.keys(filters)) filters[k] = sp.get(k) ?? '';
    return { q: sp.get('q') ?? '', filters, start: Math.max(0, Number(sp.get('start')) || 0) };
}

/** { q, filters, start } → URLSearchParams (les valeurs vides sont omises) */
export function toSearchParams(q, filters = {}, start = 0) {
    const p = new URLSearchParams();
    if (q?.trim()) p.set('q', q.trim());
    for (const [k, v] of Object.entries(filters)) if (k in DEFAULT_FILTERS && v !== '' && v != null) p.set(k, v);
    if (start > 0) p.set('start', String(start));
    return p;
}

export const resultsPath = (q, filters, start) => `/scholar/results?${toSearchParams(q, filters, start)}`;
export const viewerPath = (url, title) => `/scholar/article?${new URLSearchParams({ url, ...(title ? { title } : {}) })}`;
export const buildApiUrl = (sp) => { const p = new URLSearchParams(sp); p.set('num', String(PAGE_SIZE)); return `${SCHOLAR_ENDPOINT}?${p}`; };
export { isHttpUrl };

/** Tolère plusieurs formes de réponse : tableau direct, organic_results, ou enveloppe { result: … } */
export function extractResults(data) {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    return data.organic_results ?? data.result?.organic_results ?? data.results ?? [];
}
export function extractInfo(data) {
    const info = data?.search_information ?? data?.result?.search_information ?? {};
    return { total: info.total_results, time: info.time_taken_displayed };
}
