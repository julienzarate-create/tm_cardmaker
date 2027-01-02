"use strict";
// ---------- Bouton « Harmoniser » (point 12) ----------
// Sur demande : range et remet à la bonne taille ce qui est sélectionné (ou toute la carte si rien ne l'est),
// puis replace la description en 27. Les boutons − / + règlent finement la taille des icônes.
// Taille officielle d'une icône du corps de carte (mêmes valeurs que quand on l'ajoute à la carte).
function officialSize(l) {
  var o = officialSize0(l); if (!o || cat(l) === "tags") return o;
  return { w: Math.max(4, Math.round(o.w * ICON_K)), h: Math.max(4, Math.round(o.h * ICON_K)) };
}
function officialSize0(l) {
  var c = cat(l), s = src(l), b = bl(l) || {};
  if (c === "tags") return { w: TAG_SMALL, h: TAG_SMALL };
  if (b.defW && b.defH) return { w: b.defW, h: b.defH };
  if (c === "tiles") return { w: s === "greenery" ? 169 : 142, h: (s === "colony" || s === "trade") ? 120 : 142 };
  if (c === "resources") { if (s === "card") return { w: 88, h: 122 }; if (s === "TR") return { w: 144, h: 106 }; return { w: 92, h: 92 }; }   // audit des icônes P1 : NT 122 x 90 avec l’acier à 78
  if (c === "globalparameters") { if (s === "temperature") return { w: 42, h: 141 }; if (s === "venus") return l._venusLarge ? { w: 220, h: 123 } : { w: VENUS_W, h: VENUS_H }; return { w: 141, h: 141 }; }
  // Point 296 (18 décembre) : emblème de parti dans le corps = l’ancienne taille réglée à 70 % (à hauteur des autres icônes).
  // L’encadré du prérequis a ses propres tailles (reqHF), inchangées.
  if (c === "parties") return { w: 131, h: 95 };
  if (c === "misc") {
    var m = { megacredit: [92, 92], arrow: [116, 55], bar: [34, 92], chairman: [77, 99], colon: [11, 55], delegate: [77, 99], influence: [117, 123], party_leader: [77, 99] }[s];
    if (m) return { w: m[0], h: m[1] };
  }
  return null;
}
// Point 26 (13 décembre) : taille d'une icône par rapport à sa taille native (officielle), en %, affichée à la sélection.
E.nativePct = function (l) {
  if (!l || !vertical() || l._inVP || l._inReq) return null;
  if (l.type === "production") {
    var m = members(l).map(L).filter(function (x) { return x && !perItem(x) && !isOrL(x) && cat(x) !== "tiles"; })[0];
    return m ? Math.round(m.height / BODY_H * 100) : null;
  }
  if (l.type !== "block" || (l._sm && l._sm.g) || isAst(l) || cat(l) === "VPs" || cat(l) === "requisites") return null;
  if (cat(l) === "tags" && !bodyIconIds().some(function (id) { return L(id) === l; }) && !topRowOf(l)) return null;   // badges du coin
  var o = officialSize(l); if (!o || !o.h) return null;
  return Math.round(l.height / (typeof vertK === "function" ? vertK(l) : 1) / o.h * 100);   // point 217 : pile d'icônes = hauteur d'une icône
};
function natSize(l) {
  if (l._defW && l._defH) return { w: l._defW, h: l._defH };
  if (l._natW && l._natH) return { w: l._natW, h: l._natH };
  return { w: l.width, h: l.height };
}
function harmoTargets() {
  var list = groupSelection && groupSelection.length ? groupSelection.slice() : (selectedLayerId ? [selectedLayerId] : []);
  return list.filter(function (id) { return L(id); });
}
// Session 5, point 170 : toutes les tuiles d'une même carte ont la même taille (rangées du haut ET corps), à chaque
// « Harmoniser » et à chaque version. La plus petite taille l'emporte : les autres icônes rapetissent si besoin.
function tileStdOf(l) { return l.height / tileOfficialF(l); }
function topTiles() { var out = []; topRows().forEach(function (rw) { rw.left.concat(rw.right).forEach(function (l) { if (l && l.type === "block" && cat(l) === "tiles" && !(l._sm && l._sm.g)) out.push(l); }); }); return out; }
function bodyTiles() { return bodyIconIds().map(L).filter(function (l) { return l && l.type === "block" && cat(l) === "tiles"; }); }
function unifyTiles(r) {
  var b = aLayers.dragdropdiv0; if (!b) return;
  for (var it = 0; it < 3; it++) {
    var tt = topTiles(), bt0 = bodyTiles();
    if (!tt.length || !bt0.length) return;
    var ht = Math.max.apply(null, tt.map(tileStdOf)), hb = Math.max.apply(null, bt0.map(tileStdOf));
    if (Math.abs(ht - hb) <= 2) return;
    var target = Math.min(ht, hb);
    if (ht > target + 2) { b._tileStd = Math.round(target); E.layoutTopRows(); }
    if (hb > target + 2) {
      var k = target / hb;
      bt0.forEach(function (l) { ensureDef(l); l._defW = Math.round(l._defW * k); l._defH = Math.round(l._defH * k); l.height = Math.round(l.height * k); l.width = l._sm ? smartWidth(l) : Math.round(l.width * k); l._ax = l.x; l._ay = l.y; });
      relayoutAuto(); followAsterisks();
      if (r.description) harmoDescription(L(r.description), r.description);
    }
  }
}
// Session 5, points 182 et 183 : « Harmoniser » garde l'ordre dans lequel l'utilisateur a rangé les icônes du corps
// (de haut en bas, puis de gauche à droite), et met la dépense AVANT le gain comme sur les cartes officielles
// (« − 4 chaleurs + 8 énergies » = « Dépensez 4 chaleurs pour gagner 8 énergies »).
function isSpend(l) {
  return !!(l && l.type === "block" && l._sm && l._sm.neg && !l.obg && !isCardL(l) && (cat(l) === "resources" || (cat(l) === "misc" && src(l) === "megacredit")));
}
function orderBody(list) {
  var ls = list.map(L).filter(Boolean);
  ls.sort(function (a, b) {
    var ca = a.y + (Number(a.height) || 0) / 2, cb = b.y + (Number(b.height) || 0) / 2;
    return Math.abs(ca - cb) > 40 ? ca - cb : a.x - b.x;
  });
  // Dans chaque suite d'icônes sans « / » ni « OU », les dépenses passent devant les gains.
  var out = [], run = [];
  function flush() {
    if (run.some(isSpend) && run.some(function (l) { return !isSpend(l) && l._sm && l._sm.pos; })) {
      run = run.filter(isSpend).concat(run.filter(function (l) { return !isSpend(l); }));
    }
    out = out.concat(run); run = [];
  }
  ls.forEach(function (l) {
    var brk = isOrL(l) || (l.type === "block" && cat(l) === "misc" && src(l) === "bar") || flecheRang(l) || l.type === "production";
    if (brk) { flush(); out.push(l); } else run.push(l);
  });
  flush();
  out.forEach(function (l, i) { l._ord = i; });
}
// ---------- Session 6, points 206 et 207 : « Harmoniser » choisit le modèle selon le contenu ----------
// La plus grande illustration possible tant que les icônes et la description tiennent dans la zone grise.
// Un modèle choisi à la main dans la liste « Modèle » n'est plus changé (jusqu'à la prochaine nouvelle carte).
var TPL_FAM = {
  green: ["green_xl_art", "green_small_bottom", "green_normal", "green_big_bottom", "green_xl_text"],
  red: ["red_xl_art", "red_small_bottom", "red_normal", "red_xl_text"],
  blue: ["blue_xl_art", "blue_normal", "blue_big_bottom", "blue_mid_top", "blue_big_top", "blue_xl_top"]
};
function realDescription() {
  var r = roles(), d = r.description ? L(r.description) : null; if (!d) return null;
  var t0 = String(d.data || "").trim();
  if (!t0 || DESC_PLACEHOLDERS.indexOf(t0) >= 0 || knownTexts("description").indexOf(t0) >= 0) return null;
  return d;
}
function neededBodyH() {
  var icons = bodyIconIds(), u = icons.length ? unionRect(icons) : null, f = bodyF() || 1;
  var ih = u ? Math.min(260, (u.y1 - u.y) / f) : 0;
  var d = realDescription(), dh = 0;
  if (d) {
    var probe = { data: d.data, font: d.font, style: d.style, weight: d.weight, height: DESC_H, lineSpace: 4, width: vpLayer() ? TEXT_W - 150 : TEXT_W, justify: "center" };
    dh = countLines(probe) * (DESC_H + 4);
  }
  return ih + (ih && dh ? 14 : 0) + dh + 34;
}
// Session 7, point 233 : carte bleue = la plus petite zone du haut qui garde les icônes à leur taille officielle (avec le texte),
// ET une zone du bas qui tient ses icônes et la description ; parmi ceux-là, la plus grande illustration.
// Les icônes ne rapetissent que si aucun modèle ne convient : on prend alors celui qui manque le moins de place.
// upOnly (pose d'une icône) : on ne passe qu'à un modèle avec une zone du haut plus grande, jamais plus petite.

