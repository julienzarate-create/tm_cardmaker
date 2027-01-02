"use strict";
// ---------- Zone active (session 4, point 102) ----------
// Un clic dans une zone vide de la carte la rend « active », sans rien dessiner : les éléments cliqués ensuite dans la barre
// de gauche y vont, l'un après l'autre (encadré de prérequis, emplacements des badges, gauche ou droite de la flèche ou des
// deux-points, pastille PV, zone de la description). Un élément qui n'a pas sa place dans la zone va dans la description.
// Échap, un autre clic ou la suppression d'un élément remet la zone à zéro. Sans clic : zone de la description.
E.zone = null;
function zoneAtPoint(x, y) {
  if (!vertical()) return null;
  var rb = reqBoxLayer();
  if (rb && inReqDrop(rb, x, y)) return { k: "req" };
  if (inTagZone(x, y)) return { k: "tags" };
  var bt = BLUE_TOP[E.templateName()];
  if (bt && y >= bt[0] - 10 && y <= bt[1]) {
    var best = null;
    ids().forEach(function (aid) {
      var a = L(aid); if (!a || cat(a) !== "misc" || (src(a) !== "arrow" && src(a) !== "colon" && src(a) !== "equals")) return;
      var d = Math.abs(a.y + a.height / 2 - y); if (!best || d < best.d) best = { a: a, d: d };
    });
    if (best) return { k: "row", a: uidOf(best.a), s: x < best.a.x + best.a.width / 2 ? "L" : "R" };
  }
  if (inVPCircle(x, y)) return { k: "vp" };
  return { k: "body" };
}
document.addEventListener("keydown", function (e) { if (e.key === "Escape") E.zone = null; });
// Session 4, point 103 : l'encadré de prérequis attrape un élément lâché un peu à côté de lui (il est fin).
function inReqDrop(box, x, y) { return !!box && x >= box.x - 24 && x <= box.x + box.width + 24 && y >= box.y - 26 && y <= box.y + box.height + 26; }
function inBoxStrict(b, x, y) { return !!b && x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height; }
// Boîte de production visée par un dépôt, sauf si l'élément est lâché près de l'encadré de prérequis, hors de la boîte elle-même.
function dropBoxAt(l, x, y) {
  if (!canSmart(l) && !isOrL(l)) return null;
  var pb = prodBoxAt(x, y); if (!pb) return null;
  if (canReq(l) && !pb._inReq && inReqDrop(reqBoxLayer(), x, y) && !inBoxStrict(pb, x, y)) return null;
  return pb;
}
// Rangée d'action / d'effet de la zone active : l'élément cliqué se range du bon côté de la flèche.
function zoneRowPlace(id, layer, z) {
  var a = zoneOwner(z.a); if (!a || !L(idOf(a))) return false;
  if (!canSmart(layer) && !isOrL(layer) && layer.type !== "production") return false;
  if (layer.type === "block" && canSmart(layer)) ensureSm(layer);
  if (!layer.width) layer.width = 80; if (!layer.height) layer.height = 80;
  if (layer.type === "block" && canSmart(layer)) layer.width = smartWidth(layer);
  layer.y = Math.round(a.y + a.height / 2 - layer.height / 2);
  layer.x = Math.round(z.s === "L" ? a.x - layer.width - 6 - (z.n || 0) : a.x + a.width + 6 + (z.n || 0));
  z.n = (z.n || 0) + 2;   // l'élément suivant arrive juste après (la rangée se remet en ordre ensuite)
  layer._auto = false; layer._zone = { k: z.a, s: z.s };
  if (z.s === "R") layer._rowA = z.a;
  E.layoutTopRows(); E.refreshTexts(); E.layoutTopRows(); fixDescription();
  return true;
}
// Point 786 : taille imprimée officielle d'une icône du corps (ressource 78, carte 1/3 plus haute…), donnée dès la pose,
// que l'icône soit cliquée ou glissée, aimant allumé ou coupé. Avant, une icône glissée gardait 92 px (118 %).
function tailleOfficielle(layer) {
  if (!layer || layer.type !== "block" || layer._pvLibre) return false;
  var c = cat(layer), s = src(layer);
  if (!BODY_CATS[c] || c === "tags" || c === "VPs" || c === "requisites") return false;
  if (c === "misc" && (s === "effect" || s === "corp_tag_holder")) return false;
  var o = officialSize(layer), f = bodyF(); if (!o) return false;
  layer._defW = o.w; layer._defH = o.h; layer.height = Math.round(o.h * f);
  layer.width = canSmart(layer) ? (ensureSm(layer), smartWidth(layer)) : Math.round(o.w * f);
  return true;
}
// ---------- Crochets appelés par l'éditeur ----------
// Aimant coupé : une icône cliquée dans la barre latérale arrive au milieu de la zone grise (en cascade), sans rien ranger.
function magnetPlace(id, layer, b) {
  var c = b.putUnder;
  if (!BODY_CATS[c] && c !== "tags") return false;
  if (c === "misc" && (b.src === "effect" || b.src === "corp_tag_holder")) return false;
  if (!layer.width) layer.width = 92; if (!layer.height) layer.height = 92;
  if (c === "tags") { layer.width = TAG_SMALL; layer.height = TAG_SMALL; layer._defW = TAG_SMALL; layer._defH = TAG_SMALL; }
  if (!layer._defW) { layer._defW = layer.width; layer._defH = layer.height; }
  tailleOfficielle(layer);   // point 786 : l'aimant coupé ne règle que la PLACE, jamais la taille
  if (layer.type === "block" && canSmart(layer)) { ensureSm(layer); layer.width = smartWidth(layer); }
  layer._auto = false;
  if (E.dropping) return true;   // glissée depuis la barre latérale : elle reste où on la lâche
  var z = bodyZone(), k = (E._magN = ((E._magN || 0) + 1) % 8);
  layer.x = Math.round(413 - layer.width / 2 + k * 18); layer.y = Math.round(z.topCenter + 20 + k * 18);
  layer._auto = false;
  return true;
}
E.afterAddBlock = function (id, layer, b) {
  if (E.quiet || !b) return;
  if (b.putUnder === "icons_extensions") { E.extAfterAdd(id, layer, b); return; }   // points 96 à 98
  if (magnetOff() && vertical() && magnetPlace(id, layer, b)) return;
  var prevSel = selectedLayerId && selectedLayerId !== id ? L(selectedLayerId) : null;
  // Zone active (point 102) : seulement quand rien n'est sélectionné (un élément sélectionné garde la main).
  // Lot B : Prélude et corporation : zones (bas / départ, cadres EFFET / ACTION) rangées automatiquement.
  if (!vertical() && hzFam() && E.hzAfterAdd(id, layer, b, prevSel)) return;
  var zn = !prevSel && !E.dropping && vertical() ? E.zone : null;
  if (zn && zn.k === "row" && BLUE_TOP[E.templateName()] && !(b.putUnder === "misc" && (b.src === "arrow" || b.src === "colon" || b.src === "asterisc")) && zoneRowPlace(id, layer, zn)) return;
  if (zn && zn.k === "vp" && canSmart(layer) && vpLayer()) { if (setInVP(id)) { E.refreshTexts(); fixDescription(); return; } }
  if (zn && zn.k === "tags" && b.putUnder === "tags") { var kz = freeTagSlot(id); if (kz >= 0) { putTagInSlot(layer, kz); fixDescription(); return; } }
  // Point 66 : avec « Zone badge » actif, un clic dans le corps (ou sur une carte neuve) ne détourne plus le badge vers le centre.
  if (zn && zn.k === "body" && b.putUnder === "tags" && tagMode === "req") {
    layer.width = TAG_SMALL; layer.height = TAG_SMALL; layer._appliedPreset = "Small Tag"; layer._defW = TAG_SMALL; layer._defH = TAG_SMALL;
    placeInBody(id); fixDescription(); E.refreshTexts(); return;
  }
  // « / » cliqué juste après une boîte de production (ou une de ses icônes) : il va dans la boîte (point 5).
  if (b.putUnder === "misc" && b.src === "bar" && vertical() && !E.dropping) {
    var sbox = prevSel ? (prevSel.type === "production" ? prevSel : boxOf(prevSel)) : null;
    if (sbox && prevSel !== sbox && prevSel._sm && !perItem(prevSel) && !isOrL(prevSel) && boxOf(prevSel) === sbox && sbox._lay !== "h") { slashAfter(sbox, prevSel, id); E.refreshTexts(); fixDescription(); return; }   // point 31
    if (sbox) { slashInto(sbox, prevSel._sm && prevSel._sm.row === "neg" ? "neg" : "pos", id); return; }
  }
  // Astérisque : il se colle à l'icône qu'on vient de poser (point 16).
  if (b.putUnder === "misc" && b.src === "asterisc" && vertical()) { if (!E.dropping) attachAsterisk(id, prevSel); return; }
  // Pastille PV sélectionnée : l'icône cliquée va dans le rond (« 1 PV par … », point 49).
  // Point 37 (13 décembre) : pastille « N PV / » encore vide : l'élément cliqué ensuite va dans le rond, après le « / ».
  var vpv = typeof vpValueLayer === "function" ? vpValueLayer() : null, vpWaits = !!(vpv && /_for$/.test(src(vpv)) && !vpIcons().length);
  if (canSmart(layer) && vertical() && !E.dropping && vpWaits && !(prevSel && (prevSel._inReq || (prevSel._sm && prevSel._sm.g))) && clickMode(b.putUnder) !== "req" && !(zn && zn.k === "req")) {
    if (setInVP(id)) { E.refreshTexts(); fixDescription(); return; }
  }
  if (canSmart(layer) && prevSel && vertical() && !E.dropping && !prevSel._inReq && (prevSel._inVP || (cat(prevSel) === "VPs" && (prevSel === vpLayer() || /_for$/.test(src(prevSel)))))) {
    if (setInVP(id)) { E.refreshTexts(); fixDescription(); return; }
  }
  // Point 137 (habillage 9) : sélecteur « Points de victoire » : l'élément cliqué va dans le rond « 1 PV par… ».
  if (canSmart(layer) && vertical() && !E.dropping && clickMode(b.putUnder) === "vp" && !(prevSel && (prevSel._inReq || boxOf(prevSel) || prevSel.type === "production"))) {
    if (setInVP(id)) { E.refreshTexts(); fixDescription(); return; }
  }
  // Prérequis : clic sur une icône juste après avoir choisi un prérequis (ou une de ses icônes), ou mode « Prérequis » du panneau.
  if (canReq(layer) && vertical() && !E.dropping && (clickMode(b.putUnder) === "req" || (zn && zn.k === "req") || (prevSel && (prevSel._inReq || (cat(prevSel) === "requisites" && src(prevSel) !== "normal" && !prevSel._reqLibre) || prevSel.role === "req")))) {
    if (!reqBoxLayer()) { E.quiet = true; addBlock(idxOf("requisites", "min_medium")); E.quiet = false; E.afterAddBlockCore(lastLayerIdCore(), L(lastLayerIdCore()), blockList[idxOf("requisites", "min_medium")]); }
    if (canSmart(layer)) ensureSm(layer);
    putInReq(id); E.refreshTexts(); fixDescription(); return;
  }
  // Flèche, deux-points ou icône d'une rangée d'action / d'effet sélectionnée : l'icône cliquée va juste après, dans la rangée.
  // « = » cliqué quand les deux-points d'un effet sont sélectionnés : il les remplace (point 31).
  if (b.putUnder === "misc" && b.src === "equals" && prevSel && cat(prevSel) === "misc" && src(prevSel) === "colon" && vertical() && !E.dropping) {
    layer.width = 46; layer.height = 30; layer.x = Math.round(prevSel.x + prevSel.width / 2 - 23); layer.y = Math.round(prevSel.y + prevSel.height / 2 - 15); layer._auto = false;
    var pid = idOf(prevSel); removeLayer(pid); E.layoutTopRows(); E.refreshTexts(); fixDescription(); return;
  }
  // Une boîte de production (ou une de ses icônes) est sélectionnée : la ressource va dedans, même dans une rangée du haut.
  // Session 4 : un « OU » y va aussi (point 116) ; l'icône suivante reprend le signe de celle sélectionnée (point 113).
  if ((canSmart(layer) || isOrL(layer)) && prevSel && !E.dropping && vertical()) {
    var pbox0 = prevSel.type === "production" ? prevSel : boxOf(prevSel);
    var row0 = prevSel._sm && prevSel._sm.row === "neg" ? "neg" : "pos";
    // Point 210 : une carte, un animal, une NT… ne vont dans la boîte qu'après un « / » ; sinon ils se posent à côté.
    if (pbox0 && !prodAccepts(pbox0, row0, layer)) pbox0 = null;
    if (pbox0) {
      if (canSmart(layer)) ensureSm(layer); if (!layer.width) layer.width = 60; if (!layer.height) layer.height = 60;
      joinProd(id, pbox0, row0, prevSel.type === "production" || isOrL(prevSel) ? undefined : prodSign(prevSel), prevSel.type !== "production" && prevSel._sm && !perItem(prevSel) && !perItem(layer) ? (prevSel._sm.ln || 0) : undefined);
      E.refreshTexts(); if (topRowOf(pbox0)) E.layoutTopRows(); fixDescription(); return;
    }
  }
  // Point 281 (18 décembre) : le « / » cliqué juste après une icône de la rangée Action / Effet (ou la flèche, les deux-points)
  // entre dans la rangée comme un badge ou une ressource : il suit l'élément sélectionné, l'élément suivant vient après lui,
  // et le cadre s'adapte (avant, il partait en bas de la carte).
  // Point 286 : « = » cliqué quand une icône d'une rangée (flèche ou deux-points) est sélectionnée : il entre dans la rangée, juste
  // après elle (« plante : plante = 3 M€ »).
  var egalIci = isEgalG(layer) && prevSel && vertical() && !E.dropping && BLUE_TOP[E.templateName()] ? topRowOf(prevSel) : null;
  if (egalIci && isEgalG(egalIci.a)) egalIci = null;
  if ((canSmart(layer) || isOrL(layer) || isBarG(layer) || egalIci) && prevSel && vertical() && !E.dropping && BLUE_TOP[E.templateName()]) {
    var isAnchor = cat(prevSel) === "misc" && (src(prevSel) === "arrow" || src(prevSel) === "colon" || src(prevSel) === "equals");
    var rowOfPrev = isAnchor ? null : topRowOf(prevSel);
    var anc = isAnchor ? prevSel : rowOfPrev ? rowOfPrev.a : null;
    if (anc) {
      if (!isBarG(layer) && !egalIci) ensureSm(layer); if (!layer.width) layer.width = 80; if (!layer.height) layer.height = 80;
      // À gauche de la flèche, l'icône reste à gauche (juste après celle sélectionnée) ; sinon elle suit à droite.
      var onLeft = rowOfPrev && rowOfPrev.left.indexOf(prevSel) >= 0;
      // Point 280 : « tuile vide » ajoutée à côté d'une tuile du déclencheur : elle passe d'abord devant (« une tuile adjacente à une
      // Forêt »). Glissée de l'autre côté, elle dit « une Forêt adjacente à une tuile ».
      var devant = onLeft && rowOfPrev.a && src(rowOfPrev.a) === "colon" && rowOfPrev.left.filter(function (l) { return l !== layer; }).length === 1 && cat(layer) === "tiles" && cat(prevSel) === "tiles" && /^(empty|any_tile)$/.test(src(layer)) && !/^(empty|any_tile|trade)$/.test(src(prevSel));
      if (egalIci) { layer.height = Math.round(30 * BODY_H / 92); layer.width = Math.round(46 * BODY_H / 92); }
      else if (isBarG(layer)) { var hb = Math.round((prevSel && !isAnchor && prevSel.height) || BODY_H); layer.height = hb; layer.width = Math.max(4, Math.round(hb * SLASH_AR)); }
      else if (onLeft && !isOrL(layer) && prevSel.height) { layer.height = Math.round(prevSel.height); layer.width = smartWidth(layer); }
      layer.x = Math.round(devant ? prevSel.x - 1 : onLeft ? prevSel.x + 1 : prevSel.x + prevSel.width + 1); layer.y = Math.round(anc.y + anc.height / 2 - layer.height / 2); layer._auto = false;
      if (rowOfPrev && !onLeft) layer._rowA = uidOf(anc);
      if (isOrL(layer)) { if (onLeft) layer.x = Math.round(prevSel.x + prevSel.width + 1); layer._zone = { k: uidOf(anc), s: onLeft ? "L" : "R" }; orToMiddle(layer); }
      E.layoutTopRows(); E.refreshTexts(); E.layoutTopRows(); fixDescription(); return;
    }
  }
  if (canSmart(layer)) {
    ensureSm(layer);
    // Une boîte de production (ou une de ses icônes) est sélectionnée : la ressource cliquée va dedans.
    var pbox = prevSel ? (prevSel.type === "production" ? prevSel : boxOf(prevSel)) : null;
    if (pbox && !prodAccepts(pbox, prevSel._sm && prevSel._sm.row === "neg" ? "neg" : "pos", layer)) pbox = null;
    if (pbox && !E.dropping && vertical()) {
      if (!layer.width) layer.width = 60; if (!layer.height) layer.height = 60;
      joinProd(id, pbox, prevSel._sm && prevSel._sm.row === "neg" ? "neg" : "pos", prevSel.type === "production" || isOrL(prevSel) ? undefined : prodSign(prevSel));
      E.refreshTexts(); fixDescription(); return;
    }
  }
  // « OU » cliqué avec une icône du corps sélectionnée : il se range juste après elle, dans sa rangée (point 54).
  if (b.putUnder === "misc" && b.src === "or" && prevSel && stillAuto(prevSel) && vertical() && !E.dropping) moveAbove(id, idOf(prevSel));
  E.afterAddBlockCore(id, layer, b);
  if (!E.dropping) E.refreshTexts();
};
E.afterAddBlockCore = function (id, layer, b) {
  var c = b.putUnder;
  // Point 95 : le dégradé perso se pose verrouillé (cadenas), calé sur la fenêtre de l'illustration.
  if (b.caGradient) { fitGradient(layer); layer.locked = true; var gdv = $(id), glk = gdv ? gdv.querySelector(".layer-lock") : null; if (glk) { glk.innerText = "🔒"; glk.title = "Déverrouiller"; } orderGradients(); return; }
  if (c === "requisites" && layer._reqLibre) return;   // point 282 : encadré libre, posé là où on le lâche
  if (c === "requisites" && vertical() && (b.src === "max_big" || b.src === "min_medium")) {
    if (!E.quiet && reqBoxLayer() === layer) ensureReqText(reqIcons(layer).length ? undefined : "");   // point 145 : texte d'office
    arrangeReq(); return;
  }
  // « Sans prérequis » : la case disparaît, ses icônes et son texte aussi (point 21).
  if (c === "requisites" && b.src === "normal") { clearReq(); return; }
  if (!vertical()) {
    // Prélude / corporation : les badges vont aussi dans la première place libre de leur modèle.
    if (c === "tags" && !E.dropping) {
      var suf = E.templateName() === "corporation" ? " (Corp)" : " (Prel)";
      var slots = blockDefaults.tags.filter(function (x) { return x.label && x.label.indexOf(suf) > 0; });
      for (var si = 0; si < slots.length; si++) {
        var sl = slots[si], used = ids().some(function (i2) { var o = L(i2); return i2 !== id && cat(o) === "tags" && Math.abs(o.x - sl.x) < 40 && Math.abs(o.y - sl.y) < 40; });
        if (!used) { layer.x = sl.x; layer.y = sl.y; layer.width = sl.width; layer.height = sl.height; layer._appliedPreset = sl.label; break; }
      }
    }
    return;
  }
  if (layer._pvLibre) return;   // point 120 : icône PV libre, rien d'automatique
  if (c === "VPs") { handleVPChange(true); return; }
  if (E.dropping) return;   // la position est choisie au moment du dépôt (afterDrop), la taille aussi (point 786)
  if (c === "tags") {
    var k = tagMode === "top" ? freeTagSlot(id) : -1;
    if (k >= 0) { putTagInSlot(layer, k); return; }
    layer.width = TAG_SMALL; layer.height = TAG_SMALL; layer._appliedPreset = "Small Tag"; layer._defW = TAG_SMALL; layer._defH = TAG_SMALL;
    placeInBody(id); fixDescription(); return;
  }
  if (!BODY_CATS[c]) return;
  if (c === "misc" && (b.src === "effect" || b.src === "corp_tag_holder")) return;
  // « OU » : point 54, puis point 196 (habillage 15) : posé à sa taille officielle comme les autres icônes, et cette taille
  // vaut maintenant 120 % de l'ancienne (catalogue : 73 × 46 au lieu de 61 × 38). Les cartes déjà faites gardent leur « OU ».
  // Session 6, point 200 : taille imprimée officielle dès la première pose (ressource 78, carte 1/3 plus haute…).
  if (layer.type === "block") {
    var o0 = officialSize(layer), f0 = bodyF();
    if (o0) { layer._defW = o0.w; layer._defH = o0.h; layer.height = Math.round(o0.h * f0); layer.width = canSmart(layer) ? (ensureSm(layer), smartWidth(layer)) : Math.round(o0.w * f0); }
  }
  if (!layer._defW && layer.width && layer.height) { layer._defW = layer.width; layer._defH = layer.height; }
  placeInBody(id);
  autoAsteriskFor(id);
  fixDescription();
};
function clearReq() {
  // Les icônes marquées « dans le prérequis » mais posées ailleurs ont déjà perdu la marque (point 68, puis E.libererHorsPrerequis).
  ids().forEach(function (id) {
    var l = L(id); if (!l) return;
    if (l._inReq || l.role === "req") {
      if (l.type === "production") members(l).forEach(function (m) { removeLayer(m); });
      astsOf(l).forEach(function (a) { removeLayer(idOf(a)); });
      removeLayer(id);
    }
  });
}
E.afterDrop = function (id, layer, x, y) {
  if (E.quiet || !layer) return;
  if (cat(layer) === "icons_extensions") return;   // points 96-98 : une icône d'extension lâchée reste là où on la lâche
  if (layer._reqLibre) return;   // point 282 : encadré Minimum / Maximum libre, il reste là où on le lâche
  // Points 120 et 121 (habillage 7) : icône lâchée sur une icône PV libre (elle va dedans) ; icône PV libre : là où on la lâche.
  if (E.pvLibreDepot && E.pvLibreDepot(id, layer, x, y)) { drawProject(); return; }
  if (layer._pvLibre) { E.hover = null; return; }
  if (!vertical() && hzFam() && E.hzAfterDrop(id, layer, x, y)) return;
  // Point 22 (13 décembre) : une icône déposée n'importe où (zone d'image comprise) garde les proportions de son image :
  // les 6 bords d'une tuile hexagonale restent égaux (avant, sur la zone d'image, la tuile restait carrée, donc écrasée).
  if (layer.type === "block" && canSmart(layer) && layer.height) { ensureSm(layer); var cx0 = layer.x + layer.width / 2; layer.width = smartWidth(layer); layer.x = Math.round(cx0 - layer.width / 2); }
  if (magnetOff()) { E.hover = null; if (layer.type === "block" && canSmart(layer)) { ensureSm(layer); layer._auto = false; } if (isAst(layer)) rattacher(layer); return; }   // aimant coupé : l'icône reste où on la lâche
  var c = cat(layer);
  E.hover = null;
  if (c === "VPs" && !(canReq(layer) && inReqDrop(reqBoxLayer(), x, y))) return;
  if (c === "misc" && src(layer) === "bar" && prodBoxAt(x, y)) { var bx0 = prodBoxAt(x, y); slashInto(bx0, rowAt(bx0, y), id); E.refreshTexts(); fixDescription(); return; }
  if (c === "misc" && src(layer) === "asterisc") { attachAsterisk(id, nearestIcon(x, y, id), true); E.refreshTexts(); fixDescription(); return; }
  if (canSmart(layer) && inVPCircle(x, y) && !inBox(reqBoxLayer(), x, y) && !prodBoxAt(x, y)) { setInVP(id); E.refreshTexts(); fixDescription(); return; }
  var pb = dropBoxAt(layer, x, y);
  // Case d'un lien (« / », flèche, deux-points, « = », « OU ») : l'icône y est rangée (session 3, points 87-88).
  if (!pb && !(canReq(layer) && inReqDrop(reqBoxLayer(), x, y)) && !(c === "tags" && inTagZone(x, y)) && zoneItem(layer)) {
    if (c === "tags" && !layer._defW) { layer.width = TAG_SMALL; layer.height = TAG_SMALL; layer._appliedPreset = "Small Tag"; layer._defW = TAG_SMALL; layer._defH = TAG_SMALL; }
    ensureSm(layer);
    if (zoneDrop(id, x, y)) { E.refreshTexts(); fixDescription(); return; }
  }
  if (pb) {
    // Lâchée en haut de la boîte : ligne du haut ; en bas : ligne du bas (le signe se règle avec − / +, point 113).
    if (!layer.width) layer.width = 60; if (!layer.height) layer.height = 60;
    var nlD = newLineAt(pb, y), tD = nlD ? newLineTarget(pb, nlD) : null;
    if (prodLineDrop(id, pb, x, y, undefined)) { /* session 7, point 223 : ligne visée */ }
    else if (tD) joinProd(id, pb, tD.row, undefined, tD.ln);
    else if (prodAccepts(pb, rowAt(pb, y), layer)) joinProd(id, pb, rowAt(pb, y));
  } else if (canReq(layer) && inReqDrop(reqBoxLayer(), x, y)) {
    putInReq(id);
    if (c === "VPs") handleVPChange(true);
    // L'icône déposée dans l'encadré est sélectionnée : sa barre ◀ ▶ apparaît tout de suite (point 14).
    if (L(id)) { deselectAll(); selectId(id); setTimeout(function () { try { E.updateStepper(); } catch (e) { console.warn("[TM]", e); } }, 0); }
  } else if (c === "tags" && inTagZone(x, y) && dropTopTag(id, x)) {
    /* point 63 : rangé à l'endroit du dépôt */
  } else {
    if (c === "tags") {
      // Badge déposé dans le texte : petite taille, là où on le lâche.
      layer.width = TAG_SMALL; layer.height = TAG_SMALL; layer._appliedPreset = "Small Tag"; layer._defW = TAG_SMALL; layer._defH = TAG_SMALL;
      layer.x = Math.round(x - TAG_SMALL / 2); layer.y = Math.round(y - TAG_SMALL / 2);
    }
    // Zone du haut d'une carte bleue : l'icône s'aligne sur la flèche (ou les deux-points).
    // Avec deux rangées (action + effet…), c'est la flèche ou les deux-points les plus proches.
    var tpl = E.templateName(), bt = BLUE_TOP[tpl], anchor = null;
    ids().forEach(function (aid) {
      var a = L(aid); if (cat(a) !== "misc" || (src(a) !== "arrow" && src(a) !== "colon")) return;
      if (!anchor || Math.abs(a.y + a.height / 2 - y) < Math.abs(anchor.y + anchor.height / 2 - y)) anchor = a;
    });
    if (bt && anchor && y >= bt[0] && y <= bt[1]) {
      layer.y = Math.round(anchor.y + anchor.height / 2 - layer.height / 2);
      if (canSmart(layer)) ensureSm(layer);
      E.refreshTexts(); E.layoutTopRows(); fixDescription(); return;
    }
  }
  if (L(id) && E.triSnap && E.triSnap(id)) { E.refreshTexts(); fixDescription(); return; }   // audit des textes 16 : triangle
  // Point 786 : icône lâchée hors de toute zone (image, bord de la carte, corps) : taille imprimée officielle, centre gardé. Une icône rangée dans une
  // boîte de production, une ligne du haut, le prérequis ou la pastille des PV garde la taille que sa zone lui donne.
  var lib = L(id);
  if (lib && !boxOf(lib) && !lib._inReq && !lib._inVP && !lib._top) { var cxl = lib.x + lib.width / 2, cyl = lib.y + lib.height / 2; if (tailleOfficielle(lib)) { lib.x = Math.round(cxl - lib.width / 2); lib.y = Math.round(cyl - lib.height / 2); } }
  if (L(id) && !boxOf(L(id)) && !L(id)._inReq) settleIcon(id);   // point 28
  E.refreshTexts();
  fixDescription();
};
// Icône de la case de prérequis ou astérisque sous la souris (prioritaires sur un texte posé par-dessus).
E.iconAt = function (x, y) {
  var list = ids(), out = null;
  for (var i = list.length - 1; i >= 0 && !out; i--) {
    var l = L(list[i]); if (!l || l.locked || l.type === "text") continue;
    if (!(isAst(l) || (l._inReq && (isIcon(l) || l.type === "production")))) continue;
    var r = rectOf(l); if (x >= r.x - 2 && x <= r.x + r.w + 2 && y >= r.y - 2 && y <= r.y + r.h + 2) out = list[i];
  }
  return out;
};
// Icône à laquelle une astérisque est collée (pour déplacer l'ensemble).
E.astOwner = function (id) { var a = L(id); if (!isAst(a) || magnetOff()) return null; var t = astTarget(a); return t ? idOf(t) : null; };
E.afterMove = function (id) {
  var l = L(id); if (!l || E.quiet) return;
  if (typeof resizeHandle !== "undefined" && resizeHandle && E.estPrerequis(l)) { E.hover = null; return; }   // point 659
  if (E.extAfterMove(id)) return;
  if (l._pvLibre) { E.hover = null; return; }   // point 121 : icône PV libre, aucune consigne de ligne ni d'alignement
  if (l._autoOff) { E.hover = null; return; }   // point 224 : « Désactiver les automatismes » : le calque reste où on l'a lâché
  if (E.vpValueMoved(l)) return;   // point 70
  if (!vertical() && hzFam() && E.hzAfterMove(id)) return;
  if (magnetOff()) {
    E.hover = null; if (l._auto) l._auto = false;
    // Point 68 : sortie de la case du prérequis à la main (aimant coupé) : elle n'en fait plus partie.
    if (l._inReq && l.type !== "production") { var rq = reqBoxLayer(), r1 = rectOf(l); if (!inBox(rq, r1.x + r1.w / 2, r1.y + r1.h / 2)) l._inReq = false; }
    return;
  }
  // Icône du corps agrandie / réduite à la main avec les poignées : c'est sa nouvelle taille de base (session 2, point 2).
  if (typeof resizeHandle !== "undefined" && resizeHandle && l.type === "block" && bodyIconIds().indexOf(id) >= 0) {
    var fR = bodyF(); l._defW = Math.round(l.width / fR); l._defH = Math.round(l.height / fR / (typeof vertK === "function" ? vertK(l) : 1)); delete l._natW; delete l._natH;
  }
  // Session 6, point 217 : une taille réglée à la main n'est JAMAIS remise à zéro par la mise en page auto ni l'Aimant
  // (l'Aimant ne gère que les positions) ; seul « Harmoniser » la reprend.
  if (typeof resizeHandle !== "undefined" && resizeHandle && l.type === "block" && !l._ast) { l._gW = l.width; l._gH = l.height; }
  E.hover = null;
  var r = rectOf(l), cx = r.x + r.w / 2, cy = r.y + r.h / 2, rb = reqBoxLayer();
  if (l.type === "production") {
    sid(l);
    if (rb && inBox(rb, cx, cy)) { if (!l._inReq) { l._inReq = true; l._auto = false; moveAbove(id, idOf(rb)); ensureReqText(); } arrangeReq(); }
    else if (l._inReq) { l._inReq = false; arrangeProd(l); followBox(l); arrangeReq(); }
    else if (!(typeof resizeHandle !== "undefined" && resizeHandle)) {
      // Session 7, point 246 : boîte glissée dans la pastille PV (ou sortie de la pastille).
      if (inVPCircle(cx, cy)) { if (!l._inVP) setBoxInVP(id); else arrangeProd(l); }
      else if (l._inVP) leaveVPBox(l);
      else settleIcon(id);   // point 28
    }
    E.refreshTexts(); fixDescription(); return;
  }
  if (cat(l) === "misc" && src(l) === "bar" && prodBoxAt(cx, cy)) { var bb = prodBoxAt(cx, cy); slashInto(bb, rowAt(bb, cy), id); E.refreshTexts(); return; }
  if (l._ast) { followAsterisks(); E.refreshTexts(); return; }   // l'astérisque ne se détache pas de son icône (point 9)
  // Icône glissée dans la pastille PV (ou sortie de la pastille), point 49.
  if (canSmart(l) && !boxOf(l) && !l._inReq && !(typeof resizeHandle !== "undefined" && resizeHandle)) {
    if (inVPCircle(cx, cy) && !prodBoxAt(cx, cy)) { setInVP(id); followAsterisks(); E.refreshTexts(); fixDescription(); return; }
    if (l._inVP) { delete l._inVP; l.height = Math.max(l.height, 60); l.width = smartWidth(l); }
  }
  if (isOrL(l) && !(typeof resizeHandle !== "undefined" && resizeHandle) && BLUE_TOP[E.templateName()] && orDrop(id, cx, cy)) { E.refreshTexts(); fixDescription(); followAsterisks(); return; }
  var pb = dropBoxAt(l, cx, cy);
  if (pb && boxOf(l) !== pb && canReq(l) && inReqDrop(rb, cx, cy) && !inBoxStrict(pb, cx, cy)) pb = null;
  if (!pb && !(typeof resizeHandle !== "undefined" && resizeHandle) && !(canReq(l) && inReqDrop(rb, cx, cy)) && !(cat(l) === "tags" && inTagZone(cx, cy)) && zoneItem(l) && !boxOf(l)) {
    if (zoneDrop(id, cx, cy)) { E.refreshTexts(); fixDescription(); followAsterisks(); return; }
  }
  // Audit des textes 16 : tuile lâchée sous deux tuiles collées : trio en triangle.
  if (!pb && !(typeof resizeHandle !== "undefined" && resizeHandle) && E.triSnap && E.triSnap(id)) { E.refreshTexts(); fixDescription(); return; }
  // Audit G2 : icône glissée sur une rangée du corps ou d'action / d'effet : insérée à la place visée, ou inversée.
  if (!pb && window._dragMoved === id && E.insTarget) {
    var ic = E.insTarget(l, cx, cy);
    if (ic && E.insApply(id, ic)) { E.refreshTexts(); fixDescription(); followAsterisks(); return; }
  }
  var nlM = pb && !(typeof resizeHandle !== "undefined" && resizeHandle) ? newLineAt(pb, cy) : null;
  if (pb && !(typeof resizeHandle !== "undefined" && resizeHandle) && prodLineDrop(id, pb, cx, cy, boxOf(l) === pb ? undefined : prodSign(l))) { /* point 223 */ }
  else if (pb && nlM && !isOrL(l) && !perItem(l)) { var tM = newLineTarget(pb, nlM); joinProd(id, pb, tM.row, prodSign(l), tM.ln); if (pb._inReq) arrangeReq(); }
  else if (pb && !prodAccepts(pb, rowAt(pb, cy), l) && boxOf(l) !== pb) { if (boxOf(l)) leaveProd(l); }
  else if (pb && boxOf(l) === pb) {
    var row = rowAt(pb, cy);
    if ((l._sm.row === "neg" ? "neg" : "pos") !== row) joinProd(id, pb, row);
    else { perFromDrop(pb, l, r); arrangeProd(pb); }   // remise en place (le badge s'accroche à la ressource à sa gauche)
    if (pb._inReq) arrangeReq();
  } else if (pb) { joinProd(id, pb, rowAt(pb, cy)); perFromDrop(pb, l, r); arrangeProd(pb); }
  else if (boxOf(l)) leaveProd(l);
  else if (canReq(l) && inReqDrop(rb, cx, cy)) putInReq(id);
  else if (cat(l) === "tags" && inTagZone(cx, cy)) { if (l._inReq) { l._inReq = false; arrangeReq(); } dropTopTag(id, cx); }   // point 68 : il ne fait plus partie du prérequis
  else if (l._inReq) { l._inReq = false; arrangeReq(); }
  if (cat(l) === "VPs") { E.layoutFlavor(); }
  if (!(typeof resizeHandle !== "undefined" && resizeHandle) && !boxOf(l) && !l._inReq) settleIcon(id);   // point 28
  E.refreshTexts();
  // Rangée d'action / d'effet : l'icône déplacée (ou la flèche) se recale, la rangée reste centrée (point 11).
  if (BLUE_TOP[E.templateName()] && (topRowOf(l) || (cat(l) === "misc" && (src(l) === "arrow" || src(l) === "colon" || src(l) === "equals" || src(l) === "or")))) {
    // Déplacée à la main : elle reste où on l'a lâchée (pas d'aimantation) jusqu'au prochain « Harmoniser » (point 46).
    if (!(typeof resizeHandle !== "undefined" && resizeHandle)) l._man = true;
    E.layoutTopRows();
  }
  followAsterisks();
};
// ---------- Point 28 (13 décembre) : règles de base des icônes, aimant actif ----------
// Une icône ne recouvre jamais une autre icône et ne sort jamais de la zone permise (bords de la carte, bandeau du titre,
// ligne du texte d'ambiance). Lâchée au mauvais endroit, elle glisse vers la place libre la plus proche.
// Elle peut recouvrir un texte (on déplace ensuite le texte, qui s'adapte). Aimant coupé : aucune règle.
var ICON_ZONE_TOP = 232, ICON_GAP = 6;
function iconZone() {
  var r = roles(), ln = r.line ? L(r.line) : null;
  return { x0: SIDE_L - 30, x1: SIDE_R + 50, y0: ICON_ZONE_TOP, y1: (ln ? ln.y : ligneY()) - 8 };
}
function settleable(l, obstacle) {   // obstacle : une icône verrouillée (point 738) ne bouge pas, mais les autres l'évitent
  if (!l || (l.type !== "block" && l.type !== "production") || (l.locked && !(obstacle && l._verrou)) || l._inReq || l._inVP || l._vpOne || isAst(l)) return false;
  if (l.type === "block" && (l._sm && l._sm.g)) return false;
  var c = cat(l);
  if (l.type === "block" && (c === "templates" || c === "requisites" || c === "icons_extensions" || c === "VPs" || isGradient(l) || isImage(l))) return false;
  if (l.role === "cost" || l.role === "fanmade") return false;
  return true;
}
function iconObstacles(l) {
  var mine = astsOf(l);
  return ids().map(L).filter(function (o) { return o && o !== l && settleable(o, true) && mine.indexOf(o) < 0 && !(c0(o) === "tags" && o.y < 200); });
  function c0(o) { return o.type === "block" ? cat(o) : ""; }
}
function settleIcon(id) {
  var l = L(id); if (!settleable(l) || magnetOff()) return false;
  if (topRowOf(l) || (cat(l) === "misc" && /^(arrow|colon|equals|or)$/.test(src(l)))) return false;   // rangées d'action / d'effet : rangées à part
  if (cat(l) === "tags" && l.y < 200) return false;   // badges du coin
  var z = iconZone(), r0 = rectOf(l); if (!r0) return false;
  var cy = r0.y + r0.h / 2;
  if (cy < z.y0 || cy > z.y1) return false;
  // Rangée d'action / d'effet (flèche ou deux-points à la même hauteur) : gérée par la mise en page des rangées.
  if (ids().some(function (aid) { var a = L(aid); if (!a || a.type !== "block" || cat(a) !== "misc" || !/^(arrow|colon)$/.test(src(a))) return false; var ay = a.y + a.height / 2; return ay >= r0.y - 10 && ay <= r0.y + r0.h + 10; })) return false;   // bandeau des prérequis / zone PV et ambiance : placement libre
  var pre = l.type === "production" ? preW(l) : 0;
  var obs = iconObstacles(l).map(rectOf).filter(Boolean).concat(edgeRects(0));   // point 291 : logos d'extension du bord
  function ok(x, y) {
    if (x - pre < z.x0 || x + r0.w > z.x1 || y < z.y0 || y + r0.h > z.y1) return false;
    var rr = { x: x - pre, y: y, w: r0.w + pre, h: r0.h };
    for (var i = 0; i < obs.length; i++) if (inter(rr, obs[i], ICON_GAP)) return false;
    return true;
  }
  if (ok(r0.x, r0.y)) return false;
  var best = null, bd = 1e12;
  for (var rad = 4; rad <= 420 && !best; rad += 4) {
    for (var a = 0; a < 32; a++) {
      var t = a / 32 * Math.PI * 2, x = Math.round(r0.x + Math.cos(t) * rad), y = Math.round(r0.y + Math.sin(t) * rad);
      x = Math.max(z.x0 + pre, Math.min(z.x1 - r0.w, x)); y = Math.max(z.y0, Math.min(z.y1 - r0.h, y));
      if (!ok(x, y)) continue;
      var d = (x - r0.x) * (x - r0.x) + (y - r0.y) * (y - r0.y);
      if (d < bd) { bd = d; best = { x: x, y: y }; }
    }
  }
  if (!best) return false;
  var dx = best.x - r0.x, dy = best.y - r0.y;
  l.x = Math.round(l.x + dx); l.y = Math.round(l.y + dy); l._ax = l.x; l._ay = l.y;
  if (l.type === "production") followBox(l);
  followAsterisks();
  return true;
}
E.settleIcon = settleIcon;
// Point 27 (13 décembre) : déplacement d'un groupe (lasso) : chaque élément garde sa place et sa taille relatives,
// comme un déplacement à la main (_man) ; les boîtes de production emmènent leurs icônes.
E.afterGroupMove = function (list) {
  if (E.quiet) return;
  E.hover = null;
  list.forEach(function (id) {
    var l = L(id); if (!l) return;
    if (l.type === "block" || l.type === "production") { l._auto = false; l._man = true; l._ax = l.x; l._ay = l.y; }
    if (l.type === "production" && !magnetOff()) followBox(l);
  });
  if (magnetOff()) return;
  followAsterisks();
  E.refreshTexts();
};
E.afterDelete = function () {
  if (E.quiet) return;
  E.zone = null;
  if (!magnetOff()) extLayout();   // point 97 : les icônes d'extension restantes se décalent
  // Boîte supprimée : ses icônes partent avec elle. Icône supprimée : la boîte se recale.
  var sids = {};
  ids().forEach(function (id) { var b = L(id); if (b && b.type === "production" && b._sid) sids[b._sid] = b; });
  ids().forEach(function (id) { var l = L(id); if (l && l._sm && l._sm.g && !sids[l._sm.g]) removeLayer(id); });
  if (magnetOff()) return;
  Object.keys(sids).forEach(function (k) { arrangeProd(sids[k]); });
  if (!vertical() && hzFam()) { E.hzAfterDelete(); return; }
  handleVPChange();
  // Pastille PV supprimée : ses icônes redeviennent des icônes du texte.
  if (!vpLayer()) vpIcons().forEach(function (l) { if (l.type === "production") { leaveVPBox(l); return; } delete l._inVP; l.height = 92; l.width = smartWidth(l); l._auto = true; l._ax = l.x; l._ay = l.y; });
  relayoutAuto();
  if (reqTextLayer() && !reqBoxLayer()) { /* case supprimée : on garde le texte, l'utilisateur décide */ }
  else arrangeReq();
  // Icône supprimée : son astérisque part avec elle.
  ids().forEach(function (id) { var a = L(id); if (isAst(a) && a._ast && a._ast.t && !astTarget(a)) removeLayer(id); });
  // Astérisque supprimée : l'icône redevient normale (Cité dans l'espace -> Cité…), session 2 point 5.
  ids().forEach(function (id) { var t = L(id); if (t && t._astRule && !astsOf(t).length) { astRemoved(t, t._astRule); delete t._astRule; reflowFor(t); } });
  E.refreshTexts();
  if (BLUE_TOP[E.templateName()]) E.layoutTopRows();
  fixDescription();
};
E.afterPreset = function (id, dName, preset) {
  var l = L(id); if (!l) return;
  if (dName === "text" && preset.font === "Pagella" && preset.style === "normal" && (preset.height === DESC_H || preset.height === 28) && preset.x === undefined) {
    l.role = "description"; setName(id, ROLE_NAMES.description);
    E.autoDescription(id);
  } else if (dName === "line") {
    var r = roles(), fl = r.flavor ? L(r.flavor) : null; if (!fl) return;
    var withVP = preset.x !== 254, two = preset.y < 1000;
    fl.justify = "center";
    if (withVP) { fl.x = Math.round(l.x + l.len / 2); fl.width = Math.max(300, 569 - SIDE_L); }
    else { fl.x = 413; fl.width = TEXT_W; }
    fl.y = flavorY() - (two ? fl.height + (fl.lineSpace || 0) : 0); l.y = Number(l.y) + ligneY() - LINE_Y;
  }
};
// ---------- Point 737 : police de tous les textes ----------
var POLICES_TEXTE = [["Prototype", "Prototype"], ["Pagella", "Palatino"], ["times", "Times New Roman"], ["RobotoCondensed", "Gras sans empattement (texte officiel)"]];
// Le rôle du texte (prix, ambiance, description…), écrit dans le calque : il ne se devine plus à la police. Texte sans rôle : « libre ».
E.fixerRole = function (l) {
  if (l.role) return;
  var id = idOf(l), r = roles(), k = Object.keys(r).filter(function (x) { return r[x] === id; })[0];
  l.role = guessRole(l) || k || "libre";
};
E.policeOrigine = function (l) {
  var g = l.role || guessRole(l);
  return /^(cost|fanmade|req|title)$/.test(g || "") ? "Prototype" : l.caps ? "RobotoCondensed" : "Pagella";
};
// Options de la liste « Police » : celles du site, puis celles ajoutées avec « Ajouter une police ».
E.policesTexte = function (l) {
  var o = E.policeOrigine(l), liste = POLICES_TEXTE.concat(window.TMPolices ? TMPolices.ajoutees(l.font) : []);
  if (!liste.some(function (p) { return p[0] === l.font; })) liste.push([l.font, l.font]);
  return liste.map(function (p) { return '<option value="' + esc(p[0]) + '"' + (p[0] === l.font ? " selected" : "") + ">" + esc(p[1]) + (p[0] === o ? " (d’origine)" : "") + "</option>"; }).join("") + '<option value="+">Ajouter une police…</option>';
};
// La nouvelle police est plus large ou plus étroite : le texte est remis en page là où il est.
E.apresPolice = function (l) {
  var id = idOf(l); if (!id) return;
  delete l._flow; if (magnetOff() || E.quiet) return;
  try {
    var g = l.role;
    if (l._frame) { if (g === "flavor") E.layoutFlavor(); else fitFrame(l, id); }
    else if (g === "req") arrangeReq();
    else if (!vertical()) { if (hzFam()) E.hzLayoutAll(); }
    else if (g === "flavor") E.layoutFlavor();
    else if (g === "description") E.autoDescription(id, true);
    else if (/^effect/.test(g || "")) E.layoutTopRows();
  } catch (e) { console.warn("[TM]", e); }
};
// Évitement des icônes, ou des bords de carte (bord) : panneau du calque (points 106 et 193) et zone rapide (point 607).
E.evitement = function (id, bord) {
  var l = L(id), cle = bord ? "_evitBord" : "_evit", v = l && l[cle] !== undefined && isFinite(Number(l[cle])) ? Number(l[cle]) : bord ? EVIT_BORD_DEF : EVIT_DEF;
  return { v: v, min: bord ? EVIT_BORD_MIN : EVIT_MIN, max: bord ? EVIT_BORD_MAX : EVIT_MAX };
};
E.reglerEvitement = function (id, bord, k) {
  var l = L(id), e = E.evitement(id, bord);
  l[bord ? "_evitBord" : "_evit"] = Math.max(e.min, Math.min(e.max, e.v + k * EVIT_STEP));
  delete l._flow;
  if (l._frame) fitFrame(l, id);
  else if (!vertical()) E.hzLayoutAll();
  else if (id === roles().description || l.role === "description") E.autoDescription(id, true);
  else { try { E.layoutTopRows(); } catch (x) { console.warn("[TM]", x); } }
};
// Point 606 : panneau de la ligne d'ambiance.
function lignePanel(id, layer) {
  var div = document.createElement("div"), b = document.createElement("button");
  div.id = "ergo-auto-btns"; div.style.cssText = "display:flex;gap:8px;margin-bottom:10px;padding-bottom:9px;border-bottom:1px solid var(--border);";
  b.type = "button"; b.id = "ligne-auto"; b.className = "btn btn-p"; b.style.flex = "1"; b.innerText = "Auto";
  b.title = "Place la ligne et le texte d’ambiance comme sur une nouvelle carte, selon le nombre de lignes du texte (1, 2 ou 3) et le rond des points de victoire. Rien d’autre ne bouge.";
  b.onclick = function (ev) {
    ev.stopPropagation(); if (!E.ambianceAutoPoser()) { toast("Le texte d’ambiance est vide : la ligne n’a pas bougé."); return; }
    ["x", "y"].forEach(function (k) { var e = $("input" + k); if (e) e.value = Math.round(layer[k]); });
    drawProject(); saveToHistory();
  };
  div.appendChild(b); domParams.insertBefore(div, domParams.firstChild);
}
E.onSelect = function (id, layer) {
  var old = $("ergo-auto-btns"); if (old) old.remove();
  // Points 295 et 737 : la police se choisit dans le panneau de tous les textes (le titre a sa propre ligne).
  var pol = $("pr-police"), sel = $("inputfont"), texte = !!layer && layer.type === "text";
  if (pol) { pol.classList.toggle("expert-only", !texte); pol.style.display = texte && E.isTitle(layer) ? "none" : ""; }
  if (sel && texte) sel.innerHTML = E.policesTexte(layer);
  if (layer && layer.type === "production") { prodPanel(id, layer); return; }
  if (layer && E.hzPanelButtons && E.hzPanelButtons(id, layer)) return;   // lot B : cadre EFFET / ACTION
  if (layer && layer.type === "line" && vertical() && roles().line === id && roles().flavor) { lignePanel(id, layer); return; }   // point 606
  if (!layer || layer.type !== "text") return;
  // Point 118 : Préludes et corporations : la « Tolérance d'évitement » existe aussi pour leurs textes.
  var hzCard = !vertical() && !!hzFam();
  if (!vertical() && !hzCard) return;
  var role = layer.role || guessRole(layer), r = roles();
  if (id === r.description) role = "description";
  var div = document.createElement("div");
  div.id = "ergo-auto-btns";
  div.style.cssText = "display:flex;gap:8px;margin-bottom:10px;padding-bottom:9px;border-bottom:1px solid var(--border);";
  // Point 23 (13 décembre) : alignement en trois boutons, juste à côté du réglage auto (avant : menu déroulant en bas du panneau).
  function alignBtns() {
    var grp = document.createElement("div"); grp.className = "align-btns"; grp.style.cssText = "display:flex;gap:4px;";
    // Point 287 : icônes d'alignement façon Word (traits alignés), les mêmes que dans la rangée « Mise en forme ».
    [["left", "⯇", "Aligner à gauche"], ["center", "≡", "Centrer"], ["right", "⯈", "Aligner à droite"]].forEach(function (a) {
      var x = document.createElement("button"); x.type = "button";
      x.className = "btn " + ((layer.justify || "center") === a[0] ? "btn-p" : "btn-g"); x.dataset.align = a[0];
      if (typeof SVG_ALIGN !== "undefined" && SVG_ALIGN[a[0]]) x.innerHTML = SVG_ALIGN[a[0]]; else x.innerText = a[1];
      x.title = a[2]; x.style.cssText = "min-width:34px;padding:4px 8px;font-size:15px;display:inline-flex;align-items:center;justify-content:center;";
      x.onclick = function (ev) {
        ev.stopPropagation();
        var sel = $("inputjustify"); if (sel) { sel.value = a[0]; updateValue(sel); } else { layer.justify = a[0]; drawProject(); saveToHistory(); }
        Array.prototype.forEach.call(grp.children, function (c) { c.className = "btn " + (c.dataset.align === (layer.justify || "center") ? "btn-p" : "btn-g"); });
      };
      grp.appendChild(x);
    });
    return grp;
  }
  // Point 106 (14 décembre) : « Tolérance d'évitement » (marge gardée autour des icônes et de la pastille PV).
  // Point 193 : deux réglages séparés : « Évitement des icônes » (_evit) et « Évitement des bords de carte » (_evitBord).
  function evitRow(bord) {
    var row = document.createElement("div"); row.className = "evit-row" + (bord ? " evit-bord" : "");
    // Point 233 (16 décembre) : le libellé sur sa propre ligne, au-dessus des boutons − / + (il n'est plus coupé).
    row.style.cssText = "display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;font:12px Roboto,sans-serif;color:var(--text,#ddd);" + (bord ? "margin-top:7px;" : "");
    var lab = document.createElement("span"); lab.textContent = bord ? "Évitement des bords de carte" : "Évitement des icônes"; lab.style.cssText = "flex:0 0 100%;white-space:normal;color:var(--muted,#aaa);font-size:11px;";
    lab.title = bord ? "Marge gardée le long des bords gauche et droit de la zone de texte. + : le texte s’éloigne des bords de la carte. − (valeur négative) : le texte s’élargit et peut dépasser le bord."
      : "Marge gardée autour des icônes et de la pastille PV. − : le texte s’approche des icônes. + : il passe à la ligne plus tôt.";
    var val = document.createElement("b"); val.style.cssText = "min-width:44px;text-align:center;white-space:nowrap;";
    function show() { val.textContent = E.evitement(id, bord).v + " px"; }
    function step(k) { E.reglerEvitement(id, bord, k); show(); drawProject(); saveToHistory(); }
    (bord ? [["−", -1, "Moins de marge : le texte s’approche des bords"], ["+", 1, "Plus de marge : le texte s’éloigne des bords"]]
      : [["−", -1, "Moins de marge : le texte s’approche des icônes"], ["+", 1, "Plus de marge : retour à la ligne plus tôt"]]).forEach(function (a, i) {
      var bt = document.createElement("button"); bt.type = "button"; bt.className = "btn btn-g evit-" + (bord ? "bord-" : "") + (a[1] < 0 ? "moins" : "plus");
      bt.innerText = a[0]; bt.title = a[2]; bt.style.cssText = "min-width:30px;padding:3px 8px;font-size:15px;";
      bt.onclick = function (ev) { ev.stopPropagation(); step(a[1]); };
      if (i === 0) { row.appendChild(lab); row.appendChild(bt); row.appendChild(val); } else row.appendChild(bt);
    });
    show();
    return row;
  }
  var withEvit = role === "description" || role === "effect" || role === "effect2";
  // La ligne de tolérance va SOUS la rangée de boutons (même bloc, retiré d'un coup à la sélection suivante).
  function put() {
    if (withEvit) {
      var outer = document.createElement("div"); outer.id = "ergo-auto-btns";
      outer.style.cssText = "margin-bottom:10px;padding-bottom:9px;border-bottom:1px solid var(--border);";
      div.id = ""; div.style.marginBottom = "8px"; div.style.paddingBottom = "0"; div.style.borderBottom = "none";
      outer.appendChild(div); outer.appendChild(evitRow(false)); outer.appendChild(evitRow(true));
      domParams.insertBefore(outer, domParams.firstChild);
    } else domParams.insertBefore(div, domParams.firstChild);
  }
  if (hzCard) { if (withEvit) { div.appendChild(alignBtns()); put(); } return; }
  function bouton(nom, aide, fn, ident) {
    var c = document.createElement("button"); c.type = "button"; c.className = "btn btn-g"; if (ident) c.id = ident; c.style.cssText = "flex:1 1 100%;white-space:nowrap;"; c.innerText = nom; c.title = aide;
    c.onclick = function (ev) {
      ev.stopPropagation(); if (fn() === false) return;
      ["x", "y", "data"].forEach(function (k) { var e = $("input" + k); if (e) e.value = k === "data" ? layer.data : Math.round(layer[k]); });
      drawProject(); saveToHistory();
    };
    div.style.flexWrap = "wrap"; div.appendChild(c);
  }
  // Points 282 et 294 : le cadre (ou le titre) glisse au milieu de la carte, rien d'autre ne change.
  function centrerBtn() {
    if (role === "title" || E.isTitle(layer)) bouton("Centrer le titre", "Remet le titre au milieu de la carte. Sa taille et sa hauteur ne changent pas.", function () { E.centrerTitre(id); }, "titre-centrer");
    else if (E.textHasHandles(layer)) bouton("Centrer le cadre", "Glisse le cadre du texte au milieu de la carte. Sa taille, ses lignes et son alignement ne changent pas.", function () { E.centrerCadre(id); }, "cadre-centrer");
  }
  // Point 288.
  function majBtn() { bouton("Mettre à jour le texte", "Réécrit seulement ce texte d’après les icônes actuelles. Rien d’autre ne change.", function () { if (E.majTexte(id)) return true; toast("Aucune icône de la carte ne donne de phrase pour ce texte : il n’a pas changé."); return false; }, "texte-maj"); }
  if (role === "effect" || role === "effect2") majBtn();
  if (role !== "description" && role !== "flavor" && role !== "req") centrerBtn();
  if (role !== "description" && role !== "flavor" && role !== "req") { div.appendChild(alignBtns()); put(); return; }
  var b = document.createElement("button");
  b.className = "btn btn-p"; b.style.flex = "1";
  b.innerText = "✨ Écriture auto";   // point 288 : ancien nom « Réglage auto »
  b.title = role === "description" ? "Place la description dans l’espace libre, sans toucher les icônes ni la pastille PV"
    : role === "flavor" ? "Recentre le texte d’ambiance et sa ligne (décalés à gauche s’il y a des PV)" : "Range le texte et les icônes dans la case du prérequis";
  b.onclick = function (ev) {
    ev.stopPropagation();
    E._explicit++;
    try {
    if (role === "description") {
      // Réécrit la description d'après les icônes de la carte, puis la place.
      var gen = E.paren(E.generateDescription());
      if (gen) { layer.data = gen; layer._autoText = gen; }
      E.refreshTexts(true);
      E.autoDescription(id);
    }
    else if (role === "flavor") E.layoutFlavor();
    else arrangeReq();
    } finally { E._explicit--; }
    ["x", "y", "width"].forEach(function (k) { var el = $("input" + k); if (el && layer[k] !== undefined) el.value = Math.round(layer[k]); });
    var hEl = $("inputheight"); if (hEl) hEl.value = layer.height;
    drawProject(); saveToHistory();
  };
  div.appendChild(b);
  if (role === "description") majBtn();
  if (role === "flavor") bouton("Adapter la ligne d’ambiance", "Remet la petite ligne à sa place, juste au-dessus du texte d’ambiance.", function () { E.adapterLigneAmbiance(); }, "ligne-adapter");
  if (role !== "req") centrerBtn();
  div.appendChild(alignBtns());
  put();
};
E.afterStart = function (name) {
  E._startSeq = (E._startSeq || 0) + 1;   // une nouvelle carte : les images par défaut encore en chargement de l'ancienne sont ignorées
  var base = aLayers.dragdropdiv0; if (base) base._ergoVP = false;
  if (E.calerTout) E.calerTout();   // point 805 : carte neuve : textes d'effet resserrés d'office
  var r = roles();
  ["description", "flavor", "effect", "title", "cost", "fanmade"].forEach(function (k) { if (r[k]) L(r[k]).role = k; });
  refreshNames();
  if (base && vertical() && r.flavor && r.line) { base._amb = 1; L(r.flavor).y = flavorY(); L(r.line).y = ligneY(); }   // point 606
  if (!E.quiet && r.description && vertical()) E.autoDescription(r.description, true);
  if (!vertical() && E.hzAfterStart) E.hzAfterStart(name);
  deselectAll();
  drawProject();
};
E.afterImport = function () {
  var base = aLayers.dragdropdiv0; if (base) base._ergoVP = !!vpLayer();
  vpOrder();
  refreshNames(); deselectAll(); drawProject();
};

