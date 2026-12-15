"use strict";
// ============================================================
// STÉGANOGRAPHIE (lecture/écriture dans les pixels)
// ============================================================
function array2string(arr, aPos, len) {
  var str = "", pos = aPos;
  do {
    var n = 0;
    for (var j = 0; j < 8; j++) {
      if (pos % 4 === 3) pos++;
      if (arr[pos] > 127) n |= 1 << j;
      pos++;
    }
    if (!n) break;
    str += String.fromCharCode(n);
  } while (str.length !== len);
  return {str: str, pos: pos};
}

function string2array(str, arr, aPos, zeroTerminate) {
  var pos = aPos;
  for (var i = 0; i < str.length; i++) {
    for (var j = 0; j < 8; j++) {
      if (pos % 4 === 3) pos++;
      arr[pos] = (str.charCodeAt(i) & (1 << j)) ? 0xff : 0;
      pos++;
    }
  }
  if (pos % 4 === 3) pos++;
  if (zeroTerminate) {
    for (var jj = 0; jj < 8; jj++) {
      if (pos % 4 === 3) pos++;
      arr[pos] = 0; pos++;
    }
  }
  return pos;
}

// ============================================================
// UTILITAIRES URL
// ============================================================
function getParameterByName(name, url) {
  url = url || window.location.href;
  name = name.replace(/[\[\]]/g, "\\$&");
  var regex   = new RegExp("[?&]" + name + "(=([^&#]*)|&|#|$)");
  var results = regex.exec(url);
  if (!results) return null;
  if (!results[2]) return "";
  return decodeURIComponent(results[2].replace(/\+/g, " "));
}

// ============================================================
// ZOOM AUTO CANVAS (format horizontal)
// ============================================================
// Audit E2 : zoom de départ ajusté à la fenêtre : le bas de la carte (texte d'ambiance) n'est plus coupé.
function zoomAjuste(wrap, maxi) {
  // La largeur de la carte dépend aussi de la fenêtre (règles CSS) : on essaie des zooms de plus en plus petits
  // jusqu'à ce que le bas de la carte tienne dans la fenêtre.
  try {
    var z = maxi;
    for (var i = 0; i < 25; i++) {
      wrap.style.zoom = String(z);
      var r = wrap.getBoundingClientRect();
      if (!(r.height > 50) || r.bottom <= window.innerHeight - 8 || z <= 0.45) break;
      z = Math.round((z - 0.03) * 100) / 100;
    }
    return String(z);
  } catch (e) { return String(maxi); }
}
function applyCanvasZoom() {
  var baseLayer = aLayers["dragdropdiv0"];
  var isHoriz = baseLayer && (baseLayer.width > baseLayer.height);
  var canvasWrap = document.getElementById('canvas-main-wrap');
  // Ne pas écraser un zoom déjà positionné par restoreLayout
  var currentZoom = canvasWrap ? (parseFloat(canvasWrap.style.zoom) || 0) : 0;
  if (canvasWrap && !currentZoom) {
    var zMax = isHoriz ? 0.72 : 1.02, zMis = canvasWrap.style.zoom = zoomAjuste(canvasWrap, zMax);
    // La carte finit de se dessiner un peu plus tard : on réajuste tant que personne n'a touché au zoom.
    [300, 1000].forEach(function (ms) { setTimeout(function () {
      if (canvasWrap.style.zoom !== zMis) return;
      zMis = canvasWrap.style.zoom = zoomAjuste(canvasWrap, Number(zMis)); _syncZoomSlider();
    }, ms); });
  }
  _syncZoomSlider();
}

