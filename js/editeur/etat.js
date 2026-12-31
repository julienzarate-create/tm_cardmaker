"use strict";
// ============================================================
// ÉTAT GLOBAL
// ============================================================
var aLayers = {};       // { divId: layerObject }
var ddcount  = 0;
var tagCount = 0;
var currentTemplateName = "green_normal"; // template actif courant
var reloading = false;
var unreloadable = false;
var projectLoad = false;
var mostRecentFile = {};
var userImageList  = [];
var otherBgList    = {};
var type2FuncList  = {};
var fontList = { Prototype: "", Pagella: "", times: "", RobotoCondensed: "" };
var lastAutoSave = "";
var extraRows = 0;
var aCanvases = [];
var selectedLayerId = null; // calque actuellement sélectionné

// ============================================================
// CANVAS DE TRANSPARENCE RÉUTILISABLE (FIX : plus de création à chaque clic)
// ============================================================
var _transparencyCanvas = document.createElement("canvas");
var _transparencyCtx    = _transparencyCanvas.getContext("2d");

// ============================================================
// DOM PARAMS — nœud unique déplacé dans le calque sélectionné
// ============================================================
var domInputfont = document.getElementById("inputfont");
var domParams    = document.getElementById("params");
domParams.parentNode.removeChild(domParams);
domParams.classList.remove("hidden");

// ============================================================
// HISTORIQUE — Ctrl+Z / Ctrl+Y
// ============================================================
var undoHistory = [];
var undoIndex   = -1;
var MAX_HISTORY = 50;

function saveToHistory() {
  // Point 10 (13 décembre) : coût automatique (case « Auto » de l'onglet Équilibrage) mis à jour avant la photo de l'état.
  // Point 98 (14 décembre) : icône d'extension automatique (Vénus, Colonies, Turmoil) ajoutée ou retirée avant la photo.
  if (window.TMErgo && TMErgo.extAuto) { try { if (TMErgo.extAuto() && typeof drawProject === "function") drawProject(); } catch (e) { console.warn("[TM]", e); } }
  if (window.TMAssist && TMAssist.autoCost) { try { if (TMAssist.autoCost() && typeof drawProject === "function") drawProject(); } catch (e) { console.warn("[TM]", e); } }
  if (undoIndex < undoHistory.length - 1) {
    undoHistory = undoHistory.slice(0, undoIndex + 1);
  }
  undoHistory.push(stateJson());
  if (undoHistory.length > MAX_HISTORY) { undoHistory.shift(); }
  else { undoIndex++; }
  updateUndoButtons();
}
// Photo de l'état de la carte (même format que l'historique d'annulation).
function stateJson() {
  var layerDivs = document.getElementsByClassName("divRec");
  var state = { layers: [], order: [] };
  for (var i = 0; i < layerDivs.length; i++) {
    var id = layerDivs[i].id;
    state.order.push(id);
    var layerCopy = JSON.parse(JSON.stringify(aLayers[id]));
    // Sauvegarder aussi le nom affiché
    var nameEl = layerDivs[i].querySelector("input[type=text]");
    if (nameEl) layerCopy.name = nameEl.value;
    state.layers.push({ id: id, data: layerCopy });
  }
  return JSON.stringify(state);
}
// Point 126 : remet la carte dans un état photographié (propositions de Claude annulées) ; Ctrl+Z revient en arrière.
function restoreStateJson(s) {
  if (undoIndex < undoHistory.length - 1) undoHistory = undoHistory.slice(0, undoIndex + 1);
  undoHistory.push(s);
  if (undoHistory.length > MAX_HISTORY) { undoHistory.shift(); }
  else { undoIndex++; }
  restoreHistory(undoIndex);
  updateUndoButtons();
}

function undo() {
  if (undoIndex <= 0) return;
  undoIndex--;
  restoreHistory(undoIndex);
}

function redo() {
  if (undoIndex >= undoHistory.length - 1) return;
  undoIndex++;
  restoreHistory(undoIndex);
}

