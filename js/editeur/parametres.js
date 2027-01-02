"use strict";
// ============================================================
// PARAMÈTRES / VALEURS
// ============================================================
var arAlt = {
  width:   ["height",  "lar"],
  height:  ["width",   "lar"],
  swidth:  ["sheight", "slar"],
  sheight: ["swidth",  "slar"]
};

// Points 263 et 711 : retours à la ligne tapés à la main (calque._sautsMain, facultatif) : ils restent quoi qu'il arrive au texte (icône
// déplacée, cadre redimensionné, « Optimiser la place », enregistrement). Le site n'efface que ceux qu'il a ajoutés lui-même.
// Un retour ajouté, déplacé ou retiré compte (avant, seul leur NOMBRE était regardé) : la partie du texte qui change en contient un.
function noterSauts(layer, avant, apres) {
  avant = String(avant == null ? "" : avant); apres = String(apres == null ? "" : apres);
  var n = Math.min(avant.length, apres.length), i = 0, j = 0;
  while (i < n && avant[i] === apres[i]) i++;
  while (j < n - i && avant[avant.length - 1 - j] === apres[apres.length - 1 - j]) j++;
  if ((avant.slice(i, avant.length - j) + apres.slice(i, apres.length - j)).indexOf("\n") < 0) return;
  // Plus aucun retour : si c'étaient les siens, le texte redevient libre ; si c'étaient ceux du site, il ne les remet pas.
  if (apres.indexOf("\n") < 0 && layer._sautsMain) delete layer._sautsMain; else layer._sautsMain = true;
}
function updateValue(th) {
  var layer = th.parentNode.parentNode.parentNode.parentNode;
  var layerName = layer.id;
  var fieldName = th.id.slice(5);

  if (th.type === "number") {
    var newValue = Number(th.value);
    if (aLayers[layerName]._verrou && /^(x|y|width|height)$/.test(fieldName)) { th.value = aLayers[layerName][fieldName]; TMErgo.montrerVerrou(aLayers[layerName]); return; }   // point 738
    // Point 5 : effacer le preset mémorisé dès qu'une valeur est modifiée manuellement
    if (aLayers[layerName]._appliedPreset !== undefined) {
      aLayers[layerName]._appliedPreset = null;
      // Remettre le select à "Sélectionner..."
      var presetsEl = document.getElementById("presets");
      if (presetsEl) presetsEl.value = "";
    }
    // Déplacement groupé
    if (fieldName === "x" || fieldName === "y") {
      var gc = layer.getElementsByClassName("groupcheck")[0];
      if (gc && gc.checked) {
        var diff = newValue - aLayers[layerName][fieldName];
        var allGroups = document.getElementsByClassName("groupcheck");
        for (var g = 0; g < allGroups.length; g++) {
          if (!allGroups[g].checked) continue;
          aLayers[allGroups[g].parentNode.id][fieldName] += diff;
        }
      }
    }
    // Hauteur figée pour min/max requirement
    if (fieldName === "height" && aLayers[layerName].lockedHeight) {
      return; // Ignorer toute modification de hauteur
    }
    // Ratio proportionnel
    if (arAlt[fieldName] && !reloading && aLayers[layerName].type !== "text") {
      var ratioLocked = document.getElementById(arAlt[fieldName][1]).checked;
      // Si hauteur figée, ne jamais modifier la hauteur même avec ratio
      if (ratioLocked && !(aLayers[layerName].lockedHeight && arAlt[fieldName][0] === "height")) {
        var otherValue = newValue * aLayers[layerName][arAlt[fieldName][0]] / aLayers[layerName][fieldName];
        otherValue = Math.round(otherValue * 1000) / 1000;
        if (otherValue && Math.abs(otherValue - Math.round(otherValue)) < 0.01) otherValue = Math.round(otherValue);
        aLayers[layerName][arAlt[fieldName][0]] = otherValue;
        document.getElementById("input" + arAlt[fieldName][0]).value = otherValue;
      }
    }
    aLayers[layerName][fieldName] = newValue;
    // Point 812 : « Taille » d'une description ou d'un texte d'effet tapée à la main : gardée quand le cadre ou le texte change.
    if (fieldName === "height" && !reloading && aLayers[layerName].type === "text" && window.TMErgo && TMErgo.noterTailleMain) TMErgo.noterTailleMain(aLayers[layerName]);
  } else if (th.type === "checkbox") {
    aLayers[layerName][fieldName] = th.checked;
    // Persister l'état du ratio fixe par calque
    if (th.id === "lar") { aLayers[layerName].lockedRatio = th.checked; }
    // Figer/dégeler la hauteur pour min/max requirement
    if (th.id === "inputlockedHeight") {
      aLayers[layerName].lockedHeight = th.checked;
      var ihEl = document.getElementById("inputheight");
      if (ihEl) ihEl.disabled = th.checked;
    }
  } else {
    if (th.id === "inputfont") { choisirPolice(aLayers[layerName], th.value); drawProject(); debounceSaveHistory(); return; }
    // Point 2 (13 décembre) : alignement de la description / du texte d'action, gardé par la mise en page automatique.
    if (th.id === "inputjustify" && window.TMErgo && TMErgo.setAlign && TMErgo.setAlign(layerName, th.value)) { drawProject(); debounceSaveHistory(); return; }
    if (th.id === "inputdata" && !reloading && aLayers[layerName].type === "text") noterSauts(aLayers[layerName], aLayers[layerName].data, th.value);
    // Point 283 : le texte d'ambiance passe de 2 lignes à 1 (ou l'inverse) : il se cale et sa petite ligne le suit.
    if (th.id === "inputdata" && !reloading && window.TMErgo && TMErgo.poserTexteAmbiance && TMErgo.roles().flavor === layerName) {
      TMErgo.poserTexteAmbiance(aLayers[layerName], th.value);
      var iyA = document.getElementById("inputy"); if (iyA) iyA.value = aLayers[layerName].y;
    } else aLayers[layerName][fieldName] = th.value;
  }
  drawProject();
  // saveToHistory est appelé uniquement sur les actions structurelles, pas à chaque valeur
  debounceSaveHistory();
}

function setPresets(th) {
  var selVal = document.getElementById("presets").value;
  if (!selVal) return;
  var sel      = Number(selVal.slice(9));
  var layerDom = th.parentNode.parentNode.parentNode.parentNode;
  var layer    = aLayers[layerDom.id];
  var dName    = "";
  if      (layer.type === "block")      dName = blockList[layer.iNum].putUnder;
  else if (layer.type === "text")       dName = "text";
  else if (layer.type === "production") dName = "production";
  else if (layer.type === "line")       dName = "line";
  if (!dName || !blockDefaults[dName]) return;

  reloading = true;
  for (var v in blockDefaults[dName][sel]) {
    if (v === "label") continue;
    var el = document.getElementById("input" + v);
    if (!el) continue;
    el.value = blockDefaults[dName][sel][v];
    if (dName === "tiles") reloading = false;
    updateValue(el);
  }
  if (dName === "templates") {
    aLayers["dragdropdiv0"].height = blockDefaults[dName][sel].height;
    aLayers["dragdropdiv0"].width  = blockDefaults[dName][sel].width;
  }
  reloading = false;
  // Point 5 : mémoriser le preset appliqué
  layer._appliedPreset = blockDefaults[dName][sel].label;
  if (window.TMErgo) TMErgo.afterPreset(layerDom.id, dName, blockDefaults[dName][sel]);
  drawProject();
}

