"use strict";
// Compteurs pour anti-superposition
var antiOverlapCounters = {};
// Positions courantes pour le système wrap
var wrapPositions = {}; // { putUnder: {x, y, rowMaxH} }

var WRAP_START_X = 80;
var WRAP_START_Y = 300;
var WRAP_GAP     = 8;
var WRAP_CARD_W  = 826; // largeur de la carte (mise à jour dynamiquement)
var WRAP_MARGIN  = 60;  // marge droite

function getWrapPosition(putUnder, elemW, elemH) {
  if (!wrapPositions[putUnder]) {
    wrapPositions[putUnder] = { x: WRAP_START_X, y: WRAP_START_Y, rowMaxH: 0 };
  }
  var wp = wrapPositions[putUnder];
  var cardW = WRAP_CARD_W;
  // Si l'élément dépasse le bord droit, retour à la ligne
  if (wp.x + elemW > cardW - WRAP_MARGIN) {
    wp.x = WRAP_START_X;
    wp.y = wp.y + wp.rowMaxH + WRAP_GAP;
    wp.rowMaxH = 0;
  }
  var posX = wp.x;
  var posY = wp.y;
  wp.x += elemW + WRAP_GAP;
  if (elemH > wp.rowMaxH) wp.rowMaxH = elemH;
  return { x: posX, y: posY };
}

function getAntiOverlapOffset(putUnder) {
  if (!antiOverlapCounters[putUnder]) antiOverlapCounters[putUnder] = 0;
  var offset = antiOverlapCounters[putUnder];
  antiOverlapCounters[putUnder]++;
  return offset;
}

