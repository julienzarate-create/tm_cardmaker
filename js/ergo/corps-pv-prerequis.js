"use strict";
// ---------- Icônes du corps : rangée centrée dans la zone du texte (point 8) ----------
var BODY_CATS = { resources: 1, tiles: 1, globalparameters: 1, parties: 1, misc: 1, tags: 1, custom_assets: 0 };
function stillAuto(l) { return l && l._auto && l.x === l._ax && l.y === l._ay; }
function relayoutAuto() {
  if (!vertical() || magnetOff()) return;
  var z = bodyZone();
  var autos = ids().filter(function (id) { var l = L(id); if (l && l._auto && !stillAuto(l)) l._auto = false; return stillAuto(L(id)); });
  if (!autos.length) return;
  // Session 5, point 182 : ordre gardé par « Harmoniser » (_ord, lu sur la carte telle que l'utilisateur l'a rangée) ;
  // une icône ajoutée ensuite passe à la fin, dans l'ordre des calques.
  var lyr = {}; autos.forEach(function (id, i) { lyr[id] = i; });
  autos.sort(function (a, b) {
    var oa = L(a)._ord, ob = L(b)._ord;
    oa = oa === undefined ? 1e6 + lyr[a] : oa; ob = ob === undefined ? 1e6 + lyr[b] : ob;
    return oa - ob;
  });
  // Espacements officiels (jeu en ligne : marges de 3 px autour d'une ressource, 4 px autour d'une tuile, pour une
  // ressource de 30 px) : ~20 entre deux icônes, ~27 entre deux tuiles (session 2, point 19).
  // « ressource / badge » : un seul bloc serré, jamais coupé entre deux rangées (point 15).
  var HMo = hm(), gF = HMo.gapF || 1;
  var GAP = Math.round(20 * gF), GAP_TILES = Math.round(27 * gF), GAP_SLASH = 8;
  function isBarL(l) { return l && l.type === "block" && cat(l) === "misc" && src(l) === "bar"; }
  function gapBetween(a, b) {
    // Badges / ressources identiques posés à la suite après un « / » : superposés comme dans la boîte de production,
    // chacun décalé des 2/3 de sa largeur (correction après les tests de la PR 31).
    if (b && b._ovPrev && a && !a.obg && !b.obg) return -Math.round((Number(a.width) || 92) / 3);
    if (isBarL(a) || isBarL(b)) return GAP_SLASH;
    if (b && isTriTile(b) && a && cat(a) === "tiles") return -wOf(b);   // audit des textes 16 : la 3ᵉ tuile du triangle va dessous
    if (b && b._sm && b._sm.adj && cat(a) === "tiles" && cat(b) === "tiles") return 0;   // tuiles collées = adjacence (point 61)
    if (isOrL(a) || isOrL(b)) return Math.round(GAP * 1.7 * serreK);   // points 243 et 250 : « OU » plus écarté
    return Math.round((cat(a) === "tiles" && cat(b) === "tiles" ? GAP_TILES : GAP) * serreK);
  }
  var serreK = 1;   // point 810 : écarts resserrés pour garder la rangée sur une ligne
  function wOf(l) { return (Number(l.width) || 92) + astW(l) + preW(l) + (l.obg && l.type === "block" ? 2 * (Number(l.obgSize) || 6) : 0); }
  // Session 3, point 87 : une icône déposée dans une case d'un « / » ou d'un « OU » est rangée de son côté du lien.
  autos.slice().forEach(function (lid) {
    var lk = L(lid); if (!lk || !(isBarL(lk) || isOrL(lk)) || !lk._uid) return;
    ["L", "R"].forEach(function (sd) {
      var mem = autos.filter(function (m) { var o = L(m); return o && o._zone && o._zone.k === lk._uid && o._zone.s === sd; });
      if (!mem.length) return;
      autos = autos.filter(function (m) { return mem.indexOf(m) < 0; });
      var at = autos.indexOf(lid); autos.splice(sd === "L" ? at : at + 1, 0, ...mem);
    });
  });
  // Blocs : une icône seule, ou [icône / icône (/ icône…)] reliés par des « / ».
  var units = [], i = 0;
  while (i < autos.length) {
    var u = [autos[i]]; i++;
    while (i + 1 < autos.length && (isBarL(L(autos[i])) || flecheRang(L(autos[i]))) && !isBarL(L(u[u.length - 1])) && !flecheRang(L(u[u.length - 1]))) {
      u.push(autos[i], autos[i + 1]); i += 2;
      // Plusieurs badges après le « / » (« 1 M€ / 3 badges Radioactif ») : ils restent dans le même bloc (session 2, point 81).
      while (i < autos.length && cat(L(autos[i])) === "tags" && cat(L(u[u.length - 1])) === "tags") { u.push(autos[i]); i++; }
      // Session 4, point 115 : tuiles identiques après le « / » (3 Océans) : même bloc, superposées.
      while (i < autos.length && cat(L(autos[i])) === "tiles" && cat(L(u[u.length - 1])) === "tiles" && src(L(autos[i])) === src(L(u[u.length - 1]))) { u.push(autos[i]); i++; }
    }
    units.push(u);
  }
  // « 3 plantes / badge » posées en 3 icônes : les icônes identiques (ou déposées dans la case) avant le « / » restent dans le bloc.
  for (var ui = units.length - 1; ui > 0; ui--) {
    var uu = units[ui]; if (uu.length < 3 || !isBarL(L(uu[1]))) continue;
    var bar0 = L(uu[1]), head = L(uu[0]);
    while (ui > 0 && units[ui - 1].length === 1) {
      var pv = L(units[ui - 1][0]);
      var mem = (pv._zone && bar0._uid && pv._zone.k === bar0._uid && pv._zone.s === "L") || (!pv._zone && sameKey(pv) && sameKey(pv) === sameKey(head));
      if (!mem || isBarL(pv) || isOrL(pv)) break;
      uu.unshift(units[ui - 1][0]); units.splice(ui - 1, 1); ui--;
    }
  }
  // Après un « / », les badges / ressources identiques sont superposés (Solar Probe, point 28) ; ailleurs, côte à côte.
  // Même chose quand ils sont posés en plusieurs calques : chacun chevauche le précédent (_ovPrev, lu par gapBetween).
  units.forEach(function (u) {
    var bar = -1;
    u.forEach(function (id, k) {
      var l = L(id); if (!l) return;
      if (isBarL(l)) { bar = k; delete l._ovPrev; return; }
      var prev = k ? L(u[k - 1]) : null;
      var ovp = bar >= 0 && k >= bar + 2 && !!prev && !isBarL(prev) && (cat(l) === "tags" || cat(l) === "resources" || cat(l) === "tiles") && !!sameKey(l) && sameKey(l) === sameKey(prev);
      if (ovp) l._ovPrev = true; else delete l._ovPrev;
    });
    u.forEach(function (id, k) {
      var l = L(id); if (!l || !l._sm || !canSmart(l)) return;
      var ov = k >= 2 && isBarL(L(u[k - 1]));
      if (!!l._sm.ov !== ov) { if (ov) l._sm.ov = true; else delete l._sm.ov; l.width = smartWidth(l); }
    });
  });
  function unitW(u) { var w = 0; u.forEach(function (id, k) { w += wOf(L(id)) + (k ? gapBetween(L(u[k - 1]), L(id)) : 0); }); return w; }
  function unitH(u) { var h = 0; u.forEach(function (id) { h = Math.max(h, Number(L(id).height) || 92); }); return h; }
  var b0 = aLayers.dragdropdiv0, y = E._startY || (HMo.above && b0 && b0._hTop) || z.topCenter, rows = [], row = null;
  if (b0 && b0._rangF) { var fB = b0._bodyF || 1; delete b0._rangF; autos.forEach(function (id) { sizeIcon(L(id), fB); }); }   // point 810 : on repart de la taille commune
  // Point 79 (14 décembre) : versions 3/4 et 4/4 : l'ensemble icônes + texte est recentré dans la zone grise (décalage mémorisé).
  var hOff = b0 && b0._hOff && (HMo.align === "left" || HMo.single) ? b0._hOff : null;
  if (hOff && !E._startY) y += hOff.dy;
  // Largeur utile d'une rangée qui commence en y : on s'arrête avant la pastille PV si la rangée la touche.
  function span(yy, h) { return (z.vp && yy + h > z.vp.top) ? [z.left, z.vp.left] : [z.left, z.right]; }
  function couper() { rows = []; row = null; units.forEach(function (u) {
    var w = unitW(u), h = unitH(u);
    var g = row ? gapBetween(L(row.ids[row.ids.length - 1]), L(u[0])) : 0;
    var sp = span(row ? row.y : y, Math.max(h, row ? row.h : 0)), maxW = sp[1] - sp[0] - 10;
    // Versions d'« Harmoniser » (point 56) : une seule ligne, ou une colonne d'icônes à gauche / à droite.
    if (HMo.single) maxW = 1e9; else if (HMo.col) maxW = Math.min(maxW, Math.max(wOf(L(u[0])) + 4, (z.right - z.left) * HMo.col));
    if (!row || row.w + g + w > maxW) {
      var ny = row ? row.y + row.h + (row.extra || 0) + Math.round(14 * gF) : y, ou = null;
      // Point 243 : un « OU » ne finit jamais une ligne, il ouvre la suivante.
      if (row && row.ids.length > 1 && isOrL(L(row.ids[row.ids.length - 1])) && !HMo.col) {
        ou = row.ids.pop(); row.w -= wOf(L(ou)) + gapBetween(L(row.ids[row.ids.length - 1]), L(ou));
      }
      row = { ids: ou ? [ou] : [], w: ou ? wOf(L(ou)) : 0, h: ou ? Number(L(ou).height) || 0 : 0, y: ny }; rows.push(row); g = ou ? gapBetween(L(ou), L(u[0])) : 0;
    }
    row.ids = row.ids.concat(u); row.w += g + w; row.h = Math.max(row.h, h);
    if (u.length === 1 && isTriTile(L(u[0]))) row.extra = Math.max(row.extra || 0, Math.round(h * 0.75));
  }); }
  couper();
  // Point 810 (2 janvier 2027, méthode du 795, cas OF143 « Grand convoi ») : une rangée qui passe sur deux lignes reste sur UNE ligne quand
  // elle y tient : d'abord les icônes se rapprochent (écarts à 80 %, puis 55 %) ; si cela ne suffit pas, TOUTES les icônes du corps baissent
  // un peu, à taille égale (95, 90, 85, 80 %). Rien de tout cela ne suffit : deux lignes, comme avant. Champ facultatif `_rangF` sur le
  // fond de carte = cette baisse (lue par bodyF) ; jamais dans les dispositions « à gauche », « une seule ligne » ou en colonne.
  if (rows.length > 1 && !HMo.align && !HMo.single && !HMo.col && !HMo.above && !HMo.big && b0 && !units.some(function (u) { return u.some(function (id) { return isTriTile(L(id)); }); })) {
    var fB0 = b0._bodyF || 1, fait = false;
    [[1, 0.8], [1, 0.55], [0.95, 0.55], [0.9, 0.55], [0.85, 0.55], [0.8, 0.55]].some(function (e) {
      if (e[0] < 1) autos.forEach(function (id) { sizeIcon(L(id), fB0 * e[0]); });
      serreK = e[1]; couper();
      if (rows.length === 1) { if (e[0] < 1) b0._rangF = e[0]; fait = true; }
      return fait;
    });
    if (!fait) { autos.forEach(function (id) { sizeIcon(L(id), fB0); }); serreK = 1; couper(); }
  }
  // Point 592 : 20 px, c'est le minimum. Entre deux icônes DIFFÉRENTES d'une rangée centrée, l'écart monte jusqu'à 60 px tant que la rangée tient
  // en largeur (le réglage que Julien faisait à la main). Rien ne change autour d'un « / », d'une flèche, d'un « = », d'un « : », entre tuiles collées ou superposées
  // et entre deux icônes identiques. E._ecartAvant : ce qui a été ajouté devant chaque icône (js/ergo/optimiser-place.js le retire s'il manque de place).
  var LARGE = Math.round(60 * gF), centre = HMo.align !== "left" && HMo.align !== "right" && !HMo.single && !HMo.col; E._ecartAvant = {};
  function serre(l) { return isBarL(l) || flecheRang(l) || (l.type === "block" && cat(l) === "misc" && /^(arrow|colon|equals|plus_minus|steal)$/.test(src(l))); }
  if (centre) rows.forEach(function (rw) {
    var l = rw.ids.map(L), sp = span(rw.y, rw.h), lib = [];
    for (var k = 1; k < l.length; k++) {
      var g = gapBetween(l[k - 1], l[k]); if (g < GAP || g >= LARGE || serre(l[k - 1]) || serre(l[k]) || isTriTile(l[k]) || (sameKey(l[k]) && sameKey(l[k]) === sameKey(l[k - 1]))) continue;
      lib.push([rw.ids[k], LARGE - g]);
    }
    var jeu = sp[1] - sp[0] - 10 - rw.w; if (!lib.length || jeu <= 0) return;
    lib.forEach(function (x) { var p = Math.min(x[1], Math.floor(jeu / lib.length)); E._ecartAvant[x[0]] = p; rw.w += p; });
  });
  rows.forEach(function (rw) {
    var sp = span(rw.y, rw.h), y = rw.y;
    var x = HMo.align === "left" ? sp[0] + 6 : HMo.align === "right" ? Math.round(sp[1] - rw.w - 6) : Math.round((sp[0] + sp[1]) / 2 - rw.w / 2);
    if (hOff) x += hOff.dx;
    // Point 291 : la rangée ne touche jamais un logo d'extension posé sur le bord gauche.
    var ex = edgeMinX(y, rw.h); if (x < ex) x = Math.round(ex);
    rw.ids.forEach(function (id, k) {
      var l = L(id), op = l.obg && l.type === "block" ? Number(l.obgSize) || 6 : 0;
      if (k) x += gapBetween(L(rw.ids[k - 1]), l) + (E._ecartAvant[id] || 0);
      l.x = x + op + preW(l); l.y = Math.round(y + (rw.h - l.height) / 2);
      // Audit des textes 16 : trio en triangle : la 3ᵉ tuile se pose sous la jonction des deux premières (hexagones accolés).
      var ta = k >= 2 ? L(rw.ids[k - 2]) : null, tb = k >= 1 ? L(rw.ids[k - 1]) : null;
      if (isTriTile(l) && ta && tb && cat(ta) === "tiles" && cat(tb) === "tiles") { l.x = Math.round(tb.x - l.width / 2); l.y = Math.round(ta.y + ta.height * 0.75); }
      l._ax = l.x; l._ay = l.y;
      if (l.type === "production") followBox(l);
      x += wOf(l);
    });
  });
  followAsterisks();
}
function placeInBody(id) {
  var l = L(id); if (!l) return;
  if (!l.width) l.width = 92; if (!l.height) l.height = 92;
  l._auto = true; l._ax = l.x; l._ay = l.y;
  relayoutAuto();
}

