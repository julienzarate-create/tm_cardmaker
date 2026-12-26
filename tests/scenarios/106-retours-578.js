// Points 533, 545 à 560 et 578 à 584 (26 décembre 2026) : accueil, badges du prérequis, réduction du prérequis réglable, fenêtres d'avis à
// déplacer, titre et ambiance ensemble, séries en Excel (export, extensions, doublons, recherche, générateur). AUCUN appel réel.
'use strict';
const { ic, fiche, titre, texte } = require('./80-optimiser.js').outils;
const { photo } = require('./96-retours-340.js').outils;
const attendre = (page, f, a) => page.waitForFunction(f, a, { timeout: 8000 });

// Série « Ludo » (L) : trois cartes, puis son fichier Excel dans window.__xl.
async function serieLudo(page) {
  await page.evaluate(async () => {
    window.TM_TEST_MIN_SERIE = 1; localStorage.setItem('tm_coche_suivante', '0'); hideStart(); await TMCartes.ajouterSerie({ nom: 'Ludo', code: 'L' });
    const carte = async (modele, nom, cout, poser) => { TMNum.choisirSerie('L'); await T.demarrer(modele); hideStart(); await poser(); T.deselectionner(); TMErgo.applyTitle(nom); TMErgo.applyCost(cout); drawProject(); saveToHistory(); await TMCartes.enregistrer(true); };
    await carte('green_normal', 'Mine de fer & <acier>', 12, () => { T.clic('tags/building'); T.deselectionner(); T.deposerBoite('production', 400, 900); T.clic('resources/steel'); });
    await carte('red_normal', 'Pluie de comètes', 18, () => { T.clic('tags/space'); T.deposer('tiles/ocean', 400, 900); T.deposer('resources/plant', 560, 900); });
    await carte('blue_normal', 'Lac profond', 18, () => { T.clic('tags/plant'); T.deposer('tiles/ocean', 400, 900); T.deposer('resources/plant', 560, 900); });
    const u = URL.createObjectURL; URL.createObjectURL = b => { if (b instanceof Blob && /sheet|zip/.test(b.type)) window.__xl = b; return u.call(URL, b); };
    window.__nom = await TMSeriesExcel.exporter('L');
  });
  await attendre(page, () => !!window.__xl);
}
// Branche un fichier Excel fait ailleurs : les colonnes lisibles seulement, plus quelques cartes à lui.
const brancher = (page, plus) => page.evaluate(async plus => {
  const l = (await TMExcel.lire(new File([__xl], 'a.xlsx')))[0].lignes.map(x => x.slice(0, 11)).concat(plus);
  await TMSeriesExcel.ajouter([new File([TMExcel.classeur([{ nom: 'Cartes', lignes: l }])], 'Extension Ludo.xlsx')]);
}, plus);
const TEMOIN = ['Z01', 'Sonde lointaine', 'Bleue', '15', 'Science, Vénus', 'Température −12 °C ou plus', 'Action : Dépensez 2 énergies pour piocher 1 carte.', 'Augmentez votre production de M€ de 2. Placez 1 tuile Océan.', 'M€ +2', '1 PV', 'Elle écoute encore'];

