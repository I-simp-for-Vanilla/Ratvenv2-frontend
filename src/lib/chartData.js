// Analyse d'un bloc ```chart. Format :
//   type: bar | line | area | pie | donut | scatter | heatmap
//   title: …   x: libellé de l'axe x   y: libellé de l'axe y   series: A, B   unit: €   stacked: oui
//   puis une ligne de données par ligne :  étiquette, valeur[, valeur…]   (séparateur « , » ou « ; » — « ; » permet les décimales à virgule)
export const TYPES = {
  bar: 'bar', barres: 'bar', histogramme: 'bar', line: 'line', courbe: 'line', area: 'area', aire: 'area',
  pie: 'pie', camembert: 'pie', donut: 'donut', anneau: 'donut', scatter: 'scatter', nuage: 'scatter', heatmap: 'heatmap', 'carte de chaleur': 'heatmap',
};
const OPT = /^\s*(type|title|titre|x|y|series|séries|unit|unité|stacked|empilé)\s*:\s*(.*)$/i;
const OPT_ALIAS = { titre: 'title', séries: 'series', unité: 'unit', empilé: 'stacked' };

const splitRow = (line) => {
  const d = line.includes(';') ? ';' : line.includes('\t') ? '\t' : ',';
  return line.split(d).map((c) => c.trim());
};
const toNum = (s) => {
  if (s === '' || s == null) return null;
  const n = Number(String(s).replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
};

export function parseChart(src) {
  const opt = {};
  const rows = [];
  src.split('\n').forEach((raw, i) => {
    if (!raw.trim()) return;
    const m = OPT.exec(raw);
    if (m) { const k = m[1].toLowerCase(); opt[OPT_ALIAS[k] ?? k] = m[2].trim(); }
    else rows.push({ cells: splitRow(raw), line: i + 1 });
  });

  const type = TYPES[(opt.type ?? '').toLowerCase()];
  if (!type) return { error: `Type de graphique inconnu ou absent (« type: ${opt.type ?? ''} »). Types : bar, line, area, pie, donut, scatter, heatmap.` };
  if (!rows.length) return { error: 'Aucune donnée : ajoutez une ligne par valeur, ex. « Janvier, 12 ».' };

  const spec = { type, title: opt.title ?? '', x: opt.x ?? '', y: opt.y ?? '', unit: opt.unit ?? '', stacked: /^(oui|yes|true|1|vrai)$/i.test(opt.stacked ?? '') };
  const num = (cell, r) => { const n = toNum(cell); return Number.isNaN(n) ? { error: `Ligne ${r.line} : « ${cell} » n'est pas un nombre.` } : n; };

  if (type === 'heatmap') {
    if (rows.length < 2) return { error: 'Heatmap : une ligne d\'en-têtes de colonnes, puis une ligne par ligne de la grille.' };
    const cols = rows[0].cells.slice(1);
    if (!cols.length) return { error: 'Heatmap : la première ligne doit lister les colonnes (la première cellule peut rester vide).' };
    spec.cols = cols;
    spec.rows = [];
    for (const r of rows.slice(1)) {
      const values = [];
      for (let c = 0; c < cols.length; c++) { const n = num(r.cells[c + 1], r); if (n?.error) return n; values.push(n); }
      spec.rows.push({ label: r.cells[0], values });
    }
    return { spec };
  }

  if (type === 'scatter') {
    spec.points = [];
    for (const r of rows) {
      const px = num(r.cells[0], r); if (px?.error) return px;
      const py = num(r.cells[1], r); if (py?.error) return py;
      if (px === null || py === null) return { error: `Ligne ${r.line} : nuage de points = « x, y[, étiquette] ».` };
      spec.points.push({ x: px, y: py, label: r.cells[2] ?? '' });
    }
    return { spec };
  }

  const parsed = [];
  for (const r of rows) {
    const values = [];
    for (const c of r.cells.slice(1)) { const n = num(c, r); if (n?.error) return n; values.push(n); }
    if (!values.length) return { error: `Ligne ${r.line} : « ${r.cells[0]} » n'a pas de valeur (format « étiquette, valeur »).` };
    parsed.push({ label: r.cells[0], values });
  }
  if (type === 'pie' || type === 'donut') {
    const slices = parsed.map((r) => ({ label: r.label, value: r.values[0] ?? 0 }));
    const bad = slices.find((s) => s.value < 0);
    if (bad) return { error: `« ${bad.label} » : un camembert n'accepte pas de valeur négative.` };
    if (!slices.some((s) => s.value > 0)) return { error: 'Toutes les valeurs sont nulles : rien à afficher.' };
    spec.slices = slices;
    return { spec };
  }
  const n = Math.max(...parsed.map((r) => r.values.length));
  const names = (opt.series ?? '').split(/[,;]/).map((s) => s.trim()).filter(Boolean);
  spec.series = Array.from({ length: n }, (_, i) => names[i] ?? (n === 1 ? (spec.y || 'Valeur') : `Série ${i + 1}`));
  spec.rows = parsed.map((r) => ({ label: r.label, values: Array.from({ length: n }, (_, i) => r.values[i] ?? null) }));
  return { spec };
}

/** Graduations « rondes » : [min, max, pas]. */
export function niceScale(min, max, count = 5) {
  if (min === max) { max = min + 1; }
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v / step) * step === v ? v : +v.toFixed(10));
  return { min: lo, max: hi, ticks };
}

export const fmt = (n, unit = '') => {
  if (n == null) return '—';
  const a = Math.abs(n);
  const s = a >= 1e9 ? `${+(n / 1e9).toFixed(2)} G` : a >= 1e6 ? `${+(n / 1e6).toFixed(2)} M` : a >= 1e4 ? `${+(n / 1e3).toFixed(1)} k` : `${+n.toFixed(2)}`;
  return `${s.replace('.', ',')}${unit ? ` ${unit}` : ''}`;
};