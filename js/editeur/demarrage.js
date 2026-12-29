"use strict";
// ============================================================
// DÉMARRAGE
// ============================================================
(function init() {
  initResizeHandles();
  var projectUrl = getParameterByName("project");
  var str = localStorage.getItem("loadedProjectUrl");
  if (projectUrl && projectUrl !== "") {
    localStorage.setItem("loadedProjectUrl", projectUrl);
    window.location.assign(location.protocol + "//" + location.host + location.pathname);
  } else if (str && str !== "") {
    resetProject(false);
    loadInitialProject(str);
  } else {
    // La carte en cours n'est reprise que lorsque TOUS les fichiers du site sont chargés (Ctrl + F5 les retélécharge un à un) :
    // reprise trop tôt, elle s'ouvrait à moitié puis cette version abîmée était enregistrée. Fichier manquant : rien n'est
    // repris ni écrit, le site se recharge ou propose de le faire (tm_cardmaker.html).
    _ecritureSuspendue.demarrage = true;
    resetProject("attendre");
    document.addEventListener("DOMContentLoaded", function () {
      if (window.TM_FICHIERS_RATES && window.TM_FICHIERS_RATES.length) return;
      // Point 688 : chaque onglet reprend SA carte ; elle est d'abord réservée à cet onglet (js/mes-cartes.js).
      TMCartes.avantReprise(function (sauvegarde) {
        _ecritureSuspendue.demarrage = false;
        if (sauvegarde === false) autoSaveImmediately(); else allLoadingDone(true, sauvegarde);
      });
      // Point 308 : les fonds cachés (boîte de production, « autre joueur ») sont téléchargés d'avance : jamais absents d'un
      // premier dessin, d'une vignette ou d'un « Export image » lancé tout de suite.
      if (!window.TM_COULISSES) setTimeout(function () { blockList.forEach(function (b) { if (b.hidden && !b.obj) new Image().src = b.putUnder + "/" + b.src + ".png"; }); }, 1500);
    });
  }
  // Appliquer les textes de l'interface (point 225 : plus d'invitation au tutoriel, retiré).
  // applyLang est défini dans un script chargé plus bas : sur une machine lente il n'existait pas encore au bout de 50 ms
  // (erreur « applyLang is not defined », langue et invitation non appliquées). On attend donc qu'il soit là.
  setTimeout(function bootLang() {
    if (typeof applyLang !== "function") { setTimeout(bootLang, 30); return; }
    applyLang();
  }, 50);
})();
