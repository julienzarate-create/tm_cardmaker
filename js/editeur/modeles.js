"use strict";
// ============================================================
// SWAP TEMPLATE — remplace le calque template sans toucher aux autres calques
// Met aussi à jour FAN MADE (x, y, couleur) et Card description (x, y)
// ============================================================
// Textes spécifiques à chaque template (non partagés entre templates)
var TEMPLATE_SPECIFIC_TEXTS = {
  prelude:     ["P R E L U D E"],
  corporation: ["C O R P O R A T I O N", "E F F E C T", "C O R P O R A T I O N NAME"]
};
// Textes communs à tous les templates (conservés lors du swap)
var TEMPLATE_COMMON_TEXTS = ["FAN MADE", "CARD NAME", "Card description", "Flavor text"];

function isTemplateSpecificText(data, templateName) {
  if (!data) return false;
  for (var tn in TEMPLATE_SPECIFIC_TEXTS) {
    var arr = TEMPLATE_SPECIFIC_TEXTS[tn];
    for (var i = 0; i < arr.length; i++) {
      if (data.indexOf(arr[i]) === 0) return true;
    }
  }
  return false;
}

function isCommonText(data) {
  if (!data) return false;
  for (var i = 0; i < TEMPLATE_COMMON_TEXTS.length; i++) {
    if (data.indexOf(TEMPLATE_COMMON_TEXTS[i]) === 0) return true;
  }
  return false;
}

