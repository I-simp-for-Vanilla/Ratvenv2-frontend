const MIN_W = 80;
const MAX_W = 500;          // plafond par colonne, appliqué au-delà de MAX_FREE_COLS colonnes
const MAX_FREE_COLS = 3;
const CELL_PAD = 27;        // marges et bordure d'une cellule
const HEAD_PAD = 70;        // marges de l'en-tête + icône de tri + bouton de filtre

/** Polices réellement utilisées par la table (voir .dt-table dans data.css). */
export function tableFonts() {
    const { fontSize, fontFamily } = getComputedStyle(document.body);
    const mono = getComputedStyle(document.documentElement).getPropertyValue('--mono').trim() || 'monospace';
    return { size: parseFloat(fontSize), text: `${fontSize} ${fontFamily}`, head: `500 ${fontSize} ${fontFamily}`, num: `${fontSize} ${mono}`, type: `11.5px ${mono}` };
}

/** Largeur de chaque colonne d'après son en-tête et toutes ses valeurs : { [key]: px }. */
export function fitColumns(columns, rows, isNum) {
    const fonts = tableFonts();
    const ctx = document.createElement('canvas').getContext('2d');
    const measure = (font, text) => { ctx.font = font; return ctx.measureText(text).width; };
    const max = columns.length > MAX_FREE_COLS ? MAX_W : Infinity;

    return Object.fromEntries(columns.map((c) => {
        const head = Math.max(measure(fonts.head, c.label ?? ''), measure(fonts.type, c.type ?? '')) + HEAD_PAD;
        let w = Math.max(MIN_W, head);
        ctx.font = isNum(c.type) ? fonts.num : fonts.text;
        for (const r of rows) {
            if (w >= max) break;
            const text = r[c.key] == null ? 'NULL' : String(r[c.key]).replace(/\s+/g, ' ');
            // Texte trop court pour élargir la colonne, même avec des caractères très larges : mesure inutile.
            if (text.length * fonts.size * 1.5 + CELL_PAD <= w) continue;
            w = Math.max(w, ctx.measureText(text).width + CELL_PAD);
        }
        return [c.key, Math.ceil(Math.min(w, max))];
    }));
}
