import { parseBiblio, scrollToId, useDoc } from '../../../lib/noteDoc';

const URL_RE = /(https?:\/\/[^\s<>)]+[^\s<>).,;])/g;
function linkify(text) {
  return text.split(URL_RE).map((part, i) => (i % 2 ? <a key={i} href={part} target="_blank" rel="noopener noreferrer">{part}</a> : part));
}

/** Bloc ```biblio : une référence par ligne, « [clé] Auteur (année). Titre. Source. https://… ». Se cite avec :cite[clé]. */
export default function Biblio({ source }) {
  const { refs } = useDoc();
  const entries = parseBiblio(source);
  if (!entries.length) {
    return <div className="blk-card bib"><div className="bib-title"><i className="bi bi-journal-bookmark" aria-hidden="true" />Bibliographie</div><p className="muted">Ajoutez une référence par ligne.</p></div>;
  }
  return (
    <section className="blk-card bib" aria-label="Bibliographie">
      <div className="bib-title"><i className="bi bi-journal-bookmark" aria-hidden="true" />Bibliographie</div>
      <ol className="bib-list">
        {entries.map((e, i) => {
          const n = refs.find((r) => r.raw === e.raw)?.n ?? i + 1;
          return (
            <li key={i} value={n} id={e.key ? `nt-ref-${e.key}` : undefined}>
              <span className="bib-n">[{n}]</span><span className="bib-text">{linkify(e.text)}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** :cite[clé] — renvoi numéroté vers la bibliographie. */
export function CiteRef({ refid }) {
  const { refs } = useDoc();
  const r = refs.find((x) => x.key === refid);
  if (!r) return <span className="cite cite-missing" title={`Référence introuvable : ${refid}`}>[?]</span>;
  return (
    <a className="cite" href={`#nt-ref-${refid}`} title={r.text} onClick={(e) => { e.preventDefault(); scrollToId(`nt-ref-${refid}`); }}>[{r.n}]</a>
  );
}