function bluePick(upOnly) {
  var cur = E.templateName(), curBT = BLUE_TOP[cur];
  var needTop = E._topNeed != null ? E._topNeed : (curBT ? curBT[1] - curBT[0] : 122);
  var needBody = (bodyIconIds().length || realDescription()) ? neededBodyH() : 0;
  var best = null, bestDef = 1e9;
  TPL_FAM.blue.forEach(function (t) {
    if (!megaTemplates[t] || !BLUE_TOP[t]) return;
    var top = BLUE_TOP[t][1] - BLUE_TOP[t][0];
    if (upOnly && curBT && top < curBT[1] - curBT[0]) return;
    var def = Math.max(0, needTop - top) + Math.max(0, needBody - (1000 - (BODY_TOP[t] + 42)));
    if (def < bestDef - 0.5) { best = t; bestDef = def; }
  });
  // Changement automatique pendant la pose (points 229-233) : seulement vers un modèle où TOUT tient à taille officielle ;
  // sinon le modèle choisi reste, et les icônes rétrécissent (dernier recours).
  if (upOnly && bestDef > 0.5) return null;
  return best;
}
// Audit G1 : cadenas « Verrouiller le modèle » (enregistré dans la carte : base._tplVerrou ; ancienne RAW = ouvert).
// Fermé : Harmoniser, les versions ◀ N/4 ▶ et la pose d'icônes rangent la carte sans jamais changer de modèle.
E.modeleVerrouille = function () { var b = aLayers.dragdropdiv0; return !!(b && b._tplVerrou); };
E.basculerVerrouModele = function () {
  var b = aLayers.dragdropdiv0; if (!b) return;
  if (b._tplVerrou) delete b._tplVerrou; else b._tplVerrou = true;
  majVerrouModele(); saveToHistory(); autoSaveImmediately();
  toast(b._tplVerrou ? "Modèle verrouillé : « " + ((typeof ALL_TEMPLATES !== "undefined" && ALL_TEMPLATES.filter(function (t) { return t.name === E.templateName(); })[0] || {}).label || E.templateName()) + " » ne changera plus tout seul (Harmoniser, versions, pose d’icônes)." : "Modèle déverrouillé : Harmoniser peut de nouveau choisir le modèle.");
};
function majVerrouModele() {
  var on = E.modeleVerrouille();
  document.querySelectorAll(".tpl-verrou").forEach(function (x) {
    x.textContent = on ? "Modèle verrouillé" : "Modèle libre";
    x.classList.toggle("on", on);
    x.title = on ? "Le modèle de carte ne change plus tout seul. Clic : laisser Harmoniser choisir le modèle." : "Harmoniser peut changer de modèle (taille des zones). Clic : garder le modèle actuel.";
  });
}
E.majVerrouModele = majVerrouModele;
E.autoTemplate = function (upOnly) {
  var b = aLayers.dragdropdiv0, tpl = E.templateName();
  // Point 284 : hauteur de l'image réglée à la main = le modèle ne change plus tout seul.
  if (!vertical() || (b && (b._tplManual || b._tplVerrou || b._imgH)) || typeof swapTemplate !== "function") return false;
  var fam = tpl.split("_")[0], list = TPL_FAM[fam]; if (!list) return false;
  var pick = null;
  if (fam === "blue") pick = bluePick(upOnly);
  if (!pick && upOnly) return false;
  if (!pick) {
    var need = neededBodyH(), lim = 1000;
    for (var i = 0; i < list.length && !pick; i++) if (lim - (BODY_TOP[list[i]] + 42) >= need) pick = list[i];
    if (!pick) pick = list[list.length - 1];
  }
  if (!pick || pick === tpl || !megaTemplates[pick]) return false;
  swapTemplate(pick);
  if (aLayers.dragdropdiv0) delete aLayers.dragdropdiv0._tplManual;
  return true;
};
// Point 569 : « Harmoniser » avec une sélection : SEULEMENT la taille des icônes choisies, rien d'autre sur la carte ne bouge.
// Taille commune : celle de l'icône choisie qui est la plus proche de sa taille officielle (une seule icône : sa taille officielle).
// Chaque icône grandit ou rétrécit sur place ; une icône posée sur une autre icône choisie (cube sur une tuile) suit sa tuile.
function choisies() {
  return harmoTargets().map(L).filter(function (l) {
    if (l.locked || isAst(l) || l._inVP || l._inReq || (l._sm && l._sm.g)) return false;
    if (l.type === "production") return true;
    if (l.type !== "block" || !officialSize(l) || /^(VPs|requisites|templates|icons_extensions)$/.test(cat(l))) return false;
    return cat(l) !== "tags" || !vertical() || E.nativePct(l) !== null;   // badges du coin de la carte : taille fixe
  });
}
function echelleDe(l) { return l.type === "production" ? (Number(l._H) || BODY_H) / BODY_H : l.height / (vertK(l) * officialSize(l).h); }
function harmoniserSelection() {
  var ls = choisies(); if (!ls.length) return 0;
  function dessus(l) {   // la plus petite autre icône choisie qui porte celle-ci
    var c = rectOf(l), cx = c.x + c.w / 2, cy = c.y + c.h / 2;
    return ls.filter(function (o) { var r = rectOf(o); return o !== l && o.type === "block" && r.w * r.h > c.w * c.h * 1.5 && cx > r.x && cx < r.x + r.w && cy > r.y && cy < r.y + r.h; })
      .sort(function (a, b) { return a.width * a.height - b.width * b.height; })[0] || null;
  }
  var porte = ls.map(dessus), bases = ls.filter(function (l, i) { return !porte[i]; });
  var but = bases.length === 1 ? 1 : bases.map(echelleDe).sort(function (a, b) { return Math.abs(Math.log(a)) - Math.abs(Math.log(b)); })[0];
  if (Math.abs(but - 1) < 0.03) but = 1;
  var avant = ls.map(function (l) { return { x: l.x + l.width / 2, y: l.y + l.height / 2, w: l.width, h: l.height, k: but / echelleDe(l) }; }), n = 0;
  ls.forEach(function (l, i) {
    var a = avant[i], b = porte[i] ? avant[ls.indexOf(porte[i])] : null, k = b ? b.k : a.k;
    if (Math.abs(k - 1) < 0.005) return;
    n++;
    if (l.type === "production") { l._uf = but; l._H = Math.round(BODY_H * but); arrangeProd(l); }
    else {
      var f = l._defH ? l.height / (l._defH * vertK(l)) : 1;   // échelle de la rangée (préludes et corporations)
      l.height = b ? Math.max(4, Math.round(a.h * k)) : vertUnit(l, Math.round(officialSize(l).h * but));
      l.width = l._sm ? smartWidth(l) : Math.max(4, Math.round(b ? a.w * k : officialSize(l).w * but));
      if (vertical()) { l._gW = l.width; l._gH = l.height; l._man = true; } else { l._defW = Math.round(l.width / f); l._defH = Math.round(l.height / vertK(l) / f); }   // gardée telle quelle jusqu'à « Harmoniser » toute la carte
    }
    l._auto = false;
    var cx = b ? b.x + (a.x - b.x) * k : a.x, cy = b ? b.y + (a.y - b.y) * k : a.y;
    l.x = Math.round(cx - l.width / 2); l.y = Math.round(cy - l.height / 2);
    if (l.type === "production") arrangeProd(l);
  });
  if (!n && ls.length === 1) return 0;   // une seule icône, déjà à sa taille (souvent : tout juste posée) : toute la carte
  followAsterisks();
  return { n: n, sur: ls.length, pct: Math.round(but * 100) };
}
E.harmonize = function (delta) {
  var fait = !delta && !E._silentHarmo && harmoniserSelection();   // 0 : rien de choisi, ou seulement un texte ou l'illustration : toute la carte
  if (fait) {
    drawProject(); if (fait.n) saveToHistory();
    toast(fait.n ? (fait.sur > 1 ? "Même taille pour les " + fait.sur + " éléments choisis" : "Élément choisi remis à sa taille officielle") + " (" + fait.pct + " %). Le reste de la carte n’a pas bougé." : "Taille déjà bonne : rien n’a changé. Clique dans le vide pour harmoniser toute la carte.");
    return;
  }
  try { fitAllGradients(); } catch (e) { console.warn("[TM]", e); }   // point 95 : le dégradé perso suit le format de la carte
  if (!vertical()) { if (hzFam()) { if (delta) E.hzHarmonize(); else E.hzHarmonizeClick(); } else toast("L’harmonisation automatique marche sur les cartes verticales et horizontales du site."); return; }
  var sel = delta || E._silentHarmo ? harmoTargets() : [], whole = !sel.length, r = roles();
  // « Optimiser la place » (js/ergo/optimiser-place.js) : Harmoniser toute la carte défait d'abord ses réglages (cadres, hauteurs).
  var defaite = whole && !delta && E.placeEffacer ? E.placeEffacer() : false;
  // Point 25 (13 décembre) : « Harmoniser » choisit TOUJOURS le modèle, même choisi à la main dans la liste : texte en 27 et
  // icônes à leur taille officielle dans les zones du haut et du bas les plus petites possibles (illustration la plus grande).
  if (whole && !delta) {
    if (aLayers.dragdropdiv0) delete aLayers.dragdropdiv0._tplManual;
    // Après PR 43 (icônes natives) : la place dont la zone du haut a besoin est mesurée à jour avant de choisir le modèle.
    try { if (BLUE_TOP[E.templateName()]) { topRows().forEach(function (rw) { rw.a._rowF = 1; delete rw.a._man; rw.left.concat(rw.right).forEach(function (l) { delete l._man; }); }); E._autoTplBusy = true; E.layoutTopRows(); E._autoTplBusy = false; } } catch (e) { E._autoTplBusy = false; console.warn(e); }
    try { if (E.autoTemplate()) r = roles(); } catch (e) { console.warn(e); }
  }
  // Point 217 : seul « Harmoniser » reprend les tailles réglées à la main (toute la carte, ou la sélection).
  ids().forEach(function (id) { var l = L(id); if (l && (whole || sel.indexOf(id) >= 0)) { delete l._gW; delete l._gH; } });
  if (aLayers.dragdropdiv0 && whole) delete aLayers.dragdropdiv0._tileStd;
  var f = delta ? (delta > 0 ? 1.1 : 1 / 1.1) : 1;
  // 1) Rangées d'action / d'effet.
  var rows = topRows(), touched = [];
  rows.forEach(function (rw) {
    var mine = whole || sel.some(function (id) { var l = L(id); return l === rw.a || rw.left.indexOf(l) >= 0 || rw.right.indexOf(l) >= 0; });
    if (!mine) return;
    rw.a._rowF = delta ? Math.max(0.5, Math.min(1.4, (rw.a._rowF || 1) * f)) : 1;
    delete rw.a._man; rw.left.concat(rw.right).forEach(function (l) { delete l._man; });   // point 46 : Harmoniser reprend tout
    touched.push(rw.a);
  });
  if (touched.length) E.layoutTopRows(touched);
  // 2) Icônes du corps de la carte : taille naturelle (× réglage fin), rangées centrées.
  // Sans −/+ : retour à la taille OFFICIELLE (proportions du jeu d'origine), position rangée (session 2, point 3).
  if (whole && reqBoxLayer()) delete reqBoxLayer()._larg;   // point 658
  var body = bodyIconIds().filter(function (id) { return whole || sel.indexOf(id) >= 0; });
  if (whole) orderBody(bodyIconIds());
  body.forEach(function (id) {
    var l = L(id);
    if (l.type === "production") { if (whole && !delta) mergeProdLines(l); l._manual = false; l._uf = delta ? Math.max(0.5, Math.min(1.4, (l._uf || 1) * f)) : 1; l._H = Math.round(BODY_H * l._uf); arrangeProd(l); }
    else {
      var n = delta ? natSize(l) : (officialSize(l) || natSize(l)); if (delta) { n = { w: Math.round(n.w * f), h: Math.round(n.h * f) }; }
      l._defW = n.w; l._defH = n.h; delete l._natW; delete l._natH;
      l.height = l._sm && typeof vertUnit === "function" ? vertUnit(l, n.h) : n.h; l.width = l._sm ? smartWidth(l) : n.w;   // point 217
    }
    l._auto = true; l._ax = l.x; l._ay = l.y;
  });
  if (body.length) relayoutAuto();
  followAsterisks();
  // Point 184 : l'ordre a pu changer (dépense avant gain) : le texte écrit tout seul suit.
  try { E.refreshTexts(); } catch (e) { console.warn("[TM]", e); }
  // Point 82 (14 décembre) : le texte d'ambiance et sa ligne sont recalés AVANT la description (avant, ils remontaient
  // après coup et la description passait dessus).
  if (whole && r.flavor && L(r.flavor) && !L(r.flavor)._frame) L(r.flavor).height = FLAVOR_H;
  arrangeReq(); E.layoutFlavor();
  // 3) Description en 27, placée dans l'espace libre ; prérequis et texte d'ambiance recalés.
  if (r.description) harmoDescription(L(r.description), r.description);
  else {
    // Sans description : les icônes rapetissent jusqu'à tenir dans la carte (point 81).
    var fs0 = [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2];
    for (var q0 = 0; q0 < fs0.length; q0++) { applyBodyF(fs0[q0]); relayoutAuto(); followAsterisks(); if (layoutViable(null)) break; }
  }
  unifyTiles(r);
  // Point 41 (après PR 43) : le contenu du rond PV (icône, boîte) est replacé dans le rond.
  if (whole) vpIcons().forEach(fitVP);
  // Textes d'action / d'effet dans un cadre réglé à la main : le cadre se recentre sous sa rangée (point 8).
  if (whole) effectTexts().forEach(function (t2) { if (t2._frame) centerFrameAt(t2, 413, null); });
  arrangeReq(); E.layoutFlavor();
  // Point 82 : Harmoniser aboutit toujours à une carte qui tient : sinon la description est refaite (interligne, puis
  // taille), puis on passe à une version qui laisse plus de place.
  if (whole && !delta && r.description && L(r.description) && !L(r.description)._frame && !layoutViable(r.description)) {
    E.autoDescription(r.description, true);
    var bV = aLayers.dragdropdiv0, m0 = bV ? bV._hmode : undefined;
    for (var hv = 1; hv < HM_N && !layoutViable(r.description) && bV; hv++) { bV._hmode = hv; relayoutAuto(); E.autoDescription(r.description, true); }
    if (bV && !layoutViable(r.description)) { bV._hmode = m0; relayoutAuto(); E.autoDescription(r.description, true); }
  }
  // Point 222 (habillage 18) : le texte FAN MADE reprend la place de notre modèle (jamais celle de la carte scannée).
  if (whole && E.recalerFanMade) { try { E.recalerFanMade(); } catch (e) { console.warn("[TM]", e); } }
  if (defaite && E.artLayer && E.imgCouvrir) E.imgCouvrir(E.artLayer());
  var shrunk = whole && !delta && ((E._topStep || 0) > 0 || bodyF() < 0.99 || (r.description && L(r.description) && L(r.description).height < DESC_H));
  // Points 231 et 239 : textes et icônes ne sont plus jamais réduits par « Harmoniser » : s'il manque de la place, c'est
  // l'illustration qui rétrécit (mise en page de « Optimiser la place »).
  var place = shrunk && !E._natif && E.optimiserPlace && vertical() ? E.optimiserPlace(true) : null;
  if (whole && !delta && !place && !E._natif && hm().harmo && E.espacer) E.espacer();   // point 673
  drawProject(); if (place && E.placerPoigneesImage) E.placerPoigneesImage(); saveToHistory(); updateHarmoLabel();
  // Point 25 : quand même le plus grand modèle ne suffit pas, le texte et les icônes rapetissent (dernier recours) : on le dit.
  if (!E._silentHarmo) toast(delta ? (delta > 0 ? "Icônes agrandies." : "Icônes réduites.") : (whole ? "Toute la carte a été harmonisée (version " + hmIndex() + "/" + HM_N + " : " + hm().n + ")." + (place ? " Il manquait de la place : l’illustration a été réduite, textes et icônes restent à 100 %." : shrunk ? " Pas assez de place même avec le plus grand modèle : texte et icônes un peu réduits." : "") : "Sélection harmonisée."));
};
// ◀ N/4 ▶ : quelques mises en page différentes, dans un ordre régulier (points 56, 185 ; point 39 après PR 43).
E.harmoVersion = function (dir) {
  if (!vertical() && hzFam()) { E.hzVersion(dir); return; }
  var b = aLayers.dragdropdiv0; if (!b || !vertical()) return;
  if (E.placeOptimisee && E.placeOptimisee()) { E.placeVariante(dir); return; }   // point 228
  // Point 39 (après PR 43) : ordre régulier 1, 2, 3, 4 dans les deux sens, retour au début après la dernière
  // (plus de version sautée quand elle donne la même carte : l'ordre restait irrégulier).
  var m = ((hmIndex() - 1 + dir + HM_N) % HM_N) + 1;
  E._silentHarmo = true;
  try { b._hmode = m; groupSelection = []; selectedLayerId = null; E.harmonize(0); }
  finally { E._silentHarmo = false; }
  updateHarmoLabel();
  toast("Version " + hmIndex() + "/" + HM_N + " : " + hm().n);
};
function updateHarmoLabel() {
  updateMagnetBtn();
  var lab = $("harmo-ver"); if (!lab) return;
  if (!vertical() && hzFam()) { lab.textContent = E.hzModeIndex() + "/" + E.hzModeCount; lab.title = "Variante de disposition : " + E.hzModeName(); return; }
  var bL = aLayers.dragdropdiv0;
  if (bL && bL._place && bL._placeN) { lab.textContent = (bL._placeH ? bL._placeN : Number(bL._placeV) || 0) + 1 + "/" + (Number(bL._placeN) + 1); lab.title = "Disposition de la carte optimisée" + (bL._placeH ? " : espacement harmonieux" : ""); majVerrouModele(); return; }
  lab.textContent = hmIndex() + "/" + HM_N; lab.title = "Disposition (variante de mise en page) : " + hm().n;
  majVerrouModele();
}
E.updateHarmoLabel = updateHarmoLabel;
// Session 2, point 8 : un cadre de texte réglé à la main garde sa taille, mais « Harmoniser » le replace là où
// le site mettrait la description, et centre le texte dedans (en largeur et en hauteur).
function centerFrameAt(t2, cx, cy) {
  var fw = Number(t2.width) || 300, fh = t2._frame ? t2._frame.h : 0, f0 = E.frameRect(t2);
  t2.justify = "center"; if ((t2.role === "description" || t2.role === "effect" || t2.role === "effect2") && !t2._regle) t2.height = E.tailleVoulue(t2);
  cx = Math.max(SIDE_L + fw / 2, Math.min(SIDE_R - fw / 2, cx));
  if (cy === null || cy === undefined) cy = f0.y + f0.h / 2;
  t2.x = Math.round(cx);
  var tb = E.textBounds(t2), top = cy - fh / 2, pad = Math.max(0, (fh - tb.h) / 2), textTop = top + pad;
  t2.y = Math.round(t2.y + (textTop - tb.y));
  if (t2._frame) { t2._frame.dy = -Math.round(pad); delete t2._frame.ty; }   // le cadre commence au-dessus du texte : texte centré en hauteur
}
function harmoDescription(d, id) {
  if (!d || !d._frame) { E.autoDescription(id, true); return; }
  var fw = d.width, fh = d._frame.h;
  // Place automatique de la description (sans cadre), puis on y remet le cadre à sa taille.
  delete d._frame; E.autoDescription(id, true);
  var b = E.textBounds(d), cx = d.justify === "center" ? d.x : b.x + b.w / 2;
  cx = Math.max(SIDE_L + fw / 2, Math.min(SIDE_R - fw / 2, cx));
  // Le cadre garde sa taille, son haut là où commencerait le texte automatique ; le texte coule dedans (point 58).
  d.width = fw; d._frame = { h: fh }; delete d._flow;
  fitFrame(d, id, { x: Math.round(cx - fw / 2), y: Math.round(b.y), w: fw, h: fh });
}
// ---------- Zoom de l'illustration (session 5, point 178) ----------
function selectedImage() { var l = selectedLayerId ? L(selectedLayerId) : null; return l && isImage(l) && !l.locked ? l : null; }
function zoomImage(l, dir) {
  var f = dir > 0 ? 1.05 : 1 / 1.05, cx = l.x + l.width / 2, cy = l.y + l.height / 2;
  l.width = Math.max(20, Math.round(l.width * f)); l.height = Math.max(20, Math.round(l.height * f));
  l.x = Math.round(cx - l.width / 2); l.y = Math.round(cy - l.height / 2);
  drawProject();
}
// L'image remplit toute la fenêtre d'illustration (comme quand elle vient d'être posée), avec 3 px de débord (point 177).
function fitImage(l) {
  var win = window.TMImport && window.TMImport.artWindow && window.TMImport.artWindow[E.templateName()];
  var im = typeof userImageList !== "undefined" ? userImageList[l.iNum] : null;
  if (!win || !im) return false;
  var iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height; if (!iw || !ih) return false;
  var wx = win[0] - 3, wy = win[1] - 3, ww = win[2] - win[0] + 6, wh = win[3] - win[1] + 6, r = Math.max(ww / iw, wh / ih);
  l.sx = 0; l.sy = 0; l.swidth = iw; l.sheight = ih;
  l.width = Math.round(iw * r); l.height = Math.round(ih * r);
  l.x = Math.round(wx + (ww - l.width) / 2); l.y = Math.round(wy + (wh - l.height) / 2);
  return true;
}
E.zoomImage = zoomImage; E.fitImage = fitImage;
// Session 6, point 201 : molette = zoom de l'illustration, seulement si elle est sélectionnée (cadre orange) ET que la souris
// est dessus. Le point sous la souris reste en place. Sinon la molette fait défiler la page comme d'habitude.
(function () {
  var timer = null;
  function wire() {
    var c = document.getElementById("cmcanvas"); if (!c) { setTimeout(wire, 300); return; }
    c.addEventListener("wheel", function (ev) {
      var img = selectedImage(); if (!img || !ev.deltaY) return;
      var r = c.getBoundingClientRect(), px = (ev.clientX - r.left) * c.width / r.width, py = (ev.clientY - r.top) * c.height / r.height;
      if (px < img.x || px > img.x + img.width || py < img.y || py > img.y + img.height || E.imageCachee(img, px, py)) return;
      ev.preventDefault();
      var f = ev.deltaY < 0 ? 1.05 : 1 / 1.05;
      var w = Math.max(20, Math.round(img.width * f)), h = Math.max(20, Math.round(img.height * f));
      if (w === 20 || h === 20) return;
      img.x = Math.round(px - (px - img.x) * w / img.width); img.y = Math.round(py - (py - img.y) * h / img.height);
      img.width = w; img.height = h;
      drawProject();
      clearTimeout(timer); timer = setTimeout(function () { try { saveToHistory(); } catch (e) { console.warn("[TM]", e); } }, 400);
    }, { passive: false });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire); else wire();
})();
// Point 72 (habillage 5) : petites icônes dessinées (pas d'émoji).
var ICO_ECRIRE = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M4 20h4l10-10-4-4L4 16v4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M13 7l4 4" stroke="currentColor" stroke-width="2"/></svg>';
var ICO_AIMANT = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M5 3v9a7 7 0 0 0 14 0V3h-4.5v9a2.5 2.5 0 0 1-5 0V3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M5 7.5h4.5M14.5 7.5H19" stroke="currentColor" stroke-width="2"/></svg>';
// Point 71 (habillage 5) : « Ajuster » (illustration ajustée à la fenêtre de la carte), appelé depuis le calque de l'image.
E.ajusterImage = function (id) {
  var img = id ? L(id) : selectedImage();
  if (!img || !isImage(img)) { toast("Sélectionne d’abord l’illustration (clic dessus)."); return false; }
  if (img.locked) { toast("L’illustration est verrouillée (cadenas) : déverrouille-la d’abord."); return false; }
  if (fitImage(img)) { drawProject(); saveToHistory(); toast("Illustration ajustée à la fenêtre."); return true; }
  toast("Ce modèle de carte n’a pas de fenêtre d’illustration connue."); return false;
};

