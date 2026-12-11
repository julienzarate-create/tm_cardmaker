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
  card: [2, 'carte piochée'],
  // Session 4, points 135 et 137 : pioche ciblée, mesurée sur les cartes officielles (Système d'aqueducs 2,6, Agence spatiale rachetée 2,5…).
  card_targeted: [2.5, 'carte piochée avec un badge ou un type imposé'], card_choice: [4, 'carte piochée avec un badge au choix (Joker)'],
  temperature: [10, 'cran de température'], oxygen: [10, 'cran d’oxygène'], venus: [10, 'cran de Vénus'], tr: [10, 'NT'],
  ocean: [14, 'tuile Océan'], greenery: [19, 'tuile Forêt'], city: [16, 'tuile Cité'], space_city: [3, 'Cité dans l’espace'],
  special_tile: [4, 'tuile spéciale'], vp: [5, 'PV'],
  animal: [5, 'animal ajouté sur une autre carte'], microbe: [3.33, 'microbe ajouté sur une autre carte'], floater: [3.5, 'flotteur ajouté sur une autre carte'],
  colony: [13, 'colonie'], trade_fleet: [5, 'flotte marchande'], free_trade: [7, 'commerce gratuit'], delegate: [4, 'délégué'],
  vp_per_jovian: [15, '1 PV par badge Jovien'],
  // Session 4, points 133-134 : effets permanents mesurés sur des cartes officielles SANS prérequis (prix + 3 − reste de la carte).
  // Point 138 : acier et titane à la même valeur, celle qui colle le mieux à Alliages Avancés, Rego Plastics, Alliages de Mercure et PhoboLog.
  titanium_value: [5, 'valeur du titane +1'], steel_value: [5, 'valeur de l’acier +1'],
  discount_all: [7.5, 'réduction de 1 M€ sur toutes les cartes (Catapulte terrestre)'], discount_space: [3.5, 'réduction de 1 M€ sur les cartes Espace (Station spatiale)'],
  discount_venus: [2.5, 'réduction de 1 M€ sur les cartes Vénus (Relais vénusien)'], discount_earth: [1, 'réduction de 1 M€ sur les cartes Terre (Bureau terrien)'],
  req_adjust: [5, 'prérequis ajustés de ±2 (Technologie d’adaptation)'], sp_bonus: [4, '+3 M€ après chaque projet standard (Technologie standard)']
};
var TAGS = ['building', 'space', 'science', 'power', 'earth', 'jovian', 'venus', 'plant', 'microbe', 'animal', 'city', 'event', 'wild', 'moon', 'mars', 'clone', 'crime'];
var TAG_FR = { building: 'Construction', space: 'Espace', science: 'Science', power: 'Énergie', earth: 'Terre', jovian: 'Jovien', venus: 'Vénus',
  plant: 'Plante', microbe: 'Microbe', animal: 'Animal', city: 'Cité', event: 'Événement', wild: 'Joker', moon: 'Lune', mars: 'Mars', clone: 'Clone', crime: 'Crime' };
var TAG_DEFAULT = { science: [5, 'badge Science'], jovian: [2, 'badge Jovien'], wild: [7, 'badge Joker'], event: [0, 'badge Événement'], other: [1, 'autre badge'] };
// Réduction selon le prérequis, validée avec Julien le 9 décembre 2026. Elle s'applique à toute la carte SAUF ses PV.
// - Pistes (température, océans, oxygène, Vénus, NT, cités, colonies) : coefficient × avancement du prérequis sur sa piste
//   (0 % = début de partie, 100 % = fin). Coefficients mesurés sur les cartes officielles (partie hors PV).
// - Badges : selon le nombre de cartes à jouer pour les avoir (nombre demandé ÷ part des cartes qui portent ce badge).
// - Parti au pouvoir, prérequis maximum, autre : pourcentage fixe.
var REQ_DEFAULT = { none: [0, 'aucun'],
  temperature_min: [0.66, 'température minimum : coefficient'], ocean_min: [0.80, 'océans minimum : coefficient'],
  oxygen_min: [0.50, 'oxygène minimum : coefficient'], venus_min: [0.40, 'Vénus minimum : coefficient'],
  tr_min: [0.66, 'NT minimum : coefficient'], cities_own_min: [0.66, 'tes cités : coefficient'], cities_all_min: [0.66, 'cités en jeu : coefficient'],
  colonies_own_min: [0.66, 'tes colonies : coefficient'], colonies_all_min: [0.66, 'colonies en jeu : coefficient'],
  tag_min: [0, 'badges minimum'], party: [0.31, 'parti Turmoil au pouvoir (fixe)'], other_min: [0.20, 'autre prérequis minimum (fixe)'],
  max: [0.20, 'prérequis maximum, à jouer tôt (fixe)'] };
// Piste de chaque prérequis : [début de partie, fin de partie, unité].
var TRACK = { temperature_min: [-30, 8, '°C'], ocean_min: [0, 9, 'océan(s)'], oxygen_min: [0, 14, '% d’oxygène'], venus_min: [0, 30, '% de Vénus'],
  tr_min: [20, 45, 'NT'], cities_own_min: [0, 4, 'cité(s) à toi'], cities_all_min: [0, 12, 'cité(s) en jeu'],
  colonies_own_min: [0, 3, 'colonie(s) à toi'], colonies_all_min: [0, 10, 'colonie(s) en jeu'] };
// Badges demandés : réduction selon le nombre de cartes à jouer pour les obtenir.
var TAGREQ_DEFAULT = { t10: [0.20, 'badges : moins de 10 cartes à jouer'], t20: [0.28, 'badges : 10 à 19 cartes à jouer'],
  t30: [0.35, 'badges : 20 à 29 cartes à jouer'], t99: [0.38, 'badges : 30 cartes à jouer et plus'] };
