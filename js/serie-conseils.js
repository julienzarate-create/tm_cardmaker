// Points 344 à 356 (24 décembre 2026) : les CALCULS de « Analyser la série » (aucun affichage ici ; la fenêtre est js/analyse-serie.js).
//  - mesures(cartes, reference, options) : toutes les statistiques, chacune avec sa valeur, celle des cartes officielles et sa couleur ;
//  - tolérance (405 à 407, 412) : UNE SEULE règle, v = réglage de 1 à 20 % (10 d'office). Vert si l'écart ≤ v % de la valeur officielle, jamais moins
//    d'une carte et demie ; orange jusqu'à 2,5 fois plus, rouge au-delà. Elle décide de tout, moyennes et médiane comprises ;
//  - solutions(...) : le MINIMUM de cartes à retoucher ou à créer pour qu'une statistique passe au vert (352) ; une carte retouchée règle
//    plusieurs statistiques à la fois si possible ; jamais de conseil de changer un coût (347) ni de carte « déséquilibrée » (352) ;
//  - appliquer(cartes, solutions) : la série telle qu'elle serait si on faisait les solutions cochées (« Si tu fais ça ») ;
//  - creations(...) (373) : les cartes types qui répondent aux solutions « créer » cochées : LE MOINS de cartes possible (449) :
//    une carte répond à plusieurs cases à la fois ; chaque case garde au moins le nombre de cartes qu'elle annonce, en abîmant le moins
//    possible les autres statistiques ; le reste de la carte est choisi pour combler aussi d'autres manques ;
//  - action(mesure) (360) : quoi faire, en quelques mots, pour qu'une statistique revienne au vert ;
//  - note(mesures, cartes) (708) : part de 10, retire des points par écart, blocage à 4 (extension jouée trop diluée ; plus les cartes mortes depuis le point 756) ; détails dans LISEZMOI ;
//    problemes(...) et risques(...) (390, 392, 394, 426) : les 3 plus gros problèmes, les 3 plus gros risques ;
//  - accepter(M, G) et freins(M) (646) : écarts acceptés par Julien (solutions refusées), qui ne retirent plus rien à la note (708) ; ce qui retient encore la note ;
//  - fourchette(lettres) (430 à 436, 444) : référence à fourchettes ; chaque statistique va du plus petit au plus grand chiffre officiel de toutes les
//    combinaisons des extensions cochées. m.min et m.max = la fourchette ; m.ref = le chiffre officiel LE PLUS PROCHE de la série (la valeur de la
//    série elle-même quand elle est dans la fourchette) : écart, tolérance, solutions et note visent donc toujours le bord le plus proche.
//    Avec une seule référence (mode strict), min = max = ref.
//  - idees(...) (470 à 474) : la liste des cartes types à proposer. Seul ce qui est orange ou rouge guide le choix, jamais une statistique verte.
//  - solde net (466, 467) : une carte qui baisse un paramètre global compte en négatif.
//  - c.hors = { statistique: 1 } (465) : la carte ne compte pas dans cette statistique, choix de Julien gardé sur la carte.
// Une carte = résultat de evaluer() (js/analyse-serie.js). Une statistique ignorée (365), ou dont la mère est ignorée (366), n'entre nulle part.
// o.simple (358) = Mode normal : les statistiques « avance » (détails, production, gains, actions, tuiles) sont absentes.
// Fichier fermé : n'expose que TMSerieConseils.
(function () {
  'use strict';
  var TOL = 10;
  // PV variables : combien on en compte en fin de partie, pour la série comme pour les cartes officielles (380). Mêmes chiffres que le barème
  // du site pour les badges et les tuiles ; 4 ressources posées. À garder identique dans tests/outils/reference-serie.js.
  var PV_ESTIME = { ressource: 4, badge: 2.5, tuile: 2.5, autre: 2 };
  var COUL = { automated: 'vert', active: 'bleu', event: 'rouge' }, KIND = { vert: 'automated', bleu: 'active', rouge: 'event' };
  var BADGES = [['building', 'Construction'], ['space', 'Espace'], ['event', 'Événement'], ['science', 'Science'], ['earth', 'Terre'], ['power', 'Énergie'],
    ['plant', 'Plante'], ['microbe', 'Microbe'], ['city', 'Cité'], ['jovian', 'Jovien'], ['animal', 'Animal'], ['venus', 'Vénus']];
  var RES = [['megacredits', 'M€'], ['steel', 'Acier'], ['titanium', 'Titane'], ['plants', 'Plantes'], ['energy', 'Énergie'], ['heat', 'Chaleur']];
  var PARAMS = [['temperature', 'Température'], ['oxygene', 'Oxygène'], ['ocean', 'Océans'], ['venus', 'Vénus']];
  var FAM_EFFET = ['production', 'parametres', 'ressources', 'tuiles'];
  var EFFETS = [['production', 'Production'], ['parametres', 'Paramètres globaux, NT'], ['ressources', 'Ressources, cartes'], ['moteur', 'Action ou effet'], ['pv', 'Donnent des PV'], ['mixte', 'Mixtes (2 types d’effets ou plus)'], ['tuiles', 'Tuiles (cité, spéciale, colonie)']];
  var TRANCHES = [[0, 9, '0 à 9 M€'], [10, 19, '10 à 19 M€'], [20, 29, '20 à 29 M€'], [30, 999, '30 M€ et plus']], COUT_TYPE = [6, 14, 24, 33];

  var RETIRE = [['plants', 'Plantes'], ['energy', 'Énergie'], ['steel', 'Acier'], ['titanium', 'Titane'], ['megacredits', 'M€'], ['animal', 'Animaux'], ['microbe', 'Microbes']], POSE = [['animal', 'Animaux'], ['microbe', 'Microbes'], ['floater', 'Flotteurs']];
  // Prérequis détaillés (Julien, 25 décembre) : type et MOMENT de la partie. Chaque piste est coupée en trois tiers égaux : un minimum de −24 °C se joue au
  // début, un minimum de +4 °C à la fin. Un prérequis de badges n'a pas de moment. bornes : valeurs de chaque tiers (texte des cartes à créer).
  var REQ_PAR = [['temperature', 'température'], ['oxygene', 'oxygène'], ['ocean', 'océans'], ['venus', 'Vénus'], ['badge', 'badges']], MOMENTS = [['debut', 'début de partie'], ['milieu', 'milieu de partie'], ['fin', 'fin de partie']];
  // plages : les mêmes valeurs en nombres ; pas : écart entre deux cases de la piste (469).
  var PISTES = { temperature: { de: -30, a: 8, nom: 'Température', plages: [[-28, -18], [-16, -6], [-4, 8]], pas: 2, bornes: ['de −28 à −18 °C', 'de −16 à −6 °C', 'de −4 à +8 °C'] }, oxygene: { de: 0, a: 14, nom: 'Oxygène', plages: [[1, 4], [5, 9], [10, 14]], pas: 1, bornes: ['de 1 à 4 %', 'de 5 à 9 %', 'de 10 à 14 %'] },
    ocean: { de: 0, a: 9, nom: 'Océans', plages: [[1, 2], [3, 5], [6, 9]], pas: 1, bornes: ['1 ou 2 tuiles', 'de 3 à 5 tuiles', 'de 6 à 9 tuiles'] }, venus: { de: 0, a: 30, nom: 'Vénus', plages: [[2, 8], [10, 18], [20, 30]], pas: 2, bornes: ['de 2 à 8 %', 'de 10 à 18 %', 'de 20 à 30 %'] } };
  function moment(par, v) { var t = PISTES[par]; if (!t || typeof v !== 'number' || !isFinite(v)) return ''; var x = (v - t.de) / (t.a - t.de); return x < 1 / 3 ? 'debut' : x < 2 / 3 ? 'milieu' : 'fin'; }
  // 469 : la même place dans un autre tiers de la piste : −24 °C (début) devient −12 °C (milieu). de, vers : 0 début, 1 milieu, 2 fin.
  function deplacer(par, v, de, vers) { var t = PISTES[par], a = t.plages[de], b = t.plages[vers], x = borner((v - a[0]) / (a[1] - a[0]), 0, 1); return b[0] + Math.round(x * (b[1] - b[0]) / t.pas) * t.pas; }
  // 493 : valeurs d'un prérequis Science suivies une par une (5 = 5 badges ou plus).
  var SCI = [2, 3, 4, 5];
  function nomSci(v) { return v + ' Science' + (v === 5 ? ' ou plus' : ''); }
  function sciDe(c) { return Math.min(5, c.reqSci || 0); }
  function aBadgeSci(c) { return (c.tags || []).indexOf('science') >= 0; }
  // Point 708 : Turmoil. Le prérequis à part ; « partis » = ce que FAIT la carte (délégués, influence, partis), jamais la phrase de son prérequis.
  var TURMOIL = [['parti', 'Prérequis de parti, de chef de parti ou de président'], ['politique', 'Agissent sur les partis, les délégués ou l’influence']];
  var COLONIES = [['flotte', 'Donnent une Flotte marchande'], ['commerce', 'Font commercer gratuitement'], ['colonie', 'Placent une colonie']];
  // Nombre de cartes qui sert au minimum d'une carte et demie : aucun pour une moyenne ; en badges (614), l'équivalent d'un badge et demi.
  // Point 770 : un ratio d'énergie tient à quelques cartes : large tolérance. Un écart qui tient à ENERGIE_TOL énergies de plus ou de moins (trois ou quatre cartes) reste dans le vert.
  var ENERGIE_TOL = 12;   // réglé sur des tirages de 72 et 120 cartes officielles : leur note ne doit presque pas baisser à cause de cette ligne
  function nTol(m, N) { N = N === undefined ? m.N : N; return m.unite === 'ratio' ? 150 * N / ENERGIE_TOL : m.unite === 'badge' ? 100 * N : m.moyenne ? 0 : N; }
  function valeurPiste(par, v) { return par === 'ocean' ? pl(v, 'tuile') : (v < 0 ? '−' : v > 0 && par === 'temperature' ? '+' : '') + Math.abs(v) + (par === 'temperature' ? ' °C' : ' %'); }
  // « de plantes », « d’énergie », « de M€ »
  function de(nom) { var t = nom === 'M€' ? nom : nom.toLowerCase(); return (/^[aeiouyéèê]/.test(t) ? 'd’' : 'de ') + t; }
  // Carte prise en compte dans la valeur au barème : tout est évalué, et l'écart au prix n'est pas une erreur de lecture (352).
  var ECART_LU = 10;
  function evaluee(c) { return !(c.horsBareme && c.horsBareme.length) && !c.nonReconnus && typeof c.ecart === 'number' && typeof c.valeur === 'number'; }
  function bienLue(c) { return evaluee(c) && Math.abs(c.ecart) <= ECART_LU; }
  var DES = { plants: 'des plantes', energy: 'de l’énergie', steel: 'de l’acier', titanium: 'du titane', megacredits: 'des M€', heat: 'de la chaleur', animal: 'des animaux', microbe: 'des microbes' };
  function pvTotal(c) { return (c.pvFixe || 0) + (c.pvPar ? (c.pvTaux || 1) * PV_ESTIME[c.pvPar] : 0); }
  function badgesDe(c) { return (c.tags || []).filter(function (t) { return t !== 'wild'; }); }
  function mixte(c) { return FAM_EFFET.filter(function (f) { return c.f && c.f[f]; }).length >= 2; }
  function un(x) { return x ? 1 : 0; }
  function pl(n, m) { return n + ' ' + m + (n > 1 ? 's' : ''); }
  function fr1(v) { return String(Math.round(v * 10) / 10).replace('.', ','); }

  // ---------- Tolérance (points 353 et 405 à 412) ----------
  function tolerance(ref, v, N) {
    v = v || TOL; var t = Math.max(v / 100 * Math.abs(Number(ref) || 0), N ? 150 / N : 0);   // N absent : une moyenne (pas de « carte et demie »)
    return { vert: t, orange: 2.5 * t };
  }
  function verdict(serie, ref, v, N) { var d = Math.abs(serie - ref), t = tolerance(ref, v, N); return d <= t.vert + 1e-9 ? 'ok' : d <= t.orange + 1e-9 ? 'warn' : 'bad'; }

  // ---------- Fourchettes officielles (points 430 à 436 et 444) ----------
  // Les nombres de equilibrage/reference-serie.js (TM_REFERENCE_COMBOS) : une référence complète par combinaison d'extensions.
  // Point 768 : rôle de chaque badge dans le jeu officiel : [badge, nom, ce que font ses cartes, test]. MÊMES définitions que ROLES dans
  // tests/outils/reference-serie.js (à garder identiques). Terre, Construction et Espace n'ont pas de rôle net : ils ne sont pas jugés.
  function aPose(c, k) { return (c.pose || []).indexOf(k) >= 0; }
  function prodDe(c, k) { return (c.prodRes || []).indexOf(k) >= 0 || ((c.prodNet || {})[k] || 0) > 0; }
  var ROLES = [
    ['jovian', 'Jovien', 'donnent des PV', function (c) { return (c.pvFixe || 0) > 0 || !!c.pvPar; }],
    ['city', 'Cité', 'posent une Cité', function (c) { return !!c.ville; }],
    ['animal', 'Animal', 'posent des animaux', function (c) { return aPose(c, 'animal'); }],
    ['power', 'Énergie', 'donnent de la production d’énergie', function (c) { return prodDe(c, 'energy'); }],
    ['plant', 'Plante', 'donnent une production de plantes, des plantes ou une Forêt', function (c) { return prodDe(c, 'plants') || (c.gains || []).indexOf('plants') >= 0 || !!c.foret; }],
    ['science', 'Science', 'font piocher, demandent des badges Science ou ont une action ou un effet', function (c) { return !!c.pioche || (c.reqSci || 0) > 0 || !!(c.f && c.f.moteur); }],
    ['venus', 'Vénus', 'montent Vénus ou posent des flotteurs, des microbes ou des animaux', function (c) { return ((c.params || {}).venus || 0) > 0 || aPose(c, 'floater') || aPose(c, 'microbe') || aPose(c, 'animal'); }],
    ['microbe', 'Microbe', 'posent des microbes ou donnent une production de plantes', function (c) { return aPose(c, 'microbe') || prodDe(c, 'plants'); }]];
  // Point 770 : énergie. donnée = production d'énergie gagnée ; retirée = production d'énergie baissée (à soi) ; dépensée = énergies payées par
  // l'action de la carte, pour une utilisation par génération (c.energieAction ; la dépense libre « X énergies » n'y est pas).
  function eDonnee(c) { return Math.max(0, (c.prodNet || {}).energy || 0); }
  function eRetiree(c) { return Math.max(0, -((c.prodNet || {}).energy || 0)); }
  function eAction(c) { return Math.max(0, Number(c.energieAction) || 0); }
  var _combos = {}, _fourch = {};
  function combinaison(lettres) {
    if (_combos[lettres]) return _combos[lettres];
    var C = window.TM_REFERENCE_COMBOS, v = C && C.valeurs[lettres], o = { lettres: lettres }; if (!v) return null;
    C.cles.forEach(function (c, i) { var l = c.split('/'), x = o; l.slice(0, -1).forEach(function (k, j) { x = x[k] || (x[k] = /^\d+$/.test(l[j + 1]) && k !== 'types' ? [] : {}); }); x[l[l.length - 1]] = v[i]; });
    return (_combos[lettres] = o);
  }
  // Référence = la combinaison de tout ce qui est coché ; combos = toutes les combinaisons possibles, de rien de coché à tout coché.
  // « b » et « e » à la fin des lettres (542) : sans le jeu de base, sans l'Ère des corporations ; ils valent pour toutes les combinaisons. Une
  // combinaison de moins de 40 cartes ne dit rien du jeu officiel : elle n'élargit pas la fourchette.
  function fourchette(lettres) {
    if (_fourch[lettres]) return _fourch[lettres];
    var R = combinaison(lettres), n = {}, sans = String(lettres).replace(/[A-Z]/g, ''), l = String(lettres).replace(/[a-z]/g, '').split(''); if (!R) return null;
    for (var k in R) n[k] = R[k];
    n.combos = []; for (var m = 0; m < 1 << l.length; m++) n.combos.push(combinaison(l.filter(function (x, i) { return m & (1 << i); }).join('') + sans));
    n.combos = n.combos.filter(function (c) { return c === R || c.n >= 40; });
    return (_fourch[lettres] = n);
  }
  // Point 708 : une extension JOUÉE est attendue : sa part officielle est celle de « base + cette extension », avec ou sans les autres boîtes, jamais 0.
  // Ses statistiques ne regardent donc que les combinaisons qui la contiennent.
  function extDe(id) { return /venus/.test(id) ? 'V' : /^co:/.test(id) ? 'C' : /^tu:/.test(id) ? 'T' : ''; }
  // { statistique: [min, max] } sur toutes les combinaisons ; celles où la statistique n'a pas de sens (aucune carte de ce genre) sont sautées.
  function bornes(R, o) {
    var k = o && o.venus ? 'venus' : 'sans', B = R._bornes || (R._bornes = {}); if (B[k]) return B[k];
    var b = B[k] = {};
    var L = R.branchees ? melanges(R.branchees) : [[]], tout = L[L.length - 1];
    // Coût et production par badge, prérequis Science : avec et sans l'Ère des corporations, quand elle est cochée (708).
    [].concat.apply([], R.combos.map(function (c) { if (!c.boitesEre) return [c]; var e = {}; for (var i in c) e[i] = c[i]; e.boites = c.boitesEre; return [c, e]; })).forEach(function (c) { L.forEach(function (P) {
      if (tout.length && c.n + P.length < 40 && P !== tout) return;
      definitions(c, { venus: o && o.venus, toutes: true }).forEach(function (d) { var e = extDe(d.id); if (e && String(R.lettres).indexOf(e) >= 0 && String(c.lettres).indexOf(e) < 0) return; if (P.length) reunir(d, c, P); if (d.nul) return; var x = b[d.id]; if (!x) b[d.id] = [d.ref, d.ref]; else { x[0] = Math.min(x[0], d.ref); x[1] = Math.max(x[1], d.ref); } });
    }); });
    return b;
  }
  // ---------- Fichiers Excel branchés (points 533 et 552) ----------
  // Une extension de plus dans la référence. X : [{ id, cartes: [évaluations] }] ; cle : change quand un fichier change. Les nombres officiels et ceux de ces
  // cartes sont réunis, chacun pour le nombre de cartes qu'il représente (la médiane aussi : une approximation, jamais loin du compte exact).
  function brancher(R, X, cle) {
    if (!R || !X || !X.length) return R;
    if (R._avec && R._avec.cle === cle) return R._avec.R;
    var n = {}; for (var k in R) if (k !== '_bornes' && k !== '_avec') n[k] = R[k];
    n.officiel = R; n.branchees = X; n.n = R.n + X.reduce(function (s, x) { return s + x.cartes.length; }, 0);
    R._avec = { cle: cle, R: n }; return n;
  }
  // Combien de cartes officielles derrière une statistique (celles qui ne regardent qu'une partie des cartes en ont moins).
  function poids(d, c) {
    var g = d.id.split(':'), B = c.boites || {};
    if (g[0] === 'cb') return B.coutBadge[g[1]].n || 0;
    if (g[0] === 'rs') return g[1] === 'tous' ? B.n : B.reqScience.cartes;   // aussi « offre » et « moy »
    if (g[0] === 'y') return B.n;
    if (g[0] === 'hb' || g[0] === 'rb') return c.badges[g[1]] || 0;
    if (g[0] === 'es') return c.badges.event || 0;
    if (d.id === 'h:action') return c.n * c.action / 100;
    return c.n;
  }
  function reunir(d, c, P) {
    var B = d.compte ? P.filter(d.compte) : P, w = d.nul ? 0 : poids(d, c), v; if (d.refDe || d.den || !B.length) return d;
    if (d.quotient) { d.ref = (d.ref * w + P.filter(aBadgeSci).length) / (w + B.length); d.nul = false; return d; }
    v = d.moyenne ? (d.med ? mediane(B.map(d.moyenne).sort(function (a, b) { return a - b; })) : moyenne(B.map(d.moyenne))) : B.reduce(function (s, x) { return s + d.val(x); }, 0) * 100 / B.length;
    d.ref = (d.ref * w + v * B.length) / (w + B.length); d.nul = false; return d;
  }
  // Sans aucun fichier, avec chacun, avec tous : la fourchette couvre tous ces choix.
  function melanges(X) { var tout = [].concat.apply([], X.map(function (x) { return x.cartes; })), l = [[]]; if (X.length > 1) X.forEach(function (x) { l.push(x.cartes); }); l.push(tout); return l; }
  function borner(v, min, max) { return Math.max(min, Math.min(max, v)); }
  // Place la série par rapport à la fourchette : bord le plus proche, écart, tolérance, verdict, zone verte. N : 0 pour une moyenne.
  function situer(m, tol, N) {
    m.ref = borner(m.serie, m.min, m.max); m.ecart = m.serie - m.ref; m.pos = m.serie - (m.min + m.max) / 2;
    m.tolPct = tol; m.tol = tolerance(m.ref, tol, N); m.verdict = verdict(m.serie, m.ref, tol, N);
    m.vertMin = m.min - tolerance(m.min, tol, N).vert; if (m.min >= 0) m.vertMin = Math.max(0, m.vertMin); m.vertMax = m.max + tolerance(m.max, tol, N).vert;
    m.limite = !!N && 150 / N > (tol || TOL) / 100 * Math.abs(m.max) + 1e-9;   // 427 : c'est le minimum d'une carte et demie qui fixe le vert, plus le curseur
    return m;
  }
  // Du plus loin en dessous au plus loin au-dessus ; dans la fourchette, selon la place par rapport au milieu.
  function parEcart(a, b) { return a.ecart - b.ecart || a.pos - b.pos; }

  // ---------- Les statistiques ----------
  // { id, bloc, nom, val(carte) → 0/1 ou nombre de crans, ref (pour 100 cartes), unite, role }. role : 'conseil' (solutions et plan),
  // 'discret' (ignorée d'office : la Forêt seulement, point 489). mere : statistique dont elle est un détail (366). avance : seulement en Mode expert (358).
  // sur (635) : statistique plus haute dont elle dépend, pour l'affichage en retrait seulement (elle garde son poids et sa case « ignorer »).
  // compte(carte) : seules ces cartes entrent dans le calcul (« cartes à action qui piochent » = part des cartes À ACTION).
  // moyenne(carte) : la statistique est la moyenne (ou la médiane, med) de ce nombre, en M€ ; refDe(cartes) = valeur visée si elle dépend de la série.
  function definitions(R, o) {
    var L = [], venus = o && o.venus;
    function cout(c) { return c.cout; }
    function aCout(c) { return typeof c.cout === 'number'; }
    function add(id, bloc, nom, val, ref, plus) { var d = { id: id, bloc: bloc, nom: nom, val: val, ref: Number(ref) || 0, nul: ref === null || ref === undefined, unite: '%', role: 'conseil' }; for (var k in plus || {}) d[k] = plus[k]; L.push(d); }
    [['vert', 'Cartes vertes'], ['bleu', 'Cartes bleues'], ['rouge', 'Cartes rouges']].forEach(function (k) { add('k:' + k[0], 'couleur', k[1], function (c) { return un(COUL[c.kind] === k[0]); }, R.couleur[k[0]]); });
    [0, 1, 2, 3].forEach(function (i) { add('n:' + i, 'nb', ['Sans badge', '1 badge', '2 badges', '3 badges ou plus'][i], function (c) { return un(Math.min(3, badgesDe(c).length) === i); }, R.badgesParCarte[i]); });
    BADGES.forEach(function (b) {
      if (b[0] === 'venus' && !venus) return;
      add('b:' + b[0], 'badge', b[1], function (c) { return un((c.tags || []).indexOf(b[0]) >= 0); }, (R.badges[b[0]] || 0) * 100 / R.badges.n, b[0] === 'event' ? { avance: true } : null);   // Événement = cartes rouges
    });
    // 618 : le Joker compte à part : il n'entre ni dans le nombre de badges d'une carte, ni dans les cartes à créer.
    add('b:wild', 'badge', 'Joker', function (c) { return un((c.tags || []).indexOf('wild') >= 0); }, (R.badges.wild || 0) * 100 / R.badges.n, { note: 'Cartes avec un badge Joker. Très rare dans le jeu officiel : ce chiffre parle surtout sur une grosse série (100 cartes ou plus).' });
    TRANCHES.forEach(function (t, i) { add('c:' + i, 'cout', t[2], function (c) { return un(typeof c.cout === 'number' && c.cout >= t[0] && c.cout <= t[1]); }, R.cout.tranches[i], { compte: aCout }); });
    // 410 et 411 : coût moyen et médian ; 391 et 393 : coût moyen par badge (toutes les boîtes de référence).
    add('a:moy', 'cout', 'Coût moyen', null, R.cout.moy, { unite: 'mc', moyenne: cout, compte: aCout, note: 'Moyenne = tous les coûts additionnés, divisés par le nombre de cartes. Quelques cartes très chères suffisent à la faire monter.' });
    add('a:med', 'cout', 'Coût médian', null, R.cout.med, { unite: 'mc', moyenne: cout, med: true, compte: aCout, note: 'Médiane = le coût de la carte du milieu, une fois les cartes rangées de la moins chère à la plus chère : la moitié coûte moins, l’autre moitié coûte plus.' });
    if (R.boites) BADGES.forEach(function (b) {
      if (b[0] === 'venus' && !venus) return;
      add('cb:' + b[0], 'coutbadge', b[1], null, R.boites.coutBadge[b[0]].moy, { unite: 'mc', moyenne: cout, avance: true, compte: function (c) { return aCout(c) && (c.tags || []).indexOf(b[0]) >= 0; }, note: 'Coût moyen des cartes qui portent ce badge.' });
    });
    add('a:valeur', 'valeur', 'Valeur moyenne d’une carte', null, 0, { unite: 'mc', moyenne: function (c) { return c.valeur; }, compte: bienLue, avance: true, refDe: function (B) { return moyenne(B.map(function (c) { return c.prix; })); },
      note: 'Ce que valent les effets d’une carte au barème du site, comparé à son prix (coût + 3 M€ pour l’acheter).' });
    [['min', 'Prérequis minimum', R.prerequisMin], ['max', 'Prérequis maximum', R.prerequisMax]].forEach(function (q) {
      var k = q[0], D = ((R.prerequis || {}).detail || {})[k] || { par: {}, moment: {} };
      function est(c) { return !!c.req && (c.req === 'maximum') === (k === 'max'); }
      function sous(id, nom, val, ref, avance) { add(id, 'req', 'dont ' + nom, val, ref, { plein: q[1] + ' : ' + nom, sous: true, mere: 'r:' + k, avance: avance, vide: true }); }
      add('r:' + k, 'req', q[1], function (c) { return un(est(c)); }, q[2]);
      REQ_PAR.forEach(function (t) { if (t[0] === 'venus' && !venus) return; sous('r:' + k + '-' + t[0], t[1], function (c) { return un(est(c) && c.reqPar === t[0]); }, D.par[t[0]], true); });
      MOMENTS.forEach(function (t) { sous('m:' + k + '-' + t[0], t[1], function (c) { return un(est(c) && c.reqMoment === t[0]); }, D.moment[t[0]], false); });   // 397 : début, milieu, fin, aussi en Mode normal
    });
    // 493 : un joueur Science doit trouver assez de cartes à prérequis Science. La part des cartes, puis chaque valeur parmi ces cartes.
    if (R.boites && R.boites.reqScience) {
      var RS = R.boites.reqScience;
      add('rs:tous', 'req', 'Prérequis Science', function (c) { return un(c.reqSci); }, RS.pct, { note: 'Cartes qui demandent des badges Science pour être jouées : c’est ce qui récompense un joueur qui les accumule.' });
      // 614 : l'offre (cartes à badge Science) face à la demande (cartes à prérequis Science), puis ce que ces cartes demandent en moyenne.
      add('rs:offre', 'req', 'Badges Science pour 1 carte à prérequis Science', null, RS.cartes ? RS.badges / RS.cartes : null, { sur: 'rs:tous', unite: 'badge', quotient: true, moyenne: function (c) { return un(aBadgeSci(c)); }, compte: function (c) { return !!c.reqSci; },
        note: 'Cartes à badge Science de la série, divisées par les cartes à prérequis Science. Trop bas : ces prérequis seront durs à remplir. Trop haut : accumuler la Science ne sert presque à rien.' });
      add('rs:moy', 'req', 'Prérequis Science moyen', null, RS.moy, { sur: 'rs:tous', unite: 'badge', moyenne: function (c) { return c.reqSci; }, compte: function (c) { return !!c.reqSci; }, note: 'Nombre moyen de badges Science demandés par les cartes qui ont ce prérequis.' });
      SCI.forEach(function (v) { add('rs:' + v, 'req', 'dont ' + nomSci(v), function (c) { return un(sciDe(c) === v); }, RS.valeurs['v' + v], { plein: 'Prérequis ' + nomSci(v), sous: true, mere: 'rs:tous', vide: true, compte: function (c) { return !!c.reqSci; }, parmi: 'à prérequis Science' }); });
    }
    EFFETS.forEach(function (e) { add('p:' + e[0], 'effet', e[1], function (c) { return un(e[0] === 'mixte' ? mixte(c) : c.f && c.f[e[0]]); }, R.profil[e[0]], e[0] === 'tuiles' ? { avance: true } : null); });
    PARAMS.forEach(function (p) { if (p[0] === 'venus' && !venus) return; add('g:' + p[0], 'param', p[1], function (c) { return (c.params && c.params[p[0]]) || 0; }, R.params[p[0]] * 100, { unite: 'cran' }); });
    add('x:tous', 'retire', 'Cartes qui retirent des ressources aux autres', function (c) { return un(c.retire && c.retire.length); }, R.retire.total);
    RETIRE.forEach(function (t) {
      add('x:' + t[0], 'retire', 'dont ' + t[1] + ' (cartes)', function (c) { return un(c.retire && c.retire.indexOf(t[0]) >= 0); }, R.retire.types[t[0]], { sous: true, mere: 'x:tous', avance: true, court: t[1] });
      // 384 : quantité totale retirée. Une ressource que personne ne retire n'a pas de ligne (voir mesures).
      add('q:' + t[0], 'retire', t[1] + ' : quantité retirée en tout', function (c) { return (c.retireQ && c.retireQ[t[0]]) || 0; }, ((R.retire.quantites || {})[t[0]] || 0) * 100, { unite: 'res', sous: true, mere: 'x:tous', avance: true, vide: true, court: t[1] }); });
    add('x:prod', 'retire', 'Cartes qui baissent une production des autres', function (c) { return un(c.retireProd); }, R.retire.production, { avance: true });
    // 380 à 382 : points de victoire.
    add('pv:total', 'pv', 'Total de PV par carte', pvTotal, R.pvTotal * 100, { unite: 'pv', note: 'PV fixes, plus une estimation des PV « par quelque chose » : ' + PV_ESTIME.ressource + ' ressources, ' + fr1(PV_ESTIME.badge) + ' badges ou tuiles en fin de partie (même calcul pour les cartes officielles).' });
    add('o:pv', 'pv', 'dont PV fixes par carte', function (c) { return c.pvFixe || 0; }, R.pvMoyen * 100, { unite: 'pv', sous: true, mere: 'pv:total', avance: true });
    [['ressource', 'ressource', R.pv.types.ressource], ['badge', 'badge', (R.pv.par || {}).badge], ['tuile', 'tuile', (R.pv.par || {}).tuile]].forEach(function (t) {
      add('v:' + t[0], 'pv', 'Cartes à PV par ' + t[1], function (c) { return un(c.pvPar === t[0]); }, t[2], { sous: true, mere: 'pv:total', avance: true }); });
    // 708 : un joueur Jovien vit de ces cartes. Compte à part dans la note, avec les badges Jovien.
    add('v:jovien', 'pv', 'Cartes à PV par badge Jovien', function (c) { return un(c.pvJovien); }, R.pvJovien, { sur: 'pv:total', note: 'Ce sont elles qui récompensent un joueur qui accumule les badges Jovien.' });
    // 388, 396, 424 et 425 : production NETTE (donnée moins consommée) de toute la série, par carte.
    if (R.boites) RES.forEach(function (r) { add('y:' + r[0], 'production', 'Production ' + de(r[1]) + ' par carte', function (c) { return (c.prodNet && c.prodNet[r[0]]) || 0; }, R.boites.prodNette[r[0]] * 100, { unite: 'prod', court: r[1], note: 'Production nette de toute la série (donnée moins consommée), divisée par le nombre de cartes.' }); });
    // Point 770 : l'énergie donnée face à l'énergie consommée. La première ligne compte ; les deux « dont » sont là pour information.
    if (R.energie2) {
      var E2 = R.energie2, conso = function (c) { return eRetiree(c) + eAction(c); };
      add('ee:ratio', 'production', 'Production d’énergie donnée pour 1 énergie consommée', null, E2.ratio, { sur: 'y:energy', unite: 'ratio', quotient: true, moyenne: eDonnee, den: conso, compte: function (c) { return conso(c) > 0; },
        note: 'Production d’énergie donnée par les cartes, divisée par ce qu’elles consomment : production d’énergie retirée à soi, plus énergies dépensées par les actions (une utilisation par génération). Une dépense unique en jouant la carte et une dépense libre « X énergies » ne comptent pas.' });
      add('ee:retiree', 'production', 'dont donnée pour 1 production retirée', null, E2.retiree, { plein: 'Production d’énergie donnée pour 1 production d’énergie retirée', sur: 'y:energy', unite: 'ratio', quotient: true, role: 'discret', moyenne: eDonnee, den: eRetiree, compte: function (c) { return eRetiree(c) > 0; }, note: 'Pour information : ne pèse pas dans la note.' });
      add('ee:action', 'production', 'dont donnée pour 1 énergie dépensée par une action', null, E2.action, { plein: 'Production d’énergie donnée pour 1 énergie dépensée par une action', sur: 'y:energy', unite: 'ratio', quotient: true, role: 'discret', moyenne: eDonnee, den: eAction, compte: function (c) { return eAction(c) > 0; }, note: 'Pour information : ne pèse pas dans la note.' });
    }
    // Point 768 : chaque badge tient-il son rôle ? Part des cartes du badge qui font ce que ce badge fait dans le jeu officiel.
    if (R.roles) ROLES.forEach(function (r) {
      if (r[0] === 'venus' && !venus) return;
      var a = function (c) { return (c.tags || []).indexOf(r[0]) >= 0; };
      add('rb:' + r[0], 'role', r[1], function (c) { return un(a(c) && r[3](c)); }, R.roles[r[0]], { compte: a, parmi: r[1], role2: r[2], horsRole: function (c) { return a(c) && !r[3](c); },
        note: 'Cartes ' + r[1] + ' qui ' + r[2] + '. Seul l’écart de toute la série compte : une carte isolée hors de ce rôle n’est pas une erreur.' });
    });
    // Point 776 : les événements du jeu officiel viennent souvent de l'espace (astéroïdes, comètes). Terre et « aucun autre badge » : pour information.
    if (R.evenements) {
      var ev = function (c) { return COUL[c.kind] === 'rouge'; }, autres = function (c) { return (c.tags || []).filter(function (t) { return t !== 'event' && t !== 'wild'; }); };
      add('es:espace', 'couleur', 'Événements avec un badge Espace', function (c) { return un(ev(c) && autres(c).indexOf('space') >= 0); }, R.evenements.espace, { sur: 'k:rouge', compte: ev, parmi: 'rouges', note: 'Part des cartes rouges qui portent le badge Espace.' });
      add('es:terre', 'couleur', 'dont événements avec un badge Terre', function (c) { return un(ev(c) && autres(c).indexOf('earth') >= 0); }, R.evenements.terre, { plein: 'Événements avec un badge Terre', sur: 'k:rouge', compte: ev, parmi: 'rouges', role: 'discret', note: 'Pour information : ne pèse pas dans la note.' });
      add('es:seul', 'couleur', 'dont événements sans autre badge', function (c) { return un(ev(c) && !autres(c).length); }, R.evenements.seul, { plein: 'Événements sans autre badge', sur: 'k:rouge', compte: ev, parmi: 'rouges', role: 'discret', note: 'Pour information : ne pèse pas dans la note.' });
    }
    add('i:tous', 'gain', 'Ressources gagnées tout de suite', function (c) { return un(c.gains && c.gains.length); }, R.gains.total, { avance: true });
    RES.forEach(function (r) { add('i:' + r[0], 'gain', 'dont ' + r[1], function (c) { return un(c.gains && c.gains.indexOf(r[0]) >= 0); }, R.gains.types[r[0]], { sous: true, mere: 'i:tous', avance: true }); });
    // 388, 389 et 392 : pioche.
    add('i:pioche', 'pioche', 'Font piocher des cartes', function (c) { return un(c.pioche); }, R.pioche);
    if (R.pioches) {
      add('h:action', 'pioche', 'Cartes à action qui piochent', function (c) { return un(c.action && c.piocheAction); }, R.pioches.action, { sur: 'i:pioche', compte: function (c) { return !!c.action; }, parmi: 'à action' });
      add('h:effet', 'pioche', 'Cartes qui piochent quand on les joue', function (c) { return un(c.piocheN > 0); }, R.pioches.effet, { sur: 'i:pioche' });
      BADGES.forEach(function (b) {
        if ((o && o.toutes ? R.pioches.badges[b[0]] === null : !(R.pioches.badges[b[0]] > 0)) || (b[0] === 'venus' && !venus)) return;
        add('hb:' + b[0], 'pioche', 'Cartes ' + b[1] + ' qui piochent', function (c) { return un(c.pioche && (c.tags || []).indexOf(b[0]) >= 0); }, R.pioches.badges[b[0]], { sur: 'i:pioche', avance: b[0] !== 'science', compte: function (c) { return (c.tags || []).indexOf(b[0]) >= 0; }, parmi: b[1] });
      });
      add('h:total', 'pioche', 'Cartes piochées par carte', function (c) { return c.piocheN || 0; }, R.pioches.parCarte * 100, { unite: 'carte', note: 'Cartes prises en main en jouant les cartes de la série, divisées par le nombre de cartes. Les actions n’y sont pas.' });
    }
    add('o:action', 'pose', 'Ont une action', function (c) { return un(c.action); }, R.action, { avance: true });
    add('o:tous', 'pose', 'Posent des ressources sur une carte', function (c) { return un(c.pose && c.pose.length); }, R.pose.total, { avance: true });
    POSE.forEach(function (t) {
      if (t[0] === 'floater' && !R.pose.types.floater && !(o && o.toutes)) return;
      add('o:' + t[0], 'pose', 'dont ' + t[1], function (c) { return un(c.pose && c.pose.indexOf(t[0]) >= 0); }, R.pose.types[t[0]], { sous: true, mere: 'o:tous', avance: true }); });
    add('t:ville', 'tuile', 'Posent une Cité', function (c) { return un(c.ville); }, R.tuiles.ville);
    add('t:speciale', 'tuile', 'Posent une tuile spéciale', function (c) { return un(c.speciale); }, R.tuiles.speciale);
    // 616 et 708 : Colonies et Turmoil, seulement si l'extension est JOUÉE. Sans elle dans la comparaison (référence unique) : le chiffre de Base + Colonies.
    if (o && (o.colonies || o.toutes)) {
      var CO = R.colonies && R.colonies.colonie !== null ? R.colonies : o.toutes ? {} : ((window.TM_REFERENCE_SERIE || {}).bc || {}).colonies || {};
      COLONIES.forEach(function (t) { add('co:' + t[0], 'colonies', t[1], function (c) { return un(c[t[0]]); }, CO[t[0]]); });
    }
    if (o && (o.turmoil || o.toutes)) {
      var TU = R.turmoil || {};
      TURMOIL.forEach(function (t) { add('tu:' + t[0], 'turmoil', t[1], function (c) { return un(c[t[0]] || t[0] === 'parti' && c.req === 'turmoil'); }, TU[t[0] === 'parti' ? 'parti' : 'action']); });
    }
    // 489 : tout compte, sauf ce que Julien ignore lui-même. Seule exception : la Forêt, déjà comptée dans l'oxygène (+1 cran), reste une information.
    add('t:foret', 'tuile', 'Posent une Forêt', function (c) { return un(c.foret); }, R.tuiles.foret, { role: 'discret' });
    return L;
  }
  // o : { tol, venus, simple, ignores: { id: true ou false } } ; ignores[id] absent = réglage d'office.
  function ignoree(d, o) { var g = (o && o.ignores) || {}; return g[d.id] !== undefined ? !!g[d.id] : d.role === 'discret'; }
  // 465 : carte que Julien ne veut pas compter dans une statistique.
  function horsDe(c, id) { return !!(c.hors && c.hors[id]); }
  function mesures(P, R, o) {
    var D = definitions(R, o); if (R.branchees && !R.combos) { var tout = melanges(R.branchees).pop(); D.forEach(function (d) { reunir(d, R, tout); }); }
    var F = R.combos ? bornes(R, o) : null, qui = {}; D.forEach(function (d) { qui[d.id] = d; });
    return D.filter(function (d) { return !(o && o.simple && d.avance); }).map(function (d) {
      var B = d.moyenne ? P.filter(function (c) { return d.compte(c) && !horsDe(c, d.id); }) : d.compte ? P.filter(d.compte) : P, N = B.length, s = 0, mere = !!d.mere && ignoree(qui[d.mere], o), fixe = d.refDe ? d.refDe(B) : d.ref, f = (!d.refDe && F && F[d.id]) || [fixe, fixe], serie, _rb = d.role2 ? (f = [f[0], 100]) : 0,   /* 768 : tenir son rôle plus souvent que l'officiel n'est jamais un écart */ val = d.val && function (c) { return horsDe(c, d.id) ? 0 : d.val(c); }, V = null, m;
      if (d.quotient) {
        // 770 : un quotient général = somme de d.moyenne(carte) divisée par la somme de d.den(carte) (sans d.den : par le nombre de cartes comptées).
        s = 0; P.forEach(function (c) { if (!horsDe(c, d.id)) s += d.moyenne(c); }); if (d.den) { N = 0; B.forEach(function (c) { N += d.den(c); }); }
        serie = N ? s / N : s ? Math.max(f[1], 1) * 3 : 0;   // rien de consommé : très au-dessus
        val = function (c) { return un(!horsDe(c, d.id) && (serie > borner(serie, f[0], f[1]) ? d.moyenne(c) > 0 : d.compte(c))); };   // cartes montrées : le côté en trop
      } else if (d.moyenne) {
        V = B.map(d.moyenne).sort(function (a, b) { return a - b; }); s = N; serie = d.med ? mediane(V) : moyenne(V);
        // Cartes montrées par un clic : hors du vert, celles qui tirent du mauvais côté.
        var ref = borner(serie, f[0], f[1]), hors = N && verdict(serie, ref, o && o.tol, nTol(d, N)) !== 'ok' ? (serie > ref ? 1 : -1) : 0; val = function (c) { return un(d.compte(c) && !horsDe(c, d.id) && (!hors || (d.moyenne(c) - ref) * hors > 0)); };
      } else { B.forEach(function (c) { s += val(c); }); serie = N ? s * 100 / N : 0; }
      m = { id: d.id, bloc: d.bloc, nom: d.nom, court: d.court || '', plein: d.plein || '', unite: d.unite, role: d.role, sous: !!d.sous, mere: d.mere || '', sur: d.sur || d.mere || '', parMere: mere, avance: !!d.avance, vide: !!d.vide, note: d.note || '', parmi: d.parmi || '', cnt: s, N: N, serie: serie, ref0: d.ref, dispersion: ecartType(B, d.moyenne || (d.quotient ? null : val)), min: f[0], max: f[1],
        ignoree: mere || ignoree(d, o), horsNote: !!(o && o.jouees !== undefined && extDe(d.id) && o.jouees.indexOf(extDe(d.id)) < 0), val: val, compte: d.compte || null, moyenne: d.moyenne || null, quotient: !!d.quotient, den: d.den || null, role2: d.role2 || '', horsRole: d.horsRole || null, med: !!d.med, valeurs: V, hors: P.filter(function (c) { return horsDe(c, d.id); }).length };
      return situer(m, o && o.tol, nTol(m));
    }).filter(function (m) { return m.den ? m.N || m.cnt : m.moyenne || m.parmi ? m.N : !m.vide || m.cnt || m.max; });
  }
  function ecartType(B, val) { if (!val || B.length < 2) return 0; var s = 0, s2 = 0; B.forEach(function (c) { var v = Number(val(c)) || 0; s += v; s2 += v * v; }); return Math.sqrt(Math.max(0, s2 / B.length - Math.pow(s / B.length, 2))); }
  function moyenne(V) { return V.length ? V.reduce(function (a, v) { return a + v; }, 0) / V.length : 0; }
  function mediane(V) { var n = V.length; return n ? (n % 2 ? V[(n - 1) / 2] : (V[n / 2 - 1] + V[n / 2]) / 2) : 0; }
  // La même statistique avec un autre réglage de tolérance (aide du curseur, 408).
  function avecTolerance(m, tol) { var n = {}; for (var k in m) n[k] = m[k]; return situer(n, tol, nTol(m)); }
  function parId(M) { var o = {}; M.forEach(function (m) { o[m.id] = m; }); return o; }

  // ---------- Retouches : une carte telle qu'elle serait après ----------
  // op : { c: carte, sans: [badges], plus: [badges], req: true (retiré), fam: [familles d'effet retirées], cran: { parametre: n }, retire: true,
  //        moment: nouveau moment du prérequis, ote: identifiant de la statistique dont la carte sort, pv: PV fixes en plus ou en moins, moins: { ressource: quantité retirée en moins } }
  function copie(c) { var n = {}; for (var k in c) n[k] = c[k]; n.tags = (c.tags || []).slice(); n.f = {}; for (var j in c.f || {}) n.f[j] = c.f[j]; n.retireQ = {}; for (var q in c.retireQ || {}) n.retireQ[q] = c.retireQ[q]; n.params = {}; for (var p in c.params || {}) n.params[p] = c.params[p]; n.prodNet = {}; for (var y in c.prodNet || {}) n.prodNet[y] = c.prodNet[y]; return n; }
  function retoucher(c, op) {
    (op.sans || []).forEach(function (t) { var i = c.tags.indexOf(t); if (i >= 0) c.tags.splice(i, 1); });
    (op.plus || []).forEach(function (t) { if (c.tags.indexOf(t) < 0) c.tags.push(t); });
    if (op.req) sansReq(c);
    if (op.moment) c.reqMoment = op.moment;
    if (op.sci) c.reqSci = op.sci;
    if (op.reqPlus) { c.req = op.reqPlus.sci ? 'badges' : op.reqPlus.max ? 'maximum' : 'parametre'; c.reqPar = op.reqPlus.sci ? 'badge' : op.reqPlus.par; c.reqMoment = op.reqPlus.moment || ''; c.reqSci = op.reqPlus.sci || 0; c.reqVal = null; }   // 615
    (op.fam || []).forEach(function (f) {
      c.f[f] = false;
      if (f === 'production') { c.prodRes = []; c.prodNet = {}; } if (f === 'ressources') { c.gains = []; c.piocheN = 0; c.pioche = c.pioche && c.f.moteur; }
      if (f === 'parametres') { c.params = {}; c.foret = false; } if (f === 'tuiles') { c.ville = false; c.speciale = false; } if (f === 'pv') { c.pvK = ''; c.pvPar = ''; c.pvJovien = false; c.pvFixe = 0; }
    });
    if (op.cran) for (var k in op.cran) { c.params[k] = Math.max(0, (c.params[k] || 0) - op.cran[k]); if (!PARAMS.some(function (p) { return c.params[p[0]] > 0; }) && !c.nt) c.f.parametres = false; }
    if (op.retire) { c.retire = []; c.retireQ = {}; }
    if (op.pv) { c.pvFixe = (c.pvFixe || 0) + op.pv; c.f.pv = !!(c.pvFixe || c.pvPar); if (!c.f.pv) c.pvK = ''; }
    if (op.moins) for (var z in op.moins) c.retireQ[z] = Math.max(0, (c.retireQ[z] || 0) - op.moins[z]);
    if (op.prod) for (var y in op.prod) { c.prodNet[y] = (c.prodNet[y] || 0) - op.prod[y]; if (c.prodNet[y] <= 0) sansProd(c, y); }
    if (typeof op.cout === 'number') c.cout = op.cout;   // 485 : changer un peu le prix
    if (op.ote) oter(c, op.ote.split(':')[0], op.ote.split(':')[1]);
  }
  function sansProd(c, k) { c.prodRes = (c.prodRes || []).filter(function (x) { return x !== k; }); if (c.prodNet[k] > 0) c.prodNet[k] = 0; c.f.production = !!c.prodRes.length; }
  function sansReq(c) { c.req = ''; c.reqPar = ''; c.reqMoment = ''; c.reqSci = 0; c.parti = false; c.depReq = []; }
  function oter(c, g, k) {
    if (g === 'r' || g === 'm' || g === 'rs') sansReq(c);
    function moins(l) { return (l || []).filter(function (x) { return x !== k; }); }
    if (g === 'co') { c[k] = false; if (k === 'colonie' && !c.ville && !c.speciale) c.f.tuiles = false; }
    if (g === 'tu') { c[k] = false; if (k === 'parti') sansReq(c); }
    if (g === 't') { c[k] = false; if (!c.ville && !c.speciale) c.f.tuiles = false; }
    if (g === 'p' && k === 'tuiles') { c.ville = c.speciale = false; c.f.tuiles = false; }
    if (g === 'h' || g === 'hb' || (g === 'i' && k === 'pioche')) { if (k !== 'action') c.piocheN = 0; if (k !== 'effet' && k !== 'total') c.piocheAction = false; c.pioche = g === 'h' && (k === 'action' ? c.piocheN > 0 : !!c.piocheAction); }
    if (g === 'i') { if (k !== 'pioche') c.gains = k === 'tous' ? [] : moins(c.gains); if (!c.gains.length && !c.pioche) c.f.ressources = false; }
    if (g === 'o') { if (k === 'action') { c.action = false; c.f.moteur = false; } else c.pose = k === 'tous' ? [] : moins(c.pose); }
    if (g === 'x') { if (k === 'prod') c.retireProd = false; else { c.retire = moins(c.retire); delete c.retireQ[k]; } }
    if (g === 'v') { c.pvPar = ''; c.pvJovien = false; c.pvK = ''; c.f.pv = !!c.pvFixe; }
  }
  function appliquer(P, L) {
    var ops = []; (L || []).forEach(function (s) { ops = ops.concat(s.ops || []); });
    return P.map(function (c) { var l = ops.filter(function (o) { return o.c === c; }); if (!l.length) return c; var n = copie(c); l.forEach(function (o) { retoucher(n, o); }); return n; });
  }
  // Retoucher ? Combien de cartes en moins (excès) ou en plus (manque) suffisent pour entrer dans le vert.
  function enTrop(m) { return m.serie > m.ref && m.verdict !== 'ok' ? Math.max(1, Math.ceil(m.cnt - (m.ref + m.tol.vert) / 100 * m.N - 1e-9)) : 0; }
  // par : ce qu'une carte créée apporte (1 carte, ou 3 plantes retirées…).
  function manque(m, par) { if (m.serie >= m.ref || m.verdict === 'ok') return 0; var p = Math.max(0, m.ref - m.tol.vert) / 100; par = par || 1; return Math.max(1, Math.ceil((p * m.N - m.cnt) / (par - Math.min(0.95 * par, p)) - 1e-9)); }
  // 466 : cartes à créer, chacune à −1, pour ramener un solde net dans le vert.
  function baisser(m) { if (m.serie <= m.ref || m.verdict === 'ok') return 0; var p = (m.ref + m.tol.vert) / 100; return Math.max(1, Math.ceil((m.cnt - p * m.N) / (1 + p) - 1e-9)); }
  // Unités à ajouter sans créer de carte (PV).
  function ajout(m) { return m.serie >= m.ref || m.verdict === 'ok' ? 0 : Math.max(1, Math.ceil((m.ref - m.tol.vert) / 100 * m.N - m.cnt - 1e-9)); }
  // 614 : cartes à retoucher pour que l'offre et la demande de Science se répondent ; puis pour ramener la moyenne demandée dans le vert.
  function offreN(m) { return m.verdict === 'ok' ? 0 : Math.max(1, m.serie > m.ref ? Math.ceil(m.cnt / (m.ref + m.tol.vert) - m.N - 1e-9) : Math.ceil((m.ref - m.tol.vert) * m.N - m.cnt - 1e-9)); }
  function moyN(m) { return m.verdict === 'ok' ? 0 : Math.max(1, Math.min(m.N, Math.ceil((Math.abs(m.ecart) - m.tol.vert) * m.N - 1e-9))); }
  // Cartes à enlever de la série (le total baisse aussi).
  function enlever(m) { if (m.serie <= m.ref || m.verdict === 'ok') return 0; var p = Math.min(0.99, (m.ref + m.tol.vert) / 100); return Math.max(1, Math.ceil((m.cnt - p * m.N) / (1 - p) - 1e-9)); }

  // ---------- Que faire, en quelques mots (points 360 et 363) ----------
  function action(m) {
    if (m.ignoree || m.verdict === 'ok') return '';
    var g = m.id.split(':')[0], k = m.id.split(':')[1], trop = m.serie > m.ref, n = trop ? enTrop(m) : manque(m), sur = pl(n, 'carte');
    if (m.id === 'rs:offre') return (trop ? 'Ajouter un prérequis Science à ' : 'Ajouter un badge Science à ') + pl(offreN(m), 'carte');
    if (g === 'ee') return trop ? 'Faire consommer ' + offreN(m) + ' énergie' + (offreN(m) > 1 ? 's' : '') + ' de plus (production d’énergie baissée, ou action qui dépense de l’énergie)' : 'Ajouter ' + offreN(m) + ' de production d’énergie';
    if (g === 'rb' || m.id === 'es:espace') { n = trop ? enTrop(m) : ajout(m); sur = pl(n, 'carte'); }   // cartes à retoucher, pas à créer
    if (g === 'rb') return trop ? 'Rien à faire : ce badge tient son rôle plus souvent que dans le jeu officiel' : 'Donner ce rôle à ' + sur + ' ' + m.nom + ' (cartes qui ' + m.role2 + '), ou retirer ce badge de cartes qui ne le tiennent pas';
    if (m.id === 'es:espace') return trop ? 'Retirer le badge Espace de ' + sur + ' rouge' + (n > 1 ? 's' : '') : 'Ajouter le badge Espace à ' + sur + ' rouge' + (n > 1 ? 's' : '');
    if (m.id === 'rs:moy') return (trop ? 'Baisser' : 'Monter') + ' de 1 le prérequis Science de ' + pl(moyN(m), 'carte');
    if (m.id === 'b:wild') return trop ? 'Retirer ce badge de ' + sur : 'Ajouter ce badge à ' + pl(ajout(m), 'carte');
    if (m.moyenne) return actionMoyenne(m, trop);
    if (g === 'y') return trop ? 'Retirer ' + n + ' de production ' + de(m.court) : 'Il manque ' + ajout(m) + ' de production ' + de(m.court);
    if (m.id === 'h:total') return trop ? 'Faire piocher ' + pl(n, 'carte') + ' de moins' : 'Faire piocher ' + pl(ajout(m), 'carte') + ' de plus';
    if (m.unite === 'pv') return trop ? 'Retirer ' + n + ' PV en tout' : 'Ajouter ' + ajout(m) + ' PV en tout';
    if (g === 'q') return 'En retirer ' + (trop ? n + ' de moins' : ajout(m) + ' de plus');
    if (m.id === 'b:event') return trop ? 'Enlever ' + pl(enlever(m), 'carte') + ' rouge' + (enlever(m) > 1 ? 's' : '') : 'Créer ' + sur + ' rouge' + (n > 1 ? 's' : '');
    if (g === 'rs') return trop ? (m.sous ? 'Changer la valeur du prérequis sur ' : 'Retirer ce prérequis de ') + sur : 'Créer ' + sur + ' avec ce prérequis';
    if (!trop) return 'Créer ' + sur + (g === 'b' ? ' avec ce badge' : g === 'h' || g === 'hb' || m.id === 'i:pioche' ? ' qui ' + (n > 1 ? 'font' : 'fait') + ' piocher' : m.id === 'tu:parti' ? ' avec un prérequis de parti' : m.id === 'tu:politique' ? ' avec des délégués ou de l’influence' : m.id === 'v:jovien' ? ' avec des PV par badge Jovien' : '');
    if (g === 'k' || g === 'c') return 'Enlever ' + pl(enlever(m), 'carte');
    if (g === 'n') return (k === '0' ? 'Ajouter un badge à ' : k === '1' ? 'Ajouter ou retirer un badge à ' : 'Retirer un badge à ') + sur;
    if (g === 'g') return 'Retirer ' + (k === 'ocean' ? pl(n, 'tuile') + ' Océan' : pl(n, 'cran'));
    if (g === 'h' || g === 'hb' || m.id === 'i:pioche') return 'Ne plus faire piocher sur ' + sur;
    if (m.id === 'o:action') return 'Retirer l’action de ' + sur;
    if (g === 'o') return 'Ne plus en poser sur ' + sur;
    return 'Retirer ' + ({ b: 'ce badge', r: 'ce prérequis', m: 'ce prérequis', p: k === 'pv' ? 'les PV' : 'cet effet', x: 'cette attaque', i: 'ce gain', v: 'ces PV', t: 'cette tuile', tu: k === 'parti' ? 'ce prérequis' : 'cet effet' }[g] || 'cet élément') + ' de ' + sur;
  }

  // 410 et 411 : ce qu'il faut faire quand une moyenne ou une médiane sort du vert. PAS = changement proposé par carte, en M€.
  var PAS = 3;
  function actionMoyenne(m, trop) {
    var reste = Math.abs(m.ecart) - m.tol.vert, n;
    if (m.med) {   // combien de cartes doivent passer de l'autre côté de la limite pour que celle du milieu suive
      var lim = trop ? Math.floor(m.ref + m.tol.vert) : Math.ceil(m.ref - m.tol.vert), bon = m.valeurs.filter(function (v) { return trop ? v <= lim : v >= lim; }).length;
      n = Math.max(1, Math.floor(m.N / 2) + 1 - bon); return 'Passer ' + pl(n, 'carte') + ' à ' + lim + ' M€ ou ' + (trop ? 'moins' : 'plus');
    }
    n = Math.max(1, Math.ceil(reste * m.N / PAS - 1e-9));
    var pas = PAS; if (n > m.N) { pas = Math.ceil(reste); n = m.N; }
    if (m.id === 'a:valeur') return (trop ? 'Affaiblir ' : 'Renforcer ') + pl(n, 'carte') + ' d’environ ' + pas + ' M€';
    return (trop ? 'Baisser' : 'Monter') + ' de ' + pas + ' M€ le coût de ' + pl(n, 'carte');
  }

  // ---------- Plusieurs façons de corriger un excès (point 485) ----------
  // Tranche de coût en excès : quelles cartes changent de prix, et vers quel prix ? Vers la tranche voisine qui a de la place ; si les deux en ont,
  // celle qui manque le plus de cartes, puis celle qui rapproche le coût moyen de l'officiel. Les cartes les plus proches du bord d'abord. [{ c, cout }]
  function changerPrix(P, m, i) {
    var x = m['c:' + i], n = x ? enTrop(x) : 0, moy = m['a:moy'], cotes; if (!n) return [];
    function place(k) { var v = m['c:' + k]; return v ? Math.max(0, Math.floor(v.vertMax * v.N / 100 - v.cnt + 1e-9)) : 0; }
    function besoin(k) { var v = m['c:' + k]; return v && v.serie < v.min ? (v.min - v.serie) / v.tol.vert : 0; }
    cotes = [{ k: i - 1, vers: TRANCHES[i][0] - 1, sens: 1 }, { k: i + 1, vers: TRANCHES[i][1] + 1, sens: -1 }].filter(function (z) { return z.k >= 0 && z.k < TRANCHES.length && place(z.k); });
    var cher = moy && moy.serie > moy.max;   // série déjà trop chère : vers le bas d'abord, même si la tranche du dessus manque de cartes
    cotes.sort(function (a, b) { return (cher ? b.sens - a.sens : 0) || besoin(b.k) - besoin(a.k) || a.sens - b.sens; });
    var pris = [], out = [];
    cotes.forEach(function (z) {
      P.filter(function (c) { return x.val(c) > 0 && pris.indexOf(c) < 0; }).sort(function (a, b) { return z.sens * (a.cout - b.cout); }).slice(0, Math.min(n - out.length, place(z.k))).forEach(function (c) { pris.push(c); out.push({ c: c, cout: z.vers }); });
    });
    return out;
  }
  function textePrix(l) {
    var g = []; l.forEach(function (o) { var y = g.filter(function (z) { return z.v === o.cout; })[0]; if (!y) g.push(y = { v: o.cout, l: [] }); y.l.push(o.c.cout); });
    return g.map(function (y, i) { var a = Math.min.apply(null, y.l), b = Math.max.apply(null, y.l); return (i ? '' : 'Passer ') + pl(y.l.length, 'carte') + ' de ' + (a === b ? a : a + '-' + b) + ' à ' + y.v + ' M€'; }).join(' et ');
  }
  function effetPrix(l) { var bas = l.some(function (o) { return o.cout < o.c.cout; }), haut = l.some(function (o) { return o.cout > o.c.cout; }); return (bas ? 'allège un peu leur effet' : '') + (bas && haut ? ' (prix en baisse) ou ' : '') + (haut ? 'renforce un peu leur effet' + (bas ? ' (prix en hausse)' : '') : ''); }
  // Combien de cartes SANS l'élément faut-il créer pour que sa part passe dans le vert (ou l'orange) ? cnt et N : après d'éventuels retraits.
  function diluer(m, retire, couleur) {
    var cnt = m.cnt - (retire || 0), N0 = m.N - (/^k:/.test(m.id) ? retire || 0 : 0), tol = m.tolPct;
    function bon(X) { var N = N0 + X, s = cnt * 100 / N, v = s <= m.max ? 'ok' : verdict(s, m.max, tol, N); return v === 'ok' || (couleur === 'orange' && v === 'warn'); }
    if (bon(0)) return 0;
    var a = 0, b = 1; while (!bon(b) && b < 1e6) { a = b; b *= 2; }
    if (!bon(b)) return 0;   // officiel à 0 : aucun nombre de cartes n'y suffit, ce choix n'est pas proposé
    while (b - a > 1) { var c = (a + b) >> 1; if (bon(c)) b = c; else a = c; }
    return b;
  }
  // Suite de « Créer N cartes … » : des cartes qui n'ont pas cet élément.
  function sansElement(m) {
    var g = m.id.split(':')[0], k = m.id.split(':')[1], q = /min/.test(k) ? 'minimum' : 'maximum';
    if (m.id === 'b:event') return 'qui ne sont pas rouges';
    if (g === 'k') return 'd’une autre couleur';
    if (g === 'n') return 'avec un autre nombre de badges';
    if (g === 'b') return 'sans badge ' + m.nom;
    if (g === 'c') return 'hors de ' + m.nom;
    if (g === 'r' || g === 'm') return 'sans prérequis ' + q + (m.sous ? ' (' + m.nom.replace(/^dont /, '') + ')' : '');
    if (g === 'rs') return m.sous ? 'avec un prérequis Science d’une autre valeur' : 'sans prérequis Science';
    if (g === 'p') return { production: 'sans production', parametres: 'sans paramètre global ni NT', ressources: 'sans gain de ressources', moteur: 'sans action ni effet permanent', pv: 'sans PV', mixte: 'à un seul type d’effet', tuiles: 'sans tuile' }[k] || 'sans cet effet';
    if (g === 'g') return { temperature: 'qui ne montent pas la température', oxygene: 'qui ne montent pas l’oxygène', ocean: 'sans tuile Océan', venus: 'qui ne montent pas Vénus' }[k];
    if (g === 'x' || g === 'q') return k === 'tous' ? 'qui ne retirent rien aux autres' : k === 'prod' ? 'qui ne baissent pas la production des autres' : 'qui ne retirent pas ' + de(m.court) + ' aux autres';
    if (g === 'pv' || g === 'o' && k === 'pv') return 'sans PV';
    if (g === 'v') return 'sans PV par ' + (k === 'jovien' ? 'badge Jovien' : k);
    if (g === 'tu') return k === 'parti' ? 'sans prérequis de parti' : 'qui ne touchent ni aux partis ni aux délégués';
    if (g === 'y') return 'sans production ' + de(m.court);
    if (g === 'i' && k !== 'pioche') return k === 'tous' ? 'sans gain de ressources' : 'sans gain ' + de(m.nom.replace(/^dont /, ''));
    if (m.id === 'h:action') return 'à action qui ne font pas piocher';
    if (g === 'hb') return m.parmi + ' qui ne font pas piocher';
    if (g === 'rb') return m.parmi + ' hors de ce rôle'; if (g === 'es') return 'rouges sans ce badge'; if (g === 'ee') return 'sans énergie';
    if (g === 'h' || g === 'i') return 'qui ne font pas piocher';
    if (g === 'o') return k === 'action' ? 'sans action' : 'qui ne posent pas de ressources';
    if (g === 'co') return { flotte: 'sans Flotte marchande', commerce: 'sans commerce gratuit', colonie: 'qui ne placent pas de colonie' }[k];
    if (g === 't') return { ville: 'sans Cité', speciale: 'sans tuile spéciale', foret: 'sans Forêt' }[k];
    return 'sans cet élément';
  }
  // Tous les choix pour un excès, le plus simple d'abord : [{ id, t, ops }]. Le nombre de cartes à créer est toujours dit, sans limite (Julien).
  function choixExces(m, P, M) {
    if (m.ignoree || m.verdict === 'ok' || m.moyenne || m.serie <= m.ref) return [];
    var g = m.id.split(':')[0], q = parId(M), out = [], n = enTrop(m), t;
    if (g === 'c') { var l = changerPrix(P, q, Number(m.id.split(':')[1])); if (l.length) out.push({ id: 'prix', t: textePrix(l) + ' (et ' + effetPrix(l) + ')', ops: l }); }
    t = action(m); if (t) out.push({ id: 'retirer', t: t });
    if (g === 'g') { var nb = baisser(m), k = m.id.split(':')[1]; out.push({ id: 'compenser', t: 'Créer ' + pl(nb, 'carte') + ' qui ' + (k === 'ocean' ? (nb > 1 ? 'retirent' : 'retire') + ' 1 tuile Océan' : (nb > 1 ? 'baissent ' : 'baisse ') + LE[k] + ' de 1 cran') }); }
    var X = diluer(m), or = m.verdict === 'bad' ? diluer(m, 0, 'orange') : 0, sans = sansElement(m);
    if (X) out.push({ id: 'diluer', t: 'Créer ' + pl(X, 'carte') + ' ' + (X > 1 ? sans : sans.replace('ne sont', 'n’est').replace(/ne (montent|retirent|baissent|font|posent|placent) pas/, function (a, v) { return 'ne ' + { montent: 'monte', retirent: 'retire', baissent: 'baisse', font: 'fait', posent: 'pose', placent: 'place' }[v] + ' pas'; })) + (or ? ' (' + or + ' pour passer à l’orange)' : '') });
    // Mélange : quelques retraits font vite baisser le nombre de cartes à créer. Quatre paliers au plus.
    var pas = [], j; for (j = 1; j < n; j++) pas.push(j);
    if (pas.length > 4) pas = [0.2, 0.4, 0.6, 0.8].map(function (f) { return Math.max(1, Math.round(f * n)); }).filter(function (v, i, l2) { return l2.indexOf(v) === i; });
    pas = pas.map(function (v) { return [v, diluer(m, v)]; }).filter(function (v) { return v[1]; });
    if (pas.length) out.push({ id: 'melange', t: 'Un mélange : ' + pas.map(function (v, i) { return (i ? '' : 'en retirer ') + v[0] + (i ? ' et ' : ' et créer ') + v[1] + (i ? '' : pl(v[1], 'carte').replace(/^\d+/, '')); }).join(', ou ') });
    return out;
  }

  // ---------- Solutions (points 346, 347, 350 à 352) ----------
  function crans1(x) { return fr1(x) + (Math.abs(x) >= 2 ? ' crans' : ' cran'); }
  function valeurFr(m, x) { if (m.unite === 'ratio') return fr1(x) + ' pour 1'; return m.unite === 'cran' ? crans1(x * m.N / 100) : m.unite === 'pv' ? String(Math.round(x) / 100).replace('.', ',') + ' PV par carte' : m.unite === 'res' ? fr1(x * m.N / 100) : m.unite === 'prod' || m.unite === 'carte' ? String(Math.round(x) / 100).replace('.', ',') + ' par carte' : m.unite === 'mc' ? fr1(x) + ' M€' : m.unite === 'badge' ? fr1(x) + (Math.abs(x) >= 2 ? ' badges' : ' badge') : fr1(x) + ' %'; }
  // Chiffre officiel d'une statistique : « 54 % », ou « 24 à 32 % » si c'est une fourchette.
  function officiel(m) { var a = valeurFr(m, m.min), b = valeurFr(m, m.max); return a === b ? a : a.replace(/ (%|M€|badges?|crans?|PV par carte|par carte|pour 1)$/, '') + ' à ' + b; }
  function solutions(P, R, o) {
    var M = mesures(P, R, o), m = parId(M), out = [], touchees = new Map();
    function suivie(id) { var x = m[id]; return x && !x.ignoree && x.verdict !== 'ok' ? x : null; }
    function trop(id) { var x = suivie(id); return x ? enTrop(x) : 0; }
    function peu(id) { var x = suivie(id); return x ? manque(x) : 0; }
    function vu(id) { return function (c) { return m[id].val(c) > 0; }; }   // cartes comptées dans la statistique (celles qu'on a exclues n'y sont pas)
    function deja(c) { return touchees.get(c) || 0; }
    function noter(ops) { ops.forEach(function (op) { if (!touchees.has(op.c)) touchees.set(op.c, 1); }); return ops; }
    // Nombre d'excès qu'une carte porte : on retouche d'abord celles qui règlent plusieurs problèmes.
    var exces = M.filter(function (x) { return !x.ignoree && !x.moyenne && x.verdict !== 'ok' && x.serie > x.ref; });
    var poids = new Map(); P.forEach(function (c) { var s = 0; exces.forEach(function (x) { if (x.val(c)) s++; }); poids.set(c, s); });
    function ordre(l) { return l.slice().sort(function (a, b) { return deja(b) - deja(a) || poids.get(b) - poids.get(a); }); }
    function sol(s) {
      s.cartes = s.ops ? s.ops.map(function (x) { return x.c; }).filter(function (c, i, l) { return l.indexOf(c) === i; }) : [];
      // Résultat attendu sur la ou les statistiques visées.
      var ap = s.ops ? parId(mesures(appliquer(P, [s]), R, o)) : null;
      // Progrès, en « fois la tolérance » (point 350 : le résumé montre d'abord ce qui corrige le plus).
      s.gain = s.corrige.reduce(function (t, id) { var x = m[id]; return t + Math.min(20, Math.abs(x.ecart) / x.tol.vert) - (ap ? Math.min(20, Math.abs(ap[id].ecart) / x.tol.vert) : 1); }, 0);
      // 370 : gravité = plus gros écart corrigé, en « fois la tolérance ».
      s.grave = s.corrige.reduce(function (t, id) { return Math.max(t, Math.abs(m[id].ecart) / m[id].tol.vert); }, s.grave || 0);
      s.r = s.corrige.map(function (id) { var x = m[id], fin = ap ? ap[id].serie : (x.cnt + s.n * (s.par || 1)) * 100 / (x.N + s.n); return (x.plein || x.nom.replace(/^dont /, '')) + ' : ' + valeurFr(x, x.serie) + ' → ' + (x.unite === 'cran' ? crans1(ap ? ap[id].cnt : x.cnt + s.n * (s.par || 1)) : x.unite === 'res' ? fr1(ap ? ap[id].cnt : x.cnt + s.n * (s.par || 1)) : valeurFr(x, fin)) + ' (officiel ' + officiel(x) + ')'; }).join(' ; ');
      // 461 : l'écart du moment, retenu quand la solution est écartée.
      var vise = m[s.vise || s.corrige[0]]; s.ecart = vise.ecart; s.vert = vise.tol.vert;
      // 401, 402 et 422 : toutes les cartes concernées (parmi lesquelles Julien choisit) ; s.cartes = celles que le site conseille.
      if (s.ops) { var v0 = m[s.corrige[0]]; s.toutes = s.toutes || P.filter(function (c) { return v0.val(c) > 0; }); s.cartes.forEach(function (c) { if (s.toutes.indexOf(c) < 0) s.toutes.push(c); }); } else s.toutes = [];
      out.push(s);
    }
    function creer(id, grp, n, t) { if (n) sol({ id: 'creer:' + id, grp: grp, type: 'creer', n: n, t: t, corrige: [id], but: id }); }

    // Badges. n:2 et n:3 en excès : les badges à retirer sont pris sur ces cartes d'abord.
    var B = BADGES.filter(function (b) { return m['b:' + b[0]] && b[0] !== 'event'; }), sans = new Map();   // carte → badges déjà retirés
    var n2 = trop('n:2'), n3 = trop('n:3');
    function reste(c) { return badgesDe(c).length - (sans.get(c) || []).length; }
    function peutPerdre(c, b) { return (c.tags || []).indexOf(b) >= 0 && (sans.get(c) || []).indexOf(b) < 0 && reste(c) >= 2; }
    function utile(c) { var l = badgesDe(c).length; return l === 2 ? (n2 ? 3 : 1) : l >= 3 ? (n3 ? 3 : 0) : 0; }
    var badgesTrop = B.map(function (b) { return { b: b, n: trop('b:' + b[0]) }; }).filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; });
    var retraits = {};
    badgesTrop.forEach(function (x) {
      var k = x.b[0], cand = P.filter(function (c) { return peutPerdre(c, k) && vu('b:' + k)(c); });
      // Une carte qui porte un seul badge en excès lui est réservée ; à égalité, celle qui règle aussi « 2 badges ».
      function autres(c) { return badgesTrop.filter(function (y) { return y !== x && !retraits[y.b[0]] && (c.tags || []).indexOf(y.b[0]) >= 0; }).length; }
      cand.sort(function (a, b) { return un(sans.has(a)) - un(sans.has(b)) || utile(b) - utile(a) || autres(a) - autres(b) || poids.get(b) - poids.get(a); });
      retraits[k] = cand.slice(0, x.n); retraits[k].forEach(function (c) { sans.set(c, (sans.get(c) || []).concat([k])); });
    });
    badgesTrop.forEach(function (x) {
      var k = x.b[0], l = retraits[k]; if (!l.length) return;
      sol({ id: 'sans:' + k, grp: 'badges', type: 'retouche', n: l.length, t: 'Retirer le badge ' + x.b[1] + ' de ' + pl(l.length, 'carte'), ops: noter(l.map(function (c) { return { c: c, sans: [k] }; })), corrige: ['b:' + k], suite: l.length < x.n ? 'Les autres cartes ' + x.b[1] + ' n’ont que ce badge.' : '' });
    });
    // 346 : trop de cartes à 2 (ou 3) badges : les retraits ci-dessus comptent, complétés par le badge le plus au-dessus de l'officiel.
    [[2, n2, 'à 2 badges'], [3, n3, 'à 3 badges ou plus']].forEach(function (q) {
      if (!q[1]) return;
      var aNb = vu('n:' + q[0]);
      var l = P.filter(function (c) { return aNb(c) && sans.has(c); }), dejaN = Math.min(l.length, q[1]);
      var ops = l.slice(0, q[1]).map(function (c) { return { c: c, sans: sans.get(c).slice() }; });
      ordre(P.filter(function (c) { return aNb(c) && !sans.has(c); })).map(function (c) {
        var b = badgesDe(c).filter(function (t) { return t !== 'event' && m['b:' + t]; }).sort(function (a, z) { return parEcart(m['b:' + z], m['b:' + a]); })[0];
        return { c: c, b: b, e: b ? m['b:' + b].ecart : -99 };
      }).filter(function (x) { return x.b && x.e > -m['b:' + x.b].tol.vert; }).sort(function (a, z) { return z.e - a.e; }).slice(0, Math.max(0, q[1] - ops.length)).forEach(function (x) { ops.push({ c: x.c, sans: [x.b] }); });
      if (!ops.length) return;
      sol({ id: 'nb:' + q[0], grp: 'badges', type: 'retouche', n: ops.length, t: 'Retirer un badge à ' + pl(ops.length, 'carte') + ' ' + q[2], ops: noter(ops), corrige: ['n:' + q[0]],
        suite: dejaN ? (dejaN === ops.length ? 'Ce sont les mêmes cartes que pour les badges en trop.' : 'Dont ' + dejaN + ' déjà comptée' + (dejaN > 1 ? 's' : '') + ' pour les badges en trop.') : '' });
    });
    B.map(function (b) { return [b, peu('b:' + b[0])]; }).filter(function (x) { return x[1]; }).sort(function (a, z) { return z[1] - a[1]; }).forEach(function (x) { creer('b:' + x[0][0], 'badges', x[1], 'Créer ' + pl(x[1], 'carte') + ' avec un badge ' + x[0][1]); });
    // 615 : ajouter un badge qui manque à des cartes de la série, plutôt que d'en créer. D'abord les cartes dont le nombre de badges est en trop ;
    // jamais une carte à 3 badges, ni une carte à qui l'on retire ou ajoute déjà un badge, ni de quoi mettre « 2 » ou « 3 badges » en trop.
    var recu = new Set(), pris = {};
    function libre(j) { var v = m['n:' + j]; return v && !v.ignoree ? Math.max(0, Math.floor(v.vertMax * v.N / 100 - v.cnt + 1e-9) - (pris[j] || 0)) : 1e9; }
    function mettreBadge(k, n, id, vise, quoi) {
      var compte = k !== 'wild', cand = P.filter(function (c) { return (c.tags || []).indexOf(k) < 0 && !horsDe(c, vise) && badgesDe(c).length < 3 && !sans.has(c) && !recu.has(c); }), l = [];
      function interet(c) { var j = badgesDe(c).length; return compte ? 2 * un(trop('n:' + j)) + 2 * un(peu('n:' + (j + 1))) - un(m['n:' + j] && m['n:' + j].ecart < 0) : 0; }
      cand.slice().sort(function (a, b) { return interet(b) - interet(a); }).forEach(function (c) { var j = badgesDe(c).length + 1; if (l.length >= n || (compte && !libre(j))) return; if (compte) pris[j] = (pris[j] || 0) + 1; l.push(c); recu.add(c); });
      if (l.length) sol({ id: id, grp: 'badges', type: 'retouche', ajout: true, n: l.length, t: 'Ajouter ' + pl(l.length, 'badge') + ' ' + quoi + ' sur ' + pl(l.length, 'carte'), ops: l.map(function (c) { return { c: c, plus: [k] }; }), toutes: cand, corrige: [vise], suite: 'Choisis des cartes dont le thème s’y prête.' + (l.length < n ? ' Il en faudrait ' + n + ' : crée des cartes pour le reste.' : '') });
    }
    B.concat([['wild', 'Joker']]).forEach(function (b) { var x = suivie('b:' + b[0]), n = x ? ajout(x) : 0; if (n) mettreBadge(b[0], n, 'plus:b:' + b[0], 'b:' + b[0], b[1]); });
    if (trop('b:wild')) { var lw = P.filter(vu('b:wild')).filter(function (c) { return badgesDe(c).length; }).slice(0, trop('b:wild')); if (lw.length) sol({ id: 'sans:wild', grp: 'badges', type: 'retouche', n: lw.length, t: 'Retirer le badge Joker de ' + pl(lw.length, 'carte'), ops: noter(lw.map(function (c) { return { c: c, sans: ['wild'] }; })), corrige: ['b:wild'] }); }
    if (trop('n:0')) {
      var bm = B.slice().sort(function (a, z) { return parEcart(m['b:' + a[0]], m['b:' + z[0]]); })[0], l0 = P.filter(vu('n:0')).slice(0, trop('n:0'));
      sol({ id: 'nb:0', grp: 'badges', type: 'retouche', n: l0.length, t: 'Mettre un badge sur ' + pl(l0.length, 'carte') + ' sans badge', ops: l0.map(function (c) { return { c: c, plus: [bm[0]] }; }), corrige: ['n:0'], suite: 'Celui qui colle au thème ; ' + bm[1] + ' est le plus rare dans ta série.' });
    }
    if (!n2 && !n3) [1, 2, 3].forEach(function (i) { creer('n:' + i, 'badges', peu('n:' + i), 'Créer ' + pl(peu('n:' + i), 'carte') + ' avec ' + (i === 1 ? '1 seul badge' : i === 2 ? '2 badges' : '3 badges')); });
    creer('n:0', 'badges', peu('n:0'), 'Créer ' + pl(peu('n:0'), 'carte') + ' sans badge');

    // Couleurs et coûts : on crée, on ne change pas une couleur (347). 485 : une tranche de coût en excès se règle en changeant un peu le prix.
    TRANCHES.forEach(function (t, i) {
      var l = trop('c:' + i) ? changerPrix(P, m, i) : []; if (!l.length) return;
      sol({ id: 'prix:c:' + i, grp: 'couleurs', type: 'retouche', n: l.length, t: textePrix(l), ops: noter(l), corrige: ['c:' + i], suite: 'Garde ces cartes équilibrées : ' + effetPrix(l) + '.' });
    });
    [['vert', 'verte'], ['bleu', 'bleue'], ['rouge', 'rouge']].forEach(function (k) { var n = peu('k:' + k[0]); creer('k:' + k[0], 'couleurs', n, 'Créer ' + pl(n, 'carte') + ' ' + k[1] + (n > 1 ? 's' : '')); });
    TRANCHES.forEach(function (t, i) { var n = peu('c:' + i); creer('c:' + i, 'couleurs', n, 'Créer ' + pl(n, 'carte') + ' à ' + (i === 3 ? '30 M€ et plus' : t[0] + '-' + t[1] + ' M€')); });

    // Effets : retirer une famille d'effet aux cartes qui en ont plusieurs (la carte devient plus simple).
    var fam = ['production', 'parametres', 'ressources', 'moteur', 'pv'].map(function (f) { return { f: f, n: trop('p:' + f) }; }).filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; });
    var NOMF = { production: 'la production', parametres: 'le paramètre global ou le NT', ressources: 'le gain de ressources', moteur: 'l’action ou l’effet permanent', pv: 'les PV' };
    var famSans = new Map();
    function familles(c) { return FAM_EFFET.concat(['moteur', 'pv']).filter(function (f) { return c.f && c.f[f] && (famSans.get(c) || []).indexOf(f) < 0; }); }
    // 615 : ajouter un prérequis à des cartes qui n'en ont pas : le type et le moment de la partie qui manquent le plus.
    var recuReq = new Set();
    function reqQuiManque(k) {
      function manqueLePlus(l, pre) { return l.filter(function (t) { return m[pre + t[0]]; }).sort(function (a, z) { return parEcart(m[pre + a[0]], m[pre + z[0]]); })[0]; }
      var p = manqueLePlus(REQ_PAR.filter(function (t) { return t[0] !== 'badge'; }), 'r:' + k + '-') || REQ_PAR[0], t = manqueLePlus(MOMENTS, 'm:' + k + '-') || MOMENTS[1], i = MOMENTS.indexOf(t);
      return { max: k === 'max', par: p[0], moment: t[0], ex: PISTES[p[0]].nom + ' ' + PISTES[p[0]].bornes[i] };
    }
    function mettreReq(id, vise, n, quoi, rp) {
      var cand = P.filter(function (c) { return !c.req && !horsDe(c, vise); }), l = cand.filter(function (c) { return !recuReq.has(c); }).slice(0, n); if (!l.length) return;
      l.forEach(function (c) { recuReq.add(c); });
      sol({ id: id, grp: 'effets', type: 'retouche', ajout: true, n: l.length, t: 'Ajouter ' + quoi + ' sur ' + pl(l.length, 'carte'), ops: l.map(function (c) { return { c: c, reqPlus: rp }; }), toutes: cand, corrige: [vise], suite: rp.ex ? 'Ce qui manque le plus : ' + rp.ex + '.' : '' });
    }
    // Prérequis : minimum et maximum séparés (352 g).
    [['r:min', 'minimum'], ['r:max', 'maximum']].forEach(function (q) {
      var n = trop(q[0]), c = peu(q[0]);
      if (n) sol({ id: 'sansreq:' + q[1], grp: 'effets', type: 'retouche', n: n, t: 'Retirer le prérequis ' + q[1] + ' de ' + pl(n, 'carte'), ops: noter(ordre(P.filter(vu(q[0]))).slice(0, n).map(function (x) { return { c: x, req: true }; })), corrige: [q[0]] });
      creer(q[0], 'effets', c, 'Créer ' + pl(c, 'carte') + ' avec un prérequis ' + q[1]);
      if (c) mettreReq('plus:' + q[0], q[0], ajout(m[q[0]]), 'un prérequis ' + q[1], reqQuiManque(q[0].slice(2)));
    });
    fam.forEach(function (x) {
      var l = P.filter(function (c) { return vu('p:' + x.f)(c) && familles(c).length >= 2 && !(x.f === 'moteur' && c.kind === 'active'); }).sort(function (a, b) { return un(mixte(b)) - un(mixte(a)) || un(famSans.has(a)) - un(famSans.has(b)) || deja(b) - deja(a) || poids.get(b) - poids.get(a); }).slice(0, x.n);
      if (!l.length) return;
      l.forEach(function (c) { famSans.set(c, (famSans.get(c) || []).concat([x.f])); });
      sol({ id: 'sansfam:' + x.f, grp: 'effets', type: 'retouche', n: l.length, t: 'Retirer ' + NOMF[x.f] + ' de ' + pl(l.length, 'carte'), ops: noter(l.map(function (c) { return { c: c, fam: [x.f] }; })), corrige: ['p:' + x.f], suite: 'Ces cartes gardent leur autre effet.' });
    });
    var nm = trop('p:mixte');
    if (nm) {
      var dm = P.filter(vu('p:mixte')), dejaM = dm.filter(function (c) { return famSans.has(c); }), lm = dejaM.concat(ordre(dm.filter(function (c) { return !famSans.has(c); }))).slice(0, nm);
      var nd = lm.filter(function (c) { return famSans.has(c); }).length;
      sol({ id: 'simple', grp: 'effets', type: 'retouche', n: lm.length, t: 'Simplifier ' + pl(lm.length, 'carte') + ' : un seul type d’effet', ops: noter(lm.map(function (c) {
        function ec(f) { return m['p:' + f] ? m['p:' + f] : { ecart: 0, pos: 0 }; }   // « Tuiles » n'est comptée qu'en mode expert
        var fs = FAM_EFFET.filter(function (f) { return c.f[f]; }).sort(function (a, b) { return parEcart(ec(b), ec(a)); }), dj = (famSans.get(c) || []).filter(function (f) { return FAM_EFFET.indexOf(f) >= 0; });
        return { c: c, fam: dj.length ? dj : fs.slice(0, fs.length - 1) }; })), corrige: ['p:mixte'], suite: nd ? (nd === lm.length ? 'Ce sont les mêmes cartes que ci-dessus.' : 'Dont ' + nd + ' déjà comptée' + (nd > 1 ? 's' : '') + ' ci-dessus.') : '' });
    }
    [['production', 'avec une production'], ['parametres', 'avec un paramètre global ou un NT'], ['ressources', 'qui gagnent des ressources'], ['moteur', 'avec une action ou un effet'], ['pv', 'avec des PV'], ['mixte', 'à 2 types d’effets'], ['tuiles', 'qui posent une tuile']].forEach(function (e) {
      var n = peu('p:' + e[0]); creer('p:' + e[0], 'effets', n, 'Créer ' + pl(n, 'carte') + ' ' + (n > 1 ? e[1] : e[1].replace('gagnent', 'gagne').replace('posent', 'pose'))); });

    // Paramètres globaux : un conseil PAR paramètre (351, 352 e).
    var DE = { temperature: 'de température', oxygene: 'd’oxygène', ocean: 'd’océan', venus: 'de Vénus' };
    PARAMS.forEach(function (p) {
      var id = 'g:' + p[0], n = trop(id), k = peu(id);
      if (n) {
        var lp = ordre(P.filter(vu(id))), ops = [], q = n;
        for (var tour = 1; q > 0 && tour < 9; tour++) lp.forEach(function (c) { if (q > 0 && c.params[p[0]] >= tour) { var op = ops.filter(function (y) { return y.c === c; })[0]; if (op) op.cran[p[0]]++; else { op = { c: c, cran: {} }; op.cran[p[0]] = 1; ops.push(op); } q--; } });
        sol({ id: 'moins:' + p[0], grp: 'parametres', type: 'retouche', n: ops.length, t: 'Retirer ' + pl(n, 'cran') + ' ' + DE[p[0]] + (p[0] === 'ocean' ? ' (tuiles Océan)' : '') + ' sur ' + pl(ops.length, 'carte'), ops: noter(ops), corrige: [id] });
        // 466 : ou compenser : une carte qui baisse le paramètre compte en négatif dans le solde.
        var nb = baisser(m[id]), tb = 'Créer ' + pl(nb, 'carte') + ' qui ' + (p[0] === 'ocean' ? (nb > 1 ? 'retirent' : 'retire') + ' 1 tuile Océan' : (nb > 1 ? 'baissent ' : 'baisse ') + LE[p[0]] + ' de 1 cran');
        sol({ id: 'creer:moins:' + p[0], grp: 'parametres', type: 'creer', n: nb, par: -1, t: tb, court: tb, corrige: [id], but: 'moins:' + p[0] });
      }
      creer(id, 'parametres', k, 'Créer ' + pl(k, 'carte') + ' avec 1 ' + (p[0] === 'ocean' ? 'tuile Océan' : 'cran ' + DE[p[0]]));
    });
    var nx = trop('x:tous');
    if (nx) sol({ id: 'moins:retire', grp: 'parametres', type: 'retouche', n: nx, t: 'Ne plus retirer de ressources aux autres sur ' + pl(nx, 'carte'), ops: noter(ordre(P.filter(vu('x:tous'))).slice(0, nx).map(function (c) { return { c: c, retire: true }; })), corrige: ['x:tous'] });
    creer('x:tous', 'parametres', peu('x:tous'), 'Créer ' + pl(peu('x:tous'), 'carte') + ' qui retire' + (peu('x:tous') > 1 ? 'nt' : '') + ' des plantes aux autres');

    // 365, 380 à 384 : détails des attaques, PV, production, gains, actions (Mode expert).
    // Répartit n unités entre les cartes qui en portent, une par une et à tour de rôle.
    function repartir(l, n, combien) {
      var q = new Map(); for (var tour = 1; n > 0 && tour < 60; tour++) l.forEach(function (c) { if (n > 0 && combien(c) >= tour) { q.set(c, (q.get(c) || 0) + 1); n--; } });
      return Array.from(q);
    }
    function detail(id, grp, ote, cree) {   // ote / cree : texte pour « N cartes »
      var n = trop(id), k = peu(id), x = m[id];
      if (n) { var l = ordre(P.filter(function (c) { return x.val(c) > 0; })).slice(0, n); sol({ id: 'ote:' + id, grp: grp, type: 'retouche', n: l.length, t: ote(pl(l.length, 'carte')), ops: noter(l.map(function (c) { return { c: c, ote: id }; })), corrige: [id] }); }
      creer(id, grp, k, 'Créer ' + cree(pl(k, 'carte'), k > 1));
    }
    [['ville', 'la Cité', 'une Cité'], ['speciale', 'la tuile spéciale', 'une tuile spéciale'], ['foret', 'la Forêt', 'une Forêt']].forEach(function (t) {
      detail('t:' + t[0], 'parametres', function (c) { return 'Retirer ' + t[1] + ' de ' + c; }, function (c, s) { return c + ' qui pose' + (s ? 'nt ' : ' ') + t[2]; }); });
    var nt = trop('t:ville') || trop('t:speciale') ? 0 : trop('p:tuiles');
    if (nt) { var lt = ordre(P.filter(vu('p:tuiles'))).slice(0, nt); sol({ id: 'ote:p:tuiles', grp: 'effets', type: 'retouche', n: lt.length, t: 'Retirer la tuile de ' + pl(lt.length, 'carte'), ops: noter(lt.map(function (c) { return { c: c, ote: 'p:tuiles' }; })), corrige: ['p:tuiles'] }); }
    RETIRE.forEach(function (t) {
      detail('x:' + t[0], 'parametres', function (c) { return 'Ne plus retirer ' + de(t[1]) + ' aux autres sur ' + c; }, function (c, s) { return c + ' qui retire' + (s ? 'nt ' : ' ') + DES[t[0]] + ' aux autres'; });
      var id = 'q:' + t[0], n = trop(id), x = suivie(id), nom = t[1] === 'M€' ? 'M€' : t[1].toLowerCase();
      if (n) { var l = repartir(ordre(P.filter(function (c) { return x.val(c) > 0; })), n, x.val); sol({ id: 'ote:' + id, grp: 'parametres', type: 'retouche', n: l.length, t: 'Retirer aux autres ' + n + ' ' + nom + ' de moins, sur ' + pl(l.length, 'carte'), ops: noter(l.map(function (e) { var o1 = {}; o1[t[0]] = e[1]; return { c: e[0], moins: o1 }; })), corrige: [id] }); }
      else if (x) { var k = manque(x, RETIRE_N[t[0]]); if (k) sol({ id: 'creer:' + id, grp: 'parametres', type: 'creer', n: k, par: RETIRE_N[t[0]], t: 'Créer ' + pl(k, 'carte') + ' qui retire' + (k > 1 ? 'nt ' : ' ') + RETIRE_N[t[0]] + ' ' + nom + ' aux autres', corrige: [id], but: id }); }
    });
    [['min', 'minimum'], ['max', 'maximum']].forEach(function (q) {
      REQ_PAR.forEach(function (t) { var nom = 'prérequis ' + q[1] + (t[0] === 'oxygene' ? ' d’' : t[0] === 'ocean' ? ' d’' : ' de ') + t[1]; detail('r:' + q[0] + '-' + t[0], 'effets', function (c) { return 'Retirer le ' + nom + ' de ' + c; }, function (c) { return c + ' avec un ' + nom; }); });
      // 469 : « déplacer » dit toujours vers où : le moment qui manque le plus. Aucun ne manque : seulement « Retirer ».
      MOMENTS.forEach(function (t, i) {
        var nom = 'prérequis ' + q[1] + ' de ' + t[1], id = 'm:' + q[0] + '-' + t[0], n = trop(id), vers = -1, pire = 0;
        MOMENTS.forEach(function (v, j) { var y = suivie('m:' + q[0] + '-' + v[0]), g = y && y.serie < y.ref ? -y.ecart / y.tol.vert : 0; if (j !== i && g > pire) { pire = g; vers = j; } });
        if (!n || vers < 0) return detail(id, 'effets', function (c) { return 'Retirer le ' + nom + ' de ' + c; }, function (c) { return c + ' avec un ' + nom; });
        var l = ordre(P.filter(vu(id))).slice(0, n), ex = l.filter(function (c) { return PISTES[c.reqPar] && typeof c.reqVal === 'number' && isFinite(c.reqVal); })[0], total = !!trop('r:' + q[0]), cible = 'm:' + q[0] + '-' + MOMENTS[vers][0];
        var ou = 'le ' + (vers > i ? 'monter' : 'baisser') + ' vers ' + ['le début', 'le milieu', 'la fin'][vers] + ' de partie', combien = ex ? ' (exemple : ' + PISTES[ex.reqPar].nom.toLowerCase().replace('vénus', 'Vénus') + ' ' + valeurPiste(ex.reqPar, deplacer(ex.reqPar, ex.reqVal, i, vers)) + ' au lieu de ' + valeurPiste(ex.reqPar, ex.reqVal) + ')' : '';
        // Trop de prérequis en tout : le retirer suffit, le déplacer n'en enlève pas. Sinon, le déplacer corrige les deux moments.
        sol({ id: 'ote:' + id, grp: 'effets', type: 'retouche', n: l.length, t: (total ? 'Retirer le ' : 'Déplacer le ') + nom + ' de ' + pl(l.length, 'carte') + (total ? ', ou ' : ' : ') + ou + combien, court: total ? '' : ou.charAt(0).toUpperCase() + ou.slice(1) + ', sur ' + pl(l.length, 'carte'),
          ops: noter(l.map(function (c) { return total ? { c: c, ote: id } : { c: c, moment: MOMENTS[vers][0] }; })), corrige: total ? [id] : [id, cible] });
      });
    });
    // 493 : prérequis Science. Une valeur en trop se change en celle qui manque le plus ; aucune ne manque : seulement « Retirer ».
    detail('rs:tous', 'effets', function (c) { return 'Retirer le prérequis Science de ' + c; }, function (c) { return c + ' avec un prérequis Science'; });
    // 614 et 615 : l'offre et la demande de Science. Rien ici si l'une des deux a déjà sa propre solution.
    var of = suivie('rs:offre'), mo = suivie('rs:moy'); if (peu('rs:tous')) mettreReq('plus:rs:tous', 'rs:tous', ajout(m['rs:tous']), 'un prérequis Science', { sci: 2 });
    if (of && of.serie < of.ref && !peu('b:science') && !trop('rs:tous')) mettreBadge('science', offreN(of), 'plus:rs:offre', 'rs:offre', 'Science');
    if (of && of.serie > of.ref && !peu('rs:tous') && !trop('b:science')) mettreReq('plus:rs:offre', 'rs:offre', offreN(of), 'un prérequis Science', { sci: 2 });
    if (mo && !SCI.some(function (v) { return trop('rs:' + v); })) {
      var haut = mo.serie > mo.ref, lmo = P.filter(function (c) { return c.reqSci && !horsDe(c, 'rs:moy') && (haut ? c.reqSci > 1 : c.reqSci < 5); }).sort(function (a, z) { return haut ? z.reqSci - a.reqSci : a.reqSci - z.reqSci; }).slice(0, moyN(mo));
      if (lmo.length) sol({ id: 'rs:moy', grp: 'effets', type: 'retouche', n: lmo.length, t: (haut ? 'Baisser' : 'Monter') + ' de 1 badge le prérequis Science de ' + pl(lmo.length, 'carte'), ops: noter(lmo.map(function (c) { return { c: c, sci: c.reqSci + (haut ? -1 : 1) }; })), corrige: ['rs:moy'] });
    }
    // 616 : Colonies.
    [['flotte', 'le gain de Flotte marchande', 'donne', 'une Flotte marchande'], ['commerce', 'le commerce gratuit', 'fait', 'commercer gratuitement'], ['colonie', 'la colonie', 'place', 'une colonie']].forEach(function (t) {
      detail('co:' + t[0], 'parametres', function (c) { return 'Retirer ' + t[1] + ' de ' + c; }, function (c, s) { return c + ' qui ' + (!s ? t[2] : t[2] === 'fait' ? 'font' : t[2] + 'nt') + ' ' + t[3]; }); });
    SCI.forEach(function (v) {
      var id = 'rs:' + v, n = trop(id), vers = 0, pire = 0, nom = 'prérequis ' + nomSci(v);
      SCI.forEach(function (w) { var y = suivie('rs:' + w), g = y && y.serie < y.ref ? -y.ecart / y.tol.vert : 0; if (g > pire) { pire = g; vers = w; } });
      if (!n || !vers) return detail(id, 'effets', function (c) { return 'Retirer le ' + nom + ' de ' + c; }, function (c) { return c + ' avec un ' + nom; });
      var l = ordre(P.filter(vu(id))).slice(0, n);
      sol({ id: 'ote:' + id, grp: 'effets', type: 'retouche', n: l.length, t: 'Passer le ' + nom + ' à ' + vers + ' Science sur ' + pl(l.length, 'carte'), ops: noter(l.map(function (c) { return { c: c, sci: vers }; })), corrige: [id, 'rs:' + vers] });
    });
    detail('x:prod', 'parametres', function (c) { return 'Ne plus baisser la production des autres sur ' + c; }, function (c, s) { return c + ' qui baisse' + (s ? 'nt' : '') + ' une production des autres'; });
    ['pv:total', 'o:pv'].forEach(function (id) {
      var x = suivie(id); if (!x) return;
      var n = enTrop(x), k = ajout(x), l;
      if (n) l = repartir(ordre(P.filter(function (c) { return c.pvFixe > 0 && !horsDe(c, id); })), n, function (c) { return c.pvFixe; });
      else { l = P.filter(function (c) { return c.pvFixe > 0 && !horsDe(c, id); }); l = repartir(l.length ? l : P.filter(function (c) { return !c.pvPar && c.kind !== 'event' && !horsDe(c, id); }), k, function () { return 4; }); }
      if (!l.length) return;
      var t = l.reduce(function (a, e) { return a + e[1]; }, 0);
      sol({ id: 'pv:' + id, grp: 'pv', type: 'retouche', n: l.length, t: (n ? 'Retirer ' : 'Ajouter ') + t + ' PV fixe' + (t > 1 ? 's' : '') + ' en tout, sur ' + pl(l.length, 'carte'), ops: noter(l.map(function (e) { return { c: e[0], pv: n ? -e[1] : e[1] }; })), corrige: [id] });
    });
    ['ressource', 'badge', 'tuile'].forEach(function (t) { detail('v:' + t, 'pv', function (c) { return 'Retirer les PV par ' + t + ' de ' + c; }, function (c) { return c + ' avec des PV par ' + t; }); });
    RES.forEach(function (r) {
      var y = suivie('y:' + r[0]), ky = y ? manque(y, PROD_N[r[0]]) : 0, ny = y ? enTrop(y) : 0;   // 488 : seule la quantité produite compte, plus le nombre de cartes
      if (ky) sol({ id: 'creer:y:' + r[0], grp: 'effets', type: 'creer', n: ky, par: PROD_N[r[0]], t: 'Créer ' + pl(ky, 'carte') + ' avec ' + PROD_N[r[0]] + ' de production ' + de(r[1]), corrige: ['y:' + r[0]], but: 'y:' + r[0] });
      if (ny) {
        var l = repartir(ordre(P.filter(function (c) { return y.val(c) > 0; })), ny, y.val), nb = l.reduce(function (a, e) { return a + e[1]; }, 0);
        if (l.length) sol({ id: 'ote:y:' + r[0], grp: 'effets', type: 'retouche', n: l.length, t: 'Retirer ' + nb + ' de production ' + de(r[1]) + ' sur ' + pl(l.length, 'carte'), ops: noter(l.map(function (e) { var o1 = {}; o1[r[0]] = e[1]; return { c: e[0], prod: o1 }; })), corrige: ['y:' + r[0]] });
      }
    });
    detail('i:tous', 'effets', function (c) { return 'Retirer le gain de ressources de ' + c; }, function (c, s) { return c + ' qui gagne' + (s ? 'nt' : '') + ' des ressources tout de suite'; });
    RES.forEach(function (r) { detail('i:' + r[0], 'effets', function (c) { return 'Retirer le gain ' + de(r[1]) + ' de ' + c; }, function (c) { return c + ' avec un gain ' + de(r[1]); }); });
    // Pioche : les statistiques précises d'abord ; les deux totaux n'ont leur solution que si aucune statistique précise n'est en cause.
    function qui(s) { return ' qui ' + (s ? 'font' : 'fait') + ' piocher'; }
    var preciseP = ['h:action', 'h:effet'].some(peu), preciseT = ['h:action', 'h:effet'].some(trop);
    detail('h:action', 'effets', function (c) { return 'Ne plus faire piocher l’action de ' + c; }, function (c, s) { return c + ' avec une action' + qui(false); });
    detail('h:effet', 'effets', function (c) { return 'Ne plus faire piocher en jouant ' + c; }, function (c, s) { return c + qui(s) + ' quand on ' + (s ? 'les' : 'la') + ' joue'; });
    if (peu('i:pioche') && !preciseP || trop('i:pioche') && !preciseT) detail('i:pioche', 'effets', function (c) { return 'Ne plus faire piocher sur ' + c; }, function (c, s) { return c + qui(s); });
    else if (peu('h:total') && !preciseP) { var kt = manque(m['h:total'], PIOCHE_N); sol({ id: 'creer:h:total', grp: 'effets', type: 'creer', n: kt, par: PIOCHE_N, t: 'Créer ' + pl(kt, 'carte') + qui(kt > 1) + ' ' + PIOCHE_N + ' cartes', corrige: ['h:total'], but: 'h:total' }); }
    BADGES.forEach(function (b) { detail('hb:' + b[0], 'effets', function (c) { return 'Ne plus faire piocher sur ' + c + ' ' + b[1]; }, function (c, s) { return c + ' ' + b[1] + qui(s); }); });
    detail('o:action', 'effets', function (c) { return 'Retirer l’action de ' + c; }, function (c) { return c + ' avec une action'; });
    detail('o:tous', 'effets', function (c) { return 'Ne plus poser de ressources sur ' + c; }, function (c, s) { return c + ' qui pose' + (s ? 'nt' : '') + ' des ressources sur une carte'; });
    POSE.forEach(function (t) { detail('o:' + t[0], 'effets', function (c) { return 'Ne plus poser ' + de(t[1]) + ' sur ' + c; }, function (c, s) { return c + ' qui pose' + (s ? 'nt' : '') + ' des ' + t[1].toLowerCase(); }); });
    return out.sort(function (a, b) { return b.grave - a.grave; });
  }
  // 350 et 370 : les priorités du résumé : les premières solutions de la liste (déjà rangées par gravité), sans doublon.
  function priorites(L, n) {
    var vu = {};
    return L.filter(function (s) { var k = s.corrige.filter(function (id) { return !vu[id]; }); k.forEach(function (id) { vu[id] = 1; }); return k.length; }).slice(0, n || 5);
  }

  // ---------- Cartes à créer (points 354 et 373) ----------
  // Une carte type est SIMPLE : une couleur, 0 à 3 badges, une tranche de coût, un seul type d'effet, prérequis et PV facultatifs.
  // c : couleurs possibles ; t / max : tranches de coût possibles (1 cran ne tient pas à moins de 10 M€) ; d : précisions possibles de l'effet.
  var PROD_N = { megacredits: 2, steel: 1, titanium: 1, plants: 1, energy: 2, heat: 2 }, PIOCHE_N = 2;   // ce qu'une carte type produit, fait piocher
  function prodN(s) { return s.effet === 'mixte' || s.tranche === 0 ? 1 : PROD_N[s.detail]; }
  var RETIRE_N = { plants: 3, energy: 2, steel: 2, titanium: 2, megacredits: 3, animal: 1, microbe: 2 };   // ce qu'une carte type retire
  var CLES = RES.map(function (r) { return r[0]; });
  var EFFET = {
    production: { nom: 'une production', c: ['vert'], f: ['production'], t: 0, d: CLES }, ressources: { nom: 'un gain de ressources', c: ['vert', 'rouge'], f: ['ressources'], t: 0, max: 2, d: CLES.concat(['pioche']) },
    moteur: { nom: 'une action ou un effet permanent', c: ['bleu'], f: ['moteur'], t: 0, d: ['action', 'effet', 'pioche', 'animal', 'microbe', 'floater'] }, nt: { nom: 'du NT', c: ['vert', 'rouge'], f: ['parametres'], t: 1 },
    temperature: { nom: '1 cran de température', c: ['vert', 'rouge'], f: ['parametres'], g: 'temperature', t: 1 }, oxygene: { nom: '1 cran d’oxygène', c: ['vert', 'rouge'], f: ['parametres'], g: 'oxygene', t: 1 },
    ocean: { nom: '1 tuile Océan', c: ['vert', 'rouge'], f: ['parametres'], g: 'ocean', t: 1 }, venus: { nom: '1 cran de Vénus', c: ['vert', 'rouge'], f: ['parametres'], g: 'venus', t: 1 },
    retire: { nom: 'retirer des ressources aux autres joueurs', c: ['rouge'], f: [], t: 0, max: 1, d: RETIRE.map(function (r) { return r[0]; }).concat(['prod']) }, pv: { nom: 'seulement des PV', c: ['vert'], f: [], t: 0, pv: true },
    mixte: { nom: 'une production et un gain de ressources', c: ['vert'], f: ['production', 'ressources'], t: 1, d: CLES },
    ville: { nom: 'une tuile Cité', c: ['vert'], f: ['tuiles'], u: 'ville', t: 1 }, speciale: { nom: 'une tuile spéciale', c: ['vert'], f: ['tuiles'], u: 'speciale', t: 0 }, foret: { nom: 'une tuile Forêt', c: ['vert'], f: ['parametres'], g: 'oxygene', u: 'foret', t: 2 },
    colonie: { nom: 'une colonie', c: ['vert', 'rouge'], f: ['tuiles'], u: 'colonie', t: 1 }, flotte: { nom: 'une Flotte marchande', c: ['vert', 'rouge'], f: ['ressources'], u: 'flotte', t: 0 }, commerce: { nom: 'commercer gratuitement', c: ['vert', 'rouge'], f: ['ressources'], u: 'commerce', t: 0 }   // 616
  };
  // 466 : baisser un paramètre ne vaut rien au barème : la carte type y ajoute un gain de ressources.
  var LE = { temperature: 'la température', oxygene: 'l’oxygène', ocean: 'les océans', venus: 'Vénus' };
  function enBaissant(p) { return p === 'ocean' ? 'en retirant 1 tuile Océan' : 'en baissant ' + LE[p] + ' de 1 cran'; }
  PARAMS.forEach(function (p) { EFFET['moins_' + p[0]] = { nom: 'un gain de ressources, ' + enBaissant(p[0]), c: ['vert', 'rouge'], f: ['ressources'], g: p[0], signe: -1, t: 0, max: 2, d: CLES }; });
  var PV_NOM = { fixe: 'PV', ressource: 'PV par ressource', badge: 'PV par badge', tuile: 'PV par tuile' };
  function crans(s) { return EFFET[s.effet].g && !EFFET[s.effet].u && !EFFET[s.effet].signe && s.tranche >= 2 ? 2 : 1; }   // une carte à 20 M€ ou plus en porte 2
  // req : '' ou « min-temperature-fin », « max-oxygene-debut », « min-badge », « min-science-3 » (493).
  function carteType(s) {
    var e = EFFET[s.effet], d = s.detail, f = { production: false, pv: !!s.pv, parametres: false, ressources: false, tuiles: false, moteur: false }, c, q = {}, y = {}, rq = s.req.split('-'), sc = rq[1] === 'science' ? Number(rq[2]) : 0, piocheA = s.effet === 'moteur' && d === 'pioche', piocheJ = s.effet === 'ressources' && d === 'pioche';
    e.f.forEach(function (k) { f[k] = true; });
    if (s.effet === 'retire' && d !== 'prod') q[d] = RETIRE_N[d];
    if (f.production) y[d] = prodN(s);
    c = { kind: KIND[s.couleur], tags: s.badges.slice(), cout: COUT_TYPE[s.tranche], req: !s.req ? '' : rq[0] === 'max' ? 'maximum' : rq[1] === 'badge' || sc ? 'badges' : 'parametre', reqPar: sc ? 'badge' : rq[1] || '', reqMoment: sc ? '' : rq[2] || '', reqSci: sc, f: f, params: {}, retire: Object.keys(q), retireQ: q, retireProd: s.effet === 'retire' && d === 'prod',
      prodRes: f.production ? [d] : [], gains: f.ressources && d !== 'pioche' ? [d] : [], prodNet: y, pioche: piocheA || piocheJ, piocheAction: piocheA, piocheN: piocheJ ? PIOCHE_N : 0, action: s.effet === 'moteur' && d !== 'effet', pose: s.effet === 'moteur' && d !== 'effet' && d !== 'action' && d !== 'pioche' ? [d] : [],
      pvK: !s.pv ? '' : s.pv === 'fixe' ? '1' : s.pv === 'ressource' ? 'ressource' : 'autre', pvPar: s.pv && s.pv !== 'fixe' ? s.pv : '', pvTaux: 1, pvFixe: s.pv === 'fixe' ? 1 : 0, type: true };
    if (e.g) c.params[e.g] = crans(s) * (e.signe || 1); if (e.u) c[e.u] = true;
    return c;
  }
  function permis(s) {
    var e = EFFET[s.effet]; if (!e || e.c.indexOf(s.couleur) < 0 || s.tranche < e.t || s.tranche > (e.max === undefined ? 3 : e.max)) return false;
    if (s.pv && !e.pv && s.tranche === 0) return false;   // une carte bon marché n'a pas la place pour un effet ET des PV
    if (s.pv === 'ressource' && !(s.effet === 'moteur' && s.detail !== 'effet' && s.detail !== 'action' && s.detail !== 'pioche')) return false;   // il faut poser la ressource
    if ((s.couleur === 'rouge') !== (s.badges.indexOf('event') >= 0)) return false;
    return !(e.pv && !s.pv) && !(s.couleur === 'rouge' && s.pv);
  }
  // Tout ce qu'une carte type peut porter, selon les statistiques suivies. M : mesures, but[i] : vrai si la statistique i est réclamée.
  function bg(k, b) { return k === 'rouge' ? ['event'].concat(b) : b; }
  // demandes : { but: 1 } des solutions cochées (« moins:oxygene » n'est pas une statistique).
  function choix(M, o, but, demandes) {
    var rang = {}; M.forEach(function (x, i) { rang[x.id] = i; });
    var avant = M.map(function (x) { return x.verdict !== 'ok' && x.serie > x.ref; }), actif = M.map(function (x) { return !x.ignoree && !(o && o.simple && x.avance); });
    var badges = BADGES.map(function (b) { return b[0]; }).filter(function (b) { return b !== 'event' && rang['b:' + b] !== undefined; });
    var libres = badges.filter(function (b) { return !avant[rang['b:' + b]] || but[rang['b:' + b]] || but[rang['hb:' + b]]; }); if (!libres.length) libres = badges;   // jamais un badge déjà en trop, sauf s'il est réclamé
    libres.sort(function (a, z) { return parEcart(M[rang['b:' + a]], M[rang['b:' + z]]); });
    var ens = [[]].concat(libres.map(function (b) { return [b]; })); libres.forEach(function (a, i) { libres.slice(i + 1).forEach(function (b) { ens.push([a, b]); }); });
    var ens3 = []; if (but[rang['n:3']]) libres.slice(0, 5).forEach(function (a, i, l) { l.slice(i + 1).forEach(function (b, j) { l.slice(i + j + 2).forEach(function (c) { ens3.push([a, b, c]); }); }); });
    function tuileOk(e) { if (/^(colonie|flotte|commerce)$/.test(e)) return manqueMax('co:' + e); return ['ville', 'speciale', 'foret'].indexOf(e) < 0 || actif[rang['t:' + e]] || (e !== 'foret' && actif[rang['p:tuiles']]); }
    var effets = Object.keys(EFFET).filter(function (e) { return (e !== 'venus' || (o && o.venus)) && tuileOk(e) && baisseOk(e); });
    // Baisser un paramètre : seulement s'il est en excès (ou demandé). Retirer un océan : seulement sur demande, le jeu officiel ne le fait jamais.
    function baisseOk(e) { var p = e.slice(6), g = rang['g:' + p]; return e.indexOf('moins_') !== 0 || !!(demandes && demandes['moins:' + p]) || (p !== 'ocean' && g !== undefined && avant[g] && actif[g]); }
    function precisions(e) { return (EFFET[e].d || ['']).filter(function (d) { return e !== 'moteur' || d !== 'floater' || rang['o:floater'] !== undefined; }); }
    // 470 à 473 : un prérequis maximum n'est jamais ajouté d'office : seulement s'il est demandé, ou si une statistique de maximum manque vraiment.
    function manqueMax(id) { var i = rang[id]; return i !== undefined && (but[i] || (actif[i] && M[i].verdict !== 'ok' && M[i].serie < M[i].ref)); }
    function permisReq(k, par, mom) { return k === 'min' || manqueMax('r:max') || manqueMax('r:max-' + par) || manqueMax('m:max-' + mom); }
    var REQS = ['']; ['min', 'max'].forEach(function (k) { REQ_PAR.forEach(function (t) {
      if (rang['r:' + k + '-' + t[0]] === undefined) return;
      if (t[0] === 'badge') { if (k === 'min') REQS.push('min-badge'); } else MOMENTS.forEach(function (q) { if (permisReq(k, t[0], q[0])) REQS.push(k + '-' + t[0] + '-' + q[0]); }); }); });
    // 493 : un prérequis Science est proposé seulement s'il est demandé ou s'il manque vraiment.
    SCI.forEach(function (v) { if (manqueMax('rs:' + v) || manqueMax('rs:tous')) REQS.push('min-science-' + v); });
    var PVS = ['', 'fixe', 'ressource', 'badge', 'tuile'];
    function avec(s, x) { var q = { couleur: s.couleur, effet: s.effet, detail: s.detail, badges: s.badges, tranche: s.tranche, req: s.req, pv: s.pv }; for (var k in x) q[k] = x[k]; return q; }
    function variantes(s) {
      var l = [], nus = s.badges.filter(function (b) { return b !== 'event'; });
      ['vert', 'bleu', 'rouge'].forEach(function (k) { effets.forEach(function (e) {
        var E = EFFET[e]; if (E.c.indexOf(k) < 0) return;
        precisions(e).forEach(function (d) { l.push(avec(s, { couleur: k, effet: e, detail: d, badges: bg(k, nus), tranche: Math.min(E.max === undefined ? 3 : E.max, Math.max(s.tranche, E.t)), pv: E.pv ? s.pv || 'fixe' : k === 'rouge' ? '' : s.pv })); });
      }); });
      ens.concat(ens3).forEach(function (b) { l.push(avec(s, { badges: bg(s.couleur, b) })); });
      [0, 1, 2, 3].forEach(function (t) { l.push(avec(s, { tranche: t })); });
      REQS.forEach(function (r) { l.push(avec(s, { req: r })); }); PVS.forEach(function (v) { l.push(avec(s, { pv: v })); });
      return l.filter(permis);
    }
    return { libres: libres, ens: ens, ens3: ens3, effets: effets, precisions: precisions, reqs: REQS, pvs: PVS, avec: avec, variantes: variantes };
  }
  // buts : une statistique par carte demandée (« Créer 5 cartes Terre » = cinq fois b:earth). Rend le moins de cartes possible (449) :
  // { n, demandees, specs, groupes, types }. Une seule case cochée : n = demandees.
  function creations(P, R, o, buts) {
    if (!buts || !buts.length) return { n: 0, specs: [], groupes: [], types: [] };
    var tout = {}; for (var k0 in o || {}) tout[k0] = o[k0]; tout.simple = false;
    var M = mesures(P, R, tout).filter(function (x) { return !x.moyenne; }), K = M.length, n, cnt = M.map(function (x) { return x.cnt; }), val = M.map(function (x) { return x.val; }), rang = {}; M.forEach(function (x, i) { rang[x.id] = i; });
    var actif = M.map(function (x) { return !x.ignoree && !(o && o.simple && x.avance); }), oriente = M.map(function (x) { return !x.ignoree && /^([diomy]:|r:m..-)/.test(x.id); }), horsVert = M.map(function (x) { return x.verdict !== 'ok'; });
    var avant = M.map(function (x) { return x.verdict !== 'ok' && x.serie > x.ref; }), enRetard = M.map(function (x) { return x.verdict !== 'ok' && x.serie < x.ref; }), but = M.map(function (x) { return buts.indexOf(x.id) >= 0; });
    var couleur = M.map(function (x) { return x.bloc === 'couleur' && !x.ignoree; }), lourd = M.map(function () { return 1; }), tenir = 60;
    // Pour N + n cartes : bornes du vert, puis fourchette officielle et son milieu.
    var B;
    function zone(x, N) { var b = N ? tolerance(x.min, o && o.tol, N).vert : 0, h = N ? tolerance(x.max, o && o.tol, N).vert : 0; return [Math.ceil((x.min - b) / 100 * N - 1e-6), Math.floor((x.max + h) / 100 * N + 1e-6), x.min / 100 * N, x.max / 100 * N]; }
    // À égalité, ramener ce qui est orange ou rouge (ou demandé) dans la fourchette, plutôt vers son milieu.
    function loin(v, z) { return 0.9 * Math.abs(v - borner(v, z[2], z[3])) + 0.1 * Math.abs(v - (z[2] + z[3]) / 2); }
    // « Parmi les cartes à action, parmi les cartes Science… » : le nombre de cartes comptées dépend des cartes choisies. Rangé après les K sommes.
    var C = []; M.forEach(function (x, i) { if (x.compte && x.bloc !== 'cout') C.push(i); });
    function ajuster(s) { C.forEach(function (i, j) { B[i] = zone(M[i], s[K + j]); }); }
    function score(s) {
      var sc = 0; ajuster(s);
      for (var i = 0; i < K; i++) {
        var bas = B[i][0] - s[i], haut = s[i] - B[i][1];
        if (!actif[i]) { if (oriente[i]) sc += 0.02 * Math.max(0, bas, haut); continue; }   // détails cachés : seulement pour choisir la ressource, sans sortir du vert
        if (horsVert[i] || but[i]) sc += 0.1 * loin(s[i], B[i]);   // 472 et 473 : une statistique verte n'attire jamais
        if (bas > 0) sc += lourd[i] * (but[i] ? 10 : enRetard[i] ? 5 : 6) * bas;
        if (haut > 0) sc += lourd[i] * (avant[i] ? 3 : 8) * haut;   // ni nouvel excès, ni excès aggravé
      }
      if (libre) BUTS.forEach(function (b, j) { var x = s[KC + j]; if (x < b.n) sc += tenir * (b.n - x); });   // 449 : chaque case cochée garde son nombre de cartes
      return sc;
    }
    var cache = {}, libre = false, KC = K + C.length, BUTS = [];
    buts.forEach(function (id) { var b = BUTS.filter(function (y) { return y.id === id; })[0]; if (b) b.n++; else BUTS.push({ id: id, n: 1 }); });
    function vec(s) { var k = [s.couleur, s.badges.join('.'), s.tranche, s.req, s.effet, s.detail, s.pv].join('|'); if (!cache[k]) { var c = carteType(s); cache[k] = val.map(function (f) { return f(c); }).concat(C.map(function (i) { return M[i].compte(c) ? 1 : 0; })); var w = cache[k]; BUTS.forEach(function (b) { w.push(sertCarte(c, w, b.id) ? 1 : 0); }); } return cache[k]; }
    function sertCarte(c, w, id) { return id.indexOf('moins:') === 0 ? c.params[id.slice(6)] < 0 : rang[id] === undefined || w[rang[id]] > 0; }
    function sert(s, id) { return BUTS.some(function (b, j) { return b.id === id && vec(s)[KC + j] > 0; }); }
    var demandes = {}; buts.forEach(function (id) { demandes[id] = 1; });
    var ch = choix(M, o, but, demandes), libres = ch.libres, ens3 = ch.ens3, effets = ch.effets, precisions = ch.precisions, REQS = ch.reqs, PVS = ch.pvs, variantes = ch.variantes;
    // Première carte simple qui sert le but.
    function depart(id) {
      var bs = /^h?b:/.test(id) ? [[id.split(':')[1]]] : [[], [libres[0]], libres.slice(0, 2)].concat(ens3.slice(0, 1)), trouve = null;
      [1, 0, 2, 3].some(function (t) { return ['vert', 'bleu', 'rouge'].some(function (k) { return effets.some(function (e) { return precisions(e).some(function (d) { return bs.some(function (b) { return REQS.some(function (r) { return PVS.some(function (v) {
        var s = { couleur: k, effet: e, detail: d, badges: bg(k, b), tranche: t, req: r, pv: v }; if (!permis(s) || !sert(s, id)) return false; trouve = s; return true;
      }); }); }); }); }); }); });
      return trouve || { couleur: 'vert', effet: 'production', detail: 'megacredits', badges: [], tranche: 1, req: '', pv: '' };
    }
    var dep = {}, KT = KC + BUTS.length, vides = cnt.concat(C.map(function (j) { return M[j].N; }), BUTS.map(function () { return 0; }));
    function depuis(id) { return dep[id] || (dep[id] = depart(id)); }
    // Départ mélangé (449) : une carte après l'autre, celle qui répond au plus de demandes encore ouvertes.
    function melange() {
      var reste = BUTS.map(function (b) { return b.n; }), L = [], memo = {};
      function utile(s) { var v = vec(s), z = 0; reste.forEach(function (r, j) { if (r > 0 && v[KC + j]) z += 1 + r / 1000; }); return z; }
      for (var j = 0; j < n; j++) {
        var ouverts = BUTS.filter(function (b, i) { return reste[i] > 0; }), cle = ouverts.map(function (b) { return b.id; }).join(), best = memo[cle];
        if (!best) { best = depuis((ouverts[0] || BUTS[0]).id); (ouverts.length ? ouverts : BUTS.slice(0, 1)).forEach(function (b) {
          var s = depuis(b.id), z = utile(s), mieux = true;
          while (mieux) { mieux = false; variantes(s).forEach(function (x) { var y = utile(x); if (y > z + 1e-9) { z = y; s = x; mieux = true; } }); }
          if (z > utile(best) + 1e-9) best = s;
        }); memo[cle] = best; }
        L.push(best); var v = vec(best); reste = reste.map(function (r, i) { return r - v[KC + i]; });
      }
      return L;
    }
    // Améliore les cartes une par une. strict : une carte par demande, qui sert sa demande ; sinon les demandes sont partagées.
    function resoudre(nb, strict, depuisS) {
      n = nb; libre = !strict; B = M.map(function (x) { return zone(x, x.N + n); });
      var S = strict ? buts.map(depuis) : depuisS ? depuisS.slice() : melange(), t = vides.slice(), i;
      S.forEach(function (s) { var v = vec(s); for (i = 0; i < KT; i++) t[i] += v[i]; });
      var sc = score(t);
      for (var tour = 0; tour < 5; tour++) {
        var mieux = false;
        for (var j = 0; j < n; j++) {
          var v0 = vec(S[j]), L = variantes(S[j]), best = null, bsc = sc, u = new Array(KT);
          for (var q = 0; q < L.length; q++) { if (strict && !sert(L[q], buts[j])) continue; var v = vec(L[q]); for (i = 0; i < KT; i++) u[i] = t[i] - v0[i] + v[i]; var z = score(u); if (z < bsc - 1e-9) { bsc = z; best = L[q]; } }
          if (best) { var vb = vec(best); for (i = 0; i < KT; i++) t[i] += vb[i] - v0[i]; S[j] = best; sc = bsc; mieux = true; }
        }
        if (!mieux) break;
      }
      score(t);   // remet les bornes sur le résultat
      var abimees = 0, teinte = 0; for (i = 0; i < K; i++) if (couleur[i]) teinte += Math.max(0, B[i][0] - t[i], t[i] - B[i][1]);
      for (i = 0; i < K; i++) if (actif[i] && M[i].verdict === 'ok' && (t[i] < B[i][0] || t[i] > B[i][1])) abimees++;
      return { S: S, tenu: BUTS.every(function (b, j) { return t[KC + j] >= b.n; }), abimees: abimees, teinte: teinte, court: BUTS.reduce(function (a, b, j) { return a + Math.max(0, b.n - t[KC + j]); }, 0) };
    }
    var X = null;
    if (BUTS.length > 1) {   // 449 : d'abord le plus petit nombre de cartes qui tient toutes les demandes…
      var bas = Math.max.apply(null, BUTS.map(function (b) { return b.n; })), haut = buts.length, vus = {}, essai = function (k) { return vus[k] || (vus[k] = resoudre(k, false)); };
      while (bas < haut) { var mil = (bas + haut) >> 1; if (essai(mil).tenu) haut = mil; else bas = mil + 1; }
      // … puis quelques cartes de plus, seulement si cela évite d'abîmer des statistiques : une statistique épargnée vaut au plus 3 cartes.
      var cout = Infinity;
      [0, 1, 2, 4, 7].forEach(function (p) { var k = bas + p; if (k >= buts.length || k - bas >= 3 * (X ? X.abimees : 99)) return; var y = essai(k), c = k + 3 * y.abimees; if (y.tenu && c < cout) { cout = c; X = y; } });
    }
    if (!X) X = resoudre(buts.length, true);
    // 646 : les couleurs décident de la note (point 597). SANS UNE CARTE DE PLUS, on cherche les cartes qui les ramènent vers le vert ; quand
    // plusieurs cases sont cochées, il peut manquer pour cela jusqu'à une demande sur dix (sur 56 demandes partagées par 20 cartes : 5 au plus).
    if (X.teinte > 0) {
      var nb = X.S.length, permisCourt = Math.max(X.court, BUTS.length > 1 ? Math.floor(buts.length / 10) : 0), depart0 = X.S;
      [8, 20, 40].forEach(function (p) {
        if (!X.teinte) return;
        lourd = couleur.map(function (k) { return k ? p : 1; });
        [depart0, null].forEach(function (S0) {
          if (!X.teinte) return;
          var y = resoudre(nb, false, S0); if (y.court) { tenir = 400; y = resoudre(nb, false, y.S); tenir = 60; }
          if (y.court <= permisCourt && y.teinte < X.teinte - 1e-9) X = y;
        });
      });
    }
    var specs = X.S.map(specDe);
    return { n: specs.length, demandees: buts.length, specs: specs, groupes: grouper(specs), types: X.S.map(carteType) };
  }
  var noms = {}; RES.concat(RETIRE, POSE).forEach(function (r) { noms[r[0]] = r[1]; });
  // Carte type → ce que le site prépare et affiche (texte, badges, prix…).
  function specDe(s) {
    var e = EFFET[s.effet], d = s.detail, nom = crans(s) === 2 ? e.nom.replace('1 cran', '2 crans').replace('1 tuile', '2 tuiles') : e.nom, det = '';
    if (s.effet === 'production') { nom = 'production ' + de(noms[d]) + (prodN(s) > 1 ? ' (+' + prodN(s) + ')' : ''); det = noms[d]; }
    if (s.effet === 'ressources') { nom = d === 'pioche' ? 'piocher ' + PIOCHE_N + ' cartes' : 'gain ' + de(noms[d]); det = d === 'pioche' ? 'Cartes' : noms[d]; }
    if (s.effet === 'mixte') nom = 'production ' + de(noms[d]) + ' et gain ' + de(noms[d]);
    if (s.effet === 'moteur') { nom = d === 'action' ? 'une action' : d === 'effet' ? 'un effet permanent' : d === 'pioche' ? 'une action qui fait piocher' : 'une action qui pose des ' + noms[d].toLowerCase(); det = d === 'action' ? 'action' : d === 'effet' ? 'effet permanent' : d === 'pioche' ? 'pioche' : noms[d]; }
    if (s.effet === 'retire') { nom = d === 'prod' ? 'baisser une production des autres joueurs' : 'retirer ' + RETIRE_N[d] + ' ' + (d === 'megacredits' ? 'M€' : noms[d].toLowerCase()) + ' aux autres joueurs'; det = d === 'prod' ? 'production' : noms[d]; }
    if (e.signe) { nom = 'gain ' + de(noms[d]) + ', ' + enBaissant(e.g); det = noms[d]; }
    if (s.effet === 'pv' && s.pv !== 'fixe') nom = 'seulement des ' + PV_NOM[s.pv];
    var q = s.req.split('-'), pi = PISTES[q[1]], rq = carteType(s).req, rn = !s.req ? '' : q[1] === 'badge' ? 'Badges' : q[1] === 'science' ? q[2] + ' badges Science' : pi.nom + ' ' + (q[0] === 'max' ? 'maximum ' : 'minimum ') + pi.bornes[{ debut: 0, milieu: 1, fin: 2 }[q[2]]];
    return { couleur: s.couleur, type: { vert: 'green', bleu: 'blue', rouge: 'red' }[s.couleur], badges: s.badges.slice(), cout: COUT_TYPE[s.tranche], tranche: s.tranche, req: rq, reqNom: rn, pv: !!s.pv, pvNom: s.pv ? PV_NOM[s.pv] : '', prod: s.effet === 'production' || s.effet === 'mixte', effet: nom, genre: s.effet, detail: det };
  }
  var BNOM = {}; BADGES.forEach(function (b) { BNOM[b[0]] = b[1]; });

  // ---------- « Créer une carte qui améliore ma série » (points 415 à 421, puis 470 à 474) ----------
  // idees(P, R, options) rend { liste, bloque }. liste : les cartes à proposer, la meilleure d'abord : { s, cle, spec, type, corrige, abime, rang }.
  // rang 1 : corrige sans rien abîmer, vraiment différente des précédentes (4 critères sur 7, dont l'effet ou les badges) ; 2 : pareil, mais plus
  // proche d'une idée déjà donnée ; 3 : fait passer une ou deux statistiques du vert à l'orange (« abime »), jamais au rouge ;
  // seul un détail visible en Mode expert seulement peut l'être davantage (« fort »), et il est annoncé aussi. bloque : les statistiques
  // qui écartent le plus de cartes (pour dire pourquoi il n'y a plus d'idée).
  // Une statistique dans le vert ne guide jamais le choix : elle doit seulement y rester. Hors du vert, la carte ne l'éloigne jamais elle-même (une
  // carte de plus change tous les pourcentages d'un cheveu : toléré si la couleur ne change pas).
  var CRITERES = ['couleur', 'badges', 'tranche', 'req', 'effet', 'detail', 'pv'], MAX_IDEES = 10;
  function cleType(s) { return CRITERES.map(function (k) { return k === 'badges' ? s.badges.join('.') : s[k]; }).join('|'); }
  function differente(a, b, min) {
    var d = CRITERES.filter(function (k) { return k === 'badges' ? a.badges.slice().sort().join() !== b.badges.slice().sort().join() : a[k] !== b[k]; });
    return d.length >= (min || 4) && (d.indexOf('effet') >= 0 || d.indexOf('badges') >= 0);
  }
  function idees(P, R, o) {
    if (!P.length) return { liste: [], bloque: [] };
    var tout = {}; for (var k in o || {}) tout[k] = o[k]; tout.simple = false;
    var M = mesures(P, R, tout).filter(function (m) { return !m.ignoree; }), x = chercher(M, o), l = [], tol = o && o.tol;
    // Mode normal : si les détails cachés bloquent tout, on ne regarde que les statistiques affichées.
    if (!x.nettes.length && o && o.simple) { var y = chercher(M.filter(function (m) { return !m.avance; }), o); if (y.nettes.length) x = y; }
    function prendre(cartes, criteres, max, rang) {
      cartes.sort(function (a, b) { return b.z - a.z; }).forEach(function (c) {
        if (max <= 0 || l.length >= MAX_IDEES || !l.every(function (i) { return differente(c.s, i.s, criteres); })) return;
        var type = carteType(c.s), fort = false; max--;
        l.push({ s: c.s, cle: c.cle, spec: specDe(c.s), type: type, rang: rang, corrige: c.bon.sort(function (a, b) { return poidsDe(b) * gravite(b) - poidsDe(a) * gravite(a); }), abime: M.filter(function (m) { var e = effetDe(m, type, tol) || {}; if (e.interdit && !e.leger) fort = true; return e.interdit; }), fort: fort });
      });
    }
    prendre(x.nettes, 4, MAX_IDEES, 1); prendre(x.nettes, 3, MAX_IDEES, 2); prendre(x.legeres, 4, 3, 3);
    return { liste: l, bloque: M.filter(function (m) { return x.bloque[m.id]; }).sort(function (a, b) { return x.bloque[b.id] - x.bloque[a.id]; }).slice(0, 3) };
  }
  // Effet d'une carte de plus sur une statistique : { gain, corrige }, { interdit, leger, perte } ou null (rien). leger : du vert à l'orange.
  function effetDe(m, c, tol) {
    var compte = !m.compte || m.compte(c), apport, serie, N = m.N + (m.den ? m.den(c) : un(compte)), t, ref;
    if (m.quotient) {
      if (!compte && !m.moyenne(c)) return null;
      serie = N ? (m.cnt + m.moyenne(c)) / N : 0; apport = true; ref = borner(serie, m.min, m.max); t = tolerance(ref, tol, nTol(m, N));
    } else if (m.moyenne) {
      if (!compte) return null;
      var x = m.moyenne(c); serie = m.med ? mediane(m.valeurs.concat([x]).sort(function (a, b) { return a - b; })) : (m.serie * m.N + x) / N; apport = true; ref = borner(serie, m.min, m.max); t = tolerance(ref, tol, nTol(m, N));
    } else { var v = m.val(c); serie = N ? (m.cnt + v) * 100 / N : 0; apport = v !== 0 || (!!m.compte && compte && m.bloc !== 'cout'); ref = borner(serie, m.min, m.max); t = tolerance(ref, tol, N); }
    var a0 = Math.abs(m.ecart), a1 = Math.abs(serie - ref), ok1 = a1 <= t.vert + 1e-9;
    if (m.verdict === 'ok') return ok1 ? null : { interdit: true, leger: a1 <= t.orange + 1e-9, perte: poidsDe(m) * (a1 - a0) / m.tol.vert };
    if ((apport && a1 > a0 + 1e-9) || (m.verdict === 'warn' && a1 > t.orange + 1e-9)) return { interdit: true };
    return { gain: poidsDe(m) * (a0 - a1) / m.tol.vert, corrige: apport && a1 < a0 - 1e-9 };
  }
  function chercher(M, o) {
    var ch = choix(M, o, M.map(function () { return false; })), tol = o && o.tol, cache = {}, r = { nettes: [], legeres: [], bloque: {} };
    function juger(s) {
      var k = cleType(s); if (cache[k] !== undefined) return cache[k];
      var c = carteType(s), z = 0, bon = [], non = 0, legers = 0, perte = 0;
      M.forEach(function (m) {
        var e = effetDe(m, c, tol); if (!e) return;
        if (e.interdit) { non++; r.bloque[m.id] = (r.bloque[m.id] || 0) + 1; if (e.leger) { legers++; perte += e.perte; } return; }
        z += e.gain; if (e.corrige) bon.push(m);
      });
      if (bon.length && z - perte > 0 && (!non || (legers === non && non <= 2))) (non ? r.legeres : r.nettes).push({ s: s, z: z - perte, bon: bon, cle: k });
      return (cache[k] = z - 1000 * non);
    }
    // Pour chaque effet, la meilleure carte autour (badges, coût, prérequis, PV), critère par critère.
    ['vert', 'bleu', 'rouge'].forEach(function (coul) { ch.effets.forEach(function (e) {
      var E = EFFET[e]; if (E.c.indexOf(coul) < 0) return;
      ch.precisions(e).forEach(function (d) {
        var s = { couleur: coul, effet: e, detail: d, badges: bg(coul, ch.libres.slice(0, 1)), tranche: Math.min(E.max === undefined ? 3 : E.max, Math.max(1, E.t)), req: '', pv: E.pv ? 'fixe' : '' }, z = juger(s);
        for (var tour = 0; tour < 2; tour++) {
          var L = [ch.ens.map(function (b) { return { badges: bg(coul, b) }; }), [0, 1, 2, 3].map(function (t) { return { tranche: t }; }), ch.reqs.map(function (q) { return { req: q }; }), ch.pvs.map(function (v) { return { pv: v }; })], mieux = false;
          L.forEach(function (l) { var base = s; l.forEach(function (x) { var n = ch.avec(base, x); if (!permis(n)) return; var y = juger(n); if (y > z + 1e-9) { z = y; s = n; mieux = true; } }); });
          if (!mieux) break;
        }
      });
    }); });
    return r;
  }

  // ---------- Note sur 10, problèmes et risques (points 390, 392, 394 et 426) ----------
  // Poids 3 : ce qui fait le jeu ; 2 : important ; 1 : détails ; 0 : ignoré.
  function poidsDe(m) { return m.ignoree || m.acceptee ? 0 : poidsBrut(m); }
  function poidsBrut(m) {
    if (/^(k:|g:|i:pioche$|h:|y:megacredits$|pv:total$|a:moy$)/.test(m.id)) return 3;
    if (m.sous) return 1;
    return /^(b:|c:|r:|rs:|x:|y:|p:|co:|tu:|v:jovien$|hb:science$)/.test(m.id) ? 2 : 1;
  }
  // 455 : trop de paramètres globaux compte comme le reste ; le danger est dit dans les risques (« Partie trop courte »).
  function gravite(m) { return m.verdict === 'ok' || m.ignoree || m.acceptee ? 0 : Math.min(4, Math.abs(m.ecart) / m.tol.vert); }
  // Point 646 : une solution refusée (« Impossible / je ne veux pas ») = un écart ACCEPTÉ, compté comme réussi, avec ses « dont ».
  // G : { statistique: écart au moment du refus }. Un écart qui se réduit reste accepté ; s'il s'aggrave nettement, il compte de nouveau.
  // Couleurs, nombre de badges et tranches de coût font toujours 100 % : quand tout ce qui manque dans le bloc est accepté, l'excès d'en face,
  // qui n'est que son reflet, l'est aussi. Marque m.acceptee et rend M.
  function aggravee(m, e) { return (m.ecart * e <= 0 || Math.abs(m.ecart) > Math.abs(e)) && Math.abs(m.ecart - e) > Math.max(0.5 * Math.abs(e), m.tol.vert); }
  function accepter(M, G) {
    var q = parId(M);
    M.forEach(function (m) { m.acceptee = !m.ignoree && m.verdict !== 'ok' && G[m.id] !== undefined && !aggravee(m, G[m.id]); });
    ['couleur', 'nb', 'cout'].forEach(function (b) {
      var l = M.filter(function (m) { return m.bloc === b && !m.moyenne && !m.ignoree && m.verdict !== 'ok'; }), manques = l.filter(function (m) { return m.ecart < 0; });
      if (manques.length && manques.every(function (m) { return m.acceptee; })) l.forEach(function (m) { m.acceptee = true; });
    });
    M.forEach(function (m) { if (m.mere && q[m.mere] && q[m.mere].acceptee && m.verdict !== 'ok' && !m.ignoree) m.acceptee = true; });
    return M;
  }
  // ---------- Cartes mortes et cartes bizarres (point 708) ----------
  // Extensions dont une carte peut dépendre. Un BADGE Vénus ou une « carte Vénus » n'est pas une dépendance : ces cartes se jouent sans l'extension.
  var EXT_NOM = { V: 'Vénus', C: 'Colonies', T: 'Turmoil' };
  var DEP = { C: /coloni(e|es)(?![a-zà-ÿ])|flottes? march|commerce[rz](?![a-zà-ÿ])/, T: /délégué|influence|(^|[^a-zà-ÿ])partis?(?![a-zà-ÿ])|président|parlement|gouvern/, V: /v[ée]nus|projet standard purification/ };
  var REQ_PHRASE = /^(action|effet)?\s*:?\s*(nécessite|requiert|vous devez (posséder|avoir|être)|il faut )|doit être (à|de)|ait atteint|^prérequis/;
  var IMP = 'augmentez|montez|placez|posez|gagnez|ajoutez|piochez|retirez|diminuez|baissez|volez|commercez|dépensez|perdez|payez|défaussez|faites|regardez|échangez|copiez|jouez|déplacez|construisez|remplacez|révélez|prenez|doublez|réduisez|utilisez';
  var COUPE = new RegExp('(?:\\s+(?:et|ou|puis)\\s+|\\s*,\\s*(?:et |ou |puis )?)(?=(?:' + IMP + ')(?![a-zà-ÿ-]))', 'g'), SANS_GAIN = /^(diminuez|baissez votre|perdez|dépensez|payez|défaussez)/;
  var DECLENCHE = /^(lorsqu|chaque fois|quand |à chaque |après |si |une fois )/;
  function demande(s) {   // lettres des extensions dont parle un bout de phrase
    s = s.replace(/(badges?|cartes?|symboles?|icônes?)( ?[a-zà-ÿ]+,?){0,3} v[ée]nus(?![a-zà-ÿ])/g, ' '); return ['V', 'C', 'T'].filter(function (l) { return DEP[l].test(s); });
  }
  // Lit les textes de la carte une fois pour toutes. t : { effets: [...], description, prerequis }. Range dans la carte :
  //  c.depReq = [{ x: extension, max }] ; c.effetsDe = pour chaque chose utile que fait la carte, les lettres des extensions nécessaires (« » = aucune) ;
  //  c.politique (Turmoil : la carte agit sur les partis, les délégués ou l'influence).
  function lireTextes(c, t) {
    var req = [], eff = [], dep = [], vu = {};
    function plat(s) { return String(s || '').replace(/[’ʼ]/g, '\'').replace(/\s+/g, ' ').toLowerCase().trim(); }
    [].concat(t.effets || [], t.description || []).forEach(function (bloc) {
      plat(bloc).split(/[.;|\n]+(?:\s|\)|$)|\)\s*\(/).forEach(function (s) {
        s = s.replace(/^[\s([]+|[\s)\]]+$/g, ''); if (!s) return;
        if (REQ_PHRASE.test(s)) { req.push(s); return; }
        s = s.replace(/^(action|effet)\s*:\s*/, ''); if (/^(max|maximum)(?![a-zà-ÿ])/.test(s)) return;
        // Sa condition tombe : toute la phrase tombe.
        var v = s.indexOf(','), si = DECLENCHE.test(s) ? demande(v > 0 ? s.slice(0, v) : s) : [];
        s.split(COUPE).forEach(function (b) { b = b.trim(); var d = si.concat(demande(b)).filter(function (x, i, l) { return l.indexOf(x) === i; }); if (b && !(SANS_GAIN.test(b) && !d.length) && !/^-\s*\d+ pv/.test(b)) eff.push(d.join('')); });
      });
    });
    req.push(plat(t.prerequis)); c.reqVenus = 0;
    req.forEach(function (s) { var v = /ou moins|au maximum/.test(s) ? null : /(\d+|une?) badges? v[ée]nus/.exec(s); if (v) c.reqVenus = Number(v[1]) || 1; });
    req.forEach(function (s) { demande(s).forEach(function (x) { if (!vu[x]) { vu[x] = 1; dep.push({ x: x, max: /au maximum|ou moins|au plus|pas plus|inférieur/.test(s) }); } }); });
    if (c.reqPar === 'venus' && !vu.V) dep.push({ x: 'V', max: c.req === 'maximum' });
    if (c.req === 'turmoil' && !vu.T) dep.push({ x: 'T', max: false });
    if (c.pvFixe > 0) eff.push('');   // des PV servent toujours
    // Les icônes ne mentent pas : elles complètent une carte sans texte.
    if (!eff.length) { if (c.colonie || c.commerce || c.flotte) eff.push('C'); if (c.params && c.params.venus > 0) eff.push('V'); }
    c.depReq = dep; c.effetsDe = eff; c.parti = dep.some(function (d) { return d.x === 'T'; }); c.politique = eff.some(function (e) { return e.indexOf('T') >= 0; });
    return c;
  }
  // jouees : lettres des extensions jouées (V, C, T). Rend { mortes, bizarres } : [{ c, raison }]. Seulement les cartes projet.
  function classer(P, jouees) {
    var j = String(jouees || ''), out = { mortes: [], bizarres: [] }, venus = P.filter(function (c) { return /(^|,)(venus|wild)(,|$)/.test((c.tags || []).join(',')); }).length;
    function sans(x) { return j.indexOf(x) < 0; }
    function noms(l) { return liste(l.split('').filter(sans).map(function (x) { return EXT_NOM[x]; })); }
    // Une carte rouge ne garde pas ses badges en jeu : ils ne la sauvent pas.
    P.forEach(function (c) {
      var req = (c.depReq || (c.req === 'turmoil' ? [{ x: 'T' }] : c.reqPar === 'venus' ? [{ x: 'V', max: c.req === 'maximum' }] : [])).filter(function (d) { return sans(d.x); }), dur = req.filter(function (d) { return !d.max; })[0], eff = c.effetsDe || [];
      var perdus = eff.filter(function (e) { return e.split('').some(sans); }), badge = c.kind !== 'event' && (c.tags || []).some(function (t) { return t !== 'event'; }), x = perdus.join('').split('').filter(function (l, i, t) { return t.indexOf(l) === i; }).join('');
      if (dur) out.mortes.push({ c: c, raison: { T: 'Son prérequis (parti, chef de parti, président ou délégués) est impossible sans Turmoil', C: 'Son prérequis (colonies en jeu) est impossible sans Colonies', V: 'Son prérequis (Vénus au minimum) est impossible sans Vénus' }[dur.x] });
      else if (sans('V') && c.reqVenus && venus < c.reqVenus) out.mortes.push({ c: c, raison: 'Son prérequis (' + pl(c.reqVenus, 'badge') + ' Vénus) est impossible : ces séries n’ont pas assez de badges Vénus' });
      else if (perdus.length && perdus.length === eff.length && !badge) out.mortes.push({ c: c, raison: 'Son seul effet ne sert à rien sans ' + noms(x) });
      else if (req.length) out.bizarres.push({ c: c, raison: { V: 'Son prérequis (Vénus au maximum) n’a aucun sens sans Vénus', C: 'Son prérequis (colonies au maximum) n’a aucun sens sans Colonies', T: 'Son prérequis n’a aucun sens sans Turmoil' }[req[0].x] });
      else if (perdus.length) out.bizarres.push({ c: c, raison: (perdus.length === eff.length ? 'Son effet' : 'Une partie de son effet') + ' ne sert à rien sans ' + noms(x) + (perdus.length === eff.length ? ' : il ne reste que son badge' : '') });
    });
    return out;
  }

  // ---------- Note sur 10 (point 708, 30 décembre 2026 : refaite de zéro) ----------
  // La question : « est-ce que ce paquet passe, avec les extensions qu'on va jouer ? », comme le sentirait un joueur habitué au jeu officiel.
  // On part de 10 ; chaque écart retire des points, d'autant plus qu'il est grand (repères : 25 %, 50 % puis 75 % d'écart à l'officiel). Aucune part n'est
  // protégée. Une statistique ignorée, ou un écart accepté (646), ne compte pas du tout. [points retirés à 25, 50 et 75 % d'écart]
  var NIVEAUX = { haut: [1, 2, 4], moyen: [0.5, 1.5, 3], bas: [0.25, 0.75, 2] };
  var FAMILLES = [['V', 'Vénus', 'haut'], ['C', 'Colonies', 'haut'], ['T', 'Turmoil', 'haut'], ['couleurs', 'Couleurs des cartes', 'haut'], ['badges', 'Badges', 'haut'], ['globaux', 'Paramètres globaux', 'haut'], ['science', 'Science', 'haut'], ['jovien', 'Jovien', 'haut'],
    ['couts', 'Coûts', 'moyen'], ['economie', 'Économie', 'moyen'], ['pioche', 'Pioche', 'moyen'], ['attaques', 'Attaques', 'bas'], ['prerequis', 'Prérequis', 'bas'], ['pv', 'Points de victoire', 'bas'], ['reste', 'Autres effets', 'bas']];
  function familleDe(m) {
    var id = m.id, g = id.split(':')[0], e = extDe(id); if (e) return e;
    if (id === 'b:event' || m.role === 'discret') return '';   // déjà comptés : les cartes rouges, l'oxygène
    if (id === 'b:science' || id === 'rs:tous' || id === 'rs:offre') return 'science';
    if (id === 'b:jovian' || id === 'v:jovien') return 'jovien';
    if (g === 'p') return { production: 'economie', ressources: 'economie', pv: 'pv' }[id.slice(2)] || 'reste';
    if (id === 'o:pv') return 'pv'; if (id === 'i:pioche') return 'pioche';
    return { k: 'couleurs', b: 'badges', n: 'badges', g: 'globaux', c: 'couts', a: 'couts', cb: 'couts', y: 'economie', i: 'economie', h: 'pioche', hb: 'pioche', ee: 'economie', rb: 'badges', es: 'couleurs', x: 'attaques', q: 'attaques', r: 'prerequis', m: 'prerequis', rs: 'prerequis', pv: 'pv', v: 'pv' }[g] || 'reste';
  }
  // Importance d'une statistique dans sa famille : un petit badge ou un détail pèse moins qu'une grande part du jeu.
  function importance(m) {
    var g = m.id.split(':')[0];
    if (g === 'b' && !/science|jovian|venus/.test(m.id)) return Math.min(1, Math.max(m.serie, m.ref) / 10);
    if (m.id === 'v:jovien') return 0.5;
    if (g === 'c' || g === 'co' || g === 'tu') return Math.min(1, Math.max(m.serie, m.ref) / (g === 'c' ? 20 : 4));
    if (g === 'cb') return Math.min(0.4, m.N / 50);
    if (g === 'n' || m.sous || m.avance || extDe(m.id) && !/^[bg]:/.test(m.id)) return 0.4;
    return 1;
  }
  // Hasard d'un tirage : un petit paquet tiré dans les vraies cartes s'écarte tout seul de l'officiel. Ce que ce hasard explique ne retire rien.
  function hasard(m) {
    var n = Math.max(1, m.N);
    if (m.quotient) return m.ref * Math.sqrt(1 / Math.max(1, m.cnt) + 1 / n);
    if (m.moyenne) return Math.max(m.dispersion || 0, m.unite === 'mc' ? 7 : 1) * (m.med ? 1.25 : 1) / Math.sqrt(n);
    if (m.unite === '%') { var p = borner(Math.max(Math.abs(m.ref), 1) / 100, 0.01, 0.99); return 100 * Math.sqrt(p * (1 - p) / n); }
    return 100 * Math.max(m.dispersion || 0, Math.sqrt(2 * Math.abs(m.ref) / 100)) / Math.sqrt(n);
  }
  // Écart relatif (0,5 = moitié de trop ou moitié en moins). Plancher : une part minuscule du jeu officiel ne donne pas un écart énorme pour une carte.
  var PLANCHER = { '%': 5, cran: 5, res: 20, pv: 30, prod: 25, carte: 10, mc: 1, badge: 0.5, ratio: 0.5 };
  function relatif(m) { return Math.abs(m.ecart) / Math.max(Math.abs(m.ref), PLANCHER[m.unite] || 1) * (m.unite === 'mc' ? 2 : 1); }   // des M€ : une moyenne bouge deux fois moins
  // horsNote : extension pas jouée, mais ses cartes ou un Excel donnent la ligne.
  function compteNote(m) { return !m.ignoree && !m.acceptee && !m.horsNote; }
  function pointsDe(m) {
    var f = familleDe(m), d = Math.abs(m.ecart); if (!f || !compteNote(m) || m.verdict === 'ok') return 0;
    var b = Math.max(m.tol.vert, 1.6 * hasard(m)), rampe = borner(d / b - 1, 0, 1), x = relatif(m), T = NIVEAUX[FAMILLES.filter(function (F) { return F[0] === f; })[0][2]];
    var p = x <= 0.25 ? x / 0.25 * T[0] : x <= 0.5 ? T[0] + (x - 0.25) / 0.25 * (T[1] - T[0]) : T[1] + Math.min(1, (x - 0.5) / 0.25) * (T[2] - T[1]);
    return p * rampe * importance(m);
  }
  // Part d'une extension jouée dans le paquet, et part officielle (base + cette extension) : { n, attendu, N }, en cartes ou en crans.
  var PART_EXT = { V: ['b:venus'], C: ['co:flotte', 'co:commerce', 'co:colonie'], T: ['tu:parti', 'tu:politique'] };
  function partExt(q, x) {
    var l = PART_EXT[x].map(function (i) { return q[i]; }).filter(Boolean); if (!l.length || !l.every(compteNote)) return null;
    return { serie: l.reduce(function (s, m) { return s + m.serie; }, 0), min: l.reduce(function (s, m) { return s + m.min; }, 0), max: l.reduce(function (s, m) { return s + m.max; }, 0), N: l[0].N };
  }
  function nomBas(m) { return m.nom.charAt(0).toLowerCase() + m.nom.slice(1); }
  // Ce qui rend le paquet pas jouable à lui seul : plus de moitié d'écart sur une extension jouée, une couleur, un badge important ou un paramètre global.
  // [{ id, famille, t }], la phrase est celle du bandeau. Un écart que le seul hasard expliquerait (petit paquet) ne bloque pas.
  function blocages(M) {
    var q = parId(M), out = [];
    ['V', 'C', 'T'].forEach(function (x) {
      var p = partExt(q, x); if (!p) return;
      var peu = p.serie < p.min * 0.5 && p.serie < p.min, trop = p.serie > p.max * 1.5, sd = 100 * Math.sqrt(p.min / 100 / Math.max(1, p.N)), vide = !p.serie && p.min * p.N >= 150;
      if (peu && (vide || p.min - p.serie > 2.5 * sd)) out.push({ id: x, famille: x, manque: true, t: x === 'V' ? (p.serie ? 'Vénus trop diluée' : 'aucun badge Vénus') : p.serie ? (x === 'C' ? 'trop peu de cartes qui utilisent les colonies' : 'trop peu de cartes Turmoil (partis, délégués)') : x === 'C' ? 'aucune carte n’utilise les colonies' : 'aucune carte Turmoil (partis, délégués)' });
      else if (trop && p.serie - p.max > 2.5 * sd) out.push({ id: x, famille: x, t: 'trop de cartes ' + EXT_NOM[x] });
    });
    M.forEach(function (m) {
      var g = m.id.split(':')[0]; if (!compteNote(m) || m.verdict === 'ok' || relatif(m) <= 0.5 || Math.abs(m.ecart) <= 2.5 * hasard(m)) return;
      var trop = m.ecart > 0, u = trop ? 'trop de ' : 'pas assez de ', d = null;
      if (g === 'k') d = u + nomBas(m);
      else if (g === 'b' && m.id !== 'b:event' && m.id !== 'b:venus' && Math.max(m.serie, m.ref) >= 8) d = u + 'badges ' + m.nom;
      else if (g === 'g') { if (m.id === 'g:venus' && out.some(function (o) { return o.id === 'V'; })) return; d = u + { temperature: 'cartes qui montent la température', oxygene: 'cartes qui montent l’oxygène', ocean: 'tuiles Océan', venus: 'cartes qui montent Vénus' }[m.id.slice(2)]; }
      if (d) out.push({ id: m.id, famille: familleDe(m), t: d, manque: !trop, force: relatif(m) });
    });
    return out.sort(function (a, b) { return (a.force ? 1 : 0) - (b.force ? 1 : 0) || b.force - a.force; });
  }
  // La note. cartes (facultatif) : { mortes, bizarres } de classer().
  // Rend { note, exact, verdict, raison, raisons, brut, sansMortes, blocages, points: [{ id, famille, pts }], familles: [{ id, nom, pts, max, pire }], ignorees }.
  var PLAFOND = 4;
  function note(M, cartes) {
    var pts = M.map(function (m) { return { id: m.id, m: m, famille: familleDe(m), pts: pointsDe(m) }; }).filter(function (x) { return x.pts > 0.005; }).sort(function (a, b) { return b.pts - a.pts; }), q = parId(M);
    var F = FAMILLES.map(function (f) {
      // La pire statistique compte en entier, la suivante pour la moitié, puis le quart : plusieurs écarts de la même famille disent en partie la même chose.
      var l = pts.filter(function (x) { return x.famille === f[0]; }), max = NIVEAUX[f[2]][2], s = 0; l.forEach(function (x, i) { s += x.pts / Math.pow(2, i); });
      return { id: f[0], nom: f[1], max: max, pts: Math.min(max, s), pire: l[0] ? l[0].m : null, present: M.some(function (m) { return familleDe(m) === f[0]; }), compte: M.some(function (m) { return familleDe(m) === f[0] && compteNote(m); }) };
    }).filter(function (f) { return f.present; });
    var bl = blocages(M), mortes = cartes ? cartes.mortes.length : 0, biz = cartes ? cartes.bizarres.length : 0, N = Math.max(1, (q['k:vert'] || M[0] || {}).N || 1);
    var moinsBiz = biz ? Math.min(2, 0.2 + 15 * biz / N) : 0, brut = Math.max(0, 10 - F.reduce(function (s, f) { return s + f.pts; }, 0) - moinsBiz), sansMortes = bl.length ? Math.min(PLAFOND, brut) : brut, n = sansMortes;
    // Point 756 (remplace la règle du 30 décembre) : une carte morte ne plafonne plus la note. Elle est signalée à part (alerte orange du bandeau,
    // avec « Ignorer ») et la note est calculée sur les cartes jouables (preparerBandeau, js/analyse-serie.js). Seule une extension jouée trop diluée bloque encore à 4.
    var rs = []; bl.forEach(function (b) { rs.push(b.t); });
    if (!rs.length) { rs = F.filter(function (f) { return f.pts >= 0.3 && f.pire; }).sort(function (a, b) { return b.pts - a.pts; }).slice(0, 3).map(function (f) { return raisonDe(f); }); if (biz && moinsBiz >= 0.3) rs.push(pl(biz, 'carte') + ' bizarre' + (biz > 1 ? 's' : '')); }
    function a1(x) { return Math.round(x * 10 + 1e-6) / 10; }
    var v = a1(n), r = rs.slice(0, 2).join(', ');
    return { note: v, exact: Math.round(n * 1000) / 1000, brut: a1(brut), sansMortes: a1(sansMortes), verdict: v >= 7 ? 'ok' : v >= 5 ? 'warn' : 'bad', raison: r ? r.charAt(0).toUpperCase() + r.slice(1) + (rs.length > 2 ? '…' : '') : '', raisons: rs, blocages: bl, mortes: mortes, bizarres: biz, moinsBizarres: moinsBiz, points: pts, familles: F, ignorees: ignorees(M) };
  }
  function raisonDe(f) {
    var m = f.pire, u = m.ecart > 0, g = m.id.split(':')[0];
    if (g === 'k') return (u ? 'trop de ' : 'pas assez de ') + nomBas(m); if (g === 'b') return (u ? 'trop de badges ' : 'pas assez de badges ') + m.nom;
    if (f.id === 'couts' && g === 'a') return u ? 'cartes trop chères' : 'cartes trop bon marché';
    return { V: 'Vénus', C: 'Colonies', T: 'Turmoil', couleurs: 'couleurs des cartes', badges: 'nombre de badges par carte', globaux: (u ? 'trop' : 'pas assez') + ' de paramètres globaux', science: 'prérequis Science', jovien: 'cartes à PV par badge Jovien', couts: 'coûts', economie: 'économie', pioche: 'pioche', attaques: u ? 'trop d’attaques' : 'pas assez d’attaques', prerequis: 'prérequis', pv: u ? 'trop de PV' : 'pas assez de PV', reste: 'autres effets' }[f.id] + (/^[VCT]$/.test(f.id) || /^(coûts|économie|pioche|prérequis)$/.test(f.id) ? ' loin de l’officiel' : '');
  }
  // Ce que Julien a sorti de la note : statistiques ignorées par lui (un « dont » suit sa ligne : il ne compte pas deux fois) et écarts acceptés.
  function ignorees(M) { return M.filter(function (m) { return m.acceptee && !m.mere || m.ignoree && !m.parMere && m.role !== 'discret'; }).length; }
  // Ce qui empêche encore la note de monter, du plus lourd au plus léger : [{ m, gain }], gain = points rendus si l'écart disparaissait (sans le plafond de 4).
  function freins(M) {
    var n = note(M).points; function total() { return note(M).familles.reduce(function (s, f) { return s + f.pts; }, 0); }
    var t = total();
    return n.map(function (x) { x.m.acceptee = true; var g = t - total(); x.m.acceptee = false; return { m: x.m, gain: g, force: x.pts }; })
      .sort(function (a, b) { return b.gain - a.gain || b.force - a.force; });
  }

  // ---------- Quel paquet jouer ? (point 708) ----------
  // Julien mélange des séries entières et ne trie jamais carte par carte : on lui propose UNE série en entier, plus N cartes tirées au hasard dans les autres.
  // P : les cartes ; x : lettre d'une extension jouée, ou une statistique (mesure) ; o : réglages ; jouees : extensions jouées ; serieDe(carte) → code ;
  // accepte(M) : écarts acceptés. Rend { serie, taille, n, prises, dispo, total, note } ; { manque } = cartes qu'il faudrait en plus quand aucune série
  // n'est assez riche ; ou null.
  function aExt(c, x) { return x === 'V' ? (c.tags || []).indexOf('venus') >= 0 : x === 'C' ? !!(c.flotte || c.commerce || c.colonie) : !!(c.parti || c.politique || c.req === 'turmoil'); }
  // Part officielle de « base + cette extension » (Vénus : 12 % des cartes).
  function partOfficielle(R, x) {
    var sans = String(R.lettres || '').replace(/[A-Z]/g, ''), c = combinaison(x + sans); if (!c || c.n < 40) c = combinaison(x); if (!c) return 0;
    return definitions(c, { venus: x === 'V', colonies: x === 'C', turmoil: x === 'T' }).filter(function (d) { return PART_EXT[x].indexOf(d.id) >= 0; }).reduce(function (s, d) { return s + d.ref; }, 0) / 100;
  }
  // Toujours le même tirage pour la même graine : la note proposée ne change pas d'un affichage à l'autre.
  function tirage(l, n, graine) { l = l.slice(); var s = graine; for (var i = l.length - 1; i > 0; i--) { s = (s * 16807) % 2147483647; var j = s % (i + 1), z = l[i]; l[i] = l[j]; l[j] = z; } return l.slice(0, n); }
  function paquet(P, R, o, jouees, x, serieDe, accepte) {
    var ext = typeof x === 'string', p = ext ? partOfficielle(R, x) : x.ref / 100, val = ext ? function (c) { return un(aExt(c, x)); } : function (c) { return Number(x.val(c)) || 0; }; if (!(p > 0)) return null;
    var morte = classer(P, jouees).mortes.map(function (m) { return m.c; }), vives = P.filter(function (c) { return morte.indexOf(c) < 0; }), S = {}, tot = 0, n = vives.length; if (!n) return null;
    vives.forEach(function (c) { var k = serieDe(c), s = S[k] || (S[k] = { k: k, l: [], a: 0 }), v = val(c); s.l.push(c); s.a += v; tot += v; });
    var L = Object.keys(S).map(function (k) { return S[k]; }).sort(function (a, b) { return b.a / b.l.length - a.a / a.l.length; }), riche = L[0];
    if (riche.a / riche.l.length <= p && tot / n < p) return { serie: riche.k, manque: Math.max(1, Math.ceil((p * n - tot) / (1 - p) - 1e-9)), part: p };
    function essai(s) {
      var autres = vives.filter(function (c) { return serieDe(c) !== s.k; }), q = autres.length ? (tot - s.a) / autres.length : 0, e = s.a / s.l.length - p; if (Math.abs(p - q) < 0.05 * p) return null;
      // Mélange (s.l + N cartes à la part q) = p. N ≤ 0 : les autres séries penchent du même côté, elles n'y changeront rien.
      var N = Math.floor((s.a - p * s.l.length) / (p - q) + 1e-9); if (ext && e > 0 && N <= 0) N = Math.floor(s.a / p) - s.l.length; if (N <= 0) return null;
      var pris = Math.min(N, autres.length), notes = [11, 23, 47, 91, 137].map(function (g) { var D = s.l.concat(tirage(autres, pris, g)), M = mesures(D, R, o); if (accepte) accepte(M); return note(M, classer(D, jouees)).note; }).sort(function (a, b) { return a - b; });
      return { serie: s.k, taille: s.l.length, n: N, prises: pris, dispo: autres.length, total: s.l.length + pris, note: notes[2], part: p };
    }
    var E = (ext ? [riche] : L).map(essai).filter(Boolean); if (!ext) E = E.filter(function (e) { return e.n <= e.dispo; });
    return E.sort(function (a, b) { return b.note - a.note; })[0] || null;
  }
  function problemes(M, n) {
    var vus = {}, l = M.filter(function (m) { return poidsDe(m) && m.verdict !== 'ok'; });
    var pts = {}; note(M).points.forEach(function (x) { pts[x.id] = x.pts; });
    function force(m) { return (pts[m.id] || 0) * 100 + poidsDe(m) * gravite(m); }   // 708 : d'abord ce qui coûte le plus de points
    // Un détail ne répète pas sa ligne mère ; une seule ligne pour la pioche et une seule pour les coûts par badge.
    return l.sort(function (a, b) { return force(b) - force(a); }).filter(function (m) { var k = m.mere || (/^(pioche|coutbadge)$/.test(m.bloc) ? m.bloc : m.id); if (vus[k]) return false; vus[k] = 1; return true; }).slice(0, n || 3);
  }
  function liste(l) { return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1]; }
  // Les onze risques validés par Julien (392, 397), plus les cartes mortes (452, 455). { id, titre, texte, stats: [identifiants], force }
  function risques(M, tol, n) {
    var q = parId(M), out = [];
    function g(id) { return q[id] ? gravite(q[id]) * (q[id].ecart > 0 ? 1 : -1) : 0; }
    function dire(id, poids, force, titre, texte, stats) { if (force > 0) out.push({ id: id, titre: titre, texte: texte, stats: stats, force: poids * force }); }
    function pire(ids, sens) { return ids.map(function (i) { return { m: q[i], f: g(i) * sens }; }).filter(function (x) { return x.f > 0; }).sort(function (a, b) { return b.f - a.f; }); }
    // 1 et 2 : durée de la partie, sur le total des paramètres suivis.
    var par = M.filter(function (m) { return m.bloc === 'param' && !m.ignoree && !m.acceptee; });
    if (par.length) {
      var s = par.reduce(function (a, m) { return a + m.serie; }, 0), rf = par.reduce(function (a, m) { return a + m.ref; }, 0), N = par[0].N, t = tolerance(rf, tol, N), a = Math.abs(s - rf), f = a > t.vert + 1e-9 ? Math.min(4, a / t.vert) : 0, chiffres = Math.round(s * N / 100) + ' crans, il en faudrait ' + Math.round(rf * N / 100);
      var noms = liste(par.filter(function (m) { return m.verdict !== 'ok' && (m.ecart > 0) === (s > rf); }).map(function (m) { return nomBas(m); }));
      // 488 : la chaleur monte la température, les plantes l'oxygène : trop de production raccourcit la partie aussi.
      var pc = pire(['y:heat', 'y:plants'], 1), trop = s > rf && f > 0, prodTrop = pc.length ? (trop ? ' Trop de production ' : 'Trop de production ') + liste(pc.map(function (x) { return de(x.m.court); })) + ' : elle ' + (pc.length > 1 ? 'fait monter la température et l’oxygène' : pc[0].m.id === 'y:heat' ? 'fait monter la température' : 'devient des Forêts, donc de l’oxygène') + '.' : '';
      if (trop || (pc.length && !f)) dire('courte', 6, Math.max(trop ? f : 0, pc.length ? pc[0].f : 0), 'Partie trop courte', (trop ? 'Trop de crans' + (noms ? ' (' + noms + ')' : '') + ' : ' + chiffres + '.' : '') + prodTrop + ' La partie finira en moins de générations, et rien dans le jeu ne la freine.', (trop ? par.map(function (m) { return m.id; }) : []).concat(pc.map(function (x) { return x.m.id; })));
      else if (s < rf) dire('longue', 3, f, 'Partie plus longue', 'Pas assez de crans' + (noms ? ' (' + noms + ')' : '') + ' : ' + chiffres + '. Moins grave : les projets standards permettent toujours de la finir.', par.map(function (m) { return m.id; }));
    }
    // 3 : pioche.
    var pi = ['hb:science', 'i:pioche', 'h:total', 'h:action', 'h:effet'], pm = pire(pi, -1)[0], pp = pire(pi, 1)[0];
    if (pm && (!pp || pm.f >= pp.f)) dire('pioche', 3, pm.f, 'Trop peu de pioche', 'Un joueur Science ne retrouvera pas son moteur de cartes, et les mains se videront vite.', [pm.m.id]);
    else if (pp) dire('pioche', 3, pp.f, 'Trop de pioche', 'Les joueurs auront tant de cartes que les choisir ne coûtera presque plus rien.', [pp.m.id]);
    // 4 : stratégie écrasante (rouge seulement).
    var ec = pire(BADGES.map(function (b) { return 'b:' + b[0]; }).concat(['p:production', 'p:ressources', 'p:moteur']), 1).filter(function (x) { return x.m.verdict === 'bad'; })[0];
    if (ec) dire('ecrasante', 2, ec.f, 'Stratégie écrasante', 'Beaucoup trop de cartes ' + (ec.m.bloc === 'badge' ? ec.m.nom : '« ' + ec.m.nom + ' »') + ' : tout le monde risque de jouer la même chose.', [ec.m.id]);
    // 5 et 6 : moteur, économie.
    var ch = pire(['a:moy', 'c:3', 'c:2'], 1)[0], pr = pire(['y:megacredits'], -1)[0], lent = [ch, pr].filter(Boolean);
    if (lent.length) dire('moteur', 3, Math.max.apply(null, lent.map(function (x) { return x.f; })), 'Moteur difficile à lancer', (ch && pr ? 'Trop de cartes chères et pas assez de production de M€' : ch ? 'Trop de cartes chères' : 'Pas assez de production de M€') + ' : les premières générations seront bloquées.', lent.map(function (x) { return x.m.id; }));
    dire('economie', 3, g('y:megacredits'), 'Économie qui s’emballe', 'Trop de production de M€ : les cartes chères ne coûteront plus rien en fin de partie.', ['y:megacredits']);
    // 7 et 8 : attaques, PV.
    var x = g('x:tous'), v = g('pv:total');
    dire('attaques', 2, Math.abs(x), x > 0 ? 'Trop d’attaques' : 'Pas assez d’interaction', x > 0 ? 'Trop de cartes retirent des ressources aux autres : parties frustrantes.' : 'Presque aucune carte ne touche les autres joueurs : chacun joue dans son coin.', ['x:tous']);
    dire('pv', 3, Math.abs(v), v > 0 ? 'Alerte : trop de PV' : 'Alerte : pas assez de PV', v > 0 ? 'La partie se gagnera sur les PV des cartes plutôt que sur la terraformation.' : 'Les cartes ne rapporteront presque pas de PV : tout se jouera sur la terraformation.', ['pv:total']);
    // 9 : couleurs.
    var co = pire(['k:bleu', 'k:vert', 'k:rouge'], 1)[0], cm = pire(['k:bleu'], -1)[0];
    if (cm && (!co || cm.f >= co.f || co.m.id !== 'k:bleu')) dire('couleurs', 3, Math.max(cm.f, co ? co.f : 0), 'Parties plates', 'Pas assez de cartes bleues : peu d’actions et d’effets permanents pour construire un moteur.', ['k:bleu']);
    else if (co) dire('couleurs', 3, co.f, { 'k:bleu': 'Trop de cartes bleues', 'k:vert': 'Trop de cartes vertes', 'k:rouge': 'Trop de cartes rouges' }[co.m.id], { 'k:bleu': 'Beaucoup d’actions à gérer, et moins de cartes qui font avancer la partie.', 'k:vert': 'Beaucoup d’effets joués une fois, peu de surprises et d’actions.', 'k:rouge': 'Beaucoup de coups uniques : les joueurs construisent peu.' }[co.m.id], [co.m.id]);
    // 10 : coûts par badge (au moins 3 cartes : en dessous, une moyenne ne veut rien dire).
    var cb = BADGES.map(function (b) { return q['cb:' + b[0]]; }).filter(function (m) { return m && m.N >= 3 && gravite(m); }).sort(function (a, b) { return gravite(b) - gravite(a); })[0];
    if (cb) dire('couts', 2, gravite(cb), 'Coûts inhabituels', 'Tes cartes ' + cb.nom + ' coûtent ' + fr1(cb.serie) + ' M€ en moyenne, ' + officiel(cb) + ' dans le jeu : les habitués seront surpris.', [cb.id]);
    // 11 : prérequis minimum : la carte attend en main, mais finit par se jouer : risque léger.
    var rd = pire(['r:min'], 1)[0], rm = pire(['r:min', 'r:max'], -1)[0];
    if (rd && (!rm || rd.f >= rm.f)) dire('prerequis', 1, rd.f, 'Prérequis trop durs', 'Trop de cartes avec un prérequis minimum : elles resteront longtemps en main avant d’être jouables.', ['r:min']);
    else if (rm) dire('prerequis', 2, rm.f, 'Prérequis trop mous', 'Pas assez de cartes avec un ' + nomBas(rm.m) + ' : trop de cartes se jouent à n’importe quel moment.', [rm.m.id]);
    // 12 : prérequis maximum dépassé = carte morte. Plus grave quand il se ferme tôt.
    var mo = [['r:max', 1], ['m:max-debut', 1.5], ['m:max-milieu', 1.25], ['m:max-fin', 0.75]].map(function (x) { return { id: x[0], f: g(x[0]) * x[1] }; }).filter(function (x) { return x.f > 0; }).sort(function (a, b) { return b.f - a.f; })[0];
    if (mo) dire('mortes', 3, mo.f, 'Cartes mortes en fin de partie', 'Trop de prérequis maximum' + ({ 'm:max-debut': ' de début de partie', 'm:max-milieu': ' de milieu de partie', 'm:max-fin': ' de fin de partie' }[mo.id] || '') + ' : une fois le maximum dépassé, ces cartes ne se jouent plus jamais.', [mo.id]);
    // 13 (493) : un joueur Science accumule des badges pour débloquer des cartes : il en faut assez.
    if (q['rs:tous'] && q['b:science'] && q['b:science'].cnt) dire('science', 2, -g('rs:tous'), 'Science mal récompensée', 'Pas assez de cartes à prérequis Science : un joueur qui accumule des badges Science l’aura fait presque pour rien.', ['rs:tous']);
    return out.sort(function (a, b) { return b.force - a.force; }).slice(0, n || 3);
  }

  // Une phrase par groupe de cartes semblables.
  function grouper(specs) {
    var G = {}, l = [];
    specs.forEach(function (s) { var k = [s.couleur, s.badges.join('+'), s.tranche, s.reqNom, s.pvNom, s.genre].join('|'); if (!G[k]) { G[k] = { n: 0, spec: s, specs: [] }; l.push(G[k]); } G[k].n++; G[k].specs.push(s); });
    l.sort(function (a, b) { return b.n - a.n || a.spec.tranche - b.spec.tranche; });
    l.forEach(function (g) { g.texte = phrase(g); });
    return l;
  }
  function phrase(g) {
    var s = g.spec, n = g.n, d = [], eff = s.effet;
    g.specs.forEach(function (x) { if (x.detail && d.indexOf(x.detail) < 0) d.push(x.detail); });
    if (d.length > 1) eff = { production: 'une production', ressources: 'un gain', retire: 'retirer aux autres', moteur: 'une action ou un effet' }[s.genre.replace(/^moins_.*/, 'ressources')] + ' (' + d.join(', ') + ')' + (s.genre.indexOf('moins_') ? '' : ', ' + enBaissant(s.genre.slice(6)));
    var b = s.badges.filter(function (t) { return t !== 'event'; }).map(function (t) { return BNOM[t]; });
    return pl(n, 'carte') + ' ' + { vert: 'verte', bleu: 'bleue', rouge: 'rouge' }[s.couleur] + (n > 1 ? 's' : '') + (b.length ? ' ' + b.join(' + ') : s.couleur === 'rouge' ? '' : ' sans badge') + ', ' + TRANCHES[s.tranche][2] + ', ' + eff + (s.pv && s.genre !== 'pv' ? ' + ' + s.pvNom : '') + (s.reqNom ? ', prérequis : ' + (/^(V|\d)/.test(s.reqNom) ? s.reqNom : s.reqNom.charAt(0).toLowerCase() + s.reqNom.slice(1)) : '');
  }

  window.TMSerieConseils = { nTol: nTol, brancher: brancher, choix: choixExces, diluer: diluer, combinaison: combinaison, TOL: TOL, fourchette: fourchette, officiel: officiel, tolerance: tolerance, verdict: verdict, mesures: mesures, parId: parId, solutions: solutions, priorites: priorites, action: action, appliquer: appliquer, creations: creations, idees: idees, differente: differente, effetDe: effetDe, note: note, lireTextes: lireTextes, classer: classer, paquet: paquet, familleDe: familleDe, EXT_NOM: EXT_NOM, accepter: accepter, freins: freins, poidsDe: poidsDe, problemes: problemes, risques: risques, avecTolerance: avecTolerance, enUnite: valeurFr, evaluee: evaluee, bienLue: bienLue, ECART_LU: ECART_LU, PV_ESTIME: PV_ESTIME, pvTotal: pvTotal, moment: moment, badgesDe: badgesDe, mixte: mixte, BADGES: BADGES, TRANCHES: TRANCHES };
})();
