import { useEffect, useState } from 'react';
import IconButton from './IconButton';
import Notice from './Notice';
import { hostOf } from '../../lib/url';

/** Affiche une page externe dans un iframe, avec barre d'outils (retour, copier, ouvrir dans un onglet). */
export default function FrameViewer({ src, title, onBack }) {
    const [loaded, setLoaded] = useState(false);
    const [hint, setHint] = useState(false);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        setLoaded(false); setHint(false);
        const t = setTimeout(() => setHint(true), 5000);
        return () => clearTimeout(t);
    }, [src]);

    const copy = () => navigator.clipboard?.writeText(src).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); });

    return (
        <section className="frame card">
            <div className="frame-bar">
                <IconButton icon="arrow-left" label="Retour aux résultats" onClick={onBack} />
                <div className="frame-title">
                    <b>{title || hostOf(src)}</b>
                    <small className="mono muted">{hostOf(src)}</small>
                </div>
                <IconButton icon={copied ? 'check2' : 'link-45deg'} label="Copier le lien" onClick={copy} />
                <a className="btn" href={src} target="_blank" rel="noopener noreferrer"><i className="bi bi-box-arrow-up-right" aria-hidden="true" />Ouvrir dans un onglet</a>
            </div>
            {hint && <Notice>Certains sites refusent d’être affichés dans une autre page. Si le cadre reste vide, ouvrez l’article dans un nouvel onglet.</Notice>}
            <div className="frame-body">
                {!loaded && <div className="frame-loading"><span className="spinner" />Chargement de l’article…</div>}
                <iframe key={src} src={src} title={title || 'Article'} onLoad={() => setLoaded(true)}
                    sandbox="allow-scripts allow-same-origin allow-popups allow-forms" referrerPolicy="no-referrer" />
            </div>
        </section>
    );
}
