import { Link } from 'react-router';
import Button from '../ui/Button';
import IconButton from '../ui/IconButton';
import { clearHistory, removeHistory, timeAgo, useScholarHistory } from '../../lib/scholarStore';
import { resultsPath } from '../../lib/scholar';

/** Recherches récentes. Cliquer rouvre les résultats instantanément s'ils sont en cache. */
export default function ScholarHistory({ limit = 8 }) {
    const history = useScholarHistory();
    if (history.length === 0) return null;
    return (
        <section className="shist" aria-label="Recherches récentes">
            <div className="shist-head">
                <h2>Recherches récentes</h2>
                <Button variant="ghost" onClick={clearHistory}>Tout effacer</Button>
            </div>
            <ul>
                {history.slice(0, limit).map((h) => {
                    const n = Object.keys(h.filters).filter((k) => k !== 'cites' && k !== 'cluster').length;
                    return (
                        <li key={h.key} className="shist-item">
                            <Link to={resultsPath(h.q, h.filters)}>
                                <i className="bi bi-clock-history" aria-hidden="true" />
                                <span className="shist-q">{h.q}</span>
                                {n > 0 && <span className="badge">{n} filtre{n > 1 ? 's' : ''}</span>}
                                <small>{timeAgo(h.ts)}</small>
                            </Link>
                            <IconButton icon="x-lg" label={`Retirer « ${h.q} » de l’historique`} onClick={() => removeHistory(h.key)} />
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}