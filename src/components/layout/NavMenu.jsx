import { Link, useLocation } from 'react-router';
import { useLastVisited } from '../../lib/lastVisited';

const ITEMS = [
    { to: '/data', icon: 'database', label: 'Données' },
    { to: '/sql', icon: 'file-earmark-code', label: 'Fichiers SQL' },
    { to: '/terminal', icon: 'terminal', label: 'Terminal' },
    { to: '/assistant', icon: 'stars', label: 'Assistant' },
    { to: '/notes', icon: 'filetype-md', label: 'Notion' },
    { to: '/scholar', icon: 'mortarboard', label: 'Scholar' },
    { to: '/dashboard', icon: 'bar-chart-fill', label: 'Dashboard' },
];

export default function NavMenu() {
    const { pathname } = useLocation();
    const visits = useLastVisited();
    return (
        <nav className="side nav" aria-label="Navigation principale">
            <div className="side-inner">
                {ITEMS.map((i) => {
                    const active = pathname === i.to || pathname.startsWith(`${i.to}/`);
                    const home = active && pathname !== i.to; // déjà dans une page de la section : l'onglet ramène à son accueil
                    const to = home ? i.to : visits[i.to.slice(1)] ?? i.to; // sinon il rouvre la dernière page visitée
                    return (
                        <Link key={i.to} to={to} aria-current={active ? 'page' : undefined} className={`nav-link${active ? ' active' : ''}`}>
                            <i className={`bi bi-${i.icon}`} aria-hidden="true" /><span>{i.label}</span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}