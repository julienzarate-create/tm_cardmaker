// Points 275 à 279 (23 décembre 2026) : titres à 50 sur les nouvelles cartes, rangées « icône / icône » lues entières, réglages
// rapides du texte sélectionné, « −1 » écrit dans la pièce M€ (mêmes textes que « − » devant), page d'accueil. AUCUN appel réel :
// les fiches de lecture sont écrites à la main, comme l'IA les renvoie.
'use strict';
const { FICHES, ic, sy, poserIA, serie } = require('./80-optimiser.js').outils;

const AIDES = require('./20-editeur.js').AIDES, aides = page => page.evaluate(a => { (0, eval)('(' + a + ')')(); }, AIDES);

const mc = v => ic('misc/megacredit', { value: v });
const carte = (items, plus) => Object.assign({}, FICHES.mimetiques, { vp: null, requirement: null, tags: ['science', 'science'], body: [{ zone: 'effect', items }] }, plus || {});
const LECTURES = {
  recherche: carte([ic('tags/plant'), sy('/'), ic('tags/animal'), sy('/'), ic('tags/microbe'), sy(':'), mc('-1')]),
  biodiversite: carte([ic('resources/microbe'), sy('*'), sy('/'), ic('resources/animal'), sy('*'), sy(':'), mc('1')], { tags: ['microbe'] }),
  barresDoublees: carte([sy('/'), ic('tags/microbe'), sy('/'), sy('/'), ic('tags/animal'), sy('/'), sy(':'), mc('−2')]),
  rangeeMalClassee: carte([], { body: [{ zone: 'body', items: [ic('tags/plant'), sy('/'), ic('tags/animal'), sy(':'), mc('-1')] }] })
};

