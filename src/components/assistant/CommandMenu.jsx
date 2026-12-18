import { Fragment, useEffect, useRef } from 'react';

/** Menu flottant (skills « / » ou sources « @ »). items : [{ id, label, description, icon, group }] */
export default function CommandMenu({ title, items, active, onSelect, onHover, empty }) {
    const ref = useRef(null);
    useEffect(() => { ref.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }); }, [active]);
    let lastGroup = null;
    return (
        <div className="ai-menu" role="listbox" aria-label={title} ref={ref}>
            <div className="ai-menu-title">{title}</div>
            {items.length === 0 && <div className="ai-menu-empty">{empty}</div>}
            {items.map((it, i) => {
                const head = it.group !== lastGroup ? it.group : null;
                lastGroup = it.group;
                return (
                    <Fragment key={it.id}>
                        {head && <div className="ai-menu-group">{head}</div>}
                        <button type="button" role="option" aria-selected={i === active} className="ai-menu-item"
                            onMouseDown={(e) => { e.preventDefault(); onSelect(it); }} onMouseEnter={() => onHover(i)}>
                            <i className={`bi bi-${it.icon}`} style={it.color ? { color: it.color } : undefined} aria-hidden="true" />
                            <span><b>{it.label}</b>{it.description && <small>{it.description}</small>}</span>
                        </button>
                    </Fragment>
                );
            })}
        </div>
    );
}
