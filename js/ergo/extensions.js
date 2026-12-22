"use strict";
// ============================================================
// ICÔNES D'EXTENSION (points 96 à 98, 14 décembre 2026)
// ============================================================
// - Les icônes se rangent en colonne le long du bord gauche (point 112), de bas en haut : première posée,
//   première place ; 3 au plus (la 4e remplace la plus ancienne) ; si on en retire une, les autres se décalent.
// - Clic sur une icône déjà posée : elle est retirée (bascule). « Épique » est à part : centrée en bas, dans la carte.
// - Variantes d'une même extension : une seule à la fois (Prélude 1 / 2, Vénus…, Colonies 1 / 2).
// - Icône automatique pour Vénus, Colonies et Turmoil quand un élément de cette extension est posé (flotteur seul : rien).

var EXT_GROUP = { "2prelude": "prelude", "off_prelude2": "prelude", "5_Venus": "venus", "7_venus 2": "venus", "14_venus3": "venus", "18_violetvenus": "venus",
  "20_turmoil": "turmoil", "16_colony": "colonies", "19_colony2": "colonies", "6_violette": "violet", "15_violet2": "violet", "9_moon": "moon", "off_themoon": "moon",
  "17_ares ": "ares", "off_ares": "ares" };
var EXT_DEFAULT = { venus: "5_Venus", colonies: "16_colony", turmoil: "20_turmoil" };   // point 114 : le T vert n'est pas Turmoil
var EXT_MAX = 3, EXT_SIZE = 38, EXT_STEP = 44, EXT_STEP_HZ = 41;
// Correctif habillage 10 (20 décembre, PR 81 puis retour de Julien) : sur les cartes VERTICALES, icônes à leur taille
// d'origine (38) mais décalées vers l'intérieur : leur bord gauche s'aligne sur le bord gauche du badge du coût (M€, x 58,7
// à 60,1 selon le modèle), règle de Julien. Elles restent à cheval sur le liseré, sans être centrées dessus.
// (La PR 81 les avait réduites à 27 : trop petit.) Les Préludes et corporations ne changent pas.
var EXT_SIZE_V = 38, EXT_X_V = 60.2, EXT_STEP_V = 44;
function extSize() { return vertical() ? EXT_SIZE_V : EXT_SIZE; }
var EXT_EPIC = "21_epic";

