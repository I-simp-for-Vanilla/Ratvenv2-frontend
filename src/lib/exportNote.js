import { API } from './fileTree';
import { noteToLatex } from './latexExport';
import { loadTablePreview } from './tablePreview';

export const fileBase = (name) => (name ?? 'note').replace(/^.*\//, '').replace(/\.md$/i, '').replace(/[^\p{L}\p{N} _-]+/gu, '_').trim() || 'note';

/** Source LaTeX d'une note. Les blocs « schéma de table » interrogent l'API. */
export const buildTex = (markdown, { title, author = '' } = {}) =>
  noteToLatex(markdown, { title, author, lang: 'french', resolveTable: (db, table, n) => loadTablePreview(db, table, n) });

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Ouvre une fenêtre vide tout de suite (dans le clic), pour que le navigateur n'y voie pas une fenêtre surgissante bloquée. */
export const openBlankTab = () => { const target = `overleaf-${Date.now()}`; return { target, win: window.open('', target) }; };

/** Envoie le LaTeX à Overleaf, qui crée un projet à partir de ce texte (https://www.overleaf.com/devs, « Open in Overleaf »). */
export function postToOverleaf(tex, name, target) {
  const form = Object.assign(document.createElement('form'), { method: 'POST', action: 'https://www.overleaf.com/docs', target, hidden: true });
  Object.entries({ snip: tex, snip_name: `${name}.tex`, engine: 'pdflatex' }).forEach(([k, v]) => {
    form.appendChild(Object.assign(document.createElement('input'), { type: 'hidden', name: k, value: v }));
  });
  document.body.appendChild(form);
  form.submit();
  form.remove();
}

/** Fait compiler le LaTeX par le backend (pdflatex) et renvoie le PDF. */
export async function compilePdf(tex, name) {
  const res = await fetch(`${API}/export/pdf`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tex, name }) });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try { const d = (await res.json()).detail; if (typeof d === 'string') detail = d; } catch {}
    throw Object.assign(new Error(detail), { status: res.status });
  }
  return res.blob();
}