// ---------- Icône dans la pastille PV : « 1 PV par … » (session 2, point 49) ----------
// L'icône posée dans la pastille appartient aux PV : elle tient dans le rond (à droite du « 1/ »), n'est pas lue comme
// une icône du texte, et la description finit par la phrase officielle (« 1 PV par maladie sur cette carte »).
function vpCircle() { return vpLayer(); }
function inVPCircle(x, y) { var v = vpCircle(); return !!(v && x >= v.x + v.width * 0.12 && x <= v.x + v.width * 0.9 && y >= v.y + v.height * 0.12 && y <= v.y + v.height * 0.9); }
// ---------- Points 29, 35, 36, 38 (13 décembre) : mise en place du contenu de la pastille PV ----------
// Les images de PV (926 × 926) ont leur chiffre à une place fixe. On calcule où dessiner chaque morceau
// (signe « − », chiffre ou « N/ », icône) pour que l'ensemble soit CENTRÉ dans le rond, sans que rien ne se touche.
// Tailles des chiffres inchangées (Julien) : seules les positions bougent. Unités : 1/926 de la largeur du rond.
var VP_GLYPH = { "1": [382, 523, 457], "2": [292, 631, 449], "3": [292, 652, 457], "4": [267, 661, 457], "5": [284, 661, 457], "1_for": [178, 447, 451], "2_for": [121, 508, 451] };
var VP_MINUS = [150, 354, 487], VP_USE = 760, VP_GAP_SIGN = 40, VP_GAP_ICON = 30;
function vpValueLayer() { var out = null; ids().map(L).forEach(function (l) { if (l && cat(l) === "VPs" && !l._inReq && !l._pvLibre && VP_GLYPH[src(l)]) out = l; }); return out; }
// Ce qui décide de la place de l'icône (chiffre, « / », signe) : quand ça change, l'icône se recale.
function vpSig() { var a = vpValueLayer(), b = vpSignLayer(); return (a ? src(a) : "") + (b ? "-" : ""); }
function vpSignLayer() { var out = null; ids().map(L).forEach(function (l) { if (l && cat(l) === "VPs" && !l._inReq && !l._pvLibre && src(l) === "VPnegative") out = l; }); return out; }
// iconW : largeur (px) de ce qui suit le « / » (icône ou boîte), ou 0.
function vpLayout(iconW) {
  var v = vpCircle(), val = vpValueLayer(); if (!v || !val) return null;
  var u = v.width / 926, g = VP_GLYPH[src(val)], per = /_for$/.test(src(val)), sg = !!vpSignLayer();
  var ss = per ? 0.5 : 1, sw = (VP_MINUS[1] - VP_MINUS[0]) * ss;
  var signPart = sg ? sw + (per ? 18 : VP_GAP_SIGN) : 0, glyphW = g[1] - g[0];
  var iw = per ? Math.max(0, iconW || 0) / u : 0, room = per ? VP_USE - signPart - glyphW - VP_GAP_ICON : 0;
  var total = signPart + glyphW + (per && iw ? VP_GAP_ICON + Math.min(iw, room) : 0);
  // Point 70 (14 décembre) : « −1 » : le 1 est étroit, l'ensemble paraissait trop à droite (le 1 collait au bord) : décalé vers la gauche.
  var start = 463 - total / 2 + (sg && !per && src(val) === "1" ? -45 : 0);
  return { u: u, v: v, per: per, room: room * u, start: start, sign: sg ? { x: start, s: ss, cy: g[2] } : null,
    valDx: (start + signPart - g[0]) * u, iconX: v.x + (start + signPart + glyphW + VP_GAP_ICON) * u };
}
// Rectangle où dessiner l'image d'un calque de PV de la pastille (chiffre ou signe « − ») ; null = à sa place.
E.vpDrawRect = function (layer) {
  if (!layer || layer._inReq || layer._pvLibre || cat(layer) !== "VPs" || !vertical()) return null;
  var s0 = src(layer); if (!VP_GLYPH[s0] && s0 !== "VPnegative") return null;
  var icon = vpIcons()[0], lay = vpLayout(icon ? (icon.type === "production" ? icon.width + (icon._vpDw || 0) : icon.width) : 0); if (!lay) return null;
  var v = lay.v, u = lay.u;
  if (s0 === "VPnegative") {
    if (!lay.sign) return null;
    var s = lay.sign.s, w = v.width * s, h = v.height * s;
    var vl = vpValueLayer(), ox = vl && vl._vpDx || 0, oy = vl && vl._vpDy || 0;   // point 70 : le signe suit le chiffre déplacé
    return { x: v.x + lay.sign.x * u - VP_MINUS[0] * u * s + ox, y: v.y + lay.sign.cy * u - VP_MINUS[2] * u * s + oy, w: w, h: h };
  }
  // Point 70 : décalage réglé à la main (chiffre glissé dans le rond), gardé quand le rond bouge.
  return { x: layer.x + lay.valDx + (v.x - layer.x) + (layer.width - v.width) / 2 + (layer._vpDx || 0), y: layer.y + (layer._vpDy || 0), w: layer.width, h: layer.height };
};
// Point 70 : chiffre de la pastille glissé à la main : on garde son décalage par rapport au rond (±30 % du rond).
E.vpValueMoved = function (l) {
  var v = vpCircle(); if (!v || !l || v === l || l._inReq || l._pvLibre || cat(l) !== "VPs" || !VP_GLYPH[src(l)] || !vertical()) return false;
  var m = v.width * 0.3, dx = l.x - v.x, dy = l.y - v.y;
  if (!dx && !dy) return false;
  l._vpDx = Math.max(-m, Math.min(m, (l._vpDx || 0) + dx)); l._vpDy = Math.max(-m, Math.min(m, (l._vpDy || 0) + dy));
  if (!l._vpDx) delete l._vpDx; if (!l._vpDy) delete l._vpDy;
  l.x = v.x; l.y = v.y; return true;
};
function fitVP(l) {
  var v = vpCircle(); if (!v || !l) return;
  if (l.type === "production") { arrangeProd(l); return; }
  ensureSm(l);
  // Point 29 (13 décembre) : badge un peu plus grand, ressource carrée plus petite (elle touchait le « / »),
  // tuile avec un vrai espace après le « / ». Point 5 : toute ressource.
  var hf = src(l) === "card" ? 0.42 : src(l) === "influence" ? 0.417 :   // audit des icônes P9 : Influence à 93 px dans la pastille PV
    cat(l) === "tiles" ? 0.4 : cat(l) === "tags" ? 0.4 : 0.31;
  l.height = Math.round(v.height * hf); l.width = smartWidth(l);
  var lay0 = vpLayout(l.width), room = lay0 ? lay0.room : v.width * 0.43;
  if (l.width > room) { l.height = Math.max(12, Math.round(l.height * room / l.width)); l.width = smartWidth(l); }
  var lay = vpLayout(l.width);
  l.x = Math.round(lay ? lay.iconX : v.x + v.width * 0.47); l.y = Math.round(v.y + v.height * 0.49 - l.height / 2);
  l._auto = false; l._inVP = true; l._vpx = v.x; l._vpy = v.y; l._vpSig = vpSig();
}
// Session 7, point 245 : une icône posée dans une pastille « 1 » ou « 2 » sans « / » : la pastille devient « 1/ » ou « 2/ »
// (sinon le chiffre de l'icône se dessine sur le grand chiffre de la pastille).
function ensureVPFor() {
  ids().map(L).forEach(function (l) {
    if (!l || cat(l) !== "VPs" || l._inReq || l._pvLibre || (src(l) !== "1" && src(l) !== "2")) return;
    var i = idxOf("VPs", src(l) + "_for"); if (i < 0) return;
    l.iNum = i; l._vpSrc = src(l);
    if (!blockList[i].obj && typeof fetchBlock === "function") fetchBlock(i);
  });
}
function setInVP(id) {
  var l = L(id); if (!l || !canSmart(l) || l._inReq || (l._sm && l._sm.g)) return false;
  // Point 72 (14 décembre) : une seule icône dans le rond : la nouvelle REMPLACE l'ancienne (avant, elle se cachait derrière).
  vpIcons().forEach(function (o) {
    if (o === l) return;
    if (o.type === "production") members(o).forEach(function (m) { removeLayer(m); });
    astsOf(o).forEach(function (a) { removeLayer(idOf(a)); });
    removeLayer(idOf(o));
  });
  ensureVPFor();
  l._inVP = true; l._auto = false; fitVP(l);
  // L'icône passe au-dessus de la pastille.
  var v = vpCircle(); if (v) moveAbove(id, idOf(v));
  if (typeof autoAstCapitaleVP === "function") autoAstCapitaleVP();   // point 214
  return true;
}
// Session 7, point 246 : une boîte de production avec UNE ressource peut aller dans la pastille (« 1 PV par production de plantes »).
function setBoxInVP(id) {
  var b = L(id), v = vpCircle(); if (!b || b.type !== "production" || !v || b._inReq) return false;
  var ms = members(b).map(L).filter(Boolean);
  if (ms.length > 1 || (ms[0] && (isOrL(ms[0]) || perItem(ms[0]) || !isBoardRes(ms[0])))) return false;
  ensureVPFor();
  b._inVP = true; b._auto = false;
  moveAbove(id, idOf(v)); if (ms[0]) moveAbove(idOf(ms[0]), id);
  arrangeProd(b);
  return true;
}
function leaveVPBox(b) {
  if (!b || !b._inVP) return;
  delete b._inVP; delete b._H; delete b._vpx; delete b._vpy;
  members(b).map(L).forEach(function (m) { if (m) delete m._vpOne; });
  arrangeProd(b);
}
function vpIcons() { return ids().map(L).filter(function (l) { return l && l._inVP && (canSmart(l) || l.type === "production"); }); }
function vpForValue() {
  var out = 1;
  ids().map(L).forEach(function (l) { if (cat(l) === "VPs" && /^(\d)_for$/.test(src(l))) out = Number(src(l).charAt(0)); });
  return out;
}
function vpCapitale(l) { var r = l && l.type === "block" && src(l) === "ocean" ? astRule(l) : null; return !!(r && r.m === "vpcap"); }
function vpSentence() {
  var l = vpIcons()[0]; if (!l) return "";
  if (l.type === "production") {
    var m = members(l).map(L)[0]; if (!m) return "";
    var nm = nOf(m), of = prodDe(src(m));
    return vpForValue() + " PV " + (nm > 1 ? "par groupe de " + nm + " productions " : "par production ") + of + " que vous avez";
  }
  var c = cat(l), s = src(l), n = nOf(l), red = !!l.obg, ph = "";
  // Point 214 : phrase officielle de la Capitale (« +1 PV POUR CHAQUE TUILE OCÉAN ADJACENTE À CETTE TUILE CITÉ »).
  if (vpCapitale(l)) return vpNegative() ? "Vous perdez " + vpForValue() + " PV pour chaque tuile Océan ADJACENTE À CETTE TUILE CITÉ" : "+" + vpForValue() + " PV POUR CHAQUE TUILE OCÉAN ADJACENTE À CETTE TUILE CITÉ";
  var own = red ? "en jeu" : "en votre possession";
  if (s === "cathedral") ph = "par Cité avec une Cathédrale dedans";
  else if (s === "no_tag") ph = (n > 1 ? "par groupe de " + n + " cartes" : "par carte") + " sans badge " + own;   // point 638
  else if (c === "tags") ph = (n > 1 ? "par groupe de " + n + " badges " : "par badge ") + tagName(s) + " " + own;
  else if (c === "tiles") {
    var one = tileWord(s, 1);
    ph = (n > 1 ? "par groupe de " + n + " " + tilePlural(l) : "par " + one) + " " + (red ? "en jeu" : s === "ocean" ? "en jeu" : "que vous possédez");   // point 293
  } else if (c === "globalparameters") ph = n > 1 ? "par groupe de " + n + " " + motRes(s)[1] : "par " + motRes(s)[0];
  else if (s === "chairman") ph = "si vous êtes Président";
  else if (c === "parties") ph = (n > 1 ? "par groupe de " + n + " délégués" : "par délégué") + " que vous avez dans le parti " + (PARTY_FR[s] || s);
  else if (s === "generation") { var gk = Math.max(n, Number(genValue(l)) || 0); ph = gk > 1 ? "par tranche de " + gk + " générations jouées" : "par génération jouée"; }   // audit des textes 3
  else if (s === "opponent_pawn") ph = n > 1 ? "par groupe de " + n + " adversaires" : "par adversaire";   // point 656
  else if (CARD_RES[s]) { var f = motRes(s); ph = (n > 1 ? "par groupe de " + n + " " + f[1] : "par " + f[0]) + " sur cette carte"; }
  else { var f2 = motRes(s), own2 = MOTS_EN_PLUS[s] || s === "plus_minus" ? "que vous avez" : own; ph = n > 1 ? "par groupe de " + n + " " + f2[1] + " " + own2 : "par " + f2[0] + " " + own2; }
  var r = astRule(l); if (r && r.rule && (r.m || "after") === "after") ph += (/^(Y COMPRIS|SAUF)\b/i.test(r.rule) ? ", " : " ") + r.rule;   // audit des textes 10
  return vpLead() + ph;
}
// Points 43 et 50 (après PR 43) : la phrase suit le signe de la pastille. « − 1 / donnée » =
// « Vous perdez 1 PV par donnée sur cette carte. » (point 71 ; avant, le signe était perdu : « 1 PV par donnée… »).
function vpNegative() { return !!vpSignLayer(); }
function vpLead() {
  var n = vpForValue();
  // Point 71 (14 décembre) : « Vous perdez 1 PV par titane en votre possession. » (PV abrégé, comme les autres textes).
  return vpNegative() ? "Vous perdez " + n + " PV " : n + " PV ";
}
// Valeur signée d'un « N PV par … » (point 49 : un PV négatif compte comme une perte dans l'équilibrage).
function vpForSigned() { return vpNegative() ? -vpForValue() : vpForValue(); }
E.vpSentence = function () { return vpSentence(); };

