"use strict";
// ---------- Équilibrage en direct (lot 7) : la carte lue icône par icône pour le calcul local du barème ----------
// Produit l'entrée de TMBalance.compute() : { kind, cost, tags, items, requirement, scaling, engine }.
// Rien d'IA : les icônes posées donnent les éléments du barème ; ce qui n'y est pas est signalé (valeur 0).
// Ligne du barème de chaque élément : champ « bareme » des fiches du catalogue (js/catalogue.js).
var BAL_RES = Catalogue.table("bareme", ["resources", "misc"]);   // { steel: "steel", plant: "plants", … }
var BAL_TILE = Catalogue.table("bareme", ["tiles"]);              // { ocean: "ocean", … }
function balKind() {
  var t = E.templateName() || "";
  if (/^red/.test(t)) return "event";
  if (/^blue/.test(t)) return "active";
  if (/prelude/.test(t)) return "prelude";
  if (/corp/.test(t)) return "corporation";
  return "automated";
}
function balName(l) {
  var s = src(l), c = cat(l);
  if (c === "tags") return s === "no_tag" ? "carte sans badge" : "badge " + tagName(s);
  if (c === "tiles") return TILE_FR[s] ? "tuile " + TILE_FR[s] : s === "trade" ? "commerce" : (s === "colony" || s === "colony_tile") ? "colonie" : "tuile " + s.replace(/^sp_/, "").replace(/_/g, " ");
  if (c === "globalparameters") return s === "oxygen" ? "oxygène" : s === "temperature" ? "température" : "Vénus";
  if (RES_FR[s]) return RES_FR[s][0];
  // Symboles Divers sans mot (bouclier, coche, premier joueur…) : nom du bouton, jamais la clé anglaise.
  if (s === "milestone_plate") return "objectif";   // point 676
  var b = blockList[l.iNum]; return b && b.fr ? String(b.fr).toLowerCase() : s;
}
// Éléments du barème pour une icône (ou une boîte de production). ctx : { vpRes, vpPer } pour les ressources qui donnent des PV.
// Point 85 : un élément illisible ne bloque plus tout le calcul, il devient une ligne « ⚠️ élément non lu ».
function balItems(l, ctx, opt) {
  try { return balItems0(l, ctx, opt); }
  catch (e) { var nm = ""; try { nm = balName(l); } catch (e2) { console.warn("[TM]", e2); } return [{ key: "other", qty: 0, label: "élément non lu" + (nm ? " (" + nm + ")" : ""), id: idOf(l) }]; }
}
// PV fixes du rond : chiffre (VPs/1…5) et signe « − » (VPs/VPnegative), hors encadré de prérequis.
function fixedVPValue() {
  var v = 0, neg = false;
  ids().map(L).forEach(function (l) {
    if (!l || cat(l) !== "VPs" || l._inReq || l._pvLibre) return;
    if (/^\d+$/.test(src(l))) v = Math.max(v, Number(src(l)));
    else if (src(l) === "VPnegative") neg = true;
  });
  return neg ? -v : v;
}
function balItems0(l, ctx, opt) {
  opt = opt || {};
  var out = [], s = src(l), c = cat(l);
  function push(key, q, label, id) { var it = { key: key, qty: q, label: label, id: id || idOf(l) }; if (key === "other") { try { it.nm = balName(l); } catch (e) { console.warn("[TM]", e); } } out.push(it); }
  if (l.type === "production") {
    members(l).map(L).forEach(function (m) {
      if (perItem(m) || isOrL(m)) return;
      var k = BAL_RES[src(m)], n = m._sm && m._sm.x ? xQty(m) : nOf(m), neg = prodNeg(m), other = !!(m.obg || l.obg);
      var lab = "production " + prodDe(src(m));
      // Point 280 : production « de votre choix » (Joker) comptée comme du titane, comme la ressource au choix du barème.
      if (src(m) === "wild") { k = "titanium"; lab = "production de votre choix (comptée comme du titane)"; }
      if (neg && other) { push("zero", 0, lab + " d’un adversaire (0, barème)", idOf(m)); return; }
      if (!k || !B_HAS("prod_" + k)) { push("other", 0, lab, idOf(m)); return; }
      push("prod_" + k, (neg ? -1 : 1) * n, (neg ? "baisse de " : "") + lab + " de " + (m._sm && m._sm.x ? xLab(m) + xSuffix(m) : n), idOf(m));
    });
    if (l._sign === "-") out.forEach(function (it) { it.qty = -it.qty; });
    return out;
  }
  var isX = !!(l._sm && l._sm.x && smKind(l) !== "vp" && !l._inReq);
  var n = isX ? xQty(l) : nOf(l);
  var neg = !!(l._sm && l._sm.neg) || !!(smKind(l) === "mc" && (overlayNumber(l, false) || {}).neg), other = !!l.obg, sgn = neg ? -1 : 1;
  var lab = (neg ? "− " : "") + (n === null ? "X " + balName(l) : c === "tiles" ? (n > 1 ? n + " " + tilePlural(l) : "1 " + balName(l)) : c === "globalparameters" ? n + (n > 1 ? " crans de " : " cran de ") + balName(l) : RES_FR[s] ? qty(n, s) : n + " " + balName(l));
  if (isX) { lab = (neg ? "− " : "") + xLab(l) + " " + (RES_FR[s] ? (RES_FR[s][1] || RES_FR[s][0]) : balName(l)) + xSuffix(l); if (xNeg(l)) { neg = true; sgn = -1; } }
  if (opt.discount && s === "megacredit" && neg) { push("megacredits", n, "réduction de " + n + " M€"); return out; }
  if (c === "resources" || s === "megacredit" || s === "delegate" || (c === "misc" && BAL_RES[s])) {
    if (other && (neg || s === "card")) { push("zero", 0, lab + " (adversaire : 0, barème)"); return out; }
    if (CARD_RES[s] && ctx && ctx.vpRes === s) { push("vp", sgn * n * ctx.vpPer, lab + " sur cette carte (" + fr2(ctx.vpPer) + " PV chacun)"); return out; }
    var k = BAL_RES[s];
    // Session 4, points 135 et 137 : carte piochée avec un badge imposé (5) ou un badge au choix, Joker en coin (6) ; valeurs du point 817.
    if (s === "card" && !neg && subList(l).length) { k = subList(l).indexOf("wild") >= 0 ? "card_choice" : "card_targeted"; lab += k === "card_choice" ? " (badge au choix)" : cardSubLabel(l, n); }
    if (k && B_HAS(k)) push(k, sgn * n, lab); else push("other", 0, lab);
    return out;
  }
  if (c === "tiles") {
    if (s === "mars_space" || s === "mars_space_group3" || /^nid_19_/.test(s) || s === "volcanic_area") return out;
    if (neg) { push("zero", 0, lab + " retirée (0)"); return out; }
    var tk = BAL_TILE[s] || (/^sp_/.test(s) ? "special_tile" : null);
    if (tk === "city" && subList(l).indexOf("space") >= 0) tk = "space_city";
    if (!tk) { push("other", 0, lab); return out; }
    push(tk, n, lab);
    // Point 144 : tuile marquée d'un astérisque (placement contraint, cité forcée adjacente…) : sa valeur en M€ se règle
    // à la main dans l'équilibrage (départ = barème), gardée sur la tuile elle-même (donc dans le projet).
    if (typeof astsOf === "function" && astsOf(l).length) {
      var it0 = out[out.length - 1]; it0.ast = true; it0.label += " *";
      if (typeof l._eqVal === "number" && isFinite(l._eqVal)) it0.astV = l._eqVal;
    }
    if (s === "greenery_no_O2") { push("oxygen", -n, "sans augmenter l’oxygène"); out[out.length - 1].moinsReel = true; }
    return out;
  }
  if (c === "globalparameters") { push(s, sgn * n, lab); return out; }
  if (c === "misc" && s === "delegate") { push("delegate", n, lab); return out; }
  if (c === "tags" || c === "parties" || isOrL(l) || (c === "misc" && /^(bar|asterisc|plus_minus|arrow|arrow_black|eye|colon|equals|generation|standard_projects|purification|action|opponent_pawn|research_phase|red_cross|action_banner|vp_negatif_inconnu|effect|corp_tag_holder|req_diagonal)$/.test(s))) return out;
  push("other", 0, lab);
  return out;
}
// Point 143 : quantités en lettres (X, 2X, X+2, ?, −X). X se règle dans l'onglet Équilibrage (3 par défaut).
E.balX = 3;
function xForm(l) { return String((l && l._sm && l._sm.x) || "X"); }
function xNeg(l) { return /^-/.test(xForm(l)); }
function xQty(l) {
  var f = xForm(l), X = E.balX, m = /^([2-5])X$/.exec(f);
  // Point 298 : limite « (N MAX) » : X ne dépasse jamais N pour l'équilibrage.
  var mx = l && l._sm && Number(l._sm.max) > 0 ? Number(l._sm.max) : 0;
  if (mx) X = Math.min(X, mx);
  if (m) return Number(m[1]) * X;   // point 297 : 2X à 5X
  if (f === "X+2") return X + 2;
  if (f === "0") return 0;   // point 694
  return X;
}
function xLab(l) { return xForm(l).replace("-", "−"); }
function xSuffix(l) { return xForm(l) === "0" ? "" : " (X = " + fr2(E.balX) + ")"; }
function cardHasX() { return ids().map(L).some(function (l) { return l && l._sm && l._sm.x && l._sm.x !== "0" && smKind(l) !== "vp" && !l._inReq; }); }
function cardSubLabel(l, n) { try { return typeof cardSub === "function" ? cardSub(l, n) : ""; } catch (e) { return ""; } }
var _balB = null;
function B_HAS(k) { if (!_balB) { try { _balB = window.TMBalance.bareme().B; } catch (e) { _balB = {}; } } return !!_balB[k]; }
function B_VAL(k) { if (!_balB) B_HAS(k); return _balB[k] ? _balB[k][0] : 0; }
function fr2(v) { return String(Math.round(v * 100) / 100).replace(".", ","); }
// Point 164 : baisse d’oxygène, de température ou de Vénus = 0 M€.
function itemsValue(list) { return list.reduce(function (s, it) { return s + (it.key === "other" || it.key === "zero" || (it.qty < 0 && /^(oxygen|temperature|venus)$/.test(it.key) && !it.moinsReel) ? 0 : it.qty * B_VAL(it.key)); }, 0); }
// Défaut pour une production / un gain « par badge » ou « par tuile » : nombre estimé, réglable dans le panneau.
// Point 150 (validé le 11 décembre) : nombre de badges supposé, mesuré sur les cartes officielles « par badge »
// (Cartel, Satellites, Worms, Power Grid, Sulphur Exports, Medical Lab, Insects, Galilean Waystation…), arrondi à 0,5.
// Toujours cette valeur, même avec un prérequis de badges (le prérequis baisse seulement le prix).
var TAG_COUNT = { earth: 2.5, space: 2.5, microbe: 2.5, power: 3, venus: 3.5, building: 5, plant: 1.5, jovian: 2.5 };
var TAG_COUNT_OTHER = 3;
// Point 7 (13 décembre, validé par Julien) : nombre conseillé pour « par tuile », mesuré sur les cartes officielles
// (Économies d'énergie, Zeppelins : 2,4 cités ; Serres, gain immédiat : 3,5 ; Quantum Communications… : 2 colonies) ;
// océan et forêt (aucune carte officielle) : 2,5 et 3. Réglable par pas de 0,5 avec « ↺ conseillé ».
var TILE_COUNT = { city: [2.5, 3.5], colony: [2, 2], colony_tile: [2, 2], ocean: [2.5, 2.5], greenery: [3, 3], greenery_no_O2: [3, 3] };
function perCountInfo(per, instant) {
  var p0 = per[0], k = Math.max(1, nOf(p0)), red = per.some(function (l) { return l.obg; });
  if (cat(p0) === "tiles" && TILE_COUNT[src(p0)]) {
    var tc = TILE_COUNT[src(p0)][instant ? 1 : 0];
    return { n: Math.max(0.5, Math.round(tc / k * 2) / 2), why: (src(p0) === "ocean" || /^greenery/.test(src(p0)) ? "valeur choisie (aucune carte officielle)" : "mesuré sur les cartes officielles") + (instant && src(p0) === "city" ? ", gain immédiat" : "") + (k > 1 ? ", par groupe de " + k : "") };
  }
  if (cat(p0) === "tags") {
    var t = src(p0), base = TAG_COUNT[t] !== undefined ? TAG_COUNT[t] : TAG_COUNT_OTHER, why = TAG_COUNT[t] !== undefined ? "mesuré sur les cartes officielles" : "badge non mesuré : 3 par défaut";
    // Badges de tous les joueurs : le double (Jovien : déjà mesuré tous joueurs, Galilean Waystation).
    if (red && t !== "jovian") { base *= 2; why += ", × 2 pour tous les joueurs"; }
    var v = Math.max(0.5, Math.round(base / k * 2) / 2);
    return { n: v, why: why + (k > 1 ? ", par groupe de " + k : "") };
  }
  return { n: Math.max(1, Math.round((red ? 6 : 3) / k)), why: "estimation par défaut" };
}
function perCountDefault(per, instant) { return perCountInfo(per, instant).n; }
function perLabel(per) { return sansMax(perPhrase(per)); }
// Point 92 (Julien, 14 décembre) : déclenchements conseillés d'un effet de corporation selon son badge
// (fréquence du badge dans les cartes officielles × 25 cartes jouées). Sans badge (tuile posée…) : 8, comme une action.
var EFF_TRIGGERS = { earth: 3, science: 4, space: 6, building: 6, plant: 2, microbe: 2, power: 2, venus: 3, jovian: 2, animal: 1, city: 2, event: 5, wild: 1 };
function effTriggers(tag) { return tag ? (EFF_TRIGGERS[tag] || 2) : HZ_USES; }
E.balanceInput = function () {
  _balB = null;
  var r = { kind: balKind(), cost: null, tags: [], items: [], requirement: { kind: "none", label: "", amount: null, tag: null }, scaling: null, engine: null };
  var notes = [];
  var ro = roles();
  if (ro.cost) { var cv = String(L(ro.cost).data || "").trim(); if (/^\d+$/.test(cv)) r.cost = Number(cv); else if (/^x$/i.test(cv)) r.costX = true; }   // point 75 : coût X
  r.costId = ro.cost || null;
  // Badges du coin en haut à droite.
  ids().map(L).forEach(function (l) {
    if (!l || cat(l) !== "tags" || l._inReq || l._inVP) return;
    if (!inTagZone(l.x + l.width / 2, l.y + l.height / 2) || src(l) === "no_tag") return;   // point 638 : « aucun badge » ne compte pas
    r.tags.push(src(l) === "multitag" ? "wild" : src(l));
  });
  // PV : fixes, ou « N PV par ressource sur cette carte ».
  var vpL = vpLayer(), vpI = vpIcons()[0], ctx = {};
  if (vpL) {
    if (vpI) {
      var k0 = nOf(vpI), per0 = vpForSigned() / Math.max(1, k0);   // point 49 (après PR 43) : « − » = perte
      if (vpI.type === "production") {
        // Session 7, point 246 : « 1 PV par production de plantes » : curseur = nombre de productions en fin de partie.
        var vm = members(vpI).map(L)[0], kk = vm ? nOf(vm) : 1;
        if (vm) r.vpPer = { per: [vm], perUnit: vpForSigned() / kk * B_VAL("vp"), label: vpSentence(),
          unitName: (kk > 1 ? "groupes de " + kk + " " : "") + "productions " + prodDe(src(vm)),
          count: Math.max(1, Math.round(4 / kk * 2) / 2), why: "estimation : 4 productions en fin de partie" + (kk > 1 ? ", par groupe de " + kk : "") };
      } else if (CARD_RES[src(vpI)]) { ctx.vpRes = src(vpI); ctx.vpPer = per0; }
      else if (vpCapitale(vpI)) r.vpPer = { per: [vpI], perUnit: per0 * B_VAL("vp"), label: vpSentence(), unitName: "tuiles Océan adjacentes", count: 2, why: "estimation : 2 Océans adjacents à la Cité en fin de partie" };   // point 214
      else r.vpPer = { per: [vpI], perUnit: per0 * B_VAL("vp"), label: vpSentence() };
    } else {
      var vv = fixedVPValue();
      if (vv) r.items.push({ key: "vp", qty: vv, label: vv + " PV", id: idOf(vpL) });
    }
  }
  // Corps de la carte (mêmes icônes que la description automatique).
  var rows = topRows(), bt = bodyTop();
  var list = ids().map(L).filter(function (l) {
    // Point 142 : toute icône Divers du corps est lue (un élément inconnu devient une ligne « non compté », jamais ignoré en silence).
    var miscAny = l && l.type === "block" && cat(l) === "misc";
    if (!l || (l.type !== "production" && !canSmart(l) && !isOrL(l) && !isMiscAct(l) && !miscAny) || (l._sm && l._sm.g) || l._inReq || l._inVP || inTopRow(l, rows)) return false;
    if (cat(l) === "tags" && inTagZone(l.x + l.width / 2, l.y + l.height / 2)) return false;
    var rc = rectOf(l); if (!rc || rc.y < 200) return false;
    return rc.y + rc.h / 2 > bt - 30 && rc.y < 1000;
  }).sort(function (a, b) {
    var ca = a.y + (Number(a.height) || 0) / 2, cb = b.y + (Number(b.height) || 0) / 2;
    return Math.abs(ca - cb) > 40 ? ca - cb : a.x - b.x;
  });
  // « ressource / badge » hors boîte : gain « par … » (une seule mise à l'échelle par carte dans le barème).
  var skip = [], scal = [];
  ids().map(L).forEach(function (b) {
    if (!b || cat(b) !== "misc" || src(b) !== "bar" || boxOf(b) || b._inReq || inTopRow(b, rows)) return;
    var br = rectOf(b), bcy = br.y + br.h / 2; if (br.y < 200 || bcy < bt - 30) return;
    var zb = linkZone(b, bodyCandidates(rows)), per = zb.R, left = zb.L;
    if (!per.length || !left.length) return;
    // Toutes les icônes avant le « / » comptent (3 plantes séparées = 3 plantes par badge, point 87).
    var its = []; left.forEach(function (l) { its = its.concat(balItems(l, ctx)); });
    var lab = mergeSame(left).map(function (e) { return e.n > 1 && RES_FR[src(e.l)] ? qty(e.n, src(e.l)) : balItems(e.l, ctx).map(function (it) { return it.label; }).join(", "); }).join(", ");
    scal.push({ items: its, per: per, label: lab + perLabel(per), instant: !its.some(function (it) { return /^prod_/.test(it.key); }) });
    skip = skip.concat(per, left);
  });
  list = list.filter(function (l) { return skip.indexOf(l) < 0; });
  // Production « par badge » dans une boîte (Advanced Power Grid…).
  // Point 7 (13 décembre) : tout ce qui suit le « / » compte (badge, tuile Cité / Océan / Forêt, colonie…), pas seulement les badges.
  list.forEach(function (l) {
    if (l.type !== "production") return;
    ["pos", "neg"].forEach(function (row) {
      // Points 19-20 (13 décembre) : une rangée peut porter plusieurs lignes « par badge ».
      perGroups(l, row).groups.forEach(function (g) {
        var tg = g.tg, per = g.per;
        if (!tg.length) return;
        scal.push({ items: per.map(function (m) { var k = src(m) === "wild" ? "titanium" : BAL_RES[src(m)]; return { key: k && B_HAS("prod_" + k) ? "prod_" + k : "other", qty: (prodNeg(m) ? -1 : 1) * nOf(m), label: "production " + prodDe(src(m)) + " de " + nOf(m), id: idOf(m) }; }),
          per: tg, label: "production" + sansMax(perPhrase(tg)) });
        l._balSkip = (l._balSkip || []).concat(per.map(idOf));
      });
    });
  });
  // « OU » : on garde l'option qui vaut le plus.
  var runs = [[]];
  list.forEach(function (l) { if (isOrL(l)) { runs.push([]); return; } runs[runs.length - 1].push(l); });
  function runItems(run) {
    var its = [];
    run.forEach(function (l) {
      var x = balItems(l, ctx);
      if (l._balSkip) { x = x.filter(function (it) { return l._balSkip.indexOf(it.id) < 0; }); delete l._balSkip; }
      its = its.concat(x);
    });
    return its;
  }
  var runIts = runs.map(runItems).filter(function (x) { return x.length; });
  if (runIts.length > 1) {
    var best = 0; runIts.forEach(function (x, i) { if (itemsValue(x) > itemsValue(runIts[best])) best = i; });
    notes.push("Choix « OU » : l’option la plus forte est comptée.");
    r.items = r.items.concat(runIts[best]);
  } else if (runIts.length) r.items = r.items.concat(runIts[0]);
  // Gains « par … » : le premier devient la mise à l'échelle du barème, les autres sont comptés avec leur estimation.
  if (r.vpPer) scal.unshift({ items: [{ key: "vp", qty: 1, label: "PV" }], per: r.vpPer.per, label: r.vpPer.label, unit: r.vpPer.perUnit, unitName: r.vpPer.unitName, count: r.vpPer.count, why: r.vpPer.why });
  // Points 521 et 522 : ce que la carte gagne PAR BADGE ({ key, qty, tag }), pour trouver les cartes officielles proches. Hors des photos de
  // la carte (non énumérable) : aucun avis ne se périme.
  var parBadge = [];
  scal.forEach(function (sc) {
    var tg = (sc.per || []).filter(function (l) { return cat(l) === "tags"; })[0]; if (!tg) return;
    sc.items.forEach(function (it) { if (it.key === "other") return; parBadge.push({ key: it.key, qty: (it.key === "vp" && sc.unit !== undefined ? sc.unit / B_VAL("vp") : it.qty / Math.max(1, nOf(tg))), tag: src(tg) === "multitag" ? "wild" : src(tg) }); });
  });
  Object.defineProperty(r, "parBadge", { value: parBadge, enumerable: false });
  scal.forEach(function (sc, i) {
    var pu = sc.unit !== undefined ? sc.unit : itemsValue(sc.items), cnt = sc.count !== undefined ? sc.count : perCountDefault(sc.per, sc.instant);
    // Point 298 : « (N MAX) » sur l'élément compté : le nombre conseillé ne dépasse pas N.
    var mxs = 0; (sc.per || []).forEach(function (q) { mxs = Math.max(mxs, maxOf(q)); }); if (mxs) cnt = Math.min(cnt, mxs);
    if (!r.scaling) r.scaling = { label: sc.label, unit: sc.unitName || perUnitName(sc.per), perUnit: pu, count: cnt, ids: sc.per.map(idOf), why: sc.why || perCountInfo(sc.per, sc.instant).why,
      vp: sc.items.length === 1 && sc.items[0].key === "vp" };
    else r.items.push({ key: "other", qty: 1, label: sc.label, estimate: pu * cnt, id: idOf(sc.per[0]) });
    if (sc.items.some(function (it) { return it.key === "other"; })) r.items.push({ key: "other", qty: 0, label: sc.label + " (élément hors barème)" });
  });
  delete r.vpPer;
  // Point 64 : ressources posées sur la carte (animal, microbe…) et PV par ressource : servent à trouver les cartes officielles proches.
  var cres = []; ids().map(L).forEach(function (l) { if (l && l.type === "block" && CARD_RES[src(l)] && cres.indexOf(src(l)) < 0) cres.push(src(l)); });
  if (cres.length) r.cardRes = cres;
  if (ctx.vpRes) r.vpPerRes = true;
  if (cardHasX()) r.hasX = E.balX;
  // Cartes bleues : actions et effets (rangées du haut). Valeur d'une utilisation = gain − dépense.
  var acts = [], effs = [];
  rows.forEach(function (rw) {
    if (rw.kind === "equals" || rw.right.some(isEgalG)) { notes.push("Rangée « = » non chiffrée."); return; }
    // « OU » dans une case (point 99) : le gain compte la meilleure option, le coût l'option la moins chère.
    function orRuns(list) { var rr = [[]]; list.forEach(function (l) { if (isOrL(l) && !l._lead) rr.push([]); else if (!isOrL(l)) rr[rr.length - 1].push(l); }); return rr.filter(function (r) { return r.length; }); }
    var rightIts = [], rOpts = orRuns(rw.right).map(function (run) { var its = []; run.forEach(function (l) { its = its.concat(balItems(l, ctx, { discount: rw.kind === "effect" })); }); return its; });
    if (rOpts.length) { rightIts = rOpts[0]; rOpts.forEach(function (o) { if (itemsValue(o) > itemsValue(rightIts)) rightIts = o; }); }
    if (rOpts.length > 1) notes.push("Choix « OU » : l’option la plus forte est comptée.");
    var g = itemsValue(rightIts), lab = rightIts.map(function (it) { return it.label; }).join(", ");
    rightIts.forEach(function (it) { if (it.key === "other") r.items.push({ key: "other", qty: 0, label: (rw.kind === "action" ? "action : " : "effet : ") + it.label }); });
    if (rw.kind === "action") {
      var leftIts = [], spent = 0;
      orRuns(rw.left).forEach(function (run, i) {
        var its = []; run.forEach(function (l) { its = its.concat(balItems(l, ctx)); });
        var v = itemsValue(its.map(function (it) { return { key: it.key, qty: Math.abs(it.qty) }; }));
        if (!i || v < spent) { spent = v; leftIts = its; }
      });
      acts.push({ g: g - spent, keys: rightIts.map(function (it) { return it.key; }), label: (leftIts.length ? leftIts.map(function (it) { return it.label.replace(/^− /, ""); }).join(", ") + " → " : "") + lab,
        // Point 223 : ressources de carte ajoutées (à droite) et dépensées (à gauche), pour repérer deux actions liées.
        gR: g, spent: spent, ajoute: rw.right.filter(function (l) { return l && CARD_RES[src(l)]; }).map(src), retire: rw.left.filter(function (l) { return l && CARD_RES[src(l)]; }).map(src) });
    } else {
      // Point 92 : badge déclencheur de l'effet (à gauche des deux-points) : sert au nombre de déclenchements conseillé.
      var trig = null; rw.left.forEach(function (l) { if (!trig && l && cat(l) === "tags") trig = src(l) === "multitag" ? "wild" : src(l); });
      effs.push({ g: g, keys: rightIts.map(function (it) { return it.key; }), label: lab, trig: trig });
    }
  });
  // Point 223 (habillage 18) : deux actions LIÉES (Impacteurs directs, 8 M€) : « payer → ajouter 1 ressource (astéroïde…) » puis
  // « retirer cette ressource → gain ». Un cycle complet prend 2 actions : chaque utilisation vaut (gain − dépense) / 2.
  // La ressource elle-même ne compte pas (elle sert seulement de relais). Le cycle remplace les deux actions s'il vaut plus.
  if (acts.length >= 2) {
    var lies = [], pris = [];
    acts.forEach(function (a) {
      acts.forEach(function (b) {
        if (a === b || pris.indexOf(a) >= 0 || pris.indexOf(b) >= 0) return;
        var r0 = a.ajoute.filter(function (x) { return b.retire.indexOf(x) >= 0; })[0]; if (!r0) return;
        var cy = Math.round((b.gR - a.spent) / 2 * 100) / 100;
        pris.push(a, b);
        lies.push({ g: cy, keys: b.keys, tous: a.keys.concat(b.keys), lie: true, label: a.label + ", puis " + b.label + " (2 actions par cycle)" });
      });
    });
    acts = acts.filter(function (a) { return pris.indexOf(a) < 0; }).concat(lies);
    if (lies.length) notes.push("Deux actions liées (la 1re ajoute la ressource que la 2de dépense) : comptées ensemble, (gain − dépense) ÷ 2 par utilisation.");
  }
  if (acts.length || effs.length) {
    var gain = 0, lbl = [], keys = [];
    if (acts.length) { var ba = acts.slice().sort(function (a, b) { return b.g - a.g; })[0]; gain += ba.g; keys = keys.concat(ba.keys); lbl.push("action : " + ba.label); if (acts.length > 1) notes.push("Plusieurs actions : la meilleure est comptée."); }
    effs.forEach(function (e) { gain += e.g; keys = keys.concat(e.keys); lbl.push("effet : " + e.label); });
    // Point 253 : tout ce que les actions rapportent (pas seulement la meilleure), pour trouver les cartes officielles proches.
    var gains = {}; acts.concat(effs).forEach(function (a) { (a.tous || a.keys).forEach(function (k) { if (k && k !== "other") gains[k] = 1; }); });
    var T = 4; try { T = window.TMBalance.bareme().TARGET.uses[0]; } catch (e) { console.warn("[TM]", e); }
    // Lot B : l'effet ou l'action d'une corporation (ou d'un Prélude) sert dès la 1re génération : 8 utilisations conseillées.
    if (!vertical()) T = HZ_USES;
    r.engine = { kind: acts.length ? "action" : "effect", label: lbl.join(" ; "), gain: Math.round(gain * 100) / 100, uses: T, confident: true, reasoning: "", keys: keys.filter(function (k) { return k && k !== "other"; }) };
    if (Object.keys(gains).some(function (k) { return r.engine.keys.indexOf(k) < 0; })) r.engine.gains = Object.keys(gains);
    // Point 92 : corporation : l'action compte 8 utilisations, l'effet un nombre de déclenchements propre à son badge
    // (fréquence du badge dans les cartes officielles × 25 cartes jouées). Deux curseurs séparés dans l'équilibrage.
    if (r.kind === "corporation") {
      var ag = acts.length ? acts.slice().sort(function (a, b) { return b.g - a.g; })[0].g : 0, eg = 0, ed = null;
      effs.forEach(function (e) { eg += e.g; var d = effTriggers(e.trig); if (ed === null || d > ed) ed = d; });
      r.engine.act = Math.round(ag * 100) / 100; r.engine.eff = Math.round(eg * 100) / 100; r.engine.effUses = ed === null ? HZ_USES : ed;
      r.engine.effTrig = effs.length && effs[0].trig ? tagName(effs[0].trig) : null;
    }
    if (r.engine.gain <= 0) notes.push("Action / effet : gain par utilisation nul ou négatif d’après le barème.");
  }
  // Prérequis.
  var box = reqBoxLayer();
  if (box) {
    var isMax = src(box) === "max_big", ic = reqIcons(box)[0], q = r.requirement;
    q.label = (reqSentence() || []).join(". ");
    if (isMax) {
      q.kind = "max";
      // Point 173 : on garde la piste et la valeur du maximum pour l'alerte « hors des cartes officielles ».
      if (ic) {
        var sm = src(ic), cm = cat(ic);
        if (cm === "globalparameters") { q.param = sm; q.amount = gpValue(ic); }
        else if (cm === "tiles" && sm === "ocean") { q.param = "ocean"; q.amount = nOf(ic); }
        else if (cm === "tiles" && (sm === "colony" || sm === "colony_tile")) { q.param = "colony"; q.amount = nOf(ic); }
      }
    } else if (ic) {
      var s = src(ic), c = cat(ic), n = nOf(ic);
      if (c === "globalparameters") { q.kind = s + "_min"; q.amount = gpValue(ic); }
      else if (c === "tiles" && s === "ocean") { q.kind = "ocean_min"; q.amount = n; }
      else if (c === "tiles" && (s === "city" || s === "off-world_city")) { q.kind = ic.obg ? "cities_all_min" : "cities_own_min"; q.amount = n; }
      else if (c === "tiles" && (s === "colony" || s === "colony_tile")) { q.kind = ic.obg ? "colonies_all_min" : "colonies_own_min"; q.amount = n; }
      else if (s === "TR") { q.kind = ic._sm && ic._sm.trRef ? "other_min" : "tr_min"; q.amount = n; }   // session 8, point 253 : NT comparé aux autres joueurs
      else if (s === "diverse") { q.kind = "types_min"; q.amount = n; }
      else if (c === "tags") { q.kind = "tag_min"; q.amount = n; q.tag = s === "multitag" ? "wild" : s; }
      else if (c === "parties" || s === "chairman") q.kind = "party";
      else q.kind = "other_min";
      if (s === "volcanic_area") q.tuile = true;   // point 693 : même valeur que tout autre prérequis, rangé avec les tuiles dans l'analyse
    }
  }
  // Lot B, point 60 : corporation : les M€ de la zone de départ sont les « M€ de départ » (ligne à part dans le détail).
  if (r.kind === "corporation" && r.cost == null) {
    var st = 0;
    r.items = r.items.filter(function (it) { if (it.key === "megacredits" && it.qty > 0) { st += it.qty; return false; } return true; });
    if (st) r.cost = st;
  }
  // Point 185 : ajouts manuels du créateur (libellé + valeur en M€, positive ou négative), gardés dans la carte.
  E.ajouts().forEach(function (a, i) { r.items.push({ key: "other", qty: 1, label: a.l, estimate: a.v, ajout: i, manual: true }); });
  return { r: r, notes: notes };
};
// Point 185 : ajouts manuels de l'équilibrage, enregistrés sur le calque de base (clé « _ajouts », donc dans le RAW,
// l'historique Annuler / Refaire et « Mes cartes ») : [{ l: libellé, v: valeur en M€ }].
E.ajouts = function () {
  var b = window.aLayers && aLayers.dragdropdiv0, a = b && Array.isArray(b._ajouts) ? b._ajouts : [];
  return a.filter(function (x) { return x && typeof x === "object" && isFinite(Number(x.v)); })
    .map(function (x) { return { l: String(x.l || "").trim() || "Ajout manuel", v: Math.max(-99, Math.min(99, Math.round(Number(x.v) * 2) / 2)) }; });
};
E.setAjouts = function (list) {
  var b = window.aLayers && aLayers.dragdropdiv0; if (!b) return false;
  if (list && list.length) b._ajouts = list.map(function (x) { return { l: String(x.l || "").trim().slice(0, 80), v: Math.max(-99, Math.min(99, Math.round(Number(x.v) * 2) / 2)) }; });
  else delete b._ajouts;
  drawProject(); saveToHistory(); return true;
};
var TILE_UNIT = { city: "cités", colony: "colonies", colony_tile: "colonies", ocean: "océans", greenery: "forêts", greenery_no_O2: "forêts" };
function perUnitName(per) {
  var p = per[0], c = cat(p), k = nOf(p);
  var w = src(p) === "no_tag" ? "cartes sans badge" : c === "tags" ? "badges " + tagName(src(p)) : c === "tiles" ? (TILE_UNIT[src(p)] || "tuiles") : c === "VPs" ? "" : (RES_FR[src(p)] || [src(p), src(p)])[1];
  return (k > 1 ? "groupes de " + k + " " : "") + w;
}
// Petits outils pour le panneau d'aide (lot 7).
E.removeLayer = function (id) { removeLayer(id); };
// Session 5, point 159 : boutons « Appliquer » des propositions de Claude.
// Calque d'une icône (clé « dossier/image ») posée dans le corps de la carte.
E.findKeyLayer = function (key) {
  var hit = ids().map(L).filter(function (l) { return l && l.type === "block" && blockList[l.iNum] && Catalogue.cle(blockList[l.iNum]) === key; });
  var body = hit.filter(function (l) { return !l._inReq && !l._inVP; });
  return (body[0] || hit[0]) ? idOf(body[0] || hit[0]) : null;
};
function afterChange() { try { relayoutAuto(); } catch (e) { console.warn("[TM]", e); } try { E.refreshTexts(); fixDescription(); } catch (e) { console.warn("[TM]", e); } drawProject(); saveToHistory(); }
E.removeForBalance = function (id) { var l = L(id); if (!l) return false; var bx = boxOf(l); removeLayer(id); deselectAll(); if (bx) { arrangeProd(bx); if (bx._inReq) arrangeReq(); } afterChange(); return true; };
// Remplacer : on retire l'icône et on dépose la nouvelle au même endroit (même placement automatique qu'un glisser-déposer).
E.replaceForBalance = function (id, key) {
  var l = L(id), p = key.split("/"), n = -1;
  for (var i = 0; i < blockList.length; i++) if (blockList[i].putUnder === p[0] && blockList[i].src === p[1] && !blockList[i].hidden) { n = i; break; }
  if (!l || n < 0) return false;
  var cx = l.x + (l.width || 0) / 2, cy = l.y + (l.height || 0) / 2, q = nOf(l);
  removeLayer(id); deselectAll();
  var c = $("cmcanvas"), r = c.getBoundingClientRect(), before = Object.keys(aLayers);
  _sbDragIdx = n;
  c.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, clientX: r.left + cx * r.width / c.width, clientY: r.top + cy * r.height / c.height }));
  var nid = Object.keys(aLayers).filter(function (k) { return before.indexOf(k) < 0 && aLayers[k].type === "block" && aLayers[k].iNum === n; })[0];
  if (nid && q > 1) { E._explicit++; try { E.changeN(nid, q - 1); } finally { E._explicit--; } }
  afterChange(); return !!nid;
};
// Point 126 : « ajouter une icône » (ex. un badge Construction) : même chose qu'un clic sur son bouton de la barre de gauche.
E.addForBalance = function (key, q) {
  var p = String(key || "").split("/"), n = -1;
  for (var i = 0; i < blockList.length; i++) if (blockList[i].putUnder === p[0] && blockList[i].src === p[1] && !blockList[i].hidden) { n = i; break; }
  var btn = n >= 0 ? $("image" + n) : null; if (!btn) return false;
  var before = Object.keys(aLayers);
  deselectAll(); btn.click();
  var nid = Object.keys(aLayers).filter(function (k) { return before.indexOf(k) < 0 && aLayers[k].type === "block" && aLayers[k].iNum === n; })[0];
  if (!nid) return false;
  q = Math.round(Number(q) || 1);
  if (q > 1 && cat(L(nid)) === "tags") { for (var k = 1; k < Math.min(q, 3); k++) { deselectAll(); btn.click(); } }
  else if (q > 1) { E._explicit++; try { E.changeN(nid, q - 1); } finally { E._explicit--; } }
  afterChange(); return true;
};
E.elementName = function (key) { var p = String(key || "").split("/"); for (var i = 0; i < blockList.length; i++) if (blockList[i].putUnder === p[0] && blockList[i].src === p[1]) return blockList[i].fr || p[1]; return p[1] || key; };
E.vpLayerId = function () { var v = vpLayer(); return v ? idOf(v) : null; };
E.applyCost = function (n) {
  var ro = roles(); if (!ro.cost) return false;
  var b0 = aLayers.dragdropdiv0; if (b0 && b0._autoCost) { b0._autoCost = false; delete b0._autoLast; }   // coût choisi à la main : « Auto » se décoche (point 10)
  L(ro.cost).data = n === "X" ? "X" : String(Math.max(0, Math.round(n)));   // point 75 : « X » vient après 0
  drawProject(); saveToHistory(); return true;
};
// Point 75 : pas suivant du coût : … 2, 1, 0, X (◀ depuis 0 donne X, ▶ depuis X donne 0).
E.costStep = function (cur, d) {
  if (cur === "X" || cur == null && d > 0) return d > 0 ? 0 : "X";
  var n = Number(cur) || 0;
  if (n === 0 && d < 0) return "X";
  return Math.min(99, Math.max(0, n + d));
};
// Textes de la carte pour l'aide à l'écriture : vides si ce sont encore les textes par défaut.
E.cardTexts = function () {
  var ro = roles();
  function real(id, key) { if (!id) return ""; var d = String(L(id).data || "").trim(); return knownTexts(key).indexOf(d) >= 0 ? "" : d; }
  var desc = real(ro.description, "description");
  if (DESC_PLACEHOLDERS.indexOf(desc) >= 0) desc = "";
  var eff = textesEffetLus().map(function (t) { return aPlat(t.data); }).filter(function (d) { return d && EFFECT_PLACEHOLDERS.indexOf(d) < 0 && knownTexts("effect_action").indexOf(d) < 0; });
  var tags = ids().map(L).filter(function (l) { return l && cat(l) === "tags" && src(l) !== "no_tag" && !l._inReq && !l._inVP && inTagZone(l.x + l.width / 2, l.y + l.height / 2); }).map(function (l) { return tagName(src(l)); });
  var auto = ""; try { auto = E.generateDescription(); } catch (e) { console.warn("[TM]", e); }
  return { title: real(ro.title, "card_name"), flavor: real(ro.flavor, "flavor"), description: desc || auto, effects: eff, tags: tags,
    cost: ro.cost ? String(L(ro.cost).data || "").trim() : "", template: E.templateName(), kind: balKind(), titleId: ro.title || null, flavorId: ro.flavor || null };
};
// Point 252 (22 décembre) : signature du JEU de la carte : type, coût, icônes et quantités, PV, badges, prérequis, textes d'effet et
// description. Ni positions, ni tailles, ni retours à la ligne, ni titre, ambiance ou dessin : une retouche de mise en page ne périme
// plus un avis. Les avis rangés avant ce jour portent l'ancienne signature (le texte complet de la carte), encore comprise.
E.jeuSig = function () {
  function net(t) { return String(t || "").replace(/[\s ()]+/g, " ").trim().toLowerCase(); }
  var t = E.cardTexts(), r = {}, ro = roles(), sans = {};
  try { r = E.balanceInput().r || {}; } catch (e) { console.warn("[TM]", e); }
  [ro.title, ro.flavor, ro.fanmade, ro.description].concat(textesEffetLus().map(idOf)).forEach(function (id) { if (id) sans[id] = 1; });
  var q = r.requirement || {}, g = r.engine || {}, el = ids().filter(function (id) { return !sans[id]; }).map(L).map(function (l) {
    if (!l) return "";
    if (l.type === "text") return net(l.data);
    if (l.type === "production") return "boite";
    if (l.type !== "block" || cat(l) === "templates" || cat(l) === "icons_extensions") return "";
    var s = l._sm || {};
    return cat(l) + "/" + src(l) + "|" + (s.n || 1) + "|" + (s.v === undefined ? "" : s.v) + (s.g ? "|" + (s.row || "p") : "") + (s.neg ? "|-" : "") + (l.obg ? "|adv" : "") + (s.sub ? "|" + s.sub : "") + (s.free ? "|free" : "") + (s.x === "0" && src(l) === "megacredit" ? "|zero" : "") + (l._inReq ? "|req" : "") + (l._inVP ? "|pv" : "");
  }).filter(Boolean).sort();
  return "J1:" + JSON.stringify([r.kind, r.cost, (r.items || []).map(function (x) { return x.key + x.qty; }).sort(), q.kind, q.amount, q.tag, g.kind, g.gain, t.effects.map(net), net(t.description), t.tags, el]);
};
// Un avis porte-t-il encore sur la carte affichée ? sig : signature rangée avec lui ; ancien : fonction qui rend l'ancienne.
E.memeJeu = function (sig, ancien) { return /^J1:/.test(sig || "") ? sig === E.jeuSig() : sig === ancien(); };
// Point 460 (25 décembre) : le prérequis de la carte est celui de l'encadré du haut. Un texte (description, effet, ambiance) peut encore citer un
// prérequis retiré ou changé : → [{ ou, cite }], vide si tout concorde. Ambiance : seulement une température de la piste ou un taux
// d'oxygène ou de Vénus. « Si la température est de… » est une condition d'effet, pas un prérequis.
var PHRASE_REQ = /n[ée]cessit|pr[ée]requis|requi(?:s|ert)|doit (?:être|avoir)|ait atteint|ou plus|ou moins|au moins|au plus|(?:min|max)imum/i, PHRASE_COND = /(?:^|[^a-zà-ü])s(?:i|['’]ils?)[^a-zà-ü]/i, PHRASE_GAIN = /augment|[ée]l[eè]v|baiss|diminu|r[ée]dui/i, PHRASE_FERME = /n[ée]cessit|doit [êe]tre|ait atteint/i, NOMBRE_FR = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9 };
function sansAccents(t) { return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
function reqCites(phrase, ambiance) {
  var l = [], t = phrase.replace(/[−–]/g, "-"), re, m, n;
  function dit(par, val, cite) { l.push({ par: par, val: val, max: /ou moins|au plus|maximum/i.test(t), min: /ou plus|au moins|minimum|ait atteint/i.test(t), cite: cite.trim().replace(/^-/, "−") }); }
  if (!ambiance && (!PHRASE_REQ.test(t) || PHRASE_COND.test(t) || (PHRASE_GAIN.test(t) && !PHRASE_FERME.test(t)))) return l;
  re = /([+-]?\s?\d+)\s*°\s*C?/gi; while ((m = re.exec(t))) { n = Number(m[1].replace(/\s/g, "")); if (n >= -30 && n <= 8 && n % 2 === 0) dit("temperature", n, m[0]); }
  re = /(\d+)\s*%\s*d['’]\s*oxyg[èe]ne/gi; while ((m = re.exec(t))) if (Number(m[1]) <= 14) dit("oxygen", Number(m[1]), m[0]);
  if (!ambiance && (m = /oxyg[èe]ne[^.%]*?(\d+)\s*%/i.exec(t)) && !/%\s*d['’]\s*oxyg/i.test(t)) dit("oxygen", Number(m[1]), m[1] + " % d’oxygène");
  if ((m = /v[ée]nus[^.%]*?(\d+)\s*%/i.exec(t) || /(\d+)\s*%\s*(?:de|pour|sur)\s*v[ée]nus/i.exec(t)) && Number(m[1]) <= 30) dit("venus", Number(m[1]), "Vénus à " + m[1] + " %");
  if (ambiance) return l;
  m = /(\d+|une?|deux|trois|quatre|cinq|six|sept|huit|neuf)\s+(?:tuiles?\s+)?oc[ée]ans?/i.exec(t); if (m) dit("ocean", NOMBRE_FR[m[1].toLowerCase()] || Number(m[1]), m[0]);
  re = /(\d+|une?|deux|trois|quatre|cinq|six)\s+badges?\s+([a-zà-ü]+)/gi; while ((m = re.exec(t))) if (!/diff[ée]rent/i.test(m[2])) dit("badge:" + sansAccents(m[2]).replace(/s$/, ""), NOMBRE_FR[m[1].toLowerCase()] || Number(m[1]), m[0]);
  return l;
}
E.prerequisCites = function () {
  var box = reqBoxLayer(), max = !!box && src(box) === "max_big", vrais = (box ? reqIcons(box) : []).map(function (l) {
    var s = src(l), c = cat(l), n = l._sm && l._sm.x === "0" ? 0 : nOf(l); return c === "globalparameters" ? { par: s, val: gpValue(l) } : c === "tags" ? { par: "badge:" + sansAccents(tagName(s)).replace(/s$/, ""), val: n } : { par: s, val: n };
  });
  var t = E.cardTexts(), vus = {}, out = [];
  [["la description", t.description], ["le texte d’effet", t.effects.join(". ")], ["le texte d’ambiance", t.flavor]].forEach(function (x) {
    var ambiance = x[0] === "le texte d’ambiance";
    aPlat(x[1]).split(/[.;!?]\s+|\.$/).forEach(function (p) { reqCites(p, ambiance).forEach(function (r) {
      var bon = vrais.some(function (v) { return v.par === r.par && v.val === r.val && (ambiance || r.min === r.max || r.max === max); }), k = x[0] + r.par + r.val;
      if (!bon && !vus[k]) { vus[k] = 1; out.push({ ou: x[0], cite: r.cite }); }
    }); });
  });
  return out;
};
// Ce que lisent les deux avis : le prérequis réel, et les textes en retard sur lui.
E.notePrerequis = function () {
  var q = {}, d = []; try { q = E.balanceInput().r.requirement || {}; d = E.prerequisCites(); } catch (e) { console.warn("[TM]", e); }
  return "PRÉREQUIS RÉEL DE LA CARTE (encadré du haut, seul valable) : " + (q.kind && q.kind !== "none" ? q.label || "voir l’icône" : "aucun") + "." +
    (d.length ? "\nTEXTE EN RETARD : " + d.map(function (x) { return x.ou + " parle de « " + x.cite + " »"; }).join(" ; ") + ", ce n’est pas (ou plus) le prérequis de la carte." : "");
};
// Avertissement affiché au-dessus des boutons d'avis ("" si tout concorde).
E.alertePrerequis = function () {
  var d = []; try { d = E.prerequisCites(); } catch (e) { console.warn("[TM]", e); }
  return d.length ? "Avant de demander un avis : " + d.map(function (x) { return x.ou + " parle de « " + x.cite + " »"; }).join(" et ") + ", mais ce n’est pas le prérequis de la carte. Corrige le texte ou le prérequis." : "";
};
// Point 22 (habillage, tutoriel) : la carte a-t-elle un vrai texte de description (écrit, pas celui par défaut) ?
E.texteEcrit = function () {
  var ro = roles(); if (!ro.description) return false;
  var d = String(L(ro.description).data || "").trim();
  return !!d && knownTexts("description").indexOf(d) < 0 && DESC_PLACEHOLDERS.indexOf(d) < 0;
};
// Point 144 : valeur à la main d'une tuile à astérisque (null = retour au barème).
E.setAstValue = function (id, v) {
  var l = L(id); if (!l) return false;
  if (v === null) delete l._eqVal; else l._eqVal = Math.max(-99, Math.min(99, Math.round(v * 2) / 2));
  saveToHistory(); return true;
};
// sansPhoto : pas d'étape d'annulation (le texte d'ambiance suit).
E.applyTitle = function (txt, sansPhoto) {
  var ro = roles(); if (!ro.title) return false;
  var l = L(ro.title), up = String(txt || "").toLocaleUpperCase("fr-FR");
  if (!l._titleH) l._titleH = Number(l.height) === 50 ? 50 : l.width > 700 ? 48 : 46;   // point 275 : 50 sur les nouvelles cartes
  // Points 301 et 303 : le calque garde sa taille native ; un titre long est réduit au dessin (E.titreVue), sur une ligne.
  // Point 158 : sans « Taille automatique du titre », la taille choisie à la main est gardée.
  l.data = up; if (E.titreAuto && E.titreAuto()) l.height = l._titleH;
  drawProject(); if (!sansPhoto) saveToHistory(); return true;
};
E.applyFlavor = function (txt) {
  var ro = roles(); if (!ro.flavor) return false;
  E.garderLigneMain(function () {   // point 283
  L(ro.flavor).data = String(txt || "").replace(/\.\s*$/, "");
  // Carte optimisée : l'ambiance garde sa mise en page ; si elle prend une ligne de plus, toute la carte est rangée à nouveau.
  if (E.placeOptimisee && E.placeOptimisee() && E.replacerAmbiance) E.replacerAmbiance();
  else { E._explicit++; try { E.layoutFlavor(); fixDescription(); } finally { E._explicit--; } }
  });
  drawProject(); saveToHistory(); return true;
};
// Point 582 : un titre et son texte d'ambiance, posés ensemble (un seul Ctrl+Z). Rend ce qui a été posé.
E.applyDuo = function (titre, ambiance) {
  var f = !!ambiance && !!roles().flavor, t = E.applyTitle(titre, f);
  return { titre: t, ambiance: f && E.applyFlavor(ambiance) };
};
var DESC_PLACEHOLDERS = ["Description de carte (effet immédiat éventuel)."];
var EFFECT_PLACEHOLDERS = ["Effet : lorsque… (texte de l’effet)", "Action : … (texte de l’action)", "Effet : … (texte de l’effet)", "Action : … OU … (texte de l’action)"];
// Points 234 et 251 : les retours à la ligne posés par « Optimiser la place » (une action par ligne) ne changent pas le texte.
function aPlat(t) { return String(t || "").replace(/\s*\n\s*/g, " ").trim(); }
// Point 711 : le site réécrit un texte où Julien a mis des retours à la ligne : ils sont reportés entre les mêmes mots du nouveau texte.
// Un retour dont tous les mots proches ont disparu n'a plus de place : lui seul est perdu.
function reporterSauts(vieux, neuf) {
  vieux = String(vieux || ""); neuf = String(neuf || ""); if (vieux.indexOf("\n") < 0 || !neuf) return neuf;
  function mots(t) { return t.trim().split(/([^\S\u00a0]+)/); }   // mots aux rangs pairs, blancs aux rangs impairs
  function cle(m) { return m.replace(/[()\u00a0]/g, "").toLowerCase(); }
  var a = mots(vieux), b = mots(neuf), A = [], B = [], i, j, T = [], paire = {};
  for (i = 0; i < a.length; i += 2) A.push(cle(a[i])); for (j = 0; j < b.length; j += 2) B.push(cle(b[j]));
  for (i = A.length; i >= 0; i--) { T[i] = []; for (j = B.length; j >= 0; j--) T[i][j] = i === A.length || j === B.length ? 0 : A[i] === B[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]); }
  for (i = 0, j = 0; i < A.length && j < B.length;) { if (A[i] === B[j]) paire[i++] = j++; else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++; }
  for (i = 1; i < A.length; i++) {
    var blanc = a[2 * i - 1]; if (blanc.indexOf("\n") < 0) continue;
    var ou = paire[i] !== undefined ? paire[i] : paire[i - 1] !== undefined ? paire[i - 1] + 1 : 0;
    // Les deux voisins ont changé (« 1 plante » devient « 3 plantes ») : même rang après le dernier mot commun, ou avant le suivant.
    for (var k = 2; !ou && k <= 4; k++) { if (paire[i - k] !== undefined) ou = paire[i - k] + k; else if (paire[i + k - 1] !== undefined) ou = paire[i + k - 1] - k + 1; }
    if (ou > 0 && ou < B.length) b[2 * ou - 1] = blanc;
  }
  return b.join("");
}
// Texte réécrit par le site, avec les retours tapés à la main s'il y en a.
function avecSauts(l, neuf) {
  if (!l._sautsMain) return neuf;
  var t2 = reporterSauts(l.data, neuf); if (t2.indexOf("\n") < 0) delete l._sautsMain;
  return t2;
}
E.avecSauts = avecSauts;
function isAutoable(t2, kind) {
  if (!t2 || t2.type !== "text") return false;
  if (t2._autoText !== undefined && aPlat(t2.data) === aPlat(t2._autoText)) return true;
  var known = kind === "description" ? knownTexts("description").concat(DESC_PLACEHOLDERS) : knownTexts("effect_action").concat(EFFECT_PLACEHOLDERS);
  return known.indexOf(t2.data) >= 0;
}
// Point 216 : un texte écrit automatiquement d'après les icônes est entre parenthèses (règle officielle).
// Les textes tapés à la main ne sont jamais touchés ; le texte d'ambiance n'en a jamais.
E.paren = function (txt) { txt = String(txt || "").trim(); if (!txt || /^\(.*\)$/.test(txt)) return txt; return "(" + txt + ")"; };
function kindPlat(t2) { return t2.role === "effect" || t2.role === "effect2"; }
function setAuto(t2, txt) { if (!txt || (kindPlat(t2) ? aPlat(t2.data) === aPlat(txt) : t2.data === txt)) return false; t2.data = avecSauts(t2, txt); t2._autoText = txt; return true; }
// Textes d'effet / d'action : un par rangée (les deux actions « OU » partagent un seul texte).
// Textes déjà rangés sous une rangée d'action / d'effet (voir layoutTopRows).
// Marque non enregistrée (propriété non énumérable : absente des sauvegardes).
var TOP_PLACED = {
  has: function (l) { return !!(l && l.__topPlaced); },
  add: function (l) { try { Object.defineProperty(l, "__topPlaced", { value: true, enumerable: false, configurable: true }); } catch (e) { console.warn("[TM]", e); } }
};
function effectTexts() {
  if (!vertical()) return hzPanelTexts();
  var bt = BLUE_TOP[E.templateName()]; if (!bt) return [];
  return ids().map(L).filter(function (l) {
    if (!l || l.type !== "text") return false;
    var g = l.role || guessRole(l);
    // Un texte d'effet déjà nommé reste celui de sa rangée même s'il a débordé sous la zone du haut (modèle changé) :
    // sinon il n'était plus jamais replacé (après PR 43, icônes natives).
    var lim = TOP_PLACED.has(l) && BODY_TOP[E.templateName()] ? Math.max(bt[1], BODY_TOP[E.templateName()]) : bt[1];
    return (g === "effect" || g === "effect2") && l.y >= bt[0] - 20 && l.y <= lim + 40;
  }).sort(function (a, b) { return a.y - b.y; });
}
// Textes d'effet à LIRE (avis, comparaisons) : aussi ceux descendus sous la zone habituelle quand la bande de l'image a bougé.
function textesEffetLus() {
  var l = effectTexts();
  if (vertical()) ids().map(L).forEach(function (t) { if (t && t.type === "text" && (t.role === "effect" || t.role === "effect2") && l.indexOf(t) < 0) l.push(t); });
  return l.sort(function (a, b) { return a.y - b.y; });
}
function orText() { return ids().map(L).filter(function (l) { return l && l.type === "text" && l.role === "or"; })[0] || null; }
// Une phrase par texte d'effet / d'action, dans l'ordre des rangées.
function phrasesRangees(rows) {
  var or = orText(), groups = [];
  rows.forEach(function (rw, i) {
    // Deux actions séparées par « OU » : une seule phrase.
    var lead = rw.left.length && isOrL(rw.left[0]);   // « OU » posé en début de ligne (point 27)
    if (i > 0 && rw.kind === "action" && rows[i - 1].kind === "action" && (lead || (or && or.y > rows[i - 1].a.y && or.y < rw.a.y + rw.a.height))) {
      var g0 = groups[groups.length - 1]; g0.txt = g0.txt && rowText(rw) ? g0.txt + ", OU " + low(rowText(rw).replace(/^Action : /, "")) : g0.txt || rowText(rw); return;
    }
    groups.push({ txt: rowText(rw) });
  });
  return groups;
}
// Point 288 : « Mettre à jour le texte » : seul le texte cliqué est réécrit d'après les icônes actuelles. Sa taille, son cadre et tout
// le reste de la carte (autre texte, icônes, illustration) ne bougent pas. Rend false si aucune icône ne donne de phrase.
// neuf (point 331) : nouveau contenu imposé (une seule phrase a changé) ; le texte garde alors son état, automatique ou non.
E.majTexte = function (id, neuf) {
  var l = L(id), r = roles(), txt = "", d = id === r.description; if (!l || l.type !== "text") return false;
  var auto = !neuf || isAutoable(l, d ? "description" : "effect");
  if (neuf) txt = l._sautsMain ? neuf : neuf.replace(/([^.)\s])[^\S\n]*\n[^\S\n]*/g, "$1 ");   // les lignes sont recoupées ; un retour après une phrase reste
  else if (d) txt = E.paren(E.generateDescription());
  else if (vertical()) { var g = phrasesRangees(topRows())[effectTexts().indexOf(l)]; txt = g && g.txt ? E.paren(g.txt + ".") : ""; }
  else txt = E.hzPhrase(l);
  if (!txt) return false;
  if (l._regle && !neuf) txt = sansParen(txt);   // points 794 et 809 : « Texte de règle », sans parenthèses
  var suivi = !!E.flowLines(l), y = l.y, x = l.x, w = l.width, h = l.height, ls = l.lineSpace;
  var main = !!l._sautsMain; l.data = main && !neuf ? avecSauts(l, txt) : txt; if (auto) { l._autoText = txt; if (d) { l._autoFull = txt; delete l._autoShort; } }
  delete l._fmt; delete l._flow; if (String(l.data).indexOf("\n") < 0 || !main) delete l._sautsMain;   // point 711
  if (l._frame) fitFrame(l, id);
  else if (suivi && d && vertical() && !flowDesc(l, bodyZone(), id)) { l.x = x; l.y = y; l.width = w; l.height = h; l.lineSpace = ls; delete l._flow; }
  return true;
};
E.refreshTexts = function (force) {
  if (!E.quiet && !vertical() && hzFam()) return hzRefresh(force);   // lot B : Prélude et corporation
  if (E.quiet || !vertical() || (magnetOff() && !force)) return false;
  var changed = false, r = roles(), d = r.description ? L(r.description) : null;
  if (d && (force || isAutoable(d, "description"))) {
    var full = E.paren(E.generateDescription()); SHORT = true; var sh = E.paren(E.generateDescription()); SHORT = false;
    if (d._regle) { full = sansParen(full); sh = sansParen(sh); }   // point 794 : « Texte de règle », sans parenthèses
    var was = d._autoFull;
    d._autoShort = sh !== full ? sh : undefined;
    // Point 711 : seuls des retours à la ligne ont été ajoutés à la main : le texte est déjà le bon.
    var bon = d._sautsMain && was === full && aPlat(d.data) === aPlat(d._autoText);
    if (full && !bon && (was !== full || d.data !== d._autoText)) { d.data = avecSauts(d, full); d._autoText = d.data; d._autoFull = full; changed = true; E.autoDescription(r.description, true); }
    else if (full && !was) d._autoFull = full;
    else if (!full && was && aPlat(d.data) === aPlat(d._autoText)) {
      delete d._sautsMain;
      // Plus aucune icône : on revient au texte d'exemple (toujours remplacé automatiquement ensuite).
      d.data = DESC_PLACEHOLDERS[0]; d._autoText = d.data; d._autoFull = undefined; d._autoShort = undefined; changed = true; E.autoDescription(r.description, true);
    }
  }
  var rows = topRows(), texts = effectTexts(), groups = phrasesRangees(rows);
  groups.forEach(function (g, i) {
    var t2 = texts[i]; if (!t2 || !g.txt) return;
    if (force || isAutoable(t2, "effect")) { if (setAuto(t2, t2._regle ? sansParen(g.txt + ".") : E.paren(g.txt + "."))) { changed = true; if (t2.width > 700) { t2.width = TEXT_W; t2.x = 413; } } }
  });
  // Texte d'action / d'effet toujours en 27, icônes et texte réduits ensemble seulement si la place manque (point 10).
  if (changed && rows.length && !E._inTopLayout) { E._inTopLayout = true; try { E.layoutTopRows(); } finally { E._inTopLayout = false; } }
  return changed;
};

// Panneau d'une boîte de production : forme en hauteur / en longueur, retour à la forme automatique.
function prodPanel(id, box) {
  var div = document.createElement("div");
  div.id = "ergo-auto-btns";
  div.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;padding-bottom:9px;border-bottom:1px solid var(--border);";
  function b(txt, title, on, fn) {
    // Point 30 (13 décembre) : boutons sur une ligne lisible (le texte ne se coupe plus lettre par lettre).
    var bt = document.createElement("button"); bt.className = "btn " + (on ? "btn-p" : "btn-g"); bt.style.flex = "1 1 auto"; bt.style.whiteSpace = "nowrap"; bt.innerText = txt; bt.title = title;
    bt.onclick = function (ev) { ev.stopPropagation(); sid(box); fn(); arrangeProd(box); if (box._inReq) arrangeReq(); E.refreshTexts(); fixDescription(); drawProject(); saveToHistory(); prodPanelRefresh(id, box); };
    div.appendChild(bt);
  }
  b("▤ En hauteur", "Baisse et hausse sur deux lignes (standard officiel)", box._lay !== "h", function () { box._lay = "v"; });
  b("▭ En longueur", "Tout sur une seule ligne, pour laisser de la place au texte", box._lay === "h", function () { box._lay = "h"; });
  // Session 6, point 212 : une ligne de plus dans la boîte (la prochaine ressource cliquée y va).
  // Point 30 (13 décembre) : libellé lisible, on l'annule en recliquant, et il dit qu'il attend un clic.
  var armed = box._nextLn !== undefined;
  b(armed ? "✕ Annuler la nouvelle ligne" : "＋ Ajouter une ligne", armed ? "Annuler : la prochaine ressource ne créera pas de nouvelle ligne" : "Ajoute une ligne en bas de la boîte : la prochaine ressource cliquée dans le panneau de gauche s’y place", armed, function () { if (box._nextLn !== undefined) delete box._nextLn; else E.newLine(box); });
  if (armed) {
    var wait = document.createElement("div");
    wait.className = "prod-wait";
    wait.style.cssText = "flex-basis:100%;font-size:12px;font-weight:600;color:#fff;background:rgba(40,170,60,0.35);border:1px dashed #fff;border-radius:6px;padding:5px 8px;";
    wait.textContent = "En attente : clique sur une ressource dans le panneau de gauche, elle ira sur la nouvelle ligne.";
    div.appendChild(wait);
  }
  if (box._manual) b("✨ Réajuster automatiquement", "Revenir à la forme automatique de la boîte", false, function () { box._manual = false; });
  var tip = document.createElement("div");
  tip.style.cssText = "flex-basis:100%;font-size:11px;color:var(--muted);";
  tip.textContent = "Un élément lâché à droite d’un autre va sur la même ligne ; lâché au-dessus ou au-dessous, il va sur une nouvelle ligne. Un badge (ou une tuile) à droite d’une ressource = « par badge ». Le « / » cliqué avec une ressource sélectionnée se place juste après elle.";
  div.appendChild(tip);
  domParams.insertBefore(div, domParams.firstChild);
}
function prodPanelRefresh(id, box) { var o = $("ergo-auto-btns"); if (o) o.remove(); if (selectedLayerId === id) prodPanel(id, box); }

// ============================================================
// PHASE DE TEST DU 9 DÉCEMBRE (validé par Julien) : astérisque intelligent, modes de clic (texte / prérequis),
// mise en page des rangées d'action / d'effet, bouton « Harmoniser ».
// ============================================================
