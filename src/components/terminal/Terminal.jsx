import { useEffect, useRef } from 'react';
import { attachTerminal, restartTerminal, useTerminalStatus } from '../../lib/terminalSession';

/** Affiche la session du terminal (websocket FastAPI, pty). Démonter ce composant ne l'arrête pas : voir terminalSession. */
export default function Terminal({ autoFocus = false }) {
    const host = useRef(null);
    const status = useTerminalStatus();

    useEffect(() => attachTerminal(host.current, { focus: autoFocus }), [autoFocus]);

    return (
        <div className="term">
            <div className="xterm-host" ref={host} />
            {status !== 'open' && (
                <div className="term-status">
                    {status === 'connecting'
                      ? <><span className="spinner" />Connexion au terminal…</>
                      : <button type="button" className="btn" onClick={restartTerminal}><i className="bi bi-arrow-clockwise" aria-hidden="true" />Nouvelle session</button>}
                </div>
            )}
        </div>
    );
}