function applyDefaultPreset(layer, putUnder, srcName) {
  if ((!blockDefaults[putUnder] || !blockDefaults[putUnder].length) && putUnder !== "icons_extensions" && putUnder !== "custom_assets") return;
  var preset = null;
  // Taille par défaut propre à un bloc (assets ajoutés : defW/defH dans blockList)
  var ownDef = null;
  for (var odi = 0; odi < blockList.length; odi++) {
    if (blockList[odi].putUnder === putUnder && blockList[odi].src === srcName && !blockList[odi].hidden) { ownDef = blockList[odi]; break; }
  }

  if (putUnder === "tags") {
    if (tagCount < 3) {
      preset = blockDefaults.tags[tagCount];
    } else {
      // À partir du 4ème tag : Small Tag (82x82) avec wrap
      var tagPos = getWrapPosition("tags_extra", 82, 82);
      preset = { x: tagPos.x, y: tagPos.y, width: 82, height: 82 };
    }
    tagCount++;
  } else if (putUnder === "resources") {
    // Preset automatique selon le type de ressource
    var resPreset = null;
    if (srcName === "card") {
      resPreset = blockDefaults.resources[1]; // Card
    } else if (srcName === "TR") {
      resPreset = blockDefaults.resources[2]; // TR
    } else {
      var resW = blockDefaults.resources[0].width, resH = blockDefaults.resources[0].height;
      if (ownDef && ownDef.defW) { resW = ownDef.defW; resH = ownDef.defH; }
      var resPos = getWrapPosition("resources", resW, resH);
      resPreset = { x: resPos.x, y: resPos.y, width: resW, height: resH };
    }
    preset = resPreset;
  } else if (putUnder === "tiles") {
    var tileW = (srcName === "greenery") ? 169 : 142;
    var tileH = (srcName === "colony" || srcName === "trade") ? 120 : 142;
    if (ownDef && ownDef.defW) { tileW = ownDef.defW; tileH = ownDef.defH; }
    var tilePos = getWrapPosition("tiles", tileW, tileH);
    preset = { x: tilePos.x, y: tilePos.y, width: tileW, height: tileH };
  } else if (putUnder === "globalparameters") {
    // Trouver le bon preset "Corps de carte" selon la src
    var gpPreset2 = null;
    if (srcName === "oxygen")           gpPreset2 = blockDefaults.globalparameters[0];
    else if (srcName === "temperature") gpPreset2 = blockDefaults.globalparameters[2];
    else if (srcName === "venus")       gpPreset2 = blockDefaults.globalparameters[4];
    else                                gpPreset2 = blockDefaults.globalparameters[0];
    var gpPos = getWrapPosition("globalparameters", gpPreset2.width, gpPreset2.height);
    preset = { x: gpPos.x, y: gpPos.y, width: gpPreset2.width, height: gpPreset2.height };
  } else if (putUnder === "parties") {
    var pW = blockDefaults.parties[0].width, pH = blockDefaults.parties[0].height;
    var pPos = getWrapPosition("parties", pW, pH);
    preset = { x: pPos.x, y: pPos.y, width: pW, height: pH };
  } else if (putUnder === "misc") {
    // Trouver le preset misc correspondant à la src
    var miscPresetW = blockDefaults.misc[0].width, miscPresetH = blockDefaults.misc[0].height;
    var srcToMiscLabel = {
      "megacredit":"MC", "arrow":"Arrow", "asterisc":"Asterisk", "bar":"Slash",
      "chairman":"Chairman", "colon":"Colon", "delegate":"Delegate", "effect":"Effect (bg)",
      "influence":"Influence", "party_leader":"Party Leader",
      "corp_tag_holder":"Tag Holder 0"
    };
    var miscLabel = srcToMiscLabel[srcName];
    if (miscLabel) {
      for (var mi = 0; mi < blockDefaults.misc.length; mi++) {
        if (blockDefaults.misc[mi].label === miscLabel) {
          miscPresetW = blockDefaults.misc[mi].width;
          miscPresetH = blockDefaults.misc[mi].height;
          break;
        }
      }
    }
    if (ownDef && ownDef.defW) { miscPresetW = ownDef.defW; miscPresetH = ownDef.defH; }
    var mPos = getWrapPosition("misc", miscPresetW, miscPresetH);
    preset = { x: mPos.x, y: mPos.y, width: miscPresetW, height: miscPresetH };
  } else if (putUnder === "VPs" || putUnder === "requisites") {
    preset = blockDefaults[putUnder][0];
  } else if (putUnder === "custom_assets") {
    var caBl = ownDef || {};
    var caW, caH, caX, caY;
    var cx = Math.round(cmcanvas.width / 2);
    var cy = Math.round(cmcanvas.height / 2);
    if (caBl.caFullCanvas) {
      caW = cmcanvas.width; caH = cmcanvas.height; caX = 0; caY = 0;
    } else if (caBl.caFullW) {
      caW = cmcanvas.width; caH = caBl.caH;
      caX = 0; caY = cy - Math.round(caH / 2);
    } else if (caBl.caFixedPos) {
      caW = caBl.caW; caH = caBl.caH;
      caX = caBl.caX; caY = caBl.caY;
    } else if (caBl.caGradient) {
      // Position selon template actif
      var gradPresets = {
        green_normal:    {x:75, y:207, w:676, h:400},
        green_big_bottom:{x:75, y:207, w:676, h:300},
        green_small_bottom:{x:75, y:207, w:676, h:450},
        blue_normal:     {x:75, y:207, w:676, h:540},
        blue_big_bottom: {x:75, y:207, w:676, h:490},
        blue_mid_top:    {x:75, y:207, w:676, h:556},
        blue_big_top:    {x:75, y:207, w:676, h:590},
        red_normal:      {x:75, y:207, w:676, h:420},
        red_small_bottom:{x:75, y:207, w:676, h:450},
        green_xl_art:{x:75, y:207, w:676, h:510}, green_xl_text:{x:75, y:207, w:676, h:250},
        red_xl_art:{x:75, y:207, w:676, h:510}, red_xl_text:{x:75, y:207, w:676, h:330},
        blue_xl_top:{x:75, y:207, w:676, h:700}, blue_xl_art:{x:75, y:207, w:676, h:610},
        prelude:         {x:75, y:207, w:976, h:250},
        corporation:     {x:75, y:207, w:976, h:250}
      };
      var gp = gradPresets[currentTemplateName] || (isHorizTpl(currentTemplateName) ? gradPresets.prelude : gradPresets["green_normal"]);
      caX = gp.x; caY = gp.y; caW = gp.w; caH = gp.h;
    } else {
      caW = caBl.caW; caH = caBl.caH;
      caX = cx - Math.round(caW / 2);
      caY = cy - Math.round(caH / 2);
    }
    preset = { x: caX, y: caY, width: caW, height: caH, lockedRatio: true };
  } else if (putUnder === "icons_extensions") {
    // Icônes extensions : position fixe par défaut (repère à gauche du texte),
    // sauf celles qui ont leur propre place (Épique : en bas au milieu ; B : coin bas gauche).
    var ep = ownDef && ownDef.extPos;
    if (ep) preset = { x: ep.x, y: ep.y, width: ep.w, height: ep.w, lockedRatio: true };
    else preset = { x: 60, y: 867, width: 38, height: 38, lockedRatio: true };   // habillage 10 : bord gauche sur celui du badge du coût
  } else {
    preset = blockDefaults[putUnder][0];
  }

  if (preset) {
    if (preset.x      !== undefined) layer.x      = Math.round(preset.x);
    if (preset.y      !== undefined) layer.y      = Math.round(preset.y);
    if (preset.width  !== undefined) layer.width  = Math.round(preset.width);
    if (preset.height !== undefined) layer.height = Math.round(preset.height);
    if (preset.obg         !== undefined) { layer.obg = preset.obg; layer.obgSize = preset.obgSize || 6; }
    if (preset.lockedRatio !== undefined) layer.lockedRatio = preset.lockedRatio;
    // Mémoriser le preset appliqué (Point 5)
    layer._appliedPreset = preset.label || null;
  }
}