module.exports = [
  // 548 à 551 : boutons de l'accueil, puis ceux de « Créer une carte ». « Générer une carte » : hors série seulement.
  { nom: 'accueil', noeud: async page => {
    const out = {}, vus = z => page.evaluate(z => [...document.querySelectorAll(z + ' button')].filter(b => b.offsetParent && getComputedStyle(b).visibility !== 'hidden').map(b => b.innerText.split('\n')[0].trim()), z);
    await page.setViewportSize({ width: 1600, height: 1000 }); await page.evaluate(async () => { await TMCartes.ajouterSerie({ nom: 'Ludo', code: 'L' }); showStart(); }); await page.waitForTimeout(500);
    out.accueil = await vus('.start-actions');
    out.centre = await page.evaluate(() => { const r = document.querySelector('.start-actions').getBoundingClientRect(), m = document.querySelector('.ac-mars-boite').getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - m.left / 2) <= 12; });
    await page.click('#start-creer'); await page.waitForTimeout(500); out.creer = await vus('#ac-autres'); const gen = () => page.evaluate(() => { const b = document.querySelector('#ac-types .gen-open'); return !!b && !!b.offsetParent; });
    out.genererHorsSerie = await gen(); await page.click('.ac-serie-btn[data-code="L"]'); out.genererEnSerie = await gen(); return out;
  } },
  // 578 : autant de badges que demandé, jusqu'à 3, presque collés ; au-delà, un chiffre et un badge. Une ressource garde son chiffre.
  { nom: 'badges-du-prerequis', noeud: async page => {
    const out = {}, CLE = 'tags/jovian';
    for (const [nom, n, phrase] of [['deux icones lues, trois ecrites', 2, 'Nécessite 3 badges Jovien.'], ['une icone lue, deux en lettres', 1, 'Nécessite que vous ayez deux badges Jovien.'], ['cinq', 1, 'Nécessite 5 badges Jovien.']])
      out[nom] = await page.evaluate(async f => { await TMImport.creer(f); await T.pause(300); const l = Object.values(aLayers).filter(x => x._inReq && x.type !== 'text'); return l.map(x => [(x._sm && x._sm.n) || 1, Math.round(x.width / x.height * 10) / 10]); },
        fiche({ cardType: 'green', cost: 12, title: titre('Essai'), tags: ['jovian'], description: texte(phrase), requirement: { mode: 'min', valueText: '', icons: Array(n).fill(CLE), source: '' }, body: [{ zone: 'body', items: [ic('resources/plant')] }] }));
    return out;
  } },
  // 583 : mode expert, la réduction du prérequis réglée à 0 pour cette carte ; elle suit la carte dans le RAW. 584 : une ligne par calcul.
  { nom: 'reduction-du-prerequis', noeud: async page => {
    const out = {}; await page.setViewportSize({ width: 2000, height: 1100 });
    await page.evaluate(async () => { localStorage.setItem('tm_eq_expert', '1'); await T.demarrer('green_normal', { vp: true }); hideStart(); T.clic('resources/plant'); T.deselectionner(); T.clic('tags/earth'); TMErgo.setTagMode('req'); T.clic('tags/earth'); TMErgo.setTagMode('top'); T.deselectionner(); T.clic('VPs/1'); TMErgo.applyCost(12); drawProject(); saveToHistory(); TMAssist.setTab('bal'); TMAssist.tick(); });
    await page.waitForSelector('[data-eqs="req"][data-d="1"]'); const lire = () => page.evaluate(() => { TMAssist.tick(); return { lignes: document.getElementById('as-bal').innerText.split('\n').map(x => x.trim()).filter(x => /requis|PV|Prix réel|Valeur de la carte|^Écart/.test(x)) }; });
    out.avant = await lire(); for (let i = 0; i < 4; i++) { await page.click('[data-eqs="req"][data-d="1"]'); await page.waitForTimeout(80); } out.aZero = await lire(); await photo(page, 'reduction');
    out.dansLaCarte = await page.evaluate(() => aLayers.dragdropdiv0._equil);
    return out;
  } },
  // 579 : déplacée par le titre, agrandie par le bord, retrouvée après rechargement, double-clic = place d'origine.
  { nom: 'fenetres-d-avis', noeud: async page => {
    const out = {}; await page.setViewportSize({ width: 1800, height: 1000 });
    const ouvrir = () => page.evaluate(() => { hideStart(); const o = document.getElementById('eq-overlay'); o.classList.add('tm-cote'); o.classList.remove('hidden'); }), place = () => page.evaluate(() => { const r = document.querySelector('#eq-overlay .modal').getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); });
    const tirer = async (x, y, dx, dy) => { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx / 2, y + dy / 2); await page.mouse.move(x + dx, y + dy); await page.mouse.up(); };
    await page.evaluate(() => T.demarrer('green_normal')); await ouvrir(); await page.waitForTimeout(300); const a = await place();
    const h = await page.evaluate(() => { const r = document.querySelector('#eq-overlay .modal > h3').getBoundingClientRect(); return [r.left + 30, r.top + r.height / 2]; });
    await tirer(h[0], h[1], -300, 40); const b = await place(); out.deplacee = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    await tirer(b[0], b[1] + 100, -120, 0); const c = await place(); out.agrandie = [c[2] - b[2], c[0] - b[0]];
    await page.reload(); await page.waitForFunction(() => window.TMFenetresAvis && window.TMErgo);
    await ouvrir(); await page.waitForTimeout(400); out.retrouvee = JSON.stringify(await place()) === JSON.stringify(c);
    await page.mouse.dblclick(c[0] + 40, c[1] + (h[1] - a[1])); await page.waitForTimeout(200); out.origine = (await page.evaluate(() => JSON.parse(localStorage.getItem('tm_fenetres_avis') || '{}'))).eq === undefined; return out;
  } },
  // 582 : un clic pose le titre et son texte d'ambiance ; 545 : la règle des titres selon la couleur part avec la demande.
  { nom: 'titre-et-ambiance-ensemble', noeud: async page => page.evaluate(async () => {
    await T.demarrer('green_normal'); hideStart(); T.clic('resources/plant'); TMErgo.applyTitle('Avant'); T.deselectionner(); const lire = () => { const t = TMErgo.cardTexts(); return [t.title, t.flavor]; };
    const out = {}; TMErgo.applyDuo('Fonderie orbitale', 'Le métal n’attend pas la nuit'); out.duo = lire(); TMErgo.applyDuo('Ferrailleur', ''); out.sansAmbiance = lire(); return out;
  }) },
  // 533 : une ligne par carte, relue exactement ; colonnes changées à la main : relue depuis ses textes.
  { nom: 'excel-aller-retour', noeud: async page => {
    await serieLudo(page); const out = { nom: await page.evaluate(() => __nom) };
    out.feuilles = await page.evaluate(async () => (await TMExcel.lire(new File([__xl], 'a.xlsx'))).map(f => [f.nom, f.lignes[0].slice(0, 11), f.lignes.slice(1).map(l => l.slice(0, 11))])).then(f => [f[0], f.length, f[1][0]]);
    const cartes = f => page.evaluate(async f => { let l = (await TMExcel.lire(new File([__xl], 'a.xlsx')))[0].lignes; if (f === 'textes') l = l.map(x => x.slice(0, 11)); if (f === 'change') l = l.map((x, i) => i === 1 ? [x[0], x[1], x[2], '20'].concat(x.slice(4)) : x);
      await TMSeriesExcel.ajouter([new File([TMExcel.classeur([{ nom: 'Cartes', lignes: l }])], 'Ludo.xlsx')]); return TMSeriesExcel.branchees()[0].cartes.map(c => [c.kind, c.cout, c.tags, Object.keys(c.f).filter(k => c.f[k])]); }, f);
    out.exacte = await cartes('exact'); out.textes = await cartes('textes'); out.coutChange = (await cartes('change'))[0][2]; out.unSeulFichier = await page.evaluate(() => TMSeriesExcel.fichiers().map(f => [f.nom, f.coche, f.n])); return out;
  } },
  // 552, 533 : fichier branché (cases, recherche, carte théorique, même titre, effet proche) ; décoché, il ne compte plus nulle part.
  { nom: 'extension-excel-branchee', noeud: async page => {
    const out = {}; await page.setViewportSize({ width: 1600, height: 1000 }); await serieLudo(page); await brancher(page, [TEMOIN]);
    await page.evaluate(() => { showStart(); TMSerie.ouvrir(); }); await page.waitForSelector('[data-sr-serie="L"]', { state: 'attached' }); await page.check('[data-sr-serie="L"]'); await attendre(page, () => TMSerie.etat().cartes.length === 3); await page.waitForTimeout(300);
    out.cases = await page.evaluate(() => [...document.querySelectorAll('[data-sr-serie], [data-sr-xl]')].map(e => (e.checked ? '☑ ' : '☐ ') + e.closest('label').innerText.replace(/\s+/g, ' ').trim())); out.doublons = await page.evaluate(() => (document.getElementById('sr-doublons') || { innerText: '' }).innerText.split('\n').filter(Boolean));
    await page.fill('#sr-cherche', 'océan'); await page.waitForTimeout(500); out.trouves = await page.evaluate(() => document.getElementById('sr-trouves').innerText.split('\n').map(x => x.trim()).filter(Boolean));
    await page.fill('#sr-cherche', 'sonde lointaine'); await page.waitForTimeout(500); await page.click('#sr-trouves [data-fan]'); await page.waitForSelector('#xl-voir'); out.theorique = await page.evaluate(() => document.getElementById('xl-voir').innerText.split('\n').map(x => x.trim()).filter(Boolean)); await photo(page, 'theorique'); await page.keyboard.press('Escape');
    out.fermee = await page.evaluate(() => !document.getElementById('xl-voir') && !document.getElementById('serie-overlay').classList.contains('hidden'));
    const c = { titre: 'Sonde  lointaine', effets: [], description: '' }, e = { titre: 'Autre', effets: ['Action : Dépensez 2 énergies pour piocher 1 carte.'], description: 'Augmentez votre production de M€ de 2. Placez 1 tuile Océan.' };
    const genres = () => page.evaluate(l => l.map(x => TMSeriesExcel.doublons(x).map(d => d.genre)), [c, e]); out.genres = await genres(); out.consigne = await page.evaluate(() => TMSeriesExcel.consigneEviter(['science']).split('\n').slice(0, 5));
    await page.evaluate(() => { const i = document.querySelector('[data-sr-xl]'); i.click(); }); await page.waitForTimeout(300); out.decochee = { genres: await genres(), branchees: await page.evaluate(() => TMSeriesExcel.branchees().length), consigne: await page.evaluate(() => TMSeriesExcel.consigneEviter([])) }; return out;
  } },
  // 533 : la carte inventée refait une carte du fichier : une deuxième demande, une seule, avec l'explication.
  { nom: 'generateur-evite-les-doublons', noeud: async page => {
    const demandes = [], F = t => fiche({ cardType: 'green', cost: 9, title: titre(t), tags: ['plant'], description: texte('Gagnez 2 plantes.'), body: [{ zone: 'body', items: [ic('resources/plant')] }] });
    await serieLudo(page); await brancher(page, [TEMOIN]);
    await page.route(/api\.anthropic\.com/, r => {
      const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }; if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 200, headers: h });
      demandes.push(r.request().postData()); const o = { fiche: F(demandes.length === 1 ? 'Sonde lointaine' : 'Verger suspendu'), balance: { cardFound: true, name: 'x', kind: 'automated', cost: 9, tags: ['plant'], items: [], requirement: { kind: 'none', label: '', amount: null, tag: null }, scaling: null, engine: null, proposals: [] }, clarte: { texteComplet: false, effets: [], description: '', prerequisTexte: '', replis: [], questions: [] } };
      return r.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(o) }], usage: { input_tokens: 10, output_tokens: 10 }, model: 'x', stop_reason: 'end_turn' }) });
    });
    const item = await page.evaluate(async () => { localStorage.setItem('tm_import_key', 'cle'); const r = await TMGenerator.genererFiche({ theme: 'x' }); return r.item.fiche.title.fr; });
    return { titre: item, demandes: demandes.length, premiereAvecListe: /Titres pris : .*Sonde lointaine/.test(demandes[0]), explique: /refaisait une carte existante/.test(demandes[1]) };
  } }
];
