"use strict";
// ============================================================
// Point 741 (31 décembre 2026) : MAINTENIR UN BOUTON « − » / « + » (taille du texte, marges, prix) fait défiler la valeur, assez vite, après un
// court délai. Un simple clic change toujours d'un seul pas. Le bouton est recliqué tel quel : aucune règle n'est réécrite ici.
// Un défilement entier ne fait qu'UN pas dans Annuler / Refaire.
// ============================================================
(function () {
  var DELAI = 350, PAS = 45;
  var CHOIX = '[data-zr^="tx-"], #sm-stepper.sm-cost button, [data-cost], [data-start]';
  var m = null, avaler = false;
  // Les boutons sont souvent redessinés à chaque clic : on retient de quoi retrouver le même.
  function repere(b) {
    var zr = b.getAttribute("data-zr");
    if (zr) return /(plus|moins|haut|bas)$/.test(zr) ? function () { return document.querySelector('[data-zr="' + zr + '"]'); } : null;
    var a = b.hasAttribute("data-cost") ? "data-cost" : b.hasAttribute("data-start") ? "data-start" : null, v = a && b.getAttribute(a);
    if (a) { var hote = b.closest("[id]"), sel = "#" + (hote && hote.id) + " [" + a + '="' + v + '"]'; return function () { return hote ? document.querySelector(sel) : b; }; }
    var t = b.textContent; return function () { return [].filter.call(document.querySelectorAll("#sm-stepper.sm-cost button"), function (x) { return x.textContent === t; })[0]; };
  }
  function pas() {
    if (!m) return;
    var b = m.trouver(); if (!b || b.disabled || !b.offsetParent) { finir(); return; }
    if (!m.enCours) { m.enCours = true; m.garder = window.saveToHistory; window.saveToHistory = function () { }; }
    try { b.click(); } catch (e) { console.warn("[TM]", e); }
    if (m) m.t = setTimeout(pas, PAS);
  }
  function finir() {
    if (!m) return;
    var f = m; m = null; clearTimeout(f.t);
    if (f.enCours) { window.saveToHistory = f.garder; saveToHistory(); if (typeof autoSaveImmediately === "function") autoSaveImmediately(); avaler = true; setTimeout(function () { avaler = false; }, 0); }
  }
  document.addEventListener("mousedown", function (e) {
    finir(); avaler = false;
    var b = e.button === 0 && e.target.closest && e.target.closest(CHOIX), r = b && !b.disabled ? repere(b) : null;
    if (r) m = { trouver: r, t: setTimeout(pas, DELAI) };
  }, true);
  // Le clic qui suit le relâchement n'ajoute pas un pas de plus.
  document.addEventListener("click", function (e) { if (avaler && e.isTrusted) { avaler = false; e.stopPropagation(); e.preventDefault(); } }, true);
  ["mouseup", "dragend"].forEach(function (k) { document.addEventListener(k, finir, true); });
  window.addEventListener("blur", finir);
})();