// ============================================================
// GESTION DES OVERLAYS (méthode unifiée, remplace les 4 fonctions dupliquées)
// ============================================================
function openOverlay(id)  { document.getElementById(id).classList.remove("hidden"); }
function closeOverlay(id) { document.getElementById(id).classList.add("hidden"); }

// Alias conservés pour la compatibilité avec l'ancien code HTML inline
function clickLoadWebImage() { openOverlay("overlay"); }
function cancelOverlay()     { closeOverlay("overlay"); }

// ============================================================
// SIDEBAR
// ============================================================
// Points 49 et 50 (habillage 4) : l'accueil a deux vues, le menu et « Choisir un type de carte » (vue = "types").
// « Reprendre là où j’en étais » est toujours là, grisé quand aucune carte n'est ouverte.
function showStart(vue) {
  var back = document.getElementById("start-back");
  if (back) back.disabled = !(typeof aLayers !== "undefined" && Object.keys(aLayers).length > 1);
  document.getElementById("start-screen").style.display = "flex";
  ecranMemo("accueil");
  if (window.TMAccueilAnime) TMAccueilAnime.vue(vue === "types" ? "types" : "menu");
  var ie = document.getElementById("imp-ecarts"); if (ie) ie.remove();   // écarts de texte de la carte importée précédente
}
// Point 186 (habillage 13) : F5 dans l'éditeur garde l'éditeur (la même carte), sans repasser par l'accueil. L'écran
// affiché est retenu pour cet onglet seulement (sessionStorage : une nouvelle ouverture du site part toujours de l'accueil).
function ecranMemo(v) { try { sessionStorage.setItem("tm_ecran", v); } catch (e) { console.warn("[TM]", e); } }
function ecranAvantF5() { try { return sessionStorage.getItem("tm_ecran") || ""; } catch (e) { return ""; } }
function hideStart() { ecranMemo("editeur"); document.getElementById("start-screen").style.display = "none"; if (window.TMZoomAuto) TMZoomAuto.plusTard(); }   // point 95 : zoom « Auto »

