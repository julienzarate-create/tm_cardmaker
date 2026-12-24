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
//     = « non évaluée » (hors des moyennes) ; bandeau « série très petite / petite » (< 20, 20 à 59 cartes) ;
//   - tri dynamique des cartes (point 175) : « dans les statistiques » (vert) / « hors statistiques » (rouge), filtre en
//     cliquant sur un badge ou une ligne en écart, tri par coût, nombre de badges, écart d'équilibrage ; recharger une carte
//     modifiée (même série et numéro, ou même nom de fichier) la remplace ;
//   - environ dix solutions réellement différentes, chiffrées, classées par effort (points 174 et 176) ;
//   - bouton facultatif « 🤖 Proposer des pistes » (Claude) qui reçoit les chiffres déjà calculés.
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
// Fichier fermé : n'expose que TMSerie.
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fr1(v) { return String(Math.round(v * 10) / 10).replace('.', ','); }
  function pc(n, t) { return t ? n * 100 / t : 0; }
  function med(a) { a = a.slice().sort(function (x, y) { return x - y; }); var n = a.length; return n ? (n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2) : 0; }
  function moy(a) { return a.length ? a.reduce(function (s, v) { return s + v; }, 0) / a.length : 0; }
  function sgn(v, u) { var r = Math.round(v * 10) / 10; return (r > 0 ? '+' : r < 0 ? '−' : '') + fr1(Math.abs(r)) + (u || ''); }

  var REFS = { bp: 'Base + Prélude', bv: 'Base + Vénus', bc: 'Base + Colonies', tous: 'Tout ensemble' };
  var BADGES = [['building', 'Construction'], ['space', 'Espace'], ['event', 'Événement'], ['science', 'Science'], ['earth', 'Terre'], ['power', 'Énergie'],
    ['plant', 'Plante'], ['microbe', 'Microbe'], ['city', 'Cité'], ['jovian', 'Jovien'], ['animal', 'Animal'], ['venus', 'Vénus'], ['none', 'Sans badge']];
  var BADGE_FR = {}; BADGES.forEach(function (b) { BADGE_FR[b[0]] = b[1]; }); BADGE_FR.wild = 'Joker';
  var PROFIL = [['production', 'Production'], ['pv', 'PV'], ['parametres', 'Paramètres globaux, NT'], ['ressources', 'Ressources, cartes'], ['tuiles', 'Tuiles (cité, spéciale, colonie)'], ['moteur', 'Action ou effet'], ['mixte', 'Mixtes (2 familles ou plus)']];
  var REQ_FR = { parametre: 'Paramètre global ou NT', badges: 'Badges', maximum: 'Maximum', tuiles: 'Cités, colonies, forêts', turmoil: 'Turmoil', autre: 'Autre' };
  var PV_FR = { '1': '1 PV', '2': '2 PV', '3+': '3 PV ou plus', ressource: 'PV par ressource', negatif: 'PV négatifs', autre: 'PV par badge, tuile…' };
  var ACC = [['accelere', 'Accélère la fin (paramètres, NT, tuiles, PV)'], ['neutre', 'Neutre'], ['investit', 'Ralentit / investit (production, action, effet)']];
  var COUL = [['vert', 'Verte'], ['bleu', 'Bleue'], ['rouge', 'Rouge']];
  var KIND_COUL = { automated: 'vert', active: 'bleu', event: 'rouge' };
  // Crans à monter dans une partie : température 19, oxygène 14, océans 9 (+ Vénus 15).
  var CRANS_PARTIE = 42, CRANS_VENUS = 15;

  function K() { return window.TMSerieConseils; }   // les calculs : js/serie-conseils.js
  // filtres : statistiques ou solutions choisies (345) ; coches : solutions cochées (347) ; modifs : version lue de chaque carte.
  var S = { ref: 'bp', cartes: [], filtres: [], coches: {}, modifs: {}, ouverts: {}, reduit: false, tri: 'nom', ia: { busy: false, res: null, err: null, abort: null }, msg: '' };
  // Points 99 à 107 (habillage 6) : minimum de cartes, version simple par défaut (« Version expert » retenue), lignes cliquables.
  var MIN_CARTES = 20, LS_EXPERT = 'tm_serie_expert';
  function minCartes() { return window.TM_TEST_MIN_SERIE || MIN_CARTES; }   // les essais automatiques baissent le seuil
  function expert() { try { return localStorage.getItem(LS_EXPERT) === '1'; } catch (e) { return false; } }
  function setExpert(v) { try { localStorage.setItem(LS_EXPERT, v ? '1' : '0'); } catch (e) { console.warn('[TM]', e); } }
  function REF() { return (window.TM_REFERENCE_SERIE || {})[S.ref] || null; }
  function avecVenus() { return S.ref === 'bv' || S.ref === 'tous'; }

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
      if (b && b.putUnder === 'tags' && l.y < 200 && l.x > 380) out.tags.push(b.src === 'multitag' ? 'wild' : b.src);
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
    out.params = { temperature: 0, oxygene: 0, ocean: 0, venus: 0 }; out.prodRes = []; out.gains = []; out.retire = []; out.retireQ = {}; out.retireProd = false; out.ville = false; out.speciale = false; out.foret = false;
    (r.items || []).forEach(function (it) {
      var k = it.key, q = Number(it.qty) || 0, l = it.id && aLayers[it.id], s = l && l.type === 'block' ? src(l) : '';
      if (k === 'oxygen') out.params.oxygene += q; else if (out.params[k] !== undefined) out.params[k] += q;
      if (k === 'greenery' && q > 0) { out.foret = true; out.params.oxygene += q; }   // une Forêt monte l'oxygène
      if (k === 'tr' && q > 0) out.nt = true;
      if (/^prod_/.test(k) && q > 0) ajoute(out.prodRes, k.slice(5));
      if (/^(megacredits|steel|titanium|plants|energy|heat)$/.test(k) && q > 0) ajoute(out.gains, k);
      if (/^card/.test(k) && q > 0) out.pioche = true;
      if (q > 0 && (k === 'city' || k === 'space_city' || VILLES[s])) out.ville = true;
      else if (q > 0 && k === 'special_tile') out.speciale = true;
    });
    ['temperature', 'oxygene', 'ocean', 'venus'].forEach(function (p) { out.params[p] = Math.max(0, out.params[p]); });
    // « … d'un adversaire » (fond rouge) : ces éléments valent 0 au barème, donc absents des lignes ci-dessus.
    Object.keys(aLayers).forEach(function (id) {
      var l = aLayers[id]; if (!l || act[id] || l._inReq || l._inVP) return;
      if (l.type === 'production') members(l).forEach(function (m0) {
        var m = typeof m0 === 'string' ? aLayers[m0] : m0; if (!m || m.type !== 'block') return;
        var neg = prodNeg(m) || l._sign === '-', autre = !!(m.obg || l.obg), res = BAL_RES[src(m)];
        if (neg && autre) out.retireProd = true;
        else if (!neg && !autre && res && !act[id]) ajoute(out.prodRes, res);
      });
      else if (l.type === 'block' && l.obg && l._sm && l._sm.neg && !boxOf(l)) {
        var k = cat(l) === 'resources' || src(l) === 'megacredit' ? BAL_RES[src(l)] || src(l) : '';
        if (k === 'animal_x2') k = 'animal';
        ajoute(out.retire, k); if (k) out.retireQ[k] = (out.retireQ[k] || 0) + nOf(l);   // 384 : quantité retirée
      }
    });
    // Prérequis : ce qu'il demande et à quel moment de la partie (js/serie-conseils.js, moment()).
    var rq = r.requirement || {}, par = { temperature: 'temperature', oxygen: 'oxygene', ocean: 'ocean', venus: 'venus' }[rq.kind === 'max' ? rq.param : String(rq.kind || '').replace(/_min$/, '')];
    out.reqPar = rq.kind === 'tag_min' ? 'badge' : par || ''; out.reqMoment = par ? K().moment(par, Number(rq.amount)) : '';
    // PV « par quelque chose » (380 à 382) : par ressource, badge ou tuile, et combien de PV pour chacun.
    var vi = vpIcons()[0]; out.pvPar = ''; out.pvTaux = 0;
    if (vi && vpLayer()) { out.pvPar = cat(vi) === 'tags' ? 'badge' : cat(vi) === 'tiles' ? 'tuile' : r.vpPerRes ? 'ressource' : 'autre'; out.pvTaux = vpForSigned() / Math.max(1, nOf(vi)); }
    var eng = r.engine || {}, gk = (eng.keys || []).concat(eng.gains || []);
    out.action = eng.kind === 'action';
    out.pioche = !!out.pioche || gk.some(function (k) { return /^card/.test(k); });
    out.pose = (r.cardRes || []).slice();
  }
  function evaluer(couches) {
    return dansBacASable(couches, function () {
      var E = window.TMErgo, TB = window.TMBalance, out = { titre: '' };
      try { var ro = roles(); if (ro.title && aLayers[ro.title]) out.titre = String(aLayers[ro.title].data || '').trim(); out.texte = [out.titre, ro.flavor && aLayers[ro.flavor] ? aLayers[ro.flavor].data : ''].join(' '); } catch (e) { console.warn("[TM]", e); }
      // Même préparation que l'onglet ⚖️ Équilibrage : éléments « adversaire » (0 au barème) mis de côté.
      var inp = E.balanceInput(), r = JSON.parse(JSON.stringify(inp.r));
      r.items = (r.items || []).filter(function (it) { return it.key !== 'zero'; });
      try { TB.applyManual(r); } catch (e) { console.warn("[TM]", e); }
      var c = TB.compute(r);
      out.kind = r.kind; out.cout = typeof r.cost === 'number' ? r.cost : null;
      out.tags = (r.tags || []).slice();
      if (r.kind === 'event' && out.tags.indexOf('event') < 0) out.tags.push('event');
      var f = { production: false, pv: false, parametres: false, ressources: false, tuiles: false, moteur: !!r.engine }, pvFixe = 0;
      (r.items || []).forEach(function (it) {
        var k = it.key, q = Number(it.qty) || 0;
        if (k === 'other' || k === 'zero') return;
        if (/^prod_/.test(k)) { if (q > 0) f.production = true; return; }
        if (k === 'vp') { pvFixe += q; return; }
        if (PARAM[k]) { if (q > 0) f.parametres = true; return; }
        if (TUILE[k]) { if (q > 0) f.tuiles = true; return; }
        if (MOTEUR[k]) { f.moteur = true; return; }
        if (q > 0) f.ressources = true;
      });
      if (r.scaling && /production/i.test(r.scaling.label || '')) f.production = true;
      var pvRes = !!r.vpPerRes, pvEch = !!(r.scaling && r.scaling.vp);
      f.pv = pvFixe !== 0 || pvRes || pvEch;
      out.pvK = !f.pv ? '' : pvRes ? 'ressource' : pvEch ? 'autre' : pvFixe < 0 ? 'negatif' : pvFixe >= 3 ? '3+' : String(Math.round(pvFixe));
      out.f = f; out.pvFixe = pvFixe;
      details(out, r); if (out.ville || out.speciale) f.tuiles = true;
      out.crans = out.params.temperature + out.params.oxygene + out.params.ocean + out.params.venus;
      out.famille = (f.parametres || f.tuiles || pvFixe > 0) ? 'accelere' : (f.production || f.moteur || pvRes) ? 'investit' : 'neutre';
      out.req = REQ_TYPE[(r.requirement || {}).kind] || '';
      out.horsBareme = (c.unknown || []).concat(c.uncounted || []);
      (r.items || []).forEach(function (it) { if (it.key === 'other' && !it.manual && !(it.estimate > 0) && out.horsBareme.indexOf(it.label) < 0) out.horsBareme.push(it.label || 'élément inconnu'); });
      out.valeur = typeof c.value === 'number' ? c.value : null;
      out.prix = typeof c.price === 'number' ? c.price : null;
      out.ecart = typeof c.ecart === 'number' ? c.ecart : null;
      out.verdict = c.verdict || null;
      return out;
    });
  }
  function evaluerSur(couches) { try { return evaluer(couches); } catch (e) { console.warn('Analyse de série : carte lue en partie', e); return evaluerSecours(couches, e); } }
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
    var garde = { fichier: rec.fichier, source: rec.source, serie: rec.serie, num: rec.num, reco: rec.reco, corr: rec.corr, cle: rec.cle, idCarte: rec.idCarte };
    Object.keys(rec).forEach(function (k) { delete rec[k]; });
    Object.keys(garde).forEach(function (k) { rec[k] = garde[k]; });
    Object.keys(ev).forEach(function (k) { rec[k] = ev[k]; });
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
      if (!silencieux) S.ia.res = null;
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
  function evaluee(c) { return groupe(c) === 'projet' && !(c.horsBareme && c.horsBareme.length) && !c.nonReconnus && c.ecart !== null; }
  // Point 353 : tolérance réglée par le curseur (js/serie-conseils.js) ; sans argument de série, 6 % d'office.
  function tolerance(ref) { return K().tolerance(ref, tolPct()); }
  function verdictTol(serie, ref) { return K().verdict(serie, ref, tolPct(), S.N); }
  function badgesDe(c) { return (c.tags || []).filter(function (t) { return t !== 'wild'; }); }
  function aBadge(c, b) { var t = c.tags || []; return b === 'none' ? !t.length : t.indexOf(b) >= 0; }
  var ECART_LU = 10;   // point 352 : au-delà de 10 M€ d'écart, le site a mal lu la carte (elle n'est pas « déséquilibrée »)
  function stats() {
    var R = REF(), P = S.cartes.filter(function (c) { return groupe(c) === 'projet'; }), N = P.length, o = { N: N, P: P, R: R };
    if (!R) return o;
    var RB = R.badges;
    // Badges.
    o.badges = BADGES.filter(function (b) { return b[0] !== 'venus' || avecVenus() || P.some(function (c) { return aBadge(c, 'venus'); }); }).map(function (b) {
      var cnt = P.filter(function (c) { return aBadge(c, b[0]); }).length, ps = pc(cnt, N), po = pc(RB[b[0]] || 0, RB.n), p = po / 100;
      var v = verdictTol(ps, po);
      return { k: b[0], nom: b[1], cnt: cnt, serie: ps, ref: po, ecart: ps - po, verdict: v };
    }).sort(function (a, b) { return Math.abs(b.ecart) - Math.abs(a.ecart); });
    o.joker = P.filter(function (c) { return aBadge(c, 'wild'); }).length;
    o.jokerRef = pc(RB.wild || 0, RB.n);
    // Badges par carte.
    o.parCarte = [0, 1, 2, 3].map(function (i) { var n = P.filter(function (c) { var l = badgesDe(c).length; return i < 3 ? l === i : l >= 3; }).length; return { k: i, cnt: n, serie: pc(n, N), ref: R.badgesParCarte[i] }; });
    // Coût affiché.
    var couts = P.filter(function (c) { return c.cout !== null && c.cout !== undefined; }).map(function (c) { return c.cout; });
    o.cout = { n: couts.length, min: couts.length ? Math.min.apply(null, couts) : null, max: couts.length ? Math.max.apply(null, couts) : null, moy: moy(couts), med: med(couts),
      vMoy: couts.length ? K().verdict(moy(couts), R.cout.moy, tolPct()) : 'ok', vMed: couts.length ? K().verdict(med(couts), R.cout.med, tolPct()) : 'ok',
      tranches: [[0, 9], [10, 19], [20, 29], [30, 999]].map(function (b, i) { var n = couts.filter(function (v) { return v >= b[0] && v <= b[1]; }).length; return { k: i, cnt: n, serie: pc(n, couts.length), ref: R.cout.tranches[i] }; }) };
    // Valeur du barème.
    // Points 348 et 349 : même tolérance que les jauges, rapportée au prix des cartes.
    var ev0 = P.filter(evaluee), ev = ev0.filter(function (c) { return Math.abs(c.ecart) <= ECART_LU; }), col = function (k) { return ev.map(function (c) { return c[k]; }); };
    o.valeur = { n: ev.length, malLues: ev0.length - ev.length, nonEval: P.length - ev0.length, moy: moy(col('valeur')), med: med(col('valeur')), prixMoy: moy(col('prix')), prixMed: med(col('prix')), ecartMoy: moy(col('ecart')), ecartMed: med(col('ecart')),
      horsEq: ev.filter(function (c) { return Math.abs(c.ecart) > 1; }).length };
    o.valeur.vMoy = ev.length ? verdictPrix(o.valeur.ecartMoy, o.valeur.prixMoy) : 'ok'; o.valeur.vMed = ev.length ? verdictPrix(o.valeur.ecartMed, o.valeur.prixMed) : 'ok';
    // Couleur, profil, prérequis, PV, accélération.
    o.couleur = COUL.map(function (k) { var n = P.filter(function (c) { return KIND_COUL[c.kind] === k[0]; }).length; return { k: k[0], nom: k[1], cnt: n, serie: pc(n, N), ref: R.couleur[k[0]] }; });
    o.profil = PROFIL.map(function (k) {
      var n = P.filter(function (c) { return k[0] === 'mixte' ? ['production', 'parametres', 'ressources', 'tuiles'].filter(function (f) { return c.f && c.f[f]; }).length >= 2 : c.f && c.f[k[0]]; }).length;
      return { k: k[0], nom: k[1], cnt: n, serie: pc(n, N), ref: R.profil[k[0]] };
    });
    var nReq = P.filter(function (c) { return !!c.req; }).length;
    o.req = { cnt: nReq, serie: pc(nReq, N), ref: R.prerequis.pct, types: Object.keys(REQ_FR).map(function (t) { var n = P.filter(function (c) { return c.req === t; }).length; return { k: t, nom: REQ_FR[t], cnt: n, serie: pc(n, N), ref: R.prerequis.types[t] }; }) };
    var nPv = P.filter(function (c) { return !!c.pvK; }).length;
    o.pv = { cnt: nPv, serie: pc(nPv, N), ref: R.pv.pct, types: Object.keys(PV_FR).map(function (t) { var n = P.filter(function (c) { return c.pvK === t; }).length; return { k: t, nom: PV_FR[t], cnt: n, serie: pc(n, N), ref: R.pv.types[t] }; }) };
    o.acc = ACC.map(function (k) { var n = P.filter(function (c) { return c.famille === k[0]; }).length; return { k: k[0], nom: k[1], cnt: n, serie: pc(n, N), ref: R.acceleration[k[0]] }; });
    var cr = P.reduce(function (s, c) { return s + (c.crans || 0) - (avecVenus() ? 0 : (c.params || {}).venus || 0); }, 0), need = CRANS_PARTIE + (avecVenus() ? CRANS_VENUS : 0);
    o.crans = { total: cr, parCarte: N ? cr / N : 0, ref: R.crans.parCarte, besoin: need, attendu: R.crans.parCarte * N };
    var rc = o.crans.ref ? o.crans.parCarte / o.crans.ref : 1;
    o.crans.verdict = !N || !o.crans.ref ? 'ok' : K().verdict(o.crans.parCarte * 100, o.crans.ref * 100, tolPct(), N);
    o.crans.sens = rc > 1 ? 'rapide' : 'lente';
    // Préludes et corporations : comptés à part.
    o.preludes = S.cartes.filter(function (c) { return groupe(c) === 'prelude'; });
    o.corpos = S.cartes.filter(function (c) { return groupe(c) === 'corporation'; });
    o.illisibles = S.cartes.filter(function (c) { return groupe(c) === 'illisible'; });
    o.nonEval = P.filter(function (c) { return !evaluee(c); });
    return o;
  }
  function verdictPrix(e, prix) { return K().verdict(prix + e, prix, tolPct()); }

  // ---------- Réglages gardés dans ce navigateur (points 353 et 356) ----------
  var LS_TOL = 'tm_serie_tolerance', LS_IGN = 'tm_serie_ignore', TOL_MIN = 1, TOL_MAX = 20;
  function tolPct() { var v = Number(lsGet(LS_TOL)); return v >= TOL_MIN && v <= TOL_MAX ? v : K().TOL; }
  function ignores() { try { return JSON.parse(lsGet(LS_IGN) || '{}') || {}; } catch (e) { return {}; } }
  function ignorer(id, oui) { var g = ignores(); g[id] = !!oui; lsSet(LS_IGN, JSON.stringify(g)); }
  function reglages() { return { tol: tolPct(), venus: avecVenus(), ignores: ignores(), simple: !expert() }; }
  function solutions(o) { return o.R && o.N ? K().solutions(o.P, o.R, reglages()) : []; }
  // 371 et 374 : solutions écartées (« Impossible / je ne veux pas »), gardées pour la série analysée seulement : { CODE: { solution: 1 } }.
  // Fichiers chargés depuis l'accueil : pas de série, donc gardées tant que la page reste ouverte.
  var LS_ECART = 'tm_serie_ecartees', ECART_ICI = {};
  function toutesEcartees() { try { return JSON.parse(lsGet(LS_ECART) || '{}') || {}; } catch (e) { return {}; } }
  function codeSerie() { return S.dock ? String(S.dock.code || '').toUpperCase() : ''; }
  function ecartees() { return S.dock ? toutesEcartees()[codeSerie()] || {} : ECART_ICI; }
  function ecarter(id, oui) {
    if (oui) S.coches[id] = false;
    if (!S.dock) { if (oui) ECART_ICI[id] = 1; else delete ECART_ICI[id]; return; }
    var t = toutesEcartees(), k = codeSerie(), g = t[k] = t[k] || {}; if (oui) g[id] = 1; else delete g[id];
    if (!Object.keys(g).length) delete t[k];
    lsSet(LS_ECART, JSON.stringify(t));
  }
  function gardees(L) { var e = ecartees(); return L.filter(function (s) { return !e[s.id]; }); }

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
  function basculerFiltre(k) { var i = S.filtres.indexOf(k); if (i >= 0) S.filtres.splice(i, 1); else S.filtres.push(k); rendre(); }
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
  var NOM_BLOC = { couleur: 'Couleur des cartes', nb: 'Nombre de badges par carte', badge: 'Badges', cout: 'Coût affiché', req: 'Prérequis', effet: 'Effets des cartes', param: 'Paramètres globaux',
    retire: 'Attaques contre les autres joueurs', pv: 'Points de victoire', production: 'Production par ressource', gain: 'Gains immédiats et pioche', pose: 'Actions et ressources posées', tuile: 'Tuiles posées' };
  var PREFIXE = { cout: 'Coût ', production: 'Production ', param: 'Paramètre ' };
  function nomFiltre(m) { if (m.plein) return m.plein; if (m.id.charAt(0) === 'q') return 'Retirent : ' + m.court; if (m.bloc === 'retire' && m.court) return 'Retirent ' + (m.court === 'M€' ? 'M€' : m.court.toLowerCase()); if (m.bloc === 'pv') return m.nom.replace(/^dont /, ''); var n = m.nom.replace(/^dont /, ''); return m.sous ? { gain: 'Gain ', pose: 'Posent ' }[m.bloc] + n.toLowerCase().replace('m€', 'M€') : (PREFIXE[m.bloc] || '') + n; }
  function posJauge(d, t) {
    var a = Math.abs(d), x;
    if (a <= t.vert) x = 10 * a / t.vert; else if (a <= t.orange) x = 10 + 18 * (a - t.vert) / (t.orange - t.vert); else x = Math.min(48, 28 + 20 * (a - t.orange) / (2 * t.orange));
    return 50 + (d < 0 ? -x : x);
  }
  function barre(m, avant) { return '<span class="sr-j-barre"><span class="sr-j-ref"></span>' + (avant ? '<span class="sr-j-pt sr-j-av" style="left:' + posJauge(avant.ecart, avant.tol).toFixed(1) + '%"></span>' : '') + '<span class="sr-j-pt" style="left:' + posJauge(m.ecart, m.tol).toFixed(1) + '%"></span></span>'; }
  function valeurs(m) {
    if (m.unite === 'cran') return m.cnt + ' cran' + (m.cnt > 1 ? 's' : '') + ', il en faudrait ' + fr1(Math.round(m.ref * m.N / 100)) + ' (' + fr2(m.serie / 100) + ' par carte, officiel ' + fr2(m.ref / 100) + ')';
    if (m.unite === 'pv') return fr2(m.serie / 100) + ' PV par carte, officiel ' + fr2(m.ref / 100) + ' (' + fr1(m.cnt) + ' PV en tout, il en faudrait ' + Math.round(m.ref * m.N / 100) + ')';
    if (m.unite === 'res') { var c = porteurs(m); return fr1(m.cnt) + ' en tout, il en faudrait ' + Math.round(m.ref * m.N / 100) + (c ? ' ; ' + fr1(m.cnt / c) + ' par carte qui en retire' + (m.moyOff ? ', officiel ' + fr1(m.moyOff) : '') : ''); }
    return pl(m.cnt, 'carte') + ', ' + fr1(m.serie) + ' %, officiel ' + fr1(m.ref) + ' %';
  }
  function fr2(v) { return String(Math.round(v * 100) / 100).replace('.', ','); }
  function porteurs(m) { return stats0.P.filter(function (c) { return m.val(c) > 0; }).length; }
  var stats0 = { P: [] };
  // 359 : chiffre de l'écart, et ce qui manque pour entrer dans le vert (Mode expert).
  function enUnites(m, pts) {
    var x = m.unite === '%' ? fr1(pts) : m.unite === 'pv' ? fr2(pts / 100) : fr1(pts * m.N / 100), v = m.unite === '%' ? 2 : pts * m.N / 100;
    return x + { '%': ' pts', cran: ' cran' + (v >= 2 ? 's' : ''), pv: ' PV par carte', res: '' }[m.unite];
  }
  function verdictTxt(m, ex) {
    if (m.verdict === 'ok') return '<span class="sr-j-txt ok">OK</span>';
    var trop = m.ecart > 0, d = Math.abs(m.ecart), reste = Math.max(m.unite === '%' ? 0.1 : m.unite === 'pv' ? 1 : 10 / m.N, d - m.tol.vert);
    return '<span class="sr-j-txt ' + (trop ? 'trop' : 'peu') + '">' + (trop ? 'Trop' : 'Pas assez') + (ex ? ' : ' + (trop ? '+' : '−') + enUnites(m, d) + '<small>encore ' + enUnites(m, reste) + ' pour passer au vert</small>' : '') + '</span>';
  }
  // 360 : quoi faire. Un clic montre la solution complète, plus bas.
  function actionHtml(m, L) {
    var t = K().action(m); if (!t) return '<span class="sr-j-act"></span>';
    var e = ecartees(), l = L.filter(function (s) { return s.corrige.indexOf(m.id) >= 0; }).sort(function (a, b) { return a.corrige.length - b.corrige.length; }), s = l.filter(function (x) { return !e[x.id]; })[0];
    if (!s && l.length) return '<span class="sr-j-act sr-muted">Solution écartée</span>';
    return '<span class="sr-j-act">' + (s ? '<button type="button" class="sr-lien" data-sr-va="' + esc(s.id) + '" title="Voir cette solution en détail">' + esc(t) + '</button>' : esc(t)) + '</span>';
  }
  function jauge(m, L, ex) {
    var k = filtreDe(m.id, nomFiltre(m), function (c) { return m.val(c) > 0; });
    var ign = '<label class="sr-j-ign" title="' + (m.parMere ? 'Ignorée avec la statistique dont elle fait partie' : 'Ignorer : cette statistique ne compte plus et ne propose plus de solution. Gardé pour toujours.') + '"><input type="checkbox" data-sr-ign="' + m.id + '"' + (m.ignoree ? ' checked' : '') + (m.parMere ? ' disabled' : '') + '> ignorer</label>';
    return '<div class="sr-j' + (filtreOn(k) ? ' sr-j-on' : '') + (m.ignoree ? ' sr-j-gris' : '') + (m.sous ? ' sr-j-sous' : '') + '"><button type="button" class="sr-j-b" data-sr-f="' + k + '" aria-pressed="' + filtreOn(k) + '" title="' + esc((m.note ? m.note + ' ' : '') + (ex ? 'Vert jusqu’à ' + enUnites(m, m.tol.vert) + ' d’écart. ' : '') + 'Clique pour ne voir que ces cartes.') + '">' +
      '<span class="sr-j-nom">' + esc(m.nom) + delta(m.id, m.serie) + '</span>' + barre(m) + verdictTxt(m, ex) + (ex ? '<small class="sr-j-det">' + valeurs(m) + '</small>' : '') + '</button>' + actionHtml(m, L) + ign + '</div>';
  }
  function htmlJauges(o, M, L, ex) {
    var h = [], blocs = {}; stats0 = o;
    // 384 : moyenne officielle retirée par carte qui retire cette ressource.
    M.forEach(function (m) { if (m.unite === 'res') { var p = o.R.retire.types[m.id.slice(2)]; m.moyOff = p ? m.ref / p : 0; } (blocs[m.bloc] = blocs[m.bloc] || []).push(m); });
    Object.keys(NOM_BLOC).forEach(function (b) {
      var l = blocs[b]; if (!l) return; var pied = '';
      if (b === 'badge') l = l.slice().sort(function (x, y) { return Math.abs(y.ecart) / y.tol.vert - Math.abs(x.ecart) / x.tol.vert; });
      if (b === 'cout') pied = 'Médiane ' + fr1(o.cout.med) + ' M€ (officiel ' + fr1(o.R.cout.med) + '), moyenne ' + fr1(o.cout.moy) + ' M€ (officiel ' + fr1(o.R.cout.moy) + ').';
      if (b === 'req') pied = 'Début, milieu et fin de partie : chaque piste (température, oxygène, océans, Vénus) est coupée en trois parts égales. Minimum −24 °C = début, minimum +4 °C = fin. Pour un maximum, c’est le moment jusqu’où la carte se joue. Les prérequis de badges n’ont pas de moment.';
      if (b === 'param') pied = 'Au total : ' + o.crans.total + ' crans, il en faudrait ' + Math.round(o.crans.attendu) + '. On compte ce que les cartes font quand on les joue, pas leurs actions. Une Forêt compte pour 1 cran d’oxygène.';
      if (b === 'pv') pied = 'Total = PV fixes + estimation des PV « par quelque chose » en fin de partie (' + K().PV_ESTIME.ressource + ' ressources, ' + fr1(K().PV_ESTIME.badge) + ' badges ou tuiles), comptée pareil pour les cartes officielles.';
      if (b === 'retire') pied = 'Les lignes « (cartes) » comptent des cartes ; « quantité retirée en tout » compte les ressources. « 2 animaux ou 5 plantes » compte pour les deux.';
      if (b === 'tuile') pied = 'Difficile à corriger : ignoré d’office. Décoche « ignorer » pour avoir des solutions.';
      h.push('<div class="sr-bloc"><div class="sr-h">' + NOM_BLOC[b] + '</div><div class="sr-jauges">' + l.map(function (m) { return jauge(m, L, ex); }).join('') + '</div>' + (ex && pied ? '<p class="sr-muted">' + pied + '</p>' : '') + '</div>');
    });
    return '<h4 class="sr-titre">Statistiques</h4><p class="sr-muted">' + (ex ? 'Repère blanc = cartes officielles, pastille = ta série. À droite, il y en a trop ; à gauche, pas assez. ' : '') + 'Clique sur une ligne pour ne voir que ses cartes' + (S.dock ? ' dans la bande' : '') + '.</p><div class="sr-grille deux">' + h.join('') + '</div>';
  }

  // ---------- Résumé (point 350) ----------
  function filtreSolution(s) { return filtreDe('s:' + s.id, s.t.replace(/ de (\d+) cartes?$/, ' ($1)'), function (c) { return s.cartes.indexOf(c) >= 0; }); }
  function htmlResume(o, M, L, ex) {
    var suivies = M.filter(function (m) { return !m.ignoree; }), ok = suivies.filter(function (m) { return m.verdict === 'ok'; }).length, P = K().priorites(L, ex ? 5 : 3);
    return '<div class="sr-bloc sr-resume2"><div class="sr-h">' + (P.length ? 'À faire en premier' : 'Rien à corriger') + '</div><p><b>' + ok + ' statistiques sur ' + suivies.length + '</b> sont dans le vert.' + (P.length ? '' : ' Ta série suit les cartes officielles.') + '</p>' +
      (P.length ? '<ol>' + P.map(function (s) { return '<li>' + (s.cartes.length ? '<button type="button" class="sr-lien" data-sr-f="' + filtreSolution(s) + '">' + esc(s.t) + '</button>' : '<button type="button" class="sr-lien" data-sr-va="' + esc(s.id) + '">' + esc(s.t) + '</button>') + (ex ? ' <span class="sr-muted">' + esc(s.r) + '</span>' : '') + '</li>'; }).join('') + '</ol>' : '') + '</div>';
  }

  // ---------- Solutions et « Si tu fais ça » (points 346, 347, 352) ----------
  var GROUPES = { badges: 'Badges', couleurs: 'Couleurs et coûts', effets: 'Prérequis et effets', parametres: 'Paramètres, attaques, tuiles', pv: 'Points de victoire' }, VISIBLES = 8;
  function boutonsCreer(cle, n) {   // cle : ce que lit specsDe()
    if (!S.dock || !n) return '';
    var s = n > 1 ? 's' : '';
    return '<div class="sr-prep"><button type="button" class="btn btn-g sr-mini" data-sr-prep="' + esc(cle) + '" title="Crée ' + pl(n, 'carte') + ' dans la série : couleur, badges, prix cible verrouillé et rappel de l’effet attendu. Tu remplis le reste.">Préparer ' + n + ' carte' + s + ' à compléter (gratuit)</button>' +
      (window.TMSerieGen ? '<button type="button" class="btn sr-mini tm-paye" data-sr-gen="' + esc(cle) + '" title="Crée ' + pl(n, 'carte') + ' de A à Z, illustration comprise, en arrière-plan, à la fin de la bande.">Carte' + s + ' complète' + s + ' (' + n + ')' + TMSerieGen.prixHtml(n) + '</button>' : '') + '</div>';
  }
  function solution(s, ex) {
    var on = S.coches[s.id], k = s.cartes.length ? filtreSolution(s) : '';
    return '<div class="sr-solu' + (on ? ' on' : '') + (k && filtreOn(k) ? ' filtre' : '') + '" data-sr-s="' + esc(s.id) + '">' + (s.type === 'info' ? '' : '<input type="checkbox" data-sr-coche="' + esc(s.id) + '"' + (on ? ' checked' : '') + ' aria-label="Voir le résultat : ' + esc(s.t) + '" title="Coche pour voir le résultat dans « Si tu fais ça »">') + '<div>' +
      (k ? '<button type="button" class="sr-lien" data-sr-f="' + k + '" title="Ne voir que ces cartes">' + esc(s.t) + '</button>' : '<b>' + esc(s.t) + '</b>') + (ex ? ' <span class="sr-effort">' + GROUPES[s.grp] + '</span><div class="sr-res">' + esc([s.r, s.suite].filter(Boolean).join('. ')) + '</div>' : '') +
      (s.type === 'creer' ? boutonsCreer('s:' + s.id, s.n) : '') + '</div><button type="button" class="sr-non" data-sr-non="' + esc(s.id) + '" title="Range cette solution dans « Solutions écartées », pour cette série seulement. Tu peux la remettre quand tu veux.">Impossible / je ne veux pas</button></div>';
  }
  // 370 : les plus graves en haut. 371 : les solutions écartées sont rangées à part, repliées.
  function htmlSolutions(o, L, tout) {
    var ex = expert(), e = ecartees(), non = tout.filter(function (s) { return e[s.id]; }), n = ex ? L.length : VISIBLES, h = L.slice(0, n).map(function (s) { return solution(s, ex); }).join(''), suite = L.slice(n);
    if (suite.length) h += '</div><details class="sr-autres" data-sr-d="solus"' + (S.ouverts.solus || suite.some(function (s) { return S.coches[s.id]; }) ? ' open' : '') + '><summary>Voir les ' + suite.length + ' autres solutions</summary><div class="sr-lsolu">' + suite.map(function (s) { return solution(s, ex); }).join('') + '</div></details><div>';
    var d = non.length ? '<details class="sr-autres sr-ecartees" data-sr-d="ecart"' + (S.ouverts.ecart ? ' open' : '') + '><summary>Solutions écartées (' + non.length + ')</summary>' + non.map(function (s) { return '<div class="sr-solu"><div>' + esc(s.t) + '</div><button type="button" class="sr-non" data-sr-oui="' + esc(s.id) + '">Remettre</button></div>'; }).join('') + '</details>' : '';
    return '<h4 class="sr-titre">Solutions</h4>' + (L.length ? '<p class="sr-muted">Les plus importantes en haut. Coche ce que tu veux faire : le résultat s’affiche à droite.</p>' : '') + '<div class="sr-solus"><div>' + (L.length ? '<div class="sr-lsolu">' + h + '</div>' : '<p>' + (non.length ? 'Plus rien à corriger, à part les solutions écartées.' : 'Rien à corriger.') + '</p>') + d + '</div>' + (L.length ? htmlSi(o, L) : '') + '</div>';
  }
  function cochees(L) { return L.filter(function (s) { return S.coches[s.id]; }); }
  // La série après les solutions cochées. 373 : autant de cartes à créer que le total des solutions cochées, chacune répond à sa solution.
  function creer(o, base, l) {
    var buts = []; l.forEach(function (s) { for (var i = 0; i < s.n; i++) buts.push(s.but); });
    return K().creations(base, o.R, reglages(), buts);
  }
  var _proj = { cle: '', x: null };
  function projection(o, L) {
    var l = cochees(L), cle = JSON.stringify([l.map(function (s) { return [s.id, s.n]; }), reglages(), S.ref]);
    if (_proj.x && _proj.cle === cle && _proj.P.length === o.P.length && _proj.P.every(function (c, i) { return c === o.P[i]; })) return _proj.x;
    var ret = l.filter(function (s) { return s.type === 'retouche'; }), Q = K().appliquer(o.P, ret), p = creer(o, Q, l.filter(function (s) { return s.type === 'creer'; }));
    _proj = { cle: cle, P: o.P, x: { l: l, ret: ret, p: p, cartes: Q.concat(p.types) } }; return _proj.x;
  }
  // 376 : pastille de couleur avant → après.
  function rond(v) { return '<span class="sr-rond ' + VCL[v] + '" title="' + { ok: 'dans le vert', warn: 'orange', bad: 'rouge' }[v] + '">' + VTX[v] + '</span>'; }
  function valSi(m) { return m.unite === '%' ? fr1(m.serie) : m.unite === 'pv' ? fr2(m.serie / 100) : fr1(m.cnt) + ' sur ' + Math.round(m.ref * m.N / 100); }   // crans et quantités : le nombre voulu grandit avec la série
  function htmlSi(o, L) {
    var x = projection(o, L), rg = reglages(), ex = expert(), h = '<div class="sr-si"><div class="sr-h">Si tu fais ça</div>';
    if (!x.l.length) return h + '<p class="sr-muted">Coche une ou plusieurs solutions : tu verras ici ta série après.</p></div>';
    var av = K().mesures(o.P, o.R, rg).filter(function (m) { return !m.ignoree; }), ap = K().parId(K().mesures(x.cartes, o.R, rg)); av = av.filter(function (m) { return ap[m.id]; });
    var bouge = av.filter(function (m) { return Math.abs(ap[m.id].serie - m.serie) >= 0.05 && (m.verdict !== 'ok' || ap[m.id].verdict !== 'ok'); }).sort(function (a, b) { return Math.abs(ap[b.id].serie - b.serie) / b.tol.vert - Math.abs(ap[a.id].serie - a.serie) / a.tol.vert; });
    var change = bouge.filter(function (m) { return ap[m.id].verdict !== m.verdict; }), pareil = bouge.filter(function (m) { return ap[m.id].verdict === m.verdict; });
    var n0 = av.filter(function (m) { return m.verdict === 'ok'; }).length, n1 = av.filter(function (m) { return ap[m.id].verdict === 'ok'; }).length, tou = [];
    x.ret.forEach(function (s) { s.cartes.forEach(function (c) { if (tou.indexOf(c) < 0) tou.push(c); }); });
    function l(m) { var a = ap[m.id]; return '<div class="sr-si-l' + (ex ? '' : ' simple') + '"><span>' + esc((m.bloc === 'badge' ? 'Badge ' : '') + nomFiltre(m)) + '</span><span class="sr-si-r">' + rond(m.verdict) + ' → ' + rond(a.verdict) + '</span>' + (ex ? barre(a, m) + '<span>' + valSi(m) + ' → ' + valSi(a) + (m.unite === '%' ? ' %' : '') + '</span>' : '') + '</div>'; }
    h += '<p><b>' + n0 + ' → ' + n1 + '</b> statistiques dans le vert sur ' + av.length + '.<br>' + [tou.length ? pl(tou.length, 'carte') + ' à retoucher' : '', x.p.n ? pl(x.p.n, 'carte') + ' à créer' : ''].filter(Boolean).join(', ') + '.</p>';
    h += change.length ? change.map(l).join('') : '<p class="sr-muted">Aucune statistique ne change de couleur.</p>';
    if (pareil.length) h += '<details class="sr-autres" data-sr-d="pareil"' + (S.ouverts.pareil ? ' open' : '') + '><summary>' + pl(pareil.length, 'statistique') + ' qui bouge' + (pareil.length > 1 ? 'nt' : '') + ' sans changer de couleur</summary>' + pareil.map(l).join('') + '</details>';
    if (x.p.n) h += '<ul class="sr-plan">' + x.p.groupes.map(function (g) { return '<li>' + esc(g.texte) + '</li>'; }).join('') + '</ul>' + boutonsCreer('si', x.p.n);
    return h + '</div>';
  }
  function specsDe(cle) {
    var o = stats(), L = gardees(solutions(o));
    if (cle === 'si') return projection(o, L).p.specs;
    var s = L.filter(function (y) { return 's:' + y.id === cle; })[0];
    return s ? creer(o, o.P, [s]).specs : [];
  }

  // ---------- Mode expert : tableaux détaillés, valeur au barème, listes de cartes ----------
  function ligne(nom, serie, ref, cnt, filtre, extra, v) {
    var t = K().tolerance(ref, tolPct(), S.N); v = v || verdictTol(serie, ref);
    return '<tr class="' + VCL[v] + (filtre ? ' sr-clic' : '') + (filtre && filtreOn(filtre) ? ' sr-on' : '') + '"' + (filtre ? ' data-sr-f="' + esc(filtre) + '"' : '') + ' title="Vert jusqu’à ' + fr1(t.vert) + ' pts d’écart, orange jusqu’à ' + fr1(t.orange) + ' pts' + (filtre ? '. Clique pour ne voir que ces cartes' : '') + '">' +
      '<td>' + VTX[v] + ' ' + esc(nom) + '</td><td>' + cnt + '</td><td>' + fr1(serie) + ' %</td><td>' + fr1(ref) + ' %</td><td>' + sgn(serie - ref, ' pts') + '</td>' + (extra !== undefined ? '<td>' + extra + '</td>' : '') + '</tr>';
  }
  function tableau(titre, premier, lignes, plus) { return '<div class="sr-bloc"><div class="sr-h">' + titre + '</div><table class="sr-t"><tr>' + [premier, 'Cartes', 'Série', 'Officiel', 'Écart'].concat(plus || []).map(function (t) { return '<th>' + t + '</th>'; }).join('') + '</tr>' + lignes.join('') + '</table></div>'; }
  function f1(nom, k, fn) { return filtreDe(k, nom, fn); }
  function htmlExpert(o, M) {
    var h = [], N = o.N, R = o.R, m = K().parId(M);
    function l(id, nom) { var x = m[id]; return ligne(nom || x.nom, x.serie, x.ref, x.cnt, filtreDe(id, nomFiltre(x), function (c) { return x.val(c) > 0; }), undefined, x.verdict); }
    h.push(tableau('Badges (' + esc(REFS[S.ref]) + ', ' + R.badges.n + ' cartes officielles)', 'Badge', M.filter(function (x) { return x.bloc === 'badge'; }).sort(function (a, b) { return Math.abs(b.ecart) - Math.abs(a.ecart); }).map(function (x) { return l(x.id); }).concat([
      '<tr class="sr-na sr-clic' + (filtreOn('b:wild') ? ' sr-on' : '') + '" data-sr-f="' + f1('Joker', 'b:wild', function (c) { return aBadge(c, 'wild'); }) + '"><td>— Joker (compté à part)</td><td>' + o.joker + '</td><td>' + fr1(pc(o.joker, N)) + ' %</td><td>' + fr1(o.jokerRef) + ' %</td><td></td></tr>'])));
    h.push(tableau('Nombre de badges par carte', 'Badges', ['n:0', 'n:1', 'n:2', 'n:3'].map(function (k) { return l(k); })));
    // Point 182 : coût affiché en haut à gauche de la carte.
    function kv(nom, v, ref, vd) { return '<span class="' + VCL[vd] + 'txt">' + VTX[vd] + ' ' + nom + ' <b>' + fr1(v) + ' M€</b> (officiel ' + fr1(ref) + ')</span>'; }
    h.push(tableau('Coût affiché (' + pl(o.cout.n, 'carte') + ')', 'Tranche', ['c:0', 'c:1', 'c:2', 'c:3'].map(function (k) { return l(k); })).replace('<table', '<div class="sr-kv">' + (o.cout.n ? kv('Moyenne', o.cout.moy, R.cout.moy, o.cout.vMoy) + kv('Médiane', o.cout.med, R.cout.med, o.cout.vMed) + '<span>Min <b>' + o.cout.min + ' M€</b> (officiel ' + R.cout.min + ')</span><span>Max <b>' + o.cout.max + ' M€</b> (officiel ' + R.cout.max + ')</span>' : 'Aucune carte avec un coût.') + '</div><table'));
    h.push(htmlValeur(o));
    h.push(tableau('Couleur de carte', 'Couleur', ['k:vert', 'k:bleu', 'k:rouge'].map(function (k) { return l(k); })));
    h.push(tableau('Effets (une carte peut compter plusieurs fois)', 'Effet', M.filter(function (x) { return x.bloc === 'effet'; }).map(function (x) { return l(x.id); })));
    h.push(tableau('Prérequis', 'Type', [ligne('Cartes avec un prérequis', o.req.serie, o.req.ref, o.req.cnt, f1('Avec prérequis', 'r:tous', function (c) { return !!c.req; })), l('r:min', '· Minimum, dont :')].concat(o.req.types.filter(function (t) { return t.k !== 'maximum'; }).map(function (t) { return ligne('·· ' + t.nom, t.serie, t.ref, t.cnt, f1('Prérequis ' + t.nom, 'r:' + t.k, function (c) { return c.req === t.k; })); }), [l('r:max', '· Maximum')])));
    h.push(tableau('Cartes à PV', 'PV', [ligne('Cartes qui donnent des PV', o.pv.serie, o.pv.ref, o.pv.cnt, f1('Donnent des PV', 'v:tous', function (c) { return !!c.pvK; }))].concat(o.pv.types.map(function (t) { return ligne('· ' + t.nom, t.serie, t.ref, t.cnt, f1(t.nom, 'v:' + t.k, function (c) { return c.pvK === t.k; })); }))));
    // Point 351 : redondant avec les paramètres, les PV et la production : replié.
    h.push('<details class="sr-bloc" data-sr-d="acc"' + (S.ouverts.acc ? ' open' : '') + '><summary class="sr-h">Accélération de la partie</summary>' + tableau('', 'Famille', o.acc.map(function (a) { return ligne(a.nom, a.serie, a.ref, a.cnt, f1(a.nom.split(' (')[0], 'a:' + a.k, function (c) { return c.famille === a.k; })); })) +
      '<p class="' + VCL[o.crans.verdict] + 'txt">' + VTX[o.crans.verdict] + ' ' + o.crans.total + ' crans de paramètres pour ' + pl(N, 'carte') + ' ; il en faudrait ' + Math.round(o.crans.attendu) + '. Une partie demande ' + o.crans.besoin + ' crans en tout. ' + (o.crans.verdict === 'ok' ? 'Rythme comparable aux cartes officielles.' : o.crans.sens === 'rapide' ? 'Tes cartes feront finir les parties un peu plus tôt.' : 'Tes cartes feront durer les parties un peu plus longtemps.') + '</p></details>');
    return '<h4 class="sr-titre">Tableaux détaillés</h4><div class="sr-grille large">' + h.join('') + '</div>';
  }
  // Points 348, 349 et 352 : valeur au barème. Un très gros écart vient d'une carte mal lue par le site, pas d'une carte ratée : ces cartes
  // sont laissées de côté et ne sont jamais montrées du doigt. ecart = valeur − (coût + 3 M€) : positif = carte plus forte que son prix.
  function htmlValeur(o) {
    var v = o.valeur; if (!v.n) return '<div class="sr-bloc"><div class="sr-h">Valeur au barème du site</div><p class="sr-muted">Aucune carte évaluée.</p></div>';
    var a = Math.abs(v.ecartMoy), m1 = fr1(a) + ' M€', phrase = v.vMoy === 'ok' ? 'Dans l’ensemble, tes cartes sont à leur juste prix.' : v.ecartMoy > 0 ? 'Dans l’ensemble, tes cartes sont ' + (v.vMoy === 'warn' ? 'un peu ' : '') + 'trop fortes pour leur prix, d’environ ' + m1 + ' par carte.' : 'Dans l’ensemble, tes cartes sont ' + (v.vMoy === 'warn' ? 'un peu ' : '') + 'trop chères pour ce qu’elles font, d’environ ' + m1 + ' par carte.';
    function r(nom, val, lecture, vd) { return '<tr' + (vd ? ' class="' + VCL[vd] + '"' : '') + '><td>' + (vd ? VTX[vd] + ' ' : '') + nom + '</td><td><b>' + val + '</b></td><td class="sr-muted">' + lecture + '</td></tr>'; }
    function lect(e) { return Math.abs(e) < 0.05 ? 'pile au prix' : e > 0 ? 'les cartes valent plus que leur prix' : 'les cartes valent moins que leur prix'; }
    return '<div class="sr-bloc" id="sr-valeur"><div class="sr-h">Valeur au barème du site</div><p class="' + VCL[v.vMoy] + 'txt"><b>' + phrase + '</b></p><table class="sr-t">' +
      r('Valeur moyenne', fr1(v.moy) + ' M€', 'ce que valent les effets d’une carte, à comparer au prix moyen de ' + fr1(v.prixMoy) + ' M€ (coût + 3 M€ pour l’acheter)') + r('Valeur médiane', fr1(v.med) + ' M€', 'la moitié de tes cartes vaut plus, l’autre moitié moins') +
      r('Écart moyen au prix', sgn(v.ecartMoy, ' M€'), lect(v.ecartMoy), v.vMoy) + r('Écart médian au prix', sgn(v.ecartMed, ' M€'), 'pour une carte typique : ' + lect(v.ecartMed), v.vMed) +
      r('Cartes à plus de 1 M€ de leur prix', v.horsEq, 'normal : le barème est une estimation, et les cartes officielles aussi s’en écartent') + '</table>' +
      '<p class="sr-muted">' + pl(v.n, 'carte') + ' comptée' + (v.n > 1 ? 's' : '') + '.' + (v.malLues ? ' ' + pl(v.malLues, 'carte') + ' laissée' + (v.malLues > 1 ? 's' : '') + ' de côté : le site lit mal leur effet (écart de plus de ' + ECART_LU + ' M€), ça ne veut pas dire qu’elles sont déséquilibrées.' : '') + (v.nonEval ? ' ' + pl(v.nonEval, 'carte') + ' avec un élément absent du barème, laissée' + (v.nonEval > 1 ? 's' : '') + ' de côté aussi.' : '') + '</p></div>';
  }
  function bandeau(N) {
    if (N < 20) return '<div class="sr-band bad">Série très petite (' + pl(N, 'carte') + ' projet) : résultats peu fiables.</div>';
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
  function htmlIA() {
    var h = '<div class="sr-ia"><button class="btn btn-g" type="button" id="sr-ia"' + (S.ia.busy ? ' disabled' : '') + '>🤖 Proposer des pistes' + (window.TMCost ? ' ' + TMCost.indice('serie') : '') + '</button>' +
      (S.ia.busy ? ' <span class="sr-muted">Claude réfléchit… <button class="btn btn-g sr-mini" type="button" id="sr-ia-stop">Annuler</button></span>' : '') + ' <span class="sr-muted">Facultatif : idées de cartes précises, à partir des chiffres ci-dessus.</span></div>';
    if (S.ia.err) h += '<p class="sr-badtxt">⚠️ ' + esc(S.ia.err) + '</p>';
    if (S.ia.res) h += '<div class="sr-iares">' + (S.ia.res.pistes || []).map(function (p, i) { return '<div class="sr-solu"><div><b>' + (i + 1) + '. ' + esc(p.titre) + '</b>' + (p.cartes ? ' <span class="sr-effort">' + esc(p.cartes) + '</span>' : '') + '<div>' + esc(p.idee) + '</div>' + (p.resultat ? '<div class="sr-res">' + esc(p.resultat) + '</div>' : '') + '</div></div>'; }).join('') + '</div>';
    return h;
  }
  // ---------- La fenêtre : réglages en haut (gardés pendant qu'on déplace le curseur), puis tout le reste ----------
  function htmlTete(o) {
    var ex = expert(), h = [], assez = o.R && o.N >= minCartes();
    h.push('<div class="sr-top">' + (S.dock ? '<span>Série <b>' + esc(S.dock.code) + '</b>, ' + pl(o.N, 'carte') + '</span>' : '') +
      (ex || !S.cartes.length || !assez ? '<label>Référence : <select id="sr-ref">' + Object.keys(REFS).map(function (k) { return '<option value="' + k + '"' + (S.ref === k ? ' selected' : '') + '>' + REFS[k] + '</option>'; }).join('') + '</select></label>' : '') +
      (S.dock ? '' : '<button class="btn btn-p" type="button" id="sr-add">📂 Ajouter des fichiers (RAW ou images)</button>' + (S.cartes.length ? '<button class="btn btn-g" type="button" id="sr-vider">🗑 Tout retirer</button>' : '')) +
      '<input type="file" id="sr-files" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" multiple style="display:none">' +
      (assez ? '<label class="sr-curseur" title="Écart accepté avec les cartes officielles. À gauche : très sévère, plus de cartes à corriger. À droite : large.">Tolérance <input type="range" id="sr-tol" min="' + TOL_MIN + '" max="' + TOL_MAX + '" step="1" value="' + tolPct() + '"><b id="sr-tol-v">' + tolPct() + ' %</b></label>' : '') +
      (assez ? '<button type="button" class="as-btn alt tm-expert' + (ex ? ' on' : '') + '" id="sr-expert" aria-pressed="' + ex + '" title="' + (ex ? 'Revenir à l’essentiel' : 'Tous les détails : chiffres, « dont », PV, production, actions, tuiles, tableaux') + '">' + (ex ? 'Mode expert : activé' : 'Mode expert : désactivé') + '</button>' : '') + '</div>');
    if (!S.dock) h.push('<p class="sr-muted">Tout est calculé ici, gratuitement, sans IA. Tu peux aussi glisser des fichiers dans cette fenêtre ; une carte rechargée remplace l’ancienne. La carte en cours n’est pas touchée.</p>');
    if (S.msg) h.push('<p class="sr-msg">' + esc(S.msg) + '</p>');
    return h.join('');
  }
  function htmlSuite(o) {
    if (!S.cartes.length) return '<div class="sr-vide">Charge les fichiers de ta série (ou de toutes tes cartes), RAW ou images : « 📂 Ajouter des fichiers (RAW ou images) ».</div>';
    if (!o.R) return '<p class="sr-badtxt">Référence officielle absente (fichier equilibrage/reference-serie.js).</p>';
    var autres = [o.preludes.length ? pl(o.preludes.length, 'prélude') : '', o.corpos.length ? pl(o.corpos.length, 'corporation') : '', o.illisibles.length ? pl(o.illisibles.length, 'fichier') + ' illisible' + (o.illisibles.length > 1 ? 's' : '') : ''].filter(Boolean).join(', ');
    var h = [bandeau(o.N), S.dock && !autres ? '' : '<p class="sr-muted">' + pl(o.N, 'carte') + ' projet dans les statistiques' + (autres ? ' ; à part : ' + autres : '') + '.</p>', htmlImages()];
    FILTRES = {};
    if (o.N < minCartes()) return h.join('') + '<div class="sr-band bad">Il faut au moins ' + MIN_CARTES + ' cartes projet pour analyser une série (ici ' + o.N + '). Sur si peu de cartes, les statistiques ne servent à rien.</div>' + htmlListes(o);
    var rg = reglages(), M = K().mesures(o.P, o.R, rg), tout = solutions(o), L = S.solus = gardees(tout), ex = expert();
    // Un filtre posé en Mode expert reste valable en Mode normal, même si sa ligne n'y est pas.
    if (!ex) { rg.simple = false; K().mesures(o.P, o.R, rg).forEach(function (m) { filtreDe(m.id, nomFiltre(m), function (c) { return m.val(c) > 0; }); }); }
    var jauges = htmlJauges(o, M, tout, ex), detail = ex ? htmlExpert(o, M) : '', sol = htmlSolutions(o, L, tout); S.pvM = K().parId(M)['pv:total'];
    S.filtres = S.filtres.filter(function (k) { return FILTRES[k]; });   // solution terminée : son filtre s'en va
    h.push(htmlResume(o, M, L, ex), htmlConcernees(o), jauges, sol, detail, ex ? htmlIA() + htmlListes(o) : '');
    return h.join('');
  }
  function rendre(garderTete) {
    bati();
    S.vals = {};
    var o = stats(), b = $('sr-body'), m = b.closest('.modal'), y = m ? m.scrollTop : 0; S.N = o.N;
    if (!$('sr-tete')) b.innerHTML = '<div id="sr-tete"></div><div id="sr-suite"></div>';
    var av = S.filtres.length;
    var suite = htmlSuite(o); if (S.filtres.length !== av && o.R && o.N >= minCartes()) suite = htmlSuite(o);
    if (garderTete !== true) { $('sr-tete').innerHTML = htmlTete(o); brancherTete(); }
    $('sr-suite').innerHTML = suite;
    brancher();
    if (m) m.scrollTop = y;
    majRetour(); S.derniers = S.vals;
  }
  var _tolT = null;
  function brancherTete() {
    if ($('sr-ref')) $('sr-ref').onchange = function () { S.ref = this.value; S.ia.res = null; S.avant = null; rendre(); };
    if ($('sr-add')) $('sr-add').onclick = function () { $('sr-files').click(); };
    $('sr-files').onchange = function () { var f = this.files; charger(f).then(function () { $('sr-files') && ($('sr-files').value = ''); }); };
    if ($('sr-vider')) $('sr-vider').onclick = function () { S.cartes = []; S.filtres = []; S.coches = {}; S.ia.res = null; S.msg = ''; rendre(); };
    if ($('sr-expert')) $('sr-expert').onclick = function () { setExpert(!expert()); rendre(); };
    if ($('sr-tol')) $('sr-tol').oninput = function () { lsSet(LS_TOL, String(this.value)); $('sr-tol-v').textContent = this.value + ' %'; clearTimeout(_tolT); _tolT = setTimeout(function () { S.avant = null; rendre(true); }, 120); };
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
    tous('[data-sr-va]', function (el) { el.onclick = function () { var x = b.querySelector('[data-sr-s="' + el.getAttribute('data-sr-va') + '"]'); if (x) { var dt = x.closest('details'); if (dt) dt.open = true; x.scrollIntoView({ block: 'center' }); x.classList.add('vu'); setTimeout(function () { x.classList.remove('vu'); }, 1600); } }; });
    tous('[data-sr-d]', function (el) { el.ontoggle = function () { S.ouverts[el.getAttribute('data-sr-d')] = el.open; }; });
    if ($('sr-tout')) $('sr-tout').onclick = function () { S.filtres = []; rendre(); };
    tous('[data-sr-c]', function (el) { el.onchange = function () { corriger(el); }; });
    if ($('sr-ia')) $('sr-ia').onclick = pistesIA;
    tous('[data-sr-ouvrir]', function (el) { el.onclick = function (ev) { ev.preventDefault(); ouvrirCarteSerie(el.getAttribute('data-sr-ouvrir')); }; });
    tous('[data-sr-prep]', function (el) { el.onclick = function () { preparer({ specs: specsDe(el.getAttribute('data-sr-prep')) }); }; });
    tous('[data-sr-gen]', function (el) { el.onclick = function () { var l = specsDe(el.getAttribute('data-sr-gen')); if (l.length && S.dock && window.TMSerieGen) TMSerieGen.creer(S.dock.code, l); }; });
    filtrerBande();
    if ($('sr-ia-stop')) $('sr-ia-stop').onclick = function () { if (S.ia.abort) S.ia.abort.abort(); };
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
      var tags = k.tags || r.tags.map(function (t) { return t.cle; }), tagsC = [['', '—']].concat(blockList.filter(function (b) { return b.putUnder === 'tags' && !b.hidden && !(b.text && /otherbg/.test(b.text)); }).map(function (b) { return ['tags/' + b.src, b.fr || b.src]; }));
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
    recalculer(rec); S.ia.res = null; rendre();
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
  function aggrave(code, id, avant, apres) {
    var R = REF(); if (!R || !avant || !apres || groupe(avant) !== 'projet' || groupe(apres) !== 'projet') return Promise.resolve([]);
    return evaluerAutres(code, id).then(function (P) {
      if (P.length + 1 < minCartes()) return [];
      var rg = reglages(), a = K().parId(K().mesures(P.concat([avant]), R, rg));
      return K().mesures(P.concat([apres]), R, rg).filter(function (m) { var x = a[m.id]; return !m.ignoree && m.verdict !== 'ok' && (x ? Math.abs(m.cnt - x.cnt) > 1e-9 && Math.abs(m.ecart) > Math.abs(x.ecart) + 1e-9 : m.ecart > 0); })
        .sort(function (x, y) { return Math.abs(y.ecart) / y.tol.vert - Math.abs(x.ecart) / x.tol.vert; }).map(function (m) { return { id: m.id, nom: (m.bloc === 'badge' ? 'Badge ' : m.sous ? '' : PREFIXE[m.bloc] || '') + (m.sous ? nomFiltre(m) : m.nom), trop: m.ecart > 0 }; });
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
    if (!S.dock || codeSerie() !== String(code).toUpperCase()) S.filtres = [];   // même série : le filtre en cours reste (368)
    S.ferme = false; S.dock = { code: code, ids: ids.slice() }; S.cartes = []; S.coches = {}; S.modifs = {}; S.ia.res = null; S.msg = ''; S.avant = null;
    var o = $('serie-overlay'); o.classList.add('sr-dock'); o.classList.remove('hidden'); placerDock();
    return lireCartesSerie(ids).then(function (l) { l.forEach(function (x) { S.modifs[x.id] = x.modifie; }); return charger(l, true); });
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
  // 380 : pendant qu'on retouche une carte, le bouton « Revenir à l'analyse » montre le total de PV de la série, en direct.
  function majRetour() {
    var b = $('sr-retour'), m = S.pvM; if (!b) return;
    b.innerHTML = 'Revenir à l’analyse' + (m && S.vals ? '<small>PV par carte : ' + fr2(m.serie / 100) + ' (officiel ' + fr2(m.ref / 100) + ')' + (S.avant && S.avant['pv:total'] !== undefined && Math.abs(m.serie - S.avant['pv:total']) >= 0.05 ? (m.serie > S.avant['pv:total'] ? ' ▲' : ' ▼') : '') + '</small>' : '');
  }
  function reduire(oui) {
    S.reduit = !!oui && !!S.dock;
    var b = $('sr-retour');
    if (!S.reduit) { if (b) b.remove(); return; }
    $('serie-overlay').classList.add('hidden');
    if (b) return;
    b = document.createElement('button'); b.type = 'button'; b.id = 'sr-retour'; b.className = 'btn btn-p';
    b.onclick = function () { reduire(false); $('serie-overlay').classList.remove('hidden'); placerDock(); rendre(); };
    document.body.appendChild(b); majRetour();
  }
  document.addEventListener('click', function (e) {
    if (!S.dock || S.reduit || S.ferme || !e.target.closest) return;
    var v = e.target.closest('#lot-bande .lb-v[data-id]'); if (v && !e.target.closest('.lb-ok, .lb-coche, .lb-x')) reduire(true);
  }, true);
  function ouvrirCarteSerie(id) {
    if (!window.TMSeries || !window.TMCartes) return;
    if (S.dock) reduire(true); else $('serie-overlay').classList.add('hidden');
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
      TMSeries.cartesDeLaSerie(S.dock.code).then(function (l) {
        if (!S.dock) return;
        var prets = l.filter(function (c) { return !c.attente && c.json; }), ids = prets.map(function (c) { return c.id; }), avant = S.cartes.length;
        S.dock.ids = ids;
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
  // ---------- Bouton facultatif « Proposer des pistes » (Claude reçoit les chiffres calculés ici) ----------
  var SCHEMA_IA = { type: 'object', additionalProperties: false, required: ['pistes'], properties: { pistes: { type: 'array', items: { type: 'object', additionalProperties: false,
    required: ['titre', 'idee', 'cartes', 'resultat'], properties: { titre: { type: 'string' }, idee: { type: 'string' }, cartes: { type: 'string' }, resultat: { type: 'string' } } } } } };
  function resumeTexte(o) {
    var L = ['Référence : ' + REFS[S.ref] + '. Série : ' + o.N + ' cartes projet, ' + o.preludes.length + ' préludes, ' + o.corpos.length + ' corporations.'];
    L.push('Badges (série % / officiel %) : ' + o.badges.map(function (b) { return b.nom + ' ' + fr1(b.serie) + '/' + fr1(b.ref); }).join(' ; ') + '.');
    L.push('Badges par carte 0/1/2/3+ : ' + o.parCarte.map(function (p) { return fr1(p.serie) + '/' + fr1(p.ref); }).join(' ; ') + '.');
    L.push('Coût affiché : médiane ' + fr1(o.cout.med) + ' (officiel ' + fr1(o.R.cout.med) + '), moyenne ' + fr1(o.cout.moy) + ' (officiel ' + fr1(o.R.cout.moy) + ').');
    L.push('Les cartes sont considérées comme équilibrées : ne propose jamais de changer un coût. Ce que le site calcule : ' + solutions(o).map(function (x) { return x.t; }).join(' ; ') + '.');
    L.push('Couleurs : ' + o.couleur.map(function (c) { return c.nom + ' ' + fr1(c.serie) + '/' + fr1(c.ref); }).join(' ; ') + '. Profil : ' + o.profil.map(function (p) { return p.nom + ' ' + fr1(p.serie) + '/' + fr1(p.ref); }).join(' ; ') + '.');
    L.push('Prérequis ' + fr1(o.req.serie) + '/' + fr1(o.req.ref) + ' ; PV ' + fr1(o.pv.serie) + '/' + fr1(o.pv.ref) + ' ; accélération ' + o.acc.map(function (a) { return a.k + ' ' + fr1(a.serie) + '/' + fr1(a.ref); }).join(' ; ') + ' ; crans par carte ' + fr1(o.crans.parCarte) + '/' + fr1(o.crans.ref) + '.');
    L.push('Cartes de la série : ' + o.P.map(function (c) { return (c.titre || c.fichier) + ' [' + (KIND_COUL[c.kind] || '') + ', ' + (c.cout !== null ? c.cout + ' M€' : 'sans coût') + ', ' + ((c.tags || []).map(function (t) { return BADGE_FR[t] || t; }).join('+') || 'sans badge') + ']'; }).join(' ; ') + '.');
    return L.join('\n');
  }
  function pistesIA() {
    var sh = window.TMImport && TMImport.shared, o = stats();
    if (!sh || !o.N) return;
    var key = lsGet(sh.lsKey);
    if (!key) { S.ia.err = 'Ajoute ta clé API Claude dans ⚙️ Paramètres → Clés API.'; rendre(); return; }
    var model = sh.models[lsGet(sh.lsModel)] ? lsGet(sh.lsModel) : 'claude-opus-5-5';
    var sys = 'Tu es un auteur de cartes Terraforming Mars expérimenté (extensions officielles en boîte : base, Vénus, Colonies, Prélude 1 et 2, Turmoil, Promo). ' +
      'Un créateur te donne les statistiques de sa série de cartes, déjà calculées et comparées aux cartes officielles. Ne recalcule rien : propose des pistes CONCRÈTES pour revenir aux statistiques officielles, en français simple.\n' +
      'Donne 5 à 8 pistes réellement différentes (pas des variantes) : idées de cartes nouvelles précises (titre, couleur, coût, badges, effet en vocabulaire officiel français), carte existante à retoucher (nomme-la et dis le changement : badge, prérequis ou effet), ou cartes à combiner.\n' +
      '"titre" = la piste en 4 à 10 mots ; "idee" = 2 ou 3 lignes ; "cartes" = cartes touchées (« 2 nouvelles cartes », « Nom de la carte ») ; "resultat" = effet chiffré attendu (ex. « Animal passe de 0 % à 4,6 % »).';
    S.ia.busy = true; S.ia.err = null; S.ia.abort = new AbortController(); rendre();
    TMClaude.appeler({ key: key, model: model, maxTokens: 4000, effort: 'medium', signal: S.ia.abort.signal, system: function () { return sys; }, schema: function () { return SCHEMA_IA; },
      content: function (avec) { return [{ type: 'text', text: resumeTexte(o) + (avec ? '' : '\n\nRéponds uniquement en JSON conforme à ce schéma : ' + JSON.stringify(SCHEMA_IA)) }]; } })
      .then(function (r) {
        if (!r.res.ok) throw new Error(sh.apiErrorMessage(r.res, r.data));
        var cost = sh.usageCost(model, r.data.usage); sh.addStats(cost); if (window.TMCost) TMCost.noter('serie', cost);
        var txt = (r.data.content || []).filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('');
        var j; try { j = sh.extractJson(txt); } catch (e) { throw new Error('Réponse illisible, réessaie.'); }
        S.ia.res = { pistes: (Array.isArray(j.pistes) ? j.pistes : []).map(function (p) { return { titre: String(p.titre || ''), idee: String(p.idee || ''), cartes: String(p.cartes || ''), resultat: String(p.resultat || '') }; }) };
      })
      .catch(function (e) { if (!(e && e.name === 'AbortError')) S.ia.err = (e && e.message) || String(e); })
      .then(function () { S.ia.busy = false; S.ia.abort = null; if (ouverte()) rendre(); });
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
    m.addEventListener('drop', function (ev) { if (!ev.dataTransfer || !ev.dataTransfer.files || !ev.dataTransfer.files.length) return; ev.preventDefault(); ev.stopPropagation(); m.classList.remove('sr-drop'); charger(ev.dataTransfer.files); });
  }
  function ouvrir() { bati(); if (S.dock) { fermerDock(true); S.cartes = []; S.coches = {}; } $('serie-overlay').classList.remove('hidden'); rendre(); }
  document.addEventListener('click', function (ev) { var t = ev.target && ev.target.closest ? ev.target.closest('.serie-open') : null; if (t) ouvrir(); });


  window.TMSerie = { ouvrir: ouvrir, ouvrirDansBande: ouvrirDansBande, fermerDock: fermerDock, dessinerPrixCible: dessinerPrixCible, preparer: preparer, charger: charger, chargerCalques: function (l) { return charger(l); }, stats: stats, solutions: solutions, planifier: planifier, evaluerIds: evaluerIds, evaluerCarte: evaluerCarte, aggrave: aggrave, MIN_CARTES: MIN_CARTES, expert: expert, setExpert: setExpert, verdict: verdictTol, tolerance: tolerance, etat: function () { return S; }, choisirReference: function (k) { if (REFS[k]) { S.ref = k; if (ouverte()) rendre(); } } };
})();
