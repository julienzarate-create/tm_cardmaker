// Points 657 à 673 (28 décembre 2026) : 4 titres à la fois, largeur du prérequis, phrases, espacement harmonieux. AUCUN appel réel.
'use strict';
const AIDES = require('./20-editeur.js').AIDES, aides = page => page.evaluate(a => { (0, eval)('(' + a + ')')(); }, AIDES);
// Point de la carte (pixels du modèle) -> point de l'écran.
const ecran = (page, x, y) => page.evaluate(([x, y]) => { const c = document.getElementById('cmcanvas'); c.scrollIntoView({ block: 'start' }); const r = c.getBoundingClientRect(); return [r.left + x * r.width / c.width, r.top + y * r.height / c.height]; }, [x, y]);

module.exports = [
  // 663, 664, 666, 671 : phrases automatiques.
  { nom: 'phrases-664-666-671', noeud: async page => aides(page).then(() => page.evaluate(async () => {
    const out = {}, E = TMErgo, d = () => { E.refreshTexts(); return T.textes().description; };
    await T.demarrer('green_normal'); T.clic('misc/award'); out.recompense = d();
    await T.demarrer('green_normal'); let o = T.deposer('tiles/ocean', 400, 800); aLayers[o]._sm.neg = true; out.retrait1 = d(); E.changeN(o, 1); out.retrait2 = d();
    const six = ['megacredit', 'steel', 'titanium', 'plant', 'power', 'heat'];
    await T.demarrer('green_normal'); let b = T.deposerBoite('production', 400, 800); six.slice(0, 5).forEach(s => T.dansBoite(b, (s === 'megacredit' ? 'misc/' : 'resources/') + s)); out.cinq = d(); T.dansBoite(b, 'resources/heat'); out.six = d();
    for (const n of [1, 3]) { await T.demarrer('green_normal'); T.clic('requisites/max_big'); E.setTagMode('req'); const q = T.clic('tiles/ocean'); E.setTagMode('top'); if (n > 1) E.changeN(q, n - 1); out['max' + n] = d(); }
    return out;
  })) },
  // 658 : la boîte de production réglée à la main suit de nouveau son contenu dès qu'il change ; le prérequis aussi.
  { nom: 'largeurs-658', noeud: async page => aides(page).then(() => page.evaluate(async () => {
    const out = {}, E = TMErgo;
    await T.demarrer('green_normal'); const b = T.deposerBoite('production', 400, 800); T.dansBoite(b, 'resources/steel');
    const B = aLayers[b]; B.width += 60; drawProject(); out.main = [!!B._manual, B.width]; drawProject(); out.reste = [!!B._manual, B.width];
    T.dansBoite(b, 'resources/plant'); out.suit = [!!B._manual, B._manSig === undefined, B.width];
    await T.demarrer('green_normal'); T.clic('requisites/min_medium'); E.setTagMode('req'); T.clic('tags/science'); E.setTagMode('top');
    const q = aLayers[E.roles().reqBox], w0 = q.width, h0 = q.height; E.reqLargeur(w0 + 90); out.tire = [q.width - w0, q.height === h0]; drawProject(); E.refreshTexts(); out.garde = q.width - w0;
    E.setTagMode('req'); T.clic('tags/earth'); E.setTagMode('top'); out.apresAjout = [q._larg === undefined, q.width > w0];
    return out;
  })) },
  // 659 : double-clic = encadré sélectionné, poignée du bord droit ; simple clic = écriture.
  { nom: 'prerequis-double-clic', image: true, noeud: async page => {
    await aides(page);
    const p = await page.evaluate(async () => { await T.demarrer('green_normal'); T.clic('requisites/max_big'); TMErgo.setTagMode('req'); T.clic('tags/science'); TMErgo.setTagMode('top'); await T.attendreImages(); T.deselectionner(); drawProject(); const b = aLayers[TMErgo.roles().reqBox]; return { x: b.x, y: b.y, w: b.width, h: b.height }; });
    const etat = () => page.evaluate(() => { const b = aLayers[TMErgo.roles().reqBox]; return { encadre: selectedLayerId === TMErgo.roles().reqBox, ecrit: !!TMErgo.texteEnEdition(), w: b.width, h: b.height, x: b.x }; });
    await page.waitForTimeout(500);   // la page finit de se mettre en place
    const out = {}; let [x, y] = await ecran(page, p.x + p.w * 0.45, p.y + p.h / 2);
    await page.mouse.dblclick(x, y); await page.waitForTimeout(400); const e1 = await etat(); out.double = [e1.encadre, e1.ecrit];
    let [hx, hy] = await ecran(page, p.x + p.w, p.y + p.h / 2), [hx2] = await ecran(page, p.x + p.w + 100, p.y);
    await page.mouse.move(hx, hy); await page.mouse.down(); await page.mouse.move((hx + hx2) / 2, hy); await page.mouse.move(hx2, hy); await page.mouse.up(); await page.waitForTimeout(400);
    const e2 = await etat(); out.tire = [Math.abs(e2.w - p.w - 100) <= 2, e2.h === p.h, e2.x === p.x, e2.encadre, e2.ecrit];
    [x, y] = await ecran(page, p.x + p.w * 0.45, p.y + p.h / 2); await page.mouse.click(x, y); out.simple = await page.waitForFunction(() => TMErgo.texteEnEdition(), null, { timeout: 5000 }).then(() => true, () => false);
    await page.evaluate(() => { TMErgo.fermerTexteSurCarte(); TMErgo.selectId(TMErgo.roles().reqBox); drawProject(); });
    return out;
  } },
  // 673 : dernière disposition des flèches ◀ ▶, carte harmonisée puis carte optimisée.
  { nom: 'espacement-harmonieux', image: true, noeud: async page => aides(page).then(() => page.evaluate(async () => {
    const out = {}, E = TMErgo;
    await T.demarrer('green_normal'); const a = T.clic('resources/plant'), b = T.clic('tiles/ocean'), c = T.clic('resources/card'), l = [a, b, c].map(i => aLayers[i]);
    E.writeAllTexts(); await T.attendreImages();
    const ecarts = () => { const s = l.slice().sort((p, q) => p.x - q.x); return [s[1].x - s[0].x - s[0].width, s[2].x - s[1].x - s[1].width]; }, tailles = () => JSON.stringify(l.map(i => [i.width, i.height]));
    E.harmonize(0); const t0 = tailles(), txt = T.textes().description, x0 = JSON.stringify(l.map(i => [i.x, i.y]));
    E.harmoVersion(-1); const g = ecarts(); out.harmonisee = [document.getElementById('harmo-ver').textContent, Math.abs(g[0] - g[1]) <= 2, tailles() === t0, T.textes().description === txt];
    E.harmoVersion(1); out.retour = JSON.stringify(l.map(i => [i.x, i.y])) === x0;
    E.optimiserPlace(true); const t1 = tailles(); E.harmoVersion(-1); const g2 = ecarts(), m = document.getElementById('harmo-ver').textContent.split('/');
    out.optimisee = [m[0] === m[1], Math.abs(g2[0] - g2[1]) <= 2, tailles() === t1, T.textes().description === txt, !!aLayers.dragdropdiv0._placeH];
    T.deselectionner(); drawProject(); return out;
  })) },
  // 657 : un titre déjà montré ne revient pas.
  { nom: 'titres-deja-vus', noeud: async page => aides(page).then(() => page.evaluate(async () => {
    await T.demarrer('green_normal'); const a0 = TMOptim.montres; TMOptim.montres = k => k === 't' ? ['Déjà Là'] : [];
    try { return { vus: TMAssist.vus('t'), bouton: document.body.textContent.indexOf('10 titres') < 0 }; } finally { TMOptim.montres = a0; }
  })) }
];
