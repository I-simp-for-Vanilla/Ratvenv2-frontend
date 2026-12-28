import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import CommandMenu from './CommandMenu';

const TRIGGER = /(^|\s)([/@])([^\s/@]*)$/; // « / » ou « @ » en début de mot, juste avant le curseur
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const srcIcon = (s) => (s.type === 'table' ? 'table' : 'file-earmark-text');

/**
 * Zone de saisie : « / » ouvre les skills, « @ » les sources. Les choix deviennent des pastilles.
 * onSend({ text, skills, sources }) ; ref.fill({ text, skill }) pré-remplit (suggestions).
 */
const Composer = forwardRef(function Composer({ skills, sources, busy, onSend, onStop }, ref) {
    const [text, setText] = useState('');
    const [chosen, setChosen] = useState([]); // skills choisis
    const [picked, setPicked] = useState([]);
    const [caret, setCaret] = useState(0);
    const [active, setActive] = useState(0);
    const [dismissed, setDismissed] = useState(false);
    const area = useRef(null);
    const nextCaret = useRef(null);

    useImperativeHandle(ref, () => ({
        fill: ({ text: t = '', skill: id = null }) => {
            nextCaret.current = t.length;
            setText(t);
            setChosen(skills.filter((s) => s.id === id));
        },
    }));

    const raw = TRIGGER.exec(text.slice(0, caret));
    const trig = raw && !dismissed ? { char: raw[2], query: norm(raw[3]), start: caret - raw[3].length - 1 } : null;

    const items = useMemo(() => {
        if (!trig) return [];
        if (trig.char === '/') {
            return skills
            .filter((s) => !chosen.some((c) => c.id === s.id) && norm(`${s.id} ${s.label}`).includes(trig.query))
            .map((s) => ({ ...s, group: 'Skills' }));
        }
        return sources
            .filter((s) => !picked.some((p) => p.id === s.id) && norm(s.label).includes(trig.query))
            .map((s) => ({ ...s, group: s.type === 'table' ? 'Tables SQL' : 'Fichiers', icon: srcIcon(s), description: s.meta }));
    }, [trig?.char, trig?.query, skills, sources, picked, chosen]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => { setActive(0); setDismissed(false); }, [raw?.[2], raw?.[3]]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => {
        const el = area.current;
        if (el) { el.style.height = 'auto'; el.style.height = `${Math.min(el.scrollHeight, 200)}px`; }
    }, [text]);
    useLayoutEffect(() => {
        if (nextCaret.current == null || !area.current) return;
        area.current.focus();
        area.current.setSelectionRange(nextCaret.current, nextCaret.current);
        setCaret(nextCaret.current);
        nextCaret.current = null;
    }, [text]);

    const choose = (item) => {
        if (!item || !trig) return;
        nextCaret.current = trig.start;
        setText(text.slice(0, trig.start) + text.slice(caret)); // retire « /xx » ou « @xx » du texte
        trig.char === '/' ? setChosen((c) => [...c, item]) : setPicked((p) => [...p, item]);
    };

    const insert = (char) => { // boutons « / » et « @ » (utiles sans clavier)
        const pos = area.current?.selectionStart ?? text.length;
        const lead = pos > 0 && !/\s/.test(text[pos - 1]) ? ' ' : '';
        nextCaret.current = pos + lead.length + 1;
        setText(text.slice(0, pos) + lead + char + text.slice(pos));
    };

    const submit = () => {
        const t = text.trim();
        if (!t || busy) return;
        onSend({ text: t, skills: chosen, sources: picked });
        setText(''); setChosen([]);
    };

    const onKeyDown = (e) => {
        if (trig) {
            if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && items.length) {
                e.preventDefault();
                return setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length);
            }
            if ((e.key === 'Enter' || e.key === 'Tab') && items.length) { e.preventDefault(); return choose(items[active]); }
            if (e.key === 'Escape') { e.preventDefault(); return setDismissed(true); }
        }
        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); }
        else if (e.key === 'Backspace' && !text) (picked.length ? setPicked((p) => p.slice(0, -1)) : setChosen((c) => c.slice(0, -1)));
    };

    return (
        <form className="ai-composer" onSubmit={(e) => { e.preventDefault(); submit(); }}>
            <div className="ai-box-wrap">
                {trig && (
                    <CommandMenu title={trig.char === '/' ? 'Skills' : 'Sources de données'} items={items} active={active} onSelect={choose} onHover={setActive}
                        empty={trig.char === '/' ? 'Aucun skill ne correspond.' : 'Aucune source ne correspond.'} />
                )}
                <div className="ai-box">
                    {(chosen.length > 0 || picked.length > 0) && (
                        <div className="ai-chips">
                            {chosen.map((sk) => (
                                <span key={sk.id} className="ai-chip skill"><i className={`bi bi-${sk.icon}`} aria-hidden="true" />/{sk.id}
                                    <button type="button" aria-label={`Retirer le skill ${sk.id}`} onClick={() => setChosen((c) => c.filter((x) => x.id !== sk.id))}><i className="bi bi-x" /></button></span>
                            ))}
                            {picked.map((s) => (
                                <span key={s.id} className="ai-chip src"><i className={`bi bi-${srcIcon(s)}`} aria-hidden="true" />{s.label}
                                    <button type="button" aria-label={`Retirer ${s.label}`} onClick={() => setPicked((p) => p.filter((x) => x.id !== s.id))}><i className="bi bi-x" /></button></span>
                            ))}
                        </div>
                    )}
                    <div className="ai-input-row">
                        <textarea ref={area} className="ai-input" rows={1} value={text} aria-label="Votre question"
                            placeholder="Posez une question…   « / » pour un skill, « @ » pour une source"
                            onChange={(e) => { setText(e.target.value); setCaret(e.target.selectionStart); }}
                            onSelect={(e) => setCaret(e.target.selectionStart)} onKeyDown={onKeyDown} />
                        <button type="button" className="ai-tool" aria-label="Choisir un skill" title="Skills" onClick={() => insert('/')}>/</button>
                        <button type="button" className="ai-tool" aria-label="Choisir une source" title="Sources" onClick={() => insert('@')}>@</button>
                        <button type={busy ? 'button' : 'submit'} className="ai-send" onClick={busy ? onStop : undefined}
                            disabled={!busy && !text.trim()} aria-label={busy ? 'Arrêter' : 'Envoyer'}>
                            <i className={`bi bi-${busy ? 'stop-fill' : 'arrow-up'}`} aria-hidden="true" />
                        </button>
                    </div>
                </div>
            </div>
            <div className="ai-hints">
                <span><kbd>↵</kbd> envoyer</span><span><kbd>Maj</kbd> + <kbd>↵</kbd> nouvelle ligne</span><span><kbd>↑</kbd><kbd>↓</kbd> naviguer dans les menus</span>
            </div>
        </form>
    );
});
export default Composer;
