import { createContext, useContext, useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { MathBlock, MathInline } from '../notes/blocks/Math';
import LatexBlock from './LatexBlock';
import { normalizeMath } from '../../lib/normalizeMath';
import { tokenizePython } from '../../lib/pythonTokens';

/** true pendant que la réponse arrive : une formule encore incomplète s'affiche alors en texte, sans message d'erreur. */
const StreamingCtx = createContext(false);

const KW = 'SELECT|FROM|WHERE|AND|OR|NOT|NULL|IS|IN|LIKE|BETWEEN|ORDER|BY|GROUP|HAVING|LIMIT|OFFSET|JOIN|LEFT|RIGHT|INNER|OUTER|ON|AS|DISTINCT|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|ALTER|DROP|INDEX|PRIMARY|KEY|DEFAULT|UNION|ALL|COUNT|SUM|AVG|MIN|MAX|CASE|WHEN|THEN|ELSE|END|ASC|DESC|DATABASE|USE|SHOW|DESCRIBE|EXISTS';
const TOKEN = new RegExp(`(--[^\\n]*)|('(?:[^']|'')*')|(\\b\\d+(?:\\.\\d+)?\\b)|\\b(${KW})\\b`, 'gi');

function highlightSql(src) {
  const out = []; let last = 0;
  for (const m of src.matchAll(TOKEN)) {
    if (m.index > last) out.push(src.slice(last, m.index));
    out.push(<span key={m.index} className={`tok-${m[1] ? 'com' : m[2] ? 'str' : m[3] ? 'num' : 'kw'}`}>{m[0]}</span>);
    last = m.index + m[0].length;
  }
  out.push(src.slice(last));
  return out;
}

const highlightPython = (src) => tokenizePython(src).map(([cls, text], i) => (cls ? <span key={i} className={`tok-${cls}`}>{text}</span> : text));

function highlight(lang, code) {
  if (/^(sql|mysql)$/i.test(lang)) return highlightSql(code);
  if (/^(python3?|py)$/i.test(lang)) return highlightPython(code);
  return code;
}

export function CopyButton({ text, label = 'Copier', className = 'ai-icon-btn' }) {
  const [done, setDone] = useState(false);
  const copy = () => navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); });
  return (
    <button type="button" className={className} onClick={copy} aria-label={label} title={label}>
      <i className={`bi bi-${done ? 'check2' : 'copy'}`} aria-hidden="true" />
    </button>
  );
}

function CodeBlock({ lang, code }) {
  return (
    <div className="md-code">
      <div className="md-code-head"><span>{lang || 'texte'}</span><CopyButton text={code} label="Copier le code" /></div>
      <pre><code>{highlight(lang, code)}</code></pre>
    </div>
  );
}

function MathNode({ source, display }) {
  const streaming = useContext(StreamingCtx);
  return display ? <MathBlock source={source} quiet={streaming} /> : <MathInline tex={source} />;
}

function Code({ className, children }) {
  const streaming = useContext(StreamingCtx);
  const text = String(children);
  if (/\bmath-(inline|display)\b/.test(className || '')) return <MathNode source={text.replace(/\n$/, '')} display={/math-display/.test(className)} />;
  const lang = /language-([\w-]+)/.exec(className || '')?.[1];
  if (/^(latex|tex|math)$/i.test(lang || '')) return <LatexBlock code={text.replace(/\n$/, '')} lang={lang} streaming={streaming} />;
  return lang || text.includes('\n')
    ? <CodeBlock lang={lang} code={text.replace(/\n$/, '')} />
    : <code className="md-inline">{children}</code>;
}

export const components = {
  a: (p) => <a {...p} target="_blank" rel="noopener noreferrer" />,
  table: ({ children }) => <div className="md-table"><table>{children}</table></div>,
  pre: ({ children }) => children, // CodeBlock fournit son propre <pre>
  code: Code,
};

const REMARK = [remarkGfm, [remarkMath, { singleDollarTextMath: false }]];

/** Rend du markdown (GFM : tableaux, listes de tâches…, formules LaTeX). streaming = curseur clignotant en fin de texte. */
export default function Markdown({ children, streaming }) {
  const text = useMemo(() => normalizeMath(children ?? ''), [children]);
  return (
    <div className={`md${streaming ? ' is-streaming' : ''}`}>
      <StreamingCtx.Provider value={!!streaming}>
        <ReactMarkdown remarkPlugins={REMARK} components={components}>{text}</ReactMarkdown>
      </StreamingCtx.Provider>
    </div>
  );
}
