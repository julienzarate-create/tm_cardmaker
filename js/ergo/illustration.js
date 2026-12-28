"use strict";
// ============================================================
// ILLUSTRATION DE LA CARTE (points 128 et 138, 14 décembre 2026)
// ============================================================
// - Point 128 : pastille de qualité d'impression (dpi) dans un coin de la zone du dessin, mise à jour en direct quand
//   l'image est zoomée, déplacée ou recadrée. La carte du site (826 px de large) s'imprime à 300 dpi : une image
//   affichée « pixel pour pixel » vaut 300 dpi ; zoomée deux fois, 150 dpi. Vert ≥ 300, orange 200 à 300, rouge < 200.
// - Point 138 : une image glissée depuis l'ordinateur sur la carte, ou collée (Ctrl+V), devient l'illustration :
//   image entière, qui couvre la zone du dessin (le cadre cache ce qui dépasse), recadrable ensuite comme une image générée.

var DPI_REF = 300, DPI_OK = 300, DPI_LIMITE = 200;
var ART_DROP_NAME = "illustration déposée";

// L'image qui sert d'illustration : la plus haute des images posées SOUS le cadre et qui touchent la zone du dessin
// (jamais le logo d'une corporation, une icône inconnue, la carte de référence ni le fond par défaut d'une corporation).
function artLayer() {
  var win = artWin(); if (!win) return null;
  var list = ids(), out = null;
  for (var i = 0; i < list.length; i++) {
    var l = L(list[i]);
    if (isFrame(l)) break;
    if (!isImage(l) || l._hzLogo || l._logo || l._inconnu || l._isReference || Number(l.alpha) === 0) continue;
    if (/^custom_assets\/corporation\/fond-\d\.jpg$/.test(l.filename || "")) continue;
    if (l.x >= win[2] || l.y >= win[3] || l.x + l.width <= win[0] || l.y + l.height <= win[1]) continue;
    out = l;
  }
  return out;
}
E.artLayer = artLayer;
// Point 248 : avant de poser une nouvelle illustration, TOUTES les anciennes partent (carte d'origine, générée, déposée…), où
// qu'elles soient dans la pile. Jamais la carte de référence, un logo, une icône inconnue ni le fond d'une corporation.
E.retirerIllustrations = function () {
  if (window.TMOrigine) TMOrigine.noter();   // point 257 : l'image d'origine est mise de côté
  orderGradients();
  ids().forEach(function (id) { if (isArtImage(L(id))) removeLayer(id); });
  for (var g = 0, l; g < 12 && (l = artLayer()); g++) removeLayer(idOf(l));
};
// dpi à l'impression : pixels de la source par pixel de la carte × 300 (le plus faible des deux sens).
function artDpi(l) {
  if (!l || !(l.width > 0) || !(l.height > 0)) return null;
  var kx = Number(l.swidth) / Number(l.width), ky = Number(l.sheight) / Number(l.height);
  if (!(kx > 0) || !(ky > 0)) return null;
  return Math.round(DPI_REF * Math.min(kx, ky));
}
E.artDpi = artDpi;
function fr1(v) { return String(Math.round(v * 10) / 10).replace(".", ","); }
function dpiNiveau(d) { return d >= DPI_OK ? { mot: "Bonne", c: "#1a8f3c" } : d >= DPI_LIMITE ? { mot: "Limite", c: "#e8651a" } : { mot: "Floue", c: "#d01010" }; }
E.dpiNiveau = dpiNiveau;