// ============================================================
// LISTE TEMPLATES FILTRÉE SELON FORMAT
// ============================================================
var ALL_TEMPLATES = [
  {name:"green_normal",      get label(){ return t('tpl_list').green_normal; },      horiz:false},
  {name:"green_small_bottom",get label(){ return t('tpl_list').green_small_bottom; }, horiz:false},
  {name:"green_big_bottom",  get label(){ return t('tpl_list').green_big_bottom; },   horiz:false},
  {name:"green_xl_text",     get label(){ return t('tpl_list').green_xl_text; },      horiz:false},
  {name:"green_xl_art",      get label(){ return t('tpl_list').green_xl_art; },       horiz:false},
  {name:"blue_normal",       get label(){ return t('tpl_list').blue_normal; },        horiz:false},
  {name:"blue_big_bottom",   get label(){ return t('tpl_list').blue_big_bottom; },    horiz:false},
  {name:"blue_mid_top",      get label(){ return t('tpl_list').blue_mid_top; },       horiz:false},
  {name:"blue_big_top",      get label(){ return t('tpl_list').blue_big_top; },       horiz:false},
  {name:"blue_xl_top",       get label(){ return t('tpl_list').blue_xl_top; },        horiz:false},
  {name:"blue_xl_art",       get label(){ return t('tpl_list').blue_xl_art; },        horiz:false},
  {name:"red_normal",        get label(){ return t('tpl_list').red_normal; },         horiz:false},
  {name:"red_small_bottom",  get label(){ return t('tpl_list').red_small_bottom; },   horiz:false},
  {name:"red_xl_text",       get label(){ return t('tpl_list').red_xl_text; },        horiz:false},
  {name:"red_xl_art",        get label(){ return t('tpl_list').red_xl_art; },         horiz:false},
  {name:"prelude",           get label(){ return t('tpl_list').prelude; },            horiz:true},
  {name:"prelude_effet",     get label(){ return t('tpl_list').prelude_effet; },      horiz:true},
  {name:"prelude_action",    get label(){ return t('tpl_list').prelude_action; },     horiz:true},
  {name:"prelude_double",    get label(){ return t('tpl_list').prelude_double; },     horiz:true},
  {name:"corporation",       get label(){ return t('tpl_list').corporation; },        horiz:true},
  {name:"corporation_action",get label(){ return t('tpl_list').corporation_action; }, horiz:true},
  {name:"corporation_double",get label(){ return t('tpl_list').corporation_double; }, horiz:true}
];

function updateTemplateList() {
  var stpl = document.getElementById("stpl");
  if (!stpl) return;
  var baseLayer = aLayers["dragdropdiv0"];
  var isHoriz = baseLayer && (baseLayer.width > baseLayer.height);

  // Point 21 : masquer la section entière pour les cartes horizontales
  var stplSection = stpl.closest ? stpl.closest('.sb-sec') : stpl.parentNode;
  // Lot B, point 61 : cartes horizontales : la liste montre les variantes de la même famille (Prélude ou Corporation).
  var fam = isHoriz && window.TMErgo ? (/^corporation/.test(TMErgo.templateName()) ? "corporation" : "prelude") : null;
  if (stplSection) stplSection.style.display = '';

  stpl.innerHTML = "";
  // Audit G1 : le cadenas du modèle, aussi dans la barre au-dessus de la carte.
  if (!isHoriz) {
    var vr = document.createElement("a"); vr.href = "#"; vr.className = "sb-item tpl-verrou";
    vr.textContent = "🔓 Modèle libre";
    vr.title = "Harmoniser peut changer de modèle (taille des zones). Clic : garder le modèle actuel.";
    vr.onclick = function () { if (window.TMErgo && TMErgo.basculerVerrouModele) TMErgo.basculerVerrouModele(); return false; };
    stpl.appendChild(vr);
    if (window.TMErgo && TMErgo.majVerrouModele) TMErgo.majVerrouModele();
  }
  for (var i = 0; i < ALL_TEMPLATES.length; i++) {
    var tpl = ALL_TEMPLATES[i];
    if (tpl.horiz !== isHoriz) continue;
    if (fam) {
      if (tpl.name.indexOf(fam) !== 0) continue;
      var ah = document.createElement("a");
      ah.href = "#"; ah.className = "sb-item" + (TMErgo.hzVariant && TMErgo.hzVariant() === tpl.name ? " on" : "");
      ah.textContent = tpl.label;
      (function(tname){ ah.onclick = function(){ TMErgo.hzSetVariant(tname); return false; }; })(tpl.name);
      stpl.appendChild(ah);
      continue;
    }
    var a = document.createElement("a");
    a.href = "#";
    a.className = "sb-item";
    a.textContent = tpl.label;
    (function(tname){ a.onclick = function(){ swapTemplate(tname); var b0 = aLayers.dragdropdiv0; if (b0) b0._tplManual = true; return false; }; })(tpl.name);
    stpl.appendChild(a);
  }
}

