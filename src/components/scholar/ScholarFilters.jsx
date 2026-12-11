import { useEffect, useState } from 'react';
import RadioGroup from '../ui/RadioGroup';
import Field from '../ui/Field';
import Button from '../ui/Button';
import FilterGroup from './FilterGroup';

const YEAR = new Date().getFullYear();
const PERIODS = [
    { value: '', label: 'Toutes les dates' },
    { value: String(YEAR), label: `Depuis ${YEAR}` },
    { value: String(YEAR - 1), label: `Depuis ${YEAR - 1}` },
    { value: String(YEAR - 4), label: `Depuis ${YEAR - 4}` },
    { value: 'custom', label: 'Période personnalisée…' },
];
const SORTS = [{ value: '', label: 'Trier par pertinence' }, { value: '1', label: 'Trier par date' }];
const LANGS = [{ value: '', label: 'Toutes les langues' }, { value: 'lang_fr', label: 'Français' }, { value: 'lang_en', label: 'Anglais' }];

function YearRange({ from, to, onApply }) {
    const [a, setA] = useState(from);
    const [b, setB] = useState(to);
    useEffect(() => { setA(from); setB(to); }, [from, to]);
    const ok = (v) => v === '' || /^\d{4}$/.test(v);
    const apply = (e) => { e?.preventDefault(); if (ok(a) && ok(b)) onApply({ as_ylo: a, as_yhi: b }); };
    return (
        <form className="year-range" onSubmit={apply}>
            <input className="input" inputMode="numeric" maxLength={4} placeholder="1990" aria-label="Année de début" value={a} onChange={(e) => setA(e.target.value)} />
            <span className="muted">–</span>
            <input className="input" inputMode="numeric" maxLength={4} placeholder={String(YEAR)} aria-label="Année de fin" value={b} onChange={(e) => setB(e.target.value)} />
            <Button type="submit" style={{ gridColumn: '1 / -1' }}>Appliquer</Button>
        </form>
    );
}

/**
 * Filtres Google Scholar, contrôlés : value = objet de filtres, onChange(nextFilters).
 * sections : 'period' | 'sort' | 'lang' | 'type' | 'advanced'
 */
export default function ScholarFilters({ value, onChange, sections = ['period', 'sort', 'lang', 'type'], className = '' }) {
    const set = (patch) => onChange({ ...value, ...patch });
    const preset = PERIODS.some((p) => p.value && p.value !== 'custom' && p.value === value.as_ylo) && !value.as_yhi ? value.as_ylo : value.as_ylo || value.as_yhi ? 'custom' : '';
    const [custom, setCustom] = useState(preset === 'custom');
    const period = custom ? 'custom' : preset;
    const has = (s) => sections.includes(s);

    const pickPeriod = (v) => {
        setCustom(v === 'custom');
        if (v !== 'custom') set({ as_ylo: v, as_yhi: '' });
    };
    const check = (key, on, off = '') => (e) => set({ [key]: e.target.checked ? on : off });

    return (
        <div className={`filters ${className}`}>
            {has('period') && (
                <FilterGroup title="Période">
                    <RadioGroup label="Période" value={period} options={PERIODS} onChange={pickPeriod} />
                    {custom && <YearRange from={value.as_ylo} to={value.as_yhi} onApply={set} />}
                </FilterGroup>
            )}
            {has('sort') && <FilterGroup title="Tri"><RadioGroup label="Tri" value={value.scisbd} options={SORTS} onChange={(v) => set({ scisbd: v })} /></FilterGroup>}
            {has('lang') && <FilterGroup title="Langue"><RadioGroup label="Langue" value={value.lr} options={LANGS} onChange={(v) => set({ lr: v })} /></FilterGroup>}
            {has('type') && (
                <FilterGroup title="Type">
                    <label className="check"><input type="checkbox" checked={value.as_rr === '1'} onChange={check('as_rr', '1')} />Articles de synthèse</label>
                    <label className="check"><input type="checkbox" checked={value.as_sdt === '7'} onChange={check('as_sdt', '7')} />Inclure les brevets</label>
                    <label className="check"><input type="checkbox" checked={value.as_vis !== '1'} onChange={check('as_vis', '', '1')} />Inclure les citations</label>
                </FilterGroup>
            )}
            {has('advanced') && (
                <>
                    <FilterGroup title="Rechercher des articles…">
                        <Field label="Avec la phrase exacte" value={value.as_epq} onChange={(e) => set({ as_epq: e.target.value })} />
                        <Field label="Avec au moins un des mots" value={value.as_oq} onChange={(e) => set({ as_oq: e.target.value })} />
                        <Field label="Sans les mots" value={value.as_eq} onChange={(e) => set({ as_eq: e.target.value })} />
                        <Field as="select" label="Où se trouvent les mots" value={value.as_occt} onChange={(e) => set({ as_occt: e.target.value })}>
                            <option value="">Dans tout l’article</option>
                            <option value="title">Dans le titre</option>
                        </Field>
                    </FilterGroup>
                    <FilterGroup title="Auteur et publication">
                        <Field label="Auteur" placeholder="ex. Y. LeCun" value={value.as_sauthors} onChange={(e) => set({ as_sauthors: e.target.value })} />
                        <Field label="Publication" placeholder="ex. Nature" value={value.as_publication} onChange={(e) => set({ as_publication: e.target.value })} />
                    </FilterGroup>
                </>
            )}
        </div>
    );
}
