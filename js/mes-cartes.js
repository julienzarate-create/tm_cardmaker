// 🗂️ « Mes cartes » (audit du 15 décembre 2026, points A1, D4 à D8) : toutes les cartes commencées sont gardées toutes
// seules dans la mémoire du navigateur (IndexedDB « tm_mes_cartes »), illustration comprise.
//  - Historique automatique : une carte entre dans « Mes cartes » dès qu'on la modifie ; elle survit à F5 et à la
//    fermeture du site (images comprises : l'illustration ne disparaît plus au rechargement).
//  - Pastilles vertes / rouges : image exportée, RAW exporté, titre, illustration, description, texte d'ambiance, équilibrage.
//  - Suppression : croix sur chaque carte, ou sélection de plusieurs cartes.
//  - Séries (fiche « Série » : nom, code = la série de la case « B07 », icône d'extension, style d'illustration) séparées
//    de l'historique : une carte appartient à une série quand sa série (rubrique Fichier) est le code de la fiche.
//  - « Dupliquer pour la carte suivante », « Exporter la série » (ZIP : CARTE_… et RAW_… + planche A4), « Analyser ».
// Rien n'est envoyé sur internet. Effacer les « données du site » dans le navigateur efface aussi « Mes cartes ».
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { console.warn('Mes cartes : mémoire du navigateur pleine', e); } }
  function toast(m) { if (window.TMErgo && TMErgo.toast) TMErgo.toast(m); }
  function E() { return window.TMErgo; }
  var O = window.TMOnglets;

  // ---------- Base du navigateur ----------
  var DB = 'tm_mes_cartes', _db = null;
  function base() {
    if (_db) return _db;
    _db = new Promise(function (ok, ko) {
      if (!window.indexedDB) { ko(new Error('Mémoire du navigateur indisponible')); return; }
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () {
        var d = r.result;
        if (!d.objectStoreNames.contains('cartes')) d.createObjectStore('cartes', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('images')) d.createObjectStore('images');
        if (!d.objectStoreNames.contains('series')) d.createObjectStore('series', { keyPath: 'id' });
      };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { ko(r.error); };
    });
    _db.catch(function (e) { console.warn('Mes cartes indisponible :', e); });
    return _db;
  }
  function tx(store, mode, fn) {
    return base().then(function (d) {
      return new Promise(function (ok, ko) {
        var t = d.transaction(store, mode), res;
        t.oncomplete = function () { ok(res); };
        t.onerror = function () { ko(t.error); };
        t.onabort = function () { ko(t.error); };
        res = fn(t);
      });
    });
  }
  function lire(store, cle) { return tx(store, 'readonly', function (t) { var o = {}; var q = t.objectStore(store).get(cle); q.onsuccess = function () { o.v = q.result; }; return o; }).then(function (o) { return o.v; }); }
  function tout(store) { return tx(store, 'readonly', function (t) { var o = { v: [] }; var q = t.objectStore(store).getAll(); q.onsuccess = function () { o.v = q.result || []; }; return o; }).then(function (o) { return o.v; }); }
  // Point 688 : toute carte ou série écrite ou effacée est signalée aux autres onglets.
  function signaler(store) { if (store !== 'images') O.change(); }
  function ecrire(store, val, cle) { if (window.TM_COULISSES) return Promise.resolve(); return tx(store, 'readwrite', function (t) { if (cle === undefined) t.objectStore(store).put(val); else t.objectStore(store).put(val, cle); }).then(function () { signaler(store); }); }
  function effacer(store, cle) { if (window.TM_COULISSES) return Promise.resolve(); return tx(store, 'readwrite', function (t) { t.objectStore(store).delete(cle); }).then(function () { signaler(store); }); }

  // Horloge et hasard propres au module (ne consomment pas Date.now / Math.random : les essais restent reproductibles).
  function maintenant() { return Math.round(performance.timeOrigin + performance.now()); }
  function hasard(n) { var a = new Uint32Array(1); crypto.getRandomValues(a); return a[0].toString(36).slice(0, n); }
  function nouvelId() { return 'c' + maintenant().toString(36) + hasard(5); }
  function empreinte(s) { var h = 5381; s = String(s || ''); for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + ':' + s.length; }

  // ---------- Carte en cours ----------
  var LS_COURANTE = 'tm_carte_courante';
  // Point 688 : la carte en cours est celle de CET onglet ; un onglet neuf part de la dernière carte écrite par le site.
  var courant = O.lire(LS_COURANTE) || lsGet(LS_COURANTE) || null;   // identifiant de la carte en cours dans « Mes cartes »
  var existe = false;        // la carte en cours a déjà une fiche dans la base
  var depart = null;         // non nul : carte à garder même sans action (reprise d'une ancienne sauvegarde, import, générateur)
  var dernier = null;        // empreinte de la dernière version enregistrée
  var ouverture = null;      // carte rouverte depuis « Mes cartes » : garde son identifiant
  var suspendu = !!window.TM_COULISSES;   // vrai : rien n'est enregistré (copie cachée du site, js/coulisses.js)
  var minuterie = null;
  var _seuilVierge = 0;      // point 155 : carte vide qui remplace une carte supprimée, gardée seulement après une action
  var cleImage = typeof WeakMap === 'function' ? new WeakMap() : null;   // image de la session → clé dans la base
  // Point 336 : clés écrites ou relues depuis l'ouverture du site. Le ménage (nettoyerImages) ne les touche jamais : une image juste écrite,
  // pas encore citée par sa fiche, ou remplacée puis remise (Annuler), était effacée (« une image est introuvable »).
  var clesSession = {};

  var _aReprendre = !!courant, _ongletNeuf = !O.lire(LS_COURANTE);   // lus par avantReprise
  if (!courant) { courant = nouvelId(); lsSet(LS_COURANTE, courant); O.noter(LS_COURANTE, courant); O.neuve(courant); existe = false; depart = 'reprise'; }
  else { existe = true; }    // reprise après F5 : la fiche existe peut-être déjà (vérifiée à la première écriture)

  // Une nouvelle carte commence (modèle choisi, carte vide, projet ouvert) : nouvelle fiche, sauf réouverture.
  function nouvelle() {
    if (minuterie) { clearTimeout(minuterie); minuterie = null; enregistrer(); }
    var avant = courant, rouverte = !!ouverture;
    if (ouverture) { courant = ouverture; ouverture = null; existe = true; depart = null; }
    else { courant = nouvelId(); existe = false; depart = null; O.neuve(courant); }
    dernier = null; _seuilVierge = 0; _quand = 0; _ratee = false; _vu = null;
    if (avant !== courant) O.rendre(avant);
    O.noter(LS_COURANTE, courant); if (avant !== courant) noterLignee(null);
    ailleurs(rouverte && !O.tient(courant));
    // Point 164 (habillage 10) : les propositions d'écriture de cette carte reviennent (colonne de droite).
    try { if (window.TMAssist && TMAssist.carteChangee) TMAssist.carteChangee(); } catch (e) { console.warn('[TM]', e); }
    if (window.TMOrigine) TMOrigine.charger();
  }
  // Appelée par la sauvegarde automatique (autoSave) : enregistrement une seconde après la dernière modification.
  function planifier() {
    if (suspendu) return;
    if (courant && aBouge()) _touchees[courant] = 1;
    if (minuterie) clearTimeout(minuterie);
    minuterie = setTimeout(function () { minuterie = null; enregistrer(); }, 1000);
  }
  // ---------- Point 688 : une carte, un seul onglet qui l'écrit ----------
  // La sauvegarde automatique est rangée deux fois : dans l'onglet (F5) et dans la mémoire commune (prochain onglet neuf), toujours
  // avec l'identifiant de SA carte. « Lignée » : jetons des pages dont cet onglet a déjà la version ; une fiche écrite par un autre
  // jeton est plus récente que la sauvegarde de l'onglet (Chrome avait endormi celui-ci pendant que la carte avançait ailleurs).
  var LS_DE = 'tm_autosave_de', LS_LIGNEE = 'tm_lignee';
  var _lignee = null;
  function noterLignee(l) {
    _lignee = l; var v = l ? JSON.stringify({ id: courant, jetons: l }) : null;
    O.noter(LS_LIGNEE, v); if (lsGet(LS_COURANTE) === courant) lsSet(LS_LIGNEE, v);
  }
  function ligneeGardee(id) {
    var l = null; try { l = JSON.parse((_ongletNeuf ? lsGet(LS_LIGNEE) : O.lire(LS_LIGNEE)) || 'null'); } catch (e) { l = null; }
    return l && l.id === id && Array.isArray(l.jetons) ? l.jetons : null;
  }
  function garderAuto(json) {
    if (O.noter('autosave', json)) O.noter(LS_DE, courant); else O.noter(LS_DE, null);
    localStorage.setItem('autosave', json); lsSet(LS_COURANTE, courant);   // pleine : l'erreur est vue par autoSave, l'ancienne paire reste ensemble
  }
  // oui : la carte affichée est écrite par un autre onglet. Rien n'est enregistré ici, et un voile couvre l'éditeur.
  function ailleurs(oui, perdue) {
    _ecritureSuspendue.ailleurs = !!oui;
    if (!oui) { O.voile(null); return; }
    if (minuterie) { clearTimeout(minuterie); minuterie = null; }
    lastAutoSave = ''; O.noter('autosave', null); O.noter(LS_DE, null); noterLignee(null);   // F5 : la carte sera relue dans « Mes cartes »
    O.voile(perdue ? 'Tu travailles maintenant sur cette carte dans un autre onglet' : 'Cette carte est déjà ouverte dans un autre onglet',
      'Pour ne rien écraser, une carte se modifie dans un seul onglet à la fois. « Travailler ici » enregistre la carte dans l’autre onglet, puis l’ouvre ici avec ses derniers changements.', [
        { texte: 'Travailler ici', fn: travaillerIci },
        { texte: 'Ouvrir une autre carte', fn: function () { ouvrir(); } },
        { texte: 'Revenir à l’accueil', fn: function () { if (typeof showStart === 'function') showStart(); } }]);
  }
  function travaillerIci() {
    var id = courant;
    return O.reprendre(id).then(function (ok) {
      if (id !== courant) { if (ok) O.rendre(id); return; }
      if (!ok) { ailleurs(true); toast('L’autre onglet n’a pas rendu la carte : réessaie.'); return; }
      return lire('cartes', id).then(function (r) {
        if (r) return ouvrirCarte(id, { garderCourante: true, fiche: r });
        // Supprimée entre-temps : ce qui est affiché devient une carte neuve.
        ailleurs(false); O.rendre(id); supprimeeAilleurs();
      });
    }).catch(function (e) { console.warn('[TM]', e); ailleurs(true); });
  }
  O.sur('ceder', function (id) {
    if (id !== courant) return;
    try { if (!ecritureSuspendue() && typeof autoSaveImmediately === 'function') autoSaveImmediately(); } catch (e) { console.warn('[TM]', e); }
    if (minuterie) { clearTimeout(minuterie); minuterie = null; }
    return enregistrer();
  });
  O.sur('perdue', function (id) { if (id === courant) ailleurs(true, true); });
  // Une carte ou une série a changé dans un autre onglet : bande, « Mes cartes », numéro de la carte affichée.
  O.sur('change', function () {
    var id = courant;
    return chargerSeries().then(function () { return existe && !ecritureSuspendue() ? lire('cartes', id) : false; }).then(function (r) {
      if (r === false || id !== courant || ecritureSuspendue()) return;
      if (!r) { if (existe && _quand) supprimeeAilleurs(); }
      else if (adopter(r)) autoSaveImmediately();
    }).catch(function (e) { console.warn('[TM]', e); }).then(function () { notifier(); if (ouverte()) rendre(); });
  });
  function supprimeeAilleurs() {
    oublierCourante();
    toast('Cette carte a été supprimée dans un autre onglet. Elle reste affichée ici : si tu la modifies, elle sera gardée comme une nouvelle carte.');
  }
  // Ce qu'un autre onglet peut changer dans la carte affichée sans l'ouvrir : numéro et série (« Renuméroter la série »), nom, « ne pas
  // compter ». Repris ici avant toute écriture, sinon l'ancienne valeur reviendrait. _vu : valeurs de la fiche à la dernière lecture.
  var _vu = null;
  function resume(json) {
    var cal = JSON.parse(json), t = cal[0] && cal[0]._jz ? cal[0] : {}, f = cal.filter(function (l) { return l && l.type === 'base'; })[0] || {};
    return { num: { serie: t.serie || '', num: typeof t.num === 'number' ? t.num : null, numLettre: t.numLettre, rectifiee: t.rectifiee === true ? true : undefined }, _horsCompte: f._horsCompte, _nomCarte: f._nomCarte };
  }
  function noterVu(json) { try { _vu = resume(json); } catch (e) { _vu = null; } }
  function adopter(rec) {
    if (!_vu || !rec.json) return false;
    var n, f = aLayers.dragdropdiv0, change = false; try { n = resume(rec.json); } catch (e) { return false; }
    function autre(k) { return JSON.stringify(n[k]) !== JSON.stringify(_vu[k]); }
    if (autre('num') && window.TMNum) { TMNum.depuisSauvegarde(n.num); change = true; }
    ['_horsCompte', '_nomCarte'].forEach(function (k) { if (f && autre(k)) { if (n[k] === undefined) delete f[k]; else f[k] = n[k]; change = true; } });
    _vu = n;
    if (change) drawProject();
    return change;
  }
  // Ouverture du site (js/editeur/demarrage.js) : dit quelle sauvegarde reprendre, puis appelle fin(sauvegarde). Rien n'est écrit d'ici là.
  // fin() sans valeur : la mémoire commune, comme avant ; fin(null) : page vide ; fin(false) : une autre carte a été ouverte entre-temps.
  function avantReprise(fin) {
    var id = courant;
    if (window.TM_COULISSES || !_aReprendre) { fin(); return; }
    var neuf = _ongletNeuf, auto = null;
    try { auto = JSON.parse((neuf ? lsGet('autosave') : O.lire(LS_DE) === id ? O.lire('autosave') : null) || 'null'); } catch (e) { auto = null; }
    // Après F5, le navigateur peut mettre un instant à rendre le verrou de la page d'avant.
    O.prendre(id, neuf ? 250 : 1000).then(function (ok) {
      return lire('cartes', id).catch(function () { return null; }).then(function (r) {
        if (id !== courant) { if (ok) O.rendre(id); fin(false); return; }
        if (!ok && (neuf || !r || !r.json)) {   // dernière carte ouverte dans un autre onglet : celui-ci part d'une page vide
          courant = nouvelId(); existe = false; depart = null; O.noter(LS_COURANTE, courant); O.neuve(courant);
          fin(neuf ? null : auto); return;
        }
        O.noter(LS_COURANTE, id);
        var l = ligneeGardee(id), depasse = !!(r && r.json && r.onglet && l && l.indexOf(r.onglet) < 0);
        if (r && r.json && (!ok || !auto || depasse)) auto = JSON.parse(r.json);
        if (!ok) { ailleurs(true); fin(auto); return; }
        noterLignee(r && r.onglet ? [r.onglet] : []); if (r && r.json) noterVu(r.json);
        fin(auto);
      });
    }).catch(function (e) { console.warn('[TM] reprise', e); fin(id === courant ? auto : false); });
  }

  function calquesCourants() { try { return JSON.parse(lastAutoSave || 'null'); } catch (e) { return null; } }
  function estImage(l) { return l && (l.type === 'userFile' || l.type === 'embedded'); }

  // Image de la session → Blob (une seule fois par image).
  function versBlob(img) {
    var src = img && img.src;
    if (src && /^(data|blob):/.test(src)) return fetch(src).then(function (r) { return r.blob(); });
    return new Promise(function (ok, ko) {
      try {
        var c = document.createElement('canvas'); c.width = img.naturalWidth || img.width; c.height = img.naturalHeight || img.height;
        c.getContext('2d').drawImage(img, 0, 0);
        c.toBlob(function (b) { if (b) ok(b); else ko(new Error('image illisible')); }, 'image/png');
      } catch (e) { ko(e); }
    });
  }
  var _imageRatee = false;   // une image de la dernière sauvegarde n'a pas pu être écrite (alerte : js/memoire-navigateur.js)
  function garderImages(calques) {
    if (!(calques || []).some(estImage)) { _imageRatee = false; return Promise.resolve({}); }
    return clesImages().then(function (la) { return garderImagesAvec(calques, la); });
  }
  function clesImages() {
    return tx('images', 'readonly', function (t) { var o = { v: null }, q = t.objectStore('images').getAllKeys(); q.onsuccess = function () { o.v = q.result || []; }; return o; }).then(function (o) { return o.v; });
  }
  // la : clés vraiment présentes dans la base. Une image effacée entre-temps (autre onglet) est réécrite sous la même clé.
  function garderImagesAvec(calques, la) {
    var table = {}, attente = []; _imageRatee = false;
    (calques || []).forEach(function (l) {
      if (!estImage(l) || !(l.iNum >= 0)) return;
      var img = userImageList[l.iNum]; if (!img) return;
      var cle = cleImage && cleImage.get(img);
      if (cle && la.indexOf(cle) >= 0) { table[l.iNum] = cle; return; }
      cle = cle || 'i' + maintenant().toString(36) + hasard(6); clesSession[cle] = 1;
      attente.push(versBlob(img).then(function (b) { return ecrire('images', b, cle); }).then(function () { if (cleImage) cleImage.set(img, cle); table[l.iNum] = cle; })
        .catch(function (e) { console.warn('Mes cartes : image non gardée', e); _imageRatee = true; if (window.TMMemoire) TMMemoire.echec(e, 'image'); }));
    });
    return Promise.all(attente).then(function () { return table; });
  }
  // Vignette : la carte dessinée « propre » (sans cadres de l'éditeur), en petit.
  function vignette() {
    try {
      var c = $('cmcanvas'), out = document.createElement('canvas'), w;
      window.TM_CLEAN = true;
      try { drawProject(); w = 600; /* point 154 (habillage 9) : 600 px de large, grand aperçu lisible */ out.width = w; out.height = Math.round(w * c.height / c.width); out.getContext('2d').drawImage(c, 0, 0, out.width, out.height); }
      finally { window.TM_CLEAN = false; drawProject(); }
      return out.toDataURL('image/jpeg', 0.82);
    } catch (e) { console.warn('Mes cartes : vignette impossible', e); return ''; }
  }
  // Point 696 : vignette redessinée en coulisses. h = empreinte de la carte dessinée : si la carte a changé entre-temps, sa propre écriture a
  // déjà refait la vignette. vd (champ facultatif de la fiche, jamais dans le RAW) = version du site qui a dessiné la vignette.
  // Rend vrai si l'image a changé ; sans = true : la bande est prévenue plus tard par l'appelant.
  var VERSION_SITE = (function () { var s = document.querySelector('script[src*="js/coulisses.js"]'); return s ? (s.getAttribute('src').split('?v=')[1] || '') : ''; })();
  function majVignette(id, h, image, sans) {
    var fin = _enCours.then(function () { return lire('cartes', id); }).then(function (r) {
      if (!r || r.attente || r.h !== h || !image) return false;
      var autre = r.vignette !== image; if (!autre && r.vd === VERSION_SITE) return false;
      r.vignette = image; r.vd = VERSION_SITE;
      return ecrire('cartes', r).then(function () { if (autre && !sans) notifier(); return autre; });
    }).catch(function (e) { console.warn('[TM] vignette', e); return false; });
    _enCours = fin; return fin;
  }
  // Pastilles : true = vert, false = rouge, null = sans objet.
  function pastilles(h, ancienne) {
    var p = { image: !!(ancienne && ancienne.expImage === h), raw: !!(ancienne && ancienne.expRaw === h), titre: false, illustration: false, description: false, ambiance: false, equilibrage: null };
    try {
      var t = E().cardTexts();
      p.titre = !!t.title; p.description = !!(t.description || (t.effects && t.effects.length)); p.ambiance = !!t.flavor;
      if (t.flavorId === null) p.ambiance = null;
    } catch (e) { console.warn(e); }
    try { p.illustration = !!(E().artLayer && E().artLayer()); } catch (e) { console.warn(e); }
    try { var v = window.TMAssist && TMAssist.verdictCourant ? TMAssist.verdictCourant() : null; p.equilibrage = v === null ? null : v === 'ok'; } catch (e) { console.warn(e); }
    return p;
  }
  // Enregistre la carte en cours dans « Mes cartes » (force : même si elle n'a pas encore été modifiée).
  var _enCours = Promise.resolve(), _ecritures = 0;   // _ecritures : enregistrements demandés, pas encore finis (point 299)
  function fini() { _ecritures--; }
  // Point 499 : heure de la dernière écriture réussie de la carte en cours, et dernière écriture ratée (js/sauvegarde-page.js).
  var _quand = 0, _ratee = false;
  function sauvegarde() { return { attente: _ecritures > 0 || !!aEcrire(), quand: _quand, ratee: _ratee }; }
  function enregistrer(force) {
    _ecritures++;
    _enCours = _enCours.then(function () { return enregistrerMaintenant(force); }).catch(function (e) { console.warn('Mes cartes : enregistrement impossible', e); _ratee = true; if (window.TMMemoire) TMMemoire.echec(e); });
    _enCours.then(fini);
    return _enCours;
  }
  // Avant un export (point 310) : la carte affichée n'est écrite que si un changement attend encore ; sinon sa fiche reste telle quelle.
  function mettreAJour() { return enregistrer(!existe); }
  // Ce qu'il y a à écrire pour la carte en cours, ou null (carte vide, déjà enregistrée, pas encore commencée).
  function aEcrire(force) {
    if (suspendu || ecritureSuspendue() || !courant || typeof lastAutoSave !== 'string' || !lastAutoSave) return null;
    var json = lastAutoSave, h = empreinte(json);
    if (!force && h === dernier) return null;
    var cal = calquesCourants();
    if (!cal || cal.length < 3) return null;   // carte vide (tête + fond seulement)
    // Modèle tout juste posé, rien d'autre : pas encore une carte commencée (une action de l'utilisateur ajoute une étape
    // à Annuler / Refaire).
    if (!existe && !force && depart === null && !(typeof undoHistory !== 'undefined' && undoHistory.length > 1)) return null;
    if (!existe && !force && _seuilVierge && typeof undoHistory !== 'undefined' && undoHistory.length <= _seuilVierge) return null;
    return { json: json, cal: cal, h: h };
  }
  // Point 586 : le moindre changement visible fait par l'utilisateur (à la main, par l'IA ou sur toute la série) retire la coche verte. Ce que le
  // site remet à jour tout seul en ouvrant une ancienne carte (aucune étape dans Annuler / Refaire) ne compte pas : la coche est gardée.
  var _touchees = {}, _depart = null;   // cartes modifiées depuis leur validation : { identifiant : 1 } ; étape d'Annuler à l'ouverture ou à la validation
  function aBouge() { return typeof undoHistory !== 'undefined' && undoHistory.length > 1 && undoHistory[undoIndex] !== _depart; }
  function vuDe(json, images) {
    var cal = JSON.parse(json), fond = cal.filter(function (l) { return l && l.type === 'base'; })[0] || {};
    cal.forEach(function (l) { if (estImage(l)) l.type = 'embedded'; });   // une image glissée devient « embedded » à la réouverture : c'est la même
    return TMComparaison.signature(cal, images) + JSON.stringify([fond._imgH || 0]);   // hauteur de l'illustration : visible aussi
  }
  function coche(rec, json, images) {
    if (!rec.valide) return;
    var touchee = _touchees[rec.id] || (rec.id === courant && aBouge());
    try { if (vuDe(rec.json, rec.images) === vuDe(json, images)) return; } catch (e) { console.warn('[TM]', e); return; }
    if (touchee) { delete rec.valide; delete rec.valideSig; } else rec.valideSig = TMComparaison.signature(JSON.parse(json), images);
  }
  function enregistrerMaintenant(force) {
    var e = aEcrire(force); if (!e) return Promise.resolve();
    var json = e.json, cal = e.cal, h = e.h;
    var id = courant;
    return lire('cartes', id).then(function (ancienne) {
      if (id !== courant) return;   // la carte a changé pendant la lecture
      // Point 688 : supprimée, ou renumérotée, par un autre onglet depuis la dernière écriture.
      if (!ancienne && existe && _quand) { supprimeeAilleurs(); return; }
      if (ancienne && adopter(ancienne)) { autoSaveImmediately(); return enregistrerMaintenant(true); }
      return garderImages(cal.slice(1)).then(function (images) {
        if (id !== courant || ecritureSuspendue() || !O.tient(id)) return;
        var num = window.TMNum ? TMNum.etat() : {}, t = {};
        // Point 778 : série et numéro de la fiche = ceux écrits dans la carte qu'on enregistre (sa tête), pas ceux de l'éditeur
        // à cet instant : entre la demande d'enregistrement et l'écriture, une autre carte a pu commencer à s'ouvrir.
        try { var vu = resume(json); if (cal[0] && cal[0]._jz) num = { serie: vu.num.serie, num: vu.num.num, numLettre: vu.num.numLettre }; } catch (e) { console.warn('[TM]', e); }
        try { t = E().cardTexts(); } catch (e) { console.warn(e); }
        var rec = ancienne || { id: id, cree: maintenant() };
        coche(rec, json, images);
        rec.modifie = maintenant(); rec.json = json; rec.h = h; rec.images = images; rec.onglet = O.jeton;
        if (_touchees[id] || aBouge()) rec.main = 1;   // point 806 : la carte a été modifiée dans l'éditeur (jamais retiré)
        rec.titre = t.title || (window.TMNum && TMNum.nomDonne()) || ''; rec.modele = t.template || ''; rec.serie = num.serie || ''; rec.num = typeof num.num === 'number' ? num.num : null;
        if (num.numLettre) rec.numLettre = num.numLettre; else delete rec.numLettre;   // point 709
        // Point 83 (habillage 6) : la carte est rattachée à la FICHE de sa série (identifiant), plus seulement à sa lettre :
        // une ancienne carte de même lettre (fiche supprimée puis recréée) ne se mélange plus à la bande d'une nouvelle série.
        var sc = serieCourante();
        if (sc && codeDe(sc.code) === codeDe(rec.serie)) rec.serieId = sc.id; else if (!rec.serie) delete rec.serieId;
        rec.vignette = vignette(); rec.vd = VERSION_SITE;
        rec.p = pastilles(h, ancienne);
        // Point 44 ter (habillage 4) : icônes encore à confirmer (signal sur la vignette de la bande et de « Mes cartes »).
        try { rec.aConfirmer = window.TMImport && TMImport.pendingUnknowns ? TMImport.pendingUnknowns().length : 0; } catch (e) { rec.aConfirmer = 0; }
        noterLignee((_lignee || []).filter(function (j) { return j !== O.jeton; }).slice(-1).concat(O.jeton)); noterVu(json);   // avant l'écriture : la page peut se fermer juste après
        return ecrire('cartes', rec).then(function () { if (id !== courant) { notifier(); return; } existe = true; dernier = h; _quand = rec.modifie; _ratee = _imageRatee; if (window.TMMemoire && !_imageRatee) TMMemoire.reussi(); if (ouverte()) rendre(); notifier(); });
      });
    });
  }
  // Un fichier vient d'être exporté (« raw » ou « image ») : pastille verte tant que la carte ne change pas.
  var _exports = Promise.resolve();   // l'un après l'autre (« Enregistrer les deux » : une seule validation, point 317)
  function exporte(genre) {
    var h = typeof lastAutoSave === 'string' ? empreinte(lastAutoSave) : null, id = courant, ecrit = enregistrer(true), neuve = null;
    _exports = _exports.then(function () { return ecrit; }).then(function () {
      return lire('cartes', id).then(function (r) {
        if (!r) return;
        if (genre === 'raw') r.expRaw = h; else r.expImage = h;
        r.p = r.p || {}; if (genre === 'raw') r.p.raw = true; else r.p.image = true;
        // Point 47 (habillage 4) : une carte exportée passe en « validée » toute seule (le V s'en va dès qu'on la modifie ensuite, point 586).
        if (!r.valide) neuve = r;
        signer(r);
        return ecrire('cartes', r);
      });
    }).then(function () { notifier(); if (neuve) vientDEtreValidee(neuve); }).catch(function (e) { console.warn(e); });
  }
  // Champs en plus sur la fiche de la carte en cours (validée, générée, fichier d'origine…), sans toucher à la carte.
  function marquer(champs) {
    var neuve = null;
    return enregistrer(true).then(function () {
      return lire('cartes', courant).then(function (r) {
        if (!r) return;
        if (champs.valide && !r.valide) neuve = r;
        for (var k in champs) { if (champs[k] === null) delete r[k]; else r[k] = champs[k]; }
        if (champs.valide) signer(r); else if (!r.valide) delete r.valideSig;
        return ecrire('cartes', r);
      });
    }).then(function () { notifier(); if (neuve) vientDEtreValidee(neuve); if (ouverte()) rendre(); });
  }
  // Point 327 : coche verte = « regardée et bonne telle qu'elle est » : ce qu'elle montre est noté avec elle.
  function signer(r) {
    r.valide = true;
    delete _touchees[r.id]; if (r.id === courant && typeof undoHistory !== 'undefined') _depart = undoHistory[undoIndex];
    try { r.valideSig = TMComparaison.signature(JSON.parse(r.json), r.images); } catch (e) { delete r.valideSig; }
  }
  // Carte signalée par le bilan de la série : la coche verte s'en va, rien d'autre ne change. Après les enregistrements en attente.
  function devalider(id) {
    var fin = _enCours.then(function () { return lire('cartes', id); }).then(function (r) {
      if (!r || !r.valide) return;
      delete r.valide; delete r.valideSig; return ecrire('cartes', r).then(notifier);
    }).catch(function (e) { console.warn('[TM]', e); });
    _enCours = fin; return fin;
  }
  // Point 465 : change un champ du fond d'une carte (fn(fond)), ouverte dans l'éditeur ou non. Le dessin ne change pas : la vignette, la coche verte et
  // l'image déjà exportée restent bonnes ; le RAW déjà exporté, lui, n'a pas ce champ.
  function modifierFond(id, fn) {
    if (id === courant && aLayers.dragdropdiv0) { fn(aLayers.dragdropdiv0); drawProject(); saveToHistory(); if (typeof autoSaveImmediately === 'function') autoSaveImmediately(); return enregistrer(true); }
    var fin = _enCours.then(function () { return lire('cartes', id); }).then(function (r) {
      var cal = r && r.json ? JSON.parse(r.json) : [], fond = cal.filter(function (l) { return l && l.type === 'base'; })[0]; if (!fond) return;
      fn(fond); var h = empreinte(JSON.stringify(cal));
      if (r.expImage && r.expImage === r.h) r.expImage = h;
      if (r.p) r.p.raw = false;
      r.json = JSON.stringify(cal); r.h = h; r.modifie = maintenant(); r.onglet = O.jeton;
      return ecrire('cartes', r).then(notifier);
    }).catch(function (e) { console.warn('Mes cartes : enregistrement impossible', e); if (window.TMMemoire) TMMemoire.echec(e); });
    _enCours = fin; return fin;
  }
  // Point 317 : une carte vient de passer en « Carte validée » (js/dossier-backup.js en écrit une copie sur le disque).
  function vientDEtreValidee(fiche) { try { document.dispatchEvent(new CustomEvent('tm-carte-validee', { detail: fiche })); } catch (e) { console.warn('[TM]', e); } }
  // Prévient la bande des cartes (js/series.js) qu'une fiche a changé.
  function notifier() { try { document.dispatchEvent(new CustomEvent('tm-mes-cartes')); } catch (e) { console.warn('[TM]', e); } }

  // ---------- Ouvrir une carte gardée ----------
  function imagesDe(rec) {
    var t = rec.images || {}, out = {};
    return Promise.all(Object.keys(t).map(function (iNum) {
      return lire('images', t[iNum]).then(function (b) {
        if (!b) return;
        return new Promise(function (ok) {
          var im = new Image(); im.onload = function () { if (cleImage) cleImage.set(im, t[iNum]); clesSession[t[iNum]] = 1; out[iNum] = im; if (window.TM_COULISSES) URL.revokeObjectURL(im.src); ok(); };
          im.onerror = function () { ok(); }; im.src = URL.createObjectURL(b);
        });
      });
    })).then(function () { return out; });
  }
  // Calques (avec tête) + images retrouvées → carte dans l'éditeur. Les images introuvables sont retirées avec un message.
  var _perdues = 0;
  function poser(calques, images) {
    var perdues = 0;
    calques = calques.filter(function (l, i) {
      if (i === 0 || !estImage(l)) return true;
      var im = images[l.iNum];
      if (!im) { perdues++; return false; }
      l.iNum = userImageList.length; userImageList.push(im); l.type = 'embedded';
      if (!l.name) l.name = l._art ? 'Illustration' : 'Image';
      return true;
    });
    loadFrom(calques, false); _perdues = perdues;
    if (perdues) toast(perdues === 1 ? 'Une image n’a pas pu être retrouvée dans « Mes cartes ».' : perdues + ' images n’ont pas pu être retrouvées dans « Mes cartes ».');
  }
  // Point 806 : une carte « jamais retouchée » = pas validée, jamais modifiée dans l'éditeur depuis ce lot (`main` sur sa fiche, posé plus bas à
  // l'enregistrement), et sans travail noté par le journal d'apprentissage (moins de 5 secondes de gestes, carte pas finie). Une carte sans fiche
  // dans le journal n'y a droit que si elle est née après lui (26 décembre 2026) : pour une carte plus ancienne, on ne sait pas, donc on ne
  // touche à rien. Le journal est lu directement (il ne tourne pas partout) ; il est ouvert avec SON schéma, pour ne jamais le créer vide.
  var JOURNAL_NE = Date.UTC(2026, 11, 25, 23), TRAVAIL_MIN = 5000;
  function ficheJournal(id) {
    return new Promise(function (ok) {
      var r; try { r = indexedDB.open('tm_apprentissage', 1); } catch (e) { ok(undefined); return; }
      r.onupgradeneeded = function () { r.result.createObjectStore('cartes', { keyPath: 'id' }); r.result.createObjectStore('images'); };
      r.onerror = function () { ok(undefined); };
      r.onsuccess = function () {
        var d = r.result, f = null;
        try { var t = d.transaction('cartes', 'readonly'), q = t.objectStore('cartes').get(id); q.onsuccess = function () { f = q.result || null; }; t.oncomplete = function () { d.close(); ok(f); }; t.onerror = t.onabort = function () { d.close(); ok(undefined); }; }
        catch (e) { d.close(); ok(undefined); }
      };
    });
  }
  function jamaisRetouchee(rec) {
    if (!rec || rec.valide || rec.main || rec.attente) return Promise.resolve(false);
    return ficheJournal(rec.id).then(function (f) {
      if (f === undefined) return false;   // journal illisible : dans le doute, on ne touche à rien
      if (f) return !f.fin && !f.dejaValidee && !(Number(f.actif) >= TRAVAIL_MIN);
      return Number(rec.cree) >= JOURNAL_NE;
    });
  }
  function ouvrirCarte(id, opts) {
    opts = opts || {};   // fiche : version à ouvrir ; fidele : aucun remplacement d'icône (js/coulisses.js, point 310)
    return (opts.fiche ? Promise.resolve(opts.fiche) : lire('cartes', id)).then(function (rec) {
      if (!rec) { toast('Cette carte n’existe plus.'); return; }
      // Points 42 et 43 (habillage 4) : carte lue par un import de plusieurs cartes, pas encore construite.
      if (rec.attente && window.TMSeries) return TMSeries.construire(id);
      var office = false;
      return O.prendre(id).then(function () { return opts.fiche ? rec : lire('cartes', id); }).then(function (r) { rec = r || rec; return opts.fiche || opts.fidele || opts.sansOffice || opts.garderCourante ? false : jamaisRetouchee(rec); })
      .then(function (j) { office = j; return imagesDe(rec); }).then(function (images) {
        var cal = JSON.parse(rec.json);
        if (!opts.garderCourante) enregistrer();
        if (id !== courant) delete _touchees[id];
        ouverture = id;
        if (typeof hideStart === 'function') hideStart();
        resetProject(false);
        if (window.TMAssist && TMAssist.resetCard) TMAssist.resetCard();
        poser(cal, images);
        dernier = rec.h || null; _quand = rec.modifie || 0; noterVu(rec.json); if (O.tient(id)) noterLignee(rec.onglet ? [rec.onglet] : []);
        if (window.TMSeries && !opts.fidele) TMSeries.convertirInconnues();   // point 44 bis
        // Point 793 : carte pas encore validée : titre centré dans son bandeau (jamais une carte validée, jamais un titre placé à la main).
        // Aussi pour l'enregistrement d'une série en coulisses (opts.fidele) : le fichier enregistré est celui qu'on verrait en ouvrant la carte.
        // Point 806 : première ouverture d'une carte pas validée et jamais retouchée (jamaisRetouchee) : mise en page d'office (titre, boîte de
        // production, textes resserrés, rangées sur une ligne, « Texte de règle »). La carte telle qu'elle était est gardée juste avant dans
        // Annuler : un seul « Annuler » la rend. Le champ `_office` du fond de carte dit que c'est fait : jamais deux fois.
        var E2 = window.TMErgo, fait = false;
        try {
          if (office && E2 && E2.officeOuverture && !E2.officeFait()) {
            E2.officeMarquer(); if (typeof saveToHistory === 'function') { saveToHistory(); _depart = undoHistory[undoIndex]; }
            fait = E2.officeOuverture();
            if (fait) { if (typeof drawProject === 'function') drawProject(); if (E2.placerPoigneesImage) E2.placerPoigneesImage(); toast('Carte jamais retouchée : mise en page d’office appliquée (titre, boîte de production, textes, rangées). Un seul « Annuler » (Ctrl+Z) rend la carte d’avant.'); }
          } else if (!rec.valide && E2 && E2.titreOuverture && E2.titreOuverture() && typeof drawProject === 'function') drawProject();
        } catch (e) { console.warn('[TM]', e); }
        if (typeof saveToHistory === 'function') { saveToHistory(); _depart = undoHistory[undoIndex]; }
        // Point 806 : la mise en page d'office est enregistrée tout de suite (avec sa marque _office) : la carte se rouvre telle qu'on vient de la voir.
        if (fait) { try { delete _touchees[id]; autoSaveImmediately(); delete _touchees[id]; enregistrer(true); } catch (e) { console.warn('[TM]', e); } }
      });
    });
  }
  // F5 / réouverture du site : la carte reprise retrouve ses images (point A1). Appelée par allLoadingDone.
  function reprendreImages(calques) {
    var avec = (calques || []).some(estImage);
    if (!avec) return false;
    var id = courant;
    // Rien ne s'enregistre pendant la lecture (ecritureSuspendue) : sinon la carte sans son image remplacerait la bonne.
    function finie() { _ecritureSuspendue.images = false; if (id !== courant && typeof autoSaveImmediately === 'function') autoSaveImmediately(); }
    setTimeout(function () { if (!_ecritureSuspendue.images) return; toast('La lecture de l’illustration est trop longue : recharge le site (F5) pour la retrouver.'); finie(); }, 20000);
    lire('cartes', id).then(function (rec) {
      if (!rec || !rec.images || !Object.keys(rec.images).length) { toast('L’illustration de la carte n’a pas pu être retrouvée : remets-la avec « Illustration ».'); return; }
      return imagesDe(rec).then(function (images) {
        if (id !== courant) return;
        _ecritureSuspendue.images = false;
        ouverture = id;
        var back = $('start-back'), etaitActif = back && !back.disabled;
        resetProject(false);
        poser(JSON.parse(JSON.stringify(calques)), images); noterVu(rec.json); noterLignee(rec.onglet ? [rec.onglet] : []); _quand = rec.modifie || 0;
        if (back && etaitActif) back.disabled = false;
        _depart = undoHistory[undoIndex];
        dernier = null; enregistrer(true);
      });
    }).catch(function (e) { console.warn('Reprise des images impossible', e); }).then(finie);
    return true;
  }

  // ---------- D5 : dupliquer pour la carte suivante ----------
  // Point 92 (habillage 6) : la copie va en BOUT de série : numéro = plus grand numéro de la série + 1 (jamais le numéro
  // de la carte d'origine + 1, qui pouvait déjà exister).
  function dernierNumero(code, serieId) {
    return tout('cartes').then(function (l) {
      var m = 0;
      l.forEach(function (c) {
        if (typeof c.num !== 'number' || codeDe(c.serie) !== codeDe(code)) return;
        if (serieId && c.serieId && c.serieId !== serieId) return;
        if (c.num > m) m = c.num;
      });
      return m;
    });
  }
  function dupliquerCourante() {
    var cal = calquesCourants(); if (!cal) return Promise.resolve();
    var num0 = window.TMNum ? TMNum.etat() : {}, sc0 = serieCourante(), dernier = 0;
    return enregistrer(true).then(function () { return dernierNumero(num0.serie || '', sc0 && sc0.id); }).then(function (m) { dernier = m; }).then(function () {
      var num = window.TMNum ? TMNum.etat() : {}, tete = cal[0] || {};
      var garde = cal.filter(function (l, i) { return i === 0 || !estImage(l); });
      garde.forEach(function (l) { delete l._horsCompte; delete l._nomCarte; });   // point 465 : choix fait pour la carte d'origine
      resetProject(false);
      if (window.TMAssist && TMAssist.resetCard) TMAssist.resetCard();
      loadFrom(garde, false);
      try {
        var t = E().cardTexts(), n = window.knownTexts;
        if (t.titleId && aLayers[t.titleId]) aLayers[t.titleId].data = (n && n('card_name')[0]) || 'NOM DE LA CARTE';
        if (t.flavorId && aLayers[t.flavorId]) aLayers[t.flavorId].data = (n && n('flavor')[0]) || 'Texte d’ambiance !';
      } catch (e) { console.warn(e); }
      if (window.TMNum && typeof num.num === 'number') { TMNum.depuisSauvegarde({ serie: tete.serie || num.serie, num: Math.max(dernier, num.num) + 1 }); if (TMNum.reserve) TMNum.reserve(); }
      drawProject(); if (typeof saveToHistory === 'function') saveToHistory();
      toast('Carte suivante prête' + (window.TMNum && TMNum.caseTexte() ? ' (' + TMNum.codePour(TMNum.etat().serie, TMNum.etat().num) + ')' : '') + ' : même mise en page, titre, ambiance et illustration à refaire.');
    });
  }

  // ---------- Fiches « Série » (D6) ----------
  function codeDe(s) { return String(s || '').toUpperCase(); }
  // Point 83 (habillage 6) : une carte rattachée à une fiche (serieId) n'appartient qu'à elle ; une ancienne carte sans
  // serieId appartient à la fiche de même lettre (la série active d'abord, si deux fiches ont la même lettre).
  var LS_ACTIVE = 'tm_serie_active';
  function serieDeCarte(rec, series) {
    var c = codeDe(rec.serie); if (!c) return null;
    var i;
    if (rec.serieId) { for (i = 0; i < series.length; i++) if (series[i].id === rec.serieId) return codeDe(series[i].code) === c ? series[i] : null; return null; }
    return ficheDeCode(series, c);
  }
  // Point 688 : la série active est celle de l'onglet (sinon, la dernière choisie sur le site).
  function ficheDeCode(series, code) {
    var c = codeDe(code); if (!c) return null;
    var act = O.lire(LS_ACTIVE), i, prem = null; if (act === null) act = lsGet(LS_ACTIVE);
    for (i = 0; i < series.length; i++) if (codeDe(series[i].code) === c) { if (series[i].id === act) return series[i]; if (!prem) prem = series[i]; }
    return prem;
  }
  function activerSerie(id) { lsSet(LS_ACTIVE, id || null); O.noter(LS_ACTIVE, id || ''); }
  var _seriesCache = [];
  function chargerSeries() { return tout('series').then(function (l) { _seriesCache = l; return l; }); }
  // Série de la carte en cours (fiche), ou null.
  function serieCourante() {
    var s = window.TMNum ? codeDe(TMNum.etat().serie) : '';
    if (!s) return null;
    return ficheDeCode(_seriesCache, s);
  }
  // Carte faite par l'import ou le générateur : elle compte tout de suite comme commencée.
  function commencee() { if (!existe) depart = 'commencee'; planifier(); }
  // Point 45 (habillage 4) : le style d'illustration n'est plus choisi dans la fiche de série (champ gardé, ignoré).
  function styleSerie() { return null; }
  function iconesDe(s) { var l = Array.isArray(s && s.icones) ? s.icones.slice() : []; if (!l.length && s && s.icone) l.push(s.icone); return l; }
  // Nouvelle carte d'une série : l'icône d'extension de la fiche est posée toute seule.
  // Point 45 (habillage 4) : seulement pour une carte DE la série (une carte « Hors série » reçoit la liste hors série du menu
  // Fichier, point 236), plusieurs icônes possibles, rien pendant un import de cartes (elles gardent leurs propres icônes).
  function apresNouvelleCarte() {
    var l = window.TMLogos ? TMLogos.nouvelles() : iconesDe(serieCourante()); if (!l.length || (window.TMSeries && TMSeries.enLot())) return;
    setTimeout(function () {
      try {
        var pose = false;
        l.forEach(function (cle) {
          var p = cle.split('/'), deja = false;
          for (var k in aLayers) { var x = aLayers[k]; if (x && x.type === 'block' && blockList[x.iNum] && blockList[x.iNum].putUnder === p[0] && blockList[x.iNum].src === p[1]) deja = true; }
          if (deja) return;
          if (p[0] === 'icons_extensions' && window.TMErgo && TMErgo.extPoser) { if (TMErgo.extPoser(p[1])) pose = true; return; }
          for (var i = 0; i < blockList.length; i++) if (blockList[i].putUnder === p[0] && blockList[i].src === p[1]) { addBlock(i); pose = true; break; }
        });
        if (pose) { drawProject(); saveToHistory(); }
      } catch (e) { console.warn('Icône de la série non posée', e); }
    }, 60);
  }

  // ---------- Fenêtre « 🗂️ Mes cartes » ----------
  var V = { onglet: 'historique', choix: {}, serie: null, msg: '' };
  function ouverte() { var o = $('mc-overlay'); return !!(o && !o.classList.contains('hidden')); }
  function bati() {
    if ($('mc-overlay')) return;
    var o = document.createElement('div'); o.className = 'overlay hidden'; o.id = 'mc-overlay';
    o.innerHTML = '<div class="modal mc-modal"><h3>Mes cartes</h3>' +
      // Point 140 (habillage 9) : plus d'onglet « Séries » : Mes cartes = les cartes hors série (les séries s'ouvrent
      // avec « Éditer une série » de l'accueil).
      '<div class="mc-outils"><button type="button" class="btn btn-g" id="mc-rafraichir" title="Redessine la vignette de chaque carte (les anciennes cartes ont une petite vignette floue)">Rafraîchir toutes les vignettes</button></div>' +
      '<div id="mc-corps"></div><button type="button" id="mc-close" style="display:none"></button></div>';
    document.body.appendChild(o);
    $('mc-rafraichir').onclick = rafraichirVignettes;
    $('mc-close').onclick = function () { o.classList.add('hidden'); };
  }
  function ouvrir(onglet) {
    bati(); V.onglet = 'historique'; V.serie = null;
    enregistrer().then(function () { $('mc-overlay').classList.remove('hidden'); rendre(); });
  }
  var NOMS_P = [['image', 'Image exportée'], ['raw', 'RAW exporté'], ['titre', 'Titre'], ['illustration', 'Illustration'], ['description', 'Description'], ['ambiance', 'Texte d’ambiance'], ['equilibrage', 'Équilibrage']];
  function pastillesHtml(p) {
    p = p || {};
    return '<div class="mc-pastilles">' + NOMS_P.map(function (n) {
      var v = p[n[0]], c = v === true ? 'ok' : v === false ? 'ko' : 'na';
      return '<span class="mc-p ' + c + '" title="' + esc(n[1]) + (v === true ? ' : oui' : v === false ? ' : non' : ' : sans objet') + '">' + esc(n[1]) + '</span>';
    }).join('') + '</div>';
  }
  function code(rec) { return window.TMNum && rec.num !== null && rec.num !== undefined ? TMNum.codeVu(rec) : ''; }
  function date(t) { try { return new Date(t).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
  function tuile(rec) {
    var en = rec.id === courant;
    return '<div class="mc-carte' + (en ? ' mc-en-cours' : '') + (V.choix[rec.id] ? ' mc-choisie' : '') + '" data-id="' + esc(rec.id) + '">' +
      '<label class="mc-case" title="Choisir cette carte"><input type="checkbox" data-choix="' + esc(rec.id) + '"' + (V.choix[rec.id] ? ' checked' : '') + '></label>' +
      '<button type="button" class="mc-suppr" data-suppr="' + esc(rec.id) + '" title="Supprimer cette carte">✕</button>' +
      '<div class="mc-vignette" data-ouvrir="' + esc(rec.id) + '" title="Ouvrir cette carte">' + (rec.vignette ? '<img alt="" src="' + rec.vignette + '">' : '') + '</div>' +
      // Point 154 (habillage 9) : bouton « œil » = grand aperçu lisible de la carte.
      (rec.vignette ? '<button type="button" class="mc-oeil" data-oeil="' + esc(rec.id) + '" title="Voir la carte en grand">👁</button>' : '') +
      '<div class="mc-nom">' + (code(rec) ? '<b>' + esc(code(rec)) + '</b> ' : '') + esc(rec.titre || 'Sans titre') + '</div>' +
      '<div class="mc-date">' + (en ? 'Carte en cours · ' : '') + esc(date(rec.modifie)) + '</div>' +
      // Points 44 ter, 47 et 53 (habillage 4) : carte validée, carte générée, icônes encore à confirmer.
      ((rec.valide || rec.genere || rec.aConfirmer) ? '<div class="mc-reperes">' + (rec.valide ? '<span class="mc-rep ok" title="Carte validée (finie)">Validée</span>' : '') +
        (rec.genere ? '<span class="mc-rep gen" title="Carte faite par « Générer une carte »">Générée</span>' : '') +
        (rec.aConfirmer ? '<span class="mc-rep att" title="Icônes détectées à confirmer sur la carte">' + rec.aConfirmer + ' icône' + (rec.aConfirmer > 1 ? 's' : '') + ' à confirmer</span>' : '') + '</div>' : '') +
      pastillesHtml(rec.p) +
      '<div class="mc-actions"><button type="button" class="btn btn-g" data-ouvrir="' + esc(rec.id) + '">Ouvrir</button><button type="button" class="btn btn-g" data-dup="' + esc(rec.id) + '" title="Même mise en page, numéro suivant, titre, ambiance et illustration à refaire">Dupliquer</button></div></div>';
  }
  function rendre() {
    if (!ouverte()) return;
    Promise.all([tout('cartes'), chargerSeries()]).then(function (r) {
      var cartes = r[0], series = r[1];
      document.querySelectorAll('#mc-overlay .mc-onglet').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-o') === V.onglet); });
      var h = '';
      if (V.msg) h += '<div class="mc-msg">' + esc(V.msg) + '</div>';
      if (V.onglet === 'historique') {
        var hist = cartes.filter(function (c) { return !serieDeCarte(c, series); }).sort(function (a, b) { return b.modifie - a.modifie; });
        h += barre(hist, null);
        h += hist.length ? '<div class="mc-grille">' + hist.map(tuile).join('') + '</div>' : '<p class="mc-vide">Aucune carte pour l’instant. Toute carte commencée arrive ici toute seule (elle survit au rechargement de la page).</p>';
      } else if (V.serie) {
        var s = series.filter(function (x) { return x.id === V.serie; })[0];
        if (!s) { V.serie = null; return rendre(); }
        var dans = cartes.filter(function (c) { var x = serieDeCarte(c, series); return x && x.id === s.id; }).sort(function (a, b) { return (a.num || 0) - (b.num || 0) || a.cree - b.cree; });
        h += '<div class="mc-fil"><a href="#" id="mc-retour">◀ Toutes les séries</a></div>' + ficheHtml(s) + barre(dans, s);
        h += dans.length ? '<div class="mc-grille">' + dans.map(tuile).join('') + '</div>' : '<p class="mc-vide">Aucune carte dans cette série. « ➕ Nouvelle carte de la série » choisit la série et ouvre l’écran des modèles.</p>';
      } else {
        h += '<div class="mc-barre"><button type="button" class="btn btn-p" id="mc-serie-nouvelle">➕ Nouvelle série</button></div>';
        h += series.length ? '<div class="mc-series">' + series.sort(function (a, b) { return a.cree - b.cree; }).map(function (s) {
          var n = cartes.filter(function (c) { var x = serieDeCarte(c, series); return x && x.id === s.id; }).length;
          return '<div class="mc-serie" data-serie="' + esc(s.id) + '"><b>' + esc(s.nom || s.code) + '</b> <span class="mc-code">' + esc(s.code) + '</span><span class="mc-date">' + n + ' carte' + (n > 1 ? 's' : '') + '</span></div>';
        }).join('') + '</div>' : '<p class="mc-vide">Une série regroupe les cartes d’une extension : même code (la lettre des noms de fichiers, comme B07), même icône d’extension, même style d’illustration. Les cartes de test restent dans l’Historique.</p>';
      }
      $('mc-corps').innerHTML = h;
      brancher(cartes, series);
    }).catch(function (e) { $('mc-corps').innerHTML = '<p class="mc-vide">« Mes cartes » est indisponible dans ce navigateur (' + esc(e && e.message || e) + ').</p>'; });
  }
  function barre(liste, s) {
    var n = Object.keys(V.choix).filter(function (k) { return V.choix[k]; }).length;
    return '<div class="mc-barre">' +
      (s ? '<button type="button" class="btn btn-p" id="mc-serie-carte">Nouvelle carte de la série</button><button type="button" class="btn btn-g" id="mc-serie-export"' + (liste.length ? '' : ' disabled') + '>Exporter la série</button><button type="button" class="btn btn-g" id="mc-serie-analyse"' + (liste.length ? '' : ' disabled') + '>Analyser la série</button>' : '') +
      '<span class="mc-sep"></span><label class="mc-tout"><input type="checkbox" id="mc-tout"' + (liste.length && n === liste.length ? ' checked' : '') + '> Tout choisir</label>' +
      '<button type="button" class="btn btn-g" id="mc-suppr-choix"' + (n ? '' : ' disabled') + '>Supprimer (' + n + ')</button>' +
      (s ? '' : '<button type="button" class="btn btn-p" id="mc-export-choix"' + (n ? '' : ' disabled') + '>Exporter (' + n + ')</button>') +   // point 140 : plus de « Analyser (n) »
      '</div>';
  }
  // Point 45 (habillage 4) : icônes d'extension en VISUELS cliquables (plusieurs possibles), plus de menu déroulant.
  function grilleIcones(choisies, classe) {
    var h = '<div class="mc-ic-grille">';
    blockList.forEach(function (b) {
      if (b.putUnder !== 'icons_extensions' || b.hidden) return;
      var k = b.putUnder + '/' + b.src, on = choisies.indexOf(k) >= 0;
      h += '<button type="button" class="mc-ic ' + classe + (on ? ' on' : '') + '" data-ic="' + esc(k) + '" title="' + esc(b.text || b.src) + '"><img alt="" src="' + esc(k) + '.png"></button>';
    });
    return h + '</div>';
  }
  function ficheHtml(s) {
    return '<div class="mc-fiche"><label>Nom<input type="text" id="mc-f-nom" value="' + esc(s.nom || '') + '"></label>' +
      '<label title="Une lettre (cartes B01, B02…) ou un mot : c’est la « Série » de la rubrique Fichier">Code<input type="text" id="mc-f-code" maxlength="20" value="' + esc(s.code || '') + '"></label>' +
      '<div class="mc-f-icones"><span>Icônes d’extension (clic pour choisir)</span>' + grilleIcones(iconesDe(s), 'mc-f-ic') + '</div>' +
      '<button type="button" class="btn btn-g" id="mc-f-suppr" title="Supprime la fiche ; les cartes reviennent dans l’Historique">Supprimer la fiche</button></div>';
  }
  function choisis() { return Object.keys(V.choix).filter(function (k) { return V.choix[k]; }); }
  function brancher(cartes, series) {
    var corps = $('mc-corps');
    corps.querySelectorAll('[data-ouvrir]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-ouvrir'); $('mc-overlay').classList.add('hidden'); if (id === courant) { if (typeof hideStart === 'function') hideStart(); return; } ouvrirCarte(id); }; });
    corps.querySelectorAll('[data-dup]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-dup'); $('mc-overlay').classList.add('hidden'); (id === courant ? dupliquerCourante() : ouvrirCarte(id).then(dupliquerCourante)); }; });
    corps.querySelectorAll('[data-choix]').forEach(function (c) { c.onchange = function () { V.choix[c.getAttribute('data-choix')] = c.checked; rendre(); }; });
    corps.querySelectorAll('[data-oeil]').forEach(function (b) { b.onclick = function (ev) { ev.stopPropagation(); var r = cartes.filter(function (c) { return c.id === b.getAttribute('data-oeil'); })[0]; if (r) apercu(r); }; });
    corps.querySelectorAll('[data-suppr]').forEach(function (b) { b.onclick = function () { supprimer([b.getAttribute('data-suppr')]); }; });
    var t = $('mc-tout'); if (t) t.onchange = function () { var vis = Array.prototype.map.call(corps.querySelectorAll('[data-choix]'), function (c) { return c.getAttribute('data-choix'); }); V.choix = {}; if (t.checked) vis.forEach(function (k) { V.choix[k] = true; }); rendre(); };
    var sc = $('mc-suppr-choix'); if (sc) sc.onclick = function () { supprimer(choisis()); };
    var ac = $('mc-analyse-choix'); if (ac) ac.onclick = function () { analyser(choisis()); };
    var ec = $('mc-export-choix'); if (ec) ec.onclick = function () { exporterCartes(choisis(), 'SELECTION'); };
    var r = $('mc-retour'); if (r) r.onclick = function (e) { e.preventDefault(); V.serie = null; V.choix = {}; rendre(); };
    var ns = $('mc-serie-nouvelle'); if (ns) ns.onclick = function () { if (window.TMSeries) { $('mc-overlay').classList.add('hidden'); TMSeries.ouvrir('neuve'); } else nouvelleSerie(); };
    corps.querySelectorAll('[data-serie]').forEach(function (d) { d.onclick = function () { V.serie = d.getAttribute('data-serie'); V.choix = {}; rendre(); }; });
    var s = series.filter(function (x) { return x.id === V.serie; })[0];
    if (s) {
      var maj = function () {
        s.nom = $('mc-f-nom').value.trim(); var c = window.TMNum ? TMNum.nettoieSerie($('mc-f-code').value) : $('mc-f-code').value.trim();
        s.code = c || s.code;
        s.icones = Array.prototype.map.call(corps.querySelectorAll('.mc-f-ic.on'), function (b) { return b.getAttribute('data-ic'); }); s.icone = s.icones[0] || '';
        ecrire('series', s).then(chargerSeries).then(rendre);
      };
      ['mc-f-nom', 'mc-f-code'].forEach(function (id) { $(id).onchange = maj; $(id).addEventListener('keydown', function (e) { e.stopPropagation(); }); });
      corps.querySelectorAll('.mc-f-ic').forEach(function (b) { b.onclick = function () { b.classList.toggle('on'); maj(); }; });
      $('mc-f-suppr').onclick = function () { TMDialogue.confirmer('Supprimer la fiche « ' + (s.nom || s.code) + ' » ? Les cartes ne sont pas supprimées : elles reviennent dans l’Historique.', { oui: 'Supprimer la fiche' }).then(function (ok) { if (ok) effacer('series', s.id).then(chargerSeries).then(function () { V.serie = null; rendre(); }); }); };
      $('mc-serie-carte').onclick = function () { if (window.TMNum) TMNum.choisirSerie(s.code); $('mc-overlay').classList.add('hidden'); enregistrer().then(function () { if (typeof showStart === 'function') showStart('types'); toast('Choisis le modèle : la carte prendra le numéro suivant de la série ' + s.code + '.'); }); };
      $('mc-serie-export').onclick = function () { exporterCartes(cartesDeSerie(cartes, series, s).map(function (c) { return c.id; }), 'SERIE_' + s.code, true); };
      $('mc-serie-analyse').onclick = function () { analyser(cartesDeSerie(cartes, series, s).map(function (c) { return c.id; })); };
    }
  }
  function cartesDeSerie(cartes, series, s) { return cartes.filter(function (c) { var x = serieDeCarte(c, series); return x && x.id === s.id; }).sort(function (a, b) { return (a.num || 0) - (b.num || 0); }); }
  function nouvelleSerie() {
    var cur = window.TMNum ? TMNum.etat().serie : '';
    TMDialogue.demander('Code de la série : une lettre (cartes B01, B02…) ou un mot. La carte en cours en fait partie si sa série est ce code.', cur || '', 'Nouvelle série').then(function (v) {
      var c = window.TMNum ? TMNum.nettoieSerie(v) : String(v || '').trim();
      if (!c) return;
      var s = { id: 's' + maintenant().toString(36), code: c, nom: c.length === 1 ? 'Série ' + c.toUpperCase() : c, icone: '', style: '', cree: maintenant() };
      return ecrire('series', s).then(chargerSeries).then(function () { V.serie = s.id; rendre(); });
    });
  }
  // Point 155 (habillage 9) : la carte en cours supprimée ne revient plus (l'enregistrement automatique la réécrivait) :
  // l'éditeur lâche son identifiant puis repart d'une carte vide (même modèle, nouvel identifiant).
  function oublierCourante() {
    if (minuterie) { clearTimeout(minuterie); minuterie = null; }
    O.rendre(courant); courant = nouvelId(); existe = false; depart = null; ouverture = null; _vu = null; _quand = 0;
    O.neuve(courant); O.noter(LS_COURANTE, courant); O.noter(LS_DE, courant); noterLignee(null);
    dernier = typeof lastAutoSave === 'string' && lastAutoSave ? empreinte(lastAutoSave) : null;
    lsSet(LS_COURANTE, courant);
  }
  function carteVide() {
    var tpl = typeof currentTemplateName !== 'undefined' ? currentTemplateName : '';
    if (typeof startTemplate === 'function' && typeof megaTemplates !== 'undefined' && megaTemplates && megaTemplates[tpl]) { startTemplate(tpl); _seuilVierge = typeof undoHistory !== 'undefined' ? undoHistory.length : 0; }
  }
  function supprimer(ids) {
    if (!ids.length) return;
    var avecCourante = ids.indexOf(courant) >= 0;
    var txt = (ids.length === 1 ? 'Supprimer cette carte de « Mes cartes » ? (les fichiers déjà exportés ne sont pas touchés)' : 'Supprimer ces ' + ids.length + ' cartes de « Mes cartes » ? (les fichiers déjà exportés ne sont pas touchés)') +
      (avecCourante ? '\n\nCette carte est ouverte dans l’éditeur : elle sera retirée et l’éditeur repartira d’une carte vide.' : '');
    TMDialogue.confirmer(txt, { oui: 'Supprimer' }).then(function (ok) {
      if (!ok) return;
      return effacerCartes(ids).then(function () { ids.forEach(function (id) { delete V.choix[id]; }); rendre(); });
    });
  }
  // Efface ces cartes d'un coup (« Mes cartes », ou toute une série : point 564). Rend vrai si la carte ouverte en faisait partie :
  // l'éditeur repart alors d'une carte vide.
  function effacerCartes(ids) {
    var avecCourante = ids.indexOf(courant) >= 0;
    return _enCours.then(function () {
      if (avecCourante) oublierCourante();
      return Promise.all(ids.map(function (id) { return effacer('cartes', id); }));
    }).then(function () {
      if (avecCourante) carteVide();
      return nettoyerImages();
    }).then(function () { notifier(); return avecCourante; });
  }
  // Point 154 (habillage 9) : grand aperçu d'une carte (bouton « œil »), fermé par la croix, Échap ou un clic à côté.
  function apercu(rec) {
    var o = document.createElement('div'); o.className = 'overlay mc-apercu';
    o.innerHTML = '<div class="modal"><button type="button" class="mc-apercu-x" title="Fermer (Échap)">✕</button><img alt="" src="' + rec.vignette + '"><div class="mc-nom">' + esc(rec.titre || 'Sans titre') + '</div></div>';
    document.body.appendChild(o);
    var fin = function () { o.remove(); document.removeEventListener('keydown', k, true); };
    var k = function (e) { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); fin(); } };
    document.addEventListener('keydown', k, true);
    o.onclick = function (e) { if (e.target === o || e.target.closest('.mc-apercu-x')) fin(); };
  }
  // Point 154 : « Rafraîchir toutes les vignettes » : chaque carte de « Mes cartes » est rouverte sous un voile puis
  // réenregistrée (vignette 600 px) ; la carte en cours revient à la fin.
  function rafraichirVignettes() {
    var retour = courant, voile = window.TMSeries && TMSeries.voile ? TMSeries.voile : function () {};
    return enregistrer(true).then(function () { return tout('cartes'); }).then(function (l) {
      l = l.filter(function (c) { return !c.attente && c.json; });
      if (!l.length) return;
      return TMDialogue.confirmer('Redessiner la vignette de ' + l.length + ' carte' + (l.length > 1 ? 's' : '') + ' ? Chaque carte est rouverte un instant (rien n’est modifié).', { oui: 'Rafraîchir' }).then(function (ok) {
        if (!ok) return;
        $('mc-overlay').classList.add('hidden');
        var histo = typeof undoHistory !== 'undefined' ? { h: undoHistory.slice(), i: undoIndex } : null;
        return l.reduce(function (p, c, k) {
          return p.then(function () {
            voile('Vignettes : carte ' + (k + 1) + ' sur ' + l.length + '…');
            return ouvrirCarte(c.id, { sansOffice: true }).then(function () { return new Promise(function (ok2) { setTimeout(ok2, 250); }); }).then(function () {
              return lire('cartes', c.id).then(function (r) { if (!r) return; r.vignette = vignette(); r.vd = VERSION_SITE; return ecrire('cartes', r); });
            }).catch(function (e) { console.warn('[TM] vignette', e); });
          });
        }, Promise.resolve()).then(function () {
          return retour && l.some(function (c) { return c.id === retour; }) ? ouvrirCarte(retour) : null;
        }).then(function () {
          if (histo) { undoHistory = histo.h; undoIndex = histo.i; }
          voile(false); notifier(); bati(); $('mc-overlay').classList.remove('hidden'); rendre();
          toast('Vignettes rafraîchies.');
        }, function (e) { voile(false); console.warn(e); });
      });
    });
  }
  // Point 92 (habillage 6) : supprimer UNE carte (bande de la série, rubrique Fichier) : fiche retirée de « Mes cartes »,
  // AUCUNE renumérotation (le trou reste). Les fichiers déjà exportés ne sont pas touchés.
  function effacerCarte(id) {
    return effacer('cartes', id).then(function () {
      if (id === courant) { existe = false; depart = null; dernier = null; }
      return nettoyerImages();
    }).then(function () { notifier(); if (ouverte()) rendre(); });
  }
  // Point 92 : « Renuméroter la série » (à la demande) : 1, 2, 3… dans l'ordre actuel des numéros (puis de création).
  // Le numéro est réécrit dans la fiche et dans la tête de la carte gardée ({ _jz, v, serie, num }) ; rien d'autre ne change.
  function renumeroter(ids) {
    return Promise.all(ids.map(function (id) { return lire('cartes', id); })).then(function (recs) {
      var n = 0, changees = 0;
      return recs.reduce(function (p, r) {
        return p.then(function () {
          if (!r) return;
          n++;
          if (r.num === n) return;
          r.num = n; r.onglet = O.jeton; changees++;
          if (r.json) { try { var cal = JSON.parse(r.json); if (cal[0] && cal[0]._jz) { cal[0].num = n; r.json = JSON.stringify(cal); } } catch (e) { console.warn('[TM]', e); } }
          if (r.contenu && r.contenu.couches && r.contenu.couches[0] && r.contenu.couches[0]._jz) r.contenu.couches[0].num = n;
          return ecrire('cartes', r);
        });
      }, Promise.resolve()).then(function () { notifier(); return changees; });
    });
  }
  // Images qui ne servent plus à aucune carte : retirées de la base.
  function nettoyerImages() {
    return tout('cartes').then(function (cartes) {
      var vues = {}; cartes.forEach(function (c) { Object.keys(c.images || {}).forEach(function (k) { vues[c.images[k]] = 1; }); });
      return clesImages().then(function (la) {
        var inutiles = la.filter(function (k) { return !vues[k] && !clesSession[k]; });
        if (!inutiles.length) return;
        return tx('images', 'readwrite', function (t) { inutiles.forEach(function (k) { t.objectStore('images').delete(k); }); });
      });
    }).catch(function (e) { console.warn(e); });
  }

  // ---------- D8 : analyser depuis « Mes cartes » ----------
  function analyser(ids) {
    if (!ids.length || !window.TMSerie) return;
    enregistrer().then(function () { return Promise.all(ids.map(function (id) { return lire('cartes', id); })); }).then(function (recs) {
      var liste = recs.filter(function (r) { return r && !r.attente && r.json; }).map(function (r) {
        var nom = window.TMNum ? TMNum.nomPour('RAW', r.serie, r.num, r.titre) + '.png' : (r.titre || r.id);
        return { name: nom, couches: JSON.parse(r.json) };
      });
      if ($('mc-overlay')) $('mc-overlay').classList.add('hidden');
      TMSerie.ouvrir();
      return TMSerie.chargerCalques(liste);
    }).catch(function (e) { toast('Analyse impossible : ' + (e && e.message || e)); });
  }

  // ---------- D7 : exporter une série (ZIP : CARTE_… et RAW_… dans un seul dossier, planche A4) ----------
  // Rend false si une icône n'est toujours pas chargée au bout de max ms.
  function attendrePret(max) {
    return new Promise(function (ok) {
      var t0 = maintenant();
      (function boucle() {
        var pret = true;
        for (var k in aLayers) { var l = aLayers[k]; if (l && l.type === 'block' && blockList[l.iNum] && !(blockList[l.iNum].obj && blockList[l.iNum].obj.complete)) { pret = false; if (!blockList[l.iNum].obj) fetchBlock(l.iNum); } }
        if (window.TMErgo && TMErgo.hzPending > 0) pret = false;
        if (pret || maintenant() - t0 > (max || 4000)) { drawProject(); setTimeout(function () { ok(pret); }, 60); } else setTimeout(boucle, 50);
      })();
    });
  }
  function versOctets(b) { return b.arrayBuffer().then(function (a) { return new Uint8Array(a); }); }
  // Fichier ZIP sans compression (les PNG sont déjà compressés).
  function zip(fichiers) {
    var parts = [], central = [], pos = 0, enc = new TextEncoder();
    function u16(v) { return [v & 255, (v >>> 8) & 255]; }
    function u32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
    var d = new Date(maintenant()), heure = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), jour = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    fichiers.forEach(function (f) {
      var nom = enc.encode(f.nom), o = f.octets, c = crc32(o, 0, o.length);
      var tete = [].concat([0x50, 0x4b, 3, 4], u16(20), u16(0x0800), u16(0), u16(heure), u16(jour), u32(c), u32(o.length), u32(o.length), u16(nom.length), u16(0));
      parts.push(new Uint8Array(tete), nom, o);
      central.push(new Uint8Array([].concat([0x50, 0x4b, 1, 2], u16(20), u16(20), u16(0x0800), u16(0), u16(heure), u16(jour), u32(c), u32(o.length), u32(o.length), u16(nom.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(pos))), nom);
      pos += tete.length + nom.length + o.length;
    });
    var taille = central.reduce(function (s, p) { return s + p.length; }, 0);
    var fin = new Uint8Array([].concat([0x50, 0x4b, 5, 6], u16(0), u16(0), u16(fichiers.length), u16(fichiers.length), u32(taille), u32(pos), u16(0)));
    return new Blob(parts.concat(central, [fin]), { type: 'application/zip' });
  }
  // Planche A4 à 300 DPI : 9 cartes (63 × 88 mm) par page, traits de coupe ; Préludes et corporations tournées.
  function planches(images) {
    var W = 2480, H = 3508, cw = 744, ch = 1039, x0 = Math.round((W - 3 * cw) / 2), y0 = Math.round((H - 3 * ch) / 2), pages = [];
    for (var p = 0; p < images.length; p += 9) {
      var c = document.createElement('canvas'); c.width = W; c.height = H;
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
      images.slice(p, p + 9).forEach(function (im, i) {
        var x = x0 + (i % 3) * cw, y = y0 + Math.floor(i / 3) * ch;
        g.save();
        if (im.width > im.height) { g.translate(x + cw, y); g.rotate(Math.PI / 2); g.drawImage(im, 0, 0, ch, cw); }
        else g.drawImage(im, x, y, cw, ch);
        g.restore();
      });
      g.strokeStyle = '#000'; g.lineWidth = 2;
      for (var k = 0; k <= 3; k++) {
        var xx = x0 + k * cw, yy = y0 + k * ch;
        [[xx, 20, xx, y0 - 15], [xx, y0 + 3 * ch + 15, xx, H - 20], [20, yy, x0 - 15, yy], [x0 + 3 * cw + 15, yy, W - 20, yy]].forEach(function (s) { g.beginPath(); g.moveTo(s[0], s[1]); g.lineTo(s[2], s[3]); g.stroke(); });
      }
      pages.push(c);
    }
    return pages;
  }
  function canvasVersOctets(c) { return new Promise(function (ok) { c.toBlob(function (b) { ok(b); }, 'image/png'); }).then(versOctets).then(function (o) { return pngAvecDpi(o, 300); }); }
  // « Exporter (n) » de la fenêtre « Mes cartes » : un seul ZIP (images, RAW, planche A4). Point 296 : cartes dessinées en coulisses.
  function exporterCartes(ids, nomZip, avecPlanche) {
    if (!ids.length || !window.TMExportSerie) return Promise.resolve();
    if ($('mc-overlay')) $('mc-overlay').classList.add('hidden');
    return mettreAJour().then(function () { return TMExportSerie.enZip(ids, nomZip || 'MES_CARTES', avecPlanche !== false); });
  }
  // Pages « PLANCHE_A4_n.png » pour des images de cartes (Blob).
  function planchesA4(blobs) {
    return Promise.all(blobs.map(function (b) { return new Promise(function (r) { var im = new Image(); im.onload = function () { r(im); }; im.onerror = function () { r(null); }; im.src = URL.createObjectURL(b); }); })).then(function (images) {
      images = images.filter(Boolean); var pages = planches(images);
      images.forEach(function (im) { URL.revokeObjectURL(im.src); });
      return Promise.all(pages.map(function (c, i) { return canvasVersOctets(c).then(function (o) { return { nom: 'PLANCHE_A4_' + (i + 1) + '.png', octets: o }; }); }));
    });
  }

  function init() {
    chargerSeries().catch(function () {});
    lire('cartes', courant).then(function (r) { if (r && r.id === courant && !_quand) _quand = r.modifie || 0; }).catch(function () { /* base indisponible : déjà signalé */ });
    document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.mc-open'); if (b) { e.preventDefault(); ouvrir(); } });
    // Avant de quitter la page : dernière écriture (si le navigateur en laisse le temps).
    // Point 299 : le navigateur demande confirmation seulement si une écriture attend encore ; elle part aussitôt, donc « Rester sur
    // la page » suffit pour que tout soit enregistré. Rien en attente : aucun message.
    window.addEventListener('beforeunload', function (e) {
      if (minuterie) { clearTimeout(minuterie); minuterie = null; if (aEcrire()) enregistrer(); }
      if (!_ecritures && !(window.TMSauvegarde && TMSauvegarde.manque())) return;   // point 499 : copie de backup en attente, écriture ratée
      e.preventDefault(); e.returnValue = 'Votre carte n’est pas encore enregistrée.';
    });
    window.addEventListener('pagehide', function () { if (minuterie) { clearTimeout(minuterie); minuterie = null; enregistrer(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.TMCartes = { avantReprise: avantReprise, garderAuto: garderAuto, prendre: O.prendre, travaillerIci: travaillerIci, nouvelle: nouvelle, planifier: planifier, enregistrer: enregistrer, mettreAJour: mettreAJour, exporte: exporte, reprendreImages: reprendreImages, ouvrir: ouvrir, ouvrirCarte: ouvrirCarte,
    dupliquer: dupliquerCourante, commencee: commencee, styleSerie: styleSerie, serieCourante: serieCourante, apresNouvelleCarte: apresNouvelleCarte, exporter: exporterCartes, analyser: analyser,
    zip: zip, planchesA4: planchesA4, versOctets: versOctets, attendrePret: attendrePret, imagesPerdues: function () { return _perdues; }, liste: function () { return tout('cartes'); }, series: function () { return tout('series'); }, ajouterSerie: function (s) { s.id = s.id || 's' + maintenant().toString(36); s.cree = s.cree || maintenant(); return ecrire('series', s).then(chargerSeries).then(function () { return s; }); },
    courante: function () { return courant; }, marquer: marquer, sauvegarde: sauvegarde,
    // Points 42 et 43 : carte lue, gardée « à ouvrir » (contenu lu, image d'origine), construite plus tard (js/series.js).
    ajouterAttente: function (rec) { rec.id = nouvelId(); rec.cree = rec.modifie = maintenant(); return ecrire('cartes', rec).then(function () { notifier(); return rec.id; }); },
    // La prochaine carte construite (nouvelle()) reprend cette fiche au lieu d'en créer une.
    preparer: function (id) { ouverture = id; _perdues = 0; }, lire: function (id) { return lire('cartes', id); }, iconesDe: iconesDe, grilleIcones: grilleIcones,
    ecrireSerie: function (s) { return ecrire('series', s).then(chargerSeries); }, effacerSerie: function (id) { return effacer('series', id).then(chargerSeries); },
    serieDeCarte: serieDeCarte, ficheDeCode: ficheDeCode, activerSerie: activerSerie, effacerCarte: effacerCarte, effacerCartes: effacerCartes, nettoyerImages: nettoyerImages, renumeroter: renumeroter, dernierNumero: dernierNumero,
    ecrireCarte: function (r) { return ecrire('cartes', r).then(notifier); }, vientDEtreValidee: vientDEtreValidee, signer: signer, devalider: devalider, vignette: vignette, majVignette: majVignette, versionSite: VERSION_SITE, notifier: notifier, modifierFond: modifierFond,
    pastillesHtml: pastillesHtml, NOMS_P: NOMS_P };
})();