// ---------- Points 44 à 48 (après PR 43) : boutons de la rubrique « Points de victoire » ----------
// Une seule pastille : un nouveau choix remplace l'ancien. Le signe « − » est une bascule. Une valeur fixe remplace tout
// le contenu « par X » (chiffre, « / », icône). Une valeur cliquée sur une carte sans pastille pose aussi le fond.
function vpCircleLayers() { return ids().map(L).filter(function (l) { return l && l.type === "block" && cat(l) === "VPs" && !l._inReq && !l._pvLibre; }); }
function dropVPIcons() {
  vpIcons().forEach(function (l) {
    if (l.type === "production") members(l).forEach(function (m) { removeLayer(m); });
    astsOf(l).forEach(function (a) { removeLayer(idOf(a)); });
    removeLayer(idOf(l));
  });
}
function surPastilleNative(x, y) { var v = vpLayer(); return !!(v && x >= v.x && x <= v.x + v.width && y >= v.y && y <= v.y + v.height); }
// Appelé par addBlock AVANT de poser un élément de la rubrique PV. Renvoie "off" quand le clic a retiré l'élément (bascule).
E.vpBeforeAdd = function (s, loading) {
  var ex = vpCircleLayers();
  if (loading && _chargementFidele) return null;   // point 310 : carte gardée, tous ses éléments sont relus
  if (loading) {   // modèle : un seul élément par groupe (chiffre, fond, signe), rien d'autre
    if (E._chargePvLibre) return null;   // point 120 : icône PV libre, indépendante du PV natif
    var grp = function (x) { return VP_VALUES.indexOf(x) >= 0 ? "v" : x; };
    var all = ids().map(L).filter(function (l) { return l && l.type === "block" && cat(l) === "VPs" && !l._pvLibre; });
    var old0 = all.filter(function (l) { return grp(src(l)) === grp(s); }).pop();
    if (old0 && (grp(s) === "v" || s === "blank" || s === "VPnegative" || s === "n_for")) removeLayer(idOf(old0));
    return null;
  }
  // Points 120 et 121 (habillage 7) : élément PV GLISSÉ sur la carte (hors case de prérequis) = nouvelle icône PV libre.
  // Lâché SUR la pastille PV native : comme un clic (la pastille change), pas de deuxième PV par-dessus.
  if (E.dropping && E.dropXY && vertical() && !inReqDrop(reqBoxLayer(), E.dropXY.x, E.dropXY.y) && s !== "vp_bg" && !surPastilleNative(E.dropXY.x, E.dropXY.y)) return "libre";
  if (s === "VPnegative") {
    var sg = ex.filter(function (l) { return src(l) === "VPnegative"; });
    if (sg.length) { sg.forEach(function (l) { removeLayer(idOf(l)); }); E.vpChanged(); return "off"; }
    return null;
  }
  if (VP_VALUES.indexOf(s) >= 0) {
    var per = /_for$/.test(s);
    ex.forEach(function (l) {
      if (VP_VALUES.indexOf(src(l)) < 0 && src(l) !== "n_for") return;
      if (!per && (/_for$/.test(src(l)) || l._vpSrc && /_for$/.test(l._vpSrc))) dropVPIcons();
      removeLayer(idOf(l));
    });
    if (!per) dropVPIcons();   // valeur fixe : plus rien « par X » dans le rond (point 47)
    if (!ex.some(function (l) { return src(l) === "blank"; }) && vertical()) {   // point 45 : le fond arrive avec la valeur
      var q = E.quiet; E.quiet = true;
      try { addBlock(idxOf("VPs", "blank")); } finally { E.quiet = q; }
    }
    return null;
  }
  if (s === "blank") ex.forEach(function (l) { if (src(l) === "blank") removeLayer(idOf(l)); });
  return null;
};
// Le fond reste SOUS le chiffre, le signe et l'icône (point 45 : un fond posé après la valeur la cachait).
function vpOrder() {
  var b = vpCircleLayers().filter(function (l) { return src(l) === "blank"; })[0]; if (!b) return;
  var list = ids(), bi = list.indexOf(idOf(b));
  vpCircleLayers().concat(vpIcons()).forEach(function (l) {
    if (l === b) return;
    if (list.indexOf(idOf(l)) < bi) {
      moveAbove(idOf(l), idOf(b));
      if (l.type === "production") members(l).forEach(function (m) { moveAbove(m, idOf(l)); });
      list = ids(); bi = list.indexOf(idOf(b));
    }
  });
}
E.vpOrder = vpOrder;
E.vpChanged = function () {
  vpOrder(); vpIcons().forEach(fitVP);
  handleVPChange(true); E.refreshTexts(); fixDescription(); drawProject(); saveToHistory();
};
// Point 48 : « Supprimer le point de victoire » : le fond, le chiffre, le « / », le signe et l'icône partent ;
// le texte d'ambiance et sa ligne reprennent leur place sans pastille.
E.removeVP = function () {
  var ex = vpCircleLayers(); if (!ex.length && !vpIcons().length) { toast("Cette carte n’a pas de point de victoire."); return; }
  dropVPIcons(); ex.forEach(function (l) { removeLayer(idOf(l)); });
  selectedLayerId = null; groupSelection = [];
  E.vpChanged(); refreshNames();
  toast("Point de victoire supprimé.");
};

