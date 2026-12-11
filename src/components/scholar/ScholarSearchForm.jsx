import { useEffect, useState } from 'react';
import Button from '../ui/Button';
import ScholarFilters from './ScholarFilters';
import { ADVANCED_KEYS, BASIC_KEYS, DEFAULT_FILTERS, activeFilterCount } from '../../lib/scholar';

/**
 * Barre de recherche Scholar. variant : 'hero' (accueil, tous les filtres) | 'compact' (résultats, filtres avancés).
 * onSubmit(q, filters) est appelé sur Entrée ou clic sur Rechercher.
 */
export default function ScholarSearchForm({ initialQuery = '', initialFilters = DEFAULT_FILTERS, variant = 'compact', onSubmit, autoFocus }) {
    const [q, setQ] = useState(initialQuery);
    const [filters, setFilters] = useState(initialFilters);
    const [open, setOpen] = useState(false);
    const hero = variant === 'hero';
    const filtersKey = JSON.stringify(initialFilters);

    useEffect(() => setQ(initialQuery), [initialQuery]);
    useEffect(() => setFilters(initialFilters), [filtersKey]); // eslint-disable-line react-hooks/exhaustive-deps

    const count = activeFilterCount(filters, hero ? [...BASIC_KEYS, ...ADVANCED_KEYS] : ADVANCED_KEYS);

    const submit = (e) => {
        e.preventDefault();
        if (!q.trim() && !filters.cites && !filters.cluster) return;
        setOpen(false);
        onSubmit?.(q, filters);
    };

    return (
        <form className={`sform ${variant}`} role="search" onSubmit={submit}>
            <div className="sform-row">
                <div className="input-wrap">
                    <i className="bi bi-search" aria-hidden="true" />
                    <input className="input" type="search" value={q} autoFocus={autoFocus} aria-label="Rechercher des articles"
                        placeholder="Rechercher des articles, auteurs, revues…" onChange={(e) => setQ(e.target.value)} />
                </div>
                <button type="button" className="btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
                    <i className="bi bi-sliders" aria-hidden="true" />Filtres{count > 0 && <span className="badge">{count}</span>}
                </button>
                <Button variant="primary" type="submit" icon="search">Rechercher</Button>
            </div>
            {open && (
                <div className="card sform-panel">
                    <ScholarFilters value={filters} onChange={setFilters} className="cols"
                        sections={hero ? ['period', 'sort', 'lang', 'type', 'advanced'] : ['advanced']} />
                </div>
            )}
            {hero && <p className="field-hint">Opérateurs acceptés dans la barre : <span className="mono">author:"nom"</span>, <span className="mono">source:"revue"</span>, <span className="mono">"phrase exacte"</span>, <span className="mono">-mot</span>.</p>}
        </form>
    );
}
