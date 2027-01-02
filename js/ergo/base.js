// ============================================================
// ERGONOMIE (2026-12-07, demandé par Julien) : créer une carte le plus vite possible.
// Presets de cartes, zones par modèle, placement automatique des icônes et de la description,
// badges intelligents, prérequis, PV automatiques, lasso, cadre de sélection ajusté au texte…
// Les autres scripts appellent ce module via window.TMErgo (toujours testé avant l'appel).
// ============================================================
"use strict";
var E = {};
window.TMErgo = E;
E.quiet = false;      // vrai pendant l'import d'une carte (qui fait sa propre mise en page)
E.dropping = false;   // vrai pendant un glisser-déposer depuis la barre latérale
// Session 2, point 73 : bouton « 🧲 Aimant ». Coupé, plus RIEN n'est automatique (placement, aimantation, tailles, boîtes,
// prérequis, PV, textes écrits tout seuls, astérisques d'office, réarrangement au changement de modèle) : seuls les
// boutons cliqués exprès agissent (Harmoniser, ◀ ▶, − / +, « Écriture auto », la barre sous une icône).
// Le réglage est gardé avec le projet (calque de fond, comme la version d'Harmoniser).
E._explicit = 0;
function magnetOff() { var b = aLayers.dragdropdiv0; return !!(b && b._magOff) && !E._explicit; }
E.magnetOff = function () { return magnetOff(); };
function explicitly(fn) { return function () { E._explicit++; try { return fn.apply(this, arguments); } finally { E._explicit--; if (E.oublierPositions) E.oublierPositions(); } }; }

// ---------- Géométrie des modèles (coordonnées de la carte) ----------
// Haut de la zone grise sous le bandeau FAN MADE (mesuré sur les images des modèles).
var BODY_TOP = { green_normal: 637, green_big_bottom: 587, green_small_bottom: 690, red_normal: 691,
  red_small_bottom: 723, blue_normal: 782, blue_big_bottom: 735, blue_big_top: 832, blue_mid_top: 798, green_xl_art: 750, green_xl_text: 520, red_xl_art: 780, red_xl_text: 600, blue_xl_top: 922, blue_xl_art: 850,
  // Lot B, point 60 : cartes horizontales (zone du bas d'un Prélude, zone de départ d'une corporation sous le bandeau).
  prelude: 492, corporation: 230 };
// Fenêtre transparente de l'illustration [x0, y0, x1, y1].
var ART = {
  green_normal: [79, 233, 748, 598], green_big_bottom: [79, 233, 748, 549], green_small_bottom: [79, 233, 748, 652],
  blue_normal: [77, 380, 748, 774], blue_big_bottom: [77, 380, 748, 728], blue_big_top: [77, 518, 748, 825], blue_mid_top: [77, 448, 748, 790],
  red_normal: [79, 237, 750, 650], red_small_bottom: [79, 237, 750, 681],
  // Session 6, points 206 et 207 : les 6 modèles « extrêmes » (mêmes pixels que les modèles d'origine, zones déplacées).
  green_xl_art: [79, 233, 748, 712], green_xl_text: [79, 233, 748, 482], red_xl_art: [79, 237, 750, 738], red_xl_text: [79, 237, 750, 559],
  blue_xl_top: [77, 608, 748, 915], blue_xl_art: [77, 380, 748, 842],
  prelude: [96, 240, 1036, 484], corporation: [92, 104, 1036, 736]
};
// Zone grise du haut des cartes bleues (action / effet), entre le bandeau de titre et l'illustration.
var BLUE_TOP = { blue_normal: [250, 372], blue_big_bottom: [250, 372], blue_mid_top: [250, 440], blue_big_top: [250, 510], blue_xl_top: [250, 600], blue_xl_art: [250, 372] };
var SIDE_L = 82, SIDE_R = 746;          // bords utiles de la zone de texte (point 205 : toute la zone grise)
// Session 6, points 200 et 217 : taille imprimée mesurée sur une carte officielle (Station de péage) :
// une ressource du corps fait 78 px (0,85 × l'ancienne taille 92), une carte 1/3 plus haute, une boîte de production 78.
var ICON_K = 0.85, BODY_H = 78;
// Point 194 : paramètre Vénus aux proportions de son image (775 × 432, plus de déformation comme avec le rapport 1,5 de
// l'audit F1) et à 79 % de l'ancienne taille 220 × 123 (taille réglée à la main par Julien). Anciennes cartes : 220 × 123.
// Point 628 (27 décembre 2026) : 10 % plus petite d'office, 140 × 78 au lieu de 156 × 87 (taille validée par Julien sur la série Vénus).
// Seule la taille de départ change : les proportions restent celles d'avant (VENUS_AR), une carte déjà faite garde ses tailles.
var VENUS_AR = 183 / 102, VENUS_H = 92, VENUS_W = Math.round(VENUS_H * VENUS_AR);
// Point 8 (13 décembre) : UN seul « / » partout (boîte de production, corps, rangées du haut) : hauteur d'une icône,
// trait de 8 % de cette hauteur (misc/bar.png redessiné). Largeur = hauteur × SLASH_AR.
var SLASH_AR = 121 / 327;
var TEXT_W = 664;                       // largeur pleine d'un cadre de texte centré en x 413
var TAB_L = 290, TAB_R = 540;           // l'onglet FAN MADE descend au centre
var FLAVOR_Y = 1037, LINE_Y = 1012;     // texte d'ambiance (dernière ligne) et sa ligne, cartes d'avant le point 606
// Point 606 (27 décembre) : nouvelles cartes : le texte 2 px et sa ligne 5 px plus haut (carte réglée par Julien). Marque facultative
// `_amb` sur la base (RAW compris) ; absente = anciennes places : une carte déjà faite ne change que par le bouton « Auto ».
function ambNeuve() { var b = aLayers.dragdropdiv0; return !!(b && b._amb); }
function flavorY() { return ambNeuve() ? 1035 : FLAVOR_Y; }
function ligneY() { return ambNeuve() ? 1007 : LINE_Y; }
E.ligneY = ligneY;
var TAG_SLOTS = [{ x: 642, y: 67 }, { x: 531, y: 67 }, { x: 420, y: 67 }], TAG_BIG = 110;
// Point 543 (26 décembre) : un rond de la même taille qu'un carré paraît plus petit à l'œil. Dans le corps de la carte (rangées d'action et
// d'effet comprises) et dans les boîtes de production, un badge rond dépasse donc une ressource carrée de 8 %. La zone des badges
// (TAG_BIG) et le prérequis ne changent pas.
var ROND_F = 1.08, TAG_SMALL = Math.round(BODY_H * ROND_F);

