// Point 654 (28 décembre 2026) : océan, oxygène, température et Vénus ont le chiffre à la taille de celui du NT ; icônes et ressources inchangées.
module.exports = [
  { nom: 'chiffres-parametres-globaux', image: true, page: async () => {
    await T.demarrer('green_normal'); const out = {}, faits = [];
    // Taille de police réellement dessinée : on écoute le dessin de chaque calque.
    const police = l => { const vus = [], c = document.createElement('canvas').getContext('2d'), f = c.fillText; c.fillText = function (s) { vus.push(s + ' ' + c.font); return f.apply(c, arguments); }; TMErgo.drawSmart(c, l, blockList[l.iNum].obj); return vus; };
    for (const cle of ['tiles/ocean', 'resources/TR', 'globalparameters/oxygen', 'globalparameters/temperature', 'globalparameters/venus', 'resources/animal']) {
      const id = T.clic(cle), l = aLayers[id]; TMErgo.changeN(id, 1); TMErgo.setSm(id, 'aff', 'chiffre'); if (cle === 'tiles/ocean') TMErgo.setSm(id, 'neg', true);
      faits.push([cle, l]); T.deselectionner();
    }
    await T.attendreImages(); drawProject();
    faits.forEach(([cle, l]) => { out[cle] = { taille: TMErgo.nativePct(l), hauteur: l.height, largeur: l.width, police: police(l) }; });
    // Carte enregistrée avant : largeur d'origine plus grande ; l'icône ne doit pas grossir.
    const o = faits[2][1], juste = o.width, vieux = Object.assign({}, o, { width: juste + 14, x: o.x - 7 });
    out.ancienne = [police(vieux), vieux.width === juste, vieux.x === o.x];
    return out;
  } }
];
