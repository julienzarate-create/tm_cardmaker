// Points 386 à 426 (25 décembre 2026) : analyse de série : règle unique de tolérance et son aide, 4 colonnes, vue simplifiée, note sur 10 et risques,
// production nette, pioche, coût par badge, « À retirer » / « À créer », cartes conseillées, carte qui améliore la série. AUCUN appel réel.
'use strict';
const { preparerSerie, analyser, bande, texte, curseur, photo } = require('./96-retours-340.js').outils;
const haut = (page, y) => page.evaluate(v => { document.querySelector('#serie-overlay .modal').scrollTop = v; }, y);
const voir = async (page, sel) => page.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'start' }); }, sel);

// Série inventée de 168 cartes (toujours la même), posée directement dans l'analyse : proche de l'officiel, avec des défauts voulus.
const GRANDE = nombre => {
  let g = 7; const alea = () => { g = (g * 16807) % 2147483647; return g / 2147483647; }, tire = (l, p) => { let x = alea() * p.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++) { x -= p[i]; if (x < 0) return l[i]; } return l[0]; };
  const RES = ['megacredits', 'steel', 'titanium', 'plants', 'energy', 'heat'], L = [];
  for (let i = 0; i < nombre; i++) {
    const kind = tire(['automated', 'active', 'event'], [54, 33, 13]), tags = kind === 'event' ? ['event'] : [], nb = tire([0, 1, 2], [6, 52, 42]);
    while (tags.length < nb) { const t = tire(['building', 'space', 'science', 'earth', 'power', 'plant', 'microbe', 'city', 'jovian', 'animal'], [30, 26, 7, 10, 12, 16, 8, 6, 5, 4]); if (!tags.includes(t)) tags.push(t); }
    const c = { fichier: 'carte' + i, titre: 'Carte ' + i, cle: 'x' + i, serie: 'B', num: i + 1, kind, tags, cout: tire([4, 8, 12, 16, 22, 26, 33], [12, 22, 25, 18, 12, 6, 5]), f: { production: false, pv: false, parametres: false, ressources: false, tuiles: false, moteur: kind === 'active' }, params: { temperature: 0, oxygene: 0, ocean: 0, venus: 0 }, prodRes: [], prodNet: {}, gains: [], retire: [], retireQ: {}, pose: [], pvFixe: 0, pvPar: '', pvTaux: 0, pvK: '', req: '', reqPar: '', reqMoment: '', horsBareme: [], piocheN: 0 };
    if (kind === 'automated' && alea() < 0.75) { const r = tire(RES, [18, 5, 5, 22, 14, 8]); c.f.production = true; c.prodRes = [r]; c.prodNet[r] = alea() < 0.4 ? 2 : 1; }
    if (kind !== 'active' && alea() < 0.4) { const p = tire(['temperature', 'oxygene', 'ocean'], [4, 3, 3]); c.params[p] = 1; c.f.parametres = true; }
    if (kind === 'event' && alea() < 0.3) { c.retire = ['plants']; c.retireQ = { plants: 3 }; }
    if (kind === 'active') { c.action = alea() < 0.6; if (c.action && alea() < 0.05) { c.piocheAction = c.pioche = true; } }
    if (alea() < 0.41) { c.req = 'parametre'; c.reqPar = tire(['temperature', 'oxygene', 'ocean'], [4, 4, 2]); c.reqMoment = tire(['debut', 'milieu', 'fin'], [2, 5, 3]); }
    if (kind !== 'event' && alea() < 0.35) { c.pvFixe = 1; c.pvK = '1'; c.f.pv = true; }
    c.prix = c.cout + 3; c.valeur = c.prix + 0.8; c.ecart = 0.8; L.push(c);
  }
  const s = TMSerie.etat(); s.cartes = L; s.filtres = []; s.coches = {}; TMSerie.choisirReference('bp');
};
const grande = async page => { await page.setViewportSize({ width: 1920, height: 1080 }); await page.evaluate(() => TMSerie.ouvrir()); await page.evaluate(GRANDE, 168); await page.waitForTimeout(200); };

