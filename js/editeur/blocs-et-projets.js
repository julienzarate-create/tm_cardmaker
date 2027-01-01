"use strict";
// ============================================================
// AUTOSAVE — FIX : ne plus écrire pendant le drag
// ============================================================
// COMPATIBILITÉ FICHIERS SLICEOFBREAD ORIGINAL
// Table de remapping : iNum original SliceOfBread -> ancien iNum de notre fork (numérotation figée ANCIENS_NUMEROS, js/catalogue.js)
// Établie empiriquement depuis des fichiers projet réels (ancres: megacredit=11, bar=15,
// max_big=33, min_medium=37, tags/power=68, tiles/city=74)
var legacyBlockRemap = {
  // Calibré empiriquement sur 17 fichiers Raw SliceOfBread originaux.
  // Zones ✓ = confirmées par params (res_otherbg, tag_otherbg, tiles_otherbg, mc_otherbg)
  //           ou par corrélation visuelle carte/iNum.
  // Zones (d) = déduites par contiguïté.

  // REQUISITES : min_medium=37✓, normal=38(d)
  37: 34,   // requisites/min_medium ✓
  38: 35,   // requisites/normal (d)

  // RESOURCES : commence à 39✓ (sans res_otherbg_hidden ni data ni fighter)
  39: 36,   // resources/animal ✓
  40: 37,   // resources/card ✓
  41: 40,   // resources/floater ✓ (data[38]+fighter[39] insérés dans notre fork)
  42: 41,   // resources/heat ✓
  43: 42,   // resources/microbe ✓
  // 44=plant, 45=power, 46=radiation... sont IDENTIQUES entre original et notre fork ✓

  // TAGS : ancres ✓ sur earth=55, event=56, jovian=57, mars=58,
  //        microbe=63, plant=67, power=68, science=70, space=71, venus=72, wild=73
  //        (52-54 = animal,building,city supposés identiques)
  //        (59-62, 64-66, 69 = tags extras de SoB non remappés car inconnus)
  57: 59,   // tags/jovian ✓
  58: 60,   // tags/mars ✓
  63: 61,   // tags/microbe ✓
  67: 65,   // tags/plant ✓
  68: 66,   // tags/power ✓
  70: 68,   // tags/science ✓
  71: 69,   // tags/space ✓
  72: 70,   // tags/venus ✓
  73: 71,   // tags/wild ✓

  // TILES : commence à 74✓ (décalage -2 vs notre liste qui commence à 72)
  74: 72, 75: 73, 76: 74, 77: 75, 78: 76, 79: 77, 80: 78, 81: 79, 82: 80,

  // VPs : commence à 83✓ (décalage -2 vs notre liste qui commence à 81)
  83: 81, 84: 82, 85: 83, 86: 84, 87: 85, 88: 86,
  89: 87, 90: 88, 91: 89, 92: 90, 93: 91,

  // MISC/TEMPLATES fin : décalage -2 (d)
  94: 92, 95: 93, 96: 94, 97: 95, 98: 96, 99: 97
};

function applyLegacyRemap(layers) {
  for (var i = 0; i < layers.length; i++) {
    var l = layers[i];
    if (l.type === "block" && typeof l.iNum === "number") {
      var remapped = legacyBlockRemap[l.iNum];
      if (remapped !== undefined) l.iNum = remapped;
    }
  }
  return layers;
}

// ============================================================
// Un calque d'élément est enregistré avec la CLÉ de l'élément ("dossier/image"), jamais avec son numéro :
// le catalogue peut ainsi être réordonné ou complété sans casser les projets enregistrés.
function layersForSaving(layers) {
  return layers.map(function (l) {
    if (!l || l.type !== "block" || !blockList[l.iNum]) return l;
    var c = {};
    for (var k in l) { if (k === "iNum") c.cle = Catalogue.cle(blockList[l.iNum]); else c[k] = l[k]; }
    return c;
  });
}
// Calques lus dans une sauvegarde → calques de la session (chaque élément retrouve son numéro du moment).
//   natif = false : fichier du site d'origine (SliceOfBread), numérotation d'origine à convertir d'abord.
function layersFromSaved(saved, natif) {
  saved = JSON.parse(JSON.stringify(saved));
  if (!natif) saved = applyLegacyRemap(saved);
  var perdus = [];
  saved.forEach(function (l) {
    if (!l || l.type !== "block") return;
    var n = Catalogue.numeroEnregistre(l);
    if (n < 0) perdus.push(l.cle !== undefined ? l.cle : "n° " + l.iNum);
    delete l.cle;
    l.iNum = n;
  });
  if (perdus.length) console.warn("Éléments inconnus du catalogue, ignorés à l'ouverture : " + perdus.join(", "));
  _ignores += perdus.length;
  return saved;
}
// Point 156b : un élément inconnu (retiré du site, ou venu d'une version plus récente) est ignoré, jamais bloquant ;
// un message en français le dit une fois le projet ouvert.
var _ignores = 0, _formatRecent = false;
// Version du fichier en cours d'ouverture (1 = avant le 14 décembre 2026, ou fichier SliceOfBread).
var _versionLue = 3;
function lireTete(t, nomFichierOuvert, depuisFichier) {
  if (!t || !t._jz) return;
  _versionLue = typeof t.v === "number" ? t.v : 1;
  if (typeof t.v === "number" && t.v > FORMAT_RAW) _formatRecent = true;
  if (window.TMNum) TMNum.depuisSauvegarde(t, nomFichierOuvert);
  // Point 198 (habillage 16) : derniers avis Claude / ChatGPT gardés dans le RAW (champ facultatif « avis »).
  if (window.TMAvisDernier && depuisFichier) TMAvisDernier.depuisRaw(t.avis);
  if (window.TMOrigine && depuisFichier) TMOrigine.depuisRaw(t.imageOrigine);   // point 257 (champ facultatif)
  if (window.TMPolices && depuisFichier) TMPolices.depuisRaw(t.polices);   // point 502 (champ facultatif)
}
// Point 198 : tête d'un RAW exporté = marque, version, série et numéro, et (facultatif) les derniers avis de la carte.
function avisDansTete(tete) {
  try { var av = window.TMAvisDernier ? TMAvisDernier.tete() : null; if (av) tete.avis = av; } catch (e) { console.warn("[TM]", e); }
  return tete;
}
function messageOuverture() {
  var m = [];
  if (_ignores) m.push(_ignores === 1 ? "1 élément n’existe plus et a été ignoré." : _ignores + " éléments n’existent plus et ont été ignorés.");
  if (_formatRecent) m.push("Ce fichier vient d’une version plus récente du site : ce que cette version ne connaît pas a été ignoré.");
  _ignores = 0; _formatRecent = false;
  if (!m.length) return;
  window.TM_DERNIER_MESSAGE = m.join(" ");
  if (window.TMErgo && TMErgo.toast) TMErgo.toast(m.join(" ")); else console.warn(m.join(" "));
}
// 24 décembre 2026 (carte abîmée après Ctrl + F5) : une carte ouverte en partie ne remplace JAMAIS la bonne version gardée. Rien
// n'est écrit (sauvegarde automatique et « Mes cartes ») tant que la carte en cours n'est pas entièrement de retour :
//  demarrage : tous les fichiers du site ne sont pas encore là ; images : l'illustration est en cours de lecture ;
//  erreur : la carte ne s'est pas ouverte en entier (levé par l'ouverture d'une autre carte) ;
//  ailleurs : la carte est écrite par un autre onglet (point 688, js/onglets.js).
var _ecritureSuspendue = { demarrage: false, images: false, erreur: false, ailleurs: false };
function ecritureSuspendue() { return _ecritureSuspendue.demarrage || _ecritureSuspendue.images || _ecritureSuspendue.erreur || _ecritureSuspendue.ailleurs; }
function autoSave(layers) {
  if (ecritureSuspendue()) return;
  // Insérer un objet sentinelle en tête pour marquer les fichiers de notre fork
  // Tête : marque de ce site, version du format (point 156b), série et numéro de la carte (point 156).
  var tete = {_jz:1, v:FORMAT_RAW}, num = window.TMNum ? TMNum.tete() : {};
  for (var k in num) tete[k] = num[k];
  var marked = [tete].concat(layersForSaving(layers));
  lastAutoSave = projectDataToJson(marked);
  try {
    if (typeof Storage !== "undefined") {
      if (window.TMCartes) TMCartes.garderAuto(lastAutoSave); else localStorage.setItem("autosave", lastAutoSave);
    }
  } catch(e) {
    console.warn("Autosave échoué :", e);
  }
  // 🗂️ Mes cartes (js/mes-cartes.js) : la carte, images comprises, est gardée une seconde après la dernière modification.
  if (window.TMCartes) TMCartes.planifier();
}

