// Point 501 (26 décembre 2026) : touches du cycle d'une carte. Alt + lettre, partout sauf quand une fenêtre est ouverte. Ctrl + Z annule déjà.
// Alt + V : Valider la carte ; Alt + N : carte suivante ; Alt + P : Optimiser la place ; Alt + H : Harmoniser ; Alt + S : Sauvegarder maintenant.
(function () {
  'use strict';
  if (window.TM_COULISSES) return;
  var FAIRE = {
    v: ['Valider la carte', function () { var b = document.getElementById('btn-valider-carte'); if (b && !b.classList.contains('on')) b.click(); else TMErgo.toast('Cette carte est déjà validée.'); }],
    n: ['Carte suivante', function () { if (!TMSeries.serieVue()) TMErgo.toast('Cette carte n’est dans aucune série.'); else TMSeries.prochaine(); }],
    p: ['Optimiser la place', function () { TMErgo.optimiserPlace(); }],
    h: ['Harmoniser', function () { TMErgo.harmonize(0); }],
    s: ['Sauvegarder maintenant', function () { TMSauvegarde.sauver(); }]
  };
  document.addEventListener('keydown', function (e) {
    if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;   // Alt Gr = Ctrl + Alt sous Windows : laissé tranquille
    var f = FAIRE[String(e.key || '').toLowerCase()]; if (!f) return;
    if (document.getElementById('start-screen').style.display !== 'none' || document.querySelector('.overlay:not(.hidden):not(.tm-cote), #settings-overlay:not(.hidden)') || TMSeries.ouvertureEnCours()) return;
    e.preventDefault(); if (e.repeat) return;
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();   // le texte en cours de frappe est gardé
    if (window.TMJournal) TMJournal.action('touche', 'Alt+' + String(e.key).toUpperCase() + ' (' + f[0] + ')');
    f[1]();
  });
})();
