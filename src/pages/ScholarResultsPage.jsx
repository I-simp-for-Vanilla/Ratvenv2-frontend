import { useEffect } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { DEFAULT_FILTERS, PAGE_SIZE, activeFilterCount, buildApiUrl, extractInfo, extractResults, readParams, toSearchParams } from '../lib/scholar';
import { addHistory, timeAgo, useScholarSearch } from '../lib/scholarStore';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import Notice from '../components/ui/Notice';
import Pagination from '../components/ui/Pagination';
import ScholarFilters from '../components/scholar/ScholarFilters';
import ScholarSearchForm from '../components/scholar/ScholarSearchForm';
import ScholarResultCard from '../components/scholar/ScholarResultCard';
import ResultSkeleton from '../components/scholar/ResultSkeleton';

/** Étape 2 : résultats. Toute la recherche vit dans l'URL (bouton Retour du navigateur compris). */
export default function ScholarResultsPage() {
    const [sp, setSp] = useSearchParams();
    const { q, filters, start } = readParams(sp);
    const searching = Boolean(q.trim() || filters.cites || filters.cluster);
    const { results, total, time, loading, error, reload, cachedAt } = useScholarSearch(searching ? buildApiUrl(sp) : null);

    useEffect(() => {
        if (q.trim() && start === 0 && !loading && !error && results.length > 0) addHistory(q, filters);
    }, [sp.toString(), loading, error, results.length]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => { document.querySelector('.main')?.scrollTo({ top: 0 }); }, [sp.toString()]); // eslint-disable-line react-hooks/exhaustive-deps
    if (!searching) return <Navigate to="/scholar" replace />;

    const go = (nextQ, nextFilters, nextStart = 0) => setSp(toSearchParams(nextQ, nextFilters, nextStart));
    const page = Math.floor(start / PAGE_SIZE) + 1;
    const totalPages = total ? Math.min(Math.ceil(total / PAGE_SIZE), 100) : undefined; // Scholar plafonne à 1000 résultats
    const resetFilters = () => go(q, { ...DEFAULT_FILTERS, cites: filters.cites, cluster: filters.cluster });
    const removeLink = (key) => <Button variant="ghost" onClick={() => go(q, { ...filters, [key]: '' })}>Retirer</Button>;

    return (
        <div className="page scholar">
            <div className="scholar-bar">
                <Link to="/scholar" className="scholar-logo"><i className="bi bi-mortarboard-fill" aria-hidden="true" />Scholar</Link>
                <ScholarSearchForm initialQuery={q} initialFilters={filters} onSubmit={(nq, nf) => go(nq, nf)} />
            </div>

            <div className="scholar-layout">
                <aside className="card scholar-side" aria-label="Filtres">
                    <div className="scholar-side-head">
                        <b style={{ fontWeight: 500 }}>Filtres</b>
                        {activeFilterCount(filters) > 0 && <Button variant="ghost" onClick={resetFilters}>Réinitialiser</Button>}
                    </div>
                    <ScholarFilters value={filters} onChange={(f) => go(q, f)} />
                </aside>

                <section className="scholar-results" aria-live="polite">
                {!loading && !error && cachedAt && Date.now() - cachedAt > 60000 && (
                    <Notice icon="clock-history" action={<Button variant="ghost" icon="arrow-clockwise" onClick={reload}>Actualiser</Button>}>
                        Résultats enregistrés {timeAgo(cachedAt)}
                    </Notice>
                )}

                    {filters.cites && <Notice icon="quote" action={removeLink('cites')}>Articles qui citent un même article</Notice>}
                    {filters.cluster && <Notice icon="files" action={removeLink('cluster')}>Toutes les versions d’un même article</Notice>}
                    {!loading && !error && total > 0 && <div className="scholar-info">Environ {Number(total).toLocaleString('fr-FR')} résultats{time ? ` (${time} s)` : ''}</div>}

                    {loading && <ResultSkeleton />}
                    {error && <EmptyState icon="exclamation-triangle" title="La recherche a échoué" text={error.message} action={<Button icon="arrow-clockwise" onClick={reload}>Réessayer</Button>} />}
                    {!loading && !error && results.length === 0 && (
                        <EmptyState icon="search" title="Aucun résultat" text="Vérifiez l’orthographe ou retirez certains filtres."
                            action={activeFilterCount(filters) > 0 && <Button onClick={resetFilters}>Réinitialiser les filtres</Button>} />
                    )}
                    {!loading && !error && results.map((r, i) => <ScholarResultCard key={r.result_id ?? `${start}-${i}`} result={r} />)}

                    {!loading && !error && results.length > 0 && (
                        <Pagination page={page} totalPages={totalPages} hasNext={results.length === PAGE_SIZE} onChange={(p) => go(q, filters, (p - 1) * PAGE_SIZE)} />
                    )}
                </section>
            </div>
        </div>
    );
}
