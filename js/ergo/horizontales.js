"use strict";
// ============================================================
// CARTES HORIZONTALES : PRÉLUDE ET CORPORATION (lot B, points 60 à 62, 13 décembre 2026)
// ============================================================
// Une carte horizontale a des ZONES :
//  - la zone du bas d'un Prélude (effet immédiat) ou la zone de DÉPART d'une corporation (à gauche, sous le logo) ;
//  - un ou deux cadres « Boîte effet » (calque type "effect", titre EFFET ou ACTION dessiné par le cadre lui-même).
// Chaque icône appartient à une zone (l._hz = "body" ou l'identifiant du cadre) ; dans sa zone, elle a un rang (l._hzo)
// et, dans un cadre, une rangée (l._hzRow = { a: identifiant de la flèche ou des deux-points, s: "L" | "R" }).
// La mise en page range chaque zone : icônes à leur taille native en rangées centrées, texte en 27 dessous ; elles ne
// rapetissent que si la place manque (règle de Julien). Une icône lâchée hors de toute zone reste où on la lâche.
// La description automatique, l'équilibrage et « Harmoniser » lisent les mêmes zones.

var HZ_LOGO = { x0: 110, y0: 126, x1: 560, y1: 318 };          // place du logo d'une corporation (haut gauche)
var HZ_BG = { x0: 86, y0: 96, x1: 1042, y1: 742 };              // fond d'une corporation (sous le cadre)
var HZ_BG_ALPHA = 30;                                           // point 94 (14 décembre) : fond à 30 % par défaut
var HZ_DEFAULTS = { corporation: 1, corporation_action: 2, corporation_double: 3 };
var HZ_HOLDER_X = [969, 898, 794, 678];                         // support des badges : 0, 1, 2 ou 3 badges
var HZ_GAP = 12, HZ_LINE_GAP = 10, HZ_TEXT_GAP = 12;
var HZ_USES = 8;                                                 // utilisations conseillées d'un effet ou d'une action joué en 1re génération

function hzFam(t) { t = t || E.templateName(); return /^prelude/.test(t) ? "prelude" : /^corporation/.test(t) ? "corporation" : null; }
function isPanel(l) { return !!(l && l.type === "effect"); }
function hzPanels() { return ids().map(L).filter(isPanel).sort(function (a, b) { return (a.x - b.x) || (a.y - b.y); }); }
function panelByUid(u) { return hzPanels().filter(function (p) { return p._uid === u; })[0] || null; }
function panelAt(x, y) { var out = null; hzPanels().forEach(function (p) { if (x >= p.x && x <= p.x + p.width && y >= p.y && y <= p.y + p.height) out = p; }); return out; }
function panelInner(p) {
  var top = p.titre ? EFFECT_HEAD_PAD + EFFECT_HEAD_H + 10 : 14;
  return { x0: p.x + 14, x1: p.x + p.width - 14, y0: p.y + top, y1: p.y + p.height - 12 };
}
function isAnchorL(l) { return !!(l && l.type === "block" && cat(l) === "misc" && (src(l) === "arrow" || src(l) === "colon" || src(l) === "equals")); }
function hzLogo() { return ids().map(L).filter(function (l) { return isImage(l) && l._hzLogo; })[0] || null; }
function hzBgLayer() { return ids().map(L).filter(function (l) { return isImage(l) && l._hzBg; })[0] || null; }
function hzHolder() { return ids().map(L).filter(function (l) { return cat(l) === "misc" && src(l) === "corp_tag_holder"; })[0] || null; }
function hzFlavorTop() {
  var r = roles(), fl = r.flavor ? L(r.flavor) : null;
  return fl && String(fl.data || "").trim() ? E.textBounds(fl).y - 10 : null;
}
// Zone du bas (Prélude) ou de départ (corporation).
function hzBodyRect() {
  var ft = hzFlavorTop();
  if (hzFam() === "prelude") return { x0: 112, x1: 1014, y0: 520, y1: Math.min(ft || 724, 724) };
  var x1 = 1022;
  hzPanels().forEach(function (p) { if (p.x > 380) x1 = Math.min(x1, p.x - 26); });
  var lg = hzLogo(), y0 = lg ? lg.y + lg.height + 14 : 300;
  return { x0: 104, x1: Math.max(320, x1), y0: Math.max(200, Math.min(y0, 420)), y1: Math.min(ft || 704, 704) };
}
function hzZoneRect(zid) { if (zid === "body") return hzBodyRect(); var p = panelByUid(zid); return p ? panelInner(p) : null; }

// ---------- Éléments rangés dans les zones ----------
function hzItem(l) {
  if (!l || l.type === "text" || l.type === "line" || l.type === "base" || isImage(l) || isPanel(l)) return false;
  if (l._inVP || l._inReq || (l._sm && l._sm.g) || isAst(l) || l._hzFree) return false;
  if (l.type === "production") return true;
  if (l.type !== "block") return false;
  var c = cat(l), s = src(l);
  if (c === "templates" || c === "VPs" || c === "requisites" || c === "icons_extensions" || isGradient(l)) return false;
  if (c === "misc" && (s === "effect" || s === "corp_tag_holder")) return false;
  if (c === "tags" && !l._hz && inTagZone(l.x + l.width / 2, l.y + l.height / 2)) return false;
  return true;
}
function hzZoneOf(l) {
  if (l._hz === "body") return "body";
  if (l._hz && panelByUid(l._hz)) return l._hz;
  var r = rectOf(l), p = panelAt(r.x + r.w / 2, r.y + r.h / 2);
  return p ? uidOf(p) : "body";
}
function hzItemsOf(zid) {
  return ids().map(L).filter(function (l) { return hzItem(l) && hzZoneOf(l) === zid; })
    .sort(function (a, b) { return ((a._hzo || 0) - (b._hzo || 0)) || (a.y - b.y) || (a.x - b.x); });
}
// Rang de lecture (rangées de haut en bas, puis de gauche à droite) : sert après un glisser ou un import.
function hzRenumber(zid) {
  var its = ids().map(L).filter(function (l) { return hzItem(l) && hzZoneOf(l) === zid; });
  its.sort(function (a, b) {
    var ca = a.y + (Number(a.height) || 0) / 2, cb = b.y + (Number(b.height) || 0) / 2;
    return Math.abs(ca - cb) > 40 ? ca - cb : (a.x + a.width / 2) - (b.x + b.width / 2);
  });
  its.forEach(function (l, i) { l._hzo = (i + 1) * 10; });
}
function hzNextOrder(zid, after) {
  var its = hzItemsOf(zid);
  if (after && its.indexOf(after) >= 0) {
    var k = its.indexOf(after), o = after._hzo || 0, nx = its[k + 1];
    return nx ? (o + (nx._hzo || o + 10)) / 2 : o + 10;
  }
  var m = 0; its.forEach(function (l) { m = Math.max(m, l._hzo || 0); }); return m + 10;
}
// Rangées d'un cadre : une par flèche / deux-points (gauche, symbole, droite).
function panelLines(items) {
  var anchors = items.filter(isAnchorL);
  if (!anchors.length) return [items];
  var lines = anchors.map(function (a) { uidOf(a); return { a: a, L: [], R: [] }; });
  items.forEach(function (l) {
    if (isAnchorL(l)) return;
    var ln = null, side = "R";
    if (l._hzRow) { ln = lines.filter(function (x) { return x.a._uid === l._hzRow.a; })[0] || null; side = l._hzRow.s === "L" ? "L" : "R"; }
    if (!ln) {
      var prev = null; anchors.forEach(function (a) { if ((a._hzo || 0) < (l._hzo || 0)) prev = a; });
      ln = prev ? lines[anchors.indexOf(prev)] : lines[0]; side = prev ? "R" : "L";
    }
    (side === "L" ? ln.L : ln.R).push(l);
  });
  return lines.map(function (x) { return x.L.concat([x.a], x.R); });
}
// Lecture des cadres pour la description et l'équilibrage (même forme que les rangées du haut des cartes bleues).
function hzRows() {
  var rows = [];
  hzPanels().forEach(function (p) {
    var its = hzItemsOf(uidOf(p)); if (!its.length) return;
    var kind = p.titre === "ACTION" ? "action" : "effect";
    if (!its.some(isAnchorL)) { rows.push({ a: p, kind: kind, left: [], right: its.slice(), panel: p }); return; }
    panelLines(its).forEach(function (line) {
      var a = line.filter(isAnchorL)[0], k = line.indexOf(a);
      rows.push({ a: a, kind: src(a) === "arrow" ? "action" : src(a) === "equals" ? "equals" : "effect", left: line.slice(0, k), right: line.slice(k + 1), panel: p });
    });
  });
  return rows;
}
E.hzRows = hzRows;