// ============================================================
// NOM DE FICHIER = CARD NAME
// ============================================================
function getCardName() {
  var layerDivs = document.getElementsByClassName("divRec");
  for (var i = 0; i < layerDivs.length; i++) {
    var lyr = aLayers[layerDivs[i].id];
    if (!lyr || lyr.type !== "text") continue;
    if (lyr.data && lyr.data !== "CARD NAME" && lyr.data !== "Card description" &&
        lyr.data !== "FAN MADE" && lyr.data.indexOf("Flavor") !== 0 &&
        lyr.data.indexOf("P R E L") !== 0 && lyr.data.indexOf("C O R P") !== 0 &&
        lyr.data.indexOf("E F F E") !== 0) continue;
    // Chercher le calque dont le label contient "CARD NAME" ou "Card Name"
  }
  // Parcourir à nouveau pour trouver le calque Card Name par son label dans le DOM
  for (var j = 0; j < layerDivs.length; j++) {
    var nameEl = layerDivs[j].querySelector("input[type=text]");
    if (!nameEl) continue;
    var label = nameEl.value || "";
    if (label.toLowerCase().indexOf("card name") !== -1 || label.indexOf("CARD NAME") !== -1) {
      var lyr2 = aLayers[layerDivs[j].id];
      if (lyr2 && lyr2.data && lyr2.data !== "CARD NAME") return lyr2.data;
    }
  }
  // Fallback : chercher le calque texte dont data contient "CARD NAME" puis utiliser son contenu actuel
  for (var k = 0; k < layerDivs.length; k++) {
    var lyrk = aLayers[layerDivs[k].id];
    if (!lyrk || lyrk.type !== "text") continue;
    if (lyrk.data === "CARD NAME") return "cardMaker";
    // S'il y a un layer avec data non-générique et font Prototype, c'est probablement le nom
  }
  return "cardMaker";
}

function getCardFileName() {
  // Chercher le calque dont le label DOM contient "CARD" ou le data a été modifié depuis "CARD NAME"
  var layerDivs = document.getElementsByClassName("divRec");
  for (var i = 0; i < layerDivs.length; i++) {
    var lyrk = aLayers[layerDivs[i].id];
    if (!lyrk || lyrk.type !== "text") continue;
    var nameEl = layerDivs[i].querySelector("input[type=text]");
    var label = nameEl ? nameEl.value : "";
    // Le calque Card Name a le label "Text:CARD NAME" ou similaire
    if ((label.indexOf("CARD NAME") !== -1 || label.indexOf("Card Name") !== -1) && lyrk.data) {
      return lyrk.data.trim().replace(/[^a-zA-Z0-9_\-\. ]/g, "").trim() || "cardMaker";
    }
  }
  return "cardMaker";
}

// ============================================================
// AJUSTEMENT POSITION FILIGRANE RACCOURCIS (Point 17)
// ============================================================
function _adjustShortcutsWatermark() {
  var wm = document.getElementById('shortcuts-watermark');
  if (!wm || wm.classList.contains('hidden')) return;
  var layerPanel = document.getElementById('layer-panel');
  if (!layerPanel) return;
  var lpRect = layerPanel.getBoundingClientRect();
  var wmRect = wm.getBoundingClientRect();
  var isHoriz = aLayers['dragdropdiv0'] && (aLayers['dragdropdiv0'].width > aLayers['dragdropdiv0'].height);
  // Si espace insuffisant à droite ou carte horizontale → passer en bas
  if (lpRect.right + wmRect.width + 20 > window.innerWidth || isHoriz) {
    wm.style.right = '';
    wm.style.top = '';
    wm.style.transform = '';
    wm.style.bottom = '12px';
    wm.style.left = '50%';
    wm.style.position = 'fixed';
    wm.style.transform = 'translateX(-50%)';
    wm.style.flexDirection = 'row';
    wm.style.flexWrap = 'wrap';
    wm.style.justifyContent = 'center';
  } else {
    wm.style.right = '56px';
    wm.style.top = '50%';
    wm.style.bottom = '';
    wm.style.left = '';
    wm.style.transform = 'translateY(-50%)';
    wm.style.flexDirection = 'column';
    wm.style.flexWrap = '';
    wm.style.justifyContent = '';
  }
}