// ---------- Changement de modèle : tout se réorganise (point 16) ----------
E.afterSwap = function (oldTpl, newTpl) {
  // Point 95 : le dégradé perso suit toujours la nouvelle fenêtre (même aimant coupé ou carte horizontale).
  fitAllGradients();
  if (magnetOff()) { refreshNames(); return; }
  if (!vertical() || !BODY_TOP[oldTpl] || !BODY_TOP[newTpl]) { refreshNames(); return; }
  var dy = BODY_TOP[newTpl] - BODY_TOP[oldTpl];
  var r = roles(), keep = {};
  ["description", "flavor", "line", "fanmade", "cost", "title", "frame", "reqBox"].forEach(function (k) { if (r[k]) keep[r[k]] = 1; });
  var oldBT = BODY_TOP[oldTpl], oldBlue = BLUE_TOP[oldTpl], newBlue = BLUE_TOP[newTpl];
  var moved = [];
  ids().forEach(function (id) {
    var l = L(id);
    if (!l || keep[id] || l.type === "base" || l.type === "line" || isImage(l) || isGradient(l) || l._inReq || l.role === "req") return;
    if (l._inVP || l._vpOne || (boxOf(l) && boxOf(l)._inVP)) return;   // point 41 (après PR 43) : le contenu du rond PV reste dedans
    var c = cat(l);
    if (c === "templates" || c === "VPs" || c === "icons_extensions" || c === "requisites") return;
    var rc = rectOf(l); if (!rc) return;
    if (rc.y < 200) return;  // badges du haut
    var cy = rc.y + rc.h / 2;
    if (cy >= oldBT - 10 && cy < 1000) {          // zone grise du bas : suit le haut de la zone
      l.y = Math.round(l.y + dy); if (l._auto) { l._ay = l.y; l._ax = l.x; } moved.push(id);
    } else if (oldBlue && cy >= oldBlue[0] && cy <= oldBlue[1] && !newBlue) {
      // Bleue -> verte/rouge : les icônes d'action descendent dans la zone du texte.
      l.y = Math.round(l.y + (BODY_TOP[newTpl] + 42 - oldBlue[0])); moved.push(id);
      if (l.type === "block") { l._auto = true; l._ax = l.x; l._ay = l.y; }
    }
  });
  // Si la zone a rétréci, les icônes déplacées se resserrent (jusqu'à 60 %) pour laisser de la place au texte.
  var z = bodyZone(), u = unionRect(moved);
  if (u && u.y1 > z.bottom - 40) {
    var f = Math.max(0.6, (z.bottom - 40 - u.y) / u.h);
    moved.forEach(function (id) {
      var l = L(id);
      l.x = Math.round(413 + (l.x - 413) * f); l.y = Math.round(u.y + (l.y - u.y) * f);
      if (l.type !== "text") { l.width = Math.round(l.width * f); l.height = Math.round(l.height * f); }
      else l.height = Math.max(14, Math.round(l.height * f));
      if (l._auto) { l._ax = l.x; l._ay = l.y; }
    });
  }
  relayoutAuto();
  // Illustration et gradient suivent la nouvelle fenêtre.
  var ow = ART[oldTpl], nw = ART[newTpl];
  ids().forEach(function (id) {
    var l = L(id);
    if (isGradient(l)) fitGradient(l);
    else if (nw && isArtImage(l, ow)) fitImageToArt(l, nw);
  });
  orderGradients();
  vpIcons().forEach(fitVP);
  if (r.description) E.autoDescription(r.description, true);
  E.layoutFlavor();
  refreshNames();
};