function restoreHistory(idx) {
  var state = JSON.parse(undoHistory[idx]);
  var layerlist = document.getElementById("layerlist");

  // Détacher domParams avant de vider le DOM
  if (domParams.parentNode && domParams.parentNode !== document.getElementById("main-content")) {
    domParams.parentNode.removeChild(domParams);
  }
  selectedLayerId = null;

  // Vider complètement le DOM de la liste de calques
  layerlist.innerHTML = "";

  // Reconstruire ddcount à partir des IDs sauvegardés
  var maxId = -1;
  for (var i = 0; i < state.order.length; i++) {
    var numPart = parseInt(state.order[i].replace("dragdropdiv",""), 10);
    if (numPart > maxId) maxId = numPart;
  }
  ddcount = maxId + 1;

  // Recréer aLayers et reconstruire les divs DOM
  aLayers = {};
  for (var i = 0; i < state.layers.length; i++) {
    var savedId   = state.layers[i].id;
    var savedData = state.layers[i].data;
    aLayers[savedId] = savedData;

    // Recréer le div DOM pour ce calque
    var isBase = (savedId === "dragdropdiv0");
    var toAdd = document.createElement("div");
    toAdd.id = savedId;
    toAdd.classList.add("divRec");
    if (!isBase) toAdd.draggable = true;

    if (!isBase) {
      var cb = document.createElement("input");
      cb.type = "checkbox"; cb.classList.add("groupcheck"); cb.classList.add("vis-hidden"); cb.checked = false;
      toAdd.appendChild(cb);
    }

    var childAdd = document.createElement("div");
    childAdd.classList.add("inside");
    childAdd.onclick = selectLayer;

    // Miniature
    childAdd.appendChild(createLayerThumb(savedData));

    var nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.id = "layername" + savedId.replace("dragdropdiv","");
    nameInput.maxLength = 20; nameInput.size = 15;
    nameInput.value = savedData.name || (isBase ? t("layer_base") : savedData.type || "");
    nameInput.onchange = function() { updateLayerName(this); };
    childAdd.appendChild(nameInput);

    if (!isBase) {
      var lk = document.createElement("span");
      lk.className = "layer-lock";
      lk.title = savedData.locked ? "Déverrouiller" : "Verrouiller";
      lk.innerText = savedData.locked ? "🔒" : "🔓";
      lk.style.cssText = "cursor:pointer;font-size:11px;flex-shrink:0;opacity:0.7;";
      lk.onclick = function(e) {
        e.stopPropagation();
        var divId = this.parentNode.parentNode.id;
        if (window.TMErgo && TMErgo.verrouPossible && TMErgo.verrouPossible(aLayers[divId])) { TMErgo.basculerVerrou(divId); return; }   // point 738
        aLayers[divId].locked = !aLayers[divId].locked;
        this.innerText = aLayers[divId].locked ? "🔒" : "🔓";
        this.title = aLayers[divId].locked ? t("lock_unlock") : t("lock_lock");
        saveToHistory();
      };
      childAdd.appendChild(lk);

      var delBtn = document.createElement("button");
      delBtn.innerHTML = "X"; delBtn.style.float = "right";
      delBtn.onclick = function(e) { deleteListItem(e, this); };
      childAdd.appendChild(delBtn);
    }

    toAdd.appendChild(childAdd);
    layerlist.appendChild(toAdd);
  }

  // Réappliquer le tri drag&drop
  sortable(layerlist, function() {});

  drawProject();
  updateUndoButtons();
}

function updateUndoButtons() {
  var u  = document.getElementById("btn-undo");
  var r  = document.getElementById("btn-redo");
  var ut = document.getElementById("btn-undo-top");
  var rt = document.getElementById("btn-redo-top");
  var canUndo = undoIndex > 0;
  var canRedo = undoIndex < undoHistory.length - 1;
  ["mini-undo", "mini-redo"].forEach(function (id, i) { var m = document.getElementById(id); if (m) m.disabled = !(i ? canRedo : canUndo); });   // point 574
  if (u)  u.disabled  = !canUndo;
  if (r)  r.disabled  = !canRedo;
  if (ut) ut.disabled = !canUndo;
  if (rt) rt.disabled = !canRedo;
}

var _historySaveTimer = null;
function debounceSaveHistory() {
  if (_historySaveTimer) clearTimeout(_historySaveTimer);
  _historySaveTimer = setTimeout(function() { saveToHistory(); }, 800);
}