// Point 169 (habillage 11) : la colonne #carte-outils (Écrire les textes, Hauteur de l'image, Aimant) reste à gauche de la
// carte, centrée sur la partie VISIBLE de la carte : en zoom, elle suit le défilement de la zone de la carte.
function placerOutilsCarte(outils) {
  var attente = false;
  function placer() {
    attente = false;
    var stage = document.getElementById("canvas-stage"), cv = document.getElementById("cmcanvas"), bar = outils.parentNode;
    if (!stage || !cv || !bar || !outils.offsetHeight) return;
    var st = stage.getBoundingClientRect(), c = cv.getBoundingClientRect(), br = bar.getBoundingClientRect();
    var haut = Math.max(c.top, st.top), bas = Math.min(c.bottom, st.bottom);
    if (bas - haut < outils.offsetHeight) { haut = c.top; bas = c.bottom; }
    var y = (haut + bas) / 2 - outils.offsetHeight / 2;
    y = Math.max(c.top, Math.min(y, c.bottom - outils.offsetHeight));
    outils.style.top = Math.round(y - br.top) + "px";
  }
  function plusTard() { if (attente) return; attente = true; requestAnimationFrame(placer); }
  E.placerOutilsCarte = plusTard;
  setTimeout(function () {
    var stage = document.getElementById("canvas-stage"), cv = document.getElementById("cmcanvas");
    if (stage) stage.addEventListener("scroll", plusTard, { passive: true });
    window.addEventListener("resize", plusTard);
    if (window.ResizeObserver) { var ro = new ResizeObserver(plusTard); if (cv) ro.observe(cv); if (stage) ro.observe(stage); }
    plusTard();
  }, 0);
}

