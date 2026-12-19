import { createContext, useContext } from 'react';

/** Ce que les blocs spéciaux (table des matières, citations) ont besoin de savoir du document entier. */
export const DocContext = createContext(null);
export const useDoc = () => useContext(DocContext) ?? { headings: [], refs: [] };

export const slug = (s) => `nt-${s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'section'}`;
export const plainInline = (s) => s
  .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/:[a-z-]+\[([^\]]*)\]/gi, '$1')
  .replace(/[*_`~]+/g, '').replace(/\s+#+\s*$/, '').trim();

const FENCE = /^\s{0,3}(`{3,}|~{3,})\s*([\w-]*)/;

/** Parcourt les lignes d'un document en signalant le langage du bloc de code qui les contient (null hors code). */
function* lines(text) {
  let fence = null;
  for (const line of text.split('\n')) {
    const m = FENCE.exec(line);
    if (fence) {
      if (m && m[1][0] === fence.mark[0] && m[1].length >= fence.mark.length && line.trim() === m[1]) fence = null;
      else yield { line, lang: fence.lang };
    } else if (m) fence = { mark: m[1], lang: m[2].toLowerCase() };
    else yield { line, lang: null };
  }
}

export function extractHeadings(text) {
  const out = [];
  for (const { line, lang } of lines(text)) {
    if (lang !== null) continue;
    const m = /^(#{1,4})\s+(.+?)\s*$/.exec(line);
    if (m) { const t = plainInline(m[2]); if (t) out.push({ level: m[1].length, text: t, id: slug(t) }); }
  }
  return out;
}

const ENTRY_KEY = /^\[([\w:.-]+)\]\s*(.*)$/;
export function parseBiblio(src) {
  return src.split('\n').map((l) => l.trim()).filter(Boolean).map((raw) => {
    const m = ENTRY_KEY.exec(raw);
    return { key: m?.[1] ?? null, text: m ? m[2] : raw, raw };
  });
}

/** Toutes les références des blocs ```biblio du document, dans l'ordre (numérotation globale). */
export function extractRefs(text) {
  const out = [];
  let buf = null;
  for (const { line, lang } of lines(text)) {
    if (lang === 'biblio' || lang === 'bibliographie') (buf ??= []).push(line);
    else if (buf) { out.push(...parseBiblio(buf.join('\n'))); buf = null; }
  }
  if (buf) out.push(...parseBiblio(buf.join('\n')));
  return out.map((r, i) => ({ ...r, n: i + 1 }));
}

export const analyseDoc = (text) => ({ headings: extractHeadings(text), refs: extractRefs(text) });

export function scrollToId(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