// ============================================================
// CHARGEMENT DES BLOCS (FIX : addBlockMenuItem et onBlockLoad fusionnés)
// ============================================================
function fetchBlock(num) {
  var imageObj = new Image();
  imageObj.onload  = onBlockLoad;
  imageObj.onerror = function() { console.warn("Image introuvable :", blockList[this.dataindex].src); relancerImage(this.dataindex); };
  imageObj.src = blockList[num].putUnder + "/" + blockList[num].src + ".png";
  imageObj.dataindex = num;
  blockList[num].obj = imageObj;
  if (blockList[num].text.indexOf("otherbg") !== -1) {
    otherBgList[blockList[num].text] = imageObj;
  }
}

// Une image dont le chargement a échoué (coupure du réseau) est « complete » mais indessinable : la dessiner arrêtait TOUT le dessin de
// la carte (« broken state », journal du 31 décembre). Elle est redemandée 5 fois (2, 4, 8, 16, 32 s), puis au retour du réseau.
var IMAGES_RATEES = {};
function relancerImage(num, tout_de_suite) {
  var r = IMAGES_RATEES[num] || (IMAGES_RATEES[num] = { n: 0, t: 0 });
  if (r.t) return;
  if (tout_de_suite) r.n = 0;
  if (r.n >= 5) return;
  r.t = setTimeout(function () {
    r.t = 0; r.n++;
    var o = blockList[num].obj; if (o && o.complete && o.naturalWidth) return;
    fetchBlock(num);
  }, tout_de_suite ? 0 : 2000 * Math.pow(2, r.n));
}
window.addEventListener("online", function () { Object.keys(IMAGES_RATEES).forEach(function (n) { var o = blockList[n].obj; if (!(o && o.naturalWidth)) relancerImage(n, true); }); });
// Image prête à dessiner, ou null (demandée si elle ne l'a jamais été).
function imageLisible(num) {
  var b = blockList[num]; if (!b) return null;
  if (!b.obj) { fetchBlock(num); return null; }
  return b.obj.complete && b.obj.naturalWidth ? b.obj : null;
}

