import { useNavigate, useSearchParams } from 'react-router';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';
import { isHttpUrl } from '../lib/url';

/** Étape 3 : article dans un iframe. Le cadre lui-même est affiché par ArticleKeeper (dans Shell), qui le garde chargé. */
export default function ScholarArticlePage() {
    const [sp] = useSearchParams();
    const navigate = useNavigate();

    if (isHttpUrl(sp.get('url'))) return null;
    return <EmptyState icon="link-45deg" title="Lien invalide" text="Cet article ne peut pas être affiché."
        action={<Button onClick={() => navigate('/scholar')}>Retour à la recherche</Button>} />;
}
