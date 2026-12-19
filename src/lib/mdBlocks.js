// Balises proposées par le menu « / » de l'éditeur de notes.
// text : texte inséré · cursor : position du curseur dans text · select : longueur sélectionnée à partir du curseur
// inline : utilisable en milieu de ligne (sinon uniquement en début de ligne) · gap : exige une ligne vide avant
const at = (text, needle) => ({ text, cursor: text.indexOf(needle), select: needle.length }); // curseur sur « needle »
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
  { id: 'divider', group: 'Blocs', label: 'Séparateur', description: 'Ligne horizontale', icon: 'dash-lg', keywords: 'ligne separation hr', gap: true, after: 'block', text: '---' },
  { id: 'table', group: 'Blocs', label: 'Tableau', description: '2 colonnes', icon: 'table', gap: true, text: '| Colonne 1 | Colonne 2 |\n|---|---|\n| Cellule | Cellule |', cursor: 2, select: 9 },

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

  { id: 'toc', group: 'Données', label: 'Table des matières', description: 'Liste cliquable des titres', icon: 'list-nested', keywords: 'sommaire plan toc', gap: true, text: '::toc' },
  { id: 'table-schema', group: 'Données', label: 'Schéma de table', description: 'Colonnes + 5 premières lignes', icon: 'table', keywords: 'table base donnees sql colonnes apercu schema', gap: true, ...wrap('::table-schema{db="', 'base', '" table="table"}') },
  { id: 'chart-bar', group: 'Données', label: 'Graphique · Barres', description: 'Comparer des valeurs', icon: 'bar-chart-line', keywords: 'graphique chart histogramme', gap: true, ...at('```chart\ntype: bar\ntitle: Titre du graphique\nJanvier, 12\nFévrier, 19\nMars, 7\n```', 'Titre du graphique') },
  { id: 'chart-line', group: 'Données', label: 'Graphique · Courbe', description: 'Évolution dans le temps', icon: 'graph-up', keywords: 'graphique chart ligne evolution', gap: true, ...at('```chart\ntype: line\ntitle: Titre du graphique\nseries: 2024, 2025\nJanvier, 12, 15\nFévrier, 19, 17\nMars, 7, 21\n```', 'Titre du graphique') },
  { id: 'chart-area', group: 'Données', label: 'Graphique · Aires', description: 'Courbe remplie, empilable', icon: 'graph-up-arrow', keywords: 'graphique chart aire', gap: true, ...at('```chart\ntype: area\ntitle: Titre du graphique\nJanvier, 12\nFévrier, 19\nMars, 7\n```', 'Titre du graphique') },
  { id: 'chart-pie', group: 'Données', label: 'Graphique · Camembert', description: 'Répartition en parts', icon: 'pie-chart', keywords: 'graphique chart pie repartition', gap: true, ...at('```chart\ntype: pie\ntitle: Titre du graphique\nFrance, 55\nBelgique, 25\nSuisse, 20\n```', 'Titre du graphique') },
  { id: 'chart-donut', group: 'Données', label: 'Graphique · Anneau', description: 'Camembert avec total au centre', icon: 'pie-chart-fill', keywords: 'graphique chart donut anneau', gap: true, ...at('```chart\ntype: donut\ntitle: Titre du graphique\nactif, 120\ninactif, 45\nen attente, 15\n```', 'Titre du graphique') },
  { id: 'chart-scatter', group: 'Données', label: 'Graphique · Nuage de points', description: 'Relation entre deux mesures', icon: 'distribute-horizontal', keywords: 'graphique chart scatter correlation', gap: true, ...at('```chart\ntype: scatter\ntitle: Titre du graphique\nx: Âge\ny: Total\n23, 120, Camille\n31, 210, Lucas\n45, 180, Emma\n```', 'Titre du graphique') },
  { id: 'chart-heatmap', group: 'Données', label: 'Graphique · Heatmap', description: 'Grille colorée selon la valeur', icon: 'grid-3x3-gap-fill', keywords: 'graphique chart heatmap carte chaleur matrice', gap: true, ...at('```chart\ntype: heatmap\ntitle: Titre du graphique\n, Lun, Mar, Mer\nMatin, 3, 8, 5\nSoir, 9, 2, 7\n```', 'Titre du graphique') },
  { id: 'biblio', group: 'Données', label: 'Bibliographie', description: 'Liste de références numérotée', icon: 'journal-bookmark', keywords: 'references sources citations livres articles', gap: true, ...at('```biblio\n[vaswani2017] Vaswani, A. et al. (2017). Attention is all you need. NeurIPS. https://arxiv.org/abs/1706.03762\n```', 'vaswani2017') },
  { id: 'cite', group: 'Données', inline: true, label: 'Citation [n]', description: ':cite[clé]', icon: 'quote', keywords: 'reference renvoi bibliographie', ...wrap(':cite[', 'clé', ']') },

  { id: 'latex', group: 'Maths', label: 'Formule LaTeX', description: 'Bloc centré (KaTeX)', icon: 'calculator', keywords: 'latex math maths equation formule katex tex', gap: true, ...at('```latex\n\\int_0^1 x^2\\,dx = \\frac{1}{3}\n```', '\\int_0^1 x^2\\,dx = \\frac{1}{3}') },
  { id: 'latex-inline', group: 'Maths', inline: true, label: 'Formule en ligne', description: ':math[x^2]', icon: 'superscript', keywords: 'latex math maths formule inline', ...wrap(':math[', 'x^2 + y^2', ']') },
  { id: 'latex-matrix', group: 'Maths', label: 'Formule · Matrice', description: 'Matrice 2×2', icon: 'grid-3x3', keywords: 'latex math matrice', gap: true, ...at('```latex\nA = \\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}\n```', 'A = \\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}') },
  { id: 'latex-sum', group: 'Maths', label: 'Formule · Somme', description: 'Somme et moyenne', icon: 'plus-slash-minus', keywords: 'latex math somme sigma moyenne', gap: true, ...at('```latex\n\\bar{x} = \\frac{1}{n} \\sum_{i=1}^{n} x_i\n```', '\\bar{x} = \\frac{1}{n} \\sum_{i=1}^{n} x_i') },

  { id: 'video', group: 'Médias', label: 'Vidéo', description: 'YouTube, Vimeo ou fichier .mp4', icon: 'play-btn', keywords: 'video youtube vimeo mp4', gap: true, ...wrap('::video{src="', 'URL', '"}') },
  { id: 'image', group: 'Médias', inline: true, label: 'Image', description: '![description](adresse)', icon: 'image', keywords: 'photo', ...wrap('![description](', 'URL', ')') },
];