// ---------- Tailles natives ----------
function hzNative(l, f) {
  if (l.type === "production") { arrangeProd(l); return; }
  if (l.type !== "block") return;
  if (!l._defW || !l._defH) {
    var o = cat(l) === "tags" ? { w: TAG_SMALL, h: TAG_SMALL } : officialSize(l);
    if (isOrL(l)) o = { w: Math.round(41 * 61 / 38), h: 41 };
    else if (isBarG(l)) o = { w: Math.round(BODY_H * SLASH_AR), h: BODY_H };
    if (o) { l._defW = o.w; l._defH = o.h; } else { l._defW = l.width; l._defH = l.height; }
  }
  l.height = Math.max(8, Math.round(l._defH * f));
  if (canSmart(l)) { ensureSm(l); l.width = smartWidth(l); } else l.width = Math.max(4, Math.round(l._defW * f));
}
function gapBetweenHz(a, b) { return isBarG(a) || isBarG(b) ? 4 : (isAnchorL(a) || isAnchorL(b)) ? 10 : HZ_GAP; }
// Rangées d'icônes qui tiennent dans la largeur W (une ligne de cadre peut passer à la ligne si elle est trop longue).
function hzWrap(lines, W) {
  var out = [];
  lines.forEach(function (line) {
    var cur = [], w = 0;
    line.forEach(function (l) {
      var g = cur.length ? gapBetweenHz(cur[cur.length - 1], l) : 0;
      if (cur.length && w + g + l.width > W) { out.push(cur); cur = []; w = 0; g = 0; }
      cur.push(l); w += g + l.width;
    });
    if (cur.length) out.push(cur);
  });
  return out;
}
function lineW(line) { var w = 0; line.forEach(function (l, i) { w += l.width + (i ? gapBetweenHz(line[i - 1], l) : 0); }); return w; }
function lineH(line) { var h = 0; line.forEach(function (l) { h = Math.max(h, l.height); }); return h; }
function moveItem(l, x, y) {
  var dx = Math.round(x) - l.x, dy = Math.round(y) - l.y;
  l.x = Math.round(x); l.y = Math.round(y); l._auto = false;
  if (l.type === "production") { arrangeProd(l); return; }
  if (dx || dy) astsOf(l).forEach(function (a) { a.x += dx; a.y += dy; });
}
function textOfZone(zid) {
  if (zid === "body") { var r = roles(); return r.description ? L(r.description) : null; }
  return ids().map(L).filter(function (t) { return t && t.type === "text" && t._hzP === zid; })[0] || null;
}
function textShown(t) { return !!(t && String(t.data || "").trim()); }
// Range une zone : icônes en rangées centrées, texte dessous ; rapetisse d'abord les icônes, puis le texte, si besoin.
var HZ_STEPS = [[1, 27], [0.9, 27], [0.8, 27], [0.8, 25], [0.8, 23], [0.7, 23], [0.7, 21], [0.6, 20]];
// Point 120 : variantes de disposition proposées par « Harmoniser » (mêmes règles : icônes à leur taille native,
// texte en 27, réduits seulement si la place manque). Chaque clic sur « Harmoniser » passe à la suivante.
var HZ_MODES = [null,
  { n: "équilibrée (icônes au-dessus du texte)" },
  { n: "texte au-dessus des icônes", textFirst: true },
  { n: "icônes à gauche, texte à droite", side: true },
  { n: "étalée (icônes en haut, texte en bas)", spread: true }];
