"use strict";
// ============================================================
// DRAG & DROP SUR LE CANVAS
// FIX PRINCIPAL : mouseup sur document, pas sur elem
// ============================================================
var layerToDrag  = null;
var layerToDragId = null;
var dragOffsetX  = 0;
var dragOffsetY  = 0;
var keyFocusLayer = null;
var groupSelection = []; // liste des layerId dans le groupe courant (Point 16)
var resizeHandle = null; // coin de redimensionnement actif: 'nw','ne','sw','se'
var resizeStartX = 0;
var resizeStartY = 0;
var resizeStartW = 0;
var resizeStartH = 0;
var resizeStartLayerX = 0;
var resizeStartLayerY = 0;
var HANDLE_SIZE = 10; // taille des poignées en pixels canvas
var resizeStartFrame = null; // encadré d'un texte au début du redimensionnement
var _sbDragIdx = null; // index du bloc en cours de drag depuis la sidebar
var _sbDragType = null; // type de drag depuis sidebar ('production','effect')

// Drop depuis sidebar sur le canvas
(function() {
  var canvas = document.getElementById("cmcanvas");
  canvas.addEventListener("dragover", function(e) {
    if (_sbDragIdx === null && _sbDragType === null) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    if (window.TMErgo && TMErgo.dragHover && _sbDragIdx !== null) {
      var rect0 = canvas.getBoundingClientRect();
      TMErgo.dragHover(Math.round((e.clientX - rect0.left) * canvas.width / rect0.width), Math.round((e.clientY - rect0.top) * canvas.height / rect0.height), _sbDragIdx);
    }
  }, false);
  canvas.addEventListener("drop", function(e) {
    e.preventDefault();
    var rect = canvas.getBoundingClientRect();
    var scaleX = canvas.width  / rect.width;
    var scaleY = canvas.height / rect.height;
    var dropX = Math.round((e.clientX - rect.left) * scaleX);
    var dropY = Math.round((e.clientY - rect.top)  * scaleY);

    if (_sbDragIdx !== null) {
      // Ajouter le bloc à la position du drop (centré sur le curseur)
      if (window.TMErgo) { TMErgo.dropping = true; TMErgo.dropXY = { x: dropX, y: dropY }; }
      var newLayer = addBlock(_sbDragIdx);
      if (window.TMErgo) { TMErgo.dropping = false; TMErgo.dropXY = null; }
      if (newLayer) {
        // Centrer l'élément sur le point de drop
        var halfW = Math.round((newLayer.width  || 0) / 2);
        var halfH = Math.round((newLayer.height || 0) / 2);
        newLayer.x = dropX - halfW;
        newLayer.y = dropY - halfH;
        if (window.TMErgo) TMErgo.afterDrop(layerIdOf(newLayer), newLayer, dropX, dropY);
        // Mettre à jour les champs si le panneau est ouvert
        var ixEl = document.getElementById("inputx"); if (ixEl) ixEl.value = newLayer.x;
        var iyEl = document.getElementById("inputy"); if (iyEl) iyEl.value = newLayer.y;
        drawProject();
        saveToHistory();
      }
      _sbDragIdx = null;
    } else if (_sbDragType !== null) {
      var newLayer2 = null;
      if (window.TMErgo) TMErgo.dropping = true;
      if (_sbDragType === "production") newLayer2 = addProduction();
      else if (_sbDragType === "effect") newLayer2 = addEffectBox();
      if (newLayer2) {
        var halfW2 = Math.round((newLayer2.width  || 0) / 2);
        var halfH2 = Math.round((newLayer2.height || 0) / 2);
        newLayer2.x = dropX - halfW2;
        newLayer2.y = dropY - halfH2;
        if (window.TMErgo) { TMErgo.dropping = false; TMErgo.afterDropBox(layerIdOf(newLayer2), newLayer2, dropX, dropY); }
        var ixEl2 = document.getElementById("inputx"); if (ixEl2) ixEl2.value = newLayer2.x;
        var iyEl2 = document.getElementById("inputy"); if (iyEl2) iyEl2.value = newLayer2.y;
        drawProject();
        saveToHistory();
      }
      _sbDragType = null;
    }
  }, false);
  // Session 7, point 232 : la barre ◀ n ▶ de l'icône sélectionnée flotte au-dessus de la carte. La survoler pendant un
  // glisser déclenchait « dragleave » : l'élément glissé était oublié et le dépôt suivant ignoré (l'icône revenait à gauche).
  // On ne l'oublie plus qu'à la fin du glisser, et les barres flottantes laissent passer la souris pendant ce temps.
  canvas.addEventListener("dragleave", function() {
    if (window.TMErgo && TMErgo.hover) { TMErgo.hover = null; drawProject(); }
  }, false);
  // Point 85 : un curseur (ou un champ) du panneau de réglages d'un calque bouge seul : la ligne du calque ne se glisse pas avec.
  var _noDragRow = null;
  document.addEventListener("mousedown", function(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (!t.closest("input, select, textarea, button")) return;
    var row = t.closest(".divRec"); if (!row || !row.draggable) return;
    row.draggable = false; _noDragRow = row;
  }, true);
  document.addEventListener("mouseup", function() { if (_noDragRow) { _noDragRow.draggable = true; _noDragRow = null; } }, true);
  document.addEventListener("dragstart", function(e) {
    var t = e.target;
    if (t && t.nodeType === 1 && t.matches && t.matches("input[type=range]")) { e.preventDefault(); return; }
    document.body.classList.add("sb-dragging");
  }, true);
  document.addEventListener("dragend", function() {
    document.body.classList.remove("sb-dragging");
    _sbDragIdx = null; _sbDragType = null;
    if (window.TMErgo && TMErgo.hover) { TMErgo.hover = null; drawProject(); }
  }, true);

  // Session 7, point 236 : la « Boîte effet » est une vignette dans Divers (aperçu dessiné comme sur la carte).
  var host = document.getElementById("misc");
  if (host && !document.getElementById("sb-effect-btn")) {
    var a = document.createElement("a"); a.href = "#"; a.id = "sb-effect-btn"; a.className = "sb-icon"; a.draggable = true;
    a.title = "Boîte effet : fond gris dégradé des cartes à effet";
    var cv = document.createElement("canvas"); cv.width = 76; cv.height = 76; cv.style.cssText = "width:38px;height:38px;border-radius:3px;";
    drawEffect(cv.getContext("2d"), { x: 4, y: 16, width: 68, height: 44 });
    var lbl = document.createElement("span"); lbl.innerText = "Boîte effet";
    a.appendChild(cv); a.appendChild(lbl);
    a.addEventListener("click", function(e) { e.preventDefault(); addEffectBox(); });
    a.addEventListener("dragstart", function(e) {
      e.dataTransfer.setData("text/plain", "effect");
      e.dataTransfer.effectAllowed = "copy";
      _sbDragType = "effect";
    });
    // À la fin de Divers, une fois les icônes du catalogue rangées.
    host.appendChild(a);
    window.addEventListener("load", function () { setTimeout(function () { host.appendChild(a); }, 50); });
  }
})();