// Point 10/14 : appliquer mode Normal ou Prérequis pour globalparameters et tiles
function applyGPMode(layerId, isRequisite) {
  var layer = aLayers[layerId];
  if (!layer) return;
  var preset = null;
  if (layer._gpSrc) {
    // Paramètre global
    var idx = 0;
    if (layer._gpSrc === "temperature") idx = 2;
    else if (layer._gpSrc === "venus")  idx = 4;
    preset = isRequisite ? blockDefaults.globalparameters[idx+1] : blockDefaults.globalparameters[idx];
  } else if (layer._tileSrc !== undefined) {
    // Tuile — ratio proportionnel basé sur les dimensions corps de carte
    if (isRequisite) {
      // Mémoriser les dimensions corps de carte si pas encore fait
      if (layer._bodyWidth === undefined) {
        layer._bodyWidth  = layer.width;
        layer._bodyHeight = layer.height;
      }
      var bw = layer._bodyWidth;
      var bh = layer._bodyHeight;
      layer.x      = 284;
      layer.y      = 97;
      // Largeur fixée à 80, hauteur proportionnelle (ratio non forcé)
      layer.width  = 80;
      layer.height = (bw > 0) ? Math.round(bh * (80 / bw)) : 80;
      layer.obg    = false; // jamais activé en prérequis
      layer._appliedPreset = "Prérequis";
      var ixEl = document.getElementById("inputx");      if (ixEl) ixEl.value = layer.x;
      var iyEl = document.getElementById("inputy");      if (iyEl) iyEl.value = layer.y;
      var iwEl = document.getElementById("inputwidth");  if (iwEl) iwEl.value = layer.width;
      var ihEl = document.getElementById("inputheight"); if (ihEl) ihEl.value = layer.height;
      drawProject(); saveToHistory(); return;
    } else {
      // Standard tile : restaurer dimensions corps de carte
      if (layer._bodyWidth !== undefined) {
        layer.width  = layer._bodyWidth;
        layer.height = layer._bodyHeight;
      }
      layer.x = 393; layer.y = 448;
      layer.obg = false;
      layer._appliedPreset = "Corps de carte";
      var ixEl2 = document.getElementById("inputx"); if (ixEl2) ixEl2.value = layer.x;
      var iyEl2 = document.getElementById("inputy"); if (iyEl2) iyEl2.value = layer.y;
      var iwEl2 = document.getElementById("inputwidth"); if (iwEl2) iwEl2.value = layer.width;
      var ihEl2 = document.getElementById("inputheight"); if (ihEl2) ihEl2.value = layer.height;
      drawProject(); saveToHistory(); return;
    }
  }
  if (preset) {
    if (preset.x      !== undefined) { layer.x      = preset.x;      var el = document.getElementById("inputx");      if(el) el.value = preset.x; }
    if (preset.y      !== undefined) { layer.y      = preset.y;      var el2 = document.getElementById("inputy");     if(el2) el2.value = preset.y; }
    if (preset.width  !== undefined) { layer.width  = preset.width;  var el3 = document.getElementById("inputwidth"); if(el3) el3.value = preset.width; }
    if (preset.height !== undefined) { layer.height = preset.height; var el4 = document.getElementById("inputheight");if(el4) el4.value = preset.height; }
    // obg toujours false en prérequis
    if (isRequisite) {
      layer.obg = false;
    } else if (preset.obg !== undefined) {
      layer.obg = preset.obg; layer.obgSize = preset.obgSize || 6;
    }
    layer._appliedPreset = preset.label;
  }
  drawProject();
  saveToHistory();
}


// ============================================================
// BOUTONS CORPS DE CARTE / PRÉREQUIS — tags, resources, parties, misc ciblés
// ============================================================
var REQ_RATIO = 66 / 142; // ratio de réduction tuile standard → prérequis

// Positions prérequis différenciées par type d'élément
var REQ_POS_RESOURCES  = { x: 289, y: 100 };
var REQ_POS_BADGES     = { x: 284, y: 97  };
var REQ_POS_MEGACREDIT = { x: 276, y: 87, width: 67, height: 67 };
var REQ_POS_CHAIRMAN   = { x: 279, y: 86, width: 55, height: 70 };
var REQ_POS_TR         = { x: 273, y: 86, width: 89, height: 66 };

function getReqPosForLayer(layer) {
  // Megacredit
  if (layer._miscReqSrc === "megacredit") return REQ_POS_MEGACREDIT;
  // Chairman et party_leader
  if (layer._miscReqSrc === "delegate" || layer._miscReqSrc === "chairman" || layer._miscReqSrc === "party_leader") return REQ_POS_CHAIRMAN;
  // TR (ressource)
  if (layer._resSrc === "TR") return REQ_POS_TR;
  // Badges (tags)
  if (layer._tagSrc) return REQ_POS_BADGES;
  // Ressources et reste (delegate, influence, parties)
  return REQ_POS_RESOURCES;
}

function applyBodyReqMode(layerId, isRequisite) {
  var layer = aLayers[layerId];
  if (!layer) return;

  if (isRequisite) {
    // Mémoriser les dimensions corps de carte si pas encore fait
    if (layer._bodyWidth === undefined) {
      layer._bodyWidth  = layer.width;
      layer._bodyHeight = layer.height;
    }
    var reqPos = getReqPosForLayer(layer);
    layer.x   = reqPos.x;
    layer.y   = reqPos.y;
    // Si la position définit une taille fixe, l'appliquer directement
    if (reqPos.width !== undefined) {
      layer.width  = reqPos.width;
      layer.height = reqPos.height;
    } else {
      var bw = layer._bodyWidth;
      var bh = layer._bodyHeight;
      layer.width  = Math.round(bw * REQ_RATIO);
      layer.height = Math.round(bh * REQ_RATIO);
    }
    layer.obg    = false;
    layer._appliedPreset = "Prérequis";
  } else {
    // Retour au corps de carte
    if (layer._bodyWidth !== undefined) {
      layer.width  = layer._bodyWidth;
      layer.height = layer._bodyHeight;
    }
    var c = document.getElementById("cmcanvas");
    layer.x = Math.round(c.width  / 2);
    layer.y = Math.round(c.height / 2);
    layer.obg = false;
    layer._appliedPreset = "Corps de carte";
  }

  var ixEl = document.getElementById("inputx");      if (ixEl) ixEl.value = layer.x;
  var iyEl = document.getElementById("inputy");      if (iyEl) iyEl.value = layer.y;
  var iwEl = document.getElementById("inputwidth");  if (iwEl) iwEl.value = layer.width;
  var ihEl = document.getElementById("inputheight"); if (ihEl) ihEl.value = layer.height;

  drawProject();
  saveToHistory();
}

