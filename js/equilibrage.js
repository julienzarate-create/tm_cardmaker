(function () {
'use strict';
function S() { return (window.TMImport && window.TMImport.shared) || null; }

// ---------- Barème (voir equilibrage/bareme.md) ----------
// Valeurs FIXES en M€ pour 1 unité, validées avec Julien le 9 décembre 2026 (plus aucune fourchette).
// On calcule avec les décimales et on arrondit seulement le résultat final.
// Julien peut les modifier dans l'écran d'équilibrage : ses changements sont gardés dans ce navigateur.
var B_DEFAULT = {
  prod_megacredits: [5, 'production de M€'], prod_steel: [8, 'production d’acier'], prod_titanium: [10, 'production de titane'],
  prod_plants: [10, 'production de plantes'], prod_energy: [7, 'production d’énergie'], prod_heat: [6, 'production de chaleur'],
  megacredits: [1, 'M€'], steel: [2, 'acier'], titanium: [3, 'titane'], plants: [2.375, 'plante'], energy: [1.5, 'énergie'], heat: [1, 'chaleur'],
  // Points 816 et 817 (Julien, 2 janvier 2027) : carte piochée 4 (2 avant : vendue 1, ou gardée 3 économisés + son bénéfice) ; carte regardée
  // que l'on peut acheter 2 (nouvelle valeur : il reste 3 M€ à payer) ; badge ou type imposé 5 (2,5 avant) ; badge au choix 6 (4 avant) ;
  // échange de carte 3 (1 avant : 4 reçue − 1 jetée).
  card: [4, 'carte piochée'], card_look: [2, 'carte regardée que l’on peut acheter (Guilde des inventeurs)'],
  card_targeted: [5, 'carte piochée avec un badge ou un type imposé'], card_choice: [6, 'carte piochée avec un badge au choix (Joker)'],
  temperature: [10, 'cran de température'], oxygen: [10, 'cran d’oxygène'], venus: [10, 'cran de Vénus'], tr: [10, 'NT'],
  ocean: [14, 'tuile Océan'], greenery: [19, 'tuile Forêt'], city: [16, 'tuile Cité'], space_city: [3, 'Cité dans l’espace'],
  special_tile: [3, 'tuile spéciale'],   // point 762 : 3 M€ (4 avant), mesuré sur Grand barrage, Générateurs de champ magnétique, Zone nucléaire
  vp: [5, 'PV'],
  animal: [5, 'animal ajouté sur une autre carte'], microbe: [2, 'microbe ajouté sur une autre carte'], floater: [2, 'flotteur ajouté sur une autre carte'],
  colony: [13, 'colonie'], trade_fleet: [3, 'flotte marchande'], free_trade: [5, 'commerce gratuit'], delegate: [4, 'délégué'],
  vp_per_jovian: [15, '1 PV par badge Jovien'],
  // Session 4, points 133-134 : effets permanents mesurés sur des cartes officielles SANS prérequis (prix + 3 − reste de la carte).
  // Point 138 : acier et titane à la même valeur, celle qui colle le mieux à Alliages Avancés, Rego Plastics, Alliages de Mercure et PhoboLog.
  titanium_value: [5, 'valeur du titane +1'], steel_value: [5, 'valeur de l’acier +1'],
  discount_all: [7.5, 'réduction de 1 M€ sur toutes les cartes (Catapulte terrestre)'], discount_space: [3.5, 'réduction de 1 M€ sur les cartes Espace (Station spatiale)'],
  discount_venus: [2.5, 'réduction de 1 M€ sur les cartes Vénus (Relais vénusien)'], discount_earth: [1, 'réduction de 1 M€ sur les cartes Terre (Bureau terrien)'],
  req_adjust: [5, 'prérequis ajustés de ±2 (Technologie d’adaptation)'], sp_bonus: [4, '+3 M€ après chaque projet standard (Technologie standard)'],
  // Session 5, point 139 (validé par Julien le 11 décembre) : éléments qui n'avaient pas de valeur. Ressources ajoutées sur une AUTRE carte.
  res_science: [4, 'ressource Science sur une autre carte (Applied Science : 6 pour 23)'], asteroid: [2, 'astéroïde sur une autre carte (Rotator Impacts : 10 − 6 en 2 actions)'],
  fighter: [5, 'chasseur (Security Fleet : 1 PV)'], hydroelectric: [5, 'ressource hydroélectrique (1 PV)'], graphene: [4, 'graphène (Carbon Nanosystems : 4 M€)'],
  disease: [4, 'maladie (Hospitals)'], wild_res: [3, 'ressource standard au choix (le titane)'], data: [3, 'donnée (aucune carte officielle)'],
  ore: [3, 'minerai (aucune carte officielle)'], radiation: [3, 'radiation (aucune carte officielle)'], cathedral: [5, 'Cathédrale (aucune carte officielle)'],
  prelude_card: [23, 'carte Prélude jouée'], corp_card: [65, 'carte Corporation jouée (Merger : 23 + 42)'],
  colony_track: [2.75, 'cran sur toutes les pistes de colonie (Early Colonization)'], any_tile: [3, 'tuile au choix (comme une tuile spéciale)'],
  milestone: [8, 'Objectif'], award: [20, 'Récompense'], card_swap: [3, 'échange de carte']
};
var TAGS = ['building', 'space', 'science', 'power', 'earth', 'jovian', 'venus', 'plant', 'microbe', 'animal', 'city', 'event', 'wild', 'moon', 'mars', 'clone', 'crime'];
var TAG_FR = { building: 'Construction', space: 'Espace', science: 'Science', power: 'Énergie', earth: 'Terre', jovian: 'Jovien', venus: 'Vénus',
  plant: 'Plante', microbe: 'Microbe', animal: 'Animal', city: 'Cité', event: 'Événement', wild: 'Joker', moon: 'Lune', mars: 'Mars', clone: 'Clone', crime: 'Crime' };
var TAG_DEFAULT = { science: [5, 'badge Science'], jovian: [2, 'badge Jovien'], wild: [7, 'badge Joker'], event: [0, 'badge Événement'], other: [1, 'autre badge'] };
// Réduction selon le prérequis, validée avec Julien le 9 décembre 2026. Elle s'applique à toute la carte SAUF ses PV.
// - Pistes (température, océans, oxygène, Vénus, NT, cités, colonies) : coefficient × avancement du prérequis sur sa piste
//   (0 % = début de partie, 100 % = fin). Coefficients mesurés sur les cartes officielles (partie hors PV).
// - Badges : selon le nombre de cartes à jouer pour les avoir (nombre demandé ÷ part des cartes qui portent ce badge).
// - Prérequis maximum, autre : pourcentage fixe.
// - Point 294 (Julien, 18 décembre 2026) : parti au pouvoir = MONTANT FIXE en M€ (4 M€, la médiane des cartes officielles
//   Turmoil et Prélude 2 mesurées : 2 à 5 M€), jamais plus de 5 M€ (le prix d'un délégué). Avant : 31 % de la valeur.
var REQ_DEFAULT = { none: [0, 'aucun'],
  temperature_min: [0.66, 'température minimum : coefficient'], ocean_min: [0.80, 'océans minimum : coefficient'],
  oxygen_min: [0.50, 'oxygène minimum : coefficient'], venus_min: [0.40, 'Vénus minimum : coefficient'],
  tr_min: [0.66, 'NT minimum : coefficient'], cities_own_min: [0.66, 'tes cités : coefficient'], cities_all_min: [0.66, 'cités en jeu : coefficient'],
  colonies_own_min: [0.66, 'tes colonies : coefficient'], colonies_all_min: [0.66, 'colonies en jeu : coefficient'],
  tag_min: [0, 'badges minimum'], party: [4, 'parti Turmoil au pouvoir : montant fixe (M€)'], other_min: [0.20, 'autre prérequis minimum (fixe)'],
  // Point 141 : Diversity Support (9 types, coût 1 + 3 pour 1 NT) = 60 % ; en dégradé selon le nombre de types demandés.
  types_min: [0.60, 'types de ressources différents : décote à 9 types (en dégradé)'],
  max: [0.20, 'prérequis maximum, à jouer tôt (fixe)'] };
// Piste de chaque prérequis : [début de partie, fin de partie, unité].
var TRACK = { temperature_min: [-30, 8, '°C'], ocean_min: [0, 9, 'océan(s)'], oxygen_min: [0, 14, '% d’oxygène'], venus_min: [0, 30, '% de Vénus'],
  tr_min: [20, 45, 'NT'], cities_own_min: [0, 4, 'cité(s) à toi'], cities_all_min: [0, 12, 'cité(s) en jeu'],
  colonies_own_min: [0, 3, 'colonie(s) à toi'], colonies_all_min: [0, 10, 'colonie(s) en jeu'] };
// Badges demandés : réduction selon le nombre de cartes à jouer pour les obtenir.
// Session 5, point 172 (validé par Julien) : règle continue, le prix bouge à chaque badge en plus (jusqu'au plafond).
// décote = min(60 %, 10 % + 1,15 % × cartes à jouer) ; cartes à jouer = badges demandés ÷ part des cartes qui portent ce badge.
var TAGREQ_DEFAULT = { base: [0.10, 'badges : décote de départ'], perCard: [0.0115, 'badges : décote par carte à jouer'], cap: [0.60, 'badges : décote maximum'] };
// Part des cartes officielles (toutes extensions) qui portent chaque badge.
var TAG_SHARE = { building: 0.23, space: 0.212, science: 0.137, earth: 0.104, power: 0.082, plant: 0.076, venus: 0.072, moon: 0.071, city: 0.064,
  jovian: 0.047, crime: 0.047, microbe: 0.046, mars: 0.046, animal: 0.033, wild: 0.02, clone: 0.02, event: 0.2 };
// Réduction des grosses cartes, selon le coût.
var BIG_DEFAULT = { b10: [0.05, 'coût de 10 à 19 M€'], b20: [0.10, 'coût de 20 à 29 M€'], b30: [0.12, 'coût de 30 M€ et plus'] };
// Point 169 : rentabilité des cartes à action officielles (12 sans prérequis : 2 à 6 utilisations, médiane 4 ; 5 avec prérequis : médiane 3).
var USES_LO = 2, USES_HI = 6;
// Lot B, point 60 (Julien, 13 décembre 2026) : Préludes. Fourchette 18 à 28 M€ (mesurée sur les 45 Préludes officiels avec
// un PV à 2,5 M€), valeur visée 23 (médiane). Sur un Prélude, un PV vaut 2,5 M€ ; un NT ou un cran de paramètre global aussi
// contient un PV (10 = revenu 5 + PV 5) : il vaut donc 7,5 M€.
var PRELUDE_MIN = 18, PRELUDE_MAX = 28, PRELUDE_VP = 2.5;
var PRELUDE_TR_KEYS = { tr: 1, temperature: 1, oxygen: 1, venus: 1, ocean: 1, greenery: 1 };
var TARGET_DEFAULT = { uses: [4, 'carte à action : rentable au bout de… utilisations'], usesReq: [3, 'carte à action avec prérequis : rentable au bout de… utilisations'], prelude: [23, 'Prélude : valeur visée (M€)'], corporation: [65, 'corporation : valeur visée (M€), tout compris'] };
var B, TAG_V, REQ, BIG, TARGET, TAGREQ;
function cloneTable(t) { var o = {}; Object.keys(t).forEach(function (k) { o[k] = t[k].slice(); }); return o; }
function loadBareme() {
  B = cloneTable(B_DEFAULT); TAG_V = cloneTable(TAG_DEFAULT); REQ = cloneTable(REQ_DEFAULT); BIG = cloneTable(BIG_DEFAULT); TARGET = cloneTable(TARGET_DEFAULT); TAGREQ = cloneTable(TAGREQ_DEFAULT);
  var o = {}, groups = { B: B, TAG: TAG_V, REQ: REQ, TAGREQ: TAGREQ, BIG: BIG, TARGET: TARGET };
  Object.keys(groups).forEach(function (g) {
    var src = o[g] || {};
    Object.keys(src).forEach(function (k) { if (groups[g][k] && typeof src[k] === 'number' && isFinite(src[k])) groups[g][k][0] = src[k]; });
  });
}
loadBareme();
// Point 203 (habillage 17, validé par Julien le 21 décembre) : sur une carte ROUGE (événement), le badge ne sert que pendant
// le tour de pose : badge Science = 1 M€, tous les autres badges = 0 M€ (valeurs fixes, pas de ligne explicative).
// Cartes vertes et bleues : inchangées (barème TAG_V, mode expert compris).
var TAG_ROUGE = { science: 1 };
function tagValue(t, rouge) {
  if (rouge) return TAG_ROUGE[t] || 0;
  var o = expertValeur('tag:' + t); return o !== null ? o : (TAG_V[t] || TAG_V.other)[0];
}
// Point 7 (habillage, 19 décembre) : « Mode expert » de l'onglet Équilibrage, désactivé par défaut. Activé, la valeur de
// chaque élément (une unité) et de chaque badge se règle à la main ; ces valeurs sont gardées dans ce navigateur (jamais
// dans le RAW) et ne comptent que tant que le mode expert est activé : désactivé, le barème officiel revient.
var LS_EXPERT = 'tm_eq_expert', LS_UNITES = 'tm_eq_unites_perso';
function expertActif() { return lsGet(LS_EXPERT) === '1'; }
function expertStore() { try { var o = JSON.parse(lsGet(LS_UNITES) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
function expertValeur(k) { if (!expertActif()) return null; var v = expertStore()[k]; return typeof v === 'number' && isFinite(v) ? v : null; }
function expertSet(k, v) { var o = expertStore(); if (v === null) delete o[k]; else o[k] = Math.max(-50, Math.min(50, Math.round(v * 2) / 2)); lsSet(LS_UNITES, JSON.stringify(o)); }
function baremeUnite(key) { var o = expertValeur(key); return o !== null ? o : B[key][0]; }
// Réduction due au prérequis (fraction, appliquée à la partie hors PV) et son explication.
function reqReduction(q) {
  var k = q.kind;
  if (!REQ[k] || k === 'none') return { rate: 0, detail: '' };
  if (TRACK[k]) {
    var t = TRACK[k], amt = finite(q.amount);
    if (amt === null) return { rate: REQ[k][0] * 0.5, detail: 'quantité non lue, avancement compté à 50 % × coefficient ' + pct(REQ[k][0]) };
    var prog = Math.max(0, Math.min(1, (amt - t[0]) / (t[1] - t[0])));
    return { rate: REQ[k][0] * prog, detail: fr(amt) + ' ' + t[2] + ' : avancement ' + pct(prog) + ' (piste de ' + t[0] + ' à ' + t[1] + ') × coefficient ' + pct(REQ[k][0]) };
  }
  if (k === 'types_min') {
    var nt = finite(q.amount); if (nt === null) nt = 9;
    var rt = REQ.types_min[0] * Math.max(0, Math.min(1, nt / 9));
    return { rate: rt, detail: nt + ' types de ressources : ' + pct(REQ.types_min[0]) + ' × ' + nt + '/9' };
  }
  if (k === 'tag_min') {
    var n = finite(q.amount) || 1, share = TAG_SHARE[q.tag] || 0.05, cards = n / share;
    var rate = Math.min(TAGREQ.cap[0], TAGREQ.base[0] + TAGREQ.perCard[0] * cards);
    // Session 6, point 196 : on montre la part des cartes qui portent ce badge (en %), pas le nombre de cartes à jouer.
    return { rate: rate, detail: plural(n, 'badge') + ' ' + (TAG_FR[q.tag] || '') + ' : environ ' + Math.round(share * 100) + ' % des cartes ont ce badge (1 sur ' + Math.max(1, Math.round(1 / share)) + ')' + (rate >= TAGREQ.cap[0] ? ' (décote maximum)' : '') };
  }
  if (k === 'party') { var fx = Math.max(0, Math.min(PARTY_CAP, REQ.party[0])); return { rate: 0, fixed: fx, detail: 'montant fixe : ' + fr(fx) + ' M€ (un délégué coûte ' + PARTY_CAP + ' M€ au plus)' }; }
  return { rate: REQ[k][0], detail: 'réduction fixe' };
}
var PARTY_CAP = 5;
// Point 294 : part fixe (M€) d'une décote de prérequis, jamais plus que la valeur sur laquelle elle s'applique.
function reqFixed(rq, base) { return rq && rq.fixed ? Math.max(0, Math.min(rq.fixed, base)) : 0; }
// Session 5, point 173 : prérequis plus durs que toutes les cartes officielles (extensions en boîte).
var REQ_LIMITS = {
  tag: { science: [7, 'Technologie Anti-Gravité'], earth: [4, 'Nation partenaire'], power: [3, 'Bouclier Magnétique'], venus: [3, 'Envoyés de Vénus'], jovian: [2, 'Essaim de Météorites'] },
  min: { temperature_min: [4, 'Agriculture', '°C'], ocean_min: [8, 'Pingouins', 'tuiles Océan'], oxygen_min: [13, 'Oiseaux', '% d’oxygène'], venus_min: [18, 'Animaux Vénusiens', '% de Vénus'],
    tr_min: [25, 'Contrat de Terraformation', 'NT'], cities_own_min: [4, 'Néo Pays-Bas', 'cités'], cities_all_min: [4, 'Néo Pays-Bas', 'cités'],
    colonies_own_min: [1, 'Spatioport', 'colonies'], colonies_all_min: [1, 'Spatioport', 'colonies'], types_min: [9, 'Support de la Diversité', 'types de ressources'] },
  max: { temperature: [-20, 'Psychrophiles', '°C'], oxygen: [4, 'Ordre hermétique de Mars', '% d’oxygène'], ocean: [3, 'Joints Anti-Poussière', 'tuiles Océan'],
    venus: [10, 'Astéroïde Inducteur de Spin', '% de Vénus'], colony: [1, 'Colonie Pionnière', 'colonies'] }
};
var HARD = ' Cette carte sera très difficile à jouer.';
function reqAlert(q) {
  if (!q || q.kind === 'none') return null;
  var a = finite(q.amount), L;
  if (a === null) return null;
  if (q.kind === 'tag_min') {
    var tn = TAG_FR[q.tag] || q.tag || '';
    L = REQ_LIMITS.tag[q.tag];
    if (L) return a > L[0] ? 'Prérequis hors des cartes officielles : ' + plural(a, 'badge') + ' ' + tn + ' demandés, le maximum officiel est ' + L[0] + ' (' + L[1] + ').' + HARD : null;
    // Badge qu'aucune carte officielle ne demande : on compare au plus dur officiel (7 badges Science ≈ 51 cartes à jouer).
    var cards = a / (TAG_SHARE[q.tag] || 0.05), hard = 7 / TAG_SHARE.science;
    return cards > hard ? 'Prérequis hors des cartes officielles : aucune carte officielle ne demande de badges ' + tn + ', et ' + plural(a, 'badge') + ' = environ ' + Math.round(cards) +
      ' cartes à jouer, plus que la carte officielle la plus exigeante (7 badges Science, Technologie Anti-Gravité).' + HARD : null;
  }
  if (q.kind === 'max') {
    L = REQ_LIMITS.max[q.param];
    return L && a < L[0] ? 'Prérequis hors des cartes officielles : maximum ' + a + ' ' + L[2] + ' demandé, le plus strict officiel est ' + L[0] + ' ' + L[2] + ' (' + L[1] + ').' + HARD : null;
  }
  L = REQ_LIMITS.min[q.kind];
  return L && a > L[0] ? 'Prérequis hors des cartes officielles : ' + (q.kind === 'temperature_min' && a > 0 ? '+' : '') + a + ' ' + L[2] + ' demandés, le maximum officiel est ' + (q.kind === 'temperature_min' ? '+' : '') + L[0] + ' ' + L[2] + ' (' + L[1] + ').' + HARD : null;
}
// Point 188 (habillage 13) : la ligne « Grosse carte » des Réductions porte le nom de sa tranche (« Carte à 10-19 M€ »).
function bigTierName(k) {
  return { b10: 'Carte à 10-19 M€', b20: 'Carte à 20-29 M€', b30: 'Carte à 30 M€ et plus' }[k] || 'Carte chère';
}
function bigTier(cost) { return cost < 10 ? '' : cost < 20 ? 'b10' : cost < 30 ? 'b20' : 'b30'; }
// Point 92 : fourchette des corporations officielles (étude du 14 décembre 2026 : 10 % à 90 % = 57 à 74, médiane 68).
var CORP_MIN = 57, CORP_MAX = 74;
var KIND_FR = { automated: 'carte verte (automatique)', event: 'carte rouge (événement)', active: 'carte bleue (action ou effet)', prelude: 'Prélude', corporation: 'corporation' };

function num(v) { return Math.round(v * 100) / 100; }
function fr(v) { return String(num(v)).replace('.', ','); }
function pct(f) { return fr(f * 100) + ' %'; }
function plural(n, w) { return n + ' ' + w + (n > 1 ? 's' : ''); }
function fmtSigned(v) { v = num(v); return (v > 0 ? '+' : '') + fr(v); }

// ---------- Demande à Claude ----------
function nullableNum() { return { anyOf: [{ type: 'number' }, { type: 'null' }] }; }
function buildSchema() {
  return {
    type: 'object', additionalProperties: false,
    required: ['cardFound', 'name', 'kind', 'cost', 'tags', 'items', 'requirement', 'scaling', 'engine', 'synthese', 'clarity', 'proposals'],
    properties: {
      cardFound: { type: 'boolean' },
      name: { type: 'string' },
      kind: { type: 'string', enum: Object.keys(KIND_FR) },
      cost: nullableNum(),
      tags: { type: 'array', items: { type: 'string', enum: TAGS } },
      items: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['key', 'qty', 'label', 'estimate'],
        properties: { key: { type: 'string', enum: Object.keys(B_DEFAULT).concat(['other']) }, qty: { type: 'number' }, label: { type: 'string' },
          estimate: nullableNum() } } },
      requirement: { type: 'object', additionalProperties: false, required: ['kind', 'label', 'amount', 'tag'],
        properties: { kind: { type: 'string', enum: Object.keys(REQ_DEFAULT) }, label: { type: 'string' }, amount: nullableNum(),
          tag: { anyOf: [{ type: 'string', enum: TAGS }, { type: 'null' }] } } },
      scaling: { anyOf: [{ type: 'null' }, { type: 'object', additionalProperties: false, required: ['label', 'unit', 'perUnit', 'count'],
        properties: { label: { type: 'string' }, unit: { type: 'string' }, perUnit: { type: 'number' }, count: { type: 'number' } } }] },
      engine: { anyOf: [{ type: 'null' }, { type: 'object', additionalProperties: false,
        required: ['kind', 'label', 'gain', 'uses', 'confident', 'reasoning', 'keys'],
        properties: { kind: { type: 'string', enum: ['action', 'effect', 'resource_vp', 'discount'] }, label: { type: 'string' },
          keys: { type: 'array', items: { type: 'string', enum: Object.keys(B_DEFAULT) } },
          gain: { type: 'number' }, uses: { type: 'number' }, confident: { type: 'boolean' }, reasoning: { type: 'string' } } }] },
      // Points 166 à 168 (15 décembre) : avis synthétique en 4 sections (js/avis-synthese.js). Les anciens champs (explanation,
      // expert, composition) ne sont plus demandés ; ils restent lisibles dans les anciennes analyses de l'historique.
      synthese: window.TMSynthese ? TMSynthese.schema() : { type: 'object', additionalProperties: false, required: [], properties: {} },
      // Point 492 : l'Iconographie n'est pas demandée d'office (bouton : js/avis-demande.js). Point 556 : la clarté du texte l'est de nouveau.
      clarity: TMClarte.schemaAvis(),
      // Point 159 : chaque proposition porte une action que le site sait faire.
      proposals: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['label', 'why', 'newCost', 'action'],
        properties: { label: { type: 'string' }, why: { type: 'string' }, newCost: nullableNum(),
          action: { type: 'object', additionalProperties: false, required: ['type', 'target', 'newKey', 'delta'],
            properties: { type: { type: 'string', enum: ['cost', 'remove', 'replace', 'quantity', 'add', 'none'] }, target: { type: 'string' }, newKey: { type: 'string' }, delta: nullableNum() } } } } }
    }
  };
}
function iconKeys() {
  var list = (typeof blockList !== 'undefined' ? blockList : []).filter(function (b) { return b && !b.hidden && !b.noMenu && /^(resources|tiles|misc|globalparameters)$/.test(b.putUnder) && b.fr; });
  return list.map(function (b) { return b.putUnder + '/' + b.src + ' (' + b.fr + ')'; }).join(', ');
}
function buildSystemPrompt() {
  var table = Object.keys(B).map(function (k) { return '- ' + k + ' : ' + fr(B[k][0]) + ' M€ (' + B[k][1] + ')'; }).join('\n');
  var REQ_HELP = { none: 'aucun prérequis', temperature_min: 'température minimum (amount = °C, ex. -10)', ocean_min: 'océans minimum (amount = nombre)',
    oxygen_min: 'oxygène minimum (amount = %)', venus_min: 'Vénus minimum (amount = %)', tr_min: 'NT minimum (amount = NT)',
    cities_own_min: 'nombre de cités À TOI (amount)', cities_all_min: 'nombre de cités EN JEU, tous joueurs (amount)',
    colonies_own_min: 'nombre de colonies À TOI (amount)', colonies_all_min: 'nombre de colonies EN JEU, tous joueurs (amount)',
    tag_min: 'badges minimum (amount = nombre de badges, tag = type de badge)', party: 'parti Turmoil au pouvoir ou délégués (amount = null)',
    other_min: 'autre prérequis minimum (amount = la quantité si elle existe)', types_min: 'nombre minimum de TYPES de ressources différents (amount = nombre de types)', max: 'n’importe quel prérequis MAXIMUM, à jouer tôt (amount = null)' };
  var reqs = Object.keys(REQ_HELP).map(function (k) { return '- ' + k + ' : ' + REQ_HELP[k]; }).join('\n');
  var tMid = TARGET.uses[0];
  return [
    'Tu es un expert de l’équilibrage des cartes du jeu Terraforming Mars (toutes extensions). On te montre une carte (souvent fan-made).',
    'On peut aussi te donner la liste des calques d’une carte en cours de création (textes et icônes du site, avec leur position) : sers-t’en pour lire la carte, même sans image. Les noms d’icônes indiquent le type (tags/… = badge, resources/… = ressource, requisites/… = case de prérequis, VPs/… = PV, productionboxes/… = cadre de production).',
    'Ta tâche : lire la carte et la décrire avec le barème ci-dessous. Le site fait lui-même le calcul final : sois précis sur les éléments et les quantités.',
    'Toutes les valeurs sont FIXES : ne donne jamais de fourchette. Calcule avec les décimales.',
    '',
    'BARÈME (valeur fixe en M€ pour 1 unité, clé à utiliser dans "items") :',
    table,
    'Badges : Science ' + fr(TAG_V.science[0]) + ', Jovien ' + fr(TAG_V.jovian[0]) + ', Joker ' + fr(TAG_V.wild[0]) + ', Événement ' + fr(TAG_V.event[0]) + ', autres badges ' + fr(TAG_V.other[0]) + '. Sur une carte rouge (événement), les badges ne servent que pendant le tour de pose : badge Science ' + fr(TAG_ROUGE.science) + ', tous les autres badges 0.',
    '',
    'RÈGLES',
    '1. "items" = uniquement les effets immédiats de la carte (quand on la joue) : productions, ressources, crans de paramètres, NT, tuiles, PV fixes, ressources ajoutées sur une AUTRE carte, colonies, délégués… qty négative pour une perte (ex. -2 energy). Un effet qui retire des ressources à un adversaire ne compte pas.',
    '   EFFETS PERMANENTS À VALEUR FIXE : mets-les dans "items" (jamais dans "engine"), qty = ampleur de l’effet : titanium_value (« chaque titane vaut 1 M€ de plus » = qty 1, +2 = qty 2), steel_value (idem pour l’acier), discount_all (« vos cartes coûtent N M€ de moins » = qty N), discount_space / discount_venus / discount_earth (réduction de N M€ sur les cartes de ce badge = qty N), req_adjust (« prérequis ajustés de ±2 » = qty 1, ±4 = qty 2), sp_bonus (« gagnez 3 M€ après chaque projet standard » = qty 1). Si la carte n’a pas d’autre action ou effet, "engine" = null.',
    '   CARTES PIOCHÉES : card = pioche normale ; card_targeted = cartes révélées jusqu’à en avoir N avec un badge ou un type imposé (« 2 cartes avec un badge Espace », « 2 cartes Événement ») ; card_choice = même chose mais le joueur choisit le badge ; card_look = carte regardée (ou révélée) que le joueur peut ensuite ACHETER en payant son prix d’achat (« Regardez la première carte de la pioche : achetez-la ou défaussez-la », Guilde des inventeurs, Réseau professionnel) : ce n’est pas une pioche gratuite.',
    '   Une tuile Océan ou Forêt inclut déjà son cran de paramètre et son NT : ne les ajoute pas en plus. Les PV fixes de la carte vont dans la clé vp.',
    '   LIS AUSSI TOUS LES TEXTES de la carte (description, texte d’action ou d’effet) : un effet écrit qui n’a pas d’icône (« vous payez 1 M€ de moins… », « chaque titane vaut… », etc.) compte aussi. Ne compte jamais deux fois un effet montré à la fois en icône et en texte.',
    '   Ressource ajoutée sur une AUTRE carte : clés animal, microbe, floater (valeur du meilleur usage officiel). Pour une autre ressource ajoutée ailleurs, utilise "other".',
    '   Si un élément n’existe pas dans le barème, utilise key "other", qty 1, et "estimate" = ta valeur fixe en M€ pour l’élément entier. Sinon estimate = null.',
    '   label = libellé court en français (vocabulaire officiel : badge, NT, M€, tuile Forêt, tuile Cité, production).',
    '2. "requirement" : choisis la catégorie du prérequis parmi la liste ci-dessous, avec "amount" (la quantité demandée) et "tag" (le type de badge pour tag_min, sinon null) :',
    reqs,
    '   S’il y a plusieurs prérequis, prends le plus contraignant.',
    '2 bis. "scaling" (sinon null) : si la carte donne quelque chose selon un compte (ex. « +1 production de M€ par badge Terre », « 1 M€ par cité en jeu »), ne le mets PAS dans "items". Mets ici : label, unit (ce qu’on compte, au pluriel, ex. « badges Terre »), perUnit = valeur en M€ pour 1 unité comptée (avec le barème, ex. 1 production de M€ = 5), count = ton estimation réaliste du compte au moment de jouer la carte. L’utilisateur pourra changer ce compte avec un curseur.',
    '3. "engine" (null si la carte n’a ni action, ni effet permanent, ni PV par ressource) :',
    '   - "gain" = gain NET en M€ par utilisation (valeur gagnée moins ce qu’on paie pour l’utiliser), calculé avec le barème. Une seule valeur.',
    '   - Ressource qui reste sur cette carte et donne des PV : 1 ressource = ' + fr(B.vp[0]) + ' ÷ (nombre de ressources pour 1 PV). Ex. 1 PV par animal : 1 animal = ' + fr(B.vp[0]) + ' M€ ; 1 PV pour 3 microbes : 1 microbe = ' + fr(B.vp[0] / 3) + ' M€. Ces PV ne sont pas comptés une deuxième fois dans "items".',
    '   - Ressource qui reste sur cette carte et sert à autre chose (cycle) : calcule le cycle complet et divise par le nombre d’actions du cycle. Ex. « ajoutez 1 microbe » ou « retirez 3 microbes : +1 cran de température » = 4 actions pour 10 M€, donc gain = 2,5 par utilisation. Ex. « payez 6 M€ pour 1 astéroïde » ou « retirez 1 astéroïde : 1 NT » = 2 actions pour 10 - 6 = 4, donc gain = 2 par utilisation.',
    '   - "keys" = clés du barème de ce que l’action ou l’effet RAPPORTE (ex. « 8 M€ → 1 tuile Océan » : ["ocean"] ; « 3 énergies → 1 cran d’oxygène » : ["oxygen"]). Sert à trouver les cartes officielles proches.',
    '   - "confident" = false si l’action ou l’effet est technique et que tu n’es pas sûr de sa valeur : le site montrera alors à l’utilisateur la valeur que l’effet devrait avoir pour que la carte soit équilibrée, et lui demandera si elle est cohérente.',
    '   - "uses" = ton estimation du nombre réaliste d’utilisations dans la partie (un seul nombre entier). Une partie dure environ 10 générations ; une carte à action se joue au tour 1 à 3, donc environ 8 utilisations, moins si le plateau la limite (9 océans pour toute la table, plafonds de température et d’oxygène) ou si le prérequis oblige à la jouer tard. Pour un effet déclenché, compte le nombre de déclenchements attendus. L’utilisateur peut ensuite changer ce nombre avec un curseur.',
    '   - Pour une corporation, l’effet ou l’action de la corporation va ici. "cost" = M€ de départ, "items" = ressources et productions de départ.',
    '4. "cost" = coût imprimé (null pour un Prélude).',
    '',
    'CALCUL QUE FERA LE SITE (pour que tes propositions soient cohérentes)',
    '- Carte verte ou rouge : coût conseillé = (PV + reste de la valeur × (1 - réduction du prérequis)) × (1 - réduction grosse carte) - 3 (achat de la carte), arrondi à la fin. La réduction du prérequis ne s’applique pas aux PV.',
    '  Réduction des grosses cartes : ' + pct(BIG.b10[0]) + ' de 10 à 19 M€, ' + pct(BIG.b20[0]) + ' de 20 à 29 M€, ' + pct(BIG.b30[0]) + ' à 30 M€ et plus.',
    '  Réduction du prérequis : coefficient × avancement du prérequis sur sa piste (ex. température : ' + pct(REQ.temperature_min[0]) + ' × avancement entre -30 °C et +8 °C ; océans : ' + pct(REQ.ocean_min[0]) + ' × avancement de 0 à 9). Badges : ' + pct(TAGREQ.base[0]) + ' + ' + pct(TAGREQ.perCard[0]) + ' par carte à jouer pour les avoir (nombre demandé ÷ part des cartes qui portent ce badge), au plus ' + pct(TAGREQ.cap[0]) + '. Maximum : ' + pct(REQ.max[0]) + '. Parti au pouvoir (Turmoil) : montant fixe de ' + fr(REQ.party[0]) + ' M€ (jamais plus de ' + PARTY_CAP + ' M€, le prix d’un délégué), pas un pourcentage.',
    '- Carte bleue avec action ou effet : « rentable au bout de X utilisations » = (coût + 3 - valeur immédiate) ÷ gain par utilisation. Cible : ' + tMid + ' utilisations sans prérequis, ' + fr(TARGET.usesReq[0]) + ' avec un prérequis (la décote du prérequis ne touche que la partie immédiate hors PV, jamais l’action). Les cartes officielles sont rentables entre 2 et 6 utilisations. Référence officielle : Pompage de l’Aquifère (coût 18, 8 M€ → 1 tuile Océan) = 4 utilisations.',
    '- Prélude : valeur totale visée ' + fr(TARGET.prelude[0]) + ' M€ (Préludes officiels entre ' + PRELUDE_MIN + ' et ' + PRELUDE_MAX + ' M€ ; en dehors, le Prélude est beaucoup trop faible ou trop fort). Sur un Prélude, 1 PV vaut ' + fr(PRELUDE_VP) + ' M€, y compris la part PV d’un NT ou d’un cran de paramètre global (NT ou cran : ' + fr(B.tr[0] - B.vp[0] + PRELUDE_VP) + ' M€). Effet ou action d’un Prélude : gain × ' + 8 + ' utilisations.',
    '- Corporation : tout compris (M€ de départ, ressources, productions, badges, effet ou action = gain × ' + 8 + ' utilisations) ≈ ' + fr(TARGET.corporation[0]) + ' M€.',
    '',
    'TON RÔLE DANS L’AFFICHAGE : le créateur voit déjà, sur le site, le calcul du barème (verdict, valeur, prix réel, écart, lignes de valeur, cartes officielles proches). Ton texte est un AVIS EXTÉRIEUR CRITIQUE, pas une redite : ne répète jamais ces chiffres ni ces lignes, sauf pour dire en quoi tu n’es pas d’accord.',
    '',
    'TON AVIS : écris comme un des meilleurs joueurs de Terraforming Mars qui relit la carte d’un autre auteur : concret, chiffré, sans phrases vides.',
    'Ce que savent les joueurs experts (forums BoardGameGeek et Reddit, guides de stratégie, analyses chiffrées des joueurs compétitifs) :',
    '- Une partie dure 8 à 12 générations (plus longue à 2 joueurs, plus courte à 4-5 ; plus courte avec beaucoup de terraformation directe). Une production rapporte une fois par génération restante : jouée en génération 1-2 elle rend 8 à 10 fois, en génération 7 elle ne rend presque plus rien. Les productions et les moteurs (actions, réductions, ressources sur carte) sont des cartes de début de partie ; les PV, les tuiles et la terraformation directe (NT, paramètres) gardent leur valeur jusqu’à la fin.',
    '- Le tempo compte : un gros coût en début de partie retarde tout le reste (moins de cartes achetées, moins de projets). Une carte chère et lente à rentabiliser est souvent « surévaluée ». La comparaison de base est toujours l’alternative simple : un projet standard (cité, forêt, océan, température) ou une carte de production simple (ex. 3 productions de M€ pour 10 M€).',
    '- Les prérequis réduisent la fenêtre de jeu : un prérequis minimum élevé repousse la carte en fin de partie (quand la production ne vaut plus grand-chose), un prérequis maximum oblige à la jouer tôt ou jamais. Une carte qui doit être jouée tôt mais coûte cher en tempo est piégeuse.',
    '- Les badges ont une valeur de synergie (Science pour les prérequis et les pioches, Jovien pour les PV par badge Jovien, Terre/Espace pour les réductions, Construction/Espace payables en acier/titane). Une carte sans badge perd ces synergies ; un badge Événement disparaît (pas de synergie durable) : sur une carte rouge, tous ses badges ne valent presque rien (Science ' + fr(TAG_ROUGE.science) + ' M€, autres 0).',
    '- Les ressources sur carte (animaux, microbes, flotteurs) ne valent que si on peut en ajouter souvent : une carte « 1 PV par animal » sans moyen d’ajouter des animaux est faible. Les cibles comptent (avoir une carte qui accueille les ressources).',
    '- Les pistes partagées s’épuisent : 9 océans pour toute la table, plafonds de température, d’oxygène et de Vénus. Un effet qui dépend d’un paramètre presque fini perd sa valeur ; être le premier à les prendre vaut cher.',
    '- Variance : une carte a une forte variance quand sa valeur dépend beaucoup de la situation (badges déjà posés, combos, nombre de joueurs, moment). Les experts la jugent souvent « nulle en général mais excellente dans tel cas » : donne ce cas précis avec un exemple chiffré.',
    '- Les effets sur les adversaires (retirer des plantes, des ressources) comptent peu dans l’équilibrage mais peuvent compter à 2 joueurs.',
    '',
    window.TMSynthese ? TMSynthese.consigne() : '',
    '',
    TMClarte.consigneAvis(),
    '',
    '"proposals" : 2 ou 3 ajustements concrets pour qu’elle soit équilibrée ou plus intéressante. Change une seule chose par proposition. Très court : label = 4 à 10 mots, why = une ligne de 12 mots au plus. newCost = nouveau coût si la proposition change le coût, sinon null. Si la carte est déjà équilibrée, propose de petites variantes et dis-le.',
    '   "action" : ce que le site doit faire sur la carte quand l’utilisateur coche la proposition (il peut en appliquer plusieurs et les annuler). Préfère toujours une proposition que le site sait faire. type = "cost" (changer le coût : newCost rempli), "remove" (retirer une icône), "replace" (remplacer une icône par une autre), "quantity" (changer le nombre d’une icône : delta = +1, -1, +2…), "add" (AJOUTER une icône ou un badge absent de la carte : newKey = sa clé, delta = combien, ex. un badge Construction = tags/building, delta 1), ou "none" (idée qui ne se fait pas d’un clic, ex. changer le prérequis ou un texte).',
    '   target = clé de l’icône concernée telle qu’elle apparaît dans la liste des calques (« Icône dossier/image », ex. tiles/city), sinon "". newKey = clé de la nouvelle icône pour "replace" ou "add" (choisie dans la liste ci-dessous), sinon "". delta = null sauf pour "quantity" et "add".',
    '   Clés d’icônes possibles : ' + iconKeys() + '. Badges : ' + TAGS.map(function (t) { return 'tags/' + t; }).join(', ') + '.',
    'Si l’image ne montre pas de carte Terraforming Mars, cardFound = false.'
  ].join('\n');
}

var st = { abort: null, result: null, calc: null, preview: null, uses: null, count: null, fromCurrent: false, applied: {}, busy: false, sig: null, sigOk: null, when: 0 };
// Session 5, points 165, 166 et 169 : l'analyse de Claude tourne en arrière-plan (on continue à modifier la carte),
// la dernière analyse reste gardée (rouvrir la fenêtre ne repaie pas), et on signale quand la carte a changé depuis.
function cardSig() { try { return hasCardInProgress() ? TE().jeuSig() : ''; } catch (e) { return ''; } }
function memeCarte(sig) { try { return hasCardInProgress() ? TE().memeJeu(sig, currentCardText) : !sig; } catch (e) { return false; } }
// La carte a-t-elle changé depuis l'analyse ? (texte de Claude périmé, y compris après « Appliquer »)
// Point 182 (habillage 13) : un avis est rattaché à SA carte (fiche de « Mes cartes ») : sur une autre carte, on ne le revoit
// pas (un seul bouton « Avis Claude », qui lance un avis sur la carte affichée). En revenant sur la carte, il se rouvre.
function carteId() { try { return window.TMCartes && TMCartes.courante ? (TMCartes.courante() || '') : ''; } catch (e) { return ''; } }
function autreCarte() { return !!(st.result && st.fromCurrent && (st.carte || '') !== carteId()); }
function isStale() { return !!(st.result && st.fromCurrent && st.sig !== null && !memeCarte(st.sig)); }
// … et changé par l'utilisateur (pas par nos boutons « Appliquer ») : on grise alors « Appliquer ».
function changedByUser() { return !!(st.result && st.fromCurrent && st.sigOk !== null && !memeCarte(st.sigOk)); }
function overlayOpen() { var o = $('eq-overlay'); return !!o && !o.classList.contains('hidden'); }
function notify() { try { document.dispatchEvent(new CustomEvent('tm-balance-state')); } catch (e) { console.warn("[TM]", e); } }
// Aperçu affiché à gauche des critiques : copie du dessin de la carte en cours, ou l'image choisie.
function snapshotCurrent() {
  var c = $('cmcanvas'), k = Math.min(1, 720 / Math.max(c.width, c.height)), o = document.createElement('canvas');
  o.width = Math.round(c.width * k); o.height = Math.round(c.height * k);
  withCleanCanvas(function () { o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); });
  return o;
}
function showPreview() {
  var box = $('eq-preview'), lay = $('eq-layout');
  box.innerHTML = '';
  if (!st.preview) { lay.classList.add('no-prev'); return; }
  if (typeof st.preview === 'string') { var im = new Image(); im.src = st.preview; im.alt = 'Carte analysée'; box.appendChild(im); }
  else box.appendChild(st.preview);
  lay.classList.remove('no-prev');
}
function status(msg, isErr) { var el = $('eq-status'); if (!el) return; el.textContent = msg || ''; el.style.color = isErr ? '#ff8a7a' : ''; }
function showStep(name) {
  ['pick', 'busy', 'result'].forEach(function (n) { var el = $('eq-step-' + n); if (el) el.style.display = (n === name) ? '' : 'none'; });
  // Point 166 (habillage 10) : l'avis sur la carte en cours se range sur le côté : la carte reste visible et suit en direct.
  var ov = $('eq-overlay'); if (ov) ov.classList.toggle('tm-cote', name === 'result' && !!st.fromCurrent);
  $('eq-again').style.display = name === 'result' ? '' : 'none';
}
function renderStats() {
  var sh = S(), el = $('eq-stats'); if (!el || !sh) return;
  var s = sh.getStats();
  el.textContent = s.count ? (s.count + ' analyse(s) (import et équilibrage), ' + sh.fmtUsd(s.usd) + ' au total, ' + sh.fmtUsd(s.usd / s.count) + ' en moyenne.') : 'Aucune analyse pour l’instant.';
}
// Point 190 : depuis l'écran d'accueil (« Avis Claude sur une image de carte »), la fenêtre s'ouvre sur le choix d'une
// image (le sélecteur de fichier s'ouvre tout de suite), jamais sur un ancien avis. Depuis l'éditeur (« Avis Claude »),
// un avis encore valable sur la carte en cours s'affiche (sans repayer) ; sinon une analyse neuve de la carte en cours part.
function openFromButton(b) {
  var accueil = !!(b && b.closest && b.closest('#start-screen'));
  if (accueil || !hasCardInProgress()) {
    openBalance({ choix: true });
    if (!st.busy) { try { $('eq-file').click(); } catch (e) { console.warn('[TM]', e); } }
    return;
  }
  if (st.busy || (st.result && st.fromCurrent && !isStale() && !autreCarte())) { openBalance(); return; }
  openBalance({ choix: true }); analyzeCurrentCard();
}
function openBalance(opt) {
  opt = opt || {};
  var sh = S();
  if (!sh) { TMDialogue.alerte('Le module d’import n’est pas chargé.'); return; }
  $('eq-key').value = lsGet(sh.lsKey) || '';
  renderStats(); status('');
  // Point 165 : on rouvre sur la dernière analyse (ou sur l'analyse en cours), sans repayer Claude.
  if (st.busy && !(opt.dernier && st.result)) showStep('busy');
  else if (st.result && !opt.choix) { st.calc = compute(st.result, st.uses, st.count, st.adj); renderResult(st.result, st.calc); showStep('result'); if (!st.vu) { st.vu = true; setTimeout(notify, 0); } }
  else showStep('pick');
  var cur = $('eq-current'); if (cur) cur.style.display = hasCardInProgress() ? '' : 'none';
  $('eq-overlay').classList.remove('hidden');
}
// Point 166 : fermer la fenêtre n'arrête plus l'analyse (seul « Annuler » l'arrête).
function closeBalance() { $('eq-overlay').classList.add('hidden'); notify(); }

