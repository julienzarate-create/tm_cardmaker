// ============================================================
// COPIER / COLLER UN CALQUE (Ctrl+C / Ctrl+V)
// ============================================================
var _copiedLayer = null;

function copySelectedLayer() {
  if (!selectedLayerId || selectedLayerId === "dragdropdiv0") return;
  var layer = aLayers[selectedLayerId];
  if (!layer) return;
  _copiedLayer = JSON.parse(JSON.stringify(layer));
  // Mémoriser aussi l'iNum pour les blocs embedded/userFile (référence à userImageList)
  _copiedLayer._srcId = selectedLayerId;
}

function pasteLayer() {
  if (!_copiedLayer) return;
  var src = JSON.parse(JSON.stringify(_copiedLayer));
  // Décalage de 20px pour éviter la superposition exacte
  src.x = (src.x || 0) + 20;
  src.y = (src.y || 0) + 20;
  // Ne pas copier le verrou
  src.locked = false;

  var toAdd = document.createElement("div");
  toAdd.id = "dragdropdiv" + ddcount;
  toAdd.classList.add("divRec");
  toAdd.draggable = true;

  var cb = document.createElement("input");
  cb.type = "checkbox"; cb.classList.add("groupcheck"); cb.classList.add("vis-hidden"); cb.checked = false;
  toAdd.appendChild(cb);

  var childAdd = document.createElement("div");
  childAdd.classList.add("inside");
  childAdd.onclick = selectLayer;
  childAdd.appendChild(createLayerThumb(src));

  // Nom du calque (copie du nom original)
  var origNameEl = document.getElementById("layername" + _copiedLayer._srcId.replace("dragdropdiv",""));
  var origName = origNameEl ? origNameEl.value : (src.type || "calque");
  childAdd.appendChild(createTextbox(origName + " (copie)"));
  childAdd.appendChild(createLockIcon(src));
  childAdd.appendChild(deleteButton());
  toAdd.appendChild(childAdd);

  aLayers[toAdd.id] = src;
  ddcount++;

  // Insérer juste après le calque sélectionné si possible
  var selDiv = document.getElementById(_copiedLayer._srcId);
  var layerlist = document.getElementById("layerlist");
  if (selDiv && selDiv.nextSibling) {
    layerlist.insertBefore(toAdd, selDiv.nextSibling);
  } else {
    layerlist.appendChild(toAdd);
  }
  sortable(layerlist, function() {});

  // Sélectionner le nouveau calque
  selectedLayerId = toAdd.id;
  var allDivRec = document.getElementsByClassName("divRec");
  for (var i = 0; i < allDivRec.length; i++) allDivRec[i].classList.remove("selected");
  toAdd.classList.add("selected");

  drawProject();
  saveToHistory();
}

