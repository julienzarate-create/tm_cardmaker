"use strict";
// ============================================================
// IMAGES UTILISATEUR
// ============================================================
function addUserFile(th) {
  if (!th.value) return;
  try {
    var file = th.files[0];
    if (file.type && file.type.indexOf("image") === -1) { TMDialogue.alerte(t("alert_not_image")); return; }
    mostRecentFile = file;
    var reader = new FileReader();
    reader.addEventListener("load", function() {
      var newI = new Image();
      newI.onload = userImageLoaded;
      newI.src    = reader.result;
      newI.crossOrigin = "Anonymous";
    });
    reader.readAsDataURL(file);
  } catch(e) {
    projectLoad = false;
    TMDialogue.alerte(t("alert_load_error"));
  }
  th.value = "";
}

function getImageFromUrl(url, callback) {
  var img = new Image();
  img.setAttribute("crossOrigin", "anonymous");
  img.onload = function() {
    var canvas = document.createElement("canvas");
    canvas.width = this.width; canvas.height = this.height;
    var ctx = canvas.getContext("2d");
    ctx.drawImage(this, 0, 0);
    var dataURI  = canvas.toDataURL("image/jpg");
    var byteString = dataURI.split(",")[0].indexOf("base64") >= 0
      ? atob(dataURI.split(",")[1]) : unescape(dataURI.split(",")[1]);
    var mimeString = dataURI.split(",")[0].split(":")[1].split(";")[0];
    var ia = new Uint8Array(byteString.length);
    for (var i = 0; i < byteString.length; i++) ia[i] = byteString.charCodeAt(i);
    callback(new Blob([ia], {type: mimeString}));
  };
  img.src = url;
}

var _projetDejaVide = false;
function loadInitialProject(url) {
  projectLoad = true; _projetDejaVide = true;
  try {
    getImageFromUrl(url, function(blobImage) {
      var reader = new FileReader();
      reader.addEventListener("load", function() {
        var newI = new Image();
        newI.onload = userImageLoaded;
        newI.src    = reader.result;
        newI.crossOrigin = "Anonymous";
      });
      reader.readAsDataURL(blobImage);
    });
  } catch(e) {
    projectLoad = false;
    TMDialogue.alerte(t("alert_project_error") + e);
  }
}

