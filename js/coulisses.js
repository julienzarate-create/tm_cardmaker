// Point 296 (23 décembre 2026) : les COULISSES. « Enregistrer toutes les cartes de la série » dessine les cartes dans une copie cachée
// du site (cadre invisible #tm-coulisses, créé par js/export-serie.js) : même moteur de dessin, donc mêmes fichiers, sans que la
// carte affichée, la sélection ni Annuler / Refaire ne bougent.
// Ce fichier est chargé AVANT tous les autres et ne fait rien dans le site normal. Dans le cadre caché, il garantit que la copie :
//  - n'écrit rien : mémoire du navigateur recopiée (les changements restent dans la copie), bases ouvertes en lecture seule ;
//  - n'appelle aucune IA : seuls les fichiers du site peuvent être téléchargés ;
//  - ne fait rien toute seule : pas de suivi périodique, pas d'animation d'accueil, pas de prise du curseur de saisie.
(function () {
  'use strict';
  var cadre = null; try { cadre = window.frameElement; } catch (e) { return; }
  if (!cadre || cadre.id !== 'tm-coulisses') return;
  window.TM_COULISSES = true;

  function memoire(source, sauf) {
    var o = new Map();
    for (var i = 0; source && i < source.length; i++) { var k = source.key(i); if (sauf.indexOf(k) < 0) o.set(k, source.getItem(k)); }
    return { getItem: function (k) { k = String(k); return o.has(k) ? o.get(k) : null; }, setItem: function (k, v) { o.set(String(k), String(v)); }, removeItem: function (k) { o.delete(String(k)); },
      clear: function () { o.clear(); }, key: function (n) { return Array.from(o.keys())[n] || null; }, get length() { return o.size; } };
  }
  // La copie démarre sur une page vide (ni carte en cours, ni sauvegarde automatique, ni passage des textes à 28 px).
  var local = memoire(window.localStorage, ['autosave', 'tm_carte_courante', 'loadedProjectUrl']), session = memoire(null, []);
  local.setItem('tm_conv28_mes_cartes', '1');
  Object.defineProperty(window, 'localStorage', { configurable: true, value: local });
  Object.defineProperty(window, 'sessionStorage', { configurable: true, value: session });

  var ouvrir = window.IDBDatabase.prototype.transaction;
  window.IDBDatabase.prototype.transaction = function (magasins, mode) {
    if (mode && mode !== 'readonly') throw new window.DOMException('Lecture seule dans les coulisses.', 'ReadOnlyError');
    return ouvrir.apply(this, arguments);
  };
  var telecharger = window.fetch;
  window.fetch = function (q, o) {
    var u = new URL(typeof q === 'string' ? q : q.url || String(q), location.href);
    if (!/^(data|blob):$/.test(u.protocol) && u.origin !== location.origin) return Promise.reject(new window.TypeError('Appel extérieur coupé dans les coulisses.'));
    return telecharger.call(window, q, o);
  };
  window.setInterval = function () { return 0; };
  window.HTMLElement.prototype.focus = function () {};
  // Comme pour les essais automatiques : ni animation d'accueil, ni tutoriel de première visite, ni zoom automatique.
  Object.defineProperty(navigator, 'webdriver', { configurable: true, get: function () { return true; } });

  // Point 308 (24 décembre 2026) : AUCUNE image ne peut manquer sur une carte exportée. Toute image demandée par le site, quelle qu'en
  // soit la raison (icône, fond marron de la boîte de production, fond rouge « autre joueur », logo blanc, illustration…), est
  // suivie ici : une carte n'est dessinée pour de bon que lorsqu'il n'en reste aucune en route.
  var Origine = window.Image, enRoute = new Set(), ratees = new Set();
  window.Image = function (w, h) {
    var im = arguments.length > 1 ? new Origine(w, h) : arguments.length ? new Origine(w) : new Origine();
    enRoute.add(im);
    im.addEventListener('load', function () { enRoute.delete(im); });
    im.addEventListener('error', function () { enRoute.delete(im); if (im.src.indexOf(location.origin) === 0) ratees.add(decodeURI(im.src.slice(location.origin.length))); });
    return im;
  };
  window.Image.prototype = Origine.prototype;
  function imagesLa() { var n = 0; enRoute.forEach(function (im) { if (!im.getAttribute('src') || im.complete) enRoute.delete(im); else n++; }); return n === 0; }

  // Appelé par js/export-serie.js. pret() : polices et icônes d'extension chargées. rendre(id) → { nom, nomRaw, image, raw, alertes }.
  function chargee(b) { return !!(b.obj && b.obj.complete); }
  function attendre(cond, max) { return new Promise(function (ok) { var t0 = performance.now(); (function b() { if (cond()) ok(true); else if (performance.now() - t0 > max) ok(false); else setTimeout(b, 50); })(); }); }
  function pret() {
    if (window.TM_FICHIERS_RATES && window.TM_FICHIERS_RATES.length) return Promise.reject(new Error('un fichier du site ne s’est pas chargé'));
    if (!window.TMCartes || !window.TMExport || !window.TMNum) return Promise.reject(new Error('le site ne s’est pas chargé en entier'));
    hideStart();
    // Images qu'aucun calque ne porte (fonds cachés, logos d'extension) et polices des cartes : toutes là avant la première carte.
    var avant = blockList.map(function (b, i) { return i; }).filter(function (i) { return blockList[i].hidden || blockList[i].putUnder === 'icons_extensions'; });
    var polices = Array.from(document.fonts).filter(function (f) { return POLICES_CARTE.indexOf(f.family.replace(/["']/g, '')) >= 0; });
    return Promise.all([precharger(avant, 3), Promise.all(polices.map(function (f) { return police(f); }))]);
  }
  var POLICES_CARTE = ['Prototype', 'Pagella', 'RobotoCondensed'];
  function precharger(l, essais) {
    l.forEach(function (i) { var b = blockList[i]; if (!b.obj || (b.obj.complete && !b.obj.naturalWidth)) fetchBlock(i); });
    return attendre(function () { return l.every(function (i) { return chargee(blockList[i]); }); }, 20000).then(function () {
      var non = l.filter(function (i) { return !lisible(blockList[i]); });
      if (!non.length) { ratees.clear(); return; }
      if (essais > 1) return precharger(non, essais - 1);
      throw new Error((non.length === 1 ? 'une image du site ne s’est pas chargée' : non.length + ' images du site ne se sont pas chargées') + ' (' + non.slice(0, 3).map(function (i) { return blockList[i].putUnder + '/' + blockList[i].src; }).join(', ') + ')');
    });
  }
  function police(f) {
    // Une police en erreur ne se relance pas dans la même page.
    return f.load().catch(function () { throw new Error('la police ' + f.family.replace(/["']/g, '') + ' ne s’est pas chargée'); });
  }
  function lisible(b) { return !!(b.obj && b.obj.complete && b.obj.naturalWidth); }
  // Polices des textes de la carte (une police du système n'a rien à charger).
  function policesDeLaCarte() {
    var d = {}; for (var k in aLayers) { var l = aLayers[k]; if (l && l.type === 'text') d[(l.style || 'normal') + ' ' + (l.weight || 'normal') + ' 28px "' + (l.font || 'Prototype') + '"'] = l.font; }
    return (window.TMPolices ? TMPolices.pretes() : Promise.resolve()).then(function () { return Promise.all(Object.keys(d).map(function (f) { return document.fonts.load(f).catch(function () { throw new Error('la police ' + d[f] + ' ne s’est pas chargée'); }); })); });
  }

  // ---------- Contrôle de l'image, sur place (pixels comparés dans le navigateur, sans IA) ----------
  var L_PHOTO = 600, COTE = 10;   // photo de la carte en 600 px de large, comparée par carrés de 10 px
  function reduire(src, sx, sy, sw, sh) {
    var c = document.createElement('canvas'); c.width = L_PHOTO; c.height = Math.round(L_PHOTO * sh / sw);
    var g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height);
    return g.getImageData(0, 0, c.width, c.height);
  }
  function photo() { return withCleanCanvas(function () { var c = document.getElementById('cmcanvas'); return reduire(c, 0, 0, c.width, c.height); }); }
  // Nombre de carrés dont la couleur moyenne change vraiment (un grain de JPEG ou un contour plus doux ne compte pas).
  function ecart(a, b, seuil) {
    if (a.width !== b.width || Math.abs(a.height - b.height) > 2) return Infinity;
    var n = 0, W = a.width, H = Math.min(a.height, b.height);
    for (var y = 0; y + COTE <= H; y += COTE) for (var x = 0; x + COTE <= W; x += COTE) {
      var d = [0, 0, 0];
      for (var j = 0; j < COTE; j++) for (var i = 0; i < COTE; i++) { var o = ((y + j) * W + x + i) * 4; for (var k = 0; k < 3; k++) d[k] += a.data[o + k] - b.data[o + k]; }
      if (Math.max(Math.abs(d[0]), Math.abs(d[1]), Math.abs(d[2])) / (COTE * COTE) > seuil) n++;
    }
    return n;
  }
  // Point 312 : comparaison à la vignette. Une vraie différence (icône, encadré, fond absent) fait une TACHE de carrés voisins ; un
  // contour adouci par la réduction ou un dessin décalé d'un pixel n'en fait pas. Rend les taches, en pixels de la carte.
  function taches(a, b, largeur) {
    var W = a.width, H = Math.min(a.height, b.height), nx = Math.floor(W / COTE), ny = Math.floor(H / COTE), autre = [], out = [];
    if (a.width !== b.width || Math.abs(a.height - b.height) > 2) return [{ x: 0, y: 0, w: largeur, h: largeur * a.height / a.width }];
    function ecartEn(x, y, dx, dy) {
      var d = [0, 0, 0];
      for (var j = 0; j < COTE; j++) for (var i = 0; i < COTE; i++) {
        var o = ((y + j) * W + x + i) * 4, xx = Math.min(W - 1, Math.max(0, x + i + dx)), yy = Math.min(H - 1, Math.max(0, y + j + dy)), q = (yy * W + xx) * 4;
        for (var k = 0; k < 3; k++) d[k] += a.data[o + k] - b.data[q + k];
      }
      return Math.max(Math.abs(d[0]), Math.abs(d[1]), Math.abs(d[2])) / (COTE * COTE);
    }
    for (var c = 0; c < nx * ny; c++) {
      var x = c % nx * COTE, y = Math.floor(c / nx) * COTE, min = ecartEn(x, y, 0, 0);
      for (var s = 0; s < 9 && min > SEUIL; s++) min = Math.min(min, ecartEn(x, y, s % 3 - 1, Math.floor(s / 3) - 1));
      autre.push(min > SEUIL);
    }
    for (c = 0; c < autre.length; c++) {
      if (!autre[c]) continue;
      var pile = [c], T = { n: 0, x0: nx, y0: ny, x1: 0, y1: 0 }; autre[c] = false;
      while (pile.length) {
        var p = pile.pop(), px = p % nx, py = Math.floor(p / nx);
        T.n++; T.x0 = Math.min(T.x0, px); T.x1 = Math.max(T.x1, px + 1); T.y0 = Math.min(T.y0, py); T.y1 = Math.max(T.y1, py + 1);
        for (var v = 0; v < 9; v++) { var vx = px + v % 3 - 1, vy = py + Math.floor(v / 3) - 1; if (vx >= 0 && vy >= 0 && vx < nx && vy < ny && autre[vy * nx + vx]) { autre[vy * nx + vx] = false; pile.push(vy * nx + vx); } }
      }
      var z = COTE * largeur / W;
      if (T.n >= TACHE_MIN) out.push({ x: T.x0 * z, y: T.y0 * z, w: (T.x1 - T.x0) * z, h: (T.y1 - T.y0) * z });
    }
    return out;
  }
  var SEUIL = 30, TACHE_MIN = 7;
  // Le calque le plus concerné par une tache : celui dont le cadre la recouvre le mieux (hors fond, modèle et illustration).
  function calqueSous(t) {
    var mieux = null, note = 0.15;
    for (var k in aLayers) {
      var l = aLayers[k]; if (!l || !/^(block|production|effect|text)$/.test(l.type) || (l.type === 'block' && blockList[l.iNum].putUnder === 'templates')) continue;
      var w = Number(l.width) || 0, h = Number(l.height) || 0, x = Number(l.x) || 0, y = Number(l.y) || 0;
      if (l.type === 'text') { var r = window.TMErgo && TMErgo.textBounds ? TMErgo.textBounds(l) : null; if (!r) continue; x = r.x; y = r.y; w = r.w; h = r.h; }
      var ix = Math.min(x + w, t.x + t.w) - Math.max(x, t.x), iy = Math.min(y + h, t.y + t.h) - Math.max(y, t.y); if (ix <= 0 || iy <= 0) continue;
      var commun = ix * iy, q = commun / (w * h + t.w * t.h - commun); if (q > note) { note = q; mieux = l; }
    }
    if (!mieux) return null;
    return mieux.type === 'block' ? '« ' + blockList[mieux.iNum].text + ' »' : { production: 'la boîte de production', effect: 'le cadre d’effet', text: 'un texte' }[mieux.type];
  }
  function endroit(t) {
    var b = aLayers.dragdropdiv0, y = (t.y + t.h / 2) / b.height, x = (t.x + t.w / 2) / b.width, c = calqueSous(t);
    return (c ? 'sur ' + c + ', ' : '') + (y < 0.2 ? 'en haut' : y > 0.6 ? 'en bas' : 'au milieu') + (x < 0.38 ? ' à gauche' : x > 0.62 ? ' à droite' : '');
  }
  // Une ancienne petite vignette est floue : la carte est rendue aussi floue avant de comparer.
  function floue(vue, largeur) {
    var a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = vue.width; a.height = vue.height; a.getContext('2d').putImageData(vue, 0, 0);
    b.width = largeur; b.height = Math.round(largeur * vue.height / vue.width); var g = b.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(a, 0, 0, b.width, b.height);
    return reduire(b, 0, 0, b.width, b.height);
  }
  function memeDessin(a, b) { if (a.data.length !== b.data.length) return false; for (var i = 0; i < a.data.length; i++) if (a.data[i] !== b.data[i]) return false; return true; }
  function lireImage(src) { return new Promise(function (ok, ko) { var im = new Origine(); im.onload = function () { ok(im); }; im.onerror = function () { ko(new Error('l’image enregistrée est illisible')); }; im.src = src; }); }
  // Le fichier lui-même est relu : la carte qu'il contient doit être celle qu'on vient de dessiner.
  function relire(blob, vue) {
    var u = URL.createObjectURL(blob), b = aLayers.dragdropdiv0, X = TMExport.cadre();
    return lireImage(u).then(function (im) { return ecart(reduire(im, X ? X.ox : 0, X ? X.oy : 0, X ? b.width * X.k : im.naturalWidth, X ? b.height * X.k : im.naturalHeight), vue, 24) <= 2; }).finally(function () { URL.revokeObjectURL(u); });
  }
  // Dessine jusqu'à ce que plus rien ne soit en route et que deux dessins de suite soient identiques. Rend la dernière photo.
  function stable(essais) {
    var avant = null;
    return (function tour(k) {
      drawProject();   // un dessin peut lui-même demander une image
      return attendre(imagesLa, 25000).then(function (ok) {
        if (!ok) throw new Error('une image met trop longtemps à se charger');
        if (ratees.size) { var r = Array.from(ratees); ratees.clear(); throw new Error('une image du site ne s’est pas chargée (' + r[0].replace(/^\//, '') + ')'); }
        var vue = photo(), pareil = avant && imagesLa() && memeDessin(avant, vue);
        if (pareil) return vue;
        avant = vue;
        if (k <= 0) throw new Error('le dessin de la carte change encore');
        return new Promise(function (r) { setTimeout(r, 60); }).then(function () { return tour(k - 1); });
      });
    })(essais);
  }

  // version (facultatif) : la fiche exacte à dessiner (dossier de backup : la carte telle qu'elle était à la validation).
  function rendre(id, version) {
    var alertes = [], C = window.TMCartes, fiche = null, vue = null, o = null;
    ratees.clear();
    return (version ? Promise.resolve(version) : C.lire(id)).then(function (rec) {
      fiche = rec;
      if (!rec) throw new Error('la carte n’existe plus');
      // Rien de la carte précédente ne reste en mémoire (une série peut compter plus de cent illustrations).
      resetProject(false); userImageList.length = 0;
      if (!rec.attente) return C.ouvrirCarte(id, { garderCourante: true, fiche: rec, fidele: true });
      // Carte lue, pas encore ouverte : construite ici, sans rien écrire (elle reste « à ouvrir » dans la série).
      return window.TMSeries.construire(id).then(function (r) { if (r === false) throw new Error('la carte n’a pas pu être construite'); });
    }).then(function () {
      if (C.imagesPerdues()) alertes.push(C.imagesPerdues() === 1 ? 'une image est introuvable' : C.imagesPerdues() + ' images sont introuvables');
      return Promise.all([C.attendrePret(20000), window.TMOrigine ? TMOrigine.charger() : null]);
    }).then(function (r) {
      var cassee = false; for (var k in aLayers) { var l = aLayers[k], b = l && l.type === 'block' ? blockList[l.iNum] : null; if (b && !(chargee(b) && b.obj.naturalWidth)) cassee = true; }
      if (!r[0] || cassee) throw new Error('une icône ou une image du site ne s’est pas chargée');
      if (_ecritureSuspendue.erreur) throw new Error('la carte ne s’est pas ouverte en entier');
      return policesDeLaCarte();
    }).then(function () { return stable(8); }).then(function (v) {
      vue = v; o = { nom: TMNum.nomFichier('CARTE'), nomRaw: TMNum.nomFichier('RAW'), alertes: alertes, ecart: '' };
      return TMExport.imageBlob(true);
    }).then(function (b) { o.image = b; return relire(b, vue); }).then(function (bon) {
      if (!bon) throw new Error('l’image enregistrée ne correspond pas à la carte');
      // La même carte que dans « Mes cartes » ? (carte lue mais jamais ouverte : sa vignette est l'image d'origine, rien à comparer)
      if (!fiche.vignette || fiche.attente || alertes.length) return;
      return lireImage(fiche.vignette).then(function (im) {
        var l = taches(im.naturalWidth < 500 ? floue(vue, im.naturalWidth) : vue, reduire(im, 0, 0, im.naturalWidth, im.naturalHeight), aLayers.dragdropdiv0.width);
        if (l.length) o.ecart = l.slice(0, 3).map(endroit).filter(function (e, i, t) { return t.indexOf(e) === i; }).join(' ; ');
      }, function () { /* vignette illisible : rien à comparer, le fichier RAW est contrôlé juste après */ });
    }).then(function () { return TMExport.rawBlob(true); }).then(function (b) { o.raw = b; return TMComparaison.lireRaw(b); }).then(function (ecrits) {
      // Point 310 : le fichier RAW écrit doit contenir la carte de « Mes cartes », calque par calque ; sinon on dit ce qui diffère.
      if (fiche.attente) return o;
      var avant = JSON.parse(fiche.json), d = TMComparaison.differences(avant, ecrits);
      if (alertes.length) d = d.filter(function (t) { return !/^(illustration|image importée) absente$/.test(t); });   // déjà dit : image introuvable
      if (d.length) alertes.push('le fichier est différent de la carte de la bande : ' + d.slice(0, 5).join(', ') + (d.length > 5 ? ', et ' + (d.length - 5) + ' autres' : ''));
      // Point 327 : une carte regardée puis validée telle quelle n'est plus jamais signalée pour ce qu'elle contient.
      if (!(fiche.valide && fiche.valideSig && fiche.valideSig === TMComparaison.signature(avant, fiche.images))) TMComparaison.manques(avant).forEach(function (m) { alertes.push(m); });
      return o;
    });
  }
  window.TMCoulisses = { pret: pret, rendre: rendre };
})();