// ---------- Sous-dossiers de la barre latérale ----------
// Un bloc avec folderOwner:"x" porte le mini-bouton ; les blocs avec folder:"x" vont dans le sous-dossier.
// Pour ranger un nouvel asset : lui ajouter folder:"x" dans blockList (toujours à la FIN de la liste).
var SUB_FOLDER_TITLES = {
  special_tiles: { fr: "Tuiles spéciales" },
  mars_spaces:   { fr: "Cases de Mars" },
  card_types:    { fr: "Types de cartes" },
  turmoil:       { fr: "Turmoil" },
  colonies:      { fr: "Colonies" },
  cubes:         { fr: "Cubes" },
  res_special:   { fr: "Ressources spéciales" },
  tags_special:  { fr: "Badges spéciaux" },
  ext_autres: { fr: "Autres extensions" }   // point 97 (avant : « Icônes officielles », session 8, point 249)
};
// Session 7, points 237, 242 et 243 : sous-dossiers ouverts par un BOUTON TEXTE (et non par l'icône d'un de leurs éléments).
// clé du sous-dossier -> rubrique de la barre de gauche où le bouton apparaît.
var TEXT_FOLDER_OWNERS = DOSSIERS_TEXTE;
// Point 151 (habillage 9, audit E24) : les sous-dossiers ouverts / fermés (Badges spéciaux, Tuiles spéciales…) sont
// mémorisés comme les rubriques (LS tm_sb_dossiers), aussi pour une nouvelle carte. Affichage seulement.
function _dossierMemo(key, open) {
  var st = {};
  try { st = JSON.parse(localStorage.getItem("tm_sb_dossiers") || "{}") || {}; } catch (e) { st = {}; }
  if (open === undefined) return !!st[key];
  st[key] = !!open;
  try { localStorage.setItem("tm_sb_dossiers", JSON.stringify(st)); } catch (e) { console.warn("[TM]", e); }
  return !!open;
}
function _ensureTextFolderOwner(key) {
  var id = "sbowner-" + key, own = document.getElementById(id);
  if (own) return own;
  var host = document.getElementById(TEXT_FOLDER_OWNERS[key]); if (!host) return null;
  own = document.createElement("a");
  own.href = "#"; own.id = id; own.className = "sb-icon sb-text-owner"; own.draggable = false;
  own.title = _subFolderTitle(key);
  var lbl = document.createElement("b"); lbl.innerText = _subFolderTitle(key);
  var cnt = document.createElement("span"); cnt.className = "sb-text-owner-n";
  own.appendChild(lbl); own.appendChild(cnt);
  host.appendChild(own);
  var grid = _getSubFolder(key, TEXT_FOLDER_OWNERS[key]), box = grid.parentNode;
  host.insertBefore(box, own.nextSibling);
  own.addEventListener("click", function (e) {
    e.preventDefault();
    var open = !box.classList.contains("open");
    // Point 216 : le dossier (Ressources spéciales…) se déroule au lieu d'apparaître d'un coup.
    if (typeof derouler === "function") derouler(box, open); else box.classList.toggle("open", open);
    own.classList.toggle("folder-open", open);
    _dossierMemo(key, open);
    _updateSubFolderCount(key);
  });
  if (_dossierMemo(key)) { box.classList.add("open"); own.classList.add("folder-open"); _updateSubFolderCount(key); }
  return own;
}
function _subFolderTitle(key) {
  var t2 = SUB_FOLDER_TITLES[key]; if (!t2) return key;
  return t2.fr;
}
var _subFolderBoxes = {};   // sous-dossiers déjà créés (un sous-dossier peut exister avant d'être placé dans la page)
function _getSubFolder(key, putUnder) {
  var box = _subFolderBoxes[key] || document.getElementById("sbfolder-" + key);
  if (!box) {
    box = document.createElement("div");
    box.id = "sbfolder-" + key;
    box.className = "sb-folder";
    var title = document.createElement("div");
    title.className = "sb-folder-title";
    title.innerText = _subFolderTitle(key);
    var grid = document.createElement("div");
    grid.className = "sb-folder-grid";
    box.appendChild(title); box.appendChild(grid);
    _subFolderBoxes[key] = box;
    var container = document.getElementById(putUnder);
    if (container) container.appendChild(box);
  }
  return box.getElementsByClassName("sb-folder-grid")[0];
}
function _attachSubFolder(ownerIcon, key, putUnder) {
  var grid = _getSubFolder(key, putUnder);
  var box = grid.parentNode;
  // Le sous-dossier s'ouvre juste sous la ligne du bouton principal.
  if (ownerIcon.nextSibling) ownerIcon.parentNode.insertBefore(box, ownerIcon.nextSibling.nextSibling || null);
  else ownerIcon.parentNode.appendChild(box);
  var btn = document.createElement("span");
  btn.className = "sb-sub-btn";
  btn.id = "sbsub-" + key;
  btn.title = _subFolderTitle(key);
  btn.innerText = "+";
  btn.addEventListener("mousedown", function (e) { e.stopPropagation(); });
  btn.addEventListener("click", function (e) {
    e.preventDefault(); e.stopPropagation();
    var open = !box.classList.contains("open");
    if (typeof derouler === "function") derouler(box, open); else box.classList.toggle("open", open);
    ownerIcon.classList.toggle("folder-open", open);
    _dossierMemo(key, open);
    btn.innerText = open ? "\u2212" : "+" + (grid.children.length || "");
  });
  btn.draggable = false;
  ownerIcon.appendChild(btn);
  if (_dossierMemo(key)) { box.classList.add("open"); ownerIcon.classList.add("folder-open"); btn.innerText = "\u2212"; }
  _updateSubFolderCount(key);
}
function _updateSubFolderCount(key) {
  var own = document.getElementById("sbowner-" + key), boxT = document.getElementById("sbfolder-" + key);
  if (own && boxT) {
    var nT = boxT.getElementsByClassName("sb-folder-grid")[0].children.length;
    own.getElementsByClassName("sb-text-owner-n")[0].innerText = boxT.classList.contains("open") ? "▲" : (nT ? nT + " éléments ▼" : "");
  }
  var btn = document.getElementById("sbsub-" + key);
  var box = document.getElementById("sbfolder-" + key);
  if (!btn || !box || box.classList.contains("open")) return;
  var n = box.getElementsByClassName("sb-folder-grid")[0].children.length;
  btn.innerText = "+" + (n || "");
}

function _registerBlockInMenu(idx) {
  // FIX : une seule fonction pour créer l'élément de menu (remplace addBlockMenuItem + onBlockLoad dupliqués)
  if (document.getElementById("image" + idx)) return; // déjà présent

  var bl = blockList[idx];
  if (bl.hidden) {
    hiddenImage[bl.text] = idx;
    return;
  }

  var tmpText = bl.text;
  if (!tmpText) {
    tmpText = bl.src.replace(/_/g, " ");
    tmpText = tmpText.charAt(0).toUpperCase() + tmpText.slice(1);
    bl.text = tmpText;
  }

  var icon = document.createElement("a");
  icon.href    = "#";
  icon.id      = "image" + idx;
  icon.className = "sb-icon";
  icon.onclick = addBlock;

  // Drag depuis sidebar vers canvas
  icon.draggable = true;
  icon.addEventListener("dragstart", function(e) {
    e.dataTransfer.setData("text/plain", String(idx));
    e.dataTransfer.effectAllowed = "copy";
    _sbDragIdx = Number(idx);
  });

  var imgSrc = bl.putUnder + "/" + bl.src + ".png";
  var img = document.createElement("img");
  img.src    = imgSrc;
  img.alt    = tmpText;
  img.onerror = function() { this.style.display = "none"; };

  var lbl = document.createElement("span");
  lbl.innerText = tmpText;

  icon.appendChild(img);
  icon.appendChild(lbl);

  // menuSection : bouton rangé dans une autre section que son dossier d'image (ex. M€ dans Ressources).
  var container = document.getElementById(bl.menuSection || bl.putUnder);
  // noMenu : bloc gardé pour les anciens projets, mais plus proposé dans la barre latérale.
  if (bl.noMenu) icon.style.display = "none";
  if (bl.folder) {
    // Rangé dans un sous-dossier : n'encombre pas la section principale.
    if (TEXT_FOLDER_OWNERS[bl.folder]) _ensureTextFolderOwner(bl.folder);
    var fgrid = _getSubFolder(bl.folder, bl.menuSection || bl.putUnder);
    fgrid.appendChild(icon);
    _updateSubFolderCount(bl.folder);
  } else if (container) {
    container.appendChild(icon);
    if (bl.folderOwner) _attachSubFolder(icon, bl.folderOwner, bl.menuSection || bl.putUnder);
  }

  // Templates : aussi dans fromTemplate
  if (bl.putUnder === "templates") {
    var toAdd2 = document.createElement("a");
    toAdd2.onclick   = addMegaTemplate;
    toAdd2.innerText = tmpText;
    toAdd2.href      = "#";
    toAdd2.id        = "mega" + bl.src;
    var ft = document.getElementById("fromTemplate");
    if (ft) ft.appendChild(toAdd2);
  }
}

function onBlockLoad() {
  var idx = this.dataindex;
  _registerBlockInMenu(idx);

  // Mettre à jour dimensions si pas encore définies
  for (var l in aLayers) {
    var lay = aLayers[l];
    if (lay.type === "block" && lay.iNum === idx) {
      if (!lay.width)  lay.width  = blockList[idx].obj.width;
      if (!lay.height) lay.height = blockList[idx].obj.height;
    }
  }
  if (window.TMErgo && TMErgo.onBlockLoad) TMErgo.onBlockLoad(idx);
  drawProject();
}