var oLoadedProject;
function userImageLoaded() {
  if (projectLoad) {
    try {
      // Point 778 : le fichier est lu sur un canevas à lui, et tout de suite. Avant, il était posé sur le canevas de la carte puis
      // relu 50 ms plus tard : le moindre dessin de la carte entre les deux (clic, carte précédente qui finit de s'afficher)
      // effaçait le fichier, la lecture échouait sans rien dire, et la carte restée à l'écran prenait le numéro de celle-ci.
      var c = document.createElement("canvas");
      var ctx = c.getContext("2d", { willReadFrequently: true });
      c.width = this.width; c.height = this.height;
      ctx.drawImage(this, 0, 0);
      oLoadedProject = this;
      (function() {
        try {
          var imgData = ctx.getImageData(0, 0, c.width, c.height);
          var tmp = "tm_cmV01";
          var p   = 0;
          var ob  = array2string(imgData.data, p, 8);
          if (ob.str !== tmp) throw "project";
          p = ob.pos;
          var posOb   = array2string(imgData.data, p, 0); var posStr   = posOb.str; p = posOb.pos;
          var layerOb = array2string(imgData.data, p, 0); var layerStr = layerOb.str;
          var pos = JSON.parse(posStr);
          var localCanvases = [];
          for (var ii = 0; ii < pos.length; ii++) {
            var cvs = document.createElement("CANVAS");
            cvs.id = "canvas" + ii; cvs.width = pos[ii].width; cvs.height = pos[ii].height;
            var nctx = cvs.getContext("2d");
            nctx.drawImage(oLoadedProject, pos[ii].x, pos[ii].y, pos[ii].width, pos[ii].height, 0, 0, pos[ii].width, pos[ii].height);
            localCanvases.push(cvs);
          }
          var newLayers = JSON.parse(layerStr);
          // Le fichier est bien un projet : nouvelle carte (l'ancienne reste dans « 🗂️ Mes cartes »).
          if (!_projetDejaVide) { resetProject(false); if (window.TMAssist && TMAssist.resetCard) TMAssist.resetCard(); }
          _projetDejaVide = false;
          // Détecter si c'est un fichier de notre fork (sentinelle _jz en tête)
          var _isNativeFork = (newLayers.length && newLayers[0]._jz);
          // Point 156 : série et numéro gardés tels quels (ou lus dans le nom du fichier pour un RAW plus ancien).
          if (_isNativeFork) lireTete(newLayers.shift(), mostRecentFile && mostRecentFile.name, true);
          else if (window.TMNum) TMNum.depuisSauvegarde({}, mostRecentFile && mostRecentFile.name);
          for (var jj = 0; jj < newLayers.length; jj++) {
            if (newLayers[0] && newLayers[0].type === "base" && aLayers["dragdropdiv0"]) {
              var base = aLayers["dragdropdiv0"];
              base.width = newLayers[0].width; base.height = newLayers[0].height; base.color = newLayers[0].color;
              if (newLayers[0]._tplVerrou) base._tplVerrou = true; else delete base._tplVerrou;   // audit G1 : cadenas du modèle
              if (Array.isArray(newLayers[0]._ajouts) && newLayers[0]._ajouts.length) base._ajouts = newLayers[0]._ajouts; else delete base._ajouts;   // point 185
              if (newLayers[0]._imgH && typeof newLayers[0]._imgH === "object") base._imgH = newLayers[0]._imgH; else delete base._imgH;   // point 284
              if (newLayers[0]._place) base._place = 1; else delete base._place;   // « Optimiser la place »
              if (typeof newLayers[0]._prixCible === "number" && isFinite(newLayers[0]._prixCible)) { base._prixCible = newLayers[0]._prixCible; base._autoCost = false; } else delete base._prixCible;   // point 79 (habillage 5)
              if (typeof newLayers[0]._consigne === "string" && newLayers[0]._consigne) base._consigne = newLayers[0]._consigne; else delete base._consigne;   // effet attendu (carte préparée par l'analyse)
              if (Array.isArray(newLayers[0]._horsCompte) && newLayers[0]._horsCompte.length) base._horsCompte = newLayers[0]._horsCompte; else delete base._horsCompte;   // point 465
              if (newLayers[0]._equil && typeof newLayers[0]._equil === "object") base._equil = newLayers[0]._equil; else delete base._equil;   // point 477
              if (typeof newLayers[0]._nomCarte === "string" && newLayers[0]._nomCarte) base._nomCarte = newLayers[0]._nomCarte.slice(0, 80); else delete base._nomCarte;   // point 527
              newLayers.shift(); jj = 0; if (!newLayers.length) break;
            }
            if ((newLayers[jj].type === "userFile") || (newLayers[jj].type === "embedded")) {
              newLayers[jj].iNum = userImageList.length;
              userImageList.push(localCanvases.shift());
              newLayers[jj].type = "embedded";
            }
          }
          loadFrom(newLayers, false, _isNativeFork ? "natif" : undefined);
          if (window.TMSeries) TMSeries.convertirInconnues();   // point 44 bis : icône découpée devenue un élément du site
          if (window.TMCartes) TMCartes.commencee();
          projectLoad = false;
          setTimeout(drawProject, 100);
        } catch(err) {
          projectLoad = false;
          console.warn("Erreur de chargement projet :", err);
        }
      })();
    } catch(e) {
      projectLoad = false;
    }
  } else {
    var layer = {
      type:"userFile", iNum:userImageList.length,
      x:0, y:0, width:this.width, height:this.height,
      alpha:100, sx:0, sy:0, swidth:this.width, sheight:this.height,
      params:"allimages clipimages"
    };
    layer.filename = mostRecentFile.name;
    userImageList.push(this);

    // Insérer le calque juste après Base (dragdropdiv0), avant le template
    var layerlist = document.getElementById("layerlist");
    var baseDiv = document.getElementById("dragdropdiv0");

    var toAddU = document.createElement("div");
    toAddU.id = "dragdropdiv" + ddcount;
    toAddU.classList.add("divRec");
    toAddU.draggable = true;

    var cbU = document.createElement("input");
    cbU.type = "checkbox"; cbU.classList.add("groupcheck"); cbU.classList.add("vis-hidden"); cbU.checked = false;
    toAddU.appendChild(cbU);

    var childAddU = document.createElement("div");
    childAddU.classList.add("inside");
    childAddU.appendChild(createLayerThumb(layer));
    childAddU.appendChild(createTextbox(t("layer_local") + layer.filename));
    childAddU.onclick = selectLayer;
    childAddU.appendChild(createLockIcon(layer));
    childAddU.appendChild(deleteButton());
    toAddU.appendChild(childAddU);

    aLayers[toAddU.id] = layer;
    ddcount++;

    if (baseDiv && baseDiv.nextSibling) {
      layerlist.insertBefore(toAddU, baseDiv.nextSibling);
    } else {
      layerlist.appendChild(toAddU);
    }
    if (window.TMErgo) TMErgo.afterAddImage(toAddU.id);
    sortable(layerlist, function() {});
    drawProject();
  }
}

