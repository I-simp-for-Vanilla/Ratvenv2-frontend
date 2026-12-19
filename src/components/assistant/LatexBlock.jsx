import { useState } from 'react';
import { CopyButton } from './Markdown';
import { MathBlock } from '../notes/blocks/Math';
import { openBlankTab, postToOverleaf } from '../../lib/exportNote';

// Un document (ou un fragment de texte LaTeX) s'affiche en code coloré ; une simple formule s'affiche rendue.
const DOC = /\\(?:documentclass|usepackage|begin\{document\}|(?:sub)*section\*?|chapter|title|maketitle|includegraphics|item|begin\{(?:itemize|enumerate|tabular|figure|table|tikzpicture|lstlisting|theorem|proof|abstract|frame|center|document)\})/;
export const isLatexDocument = (code) => DOC.test(code);

// commentaires, commandes, formules $…$, accolades
const TOKEN = /(\\[A-Za-z@]+\*?|\\[^A-Za-z\s])|(%[^\n]*)|(\$\$[^$]*\$\$|\$[^$\n]*\$)|([{}[\]])/g;

function highlightLatex(src) {
  const out = []; let last = 0;
  for (const m of src.matchAll(TOKEN)) {
    if (m.index > last) out.push(src.slice(last, m.index));
    out.push(<span key={m.index} className={`tok-${m[1] ? 'kw' : m[2] ? 'com' : m[3] ? 'str' : 'num'}`}>{m[0]}</span>);
    last = m.index + m[0].length;
  }
  out.push(src.slice(last));
  return out;
}

/** Bloc ```latex d'une réponse du LLM : code coloré, ou formule rendue (bascule possible), avec copie et envoi vers Overleaf. */
export default function LatexBlock({ code, lang = 'latex', streaming }) {
  const isDoc = isLatexDocument(code);
  const [view, setView] = useState(null); // null = choix automatique
  const mode = view ?? (isDoc ? 'code' : 'math');
  const canOverleaf = /\\documentclass/.test(code) && !streaming;

  const overleaf = () => { const { target } = openBlankTab(); postToOverleaf(code, 'reponse-llm', target); };

  return (
    <div className="md-code md-latex">
      <div className="md-code-head">
        <span>{lang === 'math' ? 'math' : 'LaTeX'}</span>
        <span className="md-code-tools">
          {!isDoc && (
            <span className="seg-mini" role="group" aria-label="Affichage">
              <button type="button" className={mode === 'math' ? 'on' : ''} aria-pressed={mode === 'math'} onClick={() => setView('math')}>Formule</button>
              <button type="button" className={mode === 'code' ? 'on' : ''} aria-pressed={mode === 'code'} onClick={() => setView('code')}>Code</button>
            </span>
          )}
          {canOverleaf && <button type="button" className="ai-icon-btn" onClick={overleaf} title="Ouvrir dans Overleaf" aria-label="Ouvrir dans Overleaf"><i className="bi bi-box-arrow-up-right" aria-hidden="true" /></button>}
          <CopyButton text={code} label="Copier le LaTeX" />
        </span>
      </div>
      {mode === 'math'
        ? <MathBlock source={code} quiet={streaming} />
        : <pre><code>{highlightLatex(code)}</code></pre>}
    </div>
  );
}
