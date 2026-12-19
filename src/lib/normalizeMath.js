// Les LLM écrivent leurs formules de plusieurs façons : $x$, $$…$$, \(x\), \[…\].
// On les ramène à $$…$$ (que remark-math sait lire), sans toucher au code ni aux prix (« 5 $ et 6 $ »).
const CODE = /(```[\s\S]*?(?:```|$)|~~~[\s\S]*?(?:~~~|$)|`[^`\n]*`)/g;
// $…$ « à la Pandoc » : pas d'espace après le $ ouvrant ni avant le $ fermant, pas de chiffre après le $ fermant.
const DOLLAR = /(?<![\\$\w])\$(?![\s$])((?:\\.|[^$\\\n])+?)(?<![\s\\])\$(?![\d$\w])/g;
const PROSE = /[A-Za-zÀ-ÿ]{2,}\s+[A-Za-zÀ-ÿ]{2,}/; // « 5 $ de plus et 6 $ » : du texte, pas une formule

export function normalizeMath(src) {
  return src.split(CODE).map((part, i) => (i % 2 ? part : part
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, t) => `\n\n$$\n${t.trim()}\n$$\n\n`)
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, t) => `$$${t.trim()}$$`)
    .replace(DOLLAR, (all, t) => (!t.includes('\\') && PROSE.test(t) ? all : `$$${t}$$`)))).join('');
}
