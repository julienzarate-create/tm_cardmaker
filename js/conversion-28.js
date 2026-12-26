// ============================================================
// Points 206 et 207 (habillage 17, 21 décembre) : BILAN DU PASSAGE DES TEXTES DE 27 À 28 PX
// La conversion d'une carte se fait à son ouverture (js/ergo/texte-28.js, appelé par loadFrom). Ici :
//  - « Mes cartes » : au premier chargement du site après ce changement, chaque carte gardée qui a encore un texte à 27
//    (et pas le repère _t28) est ouverte en arrière-plan sous un voile, convertie, remise en page et enregistrée (sa
//    vignette suit). La carte en cours est rouverte ensuite avec son Annuler / Refaire (comme l'ouverture des cartes
//    d'une série, point 96). Les cartes « à ouvrir » (lues, pas encore construites) seront converties à leur ouverture.
//  - UN seul message ensuite : « N cartes passées en 28 px », avec la liste des cartes à vérifier (texte qui déborde ou
//    qui touche une icône). Julien revérifie chaque carte lui-même.
// Un fichier RAW ouvert plus tard (ou une carte construite ensuite) donne son propre petit bilan.
// ============================================================
(function () {
  'use strict';
  var LS_FAIT = 'tm_conv28_mes_cartes';   // « 1 » : les cartes de « Mes cartes » ont été passées en revue
  var journal = [], minuteur = null, enCours = 0;
  // Tant que « Mes cartes » n'a pas été passée en revue, le bilan attend (un seul message pour tout).
  var attente = lsGet(LS_FAIT) !== '1';
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { console.warn('[TM]', e); } }
  function nomCarte() {
    var t = '', c = '';
    try { t = (window.TMErgo && TMErgo.cardTexts ? TMErgo.cardTexts().title : '') || ''; } catch (e) { t = ''; }
    try { c = window.TMNum ? TMNum.codePour(TMNum.etat().serie, TMNum.etat().num) : ''; } catch (e) { c = ''; }
    t = String(t).replace(/\s+/g, ' ').trim();
    return (c ? c + ' · ' : '') + (t || 'carte sans titre');
  }
  // Appelé par loadFrom quand une carte vient d'être convertie ({ n, verifier }).
  function noter(res) {
    if (!res) return;
    journal.push({ nom: nomCarte(), verifier: !!res.verifier });
    if (!enCours && !attente) planifier();
  }
  function planifier() { clearTimeout(minuteur); minuteur = setTimeout(bilan, 1500); }
  function bilan(force) {
    clearTimeout(minuteur); minuteur = null;
    if (enCours || (attente && force !== true) || !journal.length) return;
    var l = journal.slice(); journal = [];
    var av = l.filter(function (x) { return x.verifier; }), n = l.length;
    var txt = (n === 1 ? '1 carte passée en 28 px' : n + ' cartes passées en 28 px') + ' (description, action, effet et texte d’ambiance qui étaient en 27).';
    if (av.length) txt += '\n\n' + (av.length === 1 ? 'Cette carte est à vérifier' : 'Ces ' + av.length + ' cartes sont à vérifier') + ' (texte qui déborde ou qui touche une icône) :\n' +
      av.map(function (x) { return '• ' + x.nom; }).join('\n');
    else txt += '\n\nAucun texte ne déborde ni ne touche une icône. Jette quand même un œil à ' + (n === 1 ? 'cette carte.' : 'ces cartes.');
    api.dernier = { n: n, verifier: av.map(function (x) { return x.nom; }), texte: txt };
    // Essais automatiques : message discret (pas de fenêtre qui bloque les clics).
    if (navigator.webdriver || !window.TMDialogue) { if (window.TMErgo && TMErgo.toast) TMErgo.toast(txt); return; }
    TMDialogue.alerte(txt, 'Textes passés en 28 px');
  }
  // La carte gardée a-t-elle encore un texte à 27 (et pas de repère _t28) ?
  function aConvertir(rec) {
    if (!rec || rec.attente || !rec.json) return false;
    try {
      var cal = JSON.parse(rec.json); if (!Array.isArray(cal)) return false;
      var base = cal.filter(function (l) { return l && l.type === 'base'; })[0];
      if (base && base._t28) return false;
      return cal.some(function (l) { return l && l.type === 'text' && Number(l.height) === 27 && l.role !== 'title' && l.role !== 'cost'; });
    } catch (e) { return false; }
  }
  function revue() {
    var C = window.TMCartes, S = window.TMSeries;
    if (lsGet(LS_FAIT) === '1' || !C || !S) { attente = false; bilan(); return Promise.resolve(0); }
    if (S.ouvertureEnCours() || S.enLot()) { setTimeout(revue, 3000); return Promise.resolve(0); }
    enCours++;
    var retour = C.courante(), histo = null, surAccueil = false, faites = 0, voileMis = false;
    return C.liste().then(function (l) {
      var a = (l || []).filter(function (r) { return r.id !== retour && aConvertir(r); });
      if (!a.length) return;
      var s = document.getElementById('start-screen'); surAccueil = !!(s && s.style.display !== 'none');
      if (!surAccueil && typeof undoHistory !== 'undefined') histo = { h: undoHistory.slice(), i: undoIndex };
      return Promise.resolve(C.enregistrer(true)).then(function () {
        return a.reduce(function (p, r, k) {
          return p.then(function () {
            voileMis = true; S.voile('Textes passés en 28 px : carte ' + (k + 1) + ' sur ' + a.length + '…');
            return S.construire(r.id).then(function () {
              if (typeof autoSaveImmediately === 'function') autoSaveImmediately();
              faites++;
              return C.enregistrer(true);
            });
          });
        }, Promise.resolve());
      }).then(function () {
        if (!retour) return;
        return C.lire(retour).then(function (r) {
          if (!r) return;
          return S.construire(retour).then(function () {
            if (histo && histo.h.length) { undoHistory = histo.h; undoIndex = histo.i; if (typeof updateUndoButtons === 'function') updateUndoButtons(); }
          });
        });
      }).then(function () { if (surAccueil && typeof showStart === 'function') showStart(); });
    }).then(function () { lsSet(LS_FAIT, '1'); }, function (e) { console.warn('[TM] passage à 28 px', e); }).then(function () {
      enCours--; attente = false;
      if (voileMis) {
        S.voile(false);
        try { if (window.TMErgo && TMErgo.deselectAll) { TMErgo.deselectAll(); drawProject(); } } catch (e) { console.warn('[TM]', e); }
      }
      bilan();
      return faites;
    });
  }
  // Après le chargement du site (polices prêtes, carte en cours reprise) : revue de « Mes cartes », une seule fois.
  window.addEventListener('load', function () { setTimeout(revue, 2500); });
  var api = { noter: noter, bilan: bilan, revue: revue, aConvertir: aConvertir, dernier: null, LS_FAIT: LS_FAIT };
  window.TMConv28 = api;
})();