function applyVPMode(layerId, isNegative) {
  var layer = aLayers[layerId];
  if (!layer || layer._vpSrc === undefined) return;
  var is4vp = (layer._vpSrc === "4");
  var newX, newY;
  if (is4vp) {
    newX = isNegative ? 566 : 533;
    newY = 833;
  } else {
    newX = isNegative ? 562 : 542;
    newY = 836;
  }
  layer.x = newX; layer.y = newY;
  layer.width = 223; layer.height = 223;
  layer._appliedPreset = isNegative ? "Négatif" : "Positif";
  var ixEl = document.getElementById("inputx");      if (ixEl) ixEl.value = newX;
  var iyEl = document.getElementById("inputy");      if (iyEl) iyEl.value = newY;
  var iwEl = document.getElementById("inputwidth");  if (iwEl) iwEl.value = 223;
  var ihEl = document.getElementById("inputheight"); if (ihEl) ihEl.value = 223;
  drawProject();
  saveToHistory();
}

// ---------- Barré (session 7, point 240) ----------
// Une croix noire sur n'importe quelle icône posée (NT barré de Préservationnisme), option du calque comme « Contour jaune ».
function supportsBarre(layer) {
  if (!layer || layer.type !== "block" || !blockList[layer.iNum]) return false;
  var b = blockList[layer.iNum];
  return !b.hidden && b.putUnder !== "templates" && b.putUnder !== "requisites";
}
// Point 716 : la pastille « PV −? » se barre comme sur la carte « Corruption » de Julien : deux traits rouges fins, effilés, qui dépassent un peu.
function estPvInconnu(l) { var b = l && l.type === "block" && blockList[l.iNum]; return !!b && b.putUnder === "misc" && b.src === "vp_negatif_inconnu"; }
function drawBarreRouge(ctx, x, y, w, h) {
  function trait(x1, y1, x2, y2, e1, e2) {   // e1, e2 : épaisseur à chaque bout
    var dx = x2 - x1, dy = y2 - y1, d = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / d / 2, ny = dx / d / 2;
    ctx.beginPath(); ctx.moveTo(x1 + nx * e1, y1 + ny * e1); ctx.lineTo(x2 + nx * e2, y2 + ny * e2); ctx.lineTo(x2 - nx * e2, y2 - ny * e2); ctx.lineTo(x1 - nx * e1, y1 - ny * e1); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(x1, y1, e1 / 2, 0, 2 * Math.PI); ctx.arc(x2, y2, e2 / 2, 0, 2 * Math.PI); ctx.fill();
  }
  var m = Math.min(w, h);
  ctx.save(); ctx.fillStyle = "#e30613";
  trait(x + w * 0.10, y + h * 0.10, x + w * 0.90, y + h * 0.90, m * 0.024, m * 0.034);
  trait(x + w * 0.10, y + h * 0.91, x + w * 0.91, y + h * 0.09, m * 0.030, m * 0.046);
  ctx.restore();
}
// Bouton « Barrer » de la petite barre de la pastille (second clic : l'enlève). Même champ que « Barré » du panneau du calque.
function basculerBarre(id) {
  var l = aLayers[id]; if (!l) return;
  if (l.barre) delete l.barre; else l.barre = true;
  var cb = document.getElementById("inputbarre"); if (cb && selectedLayerId === id) { cb.checked = !!l.barre; if (typeof syncBascules === "function") syncBascules(); }
  drawProject(); saveToHistory();
}
function drawBarre(ctx, layer) {
  var w = Number(layer.width) || 0, h = Number(layer.height) || 0; if (!(w > 0 && h > 0)) return;
  var m = Math.min(w, h), lw = Math.max(3, m * 0.09), x = layer.x, y = layer.y;
  if (estPvInconnu(layer)) { drawBarreRouge(ctx, x, y, w, h); return; }
  ctx.save();
  ctx.strokeStyle = "#000"; ctx.lineWidth = lw; ctx.lineCap = "butt";
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y + h); ctx.moveTo(x + w, y); ctx.lineTo(x, y + h); ctx.stroke();
  ctx.restore();
}
// ---------- Contour jaune (tuiles et ressources) ----------
// Même principe que « Fond autres » : une case à cocher sur le calque, rien à dessiner à la main.
// Tuile = hexagone jaune décollé de la tuile ; ressource / M€ = cadre jaune collé au carré.
function supportsYellowOutline(layer) {
  if (!layer || layer.type !== "block" || !blockList[layer.iNum]) return false;
  var b = blockList[layer.iNum];
  if (b.hidden) return false;
  // Point 197 : sur une tuile spéciale, « Fond jaune » (petit menu) remplace « Contour jaune » ; un ancien projet qui l'a coché le garde.
  if (b.putUnder === "tiles" && isTuileSpeciale(layer) && !layer.yob) return false;
  if (b.putUnder === "tiles") return b.src !== "colony" && b.src !== "trade";
  return b.putUnder === "resources" || (b.putUnder === "misc" && b.src === "megacredit");
}
function defaultYobSize(layer) { return 5; }
function drawYellowOutline(ctx, layer) {
  var b = blockList[layer.iNum];
  var sz = layer.yobSize !== undefined ? Number(layer.yobSize) : defaultYobSize(layer);
  if (!(sz > 0)) return;
  ctx.save();
  ctx.strokeStyle = "#ffeb00";
  ctx.lineWidth = sz;
  ctx.lineJoin = "miter";
  if (b.putUnder === "tiles") {
    // Forêt et cité hors Mars : l'image contient un badge à droite, l'hexagone n'occupe que la partie gauche.
    var nat = b.obj && b.obj.naturalWidth ? b.obj.naturalWidth : 0;
    var hexW = (nat > 450) ? layer.width * 414 / nat : layer.width;
    var d = Math.max(3, sz * 0.8) + sz / 2;
    var cx = layer.x + hexW / 2, cy = layer.y + layer.height / 2;
    var a = hexW / 2 + d, h = layer.height / 2 + d * 1.1547;
    ctx.beginPath();
    ctx.moveTo(cx, cy - h);
    ctx.lineTo(cx + a, cy - h / 2);
    ctx.lineTo(cx + a, cy + h / 2);
    ctx.lineTo(cx, cy + h);
    ctx.lineTo(cx - a, cy + h / 2);
    ctx.lineTo(cx - a, cy - h / 2);
    ctx.closePath();
    ctx.stroke();
  } else {
    var o = sz / 2;
    ctx.strokeRect(layer.x - o, layer.y - o, layer.width + sz, layer.height + sz);
  }
  ctx.restore();
}