function buildHarmoBar() {
  if ($("harmo-bar")) return;
  var bar = document.createElement("div"); bar.id = "harmo-bar";
  bar.addEventListener("mousedown", function (e) { e.stopPropagation(); });
  function b(txt, title, fn) { var x = document.createElement("button"); x.type = "button"; x.textContent = txt; x.title = title; x.onclick = function (e) { e.stopPropagation(); fn(); }; bar.appendChild(x); return x; }
  // Points 70 à 73 (habillage 5) : barre la plus petite possible.
  //  - 70 : UN seul bloc « ◀ Harmoniser n/4 ▶ » : clic au centre = Harmoniser, flèches = autre disposition.
  //  - 71 : « Ajuster » est dans le calque de l'image (bouton « Ajuster à la fenêtre »), plus ici.
  //  - 72 : « Écrire les textes », « Régler la hauteur de l'image » (⇕, js/ergo/hauteur-image.js) et « Aimant » = petites icônes
  //         avec une bulle d'aide.
  //  - 73 : plus de bouton « Modèle libre / verrouillé » : régler la hauteur de l'image verrouille le modèle tout seul
  //         (base._tplVerrou, toujours lu et écrit dans le RAW).
  var disp = document.createElement("span"); disp.className = "harmo-disp"; disp.id = "harmo-disp"; bar.appendChild(disp);
  disp.appendChild(b("◀", "Disposition précédente (variante de mise en page)", function () { E.harmoVersion(-1); })); disp.lastChild.id = "harmo-prev";
  var hg = b("Harmoniser", "Rien de sélectionné : remet les icônes à leur taille officielle et range toute la carte (description en 27). Avec une sélection : donne seulement la même taille aux icônes choisies, le reste ne bouge pas. Les flèches ◀ ▶ changent de disposition.", function () { E.harmonize(0); }); hg.id = "harmo-go";
  disp.appendChild(hg);
  var lab = document.createElement("span"); lab.id = "harmo-ver"; lab.textContent = "1/" + HM_N; disp.appendChild(lab);
  disp.appendChild(b("▶", "Disposition suivante (équilibrée, icônes prioritaires, icônes à gauche, une seule ligne, espacement harmonieux)", function () { E.harmoVersion(1); })); disp.lastChild.id = "harmo-next";
  // Point 147 (habillage 9, audit E17) : « Écrire les textes », « Régler la hauteur de l'image » et « Aimant » passent sur le
  // CÔTÉ GAUCHE de la carte (colonne #carte-outils, toujours dans la barre pour garder leur style) ; au-dessus de la carte
  // restent le zoom et « ◀ Harmoniser ▶ ».
  var outils = document.createElement("span"); outils.id = "carte-outils"; bar.appendChild(outils);
  // Point 51 (après PR 43) : « Écrire les textes » juste à côté d'« Harmoniser » (avant : dans la barre de gauche).
  var ec = b("", "Écrire les textes : écrit la description et les textes d’action et d’effet d’après les icônes. Un texte sélectionné : seulement celui-là", function () { E.writeAllTexts(); });
  ec.id = "harmo-write"; ec.className = "harmo-ico"; ec.innerHTML = ICO_ECRIRE; ec.setAttribute("aria-label", "Écrire les textes"); outils.appendChild(ec);
  // Point 76 (14 décembre) : les boutons − / + (doublon du zoom) sont retirés ; le curseur « Zoom » est dans cette barre.
  var mg = b("", "", function () { E.toggleMagnet(); }); mg.id = "magnet-btn"; mg.classList.add("harmo-ico"); outils.appendChild(mg);
  updateMagnetBtn();
  placerOutilsCarte(outils);
  var zb = document.querySelector(".zoom-sidebar-bar");
  // Point 109 : le curseur est le PREMIER élément de la barre (à gauche) : il ne bouge jamais quand la carte change de taille.
  if (zb) { zb.classList.add("in-harmo"); zb.addEventListener("mousedown", function (e) { e.stopPropagation(); }); bar.insertBefore(zb, bar.firstChild); }
  // Point 109 : hors de « canvas-main-wrap » (zoomé), pour que le zoom ne déplace ni ne grossisse la barre.
  var st = $("canvas-stage"), wrap = $("canvas-main-wrap");
  if (st) st.insertBefore(bar, st.firstChild); else (wrap || document.body).appendChild(bar);
  // La carte commence sous la barre (une ou deux rangées de boutons selon la largeur de la carte).
  if (st && window.ResizeObserver) new window.ResizeObserver(function () { st.style.paddingTop = (bar.offsetHeight ? bar.offsetHeight + 8 : 0) + "px"; }).observe(bar);
}

