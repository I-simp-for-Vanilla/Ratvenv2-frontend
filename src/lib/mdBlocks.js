// Balises proposées par le menu « / » de l'éditeur de notes.
// text : texte inséré · cursor : position du curseur dans text · select : longueur sélectionnée à partir du curseur
// inline : utilisable en milieu de ligne (sinon uniquement en début de ligne) · gap : exige une ligne vide avant
const wrap = (pre, ph, post = '') => ({ text: pre + ph + post, cursor: pre.length, select: ph.length });

const LANGS = [['sql', 'SQL'], ['python', 'Python'], ['javascript', 'JavaScript'], ['typescript', 'TypeScript'], ['java', 'Java'],
  ['bash', 'Bash'], ['json', 'JSON'], ['html', 'HTML'], ['css', 'CSS'], ['yaml', 'YAML']];
export const COLORS = [['gray', 'Gris', '#9ca3af'], ['red', 'Rouge', '#f87171'], ['orange', 'Orange', '#fb923c'], ['yellow', 'Jaune', '#fbbf24'],
  ['green', 'Vert', '#34d399'], ['blue', 'Bleu', '#60a5fa'], ['purple', 'Violet', '#a78bfa'], ['pink', 'Rose', '#f472b6']];
const CALLOUTS = [['NOTE', 'Note', 'info-circle'], ['TIP', 'Astuce', 'lightbulb'], ['IMPORTANT', 'Important', 'exclamation-circle'],
  ['WARNING', 'Attention', 'exclamation-triangle'], ['CAUTION', 'Danger', 'x-octagon']];

export const BLOCKS = [
  { id: 'h1', group: 'Titres', label: 'Titre 1', description: 'Grand titre', icon: 'type-h1', text: '# ' },
  { id: 'h2', group: 'Titres', label: 'Titre 2', description: 'Titre de section', icon: 'type-h2', text: '## ' },
  { id: 'h3', group: 'Titres', label: 'Titre 3', description: 'Sous-titre', icon: 'type-h3', text: '### ' },
  { id: 'h4', group: 'Titres', label: 'Titre 4', description: 'Petit titre', icon: 'type', text: '#### ' },

  { id: 'ul', group: 'Listes', label: 'Liste à puces', description: '- élément', icon: 'list-ul', keywords: 'liste puces', text: '- ' },
  { id: 'ol', group: 'Listes', label: 'Liste numérotée', description: '1. élément', icon: 'list-ol', keywords: 'liste numero', text: '1. ' },
  { id: 'todo', group: 'Listes', label: 'Liste de tâches', description: '- [ ] tâche', icon: 'check2-square', keywords: 'todo cases cocher', text: '- [ ] ' },

  { id: 'quote', group: 'Blocs', label: 'Citation', description: '> texte', icon: 'quote', text: '> ' },
  { id: 'divider', group: 'Blocs', label: 'Séparateur', description: 'Ligne horizontale', icon: 'dash-lg', keywords: 'ligne separation hr', gap: true, text: '---\n\n' },
  { id: 'table', group: 'Blocs', label: 'Tableau', description: '2 colonnes', icon: 'table', gap: true, text: '| Colonne 1 | Colonne 2 |\n|---|---|\n| Cellule | Cellule |\n', cursor: 2, select: 9 },

  { id: 'bold', group: 'Mise en forme', inline: true, label: 'Gras', description: '**texte**', icon: 'type-bold', keywords: 'bold', ...wrap('**', 'texte', '**') },
  { id: 'italic', group: 'Mise en forme', inline: true, label: 'Italique', description: '*texte*', icon: 'type-italic', keywords: 'italic', ...wrap('*', 'texte', '*') },
  { id: 'strike', group: 'Mise en forme', inline: true, label: 'Barré', description: '~~texte~~', icon: 'type-strikethrough', keywords: 'strike', ...wrap('~~', 'texte', '~~') },
  { id: 'inline-code', group: 'Mise en forme', inline: true, label: 'Code en ligne', description: '`code`', icon: 'code', keywords: 'surlignage code', ...wrap('`', 'code', '`') },
  { id: 'mark', group: 'Mise en forme', inline: true, label: 'Surligné', description: ':mark[texte]', icon: 'highlighter', keywords: 'surlignage marqueur', ...wrap(':mark[', 'texte', ']') },
  { id: 'link', group: 'Mise en forme', inline: true, label: 'Lien', description: '[texte](adresse)', icon: 'link-45deg', keywords: 'url hyperlien', ...wrap('[', 'texte', '](https://)') },

  ...COLORS.map(([k, l, hex]) => ({
    id: `color-${k}`, group: 'Couleurs', inline: true, label: `Texte ${l.toLowerCase()}`, description: `:${k}[texte]`, icon: 'circle-fill', color: hex,
    keywords: `couleur color ${k}`, ...wrap(`:${k}[`, 'texte', ']'),
  })),

  ...CALLOUTS.map(([k, l, icon]) => ({
    id: `callout-${k}`, group: 'Encadrés', label: `Encadré · ${l}`, description: 'Bloc mis en avant', icon, keywords: `callout encadre ${l}`, gap: true,
    ...wrap(`> [!${k}]\n> `, 'Votre texte'),
  })),

  { id: 'code', group: 'Code', label: 'Bloc de code', description: 'Sans langage précisé', icon: 'code-square', gap: true, text: '```\n\n```', cursor: 4 },
  ...LANGS.map(([id, l]) => ({
    id: `code-${id}`, group: 'Code', label: `Bloc de code · ${l}`, description: `Langage : ${id}`, icon: 'code-square', keywords: `code ${id}`, gap: true,
    text: `\`\`\`${id}\n\n\`\`\``, cursor: id.length + 4,
  })),

  { id: 'video', group: 'Médias', label: 'Vidéo', description: 'YouTube, Vimeo ou fichier .mp4', icon: 'play-btn', keywords: 'video youtube vimeo mp4', gap: true, ...wrap('::video{src="', 'URL', '"}\n\n') },
  { id: 'image', group: 'Médias', inline: true, label: 'Image', description: '![description](adresse)', icon: 'image', keywords: 'photo', ...wrap('![description](', 'URL', ')') },
];
