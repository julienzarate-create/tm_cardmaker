"use strict";
// ---------- Description : réglage automatique (point 15) ----------
// Point 205 : le cadre garde toute la largeur disponible (plus de rétrécissement pour équilibrer les lignes).
// Point 805 (2 janvier 2027, remplace ce choix) : une description CENTRÉE est resserrée d'office à la largeur la plus étroite qui garde son
// nombre de lignes (lignes équilibrées, pas de mot seul sur la dernière), comme Julien le faisait à la main sur 34 cartes. Jamais un texte
// aligné à gauche ou à droite, jamais un cadre réglé à la main (il ne passe pas par ici).
function balanceCentered(d) { if (d.justify === "center" && !d._frame && vertical() && !texteDAttente(d)) resserrerLignes(d, 240); return d; }
// Texte d'exemple d'un modèle vide (« Description de la carte : ajoute des icônes ici… », « Effet : lorsque… ») : laissé tel quel.
function texteDAttente(t) {
  var d = String(t.data || "").replace(/^\(|\)$/g, ""), brut = String(t.data || "");
  try {
    return [DESC_PLACEHOLDERS, EFFECT_PLACEHOLDERS, knownTexts("description"), knownTexts("effect_action")].some(function (l) { return l.indexOf(d) >= 0 || l.indexOf(brut) >= 0; });
  } catch (e) { return false; }
}
// Place la description centrée entre x0 et x1, haut du texte en « top ». Renvoie le bas du texte.
// Point 2 (13 décembre) : alignement gauche / centré / droite choisi dans le panneau (d._align) ou lu à l'import.
// Sans choix : texte centré sous les icônes, et aligné à gauche quand il est à côté des icônes (cartes officielles).
function alignFor(d, side) { return d._align === "left" || d._align === "right" || d._align === "center" ? d._align : side ? "left" : "center"; }
function putDesc(d, x0, x1, top, side) {
  delete d._flow;
  var al = alignFor(d, side);
  d.justify = al; d.width = Math.max(120, Math.round(x1 - x0));
  d.x = Math.round(al === "left" ? x0 : al === "right" ? x0 + d.width : (x0 + x1) / 2);
  var w0 = d.width, b;
  function poser() {
    delete d._flow; d.y = Math.round(top + d.height * 0.75);
    b = E.textBounds(d);
    d.y = Math.round(d.y + (top - b.y));   // le haut des lettres tombe pile sur « top »
    b = E.textBounds(d);
  }
  balanceCentered(d); poser();
  // Point 805 : là où le texte contourne un obstacle (rond des PV, encoche), le resserrer peut lui coûter une ligne : il reprend alors toute sa largeur.
  if (d.width < w0) { var w1 = d.width, n1 = lignesReelles(d); d.width = w0; poser(); if (n1 <= lignesReelles(d)) { d.width = w1; poser(); } }
  return b.y + b.h;
}
function lignesReelles(t) { try { return E.lignesPosees(t).length; } catch (e) { return countLines(t); } }
E.lignesReelles = lignesReelles;
// ---------- Taille commune des icônes du corps de carte (session 2, points 2 et 3) ----------
// Chaque icône garde sa taille de base (_defW/_defH : taille officielle, × réglage fin du bouton −/+).
// Toutes les icônes du corps sont affichées à « base × facteur commun » : jamais de tailles qui dérivent.
function bodyIconIds() {
  return ids().filter(function (id) {
    var l = L(id); if (!l || l._inReq || l._inVP || (l._sm && l._sm.g) || isAst(l) || topRowOf(l) || l.role === "req") return false;
    var isBar = l.type === "block" && cat(l) === "misc" && src(l) === "bar" || flecheRang(l);
    if (!(isIcon(l) || l.type === "production" || isBar || isOrL(l))) return false;
    var c = cat(l); if (c === "VPs" || c === "requisites" || c === "templates" || c === "icons_extensions") return false;
    if (c === "tags" && inTagZone(l.x + l.width / 2, l.y + l.height / 2)) return false;
    if (E._corps && E._corps[id]) return true;   // point 719
    var rc = rectOf(l); if (!rc || rc.y + rc.h < bodyTop() - 20 || rc.y > 1060) return false;
    return true;
  });
}
function bodyF() { var b = aLayers.dragdropdiv0; return (b && b._bodyF ? b._bodyF : 1) * (b && b._rangF ? b._rangF : 1); }   // `_rangF` : point 810
function ensureDef(l) {
  if (l._defW && l._defH) return;
  if (l._natW && l._natH) { l._defW = l._natW; l._defH = l._natH; }
  else { var f = bodyF(); l._defW = Math.round(l.width / f); l._defH = Math.round(l.height / f / (typeof vertK === "function" ? vertK(l) : 1)); }   // point 217 : hauteur d'UNE icône
  delete l._natW; delete l._natH;
}
function sizeIcon(l, f) {
  if (l.type === "production") { if (!l._manual) { var nh = Math.round(BODY_H * (l._uf || 1) * f); if (l._H !== nh) { l._H = nh; arrangeProd(l); } } return; }
  ensureDef(l);
  if (l._gW && l._gH) { l.height = l._gH; l.width = l._sm ? smartWidth(l) : l._gW; return; }   // redimensionnée en groupe : reste ainsi jusqu'à « Harmoniser » (point 100)
  var ow = l.width, oh = l.height, cx = l.x + ow / 2, cy = l.y + oh / 2;
  l.height = Math.max(8, Math.round(l._defH * f));
  if (l._sm && typeof vertUnit === "function") l.height = vertUnit(l, l.height);   // point 217 : icônes empilées
  l.width = l._sm ? smartWidth(l) : Math.max(4, Math.round(l._defW * f));
  l._sw = l.width;
  if (stillAuto(l)) return;                       // rangées automatiques : relayoutAuto les replace
  l.x = Math.round(cx - l.width / 2); l.y = Math.round(cy - l.height / 2);
}
function applyBodyF(f) {
  var b = aLayers.dragdropdiv0; if (b) { b._bodyF = f; delete b._rangF; }
  bodyIconIds().forEach(function (id) {
    var l = L(id), wasAuto = stillAuto(l);
    sizeIcon(l, f);
    if (wasAuto) { l._ax = l.x; l._ay = l.y; }
  });
}
E.applyBodyF = applyBodyF;
// ---------- Versions d'« Harmoniser » (session 2, point 56 ; session 5, point 185) ----------
// Point 185 (Julien) : moins de versions, mais toutes différentes et vues sur des cartes officielles.
// Retirées : « Icônes à droite » (aucune carte officielle), « Texte au-dessus des icônes », et les doublons
// (« Icônes à gauche, grandes », « Une seule ligne, texte prioritaire », « Aéré »).
var HMODES = [null,
  { n: "Équilibré" },
  { n: "Icônes prioritaires", big: 1 },
  { n: "Icônes à gauche, texte à droite", align: "left", col: 0.42 },
  { n: "Une seule ligne", single: 1 },
  { n: "Espacement harmonieux", harmo: 1 }];   // point 673 : E.espacer, appelé à la fin d'« Harmoniser »
