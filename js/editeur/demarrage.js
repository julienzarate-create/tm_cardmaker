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
    resetProject(true);
  }
  // Appliquer la langue et afficher l'invitation tutoriel.
  // applyLang est défini dans un script chargé plus bas : sur une machine lente il n'existait pas encore au bout de 50 ms
  // (erreur « applyLang is not defined », langue et invitation non appliquées). On attend donc qu'il soit là.
  setTimeout(function bootLang() {
    if (typeof applyLang !== "function" || typeof injectTutoInvite !== "function") { setTimeout(bootLang, 30); return; }
    applyLang();
    injectTutoInvite();
  }, 50);
})();