function getMousePos(event) {
  var c    = document.getElementById("cmcanvas");
  var rect = c.getBoundingClientRect();
  // Tenir compte de l'échelle d'affichage CSS vs taille réelle du canvas
  var scaleX = c.width  / rect.width;
  var scaleY = c.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top)  * scaleY
  };
}

function getLayerDisplayRect(layer) {
  // Retourne {sx, sy, sw, sh} comme dans drawProject pour le contour de sélection
  var sx = Number(layer.x) || 0;
  var sy = Number(layer.y) || 0;
  var sw = Number(layer.width) || 0;
  var sh = Number(layer.height) || 0;
  if (layer.type === "text") {
    var tb = window.TMErgo ? TMErgo.frameRect(layer) : null;
    if (tb) { sx = tb.x; sy = tb.y; sw = tb.w; sh = tb.h; }
    else {
      if (layer.justify === "center") sx = sx - sw / 2;
      else if (layer.justify === "right") sx = sx - sw;
      sy = sy - sh;
    }
  }
  return {sx:sx-4, sy:sy-4, sw:sw+8, sh:sh+8};
}

// ---------- Session 3, point 100 : redimensionner plusieurs éléments sélectionnés ensemble ----------
var groupResize = null;
function groupActive() { var g = document.getElementById("groupmode"); return !!(g && g.checked && groupSelection.length > 1); }
function groupMembers() { return groupSelection.map(function (id) { return aLayers[id]; }).filter(function (l) { return l && !l.locked && l.type !== "base"; }); }
function groupBBox() {
  var m = groupMembers(); if (m.length < 2) return null;
  var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  m.forEach(function (l) { var r = getLayerDisplayRect(l); x0 = Math.min(x0, r.sx); y0 = Math.min(y0, r.sy); x1 = Math.max(x1, r.sx + r.sw); y1 = Math.max(y1, r.sy + r.sh); });
  return { x: x0 - 6, y: y0 - 6, w: x1 - x0 + 12, h: y1 - y0 + 12 };
}
function groupHandleAt(mx, my) {
  if (!groupActive()) return null;
  var b = groupBBox(); if (!b) return null;
  var hs = HANDLE_SIZE + 4, c = { nw: [b.x, b.y], ne: [b.x + b.w - hs, b.y], sw: [b.x, b.y + b.h - hs], se: [b.x + b.w - hs, b.y + b.h - hs] };
  for (var h in c) if (mx >= c[h][0] - 3 && mx <= c[h][0] + hs + 3 && my >= c[h][1] - 3 && my <= c[h][1] + hs + 3) return { h: h, b: b };
  return null;
}
function drawGroupBox(ctx) {
  var b = groupBBox(); if (!b) return;
  ctx.save(); ctx.strokeStyle = "#44aaff"; ctx.lineWidth = 2; ctx.setLineDash([10, 5]); ctx.strokeRect(b.x, b.y, b.w, b.h); ctx.setLineDash([]);
  var hs = HANDLE_SIZE + 4; ctx.fillStyle = "#44aaff"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5;
  [[b.x, b.y], [b.x + b.w - hs, b.y], [b.x, b.y + b.h - hs], [b.x + b.w - hs, b.y + b.h - hs]].forEach(function (p) { ctx.fillRect(p[0], p[1], hs, hs); ctx.strokeRect(p[0], p[1], hs, hs); });
  ctx.restore();
}
function startGroupResize(hit, mouse) {
  var b = hit.b, ax = hit.h.indexOf("w") >= 0 ? b.x + b.w : b.x, ay = hit.h.indexOf("n") >= 0 ? b.y + b.h : b.y;
  groupResize = { h: hit.h, b: b, ax: ax, ay: ay, mx: mouse.x, my: mouse.y,
    snap: groupMembers().map(function (l) { return { l: l, x: Number(l.x) || 0, y: Number(l.y) || 0, w: Number(l.width) || 0, h: Number(l.height) || 0, H: l._H, len: l.len }; }) };
}
function applyGroupResize(mouse) {
  var g = groupResize; if (!g) return;
  var sx = g.h.indexOf("w") >= 0 ? -1 : 1, sy = g.h.indexOf("n") >= 0 ? -1 : 1;
  var nw = g.b.w + sx * (mouse.x - g.mx), nh = g.b.h + sy * (mouse.y - g.my);
  var k = Math.max(0.2, Math.min(4, (nw / g.b.w + nh / g.b.h) / 2));
  var libre = window.TMErgo && TMErgo.magnetOff && TMErgo.magnetOff();   // point 259 : aimant coupé, chacun change de taille à sa place
  g.snap.forEach(function (s) {
    var l = s.l;
    if (!libre && l.type === "block" && l._sm && l._sm.g) return;   // icône d'une boîte de production : la boîte la replace
    if (l.type === "text") {
      l.x = Math.round(g.ax + (s.x - g.ax) * k); l.y = Math.round(g.ay + (s.y - g.ay) * k);
      return;
    }
    if (l.type === "line") { l.x = Math.round(g.ax + (s.x - g.ax) * k); l.y = Math.round(g.ay + (s.y - g.ay) * k); l.len = Math.round((s.len || 0) * k); return; }
    // Coin haut-gauche et taille mis à l'échelle autour du coin fixe.
    l.x = Math.round(g.ax + (s.x - g.ax) * k); l.y = Math.round(g.ay + (s.y - g.ay) * k);
    l.width = Math.max(4, Math.round(s.w * k)); l.height = Math.max(4, Math.round(s.h * k));
    if (l.type === "production" && s.H && !libre) { l._H = Math.max(10, Math.round(s.H * k)); l._manual = true; l._auto = false; try { TMErgo.arrangeProd(l); } catch (e) { console.warn("[TM]", e); } }
    if (l.type === "block") { l._auto = false; l._man = true; }
  });
  try { TMErgo.followAsterisks(); } catch (e) { console.warn("[TM]", e); }
}
function endGroupResize() {
  if (!groupResize) return false;
  groupResize.snap.forEach(function (s) {
    var l = s.l; if (l.type !== "block" || !window.TMErgo) return;
    // Nouvelle taille de base de l'icône (comme un redimensionnement à la main).
    // Taille de base officielle gardée : « Harmoniser » remet les tailles officielles (règle 46).
    l._gW = l.width; l._gH = l.height;
  });
  groupResize = null;
  try { TMErgo.refreshTexts(); } catch (e) { console.warn("[TM]", e); }
  drawProject(); autoSaveImmediately(); saveToHistory();
  document.getElementById("cmcanvas").classList.remove("dragging");
  return true;
}
// Point 659 : le prérequis n'a qu'une poignée, au milieu de son bord droit : elle règle la largeur, la hauteur est fixe.
function poigneeLargeur(layer) { return [Number(layer.x) + Number(layer.width), Number(layer.y) + Number(layer.height) / 2]; }
function getResizeHandle(layer, mx, my) {
  if (layer.type === "line" || layer.type === "base") return null;
  if (layer._verrou) return null;   // point 738
  if (layer.type === "text" && !(window.TMErgo && TMErgo.textHasHandles(layer))) return null;
  // No Requirement : pas de redimensionnement
  if (layer.type === "block" && blockList[layer.iNum] && blockList[layer.iNum].src === "normal") return null;
  var r = getLayerDisplayRect(layer), vis = window.TMErgo && TMErgo.imageVisible ? TMErgo.imageVisible(layer) : null;
  if (vis) r = { sx: vis.x - 4, sy: vis.y - 4, sw: vis.w + 8, sh: vis.h + 8 };   // point 739 : poignées aux coins de la partie visible
  // Point 24 (13 décembre) : la poignée se saisit dans une zone bien plus grande que le carré dessiné
  // (centre du carré dessiné ± HANDLE_GRAB), le coin le plus proche l'emporte.
  var hc = HANDLE_SIZE / 2 - 4;
  var corners = { nw: [r.sx + hc, r.sy + hc], ne: [r.sx + r.sw - hc, r.sy + hc], sw: [r.sx + hc, r.sy + r.sh - hc], se: [r.sx + r.sw - hc, r.sy + r.sh - hc] };
  if (window.TMErgo && TMErgo.estPrerequis && TMErgo.estPrerequis(layer)) corners = { e: poigneeLargeur(layer) };   // point 659
  var g = Math.min(HANDLE_GRAB, Math.max(HANDLE_SIZE, Math.min(r.sw, r.sh) / 3)), best = null, bd = 1e9;
  for (var h in corners) {
    var dx = Math.abs(mx - corners[h][0]), dy = Math.abs(my - corners[h][1]);
    if (dx <= g && dy <= g && dx + dy < bd) { bd = dx + dy; best = h; }
  }
  return best;
}
var HANDLE_GRAB = 18;   // demi-côté de la zone de prise d'une poignée, en pixels de la carte
// Point 24 : poignée survolée (sans bouton enfoncé) = elle s'éclaire, pour montrer qu'un clic la saisira.
var hoverHandle = null;
function updateHoverHandle(event) {
  if (layerToDrag !== null || event.buttons) return;
  var sel = selectedLayerId ? aLayers[selectedLayerId] : null, h = null;
  // Point 201 (habillage 16) : le texte d'ambiance (verrouillé dans les modèles) a quand même ses poignées de cadre.
  var ambiance = sel && sel.locked && window.TMErgo && TMErgo.roles && TMErgo.roles().flavor === selectedLayerId;
  if (sel && (!sel.locked || ambiance || (window.TMErgo && TMErgo.estPrerequis && TMErgo.estPrerequis(sel)))) { var p = getMousePos(event); h = getResizeHandle(sel, p.x, p.y); }
  if (h !== hoverHandle) { hoverHandle = h; drawProject(); }
}