function isExtL(l) { return !!(l && l.type === "block" && cat(l) === "icons_extensions"); }
function extIcons() {
  return ids().map(L).filter(function (l) { return isExtL(l) && src(l) !== EXT_EPIC; })
    .sort(function (a, b) { return (a._extOrd || 0) - (b._extOrd || 0); });
}
// Point 112 (14 décembre) : emplacements en COLONNE le long du bord gauche de la carte (à cheval sur le liseré),
// la première icône en bas, les suivantes au-dessus.
// Point 131 (14 décembre) : Préludes et corporations : pile verticale collée au bord gauche, dans le coin bas-gauche,
// juste au-dessus de la courbe du cadre, un peu sur le liseré gris (la courbe commence plus haut sur un Prélude).
function extSlot(k) {
  if (vertical()) return { x: EXT_X_V, y: 930 - k * EXT_STEP_V };
  // Point 139 : X = 64 pour toutes les icônes de la pile (juste à l'intérieur du cadre, plus de débordement à gauche).
  if (hzFam() === "prelude") return { x: 64, y: 642 - k * EXT_STEP_HZ };
  return { x: 64, y: 652 - k * EXT_STEP_HZ };
}
// Point 115 : « Épique » plus bas (sur le bord du bas), pour ne plus toucher le texte d'ambiance.
// Point 132 : 6 px plus haut sur les cartes verticales ; X 545, Y 725 sur les Préludes et les corporations.
function extEpicPos() { return vertical() ? { x: 413 - 20, y: 1040 } : { x: 545, y: 725 }; }
// Aimant coupé (point 259) : les icônes déjà posées ne bougent pas ; la nouvelle prend la première place libre de la pile.
function extSeule(l) {
  var t = extSize(), k = 0, pris = extIcons().filter(function (o) { return o !== l; });
  function libre(s) { return !pris.some(function (o) { return Math.abs(o.x - s.x) < t / 2 && Math.abs(o.y - s.y) < t / 2; }); }
  while (k < EXT_MAX && !libre(extSlot(k))) k++;
  var s = extSlot(k); l.x = s.x; l.y = s.y; l.width = t; l.height = t; l.lockedRatio = true;
}
function extLayout(nouvelle) {
  if (magnetOff()) { if (nouvelle && !nouvelle._extFree) extSeule(nouvelle); return; }
  var k = 0;
  extIcons().forEach(function (l) {
    if (l._extFree) return;
    var s = extSlot(k++), t = extSize(); l.x = s.x; l.y = s.y; l.width = t; l.height = t; l.lockedRatio = true;
  });
  if (!vertical() && E.hzFlavorFit) E.hzFlavorFit();   // point 131 : le texte d'ambiance laisse la place aux icônes
  if (vertical() && !E.quiet && !magnetOff() && typeof avoidEdges === "function" && avoidEdges() && roles().description) E.autoDescription(null, true);   // point 291
}
E.extLayout = extLayout;
// Point 236 : deux logos de la même extension (Prélude 1 et 2, Colonies 1 et 2…) : un seul à la fois.
E.extMemeExtension = function (a, b) { return a === b || !!(EXT_GROUP[a] && EXT_GROUP[a] === EXT_GROUP[b]); };
var _extOrdN = 0;
function extNextOrd() { extIcons().forEach(function (l) { _extOrdN = Math.max(_extOrdN, l._extOrd || 0); }); return ++_extOrdN; }
// Règles communes à un clic et à un dépôt : variantes exclusives, 3 au plus (la plus ancienne part).
function extRules(id, layer) {
  var s = src(layer), g = EXT_GROUP[s];
  extIcons().forEach(function (o) {
    if (o === layer) return;
    if (src(o) === s || (g && EXT_GROUP[src(o)] === g)) removeLayer(idOf(o));
  });
  var others = extIcons().filter(function (o) { return o !== layer; });
  while (others.length >= EXT_MAX) removeLayer(idOf(others.shift()));
  layer._extOrd = extNextOrd();
}
// Clic dans la barre de gauche (ou dépôt depuis elle).
E.extAfterAdd = function (id, layer, b) {
  var s = b.src;
  if (s === EXT_EPIC) {
    var old = ids().map(L).filter(function (o) { return isExtL(o) && o !== layer && src(o) === EXT_EPIC; });
    if (old.length && !E.dropping) { old.forEach(function (o) { removeLayer(idOf(o)); }); removeLayer(id); return; }
    old.forEach(function (o) { removeLayer(idOf(o)); });
    if (!E.dropping) { var p = extEpicPos(); layer.x = p.x; layer.y = p.y; layer.width = 40; layer.height = 40; layer.lockedRatio = true; }
    return;
  }
  // Bascule : la même icône déjà posée est retirée (point 97 b).
  if (!E.dropping && extIcons().some(function (o) { return o !== layer && src(o) === s; })) {
    extIcons().forEach(function (o) { if (o !== layer && src(o) === s) removeLayer(idOf(o)); });
    removeLayer(id); extLayout(); return;
  }
  extRules(id, layer);
  if (E.dropping) layer._extFree = true;
  extLayout(layer);
};
// Icône déplacée à la main : elle reste où on la lâche.
E.extAfterMove = function (id) { var l = L(id); if (isExtL(l) && src(l) !== EXT_EPIC) { l._extFree = true; extLayout(); return true; } return false; };

