// ============================================================
// Flux de création de séries (B ter, 22 décembre 2026) : COLONNES REPLIABLES
// Un bouton sur la colonne de gauche (icônes) et un sur la colonne Calques, pour les replier en une fine bande et dégager la
// carte. Choix gardé dans le navigateur. L'écran avant / après replie les deux pour un moment, puis rend l'état d'avant.
// ============================================================
(function () {
  'use strict';
  var COL = { gauche: { classe: 'tm-gauche-pliee', ls: 'tm_pli_gauche', nom: 'la colonne de gauche' }, calques: { classe: 'tm-calques-plies', ls: 'tm_pli_calques', nom: 'la colonne Calques' } };
  var temporaire = false;
  function plie(c) { return document.body.classList.contains(COL[c].classe); }
  function regler(c, on) {
    document.body.classList.toggle(COL[c].classe, !!on);
    var b = document.getElementById('pli-' + c), ouvre = c === 'gauche' ? '▶' : '◀', ferme = c === 'gauche' ? '◀' : '▶';
    if (b) { b.textContent = on ? ouvre : ferme; b.title = (on ? 'Déplier ' : 'Replier ') + COL[c].nom; b.setAttribute('aria-label', b.title); }
    if (window.TMZoomAuto) TMZoomAuto.plusTard();
  }
  function basculer(c) { var on = !plie(c); regler(c, on); if (!temporaire) lsSet(COL[c].ls, on ? '1' : null); }
  function degager(on) {
    temporaire = !!on;
    ['gauche', 'calques'].forEach(function (c) { regler(c, on ? true : lsGet(COL[c].ls) === '1'); });
  }
  function init() {
    var hote = { gauche: document.body, calques: document.getElementById('canvas-area') };
    ['gauche', 'calques'].forEach(function (c) {
      if (!hote[c]) return;
      var b = document.createElement('button'); b.type = 'button'; b.id = 'pli-' + c; b.className = 'pli-colonne';
      b.onclick = function (e) { e.stopPropagation(); basculer(c); };
      if (c === 'gauche') document.body.appendChild(b); else { var p = document.getElementById('layer-panel'); p.insertBefore(b, p.firstChild); }
      regler(c, lsGet(COL[c].ls) === '1');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.TMColonnes = { basculer: basculer, degager: degager, plie: plie };
})();