function startTemplate(name) {
  hideStart();
  if (!megaTemplates || !megaTemplates[name]) return;
  currentTemplateName = name;
  if (window.TMErgo && TMErgo.modeChoisi) TMErgo.modeChoisi();   // point 700
  document.getElementById("layerlist").innerHTML = "";
  ddcount = 0; aLayers = {}; tagCount = 0; undoHistory = []; undoIndex = -1;
  antiOverlapCounters = {}; wrapPositions = {}; // Reset des compteurs
  // Mettre à jour la largeur de la carte pour le wrap
  var tplData = megaTemplates[name];
  if (tplData && tplData.layers && tplData.layers[0]) WRAP_CARD_W = tplData.layers[0].width || 826;
  // Détecter si horizontale pour ajuster la Base
  var isHorizontal = isHorizTpl(name);
  var baseW = isHorizontal ? 1126 : 826;
  var baseH = isHorizontal ? 826 : 1126;
  addLayer(t("layer_base"), {type:"base", color:"#ffffff", height:baseH, width:baseW, params:"color"});
  if (window.TMNum) TMNum.nouvelleCarte(true);   // points 156 et 308 : numéro suivant de la série, réservé tout de suite
  if (window.TMCartes) TMCartes.nouvelle();   // 🗂️ Mes cartes : l'ancienne carte reste gardée, celle-ci est nouvelle
  loadFrom(megaTemplates[name].layers, false, "modele");
  applyCanvasZoom();
  if (window._restoreLayout) window._restoreLayout();
  updateTemplateList();
  // Appliquer les verrous selon les règles par template
  applyTemplateLocks(name);
  // Point 224 (habillage 18) : sur une nouvelle carte, le titre s'ajuste au cadre (réduit seulement s'il dépasse du bandeau).
  if (window.TMErgo && TMErgo.roles) { var _rT = TMErgo.roles().title; if (_rT && aLayers[_rT]) aLayers[_rT]._ajustCadre = true; }
  if (window.TMErgo) TMErgo.afterStart(name);
  if (window.TMAssist && TMAssist.resetCard) TMAssist.resetCard();
  saveToHistory();
  if (window.TMCartes) TMCartes.apresNouvelleCarte();   // carte d'une série : son icône d'extension
}

function startLoad() { hideStart(); clickLoadNewProject(); }

function toggleSec(btn, id) {
  var el = document.getElementById(id);
  if (!el) return;
  var o = !el.classList.contains("open");
  btn.classList.toggle("open", o);
  // Point 215 : la rubrique se déroule (ou s'enroule) en 150 ms au lieu de claquer.
  if (typeof derouler === "function") derouler(el, o); else el.classList.toggle("open", o);
}

function toggleSB() {
  var sb = document.getElementById("mySidebar");
  var ov = document.getElementById("myOverlay");
  var o  = sb.classList.toggle("open");
  ov.style.display = o ? "block" : "none";
}

function closeSB() {
  document.getElementById("mySidebar").classList.remove("open");
  document.getElementById("myOverlay").style.display = "none";
}

// ============================================================
// GESTION DES CALQUES
// ============================================================
function addLayer(title, layer) {
  var toAdd = document.createElement("div");
  if (!ddcount && ddcount !== 0) ddcount = 0;
  toAdd.id = "dragdropdiv" + ddcount;
  toAdd.classList.add("divRec");

  if (ddcount) toAdd.appendChild(createGroupCheckbox());

  var childAdd = document.createElement("div");
  childAdd.classList.add("inside");
  childAdd.appendChild(createLayerThumb(layer));
  childAdd.appendChild(createTextbox(title));
  childAdd.onclick = selectLayer;
  if (ddcount) {
    childAdd.appendChild(createLockIcon(layer));
    childAdd.appendChild(deleteButton());
  }
  toAdd.appendChild(childAdd);

  var layerlist = document.getElementById("layerlist");
  // Insertion en 3ème position pour les prérequis (après Base et calque template)
  if (layer._insertAtThird) {
    delete layer._insertAtThird;
    var children = layerlist.children, frameDiv = null;
    // Session 3, point 98 : juste au-dessus du cadre (calque modèle), même si une illustration a été glissée dessous.
    for (var fi = 0; fi < children.length; fi++) {
      var fl = aLayers[children[fi].id];
      if (fl && fl.type === "block" && blockList[fl.iNum] && blockList[fl.iNum].putUnder === "templates") frameDiv = children[fi];
    }
    if (frameDiv) layerlist.insertBefore(toAdd, frameDiv.nextSibling);
    else if (children.length >= 2) layerlist.insertBefore(toAdd, children[2] || null);
    else layerlist.appendChild(toAdd);
  } else {
    layerlist.appendChild(toAdd);
  }
  aLayers[toAdd.id] = layer;
  ddcount++;
  if (typeof noterCreation === "function") noterCreation(layer);   // point 248 : « pop » d'un élément créé

  sortable(layerlist, function() {});
  return layer;
}

