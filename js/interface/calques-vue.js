// ============================================================
// LISTE DES CALQUES ET PANNEAU DE RÉGLAGES D'UN CALQUE (16 décembre, points 217 à 220, 228 à 237, 241, 242)
//  - Mode « Allégé » (par défaut) / « Complet » : bouton à côté du titre « Calques ». En Allégé, les calques réglés
//    automatiquement (Base, Description, Ligne d'ambiance, Fan made, Coût, Prérequis) sont cachés de la liste ; ils
//    existent toujours sur la carte, et un clic sur eux dans la carte ouvre leur calque.
//  - Allégé : les icônes (ressources, badges, tuiles, symboles…) sont des tuiles compactes, 4 par ligne, icône seule,
//    nom au survol. Un clic ouvre les réglages sur toute la largeur. L'ordre réel des calques ne change pas.
//  - Sélection multiple : plus de cases à cocher, les calques sélectionnés sont en surbrillance.
//  - Panneau : « Taille » (une valeur avec « Ratio fixe »), boutons qui s'allument (Corps de carte, Prérequis,
//    Contour rouge, Contour jaune, Barré, Ratio fixe), rangée Gras / Italique / alignement façon Word.
// Rien de tout cela ne change la carte ni le RAW : affichage seulement.
// ============================================================
var CALQUES_ROLES_AUTO = ["description", "line", "fanmade", "cost", "reqBox", "req"];
var CALQUES_CAT_TUILE = { resources: 1, tags: 1, tiles: 1, globalparameters: 1, parties: 1, misc: 1, custom_assets: 1, icons_extensions: 1 };
// Éléments qui se posent par-dessus d'autres (croix, fonds, bandes) : ils gardent leur ligne pour voir leur ordre.
var CALQUES_SRC_LIGNE = { red_cross: 1, effect: 1, effet_papillon: 1, corp_tag_holder: 1, req_diagonal: 1 };

function modeCalques() { return lsGet("tm_calques_mode") === "complet" ? "complet" : "allege"; }
function calqueEnTuile(l) {
  if (!l || l.type !== "block" || l.barre) return false;
  var b = blockList[l.iNum];
  return !!(b && CALQUES_CAT_TUILE[b.putUnder] && !CALQUES_SRC_LIGNE[b.src]);
}
function calquesAuto() {
  var r = {}, out = { dragdropdiv0: 1 };
  try { if (window.TMErgo && TMErgo.roles) r = TMErgo.roles(); } catch (e) { console.warn("[TM]", e); }
  CALQUES_ROLES_AUTO.forEach(function (k) { if (r[k]) out[r[k]] = 1; });
  // Case « pas de prérequis » des modèles (verrouillée, réglée par le site).
  Object.keys(aLayers).forEach(function (id) { var l = aLayers[id]; if (l && l.type === "block" && blockList[l.iNum] && blockList[l.iNum].putUnder === "requisites" && !l._reqLibre) out[id] = 1; });   // un encadré posé à la main (point 311) reste visible : il s’ordonne comme les autres
  return out;
}
function majBoutonModeCalques() {
  var b = document.getElementById("calques-mode"); if (!b) return;
  var allege = modeCalques() === "allege";
  // Point 148 (habillage 9, audit E19) : interrupteur à deux positions « Allégé | Complet » : la position allumée = l'état actuel.
  b.innerHTML = '<span class="cm-pos' + (allege ? ' on' : '') + '" data-m="allege">Allégé</span><span class="cm-pos' + (allege ? '' : ' on') + '" data-m="complet">Complet</span>';
  b.classList.add("cm-inter"); b.classList.remove("on");
  b.setAttribute("aria-label", allege ? "Liste des calques : Allégé" : "Liste des calques : Complet");
  b.title = "Allégé : les calques réglés automatiquement (Base, Description, Ligne d’ambiance, Fan made, Coût, Prérequis) sont cachés. Complet : tous les calques. Clic : changer.";
}
function majVueCalques() {
  var ll = document.getElementById("layerlist"); if (!ll) return;
  var allege = modeCalques() === "allege";
  ll.classList.toggle("allege", allege);
  var auto = allege ? calquesAuto() : {}, grp = {};
  var gm = document.getElementById("groupmode");
  if (gm && gm.checked && groupSelection.length > 1) groupSelection.forEach(function (id) { grp[id] = 1; });
  var kids = ll.children;
  for (var i = 0; i < kids.length; i++) {
    var ch = kids[i], l = aLayers[ch.id]; if (!l) continue;
    var tuile = allege && calqueEnTuile(l);
    ajouterFleches(ch, l);
    ch.classList.toggle("calque-auto", !!auto[ch.id]);
    ch.classList.toggle("calque-tuile", tuile);
    ch.classList.toggle("grp-sel", !!grp[ch.id]);
    var inp = ch.querySelector(".inside input[type=text]");
    if (tuile) { if (inp && ch.title !== inp.value) ch.title = inp.value; }
    else if (ch.title) ch.removeAttribute("title");
  }
  majBarreOrdreGroupe();
  syncBascules();
}
// ---------- Point 213 (habillage 17) : ordre des calques (devant / derrière), modes « Allégé » et « Complet » ----------
// Le calque dessiné en dernier (en bas de la liste) est devant. Quatre boutons : « Avancer » (un cran devant), « Reculer »
// (un cran derrière), « Premier plan » (tout devant), « Arrière-plan » (tout derrière, juste devant la Base : il peut
// passer sous le cadre de la carte). Calque seul : dans ses réglages. Plusieurs calques sélectionnés : petite barre
// au-dessus de la liste ; le bloc garde son ordre interne. L'ordre est celui que le RAW enregistre déjà (aucune clé
// nouvelle). Un appui = un pas d'Annuler / Refaire. Le glisser-déposer de la liste reste possible (il enregistre aussi).
var ORDRE_BOUTONS = [["avancer", "Avancer", "Un cran devant (passe devant le calque suivant)"], ["reculer", "Reculer", "Un cran derrière"],
  ["premier", "Premier plan", "Tout devant"], ["arriere", "Arrière-plan", "Tout derrière (juste devant la Base) : peut passer sous le cadre de la carte"]];