// ---------- « Support badge » : seulement pour les corporations et les préludes (point 22) ----------
function updateSidebarForTemplate() {
  updateHarmoLabel();
  var i = idxOf("misc", "corp_tag_holder"), el = i >= 0 ? $("image" + i) : null;
  if (el) el.style.display = vertical() ? "none" : "";
  var hb = $("harmo-bar"); if (hb) hb.style.display = (vertical() || hzFam()) && Object.keys(aLayers).length > 1 ? "flex" : "none";
  // Point 120 : ◀ N/4 ▶ aussi sur les Préludes et corporations (variantes de disposition).
  ["harmo-prev", "harmo-ver", "harmo-next"].forEach(function (k) { var x = $(k); if (x) x.style.display = vertical() || hzFam() ? "" : "none"; });
}
E.updateSidebarForTemplate = updateSidebarForTemplate;

// ---------- Petit message en bas de l'écran ----------
function toast(msg) {
  var el = $("ergo-toast");
  if (!el) {
    el = document.createElement("div"); el.id = "ergo-toast";
    el.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#222c;color:#fff;padding:9px 16px;border-radius:8px;font:13px Roboto,sans-serif;z-index:9999;pointer-events:none;transition:opacity .3s;";
    document.body.appendChild(el);
  }
  el.textContent = msg; el.style.opacity = "1";
  clearTimeout(el._t); el._t = setTimeout(function () { el.style.opacity = "0"; }, 3500);
}
E.toast = toast;

