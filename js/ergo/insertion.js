"use strict";
// ============================================================
// INSÉRER OU INVERSER DES ICÔNES EN LES GLISSANT (audit G2, 15 décembre 2026)
// ============================================================
// Comme les badges du haut (point 63) : pendant le glisser d'une icône sur une rangée d'icônes du corps de la carte, ou
// sur une rangée d'action / d'effet d'une carte bleue, une barre dorée montre où elle va s'insérer (avant, entre deux,
// après). Au lâcher, elle prend cette place et les autres se décalent ; l'ordre est gardé par « Harmoniser ».
// Lâchée pile sur une autre icône : les deux sont inversées (cadre doré pendant le glisser).
// Les lignes d'une boîte de production ont déjà leur repère (barre « Ajouter sur cette ligne ») : la barre y est dorée.
// Aimant coupé : comportement libre (l'icône reste où on la lâche).

var INS_OR = "#E8A838";
function insBodyOthers(l) {
  return bodyIconIds().map(L).filter(function (o) { return o && o !== l && stillAuto(o) && !isAst(o) && !o._inReq && !o._inVP; });
}
function insOrd(list) {
  var lyr = {}; ids().forEach(function (id, i) { lyr[id] = i; });
  return list.slice().sort(function (a, b) {
    var oa = a._ord, ob = b._ord;
    oa = oa === undefined ? 1e6 + (lyr[idOf(a)] || 0) : oa; ob = ob === undefined ? 1e6 + (lyr[idOf(b)] || 0) : ob;
    return oa - ob;
  });
}
function insOnIcon(list, x, y) {
  for (var i = 0; i < list.length; i++) {
    var r = rectOf(list[i]); if (!r) continue;
    var mx = r.w * 0.22, my = r.h * 0.22;
    if (x >= r.x + mx && x <= r.x + r.w - mx && y >= r.y + my && y <= r.y + r.h - my) return list[i];
  }
  return null;
}
// Place visée dans une rangée triée de gauche à droite : { idx (dans la rangée), x de la barre, y0, y1 }.
function insSlot(row, x) {
  var rs = row.map(rectOf), k = 0;
  while (k < row.length && rs[k].x + rs[k].w / 2 < x) k++;
  var bx = k === 0 ? rs[0].x - 9 : k === row.length ? rs[k - 1].x + rs[k - 1].w + 9 : (rs[k - 1].x + rs[k - 1].w + rs[k].x) / 2;
  var y0 = Math.min.apply(null, rs.map(function (r) { return r.y; })), y1 = Math.max.apply(null, rs.map(function (r) { return r.y + r.h; }));
  return { k: k, x: Math.round(bx), y0: y0 - 6, y1: y1 + 6 };
}
// Cible du lâcher pour l'icône l dont le centre est en (x, y), ou null (comportement habituel).
function insTarget(l, x, y) {
  if (!l || !vertical() || magnetOff() || l.locked || l._inReq || l._inVP || isAst(l) || boxOf(l)) return null;
  if (l.type !== "production" && !zoneItem(l)) return null;
  if (typeof resizeHandle !== "undefined" && resizeHandle) return null;
  // 1) Rangées d'action / d'effet (cartes bleues).
  var rows = topRows();
  for (var i = 0; i < rows.length; i++) {
    var rw = rows[i], a = rw.a, acy = a.y + a.height / 2;
    if (Math.abs(y - acy) > 70) continue;
    var side = x < a.x + a.width / 2 ? "left" : "right";
    var list = rw[side].filter(function (o) { return o !== l && !o._man && !isAst(o); }).sort(function (p, q) { return p.x - q.x; });
    if (!list.length) return null;
    var on = insOnIcon(list, x, y);
    if (on) return { k: "swap", zone: "top", o: on, r: rectOf(on) };
    var s = insSlot(list, x);
    return { k: "ins", zone: "top", list: list, slot: s };
  }
  // 2) Corps de la carte (icônes rangées par l'aimant).
  var z = bodyZone(); if (y < z.top - 30 || y > z.bottom + 30) return null;
  var others = insBodyOthers(l); if (!others.length) return null;
  var on2 = insOnIcon(others, x, y);
  if (on2) return { k: "swap", zone: "body", o: on2, r: rectOf(on2) };
  var row = others.filter(function (o) { var r = rectOf(o); return y >= r.y - 14 && y <= r.y + r.h + 14; }).sort(function (p, q) { return p.x - q.x; });
  if (!row.length) return null;
  return { k: "ins", zone: "body", row: row, slot: insSlot(row, x) };
}
// Applique la cible au lâcher. Renvoie true si l'icône a été rangée.
function insApply(id, c) {
  var l = L(id); if (!l || !c) return false;
  if (c.zone === "top") {
    var dep = window._dragDepart && window._dragDepart.id === id ? window._dragDepart : null;
    delete l._man;
    if (c.k === "swap") {
      var o = c.o, ox = o.x, oy = o.y;
      if (dep) { o.x = dep.x; o.y = dep.y; } else { o.x = l.x; }
      l.x = ox; l.y = oy; delete o._man;
    } else {
      var s = c.slot, lst = c.list;
      // Ordre par position : l'icône prend une abscisse entre ses deux voisines.
      l.x = s.k === 0 ? lst[0].x - 2 : s.k >= lst.length ? lst[lst.length - 1].x + 2 : Math.round((lst[s.k - 1].x + lst[s.k].x) / 2);
    }
    E.layoutTopRows();
    return true;
  }
  var all = insOrd(insBodyOthers(l));
  if (c.k === "swap") {
    var wasAuto = typeof l._ord === "number" && all.indexOf(l) < 0;
    var seq = insOrd(insBodyOthers(l).concat([l]));
    var a = seq.indexOf(l), b = seq.indexOf(c.o);
    if (wasAuto && a >= 0 && b >= 0) { seq[a] = c.o; seq[b] = l; }
    else { seq.splice(a, 1); seq.splice(seq.indexOf(c.o), 0, l); }
    seq.forEach(function (m, i) { m._ord = i; });
  } else {
    var row = c.row, k = c.slot.k, at;
    if (k >= row.length) at = all.indexOf(row[row.length - 1]) + 1; else at = all.indexOf(row[k]);
    all.splice(Math.max(0, at), 0, l);
    all.forEach(function (m, i) { m._ord = i; });
  }
  l._auto = true; l._ax = l.x; l._ay = l.y; delete l._man; delete l._zone;
  relayoutAuto();
  return true;
}
// Barre dorée (insertion) ou cadre doré (inversion), dessinés pendant le glisser (éditeur seulement).
function drawInsertion(ctx) {
  if (typeof layerToDrag === "undefined" || !layerToDrag || (typeof resizeHandle !== "undefined" && resizeHandle) || !$("cmcanvas").classList.contains("dragging")) return;
  if (window._dragMoved !== layerToDragId) return;
  var r = rectOf(layerToDrag); if (!r) return;
  var c = insTarget(layerToDrag, r.x + r.w / 2, r.y + r.h / 2); if (!c) return;
  ctx.save(); ctx.shadowColor = "#000"; ctx.shadowBlur = 5; ctx.strokeStyle = INS_OR; ctx.fillStyle = INS_OR;
  if (c.k === "swap") { ctx.lineWidth = 5; ctx.strokeRect(c.r.x - 5, c.r.y - 5, c.r.w + 10, c.r.h + 10); }
  else { ctx.fillRect(c.slot.x - 3, c.slot.y0, 6, c.slot.y1 - c.slot.y0); }
  ctx.restore();
}
E.insTarget = insTarget;
E.insApply = insApply;
