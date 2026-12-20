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

  var S = { ref: 'bp', cartes: [], filtre: null, tri: 'nom', ia: { busy: false, res: null, err: null, abort: null }, msg: '' };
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
  function evaluer(couches) {
    return dansBacASable(couches, function () {
      var E = window.TMErgo, TB = window.TMBalance, out = { titre: '' };
      try { var ro = roles(); if (ro.title && aLayers[ro.title]) out.titre = String(aLayers[ro.title].data || '').trim(); } catch (e) { console.warn("[TM]", e); }
      // Même préparation que l'onglet ⚖️ Équilibrage : éléments « adversaire » (0 au barème) mis de côté.
      var inp = E.balanceInput(), r = JSON.parse(JSON.stringify(inp.r));
      r.items = (r.items || []).filter(function (it) { return it.key !== 'zero'; });
      try { TB.applyManual(r); } catch (e) { console.warn("[TM]", e); }
      var c = TB.compute(r);
      out.kind = r.kind; out.cout = typeof r.cost === 'number' ? r.cost : null;
      out.tags = (r.tags || []).slice();
      if (r.kind === 'event' && out.tags.indexOf('event') < 0) out.tags.push('event');
      var f = { production: false, pv: false, parametres: false, ressources: false, tuiles: false, moteur: !!r.engine }, crans = 0, pvFixe = 0;
      (r.items || []).forEach(function (it) {
        var k = it.key, q = Number(it.qty) || 0;
        if (k === 'other' || k === 'zero') return;
        if (/^prod_/.test(k)) { if (q > 0) f.production = true; return; }
        if (k === 'vp') { pvFixe += q; return; }
        if (PARAM[k]) { if (q > 0) { f.parametres = true; if (k !== 'tr') crans += (k === 'venus' && !avecVenus()) ? 0 : q; } return; }
        if (TUILE[k]) { if (q > 0) f.tuiles = true; return; }
        if (MOTEUR[k]) { f.moteur = true; return; }
        if (q > 0) f.ressources = true;
      });
      if (r.scaling && /production/i.test(r.scaling.label || '')) f.production = true;
      var pvRes = !!r.vpPerRes, pvEch = !!(r.scaling && r.scaling.vp);
      f.pv = pvFixe !== 0 || pvRes || pvEch;
      out.pvK = !f.pv ? '' : pvRes ? 'ressource' : pvEch ? 'autre' : pvFixe < 0 ? 'negatif' : pvFixe >= 3 ? '3+' : String(Math.round(pvFixe));
      out.f = f; out.crans = crans;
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
  // Points 180, 181 et 183 : tolérance PROPORTIONNELLE à la valeur officielle (plus de « pixel perfect ») :
  //   vert si l'écart ≤ 6 % de la valeur officielle (au moins 1 point), orange jusqu'à 15 % (au moins 2,5 points), rouge au-delà.
  //   Ex. officiel 50 % : vert de 47 à 53 ; 36 % : 33,8 à 38,2 ; 5 % : 4 à 6. Même règle pour les moyennes et médianes.
  var TOL_VERT = 0.06, TOL_VERT_MIN = 1, TOL_ORANGE = 0.15, TOL_ORANGE_MIN = 2.5;
  function tolerance(ref) { var r = Math.abs(Number(ref) || 0); return { vert: Math.max(TOL_VERT * r, TOL_VERT_MIN), orange: Math.max(TOL_ORANGE * r, TOL_ORANGE_MIN) }; }
  function verdictTol(serie, ref) { var d = Math.abs(serie - ref), t = tolerance(ref); return d <= t.vert + 1e-9 ? 'ok' : d <= t.orange + 1e-9 ? 'warn' : 'bad'; }
  function badgesDe(c) { return (c.tags || []).filter(function (t) { return t !== 'wild'; }); }
  function aBadge(c, b) { var t = c.tags || []; return b === 'none' ? !t.length : t.indexOf(b) >= 0; }
  // Nombre de cartes à changer pour revenir au ratio officiel p (N cartes, c portent le badge).
  function aAjouter(cnt, N, p) { return p >= 1 ? 0 : Math.max(0, Math.round((p * N - cnt) / (1 - p))); }
  function aRetirer(cnt, N, p) { return Math.max(0, Math.round(cnt - p * N)); }
  function stats() {
    var R = REF(), P = S.cartes.filter(function (c) { return groupe(c) === 'projet'; }), N = P.length, o = { N: N, P: P, R: R };
    if (!R) return o;
    var RB = R.badges;
    // Badges.
    o.badges = BADGES.filter(function (b) { return b[0] !== 'venus' || avecVenus() || P.some(function (c) { return aBadge(c, 'venus'); }); }).map(function (b) {
      var cnt = P.filter(function (c) { return aBadge(c, b[0]); }).length, ps = pc(cnt, N), po = pc(RB[b[0]] || 0, RB.n), p = po / 100;
      var plus = ps < po ? aAjouter(cnt, N, p) : 0, moins = ps > po ? aRetirer(cnt, N, p) : 0, k = Math.max(plus, moins);
      var v = verdictTol(ps, po);
      if (v === 'ok') { plus = 0; moins = 0; k = 0; }
      else if (!plus && !moins) { if (ps < po) plus = 1; else moins = 1; k = 1; }   // hors tolérance : au moins une carte à changer
      return { k: b[0], nom: b[1], cnt: cnt, serie: ps, ref: po, ecart: ps - po, plus: plus, moins: moins, cartes: k, verdict: v };
    }).sort(function (a, b) { return Math.abs(b.ecart) - Math.abs(a.ecart); });
    o.joker = P.filter(function (c) { return aBadge(c, 'wild'); }).length;
    o.jokerRef = pc(RB.wild || 0, RB.n);
    // Badges par carte.
    o.parCarte = [0, 1, 2, 3].map(function (i) { var n = P.filter(function (c) { var l = badgesDe(c).length; return i < 3 ? l === i : l >= 3; }).length; return { k: i, cnt: n, serie: pc(n, N), ref: R.badgesParCarte[i] }; });
    // Coût affiché.
    var couts = P.filter(function (c) { return c.cout !== null && c.cout !== undefined; }).map(function (c) { return c.cout; });
    o.cout = { n: couts.length, min: couts.length ? Math.min.apply(null, couts) : null, max: couts.length ? Math.max.apply(null, couts) : null, moy: moy(couts), med: med(couts),
      vMoy: couts.length ? verdictTol(moy(couts), R.cout.moy) : 'ok', vMed: couts.length ? verdictTol(med(couts), R.cout.med) : 'ok',
      tranches: [[0, 9], [10, 19], [20, 29], [30, 999]].map(function (b, i) { var n = couts.filter(function (v) { return v >= b[0] && v <= b[1]; }).length; return { k: i, cnt: n, serie: pc(n, couts.length), ref: R.cout.tranches[i] }; }) };
    // Valeur du barème.
    var ev = P.filter(evaluee);
    o.valeur = { n: ev.length, nonEval: P.length - ev.length, moy: moy(ev.map(function (c) { return c.valeur; })), med: med(ev.map(function (c) { return c.valeur; })),
      ecartMoy: moy(ev.map(function (c) { return c.ecart; })), ecartMed: med(ev.map(function (c) { return c.ecart; })),
      horsEq: ev.filter(function (c) { return Math.abs(c.ecart) > 1; }).length };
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
    var cr = P.reduce(function (s, c) { return s + (c.crans || 0); }, 0), need = CRANS_PARTIE + (avecVenus() ? CRANS_VENUS : 0);
    o.crans = { total: cr, parCarte: N ? cr / N : 0, ref: R.crans.parCarte, besoin: need, attendu: R.crans.parCarte * N };
    var rc = o.crans.ref ? o.crans.parCarte / o.crans.ref : 1;
    // Point 181 : même tolérance proportionnelle que les pourcentages (6 % / 15 % de la valeur officielle, sans minimum en points).
    var dc = Math.abs(o.crans.parCarte - o.crans.ref);
    o.crans.verdict = !N || !o.crans.ref ? 'ok' : dc <= 0.06 * o.crans.ref ? 'ok' : dc <= 0.15 * o.crans.ref ? 'warn' : 'bad';
    o.crans.sens = rc > 1 ? 'rapide' : 'lente';
    // Préludes et corporations : comptés à part.
    o.preludes = S.cartes.filter(function (c) { return groupe(c) === 'prelude'; });
    o.corpos = S.cartes.filter(function (c) { return groupe(c) === 'corporation'; });
    o.illisibles = S.cartes.filter(function (c) { return groupe(c) === 'illisible'; });
    o.nonEval = P.filter(function (c) { return !evaluee(c); });
    return o;
  }
  function verdictPct(serie, ref) { return verdictTol(serie, ref); }

  // ---------- Solutions (points 174 et 176) : une dizaine, différentes, chiffrées, classées par effort ----------
  function nomCarte(c) { return '« ' + (c.titre || c.fichier) + ' »' + (codeDe(c) ? ' (' + codeDe(c) + ')' : ''); }
  function solutions(o) {
    var out = [], N = o.N; if (!o.R || !N) return out;
    var manque = o.badges.filter(function (b) { return b.plus > 0 && b.k !== 'none'; }), trop = o.badges.filter(function (b) { return b.moins > 0 && b.k !== 'none'; });
    var R = o.R, medRef = R.cout.med;
    var profilBas = o.profil.filter(function (p) { return p.k !== 'mixte' && p.serie < p.ref; }).sort(function (a, b) { return (a.serie - a.ref) - (b.serie - b.ref); })[0];
    function apres(b, cnt, n) { return b.nom + ' passe de ' + fr1(b.serie) + ' % à ' + fr1(pc(cnt, n)) + ' % (officiel ' + fr1(b.ref) + ' %)'; }
    // 1. Créer des cartes du badge le plus en manque.
    if (manque[0]) {
      var b = manque[0];
      out.push({ t: 'Créer ' + b.plus + ' carte' + (b.plus > 1 ? 's' : '') + ' ' + b.nom, effort: b.plus, cat: 'creer', prep: { n: b.plus, badges: [b.k], cout: Math.round(medRef), couleur: b.k === 'event' ? 'rouge' : '' },
        x: 'Nouvelles cartes avec le badge ' + b.nom + (profilBas ? ', effet de type « ' + profilBas.nom + ' » (le moins représenté)' : '') + ', coût autour de ' + fr1(medRef) + ' M€ (médiane officielle).',
        r: apres(b, b.cnt + b.plus, N + b.plus) + '.' });
    }
    // 2. Retirer le badge le plus en trop sur les cartes qui en ont plusieurs.
    if (trop[0]) {
      var b2 = trop[0], cand = o.P.filter(function (c) { return aBadge(c, b2.k) && badgesDe(c).length >= 2; }).sort(function (a, b) { return badgesDe(b).length - badgesDe(a).length; });
      var k2 = Math.min(b2.moins, cand.length || b2.moins), noms = cand.slice(0, Math.min(3, k2)).map(nomCarte).join(', ');
      out.push({ t: 'Retirer le badge ' + b2.nom + ' de ' + k2 + ' carte' + (k2 > 1 ? 's' : ''), effort: k2, cat: 'retirer', cartes: cand.slice(0, k2),
        x: (noms ? 'En priorité sur les cartes qui ont plusieurs badges : ' + noms + '.' : 'Sur les cartes où le badge colle le moins au thème.') + ' La carte garde ses autres badges.',
        r: apres(b2, b2.cnt - k2, N) + '.' });
    }
    // 3. Échanger un badge en trop contre un badge en manque (corrige deux écarts à la fois).
    if (trop[0] && manque[0]) {
      var bt = trop[0], bm = manque[0], k3 = Math.max(1, Math.min(bt.moins, Math.round((bm.ref / 100) * N - bm.cnt)));
      var c3 = o.P.filter(function (c) { return aBadge(c, bt.k) && !aBadge(c, bm.k); }).slice(0, k3);
      out.push({ t: 'Changer ' + k3 + ' badge' + (k3 > 1 ? 's' : '') + ' ' + bt.nom + ' en ' + bm.nom, effort: k3, cat: 'changer', cartes: c3,
        x: (c3.length ? 'Sur ' + c3.slice(0, 3).map(nomCarte).join(', ') + '. ' : '') + 'Le thème de la carte doit aller avec le nouveau badge (titre, illustration).',
        r: bt.nom + ' ' + fr1(bt.serie) + ' % → ' + fr1(pc(bt.cnt - k3, N)) + ' % ; ' + bm.nom + ' ' + fr1(bm.serie) + ' % → ' + fr1(pc(bm.cnt + k3, N)) + ' %.' });
    }
    // 4. Carte à 3 badges ou plus → 1 badge (si la série a trop de cartes multi-badges).
    var multi = o.P.filter(function (c) { return badgesDe(c).length >= 3; });
    if (multi.length && o.parCarte[3].serie > o.parCarte[3].ref && verdictTol(o.parCarte[3].serie, o.parCarte[3].ref) !== 'ok') {
      var cm = multi[0], tropDe = badgesDe(cm).filter(function (t) { return trop.some(function (b) { return b.k === t; }); });
      out.push({ t: 'Passer ' + nomCarte(cm) + ' de ' + badgesDe(cm).length + ' badges à 1', effort: 1, cat: 'multi', cartes: [cm],
        x: 'Garder le badge le plus utile au thème' + (tropDe.length ? ', retirer d’abord ' + tropDe.map(function (t) { return BADGE_FR[t]; }).join(' et ') + ' (déjà en trop dans la série)' : '') + '.',
        r: 'Cartes à 3 badges ou plus : ' + fr1(o.parCarte[3].serie) + ' % → ' + fr1(pc(o.parCarte[3].cnt - 1, N)) + ' % (officiel ' + fr1(o.parCarte[3].ref) + ' %).' });
    }
    // 5. Retoucher la carte la plus déséquilibrée.
    var ev = o.P.filter(evaluee).sort(function (a, b) { return Math.abs(b.ecart) - Math.abs(a.ecart); });
    if (ev[0] && Math.abs(ev[0].ecart) > 1) {
      var w = ev[0], nc = Math.max(0, (w.cout || 0) + w.ecart);
      out.push({ t: 'Retoucher ' + nomCarte(w), effort: 1, cat: 'retoucher', cartes: [w],
        x: 'La carte la plus déséquilibrée de la série (écart ' + sgn(w.ecart, ' M€') + ') : ' + (w.ecart > 0 ? 'trop forte' : 'trop chère') + '. Changer son coût affiché de ' + (w.cout || 0) + ' à ' + nc + ' M€, ou ' + (w.ecart > 0 ? 'retirer' : 'ajouter') + ' un effet de ' + Math.abs(w.ecart) + ' M€.',
        r: 'Écart moyen de la série : ' + sgn(o.valeur.ecartMoy, ' M€') + ' → ' + sgn(moy(ev.map(function (c) { return c === w ? 0 : c.ecart; })), ' M€') + '.' });
    }
    // 6. Deuxième badge en manque, combiné avec le premier sur les mêmes nouvelles cartes.
    if (manque.length >= 2) {
      var m1 = manque[0], m2 = manque[1], k6 = Math.max(1, Math.min(m1.plus, m2.plus));
      out.push({ t: 'Créer ' + k6 + ' carte' + (k6 > 1 ? 's' : '') + ' ' + m1.nom + ' + ' + m2.nom, effort: k6, cat: 'combiner', prep: { n: k6, badges: [m1.k, m2.k], cout: Math.round(medRef), couleur: m1.k === 'event' || m2.k === 'event' ? 'rouge' : '' },
        x: 'Chaque nouvelle carte porte les deux badges : deux écarts corrigés avec moins de cartes (ex. ' + (m1.k === 'animal' || m2.k === 'animal' ? 'ressource Animal sur une carte Plante' : 'un thème qui réunit ' + m1.nom + ' et ' + m2.nom) + ').',
        r: m1.nom + ' ' + fr1(m1.serie) + ' % → ' + fr1(pc(m1.cnt + k6, N + k6)) + ' % ; ' + m2.nom + ' ' + fr1(m2.serie) + ' % → ' + fr1(pc(m2.cnt + k6, N + k6)) + ' %.' });
    }
    // 7. Couleur de carte.
    var coulE = o.couleur.slice().sort(function (a, b) { return (a.serie - a.ref) - (b.serie - b.ref); })[0];
    if (coulE && coulE.serie < coulE.ref && verdictTol(coulE.serie, coulE.ref) !== 'ok') {
      var k7 = Math.max(1, aAjouter(coulE.cnt, N, coulE.ref / 100));
      out.push({ t: 'Créer ' + k7 + ' carte' + (k7 > 1 ? 's' : '') + ' ' + coulE.nom.toLowerCase() + (k7 > 1 ? 's' : ''), effort: k7, cat: 'couleur', prep: { n: k7, badges: coulE.k === 'rouge' ? ['event'] : [], cout: Math.round(medRef), couleur: coulE.k },
        x: 'La série manque de cartes ' + coulE.nom.toLowerCase() + 's' + (coulE.k === 'rouge' ? ' (événements : effet immédiat, badge Événement)' : coulE.k === 'bleu' ? ' (action ou effet permanent)' : ' (effet immédiat, souvent de la production)') + '.',
        r: 'Cartes ' + coulE.nom.toLowerCase() + 's : ' + fr1(coulE.serie) + ' % → ' + fr1(pc(coulE.cnt + k7, N + k7)) + ' % (officiel ' + fr1(coulE.ref) + ' %).' });
    }
    // 8. Accélération de la partie (crans de paramètres).
    if (o.crans.verdict !== 'ok') {
      var cible = o.crans.ref * N, d8 = Math.round(o.crans.total - cible);
      var cc = o.P.filter(function (c) { return (c.crans || 0) > 0; }).sort(function (a, b) { return b.crans - a.crans; });
      out.push({ t: o.crans.sens === 'rapide' ? 'Ralentir la série : ' + Math.abs(d8) + ' cran' + (Math.abs(d8) > 1 ? 's' : '') + ' de moins' : 'Accélérer la série : ' + Math.abs(d8) + ' cran' + (Math.abs(d8) > 1 ? 's' : '') + ' de plus',
        effort: Math.max(1, Math.min(Math.abs(d8), o.crans.sens === 'rapide' ? cc.length : Math.abs(d8))), cat: 'crans', cartes: o.crans.sens === 'rapide' ? cc.slice(0, 2) : [],
        x: o.crans.sens === 'rapide' ? 'Remplacer des crans de température, d’oxygène ou des océans par de la production' + (cc.length ? ', d’abord sur ' + cc.slice(0, 2).map(nomCarte).join(' et ') : '') + '.' : 'Ajouter des crans de paramètres (température, oxygène, océan) sur des cartes vertes ou rouges, ou un projet du type « Comète ».',
        r: 'Crans par carte : ' + fr1(o.crans.parCarte) + ' → ' + fr1(cible / N) + ' (officiel ' + fr1(o.crans.ref) + ').' });
    }
    // 9. Prérequis.
    var dR = Math.round((o.req.ref - o.req.serie) * N / 100);
    if (Math.abs(dR) >= 1 && verdictTol(o.req.serie, o.req.ref) !== 'ok') {
      var typeR = o.req.types.slice().sort(function (a, b) { return (b.ref - b.serie) - (a.ref - a.serie); })[0];
      var sansReq = o.P.filter(function (c) { return !c.req && (c.valeur || 0) > 0; }).sort(function (a, b) { return (b.ecart || 0) - (a.ecart || 0); });
      out.push({ t: dR > 0 ? 'Ajouter un prérequis à ' + dR + ' carte' + (dR > 1 ? 's' : '') : 'Retirer le prérequis de ' + (-dR) + ' carte' + (dR < -1 ? 's' : ''), effort: Math.abs(dR), cat: 'prerequis', cartes: dR > 0 ? sansReq.slice(0, dR) : [],
        x: dR > 0 ? 'Prérequis de type « ' + (typeR ? typeR.nom.toLowerCase() : 'paramètre global') + ' »' + (sansReq.length ? ', d’abord sur les cartes trop fortes : ' + sansReq.slice(0, 2).map(nomCarte).join(', ') : '') + ' (le prérequis baisse aussi la valeur de la carte).' : 'Sur les cartes dont le prérequis ne colle pas au thème.',
        r: 'Cartes avec prérequis : ' + fr1(o.req.serie) + ' % → ' + fr1(pc(o.req.cnt + dR, N)) + ' % (officiel ' + fr1(o.req.ref) + ' %).' });
    }
    // 10. PV.
    var dP = Math.round((o.pv.ref - o.pv.serie) * N / 100);
    if (Math.abs(dP) >= 1 && verdictTol(o.pv.serie, o.pv.ref) !== 'ok') {
      out.push({ t: dP > 0 ? 'Donner des PV à ' + dP + ' carte' + (dP > 1 ? 's' : '') : 'Retirer les PV de ' + (-dP) + ' carte' + (dP < -1 ? 's' : ''), effort: Math.abs(dP), cat: 'pv',
        x: dP > 0 ? '1 PV (ou 1 PV par ressource sur une carte bleue), en baissant un autre effet de 5 M€ pour garder l’équilibre.' : 'Remplacer les PV par un effet de même valeur (1 PV = 5 M€ au barème).',
        r: 'Cartes à PV : ' + fr1(o.pv.serie) + ' % → ' + fr1(pc(o.pv.cnt + dP, N)) + ' % (officiel ' + fr1(o.pv.ref) + ' %).' });
    }
    // 11. Coût : médiane trop haute ou trop basse.
    if (o.cout.n && o.cout.vMed !== 'ok') {
      var haut = o.cout.med > medRef, k11 = Math.max(1, Math.round(o.cout.n * 0.2));
      out.push({ t: 'Créer ' + k11 + ' carte' + (k11 > 1 ? 's' : '') + (haut ? ' bon marché (moins de 10 M€)' : ' chères (20 M€ et plus)'), effort: k11, cat: 'cout', prep: { n: k11, badges: [], cout: haut ? 6 : 24, couleur: '' },
        x: 'Médiane du coût affiché : ' + fr1(o.cout.med) + ' M€ contre ' + fr1(medRef) + ' M€ officiels. ' + (haut ? 'Petites cartes à effet simple (1 badge, 1 effet).' : 'Grosses cartes de fin de partie (PV, plusieurs crans).'),
        r: 'Médiane attendue après : environ ' + fr1((o.cout.med * o.cout.n + (haut ? 6 : 24) * k11) / (o.cout.n + k11)) + ' M€ (officiel ' + fr1(medRef) + ' M€).' });
    }
    // 12. Badge en manque sur une carte existante sans badge.
    var sansB = o.P.filter(function (c) { return !(c.tags || []).length; });
    var noneE = o.badges.filter(function (b) { return b.k === 'none'; })[0];
    if (manque[0] && sansB.length && noneE && noneE.moins > 0) {
      var c12 = sansB[0];
      out.push({ t: 'Mettre un badge ' + manque[0].nom + ' sur ' + nomCarte(c12), effort: 1, cat: 'ajouterBadge', cartes: [c12],
        x: 'La série a trop de cartes sans badge : celle-ci peut porter le badge qui manque si son thème le permet (le badge vaut 1 M€ au barème).',
        r: manque[0].nom + ' ' + fr1(manque[0].serie) + ' % → ' + fr1(pc(manque[0].cnt + 1, N)) + ' % ; sans badge ' + fr1(noneE.serie) + ' % → ' + fr1(pc(noneE.cnt - 1, N)) + ' %.' });
    }
    // 13. Deuxième badge en trop.
    if (trop[1]) {
      var b13 = trop[1];
      out.push({ t: 'Ne plus créer de carte ' + b13.nom + ' (' + b13.moins + ' en trop)', effort: 0, cat: 'pause',
        x: 'Le badge est déjà au-dessus du ratio officiel : les prochaines cartes de la série prennent d’autres badges ; il revient au ratio après ' + Math.max(1, Math.round(b13.cnt / (b13.ref / 100) - N)) + ' nouvelles cartes sans ' + b13.nom + '.',
        r: apres(b13, b13.cnt, Math.round(b13.cnt / (b13.ref / 100))) + '.' });
    }
    // Une seule solution par catégorie, classées par effort (nombre de cartes touchées), dix au plus.
    var vu = {};
    out = out.filter(function (s) { if (vu[s.cat]) return false; vu[s.cat] = 1; return true; });
    out.sort(function (a, b) { return a.effort - b.effort; });
    return out.slice(0, 10);
  }

  // ---------- Affichage ----------
  var VCL = { ok: 'sr-ok', warn: 'sr-warn', bad: 'sr-bad' }, VTX = { ok: '✔', warn: '≈', bad: '✘' };
  // Point 77 : hausse ▲ / baisse ▼ d'un ratio depuis le calcul précédent (mise à jour en direct dans le panneau).
  function delta(cle, v) {
    if (!S.avant || S.avant[cle] === undefined) return '';
    var d = Math.round((v - S.avant[cle]) * 10) / 10; if (!d) return '';
    return ' <span class="sr-delta ' + (d > 0 ? 'up' : 'down') + '" title="Depuis la dernière modification">' + (d > 0 ? '▲ +' : '▼ −') + fr1(Math.abs(d)) + '</span>';
  }
  function ligne(nom, serie, ref, N, cnt, filtre, extra, verdict) {
    if (S.vals) S.vals[(filtre || '') + '|' + nom] = serie;
    var dl = delta((filtre || '') + '|' + nom, serie);
    var v = verdict || verdictPct(serie, ref, N), on = S.filtre && filtre && S.filtre === filtre, tl = tolerance(ref);
    var aide = 'Tolérance : vert si l’écart ≤ ' + fr1(tl.vert) + ' pts, orange jusqu’à ' + fr1(tl.orange) + ' pts' + (filtre ? '. Cliquer pour voir ces cartes' : '');
    return '<tr class="' + VCL[v] + (filtre ? ' sr-clic' : '') + (on ? ' sr-on' : '') + '"' + (filtre ? ' data-sr-f="' + esc(filtre) + '"' : '') + ' title="' + esc(aide) + '">' +
      '<td>' + VTX[v] + ' ' + esc(nom) + '</td><td>' + (cnt !== undefined && cnt !== null ? cnt : '') + '</td><td>' + fr1(serie) + ' %' + dl + '</td><td>' + fr1(ref) + ' %</td><td>' + sgn(serie - ref, ' pts') + '</td>' + (extra !== undefined ? '<td>' + extra + '</td>' : '') + '</tr>';
  }
  function tableau(titre, tete, lignes) { return '<div class="sr-bloc"><div class="sr-h">' + titre + '</div><table class="sr-t"><tr>' + tete.map(function (t) { return '<th>' + t + '</th>'; }).join('') + '</tr>' + lignes.join('') + '</table></div>'; }
  var FILTRES = {};
  function filtreDe(k, fn) { FILTRES[k] = fn; return k; }
  function htmlStats(o) {
    var h = [], N = o.N, R = o.R;
    FILTRES = {};
    h.push('<p class="sr-muted sr-tol">Tolérance (points 180 et 181) : <span class="sr-oktxt">✔ vert</span> si l’écart à l’officiel ≤ 6 % de la valeur officielle (au moins 1 point), <span class="sr-warntxt">≈ orange</span> jusqu’à 15 % (au moins 2,5 points), <span class="sr-badtxt">✘ rouge</span> au-delà. Survoler une ligne pour voir sa fourchette.</p>');
    // Badges.
    h.push(tableau('🏷️ Badges (référence ' + esc(REFS[S.ref]) + ', ' + R.badges.n + ' cartes officielles) — du plus gros écart au plus petit', ['Badge', 'Cartes', 'Série', 'Officiel', 'Écart', 'Pour revenir au ratio'],
      o.badges.map(function (b) {
        var fix = b.plus ? '+' + b.plus + ' carte' + (b.plus > 1 ? 's' : '') + ' ' + esc(b.nom) : b.moins ? (b.k === 'none' ? 'mettre un badge sur ' : 'retirer le badge de ') + b.moins + ' carte' + (b.moins > 1 ? 's' : '') : 'dans la tolérance';
        return ligne(b.nom, b.serie, b.ref, N, b.cnt, filtreDe('b:' + b.k, function (c) { return aBadge(c, b.k); }), fix, b.verdict);
      }).concat(['<tr class="sr-na' + (S.filtre === 'b:wild' ? ' sr-on' : '') + ' sr-clic" data-sr-f="' + filtreDe('b:wild', function (c) { return aBadge(c, 'wild'); }) + '"><td>— Joker (compté à part, sans verdict)</td><td>' + o.joker + '</td><td>' + fr1(pc(o.joker, N)) + ' %</td><td>' + fr1(o.jokerRef) + ' %</td><td></td><td></td></tr>'])));
    h.push(tableau('🔢 Nombre de badges par carte', ['Badges', 'Cartes', 'Série', 'Officiel', 'Écart'], o.parCarte.map(function (p) {
      return ligne(p.k === 3 ? '3 ou plus' : String(p.k), p.serie, p.ref, N, p.cnt, filtreDe('n:' + p.k, function (c) { var l = badgesDe(c).length; return p.k < 3 ? l === p.k : l >= 3; }));
    })));
    // Coût.
    // Point 182 : la statistique de « valeur » est le COÛT AFFICHÉ de la carte (en haut à gauche), comparé aux cartes officielles.
    function kvT(nom, v, ref, vd) { var tl = tolerance(ref); if (S.vals) S.vals['cout|' + nom] = v; return '<span class="' + VCL[vd] + 'txt" title="Tolérance : vert ±' + fr1(tl.vert) + ', orange ±' + fr1(tl.orange) + '">' + VTX[vd] + ' ' + nom + ' <b>' + fr1(v) + ' M€</b>' + delta('cout|' + nom, v) + ' (officiel ' + fr1(ref) + ')</span>'; }
    var cout = '<div class="sr-bloc"><div class="sr-h">💰 Coût affiché (en haut à gauche de la carte) — ' + o.cout.n + ' carte' + (o.cout.n > 1 ? 's' : '') + '</div><div class="sr-kv sr-kv-g">' +
      (o.cout.n ? kvT('Moyenne', o.cout.moy, R.cout.moy, o.cout.vMoy) + kvT('Médiane', o.cout.med, R.cout.med, o.cout.vMed) : '<span class="sr-muted">Aucune carte avec un coût.</span>') +
      '<span>Min <b>' + (o.cout.min !== null ? o.cout.min + ' M€' : '—') + '</b> (officiel ' + R.cout.min + ')</span><span>Max <b>' + (o.cout.max !== null ? o.cout.max + ' M€' : '—') + '</b> (officiel ' + R.cout.max + ')</span></div>' +
      '<table class="sr-t"><tr><th>Tranche</th><th>Cartes</th><th>Série</th><th>Officiel</th><th>Écart</th></tr>' + o.cout.tranches.map(function (t, i) {
        var b = [[0, 9], [10, 19], [20, 29], [30, 999]][i];
        return ligne(['0 à 9 M€', '10 à 19 M€', '20 à 29 M€', '30 M€ et plus'][i], t.serie, t.ref, o.cout.n, t.cnt, filtreDe('c:' + i, function (c) { return c.cout !== null && c.cout >= b[0] && c.cout <= b[1]; }));
      }).join('') + '</table></div>';
    h.push(cout);
    // Valeur du barème.
    var v = o.valeur;
    h.push('<div class="sr-bloc"><div class="sr-h">⚖️ En plus : valeur au barème du site (' + v.n + ' carte' + (v.n > 1 ? 's' : '') + ' évaluée' + (v.n > 1 ? 's' : '') + (v.nonEval ? ', ' + v.nonEval + ' non évaluée' + (v.nonEval > 1 ? 's' : '') : '') + ')</div><div class="sr-kv">' +
      '<span>Valeur moyenne <b>' + fr1(v.moy) + ' M€</b></span><span>Valeur médiane <b>' + fr1(v.med) + ' M€</b></span>' +
      '<span class="' + (Math.abs(v.ecartMoy) > 1 ? 'sr-badtxt' : '') + '">Écart moyen au prix réel <b>' + sgn(v.ecartMoy, ' M€') + '</b></span><span>Écart médian <b>' + sgn(v.ecartMed, ' M€') + '</b></span>' +
      '<span class="sr-clic' + (S.filtre === 'e:hors' ? ' sr-on' : '') + '" data-sr-f="' + filtreDe('e:hors', function (c) { return evaluee(c) && Math.abs(c.ecart) > 1; }) + '">' + v.horsEq + ' carte' + (v.horsEq > 1 ? 's' : '') + ' hors équilibre (écart de plus de 1 M€)</span></div>' +
      '<p class="sr-muted">Objectif : écart 0 (équilibre parfait). Une carte avec un élément absent du barème est « non évaluée » et reste hors des moyennes.</p></div>');
    h.push(tableau('🎨 Couleur de carte', ['Couleur', 'Cartes', 'Série', 'Officiel', 'Écart'], o.couleur.map(function (c) { return ligne(c.nom, c.serie, c.ref, N, c.cnt, filtreDe('k:' + c.k, function (x) { return KIND_COUL[x.kind] === c.k; })); })));
    h.push(tableau('🧪 Profil des effets (une carte peut compter dans plusieurs lignes)', ['Effet', 'Cartes', 'Série', 'Officiel', 'Écart'], o.profil.map(function (p) {
      return ligne(p.nom, p.serie, p.ref, N, p.cnt, filtreDe('p:' + p.k, function (c) { return p.k === 'mixte' ? ['production', 'parametres', 'ressources', 'tuiles'].filter(function (f) { return c.f && c.f[f]; }).length >= 2 : c.f && c.f[p.k]; }));
    })));
    h.push(tableau('🔒 Prérequis', ['Type', 'Cartes', 'Série', 'Officiel', 'Écart'], [ligne('Cartes avec un prérequis', o.req.serie, o.req.ref, N, o.req.cnt, filtreDe('r:tous', function (c) { return !!c.req; }))].concat(o.req.types.map(function (t) {
      return ligne('· ' + t.nom, t.serie, t.ref, N, t.cnt, filtreDe('r:' + t.k, function (c) { return c.req === t.k; }));
    }))));
    h.push(tableau('🏅 Cartes à PV', ['PV', 'Cartes', 'Série', 'Officiel', 'Écart'], [ligne('Cartes qui donnent des PV', o.pv.serie, o.pv.ref, N, o.pv.cnt, filtreDe('v:tous', function (c) { return !!c.pvK; }))].concat(o.pv.types.map(function (t) {
      return ligne('· ' + t.nom, t.serie, t.ref, N, t.cnt, filtreDe('v:' + t.k, function (c) { return c.pvK === t.k; }));
    }))));
    var cr = o.crans;
    h.push(tableau('⏱️ Accélération de la partie', ['Famille', 'Cartes', 'Série', 'Officiel', 'Écart'], o.acc.map(function (a) { return ligne(a.nom, a.serie, a.ref, N, a.cnt, filtreDe('a:' + a.k, function (c) { return c.famille === a.k; })); })) .replace('</table></div>',
      '</table><p class="' + VCL[cr.verdict] + 'txt">' + VTX[cr.verdict] + ' Crans de paramètres globaux apportés par la série : <b>' + cr.total + '</b> pour ' + N + ' carte' + (N > 1 ? 's' : '') + ' (' + fr1(cr.parCarte) + ' par carte ; officiel ' + fr1(cr.ref) + ', soit ' + fr1(cr.attendu) + ' crans attendus). ' +
      'Une partie demande ' + cr.besoin + ' crans' + (avecVenus() ? ' (Vénus compris)' : '') + '. ' + (cr.verdict === 'ok' ? 'Rythme comparable aux cartes officielles.' : 'Série trop ' + cr.sens + ' : ' + (cr.sens === 'rapide' ? 'les parties finiront plus tôt.' : 'les parties dureront plus longtemps.')) + '</p></div>'));
    return h.join('');
  }
  function bandeau(N) {
    if (N < 20) return '<div class="sr-band bad">⚠️ Série très petite (' + N + ' carte' + (N > 1 ? 's' : '') + ' projet) : résultats peu fiables.</div>';
    if (N < 60) return '<div class="sr-band warn">⚠️ Série petite (' + N + ' cartes projet) : résultats indicatifs.</div>';
    return '';
  }
  function puceCarte(c) {
    var t = (c.tags || []).map(function (x) { return BADGE_FR[x] || x; }).join(', ') || 'sans badge';
    var e = c.ecart !== null && c.ecart !== undefined && evaluee(c) ? '<span class="sr-e ' + (Math.abs(c.ecart) <= 1 ? 'sr-ok' : Math.abs(c.ecart) <= 3 ? 'sr-warn' : 'sr-bad') + '">' + sgn(c.ecart, ' M€') + '</span>' : '';
    var src = c.source === 'vue' ? ' <span class="sr-src" title="Image reconnue à l’œil (sans IA) : à vérifier en haut">🔎 image</span>' : c.source === 'image' ? ' <span class="sr-src" title="Image exportée par le site : lue exactement">🖼️ image</span>' : '';
    return '<div class="sr-carte"><b>' + (c.idCarte ? '<a href="#" class="sr-ouvrir" data-sr-ouvrir="' + esc(c.idCarte) + '" title="Ouvrir cette carte dans l’éditeur">' + esc(c.titre || c.fichier) + '</a>' : esc(c.titre || c.fichier)) + '</b>' + (codeDe(c) ? ' <span class="sr-muted">' + esc(codeDe(c)) + '</span>' : '') + src +
      ' · ' + (c.cout !== null && c.cout !== undefined ? c.cout + ' M€' : 'sans coût') + ' · ' + esc(t) + ' ' + e +
      (c.horsBareme && c.horsBareme.length && groupe(c) === 'projet' ? '<div class="sr-muted">Hors barème : ' + esc(c.horsBareme.join(', ')) + '</div>' : '') +
      (c.erreur ? '<div class="sr-muted">' + esc(c.fichier) + ' : ' + esc(c.erreur) + '</div>' : '') + '</div>';
  }
  function trier(L) {
    var k = S.tri;
    return L.slice().sort(function (a, b) {
      if (k === 'cout') return (b.cout || 0) - (a.cout || 0);
      if (k === 'badges') return badgesDe(b).length - badgesDe(a).length;
      if (k === 'ecart') return Math.abs(b.ecart || 0) - Math.abs(a.ecart || 0);
      return String(a.titre || a.fichier).localeCompare(String(b.titre || b.fichier), 'fr');
    });
  }
  function htmlCartes(o) {
    var f = S.filtre && FILTRES[S.filtre] ? FILTRES[S.filtre] : null;
    var dans = trier(o.P.filter(evaluee));
    if (f) dans = dans.filter(f);
    var h = ['<div class="sr-bloc"><div class="sr-h">🗂️ Cartes' + (f ? ' — filtre actif <button class="btn btn-g sr-mini" type="button" id="sr-sansfiltre">✕ Retirer le filtre</button>' : ' <span class="sr-muted">(clique sur une ligne d’un tableau pour filtrer)</span>') + '</div>'];
    h.push('<div class="sr-tri">Trier par : ' + [['nom', 'nom'], ['cout', 'coût'], ['badges', 'nombre de badges'], ['ecart', 'écart d’équilibrage']].map(function (t) {
      return '<button type="button" class="btn ' + (S.tri === t[0] ? 'btn-p' : 'btn-g') + ' sr-mini" data-sr-tri="' + t[0] + '">' + t[1] + '</button>';
    }).join(' ') + '</div>');
    h.push('<div class="sr-grp vert"><div class="sr-gh">✔ Dans les statistiques (' + dans.length + ')</div>' + (dans.map(puceCarte).join('') || '<p class="sr-muted">Aucune carte.</p>') + '</div>');
    // Hors statistiques : chaque groupe rouge a sa solution.
    var rouges = [
      [o.nonEval.filter(function (c) { return c.nonReconnus; }), 'Images à vérifier (élément non reconnu)', 'Solution : choisir l’élément dans « 🔎 Images de cartes lues » (en haut), ou « ignorer ». Elles comptent déjà dans les badges, le coût et la couleur.'],
      [o.nonEval.filter(function (c) { return !c.nonReconnus; }), 'Non évaluées (élément absent du barème)', 'Solution : donner une valeur à l’élément avec « Ma valeur » dans l’onglet ⚖️ Équilibrage de la carte, puis recharger son RAW ici. Elles comptent déjà dans les badges, la couleur et le profil, pas dans les moyennes de valeur.'],
      [o.preludes, 'Préludes (comptés à part)', o.preludes.length ? 'Valeur visée 23 M€ (fourchette officielle 18 à 28). ' + (function () { var hors = o.preludes.filter(function (c) { return c.valeur !== null && (c.valeur < 18 || c.valeur > 28); }); return hors.length ? 'Hors fourchette : ' + hors.map(nomCarte).join(', ') + ' : à retoucher en premier.' : 'Tous dans la fourchette.'; })() : ''],
      [o.corpos, 'Corporations (comptées à part)', o.corpos.length ? 'Valeur visée autour de 68 M€ (fourchette officielle 57 à 74). ' + (function () { var hors = o.corpos.filter(function (c) { return c.valeur !== null && (c.valeur < 57 || c.valeur > 74); }); return hors.length ? 'Hors fourchette : ' + hors.map(nomCarte).join(', ') + '.' : 'Toutes dans la fourchette.'; })() : ''],
      [o.illisibles, 'Fichiers illisibles', 'Solution : rouvrir la carte dans le site et refaire « 📦 Export RAW » ou « 🖼️ Export image » (RAW et images de cartes se lisent ici).']
    ];
    var nr = rouges.reduce(function (s, g) { return s + (f ? g[0].filter(f).length : g[0].length); }, 0);
    h.push('<div class="sr-grp rouge"><div class="sr-gh">✘ Hors statistiques (' + nr + ')</div>');
    rouges.forEach(function (g) {
      var L = f ? g[0].filter(f) : g[0]; if (!L.length) return;
      h.push('<div class="sr-sous"><b>' + g[1] + ' : ' + L.length + '</b>' + (g[2] ? '<div class="sr-sol">→ ' + esc(g[2]) + '</div>' : '') + trier(L).map(puceCarte).join('') + '</div>');
    });
    if (!nr) h.push('<p class="sr-muted">Aucune.</p>');
    h.push('</div></div>');
    return h.join('');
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
  // ---------- Point 104 (habillage 6) : version simple = jauges « trop / pas assez » ----------
  // Une barre par statistique : repère blanc = officiel (au milieu), pastille = la série. Vert au centre (dans la tolérance),
  // orange puis rouge vers les bords. Le texte dit tout de suite le sens : « Trop » ou « Pas assez », avec l'écart.
  function posJauge(d, ref) {
    var t = tolerance(ref), a = Math.abs(d), x;
    if (a <= t.vert) x = 10 * a / t.vert; else if (a <= t.orange) x = 10 + 18 * (a - t.vert) / (t.orange - t.vert); else x = Math.min(48, 28 + 20 * (a - t.orange) / (2 * t.orange));
    return 50 + (d < 0 ? -x : x);
  }
  function jauge(nom, serie, ref, filtre, cnt, conseil) {
    var d = serie - ref, v = verdictTol(serie, ref), on = S.filtre && S.filtre === filtre;
    var txt = v === 'ok' ? '<span class="sr-j-txt ok">OK</span>' : d > 0 ? '<span class="sr-j-txt trop">Trop : ' + sgn(d, ' pts') + '</span>' : '<span class="sr-j-txt peu">Pas assez : ' + sgn(d, ' pts') + '</span>';
    var aide = nom + ' : série ' + fr1(serie) + ' % (' + cnt + ' carte' + (cnt > 1 ? 's' : '') + '), officiel ' + fr1(ref) + ' %' + (conseil ? '. ' + conseil : '') + '. Cliquer pour voir ces cartes.';
    return '<div class="sr-j' + (on ? ' sr-j-on' : '') + '" data-sr-j="' + esc(filtre) + '" title="' + esc(aide) + '"><span>' + esc(nom) + '</span>' +
      '<span class="sr-j-barre"><span class="sr-j-ref"></span><span class="sr-j-pt" style="left:' + posJauge(d, ref).toFixed(1) + '%"></span></span>' + txt + '</div>';
  }
  function blocJauges(titre, lignes) { return '<div class="sr-bloc"><div class="sr-h">' + titre + '</div><div class="sr-jauges">' + lignes.join('') + '</div></div>'; }
  function htmlJauges(o) {
    FILTRES = {};
    var h = ['<p class="sr-muted">Repère blanc = cartes officielles ; pastille = ta série. Au centre (vert), c’est bon ; vers la droite, il y en a trop ; vers la gauche, pas assez. Clique sur une ligne pour voir les cartes concernées' + (S.dock ? ' dans la bande' : '') + '.</p>'];
    h.push(blocJauges('Couleur des cartes', o.couleur.map(function (c) { return jauge('Cartes ' + c.nom.toLowerCase() + 's', c.serie, c.ref, filtreDe('k:' + c.k, function (x) { return KIND_COUL[x.kind] === c.k; }), c.cnt); })));
    h.push(blocJauges('Nombre de badges par carte', o.parCarte.map(function (p) {
      return jauge(p.k === 3 ? '3 badges ou plus' : p.k === 0 ? 'Sans badge' : p.k + ' badge' + (p.k > 1 ? 's' : ''), p.serie, p.ref, filtreDe('n:' + p.k, function (c) { var l = badgesDe(c).length; return p.k < 3 ? l === p.k : l >= 3; }), p.cnt);
    })));
    h.push(blocJauges('Badges', o.badges.filter(function (b) { return b.k !== 'none'; }).map(function (b) {
      return jauge(b.nom, b.serie, b.ref, filtreDe('b:' + b.k, function (c) { return aBadge(c, b.k); }), b.cnt, b.plus ? 'Il faudrait ' + b.plus + ' carte' + (b.plus > 1 ? 's' : '') + ' de plus' : b.moins ? 'Il faudrait ' + b.moins + ' carte' + (b.moins > 1 ? 's' : '') + ' de moins' : '');
    })));
    h.push(blocJauges('Prérequis et PV', [jauge('Avec un prérequis', o.req.serie, o.req.ref, filtreDe('r:tous', function (c) { return !!c.req; }), o.req.cnt),
      jauge('Qui donnent des PV', o.pv.serie, o.pv.ref, filtreDe('v:tous', function (c) { return !!c.pvK; }), o.pv.cnt)]));
    var T = ['0 à 9 M€', '10 à 19 M€', '20 à 29 M€', '30 M€ et plus'], B = [[0, 9], [10, 19], [20, 29], [30, 999]];
    h.push(blocJauges('Coût affiché (médiane ' + fr1(o.cout.med) + ' M€, officiel ' + fr1(o.R.cout.med) + ')', o.cout.tranches.map(function (t, i) {
      return jauge('Coût ' + T[i], t.serie, t.ref, filtreDe('c:' + i, function (c) { return c.cout !== null && c.cout !== undefined && c.cout >= B[i][0] && c.cout <= B[i][1]; }), t.cnt);
    })));
    var f = S.filtre && FILTRES[S.filtre];
    if (f && !S.dock) {
      var L = o.P.filter(f);
      h.push('<div class="sr-bloc"><div class="sr-h">Cartes concernées (' + L.length + ')</div>' + (L.map(puceCarte).join('') || '<p class="sr-muted">Aucune.</p>') + '</div>');
    }
    return h.join('');
  }
  // Point 103 : la ligne choisie surligne ses cartes dans la bande de la série.
  function surlignerBande() {
    if (!S.dock || !window.TMSeries || !TMSeries.surligner) return;
    var f = S.filtre && FILTRES[S.filtre];
    TMSeries.surligner(f ? S.cartes.filter(function (c) { return c.idCarte && groupe(c) === 'projet' && f(c); }).map(function (c) { return c.idCarte; }) : null);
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

  // Point 79 : cartes préparées par le site, dans la série en cours.
  function boutonsPrep(s, i) {
    if (!S.dock || !s.prep || !(s.prep.n > 0)) return '';
    var n = Math.min(10, s.prep.n);
    return '<div class="sr-prep"><button type="button" class="btn btn-g sr-mini" data-sr-prep="' + i + '" title="Crée ' + n + ' carte' + (n > 1 ? 's' : '') + ' dans la série : couleur, badges obligatoires et PRIX CIBLE (' + s.prep.cout + ' M€, verrouillé). Tu remplis le reste. Gratuit.">Préparer ' + n + ' carte' + (n > 1 ? 's' : '') + ' à compléter (gratuit)</button>' +
      (window.TMSerieGen ? '<button type="button" class="btn sr-mini tm-paye" data-sr-gen="' + i + '" title="Crée directement ' + n + ' carte' + (n > 1 ? 's' : '') + ' complète' + (n > 1 ? 's' : '') + ' (illustration comprise), en arrière-plan, à la fin de la bande : elles comblent ce qui manque à la série. Tu peux travailler sur une autre carte pendant ce temps.">Carte' + (n > 1 ? 's' : '') + ' complète' + (n > 1 ? 's' : '') + ' (' + n + ')' + TMSerieGen.prixHtml(n) + '</button>' : '') + '</div>';
  }
  // Point 105 (habillage 6) : le nom d'une carte cité dans une solution est un lien jaune qui ouvre la carte (plus de ligne « → … »).
  function avecLiens(txt, o) {
    var h = esc(txt);
    (o.P || []).forEach(function (c) {
      if (!c.idCarte) return;
      var t = esc(nomCarte(c)); if (h.indexOf(t) < 0) return;
      h = h.split(t).join('<a href="#" class="sr-carte-lien sr-ouvrir" data-sr-ouvrir="' + esc(c.idCarte) + '" title="Ouvrir cette carte">' + t + '</a>');
    });
    return h;
  }
  // Point 107 : nombre de cartes de « Créer toutes les cartes manquantes » = le plus grand besoin (une carte peut en couvrir plusieurs).
  var CAT_CREER = { creer: 1, combiner: 1, couleur: 1, cout: 1 };
  function nbManquantes(L) { var n = 0; (L || []).forEach(function (s) { if (CAT_CREER[s.cat] && s.prep && s.prep.n > n) n = s.prep.n; }); return Math.min(30, n); }
  function htmlSolutions(o) {
    var L = solutions(o);
    S.solus = L;
    var h = ['<div class="sr-bloc"><div class="sr-h">🛠️ Solutions pour revenir aux statistiques officielles (classées par effort)</div>'];
    if (!L.length) h.push('<p class="sr-muted">Rien à corriger : la série suit les cartes officielles.</p>');
    L.forEach(function (s, i) {
      h.push('<div class="sr-solu"><div><b>' + (i + 1) + '. ' + avecLiens(s.t, o) + '</b> <span class="sr-effort">' + (s.effort ? s.effort + ' carte' + (s.effort > 1 ? 's' : '') + ' touchée' + (s.effort > 1 ? 's' : '') : 'aucune carte à toucher') + '</span></div>' +
        '<div>' + avecLiens(s.x, o) + '</div><div class="sr-res">📈 ' + avecLiens(s.r, o) + '</div>' + boutonsPrep(s, i) + '</div>');
    });
    var nm = nbManquantes(L);
    if (S.dock && nm && window.TMSerieGen) h.push('<div class="sr-tout-creer"><button type="button" class="btn sr-mini tm-paye" id="sr-tout-creer" title="Le moins de cartes possible qui répondent à TOUS les besoins de création ci-dessus (une carte bon marché peut aussi porter les badges qui manquent). Créées en arrière-plan, illustrations comprises, à la fin de la bande.">Créer toutes les cartes manquantes (' + nm + ')' + TMSerieGen.prixHtml(nm) + '</button></div>');
    h.push('<div class="sr-ia"><button class="btn btn-g" type="button" id="sr-ia"' + (S.ia.busy ? ' disabled' : '') + '>🤖 Proposer des pistes' + (window.TMCost ? ' ' + TMCost.indice('serie') : '') + '</button>' +
      (S.ia.busy ? ' <span class="sr-muted">Claude réfléchit… <button class="btn btn-g sr-mini" type="button" id="sr-ia-stop">Annuler</button></span>' : '') +
      ' <span class="sr-muted">Facultatif : idées de cartes précises, carte à retoucher, rédaction. Claude reçoit les chiffres déjà calculés ci-dessus.</span></div>');
    if (S.ia.err) h.push('<p class="sr-badtxt">⚠️ ' + esc(S.ia.err) + '</p>');
    if (S.ia.res) {
      h.push('<div class="sr-iares">' + (S.ia.res.pistes || []).map(function (p, i) {
        return '<div class="sr-solu"><div><b>🤖 ' + (i + 1) + '. ' + esc(p.titre) + '</b>' + (p.cartes ? ' <span class="sr-effort">' + esc(p.cartes) + '</span>' : '') + '</div><div>' + esc(p.idee) + '</div>' + (p.resultat ? '<div class="sr-res">📈 ' + esc(p.resultat) + '</div>' : '') + '</div>';
      }).join('') + '</div>');
    }
    h.push('</div>');
    return h.join('');
  }
  function rendre() {
    bati();
    S.vals = {};
    var o = stats(), h = [];
    if (S.dock) h.push('<div class="sr-dock-tete">Série <b>' + esc(S.dock.code) + '</b> : ' + S.cartes.length + ' carte' + (S.cartes.length > 1 ? 's' : '') + ' de la bande. Les chiffres suivent tes modifications en direct (▲ hausse, ▼ baisse). Clique sur le nom d’une carte pour l’ouvrir.</div>');
    h.push('<div class="sr-top"><label>Référence : <select id="sr-ref">' + Object.keys(REFS).map(function (k) { return '<option value="' + k + '"' + (S.ref === k ? ' selected' : '') + '>' + REFS[k] + '</option>'; }).join('') + '</select></label>' +
      (S.dock ? '' : '<button class="btn btn-p" type="button" id="sr-add">📂 Ajouter des fichiers (RAW ou images)</button>' +
      (S.cartes.length ? '<button class="btn btn-g" type="button" id="sr-vider">🗑 Tout retirer</button>' : '')) +
      '<input type="file" id="sr-files" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" multiple style="display:none"></div>');
    if (!S.dock) h.push('<p class="sr-muted">Calcul 100 % local et gratuit, sans IA. RAW et images de cartes (exportées par le site), mélangés si besoin. Glisse aussi des fichiers dans cette fenêtre. Recharger une carte modifiée (même série et numéro, ou même nom de fichier) remplace l’ancienne version. La carte en cours n’est pas touchée.</p>');
    if (S.msg) h.push('<p class="sr-msg">' + esc(S.msg) + '</p>');
    if (!S.cartes.length) { h.push('<div class="sr-vide">Charge les fichiers de ta série (ou de toutes tes cartes), RAW ou images : « 📂 Ajouter des fichiers (RAW ou images) ».</div>'); }
    else if (!o.R) h.push('<p class="sr-badtxt">Référence officielle absente (fichier equilibrage/reference-serie.js).</p>');
    else {
      h.push(bandeau(o.N));
      h.push('<div class="sr-resume">' + o.N + ' carte' + (o.N > 1 ? 's' : '') + ' projet dans les statistiques' +
        (o.preludes.length ? ' · ' + o.preludes.length + ' prélude' + (o.preludes.length > 1 ? 's' : '') : '') + (o.corpos.length ? ' · ' + o.corpos.length + ' corporation' + (o.corpos.length > 1 ? 's' : '') : '') +
        (o.illisibles.length ? ' · ' + o.illisibles.length + ' fichier' + (o.illisibles.length > 1 ? 's' : '') + ' illisible' + (o.illisibles.length > 1 ? 's' : '') : '') + '</div>');
      h.push(htmlImages());
      var ex = expert();
      // Point 136 (habillage 9, audit E4) : même bouton « Mode expert » que l'onglet Équilibrage (violet quand actif).
      h.push('<div class="sr-vue"><button type="button" class="as-btn alt tm-expert' + (ex ? ' on' : '') + '" id="sr-expert" aria-pressed="' + (ex ? 'true' : 'false') + '" title="' + (ex ? 'Activé : tout le détail (tableaux, tolérances, profil des effets, accélération, valeur au barème). Clic : version simple.' : 'Tout le détail : tableaux, tolérances, profil des effets, accélération, valeur au barème') + '">' + (ex ? 'Mode expert : activé' : 'Mode expert') + '</button></div>');
      if (o.N < minCartes()) {
        // Point 99 : sur moins de 20 cartes, les statistiques ne veulent rien dire.
        h.push('<div class="sr-band bad">Il faut au moins ' + MIN_CARTES + ' cartes projet pour analyser une série (ici ' + o.N + '). Sur si peu de cartes, les statistiques ne servent à rien.</div>');
        h.push(htmlCartes(o));
      } else if (!ex) {
        h.push('<div class="sr-cols"><div class="sr-col">' + htmlJauges(o) + '</div><div class="sr-col">' + htmlSolutions(o) + '</div></div>');
      } else {
        var stH = htmlStats(o);
        h.push('<div class="sr-cols"><div class="sr-col">' + stH + '</div><div class="sr-col">' + htmlSolutions(o) + htmlCartes(o) + '</div></div>');
      }
    }
    $('sr-body').innerHTML = h.join('');
    brancher();
    S.derniers = S.vals;
  }
  function brancher() {
    var b = $('sr-body');
    $('sr-ref').onchange = function () { S.ref = this.value; S.ia.res = null; rendre(); };
    if ($('sr-add')) $('sr-add').onclick = function () { $('sr-files').click(); };
    $('sr-files').onchange = function () { var f = this.files; charger(f).then(function () { $('sr-files') && ($('sr-files').value = ''); }); };
    if ($('sr-vider')) $('sr-vider').onclick = function () { S.cartes = []; S.filtre = null; S.ia.res = null; S.msg = ''; rendre(); };
    b.querySelectorAll('[data-sr-f]').forEach(function (el) { el.onclick = function () { var k = el.getAttribute('data-sr-f'); S.filtre = S.filtre === k ? null : k; rendre(); }; });
    b.querySelectorAll('[data-sr-tri]').forEach(function (el) { el.onclick = function () { S.tri = el.getAttribute('data-sr-tri'); rendre(); }; });
    if ($('sr-sansfiltre')) $('sr-sansfiltre').onclick = function () { S.filtre = null; rendre(); };
    b.querySelectorAll('[data-sr-c]').forEach(function (el) { el.onchange = function () { corriger(el); }; });
    if ($('sr-ia')) $('sr-ia').onclick = pistesIA;
    b.querySelectorAll('[data-sr-ouvrir]').forEach(function (el) { el.onclick = function (ev) { ev.preventDefault(); ouvrirCarteSerie(el.getAttribute('data-sr-ouvrir')); }; });
    b.querySelectorAll('[data-sr-prep]').forEach(function (el) { el.onclick = function () { var so = (S.solus || [])[Number(el.getAttribute('data-sr-prep'))]; if (so) preparer(so.prep); }; });
    b.querySelectorAll('[data-sr-gen]').forEach(function (el) { el.onclick = function () { var so = (S.solus || [])[Number(el.getAttribute('data-sr-gen'))]; if (so) carteComplete(so.prep); }; });
    if ($('sr-tout-creer')) $('sr-tout-creer').onclick = toutCreer;
    if ($('sr-expert')) $('sr-expert').onclick = function () { setExpert(!expert()); rendre(); };
    b.querySelectorAll('[data-sr-j]').forEach(function (el) { el.onclick = function () { var k = el.getAttribute('data-sr-j'); S.filtre = S.filtre === k ? null : k; rendre(); }; });
    surlignerBande();
    if ($('sr-ia-stop')) $('sr-ia-stop').onclick = function () { if (S.ia.abort) S.ia.abort.abort(); };
  }

  // ---------- Points 77 et 79 : analyse de la série en cours, dans un panneau à droite de la carte ----------
  function lireCartesSerie(ids) {
    return Promise.all(ids.map(function (id) { return TMCartes.lire(id); })).then(function (recs) {
      return recs.filter(function (r) { return r && !r.attente && r.json; }).map(function (r) {
        var nom = window.TMNum ? TMNum.nomPour('RAW', r.serie, r.num, r.titre) + '.png' : (r.titre || r.id);
        return { name: nom, couches: JSON.parse(r.json), id: r.id };
      });
    });
  }
  function placerDock() {
    var o = $('serie-overlay'); if (!o || !S.dock) return;
    var z = $('serie-zone'), r = z ? z.getBoundingClientRect() : null;
    o.style.top = Math.max(0, Math.round(r ? r.bottom : 0)) + 'px';
  }
  function ouvrirDansBande(code, ids) {
    bati();
    S.dock = { code: code, ids: ids.slice() }; S.cartes = []; S.filtre = null; S.ia.res = null; S.msg = ''; S.avant = null;
    var o = $('serie-overlay'); o.classList.add('sr-dock'); o.classList.remove('hidden'); placerDock();
    return lireCartesSerie(ids).then(function (l) { return charger(l, true); });
  }
  function fermerDock() {
    var o = $('serie-overlay'); if (o) { o.classList.remove('sr-dock'); o.style.top = ''; }
    S.dock = null; S.avant = null;
    if (window.TMSeries && TMSeries.surligner) TMSeries.surligner(null);
  }
  function ouvrirCarteSerie(id) {
    if (!window.TMSeries || !window.TMCartes) return;
    if (!S.dock) $('serie-overlay').classList.add('hidden');
    if (id === TMCartes.courante()) { if (typeof hideStart === 'function') hideStart(); return; }
    Promise.resolve(TMCartes.enregistrer(true)).then(function () { return TMSeries.construire(id); });
  }
  // Mise à jour en direct : une carte de la série a changé (enregistrement dans « Mes cartes »).
  var _vivT = null, _vivSig = '';
  function enDirect() {
    if (!S.dock || !ouverte()) return;
    clearTimeout(_vivT);
    _vivT = setTimeout(function () {
      if (!S.dock || !window.TMSeries) return;
      TMSeries.cartesDeLaSerie(S.dock.code).then(function (l) {
        var prets = l.filter(function (c) { return !c.attente && c.json; });
        var sig = prets.map(function (c) { return c.id + ':' + (c.modifie || 0); }).join('|');
        if (sig === _vivSig) return;
        _vivSig = sig;
        S.avant = S.derniers || null;
        var ids = prets.map(function (c) { return c.id; });
        S.dock.ids = ids;
        // Cartes retirées de la série : retirées de l'analyse.
        S.cartes = S.cartes.filter(function (c) { return !c.idCarte || ids.indexOf(c.idCarte) >= 0; });
        return lireCartesSerie(ids).then(function (L) { return charger(L, true); });
      }).catch(function (e) { console.warn('[TM]', e); });
    }, 500);
  }
  document.addEventListener('tm-mes-cartes', enDirect);
  window.addEventListener('resize', placerDock);

  // Point 79 : squelettes gratuits (couleur, badges, prix cible) rangés dans la série.
  var TPL_COUL = { vert: 'green_normal', bleu: 'blue_normal', rouge: 'red_normal' };
  function preparer(p) {
    if (!S.dock || !p || !window.TMErgo || !window.TMCartes) return;
    var n = Math.min(10, p.n), code = S.dock.code, retour = TMCartes.courante(), faites = 0;
    var tpl = TPL_COUL[p.couleur] || (p.badges.indexOf('event') >= 0 ? 'red_normal' : 'green_normal');
    var suite = Promise.resolve(TMCartes.enregistrer(true));
    for (var k = 0; k < n; k++) suite = suite.then(function () {
      if (window.TMNum) TMNum.choisirSerie(code);
      TMErgo.startPreset({ tpl: tpl });
      var b0 = aLayers.dragdropdiv0;
      p.badges.forEach(function (t) {
        var i = window.Catalogue ? Catalogue.numero('tags/' + t) : -1; if (i < 0) return;
        TMErgo.zone = { k: 'tags' }; try { addBlock(i); } catch (e) { console.warn('[TM]', e); } finally { TMErgo.zone = null; }
      });
      try { TMErgo.applyCost(p.cout); } catch (e) { console.warn('[TM]', e); }
      if (b0) { b0._autoCost = false; delete b0._autoLast; b0._prixCible = p.cout; }
      drawProject(); saveToHistory();
      if (TMCartes.commencee) TMCartes.commencee();
      faites++;
      return TMCartes.enregistrer(true);
    });
    return suite.then(function () {
      if (retour && window.TMSeries) return TMSeries.construire(retour);
    }).then(function () {
      if (window.TMSeries) TMSeries.majBande();
      if (TMErgo.toast) TMErgo.toast(faites + ' carte' + (faites > 1 ? 's' : '') + ' préparée' + (faites > 1 ? 's' : '') + ' dans la série ' + code + ' (badges et prix cible ' + p.cout + ' M€) : clique sur leur vignette pour les compléter.');
      enDirect();
    }).catch(function (e) { console.warn(e); if (TMErgo.toast) TMErgo.toast('Préparation impossible : ' + (e && e.message || e)); });
  }
  // Point 106 (habillage 6) : « Carte complète » crée DIRECTEMENT les cartes (plus d'écran « Générateur de cartes ») :
  // le planificateur part des besoins de la solution (badges, coût, couleur) et complète avec ce qui manque encore à la série.
  function carteComplete(p) {
    if (!p || !S.dock || !window.TMSerieGen) return;
    var n = Math.min(10, p.n), specs = planifier(S.cartes, n, { badges: p.badges, cout: p.cout, couleur: p.couleur });
    TMSerieGen.creer(S.dock.code, specs);
  }
  // Point 107 : toutes les cartes manquantes, en une fois.
  function toutCreer() {
    if (!S.dock || !window.TMSerieGen) return;
    var n = nbManquantes(S.solus); if (!n) return;
    TMSerieGen.creer(S.dock.code, planifier(S.cartes, n));
  }
  // Point 79 : « PRIX CIBLE » inscrit sur la carte dans l'éditeur (jamais dans l'export).
  function dessinerPrixCible(ctx) {
    var b = window.aLayers && aLayers.dragdropdiv0; if (!b || b._prixCible == null) return;
    var t = 'PRIX CIBLE ' + b._prixCible + ' M€';
    ctx.save();
    ctx.font = 'bold 22px Roboto, sans-serif'; var w = ctx.measureText(t).width + 18;
    var x = 196, y = 16;
    ctx.fillStyle = 'rgba(176, 40, 20, 0.88)'; ctx.fillRect(x, y, w, 32);
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(t, x + 9, y + 17);
    ctx.restore();
  }
  // ---------- Bouton facultatif « Proposer des pistes » (Claude reçoit les chiffres calculés ici) ----------
  var SCHEMA_IA = { type: 'object', additionalProperties: false, required: ['pistes'], properties: { pistes: { type: 'array', items: { type: 'object', additionalProperties: false,
    required: ['titre', 'idee', 'cartes', 'resultat'], properties: { titre: { type: 'string' }, idee: { type: 'string' }, cartes: { type: 'string' }, resultat: { type: 'string' } } } } } };
  function resumeTexte(o) {
    var L = ['Référence : ' + REFS[S.ref] + '. Série : ' + o.N + ' cartes projet, ' + o.preludes.length + ' préludes, ' + o.corpos.length + ' corporations.'];
    L.push('Badges (série % / officiel % / cartes à ajouter ou retirer) : ' + o.badges.map(function (b) { return b.nom + ' ' + fr1(b.serie) + '/' + fr1(b.ref) + (b.plus ? ' (+' + b.plus + ')' : b.moins ? ' (−' + b.moins + ')' : ''); }).join(' ; ') + '.');
    L.push('Badges par carte 0/1/2/3+ : ' + o.parCarte.map(function (p) { return fr1(p.serie) + '/' + fr1(p.ref); }).join(' ; ') + '.');
    L.push('Coût affiché : médiane ' + fr1(o.cout.med) + ' (officiel ' + fr1(o.R.cout.med) + '), moyenne ' + fr1(o.cout.moy) + ' (officiel ' + fr1(o.R.cout.moy) + ').');
    L.push('Écart moyen au barème : ' + sgn(o.valeur.ecartMoy, ' M€') + ', ' + o.valeur.horsEq + ' cartes hors équilibre.');
    L.push('Couleurs : ' + o.couleur.map(function (c) { return c.nom + ' ' + fr1(c.serie) + '/' + fr1(c.ref); }).join(' ; ') + '. Profil : ' + o.profil.map(function (p) { return p.nom + ' ' + fr1(p.serie) + '/' + fr1(p.ref); }).join(' ; ') + '.');
    L.push('Prérequis ' + fr1(o.req.serie) + '/' + fr1(o.req.ref) + ' ; PV ' + fr1(o.pv.serie) + '/' + fr1(o.pv.ref) + ' ; accélération ' + o.acc.map(function (a) { return a.k + ' ' + fr1(a.serie) + '/' + fr1(a.ref); }).join(' ; ') + ' ; crans par carte ' + fr1(o.crans.parCarte) + '/' + fr1(o.crans.ref) + '.');
    L.push('Cartes de la série : ' + o.P.map(function (c) { return (c.titre || c.fichier) + ' [' + (KIND_COUL[c.kind] || '') + ', ' + (c.cout !== null ? c.cout + ' M€' : 'sans coût') + ', ' + ((c.tags || []).map(function (t) { return BADGE_FR[t] || t; }).join('+') || 'sans badge') + (evaluee(c) ? ', écart ' + sgn(c.ecart) : '') + ']'; }).join(' ; ') + '.');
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
      'Donne 5 à 8 pistes réellement différentes (pas des variantes) : idées de cartes nouvelles précises (titre, couleur, coût, badges, effet en vocabulaire officiel français), carte existante à retoucher (nomme-la et dis le changement), ou cartes à combiner.\n' +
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
  function ouvrir() { bati(); if (S.dock) { fermerDock(); S.cartes = []; } $('serie-overlay').classList.remove('hidden'); rendre(); }
  document.addEventListener('click', function (ev) { var t = ev.target && ev.target.closest ? ev.target.closest('.serie-open') : null; if (t) ouvrir(); });

  var css = document.createElement('style');
  css.textContent = '#serie-overlay { z-index: 1100; } #serie-overlay .modal { width: min(1320px, 97vw); max-height: 95vh; overflow-y: auto; } #serie-overlay .modal.sr-drop { outline: 2px dashed var(--gold, #f0c040); }' +
    '.sr-top { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-bottom: 6px; } .sr-top select { margin-left: 4px; }' +
    '.sr-muted { color: var(--muted); font-size: 12px; } .sr-msg { font-size: 12.5px; color: var(--gold, #f0c040); } .sr-vide { padding: 30px; text-align: center; color: var(--muted); border: 1px dashed var(--border); border-radius: 8px; }' +
    '.sr-band { padding: 7px 10px; border-radius: 6px; margin: 6px 0; font-weight: 600; } .sr-band.bad { background: rgba(229,83,61,0.25); border: 1px solid #e5533d; } .sr-band.warn { background: rgba(240,192,64,0.18); border: 1px solid #c9a032; }' +
    '.sr-resume { margin: 6px 0 8px; font-weight: 600; } .sr-cols { display: grid; grid-template-columns: 1.15fr 1fr; gap: 14px; } @media (max-width: 980px) { .sr-cols { grid-template-columns: 1fr; } }' +
    '.sr-bloc { margin: 0 0 12px; } .sr-h { font-weight: 700; margin: 0 0 4px; }' +
    '.sr-t { width: 100%; border-collapse: collapse; font-size: 12.5px; } .sr-t th { text-align: left; color: var(--muted); font-weight: 600; border-bottom: 1px solid var(--border); padding: 2px 4px; } .sr-t td { padding: 2px 4px; border-bottom: 1px solid rgba(255,255,255,0.05); }' +
    '.sr-ok td:first-child { color: #7fdc84; } .sr-warn td:first-child { color: #f0c040; } .sr-bad td:first-child { color: #ff8a7a; } .sr-na td { color: var(--muted); }' +
    '.sr-clic { cursor: pointer; } .sr-clic:hover { background: rgba(255,255,255,0.06); } .sr-on { background: rgba(240,192,64,0.16) !important; outline: 1px solid #c9a032; }' +
    '.sr-kv { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 12.5px; margin: 2px 0 6px; } .sr-kv span.sr-clic { text-decoration: underline dotted; }' +
    '.sr-oktxt { color: #7fdc84; font-size: 12.5px; } .sr-warntxt { color: #f0c040; font-size: 12.5px; } .sr-badtxt { color: #ff8a7a; font-size: 12.5px; }' +
    '.sr-solu { border-left: 3px solid var(--gold, #f0c040); padding: 3px 0 3px 8px; margin: 6px 0; font-size: 12.5px; } .sr-res { color: #9fd3ff; } .sr-effort { font-size: 11px; color: var(--muted); border: 1px solid var(--border); border-radius: 9px; padding: 0 6px; }' +
    '.sr-ia { margin-top: 8px; } .sr-mini { padding: 2px 8px; font-size: 11.5px; width: auto; } .sr-tri { margin: 2px 0 6px; font-size: 12px; }' +
    '.sr-grp { border-radius: 6px; padding: 5px 8px; margin: 6px 0; } .sr-grp.vert { border: 1px solid #3f8f45; background: rgba(76,175,80,0.07); } .sr-grp.rouge { border: 1px solid #a5433a; background: rgba(229,83,61,0.07); }' +
    '.sr-gh { font-weight: 700; margin-bottom: 3px; } .sr-grp.vert .sr-gh { color: #7fdc84; } .sr-grp.rouge .sr-gh { color: #ff8a7a; }' +
    '.sr-carte { font-size: 12.5px; padding: 2px 0; border-bottom: 1px solid rgba(255,255,255,0.05); } .sr-e { font-size: 11px; padding: 0 5px; border-radius: 8px; border: 1px solid currentColor; }' +
    '.sr-e.sr-ok { color: #7fdc84; } .sr-e.sr-warn { color: #f0c040; } .sr-e.sr-bad { color: #ff8a7a; } .sr-sous { margin: 4px 0 8px; } .sr-sol { color: var(--gold, #f0c040); font-size: 12px; margin: 2px 0; }' +
    '.sr-tol { margin: 0 0 8px; } .sr-kv-g span { font-size: 13px; } .sr-src { font-size: 11px; color: var(--muted); border: 1px solid var(--border); border-radius: 8px; padding: 0 5px; }' +
    '.sr-imgs { border: 1px solid var(--border); border-radius: 8px; padding: 6px 10px; margin: 6px 0 12px; } .sr-imgs > summary { cursor: pointer; font-weight: 700; }' +
    '.sr-img { border-top: 1px solid rgba(255,255,255,0.08); padding: 6px 0; } .sr-img.ko { border-left: 3px solid #e5533d; padding-left: 6px; } .sr-imgh { font-size: 12.5px; margin-bottom: 4px; }' +
    '.sr-imgf { display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 12px; align-items: center; } .sr-imgf label { display: inline-flex; align-items: center; gap: 4px; margin: 0; } #serie-overlay .sr-imgf input.sr-cout { width: 52px; padding: 2px 5px; display: inline-block; } .sr-imgf select, .sr-chip select { font-size: 11.5px; max-width: 170px; }' +
    '.sr-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 5px; } .sr-chip { display: inline-flex; align-items: center; gap: 4px; border: 1px solid var(--border); border-radius: 6px; padding: 2px 4px; }' +
    '#serie-overlay.sr-dock { inset: auto 0 0 auto; width: min(620px, 44vw); background: none; display: block; padding: 0; } #serie-overlay.sr-dock.hidden { display: none; }' +
    '#serie-overlay.sr-dock .modal { width: 100%; height: 100%; max-height: none; border-radius: 10px 0 0 0; padding: 14px 16px; box-shadow: -8px 0 30px #000a; }' +
    '#serie-overlay.sr-dock .sr-cols { grid-template-columns: 1fr; } .sr-dock-tete { font-size: 12.5px; margin: 0 0 8px; color: #E9E4DA; }' +
    '.sr-delta { font-size: 10.5px; font-weight: 700; margin-left: 4px; } .sr-delta.up { color: #7fdc84; } .sr-delta.down { color: #ff9a7a; }' +
    'a.sr-ouvrir { color: var(--gold, #f0c040); text-decoration: underline dotted; cursor: pointer; } .sr-liens { font-size: 12px; margin-top: 2px; }' +
    '.sr-prep { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; } .sr-prep .btn { margin: 0; }' +
    '.sr-chip.ko { border-color: #e5533d; background: rgba(229,83,61,0.12); } .sr-chip img { height: 30px; width: auto; max-width: 50px; background: #ccc; border-radius: 3px; } .sr-n { font-size: 11px; color: var(--muted); }';
  document.head.appendChild(css);

  window.TMSerie = { ouvrir: ouvrir, ouvrirDansBande: ouvrirDansBande, fermerDock: fermerDock, dessinerPrixCible: dessinerPrixCible, preparer: preparer, charger: charger, chargerCalques: function (l) { return charger(l); }, stats: stats, solutions: solutions, planifier: planifier, evaluerIds: evaluerIds, MIN_CARTES: MIN_CARTES, expert: expert, setExpert: setExpert, verdict: verdictTol, tolerance: tolerance, etat: function () { return S; }, choisirReference: function (k) { if (REFS[k]) { S.ref = k; if (ouverte()) rendre(); } } };
})();
