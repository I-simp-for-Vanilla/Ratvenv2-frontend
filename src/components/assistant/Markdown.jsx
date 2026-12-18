import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const KW = 'SELECT|FROM|WHERE|AND|OR|NOT|NULL|IS|IN|LIKE|BETWEEN|ORDER|BY|GROUP|HAVING|LIMIT|OFFSET|JOIN|LEFT|RIGHT|INNER|OUTER|ON|AS|DISTINCT|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|ALTER|DROP|INDEX|PRIMARY|KEY|DEFAULT|UNION|ALL|COUNT|SUM|AVG|MIN|MAX|CASE|WHEN|THEN|ELSE|END|ASC|DESC|DATABASE|USE|SHOW|DESCRIBE|EXISTS';
const TOKEN = new RegExp(`(--[^\\n]*)|('(?:[^']|'')*')|(\\b\\d+(?:\\.\\d+)?\\b)|\\b(${KW})\\b`, 'gi');

function highlight(src) {
    const out = []; let last = 0;
    for (const m of src.matchAll(TOKEN)) {
        if (m.index > last) out.push(src.slice(last, m.index));
        out.push(<span key={m.index} className={`tok-${m[1] ? 'com' : m[2] ? 'str' : m[3] ? 'num' : 'kw'}`}>{m[0]}</span>);
        last = m.index + m[0].length;
    }
    out.push(src.slice(last));
    return out;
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
            <pre><code>{/^(sql|mysql)$/i.test(lang) ? highlight(code) : code}</code></pre>
        </div>
    );
}

export const components = {
    a: (p) => <a {...p} target="_blank" rel="noopener noreferrer" />,
    table: ({ children }) => <div className="md-table"><table>{children}</table></div>,
    pre: ({ children }) => children, // CodeBlock fournit son propre <pre>
    code({ className, children }) {
        const text = String(children);
        const lang = /language-(\w+)/.exec(className || '')?.[1];
        return lang || text.includes('\n')
          ? <CodeBlock lang={lang} code={text.replace(/\n$/, '')} />
          : <code className="md-inline">{children}</code>;
    },
};

/** Rend du markdown (GFM : tableaux, listes de tâches…). streaming = curseur clignotant en fin de texte. */
export default function Markdown({ children, streaming }) {
    return (
        <div className={`md${streaming ? ' is-streaming' : ''}`}>
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>{children}</ReactMarkdown>
        </div>
    );
}
