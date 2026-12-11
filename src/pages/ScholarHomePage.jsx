import { useNavigate } from 'react-router';
import ScholarSearchForm from '../components/scholar/ScholarSearchForm';
import { resultsPath } from '../lib/scholar';
import ScholarHistory from '../components/scholar/ScholarHistory';

/** Étape 1 : page de recherche. */
export default function ScholarHomePage() {
    const navigate = useNavigate();
    return (
        <div className="scholar-hero">
            <div className="scholar-mark"><i className="bi bi-mortarboard-fill" aria-hidden="true" />Scholar</div>
            <p>Recherchez des articles, thèses, livres et brevets.</p>
            <ScholarSearchForm variant="hero" autoFocus onSubmit={(q, filters) => navigate(resultsPath(q, filters))} />
            <ScholarHistory />
        </div>
    );
}