// ---------- Fond jaune des tuiles spéciales (point 197, 16 décembre) ----------
// Bouton « Fond jaune » du petit menu de la tuile : la forme jaune officielle entoure la tuile ET son bonus d'adjacence,
// posé dessous, à cheval sur la pointe basse (comme sur les cartes Arès). Le bonus est lié au Fond jaune : coupé, il disparaît.
// Bonus fixe de chaque tuile : champ « adj » de sa fiche dans js/catalogue.js ; l'utilisateur peut le changer (layer._sm.fjb,
// "-" = aucun bonus). Remplace l'ancien « Contour jaune » sur ces tuiles (un ancien projet avec yob reste ouvrable et dessiné).
var FJ_IMG = { megacredit: "misc/megacredit" };
// Bonus proposés dans le petit menu (valeur, libellé).
var FJ_CHOIX = [["-", "aucun"], ["steel", "1 acier"], ["titanium", "1 titane"], ["steel/titanium", "1 acier ou 1 titane"], ["plant", "1 plante"],
  ["microbe", "1 microbe"], ["animal", "1 animal"], ["plant+microbe", "1 plante et 1 microbe"], ["heat*2", "2 chaleurs"], ["power", "1 énergie"],
  ["power*2", "2 énergies"], ["heat", "1 chaleur"], ["megacredit:1", "1 M€"], ["megacredit:2", "2 M€"], ["card", "1 carte"], ["floater", "1 flotteur"],
  ["data", "1 donnée"], ["asteroid", "1 astéroïde"], ["asteroid+steel", "1 astéroïde et 1 acier"], ["megacredit:3", "3 M€"],
  // Habillage 14 : malus (fond rouge). « -ressource » = le joueur qui place une tuile adjacente perd cette ressource, si possible.
  ["megacredit:-1", "malus −1 M€ (fond rouge)"], ["megacredit:-2", "malus −2 M€ (fond rouge)"], ["megacredit:-3", "malus −3 M€ (fond rouge)"],
  ["-wild", "malus : perdre 1 ressource au choix (fond rouge)"], ["-microbe+-plant", "malus : perdre 1 microbe et 1 plante (fond rouge)"]];
