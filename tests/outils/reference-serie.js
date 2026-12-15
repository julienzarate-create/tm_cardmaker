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
// Crans de paramètres globaux posés quand on JOUE la carte (pas les actions) : lus dans le texte français.
function crans(c) {
  if (!c) return 0;
  let d = String(c.d || '').split(/Action\s*:/)[0], n = 0, m;
  const re = /(température|oxygène|Vénus)\s+de\s+(\d+)/gi;
  while ((m = re.exec(d))) n += Number(m[2]);
  const oc = /(\d+|une|un)\s+tuiles?\s+Océan/gi;
  while ((m = oc.exec(d))) n += /^\d+$/.test(m[1]) ? Number(m[1]) : 1;
  if (/tuile Forêt/i.test(d) && !/oxygène\s+de/i.test(d)) n += 1;
  return n;
}
function features(r) {
  const c = OFF[cle(r['nom EN'])] || null, x = (c && c.x) || [];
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
    ressources: has(/^(megacredits|steel|titanium|plants|energy|heat|card|res_)/), tuiles: has(/^(city|special_tile|colony)$/), moteur: has(/^eng_/) || (!!c && has(/^discount$/))
  };
  const accel = f.parametres || has(/^(city|special_tile|colony)$/) || (pv && /^-?\d+$/.test(pvTxt) && Number(pvTxt) > 0);
  const invest = f.production || f.moteur || /resourcesHere/.test(pvTxt);
  const q = String(r['prérequis (code brut)'] || '');
  let req = '';
  if (q) req = /max/.test(q) ? 'maximum' : /tag:/.test(q) ? 'badges' : /temperature|oxygen|oceans|venus/.test(q) ? 'parametre' : /party|chairman|partyLeader/.test(q) ? 'turmoil' : /cities|colonies|greeneries/.test(q) ? 'tuiles' : 'autre';
  let pvK = '';
  if (pv) pvK = /resourcesHere/.test(pvTxt) ? 'ressource' : /^-/.test(pvTxt) ? 'negatif' : /^\d+$/.test(pvTxt) ? (Number(pvTxt) >= 3 ? '3+' : pvTxt) : 'autre';
  return { tags, cout: Number(r['coût (M€)']) || 0, couleur: r.type, f, famille: accel ? 'accelere' : invest ? 'investit' : 'neutre', req, pvK, crans: crans(c || { d: r['effet FR'] }), trouvee: !!c };
}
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
    badgesParCarte: tagsN, profil, prerequis: { pct: pc(cnt((c) => !!c.req), n), types: reqT }, pv: { pct: pc(cnt((c) => !!c.pvK), n), types: pvD },
    acceleration: { accelere: pc(cnt((c) => c.famille === 'accelere'), n), neutre: pc(cnt((c) => c.famille === 'neutre'), n), investit: pc(cnt((c) => c.famille === 'investit'), n) },
    crans: { total: crT, parCarte: Math.round(crT / n * 1000) / 1000 } };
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
  '// en jouant la carte (température, oxygène, Vénus, océans, forêts), lus dans le texte des cartes (estimation).\n' +
  'window.TM_REFERENCE_SERIE = ' + JSON.stringify(out, null, 1).replace(/\n\s*/g, ' ') + ';\n';
fs.writeFileSync(path.join(__dirname, '../../equilibrage/reference-serie.js'), js);
console.log('equilibrage/reference-serie.js écrit. Cartes sans éléments repérés : ' + manquantes);
Object.keys(out).forEach((k) => console.log(k, out[k].n, JSON.stringify(out[k].cout), JSON.stringify(out[k].acceleration), JSON.stringify(out[k].crans), JSON.stringify(out[k].profil)));
