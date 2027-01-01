"use strict";
// ============================================================
// RENDU CANVAS
// ============================================================
// Point 56 (après PR 43) : badge de taille VERT à la cible (texte en 27 px, icône à 100 %), puis orange, puis rouge
// à mesure qu'on s'en éloigne. d = écart rapporté à l'écart « rouge » (0 = cible, 1 ou plus = rouge).
function gaugeColor(d) {
  d = Math.max(0, Math.min(1, d || 0));
  var stops = [[0, [26, 143, 60]], [0.5, [232, 101, 26]], [1, [208, 16, 16]]], a = stops[0], b = stops[1];
  if (d > 0.5) { a = stops[1]; b = stops[2]; }
  var t = (d - a[0]) / (b[0] - a[0]), c = a[1].map(function (v, k) { return Math.round(v + (b[1][k] - v) * t); });
  return "rgb(" + c.join(",") + ")";
}
function drawProject() {
  if (reloading) return;
  if (window.TMErgo && TMErgo.sync) TMErgo.sync();
  var c   = document.getElementById("cmcanvas");
  var ctx = c.getContext("2d");
  var layerDivs = document.getElementsByClassName("divRec");
  var imagesForSaving = [];
  var _S = window.TM_SCALE || 1, _X = window.TM_EXPORT_CADRE || null;
  // Point 157 (habillage 10) : export au gabarit Make Playing Cards : image de taille fixe, fond blanc, carte placée
  // et agrandie par _X (k, ox, oy). Sinon : canevas à la taille du modèle, à l'échelle _S (1 à l'écran).
  function _cadrer(layer) {
    if (_X) { c.width = _X.W; c.height = _X.H; ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, _X.W, _X.H); ctx.setTransform(_X.k, 0, 0, _X.k, _X.ox, _X.oy); return; }
    c.height = Math.round(layer.height * _S); c.width = Math.round(layer.width * _S);
    if (_S !== 1) ctx.setTransform(_S, 0, 0, _S, 0, 0);
  }

  for (var i = 0; i < layerDivs.length; i++) {
    var layer = aLayers[layerDivs[i].id];
    imagesForSaving.push(layer);
    // Point 248 : petit « pop » d'un élément qu'on vient de créer (éditeur seulement, jamais dans l'image exportée).
    var _pop = i > 0 && typeof popDe === "function" ? popDe(layer) : null;
    if (_pop) { var _pc = popCentre(layer); ctx.save(); ctx.translate(_pc.x, _pc.y); ctx.scale(_pop.s, _pop.s); ctx.translate(-_pc.x, -_pc.y); ctx.globalAlpha = _pop.a; }

    switch (layer.type) {

      case "base":
        // Point 155 / 157 : export en 600 DPI = même dessin, placé par _cadrer (voir plus haut).
        _cadrer(layer);
        ctx.fillStyle = layer.color;
        ctx.fillRect(0, 0, layer.width, layer.height);
        break;

      case "block":
        if (i === 0) _cadrer(layer);
        if (layer.obg && !(window.TMErgo && TMErgo.ownsObg(layer))) drawOtherBg(ctx, layer, layer.x, layer.y, layer.width, layer.height);
        if (layer.yob) drawYellowOutline(ctx, layer);
        if (fondJauneActif(layer)) drawFondJaune(ctx, layer);   // point 197
        if (imageLisible(layer.iNum)) {   // point 202 : imageTuile = logo blanc éventuel
          var _bimg = imageTuile(layer, blockList[layer.iNum].obj), _bsrc = blockList[layer.iNum].src;
          if (window.TMErgo && TMErgo.drawTemplate && TMErgo.drawTemplate(ctx, layer, _bimg)) {
            // Point 284 : modèle redessiné en tranches (hauteur de l'image réglée à la main).
          } else if ((_bsrc === "min_medium" || _bsrc === "max_big") && _bimg.naturalWidth) {
            // Case de prérequis : les deux bouts gardent leur forme, seul le milieu s'allonge (ou rétrécit).
            var _s = layer.height / _bimg.naturalHeight, _lc = 70, _rc = 40;
            var _lw = Math.min(_lc * _s, layer.width / 2), _rw = Math.min(_rc * _s, layer.width / 2);
            ctx.drawImage(_bimg, 0, 0, _lc, _bimg.naturalHeight, layer.x, layer.y, _lw, layer.height);
            ctx.drawImage(_bimg, _lc, 0, _bimg.naturalWidth - _lc - _rc, _bimg.naturalHeight, layer.x + _lw, layer.y, Math.max(0, layer.width - _lw - _rw), layer.height);
            ctx.drawImage(_bimg, _bimg.naturalWidth - _rc, 0, _rc, _bimg.naturalHeight, layer.x + layer.width - _rw, layer.y, _rw, layer.height);
          } else if (_bsrc === "corp_tag_holder" && _bimg.naturalWidth && layer.width > _bimg.naturalWidth * layer.height / _bimg.naturalHeight + 1) {
            // Lot B, point 62 : support des badges d'une corporation : le bout arrondi garde sa forme, le reste s'allonge
            // (1, 2 ou 3 badges) ; la partie droite passe sous le bord du cadre.
            var _hs = layer.height / _bimg.naturalHeight, _hc = 34, _hl = Math.min(_hc * _hs, layer.width / 2);
            ctx.drawImage(_bimg, 0, 0, _hc, _bimg.naturalHeight, layer.x, layer.y, _hl, layer.height);
            ctx.drawImage(_bimg, _hc, 0, _bimg.naturalWidth - _hc, _bimg.naturalHeight, layer.x + _hl, layer.y, Math.max(0, layer.width - _hl), layer.height);
          } else if (!(window.TMErgo && layer._sm && TMErgo.drawSmart && TMErgo.drawSmart(ctx, layer, _bimg))) {
            // Points 35, 36, 38 (13 décembre) : chiffre et signe « − » de la pastille PV placés pour centrer l'ensemble.
            var _vr = window.TMErgo && TMErgo.vpDrawRect ? TMErgo.vpDrawRect(layer) : null;
            if (_bsrc === "wild_standard") drawWildStandard(ctx, _bimg, layer.x, layer.y, layer.width, layer.height);
            else if (_vr) ctx.drawImage(_bimg, _vr.x, _vr.y, _vr.w, _vr.h);
            else dessineVis(ctx, _bimg, blockList[layer.iNum], layer.x, layer.y, layer.width, layer.height);   // point 311
            if (layer._pvLibre && window.TMErgo && TMErgo.drawPvLibre) TMErgo.drawPvLibre(ctx, layer);   // point 120 : icône PV libre
          }
          if (miniTuile(layer)) drawMiniTuile(ctx, layer);   // habillage 14 : mini icône ville / forêt / océan
          if (layer.barre) drawBarre(ctx, layer);
          if (fondJauneActif(layer)) drawFondJauneBonus(ctx, layer);
        }
        break;

      case "text":
        // Point 290 : texte mis en forme en partie (gras, italique), ou en cours de modification sur la carte.
        if (window.TMErgo && TMErgo.drawFmtText && TMErgo.drawFmtText(ctx, layer)) break;
        // Points 301 et 303 : le titre de la carte est dessiné sur une ligne, centré dans le bandeau (vue, calque inchangé).
        if (window.TMErgo && TMErgo.titreVue) layer = TMErgo.titreVue(layer);
        ctx.textAlign = layer.justify;
        if (!layer.style) layer.style = "normal";
        ctx.font = layer.style + " " + layer.weight + " " + layer.height + "px " + layer.font;
        ctx.fillStyle = layer.color;
        // Texte qui contourne les icônes (session 2, point 57) : lignes posées une à une.
        var _fl = window.TMErgo && TMErgo.flowLines ? TMErgo.flowLines(layer) : null;
        if (_fl) { ctx.textAlign = "center"; for (var _fi = 0; _fi < _fl.length; _fi++) ctx.fillText(_fl[_fi].t, _fl[_fi].cx, _fl[_fi].by); break; }
        var lines = capsText(layer, layer.data).split("\n");
        var cnt = 0;
        for (var ln = 0; ln < lines.length; ln++) {
          var spl = lines[ln].split(" ");
          var o = "";
          while (spl.length) {
            o = spl.shift();
            while (spl.length && ctx.measureText(o + " " + spl[0]).width < layer.width) {
              o += " " + spl.shift();
            }
            ctx.fillText(o, layer.x, layer.y + (layer.height + layer.lineSpace) * cnt);
            if (layer._titreVue && layer.font !== "Prototype" && window.TMPolices) TMPolices.accents(ctx, layer);   // point 502
            cnt++;
          }
        }
        break;

      case "production":
        drawProduction(ctx, layer);
        break;

      case "effect":
        drawEffect(ctx, layer);
        break;

      case "userFile":
      case "embedded":
      case "webFile":
        // Point 172 (habillage 12) : la carte d'origine (« Avant / après ») n'est jamais dans l'export ni les vignettes.
        var _uim = layer.iNum !== -1 ? userImageList[layer.iNum] : null;
        if (_uim && _uim.naturalWidth !== 0 && !(layer._isReference && window.TM_CLEAN)) {
          if (layer.alpha === undefined) layer.alpha = 100;
          ctx.globalAlpha = Number(layer.alpha) / 100;
          // Point 312 : luminosité et contraste réglés dans l'Atelier (champ facultatif _lum = { l, c }, -100 à +100) :
          // appliqués au dessin seulement, l'image d'origine reste intacte.
          var _lf = typeof lumFiltre === "function" ? lumFiltre(layer._lum) : "";
          if (_lf) ctx.filter = _lf;
          ctx.drawImage(_uim, layer.sx, layer.sy, layer.swidth, layer.sheight, layer.x, layer.y, layer.width, layer.height);
          if (_lf) ctx.filter = "none";
          // Point 160 (habillage 10) : vignettage réglé dans Peaufiner (_lum.v), il suit l'image.
          if (typeof vignetteDessin === "function") vignetteDessin(ctx, layer.x, layer.y, layer.width, layer.height, layer._lum);
          ctx.globalAlpha = 1;
        }
        break;

      case "line":
        ctx.save();
        if (_X) ctx.setTransform(_X.k, 0, 0, _X.k, _X.ox, _X.oy); else ctx.setTransform(_S, 0, 0, _S, 0, 0);
        ctx.lineWidth   = layer.width;
        ctx.strokeStyle = layer.color;
        ctx.translate(layer.x, layer.y);
        ctx.rotate(Math.PI * layer.angle / 180);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(layer.len, 0);
        ctx.stroke();
        ctx.restore();
        break;

      default:
        console.warn("Type de calque inconnu :", layer.type);
        break;
    }
    if (_pop) ctx.restore();
  }
  // Point 156 : numéro de la carte dans la petite case en haut à droite de la zone de texte grise.
  if (window.TMNum) { try { TMNum.dessiner(ctx); } catch (e) { console.warn("[TM]", e); } }
  // Point 179 (habillage 13) : export au gabarit Make Playing Cards : une illustration agrandie ou déplacée qui dépasse de la
  // carte n'apparaît plus dans la marge : le cadre blanc est repeint PAR-DESSUS tout ce qui sort de la carte. Rien n'est
  // coupé ni redimensionné : taille de l'image, place et échelle de la carte inchangées.
  if (_X) {
    var _b0 = aLayers.dragdropdiv0 || {}, _cw = (Number(_b0.width) || 826) * _X.k, _ch = (Number(_b0.height) || 1126) * _X.k;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = "none"; ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.rect(0, 0, _X.W, _X.H); ctx.rect(_X.ox, _X.oy, _cw, _ch); ctx.fill("evenodd");
    ctx.restore();
  }
  // FIX : autoSave seulement quand le drag est terminé (pas pendant)
  if (!layerToDrag) autoSave(imagesForSaving);

  // Session 3, points 87-88 : zones en pointillés (éditeur seulement, jamais dans l'image exportée).
  if (!window.TM_CLEAN && window.TMErgo && TMErgo.drawZones) { try { TMErgo.drawZones(ctx); } catch (e) { console.warn("[TM]", e); } }
  // Points 128 et 138 : pastille dpi de l'illustration, zone du dessin allumée pendant le glisser d'une image.
  if (!window.TM_CLEAN && window.TMErgo && TMErgo.drawArtInfo) { try { TMErgo.drawArtInfo(ctx); } catch (e) { console.warn("[TM]", e); } }
  // Point 738 : cadenas d'un élément verrouillé (1 seconde, ou au survol).
  if (!window.TM_CLEAN && window.TMErgo && TMErgo.dessinerVerrou) { try { TMErgo.dessinerVerrou(ctx); } catch (e) { console.warn("[TM]", e); } }
  // Dessiner le contour de sélection sur l'élément sélectionné
  if (!window.TM_CLEAN && selectedLayerId && aLayers[selectedLayerId]) {
    var selLayer = aLayers[selectedLayerId];
    if (selLayer.type !== "base" && selLayer.type !== "line") {
      var sx = Number(selLayer.x) || 0;
      var sy = Number(selLayer.y) || 0;
      var sw = Number(selLayer.width) || 0;
      var sh = Number(selLayer.height) || 0;
      if (selLayer.type === "text") {
        var stb = window.TMErgo ? TMErgo.frameRect(selLayer) : null;
        if (stb) { sx = stb.x; sy = stb.y; sw = stb.w; sh = stb.h; }
        else {
          if (selLayer.justify === "center") sx = sx - sw / 2;
          else if (selLayer.justify === "right") sx = sx - sw;
          sy = sy - sh;
        }
      }
      ctx.save();
      // Session 2, point 58 : contour rouge si le texte ne tient pas dans son cadre, même en 22 sans interligne.
      ctx.strokeStyle = selLayer._overflow && selLayer._frame ? "#e00000" : "#E8651A";
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 5]);
      ctx.strokeRect(sx - 4, sy - 4, sw + 8, sh + 8);
      ctx.setLineDash([]);
      // Taille de police affichée dans le coin du cadre. Point 218 (habillage 18) : toujours affichée, aussi à la taille
      // normale (« 28 px (normale) », en vert), pour voir pendant qu'on manipule le cadre que le texte reste en 28.
      if (selLayer.type === "text" && selLayer._frame) {
        var _hN = Number(selLayer.height);
        var _lab = String(selLayer.height).replace(".", ",") + " px" + (_hN >= 28 ? " (normale)" : "") + (Number(selLayer.lineSpace) || _hN >= 28 ? "" : " · interligne 0");
        ctx.font = "bold 18px Roboto, sans-serif"; var _lw = ctx.measureText(_lab).width + 12;
        ctx.fillStyle = selLayer._overflow ? "#e00000" : gaugeColor(Math.abs(Number(selLayer.height) - 28) / 7); ctx.fillRect(sx + sw + 4 - _lw, sy - 30, _lw, 24);
        ctx.fillStyle = "#ffffff"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(_lab, sx + sw + 4 - _lw + 6, sy - 18);
      }
      // Point 26 (13 décembre) : taille d'une icône par rapport à sa taille native (vert = 100 %).
      var _pct = selLayer.type !== "text" && window.TMErgo && TMErgo.nativePct ? TMErgo.nativePct(selLayer) : null;
      if (_pct !== null && _pct !== undefined) {
        var _pl = _pct + " %" + (Math.abs(_pct - 100) <= 2 ? " (native)" : _pct < 100 ? " (réduite)" : " (agrandie)");
        ctx.setLineDash([]); ctx.font = "bold 16px Roboto, sans-serif"; var _pw = ctx.measureText(_pl).width + 12;
        ctx.fillStyle = gaugeColor(Math.abs(_pct - 100) <= 2 ? 0 : Math.abs(_pct - 100) / 40); ctx.fillRect(sx + sw + 4 - _pw, sy - 28, _pw, 22);
        ctx.fillStyle = "#ffffff"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(_pl, sx + sw + 4 - _pw + 6, sy - 17);
      }
      ctx.restore();

      // Dessiner les poignées de redimensionnement aux 4 coins (blocs, et encadrés de texte : session 2, point 1)
      var _vis = window.TMErgo && TMErgo.imageVisible ? TMErgo.imageVisible(selLayer) : null;   // point 739 : aux coins de la partie visible de l'image
      if (_vis) { sx = _vis.x; sy = _vis.y; sw = _vis.w; sh = _vis.h; }
      if (!selLayer._verrou && selLayer.type !== "line" && (selLayer.type !== "text" || (window.TMErgo && TMErgo.textHasHandles(selLayer)))) {
        var hx = [sx - 4, sx + sw + 4 - HANDLE_SIZE];
        var hy = [sy - 4, sy + sh + 4 - HANDLE_SIZE];
        ctx.save();
        ctx.fillStyle = "#E8651A";
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 1.5;
        var _req = window.TMErgo && TMErgo.estPrerequis && TMErgo.estPrerequis(selLayer);
        if (_req) {   // point 659 : une seule poignée, plus haute que large, sur le bord droit
          var _pp = poigneeLargeur(selLayer), _vif = typeof hoverHandle !== "undefined" && hoverHandle === "e", _lg = _vif ? 18 : 14, _ht = _vif ? 38 : 32;
          if (_vif) { ctx.fillStyle = "#FFD400"; ctx.strokeStyle = "#000"; }
          ctx.fillRect(_pp[0] - _lg / 2, _pp[1] - _ht / 2, _lg, _ht); ctx.strokeRect(_pp[0] - _lg / 2, _pp[1] - _ht / 2, _lg, _ht);
        }
        for (var hxi = _req ? 2 : 0; hxi < 2; hxi++) {
          for (var hyi = 0; hyi < 2; hyi++) {
            // Point 24 (13 décembre) : la poignée survolée grossit et passe en jaune vif (un clic la saisira).
            var _hn = (hyi ? "s" : "n") + (hxi ? "e" : "w");
            if (typeof hoverHandle !== "undefined" && hoverHandle === _hn) {
              var _g = HANDLE_SIZE + 10;
              ctx.save(); ctx.fillStyle = "#FFD400"; ctx.strokeStyle = "#000"; ctx.lineWidth = 2; ctx.shadowColor = "#FFD400"; ctx.shadowBlur = 10;
              ctx.fillRect(hx[hxi] + HANDLE_SIZE / 2 - _g / 2, hy[hyi] + HANDLE_SIZE / 2 - _g / 2, _g, _g);
              ctx.strokeRect(hx[hxi] + HANDLE_SIZE / 2 - _g / 2, hy[hyi] + HANDLE_SIZE / 2 - _g / 2, _g, _g);
              ctx.restore();
              continue;
            }
            ctx.fillRect(hx[hxi], hy[hyi], HANDLE_SIZE, HANDLE_SIZE);
            ctx.strokeRect(hx[hxi], hy[hyi], HANDLE_SIZE, HANDLE_SIZE);
          }
        }
        ctx.restore();
      }
    }
  }

  // Dessiner les contours des éléments du groupe (mode groupe actif)
  if (!window.TM_CLEAN && document.getElementById("groupmode").checked && groupSelection.length > 0) {
    var layerDivsG = document.getElementsByClassName("divRec");
    for (var gi = 0; gi < layerDivsG.length; gi++) {
      var gid = layerDivsG[gi].id;
      if (groupSelection.indexOf(gid) === -1) continue;
      var gl = aLayers[gid];
      if (!gl || gl.type === "base" || gl.type === "line") continue;
      var gsx = Number(gl.x) || 0;
      var gsy = Number(gl.y) || 0;
      var gsw = Number(gl.width) || 0;
      var gsh = Number(gl.height) || 0;
      if (gl.type === "text") {
        var gtb = window.TMErgo ? TMErgo.textBounds(gl) : null;
        if (gtb) { gsx = gtb.x; gsy = gtb.y; gsw = gtb.w; gsh = gtb.h; }
        else {
          if (gl.justify === "center") gsx = gsx - gsw / 2;
          else if (gl.justify === "right") gsx = gsx - gsw;
          gsy = gsy - gsh;
        }
      }
      ctx.save();
      ctx.strokeStyle = "#44aaff";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(gsx - 4, gsy - 4, gsw + 8, gsh + 8);
      ctx.setLineDash([]);
      ctx.restore();
    }
    drawGroupBox(ctx);
  }
  if (window.TMErgo && !window.TM_CLEAN) TMErgo.drawLasso(ctx);
  // Refonte de l'import (point 8) : icônes inconnues entourées d'un cadre rouge clignotant (jamais dans l'export).
  if (window.TMImport && TMImport.drawMarks && !window.TM_CLEAN) { try { TMImport.drawMarks(ctx); } catch (e) { console.warn("[TM]", e); } }
  // Point 79 (habillage 5) : « PRIX CIBLE » d'une carte préparée par l'analyse de série (jamais dans l'export).
  if (window.TMSerie && TMSerie.dessinerPrixCible && !window.TM_CLEAN) { try { TMSerie.dessinerPrixCible(ctx); } catch (e) { console.warn("[TM]", e); } }
  // Points 217, 241, 242 : liste des calques (mode Allégé, tuiles compactes, surbrillance de la sélection).
  if (!window.TM_CLEAN && !layerToDrag && typeof majVueCalques === "function") { try { majVueCalques(); } catch (e) { console.warn("[TM]", e); } }
  // Point 798 : mots collés soulignés par-dessus la carte (éléments de la page, jamais dans l'image).
  if (window.TMMots && !window.TM_CLEAN) TMMots.apresDessin();
}

