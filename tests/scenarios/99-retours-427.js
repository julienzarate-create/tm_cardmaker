// Points 427 à 449 (25 décembre 2026) : analyse de série : fourchettes officielles et extensions à cocher, mode strict, ligne bloquée par « 1,5 carte »,
// aides et phrase sous le curseur, moins de cartes à créer quand plusieurs cases sont cochées. AUCUN appel réel.
'use strict';
const { texte, curseur, photo } = require('./96-retours-340.js').outils, { grande } = require('./98-retours-386.js').outils;
const base = page => page.evaluate(() => document.getElementById('sr-base').innerText.replace(/\s*\n\s*/g, ' | '));
// Une ligne de l'analyse : fourchette, verdict, et ce que montre la jauge (« bande » ou un seul « trait »).
const ligne = (page, id) => page.evaluate(i => { const m = TMSerie.etat().M.find(x => x.id === i), b = document.querySelector('.sr-j-b[data-sr-f="' + i + '"] .sr-j-ref'), r = v => Math.round(v * 10) / 10; return m && { officiel: [r(m.min), r(m.max)], serie: r(m.serie), ecart: r(m.ecart), verdict: m.verdict, jauge: b && (b.classList.contains('bande') ? 'bande' : 'trait') }; }, id);

module.exports = [
  // 442 et 448 : la base = le tableur ; 435 et 444 : fourchette = plus petit et plus grand chiffre des combinaisons cochées.
  { nom: 'base-officielle-et-combinaisons', noeud: async page => page.evaluate(() => {
    const R = window.TM_REFERENCE_SERIE, C = window.TM_REFERENCE_COMBOS, K = TMSerieConseils, out = { cartes: {}, combinaisons: Object.keys(C.valeurs).length, faux: [] };
    Object.keys(R).forEach(k => { out.cartes[k] = [R[k].n, R[k].badges.n, R[k].badges.science, R[k].badges.building]; });
    // Mêmes chiffres par les deux chemins (sauf « boîtes », comptées autrement en mode strict).
    const nu = o => { const x = JSON.parse(JSON.stringify(o)); delete x.boites; delete x.boitesEre; delete x.lettres; delete x.combos; return JSON.stringify(x, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(q => [q, v[q]])) : v); };
    [['bp', ''], ['bv', 'V'], ['bc', 'C'], ['tous', 'VC']].forEach(q => { const f = K.fourchette(q[1]); if (nu(f) !== nu(R[q[0]])) out.faux.push(q[0]); if (f.combos.length !== 1 << q[1].length) out.faux.push('combos ' + q[1]); });
    if (JSON.stringify(K.fourchette('VCTDP').boites) !== JSON.stringify(R.bp.boites)) out.faux.push('boîtes');
    // Sans Vénus : aucun badge ni cran de Vénus, même sur les cartes des autres boîtes.
    Object.keys(C.valeurs).filter(k => !k.includes('V')).forEach(k => { const f = K.fourchette(k); if (f.badges.venus || f.params.venus) out.faux.push('Vénus dans ' + k); });
    return out;
  }) },
  // 430, 444 et 445 : bande ou trait, cases cochées, rien de coché = valeur unique, mode strict, réglages gardés après F5.
  { nom: 'fourchette-extensions-et-mode-strict', noeud: async page => {
    const out = {}, ids = ['b:building', 'b:animal', 'a:moy', 'b:venus', 'k:vert']; await grande(page); await page.evaluate(() => { TMSerie.setExpert(true); TMSerie.choisirFourchette('VCTDP'); });
    const lire = async () => { const o = { base: await base(page) }; for (const i of ids) o[i] = await ligne(page, i); return o; };
    out.toutes = await lire(); await photo(page, 'f1');
    out.dedans = await page.evaluate(() => { const M = TMSerie.etat().M.filter(m => m.min < m.max && m.serie >= m.min && m.serie <= m.max); return [M.length > 5, M.every(m => m.verdict === 'ok' && !m.ecart && !TMSerieConseils.action(m))]; });
    await page.click('[data-sr-ext="V"]'); out.sansVenus = await lire(); out.lignesVenus = await page.evaluate(() => TMSerie.etat().M.filter(m => /venus/.test(m.id)).length);
    for (const l of ['C', 'T', 'D', 'P']) await page.click('[data-sr-ext="' + l + '"]');
    out.aucune = await lire(); out.bandes = await page.evaluate(() => document.querySelectorAll('.sr-j-ref.bande').length);
    await page.click('#sr-fourch'); out.strict = await lire(); await page.selectOption('#sr-ref', 'tous'); out.strictTous = await ligne(page, 'b:building'); await photo(page, 'f2');
    await page.reload(); await page.waitForFunction(() => window.TMSerie && window.TMErgo); await page.waitForTimeout(500); await page.evaluate(() => TMSerie.ouvrir()); out.apresF5 = await base(page);
    await page.click('#sr-fourch'); out.casesApresF5 = await page.evaluate(() => [...document.querySelectorAll('[data-sr-ext]')].map(e => e.checked)); return out;
  } },
  // 436 : hors de la fourchette, on vise le bord le plus proche de la zone verte.
  { nom: 'fourchette-bord-le-plus-proche', noeud: async page => {
    await grande(page); await page.evaluate(() => TMSerie.choisirFourchette('VCTDP'));
    return page.evaluate(() => { const o = TMSerie.stats(), K = TMSerieConseils, rg = { tol: 10, venus: true, ignores: {} }, M = K.parId(K.mesures(o.P, o.R, rg)), out = {};
      K.solutions(o.P, o.R, rg).filter(s => /^(sans|creer:b):/.test(s.id)).forEach(s => { const m = M[s.corrige[0]], n = s.n, creer = s.type === 'creer', apres = (m.cnt + (creer ? n : -n)) * 100 / (m.N + (creer ? n : 0)), moins = (m.cnt + (creer ? n - 1 : 1 - n)) * 100 / (m.N + (creer ? n - 1 : 0));
        const ok = v => { const r = Math.max(m.min, Math.min(m.max, v)); return Math.abs(v - r) <= K.tolerance(r, 10, m.N).vert + 0.12; }; out[s.t] = [ok(apres) ? 'juste assez' : 'pas assez', n > 1 && ok(moins) ? 'une de trop' : '']; });
      return out; });
  } },
  // 427 : mention sur les lignes bloquées ; elle disparaît quand le curseur reprend la main. 447 : paliers et phrase.
  { nom: 'limite-une-carte-et-demie-et-phrase', noeud: async page => {
    const out = {}; await grande(page); await page.evaluate(() => TMSerie.choisirReference('bp'));
    for (const v of [1, 3, 5, 10, 15, 20]) { await curseur(page, v); out[v] = await page.evaluate(() => ({ phrase: document.getElementById('sr-phrase').textContent, palier: [...document.querySelectorAll('.sr-paliers .on')].map(e => e.textContent), limites: ['c:3', 'c:2', 'k:vert'].map(i => { const e = document.querySelector('.sr-j-b[data-sr-f="' + i + '"] .sr-j-lim'); return e ? e.textContent : ''; }) })); }
    await page.evaluate(() => TMSerie.choisirFourchette('VCTDP')); out.fourchette = await page.evaluate(() => document.getElementById('sr-phrase').textContent); return out;
  } },
  // 446 : aide de la fourchette, avec les vrais chiffres ; elle suit les cases et le mode strict.
  { nom: 'comprendre-la-fourchette', noeud: async page => {
    const out = {}; await grande(page); await page.evaluate(() => TMSerie.choisirFourchette('VC')); await page.click('#sr-aide-fb'); out.VC = await texte(page, '.sr-aide-f'); await photo(page, 'g1');
    await page.click('#sr-fourch'); out.strict = await texte(page, '.sr-aide-f'); await page.click('#sr-aide-fb'); out.referme = await page.evaluate(() => document.getElementById('sr-aide-f').innerHTML); return out;
  } },
  // 449 : plusieurs cases cochées = des cartes qui répondent à plusieurs demandes ; chaque case garde son nombre de cartes.
  { nom: 'moins-de-cartes-a-creer', noeud: async page => {
    const out = {}; await grande(page); await page.evaluate(() => { TMSerie.setExpert(true); TMSerie.choisirFourchette('VCTDP'); });
    out.calcul = await page.evaluate(() => { const o = TMSerie.stats(), K = TMSerieConseils, r = {}; [20, 10, 3].forEach(tol => {
      const rg = { tol, venus: true, ignores: {} }, M = K.parId(K.mesures(o.P, o.R, rg)), L = K.solutions(o.P, o.R, rg).filter(s => s.type === 'creer' && s.n <= 6), buts = [].concat(...L.map(s => Array(s.n).fill(s.but))), t0 = performance.now(), c = K.creations(o.P, o.R, rg, buts);
      r[tol] = { demandees: c.demandees, creees: c.n, minimum: Math.max(...L.map(s => s.n)), nonTenues: L.filter(s => c.types.filter(t => /^moins:/.test(s.but) ? t.params[s.but.slice(6)] < 0 : M[s.but].val(t) > 0).length < s.n).map(s => s.t), rapide: performance.now() - t0 < 8000 }; });
      // Le cas de Julien : 5 à 30 M€ et plus, 5 à action qui fait piocher, 4 qui baissent une production, 4 Science qui font piocher = 18 demandes.
      const buts = [].concat(Array(5).fill('c:3'), Array(5).fill('h:action'), Array(4).fill('x:prod'), Array(4).fill('hb:science')), rg = { tol: 10, venus: true, ignores: {} }, M = K.parId(K.mesures(o.P, o.R, rg)), c = K.creations(o.P, o.R, rg, buts);
      r.casDeJulien = { demandees: c.demandees, creees: c.n, tenues: ['c:3', 'h:action', 'x:prod', 'hb:science'].map(i => c.types.filter(t => M[i].val(t) > 0).length) }; return r; });
    const seul = await page.evaluate(() => { const s = TMSerie.etat().solus.filter(x => x.type === 'creer' && x.n > 1 && x.n <= 10), fam = {}; return s.filter(x => { const f = x.but.split(':')[0]; return !fam[f] && (fam[f] = 1); }).slice(0, 4).map(x => x.id); });
    const cocher = id => page.evaluate(i => { const e = [...document.querySelectorAll('[data-sr-coche]')].find(x => x.getAttribute('data-sr-coche') === i); e.checked = true; e.onchange(); }, id), bilan = () => page.evaluate(() => [...document.querySelectorAll('.sr-si > p:not(.sr-si-note)')].slice(0, 2).map(p => p.innerText.replace(/\n/g, ' | ')).concat([...document.querySelectorAll('.sr-si [data-sr-prep]')].map(b => b.innerText)));
    await cocher(seul[0]); out.uneCase = await bilan(); for (const i of seul.slice(1)) await cocher(i); out.quatreCases = await bilan(); await page.evaluate(() => document.querySelector('.sr-solus').scrollIntoView()); await photo(page, 'h1'); return out;
  } }
];