// ---------- Badges (points 9 et 22) ----------
// Point 137 (habillage 9, audit E5) : tagMode est devenu LE mode de clic de toute la colonne de gauche (sélecteur unique
// « Un clic place dans : » collé en haut) : "top" = Zone badge (les autres éléments vont dans le texte), "body" = Dans le
// texte, "req" = Prérequis, "vp" = Points de victoire (rond « 1 PV par… »).
var tagMode = "top";
try { var tm0 = localStorage.getItem("tm_tagmode"); tagMode = tm0 === "body" || tm0 === "req" || tm0 === "vp" ? tm0 : "top"; } catch (e) { console.warn("[TM]", e); }
// Point 700 (30 décembre 2026) : un clic sur la carte (zone vide ou élément) choisit aussi la pastille : l'icône prise ensuite à gauche va au
// même endroit. suivi = true : changement automatique, pas retenu ; une nouvelle carte, ou une autre carte ouverte, reprend la pastille
// choisie à la main (E.modeChoisi).
var modeMain = tagMode;
E.setTagMode = function (m, suivi) {
  tagMode = m === "body" || m === "req" || m === "vp" ? m : "top";
  if (!suivi) { modeMain = tagMode; try { localStorage.setItem("tm_tagmode", tagMode); } catch (e) { console.warn("[TM]", e); } }
  document.querySelectorAll(".tag-mode-btn").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-mode") === tagMode); });
};
E.modeChoisi = function () { if (tagMode !== modeMain) E.setTagMode(modeMain, true); };
// Pastille d'un élément ; "" = aucune (titre, coût, illustration, cadre, texte d'ambiance, élément libre) : la pastille ne change pas.
function modeDuCalque(l) {
  if (!l || l._pvLibre || l._reqLibre) return "";
  if (isAst(l)) l = astTarget(l) || l;
  var b = boxOf(l) || l, c = cat(l);
  if (b._inReq || l.role === "req" || l === reqBoxLayer()) return "req";
  if (b._inVP || c === "VPs") return "vp";
  if (l.type === "text") { var r = roles(), id = idOf(l); return id === r.description || id === r.effect || id === r.effect2 || l._hzP ? "body" : ""; }
  if (c === "tags" && (vertical() ? topTagsExcept(null).indexOf(l) >= 0 : !hzItem(l))) return "top";
  return b.type === "production" || (l.type === "block" && BODY_CATS[c]) ? "body" : "";
}
// Pastille d'un endroit vide de la carte : la zone de texte s'arrête à l'illustration et au titre.
function modeDuVide(x, y) {
  if (inTagZone(x, y)) return "top";
  if (!vertical()) return E.hzZone ? "body" : "";
  var z = zoneAtPoint(x, y), bt = BLUE_TOP[E.templateName()], base = aLayers.dragdropdiv0;
  if (z.k === "req" || z.k === "vp") return z.k;
  return z.k === "row" || (bt && y >= bt[0] - 10 && y <= bt[1]) || (y >= bodyTop() && base && y <= base.height) ? "body" : "";
}
(function () {
  var cv = document.getElementById("cmcanvas"), bas = null; if (!cv) return;
  cv.addEventListener("mousedown", function (e) { bas = { x: e.clientX, y: e.clientY }; }, true);
  // « click » arrive après le relâchement : la sélection et la zone active sont à jour. Un glisser ne compte pas.
  cv.addEventListener("click", function (e) {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || !bas || Math.abs(e.clientX - bas.x) + Math.abs(e.clientY - bas.y) > 4 || groupSelection.length > 1) return;
    var p = getMousePos(e), l = selectedLayerId ? L(selectedLayerId) : null, m = l ? modeDuCalque(l) : modeDuVide(p.x, p.y);
    if (m && m !== tagMode) E.setTagMode(m, true);
  }, false);
})();
function freeTagSlot(exceptId) {
  for (var k = 0; k < TAG_SLOTS.length; k++) {
    var s = TAG_SLOTS[k], used = false;
    ids().forEach(function (id) {
      if (id === exceptId) return;
      var l = L(id);
      if (cat(l) === "tags" && Math.abs(l.x - s.x) < 40 && Math.abs(l.y - s.y) < 40) used = true;
    });
    if (!used) return k;
  }
  return -1;
}
function putTagInSlot(l, k) {
  var p = blockDefaults.tags[k];
  l.x = p.x; l.y = p.y; l.width = p.width; l.height = p.height; l._appliedPreset = p.label; l._auto = false;
}
// Point 63 : un badge lâché dans la zone du haut s'insère à l'endroit visé (à gauche, à droite ou entre deux badges) ;
// les autres se décalent. Les emplacements se remplissent de droite à gauche, comme sur les cartes officielles.
function topTagsExcept(exceptId) {
  return ids().filter(function (id) {
    var l = L(id); if (id === exceptId || !l || cat(l) !== "tags" || l._inReq || l._inVP) return false;
    return TAG_SLOTS.some(function (s) { return Math.abs(l.x - s.x) < 40 && Math.abs(l.y - s.y) < 40; });
  }).map(L).sort(function (a, b) { return b.x - a.x; });
}
function dropTopTag(id, cx) {
  var l = L(id), others = topTagsExcept(id);
  if (!l || others.length >= TAG_SLOTS.length) return false;
  var at = others.filter(function (o) { return o.x + o.width / 2 > cx; }).length;
  others.splice(at, 0, l);
  others.forEach(function (o, k) { putTagInSlot(o, k); });
  return true;
}
// ---------- Points 278 et 279 (16 décembre) : boutons de zone « Zone badge » et « Points de victoire » ----------
// Panneau d'un calque : badge = Corps de carte, Prérequis, Zone badge, Points de victoire ; ressource = Corps de carte,
// Prérequis, Points de victoire. « Zone badge » range le badge dans les emplacements du haut (à la suite des autres) ;
// « Points de victoire » le range dans le rond des PV (« 1 PV par animal », « 1 PV par badge Plante »), position et taille auto.
function inTopSlot(l) {
  return !!l && vertical() && cat(l) === "tags" && !l._inReq && !l._inVP && !boxOf(l) && TAG_SLOTS.some(function (s) { return Math.abs(l.x - s.x) < 40 && Math.abs(l.y - s.y) < 40; });
}
E.inTopSlot = inTopSlot;
E.hasVP = function () { return !!vpCircle(); };
// Taille « corps de carte » retenue avant de partir dans une zone (pour la retrouver avec « Corps de carte »).
function memBody(l) { if (l._bodyWidth === undefined && !l._inReq && !l._inVP && !inTopSlot(l)) { l._bodyWidth = l.width; l._bodyHeight = l.height; } }
function quitterZones(l) {
  var wasAuto = stillAuto(l);
  if (l._sm && l._sm.g) leaveProd(l);
  if (l._inReq) { l._inReq = false; arrangeReq(); }
  if (l._inVP) { delete l._inVP; delete l._vpx; delete l._vpy; delete l._vpSig; }
  return wasAuto;
}
E.zoneBadge = function (id) {
  var l = L(id); if (!l || cat(l) !== "tags") return false;
  if (!vertical()) { toast("Sur ce modèle, glisse le badge dans le coin des badges."); return false; }
  if (inTopSlot(l)) { toast("Ce badge est déjà dans la zone des badges."); return true; }
  if (topTagsExcept(id).length >= TAG_SLOTS.length) { toast("Les " + TAG_SLOTS.length + " emplacements de badges sont déjà pris."); return false; }
  memBody(l);
  var wasAuto = quitterZones(l);
  dropTopTag(id, -1e9);
  if (wasAuto) relayoutAuto();
  E.refreshTexts(); fixDescription(); drawProject(); saveToHistory();
  return true;
};
E.zonePV = function (id) {
  var l = L(id); if (!l || (cat(l) !== "tags" && cat(l) !== "resources")) return false;
  if (!vpCircle()) { toast("Ajoute d’abord un point de victoire à la carte (rubrique PV de la barre de gauche)."); return false; }
  if (l._inVP) { toast("Déjà dans le rond des points de victoire."); return true; }
  memBody(l);
  var wasAuto = quitterZones(l);
  if (!setInVP(id)) { toast("Cet élément ne peut pas aller dans le rond des points de victoire."); return false; }
  if (wasAuto) relayoutAuto();
  if (typeof followAsterisks === "function") followAsterisks();
  E.refreshTexts(); fixDescription(); drawProject(); saveToHistory();
  return true;
};
// Lot B : sur un Prélude ou une corporation, les badges sont en haut à droite, au-dessus du titre.
function inTagZone(x, y) { return vertical() ? y < 195 && x > 390 : y < 215 && x > 640; }

