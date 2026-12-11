import { useEffect, useRef, useState } from 'react';
import { Terminal as XTerm } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';

const WS_URL = 'ws://127.0.0.1:8000/terminal'; // wss:// si ton API est en https

const THEME = {
    background: '#060608', foreground: '#e4e2f0', cursor: '#a78bfa', cursorAccent: '#060608',
    selectionBackground: 'rgba(139, 92, 246, .35)',
    black: '#1b1b24', red: '#f87171', green: '#34d399', yellow: '#fbbf24',
    blue: '#818cf8', magenta: '#c084fc', cyan: '#22d3ee', white: '#e4e2f0',
    brightBlack: '#6c6b80', brightRed: '#fca5a5', brightGreen: '#6ee7b7', brightYellow: '#fde68a',
    brightBlue: '#a5b4fc', brightMagenta: '#d8b4fe', brightCyan: '#67e8f9', brightWhite: '#ffffff',
};

/** Terminal relié au websocket FastAPI (pty). Une connexion = un shell. */
export default function Terminal({ url = WS_URL, autoFocus = false }) {
    const host = useRef(null);
    const [status, setStatus] = useState('connecting'); // connecting | open | closed
    const [attempt, setAttempt] = useState(0);          // incrémenté pour ouvrir une nouvelle session

    useEffect(() => {
        let disposed = false;
        let teardown = () => {};

        (async () => {
            // xterm mesure la police à l'ouverture : on attend qu'elle soit chargée
            try { await document.fonts.load('13px "JetBrains Mono"'); } catch {}
            if (disposed || !host.current) return;

            const bg = getComputedStyle(host.current).getPropertyValue('--term-bg').trim() || '#060608';
            const term = new XTerm({
                fontFamily: '"JetBrains Mono", ui-monospace, monospace',
                fontSize: 13, lineHeight: 1.25, cursorBlink: true, scrollback: 5000,
                theme: { ...THEME, background: bg, cursorAccent: bg },
            });

            const fit = new FitAddon();
            term.loadAddon(fit);
            term.open(host.current);
            fit.fit();
            if (autoFocus) term.focus();

            setStatus('connecting');
            const ws = new WebSocket(url);
            ws.binaryType = 'arraybuffer'; // le serveur envoie des octets (send_bytes)
            const send = (msg) => { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg)); };
            const sendSize = () => send({ type: 'resize', rows: term.rows, cols: term.cols });

            ws.onopen = () => { setStatus('open'); fit.fit(); sendSize(); };
            ws.onmessage = (e) => term.write(typeof e.data === 'string' ? e.data : new Uint8Array(e.data));
            ws.onclose = () => {
                if (disposed) return;
                setStatus('closed');
                term.write('\r\n\x1b[90m[session terminée]\x1b[0m\r\n');
            };

            // Navigateur → shell : toujours via { type: 'input' } pour éviter toute ambiguïté avec le texte brut
            const onData = term.onData((data) => send({ type: 'input', data }));
            const onResize = term.onResize(sendSize);

            // Ctrl+Maj+C / Ctrl+Maj+V pour copier / coller (Ctrl+C reste le SIGINT du shell)
            term.attachCustomKeyEventHandler((ev) => {
                if (ev.type !== 'keydown' || !ev.ctrlKey || !ev.shiftKey) return true;
                if (ev.code === 'KeyC') { ev.preventDefault(); navigator.clipboard?.writeText(term.getSelection()); return false; }
                if (ev.code === 'KeyV') { ev.preventDefault(); navigator.clipboard?.readText().then((t) => term.paste(t)); return false; }
                return true;
            });

            // Redimensionnement du dock, de la fenêtre, ouverture/fermeture des panneaux…
            let raf = 0;
            const ro = new ResizeObserver(() => {
                cancelAnimationFrame(raf);
                raf = requestAnimationFrame(() => { if (host.current?.clientHeight > 0) fit.fit(); });
            });
            ro.observe(host.current);

            teardown = () => {
                cancelAnimationFrame(raf);
                ro.disconnect(); onData.dispose(); onResize.dispose();
                ws.close(); term.dispose();
            };
        })();

        return () => { disposed = true; teardown(); };
    }, [url, attempt, autoFocus]);

    return (
        <div className="term">
            <div className="xterm-host" ref={host} />
            {status !== 'open' && (
                <div className="term-status">
                    {status === 'connecting'
                      ? <><span className="spinner" />Connexion au terminal…</>
                      : <button type="button" className="btn" onClick={() => setAttempt((a) => a + 1)}><i className="bi bi-arrow-clockwise" aria-hidden="true" />Nouvelle session</button>}
                </div>
            )}
        </div>
    );
}
