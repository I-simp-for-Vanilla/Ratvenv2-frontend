const MIRROR = ['boxSizing', 'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'lineHeight', 'textIndent', 'tabSize',
  'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth'];

/** Position (px, relative au contenu du textarea) du caractère d'index donné, mesurée sur un double invisible. */
export function caretCoords(el, index) {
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
