/** page : numéro courant (1-based). totalPages optionnel ; sinon hasNext indique s'il existe une page suivante. */
export default function Pagination({ page, totalPages, hasNext, onChange }) {
    const max = totalPages ?? (hasNext ? page + 1 : page);
    const from = Math.max(1, Math.min(page - 4, max - 9));
    const to = Math.min(max, from + 9);
    const pages = Array.from({ length: to - from + 1 }, (_, i) => from + i);
    if (max <= 1) return null;
    return (
        <nav className="pager" aria-label="Pagination">
            <button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)}><i className="bi bi-chevron-left" /> Précédent</button>
            {pages.map((p) => (
                <button key={p} type="button" aria-current={p === page ? 'page' : undefined} onClick={() => onChange(p)}>{p}</button>
            ))}
            <button type="button" disabled={page >= max} onClick={() => onChange(page + 1)}>Suivant <i className="bi bi-chevron-right" /></button>
        </nav>
    );
}