function hasCardInProgress() {
  return typeof aLayers !== 'undefined' && Object.keys(aLayers).length > 0 && $('start-screen') && $('start-screen').style.display === 'none';
}
// cote : plus grand côté voulu. Point 490 : une image de carte jointe à une demande est réduite (l'IA reçoit déjà tous les textes et toutes les
// icônes par écrit), elle coûte environ deux fois moins ; sans cote, la carte entière.
var COTE_AVIS = 800;
function currentCardB64(cote) {
  var c = $('cmcanvas');
  return withCleanCanvas(function () { return (cote ? TMFinitions.reduite(c, cote, 0.85) : c.toDataURL('image/jpeg', 0.9)).split(',')[1]; });
}
// Description texte des calques de la carte en cours (utilisée en plus de l'image, ou seule si le navigateur
// interdit de lire le dessin, par exemple quand le site est ouvert en fichier local).
function currentCardText() {
  var out = ['Carte en cours de création dans le site (coordonnées sur une carte de 826 × 1126 px). Calques, du fond vers le dessus :'];
  var kids = $('layerlist') ? $('layerlist').children : [];
  for (var i = 0; i < kids.length; i++) {
    var l = aLayers[kids[i].id]; if (!l) continue;
    var pos = ' à x=' + Math.round(l.x || 0) + ', y=' + Math.round(l.y || 0);
    if (l.type === 'text') out.push('- Texte « ' + String(l.data).replace(/\s+/g, ' ') + ' »' + pos + ' (taille ' + Math.round(l.height || 0) + ')');
    else if (l.type === 'block' && typeof blockList !== 'undefined' && blockList[l.iNum]) {
      var bl = blockList[l.iNum];
      var extra = '';
      if (l._sm) {
        // Une seule icône peut en représenter plusieurs (dessinées répétées, ou chiffre + icône).
        extra += ', quantité ' + (l._sm.v !== undefined && bl.putUnder === 'globalparameters' && l._inReq ? l._sm.v : (l._sm.n || 1));
        if (l._sm.g) extra += ', dans une boîte de production (' + ((typeof prodNeg === 'function' ? prodNeg(l) : l._sm.row === 'neg') ? 'baisse' : 'hausse') + ')';
        if (l._sm.neg && !l._sm.g) extra += ', perte';
      }
      if (l.obg) extra += ', autre joueur';
      if (l._inReq) extra += ', dans la case de prérequis';
      out.push('- ' + (bl.putUnder === 'templates' ? 'Modèle de carte ' : 'Icône ') + bl.putUnder + '/' + bl.src + pos + ', ' + Math.round(l.width || 0) + '×' + Math.round(l.height || 0) + extra);
    } else if (l.type === 'production') out.push('- Boîte de production' + pos + ', ' + Math.round(l.width || 0) + '×' + Math.round(l.height || 0) + (l._inReq ? ', dans la case de prérequis' : ''));
    else if (l.type === 'userFile' || l.type === 'embedded') out.push((l._logo ? '- Logo ajouté' : '- Image importée (illustration)') + pos);   // embedded : la même image, carte rouverte depuis « Mes cartes »
  }
  // Point 185 : ajouts manuels du créateur, déjà comptés dans le résultat du site.
  var aj = TE() && TE().ajouts ? TE().ajouts() : [];
  if (aj.length) {
    out.push('', 'AJOUTS MANUELS DU CRÉATEUR (effets ou corrections que les icônes ne montrent pas, déjà comptés dans le résultat du site) :');
    aj.forEach(function (a) { out.push('- ' + a.l + ' : ' + (a.v > 0 ? '+' : '') + fr(a.v) + ' M€'); });
  }
  return out.join('\n');
}
function fileB64(file) {
  return new Promise(function (resolve, reject) {
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) { reject(new Error('Format non pris en charge : PNG, JPEG ou WebP.')); return; }
    var r = new FileReader();
    r.onload = function () {
      var im = new Image();
      im.onload = function () {
        var k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        var ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(im, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.9).split(',')[1]);
      };
      im.onerror = function () { reject(new Error('Image illisible.')); };
      im.src = r.result;
    };
    r.onerror = function () { reject(new Error('Fichier illisible.')); };
    r.readAsDataURL(file);
  });
}
function callClaude(key, model, src, signal) {
  var content = [];
  if (src.b64) content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: src.b64 } });
  if (src.text) content.push({ type: 'text', text: src.text });
  return TMClaude.appeler({ key: key, model: model, maxTokens: 12000, effort: 'medium', signal: signal, system: buildSystemPrompt, schema: buildSchema,
    content: function (useSchema) { return content.concat([
      { type: 'text', text: useSchema ? 'Analyse l’équilibrage de cette carte.'
        : 'Analyse l’équilibrage de cette carte et réponds uniquement en JSON conforme à ce schéma : ' + JSON.stringify(buildSchema()) }
    ]); } });
}
function analyze(src) {
  var sh = S();
  var key = ($('eq-key').value || '').trim();
  if (!key) { status('Ajoute ta clé API Anthropic dans les réglages ci-dessus.', true); $('eq-settings').open = true; return; }
  lsSet(sh.lsKey, key);
  var model = TMNiveaux.modele('claude', 'equilibrage');
  showStep('busy'); status('');
  st.abort = new AbortController(); st.busy = true;
  var signal = st.abort.signal, fromCurrent = st.fromCurrent, sig = fromCurrent ? cardSig() : null, preview = st.preview;
  notify();
  // Point 186 : une réponse illisible est redemandée une fois toute seule avant d'afficher l'erreur.
  var cost = 0;
  function lire(r, essai) {
    if (!r.res.ok) throw new Error(sh.apiErrorMessage(r.res, r.data));
    var c1 = TMCost.appel('equilibrage', model, r.data.usage); cost += c1; sh.addStats(c1); renderStats();
    if (r.data.stop_reason === 'refusal') throw new Error('Claude a refusé d’analyser cette image.');
    var text = (r.data.content || []).filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('');
    try { return sh.extractJson(text); } catch (e) {
      if (essai === 1 && !signal.aborted) { status('Réponse incomplète, deuxième essai…'); return callClaude(key, model, src, signal).then(function (r2) { return lire(r2, 2); }); }
      throw new Error(r.data.stop_reason === 'max_tokens' ? 'Réponse trop longue, coupée par Claude. Réessaie.' : 'Réponse de Claude illisible deux fois de suite (fin : ' + (r.data.stop_reason || 'inconnue') + '). Réessaie dans un moment.');
    }
  }
  callClaude(key, model, src, signal).then(function (r) { return lire(r, 1); }).then(function (res) {
    st.abort = null; st.busy = false;
    if (src.proches) TMProches.completer(res.synthese, src.proches);   // avant sanitize : le site sait quelle carte porte chaque numéro
    res = sanitize(res);
    if (!res.cardFound) throw new Error('Aucune carte Terraforming Mars trouvée.');
    st.result = res; st.applied = {}; st.on = {}; st.base = null; st.ecart0 = null; st.uses = null; st.count = null; st.adj = {}; st.calc = compute(res);
    st.fromCurrent = fromCurrent; st.sig = sig; st.sigOk = sig; st.preview = preview; st.when = Date.now(); st.error = null;
    st.vu = overlayOpen();   // point 246 : vu tout de suite seulement si la fenêtre est ouverte à l'arrivée de l'avis
    saveHistory(res, preview);
    // Point 198 (habillage 16) : le dernier avis de la carte est gardé (bouton « Revoir le dernier avis »).
    if (fromCurrent && window.TMAvisDernier) TMAvisDernier.garder('claude', st.carte, { res: res, sig: sig, when: st.when });
    renderResult(res, st.calc);
    showStep('result');
    status('Analyse terminée (' + sh.fmtUsd(cost) + ').');
    notify();
  }).catch(function (e) {
    st.abort = null; st.busy = false;
    if (e && e.name === 'AbortError') { status('Analyse annulée.'); showStep(st.result ? 'result' : 'pick'); st.error = null; notify(); return; }
    var m = (e && e.message) || String(e);
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) m = 'Connexion impossible à l’API Anthropic (réseau ou blocage du navigateur).';
    st.error = m;
    status(m, true); showStep('pick'); notify();
  });
}