// Épaisseur de départ du fond rouge : celui de Vénus suit la forme de l'icône, un peu plus épais (mesuré sur l'ancienne carte de Julien).
function estVenus(layer) { var b = blockList[layer.iNum]; return !!b && b.putUnder === "globalparameters" && b.src === "venus"; }
function obgDefaut(layer) { return estVenus(layer) ? 8 : 6; }
// Point 630 : fond rouge de Vénus : contour de la jauge et du « V » (tracé dans le repère de l'image, 775 × 432), rouge en haut à
// gauche et en bas à droite, jaune dans les deux autres coins, avec les teintes des autres fonds rouges.
function drawVenusBg(ctx, bx, by, bw, bh, brdr) {
  if (!(brdr > 0) || !(bw > 0) || !(bh > 0)) return;
  var k = bw / 775, r = brdr / k, g = ctx.createConicGradient(-Math.PI / 4, 387, 230);
  [[0, "#fad728"], [0.1, "#f5931f"], [0.2, "#e42522"], [0.3, "#e42522"], [0.4, "#f5931f"]].forEach(function (c) { g.addColorStop(c[0], c[1]); g.addColorStop(c[0] + 0.5, c[1]); });
  g.addColorStop(1, "#fad728");
  ctx.save();
  ctx.translate(bx, by); ctx.scale(k, bh / 432);
  ctx.fillStyle = ctx.strokeStyle = g; ctx.lineWidth = 2 * r; ctx.lineJoin = "miter"; ctx.miterLimit = 4;
  ctx.beginPath();   // la jauge
  ctx.moveTo(0, 428); ctx.arc(387.5, 420, 387.5, Math.PI, 0); ctx.lineTo(775, 428);
  ctx.lineTo(611, 428); ctx.arc(387.5, 420, 223, 0, Math.PI, true); ctx.lineTo(164, 428); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.beginPath();   // le « V »
  [[181, 3], [287, 1], [388, 322], [488, 3], [594, 3], [465, 410], [435, 431], [340, 431], [310, 410]].forEach(function (p, i) { ctx[i ? "lineTo" : "moveTo"](p[0], p[1]); });
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(335, 180); ctx.lineTo(441, 180); ctx.lineTo(388, 340); ctx.closePath();   // le creux du « V », jaune uni
  ctx.fillStyle = "#fad728"; ctx.fill();
  ctx.restore();
}