// ============================================================
// RESET / INITIALISATION
// ============================================================
// loadautosave : true = reprendre la carte en cours ; "attendre" = page vide, la carte sera reprise par js/editeur/demarrage.js.
function resetProject(loadautosave) {
  if (window.TMErgo && TMErgo.modeChoisi) TMErgo.modeChoisi();   // point 700
  document.getElementById("layerlist").innerHTML = "";
  ddcount = 0; aLayers = {}; tagCount = 0;
  undoHistory = []; undoIndex = -1;
  // Audit A2 (31 décembre 2026) : les images de la carte quittée ne restent plus en mémoire jusqu'au prochain F5. Plus aucun calque ni aucune
  // étape d'« Annuler » ne les montre (les deux viennent d'être vidés) ; la carte qui s'ouvre apporte les siennes, à la suite. Les cases sont
  // vidées, jamais retirées : un numéro d'image n'est donc jamais réutilisé pour une autre image. « Remettre l'image d'origine » et « Mes cartes »
  // gardent leurs propres copies.
  for (var iLib = 0; iLib < userImageList.length; iLib++) userImageList[iLib] = null;
  if (window.TMAssist && TMAssist.figerPrix) TMAssist.figerPrix(false);
  antiOverlapCounters = {}; wrapPositions = {};
  groupSelection = [];
  document.getElementById("xcanvases").innerHTML = "";
  aCanvases = [];
  addLayer(t("layer_base"), {type:"base", color:"#ffffff", height:1126, width:826, params:"color"});
  // Point 156 : nouvelle carte = numéro suivant de la série (la reprise automatique relit le sien juste après).
  if (window.TMNum) TMNum.nouvelleCarte();
  // 🗂️ Mes cartes : nouvelle fiche (la reprise automatique garde celle de la carte en cours).
  if (!loadautosave && window.TMCartes) TMCartes.nouvelle();

  // Enregistrer les menus de blocs
  for (var i = 0; i < blockList.length; i++) {
    _registerBlockInMenu(i);
  }
  allLoadingDone(loadautosave);
}

// sauvegarde (facultatif, point 688) : la carte de cet onglet, choisie par TMCartes.avantReprise ; null = page vide.
function allLoadingDone(loadautosave, sauvegarde) {
  document.getElementById("loadprogress").style.display = "none";
  document.getElementById("cmcanvas").style.display = "block";
  if (loadautosave === "attendre") return;
  try {
    if (loadautosave) {
      // La sentinelle _jz (fichier de ce site) est reconnue et retirée par loadFrom.
      // Audit A1 : les images (illustration…) ne sont pas dans la sauvegarde automatique ; « Mes cartes » les rend juste après.
      var sauve = sauvegarde !== undefined ? sauvegarde : JSON.parse(localStorage.getItem("autosave"));
      _imagesReprises = !!(window.TMCartes && sauve && TMCartes.reprendreImages(sauve));
      _ecritureSuspendue.images = _imagesReprises;
      loadFrom(sauve, true);
      // Une carte en cours a été rechargée (F5, réouverture du site) : l'écran d'accueil propose d'y revenir.
      var back = document.getElementById("start-back");
      if (back) back.disabled = !(Object.keys(aLayers).length > 1);
      // Point 186 (habillage 13) : F5 pendant qu'on était dans l'éditeur : on y reste, sur la même carte.
      if (back && !back.disabled && typeof ecranAvantF5 === "function" && ecranAvantF5() === "editeur") hideStart();
    } else {
      drawProject();
    }
  } catch(e) {
    drawProject();
  }
}

