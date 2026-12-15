// Points 169 à 177 (15 décembre) : module « 📊 Analyser une série » (bouton de l'écran d'accueil).
// Julien charge plusieurs fichiers RAW (une série, ou toutes ses cartes) : le site les lit SANS toucher à la carte en cours,
// calcule tout ici (100 % local et gratuit) et compare la série aux cartes officielles :
//   - référence choisie au démarrage : Base+Prélude (défaut), Base+Vénus, Base+Colonies, Tout ensemble (point 172) ;
//     badges = pourcentages EXACTS des colonnes du tableau de Julien (pas de fourchette) ; le reste vient de
//     equilibrage/reference-serie.js (fabriqué par tests/outils/reference-serie.js à partir de la base des cartes officielles) ;
//   - par badge : % de la série, % officiel, écart, nombre de cartes à ajouter ou à retirer, écarts du plus gros au plus petit ;
//   - badges par carte, coût imprimé (min, max, moyenne, médiane, tranches), valeur du barème (moyenne, médiane, écart au
//     prix réel), couleur, profil des effets, prérequis, PV, accélération de la partie (point 170) et crans de paramètres ;
//   - corporations et préludes comptés à part (point 177), Joker compté sans verdict, carte avec un élément hors barème
//     = « non évaluée » (hors des moyennes) ; bandeau « série très petite / petite » (< 20, 20 à 59 cartes) ;
//   - tri dynamique des cartes (point 175) : « dans les statistiques » (vert) / « hors statistiques » (rouge), filtre en
//     cliquant sur un badge ou une ligne en écart, tri par coût, nombre de badges, écart d'équilibrage ; recharger une carte
//     modifiée (même série et numéro, ou même nom de fichier) la remplace ;
//   - environ dix solutions réellement différentes, chiffrées, classées par effort (points 174 et 176) ;
//   - bouton facultatif « 🤖 Proposer des pistes » (Claude) qui reçoit les chiffres déjà calculés.
// La carte en cours n'est jamais modifiée : chaque RAW est lu dans une liste de calques à part, le temps du calcul.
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
  function convertir(couches) {
    var tete = couches.length && couches[0] && couches[0]._jz ? couches[0] : null;
    var liste = tete ? couches.slice(1) : couches;
    var avant = window._ignores;
    var conv = layersFromSaved(liste, !!tete);
    var perdus = (window._ignores || 0) - (avant || 0);
    window._ignores = avant;   // pas de message « élément ignoré » dans l'éditeur pour une carte analysée ici
    conv = conv.filter(function (l) { return l && /^(base|block|text|production|effect|line)$/.test(l.type) && (l.type !== 'block' || blockList[l.iNum]); });
    return { tete: tete || {}, couches: conv, perdus: perdus };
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
      try { var ro = roles(); if (ro.title && aLayers[ro.title]) out.titre = String(aLayers[ro.title].data || '').trim(); } catch (e) {}
      // Même préparation que l'onglet ⚖️ Équilibrage : éléments « adversaire » (0 au barème) mis de côté.
      var inp = E.balanceInput(), r = JSON.parse(JSON.stringify(inp.r));
      r.items = (r.items || []).filter(function (it) { return it.key !== 'zero'; });
      try { TB.applyManual(r); } catch (e) {}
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
  function cleDe(rec) { return rec.serie || rec.num !== undefined && rec.num !== null ? 's:' + (rec.serie || '') + ':' + rec.num : 'f:' + rec.fichier; }
  function codeDe(rec) { return rec.num !== null && rec.num !== undefined ? (rec.serie || '') + (rec.num < 10 ? '0' : '') + rec.num : ''; }
  function charger(fichiers) {
    var L = Array.prototype.slice.call(fichiers || []);
    if (!L.length) return Promise.resolve();
    S.msg = 'Lecture de ' + L.length + ' fichier' + (L.length > 1 ? 's' : '') + '…'; rendre();
    var remplacees = 0, lues = 0;
    return L.reduce(function (p, fi) {
      return p.then(function () {
        return lireRaw(fi).then(function (couches) {
          var cv = convertir(couches), ev = evaluer(cv.couches);
          var rec = { fichier: fi.name, serie: cv.tete.serie || '', num: typeof cv.tete.num === 'number' ? cv.tete.num : null, perdus: cv.perdus };
          if (rec.num === null && window.TMNum && TMNum.depuisNom) { var dn = TMNum.depuisNom(fi.name); if (dn) { rec.serie = dn.serie; rec.num = dn.num; } }
          Object.keys(ev).forEach(function (k) { rec[k] = ev[k]; });
          rec.cle = cleDe(rec);
          var i0 = -1; S.cartes.forEach(function (c, i) { if (c.cle === rec.cle) i0 = i; });
          if (i0 >= 0) { S.cartes[i0] = rec; remplacees++; } else S.cartes.push(rec);
          lues++;
        }, function (e) {
          var rec = { fichier: fi.name, erreur: (e && e.message) || 'fichier illisible', cle: 'f:' + fi.name };
          S.cartes = S.cartes.filter(function (c) { return c.cle !== rec.cle; }); S.cartes.push(rec);
        });
      });
    }, Promise.resolve()).then(function () {
      S.msg = lues + ' carte' + (lues > 1 ? 's' : '') + ' lue' + (lues > 1 ? 's' : '') + (remplacees ? ' (' + remplacees + ' remplacée' + (remplacees > 1 ? 's' : '') + ' par la nouvelle version)' : '') + '.';
      S.ia.res = null; rendre();
    });
  }

  // ---------- Calcul des statistiques ----------
  function groupe(c) {
    if (c.erreur) return 'illisible';
    if (c.kind === 'corporation') return 'corporation';
    if (c.kind === 'prelude') return 'prelude';
    return 'projet';
  }
  function evaluee(c) { return groupe(c) === 'projet' && !(c.horsBareme && c.horsBareme.length) && c.ecart !== null; }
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
      return { k: b[0], nom: b[1], cnt: cnt, serie: ps, ref: po, ecart: ps - po, plus: plus, moins: moins, cartes: k, verdict: k === 0 ? 'ok' : (k >= 2 || Math.abs(ps - po) >= 10) ? 'bad' : 'warn' };
    }).sort(function (a, b) { return Math.abs(b.ecart) - Math.abs(a.ecart); });
    o.joker = P.filter(function (c) { return aBadge(c, 'wild'); }).length;
    o.jokerRef = pc(RB.wild || 0, RB.n);
    // Badges par carte.
    o.parCarte = [0, 1, 2, 3].map(function (i) { var n = P.filter(function (c) { var l = badgesDe(c).length; return i < 3 ? l === i : l >= 3; }).length; return { k: i, cnt: n, serie: pc(n, N), ref: R.badgesParCarte[i] }; });
    // Coût imprimé.
    var couts = P.filter(function (c) { return c.cout !== null && c.cout !== undefined; }).map(function (c) { return c.cout; });
    o.cout = { n: couts.length, min: couts.length ? Math.min.apply(null, couts) : null, max: couts.length ? Math.max.apply(null, couts) : null, moy: moy(couts), med: med(couts),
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
    o.crans.verdict = !N ? 'ok' : rc > 1.4 ? 'bad' : rc > 1.15 ? 'warn' : rc < 0.6 ? 'bad' : rc < 0.85 ? 'warn' : 'ok';
    o.crans.sens = rc > 1 ? 'rapide' : 'lente';
    // Préludes et corporations : comptés à part.
    o.preludes = S.cartes.filter(function (c) { return groupe(c) === 'prelude'; });
    o.corpos = S.cartes.filter(function (c) { return groupe(c) === 'corporation'; });
    o.illisibles = S.cartes.filter(function (c) { return groupe(c) === 'illisible'; });
    o.nonEval = P.filter(function (c) { return !evaluee(c); });
    return o;
  }
  function verdictPct(serie, ref, N) {
    // Écart exprimé en cartes : 0 = dans le ratio, 1 = à surveiller, 2 ou plus = écart.
    // Gros écart en points (10 ou plus) : rouge même dans une petite série.
    var k = Math.round(Math.abs(serie - ref) * N / 100);
    return k === 0 ? 'ok' : (k >= 2 || Math.abs(serie - ref) >= 10) ? 'bad' : 'warn';
  }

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
      out.push({ t: 'Créer ' + b.plus + ' carte' + (b.plus > 1 ? 's' : '') + ' ' + b.nom, effort: b.plus, cat: 'creer',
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
    if (multi.length && o.parCarte[3].serie > o.parCarte[3].ref) {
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
        x: 'La carte la plus déséquilibrée de la série (écart ' + sgn(w.ecart, ' M€') + ') : ' + (w.ecart > 0 ? 'trop forte' : 'trop chère') + '. Changer son coût imprimé de ' + (w.cout || 0) + ' à ' + nc + ' M€, ou ' + (w.ecart > 0 ? 'retirer' : 'ajouter') + ' un effet de ' + Math.abs(w.ecart) + ' M€.',
        r: 'Écart moyen de la série : ' + sgn(o.valeur.ecartMoy, ' M€') + ' → ' + sgn(moy(ev.map(function (c) { return c === w ? 0 : c.ecart; })), ' M€') + '.' });
    }
    // 6. Deuxième badge en manque, combiné avec le premier sur les mêmes nouvelles cartes.
    if (manque.length >= 2) {
      var m1 = manque[0], m2 = manque[1], k6 = Math.max(1, Math.min(m1.plus, m2.plus));
      out.push({ t: 'Créer ' + k6 + ' carte' + (k6 > 1 ? 's' : '') + ' ' + m1.nom + ' + ' + m2.nom, effort: k6, cat: 'combiner',
        x: 'Chaque nouvelle carte porte les deux badges : deux écarts corrigés avec moins de cartes (ex. ' + (m1.k === 'animal' || m2.k === 'animal' ? 'ressource Animal sur une carte Plante' : 'un thème qui réunit ' + m1.nom + ' et ' + m2.nom) + ').',
        r: m1.nom + ' ' + fr1(m1.serie) + ' % → ' + fr1(pc(m1.cnt + k6, N + k6)) + ' % ; ' + m2.nom + ' ' + fr1(m2.serie) + ' % → ' + fr1(pc(m2.cnt + k6, N + k6)) + ' %.' });
    }
    // 7. Couleur de carte.
    var coulE = o.couleur.slice().sort(function (a, b) { return (a.serie - a.ref) - (b.serie - b.ref); })[0];
    if (coulE && coulE.ref - coulE.serie > 100 / Math.max(N, 1)) {
      var k7 = Math.max(1, aAjouter(coulE.cnt, N, coulE.ref / 100));
      out.push({ t: 'Créer ' + k7 + ' carte' + (k7 > 1 ? 's' : '') + ' ' + coulE.nom.toLowerCase() + (k7 > 1 ? 's' : ''), effort: k7, cat: 'couleur',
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
    if (Math.abs(dR) >= 1) {
      var typeR = o.req.types.slice().sort(function (a, b) { return (b.ref - b.serie) - (a.ref - a.serie); })[0];
      var sansReq = o.P.filter(function (c) { return !c.req && (c.valeur || 0) > 0; }).sort(function (a, b) { return (b.ecart || 0) - (a.ecart || 0); });
      out.push({ t: dR > 0 ? 'Ajouter un prérequis à ' + dR + ' carte' + (dR > 1 ? 's' : '') : 'Retirer le prérequis de ' + (-dR) + ' carte' + (dR < -1 ? 's' : ''), effort: Math.abs(dR), cat: 'prerequis', cartes: dR > 0 ? sansReq.slice(0, dR) : [],
        x: dR > 0 ? 'Prérequis de type « ' + (typeR ? typeR.nom.toLowerCase() : 'paramètre global') + ' »' + (sansReq.length ? ', d’abord sur les cartes trop fortes : ' + sansReq.slice(0, 2).map(nomCarte).join(', ') : '') + ' (le prérequis baisse aussi la valeur de la carte).' : 'Sur les cartes dont le prérequis ne colle pas au thème.',
        r: 'Cartes avec prérequis : ' + fr1(o.req.serie) + ' % → ' + fr1(pc(o.req.cnt + dR, N)) + ' % (officiel ' + fr1(o.req.ref) + ' %).' });
    }
    // 10. PV.
    var dP = Math.round((o.pv.ref - o.pv.serie) * N / 100);
    if (Math.abs(dP) >= 1) {
      out.push({ t: dP > 0 ? 'Donner des PV à ' + dP + ' carte' + (dP > 1 ? 's' : '') : 'Retirer les PV de ' + (-dP) + ' carte' + (dP < -1 ? 's' : ''), effort: Math.abs(dP), cat: 'pv',
        x: dP > 0 ? '1 PV (ou 1 PV par ressource sur une carte bleue), en baissant un autre effet de 5 M€ pour garder l’équilibre.' : 'Remplacer les PV par un effet de même valeur (1 PV = 5 M€ au barème).',
        r: 'Cartes à PV : ' + fr1(o.pv.serie) + ' % → ' + fr1(pc(o.pv.cnt + dP, N)) + ' % (officiel ' + fr1(o.pv.ref) + ' %).' });
    }
    // 11. Coût : médiane trop haute ou trop basse.
    if (o.cout.n && Math.abs(o.cout.med - medRef) >= 3) {
      var haut = o.cout.med > medRef, k11 = Math.max(1, Math.round(o.cout.n * 0.2));
      out.push({ t: 'Créer ' + k11 + ' carte' + (k11 > 1 ? 's' : '') + (haut ? ' bon marché (moins de 10 M€)' : ' chères (20 M€ et plus)'), effort: k11, cat: 'cout',
        x: 'Médiane du coût imprimé : ' + fr1(o.cout.med) + ' M€ contre ' + fr1(medRef) + ' M€ officiels. ' + (haut ? 'Petites cartes à effet simple (1 badge, 1 effet).' : 'Grosses cartes de fin de partie (PV, plusieurs crans).'),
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
  function ligne(nom, serie, ref, N, cnt, filtre, extra, verdict) {
    var v = verdict || verdictPct(serie, ref, N), on = S.filtre && filtre && S.filtre === filtre;
    return '<tr class="' + VCL[v] + (filtre ? ' sr-clic' : '') + (on ? ' sr-on' : '') + '"' + (filtre ? ' data-sr-f="' + esc(filtre) + '" title="Cliquer pour voir ces cartes"' : '') + '>' +
      '<td>' + VTX[v] + ' ' + esc(nom) + '</td><td>' + (cnt !== undefined && cnt !== null ? cnt : '') + '</td><td>' + fr1(serie) + ' %</td><td>' + fr1(ref) + ' %</td><td>' + sgn(serie - ref, ' pts') + '</td>' + (extra !== undefined ? '<td>' + extra + '</td>' : '') + '</tr>';
  }
  function tableau(titre, tete, lignes) { return '<div class="sr-bloc"><div class="sr-h">' + titre + '</div><table class="sr-t"><tr>' + tete.map(function (t) { return '<th>' + t + '</th>'; }).join('') + '</tr>' + lignes.join('') + '</table></div>'; }
  var FILTRES = {};
  function filtreDe(k, fn) { FILTRES[k] = fn; return k; }
  function htmlStats(o) {
    var h = [], N = o.N, R = o.R;
    FILTRES = {};
    // Badges.
    h.push(tableau('🏷️ Badges (référence ' + esc(REFS[S.ref]) + ', ' + R.badges.n + ' cartes officielles) — du plus gros écart au plus petit', ['Badge', 'Cartes', 'Série', 'Officiel', 'Écart', 'Pour revenir au ratio'],
      o.badges.map(function (b) {
        var fix = b.plus ? '+' + b.plus + ' carte' + (b.plus > 1 ? 's' : '') + ' ' + esc(b.nom) : b.moins ? (b.k === 'none' ? 'mettre un badge sur ' : 'retirer le badge de ') + b.moins + ' carte' + (b.moins > 1 ? 's' : '') : 'au ratio';
        return ligne(b.nom, b.serie, b.ref, N, b.cnt, filtreDe('b:' + b.k, function (c) { return aBadge(c, b.k); }), fix, b.verdict);
      }).concat(['<tr class="sr-na' + (S.filtre === 'b:wild' ? ' sr-on' : '') + ' sr-clic" data-sr-f="' + filtreDe('b:wild', function (c) { return aBadge(c, 'wild'); }) + '"><td>— Joker (compté à part, sans verdict)</td><td>' + o.joker + '</td><td>' + fr1(pc(o.joker, N)) + ' %</td><td>' + fr1(o.jokerRef) + ' %</td><td></td><td></td></tr>'])));
    h.push(tableau('🔢 Nombre de badges par carte', ['Badges', 'Cartes', 'Série', 'Officiel', 'Écart'], o.parCarte.map(function (p) {
      return ligne(p.k === 3 ? '3 ou plus' : String(p.k), p.serie, p.ref, N, p.cnt, filtreDe('n:' + p.k, function (c) { var l = badgesDe(c).length; return p.k < 3 ? l === p.k : l >= 3; }));
    })));
    // Coût.
    var cout = '<div class="sr-bloc"><div class="sr-h">💰 Coût imprimé</div><div class="sr-kv">' +
      '<span>Min <b>' + (o.cout.min !== null ? o.cout.min : '—') + '</b> (officiel ' + R.cout.min + ')</span><span>Max <b>' + (o.cout.max !== null ? o.cout.max : '—') + '</b> (officiel ' + R.cout.max + ')</span>' +
      '<span>Moyenne <b>' + fr1(o.cout.moy) + '</b> (officiel ' + fr1(R.cout.moy) + ')</span><span>Médiane <b>' + fr1(o.cout.med) + '</b> (officiel ' + fr1(R.cout.med) + ')</span></div>' +
      '<table class="sr-t"><tr><th>Tranche</th><th>Cartes</th><th>Série</th><th>Officiel</th><th>Écart</th></tr>' + o.cout.tranches.map(function (t, i) {
        var b = [[0, 9], [10, 19], [20, 29], [30, 999]][i];
        return ligne(['0 à 9 M€', '10 à 19 M€', '20 à 29 M€', '30 M€ et plus'][i], t.serie, t.ref, o.cout.n, t.cnt, filtreDe('c:' + i, function (c) { return c.cout !== null && c.cout >= b[0] && c.cout <= b[1]; }));
      }).join('') + '</table></div>';
    h.push(cout);
    // Valeur du barème.
    var v = o.valeur;
    h.push('<div class="sr-bloc"><div class="sr-h">⚖️ Valeur au barème du site (' + v.n + ' carte' + (v.n > 1 ? 's' : '') + ' évaluée' + (v.n > 1 ? 's' : '') + (v.nonEval ? ', ' + v.nonEval + ' non évaluée' + (v.nonEval > 1 ? 's' : '') : '') + ')</div><div class="sr-kv">' +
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
    return '<div class="sr-carte"><b>' + esc(c.titre || c.fichier) + '</b>' + (codeDe(c) ? ' <span class="sr-muted">' + esc(codeDe(c)) + '</span>' : '') +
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
      [o.nonEval, 'Non évaluées (élément absent du barème)', 'Solution : donner une valeur à l’élément avec « Ma valeur » dans l’onglet ⚖️ Équilibrage de la carte, puis recharger son RAW ici. Elles comptent déjà dans les badges, la couleur et le profil, pas dans les moyennes de valeur.'],
      [o.preludes, 'Préludes (comptés à part)', o.preludes.length ? 'Valeur visée 23 M€ (fourchette officielle 18 à 28). ' + (function () { var hors = o.preludes.filter(function (c) { return c.valeur !== null && (c.valeur < 18 || c.valeur > 28); }); return hors.length ? 'Hors fourchette : ' + hors.map(nomCarte).join(', ') + ' : à retoucher en premier.' : 'Tous dans la fourchette.'; })() : ''],
      [o.corpos, 'Corporations (comptées à part)', o.corpos.length ? 'Valeur visée autour de 68 M€ (fourchette officielle 57 à 74). ' + (function () { var hors = o.corpos.filter(function (c) { return c.valeur !== null && (c.valeur < 57 || c.valeur > 74); }); return hors.length ? 'Hors fourchette : ' + hors.map(nomCarte).join(', ') + '.' : 'Toutes dans la fourchette.'; })() : ''],
      [o.illisibles, 'Fichiers illisibles', 'Solution : rouvrir la carte dans le site et refaire « 📦 Export RAW » (seuls les RAW du site se lisent ici).']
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
  function htmlSolutions(o) {
    var L = solutions(o);
    var h = ['<div class="sr-bloc"><div class="sr-h">🛠️ Solutions pour revenir aux statistiques officielles (classées par effort)</div>'];
    if (!L.length) h.push('<p class="sr-muted">Rien à corriger : la série suit les cartes officielles.</p>');
    L.forEach(function (s, i) {
      h.push('<div class="sr-solu"><div><b>' + (i + 1) + '. ' + esc(s.t) + '</b> <span class="sr-effort">' + (s.effort ? s.effort + ' carte' + (s.effort > 1 ? 's' : '') + ' touchée' + (s.effort > 1 ? 's' : '') : 'aucune carte à toucher') + '</span></div>' +
        '<div>' + esc(s.x) + '</div><div class="sr-res">📈 ' + esc(s.r) + '</div></div>');
    });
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
    var o = stats(), h = [];
    h.push('<div class="sr-top"><label>Référence : <select id="sr-ref">' + Object.keys(REFS).map(function (k) { return '<option value="' + k + '"' + (S.ref === k ? ' selected' : '') + '>' + REFS[k] + '</option>'; }).join('') + '</select></label>' +
      '<button class="btn btn-p" type="button" id="sr-add">📂 Ajouter des fichiers RAW</button>' +
      (S.cartes.length ? '<button class="btn btn-g" type="button" id="sr-vider">🗑 Tout retirer</button>' : '') +
      '<input type="file" id="sr-files" accept=".png,image/png" multiple style="display:none"></div>');
    h.push('<p class="sr-muted">Calcul 100 % local et gratuit. Glisse aussi des fichiers RAW dans cette fenêtre. Recharger une carte modifiée (même série et numéro, ou même nom de fichier) remplace l’ancienne version. La carte en cours n’est pas touchée.</p>');
    if (S.msg) h.push('<p class="sr-msg">' + esc(S.msg) + '</p>');
    if (!S.cartes.length) { h.push('<div class="sr-vide">Charge les fichiers RAW de ta série (ou de toutes tes cartes) : « 📂 Ajouter des fichiers RAW ».</div>'); }
    else if (!o.R) h.push('<p class="sr-badtxt">Référence officielle absente (fichier equilibrage/reference-serie.js).</p>');
    else {
      h.push(bandeau(o.N));
      h.push('<div class="sr-resume">' + o.N + ' carte' + (o.N > 1 ? 's' : '') + ' projet dans les statistiques' +
        (o.preludes.length ? ' · ' + o.preludes.length + ' prélude' + (o.preludes.length > 1 ? 's' : '') : '') + (o.corpos.length ? ' · ' + o.corpos.length + ' corporation' + (o.corpos.length > 1 ? 's' : '') : '') +
        (o.illisibles.length ? ' · ' + o.illisibles.length + ' fichier' + (o.illisibles.length > 1 ? 's' : '') + ' illisible' + (o.illisibles.length > 1 ? 's' : '') : '') + '</div>');
      if (o.N) {
        var stH = htmlStats(o);
        h.push('<div class="sr-cols"><div class="sr-col">' + stH + '</div><div class="sr-col">' + htmlSolutions(o) + htmlCartes(o) + '</div></div>');
      } else h.push(htmlCartes(o));
    }
    $('sr-body').innerHTML = h.join('');
    brancher();
  }
  function brancher() {
    var b = $('sr-body');
    $('sr-ref').onchange = function () { S.ref = this.value; S.ia.res = null; rendre(); };
    $('sr-add').onclick = function () { $('sr-files').click(); };
    $('sr-files').onchange = function () { var f = this.files; charger(f).then(function () { $('sr-files') && ($('sr-files').value = ''); }); };
    if ($('sr-vider')) $('sr-vider').onclick = function () { S.cartes = []; S.filtre = null; S.ia.res = null; S.msg = ''; rendre(); };
    b.querySelectorAll('[data-sr-f]').forEach(function (el) { el.onclick = function () { var k = el.getAttribute('data-sr-f'); S.filtre = S.filtre === k ? null : k; rendre(); }; });
    b.querySelectorAll('[data-sr-tri]').forEach(function (el) { el.onclick = function () { S.tri = el.getAttribute('data-sr-tri'); rendre(); }; });
    if ($('sr-sansfiltre')) $('sr-sansfiltre').onclick = function () { S.filtre = null; rendre(); };
    if ($('sr-ia')) $('sr-ia').onclick = pistesIA;
    if ($('sr-ia-stop')) $('sr-ia-stop').onclick = function () { if (S.ia.abort) S.ia.abort.abort(); };
  }

  // ---------- Bouton facultatif « Proposer des pistes » (Claude reçoit les chiffres calculés ici) ----------
  var SCHEMA_IA = { type: 'object', additionalProperties: false, required: ['pistes'], properties: { pistes: { type: 'array', items: { type: 'object', additionalProperties: false,
    required: ['titre', 'idee', 'cartes', 'resultat'], properties: { titre: { type: 'string' }, idee: { type: 'string' }, cartes: { type: 'string' }, resultat: { type: 'string' } } } } } };
  function resumeTexte(o) {
    var L = ['Référence : ' + REFS[S.ref] + '. Série : ' + o.N + ' cartes projet, ' + o.preludes.length + ' préludes, ' + o.corpos.length + ' corporations.'];
    L.push('Badges (série % / officiel % / cartes à ajouter ou retirer) : ' + o.badges.map(function (b) { return b.nom + ' ' + fr1(b.serie) + '/' + fr1(b.ref) + (b.plus ? ' (+' + b.plus + ')' : b.moins ? ' (−' + b.moins + ')' : ''); }).join(' ; ') + '.');
    L.push('Badges par carte 0/1/2/3+ : ' + o.parCarte.map(function (p) { return fr1(p.serie) + '/' + fr1(p.ref); }).join(' ; ') + '.');
    L.push('Coût imprimé : médiane ' + fr1(o.cout.med) + ' (officiel ' + fr1(o.R.cout.med) + '), moyenne ' + fr1(o.cout.moy) + ' (officiel ' + fr1(o.R.cout.moy) + ').');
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
    $('serie-close').onclick = function () { o.classList.add('hidden'); };
    var m = o.querySelector('.modal');
    m.addEventListener('dragover', function (ev) { if (ev.dataTransfer && Array.prototype.indexOf.call(ev.dataTransfer.types || [], 'Files') >= 0) { ev.preventDefault(); m.classList.add('sr-drop'); } });
    m.addEventListener('dragleave', function () { m.classList.remove('sr-drop'); });
    m.addEventListener('drop', function (ev) { if (!ev.dataTransfer || !ev.dataTransfer.files || !ev.dataTransfer.files.length) return; ev.preventDefault(); ev.stopPropagation(); m.classList.remove('sr-drop'); charger(ev.dataTransfer.files); });
  }
  function ouvrir() { bati(); $('serie-overlay').classList.remove('hidden'); rendre(); }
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
    '.sr-e.sr-ok { color: #7fdc84; } .sr-e.sr-warn { color: #f0c040; } .sr-e.sr-bad { color: #ff8a7a; } .sr-sous { margin: 4px 0 8px; } .sr-sol { color: var(--gold, #f0c040); font-size: 12px; margin: 2px 0; }';
  document.head.appendChild(css);

  window.TMSerie = { ouvrir: ouvrir, charger: charger, stats: stats, solutions: solutions, etat: function () { return S; }, choisirReference: function (k) { if (REFS[k]) { S.ref = k; if (ouverte()) rendre(); } } };
})();
