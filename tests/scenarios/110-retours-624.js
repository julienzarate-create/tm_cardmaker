// Points 624 à 628 (27 décembre 2026) : jauge Vénus du prérequis et du corps, moyenne cliquable du journal, « −1 » dans la pièce d'une boîte de
// production, tournures de Julien. AUCUN appel réel.
'use strict';
const AIDES = require('./20-editeur.js').AIDES, aides = page => page.evaluate(a => { (0, eval)('(' + a + ')')(); }, AIDES);

module.exports = [
  // 624 et 628 : tailles de départ ; un prérequis d'une autre sorte ne change pas.
  { nom: 'tailles-de-venus', image: true, noeud: async page => aides(page).then(() => page.evaluate(async () => {
    const t = i => [aLayers[i].width, aLayers[i].height];
    await T.demarrer('green_normal'); const un = T.clic('globalparameters/venus'), out = { corps: t(un) }; TMErgo.changeN(un, 1); out.deux = t(un); T.deselectionner();
    tagMode = 'req'; const r = T.clic('globalparameters/venus'); tagMode = 'top'; const b = aLayers[T.ids().find(i => aLayers[i].type === 'block' && blockList[aLayers[i].iNum].putUnder === 'requisites')], v = aLayers[r];
    out.prerequis = { taille: t(r), dedans: !!v._inReq && v.y > b.y && v.y + v.height < b.y + b.height && v.x + v.width < b.x + b.width };
    await T.attendreImages(); T.deselectionner(); drawProject(); return out;
  })) },
  // 626 : les deux rendus, mêmes textes et même équilibrage ; gardé en déplaçant la pièce et dans le RAW.
  { nom: 'moins-dans-la-piece-de-production', image: true, noeud: async page => aides(page).then(() => page.evaluate(async () => {
    const out = {}, lire = () => { TMErgo.refreshTexts(); const e = T.equilibrage(); return JSON.stringify([T.textes().description, e.entree.r.items, e.calcul]); };
    await T.demarrer('green_normal'); const b = T.deposerBoite('production', 300, 900), p = T.dansBoite(b, 'misc/megacredit');
    const etat = () => { const s = aLayers[p]._sm; return [s.n, s.psg || '', TMErgo.mcNegIn(aLayers[p]) ? 'dedans' : 'dehors', aLayers[b]._deco.filter(d => d.k === 'sgn').length, aLayers[b].width].join(' '); };
    TMErgo.changeN(p, -1, true); TMErgo.changeN(p, -1, true); out.depart = etat(); const a = lire();
    TMErgo.mcBoiteNegIn(p); out.dedans = etat(); out.pareil = lire() === a; out.texte = T.textes().description;
    selectId(p); await T.pause(80); out.boutons = [...document.querySelectorAll('button.sm-dedans')].map(x => [x.textContent, x.className]);
    TMErgo.changeN(p, -1, true); out.moinsDeux = etat(); for (let i = 0; i < 3; i++) TMErgo.changeN(p, 1, true); out.plusUn = etat();
    TMErgo.mcBoiteNegIn(p); TMErgo.toggleSm(p, 'neg'); out.sorti = etat(); TMErgo.mcBoiteNegIn(p); out.fin = etat();
    await T.attendreImages(); T.deselectionner(); drawProject(); return out;
  })) },
  // 627 : tournures, et ce qui ne doit pas changer.
  { nom: 'tournures', noeud: async page => page.evaluate(async () => {
    await T.demarrer('green_normal');
    return ['(Nécessite que Vénus ait atteint 20%. Augmentez votre production de plantes de 2 et augmentez Vénus de 2.)', '(Diminuez votre production de M€ de 1 et augmentez Vénus de 2.)',
      '(Augmentez votre production d’énergie de 1 et ajoutez 2 flotteurs sur UNE CARTE VÉNUS.)', "(Ajoutez 3 microbes sur N'IMPORTE QUELLE CARTE VÉNUS.)", '(Ajoutez 1 animal sur UNE AUTRE CARTE VÉNUS.)',
      '(Augmentez Vénus de 2. Gagnez 1\u00a0PV pour chaque groupe de 2\u00a0badges Vénus en votre possession.)', '(Vous perdez 1 PV pour chaque groupe de 2 badges.)'].map(x => TMErgo.tournures(x));
  }) },
  // 625 : un clic change la moyenne, la phrase dit laquelle ; le choix est gardé.
  { nom: 'moyenne-cliquable', noeud: async page => {
    await page.evaluate(async () => {
      await T.demarrer('green_normal'); hideStart(); T.clic('resources/plant'); await TMCartes.enregistrer(); await T.pause(200);
      for (let i = 0; i < 12; i++) { const id = 'essai' + i; await TMApprentissage.fiche(id); await TMApprentissage.modifier(id, f => { f.debut = 1000 + i; f.fin = 2000 + i; f.actif = i < 2 ? 600000 : 60000; }); }
      await TMApprentissage.ecrire();
    });
    return page.evaluate(async () => {
      const s = document.getElementById('sf'), e = document.getElementById('appr-chrono'); if (!e.offsetParent) toggleSec(s.previousElementSibling, 'sf'); await T.pause(300); const m = () => e.textContent.replace(/^.*? · /, ''), out = {};
      out.visible = !!e.offsetParent; e.click(); await T.pause(400); out.clic1 = m(); e.click(); await T.pause(400); out.clic2 = m(); e.click(); await T.pause(400); out.clic3 = m(); return out;
    });
  } }
];