// ---------- Textes prêts à l'emploi (point 19) ----------
E.addReadyText = function (kind) {
  if (!Object.keys(aLayers).length) return;
  var r = roles(), l, id;
  if (kind === "description") {
    if (r.description) { E.autoDescription(r.description); selectId(r.description); drawProject(); saveToHistory(); focusContentField(); return; }
    l = addTextBox(t("default_description"));
    l.font = "Pagella"; l.style = "normal"; l.weight = "normal"; l.height = DESC_H; l.lineSpace = 4; l.color = "#000000"; l.role = "description";
    id = idOf(l); setName(id, ROLE_NAMES.description);
    E.autoDescription(id);
  } else if (kind === "effect") {
    l = addTextBox(t("default_effect_action"));
    l.font = "Pagella"; l.style = "normal"; l.weight = "normal"; l.height = DESC_H; l.lineSpace = 4; l.color = "#000000"; l.justify = "center"; l.role = "effect";
    id = idOf(l); setName(id, ROLE_NAMES.effect);
    var bt = BLUE_TOP[E.templateName()], anchor = r.arrow ? L(r.arrow) : r.colon ? L(r.colon) : null;
    if (bt) {
      // Carte bleue : sous la rangée action / effet, dans la zone du haut.
      l.x = 413; l.width = TEXT_W; l.y = Math.round(anchor ? anchor.y + anchor.height + 38 : bt[1] - 20);
    } else {
      // Sous les icônes déjà posées, puis la description se range dessous.
      var ob = unionRect(obstacleIds([id, r.description].filter(Boolean))), zz = bodyZone();
      l.x = 413; l.width = TEXT_W; l.y = Math.round((ob ? ob.y1 + 12 : zz.topCenter) + l.height * 0.75);
      if (r.description) E.autoDescription(r.description, true);
    }
  } else if (kind === "flavor") {
    if (r.flavor) { E.layoutFlavor(); selectId(r.flavor); drawProject(); saveToHistory(); focusContentField(); return; }
    l = addTextBox(t("default_flavor"));
    l.font = "Pagella"; l.style = "italic"; l.weight = "bold"; l.height = FLAVOR_H; l.lineSpace = 4; l.color = "#000000"; l.justify = "center"; l.role = "flavor";
    id = idOf(l); setName(id, ROLE_NAMES.flavor);
    if (!r.line) { if (vertical()) aLayers.dragdropdiv0._amb = 1; addLine(); }   // point 606 : ambiance neuve
    E.layoutFlavor(); fixDescription();
  } else if (kind === "req") {
    if (!reqBoxLayer()) addBlock(idxOf("requisites", "min_medium"));
    l = ensureReqText(); id = idOf(l);
    arrangeReq();
  }
  if (id) { deselectAll(); selectId(id); }
  drawProject(); saveToHistory();
  if (id) focusContentField();
};