function dragStart(event) {
  if (event.ctrlKey) return;
  window._dragMoved = null;   // points 100 et 102 : distingue un vrai glisser d'un simple clic
  var mouse = getMousePos(event);

  // Poignée du cadre de groupe (plusieurs éléments sélectionnés) : tout se redimensionne ensemble (session 3, point 100).
  var gHit = groupHandleAt(mouse.x, mouse.y);
  if (gHit) { startGroupResize(gHit, mouse); document.getElementById("cmcanvas").classList.add("dragging"); return; }

  // Vérifier d'abord si on clique sur une poignée du calque sélectionné
  if (selectedLayerId && aLayers[selectedLayerId]) {
    var selLayer = aLayers[selectedLayerId];
    var handle = getResizeHandle(selLayer, mouse.x, mouse.y);
    if (handle) {
      resizeHandle = handle;
      resizeStartX = mouse.x;
      resizeStartY = mouse.y;
      resizeStartW = Number(selLayer.width);
      resizeStartH = Number(selLayer.height);
      resizeStartLayerX = Number(selLayer.x);
      resizeStartLayerY = Number(selLayer.y);
      resizeStartFrame = selLayer.type === "text" && window.TMErgo ? TMErgo.frameRect(selLayer) : null;
      if (resizeStartFrame) resizeStartFrame.asc = Number(selLayer.y) - TMErgo.textBounds(selLayer).y;
      layerToDrag = selLayer;
      layerToDragId = selectedLayerId;
      document.getElementById("cmcanvas").classList.add("dragging");
      return;
    }
  }

  var layerDivs = document.getElementsByClassName("divRec");

  // Point 7 : si mode groupe actif avec éléments groupés, vérifier si le clic est SUR un élément du groupe
  var groupChecked = document.getElementById("groupmode").checked;
  if (groupChecked && groupSelection.length > 0) {
    var clickOnGroup = false;
    for (var gi = layerDivs.length - 1; gi >= 0; gi--) {
      var gl = aLayers[layerDivs[gi].id];
      if (!gl) continue;
      if (groupSelection.indexOf(layerDivs[gi].id) !== -1 && clickIsWithinLayer(gl, mouse.x, mouse.y)) {
        clickOnGroup = true;
        break;
      }
    }
    if (!clickOnGroup) {
      // Clic en dehors du groupe : déplacer uniquement l'élément sous le curseur (hors groupe)
      for (var ni = layerDivs.length - 1; ni >= 0; ni--) {
        var nl = aLayers[layerDivs[ni].id];
        if (!nl || nl.locked) continue;
        if (clickIsWithinLayer(nl, mouse.x, mouse.y)) {
          // Point 249 : le groupe reste sélectionné et ne bouge pas. Un glisser déplace seulement cet élément ;
          // un simple clic (sans glisser) fait passer la sélection sur lui (voir dragEnd).
          window._clicHorsGroupe = layerDivs[ni].id; window._clicHorsGroupePos = mouse;
          layerToDrag = nl;
          layerToDragId = layerDivs[ni].id;
          dragOffsetX = nl.x - mouse.x;
          dragOffsetY = nl.y - mouse.y;
          document.getElementById("cmcanvas").classList.add("dragging");
          return;
        }
      }
      layerToDrag = null;
      layerToDragId = null;
      if (window.TMErgo) TMErgo.startLasso(mouse);
      return;
    }
  }

  for (var i = layerDivs.length - 1; i >= 0; i--) {
    var layer = aLayers[layerDivs[i].id];
    if (layer._verrou && window.TMErgo && clickIsWithinLayer(layer, mouse.x, mouse.y)) {   // point 738 : choisi, mais il ne se tire pas
      var vDiv = layerDivs[i].querySelector(".inside");
      if (vDiv && !layerDivs[i].classList.contains("selected")) vDiv.onclick.call(vDiv);
      layerToDrag = null; layerToDragId = null;
      TMErgo.clicVerrou(layerDivs[i].id, mouse); TMErgo.updateStepper(); drawProject();
      return;
    }
    if (layer.locked) continue;
    if (clickIsWithinLayer(layer, mouse.x, mouse.y)) {
      // Un texte posé par-dessus une icône de la case de prérequis ou un astérisque ne doit pas « voler » le clic
      // (sinon la petite barre d'options de l'icône disparaît aussitôt : session 2, point 4).
      if (layer.type === "text" && window.TMErgo) {
        var altId = TMErgo.iconAt(mouse.x, mouse.y);
        if (altId && document.getElementById(altId)) { layer = aLayers[altId]; for (var ai = 0; ai < layerDivs.length; ai++) if (layerDivs[ai].id === altId) { i = ai; break; } }
      }
      var insideDiv = layerDivs[i].querySelector(".inside");
      // Point 73 (14 décembre) : un clic sur la carte sélectionne toujours (avant, recliquer un élément déjà sélectionné le
      // désélectionnait, et sa barre ◀ n ▶ ne revenait qu'au clic suivant).
      if (insideDiv && !layerDivs[i].classList.contains("selected")) insideDiv.onclick.call(insideDiv);
      layerToDrag = layer;
      layerToDragId = layerDivs[i].id;
      // Astérisque attrapée : c'est son icône qui se déplace, l'astérisque reste collée à elle (session 2, point 9).
      var ownerId = window.TMErgo && TMErgo.astOwner ? TMErgo.astOwner(layerDivs[i].id) : null;
      if (ownerId && aLayers[ownerId] && !aLayers[ownerId].locked) { layerToDrag = aLayers[ownerId]; layerToDragId = ownerId; layer = layerToDrag; }
      dragOffsetX = layer.x - mouse.x;
      dragOffsetY = layer.y - mouse.y;
      document.getElementById("cmcanvas").classList.add("dragging");
      return;
    }
  }
  // Session 3, point 86 : le prix (verrouillé) se sélectionne quand même au clic, pour sa barre ◀ prix ▶.
  if (window.TMErgo) {
    var costId = TMErgo.roles().cost;
    if (costId && aLayers[costId] && clickIsWithinLayer(aLayers[costId], mouse.x, mouse.y)) {
      var cDiv = document.getElementById(costId), cIns = cDiv && cDiv.querySelector(".inside");
      if (cIns && !cDiv.classList.contains("selected")) cIns.onclick.call(cIns);
      layerToDrag = null; layerToDragId = null;
      setTimeout(function () { try { TMErgo.updateStepper(); drawProject(); } catch (e) { console.warn("[TM]", e); } }, 0);
      return;
    }
  }
  // Clic dans le vide : tout se désélectionne, et un glisser trace un cadre de sélection (lasso).
  layerToDrag = null;
  layerToDragId = null;
  if (window.TMErgo) TMErgo.startLasso(mouse);
}

