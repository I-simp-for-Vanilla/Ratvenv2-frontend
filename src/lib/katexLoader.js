// KaTeX (≈ 270 Ko) n'est chargé qu'à la première formule affichée, pas au démarrage de l'application.
let promise;
export const loadKatex = () => (promise ??= Promise.all([import('katex'), import('katex/dist/katex.min.css')]).then(([m]) => m.default ?? m));
