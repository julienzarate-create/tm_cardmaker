// Points 169 à 177 (15 décembre) : module « 📊 Analyser une série » (bouton de l'écran d'accueil).
// Julien charge plusieurs fichiers RAW (une série, ou toutes ses cartes) : le site les lit SANS toucher à la carte en cours,
// calcule tout ici (100 % local et gratuit) et compare la série aux cartes officielles :
//   - référence choisie au démarrage : Base+Prélude (défaut), Base+Vénus, Base+Colonies, Tout ensemble (point 172) ;
//     badges = pourcentages EXACTS des colonnes du tableau de Julien (pas de fourchette) ; le reste vient de
//     equilibrage/reference-serie.js (fabriqué par tests/outils/reference-serie.js à partir de la base des cartes officielles) ;
//   - par badge : % de la série, % officiel, écart, nombre de cartes à ajouter ou à retirer, écarts du plus gros au plus petit ;
//   - badges par carte, coût affiché (min, max, moyenne, médiane, tranches), valeur du barème (moyenne, médiane, écart au
//     prix réel), couleur, profil des effets, prérequis, PV, accélération de la partie (point 170) et crans de paramètres ;
//   - corporations et préludes comptés à part (point 177), Joker compté sans verdict, carte avec un élément hors barème
//     = « non évaluée » (hors des moyennes) ; dès la 1re carte (645), avertissement discret sous 20 cartes, « série petite » de 20 à 59 ;
//   - tri dynamique des cartes (point 175) : « dans les statistiques » (vert) / « hors statistiques » (rouge), filtre en
//     cliquant sur un badge ou une ligne en écart, tri par coût, nombre de badges, écart d'équilibrage ; recharger une carte
//     modifiée (même série et numéro, ou même nom de fichier) la remplace ;
//   - environ dix solutions réellement différentes, chiffrées, classées par effort (points 174 et 176) ;
//   - points 533 et 552 : séries du site à cocher, fichiers Excel branchés comme extensions de comparaison (js/series-excel.js) ;
// La carte en cours n'est jamais modifiée : chaque RAW est lu dans une liste de calques à part, le temps du calcul.
// Points 178 à 183 (15 décembre, après la PR 54) :
//   - IMAGES de cartes en plus des RAW (mélange possible) : lues par js/reconnaissance-image.js (TMReco), 100 % local, sans IA ;
//     une image exportée par le site est lue exactement (calques rangés dans l'image), les autres sont reconnues à l'œil et
//     listées dans « 🔎 Images de cartes lues », corrigeables à la main (type, coût, badges, PV, éléments), sans bloquer ;
//   - anciens RAW (autre version du site) : remis à l'échelle, calques abîmés écartés, lecture de secours si le calcul échoue ;
//   - tolérance proportionnelle (verdictTol) : vert ≤ max(6 % de l'officiel, 1 pt), orange ≤ max(15 %, 2,5 pts), rouge au-delà,
//     pour tous les pourcentages (badges, couleurs, profils…) et les moyennes / médianes ;
//   - la statistique de valeur est le COÛT AFFICHÉ (moyenne, médiane, min, max) ; la valeur au barème reste « en plus ».
// Points 77 et 79 (habillage 5, 19 décembre) : « Analyser la série » depuis la bande de la série (js/series.js) :
//   - même analyse, sur les cartes de la bande (rangées dans « Mes cartes »), sans rien réimporter ;
//   - en PANNEAU à droite de la carte (classe sr-dock) : la carte et la bande restent visibles et modifiables ;
//   - chaque conseil nomme ses cartes : un clic ouvre la carte concernée dans l'éditeur ;
//   - à chaque modification d'une carte de la série, les statistiques sont recalculées en direct, avec la hausse (▲) ou la
//     baisse (▼) de chaque ratio depuis le calcul précédent ;
//   - point 79 : un conseil « créer des cartes » propose « Préparer N cartes à compléter » (GRATUIT : squelette = couleur,
//     badges obligatoires et PRIX CIBLE, rangées dans la série) ou « Carte complète » (bouton orange PAYANT : le générateur
//     existant reçoit les besoins de la série). Le prix cible est inscrit sur la carte (dans l'éditeur seulement, jamais à
//     l'export) et verrouillé : le prix ne bouge plus tout seul quand on remplit la carte (case « Auto » bloquée).
//     Champ facultatif du fond de carte : _prixCible (nombre). Ancien RAW : pas de champ, rien ne change.
// Points 344 à 356 (24 décembre) : la fenêtre est refaite ; les calculs (tolérance réglable, solutions, plan) sont dans js/serie-conseils.js,
// le style dans css/analyse-serie.css. Ce qui remplace les points ci-dessus :
//   - grande fenêtre SOUS la bande : résumé, jauges en colonnes, solutions à cocher avec « Si tu fais ça » ;
//   - Mode normal = résumé, toutes les jauges, solutions ; Mode expert = en plus référence, tableaux, valeur au barème, listes ;
//   - un clic sur une statistique ou une solution filtre la bande (pastilles à retirer) ; ouvrir une carte range la fenêtre
//     (bouton « Revenir à l'analyse »), le filtre et les calculs en direct continuent ;
//   - plus aucune carte n'est dite « déséquilibrée » : un gros écart au barème est une erreur de lecture du site (ECART_LU).
//   Réglages du navigateur : tm_serie_tolerance (1 à 20), tm_serie_ignore ({ statistique: true/false }), tm_serie_expert.
//   Champ facultatif du fond de carte : _consigne (texte, effet attendu d'une carte préparée ; affiché comme _prixCible).
// Points 357 à 384 (24 et 25 décembre) :
//   - Mode normal = le strict minimum (statistiques principales, Trop / Pas assez, quoi faire) ; Mode expert = tous les détails et les chiffres ;
//   - une ligne par statistique sur deux colonnes : nom, curseur, verdict, action ; « ignorer » partout, une mère ignorée ignore ses « dont » ;
//   - solutions rangées par gravité ; « Impossible / je ne veux pas » = écartée pour CETTE série (tm_serie_ecartees), récupérable ;
//   - « Si tu fais ça » suit exactement les cases cochées (plus de plan d'action séparé) ; fermer la fenêtre garde le filtre de la bande ;
//   - blocs Points de victoire, quantités retirées, prérequis par type et par moment de la partie ;
//   - aggrave() : dit si un changement fait sur une carte créée par l'analyse éloigne la série (alerte de js/serie-generation.js).
// Points 386 à 426 (25 décembre) : ils remplacent ce qui est dit plus haut là où ils diffèrent.
//   - en tête : note sur 10 de la série (toujours sur TOUTES les statistiques suivies, quel que soit le mode), 3 problèmes, 3 risques ;
//   - statistiques sur 4 colonnes, « Vue simplifiée » (tm_serie_simplifie) = seulement ce qui ne va pas ; plus de « Tableaux détaillés » : coût moyen et
//     médian, valeur au barème sont des statistiques comme les autres ; en plus : production nette par carte, pioche, coût moyen par badge ;
//   - « ? Comprendre la tolérance » : quatre statistiques de la série dont la zone verte suit le curseur ;
//   - solutions en deux listes, « À retirer » et « À créer » ; un clic sur « Retirer… » montre TOUTES les cartes concernées, « N cartes conseillées »
//     seulement celles que le site propose ; « Créer une carte qui améliore ma série » (idees() de js/serie-conseils.js).
// Points 427 à 448 (25 décembre) :
//   - la base officielle vient du tableur validé par Julien (tests/outils/cartes-officielles-tableur.tsv), plus de son ancien tableau de badges ;
//   - « Fourchette : oui » (d'office) : chaque statistique officielle est une fourchette, du plus bas au plus haut chiffre des combinaisons des
//     extensions cochées (Vénus, Colonies, Turmoil, Prélude 2, Promo ; 542 : Jeu de base et Ère des Corporations, cochées d'office). Jauge : bande claire entre deux traits blancs, vert de chaque côté ;
//   - « Fourchette : non » : une seule référence, choisie dans l'ancien menu, un seul trait blanc ;
//   - sous le curseur : paliers et phrase vivante ; « limite : 1,5 carte » sur les lignes que le curseur ne resserre plus ; deux aides.
//   Réglages du navigateur en plus : tm_serie_fourchette (1 ou 0), tm_serie_extensions (lettres cochées, « - » = aucune ; b, e = Jeu de base, Ère décochée), tm_serie_reference.
// Points 450 à 474 (25 décembre) : ils remplacent ce qui est dit plus haut là où ils diffèrent.
//   - ▼ à côté du Mode expert abaisse la fenêtre (le filtre de la bande reste), petit onglet ▲ en bas de l'écran pour la remonter ; plus de « PV par carte » ;
//   - Vue simplifiée : une ligne « dont » hors du vert reste visible même si sa ligne mère est dans le vert (la mère est alors grisée au-dessus) ;
//   - une solution refusée retient l'écart du moment ({ e: écart }) et revient toute seule quand cet écart change nettement ;
//   - « Recommencer l'analyse » : solutions refusées, « ignorer », coches et filtre remis à zéro pour la série ;
//   - « Ne pas compter comme : … » : la carte sort du compte d'UNE statistique. Champ facultatif du fond de carte : _horsCompte (liste d'identifiants
//     de statistiques, par exemple ['g:ocean']) ; sans lui, la carte compte partout ;
//   - paramètres globaux en solde net : une carte qui baisse un paramètre compte en négatif ;
//   - « Autre idée » fait le tour des idées, puis recommence ; « Si tu fais ça » montre aussi la note avant et après.
// Fichier fermé : n'expose que TMSerie.
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fr1(v) { return String(Math.round(v * 10) / 10).replace('.', ','); }
  function pc(n, t) { return t ? n * 100 / t : 0; }
  function sgn(v, u) { var r = Math.round(v * 10) / 10; return (r > 0 ? '+' : r < 0 ? '−' : '') + fr1(Math.abs(r)) + (u || ''); }

  var REFS = { bp: 'Base + Prélude', bv: 'Base + Vénus', bc: 'Base + Colonies', tous: 'Tout ensemble' };
  var BADGES = [['building', 'Construction'], ['space', 'Espace'], ['event', 'Événement'], ['science', 'Science'], ['earth', 'Terre'], ['power', 'Énergie'],
    ['plant', 'Plante'], ['microbe', 'Microbe'], ['city', 'Cité'], ['jovian', 'Jovien'], ['animal', 'Animal'], ['venus', 'Vénus'], ['none', 'Sans badge']];
  var BADGE_FR = {}; BADGES.forEach(function (b) { BADGE_FR[b[0]] = b[1]; }); BADGE_FR.wild = 'Joker';
  var REQ_FR = { parametre: 'Paramètre global ou NT', badges: 'Badges', maximum: 'Maximum', tuiles: 'Cités, colonies, forêts', turmoil: 'Turmoil', autre: 'Autre' };
  var COUL = [['vert', 'Verte'], ['bleu', 'Bleue'], ['rouge', 'Rouge']];
  var KIND_COUL = { automated: 'vert', active: 'bleu', event: 'rouge' };

  function K() { return window.TMSerieConseils; }   // les calculs : js/serie-conseils.js
  // filtres : statistiques ou solutions choisies (345) ; coches : solutions cochées (347) ; modifs : version lue de chaque carte.
  // series, choix : séries du site et coches (552) ; cherche : mots cherchés ; dbl : doublons affichés (533).
  var S = { ref: '', fourchette: null, ext: null, series: null, choix: {}, cherche: '', dbl: '', cartes: [], filtres: [], coches: {}, modifs: {}, ouverts: {}, reduit: false, tri: 'nom', msg: '', aide: false, aideF: false, idee: null, tol: 0 };
  // Points 99 à 107 (habillage 6) : minimum de cartes, version simple par défaut (« Version expert » retenue), lignes cliquables.
  var MIN_CARTES = 20, LS_EXPERT = 'tm_serie_expert';   // 645 : sous 20 cartes, un simple avertissement
  function expert() { try { return localStorage.getItem(LS_EXPERT) === '1'; } catch (e) { return false; } }
  function setExpert(v) { try { localStorage.setItem(LS_EXPERT, v ? '1' : '0'); } catch (e) { console.warn('[TM]', e); } }
  // Points 444 et 445 : à quoi la série est comparée. Lettres : les mêmes que dans equilibrage/reference-serie.js. Comme la tolérance, chaque réglage
  // est aussi gardé dans S, au cas où le navigateur refuse de l'enregistrer.
  // 482 : une ligne par case.
  var BULLE_EXT = { V: 'Coche si vous jouez avec Vénus : la note attend alors la part officielle de cartes Vénus. Décochée : les cartes injouables sans Vénus sont signalées.', C: 'Coche si vous jouez avec Colonies : la note attend alors des cartes qui utilisent les colonies et les flottes. Décochée : les cartes injouables sans Colonies sont signalées.',
    T: 'Coche si vous jouez avec Turmoil : la note attend alors des cartes à prérequis de parti ou qui parlent de délégués. Décochée : les cartes injouables sans Turmoil sont signalées.', D: 'Coche si ta série se joue avec les cartes de la boîte Prélude 2.', P: 'Coche si ta série se joue avec les cartes Promo.' };
  // 542 : Jeu de base et Ère des Corporations, cochées d'office ; on garde seulement leur lettre DÉCOCHÉE (b, e) : les anciens réglages restent bons.
  var SOCLE = [['b', 'Jeu de base', 'Les 137 cartes du jeu de base. Décoche si ta série n’a pas à leur ressembler.'], ['e', 'Ère des Corporations', 'Les 71 cartes de l’Ère des Corporations. Décoche si ta série n’a pas à leur ressembler.']];
  var EXTENSIONS = [['V', 'Vénus'], ['C', 'Colonies'], ['T', 'Turmoil'], ['D', 'Prélude 2'], ['P', 'Promo']], LS_FOURCH = 'tm_serie_fourchette', LS_EXT = 'tm_serie_extensions', LS_REF = 'tm_serie_reference';
  function fourchetteOn() { return S.fourchette !== null ? S.fourchette : lsGet(LS_FOURCH) !== '0'; }
  function setFourchette(v) { S.fourchette = !!v; lsSet(LS_FOURCH, v ? '1' : '0'); }
  function lettres() { var v = S.ext !== null ? S.ext : lsGet(LS_EXT); return EXTENSIONS.map(function (e) { return e[0]; }).filter(function (l) { return !v || !/[A-Z-]/.test(v) || v.indexOf(l) >= 0; }).join('') + sansSocle(); }
  function sansSocle() { var v = S.ext !== null ? S.ext : lsGet(LS_EXT); return SOCLE.map(function (e) { return e[0]; }).filter(function (l) { return !!v && v.indexOf(l) >= 0; }).join(''); }
  function cocherExtension(l, oui) {
    var sans = SOCLE.map(function (e) { return e[0]; }).filter(function (x) { return x === l ? !oui : sansSocle().indexOf(x) >= 0; }).join('');
    var v = (EXTENSIONS.map(function (e) { return e[0]; }).filter(function (x) { return x === l ? oui : lettres().indexOf(x) >= 0; }).join('') || '-') + sans; S.ext = v; lsSet(LS_EXT, v);
  }
  // Point 684 : plus aucune boîte cochée (ni Jeu de base, ni Ère des Corporations, ni extension, ni fichier Excel) : rien à quoi comparer, pas d'analyse.
  function rienCoche() { return fourchetteOn() && !/[A-Z]/.test(lettres()) && SOCLE.every(function (e) { return sansSocle().indexOf(e[0]) >= 0; }) && !branchees().length; }
  function refUnique() { var k = S.ref || lsGet(LS_REF); return REFS[k] ? k : 'bp'; }
  function setRefUnique(k) { S.ref = k; lsSet(LS_REF, k); }
  // Points 533 et 552 : les fichiers Excel cochés (js/series-excel.js) s'ajoutent à la référence officielle.
  function XL() { return window.TMSeriesExcel; }
  function branchees() { return XL() ? XL().branchees() : []; }
  function cleExcel() { var l = branchees(); return l.length ? '+' + XL().version() + ':' + l.map(function (x) { return x.id; }).join(',') : ''; }
  function cleRef() { return (fourchetteOn() ? 'f:' + lettres() : refUnique()) + cleExcel(); }
  function REF() { return K().brancher((fourchetteOn() ? K().fourchette(lettres()) : (window.TM_REFERENCE_SERIE || {})[refUnique()]) || null, branchees(), cleRef()); }
  function avecVenus() { return branchees().some(function (x) { return x.cartes.some(function (c) { return c.tags.indexOf('venus') >= 0 || c.params && c.params.venus > 0; }); }) || (fourchetteOn() ? lettres().indexOf('V') >= 0 : /^(bv|tous)$/.test(refUnique())); }

  // Point 708 : extensions JOUÉES dans la partie (V, C, T) : les cases cochées, ou celles de la référence unique.
  function jouees() { return fourchetteOn() ? lettres().replace(/[^VCT]/g, '') : { bv: 'V', bc: 'C', tous: 'VC' }[refUnique()] || ''; }

  // ---------- Lecture d'un fichier RAW (même lecture que « 📂 Charger un projet ») ----------
  function lireRaw(fichier) {
    return new Promise(function (ok, ko) {
      var fr = new FileReader();
      fr.onerror = function () { ko(new Error('fichier illisible')); };
      fr.onload = function () {
        var im = new Image();
        im.onerror = function () { ko(new Error('ce n’est pas une image PNG')); };
        im.onload = function () {
          try {
            var c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
            var x = c.getContext('2d'); x.drawImage(im, 0, 0);
            var d = x.getImageData(0, 0, c.width, c.height).data, p = 0;
            var ob = array2string(d, p, 8); if (ob.str !== 'tm_cmV01') throw new Error('ce n’est pas un fichier RAW du site');
            p = ob.pos; p = array2string(d, p, 0).pos;
            var couches = JSON.parse(array2string(d, p, 0).str);
            ok(couches);
          } catch (e) { ko(e && e.message ? e : new Error('fichier RAW illisible')); }
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(fichier);
    });
  }
  // Calques d'un RAW → calques de session (numéros d'éléments du moment), sans toucher à la carte en cours.
  // Point 178 : un RAW d'une autre version du site s'ouvre toujours ici : carte d'origine 750 × 1050 remise à l'échelle
  // (comme « 📂 Charger un projet »), calques abîmés ou inconnus écartés un par un, jamais de blocage.
  function convertir(couches) {
    if (!Array.isArray(couches)) throw new Error('fichier RAW illisible');
    var tete = couches.length && couches[0] && couches[0]._jz ? couches[0] : null;
    var liste = (tete ? couches.slice(1) : couches).filter(function (l) { return l && typeof l === 'object'; });
    var avant = window._ignores;
    var conv;
    try { conv = layersFromSaved(liste, !!tete); }
    finally { var perdus = (window._ignores || 0) - (avant || 0); window._ignores = avant; }   // pas de message « élément ignoré » dans l'éditeur
    // Audit A4 : même lecteur des anciens formats que « 📂 Ouvrir projet » (js/editeur/blocs-et-projets.js).
    var base = conv.filter(function (l) { return l && l.type === 'base'; })[0], k = estAncienneCarte(base);
    if (k) { base.width = 826; base.height = 1126; }
    conv = conv.filter(function (l) {
      if (!l || !/^(base|block|text|production|effect|line)$/.test(l.type) || (l.type === 'block' && !blockList[l.iNum])) return false;
      ['x', 'y', 'width', 'height'].forEach(function (c) { if (l[c] !== undefined && l[c] !== null && l[c] !== '') { var v = Number(l[c]); l[c] = isFinite(v) ? v : 0; } });
      if (k) mettreAEchelleAncienne(l);
      if (l.type === 'text' && typeof l.data !== 'string') l.data = l.data === undefined || l.data === null ? '' : String(l.data);
      return true;
    });
    return { tete: tete || {}, couches: conv, perdus: perdus };
  }
  // Lecture de secours (calcul du barème impossible sur un RAW très ancien) : type, coût et badges lus directement.
  function evaluerSecours(couches, err) {
    var out = { titre: '', kind: 'automated', cout: null, tags: [], f: { production: false, pv: false, parametres: false, ressources: false, tuiles: false, moteur: false }, crans: 0, pvK: '', famille: 'neutre', req: '', horsBareme: ['carte lue en partie (' + ((err && err.message) || 'erreur') + ')'], valeur: null, prix: null, ecart: null, verdict: null, partielle: true };
    couches.forEach(function (l) {
      var b = l.type === 'block' ? blockList[l.iNum] : null;
      if (b && b.putUnder === 'templates') out.kind = /^red/.test(b.src) ? 'event' : /^blue/.test(b.src) ? 'active' : /prelude/.test(b.src) ? 'prelude' : /corp/.test(b.src) ? 'corporation' : 'automated';
      if (b && b.putUnder === 'tags' && b.src !== 'no_tag' && l.y < 200 && l.x > 380) out.tags.push(b.src === 'multitag' ? 'wild' : b.src);
      if (l.type === 'text' && (l.role === 'cost' || (l.font === 'Prototype' && l.x < 200 && l.y < 200)) && /^\d+$/.test(String(l.data).trim())) out.cout = Number(String(l.data).trim());
      if (l.type === 'text' && l.role === 'title') out.titre = String(l.data || '').trim();
    });
    if (out.kind === 'event' && out.tags.indexOf('event') < 0) out.tags.push('event');
    return out;
  }
  // Calcul du barème sur une liste de calques à part : la liste de calques et aLayers de l'éditeur sont mis de côté le temps
  // du calcul (aucun dessin, aucune sauvegarde automatique), puis remis exactement comme avant.
  function dansBacASable(couches, fn) {
    var ll = $('layerlist'), aSauve = aLayers, faux = document.createElement('div');
    if (couches[0] && couches[0].type !== 'base') couches = [{ type: 'base', color: '#ffffff', width: 826, height: 1126 }].concat(couches);
    var A = {};
    couches.forEach(function (l, i) { var id = 'dragdropdiv' + i; A[id] = l; var dv = document.createElement('div'); dv.id = id; faux.appendChild(dv); });
    ll.id = 'layerlist-serie-sauve'; faux.id = 'layerlist'; faux.style.display = 'none'; document.body.appendChild(faux);
    aLayers = A;
    try { return fn(); }
    finally { faux.parentNode.removeChild(faux); ll.id = 'layerlist'; aLayers = aSauve; }
  }
  var PARAM = { tr: 1, temperature: 1, oxygen: 1, venus: 1, ocean: 1, greenery: 1 };
  var TUILE = { city: 1, space_city: 1, special_tile: 1, colony: 1, any_tile: 1 };
  var MOTEUR = { discount_all: 1, discount_space: 1, discount_venus: 1, discount_earth: 1, titanium_value: 1, steel_value: 1, req_adjust: 1, sp_bonus: 1 };
  var REQ_TYPE = { temperature_min: 'parametre', ocean_min: 'parametre', oxygen_min: 'parametre', venus_min: 'parametre', tr_min: 'parametre', tag_min: 'badges', max: 'maximum',
    cities_own_min: 'tuiles', cities_all_min: 'tuiles', colonies_own_min: 'tuiles', colonies_all_min: 'tuiles', party: 'turmoil', other_min: 'autre', types_min: 'autre' };
  // Points 344, 352 et 355 : détails lus sur les calques : production par ressource, ce qui est retiré aux autres joueurs, tuiles posées.
  var VILLES = { city: 1, 'off-world_city': 1, sp_capital: 1 };
  function details(out, r) {
    var rows = [], act = {}; try { rows = topRows(); } catch (e) { console.warn('[TM]', e); }
    rows.forEach(function (rw) { rw.left.concat(rw.right).forEach(function (l) { act[idOf(l)] = 1; }); });
    function ajoute(l, x) { if (x && l.indexOf(x) < 0) l.push(x); }
    out.params = { temperature: 0, oxygene: 0, ocean: 0, venus: 0 }; out.prodRes = []; out.gains = []; out.retire = []; out.retireQ = {}; out.retireProd = false; out.prodNet = {}; out.piocheN = 0; out.ville = false; out.speciale = false; out.foret = false;
    (r.items || []).forEach(function (it) {
      var k = it.key, q = Number(it.qty) || 0, l = it.id && aLayers[it.id], s = l && l.type === 'block' ? src(l) : '';
      if (k === 'oxygen') out.params.oxygene += q; else if (out.params[k] !== undefined) out.params[k] += q;
      if (k === 'greenery' && q > 0) { out.foret = true; out.params.oxygene += q; }   // une Forêt monte l'oxygène
      if (k === 'tr' && q > 0) out.nt = true;
      if (/^prod_/.test(k) && q > 0) ajoute(out.prodRes, k.slice(5));
      if (/^prod_/.test(k)) out.prodNet[k.slice(5)] = (out.prodNet[k.slice(5)] || 0) + q;   // 424 : production nette (donnée moins consommée)
      if (/^(megacredits|steel|titanium|plants|energy|heat)$/.test(k) && q > 0) ajoute(out.gains, k);
      if (/^card/.test(k) && q > 0) { out.pioche = true; out.piocheN += q; }
      if (q > 0 && (k === 'city' || k === 'space_city' || VILLES[s])) out.ville = true;
      else if (q > 0 && k === 'special_tile') out.speciale = true;
    });
    // « … d'un adversaire » (fond rouge) : ces éléments valent 0 au barème, donc absents des lignes ci-dessus.
    Object.keys(aLayers).forEach(function (id) {
      var l = aLayers[id]; if (!l || act[id] || l._inReq || l._inVP) return;
      if (l.type === 'production') members(l).forEach(function (m0) {
        var m = typeof m0 === 'string' ? aLayers[m0] : m0; if (!m || m.type !== 'block') return;
        var neg = prodNeg(m) || l._sign === '-', autre = !!(m.obg || l.obg), res = BAL_RES[src(m)];
        if (neg && autre) out.retireProd = true;
        else if (!neg && !autre && res && !act[id]) ajoute(out.prodRes, res);
      });
      // Point 479 : « − tuile Océan » vaut 0 au prix, mais retire bien un océan : compté en moins dans le solde net de la série.
      else if (l.type === 'block' && cat(l) === 'tiles' && src(l) === 'ocean' && l._sm && l._sm.neg) out.params.ocean -= nOf(l);
      else if (l.type === 'block' && l.obg && l._sm && l._sm.neg && !boxOf(l)) {
        var k = cat(l) === 'resources' || src(l) === 'megacredit' ? BAL_RES[src(l)] || src(l) : '';
        if (k === 'animal_x2') k = 'animal';
        ajoute(out.retire, k); if (k) out.retireQ[k] = (out.retireQ[k] || 0) + nOf(l);   // 384 : quantité retirée
      }
    });
    // Prérequis : ce qu'il demande et à quel moment de la partie (js/serie-conseils.js, moment()).
    var rq = r.requirement || {}, par = { temperature: 'temperature', oxygen: 'oxygene', ocean: 'ocean', venus: 'venus' }[rq.kind === 'max' ? rq.param : String(rq.kind || '').replace(/_min$/, '')];
    out.reqPar = rq.kind === 'tag_min' ? 'badge' : par || ''; out.reqMoment = par ? K().moment(par, Number(rq.amount)) : ''; out.reqVal = par ? Number(rq.amount) : null;
    out.reqSci = rq.kind === 'tag_min' && rq.tag === 'science' ? Number(rq.amount) || 1 : 0;   // 493
    // PV « par quelque chose » (380 à 382) : par ressource, badge ou tuile, et combien de PV pour chacun.
    var vi = vpIcons()[0]; out.pvPar = ''; out.pvTaux = 0;
    if (vi && vpLayer()) { out.pvPar = cat(vi) === 'tags' ? 'badge' : cat(vi) === 'tiles' ? 'tuile' : r.vpPerRes ? 'ressource' : 'autre'; out.pvTaux = vpForSigned() / Math.max(1, nOf(vi)); }
    out.pvJovien = out.pvPar === 'badge' && src(vi) === 'jovian' && out.pvTaux > 0;   // 708
    var eng = r.engine || {}, gk = (eng.keys || []).concat(eng.gains || []);
    out.action = eng.kind === 'action';
    // Point 770 : énergies dépensées par l'action, pour une utilisation (icônes Énergie à gauche de la flèche rouge ; « X énergies » : dépense libre, non comptée).
    out.energieAction = 0; rows.forEach(function (rw) { if (rw.kind === 'action') rw.left.forEach(function (l) { if (l && l.type === 'block' && cat(l) === 'resources' && src(l) === 'power' && !l.obg && !(l._sm && l._sm.x)) out.energieAction += nOf(l); }); });
    ['flotte', 'trade_fleet', 'commerce', 'free_trade', 'colonie', 'colony'].forEach(function (k, i, l) { if (i % 2) return; out[k] = gk.indexOf(l[i + 1]) >= 0 || (r.items || []).some(function (it) { return it.key === l[i + 1] && Number(it.qty) > 0; }); });   // 616
    var gc = gk.some(function (k) { return /^card/.test(k); }); out.piocheAction = out.action && gc; out.pioche = !!out.pioche || gc;
    // 708 : un BADGE Science, Microbe ou Animal porte le même nom que la ressource : il ne pose rien. Le prérequis non plus.
    out.pose = (r.cardRes || []).filter(function (k) { return Object.keys(aLayers).some(function (id) { var l = aLayers[id]; return l && l.type === 'block' && !l._inReq && !l.obg && !(l._sm && l._sm.neg) && src(l) === k && cat(l) === 'resources'; }); });   // point 760 : une ressource retirée (à un autre joueur ou dépensée) n'est pas une ressource posée (Virus)
  }
  // Point 759 : « ressources » et « pioche » lues comme dans la base officielle (tests/outils/reference-serie.js, lire()) : MÊME définition des deux côtés.
  //  - ressources : la carte fait gagner des ressources, piocher, ou poser une ressource sur une carte, À LA POSE, dans une ACTION ou dans un EFFET,
  //    y compris sur elle-même (Surf sur Saturne, Comètes visées, Hôpitaux…). Avant : seulement les gains à la pose.
  //  - pioche : une icône Carte dont le texte dit autre chose qu'une pioche (« RÉVÉLER ET DÉFAUSSER », « REPRENEZ EN MAIN », carte « de votre main »)
  //    n'en est pas une ; un texte « Piochez N cartes » sans icône Carte en est une.
  var PAS_RESSOURCE = { vp: 1, other: 1, zero: 1, trade_fleet: 1, free_trade: 1, colony: 1 };
  var NON_PIOCHE = /r[ée]v[ée]le[rz]\s+et\s+d[ée]fausse|reprene[zr]\s+en\s+main|de\s+votre\s+main|dans\s+votre\s+main/i, VERBE_PIOCHE = /pioche[zr]\b/i;
  function ressourcesEtPioche(out, r, tx, resHorsPioche) {
    var eng = r.engine || {}, gk = (eng.keys || []).concat(eng.gains || []), f = out.f;
    var effets = tx ? (tx.effects || []).join(' . ') : '', desc = tx ? String(tx.description || '') : '', tout = aPlat(desc + ' . ' + effets);
    if (out.pioche && tout && NON_PIOCHE.test(tout) && !VERBE_PIOCHE.test(tout)) { out.pioche = false; out.piocheAction = false; out.piocheN = 0; }
    else if (!out.pioche && VERBE_PIOCHE.test(tout)) {
      var m = /pioche[zr]\s+(\d+|une?|deux|trois)\s+cartes?/i.exec(aPlat(desc)), ma = /pioche[zr]\s+(\d+|une?|deux|trois)\s+cartes?/i.test(effets);
      if (m || ma) { out.pioche = true; out.piocheN = m ? ({ un: 1, une: 1, deux: 2, trois: 3 }[m[1].toLowerCase()] || Number(m[1]) || 1) : 0; out.piocheAction = !!ma && out.action; }
    }
    var dansAction = gk.some(function (k) { return !/^prod_/.test(k) && !/^card/.test(k) && !PARAM[k] && !TUILE[k] && !MOTEUR[k] && !PAS_RESSOURCE[k]; });
    f.ressources = !!(resHorsPioche || dansAction || (out.pose || []).length || out.pioche);
    // Point 760 : un paramètre, le NT ou une tuile gagnés par une action ou un effet comptent aussi dans leur case, comme dans la base
    // officielle (Aquifer Pumping, Ironworks, Caretaker Contract…) : trouvé par l'essai des cartes officielles construites sur le site.
    if (gk.some(function (k) { return PARAM[k]; })) f.parametres = true;
    if (gk.some(function (k) { return TUILE[k]; })) f.tuiles = true;
    if (f.parametres || f.tuiles) out.famille = 'accelere';
  }
  function evaluer(couches) {
    return dansBacASable(couches, function () {
      var E = window.TMErgo, TB = window.TMBalance, out = { titre: '' };
      try { var ro = roles(); if (ro.title && aLayers[ro.title]) out.titre = String(aLayers[ro.title].data || '').trim(); } catch (e) { console.warn("[TM]", e); }
      if (!out.titre) couches.forEach(function (l) { if (l.type === 'base' && l._nomCarte) out.titre = String(l._nomCarte); });   // point 527
      // Même préparation que l'onglet ⚖️ Équilibrage : éléments « adversaire » (0 au barème) mis de côté.
      var inp = E.balanceInput(), r = JSON.parse(JSON.stringify(inp.r));
      r.items = (r.items || []).filter(function (it) { return it.key !== 'zero'; });
      try { TB.applyManual(r); } catch (e) { console.warn("[TM]", e); }
      var c = TB.compute(r);
      out.kind = r.kind; out.cout = typeof r.cost === 'number' ? r.cost : null;
      out.tags = (r.tags || []).slice();
      if (r.kind === 'event' && out.tags.indexOf('event') < 0) out.tags.push('event');
      var f = { production: false, pv: false, parametres: false, ressources: false, tuiles: false, moteur: !!r.engine }, pvFixe = 0, resHorsPioche = false;
      (r.items || []).forEach(function (it) {
        var k = it.key, q = Number(it.qty) || 0;
        if (k === 'other' || k === 'zero') return;
        if (/^prod_/.test(k)) { if (q > 0) f.production = true; return; }
        if (k === 'vp') { pvFixe += q; return; }
        if (PARAM[k]) { if (q > 0) f.parametres = true; return; }
        if (TUILE[k]) { if (q > 0) f.tuiles = true; return; }
        if (MOTEUR[k]) { f.moteur = true; return; }
        if (q > 0) { f.ressources = true; if (!/^card/.test(k)) resHorsPioche = true; }
      });
      if (r.scaling && /production/i.test(r.scaling.label || '')) f.production = true;
      var pvRes = !!r.vpPerRes, pvEch = !!(r.scaling && r.scaling.vp);
      f.pv = pvFixe !== 0 || pvRes || pvEch;
      out.pvK = !f.pv ? '' : pvRes ? 'ressource' : pvEch ? 'autre' : pvFixe < 0 ? 'negatif' : pvFixe >= 3 ? '3+' : String(Math.round(pvFixe));
      out.f = f; out.pvFixe = pvFixe;
      details(out, r); if (out.ville || out.speciale) f.tuiles = true;
      out.crans = out.params.temperature + out.params.oxygene + out.params.ocean + out.params.venus;
      out.famille = (f.parametres || f.tuiles || pvFixe > 0) ? 'accelere' : (f.production || f.moteur || pvRes) ? 'investit' : 'neutre';
      out.req = (r.requirement || {}).tuile ? 'tuiles' : REQ_TYPE[(r.requirement || {}).kind] || '';
      // 708 : ce que la carte demande et ce qu'elle fait, lu dans ses textes : cartes mortes et bizarres sans telle extension, Turmoil.
      var tx = null; try { tx = E.cardTexts(); K().lireTextes(out, { effets: tx.effects, description: tx.description, prerequis: (r.requirement || {}).label }); } catch (e) { console.warn('[TM]', e); }
      try { ressourcesEtPioche(out, r, tx, resHorsPioche); } catch (e) { console.warn('[TM]', e); }
      try { out.alertesIT = E.iconesTexte ? E.iconesTexte() : []; } catch (e) { console.warn('[TM]', e); out.alertesIT = []; }   // point 761
      out.horsBareme = (c.unknown || []).concat(c.uncounted || []);
      (r.items || []).forEach(function (it) { if (it.key === 'other' && !it.manual && !(it.estimate > 0) && out.horsBareme.indexOf(it.label) < 0) out.horsBareme.push(it.label || 'élément inconnu'); });
      out.valeur = typeof c.value === 'number' ? c.value : null;
      out.prix = typeof c.price === 'number' ? c.price : null;
      out.ecart = typeof c.ecart === 'number' ? c.ecart : null;
      out.verdict = c.verdict || null;
      return out;
    });
  }
  // Point 533 : une carte lue en entier, pour l'Excel, la recherche et les doublons : { ev, effets, description, ambiance, prerequis, pv, x }.
  // x : ce que fait la carte, écrit comme dans la base officielle (TMBalance.features).
  function fiche(couches) {
    var cv = convertir(couches), ev = evaluerSur(cv.couches);
    return dansBacASable(cv.couches, function () {
      var t = TMErgo.cardTexts(), r = TMErgo.balanceInput().r, q = r.requirement || {}, libre = reqTextLayer(), o = { ev: ev, effets: t.effects, description: aPlat(t.description), ambiance: aPlat(t.flavor), prerequis: '', pv: '', x: [], image: descriptionImage(couches), logo: logosExtension(cv.couches) };
      try { o.x = Object.keys(TMBalance.features(r)); } catch (e) { console.warn('[TM]', e); }
      if (q.kind && q.kind !== 'none') o.prerequis = q.label || '';
      if (!o.prerequis && libre) o.prerequis = aPlat(libre.data);
      try { if (vpLayer() && vpIcons()[0]) o.pv = aPlat(vpSentence()); } catch (e) { console.warn('[TM]', e); }
      return o;
    });
  }
  // Point 690 : ce que montre l'illustration, sans aucun appel à une IA : l'idée gardée par le site (_artIdea) quand elle est connue.
  function descriptionImage(couches) {
    var cadre = couches.findIndex(function (l) { return l && (/^templates\//.test(l.cle || '') || (l.type === 'block' && blockList[l.iNum] && blockList[l.iNum].putUnder === 'templates')); });
    var l = couches.filter(function (l, i) {
      return l && /^(userFile|embedded|webFile)$/.test(l.type) && !l._logo && !l._hzLogo && !l._inconnu && !l._isReference && l.alpha !== 0 && !/^custom_assets\/corporation\/fond-/.test(l.filename || '') && (l._art || l._artIdea || cadre < 0 || i < cadre);
    });
    if (!l.length) return 'Pas d’illustration';
    var idee = l.map(function (x) { return aPlat(x._artIdea); }).filter(Boolean).pop();
    return idee || 'Image ajoutée, pas de description';
  }
  // Point 691 : logos d'extension posés sur la carte ; les variantes d'une même extension portent un seul nom.
  var NOM_LOGO = { venus: 'Vénus', colonies: 'Colonies', turmoil: 'Turmoil', moon: 'La Lune', ares: 'Arès', violet: 'Violette' };
  function logosExtension(couches) {
    return couches.filter(isExtL).map(function (l) { var b = blockList[l.iNum]; return NOM_LOGO[EXT_GROUP[b.src]] || String(b.text || b.src).replace(/ \((?:non )?officielle\)$/, ''); }).filter(function (n, i, t) { return t.indexOf(n) === i; }).join(', ');
  }
  function aPlat(t) { return String(t || '').replace(/\s+/g, ' ').trim().replace(/^\(([^()]*)\)$/, '$1'); }
  // 465 : statistiques dont Julien a sorti cette carte : { id: 1 }.
  function horsCompte(couches) { var b = couches.filter(function (l) { return l && l.type === 'base'; })[0], h = {}; if (b && Array.isArray(b._horsCompte)) b._horsCompte.forEach(function (id) { h[id] = 1; }); return h; }
  function evaluerSur(couches) {
    var ev; try { ev = evaluer(couches); } catch (e) { console.warn('Analyse de série : carte lue en partie', e); ev = evaluerSecours(couches, e); }
    ev.hors = horsCompte(couches); return ev;
  }
  function cleDe(rec) { return rec.serie || rec.num !== undefined && rec.num !== null ? 's:' + (rec.serie || '') + ':' + rec.num : 'f:' + rec.fichier; }
  function codeDe(rec) { return rec.num !== null && rec.num !== undefined ? (rec.serie || '') + (rec.num < 10 ? '0' : '') + rec.num : ''; }
  // Point 178 : un fichier = un RAW, ou une image de carte (export du site : lecture exacte ; autre : reconnaissance locale).
  function lireCarte(fi) {
    if (fi && fi.couches) return Promise.resolve({ source: 'raw', couches: fi.couches });   // carte de « 🗂️ Mes cartes »
    var png = /\.png$/i.test(fi.name) || fi.type === 'image/png';
    var raw = png ? lireRaw(fi).then(function (c) { return { source: 'raw', couches: c }; }) : Promise.reject(new Error('pas un RAW'));
    return raw.catch(function (e) {
      if (!window.TMReco || (e && /JSON|Unexpected/.test(e.message || ''))) throw e;
      return TMReco.lireFichier(fi).then(function (r) { return { source: r.source === 'donnees' ? 'image' : 'vue', couches: r.couches, reco: r.reco }; });
    });
  }
  function titreDeNom(nom) { return String(nom || '').replace(/\.[a-z0-9]+$/i, '').replace(/^(?:card[a-z]*\d+|(?:carte|raw)_(?:[a-z]*\d+_)?)[_ -]*/i, '').replace(/[_]+/g, ' ').trim(); }
  // Carte reconnue à l'œil : corrections à la main (type, coût, badges, PV, éléments) puis nouveau calcul.
  function appliquerReco(rec) {
    var r = rec.reco, c = rec.corr || {};
    rec.titre = rec.titre && !/^NOM DE LA CARTE$/i.test(rec.titre) ? rec.titre : titreDeNom(rec.fichier);
    var nr = 0; r.elements.forEach(function (e, i) { var v = c.el && c.el[i] !== undefined ? c.el[i] : (e.ok ? e.cle : null); if (v === null) nr++; });
    rec.nonReconnus = nr;
    if (r.req && !r.req.icone && c.req === undefined && rec.req === 'autre') rec.req = 'autre';
  }
  function recalculer(rec) {
    var cv = convertir(TMReco.calques(rec.reco, rec.corr)), ev = evaluerSur(cv.couches);
    var garde = { fichier: rec.fichier, source: rec.source, serie: rec.serie, num: rec.num, reco: rec.reco, corr: rec.corr, cle: rec.cle, idCarte: rec.idCarte, hors: rec.hors };
    Object.keys(rec).forEach(function (k) { delete rec[k]; });
    Object.keys(garde).forEach(function (k) { rec[k] = garde[k]; });
    var hors = rec.hors; Object.keys(ev).forEach(function (k) { rec[k] = ev[k]; }); rec.hors = hors;
    appliquerReco(rec);
  }
  function charger(fichiers, silencieux) {
    var L = Array.prototype.slice.call(fichiers || []);
    if (!L.length) return Promise.resolve();
    if (!silencieux) { S.msg = 'Lecture de ' + L.length + ' fichier' + (L.length > 1 ? 's' : '') + '…'; rendre(); }
    var remplacees = 0, lues = 0;
    return L.reduce(function (p, fi) {
      return p.then(function () {
        return lireCarte(fi).then(function (lu) {
          var cv = convertir(lu.couches), ev = evaluerSur(cv.couches);
          var rec = { fichier: fi.name, source: lu.source, serie: cv.tete.serie || '', num: typeof cv.tete.num === 'number' ? cv.tete.num : null, perdus: cv.perdus };
          if (fi.id) rec.idCarte = fi.id;   // point 77 : carte de « Mes cartes » (ouvrable depuis l'analyse)
          if (lu.reco) { rec.reco = lu.reco; rec.corr = {}; }
          if (rec.num === null && window.TMNum && TMNum.depuisNom) { var dn = TMNum.depuisNom(fi.name); if (dn) { rec.serie = dn.serie; rec.num = dn.num; } }
          Object.keys(ev).forEach(function (k) { rec[k] = ev[k]; });
          if (rec.reco) appliquerReco(rec);
          rec.cle = rec.idCarte ? 'id:' + rec.idCarte : cleDe(rec);
          var i0 = -1; S.cartes.forEach(function (c, i) { if (c.cle === rec.cle) i0 = i; });
          if (i0 >= 0) { S.cartes[i0] = rec; remplacees++; } else S.cartes.push(rec);
          lues++;
        }, function (e) {
          var rec = { fichier: fi.name, erreur: (e && e.message) || 'fichier illisible', cle: 'f:' + fi.name };
          S.cartes = S.cartes.filter(function (c) { return c.cle !== rec.cle; }); S.cartes.push(rec);
        });
      });
    }, Promise.resolve()).then(function () {
      if (!silencieux) S.msg = lues + ' carte' + (lues > 1 ? 's' : '') + ' lue' + (lues > 1 ? 's' : '') + (remplacees ? ' (' + remplacees + ' remplacée' + (remplacees > 1 ? 's' : '') + ' par la nouvelle version)' : '') + '.';
      rendre();
    });
  }

  // ---------- Calcul des statistiques ----------
  function groupe(c) {
    if (c.erreur) return 'illisible';
    if (c.kind === 'corporation') return 'corporation';
    if (c.kind === 'prelude') return 'prelude';
    return 'projet';
  }
  // Point 353 : tolérance réglée par le curseur (js/serie-conseils.js) ; 10 % d'office.
  function tolerance(ref) { return K().tolerance(ref, tolPct()); }
  function verdictTol(serie, ref) { return K().verdict(serie, ref, tolPct(), S.N); }
  function badgesDe(c) { return (c.tags || []).filter(function (t) { return t !== 'wild'; }); }
  function stats() {
    var R = rienCoche() ? null : REF(), P = S.cartes.filter(function (c) { return groupe(c) === 'projet'; }), N = P.length, o = { N: N, P: P, R: R };
    if (!R) return o;
    var couts = P.filter(function (c) { return typeof c.cout === 'number'; }).map(function (c) { return c.cout; });
    o.cout = { min: couts.length ? Math.min.apply(null, couts) : 0, max: couts.length ? Math.max.apply(null, couts) : 0 };
    // Valeur au barème : un très gros écart au prix (point 352) vient d'une carte mal lue par le site, laissée de côté et jamais montrée du doigt.
    var ev = P.filter(K().evaluee), lues = P.filter(K().bienLue);
    o.valeur = { n: lues.length, malLues: ev.length - lues.length, nonEval: N - ev.length };
    // Préludes et corporations : comptés à part.
    o.preludes = S.cartes.filter(function (c) { return groupe(c) === 'prelude'; });
    o.corpos = S.cartes.filter(function (c) { return groupe(c) === 'corporation'; });
    o.illisibles = S.cartes.filter(function (c) { return groupe(c) === 'illisible'; });
    o.nonEval = P.filter(function (c) { return !K().evaluee(c); });
    return o;
  }

  // ---------- Réglages gardés dans ce navigateur (points 353 et 356) ----------
  var LS_TOL = 'tm_serie_tolerance', LS_IGN = 'tm_serie_ignore', LS_SIMPLE = 'tm_serie_simplifie', TOL_MIN = 1, TOL_MAX = 20;
  // S.tol : réglage de cette page, valable même si le navigateur refuse de l'enregistrer (stockage plein).
  function tolPct() { if (S.tol) return S.tol; var v = Number(lsGet(LS_TOL)); return v >= TOL_MIN && v <= TOL_MAX ? v : K().TOL; }
  // 489 : plus rien d'ignoré d'office, sauf la Forêt. Seul ce que Julien coche est gardé ; l'ancien « Recommencer l'analyse » avait décoché la Forêt
  // tout seul : effacé une fois, sinon elle compterait deux fois (elle vaut déjà 1 cran d'oxygène).
  var LS_IGN2 = 'tm_serie_ignore_489';
  function ignores() {
    var g; try { g = JSON.parse(lsGet(LS_IGN) || '{}') || {}; } catch (e) { g = {}; }
    if (!lsGet(LS_IGN2)) { lsSet(LS_IGN2, '1'); if (g['t:foret'] === false) { delete g['t:foret']; lsSet(LS_IGN, JSON.stringify(g)); } }
    return g;
  }
  function ignorer(id, oui) { var g = ignores(); g[id] = !!oui; lsSet(LS_IGN, JSON.stringify(g)); }
  function simplifiee() { return lsGet(LS_SIMPLE) === '1'; }
  function reglages() { return { tol: tolPct(), venus: avecVenus(), colonies: jouees().indexOf('C') >= 0, turmoil: jouees().indexOf('T') >= 0, jouees: jouees(), ignores: ignores(), simple: !expert() }; }
  function solutions(o) { return o.R && o.N ? K().solutions(o.P, o.R, reglages()) : []; }
  // 371 et 374 : solutions écartées (« Impossible / je ne veux pas »), gardées pour la série analysée seulement : { CODE: { solution: { e: écart, m: { statistique: écart } } } }.
  // 646 : m = les écarts acceptés avec ce refus : ils ne pèsent plus sur la note. « stat:… » = écart accepté depuis « Si tu fais ça ».
  // 461 et 462 : e = écart de la statistique au moment du refus. S'il change nettement, la solution revient. Ancienne valeur 1 : l'écart du jour est retenu.
  // Fichiers chargés depuis l'accueil : pas de série, donc gardées tant que la page reste ouverte.
  var LS_ECART = 'tm_serie_ecartees', ECART_ICI = {};
  function toutesEcartees() { try { return JSON.parse(lsGet(LS_ECART) || '{}') || {}; } catch (e) { return {}; } }
  function codeSerie() { return S.dock ? String(S.dock.code || '').toUpperCase() : ''; }
  function ecartees() { return S.dock ? toutesEcartees()[codeSerie()] || {} : ECART_ICI; }
  function garderEcartees(g) {
    if (!S.dock) { ECART_ICI = g; return; }
    var t = toutesEcartees(); if (Object.keys(g).length) t[codeSerie()] = g; else delete t[codeSerie()];
    lsSet(LS_ECART, JSON.stringify(t));
  }
  function ecarter(id, oui) {
    var g = ecartees(), s = (S.tout || []).filter(function (x) { return x.id === id; })[0];
    if (oui) { S.coches[id] = false; g[id] = s ? { e: s.ecart, m: ecartsDe(s) } : 1; } else delete g[id];
    garderEcartees(g);
  }
  function ecartsDe(s) { var q = K().parId(S.M || []), o = {}; s.corrige.forEach(function (id) { if (q[id] && q[id].verdict !== 'ok') o[id] = q[id].ecart; }); return o; }
  // 646 : « Ignorer » une ligne de « Si tu fais ça » : l'écart est accepté pour cette série. S'il a des solutions, elles sont refusées ; sinon il est rangé à leurs côtés.
  function accepterStat(id, ecart) {
    var l = (S.tout || []).filter(function (s) { return s.corrige[0] === id; }); l.forEach(function (s) { ecarter(s.id, true); });
    var g = ecartees(), m = {}; m[id] = ecart;
    if (!l.length) g['stat:' + id] = { e: ecart, m: m }; else if (g[l[0].id].m) g[l[0].id].m[id] = ecart;
    garderEcartees(g);
  }
  // { statistique: écart accepté }, le plus grand si elle a été refusée plusieurs fois.
  function acceptes() {
    var g = ecartees(), o = {}; Object.keys(g).forEach(function (k) { var m = g[k] && g[k].m; for (var id in m || {}) if (o[id] === undefined || Math.abs(m[id]) > Math.abs(o[id])) o[id] = m[id]; }); return o;
  }
  // Sépare les solutions refusées des autres, et marque celles qui reviennent (s.revenue).
  function trierEcartees(L) {
    var g = ecartees(), change = false, x = { oui: [], non: [] };
    L.forEach(function (s) {
      var r = g[s.id]; if (r === 1) { r = g[s.id] = { e: s.ecart }; change = true; }
      if (r && !r.m) { r.m = ecartsDe(s); change = true; }   // refus d'avant le point 646
      s.revenue = !!r && Math.abs(s.ecart - r.e) > Math.max(0.5 * Math.abs(r.e), s.vert);
      (r && !s.revenue ? x.non : x.oui).push(s);
    });
    if (change) garderEcartees(g);
    return x;
  }
  function gardees(L) { return trierEcartees(L).oui; }
  // 463 : tout ce que Julien a choisi pour cette série repart à zéro. La tolérance, la Vue simplifiée et les cartes exclues d'un compte restent.
  function recommencer() {
    TMDialogue.confirmer('Recommencer l’analyse de cette série ?\n\nCe qui sera effacé :\n• les solutions refusées (« Impossible / je ne veux pas ») ;\n• toutes les cases « ignorer » que tu as cochées ; elles sont communes à toutes tes séries ;\n• les solutions cochées ;\n• le filtre de la bande.\n\nTes cartes, la tolérance, la Vue simplifiée et les cartes exclues d’un compte ne changent pas.', { oui: 'Recommencer', non: 'Annuler' }).then(function (ok) {
      if (!ok) return;
      lsSet(LS_IGN, '{}'); garderEcartees({});
      S.coches = {}; S.filtres = []; S.idee = null; S.avant = null; rendre();
    });
  }

  // ---------- Affichage ----------
  function nomCarte(c) { return '« ' + (c.titre || c.fichier) + ' »' + (codeDe(c) ? ' (' + codeDe(c) + ')' : ''); }
  function pl(n, m) { return n + ' ' + m + (n > 1 ? 's' : ''); }
  var VCL = { ok: 'sr-ok', warn: 'sr-warn', bad: 'sr-bad' }, VTX = { ok: '✔', warn: '≈', bad: '✘' };
  // Point 77 : hausse ▲ / baisse ▼ d'un ratio depuis le calcul précédent (mise à jour en direct).
  function delta(cle, v) {
    if (S.vals) S.vals[cle] = v;
    if (!S.avant || S.avant[cle] === undefined) return '';
    var d = Math.round((v - S.avant[cle]) * 10) / 10; if (!d) return '';
    return ' <span class="sr-delta ' + (d > 0 ? 'up' : 'down') + '" title="Depuis la dernière modification">' + (d > 0 ? '▲ +' : '▼ −') + fr1(Math.abs(d)) + '</span>';
  }

  // ---------- Point 345 : un clic sur une statistique ou une solution filtre la bande ----------
  // FILTRES[cle] = { fam, nom, fn }. Même famille (deux badges) = l'une OU l'autre ; familles différentes = ET ; second clic = retiré.
  var FILTRES = {};
  function filtreDe(k, nom, fn, fam) { FILTRES[k] = { fam: fam || k.split(':')[0], nom: nom, fn: fn }; return k; }
  function basculerFiltre(k) {
    var i = S.filtres.indexOf(k), g = /^(s|sc):(.*)$/.exec(k);
    if (i >= 0) S.filtres.splice(i, 1);
    else { if (g) { var autre = (g[1] === 's' ? 'sc:' : 's:') + g[2]; S.filtres = S.filtres.filter(function (x) { return x !== autre; }); } S.filtres.push(k); }   // 423 : toutes les cartes concernées OU les conseillées
    rendre();
  }
  function filtreOn(k) { return S.filtres.indexOf(k) >= 0; }
  function passe(c) {
    var fams = {}; S.filtres.forEach(function (k) { var f = FILTRES[k]; if (f) (fams[f.fam] = fams[f.fam] || []).push(f.fn); });
    return Object.keys(fams).every(function (q) { return fams[q].some(function (fn) { return fn(c); }); });
  }
  function pastilles() { return S.filtres.map(function (k) { return { cle: k, nom: FILTRES[k].nom }; }); }
  function filtrerBande() {
    if (!S.dock || !window.TMSeries || !TMSeries.filtrer) return;
    TMSeries.filtrer(S.filtres.length ? { code: S.dock.code, pastilles: pastilles(), retirer: function (k) { basculerFiltre(k); if (S.ferme && !S.filtres.length) oublier(); }, tout: function () { S.filtres = []; rendre(); if (S.ferme) oublier(); },
      ids: S.cartes.filter(function (c) { return c.idCarte && groupe(c) === 'projet' && passe(c); }).map(function (c) { return c.idCarte; }) } : null);
  }

  // ---------- Jauges (points 104, 344 et 355) ----------
  // Repère blanc = officiel (au milieu), pastille = la série. Vert au centre, orange puis rouge vers les bords.
  var NOM_BLOC = { couleur: 'Couleur des cartes', param: 'Paramètres globaux', production: 'Production par ressource', pioche: 'Pioche de cartes', cout: 'Coût affiché', coutbadge: 'Coût moyen par badge', badge: 'Badges', role: 'Rôle des badges', nb: 'Nombre de badges par carte', req: 'Prérequis',
    pv: 'Points de victoire', retire: 'Attaques contre les autres joueurs', effet: 'Effets des cartes', pose: 'Actions et ressources posées', gain: 'Gains immédiats', valeur: 'Valeur au barème du site', tuile: 'Tuiles posées', colonies: 'Colonies', turmoil: 'Turmoil' };
  // 395 : icônes du site devant chaque titre. Points 631 à 641 : une icône devant chaque statistique, fabriquée avec les images du site.
  function im(f, cl) { return '<img src="' + f + '.png" alt=""' + (cl ? ' class="' + cl + '"' : '') + '>'; }
  function images(l) { return l.map(function (f) { return im(f); }).join(''); }
  function iProd(f) { return '<span class="sr-i-prod">' + im(f) + '</span>'; }                                  // boîte de production
  function iMC(t) { return '<span class="sr-i-mc' + (/[a-z]/.test(t) ? ' mot' : '') + '">' + (t === undefined ? '' : t) + '</span>'; }                                   // pièce M€, chiffre dedans
  function iPas(h) { return '<span class="sr-i-pas">' + h + im('misc/red_cross', 'sr-i-x') + '</span>'; }        // barré d'une croix
  // 651 : mêmes proportions que l'encadré d'une vraie carte (reqHF et REQ_FS, js/ergo/corps-pv-prerequis.js), voir analyse-serie.css.
  function iReq(max, h) { return '<span class="sr-i-req' + (max ? ' max' : '') + '">' + h + '</span>'; }         // encadré de prérequis
  function iCarte(k) { return im(I_COUL[k], 'sr-i-carte'); }                   // petite carte au bord coloré : aussi un asset à poser (650)
  function petit(h) { return '<span class="sr-i-petit">' + h + '</span>'; }
  function iMot(t) { return '<b>' + t + '</b>'; }
  var CARTE = 'resources/card', JOKER = 'resources/wild', PV = 'VPs/blank', FLECHE = 'misc/arrow', SCIENCE = 'tags/science';
  var I_RES = { megacredits: 'misc/megacredit', steel: 'resources/steel', titanium: 'resources/titanium', plants: 'resources/plant', energy: 'resources/power', heat: 'resources/heat', animal: 'resources/animal', microbe: 'resources/microbe', floater: 'resources/floater' };
  var I_PAR = { temperature: 'globalparameters/temperature', oxygene: 'globalparameters/oxygen', ocean: 'tiles/ocean', venus: 'globalparameters/venus', badge: 'tags/wild' }, I_COUL = { vert: 'misc/card_green', bleu: 'misc/card_blue', rouge: 'misc/card_red' };
  function parametres() { return images(['temperature', 'oxygene', 'ocean', 'venus'].map(function (k) { return I_PAR[k]; })); }
  // Icônes fixes ; les autres (badge, ressource, prérequis…) viennent de la fin de l'identifiant, dans iconesDe().
  var I_FIXE = {
    'c:0': iMC(0) + 'à' + iMC(9), 'c:1': iMC(10) + 'à' + iMC(19), 'c:2': iMC(20) + 'à' + iMC(29), 'c:3': iMC(30) + 'et +', 'a:moy': iMC('moy.'), 'a:med': iMC('méd.'), 'a:valeur': iMC(),
    'n:0': im('tags/no_tag'), 'n:1': im('tags/wild'), 'n:2': images(['tags/wild', 'tags/wild']), 'n:3': images(['tags/wild', 'tags/wild', 'tags/wild']),
    'p:production': iProd(JOKER), 'p:parametres': petit(parametres() + im('resources/TR')), 'p:ressources': images([JOKER, CARTE]), 'p:moteur': iCarte('bleu') + im(FLECHE), 'p:pv': im(PV), 'p:mixte': iProd(JOKER) + '+' + im(I_PAR.temperature), 'p:tuiles': petit(images(['tiles/city', 'tiles/greenery', 'tiles/ocean', 'tiles/special'])),
    'x:tous': iPas(im(JOKER)), 'x:prod': iPas(iProd(JOKER)), 'pv:total': im(PV), 'o:pv': '<span class="sr-i-pv">1</span>', 'v:ressource': im(PV) + '/' + im(JOKER), 'v:badge': im(PV) + '/' + im('tags/wild'), 'v:tuile': im(PV) + '/' + im('tiles/empty'), 'v:jovien': im(PV) + '/' + im('tags/jovian'),
    'i:tous': im(JOKER), 'i:pioche': im(CARTE), 'h:action': images([FLECHE, CARTE]), 'h:effet': im(CARTE), 'h:total': images([CARTE, CARTE]), 'o:action': im(FLECHE), 'o:tous': im(JOKER) + '+' + im(CARTE),
    't:ville': im('tiles/city'), 't:speciale': im('tiles/special'), 't:foret': im('tiles/greenery'), 'co:flotte': im('tiles/merchant_fleet'), 'co:commerce': im('tiles/trade'), 'co:colonie': im('tiles/colony'), 'tu:parti': iReq(false, im('misc/chairman')), 'tu:politique': im('misc/delegate'),
    'r:min': iReq(false, iMot('min')), 'r:max': iReq(true, iMot('max')), 'rs:tous': iReq(false, im(SCIENCE)), 'rs:offre': im(SCIENCE) + '/' + iReq(false, im(SCIENCE)), 'rs:moy': iReq(false, iMot('moy.') + im(SCIENCE))
  };
  var MOMENT_JEU = { debut: 'early', milieu: 'mid', fin: 'end' };
  function iconesDe(m) {
    if (I_FIXE[m.id]) return I_FIXE[m.id];
    var i = m.id.split(':'), g = i[0], k = i[1], q = k.split('-');
    if (g === 'k') return iCarte(k); if (g === 'b' || g === 'cb' || g === 'rb') return im('tags/' + k); if (g === 'es') return iCarte('rouge') + (k === 'seul' ? '' : im('tags/' + (k === 'terre' ? 'earth' : 'space'))); if (g === 'ee') return iProd(I_RES.energy); if (g === 'hb') return images(['tags/' + k, CARTE]);
    if (g === 'g') return im(I_PAR[k]); if (g === 'y') return iProd(I_RES[k]); if (g === 'i' || g === 'o') return im(I_RES[k]); if (g === 'x' || g === 'q') return iPas(im(I_RES[k]));
    if (g === 'r') return iReq(q[0] === 'max', (q[0] === 'max' ? iMot('max') : '') + im(I_PAR[q[1]])); if (g === 'm') return iReq(q[0] === 'max', iMot(MOMENT_JEU[q[1]])); if (g === 'rs') return iReq(false, iMot(k + (k === '5' ? '+' : '')) + im(SCIENCE));
    return '';
  }
  var ICO_BLOC = { couleur: iCarte('vert') + iCarte('bleu') + iCarte('rouge'), param: parametres(), production: iProd('misc/megacredit'), pioche: im(CARTE), cout: iMC(), coutbadge: iMC() + '/' + im('tags/wild'), badge: images(['tags/building', 'tags/space', SCIENCE]), role: images(['tags/jovian', PV]), nb: images(['tags/wild', 'tags/wild']),
    req: iReq(false, ''), pv: im(PV), retire: iPas(im(JOKER)), effet: iProd(JOKER) + images([I_PAR.temperature, PV]), pose: images([FLECHE, 'resources/microbe']), gain: images(['resources/steel', 'resources/titanium']), valeur: iMC(), tuile: im('tiles/city'), colonies: images(['tiles/merchant_fleet', 'tiles/colony']), turmoil: images(['misc/delegate', 'misc/chairman']) };
  function iconeBloc(b) { return '<span class="sr-ico">' + (ICO_BLOC[b] || '') + '</span>'; }
  // Icône d'une statistique précise (lignes et aide de la tolérance).
  function iconeDe(m) { return '<span class="sr-ico">' + iconesDe(m) + '</span>'; }
  // 631 : « Affichage : icônes » d'office ; le choix est gardé dans le navigateur.
  var LS_TEXTE = 'tm_serie_texte';
  function enIcones() { return lsGet(LS_TEXTE) !== '1'; }
  // Petit texte à côté de l'icône : l'essentiel, le nom complet reste au survol.
  function petitNom(m) {
    if (m.unite === 'prod') return m.court + ' par carte'; if (m.id.charAt(0) === 'q') return m.court + ' : quantité en tout';
    var t = m.nom.replace(/^dont /, '').replace(/ \(cartes\)$/, ''); return t.charAt(0).toUpperCase() + t.slice(1);
  }
  var PREFIXE = { cout: 'Coût ', param: 'Paramètre ', coutbadge: 'Coût moyen ' };
  // Nom hors de son bloc (résumé, « Si tu fais ça », alertes).
  function nomSeul(m) {
    if (m.plein) return m.plein; if (m.moyenne) return m.bloc === 'coutbadge' ? 'Coût moyen des cartes ' + m.nom : m.nom;
    if (m.bloc === 'badge') return 'Badge ' + m.nom;
    if (m.id.charAt(0) === 'q') return 'Retirent : ' + m.court; if (m.bloc === 'retire' && m.court) return 'Retirent ' + (m.court === 'M€' ? 'M€' : m.court.toLowerCase());
    var n = m.nom.replace(/^dont /, ''); if (m.bloc === 'pv') return n;
    return m.sous ? { gain: 'Gain ', pose: 'Posent ' }[m.bloc] + n.toLowerCase().replace('m€', 'M€') : (PREFIXE[m.bloc] || '') + n;
  }
  // Nom d'un filtre de la bande : une moyenne hors du vert montre les cartes qui la tirent du mauvais côté.
  function nomFiltre(m) {
    if (m.id === 'rs:offre') return m.serie > m.max ? 'Badge Science' : 'Prérequis Science';
    if (m.horsRole) return 'Cartes ' + m.nom + ' hors de leur rôle'; if (m.unite === 'ratio') return m.serie > m.max ? 'Donnent de la production d’énergie' : 'Consomment de l’énergie';
    if (m.id === 'rs:moy') return 'Prérequis Science' + (m.verdict === 'ok' ? '' : ' ' + (m.ecart > 0 ? 'au-dessus' : 'en dessous') + ' de ' + fr1(m.ref));
    if (m.moyenne) return (m.bloc === 'coutbadge' ? 'Cartes ' + m.nom : m.bloc === 'valeur' ? 'Valeur au barème' : 'Coût') + (m.verdict === 'ok' ? m.bloc === 'coutbadge' ? '' : ' : toutes' : ' ' + (m.ecart > 0 ? 'au-dessus' : 'en dessous') + ' de ' + fr1(m.ref) + ' M€');
    if (m.unite === 'prod') return 'Donnent de la production ' + (m.court === 'M€' ? 'de M€' : /^É/.test(m.court) ? 'd’énergie' : 'd' + (/^A/.test(m.court) ? '’' : 'e ') + m.court.toLowerCase());
    if (m.unite === 'carte') return 'Font piocher quand on les joue';
    return m.bloc === 'badge' ? m.nom : nomSeul(m);
  }
  // 444 : demi-largeur de la bande officielle sur la jauge (0 = un seul trait : fourchette nulle ou trop étroite pour deux traits). Le vert garde
  // 10 % de chaque côté de la bande.
  function demiBande(m) { var t = (K().tolerance(m.min, tolPct(), K().nTol(m)).vert + K().tolerance(m.max, tolPct(), K().nTol(m)).vert) / 2, b = t ? Math.min(14, 5 * (m.max - m.min) / t) : 0; return b < 4 ? 0 : b; }
  function posJauge(m, b) {
    var a = Math.abs(m.ecart), t = m.tol, x;
    if (!a) return 50 + (b ? b * m.pos / ((m.max - m.min) / 2) : 0);
    if (a <= t.vert) x = 10 * a / t.vert; else if (a <= t.orange) x = 10 + 18 * (a - t.vert) / (t.orange - t.vert); else x = Math.min(48 - b, 28 + (20 - b) * (a - t.orange) / (2 * t.orange));
    return 50 + (m.ecart < 0 ? -b - x : b + x);
  }
  function barre(m, avant) {
    var b = demiBande(m);
    return '<span class="sr-j-barre"' + (b ? ' style="--b:' + b.toFixed(1) + '%"' : '') + '><span class="sr-j-ref' + (b ? ' bande' : '') + '"></span>' + (avant ? '<span class="sr-j-pt sr-j-av" style="left:' + posJauge(avant, b).toFixed(1) + '%"></span>' : '') + '<span class="sr-j-pt" style="left:' + posJauge(m, b).toFixed(1) + '%"></span></span>';
  }
  // « 24 à 32 » : une valeur officielle, ou les deux bouts de la fourchette.
  function entre(m, f) { var a = f(m.min), b = f(m.max); return a === b ? a : a + ' à ' + b; }
  function bouts(R, fn) { var l = (R.combos || [R]).map(fn).filter(function (v) { return typeof v === 'number' && isFinite(v); }); return { min: Math.min.apply(null, l), max: Math.max.apply(null, l) }; }
  // Nombres « boîtes » (coût et production par badge, prérequis Science) : avec et sans l'Ère des corporations quand elle est cochée (708).
  function boutsB(R, fn) { var l = []; (R.combos || [R]).forEach(function (r) { l.push(r.boites); if (R.combos && r.boitesEre) l.push(r.boitesEre); }); return bouts({ combos: l }, fn); }
  function valeurs(m) {
    var c100 = function (v) { return fr2(v / 100); }, enTout = function (v) { return String(Math.round(v * m.N / 100)); };
    if (m.unite === 'cran') return m.cnt + ' cran' + (m.cnt > 1 ? 's' : '') + ', il en faudrait ' + entre(m, enTout) + ' (' + fr2(m.serie / 100) + ' par carte, officiel ' + entre(m, c100) + ')';
    if (m.unite === 'pv') return fr2(m.serie / 100) + ' PV par carte, officiel ' + entre(m, c100) + ' (' + fr1(m.cnt) + ' PV en tout, il en faudrait ' + entre(m, enTout) + ')';
    if (m.unite === 'prod' || m.unite === 'carte') return fr2(m.serie / 100) + ' par carte, officiel ' + entre(m, c100) + ' (' + fr1(m.cnt) + ' en tout, il en faudrait ' + entre(m, function (v) { return fr1(v * m.N / 100); }) + ')';
    if (m.unite === 'ratio') return fr1(m.cnt) + ' de production d’énergie donnée pour ' + fr1(m.N) + ' ' + (m.id === 'ee:retiree' ? 'retirée' : m.id === 'ee:action' ? 'dépensée par des actions' : 'consommée') + ', soit ' + fr2(m.serie) + ' pour 1, officiel ' + entre(m, fr2);
    if (m.id === 'rs:offre') return pl(m.cnt, 'badge') + ' Science pour ' + pl(m.N, 'carte') + ' à prérequis Science, soit ' + fr1(m.serie) + ' pour 1, officiel ' + entre(m, fr1);
    if (m.id === 'rs:moy') return fr1(m.serie) + ' badges demandés en moyenne par ' + pl(m.N, 'carte') + ', officiel ' + entre(m, fr1);
    if (m.moyenne) return (m.bloc === 'coutbadge' ? pl(m.N, 'carte') + ', ' : '') + fr1(m.serie) + ' M€, ' + (m.bloc === 'valeur' ? 'pour un prix moyen de ' : 'officiel ') + entre(m, fr1) + ' M€' + (m.ref && (m.ecart || m.min === m.max) ? ' (' + sgn(m.ecart * 100 / m.ref, ' %') + ')' : '');
    if (m.unite === 'res') { var c = porteurs(m); return fr1(m.cnt) + ' en tout, il en faudrait ' + entre(m, enTout) + (c ? ' ; ' + fr1(m.cnt / c) + ' par carte qui en retire' + (m.moyOff ? ', officiel ' + entre(m.moyOff, fr1) : '') : ''); }
    if (m.parmi) return m.cnt + ' sur ' + pl(m.N, 'carte') + ' ' + m.parmi + ', ' + fr1(m.serie) + ' %, officiel ' + entre(m, fr1) + ' %';
    return pl(m.cnt, 'carte') + ', ' + fr1(m.serie) + ' %, officiel ' + entre(m, fr1) + ' %';
  }
  function fr2(v) { return String(Math.round(v * 100) / 100).replace('.', ','); }
  function porteurs(m) { return stats0.P.filter(function (c) { return m.val(c) > 0; }).length; }
  var stats0 = { P: [] };
  // 359 : chiffre de l'écart, et ce qui manque pour entrer dans le vert (Mode expert).
  // 642 : jamais de « pts » : un écart en pourcentage est dit en cartes ou en badges (pts × nombre de cartes / 100).
  function unites(m, n) {
    var s = n >= 2 ? 's' : '', c = 'carte' + s;
    if (m.bloc === 'badge') return 'badge' + s + ' ' + m.nom;
    return m.bloc === 'couleur' ? c + ' ' + m.nom.replace(/^Cartes (.*)s$/, '$1') + s : c;
  }
  function enUnites(m, pts, entier) {
    if (m.unite === '%') { var n = pts * m.N / 100; if (entier) n = Math.max(1, entier === 'haut' ? Math.ceil(n - 1e-9) : Math.round(n)); return (entier ? n : fr1(n)) + ' ' + unites(m, n); }
    var x = m.unite === 'mc' || m.unite === 'badge' || m.unite === 'ratio' ? fr1(pts) : m.unite === 'pv' ? fr2(pts / 100) : fr1(pts * m.N / 100), v = pts * m.N / 100;
    return x + { cran: ' cran' + (v >= 2 ? 's' : ''), pv: ' PV par carte', res: '', prod: ' de production', carte: ' piochée' + (v >= 2 ? 's' : ''), mc: ' M€', badge: ' badge' + (pts >= 2 ? 's' : ''), ratio: ' pour 1' }[m.unite];
  }
  function verdictTxt(m, ex) {
    if (m.verdict === 'ok') return '<span class="sr-j-txt ok">OK</span>';
    var trop = m.ecart > 0, d = Math.abs(m.ecart), reste = Math.max(m.unite === 'mc' || m.unite === 'badge' || m.unite === 'ratio' ? 0.1 : m.unite === 'pv' ? 1 : 10 / m.N, d - m.tol.vert);
    return '<span class="sr-j-txt ' + (trop ? 'trop' : 'peu') + '">' + (ex && trop && m.unite === '%' ? enUnites(m, d, 'rond') + ' en trop' : (trop ? 'Trop' : 'Pas assez') + (ex ? ' : ' + (m.unite === '%' ? 'il manque ' + enUnites(m, d, 'rond') : (trop ? '+' : '−') + enUnites(m, d)) : '')) + (ex ? '<small>encore ' + enUnites(m, reste, 'haut') + ' pour passer au vert</small>' : '') + '</span>';
  }
  // 360 : quoi faire. Un clic montre la solution complète, plus bas.
  function actionHtml(m, L) {
    var t = K().action(m); if (!t) return '<span class="sr-j-act"></span>';
    var l = L.filter(function (s) { return s.corrige.indexOf(m.id) >= 0; }).sort(function (a, b) { return a.corrige.length - b.corrige.length; }), s = gardees(l)[0];
    if (!s && l.length) return '<span class="sr-j-act sr-muted">Solution écartée</span>';
    return '<span class="sr-j-act">' + (s ? '<button type="button" class="sr-lien" data-sr-va="' + esc(s.id) + '" title="Voir cette solution en détail">' + esc(s.id === l[0].id && !s.court ? t : s.court || s.t) + '</button>' : esc(t)) + '</span>';
  }
  // 427 : ligne que le curseur ne resserre plus (minimum d'une carte et demie).
  function limiteTxt(m) { return '1,5 ' + ({ cran: 'cran', pv: 'PV', res: 'ressource', prod: 'de production', carte: 'carte piochée', badge: 'badge', ratio: 'énergie' }[m.unite] || 'carte'); }
  // Cartes d'une statistique. 466 : pour un paramètre global, celles qui le baissent aussi.
  function dedans(m) { if (m.horsRole) return m.horsRole;   /* 768 : un clic montre les cartes du badge qui sortent de son rôle */
    return function (c) { var v = m.val(c); return v > 0 || (v < 0 && m.bloc === 'param'); }; }
  function jauge(m, L, ex) {
    var k = filtreDe(m.id, nomFiltre(m), dedans(m)), mere = m.contexte, icones = enIcones();
    var ign = '<label class="sr-j-ign" title="' + (m.parMere ? 'Ignorée avec la statistique dont elle fait partie' : 'Ignorer : cette statistique ne compte plus dans la note et ne propose plus de solution. Décoche pour la recompter. Gardé pour toujours.') + '"><input type="checkbox" data-sr-ign="' + m.id + '"' + (m.ignoree ? ' checked' : '') + (m.parMere ? ' disabled' : '') + '> ignorer</label>';
    return '<div class="sr-j' + (filtreOn(k) ? ' sr-j-on' : '') + (m.ignoree || mere ? ' sr-j-gris' : '') + (m.sur ? ' sr-j-sous' : '') + '"><button type="button" class="sr-j-b" data-sr-f="' + k + '" aria-pressed="' + filtreOn(k) + '" title="' + esc((m.note ? m.note + ' ' : '') + (ex ? (m.min === m.max ? 'Vert jusqu’à ' + enUnites(m, m.tol.vert) + ' d’écart. ' : 'Vert jusqu’à ' + enUnites(m, m.tol.vert) + ' en dehors de la fourchette officielle. ') : '') + (m.limite ? 'Le curseur ne resserre plus cette ligne : le vert accepte toujours au moins ' + limiteTxt(m) + ' d’écart. ' : '') + 'Clique pour ne voir que ces cartes.') + '">' +
      '<span class="sr-j-nom"' + (icones ? ' title="' + esc(nomSeul(m)) + '"' : '') + '>' + (icones ? iconeDe(m) + '<span class="sr-j-lib">' + esc(petitNom(m)) : '<span>' + esc(m.nom)) + delta(m.id, m.serie) + (m.limite && !icones ? '<small class="sr-j-lim">limite : ' + limiteTxt(m) + '</small>' : '') + (m.hors ? '<small class="sr-j-lim">' + pl(m.hors, 'carte') + ' exclue' + (m.hors > 1 ? 's' : '') + ' du compte</small>' : '') + '</span></span>' + barre(m) + verdictTxt(m, ex) + (ex ? '<small class="sr-j-det">' + valeurs(m) + '</small>' : '') + '</button>' + actionHtml(m, L) + ign + '</div>';
  }
  // 387 et 459 : « Vue simplifiée » : seulement ce qui ne va pas. Une ligne « dont » hors du vert amène sa ligne mère, grisée si elle va bien (contexte).
  function aMontrer(M) {
    var q = K().parId(M), garde = {};
    M.forEach(function (m) { m.contexte = false; if (m.ignoree || m.verdict === 'ok') return; garde[m.id] = 1; var p = q[m.sur]; if (p && p.verdict === 'ok') garde[p.id] = 2; });
    return M.filter(function (m) { m.contexte = garde[m.id] === 2; return garde[m.id]; });
  }
  function sansEre(R) { return R.combos && lettres().indexOf('e') < 0 ? ', avec et sans l’Ère des Corporations' : ', sans l’Ère des Corporations'; }
  // 493 : combien de cartes à prérequis Science pour chaque carte à badge Science, dans la série et dans les boîtes officielles.
  function piedScience(o) {
    var b = o.P.filter(function (c) { return (c.tags || []).indexOf('science') >= 0; }).length, q = o.P.filter(function (c) { return c.reqSci; }).length;
    return ' Prérequis Science : ' + (b ? fr2(q / b) + ' par carte à badge Science (' + q + ' pour ' + b + ')' : pl(q, 'carte')) + ', officiel ' + entre(boutsB(o.R, function (b) { var s = b.reqScience; return s.badges ? s.cartes / s.badges : null; }), fr2) + '. Les valeurs « dont » sont comptées parmi ces cartes seulement' + sansEre(o.R) + '.';
  }
  function htmlJauges(o, M, L, ex) {
    var h = [], blocs = {}, simple = simplifiee(), boites = boutsB(o.R, function (b) { return b.n; }); stats0 = o;
    var crans = bouts(o.R, function (r) { return r.params.temperature + r.params.oxygene + r.params.ocean + r.params.venus; });
    function parN(v) { return String(Math.round(v * o.N)); }
    // 384 : moyenne officielle retirée par carte qui retire cette ressource.
    M.forEach(function (m) {
      if (m.unite === 'res') { var q = m.id.slice(2); m.moyOff = o.R.retire.types[q] ? bouts(o.R, function (r) { return r.retire.types[q] ? r.retire.quantites[q] * 100 / r.retire.types[q] : null; }) : null; }
      if (m.id === 'y:energy') { var d = 0, c = 0; o.P.forEach(function (x) { var v = (x.prodNet && x.prodNet.energy) || 0; if (v > 0) d += v; else c -= v; }); m.note += ' Énergie : ' + d + ' donnée, ' + c + ' consommée ; officiel, pour autant de cartes : ' + entre(boutsB(o.R, function (b) { return b.energie.donnee; }), parN) + ' donnée, ' + entre(boutsB(o.R, function (b) { return b.energie.consommee; }), parN) + ' consommée.'; }
    });
    (simple ? aMontrer(M) : M).forEach(function (m) { (blocs[m.bloc] = blocs[m.bloc] || []).push(m); });
    Object.keys(NOM_BLOC).forEach(function (b) {
      var l = blocs[b]; if (!l) return; var pied = '', v = o.valeur;
      if (b === 'badge' || b === 'coutbadge') l = l.slice().sort(function (x, y) { return Math.abs(y.ecart) / y.tol.vert - Math.abs(x.ecart) / x.tol.vert; });
      if (b === 'cout') pied = 'Moins chère ' + o.cout.min + ' M€ (officiel ' + entre(bouts(o.R, function (r) { return r.cout.min; }), String) + '), plus chère ' + o.cout.max + ' M€ (officiel ' + entre(bouts(o.R, function (r) { return r.cout.max; }), String) + ').';
      if (b === 'coutbadge') pied = 'Officiel : ' + (o.R.combos ? 'les ' + entre(boites, String) + ' cartes des boîtes comptées' : 'les ' + o.R.boites.n + ' cartes des boîtes de base, Prélude 1 et 2, Vénus, Colonies, Turmoil et Promo') + sansEre(o.R) + '.';
      if (b === 'role') pied = 'Part des cartes d’un badge qui font ce que ce badge fait dans le jeu officiel. Terre, Construction et Espace n’ont pas de rôle net : ils ne sont pas jugés. Un clic sur une ligne montre les cartes du badge qui sortent de ce rôle. Seul l’écart de toute la série est signalé, jamais une carte isolée.';
      if (b === 'production') pied = '« Par carte » : production donnée moins production consommée, comparée aux mêmes ' + entre(boites, String) + ' cartes que le coût par badge. La production « par badge » ou « par tuile » et celle des actions ne comptent pas.';
      if (b === 'req') pied = 'Début, milieu et fin de partie : chaque piste (température, oxygène, océans, Vénus) est coupée en trois parts égales. Minimum −24 °C = début, minimum +4 °C = fin. Pour un maximum, c’est le moment jusqu’où la carte se joue. Les prérequis de badges n’ont pas de moment.' + piedScience(o);
      if (b === 'param') pied = 'Au total : ' + fr1(M.reduce(function (a, m) { return a + (m.bloc === 'param' ? m.cnt : 0); }, 0)) + ' crans, il en faudrait ' + entre(crans, parN) + '. On compte ce que les cartes font quand on les joue, pas leurs actions. Une Forêt compte pour 1 cran d’oxygène.';
      if (b === 'pv') pied = 'Total = PV fixes + estimation des PV « par quelque chose » en fin de partie (' + K().PV_ESTIME.ressource + ' ressources, ' + fr1(K().PV_ESTIME.badge) + ' badges ou tuiles), comptée pareil pour les cartes officielles.';
      if (b === 'retire') pied = 'Les lignes « (cartes) » comptent des cartes ; « quantité retirée en tout » compte les ressources. « 2 animaux ou 5 plantes » compte pour les deux.';
      if (b === 'tuile') pied = 'La Forêt est là pour information : elle compte déjà pour 1 cran d’oxygène dans « Paramètres globaux ».';
      if (b === 'valeur') pied = 'Le prix d’une carte = son coût + 3 M€ pour l’acheter. ' + pl(v.n, 'carte') + ' comptée' + (v.n > 1 ? 's' : '') + '.' + (v.malLues ? ' ' + pl(v.malLues, 'carte') + ' laissée' + (v.malLues > 1 ? 's' : '') + ' de côté : le site lit mal leur effet, ça ne veut pas dire qu’elles sont déséquilibrées.' : '') + (v.nonEval ? ' ' + pl(v.nonEval, 'carte') + ' avec un élément absent du barème, laissée' + (v.nonEval > 1 ? 's' : '') + ' de côté aussi.' : '');
      h.push('<div class="sr-bloc' + (enIcones() ? ' sr-icones' : '') + '"' + (b === 'valeur' ? ' id="sr-valeur"' : '') + '><div class="sr-h">' + iconeBloc(b) + NOM_BLOC[b] + '</div><div class="sr-jauges">' + l.map(function (m) { return jauge(m, L, ex); }).join('') + '</div>' +
        (b === 'cout' && l.some(function (m) { return m.moyenne; }) ? '<p class="sr-muted"><b>Moyenne</b> : tous les coûts additionnés, divisés par le nombre de cartes ; quelques cartes très chères la font monter. <b>Médiane</b> : le coût de la carte du milieu ; la moitié coûte moins, l’autre moitié plus.</p>' : '') + ((ex || b === 'tuile') && pied ? '<p class="sr-muted">' + pied + '</p>' : '') + '</div>');
    });
    return '<h4 class="sr-titre">Statistiques <button type="button" class="as-btn alt sr-simple' + (simple ? ' on' : '') + '" id="sr-simple" aria-pressed="' + simple + '" title="' + (simple ? 'Remontrer toutes les lignes' : 'Ne montrer que les lignes qui ont un problème') + '">Vue simplifiée : ' + (simple ? 'activée' : 'désactivée') + '</button><button type="button" class="as-btn alt sr-simple" id="sr-icones" aria-pressed="' + enIcones() + '" title="' + (enIcones() ? 'Afficher les statistiques en texte seulement' : 'Afficher une icône devant chaque statistique') + '">Affichage : ' + (enIcones() ? 'icônes' : 'texte') + '</button></h4><p class="sr-muted">' + (ex ? (o.R.combos ? 'Bande claire entre deux traits blancs = fourchette officielle (un seul trait si elle est très étroite), pastille = ta série. ' : 'Repère blanc = cartes officielles, pastille = ta série. ') + 'À droite, il y en a trop ; à gauche, pas assez. ' : '') + 'Clique sur une ligne pour ne voir que ses cartes' + (S.dock ? ' dans la bande' : '') + '.</p>' +
      (h.length ? '<div class="sr-grille quatre">' + h.join('') + '</div>' : '<p>Aucun problème : toutes les statistiques suivies sont dans le vert.</p>');
  }

  // ---------- 408, 409, 428, 446 et 447 : « ? Comprendre la tolérance », « ? Comprendre la fourchette », paliers et phrase sous le curseur ----------
  // 428 : dix statistiques de fréquences très différentes ; leurs chiffres viennent toujours de la référence en cours.
  var EXEMPLES = ['k:vert', 'k:bleu', 'k:rouge', 'b:space', 'b:building', 'b:science', 'b:jovian', 'b:earth', 'c:2', 'c:3'], EXEMPLES_F = ['b:building', 'b:animal'];
  function exemples(ids) { var q = K().parId(S.M); return ids.map(function (i) { return q[i]; }).filter(Boolean); }
  // 447 : [jusqu'à, nom, place du nom sous le curseur (en %)].
  var PALIERS = [[3, 'Clone officiel', 5.3], [7, 'Fidèle', 21], [14, 'Conseillé', 47.4], [20, 'Libre', 86.8]];
  function palier(t) { return PALIERS.filter(function (p) { return t <= p[0]; })[0] || PALIERS[3]; }
  function phraseTol() {
    var m = S.M && K().parId(S.M)['k:vert'], t = tolPct(); if (!m || !m.N) return '';
    m = K().avecTolerance(m, t); var n = Math.round(K().tolerance((m.min + m.max) / 2, t, m.N).vert * m.N / 100);
    return 'À ' + t + ' %, avec ' + pl(m.N, 'carte') + ', les cartes vertes doivent être entre ' + Math.round(m.vertMin) + ' et ' + Math.round(m.vertMax) + ' %, soit environ ' + pl(n, 'carte') + ' d’écart' + (m.min === m.max ? '' : ' de chaque côté de la fourchette officielle') + '.' +
      (t < 5 ? ' Aussi bas, presque chaque carte compte.' : t > 15 ? ' Aussi haut, ta série peut se jouer très différemment du jeu officiel.' : '');
  }
  function majPhrase() {
    var e = $('sr-phrase'), t = tolPct(), p = palier(t); if (e) e.textContent = phraseTol();
    document.querySelectorAll('#sr-tete .sr-paliers span').forEach(function (x, i) { x.classList.toggle('on', PALIERS[i] === p); });
  }
  function ligneAide(m) { return '<div class="sr-aide-l"><span class="sr-aide-n">' + iconeDe(m) + '<span>' + esc(nomSeul(m)) + '<small>officiel ' + entre(m, fr1) + ' %, ta série ' + fr1(m.serie) + ' %</small></span></span><span class="sr-aide-b"><i class="or"></i><i class="ve"></i><i class="off"></i><i class="moi"></i></span><span class="sr-aide-v"></span></div>'; }
  function dessinerAide(e, m0, t) {
    var m = K().avecTolerance(m0, t), max = Math.max(m.max * 2, m.serie * 1.1), N = m.N, bas = K().tolerance(m.min, t, N), haut = K().tolerance(m.max, t, N);
    function px(v) { return Math.max(0, Math.min(100, v * 100 / max)); }
    function zone(q, a, b) { var x = e.querySelector(q); x.style.left = px(a) + '%'; x.style.width = px(b) - px(a) + '%'; }
    zone('.or', m.min - bas.orange, m.max + haut.orange); zone('.ve', m.vertMin, m.vertMax); zone('.off', m.min, m.max); e.querySelector('.off').classList.toggle('bande', px(m.max) - px(m.min) >= 1.5); e.querySelector('.moi').style.left = px(m.serie) + '%';
    e.querySelector('.sr-aide-v').innerHTML = '<b class="' + VCL[m.verdict] + 'txt">' + (m.verdict === 'ok' ? 'OK' : esc(K().action(m) || (m.ecart > 0 ? 'Trop' : 'Pas assez'))) + '</b><small>vert de ' + fr1(m.vertMin) + ' à ' + fr1(m.vertMax) + ' %' + (m.limite ? ', limite : ' + limiteTxt(m) : '') + '</small>';
  }
  function htmlAideTol() {
    var f = fourchetteOn() && /[A-Z]/.test(lettres());
    return '<div class="sr-aide"><p>La tolérance est l’écart que tu acceptes avec les cartes officielles' + (f ? ', de chaque côté de la fourchette officielle' : '') + '. <b class="sr-oktxt">Vert</b> : écart de <b class="sr-aide-t"></b> au plus (et jamais moins d’une carte et demie). <b class="sr-warntxt">Orange</b> : jusqu’à 2,5 fois plus. <b class="sr-badtxt">Rouge</b> : au-delà. Bouge le curseur et regarde la zone verte.</p>' +
      '<p>Quel réglage choisir ? <b>1 à 3 %, clone officiel</b> : presque chaque carte compte. <b>5 %, fidèle</b> : très proche du jeu. <b>' + K().TOL + ' %, conseillé</b>. <b>15 à 20 %, libre</b> : au-dessus de 15 %, ta série peut se jouer très différemment du jeu officiel.</p>' +
      exemples(EXEMPLES).map(ligneAide).join('') + '<p class="sr-muted">' + (f ? 'Bande claire entre deux traits blancs = fourchette officielle, ou un seul trait blanc si elle est très étroite' : 'Trait blanc = valeur officielle') + ', pastille = ta série. « Limite : 1,5 carte » : le curseur ne resserre plus cette ligne, il y a trop peu de cartes de ce genre.</p></div>';
  }
  // 484 : toujours affiché, même si Vénus est décochée ; chiffres lus dans la référence.
  function exempleVenus() {
    function part(l) { var c = K().combinaison(l); return c ? Math.round(100 * (c.badges.venus || 0) / c.badges.n) : 0; }
    var a = part(''), b = part('V');
    return '<b>Exemple avec le badge Vénus.</b> Le jeu de base n’en a aucun : ' + a + ' %. Avec la boîte Vénus, ' + b + ' % des cartes en ont un. Si tu coches Vénus, la fourchette va donc de ' + a + ' à ' + b + ' %, et un peu plus haut avec d’autres extensions. Si tu décoches Vénus, la ligne disparaît.';
  }
  function htmlAideFourch() {
    var f = fourchetteOn(), l = exemples(EXEMPLES_F), noms = EXTENSIONS.filter(function (e) { return lettres().indexOf(e[0]) >= 0; }).map(function (e) { return e[1]; });
    return '<div class="sr-aide sr-aide-f"><p>La fourchette est ce que le jeu officiel s’autorise lui-même. Ses chiffres changent selon les extensions : le site calcule chaque statistique pour toutes les combinaisons possibles des extensions cochées, puis garde le plus bas et le plus haut chiffre. Jeu de base et Ère des Corporations sont cochés d’office : décochés, leurs cartes ne comptent plus du tout. Prélude est toujours compté.</p>' +
      (f && noms.length ? '<p>Les <b>deux traits blancs</b> sont ce plus bas et ce plus haut. Entre les deux, tout va bien : rien à corriger. Le <b class="sr-oktxt">vert</b> continue de chaque côté, selon ta tolérance.' + (l.length > 1 ? ' Exemple avec tes cases : ' + l.map(function (m) { return esc(nomSeul(m)) + ' ' + (m.min === m.max ? '' : 'de ') + entre(m, fr1) + ' %'; }).join(', ') + '.' : '') + '</p>' + l.map(ligneAide).join('')
        : '<p><b>En ce moment, ta série est comparée à une seule référence</b> : un seul trait blanc.' + (f ? ' Coche une ou plusieurs extensions pour retrouver une fourchette.' : ' Remets « Fourchette : oui » pour retrouver les deux traits.') + '</p>') +
      '<p>' + exempleVenus() + '</p><p>Coche seulement les extensions que ta série utilise.</p><p>Pour être plus strict : mets « Fourchette : non » et choisis une seule référence. Avec le jeu de base et l’Ère des Corporations seulement, il ne reste qu’une seule valeur, sans fourchette. Si tu décoches tout, il n’y a plus d’analyse.</p></div>';
  }
  function majAide(refaire) {
    [['sr-aide-b', S.aide], ['sr-aide-fb', S.aideF]].forEach(function (x) { var b = $(x[0]); if (b) { b.classList.toggle('on', !!x[1]); b.setAttribute('aria-pressed', !!x[1]); } });
    majPhrase();
    var t = tolPct();
    [['sr-aide', S.aide, htmlAideTol, EXEMPLES], ['sr-aide-f', S.aideF, htmlAideFourch, EXEMPLES_F]].forEach(function (x) {
      var d = $(x[0]); if (!d) return; if (!x[1] || !S.M) { d.innerHTML = ''; return; }
      if (refaire !== false || !d.firstChild) d.innerHTML = x[2]();
      var p = d.querySelector('.sr-aide-t'), l = exemples(x[3]); if (p) p.textContent = t + ' %';
      d.querySelectorAll('.sr-aide-l').forEach(function (e, i) { dessinerAide(e, l[i], t); });
    });
  }

  // ---------- 390, 392, 394 et 426 : note sur 10, problèmes et risques ----------
  function phraseProbleme(m) {
    var trop = m.ecart > 0, a = K().action(m), c = K().choix(m, stats0.P, S.M || []);   // 485 : plusieurs choix pour un excès
    return '<button type="button" class="sr-lien" data-sr-f="' + m.id + '" title="Ne voir que ces cartes">' + esc(nomSeul(m)) + '</button> : ' + (m.moyenne ? trop ? 'trop haut' : 'trop bas' : trop ? 'trop' : 'pas assez') + ' (' + K().enUnite(m, m.serie) + ', officiel ' + K().officiel(m) + ').' + (c.length ? '<ul class="sr-choix">' + c.map(function (x, i) { return '<li data-sr-choix="' + x.id + '">' + (i ? '<b>ou</b> ' + esc(x.id === 'melange' ? 'un' + x.t.slice(2) : x.t.charAt(0).toLowerCase() + x.t.slice(1)) : esc(x.t)) + (x.ops ? ' <button type="button" class="sr-lien" data-sr-f="' + filtreDe('px:' + m.id, x.t.replace(/ \(et .*$/, ''), function (k) { return x.ops.some(function (o) { return o.c === k; }); }) + '">voir ces cartes</button>' : '') + '</li>'; }).join('') + '</ul>' : a ? ' ' + esc(a) + '.' : '');
  }
  // ---------- 708 : le bandeau de la note, toujours visible ----------
  var JOUABLE = { ok: 'Jouable', warn: 'Jouable avec réserves', bad: 'Pas jouable' };
  function nomSerie(k) { return k ? 'la série ' + k : 'les cartes sans série'; }
  function serieDe(c) { return c.serie || ''; }
  function classees(P) { return K().classer(P, jouees()); }
  // Une série entière + N cartes tirées au hasard dans les autres, quand un ratio casse. Les extensions jouées d'abord, puis le pire des autres ratios.
  function conseils(o, tous, n) {
    var q = K().parId(tous), rg = reglages(), ga = acceptes(), ext = n.blocages.filter(function (b) { return /^[VCT]$/.test(b.id); }), l = ext.length ? ext : n.blocages.filter(function (b) { return /^[kbg]:/.test(b.id) && b.id !== 'g:venus'; }).slice(0, 1); rg.simple = false;
    return l.map(function (b) {
      var e = /^[VCT]$/.test(b.id), x = K().paquet(o.P, o.R, rg, jouees(), e ? b.id : q[b.id], serieDe, function (M) { K().accepter(M, ga); }); if (!x) return '';
      var quoi = { V: 'carte{s} à badge Vénus', C: 'carte{s} qui utilise{nt} les colonies ou les flottes', T: 'carte{s} Turmoil (partis, délégués)' }[b.id];
      if (x.manque) return !quoi ? '' : 'Aucune de ces séries n’est assez riche : il manque environ <b>' + x.manque + ' ' + quoi.replace(/\{(s|nt)\}/g, x.manque > 1 ? '$1' : '').replace('utilise ', x.manque > 1 ? 'utilisent ' : 'utilise ') + '</b>. Coche une série qui en a beaucoup, ou décoche ' + K().EXT_NOM[b.id] + ' si vous n’y jouez pas.';
      if (!e && x.note < n.brut + 0.5) return '';
      var s = '<b>' + (x.taille > 1 ? 'Joue toute ' : 'Joue ') + esc(nomSerie(x.serie)) + '</b> (' + pl(x.taille, 'carte') + ') et ajoute <b>' + pl(x.n, 'carte') + '</b> tirée' + (x.n > 1 ? 's' : '') + ' au hasard dans tes autres séries';
      if (x.n > x.dispo) return s + '. ' + (x.dispo ? 'Tu n’en as que ' + x.dispo + ' : avec toutes, ce paquet de ' + x.total + ' cartes aurait ' : 'Coche d’autres séries pour les avoir. Seule, elle a ') + fr1(x.note) + '/10.';
      return s + ' : ce paquet de ' + x.total + ' cartes aurait ' + fr1(x.note) + '/10.';
    }).filter(Boolean);
  }
  // Une liste dépliable (mortes ou bizarres) : nom, série, raison ; un clic ouvre la carte.
  // Point 756 : chaque carte morte a son bouton « Ignorer » (et « Tout ignorer » au-dessus) : ignorée, elle n'est plus signalée et compte comme une carte normale,
  // tant que la raison ne change pas (TMIgnore, js/alertes-ignorees.js).
  function cleIgnore(c) { return TMIgnore.cle(c.serie, c.num, c.titre || c.fichier); }
  function sigMorte(x) { return 'morte:' + TMIgnore.empreinte(x.raison); }
  function listeCartes(l, ignorable) {
    var par = {}; l.forEach(function (x) { x.c._raison = x.raison; par[cleDe(x.c)] = x; });
    return (ignorable && l.length > 1 ? '<div class="sr-cl-tout"><button type="button" class="btn btn-g sr-mini" data-sr-ignorer-tout="1" title="Ne plus signaler ces ' + l.length + ' cartes : elles comptent alors comme des cartes normales.">Tout ignorer</button></div>' : '') +
      trier(l.map(function (x) { return x.c; })).map(function (c) {
        return '<div class="sr-cl' + (ignorable ? ' avec-ignorer' : '') + '"><span>' + lienCarte(c) + '</span><span class="sr-muted">' + esc(c.serie ? 'série ' + c.serie : 'sans série') + '</span><span>' + esc(c._raison) + '.</span>' +
          (ignorable ? '<button type="button" class="btn btn-g sr-mini" data-sr-ignorer="' + esc(cleDe(c)) + '" title="Ne plus signaler cette carte : elle compte alors comme une carte normale. L’alerte revient si la raison change.">Ignorer</button>' : '') + '</div>';
      }).join('');
  }
  function majBandeau() {
    var z = $('sr-note'), b = S.bandeau; if (!z) return;
    if (!b) { z.innerHTML = ''; hauteur(); return; }
    var n = b.n, m = n.mortes, i = n.ignorees;
    function bouton(cle, nb, nom, aide) { return nb ? '<button type="button" class="as-btn alt sr-nb ' + cle + (S.ouverts[cle] ? ' on' : '') + '" data-sr-liste="' + cle + '" aria-expanded="' + !!S.ouverts[cle] + '" title="' + aide + '">' + pl(nb, 'carte') + ' ' + nom + (nb > 1 ? 's' : '') + ' ' + (S.ouverts[cle] ? '▲' : '▼') + '</button>' : ''; }
    z.innerHTML = '<div class="sr-n-l"><div class="sr-note-n ' + VCL[n.verdict] + 'txt"><b>' + fr1(n.note) + '</b> / 10</div><div class="sr-n-t"><b class="' + VCL[n.verdict] + 'txt">' + JOUABLE[n.verdict] + '</b>' + (n.verdict === 'warn' ? '<span> : les joueurs sentiront la différence</span>' : '') + '<div class="sr-raison">' + (n.raison ? esc(n.raison) + '.' : 'Proche des cartes officielles.') + (m ? ' <span class="sr-sans">Note calculée sans ' + (m > 1 ? 'les ' + m + ' cartes mortes' : 'la carte morte') + '.</span>' : '') + '</div></div>' +
      '<div class="sr-n-b">' + (m ? '<button type="button" class="as-btn alt sr-nb mortes sr-alerte' + (S.ouverts.mortes ? ' on' : '') + '" data-sr-liste="mortes" aria-expanded="' + !!S.ouverts.mortes + '" title="Impossibles à jouer ou sans aucun effet, avec les extensions cochées. Elles ne comptent pas dans la note. Clique pour voir lesquelles, et pourquoi.">⚠ Attention : ' + pl(m, 'carte') + ' morte' + (m > 1 ? 's' : '') + ' ' + (S.ouverts.mortes ? '▲' : '▼') + '</button>' : '') +
      (b.it.length ? '<button type="button" class="as-btn alt sr-nb textes sr-alerte' + (S.ouverts.textes ? ' on' : '') + '" data-sr-liste="textes" aria-expanded="' + !!S.ouverts.textes + '" title="Cartes dont une icône et le texte de description ne disent pas le même chiffre. Rien n’est bloqué et la note ne change pas. Clique pour les voir.">⚠ Icônes et texte différents : ' + pl(b.it.length, 'carte') + ' ' + (S.ouverts.textes ? '▲' : '▼') + '</button>' : '') +
      (b.mortesIgnorees ? '<button type="button" class="sr-lien sr-n-ign" data-sr-retablir="1" title="Signaler de nouveau les cartes mortes que tu as ignorées">' + pl(b.mortesIgnorees, 'carte') + ' morte' + (b.mortesIgnorees > 1 ? 's' : '') + ' ignorée' + (b.mortesIgnorees > 1 ? 's' : '') + ' · Rétablir</button>' : '') + bouton('bizarres', n.bizarres, 'bizarre', 'Jouables, mais une partie n’a aucun sens avec les extensions cochées. Elles retirent quelques points.') + (i ? '<span class="sr-muted sr-n-ign" title="Elles ne comptent plus dans la note">' + pl(i, 'statistique') + ' ignorée' + (i > 1 ? 's' : '') + '</span>' : '') + '</div></div>' +
      b.conseils.map(function (c) { return '<p class="sr-paquet">' + c + '</p>'; }).join('') +
      [['mortes', b.cl.mortes], ['bizarres', b.cl.bizarres]].map(function (x) { return S.ouverts[x[0]] && x[1].length ? '<div class="sr-n-liste" data-sr-l="' + x[0] + '">' + listeCartes(x[1], x[0] === 'mortes') + '</div>' : ''; }).join('') +
      (S.ouverts.textes && b.it.length ? '<div class="sr-n-liste" data-sr-l="textes">' + (b.it.length > 1 || b.it[0].l.length > 1 ? '<div class="sr-cl-tout"><button type="button" class="btn btn-g sr-mini" data-sr-it-tout="1" title="Ne plus montrer ces alertes, tant que les icônes ou le texte de ces cartes ne changent pas.">Tout ignorer</button></div>' : '') +
        b.it.map(function (x, i) { return x.l.map(function (a, j) { return '<div class="sr-cl avec-ignorer"><span>' + lienCarte(x.c) + '</span><span class="sr-muted">' + esc(x.c.serie ? 'série ' + x.c.serie : 'sans série') + '</span><span>' + esc(a.texte) + '.</span><button type="button" class="btn btn-g sr-mini" data-sr-it="' + i + ':' + j + '" title="Ne plus montrer cette alerte pour cette carte, tant que ses icônes et son texte ne changent pas.">Ignorer</button></div>'; }).join(''); }).join('') + '</div>' : '');
    z.querySelectorAll('[data-sr-liste]').forEach(function (e) { e.onclick = function () { var c = e.getAttribute('data-sr-liste'), o = !S.ouverts[c]; S.ouverts.mortes = S.ouverts.bizarres = S.ouverts.textes = false; S.ouverts[c] = o; majBandeau(); }; });
    function ignorerMortes(l) { l.forEach(function (x) { TMIgnore.ignorer(cleIgnore(x.c), sigMorte(x)); }); S.ouverts.mortes = false; rendre(); }
    z.querySelectorAll('[data-sr-ignorer]').forEach(function (e) { e.onclick = function (ev) { ev.stopPropagation(); var k = e.getAttribute('data-sr-ignorer'); ignorerMortes(b.cl.mortes.filter(function (x) { return cleDe(x.c) === k; })); }; });
    z.querySelectorAll('[data-sr-ignorer-tout]').forEach(function (e) { e.onclick = function () { ignorerMortes(b.cl.mortes); }; });
    function ignorerIT(l) { l.forEach(function (y) { TMIgnore.ignorer(cleIgnore(y[0]), y[1].sig); }); b.it = alertesIT(S.bandeauP || []); if (!b.it.length) S.ouverts.textes = false; majBandeau(); }
    z.querySelectorAll('[data-sr-it]').forEach(function (e) { e.onclick = function (ev) { ev.stopPropagation(); var q = e.getAttribute('data-sr-it').split(':'), x = b.it[Number(q[0])]; ignorerIT([[x.c, x.l[Number(q[1])]]]); }; });
    z.querySelectorAll('[data-sr-it-tout]').forEach(function (e) { e.onclick = function () { var l = []; b.it.forEach(function (x) { x.l.forEach(function (a) { l.push([x.c, a]); }); }); ignorerIT(l); }; });
    z.querySelectorAll('[data-sr-retablir]').forEach(function (e) { e.onclick = function () { b.ignorees.forEach(function (x) { TMIgnore.retablir(cleIgnore(x.c), sigMorte(x)); }); rendre(); }; });
    ouvrables(z); hauteur();
  }
  // « Si tu fais ça » reste sous le bandeau, quelle que soit sa hauteur.
  function hauteur() { var h = $('sr-haut'); if (h) $('sr-body').style.setProperty('--sr-haut', h.offsetHeight + 'px'); }
  // Point 761 : cartes dont une icône et le texte se contredisent (lu carte par carte dans evaluer), sans les alertes ignorées : [{ c, l: [alertes] }].
  function alertesIT(P) { return trier(P.filter(function (c) { return (c.alertesIT || []).length; })).map(function (c) { return { c: c, l: c.alertesIT.filter(function (a) { return !TMIgnore.est(cleIgnore(c), a.sig); }) }; }).filter(function (x) { return x.l.length; }); }
  // Point 756 : la note est celle des cartes JOUABLES. Les cartes mortes (non ignorées) sont retirées du calcul et signalées par l'alerte orange.
  // Cartes mortes signalées (non ignorées) et ignorées d'un paquet.
  function mortesDe(P) {
    var cl = classees(P), ign = cl.mortes.filter(function (x) { return TMIgnore.est(cleIgnore(x.c), sigMorte(x)); });
    return { cl: { mortes: cl.mortes.filter(function (x) { return ign.indexOf(x) < 0; }), bizarres: cl.bizarres }, ign: ign };
  }
  // La note d'un paquet, cartes mortes retirées. tous (facultatif) : ses mesures déjà calculées, quand aucune carte n'est morte.
  function noteJouable(P, R, cl, tous) {
    var rg = reglages(); rg.simple = false;
    var V = P.filter(function (c) { return !cl.mortes.some(function (x) { return x.c === c; }); });
    if (!cl.mortes.length || !V.length) return K().note(tous || K().accepter(K().mesures(P, R, rg), acceptes()), cl);
    var n = K().note(K().accepter(K().mesures(V, R, rg), acceptes()), { mortes: [], bizarres: cl.bizarres }); n.mortes = cl.mortes.length; return n;
  }
  function preparerBandeau(o, tous) {
    var x = mortesDe(o.P), n = noteJouable(o.P, o.R, x.cl, tous);
    S.bandeauP = o.P; S.bandeau = { n: n, cl: x.cl, sans: n, ignorees: x.ign, mortesIgnorees: x.ign.length, it: alertesIT(o.P), conseils: conseils(o, tous, n) };
  }
  // Où partent les points, famille par famille.
  function htmlDetail(n) {
    var l = n.familles.filter(function (f) { return f.pts >= 0.05; }).sort(function (a, b) { return b.pts - a.pts; }), ok = n.familles.filter(function (f) { return f.pts < 0.05 && f.compte; }), brut = n.brut;
    return '<div class="sr-bloc sr-note"><div class="sr-h">Détail de la note</div><p class="sr-muted">On part de 10. Plus un chiffre est loin des cartes officielles, plus il retire de points.</p>' +
      (l.length || n.moinsBizarres ? '<div class="sr-note-parts">' + l.map(function (f) { return '<div data-sr-fam="' + f.id + '"><span>' + esc(f.nom) + '</span><b>−' + fr1(f.pts) + '</b></div>'; }).join('') + (n.moinsBizarres ? '<div><span>Cartes bizarres</span><b>−' + fr1(n.moinsBizarres) + '</b></div>' : '') + '</div>' : '<p>Aucun point retiré.</p>') +
      (ok.length ? '<p class="sr-muted">Rien retiré : ' + ok.map(function (f) { return esc(f.nom.charAt(0).toLowerCase() === 'v' || /^(C|T)$/.test(f.id) ? f.nom : f.nom.charAt(0).toLowerCase() + f.nom.slice(1)); }).join(', ') + '.</p>' : '') +
      (n.note < brut ? '<p class="sr-muted">Reste ' + fr1(brut) + '/10, mais la note s’arrête à 4 : ' + esc(n.raisons.slice(0, n.blocages.length).join(', ')) + '.</p>' : '') + (n.mortes ? '<p class="sr-muted">' + (n.mortes > 1 ? 'Les ' + n.mortes + ' cartes mortes ne comptent' : 'La carte morte ne compte') + ' pas dans cette note (voir l’alerte du bandeau).</p>' : '') + '</div>';
  }
  function htmlNote(M) {
    var n = S.bandeau.n, p = K().problemes(M, 3), q = K().risques(M, tolPct(), 3);
    return htmlDetail(n) +
      '<div class="sr-bloc sr-probl"><div class="sr-h">Les 3 plus gros problèmes</div>' + (p.length ? '<ol>' + p.map(function (m) { return '<li>' + phraseProbleme(m) + '</li>'; }).join('') + '</ol>' + (p.some(function (m) { return K().choix(m, stats0.P, S.M || []).length; }) ? '<p class="sr-muted">Les mêmes cartes créées peuvent régler plusieurs problèmes à la fois.</p>' : '') : '<p>Aucun : tout est dans le vert.</p>') + '</div>' +
      '<div class="sr-bloc sr-risques"><div class="sr-h">Les 3 plus gros risques</div>' + (q.length ? '<ol>' + q.map(function (r) { return '<li><b>' + esc(r.titre) + '.</b> ' + esc(r.texte) + '</li>'; }).join('') + '</ol>' : '<p>Aucun risque particulier.</p>') + '</div>';
  }

  // ---------- Résumé (point 350) ----------
  // 401 et 422 : un clic sur le titre montre TOUTES les cartes concernées ; « N cartes conseillées », celles que le site propose de modifier.
  function baseSolution(s) { return s.t.replace(/ (?:de|sur|à|en jouant) \d+ cartes?.*$/, '').replace(/^(Simplifier) \d+ cartes?.*$/, '$1').replace(/,$/, ''); }
  function filtreSolution(s) { var n = s.cartes.length, t = s.toutes.length; return filtreDe('s:' + s.id, baseSolution(s) + ' : ' + pl(n, 'carte') + ' à modifier' + (t > n ? ' parmi les ' + t : ''), function (c) { return s.toutes.indexOf(c) >= 0; }); }
  function filtreConseil(s) { return filtreDe('sc:' + s.id, baseSolution(s) + ' : ' + pl(s.cartes.length, 'carte') + ' conseillée' + (s.cartes.length > 1 ? 's' : ''), function (c) { return s.cartes.indexOf(c) >= 0; }); }
  function htmlResume(o, M, L, tous, ex) {
    var suivies = M.filter(function (m) { return !m.ignoree; }), ok = suivies.filter(function (m) { return m.verdict === 'ok'; }).length, P = K().priorites(L, 3);
    return '<div class="sr-tete4">' + htmlNote(tous) + '<div class="sr-bloc sr-resume2"><div class="sr-h">' + (P.length ? 'À faire en premier' : 'Rien à corriger') + '</div><p><b>' + ok + ' statistiques sur ' + suivies.length + '</b> sont dans le vert.' + (P.length ? '' : ' Ta série suit les cartes officielles.') + '</p>' +
      (P.length ? '<ol>' + P.map(function (s) { return '<li>' + (s.cartes.length ? '<button type="button" class="sr-lien" data-sr-f="' + filtreSolution(s) + '">' + esc(s.t) + '</button>' : '<button type="button" class="sr-lien" data-sr-va="' + esc(s.id) + '">' + esc(s.t) + '</button>') + '</li>'; }).join('') + '</ol>' : '') + '</div></div>';
  }

  // ---------- Solutions et « Si tu fais ça » (points 346, 347, 352, 398 à 404, 422 et 423) ----------
  var VISIBLES = 8;
  function boutonsCreer(cle, n) {   // cle : ce que lit specsDe()
    if (!S.dock || !n) return '';
    var s = n > 1 ? 's' : '', une = cle === 'idee';
    return '<div class="sr-prep"><button type="button" class="btn btn-g sr-mini" data-sr-prep="' + esc(cle) + '" title="Crée ' + pl(n, 'carte') + ' dans la série : couleur, badges, prix cible verrouillé et rappel de l’effet attendu. Tu remplis le reste.">' + (une ? 'Préparer cette carte (gratuit)' : 'Préparer ' + n + ' carte' + s + ' à compléter (gratuit)') + '</button>' +
      (window.TMSerieGen ? '<button type="button" class="btn sr-mini tm-paye" data-sr-gen="' + esc(cle) + '" title="Crée ' + pl(n, 'carte') + ' de A à Z, illustration comprise, en arrière-plan, à la fin de la bande.">Carte' + s + ' complète' + s + (une ? '' : ' (' + n + ')') + TMSerieGen.prixHtml(n) + '</button>' : '') + '</div>';
  }
  // ---------- 465 : « Ne pas compter comme : … », carte par carte ----------
  function libelleHors(m) {
    var g = { 'g:temperature': 'monte la température', 'g:oxygene': 'monte l’oxygène', 'g:ocean': 'donne un océan', 'g:venus': 'monte Vénus' }[m.id];
    return g || (m.bloc === 'badge' ? 'badge ' + m.nom : nomSeul(m));
  }
  // Statistiques de cette solution où la carte compte vraiment.
  function statsDe(s, c) { var q = K().parId(S.M || []); return (s.corrige.length ? s.corrige : [s.vise]).map(function (id) { return q[id]; }).filter(function (m) { return m && dedans(m)(c); }); }
  function lienCarte(c) { var n = esc(c.titre || c.fichier) + (codeDe(c) ? ' <span class="sr-muted">' + esc(codeDe(c)) + '</span>' : ''); return c.idCarte ? '<a href="#" class="sr-ouvrir" data-sr-ouvrir="' + esc(c.idCarte) + '" title="Ouvrir cette carte dans l’éditeur">' + n + '</a>' : '<span>' + n + '</span>'; }
  function htmlCartes(s) {
    var l = s.toutes || []; if (!l.length) return '';
    var d = 'c:' + s.id, ouvert = S.ouverts[d];   // la liste n'est écrite qu'une fois ouverte : elle peut être longue
    return '<details class="sr-autres sr-cartes" data-sr-d="' + esc(d) + '"' + (ouvert ? ' open' : '') + '><summary>' + (l.length > 1 ? 'Voir les ' + l.length + ' cartes' : 'Voir la carte') + '</summary>' + (ouvert ? trier(l).map(function (c) {
      return '<div class="sr-cl">' + lienCarte(c) + statsDe(s, c).map(function (m) { return '<button type="button" class="sr-hors" data-sr-hors="' + S.cartes.indexOf(c) + '" data-sr-stat="' + esc(m.id) + '" title="La carte ne compte plus dans « ' + esc(nomSeul(m)) + ' » et le conseil est recalculé. Le reste de la carte compte toujours. Gardé avec la carte, annulable plus bas.">Ne pas compter comme : ' + esc(libelleHors(m)) + '</button>'; }).join('') + '</div>';
    }).join('') : '') + '</details>';
  }
  function htmlHors(o) {
    var q = K().parId(S.M || []), l = []; o.P.forEach(function (c) { Object.keys(c.hors || {}).forEach(function (id) { l.push([c, id]); }); });
    return l.length ? '<details class="sr-autres sr-cartes" data-sr-d="hors"' + (S.ouverts.hors ? ' open' : '') + '><summary>Cartes exclues d’un compte (' + l.length + ')</summary>' + l.map(function (x) {
      return '<div class="sr-cl"><button type="button" class="btn btn-g sr-mini sr-remettre" data-sr-rec="' + S.cartes.indexOf(x[0]) + '" data-sr-stat="' + esc(x[1]) + '">Recompter</button>' + lienCarte(x[0]) + '<span class="sr-muted">exclue du compte : ' + esc(q[x[1]] ? libelleHors(q[x[1]]) : 'statistique absente de cette comparaison') + '</span></div>';
    }).join('') + '</details>' : '';
  }
  function exclure(i, id, oui) {
    var c = S.cartes[i]; if (!c) return;
    c.hors = c.hors || {}; if (oui) c.hors[id] = 1; else delete c.hors[id];
    var l = Object.keys(c.hors); S.avant = null; rendre();
    if (c.idCarte && window.TMCartes) TMCartes.modifierFond(c.idCarte, function (b) { if (l.length) b._horsCompte = l; else delete b._horsCompte; });
  }
  // 485 : sous un retrait, l'autre façon de faire : créer des cartes qui n'ont pas cet élément (nombre toujours dit).
  function ouDiluer(s) {
    var m = s.type === 'retouche' && s.corrige.length === 1 && K().parId(S.M || [])[s.corrige[0]], d = m && K().choix(m, stats0.P, S.M).filter(function (x) { return x.id === 'diluer'; })[0];
    return d ? '<small class="sr-ou">ou créer' + esc(d.t.slice(5)) + '</small>' : '';
  }
  // 403 : case, titre, « Impossible / je ne veux pas » ; le détail avant → après est au survol.
  function solution(s) {
    var on = S.coches[s.id], k = s.cartes.length ? filtreSolution(s) : '', kc = k && s.toutes.length > s.cartes.length ? filtreConseil(s) : '';
    return '<div class="sr-solu' + (on ? ' on' : '') + ((k && filtreOn(k)) || (kc && filtreOn(kc)) ? ' filtre' : '') + '" data-sr-s="' + esc(s.id) + '" title="' + esc([s.r, s.suite].filter(Boolean).join('. ')) + '">' + (s.type === 'info' ? '' : '<input type="checkbox" data-sr-coche="' + esc(s.id) + '"' + (on ? ' checked' : '') + ' aria-label="Voir le résultat : ' + esc(s.t) + '">') + '<div>' +
      (k ? '<button type="button" class="sr-lien" data-sr-f="' + k + '">' + esc(s.t) + '</button>' : '<b>' + esc(s.t) + '</b>') + (kc ? '<div><button type="button" class="btn btn-g sr-mini sr-conseil' + (filtreOn(kc) ? ' on' : '') + '" data-sr-f="' + kc + '" title="Ne voir que les cartes que le site te conseille de modifier : d’abord celles qui règlent plusieurs problèmes à la fois. Tu peux en choisir d’autres.">' + pl(s.cartes.length, 'carte') + ' conseillée' + (s.cartes.length > 1 ? 's' : '') + '</button></div>' : '') +
      (s.revenue ? '<small class="sr-revenue">Revenue : l’écart a changé depuis ton refus.</small>' : '') + ouDiluer(s) + (s.type === 'creer' ? boutonsCreer('s:' + s.id, s.n) : '') + htmlCartes(s) + '</div><button type="button" class="sr-non" data-sr-non="' + esc(s.id) + '" title="Range cette solution dans « Solutions écartées », pour cette série seulement. Elle revient toute seule si l’écart change nettement, et tu peux la remettre quand tu veux.">Impossible / je ne veux pas</button></div>';
  }
  // Une liste (« À retirer » ou « À créer »), les plus graves en haut (370).
  function htmlListe(titre, aide, l, cle, plus) {
    var n = expert() ? l.length : VISIBLES, suite = l.slice(n);
    return '<div class="sr-bloc sr-col" data-sr-col="' + cle + '"><div class="sr-h">' + titre + ' <span class="sr-muted">' + aide + '</span>' + (plus || '') + '</div>' + (l.length ? '<div class="sr-lsolu">' + l.slice(0, n).map(solution).join('') + '</div>' : '<p class="sr-muted">Rien.</p>') +
      (suite.length ? '<details class="sr-autres" data-sr-d="' + cle + '"' + (S.ouverts[cle] || suite.some(function (s) { return S.coches[s.id]; }) ? ' open' : '') + '><summary>Voir ' + (suite.length > 1 ? 'les ' + suite.length + ' autres solutions' : 'l’autre solution') + '</summary><div class="sr-lsolu">' + suite.map(solution).join('') + '</div></details>' : '') + '</div>';
  }
  // 646 : écarts acceptés un par un, à remettre comme une solution refusée.
  function statsAcceptees() { var q = K().parId(S.M || []); return Object.keys(ecartees()).filter(function (k) { return k.indexOf('stat:') === 0 && q[k.slice(5)]; }).map(function (k) { return { id: k, t: 'Écart accepté : ' + nomSeul(q[k.slice(5)]) }; }); }
  // 371 : les solutions écartées sont rangées à part, repliées.
  function htmlSolutions(o, L, tout) {
    var non = trierEcartees(tout).non.concat(statsAcceptees()), cr = L.filter(function (s) { return s.type === 'creer'; }), re = L.filter(function (s) { return s.type !== 'creer'; }), toutes = cr.length && cr.every(function (s) { return S.coches[s.id]; });
    var d = non.length ? '<details class="sr-autres sr-ecartees" data-sr-d="ecart"' + (S.ouverts.ecart ? ' open' : '') + '><summary>Solutions écartées (' + non.length + ')</summary>' + non.map(function (s) { return '<div class="sr-solu"><button type="button" class="btn btn-g sr-mini sr-remettre" data-sr-oui="' + esc(s.id) + '">Remettre</button><div>' + esc(s.t) + '</div></div>'; }).join('') + '</details>' : '';
    return '<h4 class="sr-titre">Solutions</h4>' + htmlIdee(o) + (L.length ? '<p class="sr-muted">Les plus importantes en haut. Coche ce que tu veux faire : le résultat s’affiche à droite. Clique sur un titre pour voir toutes les cartes concernées, et choisis celles que tu modifies.</p>' : '') + '<div class="sr-solus"><div>' +
      (L.length ? '<div class="sr-deux">' + htmlListe(re.some(function (s) { return s.ajout; }) ? 'À retirer ou à ajouter' : 'À retirer', re.some(function (s) { return s.ajout; }) ? 'sur tes cartes' : 'ou à changer sur tes cartes', re, 'retirer') + htmlListe('À créer', 'nouvelles cartes', cr, 'creer', cr.length ? '<button type="button" class="btn btn-g sr-mini" id="sr-cocher">' + (toutes ? 'Tout décocher' : 'Tout cocher') + '</button>' : '') + '</div>' : '<p>' + (non.length ? 'Plus rien à corriger, à part les solutions écartées.' : 'Rien à corriger.') + '</p>') + d + htmlHors(o) + '</div>' + (L.length || non.length ? htmlSi(o, L) : '') + '</div>';
  }
  // ---------- 415 à 421 : « Créer une carte qui améliore ma série » ----------
  // S.idee = { cle, P, liste, bloque, n: place de l'idée montrée, tour } ; refaite dès que la série ou un réglage change.
  function idee(o) {
    if (!S.idee) return null;
    var cle = JSON.stringify([reglages(), cleRef(), o.P.map(function (c) { return Object.keys(c.hors || {}); })]), i = S.idee;
    if (i.cle !== cle || !i.P || i.P.length !== o.P.length || !i.P.every(function (c, j) { return c === o.P[j]; })) { var x = K().idees(o.P, o.R, reglages()); i = S.idee = { cle: cle, P: o.P, liste: x.liste, bloque: x.bloque, n: 0, tour: false }; }
    return i;
  }
  // 474 : idée suivante ; après la dernière, on reprend la première et on dit pourquoi il n'y en a pas d'autre.
  function autreIdee() {
    var i = idee(stats()); if (!i || !i.liste.length) return;
    i.n = (i.n + 1) % i.liste.length; if (!i.n) i.tour = true;
    rendre();
  }
  function texteIdee(s) {
    var b = s.badges.filter(function (t) { return t !== 'event'; }).map(function (t) { return BADGE_FR[t]; });
    return ['Carte ' + { vert: 'verte', bleu: 'bleue', rouge: 'rouge' }[s.couleur], b.length ? 'badge' + (b.length > 1 ? 's ' : ' ') + b.join(' et ') : s.couleur === 'rouge' ? '' : 'sans badge', 'environ ' + s.cout + ' M€', s.effet + (s.pv && !/PV/.test(s.effet) ? ' et ' + (s.pvNom === 'PV' ? '1 PV' : 'des ' + s.pvNom) : ''), s.reqNom ? 'prérequis : ' + s.reqNom : 'sans prérequis'].filter(Boolean).join(', ') + '.';
  }
  function puces(l, cl) { return l.map(function (m) { return '<span class="sr-puce' + (cl || '') + '">' + esc(nomSeul(m)) + '</span>'; }).join(' '); }
  function htmlIdee(o) {
    var i = idee(o), n = i ? i.liste.length : 0, x = n ? i.liste[i.n] : null, h = '<div class="sr-bloc sr-idee"><div class="sr-idee-h"><button type="button" class="btn btn-p" id="sr-idee">Créer une carte qui améliore ma série</button><span class="sr-muted">Le site cherche la carte qui corrige le plus de statistiques orange ou rouges à la fois, sans toucher à celles qui sont dans le vert, et te la montre avant de la créer.</span></div>';
    var gene = i && i.bloque.length ? ' Les autres abîmeraient surtout : ' + i.bloque.map(nomSeul).join(', ') + '.' : '';
    if (i && !x) h += '<p>Aucune carte simple n’améliore ta série en ce moment.' + esc(gene) + ' Passe par les solutions ci-dessous.</p>';
    if (x) h += '<div class="sr-idee-c"><p class="sr-idee-t">' + esc(texteIdee(x.spec)) + '</p><p>Corrige : ' + puces(x.corrige) + '</p>' + (x.abime.length ? '<p>Abîme ' + (x.fort ? '' : 'un peu ') + ': ' + puces(x.abime, ' orange') + '</p>' : '') +
      '<div class="sr-idee-b">' + boutonsCreer('idee', 1) + '<button type="button" class="btn btn-g sr-mini" id="sr-autre">Autre idée</button><span class="sr-muted">Idée ' + (i.n + 1) + ' sur ' + n + (x.rang === 2 ? ', proche d’une idée déjà montrée' : '') + '</span></div>' + (S.dock ? '' : '<p class="sr-muted">Pour la créer d’un clic, ouvre l’analyse depuis la bande de ta série.</p>') +
      (i.tour ? '<p class="sr-muted">' + (n > 1 ? 'Tu as fait le tour des ' + n + ' idées : on reprend la première.' : 'C’est la seule idée pour l’instant.') + esc(gene) + ' Pour corriger autre chose, passe par les solutions ci-dessous.</p>' : '') + '</div>';
    return h + '</div>';
  }
  function cochees(L) { return L.filter(function (s) { return S.coches[s.id]; }); }
  // La série après les solutions cochées. 373 et 449 : chaque case garde le nombre de cartes qu'elle annonce, mais une carte répond à plusieurs cases.
  function creer(o, base, l) {
    var buts = []; l.forEach(function (s) { for (var i = 0; i < s.n; i++) buts.push(s.but); });
    return K().creations(base, o.R, reglages(), buts);
  }
  var _proj = { cle: '', x: null };
  function projection(o, L) {
    var l = cochees(L), cle = JSON.stringify([l.map(function (s) { return [s.id, s.n, s.cartes.length]; }), reglages(), cleRef(), o.P.map(function (c) { return Object.keys(c.hors || {}); })]);
    if (_proj.x && _proj.cle === cle && _proj.P.length === o.P.length && _proj.P.every(function (c, i) { return c === o.P[i]; })) return _proj.x;
    var ret = l.filter(function (s) { return s.type === 'retouche'; }), Q = K().appliquer(o.P, ret), p = creer(o, Q, l.filter(function (s) { return s.type === 'creer'; }));
    _proj = { cle: cle, P: o.P, x: { l: l, ret: ret, p: p, cartes: Q.concat(p.types) } }; return _proj.x;
  }
  // 376 : pastille de couleur avant → après.
  function rond(v) { return '<span class="sr-rond ' + VCL[v] + '" title="' + { ok: 'dans le vert', warn: 'orange', bad: 'rouge' }[v] + '">' + VTX[v] + '</span>'; }
  function valSi(m) { return m.unite === '%' || m.unite === 'badge' || m.unite === 'ratio' ? fr1(m.serie) : m.moyenne ? fr1(m.serie) + ' M€' : m.unite === 'prod' || m.unite === 'carte' ? fr2(m.serie / 100) : m.unite === 'pv' ? fr2(m.serie / 100) : fr1(m.cnt) + ' sur ' + entre(m, function (v) { return String(Math.round(v * m.N / 100)); }); }   // crans et quantités : le nombre voulu grandit avec la série
  // 646 : ce qui retient encore la note une fois tout ce qui est coché fait. Sous 7 (708) : liste ouverte ; sinon repliée.
  function htmlFreins(M, n, L) {
    var l = K().freins(M), haut = 6; if (!l.length) return '';
    function ligne(f) {
      var m = f.m, s = L.filter(function (y) { return y.type !== 'info' && y.corrige.indexOf(m.id) >= 0 && !S.coches[y.id]; }).sort(function (a, b) { return (a.type === 'creer') - (b.type === 'creer'); })[0], a = K().action(m);
      return '<div class="sr-reste-l" data-sr-reste="' + esc(m.id) + '"><div>' + esc(nomSeul(m)) + ' : ' + (m.moyenne ? m.ecart > 0 ? 'trop haut' : 'trop bas' : m.ecart > 0 ? 'trop' : 'pas assez') + (a ? '<small>' + esc(a) + '</small>' : '') + '</div><div class="sr-reste-b">' +
        (s ? '<button type="button" class="btn btn-g sr-mini" data-sr-aussi="' + esc(s.id) + '" title="Coche aussi : ' + esc(s.t) + '">' + (s.type === 'creer' ? 'Créer' : s.ajout ? 'Ajouter' : /^Retirer/.test(s.t) ? 'Retirer' : 'Corriger') + '</button>' : '') +
        '<button type="button" class="btn btn-g sr-mini" data-sr-accepte="' + esc(m.id) + '" data-e="' + m.ecart + '" title="J’accepte cet écart, pour cette série seulement : il ne pèse plus sur la note. Tu peux le remettre dans « Solutions écartées ».">Ignorer</button></div></div>';
    }
    var corps = l.slice(0, haut).map(ligne).join('') + (l.length > haut ? '<details class="sr-autres" data-sr-d="freins2"' + (S.ouverts.freins2 ? ' open' : '') + '><summary>Voir ' + (l.length - haut > 1 ? 'les ' + (l.length - haut) + ' autres' : 'l’autre') + '</summary>' + l.slice(haut).map(ligne).join('') + '</details>' : '');
    if (n.note >= 7) return '<details class="sr-autres sr-reste" data-sr-d="freins"' + (S.ouverts.freins ? ' open' : '') + '><summary>Encore hors du vert (' + l.length + ')</summary>' + corps + '</details>';
    return '<div class="sr-reste"><b>Pourquoi la note reste sous 7</b>' + '<div class="sr-muted">Ces statistiques sont encore hors du vert, la plus lourde en haut. Corrige-les, ou ignore celles que tu acceptes.</div>' + corps + '</div>';
  }
  function htmlSi(o, L) {
    var x = projection(o, L), M = S.M, rg = reglages(), ex = expert(), h = '<div class="sr-si"><div class="sr-h">Si tu fais ça</div>';
    if (!x.l.length) return h + '<p class="sr-muted">Coche une ou plusieurs solutions : tu verras ici ta série après.</p>' + (Object.keys(acceptes()).length ? htmlFreins(M, S.bandeau.n, L) : '') + '</div>';
    var av = K().mesures(o.P, o.R, rg).filter(function (m) { return !m.ignoree; }), ap = K().parId(K().mesures(x.cartes, o.R, rg)); av = av.filter(function (m) { return ap[m.id]; });
    var bouge = av.filter(function (m) { return Math.abs(ap[m.id].serie - m.serie) >= 0.05 && (m.verdict !== 'ok' || ap[m.id].verdict !== 'ok'); }).sort(function (a, b) { return Math.abs(ap[b.id].serie - b.serie) / b.tol.vert - Math.abs(ap[a.id].serie - a.serie) / a.tol.vert; });
    var change = bouge.filter(function (m) { return ap[m.id].verdict !== m.verdict; }), pareil = bouge.filter(function (m) { return ap[m.id].verdict === m.verdict; });
    var n0 = av.filter(function (m) { return m.verdict === 'ok'; }).length, n1 = av.filter(function (m) { return ap[m.id].verdict === 'ok'; }).length, tou = [];
    x.ret.forEach(function (s) { s.cartes.forEach(function (c) { if (tou.indexOf(c) < 0) tou.push(c); }); });
    function l(m) { var a = ap[m.id]; return '<div class="sr-si-l' + (ex ? '' : ' simple') + '"><span>' + esc(nomSeul(m)) + '</span><span class="sr-si-r">' + rond(m.verdict) + ' → ' + rond(a.verdict) + '</span>' + (ex ? barre(a, m) + '<span>' + valSi(m) + ' → ' + valSi(a) + (m.unite === '%' ? ' %' : '') + '</span>' : '') + '</div>'; }
    var rt = reglages(); rt.simple = false; var ga = acceptes(), m1 = K().accepter(K().mesures(x.cartes, o.R, rt), ga), a0 = noteJouable(o.P, o.R, mortesDe(o.P).cl), a1 = noteJouable(x.cartes, o.R, mortesDe(x.cartes).cl, m1);   // 468 : la même note qu'en haut de la fenêtre ; 646 : écarts acceptés
    function nt(n) { return '<b class="' + VCL[n.verdict] + 'txt">' + fr1(n.note) + '</b>'; }
    h += '<p class="sr-si-note">Note de la série : ' + nt(a0) + ' → ' + nt(a1) + ' / 10</p>' + htmlFreins(m1, a1, L);
    h += '<p><b>' + n0 + ' → ' + n1 + '</b> statistiques dans le vert sur ' + av.length + '.<br>' + [tou.length ? pl(tou.length, 'carte') + ' à retoucher' : '', x.p.n ? pl(x.p.n, 'carte') + ' à créer' + (x.p.n < x.p.demandees ? ' au lieu de ' + x.p.demandees : '') : ''].filter(Boolean).join(', ') + '.</p>' + (x.p.n && x.p.n < x.p.demandees ? '<p class="sr-muted">Une même carte répond à plusieurs cases cochées à la fois.</p>' : '');
    h += change.length ? change.map(l).join('') : '<p class="sr-muted">Aucune statistique ne change de couleur.</p>';
    if (pareil.length) h += '<details class="sr-autres" data-sr-d="pareil"' + (S.ouverts.pareil ? ' open' : '') + '><summary>' + pl(pareil.length, 'statistique') + ' qui bouge' + (pareil.length > 1 ? 'nt' : '') + ' sans changer de couleur</summary>' + pareil.map(l).join('') + '</details>';
    if (x.p.n) h += '<ul class="sr-plan">' + x.p.groupes.map(function (g) { return '<li>' + esc(g.texte) + '</li>'; }).join('') + '</ul>' + boutonsCreer('si', x.p.n);
    return h + '</div>';
  }
  function specsDe(cle) {
    var o = stats(), L = gardees(solutions(o));
    if (cle === 'si') return projection(o, L).p.specs;
    if (cle === 'idee') { var i = idee(o); return i && i.liste.length ? [i.liste[i.n].spec] : []; }
    var s = L.filter(function (y) { return 's:' + y.id === cle; })[0];
    return s ? creer(o, o.P, [s]).specs : [];
  }

  // ---------- Mode expert : listes de cartes ----------
  function bandeau(N) {
    if (N < MIN_CARTES) return '<div class="sr-band doux">Attention, votre série fait moins de ' + MIN_CARTES + ' cartes, l’analyse est peu fiable.</div>';
    if (N < 60) return '<div class="sr-band warn">Série petite (' + N + ' cartes projet) : résultats indicatifs.</div>';
    return '';
  }
  function puceCarte(c) {
    var t = (c.tags || []).map(function (x) { return BADGE_FR[x] || x; }).join(', ') || 'sans badge';
    var sr = c.source === 'vue' ? ' <span class="sr-src" title="Image reconnue à l’œil (sans IA) : à vérifier en haut">🔎 image</span>' : c.source === 'image' ? ' <span class="sr-src" title="Image exportée par le site : lue exactement">🖼️ image</span>' : '';
    return '<div class="sr-carte"><b>' + (c.idCarte ? '<a href="#" class="sr-ouvrir" data-sr-ouvrir="' + esc(c.idCarte) + '" title="Ouvrir cette carte dans l’éditeur">' + esc(c.titre || c.fichier) + '</a>' : esc(c.titre || c.fichier)) + '</b>' + (codeDe(c) ? ' <span class="sr-muted">' + esc(codeDe(c)) + '</span>' : '') + sr +
      ' · ' + (c.cout !== null && c.cout !== undefined ? c.cout + ' M€' : 'sans coût') + ' · ' + esc(t) +
      (c.horsBareme && c.horsBareme.length && groupe(c) === 'projet' ? '<div class="sr-muted">Hors barème : ' + esc(c.horsBareme.join(', ')) + '</div>' : '') +
      (c.erreur ? '<div class="sr-muted">' + esc(c.fichier) + ' : ' + esc(c.erreur) + '</div>' : '') + '</div>';
  }
  function trier(L) {
    var k = S.tri;
    return L.slice().sort(function (a, b) {
      if (k === 'cout') return (b.cout || 0) - (a.cout || 0);
      if (k === 'badges') return badgesDe(b).length - badgesDe(a).length;
      return String(a.titre || a.fichier).localeCompare(String(b.titre || b.fichier), 'fr');
    });
  }
  // Fichiers chargés depuis l'accueil : pas de bande à filtrer, les cartes du filtre sont listées ici.
  function htmlConcernees(o) {
    if (S.dock || !S.filtres.length) return '';
    var l = trier(o.P.filter(passe));
    return '<div class="sr-bloc" id="sr-concernees"><div class="sr-h">' + pl(l.length, 'carte') + ' concernée' + (l.length > 1 ? 's' : '') + '</div><div class="sr-tri">' + pastilles().map(function (p) { return '<button type="button" class="sb-pastille" data-sr-f="' + esc(p.cle) + '" title="Retirer ce filtre">' + esc(p.nom) + ' ✕</button>'; }).join(' ') + ' <button type="button" class="btn btn-g sr-mini" id="sr-tout">Tout afficher</button></div><div class="sr-liste">' + (l.map(puceCarte).join('') || '<p class="sr-muted">Aucune carte.</p>') + '</div></div>';
  }
  function htmlListes(o) {
    function hors(l, a, b) { var x = l.filter(function (c) { return c.valeur !== null && (c.valeur < a || c.valeur > b); }); return x.length ? 'Hors de cette fourchette : ' + x.map(nomCarte).join(', ') + '.' : 'Tout est dans la fourchette.'; }
    var G = [[o.nonEval.filter(function (c) { return c.nonReconnus; }), 'Images à vérifier (élément non reconnu)', 'Choisis l’élément dans « 🔎 Images de cartes lues » (en haut), ou « ignorer ». Elles comptent déjà dans les badges, le coût et la couleur.'],
      [o.nonEval.filter(function (c) { return !c.nonReconnus; }), 'Non évaluées (élément absent du barème)', 'Donne une valeur à l’élément avec « Ma valeur » dans l’onglet Équilibrage de la carte. Elles comptent partout sauf dans la valeur au barème.'],
      [o.preludes, 'Préludes (comptés à part)', 'Valeur visée 23 M€ (de 18 à 28). ' + hors(o.preludes, 18, 28)], [o.corpos, 'Corporations (comptées à part)', 'Valeur visée autour de 68 M€ (de 57 à 74). ' + hors(o.corpos, 57, 74)],
      [o.illisibles, 'Fichiers illisibles', 'Rouvre la carte dans le site et refais « Export RAW » ou « Export image ».']].filter(function (g) { return g[0].length; });
    var toutes = trier(o.P);
    return '<h4 class="sr-titre">Listes de cartes</h4><div class="sr-tri">Trier par : ' + [['nom', 'nom'], ['cout', 'coût'], ['badges', 'nombre de badges']].map(function (t) { return '<button type="button" class="btn ' + (S.tri === t[0] ? 'btn-p' : 'btn-g') + ' sr-mini" data-sr-tri="' + t[0] + '">' + t[1] + '</button>'; }).join(' ') + '</div>' +
      G.map(function (g) { return '<div class="sr-bloc sr-grp"><b>' + g[1] + ' : ' + g[0].length + '</b><div class="sr-muted">' + esc(g[2]) + '</div>' + trier(g[0]).map(puceCarte).join('') + '</div>'; }).join('') +
      '<details class="sr-bloc sr-grp" data-sr-d="cartes"' + (S.ouverts.cartes ? ' open' : '') + '><summary><b>Toutes les cartes projet : ' + toutes.length + '</b></summary><div class="sr-liste">' + toutes.map(puceCarte).join('') + '</div></details>';
  }
  // ---------- La fenêtre : réglages en haut (gardés pendant qu'on déplace le curseur), puis tout le reste ----------
  function htmlTete(o) {
    var ex = expert(), h = [], assez = o.R && o.N;
    h.push('<div class="sr-top">' + (S.dock ? '<span>Série' + (autresSeries().length ? 's' : '') + ' <b>' + esc([S.dock.code].concat(autresSeries()).join(' + ')) + '</b>, ' + pl(o.N, 'carte') + '</span>' : '') +
      '<button class="btn ' + (S.dock ? 'btn-g' : 'btn-p') + '" type="button" id="sr-add" title="Un fichier fait par « Exporter l’Excel » (onglet Fichier). Il devient une extension à cocher : ta série lui est comparée, et ses cartes servent à repérer les doublons">Ajouter le fichier Excel</button>' + (!S.dock && S.cartes.length ? '<button class="btn btn-g" type="button" id="sr-vider">🗑 Tout retirer</button>' : '') +
      '<input type="file" id="sr-files" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" multiple style="display:none">' +
      (assez ? '<div class="sr-curseur"><label title="Écart accepté avec les cartes officielles. À gauche : très sévère, plus de cartes à corriger. À droite : large.">Tolérance <input type="range" id="sr-tol" min="' + TOL_MIN + '" max="' + TOL_MAX + '" step="1" value="' + tolPct() + '"><b id="sr-tol-v">' + tolPct() + ' %</b></label><div class="sr-paliers" aria-hidden="true">' + PALIERS.map(function (p) { return '<span style="left:' + p[2] + '%">' + p[1] + '</span>'; }).join('') + '</div></div><button type="button" class="as-btn alt' + (S.aide ? ' on' : '') + '" id="sr-aide-b" aria-pressed="' + S.aide + '">? Comprendre la tolérance</button>' : '') +
      (assez ? '<button type="button" class="as-btn alt tm-expert' + (ex ? ' on' : '') + '" id="sr-expert" aria-pressed="' + ex + '" title="' + (ex ? 'Revenir à l’essentiel' : 'Tous les détails : chiffres, « dont », PV, production, coût par badge, actions, tuiles, listes') + '">' + (ex ? 'Mode expert : activé' : 'Mode expert : désactivé') + '</button>' : '') + (S.dock ? '<button type="button" class="as-btn alt" id="sr-baisser" title="Abaisser l’analyse pour travailler sur tes cartes" aria-label="Abaisser l’analyse">▼</button>' : '') + (assez ? '<button type="button" class="sr-reprise" id="sr-reprise" title="Effacer les solutions refusées, les « ignorer », les coches et le filtre">Recommencer l’analyse</button>' : '') + '</div>' + (assez ? '<p id="sr-phrase"></p>' : ''));
    return h.join('');
  }
  // 444 et 445 : à quoi la série est comparée (ne colle pas en haut, pour laisser la place aux statistiques).
  function htmlBase(o) {
    var h = [], f = fourchetteOn(), l = lettres(), k = refUnique(), xl = XL() ? XL().fichiers() : [];
    // 552 et 685 : quelles séries du site analyser ; depuis la bande, la série ouverte est toujours cochée.
    function ici(x) { return S.dock && String(x.code).toUpperCase() === codeSerie(); }
    h.push('<div class="sr-top sr-base" id="sr-series"><span>Séries à analyser :</span>' + (S.series && S.series.length ? S.series.map(function (x) { return '<label><input type="checkbox" data-sr-serie="' + esc(x.code) + '"' + (ici(x) ? ' checked disabled title="C’est la série ouverte"' : S.choix[x.code] ? ' checked' : '') + '> ' + esc(x.nom && x.nom !== x.code ? x.nom + ' (' + x.code + ')' : x.code) + ' <span class="sr-muted">' + pl(x.n, 'carte') + '</span></label>'; }).join('') : '<span class="sr-muted">' + (S.series ? 'aucune série sur le site pour l’instant.' : 'lecture…') + '</span>') + '</div>');
    h.push('<div class="sr-top sr-base"><button type="button" class="as-btn alt' + (f ? ' on' : '') + '" id="sr-fourch" aria-pressed="' + f + '" title="' + (f ? 'Passer au mode strict : une seule référence, un seul trait blanc' : 'Comparer à une fourchette : ce que le jeu officiel autorise selon les extensions') + '">Fourchette : ' + (f ? 'oui' : 'non') + '</button>' +
      (f ? '<span>Extensions jouées dans la partie :</span>' + SOCLE.map(function (e) { return '<label title="' + e[2] + '"><input type="checkbox" data-sr-ext="' + e[0] + '"' + (l.indexOf(e[0]) < 0 ? ' checked' : '') + '> ' + e[1] + '</label>'; }).join('') + EXTENSIONS.map(function (e) { return '<label title="' + BULLE_EXT[e[0]] + '"><input type="checkbox" data-sr-ext="' + e[0] + '"' + (l.indexOf(e[0]) >= 0 ? ' checked' : '') + '> ' + e[1] + '</label>'; }).join('') + '<span class="sr-muted">Prélude toujours compté.' + (rienCoche() ? ' <b class="sr-warntxt">Coche au moins une extension.</b>' : /[A-Z]/.test(l) ? '' : ' Jeu de base seulement : valeur unique, très strict.') + (!rienCoche() && REF() && REF().n < 40 ? ' <b class="sr-warntxt">Il ne reste que ' + REF().n + ' cartes officielles : la comparaison ne veut plus dire grand-chose.</b>' : '') + '</span>'
        : '<label>Référence : <select id="sr-ref">' + Object.keys(REFS).map(function (x) { return '<option value="' + x + '"' + (k === x ? ' selected' : '') + '>' + REFS[x] + '</option>'; }).join('') + '</select></label>') +
      (xl.length ? '<span class="sr-xl"><span>Fichiers Excel :</span>' + xl.map(function (x) { return '<label title="Coché : tes séries sont aussi comparées à ces cartes, et le site prévient si une carte les refait"><input type="checkbox" data-sr-xl="' + esc(x.id) + '"' + (x.coche ? ' checked' : '') + '> ' + esc(x.nom) + ' <span class="sr-muted">' + pl(x.n, 'carte') + '</span></label><button type="button" class="sr-xl-x" data-sr-xlx="' + esc(x.id) + '" title="Retirer ce fichier du site (le fichier sur ton ordinateur ne change pas)" aria-label="Retirer ' + esc(x.nom) + '">✕</button>'; }).join('') + '</span>' : '') +
      (o.R && o.N ? '<button type="button" class="as-btn alt" id="sr-aide-fb" aria-pressed="false">? Comprendre la fourchette</button>' : '') + '</div>');
    if (!S.dock) h.push('<p class="sr-muted">Tout est calculé ici, gratuitement, sans IA. Tu peux aussi glisser un fichier Excel dans cette fenêtre. La carte en cours n’est pas touchée.</p>');
    h.push('<div class="sr-top sr-cherche"><label>Chercher une carte <input type="search" id="sr-cherche" value="' + esc(S.cherche) + '" placeholder="un mot du titre, de l’effet, un badge…" autocomplete="off" spellcheck="false"></label><span class="sr-muted">dans toutes tes séries du site et les fichiers Excel cochés</span></div><div id="sr-trouves"></div>');
    if (S.msg) h.push('<p class="sr-msg">' + esc(S.msg) + '</p>');
    return h.join('');
  }
  function htmlSuite(o) {
    S.bandeau = null;
    if (!S.cartes.length) return '<div class="sr-vide">Coche une ou plusieurs séries en haut (« Séries à analyser »).</div>';
    if (rienCoche()) return '<div class="sr-vide">Coche au moins une extension dans la ligne « Extensions jouées dans la partie » : sans elle, il n’y a rien à quoi comparer ta série.</div>';
    if (!o.R) return '<p class="sr-badtxt">Référence officielle absente (fichier equilibrage/reference-serie.js).</p>';
    var autres = [o.preludes.length ? pl(o.preludes.length, 'prélude') : '', o.corpos.length ? pl(o.corpos.length, 'corporation') : '', o.illisibles.length ? pl(o.illisibles.length, 'fichier') + ' illisible' + (o.illisibles.length > 1 ? 's' : '') : ''].filter(Boolean).join(', ');
    var h = [bandeau(o.N), S.dock && !autres ? '' : '<p class="sr-muted">' + pl(o.N, 'carte') + ' projet dans les statistiques' + (autres ? ' ; à part : ' + autres : '') + '.</p>', htmlImages()];
    FILTRES = {};
    if (!o.N) return h.slice(1).join('') + '<p>Aucune carte projet à analyser pour l’instant.</p>' + htmlListes(o);
    // Toutes les statistiques (note, risques, filtres), puis celles du mode choisi. Un filtre posé en Mode expert reste valable en Mode normal.
    var rg = reglages(), ex = expert(), M = K().mesures(o.P, o.R, rg), tous = M; if (!ex) { rg.simple = false; tous = K().mesures(o.P, o.R, rg); }
    S.M = tous; stats0 = o; tous.forEach(function (m) { filtreDe(m.id, nomFiltre(m), dedans(m)); });
    var tout = S.tout = solutions(o), L = S.solus = gardees(tout); K().accepter(tous, acceptes()); preparerBandeau(o, tous); var jauges = htmlJauges(o, M, tout, ex), sol = htmlSolutions(o, L, tout), resume = htmlResume(o, M, L, tous, ex);
    S.filtres = S.filtres.filter(function (k) { return FILTRES[k]; });   // solution terminée : son filtre s'en va
    h.push(resume, '<div id="sr-doublons"></div>', htmlConcernees(o), jauges, sol, ex ? htmlListes(o) : '');
    return h.join('');
  }
  function rendre(garderTete) {
    bati();
    S.vals = {};
    var o = stats(), b = $('sr-body'), m = b.closest('.modal'), y = m ? m.scrollTop : 0; S.N = o.N;
    if (!$('sr-tete')) b.innerHTML = '<div id="sr-haut"><div id="sr-note"></div><div id="sr-tete"></div></div><div id="sr-aide"></div><div id="sr-base"></div><div id="sr-aide-f"></div><div id="sr-suite"></div>';
    S.M = null; var av = S.filtres.length;
    var suite = htmlSuite(o); if (S.filtres.length !== av && o.R && o.N) suite = htmlSuite(o);
    if (garderTete !== true) { $('sr-tete').innerHTML = htmlTete(o); $('sr-base').innerHTML = htmlBase(o); brancherTete(); }
    $('sr-suite').innerHTML = suite; majAide(garderTete !== true); majBandeau();
    brancher(); majDoublons(); if (garderTete !== true && S.cherche) chercher();
    if (m) m.scrollTop = y;
    majRetour(); S.derniers = S.vals;
  }
  var _tolT = null;
  // Point 533 : doublons de la série, contre les fichiers Excel cochés et entre ses propres cartes. Lus à part : l'analyse s'affiche sans attendre.
  var _dblT = 0;
  function majDoublons() {
    var z = $('sr-doublons'), ids = S.cartes.filter(function (c) { return c.idCarte; }).map(function (c) { return c.idCarte; }), n = ++_dblT; if (!z || !ids.length || !XL()) return;
    if (S.dbl) z.innerHTML = S.dbl;
    XL().doublonsDeSerie(ids).then(function (l) {
      if (n !== _dblT || !(z = $('sr-doublons'))) return;
      S.dbl = !l.length ? '' : '<div class="sr-bloc"><div class="sr-h">Doublons à vérifier : ' + pl(l.length, 'carte') + '</div>' + l.map(function (x) { return '<div class="sr-carte"><b><a href="#" data-sr-ouvrir="' + esc(x.c.id) + '" title="Ouvrir cette carte dans l’éditeur">' + esc(x.c.titre || 'carte sans titre') + '</a></b> <span class="sr-muted">' + esc(x.ou) + '</span>' + x.l.slice(0, 3).map(function (d) { return XL().htmlDoublon(d, x.c.id); }).join('') + '</div>'; }).join('') + '</div>';
      z.innerHTML = S.dbl; ouvrables(z);
    }).catch(function (e) { console.warn('[TM]', e); });
  }
  function ouvrables(z) { z.querySelectorAll('[data-sr-ouvrir]').forEach(function (el) { el.onclick = function (ev) { ev.preventDefault(); ouvrirCarteSerie(el.getAttribute('data-sr-ouvrir')); }; }); }
  // Recherche par mots, dans toutes les séries.
  var _chT = null, _chN = 0, MAX_TROUVES = 60;
  function chercher() {
    var z = $('sr-trouves'), n = ++_chN; if (!z || !XL()) return;
    if (!S.cherche.trim()) { z.innerHTML = ''; return; }
    if (!z.innerHTML) z.innerHTML = '<p class="sr-muted">Recherche…</p>';
    XL().chercher(S.cherche).then(function (l) {
      if (n !== _chN || !(z = $('sr-trouves'))) return;
      z.innerHTML = '<div class="sr-bloc"><div class="sr-h">' + (l.length ? l.length + (l.length > 1 ? ' cartes trouvées' : ' carte trouvée') + (l.length > MAX_TROUVES ? ', les ' + MAX_TROUVES + ' premières' : '') : 'Aucune carte trouvée') + '</div><div class="sr-liste">' + l.slice(0, MAX_TROUVES).map(function (x) {
        var c = x.c, t = [c.effets, c.description].filter(Boolean).join(' ').replace(/\s+/g, ' ');
        return '<div class="sr-carte"><b>' + (x.site ? '<a href="#" data-sr-ouvrir="' + esc(c.id) + '" title="Ouvrir cette carte dans l’éditeur">' + esc(c.titre || 'carte sans titre') + '</a>' : XL().lien(x.o, c.titre)) + '</b> <span class="sr-muted">' + esc([c.num, x.site ? '' : x.o.f.nom].filter(Boolean).join(', ')) + '</span> · ' + (c.cout !== null && c.cout !== undefined ? esc(c.cout) + ' M€' : 'sans coût') + ' · ' + esc(c.badges || 'sans badge') + (t ? '<div class="sr-muted">' + esc(t.length > 180 ? t.slice(0, 180) + '…' : t) + '</div>' : '') + '</div>';
      }).join('') + '</div></div>';
      ouvrables(z);
    }).catch(function (e) { console.warn('[TM]', e); });
  }
  // 552 : séries du site (code, nom, nombre de cartes) et cartes des séries cochées.
  function lireSeries() {
    if (!window.TMCartes || !window.TMSeries) return Promise.resolve();
    return TMCartes.series().then(function (l) { return Promise.all(l.map(function (x) { return TMSeries.cartesDeLaSerie(x.code).then(function (c) { return { code: x.code, nom: x.nom || '', cree: x.cree || 0, ids: c.filter(function (y) { return !y.attente; }).map(function (y) { return y.id; }) }; }); })); })
      .then(function (l) { S.series = l.map(function (x) { x.n = x.ids.length; return x; }).filter(function (x) { return x.n; }).sort(function (a, b) { return a.cree - b.cree; }); });
  }
  // Point 685 : codes des autres séries cochées, quand l'analyse est ouverte depuis la bande d'une série.
  function autresSeries() { return !S.dock ? [] : (S.series || []).filter(function (x) { return S.choix[x.code] && String(x.code).toUpperCase() !== codeSerie(); }).map(function (x) { return x.code; }); }
  function choisirSerie(code, oui) {
    S.choix[code] = !!oui; S.filtres = []; S.coches = {}; S.avant = null; S.dbl = '';
    var n = S.tour = (S.tour || 0) + 1, veut = {}, deja = {};
    (S.series || []).forEach(function (x) { if (S.choix[x.code]) x.ids.forEach(function (i) { veut[i] = 1; }); }); var dock = S.dock; if (dock) dock.ids.forEach(function (i) { veut[i] = 1; });
    S.cartes = S.cartes.filter(function (c) { return !c.idCarte || veut[c.idCarte]; }); S.cartes.forEach(function (c) { deja[c.idCarte] = 1; });
    var ids = Object.keys(veut).filter(function (i) { return !deja[i]; });
    if (!ids.length) { S.msg = ''; rendre(); return Promise.resolve(); }
    S.msg = 'Lecture de ' + pl(ids.length, 'carte') + '…'; rendre();
    return lireCartesSerie(ids).then(function (l) { if (n !== S.tour || S.dock !== dock) return null; l.forEach(function (x) { S.modifs[x.id] = x.modifie; }); return charger(l, true); }).then(function () { if (n !== S.tour || S.dock !== dock) return; S.msg = ''; rendre(); });
  }
  function ajouterExcel(f) { return XL().ajouter(f).then(function (n) { if (n && TMErgo.toast) TMErgo.toast(n > 1 ? n + ' fichiers Excel ajoutés.' : 'Fichier Excel ajouté : il est coché.'); }); }
  document.addEventListener('tm-excel', function () { S.avant = null; S.dbl = ''; if (ouverte()) rendre(); });
  function brancherTete() {
    function change() { S.avant = null; rendre(); }
    if ($('sr-ref')) $('sr-ref').onchange = function () { setRefUnique(this.value); change(); };
    $('sr-fourch').onclick = function () { setFourchette(!fourchetteOn()); change(); };
    document.querySelectorAll('#sr-base [data-sr-ext]').forEach(function (e) { e.onchange = function () { cocherExtension(e.getAttribute('data-sr-ext'), e.checked); change(); }; });
    if ($('sr-aide-fb')) $('sr-aide-fb').onclick = function () { S.aideF = !S.aideF; majAide(); };
    if ($('sr-add')) $('sr-add').onclick = function () { $('sr-files').click(); };
    $('sr-files').onchange = function () { ajouterExcel(this.files).then(function () { $('sr-files') && ($('sr-files').value = ''); }); };
    document.querySelectorAll('#sr-series [data-sr-serie]').forEach(function (e) { e.onchange = function () { choisirSerie(e.getAttribute('data-sr-serie'), e.checked); }; });
    document.querySelectorAll('#sr-base [data-sr-xl]').forEach(function (e) { e.onchange = function () { XL().cocher(e.getAttribute('data-sr-xl'), e.checked); }; });
    document.querySelectorAll('#sr-base [data-sr-xlx]').forEach(function (e) { e.onclick = function () { XL().retirer(e.getAttribute('data-sr-xlx')); }; });
    if ($('sr-cherche')) { $('sr-cherche').oninput = function () { S.cherche = this.value; clearTimeout(_chT); _chT = setTimeout(chercher, 180); }; $('sr-cherche').onkeydown = function (e) { e.stopPropagation(); }; }
    if ($('sr-vider')) $('sr-vider').onclick = function () { S.choix = {}; S.dbl = ''; S.cartes = []; S.filtres = []; S.coches = {}; S.msg = ''; rendre(); };
    if ($('sr-expert')) $('sr-expert').onclick = function () { setExpert(!expert()); rendre(); };
    if ($('sr-baisser')) $('sr-baisser').onclick = abaisser;
    if ($('sr-reprise')) $('sr-reprise').onclick = recommencer;
    if ($('sr-aide-b')) $('sr-aide-b').onclick = function () { S.aide = !S.aide; majAide(); };
    if ($('sr-tol')) $('sr-tol').oninput = function () { S.tol = Number(this.value); lsSet(LS_TOL, String(this.value)); $('sr-tol-v').textContent = this.value + ' %'; majAide(false); clearTimeout(_tolT); _tolT = setTimeout(function () { S.avant = null; rendre(true); }, 120); };
  }
  function brancher() {
    var b = $('sr-suite');
    function tous(sel, fn) { b.querySelectorAll(sel).forEach(fn); }
    tous('[data-sr-f]', function (el) { el.onclick = function () { basculerFiltre(el.getAttribute('data-sr-f')); }; });
    tous('[data-sr-tri]', function (el) { el.onclick = function () { S.tri = el.getAttribute('data-sr-tri'); rendre(); }; });
    tous('[data-sr-ign]', function (el) { el.onchange = function () { ignorer(el.getAttribute('data-sr-ign'), el.checked); rendre(); }; });
    tous('[data-sr-coche]', function (el) { el.onchange = function () { S.coches[el.getAttribute('data-sr-coche')] = el.checked; rendre(); }; });
    tous('[data-sr-non]', function (el) { el.onclick = function () { ecarter(el.getAttribute('data-sr-non'), true); rendre(); }; });
    tous('[data-sr-oui]', function (el) { el.onclick = function () { ecarter(el.getAttribute('data-sr-oui'), false); rendre(); }; });
    tous('[data-sr-aussi]', function (el) { el.onclick = function () { S.coches[el.getAttribute('data-sr-aussi')] = true; rendre(); }; });
    tous('[data-sr-accepte]', function (el) { el.onclick = function () { accepterStat(el.getAttribute('data-sr-accepte'), Number(el.getAttribute('data-e'))); rendre(); }; });
    tous('[data-sr-va]', function (el) { el.onclick = function () { var x = b.querySelector('[data-sr-s="' + el.getAttribute('data-sr-va') + '"]'); if (x) { var dt = x.closest('details'); if (dt) dt.open = true; x.scrollIntoView({ block: 'center' }); x.classList.add('vu'); setTimeout(function () { x.classList.remove('vu'); }, 1600); } }; });
    tous('[data-sr-d]', function (el) { el.ontoggle = function () { var d = el.getAttribute('data-sr-d'), avant = !!S.ouverts[d]; S.ouverts[d] = el.open; if (el.open && !avant && /^c:/.test(d)) rendre(); }; });   // c: = liste écrite à l'ouverture
    tous('[data-sr-hors]', function (el) { el.onclick = function () { exclure(Number(el.getAttribute('data-sr-hors')), el.getAttribute('data-sr-stat'), true); }; });
    tous('[data-sr-rec]', function (el) { el.onclick = function () { exclure(Number(el.getAttribute('data-sr-rec')), el.getAttribute('data-sr-stat'), false); }; });
    if ($('sr-tout')) $('sr-tout').onclick = function () { S.filtres = []; rendre(); };
    tous('[data-sr-c]', function (el) { el.onchange = function () { corriger(el); }; });
    if ($('sr-icones')) $('sr-icones').onclick = function () { lsSet(LS_TEXTE, enIcones() ? '1' : '0'); rendre(); };
    if ($('sr-simple')) $('sr-simple').onclick = function () { lsSet(LS_SIMPLE, simplifiee() ? '0' : '1'); rendre(); };
    if ($('sr-cocher')) $('sr-cocher').onclick = function () { var l = S.solus.filter(function (s) { return s.type === 'creer'; }), oui = !l.every(function (s) { return S.coches[s.id]; }); l.forEach(function (s) { S.coches[s.id] = oui; }); rendre(); };
    if ($('sr-idee')) $('sr-idee').onclick = function () { if (S.idee) return autreIdee(); S.idee = {}; rendre(); };
    if ($('sr-autre')) $('sr-autre').onclick = autreIdee;
    tous('[data-sr-ouvrir]', function (el) { el.onclick = function (ev) { ev.preventDefault(); ouvrirCarteSerie(el.getAttribute('data-sr-ouvrir')); }; });
    tous('[data-sr-prep]', function (el) { el.onclick = function () { preparer({ specs: specsDe(el.getAttribute('data-sr-prep')) }); }; });
    tous('[data-sr-gen]', function (el) { el.onclick = function () { var l = specsDe(el.getAttribute('data-sr-gen')); if (l.length && S.dock && window.TMSerieGen) TMSerieGen.creer(S.dock.code, l); }; });
    filtrerBande();
  }
  // ---------- Point 178 : images de cartes lues, corrigeables à la main (sans bloquer l'analyse) ----------
  var PV_CHOIX = [['', 'aucun'], ['VPs/1', '1 PV'], ['VPs/2', '2 PV'], ['VPs/3', '3 PV'], ['VPs/4', '4 PV'], ['VPs/5', '5 PV'], ['VPs/1_for', '1 PV par…'], ['VPs/2_for', '2 PV par…'], ['VPs/n_for', 'n PV par…']];
  var RUBRIQUES = [['resources', 'Ressources'], ['tiles', 'Tuiles'], ['globalparameters', 'Paramètres globaux'], ['tags', 'Badges'], ['misc', 'Divers'], ['parties', 'Partis']];
  function nomEl(cle) { var i = window.Catalogue ? Catalogue.numero(cle) : -1, b = i >= 0 ? blockList[i] : null; return b ? (b.fr || b.text || b.src) : cle; }
  var _optsTous = null;
  function optionsTous() {
    if (_optsTous) return _optsTous;
    return (_optsTous = RUBRIQUES.map(function (r) {
      return '<optgroup label="' + esc(r[1]) + '">' + blockList.filter(function (b) { return b.putUnder === r[0] && !b.hidden && !(b.text && /otherbg/.test(b.text)); })
        .map(function (b) { var k = b.putUnder + '/' + b.src; return '<option value="' + esc(k) + '">' + esc(b.fr || b.text || b.src) + '</option>'; }).join('') + '</optgroup>';
    }).join(''));
  }
  function sel(attrs, choix, val) { return '<select ' + attrs + '>' + choix.map(function (c) { return '<option value="' + esc(c[0]) + '"' + (String(c[0]) === String(val) ? ' selected' : '') + '>' + esc(c[1]) + '</option>'; }).join('') + '</select>'; }
  function htmlImages() {
    var exactes = S.cartes.filter(function (c) { return c.source === 'image'; }), vues = S.cartes.filter(function (c) { return c.source === 'vue'; });
    if (!exactes.length && !vues.length) return '';
    var nk = vues.filter(function (c) { return c.nonReconnus; }).length;
    var h = ['<details class="sr-imgs"' + (vues.length && (nk || vues.length <= 12) ? ' open' : '') + '><summary>🔎 Images de cartes lues : ' +
      (exactes.length ? exactes.length + ' exacte' + (exactes.length > 1 ? 's' : '') + ' (exportée' + (exactes.length > 1 ? 's' : '') + ' par le site)' : '') + (exactes.length && vues.length ? ', ' : '') +
      (vues.length ? vues.length + ' reconnue' + (vues.length > 1 ? 's' : '') + ' à l’œil (sans IA)' + (nk ? ', dont <span class="sr-badtxt">' + nk + ' avec des éléments non reconnus</span>' : '') : '') + '</summary>'];
    h.push('<p class="sr-muted">Une image exportée par le site (« 🖼️ Export image ») contient les calques de la carte : elle est lue exactement. Les autres images sont reconnues pixel par pixel : vérifie et corrige ici (type, coût, badges, PV, éléments). Chaque correction recalcule tout ; rien ne bloque l’analyse.</p>');
    if (exactes.length) h.push('<div class="sr-muted">🖼️ Lues exactement : ' + exactes.map(function (c) { return esc(c.titre || c.fichier); }).join(', ') + '</div>');
    vues.forEach(function (c) {
      var i = S.cartes.indexOf(c), r = c.reco, k = c.corr || {}, hz = r.modele === 'prelude' || r.modele === 'corporation';
      var mod = k.modele || r.modele, types = blockList.filter(function (b) { return b.putUnder === 'templates' && hz === /prelude|corporation/.test(b.src); }).map(function (b) { return [b.src, b.fr || b.src]; });
      var tags = k.tags || r.tags.map(function (t) { return t.cle; }), tagsC = [['', '—']].concat(blockList.filter(function (b) { return b.putUnder === 'tags' && b.src !== 'no_tag' && !b.hidden && !(b.text && /otherbg/.test(b.text)); }).map(function (b) { return ['tags/' + b.src, b.fr || b.src]; }));
      var cout = k.cout !== undefined ? k.cout : r.cout, pv = k.pv !== undefined ? k.pv : r.pv ? r.pv.cle || '' : '';
      var douteux = [];
      if (!hz && r.cout !== null && !r.coutSur) douteux.push('coût');
      if (r.tags.some(function (t) { return !t.sur; })) douteux.push('badges');
      if (r.pv && !r.pv.sur) douteux.push('PV');
      h.push('<div class="sr-img' + (c.nonReconnus ? ' ko' : '') + '" data-sr-i="' + i + '"><div class="sr-imgh"><b>' + esc(c.titre || c.fichier) + '</b> <span class="sr-muted">' + esc(c.fichier) + '</span>' +
        (c.nonReconnus ? ' <span class="sr-badtxt">❓ ' + c.nonReconnus + ' élément' + (c.nonReconnus > 1 ? 's' : '') + ' non reconnu' + (c.nonReconnus > 1 ? 's' : '') + '</span>' : ' <span class="sr-oktxt">✔ tout est reconnu</span>') +
        (douteux.length ? ' <span class="sr-warntxt">≈ à vérifier : ' + douteux.join(', ') + '</span>' : '') + '</div>');
      h.push('<div class="sr-imgf"><label>Type ' + sel('data-sr-c="modele"', types, mod) + '</label>' +
        (hz ? '' : '<label>Coût <input type="text" class="sr-cout" data-sr-c="cout" value="' + esc(cout === null || cout === undefined ? '' : cout) + '" placeholder="—"></label>') +
        '<label>Badges ' + [0, 1, 2].map(function (j) { return sel('data-sr-c="tag" data-sr-k="' + j + '"', tagsC, tags[j] || ''); }).join(' ') + '</label>' +
        (hz ? '' : '<label>PV ' + sel('data-sr-c="pv"', PV_CHOIX, pv) + '</label>') +
        (r.req ? '<label>Prérequis ' + sel('data-sr-c="req"', [['garder', (r.req.cle === 'requisites/max_big' ? 'maximum' : 'minimum') + (r.req.icone ? ' : ' + nomEl(r.req.icone.cle) : '')], ['', 'aucun']], k.req === '' ? '' : 'garder') + '</label>' : '') + '</div>');
      if (r.elements.length) {
        h.push('<div class="sr-chips">' + r.elements.map(function (e, j) {
          var v = k.el && k.el[j] !== undefined ? k.el[j] : e.ok ? e.cle : '?', inconnu = v === '?';
          var opts = (inconnu ? '<option value="?" selected>❓ non reconnu : choisir</option>' : '') + '<option value=""' + (v === '' ? ' selected' : '') + '>— ignorer —</option>';
          var vus = {}; [e.cle].concat(e.alts || []).forEach(function (a) { if (a && !vus[a]) { vus[a] = 1; opts += '<option value="' + esc(a) + '"' + (a === v ? ' selected' : '') + '>' + esc(nomEl(a)) + (a === e.cle && !e.ok ? ' (le plus proche)' : '') + '</option>'; } });
          if (v && v !== '?' && !vus[v]) opts += '<option value="' + esc(v) + '" selected>' + esc(nomEl(v)) + '</option>';
          opts += '<optgroup label="Tous les éléments">' + optionsTous().replace(/<\/?optgroup[^>]*>/g, '') + '</optgroup>';
          return '<span class="sr-chip' + (inconnu ? ' ko' : '') + '">' + (e.apercu ? '<img src="' + e.apercu + '" alt="">' : '') +
            (e.n && e.n !== 1 ? '<span class="sr-n">×' + esc(e.n) + '</span>' : '') + (e.neg ? '<span class="sr-n">−</span>' : '') + (e.boite !== undefined ? '<span class="sr-n" title="dans une boîte de production">prod.</span>' : '') +
            '<select data-sr-c="el" data-sr-k="' + j + '">' + opts + '</select></span>';
        }).join('') + '</div>');
      } else if (r.modele === 'corporation') h.push('<div class="sr-muted">Corporation : seuls le type et les badges sont lus sur une image.</div>');
      h.push('</div>');
    });
    h.push('</details>');
    return h.join('');
  }
  function corriger(el) {
    var box = el.closest('[data-sr-i]'); if (!box) return;
    var rec = S.cartes[Number(box.getAttribute('data-sr-i'))]; if (!rec || !rec.reco) return;
    var k = rec.corr || (rec.corr = {}), quoi = el.getAttribute('data-sr-c'), j = Number(el.getAttribute('data-sr-k')), v = el.value;
    if (quoi === 'modele') k.modele = v;
    else if (quoi === 'cout') { v = String(v).trim().toUpperCase(); k.cout = v === '' ? null : v === 'X' ? 'X' : /^\d+$/.test(v) ? String(Number(v)) : (rec.reco.cout); }
    else if (quoi === 'tag') { var t = (k.tags || rec.reco.tags.map(function (x) { return x.cle; })).slice(); while (t.length < 3) t.push(''); t[j] = v; k.tags = t.filter(function (x) { return !!x; }); }
    else if (quoi === 'pv') k.pv = v;
    else if (quoi === 'req') { if (v === '') k.req = ''; else delete k.req; }
    else if (quoi === 'el') { k.el = k.el || {}; if (v === '?') delete k.el[j]; else k.el[j] = v; }
    recalculer(rec); rendre();
  }
  // ---------- Points 106, 107, 109 et 111 (habillage 6) : planificateur des cartes à créer ----------
  // À partir des cartes déjà là (évaluées), choisit pour chaque nouvelle carte ce qui manque le plus par rapport aux cartes
  // officielles : couleur, nombre de badges, badges, tranche de coût, prérequis, PV, production. Une carte à la fois, en
  // tenant compte des précédentes : l'ensemble suit les ratios officiels et n'aggrave jamais un écart.
  // force (facultatif) : { badges: [...], cout, couleur } imposés par une solution (le reste est choisi tout seul).
  var COUT_TRANCHE = [6, 14, 24, 33], COUL_TYPE = { vert: 'green', bleu: 'blue', rouge: 'red' };
  function planifier(evals, n, force) {
    var R = REF() || (window.TM_REFERENCE_SERIE || {}).bp; if (!R) return [];
    var RB = R.badges, P = (evals || []).filter(function (c) { return groupe(c) === 'projet'; });
    var cnt = { coul: {}, nb: [0, 0, 0, 0], badge: {}, tranche: [0, 0, 0, 0], req: 0, pv: 0, prod: 0 }, N = 0;
    function compter(c) {
      var k = c.couleur || KIND_COUL[c.kind]; if (k) cnt.coul[k] = (cnt.coul[k] || 0) + 1;
      var b = (c.badges || badgesDe(c)).filter(function (t) { return t !== 'wild'; }); cnt.nb[Math.min(3, b.length)]++;
      b.forEach(function (t) { cnt.badge[t] = (cnt.badge[t] || 0) + 1; });
      var co = c.cout; if (typeof co === 'number') cnt.tranche[co <= 9 ? 0 : co <= 19 ? 1 : co <= 29 ? 2 : 3]++;
      if (c.req) cnt.req++; if (c.pvK || c.pv) cnt.pv++; if ((c.f && c.f.production) || c.prod) cnt.prod++;
      N++;
    }
    P.forEach(compter);
    function manque(pct, c) { return pct / 100 * (N + 1) - c; }
    function meilleur(l) { return l.slice().sort(function (a, b) { return b[1] - a[1]; })[0][0]; }
    var possibles = BADGES.map(function (b) { return b[0]; }).filter(function (b) { return b !== 'none' && b !== 'event' && (b !== 'venus' || avecVenus()); });
    var out = [];
    for (var i = 0; i < n; i++) {
      var f = force || {};
      var couleur = f.couleur || meilleur(COUL.map(function (k) { return [k[0], manque(R.couleur[k[0]] || 0, cnt.coul[k[0]] || 0)]; }));
      var badges = (f.badges || []).filter(function (t) { return t !== 'none'; }).slice();
      if (couleur === 'rouge' && badges.indexOf('event') < 0) badges.unshift('event');
      if (couleur !== 'rouge') badges = badges.filter(function (t) { return t !== 'event'; });
      var nb = f.badges && f.badges.length ? badges.length : meilleur([0, 1, 2, 3].map(function (j) { return [j, manque(R.badgesParCarte[j] || 0, cnt.nb[j])]; }));
      if (couleur === 'rouge' && nb < 1) nb = 1;
      var cands = possibles.filter(function (t) { return badges.indexOf(t) < 0; }).map(function (t) { return [t, manque(pc(RB[t] || 0, RB.n), cnt.badge[t] || 0)]; }).sort(function (a, b) { return b[1] - a[1]; });
      while (badges.length < nb && cands.length) badges.push(cands.shift()[0]);
      var tr = meilleur([0, 1, 2, 3].map(function (j) { return [j, manque(R.cout.tranches[j] || 0, cnt.tranche[j])]; }));
      var cout = typeof f.cout === 'number' ? f.cout : COUT_TRANCHE[tr];
      var req = manque(R.prerequis.pct, cnt.req) > 0.5 ? meilleur(['parametre', 'badges', 'maximum', 'tuiles'].map(function (t) { return [t, R.prerequis.types[t] || 0]; })) : '';
      var pv = couleur !== 'rouge' && manque(R.pv.pct, cnt.pv) > 0.5;
      var prod = couleur !== 'rouge' && manque((R.profil || {}).production || 0, cnt.prod) > 0.5;
      var spec = { couleur: couleur, type: COUL_TYPE[couleur], badges: badges, cout: cout, req: req, reqNom: req ? REQ_FR[req] : '', pv: pv, prod: prod };
      out.push(spec); compter(spec);
    }
    return out;
  }
  // Évaluation des cartes de « Mes cartes » (ids), sans toucher à l'analyse ouverte (pour le générateur de série).
  function evaluerIds(ids) {
    return lireCartesSerie(ids || []).then(function (L) {
      return L.map(function (fi) { try { var cv = convertir(fi.couches); return evaluerSur(cv.couches); } catch (e) { console.warn('[TM]', e); return null; } }).filter(Boolean);
    });
  }

  // ---------- Point 378 : un changement sur une carte créée par l'analyse éloigne-t-il la série des cartes officielles ? ----------
  var LUES = {};   // évaluation gardée de chaque carte, refaite seulement si la carte change
  function evaluerCarte(rec) { try { return evaluerSur(convertir(JSON.parse(rec.json)).couches); } catch (e) { console.warn('[TM]', e); return null; } }
  function evaluerAutres(code, id) {
    return TMSeries.cartesDeLaSerie(code).then(function (l) {
      l = l.filter(function (c) { return !c.attente && c.json && c.id !== id; }); var i = 0, out = [];
      return new Promise(function (ok) {
        (function lot() {
          for (var f = Math.min(l.length, i + 12); i < f; i++) { var c = l[i], v = LUES[c.id]; if (!v || v.modifie !== c.modifie) v = LUES[c.id] = { modifie: c.modifie, ev: evaluerCarte(c) }; if (v.ev && groupe(v.ev) === 'projet') out.push(v.ev); }
          if (i < l.length) setTimeout(lot, 0); else ok(out);   // par petits paquets : l'éditeur reste fluide
        })();
      });
    });
  }
  // → [{ id, nom, trop }] : statistiques suivies, hors du vert, que la carte « apres » éloigne davantage que la carte « avant ».
  // Les moyennes de coût n'alertent jamais : les cartes sont supposées équilibrées.
  function aggrave(code, id, avant, apres) {
    var R = REF(); if (!R || !avant || !apres || groupe(avant) !== 'projet' || groupe(apres) !== 'projet') return Promise.resolve([]);
    return evaluerAutres(code, id).then(function (P) {
      if (P.length + 1 < (window.TM_TEST_MIN_SERIE || MIN_CARTES)) return [];
      var rg = reglages(); var a = K().parId(K().mesures(P.concat([avant]), R, rg));
      return K().mesures(P.concat([apres]), R, rg).filter(function (m) { var x = a[m.id]; return !m.ignoree && !m.moyenne && m.verdict !== 'ok' && (x ? Math.abs(m.cnt - x.cnt) > 1e-9 && Math.abs(m.ecart) > Math.abs(x.ecart) + 1e-9 : m.ecart > 0); })
        .sort(function (x, y) { return Math.abs(y.ecart) / y.tol.vert - Math.abs(x.ecart) / x.tol.vert; }).map(function (m) { return { id: m.id, nom: nomSeul(m), trop: m.ecart > 0 }; });
    });
  }

  // ---------- Points 77 et 344 : analyse de la série en cours, en grand SOUS la bande (qui reste visible et cliquable) ----------
  function lireCartesSerie(ids) {
    return Promise.all(ids.map(function (id) { return TMCartes.lire(id); })).then(function (recs) {
      return recs.filter(function (r) { return r && !r.attente && r.json; }).map(function (r) {
        var nom = window.TMNum ? TMNum.nomPour('RAW', r.serie, r.num, r.titre) + '.png' : (r.titre || r.id);
        return { name: nom, couches: JSON.parse(r.json), id: r.id, modifie: r.modifie || 0 };
      });
    });
  }
  function placerDock() {
    var o = $('serie-overlay'); if (!o || !S.dock) return;
    var z = $('serie-zone'), r = z ? z.getBoundingClientRect() : null;
    o.style.top = Math.max(0, Math.round(r ? r.bottom : 0)) + 'px';
  }
  function ouvrirDansBande(code, ids) {
    bati(); reduire(false);
    if (!S.dock || codeSerie() !== String(code).toUpperCase()) { S.filtres = []; S.choix = {}; }   // même série : le filtre en cours et les séries ajoutées restent (368, 685)
    S.ferme = false; S.dock = { code: code, ids: ids.slice() }; S.cartes = []; S.coches = {}; S.modifs = {}; S.msg = ''; S.avant = null; S.dbl = '';
    var o = $('serie-overlay'); o.classList.add('sr-dock'); o.classList.remove('hidden'); placerDock();
    var dock = S.dock;
    return lireCartesSerie(ids).then(function (l) { l.forEach(function (x) { S.modifs[x.id] = x.modifie; }); return charger(l, true); }).then(function () {
      return lireSeries().then(function () { if (S.dock !== dock) return; var a = autresSeries(); if (a.length) return choisirSerie(a[0], true); if (ouverte()) rendre(); }).catch(function (e) { console.warn('[TM]', e); });
    });
  }
  // 368 : fermer la fenêtre garde le filtre de la bande (et sa mise à jour en direct) ; il se retire dans le bandeau de la bande.
  function fermerDock(tout) {
    var o = $('serie-overlay'); if (o) { o.classList.remove('sr-dock'); o.style.top = ''; }
    reduire(false);
    if (tout !== true && S.dock && S.filtres.length) { S.ferme = true; S.avant = null; return; }
    oublier();
  }
  function oublier() {
    S.ferme = false; S.dock = null; S.avant = null; S.filtres = [];
    if (window.TMSeries && TMSeries.filtrer) TMSeries.filtrer(null);
  }
  // Une carte ouverte depuis l'analyse ou la bande : la fenêtre se range pour laisser l'éditeur, le filtre reste, un bouton la ramène.
  // 456 à 458 : un petit onglet ▲ en bas de l'écran, avec le nombre de cartes du filtre en cours s'il y en a un.
  function majRetour() {
    var b = $('sr-retour'); if (!b) return;
    b.innerHTML = (S.dock ? '▲' : '▲ Retour à l’analyse') + (S.dock && S.filtres.length ? '<small>' + pl(S.cartes.filter(function (c) { return c.idCarte && groupe(c) === 'projet' && passe(c); }).length, 'carte') + '</small>' : '');
  }
  // Point 683 : analyse ouverte depuis l'accueil : un bouton « Retour à l'analyse » ramène au même endroit, cartes changées relues.
  function reduire(oui) {
    S.reduit = !!oui;
    var b = $('sr-retour'), mo = $('serie-overlay') && $('serie-overlay').querySelector('.modal');
    if (!S.reduit) { if (b) b.remove(); return; }
    S.y = mo ? mo.scrollTop : 0;
    $('serie-overlay').classList.add('hidden');
    if (b) return;
    b = document.createElement('button'); b.type = 'button'; b.id = 'sr-retour'; b.className = 'pli-colonne' + (S.dock ? '' : ' sr-accueil'); b.title = 'Revenir à l’analyse'; b.setAttribute('aria-label', 'Revenir à l’analyse');
    b.onclick = revenir;
    document.body.appendChild(b); majRetour();
  }
  function revenir() {
    var y = S.y || 0, o = $('serie-overlay'), m = o.querySelector('.modal');
    function place() { if (m) m.scrollTop = y; }
    reduire(false); o.classList.remove('hidden'); placerDock(); rendre(); place(); if (S.dock) { glisser('sr-monte'); return; }
    // La carte ouverte vient d'être enregistrée : on relit celles qui ont changé, on retire celles qui n'existent plus.
    Promise.resolve(TMCartes.enregistrer(true)).then(function () { return TMCartes.liste(); }).then(function (l) {
      if (S.dock || !ouverte()) return;
      var la = {}, neuves = [], avant = S.cartes.length; l.forEach(function (c) { la[c.id] = c; });
      S.cartes = S.cartes.filter(function (c) { return !c.idCarte || la[c.idCarte]; });
      S.cartes.forEach(function (c) { var r = la[c.idCarte]; if (r && S.modifs[r.id] !== (r.modifie || 0)) { S.modifs[r.id] = r.modifie || 0; neuves.push(r.id); } });
      if (!neuves.length) { if (avant !== S.cartes.length) { rendre(); place(); } return; }
      S.dbl = ''; return lireCartesSerie(neuves).then(function (L) { return charger(L, true); }).then(place);
    }).catch(function (e) { console.warn('[TM]', e); });
  }
  // Glissement de la fenêtre (css/analyse-serie.css) ; aucun si le système demande moins d'animations.
  function glisser(classe) {
    var o = $('serie-overlay'); if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
    o.classList.add(classe);
    return new Promise(function (ok) { setTimeout(function () { o.classList.remove(classe); ok(); }, 240); });
  }
  function abaisser() { if (S.dock) glisser('sr-descend').then(function () { if (S.dock && ouverte()) reduire(true); }); }
  document.addEventListener('click', function (e) {
    if (!S.dock || S.reduit || S.ferme || !e.target.closest) return;
    var v = e.target.closest('#lot-bande .lb-v[data-id]'); if (v && !e.target.closest('.lb-ok, .lb-coche, .lb-x')) reduire(true);
  }, true);
  function ouvrirCarteSerie(id) {
    if (!window.TMSeries || !window.TMCartes) return;
    if (ouverte()) reduire(true);
    if (id === TMCartes.courante()) { if (typeof hideStart === 'function') hideStart(); return; }
    Promise.resolve(TMCartes.enregistrer(true)).then(function () { return TMSeries.construire(id); });
  }
  // Mise à jour en direct : seules les cartes de la série qui ont changé sont relues.
  var _vivT = null;
  function enDirect() {
    if (!S.dock || !(ouverte() || S.reduit || S.ferme)) return;
    clearTimeout(_vivT);
    _vivT = setTimeout(function () {
      if (!S.dock || !window.TMSeries) return;
      var dock = S.dock;
      Promise.all([dock.code].concat(autresSeries()).map(function (k) { return TMSeries.cartesDeLaSerie(k); })).then(function (r) {
        if (S.dock !== dock) return;
        var prets = [].concat.apply([], r).filter(function (c) { return !c.attente && c.json; }), ids = prets.map(function (c) { return c.id; }), avant = S.cartes.length;
        dock.ids = r[0].filter(function (c) { return !c.attente && c.json; }).map(function (c) { return c.id; });
        S.cartes = S.cartes.filter(function (c) { return !c.idCarte || ids.indexOf(c.idCarte) >= 0; });   // retirées de la série
        var neuves = prets.filter(function (c) { return S.modifs[c.id] !== (c.modifie || 0); }).map(function (c) { S.modifs[c.id] = c.modifie || 0; return c.id; });
        if (!neuves.length && avant === S.cartes.length) return;
        S.avant = S.derniers || null;
        return neuves.length ? lireCartesSerie(neuves).then(function (L) { return charger(L, true); }) : rendre();
      }).catch(function (e) { console.warn('[TM]', e); });
    }, 500);
  }
  document.addEventListener('tm-mes-cartes', enDirect);
  window.addEventListener('resize', placerDock);

  // Points 79 et 354 : squelettes gratuits (couleur, badges, prix cible, rappel de l'effet) rangés dans la série. p.specs = cartes du plan ;
  // ancienne forme { n, badges, cout, couleur } : n fois la même carte.
  var TPL_COUL = { vert: 'green_normal', bleu: 'blue_normal', rouge: 'red_normal' };
  function consigneDe(s) { return s.effet ? [s.effet.charAt(0).toUpperCase() + s.effet.slice(1), s.pv && !/PV/.test(s.effet) ? s.pvNom || 'PV' : '', s.reqNom ? 'prérequis : ' + s.reqNom : 'sans prérequis'].filter(Boolean).join(', ') : ''; }
  function preparer(p) {
    if (!S.dock || !p || !window.TMErgo || !window.TMCartes) return;
    var L = p.specs; if (!L) { L = []; for (var q = 0; q < Math.min(10, p.n); q++) L.push({ badges: p.badges, cout: p.cout, couleur: p.couleur }); }
    if (!L.length) return;
    var code = S.dock.code, retour = TMCartes.courante(), faites = 0, reduit = S.reduit;
    var suite = Promise.resolve(TMCartes.enregistrer(true));
    L.forEach(function (s) { suite = suite.then(function () {
      if (window.TMNum) TMNum.choisirSerie(code);
      TMErgo.startPreset({ tpl: TPL_COUL[s.couleur] || (s.badges.indexOf('event') >= 0 ? 'red_normal' : 'green_normal') });
      var b0 = aLayers.dragdropdiv0;
      s.badges.forEach(function (t) {
        var i = window.Catalogue ? Catalogue.numero('tags/' + t) : -1; if (i < 0) return;
        TMErgo.zone = { k: 'tags' }; try { addBlock(i); } catch (e) { console.warn('[TM]', e); } finally { TMErgo.zone = null; }
      });
      try { TMErgo.applyCost(s.cout); } catch (e) { console.warn('[TM]', e); }
      if (b0) { b0._autoCost = false; delete b0._autoLast; b0._prixCible = s.cout; var cg = consigneDe(s); if (cg) b0._consigne = cg; }
      drawProject(); saveToHistory();
      if (TMCartes.commencee) TMCartes.commencee();
      faites++;
      // 378 : carte créée par l'analyse : js/serie-generation.js prévient si un changement éloigne la série. _consigne et _prixCible sont dans la carte.
      return TMCartes.marquer({ protege: { plan: { prepare: true }, prepare: true, badges: s.badges.slice(), couleur: s.couleur, cout: s.cout, req: !!s.reqNom, pv: !!s.pv, effet: s.effet || '' } });
    }); });
    return suite.then(function () {
      if (retour && window.TMSeries) return TMSeries.construire(retour);
    }).then(function () {
      if (window.TMSeries) TMSeries.majBande();
      if (S.dock && !reduit && !S.reduit && !S.ferme) { $('serie-overlay').classList.remove('hidden'); placerDock(); }
      if (TMErgo.toast) TMErgo.toast(pl(faites, 'carte') + ' préparée' + (faites > 1 ? 's' : '') + ' à la fin de la série ' + code + ' : clique sur leur vignette pour les compléter.');
      enDirect();
    }).catch(function (e) { console.warn(e); if (TMErgo.toast) TMErgo.toast('Préparation impossible : ' + (e && e.message || e)); });
  }
  // Point 79 : « PRIX CIBLE » et effet attendu inscrits sur la carte dans l'éditeur (jamais dans l'export).
  function dessinerPrixCible(ctx) {
    var b = window.aLayers && aLayers.dragdropdiv0; if (!b || b._prixCible == null) return;
    ctx.save(); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    function etiquette(t, y, h, font) { ctx.font = font; var w = ctx.measureText(t).width + 18; ctx.fillStyle = 'rgba(176, 40, 20, 0.88)'; ctx.fillRect(196, y, w, h); ctx.fillStyle = '#fff'; ctx.fillText(t, 205, y + h / 2 + 1); }
    etiquette('PRIX CIBLE ' + b._prixCible + ' M€', 16, 32, 'bold 22px Roboto, sans-serif');
    if (b._consigne) {   // réduit pour tenir sur la largeur de la carte, puis coupé en deux lignes si c'est encore trop long
      var t = String(b._consigne), max = 826 - 205 - 14, px = 17, police = function () { return px + 'px Roboto, sans-serif'; }, trop = function (x) { ctx.font = police(); return ctx.measureText(x).width > max; };
      while (px > 13 && trop(t)) px--;
      if (!trop(t)) etiquette(t, 48, 26, police());
      else { var a = t; while (a && trop(a)) a = a.slice(0, Math.max(0, a.lastIndexOf(' '))); etiquette(a || t, 48, 20, police()); if (a) etiquette(t.slice(a.length + 1), 68, 20, police()); }
    }
    ctx.restore();
  }
  // ---------- Fenêtre ----------
  function ouverte() { var o = $('serie-overlay'); return !!o && !o.classList.contains('hidden'); }
  function bati() {
    var o = $('serie-overlay'); if (!o || o._ok) return;
    o._ok = true;
    $('serie-close').onclick = function () { o.classList.add('hidden'); fermerDock(); };
    var m = o.querySelector('.modal');
    m.addEventListener('dragover', function (ev) { if (ev.dataTransfer && Array.prototype.indexOf.call(ev.dataTransfer.types || [], 'Files') >= 0) { ev.preventDefault(); m.classList.add('sr-drop'); } });
    m.addEventListener('dragleave', function () { m.classList.remove('sr-drop'); });
    m.addEventListener('drop', function (ev) { if (!ev.dataTransfer || !ev.dataTransfer.files || !ev.dataTransfer.files.length) return; ev.preventDefault(); ev.stopPropagation(); m.classList.remove('sr-drop');
      // Un Excel devient une extension à cocher ; un RAW ou une image glissés ici restent lus comme avant.
      var l = Array.prototype.slice.call(ev.dataTransfer.files), xl = l.filter(function (f) { return /\.xlsx$/i.test(f.name); }), au = l.filter(function (f) { return xl.indexOf(f) < 0; });
      if (xl.length) ajouterExcel(xl); if (au.length) charger(au); });
  }
  function ouvrir() {
    bati(); reduire(false); if (S.dock) { fermerDock(true); S.cartes = []; S.coches = {}; S.choix = {}; S.dbl = ''; } $('serie-overlay').classList.remove('hidden'); rendre();
    return lireSeries().then(function () { if (ouverte() && !S.dock) rendre(); }).catch(function (e) { console.warn('[TM]', e); });
  }
  document.addEventListener('click', function (ev) { var t = ev.target && ev.target.closest ? ev.target.closest('.serie-open') : null; if (t) ouvrir(); });


  window.TMSerie = { fiche: fiche, ouvrirCarte: ouvrirCarteSerie, ouvrir: ouvrir, ouvrirDansBande: ouvrirDansBande, fermerDock: fermerDock, dessinerPrixCible: dessinerPrixCible, preparer: preparer, charger: charger, chargerCalques: function (l) { return charger(l); }, stats: stats, solutions: solutions, planifier: planifier, evaluerIds: evaluerIds, evaluerCarte: evaluerCarte, aggrave: aggrave, MIN_CARTES: MIN_CARTES, expert: expert, setExpert: setExpert, verdict: verdictTol, tolerance: tolerance, etat: function () { return S; }, choisirReference: function (k) { if (REFS[k]) { setRefUnique(k); setFourchette(false); if (ouverte()) rendre(); } }, choisirFourchette: function (l) { S.ext = l || '-'; lsSet(LS_EXT, S.ext); setFourchette(true); if (ouverte()) rendre(); } };
})();
