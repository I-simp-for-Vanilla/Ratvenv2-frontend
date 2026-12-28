import { DATABASES, SQL_FILES } from '../mock';

export const SKILLS = [
    { id: 'sql', icon: 'database-gear', label: 'Générer du SQL', description: 'Écrire une requête à partir d’une description' },
    { id: 'expliquer', icon: 'lightbulb', label: 'Expliquer', description: 'Expliquer une requête ou un résultat' },
    { id: 'optimiser', icon: 'lightning-charge', label: 'Optimiser', description: 'Améliorer les performances d’une requête' },
    { id: 'resumer', icon: 'card-text', label: 'Résumer', description: 'Résumer une table ou un fichier' },
    { id: 'schema', icon: 'diagram-3', label: 'Schéma', description: 'Décrire la structure et les relations' },
    { id: 'nettoyer', icon: 'magic', label: 'Nettoyer les données', description: 'Repérer doublons et valeurs manquantes' },
];

export const SUGGESTIONS = [
    { icon: 'database-gear', title: 'Écrire une requête', prompt: 'Écris une requête qui compte les clients par statut.', skill: 'sql' },
    { icon: 'diagram-3', title: 'Comprendre un schéma', prompt: 'Décris la structure de ma base et les relations entre les tables.', skill: 'schema' },
    { icon: 'magic', title: 'Détecter les anomalies', prompt: 'Repère les doublons et les valeurs manquantes.', skill: 'nettoyer' },
    { icon: 'lightning-charge', title: 'Accélérer une requête', prompt: 'Comment optimiser cette requête ?', skill: 'optimiser' },
];

/** Sources proposées par « @ » : tables SQL puis fichiers. À remplacer par vos appels API. */
export async function loadSources() {
    const tables = DATABASES.flatMap((d) => d.tables.map((t) => ({
        id: `table:${d.name}.${t.name}`, type: 'table', label: `${d.name}.${t.name}`, meta: `${t.rows.toLocaleString('fr-FR')} lignes`,
    })));
    const files = SQL_FILES.map((f) => ({ id: `file:${f.name}`, type: 'file', label: f.name, meta: 'fichier SQL' }));
    return [...tables, ...files];
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const demo = (skill, sources) => `## Analyse

Voici une réponse de démonstration${skill ? ` avec le skill **/${skill.id}**` : ''}.

> Sources utilisées : ${sources.length ? sources.map((s) => `\`${s.label}\``).join(', ') : 'aucune'}

### Points clés

- La table \`clients\` compte **370 lignes**
- Répartition par statut :

| statut | clients | part |
|---|---:|---:|
| actif | 123 | 33 % |
| inactif | 124 | 34 % |
| en attente | 123 | 33 % |

### Requête proposée

\`\`\`sql
SELECT statut, COUNT(*) AS total
FROM clients
GROUP BY statut
ORDER BY total DESC;
\`\`\`

1. Vérifiez les valeurs \`NULL\` dans \`statut\`
2. Ajoutez un index si la table grossit

---
*Les chiffres ci-dessus sont fictifs : branchez votre modèle dans \`askAssistant\`.*`;

/**
 * Flux de morceaux de texte markdown. Remplacez le corps par votre appel (fetch en streaming, SSE…) :
 * envoyez { text, skill: skill?.id, sources: sources.map((s) => s.id) } puis `yield` chaque morceau reçu.
 */
const API = 'http://127.0.0.1:8000';

/** messages : [{ role: 'user' | 'assistant', content }] — historique + nouvelle question. */

export async function* askAssistant({ history = [], text, skills = [], sources = [], signal }) {
  const res = await fetch(`${API}/assistant/chat`, {   // ← ton endpoint
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      messages: [...history, { role: 'user', content: text }],
      skill: skills.map((s) => s.id),      // ["create-doc", "test-skills"]
      sources: sources.map((s) => s.id),   // ["table:ecole.client", "file:nettoyage.sql"]
    }),
  });
  if (!res.ok) throw new Error(`Erreur ${res.status}`);

  // Lecture en flux : chaque morceau de texte reçu est transmis à l'interface
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split('\n');
    buffer = lines.pop();                       // dernière ligne peut être incomplète : on la garde pour le tour suivant

    for (const raw of lines) {
      const line = raw.replace(/^data:\s*/, '').trim();   // accepte aussi le format SSE (« data: {...} »)
      if (!line || line === '[DONE]') continue;
      try {
        const { delta } = JSON.parse(line);
        if (delta) yield delta;
      } catch { /* ligne non JSON : ignorée */ }
    }
  }

  // Dernière ligne si le flux ne finit pas par un saut de ligne
  const last = buffer.replace(/^data:\s*/, '').trim();
  if (last && last !== '[DONE]') {
    try { const { delta } = JSON.parse(last); if (delta) yield delta; } catch {}
  }
}