// ---------- Prérequis : icônes et texte rangés dans la case (point 22 et textes prêts) ----------
function reqBoxLayer() { var r = roles(); return r.reqBox ? L(r.reqBox) : null; }
// Point 195 : TAILLE UNIQUE de tout ce qui s'écrit dans l'encadré de prérequis (« 5% », « -10°C », « max », « Gen N »,
// chiffres devant les icônes) : la hauteur d'un chiffre = 56 % de la hauteur visible de l'encadré.
// Police Prototype : un chiffre mesure 0,717 de la taille de police ; le cadre visible fait 0,81 de la hauteur du calque.
// Taille de police = 0,56 × 0,81 / 0,717 ≈ 0,633 × hauteur du calque (38 pour l'encadré de 60).
var REQ_FS = 0.633;
function reqFs() { var b = reqBoxLayer(); return Math.round((b ? Number(b.height) || 60 : 60) * REQ_FS); }
function inBox(box, x, y) { return box && x >= box.x - 10 && x <= box.x + box.width + 10 && y >= box.y - 10 && y <= box.y + box.height + 10; }
var REQ_CATS = { tags: 1, resources: 1, globalparameters: 1, tiles: 1, parties: 1 };
var REQ_MISC = Catalogue.table("req", ["misc"]);   // symboles Divers acceptés dans l'encadré de prérequis (champ « req » des fiches)
// Ce qui peut aller dans la case de prérequis : badges, ressources, tuiles, paramètres, partis, président, chefs de parti, boîte de production.
var REQ_VP = { blank: 1, "1": 1, "2": 1, "3": 1, "4": 1, "5": 1, VPnegative: 1 };
function canReq(l) {
  if (!l) return false;
  if (l.type === "production") return true;
  if (l.type !== "block") return false;
  var c = cat(l);
  if (c === "VPs") return !!REQ_VP[src(l)];
  return !!(REQ_CATS[c] || (c === "misc" && REQ_MISC[src(l)]));
}
// Point 310 : un élément marqué « dans le prérequis » mais posé ailleurs (dans l'effet, par exemple) perd seulement la marque : changer
// ou retirer le prérequis de la carte ne le déplace pas et ne l'efface pas. Appelé AVANT de remplacer l'encadré du haut.
E.libererHorsPrerequis = function () {
  var box = reqBoxLayer();
  ids().map(L).forEach(function (l) {
    if (!l || !l._inReq || (l._sm && l._sm.g)) return;
    var r = rectOf(l), cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    if (box ? !inBox(box, cx, cy) : cy >= 200) l._inReq = false;
  });
};
function reqTextLayer() { var id = ids().filter(function (i) { return L(i) && L(i).role === "req"; })[0]; return id ? L(id) : null; }
// Icônes de la case : celles marquées, plus toute icône posée dans la case (bouton « Prérequis » du panneau).
function reqIcons(box) {
  return ids().map(L).filter(function (l) {
    if (!canReq(l) || (l._sm && l._sm.g)) return false;
    if (l._inReq) return true;
    if (l.type === "production") return false;
    var cx = l.x + l.width / 2, cy = l.y + l.height / 2;
    if (cy < 200 && inBox(box, cx, cy)) { if (!magnetOff()) l._inReq = true; return true; }   // point 259 : aimant coupé, lue mais pas rattachée
    return false;
  });
}
// Texte par défaut, comme sur les cartes : « 5% » + oxygène, « -10°C » + température, « 3 » + badge ;
// case rouge (maximum) : « max 4% ». Pas de « min » sur une case jaune.
function reqDefaultText(box, icons) {
  // Comme sur les cartes officielles : « 5% » + oxygène, « -10°C » + température ; un badge seul n'a pas de chiffre
  // (1 à 3 : icônes répétées, à partir de 4 : chiffre dessiné avec l'icône). Case rouge : « max » devant.
  var isMax = box && src(box) === "max_big";
  // Pastille « Gen N » seule : pas de « max », la couleur de l'encadré suffit (même longueur en minimum et en maximum, point 126).
  if (icons.length && icons.every(function (l) { return src(l) === "generation"; })) return "";
  var gp = icons.filter(function (l) { return cat(l) === "globalparameters"; })[0];
  if (gp) return (isMax ? "max " : "") + gpLabel(gp);
  return isMax ? "max" : "";
}
// Hauteur des icônes dans la case (proportions du jeu officiel : un badge 30 px, une tuile ou un paramètre 34 px).
var DIVERS_REQ = { red_cross: 1, shield: 1, checkmark: 1, circle_checkmark: 1, swap_arrows: 1, eye: 1 };
function reqHF(l) {
  if (l.type === "production") return 0.85;
  var c = cat(l), s = src(l);
  if (c === "VPs") return 1.08;
  if (s === "generation") return 1.0;   // pastille Gen N : toute la hauteur de l'encadré, elle dépasse un peu comme les badges
  // Point 624 (27 décembre 2026) : la jauge Vénus tient dans l'encadré : 42 px au lieu de 60, mesuré sur « Faune de Vénus » et sur la carte
  // « Arche de Vénus » corrigée par Julien (même taille sur les deux).
  if (c === "globalparameters" && s === "venus") return 42 / 60;
  // Audit des icônes P7 (20 décembre) : grandes icônes (tuiles, oxygène, température, NT, parti) à 60 px dans un encadré de 60.
  if (c === "tiles" || c === "globalparameters" || c === "parties" || s === "TR") return 1.0;
  if (s === "megacredit") return 58 / 60;   // P4 : M€ à 58 px (comme l'acier de prérequis)
  if (s === "influence") return 1.1;        // P5 : Influence 62 x 66
  if (DIVERS_REQ[s]) return 50 / 60;        // P6 : croix rouge et autres symboles Divers à 50 px
  return 0.97;
}
var _reqNat = 0, _reqMin = 0;   // largeur automatique et largeur minimale au dernier calcul (point 658)
function arrangeReq() {
  var box = reqBoxLayer(); if (!box) return;
  box._px = box.x; box._py = box.y;
  // Ordre d'arrivée dans la case (le premier glissé reste à gauche).
  var icons = reqIcons(box).sort(function (a, b) { var oa = (a._sm && a._sm.o) || a._reqO || 0, ob = (b._sm && b._sm.o) || b._reqO || 0; return oa - ob || a.x - b.x; });
  var cy = box.y + box.height * 0.494;
  icons.forEach(function (l) {
    if (l.type === "production") { l._inReq = true; l.y = Math.round(cy - box.height * 0.85 / 2); arrangeProd(l); return; }
    ensureSm(l);
    var h = Math.round(box.height * reqHF(l));
    // Le fond rouge reste possible dans la case (« en jeu », point 25), sauf pour les paramètres globaux et les PV.
    if (smKind(l) === "gp" || smKind(l) === "vp") l.obg = false;
    l.height = h; l.width = smartWidth(l); l.y = Math.round(cy - h / 2);
    if (smKind(l) === "gp") gpValue(l);
  });
  var txt = reqTextLayer();
  // Point 195 : le texte prend la taille unique, sauf si tu as changé sa taille toi-même (ancien 36 compris, il est mis à jour).
  if (txt) { var fs0 = reqFs(); if (txt.height === 36 || txt.height === 30 || txt.height === txt._autoH) { txt.height = fs0; txt._autoH = fs0; } }
  // Le texte suit les icônes tant que tu ne l'as pas modifié toi-même.
  if (txt && (!txt._autoText && txt._autoText !== "" || txt.data === txt._autoText || /^(max )?1$/.test(txt.data))) { txt.data = reqDefaultText(box, icons); txt._autoText = txt.data; }
  function opOf(l) { return l.obg && l.type === "block" ? 2 * (Number(l.obgSize) || 6) : 0; }
  var total = icons.reduce(function (s2, l) { return s2 + l.width + opOf(l); }, 0) + 6 * Math.max(0, icons.length - 1);
  var tw = 0;
  if (txt && txt.data) { setFont(txt); tw = _mctx.measureText(txt.data).width; }
  // La case prend exactement la longueur de son contenu (elle s'allonge et se raccourcit).
  // Bouts de l'image (dessinés sans déformation) : 70 px à gauche, 26 px de bord à droite, à l'échelle de la hauteur.
  // Session 8, point 254 : le bout jaune (ou rouge) de la case dépasse nettement à droite de la dernière icône (+ 12 % de la hauteur).
  var sc = box.height / 263, padL = Math.round(70 * sc) + 6, padR = Math.round(26 * sc) + 3 + Math.round(box.height * 0.12), gap = (tw && icons.length) ? (affMode(icons[0]) === "chiffre" ? 13 : 6) : 0;   // « max 3 » : un vrai espace
  var genOnly = !tw && icons.length === 1 && src(icons[0]) === "generation";
  if (!tw && !icons.length) box.width = src(box) === "max_big" ? 200 : 147;   // case vide : taille d'origine
  else if (genOnly) box.width = Math.round(box.height * 2.9);   // « Gen N » : une seule longueur, entre l'ancien minimum et l'ancien maximum
  else box.width = Math.max(Math.round(300 * sc), Math.round(padL + tw + gap + total + padR));
  // Point 658 : largeur tirée à la main (E.reqLargeur), gardée tant que le contenu demande la même largeur ; dès qu'il change, retour à l'automatique.
  _reqNat = box.width; _reqMin = Math.max(box.height, Math.round(padL + total + padR + (tw ? 30 : 0)));
  if (box._larg && box._larg.nat === box.width) box.width = Math.max(_reqMin, box._larg.w); else delete box._larg;
  box.lockedRatio = false;
  // Sans texte, les icônes sont centrées dans la partie droite de la case ; la pastille « Gen N » au milieu de l'encadré.
  var x = genOnly ? box.x + (box.width - total) / 2 : tw ? box.x + box.width - padR - total : box.x + padL + (box.width - padL - padR - total) / 2;
  icons.forEach(function (l) {
    var op = opOf(l) / 2;
    l.x = Math.round(x + op);
    if (l.type === "production") followBox(l);
    x += l.width + 2 * op + 6;
  });
  followAsterisks();
  if (txt) {
    var left = box.x + padL, right = icons.length && tw ? icons[0].x - gap : box.x + box.width - padR;
    txt.justify = "center"; txt.x = Math.round((left + right) / 2); txt.width = Math.max(40, Math.round(right - left) + 4);
    txt.y = Math.round(cy + 0.368 * txt.height);
  }
  box._px = box.x; box._py = box.y;
}
// Points 658 et 659 : largeur de l'encadré réglée à la main (poignée du bord droit, champ « largeur ») : la hauteur ne bouge pas, le texte et les
// icônes se recentrent. Champ facultatif _larg { w, nat } ; absent = largeur automatique. Aimant coupé : seul le texte suit (point 259).
E.estPrerequis = function (l) { return !!l && l === reqBoxLayer() && vertical() && (src(l) === "min_medium" || src(l) === "max_big"); };
E.reqLargeur = function (w) {
  var box = reqBoxLayer(), txt = reqTextLayer(); if (!box || !isFinite(Number(w))) return;
  if (magnetOff()) {
    box.width = Math.max(box.height, Math.round(w)); box._px = box.x; box._py = box.y;
    if (!txt) return;
    var g = box.x + Math.round(70 * box.height / 263) + 6, ic = reqIcons(box).map(function (l) { return l.x; }).filter(function (x) { return x > g; });
    var d = ic.length && txt.data ? Math.min.apply(null, ic) - 6 : box.x + box.width - Math.round(26 * box.height / 263) - 10;
    txt.justify = "center"; txt.x = Math.round((g + d) / 2); txt.width = Math.max(40, Math.round(d - g) + 4);
    return;
  }
  delete box._larg; arrangeReq();
  w = Math.max(_reqMin, Math.round(w));
  if (w !== _reqNat) { box._larg = { w: w, nat: _reqNat }; arrangeReq(); }
};
function ensureReqText(defaultData) {
  var txt = reqTextLayer(); if (txt) return txt;
  var box = reqBoxLayer();
  var data = defaultData !== undefined ? defaultData : reqDefaultText(box, box ? reqIcons(box) : []);
  var t2 = addTextBox(data);
  var p = (blockDefaults.text || []).filter(function (x) { return x.label === "Prérequis"; })[0] || { x: 253, y: 133, height: 30 };
  t2.x = p.x; t2.y = p.y; t2.height = reqFs(); t2._autoH = t2.height; t2.width = 120; t2.font = "Prototype"; t2.style = "normal"; t2.weight = "normal";
  t2.color = "#000000"; t2.justify = "center"; t2.role = "req"; t2._appliedPreset = "Prérequis"; t2._autoText = data;
  setName(idOf(t2), ROLE_NAMES.req);
  return t2;
}
function putInReq(id) {
  var l = L(id), box = reqBoxLayer(); if (!l || !box) return false;
  if (l.type === "block" && cat(l) === "VPs") {
    // Fond PV ou chiffre PV : une pastille PV avec sa valeur (« Nécessite d’avoir au moins 5 PV »), négative possible.
    var s0 = src(l), v0 = s0 === "VPnegative" ? -1 : (Number(s0) || 1), bi = idxOf("VPs", "blank");
    var other = reqIcons(box).filter(function (m) { return m !== l && m.type === "block" && cat(m) === "VPs"; })[0];
    if (other) { ensureSm(other); other._sm.v = s0 === "VPnegative" ? -Math.abs(vpValue(other)) : (Number(s0) ? Number(s0) : vpValue(other)); removeLayer(id); arrangeReq(); handleVPChange(true); return true; }
    if (bi >= 0) { l.iNum = bi; if (!blockList[bi].obj) fetchBlock(bi); }
    // Session 2, point 14 : la pastille PV du corps de carte est verrouillée à sa création ; dans l'encadré de
    // prérequis elle doit rester cliquable, sinon sa barre ◀ ▶ n'apparaît jamais.
    var keepV = l._inReq && l._sm && l._sm.v !== undefined;   // déjà dans la case (simple clic) : on garde sa valeur
    l._inReq = true; l.obg = false; l._ar = 1; ensureSm(l); if (!keepV) l._sm.v = v0; l.locked = false;
    var dv = $(id), lk = dv ? dv.querySelector(".layer-lock") : null; if (lk) lk.innerText = "🔓";
  }
  if (l._sm && l._sm.g) leaveProd(l);
  // Même badge (ou même tuile) déjà dans la case : on augmente la quantité au lieu d'ajouter une icône.
  if (l.type === "block" && smKind(l) !== "gp" && smKind(l) !== "one") {
    var same = reqIcons(box).filter(function (m) { return m !== l && m.type === "block" && cat(m) === cat(l) && src(m) === src(l); })[0];
    if (same) { ensureSm(same); ensureSm(l); same._sm.n = (same._sm.n || 1) + (l._sm.n || 1); removeLayer(id); arrangeReq(); return true; }
  }
  if (l.type === "block") ensureSm(l);
  if (!l._inReq && smKind(l) === "mc" && l._sm && l._sm.neg && !l._sm.x) l._sm.perdu = true;   // point 652 : une perte de M€ glissée dans l'encadré
  moveAbove(id, idOf(box));
  if (!l._inReq) { if (l._sm) l._sm.o = nextO(); else l._reqO = nextO(); }
  l._inReq = true; l._auto = false; l._appliedPreset = "Prérequis";
  ensureReqText();
  arrangeReq();
  return true;
}
// Boutons « Corps de carte / Prérequis » du panneau : l'icône rejoint ou quitte la case, qui se recale.
function wrapReqButtons() {
  ["applyGPMode", "applyBodyReqMode"].forEach(function (fn) {
    var orig = window[fn]; if (typeof orig !== "function") return;
    window[fn] = function (layerId, isRequisite) {
      var l0 = L(layerId), deZone = !!(l0 && (l0._inVP || inTopSlot(l0)));   // points 278 et 279
      if (l0 && isRequisite && l0._inVP) { delete l0._inVP; delete l0._vpx; delete l0._vpy; delete l0._vpSig; }
      orig.apply(this, arguments);
      var l = L(layerId); if (!l || E.quiet) return;
      if (isRequisite && reqBoxLayer()) { putInReq(layerId); }
      else if (!isRequisite && l._inReq) { l._inReq = false; arrangeReq(); }
      else if (!isRequisite && deZone) {
        // Retour au corps depuis le rond des PV ou la zone des badges : taille du corps (retenue, sinon celle d'un badge ou
        // d'une ressource du corps), puis la mise en page automatique le range.
        if (l._inVP) { delete l._inVP; delete l._vpx; delete l._vpy; delete l._vpSig; }
        if (l._bodyWidth === undefined && l.type === "block") { l.height = cat(l) === "tags" ? TAG_SMALL : 92; l.width = smartWidth(l); }
        if (l.type === "block" && canSmart(l) && !magnetOff()) { l._auto = true; l._ax = l.x; l._ay = l.y; relayoutAuto(); }
        E.refreshTexts(); fixDescription();
      }
      drawProject();
    };
  });
  // Modifier le texte (ou la case) du prérequis recale la longueur de la case en direct.
  var origUV = window.updateValue;
  window.updateValue = function (th) {
    origUV.apply(this, arguments);
    try {
      if (th.id === "inputwidth" && Number(th.value) > 0 && E.estPrerequis(L(selectedLayerId))) { E.reqLargeur(Number(th.value)); drawProject(); return; }   // point 658
      if (magnetOff()) return;   // point 259 : un texte tapé ou une place changée à la main ne déplace rien d'autre
      var id = th.parentNode.parentNode.parentNode.parentNode.id, l = L(id);
      if (l && (l.role === "req" || (cat(l) === "requisites" && th.id !== "inputwidth"))) { arrangeReq(); drawProject(); }
      // Description ou texte d'action tapé à la main : il reste en 27 et se replace (points 9 et 10).
      // Point 83 : texte d'ambiance d'un Prélude ou d'une corporation : il s'adapte dès la saisie.
      if (l && l.type === "text" && th.id === "inputdata" && !vertical() && id === roles().flavor && E.hzFlavorFit && E.hzFlavorFit()) { E.hzLayoutAll(); drawProject(); }
      if (l && l.type === "text" && th.id === "inputdata" && vertical()) {
        var rr = roles(), isDesc = id === rr.description, isTop = (l.role === "effect" || l.role === "effect2") && BLUE_TOP[E.templateName()];
        if (isDesc || isTop) {
          clearTimeout(E._typeT);
          E._typeT = setTimeout(function () { if (!L(id)) return; if (isDesc) E.autoDescription(id, true); else E.layoutTopRows(); drawProject(); }, 350);
        }
      }
    } catch (e) { console.warn("[TM]", e); }
  };
}