var HZ_MODE_N = HZ_MODES.length - 1;
function hzModeIndex() { var b = aLayers.dragdropdiv0; return b && b._hzMode >= 1 && b._hzMode <= HZ_MODE_N ? b._hzMode : 1; }
function hzMode() { return HZ_MODES[hzModeIndex()]; }
E.hzModeIndex = hzModeIndex; E.hzModeCount = HZ_MODE_N; E.hzModeName = function () { return hzMode().n; };
var HZ_SIDE_GAP = 24;
function hzLayoutZone(zid) {
  var rect = hzZoneRect(zid); if (!rect) return;
  // Points 100 et 102 (14 décembre) : un élément (M€ de départ, boîte de production…) ou le texte déplacé à la main dans
  // la zone du bas reste là où on l'a lâché (_hzPin), comme sur une carte normale ; seuls les autres sont rangés.
  // « Harmoniser » remet tout en place.
  var all = hzItemsOf(zid), items = all.filter(function (l) { return !l._hzPin; }), pins = all.filter(function (l) { return l._hzPin; });
  var t = textOfZone(zid);
  if (t && (t._frame || t._hzPin)) t = null;   // encadré réglé ou texte déplacé à la main : le texte reste où il est
  var W = rect.x1 - rect.x0, H = rect.y1 - rect.y0, isPan = zid !== "body";
  var base = isPan ? panelLines(items) : [items];
  var mode = hzMode();
  // Côte à côte seulement s'il y a des icônes ET un texte, et assez de largeur.
  var side = !!(mode.side && items.length && textShown(t) && W >= 300);
  var Wi = side ? Math.round((W - HZ_SIDE_GAP) * 0.45) : W, Wt = side ? W - Wi - HZ_SIDE_GAP : W;
  var pick = null;
  // Point 118 : la « Tolérance d'évitement » du texte règle l'écart entre les icônes et le texte (et autour des icônes
  // déplacées à la main) : − le texte s'approche, + il s'éloigne.
  var tev = t ? evitOf(t) : null, tGap = Math.max(0, HZ_TEXT_GAP + (tev === null ? 0 : tev - EVIT_DEF));
  for (var i = 0; i < HZ_STEPS.length; i++) {
    var f = HZ_STEPS[i][0], th = HZ_STEPS[i][1];
    items.forEach(function (l) { hzNative(l, f); });
    var lines = hzWrap(base, Wi), ih = 0;
    lines.forEach(function (ln, k) { ih += lineH(ln) + (k ? HZ_LINE_GAP : 0); });
    var tH = 0;
    if (textShown(t)) { t.height = th; t.width = Wt; t.justify = alignFor(t); tH = E.textBounds(t).h; }
    var total = side ? Math.max(ih, tH) : ih + (ih && tH ? tGap : 0) + tH;
    pick = { f: f, th: th, lines: lines, ih: ih, tH: tH, total: total };
    if (total <= H) break;
  }
  // Prélude et cadres : bloc centré en hauteur ; départ d'une corporation : en haut de sa zone.
  var top = rect.y0 + (zid === "body" && hzFam() === "corporation" ? 0 : Math.max(0, (H - pick.total) / 2));
  var spread = !!(mode.spread && pick.ih && textShown(t) && pick.total < H);
  if (spread) top = rect.y0;
  var textFirst = !!(mode.textFirst && pick.ih && textShown(t));
  function placeIcons(y0, x0, w) {
    var y = y0;
    pick.lines.forEach(function (ln, k) {
      if (k) y += HZ_LINE_GAP;
      var lw = lineW(ln), lh = lineH(ln), x = x0 + (w - lw) / 2;
      ln.forEach(function (l, j) {
        if (j) x += gapBetweenHz(ln[j - 1], l);
        moveItem(l, x, y + (lh - l.height) / 2);
        x += l.width;
      });
      y += lh;
    });
    return y;
  }
  if (side) {
    placeIcons(top + (pick.total - pick.ih) / 2, rect.x0, Wi);
    t.height = pick.th; delete t._flow;
    putDesc(t, rect.x0 + Wi + HZ_SIDE_GAP, rect.x1, top + (pick.total - pick.tH) / 2);
    return;
  }
  if (textFirst) {
    t.height = pick.th; delete t._flow;
    var tb = putDesc(t, rect.x0, rect.x1, top);
    placeIcons(tb + tGap, rect.x0, W);
    return;
  }
  var y = placeIcons(top, rect.x0, W);
  if (textShown(t)) {
    t.height = pick.th; delete t._flow;
    var ty = pick.ih ? y + tGap : top;
    if (spread) ty = Math.max(ty, rect.y1 - pick.tH - 8);
    // Le texte passe sous les éléments déplacés à la main qui sont au-dessus de lui.
    pins.forEach(function (l) { var r = rectOf(l); if (r && r.y < ty + 20) ty = Math.max(ty, r.y + r.h + tGap); });
    putDesc(t, rect.x0, rect.x1, ty);
  }
}
// Anciennes corporations : bandeau « Effect (bg) » et texte anglais « E F F E C T » à part -> le cadre porte son titre français.
function hzMigrate() {
  ids().forEach(function (id) {
    var t = L(id); if (!t || t.type !== "text" || String(t.data || "").replace(/\s/g, "") !== "EFFECT") return;
    var b = E.textBounds(t), p = panelAt(b.x + b.w / 2, b.y + b.h / 2) || panelAt(b.x + b.w / 2, b.y + b.h + 20);
    if (!p) return;
    p.titre = "EFFET"; removeLayer(id);
    ids().forEach(function (k) { var o = L(k); if (o && cat(o) === "misc" && src(o) === "effect" && o.y >= p.y - 20 && o.y <= p.y + 60 && o.x >= p.x - 40 && o.x <= p.x + p.width) removeLayer(k); });
  });
}
// Point 83 (14 décembre) : texte d'ambiance d'un Prélude ou d'une corporation : toute la largeur utile, la dernière ligne
// reste en bas ; s'il y a plusieurs lignes, le bloc remonte, puis l'interligne, puis la taille diminuent pour tenir.
var HZ_FL_BOTTOM = 723, HZ_FL_X0 = 100, HZ_FL_X1 = 1026;   // bords de la zone grise
// Point 117 : sur une ANCIENNE corporation, la mention FAN MADE est en bas à gauche : le texte d'ambiance commence après elle.
// Point 130 : FAN MADE est désormais en haut au milieu, sous le bandeau CORPORATION : toute la largeur est libre.
var HZ_FL_X0_CORP = 272;
function hzFlX0() {
  var x0 = HZ_FL_X0;
  if (hzFam() === "corporation") { var fm = roles().fanmade ? L(roles().fanmade) : null; if (fm && fm.y > 600 && fm.x < 400) x0 = HZ_FL_X0_CORP; }
  // Point 131 : les icônes d'extension rangées en bas à gauche ne sont jamais recouvertes par le texte d'ambiance.
  if (typeof extIcons === "function" && extIcons().some(function (l) { return !l._extFree; })) x0 = Math.max(x0, 126);
  return x0;
}
function hzFlavorFit() {
  if (vertical() || !hzFam() || magnetOff()) return false;
  var r = roles(), fl = r.flavor ? L(r.flavor) : null; if (!fl) return false;
  var corp = hzFam() === "corporation", top = corp ? 640 : 630;
  // Point 104 (14 décembre) : cadre réglé à la main (rectangle orange pointillé) = limites gauche et droite du texte ;
  // la hauteur reste automatique (le bloc monte selon la place), comme sur les cartes normales.
  if (fl._frame) {
    var fr = E.frameRect(fl), x0 = Math.max(hzFlX0(), fr.x), x1 = Math.min(HZ_FL_X1, fr.x + fr.w);
    if (x1 - x0 >= 120) fl._hzW = { x: Math.round((x0 + x1) / 2), w: Math.round(x1 - x0) };
    delete fl._frame;
  }
  fl.justify = "center";
  // Point 117 : même principe que le Prélude : toute la largeur de la zone grise (après FAN MADE sur une corporation).
  if (fl._hzW) {
    var wx0 = Math.max(hzFlX0(), fl._hzW.x - fl._hzW.w / 2), wx1 = Math.min(HZ_FL_X1, fl._hzW.x + fl._hzW.w / 2);
    fl.width = Math.round(wx1 - wx0); fl.x = Math.round((wx0 + wx1) / 2);
  } else { var cx0 = hzFlX0(), side = corp && cx0 !== HZ_FL_X0; fl.width = HZ_FL_X1 - cx0 - (side ? 0 : 26); fl.x = side ? Math.round((cx0 + HZ_FL_X1) / 2) : 563; }
  if (!fl._hzH0) fl._hzH0 = Math.max(18, Number(fl.height) || FLAVOR_H);
  var h = fl._hzH0, ls = 4, n = 1;
  for (var guard = 0; guard < 40; guard++) {
    fl.height = h; fl.lineSpace = ls; n = countLines(fl);
    if (HZ_FL_BOTTOM - (n - 1) * (h + ls) - h * 0.75 >= top) break;
    if (ls > 0) ls--; else if (h > 18) h--; else break;
  }
  fl.y = Math.round(HZ_FL_BOTTOM - (n - 1) * (h + ls));
  return true;
}
E.hzFlavorFit = hzFlavorFit;
function hzLayoutAll() {
  if (magnetOff() || vertical() || !hzFam()) return;
  hzFlavorFit();
  hzMigrate();
  hzEnsurePanelTexts();
  hzLayoutZone("body");
  hzPanels().forEach(function (p) { hzLayoutZone(uidOf(p)); });
  hzFitTags();
  followAsterisks();
}
E.hzLayoutAll = hzLayoutAll;

