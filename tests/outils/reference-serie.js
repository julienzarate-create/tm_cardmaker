// Points 169 à 177 (15 décembre), refait au point 448 (25 décembre) : fabrique equilibrage/reference-serie.js, la référence officielle de
// « Analyser la série ».
//   node tests/outils/reference-serie.js chemin/vers/cartes-officielles.csv
// Trois sources :
//   - tests/outils/cartes-officielles-tableur.tsv : LA base (extension, couleur, coût, badges, prérequis, PV de chaque carte projet), tirée du tableur
//     cartes-officielles-tableur-claude.xlsx validé par Julien ; il remplace son ancien tableau de badges ;
//   - cartes-officielles.csv (hors dépôt) : le texte des cartes, où sont lus production, gains, crans, attaques… ;
//   - equilibrage/cartes_officielles.js : éléments repérés de chaque carte.
// Une référence = Base + Ère des corporations + Prélude + 4 promos d'origine (219 cartes), plus des extensions. Les 32 combinaisons possibles de
// Vénus, Colonies, Turmoil, Prélude 2 et Promo sont toutes calculées : elles donnent les fourchettes (points 435 et 444). Point 542 : les mêmes 32
// sans le jeu de base (« b » à la fin de la clé), sans l'Ère des corporations (« e »), et sans les deux (« be ») : 128 en tout.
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
// Le tableur d'abord ; le texte de chaque carte (CSV) est retrouvé par extension et nom.
const TYPE = { verte: 'vert', bleue: 'bleu', rouge: 'rouge' }, cleCarte = (ext, nom) => ext + '|' + cle(String(nom).replace(/:promo$/, ''));
const TEXTES = {}; lireCsv(fs.readFileSync(csvPath, 'utf8')).forEach((r) => { if (/^(vert|bleu|rouge)$/.test(r.type)) TEXTES[cleCarte(r.extension, r['nom EN'])] = r; });
const rows = fs.readFileSync(path.join(__dirname, 'cartes-officielles-tableur.tsv'), 'utf8').split(/\r?\n/).slice(1).filter(Boolean).map((l) => {
  const v = l.split('\t'), t = TEXTES[cleCarte(v[0], v[2])];
  if (!t) throw new Error('Carte du tableur sans texte dans le CSV : ' + v[2]);
  return { extension: v[0], type: TYPE[v[1]], 'nom EN': t['nom EN'], cout: Number(v[4]) || 0, badges: v[5], req: v[6], pvFixe: Number(v[7]) || 0, pvVar: v[8], origine: v[9] === '1', 'effet EN': t['effet EN'], 'effet FR': t['effet FR'] };
});
const BASE = ['Jeu de base', 'Ère des corporations', 'Prélude'];
// Lettre de chaque extension à cocher : les mêmes que EXTENSIONS dans js/analyse-serie.js.
const EXT = { V: 'Vénus', C: 'Colonies', T: 'Turmoil', D: 'Prélude 2', P: 'Promo' }, LETTRES = Object.keys(EXT);
const TAG_FR = { Construction: 'building', Espace: 'space', Science: 'science', Énergie: 'power', Terre: 'earth', Jovien: 'jovian', Vénus: 'venus',
  Plante: 'plant', Microbe: 'microbe', Animal: 'animal', Cité: 'city', Événement: 'event', Joker: 'wild' };
function liste(t) { return String(t || '').split(',').map((x) => x.trim()).filter(Boolean); }

function med(a) { a = a.slice().sort((x, y) => x - y); const n = a.length; return n ? (n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2) : 0; }
function r1(v) { return Math.round(v * 10) / 10; }
function pc(n, t) { return t ? r1(n * 100 / t) : 0; }
function pcOu(n, t) { return t ? r1(n * 100 / t) : null; }   // null : aucune carte de ce genre, donc pas de pourcentage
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
const PROD_MAIN = { 'Capital': { energy: -2, megacredits: 5 }, 'Mohole Area': { heat: 4 }, 'Natural Preserve': { megacredits: 1 }, 'Freyja Biodomes': { energy: -1, megacredits: 2 }, 'Fuel Factory': { energy: -1, titanium: 1, megacredits: 1 },
  'Commercial District': { energy: -1, megacredits: 4 }, 'Great Dam': { energy: 2 }, 'Magnetic Field Generators': { energy: -4, plants: 2 } };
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
  'Atalanta Planitia Lab': 2, 'Io Sulphur Research': 1, 'Solarnet': 2, 'Sponsored Academies': 2, 'Red Spot Observatory': 2, 'Research Colony': 2, 'Solar Probe': 1,
  'Ishtar Expedition': 2, 'Stratospheric Expedition': 2, 'Summit Logistics': 2, 'Supported Research': 2, 'Weather Balloons': 1, 'Bactoviral Research': 1, 'Aqueduct Systems': 3, 'Kaguya Tech': 1 }],
