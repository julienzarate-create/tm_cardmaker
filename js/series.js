// ============================================================
// Points 42 à 47 (habillage 4, 19 décembre) : SÉRIES ET IMPORT DE PLUSIEURS CARTES
//  - « Créer / éditer une série » (accueil) : série neuve, série à partir de cartes PNG existantes, éditer une série
//    (nom entier, lettre, icônes d'extension en visuels cliquables, ouvrir sa bande).
//  - Import de plusieurs fichiers (série ou pas) : les fichiers sont lus DANS L'ORDRE de leurs noms (B1, B2, B3…), le
//    numéro de la carte est repris du nom du fichier. Coût estimé affiché avant de lancer. « Carte 2 sur 3 » + barre.
//    Arrêter / Reprendre. Chaque carte lue est rangée tout de suite dans « Mes cartes » (rien perdu, rien payé deux fois :
//    une carte déjà lue de la même série et du même numéro est sautée).
//    Un fichier RAW ou une image exportée par le site est relu exactement (gratuit) ; une autre image est lue par Claude.
//    Tant qu'on travaille sur une carte, les cartes suivantes lues restent « à ouvrir » (clic sur leur vignette) : la
//    carte en cours n'est jamais remplacée sous les yeux.
//  - Bande des cartes en haut de l'éditeur (façon Paint.NET), repliable : vignettes cliquables, pastilles d'avancement
//    (comme dans « Mes cartes »), carte validée, icônes à confirmer.
//  - Bandeau au-dessus de la carte : « Série : nom · B07 » ou « Hors série », « Valider la carte », « Quitter la série ».
//  - Point 44 bis : une icône découpée (inconnue) devenue un élément du site est remplacée à l'ouverture d'une carte
//    (RAW, « Mes cartes »), même place et même taille ; le fichier d'origine n'est jamais modifié.
// Points 56 à 63, 67, 77 à 79 (habillage 5, 19 décembre) :
//  - 62 : plus de pastilles rouges/vertes sur les vignettes ; un seul repère, le V vert « validée » ; « Valider la carte »
//    est un bouton jaune bien visible, au début du bandeau.
//  - 67 : la place de la bande est réservée dès qu'une série est active (hauteur fixe) : plus de saut de la zone de travail.
//  - 63 : la carte est réduite si besoin pour tenir sous la bande (la colonne de la carte ne défile pas pour rien).
//  - 78 : flèches gauche / droite = carte précédente / suivante de la bande (rien de sélectionné sur la carte, pas en train
//    d'écrire) ; la carte en cours est enregistrée avant de changer. Un clic sur une vignette désélectionne tout.
//  - 61 : « Enregistrer toutes les cartes de la série » (rubrique Fichier) : deux fichiers ZIP, les RAW et les images.
//  - 77 : « Analyser la série » dans la bande : l'analyse de série, sur les cartes de la bande, en panneau à droite (js/analyse-serie.js).
//  - 60 : les décisions prises sur une icône inconnue (même logo) s'appliquent aussi à l'ouverture des autres cartes.
// Ne change pas le format des RAW (règle « RAW ouvrables à vie »).
// ============================================================
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { console.warn('[TM]', e); } }
  function toast(m) { if (window.TMErgo && TMErgo.toast) TMErgo.toast(m); }
  function C() { return window.TMCartes; }
  function majus(s) { return String(s || '').toUpperCase(); }

  // ---------- Lecture des fichiers ----------
  function octets(f) { return new Promise(function (ok, ko) { var r = new FileReader(); r.onerror = function () { ko(new Error('fichier illisible')); }; r.onload = function () { ok(new Uint8Array(r.result)); }; r.readAsArrayBuffer(f); }); }
  function dataUrl(f) { return new Promise(function (ok, ko) { var r = new FileReader(); r.onerror = function () { ko(new Error('fichier illisible')); }; r.onload = function () { ok(r.result); }; r.readAsDataURL(f); }); }
  function image(src) { return new Promise(function (ok, ko) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ko(new Error('ce n’est pas une image')); }; im.src = src; }); }
  // Fichier RAW du site : les premiers pixels portent la marque « tm_cmV01 » (js/editeur/divers.js).
  function estRaw(im) {
    try {
      var c = document.createElement('canvas'); c.width = Math.min(64, im.width); c.height = 1;
      var g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, 1, 0, 0, c.width, 1);
      return typeof array2string === 'function' && array2string(g.getImageData(0, 0, c.width, 1).data, 0, 8).str === 'tm_cmV01';
    } catch (e) { return false; }
  }
  // genre : 'raw' (projet du site), 'site' (image exportée par le site : calques exacts), 'image' (lue par Claude).
  function classer(f) {
    return octets(f).then(function (u8) {
      var txt = window.TMReco ? TMReco.lireBloc(u8) : null;
      return dataUrl(f).then(function (src) {
        return image(src).then(function (im) {
          if (estRaw(im)) return { genre: 'raw', src: src, im: im };
          if (txt) { try { return { genre: 'site', couches: JSON.parse(txt), src: src, im: im }; } catch (e) { console.warn('[TM]', e); } }
          return { genre: 'image', src: src, im: im };
        });
      });
    });
  }
  function petite(im, cote, q) {
    var k = Math.min(1, cote / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', q || 0.8);
  }

  // ---------- Numéro repris du nom du fichier (point 42) ----------
  // « carte B12.png », « B-12 », « B012_titre » → 12 pour la série B ; CARTE_B07_… / RAW_B07_… ; sinon le dernier nombre.
  function numeroDe(nom, lettre) {
    var n = String(nom || '').replace(/^.*[\\\/]/, '').replace(/\.[a-z0-9]+$/i, '');
    if (lettre) {
      var m = new RegExp('(?:^|[^A-Za-z])' + lettre.replace(/[^A-Za-z0-9]/g, '') + '[\\s_-]*0*(\\d{1,4})(?!\\d)', 'i').exec(n);
      if (m) return parseInt(m[1], 10);
    }
    var d = window.TMNum ? TMNum.depuisNom(nom) : null;
    if (d) return d.num;
    var all = n.match(/\d{1,4}/g);
    return all && all.length ? parseInt(all[all.length - 1], 10) : null;
  }
  function trier(fichiers) { return fichiers.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'fr', { numeric: true, sensitivity: 'base' }); }); }

  // ---------- Le lot en cours ----------
  // lot = { serie: fiche ou null, code, items: [{ f, nom, num, etat, genre, id, err }], i, stop, cout, premier, dernierAuto, ids }
  var lot = null, _enLot = 0;
  function enLot() { return _enLot > 0; }
  function libre() {
    var s = $('start-screen');
    if (s && s.style.display !== 'none') return true;
    if (!lot) return true;
    if (lot.premier) return true;
    return !!(lot.dernierAuto && C() && C().courante() === lot.dernierAuto && (typeof undoHistory === 'undefined' || undoHistory.length <= 1));
  }

  function importerFichiers(fichiers, opts) {
    opts = opts || {};
    fichiers = (fichiers || []).filter(function (f) { return f && (/^image\//.test(f.type) || /\.(png|jpe?g|webp)$/i.test(f.name)); });
    if (!fichiers.length) { toast('Aucune image : choisis des fichiers PNG, JPEG ou WebP.'); return Promise.resolve(); }
    if (lot && !lot.fini) { TMDialogue.alerte('Une lecture de cartes est déjà en cours : arrête-la ou attends la fin.'); return Promise.resolve(); }
    var serie = opts.serie || null, code = serie ? serie.code : '';
    // Une seule image, hors série, qui n'est pas au format d'une carte : la fenêtre d'import (recadrage des 4 coins).
    var liste = trier(fichiers);
    lot = { serie: serie, code: code, items: liste.map(function (f) { return { f: f, nom: f.name, num: null, etat: 'attente' }; }), i: 0, stop: false, cout: 0, premier: true, fini: false, ids: [], erreurs: [] };
    panneau();
    majPanneau('Préparation des fichiers…');
    var existants = {};
    return (C() ? C().liste() : Promise.resolve([])).then(function (cartes) {
      if (code) cartes.forEach(function (c) { if (majus(c.serie) === majus(code) && typeof c.num === 'number') existants[c.num] = c.id; });
      // Classement de chaque fichier, dans l'ordre (gratuit : rien n'est envoyé).
      return lot.items.reduce(function (p, it, k) {
        return p.then(function () {
          majPanneau('Préparation des fichiers… ' + (k + 1) + ' sur ' + lot.items.length, k / lot.items.length);
          return classer(it.f).then(function (r) {
            it.genre = r.genre; it.src = r.src; it.im = r.im; it.couches = r.couches;
            it.vignette = petite(r.im, 170, 0.75);
          }, function (e) { it.etat = 'erreur'; it.err = e.message; });
        });
      }, Promise.resolve());
    }).then(function () {
      // Numéros : repris du nom du fichier ; sans numéro lisible, le suivant dans l'ordre des fichiers.
      var prec = 0;
      lot.items.forEach(function (it) {
        var n = numeroDe(it.nom, code && code.length === 1 ? code : '');
        if (n === null && code) n = prec + 1;
        it.num = n; if (typeof n === 'number') prec = n;
        if (code && typeof n === 'number' && existants[n] && it.etat !== 'erreur') { it.etat = 'deja'; it.id = existants[n]; }
      });
      if (liste.length === 1 && !code && lot.items[0].genre === 'image' && lot.items[0].im && window.TMImport && !TMImport.estFormatCarte(lot.items[0].im)) {
        fermerPanneau(); lot = null; TMImport.ouvrirAvec(liste[0]); return;
      }
      var aLire = lot.items.filter(function (it) { return it.etat === 'attente'; });
      var claude = aLire.filter(function (it) { return it.genre === 'image'; }).length, gratuits = aLire.length - claude;
      var deja = lot.items.filter(function (it) { return it.etat === 'deja'; }).length;
      majBande();
      if (!aLire.length) { lot.fini = true; majPanneau(deja ? 'Toutes ces cartes sont déjà dans « Mes cartes » (série ' + code + ') : rien à relire.' : 'Aucune carte lisible.', 1); return; }
      if (claude && window.TMImport && !TMImport.cle()) {
        lot.fini = true; majPanneau('Il faut ta clé API Anthropic pour lire les images : ouvre « Importer une carte » et ajoute-la dans les réglages.', 0, true);
        TMImport.ouvrir(); return;
      }
      var prix = window.TMCost ? TMCost.moyenne('import') : 0.08;
      var txt = lot.items.length + ' fichier' + (lot.items.length > 1 ? 's' : '') + (code ? ' pour la série « ' + (serie.nom || code) + ' »' : '') + ' :\n' +
        (claude ? '• ' + claude + ' carte' + (claude > 1 ? 's' : '') + ' lue' + (claude > 1 ? 's' : '') + ' par Claude, coût total estimé ≈ ' + (window.TMCost ? TMCost.format(prix * claude) : '') + '\n' : '') +
        (gratuits ? '• ' + gratuits + ' fichier' + (gratuits > 1 ? 's' : '') + ' du site (RAW ou image exportée), relu' + (gratuits > 1 ? 's' : '') + ' gratuitement\n' : '') +
        (deja ? '• ' + deja + ' carte' + (deja > 1 ? 's' : '') + ' déjà dans « Mes cartes », sautée' + (deja > 1 ? 's' : '') + ' (pas payée' + (deja > 1 ? 's' : '') + ' deux fois)\n' : '') +
        'Les cartes sont lues dans l’ordre des fichiers et rangées une à une dans « Mes cartes ». Tu peux arrêter à tout moment.';
      var go = claude ? TMDialogue.confirmer(txt, { oui: 'Lancer la lecture', non: 'Annuler' }) : Promise.resolve(true);
      return go.then(function (ok) {
        if (!ok) { lot.fini = true; fermerPanneau(); lot = null; majBande(); return; }
        if (code && window.TMNum) TMNum.choisirSerie(code);
        return suite();
      });
    }).catch(function (e) { console.warn(e); if (lot) { lot.fini = true; majPanneau('Import impossible : ' + (e && e.message || e), 0, true); } });
  }
  function arreter() { if (!lot) return; lot.stop = true; if (lot.abort) lot.abort.abort(); majPanneau('Arrêt demandé…'); }
  function reprendre() { if (!lot || !lot.stop) return; lot.stop = false; lot.fini = false; suite(); }
  function suite() {
    if (!lot) return Promise.resolve();
    var it = null, k;
    for (k = 0; k < lot.items.length; k++) if (lot.items[k].etat === 'attente') { it = lot.items[k]; break; }
    if (!it) return finLot();
    if (lot.stop) { majPanneau('Lecture arrêtée. « Reprendre » continue à la carte ' + (k + 1) + '.', null, false, true); return Promise.resolve(); }
    var rang = k + 1, total = lot.items.length;
    it.etat = 'lecture'; majBande();
    majPanneau('Carte ' + rang + ' sur ' + total + ' — ' + it.nom + (it.genre === 'image' ? ' (Claude lit la carte…)' : ''), (rang - 1) / total);
    var lecture;
    if (it.genre === 'image') {
      lot.abort = new AbortController();
      lecture = image(it.src).then(function (im) {
        var cv = TMImport.canevasPour(im);
        return TMImport.analyserImage(cv, lot.abort.signal).then(function (r) { lot.cout += r.cout; return { genre: 'image', fiche: r.fiche, cout: r.cout }; });
      });
    } else lecture = Promise.resolve({ genre: it.genre, couches: it.couches });
    return lecture.then(function (contenu) {
      lot.abort = null;
      // Rangée tout de suite dans « Mes cartes » (à ouvrir), puis construite si on ne travaille pas sur une autre carte.
      return garderEnAttente(it, contenu).then(function (id) {
        it.id = id; it.etat = 'lue'; lot.ids.push(id);
        if (libre()) return construire(id).then(function () { lot.premier = false; lot.dernierAuto = C() ? C().courante() : null; });
      });
    }).catch(function (e) {
      lot.abort = null;
      if (e && e.name === 'AbortError') { it.etat = 'attente'; return; }
      it.etat = 'erreur'; it.err = (e && e.message) || String(e); lot.erreurs.push(it.nom + ' : ' + it.err);
      if (e && e.stopSerie) lot.stop = true;
    }).then(function () { majBande(); return suite(); });
  }
  function finLot() {
    lot.fini = true;
    var lues = lot.items.filter(function (it) { return it.etat === 'lue'; }).length, err = lot.items.filter(function (it) { return it.etat === 'erreur'; }).length;
    majPanneau(lues + ' carte' + (lues > 1 ? 's' : '') + ' lue' + (lues > 1 ? 's' : '') + (lot.cout && window.TMCost ? ' (≈ ' + TMCost.format(lot.cout) + ')' : '') + (err ? ', ' + err + ' en erreur' : '') + '. Elles sont dans « Mes cartes »' + (lot.code ? ', série ' + lot.code : '') + '.', 1);
    majBande();
    return Promise.resolve();
  }

  // Carte lue mais pas encore construite : gardée dans « Mes cartes » avec son contenu (attente = true).
  function garderEnAttente(it, contenu) {
    var code = lot.code, rec = { attente: true, contenu: contenu, src: it.src, vignette: it.vignette, titre: titreDe(contenu, it), serie: code || '', num: typeof it.num === 'number' ? it.num : null, fichier: it.nom, p: {} };
    return C().ajouterAttente(rec);
  }
  function titreDe(contenu, it) {
    if (contenu.fiche && contenu.fiche.title) return contenu.fiche.title.fr || contenu.fiche.title.source || '';
    return String(it.nom || '').replace(/\.[a-z0-9]+$/i, '');
  }

  // ---------- Construire une carte « à ouvrir » dans l'éditeur ----------
  function attendre(cond, max) {
    return new Promise(function (ok) { var t0 = performance.now(); (function b() { if (cond() || performance.now() - t0 > (max || 6000)) ok(); else setTimeout(b, 40); })(); });
  }
  function construire(id) {
    return C().lire(id).then(function (rec) {
      if (!rec || !rec.attente) return C().ouvrirCarte(id).then(function (r) { apresOuverture(); return r; });
      _enLot++;
      var c = rec.contenu || {};
      C().enregistrer();
      C().preparer(id);
      var fait;
      if (c.genre === 'image') {
        fait = image(rec.src).then(function (im) { var cv = TMImport.canevasPour(im); return TMImport.creerLue(c.fiche, cv, c.cout || 0); });
      } else if (c.genre === 'site') {
        fait = Promise.resolve().then(function () {
          if (typeof hideStart === 'function') hideStart();
          resetProject(false); if (window.TMAssist && TMAssist.resetCard) TMAssist.resetCard();
          loadFrom(JSON.parse(JSON.stringify(c.couches)), false);
          undoHistory = []; undoIndex = -1; saveToHistory();
          if (C()) C().commencee();
        });
      } else {
        fait = image(rec.src).then(function (im) {
          if (typeof hideStart === 'function') hideStart();
          mostRecentFile = { name: rec.fichier || '' }; projectLoad = true; _projetDejaVide = false;
          userImageLoaded.call(im);
          return attendre(function () { return !projectLoad; });
        });
      }
      return fait.then(function () {
        // Série et numéro repris du nom du fichier (sinon ceux du fichier du site).
        if (window.TMNum && rec.serie && typeof rec.num === 'number') { TMNum.depuisSauvegarde({ serie: rec.serie, num: rec.num }); TMNum.reserve(); }
        convertirInconnues();
        try { if (window.TMImport && TMImport.appliquerDecisions) TMImport.appliquerDecisions(); } catch (e) { console.warn('[TM]', e); }   // point 60
        if (typeof autoSaveImmediately === 'function') autoSaveImmediately();
        return C().marquer({ attente: null, contenu: null, src: null, fichier: rec.fichier || null });
      }).then(function () { _enLot--; majBande(); ajusterZoom(); }, function (e) { _enLot--; console.warn(e); toast('Carte non ouverte : ' + (e && e.message || e)); });
    });
  }

  // Point 60 : une carte déjà construite, rouverte depuis la bande, reçoit les décisions prises sur les mêmes logos.
  function apresOuverture() {
    try { convertirInconnues(); if (window.TMImport && TMImport.appliquerDecisions) TMImport.appliquerDecisions(); } catch (e) { console.warn('[TM]', e); }
    majBande(); ajusterZoom();
  }
  // Point 63 : la carte tient sous la bande (réduite si besoin, jamais agrandie au-delà du zoom choisi).
  var zoomVoulu = null, zoomMis = null;
  function ajusterZoom() {
    var w = $('canvas-main-wrap'); if (!w || typeof zoomAjuste !== 'function') return;
    var s = $('start-screen'); if (s && s.style.display !== 'none') return;
    var z = w.style.zoom;
    if (zoomMis === null || z !== zoomMis) zoomVoulu = Number(z) || 1;   // zoom réglé par la personne (ou par le site au départ)
    var nz = zoomAjuste(w, zoomVoulu);
    zoomMis = w.style.zoom = nz;
    if (typeof _syncZoomSlider === 'function') _syncZoomSlider();
  }
  // ---------- Point 44 bis : icône découpée devenue un élément du site ----------
  // Une fiche du catalogue peut lister les empreintes des icônes découpées qu'elle remplace (champ « inconnues ») ;
  // sinon, une icône d'extension découpée est comparée aux icônes d'extension du site (empreinte presque identique).
  var _empCat = null;
  function distance(a, b) { if (!a || !b || a.length !== b.length) return 99; var d = 0; for (var i = 0; i < a.length; i++) { var x = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (x) { d += x & 1; x >>= 1; } } return d; }
  function empreintesCatalogue() {
    if (_empCat) return _empCat;
    _empCat = { exact: {}, ext: [] };
    blockList.forEach(function (b, i) {
      if (b.hidden) return;
      (b.inconnues || []).forEach(function (e) { _empCat.exact[e] = i; });
      if (b.putUnder === 'icons_extensions' && b.obj && b.obj.complete && b.obj.naturalWidth && window.TMImport) {
        try { _empCat.ext.push({ i: i, e: TMImport.empreinteImage(b.obj) }); } catch (e) { console.warn('[TM]', e); }
      }
    });
    if (!_empCat.ext.length) setTimeout(function () { _empCat = null; }, 2000);   // images pas encore chargées : on réessaiera
    return _empCat;
  }
  function convertirInconnues() {
    if (!window.TMImport || typeof aLayers === 'undefined') return 0;
    var cat = empreintesCatalogue(), n = 0;
    Object.keys(aLayers).forEach(function (id) {
      var l = aLayers[id]; if (!l || !l._inconnu || !(l.type === 'embedded' || l.type === 'userFile')) return;
      var emp = l._inconnu.emp || (userImageList[l.iNum] ? TMImport.empreinteImage(userImageList[l.iNum]) : '');
      var i = cat.exact[emp];
      if (i === undefined && l._inconnu.zone === 'extension') cat.ext.forEach(function (x) { if (i === undefined && distance(x.e, emp) <= 4) i = x.i; });
      if (i === undefined) return;
      var b = blockList[i], nl;
      try {
        if (b.putUnder === 'icons_extensions' && TMErgo.extPoser) nl = TMErgo.extPoser(b.src);
        else { nl = addBlock(i); if (nl) { var r = nl.width && nl.height ? nl.width / nl.height : 1; nl.height = l.height; nl.width = Math.round(l.height * r); nl.x = Math.round(l.x + (l.width - nl.width) / 2); nl.y = l.y; nl._auto = false; } }
      } catch (e) { console.warn('[TM]', e); }
      if (!nl) return;
      var div = $(id); if (div && div.parentNode) { if (typeof domParams !== 'undefined' && domParams.parentNode === div) div.removeChild(domParams); div.parentNode.removeChild(div); }
      delete aLayers[id]; n++;
    });
    if (n) { drawProject(); saveToHistory(); toast(n === 1 ? 'Une icône découpée est maintenant un élément du site : elle a été remplacée (même place). Le fichier d’origine n’est pas modifié.' : n + ' icônes découpées sont maintenant des éléments du site : remplacées (même place). Le fichier d’origine n’est pas modifié.'); }
    return n;
  }

  // ---------- Panneau d'avancement (point 43) ----------
  function panneau() {
    var p = $('lot-avance');
    if (!p) {
      p = document.createElement('div'); p.id = 'lot-avance';
      p.innerHTML = '<div class="la-tete"><b id="la-titre">Lecture des cartes</b><button type="button" class="la-x" id="la-fermer" title="Fermer (la lecture continue)">✕</button></div>' +
        '<div id="la-texte"></div><div class="la-barre"><i id="la-niveau"></i></div><div id="la-erreurs"></div>' +
        '<div class="la-actions"><button type="button" class="btn btn-g" id="la-stop">Arrêter</button><button type="button" class="btn btn-p" id="la-reprendre" style="display:none">Reprendre</button></div>';
      document.body.appendChild(p);
      $('la-fermer').onclick = function () { p.classList.add('cache'); };
      $('la-stop').onclick = arreter;
      $('la-reprendre').onclick = reprendre;
    }
    p.classList.remove('cache');
    return p;
  }
  function fermerPanneau() { var p = $('lot-avance'); if (p) p.classList.add('cache'); }
  function majPanneau(texte, part, erreur, arrete) {
    var p = panneau();
    $('la-titre').textContent = lot && lot.code ? 'Série « ' + ((lot.serie && lot.serie.nom) || lot.code) + ' »' : 'Lecture des cartes';
    var t = $('la-texte'); t.textContent = texte || ''; t.classList.toggle('err', !!erreur);
    if (typeof part === 'number') $('la-niveau').style.width = Math.round(Math.max(0, Math.min(1, part)) * 100) + '%';
    var fini = !lot || lot.fini;
    $('la-stop').style.display = !fini && !arrete ? '' : 'none';
    $('la-reprendre').style.display = arrete ? '' : 'none';
    $('la-erreurs').innerHTML = lot && lot.erreurs.length ? lot.erreurs.slice(-4).map(function (e) { return '<div>' + esc(e) + '</div>'; }).join('') : '';
    p.classList.toggle('fini', fini);
  }

  // ---------- Bandeau et bande des cartes (points 42, 45, 47) ----------
  var LS_PLIE = 'tm_bande_pliee', LS_FERMEE = 'tm_bande_fermee';
  var vue = { serie: null, cartes: [], courant: null };
  function zone() {
    var z = $('serie-zone');
    if (!z) {
      var main = $('main-content'); if (!main) return null;
      z = document.createElement('div'); z.id = 'serie-zone';
      z.innerHTML = '<div id="serie-bandeau"></div><div id="lot-bande"></div>';
      main.insertBefore(z, main.firstChild);
      z.addEventListener('click', clicZone);
    }
    return z;
  }
  function fichesSeries() { return C() ? C().series() : Promise.resolve([]); }
  var _majPrevue = null;
  function majBande() { if (_majPrevue) return; _majPrevue = setTimeout(function () { _majPrevue = null; rendreZone(); }, 120); }
  function rendreZone() {
    var z = zone(); if (!z || !C()) return;
    var num = window.TMNum ? TMNum.etat() : { serie: '', num: null, compteurs: {} };
    Promise.all([fichesSeries(), C().liste(), C().courante() ? C().lire(C().courante()) : Promise.resolve(null)]).then(function (r) {
      var series = r[0], cartes = r[1], rec = r[2];
      var code = num.serie || '', fiche = null;
      series.forEach(function (s) { if (code && majus(s.code) === majus(code)) fiche = s; });
      if (!fiche && lot && lot.serie && !lot.fini) fiche = lot.serie;
      vue.serie = fiche; vue.courant = C().courante();
      // Bandeau.
      var nCarte = window.TMNum && typeof num.num === 'number' ? TMNum.caseTexte() : '';
      var aConf = window.TMImport && TMImport.pendingUnknowns ? TMImport.pendingUnknowns().length : 0;
      var valide = !!(rec && rec.valide);
      var actif = !!(num.compteurs && num.compteurs.serie);
      var h = '<span class="sb-serie' + (code ? '' : ' hors') + '">' + (code ? 'Série : <b>' + esc(fiche ? (fiche.nom || fiche.code) : code) + '</b>' + (nCarte ? ' · ' + esc(nCarte) : '') : 'Hors série') + '</span>' +
        // Point 62 : bouton jaune bien visible (vert une fois la carte validée).
        '<button type="button" class="sb-b sb-valider' + (valide ? ' on' : '') + '" data-a="valider" title="' + (valide ? 'Carte validée (finie). Clic : la remettre en cours.' : 'Marquer la carte comme finie (aussi fait tout seul à l’export) : un V vert apparaît sur sa vignette') + '">' + (valide ? 'Carte validée ✓' : 'Valider la carte') + '</button>' +
        (fiche ? '<button type="button" class="sb-b" data-a="analyser" title="Analyse toutes les cartes de la bande (statistiques officielles, conseils) dans un panneau à droite de la carte : chaque conseil ouvre la carte concernée, les chiffres suivent tes modifications en direct">Analyser la série</button>' : '') +
        (aConf ? '<button type="button" class="sb-b att" data-a="inconnues" title="Clique pour voir la première : Valider ou « Elle existe déjà »">' + aConf + ' icône' + (aConf > 1 ? 's' : '') + ' à confirmer</button>' : '') +
        (code || actif ? '<button type="button" class="sb-b" data-a="quitter" title="Les prochaines cartes seront hors série ; la carte en cours garde son numéro">Quitter la série</button>' : '') +
        (fiche ? '<button type="button" class="sb-b" data-a="plier" title="Replier ou déplier la bande des cartes de la série">' + (lsGet(LS_PLIE) === '1' ? 'Afficher la bande ▾' : 'Replier la bande ▴') + '</button>' : '');
      $('serie-bandeau').innerHTML = h;
      // Bande.
      var bande = $('lot-bande'), montrer = !!fiche && lsGet(LS_PLIE) !== '1' && lsGet(LS_FERMEE) !== majus(fiche.code);
      var lotSansSerie = lot && !lot.code && lot.items.length > 1;
      if (lotSansSerie && lsGet(LS_PLIE) !== '1') montrer = true;
      bande.classList.toggle('vide', !montrer);
      reserver();
      if (!montrer) { bande.innerHTML = ''; return; }
      var liste;
      if (fiche) liste = cartes.filter(function (c) { return majus(c.serie) === majus(fiche.code); });
      else liste = cartes.filter(function (c) { return lot.ids.indexOf(c.id) >= 0; });
      liste.sort(function (a, b) { return (a.num == null ? 1e9 : a.num) - (b.num == null ? 1e9 : b.num) || (a.cree || 0) - (b.cree || 0); });
      var vus = {}; liste.forEach(function (c) { if (typeof c.num === 'number') vus[c.num] = 1; });
      var html = liste.map(vignetteHtml);
      // Fichiers pas encore lus du lot en cours : emplacements gris, dans l'ordre.
      if (lot && (fiche ? majus(lot.code) === majus(fiche.code) : !lot.code)) lot.items.forEach(function (it) {
        if (it.etat === 'attente' || it.etat === 'lecture' || it.etat === 'erreur') if (!(typeof it.num === 'number' && vus[it.num])) html.push(placeHtml(it));
      });
      bande.innerHTML = '<div class="lb-defile">' + html.join('') + '</div>';
      var cur = bande.querySelector('.lb-v.en-cours'); if (cur && cur.scrollIntoView) { try { cur.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { console.warn('[TM]', e); } }
    }).catch(function (e) { console.warn('[TM]', e); });
  }
  function code(rec) { return window.TMNum && typeof rec.num === 'number' ? TMNum.codePour(rec.serie, rec.num) : ''; }
  function vignetteHtml(rec) {
    var en = rec.id === vue.courant;
    return '<button type="button" class="lb-v' + (en ? ' en-cours' : '') + (rec.attente ? ' attente' : '') + (rec.valide ? ' valide' : '') + '" data-id="' + esc(rec.id) + '" title="' + esc((code(rec) ? code(rec) + ' · ' : '') + (rec.titre || 'Sans titre')) + (rec.attente ? ' (lue, clic pour l’ouvrir)' : '') + '">' +
      '<span class="lb-img">' + (rec.vignette ? '<img alt="" src="' + rec.vignette + '">' : '') + (rec.valide ? '<b class="lb-ok" title="Carte validée">✓</b>' : '') + (rec.aConfirmer ? '<b class="lb-att" title="Icônes à confirmer">' + rec.aConfirmer + '</b>' : '') + (rec.attente ? '<b class="lb-ouvrir">à ouvrir</b>' : '') + '</span>' +
      '<span class="lb-nom">' + (code(rec) ? '<b>' + esc(code(rec)) + '</b> ' : '') + esc(rec.titre || 'Sans titre') + '</span></button>';   // point 62 : plus de pastilles
  }
  function placeHtml(it) {
    var c = window.TMNum && typeof it.num === 'number' ? TMNum.codePour(lot.code, it.num) : '';
    return '<div class="lb-v place ' + it.etat + '" title="' + esc(it.nom) + (it.err ? ' : ' + esc(it.err) : '') + '"><span class="lb-img">' + (it.vignette ? '<img alt="" src="' + it.vignette + '">' : '') +
      (it.etat === 'lecture' ? '<span class="as-spin"></span>' : it.etat === 'erreur' ? '<b class="lb-err">erreur</b>' : '') + '</span><span class="lb-nom">' + (c ? '<b>' + esc(c) + '</b> ' : '') + esc(it.nom) + '</span></div>';
  }
  function clicZone(ev) {
    var v = ev.target.closest('.lb-v[data-id]');
    if (v) {
      if (window.TMErgo && TMErgo.deselectAll) TMErgo.deselectAll();   // point 78 : les flèches passent ensuite d'une carte à l'autre
      var id = v.getAttribute('data-id'); if (id !== C().courante()) { if (lot) lot.dernierAuto = null; construire(id).then(function () { if (window.TMErgo && TMErgo.deselectAll) { TMErgo.deselectAll(); drawProject(); } }); } return;
    }
    var b = ev.target.closest('[data-a]'); if (!b) return;
    var a = b.getAttribute('data-a');
    if (a === 'valider') { C().lire(C().courante()).then(function (r) { return C().marquer({ valide: r && r.valide ? null : true }); }).then(majBande); }
    else if (a === 'quitter') {
      if (window.TMNum) TMNum.choisirSerie('');
      if (vue.serie) lsSet(LS_FERMEE, majus(vue.serie.code));
      toast('Série quittée : les prochaines cartes seront hors série. La carte en cours garde son numéro.');
      majBande();
    }
    else if (a === 'plier') { lsSet(LS_PLIE, lsGet(LS_PLIE) === '1' ? null : '1'); reserver(); majBande(); }
    else if (a === 'analyser') analyserSerie();
    else if (a === 'inconnues') { var p = TMImport.pendingUnknowns(); if (p.length && window.TMErgo) { TMErgo.deselectAll(); TMErgo.selectId(p[0]); } }
  }
  // Ouvrir la bande d'une série (fenêtre « éditer une série ») : sa dernière carte s'ouvre.
  function ouvrirBande(s) {
    lsSet(LS_FERMEE, null); lsSet(LS_PLIE, null);
    if (window.TMNum) TMNum.choisirSerie(s.code);
    return C().liste().then(function (cartes) {
      var l = cartes.filter(function (c) { return majus(c.serie) === majus(s.code); }).sort(function (a, b) { return (a.num || 0) - (b.num || 0); });
      if (!l.length) { if (typeof showStart === 'function') showStart('types'); toast('La série « ' + (s.nom || s.code) + ' » n’a pas encore de carte : choisis un type de carte.'); return; }
      return construire(l[0].id);
    }).then(majBande);
  }

  // ---------- Point 67 : place de la bande réservée (hauteur fixe) dès qu'une série est active ----------
  function reserver() {
    var b = $('lot-bande'); if (!b) return;
    var code = window.TMNum ? TMNum.etat().serie : '';
    var on = !!code && lsGet(LS_PLIE) !== '1' && lsGet(LS_FERMEE) !== majus(code);
    b.classList.toggle('reserve', on || !b.classList.contains('vide'));
  }

  // ---------- Point 78 : flèches gauche / droite = carte précédente / suivante de la bande ----------
  function ordreBande() { return Array.prototype.map.call(document.querySelectorAll('#lot-bande .lb-v[data-id]'), function (v) { return v.getAttribute('data-id'); }); }
  function rienDeSelectionne() {
    if (typeof selectedLayerId !== 'undefined' && selectedLayerId) return false;
    if (typeof keyFocusLayer !== 'undefined' && keyFocusLayer) return false;
    if (typeof groupSelection !== 'undefined' && groupSelection && groupSelection.length) return false;
    if (document.querySelector('#layerlist .groupcheck:checked')) return false;
    return true;
  }
  function voisine(sens) {
    var l = ordreBande(), i = l.indexOf(C() ? C().courante() : null);
    if (!l.length || i < 0) return null;
    var j = i + sens; return j >= 0 && j < l.length ? l[j] : null;
  }
  function changerDeCarte(sens) {
    var id = voisine(sens); if (!id) return false;
    if (lot) lot.dernierAuto = null;
    Promise.resolve(C().enregistrer ? C().enregistrer(true) : null).then(function () { return construire(id); }).then(function () {
      // La carte ouverte n'a rien de sélectionné : les flèches continuent de passer d'une carte à l'autre.
      if (window.TMErgo && TMErgo.deselectAll) { TMErgo.deselectAll(); drawProject(); }
    });
    return true;
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.defaultPrevented) return;
    var t = e.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
    if (window.TMErgo && TMErgo.texteEnEdition && TMErgo.texteEnEdition()) return;
    if (document.querySelector('.overlay:not(.hidden)')) return;
    var b = $('lot-bande'); if (!b || b.classList.contains('vide') || !b.querySelector('.lb-v[data-id]')) return;
    if (!rienDeSelectionne() || enLot()) return;
    if (changerDeCarte(e.key === 'ArrowLeft' ? -1 : 1)) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);

  // ---------- Point 61 : enregistrer toutes les cartes de la série (2 ZIP : RAW et images) ----------
  function cartesDeLaSerie(codeS) {
    return C().liste().then(function (cartes) {
      return cartes.filter(function (c) { return majus(c.serie) === majus(codeS); })
        .sort(function (a, b) { return (a.num == null ? 1e9 : a.num) - (b.num == null ? 1e9 : b.num) || (a.cree || 0) - (b.cree || 0); });
    });
  }
  function enregistrerToute() {
    var codeS = window.TMNum ? TMNum.etat().serie : '';
    if (!codeS) { toast('Aucune série en cours : ouvre d’abord une carte de la série.'); return Promise.resolve(); }
    if (enLot() || (lot && !lot.fini)) { toast('Attends la fin de la lecture des cartes.'); return Promise.resolve(); }
    return C().enregistrer(true).then(function () { return cartesDeLaSerie(codeS); }).then(function (l) {
      if (!l.length) { toast('La série ' + codeS + ' n’a pas encore de carte.'); return; }
      var nonValidees = l.filter(function (c) { return !c.valide; });
      var go = Promise.resolve(true);
      if (nonValidees.length) {
        var noms = nonValidees.slice(0, 6).map(function (c) { return (code(c) || '') + (c.titre ? ' « ' + c.titre + ' »' : ''); }).join(', ') + (nonValidees.length > 6 ? '…' : '');
        go = TMDialogue.confirmer((nonValidees.length === 1 ? 'La carte ' + noms + ' n’est pas validée.' : nonValidees.length + ' cartes ne sont pas validées : ' + noms + '.') + '\nSûr de vouloir tout exporter ?', { oui: 'Tout exporter', non: 'Annuler' });
      }
      return go.then(function (ok) {
        if (!ok) return;
        // Cartes lues mais pas encore ouvertes : construites d'abord (sinon elles n'ont ni image ni RAW).
        var att = l.filter(function (c) { return c.attente; });
        return att.reduce(function (p, c) { return p.then(function () { return construire(c.id); }); }, Promise.resolve()).then(function () {
          return C().exporter(l.map(function (c) { return c.id; }), 'SERIE_' + codeS, false, { deuxZip: true });
        });
      });
    });
  }
  function brancherFichier() {
    var ref = $('btn-export-raw'); if (!ref || $('btn-export-serie')) return !!ref;
    var d = document.createElement('div'); d.className = 'num-export'; d.id = 'ligne-export-serie'; d.style.display = 'none';
    d.innerHTML = '<a href="#" class="sb-item" id="btn-export-serie" title="Toutes les cartes de la série en cours, d’un coup : un fichier ZIP avec les RAW, un autre avec les images (600 DPI)">Enregistrer toutes les cartes de la série</a>';
    var ligne = ref.closest('.num-export'); ligne.parentNode.insertBefore(d, ligne.nextSibling);
    $('btn-export-serie').onclick = function (e) { e.preventDefault(); enregistrerToute(); };
    return true;
  }
  function majFichier() {
    if (!brancherFichier()) return;
    var d = $('ligne-export-serie'); if (d) d.style.display = window.TMNum && TMNum.etat().serie ? '' : 'none';
  }

  // ---------- Point 77 : « Analyser la série » depuis la bande ----------
  function analyserSerie() {
    if (!window.TMSerie || !vue.serie) return;
    var codeS = vue.serie.code;
    C().enregistrer(true).then(function () { return cartesDeLaSerie(codeS); }).then(function (l) {
      var ids = l.filter(function (c) { return !c.attente; }).map(function (c) { return c.id; });
      if (!ids.length) { toast('Ouvre d’abord au moins une carte de la série.'); return; }
      if (TMSerie.ouvrirDansBande) TMSerie.ouvrirDansBande(codeS, ids);
    });
  }
  // ---------- Fenêtre « Créer / éditer une série » (point 42) ----------
  var F = { vue: 'choix', serie: null };
  function fenetre() {
    var o = $('lot-overlay');
    if (!o) {
      o = document.createElement('div'); o.className = 'overlay hidden'; o.id = 'lot-overlay';
      o.innerHTML = '<div class="modal lot-modal"><h3>Créer / éditer une série</h3><div id="lot-corps"></div><div class="mact"><button type="button" class="btn btn-g" id="lot-close">Fermer</button></div></div>';
      document.body.appendChild(o);
      $('lot-close').onclick = function () { o.classList.add('hidden'); };
      o.addEventListener('keydown', function (e) { if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) e.stopPropagation(); });
    }
    return o;
  }
  function ouvrirFenetre(vueInit) { F.vue = vueInit || 'choix'; F.serie = null; fenetre().classList.remove('hidden'); rendreFenetre(); }
  function formulaire(s, bouton) {
    return '<div class="lot-form"><label>Nom entier de la série<input type="text" id="lot-nom" value="' + esc(s.nom || '') + '" placeholder="ex. Les Ludophiles"></label>' +
      '<label title="La lettre de la case « B07 » (ou un mot court : case « 001 »)">Lettre de la série<input type="text" id="lot-lettre" maxlength="20" value="' + esc(s.code || '') + '" placeholder="ex. B"></label>' +
      '<div class="lot-ic"><span>Icônes d’extension de la série (clic pour choisir)</span>' + C().grilleIcones(C().iconesDe(s), 'lot-ic-b') + '</div>' + (bouton || '') + '</div>';
  }
  function lireFormulaire(s) {
    s = s || {};
    var nom = ($('lot-nom').value || '').trim(), c = window.TMNum ? TMNum.nettoieSerie($('lot-lettre').value) : ($('lot-lettre').value || '').trim();
    if (!c && nom) c = window.TMNum ? TMNum.nettoieSerie(nom).slice(0, 12) : nom;
    s.nom = nom || (c.length === 1 ? 'Série ' + c.toUpperCase() : c); s.code = c;
    s.icones = Array.prototype.map.call(document.querySelectorAll('#lot-corps .lot-ic-b.on'), function (b) { return b.getAttribute('data-ic'); }); s.icone = s.icones[0] || '';
    return s;
  }
  function serieParCode(series, c) { for (var i = 0; i < series.length; i++) if (majus(series[i].code) === majus(c)) return series[i]; return null; }
  function rendreFenetre() {
    var corps = $('lot-corps');
    fichesSeries().then(function (series) {
      series.sort(function (a, b) { return (a.cree || 0) - (b.cree || 0); });
      var h = '';
      if (F.vue !== 'choix') h += '<div class="lot-fil"><a href="#" id="lot-retour">◀ Retour</a></div>';
      if (F.vue === 'choix') {
        h += '<div class="lot-choix">' +
          '<button type="button" class="lot-gros" data-v="neuve"><b>Série neuve</b><span>À partir de rien : nom, lettre, icônes d’extension. Puis tu crées ses cartes une à une.</span></button>' +
          '<button type="button" class="lot-gros" data-v="png"><b>Série à partir de cartes existantes</b><span>Tu choisis les images PNG de tes cartes : elles sont lues dans l’ordre, numérotées d’après le nom des fichiers (B1, B2…) et rangées dans la série.</span></button>' +
          '<button type="button" class="lot-gros" data-v="liste"' + (series.length ? '' : ' disabled') + '><b>Éditer une série</b><span>' + (series.length ? series.length + ' série' + (series.length > 1 ? 's' : '') + ' : nom, lettre, icônes, rouvrir sa bande, ajouter des cartes.' : 'Aucune série pour l’instant.') + '</span></button></div>';
      } else if (F.vue === 'neuve') {
        h += '<p class="lot-aide">La série est créée, puis l’écran « Choisir un type de carte » s’ouvre : la carte prend la lettre et le premier numéro de la série.</p>' +
          formulaire({}, '<button type="button" class="btn btn-p" id="lot-creer">Créer la série</button>');
      } else if (F.vue === 'png') {
        h += '<p class="lot-aide">Indique d’abord le nom et la lettre de la série, puis choisis toutes les images PNG de tes cartes dans leur dossier. Le numéro de chaque carte est repris du nom du fichier (« carte B1 », « B2 »…). Le coût total estimé s’affiche avant de lancer.</p>' +
          formulaire({}, '<button type="button" class="btn btn-p" id="lot-png">Choisir les images PNG…</button>');
      } else if (F.vue === 'liste') {
        h += '<div class="lot-liste">' + series.map(function (s) {
          return '<button type="button" class="lot-ligne" data-s="' + esc(s.id) + '">' + C().iconesDe(s).slice(0, 3).map(function (k) { return '<img alt="" src="' + esc(k) + '.png">'; }).join('') + '<b>' + esc(s.nom || s.code) + '</b> <span>' + esc(s.code) + '</span></button>';
        }).join('') + '</div>';
      } else if (F.vue === 'editer' && F.serie) {
        var s = serieParCode(series, F.serie.code) || F.serie;
        h += formulaire(s, '<div class="lot-boutons"><button type="button" class="btn btn-p" id="lot-enr">Enregistrer</button><button type="button" class="btn btn-g" id="lot-bande-ouvrir">Ouvrir sa bande</button>' +
          '<button type="button" class="btn btn-g" id="lot-ajout">Ajouter des cartes PNG…</button><button type="button" class="btn btn-g" id="lot-carte">Nouvelle carte de la série</button>' +
          '<button type="button" class="btn btn-g" id="lot-suppr" title="Supprime la fiche ; les cartes ne sont pas supprimées">Supprimer la fiche</button></div>');
      }
      h += '<input type="file" id="lot-fichiers" accept="image/png,image/jpeg,image/webp,.png" multiple style="display:none">';
      corps.innerHTML = h;
      brancherFenetre(series);
    });
  }
  function brancherFenetre(series) {
    var corps = $('lot-corps'), o = fenetre();
    var r = $('lot-retour'); if (r) r.onclick = function (e) { e.preventDefault(); F.vue = F.vue === 'editer' ? 'liste' : 'choix'; rendreFenetre(); };
    corps.querySelectorAll('[data-v]').forEach(function (b) { b.onclick = function () { F.vue = b.getAttribute('data-v'); rendreFenetre(); }; });
    corps.querySelectorAll('.lot-ic-b').forEach(function (b) { b.onclick = function () { b.classList.toggle('on'); }; });
    corps.querySelectorAll('[data-s]').forEach(function (b) { b.onclick = function () { F.serie = series.filter(function (s) { return s.id === b.getAttribute('data-s'); })[0]; F.vue = 'editer'; rendreFenetre(); }; });
    var fich = $('lot-fichiers'), cible = null;
    if (fich) fich.onchange = function () { var l = Array.prototype.slice.call(fich.files || []); fich.value = ''; if (l.length && cible) { o.classList.add('hidden'); importerFichiers(l, { serie: cible }); } };
    function valider(s) {
      if (!s.code) { TMDialogue.alerte('Donne au moins le nom ou la lettre de la série.'); return null; }
      var autre = serieParCode(series, s.code);
      if (autre && autre.id !== s.id) { TMDialogue.alerte('Une série « ' + (autre.nom || autre.code) + ' » a déjà la lettre ' + s.code + '. Choisis une autre lettre, ou édite cette série.'); return null; }
      return s;
    }
    var cr = $('lot-creer'); if (cr) cr.onclick = function () {
      var s = valider(lireFormulaire({})); if (!s) return;
      C().ajouterSerie(s).then(function () {
        if (window.TMNum) TMNum.choisirSerie(s.code);
        lsSet(LS_FERMEE, null);
        o.classList.add('hidden');
        if (typeof showStart === 'function') showStart('types');
        toast('Série « ' + s.nom + ' » créée : choisis le type de la première carte.');
      });
    };
    var pg = $('lot-png'); if (pg) pg.onclick = function () {
      var s = lireFormulaire({}); if (!s.code) { TMDialogue.alerte('Donne au moins le nom ou la lettre de la série.'); return; }
      var deja = serieParCode(series, s.code);
      var p = deja ? Promise.resolve(deja) : C().ajouterSerie(valider(s) || s);
      p.then(function (fiche) { cible = fiche; lsSet(LS_FERMEE, null); fich.click(); });
    };
    var s0 = F.serie && (serieParCode(series, F.serie.code) || F.serie);
    var en = $('lot-enr'); if (en) en.onclick = function () {
      var ancien = s0.code, s = valider(lireFormulaire(s0)); if (!s) return;
      C().ecrireSerie(s).then(function () { F.serie = s; rendreFenetre(); majBande(); toast('Série enregistrée.' + (majus(ancien) !== majus(s.code) ? ' Les cartes déjà faites gardent leur ancienne lettre (' + ancien + ').' : '')); });
    };
    var ob = $('lot-bande-ouvrir'); if (ob) ob.onclick = function () { o.classList.add('hidden'); ouvrirBande(s0); };
    var aj = $('lot-ajout'); if (aj) aj.onclick = function () { cible = s0; fich.click(); };
    var nc = $('lot-carte'); if (nc) nc.onclick = function () { if (window.TMNum) TMNum.choisirSerie(s0.code); lsSet(LS_FERMEE, null); o.classList.add('hidden'); if (typeof showStart === 'function') showStart('types'); };
    var su = $('lot-suppr'); if (su) su.onclick = function () {
      TMDialogue.confirmer('Supprimer la fiche « ' + (s0.nom || s0.code) + ' » ? Les cartes ne sont pas supprimées : elles restent dans « Mes cartes ».', { oui: 'Supprimer la fiche' }).then(function (ok) {
        if (ok) C().effacerSerie(s0.id).then(function () { F.vue = 'choix'; rendreFenetre(); majBande(); });
      });
    };
  }

  // ---------- Branchements ----------
  function init() {
    document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.lot-open'); if (b) { e.preventDefault(); ouvrirFenetre(); } });
    document.addEventListener('tm-mes-cartes', majBande);
    zone();
    // La carte en cours change (ouverture, nouvelle carte, Annuler…) : bandeau et bande suivent.
    var dernier = null;
    setInterval(function () {
      if (!C()) return;
      var c = C().courante(), n = window.TMNum ? JSON.stringify([TMNum.etat().serie, TMNum.etat().num, TMNum.etat().compteurs.serie]) : '', p = window.TMImport && TMImport.pendingUnknowns ? TMImport.pendingUnknowns().length : 0;
      var cle = c + '|' + n + '|' + p;
      if (cle !== dernier) { dernier = cle; majBande(); reserver(); majFichier(); }
    }, 700);
    majBande(); reserver(); majFichier();
    // Point 63 : la hauteur de la bande change (ouverte, repliée, fenêtre) : la carte est réajustée.
    var z = zone();
    if (z && window.ResizeObserver) { var h0 = z.offsetHeight; new window.ResizeObserver(function () { if (z.offsetHeight !== h0) { h0 = z.offsetHeight; ajusterZoom(); } }).observe(z); }
    window.addEventListener('resize', function () { clearTimeout(ajusterZoom._t); ajusterZoom._t = setTimeout(ajusterZoom, 200); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.TMSeries = { importerFichiers: importerFichiers, ouvrir: ouvrirFenetre, enLot: enLot, construire: construire, convertirInconnues: convertirInconnues,
    numeroDe: numeroDe, trier: trier, majBande: majBande, arreter: arreter, reprendre: reprendre, lot: function () { return lot; }, ouvrirBande: ouvrirBande,
    enregistrerToute: enregistrerToute, changerDeCarte: changerDeCarte, analyserSerie: analyserSerie, ajusterZoom: ajusterZoom, cartesDeLaSerie: cartesDeLaSerie };
})();