// Point 40 (après PR 43) : la version « Compact » est retirée. Les icônes restent à leur taille native dans toutes les
// versions ; elles ne rapetissent que s'il manque de la place (dernier recours, signalé par un message).
var HM_N = HMODES.length - 1;
function hmIndex() { var b = aLayers.dragdropdiv0; return b && b._hmode >= 1 && b._hmode <= HM_N ? b._hmode : 1; }
function hm() { return HMODES[hmIndex()]; }
E.hmCount = HM_N;
E.hmIndex = hmIndex;
var DESC_H = 28;   // RÈGLE CAPITALE (Julien) : description, action et effet toujours en 28 (point 205, habillage 17 : mesuré sur le scan de Carbon Nanosystems, 27,6-27,7 ; avant 27), réduits seulement si rien d'autre ne marche (point 9).
var FLAVOR_H = 28; // Texte d’ambiance : 28 (point 207, habillage 17 ; avant 27, point 68 ; avant 26, session 6, point 199).
// ---------- Texte qui contourne les icônes (session 2, points 57 et 58) ----------
// Chaque ligne a sa propre largeur : la plus grande plage libre de sa hauteur (entre les icônes, la boîte de
// production, la pastille PV…), et le texte est centré dans cette plage.
function flowKey(d) { return [d.data, d.height, d.lineSpace, d.font, d.style, d.weight, d.width, d.caps ? 1 : 0].join("|"); }
E.flowLines = function (d) {
  var f = d && d._flow; if (!f || f.key !== flowKey(d)) return null;
  var dx = d.x - f.x0, dy = d.y - f.y0;
  return f.lines.map(function (ln) { return { t: ln.t, cx: ln.cx + dx, by: ln.by + dy }; });
};
// Point 303 (24 décembre 2026) : une ligne ne se resserre que si elle croise vraiment l'élément en hauteur, et l'écart demandé (m)
// se mesure depuis son bord réel : rond des PV, badge et pièce M€ (ronds), tuile (hexagone), ou rectangle pour le reste. Écart
// négatif : l'élément est rétréci d'autant, comme avant. Demi-largeur interdite entre y0 et y1 (null : pas de croisement).
var EVIT_VERT = 5;   // vide gardé au-dessus et au-dessous d'une icône rectangulaire
function corde(o, y0, y1) {
  var neg = Math.min(o.m, 0), ry = o.r + neg; if (ry <= 0 || y0 >= o.cy + ry || y1 <= o.cy - ry) return null;
  var dy = Math.abs(Math.max(y0, Math.min(y1, o.cy)) - o.cy);
  return (o.hex ? (o.hex + neg) * Math.min(1, 2 * (1 - dy / ry)) : Math.sqrt(Math.max(0, ry * ry - dy * dy))) + Math.max(o.m, 0);
}
// Obstacle du texte pour un calque et son rectangle r.
function obstacleDe(l, r, m) {
  var c = cat(l), k = r.w / r.h, seul = l.type === "block" && !l.obg && !(l._sm && (l._sm.x || l._sm.n > 1));
  if (seul && (c === "tags" || src(l) === "megacredit") && k > 0.93 && k < 1.07) return { circ: true, cx: r.x + r.w / 2, cy: r.y + r.h / 2, r: r.h / 2, m: m };
  if (seul && c === "tiles" && k > 0.82 && k < 0.93) return { circ: true, hex: r.w / 2, cx: r.x + r.w / 2, cy: r.y + r.h / 2, r: r.h / 2, m: m };
  if (c === "VPs" && k > 0.9 && k < 1.1) return { circ: true, cx: r.x + r.w / 2, cy: r.y + r.h / 2, r: r.h * 0.47, m: m };   // PV libre
  var v = Math.min(m, EVIT_VERT); return { x: r.x - m, y: r.y - v, w: r.w + 2 * m, h: r.h + 2 * v };
}
function spansAt(x0, x1, y0, y1, obs) {
  var sp = [[x0, x1]];
  obs.forEach(function (o) {
    // Point 106 : pastille PV ronde : on suit son arrondi (corde du cercle à la hauteur de la ligne), plus la marge.
    if (o.circ) {
      var hw = corde(o, y0, y1); if (hw === null) return;
      o = { x: o.cx - hw, y: y0, w: o.vp ? 2000 : 2 * hw, h: y1 - y0 };
    }
    if (o.y >= y1 || o.y + o.h <= y0) return;
    var ns = [];
    sp.forEach(function (s0) {
      if (o.x + o.w <= s0[0] || o.x >= s0[1]) { ns.push(s0); return; }
      if (o.x > s0[0]) ns.push([s0[0], o.x]);
      if (o.x + o.w < s0[1]) ns.push([o.x + o.w, s0[1]]);
    });
    sp = ns;
  });
  return sp;
}
// Met le texte d en lignes dans le rectangle R en évitant les rectangles obs. Renvoie { lines, bottom, fits, rest }.
// snap : une ligne bloquée reprend juste sous l'obstacle qui la gêne (au lieu d'avancer par tiers de ligne).
function nextFree(y, y1, obs) {
  var nb = Infinity;
  obs.forEach(function (o) {
    var ry = o.circ ? o.r + Math.min(o.m, 0) : 0, t = o.circ ? o.cy - ry : o.y, b = o.circ ? o.cy + ry : o.y + o.h;
    if (t < y1 && b > y && b < nb) nb = b;
  });
  return nb;
}
function flowIn(d, R, obs, top, minSpan, side, snap) {
  setFont(d);
  var al = alignFor(d, side);
  var h = Number(d.height) || DESC_H, lh = h + (Number(d.lineSpace) || 0), asc = h * 0.75, out = [], y = top !== undefined ? top : R.y;
  var paras = capsText(d, d.data).split("\n").map(function (p0) { return p0.split(" ").filter(function (w) { return w !== ""; }); });
  var pi = 0, words = paras[0] || [], guard = 0;
  // Point 117 (habillage 7) : début de texte en gras (phrase des PV à fond rouge) : ses mots sont mesurés en gras.
  var g0 = E.grasAuto ? E.grasAuto(d) : null, nGras = 0, pris = 0;
  if (g0) { var avant = String(d.data).slice(0, g0[0]); if (avant.indexOf("\n") < 0) nGras = String(d.data).slice(0, g0[1]).split(" ").filter(function (w) { return w !== ""; }).length; }
  var fN = _mctx.font, fB = fN.replace(/^(\S+) \S+ /, "$1 bold ");
  function larg(ws) {
    if (pi > 0 || pris >= nGras) return _mctx.measureText(ws.join(" ")).width;
    var nb = Math.max(0, Math.min(ws.length, nGras - pris)), w = 0;
    if (nb) { _mctx.font = fB; w += _mctx.measureText(ws.slice(0, nb).join(" ") + (nb < ws.length ? " " : "")).width; _mctx.font = fN; }
    if (nb < ws.length) w += _mctx.measureText(ws.slice(nb).join(" ")).width;
    return w;
  }
  while (pi < paras.length && guard++ < 400) {
    if (!words.length) { pi++; words = paras[pi] || []; if (pi < paras.length && !words.length) y += lh; continue; }
    if (y + h > R.y + R.h + 0.5) break;
    var sp = spansAt(R.x, R.x + R.w, y, y + h * 1.02, obs), best = null;
    sp.forEach(function (s0) { if (!best || s0[1] - s0[0] > best[1] - best[0]) best = s0; });
    if (!best || best[1] - best[0] < (minSpan || 110)) { var st0 = Math.max(6, Math.round(lh / 3)); y += snap ? Math.max(1, Math.min(st0, Math.ceil(nextFree(y, y + h * 1.02, obs) - y))) : st0; continue; }
    var line = [];
    while (words.length) {
      var tr = line.concat([words[0]]);
      if (larg(tr) <= best[1] - best[0] - 4 || !line.length && larg([words[0]]) > best[1] - best[0] - 4 && best[1] - best[0] >= R.w * 0.9) line.push(words.shift());
      else break;
    }
    if (!line.length) { y += Math.max(6, Math.round(lh / 3)); continue; }
    var lt = line.join(" "), lw = larg(line);
    if (pi === 0) pris += line.length;
    out.push({ t: lt, cx: Math.round(al === "left" ? best[0] + 2 + lw / 2 : al === "right" ? best[1] - 2 - lw / 2 : (best[0] + best[1]) / 2), by: Math.round(y + asc) });
    y += lh;
  }
  var rest = words.length || pi < paras.length - 1;
  var bottom = out.length ? out[out.length - 1].by + h * 0.22 : y;
  return { lines: out, bottom: bottom, fits: !rest && bottom <= R.y + R.h + 0.5, top: out.length ? out[0].by - asc : y };
}
function applyFlow(d, res, cx, w, side) {
  var al = alignFor(d, side);
  d.justify = al; d.width = Math.round(w);
  // Point 239 : texte encadré : position exacte (sans arrondi), sinon le cadre glissait d'un pixel à chaque clic.
  var _x = al === "left" ? cx - w / 2 : al === "right" ? cx + w / 2 : cx;
  d.x = d._frame ? _x : Math.round(_x);
  d.y = res.lines.length ? res.lines[0].by : d.y;
  d._flow = { key: flowKey(d), x0: d.x, y0: d.y, lines: res.lines };
}
// Point 106 (14 décembre) : « Tolérance d'évitement » réglable dans la fenêtre du calque (boutons − / +) : la marge
// gardée autour des icônes et de la pastille PV. Plus petite = texte plus près ; plus grande = retour à la ligne plus tôt.
var EVIT_DEF = 8, EVIT_MIN = -12, EVIT_MAX = 40, EVIT_STEP = 4;
function evitOf(d) { return d && d._evit !== undefined && isFinite(Number(d._evit)) ? Number(d._evit) : null; }
// Point 193 : « Évitement des bords de carte » (calque._evitBord, 0 par défaut = comme avant) : retrait de la zone de texte
// à gauche et à droite, indépendant de l'évitement des icônes.
// Point 170 (habillage 12) : valeurs négatives permises (jusqu'à -60 px de chaque côté) : la zone de texte s'élargit et le
// texte peut dépasser le bord de la zone grise, jusque sur le bord de la carte.
var EVIT_BORD_DEF = 0, EVIT_BORD_MIN = -60, EVIT_BORD_MAX = 60;
function evitBordOf(d) { var v = d && d._evitBord !== undefined ? Number(d._evitBord) : 0; return isFinite(v) ? Math.max(EVIT_BORD_MIN, Math.min(EVIT_BORD_MAX, v)) : 0; }
function retraitBords(R, d) {
  var b = evitBordOf(d); if (!b) return R;
  var w = Math.max(60, R.w - 2 * b);
  return { x: R.x + (R.w - w) / 2, y: R.y, w: w, h: R.h };
}
function vpCircleObs(m) {
  var v = vpLayer(); if (!v) return null;
  var w = Number(v.width) || 0, h = Number(v.height) || w;
  return { circ: true, vp: true, cx: v.x + w / 2, cy: v.y + h / 2, r: Math.min(w, h) * 0.47, m: m };
}
// Mise en page automatique : jamais à moins de 4 px du rond des PV (un cadre réglé à la main suit l'écart demandé, même négatif).
function videVP(d) { var ev = evitOf(d); return Math.max(4, ev === null ? EVIT_DEF : ev); }
// Rectangles des icônes à éviter (marge d'environ un espace entre icônes).
function flowObstacles(exceptId, m) {
  m = m === undefined ? 16 : m;
  var out = obstacleIds([exceptId]).map(function (i) { return obstacleDe(L(i), rectOf(L(i)), m); });
  var co = vpBox() ? vpCircleObs(videVP(L(exceptId))) : null; if (co) out.push(co);
  return out.concat(edgeRects(m));   // point 291 : le texte évite aussi les logos d'extension du bord gauche
}
// Description qui coule dans toute la zone grise, autour des icônes (point 57).
function flowDesc(d, z, exceptId) {
  var ev = evitOf(d), obs = flowObstacles(exceptId, ev === null ? undefined : ev < 0 ? ev + 4 : ev);
  // L'onglet FAN MADE descend au centre du haut de la zone.
  obs.push({ x: TAB_L, y: z.top - 60, w: TAB_R - TAB_L, h: z.topCenter - z.top + 60 });
  var R = retraitBords({ x: z.left, y: z.top, w: z.right - z.left, h: z.bottom - z.top }, d);
  // Une ligne n'est posée que dans une plage d'au moins un tiers de la largeur (pas de mot isolé dans un coin).
  var res = flowIn(d, R, obs, z.top, Math.max(110, R.w * 0.34));
  if (!res.fits) return false;
  applyFlow(d, res, (z.left + z.right) / 2, z.right - z.left);
  return true;
}
// Encadré réglé à la main = limite stricte (point 58) : le texte coule dedans autour des icônes qui le touchent ;
// s'il ne tient pas, l'interligne baisse (4 -> 0) puis la police (28 -> 22). Toujours rien : contour rouge.
// Point 794 (1er janvier 2027) : style « Texte de règle » de la description, comme sur les cartes officielles sans icône (006, 066, 110,
// 111, 192) : gros, gras, majuscules, sans parenthèses, centré, police du texte officiel. Champ facultatif `_regle` sur le calque de la
// description = { h, ls, al } : ce qu'il faut remettre quand on enlève le style ; absent = description normale. Le texte lui-même n'est pas
// mis en majuscules dans le fichier (champ `caps` du point 69 : affichage seulement). Taille : REGLE_STEPS, la plus grande qui tient, puis
// les tailles habituelles d'une description.
var REGLE_STEPS = [35, 33, 31, 30];
// Point 796 : carte tout juste lue (import, « Ajouter une carte et l'optimiser ») dont le corps ne porte que des boîtes de production : la boîte
// et la description sont rangées par le site (boîte à gauche et texte à côté quand la place le permet, sinon texte dessous), texte à 28,
// au lieu de garder des places lues approximativement sur l'image. Jamais sur une carte rouverte.
E.boiteEtDescription = function () {
  if (!vertical() || magnetOff()) return false;
  var r = roles(), d = r.description ? L(r.description) : null; if (!d || d._regle || !String(d.data || "").trim()) return false;
  var ic = bodyIconIds().map(L); if (!ic.length || ic.some(function (l) { return l.type !== "production" || l._manual || l.locked; })) return false;
  ic.forEach(function (l) { l._auto = true; l._ax = l.x; l._ay = l.y; });
  delete d._frame; delete d._flow; delete d._overflow; delete d._align; d.height = E.tailleVoulue(d); d.lineSpace = 4;
  relayoutAuto(); followAsterisks();
  return E.autoDescription(r.description, true);
};
// Point 796 : texte d'action / d'effet centré sur la carte, à la largeur la plus étroite qui garde le même nombre de lignes (lignes de
// longueur voisine, loin des bords), comme Julien le règle à la main (OF070, OF071, OF073). Seulement à la lecture d'une carte.
// Point 805 (2 janvier 2027) : ce calage est fait D'OFFICE à chaque rangement de la ligne du haut (appel `sansMarque` de layoutTopRows) sur
// toute carte née depuis ce lot, lue, ou rangée d'office à sa première ouverture : champ facultatif `_caleTout` sur le fond de carte
// (E.calerTout). Une carte plus ancienne garde ses textes d'effet tels quels (seul `_cale`, posé à la lecture, y compte).
E.calerTout = function () { var b = aLayers.dragdropdiv0; if (b && vertical()) b._caleTout = 1; };
E.calerTexteEffet = function (t, sansMarque) {
  if (!t || t.type !== "text" || t._frame || !vertical()) return false;
  if ((t.justify || "center") !== "center") return false;
  if (!sansMarque) t._cale = true;
  t.x = 413; t.width = TEXT_W; delete t._flow;
  if (!sansMarque || !texteDAttente(t)) resserrerLignes(t, 380);
  return true;
};
// Points 796 et 805 : la largeur la plus étroite qui garde le même nombre de lignes : les lignes ont alors des longueurs voisines, et le
// dernier mot ne reste pas seul sur sa ligne. Le centre du texte ne bouge pas. Texte d'une ligne : rien à faire.
function resserrerLignes(t, min) {
  delete t._flow;
  var w0 = Math.round(Number(t.width)), n = countLines(t), best = w0; if (n < 2 || !(w0 > min)) return false;
  for (var w = w0 - 12; w >= min; w -= 12) { t.width = w; if (countLines(t) !== n) break; best = w; }
  t.width = best;
  // Si le texte change ensuite sans être remis en page, il reprend sa largeur d'avant (voir wrapLines, js/ergo/base.js). Marque le temps de la
  // page seulement (jamais écrite dans le RAW).
  if (best < w0) Object.defineProperty(t, "_serre", { value: { k: cleSerre(t), w: best, w0: w0 }, enumerable: false, writable: true, configurable: true });
  return best < w0;
}
E.resserrerLignes = resserrerLignes;
// Carte tout juste lue : chaque texte d'action / d'effet des lignes du haut est calé (jamais un encadré réglé à la main), puis les lignes rangées.
E.calerTextesEffet = function () {
  if (!vertical() || magnetOff()) return false;
  E.calerTout();
  var rows = topRows(), n = 0; if (!rows.length) return false;
  topTextFor(rows).forEach(function (t) { if (t && !t._frame && !t.locked && (t.justify || "center") === "center") { t._cale = true; n++; } });
  if (n) E.layoutTopRows();
  return n > 0;
};
function sansParen(t) { t = String(t || "").trim(); return /^\([^()]*\)$/.test(t) ? t.slice(1, -1).trim() : t; }
E.texteRegleOn = function (l) { return !!(l && l._regle); };
E.texteRegle = function (id, on) {
  var r = roles(); id = id || r.description; var d = L(id); if (!d || d.type !== "text" || !vertical() || !!d._regle === !!on) return false;
  var auto = d._autoText !== undefined && d.data === d._autoText;
  if (on) {
    d._regle = { h: Number(d.height) || DESC_H, ls: Number(d.lineSpace) || 0, al: d._align || d.justify || "center" };
    setCaps(d, true); d.data = sansParen(d.data); d._align = "center"; d.justify = "center"; d.height = REGLE_STEPS[0]; d.lineSpace = 4;
  } else {
    var av = d._regle; delete d._regle;
    setCaps(d, false); d.data = E.paren(d.data); d._align = av.al; d.justify = av.al; d.height = E.tailleVoulue(d); d.lineSpace = 4;
  }
  if (auto) d._autoText = d.data;
  delete d._flow;
  // Point 809 : le même style sur un texte d'action ou d'effet (OF110) : « Action : » reste écrit, en majuscules comme le reste.
  var gR = d.role || guessRole(d), effet = gR === "effect" || gR === "effect2";
  if (!magnetOff()) { if (d._frame) fitFrame(d, id); else if (effet) E.layoutTopRows(); else E.autoDescription(id, true); }
  return true;
};
// Carte sans aucune icône dans le corps ni rangée d'action / d'effet, avec une description écrite : le style se met d'office (import,
// « Ajouter une carte et l'optimiser »). Jamais sur une carte rouverte : les cartes existantes ne changent pas seules.
E.texteRegleAuto = function () {
  if (!vertical()) return false;
  var r = roles(), d = r.description ? L(r.description) : null; if (!d || d._regle || !String(d.data || "").trim()) return false;
  if (knownTexts("description").concat(DESC_PLACEHOLDERS).indexOf(d.data) >= 0) return false;
  if (bodyIconIds().length || topRows().length) return false;
  // Une description qui ne dit que le prérequis (« L’oxygène doit être de 5 % ou moins. ») ou les PV n'est pas une règle : elle reste en petit.
  var phrases = sansParen(d.data).split(/[.!?]+\s*/).filter(function (p) { return p.trim(); });
  if (!phrases.some(function (p) { return !/^\s*(Nécessite|Requiert)\b|\b(doit|doivent) être\b|^\s*\d+ PV\b/i.test(p); })) return false;
  return E.texteRegle(r.description, true);
};
var FRAME_STEPS = [[28, 4], [28, 3], [28, 2], [28, 1], [28, 0], [27, 0], [26, 0], [25, 0], [24, 0], [23, 0], [22, 0]];
function fitFrame(d, id, R) {
  if (!d || !d._frame) return false;
  id = id || idOf(d);
  R = R || E.frameRect(d, true);   // point 286 : position exacte
  var g = d.role || guessRole(d);
  var obs = [], ev = evitOf(d), m = ev === null ? EVIT_DEF : ev;
  ids().forEach(function (oid) {
    if (oid === id) return;
    var l = L(oid); if (!l || l.type === "text" || l.type === "base" || l.type === "line" || isImage(l) || isGradient(l) || isFrame(l)) return;
    var c = cat(l); if (c === "templates" || c === "icons_extensions") return;
    if (c === "VPs" && !l._pvLibre) return;   // point 303 : le rond des PV est ajouté plus bas avec sa forme (avant : aussi son carré) ; point 120 : un PV libre est un obstacle
    var r = rectOf(l); if (!r || !inter(r, R)) return;
    if (r.w > R.w * 1.5 && r.h > R.h * 1.5) return;   // grand fond derrière tout le cadre
    obs.push(obstacleDe(l, r, m));
  });
  if (vpBox() && (g === "description" || inter(rectOf(vpLayer()), R))) { var co = vpCircleObs(m); if (co) obs.push(co); }
  edgeRects(m).forEach(function (er) { if (inter(er, R)) obs.push(er); });   // point 291
  // Point 107 (14 décembre) : on n'écrit que sur la zone grise. Le cadre pointillé peut dépasser (point 105 : son haut
  // monte jusqu'au bas du dessin), mais le texte évite les bords de couleur, la bande et l'onglet FAN MADE, le petit
  // rectangle de numérotation, le texte d'ambiance et sa ligne.
  var flowR = R;
  if (vertical() && (g === "description" || g === "effect" || g === "effect2")) {
    var gx0 = Math.max(R.x, SIDE_L), gx1 = Math.min(R.x + R.w, SIDE_R);
    flowR = { x: gx0, y: R.y, w: Math.max(40, gx1 - gx0), h: R.h };
    if (g === "description") {
      var bt = bodyTop(), rl = roles();
      // Carte optimisée (« Optimiser la place ») : bords exacts de la zone grise, mesurés sur les modèles.
      var exact = E.placeOptimisee && E.placeOptimisee(), hTab = exact ? E.grisBas(TAB_L, TAB_R) + 4 - bt : 42, hNum = exact ? E.grisBas(NOTCH_X0 + 6, 735) + 4 - bt : NOTCH_H;
      var bt2 = exact ? bt - 30 : bt + 2;
      if (flowR.y < bt2) { flowR.h -= bt2 - flowR.y; flowR.y = bt2; }
      obs.push({ x: TAB_L, y: bt - 60, w: TAB_R - TAB_L, h: 60 + hTab });          // onglet FAN MADE
      obs.push({ x: NOTCH_X0, y: bt - 60, w: 400, h: 60 + hNum });            // petit rectangle de numérotation
      var fl = rl.flavor ? L(rl.flavor) : null, ln = rl.line ? L(rl.line) : null;
      var yb = Math.min(ln ? ln.y - 4 : 1e4, fl && String(fl.data || "").trim() ? E.textBounds(fl).y - 6 : 1e4);
      if (flowR.y + flowR.h > yb) flowR.h = Math.max(30, yb - flowR.y);
    }
  }
  flowR = retraitBords(flowR, d);
  var done = null, wasOver = !!d._overflow;
  // Pas de mot isolé dans un coin (à côté de l'onglet FAN MADE, par exemple) : une ligne demande un tiers de la largeur.
  var minS = flowR !== R ? Math.max(110, Math.min(flowR.w * 0.34, 240)) : undefined;
  var pas = d._regle && (g === "description" || g === "effect" || g === "effect2") ? REGLE_STEPS.map(function (h) { return [h, 4]; }).concat(FRAME_STEPS) : FRAME_STEPS;   // point 794
  // Point 812 : taille choisie à la main : elle est gardée, seul l'interligne se resserre ; si le texte ne tient pas, contour rouge.
  var tm = g === "description" || g === "effect" || g === "effect2" ? E.tailleMain(d) : 0;
  if (tm) pas = [4, 3, 2, 1, 0].map(function (ls) { return [tm, ls]; });
  for (var k = 0; k < pas.length && !done; k++) {
    d.height = pas[k][0]; d.lineSpace = pas[k][1];
    var res = flowIn(d, flowR, obs, flowR.y, minS, undefined, true);
    if (res.fits) {
      // Centré en hauteur dans le cadre quand il reste de la place.
      var pad = Math.floor((flowR.y + flowR.h - res.bottom) / 2);
      if (pad > 2) { var r2 = flowIn(d, flowR, obs, flowR.y + pad, minS, undefined, true); if (r2.fits) res = r2; }
      done = res;
    }
  }
  d._overflow = !done;
  if (!done) { d.height = tm || 22; d.lineSpace = 0; done = flowIn(d, { x: flowR.x, y: flowR.y, w: flowR.w, h: 4000 }, obs, flowR.y, minS, undefined, true); }
  applyFlow(d, done, R.x + R.w / 2, R.w);
  var tb = E.textBounds(d);
  d._frame = { h: R.h, dy: R.y - tb.y, ty: R.y - Number(d.y) };   // points 239 et 286 : écart exact, le haut du cadre ne dérive plus
  if (d._overflow && !wasOver && !E.quiet && !E._silentHarmo && typeof toast === "function") toast("Le texte ne tient pas dans son cadre, même serré et réduit : raccourcis la phrase ou agrandis le cadre.");
  return !d._overflow;
}
// Point 2 (13 décembre), revu au point 281 : l'alignement (menu du panneau, trois boutons, raccourcis à droite de la carte) ne
// change que les lignes à l'intérieur du cadre : le cadre, les autres textes et les icônes ne bougent pas. Le choix est gardé
// (_align) et la mise en page automatique le respecte.
E.setAlign = function (id, v) {
  var l = L(id); if (!l || !E.textHasHandles(l)) return false;
  var g = l.role || guessRole(l), f = E.frameRect(l, true), suivi = !l._frame && g === "description" && vertical() && !!E.flowLines(l), y = l.y;
  if (g === "description" || g === "effect" || g === "effect2" || g === "flavor") l._align = v;
  poserJustify(l, v, f);
  delete l._flow;
  if (l._frame && g !== "flavor" && g) fitFrame(l, id);
  // Texte qui contourne les icônes, sans cadre réglé à la main : mêmes lignes, chacune calée dans sa place libre.
  else if (suivi && !flowDesc(l, bodyZone(), id)) { poserJustify(l, v, f); l.y = y; delete l._flow; }
  return true;
};
function poserJustify(l, v, f) { l.justify = v; l.x = v === "left" ? f.x : v === "right" ? f.x + f.w : f.x + f.w / 2; }   // point 239 : sans arrondi (le cadre ne bouge pas)
// Point 13 (13 décembre) : un cadre de texte réglé à la main reste dans SA zone grise : jamais sur le bandeau du titre,
// l'onglet FAN MADE ou l'illustration, jamais sur le texte d'ambiance et sa ligne, jamais hors de la carte.
// Cartes bleues : la zone du haut (action / effet) et celle du bas (description) ont chacune leur limite.
E.frameLimits = function (layer) {
  if (!layer || !vertical()) return null;
  var g = layer.role || guessRole(layer);
  // Point 80 (14 décembre) : zones agrandies. Cartes bleues, zone du haut : quelques pixels de plus de chaque côté.
  if (g === "effect" || g === "effect2") { var bt = BLUE_TOP[E.templateName()]; if (!bt) return null; return { x0: SIDE_L - 10, x1: SIDE_R + 10, y0: 222, y1: bt[1] + 30, tab: null }; }
  // Point 201 (habillage 16) : cadre du texte d'ambiance réglé à la main : de la carte (bords gauche et droit), sous le bas
  // de la zone de description possible (120 px au-dessus de sa ligne), jusqu'au liseré du bas.
  if (g === "flavor") { var lnF = roles().line ? L(roles().line) : null; return { x0: FRAME_L, x1: FRAME_R, y0: (lnF ? lnF.y : ligneY()) - 120, y1: FLAVOR_FRAME_Y1, tab: null, notch: null }; }
  if (g !== "description") return null;
  // Description : jusque sur le liseré vert (marge d'impression minimale), du bas du cadre central à la ligne d'ambiance,
  // en évitant le petit rectangle en haut à droite de la zone grise.
  // Point 105 (14 décembre) : le HAUT du cadre monte jusqu'au bas du dessin (par-dessus la bande FAN MADE) ; le texte,
  // lui, évite la bande, l'onglet et le petit rectangle (point 107, dans fitFrame).
  var z = bodyZone(), r = roles(), ln = r.line ? L(r.line) : null, bt0 = bodyTop(), art = ART[E.templateName()];
  return { x0: FRAME_L, x1: FRAME_R, y0: art ? art[3] : bt0 + 2, y1: ln ? ln.y - 4 : z.bottom, tab: null, notch: null };
};
var FRAME_L = 40, FRAME_R = 786, NOTCH_X0 = 684, NOTCH_H = 40;
E.clampFrame = function (layer, f) {
  var lim = E.frameLimits(layer); if (!lim || !f) return f;
  var x0 = Math.max(lim.x0, f.x), x1 = Math.min(lim.x1, f.x + f.w);
  var top = lim.y0;
  if (lim.tab && x1 > TAB_L && x0 < TAB_R) top = lim.tab;   // l'onglet FAN MADE descend au centre
  if (lim.notch && x1 > lim.notch.x0) top = Math.max(top, lim.notch.y1);   // point 80 : petit rectangle en haut à droite
  var y0 = Math.max(top, f.y), y1 = Math.min(lim.y1, f.y + f.h);
  if (x1 - x0 < 60) { if (f.x < lim.x0) x1 = x0 + 60; else x0 = x1 - 60; }
  if (y1 - y0 < 30) { if (f.y < top) y1 = y0 + 30; else y0 = y1 - 30; }
  return { x: Math.round(x0), y: Math.round(y0), w: Math.round(x1 - x0), h: Math.round(y1 - y0), asc: f.asc };
};
E.fitFrame = function (layer, R) { var g = layer && (layer.role || guessRole(layer)); if (g === "description" || g === "effect" || g === "effect2") {
  delete layer._flow; R = R ? E.clampFrame(layer, R) : R; fitFrame(layer, null, R);
  // Point 231 : carte optimisée, cadre rendu plus étroit à la souris : le texte passe à la ligne et le cadre s'allonge vers le bas,
  // le texte reste à 28. Seul un cadre raccourci exprès en hauteur le fait rétrécir.
  if (!R || !E.placeOptimisee || !E.placeOptimisee() || typeof resizeStartFrame === "undefined" || !resizeStartFrame || R.h < resizeStartFrame.h - 8) return;
  for (var h = R.h; h < 330 && (layer._overflow || Number(layer.height) < E.tailleVoulue(layer) || Number(layer.lineSpace) < 4); h += 4) fitFrame(layer, null, E.clampFrame(layer, { x: R.x, y: R.y, w: R.w, h: h }));
} };
// Point 294 : bouton « Centrer » d'un texte : le cadre glisse au milieu de la carte, et RIEN d'autre ne change (largeur, hauteur,
// lignes, alignement, taille). Aucun évitement des icônes n'est recalculé ici (avant, point 246 : le cadre visait la place libre, puis
// son texte repassait à la ligne).
function milieuCarte() { var b = aLayers.dragdropdiv0; return vertical() ? 413 : Math.round((b && Number(b.width) || 1126) / 2); }
E.milieuCarte = milieuCarte;
E.centrerCadre = function (id) {
  var l = L(id); if (!l || l.type !== "text") return false;
  var f = E.frameRect(l, true), r = roles(), dx = milieuCarte() - (f.x + f.w / 2); if (Math.abs(dx) < 0.01) return true;
  l.x = Number(l.x) + dx; if (l._ax !== undefined) l._ax = l.x;
  if (id === r.flavor && !vertical()) l._hzW = { x: milieuCarte(), w: Math.round(f.w) };   // Prélude, corporation : la place choisie est gardée
  // Point 323 : la petite ligne déjà au milieu de la carte ne bouge pas (le cadre avait seul été élargi ou rétréci) ; sinon elle revient
  // au milieu avec son texte, sauf si elle a été éloignée de lui à la main.
  var ln = id === r.flavor && r.line && !magnetOff() ? L(r.line) : null;
  if (ln) { var m = milieuCarte(), c = Number(ln.x) + Number(ln.len) / 2; if (Math.abs(c - m) > 12 && (Math.abs(c - (f.x + f.w / 2)) <= 12 || (vertical() && ligneSuit(l, ln)))) ln.x = Math.round(m - ln.len / 2); }
  return true;
};
// Point 282 : le titre revient au milieu de la carte ; sa hauteur, sa taille et ses lettres ne changent pas.
E.centrerTitre = function (id) { var l = L(id); if (!l || !E.isTitle(l)) return false; l.x = milieuCarte(); return true; };
// Point 289 : plusieurs éléments sélectionnés : leur cadre commun glisse au milieu de la carte, chacun garde sa place dans le groupe.
E.centrerGroupe = function (list) {
  if (list.length < 2) return false;
  var x0 = 1e9, x1 = -1e9;
  list.forEach(function (id) { var r = getLayerDisplayRect(L(id)); x0 = Math.min(x0, r.sx); x1 = Math.max(x1, r.sx + r.sw); });
  var dx = Math.round(milieuCarte() - (x0 + x1) / 2);
  if (dx) { list.forEach(function (id) { L(id).x = Number(L(id).x) + dx; }); E.afterGroupMove(list); }
  return true;
};

