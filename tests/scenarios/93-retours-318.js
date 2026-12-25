// Points 318 et 320 à 324 (24 décembre 2026) : prérequis retiré exprès, bilan cliquable, plusieurs cartes ajoutées et optimisées,
// lumière de l'optimisation = « Réglage auto », ligne d'ambiance. AUCUN appel réel : Claude et ChatGPT sont simulés.
'use strict';
const fs = require('fs');
const { CARTE_TEST, poserIA, serie, pretes } = require('./80-optimiser.js').outils;
const { DISQUE } = require('./89-retours-296.js').outils;
const { exporter } = require('./91-retours-307.js').outils;

const choisir = async (page, noms) => {
  const [choix] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-a="optimiser-ajout"]')]), b = fs.readFileSync(CARTE_TEST);
  await choix.setFiles(noms.map(name => ({ name, mimeType: 'image/jpeg', buffer: b }))); return choix.isMultiple();
};
async function tirer(page, id, dx, dy) {   // coin bas droit du cadre orange, à la souris
  const q = await page.evaluate(id => { T.selectionner(id); drawProject(); const f = TMErgo.frameRect(aLayers[id]), c = document.getElementById('cmcanvas'), r = c.getBoundingClientRect(), k = r.width / c.width; return { x: r.left + (f.x + f.w) * k, y: r.top + (f.y + f.h) * k, k }; }, id);
  await page.mouse.move(q.x, q.y); await page.mouse.down(); await page.mouse.move(q.x + dx * q.k / 2, q.y + dy * q.k / 2); await page.mouse.move(q.x + dx * q.k, q.y + dy * q.k); await page.mouse.up(); await page.waitForTimeout(100);
}
const bande = page => page.evaluate(() => [...document.querySelectorAll('#lot-bande .lb-v')].map(v => ((v.querySelector('.lb-optim, .lb-verif') || {}).textContent || '-') + (v.classList.contains('en-cours') ? ' (affichée)' : '')));
// Attend que la bande soit exactement dans cet état (v = à vérifier, p = prête, o = à optimiser) et que plus rien ne se prépare.
const attendreBande = (page, etat) => page.waitForFunction(e => [...document.querySelectorAll('#lot-bande .lb-v')].map(v => ({ 'à vérifier': 'v', 'prête': 'p', 'à optimiser': 'o' }[(v.querySelector('.lb-optim, .lb-verif') || {}).textContent] || '?')).join('') === e && !document.getElementById('tm-coulisses'), etat, { timeout: 60000 });