// Part des cartes officielles (toutes extensions) qui portent chaque badge.
var TAG_SHARE = { building: 0.23, space: 0.212, science: 0.137, earth: 0.104, power: 0.082, plant: 0.076, venus: 0.072, moon: 0.071, city: 0.064,
  jovian: 0.047, crime: 0.047, microbe: 0.046, mars: 0.046, animal: 0.033, wild: 0.02, clone: 0.02, event: 0.2 };
// Réduction des grosses cartes, selon le coût.
var BIG_DEFAULT = { b10: [0.05, 'coût de 10 à 19 M€'], b20: [0.10, 'coût de 20 à 29 M€'], b30: [0.12, 'coût de 30 M€ et plus'] };
var TARGET_DEFAULT = { uses: [4, 'carte à action : rentable au bout de… utilisations'], prelude: [23, 'Prélude : valeur visée (M€)'], corporation: [60, 'corporation : valeur visée (M€)'] };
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
function tagValue(t) { return (TAG_V[t] || TAG_V.other)[0]; }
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
  if (k === 'tag_min') {
    var n = finite(q.amount) || 1, share = TAG_SHARE[q.tag] || 0.05, cards = n / share;
    var rate = cards < 10 ? TAGREQ.t10[0] : cards < 20 ? TAGREQ.t20[0] : cards < 30 ? TAGREQ.t30[0] : TAGREQ.t99[0];
    return { rate: rate, detail: plural(n, 'badge') + ' ' + (TAG_FR[q.tag] || '') + ' : tableau des badges' };
  }
  return { rate: REQ[k][0], detail: 'réduction fixe' };
}
function bigDiscount(cost) { return cost < 10 ? 0 : cost < 20 ? BIG.b10[0] : cost < 30 ? BIG.b20[0] : BIG.b30[0]; }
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
    required: ['cardFound', 'name', 'kind', 'cost', 'tags', 'items', 'requirement', 'scaling', 'engine', 'explanation', 'proposals'],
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
        required: ['kind', 'label', 'gain', 'uses', 'confident', 'reasoning'],
        properties: { kind: { type: 'string', enum: ['action', 'effect', 'resource_vp', 'discount'] }, label: { type: 'string' },
          gain: { type: 'number' }, uses: { type: 'number' }, confident: { type: 'boolean' }, reasoning: { type: 'string' } } }] },
      explanation: { type: 'string' },
      proposals: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['label', 'why', 'newCost'],
        properties: { label: { type: 'string' }, why: { type: 'string' }, newCost: nullableNum() } } }
    }
  };
}
function buildSystemPrompt() {
  var table = Object.keys(B).map(function (k) { return '- ' + k + ' : ' + fr(B[k][0]) + ' M€ (' + B[k][1] + ')'; }).join('\n');
  var REQ_HELP = { none: 'aucun prérequis', temperature_min: 'température minimum (amount = °C, ex. -10)', ocean_min: 'océans minimum (amount = nombre)',
    oxygen_min: 'oxygène minimum (amount = %)', venus_min: 'Vénus minimum (amount = %)', tr_min: 'NT minimum (amount = NT)',
    cities_own_min: 'nombre de cités À TOI (amount)', cities_all_min: 'nombre de cités EN JEU, tous joueurs (amount)',
    colonies_own_min: 'nombre de colonies À TOI (amount)', colonies_all_min: 'nombre de colonies EN JEU, tous joueurs (amount)',
    tag_min: 'badges minimum (amount = nombre de badges, tag = type de badge)', party: 'parti Turmoil au pouvoir ou délégués (amount = null)',
    other_min: 'autre prérequis minimum (amount = la quantité si elle existe)', max: 'n’importe quel prérequis MAXIMUM, à jouer tôt (amount = null)' };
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
    'Badges : Science ' + fr(TAG_V.science[0]) + ', Jovien ' + fr(TAG_V.jovian[0]) + ', Joker ' + fr(TAG_V.wild[0]) + ', Événement ' + fr(TAG_V.event[0]) + ', autres badges ' + fr(TAG_V.other[0]) + '.',
    '',
    'RÈGLES',
    '1. "items" = uniquement les effets immédiats de la carte (quand on la joue) : productions, ressources, crans de paramètres, NT, tuiles, PV fixes, ressources ajoutées sur une AUTRE carte, colonies, délégués… qty négative pour une perte (ex. -2 energy). Un effet qui retire des ressources à un adversaire ne compte pas.',
    '   EFFETS PERMANENTS À VALEUR FIXE : mets-les dans "items" (jamais dans "engine"), qty = ampleur de l’effet : titanium_value (« chaque titane vaut 1 M€ de plus » = qty 1, +2 = qty 2), steel_value (idem pour l’acier), discount_all (« vos cartes coûtent N M€ de moins » = qty N), discount_space / discount_venus / discount_earth (réduction de N M€ sur les cartes de ce badge = qty N), req_adjust (« prérequis ajustés de ±2 » = qty 1, ±4 = qty 2), sp_bonus (« gagnez 3 M€ après chaque projet standard » = qty 1). Si la carte n’a pas d’autre action ou effet, "engine" = null.',
    '   CARTES PIOCHÉES : card = pioche normale ; card_targeted = cartes révélées jusqu’à en avoir N avec un badge ou un type imposé (« 2 cartes avec un badge Espace », « 2 cartes Événement ») ; card_choice = même chose mais le joueur choisit le badge.',
    '   Une tuile Océan ou Forêt inclut déjà son cran de paramètre et son NT : ne les ajoute pas en plus. Les PV fixes de la carte vont dans la clé vp.',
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
    '   - "confident" = false si l’action ou l’effet est technique et que tu n’es pas sûr de sa valeur : le site montrera alors à l’utilisateur la valeur que l’effet devrait avoir pour que la carte soit équilibrée, et lui demandera si elle est cohérente.',
    '   - "uses" = ton estimation du nombre réaliste d’utilisations dans la partie (un seul nombre entier). Une partie dure environ 10 générations ; une carte à action se joue au tour 1 à 3, donc environ 8 utilisations, moins si le plateau la limite (9 océans pour toute la table, plafonds de température et d’oxygène) ou si le prérequis oblige à la jouer tard. Pour un effet déclenché, compte le nombre de déclenchements attendus. L’utilisateur peut ensuite changer ce nombre avec un curseur.',
    '   - Pour une corporation, l’effet ou l’action de la corporation va ici. "cost" = M€ de départ, "items" = ressources et productions de départ.',
    '4. "cost" = coût imprimé (null pour un Prélude).',
    '',
    'CALCUL QUE FERA LE SITE (pour que tes propositions soient cohérentes)',
    '- Carte verte ou rouge : coût conseillé = (PV + reste de la valeur × (1 - réduction du prérequis)) × (1 - réduction grosse carte) - 3 (achat de la carte), arrondi à la fin. La réduction du prérequis ne s’applique pas aux PV.',
    '  Réduction des grosses cartes : ' + pct(BIG.b10[0]) + ' de 10 à 19 M€, ' + pct(BIG.b20[0]) + ' de 20 à 29 M€, ' + pct(BIG.b30[0]) + ' à 30 M€ et plus.',
    '  Réduction du prérequis : coefficient × avancement du prérequis sur sa piste (ex. température : ' + pct(REQ.temperature_min[0]) + ' × avancement entre -30 °C et +8 °C ; océans : ' + pct(REQ.ocean_min[0]) + ' × avancement de 0 à 9). Badges : de ' + pct(TAGREQ.t10[0]) + ' à ' + pct(TAGREQ.t99[0]) + ' selon la rareté et le nombre. Maximum : ' + pct(REQ.max[0]) + '.',
    '- Carte bleue avec action ou effet : « rentable au bout de X utilisations » = (coût + 3 - valeur immédiate) ÷ gain par utilisation. Cible : ' + tMid + ' utilisations. Avec un prérequis, la même décote que pour les autres cartes s’applique à la valeur hors PV (immédiat + gain × ' + tMid + '). Référence officielle : Pompage de l’Aquifère (coût 18, 8 M€ → 1 tuile Océan) = 4 utilisations.',
    '- Prélude : valeur totale visée ' + fr(TARGET.prelude[0]) + ' M€.',
    '- Corporation : M€ de départ + ressources + productions + effet (gain × utilisations) ≈ ' + fr(TARGET.corporation[0]) + ' M€.',
    '',
    '"explanation" : 2 à 4 phrases en français simple, sur ce qui rend la carte forte ou faible.',
    '"proposals" : 2 ou 3 ajustements concrets pour qu’elle soit équilibrée (changer le coût, un nombre, le prérequis…). Change une seule chose par proposition. newCost = nouveau coût si la proposition change le coût, sinon null. Si la carte est déjà équilibrée, propose de petites variantes et dis-le.',
    'Si l’image ne montre pas de carte Terraforming Mars, cardFound = false.'
  ].join('\n');
}

