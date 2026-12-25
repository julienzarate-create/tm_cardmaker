// Points 450 à 474 (25 décembre 2026) : note sans poids double et cartes mortes, flèches ▼ ▲, vue simplifiée, solutions refusées qui reviennent,
// « Recommencer l'analyse », carte exclue d'un compte, solde net des paramètres, idées qui bouclent, prérequis réel dans les avis. AUCUN appel réel.
'use strict';
const { preparerSerie, analyser, bande, texte, curseur, photo } = require('./96-retours-340.js').outils;
const { grande } = require('./98-retours-386.js').outils;
const ligne = (page, id) => page.evaluate(i => { const e = document.querySelector('.sr-j-b[data-sr-f="' + i + '"]'); return e ? e.parentNode.innerText.replace(/\s*\n\s*/g, ' | ') : ''; }, id);
const recharger = async page => { await page.reload(); await page.waitForFunction(() => window.TMSerie && window.TMErgo); await page.waitForTimeout(800); };

module.exports = [
  // 455 : risques : maximum = cartes mortes (plus grave tôt), minimum = risque léger ; « Partie trop courte » reste.
  { nom: 'risques-cartes-mortes', noeud: async page => page.evaluate(() => {
    const K = TMSerieConseils, m = (id, e) => ({ id, bloc: /^g/.test(id) ? 'param' : 'req', unite: '%', nom: id, ecart: e, serie: 10 + e, ref: 10, min: 10, max: 10, cnt: 10, N: 100, verdict: Math.abs(e) > 1 ? 'bad' : 'ok', tol: { vert: 1, orange: 2.5 } }), f = L => K.risques(L, 10, 9).map(r => r.titre + ' : ' + r.texte);
    return { maximum: f([m('r:max', 5)]), debut: f([m('r:max', 5), m('m:max-debut', 5), m('m:max-fin', 5)]), fin: f([m('m:max-fin', 5)]), minimum: f([m('r:min', 5)]), lesDeux: f([m('r:min', 5), m('r:max', 5)]), oxygene: f([m('g:oxygene', 200)]) };
  }) },
  // 464, 466, 467, 469 : solde net, compensation, plus d'échange de badges, « déplacer » dit vers où.
  { nom: 'solutions-solde-net-et-direction', noeud: async page => {
    const out = {}; await grande(page);
    out.calcul = await page.evaluate(() => { const o = TMSerie.stats(), K = TMSerieConseils, rg = { tol: 10, ignores: {} }, r = {};
      const lire = P => { const L = K.solutions(P, o.R, rg); return { crans: K.parId(K.mesures(P, o.R, rg))['g:oxygene'].cnt, retirer: (L.find(s => s.id === 'moins:oxygene') || {}).n || 0, compenser: (L.find(s => s.id === 'creer:moins:oxygene') || {}).t || '' }; };
      r.avant = lire(o.P); const P = o.P.map((c, i) => i < 3 ? { ...c, params: { ...c.params, oxygene: -1 } } : c); r.troisBaissent = lire(P);
      const s = K.solutions(o.P, o.R, rg).find(x => x.id === 'creer:moins:oxygene'), c = K.creations(o.P, o.R, rg, Array(s.n).fill(s.but)); r.creees = [c.n === s.n, c.types.every(t => t.params.oxygene === -1), K.parId(K.mesures(o.P.concat(c.types), o.R, rg))['g:oxygene'].verdict];
      r.echanges = K.solutions(o.P, o.R, rg).filter(x => /^echange|Changer le badge/.test(x.id + x.t)).length;
      // Trop de minimums de début, pas assez de milieu ; assez de minimums en tout, puis trop.
      const moments = (n, d) => { let k = 0; return o.P.map((x, i) => { const y = { ...x, req: '', reqPar: '', reqMoment: '', reqVal: null }; if (i % 2 && k < n) { k++; Object.assign(y, k <= d ? { req: 'parametre', reqPar: 'temperature', reqMoment: 'debut', reqVal: -24 } : { req: 'parametre', reqPar: 'oxygene', reqMoment: 'fin', reqVal: 11 }); } return y; }); };
      const dep = P => K.solutions(P, o.R, rg).filter(x => /^ote:m:min/.test(x.id)).map(x => { const A = K.parId(K.mesures(K.appliquer(P, [x]), o.R, rg)), B = K.parId(K.mesures(P, o.R, rg)); return [x.t, x.corrige.map(i => i + ' ' + B[i].cnt + ' → ' + A[i].cnt).join(', ')]; });
      r.deplacer = dep(moments(50, 42)); r.retirerOu = dep(moments(80, 70)); return r; });
    return out;
  } },
  // 466, 479, 480 : sur une vraie carte, un paramètre en négatif retire ses crans (l'Océan aussi) et le texte automatique le dit.
  { nom: 'carte-qui-baisse-un-parametre', noeud: async page => page.evaluate(async () => {
    const r = {}; for (const [k, src] of [['temperature', 'temperature'], ['oxygene', 'oxygen'], ['venus', 'venus'], ['ocean', 'ocean']]) { await T.demarrer('red_normal'); T.clic((k === 'ocean' ? 'tiles/' : 'globalparameters/') + src); await T.pause(30); const l = Object.values(aLayers).filter(x => x.type === 'block' && blockList[x.iNum].src === src).pop(); l._sm.n = 2; l._sm.neg = true; drawProject(); saveToHistory(); autoSaveImmediately(); r[k] = [TMSerie.evaluerCarte({ json: lastAutoSave }).params, TMErgo.generateDescription()]; }
    return r;
  }) },
  // 456 à 459 et 468 : ▼ abaisse, ▲ remonte, filtre gardé, nombre de cartes, note avant et après ; « dont » hors du vert visible.
  { nom: 'fleches-et-vue-simplifiee', noeud: async page => {
    const out = {}; await page.setViewportSize({ width: 1600, height: 1000 }); await preparerSerie(page); await analyser(page); await photo(page, 'f0');
    const vue = async () => [await page.evaluate(() => ({ fenetre: !document.getElementById('serie-overlay').classList.contains('hidden'), onglet: (document.getElementById('sr-retour') || {}).innerText || '', bulle: (document.getElementById('sr-retour') || {}).title || '' })), await bande(page)];
    await page.click('#sr-baisser'); await page.waitForTimeout(500); out.sansFiltre = await vue(); await page.click('#sr-retour'); await page.waitForTimeout(500); out.remontee = await vue();
    await page.click('.sr-j [data-sr-f="b:plant"]'); await page.click('#sr-baisser'); await page.waitForTimeout(500); out.avecFiltre = await vue(); await photo(page, 'f1'); await page.click('#sr-retour'); await page.waitForTimeout(500);
    out.positionStable = await page.evaluate(() => document.getElementById('serie-overlay').getBoundingClientRect().top >= document.getElementById('serie-zone').getBoundingClientRect().bottom - 2);
    await page.check('[data-sr-coche="sans:plant"]'); out.note = [await texte(page, '.sr-si-note'), await page.evaluate(() => document.querySelector('.sr-note-n').innerText)]; await photo(page, 'f2');
    await page.setViewportSize({ width: 1920, height: 1080 }); await page.evaluate(() => { TMSerie.setExpert(true); TMSerie.ouvrir(); }); await page.evaluate(() => 0); await grande(page);
    out.dont = await page.evaluate(() => { const s = TMSerie.etat(); s.cartes.forEach((c, i) => { c.pvFixe = i % 16 < 1 ? 1 : 0; c.f.pv = false; c.pvK = ''; c.pvPar = ''; c.pvTaux = 0; if (i % 7 === 0) { c.pvPar = 'ressource'; c.pvTaux = 1; c.f.pv = true; } }); if (document.getElementById('sr-simple').getAttribute('aria-pressed') === 'false') document.getElementById('sr-simple').click(); else TMSerie.choisirReference('bp');
      return [...document.querySelectorAll('.sr-j')].filter(e => /^(pv|o:pv|v):?/.test(e.querySelector('[data-sr-ign]').getAttribute('data-sr-ign'))).map(e => (e.classList.contains('sr-j-gris') ? '(grisée) ' : '') + e.innerText.replace(/\s*\n\s*/g, ' | ')); });
    return out;
  } },
  // 461 à 463 : une solution refusée revient si l'écart change nettement ; « Recommencer l'analyse ».
  { nom: 'refus-qui-reviennent-et-recommencer', noeud: async page => {
    const out = {}; await preparerSerie(page); await analyser(page); const ids = () => page.evaluate(() => TMSerie.etat().solus.map(s => s.id)), garde = () => page.evaluate(() => localStorage.getItem('tm_serie_ecartees'));
    await page.click('[data-sr-non="sans:plant"]'); out.refusee = [(await ids()).includes('sans:plant'), await texte(page, '.sr-ecartees summary')];
    // Deux cartes Plante de moins : l'écart bouge peu. Six de plus : nettement.
    const change = n => page.evaluate(async k => { let i = 0; TMSerie.etat().cartes.forEach(c => { c._t = c._t || c.tags; c.tags = c._t; if (c.tags.includes('plant') && i++ < k) c.tags = c.tags.filter(t => t !== 'plant'); }); TMSerie.choisirFourchette('VCTDP'); }, n);
    await change(2); out.peu = (await ids()).includes('sans:plant'); await change(9); out.nettement = [(await ids()).includes('sans:plant'), await texte(page, '.sr-revenue')]; await photo(page, 'r1');
    await page.click('[data-sr-non="sans:plant"]'); out.refuseeEncore = (await ids()).includes('sans:plant');
    // Ancien réglage (1 au lieu de l'écart) : toujours refusée, l'écart du jour est noté.
    await page.evaluate(() => { localStorage.setItem('tm_serie_ecartees', '{"B":{"sans:plant":1}}'); TMSerie.choisirFourchette('VCTDP'); }); out.ancien = [(await ids()).includes('sans:plant'), /"e":/.test(await garde())];
    await page.check('[data-sr-ign="b:science"]'); await page.check('.sr-lsolu [data-sr-coche]'); await page.click('.sr-j [data-sr-f="k:vert"]');
    await page.click('#sr-reprise'); out.question = await texte(page, '.modal p[style*="pre-line"]'); await photo(page, 'r2'); await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.offsetParent && b.innerText === 'Annuler').pop().click()); await page.waitForTimeout(150); out.annule = (await ids()).includes('sans:plant');
    await page.click('#sr-reprise'); await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.offsetParent && b.innerText === 'Recommencer').pop().click()); await page.waitForTimeout(300);
    out.apres = [(await ids()).includes('sans:plant'), await garde(), await page.evaluate(() => { const s = TMSerie.etat(); return { ignorees: s.M.filter(m => m.ignoree).length, coches: Object.keys(s.coches).length, filtres: s.filtres.length, tolerance: document.getElementById('sr-tol').value }; }), await bande(page)]; return out;
  } },
  // 465 : une carte sort du compte d'UNE statistique ; gardé avec la carte (ouverte ou non), dans le RAW, annulable.
  { nom: 'carte-exclue-d-un-compte', noeud: async page => {
    const out = {}; await page.setViewportSize({ width: 1600, height: 1000 }); await preparerSerie(page); await analyser(page); await page.evaluate(() => TMSerie.setExpert(true)); await page.evaluate(() => TMSerie.choisirFourchette('VCTDP'));
    const titre = () => page.evaluate(() => TMSerie.etat().solus.find(s => s.id === 'moins:oxygene').t), ouvrir = async () => { await page.click('[data-sr-s="moins:oxygene"] .sr-cartes summary'); await page.waitForTimeout(200); };
    out.avant = [await titre(), await ligne(page, 'g:oxygene')]; await ouvrir(); out.cartes = await texte(page, '[data-sr-s="moins:oxygene"] .sr-cl'); await page.evaluate(() => document.querySelector('[data-sr-s="moins:oxygene"]').scrollIntoView({ block: 'center' })); await photo(page, 'c1');
    const fiches = () => page.evaluate(async () => { const l = await TMSeries.cartesDeLaSerie('B'); return l.map(c => [c.titre, JSON.parse(c.json).find(x => x.type === 'base')._horsCompte, !!c.valide]).filter(x => x[1]); });
    await page.click('[data-sr-s="moins:oxygene"] .sr-cl [data-sr-hors]'); await page.waitForTimeout(900); out.apres = [await titre(), await ligne(page, 'g:oxygene'), await fiches()];
    out.resteCompte = await page.evaluate(() => { const c = TMSerie.etat().cartes.find(x => Object.keys(x.hors || {}).length), M = TMSerieConseils.parId(TMSerie.etat().M); return [M['g:oxygene'].val(c), M['p:parametres'].val(c), M['b:plant'].val(c)]; });
    await recharger(page); await analyser(page); out.apresF5 = await ligne(page, 'g:oxygene');
    // La carte ouverte dans l'éditeur, puis son RAW exporté et rouvert.
    out.courante = await page.evaluate(async () => { const l = await TMSeries.cartesDeLaSerie('B'), c = l.find(x => JSON.parse(x.json).find(y => y.type === 'base')._horsCompte); await TMCartes.ouvrirCarte(c.id); await TMCartes.modifierFond(c.id, b => { b._horsCompte = ['g:oxygene', 'b:plant']; }); return [aLayers.dragdropdiv0._horsCompte, JSON.parse((await TMCartes.lire(c.id)).json).find(y => y.type === 'base')._horsCompte]; });
    await analyser(page); await page.click('.sr-cartes[data-sr-d="hors"] summary'); out.exclues = await texte(page, '.sr-cartes[data-sr-d="hors"]'); await page.evaluate(() => document.querySelector('.sr-cartes[data-sr-d="hors"]').scrollIntoView({ block: 'center' })); await photo(page, 'c2');
    await page.click('[data-sr-rec][data-sr-stat="g:oxygene"]'); await page.waitForTimeout(900); out.recomptee = [await titre(), await fiches()]; return out;
  } },
  // 470 à 474 : le vert ne guide jamais ; jamais de maximum d'office ; les idées bouclent et le site dit pourquoi.
  { nom: 'idees-orange-et-rouge-seulement', noeud: async page => {
    const out = {}; await grande(page);
    out.sansMaximum = await page.evaluate(() => { TMSerie.choisirFourchette('VCTDP'); const o = TMSerie.stats(), K = TMSerieConseils, rg = { tol: 10, venus: true, ignores: {}, simple: true };
      // Le cas de Julien : minimums en trop, maximums dans le vert, « début de partie » à la limite.
      let n = 0; const P = o.P.map((c, i) => { const y = { ...c }; if (!c.req && n < 8) { n++; Object.assign(y, { req: 'maximum', reqPar: ['temperature', 'oxygene', 'ocean', 'badge'][n % 4], reqMoment: n % 4 === 3 ? '' : n === 1 ? 'debut' : n % 2 ? 'milieu' : 'fin' }); } return y; });
      const M = K.parId(K.mesures(P, o.R, rg)), x = K.idees(P, o.R, rg); return { stats: ['r:min', 'r:max', 'm:max-debut', 'm:max-milieu', 'm:max-fin'].map(i => i + ' ' + M[i].cnt + ' ' + M[i].verdict), maximums: x.liste.filter(d => /^max/.test(d.s.req)).length, cause: x.liste.filter(d => /^max/.test(d.s.req)).map(d => d.s.req), minimums: x.liste.filter(d => /^min/.test(d.s.req)).length, n: x.liste.length > 0 }; }); await page.evaluate(() => TMSerie.choisirReference('bp'));
    await page.click('#sr-idee'); const n = await page.evaluate(() => TMSerie.etat().idee.liste.length), suivi = () => page.evaluate(() => [document.querySelector('.sr-idee-t').innerText, document.querySelector('.sr-idee-b > .sr-muted').innerText]);
    const vues = [await suivi()]; for (let i = 0; i < n; i++) { await page.click('#sr-autre'); vues.push(await suivi()); }
    out.boucle = { n, differentes: new Set(vues.map(v => v[0])).size, retour: vues[n][0] === vues[0][0], compteurs: vues.map(v => v[1]), message: await page.evaluate(() => [...document.querySelectorAll('.sr-idee-c > .sr-muted')].pop().innerText) }; await page.evaluate(() => document.querySelector('.sr-idee').scrollIntoView()); await photo(page, 'i2');
    // Série parfaite sauf un détail : idées qui abîment un peu, annoncées ; aucune idée : explication.
    await curseur(page, 1); out.serre = await page.evaluate(() => { const i = TMSerie.etat().idee; return i.liste.map(d => [d.rang, d.abime.length]); }); out.affiche = await texte(page, '.sr-idee p'); return out;
  } },
  // 460 : le prérequis de l'encadré fait foi ; un texte en retard est signalé avant l'avis et dans les deux demandes.
  { nom: 'prerequis-reel-et-texte-en-retard', noeud: async page => {
    const out = {}; out.cas = await page.evaluate(async () => {
      const r = {}, poser = async (req, elt, n, v) => { await T.demarrer('green_normal'); if (req) { T.clic(req); T.deposer(elt, 250, 120); await T.pause(20); const l = Object.values(aLayers).filter(x => x._inReq && x.type === 'block' && elt.endsWith(blockList[x.iNum].src)).pop(); if (l) { if (n) l._sm.n = n; if (v !== undefined) l._sm.v = v; } } };
      const ecrire = (d, f) => { const l = Object.values(aLayers).find(x => x.type === 'text' && x.role === 'description'); if (l && d !== null) { l.data = d; l._autoText = undefined; } if (f) TMErgo.applyFlavor(f); drawProject(); saveToHistory(); };
      const lire = () => TMErgo.prerequisCites().map(x => x.ou + ' : ' + x.cite);
      await poser(); ecrire('La température doit être de −20 °C ou plus. Gagnez 3 M€.', 'À −20 °C, la flamme tient encore.'); r.retire = lire(); r.note = TMErgo.notePrerequis(); r.alerte = TMErgo.alertePrerequis();
      await poser('requisites/min_medium', 'globalparameters/temperature', 0, -20); ecrire('Nécessite une température d’au moins -20°C. Augmentez la température de 1 cran.', 'À −20 °C, la flamme tient encore.'); r.juste = lire(); r.noteJuste = TMErgo.notePrerequis();
      Object.values(aLayers).filter(x => x._inReq && x._sm)[0]._sm.v = -12; r.change = lire();
      await poser('requisites/max_big', 'globalparameters/oxygen', 0, 5); ecrire('Le niveau d’oxygène doit être de 5% ou moins.'); r.max = lire(); ecrire('Nécessite au moins 5% d’oxygène.'); r.mauvaisSens = lire();
      await poser('requisites/min_medium', 'tags/science', 3); ecrire('Nécessite 3 badges Science. Piochez 2 cartes.'); r.badges = lire(); ecrire('Nécessite 2 badges Science.'); r.badgesFaux = lire();
      await poser('requisites/min_medium', 'tiles/ocean', 3); ecrire('Nécessite 3 tuiles Océan. Si Vénus est à 10% ou plus, gagnez 2 M€. Augmentez l’oxygène de 2 % au moins.'); r.oceans = lire();
      await poser(); ecrire(null); r.vide = [lire(), TMErgo.alertePrerequis(), TMErgo.notePrerequis()];
      // Avis gardé : retirer le prérequis le rend périmé.
      await poser('requisites/min_medium', 'globalparameters/temperature', 0, -20); const s = TMErgo.jeuSig(); Object.keys(aLayers).filter(i => aLayers[i]._inReq || (aLayers[i].type === 'block' && blockList[aLayers[i].iNum].src === 'min_medium')).forEach(i => TMErgo.removeLayer(i)); r.avisPerime = !TMErgo.memeJeu(s, () => ''); return r; });
    out.regle = await page.evaluate(() => /PRÉREQUIS RÉEL DE LA CARTE » est donnée, elle seule fait foi/.test(TMSynthese.consigne()));
    await page.evaluate(async () => { await T.demarrer('green_normal'); TMErgo.applyFlavor('À −20 °C, la flamme tient encore.'); drawProject(); saveToHistory(); }); await page.waitForTimeout(1200); out.visible = await page.evaluate(() => [...document.querySelectorAll('.zr-prereq, .as-status.err')].filter(e => e.offsetParent).map(e => e.innerText)); await photo(page, 'p1'); return out;
  } }
];