// Point 179 : géométrie des modèles, lue par la reconnaissance d'images de l'Analyse de série (js/reconnaissance-image.js).
E.geo = { ART: ART, BODY_TOP: BODY_TOP, BLUE_TOP: BLUE_TOP };

// ---------- Utilitaires ----------
function ids() { var out = [], k = $("layerlist").children; for (var i = 0; i < k.length; i++) out.push(k[i].id); return out; }
function L(id) { return aLayers[id]; }
function bl(layer) { return layer && layer.type === "block" ? blockList[layer.iNum] : null; }
function cat(layer) { var b = bl(layer); return b ? b.putUnder : ""; }
function src(layer) { var b = bl(layer); return b ? b.src : ""; }
function idxOf(putUnder, s) { for (var i = 0; i < blockList.length; i++) if (blockList[i].putUnder === putUnder && blockList[i].src === s) return i; return -1; }
function isFrame(layer) { return cat(layer) === "templates"; }
function isImage(layer) { return layer && (layer.type === "userFile" || layer.type === "webFile" || layer.type === "embedded"); }
function isGradient(layer) { var b = bl(layer); return !!(b && b.caGradient); }
function vertical() { var b = aLayers.dragdropdiv0; return !b || b.width < b.height; }
function idOf(layer) { for (var k in aLayers) if (aLayers[k] === layer) return k; return null; }
var VP_VALUES = ["1_for", "1", "2_for", "2", "3", "4", "5"];

E.templateName = function () {
  var list = ids();
  for (var i = 0; i < list.length; i++) { var l = L(list[i]); if (isFrame(l)) return src(l); }
  return currentTemplateName;
};
function bodyTop(tpl) { return BODY_TOP[tpl || E.templateName()] || 700; }

var _mctx = document.createElement("canvas").getContext("2d");
function setFont(layer) { _mctx.font = (layer.style || "normal") + " " + (layer.weight || "normal") + " " + layer.height + "px " + layer.font; }
// Retour à la ligne exactement comme drawProject.
function cleSerre(l) { return [l.data, l.height, l.font, l.weight, l.style, l.caps ? 1 : 0].join("|"); }
function wrapLines(layer) {
  // Point 805 : texte resserré d'office, puis changé sans remise en page : sa largeur d'avant revient (sinon il gagnerait une ligne).
  var sr = layer._serre;
  if (sr && sr.k !== cleSerre(layer)) { if (Number(layer.width) === sr.w && !layer._frame) { layer.width = sr.w0; delete layer._flow; } layer._serre = null; }
  setFont(layer);
  var fl0 = E.flowLines ? E.flowLines(layer) : null; if (fl0) return fl0.map(function (ln) { return ln.t; });
  var out = [];
  capsText(layer, layer.data).split("\n").forEach(function (line) {
    var spl = line.split(" ");
    while (spl.length) {
      var o = spl.shift();
      while (spl.length && _mctx.measureText(o + " " + spl[0]).width < layer.width) o += " " + spl.shift();
      out.push(o);
    }
  });
  return out;
}
function countLines(layer) { return wrapLines(layer).length; }
E.countLines = countLines;