function swapTemplate(name) {
  if (!megaTemplates || !megaTemplates[name]) return;
  var _ergoOldTpl = window.TMErgo ? TMErgo.templateName() : currentTemplateName;
  currentTemplateName = name;
  var tplLayers = megaTemplates[name].layers;

  // Trouver le calque template visuel dans le nouveau template
  var newTplLayer = null;
  for (var ti = 0; ti < tplLayers.length; ti++) {
    if (tplLayers[ti].type === "block" && blockList[tplLayers[ti].iNum] && blockList[tplLayers[ti].iNum].putUnder === "templates") {
      newTplLayer = tplLayers[ti];
      break;
    }
  }
  if (!newTplLayer) return;

  // Récupérer tous les calques texte du nouveau template indexés par data
  var newTextLayers = {};
  for (var ti2 = 0; ti2 < tplLayers.length; ti2++) {
    var tl = tplLayers[ti2];
    if (tl.type === "text" && tl.data) newTextLayers[tl.data] = tl;
  }
  var newFanMade   = newTextLayers["FAN MADE"]   || null;
  var newCardDescr = null;
  for (var k in newTextLayers) {
    if (k.indexOf("Card description") === 0) { newCardDescr = newTextLayers[k]; break; }
  }

  // === Supprimer l'ancien calque template visuel ===
  var layerDivs = document.getElementsByClassName("divRec");
  for (var i = layerDivs.length - 1; i >= 0; i--) {
    var lyr = aLayers[layerDivs[i].id];
    if (lyr && lyr.type === "block" && blockList[lyr.iNum] && blockList[lyr.iNum].putUnder === "templates") {
      if (domParams.parentNode === layerDivs[i]) layerDivs[i].removeChild(domParams);
      delete aLayers[layerDivs[i].id];
      layerDivs[i].parentNode.removeChild(layerDivs[i]);
      break;
    }
  }

  // === Supprimer les calques texte spécifiques à l'ancien template ===
  var layerDivs2 = document.getElementsByClassName("divRec");
  var toRemove = [];
  for (var j = 0; j < layerDivs2.length; j++) {
    var el2 = aLayers[layerDivs2[j].id];
    if (!el2 || el2.type !== "text") continue;
    if (isTemplateSpecificText(el2.data) && !isCommonText(el2.data)) {
      toRemove.push(layerDivs2[j]);
    }
  }
  for (var r = 0; r < toRemove.length; r++) {
    if (domParams.parentNode === toRemove[r]) toRemove[r].removeChild(domParams);
    delete aLayers[toRemove[r].id];
    toRemove[r].parentNode.removeChild(toRemove[r]);
  }

  // === Mettre à jour FAN MADE et Card description dans les calques existants ===
  var layerDivs3 = document.getElementsByClassName("divRec");
  for (var j3 = 0; j3 < layerDivs3.length; j3++) {
    var el3 = aLayers[layerDivs3[j3].id];
    if (!el3 || el3.type !== "text") continue;
    if (el3.data === "FAN MADE" && newFanMade) {
      el3.x = newFanMade.x; el3.y = newFanMade.y; el3.color = newFanMade.color;
      if (selectedLayerId === layerDivs3[j3].id) {
        var ixEl = document.getElementById("inputx"); if (ixEl) ixEl.value = el3.x;
        var iyEl = document.getElementById("inputy"); if (iyEl) iyEl.value = el3.y;
        var icEl = document.getElementById("inputcolor"); if (icEl) icEl.value = el3.color;
      }
    }
    if (el3.data && el3.data.indexOf("Card description") === 0 && newCardDescr) {
      el3.x = newCardDescr.x; el3.y = newCardDescr.y;
      if (selectedLayerId === layerDivs3[j3].id) {
        var ixEl2 = document.getElementById("inputx"); if (ixEl2) ixEl2.value = el3.x;
        var iyEl2 = document.getElementById("inputy"); if (iyEl2) iyEl2.value = el3.y;
      }
    }
  }

  // === Créer le nouveau calque template visuel ===
  var layer = {
    type: "block", iNum: newTplLayer.iNum,
    x: newTplLayer.x, y: newTplLayer.y,
    width: newTplLayer.width, height: newTplLayer.height,
    params: "allimages", locked: true
  };
  var layerlist = document.getElementById("layerlist");
  var baseDiv   = document.getElementById("dragdropdiv0");
  var toAdd = document.createElement("div");
  toAdd.id = "dragdropdiv" + ddcount;
  toAdd.classList.add("divRec"); toAdd.draggable = true;
  var cb = document.createElement("input");
  cb.type = "checkbox"; cb.classList.add("groupcheck"); cb.classList.add("vis-hidden"); cb.checked = false;
  toAdd.appendChild(cb);
  var childAdd = document.createElement("div");
  childAdd.classList.add("inside");
  childAdd.appendChild(createLayerThumb(layer));
  childAdd.appendChild(createTextbox(blockList[layer.iNum].text || name));
  childAdd.onclick = selectLayer;
  childAdd.appendChild(createLockIcon(layer));
  childAdd.appendChild(deleteButton());
  toAdd.appendChild(childAdd);
  aLayers[toAdd.id] = layer; ddcount++;
  if (baseDiv && baseDiv.nextSibling) layerlist.insertBefore(toAdd, baseDiv.nextSibling);
  else layerlist.appendChild(toAdd);

  // === Ajouter les calques texte spécifiques au nouveau template ===
  // Déterminer les data déjà présents dans les calques existants
  var existingData = {};
  var layerDivs4 = document.getElementsByClassName("divRec");
  for (var e = 0; e < layerDivs4.length; e++) {
    var el4 = aLayers[layerDivs4[e].id];
    if (el4 && el4.type === "text" && el4.data) existingData[el4.data] = true;
  }
  // Ajouter les calques texte spécifiques au nouveau template qui ne sont pas déjà présents
  var specificTexts = TEMPLATE_SPECIFIC_TEXTS[name] || [];
  for (var ti3 = 0; ti3 < tplLayers.length; ti3++) {
    var ntl = tplLayers[ti3];
    if (ntl.type !== "text" || !ntl.data) continue;
    var isSpecific = false;
    for (var si = 0; si < specificTexts.length; si++) {
      if (ntl.data.indexOf(specificTexts[si]) === 0) { isSpecific = true; break; }
    }
    if (!isSpecific) continue;
    if (existingData[ntl.data]) continue;
    // Créer et insérer ce calque texte
    var newTextLayer = JSON.parse(JSON.stringify(ntl));
    newTextLayer.locked = true;
    var tDiv = document.createElement("div");
    tDiv.id = "dragdropdiv" + ddcount;
    tDiv.classList.add("divRec"); tDiv.draggable = true;
    var tcb = document.createElement("input");
    tcb.type = "checkbox"; tcb.classList.add("groupcheck"); tcb.classList.add("vis-hidden"); tcb.checked = false;
    tDiv.appendChild(tcb);
    var tChild = document.createElement("div");
    tChild.classList.add("inside");
    tChild.appendChild(createLayerThumb(newTextLayer));
    tChild.appendChild(createTextbox("Text:" + ntl.data.substring(0, 10)));
    tChild.onclick = selectLayer;
    tChild.appendChild(createLockIcon(newTextLayer));
    tChild.appendChild(deleteButton());
    tDiv.appendChild(tChild);
    aLayers[tDiv.id] = newTextLayer; ddcount++;
    // Insérer juste après le nouveau calque template
    if (toAdd.nextSibling) layerlist.insertBefore(tDiv, toAdd.nextSibling);
    else layerlist.appendChild(tDiv);
    existingData[ntl.data] = true;
  }

  // === Mettre à jour la Base pour les dimensions du nouveau format ===
  var isHoriz = isHorizTpl(name);
  var baseLayer = aLayers["dragdropdiv0"];
  if (baseLayer) {
    baseLayer.width  = isHoriz ? 1126 : 826;
    baseLayer.height = isHoriz ? 826  : 1126;
    var bwEl = document.getElementById("inputwidth");
    var bhEl = document.getElementById("inputheight");
    if (selectedLayerId === "dragdropdiv0") {
      if (bwEl) bwEl.value = baseLayer.width;
      if (bhEl) bhEl.value = baseLayer.height;
    }
  }

  applyCanvasZoom();
  if (window._restoreLayout) window._restoreLayout();
  updateTemplateList();
  applyTemplateLocks(name, true);   // session 2, point 50 : les calques ajoutés gardent leur verrou
  sortable(layerlist, function() {});
  if (window.TMErgo) TMErgo.afterSwap(_ergoOldTpl, name);
  if (blockList[layer.iNum].obj) drawProject();
  else fetchBlock(layer.iNum);
  saveToHistory();
}

