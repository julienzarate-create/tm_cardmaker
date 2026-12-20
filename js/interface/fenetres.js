// Session 6, point 195 : toutes les fenêtres du site se ferment de la même façon :
// une croix ✕ en haut à droite, un clic sur le fond sombre autour, ou la touche Échap.
// Chaque fenêtre garde sa propre façon de se fermer (son bouton « Fermer »), qu'on déclenche ici.
(function () {
  'use strict';
  function visibles() {
    return Array.prototype.filter.call(document.querySelectorAll('.overlay, #settings-overlay'), function (o) {
      // Session 7, point 218 : les fenêtres sont en position fixe, leur offsetParent vaut toujours null :
      // on teste donc si elles occupent réellement l'écran.
      return !o.classList.contains('hidden') && o.getClientRects().length > 0;
    });
  }
  // Point 141 (habillage 9, audit E10) : une seule façon de fermer, partout : la croix ✕ (en haut à droite) et la touche
  // Échap font la même chose. Les boutons « Fermer » en double (en bas des fenêtres) sont cachés : ils restent dans la page,
  // la croix et Échap les déclenchent (chaque fenêtre garde sa propre façon de se fermer).
  function cacherFermer(o) {
    if (!o) return;
    o.querySelectorAll('.mact button, .mact a.btn').forEach(function (b) {
      if (b.classList.contains('fen-x') || b.classList.contains('fen-cache')) return;
      if (/^\s*Fermer\s*$/.test(b.textContent || '')) b.classList.add('fen-cache');
    });
  }
  function fermer(o) {
    if (!o) return;
    var btn = o.querySelector('[id$="-close"]:not(.fen-x), [id$="-fermer"]:not(.fen-x)');
    if (btn) { btn.click(); return; }
    if (o.id === 'settings-overlay' && typeof closeSettings === 'function') { closeSettings(); return; }
    if (typeof closeOverlay === 'function' && o.id === 'overlay') { closeOverlay(o.id); return; }
    o.classList.add('hidden');
  }
  function ajouterCroix(o) {
    var m = o.querySelector('.modal'); if (!m || m.querySelector('.fen-x')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'fen-x'; b.title = 'Fermer (Échap)'; b.setAttribute('aria-label', 'Fermer'); b.textContent = '✕';
    b.onclick = function (ev) { ev.preventDefault(); ev.stopPropagation(); fermer(o); };
    m.insertBefore(b, m.firstChild);
    cacherFermer(o);
    // Le contenu des fenêtres est souvent réécrit par le code : les « Fermer » ajoutés plus tard sont cachés aussi.
    if (window.MutationObserver && !o._fenFermer) { o._fenFermer = true; new MutationObserver(function () { cacherFermer(o); }).observe(o, { childList: true, subtree: true }); }
  }
  function brancher() {
    document.querySelectorAll('.overlay').forEach(ajouterCroix);
    // Clic sur le fond sombre (pas dans la fenêtre) : on vérifie que le clic a commencé ET fini sur le fond,
    // pour ne pas fermer quand on sélectionne du texte en relâchant la souris hors de la fenêtre.
    var debut = null;
    document.addEventListener('mousedown', function (ev) { debut = ev.target; }, true);
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (t !== debut || !t.classList || !t.classList.contains('overlay') || t.classList.contains('hidden')) return;
      fermer(t);
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      var v = visibles(); if (!v.length) return;
      fermer(v[v.length - 1]);
    });
    // Point 203 : Entrée dans un champ d'une ligne valide la fenêtre (son bouton principal).
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' || ev.shiftKey || ev.ctrlKey || ev.altKey) return;
      var t = ev.target; if (!t || t.tagName !== 'INPUT' || !/^(text|number|search|url)$/.test(t.type)) return;
      var o = t.closest('.overlay'); if (!o) return;
      var b = Array.prototype.filter.call(o.querySelectorAll('.btn-p'), function (x) { return x.offsetParent !== null && !x.disabled; })[0];
      if (b) { ev.preventDefault(); b.click(); }
    });
    // Point 203 : à l'ouverture d'une fenêtre, le curseur est déjà dans sa zone de saisie (la description du générateur, l'adresse…).
    function suivre(o) {
      if (o._fenSuivi) return; o._fenSuivi = true;
      var etait = !o.classList.contains('hidden');
      new MutationObserver(function () {
        var vis = !o.classList.contains('hidden');
        if (vis && !etait) setTimeout(function () {
          var c = Array.prototype.filter.call(o.querySelectorAll('textarea, input[type=text], input[type=url], input:not([type])'), function (x) {
            return x.offsetParent !== null && !x.disabled && !x.readOnly && !x.closest('details:not([open])');
          })[0];
          if (c && document.activeElement !== c) c.focus();
        }, 30);
        etait = vis;
      }).observe(o, { attributes: true, attributeFilter: ['class'] });
    }
    document.querySelectorAll('.overlay').forEach(suivre);
    // Fenêtres ajoutées plus tard par le code : la croix arrive à leur ouverture.
    new MutationObserver(function () { document.querySelectorAll('.overlay').forEach(function (o) { ajouterCroix(o); suivre(o); }); })
      .observe(document.body, { childList: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', brancher); else brancher();
  window.TMFenetres = { fermer: fermer, cacherFermer: cacherFermer };
})();
