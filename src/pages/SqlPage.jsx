import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import SqlEditorForm from '../components/sql/SqlEditorForm';
import DataTable from '../components/data/DataTable';
import EmptyState from '../components/ui/EmptyState';
import useFetch from '../hooks/useFetch';
import { useRef } from 'react';
import { COLUMNS, CONNECTORS, ROWS, SQL_FILES } from '../mock';

import CreateSqlFileModal from '../components/sql/CreateSqlFileModal';
import useCreateSqlFile from '../hooks/useCreateSqlFile';

const DEFAULT_SQL = "SELECT *\nFROM clients\nWHERE statut = 'actif'\nLIMIT 100;";

const API = 'http://127.0.0.1:8000';
const fileUrl = (f) => `${API}/sql-files/${encodeURIComponent(f)}`;

export default function SqlPage() {
    const { file } = useParams();
    const [sql, setSql] = useState('');
    const [saved, setSaved] = useState('');
    const [results, setResults] = useState(null);
    const [tab, setTab] = useState(0);
    const [connectorId, setConnectorId] = useState(CONNECTORS[0].id); // ← ton connecteur actif

    const { data, error: loadError } = useFetch(file ? fileUrl(file) : null);
    const { execute: put, loading: saving } = useFetch(null, { method: 'PUT' });
    const { execute: run, loading: running, error: runError } = useFetch(`${API}/sql/execute`, { method: 'POST' });

    const [saveAs, setSaveAs] = useState(false);
    const createFile = useCreateSqlFile();

    const ready = !file || data?.name === file; // évite d'afficher l'ancien fichier pendant le chargement
    useEffect(() => {
        if (!file) { setSql(''); setSaved(''); }
        else if (data?.name === file) { setSql(data.content); setSaved(data.content); }
        setResults(null); setTab(0);
    }, [file, data]);

    const dirty = !!file && ready && sql !== saved;
    const save = async () => {
        const content = sql;
        const { error } = await put({ url: fileUrl(file), body: { content } });
        if (!error) setSaved(content);
    };

    // Enregistrement automatique 800 ms après la dernière frappe
    useEffect(() => {
        if (!dirty) return;
        const t = setTimeout(save, 800);
        return () => clearTimeout(t);
    }, [sql, saved, file]); // eslint-disable-line react-hooks/exhaustive-deps

    // Au changement de fichier ou à la sortie de la page : on enregistre ce qui est en attente
    const draft = useRef({ sql, saved });
    draft.current = { sql, saved };
    useEffect(() => () => {
        const { sql: s, saved: v } = draft.current;
        if (file && s !== v) put({ url: fileUrl(file), body: { content: s } });
    }, [file]); // eslint-disable-line react-hooks/exhaustive-deps

    const execute = async () => {
        const { data: out } = await run({ body: { sql, connector_id: connectorId } }); // texte de l'éditeur
        if (out) { setResults(out.results); setTab(0); }
    };

    if (file && loadError) return <EmptyState icon="file-earmark-x" title="Fichier introuvable" text={loadError.message} />;
    const current = results?.[tab];

    return (
        <div className="page-fill">
            <SqlEditorForm title={file ?? 'Nouvelle requête'} dirty={dirty} saving={saving}
                value={sql} onChange={setSql} onSave={file ? save : undefined}
                connectors={CONNECTORS} connectorId={connectorId} onConnectorChange={setConnectorId}
                running={running} onSubmit={execute} onSaveAs={!file ? () => setSaveAs(true) : undefined} />

            <div className="sql-result">
                {runError && <EmptyState icon="exclamation-triangle" title="Exécution impossible" text={runError.message} />}
                {results?.length > 1 && (
                    <div className="segmented" role="tablist" style={{ width: 'fit-content', marginBottom: 12 }}>
                        {results.map((r, i) => (
                            <button key={i} role="tab" aria-selected={i === tab} onClick={() => setTab(i)}>Requête {i + 1}{r.error ? ' (erreur)' : ''}</button>
                        ))}
                    </div>
                )}
                {current?.error && <EmptyState icon="exclamation-triangle" title="Erreur SQL" text={current.error} />}
                {current?.columns && (
                    <DataTable key={tab} columns={current.columns} rows={current.rows}
                        toolbarExtra={<span className="sql-status">{current.truncated && 'Limité à 1000 lignes · '}{current.ms} ms</span>} />
                )}
                {current && !current.columns && !current.error && (
                    <EmptyState icon="check-circle" title="Instruction exécutée" text={`${current.rowcount} ligne(s) affectée(s) · ${current.ms} ms`} />
                )}
                {!results && !runError && <EmptyState icon="play-circle" title="Aucun résultat" text="Exécutez la requête (Ctrl + Entrée) pour afficher ses résultats ici." />}
              </div>
              <CreateSqlFileModal open={saveAs} onClose={() => setSaveAs(false)} title="Enregistrer la requête" submitLabel="Enregistrer"
                  onCreate={(name) => createFile(name, sql)} />
        </div>
    );
}