function isTuileSpeciale(layer) {
  if (!layer || layer.type !== "block" || !blockList[layer.iNum]) return false;
  var b = blockList[layer.iNum];
  return b.putUnder === "tiles" && !b.hidden && (b.folder === "special_tiles" || b.folderOwner === "special_tiles");
}
// Point 202 : tuiles spéciales bleues = logo foncé par défaut ; « Logo blanc » (petit menu de la tuile posée) affiche
// l'image sœur « <tuile>_logo_blanc.png ». Même élément, même clé : aucune nouvelle icône dans la barre de gauche.
var LOGO_BLANC_TUILES = { sp_ocean_farm: 1, sp_ocean_sanctuary: 1, sp_oceanic_city: 1 };
var _logoBlancImgs = {};
function tuileLogoBlancOk(layer) { return isTuileSpeciale(layer) && !!LOGO_BLANC_TUILES[blockList[layer.iNum].src]; }
function chargerLogoBlanc(k) {
  var im = _logoBlancImgs[k];
  if (!im) {
    im = _logoBlancImgs[k] = new Image();
    im.onload = function () { if (typeof drawProject === "function") drawProject(); };
    im.src = "tiles/" + k + "_logo_blanc.png";
  }
  return im;
}
function imageTuile(layer, img) {
  // Habillage 14 : tuile Radioactif réglée sur « 2 » = image sœur sp_radioactive_2.png (même élément, même clé).
  if (tuileRadioactiveOk(layer) && radioChiffre(layer) === 2) { var r2 = chargerTuileSoeur("sp_radioactive_2"); return r2.complete && r2.naturalWidth ? r2 : img; }
  if (!(layer && layer._sm && layer._sm.lb) || !tuileLogoBlancOk(layer)) return img;
  var im = chargerLogoBlanc(blockList[layer.iNum].src);
  return im.complete && im.naturalWidth ? im : img;
}
function chargerTuileSoeur(nom) {
  var im = _logoBlancImgs["@" + nom];
  if (!im) {
    im = _logoBlancImgs["@" + nom] = new Image();
    im.onload = function () { if (typeof drawProject === "function") drawProject(); };
    im.src = "tiles/" + nom + ".png";
  }
  return im;
}
// ---------- Habillage 14 (point 193) : tuile Radioactif (chiffre 1 ou 2) et mini icône des tuiles spéciales ----------
// _sm.rn : chiffre de la tuile Radioactif (absent = 1). Le malus d'adjacence suit : −1 M€ pour 1, −2 M€ pour 2.
function tuileRadioactiveOk(layer) { return isTuileSpeciale(layer) && blockList[layer.iNum].src === "sp_radioactive"; }
function radioChiffre(layer) { return layer && layer._sm && Number(layer._sm.rn) === 2 ? 2 : 1; }
// _sm.mi : petite icône en haut à gauche de la tuile (comme sur les tuiles Arès) : « ville », « foret » ou « ocean » (absent = aucune).
// Images hors catalogue tiles/sp_mini_<nom>.png : rien de nouveau dans la barre de gauche.
var MINI_TUILE = [["", "aucune"], ["ville", "ville"], ["foret", "forêt"], ["ocean", "océan (posée sur un océan)"]];
function miniTuile(layer) { var v = layer && layer._sm && layer._sm.mi; return (v === "ville" || v === "foret" || v === "ocean") ? v : ""; }
function drawMiniTuile(ctx, layer) {
  var v = miniTuile(layer); if (!v || !isTuileSpeciale(layer)) return;
  var im = chargerTuileSoeur("sp_mini_" + v); if (!(im.complete && im.naturalWidth)) return;
  var w = Number(layer.width) || 0, h = Number(layer.height) || 0; if (!(w > 0 && h > 0)) return;
  var mw = w * 0.17, mh = mw * im.naturalHeight / im.naturalWidth;
  ctx.drawImage(im, layer.x + w * 0.20 - mw / 2, layer.y + h * 0.27 - mh / 2, mw, mh);
}
function fondJauneActif(layer) { return !!(isTuileSpeciale(layer) && layer._sm && layer._sm.fj); }
function fondJauneSpec(layer) {
  var sm = layer._sm || {};
  if (typeof sm.fjb === "string" && sm.fjb) return sm.fjb === "-" ? "" : sm.fjb;
  if (tuileRadioactiveOk(layer)) return "megacredit:-" + radioChiffre(layer);   // habillage 14
  return blockList[layer.iNum].adj || "";
}
// "plant+microbe" -> [{res:"plant"}, {res:"microbe", sep:"+"}] ; "heat*2" -> 2 icônes ; "megacredit:2" -> M€ chiffré.
function parseAdj(spec) {
  var out = [];
  String(spec || "").split(/(?=[+\/])/).forEach(function (part) {
    var sep = part.charAt(0) === "+" || part.charAt(0) === "/" ? part.charAt(0) : "";
    var t = sep ? part.slice(1) : part; if (!t) return;
    // Habillage 14 : « -ressource » = malus (le joueur perd cette ressource), dessiné sur fond rouge.
    var m = /^(-)?([a-z_]+)(?:\*(\d+))?(?::(-?\d+))?$/.exec(t); if (!m) return;
    out.push({ res: m[2], rep: m[3] ? Number(m[3]) : 1, mc: m[4] !== undefined ? Number(m[4]) : null, sep: sep, perte: !!m[1] });
  });
  return out;
}
function fondJauneImg(res) {
  var n = Catalogue.numero(FJ_IMG[res] || ("resources/" + res)); if (n < 0) return null;
  var b = blockList[n]; if (!b.obj) fetchBlock(n);
  return b.obj && b.obj.complete && b.obj.naturalWidth ? b.obj : null;
}
// Géométrie : hexagone jaune élargi autour de la tuile + cadre autour des icônes de bonus, à cheval sur la pointe basse.
function fondJauneGeom(layer) {
  var w = Number(layer.width) || 0, h = Number(layer.height) || 0, x = Number(layer.x) || 0, y = Number(layer.y) || 0;
  if (!(w > 0 && h > 0)) return null;
  var b = w * 0.085, cx = x + w / 2, cy = y + h / 2;
  var hex = { cx: cx, cy: cy, a: w / 2 + b, r: h / 2 + b * 1.1547 };
  var items = parseAdj(fondJauneSpec(layer)), icons = [], slashes = [], n = 0, rouge = false;
  items.forEach(function (it) { n += it.rep; if ((it.mc !== null && it.mc < 0) || it.perte) rouge = true; });
  var s = n > 2 ? w * 0.34 : w * 0.40, gap = s * 0.04, sl = s * 0.42, tw = 0;
  items.forEach(function (it, k) { if (k && it.sep === "/") tw += sl; else if (k) tw += gap; tw += it.rep * s + (it.rep - 1) * gap; });
  var x0 = cx - tw / 2, yi = y + h * 0.86, cur = x0;
  items.forEach(function (it, k) {
    if (k && it.sep === "/") { slashes.push({ x: cur, y: yi, w: sl, s: s }); cur += sl; } else if (k) cur += gap;
    for (var r = 0; r < it.rep; r++) { icons.push({ res: it.res, mc: it.mc, x: cur, y: yi, s: s }); cur += s + (r < it.rep - 1 ? gap : 0); }
  });
  var fb = b * 0.75, frame = icons.length ? { x: x0 - fb, y: yi - fb, w: tw + 2 * fb, h: s + 2 * fb } : null;
  var bx = { x: cx - hex.a, y: cy - hex.r, w: 2 * hex.a, h: 2 * hex.r };
  if (frame) { var x2 = Math.max(bx.x + bx.w, frame.x + frame.w), y2 = Math.max(bx.y + bx.h, frame.y + frame.h); bx.x = Math.min(bx.x, frame.x); bx.y = Math.min(bx.y, frame.y); bx.w = x2 - bx.x; bx.h = y2 - bx.y; }
  return { b: b, hex: hex, icons: icons, slashes: slashes, frame: frame, box: bx, rouge: rouge };
}
function fondJauneBox(layer) { if (!fondJauneActif(layer)) return null; var g = fondJauneGeom(layer); return g ? g.box : null; }
function fjPath(ctx, g, grow) {
  var hx = g.hex, a = hx.a + grow, r = hx.r + grow * 1.1547;
  ctx.moveTo(hx.cx, hx.cy - r); ctx.lineTo(hx.cx + a, hx.cy - r / 2); ctx.lineTo(hx.cx + a, hx.cy + r / 2);
  ctx.lineTo(hx.cx, hx.cy + r); ctx.lineTo(hx.cx - a, hx.cy + r / 2); ctx.lineTo(hx.cx - a, hx.cy - r / 2); ctx.closePath();
  if (g.frame) { var f = g.frame; ctx.rect(f.x - grow, f.y - grow, f.w + 2 * grow, f.h + 2 * grow); }
}
// Sous la tuile : la forme jaune (rouge pour un malus, Zone nucléaire), avec un fin bord plus foncé.
function drawFondJaune(ctx, layer) {
  var g = fondJauneGeom(layer); if (!g) return;
  var o = Math.max(1, g.b * 0.12);
  ctx.save();
  ctx.beginPath(); fjPath(ctx, g, o); ctx.fillStyle = g.rouge ? "#7a0b0b" : "#c9a200"; ctx.fill("nonzero");
  ctx.beginPath(); fjPath(ctx, g, 0); ctx.fillStyle = g.rouge ? "#e3201b" : "#ffe500"; ctx.fill("nonzero");
  ctx.restore();
}
// Par-dessus la tuile : les icônes du bonus (M€ chiffré, « / » entre deux choix).
function drawFondJauneBonus(ctx, layer) {
  var g = fondJauneGeom(layer); if (!g || !g.icons.length) return;
  ctx.save();
  g.icons.forEach(function (ic) {
    var img = fondJauneImg(ic.res);
    if (img) ctx.drawImage(img, ic.x, ic.y, ic.s, ic.s);
    if (ic.mc !== null) {
      var txt = ic.mc < 0 ? "−" + Math.abs(ic.mc) : String(ic.mc), fs = ic.s * (txt.length > 2 ? 0.46 : txt.length > 1 ? 0.5 : 0.62);
      ctx.font = "normal normal " + Math.round(fs) + "px Prototype"; ctx.fillStyle = "#000"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(txt, ic.x + ic.s / 2, ic.y + ic.s / 2 + fs * 0.06);
    }
  });
  g.slashes.forEach(function (sl) {
    ctx.strokeStyle = "#000"; ctx.lineWidth = Math.max(2, sl.s * 0.07); ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(sl.x + sl.w * 0.72, sl.y + sl.s * 0.18); ctx.lineTo(sl.x + sl.w * 0.28, sl.y + sl.s * 0.82); ctx.stroke();
  });
  ctx.restore();
}
// Phrase de la description automatique : « Elle offre un bonus d’adjacence de 1 plante et 1 microbe. »
function fondJaunePhrase(layer, motRes) {
  if (!fondJauneActif(layer)) return "";
  var items = parseAdj(fondJauneSpec(layer)); if (!items.length) return "";
  if (items.length === 1 && items[0].res === "megacredit" && items[0].mc !== null && items[0].mc < 0)
    return "Les joueurs doivent payer " + Math.abs(items[0].mc) + " M€ lorsqu’ils placent une tuile adjacente à celle-ci";
  var perte = items.some(function (it) { return it.perte; });
  var parts = [];
  items.forEach(function (it) {
    var q;
    if (it.res === "megacredit") q = (it.mc !== null ? Math.abs(it.mc) : it.rep) + " M€";
    else if (it.res === "card") q = it.rep + (it.rep > 1 ? " cartes" : " carte") + " à piocher";
    else if (it.res === "wild" && it.perte) q = it.rep > 1 ? it.rep + " ressources de son choix" : "une ressource de son choix";
    else { var f = motRes(it.res); q = it.rep + " " + (it.rep > 1 ? f[1] : f[0]); }
    parts.push({ q: q, sep: it.sep });
  });
  var txt = parts[0].q;
  for (var k = 1; k < parts.length; k++) txt += (parts[k].sep === "/" ? " ou " : " et ") + parts[k].q;
  // Habillage 14 (point 192) : malus de ressources (Défluxeur radiatif, Zone d’évacuation).
  if (perte) return "Le joueur qui place une tuile adjacente à celle-ci perd, si possible, " + txt;
  return "Elle offre un bonus d’adjacence de " + txt;
}

