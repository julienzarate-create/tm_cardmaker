// Points 340 à 356 (24 décembre 2026) : panneau « Claude propose » qui défile, carte suivante après validation, titres sans article, fin
// d'enregistrement claire, et la nouvelle fenêtre « Analyser la série » (filtres, tolérance, solutions, plan). AUCUN appel réel.
'use strict';
const { poserIA, serie, pretes, demanderAvis } = require('./80-optimiser.js').outils;
const { choisir } = require('./93-retours-318.js').outils;
const photo = async (page, nom) => { if (process.env.PHOTO) await page.screenshot({ path: process.env.PHOTO + nom + '.png' }); };

// Vingt-six cartes de la série B : trop de badges Plante et de cartes à 2 badges, trop de prérequis, pas de carte chère.
const CARTES = async () => {
  const G = 'green_normal', B = 'blue_normal', R = 'red_normal', L = [];
  for (let i = 0; i < 9; i++) L.push([G, ['plant', 'building'], 12, 'prod', i < 7 ? 'min' : '', 'Serre ' + i]);
  for (let i = 0; i < 4; i++) L.push([G, ['plant'], 14, 'oxygen', 'min', i ? 'Prairie ' + i : 'Laboratoire de botanique']);
  for (let i = 0; i < 4; i++) L.push([B, ['microbe', 'building'], 15, 'rien', '', 'Culture ' + i]);
  L.push([R, ['event'], 9, 'attaque', '', 'Pluie acide'], [R, ['event', 'space'], 21, 'mixte', '', 'Convoi'], [G, ['city'], 18, 'cite', '', 'Quartier'], [G, ['plant'], 23, 'foret', 'max', 'Bois'], [G, ['building'], 11, 'speciale', '', 'Carrière'],
    [G, ['space'], 12, 'rien', '', 'Phare'], [G, [], 10, 'rien', '', 'Dunes'], [G, ['power'], 16, 'prod', '', 'Pile'], [G, ['science', 'plant'], 13, 'rien', '', 'Herbier']);
  for (let n = 0; n < L.length; n++) {
    const [tpl, tags, cout, eff, req, titre] = L[n];
    await T.demarrer(tpl); tags.filter(t => t !== 'event').forEach(t => T.clic('tags/' + t));
    if (eff === 'prod') { const b = T.deposerBoite('production', 300, 760); T.deposer(n % 2 ? 'resources/plant' : 'misc/megacredit', 300, 760); void b; }
    if (eff === 'oxygen') T.clic('globalparameters/oxygen');
    if (eff === 'mixte') { T.clic('globalparameters/temperature'); T.clic('resources/titanium'); }
    if (eff === 'cite') T.clic('tiles/city'); if (eff === 'foret') T.clic('tiles/greenery'); if (eff === 'speciale') T.clic('tiles/special');
    if (eff === 'attaque') { T.clic('resources/plant'); const l = Object.values(aLayers).filter(x => x.type === 'block' && blockList[x.iNum].src === 'plant').pop(); l.obg = true; l._sm = { n: 3, neg: true }; }
    if (req) { T.clic(req === 'max' ? 'requisites/max_big' : 'requisites/min_medium'); T.deposer('globalparameters/oxygen', 250, 120); }
    await T.pause(20); TMErgo.applyTitle(titre); TMErgo.applyCost(cout); TMNum.depuisSauvegarde({ serie: 'B', num: n + 1 }); T.deselectionner && T.deselectionner(); drawProject(); saveToHistory();
    TMCartes.commencee && TMCartes.commencee(); await TMCartes.enregistrer(true);
  }
  await TMSeries.majBande();
};
const preparerSerie = async page => { await serie(page); await page.evaluate(CARTES); };
const analyser = async page => {
  await page.evaluate(async () => { const l = (await TMSeries.cartesDeLaSerie('B')).filter(c => !c.attente); await TMSerie.ouvrirDansBande('B', l.map(c => c.id)); });
  await page.waitForTimeout(300);
};
const bande = page => page.evaluate(() => ({ visibles: [...document.querySelectorAll('#lot-bande .lb-v[data-id]')].filter(v => v.offsetParent).length, pastilles: [...document.querySelectorAll('.sb-filtre')].map(x => x.innerText.replace(/\s+/g, ' ')) }));
const texte = (page, sel) => page.evaluate(s => [...document.querySelectorAll(s)].map(x => x.innerText.replace(/\s*\n\s*/g, ' | ')), sel);
const curseur = async (page, v) => { await page.evaluate(x => { const r = document.getElementById('sr-tol'); r.value = x; r.oninput(); }, v); await page.waitForTimeout(400); };

