import { useEffect, useState } from 'react';
import { loadKatex } from '../../../lib/katexLoader';

const OPTIONS = { throwOnError: true, strict: 'ignore', trust: false, maxExpand: 1000, maxSize: 50 };

/** Compile du LaTeX : { html } ou { error }. null tant que KaTeX se charge. */
function useTex(tex, display) {
  const [out, setOut] = useState(null);
  useEffect(() => {
    let cancelled = false;
    loadKatex().then((katex) => {
      if (cancelled) return;
      try { setOut({ html: katex.renderToString(tex, { ...OPTIONS, displayMode: display }) }); }
      catch (e) { setOut({ error: String(e.message ?? e).replace(/^KaTeX parse error:\s*/, '') }); }
    }).catch(() => !cancelled && setOut({ error: 'KaTeX n\'a pas pu être chargé.' }));
    return () => { cancelled = true; };
  }, [tex, display]);
  return out;
}

/** Bloc ```latex (ou ```math, ```tex) : formule centrée. */
export function MathBlock({ source, quiet = false }) {
  const out = useTex(source, true);
  if (!source.trim()) return <div className="blk-card tex tex-empty"><i className="bi bi-calculator" aria-hidden="true" /> Écrivez une formule LaTeX, ex. <code>E = mc^2</code></div>;
  if (out?.error && quiet) return <pre className="blk-card tex tex-src"><code>{source}</code></pre>; // réponse en cours d'écriture
  if (out?.error) {
    return (
      <div className="blk-card blk-error" role="alert"><i className="bi bi-exclamation-triangle" aria-hidden="true" />
        <span><strong>Formule invalide.</strong> {out.error}</span></div>
    );
  }
  return out
    ? <div className="blk-card tex" role="math" aria-label={source} dangerouslySetInnerHTML={{ __html: out.html }} />
    : <div className="blk-card tex tex-load" aria-busy="true"><code>{source}</code></div>;
}

/** :math[x^2] — formule dans une phrase. */
export function MathInline({ tex }) {
  const out = useTex(tex, false);
  if (out?.error) return <code className="tex-bad" title={out.error}>{tex}</code>;
  return out ? <span className="tex-inline" role="math" aria-label={tex} dangerouslySetInnerHTML={{ __html: out.html }} /> : <code className="md-inline">{tex}</code>;
}
