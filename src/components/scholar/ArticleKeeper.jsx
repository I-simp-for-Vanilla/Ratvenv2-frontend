import { useEffect, useRef } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import FrameViewer from '../ui/FrameViewer';
import { lastScholarResults } from '../../lib/lastVisited';
import { isHttpUrl } from '../../lib/url';

/**
 * Affiche l'article Scholar et le garde chargé, masqué, quand on change de page : on y retrouve sa position de lecture.
 * Toujours monté dans Shell, car démonter ou déplacer un iframe le recharge. Un seul article est gardé, le dernier ouvert.
 */
export default function ArticleKeeper() {
    const { pathname } = useLocation();
    const [sp] = useSearchParams();
    const navigate = useNavigate();
    const url = sp.get('url');
    const visible = pathname === '/scholar/article' && isHttpUrl(url);

    const article = useRef(null);
    if (visible) article.current = { url, title: sp.get('title') };

    // Masqué, le cadre garde sa taille : un changement de largeur referait la mise en page et décalerait la lecture.
    const box = useRef(null);
    const size = useRef(null);
    useEffect(() => {
        if (!visible) return;
        const observer = new ResizeObserver(() => { size.current = { width: box.current.offsetWidth, height: box.current.offsetHeight }; });
        observer.observe(box.current);
        return () => observer.disconnect();
    }, [visible]);

    if (!article.current) return null;
    return (
        <div ref={box} className="page-fill" style={{ paddingBottom: 16, ...(visible ? {} : { position: 'fixed', top: 0, left: 0, visibility: 'hidden', pointerEvents: 'none', ...size.current }) }}>
            <FrameViewer src={article.current.url} title={article.current.title} onBack={() => navigate(lastScholarResults())} />
        </div>
    );
}