function dragEnd(event) {
  if (endGroupResize()) return;
  // Point 249 : simple clic (sans glisser) sur un élément hors du groupe : la sélection passe sur lui.
  var _hors = window._clicHorsGroupe; window._clicHorsGroupe = null;
  if (_hors && layerToDrag !== null && !window._dragMoved && aLayers[_hors]) {
    layerToDrag = null; layerToDragId = null;
    document.getElementById("cmcanvas").classList.remove("dragging");
    if (window.TMErgo) { TMErgo.deselectAll(); TMErgo.selectId(_hors); }
    drawProject();
    return;
  }
  if (window.TMErgo && TMErgo.endLasso()) return;
  // Point 27 (13 décembre) : un groupe (lasso) déplacé reste tel quel au lâcher : rien ne se réarrange ni ne rapetisse.
  var gMove = layerToDrag !== null && !resizeHandle && document.getElementById("groupmode").checked && groupSelection.length > 1 && groupSelection.indexOf(layerToDragId) !== -1;
  if (gMove && window.TMErgo && TMErgo.afterGroupMove) { TMErgo.afterGroupMove(groupSelection.slice()); drawProject(); }
  else if (layerToDrag !== null && window.TMErgo) { TMErgo.afterMove(layerToDragId); drawProject(); }
  if (layerToDrag !== null) {
    autoSaveImmediately();
    saveToHistory();
  }
  layerToDrag = null;
  layerToDragId = null;
  resizeHandle = null;
  resizeStartFrame = null;
  if (window.TMErgo && TMErgo.endLinkDrag) TMErgo.endLinkDrag();
  document.getElementById("cmcanvas").classList.remove("dragging");
  // La barre d'options (◀ ▶, fond rouge) et le menu de l'astérisque réapparaissent dès qu'on relâche (session 2, point 4).
  if (window.TMErgo && TMErgo.updateStepper) { try { TMErgo.followAsterisks(); TMErgo.updateStepper(); drawProject(); } catch (e) { console.warn("[TM]", e); } }
}

