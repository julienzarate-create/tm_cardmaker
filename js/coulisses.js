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

  // Appelé par js/export-serie.js. pret() : polices et icônes d'extension chargées. rendre(id) → { nom, nomRaw, image, raw, alertes }.
  function chargee(b) { return !!(b.obj && b.obj.complete); }
  function attendre(cond, max) { return new Promise(function (ok) { var t0 = performance.now(); (function b() { if (cond()) ok(true); else if (performance.now() - t0 > max) ok(false); else setTimeout(b, 50); })(); }); }
  function pret() {
    if (window.TM_FICHIERS_RATES && window.TM_FICHIERS_RATES.length) return Promise.reject(new Error('un fichier du site ne s’est pas chargé'));
    if (!window.TMCartes || !window.TMExport || !window.TMNum) return Promise.reject(new Error('le site ne s’est pas chargé en entier'));
    hideStart();
    var logos = blockList.filter(function (b) { return b.putUnder === 'icons_extensions' && !b.hidden; });
    blockList.forEach(function (b, i) { if (logos.indexOf(b) >= 0 && !b.obj) fetchBlock(i); });
    var polices = Promise.all(Array.from(document.fonts).map(function (f) { return f.load().catch(function () {}); }));
    return Promise.all([Promise.race([polices, attendre(function () { return false; }, 15000)]), attendre(function () { return logos.every(chargee); }, 15000)]);
  }
  function rendre(id) {
    var alertes = [], C = window.TMCartes;
    return C.lire(id).then(function (rec) {
      if (!rec) throw new Error('la carte n’existe plus');
      // Rien de la carte précédente ne reste en mémoire (une série peut compter plus de cent illustrations).
      resetProject(false); userImageList.length = 0;
      if (!rec.attente) return C.ouvrirCarte(id, { garderCourante: true });
      // Carte lue, pas encore ouverte : construite ici, sans rien écrire (elle reste « à ouvrir » dans la série).
      return window.TMSeries.construire(id).then(function (r) { if (r === false) throw new Error('la carte n’a pas pu être construite'); });
    }).then(function () {
      if (C.imagesPerdues()) alertes.push(C.imagesPerdues() === 1 ? 'une image est introuvable' : C.imagesPerdues() + ' images sont introuvables');
      return Promise.all([C.attendrePret(20000), window.TMOrigine ? TMOrigine.charger() : null]);
    }).then(function (r) {
      var cassee = false; for (var k in aLayers) { var l = aLayers[k], b = l && l.type === 'block' ? blockList[l.iNum] : null; if (b && !(chargee(b) && b.obj.naturalWidth)) cassee = true; }
      if (!r[0] || cassee) throw new Error('une icône ou une image du site ne s’est pas chargée');
      var o = { nom: TMNum.nomFichier('CARTE'), nomRaw: TMNum.nomFichier('RAW'), alertes: alertes };
      return TMExport.imageBlob(true).then(function (b) { o.image = b; return TMExport.rawBlob(true); }).then(function (b) { o.raw = b; return o; });
    });
  }
  window.TMCoulisses = { pret: pret, rendre: rendre };
})();
