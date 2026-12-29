// ============================================================
// Compte et synchro (29 décembre 2026), 1 sur 4 : SUIVI DES CHANGEMENTS. Chargé juste après js/coulisses.js, avant tous les autres.
//  - INVENTAIRE de tout ce que le site garde dans le navigateur (BASES et réglages « tm_… »), et de ce qui reste propre à un ordinateur.
//    Une NOUVELLE base IndexedDB doit être ajoutée à BASES ; un nouveau réglage « tm_… » est suivi tout seul.
//  - Tant que ce navigateur n'est pas relié à un compte (`tm_compte_lie` absent), rien n'est noté.
//  - Relié : chaque écriture ou suppression faite par le site, quel que soit le fichier qui la fait, est notée dans la base « tm_synchro »
//    (magasin « sales »), même hors ligne. js/synchro.js envoie ensuite ces éléments.
// Clé d'un élément : « i|base|magasin|clé en JSON » ou « l|nom du réglage ».
// ============================================================
(function () {
  'use strict';
  if (window.TM_COULISSES) return;
  var LIE = 'tm_compte_lie';
  // Bases du site : magasin → keyPath (null = clé à part). Mêmes schémas que dans les fichiers qui les créent (essai « synchro-schemas »).
  var BASES = {
    tm_mes_cartes: { cartes: 'id', images: null, series: 'id' },     // cartes, illustrations, séries (mes-cartes.js)
    tm_optim: { cartes: 'id' },                                      // propositions et image d'origine par carte (optimiser-carte.js)
    tm_origines: { images: 'id' },                                   // image d'origine mise de côté (image-origine.js)
    tm_galerie: { img: 'id' },                                       // images générées (aide-ecriture.js)
    tm_logos: { logo: 'id' },                                        // logos générés (aide-ecriture.js)
    tm_vignettes: { vg: 'id' },                                      // vignettes de styles (aide-ecriture.js)
    tm_polices_titre: { polices: 'cle' },                            // polices ajoutées (polices-titre.js)
    tm_excel: { fichiers: 'id' },                                    // fichiers Excel branchés (series-excel.js)
    tm_icones_inconnues: { icones: 'id' },                           // icônes à ajouter au site (icones-inconnues.js)
    tm_apprentissage: { cartes: 'id', images: null }                 // journal d'apprentissage (journal-apprentissage.js)
  };
  // Jamais envoyé, car propre à cet ordinateur : la carte ouverte, les dossiers du disque (base « tm_dossiers ») et leurs réglages.
  var LOCAUX = ['tm_carte_courante', 'tm_dossiers_auto', 'tm_backup_dossier', 'tm_backup_attente', 'tm_chemin_dossier', 'tm_recharge_auto', LIE];

  function reglageSuivi(k) { return /^tm_/.test(k) && LOCAUX.indexOf(k) < 0; }
  function cleIdb(base, magasin, cle) { return 'i|' + base + '|' + magasin + '|' + JSON.stringify(cle); }
  function lireCle(k) {
    if (k.charAt(0) === 'l') return { ls: k.slice(2) };
    var p = k.split('|'); return { base: p[1], magasin: p[2], cle: JSON.parse(p.slice(3).join('|')) };
  }

  // ---------- Fonctions d'origine : la synchro écrit avec elles, sans que ses propres écritures soient notées ----------
  var S = window.Storage.prototype, O = window.IDBObjectStore.prototype;
  var brut = { setItem: S.setItem, removeItem: S.removeItem, put: O.put, add: O.add, delete: O.delete, clear: O.clear };
  function lie() { try { return S.getItem.call(window.localStorage, LIE); } catch (e) { return null; } }

  // ---------- Base « tm_synchro » ----------
  var _db = null;
  function base() {
    return _db || (_db = new Promise(function (ok, ko) {
      if (!window.indexedDB) { ko(new Error('Mémoire du navigateur indisponible')); return; }
      var r = indexedDB.open('tm_synchro', 1);
      r.onupgradeneeded = function () {
        ['etat', 'sales', 'conflits', 'divers'].forEach(function (m) { r.result.createObjectStore(m); });
        r.result.createObjectStore('secours', { autoIncrement: true });
      };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ko(r.error); };
    }));
  }
  // fn(magasin) rend une demande ; promesse de son résultat une fois la transaction finie.
  function tx(magasin, mode, fn) {
    return base().then(function (d) { return new Promise(function (ok, ko) { var t = d.transaction(magasin, mode), q = fn(t.objectStore(magasin)); t.oncomplete = function () { ok(q && q.result); }; t.onerror = t.onabort = function () { ko(t.error); }; }); });
  }

  // ---------- Noter ----------
  // Fiche : { n : jeton, change à chaque écriture ; t : quand ; del : supprimé exprès }
  var _n = 0, _attente = {}, _ecoute = null, _file = Promise.resolve();
  function ms() { return Math.round(performance.timeOrigin + performance.now()); }   // comme mes-cartes.js : Date.now est figé dans les essais
  function noter(k, del) {
    if (!lie()) return;
    var vide = !Object.keys(_attente).length;
    _attente[k] = { n: ms() + '.' + (++_n), t: ms(), del: !!del };
    if (vide) Promise.resolve().then(verser);
    if (_ecoute) _ecoute(k);
  }
  function verser() {
    var l = _attente; _attente = {};
    _file = _file.then(function () { return tx('sales', 'readwrite', function (m) { Object.keys(l).forEach(function (k) { brut.put.call(m, l[k], k); }); }); }).catch(function (e) { console.warn('[TM] synchro : changement non noté', e); });
    return _file;
  }

  function suivi(m) { var b = BASES[m.transaction.db.name]; return b && m.name in b ? m.transaction.db.name : null; }
  function ecriture(nom) {
    O[nom] = function (v, cle) {
      var q = arguments.length > 1 ? brut[nom].call(this, v, cle) : brut[nom].call(this, v), b = suivi(this);
      if (b && lie()) { var kp = this.keyPath; noter(cleIdb(b, this.name, arguments.length > 1 ? cle : v[kp])); }
      return q;
    };
  }
  ecriture('put'); ecriture('add');
  O.delete = function (cle) {
    var b = suivi(this), m = this;
    if (b && lie()) {
      // Une suite de clés (IDBKeyRange) : chaque clé présente est notée ; la lecture passe avant l'effacement, dans la même transaction.
      if (cle instanceof window.IDBKeyRange) { var q = m.getAllKeys(cle); q.onsuccess = function () { q.result.forEach(function (k) { noter(cleIdb(b, m.name, k), true); }); }; }
      else noter(cleIdb(b, m.name, cle), true);
    }
    return brut.delete.call(this, cle);
  };
  O.clear = function () {
    var b = suivi(this), m = this;
    if (b && lie()) { var q = m.getAllKeys(); q.onsuccess = function () { q.result.forEach(function (k) { noter(cleIdb(b, m.name, k), true); }); }; }
    return brut.clear.call(this);
  };
  S.setItem = function (k, v) {
    var note = this === window.localStorage && reglageSuivi(String(k)) && lie() && this.getItem(k) !== String(v);
    brut.setItem.call(this, k, v);
    if (note) noter('l|' + k);
  };
  S.removeItem = function (k) {
    var note = this === window.localStorage && reglageSuivi(String(k)) && lie() && this.getItem(k) !== null;
    brut.removeItem.call(this, k);
    if (note) noter('l|' + k, true);
  };

  window.TMSuivi = { BASES: BASES, LIE: LIE, brut: brut, tx: tx, base: base, lie: lie, noter: noter, cleIdb: cleIdb, lireCle: lireCle, reglageSuivi: reglageSuivi, ms: ms,
    verser: function () { return Object.keys(_attente).length ? verser() : _file; }, ecouter: function (fn) { _ecoute = fn; } };
})();