// ---------- Sections de la barre latérale : ouvert / fermé mémorisé ----------
function initSections() {
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem("tm_sb_open") || "{}") || {}; } catch (e) { console.warn("[TM]", e); }
  Object.keys(saved).forEach(function (id) {
    var el = $(id); if (!el) return;
    var btn = el.previousElementSibling;
    el.classList.toggle("open", !!saved[id]);
    if (btn && btn.classList.contains("sb-sec-btn")) btn.classList.toggle("open", !!saved[id]);
  });
  var orig = window.toggleSec;
  window.toggleSec = function (btn, id) {
    orig(btn, id);
    try {
      var st = JSON.parse(localStorage.getItem("tm_sb_open") || "{}") || {};
      st[id] = $(id).classList.contains("open");
      localStorage.setItem("tm_sb_open", JSON.stringify(st));
    } catch (e) { console.warn("[TM]", e); }
  };
}

// ---------- Ressources : boîte de production d'abord, puis le plateau joueur, puis les autres ----------
// Ordre des boutons de la rubrique Ressources = ordre des fiches du catalogue (js/catalogue.js) ; le M€, rangé ici
// bien que son image soit dans misc/, et la boîte de production sont remis à leur place.
function sortResources() {
  var host = $("resources"); if (!host) return;
  var kids = Array.prototype.slice.call(host.children), owners = [], prod = $("sb-prod-res");
  kids.forEach(function (k) { if (k.classList.contains("sb-icon") && k !== prod && /^image\d+$/.test(k.id)) owners.push(k); });
  function rank(el) { return Number(el.id.slice(5)); }
  owners.sort(function (a, b) { return rank(a) - rank(b); });
  if (prod) host.appendChild(prod);
  owners.forEach(function (o) {
    host.appendChild(o);
    var b = blockList[Number(o.id.slice(5))], f = b && b.folderOwner ? $("sbfolder-" + b.folderOwner) : null;
    if (f && f.parentNode === host) host.appendChild(f);
  });
  // Session 7, point 242 : le bouton texte « Ressources spéciales » et son dossier restent à la fin.
  var to = $("sbowner-res_special"), tf = $("sbfolder-res_special");
  if (to && to.parentNode === host) { host.appendChild(to); if (tf && tf.parentNode === host) host.appendChild(tf); }
}
function setupResources() {
  var host = $("resources"); if (!host || $("sb-prod-res")) return;
  var a = document.createElement("a"); a.href = "#"; a.id = "sb-prod-res"; a.className = "sb-icon"; a.draggable = true;
  a.title = "Boîte de production : glisse des ressources dedans (en haut = baisse, en bas = hausse)";
  var cv = document.createElement("canvas"); cv.width = 76; cv.height = 76; cv.style.cssText = "width:38px;height:38px;border-radius:3px;";
  var c = cv.getContext("2d"), g = c.createLinearGradient(0, 0, 0, 76);
  g.addColorStop(0, "#9d6c43"); g.addColorStop(1, "#5a412c"); c.fillStyle = g; c.fillRect(6, 6, 64, 64);
  c.strokeStyle = "#c0c0c0"; c.lineWidth = 5; c.strokeRect(6, 6, 64, 64);
  var lbl = document.createElement("span"); lbl.innerText = "Production";
  a.appendChild(cv); a.appendChild(lbl);
  a.addEventListener("click", function (e) { e.preventDefault(); addProduction(); });
  a.addEventListener("dragstart", function (e) { e.dataTransfer.setData("text/plain", "production"); e.dataTransfer.effectAllowed = "copy"; window._sbDragType = "production"; });
  host.insertBefore(a, host.firstChild);
  var orig = window._registerBlockInMenu, tmr = null;
  if (typeof orig === "function") {
    window._registerBlockInMenu = function () {
      var out = orig.apply(this, arguments);
      clearTimeout(tmr); tmr = setTimeout(sortResources, 30);
      return out;
    };
  }
  sortResources();
}