// Fond rouge « autre joueur » d'une icône, sur le rectangle donné (une icône répétée en dessine un par copie).
function drawOtherBg(ctx, layer, bx, by, bw, bh) {
      if (estVenus(layer)) { drawVenusBg(ctx, bx, by, bw, bh, layer.obgSize !== undefined ? Number(layer.obgSize) : obgDefaut(layer)); return; }
      var bgKey = blockList[layer.iNum].otherbg;
      var tileSrc = blockList[layer.iNum].src;
      if (tileSrc === "greenery") bgKey = "tiles_otherbg";
      if (tileSrc === "off-world_city") bgKey = "tiles_otherbg";
      var bgImg = otherBgList[bgKey];
      if (!bgImg) {
        for (var j = 0; j < blockList.length; j++) {
          if (blockList[j].text === bgKey) { fetchBlock(j); break; }
        }
      } else if (bgImg.complete && bgImg.naturalWidth) {
        var brdr = layer.obgSize !== undefined ? Number(layer.obgSize) : 6;
        // Correction offset intrinsèque pour vp_bg (blank) : l'image a une marge intégrée trop large
        if (blockList[layer.iNum] && blockList[layer.iNum].src === "blank") brdr = brdr - 8;
        // Point 120 (habillage 7) : icône PV libre (plus petite que la pastille native de 223 px) : même proportion.
        if (layer._pvLibre && layer.width) brdr = brdr * layer.width / 223;
        // Point 610 : triangle de la Colonie et du Commerce : même épaisseur de rouge sur les trois côtés (avant : 4 px sur les côtés, 3 px en
        // bas, contre 6 px autour d'une icône carrée). Un bord régulier t dépasse de 2 t en haut, t en bas et √3 t de chaque côté.
        if (tileSrc === "colony" || tileSrc === "trade") {
          var t = Math.max(1, brdr - 0.5), cote = t * Math.sqrt(3);
          ctx.drawImage(bgImg, bx - cote, by - 2 * t, bw + 2 * cote, bh + 3 * t); return;
        }
        // Point 21 (13 décembre) : Forêt (avec O₂) et cité hors Mars : l'image porte un rond à droite, l'hexagone
        // n'en occupe que la partie gauche (414 px) ; le fond rouge suit l'hexagone, comme le contour jaune.
        var bObj = blockList[layer.iNum] && blockList[layer.iNum].obj, natW = bObj && bObj.naturalWidth ? bObj.naturalWidth : 0;
        if ((tileSrc === "greenery" || tileSrc === "off-world_city") && natW > 450) bw = bw * 414 / natW;
        ctx.drawImage(bgImg, bx-brdr, by-brdr, bw+2*brdr, bh+2*brdr);
      }
    }

