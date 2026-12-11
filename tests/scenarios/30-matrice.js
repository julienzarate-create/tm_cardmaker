// « Matrice » : CHAQUE élément de la barre de gauche est essayé dans chaque situation courante
// (corps de carte, ×3, négatif, adversaire, boîte de production, prérequis mini / maxi, action et effet d'une carte bleue, pastille PV).
// Pour chacun on enregistre : le calque créé, la description écrite toute seule, les textes d'effet et la lecture de l'équilibrage.
// C'est le filet qui garantit qu'un élément reste branché PARTOUT (pas d'image ici : uniquement des données).
'use strict';

const RUBRIQUES = ['resources', 'tiles', 'tags', 'globalparameters', 'misc', 'parties', 'VPs', 'requisites', 'custom_assets', 'icons_extensions'];

async function matrice(rubrique) {
  const cles = [];
  blockList.forEach(function (b) { if (b.putUnder === rubrique && !b.hidden && !b.noMenu && document.getElementById('image' + blockList.indexOf(b))) cles.push(b.putUnder + '/' + b.src); });
  function resume(id) {
    const l = aLayers[id]; if (!l) return null;
    const o = JSON.parse(JSON.stringify(l)); delete o.iNum; if (o._sm) delete o._sm.o;
    return o;
  }
  function lecture() {
    const t = T.textes(), e = T.equilibrage(), r = e.entree.r;
    const req = T.ids().map(function (i) { return aLayers[i]; }).filter(function (l) { return l && l.role === 'req'; })[0];
    return { description: t.description, effets: t.effects, badges: t.tags, prerequisTexte: req ? req.data : null,
      equilibrage: { elements: r.items.map(function (it) { return [it.key, it.qty, it.label].concat(it.prod ? ['prod'] : []); }), prerequis: r.requirement, echelle: r.scaling, moteur: r.engine, notes: e.entree.notes, zeros: e.zeros,
        valeur: e.calcul ? (e.calcul.value !== undefined ? e.calcul.value : e.calcul.total) : null, erreur: e.erreur } };
  }
  // Réglage ◀ ▶ / − / 👤 : sans effet (et sans erreur) sur un élément qui n'a pas cette barre.
  function regler(fn) { try { fn(); } catch (e) {} }
  async function essai(fn) {
    try { const id = await fn(); await T.pause(0); const lu = lecture(); return Object.assign({ calque: id ? resume(id) : null, nbCalques: T.ids().length }, lu); }
    catch (e) { return { erreur: String(e && e.message || e) }; }
  }
  const out = {};
  for (const cle of cles) {
    const o = out[cle] = {};
    o.corps = await essai(async function () { await T.demarrer('green_normal'); return T.clic(cle); });
    o.fois3 = await essai(async function () { await T.demarrer('green_normal'); const id = T.clic(cle); regler(function () { TMErgo.changeN(id, 1); TMErgo.changeN(id, 1); }); return aLayers[id] ? id : null; });
    o.x = await essai(async function () { await T.demarrer('green_normal'); const id = T.clic(cle); regler(function () { TMErgo.changeN(id, -1); }); return aLayers[id] ? id : null; });
    o.negatif = await essai(async function () { await T.demarrer('green_normal'); const id = T.clic(cle); regler(function () { TMErgo.toggleSm(id, 'neg'); }); return aLayers[id] ? id : null; });
    o.adversaire = await essai(async function () { await T.demarrer('red_normal'); const id = T.clic(cle); regler(function () { TMErgo.toggleSm(id, 'neg'); TMErgo.toggleSm(id, 'obg'); }); return aLayers[id] ? id : null; });
    o.production = await essai(async function () {
      await T.demarrer('green_normal'); const b = T.deposerBoite('production', 413, 760); const bx = aLayers[b];
      return T.deposer(cle, Math.round(bx.x + bx.width / 2), Math.round(bx.y + bx.height * 0.75)); });
    o.productionBaisse = await essai(async function () {
      await T.demarrer('green_normal'); const b = T.deposerBoite('production', 413, 760); const bx = aLayers[b];
      // Session 4, point 113 : la ligne du haut ne donne plus le signe, on clique « − » comme l'utilisateur.
      const id = T.deposer(cle, Math.round(bx.x + bx.width / 2), Math.round(bx.y + bx.height * 0.2)); regler(function () { TMErgo.toggleSm(id, 'neg'); }); return id; });
    o.prerequisMin = await essai(async function () {
      await T.demarrer('green_normal'); const q = T.clic('requisites/min_medium'); const c = T.centre(q);
      const id = T.deposer(cle, c.x, c.y); await T.pause(5); if (aLayers[id]) regler(function () { TMErgo.changeN(id, 1); }); return aLayers[id] ? id : null; });
    o.prerequisMax = await essai(async function () {
      await T.demarrer('green_normal'); const q = T.clic('requisites/max_big'); const c = T.centre(q);
      const id = T.deposer(cle, c.x, c.y); await T.pause(5); return aLayers[id] ? id : null; });
    o.actionCout = await essai(async function () {
      await T.demarrer('blue_normal'); const fl = T.ids().filter(function (i) { const l = aLayers[i]; return l.type === 'block' && blockList[l.iNum].src === 'arrow'; })[0]; const a = aLayers[fl];
      const id = T.deposer(cle, a.x - 70, Math.round(a.y + a.height / 2)); T.deposer('resources/card', a.x + a.width + 70, Math.round(a.y + a.height / 2)); return aLayers[id] ? id : null; });
    o.actionGain = await essai(async function () {
      await T.demarrer('blue_normal'); const fl = T.ids().filter(function (i) { const l = aLayers[i]; return l.type === 'block' && blockList[l.iNum].src === 'arrow'; })[0]; const a = aLayers[fl];
      T.deposer('misc/megacredit', a.x - 70, Math.round(a.y + a.height / 2)); const id = T.deposer(cle, a.x + a.width + 70, Math.round(a.y + a.height / 2)); return aLayers[id] ? id : null; });
    o.effetDeclencheur = await essai(async function () {
      await T.demarrer('blue_normal', { colon: true }); const dp = T.ids().filter(function (i) { const l = aLayers[i]; return l.type === 'block' && blockList[l.iNum].src === 'colon'; })[0]; const a = aLayers[dp];
      const id = T.deposer(cle, a.x - 70, Math.round(a.y + a.height / 2)); T.deposer('misc/megacredit', a.x + a.width + 70, Math.round(a.y + a.height / 2)); return aLayers[id] ? id : null; });
    o.effetGain = await essai(async function () {
      await T.demarrer('blue_normal', { colon: true }); const dp = T.ids().filter(function (i) { const l = aLayers[i]; return l.type === 'block' && blockList[l.iNum].src === 'colon'; })[0]; const a = aLayers[dp];
      T.deposer('tags/science', a.x - 70, Math.round(a.y + a.height / 2)); const id = T.deposer(cle, a.x + a.width + 70, Math.round(a.y + a.height / 2)); return aLayers[id] ? id : null; });
    o.pastillePV = await essai(async function () {
      await T.demarrer('green_normal', { vp: true }); const v = T.ids().map(function (i) { return aLayers[i]; }).filter(function (l) { return l.type === 'block' && blockList[l.iNum].putUnder === 'VPs' && blockList[l.iNum].src !== 'blank'; })[0];
      const id = T.deposer(cle, Math.round(v.x + v.width / 2), Math.round(v.y + v.height / 2)); return aLayers[id] ? id : null; });
    o.apresRessource = await essai(async function () { await T.demarrer('green_normal'); T.clic('resources/steel'); const id = T.clic(cle); return aLayers[id] ? id : null; });
    o.apresTuile = await essai(async function () { await T.demarrer('green_normal'); T.clic('tiles/city'); const id = T.clic(cle); T.clic('resources/plant'); return aLayers[id] ? id : null; });
    o.horizontale = await essai(async function () { await T.demarrer('prelude'); return T.clic(cle); });
  }
  return out;
}

module.exports = RUBRIQUES.map(function (r) { return { nom: r, args: r, page: matrice }; });