// Point 595 : après « Écrire les textes », un texte d'exemple qui ne décrit rien (« (Description de la carte : ajoute des icônes ici…) ») ne reste
// pas sur la carte. Son calque reste, vide : dès qu'une icône est posée, il se remplit tout seul.
function viderExemples() {
  var ex = [].concat(knownTexts("description"), knownTexts("effect_action"), DESC_PLACEHOLDERS, EFFECT_PLACEHOLDERS, HZ_PANEL_PLACEHOLDER.EFFET, HZ_PANEL_PLACEHOLDER.ACTION, "(Vous commencez avec … M€.)", "(Effet immédiat du Prélude.)"), n = 0;
  ids().map(L).forEach(function (l) {
    if (!l || l.type !== "text" || ex.indexOf(String(l.data || "").trim()) < 0) return;
    if (!l.role) l.role = guessRole(l) || undefined;
    l.data = ""; l._autoText = ""; delete l._autoFull; delete l._autoShort; delete l._flow; n++;
  });
  return n;
}
// ---------- Session 7, point 234 : « Écrire les textes » ----------
// Crée tous les textes automatiques qui manquent (description, texte de chaque action / effet) sans toucher aux autres.
E.writeAllTexts = function () {
  if (!Object.keys(aLayers).length) return;
  ids().map(L).forEach(rattacher);   // point 331
  // Point 593 : un ou plusieurs textes sélectionnés : eux seuls sont réécrits. Rien de sélectionné (ou des icônes) : tous les textes.
  var choisis = harmoTargets().filter(function (id) { return L(id).type === "text"; });
  if (choisis.length) {
    var rs = roles(), ecrits = 0, idem = 0, main = 0;
    choisis.forEach(function (id) {
      var l = L(id), av = l.data; if (id !== rs.description && effectTexts().indexOf(l) < 0) { main++; return; }
      if (!E.majTexte(id)) return;
      if (l.data === av) idem++; else ecrits++;
    });
    if (ecrits) { drawProject(); saveToHistory(); }
    toast(ecrits ? (ecrits > 1 ? "Les " + ecrits + " textes sélectionnés ont été réécrits" : "Seul le texte sélectionné a été réécrit") + " d’après les icônes (Ctrl+Z pour revenir)."
      : idem ? "Le texte sélectionné correspond déjà aux icônes de la carte." : main ? "Ce texte ne s’écrit pas d’après les icônes : il n’a pas changé. Clique à côté de la carte pour écrire tous les autres."
      : "Aucune icône de la carte ne donne de phrase pour ce texte : il n’a pas changé.");
    return;
  }
  var r = roles(), made = 0;
  if (!r.description && E.generateDescription()) {   // point 595 : pas de texte d'exemple quand il n'y a rien à décrire
    var d = addTextBox(t("default_description"));
    d.font = "Pagella"; d.style = "normal"; d.weight = "normal"; d.height = DESC_H; d.lineSpace = 4; d.color = "#000000"; d.role = "description";
    setName(idOf(d), ROLE_NAMES.description); made++;
  }
  // Lot B : Prélude et corporation : description et textes des cadres EFFET / ACTION.
  if (!vertical() && hzFam()) { E._explicit++; try { hzRefresh(true); } finally { E._explicit--; } viderExemples(); drawProject(); saveToHistory(); toast("Textes écrits dans leurs zones."); return; }
  var bt = BLUE_TOP[E.templateName()];
  if (bt) {
    var rows = topRows(), or = orText(), heads = [];
    rows.forEach(function (rw, i) {
      var lead = rw.left.length && isOrL(rw.left[0]);
      if (i > 0 && rw.kind === "action" && rows[i - 1].kind === "action" && (lead || (or && or.y > rows[i - 1].a.y && or.y < rw.a.y + rw.a.height))) return;
      heads.push(rw);
    });
    var have = effectTexts().length;
    heads.slice(have).forEach(function (rw) {
      var l = addTextBox(t("default_effect_action"));
      l.font = "Pagella"; l.style = "normal"; l.weight = "normal"; l.height = DESC_H; l.lineSpace = 4; l.color = "#000000"; l.justify = "center"; l.role = "effect";
      setName(idOf(l), ROLE_NAMES.effect);
      l.x = 413; l.width = TEXT_W; l.y = Math.round(rw.a.y + rw.a.height + 38); made++;
    });
    if (made) E.layoutTopRows();
  }
  // Point 181 (habillage 13) : un texte déjà là mais qui n'est plus celui de la carte (texte repris d'une carte importée,
  // écrit à la main…) est REMPLACÉ d'office par le texte de la carte en cours (Ctrl+Z pour revenir) ; « déjà sur la carte »
  // seulement si le texte est identique.
  function textesAuto() { var rr = roles(), out = []; if (rr.description && L(rr.description)) out.push(L(rr.description).data); effectTexts().forEach(function (x) { out.push(x.data); }); return JSON.stringify(out); }
  // Audit E11 : une description restée au texte d'exemple compte comme vide : elle est écrite.
  var exemples = [].concat(knownTexts("description"), typeof DESC_PLACEHOLDERS !== "undefined" ? DESC_PLACEHOLDERS : []);
  r = roles();
  if (!made && r.description && E.generateDescription() && exemples.indexOf(String(L(r.description).data || "").trim()) >= 0) made++;
  var avant = textesAuto();
  E.refreshTexts(true);
  viderExemples();
  var remplace = !made && textesAuto() !== avant;
  r = roles();
  if ((made || remplace) && r.description) E.autoDescription(r.description, true);
  deselectAll(); drawProject(); saveToHistory();
  // Les textes que le site ne peut pas écrire seul (titre, ambiance) encore à leur texte d'exemple sont signalés.
  var reste = [], ct = E.cardTexts ? E.cardTexts() : {};
  if (!ct.title) reste.push("le titre");
  var amb = knownTexts("flavor");
  if (Object.keys(aLayers).some(function (k) { var l = aLayers[k]; return l && l.type === "text" && amb.indexOf(String(l.data || "").trim()) >= 0; })) reste.push("le texte d’ambiance");
  var fin = reste.length ? " Encore à écrire toi-même : " + reste.join(" et ") + " (onglet ✍️ Écriture pour des idées)." : "";
  toast((made ? (made > 1 ? made + " textes ajoutés et écrits." : "Texte ajouté et écrit.") : remplace ? "Textes réécrits d’après la carte en cours (Ctrl+Z pour revenir)." : reste.length ? "Les textes automatiques sont écrits." : "Tous les textes sont déjà sur la carte.") + fin);
};