var st = { abort: null, result: null, calc: null, preview: null, uses: null, count: null };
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
  $('eq-again').style.display = name === 'result' ? '' : 'none';
}
function renderStats() {
  var sh = S(), el = $('eq-stats'); if (!el || !sh) return;
  var s = sh.getStats();
  el.textContent = s.count ? (s.count + ' analyse(s) (import et équilibrage), ' + sh.fmtUsd(s.usd) + ' au total, ' + sh.fmtUsd(s.usd / s.count) + ' en moyenne.') : 'Aucune analyse pour l’instant.';
}
function openBalance() {
  var sh = S();
  if (!sh) { alert('Le module d’import n’est pas chargé.'); return; }
  $('eq-key').value = lsGet(sh.lsKey) || '';
  var sel = $('eq-model');
  sel.innerHTML = Object.keys(sh.models).map(function (k) { return '<option value="' + k + '">' + esc(sh.models[k].label) + '</option>'; }).join('');
  sel.value = sh.models[lsGet(sh.lsModel)] ? lsGet(sh.lsModel) : 'claude-opus-5-5';
  renderStats(); status(''); showStep('pick');
  $('eq-overlay').classList.remove('hidden');
}
function closeBalance() { if (st.abort) { st.abort.abort(); st.abort = null; } $('eq-overlay').classList.add('hidden'); }

function hasCardInProgress() {
  return typeof aLayers !== 'undefined' && Object.keys(aLayers).length > 0 && $('start-screen') && $('start-screen').style.display === 'none';
}
function currentCardB64() {
  var c = $('cmcanvas');
  return withCleanCanvas(function () { return c.toDataURL('image/jpeg', 0.9).split(',')[1]; });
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
    else if (l.type === 'userFile') out.push('- Image importée (illustration)' + pos);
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
  return TMClaude.appeler({ key: key, model: model, maxTokens: 8000, effort: 'medium', signal: signal, system: buildSystemPrompt, schema: buildSchema,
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
  var model = $('eq-model').value; lsSet(sh.lsModel, model);
  showStep('busy'); status('');
  st.abort = new AbortController();
  var signal = st.abort.signal;
  callClaude(key, model, src, signal).then(function (r) {
    st.abort = null;
    if (!r.res.ok) throw new Error(sh.apiErrorMessage(r.res, r.data));
    var cost = sh.usageCost(model, r.data.usage); sh.addStats(cost); renderStats();
    if (r.data.stop_reason === 'refusal') throw new Error('Claude a refusé d’analyser cette image.');
    var text = (r.data.content || []).filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('');
    var res;
    try { res = sh.extractJson(text); } catch (e) { throw new Error('Réponse illisible (' + (r.data.stop_reason || 'inconnue') + '). Réessaie.'); }
    res = sanitize(res);
    if (!res.cardFound) throw new Error('Aucune carte Terraforming Mars trouvée.');
    st.result = res; st.uses = null; st.count = null; st.calc = compute(res);
    saveHistory(res, st.preview);
    renderResult(res, st.calc);
    showStep('result');
    status('Analyse terminée (' + sh.fmtUsd(cost) + ').');
  }).catch(function (e) {
    st.abort = null;
    if (e && e.name === 'AbortError') { status('Analyse annulée.'); showStep('pick'); return; }
    var m = (e && e.message) || String(e);
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) m = 'Connexion impossible à l’API Anthropic (réseau ou blocage du navigateur).';
    status(m, true); showStep('pick');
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
      st.preview = e.img || null; st.result = res; st.uses = null; st.count = null; st.calc = compute(res);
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
  fileB64(f).then(function (b64) { st.preview = 'data:image/jpeg;base64,' + b64; analyze({ b64: b64, text: '' }); }, function (e) { status(e.message, true); });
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
      gain: g, uses: Math.max(0, Math.round(u)), confident: eng.confident !== false, reasoning: String(eng.reasoning || '') };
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
      return { kind: REQ[q.kind] ? q.kind : 'none', label: String(q.label || ''), amount: finite(q.amount), tag: TAGS.indexOf(q.tag) >= 0 ? q.tag : null };
    })(r.requirement),
    scaling: (function (sc) {
      if (!sc || typeof sc !== 'object' || finite(sc.perUnit) === null) return null;
      return { label: String(sc.label || ''), unit: String(sc.unit || 'unités'), perUnit: sc.perUnit, count: Math.max(0, Math.round(finite(sc.count) || 0)) };
    })(r.scaling),
    engine: eng, explanation: String(r.explanation || ''),
    proposals: (Array.isArray(r.proposals) ? r.proposals : []).slice(0, 3).map(function (p) {
      p = p || {}; return { label: String(p.label || ''), why: String(p.why || ''), newCost: finite(p.newCost) };
    })
  };
}

