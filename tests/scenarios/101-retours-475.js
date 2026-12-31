// Points 475 à 492 (25 décembre 2026) : cartes proches du même genre, prix gardé d'une ouverture à l'autre, « − tuile Océan », analyse de
// série, niveaux de modèle, brouillons d'illustration, avis courts. AUCUN appel réel : Claude et OpenAI sont simulés.
'use strict';
const optim = require('./80-optimiser.js').outils;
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
  // 490 : un niveau par clé ; le modèle envoyé et TOUS les prix affichés suivent, sans rien rouvrir. Les anciens réglages ne comptent plus.
  { nom: 'niveaux-de-modele-et-prix', noeud: async page => {
    const out = {}, { demandes } = await optim.poserIA(page); await page.setViewportSize({ width: 1600, height: 1000 });
    await page.evaluate(() => { localStorage.setItem('tm_import_model', 'claude-opus-5-5'); localStorage.setItem('tm_avis_modele', 'claude-opus-5-5'); localStorage.setItem('tm_optim_avance_338', '4'); localStorage.setItem('tm_openai_quality', 'high');
      localStorage.setItem(TMImport.shared.lsKey, 'cle-de-test-claude'); localStorage.setItem('tm_openai_key', 'cle-de-test-openai'); });
    await page.evaluate(async () => { await T.demarrer('green_normal'); T.clic('resources/plant'); TMErgo.applyTitle('Serre'); TMAssist.setTab('bal'); drawProject(); saveToHistory(); }); await page.waitForTimeout(700);
    out.dOffice = await page.evaluate(() => [TMNiveaux.niveau('claude'), TMNiveaux.niveau('chatgpt'), TMNiveaux.modele('claude', 'import'), TMNiveaux.modele('claude', 'equilibrage'), TMNiveaux.modele('chatgpt', 'avis_chatgpt'), 'propositions d’avance ' + TMOptim.avance()]);
    const prix = () => page.evaluate(() => { return [...document.querySelectorAll('.tm-cout[data-prix]')].map(e => ({ quoi: (e.closest('button') || e.parentNode).textContent.replace(/≈.*/, '').trim(), p: parseFloat(e.textContent.replace(/[^0-9,]/g, '').replace(',', '.')), juste: e.textContent === TMCost.valeur.apply(null, JSON.parse(e.getAttribute('data-prix'))) })); });
    const niveaux = {}; for (const n of ['eco', 'conseille', 'max']) { await page.evaluate(v => { TMNiveaux.choisir('claude', v); TMNiveaux.choisir('chatgpt', v); }, n); await page.waitForTimeout(150); niveaux[n] = await prix(); }
    out.tousJustes = Object.keys(niveaux).every(n => niveaux[n].every(x => x.juste)); const de = (n, q) => (niveaux[n].find(x => x.quoi === q) || {}).p; out.monte = [...new Set(niveaux.eco.map(x => x.quoi))].map(q => [q, de('eco', q), de('conseille', q), de('max', q)]).map(x => x[0] + ' : ' + (x[3] > x[1] ? 'monte' : x[3] === x[1] ? 'pareil' : 'BAISSE'));
    for (const n of ['eco', 'max']) { await page.evaluate(v => { TMNiveaux.choisir('claude', v); TMNiveaux.choisir('chatgpt', v); T.clic('resources/plant'); drawProject(); saveToHistory(); }, n); await page.waitForTimeout(700); await optim.demanderAvis(page); }
    out.envoyes = demandes.slice();
    // Un appel noté avec un modèle sert à estimer les autres : mêmes jetons, autre tarif ; le cache lu coûte dix à vingt fois moins.
    out.conversion = await page.evaluate(() => { TMCost.vider(); TMCost.appel('titres', 'claude-opus-5-6', { input_tokens: 1000, output_tokens: 1000, cache_read_input_tokens: 10000 }, 10); TMCost.appel('avis_chatgpt', 'gpt-6.2-sol', { prompt_tokens: 11000, completion_tokens: 1000, prompt_tokens_details: { cached_tokens: 10000 } });
      const r = v => Math.round(v * 1e5) / 1e5; return ['titres', 'avis_chatgpt'].map(g => (g === 'titres' ? ['claude-opus-5-6', 'claude-sonnet-5-6'] : ['gpt-6.1-terra', 'gpt-6.2-sol', 'chat-latest']).map(m => m + ' ' + r(TMCost.prixPour(g, m)))); });
    // Paramètres : un clic sur une colonne change le niveau.
    await page.evaluate(() => { TMCost.vider(); TMNiveaux.choisir('claude', 'conseille'); TMAssist.img.openKeys(); }); await page.click('[data-niveau-f="claude"][data-niveau="eco"]');
    out.parametres = await page.evaluate(() => [TMNiveaux.niveau('claude'), document.querySelector('[data-niveau-f="claude"].on b').textContent, [...document.querySelectorAll('[data-niveau]')].map(b => b.innerText.split('\n').filter(Boolean).pop())]); await photo(page, 'niveaux'); return out;
  } },
  // 490 : « Optimiser » d'office : une seule proposition d'avance, rien pour la carte suivante, aucun avis tant qu'on ne le demande pas.
  // 491 : l'illustration est un brouillon ; « Améliorer cette image » la remplace au même endroit, et « Revenir au brouillon » la remet.
  { nom: 'optimiser-leger-et-brouillon', noeud: async page => {
    const out = {}, { journal, demandes, retouches } = await optim.poserIA(page); await page.setViewportSize({ width: 1700, height: 1000 }); await optim.serie(page);
    await page.evaluate(() => { ['tm_optim_avance_490', 'tm_optim_fond_490'].forEach(k => localStorage.removeItem(k)); localStorage.setItem('tm_optim_avance_338', '4'); localStorage.setItem('tm_openai_quality', 'high'); });
    for (const k of ['comete', 'mimetiques']) { await page.evaluate(f => { TMImport.creer(f); return TMCartes.enregistrer(true); }, optim.FICHES[k]); await page.waitForTimeout(500); }
    await page.click('[data-a="optimiser"]'); await optim.pretes(page, 2); await page.waitForTimeout(2500);
    out.demandes = demandes.slice(); out.avis = journal.filter(x => /avis/i.test(x)); out.suivante = await page.evaluate(() => TMOptim.etat().associations.filter(a => a.etat === 'prete').length);
    // Point 720 : les deux premières images sont finies ; les suivantes, demandées avec ▶, sont des brouillons.
    out.finies = await page.evaluate(() => TMOptim.etat().associations.map(a => a.image.q || null)); for (const n of [1, 2]) { await page.click('[data-o="suiv"]'); await page.waitForFunction(k => { const s = TMOptim.etat(); return s.pos === k && !s._occupe && !s._applique; }, n); await page.waitForTimeout(500); }
    const etat = () => page.evaluate(() => { const l = TMErgo.artLayer(), z = [...document.querySelectorAll('.zr-affiner')].find(e => e.offsetParent); return { brouillon: !!l._brouillon, place: [l.x, l.y, l.width, l.height].map(Math.round).join(), lum: l._lum || null, zone: z.innerText.split('\n').map(x => x.trim()).filter(Boolean), oublis: TMNum.oublis().filter(x => /brouillon/.test(x)).length }; });
    await page.evaluate(() => { const l = TMErgo.artLayer(); l.x -= 25; l.y -= 10; l._lum = { l: 12, c: 5 }; drawProject(); saveToHistory(); TMZone.maj(); });
    out.avant = await etat(); await photo(page, 'brouillon'); await page.click('#opt-panneau [data-q="medium"]'); await page.waitForFunction(() => !TMErgo.artLayer()._brouillon, null, { timeout: 15000 }); await page.waitForTimeout(500); out.apres = await etat();
    out.retouche = retouches.map(r => [r.model, r.quality, r.size, r.prompt.slice(0, 90)]);
    await page.click('#opt-panneau [data-zr="brouillon"]'); await page.waitForFunction(() => TMErgo.artLayer()._brouillon, null, { timeout: 8000 }); await page.waitForTimeout(400); out.revenu = await etat();
    // La carte gardée se souvient du brouillon (champ facultatif), et ◀ ▶ aussi.
    await page.click('[data-o="suiv"]'); await page.waitForFunction(() => TMOptim.etat().pos === 3 && !TMOptim.etat()._applique); await page.waitForTimeout(700); out.fleches = [(await etat()).brouillon]; await page.click('[data-o="prec"]'); await page.waitForTimeout(900); out.fleches.push((await etat()).brouillon);
    out.gardee = await page.evaluate(async () => { autoSaveImmediately(); await TMCartes.enregistrer(true); const r = await TMCartes.lire(TMCartes.courante()); return [/"_brouillon":true/.test(r.json), JSON.parse(r.json)[0].formatRaw || null]; });
    out.depenses = await page.evaluate(() => TMCost.liste().filter(e => e.k === 'images').map(e => e.usd)); return out;
  } },
  // 491 : colonne Écriture et Atelier : mention « Brouillon », version finie rangée à côté, rappel avant l'export d'une série.
  { nom: 'brouillons-ecriture-et-atelier', noeud: async page => {
    const out = {}, { retouches, demandes } = await optim.poserIA(page); await page.setViewportSize({ width: 1700, height: 1000 }); await optim.serie(page);
    await page.evaluate(async () => { await T.demarrer('green_normal'); T.clic('resources/plant'); TMErgo.applyTitle('Serre'); TMAssist.setTab('wri'); TMNum.depuisSauvegarde({ serie: 'B', num: 7 }); saveToHistory(); TMAtelier.open(null); });
    await page.fill('#atl-own', 'une serre sous un dôme'); await page.click('#atl-go'); await page.waitForFunction(() => TMAtelier.state.hist.length && !TMAtelier.state.busy, null, { timeout: 15000 });
    out.atelier = await page.evaluate(() => [document.querySelector('.atl-affiner').innerText.replace(/\s+/g, ' ').trim(), document.querySelectorAll('#atl-hist .tm-brouillon').length]); await photo(page, 'atelier');
    await page.click('[data-aff="high"]'); await page.waitForFunction(() => TMAtelier.state.hist.length === 2 && !TMAtelier.state.busy, null, { timeout: 15000 });
    out.atelierFini = await page.evaluate(() => [TMAtelier.state.cur.q, !document.querySelector('.atl-affiner'), document.querySelectorAll('#atl-hist .tm-brouillon').length]);
    // Une retouche garde le niveau de son image : moyenne pour une image finie, basse pour un brouillon.
    await page.fill('#atl-modif', 'de nuit'); await page.click('#atl-modif-go'); await page.waitForFunction(() => TMAtelier.state.hist.length === 3 && !TMAtelier.state.busy, null, { timeout: 15000 });
    await page.evaluate(() => document.querySelector('#atl-hist .atl-th:last-of-type img').click()); await page.fill('#atl-modif', 'de jour'); await page.click('#atl-modif-go'); await page.waitForFunction(() => TMAtelier.state.hist.length === 4 && !TMAtelier.state.busy, null, { timeout: 15000 });
    out.qualites = retouches.map(r => r.quality); out.gardes = await page.evaluate(() => TMAtelier.state.hist.map(h => h.q));
    // Colonne Écriture : une image de la liste, posée sur la carte puis améliorée.
    await page.evaluate(() => { document.getElementById('atl-overlay').classList.add('hidden'); const s = TMAssist.state.IMG || null; window.__img = s; });
    out.exporter = await page.evaluate(async () => { const it = TMAtelier.state.hist[0]; TMAssist.img.useImage(it, { proposition: true }); await T.pause(600); autoSaveImmediately(); await TMCartes.enregistrer(true); return TMNum.oublis().filter(x => /brouillon/.test(x)); });
    await page.evaluate(() => { window.showDirectoryPicker = undefined; TMNum.disque.possible = () => false; }); const id = await page.evaluate(() => TMCartes.courante());
    page.evaluate(i => { TMExportSerie.enZip([i], 'ESSAI'); }, id).catch(() => {}); await page.waitForSelector('.tm-dialogue'); out.dialogue = await page.evaluate(() => document.querySelector('.tm-dialogue').innerText.split('\n').filter(Boolean)); await page.evaluate(() => [...document.querySelectorAll('.tm-dialogue button')].find(b => b.textContent === 'Annuler').click());
    out.demandes = demandes.filter(x => /images/.test(x)); return out;
  } },
  // 492, 555 à 557 : avis courts. La clarté part avec l'avis, la composition est dans l'équilibrage ; l'iconographie se demande à part, avec son prix ;
  // la réponse reste dans l'avis (fenêtre rouverte, page rechargée). Un avis d'avant ce point garde ses quatre sections et ses « Détails ».
  { nom: 'avis-courts-et-a-la-demande', noeud: async page => {
    const out = {}, envois = []; await page.setViewportSize({ width: 1600, height: 1000 });
    const P = { ok: true, puces: ['Bien placée'], solution: 'Je garderais tel quel.', appliquer: [] };
    const S = { style: 'classique', verdict: 'Correcte.', proposition: { titre: 'Serre ancienne', ambiance: 'Elle a poussé avant nous' }, resume: [], cartes: [], proches: [], equilibrage: Object.assign({ details: '- Coût juste\n- Rien à craindre' }, P), jouer: P, coherence: Object.assign({}, P, { ok: false, controles: [{ element: 'illustration', statut: 'non', note: 'pas de plante visible' }] }) };
    const COMPOSITION = { ok: false, puces: ['Proche de Lichen'], solution: 'Je mettrais le titre « Serre ancienne ».', appliquer: [{ quoi: 'titre', valeur: 'Serre ancienne' }] };
    const reponse = champs => champs.composition ? { composition: COMPOSITION } : champs.clarity && !champs.synthese ? { clarity: { verdict: 'clair', remarques: 'Texte conforme.', effets: [], description: '', phrases: [{ phrase: 'Gagnez 1 plante', probleme: '', formulations: [{ texte: 'Recevez 1 plante.', change: 'Verbe différent.', carte: 'Lichen', modele: 'x' }] }] } }
      : champs.iconography && !champs.synthese ? { iconography: { verdict: 'rien à dire', texte: '', avis: '', proposition: '', icone: '', dessin: '' } }
      : { cardFound: true, name: 'Serre', kind: 'automated', cost: 9, tags: [], items: [], requirement: { kind: 'none', label: '', amount: null, tag: null }, scaling: null, engine: champs.cardFound ? null : 'Une fois par génération.', synthese: S, clarity: { verdict: 'clair', remarques: '', effets: [], description: '' }, proposals: [] };
    await page.route(/^https:\/\/(api\.anthropic\.com|api\.openai\.com)\//, async r => {
      const q = r.request(), h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }; if (q.method() === 'OPTIONS') return r.fulfill({ status: 200, headers: h });
      const c = JSON.parse(q.postData()), oai = /openai/.test(q.url()), sch = oai ? c.response_format.json_schema.schema : c.output_config.format.schema, t = JSON.stringify(c);
      envois.push({ ia: oai ? 'ChatGPT' : 'Claude', champs: Object.keys(sch.properties).join(' '), synthese: sch.properties.synthese ? Object.keys(sch.properties.synthese.properties).join(' ') : '',
        details: ['equilibrage', 'jouer', 'coherence'].filter(k => sch.properties.synthese && sch.properties.synthese.properties[k].properties.details), lexique: /LEXIQUE OFFICIEL joint|phrases de cartes officielles françaises proches/.test(t), icones: /ICONOGRAPHIE/.test(t), clarte: /CLARTÉ DU TEXTE/.test(t), image: /base64/.test(t) });
      const o = JSON.stringify(reponse(sch.properties));
      return r.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify(oai ? { choices: [{ message: { role: 'assistant', content: o }, finish_reason: 'stop' }], usage: { prompt_tokens: 3000, completion_tokens: 500 } } : { content: [{ type: 'text', text: o }], usage: { input_tokens: 3000, output_tokens: 500 }, model: c.model, stop_reason: 'end_turn' }) });
    });
    await page.evaluate(async () => { localStorage.setItem(TMImport.shared.lsKey, 'cle-de-test-claude'); localStorage.setItem('tm_openai_key', 'cle-de-test-openai'); await T.demarrer('green_normal'); T.clic('resources/plant'); TMErgo.applyTitle('Serre'); TMErgo.applyCost(9); TMAssist.setTab('bal'); T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately(); await TMCartes.enregistrer(true); });
    await page.waitForTimeout(700); await page.evaluate(() => { TMBalance.startBackground(); TMAvisGPT.lancer(); }); await page.waitForFunction(() => TMBalance.bgState().has && TMAvisGPT.etat().has);
    out.dOffice = envois.splice(0).sort((a, b) => a.ia < b.ia ? -1 : 1);
    const ZONES = { claude: '#eq-result', gpt: '#gpt-body' }, ouvrir = k => page.evaluate(k => k === 'gpt' ? TMAvisGPT.revoir() : TMBalance.revoir(), k), fermer = () => page.evaluate(() => document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden')));
    for (const k of ['claude', 'gpt']) {
      const z = ZONES[k], r = out[k] = {}; await ouvrir(k); await page.waitForTimeout(300); r.avant = await texte(page, z); await photo(page, 'avis-' + k);
      r.detailsSections = await page.evaluate(z => [...document.querySelectorAll(z + ' .sy-det')].map(d => d.closest('[data-sy]').getAttribute('data-sy')), z);
      for (const g of ['icones']) { await page.click(z + ' [data-ad-go="' + g + '"]'); await page.waitForFunction(s => !document.querySelector(s), z + ' [data-ad="' + k + '|' + g + '"].ad-ligne'); }
      r.demandes = envois.splice(0);
      const bas = () => page.evaluate(z => [...document.querySelectorAll(z + ' [data-ad], ' + z + ' [data-cl-sec]')].map(e => e.innerText.split('\n').filter(Boolean).slice(0, 4).join(' | ')), z);
      r.apres = await bas(); await photo(page, 'avis-demande-' + k); await fermer(); await ouvrir(k); r.rouvert = JSON.stringify(await bas()) === JSON.stringify(r.apres); await fermer();
    }
    out.depenses = await page.evaluate(() => TMCost.liste().map(e => TMCost.NOMS[e.k] + ' : ' + e.m).sort());
    out.garde = await page.evaluate(() => ['claude', 'gpt'].map(k => { const a = TMAvisDernier.lire(k).res; return [a.iconography.verdict, a.clarity.verdict].join(' / '); }));
    // 581 : la proposition de titre et d'ambiance, bien visible ; posée, l'avis reste valable. 580 : plus aucun bouton pour le coût.
    await ouvrir('gpt'); out.proposition = await texte(page, '#gpt-body .sy-prop'); await page.click('#gpt-body .sy-prop [data-sy-app="duo"]'); await page.waitForTimeout(300);
    out.applique = await page.evaluate(() => [TMErgo.cardTexts().title, TMErgo.cardTexts().flavor, TMAvisGPT.etat().stale, [...document.querySelectorAll('#gpt-body button')].filter(b => /co[ûu]t|prix/i.test(b.textContent)).length]);
    out.ancien = await page.evaluate(() => { const p = { ok: true, puces: ['x'], solution: 'Je garderais.', details: '- creuser' }, d = document.createElement('div'); d.innerHTML = TMSynthese.html({ style: 'banale', verdict: 'v', equilibrage: p, jouer: p, composition: p, coherence: Object.assign({ controles: [{ element: 'titre', statut: 'oui', note: 'colle' }] }, p) }, { nom: 'Ancienne' }); return [...d.querySelectorAll('.sy-sec')].map(s => s.querySelector('.sy-head').textContent + (s.querySelector('.sy-det') ? ' (Détails)' : '') + [...s.querySelectorAll('.sy-chip')].map(c => ' ' + c.textContent).join()); });
    return out;
  } }
];
