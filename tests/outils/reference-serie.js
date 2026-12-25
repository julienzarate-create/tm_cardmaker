// Points 169 à 177 (15 décembre) : fabrique equilibrage/reference-serie.js, la référence officielle du module
// « Analyse de série », à partir de la base des cartes officielles du projet (cartes-officielles.csv, hors dépôt) et de
// equilibrage/cartes_officielles.js (éléments repérés et texte français de chaque carte).
//   node tests/outils/reference-serie.js chemin/vers/cartes-officielles.csv
// Les pourcentages de BADGES ne viennent pas d'ici : ce sont ceux du tableau de Julien (colonnes Base+Prélude, Base+Vénus,
// Base+Colonies, Tous ensemble), écrits à la main dans le fichier produit.
'use strict';
const fs = require('fs'), path = require('path');
const csvPath = process.argv[2];
if (!csvPath) { console.error('Usage : node tests/outils/reference-serie.js cartes-officielles.csv'); process.exit(1); }
global.window = {};
require(path.join(__dirname, '../../equilibrage/cartes_officielles.js'));
const OFF = {};
function cle(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, ''); }
window.TM_OFFICIAL_CARDS.forEach((c) => { OFF[cle(c.n)] = c; });

function lireCsv(t) {
  t = t.replace(/^﻿/, '');
  const lignes = t.split(/\r?\n/).filter(Boolean), tete = lignes.shift().split(';');
  return lignes.map((l) => { const v = l.split(';'), o = {}; tete.forEach((k, i) => { o[k] = v[i] || ''; }); return o; });
}
const rows = lireCsv(fs.readFileSync(csvPath, 'utf8')).filter((r) => /^(vert|bleu|rouge)$/.test(r.type));
const BASE = ['Jeu de base', 'Ère des corporations', 'Prélude'];
const REFS = { bp: BASE, bv: BASE.concat(['Vénus']), bc: BASE.concat(['Colonies']), tous: BASE.concat(['Vénus', 'Colonies']) };
const TAG_EN = { BUILDING: 'building', SPACE: 'space', SCIENCE: 'science', POWER: 'power', EARTH: 'earth', JOVIAN: 'jovian', VENUS: 'venus',
  PLANT: 'plant', MICROBE: 'microbe', ANIMAL: 'animal', CITY: 'city', EVENT: 'event', WILD: 'wild' };