function addBlock(th) {
  var layer = {type:"block", name:"", iNum:0, x:0, y:0, width:0, height:0, params:"allimages"};
  var myIndex = (typeof th === "string" || typeof th === "number") ? th : this.id.slice(5);
  layer.iNum = Number(myIndex);
  // Refonte de l'import (point 8) : une icône inconnue sélectionnée est remplacée par l'élément cliqué.
  if (!reloading && window.TMImport && TMImport.interceptAdd) { var _remplace = TMImport.interceptAdd(layer.iNum); if (_remplace) return _remplace; }
  var thisBlock = blockList[layer.iNum];

  if (thisBlock.otherbg) {
    layer.params += " " + thisBlock.otherbg;
    layer.obg = false;
    // VP blank (fond VP) : épaisseur par défaut = 2, sinon 6
    layer.obgSize = (thisBlock.src === "blank") ? 2 : obgDefaut(layer);
  }
  if (blockDefaults[thisBlock.putUnder]) layer.params += " allpreset";

  // Point 282 (18 décembre) : un encadré Minimum / Maximum GLISSÉ depuis la barre de gauche est un calque libre (déplaçable,
  // redimensionnable, partout sur la carte : zone Effet d'une carte bleue…). Il ne remplace pas le prérequis du haut,
  // qui reste le calque automatique verrouillé (cliqué). Champ facultatif _reqLibre (anciens RAW : absent = comme avant).
  var reqLibre = thisBlock.putUnder === "requisites" && (thisBlock.src === "max_big" || thisBlock.src === "min_medium") && window.TMErgo && TMErgo.dropping;
  if (reqLibre) { layer._reqLibre = true; layer.locked = false; layer.lockedRatio = false; layer.lockedHeight = true; }
  // Point 310 (24 décembre 2026) : à l'ouverture d'une carte gardée, l'encadré est relu tel quel, à sa place dans l'ordre des calques.
  // Avant, chaque encadré relu effaçait le précédent : une carte avec un prérequis en haut ET un encadré dans l'effet en perdait un.
  else if (thisBlock.putUnder === "requisites" && _chargementFidele) layer.locked = true;
  // Point 8 : Exclusivité pour les prérequis (un seul à la fois). Point 310 : l'encadré libre posé à la main (_reqLibre) n'est pas
  // le prérequis de la carte : ni un nouveau prérequis ni « Sans prérequis » ne l'enlèvent.
  else if (thisBlock.putUnder === "requisites") {
    if (!reloading && window.TMErgo && TMErgo.libererHorsPrerequis) TMErgo.libererHorsPrerequis();
    var layerDivs2 = document.getElementsByClassName("divRec");
    for (var ri = layerDivs2.length - 1; ri >= 0; ri--) {
      var rl = aLayers[layerDivs2[ri].id];
      if (rl && rl.type === "block" && blockList[rl.iNum] && blockList[rl.iNum].putUnder === "requisites" && !rl._reqLibre) {
        // Retirer le domParams si attaché à ce calque
        if (domParams.parentNode === layerDivs2[ri]) layerDivs2[ri].removeChild(domParams);
        delete aLayers[layerDivs2[ri].id];
        layerDivs2[ri].parentNode.removeChild(layerDivs2[ri]);
        break;
      }
    }
    layer.locked = true;
    layer._insertAtThird = true; // flag pour insertion en 3ème position
  }

  // Point 15 : Logique VP. Points 44 à 48 (après PR 43) : une seule pastille, le signe « − » est une bascule,
  // une valeur fixe remplace le « par X », une valeur posée sans fond apporte le fond (voir TMErgo.vpBeforeAdd).
  if (thisBlock.putUnder === "VPs") {
    var _vpAv = window.TMErgo && TMErgo.vpBeforeAdd ? TMErgo.vpBeforeAdd(thisBlock.src, reloading) : null;
    if (_vpAv === "off") return null;
    // Points 120 et 121 (habillage 7) : élément PV GLISSÉ sur la carte = nouvelle icône PV libre (fond PV + _pvLibre),
    // calque non verrouillé ; le PV natif n'est pas touché (voir js/ergo/pv-libre.js).
    if (_vpAv === "libre" && TMErgo.pvLibreNouveau) { TMErgo.pvLibreNouveau(layer, thisBlock.src); thisBlock = blockList[layer.iNum]; }
    else layer.locked = true;
  }

  // Point 6 & 8 & 10 & 14 : masquer le menu preset pour ressources, tuiles, globalparameters, VPs
  // (on laisse allpreset dans params mais on le masque via un flag)
  var noPresetMenu = ["resources","tiles","globalparameters","requisites","VPs"].indexOf(thisBlock.putUnder) !== -1;
  if (noPresetMenu) {
    layer._hidePresetMenu = true;
  }

  // Flag VP pour boutons Positif/Négatif
  if (thisBlock.putUnder === "VPs" && !layer._pvLibre) {
    var isVPValueBlock = ["1_for","1","2_for","2","3","4","5"].indexOf(thisBlock.src) !== -1;
    if (isVPValueBlock) {
      layer._vpSrc = thisBlock.src;
    }
  }

  // Flags Corps/Prérequis pour tags, resources, parties, misc ciblés
  if (thisBlock.putUnder === "tags") {
    layer._tagSrc = true;
  }
  if (thisBlock.putUnder === "resources") {
    layer._resSrc = thisBlock.src;
  }
  if (thisBlock.putUnder === "parties") {
    layer._partySrc = true;
  }
  var MISC_REQ_SRCS = ["megacredit","delegate","chairman","party_leader","influence"];
  if (thisBlock.putUnder === "misc" && MISC_REQ_SRCS.indexOf(thisBlock.src) !== -1) {
    layer._miscReqSrc = thisBlock.src;
  }

  applyDefaultPreset(layer, thisBlock.putUnder, thisBlock.src);

  // Point 6 : presets auto pour Card et TR dans ressources
  if (thisBlock.putUnder === "resources") {
    if (thisBlock.src === "card") {
      var cardP = blockDefaults.resources[1];
      layer.x = cardP.x; layer.y = cardP.y; layer.width = cardP.width; layer.height = cardP.height;
      layer._appliedPreset = "Card";
    } else if (thisBlock.src === "TR") {
      var trP = blockDefaults.resources[2];
      layer.x = trP.x; layer.y = trP.y; layer.width = trP.width; layer.height = trP.height;
      layer._appliedPreset = "TR";
    }
  }

  // Presets auto pour prérequis
  if (thisBlock.putUnder === "requisites" && reqLibre) {
    var lp = blockDefaults.requisites[thisBlock.src === "max_big" ? 0 : 1];
    layer.width = lp.width; layer.height = lp.height; layer._appliedPreset = thisBlock.src === "max_big" ? "Max" : "Min";
  } else if (thisBlock.putUnder === "requisites") {
    if (thisBlock.src === "max_big") {
      var mp = blockDefaults.requisites[0];
      layer.x = mp.x; layer.y = mp.y; layer.width = mp.width; layer.height = mp.height;
      layer._appliedPreset = "Max";
      layer.lockedRatio = false;   // ratio fixe décoché
      layer.lockedHeight = true;   // hauteur figée
    } else if (thisBlock.src === "min_medium") {
      var mnp = blockDefaults.requisites[1];
      layer.x = mnp.x; layer.y = mnp.y; layer.width = mnp.width; layer.height = mnp.height;
      layer._appliedPreset = "Min";
      layer.lockedRatio = false;   // ratio fixe décoché
      layer.lockedHeight = true;   // hauteur figée
    } else if (thisBlock.src === "normal") {
      var nrp = blockDefaults.requisites[2];
      layer.x = nrp.x; layer.y = nrp.y; layer.width = nrp.width; layer.height = nrp.height;
      layer._appliedPreset = "No Req";
      layer.locked = true;         // no req : entièrement verrouillé
    }
  }

  // Point 10 : presets auto pour paramètres globaux (Corps de carte par défaut)
  if (thisBlock.putUnder === "globalparameters") {
    var gpIdx = 0;
    if (thisBlock.src === "temperature") gpIdx = 2;
    else if (thisBlock.src === "venus")  gpIdx = 4;
    var gp = blockDefaults.globalparameters[gpIdx];
    layer.x = gp.x; layer.y = gp.y; layer.width = gp.width; layer.height = gp.height;
    layer._appliedPreset = gp.label;
    // Ajouter boutons Normal/Prérequis via flag
    layer._gpSrc = thisBlock.src;
  }

  // Preset auto Positif pour VPs valeur
  if (thisBlock.putUnder === "VPs" && layer._vpSrc !== undefined) {
    var is4vpDef = (layer._vpSrc === "4");
    layer.x = is4vpDef ? 533 : 542;
    layer.y = is4vpDef ? 833 : 836;
    layer.width = 223; layer.height = 223;
    layer._appliedPreset = "Positif";
  }

  // Preset auto pour misc selon la src — position gérée par le wrap dans applyDefaultPreset
  if (thisBlock.putUnder === "misc") {
    var srcToLabel = {
      "megacredit":"MC", "arrow":"Arrow", "asterisc":"Asterisk", "bar":"Slash",
      "chairman":"Chairman", "colon":"Colon", "delegate":"Delegate", "effect":"Effect (bg)",
      "influence":"Influence", "party_leader":"Party Leader",
      "corp_tag_holder":"Tag Holder 0"
    };
    var mLabel = srcToLabel[thisBlock.src];
    if (mLabel) {
      for (var mdi = 0; mdi < blockDefaults.misc.length; mdi++) {
        if (blockDefaults.misc[mdi].label === mLabel) {
          layer._appliedPreset = mLabel;
          // Point 18 : Tag Holder et Effect BG centrés sur cartes verticales
          var cMisc = document.getElementById("cmcanvas");
          var isVertical = (cMisc.width === 826 && cMisc.height === 1126) || (cMisc.width < cMisc.height);
          if (isVertical && (mLabel === "Tag Holder 0" || mLabel === "Effect (bg)")) {
            layer.x = Math.round(cMisc.width / 2 - layer.width / 2);
            layer.y = Math.round(cMisc.height / 2 - layer.height / 2);
          }
          break;
        }
      }
    }
  }

  // Preset auto pour tuiles avec dimensions correctes selon le type
  if (thisBlock.putUnder === "tiles") {
    if (thisBlock.src === "colony" || thisBlock.src === "trade") {
      layer.width = 142; layer.height = 120;
    } else if (thisBlock.src === "greenery") {
      layer.width = 169; layer.height = 142;
    } else {
      if (!layer.width)  layer.width  = 142;
      if (!layer.height) layer.height = 142;
    }
    layer._appliedPreset = "Corps de carte";
    layer._tileSrc = thisBlock.src;
    // Mémoriser les dimensions corps de carte dès l'ajout
    layer._bodyWidth  = layer.width;
    layer._bodyHeight = layer.height;
  }

  if (layer._pvLibre && window.TMErgo && TMErgo.pvLibreTaille) TMErgo.pvLibreTaille(layer);   // point 120
  var newLayer = addLayer(thisBlock.text, layer);
  var newLayerId = lastLayerIdCore();   // l'ergonomie peut créer d'autres calques (texte du prérequis…) : on garde le bon
  if (!reloading && window.TMErgo) TMErgo.afterAddBlock(newLayerId, newLayer, thisBlock);
  saveToHistory();

  if (thisBlock.obj) {
    if (!newLayer.width)  newLayer.width  = thisBlock.obj.width;
    if (!newLayer.height) newLayer.height = thisBlock.obj.height;
    drawProject();
  } else {
    fetchBlock(layer.iNum);
  }

  // Point 2 : sélectionner automatiquement le calque nouvellement ajouté (s'il existe encore : un « / » rangé dans une boîte disparaît)
  var newDiv = document.getElementById(newLayerId);
  if (newDiv && !newDiv.classList.contains("selected")) {
    var insideDiv = newDiv.querySelector(".inside");
    if (insideDiv) insideDiv.onclick.call(insideDiv);
  }

  return newLayer;
}

