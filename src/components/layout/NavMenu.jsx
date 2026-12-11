import { NavLink, useLocation } from 'react-router';
import { useScholarEntryPath } from '../../lib/scholarStore';

const ITEMS = [
    { to: '/data', icon: 'database', label: 'Données' },
    { to: '/sql', icon: 'file-earmark-code', label: 'Fichiers SQL' },
    { to: '/terminal', icon: 'terminal', label: 'Terminal' },
    { to: '/assistant', icon: 'stars', label: 'Assistant' },
    { to: '/doc', icon: 'filetype-md', label: 'Documentation' },
    { to: '/scholar', icon: 'mortarboard', label: 'Scholar' },
    { to: '/dashboard', icon: 'bar-chart-fill', label: 'Dashboard' },
];

export default function NavMenu() {
    const { pathname } = useLocation();
    const scholarPath = useScholarEntryPath(); // dernière page Scholar visitée (ou /scholar)
    return (
        <nav className="side nav" aria-label="Navigation principale">
            <div className="side-inner">
                {ITEMS.map((i) => {
                    const active = pathname === i.to || pathname.startsWith(`${i.to}/`);
                    return (
                        <NavLink key={i.to} to={i.restore ? scholarPath : i.to} className={`nav-link${active ? ' active' : ''}`}>
                            <i className={`bi bi-${i.icon}`} aria-hidden="true" /><span>{i.label}</span>
                        </NavLink>
                    );
                })}
            </div>
        </nav>
    );
}