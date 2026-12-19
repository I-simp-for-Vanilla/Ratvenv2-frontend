import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkDirective from 'remark-directive';
import { components as base } from '../assistant/Markdown';
import Chart from './blocks/Chart';
import Biblio, { CiteRef } from './blocks/Biblio';
import Toc from './blocks/Toc';
import { MathBlock, MathInline } from './blocks/Math';
import TableSchema from './blocks/TableSchema';
import { DocContext, analyseDoc, slug, plainInline } from '../../lib/noteDoc';
import { Children, useContext, useMemo } from 'react';

const COLORS = ['gray', 'red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink'];
const ALERT = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*\n?/i;
const textOf = (n) => (n.type === 'text' || n.type === 'inlineCode' ? n.value : (n.children ?? []).map(textOf).join(''));

/**
 * Syntaxes ajoutées au markdown :
 *  > [!NOTE] … (encadrés GitHub)  ·  :red[texte]  ·  :mark[texte]  ·  ::video{src="https://…"}
 * Une balise « :mot » inconnue (ex. « Note:important ») est restituée telle quelle.
 */
function remarkNotes() {
  let src = '';
  // texte brut d'une balise « :math[…] » : le markdown aurait retiré les « \\ » et « \{ » du LaTeX
  const rawMath = (c) => /^:math\[([\s\S]*)\]$/.exec(src.slice(c.position?.start?.offset ?? 0, c.position?.end?.offset ?? 0))?.[1] ?? textOf(c);
  const walk = (node) => {
    const kids = node.children;
    if (!kids) return;
    if (node.type === 'blockquote') {
      const p = kids[0];
      const t = p?.type === 'paragraph' ? p.children?.[0] : null;
      const m = t?.type === 'text' ? ALERT.exec(t.value) : null;
      if (m) {
        t.value = t.value.slice(m[0].length);
        if (!t.value) p.children.shift();
        if (p.children.length === 0) kids.shift();
        node.data = { hName: 'div', hProperties: { className: ['callout', `callout-${m[1].toLowerCase()}`] } };
      }
    }
    for (let i = 0; i < kids.length; i++) {
      const c = kids[i];
      if (c.type === 'textDirective') {
        if (COLORS.includes(c.name) && c.children.length) c.data = { hName: 'span', hProperties: { className: ['c', `c-${c.name}`] } };
        else if (c.name === 'mark' && c.children.length) c.data = { hName: 'mark' };
        else if (c.name === 'math' && c.children.length) { c.data = { hName: 'math-inline', hProperties: { tex: rawMath(c) } }; c.children = []; }
        else if (c.name === 'cite' && c.children.length) { c.data = { hName: 'cite-ref', hProperties: { refid: textOf(c).trim() } }; c.children = []; }
        else {
          const back = c.children.length
            ? [{ type: 'text', value: `:${c.name}[` }, ...c.children, { type: 'text', value: ']' }]
            : [{ type: 'text', value: `:${c.name}` }];
          kids.splice(i, 1, ...back);
          i--;
          continue;
        }
      } else if (c.type === 'leafDirective' || c.type === 'containerDirective') {
        if (c.name === 'video' && c.attributes?.src) {
          c.data = { hName: 'video-embed', hProperties: { src: c.attributes.src, title: textOf(c) } };
          c.children = [];
        } else if (c.name === 'toc') {
          c.data = { hName: 'note-toc', hProperties: { depth: c.attributes?.depth ?? '' } };
          c.children = [];
        } else if (c.name === 'table-schema') {
          c.data = { hName: 'table-schema', hProperties: { db: c.attributes?.db ?? '', table: c.attributes?.table ?? '', limit: c.attributes?.rows ?? '' } };
          c.children = [];
        } else {
          kids[i] = { type: 'paragraph', children: [{ type: 'text', value: `${c.type === 'leafDirective' ? '::' : ':::'}${c.name}` }] };
          continue;
        }
      }
      walk(kids[i]);
    }
  };
  return (tree, file) => { src = String(file?.value ?? ''); walk(tree); };
}

const KINDS = {
  note: ['info-circle', 'Note'], tip: ['lightbulb', 'Astuce'], important: ['exclamation-circle', 'Important'],
  warning: ['exclamation-triangle', 'Attention'], caution: ['x-octagon', 'Danger'],
};