function createLayerThumb(layer) {
  var span = document.createElement("span");
  span.className = "layer-thumb";
  span.style.cssText = "display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;flex-shrink:0;margin-right:3px;font-size:13px;";
  if (layer.type === "block" && layer.iNum !== undefined) {
    var bl = blockList[layer.iNum];
    if (bl && !bl.hidden) {
      var tImg = document.createElement("img");
      tImg.src = bl.putUnder + "/" + bl.src + ".png";
      tImg.style.cssText = "width:22px;height:22px;object-fit:contain;border-radius:2px;";
      tImg.onerror = function() { this.parentNode.innerText = "🖼"; };
      span.appendChild(tImg);
    } else {
      span.innerText = "🖼";
    }
  } else if (layer.type === "text") {
    span.innerText = "🔤";
  } else if (layer.type === "line") {
    span.innerText = "—";
  } else if (layer.type === "production") {
    span.innerText = "⬛";
  } else if (layer.type === "effect") {
    span.innerText = "✦";
  } else if (layer.type === "userFile" || layer.type === "embedded" || layer.type === "webFile") {
    span.innerText = "🖼";
  } else if (layer.type === "base") {
    span.innerText = "🃏";
  } else {
    span.innerText = "•";
  }
  return span;
}

function createGroupCheckbox() {
  var toAdd = document.createElement("input");
  toAdd.type = "checkbox";
  toAdd.classList.add("groupcheck");
  toAdd.classList.add("vis-hidden");
  toAdd.checked = false;
  return toAdd;
}

function createTextbox(txt) {
  var toAdd = document.createElement("input");
  toAdd.type = "text";
  toAdd.id = "layername" + ddcount;
  toAdd.maxLength = 40;
  toAdd.size = 15;
  toAdd.value = nomLisible(txt);
  toAdd.onchange = function() { updateLayerName(this); };
  return toAdd;
}

// Audit C2 : noms techniques des textes du modèle remplacés par un nom lisible dans la liste des calques.
function nomLisible(txt) {
  var m = /^Texte?:\s*(.*)$/.exec(String(txt || "")); if (!m) return txt;
  var d = m[1];
  if (/^P R E L U D E/.test(d)) return "Bandeau Prélude";
  if (/^C O R P/.test(d)) return "Bandeau Corporation";
  if (/^(F A N|FAN MADE)/.test(d)) return "Mention Fan made";
  return "Texte : " + d;
}
function createLockIcon(layer) {
  var lk = document.createElement("span");
  lk.className = "layer-lock";
  lk.title = layer.locked ? t("lock_unlock") : t("lock_lock");
  lk.innerText = layer.locked ? "🔒" : "🔓";
  lk.style.cssText = "cursor:pointer;font-size:11px;flex-shrink:0;opacity:0.7;";
  lk.onclick = function(e) {
    e.stopPropagation();
    var divId = this.parentNode.parentNode.id;
    if (window.TMErgo && TMErgo.verrouPossible && TMErgo.verrouPossible(aLayers[divId])) { TMErgo.basculerVerrou(divId); return; }   // point 738
    aLayers[divId].locked = !aLayers[divId].locked;
    this.innerText = aLayers[divId].locked ? "🔒" : "🔓";
    this.title = aLayers[divId].locked ? t("lock_unlock") : t("lock_lock");
    saveToHistory();
    // Point 184 (habillage 13) : le cadenas ne redessine pas la carte, donc la sauvegarde automatique (celle que « Mes cartes »
    // garde au changement de carte) n'était pas refaite : le verrou se perdait. On la refait tout de suite.
    if (typeof autoSaveImmediately === "function") autoSaveImmediately();
  };
  return lk;
}

