import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import NoteViewer from './NoteViewer';
import CommandMenu from '../assistant/CommandMenu';
import { BLOCKS } from '../../lib/mdBlocks';
import { bid, joinBlocks, parseBlocks, withTrailing } from '../../lib/mdDoc';
import { caretCoords } from '../../lib/caret';
import { DocContext, analyseDoc } from '../../lib/noteDoc';

const SLASH = /(^|\s)\/(?!\s)([^\n/]*)$/; // « / » en début de mot, suivi de la recherche (espaces permis : « bloc de code »)
const LIST = /^(\s*)(?:([-*+])|(\d+)\.)( \[[ xX]\])? (.*)$/;
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const plain = (s) => norm(s).replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim(); // sans ponctuation : « bloc de code sql » trouve « Bloc de code · SQL »
const kindOf = (t) => {
  const h = /^(#{1,4}) /.exec(t);
  return h ? `h${h[1].length}` : /^\s{0,3}(```|~~~)/.test(t) ? 'code' : t.startsWith('>') ? 'quote' : 'p';
};

// Les blocs affichés ne se redessinent que si leur texte change ; la table des matières et les citations se mettent à jour par le contexte.
const Rendered = memo(function Rendered({ text }) {
  return text.trim() ? <NoteViewer>{text}</NoteViewer> : <div className="blk-empty" />;
});

/** Zone de saisie d'UN bloc : invisible, de la même taille que le texte rendu. Gère le menu « / » et les raccourcis. */
export function BlockEditor({ text, caretAt, source, onChange, onSplit, onNav, onRemove, onLeave, onSave }) {
  const area = useRef(null);
  const nextSel = useRef(null);
  const [caret, setCaret] = useState(0);
  const [active, setActive] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [pos, setPos] = useState(null);

  const raw = SLASH.exec(text.slice(0, caret));
  const trig = raw && !dismissed ? { query: plain(raw[2]), start: caret - raw[2].length - 1 } : null;
  const atLineStart = trig ? /(^|\n)[ \t]*$/.test(text.slice(0, trig.start)) : false;
  const items = useMemo(() => (!trig ? [] : BLOCKS.filter((b) => (atLineStart || b.inline) && plain(`${b.label} ${b.keywords ?? ''}`).includes(trig.query))),
    [trig?.query, atLineStart]); // eslint-disable-line react-hooks/exhaustive-deps
  const open = !!trig && items.length > 0;

  useLayoutEffect(() => { // focus à l'ouverture du bloc
    if (source) return;
    const el = area.current;
    el.focus();
    const p = caretAt === 'start' ? 0 : typeof caretAt === 'number' ? caretAt : text.length;
    el.setSelectionRange(p, p);
    setCaret(p);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const fit = () => { const el = area.current; if (el) { el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px`; } };
  useLayoutEffect(fit, [text]);
  useEffect(() => { window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit); }, []);

  useLayoutEffect(() => { // restaure la sélection après une insertion
    if (!nextSel.current) return;
    const [a, b] = nextSel.current;
    nextSel.current = null;
    area.current.setSelectionRange(a, b);
    setCaret(b);
  }, [text]);

  useEffect(() => { setActive(0); setDismissed(false); }, [raw?.[2]]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => { // menu sous le curseur, ou au-dessus s'il manque de place
    if (!open) return;
    const el = area.current;
    const r = el.getBoundingClientRect();
    const c = caretCoords(el, trig.start);
    const left = Math.max(8, Math.min(r.left + c.left, window.innerWidth - 340));
    const y = r.top + c.top - el.scrollTop;
    const below = y + c.height + 6;
    setPos(window.innerHeight - below < 320 && y > 320 ? { left, bottom: window.innerHeight - y + 6 } : { left, top: below });
  }, [open, trig?.start]); // eslint-disable-line react-hooks/exhaustive-deps

  const apply = (next, a, b = a) => { nextSel.current = [a, b]; onChange(next); };

  const choose = (item) => {
    if (!item || !trig) return;
    const before = text.slice(0, trig.start);
    const prev = before.slice(0, before.lastIndexOf('\n') + 1);
    const lead = item.gap && prev && !prev.endsWith('\n\n') ? '\n' : '';
    const inserted = before + lead + item.text;
    if (item.after === 'block' && !source) return onSplit(inserted, text.slice(caret).replace(/^\n+/, '')); // ex. séparateur : on passe au bloc suivant
    const extra = item.after === 'block' ? '\n\n' : ''; // mode source : lignes vides après le séparateur
    const at = trig.start + lead.length + (item.cursor ?? item.text.length) + (item.cursor === undefined ? extra.length : 0);
    apply(inserted + extra + text.slice(caret), at, at + (item.select ?? 0));
  };

  const wrapSel = (pre, post = pre, ph = 'texte') => {
    const { selectionStart: s, selectionEnd: e } = area.current;
    const sel = text.slice(s, e) || ph;
    apply(text.slice(0, s) + pre + sel + post + text.slice(e), s + pre.length, s + pre.length + sel.length);
  };
  const link = () => {
    const { selectionStart: s, selectionEnd: e } = area.current;
    const sel = text.slice(s, e);
    const label = sel || 'texte';
    const from = sel ? s + label.length + 3 : s + 1;
    apply(`${text.slice(0, s)}[${label}](https://)${text.slice(e)}`, from, sel ? from + 8 : from + label.length);
  };

  const onKeyDown = (e) => {
    const el = area.current;
    if (open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        return setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length);
      }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); return choose(items[active]); }
      if (e.key === 'Escape') { e.preventDefault(); return setDismissed(true); }
    }
    const { selectionStart: s, selectionEnd: en } = el;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && !e.shiftKey) {
      const k = e.key.toLowerCase();
      if (k === 'enter') { // nouveau bloc en dessous, sans couper celui-ci (sortie d'un bloc de code, d'un tableau…)
        e.preventDefault();
        return source ? apply(`${text.slice(0, s)}\n\n${text.slice(en)}`, s + 2) : onSplit(text, '');
      }
      if (k === 'b') { e.preventDefault(); return wrapSel('**'); }
      if (k === 'i') { e.preventDefault(); return wrapSel('*'); }
      if (k === 'e') { e.preventDefault(); return wrapSel('`', '`', 'code'); }
      if (k === 'k') { e.preventDefault(); return link(); }
      if (k === 's') { e.preventDefault(); return onSave?.(); }
    }
    if (e.key === 'Escape' && !source) { e.preventDefault(); return onLeave(); }

    const lineStart = text.lastIndexOf('\n', s - 1) + 1;
    const lineText = text.slice(lineStart, s);
    const item = LIST.exec(lineText);
    const nl = text.indexOf('\n', s);
    const lineFull = text.slice(lineStart, nl < 0 ? undefined : nl);
    const inFence = (text.slice(0, lineStart).match(/^\s{0,3}(```|~~~)/gm) ?? []).length % 2 === 1;
    const code = source ? inFence : kindOf(text) === 'code';
    const quote = source ? lineFull.startsWith('>') : text.startsWith('>');
    const table = source ? lineFull.trimStart().startsWith('|') : text.trimStart().startsWith('|');

    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      if (e.shiftKey) { // retour à la ligne dans le bloc (saut de ligne forcé dans un paragraphe)
        if (source) return;
        e.preventDefault();
        const ins = code || quote || table ? '\n' : '  \n';
        return apply(text.slice(0, s) + ins + text.slice(en), s + ins.length);
      }
      if (code) return; // dans un bloc de code, Entrée va à la ligne (Ctrl+Entrée pour sortir)
      if (source && !item && !quote) return; // mode source : retour à la ligne natif
      e.preventDefault();
      if (item) {
        if (item[5] === '') { // élément vide : on sort de la liste
          if (source) return apply(text.slice(0, lineStart) + text.slice(s), lineStart);
          if (lineStart === 0) return apply(text.slice(s), 0);
          return onSplit(text.slice(0, lineStart).replace(/\n$/, ''), text.slice(s));
        }
        const marker = item[3] ? `${Number(item[3]) + 1}.` : item[2];
        const prefix = `\n${item[1]}${marker}${item[4] ? ' [ ]' : ''} `;
        return apply(text.slice(0, s) + prefix + text.slice(en), s + prefix.length);
      }
      if (quote) {
        if (/^>\s*$/.test(lineText)) { // ligne de citation vide : on sort de la citation
          if (source) {
            const head = text.slice(0, lineStart).replace(/\n>[ \t]*\n$/, '\n');
            return apply(head + text.slice(s), head.length);
          }
          const head = text.slice(0, lineStart).replace(/\n+$/, '').replace(/\n>\s*$/, '');
          return head ? onSplit(head, text.slice(s)) : apply(text.slice(s), 0);
        }
        const ins = '\n>\n> ';
        return apply(text.slice(0, s) + ins + text.slice(en), s + ins.length);
      }
      return onSplit(text.slice(0, s), text.slice(en)); // paragraphe, titre… : nouveau bloc
    }
    if (e.key === 'Tab' && item) { // décale un élément de liste
      e.preventDefault();
      if (!e.shiftKey) return apply(`${text.slice(0, lineStart)}  ${text.slice(lineStart)}`, s + 2);
      const lead = /^ {1,2}/.exec(text.slice(lineStart))?.[0] ?? '';
      if (lead) apply(text.slice(0, lineStart) + text.slice(lineStart + lead.length), s - lead.length);
      return;
    }
    if (e.key === 'Backspace' && text === '' && !source) { e.preventDefault(); return onRemove(); }
    if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !e.shiftKey && !mod && s === en && !source) { // première / dernière ligne : bloc voisin
      const c = caretCoords(el, s);
      const cs = getComputedStyle(el);
      if (e.key === 'ArrowUp' && c.top <= (parseFloat(cs.paddingTop) || 0) + 1) { e.preventDefault(); return onNav('up'); }
      if (e.key === 'ArrowDown' && c.top + c.height >= el.scrollHeight - (parseFloat(cs.paddingBottom) || 0) - 1) { e.preventDefault(); return onNav('down'); }
    }
  };

  return (
    <>
      <textarea ref={area} className="blk-ta" rows={1} value={text} spellCheck aria-label="Bloc de texte" placeholder={source ? 'Écrivez du markdown, ou tapez « / » pour insérer une balise…' : 'Tapez « / » pour insérer un bloc…'}
        onChange={(e) => { onChange(e.target.value); setCaret(e.target.selectionStart); }}
        onSelect={(e) => setCaret(e.target.selectionStart)} onKeyDown={onKeyDown}
        onBlur={() => { if (!source && document.hasFocus()) onLeave(); }} onScroll={() => open && setDismissed(true)} />
      {open && pos && (
        <div className="md-slash" style={pos}>
          <CommandMenu title="Insérer" items={items} active={active} onSelect={choose} onHover={setActive} empty="" />
        </div>
      )}
    </>
  );
}

/**
 * Éditeur de note façon Notion : le document s'affiche rendu ; un clic sur un bloc l'ouvre en édition (zone invisible),
 * « / » ouvre le menu des balises. value / onChange échangent le markdown brut du fichier.
 */
export default function NoteEditor({ value, onChange, onSave, autoFocus }) {
  const [blocks, setBlocks] = useState(() => withTrailing(parseBlocks(value)));
  const [activeId, setActiveId] = useState(null);
  const ref = useRef(blocks);
  const lastOut = useRef(value);
  const activeRef = useRef(null);
  const caretAt = useRef('end');

  const setActive = (id) => { activeRef.current = id; setActiveId(id); };
  const idx = (id) => ref.current.findIndex((b) => b.id === id);
  const commit = (next, emit = true) => {
    const n = withTrailing(next);
    ref.current = n;
    setBlocks(n);
    if (emit) { const out = joinBlocks(n); lastOut.current = out; onChange(out); }
  };

  useEffect(() => { // le texte a changé de l'extérieur (autre note chargée…)
    if (value === lastOut.current) return;
    const b = withTrailing(parseBlocks(value));
    ref.current = b; setBlocks(b); setActive(null); lastOut.current = value;
  }, [value]);

  // Quitter un bloc : on le redécoupe s'il contient des lignes vides (texte collé) et on retire un bloc vide intermédiaire
  const leave = (id) => {
    if (activeRef.current === id) setActive(null);
    const i = idx(id);
    if (i < 0) return;
    const b = ref.current[i];
    if (/\n[ \t]*\n/.test(b.text)) {
      const parts = parseBlocks(b.text);
      if (parts.length > 1) {
        parts[parts.length - 1].gap = b.gap;
        return commit([...ref.current.slice(0, i), ...parts, ...ref.current.slice(i + 1)], false);
      }
    }
    if (b.text === '' && i < ref.current.length - 1) commit(ref.current.filter((x) => x.id !== id));
  };
  const activate = (id, at = 'end') => {
    const prev = activeRef.current;
    caretAt.current = at;
    setActive(id);
    if (prev && prev !== id) leave(prev);
  };

  const patch = (id, text) => commit(ref.current.map((b) => (b.id === id ? { ...b, text } : b)));
  const split = (id, before, after) => {
    const i = idx(id);
    const b = ref.current[i];
    const nb = { id: bid(), text: after, gap: b.gap };
    commit([...ref.current.slice(0, i), { ...b, text: before, gap: '\n\n' }, nb, ...ref.current.slice(i + 1)]);
    caretAt.current = 'start';
    setActive(nb.id);
  };
  const nav = (id, dir) => {
    const i = idx(id);
    if (dir === 'up' && i > 0) activate(ref.current[i - 1].id, 'end');
    if (dir === 'down' && i < ref.current.length - 1) activate(ref.current[i + 1].id, 'start');
  };
  const remove = (id) => {
    const i = idx(id);
    if (i <= 0) return;
    const prev = ref.current[i - 1].id;
    commit(ref.current.filter((b) => b.id !== id));
    caretAt.current = 'end';
    setActive(prev);
  };
  const down = (e, id) => { // clic sur un bloc rendu : on l'ouvre (sauf liens, boutons, vidéos…)
    if (e.target.closest('a, button, input, video, iframe')) return;
    e.preventDefault();
    activate(id, 'end');
  };

  useEffect(() => { if (autoFocus) activate(ref.current.at(-1).id); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const info = useMemo(() => analyseDoc(joinBlocks(blocks)), [blocks]);
  const infoKey = JSON.stringify(info);
  const stable = useMemo(() => info, [infoKey]); // eslint-disable-line react-hooks/exhaustive-deps — évite de redessiner les blocs à chaque frappe

  return (
    <DocContext.Provider value={stable}>
    <div className="doc">
      {blocks.map((b) => {
        const isActive = b.id === activeId;
        return (
          <div key={b.id} className={`blk k-${kindOf(b.text)}${isActive ? ' active' : ''}`} onMouseDown={isActive ? undefined : (e) => down(e, b.id)}>
            {isActive
              ? <BlockEditor text={b.text} caretAt={caretAt.current} onChange={(t) => patch(b.id, t)} onSplit={(a, c) => split(b.id, a, c)}
                  onNav={(d) => nav(b.id, d)} onRemove={() => remove(b.id)} onLeave={() => leave(b.id)} onSave={onSave} />
              : <Rendered text={b.text} />}
          </div>
        );
      })}
      <div className="doc-tail" onMouseDown={(e) => { e.preventDefault(); activate(ref.current.at(-1).id, 'end'); }} />
    </div>
    </DocContext.Provider>
  );
}

/** Mode source : tout le fichier dans une seule zone de texte, avec le même menu « / » et les mêmes raccourcis. */
export function SourceEditor({ value, onChange, onSave }) {
  const noop = () => {};
  return (
    <div className="src">
      <BlockEditor source text={value} onChange={onChange} onSave={onSave} onSplit={noop} onNav={noop} onRemove={noop} onLeave={noop} />
    </div>
  );
}
