"use strict";
// ---------- Mode de clic par colonne : « Dans le texte » ou « Prérequis » (point 14) ----------
var CLICK_MODES = { tiles: "body", globalparameters: "body" };
try { ["tiles", "globalparameters"].forEach(function (k) { var v = localStorage.getItem("tm_clickmode_" + k); if (v === "req" || v === "body") CLICK_MODES[k] = v; }); } catch (e) { console.warn("[TM]", e); }
// Point 137 (habillage 9) : un seul sélecteur pour toute la colonne (tagMode) ; CLICK_MODES n'est plus lu (gardé pour
// E.setClickMode, appelé par d'anciens réglages).
function clickMode(putUnder) { return tagMode === "req" ? "req" : tagMode === "vp" ? "vp" : ""; }
E.setClickMode = function (putUnder, m) {
  CLICK_MODES[putUnder] = m === "req" ? "req" : "body";
  try { localStorage.setItem("tm_clickmode_" + putUnder, CLICK_MODES[putUnder]); } catch (e) { console.warn("[TM]", e); }
  document.querySelectorAll('.click-mode-btn[data-col="' + putUnder + '"]').forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-mode") === CLICK_MODES[putUnder]); });
};
// Point 137 (habillage 9) : plus de barres par rubrique (Tuiles, Paramètres globaux) : un seul sélecteur en haut de la colonne.
function buildClickModeBars() {
  [].forEach(function (d) {
    var host = $(d[0]); if (!host || host.querySelector(".tag-mode-bar")) return;
    var bar = document.createElement("div"); bar.className = "tag-mode-bar"; bar.title = "Où va " + d[2] + " quand on clique dessus";
    bar.innerHTML = '<span>Un clic place ' + d[2] + ' :</span>';
    [["body", "Dans le texte"], ["req", "Prérequis"]].forEach(function (m) {
      var b = document.createElement("button"); b.type = "button"; b.className = "tag-mode-btn click-mode-btn"; b.setAttribute("data-col", d[1]); b.setAttribute("data-mode", m[0]);
      b.textContent = m[1]; b.onclick = function () { E.setClickMode(d[1], m[0]); };
      bar.appendChild(b);
    });
    host.insertBefore(bar, host.firstChild);
    E.setClickMode(d[1], CLICK_MODES[d[1]]);
  });
}

