// Conversion d'une note (markdown + balises Ratven) en document LaTeX complet, compilable avec pdfLaTeX (compilateur par défaut d'Overleaf).
//   const { tex, warnings } = await noteToLatex(markdown, { title, author, lang, resolveTable })
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkDirective from 'remark-directive';
import { extractRefs } from './noteDoc';
import { parseChart } from './chartData';

// ---------- caractères ----------
const SPECIAL = { '\\': '\\textbackslash{}', '{': '\\{', '}': '\\}', $: '\\$', '&': '\\&', '#': '\\#', '^': '\\textasciicircum{}', _: '\\_', '~': '\\textasciitilde{}', '%': '\\%', '"': '\\textquotedbl{}' };
const UNICODE = {
  '→': '$\\rightarrow$', '←': '$\\leftarrow$', '↔': '$\\leftrightarrow$', '⇒': '$\\Rightarrow$', '⇐': '$\\Leftarrow$', '⇔': '$\\Leftrightarrow$', '↑': '$\\uparrow$', '↓': '$\\downarrow$',
  '≤': '$\\leq$', '≥': '$\\geq$', '≠': '$\\neq$', '≈': '$\\approx$', '−': '$-$', '∞': '$\\infty$', '∑': '$\\sum$', '√': '$\\surd$', '∈': '$\\in$',
  '✓': '$\\checkmark$', '✔': '$\\checkmark$', '✗': '$\\times$', '✘': '$\\times$', '★': '$\\star$', '≡': '$\\equiv$', '∅': '$\\emptyset$', 'α': '$\\alpha$', 'β': '$\\beta$', 'π': '$\\pi$', 'σ': '$\\sigma$',
  '\u00a0': '~', '\u202f': '\\,', '\u2009': '\\,', '\t': ' ',
};
const SILENT = /[\u200b-\u200f\u2060\ufe00-\ufe0f\u00ad\ud800-\udfff]/; // invisibles et emoji (moitiés de paires de substitution)
const KEEP = (c) => c <= 0x17f || (c >= 0x2010 && c <= 0x2027) || c === 0x2030 || c === 0x20ac;

function makeEscaper(warnings) {
  const dropped = new Set();
  const esc = (s) => {
    let out = '';
    for (const ch of s) {
      if (SPECIAL[ch]) out += SPECIAL[ch];
      else if (UNICODE[ch]) out += UNICODE[ch];
      else if (SILENT.test(ch) || ch.codePointAt(0) > 0xffff) { if (ch.codePointAt(0) > 0xffff) dropped.add(ch); }
      else if (ch === '\n' || ch === '\r') out += ' ';
      else if (ch < ' ') continue;
      else if (KEEP(ch.codePointAt(0))) out += ch;
      else { dropped.add(ch); }
    }
    return out;
  };
  const report = () => { if (dropped.size) warnings.push(`${dropped.size} caractère${dropped.size > 1 ? 's' : ''} non pris en charge par pdfLaTeX retiré${dropped.size > 1 ? 's' : ''} : ${[...dropped].slice(0, 12).join(' ')}`); };
  return { esc, report };
}

const CODE_OK = /^[\x20-\x7eàâäéèêëîïôöùûüçœæÀÉÈÊÇ°«»’€–—…×µ\t\r\n]*$/;
const escUrl = (u) => u.replace(/[%#\\{}]/g, (c) => `\\${c}`);
const safeUrl = (u) => /^(https?:|mailto:)/i.test(u ?? '');
const URL_RE = /(https?:\/\/[^\s<>)]+[^\s<>).,;])/g;

const COLORS = { gray: '9CA3AF', red: 'DC2626', orange: 'EA580C', yellow: 'CA8A04', green: '059669', blue: '2563EB', purple: '7C3AED', pink: 'DB2777' };
const SERIES = ['257DE0', 'F47230', '00B894', 'F2A600', 'EE7FAC', '008A17', '6A4CE2', 'EC4647'];
const ALERT = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*\n?/i;
const ALERT_KIND = { NOTE: ['calloutBlue', 'Note'], TIP: ['calloutGreen', 'Astuce'], IMPORTANT: ['calloutPurple', 'Important'], WARNING: ['calloutAmber', 'Attention'], CAUTION: ['calloutRed', 'Danger'] };
const LST = { sql: 'SQL', mysql: 'SQL', python: 'Python', py: 'Python', java: 'Java', bash: 'bash', sh: 'bash', shell: 'bash', html: 'HTML', xml: 'XML', c: 'C', cpp: 'C++', tex: 'TeX', latex: 'TeX' };

