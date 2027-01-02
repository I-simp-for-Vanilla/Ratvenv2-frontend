// Découpage d'un code Python pour la coloration syntaxique. tokenizePython(src) renvoie [[classe | null, texte], …], dont la concaténation redonne src.
const words = (s) => new Set(s.split(' '));
const KEYWORDS = words('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield');
const BUILTINS = words('abs aiter all anext any ascii bin bool breakpoint bytearray bytes callable chr classmethod compile complex delattr dict dir divmod enumerate eval exec filter float format frozenset getattr globals hasattr hash help hex id input int isinstance issubclass iter len list locals map max memoryview min next object oct open ord pow print property range repr reversed round set setattr slice sorted staticmethod str sum super tuple type vars zip self cls');
const EXCEPTION = /^(?:[A-Z]\w*(?:Error|Exception|Warning)|Exception|StopIteration|StopAsyncIteration|KeyboardInterrupt|SystemExit|GeneratorExit)$/;
const SOFT = /^(?:match|case)[ \t]+[^\n=].*:[ \t]*(?:#.*)?$|^case[ \t(["'].*:|^type[ \t]+[\p{L}_][^\n]*=/u; // mots-clés seulement en tête d'instruction

// 1 commentaire · 2 chaîne (une chaîne non fermée s'arrête en fin de ligne, ou en fin de bloc si triple) · 3 décorateur · 4 nombre · 5 nom
const TOKEN = new RegExp([
  '(#[^\\n]*)',
  '((?:[rR][bBfFtT]?|[bBfFtT][rR]?|[uU])?(?:"""(?:\\\\[\\s\\S]|[^\\\\])*?(?:"""|$)|\'\'\'(?:\\\\[\\s\\S]|[^\\\\])*?(?:\'\'\'|$)|"(?:\\\\[\\s\\S]|[^"\\\\\\n])*"?|\'(?:\\\\[\\s\\S]|[^\'\\\\\\n])*\'?))',
  '(@[\\p{L}_][\\p{L}\\p{N}_.]*)',
  '(0[xX][\\da-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\\d[\\d_]*(?:\\.[\\d_]*)?|\\.\\d[\\d_]*)(?:[eE][+-]?\\d[\\d_]*)?[jJ]?)',
  '([\\p{L}_][\\p{L}\\p{N}_]*)',
].join('|'), 'gu');

export function tokenizePython(src) {
  const out = [];
  let last = 0;
  let prev = ''; // nom précédent, pour reconnaître « def nom » et « class Nom »
  for (const m of src.matchAll(TOKEN)) {
    const [text, com, str, deco, num] = m;
    const lineStart = src.lastIndexOf('\n', m.index - 1) + 1;
    const first = m.index === 0 || !src.slice(lineStart, m.index).trim();
    let cls = null;
    if (com) cls = 'com';
    else if (str) cls = 'str';
    else if (deco) cls = first ? 'fn' : null; // sinon : produit matriciel « a @b »
    else if (num) cls = 'num';
    else if (src[m.index - 1] === '.') cls = null; // attribut : « obj.list » n'est pas la fonction native
    else if (KEYWORDS.has(text)) cls = 'kw';
    else if (prev === 'def' || prev === 'class') cls = 'fn';
    else if (first && SOFT.test(src.slice(m.index).split('\n', 1)[0])) cls = 'kw';
    else if (BUILTINS.has(text) || EXCEPTION.test(text)) cls = 'bi';
    prev = text;
    if (!cls) continue;
    if (m.index > last) out.push([null, src.slice(last, m.index)]);
    out.push([cls, text]);
    last = m.index + text.length;
  }
  if (last < src.length) out.push([null, src.slice(last)]);
  return out;
}