// ============================================================
// IMAGES WEB
// ============================================================
function loadWebImage() {
  var url = document.getElementById("url2load").value;
  var img = new Image();
  img.onload = function() { webImageLoaded(img); };
  img.src = url;
  img.crossOrigin = "Anonymous";
  closeOverlay("overlay");
}

function webImageLoaded(th) {
  var layer = {
    type:"webFile", iNum:userImageList.length,
    x:0, y:0, width:th.width, height:th.height,
    alpha:100, sx:0, sy:0, swidth:th.width, sheight:th.height,
    filename:th.src, params:"allimages clipimages"
  };
  userImageList.push(th);
  addLayer(t("layer_web"), layer);
  drawProject();
}

function reloadWebImage(url) {
  var img = new Image();
  img.onload = function() { webImageReloaded(img); };
  img.src = url;
  img.crossOrigin = "Anonymous";
}

function webImageReloaded(th) {
  var iNum = userImageList.length;
  userImageList.push(th);
  for (var l in aLayers) {
    // Lot B : les images du site (fond et logo d'une corporation) sont gardées avec leur chemin relatif.
    var _fn = aLayers[l].filename; try { _fn = new URL(_fn, location.href).href; } catch (e) { console.warn("[TM]", e); }
    if (aLayers[l].type === "webFile" && (aLayers[l].filename === th.src || _fn === th.src) && aLayers[l].iNum === -1) {
      aLayers[l].iNum = iNum;
    }
  }
  drawProject();
}

// ============================================================
// POLICES
// ============================================================
// Point 226 (16 décembre) : « Ajouter une police web » est retiré de ⚙️ Paramètres. Les polices gardées avant
// (session 7, point 236) se chargent toujours au démarrage, pour que les anciennes cartes s'affichent pareil.
function savedFonts() { try { var v = JSON.parse(lsGet("tm_polices") || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
function fontNameOf(url) { var m = /family=([^:&"]+)/.exec(url); return m ? decodeURIComponent(m[1]).replace(/\+/g, " ") : url; }
window.addEventListener("load", function () {
  savedFonts().forEach(function (u) { if (!fontList[fontNameOf(u)]) { try { loadFont(u); } catch (e) { console.warn("[TM]", e); } } });
});

function loadFont(url) {
  if (!url.startsWith("http")) {
    var httpPos = url.indexOf("http");
    if (httpPos > 0) url = url.slice(httpPos, url.indexOf(url.charAt(httpPos-1), httpPos));
  }
  var domLink = document.createElement("link");
  domLink.href = url; domLink.rel = "stylesheet";
  document.body.appendChild(domLink);

  var fontName = url.slice(url.indexOf("family=") + 7);
  fontName = fontName.replace(/["&]/g, ":").slice(0, fontName.indexOf(":"));
  fontName = fontName.replace(/\+/g, " ");

  var domOpt = document.createElement("option");
  domOpt.value = fontName; domOpt.style.fontFamily = fontName; domOpt.innerText = fontName;
  fontList[fontName] = url;
  domInputfont.appendChild(domOpt);
}