// ============================================================
// CHARGEMENT / SAUVEGARDE DE PROJET
// ============================================================
// origine : "modele"  = calques d'un modèle du site (megaTemplates), déjà numérotés pour la session ;
//           "natif"   = sauvegarde de ce site dont la sentinelle a déjà été retirée par l'appelant ;
//           (rien)    = sauvegarde à reconnaître : nos fichiers ont {_jz:1} en premier élément, ceux de SliceOfBread non.
// Point 310 : vrai pendant la lecture d'une carte GARDÉE (pas d'un modèle) : aucun calque de la carte n'en remplace un autre.
var _chargementFidele = false;
function loadFrom(saved, autoload, origine) {
  reloading    = true;
  _chargementFidele = origine !== "modele";
  unreloadable = false;
  _ecritureSuspendue.erreur = false;
  if (origine === "modele") _versionLue = FORMAT_RAW;
  else if (origine !== "natif") _versionLue = saved && saved.length && saved[0] && saved[0]._jz ? (typeof saved[0].v === "number" ? saved[0].v : 1) : 1;
  if (origine === "modele") {
    // rien à convertir
  } else if (origine === "natif") {
    saved = layersFromSaved(saved, true);
  } else if (saved && saved.length && saved[0]._jz) {
    lireTete(saved[0]);
    saved = layersFromSaved(saved.slice(1), true);
  } else {
    saved = layersFromSaved(saved, false);
  }
  var scale = {x:1, y:1, width:1, height:1};
  try {
    for (var li = 0; li < saved.length; li++) {
      var layer = saved[li];
      var ignore = ["type", "params"];
      var newLayer = {};
      switch (layer.type) {
        case "block":
          if (!blockList[layer.iNum]) continue;   // élément inconnu du catalogue : calque ignoré
          // Point 120 (habillage 7) : une icône PV libre (clé VPs/blank + _pvLibre) ne remplace pas le PV natif au chargement.
          if (window.TMErgo) TMErgo._chargePvLibre = !!layer._pvLibre;
          try { newLayer = addBlock(layer.iNum); } finally { if (window.TMErgo) TMErgo._chargePvLibre = false; }
          ignore.push("iNum");
          for (var key in layer) {
            if (ignore.indexOf(key) !== -1) continue;
            newLayer[key] = scale[key] ? scale[key] * layer[key] : layer[key];
          }
          break;
        case "text":
          if (layer.filename && !fontList[layer.font]) loadFont(layer.filename);
          newLayer = addTextBox(layer.data);
          for (var key2 in layer) {
            if (ignore.indexOf(key2) !== -1) continue;
            newLayer[key2] = scale[key2] ? scale[key2] * layer[key2] : layer[key2];
          }
          // Point 197 : description et texte d'action / d'effet d'un modèle neuf = nouveaux textes (évitements -12 / -4).
          if (origine === "modele" && (layer.data === t("default_description") || layer.data === t("default_effect_action"))) evitNeuf(newLayer);
          break;
        case "production":
        case "effect":
        case "line":
          newLayer = type2FuncList[layer.type]();
          for (var key3 in layer) {
            if (ignore.indexOf(key3) !== -1) continue;
            newLayer[key3] = scale[key3] ? scale[key3] * layer[key3] : layer[key3];
          }
          break;
        case "embedded":
          if (autoload) { unreloadable = true; break; }
          if (layer._isReference) layer.alpha = 0;   // point 265 : plus de bouton « Avant / après » : la carte d'origine reste masquée
          addLayer(layer.name || ("embed" + layer.iNum), layer);
          break;
        case "webFile":
          reloadWebImage(layer.filename);
          layer.iNum = -1;
          addLayer("Web:" + layer.filename, layer);
          break;
        case "userFile":
          if (autoload) { unreloadable = true; break; }
          layer.iNum = -1;
          addLayer("Local:" + layer.filename, layer);
          break;
        case "base":
          newLayer = aLayers.dragdropdiv0;
          for (var key4 in layer) {
            if (ignore.indexOf(key4) !== -1) continue;
            newLayer[key4] = layer[key4];
          }
          // Audit A4 : ancienne carte 750 × 1050 remise au format actuel sans question (même règle que l'Analyse de série).
          if (estAncienneCarte(layer)) {
            newLayer.height = 1126; newLayer.width = 826;
            scale.x = scale.width = ECHELLE_ANCIENNE.x; scale.y = scale.height = ECHELLE_ANCIENNE.y;
          }
          break;
        default:
          console.warn("Type de calque inconnu :", layer.type);
          _ignores++;
          break;
      }
      // Format 3 (audit F1 / F3, 15 décembre) : les cartes plus anciennes gardent leurs tailles (Vénus large, boîte de
      // production rangée à la hauteur de la ligne). Repère enregistré avec le calque.
      if (_versionLue < 3 && newLayer) {
        if (newLayer.type === "production") newLayer._prodAncien = true;
        if (newLayer.type === "block" && blockList[newLayer.iNum] && blockList[newLayer.iNum].putUnder === "globalparameters" && blockList[newLayer.iNum].src === "venus") newLayer._venusLarge = true;
      }
      if (layer.name) {
        var nameEl = document.getElementById("layername" + (ddcount - 1));
        if (nameEl) nameEl.value = layer.name;
      }
    }
  } catch(e) {
    console.warn("Erreur lors du chargement :", e);
    _ecritureSuspendue.erreur = true;
    toastOuConsole("La carte ne s’est pas ouverte en entier. La version gardée n’a pas été touchée : recharge le site (F5).");
  }
  if (unreloadable && !_imagesReprises) toastOuConsole(t("alert_local_files"));
  _imagesReprises = false;
  reloading = false;
  _chargementFidele = false;
  _versionLue = FORMAT_RAW;
  // Habillage 10 : icônes d'extension d'une carte verticale redessinées à la nouvelle taille (le RAW ne change pas).
  try { if (window.TMErgo && TMErgo.extTailleActuelle) TMErgo.extTailleActuelle(); } catch (e) { console.warn("[TM]", e); }
  // Points 206 et 207 (habillage 17) : textes de description / action / effet / ambiance à 27 exactement -> 28, une seule
  // fois par carte (repère facultatif _t28 sur la tête ; le RAW garde son format). Bilan : js/conversion-28.js.
  try {
    if (window.TMErgo && TMErgo.texte28) {
      var _c28 = TMErgo.texte28();
      if (_c28 && origine !== "modele" && window.TMConv28) TMConv28.noter(_c28);
    }
  } catch (e) { console.warn("[TM]", e); }
  // Point 787 : signes « − » / « + » des boîtes de production redessinés à la nouvelle taille (une fois, centre de chaque boîte gardé).
  try { if (window.TMErgo && TMErgo.signes787) TMErgo.signes787(); } catch (e) { console.warn("[TM]", e); }
  // Point 477 : ouvrir une carte ne change jamais son prix, même avec « Auto ».
  if (origine !== "modele" && window.TMAssist && TMAssist.figerPrix) TMAssist.figerPrix(true);
  drawProject();
  if (origine !== "modele") messageOuverture(); else { _ignores = 0; _formatRecent = false; }
}

var _imagesReprises = false;
function toastOuConsole(m) { if (window.TMErgo && TMErgo.toast) TMErgo.toast(m); else console.warn(m); }

// Audit A4 : UN SEUL lecteur des anciens formats, utilisé par « 📂 Ouvrir projet » et par « 📊 Analyser une série ».
// Carte d'avant le format 826 × 1126 (750 × 1050) : tout est remis à l'échelle, sans question (positions et tailles).
var ECHELLE_ANCIENNE = { x: 826 / 750, y: 1126 / 1050 };
function estAncienneCarte(base) { return !!(base && Number(base.width) === 750 && Number(base.height) === 1050); }
function mettreAEchelleAncienne(l) {
  var k = ECHELLE_ANCIENNE;
  if (!l || l.type === "base") return l;
  ["x", "width"].forEach(function (c) { if (l[c] !== undefined && l[c] !== null && l[c] !== "" && isFinite(Number(l[c]))) l[c] = Number(l[c]) * k.x; });
  ["y", "height"].forEach(function (c) { if (l[c] !== undefined && l[c] !== null && l[c] !== "" && isFinite(Number(l[c]))) l[c] = Number(l[c]) * k.y; });
  return l;
}

function projectDataToJson(data) {
  return JSON.stringify(data).replace(/[\u007F-\uFFFF]/g, function(chr) {
    return "\\u" + ("0000" + chr.charCodeAt(0).toString(16)).substr(-4);
  });
}

function autoSaveImmediately() {
  var layerDivs = document.getElementsByClassName("divRec");
  var layers = [];
  for (var i = 0; i < layerDivs.length; i++) layers.push(aLayers[layerDivs[i].id]);
  autoSave(layers);
}