// ---------- Textes des cadres ----------
var HZ_PANEL_PLACEHOLDER = { EFFET: "(Texte de l’effet.)", ACTION: "(Texte de l’action.)" };
function hzEnsurePanelTexts() {
  hzPanels().forEach(function (p, i) {
    var u = uidOf(p), t = textOfZone(u);
    if (t || (!p.titre && !hzItemsOf(u).length)) return;
    // Texte d'un cadre d'une ancienne corporation (« E F F E C T » à part) : rien n'est ajouté tant qu'il n'a pas d'icône.
    E.quiet = true;
    var l; try { l = addTextBox(HZ_PANEL_PLACEHOLDER[p.titre] || "(Texte de l’effet.)"); } finally { E.quiet = false; }
    if (!l) return;
    l.font = "Pagella"; l.style = "normal"; l.weight = "normal"; l.height = DESC_H; l.lineSpace = 4; l.color = "#000000"; l.justify = "center";
    l.role = i ? "effect2" : "effect"; l._hzP = u; l._autoText = l.data;
    var pi = panelInner(p); l.x = Math.round((pi.x0 + pi.x1) / 2); l.width = pi.x1 - pi.x0; l.y = Math.round((pi.y0 + pi.y1) / 2);
    setName(idOf(l), "Texte du cadre " + (p.titre === "ACTION" ? "ACTION" : "EFFET"));
  });
  // Un texte dont le cadre a disparu redevient un texte libre.
  ids().map(L).forEach(function (t) { if (t && t.type === "text" && t._hzP && !panelByUid(t._hzP)) delete t._hzP; });
}
function hzPanelTexts() { return hzPanels().map(function (p) { return textOfZone(uidOf(p)); }).filter(Boolean); }
E.hzPanelTexts = hzPanelTexts;

// ---------- Badges et leur support ----------
function hzSlots() {
  var suf = hzFam() === "corporation" ? " (Corp)" : " (Prel)";
  return blockDefaults.tags.filter(function (x) { return x.label && x.label.indexOf(suf) > 0; });
}
function hzTopTags() {
  return ids().map(L).filter(function (l) { return l && cat(l) === "tags" && !l._inReq && !l._inVP && !l._hz && inTagZone(l.x + l.width / 2, l.y + l.height / 2); })
    .sort(function (a, b) { return (b.x + b.width / 2) - (a.x + a.width / 2); });   // point 63 : ordre d'après le centre
}
// Les badges du coin se rangent de droite à gauche ; le support s'allonge avec eux (1, 2 ou 3 badges).
function hzFitTags() {
  var slots = hzSlots(), tg = hzTopTags();
  tg.forEach(function (l, i) { var s = slots[Math.min(i, slots.length - 1)]; if (!s) return; l.x = s.x - (i >= slots.length ? (i - slots.length + 1) * 115 : 0); l.y = s.y; l.width = s.width; l.height = s.height; });
  var h = hzHolder(); if (!h) return;
  var n = Math.min(3, tg.length), sy = slots[0] ? slots[0].y : 90;
  h.x = HZ_HOLDER_X[n]; h.y = sy + 13; h.height = 89; h.width = 1130 - h.x; h.lockedRatio = false;
  // Toujours sous le cadre de la carte (le bout droit passe dessous).
  var fr = ids().filter(function (id) { return isFrame(L(id)); })[0], hd = $(idOf(h)), fd = fr ? $(fr) : null;
  if (hd && fd && Array.prototype.indexOf.call(hd.parentNode.children, hd) > Array.prototype.indexOf.call(fd.parentNode.children, fd)) fd.parentNode.insertBefore(hd, fd);
}
E.hzFitTags = hzFitTags;
// Point 63 : badge lâché dans le coin : il prend la place visée (gauche, droite ou entre deux badges), les autres se décalent.
function hzTagTo(l, cx) {
  delete l._hz; delete l._hzFree; l.width = 110; l.height = 110; l.x = Math.round(cx - 55); l.y = (hzSlots()[0] || { y: 90 }).y;
  hzFitTags();
}

// ---------- Images par défaut d'une corporation (fond à 30 % et logo) ----------
function hzAddImage(url, name, rect, mode, under, cb, next) {
  var img = new Image(), seq = E._startSeq;
  E.hzPending = (E.hzPending || 0) + 1;   // images par défaut en cours de chargement (les tests attendent qu'elles soient posées)
  img.onload = function () {
    E.hzPending = Math.max(0, E.hzPending - 1);
    if (seq !== E._startSeq) return;   // la carte a changé pendant le chargement : l'image n'est pas pour la nouvelle carte
    try { addIt(); } finally { if (next) next(); }
  };
  function addIt() {
    var iw = img.naturalWidth, ih = img.naturalHeight, w = rect.x1 - rect.x0, h = rect.y1 - rect.y0;
    var layer = { type: "webFile", iNum: userImageList.length, alpha: 100, sx: 0, sy: 0, swidth: iw, sheight: ih, filename: url, params: "allimages clipimages" };
    if (mode === "cover") {
      var r = Math.max(w / iw, h / ih), sw = w / r, sh = h / r;
      layer.x = rect.x0; layer.y = rect.y0; layer.width = w; layer.height = h;
      layer.sx = Math.round((iw - sw) / 2); layer.sy = Math.round((ih - sh) / 2); layer.swidth = Math.round(sw); layer.sheight = Math.round(sh);
    } else {
      var k = Math.min(w / iw, h / ih), dw = Math.round(iw * k), dh = Math.round(ih * k);
      layer.x = Math.round(rect.x0 + (w - dw) / 2); layer.y = Math.round(rect.y0 + (h - dh) / 2); layer.width = dw; layer.height = dh;
    }
    userImageList.push(img);
    if (under) layer.locked = true;   // point 103 (14 décembre) : le fond d'une corporation arrive verrouillé
    var was = E.quiet; E.quiet = true;
    try { addLayer(name, layer); } finally { E.quiet = was; }
    var id = idOf(layer), div = $(id), list = $("layerlist");
    if (under && div && list) {
      var base = $("dragdropdiv0"), after = base ? base.nextSibling : list.firstChild;
      list.insertBefore(div, after);
    }
    if (cb) cb(layer);
    drawProject();
  }
  img.onerror = function () { E.hzPending = Math.max(0, E.hzPending - 1); console.warn("Image par défaut introuvable :", url); if (next && seq === E._startSeq) next(); };
  img.src = url;
}
// Point 90 : icône M€ de départ d'une corporation (zone de départ, M€ positifs) ; « Auto » règle son montant.
function hzStartMC() {
  return ids().map(L).filter(function (l) { return l && l.type === "block" && canSmart(l) && src(l) === "megacredit" && hzItem(l) && hzZoneOf(l) === "body" && !(l._sm && (l._sm.neg || l._sm.x)); })[0] || null;
}
E.corpStartId = function () { var l = hzStartMC(); return l ? idOf(l) : null; };
E.setStartMC = function (n) {
  var l = hzStartMC(); if (!l) return false;
  ensureSm(l); n = Math.max(1, Math.min(199, Math.round(n)));
  if ((l._sm.n || 1) === n) return false;
  l._sm.n = n; reflow(l); hzRefresh(); return true;
};
function hzAddStartMC() {
  var i = Catalogue.numero("misc/megacredit"); if (i < 0 || hzStartMC()) return;
  deselectAll(); var z0 = E.hzZone; E.hzZone = "body";
  try { addBlock(i); } finally { E.hzZone = z0; }
  deselectAll();
}
function hzAddDefaults(name) {
  var n = HZ_DEFAULTS[name]; if (!n) return;
  if (!E._noStartMC) hzAddStartMC();
  var tok = E._hzStartTok = (E._hzStartTok || 0) + 1;
  // Le fond puis le logo, toujours dans cet ordre (état de la carte reproductible).
  hzAddImage("custom_assets/corporation/fond-" + n + ".jpg", "Fond de la corporation", HZ_BG, "cover", true, function (l) {
    if (tok !== E._hzStartTok) return;
    l.alpha = HZ_BG_ALPHA; l._hzBg = true;
  }, function () {
    if (tok !== E._hzStartTok) return;
    hzAddImage("custom_assets/corporation/logo-" + n + ".png", "Logo", HZ_LOGO, "contain", false, function (l) {
      if (tok !== E._hzStartTok) return;
      l._hzLogo = true; hzLayoutAll(); try { saveToHistory(); } catch (e) { console.warn("[TM]", e); }
    });
  });
}
// Point 62 : toute nouvelle image de fond d'une corporation arrive à 30 % (on la voit en entier en réglant l'opacité).
E.hzAfterAddImage = function (id) {
  var l = L(id); if (!l || hzFam() !== "corporation") return false;
  var img = userImageList[l.iNum]; if (!img || (img.width < 400 && img.height < 400)) return false;
  hzFitBg(l); return true;
};
function hzFitBg(l) {
  var img = userImageList[l.iNum], iw = img ? (img.naturalWidth || img.width) : l.swidth, ih = img ? (img.naturalHeight || img.height) : l.sheight;
  // Point 129 : l'image reste ENTIÈRE (rien n'est rogné) ; elle couvre la zone, centrée, et le cadre cache ce qui dépasse.
  var R = HZ_BG, w = R.x1 - R.x0, h = R.y1 - R.y0, r = Math.max(w / iw, h / ih), dw = Math.round(iw * r), dh = Math.round(ih * r);
  l.x = Math.round(R.x0 + (w - dw) / 2); l.y = Math.round(R.y0 + (h - dh) / 2); l.width = dw; l.height = dh;
  l.sx = 0; l.sy = 0; l.swidth = iw; l.sheight = ih;
  l.alpha = HZ_BG_ALPHA; l._hzBg = true;
  // L'ancien fond est remplacé (pas empilé).
  ids().forEach(function (id) { var o = L(id); if (o && o !== l && isImage(o) && o._hzBg) removeLayer(id); });
  var div = $(idOf(l)), base = $("dragdropdiv0");
  if (div && base) base.parentNode.insertBefore(div, base.nextSibling);
}
E.hzFitBg = hzFitBg;
E.hzBgLayer = hzBgLayer;

