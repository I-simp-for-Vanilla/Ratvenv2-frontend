import { useSyncExternalStore } from 'react';
import { Terminal as XTerm } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';

/**
 * Session unique du terminal, partagée par le dock et la page Terminal : elle vit en dehors des composants, donc le shell,
 * son dossier courant et son affichage survivent à la navigation. Elle s'arrête quand on recharge ou ferme Ratven.
 */
const WS_URL = 'ws://127.0.0.1:8000/terminal'; // wss:// si ton API est en https

const THEME = {
    background: '#060608', foreground: '#e4e2f0', cursor: '#a78bfa', cursorAccent: '#060608',
    selectionBackground: 'rgba(139, 92, 246, .35)',
    black: '#1b1b24', red: '#f87171', green: '#34d399', yellow: '#fbbf24',
    blue: '#818cf8', magenta: '#c084fc', cyan: '#22d3ee', white: '#e4e2f0',
    brightBlack: '#6c6b80', brightRed: '#fca5a5', brightGreen: '#6ee7b7', brightYellow: '#fde68a',
    brightBlue: '#a5b4fc', brightMagenta: '#d8b4fe', brightCyan: '#67e8f9', brightWhite: '#ffffff',
};

let el = null;   // élément qui contient xterm, déplacé d'un hôte à l'autre
let term = null;
let fit = null;
let ws = null;

let status = 'connecting'; // connecting | open | closed
const listeners = new Set();
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
const setStatus = (s) => { status = s; listeners.forEach((l) => l()); };
export const useTerminalStatus = () => useSyncExternalStore(subscribe, () => status);

const send = (msg) => { if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg)); };
const sendSize = () => send({ type: 'resize', rows: term.rows, cols: term.cols });

/** Ajuste le terminal à la place disponible (sans effet s'il n'est pas affiché). */
const fitTerminal = () => { if (term && el.isConnected && el.clientHeight > 0) fit.fit(); };

function connect() {
    setStatus('connecting');
    ws = new WebSocket(WS_URL); // une connexion = un shell
    ws.binaryType = 'arraybuffer'; // le serveur envoie des octets (send_bytes)
    ws.onopen = () => { setStatus('open'); fitTerminal(); sendSize(); };
    ws.onmessage = (e) => term.write(typeof e.data === 'string' ? e.data : new Uint8Array(e.data));
    ws.onclose = () => {
        setStatus('closed');
        term.write('\r\n\x1b[90m[session terminée]\x1b[0m\r\n');
    };
}

/** Relance un shell après la fin du précédent. */
export function restartTerminal() {
    if (status !== 'closed') return;
    term.reset();
    connect();
    term.focus();
}

function create() {
    term = new XTerm({ fontFamily: '"JetBrains Mono", ui-monospace, monospace', fontSize: 13, lineHeight: 1.25, cursorBlink: true, scrollback: 5000, theme: THEME });
    fit = new FitAddon();
    term.loadAddon(fit);
    term.open(el);

    // Navigateur → shell : toujours via { type: 'input' } pour éviter toute ambiguïté avec le texte brut
    term.onData((data) => send({ type: 'input', data }));
    term.onResize(sendSize);

    // Ctrl+Maj+C / Ctrl+Maj+V pour copier / coller (Ctrl+C reste le SIGINT du shell)
    term.attachCustomKeyEventHandler((ev) => {
        if (ev.type !== 'keydown' || !ev.ctrlKey || !ev.shiftKey) return true;
        if (ev.code === 'KeyC') { ev.preventDefault(); navigator.clipboard?.writeText(term.getSelection()); return false; }
        if (ev.code === 'KeyV') { ev.preventDefault(); navigator.clipboard?.readText().then((t) => term.paste(t)); return false; }
        return true;
    });
}

/** Affiche la session dans `host` (et la crée la première fois). Renvoie la fonction qui la retire, sans l'arrêter. */
export function attachTerminal(host, { focus = false } = {}) {
    if (!el) { el = document.createElement('div'); el.style.height = '100%'; }
    host.append(el);

    let raf = 0;
    const observer = new ResizeObserver(() => { // dock, fenêtre, panneaux…
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(fitTerminal);
    });

    let attached = true;
    (async () => {
        // xterm mesure la police à l'ouverture : on attend qu'elle soit chargée
        if (!term) { try { await document.fonts.load('13px "JetBrains Mono"'); } catch {} }
        if (!attached) return;
        const isNew = !term;
        if (isNew) create();
        const bg = getComputedStyle(host).getPropertyValue('--term-bg').trim() || THEME.background; // dépend du thème clair / sombre
        term.options.theme = { ...THEME, background: bg, cursorAccent: bg };
        fitTerminal();
        if (isNew) connect();
        observer.observe(host);
        if (focus) term.focus();
    })();

    return () => {
        attached = false;
        cancelAnimationFrame(raf);
        observer.disconnect();
        if (el.parentElement === host) el.remove();
    };
}