// Session 2, point 55 : ordre validé. Tailles officielles, texte en 28 et interligne 4, tout centré ;
// puis icônes jusqu'à 75 % ; puis interligne 4 -> 0 ; puis texte jusqu'à 22 avec les icônes jusqu'à 60 %.
// Le texte qui contourne les icônes (point 57) est essayé avant de réduire le texte ou l'interligne.
// Points 305 et 306 (18 décembre) : hauteur de l'image réglée à la main (zone de texte plus petite ou plus grande) :
//  1. icônes et texte à leur taille NATIVE, toutes les dispositions essayées (icônes à gauche, à droite, au-dessus,
//     texte qui contourne les icônes…) ;
//  2. en dernier recours seulement, icônes ET texte réduits ensemble, avec le même coefficient (pas de taille minimale) ;
//  3. la mise en page repart toujours de la taille native : dès que la place revient, tout reprend sa taille.
function imgReglee() { var d = E.imgDecal ? E.imgDecal() : null; return !!(d && (d.b || d.t)); }
var PROP_F = [0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.55, 0.5, 0.45, 0.4, 0.35, 0.3, 0.25, 0.2];
function descSteps(M, full, short, regle) {
  if (regle) return REGLE_STEPS.map(function (h) { return { f: 1, ls: 4, h: h, t: full }; }).concat(descSteps(M, full, short));   // point 794 : d'abord en grand
  var t0 = short || full, st = [{ f: 1, ls: 4, h: DESC_H, t: full }];
  if (short) st.push({ f: 1, ls: 4, h: DESC_H, t: short });
  if (imgReglee()) {
    st.push({ f: 1, ls: 4, h: DESC_H, t: t0, flow: 1 });
    PROP_F.forEach(function (f) { st.push({ f: f, ls: Math.round(4 * f * 10) / 10, h: Math.round(DESC_H * f * 10) / 10, t: t0, flow: 1, prop: 1 }); });
    return st;
  }
  if (M.big) {
    st.push({ f: 1, ls: 4, h: DESC_H, t: t0, flow: 1 }); st.push({ f: 1, ls: 2, h: DESC_H, t: t0, flow: 1 }); st.push({ f: 1, ls: 0, h: DESC_H, t: t0, flow: 1 });
    [26, 25, 24, 23, 22].forEach(function (h) { st.push({ f: 1, ls: 0, h: h, t: t0, flow: 1 }); });
    return st;
  }
  var fs = M.textFirst ? [0.9, 0.8, 0.7, 0.6, 0.5, 0.45] : [0.9, 0.8, 0.75];
  fs.forEach(function (f) { st.push({ f: f, ls: 4, h: DESC_H, t: t0 }); });
  var fl = fs[fs.length - 1];
  st.push({ f: fl, ls: 4, h: DESC_H, t: t0, flow: 1 });
  st.push({ f: fl, ls: 2, h: DESC_H, t: t0, flow: 1 });
  st.push({ f: fl, ls: 0, h: DESC_H, t: t0, flow: 1 });
  [[0.72, 26], [0.7, 25], [0.67, 24], [0.65, 23], [0.62, 22]].forEach(function (p) { st.push({ f: Math.min(fl, p[0]), ls: 0, h: p[1], t: t0, flow: 1 }); });
  return st;
}
E.autoDescription = function (id, silent) {
  if (magnetOff()) return false;
  var r = roles(); id = id || r.description;
  var d = L(id); if (!d) return false;
  if (!vertical()) { if (hzFam() && !magnetOff()) { hzLayoutAll(); return true; } return false; }
  var z = bodyZone(), vp = z.vp, h0 = E.tailleVoulue(d), M = hm();
  // Texte automatique : version complète, et version courte sans les précisions facultatives (point 18).
  var auto = d._autoText !== undefined && d.data === d._autoText, full = auto && d._autoFull ? d._autoFull : d.data;
  var short = auto && d._autoShort && d._autoShort !== full ? d._autoShort : null;
  if (d._sautsMain) { full = d.data; short = null; }   // point 711 : jamais la version sans ses retours à la ligne
  function setTxt(t) { d.data = t; if (auto) d._autoText = t; }
  var obsIds = obstacleIds([id]);
  var icons = bodyIconIds().filter(function (i) { return L(i).type !== "production"; });
  var pboxes = bodyIconIds().map(L).filter(function (l) { return l.type === "production" && !l._manual; });
  // Point 303 : texte posé entre x0 et x1. S'il croise le rond des PV, seules les lignes qui le croisent se resserrent (avant, tout
  // le texte s'arrêtait à gauche du rond).
  function poser(x0, x1, top, side) {
    var bottom = putDesc(d, x0, x1, top, side); var m = videVP(d); if (!vp || !toucheVP(d, m)) return bottom;
    var obs = [vpCircleObs(m)].concat(edgeRects(m));
    var res = flowIn(d, { x: x0, y: top, w: x1 - x0, h: z.bottom - top }, obs, top, Math.max(110, (x1 - x0) * 0.34), side);
    if (res.fits) { applyFlow(d, res, (x0 + x1) / 2, x1 - x0, side); return res.bottom; }
    return putDesc(d, x0, Math.min(x1, vp.left), top, side);
  }
  function rightFor(bottom) { return (vp && bottom > vp.top) ? Math.min(z.right, vp.left) : z.right; }
  if (d._frame) {
    // Encadré réglé à la main (points 1 et 58) : limite stricte, le texte coule dedans ; les icônes ne bougent pas.
    delete d._flow; d.role = "description";
    return fitFrame(d, id);
  }
  function tryAll(allowFlow) {
    var obs = unionRect(obsIds);
    if (M.single && obs && obs.w > z.right - z.left + 4) return false;   // la ligne d'icônes doit tenir dans la carte
    var A = function () {
      var topA = obs ? obs.y1 + 14 : z.topCenter;
      var bottom = poser(z.left, z.right, topA);
      // Session 2, point 67 : sans icônes dans le corps, le texte est centré en hauteur dans la zone libre
      // (entre l'onglet FAN MADE et le texte d'ambiance), comme les cartes officielles sans icônes.
      if (!obs && bottom <= z.bottom) {
        var tbA = E.textBounds(d), padA = Math.floor((z.bottom - z.topCenter - tbA.h) / 2);
        if (padA > 4) {
          var b2 = poser(z.left, z.right, z.topCenter + padA);
          if (b2 <= z.bottom) return true;
          bottom = poser(z.left, z.right, topA);
        }
      }
      return bottom <= z.bottom;
    };
    var B = function () {   // à droite des icônes
      if (!obs) return false;
      var x0 = obs.x1 + 22, x1 = rightFor(2000);
      if (x1 - x0 < 200) return false;
      if (B.short && vp && !courtAvant(x0, x1, obs)) return false;
      x1 = z.right;
      putDesc(d, x0, x1, topFor(z, x0, x1), true);
      var tb = E.textBounds(d), cy = obs.y + obs.h / 2;
      var bottom = poser(x0, x1, Math.max(topFor(z, x0, x1), Math.min(cy - tb.h / 2, z.bottom - tb.h)), true);
      return bottom <= z.bottom && (!B.short || shortOK(obs));
    };
    var C = function () {   // à gauche des icônes
      if (!obs) return false;
      var x0 = z.left, x1 = obs.x - 22;
      if (x1 - x0 < 200) return false;
      putDesc(d, x0, x1, topFor(z, x0, x1), true); var tb = E.textBounds(d), cy = obs.y + obs.h / 2;
      var bottom = putDesc(d, x0, x1, Math.max(topFor(z, x0, x1), Math.min(cy - tb.h / 2, z.bottom - tb.h)), true);
      return bottom <= z.bottom;
    };
    var A2 = function () {   // icônes rangées à gauche, texte à droite (cartes officielles quand la place manque)
      if (!obs) return false;
      var mov = obsIds.filter(function (i) { return stillAuto(L(i)); });
      if (!mov.length || mov.length !== obsIds.filter(function (i) { return !(L(i)._sm && L(i)._sm.g) && !isAst(L(i)); }).length) return false;
      var dx = z.left - obs.x; if (dx > -10) return false;
      mov.forEach(function (i) { var l = L(i); l.x += dx; l._ax = l.x; if (l.type === "production") followBox(l); });
      followAsterisks();
      var o2 = unionRect(obsIds), x0 = o2.x1 + 22, x1 = rightFor(2000);
      if (x1 - x0 >= 200) {
        var court = !A2.short || !vp || courtAvant(x0, x1, o2);
        x1 = z.right;
        putDesc(d, x0, x1, topFor(z, x0, x1), true);
        var tb = E.textBounds(d), cy = o2.y + o2.h / 2;
        var bottom = poser(x0, x1, Math.max(topFor(z, x0, x1), Math.min(cy - tb.h / 2, z.bottom - tb.h)), true);
        if (court && bottom <= z.bottom && (!A2.short || shortOK(o2))) return true;
      }
      relayoutAuto(); obsIds.forEach(function (i) { if (L(i).type === "production") followBox(L(i)); }); followAsterisks();
      return false;
    };
    var D = function () {   // au-dessus des icônes
      if (!obs) return false;
      var bottom = poser(z.left, z.right, z.topCenter);
      return bottom <= obs.y - 12;
    };
    var TOP = function () {   // texte en haut, icônes rangées dessous (version 8)
      var bottom = putDesc(d, z.left, z.right, z.topCenter);
      var bb0 = aLayers.dragdropdiv0; if (bb0) bb0._hTop = Math.round(bottom + 16);
      relayoutAuto(); followAsterisks();
      var o3 = unionRect(bodyIconIds()), ok = bottom <= z.bottom && (!o3 || o3.y1 <= z.bottom + 4) && !descOverlaps();
      if (o3 && vp && o3.x1 > vp.left && o3.y1 > vp.top) ok = false;
      if (!ok) { if (bb0) delete bb0._hTop; relayoutAuto(); followAsterisks(); }
      return ok;
    };
    var FLOW = function () { return flowDesc(d, z, id); };
    // Point 9 (13 décembre) : deux mises en page, comme les cartes officielles. Texte court : à droite des icônes
    // (Carbonatation) ; texte long : dessous, sur toute la largeur (Vers). « Court » = il tient à côté des icônes
    // sans dépasser leur hauteur (ou 3 lignes).
    // Point 796 : quand le corps ne porte que des boîtes de production, la description se met à côté de la boîte dès que la place le permet
    // (5 lignes au plus, toujours à la taille normale), comme Julien le fait à la main (OF058, OF061, OF072).
    var queBoites = icons.length === 0 && pboxes.length > 0 && pboxes.length === bodyIconIds().length;
    function shortOK(o) { var tb = E.textBounds(d), lh = (Number(d.height) || DESC_H) + (Number(d.lineSpace) || 0); if (queBoites && Number(d.height) >= h0) return tb.lines <= 5; return tb.lines <= 3 && tb.h <= Math.max(o.h + lh * 0.5, lh * 2 + d.height); }
    // Point 303 : la place gagnée au-dessus du rond des PV ne change pas la disposition choisie : « court » se juge à gauche du rond.
    function courtAvant(x0, x1, o) { putDesc(d, x0, x1, topFor(z, x0, x1), true); return shortOK(o); }
    var S2 = function () { A2.short = true; try { return A2(); } finally { A2.short = false; } };
    var SB = function () { B.short = true; try { return B(); } finally { B.short = false; } };
    // Point 804 (2 janvier 2027, corrige le 796) : boîte de production d'UNE ligne = centrée au-dessus de la description (36 de ses 42 cartes) ;
    // boîte de DEUX lignes = à gauche de la description (10 sur 12), comme au 796. Les autres dispositions restent dans les flèches ◀ ▶.
    var boiteDessus = queBoites && pboxes.every(function (l) { return (Number(l._nLines) || 1) < 2; });
    var cands = M.above ? [TOP, A, FLOW] : M.align === "left" ? [B, A, FLOW] : M.align === "right" ? [C, A, FLOW] : M.single || M.big ? [A, A2, B, C, D] : boiteDessus ? [A, S2, SB, A2, B, C, D] : [S2, SB, A, A2, B, C, D];
    if (allowFlow && cands.indexOf(FLOW) < 0) cands.push(FLOW);
    if (!allowFlow) cands = cands.filter(function (c0) { return c0 !== FLOW; });
    for (var i = 0; i < cands.length; i++) { if (M.above && cands[i] !== TOP) relayoutAuto(); if (cands[i]()) return true; }
    return false;
  }
  var bH = aLayers.dragdropdiv0; if (bH) delete bH._hOff;   // point 79 : recalculé à chaque mise en page
  var placed = false, steps = descSteps(M, full, short, !!d._regle);
  // Point 812 : taille choisie à la main = la taille de départ (les réductions de dernier recours partent d'elle).
  if (h0 !== DESC_H) steps.forEach(function (s0) { s0.h = Math.round(h0 * s0.h / DESC_H * 10) / 10; });
  for (var k = 0; k < steps.length && !placed; k++) {
    var st = steps[k];
    if (st.f < 1 && st.h === h0 && st.ls === 4 && !st.flow && !icons.length && !pboxes.length) continue;
    setTxt(st.t); delete d._flow;
    applyBodyF(st.f); relayoutAuto(); followAsterisks(); d.height = st.h; d.lineSpace = st.ls;
    placed = tryAll(!!st.flow) && layoutViable(id);
  }
  // Point 81 : chaque version doit rester viable coûte que coûte : on continue de réduire les icônes, puis le texte.
  // (Point 305 : avec la hauteur de l'image réglée, la réduction proportionnelle ci-dessus va déjà jusqu'au bout.)
  if (!placed && !imgReglee()) {
    var RESCUE = [[0.55, 22], [0.5, 22], [0.45, 22], [0.4, 21], [0.38, 20], [0.35, 19], [0.32, 18], [0.3, 17], [0.27, 16], [0.24, 15], [0.2, 14], [0.17, 13], [0.14, 12]];
    var last = steps[steps.length - 1] || { f: 1 };
    for (var q = 0; q < RESCUE.length && !placed; q++) {
      if (RESCUE[q][0] >= last.f && RESCUE[q][1] >= (last.h || DESC_H)) continue;
      setTxt(short || full); delete d._flow;
      applyBodyF(Math.min(last.f, RESCUE[q][0])); relayoutAuto(); followAsterisks(); d.height = RESCUE[q][1]; d.lineSpace = 0;
      placed = tryAll(true) && layoutViable(id);
    }
  }
  // (sinon on garde la plus petite version essayée : elle déborde le moins possible)
  if (placed && (M.align === "left" || M.single) && !d._flow) centerBlock(d, id, z);
  followAsterisks();
  if (!silent) {
    if (!placed) toast("Pas assez de place : raccourcis la description ou réduis les icônes.");
    else if (d.height < 22) toast("Texte réduit à " + d.height + " px pour que tout tienne dans la carte : raccourcis la description pour l’agrandir.");
    else if (d.height < h0) toast("Description réduite de " + (h0 - d.height) + " px pour tout faire tenir.");
  }
  d.role = "description";
  return placed;
};
// Point 79 (14 décembre) : versions « icônes à gauche, texte à droite » et « une seule ligne » : l'ensemble icônes + texte
// est centré dans la zone grise (en hauteur et en largeur), ni collé en haut ni contre la ligne d'ambiance.
function centerBlock(d, id, z) {
  var b = aLayers.dragdropdiv0; if (!b) return;
  var icons = bodyIconIds(), u = unionRect(icons), tb = E.textBounds(d);
  if (!u) return;
  var x0 = Math.min(u.x, tb.x), x1 = Math.max(u.x1, tb.x + tb.w), y0 = Math.min(u.y, tb.y), y1 = Math.max(u.y1, tb.y + tb.h);
  var right = z.vp && y1 > z.vp.top ? Math.min(z.right, z.vp.left) : z.right;
  var dy = Math.round((z.topCenter + z.bottom) / 2 - (y0 + y1) / 2), dx = Math.round((z.left + right) / 2 - (x0 + x1) / 2);
  dy = Math.round(Math.max(z.topCenter - y0, Math.min(z.bottom - y1, dy))); dx = Math.round(Math.max(z.left - x0, Math.min(right - x1, dx)));
  if (Math.abs(dy) < 3 && Math.abs(dx) < 3) return;
  var sx = d.x, sy = d.y;
  b._hOff = { dx: dx, dy: dy }; relayoutAuto(); followAsterisks();
  d.x = Math.round(sx + dx); d.y = Math.round(sy + dy);
  if (!layoutViable(id)) { delete b._hOff; relayoutAuto(); followAsterisks(); d.x = sx; d.y = sy; }
}
// Session 2, points 76 et 81 (PRIORITÉ ABSOLUE) : une mise en page est « viable » quand toutes les icônes et tout le texte
// restent dans la carte : icônes dans la zone grise (sous le bandeau FAN MADE, au-dessus du texte d'ambiance et de sa ligne,
// jamais sous la pastille PV), description dans la même zone et sur aucune icône.
function layoutViable(descId) {
  if (!vertical()) return true;
  var z = bodyZone(), vp = z.vp, ok = true;
  var list = bodyIconIds().slice();
  ids().forEach(function (i) { var a = L(i); if (isAst(a) && astTarget(a) && list.indexOf(idOf(astTarget(a))) >= 0) list.push(i); });
  list.forEach(function (i) {
    var r = rectOf(L(i)); if (!r) return;
    if (r.x < 36 || r.x + r.w > 790 || r.y < z.top - 34 || r.y + r.h > z.bottom + 4) ok = false;
    if (vp && r.x + r.w > vp.left && r.y + r.h > vp.top) ok = false;
  });
  var d = descId ? L(descId) : null;
  if (ok && d && String(d.data || "").trim()) {
    var fl = E.flowLines(d);
    if (fl) {
      setFont(d); var hh = Number(d.height) || DESC_H;
      fl.forEach(function (ln) { var w = _mctx.measureText(ln.t).width; if (ln.cx - w / 2 < z.left - 24 || ln.cx + w / 2 > z.right + 24 || ln.by + hh * 0.22 > z.bottom + 4) ok = false; });
    } else {
      var tb = E.textBounds(d);
      if (tb.x < z.left - 24 || tb.x + tb.w > z.right + 24 || tb.y + tb.h > z.bottom + 4 || tb.y < z.top - 34) ok = false;
    }
    if (ok && descOverlaps()) ok = false;
  }
  return ok;
}
E.layoutViable = function () { return layoutViable(roles().description); };
// Point 303 : une ligne de la description mord-elle sur le rond des PV (forme réelle, pas son carré) ?
function toucheVP(d, m) {
  var o = vpCircleObs(m === undefined ? 2 : m); if (!o) return false;
  setFont(d);
  var h = Number(d.height) || DESC_H, fl = E.flowLines(d);
  if (!fl) fl = wrapLines(d).map(function (t, i) { var w = _mctx.measureText(t).width; return { t: t, by: Number(d.y) + i * (h + (Number(d.lineSpace) || 0)), cx: d.justify === "center" ? d.x : d.justify === "right" ? d.x - w / 2 : d.x + w / 2 }; });
  return fl.some(function (ln) { var c = corde(o, ln.by - h * 0.75, ln.by + h * 0.22); return c !== null && ln.cx + _mctx.measureText(ln.t).width / 2 > o.cx - c; });
}
function descOverlaps() {
  var r = roles(), d = r.description ? L(r.description) : null; if (!d) return false;
  var fl = E.flowLines(d);
  if (fl) {
    // Texte qui contourne : on vérifie ligne par ligne.
    setFont(d);
    var hh = Number(d.height) || DESC_H, hit2 = false, ev2 = evitOf(d), m2 = ev2 === null || ev2 < 0 ? 4 : Math.min(4, ev2) - 1;
    var obs2 = obstacleIds([r.description]).map(function (i) { return obstacleDe(L(i), rectOf(L(i)), m2); });
    fl.forEach(function (ln) {
      var w = _mctx.measureText(ln.t).width, lr = { x: ln.cx - w / 2, y: ln.by - hh * 0.75, w: w, h: hh * 0.97 };
      obs2.forEach(function (o) { if (o.circ) { var c = corde(o, lr.y, lr.y + lr.h); if (c !== null && lr.x < o.cx + c && lr.x + lr.w > o.cx - c) hit2 = true; } else if (inter(lr, o)) hit2 = true; });
    });
    if (toucheVP(d)) hit2 = true;
    return hit2;
  }
  var db = E.textBounds(d), hit = false;
  obstacleIds([r.description]).forEach(function (id) { if (inter(db, rectOf(L(id)), 6)) hit = true; });
  if (toucheVP(d)) hit = true;
  return hit;
}
// Icônes du corps qui n'ont pas la taille commune (icône ajoutée, réglée à la main…) : on remet tout d'aplomb.
function bodySizesOff() {
  var f = bodyF();
  return bodyIconIds().some(function (id) {
    var l = L(id); if (l.type === "production") return !l._manual && l._H !== Math.round(BODY_H * (l._uf || 1) * f);
    if (!l._defH) return f < 1;
    return Math.abs(l.height - Math.round(Math.round(l._defH * f) * (typeof vertK === "function" ? vertK(l) : 1))) > 1;
  });
}
// Point 291 : dernier contrôle après toute mise en page : un élément du corps (boîte de production, icône) qui touche un
// logo d'extension du bord gauche se décale vers la droite (sa boîte emmène ses icônes). Renvoie vrai si quelque chose a bougé.
function avoidEdges() {
  var er = edgeRects(); if (!er.length) return false;
  var moved = false;
  ids().forEach(function (id) {
    var l = L(id); if (!settleable(l) || boxOf(l) || topRowOf(l)) return;
    if (l.type === "block" && cat(l) === "tags" && l.y < 200) return;
    var r = rectOf(l); if (!r) return;
    var pre = l.type === "production" ? preW(l) : 0, x0 = r.x - pre;
    var ex = edgeMinX(r.y, r.h); if (x0 >= ex) return;
    var dx = Math.ceil(ex - x0);
    l.x = Math.round(l.x + dx); if (l._auto || l._ax !== undefined) { l._ax = l.x; }
    if (l.type === "production") followBox(l);
    moved = true;
  });
  if (moved) followAsterisks();
  return moved;
}
E.avoidEdges = avoidEdges;
function fixDescription() {
  if (magnetOff()) return;
  if (vertical() && avoidEdges() && !E.quiet && roles().description) { E.autoDescription(null, true); return; }
  if (!vertical()) { if (hzFam() && !E.quiet) hzLayoutAll(); return; }
  if (vertical() && !E.quiet && (bodySizesOff() || bodyF() < 1)) {
    if (roles().description) { E.autoDescription(null, true); return; }
    applyBodyF(1); relayoutAuto(); return;
  }
  if (descOverlaps()) E.autoDescription(null, true);
}