function drag(event) {
  if (groupResize) { applyGroupResize(getMousePos(event)); drawProject(); return; }
  if (window.TMErgo && TMErgo.moveLasso(event)) return;
  if (layerToDrag === null) return;
  // Point 249 : élément hors du groupe : il ne bouge qu'au-delà de 4 pixels (un simple clic avec un léger tremblement le sélectionne).
  if (window._clicHorsGroupe && !window._dragMoved && window._clicHorsGroupePos) {
    var _m0 = getMousePos(event), _p0 = window._clicHorsGroupePos;
    if (Math.abs(_m0.x - _p0.x) <= 4 && Math.abs(_m0.y - _p0.y) <= 4) return;
  }
  // Audit G2 : position de départ, pour inverser deux icônes d'une rangée d'action / d'effet.
  if (window._dragMoved !== layerToDragId) window._dragDepart = { id: layerToDragId, x: layerToDrag.x, y: layerToDrag.y };
  window._dragMoved = layerToDragId;
  var mouse = getMousePos(event);

  // Mode redimensionnement par poignée
  if (resizeHandle) {
    var dx = mouse.x - resizeStartX;
    var dy = mouse.y - resizeStartY;
    var newW = resizeStartW, newH = resizeStartH;
    var newX = resizeStartLayerX, newY = resizeStartLayerY;
    var ratio = resizeStartH / resizeStartW;
    // Encadré de texte (session 2, point 1) : il délimite la zone d'écriture, le texte garde sa taille.
    if (layerToDrag.type === "text" && resizeStartFrame) {
      var f0 = resizeStartFrame, fx = f0.x, fy = f0.y, fw = f0.w, fh = f0.h;
      if (resizeHandle === "se" || resizeHandle === "ne") fw = Math.max(60, f0.w + dx); else { fw = Math.max(60, f0.w - dx); fx = f0.x + f0.w - fw; }
      if (resizeHandle === "se" || resizeHandle === "sw") fh = Math.max(20, f0.h + dy); else { fh = Math.max(20, f0.h - dy); fy = f0.y + f0.h - fh; }
      TMErgo.setFrame(layerToDrag, { x: Math.round(fx), y: Math.round(fy), w: Math.round(fw), h: Math.round(fh), asc: f0.asc });
      if (TMErgo.fitFrame) TMErgo.fitFrame(layerToDrag, { x: Math.round(fx), y: Math.round(fy), w: Math.round(fw), h: Math.round(fh) });
      var iwT = document.getElementById("inputwidth"); if (iwT) iwT.value = layerToDrag.width;
      var ixT = document.getElementById("inputx"); if (ixT) ixT.value = layerToDrag.x;
      var iyT = document.getElementById("inputy"); if (iyT) iyT.value = layerToDrag.y;
      drawProject();
      return;
    }

    if (resizeHandle === "e") {   // point 659
      TMErgo.reqLargeur(resizeStartW + dx);
      var iwP = document.getElementById("inputwidth"); if (iwP) iwP.value = layerToDrag.width;
      drawProject();
      return;
    }

    // Redimensionnement libre pour production et effect
    // Largeur seule (hauteur figée) pour min_medium et max_big
    var freeResize = (layerToDrag.type === "production" || layerToDrag.type === "effect");
    var widthOnlyResize = false;
    if (layerToDrag.type === "block" && blockList[layerToDrag.iNum]) {
      var reqSrcR = blockList[layerToDrag.iNum].src;
      if (reqSrcR === "min_medium" || reqSrcR === "max_big" || reqSrcR === "corp_tag_holder") widthOnlyResize = true;
    }
    if (resizeHandle === "se") {
      newW = Math.max(10, resizeStartW + dx);
      newH = widthOnlyResize ? resizeStartH : (freeResize ? Math.max(10, resizeStartH + dy) : Math.round(newW * ratio));
    } else if (resizeHandle === "sw") {
      newW = Math.max(10, resizeStartW - dx);
      newH = widthOnlyResize ? resizeStartH : (freeResize ? Math.max(10, resizeStartH + dy) : Math.round(newW * ratio));
      newX = resizeStartLayerX + resizeStartW - newW;
    } else if (resizeHandle === "ne") {
      newW = Math.max(10, resizeStartW + dx);
      newH = widthOnlyResize ? resizeStartH : (freeResize ? Math.max(10, resizeStartH - dy) : Math.round(newW * ratio));
      newY = widthOnlyResize ? resizeStartLayerY : (resizeStartLayerY + resizeStartH - newH);
    } else if (resizeHandle === "nw") {
      newW = Math.max(10, resizeStartW - dx);
      newH = widthOnlyResize ? resizeStartH : (freeResize ? Math.max(10, resizeStartH - dy) : Math.round(newW * ratio));
      newX = resizeStartLayerX + resizeStartW - newW;
      newY = widthOnlyResize ? resizeStartLayerY : (resizeStartLayerY + resizeStartH - newH);
    }
    layerToDrag.width  = Math.round(newW);
    layerToDrag.height = Math.round(newH);
    layerToDrag.x = Math.round(newX);
    layerToDrag.y = Math.round(newY);
    // Mettre à jour les champs
    var iw = document.getElementById("inputwidth");  if (iw) iw.value = layerToDrag.width;
    var ih = document.getElementById("inputheight"); if (ih) ih.value = layerToDrag.height;
    var ix2 = document.getElementById("inputx");    if (ix2) ix2.value = layerToDrag.x;
    var iy2 = document.getElementById("inputy");    if (iy2) iy2.value = layerToDrag.y;
    drawProject();
    return;
  }

  var newX = Math.round(mouse.x + dragOffsetX);
  var newY = Math.round(mouse.y + dragOffsetY);
  var dx = newX - layerToDrag.x;
  var dy = newY - layerToDrag.y;

  // Point 16 : déplacement groupé
  var groupChecked = document.getElementById("groupmode").checked;
  if (groupChecked && groupSelection.length > 1 && groupSelection.indexOf(layerToDragId) !== -1) {
    for (var g = 0; g < groupSelection.length; g++) {
      var gl = aLayers[groupSelection[g]];
      if (gl && !gl.locked) {
        gl.x = Math.round(gl.x + dx);
        gl.y = Math.round(gl.y + dy);
      }
    }
  } else {
    // Aussi vérifier les checkboxes classiques du panneau
    // Point 249 : les cases du groupe ne déplacent le groupe que si l'élément attrapé en fait partie.
    var allGroups = document.getElementsByClassName("groupcheck");
    var anyGroupChecked = false;
    var _ownCb = document.getElementById(layerToDragId) ? document.getElementById(layerToDragId).querySelector(".groupcheck") : null;
    for (var ag = 0; _ownCb && _ownCb.checked && ag < allGroups.length; ag++) {
      if (allGroups[ag].checked) { anyGroupChecked = true; break; }
    }
    if (anyGroupChecked) {
      for (var ag2 = 0; ag2 < allGroups.length; ag2++) {
        if (!allGroups[ag2].checked) continue;
        var gl2 = aLayers[allGroups[ag2].parentNode.id];
        if (gl2 && !gl2.locked) {
          gl2.x = Math.round(gl2.x + dx);
          gl2.y = Math.round(gl2.y + dy);
        }
      }
    } else {
      layerToDrag.x = newX;
      layerToDrag.y = newY;
      // Points 52 à 54 (après PR 43) : un « / », une flèche ou des deux-points emmènent leurs éléments.
      if (!resizeHandle && window.TMErgo && TMErgo.dragLinked) TMErgo.dragLinked(layerToDragId, dx, dy);
    }
  }

  // Mettre à jour les champs X/Y en temps réel
  var ix = document.getElementById("inputx");
  var iy = document.getElementById("inputy");
  if (ix) ix.value = layerToDrag.x;
  if (iy) iy.value = layerToDrag.y;
  drawProject();
}