['action', { "Inventors' Guild": 1, 'Development Center': 1, 'Restricted Area': 1, 'AI Central': 1, 'Business Network': 1, 'Aerial Mappers': 1, 'Red Spot Observatory': 1, 'Venus Orbital Survey': 1, 'Hi-Tech Lab': 1, 'Sub-Crust Measurements': 1 }],
['effet', { 'Mars University': 1, 'Olympus Conference': 1, 'Solar Logistics': 1 }]   // point 759 : X63 pioche quand un joueur joue un événement Espace
].forEach(([t, l]) => { Object.keys(l).forEach((n) => { (PIOCHE[cle(n)] = PIOCHE[cle(n)] || {})[t] = l[n]; }); });
// Turmoil, Prélude 2 et Promo (448) : cartes dont le texte est absent ou à la phrase inhabituelle, corrigées à la main.
const MAIN = {
  'Colonies|titanfloatinglaunchpad': (c) => { c.co.commerce = 1; },   // « Dépensez 1 flotteur ici pour commercer gratuitement » (texte absent du CSV)
  'Promo|deimosdown': (c) => { c.j.gains.steel = 1; c.j.retire.plants = 6; }, 'Promo|lawsuit': (c) => { c.j.retire.megacredits = 3; }, 'Promo|soilenrichment': (c) => { c.j.gains.plants = 1; c.f.ressources = true; },
  'Promo|weatherballoons': (c) => { c.action = c.f.moteur = true; c.pose = ['res_floater']; }, 'Promo|projectinspection': (c) => { c.action = false; }, 'Promo|interplanetarytrade': (c) => { c.prod = ['megacredits']; c.f.production = true; },
  'Promo|energymarket': (c) => { c.action = c.f.moteur = true; }, 'Promo|asteroidrights': (c) => { c.action = c.f.moteur = true; }, 'Prélude 2|unexpectedapplication': (c) => { c.j.venus = 1; c.crans = 1; }
};
// Point 770 : énergies dépensées par l'ACTION d'une carte, pour une utilisation (dépense libre « X énergies » non comptée : Power Infrastructure, Hi-Tech Lab).
const ENERGIE_ACTION = { martianrails: 1, ironworks: 4, steelworks: 4, oreprocessor: 4, developmentcenter: 1, physicscomplex: 6, watersplittingplant: 3, bioprintingfacility: 2 };
const NOUVELLES = ['Turmoil', 'Prélude 2', 'Promo'];
function features(r) { const c = lire(r), m = MAIN[cleCarte(r.extension, r['nom EN'])]; if (NOUVELLES.indexOf(r.extension) >= 0) c.pioche = !!(c.pi.jeu || c.pi.action || c.pi.effet); if (m) m(c); return c; }
// Point 708 : « Ajoutez 2 microbes à une AUTRE carte » compte aussi (Azote importé, Astéroïde d'ammoniac…), comme sur une carte du site : la liste des éléments ne le disait pas.
function poseDe(x, r) {
  const p = x.filter((k) => /^res_/.test(k)), t = String(r['effet FR'] || '').toLowerCase();
  [['microbe', 'microbes?'], ['animal', 'anima(?:l|ux)'], ['floater', 'flotteurs?']].forEach(([k, m]) => { if (p.indexOf('res_' + k) < 0 && new RegExp('ajoute[rz][^.•|]*?(?:\\d|un|x) ' + m + '(?![a-zà-ÿ])').test(t)) p.push('res_' + k); });
  return p;
}
function lire(r) {
  const c = OFF[cle(r['nom EN'])] || null, x = (c && c.x) || [], j = auJeu(r, c);
  const tags = liste(r.badges).map((s) => TAG_FR[s]).filter(Boolean);
  if (r.type === 'rouge' && tags.indexOf('event') < 0) tags.push('event');
  // Carte absente de cartes_officielles.js (17 cartes de base) : éléments lus dans le texte français de la base CSV.
  const fr = String(r['effet FR'] || '') + ' ' + String(r['effet EN'] || '');
  const DEV = [[/^prod_(?!.*_neg$)/, /(augmentez|increase) (votre|your) production|production .* de \d/i], [/^(tr|temperature|oxygen|venus|ocean|greenery)$/, /température|oxygène|Vénus|\bNT\b|tuiles? Océan|tuiles? Forêt|temperature|oxygen|ocean tile|greenery/i],
    [/^(megacredits|steel|titanium|plants|energy|heat|card|res_)/, /gagnez|piochez|ajoutez|gain|draw|add \d/i], [/^(city|special_tile|colony)$/, /tuile Cité|tuile spéciale|colonie|city tile|special tile/i], [/^eng_/, /action\s*:|effet\s*:|action:|effect:/i]];
  const has = (re) => (c ? x.some((f) => re.test(f)) : DEV.some((d) => String(d[0]) === String(re) && d[1].test(fr)));
  const pvv = r.pvVar ? JSON.parse(r.pvVar) : null, pv = !!(r.pvFixe || pvv);
  const f = {
    production: has(/^prod_(?!.*_neg$)/), pv: pv, parametres: has(/^(tr|temperature|oxygen|venus|ocean|greenery)$/),
    ressources: has(/^(megacredits|steel|titanium|plants|energy|heat|card|res_)/), tuiles: has(/^(city|special_tile|colony)$/) || j.ville > 0, moteur: has(/^eng_/) || (!!c && has(/^discount$/))
  };
  // Point 760 (31 décembre 2026) : la case « ressources » suit aussi ce que la base lit elle-même ailleurs (ressource posée sur une AUTRE carte,
  // pioche ou gain dans un effet) : 24 cartes (Aerobraked Ammonia Asteroid, Mars University, Standard Technology…) n'étaient pas comptées, alors que
  // le site les compte sur une carte de l'auteur. Trouvé par l'essai « cartes officielles construites sur le site » (tests/scenarios/128-retours-751.js).
  const pose0 = poseDe(x, r), pioche0 = x.indexOf('card') >= 0 || /\bdraw\b/i.test(String(r['effet EN'] || ''));
  if (pose0.length || pioche0 || PIOCHE[cle(r['nom EN'])] || Object.keys(j.gains || {}).some((k) => j.gains[k])) f.ressources = true;
  // Même idée pour deux autres cases : une production nette positive est une production (Artificial Photosynthesis, Energy Tapping…), un cran de
  // paramètre au moment de jouer la carte est un paramètre (Flooding, Atmoscoop).
  if (j.temperature + j.oxygene + j.ocean + j.venus > 0) f.parametres = true;
  if (Object.keys(prodNette(r)).some((k) => prodNette(r)[k] > 0)) f.production = true;
  const accel = f.parametres || f.tuiles || r.pvFixe > 0;
  const invest = f.production || f.moteur || /resourcesHere/.test(r.pvVar);
  const q = r.req;
  let req = '';
  // Écriture du tableur : « oxygen ≥ 4 », « temperature ≤ -12 », « Vénus ≥ 1 ; Terre ≥ 1 », « party ≥ … ».
  const tag = Object.keys(TAG_FR).some((t) => q.indexOf(t + ' ') === 0);
  if (q) req = /≤/.test(q) ? 'maximum' : tag ? 'badges' : /temperature|oxygen|oceans|venus/.test(q) ? 'parametre' : /party|chairman|partyLeader/.test(q) ? 'turmoil' : /cities|colonies|greeneries/.test(q) ? 'tuiles' : 'autre';
  // Type et moment de la partie d'un prérequis : même découpage en trois tiers que moment() dans js/serie-conseils.js.
  const PISTE = { temperature: ['temperature', -30, 8], oxygen: ['oxygene', 0, 14], oceans: ['ocean', 0, 9], venus: ['venus', 0, 30] };
  const rq = /^(temperature|oxygen|oceans|venus) [≥≤] (-?\d+)/.exec(q), pi = rq && PISTE[rq[1]], tiers = pi ? (Number(rq[2]) - pi[1]) / (pi[2] - pi[1]) : 0;
  const reqPar = pi ? pi[0] : tag ? 'badge' : '', reqMoment = pi ? (tiers < 1 / 3 ? 'debut' : tiers < 2 / 3 ? 'milieu' : 'fin') : '';
  let pvK = '';
  if (pv) pvK = !pvv ? (r.pvFixe < 0 ? 'negatif' : r.pvFixe >= 3 ? '3+' : String(r.pvFixe)) : pvv.resourcesHere ? 'ressource' : 'autre';
  // Points 380 à 382 : PV « par quelque chose » : famille, taux (1 PV pour 3 microbes = 0,33) et estimation en fin de partie, la même que PV_ESTIME
  // (js/serie-conseils.js) pour que la série et les cartes officielles soient comptées pareil.
  const EST = { ressource: 4, badge: 2.5, tuile: 2.5, autre: 2 };
  // Point 493 : nombre de badges Science demandés par le prérequis (0 = aucun).
  const sci = /(?:^|; )Science ≥ (\d+)/.exec(q), reqSci = sci ? Number(sci[1]) : 0;
  const pvPar = !pvv ? '' : pvv.resourcesHere ? 'ressource' : pvv.tag ? 'badge' : /cities|colonies|oceans|greeneries/.test(r.pvVar) ? 'tuile' : 'autre';
  const taux = pvPar ? (pvv.each || 1) / (pvv.per || 1) : 0, pvFixe = r.pvFixe;
  // Point 616 : Colonies : la carte fait gagner une flotte marchande, commercer gratuitement (corrigé à la main plus haut), placer une colonie.
  // Point 708 : Turmoil : prérequis de parti, de chef de parti ou de président ; carte qui parle de délégués ou d'influence. PV par badge Jovien.
  // Comme sur le site (js/serie-conseils.js, texteUtile) : la phrase du prérequis (« … ou que vous ayez 2 délégués dans ce parti ») n'est pas un effet.
  const tx = (r['effet EN'] + '. ' + r['effet FR']).split(/[.|]\s*/).filter((s) => !/^\(?\s*(requires|nécessite)/i.test(s)).join('. '), tu = { parti: req === 'turmoil' ? 1 : 0, action: /delegate|délégué|influence|\bpart(y|ies)\b|\bpartis?\b|chairman|président/i.test(tx) ? 1 : 0 };
  const pvJov = !!pvv && /jov/i.test(pvv.tag || '');
  const co = { flotte: /gain \d+ trade fleet/i.test(r['effet EN']) ? 1 : 0, commerce: 0, colonie: /place (a|1) colony/i.test(r['effet EN']) ? 1 : 0 };
  return { co, tu, pvJov, tags, reqSci, reqPar, reqMoment, pvPar, pvTotal: pvFixe + (pvPar ? taux * EST[pvPar] : 0), cout: r.cout, couleur: r.type, f, famille: accel ? 'accelere' : invest ? 'investit' : 'neutre', req, pvK, trouvee: !!c, j,
    crans: j.temperature + j.oxygene + j.ocean + j.venus,
    prod: ['megacredits', 'steel', 'titanium', 'plants', 'energy', 'heat'].filter((k) => x.indexOf('prod_' + k) >= 0),
    pioche: pioche0, action: x.indexOf('eng_action') >= 0,
    pose: pose0, prodAutres: /decrease any [^.]*production|-\d any [^.]*production|and any [^.]*production/i.test(String(r['effet EN'] || '')),
    speciale: x.indexOf('special_tile') >= 0, pvFixe, net: prodNette(r), pi: PIOCHE[cle(r['nom EN'])] || {}, eAct: ENERGIE_ACTION[cle(r['nom EN'])] || 0 };
}
// Points 391, 393 et 396 : coût moyen par badge et production nette par carte : TOUTES les boîtes de référence de Julien, sans « Ère des corporations »,
// quelle que soit la référence choisie dans la fenêtre (peu de cartes par badge dans une seule boîte).
const PROD6 = ['megacredits', 'steel', 'titanium', 'plants', 'energy', 'heat'], BADGES12 = ['building', 'space', 'event', 'science', 'earth', 'power', 'plant', 'microbe', 'city', 'jovian', 'animal', 'venus'];
const CARTES = rows.map((r) => ({ r, c: features(r) }));
// Cartes d'une combinaison d'extensions (lettres de EXT). Sans Vénus (431) : une carte des autres boîtes dont Vénus est le seul badge est laissée de
// côté ; si elle a un autre badge, elle reste, sans son badge Vénus ni ses crans de Vénus.
function cartesDe(lettres, sansEre, sansBase) {
  const ext = BASE.concat(lettres.map((l) => EXT[l])), venus = lettres.indexOf('V') >= 0;
  let l = CARTES.filter((x) => (ext.indexOf(x.r.extension) >= 0 || x.r.origine) && !(sansEre && x.r.extension === 'Ère des corporations') && !(sansBase && x.r.extension === 'Jeu de base')).map((x) => x.c);
  if (!venus) l = l.filter((c) => c.tags.indexOf('venus') < 0 || c.tags.some((t) => t !== 'venus' && t !== 'event'))
    .map((c) => (c.tags.indexOf('venus') < 0 && !c.j.venus ? c : Object.assign({}, c, { tags: c.tags.filter((t) => t !== 'venus'), j: Object.assign({}, c.j, { venus: 0 }), crans: c.crans - c.j.venus })));
  return l;
}
// Points 391, 393 et 396 : coût moyen par badge et production nette par carte : jamais « Ère des corporations ».
function boites(L) {
  const n = L.length, m3 = (v) => Math.round(v * 1000) / 1000, o = { n, coutBadge: {}, prodNette: {}, energie: {} };
  BADGES12.forEach((b) => { const l = L.filter((c) => c.tags.indexOf(b) >= 0); o.coutBadge[b] = { n: l.length, moy: l.length ? r1(l.reduce((s, c) => s + c.cout, 0) / l.length) : null }; });
  PROD6.forEach((k) => { o.prodNette[k] = m3(L.reduce((s, c) => s + (c.net[k] || 0), 0) / n); });
  // Point 493 : prérequis Science : part des cartes, puis part de chaque valeur parmi elles (5 = 5 badges ou plus), et combien par carte à badge Science.
  const S = L.filter((c) => c.reqSci), nS = L.filter((c) => c.tags.indexOf('science') >= 0).length;
  // Point 614 : moy = nombre moyen de badges Science demandés par ces cartes.
  o.reqScience = { cartes: S.length, badges: nS, pct: pc(S.length, n), moy: S.length ? Math.round(S.reduce((s, c) => s + c.reqSci, 0) * 100 / S.length) / 100 : null, valeurs: {} };
  [2, 3, 4, 5].forEach((v) => { o.reqScience.valeurs['v' + v] = pcOu(S.filter((c) => (v === 5 ? c.reqSci >= 5 : c.reqSci === v)).length, S.length); });
  o.energie = { donnee: m3(L.reduce((s, c) => s + Math.max(0, c.net.energy || 0), 0) / n), consommee: m3(L.reduce((s, c) => s + Math.max(0, -(c.net.energy || 0)), 0) / n) };
  return o;
}
// Point 768 : rôle de chaque badge (MÊMES définitions que ROLES dans js/serie-conseils.js, sur les mêmes cases). Terre, Construction et Espace
// n'ont pas de rôle net dans le jeu officiel : ils ne sont pas jugés.
const ROLES = {
  jovian: (c) => c.pvFixe > 0 || !!c.pvPar, city: (c) => c.j.ville > 0, animal: (c) => c.pose.indexOf('res_animal') >= 0,
  power: (c) => c.prod.indexOf('energy') >= 0 || c.net.energy > 0,
  plant: (c) => c.prod.indexOf('plants') >= 0 || c.net.plants > 0 || !!c.j.gains.plants || c.j.foret > 0,
  science: (c) => !!c.pioche || c.reqSci > 0 || !!c.f.moteur,
  venus: (c) => c.j.venus > 0 || ['res_floater', 'res_microbe', 'res_animal'].some((k) => c.pose.indexOf(k) >= 0),
  microbe: (c) => c.pose.indexOf('res_microbe') >= 0 || c.prod.indexOf('plants') >= 0 || c.net.plants > 0
};
function calculer(L, avecT) {
  const n = L.length;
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
  const o = { n, cout: { min: Math.min.apply(null, couts), max: Math.max.apply(null, couts), moy: r1(couts.reduce((s, v) => s + v, 0) / n), med: med(couts), tranches: tr },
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
    pioches: { action: pcOu(cnt((c) => c.pi.action), cnt((c) => c.action)), effet: pc(cnt((c) => c.pi.jeu), n), parCarte: r3(L.reduce((s, c) => s + (c.pi.jeu || 0), 0) / n),
      badges: BADGES12.reduce((o, b) => { o[b] = pcOu(cnt((c) => c.tags.indexOf(b) >= 0 && c.pioche), cnt((c) => c.tags.indexOf(b) >= 0)); return o; }, {}) },
    pioche: pc(cnt((c) => c.pioche), n), action: pc(cnt((c) => c.action), n),
    pose: { total: pc(cnt((c) => c.pose.length), n), types: types(['animal', 'microbe', 'floater'], (c, t) => c.pose.indexOf('res_' + t) >= 0) },
    pvTotal: r3(L.reduce((s, c) => s + c.pvTotal, 0) / n),
    pvMoyen: r3(L.reduce((s, c) => s + c.pvFixe, 0) / n),
    tuiles: { ville: pc(cnt((c) => c.j.ville > 0), n), speciale: pc(cnt((c) => c.speciale), n), foret: pc(cnt((c) => c.j.foret > 0), n) } };
  // Point 616 : null sans l'extension Colonies : ces combinaisons ne disent rien de ces trois statistiques.
  const avecCo = L.some((c) => c.co.colonie); o.colonies = {}; ['flotte', 'commerce', 'colonie'].forEach((k) => { o.colonies[k] = avecCo ? pc(cnt((c) => c.co[k]), n) : null; });
  // Point 708 : null sans l'extension Turmoil (Prélude 2 a quelques prérequis de parti : seuls, ils ne disent rien d'une partie avec Turmoil).
  o.turmoil = {}; ['parti', 'action'].forEach((k) => { o.turmoil[k] = avecT ? pc(cnt((c) => c.tu[k]), n) : null; }); o.pvJovien = pc(cnt((c) => c.pvJov), n);
  // Points 768, 770 et 776.
  o.roles = {}; Object.keys(ROLES).forEach((b) => { o.roles[b] = pcOu(cnt((c) => c.tags.indexOf(b) >= 0 && ROLES[b](c)), cnt((c) => c.tags.indexOf(b) >= 0)); });
  const EV = L.filter((c) => c.couleur === 'rouge'), evn = (fn) => pcOu(EV.filter(fn).length, EV.length);
  o.evenements = { espace: evn((c) => c.tags.indexOf('space') >= 0), terre: evn((c) => c.tags.indexOf('earth') >= 0), seul: evn((c) => c.tags.filter((t) => t !== 'event').length === 0) };
  const eDon = L.reduce((s, c) => s + Math.max(0, c.net.energy || 0), 0), eRet = L.reduce((s, c) => s + Math.max(0, -(c.net.energy || 0)), 0), eAct = L.reduce((s, c) => s + (c.eAct || 0), 0), q2 = (a, b) => (b ? Math.round(a * 100 / b) / 100 : null);
  o.energie2 = { ratio: q2(eDon, eRet + eAct), retiree: q2(eDon, eRet), action: q2(eDon, eAct), consommee: eRet + eAct, depensee: eAct, baissee: eRet };
  function reqD(est) { const L1 = ['temperature', 'oxygene', 'ocean', 'venus', 'badge'], o = { par: {}, moment: {} }; L1.forEach((t) => { o.par[t] = pc(cnt((c) => est(c) && c.reqPar === t), n); }); ['debut', 'milieu', 'fin'].forEach((t) => { o.moment[t] = pc(cnt((c) => est(c) && c.reqMoment === t), n); }); return o; }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function par(k, l) { return r3(l.reduce((s, c) => s + c.j[k], 0) / n); }
  function somme(ks, fn) { const o = {}; ks.forEach((t) => { o[t] = r3(L.reduce((s, c) => s + (fn(c, t) || 0), 0) / n); }); return o; }
  function types(ks, fn) { const o = {}; ks.forEach((t) => { o[t] = pc(cnt((c) => fn(c, t)), n); }); return o; }
  o.badges = { n }; BADGES12.concat(['wild']).forEach((b) => { o.badges[b] = cnt((c) => c.tags.indexOf(b) >= 0); }); o.badges.none = cnt((c) => !c.tags.length);
  return o;
}
if (process.env.VOIR) CARTES.forEach((x) => { const p = x.c.pi, q = !!(p.jeu || p.action || p.effet); if (!x.c.trouvee) console.log('  sans éléments repérés : ' + x.r['nom EN']); if (q !== !!x.c.pioche) console.log('  pioche à vérifier : ' + x.r['nom EN']); });
if (process.env.DETAIL) CARTES.forEach(({ r, c }) => { const j = c.j; console.log(r.extension + ' | ' + r['nom EN'] + ' | ' + ['temperature', 'oxygene', 'ocean', 'venus', 'foret', 'ville'].filter((q) => j[q]).map((q) => q + ' ' + j[q]).join(', ') + ' | retire ' + Object.keys(j.retire) + ' | gains ' + Object.keys(j.gains) + ' | production ' + JSON.stringify(c.net) + (c.prodAutres ? ' prodAutres' : '') + (c.pioche ? ' pioche' : '') + (c.action ? ' action' : '')); });
// Une seule référence (mode strict) : les quatre du menu, avec les chiffres « boîtes » de toutes les extensions.
const out = {}, toutesBoites = boites(cartesDe(LETTRES, true));
[['bp', []], ['bv', ['V']], ['bc', ['C']], ['tous', ['V', 'C']]].forEach((q) => { out[q[0]] = calculer(cartesDe(q[1])); out[q[0]].boites = toutesBoites; });
// Toutes les combinaisons, rangées serrées : cles = chemin de chaque nombre, valeurs[lettres] = les nombres dans le même ordre (null = sans objet).
const combos = { cles: [], valeurs: {} };
function aplatir(o, chemin, fn) { Object.keys(o).forEach((k) => { const c = chemin ? chemin + '/' + k : k; if (o[k] && typeof o[k] === 'object') aplatir(o[k], c, fn); else fn(c, o[k]); }); }
const MIN_BOITES = 40;   // coût et production par badge : trop peu de cartes sans le jeu de base, il est alors compté quand même
['', 'b', 'e', 'be'].forEach((sans) => { for (let m = 0; m < 1 << LETTRES.length; m++) {
  const l = LETTRES.filter((x, i) => m & (1 << i)), sb = sans.indexOf('b') >= 0, o = calculer(cartesDe(l, sans.indexOf('e') >= 0, sb), l.indexOf('T') >= 0), v = [], B = cartesDe(l, true, sb);
  o.boites = boites(B.length < MIN_BOITES ? cartesDe(l, true) : B);
  // Point 708 : les mêmes nombres AVEC l'Ère des corporations quand elle est cochée : la fourchette couvre les deux, sinon les boîtes officielles seules
  // paraîtraient déséquilibrées (4 % de prérequis Science avec l'Ère, 2 % sans).
  const BE = cartesDe(l, sans.indexOf('e') >= 0, sb); o.boitesEre = boites(BE.length < MIN_BOITES ? cartesDe(l, sans.indexOf('e') >= 0) : BE);
  aplatir(o, '', (c, x) => { if (!combos.valeurs['']) combos.cles.push(c); else if (combos.cles[v.length] !== c) throw new Error('ordre des nombres : ' + c); v.push(x); });
  combos.valeurs[l.join('') + sans] = v;
} });
const js = '// FICHIER FABRIQUÉ par tests/outils/reference-serie.js (ne pas modifier à la main) : référence officielle de « Analyser la série ».\n' +
  '// Cartes projet seulement (vertes, bleues, rouges). Comptés d’office : Base, Ère des corporations, Prélude et les 4 promos d’origine (219 cartes).\n' +
  '// TM_REFERENCE_SERIE : une seule référence (bp ; bv = + Vénus ; bc = + Colonies ; tous = + Vénus et Colonies). Pourcentages en %. badges = nombre de\n' +
  '// cartes par badge ; crans = crans de paramètres globaux posés en jouant la carte, params = par carte ; retire = ce qui est retiré aux autres ;\n' +
  '// production, gains, pose, tuiles… en % des cartes ; pvMoyen = PV fixes par carte ; pvTotal = avec l’estimation des PV « par quelque chose » ;\n' +
  '// colonies = cartes qui donnent une flotte marchande, un commerce gratuit, une colonie ; pioches = ce qui fait piocher ; boites = coût moyen par badge, prérequis Science et production nette par carte sur ' + toutesBoites.n + ' cartes (sans Ère des corporations).\n' +
  '// TM_REFERENCE_COMBOS (points 435 et 444) : les mêmes nombres pour chaque combinaison de V (Vénus), C (Colonies), T (Turmoil), D (Prélude 2) et\n' +
  '// P (Promo) ; « b » à la fin = sans le jeu de base, « e » = sans l’Ère des corporations (point 542). cles = chemin de chaque nombre, valeurs = les nombres dans le même ordre ; null = aucune carte de ce genre.\n' +
  'window.TM_REFERENCE_SERIE = ' + JSON.stringify(out, null, 1).replace(/\n\s*/g, ' ') + ';\n' +
  'window.TM_REFERENCE_COMBOS = { "cles": ' + JSON.stringify(combos.cles) + ',\n "valeurs": {\n' + Object.keys(combos.valeurs).map((k) => '  "' + k + '": ' + JSON.stringify(combos.valeurs[k])).join(',\n') + '\n } };\n';
fs.writeFileSync(path.join(__dirname, '../../equilibrage/reference-serie.js'), js);
console.log('equilibrage/reference-serie.js écrit.');
Object.keys(out).forEach((k) => console.log(k, out[k].n, JSON.stringify(out[k].cout), JSON.stringify(out[k].badges)));
// Point 708 : LUES=chemin : les cartes officielles telles que l'analyse lit une carte du site (essais de la note, tests/fichiers/cartes-officielles-lues.json).
if (process.env.LUES) fs.writeFileSync(process.env.LUES, '[\n' + CARTES.map(({ r, c }) => JSON.stringify({ boite: r.extension, origine: r.origine || undefined, titre: r['nom EN'], kind: { vert: 'automated', bleu: 'active', rouge: 'event' }[c.couleur], tags: c.tags, cout: c.cout, f: c.f,
  req: c.req, reqPar: c.reqPar, reqMoment: c.reqMoment, reqSci: c.reqSci, params: { temperature: c.j.temperature, oxygene: c.j.oxygene, ocean: c.j.ocean, venus: c.j.venus }, retire: Object.keys(c.j.retire), retireQ: c.j.retire, retireProd: c.prodAutres,
  prodRes: c.prod, prodNet: c.net, gains: Object.keys(c.j.gains), pioche: !!c.pioche, piocheAction: !!c.pi.action, piocheN: c.pi.jeu || 0, action: !!c.action, pose: c.pose.map((x) => x.replace('res_', '')), pvFixe: c.pvFixe, pvPar: c.pvPar, pvTaux: c.pvPar ? (JSON.parse(r.pvVar).each || 1) / (JSON.parse(r.pvVar).per || 1) : 0, pvK: c.pvK, pvJovien: c.pvJov,
  ville: c.j.ville > 0, speciale: c.speciale, foret: c.j.foret > 0, energieAction: c.eAct || undefined, flotte: !!c.co.flotte, commerce: !!c.co.commerce, colonie: !!c.co.colonie, parti: !!c.tu.parti, politique: !!c.tu.action, horsBareme: ['carte officielle'], textes: { req: r.req, effet: r['effet FR'] } })).join(',\n') + '\n]\n');