function lastLayerIdCore() { return "dragdropdiv" + (ddcount - 1); }
// Identifiant d'un calque donné (un autre calque a pu être créé juste après lui, ex. l'icône d'extension automatique).
function layerIdOf(layer) { for (var k in aLayers) if (aLayers[k] === layer) return k; return lastLayerIdCore(); }

function addMegaTemplate() {
  if (this.id.slice(0,4) !== "mega") return;
  var mega = this.id.slice(4);
  if (!megaTemplates[mega]) return;
  document.getElementById("layerlist").innerHTML = "";
  ddcount = 0; aLayers = {}; tagCount = 0; undoHistory = []; undoIndex = -1;
  addLayer(t("layer_base"), {type:"base", color:"#ffffff", height:1126, width:826, params:"color"});
  loadFrom(megaTemplates[mega].layers, false, "modele");
}

// Point 69 (14 décembre) : bascule « MAJUSCULES / Normal » de chaque zone de texte. MAJUSCULES = affichage en majuscules
// + gras + police du texte officiel (point 65) ; Normal = retour à la police et à la graisse d'avant.
var CAPS_FONT = "RobotoCondensed";
try { if (document.fonts && document.fonts.load) document.fonts.load("bold 27px " + CAPS_FONT).then(function () { try { if (Object.keys(aLayers).length) drawProject(); } catch (e) { console.warn("[TM]", e); } }); } catch (e) { console.warn("[TM]", e); }
function setCaps(layer, on) {
  if (!layer || layer.type !== "text" || !!layer.caps === !!on) return;
  if (on) { layer._capsPrev = { font: layer.font, weight: layer.weight }; layer.caps = true; layer.font = CAPS_FONT; layer.weight = "bold"; }
  else { var p = layer._capsPrev || {}; layer.font = p.font && p.font !== CAPS_FONT ? p.font : "Pagella"; layer.weight = p.weight || "normal"; delete layer.caps; delete layer._capsPrev; }
}
function syncCapsBtn(layer) {
  var b = document.getElementById("btncaps"); if (!b || !layer) return;
  b.textContent = layer.caps ? "MAJUSCULES" : "Normal"; b.classList.toggle("on", !!layer.caps);
  var f = document.getElementById("inputfont"); if (f) f.value = layer.font;
  var w = document.getElementById("inputweight"); if (w) w.value = layer.weight;
}
// Point 295 : change la police d'un texte ; taille, couleur, place et casse ne changent pas.
// Point 737 : tous les textes. Un texte est aussi reconnu à sa police (prix, ambiance, description…) : son rôle est écrit avant d'en changer.
function choisirPolice(layer, nom) {
  if (nom === "+" && window.TMPolices) { TMPolices.choix(nom, layer); return; }
  var ajoutee = !(nom in fontList) && window.TMPolices && TMPolices.connue(nom);
  if (!layer || layer.type !== "text" || !(nom in fontList || ajoutee)) return;
  if (window.TMErgo && TMErgo.fixerRole) TMErgo.fixerRole(layer);
  layer.font = nom; if (ajoutee) delete layer.filename; else layer.filename = fontList[nom]; if (layer._capsPrev) layer._capsPrev.font = nom;
  if (window.TMErgo && TMErgo.apresPolice) TMErgo.apresPolice(layer);
  syncCapsBtn(layer);
  // Police pas encore chargée par le navigateur : la carte est redessinée dès qu'elle arrive.
  if (document.fonts && document.fonts.load) document.fonts.load((layer.style || "normal") + " " + (layer.weight || "normal") + " 28px \"" + nom + "\"").then(function (l) { if (l.length) { if (window.TMErgo && TMErgo.apresPolice) TMErgo.apresPolice(layer); drawProject(); } }).catch(function (e) { console.warn("[TM]", e); });
}
function toggleCaps(btn) {
  var id = selectedLayerId, layer = id ? aLayers[id] : null; if (!layer || layer.type !== "text") return;
  setCaps(layer, !layer.caps);
  syncCapsBtn(layer);
  if (window.TMErgo && TMErgo.refreshTexts) { try { TMErgo.refreshTexts(); } catch (e) { console.warn("[TM]", e); } }
  drawProject(); saveToHistory();
}
type2FuncList.text = addTextBox;
// Point 197 (habillage 16) : valeurs d'évitement de départ d'un nouveau calque de texte (champs facultatifs du RAW).
var EVIT_NOUVEAU = -12, EVIT_BORD_NOUVEAU = -4;
function evitNeuf(layer) {
  if (!layer || layer.type !== "text") return layer;
  if (layer._evit === undefined) layer._evit = EVIT_NOUVEAU;
  if (layer._evitBord === undefined) layer._evitBord = EVIT_BORD_NOUVEAU;
  return layer;
}
function addTextBox(th) {
  var layer = {
    type:"text", data:"", x:0, y:0, width:110, height:21,
    color:"#000000", font:"Prototype", style:"normal", weight:"normal",
    lineSpace:4, justify:"center", params:"allimages color alltext allpreset"
  };
  if (typeof th === "string" || typeof th === "number") { layer.data = th; }
  else {
    layer.data = t("default_replace");
    // Session 7, point 235 : la « Zone de texte libre » s'écrit comme les textes des cartes (taille 27).
    // Point 69 : en MAJUSCULES par défaut (texte gras central, « AUCUN ANIMAL NE PEUT ÊTRE RETIRÉ DE CETTE CARTE. »).
    layer.font = "Pagella"; layer.height = 28; setCaps(layer, true);   // point 205 : 28 (avant 27)
  }
  var c = document.getElementById("cmcanvas");
  layer.x = Math.round(c.width / 2);
  layer.y = Math.round(c.height / 2);
  layer.width = 600;
  // Point 197 (habillage 16) : un texte créé à neuf part avec les évitements -12 px (icônes) et -4 px (bords de carte).
  // Au chargement d'un RAW (reloading), rien n'est ajouté : les anciens textes gardent leurs réglages.
  if (!reloading) evitNeuf(layer);
  var newLayer = addLayer(t("layer_text") + layer.data.substr(0, 24), layer);
  drawProject();
  // Point 2 : sélection auto (sauf si appelé depuis loadFrom)
  if (!reloading) {
    var newDivId = "dragdropdiv" + (ddcount - 1);
    var newDiv = document.getElementById(newDivId);
    if (newDiv) { var ins = newDiv.querySelector(".inside"); if (ins) ins.onclick.call(ins); }
    if (th === undefined) focusContentField();
  }
  return newLayer;
}
// Session 6, point 202 : après un bouton qui ajoute un texte, le curseur est déjà dans le champ « Contenu » (texte
// sélectionné : on tape directement par-dessus le texte d'exemple).
function focusContentField() {
  setTimeout(function () {
    var ta = document.getElementById("inputdata");
    if (ta && ta.offsetParent !== null) { focusInLayerPanel(ta); try { ta.select(); } catch (e) { console.warn("[TM]", e); } }
  }, 0);
}
// Point 57 (après PR 43) : la carte ne bouge JAMAIS. La colonne des calques défile seule : on y amène le champ sans
// faire défiler la page (avant, le focus faisait descendre toute la zone de travail, carte comprise).
function focusInLayerPanel(el) {
  try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
  var p = document.getElementById("layer-panel"); if (!p || !p.contains(el)) return;
  var pr = p.getBoundingClientRect(), er = el.getBoundingClientRect();
  if (er.top < pr.top + 40 || er.bottom > pr.bottom - 10) p.scrollTop += er.top - pr.top - Math.max(40, (pr.height - er.height) / 3);
}

