import PageHeader from '../components/ui/PageHeader';
import UsageBar from '../components/ui/UsageBar';
import Skeleton from '../components/ui/Skeleton';
import Notice from '../components/ui/Notice';
import IconButton from '../components/ui/IconButton';
import useFetch from '../hooks/useFetch';
import { SCHOLAR_ENDPOINT } from '../lib/scholar';

export default function InfosPage() {
    const { data, loading, error, reload } = useFetch(`${SCHOLAR_ENDPOINT}/credits`);
    return (
        <div className="page">
            <PageHeader icon="info-circle" title="Infos"
                actions={<IconButton icon="arrow-clockwise" label="Actualiser" disabled={loading} onClick={reload} />} />
            {error ? (
                <div style={{ marginTop: 20 }}>
                    <Notice icon="exclamation-triangle">
                        Crédits SerpApi indisponibles : {error.status ? error.message : 'le backend ne répond pas. Vérifiez qu’il est lancé.'}
                    </Notice>
                </div>
            ) : (
                <div className="card stat" style={{ marginTop: 20, maxWidth: 560 }}>
                    <div className="stat-label"><i className="bi bi-mortarboard" aria-hidden="true" />Crédits SerpApi du mois (Google Scholar)</div>
                    {data
                        ? <UsageBar label="Crédits SerpApi utilisés" used={data.credits_used} left={data.credits_left} />
                        : <Skeleton height={10} style={{ margin: '14px 0 34px' }} />}
                </div>
            )}
        </div>
    );
}
