import { useNavigate, useParams } from 'react-router';
import { enc, isInside } from '../lib/fileTree';
import { forgetVisit, moveVisit } from '../lib/lastVisited';
import { forgetScroll, moveScroll } from '../lib/scrollMemory';

/**
 * Branche un FileTree sur l'API et sur le routeur.
 *   api       createFilesApi('/notes')
 *   route     '/notes' → les fichiers s'ouvrent sur /notes/<chemin>
 *   template  (path) => contenu initial d'un nouveau fichier
 * Chaque action renvoie un message d'erreur, ou rien si tout s'est bien passé.
 */
export function useFileTreeActions(api, route, template = () => '') {
  const navigate = useNavigate();
  const activePath = useParams()['*'] || null;
  const to = (path) => `${route}/${enc(path)}`;
  const guard = async (fn) => { try { await fn(); api.notify(); } catch (e) { return e.message; } };

  return {
    activePath, to,
    onCreate: ({ path, type }) => guard(async () => {
      await api.create(path, type, type === 'file' ? template(path) : '');
      if (type === 'file') navigate(to(path));
    }),
    onMove: (path, newPath) => guard(async () => {
      await api.move(path, newPath);
      moveVisit(path, newPath, to);
      moveScroll(to(path), to(newPath));
      if (activePath && isInside(activePath, path)) navigate(to(newPath + activePath.slice(path.length)), { replace: true }); // le fichier ouvert (ou son dossier) a bougé
    }),
    onDelete: (entry) => guard(async () => {
      await api.remove(entry.path);
      forgetVisit(to(entry.path));
      forgetScroll(to(entry.path));
      if (activePath && isInside(activePath, entry.path)) navigate(route);
    }),
  };
}