module.exports = [
  // 340 : fenêtre basse : le panneau des avis défile jusqu'à sa dernière ligne et ne recouvre aucun bouton.
  { nom: 'avis-defilables-petite-fenetre', noeud: async page => {
    const out = {}, long = { ok: false, puces: ['Le prix est trop bas pour ce que fait la carte', 'Le badge ne sert à rien ici', 'La carte se joue trop tôt'], solution: 'Monte le prix de 3 M€ et retire un badge. '.repeat(4), details: 'x', appliquer: [] };
    await poserIA(page, { synthese: { style: 'classique', verdict: 'À revoir. '.repeat(6), equilibrage: long, jouer: long, composition: long, coherence: Object.assign({ controles: [] }, long) } }); await serie(page); await choisir(page, ['a.jpg']); await pretes(page, 2); await demanderAvis(page); await page.click('#pli-gauche'); await page.click('#pli-calques'); await page.waitForTimeout(500);
    for (const [l, h] of [[1600, 1000], [1400, 700], [1280, 580]]) {
      await page.setViewportSize({ width: l, height: h }); await page.waitForTimeout(700);
      out[l + ' x ' + h] = await page.evaluate(() => {
        const a = document.getElementById('zr-avis'); a.scrollTop = 1e6; const r = a.getBoundingClientRect(), d = a.lastElementChild.getBoundingClientRect(), blocs = [...document.querySelectorAll('#zone-rapide [data-z]')].filter(b => b.offsetParent && !b.contains(a) && b !== a).map(b => b.getBoundingClientRect());
        return { defile: a.scrollHeight > a.clientHeight + 1, dansLaFenetre: r.bottom <= innerHeight + 1, derniereLigneVisible: d.bottom <= r.bottom + 2, chevauche: blocs.some(b => b.height && b.left < r.right - 1 && b.right > r.left + 1 && b.top < r.bottom - 1 && b.bottom > r.top + 1) };
      });
      await photo(page, 'z' + h);
    }
    return out;
  } },
  // 341 : valider ouvre la suivante non validée (les validées sont sautées, les cartes filtrées aussi) ; après la dernière, on reste.
  { nom: 'valider-ouvre-la-carte-suivante', noeud: async page => {
    const out = {}; await serie(page);
    await page.evaluate(async () => { for (let n = 1; n <= 5; n++) { await T.demarrer('green_normal'); TMErgo.applyTitle('Carte ' + n); TMNum.depuisSauvegarde({ serie: 'B', num: n }); T.deselectionner(); drawProject(); saveToHistory(); await TMCartes.enregistrer(true); } await TMSeries.majBande(); });
    const ouvrir = async n => { await page.evaluate(k => document.querySelectorAll('#lot-bande .lb-v[data-id]')[k - 1].click(), n); await page.waitForTimeout(900); }, titre = () => page.evaluate(() => TMErgo.cardTexts().title);
    const valider = async () => { await page.evaluate(() => TMSeries.basculerValide()); await page.waitForTimeout(1200); return titre(); };
    await ouvrir(2); out.valide2 = await valider(); await ouvrir(1); out.valide1 = await valider(); out.valide3 = await valider(); out.valide4 = await valider(); out.valide5 = await valider();
    return out;
  } },
  // 342 : l'article du début est retiré d'un titre PROPOSÉ, gardé pour une référence ; jamais touché au milieu ni collé à un autre mot.
  { nom: 'titres-sans-article', page: async () => [['Le moulin à carbone'], ['L’orage'], ["L'essaim"], ['Les dunes'], ['La pile à dividendes'], ['Une nuit polaire'], ['Des racines'], ['Lestage'], ['Lac de Côme'], ['Unité 7'], ['Le'], ['Les bronzés font du ski', true], ['Éclosion']].map(([t, r]) => t + ' : ' + sansArticle(t, r)) },
  { nom: 'analyse-serie-grande-fenetre', noeud: async page => {
    const out = {}; await preparerSerie(page); await analyser(page); await photo(page, '1');
    out.evaluees = await page.evaluate(() => TMSerie.etat().cartes.filter((c, i) => [0, 1, 9, 17, 18, 19, 20, 21].includes(i)).map(c => [c.titre, c.cout, c.req, c.params, c.prodRes, c.gains, c.retire, [c.ville, c.speciale, c.foret], c.pvFixe]));
    out.place = await page.evaluate(() => { const m = document.querySelector('#serie-overlay .modal').getBoundingClientRect(), z = document.getElementById('serie-zone').getBoundingClientRect(), b = document.getElementById('sr-body'); return { sousLaBande: Math.round(m.top) >= Math.round(z.bottom) - 1, pleineLargeur: m.width === innerWidth, jusquEnBas: Math.round(m.bottom) === innerHeight, deborde: b.scrollWidth > b.clientWidth + 1 }; });
    out.ordre = await page.evaluate(() => [...document.querySelectorAll('#sr-body .sr-titre, #sr-body .sr-resume2 .sr-h')].map(x => x.innerText));
    out.resume = await texte(page, '.sr-resume2'); out.jauges = await texte(page, '.sr-j'); out.solutions = await texte(page, '.sr-solu');
    await page.evaluate(() => TMSerie.setExpert(true)); await analyser(page); out.expert = await page.evaluate(() => [...document.querySelectorAll('#sr-body .sr-titre')].map(x => x.innerText)); out.valeur = await texte(page, '#sr-valeur');
    out.jamaisDesequilibree = await page.evaluate(() => /plus déséquilibrée|Retoucher|changer (son|le) coût/i.test(document.getElementById('sr-body').innerText)); await photo(page, '2');
    return out;
  } },
  // 345 : même famille = OU, familles différentes = ET, second clic = retiré, « Tout afficher » ; ouvrir une carte range la fenêtre, le filtre reste.
  { nom: 'analyse-serie-filtre-de-la-bande', noeud: async page => {
    const out = {}, clic = async k => { await page.click('.sr-j [data-sr-f="' + k + '"]'); await page.waitForTimeout(250); return bande(page); };
    await preparerSerie(page); await analyser(page); out.depart = await bande(page);
    out.plante = await clic('b:plant'); out.plusMicrobe = await clic('b:microbe'); out.etDeuxBadges = await clic('n:2'); await photo(page, '3'); out.microbeRetire = await clic('b:microbe');
    await page.click('[data-a="filtre-moins"]'); await page.waitForTimeout(250); out.pastilleRetiree = await bande(page);
    await page.click('[data-a="filtre-tout"]'); await page.waitForTimeout(250); out.tout = await bande(page);
    await page.click('.sr-solu button[data-sr-f^="s:sans:plant"]'); await page.waitForTimeout(250); out.solution = await bande(page);
    await page.evaluate(() => [...document.querySelectorAll('#lot-bande .lb-v[data-id]')].filter(v => v.offsetParent)[0].click()); await page.waitForTimeout(1500);
    const rangee = () => page.evaluate(() => ({ fenetre: !document.getElementById('serie-overlay').classList.contains('hidden'), bouton: !!document.getElementById('sr-retour'), titre: TMErgo.cardTexts().title }));
    out.carteOuverte = [await rangee(), await bande(page)]; await photo(page, '4');
    // La carte perd son badge Plante : elle sort toute seule de la solution, sans rien rouvrir.
    await page.evaluate(async () => { const id = Object.keys(aLayers).find(k => aLayers[k].type === 'block' && blockList[aLayers[k].iNum].src === 'plant' && blockList[aLayers[k].iNum].putUnder === 'tags'); TMErgo.removeLayer(id); drawProject(); saveToHistory(); await TMCartes.enregistrer(true); });
    await page.waitForTimeout(1500); out.apresCorrection = await bande(page);
    await page.click('#sr-retour'); await page.waitForTimeout(300); out.retour = [await rangee(), await texte(page, '.sr-solu')].flat().slice(0, 2);
    await page.click('#serie-overlay .fen-x'); await page.waitForTimeout(300); out.fermee = [await rangee(), await bande(page)]; return out;
  } },
  // 347, 353, 356 et 373 : cases cochées, curseur (plus sévère = plus de solutions), « ignorer » gardé après F5, cartes préparées.
  { nom: 'analyse-serie-tolerance-et-plan', noeud: async page => {
    const out = {}, si = async () => (await texte(page, '.sr-si'))[0];
    await preparerSerie(page); await analyser(page); out.six = await page.evaluate(() => TMSerie.etat().solus.map(s => s.t));
    await curseur(page, 2); out.deux = await page.evaluate(() => TMSerie.etat().solus.map(s => s.t)); await curseur(page, 10); out.dix = await page.evaluate(() => TMSerie.etat().solus.map(s => s.t)); await curseur(page, 6);
    out.siVide = await si();
    await page.evaluate(() => document.querySelectorAll('.sr-autres').forEach(d => { d.open = true; })); for (const id of ['sans:plant', 'creer:c:0']) await page.check('[data-sr-coche="' + id + '"]'); out.si = await si(); await photo(page, '5');
    out.projection = await page.evaluate(() => { const o = TMSerie.stats(), K = TMSerieConseils, s = TMSerie.solutions(o).find(x => x.id === 'sans:plant'), q = K.appliquer(o.P, [s]); return { avant: o.P.filter(c => c.tags.includes('plant')).length, apres: q.filter(c => c.tags.includes('plant')).length, memesObjets: o.P.length === q.length }; });
    await page.evaluate(() => TMSerie.setExpert(true)); await analyser(page); await page.check('[data-sr-ign="b:plant"]'); await page.uncheck('[data-sr-ign="t:foret"]'); out.ignore = await page.evaluate(() => [TMSerie.etat().solus.some(s => /plant/.test(s.id)), localStorage.getItem('tm_serie_ignore'), localStorage.getItem('tm_serie_tolerance')]);
    await page.reload(); await page.waitForFunction(() => window.TMSerie && window.TMErgo); await page.waitForTimeout(800); await analyser(page); out.apresF5 = await page.evaluate(() => [document.querySelector('[data-sr-ign="b:plant"]').checked, document.querySelector('[data-sr-ign="t:foret"]').checked, document.getElementById('sr-tol-v').textContent]);
    await page.evaluate(() => document.querySelectorAll('.sr-autres').forEach(d => { d.open = true; })); await page.check('[data-sr-coche="creer:c:0"]'); const n = await page.evaluate(() => +document.querySelector('.sr-si [data-sr-prep]').innerText.match(/\d+/)[0]); await page.click('.sr-si [data-sr-prep]');
    await page.waitForFunction(k => TMSerie.etat().cartes.length === 26 + k, n, { timeout: 60000 }); await page.waitForTimeout(600);
    out.preparees = await page.evaluate(async k => (await TMSeries.cartesDeLaSerie('B')).slice(-k).map(c => { const b = JSON.parse(c.json).find(l => l.type === 'base'); return [b._prixCible, b._consigne]; }), n);
    out.fenetreRevenue = await page.evaluate(() => !document.getElementById('serie-overlay').classList.contains('hidden')); return out;
  } }
];
module.exports.outils = { preparerSerie, analyser, bande, texte, curseur, photo };
