import { useNavigate, useSearchParams } from 'react-router';
import FrameViewer from '../components/ui/FrameViewer';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';
import { isHttpUrl } from '../lib/url';

/** Étape 3 : article dans un iframe. */
export default function ScholarArticlePage() {
    const [sp] = useSearchParams();
    const navigate = useNavigate();
    const url = sp.get('url');

    if (!isHttpUrl(url)) {
        return <EmptyState icon="link-45deg" title="Lien invalide" text="Cet article ne peut pas être affiché."
            action={<Button onClick={() => navigate('/scholar')}>Retour à la recherche</Button>} />;
    }
    return (
        <div className="page-fill" style={{ paddingBottom: 16 }}>
            <FrameViewer src={url} title={sp.get('title')} onBack={() => navigate(-1)} />
        </div>
    );
}