// ---------- Calcul (une seule valeur, arrondie à la fin) ----------
// usesOverride : nombre d'utilisations choisi avec le curseur ; countOverride : compte choisi pour une production « par … ».
function compute(r, usesOverride, countOverride) {
  var lines = [], unknown = [], gain = 0, loss = 0, vpNet = 0;
  function add(l) { lines.push(l); if (l.v >= 0) gain += l.v; else loss -= l.v; if (l.vp) vpNet += l.v; }
  r.items.forEach(function (it) {
    var v, detail;
    if (it.key === 'other') {
      v = it.estimate || 0;
      unknown.push(it.label || 'élément inconnu');
      detail = 'estimation de Claude';
    } else {
      v = it.qty * B[it.key][0];
      detail = fr(it.qty) + ' × ' + fr(B[it.key][0]);
    }
    add({ label: it.label || (it.key === 'other' ? 'élément inconnu' : B[it.key][1]), v: v, detail: detail, unknown: it.key === 'other', vp: it.key === 'vp' });
  });
  r.tags.forEach(function (t) { add({ label: 'Badge ' + (TAG_FR[t] || t), v: tagValue(t), detail: '' }); });
  var sc = r.scaling, count = 0;
  if (sc) {
    count = finite(countOverride) !== null ? countOverride : sc.count;
    add({ label: sc.label || ('par ' + sc.unit), v: sc.perUnit * count, detail: fr(sc.perUnit) + ' × ' + count + ' ' + sc.unit, scaling: true });
  }
  var val = gain - loss;
  var rq = reqReduction(r.requirement);
  var c = { lines: lines, unknown: unknown, value: val, gain: gain, loss: loss, vp: vpNet, req: rq, reqLabel: (REQ[r.requirement.kind] || REQ.none)[1],
    mode: 'project', count: count, scaling: sc };
  var printed = r.cost;
  c.paid = printed !== null ? printed + 3 + loss : null;
  var eng = r.engine && r.engine.gain > 0 ? r.engine : null;
  var uses = eng ? (finite(usesOverride) !== null ? usesOverride : eng.uses) : 0;
  c.uses = uses;
  if (r.kind === 'prelude') {
    c.mode = 'prelude';
    var tp = TARGET.prelude[0];
    c.verdict = val < tp - 5 ? ['bad', 'Prélude faible'] : val > tp + 7 ? ['bad', 'Prélude trop fort'] : val < tp - 2 ? ['warn', 'Prélude un peu faible'] : val > tp + 5 ? ['warn', 'Prélude un peu fort'] : ['ok', 'Prélude équilibré'];
    c.headline = 'Valeur totale : ' + fr(Math.round(val)) + ' M€ (valeur visée : ' + fr(tp) + ' M€).';
    return c;
  }
  if (r.kind === 'corporation') {
    c.mode = 'corporation';
    var start = printed || 0, tc = TARGET.corporation[0];
    c.start = start;
    c.engineValue = eng ? eng.gain * uses : 0;
    c.total = start + val + c.engineValue;
    var t = c.total;
    c.verdict = t > tc + 10 ? ['bad', 'Corporation trop forte'] : t > tc + 5 ? ['warn', 'Corporation un peu forte'] : t < tc - 10 ? ['bad', 'Corporation trop faible'] : t < tc - 5 ? ['warn', 'Corporation un peu faible'] : ['ok', 'Corporation équilibrée'];
    c.headline = 'Valeur totale : ' + fr(Math.round(t)) + ' M€ (valeur visée : ' + fr(tc) + ' M€).';
    c.startAdvice = Math.max(0, Math.round(tc - val - c.engineValue));
    // Valeur que l'effet doit avoir pour atteindre la cible, et nombre d'utilisations pour y arriver.
    c.effectNeeded = tc - start - val;
    if (eng) c.usesToTarget = c.effectNeeded <= 0 ? 0 : Math.ceil(c.effectNeeded / eng.gain);
    return c;
  }
  if (r.kind === 'active' && eng) {
    c.mode = 'engine';
    var withReq = r.requirement.kind !== 'none';
    var tMid = Math.max(1, TARGET.uses[0]), tLo = Math.max(1, tMid - 1), tHi = tMid + 1;
    c.target = [tLo, tMid, tHi];
    var g = eng.gain;
    c.gain1 = g;
    if (printed !== null) {
      var price = printed + 3;
      c.price = price;
      c.x = Math.max(0, Math.ceil(Math.max(0, price - val) / g));
      var x = c.x;
      c.verdict = x <= tLo - 1 ? ['bad', 'Trop forte'] : x < tLo ? ['warn', 'Un peu forte'] : x <= tHi ? ['ok', 'Équilibrée'] : x <= tHi + 1 ? ['warn', 'Un peu chère'] : ['bad', 'Trop chère'];
      c.headline = 'Rentable au bout de ' + plural(x, 'utilisation') + ' (cible : ' + tMid + ', équilibrée de ' + tLo + ' à ' + tHi + ').';
      c.bilanAt = function (u) { return val + g * Math.max(0, u) - price; };
      c.net = c.bilanAt(uses);
      c.gained = gain + g * uses;
      if (uses < x) c.usesWarn = 'Avec ' + plural(uses, 'utilisation') + ', la carte n’est jamais rentable.';
      var cat = function (n) { return n < 0 ? 0 : n <= price * 0.5 ? 1 : 2; };
      c.netMinus = c.bilanAt(uses - 2); c.netPlus = c.bilanAt(uses + 2);
      c.variance = Math.abs(cat(c.netPlus) - cat(c.netMinus)) >= 2;
      // Valeur que l'action devrait rapporter pour être rentable pile à la cible.
      c.gainNeeded = Math.max(0, (price - val) / tMid);
    }
    // Session 4, point 132 : même décote que les autres cartes (% de la valeur hors PV), sur la valeur
    // « immédiate + action × utilisations visées ».
    var v0 = tMid * g + val, red = (v0 - vpNet) * rq.rate;
    c.cost = Math.max(0, Math.round(v0 - red - 3));
    if (withReq) {
      c.reqCost = { value0: v0, vp: vpNet, rate: rq.rate, eur: red, value1: v0 - red, cost: c.cost, extra: 'action comptée ' + tMid + ' fois' };
      if (printed !== null) {
        var dd = printed - c.cost;
        c.verdict = Math.abs(dd) <= 1 ? ['ok', 'Équilibrée'] : dd > 3 ? ['bad', 'Trop chère'] : dd > 0 ? ['warn', 'Un peu chère'] : dd < -3 ? ['bad', 'Trop forte'] : ['warn', 'Un peu forte'];
        c.headline = 'Coût conseillé : ' + c.cost + ' M€ (coût actuel : ' + printed + '). ' + c.headline;
      }
    }
    return c;
  }
  // Carte verte, rouge, ou bleue sans action chiffrable.
  // Valeur ajustée = (PV + reste × (1 - réduction du prérequis)) × (1 - réduction grosse carte).
  function adjusted(v) {
    var nonVp = v - vpNet, afterReq = vpNet + nonVp * (1 - rq.rate);
    var b = bigDiscount(afterReq - 3), a = afterReq * (1 - b);
    if (bigDiscount(a - 3) < b) { b = bigDiscount(a - 3); a = afterReq * (1 - b); }
    return { afterReq: afterReq, big: b, adj: a, redReq: nonVp * rq.rate, redBig: afterReq * b };
  }
  var A = adjusted(val);
  c.big = A.big; c.redReq = A.redReq; c.redBig = A.redBig; c.adjusted = A.adj;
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
    c.verdict = Math.abs(d) <= 1 ? ['ok', 'Équilibrée'] : d > 3 ? ['bad', 'Trop chère'] : d > 0 ? ['warn', 'Un peu chère'] : d < -3 ? ['bad', 'Trop forte'] : ['warn', 'Un peu forte'];
    // Production « par … » : à partir de combien la carte devient rentable.
    if (sc && sc.perUnit > 0) {
      c.breakEven = null;
      for (var n = 0; n <= 40; n++) { if (adjusted(val - sc.perUnit * count + sc.perUnit * n).adj >= printed + 3) { c.breakEven = n; break; } }
    }
  }
  c.headline = 'Coût conseillé : ' + c.cost + ' M€' + (printed !== null ? ' (coût actuel : ' + printed + ')' : '') + '.';
  return c;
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
  if (r.requirement.kind === 'max') f.req_max = 1; else if (r.requirement.kind !== 'none') f['req_' + r.requirement.kind] = 1;
  if (r.engine) f[{ action: 'eng_action', effect: 'eng_effect', resource_vp: 'vp_per_resource', discount: 'discount' }[r.engine.kind]] = 1;
  return f;
}
var KIND_CODE = { automated: 'P', event: 'E', active: 'A', prelude: 'R', corporation: 'C' };
// Session 4, point 136 : on ne compare qu'avec les extensions officielles en boîte (pas Underworld, Pathfinders, la Lune, Ares).
var OFFICIAL_SETS = { 'Base': 1, 'Prélude': 1, 'Prélude 2': 1, 'Vénus': 1, 'Colonies': 1, 'Turmoil': 1, 'Promo': 1 };
function similar(r) {
  var db = (window.TM_OFFICIAL_CARDS || []).filter(function (c) { return OFFICIAL_SETS[c.m]; });
  var f = features(r), fk = Object.keys(f), code = KIND_CODE[r.kind];
  if (!fk.length) return [];
  var group = (code === 'R' || code === 'C') ? [code] : ['P', 'E', 'A'];
  return db.filter(function (c) { return group.indexOf(c.k) >= 0; }).map(function (c) {
    var inter = 0; c.x.forEach(function (x) { if (f[x]) inter++; });
    var union = fk.length + c.x.length - inter;
    var score = union ? inter / union : 0;
    if (c.k === code) score += 0.1;
    if (r.cost !== null && c.c !== null) score -= Math.min(0.15, Math.abs(c.c - r.cost) / 100);
    return { c: c, s: score, inter: inter };
  }).filter(function (o) { return o.inter > 0; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 3);
}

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
  st.calc = compute(st.result, st.uses, st.count);
  renderResult(st.result, st.calc);
  status('Coût changé en ' + Math.round(newCost) + ' sur la carte (Ctrl+Z pour annuler).');
}