// ============================================================
// RESIZE SIDEBARS (séparateurs glissables)
// ============================================================
function initResizeHandles() {
  function makeDragger(el, onDrag, onStart) {
    if (!el) return;
    var dragging = false;
    el.addEventListener("mousedown", function(e) {
      dragging = true; e.preventDefault();
      el.classList.add("dragging");
      if (onStart) onStart(e.clientX);
    });
    document.addEventListener("mousemove", function(e) { if (dragging) onDrag(e.clientX); });
    document.addEventListener("mouseup", function() {
      dragging = false;
      el.classList.remove("dragging");
    });
  }

  // Poignée sur toute la hauteur du bord droit de la sidebar gauche
  // Positionner dynamiquement après le chargement
  function updateSidebarHandle() {
    var handle = document.getElementById("sidebar-resize-handle");
    if (!handle) return;
    var sidebarW = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sidebar')) || 500;
    handle.style.left = (sidebarW - 3) + "px";
  }
  updateSidebarHandle();

  // Clé localStorage selon l'orientation courante
  function _layoutKey() {
    var base = aLayers && aLayers["dragdropdiv0"];
    return (base && base.width > base.height) ? "tm_layout_horiz" : "tm_layout_vert";
  }
  // Sauvegarder les 3 valeurs de layout
  function _saveLayout() {
    var canvasWrap = document.getElementById('canvas-main-wrap');
    var layerPanel = document.getElementById('layer-panel');
    var sidebarW = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sidebar')) || 500;
    var canvasZoom = canvasWrap ? (parseFloat(canvasWrap.style.zoom) || 1) : 1;
    var layerW = layerPanel ? (parseFloat(layerPanel.style.width) || 0) : 0;
    localStorage.setItem(_layoutKey(), JSON.stringify({sidebarW: sidebarW, canvasZoom: canvasZoom, layerW: layerW}));
  }
  // Restaurer le layout selon l'orientation
  function restoreLayout() {
    var key = _layoutKey();
    var saved = localStorage.getItem(key);
    if (!saved) return;
    try {
      var d = JSON.parse(saved);
      if (d.sidebarW) {
        document.documentElement.style.setProperty("--sidebar", d.sidebarW + "px");
        var h = document.getElementById("sidebar-resize-handle");
        if (h) h.style.left = (d.sidebarW - 3) + "px";
      }
      if (d.canvasZoom) {
        var canvasWrap = document.getElementById('canvas-main-wrap');
        if (canvasWrap) canvasWrap.style.zoom = d.canvasZoom;
        _syncZoomSlider();
      }
      if (d.layerW && d.layerW > 0) {
        var lp = document.getElementById('layer-panel');
        if (lp) { lp.style.minWidth = d.layerW + "px"; lp.style.maxWidth = d.layerW + "px"; lp.style.width = d.layerW + "px"; }
      }
    } catch(e) {}
  }
  // Exposer restoreLayout globalement pour l'appeler après startTemplate
  window._restoreLayout = restoreLayout;
  window._saveLayoutFn = _saveLayout;

  var sidebarHandle = document.getElementById("sidebar-resize-handle");
  makeDragger(sidebarHandle, function(x) {
    var newW = Math.max(200, Math.min(700, x));
    document.documentElement.style.setProperty("--sidebar", newW + "px");
    var h = document.getElementById("sidebar-resize-handle");
    if (h) h.style.left = (newW - 3) + "px";
    _saveLayout();
  });

  // Dragger gauche (entre bord gauche de main-content et canvas) : redimensionne le canvas en modifiant la marge
  makeDragger(document.getElementById("resize-left"), function(x) {
    var sidebarW = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sidebar')) || 500;
    var newPad = Math.max(0, Math.min(200, x - sidebarW));
    var mainContent = document.getElementById("main-content");
    if (mainContent) mainContent.style.paddingLeft = newPad + "px";
  });

  // Dragger far-right (à droite du panneau calques) : réduit le panneau calques par la droite
  makeDragger(document.getElementById("resize-far-right"), function(x) {
    var layerPanel = document.getElementById("layer-panel");
    if (!layerPanel) return;
    var lpRect = layerPanel.getBoundingClientRect();
    var newW = Math.max(180, Math.min(500, x - lpRect.left));
    layerPanel.style.minWidth = newW + "px";
    layerPanel.style.maxWidth = newW + "px";
    layerPanel.style.width    = newW + "px";
    _adjustShortcutsWatermark();
    _saveLayout();
  });
}
