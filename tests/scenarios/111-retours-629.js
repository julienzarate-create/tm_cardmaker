// Points 629 et 630 (27 décembre 2026) : étiquette « Purification » et fond rouge de l'icône Vénus. AUCUN appel réel.
'use strict';
const AIDES = require('./20-editeur.js').AIDES, aides = page => page.evaluate(a => { (0, eval)('(' + a + ')')(); }, AIDES);

module.exports = [
  // 629 : bouton juste après « Projets standards », même largeur sur la carte, phrases, import.
  { nom: 'purification', image: true, noeud: async page => aides(page).then(() => page.evaluate(async () => {
    const out = {}; await T.demarrer('green_normal');
    const cles = blockList.filter(b => b.putUnder === 'misc' && !b.hidden).map(b => b.src); out.apres = cles[cles.indexOf('purification') - 1];
    const id = T.clic('misc/purification'); out.taille = [aLayers[id].width, aLayers[id].height]; TMErgo.refreshTexts(); out.gain = T.textes().description;
    await T.attendreImages(); T.deselectionner(); drawProject(); return out;
  })) },
  // 630 : même bouton que les autres icônes, copies côte à côte, phrase, prérequis sans fond.
  { nom: 'fond-rouge-venus', image: true, noeud: async page => aides(page).then(() => page.evaluate(async () => {
    const effet = async (cle, gain) => {
      await T.demarrer('blue_normal', { colon: true }); const p = Object.values(aLayers).find(l => l.type === 'block' && blockList[l.iNum].src === 'colon'), y = Math.round(p.y + p.height / 2);
      const id = T.deposer(cle, p.x - 70, y); T.deposer(gain, p.x + p.width + 70, y); return id;
    };
    const out = {}; await T.demarrer('green_normal'); const a = T.clic('globalparameters/venus');
    selectId(a); await T.pause(80); out.panneau = !document.getElementById('otherbg').classList.contains('hidden');
    const b = [...document.querySelectorAll('#sm-stepper button')].find(x => /fond rouge/.test(x.title)); out.bouton = b && b.title; b.click();
    out.apres = [aLayers[a].obg, aLayers[a].obgSize]; TMErgo.changeN(a, 1);
    out.effet = {}; for (const rouge of [false, true]) { const v = await effet('globalparameters/venus', 'resources/steel'); if (rouge) TMErgo.toggleSm(v, 'obg'); TMErgo.refreshTexts(); out.effet[rouge] = T.textes().effects; }
    await T.demarrer('green_normal'); tagMode = 'req'; const r = T.clic('globalparameters/venus'); tagMode = 'top'; selectId(r); await T.pause(80);
    out.prerequis = [!!aLayers[r].obg, [...document.querySelectorAll('#sm-stepper button')].some(x => /fond rouge/.test(x.title))];
    await T.demarrer('green_normal'); const d = T.clic('globalparameters/venus'); TMErgo.toggleSm(d, 'obg'); TMErgo.changeN(d, 1); out.deux = [aLayers[d].width, T.textes().description];
    const c = await effet('globalparameters/venus', 'resources/steel'); TMErgo.toggleSm(c, 'obg');
    await T.attendreImages(); T.deselectionner(); drawProject(); return out;
  })) }
];
