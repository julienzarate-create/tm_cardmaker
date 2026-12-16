// ============================================================
// RESSENTI DU SITE (points 215, 216 et 248, 16 décembre)
// Petites animations très courtes, une seule durée et une seule courbe pour tout le site.
//  - ouverture / fermeture des rubriques et dossiers de la colonne de gauche (Prérequis, Ressources spéciales…) ;
//  - « pop » d'un élément qu'on vient de créer sur la carte (clic dans la colonne de gauche ou dépôt sur la carte),
//    jamais au chargement d'une carte, sur Annuler / Refaire, ni pendant un déplacement ou un redimensionnement ;
//  - fondus et retour visuel des boutons : dans css/site.css (section « Ressenti »).
// Rien ne retarde une action : l'effet suit le résultat. Réglage « réduire les animations » de Windows (ou du
// navigateur) : tout redevient instantané.
// ============================================================
var RESSENTI_MS = 150, RESSENTI_COURBE = "cubic-bezier(.2,.8,.2,1)", POP_MS = 180;
function animReduite() {
  try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; }
}
// Ouvre ou ferme un bloc (classe « open ») en le déroulant. La classe change tout de suite (l'état est juste dès le
// clic) ; seule l'apparence suit en 150 ms.
function derouler(el, ouvrir) {
  if (!el) return;
  if (el._anim) { var a0 = el._anim; el._anim = null; a0.cancel(); el.style.display = ""; el.style.overflow = ""; }
  el.classList.toggle("open", !!ouvrir);
  if (animReduite() || !el.animate) return;
  var h;
  if (ouvrir) {
    h = el.scrollHeight; if (!h) return;
    el.style.overflow = "hidden";
    el._anim = el.animate([{ height: "0px", opacity: 0 }, { height: h + "px", opacity: 1 }], { duration: RESSENTI_MS, easing: RESSENTI_COURBE });
  } else {
    el.style.display = "block"; h = el.scrollHeight;
    if (!h) { el.style.display = ""; return; }
    el.style.overflow = "hidden";
    el._anim = el.animate([{ height: h + "px", opacity: 1 }, { height: "0px", opacity: 0 }], { duration: RESSENTI_MS, easing: RESSENTI_COURBE });
  }
  var a = el._anim;
  a.onfinish = function () { if (el._anim === a) { el._anim = null; el.style.display = ""; el.style.overflow = ""; } };
}

// ---------- « Pop » d'un élément créé ----------
// Les calques qui « popent » sont notés à part (jamais dans le calque : rien ne va dans le RAW).
var _popDebut = typeof Map === "function" ? new Map() : null, _popAttente = [], _popBoucle = false;
function noterCreation(layer) {
  if (!_popDebut || !layer || layer.type === "base" || (typeof reloading !== "undefined" && reloading) || animReduite()) return;
  var ev = window.event;
  if (!ev || !ev.isTrusted || !/^(click|drop|mouseup)$/.test(ev.type)) return;
  var t = ev.target; if (!t || !t.closest) return;
  // Seulement les créations voulues : un bouton de la colonne de gauche, ou un dépôt sur la carte.
  if (!t.closest("#mySidebar") && t.id !== "cmcanvas") return;
  // Pas les modèles de carte, ni Annuler / Refaire, ni la rubrique Fichier (chargement d'une carte).
  if (t.closest("#stpl, #templates, #btn-undo, #btn-redo, #sf, .sb-head")) return;
  _popAttente.push(layer);
  if (_popAttente.length === 1) setTimeout(lancerPop, 0);
}
function lancerPop() {
  var l = _popAttente; _popAttente = [];
  if (!l.length || l.length > 8) return;   // un modèle ou un préréglage qui pose beaucoup de calques : pas d'effet
  var t0 = performance.now();
  l.forEach(function (x) { if (typeof aLayers !== "undefined" && Object.keys(aLayers).some(function (k) { return aLayers[k] === x; })) _popDebut.set(x, t0); });
  if (!_popBoucle && _popDebut.size) { _popBoucle = true; requestAnimationFrame(tourPop); }
}
function tourPop() {
  if (!_popDebut.size) { _popBoucle = false; return; }
  try { drawProject(); } catch (e) { console.warn("[TM]", e); }
  requestAnimationFrame(tourPop);
}
// Échelle et opacité du « pop » (70 % -> 105 % -> 100 %, avec un fondu), ou null s'il est fini.
function popDe(layer) {
  if (!_popDebut || !_popDebut.size || window.TM_CLEAN) return null;
  var t0 = _popDebut.get(layer); if (t0 === undefined) return null;
  // Un glisser commencé pendant le pop l'arrête net (rien sur les manipulations continues).
  if (typeof layerToDrag !== "undefined" && layerToDrag) { _popDebut.delete(layer); return null; }
  var k = (performance.now() - t0) / POP_MS;
  if (k >= 1) { _popDebut.delete(layer); return null; }
  var s = k < 0.6 ? 0.7 + (1.05 - 0.7) * (k / 0.6) : 1.05 - 0.05 * ((k - 0.6) / 0.4);
  return { s: s, a: Math.min(1, k * 2.2) };
}
// Rectangle autour duquel l'élément grossit.
function popCentre(layer) {
  var r = null;
  try { r = layer.type === "text" && window.TMErgo ? TMErgo.textBounds(layer) : (typeof rectOf === "function" ? rectOf(layer) : null); } catch (e) { r = null; }
  if (!r) r = { x: Number(layer.x) || 0, y: Number(layer.y) || 0, w: Number(layer.width) || 0, h: Number(layer.height) || 0 };
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}
