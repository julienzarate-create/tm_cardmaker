// Point 696 (30 décembre 2026) : après une mise à jour du site, les vignettes de la série affichée sont redessinées toutes seules, en coulisses
// (js/coulisses.js), pour montrer les cartes comme le site les dessine maintenant. Rien d'autre ne change dans les cartes.
//  - Seulement quand Julien ne touche à rien depuis CALME ms, dans un seul onglet, jamais pendant un export ni une ouverture de série. Au premier
//    geste (souris, clavier), tout s'arrête net ; la suite reprend au calme suivant.
//  - Fiche de « Mes cartes » : champ facultatif vd = version du site qui a dessiné la vignette (TMCartes.versionSite).
//  - Essais automatiques : rien ne part tout seul ; TMVignettes.passer() fait le travail.
(function () {
  'use strict';
  if (window.TM_COULISSES) return;
  var CALME = 20000, CARTE_MS = 60000, geste = performance.now(), file = null, serieVue = null, ratees = {}, enCours = null;
  function serie() { var n = window.TMNum ? TMNum.etat() : {}; return String(n.serie || '').toUpperCase(); }
  function libre() {
    var s = document.getElementById('start-screen');
    return !document.hidden && !(s && s.style.display !== 'none') && !TMExportSerie.enCours() && !(window.TMSeries && (TMSeries.ouvertureEnCours() || TMSeries.enLot()));
  }
  // Cartes de la série à redessiner. Une série déjà passée en revue n'est pas relue (les fiches sont lourdes).
  function aFaire() {
    var code = serie(); if (file && serieVue === code) return Promise.resolve(file);
    if (!code) return Promise.resolve([]);
    return TMCartes.liste().then(function (l) {
      serieVue = code;
      return file = l.filter(function (c) { return !c.attente && c.json && String(c.serie || '').toUpperCase() === code && c.vd !== TMCartes.versionSite && !ratees[c.id]; }).map(function (c) { return c.id; });
    });
  }
  function delai(p) { var t; return Promise.race([p, new Promise(function (ok, ko) { t = setTimeout(function () { ko(new Error('dessin trop long')); }, CARTE_MS); })]).finally(function () { clearTimeout(t); }); }
  // Rend le nombre de vignettes qui ont changé.
  function passer() {
    if (enCours) return Promise.resolve(0);
    var moi = enCours = { stop: false, arreter: null }, cadre = null, n = 0;
    var arret = new Promise(function (ok) { moi.arreter = function () { moi.stop = true; ok(); }; });
    function une() {
      if (moi.stop || !file.length || serie() !== serieVue || !libre()) return;
      var id = file[0];
      return delai(cadre.contentWindow.TMCoulisses.vignette(id)).then(function (r) { return moi.stop ? false : TMCartes.majVignette(id, r.h, r.vignette, true); }).then(function (change) {
        if (moi.stop) return;
        if (change) n++; file.shift(); return une();
      }, function (e) { if (moi.stop) return; console.warn('[TM] vignette', e); ratees[id] = 1; file.shift(); return une(); });
    }
    function travail() {
      return aFaire().then(function (l) {
        if (!l.length || moi.stop) return;
        return TMExportSerie.ouvrirCoulisses(function (f) { cadre = f; if (moi.stop) setTimeout(function () { f.remove(); }, 0); }).then(une);
      });
    }
    return Promise.resolve(TMOnglets.unSeul('vignettes', function () { return Promise.race([travail(), arret]); })).catch(function (e) { console.warn('[TM] vignettes', e); file = []; }).then(function () {
      moi.stop = true; if (cadre) cadre.remove(); enCours = null;
      if (n) TMCartes.notifier();
      return n;
    });
  }
  function bouge() { geste = performance.now(); if (enCours) enCours.arreter(); }
  if (!navigator.webdriver) {
    ['pointerdown', 'pointermove', 'keydown', 'wheel'].forEach(function (t) { window.addEventListener(t, bouge, { capture: true, passive: true }); });
    setInterval(function () { if (!enCours && performance.now() - geste > CALME && libre() && !(file && !file.length && serieVue === serie())) passer(); }, 5000);
  }
  window.TMVignettes = { passer: passer, arreter: function () { if (enCours) enCours.arreter(); } };
})();
