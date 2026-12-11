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
function applyZoomSlider(val) {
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

// ============================================================
// MODE COMPARAISON — calque normal
// ============================================================
function openCompareMode() {
  document.getElementById("compare-fileselection").click();
}

function loadCompareImage(input) {
  if (!input.files || !input.files[0]) return;
  var file = input.files[0];
  mostRecentFile = { name: file.name };
  var reader = new FileReader();
  reader.onload = function(e) {
    var img = new Image();
    img.onload = function() {
      // Supprimer l'ancien calque référence s'il existe
      var layerDivs = document.getElementsByClassName("divRec");
      for (var ri = layerDivs.length - 1; ri >= 0; ri--) {
        var rl = aLayers[layerDivs[ri].id];
        if (rl && rl._isReference) {
          if (domParams.parentNode === layerDivs[ri]) layerDivs[ri].removeChild(domParams);
          delete aLayers[layerDivs[ri].id];
          layerDivs[ri].parentNode.removeChild(layerDivs[ri]);
          break;
        }
      }
      // Créer le calque référence comme un userFile normal
      var iNum = userImageList.length;
      userImageList.push(img);
      var layer = {
        type: "userFile", iNum: iNum,
        x: 0, y: 0,
        width: img.width, height: img.height,
        alpha: 50,  // opacité 50% par défaut
        sx: 0, sy: 0, swidth: img.width, sheight: img.height,
        params: "allimages clipimages",
        filename: file.name,
        _isReference: true,
        name: "Référence"
      };
      // Insérer en deuxième position (juste après Base)
      var layerlist = document.getElementById("layerlist");
      var baseDiv   = document.getElementById("dragdropdiv0");
      var toAdd = document.createElement("div");
      toAdd.id = "dragdropdiv" + ddcount;
      toAdd.classList.add("divRec");
      toAdd.draggable = true;
      var cb = document.createElement("input");
      cb.type = "checkbox"; cb.classList.add("groupcheck"); cb.classList.add("vis-hidden");
      toAdd.appendChild(cb);
      var childAdd = document.createElement("div");
      childAdd.classList.add("inside");
      childAdd.onclick = selectLayer;
      childAdd.appendChild(createLayerThumb(layer));
      childAdd.appendChild(createTextbox("Référence"));
      childAdd.appendChild(createLockIcon(layer));
      childAdd.appendChild(deleteButton());
      toAdd.appendChild(childAdd);
      aLayers[toAdd.id] = layer;
      ddcount++;
      // Insérer en DERNIÈRE position (tout en bas)
      layerlist.appendChild(toAdd);
      sortable(layerlist, function() {});
      drawProject();
      saveToHistory();
      input.value = "";
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

// ============================================================
// INIT SETTINGS AU DÉMARRAGE
// ============================================================
(function initSettings() {
  // Appliquer watermark selon préférence sauvegardée
  var wm = document.getElementById('shortcuts-watermark');
  if (wm) {
    if (WATERMARK_ON) {
      wm.classList.remove('hidden');
    } else {
      wm.classList.add('hidden');
    }
  }
  // Sync checkbox watermark
  var cbWm = document.getElementById('cb-watermark');
  if (cbWm) cbWm.checked = WATERMARK_ON;
  // Point 23 : brancher le bouton settings ici (openSettings est défini dans ce bloc)
  var settingsBtn = document.getElementById('settings-btn');
  if (settingsBtn) settingsBtn.addEventListener('click', function() { openSettings(); });
  // Appliquer langue après que tout le DOM/JS soit chargé
  // (appelé depuis init() après resetProject)
})();