// ---------- Variantes (modèles de la liste « Modèle ») ----------
function hzVariant() {
  var f = hzFam(); if (!f) return null;
  var ts = hzPanels().map(function (p) { return p.titre; });
  var e = ts.indexOf("EFFET") >= 0, a = ts.indexOf("ACTION") >= 0;
  if (f === "prelude") return e && a ? "prelude_double" : e ? "prelude_effet" : a ? "prelude_action" : "prelude";
  return e && a ? "corporation_double" : a ? "corporation_action" : "corporation";
}
E.hzVariant = hzVariant;
// Passe d'une variante à l'autre : les cadres manquants arrivent, ceux en trop partent (leurs icônes vont dans la zone du bas).
E.hzSetVariant = function (name) {
  if (!HZ_PANELS[name] || hzFam(name) !== hzFam()) return false;
  var want = HZ_PANELS[name].map(function (p) { return JSON.parse(JSON.stringify(p)); }), have = hzPanels();
  var keep = [];
  want.forEach(function (w) {
    var p = have.filter(function (h) { return h.titre === w.titre && keep.indexOf(h) < 0; })[0];
    if (!p) {
      E.quiet = true; try { p = addEffectBox(); } finally { E.quiet = false; }
      p.titre = w.titre; setName(idOf(p), "Cadre " + w.titre);
      var fr = ids().filter(function (id) { return isFrame(L(id)); })[0];
      if (fr) moveAbove(idOf(p), fr);
    }
    p.x = w.x; p.y = w.y; p.width = w.width; p.height = w.height; keep.push(p);
  });
  have.forEach(function (p) {
    if (keep.indexOf(p) >= 0) return;
    var u = uidOf(p);
    ids().map(L).forEach(function (l) { if (hzItem(l) && hzZoneOf(l) === u) { l._hz = "body"; delete l._hzRow; l._hzo = hzNextOrder("body"); } });
    var t = textOfZone(u); if (t) removeLayer(idOf(t));
    removeLayer(idOf(p));
  });
  // Corporation : le fond et le logo par défaut suivent la variante (une image choisie par l'auteur reste).
  var n = HZ_DEFAULTS[name], bg = hzBgLayer(), lg = hzLogo();
  if (n && bg && /custom_assets\/corporation\/fond-\d\.jpg$/.test(bg.filename || "")) { removeLayer(idOf(bg)); hzAddImage("custom_assets/corporation/fond-" + n + ".jpg", "Fond de la corporation", HZ_BG, "cover", true, function (l) { l.alpha = HZ_BG_ALPHA; l._hzBg = true; drawProject(); }); }
  if (n && lg && /custom_assets\/corporation\/logo-\d\.png$/.test(lg.filename || "")) { removeLayer(idOf(lg)); hzAddImage("custom_assets/corporation/logo-" + n + ".png", "Logo", HZ_LOGO, "contain", false, function (l) { l._hzLogo = true; hzLayoutAll(); drawProject(); }); }
  currentTemplateName = name;
  applyTemplateLocks(name, true);
  E._explicit++; try { hzRefresh(); } finally { E._explicit--; }
  if (typeof updateTemplateList === "function") updateTemplateList();
  refreshNames(); drawProject(); saveToHistory();
  return true;
};

