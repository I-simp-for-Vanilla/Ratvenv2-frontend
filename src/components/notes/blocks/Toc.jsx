import { scrollToId, useDoc } from '../../../lib/noteDoc';

/** ::toc ou ::toc{depth="3"} — table des matières construite depuis les titres (# à ####) du document. */
export default function Toc({ depth }) {
  const max = Math.min(4, Math.max(1, Number.parseInt(depth, 10) || 4));
  const { headings } = useDoc();
  const list = headings.filter((h) => h.level <= max);
  const base = Math.min(...list.map((h) => h.level), 4);
  return (
    <nav className="blk-card toc" aria-label="Table des matières">
      <div className="toc-title"><i className="bi bi-list-nested" aria-hidden="true" />Table des matières</div>
      {list.length === 0
        ? <p className="muted toc-empty">Aucun titre dans cette note : ajoutez des titres (# Titre) pour remplir la table des matières.</p>
        : <ol className="toc-list">
            {list.map((h, i) => (
              <li key={i} style={{ paddingLeft: (h.level - base) * 16 }} className={`toc-l${h.level - base + 1}`}>
                <a href={`#${h.id}`} onClick={(e) => { e.preventDefault(); scrollToId(h.id); }}>{h.text}</a>
              </li>
            ))}
          </ol>}
    </nav>
  );
}