// ---------- Affichage ----------
function verdictHtml(r, c) {
  var v = c.verdict || ['none', 'Pas de coût imprimé lu'];
  return '<div class="eq-verdict eq-v-' + v[0] + '"><b>' + esc(v[1]) + '</b> · ' + esc(r.name || 'Carte sans nom') + ' (' + esc(KIND_FR[r.kind]) + ')<br>' + esc(c.headline || '') + '</div>';
}
// Ligne de tableau.
function row(label, v, detail, cls) {
  return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + label + (detail ? ' <span class="eq-muted">(' + esc(detail) + ')</span>' : '') + '</td><td class="n">' + v + '</td></tr>';
}
function money(v) { return esc(fr(v)) + ' M€'; }
// Blocs COÛT et GAIN, puis bilan. Tout change en direct avec les curseurs.
function reqCostHtml(r, c) {
  // Session 4, point 132 : valeur sans prérequis − décote (en % de la valeur hors PV) = valeur avec prérequis.
  var q = c.reqCost; if (!q) return '';
  var lab = esc(r.requirement.label || c.reqLabel);
  var h = '<div class="eq-sec eq-reqcost"><div class="eq-lab">Prérequis : ' + lab + '</div><table class="eq-tab">';
  h += row('Valeur de la carte sans prérequis', money(q.value0), q.extra || '');
  h += row('Décote du prérequis', '−' + money(q.eur), pct(q.rate) + ' de la valeur hors PV, ' + fr(q.value0 - q.vp) + ' M€');
  h += row('<b>Valeur avec le prérequis</b>', '<b>' + money(q.value1) + '</b>');
  if (q.big) h += row('Réduction des grosses cartes', '−' + money(q.big));
  h += row('<b>Coût conseillé</b>', '<b>' + q.cost + ' M€</b>', 'valeur' + (q.big ? ' après réduction' : '') + ' − 3 (achat de la carte), arrondi');
  h += '</table>';
  if (q.vp) h += '<p class="eq-muted">Les PV ne subissent pas la décote : ils comptent autant si la carte est jouée tard.</p>';
  return h + '</div>';
}
function liveHtml(r, c) {
  var h = [reqCostHtml(r, c)], neg = c.lines.filter(function (l) { return l.v < 0; }), pos = c.lines.filter(function (l) { return l.v >= 0; });
  var lineHtml = function (l) { return row((l.unknown ? '⚠️ ' : '') + esc(l.label), money(Math.abs(l.v)), l.detail); };
  // COÛT
  h.push('<div class="eq-sec"><div class="eq-lab">Coût : ce que la carte te fait payer</div><table class="eq-tab">');
  if (c.mode === 'project' || c.mode === 'engine') {
    if (r.cost !== null) { h.push(row('Coût imprimé', money(r.cost))); h.push(row('Achat de la carte', money(3))); }
    else h.push(row('Coût imprimé', '<span class="eq-muted">non lu</span>'));
  }
  neg.forEach(function (l) { h.push(lineHtml(l)); });
  if (!neg.length && c.mode !== 'project' && c.mode !== 'engine') h.push(row('Rien à payer', '0 M€'));
  var paid = (c.mode === 'project' || c.mode === 'engine') && r.cost !== null ? c.paid : c.loss;
  h.push(row('<b>Total coût</b>', '<b>' + money(paid) + '</b>'));
  h.push('</table></div>');
  // GAIN
  h.push('<div class="eq-sec"><div class="eq-lab">Gain : ce que la carte te rapporte</div><table class="eq-tab">');
  if (c.mode === 'corporation') h.push(row('M€ de départ', money(c.start)));
  pos.forEach(function (l) { h.push(lineHtml(l)); });
  var gained;
  if (c.mode === 'engine') {
    h.push(row(esc(r.engine.label || 'Action'), money(c.gain1 * c.uses), fr(c.gain1) + ' × ' + plural(c.uses, 'utilisation')));
    gained = c.gain + c.gain1 * c.uses;
  } else if (c.mode === 'corporation') {
    if (c.engineValue) h.push(row(esc(r.engine.label || 'Effet'), money(c.engineValue), fr(r.engine.gain) + ' × ' + plural(c.uses, 'utilisation')));
    gained = c.start + c.gain + c.engineValue;
  } else if (c.mode === 'project') {
    if (c.redReq) h.push(row('Réduction du prérequis : ' + esc(r.requirement.label || c.reqLabel), '−' + money(c.redReq), pct(c.req.rate) + ' de la valeur hors PV ; ' + c.req.detail));
    if (c.redBig) h.push(row('Réduction des grosses cartes', '−' + money(c.redBig), pct(c.big)));
    gained = c.gained;
  } else gained = c.gain;
  h.push(row('<b>Total gain</b>', '<b>' + money(gained) + '</b>'));
  h.push('</table></div>');
  // BILAN
  var hasPrice = (c.mode === 'project' || c.mode === 'engine') && r.cost !== null;
  if (hasPrice) {
    var n = gained - paid;
    h.push('<p>Bilan (gain − coût) : <b class="' + (n >= 0 ? 'eq-good' : 'eq-warn') + '">' + fmtSigned(n) + ' M€</b></p>');
  } else if (c.mode === 'prelude') {
    h.push('<p>Valeur (gain − coût) : <b>' + money(c.value) + '</b> pour une cible de ' + fr(TARGET.prelude[0]) + ' M€.</p>');
  } else if (c.mode === 'corporation') {
    h.push('<p>Valeur totale : <b>' + money(c.total) + '</b> pour une cible de ' + fr(TARGET.corporation[0]) + ' M€. M€ de départ conseillés : <b>' + c.startAdvice + '</b>.</p>');
  }
  if (c.mode === 'project') h.push('<p>Coût conseillé : <b>' + c.cost + ' M€</b> <span class="eq-muted">(' + esc(fr(c.exact)) + ' avant arrondi : gain après réductions − 3)</span></p>');
  if (c.mode === 'engine' && c.cost !== undefined) h.push('<p>Coût conseillé : <b>' + c.cost + ' M€</b> <span class="eq-muted">(rentable pile au bout de ' + c.target[1] + ' utilisations)</span></p>');
  if (c.scaling && c.breakEven !== undefined) {
    h.push('<p>' + (c.breakEven === null ? '<span class="eq-warn">Jamais rentable, même avec 40 ' + esc(c.scaling.unit) + '.</span>' :
      'Rentable à partir de <b>' + c.breakEven + ' ' + esc(c.scaling.unit) + '</b>.') + '</p>');
  }
  if (c.usesWarn) h.push('<p class="eq-warn">' + esc(c.usesWarn) + '</p>');
  if (c.variance) h.push('<p class="eq-warn">⚠️ Grosse variance : avec ' + plural(Math.max(0, c.uses - 2), 'utilisation') + ', le bilan est de ' + fmtSigned(Math.round(c.netMinus)) +
    ' M€ ; avec ' + plural(c.uses + 2, 'utilisation') + ', il est de ' + fmtSigned(Math.round(c.netPlus)) + ' M€. La force de la carte dépend beaucoup du moment où on la joue.</p>');
  return h.join('');
}
function updateLive() {
  if (!st.result) return;
  st.calc = compute(st.result, st.uses, st.count);
  var vb = $('eq-verdict-box'), lv = $('eq-live'), uv = $('eq-uses-val'), cv = $('eq-count-val');
  if (vb) vb.innerHTML = verdictHtml(st.result, st.calc);
  if (lv) lv.innerHTML = liveHtml(st.result, st.calc);
  if (uv) uv.textContent = st.calc.uses;
  if (cv) cv.textContent = st.calc.count;
}
function renderResult(r, c) {
  var h = [];
  h.push('<div id="eq-verdict-box">' + verdictHtml(r, c) + '</div>');
  if (c.unknown.length) h.push('<p class="eq-warn">⚠️ Élément(s) absent(s) du barème, valeur estimée par Claude, attention : ' + esc(c.unknown.join(', ')) + '.</p>');
  // Effet difficile à chiffrer : valeur qu'il devrait avoir.
  if (c.mode === 'engine' && c.gainNeeded !== undefined) {
    var conf = !r.engine || r.engine.confident !== false;
    h.push('<p class="' + (conf ? 'eq-muted' : 'eq-warn') + '">' + (conf ? '' : '⚠️ Claude n’est pas sûr de la valeur de cette action. ') +
      'Si on enlève tout le reste de la carte, l’action doit rapporter <b>' + fr(c.gainNeeded) + ' M€</b> par utilisation pour être rentable au bout de ' + plural(c.target[1], 'utilisation') +
      ' (Claude l’estime à ' + fr(c.gain1) + ' M€).' + (conf ? '' : ' Est-ce cohérent pour toi ?') + '</p>');
  }
  if (c.mode === 'corporation') {
    var confC = !r.engine || r.engine.confident !== false;
    h.push('<p class="' + (confC ? 'eq-muted' : 'eq-warn') + '">' + (confC ? '' : '⚠️ Claude n’est pas sûr de la valeur de l’effet. ') +
      'Pour atteindre ' + fr(TARGET.corporation[0]) + ' M€, l’effet doit valoir <b>' + fr(Math.max(0, c.effectNeeded)) + ' M€</b> sur la partie' +
      (c.usesToTarget !== undefined ? ', soit ' + plural(c.usesToTarget, 'utilisation') + ' à ' + fr(r.engine.gain) + ' M€' : '') + '.' + (confC ? '' : ' Est-ce cohérent pour toi ?') + '</p>');
  }
  var sliders = [];
  if (r.engine && r.engine.gain > 0 && ((c.mode === 'engine' && c.price !== undefined) || c.mode === 'corporation')) {
    sliders.push('<div class="eq-uses"><label for="eq-uses">Nombre d’utilisations dans la partie : <b id="eq-uses-val">' + c.uses + '</b></label>' +
      '<input type="range" id="eq-uses" min="0" max="15" step="1" value="' + Math.min(15, c.uses) + '">' +
      '<span class="eq-muted">Estimation de Claude : ' + r.engine.uses + '. Bouge le curseur selon le moment où tu penses jouer la carte.</span></div>');
  }
  if (r.scaling) {
    sliders.push('<div class="eq-uses"><label for="eq-count">' + esc(r.scaling.label || 'Nombre') + ' : <b id="eq-count-val">' + c.count + '</b> ' + esc(r.scaling.unit) + '</label>' +
      '<input type="range" id="eq-count" min="0" max="20" step="1" value="' + Math.min(20, c.count) + '">' +
      '<span class="eq-muted">Estimation de Claude : ' + r.scaling.count + '. Bouge le curseur pour voir la valeur selon le nombre.</span></div>');
  }
  h.push(sliders.join(''));
  h.push('<div id="eq-live">' + liveHtml(r, c) + '</div>');
  if (r.requirement.kind !== 'none' && (c.mode === 'prelude' || c.mode === 'corporation')) h.push('<p class="eq-muted">Prérequis : ' + esc(r.requirement.label || c.reqLabel) + ' (pris en compte par Claude).</p>');

  if (r.engine) {
    var e = r.engine;
    h.push('<div class="eq-sec"><div class="eq-lab">' + ({ action: 'Action', effect: 'Effet permanent', resource_vp: 'PV par ressource', discount: 'Réduction de coût' }[e.kind]) + ' : ' + esc(e.label) + '</div>' +
      '<p>Gain net par utilisation : <b>' + esc(fr(e.gain)) + ' M€</b> <span class="eq-muted">(calculé par Claude avec le barème)</span></p>');
    h.push('<p class="eq-muted">' + esc(e.reasoning) + '</p></div>');
  }
  if (r.explanation) h.push('<div class="eq-sec"><div class="eq-lab">Analyse de Claude</div><p>' + esc(r.explanation) + '</p></div>');

  if (r.proposals.length) {
    var canApply = !!findCostLayer(r.cost);
    h.push('<div class="eq-sec"><div class="eq-lab">Propositions</div>');
    r.proposals.forEach(function (p) {
      h.push('<div class="eq-prop"><b>' + esc(p.label) + '</b><br><span class="eq-muted">' + esc(p.why) + '</span>' +
        (p.newCost !== null && canApply && p.newCost !== r.cost ? '<br><button class="btn btn-g" type="button" data-eq-cost="' + p.newCost + '">Appliquer : coût ' + esc(Math.round(p.newCost)) + '</button>' : '') + '</div>');
    });
    if (!canApply) h.push('<p class="eq-muted">Le bouton « Appliquer » apparaît pour les propositions de coût quand tu analyses la carte en cours.</p>');
    h.push('</div>');
  }

  var sims = similar(r);
  h.push('<div class="eq-sec"><div class="eq-lab">Cartes officielles proches</div>');
  if (!sims.length) h.push('<p class="eq-muted">Aucune carte officielle proche trouvée.</p>');
  sims.forEach(function (o) {
    var cc = o.c;
    h.push('<div class="eq-sim"><b>' + esc(cc.f || cc.n) + '</b>' + (cc.f ? ' <span class="eq-muted">(' + esc(cc.n) + ')</span>' : '') +
      ' · ' + (cc.k === 'C' ? esc(cc.c) + ' M€ de départ' : cc.k === 'R' ? 'Prélude' : 'coût ' + esc(cc.c)) + ' · ' + esc(cc.m) +
      (cc.q ? ' · prérequis : ' + esc(cc.q) : '') + '<br><span class="eq-muted">' + esc(cc.d) + '</span></div>');
  });
  h.push('<p class="eq-muted">Liste issue du projet open source terraforming-mars (licence GPL-3.0).</p></div>');

  var box = $('eq-result');
  box.innerHTML = h.join('');
  showPreview();
  box.querySelectorAll('[data-eq-cost]').forEach(function (b) { b.onclick = function () { applyCost(Number(b.getAttribute('data-eq-cost'))); }; });
  var sl = $('eq-uses');
  if (sl) sl.oninput = function () { st.uses = Number(sl.value); updateLive(); };
  var sc = $('eq-count');
  if (sc) sc.oninput = function () { st.count = Number(sc.value); updateLive(); };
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
      h.push('<label class="eq-locked"><span>' + esc(tbl[k][1]) + '</span><input type="number" disabled value="' + Math.round(tbl[k][0] * mul * 1000) / 1000 + '"></label>');
    });
    h.push('</div>');
  });
  box.innerHTML = h.join('');
}
// Tableau « badge × nombre de badges -> décote en % de la valeur hors PV » (règle du 9 décembre, rareté des badges).
var TAGREQ_ROWS = [['Science', ['science']], ['Terre', ['earth']], ['Énergie, Plante, Vénus', ['power', 'plant', 'venus']], ['Cité', ['city']],
  ['Jovien, Microbes', ['jovian', 'microbe']], ['Animaux', ['animal']], ['Construction, Espace', ['building', 'space']]];