// ---------- Gradient : toujours derrière tout, calé sur l'illustration (point 17) ----------
function artWin(tpl) { return ART[tpl || E.templateName()]; }
function fitGradient(l) {
  var w = artWin(); if (!w || !l) return;
  l.x = w[0] - 4; l.y = w[1] - 26; l.width = w[2] - w[0] + 8; l.height = w[3] + 8 - l.y; l.lockedRatio = false;
}
function fitAllGradients() {
  ids().forEach(function (id) { var l = L(id); if (isGradient(l)) fitGradient(l); });
  orderGradients();
}
// Session 7, point 219 : l'illustration (image qui remplit la fenêtre du modèle) est toujours juste au-dessus de la Base,
// derrière le cadre, même après un changement de modèle (le nouveau cadre était posé dessous et l'image passait devant).
function isArtImage(l, win) {
  if (!isImage(l)) return false;
  if (l._isReference || l._hzLogo || l._logo || l._inconnu) return false;
  // Point 248 : le nom suffit. L'illustration d'une carte importée n'était reconnue qu'à sa place : après un changement de modèle
  // (fenêtre plus basse), elle passait devant le cadre et les illustrations proposées se glissaient dessous.
  if (l._art || /^illustration (générée|importée|déposée|de la carte d.origine)$/.test(l.filename || "")) return true;
  win = win || artWin(); if (!win) return false;
  return Math.abs(l.x - win[0]) < 40 && Math.abs(l.y - win[1]) < 40 && Math.abs(l.width - (win[2] - win[0])) < 60;
}
function orderGradients() {
  var list = $("layerlist"), r = roles(), frame = r.frame ? $(r.frame) : null; if (!frame) return;
  ids().forEach(function (id) {
    if (!isArtImage(L(id))) return;
    var div = $(id); if (div && div.nextSibling !== frame) list.insertBefore(div, frame);
  });
  ids().forEach(function (id) {
    if (!isGradient(L(id))) return;
    var div = $(id);
    if (div.nextSibling !== frame) list.insertBefore(div, frame);
  });
}
function fitImageToArt(l, win) {
  var img = userImageList[l.iNum]; if (!img || !win) return;
  var iw = img.width || l.swidth, ih = img.height || l.sheight;
  // Point 541 : une image cadrée par le site le reste quand le modèle change (sinon elle passait pour « déplacée à la main » et
  // « Optimiser la place » ne la recadrait plus).
  var suit = ["_cadreAuto", "_sujetPos"].filter(function (c) { var p = l[c]; return Array.isArray(p) && [l.x, l.y, l.width, l.height].every(function (v, i) { return Math.abs(v - p[i]) < 1.5; }); });
  // Session 7, point 219 : 3 px de débord de chaque côté (cachés par le cadre), comme l'image générée.
  // Point 129 (14 décembre) : l'image reste ENTIÈRE (rien n'est rogné) ; elle couvre la fenêtre, centrée, et le cadre
  // cache ce qui dépasse : la déplacer ou la zoomer fait voir le reste.
  var B = 3, ww = win[2] - win[0] + 2 * B, wh = win[3] - win[1] + 2 * B, r2 = Math.max(ww / iw, wh / ih);
  var dw = Math.round(iw * r2), dh = Math.round(ih * r2);
  l.x = Math.round(win[0] - B + (ww - dw) / 2); l.y = Math.round(win[1] - B + (wh - dh) / 2); l.width = dw; l.height = dh;
  l.sx = 0; l.sy = 0; l.swidth = iw; l.sheight = ih; l._art = true;
  suit.forEach(function (c) { l[c] = [l.x, l.y, l.width, l.height]; });
}
E.afterAddImage = function (id) {
  var l = L(id); if (!l) return;
  if (!vertical() && E.hzAfterAddImage && E.hzAfterAddImage(id)) { orderGradients(); return; }
  var img = userImageList[l.iNum];
  // Une grande image = l'illustration : elle remplit la fenêtre du modèle sans être déformée.
  if (img && (img.width >= 400 || img.height >= 400)) fitImageToArt(l, artWin());
  orderGradients();
};