module.exports = [
  // 405 à 407 et 411, 412 : une seule règle, minimum une carte et demie ; la moyenne du coût suit le curseur.
  { nom: 'tolerance-regle-unique', noeud: async page => {
    const out = {}; await grande(page);
    out.regle = await page.evaluate(() => [[54.4, 10], [54.4, 20], [4.7, 20], [4.7, 1], [11.9, 1]].map(([r, v]) => [r, v, TMSerieConseils.tolerance(r, v, 168).vert, TMSerieConseils.tolerance(r, v, 168).orange].map(x => Math.round(x * 100) / 100)));
    out.dOffice = await page.evaluate(() => [TMSerieConseils.TOL, document.getElementById('sr-tol-v').textContent]);
    const moyenne = () => page.evaluate(() => { const m = TMSerie.etat().M.find(x => x.id === 'a:moy'); return [Math.round(m.serie * 10) / 10, m.ref, m.verdict, document.querySelector('.sr-j-b[data-sr-f="a:moy"]').parentNode.innerText.replace(/\s*\n\s*/g, ' | ')]; });
    await page.evaluate(() => TMSerie.setExpert(true)); out.moyenne = {}; for (const v of [20, 6, 3, 1]) { await curseur(page, v); out.moyenne[v] = await moyenne(); }
    out.notes = {}; for (const v of [20, 10, 5, 1]) { await curseur(page, v); out.notes[v] = await page.evaluate(() => document.querySelector('.sr-note-n').innerText); }
    // Réglage tenu même si le navigateur refuse d'enregistrer.
    out.stockagePlein = await page.evaluate(async () => { const f = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('plein'); }; const r = document.getElementById('sr-tol'); r.value = 17; r.oninput(); await new Promise(ok => setTimeout(ok, 300)); Storage.prototype.setItem = f; return document.querySelector('.sr-note .sr-muted').innerText.slice(0, 22); });
    return out;
  } },
  // 408 et 409 : quatre vraies statistiques, zone verte qui bouge avant même le recalcul.
  { nom: 'tolerance-aide-en-direct', noeud: async page => {
    const out = {}; await grande(page); await page.click('#sr-aide-b'); out.exemples = await texte(page, '.sr-aide-l');
    const zones = () => page.evaluate(() => [...document.querySelectorAll('.sr-aide-b .ve')].map(e => Math.round(parseFloat(e.style.width)))); out.zones10 = await zones();
    out.immediat = await page.evaluate(() => { const r = document.getElementById('sr-tol'), e = document.querySelector('.sr-aide-l'); r.value = 20; r.oninput(); return [document.querySelector('.sr-aide-t').textContent, e === document.querySelector('.sr-aide-l')]; }); out.zones20 = await zones(); await page.waitForTimeout(400); await photo(page, 'aide');
    await page.click('#sr-aide-b'); out.referme = await page.evaluate(() => document.getElementById('sr-aide').innerHTML); return out;
  } },
  // 386, 387, 395, 410 : colonnes, vue simplifiée gardée après F5, icônes, plus de tableaux.
  { nom: 'statistiques-colonnes-et-vue-simplifiee', noeud: async page => {
    const out = {}; await grande(page); await page.evaluate(() => { TMSerie.setExpert(true); TMSerie.choisirReference('bp'); });
    const vue = () => page.evaluate(() => { const g = document.querySelector('.sr-grille'), x = new Set([...g.querySelectorAll('.sr-bloc')].map(b => Math.round(b.getBoundingClientRect().left))), b = document.getElementById('sr-body'); return { colonnes: x.size, blocs: [...g.querySelectorAll('.sr-h')].map(e => e.innerText + ' : ' + e.querySelectorAll('img').length), lignes: g.querySelectorAll('.sr-j').length, ok: g.querySelectorAll('.sr-j-txt.ok').length, deborde: b.scrollWidth > b.clientWidth + 1 }; });
    out.toutes = await vue(); await photo(page, 'x1'); await voir(page, '.sr-grille'); await photo(page, 'x2'); await haut(page, 1500); await photo(page, 'x3'); await page.click('#sr-simple'); out.simplifiee = await vue(); await voir(page, '.sr-grille'); await photo(page, 'x4');
    out.dontSansMere = await page.evaluate(() => { const M = TMSerieConseils.parId(TMSerie.etat().M); return [...document.querySelectorAll('.sr-grille [data-sr-ign]')].map(e => M[e.getAttribute('data-sr-ign')]).filter(m => m.mere && M[m.mere].verdict === 'ok').every(m => m.verdict !== 'ok' && [...document.querySelectorAll('.sr-j-gris [data-sr-ign]')].some(e => e.getAttribute('data-sr-ign') === m.mere)); });   // 459 : la mère reste, grisée
    out.imagesCassees = await page.evaluate(() => [...document.querySelectorAll('#sr-body img')].filter(i => i.complete && !i.naturalWidth).map(i => i.getAttribute('src')));
    out.titres = await page.evaluate(() => [...document.querySelectorAll('#sr-body .sr-titre')].map(x => x.innerText.split('\n')[0])); out.pistes = await page.evaluate(() => /Proposer des pistes|Tableaux détaillés/.test(document.getElementById('sr-body').innerText));
    await page.reload(); await page.waitForFunction(() => window.TMSerie && window.TMErgo); await page.waitForTimeout(500); await grande(page); out.apresF5 = await page.evaluate(() => document.getElementById('sr-simple').innerText); return out;
  } },
  // 388 à 397, 424 à 426 : nouvelles statistiques, note, problèmes, risques, gains ignorés d'office, moments en Mode normal.
  { nom: 'note-risques-et-nouvelles-statistiques', noeud: async page => {
    const out = {}; await grande(page); await photo(page, 'n1'); out.tete = await texte(page, '.sr-tete4 > .sr-bloc');
    out.normal = await page.evaluate(() => [...document.querySelectorAll('.sr-grille .sr-j')].filter(e => /^(y|h|hb|i|m|a|cb):/.test(e.querySelector('[data-sr-f]').getAttribute('data-sr-f'))).map(e => e.innerText.replace(/\s*\n\s*/g, ' | ')));
    await page.evaluate(() => { TMSerie.setExpert(true); TMSerie.choisirReference('bp'); }); out.memeNoteEnExpert = (await texte(page, '.sr-tete4 > .sr-note'))[0] === out.tete[0];
    out.expert = await page.evaluate(() => [...document.querySelectorAll('.sr-grille .sr-j')].filter(e => /^(y|h|hb|i|a|cb):/.test(e.querySelector('[data-sr-f]').getAttribute('data-sr-f'))).map(e => e.innerText.replace(/\s*\n\s*/g, ' | ')));
    out.gains = await page.evaluate(() => TMSerie.etat().M.filter(m => m.bloc === 'gain').every(m => m.ignoree));
    // 455 : à écart égal, trop de crans coûte autant que pas assez (plus de poids double).
    out.asymetrie = await page.evaluate(() => { const K = TMSerieConseils, f = e => ({ id: 'g:ocean', bloc: 'param', unite: 'cran', serie: 12 + e, ref: 12, N: 400, cnt: 48, ecart: e, verdict: 'warn', tol: { vert: 1, orange: 2.5 } }), v = { id: 'k:vert', bloc: 'couleur', unite: '%', serie: 50, ref: 50, N: 400, cnt: 200, ecart: 0, verdict: 'ok', tol: { vert: 1, orange: 2.5 } }; return [K.note([f(8), v]).note, K.note([f(-8), v]).note]; });
    return out;
  } },
  // 398 à 404, 422 et 423 : deux listes, détail au survol, tout cocher, toutes les cartes concernées puis les conseillées.
  { nom: 'solutions-retirer-creer-conseillees', noeud: async page => {
    const out = {}; await preparerSerie(page); await analyser(page); await voir(page, '.sr-solus'); await photo(page, 's1');
    out.colonnes = await page.evaluate(() => [...document.querySelectorAll('.sr-col')].map(c => [c.querySelector('.sr-h').innerText.replace(/\s*\n\s*/g, ' | '), [...c.querySelectorAll('.sr-solu')].map(s => s.innerText.replace(/\s*\n\s*/g, ' | ') + ' [survol : ' + s.title + ']')]));
    await page.click('.sr-solu button[data-sr-f^="s:sans:plant"]'); await page.waitForTimeout(250); out.toutes = await bande(page);
    await page.click('.sr-solu button[data-sr-f^="sc:sans:plant"]'); await page.waitForTimeout(250); out.conseillees = await bande(page);
    await page.click('.sr-solu button[data-sr-f^="sc:sans:plant"]'); await page.waitForTimeout(250); out.retire = await bande(page);
    await page.click('#sr-cocher'); await page.waitForTimeout(300); const coches = () => page.evaluate(() => { const s = TMSerie.etat(); return [s.solus.filter(x => x.type === 'creer' && s.coches[x.id]).length, s.solus.filter(x => x.type === 'creer').length, s.solus.filter(x => x.type !== 'creer' && s.coches[x.id]).length, document.getElementById('sr-cocher').innerText]; });
    out.toutCoche = await coches(); await page.click('#sr-cocher'); await page.waitForTimeout(300); out.toutDecoche = await coches(); return out;
  } },
  // 415 à 421 : n'aggrave rien, corrige quelque chose, « Autre idée » vraiment différente, carte préparée dans la série.
  { nom: 'carte-qui-ameliore-la-serie', noeud: async page => {
    const out = {}; await grande(page);
    const etudier = () => page.evaluate(() => {
      const o = TMSerie.stats(), K = TMSerieConseils, rg = { tol: Number(document.getElementById('sr-tol').value), ignores: {}, simple: true }, t0 = performance.now(), x = K.idees(o.P, o.R, rg), rapide = performance.now() - t0 < 6000;
      const M = K.mesures(o.P, o.R, { tol: rg.tol, ignores: {} }), faux = [];
      const idees = x.liste.map((d, i) => {
        const A = K.parId(K.mesures(o.P.concat([d.type]), o.R, { tol: rg.tol, ignores: {} })), abime = d.abime.map(m => m.id);
        // Contrôle indépendant : aucune verte ne change de couleur, sauf celles annoncées (à l'orange au plus) ; une ligne hors du vert ne passe pas de l'orange au rouge ; ce qui est annoncé corrigé se rapproche.
        M.filter(m => !m.ignoree && A[m.id]).forEach(m => { const a = A[m.id]; if ((m.verdict === 'ok' && a.verdict !== 'ok' && !(abime.includes(m.id) && a.verdict === 'warn')) || (m.verdict === 'warn' && a.verdict === 'bad')) faux.push(i + ' ' + m.id); });
        d.corrige.forEach(m => { if (m.verdict === 'ok' || Math.abs(A[m.id].ecart) >= Math.abs(m.ecart)) faux.push(i + ' ne corrige pas ' + m.id); });
        x.liste.slice(0, i).forEach((y, j) => { if (!K.differente(d.s, y.s, 3)) faux.push(i + ' trop proche de ' + j); });
        return 'rang ' + d.rang + ' : ' + d.spec.effet + ', ' + d.s.badges.join(' ') + ', ' + (d.s.req || 'sans prérequis') + ' => ' + d.corrige.map(m => m.id).join(' ') + (abime.length ? ' ; abîme ' + abime.join(' ') : '');
      });
      return { idees, bloque: x.bloque.map(m => m.id), faux, rapide };
    });
    out.dix = await etudier(); await curseur(page, 3); out.trois = await etudier(); await curseur(page, 10);
    await page.click('#sr-idee'); out.affichee = await texte(page, '.sr-idee-c'); await voir(page, '.sr-idee'); await photo(page, 'i1'); await page.click('#sr-autre'); out.autre = await texte(page, '.sr-idee-c');
    await page.setViewportSize({ width: 1600, height: 1000 }); await preparerSerie(page); await analyser(page); await page.click('#sr-idee'); out.petite = await texte(page, '.sr-idee'); out.bouton = await page.evaluate(() => !!document.querySelector('[data-sr-prep="idee"]'));
    if (out.bouton) { const cible = await page.evaluate(() => TMSerie.etat().idee.liste[0].spec.cout); await page.click('[data-sr-prep="idee"]'); await page.waitForFunction(() => TMSerie.etat().cartes.length === 27, null, { timeout: 60000 }); await page.waitForTimeout(600); out.preparee = await page.evaluate(async c => { const l = await TMSeries.cartesDeLaSerie('B'), b = JSON.parse(l[l.length - 1].json).find(x => x.type === 'base'); return [b._prixCible === c, b._consigne]; }, cible); }
    return out;
  } },
  // 388, 396 : production nette et pioche lues sur de vraies cartes de l'éditeur.
  { nom: 'lecture-production-nette-et-pioche', noeud: async page => page.evaluate(async () => {
    const out = {}, lire = async (nom, tpl, fn) => { await T.demarrer(tpl); await fn(); T.deselectionner(); await T.pause(30); await TMCartes.enregistrer(true); const c = TMSerie.evaluerCarte(await TMCartes.lire(TMCartes.courante())); out[nom] = { net: c.prodNet, pioche: [!!c.pioche, !!c.piocheAction, c.piocheN], action: !!c.action }; };
    const dernier = s => Object.values(aLayers).filter(x => x.type === 'block' && blockList[x.iNum].src === s).pop();
    await lire('production de 3 M€', 'green_normal', () => { T.deposerBoite('production', 300, 760); T.deposer('misc/megacredit', 300, 760); const l = dernier('megacredit'); l._sm = Object.assign(l._sm || {}, { n: 3 }); });
    await lire('pioche 2 cartes', 'green_normal', () => { T.clic('resources/card'); const l = dernier('card'); l._sm = Object.assign(l._sm || {}, { n: 2 }); });
    await lire('rien', 'green_normal', () => {}); return out;
  }) }
];
module.exports.outils = { grande };