function ordreCibles() {
  var gm = document.getElementById("groupmode");
  if (gm && gm.checked && groupSelection.length > 1) return groupSelection.slice();
  return selectedLayerId && aLayers[selectedLayerId] ? [selectedLayerId] : [];
}
function changerOrdre(sens, cibles) {
  cibles = (cibles || ordreCibles()).filter(function (id) { return id !== "dragdropdiv0" && document.getElementById(id); });
  var ll = document.getElementById("layerlist"); if (!ll || !cibles.length) return false;
  var sel = {}; cibles.forEach(function (id) { sel[id] = 1; });
  var tous = Array.prototype.map.call(ll.children, function (c) { return c.id; }).filter(function (id) { return aLayers[id]; });
  var base = tous[0] === "dragdropdiv0" ? ["dragdropdiv0"] : [], reste = tous.slice(base.length), avant = reste.join("|"), i, t;
  if (sens === "premier") reste = reste.filter(function (id) { return !sel[id]; }).concat(reste.filter(function (id) { return sel[id]; }));
  else if (sens === "arriere") reste = reste.filter(function (id) { return sel[id]; }).concat(reste.filter(function (id) { return !sel[id]; }));
  else if (sens === "avancer") { for (i = reste.length - 2; i >= 0; i--) if (sel[reste[i]] && !sel[reste[i + 1]]) { t = reste[i]; reste[i] = reste[i + 1]; reste[i + 1] = t; } }
  else if (sens === "reculer") { for (i = 1; i < reste.length; i++) if (sel[reste[i]] && !sel[reste[i - 1]]) { t = reste[i]; reste[i] = reste[i - 1]; reste[i - 1] = t; } }
  if (reste.join("|") === avant) { if (window.TMErgo && TMErgo.toast) TMErgo.toast(sens === "avancer" || sens === "premier" ? "Déjà tout devant." : "Déjà tout derrière."); return false; }
  poserOrdre(base.concat(reste));
  return true;
}
function poserOrdre(ids) {
  var ll = document.getElementById("layerlist");
  ids.forEach(function (id) { var d = document.getElementById(id); if (d) ll.appendChild(d); });
  drawProject();
  if (typeof autoSaveImmediately === "function") autoSaveImmediately();
  if (typeof saveToHistory === "function") saveToHistory();
}
// Point 311 : flèches ▲ ▼ sur chaque ligne de la liste (en plus du glisser-déposer). Un clic = une ligne plus haut (derrière) ou
// plus bas (devant). Les calques que « Allégé » cache sont sautés : chaque clic se voit dans la liste.
function deplacerLigne(id, sens) {
  var ll = document.getElementById("layerlist"), moi = document.getElementById(id), pas = sens === "avancer" ? 1 : -1; if (!ll || !moi) return false;
  var ids = Array.prototype.map.call(ll.children, function (c) { return c.id; }).filter(function (k) { return aLayers[k] && k !== "dragdropdiv0"; }), i = ids.indexOf(id), j = i + pas;
  if (i < 0) return false;
  while (ids[j] && !document.getElementById(ids[j]).offsetParent) j += pas;
  j = Math.max(0, Math.min(ids.length - 1, j));
  if (j === i) { if (window.TMErgo && TMErgo.toast) TMErgo.toast(sens === "avancer" ? "Déjà tout devant." : "Déjà tout derrière."); return false; }
  ids.splice(i, 1); ids.splice(j, 0, id);
  poserOrdre(["dragdropdiv0"].concat(ids));
  return true;
}
function ajouterFleches(ligne, l) {
  var dedans = ligne.querySelector(".inside"); if (!dedans || l.type === "base" || dedans.querySelector(".layer-ordre")) return;
  var s = document.createElement("span"); s.className = "layer-ordre";
  [["reculer", "▲", "Une ligne plus haut : passe derrière"], ["avancer", "▼", "Une ligne plus bas : passe devant"]].forEach(function (x) {
    var b = document.createElement("button"); b.type = "button"; b.textContent = x[1]; b.title = x[2]; b.setAttribute("aria-label", x[2]); b.setAttribute("data-fleche", x[0]);
    b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); deplacerLigne(ligne.id, x[0]); });
    s.appendChild(b);
  });
  dedans.insertBefore(s, dedans.querySelector(".layer-lock, .layer-del"));
}
function rangeeOrdre(id) {
  var row = document.createElement("div"); row.className = "pr ordre-row"; if (id) row.id = id;
  var lab = document.createElement("span"); lab.className = "ordre-lab"; lab.textContent = "Ordre :"; row.appendChild(lab);
  ORDRE_BOUTONS.forEach(function (b) {
    var bt = document.createElement("button"); bt.type = "button"; bt.className = "btn-bascule"; bt.setAttribute("data-ordre", b[0]);
    bt.textContent = b[1]; bt.title = b[2];
    bt.addEventListener("click", function (e) { e.stopPropagation(); changerOrdre(b[0]); });
    row.appendChild(bt);
  });
  return row;
}
function majRangeeOrdre(l) {
  var row = document.getElementById("ordre-row");
  if (!row) { row = rangeeOrdre("ordre-row"); domParams.appendChild(row); }
  else if (row.parentNode !== domParams) domParams.appendChild(row);
  row.style.display = l && l.type !== "base" ? "" : "none";
}
// Point 289 : l'ensemble des éléments sélectionnés au milieu de la carte.
function boutonCentrerGroupe() {
  var b = document.createElement("button"); b.type = "button"; b.className = "btn btn-g"; b.id = "groupe-centrer"; b.textContent = "Centrer";
  b.title = "L’ensemble au milieu de la carte. Chaque élément garde sa place dans le groupe, et sa hauteur.";
  b.addEventListener("click", function (e) {
    e.preventDefault(); e.stopPropagation(); var m = groupMembers();
    if (window.TMErgo && TMErgo.centrerGroupe(groupSelection.filter(function (id) { return m.indexOf(aLayers[id]) >= 0; }))) { drawProject(); saveToHistory(); }
  });
  return b;
}
function majBarreOrdreGroupe() {
  var ll = document.getElementById("layerlist"); if (!ll) return;
  var bar = document.getElementById("ordre-groupe"), gm = document.getElementById("groupmode");
  var on = !!(gm && gm.checked && groupSelection.length > 1);
  if (!bar) { if (!on) return; bar = rangeeOrdre("ordre-groupe"); bar.appendChild(boutonCentrerGroupe()); ll.parentNode.insertBefore(bar, ll); }
  bar.style.display = on ? "" : "none";
  if (on) { var lab = bar.querySelector(".ordre-lab"); if (lab) lab.textContent = groupSelection.length + " calques sélectionnés, ordre :"; }
}
(function () {
  var b = document.getElementById("calques-mode"); if (!b) return;
  majBoutonModeCalques();
  b.addEventListener("click", function (e) {
    e.preventDefault(); e.stopPropagation();
    var pos = e.target && e.target.closest ? e.target.closest(".cm-pos") : null, voulu = pos ? pos.getAttribute("data-m") : (modeCalques() === "allege" ? "complet" : "allege");
    lsSet("tm_calques_mode", voulu === "complet" ? "complet" : null);
    majBoutonModeCalques(); majVueCalques();
  });
})();