// ---------- Point 145 (habillage 9, audit E14) : texte du prérequis « d'office » ----------
// Plus de bouton « Texte du prérequis » : un encadré de prérequis a toujours son calque de texte (vide tant qu'il n'a ni icône
// ni texte tapé : rien ne se dessine). Un clic sur l'encadré ou son texte (pas sur une de ses icônes) ouvre l'écriture sur la carte.
// Point 659 : un double-clic n'importe où dans le prérequis sélectionne l'encadré, avec sa poignée de largeur sur le bord droit. L'écriture
// attend donc un instant, pour laisser passer un double-clic.
// Interactions : icône ajoutée après = le texte tapé reste, à gauche des icônes ; texte automatique (« max », « 5 % »…) tant
// qu'on n'a rien tapé ; icône retirée = le texte tapé reste ; « Sans prérequis » retire l'encadré ET son texte.
E.ensureReqTextVide = function () { var box = reqBoxLayer(); if (!box || !vertical()) return null; var had = !!reqTextLayer(), t = ensureReqText(reqIcons(box).length ? undefined : ""); if (!had) arrangeReq(); return t; };
(function () {
  var cv = document.getElementById("cmcanvas"); if (!cv) return;
  var bas = null, attente = null, DOUBLE = 260;
  cv.addEventListener("mousedown", function (e) {
    clearTimeout(attente);
    var p = getMousePos(e), s = L(selectedLayerId);
    bas = { x: e.clientX, y: e.clientY, poignee: E.estPrerequis(s) && !!getResizeHandle(s, p.x, p.y) };
  }, true);
  cv.addEventListener("dblclick", function (e) {
    var box = reqBoxLayer(), p = getMousePos(e);
    if (e.ctrlKey || !E.estPrerequis(box) || (E.texteEnEdition && E.texteEnEdition())) return;
    if (p.x < box.x || p.x > box.x + box.width || p.y < box.y || p.y > box.y + box.height) return;
    e.stopImmediatePropagation(); clearTimeout(attente);
    deselectAll(); selectId(idOf(box)); drawProject();
  }, true);
  cv.addEventListener("click", function (e) {
    if (e.detail > 1 || (bas && bas.poignee)) return;
    if (e.ctrlKey || e.metaKey || e.shiftKey || !bas || Math.abs(e.clientX - bas.x) + Math.abs(e.clientY - bas.y) > 4) return;
    if (!vertical() || (E.texteEnEdition && E.texteEnEdition())) return;
    // L'encadré d'office est verrouillé : un clic dessus ne sélectionne rien, il ouvre quand même l'écriture.
    var box = reqBoxLayer(), t0 = reqTextLayer(), choisi = selectedLayerId, p = getMousePos(e), dedans = box && !groupSelection.length && p.x >= box.x && p.x <= box.x + box.width && p.y >= box.y && p.y <= box.y + box.height;
    if (!box || (choisi !== idOf(box) && !(t0 && choisi === idOf(t0)) && !(!choisi && dedans))) return;
    var cx = e.clientX, cy = e.clientY;
    attente = setTimeout(function () {
      if (reqBoxLayer() !== box || selectedLayerId !== choisi) return;
      var txt = E.ensureReqTextVide(); if (!txt) return;
      var tid = idOf(txt);
      deselectAll(); selectId(tid); drawProject(); saveToHistory();
      if (E.ouvrirTexteSurCarte) E.ouvrirTexteSurCarte(tid, cx, cy);
    }, DOUBLE);
  }, false);
})();