// Cadre réel d'un texte : toutes ses lignes, largeur de la plus longue (point 6).
E.textBounds = function (layer) {
  layer = E.titreVue(layer);   // points 301 et 303
  var fl = E.flowLines ? E.flowLines(layer) : null;
  if (fl && fl.length) {
    // Texte qui contourne les icônes (point 57) : chaque ligne a son centre et sa largeur.
    setFont(layer);
    var hh = Number(layer.height) || 20, x0 = 1e9, x1 = -1e9;
    fl.forEach(function (ln) { var w = _mctx.measureText(ln.t).width; x0 = Math.min(x0, ln.cx - w / 2); x1 = Math.max(x1, ln.cx + w / 2); });
    var t0 = fl[0].by - hh * 0.75, b0 = fl[fl.length - 1].by + hh * 0.22;
    return { x: x0, y: t0, w: x1 - x0, h: b0 - t0, lines: fl.length };
  }
  var lines = wrapLines(layer), h = Number(layer.height) || 20, ls = Number(layer.lineSpace) || 0;
  var maxW = 0, asc = h * 0.75, desc = h * 0.22;
  lines.forEach(function (ln, i) {
    var m = _mctx.measureText(ln || " ");
    maxW = Math.max(maxW, m.width);
    if (i === 0 && m.actualBoundingBoxAscent) asc = Math.max(h * 0.55, m.actualBoundingBoxAscent);
    if (i === lines.length - 1 && m.actualBoundingBoxDescent !== undefined) desc = Math.max(2, m.actualBoundingBoxDescent);
  });
  if (!lines.length) { lines = [""]; maxW = 20; }
  maxW = Math.max(maxW, 12);
  var x = layer.x;
  if (layer.justify === "center") x = layer.x - maxW / 2; else if (layer.justify === "right") x = layer.x - maxW;
  var top = layer.y - asc, bottom = layer.y + (lines.length - 1) * (h + ls) + desc;
  return { x: x, y: top, w: maxW, h: bottom - top, lines: lines.length };
};
// Point 798 : lignes d'un texte telles qu'elles sont dessinées : [{ t, x (début de la ligne), by (ligne de base) }], et largeur d'un morceau.
E.lignesPosees = function (layer) {
  layer = E.titreVue(layer); setFont(layer);
  var fl = E.flowLines ? E.flowLines(layer) : null;
  if (fl && fl.length) return fl.map(function (ln) { var w = _mctx.measureText(ln.t).width; return { t: ln.t, x: ln.cx - w / 2, by: ln.by }; });
  var h = Number(layer.height) || 20, ls = Number(layer.lineSpace) || 0;
  return wrapLines(layer).map(function (t, i) { var w = _mctx.measureText(t).width; return { t: t, x: layer.justify === "center" ? layer.x - w / 2 : layer.justify === "right" ? layer.x - w : Number(layer.x), by: Number(layer.y) + i * (h + ls) }; });
};
E.largeurTexte = function (layer, t) { setFont(E.titreVue(layer)); return _mctx.measureText(t).width; };
// Encadré d'un texte (session 2, point 1) : la zone d'écriture (largeur de retour à la ligne × hauteur choisie).
// Sans encadré réglé à la main, c'est la largeur de retour à la ligne et la hauteur du texte.
// Point 286 : « exact » = sans arrondi. Le recalcul du cadre (alignement, « Écriture auto ») part de la position exacte :
// avec l'arrondi, le cadre glissait d'un pixel à chaque clic.
E.frameRect = function (layer, exact) {
  var tb = E.textBounds(layer), w = Number(layer.width) || tb.w, x = layer.x;
  if (layer.justify === "center") x = layer.x - w / 2; else if (layer.justify === "right") x = layer.x - w;
  var h = layer._frame && layer._frame.h ? layer._frame.h : tb.h, dy = layer._frame && layer._frame.dy ? layer._frame.dy : 0;
  // Point 286 : haut du cadre repéré par rapport à la ligne de base du texte (_frame.ty, champ facultatif) : il ne dépend plus
  // de la mesure du texte, qui variait d'un quart de pixel d'un calcul à l'autre (le cadre montait à chaque clic).
  var y = layer._frame && isFinite(Number(layer._frame.ty)) && layer._frame.ty !== undefined ? Number(layer.y) + Number(layer._frame.ty) : tb.y + dy;
  if (exact) return { x: x, y: y, w: w, h: h };
  return { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) };
};
// Poignées sur tous les textes, sauf le titre, le coût, « FAN MADE » et le prérequis (une seule ligne, à leur place fixe).
// Point 261 : la « Zone de texte libre » en MAJUSCULES (police RobotoCondensed) n'en avait pas.
E.textHasHandles = function (layer) {
  if (!layer || layer.type !== "text") return false;
  var g = layer.role || guessRole(layer);
  return !(g === "cost" || g === "title" || g === "fanmade" || g === "req" || E.isTitle(layer));
};
// Point 812 (2 janvier 2027) : description et texte d'effet, taille CHOISIE À LA MAIN (champ « Taille » du calque, boutons − / + de la zone de
// droite). Champ facultatif `_tailleMain` sur le calque = cette taille : elle est gardée quand le cadre ou le texte change, jusqu'au bouton
// « Taille par défaut ». Absent = 28 comme avant (les textes jamais touchés ne changent pas). Une taille au-dessus de 28 trouvée sur une
// ancienne carte (le site ne l'a jamais donnée seul, hors « Texte de règle ») compte comme choisie à la main.
E.tailleMain = function (l) {
  if (!l || l._regle) return 0;
  var v = Number(l._tailleMain); if (v > 0) return v;
  var g = l.role || guessRole(l), h = Number(l.height);
  return (g === "description" || g === "effect" || g === "effect2") && h > DESC_H ? h : 0;
};
E.tailleVoulue = function (l) { return E.tailleMain(l) || DESC_H; };
E.noterTailleMain = function (l) {
  var g = l && (l.role || guessRole(l)); if (!(g === "description" || g === "effect" || g === "effect2") || l._regle || !vertical()) return;
  var h = Math.round(Number(l.height) * 10) / 10; if (h > 0 && h !== DESC_H) l._tailleMain = h; else delete l._tailleMain;
};
// Taille posée à la main (h) ou rendue au site (h vide) ; le texte est remis en page là où il est.
E.poserTailleMain = function (id, h) {
  var l = L(id); if (!l || l.type !== "text") return false;
  h = Math.round(Number(h)); if (h > 0) h = Math.max(14, Math.min(60, h));
  if (h > 0 && h !== DESC_H) l._tailleMain = h; else { delete l._tailleMain; h = DESC_H; }
  if (!l._regle) l.height = h;
  if (E.apresPolice) E.apresPolice(l);
  return true;
};
E.setFrame = function (layer, f) {
  if (E.clampFrame) f = E.clampFrame(layer, f);
  var g = layer.role || guessRole(layer);
  // Toujours à la taille normale, même si l'encadré est petit (point 794 : sauf « Texte de règle » ; point 812 : sauf taille choisie à la main).
  if ((g === "description" || g === "effect" || g === "effect2") && !layer._regle) layer.height = E.tailleVoulue(layer);
  var suit = g === "flavor" && E.ligneSuit ? E.ligneSuit(layer) : undefined;   // point 283
  layer.width = f.w;
  if (layer.justify === "center") layer.x = f.x + f.w / 2; else if (layer.justify === "right") layer.x = f.x + f.w; else layer.x = f.x;
  var asc = f.asc !== undefined ? f.asc : (layer.y - E.textBounds(layer).y);
  layer.y = Math.round(f.y + asc);
  layer._frame = { h: f.h };
  // Point 261 : texte libre : le cadre n'est jamais plus petit que son texte (il s'allonge vers le bas).
  if (!g) { var tb = E.textBounds(layer); layer._frame.h = Math.max(f.h, Math.ceil(tb.y + tb.h - f.y)); }
  // Point 201 (habillage 16) : texte d'ambiance : calé en bas du cadre réglé à la main.
  if (g === "flavor" && E.flavorFrameFit) E.flavorFrameFit(layer, f, suit);
};
// Rectangle occupé par n'importe quel calque.
function rectOf(layer) {
  if (!layer) return null;
  if (layer.type === "text") return E.textBounds(layer);
  if (layer.type === "line") return { x: layer.x, y: layer.y - 2, w: layer.len, h: 4 };
  var x = Number(layer.x) || 0, y = Number(layer.y) || 0, w = Number(layer.width) || 0, h = Number(layer.height) || 0;
  if (layer.obg) { var o = Number(layer.obgSize) || 6; x -= o; y -= o; w += 2 * o; h += 2 * o; }
  // Point 197 : le Fond jaune et le bonus d'adjacence sous une tuile spéciale font partie de sa place (texte, rangées).
  var fj = typeof fondJauneBox === "function" ? fondJauneBox(layer) : null;
  if (fj) { var x2 = Math.max(x + w, fj.x + fj.w), y2 = Math.max(y + h, fj.y + fj.h); x = Math.min(x, fj.x); y = Math.min(y, fj.y); w = x2 - x; h = y2 - y; }
  return { x: x, y: y, w: w, h: h };
}
function inter(a, b, m) { m = m || 0; return a && b && a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m; }