// ---------- Crochets appelés par le reste du site ----------
E.hzAfterStart = function (name) {
  if (vertical() || !hzFam(name)) return;
  hzPanels().forEach(function (p) { uidOf(p); setName(idOf(p), "Cadre " + (p.titre || "EFFET")); });
  if (!E.quiet) hzAddDefaults(name);
  E._explicit++; try { hzRefresh(true); } finally { E._explicit--; }
};
// Élément cliqué dans la barre de gauche.
E.hzAfterAdd = function (id, layer, b, prevSel) {
  var c = b.putUnder;
  if (c === "misc" && b.src === "corp_tag_holder") { hzFitTags(); return true; }
  if (c === "misc" && b.src === "effect") return true;
  if (c === "VPs" || c === "templates" || c === "requisites" || isGradient(layer)) return false;
  if (E.dropping) return true;   // la place est choisie au dépôt
  if (magnetOff()) return false;
  // Badge : zone des badges (bouton « Zone badge ») ou dans le texte.
  if (c === "tags" && tagMode !== "body" && !(prevSel && (hzItem(prevSel) || isPanel(prevSel) || boxOf(prevSel)))) {
    // Point 67 : 3 badges au plus en haut à droite ; le 4e et les suivants vont dans le corps de la carte.
    if (hzTopTags().length < hzSlots().length) { var nT = hzTopTags().filter(function (o) { return o !== layer; }).length, sl = hzSlots()[nT] || hzSlots()[0] || { x: 937, y: 90 }; layer.width = 110; layer.height = 110; layer.x = sl.x; layer.y = sl.y; hzFitTags(); hzRefresh(); return true; }
  }
  if (canSmart(layer)) ensureSm(layer);
  // Boîte de production (ou une de ses icônes) sélectionnée : la ressource va dedans.
  var pbox = prevSel ? (prevSel.type === "production" ? prevSel : boxOf(prevSel)) : null;
  var row0 = prevSel && prevSel._sm && prevSel._sm.row === "neg" ? "neg" : "pos";
  if (pbox && (canSmart(layer) || isOrL(layer)) && prodAccepts(pbox, row0, layer)) {
    if (!layer.width) layer.width = 60; if (!layer.height) layer.height = 60;
    joinProd(id, pbox, row0, prevSel.type === "production" || isOrL(prevSel) ? undefined : prodSign(prevSel));
    hzRefresh(); return true;
  }
  if (c === "tags") { layer.width = TAG_SMALL; layer.height = TAG_SMALL; layer._defW = TAG_SMALL; layer._defH = TAG_SMALL; layer._appliedPreset = "Small Tag"; }
  hzPlace(layer, prevSel);
  hzRefresh();
  return true;
};
// Zone et rang d'un nouvel élément : après l'élément sélectionné (dans sa zone), dans le cadre sélectionné, sinon en bas.
function hzPlace(layer, prevSel) {
  var zid = "body", after = null;
  if (prevSel && isPanel(prevSel)) zid = uidOf(prevSel);
  else if (prevSel && (hzItem(prevSel) || boxOf(prevSel))) { var ps = boxOf(prevSel) || prevSel; zid = hzZoneOf(ps); after = ps; }
  else if (E.hzZone && (E.hzZone === "body" || panelByUid(E.hzZone))) zid = E.hzZone;
  layer._hz = zid; delete layer._hzFree;
  layer._hzo = hzNextOrder(zid, after);
  if (zid !== "body") {
    if (isAnchorL(layer)) { uidOf(layer); delete layer._hzRow; }
    else if (after && isAnchorL(after)) layer._hzRow = { a: uidOf(after), s: "R" };
    else if (after && after._hzRow) layer._hzRow = { a: after._hzRow.a, s: after._hzRow.s };
    else {
      var ancs = hzItemsOf(zid).filter(isAnchorL), last = ancs[ancs.length - 1];
      if (last) layer._hzRow = { a: uidOf(last), s: "R" };
    }
  }
}
E.hzAfterAddProduction = function (id, box) {
  if (magnetOff()) return false;
  sid(box); box.width = 110; box.height = 110;
  var ps = selectedLayerId && selectedLayerId !== id ? L(selectedLayerId) : null;
  hzPlace(box, ps); arrangeProd(box); hzRefresh(); return true;
};
// Élément lâché (depuis la barre de gauche ou déplacé sur la carte) : il rejoint la zone où il tombe, à sa place dans l'ordre.
function hzSettle(l, x, y, manual) {
  if (!hzItem(l) && !l._hzFree) return false;
  if (l.type === "block" && cat(l) === "tags" && inTagZone(x, y) && hzTopTags().filter(function (o) { return o !== l; }).length < hzSlots().length) { hzTagTo(l, x); return true; }
  var p = panelAt(x, y), br = hzBodyRect(), zid = null;
  if (p) zid = uidOf(p);
  else if (x >= br.x0 - 30 && x <= br.x1 + 30 && y >= br.y0 - 40 && y <= br.y1 + 30) zid = "body";
  if (!zid) { l._hzFree = true; delete l._hz; delete l._hzRow; return true; }   // hors des zones : reste où on le lâche
  delete l._hzFree; l._hz = zid;
  if (zid !== "body") delete l._hzPin; else if (manual) l._hzPin = true;
  if (zid !== "body" && !isAnchorL(l)) {
    var best = null;
    hzItemsOf(zid).filter(isAnchorL).forEach(function (a) { var d = Math.abs(a.y + a.height / 2 - y); if (!best || d < best.d) best = { a: a, d: d }; });
    if (best) l._hzRow = { a: uidOf(best.a), s: x < best.a.x + best.a.width / 2 ? "L" : "R" }; else delete l._hzRow;
  } else delete l._hzRow;
  // Rang : d'après la position (le centre de l'élément lâché).
  var cx = x, cy = y;
  l.x = Math.round(cx - l.width / 2); l.y = Math.round(cy - l.height / 2);
  hzRenumber(zid);
  return true;
}
E.hzAfterDrop = function (id, layer, x, y) {
  if (magnetOff()) return false;
  var c = cat(layer);
  if (c === "VPs" || c === "templates") return false;
  if (layer.type === "block" && canSmart(layer)) ensureSm(layer);
  var pb = typeof dropBoxAt === "function" ? dropBoxAt(layer, x, y) : null;
  // Point 101 (14 décembre) : dans une boîte de production, mêmes règles que sur une carte normale (ligne visée,
  // nouvelle ligne au-dessus / au-dessous, « par badge ») : la pose habituelle s'en charge, puis la carte est rangée.
  if (pb) return false;
  if (c === "tags" && inTagZone(x, y) && hzTopTags().filter(function (o) { return o !== layer; }).length < hzSlots().length) { hzTagTo(layer, x); hzRefresh(); return true; }
  if (c === "tags") { layer.width = TAG_SMALL; layer.height = TAG_SMALL; layer._defW = TAG_SMALL; layer._defH = TAG_SMALL; }
  if (!hzItem(layer)) return false;
  hzSettle(layer, x, y);
  hzRefresh(); return true;
};
E.hzAfterMove = function (id) {
  var l = L(id); if (!l || magnetOff()) return false;
  var moved = window._dragMoved === id; window._dragMoved = null;   // vrai glisser (pas un simple clic)
  if (isPanel(l)) { hzRefresh(); return true; }   // cadre déplacé ou agrandi : son contenu se range dedans
  // Point 102 (14 décembre) : la description (ou le texte d'un cadre) déplacée à la main reste où on la lâche.
  if (moved && l.type === "text" && (l.role === "description" || l._hzP)) l._hzPin = true;
  if (isImage(l) || l.type === "text") { if (l.type === "text") hzRefresh(); return true; }
  var r = rectOf(l), cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  if (l.type === "block" && boxOf(l)) return false;   // icône d'une boîte de production : règles habituelles
  if (l.type === "block" && cat(l) === "misc" && src(l) === "bar" && prodBoxAt(cx, cy)) return false;
  if (l.type === "block" && (canSmart(l) || isOrL(l)) && !(typeof resizeHandle !== "undefined" && resizeHandle)) {
    var pb = prodBoxAt(cx, cy);
    if (pb && pb !== l) return false;   // point 101 : règles habituelles de la boîte de production (lignes, nouvelle ligne)
  }
  // Point 101 : boîte de production agrandie ou rétrécie à la main : sa taille reste (mode manuel), sa place aussi.
  if (moved && l.type === "production" && typeof resizeHandle !== "undefined" && resizeHandle) { l._manual = true; arrangeProd(l); if (hzZoneOf(l) === "body") l._hzPin = true; hzRefresh(); return true; }
  if (cat(l) === "misc" && src(l) === "corp_tag_holder") { hzFitTags(); return true; }
  if (typeof resizeHandle !== "undefined" && resizeHandle && l.type === "block") { l._defW = l.width; l._defH = l.height; hzRefresh(); return true; }
  if (!hzSettle(l, cx, cy, moved)) return false;
  hzRefresh(); return true;
};
// Pendant le glisser d'un cadre : tout ce qu'il contient le suit (icônes, boîtes, texte).
E.hzDragPanel = function (id, dx, dy) {
  var p = L(id); if (!isPanel(p) || magnetOff()) return false;
  var u = uidOf(p);
  if (!E._hzDrag || E._hzDrag.id !== id) {
    E._hzDrag = { id: id, ms: ids().map(L).filter(function (l) { return (hzItem(l) && hzZoneOf(l) === u) || (l && l.type === "text" && l._hzP === u); }) };
  }
  E._hzDrag.ms.forEach(function (m) {
    m.x = Math.round(m.x + dx); m.y = Math.round(m.y + dy);
    if (m.type === "production") arrangeProd(m);
  });
  return true;
};
E.hzEndDrag = function () { E._hzDrag = null; };
E.hzAfterDelete = function () {
  if (magnetOff()) return;
  hzRefresh();
};