// ============================================================
// ZOOM SLIDER — dans la sidebar gauche
// ============================================================
// Point 95 (habillage 6) : bouton « Auto » à côté du curseur : zoom idéal où TOUTE la carte est visible, sans défilement
// de la colonne et sans être plus petite que nécessaire. Il reste actif en permanence (fenêtre, colonnes, bande de série,
// modèle) ; toucher au curseur le coupe, un clic sur « Auto » le remet. Choix gardé dans le navigateur (tm_zoom_auto).
// Affichage seulement : rien dans la carte ni dans le RAW. Désactivé d'office sous les tests automatiques (positions fixes).
var TMZoomAuto = (function () {
  var LS = 'tm_zoom_auto', enCours = false, prevu = 0;
  function actif() {
    var v = null; try { v = localStorage.getItem(LS); } catch (e) { v = null; }
    if (v === null) return !navigator.webdriver;
    return v === '1';
  }
  function majBouton() { var b = document.getElementById('zoom-auto'); if (b) { var on = actif(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); } }
  function regler(on) { try { localStorage.setItem(LS, on ? '1' : '0'); } catch (e) { console.warn('[TM]', e); } majBouton(); if (on) calculer(); }
  // Point 118 (habillage 7) : la carte occupe AU MIEUX l'espace libre du centre (entre la colonne de gauche et les panneaux
  // de droite), sans déborder, et se réajuste en continu (elle grandit ET rétrécit) quand la colonne de gauche, un panneau
  // de droite ou la fenêtre change. Avant, la largeur était mesurée sur la colonne de la carte elle-même (qui suit la
  // carte) : seule la hauteur comptait et la carte pouvait rapetisser sans raison.
  function espaceLibre(st) {
    var area = document.getElementById('canvas-area'); if (!area) return null;
    var ar = area.getBoundingClientRect(), autres = 0, deux = false;
    Array.prototype.forEach.call(area.children, function (el) {
      if (el === st) return;
      // Écran avant / après (js/optimiser-carte.js) : la carte d'origine a la même largeur que la carte : l'espace est partagé en deux.
      if (el.id === 'opt-original') { deux = getComputedStyle(el).display !== 'none'; return; }
      var cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.position === 'absolute' || cs.position === 'fixed') return;
      // La poignée des Calques est poussée à droite (margin-left: auto) : cette marge est justement l'espace LIBRE, pas une largeur prise.
      autres += el.getBoundingClientRect().width + (el.id === 'resize-far-right' ? 6 : parseFloat(cs.marginLeft) || 0) + (parseFloat(cs.marginRight) || 0);
    });
    var sc = getComputedStyle(st), ac = getComputedStyle(area);
    var larg = ar.width - (parseFloat(ac.paddingLeft) || 0) - (parseFloat(ac.paddingRight) || 0) - autres - (parseFloat(sc.paddingLeft) || 0) - (parseFloat(sc.paddingRight) || 0) - 14;
    if (window.TMZone) larg -= TMZone.placePouces();   // point 565 : pouces à droite de la carte
    // Point 264 : la zone rapide (js/zone-rapide.js) garde sa largeur minimale à droite de la carte (voir calculer).
    var zone = window.TMZone ? larg - TMZone.PLACE : larg;
    if (deux) { larg = (larg - 14) / 2; zone = (zone - 14) / 2; }
    var bas = Math.min(window.innerHeight, ar.bottom > ar.top + 100 ? ar.bottom : window.innerHeight);
    var haut = bas - Math.max(ar.top, st.getBoundingClientRect().top) - (parseFloat(sc.paddingTop) || 0) - (parseFloat(sc.paddingBottom) || 0) - 8;
    var vb = document.getElementById('opt-valider'); if (vb && !vb.classList.contains('cache')) haut -= vb.offsetHeight + 10;   // point 247 : bouton sous la carte
    return { l: larg, h: haut, zone: zone };
  }
  function calculer() {
    if (!actif() || enCours) return false;
    var w = document.getElementById('canvas-main-wrap'), st = document.getElementById('canvas-stage') || (w && w.parentNode);
    var ecran = document.getElementById('start-screen');
    if (!w || !st || (ecran && ecran.style.display !== 'none')) return false;
    enCours = true;
    try {
      st.scrollTop = 0;
      var e = espaceLibre(st);   // mesuré AVANT de toucher au zoom (les panneaux gardent leur largeur)
      if (!e || !(e.l > 50) || !(e.h > 50)) return false;
      var avant = w.style.zoom;
      w.style.zoom = '1';
      var r1 = w.getBoundingClientRect();
      if (!(r1.width > 20) || !(r1.height > 20)) { w.style.zoom = avant; return false; }
      var z = Math.min(e.l / r1.width, e.h / r1.height);
      // Point 264 : la carte cède la place de la zone rapide quand cela lui coûte peu (15 % de sa taille au plus).
      var zz = Math.min(z, e.zone / r1.width); if (zz >= z * 0.85) z = zz;
      z = Math.max(0.3, Math.min(2, Math.floor(z * 100) / 100));
      w.style.zoom = String(z);
      _syncZoomSlider();
      if (window.TMOptim) TMOptim.ajusterOriginal();
      if (window.TMZone) TMZone.suivreCarte();
      if (window._saveLayoutFn) window._saveLayoutFn();
      return true;
    } catch (e) { console.warn('[TM]', e); return false; }
    finally { enCours = false; }
  }
  function plusTard() { if (!actif() || prevu) return; prevu = requestAnimationFrame(function () { prevu = 0; calculer(); }); }
  function init() {
    var b = document.getElementById('zoom-auto');
    if (b) { b.addEventListener('mousedown', function (e) { e.stopPropagation(); }); b.onclick = function () { regler(!actif()); }; }
    majBouton();
    window.addEventListener('resize', plusTard);
    var ar = document.getElementById('canvas-area');
    if (ar && window.ResizeObserver) {
      var t0 = ''; new window.ResizeObserver(function () { var k = ar.clientWidth + 'x' + ar.clientHeight; if (k !== t0) { t0 = k; plusTard(); } }).observe(ar);
      // Point 118 : un panneau de droite (Calques, Écriture / Équilibrage, Analyse…) élargi, ouvert ou fermé : la carte suit.
      var largeurs = new WeakMap();
      var ro = new window.ResizeObserver(function (lst) {
        var bouge = false;
        lst.forEach(function (en) { var el = en.target, k = Math.round(el.getBoundingClientRect().width); if (largeurs.get(el) !== k) { largeurs.set(el, k); bouge = true; } });
        if (bouge) plusTard();
      });
      var suivre = function () { Array.prototype.forEach.call(ar.children, function (el) { if (el.id !== 'canvas-stage' && !el._tmZoomSuivi) { el._tmZoomSuivi = true; ro.observe(el); } }); };
      suivre();
      if (window.MutationObserver) new window.MutationObserver(function () { suivre(); plusTard(); }).observe(ar, { childList: true, attributes: true, subtree: false, attributeFilter: ['class', 'style', 'hidden'] });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  return { actif: actif, regler: regler, calculer: calculer, plusTard: plusTard };
})();
window.TMZoomAuto = TMZoomAuto;

function applyZoomSlider(val) {
  // Point 95 : la personne règle le zoom elle-même : le zoom « Auto » se coupe.
  if (TMZoomAuto.actif()) TMZoomAuto.regler(false);
  var pct = parseInt(val, 10);
  document.getElementById("zoom-label").textContent = pct + "%";
  var canvasWrap = document.getElementById("canvas-main-wrap");
  if (canvasWrap) canvasWrap.style.zoom = (pct / 100).toFixed(2);
  if (window._saveLayoutFn) window._saveLayoutFn();
}

function _syncZoomSlider() {
  var canvasWrap = document.getElementById("canvas-main-wrap");
  if (!canvasWrap) return;
  var zoom = parseFloat(canvasWrap.style.zoom) || 1;
  var pct = Math.round(zoom * 100);
  var slider = document.getElementById("zoom-slider");
  var label  = document.getElementById("zoom-label");
  if (slider) slider.value = Math.max(30, Math.min(200, pct));
  if (label)  label.textContent = pct + "%";
}

// Point 91 (habillage 6) : « Comparer avec… » (image posée à 50 % d'opacité sur la carte) est retiré du site : bouton
// et code. Le calque « Référence » de l'import (_isReference) n'en dépend pas et reste.

// ============================================================
// INIT SETTINGS AU DÉMARRAGE
// ============================================================
(function initSettings() {
  // Point 224 (16 décembre) : le filigrane des raccourcis est retiré (la liste reste dans ⚙️ Paramètres → Aide).
  // Point 23 : brancher le bouton settings ici (openSettings est défini dans ce bloc)
  var settingsBtn = document.getElementById('settings-btn');
  if (settingsBtn) settingsBtn.addEventListener('click', function() { openSettings(); });
  // Appliquer langue après que tout le DOM/JS soit chargé
  // (appelé depuis init() après resetProject)
})();