// ---------- Panneau de réglages ----------
// Boutons qui s'allument (point 232) à la place des cases à cocher : la case reste dans la page (cachée), le bouton
// la coche et prévient le site comme avant (updateValue).
var CALQUES_BASCULES = [["inputobg", "Contour rouge"], ["inputyob", "Contour jaune"], ["inputbarre", "Barré"], ["lar", "Ratio fixe"], ["inputlockedHeight", "Figer la hauteur"]];
function syncBascules() {
  CALQUES_BASCULES.forEach(function (c) {
    var cb = document.getElementById(c[0]), b = cb && cb._bascule; if (b) b.classList.toggle("on", !!cb.checked);
  });
  var w = document.getElementById("pr-word"); if (!w) return;
  var v = function (id) { var e = document.getElementById(id); return e ? e.value : ""; };
  w.querySelectorAll("[data-mot]").forEach(function (b) {
    var k = b.getAttribute("data-mot");
    b.classList.toggle("on", k === "gras" ? v("inputweight") === "bold" : k === "italique" ? v("inputstyle") === "italic" : v("inputjustify") === k);
  });
}
function creerBascules() {
  CALQUES_BASCULES.forEach(function (c) {
    var cb = document.getElementById(c[0]); if (!cb || cb._bascule) return;
    var pr = cb.closest(".pr"); if (!pr) return;
    var b = document.createElement("button"); b.type = "button"; b.className = "btn-bascule"; b.textContent = c[1];
    b.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      cb.checked = !cb.checked;
      cb.dispatchEvent(new Event("change", { bubbles: true }));
      syncBascules();
    });
    pr.classList.add("pr-bascule"); cb.classList.add("cb-cache");
    pr.insertBefore(b, pr.firstChild);
    cb._bascule = b;
    cb.addEventListener("change", function () { syncBascules(); if (cb.id === "lar") majTaille(); });
  });
}
// Point 237 : Style, Graisse et Alignement en une rangée de boutons à icônes (G, I, gauche, centre, droite).
var SVG_ALIGN = {
  left: '<svg viewBox="0 0 16 16" width="15" height="15"><path d="M1 3h14M1 6.5h9M1 10h14M1 13.5h9" stroke="currentColor" stroke-width="1.6"/></svg>',
  center: '<svg viewBox="0 0 16 16" width="15" height="15"><path d="M1 3h14M3.5 6.5h9M1 10h14M3.5 13.5h9" stroke="currentColor" stroke-width="1.6"/></svg>',
  right: '<svg viewBox="0 0 16 16" width="15" height="15"><path d="M1 3h14M6 6.5h9M1 10h14M6 13.5h9" stroke="currentColor" stroke-width="1.6"/></svg>'
};
function creerRangeeMots() {
  var sec = document.getElementById("alltext"); if (!sec || document.getElementById("pr-word")) return;
  var row = document.createElement("div"); row.className = "pr pr-word"; row.id = "pr-word";
  var lab = document.createElement("span"); lab.className = "pl"; lab.textContent = "Mise en forme"; row.appendChild(lab);
  var grp = document.createElement("span"); grp.className = "mots"; row.appendChild(grp);
  function choisir(selId, val) {
    var s = document.getElementById(selId); if (!s) return;
    s.value = val; s.dispatchEvent(new Event("change", { bubbles: true })); syncBascules();
  }
  [["gras", "<b>G</b>", "Gras"], ["italique", "<i>I</i>", "Italique"], ["|"], ["left", SVG_ALIGN.left, "Aligner à gauche"], ["center", SVG_ALIGN.center, "Centrer"], ["right", SVG_ALIGN.right, "Aligner à droite"]].forEach(function (d) {
    if (d[0] === "|") { var sp = document.createElement("span"); sp.className = "mots-sep"; grp.appendChild(sp); return; }
    var b = document.createElement("button"); b.type = "button"; b.className = "btn-mot" + (/^(left|center|right)$/.test(d[0]) ? " mot-align" : "");
    b.innerHTML = d[1]; b.title = d[2]; b.setAttribute("data-mot", d[0]);
    b.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      var w = document.getElementById("inputweight"), st = document.getElementById("inputstyle");
      if (d[0] === "gras") choisir("inputweight", w && w.value === "bold" ? "normal" : "bold");
      else if (d[0] === "italique") choisir("inputstyle", st && st.value === "italic" ? "normal" : "italic");
      else choisir("inputjustify", d[0]);
    });
    grp.appendChild(b);
  });
  // Juste après le contenu du texte (et la casse).
  var caps = document.getElementById("btncaps"), apres = caps ? caps.closest(".pr") : null;
  if (apres && apres.parentNode === sec) sec.insertBefore(row, apres.nextSibling); else sec.appendChild(row);
}
// Point 228 / 238 : « Hauteur » devient « Taille ». Ratio fixe coché = une seule valeur (la largeur suit) ;
// décoché = Largeur et Hauteur séparées. Pour un texte, la valeur est la taille des lettres (en pixels).
var _calqueVu = null;
function majTaille() {
  var l = _calqueVu ? aLayers[_calqueVu] : null; if (!l) return;
  var iw = document.getElementById("inputwidth"), ih = document.getElementById("inputheight"), lar = document.getElementById("lar");
  var rw = iw && iw.closest(".pr"), rh = ih && ih.closest(".pr"), rl = lar && lar.closest(".pr");
  var lw = rw && rw.querySelector(".pl"), lh = rh && rh.querySelector(".pl");
  if (!rw || !rh || !lw || !lh) return;
  var src = l.type === "block" && blockList[l.iNum] ? blockList[l.iNum].src : "";
  var libre = l.type === "production" || l.type === "effect" || src === "min_medium" || src === "max_big" || src === "corp_tag_holder";
  if (l.type === "text") {
    lw.textContent = "Largeur"; lh.textContent = "Taille du texte"; ih.title = "Taille des lettres, en pixels";
    rw.classList.remove("cache-taille"); if (rl) rl.classList.add("cache-taille");
  } else if (libre || !(lar && lar.checked)) {
    lw.textContent = "Largeur"; lh.textContent = "Hauteur"; ih.title = "";
    rw.classList.remove("cache-taille"); if (rl) rl.classList.toggle("cache-taille", libre);
  } else {
    lh.textContent = "Taille"; ih.title = "Taille de l’élément (sa hauteur, en pixels) : la largeur suit, les proportions sont gardées";
    rw.classList.add("cache-taille"); if (rl) rl.classList.remove("cache-taille");
  }
}
// Point 232 : « Corps de carte » / « Prérequis » (et Positif / Négatif) : même style que les autres boutons, celui qui
// est actif est allumé (et suit le clic).
function majModes(id) {
  var l = aLayers[id]; if (!l) return;
  ["gp-mode-btns", "br-mode-btns", "vp-mode-btns"].forEach(function (bid) {
    var d = document.getElementById(bid); if (!d) return;
    var bs = d.querySelectorAll("button"); if (bs.length < 2) return;
    // Points 278 et 279 : boutons de zone repérés par data-zone (corps, req, badge, pv).
    var Eg = window.TMErgo, haut = !!(Eg && Eg.inTopSlot && Eg.inTopSlot(l));
    var etat = { corps: !l._inReq && !l._inVP && !haut, req: !!l._inReq, badge: haut, pv: !!l._inVP };
    var deux = bid === "vp-mode-btns" ? [l._appliedPreset !== "Négatif", l._appliedPreset === "Négatif"] : [!l._inReq, !!l._inReq];
    for (var i = 0; i < bs.length; i++) {
      var z = bs[i].getAttribute("data-zone");
      if (z) deux[i] = !!etat[z];
      bs[i].classList.add("btn-bascule"); bs[i].classList.remove("btn-g");
      bs[i].classList.toggle("on", deux[i]);
      if (!bs[i]._suivi) { bs[i]._suivi = true; bs[i].addEventListener("click", function () { setTimeout(function () { majModes(id); }, 0); }); }
    }
  });
}
// Point 71 (habillage 5) : calque d'une IMAGE (illustration, image déposée) : panneau réduit à l'essentiel.
// Gardés : curseur d'opacité, X, Y et le bouton « Ajuster à la fenêtre » (venu de la barre au-dessus de la carte).
// Retirés de la vue : « Ratio fixe » (toujours fixe), « Taille » (réglée à la molette / aux poignées), le champ « Opacité % »
// (doublon du curseur) et le recadrage « Source X / Y / L / H » (réglé à la molette et en glissant). Valeurs du calque et RAW
// inchangés.
function majPanneauImage(l) {
  var img = !!l && (l.type === "userFile" || l.type === "webFile" || l.type === "embedded");
  ["lar", "inputheight", "inputwidth", "inputlockedHeight", "inputalpha"].forEach(function (k) { var e = document.getElementById(k), r = e && e.closest(".pr"); if (r) r.classList.toggle("cache-img", img); });
  var clip = document.getElementById("clipimages"); if (clip) clip.classList.toggle("cache-img", img);
  var y = document.getElementById("inputy"), ry = y && y.closest(".pr"), row = document.getElementById("img-ajuster-row");
  if (!row && ry) {
    row = document.createElement("div"); row.className = "pr"; row.id = "img-ajuster-row";
    var bt = document.createElement("button"); bt.type = "button"; bt.id = "img-ajuster"; bt.className = "btn-bascule"; bt.textContent = "Ajuster à la fenêtre";
    bt.title = "Ajuster l’illustration à la fenêtre d’illustration de la carte (elle la remplit, sans bande vide)";
    bt.onclick = function (e) { e.stopPropagation(); if (window.TMErgo && TMErgo.ajusterImage) TMErgo.ajusterImage(_calqueVu); };
    row.appendChild(bt);
    // Point 159 (habillage 10) : « Peaufiner » ouvre cette image dans l'Atelier d'images, exactement comme sur la carte
    // (zoom, cadrage, position) ; « Mettre sur la carte » l'y remet au même endroit.
    var pf = document.createElement("button"); pf.type = "button"; pf.id = "img-peaufiner"; pf.className = "btn-bascule as-refine";
    pf.innerHTML = '<img class="tm-ico" src="resources/tool.png" alt="">Peaufiner';
    pf.title = "Ouvrir cette image dans l’Atelier d’images, avec le même cadrage que sur la carte (luminosité, contraste, vignettage, retouches)";
    pf.onclick = function (e) { e.stopPropagation(); if (window.TMAtelier && TMAtelier.ouvrirCouche) TMAtelier.ouvrirCouche(_calqueVu); };
    row.appendChild(pf);
  }
  var pf2 = document.getElementById("img-peaufiner"); if (pf2) pf2.style.display = img && !l._hzLogo ? "" : "none";
  if (row && ry && row.previousSibling !== ry) ry.parentNode.insertBefore(row, ry.nextSibling);
  if (row) row.style.display = img ? "" : "none";
}
// Point 224 (habillage 18) : calque « Titre » : taille par défaut (info + bouton) et bouton « Désactiver les automatismes ».
function majPanneauTitre(l) {
  var Eg = window.TMErgo, titre = !!(l && Eg && Eg.isTitle && Eg.isTitle(l));
  var ih = document.getElementById("inputheight"), rh = ih && ih.closest(".pr"), row = document.getElementById("titre-defaut-row");
  if (!row && rh) {
    row = document.createElement("div"); row.className = "pr"; row.id = "titre-defaut-row";
    row.innerHTML = '<span class="pl titre-info" id="titre-defaut-info"></span>' +
      '<button type="button" class="btn-bascule" id="titre-defaut">Taille par défaut</button>' +
      '<button type="button" class="btn-bascule" id="titre-auto-off">Désactiver les automatismes</button>';
    // Point 502 : police du titre, sur sa propre ligne.
    var pol = document.createElement("div"); pol.className = "pr"; pol.id = "titre-police-row"; pol.innerHTML = '<span class="pl">Police</span><select class="pi" id="titre-police" title="Police du titre"></select>';
    row._police = pol;
    pol.querySelector("#titre-police").onchange = function () { var t = aLayers[_calqueVu]; if (t) TMPolices.choix(this.value, t); majPanneauTitre(t); };
    row.querySelector("#titre-defaut").onclick = function (e) {
      e.stopPropagation(); var t = aLayers[_calqueVu]; if (!t || !Eg.titreDefaut) return;
      t.height = Eg.titreDefaut(t); delete t._tailleForcee; var i2 = document.getElementById("inputheight"); if (i2) i2.value = t.height;
      drawProject(); saveToHistory(); majPanneauTitre(t);
    };
    row.querySelector("#titre-auto-off").onclick = function (e) {
      e.stopPropagation(); var t = aLayers[_calqueVu]; if (!t) return;
      if (t._autoOff) { delete t._autoOff; t._ajustCadre = true; } else t._autoOff = true;
      drawProject(); saveToHistory(); majPanneauTitre(t);
      if (Eg.toast) Eg.toast(t._autoOff ? "Automatismes coupés pour le titre : taille et place réglées à la main, sans ajustement au cadre ni aimant." : "Automatismes du titre rétablis : la police se réduit seulement si le titre dépasse du bandeau.");
    };
    ih.addEventListener("input", function () { setTimeout(function () { var t = aLayers[_calqueVu]; if (t) majPanneauTitre(t); }, 0); });
  }
  if (!row) return;
  if (rh && row.previousSibling !== rh) rh.parentNode.insertBefore(row, rh.nextSibling);
  if (row.nextSibling !== row._police) row.parentNode.insertBefore(row._police, row.nextSibling);
  row.style.display = row._police.style.display = titre ? "" : "none";
  if (!titre) return;
  document.getElementById("titre-police").innerHTML = TMPolices.options(l.font);
  var def = Eg.titreDefaut ? Eg.titreDefaut(l) : 46, v = Eg.titreVue ? Eg.titreVue(l) : l, vh = Math.round(Number(v.height) * 10) / 10;
  var info = "Taille par défaut : " + def + " px";
  if (Math.abs(vh - Number(l.height)) > 0.05) info += " · affichée : " + String(vh).replace(".", ",") + " px (ajustée au cadre)";
  else if (l._tailleForcee) info += " · forcée : " + String(vh).replace(".", ",") + " px (dépasse)";
  document.getElementById("titre-defaut-info").textContent = info;
  var bd = document.getElementById("titre-defaut"); bd.classList.toggle("on", Number(l.height) === def);
  bd.title = "Remet le titre à sa taille par défaut (" + def + " px)";
  var bo = document.getElementById("titre-auto-off"); bo.classList.toggle("on", !!l._autoOff);
  bo.title = l._autoOff ? "Allumé : le titre garde exactement la taille et la place réglées à la main (ni ajustement au cadre, ni aimant). Clic : rétablir les automatismes."
    : "Coupe les automatismes de ce calque : plus d’ajustement de la taille au cadre bleu, plus d’aimant. Tu règles taille et place à la main.";
}
// Appelé à chaque sélection d'un calque (editeur/calques.js, selectLayer).
function panneauCalque(id, layer) {
  _calqueVu = id;
  creerBascules(); creerRangeeMots();
  majTaille();
  majPanneauImage(aLayers[id]);
  majPanneauTitre(aLayers[id]);   // point 224
  majRangeeOrdre(aLayers[id]);   // point 213
  // Point 232 : « Corps de carte » / « Prérequis » (et Positif / Négatif) : même style que les autres boutons,
  // celui qui est actif est allumé.
  majModes(id);
  // L'alignement de la description et des textes d'action est déjà en haut du panneau (à côté de « Écriture auto ») :
  // pas de doublon dans la rangée Word.
  var w = document.getElementById("pr-word"), ergoAlign = document.querySelector("#ergo-auto-btns .align-btns");
  if (w) w.classList.toggle("sans-align", !!ergoAlign);
  syncBascules();
}