// Boutons cliqués exprès : ils agissent même quand l'aimant est coupé (point 73) : voir js/ergo/aimant-coupe.js.
E.toggleMagnet = function () {
  var b = aLayers.dragdropdiv0; if (!b) return;
  if (b._magOff) delete b._magOff; else b._magOff = true;
  if (E.oublierPositions) E.oublierPositions();
  updateMagnetBtn(); saveToHistory();
  toast(b._magOff ? "Aimant coupé : chaque élément bouge seul, rien ne s’accroche ni ne se recentre. Une boîte emmène ce qu’elle contient. Harmoniser et la barre sous une icône marchent toujours." : "Aimant remis : placement et textes automatiques.");
};
function updateMagnetBtn() {
  var x = $("magnet-btn"); if (!x) return;
  var off = !!(aLayers.dragdropdiv0 && aLayers.dragdropdiv0._magOff);
  // Point 174 (habillage 12) : l'icône n'est posée qu'UNE fois. La remplacer à chaque dessin de la carte (appelé dès
  // l'appui du bouton de la souris) détruisait l'icône sous le pointeur entre l'appui et le relâchement : le navigateur
  // n'envoyait plus le clic et l'aimant ne se décochait plus.
  if (!x.firstChild) x.innerHTML = ICO_AIMANT;
  x.setAttribute("aria-label", off ? "Aimant coupé" : "Aimant");   // point 72 : icône d'aimant
  // Redesign (19 décembre) : aimant actif = violet énergie, aimant coupé = rouge (couleurs dans css/habillage.css).
  x.classList.toggle("on", !off); x.classList.toggle("tm-danger", off);
  x.title = off ? "Aimant (coupé) : rien n’est automatique. Clique pour remettre le placement et les textes automatiques." : "Aimant : clic pour couper tout ce qui est automatique (placement, aimantation, tailles, textes écrits tout seuls…) pour reprendre la main";
}
E.updateMagnetBtn = updateMagnetBtn;
// Point 145 (habillage 9, audit E14) : « Supprimer le point de victoire » n'apparaît que s'il y a un PV sur la carte.
function majBoutonPV() {
  var b = $("vp-remove"); if (!b) return;
  var on = false;
  try { on = !!(Object.keys(aLayers).length && (vpCircleLayers().length || vpIcons().length)); } catch (e) { on = false; }
  var v = on ? "" : "none"; if (b.style.display !== v) b.style.display = v;
}
var _syncPV = E.sync;
E.sync = function () { var r = _syncPV ? _syncPV.apply(this, arguments) : undefined; majBoutonPV(); return r; };
// Point 150 (habillage 9, audit E22) : Points de victoire en rangées nommées : « PV fixes » (1 à 5 PV), « PV par élément »
// (1 PV par…, 2 PV par…), puis « Fond PV » et « −PV ». Affichage seulement (ordre des boutons, titres de rangée).
var VP_RANGEES = [["PV fixes", ["1", "2", "3", "4", "5"]], ["PV par élément", ["1_for", "2_for"]], ["Fond et PV négatifs", ["blank", "VPnegative", "misc/vp_negatif_inconnu"]]];
function sortVPs() {
  var host = $("VPs"); if (!host) return;
  VP_RANGEES.forEach(function (r, k) {
    var t = $("vp-rangee-" + k);
    if (!t) { t = document.createElement("div"); t.id = "vp-rangee-" + k; t.className = "sb-rangee-titre"; t.textContent = r[0]; }
    host.appendChild(t);
    r[1].forEach(function (sv) { var k2 = sv.split("/"), i = k2[1] ? idxOf(k2[0], k2[1]) : idxOf("VPs", sv), el = i >= 0 ? $("image" + i) : null; if (el) host.appendChild(el); });
  });
}
function setupVPs() {
  var orig = window._registerBlockInMenu, tmr = null;
  if (typeof orig === "function") window._registerBlockInMenu = function () { var out = orig.apply(this, arguments); clearTimeout(tmr); tmr = setTimeout(sortVPs, 40); return out; };
  sortVPs();
}
function init() {
  wrapReqButtons();
  setupVPs();
  setupResources();
  buildClickModeBars();
  buildHarmoBar();
  E.setTagMode(tagMode);
  E.renderHome();
  initSections();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