function tagReqRate(tag, n) { return reqReduction({ kind: 'tag_min', amount: n, tag: tag }).rate; }
function tagReqTableHtml() {
  var h = '<div class="eq-lab" style="margin-top:8px">Prérequis de badges : décote en % de la valeur hors PV</div><table class="eq-tab eq-locked-tab"><tr><td>Badges demandés</td>';
  for (var n = 1; n <= 6; n++) h += '<td class="n">' + (n < 6 ? n : '6 et +') + '</td>';
  h += '</tr>';
  TAGREQ_ROWS.forEach(function (rw) {
    h += '<tr><td>' + esc(rw[0]) + '</td>';
    for (var n = 1; n <= 6; n++) h += '<td class="n">' + Math.round(tagReqRate(rw[1][0], n) * 100) + ' %</td>';
    h += '</tr>';
  });
  return h + '</table>';
}
function baremeChanged() {
  loadBareme(); renderBareme();
  if (st.result && $('eq-step-result').style.display !== 'none') { st.calc = compute(st.result, st.uses, st.count); renderResult(st.result, st.calc); }
}

// ---------- Câblage ----------
function init() {
  document.querySelectorAll('.eq-open').forEach(function (b) { b.addEventListener('click', function (ev) { ev.preventDefault(); openBalance(); }); });
  $('eq-close').onclick = closeBalance;
  renderBareme();
  $('eq-cancel').onclick = function () { if (st.abort) st.abort.abort(); };
  $('eq-again').onclick = function () { showStep('pick'); status(''); };
  $('eq-key').onchange = function () { var sh = S(); if (sh) lsSet(sh.lsKey, (this.value || '').trim() || null); };
  $('eq-current').onclick = function () {
    if (!hasCardInProgress()) { status('Aucune carte en cours : crée ou ouvre une carte, ou choisis une image.', true); return; }
    var src = { b64: null, text: currentCardText() };
    // Si le navigateur interdit de lire le dessin (site ouvert en fichier local), on envoie seulement la liste des calques.
    try { src.b64 = currentCardB64(); } catch (e) { src.b64 = null; }
    try { st.preview = snapshotCurrent(); } catch (e) { st.preview = null; }
    analyze(src);
  };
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

window.TMBalance = { open: openBalance, compute: compute, sanitize: sanitize, bareme: function () { return { B: B, TAG: TAG_V, TARGET: TARGET, REQ: REQ }; }, kindFr: KIND_FR, currentCardText: currentCardText, currentCardB64: currentCardB64, hasCardInProgress: hasCardInProgress, similar: similar, buildSchema: buildSchema, buildSystemPrompt: buildSystemPrompt,
  render: function (r, preview) { st.preview = preview === 'current' ? snapshotCurrent() : (preview || null); st.result = sanitize(r); st.uses = null; st.count = null; st.calc = compute(st.result); renderResult(st.result, st.calc); showStep('result'); $('eq-overlay').classList.remove('hidden'); } };
})();
