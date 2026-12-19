"use strict";
// ============================================================
// Point 39 (habillage 3, 19 décembre) : ÉCRAN D'ACCUEIL ANIMÉ.
// À chaque chargement de la page (arrivée sur le site ou F5) : environ 2 secondes d'animation d'entrée (le ciel étoilé
// s'allume, le Soleil, Vénus et Mars arrivent, un astéroïde traverse), puis les boutons apparaissent.
// Ensuite le fond reste vivant, discrètement : un astéroïde passe de temps en temps, Mars et Vénus bougent lentement,
// le Soleil respire. Le bouton « Accueil » depuis le créateur ramène à l'accueil SANS l'animation d'entrée.
// Un clic (ou une touche) pendant l'entrée la saute. Tout est en CSS (css/habillage.css, section « POINT 39 »), léger.
// Pas d'animation d'entrée pour les tests automatiques ni si le système demande moins d'animations.
// Ce fichier est chargé juste après l'écran d'accueil (avant le reste du site) : rien ne clignote au premier affichage.
// ============================================================
(function () {
  var ecran = document.getElementById('start-screen');
  if (!ecran || ecran.querySelector('.ac-ciel')) return;
  // Le décor (derrière le contenu de l'accueil, ne capte jamais la souris).
  var ciel = document.createElement('div');
  ciel.className = 'ac-ciel';
  ciel.setAttribute('aria-hidden', 'true');
  ciel.innerHTML = '<div class="ac-etoiles ac-e1"></div><div class="ac-etoiles ac-e2"></div>' +
    '<div class="ac-soleil"></div><div class="ac-venus"></div><div class="ac-mars"></div>' +
    '<div class="ac-ast ac-ast-entree"></div><div class="ac-ast ac-ast-1"></div><div class="ac-ast ac-ast-2"></div>';
  ecran.insertBefore(ciel, ecran.firstChild);

  var moinsDAnim = false;
  try { moinsDAnim = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { console.warn("[TM]", e); }
  if (navigator.webdriver || moinsDAnim) return;

  var DUREE = 2300, fini = false, minuteur = null;
  ecran.classList.add('ac-intro');
  function finir() {
    if (fini) return; fini = true;
    clearTimeout(minuteur);
    ecran.classList.remove('ac-intro');
    document.removeEventListener('click', clic, true);
    document.removeEventListener('pointerdown', clic, true);
    document.removeEventListener('keydown', finir, true);
  }
  // Un clic pendant l'entrée la saute seulement (il n'appuie pas sur un bouton encore invisible).
  function clic(e) {
    if (fini || !ecran.contains(e.target)) return;
    e.preventDefault(); e.stopPropagation();
    if (e.type === 'click') finir();
  }
  document.addEventListener('pointerdown', clic, true);
  document.addEventListener('click', clic, true);
  document.addEventListener('keydown', finir, true);
  minuteur = setTimeout(finir, DUREE);
  window.TMAccueilAnime = { finir: finir };
})();