module.exports = [
  // 276 et 278 : quel que soit « Un clic place dans : », la rangée reste entière dans l'effet, sans rien au-dessus ni en Prérequis.
  { nom: 'lecture-des-rangees-avec-barres', image: true, noeud: async page => page.evaluate(async lectures => {
    const out = {}; await T.demarrer('green_normal');
    for (const mode of ['top', 'body', 'req', 'vp']) for (const nom of Object.keys(lectures)) {
      tagMode = mode; await TMImport.creer(lectures[nom]); await T.pause(120); TMErgo.optimiserPlace(true);
      const l = T.ids().map(i => aLayers[i]).filter(x => x.type === 'block' && !/^(templates|VPs)$/.test(blockList[x.iNum].putUnder)), cle = x => blockList[x.iNum].putUnder + '/' + blockList[x.iNum].src;
      const rangee = l.filter(x => x.y > 200 && x.y < 420).sort((a, b) => a.x - b.x).map(x => cle(x) + (x._sm && x._sm.negIn ? ' -' + x._sm.n : ''));
      const r = { rangee, badges: l.filter(x => x.y < 120 && /^tags\//.test(cle(x))).length, prerequis: l.filter(x => x._inReq).length, ailleurs: l.filter(x => x.y >= 420).length, modeGarde: tagMode === mode };
      if (mode === 'top') out[nom] = r; else out[nom + ' (' + mode + ')'] = JSON.stringify(r) === JSON.stringify(out[nom]) ? 'pareil' : r;
    }
    tagMode = 'top'; await TMImport.creer(lectures.recherche); TMErgo.optimiserPlace(true); T.deselectionner(); await T.attendreImages(); drawProject(); return out;
  }, LECTURES) },
  // 279 : 1, −1, −2… dans la pièce ; mêmes textes et même équilibrage que « − » devant la pièce.
  { nom: 'moins-dans-la-piece', image: true, noeud: async page => aides(page).then(() => page.evaluate(async () => {
    const out = {}, sm = id => { const s = aLayers[id]._sm || {}; return [s.x || s.n || 1, s.neg ? (s.negIn ? 'dedans' : 'dehors') : 'plus'].join(' '); };
    const lire = () => { TMErgo.refreshTexts(); const t = T.textes(), e = T.equilibrage(); return JSON.stringify([t.description, t.effects, e.entree.r.items, e.entree.r.engine, e.entree.r.scaling, e.calcul]); };
    await T.demarrer('green_normal'); const c = T.clic('misc/megacredit'); out.suite = [sm(c)];
    for (const d of [-1, -1, -1, 1, 1, 1, 1]) { TMErgo.changeN(c, d); out.suite.push(sm(c)); }
    TMErgo.changeN(c, -4); out.corps = { etat: sm(c), description: T.textes().description }; let a = lire(); TMErgo.toggleSm(c, 'neg'); out.corps.dehors = sm(c); out.corps.pareil = lire() === a;
    TMErgo.toggleSm(c, 'neg'); TMErgo.setSm(c, 'x', 'X'); out.boutonX = sm(c);
    // Boîte de production : inchangé.
    T.deselectionner(); const b = T.deposerBoite('production', 300, 900), p = T.dansBoite(b, 'misc/megacredit'); TMErgo.changeN(p, -1); out.boite = sm(p);
    // Autre ressource : inchangé.
    await T.demarrer('green_normal'); const r = T.clic('resources/plant'); TMErgo.changeN(r, -1); out.plante = sm(r);
    // Rangée d'effet d'une carte bleue.
    await T.demarrer('blue_normal'); const f = T.ancre('arrow'); T.gaucheDe(f, 'tags/plant'); const m = T.droiteDe(f, 'misc/megacredit'); TMErgo.changeN(m, -1); TMErgo.changeN(m, -1);
    a = lire(); out.effet = { etat: sm(m), textes: T.textes().effects }; TMErgo.toggleSm(m, 'neg'); out.effet.dehors = sm(m); out.effet.pareil = lire() === a; TMErgo.toggleSm(m, 'neg'); TMErgo.toggleSm(m, 'neg'); TMErgo.changeN(m, 1);
    TMErgo.toggleSm(m, 'neg'); TMErgo.changeN(m, -3); out.effet.fin = sm(m); await T.attendreImages(); T.deselectionner(); drawProject(); return out;
  })) },
  // 279 : l'image exportée d'une carte « −2 » relue sans IA (« Analyser une série ») donne la même pièce.
  { nom: 'moins-dans-la-piece-relu-sur-une-image', noeud: async page => aides(page).then(() => page.evaluate(async () => {
    const out = {};
    for (const n of [-1, -2, 3]) {
      await T.demarrer('green_normal'); const c = T.clic('misc/megacredit'); TMErgo.changeN(c, n < 0 ? n : n - 1); T.habiller(8, 'Remise', ''); await T.attendreImages(); T.deselectionner(); drawProject();
      const b = await (await fetch(T.png())).blob(), r = await TMReco.lireFichier(new File([b], 'carte.png', { type: 'image/png' }));
      out[n] = r.couches.filter(l => l.cle === 'misc/megacredit').map(l => l._sm);
    }
    return out;
  })) },
  // 275 : 50 sur les nouvelles cartes projet et Préludes ; une carte à 46 garde 46 ; un titre long se réduit encore.
  { nom: 'titres-a-50', noeud: async page => page.evaluate(async () => {
    const out = {}, t = () => aLayers[TMErgo.roles().title];
    for (const m of ['green_normal', 'green_big_bottom', 'blue_normal', 'blue_big_top', 'red_normal', 'red_small_bottom', 'prelude']) { await T.demarrer(m); out[m] = [t().height, TMErgo.titreDefaut(t())]; }
    await T.demarrer('green_normal'); out.titres = {};
    for (const x of ['Remise', 'Contrat de biodiversité', 'Centre de recherche génétique']) { TMErgo.applyTitle(x); out.titres[x] = [t().height, TMErgo.titreVue(t()).height]; }
    t().height = 46; swapTemplate('blue_normal'); await T.pause(40); TMErgo.applyTitle('Remise'); out.ancienneTaille = t().height; return out;
  }) },
  // 277 : réglages rapides du texte sélectionné, sous les avis.
  { nom: 'reglages-du-texte-selectionne', noeud: async page => {
    await page.setViewportSize({ width: 1886, height: 900 }); await page.evaluate(() => localStorage.setItem('tm_zoom_auto', '1')); await poserIA(page); await serie(page);
    await page.evaluate(f => { TMImport.creer(f); return TMCartes.enregistrer(true); }, FICHES.mimetiques); await page.waitForTimeout(700);
    const out = {}, vue = () => page.evaluate(() => { const b = document.querySelector('[data-z="texte"]'), a = document.querySelector('[data-z="avis"]').getBoundingClientRect(), r = b.getBoundingClientRect(); return r.width ? { boutons: [...b.querySelectorAll('button')].map(x => x.textContent + (x.disabled ? ' (grisé)' : '')), taille: (b.querySelector('.zr-tx-taille span') || {}).textContent, sousLesAvis: r.top >= a.bottom } : 'absente'; });
    const clic = a => page.click('[data-zr="tx-' + a + '"]'), mesure = r => page.evaluate(r => { const l = aLayers[TMErgo.roles()[r]], f = TMErgo.frameRect(l); return { police: l.height, aligne: l.justify, milieu: Math.round(f.x + f.w / 2), largeur: f.w, hauteur: f.h, selection: selectedLayerId === TMErgo.roles()[r] }; }, r);
    out.rien = await vue();
    for (const r of ['title', 'flavor', 'effect', 'description']) {
      await page.evaluate(r => T.selectionner(TMErgo.roles()[r]), r); await page.waitForTimeout(600); const o = out[r] = { vue: await vue(), avant: await mesure(r) };
      if (r === 'title' || r === 'flavor') { await clic('moins'); await clic('moins'); o.moins2 = (await mesure(r)).police; await clic('plus'); o.plus1 = (await mesure(r)).police; await clic('defaut'); o.defaut = await mesure(r); }
      if (r !== 'title') { await clic('centrer'); o.centre = await mesure(r); }
      if (r === 'effect' || r === 'description') { await clic('etroit'); await clic('etroit'); o.etroit = await mesure(r); await clic('large'); await clic('haut'); o.haut = await mesure(r); }
    }
    await page.evaluate(() => { T.selectionner(TMErgo.roles().cost); }); await page.waitForTimeout(600); out.cout = await vue();
    await page.evaluate(() => { T.selectionner(TMErgo.roles().title); }); await page.waitForTimeout(600); await page.evaluate(() => T.deselectionner()); await page.waitForTimeout(600); out.deselection = await vue(); return out;
  } },
  // Page d'accueil : logo sans planète, Mars et Soleil en relief, terraformation au bout de deux minutes, choc d'astéroïde.
  { nom: 'accueil-mars-et-soleil', noeud: async page => {
    const out = {}; await page.evaluate(() => { showStart(); }); await page.waitForTimeout(1500);
    out.logo = await page.evaluate(() => [...document.querySelectorAll('#start-screen img')].map(i => i.getAttribute('src').split('?')[0]).filter(s => /logo/.test(s)));
    out.astres = await page.evaluate(() => ['.ac-mars-gl', '.ac-soleil-gl', '.ac-impacts'].map(s => s + ' ' + !!document.querySelector(s)));
    out.etapes = await page.evaluate(() => [0, 30, 60, 90, 120].map(s => { const e = TMAstres.etapes(s), o = {}; Object.keys(e).forEach(k => { o[k] = Math.round(e[k] * 100) / 100; }); return o; }));
    return out;
  } }
];
