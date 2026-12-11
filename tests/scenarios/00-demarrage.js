// Le site s'ouvre sans erreur et l'accueil propose les modèles de cartes.
module.exports = [
  { nom: 'accueil', page: async () => {
    return {
      modele: currentTemplateName,
      calques: T.calques(),
      vignettes: Array.from(document.querySelectorAll('#tpl-presets *')).filter(e => e.children.length === 0 && e.textContent.trim()).map(e => e.textContent.trim()),
      modules: ['TMImport', 'TMBalance', 'TMGenerator', 'TMErgo', 'TMAssist'].filter(k => !!window[k])
    };
  } },
  { nom: 'carte-verte-clics', image: true, page: async () => {
    await T.demarrer('green_normal');
    T.clic('resources/plant'); T.clic('tiles/ocean'); T.clic('tags/science');
    return T.etat();
  } }
];
