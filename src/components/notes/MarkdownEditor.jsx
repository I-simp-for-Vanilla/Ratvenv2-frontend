import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import CommandMenu from '../assistant/CommandMenu';
import { BLOCKS } from '../../lib/mdBlocks';

const SLASH = /(^|\s)\/([^\s/]*)$/; // « / » en début de mot, juste avant le curseur
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const MIRROR = ['boxSizing', 'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'lineHeight', 'textIndent', 'tabSize',
  'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth'];

/** Position (px, relative au contenu du textarea) du caractère d'index donné, mesurée sur un double invisible. */
function caretCoords(el, index) {
  const cs = getComputedStyle(el);
  const div = document.createElement('div');
  MIRROR.forEach((p) => { div.style[p] = cs[p]; });
  Object.assign(div.style, { position: 'absolute', visibility: 'hidden', top: '0', left: '-9999px', whiteSpace: 'pre-wrap', overflowWrap: 'break-word', width: `${el.clientWidth}px` });
  div.textContent = el.value.slice(0, index);
  const mark = document.createElement('span');
  mark.textContent = '\u200b';
  div.appendChild(mark);
  document.body.appendChild(div);
  const out = { left: mark.offsetLeft, top: mark.offsetTop, height: parseFloat(cs.lineHeight) || 24 };
  document.body.removeChild(div);
  return out;
}

/**
 * Éditeur markdown avec menu « / » (balises) et raccourcis : Ctrl+B gras, Ctrl+I italique, Ctrl+E code, Ctrl+K lien, Ctrl+S enregistrer.
 * Entrée prolonge les listes ; Tab / Maj+Tab décale un élément de liste.
 */
export default function MarkdownEditor({ value, onChange, onSave }) {
  const area = useRef(null);
  const nextSel = useRef(null);
  const [caret, setCaret] = useState(0);
  const [active, setActive] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [pos, setPos] = useState(null);

  const raw = SLASH.exec(value.slice(0, caret));
  const trig = raw && !dismissed ? { query: norm(raw[2]), start: caret - raw[2].length - 1 } : null;
  const atLineStart = trig ? /(^|\n)[ \t]*$/.test(value.slice(0, trig.start)) : false;

  const items = useMemo(() => (!trig ? [] : BLOCKS.filter((b) => (atLineStart || b.inline) && norm(`${b.label} ${b.keywords ?? ''}`).includes(trig.query))),
    [trig?.query, atLineStart]); // eslint-disable-line react-hooks/exhaustive-deps
  const open = !!trig && items.length > 0;

  useEffect(() => { setActive(0); setDismissed(false); }, [raw?.[2]]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => { // position du menu : sous le curseur, ou au-dessus s'il manque de place
    if (!open) return;
    const el = area.current;
    const r = el.getBoundingClientRect();
    const c = caretCoords(el, trig.start);
    const left = Math.max(8, Math.min(r.left + c.left, window.innerWidth - 340));
    const y = r.top + c.top - el.scrollTop;
    const below = y + c.height + 6;
    setPos(window.innerHeight - below < 320 && y > 320 ? { left, bottom: window.innerHeight - y + 6 } : { left, top: below });
  }, [open, trig?.start]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => { // restaure la sélection après une insertion
    if (!nextSel.current || !area.current) return;
    const [a, b] = nextSel.current;
    nextSel.current = null;
    area.current.focus();
    area.current.setSelectionRange(a, b);
    setCaret(b);
  }, [value]);

  const apply = (next, a, b = a) => { nextSel.current = [a, b]; onChange(next); };

  const choose = (item) => {
    if (!item || !trig) return;
    const before = value.slice(0, trig.start);
    const prev = before.slice(0, before.lastIndexOf('\n') + 1); // tout ce qui précède la ligne courante
    const lead = item.gap && prev && !prev.endsWith('\n\n') ? '\n' : ''; // ligne vide avant les blocs (sinon « --- » devient un titre)
    const at = trig.start + lead.length + (item.cursor ?? item.text.length);
    apply(before + lead + item.text + value.slice(caret), at, at + (item.select ?? 0));
  };

  const wrapSel = (pre, post = pre, ph = 'texte') => {
    const { selectionStart: s, selectionEnd: e } = area.current;
    const sel = value.slice(s, e) || ph;
    apply(value.slice(0, s) + pre + sel + post + value.slice(e), s + pre.length, s + pre.length + sel.length);
  };
  const link = () => {
    const { selectionStart: s, selectionEnd: e } = area.current;
    const sel = value.slice(s, e);
    const text = sel || 'texte';
    const url = 'https://';
    const from = sel ? s + text.length + 3 : s + 1;
    apply(`${value.slice(0, s)}[${text}](${url})${value.slice(e)}`, from, sel ? from + url.length : from + text.length);
  };

  const onKeyDown = (e) => {
    if (open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        return setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length);
      }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); return choose(items[active]); }
      if (e.key === 'Escape') { e.preventDefault(); return setDismissed(true); }
    }
    const mod = e.ctrlKey || e.metaKey;
    if (mod && !e.shiftKey) {
      const k = e.key.toLowerCase();
      if (k === 'b') { e.preventDefault(); return wrapSel('**'); }
      if (k === 'i') { e.preventDefault(); return wrapSel('*'); }
      if (k === 'e') { e.preventDefault(); return wrapSel('`', '`', 'code'); }
      if (k === 'k') { e.preventDefault(); return link(); }
      if (k === 's') { e.preventDefault(); return onSave?.(); }
    }
    const { selectionStart: s, selectionEnd: en } = area.current;
    const lineStart = value.lastIndexOf('\n', s - 1) + 1;
    const item = /^(\s*)(?:([-*+])|(\d+)\.)( \[[ xX]\])? (.*)$/.exec(value.slice(lineStart, s)); // élément de liste avant le curseur
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && item) {
      e.preventDefault();
      if (item[5] === '') return apply(value.slice(0, lineStart) + value.slice(s), lineStart); // élément vide : on sort de la liste
      const marker = item[3] ? `${Number(item[3]) + 1}.` : item[2];
      const prefix = `\n${item[1]}${marker}${item[4] ? ' [ ]' : ''} `;
      return apply(value.slice(0, s) + prefix + value.slice(en), s + prefix.length);
    }
    if (e.key === 'Tab' && item) {
      e.preventDefault();
      if (!e.shiftKey) return apply(`${value.slice(0, lineStart)}  ${value.slice(lineStart)}`, s + 2);
      const lead = /^ {1,2}/.exec(value.slice(lineStart))?.[0] ?? '';
      if (lead) apply(value.slice(0, lineStart) + value.slice(lineStart + lead.length), s - lead.length);
    }
  };

  return (
    <>
      <textarea ref={area} className="md-editor" value={value} aria-label="Contenu de la note" spellCheck
        placeholder="Écrivez, ou tapez « / » pour insérer un bloc…"
        onChange={(e) => { onChange(e.target.value); setCaret(e.target.selectionStart); }}
        onSelect={(e) => setCaret(e.target.selectionStart)} onKeyDown={onKeyDown} onScroll={() => open && setDismissed(true)} />
      {open && pos && (
        <div className="md-slash" style={pos}>
          <CommandMenu title="Insérer" items={items} active={active} onSelect={choose} onHover={setActive} empty="" />
        </div>
      )}
    </>
  );
}
