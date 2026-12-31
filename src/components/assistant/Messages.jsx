import { useEffect, useRef } from 'react';
import Markdown, { CopyButton } from './Markdown';
import Orb from './Orb';

function UserMessage({ m }) {
    const skills = m.skills ?? (m.skill ? [m.skill] : []); // anciennes conversations : un seul skill
    return (
        <div className="ai-msg user">
            <div className="ai-bubble">
                {(skills.length > 0 || m.sources.length > 0) && (
                    <div className="ai-chips used">
                        {skills.map((s) => <span key={s.id} className="ai-chip skill">/{s.id}</span>)}
                        {m.sources.map((s) => <span key={s.id} className="ai-chip src"><i className={`bi bi-${s.type === 'table' ? 'table' : 'file-earmark-text'}`} />{s.label}</span>)}
                    </div>
                )}
                {m.text}
            </div>
        </div>
    );
}

function AssistantMessage({ m, variant }) {
    return (
        <div className="ai-msg bot">
            <span className="ai-avatar"><Orb variant={variant} size={30} state={m.pending ? 'thinking' : 'idle'} /></span>
            <div className="ai-body">
                {m.pending && !m.text
                  ? <span className="ai-thinking"><span className="typing"><span /><span /><span /></span>Analyse en cours…</span>
                  : <Markdown streaming={m.pending}>{m.text}</Markdown>}
                {!m.pending && m.text && <div className="ai-actions"><CopyButton text={m.text} label="Copier la réponse" /></div>}
            </div>
        </div>
    );
}

export function MessageList({ messages, variant }) {
    const end = useRef(null);
    const shown = useRef(messages);
    // Nouveau message ou suite de la réponse : on descend. À l'ouverture, c'est useScrollMemory (AssistantPage) qui place la conversation.
    useEffect(() => {
        if (shown.current === messages) return;
        shown.current = messages;
        end.current?.scrollIntoView({ block: 'end' });
    }, [messages]);
    return (
        <div className="ai-messages" aria-live="polite">
            {messages.map((m) => (m.role === 'user' ? <UserMessage key={m.id} m={m} /> : <AssistantMessage key={m.id} m={m} variant={variant} />))}
            <div ref={end} />
        </div>
    );
}

export function PromptSuggestions({ items, onPick }) {
    return (
        <div className="ai-suggest">
            {items.map((s, i) => (
                <button key={s.title} type="button" className="ai-suggest-card" style={{ '--i': i }} onClick={() => onPick(s)}>
                    <i className={`bi bi-${s.icon}`} aria-hidden="true" /><b>{s.title}</b><span>{s.prompt}</span>
                </button>
            ))}
        </div>
    );
}
