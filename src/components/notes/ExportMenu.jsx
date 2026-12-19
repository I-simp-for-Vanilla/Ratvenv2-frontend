import { useState } from 'react';
import Dropdown, { MenuItem } from '../ui/Dropdown';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { buildTex, compilePdf, downloadBlob, fileBase, openBlankTab, postToOverleaf } from '../../lib/exportNote';

/** Menu « Exporter » d'une note : .tex, projet Overleaf, PDF compilé en LaTeX. text = markdown de la note, name = chemin du fichier. */
export default function ExportMenu({ name, text }) {
  const [busy, setBusy] = useState(null);       // libellé de l'export en cours
  const [report, setReport] = useState(null);   // { title, message, warnings, log }
  const base = fileBase(name);

  const run = async (label, job) => {
    setBusy(label);
    try {
      const { tex, warnings } = await buildTex(text, { title: base });
      const done = await job(tex);
      if (warnings.length || done?.message) setReport({ title: 'Export terminé', message: done?.message, warnings });
    } catch (e) {
      setReport({ title: 'Échec de l’export', message: e.status === 501 ? e.message : 'Une erreur est survenue pendant l’export.', log: e.message, warnings: [] });
    } finally {
      setBusy(null);
    }
  };

  const toTex = () => run('LaTeX', (tex) => downloadBlob(new Blob([tex], { type: 'application/x-tex;charset=utf-8' }), `${base}.tex`));

  const toOverleaf = () => {
    const blank = openBlankTab(); // synchrone : sinon le navigateur bloque la fenêtre
    return run('Overleaf', (tex) => {
      if (!blank.win) { // fenêtres surgissantes bloquées : on télécharge le .tex à la place
        downloadBlob(new Blob([tex], { type: 'application/x-tex;charset=utf-8' }), `${base}.tex`);
        return { message: 'Le navigateur a bloqué l’ouverture d’Overleaf. Le fichier .tex a été téléchargé : importez-le dans un nouveau projet Overleaf, ou autorisez les fenêtres surgissantes pour ce site.' };
      }
      postToOverleaf(tex, base, blank.target);
    });
  };

  const toPdf = () => run('PDF', async (tex) => downloadBlob(await compilePdf(tex, base), `${base}.pdf`));

  return (
    <>
      <Dropdown trigger={({ toggle, open }) => (
        <button type="button" className="btn nt-export" aria-haspopup="menu" aria-expanded={open} onClick={toggle} disabled={!!busy || !name}>
          <i className={`bi bi-${busy ? 'hourglass-split' : 'box-arrow-up'}`} aria-hidden="true" />
          <span>{busy ? `Export ${busy}…` : 'Exporter'}</span>
          {!busy && <i className="bi bi-chevron-down" aria-hidden="true" style={{ fontSize: 11 }} />}
        </button>
      )}>
        {(close) => (
          <>
            <MenuItem icon="filetype-tex" onClick={() => { close(); toTex(); }}>LaTeX (.tex)</MenuItem>
            <MenuItem icon="box-arrow-up-right" onClick={() => { close(); toOverleaf(); }}>Ouvrir dans Overleaf</MenuItem>
            <MenuItem icon="file-earmark-pdf" onClick={() => { close(); toPdf(); }}>PDF (compilé en LaTeX)</MenuItem>
          </>
        )}
      </Dropdown>

      <Modal open={!!report} title={report?.title ?? ''} onClose={() => setReport(null)} width={560}
        footer={<Button variant="primary" onClick={() => setReport(null)}>Fermer</Button>}>
        {report?.message && <p>{report.message}</p>}
        {report?.warnings?.length > 0 && (
          <>
            <p className="muted">Points d’attention :</p>
            <ul className="ex-warn">{report.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
          </>
        )}
        {report?.log && <pre className="ex-log" aria-label="Détail de l’erreur">{report.log}</pre>}
      </Modal>
    </>
  );
}