// ---------- Historique des analyses (session 4, point 131) ----------
// Gardé dans ce navigateur (même après fermeture de la page) : rouvrir une analyse ne repaie pas Claude.
var LS_HIST = 'tm_eq_historique', HIST_MAX = 30;
function readHistory() { try { var h = JSON.parse(lsGet(LS_HIST) || '[]'); return Array.isArray(h) ? h : []; } catch (e) { return []; } }
function thumb(prev) {
  // Petite image JPEG (largeur 240) pour ne pas remplir la mémoire du navigateur.
  return new Promise(function (resolve) {
    if (!prev) { resolve(null); return; }
    function draw(src) {
      var k = Math.min(1, 240 / Math.max(1, src.width)), c = document.createElement('canvas');
      c.width = Math.round(src.width * k); c.height = Math.round(src.height * k);
      var ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(src, 0, 0, c.width, c.height);
      try { resolve(c.toDataURL('image/jpeg', 0.8)); } catch (e) { resolve(null); }
    }
    if (typeof prev === 'string') { var im = new Image(); im.onload = function () { draw(im); }; im.onerror = function () { resolve(null); }; im.src = prev; }
    else draw(prev);
  });
}
function saveHistory(res, prev) {
  thumb(prev).then(function (img) {
    var h = readHistory();
    h.unshift({ t: Date.now(), name: res.name || 'Carte sans nom', r: res, img: img });
    h = h.slice(0, HIST_MAX);
    // Si le navigateur manque de place, on enlève les plus anciennes.
    while (h.length) { try { lsSet(LS_HIST, JSON.stringify(h)); break; } catch (e) { h.pop(); } }
    renderHistory();
  });
}
function renderHistory() {
  var box = $('eq-history'); if (!box) return;
  var h = readHistory();
  if (!h.length) { box.innerHTML = ''; return; }
  box.innerHTML = '<div class="eq-lab" style="margin-top:12px">Analyses précédentes</div><div class="eq-hist">' + h.map(function (e, i) {
    var d = new Date(e.t), when = d.toLocaleDateString('fr-FR') + ' ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    return '<button type="button" class="eq-hist-item" data-hist="' + i + '" title="Rouvrir cette analyse (sans repayer Claude)">' +
      (e.img ? '<img src="' + e.img + '" alt="">' : '') + '<b>' + esc(e.name) + '</b><span>' + esc(when) + '</span></button>';
  }).join('') + '</div>';
  box.querySelectorAll('[data-hist]').forEach(function (b) {
    b.onclick = function () {
      var e = readHistory()[+b.getAttribute('data-hist')]; if (!e) return;
      var res = sanitize(e.r);
      st.preview = e.img || null; st.fromCurrent = false; st.sig = null; st.sigOk = null; st.result = res; st.applied = {}; st.on = {}; st.base = null; st.ecart0 = null; st.uses = null; st.count = null; st.adj = {}; st.calc = compute(res);
      renderResult(res, st.calc); showStep('result'); status('Analyse du ' + new Date(e.t).toLocaleString('fr-FR') + ' rouverte.');
    };
  });
}