// ============================================================
// EXPORT / IMPORT DE PROJET
// ============================================================
// Point 156b : RÈGLE PERMANENTE (Julien, 14 décembre) : tout fichier RAW, de n'importe quelle version du site, doit
// rester ouvrable à vie. Voir js/LISEZMOI.md, « Fichiers RAW ouvrables à vie ».
//   Version du format écrite en tête de chaque RAW et de la sauvegarde automatique : { _jz:1, v:FORMAT_RAW, serie, num }.
//   v absent = fichier d'avant le 14 décembre 2026 (version 1). Les champs nouveaux sont toujours facultatifs.
// Version 3 (15 décembre 2026) : cadenas du modèle (base._tplVerrou), Vénus au rapport 1,5 et icônes de la boîte de
// production à leurs proportions ; les fichiers plus anciens s'ouvrent avec leurs tailles d'origine (_venusLarge, _prodAncien).
// Version 5 (18 décembre 2026, points 300 à 313) : réglages Luminosité / Contraste d'une illustration (_lum), lien avec
// l'image de l'Atelier (_atlId) ; facultatifs, un RAW plus ancien s'ouvre comme avant.
// Habillage 5 (19 décembre 2026, points 64 et 79) : champ facultatif base._prixCible (prix cible d'une carte préparée par
// l'analyse de la série) ; le titre d'une carte projet suit le Y de son calque (Y 218 = centre du bandeau).
// Pas de nouvelle version : un RAW plus ancien s'ouvre comme avant (un titre long n'est plus descendu tout seul sous le coût).
// Point 695 (29 décembre 2026) : saturation d'une illustration (_lum.s, -100 à +100), facultative ; absente = 0, sans changer de version.
// Version 6 (20 décembre 2026, habillage 10, point 160) : vignettage d'une illustration (_lum.v, 0 à 100), facultatif ;
// un RAW plus ancien s'ouvre comme avant (pas de vignettage). Point 158 : le titre garde la taille de son calque (la
// réduction automatique est une case de ⚙️ Paramètres, éteinte par défaut) ; rien ne change dans le fichier.
// Habillage 15 (21 décembre 2026, point 195) : _sm.aff facultatif (affichage d'une quantité forcé en chiffre ou en
// icônes) ; absent = automatique : pas de nouvelle version, un RAW plus ancien s'ouvre comme avant.
// Point 465 (25 décembre 2026) : champ facultatif base._horsCompte (statistiques de l'analyse de série où la carte ne compte pas) ; pas de
// nouvelle version, un RAW plus ancien s'ouvre comme avant et compte partout.
// Point 477 (25 décembre 2026) : champ facultatif base._equil { uses, count, adj, x } : réglages de l'onglet Équilibrage propres à la carte ;
// absent = valeurs d'office. Pas de nouvelle version.
// Point 502 (26 décembre 2026) : champ facultatif `polices` dans la tête : [{ cle, nom, octets }], la police du titre quand ce n'est pas
// l'officielle (js/polices-titre.js) ; absent = police officielle. Pas de nouvelle version.
// Point 527 (26 décembre 2026) : champ facultatif base._nomCarte (nom d'une carte sans titre écrit, pour la bande et les fichiers). Pas de
// nouvelle version. Et _cadreAuto sur le calque d'illustration : [x, y, largeur, hauteur] posés par le site (js/finitions-image.js) ; absent =
// image jamais recadrée toute seule.
// Point 538 (26 décembre 2026) : champ facultatif _artStyle sur le calque d'illustration (nom de son style graphique). Pas de nouvelle version.
var FORMAT_RAW = 6;
// Point 155 : image exportée en 600 DPI.
// Point 157 (habillage 10) : gabarit Make Playing Cards, format poker (63 × 88 mm, fond perdu de 1/8" tout autour) :
// image de 1632 × 2220 px (816 × 1110 à 300 DPI, doublé), ligne de coupe à 72 px des bords (zone 1488 × 2076).
// Correctif « icônes d'extension » (habillage 10, 20 décembre) : taille UNIQUE par orientation, la plus grande possible
// sans dépasser la ligne rose de Make Playing Cards (Safe Area, 3,2 mm de la coupe) :
//   - cartes verticales : le point le plus extérieur est le badge du coût (M€), à gauche. Il affleure la ligne rose au
//     pixel près (cadre de couleur à ~3,9 mm de la coupe). Les icônes d'extension (réduites, js/ergo/extensions.js) ne
//     dépassent jamais le bord gauche du badge ;
//   - cartes horizontales (Prélude, corporation) : le point le plus extérieur est le logo Épique, en bas ; il affleure la
//     ligne rose. Rien n'est déplacé sur la carte. Le RAW ne change pas.
var EXPORT_DPI = 600, MPC = { court: 1632, long: 2220, fond: 72, coupeCourt: 1488, coupeLong: 2076, surete: 3.2 / 25.4 * 600 };
// Cadre de couleur de chaque famille de modèle, en unités du canevas (mesuré sur templates/*.png) : [x0, y0, x1, y1].
var CADRES_MODELES = { green: [68.9, 75.3, 761.5, 1057.5], blue: [66.4, 73.3, 760.5, 1058], red: [69.4, 74.3, 761.5, 1057.1],
  prelude: [74, 74, 1055, 752], corporation: [72, 84, 1055, 754] };
// Bord gauche du badge du coût de chaque modèle vertical (mesuré sur templates/*.png, unités du canevas).
var BADGE_COUT = { green: 59.66, blue: 60.14, red: 58.69, blue_big_bottom: 58.69, blue_big_top: 59.66, blue_xl_top: 59.66,
  green_small_bottom: 59.17, green_xl_art: 59.17 };
var EPIQUE_BAS = { v: 1080, h: 765 };   // bas du logo Épique posé à sa place (js/ergo/extensions.js, extEpicPos)
function _badgeCout(tpl, fam) { return BADGE_COUT[tpl] || BADGE_COUT[fam] || BADGE_COUT.green; }
// Échelle unique : la plus petite de toutes les familles de l'orientation (cadre centré, élément le plus extérieur sur
// la ligne rose).
function _echelleUnique(horiz) {
  var demi = MPC.coupeCourt / 2 - MPC.surete, k = Infinity;   // largeur (vertical) ou hauteur (horizontal)
  if (!horiz) {
    Object.keys(BADGE_COUT).forEach(function (t) {
      var f = CADRES_MODELES[t.split("_")[0]];
      k = Math.min(k, demi / ((f[2] - f[0]) / 2 + f[0] - BADGE_COUT[t]));
    });
  } else {
    ["prelude", "corporation"].forEach(function (n) {
      var f = CADRES_MODELES[n];
      k = Math.min(k, demi / ((f[3] - f[1]) / 2 + EPIQUE_BAS.h - f[3]), (MPC.coupeLong / 2 - MPC.surete) / ((f[2] - f[0]) / 2 + f[0] - 64));
    });
  }
  return k;
}
// famForce / horizForce : pour relire une image exportée (js/reconnaissance-image.js) sans carte ouverte.
function cadreExport(famForce, horizForce) {
  var b = aLayers.dragdropdiv0 || { width: 826, height: 1126 }, horiz = horizForce != null ? horizForce : Number(b.width) > Number(b.height);
  var tpl = String((window.TMErgo && TMErgo.templateName && TMErgo.templateName()) || "");
  var fam = CADRES_MODELES[famForce] ? famForce : /^corporation/.test(tpl) ? "corporation" : /^prelude/.test(tpl) ? "prelude" : /^(green|blue|red)/.test(tpl) ? tpl.split("_")[0] : (horiz ? "prelude" : "green");
  var f = CADRES_MODELES[fam], fw = f[2] - f[0], fh = f[3] - f[1];
  var cw = horiz ? MPC.coupeLong : MPC.coupeCourt, ch = horiz ? MPC.coupeCourt : MPC.coupeLong;
  var k = _echelleUnique(horiz), bas = MPC.fond + ch - MPC.surete;
  // Vertical : badge du coût sur la ligne rose de gauche (au pixel près). Horizontal : carte centrée.
  var ox = horiz ? MPC.fond + (cw - fw * k) / 2 - f[0] * k : MPC.fond + MPC.surete - (famForce ? BADGE_COUT[fam] : _badgeCout(tpl, fam)) * k;
  // Centrée en hauteur, remontée si besoin pour que le logo Épique (à sa place) ne passe pas la ligne rose du bas.
  var oy = Math.min(MPC.fond + (ch - fh * k) / 2 - f[1] * k, bas - EPIQUE_BAS[horiz ? "h" : "v"] * k);
  return { W: horiz ? MPC.long : MPC.court, H: horiz ? MPC.court : MPC.long, k: k, ox: ox, oy: oy };
}

