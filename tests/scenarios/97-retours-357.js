// Points 357 à 384 (24 et 25 décembre 2026) : règle du « et », Mode normal épuré, action par ligne, mères et « dont », solutions écartées, « Si tu
// fais ça » qui suit les cases, filtre gardé, points de victoire, quantités retirées, prérequis détaillés, alertes des cartes créées. AUCUN appel réel.
'use strict';
const { preparerSerie, analyser, bande, texte, curseur, photo } = require('./96-retours-340.js').outils;
const expert = async (page, v) => { await page.evaluate(x => TMSerie.setExpert(x), v); await analyser(page); };
const ligne = (page, id) => page.evaluate(i => { const b = document.querySelector('.sr-j-b[data-sr-f="' + i + '"]'); return b ? b.parentNode.innerText.replace(/\s*\n\s*/g, ' | ') : null; }, id);

module.exports = [
  // 357 : « et » entre deux productions ou même verbe ; un point sinon, même sur une seule rangée.
  { nom: 'regle-du-et', page: async () => [
    ['Augmentez la température de 1', 'Augmentez l’oxygène de 1'], ['Augmentez la température de 1', 'Gagnez 2 titanes'], ['Placez une tuile Océan', 'Ajoutez 1 microbe à cette carte'],
    ['Diminuez votre production d’énergie de 1', 'Augmentez votre production de M€ de 2'], ['Diminuez votre production d’énergie de 1', 'Augmentez votre production de M€ de 2', 'Augmentez la température de 1'],
    ['Diminuez votre production d’énergie de 1', 'Augmentez l’oxygène de 1'], ['Piochez 2 cartes', 'Piochez une carte', 'Gagnez 1 acier'], ['Gagnez 1 acier pour chaque badge', 'Gagnez 2 plantes']
  ].map(l => relier(l, true).join('. ') + '.') },
  { nom: 'analyse-serie-normal-et-expert', noeud: async page => {
    const out = {}; await preparerSerie(page); await analyser(page); await photo(page, 'n1');
    const vue = () => page.evaluate(() => { const b = document.getElementById('sr-body'), g = document.querySelector('.sr-grille.quatre'); return { bouton: document.getElementById('sr-expert').innerText, blocs: [...g.querySelectorAll('.sr-h')].map(x => x.innerText), lignes: g.querySelectorAll('.sr-j').length, ignorer: g.querySelectorAll('[data-sr-ign]').length, pourcentages: (g.innerText.match(/%|pts/g) || []).length > 0, colonnes: getComputedStyle(g).columnCount, mots: b.innerText.split(/\s+/).length > 900 ? 'beaucoup' : 'peu', deborde: b.scrollWidth > b.clientWidth + 1 }; });
    out.normal = await vue(); await page.evaluate(() => { document.querySelector('#serie-overlay .modal').scrollTop = 900; }); await page.waitForTimeout(200);
    out.boutonToujoursVisible = await page.evaluate(() => { const r = document.getElementById('sr-expert').getBoundingClientRect(); return document.elementFromPoint(r.left + 5, r.top + 5).id; });
    await page.click('#sr-expert'); await page.waitForTimeout(300); out.expert = await vue(); await page.evaluate(() => { document.querySelector('#serie-overlay .modal').scrollTop = 0; }); await photo(page, 'e1');
    out.lignes = await texte(page, '.sr-j'); out.tri = await page.evaluate(() => { const g = TMSerie.etat().solus.map(s => s.grave); return g.every((v, i) => !i || v <= g[i - 1] + 1e-9); });
    await curseur(page, 20); out.vingt = [await page.evaluate(() => document.getElementById('sr-tol').max), await ligne(page, 'b:plant')]; await curseur(page, 1); out.un = await ligne(page, 'b:plant');
    return out;
  } },
  // 365 et 366 : la mère ignorée ignore ses « dont », pour toujours ; 371 et 374 : solution écartée, pour cette série seulement.
  { nom: 'analyse-serie-ignorer-et-ecarter', noeud: async page => {
    const out = {}; await preparerSerie(page); await expert(page, true);
    const dont = m => page.evaluate(x => [...document.querySelectorAll('[data-sr-ign]')].filter(c => c.getAttribute('data-sr-ign').startsWith(x)).map(c => [c.getAttribute('data-sr-ign'), c.checked, c.disabled]), m), ids = () => page.evaluate(() => TMSerie.etat().solus.map(s => s.id));
    out.avant = (await ids()).filter(i => /:(r|m):|:r:|:m:/.test(i)); await page.check('[data-sr-ign="r:min"]'); out.mere = await dont('r:min'); out.moments = await dont('m:min'); out.apres = (await ids()).filter(i => /:min/.test(i));
    await page.reload(); await page.waitForFunction(() => window.TMSerie && window.TMErgo); await page.waitForTimeout(800); await analyser(page); out.apresF5 = await page.evaluate(() => document.querySelector('[data-sr-ign="r:min"]').checked);
    await page.check('[data-sr-coche="sans:plant"]'); await page.click('[data-sr-non="sans:plant"]'); out.ecartee = [(await ids()).includes('sans:plant'), await texte(page, '.sr-ecartees summary'), await page.evaluate(() => [localStorage.getItem('tm_serie_ecartees'), !!TMSerie.etat().coches['sans:plant']]), await ligne(page, 'b:plant')];
    await expert(page, false); out.resume = await texte(page, '.sr-resume2'); await page.click('.sr-ecartees summary'); await page.click('[data-sr-oui="sans:plant"]'); out.remise = [(await ids()).includes('sans:plant'), await page.evaluate(() => localStorage.getItem('tm_serie_ecartees'))];
    return out;
  } },
  // 373 et 376 : autant de cartes que coché, chacune répond à sa solution ; pastilles avant → après.
  { nom: 'analyse-serie-si-tu-fais-ca', noeud: async page => {
    const out = {}; await preparerSerie(page); await expert(page, true);
    out.toutesLesCreations = await page.evaluate(() => { const o = TMSerie.stats(), K = TMSerieConseils, rg = { tol: 6, ignores: {}, venus: true, colonies: true, turmoil: true }, M = K.parId(K.mesures(o.P, o.R, rg)), t0 = performance.now(), faux = [];
      TMSerie.solutions(o).filter(s => s.type === 'creer').forEach(s => { const c = K.creations(o.P, o.R, rg, Array(s.n).fill(s.but)); if (c.n !== s.n || !c.types.every(t => /^moins:/.test(s.but) ? t.params[s.but.slice(6)] < 0 : M[s.but].val(t) > 0)) faux.push(s.id); }); return { faux, rapide: performance.now() - t0 < 8000 }; });
    const cocher = async l => { for (const i of l) await page.check('[data-sr-coche="' + i + '"]'); }, nb = () => page.evaluate(() => { const n = {}; TMSerie.etat().solus.forEach(s => { if (TMSerie.etat().coches[s.id]) n[s.id] = s.n; }); return { coches: n, phrase: document.querySelector('.sr-si p:not(.sr-si-note)').innerText, bouton: (document.querySelector('.sr-si [data-sr-prep]') || {}).innerText }; });
    await cocher(['creer:c:0']); out.une = await nb(); await cocher(['creer:b:science']).catch(() => {}); await cocher(['creer:k:rouge']).catch(() => {}); out.plusieurs = await nb(); out.cadre = await texte(page, '.sr-si'); await photo(page, 's1');
    out.pastilles = await page.evaluate(() => document.querySelectorAll('.sr-si > .sr-si-l .sr-rond').length > 0); await expert(page, false); await page.evaluate(() => document.querySelectorAll('.sr-autres').forEach(d => { d.open = true; })); await page.check('[data-sr-coche="creer:c:0"]'); out.normal = await page.evaluate(() => /%/.test(document.querySelector('.sr-si').innerText)); return out;
  } },
  // 368 : la croix garde le filtre ; il se retire dans la bande, et rouvrir l'analyse le garde aussi.
  { nom: 'analyse-serie-croix-garde-le-filtre', noeud: async page => {
    const out = {}; await preparerSerie(page); await analyser(page); await page.click('.sr-j [data-sr-f="b:plant"]'); await page.click('#serie-overlay .fen-x'); await page.waitForTimeout(300); out.fermee = await bande(page);
    await analyser(page); out.rouverte = await bande(page); await page.click('#serie-overlay .fen-x'); await page.waitForTimeout(200);
    await page.evaluate(() => [...document.querySelectorAll('#lot-bande .lb-v[data-id]')].filter(v => v.offsetParent)[1].click()); await page.waitForTimeout(1200); out.carteOuverte = [await bande(page), await page.evaluate(() => !!document.getElementById('sr-retour'))];
    await page.click('[data-a="filtre-moins"]'); await page.waitForTimeout(300); out.retire = [await bande(page), await page.evaluate(() => TMSerie.etat().dock)]; return out;
  } },
  // Prérequis par type et moment, quantités retirées, PV par ressource / badge / tuile, lus sur de vraies cartes de l'éditeur.
  { nom: 'analyse-serie-lecture-detaillee', noeud: async page => page.evaluate(async () => {
    const out = {}, lire = async (nom, tpl, fn) => { await T.demarrer(tpl); await fn(); T.deselectionner(); await T.pause(30); await TMCartes.enregistrer(true); const c = TMSerie.evaluerCarte(await TMCartes.lire(TMCartes.courante())); out[nom] = { req: [c.req, c.reqPar, c.reqMoment], retire: c.retireQ, pv: [c.pvFixe, c.pvPar, c.pvTaux, TMSerieConseils.pvTotal(c)] }; };
    const req = (max, cle, v) => { T.clic(max ? 'requisites/max_big' : 'requisites/min_medium'); T.deposer(cle, 250, 120); const l = Object.values(aLayers).filter(x => x._inReq && x.type === 'block' && x._sm).pop(); if (l && v !== undefined) l._sm.n = v; };
    await lire('minimum oxygène', 'green_normal', () => req(false, 'globalparameters/oxygen')); await lire('maximum température', 'green_normal', () => req(true, 'globalparameters/temperature')); await lire('minimum océans', 'green_normal', () => req(false, 'tiles/ocean', 6)); await lire('badges', 'green_normal', () => req(false, 'tags/science', 2));
    await lire('attaque', 'red_normal', () => { T.clic('resources/plant'); const l = Object.values(aLayers).filter(x => x.type === 'block' && blockList[x.iNum].src === 'plant').pop(); l.obg = true; l._sm = { n: 5, neg: true }; });
    await lire('2 PV', 'green_normal', () => T.clic('VPs/2')); await lire('PV par badge', 'green_normal', () => { T.clic('VPs/1_for'); T.deposer('tags/jovian', 700, 980); }); await lire('PV par animal', 'blue_normal', () => { T.clic('VPs/1_for'); T.deposer('resources/animal', 700, 980); });
    out.moments = [['temperature', -24], ['temperature', -8], ['temperature', 4], ['oxygene', 4], ['oxygene', 5], ['oxygene', 10], ['ocean', 3], ['venus', 20]].map(x => x.join(' ') + ' : ' + TMSerieConseils.moment(x[0], x[1])); return out;
  }) },
  // 378 et 379 : carte préparée par l'analyse : alerte seulement si la série s'éloigne ; coche par carte ; jamais sur une autre carte.
  { nom: 'analyse-serie-alertes-par-carte', noeud: async page => {
    const out = {}; await preparerSerie(page); await expert(page, false); await page.evaluate(() => document.querySelectorAll('.sr-autres').forEach(d => { d.open = true; })); await page.check('[data-sr-coche="creer:c:0"]'); await page.click('.sr-si [data-sr-prep]'); await page.waitForFunction(() => TMSerie.etat().cartes.length > 26, null, { timeout: 60000 }); await page.waitForTimeout(800);
    await page.evaluate(() => document.getElementById('serie-close').click());
    const ouvrir = async fin => { await page.evaluate(async f => { const l = await TMSeries.cartesDeLaSerie('B'); await TMSeries.construire(l[f ? l.length - 1 : 0].id); }, fin); await page.waitForTimeout(3000); };
    const poser = async cle => { await page.evaluate(async k => { T.deselectionner(); T.clic(k); T.deselectionner(); drawProject(); saveToHistory(); await TMCartes.enregistrer(true); }, cle); await page.waitForTimeout(3500); const t = await texte(page, '.tm-dialogue .modal'); await page.evaluate(() => { const b = document.querySelector('.tm-dialogue .btn'); if (b) b.click(); }); await page.waitForTimeout(200); return t; };
    await ouvrir(true); out.bandeau = await texte(page, '#protege-bandeau'); await photo(page, 'a1'); out.sansRisque = await poser('resources/plant'); out.aggrave = await poser('tags/plant');
    await page.uncheck('#pb-alerte'); await page.waitForTimeout(1500); out.masque = [await texte(page, '#protege-bandeau'), await poser('tags/building')];
    await ouvrir(false); out.ancienne = [await page.evaluate(() => document.getElementById('protege-bandeau').className), await poser('tags/plant')]; await ouvrir(true); out.memorise = await page.evaluate(() => document.getElementById('pb-alerte').checked); return out;
  } }
];
