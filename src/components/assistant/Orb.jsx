import { useId } from 'react';

/** variant : 'jarvis' (anneaux animés) | 'sobre' (orbe discret). state : 'idle' | 'thinking' | 'streaming'. */
export default function Orb({ variant = 'jarvis', state = 'idle', size = 120 }) {
    const id = `orb${useId().replace(/:/g, '')}`;

    return (
        <svg className={`orb is-${state}`} viewBox="0 0 200 200" width={size} height={size} aria-hidden="true">
            <defs>
                <radialGradient id={id}>
                    <stop offset="0" stopColor="#f5f3ff" /><stop offset=".3" stopColor="#a78bfa" /><stop offset="1" stopColor="#5b21b6" stopOpacity="0" />
                </radialGradient>
            </defs>
            <circle className="ring r1" cx="100" cy="100" r="96" strokeDasharray="1 7" />
            <g className="ring r2"><circle cx="100" cy="100" r="82" strokeDasharray="70 18 16 18" /></g>
            <g className="ring r3"><circle cx="100" cy="100" r="66" strokeDasharray="150 40" /><circle className="dot" cx="100" cy="34" r="4" /></g>
            <circle className="ring r4" cx="100" cy="100" r="50" strokeDasharray="3 5" />
            <circle className="core" cx="100" cy="100" r="40" fill={`url(#${id})`} />
        </svg>
    );
}

/** Décor de fond : grille, balayage radar et coins HUD (jarvis) ou halo discret (sobre). */
export function Backdrop() {
    return (
        <div className="ai-backdrop" aria-hidden="true">
            <span className="bd-grid" /><span className="bd-sweep" /><span className="bd-scan" />
            <span className="bd-corner tl" /><span className="bd-corner tr" /><span className="bd-corner bl" /><span className="bd-corner br" />
        </div>
    );
}