// ---------- Astérisque intelligent (point 16) ----------
// Il se colle juste après l'icône visée et la suit partout. Un clic dessus ouvre la liste des règles officielles
// qui existent pour CETTE icône ; la règle choisie s'ajoute en MAJUSCULES dans la description.
// m : after = ajoutée après la phrase de l'icône ; where = remplace « sur cette carte » ; owner = remplace « en votre possession » ;
// sentence = nouvelle phrase juste après.
var AST_RULES = {
  city: [
    { t: "ADJACENTE À AUCUNE AUTRE TUILE" }, { t: "ADJACENTE À AU MOINS DEUX AUTRES TUILES CITÉ" }, { t: "SUR UNE ZONE VOLCANIQUE" },
    { t: "SUR LA ZONE RÉSERVÉE" }, { t: "SUR UNE ZONE AVEC UN BONUS DE PLACEMENT ACIER OU TITANE" }, { t: "SUR UNE ZONE RÉSERVÉE POUR UN OCÉAN" },
    { t: "SUR MARS" }, { t: "SANS TENIR COMPTE DES RÈGLES DE PLACEMENT", m: "comma" } ],
  greenery: [
    { t: "SANS AUGMENTER L’OXYGÈNE" }, { t: "EN IGNORANT LES RESTRICTIONS D’ADJACENCE" }, { t: "SUR UNE ZONE RÉSERVÉE POUR UN OCÉAN" },
    { t: "ADJACENTE À AUCUNE AUTRE TUILE" } ],
  ocean: [ { t: "SUR UNE ZONE NON RÉSERVÉE POUR UN OCÉAN" }, { t: "ADJACENTE À AUCUNE AUTRE TUILE" } ],
  tile: [
    { t: "ADJACENTE À AUCUNE AUTRE TUILE" }, { t: "ADJACENTE À UNE TUILE CITÉ" }, { t: "ADJACENTE À UNE TUILE FORÊT" }, { t: "ADJACENTE À L’UNE DE VOS AUTRES TUILES" },
    { t: "SUR UNE TUILE OCÉAN" },
    { t: "SUR UNE ZONE RÉSERVÉE POUR UN OCÉAN" }, { t: "SUR UNE ZONE NON RÉSERVÉE POUR UN OCÉAN" }, { t: "SUR UNE ZONE VOLCANIQUE" },
    { t: "SUR UNE ZONE AVEC UN BONUS DE PLACEMENT ACIER OU TITANE" }, { t: "SUR LA ZONE RÉSERVÉE" }, { t: "SUR MARS" },
    { t: "SUR UNE ZONE SANS BONUS DE PLACEMENT" } ],
  colony: [ { t: "ELLE PEUT ÊTRE PLACÉE SUR UNE TUILE COLONIE OÙ VOUS AVEZ DÉJÀ UNE COLONIE", m: "sentence" } ],
  tag: [ { t: "Y COMPRIS LES ÉVÉNEMENTS" }, { t: "possédé par vos ADVERSAIRES", m: "owner", label: "POSSÉDÉS PAR VOS ADVERSAIRES" }, { t: "Y COMPRIS CELUI-CI" }, { t: "SAUF CELUI-CI" } ],
  // Session 4, point 123 : pastille « Projets standards ».
  sp: [ { t: "SAUF VENTE DE BREVETS" } ],
  card: [
    { t: "TOUS VOS ADVERSAIRES PIOCHENT 1 CARTE", m: "sentence" }, { t: "JOUEZ UNE CARTE DE VOTRE MAIN, EN IGNORANT LES PRÉREQUIS GLOBAUX", m: "sentence" },
    { t: "REPRENEZ EN MAIN 1 DE VOS CARTES VERTES OU BLEUES JOUÉES", m: "sentence" } ],
  cardres: [
    { t: "UNE AUTRE CARTE", m: "where" }, { t: "N’IMPORTE QUELLE CARTE", m: "where" }, { t: "N’IMPORTE QUELLE CARTE VÉNUS", m: "where" },
    { t: "N’IMPORTE QUELLE CARTE ANIMAL", m: "where" }, { t: "N’IMPORTE QUELLE CARTE AVEC UNE RESSOURCE", m: "where" } ],
  delegate: [ { t: "VOUS POUVEZ LES PLACER DANS DES PARTIS DIFFÉRENTS", m: "sentence" }, { t: "NON NEUTRE" } ],
  cathedral: [ { t: "MAXIMUM UNE PAR CITÉ. LE PROPRIÉTAIRE DE LA CITÉ PEUT DÉPENSER 2 M€ POUR PIOCHER UNE CARTE", m: "sentence" } ],
  res: [ { t: "POUR CHAQUE ADVERSAIRE" } ],
  // Point 214 (16 décembre) : Océan dans la pastille PV (Capitale) : « +1 PV POUR CHAQUE TUILE OCÉAN ADJACENTE À CETTE TUILE CITÉ ».
  vpocean: [ { t: "ADJACENTE À CETTE TUILE CITÉ", m: "vpcap", label: "+1 PV pour chaque tuile Océan adjacente à cette tuile Cité (Capitale)" } ],
  other: []
};
var AST_VP_CAPITALE = "ADJACENTE À CETTE TUILE CITÉ";
// Audit des textes 16 (20 décembre) : tuile collée à sa voisine (adjacente) : elle porte d'office une astérisque, et la phrase
// dit « ADJACENTES L’UNE À L’AUTRE » / « CHACUNE ADJACENTE À LA PRÉCÉDENTE » ; le trio en triangle : « CHACUNE ADJACENTE AUX 2 AUTRES ».
var AST_ADJ = "ADJACENTE À LA TUILE DE GAUCHE", AST_ADJ_TRI = "CHACUNE ADJACENTE AUX 2 AUTRES";
["city", "greenery", "ocean", "tile"].forEach(function (k) {
  AST_RULES[k] = AST_RULES[k].concat([{ t: AST_ADJ, m: "adj", label: "Collée à la tuile de gauche (adjacente)" },
    { t: AST_ADJ_TRI, m: "adj", label: "Placez 3 tuiles, chacune adjacente aux 2 autres (triangle)" }]);
});
function isAdjRule(r) { return !!(r && r.m === "adj"); }
// Tuile du corps de carte (hors rangées d'action / d'effet, boîtes, prérequis, pastille PV).
function tuileDuCorps(l) { return !!(l && l.type === "block" && cat(l) === "tiles" && !l._inReq && !l._inVP && !boxOf(l) && !(typeof topRowOf === "function" && topRowOf(l))); }
function isTriTile(l) { var r = l && l._sm && l._sm.adj === true ? astRule(l) : null; return !!(r && r.rule === AST_ADJ_TRI && tuileDuCorps(l)); }
// Bouton ⬡⬡ : l'astérisque « collée » suit l'état de la tuile (posée quand elle est collée, retirée sinon).
function syncAdjAst(l) {
  if (!tuileDuCorps(l) || !vertical()) return;
  var on = !!(l._sm && l._sm.adj === true), a = astsOf(l)[0];
  if (on && !a) addAstWithRule(l, AST_ADJ, "adj");
  else if (!on && a && a._ast && isAdjRule(a._ast)) removeLayer(idOf(a));
}
// Trio en triangle (aimant) : une tuile lâchée sous deux tuiles collées s'accole aux deux (règle « CHACUNE ADJACENTE AUX 2 AUTRES »).
E.triSnap = function (id) {
  var l = L(id); if (!tuileDuCorps(l) || !vertical() || magnetOff() || isTriTile(l)) return false;
  var r = rectOf(l), cx = r.x + r.w / 2, cy = r.y + r.h / 2, best = null;
  ids().map(L).forEach(function (b) {
    if (!b || b === l || !tuileDuCorps(b) || !(b._sm && b._sm.adj === true) || isTriTile(b)) return;
    ids().map(L).forEach(function (a) {
      if (!a || a === l || a === b || !tuileDuCorps(a) || Math.abs(a.x + a.width - b.x) > 12 || Math.abs(a.y - b.y) > 12) return;
      var tx = b.x, ty = a.y + a.height / 2 + a.height * 0.75, d = Math.hypot(cx - tx, cy - ty);
      if (d < l.height * 0.6 && (!best || d < best.d)) best = { a: a, b: b, d: d };
    });
  });
  if (!best) return false;
  ensureSm(l); l._sm.adj = true;
  astsOf(l).forEach(function (a0) { removeLayer(idOf(a0)); });
  addAstWithRule(l, AST_ADJ_TRI, "adj");
  // Ordre de la rangée : la tuile vient juste après la seconde tuile collée.
  var autos = ids().filter(function (k) { return stillAuto(L(k)); }).map(L);
  autos.forEach(function (o, i) { if (o._ord === undefined) o._ord = 1000 + i; });
  l._ord = (best.b._ord !== undefined ? best.b._ord : 1000) + 0.5;
  l._auto = true; l._ax = l.x; l._ay = l.y;
  relayoutAuto(); followAsterisks();
  return true;
};
// Une tuile Capitale est posée sur la carte (hors prérequis).
function capitaleSurCarte() { return ids().map(L).some(function (l) { return l && l.type === "block" && cat(l) === "tiles" && src(l) === "sp_capital" && !l._inReq; }); }
function astKind(t) {
  if (!t) return "other";
  if (t.type === "production") return "other";
  var c = cat(t), s = src(t);
  if (c === "tiles") {
    if (s === "city" || s === "off-world_city") return "city";
    if (s === "greenery" || s === "greenery_no_O2") return "greenery";
    if (s === "ocean") return t._inVP ? "vpocean" : "ocean";
    if (s === "colony" || s === "colony_tile") return "colony";
    if (s === "trade") return "other";
    return "tile";
  }
  if (c === "tags") return "tag";
  if (s === "standard_projects") return "sp";
  if (s === "card") return "card";
  if (s === "cathedral") return "cathedral";
  if (CARD_RES[s]) return "cardres";
  if (s === "delegate") return "delegate";
  if (c === "resources" || s === "megacredit") return "res";
  return "other";
}
function uidOf(l) { if (!l._uid) l._uid = "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); return l._uid; }
function isAst(l) { return !!(l && l.type === "block" && cat(l) === "misc" && src(l) === "asterisc"); }
function astTarget(a) {
  if (!a || !a._ast || !a._ast.t) return null;
  var out = null; ids().forEach(function (id) { var l = L(id); if (l && l._uid === a._ast.t) out = l; });
  return out;
}
function astsOf(t) { if (!t || !t._uid) return []; return ids().map(L).filter(function (l) { return isAst(l) && l._ast && l._ast.t === t._uid; }); }
function astRule(t) { var a = astsOf(t)[0]; return a && a._ast.rule ? a._ast : null; }
// Largeur occupée par l'astérisque d'une icône (pour que la rangée lui garde sa place).
// Audit des textes 16 : l'astérisque d'une tuile collée se loge dans le coin vide de l'hexagone voisin (aucune place réservée).
// Point 577 : image en triangle : l'astérisque tient dans son propre rectangle (coin vide en haut à droite), aucune place à réserver.
function enTriangle(t) { return !!(t && t.type === "block" && (bl(t) || {}).triangle); }
function astW(t) { var a = astsOf(t)[0]; if (enTriangle(t)) return 0; if (a && a._ast && a._ast.m === "adj" && cat(t) === "tiles") return 0; return a && cat(t) !== "VPs" ? Math.max(0, AST_GAP + AST_GLYPH_PX + 6 - astCoin(t).x) : 0; }
function isIcon(l) { return !!(l && !isAst(l) && (l.type === "production" || canSmart(l))); }
function nearestIcon(x, y, exceptId) {
  var best = null;
  ids().forEach(function (id) {
    if (id === exceptId) return;
    var l = L(id); if (!isIcon(l)) return;
    var r = rectOf(l), d = Math.hypot(x - (r.x + r.w), y - (r.y + r.h / 2));
    if (d < 160 && (!best || d < best.d)) best = { l: l, d: d };
  });
  return best ? best.l : null;
}
function lastIcon(exceptId) {
  var list = ids(), out = null;
  for (var i = list.length - 1; i >= 0 && !out; i--) { if (list[i] !== exceptId && isIcon(L(list[i])) && !L(list[i])._inReq) out = L(list[i]); }
  return out;
}
// Cartes officielles (Bactoviral Research, Industrial Center, Mars Nomads) : le signe * fait ~22 % de la hauteur
// de son icône, juste à droite, son haut un peu au-dessus du bord de l'icône (session 2, point 7).
// L'image misc/asterisc.png a une marge : le signe n'occupe que 59 % du carré (40 à 153 sur 193 px).
// Session 2, point 13 : le signe * est un CARACTÈRE de taille fixe (jeu officiel : police 23 px pour une ressource
// de 30 px) : il fait toujours ~26 px de haut (28 % d'une ressource), quelle que soit l'icône ou sa taille.
// Point 165 (15 décembre) : audit contre l’officiel : « * » = 30 % d’une ressource native (78 px), soit 23 px.
var AST_PAD = 40 / 193, AST_GLYPH_PX = 23, AST_LAYER = Math.round(AST_GLYPH_PX / (113 / 193));
// Point 797 (1er janvier 2027) : l'astérisque un peu plus près de son icône, partout (création, import, cartes rouvertes) : 3 px de moins
// à côté d'une icône carrée ou ronde ; sur une tuile hexagonale, il se loge dans le coin vide en haut à droite de l'hexagone (15,5 % de la
// hauteur de la tuile plus près, 5 % plus haut : les gestes de Julien sur OF059 et OF067). Dessin et place seulement : rien ne
// change dans le RAW. Un astérisque libre (sans icône liée) ou posé aimant coupé ne bouge pas.
// Point 808 (2 janvier 2027), retouche du 797 d'après les gestes de Julien sur OF133, OF134, OF140, OF142 et OF163 : le signe était trop près.
// Icône carrée : 6 px plus à droite (4 cartes : +3 à +6) et 5 px plus haut (−1 à −11, moins net). Tuile à six côtés : 6 px plus à droite
// aussi (OF140 +8, OF142 +6), hauteur inchangée (aucune des 6 tuiles n'a été montée) : `AST_TUILE.y` rend ce que `AST_UP` ajoute.
var AST_GAP = 5, AST_UP = 9, AST_TUILE = { x: 0.155, y: 0.01 };   // le signe démarre un peu à droite de l'icône, son haut au-dessus d'elle
function astCoin(t) { return !!(t && t.type === "block" && cat(t) === "tiles" && !enTriangle(t)) ? { x: Math.round((Number(t.height) || 0) * AST_TUILE.x), y: Math.round((Number(t.height) || 0) * AST_TUILE.y) } : { x: 0, y: 0 }; }
function sizeAst(a, t) { a.width = AST_LAYER; a.height = AST_LAYER; a.lockedRatio = true; }
function attachAsterisk(id, target, dropped, force) {
  var a = L(id); if (!a) return;
  if (target && !isIcon(target) && !force) target = target._sm && target._sm.g ? target : (target.type === "production" ? target : null);
  if (!target && !dropped) target = lastIcon(id);
  if (!target) { if (!dropped) { a.width = 52; a.height = 52; placeInBody(id); } return; }
  // Une seule astérisque par icône.
  astsOf(target).forEach(function (o) { if (o !== a) removeLayer(idOf(o)); });
  a._ast = { t: uidOf(target), rule: "", m: "after" };
  if (target.type === "block" && autoAstRule(target)) { a._ast.rule = autoAstRule(target); target._astRule = a._ast.rule; }
  // Point 214 : Océan de la pastille PV sur une carte avec la Capitale : la règle officielle est cochée d'office.
  else if (target.type === "block" && target._inVP && src(target) === "ocean" && capitaleSurCarte()) { a._ast.rule = AST_VP_CAPITALE; a._ast.m = "vpcap"; target._astRule = a._ast.rule; }
  sizeAst(a, target); a._auto = false;
  moveAbove(id, idOf(target));
  reflowFor(target);
  followAsterisks();
}
// L'icône visée a bougé (rangée, boîte, prérequis…) : on la remet en place pour laisser la place à l'astérisque.
function reflowFor(t) {
  var box = boxOf(t);
  if (box) { arrangeProd(box); if (box._inReq) arrangeReq(); }
  else if (t._inReq) arrangeReq();
  else if (stillAuto(t)) { relayoutAuto(); fixDescription(); }
  else if (topRowOf(t)) E.layoutTopRows();
}
// Chaque astérisque suit son icône : en haut à droite, collée à elle.
function followAsterisks() {
  if (magnetOff()) return;   // point 259 (js/ergo/aimant-coupe.js)
  ids().forEach(function (id) {
    var a = L(id); if (!isAst(a) || !a._ast) return;
    var t = astTarget(a); if (!t) return;
    var r = rectOf(t);
    // Toujours à la place officielle, proportionnelle à l'icône : elle suit quand l'icône grandit, rétrécit ou bouge (points 7 et 9).
    delete a._ast.fx; delete a._ast.fy; delete a._ast.dx; delete a._ast.dy;
    sizeAst(a, t);
    var pad = AST_PAD * a.width;
    // Pastille PV : le signe se met juste après le chiffre, dans le rond (« 1* », Search for Life, session 2 point 20).
    if (cat(t) === "VPs") { a.x = Math.round(r.x + r.w * 0.62 - pad); a.y = Math.round(r.y + r.h * 0.28 - pad); return; }
    if (enTriangle(t)) { a.x = Math.round(r.x + r.w - a.width + pad); a.y = Math.round(r.y - pad); return; }
    var coin = astCoin(t);   // point 797
    a.x = Math.round(r.x + r.w + AST_GAP - coin.x - pad); a.y = Math.round(r.y - AST_UP - coin.y - pad);
  });
}
E.followAsterisks = followAsterisks;
function followAll() { followAsterisks(); fixDescription(); }
// Une icône avec l'astérisque créée pour une forêt sans oxygène (point 19).
// Session 2, point 5 : l'astérisque et l'icône sont liées dans les deux sens.
// Règle choisie -> l'icône change ; icône posée -> sa règle officielle s'ajoute ; astérisque retirée -> icône normale.
var AST_SWAP = [
  { from: "greenery", to: "greenery_no_O2", rule: "SANS AUGMENTER L’OXYGÈNE" },
  { from: "city", to: "sp_oceanic_city", rule: "SUR UNE ZONE RÉSERVÉE POUR UN OCÉAN" }
];
// Règle de placement officielle ajoutée d'office quand on pose la tuile (point 5 f).
var AUTO_AST = {
  greenery_no_O2: "SANS AUGMENTER L’OXYGÈNE",
  sp_oceanic_city: "SUR UNE ZONE RÉSERVÉE POUR UN OCÉAN", sp_mohole_area: "SUR UNE ZONE RÉSERVÉE POUR UN OCÉAN",
  sp_natural_preserve: "ADJACENTE À AUCUNE AUTRE TUILE", sp_ecological_zone: "ADJACENTE À UNE TUILE FORÊT",
  sp_industrial_center: "ADJACENTE À UNE TUILE CITÉ", sp_lava_flows: "SUR UNE ZONE VOLCANIQUE",
  sp_mining_area: "SUR UNE ZONE AVEC UN BONUS DE PLACEMENT ACIER OU TITANE",
  sp_ocean_farm: "SUR UNE TUILE OCÉAN", sp_ocean_sanctuary: "SUR UNE TUILE OCÉAN"
};
var AST_CARD_OPP = "TOUS VOS ADVERSAIRES PIOCHENT 1 CARTE", AST_TAG_OPP = "possédé par vos ADVERSAIRES";
function autoAstRule(l) { return l && cat(l) === "tiles" ? AUTO_AST[src(l)] || "" : ""; }
// Change l'image d'une icône en gardant sa taille et sa place.
function swapSrc(l, newSrc) {
  var i = idxOf(cat(l), newSrc); if (i < 0 || src(l) === newSrc) return false;
  var cx = l.x + l.width / 2, cy = l.y + l.height / 2;
  l.iNum = i; delete l._ar;
  l.width = l._sm ? smartWidth(l) : Math.round(l.height * natRatio(l));
  if (!stillAuto(l)) { l.x = Math.round(cx - l.width / 2); l.y = Math.round(cy - l.height / 2); }
  var dv = $(idOf(l)); if (dv) { var im = dv.querySelector("img"); if (im) im.src = blockList[i].putUnder + "/" + newSrc + ".png"; }
  return true;
}
// La règle de l'astérisque « a » vient de changer (ancienne règle : oldRule).
function syncAstIcon(a, oldRule) {
  var t = astTarget(a); if (!t || t.type !== "block") return;
  var rule = a._ast ? a._ast.rule : "", c = cat(t), s = src(t);
  if (c === "tiles") {
    AST_SWAP.forEach(function (w) { if (s === w.to && rule !== w.rule) { swapSrc(t, w.from); s = w.from; } });
    AST_SWAP.forEach(function (w) { if (s === w.from && rule === w.rule && src(t) === s) swapSrc(t, w.to); });
  } else if (c === "tags") {
    if (rule === AST_TAG_OPP && !t.obg) { t.obg = true; t.obgSize = t.obgSize || 6; a._ast.obg = true; }
    else if (rule !== AST_TAG_OPP && oldRule === AST_TAG_OPP && t.obg && a._ast.obg) { t.obg = false; a._ast.obg = false; }
  } else if (s === "card") {
    if (rule === AST_CARD_OPP && !t.obg) { t.obg = true; t.obgSize = t.obgSize || 6; }
    else if (rule !== AST_CARD_OPP && oldRule === AST_CARD_OPP && t.obg) t.obg = false;
  }
  t._astRule = rule;
  // Audit des textes 16 : règle « collée » choisie dans le menu : la tuile se colle (et le triangle se range).
  if (c === "tiles" && a._ast && isAdjRule(a._ast)) { ensureSm(t); t._sm.adj = true; }
  if (typeof reflow === "function") reflow(t);
  if (c === "tiles" && (isAdjRule(a._ast) || oldRule === AST_ADJ_TRI) && typeof relayoutAuto === "function") relayoutAuto();
}
// Astérisque supprimée : l'icône reprend sa forme normale.
function astRemoved(t, rule) {
  if (!t || t.type !== "block" || !rule) return;
  if (cat(t) === "tiles") AST_SWAP.forEach(function (w) { if (src(t) === w.to && rule === w.rule) swapSrc(t, w.from); });
  else if (src(t) === "card" && rule === AST_CARD_OPP) t.obg = false;
  else if (cat(t) === "tags" && rule === AST_TAG_OPP) t.obg = false;
}
// Fond rouge mis / retiré sur une carte piochée : l'astérisque « TOUS VOS ADVERSAIRES PIOCHENT » suit.
function syncCardObg(l) {
  if (magnetOff() || !l || src(l) !== "card" || l._inReq || boxOf(l) || !vertical()) return;
  var a = astsOf(l)[0];
  if (l.obg && !a) addAstWithRule(l, AST_CARD_OPP);
  else if (!l.obg && a && a._ast.rule === AST_CARD_OPP) { removeLayer(idOf(a)); reflowFor(l); }
}
function addAstWithRule(l, rule, m) {
  var ai = idxOf("misc", "asterisc"); if (ai < 0) return;
  var keepSel = selectedLayerId;
  E.quiet = true; var a = addBlock(ai); E.quiet = false;
  attachAsterisk(idOf(a), l);
  var al = L(idOf(a)); if (al && al._ast) { al._ast.rule = rule; al._ast.m = m || (rule === AST_CARD_OPP ? "sentence" : "after"); l._astRule = rule; }
  if (keepSel && L(keepSel)) { deselectAll(); selectId(keepSel); }
}
// Session 2, point 78 : « M€ / tuile vide » = Ordre Hermétique de Mars, Vague de tourisme rouge : l'astérisque officielle suit la tuile
// (elle renvoie à « ZONE VIDE ADJACENTE À VOS TUILES », déjà écrit par la description).
function emptyAfterBar(l) {
  if (!l || cat(l) !== "tiles" || src(l) !== "empty" || boxOf(l) || l._inReq || (l._sm && l._sm.own)) return false;
  var r = rectOf(l), cy = r.y + r.h / 2;
  return ids().map(L).some(function (b) {
    if (!b || cat(b) !== "misc" || src(b) !== "bar" || boxOf(b)) return false;
    var br = rectOf(b); return Math.abs(br.y + br.h / 2 - cy) < Math.max(40, r.h * 0.5) && br.x + br.w <= r.x + 12 && r.x - (br.x + br.w) < 70;
  });
}
// Point 214 : Capitale + « N PV / Océan » : l'astérisque « ADJACENTE À CETTE TUILE CITÉ » se pose d'office sur l'Océan de la pastille.
function autoAstCapitaleVP() {
  if (!vertical() || magnetOff() || !capitaleSurCarte()) return;
  var o = vpIcons().filter(function (l) { return l.type === "block" && src(l) === "ocean"; })[0];
  if (!o || astsOf(o).length) return;
  addAstWithRule(o, AST_VP_CAPITALE, "vpcap");
}
function autoAsteriskFor(id) {
  autoAstCapitaleVP();
  var l = L(id); if (!l || !vertical() || magnetOff()) return;
  if ((!autoAstRule(l) && !emptyAfterBar(l)) || astsOf(l).length) return;
  var ai = idxOf("misc", "asterisc"); if (ai < 0) return;
  var keepSel = selectedLayerId, h78 = !autoAstRule(l);
  E.quiet = true; var a = addBlock(ai); E.quiet = false;
  attachAsterisk(idOf(a), l);
  var al0 = L(idOf(a)); if (h78 && al0 && al0._ast) al0._ast.h78 = true;
  if (keepSel && L(keepSel)) { deselectAll(); selectId(keepSel); }
}
// Règle d'astérisque appliquée à la phrase d'une icône.
function applyAst(l, c) {
  var r = astRule(l); if (!r || !c) return c;
  var t = r.rule, m = r.m || "after";
  if (m === "adj") return c;   // tuiles collées : la phrase du groupe est écrite à part (audit des textes 16)
  // La phrase dit déjà la même chose (Cité dans l'espace, cartes des adversaires…) : pas de doublon.
  var key = t.toUpperCase().split(" ").slice(0, 4).join(" ");
  if (c.imp && c.imp.toUpperCase().indexOf(key) >= 0) return c;
  if (m === "where") {
    var de = /retire|retirer|Retirez/.test(c.imp);
    var rep = (de ? "de " : "sur ") + E.tournures(t);   // point 627
    if (/(sur|de) cette carte/.test(c.imp)) return { imp: c.imp.replace(/(sur|de) cette carte/, rep), inf: c.inf.replace(/(sur|de) cette carte/, rep) };
    return { imp: c.imp + " " + rep, inf: c.inf + " " + rep };
  }
  if (m === "sentence") return { imp: c.imp + ". " + t, inf: c.inf + ", " + t };
  if (m === "comma") return { imp: c.imp + ", " + t, inf: c.inf + ", " + t };
  // Audit des textes 10 (20 décembre) : virgule devant « Y COMPRIS … » / « SAUF CELUI-CI » (officiel).
  var sep = /^(Y COMPRIS|SAUF)\b/i.test(t) ? ", " : " ";
  return { imp: c.imp + sep + t, inf: c.inf + sep + t };
}
// ---------- Point 331 (24 décembre 2026) : la règle choisie change TOUJOURS le texte ----------
// Une astérisque posée aimant coupé n'était reliée à aucune icône : elle est reliée à l'icône à côté de laquelle elle est posée.
// astVoisine(a) : l'icône reliée, sinon celle à côté de laquelle l'astérisque est posée.
function astVoisine(a) {
  if (!isAst(a) || !vertical()) return null;
  var lie = astTarget(a); if (lie) return lie;
  var r = rectOf(a), t = nearestIcon(r.x + r.w / 2, r.y + r.h / 2, idOf(a)); if (!t || astsOf(t).length) return null;
  var b = rectOf(t);
  // Seulement près du bord droit de l'icône, à la hauteur de sa moitié haute (la place d'une astérisque) ; ailleurs elle reste libre.
  if (Math.abs(r.x + r.w / 2 - b.x - b.w) > 45 || r.y + r.h / 2 < b.y - 45 || r.y + r.h / 2 > b.y + b.h * 0.6) return null;
  return t;
}
function rattacher(a) {
  var t = astVoisine(a); if (!t || astTarget(a)) return;
  a._ast = Object.assign({ rule: "", m: "after" }, a._ast, { t: uidOf(t) });
}
function motif(txt) { return txt.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[’']/g, "[’']").replace(/\s+/g, "\\s+"); }
// Texte repris d'une image ou tapé à la main (jamais réécrit d'office), ou aimant coupé : seuls les mots de la règle y changent.
// avant, apres : phrase de l'icône avec l'ancienne et la nouvelle règle. Rend le nouveau texte, ou null si la phrase n'y est pas.
function changerPhrase(txt, avant, apres, mots) {
  var paires = [["imp", "imp"], ["inf", "inf"]], out = null;
  paires.some(function (p) {
    if (!avant[p[0]] || !apres[p[1]]) return false;
    var re = new RegExp(motif(avant[p[0]]) + "(?![\\wà-ÿ])", "i"), m = re.exec(txt); if (!m) return false;
    var neuf = apres[p[1]]; if (m[0].charAt(0) === m[0].charAt(0).toLowerCase()) neuf = neuf.charAt(0).toLowerCase() + neuf.slice(1);
    out = txt.slice(0, m.index) + neuf + txt.slice(m.index + m[0].length); return true;
  });
  if (out !== null || !mots) return out;
  // Tournure différente : dans la phrase qui pose ou retire cette ressource, seul l'endroit (« sur cette carte ») change.
  var lieu = /((?:sur|de|à)\s+)(?:cette\s+carte|(?:une\s+autre|n[’']importe\s+quelle)\s+carte(?:\s+(?:v[ée]nus|animal|avec\s+une\s+ressource))?|une\s+carte\s+v[ée]nus)/i;
  var neuf2 = /(?:sur|de) ((?:cette carte|une carte Vénus|UNE AUTRE|N’IMPORTE QUELLE).*)$/.exec(apres.imp || ""); if (!neuf2) return null;
  var re2 = new RegExp("\\b(?:ajout|plac|retir|dépens|gagn)[^.]*?(?:" + mots.map(motif).join("|") + ")(?![\\wà-ÿ])[^.]*?" + lieu.source, "i"), m2 = re2.exec(txt); if (!m2) return null;
  var bout = lieu.exec(m2[0]); while (lieu.exec(m2[0].slice(bout.index + bout[0].length))) { var s = lieu.exec(m2[0].slice(bout.index + bout[0].length)); s.index += bout.index + bout[0].length; bout = s; }
  var i = m2.index + bout.index;
  return txt.slice(0, i) + bout[1] + neuf2[1] + txt.slice(i + bout[0].length);
}
// ---------- Point 602 (27 décembre 2026) : texte repris d'une image, qui porte déjà sa règle ou qui la dit autrement ----------
// Phrase qui pose une tuile : [1] = jusqu'au nom de la tuile, [2] = sa règle de placement telle qu'elle est écrite (absente : rien).
var NOMS_TUILE = { city: "cit[ée]s?", greenery: "for[êe]ts?", ocean: "oc[ée]ans?", tile: "tuiles?" };
function phraseTuile(txt, kind) {
  if (!NOMS_TUILE[kind]) return null;
  var fin = "(?=\\s+(?:et|puis|ou)\\s+(?:de\\s+)?[\\wà-ÿ]+ez(?![\\wà-ÿ])|[.,;)]|$)";
  return new RegExp("((?:^|[^\\wà-ÿ])plac[^.]*?(?:" + NOMS_TUILE[kind] + ")(?![\\wà-ÿ])\\s*\\*?)(,?\\s*(?:adjacent|voisin|sur|sans|en\\s+ignorant|à\\s+côté|dans|hors|là\\s+où)[^.;,)]*?" + fin + ")?", "i").exec(txt);
}
function textesDe(t) { var r = roles(), l = effectTexts().map(idOf); if (r.description) l.unshift(r.description); if (topRowOf(t)) l.push(l.shift()); return l.filter(function (id) { return !!L(id); }); }
// La règle vraiment écrite dans le texte de la carte pour l'icône t : celle de l'astérisque si elle y est, sinon une règle du menu lue
// dans la phrase de la tuile, sinon aucune. Texte automatique : toujours celle de l'astérisque.
function regleEcrite(t, a) {
  var act = { rule: (a._ast && a._ast.rule) || "", m: (a._ast && a._ast.m) || "after" }, r = roles();
  if (!t || t.type !== "block" || act.m === "adj" || act.m === "vpcap") return act;
  var l = textesDe(t); if (!l.length || l.some(function (id) { return isAutoable(L(id), id === r.description ? "description" : "effect"); })) return act;
  function dans(txt, regle) { return new RegExp(motif(regle) + "|" + motif(E.tournures(regle)), "i").test(txt); }   // point 627 : « une carte Vénus »
  if (act.rule && l.some(function (id) { return dans(aPlat(L(id).data), act.rule); })) return act;
  var kind = astKind(t), lue = null;
  l.some(function (id) {
    var p = phraseTuile(aPlat(L(id).data), kind); if (!p || !p[2]) return false;
    lue = (AST_RULES[kind] || []).filter(function (x) { return x.m !== "adj" && dans(p[2], x.t); }).sort(function (x, y) { return y.t.length - x.t.length; })[0] || null; return !!lue;
  });
  return lue ? { rule: lue.t, m: lue.m || "after" } : { rule: "", m: "after" };
}
// Tournure différente de celle du site : l'ancienne règle est remplacée là où elle est ; sinon celle qui suit le nom de la tuile.
function changerRegle(txt, kind, avant, a) {
  var m = a.m || "after", neuve = m === "adj" || m === "vpcap" ? "" : a.rule, lien = m === "comma" ? ", " : m === "sentence" ? ". " : " ";
  if (avant.rule) {
    var re = new RegExp("(,?\\s*|\\.\\s*)" + motif(avant.rule), "i"), x = re.exec(txt);
    if (x) return txt.slice(0, x.index) + (neuve ? lien + neuve : "") + txt.slice(x.index + x[0].length);
  }
  if (m !== "after" && m !== "comma") return null;
  var p = phraseTuile(txt, kind); if (!p || (!neuve && !p[2])) return null;
  return txt.slice(0, p.index) + p[1].replace(/\s*\*?$/, "") + (neuve ? lien + neuve : "") + txt.slice(p.index + p[0].length);
}
// Change la règle d'une astérisque de l'icône t (fn), puis le texte : réécrit s'il est automatique, sinon seulement la phrase concernée.
function ecrireRegle(t, a, fn) {
  var ecrite = regleEcrite(t, a), garde = a._ast; if (t && ecrite.rule !== garde.rule) { garde.rule = ecrite.rule; garde.m = ecrite.m; }   // point 602
  var bloc = t && t.type === "block", avant = bloc ? clauseFor(t) : null;
  function textes() { var r = roles(), l = effectTexts().map(idOf); if (r.description) l.unshift(r.description); return l; }
  var lus = textes().map(function (id) { return L(id).data; });
  fn();
  E.refreshTexts(); fixDescription();
  var apres = bloc ? clauseFor(t) : null, change = !!(avant && apres && avant.imp !== apres.imp);
  if (change && !textes().some(function (id, i) { return aPlat(L(id).data) !== aPlat(lus[i]); })) {
    var liste = textes(); if (topRowOf(t)) liste.push(liste.shift());
    var fait = liste.some(function (id) {
      var neuf = changerPhrase(String(L(id).data || ""), avant, apres, CARD_RES[src(t)] ? motRes(src(t)) : null);
      if (neuf === null) neuf = changerRegle(String(L(id).data || ""), astKind(t), ecrite, idOf(a) && L(idOf(a)) ? a._ast : { rule: "" });   // astérisque retirée : la règle s'en va
      return neuf !== null && E.majTexte(id, neuf);
    });
    if (!fait) proposerReecriture(liste[0]);
  }
  drawProject(); saveToHistory();
}
// Aucune phrase de la carte ne parle de cette icône : le texte n'est réécrit qu'avec l'accord de Julien (point 602).
function proposerReecriture(id) {
  if (!id || !L(id)) return;
  TMDialogue.confirmer("Le texte de la carte ne parle pas de cette icône : la règle de l’astérisque n’a pas pu y être ajoutée.\nVeux-tu réécrire ce texte d’après les icônes de la carte ?", { titre: "Astérisque", oui: "Réécrire le texte", non: "Garder mon texte" }).then(function (ok) {
    if (ok && L(id) && !E.majTexte(id)) toast("Aucune icône de la carte ne donne de phrase pour ce texte : il n’a pas changé."); else if (ok) { drawProject(); saveToHistory(); }
  });
}
// Menu de l'astérisque sélectionnée : sous l'astérisque, comme la pastille ◀ n ▶.
function astMenuEl() {
  var el = $("ast-menu");
  if (!el) {
    el = document.createElement("div"); el.id = "ast-menu";
    el.addEventListener("mousedown", function (e) { e.stopPropagation(); });
    var wrap = $("canvas-main-wrap") || document.body; wrap.appendChild(el);
  }
  return el;
}
function updateAstMenu() {
  var id = selectedLayerId, a = id ? L(id) : null, el = $("ast-menu");
  var dragging = $("cmcanvas") && $("cmcanvas").classList.contains("dragging");
  if (!isAst(a) || dragging || !vertical()) { if (el) el.style.display = "none"; return; }
  el = astMenuEl();
  var t = astVoisine(a), kind = astKind(t), rules = AST_RULES[kind] || [];
  // Point 602 : le menu montre la règle vraiment écrite dans le texte ; la choisir (de nouveau) l'écrit toujours.
  var vue = regleEcrite(t, a).rule;
  var key = id + "|" + (a._ast ? a._ast.t + a._ast.rule : "") + "|" + vue + "|" + kind + (t ? idOf(t) : "");
  if (el._key !== key) {
    el._key = key; el.innerHTML = "";
    var sel = document.createElement("select");
    function opt(v, txt) { var o = document.createElement("option"); o.value = v; o.textContent = txt; sel.appendChild(o); return o; }
    opt("", t ? "— Règle de l’astérisque —" : "— Glisse l’astérisque contre une icône —");
    rules.forEach(function (r, i) { opt("r" + i, r.label || r.t); });
    opt("free", "Autre (texte libre)…");
    if (vue) {
      var known = rules.some(function (r) { return r.t === vue; });
      if (!known) opt("cur", vue);
      sel.value = known ? "r" + rules.map(function (r) { return r.t; }).indexOf(vue) : "cur";
    }
    sel.onchange = function () {
      rattacher(a);   // reliée au moment du choix : tant qu'on n'a rien choisi, elle reste où elle est
      if (!a._ast) a._ast = { t: t ? uidOf(t) : "", rule: "" };
      var oldRule = a._ast.rule || "";
      if (sel.value === "free") {
        TMDialogue.demander("Règle de l’astérisque (elle sera écrite en MAJUSCULES dans la description) :", a._ast.rule || "", "Astérisque").then(function (v) {
          if (v === null) { el._key = ""; return; }
          ecrireRegle(t, a, function () {
            a._ast.rule = v.trim().toUpperCase(); a._ast.m = "after";
            // « SUR UNE AUTRE CARTE » tapé à la main vaut la règle du menu : il remplace « sur cette carte ».
            var ou = kind === "cardres" && /^(?:SUR |DE |À )?((?:UNE AUTRE|N[’']IMPORTE QUELLE)(?: AUTRE)? CARTE.*)$/.exec(a._ast.rule);
            if (ou) { a._ast.rule = ou[1].replace("'", "’"); a._ast.m = "where"; }
            syncAstIcon(a, oldRule);
          });
        });
        return;
      }
      ecrireRegle(t, a, function () {
        if (sel.value.charAt(0) === "r") { var r = rules[Number(sel.value.slice(1))]; a._ast.rule = r.t; a._ast.m = r.m || "after"; }
        else if (sel.value === "") a._ast.rule = "";
        syncAstIcon(a, oldRule);
      });
    };
    el.appendChild(sel);
  }
  var cv = $("cmcanvas"), r = rectOf(a), sc = (cv.offsetWidth || cv.width) / cv.width;
  // Sous l'icône ET l'astérisque, centré sur l'icône : le menu ne recouvre jamais ni l'une ni l'autre (point 12).
  if (t) { var tr0 = rectOf(t), bot = Math.max(tr0.y + tr0.h, r.y + r.h); r = { x: tr0.x, y: bot - tr0.h, w: tr0.w, h: tr0.h }; }
  el.style.display = "flex";
  el.style.left = Math.round(cv.offsetLeft + (r.x + r.w / 2) * sc - el.offsetWidth / 2) + "px";
  el.style.top = Math.round(cv.offsetTop + (r.y + r.h) * sc + 8) + "px";
}

// ---------- Rangées d'action / d'effet des cartes bleues : centrées automatiquement (points 10 et 11) ----------
// Toute la rangée [coût] [flèche ou deux-points] [gain] est centrée sur la carte, comme sur les vraies cartes ;
// le texte d'action / d'effet reste en 28 (point 205) et passe dessous ; s'il manque de la place, icônes ET texte rapetissent un peu.
// Session 2, point 55 : d'abord les icônes jusqu'à 75 %, puis l'interligne 4 -> 0, puis le texte jusqu'à 22 avec les icônes jusqu'à 60 %.
// Point 205 (habillage 17) : texte à 28 au départ (avant 27).
var TOP_STEPS = [[1, 28, 4], [0.92, 28, 4], [0.85, 28, 4], [0.8, 28, 4], [0.75, 28, 4], [0.75, 28, 2], [0.75, 28, 0], [0.7, 27, 0], [0.7, 26, 0],
  [0.67, 25, 0], [0.65, 24, 0], [0.62, 23, 0], [0.6, 22, 0], [0.55, 22, 0], [0.5, 22, 0], [0.45, 20, 0], [0.4, 18, 0], [0.35, 16, 0], [0.3, 14, 0]];
// Version « Grandes icônes » des rangées du haut : le texte rapetisse avant les icônes (point 70).
var TOP_STEPS_BIG = [[1, 28, 4], [1, 28, 2], [1, 28, 0], [1, 27, 0], [1, 26, 0], [1, 25, 0], [1, 24, 0], [1, 23, 0], [1, 22, 0], [0.92, 22, 0], [0.85, 22, 0],
  [0.8, 22, 0], [0.75, 22, 0], [0.7, 22, 0], [0.6, 22, 0], [0.5, 22, 0], [0.45, 20, 0], [0.4, 18, 0], [0.35, 16, 0], [0.3, 14, 0]];
var OU_GAP = 2, OU_GAP_LIGNE = 3.2;   // points 243 et 250 : écart autour de « OU », en nombre d'écarts normaux
function topRowOf(l) { var rows = topRows(); for (var i = 0; i < rows.length; i++) if (rows[i].left.indexOf(l) >= 0 || rows[i].right.indexOf(l) >= 0) return rows[i]; return null; }
function topTextFor(rows) {
  // Chaque texte d'effet / d'action appartient à la rangée juste au-dessus de lui.
  var texts = effectTexts(), map = [];
  rows.forEach(function () { map.push(null); });
  texts.forEach(function (t2) {
    var best = -1; rows.forEach(function (rw, i) { if (rw.a.y < t2.y) best = i; });
    if (best >= 0 && !map[best]) map[best] = t2;
  });
  // « Deux actions » (rangée suivante ouverte par un « OU ») : un seul texte pour les deux rangées, il va sous la dernière.
  for (var i = 0; i < rows.length - 1; i++) {
    var nx = rows[i + 1], lead = nx.left.some(function (l) { return isOrL(l) && l._lead; });
    if (lead && map[i] && !map[i + 1]) { map[i + 1] = map[i]; map[i] = null; }
  }
  return map;
}
function hasPlus(l) { return !!(l && ((l._sm && l._sm.pos) || (l.type === "production" && l._sign === "+"))); }
// Session 2, points 45, 46, 51 et 54 :
// - toutes les rangées du haut ont la MÊME taille d'icônes (une seule échelle), boîtes de production comprises ;
// - les flèches / deux-points des rangées empilées sont alignés sur un même axe vertical ;
// - une partie droite trop longue passe sur deux lignes (Neptunian Power Consultants : « − 5 M€ » puis « + boîte + ressource ») ;
// - une icône (ou une flèche) déplacée à la main reste où on l'a lâchée, jusqu'au prochain « Harmoniser ».
// Session 5, point 170 : une tuile a les proportions officielles (142 pour une ressource de 92, soit ×1,54) aussi dans
// les rangées du haut, et toutes les tuiles d'une carte ont la même taille (plafond _tileStd posé par « Harmoniser »).
var TILE_STD = 142 / 92;
function tileOfficialF(l) { var o = typeof officialSize0 === "function" ? officialSize0(l) : null; return o ? o.h / 142 : 1; }
function grandeIconeHaut(l) { return !!(l && l.type === "block" && !l._man && (cat(l) === "tiles" || (cat(l) === "globalparameters" && src(l) !== "venus"))); }
function topTileH(l, H) {
  var b = aLayers.dragdropdiv0, std = H * TILE_STD;
  if (b && b._tileStd) std = Math.min(std, b._tileStd);
  return Math.max(8, Math.round(std * tileOfficialF(l)));
}
E.layoutTopRows = function () {
  var bt = BLUE_TOP[E.templateName()]; if (!bt || magnetOff()) return;
  var rows = topRows(); if (!rows.length) { E._topNeed = 0; E._topStep = 0; return; }
  var txts = topTextFor(rows), dual = rows.length > 1, baseH = BODY_H;   // ressource = 78 = taille native (point 55 après PR 43)
  // Session 2, point 70 : les 10 versions d'« Harmoniser » changent aussi les rangées du haut des cartes bleues.
  var MV = hm(), STEPS = MV.big ? TOP_STEPS_BIG : TOP_STEPS;
  // Point 306 (18 décembre) : hauteur de l'image réglée à la main : taille native d'abord (sur une ligne, puis la partie
  // droite sur deux lignes), puis icônes ET texte réduits ensemble, même coefficient (comme la zone du bas, point 305).
  var prop = typeof imgReglee === "function" && imgReglee();
  if (prop) STEPS = [[1, DESC_H, 4]].concat(PROP_F.map(function (f) { return [f, Math.round(DESC_H * f * 10) / 10, Math.round(4 * f * 10) / 10]; }));
  // Audit des tailles P10 et P11 (20 décembre) : une grande icône (tuile, oxygène, température) garde sa taille (120) et ne fait
  // pas rétrécir ses voisines : le texte d'action / d'effet se resserre d'abord (interligne, puis taille jusqu'à 22).
  else if (rows.some(function (rw) { return rw.left.concat(rw.right).some(grandeIconeHaut); }) && !MV.big)
    STEPS = [[1, 28, 4], [1, 28, 2], [1, 28, 0], [1, 27, 0], [1, 26, 0], [1, 25, 0], [1, 24, 0], [1, 23, 0], [1, 22, 0]].concat(TOP_STEPS.slice(1));
  // Points 231 et 239 (22 décembre 2026) : carte optimisée (« Optimiser la place ») : icônes à 100 % et texte à 28, TOUJOURS ;
  // c'est l'image qui rétrécit. Seule une rangée plus large que la carte rapetisse ses icônes, jamais son texte.
  var natif = !!(E._natif || (E.placeOptimisee && E.placeOptimisee()));
  if (natif) STEPS = [[1, DESC_H, 4]].concat(PROP_F.map(function (f) { return [f, DESC_H, 4]; }));
  // Points 40 et 55 (après PR 43) : toutes les versions gardent les icônes à leur taille NATIVE (100 %, flèche comprise) ;
  // seul le manque de place les fait rapetisser.
  var modeF = 1;
  var uf = Math.min.apply(null, rows.map(function (rw) { return rw.a._rowF || 1; })) * modeF;
  function wOf(l) { return l.width + (l.obg ? 2 * (Number(l.obgSize) || 6) : 0) + astW(l) + preW(l); }
  // Points 243 et 250 : « OU » nettement écarté des icônes, surtout quand il ouvre la deuxième ligne (écart d'avant si la
  // rangée ne tient plus à la largeur de la carte).
  var orK = 1;
  // Point 795 (1er janvier 2027) : longue rangée qui ne tient pas sur une ligne : d'abord les icônes se RAPPROCHENT (`serre` : écarts à 55 %,
  // l'astérisque d'une icône se loge dans le coin vide du « / » qui la suit) ; si cela ne suffit pas, TOUTES les icônes de la rangée baissent un
  // peu, à taille égale (jusqu'à 80 % sur une carte optimisée) ; la partie droite ne passe sur deux lignes qu'ensuite.
  var serre = 0, SERRE_F = 0.55, SERRE_AST = 10;
  function gapOf(a, b, gap) {
    if (adjOn(a, b, true)) return 0;
    if (serre && isBarG(b) && !isBarG(a) && astW(a) > SERRE_AST) return Math.round(gap * 0.45) - (astW(a) - SERRE_AST);
    if (orK && (isOrL(a) || isOrL(b))) return Math.round(gap * (isOrL(a) && a._lead ? OU_GAP_LIGNE : OU_GAP));
    return (isBarG(a) || isBarG(b)) ? Math.round(gap * 0.45) : gap;
  }
  function lineW(list, gap) { var w = 0; list.forEach(function (l, i) { w += wOf(l) + (i ? gapOf(list[i - 1], l, gap) : 0); }); return w; }
  function sizeAll(H) {
    rows.forEach(function (rw) {
      rw.left.concat(rw.right).forEach(function (l) {
        if (l.type === "production") { if (l._H !== H) { l._H = H; arrangeProd(l); } }
        else if (l._gW && l._gH) { l.height = l._gH; l.width = l._sm ? smartWidth(l) : l._gW; }   // taille réglée à la main (point 217)
        // Point 225 (habillage 18) : « OU » à 100 % de sa taille officielle (46 pour une ressource de 92 ; avant 0,45 × H = 90 %).
        else if (isOrL(l)) { l.height = Math.round(H * 46 / 92); l.width = Math.round(l.height * natRatio(l)); }
        else if (isEgalG(l)) { l.height = Math.max(6, Math.round(30 * H / 92)); l.width = Math.max(4, Math.round(46 * H / 92)); }   // point 286
        else if (isLien2(l)) { l.height = Math.max(6, Math.round(55 * H / 92)); l.width = Math.max(4, Math.round((src(l) === "arrow" ? 116 : 11) * H / 92)); }   // point 772
        else if (isBarG(l)) { l.height = Math.round(H); l.width = Math.max(4, Math.round(l.height * SLASH_AR)); }
        else if (cat(l) === "tiles") { ensureSm(l); l.height = vertUnit(l, topTileH(l, H)); l.width = smartWidth(l); }
        // Session 7, point 222 : chaque icône garde ses proportions officielles par rapport à une ressource
        // (carte et NT 1,33 ×, oxygène et température 1,53 ×, Vénus 1,33 ×, parti 1,47 ×…), comme dans le corps de la carte.
        else { ensureSm(l); var o0 = cat(l) === "tags" ? null : officialSize0(l); l.height = vertUnit(l, Math.round(H * (cat(l) === "tags" ? TAG_SMALL / BODY_H : o0 ? o0.h / 92 : 1))); l.width = smartWidth(l); }   // badge = 78 comme dans le corps (point 55 après PR 43)
      });
      // Session 2, points 69 et 71 : flèche, deux-points et « = » suivent la taille des icônes de la rangée
      // (tailles officielles 116×55, 11×55 et 46×30 pour une icône de 92).
      var a = rw.a, off = { arrow: [116, 55], colon: [11, 55], equals: [46, 30] }[src(a)];
      if (off && !a._man) {
        var acy = a.y + a.height / 2, acx = a.x + a.width / 2;
        a.height = Math.max(6, Math.round(off[1] * H / 92)); a.width = Math.max(4, Math.round(off[0] * H / 92));
        a.y = Math.round(acy - a.height / 2); a.x = Math.round(acx - a.width / 2);
      }
    });
  }
  function plan(H, noSplit) {
    var gap = Math.round(H * 0.18 * (MV.gapF || 1) * (serre ? SERRE_F : 1)), agap = Math.round(H * 0.22 * (MV.gapF ? Math.sqrt(MV.gapF) : 1) * (serre ? 0.75 : 1)), out = [];
    rows.forEach(function (rw) {
      var left = rw.left.filter(function (l) { return !l._man; }), right = rw.right.filter(function (l) { return !l._man; });
      var Lw = left.length ? lineW(left, gap) + agap : agap, r1 = right, r2 = [];
      var first = right[0];
      var nept = rw.kind !== "action" && first && isMcL(first) && first._sm && first._sm.neg && right.length > 1;
      function split() {
        var k = -1; right.forEach(function (l, i) { if (k < 0 && i > 0 && hasPlus(l)) k = i; });
        if (k < 0) k = nept ? 1 : Math.ceil(right.length / 2);
        r1 = right.slice(0, k); r2 = right.slice(k);
      }
      // Session 2, point 68 : la partie droite reste sur une seule ligne tant qu'elle tient ; sinon elle passe sur deux lignes
      // (coupure avant le « + », ou après le « − M€ » de Neptunian Power Consultants).
      var Rw = lineW(right, gap) + agap;
      if (!noSplit && right.length > 1 && (Lw + rw.a.width + Rw > 650 || (MV.above && right.length > 2))) { split(); Rw = Math.max(lineW(r1, gap), lineW(r2, gap)) + agap; }
      var hMax = H; rw.left.concat(rw.right).forEach(function (l) { if (!l._man) hMax = Math.max(hMax, l.height); });
      out.push({ rw: rw, left: left, r1: r1, r2: r2, Lw: Lw, Rw: Rw, gap: gap, agap: agap, hMax: hMax });
    });
    return out;
  }
  sizeAll(Math.round(baseH * uf));
  if (plan(Math.round(baseH * uf), true).some(function (q) { return q.Lw + q.rw.a.width + q.Rw > 660; })) orK = 0;
  // Une ligne si elle tient à l'une des tailles prévues ; sinon seulement, la partie droite passe sur deux lignes.
  var oneLine = false;
  for (var k0 = 0; k0 < STEPS.length && (STEPS[k0][0] >= 0.7 || MV.single) && (!(prop || natif) || k0 === 0) && !oneLine; k0++) {
    var H0 = Math.round(baseH * STEPS[k0][0] * uf); sizeAll(H0);
    oneLine = plan(H0, true).every(function (q) { return q.Lw + q.rw.a.width + q.Rw <= 660; });
  }
  // Point 795 : pas à la taille normale avec les écarts habituels : écarts serrés, à la taille normale puis un peu plus petit.
  var tientNormal = false; if (oneLine) { sizeAll(Math.round(baseH * uf)); tientNormal = plan(Math.round(baseH * uf), true).every(function (q) { return q.Lw + q.rw.a.width + q.Rw <= 660; }); }
  if (!tientNormal && !MV.above && !MV.big && rows.some(function (rw) { return rw.right.length > 1; })) {
    serre = 1; var ok795 = false;
    for (var k5 = 0; k5 < STEPS.length && STEPS[k5][0] >= 0.8 && !ok795; k5++) {
      var H5 = Math.round(baseH * STEPS[k5][0] * uf); sizeAll(H5);
      ok795 = plan(H5, true).every(function (q) { return q.Lw + q.rw.a.width + q.Rw <= 660; });
    }
    if (ok795) oneLine = true; else serre = 0;
  }
  if (MV.above) oneLine = false;
  for (var k = 0; k < STEPS.length; k++) {
    var H = Math.round(baseH * STEPS[k][0] * uf);
    sizeAll(H);
    var P = plan(H, oneLine), maxL = 0, maxR = 0, tooWide = false;
    P.forEach(function (q) { maxL = Math.max(maxL, q.Lw); maxR = Math.max(maxR, q.Rw); if (q.Lw + q.rw.a.width + q.Rw > 660) tooWide = true; });
    if (tooWide && k < STEPS.length - 1) continue;
    // Axe commun des flèches / deux-points : le bloc le plus large de chaque côté reste dans la carte, l'ensemble centré
    // (versions « Icônes à gauche » / « à droite » : le bloc est calé sur un bord).
    var axis = Math.round(413 + (maxL - maxR) / 2);
    var aw2 = rows[0].a.width / 2;
    if (MV.align === "left") axis = Math.round(Math.min(axis, SIDE_L - 20 + maxL + aw2));
    else if (MV.align === "right") axis = Math.round(Math.max(axis, SIDE_R + 20 - maxR - aw2));
    var allFit = true, need0 = 0;
    // Session 7, points 229-233 : plusieurs rangées (effet + action…) posées automatiquement : elles s'empilent dans la
    // zone du haut, l'espace libre réparti entre elles (au lieu de rester sur les anciennes positions du modèle).
    var stack = dual && rows.every(function (rw) { return !rw.a._man; }) && txts.every(function (t) { return !t || !t._frame; }) && !orText();
    var pass = function (pad) {
    allFit = true; need0 = 0;
    var cursor = bt[0] + 4 + pad;
    P.forEach(function (q, i) {
      var rw = q.rw, a = rw.a, cy0 = a.y + a.height / 2;
      if (stack) { cy0 = cursor + q.hMax / 2; a.y = Math.round(cy0 - a.height / 2); }
      if (!a._man) a.x = Math.round(axis - a.width / 2);
      var x = a.x - q.agap;
      for (var j = q.left.length - 1; j >= 0; j--) {
        var l = q.left[j]; x -= wOf(l);
        var op = (l.obg ? (Number(l.obgSize) || 6) : 0) + preW(l);
        l.x = Math.round(x + op); l.y = Math.round(cy0 - l.height / 2); if (l.type === "production") followBox(l);
        l._top = true; l._auto = false; l._rowA = uidOf(a);
        if (j > 0) x -= gapOf(q.left[j - 1], l, q.gap);
      }
      function putLine(list, x0, cy) {
        var xx = x0;
        list.forEach(function (l, j2) {
          if (j2) xx += gapOf(list[j2 - 1], l, q.gap);
          var op = (l.obg ? (Number(l.obgSize) || 6) : 0) + preW(l);
          l.x = Math.round(xx + op); l.y = Math.round(cy - l.height / 2); if (l.type === "production") followBox(l);
          l._top = true; l._auto = false; l._rowA = uidOf(a);
          xx += wOf(l);
        });
      }
      var rx = a.x + a.width + q.agap;
      putLine(q.r1, rx, cy0);
      var lineGap = q.hMax * 1.12, rowBottom = cy0 + q.hMax / 2;
      if (q.r2.length) { var h2 = 0; q.r2.forEach(function (l) { h2 = Math.max(h2, l.height); }); putLine(q.r2, rx, cy0 + lineGap); rowBottom = cy0 + lineGap + h2 / 2; }
      rw._bottom = rowBottom;
      var t2 = txts[i], rowTop0 = cy0 - q.hMax / 2;
      if (!t2) { need0 += rowBottom - rowTop0 + (i ? 12 : 0); cursor = rowBottom + 12 + pad; return; }
      if (t2._frame) { fitFrame(t2); return; }   // encadré réglé à la main : limite stricte, le texte coule dedans (point 58)
      var next = rows[i + 1], limit = stack ? bt[1] - 4 : next ? next.a.y + next.a.height / 2 - baseH * 0.55 : bt[1] - 4;
      if (orText() && next && orText().y > a.y && orText().y < next.a.y) limit = orText().y - 30;
      var tm2 = E.tailleMain(t2);   // point 812 : taille choisie à la main gardée (les réductions de dernier recours partent d'elle)
      var hT = tm2 ? Math.round(tm2 * STEPS[k][1] / DESC_H * 10) / 10 : STEPS[k][1];
      // Point 809 : « Texte de règle » sur un texte d'action ou d'effet : la plus grande taille du style qui tient sous la rangée, sinon la taille normale.
      var essaisT = t2._regle ? REGLE_STEPS.map(function (h) { return [h, 4]; }).concat([[hT, STEPS[k][2]]]) : [[hT, STEPS[k][2]]], b = null;
      TOP_PLACED.add(t2);
      var top = rowBottom + 8;   // point 55 (après PR 43) : un vrai espace entre les icônes et le texte d'action
      for (var q8 = 0; q8 < essaisT.length; q8++) {
        t2.height = essaisT[q8][0]; t2.lineSpace = essaisT[q8][1]; t2.justify = alignFor(t2, false); t2.width = TEXT_W; t2.x = t2.justify === "left" ? 413 - TEXT_W / 2 : t2.justify === "right" ? 413 + TEXT_W / 2 : 413; delete t2._flow;
        // Points 796 et 805 : texte d'action / d'effet resserré d'office (lignes de longueur voisine, même nombre de lignes), puis centré.
        var poserT = function () { delete t2._flow; t2.y = Math.round(top + t2.height * 0.75); b = E.textBounds(t2); t2.y = Math.round(t2.y + (top - b.y)); b = E.textBounds(t2); };
        // Seulement sur une carte née ou rangée d'office depuis ce lot (`_caleTout` sur le fond) ou un texte calé à la lecture (`_cale`) : une carte
        // plus ancienne, validée ou non, se rouvre telle qu'elle était.
        if (E.calerTexteEffet && (t2._cale || (aLayers.dragdropdiv0 || {})._caleTout) && (t2.justify || "center") === "center") E.calerTexteEffet(t2, true);
        poserT();
        // Le texte suit le bord arrondi de la zone : si le resserrer lui coûte une ligne, il reprend toute sa largeur.
        if (t2.width < TEXT_W) { var wS = t2.width, nS = E.lignesReelles(t2); t2.width = TEXT_W; poserT(); if (nS <= E.lignesReelles(t2)) { t2.width = wS; poserT(); } }
        if (rows.length === 1 && !a._man ? b.y + b.h - (cy0 - q.hMax / 2) <= limit - (bt[0] + 4) : b.y + b.h <= limit) break;
      }
      // Une seule rangée : le bloc [icônes + texte] est centré en hauteur dans la zone du haut, pour garder
      // les icônes aussi grandes que possible (point 45).
      if (rows.length === 1 && !a._man) {
        var zTop = bt[0] + 4, blockTop = cy0 - q.hMax / 2, blockH = b.y + b.h - blockTop;
        if (blockH <= limit - zTop) {
          var dy = Math.round(zTop + (limit - zTop - blockH) / 2 - blockTop);
          if (dy) {
            a.y += dy; t2.y += dy;
            q.left.concat(q.r1, q.r2).forEach(function (l) { l.y += dy; if (l.type === "production") followBox(l); });
            b = E.textBounds(t2);
          }
        }
      }
      need0 += b.y + b.h - Math.min(rowTop0, a.y) + (i ? 12 : 0);
      cursor = b.y + b.h + 12 + pad;
      if (b.y + b.h > limit) allFit = false;
    });
    var endY = cursor - 12 - pad;
    if (stack && endY > bt[1] - 4) allFit = false;
    return endY;
    };
    var endY0 = pass(0);
    if (stack && allFit && bt[1] - 4 - endY0 > 8) pass(Math.floor((bt[1] - 4 - endY0) / (rows.length + 1)));
    // Session 7, points 229 et 233 : hauteur dont la zone du haut a besoin avec les icônes à leur taille officielle.
    if (k === 0) E._topNeed = tooWide ? null : Math.round(need0 + 4);
    E._topStep = k;
    followAsterisks();
    if (allFit || natif || k === STEPS.length - 1) break;
  }
  // Session 7, point 229 : dès la pose, si les icônes devaient rapetisser, on passe au modèle bleu qui les garde à leur taille
  // (sauf si le modèle a été choisi à la main dans la liste « Modèle »).
  if (!natif && E._topStep > 0 && E._topNeed && E._topNeed > bt[1] - bt[0] && !E._autoTplBusy && !MV.big && E.autoTemplate && !(aLayers.dragdropdiv0 && aLayers.dragdropdiv0._tplManual)) {
    E._autoTplBusy = true;
    try { if (E.autoTemplate(true)) { E.layoutTopRows(); if (typeof relayoutAuto === "function") relayoutAuto(); } } catch (e) { console.warn(e); }
    E._autoTplBusy = false;
  }
};
