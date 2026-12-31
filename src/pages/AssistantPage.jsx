import { useEffect, useRef, useState } from 'react';
import Composer from '../components/assistant/Composer';
import Orb, { Backdrop } from '../components/assistant/Orb';
import { MessageList, PromptSuggestions } from '../components/assistant/Messages';
import IconButton from '../components/ui/IconButton';
import { SKILLS, SUGGESTIONS, askAssistant, loadSources } from '../lib/assistant';

import { useNavigate, useParams } from 'react-router';
import { addMessages, createConversation, newId, patchMessage, useConversation } from '../lib/conversationStore';
import useFetch from '../hooks/useFetch';
import { useScrollMemory } from '../lib/scrollMemory';

const DESIGNS = [{ id: 'jarvis', label: 'Jarvis' }, { id: 'sobre', label: 'Sobre' }];
const STATUS = { idle: 'En ligne', thinking: 'Analyse en cours…', streaming: 'Réponse en cours…' };
const COPY = {
    jarvis: { title: 'Bonjour. Je suis à votre écoute.', text: 'Interrogez vos tables et vos fichiers. Tapez « / » pour un skill, « @ » pour une source.' },
    sobre: { title: 'Que souhaitez-vous savoir ?', text: 'Interrogez vos tables et vos fichiers. Tapez « / » pour un skill, « @ » pour une source.' },
};

export default function AssistantPage() {
    const [design, setDesign] = useState(() => { try { return localStorage.getItem('ratven-ai-design') || 'jarvis'; } catch { return 'jarvis'; } });
    const { id } = useParams();
    const navigate = useNavigate();
    const conv = useConversation(id);
    const messages = conv?.messages ?? [];
    const streamConv = useRef(null); // conversation en cours de réponse
    const [status, setStatus] = useState('idle');
    const [sources, setSources] = useState([]);
    const [isFs, setIsFs] = useState(false);
    const root = useRef(null);
    const composer = useRef(null);
    const scroller = useScrollMemory(id ? `/assistant/${id}` : null, { toEnd: true });
    const abort = useRef(null);
    const fetched_data = useFetch(`http://127.0.0.1:8000/assistant/skill`)
    const SKILLS = fetched_data?.data

    useEffect(() => { loadSources().then(setSources); }, []);
    useEffect(() => {
        const h = () => setIsFs(document.fullscreenElement === root.current);
        document.addEventListener('fullscreenchange', h);
        return () => document.removeEventListener('fullscreenchange', h);
    }, []);
    useEffect(() => () => abort.current?.abort(), []);
    // Changer de conversation interrompt la réponse en cours (sauf à la création de la conversation courante)
    useEffect(() => { if (abort.current && streamConv.current !== id) abort.current.abort(); }, [id]);
    // Conversation introuvable (supprimée, lien périmé) : retour à une nouvelle conversation
    useEffect(() => { if (id && !conv) navigate('/assistant', { replace: true }); }, [id, conv, navigate]);

    const pickDesign = (id) => { setDesign(id); try { localStorage.setItem('ratven-ai-design', id); } catch {} };
    const toggleFullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : root.current?.requestFullscreen?.());

    const send = async ({ text, skills: usedSkills, sources: used }) => {
        const ctrl = new AbortController();
        // historique des échanges terminés de cette conversation (vide pour une nouvelle)
        const history = (conv?.messages ?? [])
        .filter((m) => !m.pending && m.text)
        .map((m) => ({ role: m.role, content: m.text }));
        abort.current = ctrl;
        let convId = id;
        if (!convId) {
            convId = createConversation(text);
            streamConv.current = convId;
            navigate(`/assistant/${convId}`, { replace: true });
        }
        streamConv.current = convId;
        const botId = newId();
        addMessages(convId, [{ id: newId(), role: 'user', text, skills: usedSkills, sources: used }, { id: botId, role: 'assistant', text: '', pending: true }]);
        setStatus('thinking');
        try {
            const history = messages.filter((m) => !m.pending && m.text).map((m) => ({ role: m.role, content: m.text }));
            for await (const chunk of askAssistant({ history, text, skills: usedSkills, sources: used, signal: ctrl.signal })) {
                setStatus('streaming');
                patchMessage(convId, botId, (m) => ({ text: m.text + chunk }));
            }
        } catch (e) {
            patchMessage(convId, botId, (m) => ({ text: `${m.text}\n\n> ⚠️ ${e.message}` }));
        } finally {
            patchMessage(convId, botId, () => ({ pending: false }), true);
            if (abort.current === ctrl) setStatus('idle');
        }
    };

    const empty = messages.length === 0;

    return (
        <div ref={root} className={`ai ai--${design} is-${status}${empty ? ' is-empty' : ''}`}>
            <Backdrop />
            <header className="ai-top">
                {!empty && <Orb variant={design} state={status} size={30} />}
                <span className="ai-status"><i className="dot" />{STATUS[status]}</span>
                <span className="spacer" />
                {!empty && <IconButton icon="plus-lg" label="Nouvelle conversation" onClick={() => navigate('/assistant')} />}
                <div className="segmented" role="tablist" aria-label="Design">
                    {DESIGNS.map((d) => <button key={d.id} role="tab" type="button" aria-selected={design === d.id} onClick={() => pickDesign(d.id)}>{d.label}</button>)}
                </div>
                <IconButton icon={isFs ? 'fullscreen-exit' : 'arrows-fullscreen'} label={isFs ? 'Quitter le plein écran' : 'Plein écran'} onClick={toggleFullscreen} />
            </header>

            <div ref={scroller} className="ai-scroll">
                <div className="ai-stage">
                    {empty ? (
                        <>
                            <div className="ai-hero">
                            <Orb variant={design} state={status} size={design === 'jarvis' ? 240 : 140} />
                                <h1><span className="ai-greet">{COPY[design].title}</span></h1>
                                <p>{COPY[design].text}</p>
                            </div>
                            <PromptSuggestions items={SUGGESTIONS} onPick={(s) => composer.current?.fill({ text: s.prompt, skill: s.skill })} />
                        </>
                    ) : <MessageList key={id} messages={messages} variant={design} />}
                </div>
            </div>

            <div className="ai-dockbar">
                <Composer ref={composer} skills={SKILLS} sources={sources} busy={status !== 'idle'} onSend={send} onStop={() => abort.current?.abort()} />
            </div>
        </div>
    );
}