const LITERATE = '{à}{{\\`a}}1 {â}{{\\^a}}1 {ä}{{\\"a}}1 {é}{{\\\'e}}1 {è}{{\\`e}}1 {ê}{{\\^e}}1 {ë}{{\\"e}}1 {î}{{\\^i}}1 {ï}{{\\"i}}1 {ô}{{\\^o}}1 {ö}{{\\"o}}1 {ù}{{\\`u}}1 {û}{{\\^u}}1 {ü}{{\\"u}}1 {ç}{{\\c c}}1 {œ}{{\\oe}}1 {æ}{{\\ae}}1 {À}{{\\`A}}1 {É}{{\\\'E}}1 {È}{{\\`E}}1 {Ê}{{\\^E}}1 {Ç}{{\\c C}}1 {°}{{\\textdegree}}1 {«}{{\\guillemotleft}}1 {»}{{\\guillemotright}}1 {’}{{\'}}1 {€}{{\\texteuro}}1 {–}{{--}}1 {—}{{---}}1 {…}{{\\ldots}}1 {×}{{\\texttimes}}1 {µ}{{\\textmu}}1';

function preamble({ lang, title, author, hasToc }) {
  return `% Document généré par Ratven — à compiler avec pdfLaTeX (compilateur par défaut d'Overleaf).
\\documentclass[11pt,a4paper]{article}
\\usepackage[utf8]{inputenc}
\\usepackage[T1]{fontenc}
\\usepackage{lmodern}
\\usepackage[${lang}]{babel}
\\usepackage[margin=2.5cm]{geometry}
\\usepackage{amsmath,amssymb}
\\usepackage[table]{xcolor}
\\usepackage{booktabs,array,tabularx,float,enumitem}
\\usepackage{listings}
\\usepackage[most]{tcolorbox}
\\usepackage{pgfplots}
\\usepackage{pgf-pie}
\\pgfplotsset{compat=1.16}
\\usetikzlibrary{babel}
\\usepackage[hidelinks]{hyperref}
\\IfFileExists{ulem.sty}{\\usepackage[normalem]{ulem}}{}
\\providecommand{\\sout}[1]{#1}
\\emergencystretch=3em
\\setlength{\\parindent}{0pt}
\\setlength{\\parskip}{0.6em}
\\setlist{itemsep=0.2em, parsep=0pt, topsep=0.3em}

${Object.entries(COLORS).map(([k, v]) => `\\definecolor{c-${k}}{HTML}{${v}}`).join('\n')}
${SERIES.map((v, i) => `\\definecolor{sc${i + 1}}{HTML}{${v}}`).join('\n')}
\\definecolor{hlyellow}{HTML}{FEF08A}
\\definecolor{calloutBlue}{HTML}{2563EB}\\definecolor{calloutGreen}{HTML}{059669}\\definecolor{calloutPurple}{HTML}{7C3AED}
\\definecolor{calloutAmber}{HTML}{D97706}\\definecolor{calloutRed}{HTML}{DC2626}

\\newtcolorbox{callout}[2]{breakable, colback=#1!6, colframe=#1!70!black, boxrule=0.4pt, arc=2pt, title={#2}, fonttitle=\\bfseries\\small, coltitle=black, colbacktitle=#1!18, top=2pt, bottom=2pt}
\\lstset{basicstyle=\\ttfamily\\small, breaklines=true, columns=fullflexible, keepspaces=true, frame=single, rulecolor=\\color{black!25}, backgroundcolor=\\color{black!3}, keywordstyle=\\color{c-purple}\\bfseries, commentstyle=\\color{black!55}\\itshape, stringstyle=\\color{c-green}, showstringspaces=false, upquote=true, xleftmargin=0.5em, xrightmargin=0.5em,
  literate=${LITERATE}}
\\title{${title}}
\\author{${author}}
\\date{\\today}

\\begin{document}
${title ? '\\maketitle' : ''}
`;
}

// ---------- conversion ----------
const parser = unified().use(remarkParse).use(remarkGfm).use(remarkDirective);

