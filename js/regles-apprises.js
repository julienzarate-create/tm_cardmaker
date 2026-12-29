// Point 501 (26 décembre 2026) : RÈGLES APPRISES. Le site repère seul, sans IA, les corrections mesurables que Julien refait après son
// rangement, et cherche leur cause dans la carte (longueur du titre, nombre de lignes, d'icônes, type, PV, prérequis).
//  - Après 10 cartes validées, si une cause nette apparaît, il propose UNE règle. Rien ne s'applique sans « Oui ». Pas de cause nette : rien.
//  - Une règle acceptée s'applique juste après « Optimiser » ou « Harmoniser », jamais sur une carte déjà validée ; « Annuler » la défait.
//  - À la validation, chaque règle appliquée est notée gardée, corrigée (de combien) ou annulée. Souvent corrigée : elle est recalée. Souvent
//    annulée : elle s'arrête. Tout se voit et se coupe dans Paramètres › Règles apprises.
//  - Rangement : localStorage « tm_regles_apprises » = { regles, cas, poses }. cas = les 60 dernières cartes mesurées ; poses = règles posées sur
//    les cartes pas encore validées.
(function () {
  'use strict';
  if (window.TM_COULISSES) return;
  var LS = 'tm_regles_apprises', CAS_MIN = 10, CAS_MAX = 60, TOUCHEES_MIN = 5, NET = 0.8, BRUIT = 0.2, MEME = 1;
  function el(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function n(v) { return Number(v) || 0; }
  function abs(v) { return Math.abs(v); }
  function arrondi(v) { return Math.round(v * 10) / 10; }
  function ecrit(v) { return String(arrondi(v)).replace('.', ','); }
  function mediane(l) { l = l.slice().sort(function (a, b) { return a - b; }); var m = l.length >> 1; return l.length % 2 ? l[m] : (l[m - 1] + l[m]) / 2; }
  var M = null;
  document.addEventListener('tm-synchro-recu', function (e) { if (e.detail.indexOf('l|' + LS) >= 0) M = null; });   // règles reçues d'un autre ordinateur
  function memoire() { if (!M) { try { M = JSON.parse(lsGet(LS) || 'null'); } catch (e) { M = null; } if (!M || typeof M !== 'object') M = {}; ['regles', 'cas'].forEach(function (k) { if (!Array.isArray(M[k])) M[k] = []; }); if (!M.poses) M.poses = {}; } return M; }
  function garder() { lsSet(LS, JSON.stringify(memoire())); }

  // ---------- Ce qui se corrige ----------
  // plus / moins : verbe quand la valeur monte / baisse (y vers le bas). genre : calque de texte ; groupe : icônes du corps de la carte.
  var CIBLES = {
    'titre.y': { genre: 'title', champ: 'y', quoi: 'le titre', plus: 'baisser', moins: 'monter', libre: true }, 'titre.h': { genre: 'title', champ: 'h', quoi: 'le titre', plus: 'agrandir', moins: 'réduire', libre: true },
    'effet.y': { genre: 'effect', champ: 'y', quoi: 'le texte d’effet', plus: 'baisser', moins: 'monter' }, 'description.y': { genre: 'description', champ: 'y', quoi: 'la description', plus: 'baisser', moins: 'monter' },
    'ambiance.y': { genre: 'flavor', champ: 'y', quoi: 'le texte d’ambiance', plus: 'baisser', moins: 'monter' }, 'ambiance.h': { genre: 'flavor', champ: 'h', quoi: 'le texte d’ambiance', plus: 'agrandir', moins: 'réduire' },
    'icones.haut': { groupe: 'haut', quoi: 'les icônes du haut', plus: 'baisser', moins: 'monter' }, 'icones.bas': { groupe: 'bas', quoi: 'les icônes du bas', plus: 'baisser', moins: 'monter' }
  };
  var CORPS = /^(resources|tiles|globalparameters|misc|parties|custom_assets|production|effect)$/, MILIEU = 600;   // au-dessus : rangées d'action et d'effet
  function duGroupe(c, g) { return CORPS.test(c.genre) && !c.prerequis && !c.pv && (c.y + c.h / 2 < MILIEU) === (g === 'haut'); }
  // Valeur d'une cible dans un état du journal : { v, signe } ; signe = ce qui doit être pareil pour pouvoir comparer deux états.
  function lire(cible, calques) {
    var C = CIBLES[cible];
    if (C.groupe) { var l = calques.filter(function (c) { return duGroupe(c, C.groupe); }); l.sort(function (a, b) { return a.genre + a.cle < b.genre + b.cle ? -1 : a.genre + a.cle > b.genre + b.cle ? 1 : a.x - b.x; }); return l.length ? { v: l.reduce(function (s, c) { return s + c.y; }, 0) / l.length, ys: l.map(function (c) { return c.y; }), signe: l.map(function (c) { return (c.cle || c.genre) + '×' + (c.quantite || 1); }).join('|') } : null; }
    var t = calques.filter(function (c) { return c.genre === C.genre; })[0];
    return t ? { v: t[C.champ], signe: C.libre ? '' : t.texte } : null;
  }

  // Icônes : elles comptent comme une seule correction si elles ont toutes bougé ensemble (une icône déplacée seule n'apprend rien sur les autres).
  function comparables(a, b) {
    if (!a || !b || a.signe !== b.signe) return false; if (!a.ys) return true;
    var d = a.ys.map(function (y, i) { return b.ys[i] - y; }); return Math.max.apply(null, d) - Math.min.apply(null, d) <= 2;
  }

  // ---------- Causes possibles, mesurées sur la carte affichée ----------
  var CAUSES = {
    titre: { nombre: true, sup: 'Quand le titre dépasse # caractères', inf: 'Quand le titre fait # caractères ou moins', unite: 'caractère' }, effet: { nombre: true, sup: 'Quand le texte d’effet dépasse # lignes', inf: 'Quand le texte d’effet fait # lignes ou moins', unite: 'ligne' },
    description: { nombre: true, sup: 'Quand la description dépasse # lignes', inf: 'Quand la description fait # lignes ou moins', unite: 'ligne' }, ambiance: { nombre: true, sup: 'Quand le texte d’ambiance dépasse # lignes', inf: 'Quand le texte d’ambiance fait # lignes ou moins', unite: 'ligne' },
    icones: { nombre: true, sup: 'Quand la carte a plus de # icônes', inf: 'Quand la carte a # icônes ou moins', unite: 'icône' },
    type: { noms: { green: 'Sur les cartes vertes', blue: 'Sur les cartes bleues', red: 'Sur les cartes rouges', prelude: 'Sur les Préludes', corporation: 'Sur les corporations' } },
    pv: { noms: { oui: 'Quand la carte a des points de victoire', non: 'Quand la carte n’a pas de points de victoire' } }, prerequis: { noms: { oui: 'Quand la carte a un prérequis', non: 'Quand la carte n’a pas de prérequis' } }
  };
  function caracteristiques() {
    var r = TMErgo.roles(), t = TMErgo.cardTexts(), c = TMApprentissage.calquesIci().map(TMApprentissage.decrire);
    function lignes(id) { return id && aLayers[id] && String(aLayers[id].data || '').trim() ? TMErgo.countLines(aLayers[id]) : 0; }
    return { titre: String(t.title || '').trim().length, effet: lignes(r.effect), description: lignes(r.description), ambiance: lignes(r.flavor), icones: c.filter(function (x) { return CORPS.test(x.genre) && !x.prerequis; }).length,
      type: String(TMErgo.templateName() || '').split('_')[0], pv: c.some(function (x) { return x.genre === 'VPs' || x.pv; }) ? 'oui' : 'non', prerequis: r.reqBox ? 'oui' : 'non' };
  }
  function vraie(cond, car) { if (!cond) return true; var v = car[cond.f]; return cond.op === '>' ? v > cond.v : cond.op === '<=' ? v <= cond.v : v === cond.v; }
  function valeurDe(r, car) { return r.pente ? r.valeur * (car[r.cond.f] - r.cond.v) : r.valeur; }

  // ---------- Chercher une cause nette ----------
  // cas : [{ car, c }] ; c = correction en px (0 = pas touché). Rend { cond, valeur, pente, justes, sur, note } ou null.
  function chercher(cas) {
    if (cas.length < CAS_MIN || cas.filter(function (x) { return abs(x.c) >= MEME; }).length < TOUCHEES_MIN) return null;
    var conds = [null], mieux = null;
    Object.keys(CAUSES).forEach(function (f) {
      var vals = cas.map(function (x) { return x.car[f]; }).filter(function (v, i, t) { return v !== undefined && t.indexOf(v) === i; });
      if (CAUSES[f].nombre) vals.sort(function (a, b) { return a - b; }).slice(0, -1).forEach(function (v) { conds.push({ f: f, op: '>', v: v }, { f: f, op: '<=', v: v }); });
      else if (vals.length > 1) vals.forEach(function (v) { conds.push({ f: f, op: '=', v: v }); });
    });
    function essayer(cond, valeur, pente, tol, dans, hors, malus) {
      var r = { cond: cond, valeur: valeur, pente: pente }, justes = dans.filter(function (x) { return abs(x.c - valeurDe(r, x.car)) <= tol(valeurDe(r, x.car)); }).length;
      var bruit = hors.filter(function (x) { return abs(x.c) >= MEME; }).length;
      if (justes / dans.length < NET || (hors.length && bruit / hors.length > BRUIT)) return;
      r.justes = justes; r.sur = dans.length; r.note = justes - 2 * (dans.length - justes) - 2 * bruit - malus;
      if (!mieux || r.note > mieux.note) mieux = r;
    }
    conds.forEach(function (cond) {
      var dans = cas.filter(function (x) { return vraie(cond, x.car); }), hors = cas.filter(function (x) { return !vraie(cond, x.car); });
      if (dans.length < TOUCHEES_MIN) return;
      var m = Math.round(mediane(dans.map(function (x) { return x.c; })));
      if (abs(m) >= MEME) essayer(cond, m, false, function (v) { return Math.max(1.5, abs(v) * 0.3); }, dans, hors, cond ? 0.5 : 0);
      // Correction qui grandit avec la cause : « 1 px par caractère en plus ».
      if (!cond || cond.op !== '>' || dans.map(function (x) { return x.car[cond.f]; }).filter(function (v, i, t) { return t.indexOf(v) === i; }).length < 4) return;
      var xy = 0, xx = 0; dans.forEach(function (x) { var q = x.car[cond.f] - cond.v; xy += q * x.c; xx += q * q; });
      var k = Math.round(xy / xx * 4) / 4; if (abs(k) >= 0.25) essayer(cond, k, true, function () { return 1.5; }, dans, hors, 1);
    });
    return mieux;
  }

  // ---------- Écrire une règle en français ----------
  function condition(c) { if (!c) return 'Sur toutes les cartes'; var K = CAUSES[c.f]; return K.nombre ? (c.op === '>' ? K.sup : K.inf).replace('#', c.v).replace(/\b([01]) (caractère|ligne|icône)s\b/, '$1 $2') : K.noms[c.v] || 'Sur les cartes « ' + c.v + ' »'; }
  function phrase(r) { var C = CIBLES[r.cible]; return condition(r.cond) + ', ' + (r.valeur > 0 ? C.plus : C.moins) + ' ' + C.quoi + ' de ' + ecrit(abs(r.valeur)) + ' px' + (r.pente ? ' par ' + CAUSES[r.cond.f].unite + ' en plus' : '') + '.'; }
  function reussite(r) { var g = r.suivi.filter(function (s) { return s.sort === 'gardée'; }).length; return r.suivi.length ? 'gardée ' + g + ' fois sur ' + r.suivi.length + ' (' + Math.round(100 * g / r.suivi.length) + ' %)' : 'pas encore utilisée'; }

  // ---------- Appliquer, juste après le rangement du site ----------
  var _valide = { id: null, oui: false };   // la carte affichée est-elle déjà validée ? (relu à chaque enregistrement de la carte)
  function suivreCarte() { var id = TMCartes.courante(); if (id) TMCartes.lire(id).then(function (f) { _valide = { id: id, oui: !!(f && f.valide) }; }).catch(function (e) { console.warn('[TM]', e); }); }
  // complet : toute la carte vient d'être recalculée ; sinon une règle déjà posée, ou un élément déplacé à la main, est laissé tel quel.
  // avant : la carte juste avant « Harmoniser » ; origine : son premier état. Une valeur déjà changée à la main n'est pas touchée.
  function appliquer(id, complet, avant, origine) {
    var actives = memoire().regles.filter(function (r) { return r.etat === 'active'; }); if (!actives.length || (_valide.id === id && _valide.oui)) return [];
    var car = caracteristiques(), poses = M.poses[id] || {}, faites = [];
    actives.forEach(function (r) {
      if (!vraie(r.cond, car)) return;
      var C = CIBLES[r.cible], l = TMApprentissage.calquesIci(), d = l.map(TMApprentissage.decrire), av = lire(r.cible, d), p = poses[r.id], v = Math.round(valeurDe(r, car)); if (!av || !v) return;
      if (p && !complet && abs(av.v - p.avant) >= MEME) return;
      if (!p && !complet && avant && origine) { var a0 = lire(r.cible, avant.calques), o0 = lire(r.cible, origine.donnees.calques); if (a0 && o0 && abs(a0.v - o0.v) >= MEME) return; }
      l.forEach(function (x, i) {
        if (C.groupe ? !duGroupe(d[i], C.groupe) : d[i].genre !== C.genre) return;
        if (C.champ === 'h') x.height = Math.max(18, Math.min(70, n(x.height) + v)); else x.y = n(x.y) + v;
      });
      poses[r.id] = { avant: av.v, apres: lire(r.cible, l.map(TMApprentissage.decrire)).v, signe: av.signe, x: r.cond ? car[r.cond.f] : 0 }; faites.push(r);
    });
    if (!faites.length) return faites;
    M.poses[id] = poses; var ids = Object.keys(M.poses); if (ids.length > 200) delete M.poses[ids[0]];
    garder(); drawProject(); saveToHistory();
    TMErgo.toast((faites.length > 1 ? faites.length + ' règles apprises appliquées : ' : 'Règle apprise appliquée : ') + faites.map(phrase).join(' ') + ' « Annuler » la défait.');
    return faites;
  }

  // ---------- Carte validée : suivre les règles, apprendre ----------
  // f = fiche du journal d'apprentissage (états « optimisee » ou « origine », et « validee ») ; car = causes, ou null si la carte n'est pas affichée.
  function observer(f, car) {
    var m = memoire(), ref = f.etats.optimisee, fin = f.etats.validee.donnees.calques, poses = m.poses[f.id] || {}, avant = {};
    var notes = [];
    Object.keys(poses).forEach(function (rid) {
      var r = m.regles.filter(function (x) { return x.id === rid; })[0], p = poses[rid]; if (!r) return;
      avant[r.cible] = p.apres - p.avant;
      var v = lire(r.cible, fin); if (!v || v.signe !== p.signe) return;
      var ecart = arrondi(v.v - p.apres), sort = abs(ecart) < MEME ? 'gardée' : abs(v.v - p.avant) < MEME ? 'annulée' : 'corrigée';
      r.suivi.push({ carte: f.titre || f.id, sort: sort, ecart: ecart, voulu: v.v - p.avant, x: p.x }); if (r.suivi.length > 40) r.suivi.shift();
      notes.push({ regle: phrase(r), sort: sort, ecart: ecart, phrase: phrase(r) + ' ' + sort.charAt(0).toUpperCase() + sort.slice(1) + (sort === 'corrigée' ? ' de ' + (ecart > 0 ? '+' : '−') + ecrit(abs(ecart)) + ' px' : '') + '.' });
      recaler(r);
    });
    if (notes.length || !f.regles) f.regles = notes;
    delete m.poses[f.id];
    // Une carte jamais rangée par le site n'apprend rien : on ne saurait pas ce que Julien a corrigé.
    if (ref && car && !f.dejaValidee) {
      var c = {}; Object.keys(CIBLES).forEach(function (k) { var a = lire(k, ref.donnees.calques), b = lire(k, fin); if (comparables(a, b)) c[k] = arrondi(b.v - a.v + (avant[k] || 0)); });
      m.cas = m.cas.filter(function (x) { return x.id !== f.id; }).concat({ id: f.id, car: car, c: c }).slice(-CAS_MAX);
    }
    garder(); proposer(); section();
  }
  function recaler(r) {
    var l = r.suivi.slice(r.recale || 0).slice(-5);
    if (l.filter(function (s) { return s.sort === 'annulée'; }).length >= 3) { r.etat = 'arretee'; TMErgo.toast('Règle arrêtée, tu l’annules souvent : ' + phrase(r)); return; }
    var k = l.filter(function (s) { return s.sort !== 'annulée'; }); if (l.filter(function (s) { return s.sort === 'corrigée'; }).length < 3) return;
    var v = r.pente ? Math.round(mediane(k.map(function (s) { return s.voulu / Math.max(1, s.x - r.cond.v); })) * 4) / 4 : Math.round(mediane(k.map(function (s) { return s.voulu; })));
    if (!v || v === r.valeur) return;
    (r.reglages || (r.reglages = [])).push(r.valeur); var ancienne = r.valeur; r.valeur = v; r.recale = r.suivi.length;
    TMErgo.toast('Règle recalée d’après tes corrections : ' + ecrit(abs(ancienne)) + ' → ' + ecrit(abs(v)) + ' px. ' + phrase(r));
  }

  // ---------- Proposer ----------
  function trouver() {
    var m = memoire(), prises = m.regles.map(function (r) { return r.cible; }), l = [];   // une règle refusée ou arrêtée n'est pas reproposée
    Object.keys(CIBLES).forEach(function (k) {
      if (prises.indexOf(k) >= 0) return;
      var r = chercher(m.cas.filter(function (x) { return x.c[k] !== undefined; }).map(function (x) { return { car: x.car, c: x.c[k] }; })); if (r) { r.cible = k; l.push(r); }
    });
    return l.sort(function (a, b) { return b.note - a.note; })[0] || null;
  }
  function proposer() {
    var r = trouver(), b = el('regle-proposee'); if (b) b.remove(); if (!r) return;
    b = document.createElement('div'); b.id = 'regle-proposee'; b.className = 'appr-carte'; b.setAttribute('role', 'status');
    b.innerHTML = '<b>Le site a remarqué une correction que tu refais</b><span>« ' + esc(phrase(r)) + ' » Vu sur ' + r.justes + ' cartes sur ' + r.sur + '. L’appliquer d’emblée ?</span><div><button type="button" class="as-btn alt" data-re="active">Oui, l’appliquer</button><button type="button" class="as-btn alt" data-re="refusee">Non</button></div>';
    b.addEventListener('click', function (e) { var q = e.target.closest('[data-re]'); if (q) { b.remove(); repondre(r, q.getAttribute('data-re')); } });
    document.body.appendChild(b);
  }
  function repondre(r, etat) {
    memoire().regles.push({ id: 'r' + Math.round(performance.timeOrigin + performance.now()).toString(36), cible: r.cible, cond: r.cond, valeur: r.valeur, pente: r.pente, vue: [r.justes, r.sur], etat: etat, suivi: [] });
    garder(); section(); TMErgo.toast(etat === 'active' ? 'Règle activée pour les prochaines cartes. Elle se coupe dans Paramètres, « Règles apprises ».' : 'Règle refusée : elle ne sera plus proposée.');
    if (etat !== 'active') proposer();
  }

  // ---------- Paramètres › Règles apprises ----------
  var ETATS = { active: 'active', coupee: 'coupée', refusee: 'refusée', arretee: 'arrêtée (souvent annulée)' };
  function section() {
    var host = el('stab-params'), s = el('regles-section'), l = memoire().regles; if (!host) return;
    if (!s) {
      s = document.createElement('div'); s.className = 'smod-section'; s.id = 'regles-section'; host.appendChild(s);
      s.addEventListener('click', function (e) {
        var b = e.target.closest('[data-regle]'); if (!b) return;
        var r = memoire().regles.filter(function (x) { return x.id === b.getAttribute('data-regle'); })[0]; if (!r) return;
        if (b.getAttribute('data-fait') === 'oublier') { M.regles = M.regles.filter(function (x) { return x !== r; }); } else { r.etat = r.etat === 'active' ? 'coupee' : 'active'; r.recale = r.suivi.length; }
        garder(); section();
      });
    }
    s.innerHTML = '<div class="smod-section-title">Règles apprises</div><div class="smod-label">Le site repère les corrections que tu refais et te propose de les faire à ta place. Il lui faut ' + CAS_MIN + ' cartes rangées par le site puis validées (' + memoire().cas.length + ' pour l’instant). Les cartes déjà validées ne changent jamais.</div>' +
      l.map(function (r) { return '<div class="smod-row"><span class="smod-label"><b>' + esc(phrase(r)) + '</b><br>' + ETATS[r.etat] + (r.etat === 'refusee' ? '' : ', ' + reussite(r)) + '</span><button type="button" class="smod-btn" data-regle="' + esc(r.id) + '">' + (r.etat === 'active' ? 'Couper' : 'Activer') + '</button><button type="button" class="smod-btn" data-regle="' + esc(r.id) + '" data-fait="oublier" title="La règle disparaît ; le site pourra la reproposer s’il la voit encore">Oublier</button></div>'; }).join('');
  }
  function bilan() { return memoire().regles.map(function (r) { return phrase(r) + ' ' + ETATS[r.etat] + (r.etat === 'refusee' ? '' : ', ' + reussite(r)) + (r.reglages ? ', recalée ' + r.reglages.length + ' fois (avant : ' + r.reglages.map(ecrit).join(', ') + ' px)' : ''); }); }

  function init() { section(); document.addEventListener('tm-mes-cartes', suivreCarte); suivreCarte(); }
  if (document.readyState === 'complete') init(); else window.addEventListener('load', init);
  window.TMRegles = { appliquer: appliquer, observer: observer, caracteristiques: caracteristiques, chercher: chercher, phrase: phrase, bilan: bilan, liste: function () { return memoire().regles; }, cas: function () { return memoire().cas; }, proposer: proposer };
})();