type2FuncList.production = addProduction;
function addProduction() {
  var layer = {type:"production", x:200, y:643, width:130, height:130, params:"allimages allpreset"};
  var newLayer = addLayer(t("layer_production"), layer);
  if (!reloading) newLayer._pm = {};   // point 304 : marges resserrées (absent = boîte d'une carte d'avant)
  if (!reloading && window.TMErgo) TMErgo.afterAddProduction(lastLayerIdCore(), newLayer);
  var thisBlock = blockList[hiddenImage["prod_nxn"]];
  if (thisBlock.obj) drawProject(); else fetchBlock(hiddenImage["prod_nxn"]);
  // Point 2 : sélection auto
  if (!reloading) {
    var newDivId = "dragdropdiv" + (ddcount - 1);
    var newDiv = document.getElementById(newDivId);
    if (newDiv) { var ins = newDiv.querySelector(".inside"); if (ins) ins.onclick.call(ins); }
  }
  return newLayer;
}

type2FuncList.effect = addEffectBox;
function addEffectBox() {
  var c = document.getElementById("cmcanvas");
  var eW = 400, eH = 300;
  var layer = {type:"effect", x:Math.round(c.width/2 - eW/2), y:Math.round(c.height/2 - eH/2), width:eW, height:eH, params:"allimages allpreset"};
  var newLayer = addLayer(t("layer_effect"), layer);
  drawProject();
  // Point 2 : sélection auto
  if (!reloading) {
    var newDivId = "dragdropdiv" + (ddcount - 1);
    var newDiv = document.getElementById(newDivId);
    if (newDiv) { var ins = newDiv.querySelector(".inside"); if (ins) ins.onclick.call(ins); }
  }
  return newLayer;
}

type2FuncList.line = addLine;
function addLine() {
  // Une seule ligne autorisée par carte — si elle existe déjà, on ne fait rien
  var layerDivs = document.getElementsByClassName("divRec");
  for (var i = 0; i < layerDivs.length; i++) {
    if (aLayers[layerDivs[i].id] && aLayers[layerDivs[i].id].type === "line") {
      return aLayers[layerDivs[i].id];
    }
  }
  // Point 12 : valeurs par défaut corrigées + preset allpreset pour ligne
  var layer = {type:"line", x:254, y:window.TMErgo && TMErgo.ligneY ? TMErgo.ligneY() : 1012, width:2, angle:0, len:333, color:"#000000", opacity:1, locked:true, params:"allangle alllen allpreset color"};
  layer._appliedPreset = "Flavor 1 ligne";
  var newLayer = addLayer(t("layer_line"), layer);
  drawProject();
  // Point 2 : sélection auto
  var newDivId = "dragdropdiv" + (ddcount - 1);
  var newDiv = document.getElementById(newDivId);
  if (newDiv) { var ins = newDiv.querySelector(".inside"); if (ins) ins.onclick.call(ins); }
  return newLayer;
}
