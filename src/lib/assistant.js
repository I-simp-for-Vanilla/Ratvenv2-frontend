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
export async function* askAssistant({ messages, skill, sources, signal }) {
    const res = await fetch(`${API}/assistant/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages, skill: skill?.id ?? null, sources: sources.map((s) => s.id) }),
        signal,
    });
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            let nl;
            while ((nl = buffer.indexOf('\n')) >= 0) { // une ligne JSON par morceau
                const raw = buffer.slice(0, nl).trim();
                buffer = buffer.slice(nl + 1);
                if (!raw) continue;
                const msg = JSON.parse(raw);
                if (msg.error) throw new Error(msg.error);
                if (msg.delta) yield msg.delta;
            }
        }
    } catch (e) {
        if (e.name === 'AbortError') return; // arrêt demandé par l'utilisateur : pas une erreur
        throw e;
    } finally {
        reader.cancel().catch(() => {});
    }
}