// ---------- Presets de cartes sur l'accueil (point 1) ----------
var PRESETS = [
  { group: "Verte", items: [
    { tpl: "green_normal", name: "Standard", sub: "classique" },
    { tpl: "green_normal", name: "Avec PV", sub: "pastille + ambiance décalée", vp: true },
    { tpl: "green_big_bottom", name: "Grand texte", sub: "petite illustration" },
    { tpl: "green_small_bottom", name: "Grande image", sub: "petit texte" } ] },
  { group: "Bleue", items: [
    { tpl: "blue_normal", name: "Action", sub: "flèche rouge" },
    { tpl: "blue_normal", name: "Effet", sub: "deux-points", colon: true },
    { tpl: "blue_normal", name: "Action + PV", sub: "flèche + pastille", vp: true },
    { tpl: "blue_normal", name: "Effet + PV", sub: "deux-points + pastille", colon: true, vp: true },
    { tpl: "blue_big_top", name: "Action + Effet", sub: "flèche puis deux-points", dual: "ae" },
    { tpl: "blue_big_top", name: "Deux actions", sub: "flèche OU flèche", dual: "aa" },
    { tpl: "blue_big_top", name: "Deux effets", sub: "deux-points ×2", dual: "ee" } ] },
  { group: "Rouge", items: [
    { tpl: "red_normal", name: "Standard", sub: "événement" },
    { tpl: "red_normal", name: "Avec PV", sub: "pastille + ambiance décalée", vp: true },
    { tpl: "red_small_bottom", name: "Grande image", sub: "petit texte" } ] },
  // Lot B, points 61 et 62 : 4 Préludes et 3 corporations. Point 50 (habillage 4) : « Autres » divisé en deux rubriques.
  { group: "Prélude", items: [
    { tpl: "prelude", name: "Prélude", sub: "simple", horiz: true },
    { tpl: "prelude_effet", name: "Prélude", sub: "cadre EFFET", horiz: true },
    { tpl: "prelude_action", name: "Prélude", sub: "cadre ACTION", horiz: true },
    { tpl: "prelude_double", name: "Prélude", sub: "EFFET + ACTION", horiz: true } ] },
  { group: "Corporation", items: [
    { tpl: "corporation", name: "Corporation", sub: "cadre EFFET", horiz: true },
    { tpl: "corporation_action", name: "Corporation", sub: "cadre ACTION", horiz: true },
    { tpl: "corporation_double", name: "Corporation", sub: "EFFET + ACTION", horiz: true } ] }
];
E.startPreset = function (p) {
  startTemplate(p.tpl);
  if (!vertical()) return;
  var r = roles();
  if (p.colon && r.arrow) {
    var a = L(r.arrow), ci = idxOf("misc", "colon");
    if (ci >= 0) {
      E.quiet = true; var c = addBlock(ci); E.quiet = false;
      var cw = 11, ch = 55;
      c.width = cw; c.height = ch; c.x = Math.round(a.x + a.width / 2 - cw / 2); c.y = Math.round(a.y + a.height / 2 - ch / 2);
      c.locked = a.locked; c._appliedPreset = "Colon";
      var div = $(r.arrow); if (domParams.parentNode === div) div.removeChild(domParams);
      delete aLayers[r.arrow]; div.parentNode.removeChild(div);
    }
    if (r.effect) L(r.effect).data = "Effet : lorsque… (texte de l’effet)";
  }
  if (p.dual) dualTop(p.dual, r);
  // Cartes bleues : zone du bas plus petite, texte d'exemple plus court pour qu'il tienne tout de suite.
  if (BLUE_TOP[p.tpl] && r.description) L(r.description).data = "Description de carte (effet immédiat éventuel).";
  if (p.vp) {
    E.quiet = true;
    addBlock(idxOf("VPs", "blank"));
    addBlock(idxOf("VPs", "1"));
    E.quiet = false;
    handleVPChange(true);
  }
  if (r.description && aLayers[r.description]) E.autoDescription(r.description, true);
  refreshNames();
  deselectAll();
  drawProject();
  undoHistory = []; undoIndex = -1;
  saveToHistory();
};
// Deux rangées dans la zone du haut d'une carte bleue (Dirigibles, Titan Floating Launch-Pad, Advanced Alloys…).
var DUAL_Y = { row1: 262, row2: 398, text1: 352, text2: 488, or: 349, row2or: 372, textOr: 466 };
function addAnchor(kind, y, like) {
  var i = idxOf("misc", kind); if (i < 0) return null;
  E.quiet = true; var a = addBlock(i); E.quiet = false;
  var w = kind === "arrow" ? 116 : 11;
  a.width = w; a.height = 55; a.x = Math.round(413 - w / 2); a.y = y; a._appliedPreset = kind === "arrow" ? "Arrow" : "Colon";
  if (like) a.locked = like.locked;
  return a;
}
function addTopText(data, y, role, model) {
  var t2 = addTextBox(data);
  ["font", "style", "weight", "color", "lineSpace"].forEach(function (k) { if (model && model[k] !== undefined) t2[k] = model[k]; });
  t2.font = t2.font || "Pagella"; t2.height = (model && model.height) || DESC_H; t2.justify = "center"; t2.x = 413; t2.width = TEXT_W; t2.y = y; t2.role = role;
  setName(idOf(t2), ROLE_NAMES[role] || "Texte");
  return t2;
}
function dualTop(kind, r) {
  var arrow = r.arrow ? L(r.arrow) : null, tx = r.effect ? L(r.effect) : null;
  if (!arrow || !tx) return;
  tx.role = "effect"; tx.x = 413; tx.width = TEXT_W;
  if (kind === "ee") { addAnchor("colon", DUAL_Y.row1, arrow); removeLayer(r.arrow); arrow = null; }
  else { arrow.x = Math.round(413 - arrow.width / 2); arrow.y = DUAL_Y.row1; }
  if (kind === "aa") {
    // « OU » en gras officiel, en début de deuxième ligne (session 2, point 27).
    var a2 = addAnchor("arrow", DUAL_Y.row2or, arrow), oi = idxOf("misc", "or");
    if (oi >= 0 && a2) {
      E.quiet = true; var or = addBlock(oi); E.quiet = false;
      or.height = 36; or.width = 58; or.x = a2.x - 90; or.y = Math.round(a2.y + a2.height / 2 - 18); or._auto = false; or._lead = true;
      if (arrow) or.locked = arrow.locked;
    }
    tx.y = DUAL_Y.textOr; tx.data = "Action : … OU … (texte de l’action)";
  } else {
    addAnchor(kind === "ae" || kind === "ee" ? "colon" : "arrow", DUAL_Y.row2, arrow || tx);
    tx.y = DUAL_Y.text1; tx.data = kind === "ee" ? "Effet : … (texte de l’effet)" : "Action : … (texte de l’action)";
    addTopText("Effet : … (texte de l’effet)", DUAL_Y.text2, "effect2", tx);
  }
}
function drawThumb(cv, p) {
  var ctx = cv.getContext("2d"), W = cv.width, H = cv.height, s = W / (p.horiz ? 1126 : 826);
  var fam = p.horiz ? (/^corporation/.test(p.tpl) ? "corporation" : "prelude") : p.tpl;
  var parts = [["templates/" + fam + ".png", 0, 0, p.horiz ? 1126 : 826, p.horiz ? 826 : 1126]];
  // Lot B : vignettes des Préludes et des corporations : cadres EFFET / ACTION et logo par défaut.
  var hzN = typeof HZ_DEFAULTS !== "undefined" ? HZ_DEFAULTS[p.tpl] : 0;
  if (hzN) parts.push(["custom_assets/corporation/logo-" + hzN + ".png", 170, 126, 330, 192]);
  if (p.vp) { parts.push(["VPs/blank.png", 542, 836, 223, 223]); parts.push(["VPs/1.png", 542, 836, 223, 223]); }
  if (p.dual) {
    var A = ["misc/arrow.png", 355, 0, 116, 55], C = ["misc/colon.png", 408, 0, 11, 55];
    var r1 = (p.dual === "ee" ? C : A).slice(), r2 = (p.dual === "aa" ? A : C).slice();
    r1[2] = DUAL_Y.row1; r2[2] = p.dual === "aa" ? DUAL_Y.row2or : DUAL_Y.row2;
    parts.push(r1); parts.push(r2);
  } else if (/^blue/.test(p.tpl)) parts.push(p.colon ? ["misc/colon.png", 408, 265, 11, 55] : ["misc/arrow.png", 355, 265, 116, 55]);
  var imgs = parts.map(function (pt) { var im = new Image(); im.src = pt[0]; return im; }), left = imgs.length;
  function paint() {
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
    parts.forEach(function (pt, i) {
      if (!imgs[i].complete || !imgs[i].naturalWidth) return;
      // Ligne + texte d'ambiance (gris) pour montrer le décalage avec PV.
      ctx.drawImage(imgs[i], pt[1] * s, pt[2] * s, pt[3] * s, pt[4] * s);
    });
    if (p.horiz && typeof HZ_PANELS !== "undefined") (HZ_PANELS[p.tpl] || []).forEach(function (q) {
      ctx.fillStyle = "#555"; ctx.fillRect(q.x * s, q.y * s, q.width * s, q.height * s);
      ctx.fillStyle = "#ccc"; ctx.fillRect((q.x + 5) * s, (q.y + 5) * s, (q.width - 10) * s, (q.height - 10) * s);
      ctx.fillStyle = "#3a8fd8"; ctx.fillRect((q.x + 15) * s, (q.y + 9) * s, (q.width - 30) * s, 36 * s);
    });
    if (!p.horiz) {
      ctx.fillStyle = "#555"; var fx = p.vp ? 334 : 413;
      ctx.fillRect((fx - 166) * s, 1012 * s, 333 * s, Math.max(1, 3 * s));
      ctx.fillRect((fx - 120) * s, 1026 * s, 240 * s, Math.max(1, 8 * s));
    }
  }
  imgs.forEach(function (im) { im.onload = im.onerror = function () { if (--left <= 0) paint(); }; });
}
E.renderHome = function () {
  var host = $("tpl-presets"); if (!host) return;
  host.innerHTML = "";
  PRESETS.forEach(function (g) {
    var row = document.createElement("div"); row.className = "tpl-group";
    var nm = document.createElement("div"); nm.className = "tpl-group-name"; nm.textContent = g.group;
    var cards = document.createElement("div"); cards.className = "tpl-group-cards";
    g.items.forEach(function (p) {
      var card = document.createElement("div"); card.className = "tpl-card";
      // Point 10 (13 décembre) : une carte partie de zéro a le coût automatique (case « Auto » cochée) ; une carte importée non.
      // Points 45 et 50 (habillage 4) : la série choisie au-dessus des types est appliquée, puis passage « vitesse lumière ».
      card.onclick = function () {
        function go() { E.startPreset(p); var b0 = aLayers.dragdropdiv0; if (b0) { b0._autoCost = true; undoHistory = []; undoIndex = -1; saveToHistory(); drawProject(); } }
        if (window.TMAccueil) TMAccueil.choisirType(go); else go();
      };
      var th = document.createElement("div"); th.className = "tpl-thumb" + (p.horiz ? " horiz" : "");
      var cv = document.createElement("canvas"); cv.width = p.horiz ? 170 : 124; cv.height = p.horiz ? 124 : 170;
      th.appendChild(cv); drawThumb(cv, p);
      var n = document.createElement("div"); n.className = "tpl-name"; n.textContent = p.name;
      var sb = document.createElement("div"); sb.className = "tpl-sub"; sb.textContent = p.sub;
      card.appendChild(th); card.appendChild(n); card.appendChild(sb);
      cards.appendChild(card);
    });
    row.appendChild(nm); row.appendChild(cards); host.appendChild(row);
  });
};
