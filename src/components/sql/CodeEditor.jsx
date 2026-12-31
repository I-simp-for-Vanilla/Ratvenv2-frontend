import { useMemo } from 'react';

const KEYWORDS = 'SELECT|FROM|WHERE|AND|OR|NOT|NULL|IS|IN|LIKE|BETWEEN|ORDER|BY|GROUP|HAVING|LIMIT|OFFSET|JOIN|LEFT|RIGHT|INNER|OUTER|ON|AS|DISTINCT|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|ALTER|DROP|INDEX|PRIMARY|KEY|DEFAULT|UNION|ALL|COUNT|SUM|AVG|MIN|MAX|CASE|WHEN|THEN|ELSE|END|ASC|DESC|DATABASE|USE|SHOW|DESCRIBE|EXISTS';
// Commentaires MySQL (--, # et /* */, même non refermé), chaînes, `identifiants` (laissés neutres), nombres, mots-clés.
const TOKEN = new RegExp([
    /(--[^\n]*|#[^\n]*|\/\*[\s\S]*?(?:\*\/|$))/,
    /('(?:[^'\\]|\\[\s\S]|'')*'|"(?:[^"\\]|\\[\s\S]|"")*")/,
    /(`[^`]*`)/,
    /(\b\d+(?:\.\d+)?\b)/,
].map((r) => r.source).join('|') + `|\\b(?:${KEYWORDS})\\b`, 'gi');

function highlight(src) {
    const out = []; let last = 0;
    for (const m of src.matchAll(TOKEN)) {
        if (m.index > last) out.push(src.slice(last, m.index));
        const cls = m[1] ? 'com' : m[2] ? 'str' : m[4] ? 'num' : 'kw';
        out.push(m[3] ?? <span key={m.index} className={`tok-${cls}`}>{m[0]}</span>);
        last = m.index + m[0].length;
    }
    out.push(src.slice(last) + '\n');
    return out;
}

/** Commente (« -- ») ou décommente les lignes touchées par la sélection, ou la ligne du curseur. */
function toggleComment(el) {
    const { value, selectionStart: s, selectionEnd: en } = el;
    const from = value.lastIndexOf('\n', s - 1) + 1;
    // Une sélection qui s'arrête au tout début d'une ligne n'inclut pas cette ligne.
    const last = en > s && value[en - 1] === '\n' ? en - 1 : en;
    const eol = value.indexOf('\n', last);
    const to = eol < 0 ? value.length : eol;
    const lines = value.slice(from, to).split('\n');
    const filled = lines.filter((l) => l.trim());
    if (!filled.length) return;
    const uncomment = filled.every((l) => /^\s*--/.test(l));
    const next = lines.map((l) => (!l.trim() ? l : uncomment ? l.replace(/^(\s*)-- ?/, '$1') : `-- ${l}`));
    const text = next.join('\n');
    el.setSelectionRange(from, to);
    // execCommand conserve l'historique d'annulation (Cmd+Z) et déclenche onChange.
    document.execCommand(text ? 'insertText' : 'delete', false, text);
    if (en > s) el.setSelectionRange(from, from + text.length);
    else {
        const caret = Math.max(from, s + text.length - (to - from));
        el.setSelectionRange(caret, caret);
    }
}

/** Éditeur contrôlé avec coloration SQL, numéros de ligne, Tab = 2 espaces et Cmd/Ctrl+Maj+/ pour commenter. */
export default function CodeEditor({ value, onChange, onSave, onRun, ...props }) {
    const lines = value.split('\n').length;
    const gutter = useMemo(() => Array.from({ length: lines }, (_, i) => i + 1).join('\n'), [lines]);
    const nodes = useMemo(() => highlight(value), [value]);

    const onKeyDown = (e) => {
        if (e.key === 'Tab') {
            e.preventDefault();
            const { selectionStart: s, selectionEnd: en } = e.target;
            onChange(value.slice(0, s) + '  ' + value.slice(en));
            requestAnimationFrame(() => { e.target.selectionStart = e.target.selectionEnd = s + 2; });
        } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            onRun?.();
        } else if ((e.ctrlKey || e.metaKey) && (e.key === '/' || e.key === '?')) {   // Maj+/ donne « ? » en QWERTY
            e.preventDefault();
            toggleComment(e.target);
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); onSave?.(); }
    };

    return (
        <div className="code">
            <div className="code-gutter" aria-hidden="true">{gutter}</div>
            <div className="code-area">
                <pre className="code-hl" aria-hidden="true">{nodes}</pre>
                <textarea className="code-input" value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={onKeyDown}
                    spellCheck={false} wrap="off" aria-label="Requête SQL" {...props} />
            </div>
        </div>
    );
}