// Extraction des fonctions de dessin complexes pour nettoyer drawProject()
function drawProduction(ctx, layer) {
  var sz     = 20;
  var border = 3;
  var xpos   = Number(layer.x),   ypos   = Number(layer.y);
  var width  = Number(layer.width), height = Number(layer.height);
  var img    = imageLisible(hiddenImage["prod_nxn"]);
  if (!img) { ctx.fillStyle = "#8a6a4c"; ctx.fillRect(xpos, ypos, width, height); }   // fond uni en attendant l'image
  var w = width  % sz;
  var h = height % sz;

  if (img) for (var x = xpos; x <= xpos + width; x += sz) {
    for (var y = ypos; y <= ypos + height; y += sz) {
      var isLastX = x > xpos + width  - sz;
      var isLastY = y > ypos + height - sz;
      if (!isLastX && !isLastY) {
        ctx.drawImage(img, x, y, sz, sz);
      } else if (isLastX && isLastY) {
        ctx.drawImage(img, 0, 0, w, h, x, y, w, h);
      } else if (isLastX) {
        ctx.drawImage(img, 0, 0, w, sz, x, y, w, sz);
      } else {
        ctx.drawImage(img, 0, 0, sz, h, x, y, sz, h);
      }
    }
  }
  // Dégradé intérieur
  var grad = ctx.createLinearGradient(0, ypos, 0, ypos + height);
  grad.addColorStop(0, "#9d6c43"); grad.addColorStop(1, "#5a412c");
  ctx.fillStyle = grad;
  ctx.fillRect(xpos,        ypos + border,           width,  border);
  ctx.fillRect(xpos,        ypos + height - border*2, width,  border);
  ctx.fillRect(xpos + border, ypos,                  border, height);
  ctx.fillRect(xpos + width - border*2, ypos,        border, height);
  // Dégradé extérieur
  grad = ctx.createLinearGradient(0, ypos, 0, ypos + height);
  grad.addColorStop(0, "#505050"); grad.addColorStop(1, "#c0c0c0");
  ctx.fillStyle = grad;
  ctx.fillRect(xpos,             ypos,             width,  border);
  ctx.fillRect(xpos,             ypos + height - border, width,  border);
  ctx.fillRect(xpos,             ypos,             border, height);
  ctx.fillRect(xpos + width - border, ypos,        border, height);
  if (window.TMErgo && (layer._deco || layer._sign)) TMErgo.drawProdDeco(ctx, layer);
}