function Callout({ className, children }) {
  const kind = /callout-(\w+)/.exec(className)?.[1] ?? 'note';
  const [icon, title] = KINDS[kind] ?? KINDS.note;
  return (
    <div className={`callout callout-${kind}`} role="note">
      <div className="callout-title"><i className={`bi bi-${icon}`} aria-hidden="true" />{title}</div>
      <div className="callout-body">{children}</div>
    </div>
  );
}

/** Seuls YouTube, Vimeo et les fichiers vidéo directs sont intégrés ; le reste devient un simple lien. */
function embedOf(src) {
  let u;
  try { u = new URL(src); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  const host = u.hostname.replace(/^www\./, '');
  let id = null;
  if (host === 'youtu.be') id = u.pathname.slice(1);
  else if (host.endsWith('youtube.com')) id = u.searchParams.get('v') ?? /^\/(?:embed|shorts|live)\/([\w-]{6,})/.exec(u.pathname)?.[1];
  if (id && /^[\w-]{6,}$/.test(id)) return { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}` };
  const vimeo = host === 'vimeo.com' ? /^\/(\d+)/.exec(u.pathname)?.[1] : null;
  if (vimeo) return { kind: 'iframe', src: `https://player.vimeo.com/video/${vimeo}` };
  if (/\.(mp4|webm|ogg)$/i.test(u.pathname)) return { kind: 'video', src };
  return null;
}

function VideoEmbed({ src, title }) {
  if (!src) return null;
  const e = embedOf(src);
  if (!e) return /^https?:\/\//i.test(src) ? <p><a href={src} target="_blank" rel="noopener noreferrer">{title || src}</a></p> : null;
  return (
    <div className="video-embed">
      {e.kind === 'video'
        ? <video src={e.src} title={title} controls preload="metadata" />
        : <iframe src={e.src} title={title || 'Vidéo'} loading="lazy" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" sandbox="allow-scripts allow-same-origin allow-presentation allow-popups" />}
    </div>
  );
}

const reactText = (children) => Children.toArray(children).map((c) => (typeof c === 'string' || typeof c === 'number' ? c : c?.props?.children ? reactText(c.props.children) : '')).join('');
const heading = (Tag) => function Heading({ node, children, ...rest }) { return <Tag id={slug(plainInline(reactText(children)))} {...rest}>{children}</Tag>; };

const components = {
  ...base,
  h1: heading('h1'), h2: heading('h2'), h3: heading('h3'), h4: heading('h4'),
  code(props) {
    const lang = /language-([\w-]+)/.exec(props.className ?? '')?.[1]?.toLowerCase();
    const text = props.children == null ? '' : String(props.children).replace(/\n$/, ''); // bloc vide : children est undefined
    if (lang === 'chart') return <Chart source={text} />;
    if (lang === 'latex' || lang === 'math' || lang === 'tex') return <MathBlock source={text} />;
    if (lang === 'biblio' || lang === 'bibliographie') return <Biblio source={text} />;
    return base.code(props);
  },
  'note-toc': ({ depth }) => <Toc depth={depth} />,
  'table-schema': ({ db, table, limit }) => <TableSchema db={db} table={table} limit={limit} />,
  'cite-ref': ({ refid }) => <CiteRef refid={refid} />,
  'math-inline': ({ tex }) => <MathInline tex={tex} />,
  div: ({ node, className, children, ...rest }) => (/\bcallout\b/.test(className ?? '')
    ? <Callout className={className}>{children}</Callout>
    : <div className={className} {...rest}>{children}</div>),
  'video-embed': VideoEmbed,
};

/** Affichage d'une note : markdown + encadrés, couleurs, surlignage et vidéos. */
export default function NoteViewer({ children }) {
  const outer = useContext(DocContext); // dans l'éditeur Notion, le document entier est fourni par NoteEditor
  const own = useMemo(() => (outer ? null : analyseDoc(children ?? '')), [outer, children]);
  if (!children?.trim()) return <p className="muted">Cette note est vide.</p>;
  const body = (
    <div className="md note-md">
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkDirective, remarkNotes]} components={components}>{children}</ReactMarkdown>
    </div>
  );
  return outer ? body : <DocContext.Provider value={own}>{body}</DocContext.Provider>;
}