// ---------- Icône automatique (point 98) ----------
function extTriggers() {
  var t = { venus: [], colonies: [], turmoil: [] };
  ids().forEach(function (id) {
    var l = L(id); if (!l || l.type !== "block") return;
    var c = cat(l), s = src(l), f = blockList[l.iNum] && blockList[l.iNum].folder;
    if ((c === "tags" && s === "venus") || (c === "globalparameters" && s === "venus") || (l._sm && (l._sm.sub === "venus" || l._sm.sub2 === "venus"))) t.venus.push(id);
    else if (c === "tiles" && f === "colonies") t.colonies.push(id);
    else if (c === "parties" || (c === "misc" && f === "turmoil")) t.turmoil.push(id);
  });
  return t;
}
// Une icône retirée à la main ne revient qu'avec un NOUVEL élément de son extension : extAuto ne réagit qu'aux éléments
// qu'il n'a pas encore vus (_extMem).
function extPut(key) {
  var n = Catalogue.numero("icons_extensions/" + key); if (n < 0) return null;
  var bl = blockList[n];
  var t = extSize(), layer = { type: "block", name: "", iNum: n, x: 0, y: 0, width: t, height: t, params: "allimages", lockedRatio: true };
  var nl = addLayer(bl.text, layer), nid = lastLayerIdCore();
  extRules(nid, nl); nl._extAuto = true;
  return nl;
}
// Point 44 (habillage 4) : icône d'extension reconnue à l'import d'une image : posée comme un clic (variantes exclusives,
// 3 au plus), à l'emplacement des règles du site (pas à la position dessinée sur l'image d'origine).
E.extPoser = function (key) { var nl = extPut(key); if (nl) { delete nl._extAuto; extLayout(nl); } return nl; };
// Emplacement de la k-ième icône d'extension en plus de celles déjà posées (icône inconnue découpée, rangée comme les autres).
E.extSlotSuivant = function (k) { var n = extIcons().filter(function (l) { return !l._extFree; }).length; var s = extSlot(n + (k || 0)), t = extSize(); return { x: s.x, y: s.y, w: t, h: t }; };
// Carte rouverte (RAW, sauvegarde, modèle) : sur une carte verticale, chaque icône d'extension rangée à une place de la
// pile d'avant (x 54, y 930 / 886 / 842, taille 38) ou de la PR 81 (x 60,2, y 936 / 903 / 870, taille 27) prend la place
// correspondante de la pile actuelle, à la taille 38. Une icône de taille 27 posée ailleurs (rétrécie par la PR 81)
// reprend la taille 38 autour de son centre. Le reste ne bouge pas ; le format du RAW ne change pas.
E.extTailleActuelle = function () {
  if (!vertical()) return false;
  var ch = false;
  extIcons().forEach(function (l) {
    var x = Number(l.x), y = Number(l.y), w = Math.round(Number(l.width)), h = Math.round(Number(l.height)), k = -1;
    if (w === 38 && h === 38 && Math.round(x) === 54) k = (930 - Math.round(y)) / 44;
    else if (w === 27 && h === 27 && Math.abs(x - 60.2) < 0.6) k = (936 - Math.round(y)) / 33;
    if (k >= 0 && k < EXT_MAX && k === Math.floor(k)) {
      var s = extSlot(k);
      if (x !== s.x || y !== s.y || w !== EXT_SIZE_V) { l.x = s.x; l.y = s.y; l.width = l.height = EXT_SIZE_V; l.lockedRatio = true; ch = true; }
    } else if (w === 27 && h === 27) {
      var r = EXT_SIZE_V / 27, lw = Number(l.width), lh = Number(l.height);
      l.x = x - lw * (r - 1) / 2; l.y = y - lh * (r - 1) / 2; l.width = lw * r; l.height = lh * r; ch = true;
    }
  });
  return ch;
};
var _extBusy = false, _extMem = { base: null, seen: null };   // éléments déjà vus (en mémoire, pas dans le projet)
// Appelé juste avant chaque photo de l'historique : ajoute ou retire l'icône d'extension automatique.
E.extAuto = function () {
  if (_extBusy || E.quiet || (typeof reloading !== "undefined" && reloading)) return false;
  var base = window.aLayers && aLayers.dragdropdiv0; if (!base || Object.keys(aLayers).length < 2) return false;
  _extBusy = true;
  try {
    var t = extTriggers(), seen = _extMem.base === base ? _extMem.seen : null, ch = false;
    if (!seen) { _extMem.base = base; _extMem.seen = t; return false; }   // carte ouverte ou annulée : rien n'est ajouté
    if (magnetOff()) { _extMem.seen = t; return false; }   // point 259 : aimant coupé, aucune icône posée toute seule
    ["venus", "colonies", "turmoil"].forEach(function (g) {
      var fresh = t[g].filter(function (u) { return (seen[g] || []).indexOf(u) < 0; });
      var mine = extIcons().filter(function (o) { return EXT_GROUP[src(o)] === g; });
      if (fresh.length && !mine.length) {
        if (extPut(EXT_DEFAULT[g])) {
          ch = true;
          // Audit F10 : la première fois, un message dit d'où vient la petite icône posée toute seule.
          if (!lsGet("tm_ext_auto_vu", "")) { lsSet("tm_ext_auto_vu", "1"); setTimeout(function () { toast("Icône d’extension " + ({ venus: "Vénus", colonies: "Colonies", turmoil: "Turmoil" })[g] + " posée toute seule en bas à gauche (un élément de cette extension est sur la carte). Elle s’enlève avec Suppr."); }, 0); }
        }
      }
      else if (!t[g].length) mine.forEach(function (o) { if (o._extAuto) { removeLayer(idOf(o)); ch = true; } });
    });
    _extMem.seen = t;
    if (ch) extLayout();
    return ch;
  } catch (e) { return false; } finally { _extBusy = false; }
};