// FIX : écouter mouseup sur document (pas seulement sur le canvas)
var elem = document.getElementById("cmcanvas");
elem.addEventListener("mousedown", dragStart, false);
document.addEventListener("mouseup",  dragEnd,  false);
elem.addEventListener("mousemove", drag,      false);
elem.addEventListener("mousemove", updateHoverHandle, false);
elem.addEventListener("mouseleave", function () { if (hoverHandle) { hoverHandle = null; drawProject(); } }, false);
// Session 5, point 178 : un glisser (déplacement, poignée de taille, lasso) continue quand la souris sort de la carte
// (au-dessus des colonnes de côté) ; il s'arrête seulement quand on relâche le bouton.
document.addEventListener("mousemove", function (event) {
  if (event.target === elem) return;
  if (layerToDrag !== null || groupResize || (window.TMErgo && TMErgo.lassoActive && TMErgo.lassoActive())) drag(event);
}, false);

// ============================================================
// DÉTECTION DE CLIC SUR LES CALQUES
// ============================================================
function clickIsWithinLayer(layer, x, y) {
  // La Base et le cadre de la carte ne se sélectionnent jamais en cliquant sur la carte (Julien).
  if (!layer || layer.type === "base" || isCardFrameLayer(layer)) return false;
  if (layer.type === "text") {
    if (window.TMErgo) {
      var tb = TMErgo.textBounds(layer);
      return x >= tb.x && x <= tb.x + tb.w && y >= tb.y && y <= tb.y + tb.h;
    }
    return clickIsWithinText(layer, x - layer.x, (y - layer.y) + layer.height);
  }
  if (y < layer.y || y > layer.y + layer.height || x < layer.x || x > layer.x + layer.width) return false;
  if (clickIsWithinTransparentArea(layer, x - layer.x, y - layer.y)) return false;
  // Point 739 : la partie d'une image cachée par le cadre de la carte est inactive.
  if (window.TMErgo && TMErgo.imageCachee && /^(userFile|webFile|embedded)$/.test(layer.type) && TMErgo.imageCachee(layer, x, y)) return false;
  return true;
}

function isCardFrameLayer(layer) {
  return !!(layer && layer.type === "block" && blockList[layer.iNum] && blockList[layer.iNum].putUnder === "templates");
}

function clickIsWithinTransparentArea(layer, x, y) {
  if (layer.type !== "block" || !blockList[layer.iNum].obj || !blockList[layer.iNum].obj.complete) return false;
  try {
    // FIX : réutiliser le canvas de transparence global au lieu d'en créer un à chaque clic
    _transparencyCanvas.width  = layer.width;
    _transparencyCanvas.height = layer.height;
    _transparencyCtx.clearRect(0, 0, layer.width, layer.height);
    _transparencyCtx.drawImage(blockList[layer.iNum].obj, 0, 0, layer.width, layer.height);
    return _transparencyCtx.getImageData(x, y, 1, 1).data[3] === 0;
  } catch(e) {
    return false;
  }
}

function clickIsWithinText(layer, x, y) {
  if (y < 0) return false;
  var c   = document.getElementById("cmcanvas");
  var ctx = c.getContext("2d");
  ctx.font = (layer.style || "normal") + " " + layer.weight + " " + layer.height + "px " + layer.font;
  var lines = layer.data.split("\n");
  var cnt = 0;
  for (var ln = 0; ln < lines.length; ln++) {
    var spl = lines[ln].split(" ");
    var o = "";
    while (spl.length) {
      o = spl.shift();
      while (spl.length && ctx.measureText(o + " " + spl[0]).width < layer.width) o += " " + spl.shift();
      cnt++;
      var lineWidth = ctx.measureText(o).width;
      if (y < (layer.height + layer.lineSpace) * cnt) {
        var lx = x;
        if (layer.justify === "center") lx = x + lineWidth / 2;
        if (layer.justify === "right")  lx = x + lineWidth;
        return lx > 0 && lx < lineWidth;
      }
    }
  }
  return false;
}

// ============================================================
// CLAVIER — déplacement fin au clavier
// ============================================================
function focusKeyInput(layer) {
  keyFocusLayer = layer;
  document.addEventListener("keydown", moveLayerWithKey, false);
}

function removeKeyInputFocus() {
  keyFocusLayer = null;
  document.removeEventListener("keydown", moveLayerWithKey, false);
}

function moveLayerWithKey(event) {
  if (!keyFocusLayer) return;
  if (event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA") return;
  if (groupActive()) return;   // point 210 : sélection multiple = déplacement du bloc entier (moveGroupWithKey)
  var aspectRatio = keyFocusLayer.height / keyFocusLayer.width;
  var delta = getMoveDeltas(event, aspectRatio);
  if (!delta.x && !delta.y && !delta.w && !delta.h) return;
  if (keyFocusLayer._verrou) { event.preventDefault(); TMErgo.montrerVerrou(keyFocusLayer); return; }   // point 738
  if (keyFocusLayer.type === "text" && event.altKey) {
    delta.x = 0; delta.y = 0;
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      delta.w = 0; delta.h = 2 * Math.sign(delta.h); delta.y = delta.h;
    } else {
      delta.h = 0;
    }
  }
  var newW = keyFocusLayer.width  + delta.w;
  var newH = keyFocusLayer.height + delta.h;
  if (newW >= 8 && newH >= 8 || delta.w > 0) {
    keyFocusLayer.x      += delta.x;
    keyFocusLayer.y      += delta.y;
    keyFocusLayer.width   = newW;
    keyFocusLayer.height  = newH;
    drawProject();
    majChampsPosition(keyFocusLayer);   // point 240 : X, Y (et la taille) suivent en direct, comme à la souris
  }
  event.preventDefault();
}