// Point 191 : un champ où l'on écrit (texte, zone de texte) garde son propre Ctrl+Z ; partout ailleurs (curseur du zoom,
// case à cocher, bouton, liste…), Ctrl+Z / Ctrl+Y annulent et rétablissent sur la carte. Majuscules (verr. maj.),
// Cmd sur Mac et Ctrl+Maj+Z (rétablir) compris. Point 166 (habillage 10) : une fenêtre d'avis rangée sur le côté
// (.tm-cote) laisse Ctrl+Z annuler sur la carte (boutons « Appliquer »).
function champDeSaisie(el) {
  if (!el || !el.tagName) return false;
  if (el.isContentEditable || el.tagName === "TEXTAREA") return true;
  if (el.tagName !== "INPUT") return false;
  return /^(text|search|url|email|password|number|tel)$/.test(el.type || "text");
}
// Point 588 : le presse-papiers reçoit une marque quand un élément de la carte est copié. Sans elle, une image copiée plus tôt (capture
// d'écran) y restait, et Ctrl+V remplaçait l'illustration au lieu de coller l'élément.
document.addEventListener("copy", function (e) {
  if (champDeSaisie(e.target) || champDeSaisie(document.activeElement) || document.querySelector(".overlay:not(.hidden):not(.tm-cote)")) return;
  if (String(window.getSelection() || "").trim() || !_copiedLayer || !e.clipboardData) return;
  if (!groupActive() && (!selectedLayerId || selectedLayerId === "dragdropdiv0")) return;
  e.clipboardData.setData("text/plain", COPIE_TEXTE); e.preventDefault();
});
document.addEventListener("keydown", function(e) {
  var k = String(e.key || "").toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (mod && !e.altKey && (k === "z" || k === "y") && !champDeSaisie(e.target) && !document.querySelector(".overlay:not(.hidden):not(.tm-cote)")) {
    e.preventDefault();
    if (k === "y" || e.shiftKey) redo(); else undo();
    return;
  }
  // Point 588 : après un curseur, une case ou une liste (qui gardent le clavier), Ctrl+C et Ctrl+V parlent de la carte.
  var copie = mod && !e.altKey && !e.shiftKey && (k === "c" || k === "v") && !champDeSaisie(e.target) && !document.querySelector(".overlay:not(.hidden):not(.tm-cote)");
  if (!copie && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT")) return;
  // Copier le calque sélectionné
  // Point 166 (habillage 10) : un texte sélectionné à la souris (ex. un titre proposé dans « Avis Claude ») se copie
  // normalement : avant, Ctrl+C copiait le calque et bloquait la copie du texte (le collage donnait du vide).
  if (copie && k === "c") {
    var sel = window.getSelection ? String(window.getSelection() || "") : "";
    if (sel.trim()) return;
    copySelectedLayer();   // pas de preventDefault : l'événement « copy » marque le presse-papiers (juste en dessous)
  }
  // Coller le calque copié
  // Point 138 : pas de preventDefault, pour que le navigateur envoie l'événement « paste » (une image collée devient
  // l'illustration, voir ergo/illustration.js) ; sans événement « paste », le calque copié est collé quand même.
  if (copie && k === "v" && window.TMErgo) {
    clearTimeout(TMErgo._pasteTimer);
    TMErgo._pasteTimer = setTimeout(function () { TMErgo._pasteTimer = null; pasteLayer(); }, 120);
  }
  // Supprimer le calque sélectionné avec la touche Suppr/Delete
  if ((e.key === "Delete" || e.key === "Backspace")) {
    // Point 8 : si mode groupe avec éléments groupés, supprimer tout le groupe
    var groupChecked = document.getElementById("groupmode").checked;
    if (groupChecked && groupSelection.length > 0) {
      e.preventDefault();
      var toDelete = groupSelection.slice(); // copie
      for (var gi = 0; gi < toDelete.length; gi++) {
        var gid = toDelete[gi];
        if (gid === "dragdropdiv0") continue; // Base intouchable
        var gDiv = document.getElementById(gid);
        if (!gDiv) continue;
        if (domParams.parentNode === gDiv) gDiv.removeChild(domParams);
        delete aLayers[gid];
        gDiv.parentNode.removeChild(gDiv);
      }
      groupSelection = [];
      selectedLayerId = null;
      if (window.TMErgo) TMErgo.afterDelete();
      drawProject();
      saveToHistory();
      return;
    }
    // Sinon : supprimer le calque sélectionné individuellement
    if (selectedLayerId && selectedLayerId !== "dragdropdiv0") {
      e.preventDefault();
      var layerToDelete = document.getElementById(selectedLayerId);
      if (layerToDelete) {
        var layer = aLayers[selectedLayerId];
        if (layer && layer.locked && !layer._verrou && !layer._supprOk) {   // point 738 : un élément verrouillé d’un double-clic se supprime directement
          // Audit B : fenêtre du site au lieu de la boîte du navigateur ; Suppr est relancé après « Supprimer ».
          var id0 = selectedLayerId;
          TMDialogue.confirmer(t("confirm_locked"), { oui: "Supprimer", non: "Garder" }).then(function (ok) {
            if (!ok || !aLayers[id0]) return;
            aLayers[id0]._supprOk = true; selectedLayerId = id0;
            document.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true }));
          });
          return;
        }
        if (domParams.parentNode === layerToDelete) layerToDelete.removeChild(domParams);
        delete aLayers[selectedLayerId];
        layerToDelete.parentNode.removeChild(layerToDelete);
        selectedLayerId = null;
        if (window.TMErgo) TMErgo.afterDelete();
        drawProject();
        saveToHistory();
      }
    }
  }
});