var _dpiRect = null, _artDropOn = false;
// Dessinée par drawProject (éditeur seulement, jamais dans l'image exportée).
E.drawArtInfo = function (ctx) {
  _dpiRect = null;
  var win = artWin(); if (!win) return;
  if (_artDropOn) {
    // Point 138 : la zone du dessin s'allume pendant qu'on glisse une image au-dessus de la carte.
    if (_artDropOn === "logo") {   // point 678 : hors de la zone du dessin, l'image s'ajoute sans rien remplacer
      var cw = ctx.canvas.width, ch = ctx.canvas.height;
      ctx.save(); ctx.strokeStyle = "rgba(26,143,60,0.95)"; ctx.lineWidth = 8; ctx.setLineDash([12, 8]); ctx.strokeRect(6, 6, cw - 12, ch - 12);
      ctx.setLineDash([]); ctx.fillStyle = "#ffffff"; ctx.font = "bold 28px Roboto, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.shadowColor = "#000"; ctx.shadowBlur = 8;
      ctx.fillText("Lâcher ici : l’image s’ajoute (logo),", cw / 2, (win[1] + win[3]) / 2 - 18); ctx.fillText("l’illustration reste", cw / 2, (win[1] + win[3]) / 2 + 18);
      ctx.restore(); return;
    }
    ctx.save();
    ctx.fillStyle = "rgba(60,150,255,0.28)"; ctx.fillRect(win[0], win[1], win[2] - win[0], win[3] - win[1]);
    ctx.strokeStyle = "rgba(30,120,255,0.95)"; ctx.lineWidth = 5; ctx.setLineDash([12, 8]);
    ctx.strokeRect(win[0] + 3, win[1] + 3, win[2] - win[0] - 6, win[3] - win[1] - 6);
    ctx.setLineDash([]); ctx.fillStyle = "#ffffff"; ctx.font = "bold 30px Roboto, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.shadowColor = "#000"; ctx.shadowBlur = 6;
    ctx.fillText("Lâcher ici : l’image devient l’illustration", (win[0] + win[2]) / 2, (win[1] + win[3]) / 2);
    ctx.restore();
    return;
  }
  var l = artLayer(), d = artDpi(l); if (d === null) return;
  var n = dpiNiveau(d), lab = d + " dpi", agr = l._agr && l._agr.f > 1 ? l._agr.f : 0;
  // Point 148 : image agrandie par IA : pastille violette « agrandie ×N », avec ses vrais dpi d'origine.
  if (agr) { n = { mot: "Agrandie par IA ×" + fr1(agr) + " (vrais pixels : " + Math.round(d / agr) + " dpi)", c: "#7b3fd0" }; lab = d + " dpi · agrandie ×" + fr1(agr); }
  ctx.save();
  ctx.font = "bold 18px Roboto, sans-serif";
  var w = ctx.measureText(lab).width + 34, h = 26, x = win[0] + 10, y = win[1] + 10;
  ctx.fillStyle = n.c; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, 13); else ctx.rect(x, y, w, h);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(x + 14, y + h / 2, 5, 0, 7); ctx.fill();
  ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(lab, x + 25, y + h / 2 + 1);
  ctx.restore();
  _dpiRect = { x: x, y: y, w: w, h: h, mot: n.mot, d: d };
};
// Au survol de la pastille : un mot (« Bonne », « Limite », « Floue ») dans l'info-bulle.
(function () {
  var c = $("cmcanvas"); if (!c) return;
  c.addEventListener("mousemove", function (e) {
    var r = c.getBoundingClientRect(), x = (e.clientX - r.left) * c.width / r.width, y = (e.clientY - r.top) * c.height / r.height, q = _dpiRect;
    var on = q && x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h;
    if (on) { c.title = "Qualité d’impression : " + q.mot + " (" + q.d + " dpi ; vert dès 300, orange de 200 à 300, rouge sous 200)"; c._dpiTip = true; }
    else if (c._dpiTip) { c.removeAttribute("title"); c._dpiTip = false; }
  });
})();