function telecharger(blob, nom) {
  var a = document.getElementById("projectlink"), url = URL.createObjectURL(blob);
  a.setAttribute("download", nom); a.setAttribute("href", url); a.click();
  setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) { console.warn("[TM]", e); } }, 60000);
}
function dataUrlVersOctets(u) {
  var b = atob(u.split(",")[1]), o = new Uint8Array(b.length);
  for (var i = 0; i < b.length; i++) o[i] = b.charCodeAt(i);
  return o;
}
// Somme de contrôle CRC-32 des blocs PNG.
var _crcTable = null;
function crc32(o, a, b) {
  if (!_crcTable) { _crcTable = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; _crcTable[n] = c >>> 0; } }
  var r = 0xFFFFFFFF; for (var i = a; i < b; i++) r = _crcTable[(r ^ o[i]) & 0xFF] ^ (r >>> 8);
  return (r ^ 0xFFFFFFFF) >>> 0;
}
// Ajoute la résolution (bloc « pHYs ») juste après l'en-tête d'un PNG : 600 DPI = 23 622 pixels par mètre.
function pngAvecDpi(octets, dpi) {
  var ppm = Math.round(dpi / 0.0254), ch = new Uint8Array(21), dv = new DataView(ch.buffer);
  dv.setUint32(0, 9); ch.set([112, 72, 89, 115], 4); dv.setUint32(8, ppm); dv.setUint32(12, ppm); ch[16] = 1;
  dv.setUint32(17, crc32(ch, 4, 17));
  var fin = 33, out = new Uint8Array(octets.length + 21);   // signature (8) + IHDR (25)
  out.set(octets.subarray(0, fin), 0); out.set(ch, fin); out.set(octets.subarray(fin), fin + 21);
  return out;
}
// Point 178 : les calques de la carte (même contenu qu'un RAW, sans les images importées) sont rangés dans un bloc de
// texte caché « tm_cardmaker » de l'image exportée : « 📊 Analyser une série » relit ainsi l'image EXACTEMENT.
// Le texte est en ASCII (projectDataToJson échappe les accents). Bloc facultatif : une image sans lui reste lisible.
function pngAvecTexte(octets, cle, texte) {
  var n = cle.length + 1 + texte.length, ch = new Uint8Array(12 + n), dv = new DataView(ch.buffer), i;
  dv.setUint32(0, n); ch.set([116, 69, 88, 116], 4);
  for (i = 0; i < cle.length; i++) ch[8 + i] = cle.charCodeAt(i);
  ch[8 + cle.length] = 0;
  for (i = 0; i < texte.length; i++) ch[9 + cle.length + i] = texte.charCodeAt(i) & 0xFF;
  dv.setUint32(8 + n, crc32(ch, 4, 8 + n));
  // Placé après la résolution (« pHYs ») si elle est là, sinon juste après l'en-tête.
  var fin = String.fromCharCode(octets[37], octets[38], octets[39], octets[40]) === "pHYs" ? 54 : 33, out = new Uint8Array(octets.length + ch.length);
  out.set(octets.subarray(0, fin), 0); out.set(ch, fin); out.set(octets.subarray(fin), fin + ch.length);
  return out;
}
function calquesPourImage() {
  var divs = document.getElementsByClassName("divRec"), L = [];
  for (var i = 0; i < divs.length; i++) { var l = aLayers[divs[i].id]; if (l && !(l.type === "userFile" || l.type === "embedded" || l.type === "webFile")) L.push(l); }
  var tete = { _jz: 1, v: FORMAT_RAW }, num = window.TMNum ? TMNum.tete() : {};
  for (var k in num) tete[k] = num[k];
  avisDansTete(tete);
  return projectDataToJson([tete].concat(layersForSaving(L)));
}
// Point 155 : image de la carte en 600 DPI. Même dessin qu'à l'écran (mêmes cotes), redessiné à l'échelle : textes nets,
// images des modèles et icônes prises dans leur résolution d'origine. Point 157 : au gabarit Make Playing Cards.
// apart (js/coulisses.js) : promesse du même fichier, compressé par le navigateur à côté du dessin (la page reste fluide).
function pngDuCanevas(c, apart) {
  if (!apart) return dataUrlVersOctets(c.toDataURL("image/png"));
  var k = document.createElement("canvas"); k.width = c.width; k.height = c.height; k.getContext("2d").drawImage(c, 0, 0);
  return new Promise(function (ok, ko) { k.toBlob(function (b) { if (b) ok(b.arrayBuffer()); else ko(new Error("image impossible à enregistrer")); }, "image/png"); }).then(function (a) { return new Uint8Array(a); });
}
function imageBlob(apart) {
  var c = document.getElementById("cmcanvas"), png, calques = null;
  window.TM_CLEAN = true; window.TM_EXPORT_CADRE = cadreExport();
  try { drawProject(); png = pngDuCanevas(c, apart); }
  finally { window.TM_EXPORT_CADRE = null; window.TM_CLEAN = false; drawProject(); }
  try { calques = calquesPourImage(); } catch (e) { console.warn("Calques non joints à l'image :", e); }
  function finir(o) {
    o = pngAvecDpi(o, EXPORT_DPI);
    return new Blob([calques ? pngAvecTexte(o, "tm_cardmaker", calques) : o], { type: "image/png" });
  }
  return apart ? png.then(finir) : finir(png);
}