module.exports = [
  // 318 : l'encadré, ses icônes et son texte retirés (poubelle des calques) : rien à signaler, même s'il reste un encadré posé à la main.
  { nom: 'prerequis-retire-expres', page: async () => {
    const out = {}, manque = () => { drawProject(); saveToHistory(); autoSaveImmediately(); return TMComparaison.manques(JSON.parse(lastAutoSave)); };
    const jeter = f => { let id; while ((id = T.ids().find(i => f(aLayers[i])))) document.querySelector('#' + id + ' .layer-del').click(); };
    const cle = l => l.type === 'block' ? blockList[l.iNum].putUnder + '/' + blockList[l.iNum].src : '', encadre = l => /min_medium|max_big/.test(cle(l)) && !l._reqLibre;
    for (const cas of ['simple', 'avec un encadré posé à la main']) {
      await T.demarrer('green_normal'); T.clic('requisites/max_big'); T.deposer('tags/science', 280, 120); await T.pause(80);
      if (cas !== 'simple') { T.deposer('requisites/min_medium', 330, 860); await T.pause(80); }
      T.deselectionner(); const o = out[cas] = { avecPrerequis: manque() };
      jeter(encadre); await T.pause(80); o.encadreSeulRetire = manque();   // l'icône et « max » se voient encore, sans encadré : anomalie
      jeter(l => cle(l) === 'tags/science' || l.role === 'req'); await T.pause(80); o.toutRetire = manque();
      o.reste = T.ids().map(i => cle(aLayers[i])).filter(c => /requisites|science/.test(c));
    }
    return out;
  } },
  // 320 : une carte « À regarder » s'ouvre d'un clic ; la liste reste (point 336), la bande repliée se déplie et montre la carte.
  { nom: 'bilan-cartes-cliquables', noeud: async page => {
    const out = {}; await serie(page); await page.evaluate(DISQUE);
    await page.evaluate(async () => {
      for (let n = 1; n <= 3; n++) { await T.demarrer('green_normal'); T.clic('requisites/min_medium'); T.deposer('resources/plant', 250, 120); await T.pause(80); TMErgo.applyTitle('Carte ' + n); TMNum.depuisSauvegarde({ serie: 'B', num: n }); T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately(); await TMCartes.enregistrer(true); await TMCartes.marquer({ valide: true }); }
      const r = (await TMCartes.liste()).find(x => x.num === 2), l = JSON.parse(r.json); l.splice(l.findIndex(c => /min_medium/.test(c.cle || '')), 1); r.json = JSON.stringify(l); await TMCartes.ecrireCarte(r);
    });
    out.bilan = (await exporter(page)).bilan; await page.evaluate(() => document.querySelector('[data-a="plier"]').click()); await page.waitForTimeout(300);
    out.boutons = await page.evaluate(() => [...document.querySelectorAll('.es-ouvrir')].map(b => b.textContent));
    await page.click('.es-ouvrir'); await page.waitForTimeout(1200);
    out.apres = await page.evaluate(() => ({ listeEncoreLa: document.querySelectorAll('#export-serie .es-ouvrir').length, titre: TMErgo.cardTexts().title, bande: document.querySelector('.lb-v.en-cours .lb-nom').textContent, selection: selectedLayerId || null }));
    return out;
  } },
  // 321 : sept images choisies ; la suivante préparée d'avance (point 338), sans toucher à la carte affichée ; la suite quand on avance.
  { nom: 'ajouter-et-optimiser-plusieurs', noeud: async page => {
    const { journal } = await poserIA(page), out = {}, n = m => journal.filter(x => x.includes(m)).length; await serie(page); await page.evaluate(() => localStorage.setItem('tm_optim_avance_490', '0'));
    out.plusieurs = await choisir(page, ['zebre.jpg', 'b2.jpg', 'a1.jpg', 'c9.jpg', 'd.jpg', 'e.jpg', 'f.jpg']);
    await page.waitForSelector('.tm-dialogue'); out.question = await page.evaluate(() => document.querySelector('.tm-dialogue').innerText.split('\n').map(x => x.trim()).filter(Boolean)); out.rienAvantOui = journal.length;
    await page.click('.tm-dialogue .btn-o, .tm-dialogue .tm-paye, .tm-dialogue .btn-p'); await pretes(page, 1);
    const carte = () => page.evaluate(() => JSON.stringify(T.ids().map(i => aLayers[i])) + undoIndex + TMCartes.courante()), avant = await carte();
    await attendreBande(page, 'vpooooo'); await page.waitForTimeout(2500); out.uneDavance = await bande(page); out.carteAfficheeIntacte = (await carte()) === avant;
    out.fichiers = await page.evaluate(async () => TMSeries.cartesVue().map(c => TMNum.codePour(c.serie, c.num) + ' ' + c.fichier));
    out.appels = { lectures: n('lecture de la carte'), associations: n('associations'), images: n('image : ') };
    // La deuxième s'ouvre avec sa proposition déjà là ; une carte de plus se prépare.
    const a0 = n('associations'), ouvrir = async i => {   // attend que la carte affichée ait vraiment changé : sinon pretes() lirait encore la précédente
      const de = await page.evaluate(k => { const c = TMCartes.courante(); document.querySelectorAll('#lot-bande .lb-v .lb-img')[k].click(); return c; }, i);
      await page.waitForFunction(c => TMCartes.courante() !== c, de, { timeout: 15000 });
    };
    await ouvrir(1); await pretes(page, 1); out.deuxieme = await page.evaluate(() => { const s = TMOptim.etat(); return { titre: TMErgo.cardTexts().title, position: s.pos, propositions: s.associations.map(a => a.etat), dessin: !!TMErgo.artLayer()._sujet, place: !!aLayers.dragdropdiv0._place, ecran: document.body.classList.contains('opt-vue') }; });
    await attendreBande(page, 'vvpoooo'); await page.waitForTimeout(1500); out.apres = await bande(page); out.associationsEnPlus = n('associations') - a0;
    // Site rouvert : rien n'est refait. Dernière carte, pas encore préparée : ouverte directement, elle s'optimise à l'écran.
    await page.evaluate(() => TMCartes.enregistrer(true)); const a1 = n('associations'); await page.reload(); await attendreBande(page, 'vvpoooo'); await page.waitForTimeout(2500); out.apresF5 = [await bande(page), n('associations') - a1];
    await ouvrir(6); await pretes(page, 1); await attendreBande(page, 'vvpooov'); out.derniere = [await bande(page), n('associations') - a1]; return out;
  } },
  // 322 : la lumière posée par l'optimisation est celle du bouton « Réglage auto », sur l'illustration d'origine comme sur la nouvelle.
  { nom: 'optimisation-lumiere-reglage-auto', noeud: async page => {
    await poserIA(page); await serie(page); const out = {};
    const memes = () => page.evaluate(async () => { const l = () => JSON.stringify(TMErgo.artLayer()._lum || null), a = l(); document.querySelector('[data-zr="auto"]').click(); await T.pause(200); return { optimisation: a, bouton: l() }; });
    await choisir(page, ['carte.jpg']); await pretes(page, 1); out.nouvelle = await memes();
    await page.evaluate(() => { ['titre', 'ambiance', 'illustration'].forEach(k => { const c = document.querySelector('[data-opt-case="' + k + '"]'); if (c.checked) c.click(); }); });
    await choisir(page, ['carte.jpg']); await page.waitForFunction(() => TMOptim.etat() && !TMOptim.etat().actif && TMOptim.etat()._place && !TMOptim.etat()._installe, null, { timeout: 25000 }); await page.waitForTimeout(700); out.origine = await memes(); return out;
  } },
  // 323 : cadre de l'ambiance élargi ou rétréci à la souris, puis « Centrer » : la petite ligne, déjà au milieu, ne bouge pas.
  { nom: 'ambiance-centrer-ligne-fixe', noeud: async page => {
    const out = {}, centrer = id => page.evaluate(async i => { T.selectionner(i); await T.pause(80); document.getElementById('cadre-centrer').click(); await T.pause(100); }, id);
    for (const vp of [false, true]) for (const dx of [-110, -16, 40]) {
      const id = await page.evaluate(async vp => { await T.demarrer('green_normal', { vp }); const r = TMErgo.roles(); if (vp) TMErgo.layoutFlavor(); TMErgo.applyFlavor('Une phrase courte'); drawProject(); await T.pause(80); return r.flavor; }, vp);
      const m = () => page.evaluate(id => { const f = TMErgo.frameRect(aLayers[id], true), n = aLayers[TMErgo.roles().line]; return { cadre: Math.round(f.x + f.w / 2), ligne: Math.round(n.x + n.len / 2), y: n.y }; }, id);
      const depart = await m(); await tirer(page, id, dx, 0); const tire = await m();
      await centrer(id); const centre = await m(); await centrer(id);
      out[(vp ? 'avec PV' : 'sans PV') + ', largeur ' + dx] = { depart, tire, centre, deuxiemeClic: JSON.stringify(await m()) === JSON.stringify(centre) };
    }
    return out;
  } },
  // 324 : prérequis d'un badge : le nom du badge reste au singulier, pour tous les badges, avec 1 ou 2 exemplaires.
  { nom: 'prerequis-badge-au-singulier', page: async () => {
    const out = {}, noms = blockList.filter(b => b.putUnder === 'tags' && !b.hidden && b.src !== 'event' && b.src !== 'multitag').map(b => b.src);
    for (const s of noms) { await T.demarrer('green_normal'); T.clic('requisites/min_medium'); const p = []; for (let n = 1; n <= 2; n++) { T.deposer('tags/' + s, 250, 120); await T.pause(20); p.push(T.description ? T.description() : TMErgo.cardTexts().description); } out[s] = p; }
    return out;
  } }
];
module.exports.outils = { choisir, bande, attendreBande };
