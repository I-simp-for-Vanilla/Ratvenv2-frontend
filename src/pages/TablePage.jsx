import { useState } from 'react';
import { useParams } from 'react-router';
import PageHeader from '../components/ui/PageHeader';
import DataTable from '../components/data/DataTable';
import EmptyState from '../components/ui/EmptyState';
import useFetch from '../hooks/useFetch';

const LIMITS = [1000, 5000, 10000];   // 10 000 = plafond de l'API

export default function TablePage() {
    const { db, table } = useParams();
    // Remonté à chaque table : la limite choisie ne concerne que la table affichée
    return <TableView key={`${db}.${table}`} db={db} table={table} />;
}

function TableView({ db, table }) {
    const [limit, setLimit] = useState(LIMITS[0]);
    const fetched_data = useFetch(`http://127.0.0.1:8000/databases/${encodeURIComponent(db)}/tables/${encodeURIComponent(table)}?limit=${limit}`)
    const table_data = fetched_data?.data?.result
    return (
        <div className="page-fill">
            <PageHeader icon="table" title={table}
                crumbs={[{ label: 'Données', to: '/data' }, { label: db, to: `/data/${db}` }, { label: table }]}
                meta={table_data && <span className="badge">{table_data.columns.length} colonnes</span>} />
            {fetched_data.loading && <p className="muted">Chargement…</p>}
            {fetched_data.error && <EmptyState icon="exclamation-triangle" title="Impossible d’afficher la table" text={fetched_data.error.message} />}
            {table_data && <DataTable columns={table_data.columns} rows={table_data.rows}
                toolbarExtra={(table_data.truncated || limit !== LIMITS[0]) && (
                    <label className="sql-status">
                        {table_data.truncated ? 'Table tronquée, lignes chargées' : 'Lignes chargées au maximum'}
                        <select className="select" style={{ width: 'auto', height: 32 }} value={limit} onChange={(e) => setLimit(Number(e.target.value))}>
                            {LIMITS.map((n) => <option key={n} value={n}>{n.toLocaleString('fr-FR')}</option>)}
                        </select>
                    </label>
                )} />}
        </div>
    );
}