// ---------- Texte d'ambiance et sa ligne selon la pastille PV (points 2 et 18) ----------
// Session 3, point 93 : largeur réelle d'une ligne de texte d'ambiance (plus courte quand le rond de PV mord dessus).
E.flavorInfo = function () {
  var r = roles(); if (!r.flavor || !L(r.flavor)) return null;
  var fl = L(r.flavor), v = vpLayer(), w;
  if (fl._frame && E.frameRect(fl)) w = E.frameRect(fl).w;
  else if (v && vertical()) w = v.x + Math.round(v.width * 0.12) - 100;
  // Point 83 : Prélude / corporation : la ligne est bien plus longue (toute la largeur utile de la carte).
  else w = vertical() ? TEXT_W : (hzFam() === "corporation" ? 760 : 900);
  var fh = !vertical() && fl._hzH0 ? fl._hzH0 : (Number(fl.height) || FLAVOR_H);
  return { width: Math.max(150, w), font: (fl.style || "italic") + " " + (fl.weight || "bold") + " " + fh + "px " + (fl.font || "Pagella") };
};
// Point 201 (habillage 16) : texte d'ambiance dans un cadre réglé à la main (poignées orange) : le cadre garde sa taille,
// le texte passe à la ligne à sa largeur et reste calé en BAS du cadre ; sa ligne suit, au même écart qu'en automatique.
// Champs : _frame = { h, ty } (comme la description) ; absent = mise en page automatique, comme avant.
var FLAVOR_FRAME_Y1 = 1088, FLAVOR_FRAME_PAD = 3;
// Point 283 : la petite ligne suit le texte d'ambiance tant qu'elle est à sa place au-dessus de lui (à 12 px près) ; déplacée plus
// loin à la main, elle reste où elle est. « Adapter la ligne d'ambiance » (E.adapterLigneAmbiance) la remet en place.
function ecartLigne() { return ligneY() - flavorY(); }
function ligneDe() { var r = roles(); return r.line ? L(r.line) : null; }
function ligneSuit(fl, ln) { return !!(fl && ln && Math.abs(Number(ln.y) - Number(fl.y) - ecartLigne()) <= 12); }
E.ligneSuit = function (fl) { return ligneSuit(fl, ligneDe()); };
// Exécute fn (mise en page de l'ambiance) sans ramener une ligne déplacée à la main.
E.garderLigneMain = function (fn) {
  var r = roles(), fl = r.flavor ? L(r.flavor) : null, ln = ligneDe(), garde = fl && ln && !ligneSuit(fl, ln) ? [ln.x, ln.y] : null;
  try { return fn(); } finally { if (garde) { ln.x = garde[0]; ln.y = garde[1]; } }
};
E.adapterLigneAmbiance = function () {
  var r = roles(), fl = r.flavor ? L(r.flavor) : null; if (!fl || !vertical()) return false;
  var ln = ligneDe(); if (!ln) { var sel = selectedLayerId; addLine(); ln = ligneDe(); if (sel) selectId(sel); } if (!ln) return false;
  var b = E.textBounds(fl);
  ln.y = Math.round(Number(fl.y) + ecartLigne()); ln.x = Math.max(SIDE_L, Math.round(b.x + b.w / 2 - ln.len / 2));
  return true;
};
// Nouveau texte d'ambiance : le bas du bloc ne bouge pas ; une ligne de plus le fait monter, une ligne de moins le fait descendre, sa
// petite ligne avec lui. Largeur, taille et alignement ne changent pas.
E.poserTexteAmbiance = function (fl, txt) {
  var ln = ligneDe(), suit = ligneSuit(fl, ln), n0 = countLines(fl), f = fl._frame ? E.frameRect(fl, true) : null, colle = f && f.h - E.textBounds(fl).h < 16;
  // Carte optimisée, ambiance encore là où le site l'a mise : elle est rangée à nouveau (largeur équilibrée pour ce texte).
  var auto = vertical() && !magnetOff() && E.ambianceAuto && E.ambianceAuto();
  fl.data = txt; delete fl._flow;
  if (!vertical() || magnetOff()) return;
  if (auto && String(txt || "").trim()) { E.garderLigneMain(E.placerAmbiance); return; }
  var pas = (Number(fl.height) || FLAVOR_H) + (Number(fl.lineSpace) || 0), dy = (n0 - countLines(fl)) * pas; if (!dy) return;
  fl.y = Number(fl.y) + dy; if (suit) ln.y = Number(ln.y) + dy;
  if (f) { var haut = colle ? f.y + dy : Math.min(f.y, E.textBounds(fl).y - FLAVOR_FRAME_PAD); fl._frame = { h: f.y + f.h - haut, ty: haut - fl.y }; delete fl._overflow; }
};
E.flavorFrameFit = function (fl, f, suit) {
  if (!fl || !vertical()) return false;
  var ln = ligneDe(); if (suit === undefined) suit = ligneSuit(fl, ln);
  f = f || E.frameRect(fl, true);
  var al = fl.justify || "center";
  fl.width = Math.round(f.w);
  fl.x = al === "left" ? f.x : al === "right" ? f.x + f.w : f.x + f.w / 2;
  var h = Number(fl.height) || FLAVOR_H, ls = Number(fl.lineSpace || 0), n = Math.max(1, countLines(fl));
  var tb = E.textBounds(fl), desc = (tb.y + tb.h) - (Number(fl.y) + (n - 1) * (h + ls));
  if (!isFinite(desc) || desc < 0) desc = Math.round(h * 0.25);
  fl.y = Math.round(f.y + f.h - FLAVOR_FRAME_PAD - desc - (n - 1) * (h + ls));
  fl._frame = { h: Math.round(f.h), ty: Math.round(f.y) - fl.y };
  fl._overflow = E.textBounds(fl).y < f.y - 1;   // le texte dépasse en haut du cadre : contour rouge
  if (suit && !magnetOff()) ln.y = fl.y + ecartLigne();
  return true;
};
E.layoutFlavor = function () {
  var r = roles();
  if (!magnetOff() && vertical() && r.flavor && L(r.flavor) && L(r.flavor)._frame) { E.flavorFrameFit(L(r.flavor)); return; }   // point 201
  if (magnetOff() || !vertical() || !r.flavor || (L(r.flavor) && L(r.flavor)._frame)) return;
  var fl = L(r.flavor), ln = r.line ? L(r.line) : null, v = vpLayer();
  if (v) {
    // À la hauteur du texte d'ambiance, le bord visible de la pastille est à ~12 % de sa largeur.
    var rightEdge = v.x + Math.round(v.width * 0.12), best = null;
    [SIDE_L].forEach(function (left) {
      fl.width = rightEdge - left; var n = countLines(fl);
      if (!best || n < best.n) best = { n: n, left: left };
    });
    fl.width = rightEdge - best.left; fl.x = Math.round((best.left + rightEdge) / 2);
    if (ln) ln.x = Math.round(fl.x - ln.len / 2);
  } else {
    fl.width = TEXT_W; fl.x = 413;
    if (ln) ln.x = 254;
  }
  poserJustify(fl, fl._align || "center", { x: fl.x - fl.width / 2, w: fl.width });
  var n = countLines(fl), shift = (n - 1) * (Number(fl.height) + Number(fl.lineSpace || 0));
  fl.y = flavorY() - shift;
  if (ln) { ln.y = ligneY() - shift; ln._appliedPreset = (n > 1 ? "Flavor 2 lignes" : "Flavor 1 ligne") + (v ? " + PV" : ""); }
};
function handleVPChange(force) {
  var base = aLayers.dragdropdiv0; if (!base || !vertical()) return;
  if (force) vpOrder();
  var has = !!vpLayer();
  if (!force && base._ergoVP === has) return;
  var first = base._ergoVP === undefined && !force;
  base._ergoVP = has;
  if (first) return;   // projet chargé : on ne bouge rien tant que rien ne change
  E.layoutFlavor();
  relayoutAuto();
  E.autoDescription(null, true);
}