// ---------- Point 138 : image glissée ou collée = l'illustration ----------
function cardOpen() {
  var s = $("start-screen");
  return !!(window.aLayers && aLayers.dragdropdiv0 && Object.keys(aLayers).length > 1 && !(s && s.style.display !== "none"));
}
function imageFile(list) {
  for (var i = 0; list && i < list.length; i++) { var f = list[i]; if (f && /^image\//.test(f.type || "")) return f; }
  return null;
}
function lireImage(file, suite) {
  if (!file || !cardOpen()) return false;
  var reader = new FileReader();
  reader.onload = function () {
    var im = new Image();
    im.onload = function () {
      var c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight;
      c.getContext("2d").drawImage(im, 0, 0);
      suite(c);
    };
    im.onerror = function () { toast("Image illisible."); };
    im.src = reader.result;
  };
  reader.readAsDataURL(file);
  return true;
}
function artFromFile(file) { return lireImage(file, function (c) { E.useArtCanvas(c, ART_DROP_NAME); }); }
// Point 678 (28 décembre 2026) : image glissée HORS de la zone du dessin = un logo posé en plus, là où on le lâche, au-dessus du cadre.
// Champ facultatif `_logo` du calque : jamais pris pour l'illustration, donc jamais retiré ni recadré quand elle change.
var LOGO_MAX = 170, LOGO_BORD = 75;   // LOGO_BORD : marge blanche autour de la carte, un logo lâché à côté est ramené dessus
E.ajouterLogo = function (c, name, x, y) {
  if (!window.TMImport || !TMImport.addImageLayer || !c.width || !c.height) return null;
  var cv = $("cmcanvas"), k = Math.min(1, LOGO_MAX / Math.max(c.width, c.height)), w = Math.max(4, Math.round(c.width * k)), h = Math.max(4, Math.round(c.height * k));
  var id = TMImport.addImageLayer(c, name || "logo", { x: Math.max(LOGO_BORD, Math.min(cv.width - LOGO_BORD - w, x - w / 2)), y: Math.max(LOGO_BORD, Math.min(cv.height - LOGO_BORD - h, y - h / 2)), w: w, h: h }, true);
  L(id)._logo = true; L(id).lockedRatio = true;
  deselectAll(); selectId(id); drawProject(); saveToHistory();
  toast("Image ajoutée, l’illustration n’a pas changé. Déplace-la ou agrandis-la ; Ctrl+Z pour annuler.");
  return id;
};
// L'illustration précédente est remplacée, pas empilée ; Ctrl+Z la fait revenir.
E.useArtCanvas = function (c, name) {
  if (!window.TMImport || !TMImport.placeArt) return null;
  E.retirerIllustrations();
  var id = TMImport.placeArt(c, E.templateName(), name || ART_DROP_NAME, "entiere");
  if (!id) { toast("Ce modèle de carte n’a pas de zone de dessin connue."); return null; }
  if (L(id)) L(id)._art = true;
  // Point 541 : cadrage automatique (taille d'après la forme de l'image, centrée) tant que l'image n'est pas déplacée à la main.
  if (L(id) && vertical() && E.cadrerSujet) { var im = L(id); im._cadreAuto = [im.x, im.y, im.width, im.height]; E.cadrerSujet(im); }
  // Journal du 26 décembre (solution 3) : lumière de départ calculée sur l'image (« Réglage auto ») ; « Zéro » l'annule.
  if (L(id) && !L(id)._lum && window.TMFinitions) TMFinitions.reglageAuto(L(id));
  orderGradients();
  drawProject(); saveToHistory();
  var d = artDpi(L(id)), n = d !== null ? dpiNiveau(d) : null;
  toast("Image posée comme illustration" + (n ? " (" + d + " dpi : " + n.mot.toLowerCase() + ")" : "") + ". Déplace-la ou zoome-la pour la cadrer ; Ctrl+Z pour annuler.");
  return id;
};
E.artFromFile = artFromFile;
(function () {
  var c = $("cmcanvas"), zone = $("canvas-area") || c; if (!c) return;
  // Point 160 (14 décembre) : un glisser parti du SITE (icône de la colonne de gauche, ligne de calque…) peut porter
  // « Files » chez certains navigateurs (image glissée) : il n'est jamais pris pour une image de l'ordinateur.
  var interne = false;
  document.addEventListener("dragstart", function () { interne = true; }, true);
  document.addEventListener("dragend", function () { interne = false; allume(false); }, true);
  function fichiers(e) {
    if (interne || window._sbDragIdx != null || window._sbDragType) return false;
    var t = e.dataTransfer && e.dataTransfer.types; return !!t && Array.prototype.indexOf.call(t, "Files") >= 0;
  }
  function allume(v) { if (_artDropOn === v) return; _artDropOn = v; drawProject(); }
  function point(e) { var r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) * c.width / r.width, y: (e.clientY - r.top) * c.height / r.height }; }
  // Zone du dessin = l'illustration ; ailleurs sur la carte ou à côté d'elle = un logo en plus (point 678).
  function surDessin(p) { var w = artWin(); return !!w && p.x >= w[0] && p.x <= w[2] && p.y >= w[1] && p.y <= w[3]; }
  zone.addEventListener("dragover", function (e) {
    if (!fichiers(e) || !cardOpen() || (e.defaultPrevented && e.target !== c)) return;
    e.preventDefault(); e.dataTransfer.dropEffect = "copy"; allume(surDessin(point(e)) ? "dessin" : "logo");
  });
  zone.addEventListener("dragleave", function (e) { if (!zone.contains(e.relatedTarget)) allume(false); });
  zone.addEventListener("drop", function (e) {
    if (!fichiers(e) || (e.defaultPrevented && e.target !== c)) return;
    e.preventDefault(); allume(false);
    var f = imageFile(e.dataTransfer.files);
    if (!f) { toast("Ce fichier n’est pas une image."); return; }
    var p = point(e);
    if (surDessin(p)) artFromFile(f);
    else lireImage(f, function (cv) { E.ajouterLogo(cv, f.name, p.x, p.y); });
  });
  // Ctrl+V : une image dans le presse-papiers devient l'illustration ; sinon, le calque copié est collé comme avant.
  document.addEventListener("paste", function (e) {
    if (champDeSaisie(e.target)) return;
    var items = (e.clipboardData && e.clipboardData.items) || [], f = null;
    for (var i = 0; i < items.length && !f; i++) if (items[i].kind === "file" && /^image\//.test(items[i].type)) f = items[i].getAsFile();
    if (E._pasteTimer) { clearTimeout(E._pasteTimer); E._pasteTimer = null; }
    if (f && cardOpen()) { e.preventDefault(); artFromFile(f); return; }
    if (typeof pasteLayer === "function") pasteLayer();
  });
})();