// ---------- Textes automatiques ----------
function hzRefresh(force) {
  if (vertical() || !hzFam() || E.quiet) return false;
  if (magnetOff() && !force) return false;
  hzEnsurePanelTexts();
  var ch = hzTexts(force);
  hzLayoutAll();
  return ch;
}
E.hzRefresh = hzRefresh;
function hzTexts(force) {
  var changed = false, r = roles(), d = r.description ? L(r.description) : null;
  if (d && (force || isAutoable(d, "description"))) {
    var full = E.paren(E.generateDescription());
    if (full && d.data !== full) { d.data = full; d._autoText = full; d._autoFull = full; changed = true; }
    else if (!full && (d.data === d._autoText || isAutoable(d, "description") || d.data === E.paren(t("default_description")))) {
      // Carte encore vide : texte d'attente propre à la famille (au lieu du texte d'exemple des cartes verticales).
      var ph = hzFam() === "corporation" ? "(Vous commencez avec … M€.)" : "(Effet immédiat du Prélude.)";
      if (d.data !== ph) { d.data = ph; d._autoText = ph; d._autoFull = undefined; changed = true; }
    }
  }
  var rows = hzRows();
  hzPanels().forEach(function (p) {
    var u = uidOf(p), t2 = textOfZone(u); if (!t2) return;
    if (!(force || isAutoable(t2, "effect") || t2.data === t2._autoText)) return;
    // Le titre du cadre (EFFET / ACTION) décide du mot en tête du texte.
    var pre = p.titre === "ACTION" ? "Action : " : p.titre === "EFFET" ? "Effet : " : null;
    var parts = rows.filter(function (rw) { return rw.panel === p; }).map(rowText).filter(Boolean)
      .map(function (s) { return pre ? s.replace(/^(Action|Effet) : /, pre) : s; });
    var txt = parts.length ? E.paren(parts.map(function (s) { return s.replace(/\.$/, ""); }).join(". ") + ".") : (HZ_PANEL_PLACEHOLDER[p.titre] || "(Texte de l’effet.)");
    txt = txt.replace(/(\d) (?=\S)/g, "$1\u00a0");   // « 1 énergie » ne se coupe pas en fin de ligne
    if (t2.data !== txt) { t2.data = txt; t2._autoText = txt; changed = true; }
  });
  return changed;
}
// Corporation : « Vous commencez avec 42 M€, une production d’énergie de 1 et 3 plantes. » puis les autres effets de départ.
function hzStartPhrase(list) {
  var have = [], rest = [], used = [], mc = 0, res = {};
  list.forEach(function (l) {
    if (l.type === "production") {
      var mem = members(l).map(L), neg = mem.some(function (m) { return m._sm && m._sm.row === "neg"; });
      if (neg || mem.some(function (m) { return !PROD_OF[src(m)] || perItem(m) || isOrL(m) || isBarG(m); })) { rest.push(l); return; }
      mem.forEach(function (m) { have.push("une production " + PROD_OF[src(m)] + " de " + nOf(m)); });
      used.push(l); return;
    }
    if (canSmart(l) && src(l) === "megacredit" && !(l._sm && l._sm.neg)) { mc += nOf(l); used.push(l); return; }
    if (canSmart(l) && cat(l) === "resources" && RES_FR[src(l)] && !CARD_RES[src(l)] && !(l._sm && (l._sm.neg || l._sm.other)) && src(l) !== "card" && src(l) !== "TR") { if (!(src(l) in res)) { res[src(l)] = 0; have.push({ r: src(l) }); } res[src(l)] += nOf(l); used.push(l); return; }
    rest.push(l);
  });
  // Audit F20 : deux icônes de la même ressource s'additionnent (« 2 M€ et 1 acier », pas « 1 M€, 1 M€ et 1 acier »).
  have = have.map(function (h) { return typeof h === "string" ? h : qty(res[h.r], h.r); });
  if (mc) have.unshift(mc + " M€");
  return { have: have, rest: rest, used: used };
}
function joinEt(a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " et " + a[a.length - 1]; }
// ---------- Harmoniser ----------
E.hzHarmonize = function () {
  if (!hzFam()) return;
  ids().map(L).forEach(function (l) { if (!l) return; delete l._hzFree; if (l.type === "block" && hzItem(l)) { delete l._defW; delete l._defH; } if (l.type === "text" && (l._hzP || l.role === "description")) { delete l._frame; delete l._hzPin; } if (l.type === "text" && l.role === "flavor") delete l._hzW; delete l._hzPin; });
  ids().map(L).forEach(function (l) { if (hzItem(l)) hzRenumber(hzZoneOf(l)); });
  var lg = hzLogo();
  if (lg) { var img = userImageList[lg.iNum], iw = img ? img.naturalWidth || img.width : lg.width, ih = img ? img.naturalHeight || img.height : lg.height, R = HZ_LOGO, k = Math.min((R.x1 - R.x0) / iw, (R.y1 - R.y0) / ih); lg.width = Math.round(iw * k); lg.height = Math.round(ih * k); lg.x = Math.round(R.x0 + (R.x1 - R.x0 - lg.width) / 2); lg.y = Math.round(R.y0 + (R.y1 - R.y0 - lg.height) / 2); lg.sx = 0; lg.sy = 0; lg.swidth = iw; lg.sheight = ih; }
  E._explicit++; try { hzRefresh(); } finally { E._explicit--; }
  drawProject(); saveToHistory();
  hzHarmoSig = hzSignature();
  if (E.updateHarmoLabel) E.updateHarmoLabel();
  if (!E._silentHarmo) toast("Carte rangée (variante " + hzModeIndex() + "/" + HZ_MODE_N + " : " + hzMode().n + "). Clique encore sur « Harmoniser » pour la variante suivante, Ctrl+Z pour revenir.");
};
// Point 120 : « Harmoniser » cliqué de nouveau sans rien toucher entre-temps = variante suivante.
var hzHarmoSig = null;
function hzSignature() { return JSON.stringify(ids().map(function (id) { var l = L(id); return l ? [id, l.x, l.y, l.width, l.height, l.data && l.type === "text" ? l.data : 0] : 0; })); }
E.hzHarmonizeClick = function () {
  var b = aLayers.dragdropdiv0;
  if (b && hzHarmoSig && hzHarmoSig === hzSignature()) b._hzMode = (hzModeIndex() % HZ_MODE_N) + 1;
  E.hzHarmonize();
};
E.hzVersion = function (dir) {
  var b = aLayers.dragdropdiv0; if (!b) return;
  b._hzMode = ((hzModeIndex() - 1 + dir + HZ_MODE_N) % HZ_MODE_N) + 1;
  E._silentHarmo = true; try { E.hzHarmonize(); } finally { E._silentHarmo = false; }
  toast("Variante " + hzModeIndex() + "/" + HZ_MODE_N + " : " + hzMode().n);
};