// ---------- Glisser une image (session 4, point 130) ----------
function imageFromDrop(ev) {
  var dt = ev.dataTransfer; if (!dt || !dt.files || !dt.files.length) return null;
  for (var i = 0; i < dt.files.length; i++) if (/^image\//.test(dt.files[i].type)) return dt.files[i];
  return null;
}
function analyzeFile(f) {
  st.fromCurrent = false;
  fileB64(f).then(function (b64) { st.preview = 'data:image/jpeg;base64,' + b64; analyze({ b64: b64, text: TMClarte.lexique(true) }); }, function (e) { status(e.message, true); });
}
function hasFiles(ev) { var t = ev.dataTransfer && ev.dataTransfer.types; return !!t && Array.prototype.indexOf.call(t, 'Files') >= 0; }
function makeDropTarget(el, onFile) {
  el.addEventListener('dragover', function (ev) { if (!hasFiles(ev)) return; ev.preventDefault(); ev.stopPropagation(); el.classList.add('eq-dropping'); });
  el.addEventListener('dragleave', function () { el.classList.remove('eq-dropping'); });
  el.addEventListener('drop', function (ev) {
    if (!hasFiles(ev)) return;
    ev.preventDefault(); ev.stopPropagation(); el.classList.remove('eq-dropping');
    var f = imageFromDrop(ev);
    if (!f) { status('Dépose une image PNG, JPEG ou WebP.', true); return; }
    onFile(f);
  });
}

// ---------- Garde-fous ----------
function finite(v) { return typeof v === 'number' && isFinite(v) ? v : null; }
// Moyenne de deux nombres (pour relire les anciennes analyses, faites avec des fourchettes).
function mid(a, b) { a = finite(a); b = finite(b); return a === null ? b : b === null ? a : (a + b) / 2; }
function sanitize(r) {
  r = r && typeof r === 'object' ? r : {};
  var kind = KIND_FR[r.kind] ? r.kind : 'automated';
  var items = Array.isArray(r.items) ? r.items : [];
  var eng = r.engine && typeof r.engine === 'object' ? r.engine : null;
  if (eng) {
    var g = finite(eng.gain); if (g === null) g = mid(eng.gainLow, eng.gainHigh) || 0;
    var u = finite(eng.uses); if (u === null) u = mid(eng.usesLow, eng.usesHigh) || 0;
    eng = { kind: ['action', 'effect', 'resource_vp', 'discount'].indexOf(eng.kind) >= 0 ? eng.kind : 'action', label: String(eng.label || ''),
      gain: g, uses: Math.max(0, Math.round(u)), confident: eng.confident !== false, reasoning: String(eng.reasoning || ''),
      keys: (Array.isArray(eng.keys) ? eng.keys : []).filter(function (k) { return !!B[k]; }) };
  }
  return {
    cardFound: r.cardFound !== false, name: String(r.name || ''), kind: kind, cost: finite(r.cost),
    tags: (Array.isArray(r.tags) ? r.tags : []).filter(function (t) { return TAGS.indexOf(t) >= 0; }),
    items: items.filter(function (it) { return it && typeof it === 'object'; }).map(function (it) {
      var est = finite(it.estimate); if (est === null) est = mid(it.low, it.high);
      return { key: B[it.key] ? it.key : 'other', qty: finite(it.qty) === null ? 1 : it.qty, label: String(it.label || ''), estimate: est };
    }),
    requirement: (function (q) {
      q = q && typeof q === 'object' ? q : {};
      var o = { kind: REQ[q.kind] ? q.kind : 'none', label: String(q.label || ''), amount: finite(q.amount), tag: TAGS.indexOf(q.tag) >= 0 ? q.tag : null };
      if (q.tuile) o.tuile = true;   // point 693
      return o;
    })(r.requirement),
    scaling: (function (sc) {
      if (!sc || typeof sc !== 'object' || finite(sc.perUnit) === null) return null;
      return { label: String(sc.label || ''), unit: String(sc.unit || 'unités'), perUnit: sc.perUnit, count: Math.max(0, Math.round((finite(sc.count) || 0) * 2) / 2) };
    })(r.scaling),
    engine: eng, explanation: String(r.explanation || ''),
    expert: (function (x) {
      x = x && typeof x === 'object' ? x : {};
      return { siteOpinion: String(x.siteOpinion || ''), timing: String(x.timing || ''), strong: String(x.strong || ''), weak: String(x.weak || ''), risks: String(x.risks || ''), variance: String(x.variance || '') };
    })(r.expert),
    composition: (function (x) {
      x = x && typeof x === 'object' ? x : {};
      return { style: ['atypique', 'originale', 'classique', 'banale'].indexOf(x.style) >= 0 ? x.style : '', originality: String(x.originality || ''), interest: String(x.interest || ''),
        add: String(x.add || ''), remove: String(x.remove || ''), unique: String(x.unique || '') };
    })(r.composition),
    iconography: window.TMIcone ? TMIcone.nettoyer(r.iconography) : {},
    clarity: window.TMClarte ? TMClarte.nettoyerAvis(r.clarity) : null,   // point 214 (null = ancien avis)
    synthese: window.TMSynthese && r.synthese ? TMSynthese.nettoyer(r.synthese) : null,
    proposals: (Array.isArray(r.proposals) ? r.proposals : []).slice(0, 3).map(function (p) {
      p = p || {};
      var a = p.action && typeof p.action === 'object' ? p.action : {};
      var t = ['cost', 'remove', 'replace', 'quantity', 'add', 'none'].indexOf(a.type) >= 0 ? a.type : (finite(p.newCost) !== null ? 'cost' : 'none');
      return { label: String(p.label || ''), why: String(p.why || ''), newCost: finite(p.newCost),
        action: { type: t, target: String(a.target || ''), newKey: String(a.newKey || ''), delta: finite(a.delta) } };
    })
  };
}

// ---------- Calcul (une seule valeur, arrondie à la fin) ----------
// usesOverride : nombre d'utilisations choisi avec le curseur ; countOverride : compte choisi pour une production « par … ».
// Session 7, point 231 : effets dont la valeur dépend d'un nombre qu'on peut régler (curseur sous la ligne).
// [compte par défaut (= valeur du barème), ce qu'on compte, M€ par unité comptée et par cran de l'effet]
var ADJ = { discount_all: [7.5, 'cartes concernées', 1], discount_space: [3.5, 'cartes Espace concernées', 1], discount_venus: [2.5, 'cartes Vénus concernées', 1],
  discount_earth: [1, 'cartes Terre concernées', 1], sp_bonus: [4 / 3, 'projets standards payés', 3], titanium_value: [5, 'titanes dépensés', 1], steel_value: [5, 'aciers dépensés', 1] };
var BAISSE_GRATUITE = { oxygen: 1, temperature: 1, venus: 1 };
function compute(r, usesOverride, countOverride, adjOverride) {
  var lines = [], unknown = [], uncounted = [], gain = 0, loss = 0, vpNet = 0;
  // Point 6 (13 décembre) : valeur d'un PV réglable pour tester (5 par défaut, pas de 0,5, jamais gardée d'une carte à l'autre).
  // Point 611 : mode expert : réduction (en %) réglée pour cette carte, une par tranche de coût : adj.b10, adj.b20, adj.b30.
  var bigPerso = function (t) { return t && expertActif() && adjOverride && finite(adjOverride[t]) !== null ? Math.max(0, Math.min(90, adjOverride[t])) / 100 : null; };
  var bigDiscount = function (cost) { var t = bigTier(cost), p = bigPerso(t); return !t ? 0 : p !== null ? p : BIG[t][0]; };
  var vpU = adjOverride && finite(adjOverride.vp) !== null ? adjOverride.vp : B.vp[0];
  function add(l) { lines.push(l); if (l.v >= 0) gain += l.v; else loss -= l.v; if (l.vp) vpNet += l.v; }
  r.items.forEach(function (it, idx) {
    var v, detail, astL = null;
    var unk = false, unc = false;
    if (it.key === 'other') {
      v = finite(it.estimate) || 0;
      // Point 156 : valeur réglée par l'utilisateur (« Ma valeur »), gardée dans ce navigateur.
      if (it.ajout !== undefined) detail = 'ajout manuel';   // point 185
      else if (it.manual) detail = 'valeur à toi';
      else if (finite(it.estimate) === null) { unc = true; uncounted.push(it.label || 'élément inconnu'); detail = 'non compté'; }
      else { unk = true; unknown.push(it.label || 'élément inconnu'); detail = 'estimation de Claude'; }
    } else if (ADJ[it.key]) {
      var aj = ADJ[it.key], ak = 'adj:' + it.key + ':' + idx, an = adjOverride && finite(adjOverride[ak]) !== null ? adjOverride[ak] : aj[0];
      v = it.qty * aj[2] * an;
      detail = fr(it.qty * aj[2]) + ' M€ × ' + fr(an) + ' ' + aj[1];
      var adj = { k: ak, count: an, def: aj[0], unit: aj[1] };
    } else {
      var unitV = it.key === 'vp' ? vpU : baremeUnite(it.key);
      // Point 144 : tuile à astérisque dont la valeur a été réglée à la main.
      var astMod = !!(it.ast && finite(it.astV) !== null && Math.abs(it.astV - unitV) > 1e-9);
      if (it.ast && finite(it.astV) !== null) unitV = it.astV;
      // Lot B, point 60 (Julien, 13 décembre) : sur un Prélude (1re génération), un PV vaut 2,5 M€ au lieu de 5 :
      // PV imprimés et part PV des NT / crans de paramètres (NT ou cran = 10 − 5 + 2,5 = 7,5 M€).
      var preNote = '';
      if (r.kind === 'prelude' && (it.key === 'vp' || PRELUDE_TR_KEYS[it.key])) { unitV -= B.vp[0] - PRELUDE_VP; preNote = ' (PV à ' + fr(PRELUDE_VP) + ' M€ sur un Prélude)'; }
      v = it.qty * unitV;
      detail = fr(it.qty) + ' × ' + fr(unitV) + ' M€' + preNote + (astMod ? ' (modifiée, barème ' + fr(B[it.key][0]) + ' M€)' : '');
      // Point 164 (Julien, 15 décembre) : faire baisser l'oxygène, la température ou Vénus vaut 0 M€ (une hausse reste à 10).
      // Exception : la forêt « sans augmenter l'oxygène » garde sa déduction (moinsReel).
      if (it.qty < 0 && BAISSE_GRATUITE[it.key] && !it.moinsReel) { v = 0; detail = 'baisse d’un paramètre global : 0 M€ (barème)'; }
      astL = it.ast && it.id ? { uid: it.id, v: unitV, def: B[it.key][0], mod: astMod } : null;
    }
    add({ label: it.label || (it.key === 'other' ? 'élément inconnu' : B[it.key][1]), v: v, detail: detail, unknown: unk, uncounted: unc, manual: !!it.manual, adj: adj || null,
      vp: it.key === 'vp', key: it.key, qty: it.qty, unit: it.key === 'other' ? null : it.key === 'vp' ? vpU : ADJ[it.key] ? B[it.key][0] : baremeUnite(it.key), id: it.id || null, nm: it.nm || null, mk: it.mk || null,
      ajout: it.ajout !== undefined ? it.ajout : undefined });
    if (astL) lines[lines.length - 1].ast = astL;
  });
  var rouge = r.kind === 'event';
  r.tags.forEach(function (t) { add({ label: 'Badge ' + (TAG_FR[t] || t), v: tagValue(t, rouge), detail: '', tag: t, rouge: rouge || undefined }); });
  var sc = r.scaling, count = 0;
  if (sc) {
    count = finite(countOverride) !== null ? countOverride : sc.count;
    var pu = sc.vp ? sc.perUnit * vpU / B.vp[0] : sc.perUnit;
    add({ label: sc.label || ('par ' + sc.unit), v: pu * count, detail: fr(pu) + ' M€ × ' + fr(count) + ' ' + sc.unit, scaling: true, vp: !!sc.vp });
  }
  var val = gain - loss;
  var rq = reqReduction(r.requirement);
  // Point 583 : mode expert : la réduction du prérequis de CETTE carte, réglée à la main en M€ (0 = le prérequis ne retire rien).
  if (expertActif() && r.requirement.kind !== 'none' && adjOverride && finite(adjOverride.req) !== null) rq = { rate: 0, fixed: Math.max(0, adjOverride.req), detail: '', perso: true };
  var c = { lines: lines, unknown: unknown, uncounted: uncounted, value: val, gain: gain, loss: loss, vp: vpNet, req: rq, reqLabel: (REQ[r.requirement.kind] || REQ.none)[1],
    mode: 'project', count: count, scaling: sc, vpUnit: vpU, vpDef: B.vp[0] };
  var printed = r.cost;
  c.paid = printed !== null ? printed + 3 + loss : null;
  var eng = r.engine && r.engine.gain > 0 ? r.engine : null;
  var uses = eng ? (finite(usesOverride) !== null ? usesOverride : eng.uses) : 0;
  c.uses = uses;
  if (r.kind === 'prelude') {
    c.mode = 'prelude';
    // Lot B, point 61 : Prélude avec cadre EFFET / ACTION : l'effet compte (gain × utilisations, joué dès la 1re génération).
    c.engineValue = eng ? eng.gain * uses : 0;
    val += c.engineValue; c.value = val;
    var tp = TARGET.prelude[0], vr = Math.round(val);
    c.target = tp; c.ecart = Math.round(val - tp); c.range = [PRELUDE_MIN, PRELUDE_MAX];
    // Lot B, point 60 (Julien) : fourchette 18 à 28 M€ mesurée sur les 45 Préludes officiels (8 sur 10 dedans), médiane 23.
    c.verdict = c.ecart === 0 ? ['ok', 'Équilibre parfait'] : vr < PRELUDE_MIN ? ['bad', 'Prélude beaucoup trop faible'] : vr > PRELUDE_MAX ? ['bad', 'Prélude beaucoup trop fort']
      : vr < tp - 2 ? ['warn', 'Prélude un peu faible'] : vr > tp + 2 ? ['warn', 'Prélude un peu fort'] : ['ok', 'Prélude équilibré'];
    if (vr < PRELUDE_MIN) c.rangeAlert = 'Hors fourchette : ' + (PRELUDE_MIN - vr) + ' M€ sous le minimum de ' + PRELUDE_MIN + ' M€ (aucun Prélude officiel courant ne vaut si peu).';
    else if (vr > PRELUDE_MAX) c.rangeAlert = 'Hors fourchette : ' + (vr - PRELUDE_MAX) + ' M€ au-dessus du maximum de ' + PRELUDE_MAX + ' M€ (aucun Prélude officiel courant ne vaut autant).';
    c.headline = 'Valeur : ' + Math.round(val) + ' M€ · valeur visée : ' + fr(tp) + ' M€ · écart : ' + fmtSigned(c.ecart) + ' M€.';
    return c;
  }
  if (r.kind === 'corporation') {
    c.mode = 'corporation';
    var start = printed || 0, tc = TARGET.corporation[0];
    c.start = start;
    // Point 92 : action (8 utilisations) et effet (déclenchements selon le badge) comptés séparément, chacun son curseur.
    if (eng && eng.act !== undefined) {
      c.actUses = eng.act > 0 ? uses : 0;
      c.effUses = eng.eff > 0 ? (adjOverride && finite(adjOverride.eff) !== null ? adjOverride.eff : eng.effUses) : 0;
      c.effUsesDef = eng.effUses;
      c.engineValue = Math.max(0, eng.act) * c.actUses + Math.max(0, eng.eff) * c.effUses;
    } else c.engineValue = eng ? eng.gain * uses : 0;
    c.total = start + val + c.engineValue;
    var t = c.total, vt = Math.round(t);
    c.target = tc; c.ecart = Math.round(t - tc); c.range = [CORP_MIN, CORP_MAX];
    // Point 92 (Julien, 14 décembre) : cible 65, alertes rouges sous 57 et au-dessus de 74 (fourchette des corporations officielles).
    c.verdict = c.ecart === 0 ? ['ok', 'Équilibre parfait'] : vt < CORP_MIN ? ['bad', 'Corporation beaucoup trop faible'] : vt > CORP_MAX ? ['bad', 'Corporation beaucoup trop forte'] : ['ok', 'Corporation équilibrée'];
    if (vt < CORP_MIN) c.rangeAlert = 'Hors fourchette : ' + (CORP_MIN - vt) + ' M€ sous le minimum de ' + CORP_MIN + ' M€ des corporations officielles.';
    else if (vt > CORP_MAX) c.rangeAlert = 'Hors fourchette : ' + (vt - CORP_MAX) + ' M€ au-dessus du maximum de ' + CORP_MAX + ' M€ des corporations officielles.';
    c.headline = 'Valeur : ' + Math.round(t) + ' M€ · valeur visée : ' + fr(tc) + ' M€ · écart : ' + fmtSigned(c.ecart) + ' M€.';
    c.startAdvice = Math.max(0, Math.round(tc - val - c.engineValue));
    // Valeur que l'effet doit avoir pour atteindre la cible, et nombre d'utilisations pour y arriver.
    c.effectNeeded = tc - start - val;
    if (eng) c.usesToTarget = c.effectNeeded <= 0 ? 0 : Math.ceil(c.effectNeeded / eng.gain);
    return c;
  }
  if (r.kind === 'active' && eng) {
    c.mode = 'engine';
    var withReq = r.requirement.kind !== 'none';
    // Session 5, point 169 : verdict et écart TOUJOURS calculés au nombre d'utilisations visé par le barème
    // (4, ou 3 avec un prérequis : médiane des cartes officielles). Le curseur ne sert qu'à tester.
    var tMid = Math.max(1, withReq ? TARGET.usesReq[0] : TARGET.uses[0]), tLo = USES_LO, tHi = USES_HI;
    c.target = [tLo, tMid, tHi];
    var g = eng.gain;
    c.gain1 = g;
    uses = finite(usesOverride) !== null ? usesOverride : tMid;
    c.uses = uses; c.usesTest = uses !== tMid; c.usesDef = tMid;
    // La décote du prérequis ne touche que la partie immédiate hors PV, jamais l'action (sinon elle compte deux fois).
    var red = (val - vpNet) * rq.rate + reqFixed(rq, Math.max(0, val - vpNet + eng.gain * tMid)), valNow = val - red;
    c.redReq = red;
    // Point 285 (18 décembre) : la décote « grosses cartes » (0 / 5 / 10 / 12 %) manquait sur les cartes bleues à action.
    // Elle s'applique aussi ici, à toute la valeur (partie immédiate + action), selon le coût imprimé (ou, sans coût lu,
    // selon le coût conseillé au nombre d'utilisations visé).
    var bigC = printed !== null ? printed : Math.round(valNow + g * tMid) - 3, bigB = bigDiscount(bigC), bigR = Math.round((valNow + g * tMid) * (1 - bigB)) - 3;
    if (printed === null && bigB && bigDiscount(bigR) < bigB) { bigC = bigR; bigB = bigDiscount(bigR); }
    c.bigTier = bigTier(bigC); c.bigPerso = bigPerso(c.bigTier) !== null;
    function valueAt(u) { return (valNow + g * Math.max(0, u)) * (1 - bigB); }
    c.valueAt = valueAt;
    // Session 7, point 231 : valeur, écart, jauge et verdict suivent le nombre d'utilisations choisi (4 par défaut, « ↺ 4 »).
    c.value = valueAt(uses); c.valueRaw = val + g * uses; c.gainUses = g * uses;
    c.big = bigB; c.redBig = (valNow + g * Math.max(0, uses)) * bigB;
    c.cost = Math.max(0, Math.round(c.value - 3));
    if (withReq) c.reqCost = { value0: val + g * uses, vp: vpNet, rate: rq.rate, eur: red, value1: c.value, cost: c.cost, extra: 'décote sur la partie immédiate seulement, action comptée ' + uses + ' fois' };
    c.gainNeeded = Math.max(0, ((printed !== null ? printed + 3 : 0) / (1 - bigB) - valNow) / tMid);
    if (printed !== null) {
      var price = printed + 3;
      c.price = price;
      c.x = Math.max(0, Math.ceil(Math.max(0, price / (1 - bigB) - valNow) / g - 1e-9));
      c.ecart = Math.round(c.value - price);
      c.verdict = ecartVerdict(c.ecart);
      c.headline = 'Avec ' + plural(uses, 'utilisation') + ' : valeur ' + Math.round(c.value) + ' M€ · prix réel ' + price + ' M€ · écart ' + fmtSigned(c.ecart) + ' M€. Rentable au bout de ' + plural(c.x, 'utilisation') + '.';
      c.bilanAt = function (u) { return valueAt(u) - price; };
      c.net = c.bilanAt(uses);
      c.gained = gain + g * uses;
      if (uses < c.x) c.usesWarn = 'Avec ' + plural(uses, 'utilisation') + ', la carte n’est jamais rentable.';
      var cat = function (n) { return n < 0 ? 0 : n <= price * 0.5 ? 1 : 2; };
      c.netMinus = c.bilanAt(uses - 2); c.netPlus = c.bilanAt(uses + 2);
      c.variance = Math.abs(cat(c.netPlus) - cat(c.netMinus)) >= 2;
      // Rappel seulement en dehors de la zone habituelle des cartes officielles (2 à 6 utilisations).
      c.usesRange = c.x < tLo || c.x > tHi || uses < tLo || uses > tHi;
    }
    return c;
  }
  // Carte verte, rouge, ou bleue sans action chiffrable.
  // Valeur ajustée = (PV + reste × (1 - réduction du prérequis)) × (1 - réduction grosse carte).
  function adjusted(v) {
    var fxR = reqFixed(rq, Math.max(0, v - vpNet)), nonVp = v - vpNet, afterReq = vpNet + nonVp * (1 - rq.rate) - fxR;
    var t = bigTier(afterReq - 3), b = bigDiscount(afterReq - 3), a = afterReq * (1 - b);
    if (bigDiscount(a - 3) < b) { t = bigTier(a - 3); b = bigDiscount(a - 3); a = afterReq * (1 - b); }
    return { tier: t, afterReq: afterReq, big: b, adj: a, redReq: nonVp * rq.rate + fxR, redBig: afterReq * b };
  }
  var A = adjusted(val);
  c.big = A.big; c.bigTier = A.tier; c.bigPerso = bigPerso(A.tier) !== null; c.redReq = A.redReq; c.redBig = A.redBig; c.adjusted = A.adj;
  c.exact = A.adj - 3;
  c.cost = Math.max(0, Math.round(c.exact));
  if (r.requirement.kind !== 'none') {
    // Coût du prérequis : prix conseillé sans le prérequis, avec, et décote en % du prix total (coût + 3) sans prérequis.
    c.reqCost = { value0: val, vp: vpNet, rate: rq.rate, eur: A.redReq, value1: val - A.redReq, cost: c.cost, big: A.redBig };
  }
  c.gained = gain - A.redReq - A.redBig;
  if (printed !== null) {
    c.net = c.gained - c.paid;
    var d = printed - c.cost;
    c.delta = d;
    c.price = printed + 3; c.value = A.adj; c.ecart = Math.round(A.adj - c.price);
    c.verdict = ecartVerdict(c.ecart);
    // Production « par … » : à partir de combien la carte devient rentable.
    if (sc && sc.perUnit > 0) {
      c.breakEven = null;
      for (var n = 0; n <= 40; n++) { if (adjusted(val - sc.perUnit * count + sc.perUnit * n).adj >= printed + 3) { c.breakEven = n; break; } }
    }
  }
  c.headline = printed !== null ? 'Valeur ' + Math.round(A.adj) + ' M€ · prix réel ' + c.price + ' M€ (' + printed + ' imprimés + 3 d’achat) · écart ' + fmtSigned(c.ecart) + ' M€.'
    : 'Valeur ' + Math.round(A.adj) + ' M€ (pas de coût imprimé lu).';
  return c;
}
// Points 145 et 152 : écart = valeur − prix réel, arrondi. 0 = équilibre parfait ; ±1 = équilibrée.
function ecartVerdict(e) {
  return e === 0 ? ['ok', 'Équilibre parfait'] : Math.abs(e) <= 1 ? ['ok', 'Équilibrée'] : e < -3 ? ['bad', 'Trop chère'] : e < 0 ? ['warn', 'Un peu chère'] : e > 3 ? ['bad', 'Trop forte'] : ['warn', 'Un peu forte'];
}

// ---------- Cartes officielles proches ----------
var FEAT_ITEM = { megacredits: 'megacredits', steel: 'steel', titanium: 'titanium', plants: 'plants', energy: 'energy', heat: 'heat', card: 'card',
  temperature: 'temperature', oxygen: 'oxygen', venus: 'venus', tr: 'tr', ocean: 'ocean', greenery: 'greenery', city: 'city',
  special_tile: 'special_tile', colony: 'colony', trade_fleet: 'trade_fleet', delegate: 'delegate', vp: 'vp' };
function features(r) {
  var f = {};
  r.items.forEach(function (it) {
    var k = it.key;
    if (/^prod_/.test(k)) f[k + (it.qty < 0 ? '_neg' : '')] = 1;
    else if (k === 'vp') f[it.qty < 0 ? 'vp_neg' : 'vp'] = 1;
    else if (FEAT_ITEM[k]) f[FEAT_ITEM[k] + (it.qty < 0 && /^(megacredits|steel|titanium|plants|energy|heat)$/.test(k) ? '_neg' : '')] = 1;
  });
  r.tags.forEach(function (t) { f['tag_' + t] = 1; });
  // Point 64 : ressources posées sur la carte (Animaux domestiques : animal sur cette carte, PV par animal).
  (r.cardRes || []).forEach(function (k) { f['res_' + k] = 1; f.res_here = 1; });
  if (r.vpPerRes) f.vp_per_resource = 1;
  if (r.requirement.kind === 'max') f.req_max = 1; else if (r.requirement.kind !== 'none') f['req_' + r.requirement.kind] = 1;
  if (r.engine) {
    f[{ action: 'eng_action', effect: 'eng_effect', resource_vp: 'vp_per_resource', discount: 'discount' }[r.engine.kind]] = 1;
    // Point 167 : ce que l'action RAPPORTE compte aussi (8 M€ → océan ressemble à Pompage de l'Aquifère, pas à Nomades de Mars).
    (r.engine.gains || r.engine.keys || []).forEach(function (k) { if (FEAT_ITEM[k]) f[FEAT_ITEM[k]] = 1; else if (/^prod_/.test(k)) f[k] = 1; });
  }
  return f;
}
var KIND_CODE = { automated: 'P', event: 'E', active: 'A', prelude: 'R', corporation: 'C' };
// Session 4, point 136 : on ne compare qu'avec les extensions officielles en boîte (pas Underworld, Pathfinders, la Lune, Ares).
// Point 539 : l'Ère des Corporations est une extension comme les autres. Chacune se coche ou se décoche dans Paramètres (« Cartes officielles
// de référence ») : tout est coché au départ. Réglage du navigateur `tm_reference_sans` : noms des extensions décochées.
var LS_SANS = 'tm_reference_sans', ERE = 'Ère des Corporations';
function boiteDe(c) { return c.e ? ERE : c.m; }
function referencesSans() { try { var l = JSON.parse(localStorage.getItem(LS_SANS) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
function cartesDeReference() { var sans = referencesSans(); return (window.TM_OFFICIAL_CARDS || []).filter(function (c) { return OFFICIAL_SETS[c.m] && sans.indexOf(boiteDe(c)) < 0; }); }
function reglerReferences() {
  var h = document.getElementById('stab-params'); if (!h || document.getElementById('reference-section')) return;
  var d = document.createElement('div'); d.className = 'smod-section'; d.id = 'reference-section';
  d.innerHTML = '<div class="smod-section-title">Cartes officielles de référence</div><div class="smod-label">Extensions prises en compte pour l’équilibrage, les avis et les « Cartes officielles proches ». L’analyse de série a ses propres cases.</div>' +
    ['Base', ERE].concat(Object.keys(OFFICIAL_SETS).filter(function (k) { return k !== 'Base'; })).map(function (k) { return '<label class="smod-label opt-regl"><input type="checkbox" data-ref-boite="' + k + '"> ' + (k === 'Base' ? 'Jeu de base' : k) + '</label>'; }).join('');
  h.appendChild(d);
  var cases = Array.prototype.slice.call(d.querySelectorAll('input'));
  cases.forEach(function (c) {
    c.checked = referencesSans().indexOf(c.getAttribute('data-ref-boite')) < 0;
    c.onchange = function () {
      // Au moins une extension : sans aucune carte officielle, il n'y a plus rien à comparer.
      if (!cases.some(function (x) { return x.checked; })) { c.checked = true; if (window.TMErgo) TMErgo.toast('Garde au moins une extension.'); return; }
      var sans = cases.filter(function (x) { return !x.checked; }).map(function (x) { return x.getAttribute('data-ref-boite'); });
      if (sans.length) localStorage.setItem(LS_SANS, JSON.stringify(sans)); else localStorage.removeItem(LS_SANS);
      notify();   // la colonne « Cartes officielles proches » se refait
    };
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', reglerReferences); else reglerReferences();
var OFFICIAL_SETS = { 'Base': 1, 'Prélude': 1, 'Prélude 2': 1, 'Vénus': 1, 'Colonies': 1, 'Turmoil': 1, 'Promo': 1 };
// Flux de création de séries (G1) : l'effet permanent compte vraiment. On lit dans les deux textes QUAND l'effet se déclenche
// (« Lorsque vous jouez une carte avec un badge Plante, Animal ou Microbe… ») et ce qu'il RAPPORTE (« ajoutez 1 microbe à
// n'importe quelle carte »). Bactéries mimétiques → Améliorateurs de virus. Textes officiels en français ou en anglais.
var MOTS_DECL = { plante: /\bplantes?\b|\bplants?\b/, microbe: /\bmicrobes?\b/, animal: /\banim(?:al|als|aux)\b/, science: /\bsciences?\b/, terre: /\bterre\b|\bearth\b/, venus: /\bv[eé]nus\b/, jovien: /\bjovi(?:en|ens|an)\b/,
  espace: /\bespace\b|\bspatial|\bspace\b/, construction: /\bconstruction\b|\bbuilding\b/, evenement: /\b[eé]v[eè]nements?\b|\bevents?\b/, energie: /\b[eé]nergie\b|\bpower\b/, cite: /\bcit[eé]s?\b|\bvilles?\b|\bcity\b/, ocean: /\boc[eé]ans?\b/, foret: /\bfor[eê]ts?\b|\bgreenery\b/,
  colonie: /\bcolon(?:ie|ies|y)\b/, projet: /\bprojets? standard|\bstandard projects?/, flotteur: /\bflott?eurs?\b|\bfloaters?\b/, temperature: /\btemp[eé]rature\b/, oxygene: /\boxyg[eè]ne?\b/, nt: /\bnt\b|\btr\b|terraform/ };
var MOTS_GAIN = { plante: MOTS_DECL.plante, microbe: MOTS_DECL.microbe, animal: MOTS_DECL.animal, flotteur: MOTS_DECL.flotteur, argent: /m€|m\$|megacredits?/, carte: /\bpioche|\bdraw/, chaleur: /\bchaleur\b|\bheat\b/, energie: /\b[eé]nergies?\b|\benergy\b/, acier: /\bacier\b|\bsteel\b/, titane: /\btitan(?:e|ium)\b/, prod: /\bproduction\b/, nt: MOTS_DECL.nt,
  autreCarte: /(?:une autre|n[’' ]importe quelle|that|another|any|other) card\b|(?:sur|à|de) (?:une autre|n[’' ]importe quelle) carte/, ici: /cette carte|this card|\bici\b/ };
function lireEffet(texte) {
  var t = String(texte || '').toLowerCase().replace(/\s+/g, ' '), out = null;
  t.split(/(?:^|[.(] ?|: ?)(?=(?:lorsque|quand|chaque fois|when|whenever|each time)\b)/).slice(0, 6).forEach(function (p) {
    if (!/^(?:lorsque|quand|chaque fois|when|whenever|each time)\b/.test(p)) return;
    p = p.split('.')[0];
    var m = /(?:[,:] ?(?:au choix|vous (?:pouvez|gagnez|piochez)|you (?:may|gain|draw|pay)|ajoutez|gagnez|piochez|recevez|augmentez|gain|add|draw|increase|either)\b)/.exec(p), k = m ? m.index : p.length;
    var d = p.slice(0, k), g = p.slice(k);
    out = out || { d: {}, g: {} };
    Object.keys(MOTS_DECL).forEach(function (x) { if (MOTS_DECL[x].test(d)) out.d[x] = 1; });
    Object.keys(MOTS_GAIN).forEach(function (x) { if (MOTS_GAIN[x].test(g)) out.g[x] = 1; });
  });
  return out && Object.keys(out.d).length ? out : null;
}
function part(a, b) {
  var ka = Object.keys(a), kb = Object.keys(b), n = ka.filter(function (x) { return b[x]; }).length, u = ka.length + kb.length - n;
  return u ? n / u : 0;
}
// Texte de l'effet et de la description de la carte affichée (pour comparer les déclencheurs).
function texteEffet() { try { var ct = window.TMErgo && TMErgo.cardTexts ? TMErgo.cardTexts() : null; return ct ? ct.effects.join('. ') + '. ' + (ct.description || '') : ''; } catch (e) { return ''; } }
// texte : effets de la carte (facultatif). db : autres cartes que les officielles, écrites de la même façon (point 533).
function similar(r, nMax, texte, db) {
  var eff = lireEffet(texte);
  db = db || cartesDeReference();
  var f = features(r), fk = Object.keys(f), code = KIND_CODE[r.kind];
  if (!fk.length) return [];
  var group = (code === 'R' || code === 'C') ? [code] : ['P', 'E', 'A'];
  return db.filter(function (c) { return group.indexOf(c.k) >= 0; }).map(function (c) {
    var inter = 0; c.x.forEach(function (x) { if (f[x]) inter++; });
    var union = fk.length + c.x.length - inter, bonus = 0;
    var score = union ? inter / union : 0;
    if (c.k === code) score += 0.1;
    if (r.cost !== null && c.c !== null) score -= Math.min(0.15, Math.abs(c.c - r.cost) / 100);
    if (eff) {
      var ec = c._eff === undefined ? (c._eff = lireEffet(c.d)) : c._eff;
      if (ec) { 
        var pd = part(eff.d, ec.d); bonus += 0.4 * pd + 0.15 * (pd ? part(eff.g, ec.g) : 0);
        // Point 325 : une ressource posée AILLEURS que sur la carte est un autre effet (Bactéries mimétiques → Améliorateurs de Virus, pas Agents de décomposition).
        if (pd && (eff.g.autreCarte || eff.g.ici) && (ec.g.autreCarte || ec.g.ici)) bonus += 0.15 * pd * (!!eff.g.autreCarte === !!ec.g.autreCarte ? 1 : -1);
      }
    }
    return { c: c, s: score + bonus, inter: inter, eff: bonus };   // eff : part de l'effet permanent (js/cartes-proches.js)
  }).filter(function (o) { return o.inter > 0; }).sort(function (a, b) { return b.s - a.s; }).slice(0, nMax || 3);
}

// Point 64 : la fenêtre d'analyse et l'onglet d'équilibrage en direct montrent la MÊME liste (5 cartes, lue sur la carte en cours).
// ---------- Appliquer un nouveau coût ----------
function findCostLayer(cost) {
  if (!hasCardInProgress() || cost === null) return null;
  var kids = $('layerlist') ? $('layerlist').children : [];
  for (var i = 0; i < kids.length; i++) {
    var l = aLayers[kids[i].id];
    if (l && l.type === 'text' && /^\s*\d+\s*$/.test(String(l.data)) && Number(l.data) === cost) return kids[i].id;
  }
  return null;
}
function applyCost(newCost) {
  var id = findCostLayer(st.result && st.result.cost);
  if (!id) { status('Je ne trouve pas le calque du coût sur la carte en cours.', true); return; }
  aLayers[id].data = String(Math.round(newCost));
  if (typeof drawProject === 'function') drawProject();
  if (typeof saveToHistory === 'function') saveToHistory();
  st.result.cost = Math.round(newCost);
  st.calc = compute(st.result, st.uses, st.count, st.adj);
  renderResult(st.result, st.calc, true);
  status('Coût changé en ' + Math.round(newCost) + ' sur la carte (Ctrl+Z pour annuler).');
}

// ============================================================
// Session 5 : présentation commune à l'onglet en direct et à la fenêtre de Claude (points 142 à 163)
// ============================================================
// Point 156 : valeurs réglées par l'utilisateur pour les éléments absents du barème, gardées dans ce navigateur.
var LS_MANUEL = 'tm_eq_valeurs_perso';
function manualStore() { try { var o = JSON.parse(lsGet(LS_MANUEL) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
function manualKey(it) { return String(it.nm || it.label || '').toLowerCase().replace(/^[−\-\s]*\d+([,.]\d+)?\s*/, '').replace(/\s+/g, ' ').trim(); }
function manualSet(k, v) { var o = manualStore(); if (v === null) delete o[k]; else o[k] = v; lsSet(LS_MANUEL, JSON.stringify(o)); }
// Remplace l'estimation des éléments « other » par la valeur de l'utilisateur quand il en a réglé une.
function applyManual(r) {
  var o = manualStore();
  (r.items || []).forEach(function (it) {
    if (it.key !== 'other' || it.ajout !== undefined) return;   // point 185 : un ajout manuel garde sa valeur
    var k = manualKey(it); it.mk = k;
    if (o[k] !== undefined) { it.estimate = o[k]; it.manual = true; }
  });
  return r;
}
function n0(v) { return String(Math.round(v)); }
function sgn0(v) { var x = Math.round(v); return (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x); }
function eur(v) { return n0(v) + ' M€'; }
// Libellé de plusieurs lignes identiques fusionnées (point 151) : « 2 tuiles Cité ».
function mergedLabel(g, q) {
  var first = g[0], base = first.key && B[first.key] ? B[first.key][1] : '';
  if (/^tuile /.test(base)) return fr(q) + ' ' + (q > 1 ? base.replace(/^tuile /, 'tuiles ') : base);
  var best = g.slice().sort(function (a, b) { return Math.abs(b.qty || 0) - Math.abs(a.qty || 0); })[0], lab = best.label;
  if (/^(−\s*)?\d+([,.]\d+)?\s/.test(lab)) return lab.replace(/^(−\s*)?\d+([,.]\d+)?/, function (m0, neg) { return (neg || '') + fr(Math.abs(q)); });
  if (/ de \d+([,.]\d+)?$/.test(lab)) return lab.replace(/ de \d+([,.]\d+)?$/, ' de ' + fr(Math.abs(q)));
  return lab + ' (×' + g.length + ')';
}
// Points 151 et 153 : une icône à double effet (Forêt sans oxygène) = une seule ligne nette ; lignes identiques fusionnées.
function displayLines(lines) {
  var byId = {}, out = [], used = {};
  lines.forEach(function (l, i) { if (l.id) (byId[l.id] = byId[l.id] || []).push(i); });
  lines.forEach(function (l, i) {
    if (used[i]) return;
    var grp = l.id ? byId[l.id] : [i];
    var mixed = grp.length > 1 && grp.some(function (j) { return lines[j].v > 0; }) && grp.some(function (j) { return lines[j].v < 0; });
    if (mixed) {
      grp.forEach(function (j) { used[j] = 1; });
      var parts = grp.map(function (j) { return lines[j]; }), v = parts.reduce(function (s, x) { return s + x.v; }, 0);
      out.push({ label: parts.map(function (x) { return x.label; }).join(' '), v: v, detail: parts.map(function (x) { return x.label + ' ' + sgn0(x.v); }).join(' · '), net: true });
      return;
    }
    used[i] = 1; out.push(l);
  });
  // Fusion des lignes identiques (même élément, même sens).
  var res = [], idx = {};
  out.forEach(function (l) {
    var k = (!l.net && !l.scaling && !l.unknown && !l.uncounted && !l.manual && !l.ast && l.key && l.key !== 'other' && l.unit != null) ? l.key + '|' + (l.v < 0 ? '-' : '+')
      : (/^Badge /.test(l.label) ? 'badge|' + l.label : null);
    if (k && idx[k] !== undefined) { res[idx[k]].g.push(l); return; }
    if (k) idx[k] = res.length;
    res.push({ g: [l] });
  });
  return res.map(function (e) {
    if (e.g.length === 1) return e.g[0];
    var v = e.g.reduce(function (s, x) { return s + x.v; }, 0), f = e.g[0];
    if (/^Badge /.test(f.label)) return { label: e.g.length + ' × ' + f.label, v: v, detail: '', tag: f.tag, rouge: f.rouge };
    var q = e.g.reduce(function (s, x) { return s + (x.qty || 0); }, 0);
    return { label: mergedLabel(e.g, q), v: v, detail: fr(Math.abs(q)) + ' × ' + fr(f.unit) + ' M€', key: f.key, unit: f.unit, qty: q };
  });
}
function cap1(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
// Point 584 : un nombre réglable, DANS la ligne de calcul : ◀ nombre ▶. En M€ (mc), le nombre est dans la pièce M€.
// o : { d: pas, mk: élément visé, titre: bulle d'aide, retour: valeur du barème (bouton ↺ quand le nombre a changé), mc: 1 }
function pas(kind, val, o) {
  var mk = o.mk ? ' data-mk="' + esc(o.mk) + '"' : '', txt = fr(val).replace('-', '−');
  return '<span class="eqp-pas" title="' + esc(o.titre || '') + '"><button type="button" data-eqs="' + kind + '"' + mk + ' data-d="-' + o.d + '" title="Moins">◀</button>' +
    '<b class="' + (o.mc ? 'eqp-piece' + (txt.length > 3 ? ' long' : '') : 'eqp-nb') + '">' + esc(txt) + '</b><button type="button" data-eqs="' + kind + '"' + mk + ' data-d="' + o.d + '" title="Plus">▶</button>' +
    (o.retour != null && Math.abs(val - o.retour) > 1e-9 ? '<button type="button" class="eqp-ret" data-eqs="' + kind + '-reset"' + mk + ' title="Revenir à ' + esc(fr(o.retour)) + '">↺</button>' : '') + '</span>';
}
// Point 5 (habillage) : dans les explications, « 3 × 2 M€ » : la petite pièce M€ du jeu suit le nombre.
function detailMC(d) { return esc(d).replace(/(\d) M€/g, '$1<i class="tm-mc" title="M€">M€</i>'); }
// Point 584 : UNE ligne : le nom, son calcul (calc : html déjà fait, sinon l.detail), puis le résultat.
function lineHtml2(l, sign, calc) {
  var cls = l.uncounted ? ' unc' : '', vv = l.uncounted ? 'non compté' : sgn0(l.v);
  if (calc === undefined) calc = l.detail && !l.uncounted && !/^1 × [\d,.]+( M€)?$/.test(l.detail) ? detailMC(l.detail) : '';
  return '<div class="eqp-row' + cls + '"><span class="l">' + (l.uncounted ? '⚠️ ' : l.unknown ? '≈ ' : l.manual || (l.ast && l.ast.mod) ? '✎ ' : '') + esc(l.label) + (calc ? ' <span class="eqp-calc">— ' + calc + '</span>' : '') +
    '</span><span class="n ' + (l.uncounted ? '' : sign) + '">' + vv + '</span></div>';
}
// opt : { live: true (onglet en direct), ask: html du bouton Claude, gauge: html de la jauge, x: valeur de X }
function panelHtml(r, c, opt) {
  opt = opt || {};
  var h = [], v = c.verdict || ['none', r.cost == null && c.mode !== 'prelude' && c.mode !== 'corporation' ? 'Pas de coût sur la carte' : 'À compléter'];
  // Point 75 : coût X : pas de verdict de prix, la valeur de la carte reste affichée.
  var costX = !!(r.costX && c.mode !== 'prelude' && c.mode !== 'corporation');
  if (costX) v = ['none', 'Coût variable (X) : comparez avec la valeur calculée'];
  var perfect = v[1] === 'Équilibre parfait';
  h.push('<div class="eqp"><div class="eqp-v ' + v[0] + (perfect ? ' perfect' : '') + '">' + esc(v[1]) + (perfect ? ' ✓' : '') + '</div>');
  if (opt.price) h.push(opt.price);
  if (opt.gauge) h.push(opt.gauge);
  // Point 152 : valeur, prix réel (ou valeur visée), écart.
  // Point 584 : seulement le prix réel (le verdict et la jauge disent l'écart). Sans coût chiffré, la valeur calculée reste.
  var top = [];
  if (c.mode === 'prelude' || c.mode === 'corporation') top.push(['Valeur visée', eur(c.target)]);
  else if (r.cost != null && c.price !== undefined) top.push(['Prix réel <span class="eqp-note">(' + r.cost + ' imprimé' + (r.cost > 1 ? 's' : '') + ' + 3 d’achat)</span>', eur(c.price)]);
  else if (c.mode === 'project' && c.adjusted !== undefined) top.push(['Valeur calculée', eur(c.adjusted)]);
  else if (costX && c.value != null) top.push(['Valeur calculée' + (c.mode === 'engine' ? ' (' + plural(c.uses, 'utilisation') + ')' : ''), eur(c.value)]);
  if (top.length) h.push('<div class="eqp-top">' + top.map(function (t) { return '<div><span>' + t[0] + '</span><b>' + t[1] + '</b></div>'; }).join('') + '</div>');
  if (c.mode === 'engine' && c.x !== undefined) {
    h.push('<div class="eqp-note">Rentable au bout de <b>' + plural(c.x, 'utilisation') + '</b> (cible : ' + c.target[1] + (r.requirement && r.requirement.kind !== 'none' ? ', avec prérequis' : '') + ').</div>');
    // Point 169 : rappel seulement en dehors de la zone habituelle.
    if (c.usesRange) h.push('<div class="eqp-note w">Rappel : les cartes officielles à action sont généralement rentables entre ' + c.target[0] + ' et ' + c.target[2] + ' utilisations.</div>');
  }
  // Point 142 : bandeau des éléments non comptés.
  if (c.uncounted && c.uncounted.length) h.push('<div class="eqp-banner">⚠️ ' + plural(c.uncounted.length, 'élément') + ' non compté' + (c.uncounted.length > 1 ? 's' : '') + ' dans ce total : ' + esc(c.uncounted.join(', ')) +
    (opt.live ? '. Règle sa valeur avec ◀ et ▶ sur sa ligne, ou clique sur « Avis Claude ».' : '. Claude ne leur a pas donné de valeur.') + '</div>');
  if (c.rangeAlert) h.push('<div class="eqp-banner eqp-alert eqp-range">⚠️ ' + esc(c.rangeAlert) + '</div>');
  if (c.mode === 'corporation') h.push('<div class="eqp-note">Corporations officielles : ' + CORP_MIN + ' à ' + CORP_MAX + ' M€, médiane 68 ; effet moyen 12 M€. Équilibre parfait à ' + n0(c.target) + ' M€.</div>');
  if (c.mode === 'prelude' && c.range) h.push('<div class="eqp-note">Fourchette des Préludes officiels : ' + c.range[0] + ' à ' + c.range[1] + ' M€, équilibre parfait à ' + n0(c.target) + ' M€. Sur un Prélude, un PV vaut ' + fr(PRELUDE_VP) + ' M€ (NT ou cran : ' + fr(10 - B.vp[0] + PRELUDE_VP) + ' M€).</div>');
  var ra = reqAlert(r.requirement);
  if (ra) h.push('<div class="eqp-banner eqp-alert">⚠️ ' + esc(ra) + '</div>');
  if (opt.ask) h.push(opt.ask);
  var L = displayLines(c.lines), pos = L.filter(function (l) { return l.v > 0 || (l.v === 0 && !(l.qty < 0)); }), neg = L.filter(function (l) { return l.v < 0 || (l.v === 0 && l.qty < 0); });
  // Point 584 : le calcul de la ligne, avec ses nombres réglables ◀ ▶ dedans. undefined = rien à régler (détail habituel).
  function calcul(l) {
    var x = opt.x != null && /\(X = /.test(l.label) ? ' · X = ' + pas('x', opt.x, { d: 1, titre: 'Valeur supposée de X : règle-la selon la carte.' }) : '', q = l.qty, fois = function (n) { return esc(fr(n)) + ' × '; };
    if (l.scaling && r.scaling) {
      var rec = r.scaling.count, why = r.scaling.why || (opt.live ? '' : 'estimation de Claude');
      return (l.vp && c.vpUnit !== undefined ? fois(r.scaling.perUnit / c.vpDef) + pasPV(c.vpUnit) : detailMC(fr(r.scaling.perUnit) + ' M€')) + ' × ' +
        pas('count', c.count, { d: 0.5, retour: rec, titre: 'Conseillé : ' + fr(rec) + (why ? ' (' + why + ')' : '') }) + ' ' + esc(r.scaling.unit || 'unités') + x;
    }
    // Point 6 (13 décembre) : la valeur d'un PV se règle (± 0,5) pour tester ; elle revient à 5 sur une autre carte.
    if (l.key === 'vp' && c.vpUnit !== undefined) return fois(q) + pasPV(q ? l.v / q : c.vpUnit) + x;
    if ((l.uncounted || l.manual) && opt.live && l.mk) return pas('man', l.manual ? l.v : 0, { d: 1, mc: 1, mk: l.mk, titre: 'Ma valeur : élément absent du barème, gardée pour les prochaines cartes' }) +
      (l.manual ? '<button type="button" class="eqp-ret" data-man-del="' + esc(l.mk) + '" title="Retirer ma valeur">✕</button>' : '') + x;
    // Point 144 : valeur d'une tuile à astérisque, modifiable (départ = barème).
    if (l.ast && opt.live) return fois(q) + pas('astv', l.ast.v, { d: 1, mc: 1, mk: l.ast.uid, retour: l.ast.def, titre: 'Barème : ' + fr(l.ast.def) + ' M€ (tuile à astérisque : règle sa valeur selon sa contrainte)' }) + x;
    // Session 7, point 231 : réductions de coût, valeur du titane / de l'acier, bonus des projets standards.
    if (l.adj) return detailMC(fr(l.adj.count ? l.v / l.adj.count : (l.qty || 0) * ADJ[l.key][2]) + ' M€') + ' × ' + pas('adj', l.adj.count, { d: l.adj.def % 1 ? 0.5 : 1, mk: l.adj.k, retour: l.adj.def, titre: 'Barème : ' + fr(l.adj.def) }) + ' ' + esc(l.adj.unit) + x;
    // Point 7 (habillage) : mode expert : la valeur d'une unité de l'élément (ou du badge) se règle.
    if (opt.live && opt.expert && l.ajout === undefined) {
      var ek = l.tag ? (l.rouge ? null : 'tag:' + l.tag) : l.key && l.key !== 'other' && B[l.key] ? l.key : null;
      if (ek) {
        var def = l.tag ? (TAG_V[l.tag] || TAG_V.other)[0] : B[l.key][0], cur = l.tag ? tagValue(l.tag) : baremeUnite(l.key), n = l.tag ? Math.round(l.v / (cur || 1)) || 1 : q;
        return (l.tag && n === 1 ? '' : fois(n)) + pas('unite', cur, { d: 0.5, mc: 1, mk: ek, retour: def, titre: 'Barème : ' + fr(def) + ' M€' }) + (!l.tag && q && Math.abs(q * cur - l.v) > 1e-6 ? ' ' + detailMC('(' + l.detail + ')') : '') + x;
      }
    }
    return x ? (l.detail ? detailMC(l.detail) : '') + x : undefined;
  }
  function pasPV(v) { return pas('vpv', v, { d: 0.5, mc: 1, retour: c.vpDef + v - c.vpUnit, titre: 'Valeur d’un PV. Les cartes officielles donnent en général 4 à 5 M€ par PV (médiane 4,5 sur les cartes sans prérequis).' }); }
  // Point 247 (16 décembre) : un ajout manuel se règle sur SA ligne (−, +, ✕), en surbrillance, avec sa valeur exacte.
  function ligne(l, sign) {
    if (!(opt.live && l.ajout !== undefined)) return lineHtml2(l, sign, calcul(l));
    var v = num(l.v), i = l.ajout;
    return '<div class="eqp-row eqp-ajout"><span class="l">✎ ' + esc(l.label) + '</span><span class="eqp-aj">' +
      '<button type="button" data-aj-d="-1" data-aj="' + i + '" title="0,5 M€ de moins">−</button><b class="n ' + sign + '">' + (v > 0 ? '+' : v < 0 ? '−' : '') + fr(Math.abs(v)) + '</b>' +
      '<button type="button" data-aj-d="1" data-aj="' + i + '" title="0,5 M€ de plus">+</button><button type="button" data-aj-suppr="' + i + '" title="Retirer cet ajout">✕</button></span></div>';
  }
  // Ce que rapporte la carte.
  var tg = 0;
  h.push('<div class="eqp-sec">Ce que rapporte la carte</div>');
  if (c.mode === 'corporation') { h.push(lineHtml2({ label: 'M€ de départ', v: c.start }, 'p')); tg += c.start; }
  var lineX = false;
  pos.forEach(function (l) { h.push(ligne(l, 'p')); tg += l.v; if (/\(X = /.test(l.label)) lineX = true; });
  // Lot B, point 60 : corporation : détail « départ » puis « effet / action » (cible 65 M€ tout compris).
  if (c.mode === 'corporation') h.push('<div class="eqp-tot eqp-sub"><span>Sous-total départ (M€, ressources, productions, badges)</span><span>' + n0(tg) + '</span></div>');
  if (c.mode === 'corporation' && r.engine && r.engine.act !== undefined && r.engine.gain > 0) {
    // Point 92 : deux lignes et deux curseurs : utilisations de l'action, déclenchements de l'effet.
    var evA = Math.max(0, r.engine.act) * c.actUses, evE = Math.max(0, r.engine.eff) * c.effUses;
    if (r.engine.act > 0) {
      h.push(lineHtml2({ label: 'Action', v: evA }, 'p', detailMC(fr(r.engine.act) + ' M€') + ' × ' + pas('uses', c.actUses, { d: 1, titre: 'Utilisations de l’action. Conseillé : 8 (toute la partie)' }) + ' utilisation' + (c.actUses > 1 ? 's' : '')));
    }
    if (r.engine.eff > 0) {
      h.push(lineHtml2({ label: 'Effet', v: evE }, 'p', detailMC(fr(r.engine.eff) + ' M€') + ' × ' + pas('eff', c.effUses, { d: 1, retour: c.effUsesDef, titre: 'Déclenchements de l’effet. Conseillé : ' + c.effUsesDef + (r.engine.effTrig ? ' (badge ' + r.engine.effTrig + ' : fréquence dans les cartes officielles × 25 cartes jouées)' : ' (toute la partie)') }) + ' déclenchement' + (c.effUses > 1 ? 's' : '')));
    }
    tg += evA + evE;
    h.push('<div class="eqp-tot eqp-sub"><span>Sous-total action et effet</span><span>' + n0(evA + evE) + '</span></div>');
  } else if (r.engine && (c.mode === 'engine' || c.mode === 'corporation' || c.mode === 'prelude') && r.engine.gain > 0) {
    var ev = c.mode === 'engine' ? c.gainUses : c.engineValue, nu = c.uses;
    var uw = r.engine.kind === 'effect' ? 'déclenchement' : 'utilisation';
    // Session 7, point 231 : le nombre d'utilisations change la valeur, la jauge et le verdict ; « ↺ » revient à la cible du barème.
    var conseil = c.mode === 'engine' ? (opt.live ? 'Cible du barème : ' + c.usesDef : 'Claude estime ' + plural(r.engine.uses, uw)) : 'Conseillé : ' + (opt.live ? '8 (toute la partie)' : r.engine.uses + ' (estimation de Claude)');
    h.push(lineHtml2({ label: /^(effet|action) :/i.test(r.engine.label || '') ? cap1(r.engine.label) : (r.engine.kind === 'effect' ? 'Effet : ' : r.engine.kind === 'action' ? 'Action : ' : '') + r.engine.label, v: ev }, 'p',
      detailMC(fr(r.engine.gain) + ' M€') + ' × ' + pas('uses', nu, { d: 1, retour: c.mode === 'engine' ? c.usesDef : null, titre: conseil }) + ' ' + uw + (nu > 1 ? 's' : '')));
    tg += ev;
    if (c.mode === 'corporation') h.push('<div class="eqp-tot eqp-sub"><span>Sous-total ' + (r.engine.kind === 'effect' ? 'effet' : 'action') + '</span><span>' + n0(ev) + '</span></div>');
  }
  if (!pos.length && !(r.engine && r.engine.gain > 0) && c.mode !== 'corporation') h.push('<div class="eqp-note">Rien pour l’instant.</div>');
  h.push('<div class="eqp-tot"><span>Total</span><span>' + n0(tg) + '</span></div>');
  // Ce qu'elle fait perdre.
  if (neg.length) {
    var tl = 0;
    h.push('<div class="eqp-sec">Ce qu’elle fait perdre</div>');
    neg.forEach(function (l) { h.push(ligne(l, 'm')); tl += l.v; if (/\(X = /.test(l.label)) lineX = true; });
    h.push('<div class="eqp-tot"><span>Total</span><span>' + sgn0(tl) + '</span></div>');
  }
  if (opt.x != null && !lineX) h.push('<div class="eqp-row"><span class="l">X = ' + pas('x', opt.x, { d: 1, titre: 'Valeur supposée de X.' }) + '</span></div>');
  // Réductions (point 148 : % et M€).
  var reds = [];
  // Point 583 : mode expert : la réduction du prérequis se règle aussi, dans la ligne (elle ne vaut que pour cette carte).
  var reqReglable = !!(opt.live && opt.expert && r.requirement && r.requirement.kind !== 'none');
  if (c.redReq || c.req.perso || reqReglable) reds.push(['Prérequis' + (r.requirement && r.requirement.label ? ' (' + r.requirement.label + ')' : ''), c.req.fixed || c.req.perso ? null : c.req.rate, c.redReq || 0, c.req.detail,
    reqReglable ? pas('req', c.req.perso ? -c.req.fixed || 0 : -Math.round(c.redReq || 0), { d: 1, mc: 1, titre: 'Ce que le prérequis retire à la valeur de la carte (0 = rien)' }) + (c.req.perso ? '<button type="button" class="eqp-ret" data-eqs="req-reset" title="Revenir au barème">↺</button>' : '') : '']);
  // Point 204 (habillage 17) : plus de petite ligne grise « coût imprimé de 10 à 19 M€ » : le libellé de la ligne
  // (« Carte à 10-19 M€ ») dit déjà la tranche (avant : écrit deux fois). Le détail du prérequis reste (il dit autre chose).
  // Point 611 : mode expert : cette réduction se règle comme celle du prérequis, dans la ligne, pour cette carte seulement.
  var bigReglable = !!(opt.live && opt.expert && c.bigTier);
  if (c.redBig >= 0.5 || (bigReglable && (c.big || c.bigPerso))) reds.push([bigTierName(c.bigTier), c.big, c.redBig || 0, null,
    bigReglable ? pas('big', -Math.round(c.big * 100), { d: 1, mk: c.bigTier, titre: 'Réduction de cette carte, en % de sa valeur (0 = rien)' }) + ' %' + (c.bigPerso ? '<button type="button" class="eqp-ret" data-eqs="big-reset" data-mk="' + c.bigTier + '" title="Revenir au barème">↺</button>' : '') : '']);
  if (reds.length) {
    h.push('<div class="eqp-sec">Réductions</div>');
    reds.forEach(function (x) {
      h.push('<div class="eqp-row"' + (x[3] ? ' title="' + esc(x[3]) + '"' : '') + '><span class="l">' + esc(x[0]) + ' <span class="eqp-calc">— ' + (x[4] || (x[1] === null ? 'montant fixe' : Math.round(x[1] * 100) + ' %')) + '</span></span><span class="n m">' + (Math.round(x[2]) ? '−' : '') + n0(x[2]) + '</span></div>');
    });
    if (c.vp && c.redReq) h.push('<div class="eqp-d">Les PV ne subissent pas la décote du prérequis.</div>');
  }
  if (c.breakEven !== undefined) h.push('<div class="eqp-note">' + (c.breakEven === null ? 'Jamais rentable, même avec 40 ' : 'Rentable à partir de ' + c.breakEven + ' ') + esc(r.scaling.unit) + '.</div>');
  if (c.usesWarn) h.push('<div class="eqp-note w">' + esc(c.usesWarn) + '</div>');
  if (c.variance) h.push('<div class="eqp-note w">⚠️ Grosse variance : avec ' + plural(Math.max(0, c.uses - 2), 'utilisation') + ', le bilan est de ' + sgn0(c.netMinus) +
    ' M€ ; avec ' + plural(c.uses + 2, 'utilisation') + ', il est de ' + sgn0(c.netPlus) + ' M€.</div>');
  // Point 247 : formulaire d'ajout manuel en dernier.
  if (opt.ajoutForm) h.push(opt.ajoutForm);
  h.push('</div>');
  return h.join('');
}

// ---------- Affichage de la fenêtre de Claude (points 157 à 160, refonte au point 126) ----------
// Point 126 : la fenêtre ne répète plus ce que le site affiche déjà (verdict, valeur, prix réel, écart, lignes de valeur,
// réductions, cartes officielles proches) : seulement l'avis écrit de Claude, et ses propositions, applicables à plusieurs,
// visibles en direct sur l'image de la carte et annulables.
function TE() { return window.TMErgo; }
// Calcul local (barème, sans Claude) de la carte en cours : sert au « avant / après » des propositions.
function localEcart() {
  try {
    var E = TE(); if (!E || !E.balanceInput) return null;
    var inp = E.balanceInput(); if (!inp || !inp.r) return null;
    applyManual(inp.r);
    var c = compute(inp.r);
    if (c.ecart === undefined) return null;
    return { ecart: c.ecart, value: c.value !== undefined ? c.value : c.total, price: c.price !== undefined ? c.price : c.target, verdict: c.verdict, mode: c.mode };
  } catch (e) { return null; }
}
function ecartTxt(o) { return o ? 'écart ' + sgn0(o.ecart) + ' M€' + (o.verdict ? ' (' + o.verdict[1] + ')' : '') : '—'; }
// Résultat du site envoyé à Claude avec la carte : il le commente au lieu de le refaire.
function siteSummary() {
  var o = localEcart(); if (!o) return '';
  var v = o.verdict ? o.verdict[1].toLowerCase() : '';
  var lab = o.mode === 'prelude' || o.mode === 'corporation' ? 'valeur ' + n0(o.value) + ' M€ pour une valeur visée de ' + n0(o.price) + ' M€'
    : 'valeur ' + n0(o.value) + ' M€ pour un prix réel de ' + n0(o.price) + ' M€ (coût imprimé + 3 d’achat)';
  return 'RÉSULTAT DU SITE (barème, déjà affiché au créateur) : ' + (v ? v + ', ' : '') + lab + ', écart ' + sgn0(o.ecart) + ' M€.';
}
// Point 159 (point 126) : que fait cette proposition sur la carte ? null = à faire à la main.
function propAction(p, r) {
  var a = p.action || {}, E = TE();
  if (!st.fromCurrent || !hasCardInProgress() || !E) return null;
  if (a.type === 'cost') return null;   // point 580 : le prix se change dans le panneau Équilibrage
  if (a.type === 'add' && a.newKey && E.addForBalance) {
    var q = Math.max(1, Math.round(a.delta || 1));
    return { lab: 'ajouter ' + (q > 1 ? q + ' × ' : '') + (E.elementName ? E.elementName(a.newKey) : a.newKey), run: function () { return E.addForBalance(a.newKey, q); } };
  }
  var id = a.target && E.findKeyLayer ? E.findKeyLayer(a.target) : null;
  // Une quantité à augmenter sur une icône absente = l'ajouter.
  if (!id && a.type === 'quantity' && a.delta > 0 && a.target && E.addForBalance) {
    var q2 = Math.round(a.delta);
    return { lab: 'ajouter ' + (q2 > 1 ? q2 + ' × ' : '') + (E.elementName ? E.elementName(a.target) : a.target), run: function () { return E.addForBalance(a.target, q2); } };
  }
  if (!id) return null;
  if (a.type === 'remove') return { lab: 'retirer l’icône', run: function () { return E.removeForBalance(E.findKeyLayer(a.target)); } };
  if (a.type === 'replace' && a.newKey) return { lab: 'remplacer par ' + (E.elementName ? E.elementName(a.newKey) : a.newKey), run: function () { return E.replaceForBalance(E.findKeyLayer(a.target), a.newKey); } };
  if (a.type === 'quantity' && a.delta) return { lab: (a.delta > 0 ? '+' : '−') + Math.abs(a.delta) + ' sur l’icône',
    run: function () { var id2 = E.findKeyLayer(a.target); if (!id2) return false; E._explicit++; try { E.changeN(id2, a.delta); } finally { E._explicit--; } try { drawProject(); saveToHistory(); } catch (e) { console.warn("[TM]", e); } return true; } };
  return null;
}
// Point 126 : propositions cochées = appliquées. On repart toujours de la carte d'avant (photo), puis on applique les
// propositions cochées dans l'ordre : décocher annule, Ctrl+Z revient aussi en arrière.
function applyChecked() {
  if (st.base === null || st.base === undefined) return;
  var r = st.result, fails = [];
  try { restoreStateJson(st.base); } catch (e) { status('Impossible de revenir à la carte d’avant.', true); return; }
  r.proposals.forEach(function (p, i) {
    if (!st.on[i]) return;
    var act = propAction(p, r), ok = false;
    try { ok = !!(act && act.run()); } catch (e) { ok = false; }
    if (!ok) { delete st.on[i]; fails.push(i + 1); }
  });
  try { drawProject(); } catch (e) { console.warn("[TM]", e); }
  st.sigOk = cardSig();
  try { st.preview = snapshotCurrent(); } catch (e) { console.warn("[TM]", e); }
  showPreview();
  renderResult(r, st.calc, true);
  var n = Object.keys(st.on).length, now = localEcart();
  status(fails.length ? 'Proposition ' + fails.join(', ') + ' : je n’ai pas pu la faire, elle reste à faire à la main.' :
    n ? plural(n, 'proposition') + ' appliquée' + (n > 1 ? 's' : '') + ' sur la carte. Calcul du site : ' + ecartTxt(now) + '.' : 'Carte revenue comme avant les propositions.', !!fails.length);
  try { window.TMAssist && TMAssist.tick && TMAssist.tick(); } catch (e) { console.warn("[TM]", e); }
}
// Point 166 (habillage 10) : un bouton « Appliquer » de cet avis a changé la carte : ce n'est pas un changement « à la main »,
// l'avis reste valable (pas d'alerte « la carte a changé »), l'aperçu suit.
document.addEventListener('tm-avis-applique', function (ev) {
  if (!ev.detail || ev.detail.source !== 'claude' || !st.result || !st.fromCurrent) return;
  st.sigOk = cardSig(); 
  st.sig = st.sigOk;   // point 252 : un changement proposé par l'avis ne le périme pas
  if (ev.detail.memeJeu) {   // seuls le titre, l'ambiance, le dessin ou la place ont changé : l'avis reste à jour, aussi en rouvrant la carte
    if (window.TMAvisDernier) TMAvisDernier.garder('claude', st.carte, { res: st.result, sig: st.sig, when: st.when });
  }
  try { st.preview = snapshotCurrent(); } catch (e) { console.warn("[TM]", e); }
  if (overlayOpen()) try { renderResult(st.result, st.calc, true); } catch (e) { console.warn("[TM]", e); }
});
function toggleProp(i, on) {
  if (st.base === null || st.base === undefined) { st.base = stateJson(); st.ecart0 = localEcart(); }
  if (on) st.on[i] = 1; else delete st.on[i];
  applyChecked();
}
function updateLive() {
  if (!st.result) return;
  st.calc = compute(st.result, st.uses, st.count, st.adj);
  renderResult(st.result, st.calc, true);
}
var STYLE_FR = { atypique: ['Atypique', 'good'], originale: ['Originale', 'good'], classique: ['Classique', 'mid'], banale: ['Banale', 'low'] };
function para(t, lab) { return t ? '<p>' + (lab ? '<b>' + lab + ' :</b> ' : '') + esc(t) + '</p>' : ''; }
function renderResult(r, c, keepScroll) {
  var box = $('eq-result'), sc = keepScroll && box ? box.scrollTop : 0, h = [];
  var locked = changedByUser(), nOn = Object.keys(st.on || {}).length;
  // Point 169 : carte changée à la main depuis l'analyse : le texte de Claude est périmé (les propositions cochées ne comptent pas).
  if (locked) h.push('<div class="eq-stale">⚠️ La carte a changé depuis cette analyse' + (st.when ? ' (' + new Date(st.when).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + ')' : '') +
    ' : le texte de Claude ci-dessous est périmé et les propositions ne s’appliquent plus.' +
    ' <button class="btn btn-g" type="button" id="eq-redo">Nouvelle analyse' + (window.TMCost ? TMCost.indice('equilibrage') : '') + '</button></div>');
  var actif = !!st.fromCurrent && hasCardInProgress() && !autreCarte();   // l'avis porte sur la carte en cours
  var x = r.expert || {}, cp = r.composition || {}, old = locked ? ' eqp-stale-txt' : '';
  h.push('<div class="eq-claude' + old + '">');
  // Points 166 à 168 : nouvel avis synthétique (anciennes analyses de l'historique : présentation d'avant, plus bas).
  if (r.synthese && window.TMSynthese) {
    h.push(TMSynthese.html(r.synthese, { nom: r.name, image: !!st.preview, appliquer: !!st.fromCurrent && hasCardInProgress(), proche: !!st.fromCurrent && !autreCarte(), source: 'claude',
      extra: { equilibrage: r.engine && r.engine.reasoning ? '<p class="eq-muted"><b>Action ou effet :</b> ' + esc(r.engine.reasoning) + '</p>' : '' },
      apres: TMAvisDemande.bas(r, 'claude', actif) }));
  } else {
  h.push('<div class="eq-claude-head">' + esc(r.name || 'Carte sans nom') + (cp.style && STYLE_FR[cp.style] ? ' <span class="eq-style ' + STYLE_FR[cp.style][1] + '">' + STYLE_FR[cp.style][0] + '</span>' : '') + '</div>');
  if (r.explanation) h.push('<p class="eq-claude-sum">' + esc(r.explanation) + '</p>');
  if (x.siteOpinion) h.push('<div class="eq-sec"><div class="eq-lab">🧮 Mon avis sur le résultat du site</div>' + para(x.siteOpinion) + '</div>');
  var pro = para(x.timing, 'Quand la jouer') + para(x.strong, 'Très forte quand') + para(x.weak, 'Faible quand') + para(x.risks, 'Risques') + para(x.variance, 'Variance');
  if (pro) h.push('<div class="eq-sec"><div class="eq-lab">🏆 En partie (regard de joueur expert)</div>' + pro + '</div>');
  var comp = para(cp.originality, 'Originalité') + para(cp.interest, 'Intérêt');
  if (comp) h.push('<div class="eq-sec"><div class="eq-lab">🎨 Composition</div>' + comp + '</div>');
  var idea = para(cp.add, 'À ajouter') + para(cp.remove, 'À enlever');
  if (idea) h.push('<div class="eq-sec"><div class="eq-lab">💡 Idées pour la carte</div>' + idea + '</div>');
  if (cp.unique) h.push('<div class="eq-sec"><div class="eq-lab">✨ Effets uniques : place dans le jeu</div>' + para(cp.unique) + '</div>');
  if (r.engine && r.engine.reasoning) h.push('<div class="eq-sec"><div class="eq-lab">⚙️ Action ou effet</div>' + para(r.engine.reasoning) + '</div>');
  h.push(TMAvisDemande.bas(r, 'claude', actif));   // points 214 et 492
  }
  h.push('</div>');
  // Propositions : on en coche une ou plusieurs, la carte change tout de suite (image à gauche) ; décocher annule.
  if (r.proposals.length) {
    h.push('<div class="eq-sec"><div class="eq-lab">Propositions</div>');
    if (st.fromCurrent && !locked) h.push('<p class="eq-muted">Coche une ou plusieurs propositions : la carte change tout de suite (image à gauche). Décoche pour annuler.</p>');
    r.proposals.forEach(function (p, i) {
      var act = locked ? null : propAction(p, r), on = !!(st.on && st.on[i]);
      h.push('<div class="eq-prop' + (on ? ' on' : '') + '"><b>' + esc(p.label) + '</b><br><span class="eq-muted">' + esc(p.why) + '</span><br>' +
        (act ? '<label class="eq-prop-tg"><input type="checkbox" data-eq-on="' + i + '"' + (on ? ' checked' : '') + '> ' + (on ? '✓ Appliquée : ' : 'Appliquer : ') + esc(act.lab) + '</label>'
          : '<span class="eq-muted">' + (locked ? 'Carte modifiée depuis l’analyse : refais une analyse pour appliquer.' : p.action && p.action.type === 'cost' ? 'Le prix se change dans le panneau Équilibrage.' : p.action && p.action.type === 'none' ? 'Idée à faire à la main.' : st.fromCurrent ? 'À faire à la main (je ne trouve pas l’élément sur la carte).' : 'À faire à la main (l’analyse ne porte pas sur la carte en cours).') + '</span>') + '</div>');
    });
    var nAct = r.proposals.filter(function (p) { return !locked && propAction(p, r); }).length;
    if (nAct > 1 || nOn) h.push('<div class="eq-prop-all">' + (nAct > nOn ? '<button class="btn btn-g" type="button" id="eq-prop-all">✓ Tout appliquer</button> ' : '') +
      (nOn ? '<button class="btn btn-g" type="button" id="eq-prop-none">↺ Tout annuler</button>' : '') + '</div>');
    if (nOn && st.ecart0) h.push('<p class="eq-muted">Calcul du site : avant ' + esc(ecartTxt(st.ecart0)) + ' → maintenant ' + esc(ecartTxt(localEcart())) + '.</p>');
    h.push('</div>');
  }
  // Une image analysée qui n'est pas la carte en cours : le calcul du barème n'est affiché nulle part ailleurs.
  if (!st.fromCurrent) h.push('<details class="eq-sec"><summary class="eq-lab">Calcul du barème pour cette image</summary>' + panelHtml(r, c, {}) + '</details>');

  box.innerHTML = h.join('');
  if (window.TMProches) TMProches.lier(box.querySelector('.eq-claude'), r.synthese);   // point 254 : cartes nommées = liens
  if (window.TMIcone) TMIcone.brancher(box);
  if (window.TMClarte) TMClarte.brancherSection(box, 'claude', r.clarity, actif);
  if (!keepScroll) showPreview(); else box.scrollTop = sc;
  // Réglages du calcul (image analysée seulement) : utilisations, badges comptés.
  box.querySelectorAll('[data-eqs]').forEach(function (b) {
    b.onclick = function () {
      var k = b.getAttribute('data-eqs'), d = Number(b.getAttribute('data-d')) || 0;
      if (k === 'uses') st.uses = Math.max(0, Math.min(30, (st.calc.uses || 0) + d));
      else if (k === 'count') st.count = Math.max(0, Math.min(40, Math.round(((st.calc.count || 0) + d) * 2) / 2));
      else if (k === 'count-reset') st.count = null;
      else if (k === 'uses-reset') st.uses = null;
      else if (k === 'adj') { st.adj = st.adj || {}; var ak = b.getAttribute('data-mk'), al = (st.calc.lines || []).filter(function (x2) { return x2.adj && x2.adj.k === ak; })[0]; st.adj[ak] = Math.max(0, (st.adj[ak] != null ? st.adj[ak] : al ? al.adj.count : 0) + d); }
      else if (k === 'adj-reset') { if (st.adj) delete st.adj[b.getAttribute('data-mk')]; }
      else if (k === 'vpv') { st.adj = st.adj || {}; st.adj.vp = Math.max(0, Math.min(20, (st.adj.vp != null ? st.adj.vp : st.calc.vpUnit) + d)); }
      else if (k === 'vpv-reset') { if (st.adj) delete st.adj.vp; }
      else if (k === 'eff') { st.adj = st.adj || {}; st.adj.eff = Math.max(0, Math.min(40, (st.adj.eff != null ? st.adj.eff : st.calc.effUses || 0) + d)); }
      else if (k === 'eff-reset') { if (st.adj) delete st.adj.eff; }
      else return;
      updateLive();
    };
  });
  var redo = $('eq-redo'); if (redo) redo.onclick = analyzeCurrentCard;
  box.querySelectorAll('[data-eq-on]').forEach(function (cb) { cb.onchange = function () { toggleProp(+cb.getAttribute('data-eq-on'), cb.checked); }; });
  var all = $('eq-prop-all');
  if (all) all.onclick = function () {
    if (st.base === null || st.base === undefined) { st.base = stateJson(); st.ecart0 = localEcart(); }
    r.proposals.forEach(function (p, i) { if (propAction(p, r)) st.on[i] = 1; });
    applyChecked();
  };
  var none = $('eq-prop-none'); if (none) none.onclick = function () { st.on = {}; applyChecked(); };
}

// ---------- Barème (lecture seule, point 129) ----------
var BAREME_GROUPS = [
  ['B', 'Valeurs en M€ (pour 1 unité)', function () { return B; }, 1],
  ['TAG', 'Badges (M€)', function () { return TAG_V; }, 1],
  ['REQ', 'Prérequis : coefficient × avancement, ou réduction fixe (%)', function () { return REQ; }, 100],
  ['TAGREQ', 'Prérequis de badges, selon le nombre de cartes à jouer (%)', function () { return TAGREQ; }, 100],
  ['BIG', 'Réduction des grosses cartes (%)', function () { return BIG; }, 100],
  ['TARGET', 'Cibles', function () { return TARGET; }, 1]
];
function renderBareme() {
  // Session 4, point 129 : le barème est visible mais grisé, on ne peut plus le modifier.
  var box = $('eq-bareme-body'); if (!box) return;
  var h = [];
  h.push('<p class="eq-muted">Ce sont les valeurs fixes utilisées par l’équilibrage et le générateur, mesurées sur les cartes officielles. Elles ne se modifient pas.</p>');
  BAREME_GROUPS.forEach(function (g) {
    var tbl = g[2](), mul = g[3];
    if (g[0] === 'TAGREQ') { h.push(tagReqTableHtml()); return; }
    h.push('<div class="eq-lab" style="margin-top:8px">' + esc(g[1]) + '</div><div class="eq-bar-grid">');
    Object.keys(tbl).forEach(function (k) {
      if (g[0] === 'REQ' && (k === 'none' || k === 'tag_min')) return;
      var mk = g[0] === 'REQ' && k === 'party' ? 1 : mul;   // point 294 : le parti au pouvoir est en M€, pas en %
      h.push('<label class="eq-locked"><span>' + esc(tbl[k][1]) + '</span><input type="number" disabled value="' + Math.round(tbl[k][0] * mk * 1000) / 1000 + '"></label>');
    });
    h.push('</div>');
  });
  box.innerHTML = h.join('');
}
// Tableau « badge × nombre de badges -> décote en % de la valeur hors PV » (règle du 9 décembre, rareté des badges).
var TAGREQ_ROWS = [['Construction', ['building']], ['Espace', ['space']], ['Science', ['science']], ['Terre', ['earth']], ['Énergie', ['power']], ['Plante', ['plant']],
  ['Vénus', ['venus']], ['Cité', ['city']], ['Jovien', ['jovian']], ['Microbe', ['microbe']], ['Animal', ['animal']]];
function tagReqRate(tag, n) { return reqReduction({ kind: 'tag_min', amount: n, tag: tag }).rate; }
function tagReqTableHtml() {
  var h = '<div class="eq-lab" style="margin-top:8px">Prérequis de badges : décote en % de la valeur hors PV</div><table class="eq-tab eq-locked-tab"><tr><td>Badges demandés</td>';
  for (var n = 1; n <= 7; n++) h += '<td class="n">' + n + '</td>';
  h += '</tr>';
  TAGREQ_ROWS.forEach(function (rw) {
    h += '<tr><td>' + esc(rw[0]) + '</td>';
    for (var n = 1; n <= 7; n++) h += '<td class="n">' + Math.round(tagReqRate(rw[1][0], n) * 100) + ' %</td>';
    h += '</tr>';
  });
  return h + '</table><p class="eq-muted">Règle : 10 % + 1,15 % par carte à jouer pour avoir ces badges, au plus 60 %.</p>';
}

// Analyse de la carte en cours (fenêtre ouverte ou non : elle continue en arrière-plan si on la ferme).
function analyzeCurrentCard() {
  if (st.busy) return;
  if (!hasCardInProgress()) { status('Aucune carte en cours : crée ou ouvre une carte, ou choisis une image.', true); return; }
  var src = { b64: null, text: currentCardText() };
  // Point 126 : Claude commente le résultat du site (avis extérieur), au lieu de le refaire.
  var sum = siteSummary(); if (sum) src.text = (src.text ? src.text + '\n\n' : '') + sum;
  if (TE() && TE().notePrerequis) src.text += '\n\n' + TE().notePrerequis();   // point 460
  // Points 325 et 339 : les cartes officielles proches, avec leurs vraies données (les mêmes que pour l'« Avis ChatGPT »).
  var ch = window.TMProches ? TMProches.trois() : null;
  if (ch) { src.text = (src.text ? src.text + '\n\n' : '') + TMProches.consigneProches(ch); src.proches = ch; }
  src.text += '\n\n' + TMClarte.lexique();
  // Si le navigateur interdit de lire le dessin (site ouvert en fichier local), on envoie seulement la liste des calques.
  try { src.b64 = currentCardB64(COTE_AVIS); } catch (e) { src.b64 = null; }
  try { st.preview = snapshotCurrent(); } catch (e) { st.preview = null; }
  st.fromCurrent = true; st.carte = carteId();
  analyze(src);
}
// Point 166 : bouton de l'onglet ⚖️. Sans clé API, on ouvre la fenêtre pour la saisir.
function startBackground() {
  var sh = S(); if (!sh) return;
  $('eq-key').value = lsGet(sh.lsKey) || '';
  if (!$('eq-key').value.trim()) { openBalance(); showStep('pick'); status('Ajoute ta clé API Anthropic dans les réglages ci-dessus.', true); $('eq-settings').open = true; return; }
  analyzeCurrentCard();
}
function cancelAnalysis() { if (st.abort) st.abort.abort(); }
// Point 198 (habillage 16) : sur une carte qui n'a pas d'avis en mémoire, on reprend son dernier avis gardé (Mes cartes, RAW).
function reprendreDernier() {
  if (st.busy || !window.TMAvisDernier) return;
  if (st.result && (!st.fromCurrent || !autreCarte())) return;   // avis de cette carte, ou analyse d'une image : on n'y touche pas
  var d = TMAvisDernier.lire('claude'); if (!d) return;
  var res; try { res = sanitize(d.res); } catch (e) { return; }
  st.result = res; st.applied = {}; st.on = {}; st.base = null; st.ecart0 = null; st.uses = null; st.count = null; st.adj = {};
  try { st.calc = compute(res); } catch (e) { st.result = null; return; }
  st.fromCurrent = true; st.carte = TMAvisDernier.carteId(); st.sig = d.sig; st.sigOk = d.sig; st.preview = null; st.when = d.when; st.error = null; st.vu = true;
}
function revoirDernier() { reprendreDernier(); if (st.result && st.fromCurrent && !autreCarte()) openBalance({ dernier: true }); }
function bgState() { try { reprendreDernier(); } catch (e) { console.warn("[TM]", e); } var autre = autreCarte(); return { busy: st.busy, has: !!st.result && st.fromCurrent && !autre, stale: !autre && isStale(), error: autre ? null : st.error || null, when: st.when, vu: !!st.vu }; }

// ---------- Câblage ----------
function init() {
  document.querySelectorAll('.eq-open').forEach(function (b) { b.addEventListener('click', function (ev) { ev.preventDefault(); openFromButton(b); }); });
  $('eq-close').onclick = closeBalance;
  renderBareme();
  $('eq-cancel').onclick = cancelAnalysis;
  $('eq-again').onclick = function () { showStep('pick'); status(''); };
  $('eq-key').onchange = function () { var sh = S(); if (sh) lsSet(sh.lsKey, (this.value || '').trim() || null); };
  $('eq-current').onclick = analyzeCurrentCard;
  $('eq-file').onchange = function () {
    var f = this.files[0]; this.value = '';
    if (!f) return;
    analyzeFile(f);
  };
  // Point 130 : une image glissée sur la fenêtre d'équilibrage, ou sur un bouton qui l'ouvre, est analysée directement.
  makeDropTarget($('eq-overlay').querySelector('.modal'), function (f) { if (!st.abort) analyzeFile(f); });
  document.querySelectorAll('.eq-open').forEach(function (b) { makeDropTarget(b, function (f) { openBalance(); analyzeFile(f); }); });
  renderHistory();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

window.TMBalance = { COTE_AVIS: COTE_AVIS, open: openBalance, analyzeCurrent: function () { openBalance(); if (hasCardInProgress()) analyzeCurrentCard(); },
  startBackground: startBackground, texteEffet: texteEffet, cancel: cancelAnalysis, bgState: bgState, avis: function () { return st.result && st.fromCurrent && !autreCarte() ? st.result : null; }, revoir: revoirDernier, show: openBalance, compute: compute, panelHtml: panelHtml, applyManual: applyManual, manualStore: manualStore, manualSet: manualSet, expertActif: expertActif, expertSet: expertSet, expertStore: expertStore, LS_EXPERT: LS_EXPERT, sanitize: sanitize, bareme: function () { return { B: B, TAG: TAG_V, TARGET: TARGET, REQ: REQ }; }, kindFr: KIND_FR, currentCardText: currentCardText, currentCardB64: currentCardB64, hasCardInProgress: hasCardInProgress, similar: similar, features: features, siteSummary: siteSummary, buildSchema: buildSchema, buildSystemPrompt: buildSystemPrompt,
  render: function (r, preview) { st.fromCurrent = preview === 'current'; st.sig = st.sigOk = st.fromCurrent ? cardSig() : null; st.when = Date.now(); st.preview = preview === 'current' ? snapshotCurrent() : (preview || null); st.result = sanitize(r); st.applied = {}; st.on = {}; st.base = null; st.ecart0 = null; st.uses = null; st.count = null; st.adj = {}; st.calc = compute(st.result); renderResult(st.result, st.calc); showStep('result'); $('eq-overlay').classList.remove('hidden'); } };
})();