function med(a) { a = a.slice().sort((x, y) => x - y); const n = a.length; return n ? (n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2) : 0; }
function r1(v) { return Math.round(v * 10) / 10; }
function pc(n, t) { return t ? r1(n * 100 / t) : 0; }
// Points 344, 352 et 355 (24 décembre) : ce que la carte fait QUAND ON LA JOUE, lu dans son texte anglais (français s'il manque) :
// crans par paramètre, tuiles, gains, ressources retirées aux autres joueurs. Les actions (« Action: », « Spend… to… ») sont écartées.
const NB = { a: 1, an: 1, une: 1, un: 1 };
function nb(t) { return t === undefined ? 1 : NB[String(t).toLowerCase()] || Number(t) || 1; }
function auJeu(r, c) {
  const en = String(r['effet EN'] || '').split(' | ').filter((s) => !/^\(?\s*(action:|effect:|spend |pay |when )/i.test(s.trim())).join(' . ').replace(/\([^)]*VP[^)]*\)/g, '');
  const fr = String((c && c.d) || r['effet FR'] || '').split(/(?:Action|Effet)\s*:/)[0], vide = !String(r['effet EN'] || '').trim();
  const o = { temperature: 0, oxygene: 0, ocean: 0, venus: 0, foret: 0, ville: 0, speciale: 0, retire: {}, gains: {} };
  let m;
  const RES = { plant: 'plants', steel: 'steel', titanium: 'titanium', 'm€': 'megacredits', energy: 'energy', heat: 'heat', animal: 'animal', microbe: 'microbe', plante: 'plants', acier: 'steel', titane: 'titanium', énergie: 'energy', chaleur: 'heat' };
  if (vide) {
    if ((m = /température\s+de\s+(\d+)/i.exec(fr))) o.temperature = +m[1];
    if (/tuile Capitale/i.test(fr)) o.ville = 1;
  } else {
    // Prérequis (« Requires… », « … must be… ») écartés : seules les phrases d'effet restent.
    en.split(/\.\s+|\.$/).filter((s) => !/^\(?\s*requires|must be/i.test(s.trim())).forEach((s) => {
      s = s.replace(/^[^,]*either /i, '');
      if ((m = /(?:raise|increase|and)\s+(?:the )?temperature (?:level )?(\d+) steps?/i.exec(s))) o.temperature += +m[1];
      if ((m = /(?:raise|increase|and)\s+oxygen (?:level )?(\d+) steps?/i.exec(s))) o.oxygene += +m[1];
      if ((m = /(?:raise|increase)\s+(?:the )?venus (?:track )?(\d+) steps?/i.exec(s))) o.venus += +m[1];
      if ((m = /place (?:1 colony and )?(an?|\d+) (?:extra )?ocean tiles?|and place (an?|\d+) ocean|\b(\d+) ocean tiles?$/i.exec(s))) o.ocean += nb(m[1] || m[2] || m[3]);
      if (/place an? greenery tile/i.test(s)) o.foret += 1;
      if (/place an? city tile/i.test(s)) o.ville += 1;
      // Ressources retirées ou volées aux autres joueurs (« from any player », « from the owner of… »).
      if (/\b(remove|steal)\b/i.test(s) && /any player|from the owner/i.test(s)) {
        const re = /(\d+)\s*(plants?|steel|titanium|M€|energy|heat|animals?|microbes?)/gi;
        while ((m = re.exec(s))) { const k = RES[m[2].toLowerCase().replace(/s$/, '')]; o.retire[k] = (o.retire[k] || 0) + +m[1]; }   // quantité (384) ; « ou » : chaque choix compte en entier
      } else if (/\bgain\b/i.test(s)) {
        const re = /(\d+)\s*(plants?|steel|titanium|M€|energy|heat)\b|(\d+)\s*(M€)/gi, g = s.slice(s.search(/\bgain\b/i));
        while ((m = re.exec(g))) o.gains[RES[(m[2] || m[4]).toLowerCase().replace(/s$/, '')]] = 1;
      }
    });
  }
  return o;
}
// Points 388, 396, 424 et 425 (25 décembre) : production NETTE de la carte quand on la joue (données moins consommées), lue dans le texte anglais.
// Écartés, comme dans l'analyse d'une série : les actions, les effets, la production « par badge / par tuile », celle d'un adversaire. « Ou » : le
// premier choix compte. PROD_MAIN : cartes sans texte anglais ou à la phrase inhabituelle.
const PROD_NOM = { 'm€': 'megacredits', steel: 'steel', titanium: 'titanium', plant: 'plants', energy: 'energy', heat: 'heat' };
const PROD_MAIN = { 'Capital': { energy: -2, megacredits: 5 }, 'Mohole Area': { heat: 4 }, 'Natural Preserve': { megacredits: 1 }, 'Freyja Biodomes': { energy: -1, megacredits: 2 }, 'Fuel Factory': { energy: -1, titanium: 1, megacredits: 1 } };
function prodNette(r) {
  if (PROD_MAIN[r['nom EN']]) return PROD_MAIN[r['nom EN']];
  const o = {};
  String(r['effet EN'] || '').split(' | ').forEach((p) => {
    p = p.trim().replace(/^\(|\)$/g, ''); if (/^(action|effect|spend|when|after|pay)\b/i.test(p)) return;
    p.split(/\.\s+|\.$/).forEach((s) => {
      s = s.trim(); if (/^requires|must be|any number|for each|for every|\bper\b|that production|production box/i.test(s) || /production( \d)? steps? to /i.test(s)) return;
      s = s.replace(/,? or .*$/i, '');
      let signe = 0, attente = [], der = null, m;
      const re = /\b(increase|decrease|reduce)\b|\b(any )?(M€|steel|titanium|plant|energy|heat) production|\b(your own)\b|(\d+|one) steps?/gi;
      while ((m = re.exec(s))) {
        if (m[1]) signe = /^inc/i.test(m[1]) ? 1 : -1;
        else if (m[3]) attente.push(der = { k: PROD_NOM[m[3].toLowerCase()], autre: !!m[2], signe });
        else if (m[4]) attente.push({ k: der && der.k, autre: false, signe });
        else { const n = /one/i.test(m[5]) ? 1 : +m[5]; attente.forEach((w) => { if (!w.autre && w.k) o[w.k] = (o[w.k] || 0) + w.signe * n; }); attente = []; }
      }
    });
  });
  return o;
}
// Points 388, 389 et 392 : cartes qui font piocher, classées à la main : cartes prises en main en jouant la carte (nombre), par une action, par un effet.
const PIOCHE = {};
[['jeu', { 'Large Convoy': 2, 'Convoy From Europa': 1, 'Research': 2, 'Business Contacts': 2, 'Invention Contest': 1, 'Lagrange Observatory': 1, 'Technology Demonstration': 2, 'Martian Survey': 2, 'SF Memorial': 1,
  'Atalanta Planitia Lab': 2, 'Io Sulphur Research': 1, 'Solarnet': 2, 'Sponsored Academies': 2, 'Red Spot Observatory': 2, 'Research Colony': 2, 'Solar Probe': 1 }],
['action', { "Inventors' Guild": 1, 'Development Center': 1, 'Restricted Area': 1, 'AI Central': 1, 'Business Network': 1, 'Aerial Mappers': 1, 'Red Spot Observatory': 1 }],
['effet', { 'Mars University': 1, 'Olympus Conference': 1 }]].forEach(([t, l]) => { Object.keys(l).forEach((n) => { (PIOCHE[cle(n)] = PIOCHE[cle(n)] || {})[t] = l[n]; }); });
function features(r) {
  const c = OFF[cle(r['nom EN'])] || null, x = (c && c.x) || [], j = auJeu(r, c);
  const tags = r['badges EN'].split(',').map((s) => TAG_EN[s.trim()]).filter(Boolean);
  if (r.type === 'rouge' && tags.indexOf('event') < 0) tags.push('event');
  // Carte absente de cartes_officielles.js (17 cartes de base) : éléments lus dans le texte français de la base CSV.
  const fr = String(r['effet FR'] || '') + ' ' + String(r['effet EN'] || '');
  const DEV = [[/^prod_(?!.*_neg$)/, /(augmentez|increase) (votre|your) production|production .* de \d/i], [/^(tr|temperature|oxygen|venus|ocean|greenery)$/, /température|oxygène|Vénus|\bNT\b|tuiles? Océan|tuiles? Forêt|temperature|oxygen|ocean tile|greenery/i],
    [/^(megacredits|steel|titanium|plants|energy|heat|card|res_)/, /gagnez|piochez|ajoutez|gain|draw|add \d/i], [/^(city|special_tile|colony)$/, /tuile Cité|tuile spéciale|colonie|city tile|special tile/i], [/^eng_/, /action\s*:|effet\s*:|action:|effect:/i]];
  const has = (re) => (c ? x.some((f) => re.test(f)) : DEV.some((d) => String(d[0]) === String(re) && d[1].test(fr)));
  const pvTxt = String(r['PV (code brut)'] || '').trim();
  const pv = !!pvTxt;
  const f = {
    production: has(/^prod_(?!.*_neg$)/), pv: pv, parametres: has(/^(tr|temperature|oxygen|venus|ocean|greenery)$/),
    ressources: has(/^(megacredits|steel|titanium|plants|energy|heat|card|res_)/), tuiles: has(/^(city|special_tile|colony)$/) || j.ville > 0, moteur: has(/^eng_/) || (!!c && has(/^discount$/))
  };
  const accel = f.parametres || f.tuiles || (pv && /^-?\d+$/.test(pvTxt) && Number(pvTxt) > 0);
  const invest = f.production || f.moteur || /resourcesHere/.test(pvTxt);
  const q = String(r['prérequis (code brut)'] || '');
  let req = '';
  if (q) req = /max/.test(q) ? 'maximum' : /tag:/.test(q) ? 'badges' : /temperature|oxygen|oceans|venus/.test(q) ? 'parametre' : /party|chairman|partyLeader/.test(q) ? 'turmoil' : /cities|colonies|greeneries/.test(q) ? 'tuiles' : 'autre';
  // Type et moment de la partie d'un prérequis : même découpage en trois tiers que moment() dans js/serie-conseils.js.
  const PISTE = { temperature: ['temperature', -30, 8], oxygen: ['oxygene', 0, 14], oceans: ['ocean', 0, 9], venus: ['venus', 0, 30] };
  const rq = /^\{(temperature|oxygen|oceans|venus): (-?\d+)/.exec(q), pi = rq && PISTE[rq[1]], tiers = pi ? (Number(rq[2]) - pi[1]) / (pi[2] - pi[1]) : 0;
  const reqPar = pi ? pi[0] : /tag:/.test(q) ? 'badge' : '', reqMoment = pi ? (tiers < 1 / 3 ? 'debut' : tiers < 2 / 3 ? 'milieu' : 'fin') : '';
  let pvK = '';
  if (pv) pvK = /resourcesHere/.test(pvTxt) ? 'ressource' : /^-/.test(pvTxt) ? 'negatif' : /^\d+$/.test(pvTxt) ? (Number(pvTxt) >= 3 ? '3+' : pvTxt) : 'autre';
  // Points 380 à 382 : PV « par quelque chose » : famille, taux (1 PV pour 3 microbes = 0,33) et estimation en fin de partie, la même que PV_ESTIME
  // (js/serie-conseils.js) pour que la série et les cartes officielles soient comptées pareil.
  const EST = { ressource: 4, badge: 2.5, tuile: 2.5, autre: 2 };
  const pvPar = !pv || /^-?\d+$/.test(pvTxt) ? '' : /resourcesHere/.test(pvTxt) ? 'ressource' : /tag:/.test(pvTxt) ? 'badge' : /cities|colonies|oceans|greeneries/.test(pvTxt) ? 'tuile' : 'autre';
  const taux = pvPar ? Number((/each: (\d+)/.exec(pvTxt) || [0, 1])[1]) / Number((/per: (\d+)/.exec(pvTxt) || [0, 1])[1]) : 0;
  const pvFixe = /^-?\d+$/.test(pvTxt) ? Number(pvTxt) : 0;
  return { tags, reqPar, reqMoment, pvPar, pvTotal: pvFixe + (pvPar ? taux * EST[pvPar] : 0), cout: Number(r['coût (M€)']) || 0, couleur: r.type, f, famille: accel ? 'accelere' : invest ? 'investit' : 'neutre', req, pvK, trouvee: !!c, j,
    crans: j.temperature + j.oxygene + j.ocean + j.venus,
    prod: ['megacredits', 'steel', 'titanium', 'plants', 'energy', 'heat'].filter((k) => x.indexOf('prod_' + k) >= 0),
    pioche: x.indexOf('card') >= 0 || /\bdraw\b/i.test(String(r['effet EN'] || '')), action: x.indexOf('eng_action') >= 0,
    pose: x.filter((k) => /^res_/.test(k)), prodAutres: /decrease any [^.]*production|-\d any [^.]*production|and any [^.]*production/i.test(String(r['effet EN'] || '')),
    speciale: x.indexOf('special_tile') >= 0, pvFixe, net: prodNette(r), pi: PIOCHE[cle(r['nom EN'])] || {} };
}
// Points 391, 393 et 396 : coût moyen par badge et production nette par carte : TOUTES les boîtes de référence de Julien, sans « Ère des corporations »,
// quelle que soit la référence choisie dans la fenêtre (peu de cartes par badge dans une seule boîte).
const BOITES = ['Jeu de base', 'Promo', 'Vénus', 'Colonies', 'Prélude', 'Prélude 2', 'Turmoil'];
const PROD6 = ['megacredits', 'steel', 'titanium', 'plants', 'energy', 'heat'], BADGES12 = ['building', 'space', 'event', 'science', 'earth', 'power', 'plant', 'microbe', 'city', 'jovian', 'animal', 'venus'];
const boites = (() => {
  const L = rows.filter((r) => BOITES.indexOf(r.extension) >= 0).map(features), n = L.length, m3 = (v) => Math.round(v * 1000) / 1000, o = { n, coutBadge: {}, prodNette: {}, energie: {} };
  BADGES12.forEach((b) => { const l = L.filter((c) => c.tags.indexOf(b) >= 0); o.coutBadge[b] = { n: l.length, moy: r1(l.reduce((s, c) => s + c.cout, 0) / l.length) }; });
  PROD6.forEach((k) => { o.prodNette[k] = m3(L.reduce((s, c) => s + (c.net[k] || 0), 0) / n); });
  o.energie = { donnee: m3(L.reduce((s, c) => s + Math.max(0, c.net.energy || 0), 0) / n), consommee: m3(L.reduce((s, c) => s + Math.max(0, -(c.net.energy || 0)), 0) / n) };
  if (process.env.PROD) rows.filter((r) => BOITES.indexOf(r.extension) >= 0).forEach((r) => { const p = prodNette(r); if (Object.keys(p).length) console.log(r['nom EN'] + ' ' + JSON.stringify(p)); });
  return o;
})();
const out = {};
let manquantes = 0;
Object.keys(REFS).forEach((k) => {
  const L = rows.filter((r) => REFS[k].indexOf(r.extension) >= 0).map(features), n = L.length;
  manquantes += L.filter((c) => !c.trouvee).length;
  if (process.env.VOIR) L.forEach((c, i) => { if (!c.trouvee) console.log('  absente : ' + rows.filter((r) => REFS[k].indexOf(r.extension) >= 0)[i]['nom EN']); });
  const couts = L.map((c) => c.cout);
  const cnt = (fn) => L.filter(fn).length;
  const tagsN = [0, 1, 2, 3].map((i) => pc(cnt((c) => (i < 3 ? c.tags.length === i : c.tags.length >= 3)), n));
  const tr = [[0, 9], [10, 19], [20, 29], [30, 99]].map((b) => pc(cnt((c) => c.cout >= b[0] && c.cout <= b[1]), n));
  const fam = ['production', 'pv', 'parametres', 'ressources', 'tuiles', 'moteur'];
  const profil = {}; fam.forEach((f) => { profil[f] = pc(cnt((c) => c.f[f]), n); });
  profil.mixte = pc(cnt((c) => ['production', 'parametres', 'ressources', 'tuiles'].filter((f) => c.f[f]).length >= 2), n);
  const reqT = {}; ['parametre', 'badges', 'maximum', 'tuiles', 'turmoil', 'autre'].forEach((t) => { reqT[t] = pc(cnt((c) => c.req === t), n); });
  const pvD = {}; ['1', '2', '3+', 'ressource', 'negatif', 'autre'].forEach((t) => { pvD[t] = pc(cnt((c) => c.pvK === t), n); });
  const crT = L.reduce((s, c) => s + c.crans, 0);
  out[k] = { n, cout: { min: Math.min.apply(null, couts), max: Math.max.apply(null, couts), moy: r1(couts.reduce((s, v) => s + v, 0) / n), med: med(couts), tranches: tr },
    couleur: { vert: pc(cnt((c) => c.couleur === 'vert'), n), bleu: pc(cnt((c) => c.couleur === 'bleu'), n), rouge: pc(cnt((c) => c.couleur === 'rouge'), n) },
    badgesParCarte: tagsN, profil, prerequis: { pct: pc(cnt((c) => !!c.req), n), types: reqT, detail: { min: reqD((c) => c.req && c.req !== 'maximum'), max: reqD((c) => c.req === 'maximum') } }, pv: { pct: pc(cnt((c) => !!c.pvK), n), types: pvD, par: types(['badge', 'tuile', 'autre'], (c, t) => c.pvPar === t) },
    acceleration: { accelere: pc(cnt((c) => c.famille === 'accelere'), n), neutre: pc(cnt((c) => c.famille === 'neutre'), n), investit: pc(cnt((c) => c.famille === 'investit'), n) },
    crans: { total: crT, parCarte: r3(crT / n) },
    // Points 344, 352 (g) et 355.
    params: { temperature: par('temperature', L), oxygene: par('oxygene', L), ocean: par('ocean', L), venus: par('venus', L) },
    prerequisMin: pc(cnt((c) => c.req && c.req !== 'maximum'), n), prerequisMax: reqT.maximum,
    retire: { total: pc(cnt((c) => Object.keys(c.j.retire).length), n), production: pc(cnt((c) => c.prodAutres), n), types: types(['plants', 'energy', 'steel', 'titanium', 'megacredits', 'animal', 'microbe'], (c, t) => c.j.retire[t]),
      quantites: somme(['plants', 'energy', 'steel', 'titanium', 'megacredits', 'animal', 'microbe'], (c, t) => c.j.retire[t]) },
    production: types(['megacredits', 'steel', 'titanium', 'plants', 'energy', 'heat'], (c, t) => c.prod.indexOf(t) >= 0),
    gains: { total: pc(cnt((c) => Object.keys(c.j.gains).length), n), types: types(['megacredits', 'steel', 'titanium', 'plants', 'energy', 'heat'], (c, t) => c.j.gains[t]) },
    // Pioche : part des cartes à action qui piochent, part des cartes qui piochent quand on les joue, cartes piochées par carte, part des cartes de chaque badge.
    pioches: { action: pc(cnt((c) => c.pi.action), cnt((c) => c.action)), effet: pc(cnt((c) => c.pi.jeu), n), parCarte: r3(L.reduce((s, c) => s + (c.pi.jeu || 0), 0) / n),
      badges: BADGES12.reduce((o, b) => { o[b] = pc(cnt((c) => c.tags.indexOf(b) >= 0 && c.pioche), cnt((c) => c.tags.indexOf(b) >= 0)); return o; }, {}) },
    boites,
    pioche: pc(cnt((c) => c.pioche), n), action: pc(cnt((c) => c.action), n),
    pose: { total: pc(cnt((c) => c.pose.length), n), types: types(['animal', 'microbe', 'floater'], (c, t) => c.pose.indexOf('res_' + t) >= 0) },
    pvTotal: r3(L.reduce((s, c) => s + c.pvTotal, 0) / n),
    pvMoyen: r3(L.reduce((s, c) => s + c.pvFixe, 0) / n),
    tuiles: { ville: pc(cnt((c) => c.j.ville > 0), n), speciale: pc(cnt((c) => c.speciale), n), foret: pc(cnt((c) => c.j.foret > 0), n) } };
  if (process.env.VOIR) L.forEach((c, i) => { const p = !!(c.pi.jeu || c.pi.action || c.pi.effet); if (p !== c.pioche) console.log('  pioche à vérifier : ' + rows.filter((r) => REFS[k].indexOf(r.extension) >= 0)[i]['nom EN']); });
  function reqD(est) { const L1 = ['temperature', 'oxygene', 'ocean', 'venus', 'badge'], o = { par: {}, moment: {} }; L1.forEach((t) => { o.par[t] = pc(cnt((c) => est(c) && c.reqPar === t), n); }); ['debut', 'milieu', 'fin'].forEach((t) => { o.moment[t] = pc(cnt((c) => est(c) && c.reqMoment === t), n); }); return o; }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function par(k, l) { return r3(l.reduce((s, c) => s + c.j[k], 0) / n); }
  function somme(ks, fn) { const o = {}; ks.forEach((t) => { o[t] = r3(L.reduce((s, c) => s + (fn(c, t) || 0), 0) / n); }); return o; }
  function types(ks, fn) { const o = {}; ks.forEach((t) => { o[t] = pc(cnt((c) => fn(c, t)), n); }); return o; }
  if (process.env.DETAIL && k === 'tous') rows.filter((r) => REFS[k].indexOf(r.extension) >= 0).forEach((r) => { const c = features(r), j = c.j; console.log(r['nom EN'] + ' | ' + ['temperature', 'oxygene', 'ocean', 'venus', 'foret', 'ville'].filter((q) => j[q]).map((q) => q + ' ' + j[q]).join(', ') + ' | retire ' + Object.keys(j.retire) + ' | gains ' + Object.keys(j.gains) + ' | ' + (c.prodAutres ? 'prodAutres' : '') + (c.pioche ? ' pioche' : '')); });
});
// Tableau de Julien (13 décembre 2026, badges-officiels.md) : nombre de cartes par badge, colonnes du tableur.
const JULIEN = {
  bp: { n: 219, animal: 10, building: 70, city: 13, earth: 23, event: 39, jovian: 12, microbe: 17, plant: 21, power: 27, science: 35, space: 44, none: 12, venus: 0, wild: 1 },
  bv: { n: 268, animal: 12, building: 73, city: 18, earth: 27, event: 46, jovian: 14, microbe: 21, plant: 24, power: 28, science: 39, space: 58, none: 14, venus: 33, wild: 1 },
  bc: { n: 268, animal: 13, building: 73, city: 14, earth: 34, event: 46, jovian: 19, microbe: 19, plant: 22, power: 28, science: 47, space: 62, none: 19, venus: 0, wild: 1 },
  tous: { n: 317, animal: 15, building: 76, city: 19, earth: 38, event: 53, jovian: 21, microbe: 23, plant: 25, power: 29, science: 51, space: 76, none: 21, venus: 33, wild: 1 }
};
Object.keys(out).forEach((k) => { out[k].badges = JULIEN[k]; });
const js = '// FICHIER FABRIQUÉ par tests/outils/reference-serie.js (ne pas modifier à la main) : référence officielle du module\n' +
  '// « Analyse de série » (points 169 à 177). Cartes projet seulement (vertes, bleues, rouges) des boîtes : bp = Base + Ère des\n' +
  '// corporations + Prélude ; bv = bp + Vénus ; bc = bp + Colonies ; tous = bp + Vénus + Colonies. Pourcentages en %.\n' +
  '// badges = nombre de cartes par badge (tableau de Julien, badges-officiels.md) ; crans = crans de paramètres globaux posés\n' +
  '// en jouant la carte (température, oxygène, Vénus, océans), lus dans le texte des cartes (estimation) ; params = crans par carte ;\n' +
  '// retire = cartes qui retirent des ressources aux autres ; production, gains, pose, tuiles… en % des cartes ; pvMoyen = PV fixes par carte ;\n' +
  '// pvTotal = PV fixes + estimation des PV « par ressource, badge, tuile » ; retire.quantites = ressources retirées aux autres, par carte.\n' +
  '// pioches = ce qui fait piocher (cartes à action, cartes jouées, cartes piochées par carte, part des cartes de chaque badge) ; boites = coût moyen par\n' +
  '// badge et production nette par carte sur les 356 cartes de toutes les boîtes de référence (sans Ère des corporations).\n' +
  'window.TM_REFERENCE_SERIE = ' + JSON.stringify(out, null, 1).replace(/\n\s*/g, ' ') + ';\n';
fs.writeFileSync(path.join(__dirname, '../../equilibrage/reference-serie.js'), js);
console.log('equilibrage/reference-serie.js écrit. Cartes sans éléments repérés : ' + manquantes);
Object.keys(out).forEach((k) => console.log(k, out[k].n, JSON.stringify(out[k].cout), JSON.stringify(out[k].acceleration), JSON.stringify(out[k].crans), JSON.stringify(out[k].profil)));