// ---------- Rôles des calques (coût, titre, description…) ----------
function guessRole(layer) {
  if (!layer || layer.type !== "text") return null;
  if (layer.role) return layer.role;
  var d = String(layer.data || "");
  if (d === "FAN MADE") return "fanmade";
  if (knownTexts("description").indexOf(d) >= 0) return "description";
  if (knownTexts("flavor").indexOf(d) >= 0) return "flavor";
  if (knownTexts("effect_action").indexOf(d) >= 0) return "effect";
  if (knownTexts("card_name").indexOf(d) >= 0) return "title";
  if (layer.font === "Prototype" && layer.height >= 55 && Math.abs(layer.x - 118) < 20 && layer.y < 200) return "cost";
  if (layer.font === "Prototype" && layer.y > 180 && layer.y < 250 && layer.height >= 30 && (Math.abs(layer.x - 413) < 30 || Math.abs(layer.x - 563) < 30)) return "title";
  if (layer.font === "Pagella" && layer.style === "italic" && layer.y > 950) return "flavor";
  return null;
}
// Point 146 : calque du titre (bandeau du nom) sur tous les modèles : projet (x 413), Prélude et corporation (x 563).
E.guessRole = guessRole;
E.isTitle = function (l) {
  if (!l || l.type !== "text") return false;
  if (l.role) return l.role === "title";
  if (l.font !== "Prototype" || !(l.height >= 24) || l.y < 170 || l.y > 260) return false;
  if (/^(F A N|FAN MADE|P R E L U D E|C O R P)/.test(String(l.data || ""))) return false;
  return Math.abs(l.x - 413) < 30 || Math.abs(l.x - 563) < 30;
};
// ============================================================
// Points 301 et 303 (18 décembre) : TITRE DE LA CARTE sur UNE seule ligne, centré dans le bandeau, jamais contre le coût.
//  - Jamais de retour à la ligne : un titre long prend une police plus petite (taille du calque = taille maximale).
//  - Cartes projet (verticales) : le titre est centré dans le bandeau (en hauteur et en largeur), et il ne touche jamais
//    la case jaune du coût : au moins 1 px de vide sous elle (haut du texte) ou à sa droite (début du texte).
//  - Prélude, corporation : même réduction sur une ligne, centre gardé à sa place.
//  - Points 64 et 64 bis (habillage 5) : cartes projet aussi, la hauteur suit le Y du calque (plus de descente automatique).
//  - Taille minimale lisible : 20 px ; un titre trop long même à 20 px est signalé (message), jamais coupé.
// Rien n'est changé dans le calque (ni le RAW) : seul le dessin (et le cadre de sélection) utilise cette « vue ».
// ============================================================
var TITRE_BANDE = { y0: 164, y1: 226, x0: 78, x1: 750, coutX: 169, coutY: 181, marge: 6, margeX: 26 };   // mesuré sur les modèles (826 × 1126)
var TITRE_PRELUDE = { x0: 92, x1: 1035 }, TITRE_MIN = 20, TITRE_Y_DEFAUT = 218, TITRE_YC_DEFAUT = (164 + 226) / 2, _titreSignale = {};
// Point 158 (habillage 10) : la réduction automatique est ÉTEINTE par défaut (taille unique, un titre trop long déborde du
// bandeau, Julien l'ajuste lui-même). Case « Taille automatique du titre » dans ⚙️ Paramètres (retenue dans ce navigateur).
E.titreAuto = function () { try { return localStorage.getItem("tm_titre_auto") === "1"; } catch (e) { return false; } };
// Point 224 (habillage 18) : ajustement au cadre PAR TITRE. Champ facultatif du calque `_ajustCadre` (posé sur les nouvelles
// cartes : la police se réduit seulement quand le titre dépasse du bandeau, jamais au-dessus de la taille du calque) et
// bouton « Désactiver les automatismes » du calque (`_autoOff` : taille et place réglées à la main, sans ajustement, sans
// aimant). Une carte enregistrée sans ces champs garde l'ancien réglage (case « Taille automatique du titre »).
// Point 302 (24 décembre 2026) : `_tailleForcee` (facultatif) = taille choisie avec « + » alors que le titre dépasse du bandeau :
// elle est dessinée telle quelle. « Taille par défaut » l'enlève.
E.titreAutoDe = function (l) { return !!l && !l._autoOff && !l._tailleForcee && (!!l._ajustCadre || E.titreAuto()); };
// Taille par défaut du titre : celle du modèle de carte. Point 275 (23 décembre) : 50 sur les cartes projet et les
// Préludes (avant 46 et 48). Une carte déjà enregistrée garde sa taille : « Taille par défaut » la passe à 50 quand on le demande.
E.titreDefaut = function (l) {
  try {
    var tp = typeof megaTemplates !== "undefined" && megaTemplates[E.templateName()];
    var t0 = tp && tp.layers ? tp.layers.filter(function (x) { return x && x.type === "text" && knownTexts("card_name").indexOf(String(x.data || "")) >= 0; })[0] : null;
    if (t0 && Number(t0.height)) return Number(t0.height);
  } catch (e) { console.warn("[TM]", e); }
  return l && Math.abs(Number(l.x) - 563) < 30 && !/^prelude/.test(E.templateName() || "") ? 48 : 50;
};
// Point 596 : le titre ne touche JAMAIS le contour noir de la case du coût ni celui d'un badge du haut : au moins 1 px de vide partout. Chaque lettre
// (accents compris) est comparée à leur vraie forme ; seul un titre qui les touche perd quelques points de taille.
// CASE_COUT : bas et côté droit de la case, coin coupé compris (mesurés sur les modèles, contour noir compris).
var CASE_COUT = [[78, 181], [162, 181], [170, 172], [170, 164]], TITRE_VIDE = 1.6, _lettres = {};   // 1 px plus le lissage des bords
function lettresTitre(l, txt, nat) {   // boîtes des lettres pour une police de 1 px, origine : début de la ligne de base
  var k = [l.font, l.style, l.weight, nat, txt, document.fonts ? document.fonts.size : 0].join("|"); if (_lettres[k]) return _lettres[k];
  if (Object.keys(_lettres).length > 40) _lettres = {};
  var out = [], av = "";
  Array.from(txt).forEach(function (c) {
    av += c; if (!c.trim()) return;
    var m = _mctx.measureText(c), x = _mctx.measureText(av).width - m.width;
    out.push({ x0: (x - m.actualBoundingBoxLeft) / nat, x1: (x + m.actualBoundingBoxRight) / nat, h: m.actualBoundingBoxAscent / nat, b: m.actualBoundingBoxDescent / nat });
  });
  return (_lettres[k] = out);
}
function badgesHaut(yc) {
  return ids().map(L).filter(function (b) { return b && b.type === "block" && cat(b) === "tags" && !b._inReq && Number(b.y) + Number(b.height) / 2 < yc && Number(b.y) + Number(b.height) > yc - 90; })
    .map(function (b) { return { x: Number(b.x) + Number(b.width) / 2, y: Number(b.y) + Number(b.height) / 2, r: Math.max(Number(b.width), Number(b.height)) / 2 + (b.obg ? Number(b.obgSize) || 6 : 0) }; });
}
// Plus grande taille (au plus s) où rien ne touche. Aucune ne convient (titre posé à la main sur un badge) : s, inchangée.
function tailleLibre(s, l, txt, nat, kW, kA, kD, cx, yc, cout) {
  var G = lettresTitre(l, txt, nat), T = badgesHaut(yc); if (!cout && !T.length) return s;
  function touche(t) {
    var x0 = cx - kW * t / 2, base = yc + (kA - kD) * t / 2;
    return G.some(function (g) {
      var a = x0 + g.x0 * t, b = x0 + g.x1 * t, h = base - g.h * t, bas = base + g.b * t;
      if (T.some(function (c) { var dx = Math.max(a - c.x, 0, c.x - b), dy = Math.max(h - c.y, 0, c.y - bas); return dx * dx + dy * dy < (c.r + TITRE_VIDE) * (c.r + TITRE_VIDE); })) return true;
      if (!cout || a >= CASE_COUT[2][0] + TITRE_VIDE || h >= CASE_COUT[0][1] + TITRE_VIDE) return false;
      // Coin coupé : distance du coin haut gauche de la lettre à la diagonale.
      var p = CASE_COUT[1], q = CASE_COUT[2], nx = p[1] - q[1], ny = q[0] - p[0];
      return ((a - p[0]) * nx + (h - p[1]) * ny) / Math.sqrt(nx * nx + ny * ny) < TITRE_VIDE;
    });
  }
  for (var t = s; t >= TITRE_MIN; t -= 0.5) if (!touche(t)) return t;
  return s;
}
E.titreVue = function (l) {
  if (!l || l.type !== "text" || !E.isTitle(l)) return l;
  var auto = E.titreAutoDe(l);
  var data = String(l.data == null ? "" : l.data).replace(/\n/g, " ");
  var txt = capsText(l, data).trim();
  if (!txt) return l;
  // Point 158 (habillage 10) : la taille du calque (réglée à la main : champ « Taille », double-clic) est TOUJOURS respectée.
  // Avant, un ancien titre réduit (_titleH) reprenait sa taille native et la taille choisie à la main était ignorée.
  var nat = Number(l.height) || 46;
  _mctx.font = (l.style || "normal") + " " + (l.weight || "normal") + " " + nat + "px " + l.font;
  var m = _mctx.measureText(txt);
  var kW = m.width / nat, kA = (m.actualBoundingBoxAscent || nat * 0.73) / nat, kD = Math.max(0, m.actualBoundingBoxDescent || 0) / nat;
  if (!(kW > 0)) return l;
  // Point 502 : police ajoutée : centrée sur ses capitales (le A de SpaceX descend très bas, il ferait remonter tout le titre).
  var ajoutee = !!(window.TMPolices && TMPolices.connue(l.font)); if (ajoutee) { kA = _mctx.measureText("E").actualBoundingBoxAscent / nat; kD = 0; }
  var cx = Number(l.x), s, yc;
  if (Math.abs(cx - 413) < 30) {
    var B = TITRE_BANDE;
    // Points 64 et 64 bis (habillage 5) : plus de placement automatique en hauteur. Le centre du titre suit le Y du calque
    // (Y 218 = centre du bandeau ; repère gardé tel quel pour que les cartes enregistrées ne bougent pas ; point 189 : les
    // nouvelles cartes partent à Y 221, position de référence choisie par Julien) et ne bouge JAMAIS selon la longueur du titre (avant, un titre long descendait
    // sous la case du coût) : Julien règle Y à la main (champ Y du calque), en direct. Seule la taille de la police s'adapte
    // (plus grande si on descend le titre sous la case du coût).
    yc = TITRE_YC_DEFAUT + (Number(l.y) - TITRE_Y_DEFAUT);
    var sLarg = 2 * (Math.min(cx - B.x0, B.x1 - cx) - B.margeX) / kW;   // bords du bandeau arrondis : marge plus large
    var sHaut = 2 * Math.max(1, Math.min(yc - B.y0 - 2, B.y1 - 2 - yc)) / (kA + kD + (ajoutee ? 0.38 : 0));   // le texte (et ses accents) reste dans le bandeau
    var sGauche = 2 * (cx - (B.coutX + 2)) / kW;            // début du texte à droite de la case du coût (1 px de vide)
    var sDessous = 2 * (yc - (B.coutY + 2)) / (kA + kD);     // texte entier sous la case du coût (1 px de vide), sans le déplacer
    // Point 224 : l'ajustement propre au titre (_ajustCadre) ne regarde que le cadre bleu du bandeau (largeur, hauteur) ;
    // la case « Taille automatique du titre » (réglage général) évite en plus la case du coût, comme avant.
    s = !auto ? nat : E.titreAuto() ? Math.min(nat, sLarg, sHaut, Math.max(sGauche, sDessous)) : Math.min(nat, sLarg, sHaut);
    if (auto) s = tailleLibre(s, l, txt, nat, kW, kA, kD, cx, yc, true);
  } else {
    var half = Math.abs(cx - 563) < 30 && /^prelude/.test(E.templateName() || "") ? Math.min(cx - TITRE_PRELUDE.x0, TITRE_PRELUDE.x1 - cx) - 8 : (Number(l.width) || 800) / 2;
    yc = Number(l.y) - (kA - kD) * nat / 2;
    s = auto ? tailleLibre(Math.min(nat, 2 * half / kW), l, txt, nat, kW, kA, kD, cx, yc, false) : nat;
  }
  if (s < TITRE_MIN && auto) {
    s = TITRE_MIN;
    if (!l._sansMessage && !_titreSignale[txt] && E.toast) { _titreSignale[txt] = 1; setTimeout(function () { E.toast("Titre trop long : même à " + TITRE_MIN + " px, il dépasse du bandeau. Raccourcis-le."); }, 0); }
  }
  s = Math.floor(s * 10) / 10;
  var v = Object.create(l);
  v.data = data; v.height = s; v.y = Math.round((yc + (kA - kD) * s / 2) * 10) / 10; v.width = 100000; v.lineSpace = 0; v._titreVue = true;
  return v;
};
// Point 302 : à cette taille, le titre dépasse-t-il de la place que l'ajustement automatique lui donne ?
E.titreDepasse = function (l) {
  var t = Object.create(l); t._autoOff = false; t._tailleForcee = false; t._ajustCadre = true; t._sansMessage = true;
  return Number(E.titreVue(t).height) < Number(l.height) - 0.05;
};
// Point 32 (habillage 2) : bornes gauche / droite du bandeau du titre (mêmes mesures que titreVue) : la zone d'écriture du
// titre sur la carte reste dans ce cadre. Renvoie aussi la taille native (taille maximale du titre).
E.titreZone = function (l) {
  var cx = Number(l.x), nat = Number(l.height) || 46;   // point 158 : la taille du calque, sans retour à _titleH
  if (Math.abs(cx - 413) < 30) return { x0: TITRE_BANDE.x0 + TITRE_BANDE.margeX, x1: TITRE_BANDE.x1 - TITRE_BANDE.margeX, nat: nat, min: TITRE_MIN };
  var half = Math.abs(cx - 563) < 30 && /^prelude/.test(E.templateName() || "") ? Math.min(cx - TITRE_PRELUDE.x0, TITRE_PRELUDE.x1 - cx) - 8 : (Number(l.width) || 800) / 2;
  return { x0: cx - half, x1: cx + half, nat: nat, min: TITRE_MIN };
};
function roles() {
  var r = {};
  ids().forEach(function (id) {
    var l = L(id); if (!l) return;
    if (l.type === "line") { if (!r.line) r.line = id; return; }
    if (cat(l) === "misc" && src(l) === "arrow" && !r.arrow) r.arrow = id;
    if (cat(l) === "misc" && src(l) === "colon" && !r.colon) r.colon = id;
    if (cat(l) === "requisites" && (src(l) === "max_big" || src(l) === "min_medium") && !l._reqLibre) r.reqBox = id;   // point 282 : encadré libre exclu
    if (isFrame(l)) r.frame = id;
    var g = guessRole(l);
    if (g && !r[g]) r[g] = id;
  });
  // Description sans texte par défaut (projet ancien) : le plus long texte Pagella droit de la zone grise.
  if (!r.description) {
    var best = null, top = bodyTop();
    ids().forEach(function (id) {
      var l = L(id);
      if (!l || l.type !== "text" || l.font !== "Pagella" || l.style === "italic" || l.role) return;
      if (l.y < top - 20 || l.y > 1000) return;
      if (!best || String(l.data).length > String(L(best).data).length) best = id;
    });
    if (best) r.description = best;
  }
  return r;
}
E.roles = roles;