// Point 210 (habillage 17) : plusieurs calques sélectionnés (lasso, Maj + clic, cases du groupe) : les flèches déplacent
// TOUT le bloc ensemble (1 px, Maj = 25 px), comme un déplacement à la souris (chacun garde sa place relative). Alt + flèches
// (changer la taille) reste réservé à un calque seul : ignoré sur un groupe. Annuler / Refaire : les appuis rapprochés
// (moins de 0,4 s d'écart) font un seul pas.
var _groupKeyTimer = null;
function moveGroupWithKey(event) {
  if (!groupActive()) return;
  if (!/^Arrow(Up|Down|Left|Right)$/.test(event.key) || event.ctrlKey || event.metaKey) return;
  var t = event.target;
  if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
  if (window.TMErgo && TMErgo.texteEnEdition && TMErgo.texteEnEdition()) return;
  if (document.querySelector(".overlay:not(.hidden)")) return;
  event.preventDefault(); event.stopImmediatePropagation();
  if (event.altKey) return;
  var m = event.shiftKey ? 25 : 1, dx = 0, dy = 0;
  if (event.key === "ArrowRight") dx = m; else if (event.key === "ArrowLeft") dx = -m; else if (event.key === "ArrowDown") dy = m; else dy = -m;
  var list = groupMembers();
  if (!list.length) return;
  list.forEach(function (l) { l.x = Math.round(Number(l.x) + dx); l.y = Math.round(Number(l.y) + dy); });
  if (window.TMErgo && TMErgo.afterGroupMove) TMErgo.afterGroupMove(groupSelection.slice());
  drawProject();
  if (selectedLayerId && aLayers[selectedLayerId]) majChampsPosition(aLayers[selectedLayerId]);
  clearTimeout(_groupKeyTimer);
  _groupKeyTimer = setTimeout(function () { autoSaveImmediately(); saveToHistory(); }, 400);
}
document.addEventListener("keydown", moveGroupWithKey, true);

// Point 240 : champs X, Y, Largeur et Taille du panneau du calque mis à jour pendant un déplacement au clavier.
function majChampsPosition(layer) {
  if (!layer || (selectedLayerId && aLayers[selectedLayerId] !== layer)) return;
  [["inputx", "x"], ["inputy", "y"], ["inputwidth", "width"], ["inputheight", "height"]].forEach(function (c) {
    var el = document.getElementById(c[0]); if (el && layer[c[1]] !== undefined && document.activeElement !== el) el.value = Math.round(Number(layer[c[1]]) * 100) / 100;
  });
}

function getMoveDeltas(event, aspectRatio) {
  var delta     = {x:0, y:0, w:0, h:0};
  var magnitude = event.shiftKey ? 25 : 1;
  switch (event.key) {
    case "ArrowRight": delta.x =  magnitude; break;
    case "ArrowLeft":  delta.x = -magnitude; break;
    case "ArrowUp":    delta.y = -magnitude; break;
    case "ArrowDown":  delta.y =  magnitude; break;
    default: return delta;
  }
  if (event.altKey) {
    var centered = (delta.y !== 0);
    delta.w = delta.x - 2 * delta.y;
    delta.h = delta.w * aspectRatio;
    delta.x = 0; delta.y = 0;
    if (centered) { delta.x = -delta.w / 2; delta.y = -delta.h / 2; }
  }
  return delta;
}

// ============================================================
// DRAG & DROP DES CALQUES DANS LA LISTE
// FIX : listeners proprement nettoyés pour éviter les fuites mémoire
// ============================================================
function sortable(section, onUpdate) {
  var dragEl, nextEl, dragRect;

  // Supprimer l'ancien listener avant d'en ajouter un nouveau
  if (section._sortableListener) {
    section.removeEventListener("dragstart", section._sortableListener, false);
  }

  function onDragStart(e) {
    dragEl   = e.target;
    if (!dragEl.classList.contains("divRec")) return;
    dragRect = dragEl.getBoundingClientRect();
    nextEl   = dragEl.nextSibling;
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("Text", dragEl.textContent);

    // FIX : on enlève d'abord pour éviter les doublons
    section.removeEventListener("dragover", onDragOver, false);
    section.removeEventListener("dragend",  onDragEnd,  false);
    section.addEventListener("dragover", onDragOver, false);
    section.addEventListener("dragend",  onDragEnd,  false);

    setTimeout(function() { if (dragEl) dragEl.classList.add("ghost"); }, 0);
  }

  function onDragOver(e) {
    // Retirer les params du calque sélectionné pour éviter les conflits
    var selectedDoms = document.getElementsByClassName("selected");
    for (var i = selectedDoms.length - 1; i >= 0; i--) {
      if (domParams.parentNode === selectedDoms[i]) selectedDoms[i].removeChild(domParams);
      selectedDoms[i].classList.remove("selected");
    }
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    var target = e.target;
    // Supprimer l'ancien indicateur d'insertion
    var oldIndicator = document.getElementById("drop-indicator");
    if (oldIndicator) oldIndicator.remove();
    if (target && target !== dragEl && target.nodeName === "DIV") {
      if (target.classList.contains("inside")) {
        e.stopPropagation();
      } else if (target.classList.contains("divRec")) {
        var targetPos = target.getBoundingClientRect();
        var indicator = document.createElement("div");
        indicator.id = "drop-indicator";
        indicator.style.cssText = "height:3px;background:var(--rust);border-radius:2px;margin:1px 0;pointer-events:none;";
        if (targetPos.top < dragRect.top) {
          if (target.id === "dragdropdiv0") return;
          section.insertBefore(dragEl, target);
          target.parentNode.insertBefore(indicator, target);
        } else {
          section.insertBefore(dragEl, target.nextSibling);
          target.parentNode.insertBefore(indicator, target.nextSibling);
        }
      }
    }
  }

  function onDragEnd(e) {
    e.preventDefault();
    if (dragEl) dragEl.classList.remove("ghost");
    var oldIndicator = document.getElementById("drop-indicator");
    if (oldIndicator) oldIndicator.remove();
    section.removeEventListener("dragover", onDragOver, false);
    section.removeEventListener("dragend",  onDragEnd,  false);
    var bouge = nextEl !== (dragEl && dragEl.nextSibling);
    if (bouge) onUpdate(dragEl);
    drawProject();
    // Point 213 (habillage 17) : un ordre changé à la souris s'enregistre aussi (sauvegarde, Annuler / Refaire).
    if (bouge && section.id === "layerlist") { if (typeof autoSaveImmediately === "function") autoSaveImmediately(); if (typeof saveToHistory === "function") saveToHistory(); }
    dragEl = null;
  }

  section._sortableListener = onDragStart;
  section.addEventListener("dragstart", onDragStart, false);

  // Rendre draggables (sauf la base)
  var children = section.children;
  for (var i = 0; i < children.length; i++) {
    if (children[i].id !== "dragdropdiv0") children[i].draggable = true;
  }
}

