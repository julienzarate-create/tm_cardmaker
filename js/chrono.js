// Point 587 : chronomètre et temps restant des longs traitements (lecture d'un lot de cartes, « Enregistrer toutes les cartes de la série »).
// Le temps restant vient de la MOYENNE GLISSANTE des 3 dernières cartes : il suit la vitesse du moment, pas celle du début. Une carte lue par
// Claude et un fichier relu sans IA n'ont pas la même durée : chaque genre a sa moyenne.
'use strict';
window.TMChrono = (function () {
  var DERNIERES = 3;
  function deux(n) { return (n < 10 ? '0' : '') + n; }
  function horloge(ms) { var s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + deux(m) : m) + ':' + deux(s % 60); }
  function duree(ms) {   // « 45 s », « 2 min 10 s », « 1 h 05 min »
    var s = Math.max(1, Math.round(ms / 1000)); if (s < 60) return s + ' s';
    if (s >= 3600) return Math.floor(s / 3600) + ' h ' + deux(Math.floor(s / 60) % 60) + ' min';
    return Math.floor(s / 60) + ' min' + (s % 60 ? ' ' + deux(s % 60) + ' s' : '');
  }
  // element : fonction qui rend l'endroit où écrire (il peut être recréé en route).
  function creer(element) {
    var total = 0, debut = null, enCours = null, faites = {}, toutes = [], restent = [], tic = null;   // debut : départ de la carte en cours ; total : temps des cartes finies
    function moyenne(l) { l = l.slice(-DERNIERES); return l.reduce(function (a, b) { return a + b; }, 0) / l.length; }
    function reste(passe) {
      if (!toutes.length) return null;
      function de(g) { return moyenne(faites[g] || toutes); }
      return Math.max(0, de(enCours) - passe) + restent.reduce(function (t, g) { return t + de(g); }, 0);
    }
    function ecrire() {
      var e = element(); if (!e) return;
      var passe = debut === null ? 0 : performance.now() - debut, r = reste(passe);
      e.textContent = 'Temps écoulé : ' + horloge(total + passe) + (debut === null ? '' : r === null ? ' · temps restant connu après la première carte' : r < 1000 ? ' · presque fini' : ' · encore environ ' + duree(r));
    }
    // Une carte commence (genre), suivie d'autres (genres des suivantes). La même carte reprise (deuxième dessin) : ne pas rappeler.
    function carte(genre, suivantes) { finie(); enCours = genre || ''; restent = suivantes || []; debut = performance.now(); if (!tic) tic = setInterval(ecrire, 1000); ecrire(); }
    function finie() { if (debut === null) return; var d = performance.now() - debut; total += d; toutes.push(d); (faites[enCours] = faites[enCours] || []).push(d); debut = null; }
    // Arrêt : la carte interrompue ne compte pas dans les moyennes.
    function pause() { if (debut !== null) { total += performance.now() - debut; debut = null; } if (tic) { clearInterval(tic); tic = null; } ecrire(); }
    function fin() { if (tic) clearInterval(tic); tic = null; debut = null; var e = element(); if (e) e.textContent = ''; }
    return { carte: carte, finie: finie, pause: pause, fin: fin };
  }
  return { creer: creer, horloge: horloge, duree: duree };
})();