export async function noteToLatex(markdown, { title = '', author = '', lang = 'french', resolveTable } = {}) {
  const warnings = [];
  const { esc, report } = makeEscaper(warnings);
  const tree = parser.parse(markdown);
  const refs = extractRefs(markdown);
  const keyOf = (r) => r.key ?? `ref${r.n}`;
  const known = new Set(refs.map((r) => r.key).filter(Boolean));
  let biblioDone = false;
  let docTitle = title;

  const raw = (n) => markdown.slice(n.position?.start?.offset ?? 0, n.position?.end?.offset ?? 0);
  const toText = (n) => (n.type === 'text' || n.type === 'inlineCode' ? n.value : (n.children ?? []).map(toText).join(''));

  // Le premier « # Titre » devient le titre du document, sans être répété comme section
  const first = tree.children.find((c) => c.type !== 'html');
  if (first?.type === 'heading' && first.depth === 1) { if (!docTitle) docTitle = toText(first); first.__title = true; }

  // Niveaux de titres : le plus haut niveau utilisé (hors titre du document) devient \section
  let minDepth = 4;
  const scan = (n) => { if (n.type === 'heading' && !n.__title) minDepth = Math.min(minDepth, n.depth); n.children?.forEach(scan); };
  scan(tree);
  const levelOf = (d) => Math.min(4, Math.max(1, d - minDepth + 1));

  // Données des blocs ::table-schema, chargées en parallèle avant la conversion
  const pending = [];
  const visit = (n) => {
    if (n.type === 'leafDirective' && n.name === 'table-schema' && n.attributes?.db && n.attributes?.table) {
      const rows = Math.min(20, Math.max(1, Number.parseInt(n.attributes.rows, 10) || 5));
      pending.push((resolveTable ? resolveTable(n.attributes.db, n.attributes.table, rows) : Promise.reject(new Error('indisponible hors de l\'application')))
        .then((d) => { n.__data = d; }).catch((e) => { n.__error = e.message; }));
    }
    n.children?.forEach(visit);
  };
  visit(tree);
  await Promise.all(pending);

  // ----- en ligne -----
  const inl = (nodes) => nodes.map(inline).join('');
  function inline(n) {
    switch (n.type) {
      case 'text': return esc(n.value);
      case 'emphasis': return `\\emph{${inl(n.children)}}`;
      case 'strong': return `\\textbf{${inl(n.children)}}`;
      case 'delete': return `\\sout{${inl(n.children)}}`;
      case 'inlineCode': return `\\texttt{${esc(n.value)}}`;
      case 'break': return '\\\\ ';
      case 'link': return safeUrl(n.url) ? `\\href{${escUrl(n.url)}}{${inl(n.children)}}` : inl(n.children);
      case 'image': warnings.push('Les images ne sont pas incluses (remplacées par un lien).'); return safeUrl(n.url) ? `\\href{${escUrl(n.url)}}{[Image : ${esc(n.alt || n.url)}]}` : '';
      case 'textDirective': {
        if (COLORS[n.name]) return `\\textcolor{c-${n.name}}{${inl(n.children)}}`;
        if (n.name === 'mark') return `\\colorbox{hlyellow}{${inl(n.children)}}`;
        if (n.name === 'math') return `$${raw(n).replace(/^:math\[([\s\S]*)\]$/, '$1').replace(/\n+/g, ' ')}$`;
        if (n.name === 'cite') { const k = toText(n).trim(); if (known.has(k)) return `\\cite{${k}}`; warnings.push(`Citation sans référence : ${k}`); return '[?]'; }
        return esc(`:${n.name}`);
      }
      case 'html': case 'footnoteReference': return '';
      default: return n.children ? inl(n.children) : esc(n.value ?? '');
    }
  }

  // ----- blocs -----
  const blocks = (nodes, sep = '\n\n') => nodes.map(block).filter((s) => s !== '').join(sep);

  function block(n) {
    switch (n.type) {
      case 'heading': {
        if (n.__title) return '';
        const cmd = ['section', 'subsection', 'subsubsection', 'paragraph'][levelOf(n.depth) - 1];
        return `\\${cmd}{${inl(n.children)}}${cmd === 'paragraph' ? '\\mbox{}\\\\' : ''}`;
      }
      case 'paragraph': return inl(n.children);
      case 'blockquote': return quote(n);
      case 'list': return list(n);
      case 'code': return code(n);
      case 'table': return table(n);
      case 'thematicBreak': return '\\par\\noindent\\rule{\\linewidth}{0.4pt}\\par';
      case 'leafDirective': return directive(n);
      case 'html': case 'definition': case 'footnoteDefinition': return '';
      default: return n.children ? inl(n.children) : '';
    }
  }

  function quote(n) {
    const p = n.children[0];
    const t = p?.type === 'paragraph' ? p.children?.[0] : null;
    const m = t?.type === 'text' ? ALERT.exec(t.value) : null;
    if (m) {
      const [color, label] = ALERT_KIND[m[1].toUpperCase()];
      t.value = t.value.slice(m[0].length);
      const kids = n.children.filter((c) => !(c === p && p.children.every((x) => x.type === 'text' && !x.value.trim())));
      return `\\begin{callout}{${color}}{${label}}\n${blocks(kids)}\n\\end{callout}`;
    }
    return `\\begin{quote}\n${blocks(n.children)}\n\\end{quote}`;
  }

  function list(n) {
    const env = n.ordered ? 'enumerate' : 'itemize';
    const start = n.ordered && n.start != null && n.start !== 1 ? `[start=${n.start}]` : '';
    const items = n.children.map((li) => {
      const mark = li.checked === true ? '[$\\boxtimes$]' : li.checked === false ? '[$\\square$]' : '';
      return `\\item${mark} ${blocks(li.children, '\n')}`;
    });
    return `\\begin{${env}}${start}\n${items.join('\n')}\n\\end{${env}}`;
  }

  function code(n) {
    const lang = (n.lang ?? '').toLowerCase();
    if (lang === 'chart') return chart(n.value);
    if (lang === 'biblio' || lang === 'bibliographie') return biblio();
    if (lang === 'latex' || lang === 'math' || lang === 'tex') return display(n.value);
    let body = n.value;
    if (!CODE_OK.test(body)) {
      const bad = [...new Set([...body].filter((c) => !CODE_OK.test(c)))];
      bad.forEach((c) => { body = body.split(c).join('?'); });
      warnings.push(`Bloc de code : ${bad.length} caractère${bad.length > 1 ? 's' : ''} non pris en charge remplacé${bad.length > 1 ? 's' : ''} par « ? » (${bad.slice(0, 8).join(' ')})`);
    }
    body = body.replace(/\\end\{lstlisting\}/g, '\\end {lstlisting}');
    return `\\begin{lstlisting}${LST[lang] ? `[language=${LST[lang]}]` : ''}\n${body}\n\\end{lstlisting}`;
  }

  function display(src) {
    const body = src.split('\n').filter((l) => l.trim()).join('\n');
    if (!body) return '';
    if (/\\begin\{(align|gather|multline|equation|eqnarray|flalign)/.test(body)) return body; // environnements déjà en mode display
    return /\\\\/.test(body) && !/\\begin\{/.test(body) ? `\\[\n\\begin{gathered}\n${body}\n\\end{gathered}\n\\]` : `\\[\n${body}\n\\]`;
  }

  const ALIGN = { left: '\\raggedright\\arraybackslash', center: '\\centering\\arraybackslash', right: '\\raggedleft\\arraybackslash' };
  function table(n) {
    const cols = Math.max(...n.children.map((r) => r.children.length));
    const spec = Array.from({ length: cols }, (_, i) => `>{${ALIGN[n.align?.[i]] ?? ALIGN.left}}X`).join('');
    const rows = n.children.map((r, i) => {
      const cells = r.children.map((c) => (i === 0 ? `\\textbf{${inl(c.children)}}` : inl(c.children)));
      while (cells.length < cols) cells.push('');
      return `${cells.join(' & ')} \\\\${i === 0 ? '\n\\midrule' : ''}`;
    });
    return `\\begin{center}\n\\renewcommand{\\arraystretch}{1.2}\\small\n\\begin{tabularx}{\\linewidth}{${spec}}\n\\toprule\n${rows.join('\n')}\n\\bottomrule\n\\end{tabularx}\n\\end{center}`;
  }

  function directive(n) {
    if (n.name === 'toc') return '\\tableofcontents\n\\bigskip';
    if (n.name === 'video' && safeUrl(n.attributes?.src)) return `\\href{${escUrl(n.attributes.src)}}{\\textit{Vidéo : ${esc(toText(n) || n.attributes.src)}}}`;
    if (n.name === 'table-schema') return tableSchema(n);
    return '';
  }

  function tableSchema(n) {
    const { db, table: t } = n.attributes ?? {};
    const label = `\\texttt{${esc(`${db}.${t}`)}}`;
    if (n.__error || !n.__data) { warnings.push(`Table ${db}.${t} : données indisponibles (${n.__error ?? 'paramètres manquants'}).`); return `\\textit{Table ${label} : données indisponibles.}`; }
    const d = n.__data;
    const grid = (head, rows, widths) => `\\begin{center}\n\\renewcommand{\\arraystretch}{1.15}\\footnotesize\n\\begin{tabularx}{\\linewidth}{${'>{\\raggedright\\arraybackslash}X'.repeat(head.length)}}\n\\toprule\n${head.map((h) => `\\textbf{${h}}`).join(' & ')} \\\\\n\\midrule\n${rows.map((r) => `${r.join(' & ')} \\\\`).join('\n')}\n\\bottomrule\n\\end{tabularx}\n\\end{center}`;
    const cell = (v) => (v === null || v === undefined ? '\\textit{NULL}' : esc(typeof v === 'object' ? JSON.stringify(v) : String(v)));
    const schema = grid(['Colonne', 'Type', 'Null', 'Clé', 'Défaut', 'Extra'], d.columns.map((c) => [`\\texttt{${esc(c.name)}}`, esc(c.type), c.nullable ? 'oui' : 'non', esc(c.key), cell(c.default), esc(c.extra)]));
    const preview = d.rows.length ? grid(d.rowColumns.map(esc), d.rows.map((r) => r.map(cell))) : '\\textit{Aucune ligne.}';
    return `\\par\\noindent\\textbf{Table ${label}}\\par\n${schema}\n\\par\\noindent\\textit{Aperçu : ${d.rows.length} première${d.rows.length > 1 ? 's' : ''} ligne${d.rows.length > 1 ? 's' : ''}}\\par\n${preview}`;
  }

  function biblio() {
    if (biblioDone || !refs.length) return '';
    biblioDone = true; // une seule bibliographie en LaTeX : toutes les références y sont regroupées
    const text = (s) => s.split(URL_RE).map((p, i) => (i % 2 ? `\\url{${escUrl(p)}}` : esc(p))).join('');
    return `\\begin{thebibliography}{99}\n${refs.map((r) => `\\bibitem{${keyOf(r)}} ${text(r.text)}`).join('\n')}\n\\end{thebibliography}`;
  }

  const fmtTotal = (n) => String(+n.toFixed(2)).replace('.', ',');
  // ----- graphiques (pgfplots, pgf-pie) -----
  function chart(src) {
    const { spec, error } = parseChart(src);
    if (error) { warnings.push(`Graphique invalide : ${error}`); return `\\textit{[Graphique invalide]}`; }
    const lab = (s) => `{${esc(s)}}`;
    const title = spec.title ? `title={${esc(spec.title)}}, ` : '';
    const unit = spec.unit ? ` (${spec.unit})` : '';
    const wrap = (inner) => `\\begin{center}\n${inner}\n\\end{center}`;
    const axisCommon = (extra) => `width=0.92\\linewidth, height=7cm, ${title}${spec.x ? `xlabel={${esc(spec.x)}}, ` : ''}${spec.y || spec.unit ? `ylabel={${esc(spec.y)}${esc(unit)}}, ` : ''}ymajorgrids, grid style={black!12}, ${extra}`;
    const color = (i) => `sc${(i % 8) + 1}`;
    const xt = (labels) => {
      const long = labels.length > 6 || Math.max(...labels.map((l) => l.length)) > 8;
      return `xtick={${labels.map((_, i) => i).join(',')}}, xticklabels={${labels.map(lab).join(',')}}, ${long ? 'x tick label style={rotate=30, anchor=east, font=\\footnotesize}, ' : 'x tick label style={font=\\footnotesize}, '}`;
    };
    const legend = (names) => (names.length > 1 ? `legend pos=outer north east, legend style={font=\\footnotesize, draw=none}, ` : '');
    const coords = (rows, s, zero) => rows.map((r, i) => (r.values[s] == null && !zero ? null : `(${i},${r.values[s] ?? 0})`)).filter(Boolean).join(' ');
    const entries = (names) => (names.length > 1 ? names.map((nm) => `\\addlegendentry{${esc(nm)}}`) : []);

    if (spec.type === 'bar' || spec.type === 'line' || spec.type === 'area') {
      const labels = spec.rows.map((r) => r.label);
      const k = spec.series.length;
      const kind = spec.type === 'bar' ? `ybar${spec.stacked ? ' stacked' : ''}, bar width=${spec.stacked ? 18 : Math.max(5, Math.floor(24 / k))}pt, enlarge x limits=0.15, ymin=${spec.rows.flatMap((r) => r.values).some((v) => v < 0) ? '' : 0}, `
        : spec.type === 'area' ? `${spec.stacked ? 'stack plots=y, ' : ''}enlarge x limits=0.05, ymin=0, ` : 'enlarge x limits=0.1, ';
      const plots = spec.series.map((_, s) => {
        const c = color(s);
        if (spec.type === 'bar') return `\\addplot[fill=${c}, draw=none] coordinates {${coords(spec.rows, s)}};`;
        if (spec.type === 'line') return `\\addplot[color=${c}, thick, mark=*, mark size=1.8pt] coordinates {${coords(spec.rows, s)}};`;
        return `\\addplot[fill=${c}, fill opacity=0.45, draw=${c}, thick] coordinates {${coords(spec.rows, s, true)}} \\closedcycle;`;
      });
      return wrap(`\\begin{tikzpicture}\n\\begin{axis}[${axisCommon(`${kind}${xt(labels)}${legend(spec.series)}`).replace(/ymin=, /, '')}]\n${[...plots, ...entries(spec.series)].join('\n')}\n\\end{axis}\n\\end{tikzpicture}`);
    }
    if (spec.type === 'scatter') {
      return wrap(`\\begin{tikzpicture}\n\\begin{axis}[${axisCommon('')}]\n\\addplot[only marks, mark=*, color=sc1, mark size=2.2pt] coordinates {${spec.points.map((p) => `(${p.x},${p.y})`).join(' ')}};\n\\end{axis}\n\\end{tikzpicture}`);
    }
    if (spec.type === 'pie' || spec.type === 'donut') {
      const sl = spec.slices.filter((x) => x.value > 0);
      const total = sl.reduce((a, x) => a + x.value, 0);
      const pct = (v) => `${(v / total * 100).toFixed(v / total < 0.1 ? 1 : 0)} \\%`;
      const donut = spec.type === 'donut';
      const data = sl.map((x) => `${x.value}/{${esc(x.label)}${donut ? ` (${pct(x.value)})` : ''}}`).join(', ');
      const cols = sl.map((_, i) => color(i)).join(',');
      const opts = donut ? 'hide number' : 'after number=\\%';
      const hole = donut ? `\\fill[white] (0,0) circle (1.2);\n\\node[font=\\bfseries] at (0,0) {${esc(fmtTotal(total))}};` : '';
      return wrap(`\\begin{tikzpicture}\n${spec.title ? `\\node[font=\\bfseries] at (0,3.2) {${esc(spec.title)}};\n` : ''}\\pie[radius=2.4, sum=auto, text=legend, color={${cols}}, ${opts}]{${data}}\n${hole}\n\\end{tikzpicture}`);
    }
    // heatmap
    const R = spec.rows.length, C = spec.cols.length;
    const pts = spec.rows.flatMap((r, i) => r.values.map((v, j) => `${j} ${i} ${v ?? 'nan'} \\\\`)).join('\n');
    return wrap(`\\begin{tikzpicture}\n\\begin{axis}[${axisCommon(`view={0}{90}, colorbar, colormap={ratven}{color=(white) color=(sc7)}, axis on top, y dir=reverse, enlargelimits=false, xtick={${spec.cols.map((_, i) => i).join(',')}}, xticklabels={${spec.cols.map(lab).join(',')}}, ytick={${spec.rows.map((_, i) => i).join(',')}}, yticklabels={${spec.rows.map((r) => lab(r.label)).join(',')}}, ymajorgrids=false, tick style={draw=none}, x tick label style={font=\\footnotesize}, y tick label style={font=\\footnotesize}`)}]\n\\addplot[matrix plot*, mesh/rows=${R}, mesh/cols=${C}, point meta=explicit, nodes near coords, nodes near coords style={font=\\scriptsize, text=black, fill=white, fill opacity=0.75, text opacity=1, inner sep=1.5pt}] table[row sep=\\\\, meta=z] {\nx y z \\\\\n${pts}\n};\n\\end{axis}\n\\end{tikzpicture}`);
  }

  const body = blocks(tree.children);
  report();
  const head = preamble({ lang, title: esc(docTitle), author: esc(author) });
  const tex = `${head}\n${body}\n\n\\end{document}\n`;
  return { tex, warnings: [...new Set(warnings)] };
}