// Point 155b : RAW allégé. Une image importée n'y garde que la partie visible dans la carte + 10 % de marge ; le reste
// est supprimé. Le calque garde sa place et sa taille : seul le point de départ dans l'image (sx, sy) est décalé
// (il peut devenir négatif : le navigateur ne dessine alors que la partie qui existe, le rendu est identique).
function recadrePourRaw(l, img) {
  var W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, b = aLayers.dragdropdiv0 || { width: 826, height: 1126 };
  var x = Number(l.x) || 0, y = Number(l.y) || 0, w = Number(l.width), h = Number(l.height);
  var sx = Number(l.sx) || 0, sy = Number(l.sy) || 0, sw = Number(l.swidth) || W, sh = Number(l.sheight) || H;
  var meme = { layer: l, img: img };
  if (!(W > 0 && H > 0 && w > 0 && h > 0 && sw > 0 && sh > 0)) return meme;
  var vx0 = Math.max(x, 0), vy0 = Math.max(y, 0), vx1 = Math.min(x + w, b.width), vy1 = Math.min(y + h, b.height);
  if (vx1 <= vx0 || vy1 <= vy0) return meme;   // image hors de la carte : gardée telle quelle
  var mx = (vx1 - vx0) * 0.1, my = (vy1 - vy0) * 0.1, kx = sw / w, ky = sh / h;
  var s0x = Math.max(0, Math.floor(sx + (vx0 - mx - x) * kx)), s0y = Math.max(0, Math.floor(sy + (vy0 - my - y) * ky));
  var s1x = Math.min(W, Math.ceil(sx + (vx1 + mx - x) * kx)), s1y = Math.min(H, Math.ceil(sy + (vy1 + my - y) * ky));
  if (s1x - s0x < 2 || s1y - s0y < 2) return meme;
  if (s0x <= 2 && s0y <= 2 && s1x >= W - 2 && s1y >= H - 2) return meme;   // rien (ou presque) à retirer
  var cv = document.createElement("canvas"); cv.width = s1x - s0x; cv.height = s1y - s0y;
  cv.getContext("2d").drawImage(img, s0x, s0y, cv.width, cv.height, 0, 0, cv.width, cv.height);
  var nl = {}; for (var k in l) nl[k] = l[k];
  nl.sx = sx - s0x; nl.sy = sy - s0y; nl.swidth = sw; nl.sheight = sh;
  return { layer: nl, img: cv };
}
// Fichier RAW : une image PNG qui contient les calques (écrits dans les pixels) et les images importées.
function rawBlob(apart) {
  var layerDivs = document.getElementsByClassName("divRec");
  var imagesForSaving = [], calques = [];
  for (var i = 0; i < layerDivs.length; i++) {
    var layer = aLayers[layerDivs[i].id];
    if ((layer.type === "userFile" || layer.type === "embedded") && userImageList[layer.iNum]) {
      var r = recadrePourRaw(layer, userImageList[layer.iNum]);
      calques.push(r.layer); imagesForSaving.push(r.img);
    } else calques.push(layer);
  }
  var tete = { _jz: 1, v: FORMAT_RAW }, num = window.TMNum ? TMNum.tete() : {};
  for (var nk in num) tete[nk] = num[nk];
  avisDansTete(tete);
  // Point 257 : l'image d'origine remplacée, à part des calques (RAW seulement, jamais dans l'image exportée).
  try { var orig = window.TMOrigine ? TMOrigine.tete() : null; if (orig) tete.imageOrigine = orig; } catch (e) { console.warn("[TM]", e); }
  // Point 502 : la police du titre, si ce n'est pas l'officielle, part avec la carte.
  try { var pol = window.TMPolices ? TMPolices.tete() : null; if (pol) tete.polices = pol; } catch (e) { console.warn("[TM]", e); }
  var donnees = projectDataToJson([tete].concat(layersForSaving(calques)));
  var imgData = {container:{width:200, height:200}, pos:[]};
  if (imagesForSaving.length) {
    imgData = fitImages(imagesForSaving, 200);
    if (imgData.container.width  < 200) imgData.container.width  = 200;
    if (imgData.container.height < 200) imgData.container.height = 200;
    for (var j = 0; j < imagesForSaving.length; j++) {
      imgData.pos[j].width  = imagesForSaving[j].width;
      imgData.pos[j].height = imagesForSaving[j].height;
    }
  }
  var posStr = projectDataToJson(imgData.pos);
  extraRows = Math.ceil(8 + (donnees.length + posStr.length + 10) / 0.375 / imgData.container.width);
  for (var k = 0; k < imgData.pos.length; k++) imgData.pos[k].y += extraRows;
  posStr = projectDataToJson(imgData.pos);

  var c   = document.getElementById("cmcanvas"), png;
  var ctx = c.getContext("2d");
  try {
    c.height = imgData.container.height + extraRows;
    c.width  = imgData.container.width;
    var imgPlus = ctx.createImageData(imgData.container.width, extraRows);
    imgPlus.data.fill(255);
    var p = 0;
    p = string2array("tm_cmV01", imgPlus.data, p, false);
    p = string2array(posStr,     imgPlus.data, p, true);
    p = string2array(donnees,    imgPlus.data, p, true);
    ctx.putImageData(imgPlus, 0, 0);
    for (var m = 0; m < imgData.pos.length; m++) ctx.drawImage(imagesForSaving[m], imgData.pos[m].x, imgData.pos[m].y);
    png = pngDuCanevas(c, apart);
  } finally { extraRows = 0; drawProject(); }
  function enBlob(o) { return new Blob([o], { type: "image/png" }); }
  return apart ? png.then(enBlob) : enBlob(png);
}
window.TMExport = { rawBlob: rawBlob, imageBlob: imageBlob, recadrePourRaw: recadrePourRaw, pngAvecDpi: pngAvecDpi, dpi: EXPORT_DPI, cadre: cadreExport, gabarit: MPC, format: FORMAT_RAW };

// « 📦 Export RAW » : le projet modifiable.
function clickSaveProject() {
  var nom = (window.TMNum ? TMNum.nomFichier("RAW") : getCardFileName()) + ".png";
  telecharger(rawBlob(), nom);
  if (window.TMNum) { TMNum.enregistre(); TMNum.majChamps(); }
  if (window.TMCartes) TMCartes.exporte("raw");
  if (window.TMErgo && TMErgo.toast) TMErgo.toast("RAW enregistré : " + nom);
}

// Dessin « propre » (sans cadres de sélection ni zones de l'éditeur) le temps de lire l'image.
function withCleanCanvas(fn) {
  window.TM_CLEAN = true;
  try { drawProject(); return fn(); } finally { window.TM_CLEAN = false; drawProject(); }
}
// « 🖼️ Export image » : l'image de la carte en 600 DPI (le paramètre des anciennes versions est ignoré).
function saveProjectCont() {
  var nom = (window.TMNum ? TMNum.nomFichier("CARTE") : getCardFileName()) + ".png";
  telecharger(imageBlob(), nom);
  if (window.TMNum) { TMNum.enregistre(); TMNum.majChamps(); }
  if (window.TMCartes) TMCartes.exporte("image");
  if (window.TMErgo && TMErgo.toast) TMErgo.toast("Image enregistrée en " + EXPORT_DPI + " DPI : " + nom);
}