// ---------- Panneau d'un cadre EFFET / ACTION ----------
E.hzPanelButtons = function (id, layer) {
  if (!isPanel(layer)) return false;
  var div = document.createElement("div");
  div.id = "ergo-auto-btns";
  div.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;padding-bottom:9px;border-bottom:1px solid var(--border);";
  [["EFFET", "Cadre d’effet (titre « E F F E T »)"], ["ACTION", "Cadre d’action (titre « A C T I O N »)"], ["", "Cadre sans titre"]].forEach(function (o) {
    var bt = document.createElement("button"); bt.type = "button";
    bt.className = "btn " + ((layer.titre || "") === o[0] ? "btn-p" : "btn-g"); bt.style.flex = "1 1 auto"; bt.style.whiteSpace = "nowrap";
    bt.innerText = o[0] || "Sans titre"; bt.title = o[1];
    bt.onclick = function (ev) {
      ev.stopPropagation();
      if (o[0]) layer.titre = o[0]; else delete layer.titre;
      setName(id, "Cadre " + (o[0] || "sans titre"));
      E._explicit++; try { hzRefresh(); } finally { E._explicit--; }
      drawProject(); saveToHistory();
      var old = $("ergo-auto-btns"); if (old) old.remove(); E.hzPanelButtons(id, layer);
    };
    div.appendChild(bt);
  });
  domParams.insertBefore(div, domParams.firstChild);
  return true;
};
// Image sélectionnée : curseur d'opacité (le fond d’une corporation arrive à 30 %).
E.hzAlphaSlider = function (id, layer) {
  if (!isImage(layer)) return false;
  var div = document.createElement("div");
  div.id = "ergo-auto-btns";
  div.style.cssText = "display:flex;flex-wrap:nowrap;align-items:center;gap:8px;margin-bottom:10px;padding-bottom:9px;border-bottom:1px solid var(--border);font:12px Roboto,sans-serif;color:var(--text,#ddd);";
  // Point 85 : libellé, curseur et valeur sur une seule ligne (le libellé ne se replie plus lettre par lettre).
  var lab = document.createElement("span"); lab.textContent = "Opacité"; lab.style.cssText = "flex:0 0 auto;white-space:nowrap;";
  var rg = document.createElement("input"); rg.type = "range"; rg.min = "0"; rg.max = "100"; rg.step = "1"; rg.id = "hz-alpha"; rg.style.cssText = "flex:1 1 60px;min-width:60px;";
  rg.draggable = false;
  var a0 = layer.alpha === undefined ? 100 : Number(layer.alpha); rg.value = String(a0);
  var val = document.createElement("b"); val.textContent = a0 + " %"; val.style.cssText = "flex:0 0 auto;white-space:nowrap;min-width:42px;text-align:right;";
  rg.oninput = function (ev) {
    ev.stopPropagation(); layer.alpha = Number(rg.value); val.textContent = rg.value + " %";
    var inp = $("inputalpha"); if (inp) inp.value = rg.value;
    drawProject();
  };
  rg.onchange = function () { saveToHistory(); };
  rg.addEventListener("mousedown", function (e) { e.stopPropagation(); });
  rg.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
  div.appendChild(lab); div.appendChild(rg); div.appendChild(val);
  if (layer._hzBg) {
    var bt = document.createElement("button"); bt.type = "button"; bt.className = "btn btn-g"; bt.textContent = HZ_BG_ALPHA + " %"; bt.style.cssText = "flex:0 0 auto;white-space:nowrap;"; bt.title = "Opacité d’un fond de corporation par défaut";
    bt.onclick = function (ev) { ev.stopPropagation(); layer.alpha = HZ_BG_ALPHA; rg.value = String(HZ_BG_ALPHA); val.textContent = HZ_BG_ALPHA + " %"; drawProject(); saveToHistory(); };
    div.appendChild(bt);
  }
  domParams.insertBefore(div, domParams.firstChild);
  return true;
};

// ---------- Zone active : clic dans un cadre ou dans la zone du bas ----------
E.hzZone = null;
E.hzZoneAt = function (x, y) {
  if (vertical() || !hzFam()) return;
  var p = panelAt(x, y), br = hzBodyRect();
  E.hzZone = p ? uidOf(p) : (x >= br.x0 && x <= br.x1 && y >= br.y0 && y <= br.y1) ? "body" : null;
};

// ---------- Aide à l'écriture par zone (point 62) ----------
// Les zones de texte d'une carte horizontale : départ (ou effet immédiat), cadres EFFET / ACTION, ambiance.
E.hzTextZones = function () {
  if (vertical() || !hzFam()) return [];
  var r = roles(), out = [];
  if (r.description) out.push({ k: "desc", id: r.description, label: hzFam() === "corporation" ? "Départ (ce que la corporation a au début)" : "Effet immédiat du Prélude" });
  hzPanels().forEach(function (p) { var t2 = textOfZone(uidOf(p)); if (t2) out.push({ k: "panel", id: idOf(t2), label: "Cadre " + (p.titre || "sans titre") }); });
  if (r.flavor) out.push({ k: "flavor", id: r.flavor, label: "Texte d’ambiance" });
  return out.map(function (z) { var l = L(z.id); z.text = String(l.data || ""); z.auto = l._autoText !== undefined && l.data === l._autoText; return z; });
};
E.hzSetZoneText = function (id, txt, backToAuto) {
  var l = L(id); if (!l) return false;
  if (backToAuto) l._autoText = l.data;   // le texte redevient automatique : il est réécrit d'après les icônes
  else { l.data = String(txt == null ? "" : txt); delete l._autoText; }
  E._explicit++; try { hzRefresh(); } finally { E._explicit--; }
  drawProject(); saveToHistory(); return true;
};
// Logo créé par l'IA (Créateur de logo) : il remplace le logo de la carte, à la place du logo.
E.hzPutLogo = function (canvas) {
  if (hzFam() !== "corporation" || !canvas || !window.TMImport || !TMImport.addImageLayer) return false;
  ids().forEach(function (id) { var o = L(id); if (o && isImage(o) && o._hzLogo) removeLayer(id); });
  var R = HZ_LOGO, w = R.x1 - R.x0, h = R.y1 - R.y0, k = Math.min(w / canvas.width, h / canvas.height), dw = Math.round(canvas.width * k), dh = Math.round(canvas.height * k);
  var id = TMImport.addImageLayer(canvas, "logo généré", { x: Math.round(R.x0 + (w - dw) / 2), y: Math.round(R.y0 + (h - dh) / 2), w: dw, h: dh, sx: 0, sy: 0, sw: canvas.width, sh: canvas.height }, true);
  if (id && L(id)) L(id)._hzLogo = true;
  hzLayoutAll(); drawProject(); saveToHistory();
  return true;
};