// ---------- Noms clairs dans la liste des calques (point 12) ----------
var ROLE_NAMES = { cost: "Coût", title: "Titre", fanmade: "Fan made", description: "Description",
  flavor: "Texte d’ambiance", effect: "Texte d’effet", effect2: "Texte d’effet (2ᵉ)", req: "Texte du prérequis" };
function setName(id, name) {
  var div = $(id); if (!div || !L(id)) return;
  var inp = div.querySelector('input[type=text]'); if (!inp) return;
  inp.value = name; L(id).name = name;
}
function refreshNames() {
  var r = roles();
  Object.keys(ROLE_NAMES).forEach(function (k) { if (r[k]) setName(r[k], ROLE_NAMES[k]); });
  if (r.line) setName(r.line, "Ligne d’ambiance");
  ids().forEach(function (id) {
    var l = L(id); if (!l) return;
    if (l.type === "block") {
      var b = bl(l); if (!b) return;
      var inp = $(id).querySelector('input[type=text]');
      // Noms restés en anglais (créés avant la traduction de la barre) : on reprend le libellé traduit.
      if (inp && b.text && /^(Max Requirement|Min Requirement|No Requirement|VP background|-VP|\/ VP)$/.test(inp.value)) setName(id, b.text);
      if (isFrame(l) && inp && inp.value.indexOf("Cadre") !== 0) setName(id, "Cadre : " + (b.text || src(l)));
    }
  });
}
E.refreshNames = refreshNames;

