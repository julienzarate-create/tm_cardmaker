// Points 655 et 656 (28 décembre 2026) : « Pastille Action » et « Pion adversaire ». AUCUN appel réel.
'use strict';
const AIDES = require('./20-editeur.js').AIDES, aides = page => page.evaluate(a => { (0, eval)('(' + a + ')')(); }, AIDES);

module.exports = [
  // Boutons dans « Divers », taille sur la carte, quantité, phrases.
  { nom: 'action-et-pion-adversaire', image: true, noeud: async page => aides(page).then(() => page.evaluate(async () => {
    const out = {}; await T.demarrer('green_normal');
    const a = T.clic('misc/action'); out.action = [aLayers[a].width, aLayers[a].height]; TMErgo.refreshTexts(); out.une = T.textes().description;
    TMErgo.changeN(a, 1); TMErgo.refreshTexts(); out.deux = T.textes().description;
    await T.demarrer('green_normal'); const s = T.clic('misc/opponent_pawn'); out.pion = [aLayers[s].width, aLayers[s].height]; TMErgo.refreshTexts(); out.pionSeul = T.textes().description;
    await T.demarrer('green_normal'); T.deposer('resources/plant', 300, 800); T.deposer('misc/bar', 380, 800); T.deposer('misc/opponent_pawn', 450, 800); TMErgo.refreshTexts(); out.parAdversaire = T.textes().description;
    const b = T.clic('misc/action'); TMErgo.changeN(b, 1); TMErgo.refreshTexts(); out.tout = T.textes().description;
    await T.attendreImages(); T.deselectionner(); drawProject(); return out;
  })) }
];