// ============================================================
// DOUBLE-CLIC — ÉCRIRE, VERROUILLER, NOUVEAU TEXTE
// ============================================================
// Points 736 et 738 : sur une icône ou une image, verrouille ou déverrouille ; sur un endroit vide de la zone grise du bas, nouveau texte.
elem.addEventListener("dblclick", function(event) {
  if (event.ctrlKey || !window.TMErgo) return;
  var mouse = getMousePos(event), cible = TMErgo.cibleDoubleClic(mouse.x, mouse.y);
  if (!cible) return;
  if (cible.verrou) { TMErgo.basculerVerrou(cible.verrou); return; }
  if (cible.neuf) { TMErgo.nouveauTexteIci(mouse.x, mouse.y); return; }
  var div = document.getElementById(cible.texte), insideDiv = div && div.querySelector(".inside");
  if (!insideDiv) return;
  if (!div.classList.contains("selected")) insideDiv.onclick.call(insideDiv);
  // Point 290 (18 décembre) : le texte se modifie directement sur la carte (curseur à l'endroit cliqué), comme dans
  // Word. Le champ « Contenu » du panneau reste disponible.
  setTimeout(function() {
    if (TMErgo.ouvrirTexteSurCarte && TMErgo.ouvrirTexteSurCarte(cible.texte, event.clientX, event.clientY)) return;
    var ta = document.getElementById("inputdata");
    if (ta) { focusInLayerPanel(ta); ta.select(); }
  }, 50);
}, false);

// ============================================================
// MODE GROUPE — Point 16
// ============================================================

function groupModeToggle() {
  var checked = document.getElementById("groupmode").checked;
  var c = document.getElementsByClassName("groupcheck");
  for (var l = 0; l < c.length; l++) {
    c[l].checked = false;
    if (checked) {
      c[l].classList.remove("vis-hidden");
      c[l].style.visibility = "";
    } else {
      c[l].classList.add("vis-hidden");
    }
  }
  if (!checked) groupSelection = [];
}

// Ctrl+clic sur canvas : ajouter/retirer du groupe
// Point 6 : le calque déjà sélectionné (orange) est auto-inclus au premier Ctrl+clic
elem.addEventListener("click", function(event) {
  if (!event.ctrlKey) return;
  event.preventDefault();
  var mouse = getMousePos(event);
  var layerDivs = document.getElementsByClassName("divRec");
  for (var i = layerDivs.length - 1; i >= 0; i--) {
    var layer = aLayers[layerDivs[i].id];
    if (!layer || layer.type === "base") continue;
    if (clickIsWithinLayer(layer, mouse.x, mouse.y)) {
      var lid = layerDivs[i].id;

      // Point 6 : si un calque est sélectionné (orange) et pas encore dans le groupe, l'y ajouter
      if (selectedLayerId && selectedLayerId !== lid && groupSelection.indexOf(selectedLayerId) === -1) {
        groupSelection.push(selectedLayerId);
        var selDiv = document.getElementById(selectedLayerId);
        if (selDiv) {
          var selCb = selDiv.querySelector(".groupcheck");
          if (selCb) selCb.checked = true;
        }
      }

      var idx = groupSelection.indexOf(lid);
      if (idx === -1) {
        groupSelection.push(lid);
      } else {
        groupSelection.splice(idx, 1);
      }
      // Mettre à jour visuellement la checkbox si en mode groupe
      var cb = layerDivs[i].querySelector(".groupcheck");
      if (cb) cb.checked = (groupSelection.indexOf(lid) !== -1);
      // Activer le mode groupe visuellement
      document.getElementById("groupmode").checked = true;
      var allCbs = document.getElementsByClassName("groupcheck");
      for (var g = 0; g < allCbs.length; g++) {
        allCbs[g].classList.remove("vis-hidden");
      }
      drawProject();
      return;
    }
  }
}, false);

// ============================================================
// Point 250 : tout désélectionner : touche Échap, ou clic dans la marge autour de la carte
// (le simple clic sur le fond de la carte désélectionne déjà : voir le lasso dans ergo/base.js).
// ============================================================
function toutDeselectionner() {
  if (!selectedLayerId && !groupSelection.length) return false;
  if (window.TMErgo && TMErgo.deselectAll) TMErgo.deselectAll();
  else { selectedLayerId = null; groupSelection = []; }
  drawProject();
  return true;
}
document.addEventListener("keydown", function (ev) {
  if (ev.key !== "Escape" || ev.ctrlKey || ev.altKey) return;
  var t = ev.target;
  if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
  // Une fenêtre ouverte se ferme d'abord (interface/fenetres.js) : la sélection reste.
  var ouverte = Array.prototype.some.call(document.querySelectorAll(".overlay, #settings-overlay, #start-screen"), function (o) {
    if (o.id === "start-screen") return o.style.display !== "none" && o.getClientRects().length > 0;
    return !o.classList.contains("hidden") && o.getClientRects().length > 0;
  });
  if (ouverte) return;
  toutDeselectionner();
}, false);
document.addEventListener("mousedown", function (ev) {
  if (ev.button !== 0 || ev.ctrlKey) return;
  var t = ev.target;
  if (t && (t.id === "canvas-area" || t.id === "canvas-stage" || t.id === "canvas-main-wrap")) toutDeselectionner();
}, false);