// ---------- Sélection : tout désélectionner, lasso (points 5 et 21) ----------
function deselectAll() {
  if (typeof removeKeyInputFocus === "function") removeKeyInputFocus();
  var nodes = $("layerlist").children;
  for (var i = 0; i < nodes.length; i++) {
    if (nodes[i].classList.contains("selected")) {
      if (domParams.parentNode === nodes[i]) nodes[i].removeChild(domParams);
      nodes[i].classList.remove("selected");
    }
  }
  selectedLayerId = null;
  groupSelection = [];
  var cbs = document.getElementsByClassName("groupcheck");
  for (var c = 0; c < cbs.length; c++) { cbs[c].checked = false; cbs[c].classList.add("vis-hidden"); }
  var gm = $("groupmode"); if (gm) gm.checked = false;
}
E.deselectAll = deselectAll;
E.selectId = function (id) { selectId(id); };
function selectId(id) {
  var div = $(id); if (!div) return;
  var ins = div.querySelector(".inside"); if (ins && !div.classList.contains("selected")) ins.onclick.call(ins);
}

var lasso = null;
E.startLasso = function (mouse) {
  deselectAll();
  E.zone = null;
  lasso = { x0: mouse.x, y0: mouse.y, x1: mouse.x, y1: mouse.y };
  drawProject();
};
E.lassoActive = function () { return !!lasso; };
E.moveLasso = function (event) {
  if (!lasso) return false;
  var m = getMousePos(event); lasso.x1 = m.x; lasso.y1 = m.y;
  drawProject();
  return true;
};
E.endLasso = function () {
  if (!lasso) return false;
  var r = { x: Math.min(lasso.x0, lasso.x1), y: Math.min(lasso.y0, lasso.y1), w: Math.abs(lasso.x1 - lasso.x0), h: Math.abs(lasso.y1 - lasso.y0) };
  lasso = null;
  // Simple clic dans le vide : la zone cliquée devient la « zone active » (session 4, point 102).
  if (r.w <= 6 && r.h <= 6) { E.zone = zoneAtPoint(r.x, r.y); if (E.hzZoneAt) E.hzZoneAt(r.x, r.y); }
  if (r.w > 6 || r.h > 6) {
    // Comme sur le bureau de Windows : tout ce qui touche le cadre est sélectionné.
    // Ni la Base, ni le cadre de la carte, ni l'illustration, ni les calques verrouillés.
    var hit = ids().filter(function (id) {
      var l = L(id);
      if (!l || l.type === "base" || isFrame(l) || isImage(l) || isGradient(l) || l.locked) return false;
      return inter(rectOf(l), r);
    });
    if (hit.length === 1) selectId(hit[0]);
    else if (hit.length > 1) {
      groupSelection = hit.slice();
      $("groupmode").checked = true;
      var divs = document.getElementsByClassName("divRec");
      for (var i = 0; i < divs.length; i++) {
        var cb = divs[i].querySelector(".groupcheck"); if (!cb) continue;
        cb.classList.remove("vis-hidden");
        cb.checked = hit.indexOf(divs[i].id) >= 0;
      }
    }
  }
  drawProject();
  return true;
};
E.drawLasso = function (ctx) {
  try { drawHover(ctx); E.updateStepper(); } catch (e) { console.warn("[TM]", e); }
  if (!lasso) return;
  var x = Math.min(lasso.x0, lasso.x1), y = Math.min(lasso.y0, lasso.y1), w = Math.abs(lasso.x1 - lasso.x0), h = Math.abs(lasso.y1 - lasso.y0);
  ctx.save();
  ctx.fillStyle = "rgba(68,170,255,0.12)"; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#44aaff"; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.strokeRect(x, y, w, h);
  ctx.restore();
};

