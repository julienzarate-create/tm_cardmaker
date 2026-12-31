// Point 708 (30 décembre 2026) : la note de série refaite de zéro : bandeau fixe, retraits cumulés, extensions jouées, cartes mortes et bizarres, paquet
// conseillé. Les essais se font sur les cartes officielles, lues comme l'analyse lit une carte du site (LUES=… tests/outils/reference-serie.js).
'use strict';
const path = require('path'), fs = require('fs');
const { photo } = require('./96-retours-340.js').outils;
const LUES = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fichiers', 'cartes-officielles-lues.json'), 'utf8'));

// Dans la page : les outils des essais. de(lettres) = cartes des boîtes ; tirer(cartes, n, graine) ; noter(cartes, lettres).
const OUTILS = L => {
  const K = TMSerieConseils, EXT = { 'Vénus': 'V', Colonies: 'C', Turmoil: 'T', 'Prélude 2': 'D', Promo: 'P' };
  L.forEach((c, i) => { K.lireTextes(c, { effets: c.textes.effet.split(' | ') }); if (/coloni/.test(c.textes.req) && !c.depReq.some(d => d.x === 'C')) c.depReq.push({ x: 'C', max: /≤/.test(c.textes.req) }); c.fichier = c.titre; c.cle = 'o' + i; });
  const O = window.O = { L, K, reglages: l => ({ tol: 10, venus: /V/.test(l), colonies: /C/.test(l), turmoil: /T/.test(l), jouees: l.replace(/[^VCT]/g, ''), simple: false, ignores: {} }) };
  O.de = l => L.filter(c => !EXT[c.boite] || c.origine || l.includes(EXT[c.boite]));
  O.tirer = (l, n, g) => { l = l.slice(); let s = g; for (let i = l.length - 1; i > 0; i--) { s = s * 16807 % 2147483647; const j = s % (i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l.slice(0, n); };
  O.classer = (P, l) => K.classer(P, l.replace(/[^VCT]/g, ''));
  O.mesurer = (P, l) => K.mesures(P, K.fourchette(l), O.reglages(l));
  O.noter = (P, l) => K.note(O.mesurer(P, l), O.classer(P, l));
  O.dire = n => [n.note, { ok: 'jouable', warn: 'réserves', bad: 'pas jouable' }[n.verdict], n.raison];
};
const preparer = page => page.evaluate('(' + OUTILS + ')(' + JSON.stringify(LUES) + ')');
// Pose des cartes officielles dans la fenêtre, comme deux séries : A (sans Vénus) et V (les cartes à badge Vénus).
const poser = (page, lettres, choix) => page.evaluate(([l, f]) => {
  const s = TMSerie.etat(); s.cartes = O.de('VCT').filter(eval(f)).map((c, i) => Object.assign({}, c, { serie: c.tags.includes('venus') ? 'V' : 'A', num: i + 1, idCarte: 'id' + i })); s.filtres = []; s.coches = {}; TMSerie.choisirFourchette(l);
}, [lettres, String(choix)]);
const bandeau = page => page.evaluate(() => document.getElementById('sr-note').innerText.replace(/\s*\n\s*/g, ' | '));

module.exports = [
  // Les boîtes officielles seules font 10 ; un tirage au hasard reste bien noté ; un paquet déséquilibré exprès passe sous 5.
  { nom: 'note-calibrage', noeud: async page => {
    await preparer(page); return page.evaluate(() => {
      const out = { boites: {}, tirages: {}, desequilibres: {} }, U = O.de('');
      ['', 'V', 'C', 'T', 'VC', 'VCT', 'VCTDP'].forEach(l => { out.boites[l || 'base'] = O.noter(O.de(l), l).note; });
      ['', 'V', 'VCT'].forEach(l => [72, 120, 200].forEach(n => { const N = []; for (let g = 1; g <= 40; g++) N.push(O.noter(O.tirer(O.de(l), n, g * 7919), l).note); N.sort((a, b) => a - b); out.tirages[(l || 'base') + ' ' + n] = { mediane: N[20], sousSept: N.filter(x => x < 7).length + ' sur 40' }; }));
      const D = { 'sans cartes rouges': U.filter(c => c.kind !== 'event'), 'que des cartes chères': U.filter(c => c.cout >= 12), 'sans température': U.filter(c => !c.params.temperature), 'trop de Science': U.filter(c => c.tags.includes('science') || c.cout % 3 === 0), 'sans badge Espace': U.filter(c => !c.tags.includes('space')) };
      Object.keys(D).forEach(k => { out.desequilibres[k] = O.dire(O.noter(D[k], '')); });
      return out;
    });
  } },
  // Extension jouée = attendue, même avec d'autres boîtes ; pas jouée = aucun retrait pour ses cartes ; un ratio ignoré rend ses points.
  { nom: 'note-extensions', noeud: async page => {
    await preparer(page); return page.evaluate(() => {
      const K = O.K, out = {}, sansV = O.de('CTDP').filter(c => !c.tags.includes('venus')), peu = sansV.concat(O.de('V').filter(c => c.tags.includes('venus')).slice(0, 5));
      out.presqueSansVenus = ['V', 'VC', 'VCTDP'].map(l => [l].concat(O.dire(O.noter(l.includes('T') ? peu : peu.filter(c => !c.depReq.length && !c.politique && (l.includes('C') || !c.effetsDe.join('').includes('C'))), l))));
      out.sansColonies = O.dire(O.noter(O.de(''), 'C')); out.sansTurmoil = O.dire(O.noter(O.de(''), 'T'));
      const normales = O.de('V').filter(c => { const x = O.classer([c], ''); return !x.mortes.length && !x.bizarres.length; }), n = O.noter(normales, ''); out.venusPasJouee = { badges: normales.filter(c => c.tags.includes('venus')).length, note: n.note, retraitVenus: n.familles.some(f => f.id === 'V') };
      const R = K.fourchette('V'), o = O.reglages('V'), avec = i => K.note(K.mesures(peu, R, Object.assign({}, o, { ignores: i }))); const a = avec({}), b = avec({ 'b:venus': true, 'g:venus': true });
      out.ignorer = { avant: a.note, apres: b.note > a.note, comptees: [a.ignorees, b.ignorees], blocage: [a.blocages.some(x => x.famille === 'V'), b.blocages.some(x => x.famille === 'V')] };
      return out;
    });
  } },
  // Mortes : prérequis impossible, ou seul effet perdu sans badge utile ni PV. Bizarres : une partie perdue. Badges Vénus et flotteurs : normales.
  { nom: 'note-mortes-et-bizarres', noeud: async page => {
    await preparer(page); return page.evaluate(() => {
      const K = O.K, out = {}, c = (titre, effets, plus, prerequis) => K.lireTextes(Object.assign({ titre, kind: 'event', tags: ['event'], params: {}, pvFixe: 0, req: '', reqPar: '' }, plus), { effets: [].concat(effets), prerequis }), dit = (P, l) => { const x = O.classer(P, l), f = y => y.map(z => z.c.titre + ' : ' + z.raison); return { mortes: f(x.mortes), bizarres: f(x.bizarres) }; };
      const P = [c('Commerce', 'Commercez gratuitement.'), c('Commerce et titane', 'Commercez gratuitement et gagnez 2 titanes.'), c('Flotte bleue', '(Action : Dépensez 1 flotteur ici pour commercer gratuitement.)', { kind: 'active', tags: ['space'] }), c('Colonie avec PV', 'Placez une colonie.', { pvFixe: 1 }),
        c('Vénus min', 'Gagnez 3 M€.', { reqPar: 'venus', req: 'parametre' }, 'Nécessite que Vénus ait atteint 6%'), c('Vénus max', 'Gagnez 3 M€.', { reqPar: 'venus', req: 'maximum' }, 'Vénus doit être à 6% ou moins'), c('Badges Vénus', 'Gagnez 1 M€ pour chaque badge Vénus en jeu.', { kind: 'automated', tags: ['venus'] }), c('Flotteurs', 'Ajoutez 2 flotteurs sur une carte Vénus.'),
        c('Colonies en jeu', 'Gagnez 3 M€.', {}, 'Nécessite 1 colonie'), c('Une colonie au plus', 'Gagnez 3 M€.', {}, 'Nécessite que vous n’ayez pas plus de 1 colonie'), c('Parti', 'Gagnez 3 M€.', { req: 'turmoil' }, 'Nécessite que les Verts gouvernent ou que vous ayez 2 délégués dans ce parti'), c('Délégué', 'Placez 2 délégués dans un parti.'), c('Influence', 'Gagnez 1 M€ par influence. Piochez 1 carte.'),
        c('Lorsque', '(Effet : Lorsque vous placez une colonie, gagnez 2 M€.)', { kind: 'active', tags: [] }), c('Payer', 'Dépensez 3 M€ pour placer une colonie.'), c('Colonisateurs', 'Gagnez 2 plantes.')];
      out.rienDeJoue = dit(P, ''); out.toutJoue = dit(P, 'VCT'); out.avecColonies = dit(P, 'C').mortes.length;
      const U = O.de(''), avec = U.concat([P[0]]); out.uneMorte = O.dire(O.noter(avec, '')); const n = O.noter(avec, ''); out.sansElle = n.sansMortes; out.bizarres = [1, 5, 20, 40].map(k => { const l = U.slice(); for (let i = 0; i < k; i++) l.push(P[5]); return O.K.note(O.mesurer(U, ''), O.classer(l, '')).moinsBizarres.toFixed(2); });
      const of = O.classer(O.de('VCTDP'), ''); out.officielles = { mortes: of.mortes.length, bizarres: of.bizarres.length, exemples: of.mortes.slice(0, 6).map(x => x.c.titre + ' : ' + x.raison) }; return out;
    });
  } },
  // L'exemple validé : 30 cartes dont 20 badges Vénus, aucun ailleurs : 137 cartes à ajouter, 12 % de badges.
  { nom: 'note-paquet-conseille', noeud: async page => {
    await preparer(page); return page.evaluate(() => {
      const K = O.K, V = O.de('').slice(0, 30).map((c, i) => Object.assign({}, c, { serie: 'V', tags: i < 20 ? ['venus'] : ['building'] })), A = O.de('CTDP').filter(c => !c.tags.includes('venus') && !c.depReq.length).map(c => Object.assign({}, c, { serie: 'A' }));
      const f = (P, l, x) => { const r = K.paquet(P, K.fourchette(l), O.reglages(l), l, x, c => c.serie); if (r) r.part = +(r.part * 100).toFixed(1); return r; };
      return { exemple: f(V.concat(A), 'V', 'V'), pasAssez: f(V.concat(A.slice(0, 50)), 'V', 'V'), sansSerieVenus: f(A, 'V', 'V'), stable: JSON.stringify(f(V.concat(A), 'V', 'V')) === JSON.stringify(f(V.concat(A), 'V', 'V')) };
    });
  } },
  // Le bandeau : visible en haut au défilement, suit « ignorer », listes repliées puis dépliées, un clic ouvre la carte.
  { nom: 'note-bandeau', noeud: async page => {
    const out = {}; await page.setViewportSize({ width: 1920, height: 1080 }); await preparer(page); await page.evaluate(() => TMSerie.ouvrir());
    await poser(page, 'V', c => c.boite !== 'Vénus' || c.cout % 3 === 0); await page.waitForTimeout(300); out.depart = await bandeau(page); await photo(page, 'b1');
    out.listes = await page.evaluate(() => document.querySelectorAll('.sr-n-liste').length); await page.click('[data-sr-liste="mortes"]'); await page.waitForTimeout(150); await photo(page, 'b2');
    out.mortes = await page.evaluate(() => { const l = document.querySelectorAll('.sr-n-liste .sr-cl'); return [l.length, l[0].innerText.replace(/\s*\n\s*/g, ' | '), !!l[0].querySelector('a[data-sr-ouvrir]')]; });
    await page.click('[data-sr-liste="bizarres"]'); await page.waitForTimeout(100); out.bizarres = await page.evaluate(() => [document.querySelectorAll('.sr-n-liste').length, document.querySelector('.sr-n-liste').getAttribute('data-sr-l')]); await page.click('[data-sr-liste="bizarres"]');
    await page.evaluate(() => { document.querySelector('#serie-overlay .modal').scrollTop = 1500; }); await page.waitForTimeout(200);
    out.enHaut = await page.evaluate(() => { const r = document.getElementById('sr-note').getBoundingClientRect(), m = document.querySelector('#serie-overlay .modal').getBoundingClientRect(); return r.top - m.top < 40 && r.height > 20 && !!document.elementFromPoint(r.left + 60, r.top + r.height / 2).closest('#sr-note'); });
    const lignes = await page.evaluate(() => { TMSerie.setExpert(true); return 1; }); await poser(page, 'V', c => c.boite === 'Jeu de base' || c.boite === 'Ère des corporations'); await page.waitForTimeout(300); out.sansVenus = lignes && await bandeau(page);
    for (const id of ['b:venus', 'g:venus']) { await page.evaluate(i => { const e = document.querySelector('[data-sr-ign="' + i + '"]'); e.checked = true; e.dispatchEvent(new Event('change')); }, id); await page.waitForTimeout(150); }
    out.ignorees = await bandeau(page); await page.evaluate(() => { const e = document.querySelector('[data-sr-ign="b:venus"]'); e.checked = false; e.dispatchEvent(new Event('change')); }); await page.waitForTimeout(150); out.recomptee = (await bandeau(page)).slice(0, 60);
    out.detail = await page.evaluate(() => document.querySelector('.sr-tete4 > .sr-note').innerText.replace(/\s*\n\s*/g, ' | ')); out.casse = await page.evaluate(() => /NaN|undefined|Infinity/.test(document.getElementById('sr-body').innerText)); return out;
  } }
];
module.exports.outils = { preparer, poser, bandeau, LUES };