// ============================================================
// VERROUS PAR TEMPLATE
// ============================================================
// Détermine si un calque doit être déverrouillé selon le template actif
function applyTemplateLocks(templateName, keepUser) {
  // Exceptions par template : calques NON verrouillés (en plus de la Base)
  // Identification par : lyr.type, lyr.iNum, lyr.data (partiel)
  var unlockRules = {
    // Vertes : seul Card description déverrouillé
    green_normal:      function(lyr) { return _isCardDescription(lyr); },
    green_big_bottom:  function(lyr) { return _isCardDescription(lyr); },
    green_small_bottom:function(lyr) { return _isCardDescription(lyr); },
    // Rouges : idem
    red_normal:        function(lyr) { return _isCardDescription(lyr); },
    red_small_bottom:  function(lyr) { return _isCardDescription(lyr); },
    green_xl_art: function(lyr) { return _isCardDescription(lyr); }, green_xl_text: function(lyr) { return _isCardDescription(lyr); },
    red_xl_art: function(lyr) { return _isCardDescription(lyr); }, red_xl_text: function(lyr) { return _isCardDescription(lyr); },
    // Prélude : seul Card description déverrouillé
    // Lot B, point 61 : les cadres EFFET / ACTION des Préludes se déplacent et se redimensionnent.
    prelude:           function(lyr) { return _isCardDescription(lyr) || lyr.type === "effect"; },
    // Bleues : Card description + flèche Action + texte effet/action
    blue_normal:       function(lyr) { return _isCardDescription(lyr) || _isActionArrow(lyr) || _isEffectActionText(lyr); },
    blue_big_bottom:   function(lyr) { return _isCardDescription(lyr) || _isActionArrow(lyr) || _isEffectActionText(lyr); },
    blue_mid_top:      function(lyr) { return _isCardDescription(lyr) || _isActionArrow(lyr) || _isEffectActionText(lyr); },
    blue_big_top:      function(lyr) { return _isCardDescription(lyr) || _isActionArrow(lyr) || _isEffectActionText(lyr); },
    blue_xl_top:       function(lyr) { return _isCardDescription(lyr) || _isActionArrow(lyr) || _isEffectActionText(lyr); },
    blue_xl_art:       function(lyr) { return _isCardDescription(lyr) || _isActionArrow(lyr) || _isEffectActionText(lyr); },
    // Corporation : Card description + Support badge + Boîte d'effets + Effet fond + E F F E C T
    corporation:       function(lyr) { return _isCardDescription(lyr) || _isBlock(lyr, "misc/corp_tag_holder") || lyr.type === "effect" || _isBlock(lyr, "misc/effect") || _isEffectText(lyr); },
  };
  var rule = unlockRules[templateName] || (isHorizTpl(templateName) && unlockRules[/^prelude/.test(templateName) ? "prelude" : "corporation"]) || function() { return false; };
  // Point 216 (habillage 18) : sur une NOUVELLE carte (vierge, importée, générée : toutes passent par startTemplate), les
  // calques « Titre » et « Texte d'ambiance » arrivent déverrouillés. Les cartes enregistrées et les RAW gardent leur verrou
  // (ils ne repassent jamais par ici sans keepUser).
  if (!keepUser && window.TMErgo && TMErgo.roles) {
    try {
      var _r216 = TMErgo.roles(), _libres = [_r216.title, _r216.flavor].filter(Boolean), _rule0 = rule;
      rule = function (lyr) { return _rule0(lyr) || _libres.some(function (id) { return aLayers[id] === lyr; }); };
    } catch (e) { console.warn("[TM]", e); }
  }
  var layerDivs = document.getElementsByClassName("divRec");
  for (var i = 0; i < layerDivs.length; i++) {
    var lid = layerDivs[i].id;
    var lyr = aLayers[lid];
    if (!lyr) continue;
    if (lid === "dragdropdiv0" || lyr._verrou) continue; // Base toujours libre ; point 738 : verrou posé par l'utilisateur gardé
    if (keepUser) {
      // Changement de modèle : seuls le cadre du modèle (verrouillé) et ses textes à déverrouiller changent ;
      // les icônes et textes ajoutés gardent leur état (session 2, point 50).
      var isTplFrame = lyr.type === "block" && blockList[lyr.iNum] && blockList[lyr.iNum].putUnder === "templates";
      if (rule(lyr)) lyr.locked = false; else if (isTplFrame) lyr.locked = true; else continue;
    } else lyr.locked = !rule(lyr);
    var lockIcon = layerDivs[i].querySelector(".layer-lock");
    if (lockIcon) {
      lockIcon.innerText = lyr.locked ? "🔒" : "🔓";
      lockIcon.title = lyr.locked ? t('lock_lock') : t('lock_unlock');
    }
  }
}
function _isCardDescription(lyr) {
  return lyr.type === "text" && lyr.data && (
    lyr.data.replace(/^\(/, "").indexOf("Card description") === 0 ||
    lyr.data.replace(/^\(/, "").indexOf("Description de carte") === 0 ||
    lyr.data.replace(/^\(/, "").indexOf("Description de la carte") === 0
  );
}
function _isBlock(lyr, cle) { return lyr.type === "block" && lyr.iNum === Catalogue.numero(cle); }
function _isActionArrow(lyr) {
  return _isBlock(lyr, "misc/arrow");
}
function _isEffectActionText(lyr) {
  return lyr.type === "text" && lyr.data && (
    lyr.data.indexOf("Effect or Action") === 0 ||
    lyr.data.indexOf("Texte d'effet ou d'action") === 0
  );
}
function _isEffectText(lyr) {
  return lyr.type === "text" && lyr.data && lyr.data.indexOf("E F F E C T") === 0;
}


// La carte en cours n'est jamais perdue : elle reste dans « 🗂️ Mes cartes » (plus de question « Nouveau projet ? »).
function clickNew() {
  resetProject(false); if (window.TMAssist && TMAssist.resetCard) TMAssist.resetCard();
}

function clickLoadNewProject() {
  clickLoadProject();
}

var projectLoadFlag = false;
function clickLoadProject() {
  projectLoad = true;
  var fs = document.getElementById("fileselection");
  // Fenêtre de choix fermée sans fichier : le prochain fichier choisi redevient une image, pas un projet.
  fs.addEventListener("cancel", function () { projectLoad = false; }, { once: true });
  fs.click();
}