// ---------- Zones de la carte ----------
function vpLayer() {
  var best = null;
  ids().forEach(function (id) {
    var l = L(id);
    if (cat(l) === "VPs" && !l._inReq && !l._pvLibre && (src(l) === "blank" || VP_VALUES.indexOf(src(l)) >= 0)) { if (!best || l.width > best.width) best = l; }
  });
  return best;
}
function vpBox() { var v = vpLayer(); return v ? { left: v.x - 12, top: v.y + 15, x: v.x, w: v.width } : null; }
// Zone où vont les icônes et la description (zone grise du bas).
// Point 735 : flèche noire posée par la construction d'une carte entre deux icônes du corps (« acier / titane → 2 M€ ») : _rang, champ facultatif.
// Elle suit sa rangée comme un « / ». Une flèche noire posée à la main reste un dessin libre.
function flecheRang(l) { return !!(l && l._rang && l.type === "block" && cat(l) === "misc" && src(l) === "arrow_black"); }
function bodyZone() {
  var r = roles(), bt = bodyTop();
  var ln = r.line ? L(r.line) : null, fl = r.flavor ? L(r.flavor) : null;
  var lim = ln ? ln.y - 12 : fl ? E.textBounds(fl).y - 10 : 1040;
  return { top: bt + 12, topCenter: bt + 42, bottom: lim, left: SIDE_L, right: SIDE_R, vp: vpBox() };
}
// Point 291 (18 décembre) : icônes posées sur le bord gauche de la carte (logos d'extension) : rien du corps ne doit les
// toucher (boîte de production, icônes, description). Rectangles agrandis de la marge m.
var EDGE_GAP = 10;
function edgeRects(m) {
  if (!vertical()) return [];
  m = m === undefined ? EDGE_GAP : m;
  return ids().map(L).filter(function (l) { return l && l.type === "block" && cat(l) === "icons_extensions" && l.x < SIDE_L + 20 && l.y > 250; })
    .map(function (l) { var w = Number(l.width) || 38, h = Number(l.height) || 38; return { x: l.x - m, y: l.y - m, w: w + 2 * m, h: h + 2 * m }; });
}
// Abscisse minimale d'un élément du corps entre yy et yy + hh (à droite des icônes de bord qui le touchent).
function edgeMinX(yy, hh) {
  var out = -1e9;
  edgeRects().forEach(function (r) { if (yy < r.y + r.h && yy + hh > r.y) out = Math.max(out, r.x + r.w); });
  return out;
}
function topFor(z, x0, x1) { return (x1 > TAB_L && x0 < TAB_R) ? z.topCenter : z.top; }