function drawEffect(ctx, layer) {
  var border = 5;
  var xpos   = Number(layer.x),   ypos   = Number(layer.y);
  var width  = Number(layer.width), height = Number(layer.height);
  var stops  = [0, 0.1, 0.2, 0.3, 0.4, 0.6, 0.68, 0.76, 0.84, 0.92];
  var stopColors = ["#333333", "#999999"];
  var grd = ctx.createLinearGradient(xpos, ypos, xpos + width, ypos);
  for (var s = 0; s < stops.length; s++) grd.addColorStop(stops[s], stopColors[s % 2]);
  grd.addColorStop(1, "#777777");
  ctx.fillStyle = grd;
  ctx.fillRect(xpos, ypos, width, height);
  grd = ctx.createLinearGradient(xpos+border, ypos+border, xpos+width-border, ypos+height-border);
  var stops2 = [0, 0.07, 0.25, 0.6, 0.85, 1.0];
  var sc2 = ["#ffffff", "#999999"];
  for (var s2 = 0; s2 < stops2.length; s2++) grd.addColorStop(stops2[s2], sc2[s2 % 2]);
  ctx.fillStyle = grd;
  ctx.fillRect(xpos+border, ypos+border, width-2*border, height-2*border);
  if (layer.titre) drawEffectTitle(ctx, layer);
}
// Lot B, point 62 : bandeau bleu et titre (« E F F E T » ou « A C T I O N », en français) dessinés par le cadre lui-même :
// déplacer ou agrandir le cadre emmène son titre.
var EFFECT_HEAD_H = 36, EFFECT_HEAD_PAD = 9;
function drawEffectTitle(ctx, layer) {
  var i = Catalogue.numero("misc/effect"), b = blockList[i];
  var x = Number(layer.x), y = Number(layer.y), w = Number(layer.width);
  var hw = Math.max(40, w - 30), hx = x + (w - hw) / 2, hy = y + EFFECT_HEAD_PAD;
  if (b && !b.obj) fetchBlock(i);
  if (b && b.obj && b.obj.complete && b.obj.naturalWidth) ctx.drawImage(b.obj, hx, hy, hw, EFFECT_HEAD_H);
  ctx.save();
  ctx.textAlign = "center"; ctx.fillStyle = "#000000";
  ctx.font = "normal normal 22px Prototype";
  ctx.fillText(String(layer.titre).toUpperCase().split("").join(" "), x + w / 2, hy + 26);
  ctx.restore();
}