function updateLayerName(th) {
  var layerName = th.parentNode.parentNode.id;
  aLayers[layerName].name = th.value;
  drawProject();
}

function deleteButton() {
  var toAdd = document.createElement("button");
  toAdd.innerHTML = "X";
  toAdd.className = "layer-del"; toAdd.title = "Supprimer ce calque";
  toAdd.style.float = "right";
  toAdd.onclick = function(e) { deleteListItem(e, this); };
  return toAdd;
}

function deleteListItem(e, th) {
  e.stopPropagation();
  var toDelete = th.parentNode.parentNode;
  if (domParams.parentNode === toDelete) toDelete.removeChild(domParams);
  if (selectedLayerId === toDelete.id) selectedLayerId = null;
  delete aLayers[toDelete.id];
  toDelete.parentNode.removeChild(toDelete);
  if (window.TMErgo) TMErgo.afterDelete();
  drawProject();
  saveToHistory();
}

function selectLayer() {
  // "this" = .inside div
  removeKeyInputFocus();
  var allLayerNodes = document.getElementById("layerlist").children;
  var clickedNode = this.parentNode;
  var wasSelected = clickedNode.classList.contains("selected");

  // Désélectionner tout d'abord
  for (var ch = 0; ch < allLayerNodes.length; ch++) {
    var node = allLayerNodes[ch];
    if (node.classList.contains("selected")) {
      if (domParams.parentNode === node) node.removeChild(domParams);
      node.classList.remove("selected");
      // Le bouton X reste toujours visible
    }
  }

  // Si on reclique sur le même calque déjà sélectionné → on le désélectionne (toggle)
  if (wasSelected) {
    selectedLayerId = null;
    drawProject();
    return;
  }

  // Sélectionner le nouveau calque cliqué
  clickedNode.classList.add("selected");
  selectedLayerId = clickedNode.id;

  var thisLayer = aLayers[clickedNode.id];
  var thisLayerParams = thisLayer.params;
  if (clickedNode.id !== "dragdropdiv0") thisLayerParams += " allall";
  if (supportsYellowOutline(thisLayer)) thisLayerParams += " yellowob";
  if (supportsBarre(thisLayer)) thisLayerParams += " barreopt";

  // Afficher/masquer les sections de params
  for (var pch = 0; pch < domParams.children.length; pch++) {
    var section = domParams.children[pch];
    if (thisLayerParams.indexOf(section.id) === -1) {
      section.classList.add("hidden");
    } else {
      section.classList.remove("hidden");
      // Remplir les valeurs
      if (section.id === "alltext" && typeof syncCapsBtn === "function") syncCapsBtn(thisLayer);   // point 69
      for (var intype of ["input", "textarea", "select"]) {
        var chInputs = section.getElementsByTagName(intype);
        for (var sub of chInputs) {
          if (sub.id.indexOf("input") === 0) {
            var fieldName = sub.id.slice(5);
            if (sub.type === "checkbox") {
              sub.checked = thisLayer[fieldName];
            } else if (sub.type === "number" && thisLayer[fieldName] !== undefined) {
              sub.value = Math.round(Number(thisLayer[fieldName]) * 100) / 100;
            } else {
              sub.value = thisLayer[fieldName] !== undefined ? thisLayer[fieldName] : sub.value;
            }
          } else if (sub.id === "lar") {
            sub.checked = (thisLayer.lockedRatio !== false); // persiste par calque
          } else if (sub.id === "slar") {
            sub.checked = true;
          } else if (sub.id === "presets") {
            var opts   = sub.getElementsByTagName("option");
            var defType = "";
            if (thisLayer.type === "block")      defType = blockList[thisLayer.iNum].putUnder;
            else if (thisLayer.type === "text")  defType = "text";
            else if (thisLayer.type === "production") defType = "production";
            else if (thisLayer.type === "line")  defType = "line";
            if (defType && blockDefaults[defType]) {
              // Point 5 : afficher le preset appliqué si mémorisé
              sub.value = "";
              while (opts.length < blockDefaults[defType].length + 1) {
                var cNode = opts[1].cloneNode(false);
                cNode.value = "defselect" + (opts.length - 1);
                sub.appendChild(cNode);
              }
              for (var oi = 1; oi < opts.length; oi++) {
                if (oi <= blockDefaults[defType].length) {
                  opts[oi].innerText = blockDefaults[defType][oi-1].label;
                  opts[oi].classList.remove("hidden");
                } else {
                  opts[oi].classList.add("hidden");
                }
              }
              // Restaurer le preset sélectionné si mémorisé
              if (thisLayer._appliedPreset) {
                for (var oi2 = 1; oi2 < opts.length; oi2++) {
                  if (opts[oi2].innerText === thisLayer._appliedPreset) {
                    sub.value = opts[oi2].value;
                    break;
                  }
                }
              }
            }
          }
        }
      }
    }
  }
  clickedNode.appendChild(domParams);

  // Afficher "Figer hauteur" seulement pour min/max requirement
  var lockedHeightRow = document.getElementById("locked-height-row");
  var lockedHeightCb  = document.getElementById("inputlockedHeight");
  var inputHeightEl   = document.getElementById("inputheight");
  if (lockedHeightRow && thisLayer.type === "block" && blockList[thisLayer.iNum]) {
    var reqSrc = blockList[thisLayer.iNum].src;
    if (reqSrc === "max_big" || reqSrc === "min_medium") {
      lockedHeightRow.style.display = "";
      if (lockedHeightCb) lockedHeightCb.checked = !!thisLayer.lockedHeight;
      if (inputHeightEl) inputHeightEl.disabled = !!thisLayer.lockedHeight;
    } else {
      lockedHeightRow.style.display = "none";
      if (inputHeightEl) inputHeightEl.disabled = false;
    }
  } else {
    if (lockedHeightRow) lockedHeightRow.style.display = "none";
    if (inputHeightEl) inputHeightEl.disabled = false;
  }

  // Point 6/10/14 : masquer le menu preset pour certaines catégories
  var allpresetDiv = document.getElementById("allpreset");
  if (allpresetDiv) {
    if (thisLayer._hidePresetMenu) {
      allpresetDiv.classList.add("hidden");
    }
  }

  // Point 10/14 : boutons Normal / Prérequis pour globalparameters et tiles
  var gpBtnDiv = document.getElementById("gp-mode-btns");
  if (gpBtnDiv) gpBtnDiv.remove();
  if (thisLayer.type === "block" && (thisLayer._gpSrc || thisLayer._tileSrc)) {
    var gpDiv = document.createElement("div");
    gpDiv.id = "gp-mode-btns";
    gpDiv.style.cssText = "display:flex;gap:8px;margin-bottom:10px;padding-bottom:9px;border-bottom:1px solid var(--border);";
    var btnNorm = document.createElement("button");
    btnNorm.className = "btn btn-g"; btnNorm.innerText = t("btn_corps");
    btnNorm.style.flex = "1";
    btnNorm.onclick = function() { applyGPMode(clickedNode.id, false); };
    var btnReq = document.createElement("button");
    btnReq.className = "btn btn-g"; btnReq.innerText = t("btn_prereq");
    btnReq.style.flex = "1";
    btnReq.onclick = function() { applyGPMode(clickedNode.id, true); };
    gpDiv.appendChild(btnNorm);
    gpDiv.appendChild(btnReq);
    domParams.insertBefore(gpDiv, domParams.firstChild);
  }

  // Boutons Corps / Prérequis pour tags, resources, parties, misc ciblés
  var brBtnDiv = document.getElementById("br-mode-btns");
  if (brBtnDiv) brBtnDiv.remove();
  if (thisLayer.type === "block" && (thisLayer._tagSrc || thisLayer._resSrc || thisLayer._partySrc || thisLayer._miscReqSrc)) {
    var brDiv = document.createElement("div");
    brDiv.id = "br-mode-btns";
    brDiv.style.cssText = "display:flex;gap:8px;margin-bottom:10px;padding-bottom:9px;border-bottom:1px solid var(--border);";
    var btnBrNorm = document.createElement("button");
    btnBrNorm.className = "btn btn-g"; btnBrNorm.innerText = t("btn_corps");
    btnBrNorm.style.flex = "1";
    btnBrNorm.onclick = function() { applyBodyReqMode(clickedNode.id, false); };
    var btnBrReq = document.createElement("button");
    btnBrReq.className = "btn btn-g"; btnBrReq.innerText = t("btn_prereq");
    btnBrReq.style.flex = "1";
    btnBrReq.onclick = function() { applyBodyReqMode(clickedNode.id, true); };
    btnBrNorm.setAttribute("data-zone", "corps"); btnBrReq.setAttribute("data-zone", "req");
    brDiv.appendChild(btnBrNorm);
    brDiv.appendChild(btnBrReq);
    // Points 278 et 279 (16 décembre) : « Zone badge » (badges seulement) et « Points de victoire » (badges et ressources).
    brDiv.style.flexWrap = "wrap";
    if (thisLayer._tagSrc || thisLayer._resSrc) { btnBrNorm.style.flex = "1 1 calc(50% - 4px)"; btnBrReq.style.flex = "1 1 calc(50% - 4px)"; }
    var zoneBtn = function (txt, zone, title, fn) {
      var b = document.createElement("button");
      b.className = "btn btn-g"; b.innerText = txt; b.title = title; b.style.flex = "1 1 calc(50% - 4px)"; b.setAttribute("data-zone", zone);
      b.onclick = fn; brDiv.appendChild(b); return b;
    };
    if (thisLayer._tagSrc && window.TMErgo && TMErgo.zoneBadge)
      zoneBtn("Zone badge", "badge", "Ranger ce badge dans les emplacements de badges, en haut à droite de la carte", function() { TMErgo.zoneBadge(clickedNode.id); });
    if ((thisLayer._tagSrc || thisLayer._resSrc) && window.TMErgo && TMErgo.zonePV) {
      var pvB = zoneBtn("Points de victoire", "pv", "Ranger cet élément dans le rond des points de victoire (ex. « 1 PV par animal », « 1 PV par badge Plante ») : position et taille automatiques", function() { TMErgo.zonePV(clickedNode.id); });
      if (TMErgo.hasVP && !TMErgo.hasVP()) { pvB.disabled = true; pvB.title = "Ajoute d’abord un point de victoire à la carte (rubrique PV de la barre de gauche)"; }
    }
    domParams.insertBefore(brDiv, domParams.firstChild);
  }

  // Boutons Positif / Négatif pour les VPs
  var vpBtnDiv = document.getElementById("vp-mode-btns");
  if (vpBtnDiv) vpBtnDiv.remove();
  if (thisLayer.type === "block" && thisLayer._vpSrc !== undefined) {
    var vpDiv = document.createElement("div");
    vpDiv.id = "vp-mode-btns";
    vpDiv.style.cssText = "display:flex;gap:8px;margin-bottom:10px;padding-bottom:9px;border-bottom:1px solid var(--border);";
    var btnPos = document.createElement("button");
    btnPos.className = "btn btn-g"; btnPos.innerText = t("btn_positif");
    btnPos.style.flex = "1";
    btnPos.onclick = function() { applyVPMode(clickedNode.id, false); };
    var btnNeg = document.createElement("button");
    btnNeg.className = "btn btn-g"; btnNeg.innerText = t("btn_negatif");
    btnNeg.style.flex = "1";
    btnNeg.onclick = function() { applyVPMode(clickedNode.id, true); };
    vpDiv.appendChild(btnPos);
    vpDiv.appendChild(btnNeg);
    domParams.insertBefore(vpDiv, domParams.firstChild);
  }

  if (window.TMErgo) TMErgo.onSelect(clickedNode.id, thisLayer);
  if (window.TMImport && TMImport.onSelect) TMImport.onSelect(clickedNode.id, thisLayer);
  if (typeof panneauCalque === "function") panneauCalque(clickedNode.id, thisLayer);   // points 228 à 237
  focusKeyInput(thisLayer);
  drawProject(); // redessiner pour afficher le contour de sélection
}
