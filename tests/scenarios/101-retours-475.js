// Points 475 à 492 (25 décembre 2026) : cartes proches du même genre, prix gardé d'une ouverture à l'autre, « − tuile Océan », analyse de
// série, niveaux de modèle, brouillons d'illustration, avis courts. AUCUN appel réel : Claude et OpenAI sont simulés.
'use strict';
const dossier = require('./92-retours-310.js').outils, { serie } = dossier;
const { preparerSerie, analyser, texte, photo } = require('./96-retours-340.js').outils, { grande } = require('./98-retours-386.js').outils;

// Pose un élément à droite d'un repère de la carte (la flèche de l'action).
const AIDES = () => { T.aDroite = (nom, cle) => { const a = aLayers[T.trouver('misc/' + nom)]; return T.deposer(cle, a.x + a.width + 70, Math.round(a.y + a.height / 2)); }; };

module.exports = [
  // 477 : « Auto » et utilisations réglées à la main : le prix et les réglages restent ceux de la carte (F5, autre carte, copie de backup, export).
  { nom: 'prix-garde-avec-la-carte', noeud: async page => {
    const out = {}; await page.addInitScript(dossier.DOSSIER); await page.evaluate(dossier.DOSSIER); await serie(page); await page.evaluate(AIDES);
    const prix = () => page.evaluate(() => [TMErgo.cardTexts().cost, JSON.stringify(aLayers.dragdropdiv0._equil || null), !!aLayers.dragdropdiv0._autoCost]);
    await page.evaluate(async () => { await T.demarrer('blue_normal'); T.aDroite('arrow', 'resources/card'); T.deselectionner(); T.deposerBoite('production', 300, 860); T.deposer('misc/megacredit', 300, 860); T.deselectionner(); TMErgo.applyTitle('Poubelle'); TMNum.depuisSauvegarde({ serie: 'B', num: 171 }); aLayers.dragdropdiv0._autoCost = true; drawProject(); saveToHistory(); TMAssist.setTab('bal'); TMAssist.tick(); await T.pause(100); });
    out.depart = await prix(); for (let i = 0; i < 2; i++) await page.evaluate(() => document.querySelector('[data-eqs="uses"][data-d="1"]').click()); out.regle = await prix();
    await page.evaluate(() => undo()); out.annule = await prix(); await page.evaluate(() => redo()); out.refait = await prix();
    await page.evaluate(async () => { autoSaveImmediately(); await TMCartes.enregistrer(true); window.__id = TMCartes.courante(); localStorage.setItem('essai_id', window.__id); });
    await page.evaluate(() => document.getElementById('btn-backup').click()); await page.waitForFunction(() => /Backup/.test(document.getElementById('backup-nom').textContent));
    await page.evaluate(() => TMSeries.basculerValide()); await dossier.fini(page); out.bandeau = await page.evaluate(() => { const b = document.getElementById('backup-alerte'); return b ? b.innerText : 'aucune alerte'; });
    // Une autre carte ne reprend pas ces réglages ; en revenant, ils sont là.
    await page.evaluate(async () => { await T.demarrer('blue_normal'); T.aDroite('arrow', 'resources/card'); T.deselectionner(); saveToHistory(); TMAssist.tick(); await T.pause(50); }); out.autreCarte = (await prix())[1];
    await page.evaluate(async () => { await TMCartes.ouvrirCarte(localStorage.getItem('essai_id')); await TMCartes.attendrePret(); }); out.rouverte = await prix();
    await page.reload(); await page.waitForFunction(() => window.TMAssist && window.TMErgo && TMErgo.cardTexts().cost); await page.waitForTimeout(800); await page.evaluate(() => { TMAssist.setTab('bal'); saveToHistory(); }); out.apresF5 = await prix();
    // Ancienne carte (réglages jamais gardés) : son prix ne bouge pas à l'ouverture ; « Auto » reprend au premier vrai changement.
    await page.addScriptTag({ path: require('path').join(__dirname, '..', 'outils', 'aide-page.js') });
    await page.evaluate(async () => { const r = await TMCartes.lire(localStorage.getItem('essai_id')), l = JSON.parse(r.json); delete l[0]._equil; if (l[1]) delete l[1]._equil; r.json = JSON.stringify(l); await TMCartes.ecrireCarte(r); await T.demarrer('red_normal'); await TMCartes.ouvrirCarte(r.id); await TMCartes.attendrePret(); saveToHistory(); });
    out.ancienne = await prix(); await page.evaluate(() => { T.clic('resources/steel'); saveToHistory(); }); out.ancienneModifiee = await prix(); return out;
  } },
  // 477 : une copie différente de la carte se remplace d'un clic, dans les mêmes fichiers.
  { nom: 'copie-remplacee', noeud: async page => {
    const out = {}; await page.addInitScript(dossier.DOSSIER); await page.evaluate(dossier.DOSSIER); await serie(page);
    await page.evaluate(() => document.getElementById('btn-backup').click()); await page.waitForFunction(() => /Backup/.test(document.getElementById('backup-nom').textContent));
    await page.evaluate(async () => { await T.demarrer('green_normal'); T.clic('resources/steel'); TMErgo.applyTitle('Copie'); TMErgo.applyCost(31); TMNum.depuisSauvegarde({ serie: 'B', num: 5 }); T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately(); await TMCartes.enregistrer(true); });
    // Copie cachée truquée une fois : elle écrit 33 au lieu de 31.
    await page.evaluate(() => { const f = TMExportSerie.ouvrirCoulisses; let n = 0; TMExportSerie.ouvrirCoulisses = c => f(c).then(x => { if (!n++) { const w = x.contentWindow, raw = w.TMExport.rawBlob; w.TMExport.rawBlob = function () { w.TMErgo.applyCost(33); return raw.apply(this, arguments); }; } return x; }); });
    await page.evaluate(() => TMSeries.basculerValide()); await page.waitForSelector('#backup-alerte'); out.alerte = await page.evaluate(() => document.getElementById('backup-alerte').innerText.split('\n')); const avant = Object.keys(await dossier.contenu(page));
    await page.waitForFunction(() => !TMBackup.enCours()); await page.click('[data-bk="remplacer"]'); await page.waitForFunction(() => /remplacée/.test(document.getElementById('ergo-toast').textContent), null, { timeout: 60000 }); out.message = await page.evaluate(() => document.getElementById('ergo-toast').textContent);
    const apres = Object.keys(await dossier.contenu(page)); out.memesFichiers = avant.join() === apres.join() && apres.length === 2; out.bandeauParti = await page.evaluate(() => !document.getElementById('backup-alerte'));
    out.prixDuRaw = await page.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Backup'); for await (const k of d.keys()) if (/^RAW/.test(k)) return TMComparaison.differences(JSON.parse(lastAutoSave), await TMComparaison.lireRaw(await (await d.getFileHandle(k)).getFile())); }); return out;
  } },
  // 475 et 476 : du même genre que la carte ; même prix puis effet proche ; les quantités comptent.
  { nom: 'cartes-proches-meme-genre', noeud: async page => { await page.evaluate(AIDES); return page.evaluate(async () => {
    const V = { requirement: { kind: 'none' }, tags: [], cardRes: [] }, it = (key, qty) => ({ key, qty, label: key }), cas = {
      productionMC4: { kind: 'automated', cost: 11, items: [it('prod_megacredits', 4)], tags: ['earth'] }, productionMC1: { kind: 'automated', cost: 4, items: [it('prod_megacredits', 1)], tags: ['earth'] },
      prelude: { kind: 'prelude', cost: null, items: [it('prod_megacredits', 4), it('card', 2)] }, corporation: { kind: 'corporation', cost: 45, items: [it('prod_steel', 1), it('steel', 5)], tags: ['building'] } }, out = {};
    await T.demarrer('green_normal');
    for (const k in cas) out[k] = TMProches.liste(TMBalance.sanitize ? Object.assign({}, V, cas[k]) : null).map(o => [o.groupe, o.c.k, o.c.f || o.c.n, o.c.c].join(' | '));
    // La carte de Julien : action « piochez une carte » et production de 4 M€, à 31 M€. Une corporation citée par un avis n'entre pas dans la liste.
    await T.demarrer('blue_normal'); T.aDroite('arrow', 'resources/card'); T.deselectionner(); T.deposerBoite('production', 300, 860); const m = T.deposer('misc/megacredit', 300, 860); TMErgo.changeN(m, 3); TMErgo.applyCost(31); T.deselectionner();
    TMBalance.avis = () => ({ synthese: { verdict: 'Comme « Inventrix » ou « Centre de Développement ».', cartes: [{ cite: 'Inventrix', anglais: 'Inventrix' }, { cite: 'Centre de Développement', anglais: 'Development Center' }] } });
    out.actionPiocheEtProduction = TMProches.liste(TMErgo.balanceInput().r).map(o => [o.groupe, o.c.k, o.c.f || o.c.n, o.c.c].concat(o.par).join(' | '));
    return out;
  }); } },
  // 485 : plusieurs choix pour un excès, avec leur nombre. Chiffres de Julien : badge Animal sur 14 cartes de 172, officiel 4,6 % au plus, tolérance 5 %.
  { nom: 'choix-pour-un-exces', noeud: async page => {
    const out = {}; await grande(page);
    out.calcul = await page.evaluate(() => { const K = TMSerieConseils, o = TMSerie.stats(), r = {};
      const lire = (P, rg) => { const M = K.mesures(P, o.R, Object.assign({ tol: 5, ignores: {} }, rg)); return id => K.choix(K.parId(M)[id], P, M).map(c => c.id + ' : ' + c.t); };
      const a = { ...K.parId(K.mesures(o.P, o.R, { tol: 5, ignores: {} }))['b:animal'], cnt: 14, N: 172, max: 4.6, tolPct: 5 };
      r.animal = { vert: K.diluer(a), orange: K.diluer(a, 0, 'orange'), enRetirant: [1, 2, 3, 4].map(n => K.diluer(a, n)) };
      const P = o.P.map((c, i) => ({ ...c, cout: i % 4 ? 12 : 20 + i % 9, params: { temperature: 0, oxygene: 0, venus: 0, ocean: i % 7 ? 0 : 1 }, tags: i % 9 ? [] : ['animal'] })), f = lire(P);
      ['g:ocean', 'c:2', 'b:animal'].forEach(id => { r[id] = f(id); });
      // Ce que le site annonce tient : la statistique est dans le vert (ou l'orange) avec ce nombre de cartes, pas avec une de moins.
      const m = K.parId(K.mesures(P, o.R, { tol: 5, ignores: {} }))['b:animal'], vide = { ...P[1], tags: ['earth'], cout: 5 }, avec = n => K.parId(K.mesures(P.concat(Array(n).fill(vide)), o.R, { tol: 5, ignores: {} }))['b:animal'].verdict, v = K.diluer(m), w = K.diluer(m, 0, 'orange');
      r.tient = [avec(v), avec(v - 1), avec(w), avec(w - 1)]; return r; });
    out.fenetre = await texte(page, '.sr-probl li'); await page.evaluate(() => document.querySelector('.sr-probl').scrollIntoView()); await photo(page, 'choix'); return out;
  } },
  // 489 : une carte « pose une Forêt » monte l'oxygène d'un cran, dans le total et dans le risque « Partie trop courte » ; la ligne Forêt, elle, ne compte pas deux fois.
  // 488 : le risque cite la production de chaleur et de plantes en excès ; il n'y a plus de « Cartes qui produisent… ».
  { nom: 'foret-oxygene-et-productions', noeud: async page => {
    const out = {}; await grande(page);
    out.carte = await page.evaluate(async () => { await T.demarrer('green_normal'); T.clic('tiles/greenery'); drawProject(); saveToHistory(); autoSaveImmediately(); const c = TMSerie.evaluerCarte({ json: lastAutoSave }); return { foret: !!c.foret, oxygene: c.params.oxygene, texte: TMErgo.generateDescription() }; });
    out.serie = await page.evaluate(() => { const K = TMSerieConseils, o = TMSerie.stats(), rg = { tol: 10, ignores: {} }, r = {}, nue = (c, i) => ({ ...c, foret: false, params: { temperature: i > 130 ? 1 : 0, oxygene: 0, ocean: 0, venus: 0 }, prodNet: {}, prodRes: [] });
      const lire = P => { const M = K.mesures(P, o.R, rg), q = K.parId(M); return { crans: q['g:oxygene'].cnt, foretIgnoree: q['t:foret'].ignoree, risques: K.risques(M, 10, 9).filter(x => /courte/.test(x.titre)).map(x => x.texte) }; };
      const P = o.P.map(nue); r.sans = lire(P); r.quatreVingtsForets = lire(P.map((c, i) => i < 80 ? { ...c, foret: true, params: { ...c.params, oxygene: 1 } } : c));
      r.chaleurEtPlantes = lire(P.map((c, i) => i < 40 ? { ...c, prodNet: { heat: 3, plants: 2 }, prodRes: ['heat', 'plants'], f: { ...c.f, production: true } } : c)); r.acierEtTitane = lire(P.map((c, i) => i < 40 ? { ...c, prodNet: { steel: 3, titanium: 3 } } : c));
      const M = K.mesures(o.P, o.R, rg); r.produisent = M.filter(m => /^d:|Cartes qui produisent/.test(m.id + m.nom)).length; r.ignoreesDOffice = M.filter(m => m.ignoree).map(m => m.id); return r; });
    // Case Forêt décochée autrefois : elle retrouve son état d'origine une seule fois ; une case cochée par Julien reste.
    const recharger = async () => { await page.reload(); await page.waitForFunction(() => window.TMSerie && window.TMErgo); await grande(page); return page.evaluate(() => TMSerie.etat().M.filter(m => m.ignoree).map(m => m.id)); };
    await page.evaluate(() => { localStorage.removeItem('tm_serie_ignore_489'); localStorage.setItem('tm_serie_ignore', '{"t:foret":false,"b:jovian":true}'); }); out.migration = await recharger();
    await page.evaluate(() => localStorage.setItem('tm_serie_ignore', '{"t:foret":false,"b:jovian":true}')); out.choixSuivant = await recharger();
    out.tuiles = await page.evaluate(() => [...document.querySelectorAll('.sr-j')].filter(e => /^t:/.test(e.querySelector('[data-sr-ign]').getAttribute('data-sr-ign'))).map(e => e.innerText.replace(/\s*\n\s*/g, ' | '))); return out;
  } },
  // 482 et 487 : titre et bulles des extensions ; « Remettre » juste avant le texte d'une solution écartée.
  { nom: 'extensions-et-remettre', noeud: async page => {
    const out = {}; await page.setViewportSize({ width: 1600, height: 1000 }); await preparerSerie(page); await analyser(page);
    out.bulles = await page.evaluate(() => [...document.querySelectorAll('[data-sr-ext]')].map(e => (e.closest('label') || e).title || e.title));
    await page.click('[data-sr-non="sans:plant"]'); await page.click('.sr-ecartees summary');
    out.ecartee = await page.evaluate(() => { const b = document.querySelector('.sr-ecartees [data-sr-oui]'), t = b.nextElementSibling; const x = b.getBoundingClientRect(), y = t.getBoundingClientRect(); return [b.innerText, t.innerText, y.left - x.right >= 0 && y.left - x.right < 20]; });
    await page.evaluate(() => document.querySelector('.sr-ecartees').scrollIntoView({ block: 'center' })); await photo(page, 'remettre'); return out;
  } },
];