// Session 8, point 250 : « Ressource standard ». Le calque = le carré « ? » ; le rond à 6 couleurs, centré sur le coin
// haut droit (rayon 25 % de la largeur : point 33 du 13 décembre, même taille que les badges Jovien / Vénus en coin),
// dépasse en haut et à droite. L’image fait 414 px
// (331 du carré + 83 du rond qui dépasse).
var WILD_STD_K = 83 / 331;
function drawWildStandard(ctx, img, x, y, w, h) {
  ctx.drawImage(img, x, y - h * WILD_STD_K, w * (1 + WILD_STD_K), h * (1 + WILD_STD_K));
}

// Point 311 (18 décembre) : une image d'élément dont la partie visible n'est pas centrée (fiche « vis » du catalogue, ex. le
// Chasseur : tuile carrée en haut à gauche, halo en bas) est dessinée par sa seule partie visible, centrée dans le calque
// sans déformation : même taille et même axe que les autres ressources (titane) sur une ligne.
function ratioImg(b, img) {
  if (b && b.vis && b.vis[2] > 0 && b.vis[3] > 0) return b.vis[2] / b.vis[3];
  return img && img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 0;
}
function dessineVis(ctx, img, b, x, y, w, h) {
  var v = b && b.vis;
  if (!v || !(v[2] > 0) || !(v[3] > 0)) { ctx.drawImage(img, x, y, w, h); return; }
  var r = v[2] / v[3], dw = w, dh = h;
  if (w / h > r) dw = h * r; else dh = w / r;
  ctx.drawImage(img, v[0], v[1], v[2], v[3], x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}
