import { Link } from 'react-router';
import { isHttpUrl, resultsPath, viewerPath } from '../../lib/scholar';

const TYPE_LABELS = { pdf: 'PDF', book: 'Livre', citation: 'Citation' };

/** Un résultat au format Google Scholar (réponse SerpApi : organic_results[i]). */
export default function ScholarResultCard({ result }) {
    const { title = 'Sans titre', link, snippet, type, publication_info, resources = [], inline_links = {} } = result;
    const { cited_by: cited, versions, related_pages_link: related, cached_page_link: cached } = inline_links;
    const open = isHttpUrl(link) ? viewerPath(link, title) : null;
    const res = resources.find((r) => isHttpUrl(r.link));
    const tag = TYPE_LABELS[String(type ?? '').toLowerCase()];

    return (
        <article className="card rcard">
            <h3 className="rcard-title">
                {tag && <span className="tag">{tag}</span>}
                {open ? <Link to={open}>{title}</Link> : title}
            </h3>
            {publication_info?.summary && <div className="rcard-meta">{publication_info.summary}</div>}
            {snippet && <p className="rcard-snippet">{snippet}</p>}
            <div className="rcard-links">
                {cited?.total > 0 && <Link to={resultsPath('', { cites: cited.cites_id })}>Cité {cited.total.toLocaleString('fr-FR')} fois</Link>}
                {isHttpUrl(related) && <a href={related} target="_blank" rel="noopener noreferrer">Articles similaires</a>}
                {versions?.total > 1 && <Link to={resultsPath('', { cluster: versions.cluster_id })}>Toutes les {versions.total} versions</Link>}
                {isHttpUrl(cached) && <a href={cached} target="_blank" rel="noopener noreferrer">En cache</a>}
            </div>
            {res && (
                <Link className="rcard-res" to={viewerPath(res.link, title)} title={res.title}>
                    <span className="badge">{res.file_format ?? 'Lien'}</span>
                    <span className="rcard-res-name">{res.title}</span>
                </Link>
            )}
        </article>
    );
}
