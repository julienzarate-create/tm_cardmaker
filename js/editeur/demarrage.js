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
  // Appliquer les textes de l'interface (point 225 : plus d'invitation au tutoriel, retiré).
  // applyLang est défini dans un script chargé plus bas : sur une machine lente il n'existait pas encore au bout de 50 ms
  // (erreur « applyLang is not defined », langue et invitation non appliquées). On attend donc qu'il soit là.
  setTimeout(function bootLang() {
    if (typeof applyLang !== "function") { setTimeout(bootLang, 30); return; }
    applyLang();
  }, 50);
})();
