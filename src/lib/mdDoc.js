// Un document markdown = une suite de blocs séparés par des lignes vides (hors blocs de code).
// Chaque bloc garde le séparateur d'origine (gap) : joinBlocks(parseBlocks(t)) === t, sans aucune modification du fichier.
let seq = 0;
export const bid = () => `b${++seq}`;
const FENCE = /^\s{0,3}(`{3,}|~{3,})/;

export function parseBlocks(text) {
  const lines = text.split('\n');
  const starts = [];
  let off = 0;
  for (const l of lines) { starts.push(off); off += l.length + 1; }

  const chunks = [];
  let cur = null;
  let fence = null;
  lines.forEach((line, i) => {
    const m = FENCE.exec(line);
    if (fence) { // dans un bloc de code : les lignes vides ne séparent rien
      cur.end = starts[i] + line.length;
      if (m && m[1][0] === fence[0] && m[1].length >= fence.length && line.trim() === m[1]) fence = null;
      return;
    }
    if (line.trim() === '') { if (cur) { chunks.push(cur); cur = null; } return; }
    if (!cur) cur = { start: starts[i], end: 0 };
    cur.end = starts[i] + line.length;
    if (m) fence = m[1];
  });
  if (cur) chunks.push(cur);

  if (!chunks.length) return [{ id: bid(), text: '', gap: text }];
  return chunks.map((c, k) => ({
    id: bid(),
    text: text.slice(k === 0 ? 0 : c.start, c.end),
    gap: text.slice(c.end, k < chunks.length - 1 ? chunks[k + 1].start : undefined),
  }));
}

/** Le dernier bloc vide (sans séparateur) est invisible dans le fichier : c'est la ligne où l'on peut toujours écrire. */
export function joinBlocks(blocks) {
  const last = blocks.length - 1;
  const eff = last > 0 && blocks[last].text === '' && blocks[last].gap === '' ? blocks.slice(0, last) : blocks;
  return eff.map((b, i) => b.text + (i < eff.length - 1 ? b.gap || '\n\n' : b.gap)).join('');
}

export const withTrailing = (blocks) => (blocks.at(-1)?.text.trim() === '' ? blocks : [...blocks, { id: bid(), text: '', gap: '' }]);