// Calques qui « occupent » la zone du texte (icônes, boîtes, petits textes) : la description les évite.
function obstacleIds(exclude) {
  var r = roles(), skip = {};
  ["description", "flavor", "line", "fanmade", "cost", "title", "frame"].forEach(function (k) { if (r[k]) skip[r[k]] = 1; });
  (exclude || []).forEach(function (k) { skip[k] = 1; });
  var z = bodyZone();
  return ids().filter(function (id) {
    var l = L(id);
    if (!l || skip[id] || l.type === "base" || isImage(l) || isGradient(l) || l.type === "line" || l._inVP) return false;
    if (isAst(l) && l._ast && astTarget(l) && astTarget(l)._inVP) return false;
    if (l._vpOne) return false;   // icône d'une boîte de production posée dans la pastille PV (point 246)
    var c = cat(l);
    if (c === "templates" || c === "requisites" || c === "icons_extensions" || c === "VPs") return false;
    var rc = rectOf(l); if (!rc || rc.w <= 0) return false;
    if (rc.y + rc.h < z.top - 30 || rc.y > z.bottom + 10) return false;   // hors de la zone du texte
    if (rc.y < 200) return false;                                          // bandeau (badges, prérequis)
    return true;
  });
}
function unionRect(list) {
  var b = null;
  list.forEach(function (id) {
    var r = rectOf(L(id)); if (!r) return;
    if (!b) b = { x: r.x, y: r.y, x1: r.x + r.w, y1: r.y + r.h };
    else { b.x = Math.min(b.x, r.x); b.y = Math.min(b.y, r.y); b.x1 = Math.max(b.x1, r.x + r.w); b.y1 = Math.max(b.y1, r.y + r.h); }
  });
  if (b) { b.w = b.x1 - b.x; b.h = b.y1 - b.y; }
  return b;
}
