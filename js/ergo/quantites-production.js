"use strict";
// ============================================================
// QUANTITÉS, BOÎTE DE PRODUCTION INTELLIGENTE, PRÉREQUIS (2026-12-09, validé par Julien)
// Typographie du jeu officiel : de 1 à 3, l'icône est répétée ; à partir de 4, le chiffre puis une seule icône.
// Le M€ garde une seule pièce avec son chiffre dedans. Tout se règle avec la pastille ◀ n ▶, sans taper de texte.
// ============================================================
var _seq = 0;
function nextO() { return Date.now() * 1000 + (++_seq % 1000); }
var SM_MISC = Catalogue.table("qte", ["misc"]);
Object.assign(SM_MISC, Catalogue.table("seul", ["misc"]));   // pastille « Projets standards » : lue comme une icône, sans quantité
var SM_COIN = Catalogue.table("coin", ["resources"]);       // ressources qui peuvent porter un badge en coin (point 117)    // symboles Divers qui se comptent (champ « qte » des fiches)
var SM_CATS = { resources: 1, tiles: 1, globalparameters: 1, tags: 1, parties: 1 };
function canSmart(l) {
  if (!l || l.type !== "block") return false;
  var c = cat(l);
  if (c === "VPs") return !!l._inReq;   // points de victoire dans la case de prérequis (point 15)
  return !!(SM_CATS[c] || (c === "misc" && SM_MISC[src(l)]));
}
function smKind(l) {
  var s = src(l), c = cat(l);
  if (c === "VPs") return "vp";
  if (s === "megacredit") return "mc";
  if (c === "globalparameters") return "gp";
  if (c === "parties" || s === "chairman" || SM_ONE[s]) return "one";
  if (s === "generation") return "gen";
  return "icon";
}
// Éléments sans quantité (pastille « Projets standards »…) : champ « seul » des fiches.
var SM_ONE = Catalogue.table("seul", ["misc", "tiles"]);
// ---------- Signe d'une icône dans une boîte de production (session 4, point 113) ----------
// Chaque icône de la boîte a son propre signe : aucun, « − » ou « + » (_sm.psg), quelle que soit sa ligne.
// Anciens projets et import (sans _sm.psg) : la ligne du haut = baisse (« − »), la ligne du bas = « + » s'il y a des baisses.
function prodSign(l) {
  var sm = l && l._sm; if (!sm) return "";
  if (sm.psg !== undefined) return sm.psg;
  if (sm.row === "neg") return "-";
  var b = boxOf(l);
  return b && members(b).some(function (m) { var o = L(m); return o && o._sm && o._sm.psg === undefined && o._sm.row === "neg"; }) ? "+" : "";
}
function prodNeg(l) { return prodSign(l) === "-"; }
// Ce qui va après le « / » d'une boîte : badges, tuiles (point 115), pastille Génération (point 128).
// Session 6, point 210 : AVANT le « / », seules les 6 ressources du plateau restent dans une boîte de production
// (M€, acier, titane, plante, énergie, chaleur). APRÈS le « / », tout élément y va (carte, NT, animal, badge, tuile…).
function isBoardRes(l) { var c = cat(l); return !!l && (c === "resources" || c === "misc") && !!(typeof PROD_OF !== "undefined" && PROD_OF[src(l)]); }
function autoPer(l) { var c = cat(l); return c === "tags" || c === "tiles" || src(l) === "generation"; }   // ouvre le « / » tout seul
function perItem(l) { return !!l && !isOrL(l) && !isBoardRes(l); }
function rowKey(m) { return m._sm && m._sm.row === "neg" ? "neg" : "pos"; }
function hasSlash(box, row) { return box._slash === row || !!(box._slashLn && box._slashLn.row === row) || members(box).map(L).some(function (m) { return perItem(m) && rowKey(m) === row; }); }
function prodAccepts(box, row, l) {
  // Session 7, point 246 : boîte de production dans la pastille PV = UNE seule ressource (« 1 / 2 [plante] »).
  if (box && box._inVP && l) { var ms = members(box).map(L).filter(function (m) { return m && m !== l; }); return isBoardRes(l) && ms.every(function (m) { return cat(m) === cat(l) && src(m) === src(l); }); }
  return !l || isOrL(l) || isBoardRes(l) || autoPer(l) || hasSlash(box, row); }
function natRatio(l) {
  var s = src(l);
  // Session 6, point 215 : seulement les PARAMÈTRES globaux (le badge Vénus, rond, porte le même nom « venus »).
  if (cat(l) === "globalparameters" && s === "temperature") return 42 / 141;
  // Point 194 : Vénus aux proportions de son image (VENUS_AR) ; anciennes cartes : 220 / 123.
  if (cat(l) === "globalparameters" && s === "venus") return l._venusLarge ? 220 / 123 : VENUS_AR;
  var b = bl(l), o = b && b.obj;
  if (o && o.naturalWidth && o.naturalHeight) return (l._ar = ratioImg(b, o));   // point 311 : partie visible (fiche « vis »)
  // Image pas encore chargée (première utilisation de l'icône) : proportions mémorisées, sinon carrée.
  // Ne jamais les déduire de la taille courante, qu'on vient peut-être de changer (badge étiré, point 2).
  return l._ar || 1;
}
// Une image d'icône finit de charger : les icônes intelligentes qui l'utilisent reprennent leurs vraies proportions.
E.onBlockLoad = function (idx) {
  if (E.quiet) return;
  var hit = false;
  ids().forEach(function (id) {
    var l = L(id); if (!l || l.type !== "block" || l.iNum !== idx || !l._sm) return;
    var o = bl(l).obj; if (!o || !o.naturalWidth) return;
    var r = ratioImg(bl(l), o); if (l._ar === r) return;
    l._ar = r; hit = true; reflow(l);
  });
  if (hit) { followAll(); }
};
function protoW(str, size) { _mctx.font = "normal normal " + Math.round(size) + "px Prototype"; return _mctx.measureText(str).width; }
// Nombre écrit par-dessus une icône (anciens projets, import) : on le reprend comme quantité.
function overlayNumber(l, remove) {
  var found = null;
  ids().forEach(function (id) {
    var t2 = L(id); if (found || !t2 || t2.type !== "text") return;
    var m = String(t2.data || "").trim().match(/^([-−+]?)(\d+)$/); if (!m) return;
    var cx = t2.justify === "center" ? t2.x : t2.justify === "right" ? t2.x - 10 : t2.x + 10;
    if (cx < l.x - 4 || cx > l.x + l.width + 4 || t2.y < l.y || t2.y > l.y + l.height + 8) return;
    found = { id: id, n: Number(m[2]), neg: m[1] === "-" || m[1] === "−" };
  });
  if (found && remove) removeLayer(found.id);
  return found;
}
function ensureSm(l) {
  if (!l || l._sm || !canSmart(l)) return l && l._sm;
  l._sm = { n: 1, g: "", row: "pos", o: nextO() };
  // Proportions de départ (taille du preset), tant que l'image n'est pas chargée.
  if (!l._ar && l.width && l.height) { var o0 = bl(l) && bl(l).obj; l._ar = (o0 && o0.naturalWidth) ? ratioImg(bl(l), o0) : l.width / l.height; }
  if (smKind(l) === "mc") { var ov = overlayNumber(l, true); if (ov) { l._sm.n = Math.max(1, ov.n); l._sm.neg = ov.neg; } }
  return l._sm;
}
function smCount(l) {
  var sm = l._sm; if (!sm) return 1;
  var k = smKind(l);
  if (l._vpOne && sm.g) return 1;   // point 246 : dans la pastille PV, le nombre est écrit hors de la boîte
  if (k === "one" || k === "vp" || k === "gen" || (k === "gp" && l._inReq) || (sm.x && !l._inReq)) return 1;
  return Math.max(1, sm.n | 0);
}
// Découpe d'une icône intelligente pour une hauteur h : [signe] [chiffre] icône(s).
// Session 2 : « + » (point 22), M€ « payable avec » (26), symbole sur l'icône (29, 30), valeurs X (32),
// badges identiques superposés après un « / » (28).
function smImg(putUnder, s) {
  var i = idxOf(putUnder, s); if (i < 0) return null;
  var b = blockList[i]; if (!b.obj && typeof fetchBlock === "function") fetchBlock(i);
  return b.obj && b.obj.complete && b.obj.naturalWidth ? b.obj : null;
}
// Point 297 (18 décembre) : multiplicateurs de 2X à 5X. Les anciennes valeurs restent lues telles quelles.
var MC_X = ["X", "2X", "3X", "4X", "5X", "X+2", "?", "-X"];
// Point 298 : limite « (N MAX) » intégrée à l'icône (_sm.max, champ facultatif) : sur un X, ou sur l'élément compté après
// un « / » (par badge, par Cité, par tuile…). Jamais dans l'encadré de prérequis ni dans la pastille PV.
var MAX_DEF = 5, MAX_MIN = 1, MAX_MAX = 30;
function maxOf(l) { var m = l && l.type === "block" && l._sm && !l._inReq && !l._inVP ? Number(l._sm.max) : 0; return m > 0 ? Math.round(m) : 0; }
// Icône qui suit un « / » (boîte de production, corps, rangée d'action / d'effet) : elle est comptée.
function afterSlash(l) {
  if (!l || l.type !== "block") return false;
  if (boxOf(l)) return perItem(l);
  if (l._sm && l._sm.ov) return true;
  var cy = l.y + (Number(l.height) || 0) / 2;
  return ids().map(L).some(function (b) { return b && b !== l && b.type === "block" && cat(b) === "misc" && src(b) === "bar" && !boxOf(b) && Math.abs(b.y + b.height / 2 - cy) < (Number(l.height) || 60) * 0.6 && b.x + b.width <= l.x + 4 && l.x - (b.x + b.width) < 400; });
}
// Point 735 : « MAX 2 » écrit devant l'icône à la place du « X » (_sm.maxDit, champ facultatif, seulement avec _sm.x = "X" et une limite) : la règle
// est une limite, pas une quantité. Une ancienne version du site montre « X » et la limite en petit.
function maxDit(l) { return !!(l && l._sm && l._sm.maxDit && l._sm.x === "X" && maxOf(l) && smKind(l) === "icon" && !boxOf(l)); }
function maxOk(l) {
  if (!l || l.type !== "block" || !canSmart(l) || l._inReq || l._inVP || !vertical()) return false;
  var k = smKind(l); if (k !== "mc" && k !== "icon") return false;
  return !!(l._sm && l._sm.x && /X/.test(l._sm.x)) || afterSlash(l) || maxOf(l) > 0;
}
// La limite se colle au X : à gauche de l'icône quand elle est du côté coût (à gauche de la flèche), sinon à droite.
function maxOnLeft(l) { var rw = typeof topRowOf === "function" ? topRowOf(l) : null; return !!(rw && rw.left.indexOf(l) >= 0); }
// Signes « − » / « + » : dessinés comme les images officielles (barre de 1/6 de leur largeur), 40 % d'une ressource (point 42).
var SIGN_F = 0.34, SIGN_GAP = 0.10;
// Icône à fond rouge : le signe reste hors du liseré rouge (il dépasse l'icône de `obgSize`, 6 d'office).
function fondRouge(l) { return l && l.obg ? (Number(l.obgSize) || 6) + 4 : 0; }
// Point 787 (1er janvier 2027) : UN seul « − » et UN seul « + » partout (corps, rangées, boîtes de production), avec ou sans chiffre,
// en part du côté d'une ressource : « − » long 0,20, épais 0,08 ; « + » 0,34, épais 0,08 ; écart 0,10 jusqu'à l'icône. Exception
// validée : une boîte de production qui porte un « − » ET un « + » : les deux font 0,34, épais 0,085 (`mixte`). Devant un chiffre,
// le signe se colle au chiffre (SIGNE_COLLE, le reste du vide vient du blanc de la police). Dessin seulement : aucune clé ne change
// dans le RAW ; une carte d'avant est mise à jour à l'ouverture (drawSmart hors boîte, E.signes787 dans les boîtes).
var SIGNE_DIM = { "-": { long: 0.20, epais: 0.08 }, "+": { long: SIGN_F, epais: 0.08 }, mixte: { long: 0.34, epais: 0.085 } }, SIGNE_COLLE = { "-": 0.045, "+": 0.03 };
function signeDim(s, H, mixte) { var d = mixte ? SIGNE_DIM.mixte : SIGNE_DIM[s === "+" ? "+" : "-"]; return { w: H * d.long, t: H * d.epais }; }
// Point 165 (15 décembre) : le signe a une taille NATIVE unique, celle des cartes officielles (12 px pour une ressource
// de 30 px) : 40 % d'une ressource à 100 %, quelle que soit l'icône qu'il précède (oxygène, tuile, carte…). Il suit
// seulement l'agrandissement ou la réduction de son icône par rapport à la taille native de celle-ci.
// Point 767 : proportions du « − » collé à un chiffre, en part de la hauteur du chiffre (mesurées sur la carte officielle X81).
// CHIFFRE_HAUT = hauteur d'un chiffre de la police Prototype pour une taille de police de 1 ; l'écart tient compte du blanc
// que la police laisse à gauche du chiffre.
var MOINS_COURT = { long: 0.40, ecart: 0.13 - 0.04, epais: 0.17 }, CHIFFRE_HAUT = 0.72;   // 0,04 = blanc de la police à gauche du chiffre
function signeCourt(l, k) {
  var sm = l && l._sm; if (!sm || (k !== "icon" && k !== "gp") || l._inReq || l._inVP || sm.g) return false;
  if (sm.x) return !maxDit(l);
  return affChiffre(l, smCount(l));
}
function signRef(l, h) {
  var o = null;
  try { o = typeof officialSize === "function" && l && l.type === "block" ? officialSize(l) : null; } catch (e) { o = null; }
  if (!o || !o.h) return h;
  return BODY_H * h / o.h;
}
// Point 654 (28 décembre 2026) : océan, oxygène, température et Vénus : le chiffre a la taille de celui du NT (les quatre paramètres
// globaux ont la même police), au lieu de suivre leur icône, bien plus haute. Comme le signe, il suit l'agrandissement ou la réduction
// de l'icône par rapport à sa taille native. Pas dans une boîte de production, l'encadré de prérequis ni la pastille PV.
function paramGlobal(l) { return !!(l && l.type === "block" && l._sm && !l._sm.g && !l._inReq && !l._inVP && (cat(l) === "globalparameters" || (cat(l) === "tiles" && src(l) === "ocean"))); }
function chiffreRef(l, h) {
  var o = paramGlobal(l) && typeof officialSize === "function" ? officialSize(l) : null;
  if (!o || !o.h) return src(l) === "card" ? h * 0.8 : h;
  return officialSize0({ type: "block", iNum: idxOf("resources", "TR") }).h * ICON_K * h / o.h;
}
// Points 1 et 8 (13 décembre) : boîte serrée autour des icônes (marge 20 % d'une icône sur les côtés, 27 % en haut et
// en bas) ; une tuile hexagonale y fait la hauteur de la boîte, soit 1,54 × une ressource (cartes officielles).
var PROD_PADX = 0.2, PROD_PADY = 0.27, PROD_TILE_F = 1 + 2 * PROD_PADY;
// Point 16 (13 décembre) : une tuile hexagonale dans la boîte ne touche plus le cadre : 1,15 × une ressource,
// il reste une marge marron en haut et en bas (photo de Julien).
var PROD_TILE_IN = 1.15;
// Points 304 et 305 (24 décembre 2026) : marges du haut et du bas resserrées (15 % d'une icône au lieu de 27 %, soit 9 px de moins).
// Champ facultatif `_pm` sur la boîte : absent = boîte d'avant, marges d'origine ; {} = marges automatiques resserrées (boîtes créées
// depuis, bouton « Par défaut ») ; { h, b, c } = vide en px (haut, bas, côtés) réglé à la main entre le bord de la boîte et ce
// qu'elle contient de plus proche, fond rouge « autre joueur » compris : 0 au minimum, donc rien ne dépasse jamais.
var PROD_PADY_SERRE = 0.15, PROD_VIDE_MIN = 2, PROD_MARGE_MAX = 60, PROD_H_MIN = 30, PROD_H_MAX = 120;
function drawSign(ctx, s, x, cy, w, ep) {
  var t = ep || Math.max(2, w / 6);
  ctx.save(); ctx.fillStyle = "#000000";
  ctx.fillRect(x, cy - t / 2, w, t);
  if (s === "+") ctx.fillRect(x + w / 2 - t / 2, cy - w / 2, t, w);
  ctx.restore();
}
// Point 289 : dans une boîte de production posée dans la pastille PV (« 1 / N [production de M€] »), ◀ n ▶ ne règle que le
// N écrit à gauche de la boîte : la pièce reste à 1 (une unité de production).
// Point 279 (23 décembre) : « − » écrit DANS la pièce M€ (−1, −2…), comme les cartes officielles de réduction de coût. Champ
// facultatif _sm.negIn, toujours AVEC _sm.neg : tout ce qui lit le signe (textes automatiques, équilibrage, avis) traite donc
// « −1 » dans la pièce et « − » devant la pièce exactement de la même façon ; seul le dessin change. (Le signe dessiné est « – » : la police Prototype n'a pas de « − ».)
// Point 626 (27 décembre 2026) : aussi dans une boîte de production, au choix (bouton « −1 »). Le signe y reste _sm.psg = "-", lu partout
// comme avant ; _sm.negIn dit seulement où il est dessiné. Sans negIn : « − » devant la pièce, comme avant.
function mcNegIn(l) {
  var sm = l && l._sm; if (!sm || !sm.negIn || sm.x || l._inReq || l._inVP || smKind(l) !== "mc") return false;
  return sm.g ? mcBoite(l) && prodSign(l) === "-" : !!sm.neg;
}
// Boîte de production : écrit la baisse dans la pièce, ou remet le « − » devant.
E.mcBoiteNegIn = function (id) {
  var l = L(id); if (!mcBoite(l)) return false;
  if (mcNegIn(l)) delete l._sm.negIn; else { l._sm.psg = "-"; l._sm.negIn = true; }
  reflow(l); E.refreshTexts(); fixDescription(); drawProject(); saveToHistory(); return true;
};
// Seulement une pièce du corps de carte ou d'une rangée action / effet (dans une boîte de production : mcBoite).
function mcNegInOk(l) { return !!l && smKind(l) === "mc" && !l._inReq && !l._inVP && !boxOf(l); }
E.mcNegIn = mcNegIn;
// Écrit la valeur de la pièce en négatif (lecture d'une carte dont la pièce porte « −1 »).
E.mcMettreNegIn = function (id) {
  var l = L(id); if (!mcNegInOk(l)) return false;
  ensureSm(l); delete l._sm.x; l._sm.neg = true; l._sm.negIn = true; delete l._sm.pos;
  reflow(l); if (topRowOf(l)) E.layoutTopRows();
  E.refreshTexts(); fixDescription(); drawProject(); saveToHistory(); return true;
};
// Point 652 (28 décembre 2026) : M€ PERDUS demandés en prérequis (« −3 » écrit dans la pièce). Champ facultatif _sm.perdu, lu seulement dans
// l'encadré de prérequis ; absent = M€ à avoir, comme avant.
function mcPerdu(l) { return !!(l && l._sm && l._sm.perdu && l._inReq && smKind(l) === "mc" && !boxOf(l)); }
// Point 694 (29 décembre 2026) : pièce M€ à 0. « 0 » = _sm.x = "0", déjà compris par l'encadré de prérequis et les anciens projets.
function mcZero(l) { return !!(l && l._sm && l._sm.x === "0" && smKind(l) === "mc"); }
// Pièces où ◀ ▶ passe par 0 : corps, rangées, encadré de prérequis, boîte de production (pas le « 1 » d'une pastille PV ; une boîte de
// production demandée en prérequis garde sa suite 2, 1, 0, X : une production demandée n'est jamais négative sous 0).
function mcSuite(l) { var b = l && boxOf(l); return !!l && l.type === "block" && smKind(l) === "mc" && !l._inVP && !l._vpOne && !(b && (b._inReq || b._inVP)) && !(l._sm && l._sm.x && l._sm.x !== "0"); }
function mcValeur(l) { var n = Math.max(1, (l._sm && l._sm.n) || 1), b = boxOf(l); return mcZero(l) ? 0 : (b ? prodSign(l) === "-" : l._inReq ? mcPerdu(l) : !!l._sm.neg) ? -n : n; }
// Écrit v (… 2, 1, 0, −1, −2…) dans la pièce. Sous 0 : signe devant la pièce dans une boîte (point 279), « M€ perdus » dans l'encadré (652).
function mcEcrire(l, v) {
  var sm = l._sm, b = boxOf(l), avant = mcValeur(l);
  sm.n = Math.min(99, Math.max(1, Math.abs(v)));
  if (v) delete sm.x; else sm.x = "0";
  if (b) {
    if (v >= 0) delete sm.negIn;
    if (v < 0) sm.psg = "-";
    else if (avant < 0 || !v) sm.psg = v && members(b).map(L).some(function (m) { return m !== l && /[+-]/.test(prodSign(m)); }) ? "+" : "";
    reflow(l);
  } else if (l._inReq) { if (v < 0) sm.perdu = true; else delete sm.perdu; arrangeReq(); }
  else {
    if (v < 0) { if (!sm.neg) sm.negIn = true; sm.neg = true; delete sm.pos; } else { sm.neg = false; delete sm.negIn; if (!v) delete sm.pos; }
    reflow(l); if (topRowOf(l)) E.layoutTopRows();
  }
}
function mcLabel(l) { var sm = l._sm || {}; return sm.x ? sm.x : l._vpOne ? "1" : (mcNegIn(l) || mcPerdu(l) ? "–" : "") + String(Math.max(1, sm.n | 0)); }
// Petits symboles posés sur une icône : en haut à droite (badge, carte bleue…), coût minimal en haut à gauche.
// Session 2, point 59 : place officielle du symbole (jeu en ligne, cards_v2.less .card-icon : 20×20 px, right −9 px,
// top −8 px) : tuile de 40 px -> taille 0,5 L, gauche 0,725 L, haut −0,2 L ; carte de 30 px -> 0,67 L, 0,63 L, −0,27 L.
// Point 43 : jusqu'à deux symboles (le second à gauche du premier, avec un petit « / » s'ils sont reliés par « ou »).
// Point 52 : coût « ou moins » = petit « ≤ » noir collé à gauche du petit M€.
// Session 2, point 65 : le badge Événement est toujours le premier symbole (à gauche), quel que soit l'ordre des clics.
// Session 2, point 80 : deux tuiles côte à côte dans une rangée d'effet se collent d'office (« aimant ») = adjacence ;
// le bouton ⬡⬡ peut forcer ou défaire le lien (adj true / false).
function adjOn(a, b, top) {
  if (!a || !b || a.type !== "block" || b.type !== "block" || cat(a) !== "tiles" || cat(b) !== "tiles") return false;
  var v = b._sm ? b._sm.adj : undefined;
  if (v === true) return true; if (v === false) return false;
  return !!top && !magnetOff() && src(a) !== "trade" && src(b) !== "trade";
}
function subList(l) { var sm = l._sm || {}, a = [sm.sub, sm.sub2].filter(Boolean); if (a.length > 1 && a[1] === "event") a.reverse(); return a; }
// Point 677 (28 décembre 2026) : bandeau « FREE » (carte acquise sans la payer) en bas à droite de l'icône Carte, sous le badge éventuel.
// Champ facultatif _sm.free, lu seulement sur l'icône Carte du corps ou d'une rangée action / effet ; absent = carte normale.
function freeOk(l) { return !!l && l.type === "block" && cardInHand(l) && !l._inReq && !l._inVP && !boxOf(l); }
function carteFree(l) { return !!(l && l._sm && l._sm.free && freeOk(l)); }
function drawFree(ctx, x, y, w, h) {
  var t = Math.max(1, h * 0.055), c = h * 0.24;
  function octo(m) {
    var a = x + m, b = y + m, e = x + w - m, f = y + h - m, k = c - m * 0.4;
    ctx.beginPath(); ctx.moveTo(a + k, b); ctx.lineTo(e - k, b); ctx.lineTo(e, b + k); ctx.lineTo(e, f - k); ctx.lineTo(e - k, f); ctx.lineTo(a + k, f); ctx.lineTo(a, f - k); ctx.lineTo(a, b + k); ctx.closePath();
  }
  ctx.save(); ctx.lineJoin = "round";
  octo(0); ctx.fillStyle = "#4a2a10"; ctx.fill();
  var g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, "#ffd21f"); g.addColorStop(0.5, "#fbb018"); g.addColorStop(1, "#ee8a12");
  octo(t); ctx.fillStyle = g; ctx.fill();
  g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, "#ffe81a"); g.addColorStop(1, "#fdb913");
  ctx.fillStyle = g; ctx.fillRect(x + w * 0.09, y + h * 0.22, w * 0.82, h * 0.56);
  // Les deux petites encoches de la plaque, en haut et en bas, comme sur la pièce M€.
  ctx.lineWidth = Math.max(1, h * 0.035); ctx.strokeStyle = "#fff6a0";
  ctx.beginPath(); ctx.moveTo(x + w * 0.3, y + t * 1.4); ctx.lineTo(x + w * 0.34, y + h * 0.16); ctx.lineTo(x + w * 0.66, y + h * 0.16); ctx.lineTo(x + w * 0.7, y + t * 1.4); ctx.stroke();
  ctx.strokeStyle = "#a8480c";
  ctx.beginPath(); ctx.moveTo(x + w * 0.3, y + h - t * 1.4); ctx.lineTo(x + w * 0.34, y + h * 0.84); ctx.lineTo(x + w * 0.66, y + h * 0.84); ctx.lineTo(x + w * 0.7, y + h - t * 1.4); ctx.stroke();
  var fs = h * 0.6; while (fs > 5 && protoW("FREE", fs) > w * 0.82) fs -= 0.5;
  ctx.font = "normal normal " + Math.round(fs) + "px Prototype"; ctx.fillStyle = "#000000"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("FREE", x + w / 2, y + h / 2 + fs * 0.06);
  ctx.restore();
}
function subParts(l, x, iw, h) {
  var sm = l._sm || {}, out = [], isT = cat(l) === "tiles";
  if (carteFree(l)) { var fw = iw * 0.76, fh = fw * 0.74; out.push({ k: "free", x: x + iw * 0.55, w: fw, y: h * 1.06 - fh, h: fh }); }
  // Session 8, point 250 : le rond de la « Ressource standard » dépasse à droite ; la rangée lui garde sa place.
  if (src(l) === "wild_standard") out.push({ k: "pad", x: x + iw, w: iw * WILD_STD_K * 0.9 });
  if (sm.cost && src(l) === "card") {
    var cs = iw * 0.52, cx0 = x - cs * 0.22;
    if (sm.costLe) { var lw = cs * 0.42; out.push({ k: "le", x: cx0 - lw - cs * 0.06, w: lw, y: -cs * 0.18, h: cs }); }
    out.push({ k: "coin", s: String(sm.cost), x: cx0, w: cs, y: -cs * 0.18, h: cs });
  }
  var subs = subList(l);
  // Session 4, point 122 : « carte avec un prérequis » = encadré en diagonale jaune / rouge, 70 % de la largeur de la carte, en haut à droite.
  if (subs.length === 1 && subs[0] === "req" && src(l) === "card") {
    var rw0 = iw * 0.7; out.push({ k: "sub", sub: "req", x: x + iw * 0.44, w: rw0, y: -iw * 0.08, h: rw0 * 203 / 500 });
    return out;
  }
  // Session 4, point 117 : badge en coin d'une ressource de carte (flotteur Jovien, animal Vénus…), petit, en haut à droite.
  var isR = cat(l) === "resources" && src(l) !== "card";
  if (subs.length && isR) {
    var rs = iw * 0.5; out.push({ k: "sub", sub: subs[0], x: x + iw * 0.7, w: rs, y: -iw * 0.2, h: rs });
    return out;
  }
  if (subs.length) {
    // Session 2, point 74 : sur une tuile, position mesurée sur le modèle de Julien (tests/lot6/badge-espace-reference.png) :
    // 45 % de la largeur, posé sur le coin haut droit de l'hexagone, sans dépasser au-dessus.
    var ss = iw * (isT ? 0.45 : 0.67), sx = x + iw * (isT ? 0.77 : 0.63), sy = -iw * (isT ? 0.02 : 0.27);
    out.push({ k: "sub", sub: subs[0], x: sx, w: ss, y: sy, h: ss });
    if (subs[1]) {
      // Le second symbole se lit après le premier, à sa droite (il ne cache jamais le petit M€ du coût).
      var sl = sm.subOr ? ss * 0.32 : 0, x2 = sx + ss * 0.96 + sl;
      if (sl) out.push({ k: "subslash", x: sx + ss * 0.96, w: sl, y: sy, h: ss });
      out.push({ k: "sub", sub: subs[1], x: x2, w: ss, y: sy, h: ss });
    }
  }
  return out;
}
// Pastille « Génération » (session 4, points 126 et 128) : dessinée par le site, avec son texte.
// Dans l'encadré de prérequis : « Gen N », hauteur = celle de l'encadré, même longueur en minimum et en maximum.
function genValue(l) { ensureSm(l); if (l._sm.v === undefined) l._sm.v = l._inReq ? 2 : 0; if (l._inReq && l._sm.v < 1) l._sm.v = 1; return l._sm.v; }
function genLabel(l) { var v = genValue(l); return l._inReq ? "Gen " + v : v ? "Génération " + v : "Génération"; }
// Point 195 : dans l'encadré, la pastille s'élargit (2,09 → 2,3) pour que « Gen 10 » tienne à la taille unique des prérequis.
function genWidth(l, h) { return l._inReq ? h * 2.3 : Math.max(h * 1.6, protoW(genLabel(l), h * 0.5) + h * 0.7); }
function drawGenPill(ctx, x, y, w, h, label, fsF) {
  function rr(x0, y0, w0, h0, r) {
    ctx.beginPath(); ctx.moveTo(x0 + r, y0); ctx.lineTo(x0 + w0 - r, y0); ctx.arcTo(x0 + w0, y0, x0 + w0, y0 + r, r); ctx.lineTo(x0 + w0, y0 + h0 - r);
    ctx.arcTo(x0 + w0, y0 + h0, x0 + w0 - r, y0 + h0, r); ctx.lineTo(x0 + r, y0 + h0); ctx.arcTo(x0, y0 + h0, x0, y0 + h0 - r, r); ctx.lineTo(x0, y0 + r); ctx.arcTo(x0, y0, x0 + r, y0, r); ctx.closePath();
  }
  ctx.save();
  rr(x, y, w, h, h * 0.3); ctx.fillStyle = "#000000"; ctx.fill();
  var b = Math.max(1, h * 0.035), g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, "#ffeb14"); g.addColorStop(0.12, "#ffeb14"); g.addColorStop(0.13, "#fbb018"); g.addColorStop(0.7, "#fbb018"); g.addColorStop(1, "#ce5622");
  rr(x + b, y + b, w - 2 * b, h - 2 * b, h * 0.28); ctx.fillStyle = g; ctx.fill();
  rr(x + w * 0.05, y + h * 0.15, w * 0.9, h * 0.7, h * 0.22); ctx.fillStyle = "#fbb018"; ctx.fill();
  var fs = h * (fsF || 0.52); while (fs > 6 && protoW(label, fs) > w * 0.84) fs--;
  ctx.font = "normal normal " + Math.round(fs) + "px Prototype"; ctx.fillStyle = "#000000"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(label, x + w / 2, y + h / 2 + fs * 0.06);
  ctx.restore();
}
function smParts(l, h) {
  var P = vertOn(l) ? smPartsVert(l, h) : smParts0(l, h), mx = maxOf(l);
  if (!mx || maxDit(l)) return P;
  // Point 304 (18 décembre) : « MAX 5 » en petit EXPOSANT, en haut à droite de l'icône comptée (badge, ressource, tuile…),
  // et plus au milieu de la ligne : on comprend que le plafond porte sur l'élément compté, pas sur le gain total.
  // (Point 298 : « (5 MAX) » à côté de l'icône, au milieu de la ligne.) Même donnée _sm.max, rien ne change dans le RAW.
  var lab = "MAX " + mx, fs = (src(l) === "card" ? h * 0.8 : h) * 0.3, lw = protoW(lab, fs), g = h * 0.03;
  P.parts.push({ k: "txt", s: lab, x: P.w + g, w: lw, size: fs, ty: fs * 0.55, max: true });
  P.w += lw + g;
  return P;
}
// Point 217 : une seule icône (dessinée comme d'habitude, à la taille d'une icône), recopiée de haut en bas.
function smPartsVert(l, h) {
  var n = smCount(l), k = vertK(l), hi = h / k, sm = l._sm, n0 = sm.n, P1;
  sm.n = 1; try { P1 = smParts0(l, hi); } finally { sm.n = n0; }
  var parts = [], dy0 = (h - hi) / 2;   // smParts0 place ses éléments autour du milieu de sa hauteur (hi) : on le recentre
  for (var i = 0; i < n; i++) {
    var dy = i * hi * (1 + VERT_GAP);
    P1.parts.forEach(function (p) {
      if (p.k === "sgn") { if (i === 0) parts.push(p); return; }   // le signe, une fois, au milieu de la pile
      var q = {}; Object.keys(p).forEach(function (kk) { q[kk] = p[kk]; });
      if (p.k === "img") { q.y = dy; q.h = hi; }
      else if (p.y !== undefined) q.y = p.y + dy;
      else if (p.ty !== undefined) q.ty = p.ty + dy;
      else q.ty = dy + hi / 2;
      parts.push(q);
    });
  }
  return { w: P1.w, parts: parts, vert: true };
}
function smParts0(l, h) {
  var sm = l._sm || { n: 1 }, k = smKind(l), iw = h * natRatio(l), gap = h * 0.12, parts = [], x = 0;
  if (k === "gen") { var gw = genWidth(l, h); return { w: gw, parts: [{ k: "gen", s: genLabel(l), x: 0, w: gw, inReq: !!l._inReq }] }; }
  // « ± N » (session 4, point 112) : le symbole puis le chiffre.
  if (src(l) === "plus_minus") {
    var pn = String(Math.max(1, sm.n | 0)), ps0 = h * 0.7, pw0 = protoW(pn, ps0);
    parts.push({ k: "img", x: 0, w: iw }); parts.push({ k: "txt", s: pn, x: iw + gap * 0.5, w: pw0, size: ps0 });
    return { w: iw + gap * 0.5 + pw0, parts: parts };
  }
  var neg = !!(sm.neg && !sm.g && !l._inReq), pos = !!(sm.pos && !sm.neg && !sm.g && !l._inReq);
  if (k === "mc") {
    if (neg && mcNegIn(l)) neg = false;   // point 279 : le signe est écrit dans la pièce, rien devant
    // Signes « − » / « + » officiels (minus.png 12×8, plus.png 12×12 pour une ressource de 30 : 40 % de sa hauteur),
    // posés devant la pièce, jamais dans la pièce (session 2, points 42 et 51).
    if (pos || neg) { var sr0 = signRef(l, h), d0 = signeDim(neg ? "-" : "+", sr0); parts.push({ k: "sgn", s: neg ? "-" : "+", x: 0, w: d0.w, t: d0.t }); x = d0.w + Math.max(sr0 * SIGN_GAP, fondRouge(l)); }
    parts.push({ k: "img", x: x, w: iw });
    parts.push({ k: "in", s: mcLabel(l), x: x, w: iw });
    x += iw;
    // « payable avec » : petites icônes acier / titane entre parenthèses, en haut à droite de la pièce (Icy Impactors).
    if (sm.pay && !l._inReq) {
      var ps = h * 0.36, py = -h * 0.04, list = sm.pay === "both" ? ["steel", "titanium"] : [sm.pay], fs = ps * 1.15;
      var ow = protoW("(", fs), cw = protoW(")", fs);
      x -= h * 0.04;
      parts.push({ k: "txt", s: "(", x: x, w: ow, size: fs, ty: py + ps / 2 }); x += ow;
      list.forEach(function (r, i) { if (i) x += ps * 0.08; parts.push({ k: "res", src: r, x: x, w: ps, y: py, h: ps }); x += ps; });
      parts.push({ k: "txt", s: ")", x: x, w: cw, size: fs, ty: py + ps / 2 }); x += cw;
    }
    return { w: x, parts: parts };
  }
  if (k === "vp") {   // pastille PV avec son nombre dedans (négatif possible)
    parts.push({ k: "img", x: 0, w: iw });
    parts.push({ k: "in", s: vpLabel(l), x: 0, w: iw, vp: true });
    return { w: iw, parts: parts };
  }
  // Point 767 (31 décembre 2026) : un « − » collé à un chiffre (« −3 [plante] ») est court, épais et tout près du chiffre, comme sur
  // les cartes officielles (X81) : trait long de 40 % de la hauteur du chiffre, épais de 17 %, à 13 % du chiffre. Dessin seulement :
  // rien ne change dans le RAW, la largeur du calque est recalculée à l'ouverture (centre conservé, voir drawSmart). Le « − » seul
  // devant une icône, le « + », la pièce M€ et les boîtes de production gardent le grand signe.
  if (neg && signeCourt(l, k)) {
    var hc = chiffreRef(l, h) * 0.7 * CHIFFRE_HAUT;
    parts.push({ k: "sgn", s: "-", x: 0, w: hc * MOINS_COURT.long, t: hc * MOINS_COURT.epais }); x += hc * (MOINS_COURT.long + MOINS_COURT.ecart);
  } else if (neg || pos) {   // point 787 : même signe avec ou sans chiffre ; le « + » se colle à son chiffre
    var sr1 = signRef(l, h), d1 = signeDim(neg ? "-" : "+", sr1);
    parts.push({ k: "sgn", s: neg ? "-" : "+", x: 0, w: d1.w, t: d1.t }); x += d1.w + (pos && signeCourt(l, k) ? sr1 * SIGNE_COLLE["+"] : Math.max(sr1 * SIGN_GAP, signeCourt(l, k) ? 0 : fondRouge(l)));
  }
  if (l._inReq && cat(l) === "tags") gap = h * 0.085;   // point 578 : badges répétés du prérequis presque collés, comme sur les cartes officielles
  if (l.obg) gap += 2 * (Number(l.obgSize) || 6);   // fonds rouges « autre joueur » côte à côte sans se toucher
  var n = smCount(l);
  // Session 8, point 253 : NT comparé aux autres joueurs, dans l'encadré de prérequis :
  // [écart « +N » / « −N »] NT [pictogramme : joueur et flèche ▲ (plus fort) / ▼ (plus faible), ou deux joueurs (chaque autre)].
  if (l._inReq && src(l) === "TR" && sm.trRef) {
    var rb0 = reqBoxLayer(), mx0 = !!(rb0 && src(rb0) === "max_big"), r0 = sm.trRef;
    if (r0 !== "top" && r0 !== "bottom") {
      var lab0 = (r0 === "gapBottom" || !mx0 ? "+" : "−") + Math.max(1, sm.n | 0), ds0 = reqFs(), dw0 = protoW(lab0, ds0);
      parts.push({ k: "txt", s: lab0, x: x, w: dw0, size: ds0 }); x += dw0 + gap * 0.7;
    }
    parts.push({ k: "img", x: x, w: iw }); x += iw + gap * 0.5;
    var pw0 = h * (r0 === "each" ? 0.9 : 0.72);
    parts.push({ k: "trref", s: r0 === "gapTop" ? "top" : r0 === "gapBottom" ? "bottom" : r0, x: x, w: pw0 }); x += pw0;
    return { w: x, parts: parts };
  }
  // Valeur X (2X, X+2…) sur n'importe quelle icône : « X » puis une seule icône, comme un chiffre (session 2, point 44).
  if (sm.x && !l._inReq && k === "icon") {
    var xt = maxDit(l) ? "MAX " + maxOf(l) : sm.x.replace("-", "−"), xs0 = chiffreRef(l, h) * (maxDit(l) ? 0.5 : 0.7), xw = protoW(xt, xs0);
    parts.push({ k: "txt", s: xt, x: x, w: xw, size: xs0 }); x += xw + gap * 0.7;
    parts.push({ k: "img", x: x, w: iw }); parts = parts.concat(subParts(l, x, iw, h)); x += iw;
  } else if (affChiffre(l, n)) {
    // Point 159 (14 décembre) : des CARTES EN MAIN après le « / » s'écrivent toujours « 3 [carte] » (chiffre + UNE carte),
    // jamais 3 mini-cartes illisibles. Badges et ressources gardent leurs icônes répétées de 1 à 3.
    // Cartes officielles : hauteur du chiffre = 50 % de la hauteur d'une icône carrée (police 0,7 × icône) ;
    // la carte piochée est plus haute qu'une icône carrée, on ne compte que 80 % de sa hauteur.
    // Dans une case de prérequis : 45 % de la hauteur intérieure de la case (même taille que « max », « 5% »…).
    // Point 195 : dans l'encadré, le chiffre a la taille unique des prérequis (56 % de la hauteur de l'encadré, voir reqFs),
    // quelle que soit l'icône (badge Terre, NT, tuile…), comme « 5% », « max » ou « Gen N ».
    var ds = l._inReq ? reqFs() : chiffreRef(l, h) * 0.7, dw = protoW(String(n), ds);
    // Session 7, point 246 : dans la pastille PV, le N de « 1/N », un peu plus petit que le « 1 ».
    // Point 3 (13 décembre) : chiffre noir simple, sans contour jaune (comme le coût en M€).
    if (l._inVP) { ds = (src(l) === "card" ? h * 0.8 : h) * 1.15; dw = protoW(String(n), ds) + ds * 0.16; parts.push({ k: "txt", s: String(n), x: x + ds * 0.08, w: dw, size: ds, vpd: true }); x += dw + gap * 0.5; }
    else { parts.push({ k: "txt", s: String(n), x: x, w: dw, size: ds }); x += dw + gap * 0.7; }
    parts.push({ k: "img", x: x, w: iw }); parts = parts.concat(subParts(l, x, iw, h)); x += iw;
  } else {
    // Après un « / » : badges / ressources identiques superposés, chacun décalé des 2/3 de sa largeur (Solar Probe, points 28 et 48).
    var step = sm.ov && n > 1 && !l.obg ? -iw / 3 : gap;
    // Session 6, point 187 : avec un badge en coin, les icônes s'écartent juste assez pour que le badge ne morde pas la voisine.
    if (n > 1 && step > 0 && (subList(l).length || sm.cost || carteFree(l) || src(l) === "wild_standard")) {
      var ovh = 0; subParts(l, 0, iw, h).forEach(function (p0) { if (p0.k === "sub" || p0.k === "free" || p0.k === "subslash" || p0.k === "pad") ovh = Math.max(ovh, p0.x + p0.w - iw); });
      if (ovh > 0) step = Math.max(step, ovh + gap * 0.5);
    }
    for (var i = 0; i < n; i++) { if (i) x += step; parts.push({ k: "img", x: x, w: iw }); parts = parts.concat(subParts(l, x, iw, h)); x += iw; }
  }
  // Session 2, point 79 : « X » dans une tuile vide = une tuile qui vous appartient (convention fan).
  if (sm.own && src(l) === "empty") {
    var ip = parts.filter(function (p0) { return p0.k === "img"; })[0];
    if (ip) { var xf = h * 0.55, xw1 = protoW("X", xf); parts.push({ k: "txt", s: "X", x: ip.x + (ip.w - xw1) / 2, w: xw1, size: xf }); }
  }
  // Le symbole officiel dépasse à droite de l'icône : la rangée lui garde sa place.
  var mr = x; parts.forEach(function (p) { if (p.k === "sub" || p.k === "free" || p.k === "pad") mr = Math.max(mr, p.x + p.w); });
  return { w: mr, parts: parts };
}
// Point 195 (habillage 15) : affichage d'une quantité forcé par icône (_sm.aff, champ FACULTATIF du RAW) :
// absent = Automatique (règle officielle ci-dessous), "chiffre" = « 3 » + une seule icône, "icones" = N icônes répétées.
// Aussi dans l'encadré de prérequis depuis le 24 décembre 2026 (« max 3 » + une tuile Océan) ; jamais dans la pastille PV.
// Vénus, température et oxygène aussi, hors prérequis (27 décembre 2026, demande de Julien : « 3 [Vénus] » comme sur la carte d'origine).
function affOk(l) { var s = src(l); return !!(l && l.type === "block" && l._sm && (smKind(l) === "icon" || (smKind(l) === "gp" && !l._inReq)) && !l._inVP && !l._vpOne && !l._sm.x && !(s === "TR" && l._inReq && l._sm.trRef) && s !== "plus_minus" && s !== "wild_standard"); }
// Point 648 (28 décembre 2026) : NT aussi, « 3 [NT] » : le chiffre à côté du logo, comme sur les cartes officielles (n° 165, P57). L'ancien
// champ _sm.chiffre (point 130 : chiffre écrit SUR le logo) reste lu dans les cartes enregistrées : il vaut maintenant « En chiffre ».
function ntChiffre(l) { return !!(l && l._sm && l._sm.chiffre && src(l) === "TR" && !l._inReq); }
function affMode(l) { var a = l && l._sm && (l._sm.aff || (ntChiffre(l) ? "chiffre" : "")); return affOk(l) && (a === "chiffre" || a === "icones") ? a : ""; }
function affChiffre(l, n) {
  var sm = l._sm || {}, a = affMode(l);
  if (a && (n > 1 || (a === "chiffre" && l._inReq))) return a === "chiffre";   // point 653 : « max 1 [Science] » dans l'encadré de prérequis
  // 27 décembre : ressource de carte demandée en prérequis (« 3 flotteurs ») : toujours le chiffre et une seule icône, comme sur les
  // cartes officielles ; les badges restent répétés jusqu'à 3 (point 578).
  return n >= 4 || (l._inVP && n > 1) || (n > 1 && sm.ov && cardInHand(l)) || (n > 1 && !!l._inReq && !!CARD_RES[src(l)] && cat(l) === "resources");
}
// Point 217 (habillage 18) : icônes répétées l'une AU-DESSUS de l'autre (« Vertical ») au lieu de côte à côte.
// Champ FACULTATIF du RAW `_sm.vert` (absent = horizontal, comme avant). Le calque devient plus haut : chaque icône garde
// sa taille ; `_sm.vk` retient le coefficient de hauteur appliqué (n icônes + écarts), pour revenir en arrière sans dériver.
var VERT_GAP = 0.15;
function vertOk(l) { return affOk(l) && smKind(l) === "icon" && !l._inReq && !boxOf(l) && smCount(l) > 1 && !affChiffre(l, smCount(l)) && !(l._sm && l._sm.ov); }
function vertOn(l) { return !!(l && l._sm && l._sm.vert && vertOk(l)); }
function vertK(l) { if (!vertOn(l)) return 1; var n = smCount(l); return n + (n - 1) * VERT_GAP; }
// Remet la hauteur du calque d'accord avec le nombre d'icônes empilées (centre gardé).
function vertSync(l) {
  if (!l || l.type !== "block" || !l._sm) return;
  var k = vertK(l), k0 = Number(l._sm.vk) || 1; if (Math.abs(k - k0) < 1e-6) return;
  var cy = l.y + (Number(l.height) || 0) / 2;
  l.height = Math.max(4, Math.round((Number(l.height) || 0) / k0 * k)); l.y = Math.round(cy - l.height / 2);
  if (k > 1) l._sm.vk = Math.round(k * 1000) / 1000; else delete l._sm.vk;
}
// Taille d'une icône (hauteur d'UNE icône) donnée par la mise en page : le calque empilé prend n fois cette hauteur.
function vertUnit(l, h) {
  if (!l || !l._sm) return h;
  var k = vertK(l);
  if (k > 1) l._sm.vk = Math.round(k * 1000) / 1000; else delete l._sm.vk;
  return Math.max(4, Math.round(h * k));
}
E.vertUnit = vertUnit;
E.vertK = vertK;
// Point 159 : icône « carte en main » (ressource Carte du catalogue).
function cardInHand(l) { return !!l && cat(l) === "resources" && src(l) === "card"; }
function smartWidth(l) { return Math.max(4, Math.round(smParts(l, Number(l.height) || 60).w)); }
function needsSmartDraw(l) {
  if (!l || !l._sm) return false;
  if (maxOf(l)) return true;   // point 298
  var sm = l._sm;
  return smKind(l) === "mc" || smKind(l) === "vp" || smKind(l) === "gen" || src(l) === "plus_minus" || src(l) === "wild_standard" || !!(sm.trRef && l._inReq) || !!((sm.neg || sm.pos) && !sm.g && !l._inReq) || smCount(l) > 1 || affChiffre(l, smCount(l)) || !!sm.sub || !!sm.sub2 || !!sm.cost || carteFree(l) || !!(sm.x && !l._inReq) || !!(sm.own && src(l) === "empty") || (l._inVP && (sm.n || 1) > 1);
}
E.ownsObg = function (l) { return needsSmartDraw(l); };
// Symbole dessiné sur une icône (point 29) : badge, carte bleue, carte avec prérequis, sans badge, flotteur, badge différent.
function drawSub(ctx, sub, x, y, w) {
  var r = w / 2, cx = x + r, cy = y + r, img = null;
  if (sub === "floater") img = smImg("resources", "floater");
  else if (sub === "req") { var rq = smImg("misc", "req_diagonal"); if (rq) { ctx.drawImage(rq, x, y, w, w * rq.naturalHeight / rq.naturalWidth); return; } }
  else if (sub === "blue" || sub === "green" || sub === "notag") img = null;
  else if (sub.indexOf("r:") === 0) img = smImg("resources", sub.slice(2));
  else if (sub.indexOf("t:") === 0) img = smImg("tiles", sub.slice(2));
  else img = smImg("tags", sub);
  ctx.save();
  if (img && sub.indexOf("t:") === 0) { var tw0 = w * img.naturalWidth / img.naturalHeight; ctx.drawImage(img, x + (w - tw0) / 2, y, tw0, w); ctx.restore(); return; }
  if (img) { ctx.drawImage(img, x, y, w, w); ctx.restore(); return; }
  if (sub === "blue" || sub === "green") {   // petite carte bleue (ou verte, audit des textes 13)
    var cw = w * 0.62, ch = w * 0.86, gx = cx - cw / 2, gy = cy - ch / 2;
    ctx.fillStyle = sub === "green" ? "#2e9e3e" : "#1f6fc5"; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = Math.max(1.5, w * 0.07);
    ctx.beginPath(); ctx.rect(gx, gy, cw, ch); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fillRect(gx + cw * 0.15, gy + ch * 0.12, cw * 0.7, ch * 0.16);
  } else if (sub === "req") {   // petit encadré de prérequis (orangé)
    var rw = w * 0.92, rh = w * 0.5, rx = cx - rw / 2, ry = cy - rh / 2;
    var g = ctx.createLinearGradient(0, ry, 0, ry + rh); g.addColorStop(0, "#ffb347"); g.addColorStop(1, "#e07b00");
    ctx.fillStyle = g; ctx.strokeStyle = "#000"; ctx.lineWidth = Math.max(1.2, w * 0.05);
    ctx.beginPath(); ctx.moveTo(rx + rh * 0.3, ry); ctx.lineTo(rx + rw, ry); ctx.lineTo(rx + rw - rh * 0.3, ry + rh); ctx.lineTo(rx, ry + rh); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (sub === "notag") {   // badge barré : « sans badge »
    ctx.fillStyle = "#d9d9d9"; ctx.strokeStyle = "#000"; ctx.lineWidth = Math.max(1.5, w * 0.08);
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#c0392b"; ctx.lineWidth = Math.max(2, w * 0.12);
    ctx.beginPath(); ctx.moveTo(cx - r * 0.55, cy + r * 0.55); ctx.lineTo(cx + r * 0.55, cy - r * 0.55); ctx.stroke();
  }
  ctx.restore();
}
// Session 8, point 253 : pictogramme du NT comparé aux autres joueurs (silhouette noire ; flèche ▲ / ▼ ; deux silhouettes).
function drawTrRef(ctx, kind, x, y, w, h) {
  function person(px, py, ph) {
    var hr = ph * 0.19;
    ctx.beginPath(); ctx.arc(px, py + hr, hr, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(px - ph * 0.3, py + ph); ctx.quadraticCurveTo(px - ph * 0.3, py + ph * 0.42, px, py + ph * 0.42);
    ctx.quadraticCurveTo(px + ph * 0.3, py + ph * 0.42, px + ph * 0.3, py + ph); ctx.closePath(); ctx.fill();
  }
  ctx.save(); ctx.fillStyle = "#000000";
  var ph = h * 0.62, py = y + (h - ph) / 2;
  if (kind === "each") {
    ctx.globalAlpha = 0.55; person(x + w * 0.62, py - h * 0.04, ph * 0.92); ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffffff"; person(x + w * 0.36, py + h * 0.02, ph); ctx.fillStyle = "#000000"; person(x + w * 0.36, py + h * 0.06, ph * 0.9);
  } else {
    person(x + w * 0.32, py, ph);
    var ax = x + w * 0.78, aw = w * 0.2, ah = h * 0.3, up = kind === "top";
    var ay = up ? y + h * 0.22 : y + h * 0.78;
    ctx.beginPath();
    if (up) { ctx.moveTo(ax, ay); ctx.lineTo(ax + aw, ay + ah); ctx.lineTo(ax - aw, ay + ah); }
    else { ctx.moveTo(ax, ay); ctx.lineTo(ax + aw, ay - ah); ctx.lineTo(ax - aw, ay - ah); }
    ctx.closePath(); ctx.fill();
    ctx.fillRect(ax - aw * 0.32, up ? ay + ah * 0.9 : ay - ah * 1.9, aw * 0.64, ah);
  }
  ctx.restore();
}
// Point 284 : montant négatif écrit DANS une pièce M€, comme le « −4 » de Warp Drive (mesuré sur la carte officielle : trait de
// 12 % de la pièce, épais de 5,5 %, presque collé au chiffre) : le tiret de la police était deux fois trop long. Dessin seulement :
// les cartes déjà enregistrées en profitent à l'ouverture (point 285), leur fichier ne change pas.
function moinsPiece(ctx, txt, x, y0, w, hh) {
  var fs = hh * 0.56, tr = 0, ec = 0;
  function mesure() { tr = fs * 0.23; ec = fs * 0.05; return tr + ec + protoW(txt, fs); }
  while (mesure() > w * 0.76 && fs > 8) fs--;
  fs = Math.round(fs); var tot = mesure(), x0 = x + (w - tot) / 2, yc = y0 + hh / 2, ep = Math.max(1.5, fs * 0.105);
  ctx.font = "normal normal " + fs + "px Prototype"; ctx.fillStyle = "#000000"; ctx.textBaseline = "middle"; ctx.textAlign = "left";
  ctx.fillRect(x0, yc - ep / 2 + fs * 0.03, tr, ep);
  ctx.fillText(txt, x0 + tr + ec, yc + fs * 0.06);
}
E.moinsPiece = moinsPiece; E.smParts = smParts;   // smParts : lu par les essais (point 767)
// Contour du chiffre des PV (orange puis jaune, comme le « 1 » de la pastille) ; le remplissage noir vient après.
E.drawSmart = function (ctx, l, img) {
  if (!needsSmartDraw(l)) return false;
  // Point 165 : un projet enregistré avant la taille native du signe garde son icône : la largeur du calque est recalculée
  // une fois (centre conservé), sinon l'icône serait agrandie pour remplir l'ancienne largeur.
  // Marque invisible (jamais enregistrée dans le projet) : une seule fois par calque ouvert.
  // Point 654 : pareil pour le chiffre d'un paramètre global, plus petit qu'avant.
  var pg = paramGlobal(l) && (!!l._sm.x || affChiffre(l, smCount(l)));
  if (l._sm && (pg || ((l._sm.neg || l._sm.pos || ntChiffre(l)) && !l._gW)) && !l._sm.g && !l._inReq && !l._sg2) {
    Object.defineProperty(l, "_sg2", { value: 1, enumerable: false, writable: true, configurable: true });
    var w2 = smartWidth(l);
    if (Math.abs(w2 - (Number(l.width) || 0)) > 1) { var cx2 = l.x + (Number(l.width) || 0) / 2; l.width = w2; l.x = Math.round(cx2 - w2 / 2); }
  }
  var h = Number(l.height) || 1, P = smParts(l, h), s = P.w > 0 ? (Number(l.width) || P.w) / P.w : 1;
  var hh = h * s, y0 = l.y + (h - hh) / 2;
  P.parts.forEach(function (p) {
    var x = l.x + p.x * s, w = p.w * s;
    ctx.save();
    if (p.k === "gen") { drawGenPill(ctx, x, y0, w, hh, p.s, p.inReq ? REQ_FS : 0); ctx.restore(); return; }
    if (p.k === "pad") { ctx.restore(); return; }
    if (p.k === "free") { drawFree(ctx, x, y0 + p.y * s, w, p.h * s); ctx.restore(); return; }   // point 677
    if (p.k === "trref") { drawTrRef(ctx, p.s, x, y0, w, hh); ctx.restore(); return; }
    if (p.k === "img") {
      var iy = p.y !== undefined ? y0 + p.y * s : y0, ih = p.h !== undefined ? p.h * s : hh;   // point 217 : icônes empilées
      if (l.obg && typeof drawOtherBg === "function") drawOtherBg(ctx, l, x, iy, w, ih);
      if (src(l) === "wild_standard") drawWildStandard(ctx, img, x, iy, w, ih);
      else dessineVis(ctx, img, bl(l), x, iy, w, ih);   // point 311
    } else if (p.k === "res") {
      var ri = smImg("resources", p.src); if (ri) ctx.drawImage(ri, x, y0 + p.y * s, w, p.h * s);
    } else if (p.k === "sgn") {
      drawSign(ctx, p.s, x, y0 + hh / 2, w, p.t ? p.t * s : 0);
    } else if (p.k === "sub") {
      drawSub(ctx, p.sub, x, y0 + p.y * s, w);
    } else if (p.k === "subslash") {   // « ou » entre deux symboles : petit « / » fin
      var bsl = smImg("misc", "bar"), sh0 = p.h * s * 0.8, sy0 = y0 + p.y * s + p.h * s * 0.1;
      if (bsl) { var sw0 = sh0 * SLASH_AR; ctx.drawImage(bsl, x + (w - sw0) / 2, sy0, sw0, sh0); }
    } else if (p.k === "le") {   // « ≤ » du coût « ou moins » (point 52)
      // Dessiné (chevron + barre) comme sur l'aperçu validé : la police Prototype n'a pas ce signe.
      var sh = p.h * s * 0.5, x1 = x + w, xm = x1 - sh * 0.75, ym = y0 + p.y * s + p.h * s / 2;
      ctx.strokeStyle = "#000"; ctx.lineWidth = Math.max(1.5, p.h * s * 0.09); ctx.lineJoin = "round"; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x1, ym - sh * 0.45); ctx.lineTo(xm, ym - sh * 0.05); ctx.lineTo(x1, ym + sh * 0.35); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(xm, ym + sh * 0.5); ctx.lineTo(x1, ym + sh * 0.5); ctx.stroke();
    } else if (p.k === "coin") {   // coût minimal d'une carte : petite pièce M€ en haut à gauche (Advertising)
      var ci = smImg("misc", "megacredit"), cy0 = y0 + p.y * s, ch = p.h * s;
      if (ci) ctx.drawImage(ci, x, cy0, w, ch);
      var cf = ch * 0.5; while (cf > 6 && protoW(p.s, cf) > w * 0.8) cf--;
      ctx.font = "normal normal " + Math.round(cf) + "px Prototype"; ctx.fillStyle = "#000"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(p.s, x + w / 2, cy0 + ch / 2 + cf * 0.06);
    } else if (p.k === "in" && !p.vp && /^[-−–]./.test(p.s) && smKind(l) === "mc") {
      moinsPiece(ctx, p.s.slice(1), x, y0, w, hh);
    } else {
      var fs = p.k === "in" ? hh * (p.vp ? 0.56 : 0.5) : p.size * s;
      if (p.k === "in") { while (fs > 8 && protoW(p.s, fs) > w * (p.vp ? 0.62 : 0.78)) fs--; }
      ctx.font = "normal normal " + Math.round(fs) + "px Prototype";
      ctx.fillStyle = "#000000"; ctx.textBaseline = "middle";
      ctx.textAlign = p.k === "in" ? "center" : "left";
      ctx.fillText(p.s, p.k === "in" ? x + w / 2 : x, (p.ty !== undefined ? y0 + p.ty * s : y0 + hh / 2) + fs * 0.06);
    }
    ctx.restore();
  });
  return true;
};

// ---------- Calques : retirer, ranger au-dessus d'un autre ----------
function removeLayer(id) {
  var div = $(id); if (!div || id === "dragdropdiv0") return;
  if (domParams.parentNode === div) div.removeChild(domParams);
  delete aLayers[id];
  div.parentNode.removeChild(div);
  if (selectedLayerId === id) selectedLayerId = null;
  var gi = groupSelection.indexOf(id); if (gi >= 0) groupSelection.splice(gi, 1);
}
function moveAbove(id, anchorId) {
  var d = $(id), a = $(anchorId); if (!d || !a || d === a) return;
  var list = $("layerlist");
  // Juste au-dessus de l'ancre et de ce qui la suit déjà (ses autres icônes).
  var next = a.nextSibling;
  while (next && next !== d && L(next.id) && ((L(next.id)._sm && L(anchorId)._sid && L(next.id)._sm.g === L(anchorId)._sid) || (L(anchorId).type === "block" && L(next.id)._inReq))) next = next.nextSibling;
  if (next === d) return;
  list.insertBefore(d, next);
}

// ---------- Boîte de production ----------
function sid(box) { if (!box._sid) box._sid = "pb" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); return box._sid; }
function members(box) {
  if (!box || !box._sid) return [];
  return ids().filter(function (id) { var l = L(id); return l && l._sm && l._sm.g === box._sid; });
}
function boxOf(l) {
  if (!l || !l._sm || !l._sm.g) return null;
  var out = null;
  ids().forEach(function (id) { var b = L(id); if (b && b.type === "production" && b._sid === l._sm.g) out = b; });
  return out;
}
// Petite boîte : pendant le glisser, les zones Baisse / Hausse débordent au-dessus et au-dessous pour rester faciles à viser (point 72).
function prodMargin(b) { return b && b.type === "production" ? Math.max(b._nLines >= 2 ? NEWLINE_BAND : 6, Math.round((130 - (Number(b.height) || 130)) / 2)) : 6; }
// Point 212 : au-delà de deux lignes, une barre « nouvelle ligne » au-dessus et au-dessous de la boîte pendant un glisser.
var NEWLINE_BAND = 22;
function newLineAt(box, y) {
  if (!box || box._lay === "h" || !(box._nLines >= 2) || !members(box).length) return null;
  if (y > box.y + box.height) return "below";
  if (y < box.y) return "above";
  return null;
}
function lnRange(box, row) { var a = members(box).map(L).filter(function (m) { return !perItem(m) && !isOrL(m) && rowKey(m) === row; }).map(function (m) { return m._sm.ln || 0; }); return a.length ? { min: Math.min.apply(null, a), max: Math.max.apply(null, a) } : { min: 0, max: -1 }; }
// Ligne visée par un dépôt sur une barre « nouvelle ligne » : { row, ln }.
function newLineTarget(box, where) {
  var hasNeg = members(box).map(L).some(function (m) { return rowKey(m) === "neg"; });
  if (where === "above") { var rA = hasNeg ? "neg" : "pos"; return { row: rA, ln: lnRange(box, rA).min - 1 }; }
  return { row: "pos", ln: lnRange(box, "pos").max + 1 };
}
E.newLine = function (box) { if (!box) return; box._nextLn = lnRange(box, "pos").max + 1; };
// ---------- Session 7, point 223 : dépôt ligne par ligne dans la boîte de production ----------
// Sur une ligne : l'icône rejoint CETTE ligne, à gauche ou à droite de l'icône la plus proche (selon la souris).
// Entre deux lignes, au-dessus ou au-dessous de la boîte : une nouvelle ligne à cet endroit.
function prodLineTarget(box, x, y, skip) {
  var g = (box && box._geo) || [];
  if (box && box._lay === "h") return null;
  var lines = g.map(function (q) { return { q: q, items: q.items.map(L).filter(function (m) { return m && m !== skip; }) }; }).filter(function (o) { return o.items.length || o.q.per; });
  if (!lines.length) return null;
  var ry = y - box.y, H = lines[0].q.h, half = H * 0.5;
  function slot(o) {
    // Position dans la ligne : avant l'icône dont le centre est à droite de la souris.
    var before = null, after = null;
    o.items.forEach(function (m) { var c = m.x + m.width / 2; if (c > x && (!before || c < before.x + before.width / 2)) before = m; if (c <= x && (!after || c > after.x + after.width / 2)) after = m; });
    var bx = before ? before.x - H * 0.08 : after ? after.x + after.width + H * 0.08 : box.x + box.width / 2;
    return { kind: "line", row: o.q.row, ln: o.q.ln, per: o.q.per, pl: o.q.pl, items: o.items, before: before, after: after, bx: bx, cy: box.y + o.q.cy, h: o.q.h };
  }
  for (var i = 0; i < lines.length; i++) { var o = lines[i]; if (Math.abs(ry - o.q.cy) <= half) return slot(o); }
  var first = lines[0], last = lines[lines.length - 1];
  if (ry < first.q.cy) return { kind: "new", row: first.q.per ? first.q.row : first.q.row, ln: (first.q.ln || 0) - 1, y: box.y + first.q.cy - half - 3 };
  if (ry > last.q.cy) {
    var lr = last.q.per ? "pos" : last.q.row;
    return { kind: "new", row: lr, ln: lnRange(box, lr).max + 1, y: box.y + last.q.cy + half + 3 };
  }
  for (var j = 0; j < lines.length - 1; j++) {
    var a = lines[j], b = lines[j + 1];
    if (ry > a.q.cy && ry < b.q.cy) {
      var yy = box.y + (a.q.cy + b.q.cy) / 2;
      if (a.q.row !== b.q.row || b.q.per) return { kind: "new", row: b.q.per ? a.q.row : b.q.row, ln: b.q.per ? (a.q.ln || 0) + 1 : (b.q.ln || 0) - 1, y: yy };
      return { kind: "new", row: b.q.row, ln: b.q.ln, shift: true, y: yy };
    }
  }
  return null;
}
// Applique un dépôt « ligne » : renvoie vrai si c'est fait.
function prodLineDrop(id, box, x, y, sign) {
  var l = L(id); if (!l || isOrL(l)) return false;
  var t = prodLineTarget(box, x, y, l); if (!t || t.per) return false;
  // Point 32 (13 décembre) : n'importe quel élément lâché à droite d'un autre va sur CETTE ligne, à droite.
  // Un badge (ou une tuile, une carte…) posé sur une ligne de ressources fait « ressources / badge » sur cette ligne.
  if (perItem(l)) {
    if (t.kind !== "line") return false;
    var hasRes = (t.items || []).some(function (m) { return !perItem(m) && !isOrL(m); });
    if (!hasRes) return false;
    if (boxOf(l) === box) { l._sm.row = t.row; l._sm.ln = t.ln; l._sm.pl = t.ln; l._sm.psg = ""; }
    else joinProd(id, box, t.row, "", t.ln, t.ln);
    l = L(id); if (l && l._sm) { l._sm.lnMan = true; l._sm.o = nextO(); }
    arrangeProd(box); if (box._inReq) arrangeReq();
    return true;
  }
  if (!prodAccepts(box, t.row, l) && boxOf(l) !== box) return false;
  if (t.kind === "new" && t.shift) members(box).map(L).forEach(function (m) { if (m !== l && rowKey(m) === t.row && (m._sm.ln || 0) >= t.ln) m._sm.ln = (m._sm.ln || 0) + 1; });
  var inBoxAlready = boxOf(l) === box;
  if (inBoxAlready) { l._sm.row = t.row; l._sm.ln = t.ln; }
  else joinProd(id, box, t.row, sign, t.ln);
  l = L(id); if (!l || !l._sm) { arrangeProd(box); return true; }   // fusionnée avec une icône identique de la ligne
  l._sm.lnMan = true;
  if (t.kind === "line") {
    // Erreur du journal (31 décembre) : une voisine sans réglages (« OU » posé seul) ou partie avec l'icône fusionnée n'a pas d'ordre.
    var ordre = function (m) { return m && m._sm ? (m._sm.o || 0) : null; }, oa = ordre(t.after), ob = ordre(t.before);
    l._sm.o = oa != null && ob != null ? (oa + ob) / 2 : ob != null ? ob - 1 : oa != null ? oa + 1 : l._sm.o;
  }
  arrangeProd(box); if (box._inReq) arrangeReq();
  return true;
}
E.prodLineDrop = prodLineDrop;
// « Harmoniser » (point 223 C) : les lignes que l'on n'a pas rangées soi-même se regroupent sur une seule ligne quand
// elles tiennent (3 icônes au plus par ligne, comme sur les cartes officielles).
function mergeProdLines(box) {
  ["neg", "pos"].forEach(function (row) {
    var mem = members(box).map(L).filter(function (m) { return rowKey(m) === row && !perItem(m) && !isOrL(m); });
    if (mem.length < 2 || mem.length > 3 || mem.some(function (m) { return m._sm.lnMan; })) return;
    if (members(box).map(L).some(function (m) { return isOrL(m); })) return;
    mem.forEach(function (m) { delete m._sm.ln; });
  });
}
E.mergeProdLines = mergeProdLines;
function prodBoxAt(x, y) {
  var list = ids(), hit = null;
  for (var i = list.length - 1; i >= 0 && !hit; i--) {
    var b = L(list[i]);
    var m = prodMargin(b);
    if (b && b.type === "production" && x >= b.x - 6 && x <= b.x + b.width + 6 && y >= b.y - m && y <= b.y + b.height + m) hit = b;
  }
  return hit;
}
function prodH(box) {
  var rb = reqBoxLayer();
  if (box._inReq && rb) return Math.max(14, Math.round(rb.height * 0.85 / 1.4));
  return box._H || BODY_H;   // même taille qu'une icône posée à côté (cartes officielles)
}
E.arrangeProd = arrangeProd;
// Audit F3 (15 décembre) : dans une boîte de production, chaque icône garde son rapport de taille avec une ressource,
// comme hors de la boîte (carte × 1,33, température × 1,54, NT × 1,34…) au lieu d'être forcée à la hauteur de la ligne.
// Les boîtes des cartes enregistrées avant ce changement (box._prodAncien, mis à l'ouverture) gardent l'ancien rangement.
function prodHF(l, base, dansReq) {
  var c = cat(l);
  if (c === "tiles") return PROD_TILE_IN;
  if (src(l) === "generation") return 0.8;
  // Point 543 : badge rond un peu plus grand que la ressource carrée à côté de lui, même derrière un « / » (avant : 92 % d'une ressource).
  if (c === "tags" && !l._inReq && !l._vpOne && !dansReq) return ROND_F;
  // Seules les icônes plus hautes qu'une ressource changent (carte, NT, paramètres globaux) ; M€, acier, plantes… gardent la hauteur de ligne.
  if (!(c === "globalparameters" || (c === "resources" && (src(l) === "card" || src(l) === "TR")))) return base;
  var o = typeof officialSize === "function" ? officialSize(l) : null;
  if (!o || !o.h) return base;
  return Math.max(0.6, Math.min(1.6, base * o.h / 92));   // 92 = hauteur officielle d'une ressource
}
// Contenu d'une boîte de production, sans les tailles (champ facultatif _manSig d'une boîte réglée à la main).
function contenuProd(box) {
  return members(box).map(L).map(function (l) { var m = l._sm || {}; return [src(l), m.n, m.x || "", prodSign(l), m.row || "", m.ln || 0, l.obg ? 1 : 0].join(","); }).sort().join("|");
}
function arrangeProd(box) {
  if (!box || box.type !== "production") return;
  var mem = members(box).map(L).sort(function (a, b) { return (a._sm.o || 0) - (b._sm.o || 0); });
  var neg = mem.filter(function (l) { return l._sm.row === "neg"; }), pos = mem.filter(function (l) { return l._sm.row !== "neg"; });
  var rb = reqBoxLayer(), inReq = !!(box._inReq && rb);
  // Session 7, point 246 : boîte posée dans la pastille PV (« 1 / N [production] ») : petite, une icône, N écrit à gauche.
  var vpc = box._inVP ? vpCircle() : null;
  if (box._inVP && !vpc) { delete box._inVP; delete box._H; mem.forEach(function (l) { delete l._vpOne; }); }
  mem.forEach(function (l) { if (vpc) l._vpOne = true; else delete l._vpOne; });
  if (vpc) { box._H = Math.max(12, Math.round(vpc.width * 0.25)); delete box._manual; }
  // Fond rouge « autre joueur » : il tient dans la marge marron de la boîte, qui garde sa taille (point 266). La boîte ne
  // grandit que si cette marge est trop petite (petite boîte) : 8 px restent toujours entre le fond rouge et le bord.
  var obgPad = 0; mem.forEach(function (l) { if (l.obg) obgPad = Math.max(obgPad, Number(l.obgSize) || 6); });
  var neuf = !!box._pm && !inReq && !vpc, pm = neuf ? box._pm : {};
  function px(v) { return isFinite(Number(v)) && v !== null && v !== undefined ? Math.max(0, Math.min(PROD_MARGE_MAX, Math.round(Number(v)))) : null; }
  function marge(base) { return obgPad ? Math.max(base, obgPad + 8) : base; }
  // Entre deux éléments d'une ligne. Point 787 : un signe est à 0,10 de son icône, et collé à son chiffre ; le vide d'alignement
  // (« pad ») ne compte pas : l'écart est celui du signe qui le précède.
  function ecart(H, a, b) {
    if (b.k === "pad") return 0;
    if (a.k === "pad") a = a.avant;
    if (a.k === "sign" && b.k === "item") return avantIcone(b.l) > 0 ? H * SIGNE_COLLE[a.s === "+" ? "+" : "-"] : Math.max(H * SIGN_GAP, b.op ? b.op + 3 : 0);
    return Math.max(H * 0.16, a.op || b.op ? (a.op || 0) + (b.op || 0) + 3 : 0);
  }
  // Largeur de ce qui est écrit devant l'icône d'un élément (chiffre, X) : 0 = l'icône commence la ligne.
  function avantIcone(l) { var p = smParts(l, Number(l.height) || 60).parts.filter(function (q) { return q.k === "img"; })[0]; return p ? p.x : 0; }
  function build(H) {
    function item(l, hf) { l.height = Math.round(H * hf); l.width = smartWidth(l); return { k: "item", l: l, w: l.width + astW(l), op: l.obg ? (Number(l.obgSize) || 6) : 0 }; }
    // Une rangée (baisse ou hausse) donne une ou deux lignes. Comme sur les cartes officielles (Advanced Power Grid,
    // Gyropolis) : la production fixe sur une ligne, la production « par badge » (ressource / badge) sur la suivante.
    // Session 4, point 113 : chaque icône porte son signe ; un signe n'est dessiné qu'au changement de signe dans la ligne.
    // Point 116 : un « OU » peut se poser dans la boîte (Lunar Exports : 2 plantes OU 5 M€ dans une seule boîte).
    function signe(sg) { var d = signeDim(sg, H); return { k: "sign", s: sg, w: d.w, t: d.t }; }
    function rowLines(list, rowKey) {
      // Points 19-20, 31, 32 (13 décembre) : une ligne par numéro de ligne (_sm.ln) ; une ligne qui porte des badges
      // (_sm.pl) s'écrit « ressources / badges » ; l'ancienne ligne « par badge » unique reste la dernière.
      var pg = perGroups(box, rowKey, list.filter(function (l) { return !perItem(l) && !isOrL(l); }));
      var ors = list.filter(isOrL), out = [];
      function put(a, l, hf) {
        if (isOrL(l)) { a._sg = ""; a.push(item(l, 0.45)); return; }
        var sg = mcNegIn(l) ? "" : prodSign(l);   // point 626 : « −1 » dans la pièce, rien devant
        if (sg && sg !== a._sg) a.push(signe(sg));
        a._sg = sg; a.push(item(l, hf));
      }
      function tail(a, per, tg) {
        if (!per.length && tg.length && prodSign(tg[0])) a.push(signe(prodSign(tg[0])));
        // Point 774 : badge seul dans la boîte, lu tel quel sur une carte (« Main-d'œuvre robotique ») : pas de « / » devant lui
        // (champ facultatif `_sm.seul`, posé par l'import ; dès qu'une ressource le rejoint, le « / » revient).
        if (!(!per.length && tg.length && tg.every(function (l) { return l._sm && l._sm.seul; }))) a.push({ k: "slash", w: H * SLASH_AR });
        tg.forEach(function (l) { if (l._sm) l._sm.ov = true; a.push(item(l, box._prodAncien ? (src(l) === "generation" ? 0.8 : cat(l) === "tiles" ? PROD_TILE_IN : 0.92) : prodHF(l, 0.92, inReq))); });
      }
      var fixedAll = pg.fixed.concat(ors).sort(function (a, b) { return (a._sm.o || 0) - (b._sm.o || 0); });
      var lineGroups = pg.groups.filter(function (g) { return g.ln !== null; }), leg = pg.groups.filter(function (g) { return g.ln === null; })[0];
      // Point 212 : une ligne par numéro de ligne (_sm.ln), sans maximum.
      var lns = []; fixedAll.forEach(function (l) { var k = l._sm && l._sm.ln || 0; if (lns.indexOf(k) < 0) lns.push(k); });
      lineGroups.forEach(function (g) { if (lns.indexOf(g.ln) < 0) lns.push(g.ln); });
      lns.sort(function (x, y) { return x - y; });
      lns.forEach(function (k) {
        var a = []; a._row = rowKey; a._ln = k;
        var g = lineGroups.filter(function (q) { return q.ln === k; })[0];
        var its = g ? g.per : fixedAll.filter(function (l) { return (l._sm && l._sm.ln || 0) === k; });
        its.forEach(function (l) { put(a, l, cat(l) === "tiles" ? PROD_TILE_IN : box._prodAncien ? 1 : prodHF(l, 1, inReq)); });
        if (g) { a._pl = true; tail(a, g.per, g.tg); }
        out.push(a);
      });
      if (leg) {
        var b2 = []; b2._row = rowKey; b2._per = true;
        leg.per.forEach(function (l) { put(b2, l, box._prodAncien ? 1 : prodHF(l, 1, inReq)); });
        tail(b2, leg.per, leg.tg);
        out.push(b2);
      }
      return out;
    }
    var nL = neg.length || hasSlash(box, "neg") ? rowLines(neg, "neg") : [], pL = pos.length || hasSlash(box, "pos") ? rowLines(pos, "pos") : [], lines = [];
    if (box._lay === "h" && (nL.length + pL.length) > 1) {
      var one = []; nL.concat(pL).forEach(function (els, i) { if (i) one.push({ k: "gap", w: H * 0.15 }); one = one.concat(els); }); lines = [one];
    } else lines = nL.concat(pL);
    box._nNeg = box._lay === "h" ? 0 : nL.length;
    box._nLines = box._lay === "h" ? 1 : nL.length + pL.length;   // lignes de baisse (en haut), pour savoir où tombe une icône lâchée
    // Point 1 (13 décembre) : comme sur les cartes officielles, les lignes sont alignées à gauche et les signes − / +
    // forment une colonne : une ligne sans signe en tête commence à la hauteur de la 1re icône des lignes signées.
    // Point 787 : boîte qui porte un « − » ET un « + » : les deux signes à la même taille (0,34 d'une icône).
    var sgs = []; lines.forEach(function (els) { els.forEach(function (e) { if (e.k === "sign") sgs.push(e); }); });
    if (sgs.some(function (e) { return e.s === "+"; }) && sgs.some(function (e) { return e.s !== "+"; })) sgs.forEach(function (e) { var d = signeDim(e.s, H, true); e.w = d.w; e.t = d.t; });
    // Point 788 : lignes centrées dans la boîte (champ facultatif box._al = "c" ; absent = à gauche, comme avant).
    var centre = box._al === "c" && lines.length > 1;
    // Point 787 : lignes signées l'une sous l'autre : les icônes s'alignent même si une seule ligne porte un chiffre (« − énergie » au-dessus
    // de « +4 chaleur », cartes officielles 126 et 043) : un vide de la largeur du chiffre après le signe de la ligne sans chiffre.
    if (!centre && lines.length > 1) {
      var deb = lines.map(function (els) { return els[0] && els[0].k === "sign" && els[1] && els[1].k === "item" ? els[0].w + ecart(H, els[0], els[1]) + avantIcone(els[1].l) : -1; });
      var cible = Math.max.apply(null, deb);
      // Jamais si cela élargit la boîte (« −4 énergie » au-dessus de « + plante plante » : les plantes restent contre leur « + »).
      var largeur = function (els) { var w = 0; els.forEach(function (e, i) { w += e.w + (i ? ecart(H, els[i - 1], e) : 0); }); return w; };
      var plusLarge = Math.max.apply(null, lines.map(largeur));
      lines.forEach(function (els, i) {
        if (!(deb[i] >= 0 && cible - deb[i] > 1 && avantIcone(els[1].l) === 0)) return;
        var essai = els.slice(); essai.splice(1, 0, { k: "pad", w: cible - deb[i], avant: els[0] });
        if (largeur(essai) <= plusLarge + 1) els.splice(1, 0, essai[1]);
      });
    }
    lines = lines.map(function (els) {
      var w = 0, ov = 0;
      els.forEach(function (e, i) { w += e.w + (i ? ecart(H, els[i - 1], e) : 0); if (e.k === "item") ov = Math.max(ov, (e.l.height - H) / 2); });
      return { els: els, w: w, row: els._row, ln: els._ln, per: !!els._per, pl: !!els._pl, lead: !!(els[0] && els[0].k === "sign"), ov: Math.max(0, ov) };
    });
    var tete = lines.filter(function (ln) { return ln.lead; })[0], col = tete && !centre ? tete.els[0].w + H * SIGN_GAP : 0;
    var W = 0; lines.forEach(function (ln) { ln.ind = ln.lead ? 0 : col; W = Math.max(W, ln.w + ln.ind); });
    if (centre) lines.forEach(function (ln) { ln.ind = (W - ln.w) / 2; });
    // Point 8 : une tuile (1,55 × une ressource) déborde dans la marge de la boîte ; entre deux lignes, on lui laisse la place.
    // Audit F3 : une icône plus haute qu'une ressource (carte, température) agrandit la boîte au lieu d'en déborder.
    // Points 304 et 305 : place réellement prise autour de la hauteur de ligne (icône plus haute, fond rouge).
    function deborde(ln) { var e = 0; ln.els.forEach(function (q) { if (q.k === "item") e = Math.max(e, (q.l.height - H) / 2 + q.op); }); return e; }
    var bord = neuf || box._prodAncien || !lines.length ? 0 : 1;
    var y = bord ? Math.max(0, lines[0].ov - PROD_PADY * H) : 0;
    lines.forEach(function (ln, i) { if (i) y += Math.max(Math.max(H * 0.22, obgPad ? 2 * obgPad + 3 : 0) + Math.max(0, lines[i - 1].ov - PROD_PADY * H) + Math.max(0, ln.ov - PROD_PADY * H), neuf ? deborde(lines[i - 1]) + deborde(ln) + PROD_VIDE_MIN : 0); ln.cy = y + H / 2; y += H; });
    if (bord) y += Math.max(0, lines[lines.length - 1].ov - PROD_PADY * H);
    var out = { lines: lines, W: W, Hc: lines.length ? y : 0, H: H };
    if (neuf && lines.length) {
      var eH = deborde(lines[0]), eB = deborde(lines[lines.length - 1]), eC = 0;
      lines.forEach(function (ln) { [ln.els[0], ln.els[ln.els.length - 1]].forEach(function (q) { if (q && q.op) eC = Math.max(eC, q.op); }); });
      function vide(k, e, base, mini) { var v = px(pm[k]); var t = e + (v === null ? Math.max(base - e, mini) : v); return k === "c" ? t : Math.ceil(t); }
      out.haut = vide("h", eH, H * PROD_PADY_SERRE, PROD_VIDE_MIN); out.bas = vide("b", eB, H * PROD_PADY_SERRE, PROD_VIDE_MIN); out.cote = vide("c", eC, H * PROD_PADX, eC ? 8 : 0);
    }
    return out;
  }
  var H = prodH(box), lay = build(H);
  var vpN = 1, vpDs = 0, vpDw = 0, vpGap = 0, vpRoom = 0;
  if (vpc) {
    var m0 = mem.filter(function (l) { return !isOrL(l); })[0]; vpN = m0 ? Math.max(1, m0._sm.n | 0) : 1;
    vpRoom = vpc.width * 0.46;   // de la fin du « 1/ » au bord intérieur du rond (point 5 : plus près du « / »)
    var lr0 = typeof vpLayout === "function" ? vpLayout(0) : null; if (lr0 && lr0.room > 0) vpRoom = lr0.room;   // points 35-38 : place réelle
    var vpNeed = function (h, W) { vpDs = h * 1.4; vpDw = vpN > 1 ? protoW(String(vpN), vpDs) + vpDs * 0.16 : 0; vpGap = vpN > 1 ? h * 0.1 : 0; return vpDw + vpGap + W + 2 * marge(h * PROD_PADX); };
    var need = vpNeed(H, lay.W);
    if (need > vpRoom) { H = Math.max(10, Math.floor(H * vpRoom / need)); lay = build(H); vpNeed(H, lay.W); }
  }
  if (inReq) {
    box.height = Math.round(rb.height * 0.85);
    var avail = box.height - 2 * H * 0.12;
    if (lay.Hc > avail && lay.lines.length) lay = build(Math.max(10, Math.floor(H * avail / lay.Hc)));
  }
  var padX, padH, padB;
  function marges() { padX = lay.cote !== undefined ? lay.cote : marge(lay.H * PROD_PADX); padH = lay.haut !== undefined ? lay.haut : marge(lay.H * PROD_PADY); padB = lay.bas !== undefined ? lay.bas : marge(lay.H * PROD_PADY); }
  marges();
  // Point 658 : une boîte redimensionnée à la main garde sa taille tant que son contenu ne change pas ; ensuite, elle le suit de nouveau.
  if (box._manual) {
    var cs = contenuProd(box);
    if (box._manSig === undefined) box._manSig = cs; else if (box._manSig !== cs && !magnetOff()) { box._manual = false; delete box._manSig; }
  } else delete box._manSig;
  if (box._manual && !inReq && lay.lines.length) {
    var f = Math.min(1, (box.width - 2 * padX) / Math.max(1, lay.W), (box.height - padH - padB) / Math.max(1, lay.Hc));
    if (f < 1) { lay = build(Math.max(12, Math.floor(lay.H * f))); marges(); }
  } else if (!lay.lines.length) {
    if (!box._manual && !inReq) { var c0 = box.x + box.width / 2; box.width = 110; box.height = 110; box.x = Math.round(c0 - 55); }
    if (inReq) box.width = box.height;
  } else {
    var cx = box.x + box.width / 2;
    box.width = Math.round(lay.W + 2 * padX);
    if (!inReq) { box.height = Math.round(lay.Hc + padH + padB); box.x = Math.round(cx - box.width / 2); }
  }
  if (vpc && !lay.lines.length) { box.width = box.height = Math.round(vpRoom * 0.75); }
  if (vpc) {
    var tot = vpDw + vpGap + box.width, x0 = vpc.x + vpc.width * 0.46 + Math.max(0, vpRoom - tot) * 0.3;
    box._vpDw = vpDw + vpGap;
    var lr1 = typeof vpLayout === "function" ? vpLayout(tot) : null; if (lr1) x0 = lr1.iconX;   // points 35-38 : ensemble centré
    box.x = Math.round(x0 + vpDw + vpGap); box.y = Math.round(vpc.y + vpc.height * 0.49 - box.height / 2);
    box._vpx = vpc.x; box._vpy = vpc.y; box._auto = false; box._vpSig = vpSig();
  }
  box._aw = box.width; box._ah = box.height;
  var top = neuf && lay.lines.length ? box.y + padH + (box.height - lay.Hc - padH - padB) / 2 : box.y + (box.height - lay.Hc) / 2, deco = [], geo = [];
  lay.lines.forEach(function (ln, i) {
    var cy = top + ln.cy, x = box.x + padX + ln.ind;
    // Session 7, point 223 : géométrie de chaque ligne, pour déposer une icône sur une ligne précise (à gauche / à droite d'une icône).
    if (box._lay !== "h") geo.push({ row: ln.row || "pos", ln: ln.ln || 0, per: ln.per, pl: ln.pl, cy: cy - box.y, h: lay.H, items: ln.els.filter(function (e) { return e.k === "item"; }).map(function (e) { return idOf(e.l); }) });
    ln.els.forEach(function (e, j) {
      if (j) x += ecart(lay.H, ln.els[j - 1], e);
      if (e.k === "item") {
        e.l.x = Math.round(x); e.l.y = Math.round(cy - e.l.height / 2);
        e.l._rx = e.l.x - box.x; e.l._ry = e.l.y - box.y; e.l._auto = false; e.l._inReq = false;
      } else if (e.k === "sign") deco.push({ k: "sgn", s: e.s, x: x - box.x, cy: cy - box.y, w: e.w, t: e.t });
      else if (e.k === "slash") deco.push({ k: "slash", x: x - box.x, cy: cy - box.y, w: e.w, h: lay.H });
      x += e.w;
    });
  });
  if (vpc && vpN > 1) deco.push({ k: "txt", s: String(vpN), x: -(vpDw + vpGap) + vpDs * 0.08, cy: box.height / 2, size: vpDs, vpd: true });
  box._deco = deco; box._px = box.x; box._py = box.y; box._geo = geo;
  // Limite baisse / hausse : entre la dernière ligne de baisse et la première de hausse.
  // Session 2, point 72 : une seule sorte de ligne (que des baisses ou que des hausses) -> zones Baisse / Hausse moitié-moitié ;
  // les deux sortes -> la limite passe entre les lignes.
  box._splitRel = box._nNeg && lay.lines.length > box._nNeg ? Math.round(top - box.y + (lay.lines[box._nNeg - 1].cy + lay.lines[box._nNeg].cy) / 2)
    : null;
  if (box._auto && !inReq) { box._ax = box.x; box._ay = box.y; }
  followAsterisks();
}
// Point 787 : à l'ouverture d'une carte, les boîtes dont les signes ont été rangés avant ce point (signes gardés dans le RAW, box._deco,
// sans épaisseur `t`) sont rangées une fois : centre de la boîte gardé, rien d'autre ne bouge. Une boîte étirée à la main garde sa taille
// (arrangeProd), une boîte du prérequis ou de la pastille PV reste à sa place. Renvoie le nombre de boîtes mises à jour.
E.signes787 = function () {
  var n = 0;
  ids().forEach(function (id) {
    var b = L(id); if (!b || b.type !== "production" || !b._sid || !(b._deco || []).some(function (d) { return d.k === "sgn" && d.t === undefined; })) return;
    if (!members(b).length) return;
    var cx = b.x + b.width / 2, cy = b.y + b.height / 2, libre = !b._inReq && !b._inVP;
    try { arrangeProd(b); } catch (e) { console.warn("[TM]", e); return; }
    if (libre) { b.x = Math.round(cx - b.width / 2); b.y = Math.round(cy - b.height / 2); followBox(b); if (b._auto) { b._ax = b.x; b._ay = b.y; } }
    n++;
  });
  if (n) followAsterisks();
  return n;
};
// Point 788 : alignement des lignes d'une boîte de production : "g" (à gauche, d'office) ou "c" (centré). Champ facultatif box._al.
E.prodAlign = function (box) { return box && box._al === "c" ? "c" : "g"; };
E.prodAligner = function (box, al) {
  if (!box || box.type !== "production" || E.prodAlign(box) === (al === "c" ? "c" : "g")) return false;
  if (al === "c") box._al = "c"; else delete box._al;
  sid(box); arrangeProd(box); if (box._inReq) arrangeReq();
  followAsterisks(); drawProject(); saveToHistory(); return true;
};
// ---------- Point 305 : taille et marges d'une boîte de production (zone à droite de la carte) ----------
// Vide réel, en px, entre chaque bord de la boîte et ce qu'elle contient de plus proche (fond rouge compris).
function prodVides(box) {
  var mem = members(box).map(L); if (!mem.length) return null;
  var y0 = 1e9, y1 = -1e9, x0 = 1e9, lh = [];
  (box._geo || []).forEach(function (g) { lh.push([box.y + g.cy - g.h / 2, box.y + g.cy + g.h / 2]); });
  mem.forEach(function (l) { var o = l.obg ? Number(l.obgSize) || 6 : 0; lh.push([l.y - o, l.y + l.height + o]); x0 = Math.min(x0, l.x - o); });
  lh.forEach(function (q) { y0 = Math.min(y0, q[0]); y1 = Math.max(y1, q[1]); });
  (box._deco || []).forEach(function (q) { if (!q.vpd) x0 = Math.min(x0, box.x + q.x); });
  return { h: Math.max(0, Math.round(y0 - box.y)), b: Math.max(0, Math.round(box.y + box.height - y1)), c: Math.max(0, Math.round(x0 - box.x)) };
}
// { taille, h, b, c, defaut, fixe } : ce que montre la zone. fixe = boîte rangée par le prérequis ou la pastille PV, rien à régler.
E.prodReglages = function (box) {
  var v = prodVides(box), g = (box._geo || [])[0], pm = box._pm || {}, haut = !!topRowOf(box);
  var libres = pm.h === undefined && pm.b === undefined && pm.c === undefined;
  function m(k) { return pm[k] !== undefined && !box._manual ? pm[k] : v ? v[k] : 0; }
  return { taille: Math.round(g ? g.h : box._H || BODY_H), h: m("h"), b: m("b"), c: m("c"), vide: !v, rangee: haut, fixe: !!(box._inReq || box._inVP),
    defaut: !!box._pm && libres && !box._manual && (haut || !box._uf || Math.abs(box._uf - 1) < 0.001) };
};
// quoi : "taille", "h", "b", "c" (d = +1 / −1) ou "defaut". Renvoie faux si rien n'a changé.
E.prodRegler = function (box, quoi, d) {
  var r = E.prodReglages(box); if (r.fixe || (r.vide && quoi !== "defaut")) return false;
  var h0 = box.height, y0 = box.y, f = bodyF(), pm;
  sid(box);
  if (quoi === "defaut") { box._pm = {}; delete box._uf; }
  else if (quoi === "taille") {
    if (r.rangee) return false;   // rangée d'action ou d'effet : la taille est celle de toute la rangée
    var n = r.taille + d; if (n < PROD_H_MIN && d < 0 || n > PROD_H_MAX && d > 0) return false;
    box._uf = n / (BODY_H * f);
  } else {
    var v = r[quoi] + d; if (v < 0 || v > PROD_MARGE_MAX) return false;
    // Boîte d'avant ou étirée à la souris : les autres marges restent celles qu'on voit.
    pm = box._pm && !box._manual ? Object.assign({}, box._pm) : { h: r.h, b: r.b, c: r.c };
    pm[quoi] = v; box._pm = pm;
    if (box._manual && !r.rangee) box._uf = r.taille / (BODY_H * f);
  }
  box._manual = false;
  if (!r.rangee) box._H = Math.round(BODY_H * (box._uf || 1) * f);
  var auto = stillAuto(box);
  arrangeProd(box);
  // Hors rangée automatique, le bord réglé bouge et les icônes restent en place.
  if (!auto) { box.y = Math.round(y0 + (quoi === "h" ? h0 - box.height : quoi === "b" ? 0 : (h0 - box.height) / 2)); followBox(box); }
  followAsterisks();
  if (!magnetOff()) reflowAround(box);
  if (!magnetOff() && !auto) fixDescription();
  drawProject(); saveToHistory(); return true;
};
// Signe « − » / « + » devant une boîte de production (point 40 m) : il prend sa place à gauche de la boîte.
// Taille du signe devant la boîte = celle devant une icône : 40 % d'une icône de la boîte (point 42).
function signSize(b) { return signeDim(b._sign, b._H || BODY_H).w; }
function preW(l) { if (!l || l.type !== "production" || !l._sign) return 0; return Math.round(signSize(l) + (l._H || BODY_H) * SIGN_GAP); }
E.preW = preW;
E.drawProdDeco = function (ctx, box) {
  if (box._sign) drawSign(ctx, box._sign, box.x - preW(box), box.y + box.height / 2, signSize(box), signeDim(box._sign, box._H || BODY_H).t);
  (box._deco || []).forEach(function (d) {
    var x = box.x + d.x, cy = box.y + d.cy;
    if (d.k === "sgn") drawSign(ctx, d.s, x, cy, d.w, d.t);   // d.t absent = signe d'avant le point 787
    else if (d.k === "txt") {
      ctx.save(); ctx.font = "normal normal " + Math.round(d.size) + "px Prototype"; ctx.fillStyle = "#000000";
      ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.fillText(d.s, x, cy + d.size * 0.06); ctx.restore();
    } else if (d.k === "slash") {
      var bi = idxOf("misc", "bar"), b = bi >= 0 ? blockList[bi] : null;
      if (b && b.obj && b.obj.complete && b.obj.naturalWidth) {
        var hh = d.h, ww = hh * SLASH_AR;   // point 8 (13 décembre) : le seul « / » du site, hauteur d'une icône
        ctx.drawImage(b.obj, x + (d.w - ww) / 2, cy - hh / 2, ww, hh);
      } else {
        if (b && !b.obj && typeof fetchBlock === "function") fetchBlock(bi);
        ctx.save(); ctx.font = "normal normal " + Math.round(d.h * 0.9) + "px Prototype"; ctx.fillStyle = "#000000";
        ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("/", x + d.w / 2, cy); ctx.restore();
      }
    }
  });
};
// Une boîte qui contient déjà des icônes (ancien projet, import) : elles deviennent ses icônes.
function adoptInto(box, except) {
  if (members(box).length) return;
  var b = { x: box.x, y: box.y, w: box.width, h: box.height };
  ids().forEach(function (id) {
    var l = L(id); if (!canSmart(l) || (l._sm && l._sm.g) || l._inReq || l === except) return;
    var cx = l.x + l.width / 2, cy = l.y + l.height / 2;
    if (cx < b.x || cx > b.x + b.w || cy < b.y || cy > b.y + b.h) return;
    ensureSm(l);
    l._sm.g = sid(box); l._sm.row = l._sm.neg ? "neg" : "pos"; l._sm.neg = false; l._sm.o = l.x + l.y * 10;
  });
}
// sign : signe de l'icône qui arrive (session 4, point 113) ; sans signe donné, une nouvelle icône n'en a pas.
function joinProd(id, box, row, sign, ln, pl) {
  var l = L(id); if (!l || !box) return;
  if (box._inVP && boxOf(l) !== box && !prodAccepts(box, row, l)) return;
  var old = boxOf(l);   // avant l'adoption : l'icône qu'on dépose n'est pas une ancienne icône de la boîte
  sid(box); adoptInto(box, l);
  if (isOrL(l)) { if (!l._sm) l._sm = { n: 1, o: nextO() }; } else ensureSm(l);
  if (!old || old !== box || l._sm.psg === undefined) {
    if (sign !== undefined) l._sm.psg = sign;
    else if (!old) l._sm.psg = l._sm.neg ? "-" : l._sm.pos ? "+" : "";
  }
  if (isOrL(l) || perItem(l)) l._sm.psg = "";
  // Points 19-20, 31 (13 décembre) : un badge qui suit un « / » posé après une ressource rejoint la ligne de ce « / ».
  if (pl === undefined && perItem(l) && box._slashLn && box._slashLn.row === row) { pl = box._slashLn.ln; ln = pl; }
  if (perItem(l)) { if (pl !== undefined) { l._sm.pl = pl; delete box._slashLn; } else delete l._sm.pl; }
  var same = isOrL(l) ? null : members(box).map(L).filter(function (m) {
    return m !== l && !isOrL(m) && cat(m) === cat(l) && src(m) === src(l) && (m._sm.row === "neg" ? "neg" : "pos") === row && !!m.obg === !!l.obg && prodSign(m) === l._sm.psg && m._sm.pl === l._sm.pl && (m._sm.ln || 0) === (ln !== undefined ? ln : (box._nextLn !== undefined ? box._nextLn : (l._sm.ln || 0)));
  })[0];
  if (same) { same._sm.n = (same._sm.n || 1) + (l._sm.n || 1); removeLayer(id); }
  else {
    l._sm.g = box._sid; l._sm.row = row; l._sm.neg = false; if (l._sm.psg !== "-") delete l._sm.negIn; if (l._sm.pos) delete l._sm.pos; l._sm.o = nextO(); l._inReq = false; l._auto = false;
    // Point 212 : ligne de la boîte (0 = première ligne de la rangée ; « + ligne » ou dépôt sur une barre « nouvelle ligne »).
    if (ln !== undefined) l._sm.ln = ln; else if (box._nextLn !== undefined) l._sm.ln = box._nextLn; else if (!old || old !== box) delete l._sm.ln;
    delete box._nextLn;
    moveAbove(id, idOf(box));
  }
  if (old && old !== box) arrangeProd(old);
  arrangeProd(box);
  if (box._inReq) arrangeReq();
}
// Ressources « par badge » d'une rangée, telles qu'affichées.
function perSet(box, row, mainList) {
  var main = mainList || members(box).map(L).filter(function (m) { return !perItem(m) && !isOrL(m) && (m._sm.row === "neg" ? "neg" : "pos") === row; }).sort(function (a, b) { return (a._sm.o || 0) - (b._sm.o || 0); });
  if (box._perAll) return main.slice();
  var per = main.filter(function (m) { return m._sm.per; });
  if (!per.length && main.length) per = [main[main.length - 1]];
  return per;
}
// Points 19-20, 31, 32 (13 décembre) : plusieurs lignes « par badge » dans une même rangée (Julien : titane ;
// 2 M€ / Cité ; 1 acier / Animal). Un badge (ou une tuile) posé SUR une ligne porte le numéro de cette ligne (_sm.pl) :
// les ressources de cette ligne comptent « par » ce badge. Les badges sans _sm.pl gardent l'ancienne ligne « par badge »
// unique (anciens projets, import, générateur), dessinée en dernier.
// Renvoie { fixed: [ressources fixes], groups: [{ ln, per: [ressources], tg: [badges] }] } pour une rangée.
function perGroups(box, row, mainList) {
  var mem = members(box).map(L).filter(function (m) { return m && m._sm && rowKey(m) === row; });
  var main = (mainList || mem.filter(function (m) { return !perItem(m) && !isOrL(m); })).slice().sort(function (a, b) { return (a._sm.o || 0) - (b._sm.o || 0); });
  var tg = mem.filter(perItem).sort(function (a, b) { return (a._sm.o || 0) - (b._sm.o || 0); });
  var newTg = tg.filter(function (m) { return m._sm.pl !== undefined; }), legTg = tg.filter(function (m) { return m._sm.pl === undefined; });
  var pls = []; newTg.forEach(function (m) { if (pls.indexOf(m._sm.pl) < 0) pls.push(m._sm.pl); });
  if (box._slashLn && box._slashLn.row === row && pls.indexOf(box._slashLn.ln) < 0) pls.push(box._slashLn.ln);
  pls.sort(function (a, b) { return a - b; });
  var onPl = function (m) { return pls.indexOf(m._sm.ln || 0) >= 0; };
  var rest = main.filter(function (m) { return !onPl(m); }), groups = [];
  pls.forEach(function (k) { groups.push({ ln: k, per: main.filter(function (m) { return (m._sm.ln || 0) === k; }), tg: newTg.filter(function (m) { return m._sm.pl === k; }) }); });
  var leg = [];
  if (legTg.length || box._slash === row) { leg = perSet(box, row, rest); groups.push({ ln: null, per: leg, tg: legTg }); }
  return { fixed: rest.filter(function (m) { return leg.indexOf(m) < 0; }), groups: groups };
}
// « / » dans une boîte : les badges ajoutés ensuite se placent derrière, sur la ligne « par badge » (points 5 et 6).
function slashInto(box, row, slashId) {
  sid(box); adoptInto(box);
  if (slashId) removeLayer(slashId);
  box._slash = row || "pos";
  arrangeProd(box); if (box._inReq) arrangeReq();
  // La boîte reste « active » : le badge cliqué ensuite rejoint la boîte, derrière le « / ».
  if (!selectedLayerId || !L(selectedLayerId)) selectId(idOf(box));
}
// Point 31 (13 décembre) : « / » cliqué avec une ressource de la boîte sélectionnée : il se place juste après ELLE,
// sur sa ligne. Les autres ressources de cette ligne passent sur la ligne suivante. Le badge cliqué ensuite va derrière le « / ».
function slashAfter(box, res, slashId) {
  sid(box); adoptInto(box);
  if (slashId) removeLayer(slashId);
  var row = rowKey(res), k = res._sm.ln || 0;
  var others = members(box).map(L).filter(function (m) { return m !== res && rowKey(m) === row && !perItem(m) && !isOrL(m) && (m._sm.ln || 0) === k; });
  if (others.length) {
    members(box).map(L).forEach(function (m) { if (rowKey(m) === row && (m._sm.ln || 0) > k) { m._sm.ln = (m._sm.ln || 0) + 1; if (m._sm.pl !== undefined) m._sm.pl += 1; } });
    others.forEach(function (m) { m._sm.ln = k + 1; m._sm.lnMan = true; });
  }
  res._sm.ln = k; res._sm.lnMan = true;
  // Une ligne qui porte déjà ses badges : le « / » y est déjà, rien à ajouter.
  if (!members(box).map(L).some(function (m) { return perItem(m) && rowKey(m) === row && m._sm.pl === k; })) box._slashLn = { row: row, ln: k };
  arrangeProd(box); if (box._inReq) arrangeReq();
  selectId(idOf(res));
}
E.slashAfter = slashAfter;
// Badge déplacé dans la boîte : il compte pour la ressource juste à sa gauche (M€ / Microbe ou acier / Microbe…).
// Une ressource déplacée sur la ligne du « / » passe « par badge », remontée sur la ligne fixe, elle redevient fixe.
function perFromDrop(box, l, r) {
  var row = l._sm.row === "neg" ? "neg" : "pos";
  var main = members(box).map(L).filter(function (m) { return !perItem(m) && !isOrL(m) && (m._sm.row === "neg" ? "neg" : "pos") === row; });
  if (!main.length || isOrL(l)) return;
  if (perItem(l)) {
    var left = r.x, best = null;
    main.forEach(function (m) {
      var d = Math.abs(left - (m.x + m.width)) + Math.abs((r.y + r.h / 2) - (m.y + m.height / 2)) * 0.6;
      if (!best || d < best.d) best = { m: m, d: d };
    });
    box._perAll = false;
    main.forEach(function (m) { m._sm.per = m === best.m; });
  } else if (members(box).map(L).some(function (m) { return perItem(m) && (m._sm.row === "neg" ? "neg" : "pos") === row; })) {
    var tg = members(box).map(L).filter(perItem)[0];
    // On fige d'abord ce qui est affiché (ressource « par badge » par défaut = la dernière).
    var cur = perSet(box, row);
    main.forEach(function (m) { m._sm.per = cur.indexOf(m) >= 0; }); box._perAll = false;
    var perLineY = tg.y + tg.height / 2, cy = r.y + r.h / 2;
    var others = main.filter(function (m) { return m !== l; });
    var fixedY = null; others.forEach(function (m) { if (!m._sm.per && Math.abs(m.y + m.height / 2 - perLineY) > 10) fixedY = m.y + m.height / 2; });
    if (fixedY === null) fixedY = perLineY - box.height;   // pas encore de ligne fixe : au-dessus du « / »
    var toPer = Math.abs(cy - perLineY) < Math.abs(cy - fixedY);
    if (!toPer && main.filter(function (m) { return m._sm.per && m !== l; }).length === 0 && main.length === 1) toPer = true;
    l._sm.per = toPer;
    // Il faut toujours au moins une ressource « par badge » : si on retire la seule, c'est la voisine qui le devient.
    if (!toPer && !others.some(function (m) { return m._sm.per; })) { if (others.length) others[others.length - 1]._sm.per = true; else l._sm.per = true; }
  }
}
function leaveProd(l) {
  var box = boxOf(l); if (!box) return;
  l._sm.g = ""; l._sm.row = "pos"; delete l._sm.pl;
  arrangeProd(box); if (box._inReq) arrangeReq();
}
// Où tombe une icône lâchée dans la boîte : au-dessus de la limite = baisse, en dessous = hausse.
// Sans aucune baisse, seule la bande du haut (un quart) crée une baisse.
function splitY(box) { return box._splitRel != null ? box.y + box._splitRel : box.y + box.height / 2; }
function rowAt(box, y) { return y < splitY(box) ? "neg" : "pos"; }
E.afterAddProduction = function (id, box) {
  if (E.quiet) return;
  sid(box);
  if (E.dropping) return;
  if (!vertical() && hzFam() && E.hzAfterAddProduction(id, box)) return;
  box.width = 110; box.height = 110;
  // Session 4, point 102 : encadré de prérequis cliqué (ou une de ses icônes sélectionnée) -> la boîte va dans l'encadré ;
  // zone active à gauche / à droite d'une flèche -> la boîte va dans la rangée.
  var ps = selectedLayerId && selectedLayerId !== id ? L(selectedLayerId) : null, zn = !ps ? E.zone : null, rb = reqBoxLayer();
  if (vertical() && rb && ((zn && zn.k === "req") || (ps && (ps._inReq || ps.role === "req")))) { E.afterDropBox(id, box, rb.x + rb.width / 2, rb.y + rb.height / 2); return; }
  if (vertical() && zn && zn.k === "row" && BLUE_TOP[E.templateName()] && zoneRowPlace(id, box, zn)) { arrangeProd(box); E.layoutTopRows(); return; }
  if (vertical()) placeInBody(id);
  arrangeProd(box);
  fixDescription();
};
E.afterDropBox = function (id, box, x, y) {
  if (E.quiet || !box) return;
  sid(box);
  var rb = reqBoxLayer();
  if (inVPCircle(x, y) && !(rb && inBox(rb, x, y)) && setBoxInVP(id)) { /* session 7, point 246 */ }
  else if (rb && inBox(rb, x, y)) { box._inReq = true; box._auto = false; moveAbove(id, idOf(rb)); ensureReqText(); arrangeProd(box); arrangeReq(); }
  else { box.width = 110; box.height = 110; box.x = Math.round(x - 55); box.y = Math.round(y - 55); arrangeProd(box); }
  E.refreshTexts(); fixDescription();
};
// Appelé au début de chaque dessin : les icônes suivent leur boîte, et une boîte redimensionnée à la main passe en mode manuel.
function followBox(b) {
  members(b).forEach(function (mid) { var m = L(mid); if (m._rx !== undefined) { m.x = b.x + m._rx; m.y = b.y + m._ry; } });
  b._px = b.x; b._py = b.y;
}
E.sync = function () {
  if (E.quiet) return;
  if (E.suivreSansAimant) { if (magnetOff()) { E.suivreSansAimant(); return; } E.oublierPositions(); }   // points 258 et 259
  ids().forEach(function (id) {
    var b = L(id); if (!b || b.type !== "production" || !b._sid) return;
    if (b._aw !== undefined && !b._inReq && (b.width !== b._aw || b.height !== b._ah)) { b._manual = true; delete b._manSig; arrangeProd(b); return; }
    if (b._manual && b._manSig === undefined) b._manSig = contenuProd(b);   // point 658 : ancien fichier
    if (b._px !== undefined && (b.x !== b._px || b.y !== b._py)) followBox(b);
  });
  var rb = reqBoxLayer();
  if (rb && rb._px !== undefined && (rb.x !== rb._px || rb.y !== rb._py)) arrangeReq();
  var v0 = vpCircle();
  var vpI0 = vpIcons(); if (vpI0.length) ensureVPFor();   // ancien projet : pastille « 1 » + icône -> « 1/ » (point 245)
  vpI0.forEach(function (l) { if (v0 && (l._vpx !== v0.x || l._vpy !== v0.y || (l._vpSig !== undefined && l._vpSig !== vpSig()))) fitVP(l); });
  // Un dessin peut arriver avant que asterisque-modes.js soit chargé (image chargée très tôt à la reprise).
  if (typeof followAsterisks === "function") followAsterisks();
};

// ---------- Pendant un glisser : la boîte montre ses deux zones (baisse en haut, hausse en bas) ----------
E.hover = null;
E.dragHover = function (x, y, idx) {
  var b = idx !== null && idx !== undefined ? blockList[idx] : null;
  var ok = b && (SM_CATS[b.putUnder] || (b.putUnder === "misc" && SM_MISC[b.src]));
  var nh = ok ? { x: x, y: y, per: !(b.putUnder === "resources" || b.putUnder === "misc") || !(typeof PROD_OF !== "undefined" && PROD_OF[b.src]) } : null;
  if (JSON.stringify(nh) === JSON.stringify(E.hover)) return;
  E.hover = nh; drawProject();
};
function drawHover(ctx) {
  if (magnetOff()) return;   // point 259 : aimant coupé, rien ne s'accroche : aucune zone de dépôt annoncée
  if (typeof drawInsertion === "function") drawInsertion(ctx);   // audit G2 (js/ergo/insertion.js)
  var pt = E.hover;
  if (!pt && typeof layerToDrag !== "undefined" && layerToDrag && !resizeHandle && canSmart(layerToDrag) && $("cmcanvas").classList.contains("dragging")) {
    pt = { x: layerToDrag.x + layerToDrag.width / 2, y: layerToDrag.y + layerToDrag.height / 2 };
  }
  if (!pt) return;
  var b = prodBoxAt(pt.x, pt.y); if (!b) return;
  // Session 7, point 223 : la ligne visée s'éclaire (barre verticale = place de l'icône) ; entre deux lignes, « Nouvelle ligne ici ».
  var dragL = typeof layerToDrag !== "undefined" && layerToDrag && $("cmcanvas").classList.contains("dragging") ? layerToDrag : null;
  var tl = !(dragL && isOrL(dragL)) ? prodLineTarget(b, pt.x, pt.y, dragL) : null;
  // Point 32 : un badge ne peut viser qu'une ligne de ressources (il fait « ressources / badge ») ; ailleurs, comportement habituel.
  if (tl && ((dragL && perItem(dragL)) || (!dragL && pt.per)) && (tl.kind !== "line" || !(tl.items || []).some(function (m) { return !perItem(m) && !isOrL(m); }))) tl = null;
  if (tl && !tl.per) {
    ctx.save(); ctx.shadowColor = "#000"; ctx.shadowBlur = 4;
    ctx.font = "bold 13px Roboto, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    if (tl.kind === "line") {
      var lh = tl.h * 1.1;
      ctx.fillStyle = "rgba(40,170,60,0.30)"; ctx.fillRect(b.x, tl.cy - lh / 2, b.width, lh);
      ctx.strokeStyle = "#E8A838"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(tl.bx, tl.cy - lh / 2); ctx.lineTo(tl.bx, tl.cy + lh / 2); ctx.stroke();   // barre dorée (audit G2)
      ctx.fillStyle = "#ffffff"; ctx.fillText("Ajouter sur cette ligne", b.x + b.width / 2, tl.cy - lh / 2 - 10);
    } else {
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3; ctx.setLineDash([8, 5]);
      ctx.beginPath(); ctx.moveTo(b.x - 10, tl.y); ctx.lineTo(b.x + b.width + 10, tl.y); ctx.stroke();
      ctx.fillStyle = "#ffffff"; ctx.fillText("Nouvelle ligne ici", b.x + b.width / 2, tl.y + (tl.y < b.y + b.height / 2 ? -11 : 11));
    }
    ctx.restore();
    return;
  }
  if (tl && tl.per) return;
  var nl = newLineAt(b, pt.y);
  if (nl) {
    var yb = nl === "below" ? b.y + b.height + 4 : b.y - NEWLINE_BAND + 4;
    ctx.save(); ctx.fillStyle = "rgba(40,170,60,0.35)"; ctx.fillRect(b.x, yb, b.width, NEWLINE_BAND - 8);
    ctx.strokeStyle = "#ffffff"; ctx.setLineDash([6, 4]); ctx.lineWidth = 2; ctx.strokeRect(b.x, yb, b.width, NEWLINE_BAND - 8);
    ctx.font = "bold 13px Roboto, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#ffffff"; ctx.shadowColor = "#000"; ctx.shadowBlur = 4;
    ctx.fillText("Nouvelle ligne", b.x + b.width / 2, yb + (NEWLINE_BAND - 8) / 2); ctx.restore();
    return;
  }
  var mg = prodMargin(b), half = Math.round(splitY(b) - b.y), rest = b.height - half, top = pt.y < b.y + half;
  ctx.save();
  ctx.fillStyle = top ? "rgba(220,40,40,0.45)" : "rgba(220,40,40,0.18)"; ctx.fillRect(b.x, b.y - mg, b.width, half + mg);
  ctx.fillStyle = top ? "rgba(40,170,60,0.18)" : "rgba(40,170,60,0.45)"; ctx.fillRect(b.x, b.y + half, b.width, rest + mg);
  ctx.strokeStyle = "#ffffff"; ctx.setLineDash([5, 4]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b.x, b.y + half); ctx.lineTo(b.x + b.width, b.y + half); ctx.stroke();
  var fs = Math.max(12, Math.min(20, Math.round(b.height / 6)));
  ctx.font = "bold " + fs + "px Roboto, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "#000"; ctx.shadowBlur = 4;
  // Session 4, point 113 : la ligne ne décide plus du signe (boutons − / + de chaque icône).
  ctx.fillText(b._geo && b._geo.length ? "Ajouter ici" : "Déposer dans la boîte", b.x + b.width / 2, b.y + b.height / 2);
  ctx.restore();
}

// ---------- Pastille ◀ n ▶ sous l'icône sélectionnée ----------
var GP_STEP = { oxygen: 1, temperature: 2, venus: 2 }, GP_MIN = { oxygen: 0, temperature: -30, venus: 0 }, GP_MAX = { oxygen: 14, temperature: 8, venus: 30 };
function gpDefault(l) {
  var isMax = reqBoxLayer() && src(reqBoxLayer()) === "max_big", s = src(l);
  return s === "temperature" ? -10 : s === "oxygen" ? (isMax ? 4 : 5) : (isMax ? 8 : 6);
}
function vpValue(l) { ensureSm(l); if (l._sm.v === undefined) l._sm.v = 1; return l._sm.v; }
function vpLabel(l) { return String(vpValue(l)); }
function gpValue(l) { ensureSm(l); if (l._sm.v === undefined) l._sm.v = gpDefault(l); return l._sm.v; }
function gpLabel(l) {
  var v = gpValue(l), s = src(l);
  return s === "temperature" ? (v > 0 ? "+" : "") + v + "°C" : v + "%";
}
function reflow(l) {
  if (l._inVP) { fitVP(l); return; }
  vertSync(l);   // point 217
  var box = boxOf(l);
  if (box) { arrangeProd(box); if (box._inReq) arrangeReq(); }
  else if (l._inReq) arrangeReq();
  else {
    var cx = l.x + l.width / 2, wasAuto = stillAuto(l);
    l.width = smartWidth(l); l.x = Math.round(cx - l.width / 2);
    if (wasAuto) { l._ax = l.x; l._ay = l.y; relayoutAuto(); }
  }
}
// Point 332 (24 décembre 2026) : pièce M€ d'une boîte de production : ◀ continue aussi sous 1 (1, 0, −1, −2…, point 694) ; le signe reste devant la
// pièce (choix du point 279) et le compteur l'écrit.
function mcBoite(l) { var b = l && boxOf(l); return !!(b && !b._inReq && smKind(l) === "mc" && !l._inVP && !l._vpOne && !(l._sm && l._sm.x) && !perItem(l)); }
// bouton : vrai pour ◀ ▶ de la barre sous l'icône. Un clic sur ◀ n'enlève jamais l'icône (touche Suppr pour l'enlever).
E.changeN = function (id, d, bouton) {
  var l = L(id); if (!l) return;
  ensureSm(l);
  if (!l._sm) return;   // audit A4 (31 décembre 2026) : élément sans compteur (badge de la zone badge, plaque « Objectif ») : rien à changer, pas de plantage
  // Point 694 : … 2, 1, 0, −1, −2… partout (remplace « jamais 0 » des points 279, 332 et 652).
  if (bouton && mcSuite(l)) {
    var signeDevant = !boxOf(l) && !l._inReq && l._sm.neg && !l._sm.negIn;   // « − » devant la pièce : ◀ ▶ règle le nombre écrit dedans
    if (signeDevant) mcEcrire(l, -Math.max(0, (l._sm.n || 1) + d)); else mcEcrire(l, mcValeur(l) + d);
  } else if (l._inReq && smKind(l) === "mc" && !boxOf(l) && mcPerdu(l)) {   // chiffre tapé au clavier : le signe reste
    var p0 = mcPerdu(l) ? -(l._sm.n || 1) : (l._sm.n || 1), p1 = p0 + d;
    if (p0 > 0 && p1 <= 0) p1--; else if (p0 < 0 && p1 >= 0) p1++;
    l._sm.n = Math.min(99, Math.abs(p1)); if (p1 < 0) l._sm.perdu = true; else delete l._sm.perdu;
    arrangeReq();
  } else if (bouton && d < 0 && !l._inVP && smKind(l) !== "gen" && smKind(l) !== "vp" && !(smKind(l) === "gp" && l._inReq) &&
    (l._sm.x ? l._sm.x !== "0" : (l._sm.n || 1) <= 1 && l._inReq)) {
    toast(l._sm.x ? "X est la plus petite valeur. Pour enlever l’icône : touche Suppr." : "1 est la plus petite valeur. Pour enlever l’icône : touche Suppr."); return;
  } else if (smKind(l) === "gen") {
    // Génération : 0 = « Génération » (chaque génération), puis 1, 2, 3… ; dans l'encadré de prérequis, 1 au minimum.
    l._sm.v = Math.max(l._inReq ? 1 : 0, Math.min(20, genValue(l) + d));
    reflow(l); if (l._inReq) arrangeReq();
  } else if (smKind(l) === "gp" && l._inReq) {
    var s = src(l), v = gpValue(l) + d * (GP_STEP[s] || 1);
    l._sm.v = Math.max(GP_MIN[s], Math.min(GP_MAX[s], v));
    arrangeReq();
  } else if (smKind(l) === "vp") {
    l._sm.v = Math.max(-20, Math.min(40, vpValue(l) + d));
    arrangeReq();
  } else if (mcNegInOk(l) && !l._sm.x && (mcNegIn(l) || (!l._sm.neg && (l._sm.n || 1) + d <= 0))) {
    // Point 279 : la pièce M€ continue sous 1 : 1, −1, −2, −3… (pas de 0), le nombre négatif écrit dans la pièce.
    var v0 = mcNegIn(l) ? -(l._sm.n || 1) : (l._sm.n || 1), v1 = v0 + d;
    if (v0 > 0 && v1 <= 0) v1--; else if (v0 < 0 && v1 >= 0) v1++;
    l._sm.n = Math.min(99, Math.abs(v1));
    if (v1 < 0) { l._sm.neg = true; l._sm.negIn = true; delete l._sm.pos; } else { l._sm.neg = false; delete l._sm.negIn; }
    reflow(l); if (topRowOf(l)) E.layoutTopRows();
  } else if ((smKind(l) === "mc" || smKind(l) === "icon") && !l._inReq && !l._inVP && (l._sm.x || ((l._sm.n || 1) + d <= 0 && d < 0))) {
    // En dessous de 1 on passe à X (puis le menu propose 2X, X+2, ?, −X) ; au-dessus de X on revient à 1.
    // M€ (point 32), puis toutes les icônes : ressources, tuiles, cartes, badges, dans une boîte ou une rangée (point 44).
    // Point 74 (14 décembre) : prérequis de production (boîte dans l'encadré) : … 2, 1, 0, X.
    var reqBox = boxOf(l) && boxOf(l)._inReq;
    if (reqBox && !l._sm.x && d < 0) { l._sm.x = "0"; reflow(l); }
    else if (reqBox && l._sm.x === "X" && d > 0) { l._sm.x = "0"; reflow(l); }
    else if (l._sm.x && d > 0) { delete l._sm.x; l._sm.n = 1; reflow(l); }
    else if (reqBox && l._sm.x === "0" && d < 0) { l._sm.x = "X"; reflow(l); }
    else if (l._sm.x && d < 0) { var bx1 = boxOf(l); removeLayer(id); deselectAll(); if (bx1) { arrangeProd(bx1); if (bx1._inReq) arrangeReq(); } else relayoutAuto(); if (BLUE_TOP[E.templateName()]) E.layoutTopRows(); }
    else { l._sm.x = "X"; reflow(l); }
  } else {
    var n = (l._sm.n || 1) + d;
    if (n <= 0) {
      var box = boxOf(l), inReq = l._inReq;
      removeLayer(id); deselectAll();
      if (box) { arrangeProd(box); if (box._inReq) arrangeReq(); } else if (inReq) arrangeReq(); else relayoutAuto();
    } else { l._sm.n = n; reflow(l); }
  }
  E.refreshTexts(); fixDescription();
  drawProject(); saveToHistory();
};
// Session 6, point 203 : une icône posée ou sélectionnée prend directement le nombre tapé au clavier (pavé numérique
// compris). Deux chiffres tapés vite à la suite font un nombre à deux chiffres (1 puis 2 = 12). Les flèches du clavier
// gardent leur rôle (déplacer l'élément).
var _digitBuf = { id: null, t: 0, s: "" };
document.addEventListener("keydown", function (ev) {
  if (!/^[0-9]$/.test(ev.key) || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  var tg = ev.target, tn = tg && tg.tagName;
  if (tn === "INPUT" || tn === "TEXTAREA" || tn === "SELECT" || (tg && tg.isContentEditable)) return;
  var id = selectedLayerId, l = id ? L(id) : null;
  if (!l || l.type !== "block" || !canSmart(l)) return;
  var k = smKind(l); if (k !== "mc" && k !== "icon" && k !== "vp" && k !== "gen") return;
  var now = Date.now();
  if (_digitBuf.id !== id || now - _digitBuf.t > 900) _digitBuf.s = "";
  _digitBuf.id = id; _digitBuf.t = now; _digitBuf.s = (_digitBuf.s + ev.key).slice(-2);
  var v = parseInt(_digitBuf.s, 10); if (isNaN(v)) return;
  ev.preventDefault();
  ensureSm(l);
  if (k === "vp") { E.changeN(id, v - vpValue(l)); return; }
  if (k === "gen") { E.changeN(id, v - genValue(l)); return; }
  if (v < 1) {   // « 0 » seul ne supprime pas l'icône ; point 694 : il s'écrit dans une pièce M€
    if (k === "mc" && !l._inVP && !l._vpOne && (mcSuite(l) || l._sm.x || (boxOf(l) && boxOf(l)._inReq))) { delete l._sm.x; mcEcrire(l, 0); E.refreshTexts(); fixDescription(); drawProject(); saveToHistory(); }
    return;
  }
  if (l._sm.x) { delete l._sm.x; l._sm.n = 1; }
  if (mcNegIn(l) || mcPerdu(l)) { E.changeN(id, (l._sm.n || 1) - v); return; }   // point 279 : le signe reste, le nombre change
  E.changeN(id, v - (l._sm.n || 1));
});
E.toggleSm = function (id, what) {
  var l = L(id); if (!l) return;
  if (l.type === "production") {   // signe « − » / « + » devant une boîte de production (point 40 m)
    var sg = what === "neg" ? "-" : what === "pos" ? "+" : "";
    l._sign = l._sign === sg ? "" : sg;
    reflowAround(l); E.refreshTexts(); fixDescription(); drawProject(); saveToHistory(); return;
  }
  ensureSm(l);
  // Icône d'une boîte de production : son propre signe (session 4, point 113).
  var pbx = boxOf(l);
  if (pbx && (what === "neg" || what === "pos")) {
    var want = what === "neg" ? "-" : "+";
    if (what === "neg" && mcNegIn(l)) l._sm.psg = "-";   // point 626 : le moins sort de la pièce et passe devant
    else l._sm.psg = prodSign(l) === want ? "" : want;
    delete l._sm.negIn;
    arrangeProd(pbx); if (pbx._inReq) arrangeReq();
    E.refreshTexts(); fixDescription(); drawProject(); saveToHistory(); return;
  }
  if (what === "neg" && mcNegIn(l)) delete l._sm.negIn;   // point 279 : le moins sort de la pièce et passe devant
  else if (what === "neg") { l._sm.neg = !l._sm.neg; delete l._sm.negIn; if (l._sm.neg) l._sm.pos = false; }
  else if (what === "pos") { delete l._sm.negIn; l._sm.pos = !l._sm.pos; if (l._sm.pos) l._sm.neg = false; }
  else if (what === "obg") { l.obg = !l.obg; if (l.obg && !l.obgSize) l.obgSize = obgDefaut(l); syncCardObg(l); }
  reflow(l);
  E.refreshTexts(); fixDescription();
  drawProject(); saveToHistory();
};
// Point 197 : Fond jaune mis / retiré. Coupé, le bonus d'adjacence disparaît avec lui (le choix de bonus est oublié).
E.setFondJaune = function (id, on) {
  var l = L(id); if (!l) return; ensureSm(l);
  if (on) l._sm.fj = true; else { delete l._sm.fj; delete l._sm.fjb; }
  reflow(l); if (!boxOf(l) && !l._inReq && topRowOf(l)) E.layoutTopRows();
  E.refreshTexts(); fixDescription();
  drawProject(); saveToHistory();
};
// Réglage d'une option de l'icône (symbole, coût minimal, payable avec, valeur X).
E.setSm = function (id, key, val) {
  var l = L(id); if (!l) return;
  ensureSm(l);
  if (key === "x" && val && l._sm.negIn) { delete l._sm.negIn; delete l._sm.neg; }   // point 279
  if (val === "" || val === null || val === undefined || val === 0) delete l._sm[key]; else l._sm[key] = val;
  if (key === "aff") { delete l._affPlace; delete l._sm.chiffre; }   // choisi à la main : « Harmoniser » ne le défait plus (point 243)
  // Tuile marquée X (une de vos tuiles) : l'astérisque « Ordre Hermétique » posée d'office n'a plus lieu d'être (points 78 et 79).
  if (key === "own" && val) astsOf(l).forEach(function (a) { if (a._ast && a._ast.h78 && !a._ast.rule) removeLayer(idOf(a)); });
  if (key === "adj" && typeof syncAdjAst === "function") syncAdjAst(l);   // audit des textes 16 : astérisque de la tuile collée
  // Point 298 : la limite « (N MAX) » s'ajoute sur le côté : l'icône ne bouge pas.
  var mx0 = key === "max" && !boxOf(l) && !l._inReq && !stillAuto(l) ? { x: l.x, w: Number(l.width) || 0, left: maxOnLeft(l) } : null;
  reflow(l);
  if (mx0) l.x = Math.round(mx0.left ? mx0.x + mx0.w - l.width : mx0.x); if (!boxOf(l) && !l._inReq && topRowOf(l)) E.layoutTopRows();
  E.refreshTexts(); fixDescription(); followAsterisks();
  drawProject(); saveToHistory();
};
// Symboles d'une carte (point 43) : un clic ajoute le symbole (2 au plus, le 3ᵉ remplace le 2ᵉ), un 2ᵉ clic le retire.
E.pickSub = function (id, v) {
  var l = L(id); if (!l) return; ensureSm(l);
  var list = subList(l), i = list.indexOf(v);
  if (i >= 0) list.splice(i, 1); else if (list.length < 2) list.push(v); else list[1] = v;
  E.setSubs(id, list);
};
E.setSubs = function (id, list) {
  var l = L(id); if (!l) return; ensureSm(l);
  if (list[0]) l._sm.sub = list[0]; else delete l._sm.sub;
  if (list[1]) l._sm.sub2 = list[1]; else { delete l._sm.sub2; delete l._sm.subOr; }
  E.setSm(id, "_", "");
};
// Une boîte de production a changé de largeur (signe ajouté) : la rangée se réarrange.
function reflowAround(l) {
  if (stillAuto(l)) { relayoutAuto(); fixDescription(); }
  else if (topRowOf(l)) E.layoutTopRows();
}
// Bouton ✱ de la barre : ajoute une astérisque à l'icône (et ouvre son menu de règles), ou la retire (point 20).
E.toggleAst = function (id) {
  var l = L(id); if (!l) return;
  var list = astsOf(l);
  if (list.length) {
    ecrireRegle(l, list[0], function () {
      list.forEach(function (a) { var rule = a._ast ? a._ast.rule : ""; removeLayer(idOf(a)); astRemoved(l, rule); });
      reflowFor(l); if (typeof reflow === "function" && l._sm) reflow(l);
    });
    return;
  }
  var ai = idxOf("misc", "asterisc"); if (ai < 0) return;
  E.quiet = true; var a = addBlock(ai); E.quiet = false;
  var aid = idOf(a);
  attachAsterisk(aid, l, false, true);
  E.refreshTexts(); fixDescription();
  deselectAll(); selectId(aid);
  drawProject(); saveToHistory();
  try { updateAstMenu(); } catch (e) { console.warn("[TM]", e); }
};
function costStepper(id, l) {
  // Session 3, point 97 : juste deux flèches de part et d'autre de l'hexagone du prix (le chiffre change dans l'hexagone).
  var el = stepperEl(), cur = parseInt(String(l.data || "").trim(), 10); if (!(cur >= 0)) cur = 0;
  var key = "cost|" + id;
  if (el._key !== key) {
    el._key = key; el.innerHTML = ""; el._subFor = id;
    function b(t, title, d) { var x = document.createElement("button"); x.type = "button"; x.textContent = t; x.title = title; x.addEventListener("click", function (e) { e.stopPropagation(); var t0 = String(L(id).data || "").trim(), c0 = /^x$/i.test(t0) ? "X" : (parseInt(t0, 10) || 0); E.applyCost(E.costStep(c0, d)); E.updateStepper(); try { window.TMAssist && TMAssist.tick(); } catch (e2) { console.warn("[TM]", e2); } }); el.appendChild(x); }
    b("◀", "Prix plus bas (−1 M€ ; après 0 : coût variable X)", -1);
    var gap = document.createElement("span"); gap.className = "sm-costgap"; el.appendChild(gap);
    b("▶", "Prix plus haut (+1 M€)", 1);
  }
  el.classList.add("sm-cost");
  if (el._fige && el._posFor === id) { el.style.display = "flex"; el._aRecaler = true; return; }   // point 277
  el._posFor = id;
  var cv = $("cmcanvas"), r = rectOf(l), sc = (cv.offsetWidth || cv.width) / cv.width;
  var HEX = 118, cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  el.style.display = "flex";
  var g = el.querySelector(".sm-costgap"); if (g) g.style.width = Math.round(HEX * sc) + "px";
  el.style.left = Math.round(cv.offsetLeft + cx * sc - el.offsetWidth / 2) + "px";
  el.style.top = Math.round(cv.offsetTop + cy * sc - el.offsetHeight / 2) + "px";
}
function stepperEl() {
  var el = $("sm-stepper");
  if (!el) {
    el = document.createElement("div"); el.id = "sm-stepper";
    el.addEventListener("mousedown", function (e) { if (e.target && e.target.tagName === "SELECT") { e.stopPropagation(); return; } e.stopPropagation(); e.preventDefault(); });
    // Point 277 (16 décembre) : tant que la souris est sur la barre, elle ne bouge plus (◀ et ▶ restent sous la souris même
    // si la valeur change la largeur de l'icône ou de la case du prérequis) ; elle se recale quand la souris la quitte.
    el.addEventListener("mouseenter", function () { el._fige = true; });
    el.addEventListener("mouseleave", function () { el._fige = false; if (el._aRecaler) { el._aRecaler = false; E.updateStepper(); } });
    var wrap = $("canvas-main-wrap") || document.body;
    if (getComputedStyle(wrap).position === "static") wrap.style.position = "relative";
    wrap.appendChild(el);
  }
  return el;
}
// Bonhomme « autre joueur » : blanc sur fond gris (inactif), rouge quand il est actif (point 81, 14 décembre).
var SVG_FJ = '<svg viewBox="0 0 14 16" aria-hidden="true"><path d="M7 0.5l6.2 3.6v7.2L7 14.9 0.8 11.3V4.1z" fill="#ffe500" stroke="#b08c00" stroke-width="1"/></svg>';   // point 197
var SVG_PLAYER = '<svg viewBox="0 0 14 16" aria-hidden="true"><circle cx="7" cy="4" r="3.3"/><path d="M1 16c0-4.2 2.7-7 6-7s6 2.8 6 7z"/></svg>';
var SUB_TAGS = ["building", "space", "science", "power", "earth", "jovian", "venus", "plant", "microbe", "animal", "city", "event", "mars", "moon", "wild"];
var SUB_OTHER = [["event", "Carte Événement"], ["blue", "Carte bleue"], ["green", "Carte verte (automatisée)"], ["req", "Carte avec un prérequis"], ["notag", "Carte sans badge"], ["floater", "Carte avec une ressource flotteur"], ["multitag", "Badge différent"]];
var SUB_RES = ["floater", "animal", "microbe", "science", "asteroid", "fighter", "data", "radiation", "disease", "plant", "heat", "power", "steel", "titanium", "megacredit"];
var SUB_TILES = ["city", "greenery", "ocean", "special"];
// Icônes qui reçoivent le bouton ✱ : tout le corps de carte et les boîtes de production, jamais la case de prérequis.
function astBtnOk(l) {
  if (!l || !vertical() || l._inReq || isAst(l)) return false;
  if (l.type === "production") return !l._inReq;
  if (l.type !== "block") return false;
  if (cat(l) === "VPs") return src(l) !== "vp_bg" && !l._pvLibre;
  return canSmart(l);
}
E.updateStepper = function () {
  try { updateAstMenu(); updateSidebarForTemplate(); } catch (e) { console.warn("[TM]", e); }
  var el = $("sm-stepper"), id = selectedLayerId, l = id ? L(id) : null;
  var dragging = $("cmcanvas") && $("cmcanvas").classList.contains("dragging");
  // Session 3, point 86 : clic sur le prix de la carte -> ◀ prix ▶.
  if (l && !dragging && l.type === "text" && id === roles().cost) { costStepper(id, l); return; }
  // Pas de pastille sur un badge posé dans les emplacements en haut à droite (seulement dans le corps, la case de prérequis ou une boîte de production).
  var topTag = l && cat(l) === "tags" && !l._inReq && !boxOf(l) && inTagZone(l.x + l.width / 2, l.y + l.height / 2);
  var smartOk = l && canSmart(l) && !(smKind(l) === "one" && !(blockList[l.iNum] && blockList[l.iNum].otherbg) && !astBtnOk(l));
  var pvL = !!(l && l._pvLibre && E.pvLibreBarre);   // point 120 : petite barre de l'icône PV libre
  var barL = l && !l._inReq && estPvInconnu(l);   // point 716 : « PV −? », bouton « Barrer »
  if (!l || l._verrou || topTag || dragging || (!pvL && !barL && !smartOk && !astBtnOk(l)) || (!pvL && !barL && !vertical() && !l._sm)) { if (el) el.style.display = "none"; return; }
  el = stepperEl(); el.classList.remove("sm-cost");
  var isBox = l.type === "production";
  if (el._subFor !== id) el._subOpen = false;
  var key = id + "|" + JSON.stringify(l._sm || {}) + "|" + JSON.stringify(l._pvLibre || 0) + "|" + !!l.obg + "|" + !!l._inReq + "|" + !!l.barre + "|" + astsOf(l).length + "|" + (l._sign || "") + "|" + !!el._subOpen;
  if (el._key !== key) {
    el._key = key; el.innerHTML = ""; el._subFor = id;
    var host = el;
    function btn(txt, title, fn, on, html) {
      var b = document.createElement("button"); b.type = "button"; if (html) b.innerHTML = txt; else b.textContent = txt; b.title = title;
      if (on) b.className = "on";
      b.addEventListener("click", function (e) { e.stopPropagation(); fn(); });
      host.appendChild(b); return b;
    }
    function sel(options, value, title, fn) {
      var s2 = document.createElement("select"); s2.title = title;
      options.forEach(function (o) { var op = document.createElement("option"); op.value = o[0]; op.textContent = o[1]; s2.appendChild(op); });
      s2.value = value;
      s2.addEventListener("change", function (e) { e.stopPropagation(); fn(s2.value); });
      s2.addEventListener("click", function (e) { e.stopPropagation(); });
      host.appendChild(s2); return s2;
    }
    if (pvL) E.pvLibreBarre(el, id, l, btn);
    if (barL) btn("Barrer", l.barre ? "Retirer la croix rouge de la pastille" : "Barrer la pastille d’une croix rouge fine", function () { basculerBarre(id); E.updateStepper(); }, !!l.barre);
    var k = isBox ? "box" : canSmart(l) ? smKind(l) : "plain";
    if (pvL) k = "pvlibre";
    var gpReq = k === "gp" && l._inReq, vpReq = k === "vp";
    var trFixed = !!(l._inReq && l._sm && (l._sm.trRef === "top" || l._sm.trRef === "bottom"));   // point 253 : pas de nombre
    if (canSmart(l) && k !== "one" && !trFixed) {
      btn("◀", gpReq || vpReq || k === "gen" ? "Baisser la valeur" : k === "mc" && l._inReq && !boxOf(l) ? "Une de moins (sous 1 : 0, puis −1, −2… = M€ perdus cette génération)" : k === "mc" && mcNegInOk(l) && mcSuite(l) && !(l._sm && l._sm.neg && !l._sm.negIn) ? "Une de moins (sous 1 : 0, puis −1, −2… écrit dans la pièce)" : mcSuite(l) && boxOf(l) ? "Une de moins (sous 1 : 0, puis −1, −2…, signe devant la pièce)" : k === "mc" ? "Une de moins (sous 1 : valeur X)" : "Une de moins", function () { E.changeN(id, -1, true); });
      var lab = document.createElement("span"); lab.className = "sm-n";
      lab.textContent = k === "gen" ? (genValue(l) ? (l._inReq ? "Gen " : "") + genValue(l) : "chaque") : gpReq ? gpLabel(l) : vpReq ? vpLabel(l) + " PV" : k === "mc" && !l._vpOne ? (mcBoite(l) && prodSign(l) === "-" && !mcNegIn(l) ? "−" : "") + mcLabel(l) : (l._sm && l._sm.x && !l._inReq) ? l._sm.x.replace("-", "−") : String((l._sm && l._sm.n) || 1);
      el.appendChild(lab);
      btn("▶", gpReq || vpReq ? "Monter la valeur" : "Une de plus", function () { E.changeN(id, 1, true); });
      // Point 279 : sous 1, la pièce passe à 0 puis −1 : la valeur X a donc son propre bouton.
      if ((mcNegInOk(l) || boxOf(l)) && mcSuite(l)) btn("X", "Valeur en lettres : X, 2X, X+2, ?…", function () { E.setSm(id, "x", "X"); }).classList.add("sm-x");
      if (k === "mc" && l._inReq && !boxOf(l)) { var pdOn = mcPerdu(l); btn("Perdus", pdOn ? "Revenir à des M€ à avoir" : "M€ perdus cette génération : « −N » dans la pièce", function () { E.setSm(id, "perdu", !pdOn); }, pdOn).classList.add("sm-perdu"); }
      // Point 626 : baisse de production écrite dans la pièce (« −1 ») ; un second clic remet le « − » devant.
      if (mcBoite(l)) { var dedans = mcNegIn(l); btn("−" + Math.max(1, l._sm && l._sm.n | 0 || 1), dedans ? "Remettre le « − » devant la pièce" : "Écrire la baisse dans la pièce M€ (« −1 »), sans signe devant", function () { E.mcBoiteNegIn(id); }, dedans).classList.add("sm-dedans"); }
      // Valeurs en lettres du M€ (point 32)
      if ((k === "mc" || k === "icon") && l._sm && l._sm.x && l._sm.x !== "0" && !l._inReq) sel(MC_X.map(function (v) { return [v, v === "-X" ? "−X" : v]; }), l._sm.x, "Valeur en lettres", function (v) { E.setSm(id, "x", v); });
    }
    // Point 298 : limite « (N MAX) » : bouton MAX, puis ◀ N ▶ pour la valeur.
    if (maxOk(l)) {
      var mxOn = maxOf(l) > 0;
      btn("MAX", mxOn ? "Retirer la limite (N MAX)" : "Ajouter une limite (N MAX) : le texte dit « jusqu’à N » ou « (maximum N) »", function () { E.setSm(id, "max", mxOn ? 0 : MAX_DEF); }, mxOn);
      if (mxOn) {
        btn("◀", "Limite plus basse", function () { E.setSm(id, "max", Math.max(MAX_MIN, maxOf(l) - 1)); });
        var mlab = document.createElement("span"); mlab.className = "sm-n sm-max"; mlab.textContent = maxOf(l) + " MAX"; el.appendChild(mlab);
        btn("▶", "Limite plus haute", function () { E.setSm(id, "max", Math.min(MAX_MAX, maxOf(l) + 1)); });
        if (k === "icon" && !boxOf(l) && l._sm.x === "X") { var mdOn = maxDit(l); btn("MAX à la place du X", mdOn ? "Remettre « X » devant l’icône, la limite en petit à droite" : "Écrire « MAX " + maxOf(l) + " » devant l’icône, à la place du « X »", function () { E.setSm(id, "maxDit", mdOn ? 0 : 1); }, mdOn); }
      }
    }
    // Point 195 (habillage 15) : bouton à 3 états, propre à cette icône : Automatique (règle officielle : de 1 à 3 icônes
    // répétées, à partir de 4 le chiffre) / Chiffre (« 3 » + une icône) / Icônes répétées. Visible dès qu'il y en a 2 ou plus.
    if (affOk(l) && (smCount(l) > 1 || l._inReq)) {
      var afM = affMode(l), afNx = smCount(l) < 2 ? (afM === "chiffre" ? "" : "chiffre") : afM === "" ? "chiffre" : afM === "chiffre" ? "icones" : "";
      var afLab = { "": "Affichage auto", chiffre: "En chiffre", icones: "En icônes" };
      btn(afLab[afM], "Affichage de la quantité : " + (afM === "" ? "automatique (" + (l._inReq && smCount(l) < 2 ? "l’icône seule" : "de 1 à 3 icônes répétées, à partir de 4 le chiffre") + ")" : afM === "chiffre" ? "forcé en chiffre + une icône" : "forcé en icônes répétées") + ". Clic : " + (afNx === "" ? "revenir à l’automatique" : afNx === "chiffre" ? "forcer le chiffre" : "forcer les icônes répétées") + ".", function () { E.setSm(id, "aff", afNx); }, !!afM).classList.add("sm-aff");
    }
    // Point 217 (habillage 18) : icônes répétées côte à côte (Horizontal) ou l'une au-dessus de l'autre (Vertical).
    if (vertOk(l)) {
      var vtOn = !!(l._sm && l._sm.vert);
      btn(vtOn ? "Vertical" : "Horizontal", "Disposition des icônes répétées : " + (vtOn ? "l’une au-dessus de l’autre" : "côte à côte") + ". Clic : " + (vtOn ? "les remettre côte à côte (horizontal)." : "les mettre l’une au-dessus de l’autre (vertical)."), function () { E.setSm(id, "vert", !vtOn); }, vtOn).classList.add("sm-vert");
    }
    // Session 8, point 253 : NT de l'encadré de prérequis comparé aux autres joueurs.
    if (l._inReq && src(l) === "TR") sel(TR_REFS.map(function (o) { return [o[0], "Comparer à : " + o[1]]; }), (l._sm && l._sm.trRef) || "", "NT comparé à un nombre ou aux autres joueurs", function (v) { E.setSm(id, "trRef", v); });
    var inBoxOrReq = !!(boxOf(l) || l._inReq);
    // Signes « − » et « + » : l'un ou l'autre (point 22), aussi devant une boîte de production (point 40 m).
    var inBx = !!boxOf(l) && !perItem(l) && k !== "gen";
    if (isBox || inBx || (canSmart(l) && !inBoxOrReq && !l._inVP && cat(l) !== "tags" && k !== "vp" && k !== "one" && k !== "gen")) {
      var on1 = isBox ? l._sign === "-" : inBx ? prodSign(l) === "-" && !mcNegIn(l) : l._sm && l._sm.neg && !mcNegIn(l), on2 = isBox ? l._sign === "+" : inBx ? prodSign(l) === "+" : l._sm && l._sm.pos;
      btn("−", isBox ? "Signe moins devant la boîte" : inBx && !mcNegIn(l) ? "Baisse de cette production (signe moins)" : mcNegIn(l) ? "Écrire le moins devant la pièce plutôt que dedans" : "Perte : la ressource est retirée (signe moins)", function () { E.toggleSm(id, "neg"); }, on1);
      btn("+", isBox ? "Signe plus devant la boîte" : inBx ? "Hausse de cette production (signe plus)" : "Gain : signe plus devant l’icône", function () { E.toggleSm(id, "pos"); }, on2);
    }
    // Fond rouge « autre joueur » partout où l'icône peut l'avoir : corps, boîte, après un « / », case de prérequis (points 25 et 27).
    var obgTitle = l._inReq ? "En jeu : compte les éléments de tous les joueurs (fond rouge)" : cat(l) === "tags" ? "Badges en jeu / des adversaires (fond rouge)" : src(l) === "card" ? "Tous vos adversaires (fond rouge)" : "Autre joueur (fond rouge)";
    if (canSmart(l) && !gpReq && !vpReq && blockList[l.iNum] && blockList[l.iNum].otherbg) btn(SVG_PLAYER, obgTitle, function () { E.toggleSm(id, "obg"); }, l.obg, true);
    // Point 197 : « Fond jaune » d'une tuile spéciale (forme jaune officielle + bonus d'adjacence posé dessous, à cheval).
    if (canSmart(l) && typeof isTuileSpeciale === "function" && isTuileSpeciale(l) && !inBoxOrReq && !l._inVP) {
      var fjOn = !!(l._sm && l._sm.fj);
      btn(SVG_FJ, fjOn ? "Fond jaune (retirer la forme jaune et le bonus d’adjacence)" : "Fond jaune : forme jaune et bonus d’adjacence sous la tuile", function () { E.setFondJaune(id, !fjOn); }, fjOn, true);
      // Point 202 : tuile bleue, logo foncé par défaut ou logo blanc.
      if (typeof tuileLogoBlancOk === "function" && tuileLogoBlancOk(l)) {
        var lbOn = !!(l._sm && l._sm.lb);
        btn("Logo blanc", lbOn ? "Logo blanc (cliquer pour revenir au logo foncé)" : "Logo blanc sur la tuile bleue (par défaut : logo foncé)", function () { E.setSm(id, "lb", !lbOn); }, lbOn);
      }
      // Habillage 14 (point 193) : tuile Radioactif, chiffre 1 ou 2 (le malus suit : −1 ou −2 M€).
      if (typeof tuileRadioactiveOk === "function" && tuileRadioactiveOk(l)) {
        var rn = radioChiffre(l);
        btn("1", "Tuile Radioactif « 1 » (malus −1 M€)", function () { E.setSm(id, "rn", 0); }, rn === 1);
        btn("2", "Tuile Radioactif « 2 » (malus −2 M€)", function () { E.setSm(id, "rn", 2); }, rn === 2);
      }
      // Habillage 14 : mini icône en haut à gauche de la tuile (ville, forêt, océan), comme sur les tuiles Arès.
      if (typeof miniTuile === "function") sel(MINI_TUILE.map(function (o) { return [o[0], "Mini icône : " + o[1]]; }), miniTuile(l), "Petite icône en haut à gauche de la tuile", function (v) { E.setSm(id, "mi", v); });
      if (fjOn) {
        var fjDef = (typeof tuileRadioactiveOk === "function" && tuileRadioactiveOk(l)) ? "megacredit:-" + radioChiffre(l) : blockList[l.iNum].adj || "-", fjCur = fondJauneSpec(l) || "-", fjOpts = FJ_CHOIX.slice();
        [fjDef, fjCur].forEach(function (v) { if (!fjOpts.some(function (o) { return o[0] === v; })) fjOpts.unshift([v, v]); });
        sel(fjOpts.map(function (o) { return [o[0], "Bonus : " + o[1] + (o[0] === fjDef ? " (officiel)" : "")]; }), fjCur, "Bonus d’adjacence posé sous la tuile", function (v) { E.setSm(id, "fjb", v === fjDef ? "" : v); });
      }
    }
    // M€ « payable avec » (point 26)
    if (k === "mc" && !inBoxOrReq) sel([["", "payable avec…"], ["steel", "(acier)"], ["titanium", "(titane)"], ["both", "(acier et titane)"]], (l._sm && l._sm.pay) || "", "Payable avec de l’acier et / ou du titane", function (v) { E.setSm(id, "pay", v); });
    // Symbole sur l'icône (points 29 et 30) : cartes (badge, carte bleue…, coût minimal) et tuiles Cité (badge Espace).
    var subOk = !l._inReq && !l._inVP && (src(l) === "card" || src(l) === "city" || src(l) === "empty" || (cat(l) === "resources" && SM_COIN[src(l)]));
    if (subOk) btn("◉", "Symbole sur l’icône", function () { el._subOpen = !el._subOpen; el._key = ""; E.updateStepper(); }, !!(l._sm && (l._sm.sub || l._sm.cost)) || el._subOpen);
    // Point 677 : carte acquise sans la payer (« FREE »), avec ou sans badge.
    if (freeOk(l)) btn("FREE", carteFree(l) ? "Retirer le bandeau « FREE »" : "Carte gratuite : bandeau « FREE » en bas de l’icône (carte acquise sans la payer)", function () { E.setSm(id, "free", !carteFree(l)); }, carteFree(l)).classList.add("sm-free");
    // Deux tuiles collées = adjacence (HydroSol, Martian Natural Mechanics), points 61 et 64.
    var adjAct = !!(l._sm && (l._sm.adj === true || (l._sm.adj !== false && topRowOf(l) && !magnetOff())));
    if (canSmart(l) && cat(l) === "tiles" && !inBoxOrReq && !l._inVP) btn("⬡⬡", "Collée à la tuile de gauche (adjacente)", function () { E.setSm(id, "adj", !adjAct); }, adjAct);
    // Session 2, point 79 : tuile vide marquée d'un X = une de vos tuiles.
    if (canSmart(l) && src(l) === "empty" && !l._inVP) btn("X", "Tuile vous appartenant (X dans la tuile)", function () { E.setSm(id, "own", !(l._sm && l._sm.own)); }, !!(l._sm && l._sm.own));
    if (astBtnOk(l)) btn("✱", astsOf(l).length ? "Retirer l’astérisque" : "Ajouter une astérisque (puis choisir sa règle)", function () { E.toggleAst(id); }, astsOf(l).length > 0);
    if (subOk && el._subOpen) {
      var cur = subList(l);
      function pick(v) { E.pickSub(id, v); }
      function on(v) { return cur.indexOf(v) >= 0; }
      var tabsRow = document.createElement("div"); tabsRow.className = "sm-row sm-tabs"; el.appendChild(tabsRow);
      var row = document.createElement("div"); row.className = "sm-row"; el.appendChild(row);
      if (cat(l) === "resources" && src(l) !== "card") {
        // Session 4, point 117 : badge en coin d'une ressource de carte (Jovien ou Vénus).
        host = row;
        btn("Aucun", "Pas de badge en coin", function () { E.setSm(id, "sub", ""); }, !cur.length);
        ["jovian", "venus"].forEach(function (t) { btn('<img src="tags/' + t + '.png" alt="">', "Badge " + TAG_FR[t] + " en coin : sur une carte " + tagCarte(t), function () { E.setSm(id, "sub", on(t) ? "" : t); }, on(t), true); });
      } else if (src(l) !== "card") {
        // Tuiles : seulement les symboles officiels (Espace sur une Cité, Lune sur une Cité ou une tuile vide), point 60.
        host = row;
        btn("Aucun", "Pas de symbole", function () { E.setSm(id, "sub", ""); }, !cur.length);
        if (src(l) === "city") btn('<img src="tags/space.png" alt="">', "Badge Espace : cité dans l’espace", function () { E.setSm(id, "sub", on("space") ? "" : "space"); }, on("space"), true);
        btn('<img src="tags/moon.png" alt="">', "Badge Lune : sur la Lune", function () { E.setSm(id, "sub", on("moon") ? "" : "moon"); }, on("moon"), true);
      } else {
        // Carte : 4 onglets, jusqu'à 2 symboles, reliés par « et » ou « ou » (point 43).
        var tab = el._subTab || "tags";
        host = tabsRow;
        [["tags", "Badges"], ["res", "Ressources"], ["tiles", "Tuiles"], ["type", "Type de carte"]].forEach(function (tb) {
          btn(tb[1], "Symboles : " + tb[1].toLowerCase(), function () { el._subTab = tb[0]; el._key = ""; E.updateStepper(); }, tab === tb[0]);
        });
        if (cur.length === 2) btn(l._sm.subOr ? "ou" : "et", "Deux symboles : « et » (les deux) ou « ou » (l’un ou l’autre, petit « / » entre eux)", function () { E.setSm(id, "subOr", !l._sm.subOr); }, true);
        if (cur.length) btn("Aucun", "Retirer les symboles", function () { E.setSubs(id, []); });
        host = row;
        if (tab === "tags") {
          SUB_TAGS.concat(["multitag"]).forEach(function (t) { btn('<img src="tags/' + t + '.png" alt="">', t === "multitag" ? "Badge différent" : "Carte avec un badge " + (TAG_FR[t] || t), function () { pick(t); }, on(t), true); });
        } else if (tab === "res") {
          SUB_RES.forEach(function (r) { var v = r === "floater" ? "floater" : "r:" + r; btn('<img src="resources/' + r + '.png" alt="">', "Carte avec un symbole " + (RES_FR[r] ? RES_FR[r][0] : r), function () { pick(v); }, on(v), true); });
        } else if (tab === "tiles") {
          SUB_TILES.forEach(function (t) { var v = "t:" + t; btn('<img src="tiles/' + t + '.png" alt="">', "Carte avec un symbole de tuile " + (TILE_FR[t] || "spéciale"), function () { pick(v); }, on(v), true); });
        } else {
          SUB_OTHER.filter(function (o) { return o[0] !== "floater" && o[0] !== "multitag"; }).forEach(function (o) {
            var ic = o[0] === "blue" ? "🟦" : o[0] === "green" ? "🟩" : o[0] === "req" ? "▱" : o[0] === "event" ? '<img src="tags/event.png" alt="">' : "⊘";
            btn(ic, o[1], function () { pick(o[0]); }, on(o[0]), true);
          });
          var cost = l._sm && l._sm.cost, le = !!(l._sm && l._sm.costLe);
          btn("M€ ≥", "Carte ayant un coût de base de N M€ ou plus (petit M€ en haut à gauche)", function () { if (cost && !le) E.setSm(id, "cost", 0); else { E.setSm(id, "costLe", 0); if (!cost) E.setSm(id, "cost", 20); } }, !!cost && !le);
          btn("M€ ≤", "Carte ayant un coût de base de N M€ ou moins (petit « ≤ » devant le M€)", function () { if (cost && le) { E.setSm(id, "cost", 0); E.setSm(id, "costLe", 0); } else { E.setSm(id, "costLe", true); if (!cost) E.setSm(id, "cost", 10); } }, !!cost && le);
          if (cost) {
            btn("◀", "Coût plus bas", function () { E.setSm(id, "cost", Math.max(1, cost - 1)); });
            var cl = document.createElement("span"); cl.className = "sm-n"; cl.textContent = cost; row.appendChild(cl);
            btn("▶", "Coût plus haut", function () { E.setSm(id, "cost", Math.min(99, cost + 1)); });
          }
        }
      }
    }
  }
  // Position : sous l'icône (ou sous sa boîte), à l'échelle du canvas affiché.
  var cv = $("cmcanvas"), box = boxOf(l), r = box ? { x: box.x, y: box.y, w: box.width, h: box.height } : rectOf(l);
  if (l._inReq) { var rb = reqBoxLayer(); if (rb) r = { x: l.x, y: rb.y, w: l.width, h: rb.height }; }
  // Pixels CSS de la carte SANS le zoom (le zoom s'applique aussi à la barre) : session 2, point 12.
  var sc = (cv.offsetWidth || cv.width) / cv.width;
  el.style.display = "flex";
  // Point 277 : souris sur la barre et même icône : la barre garde sa place (se recale à la sortie de la souris).
  if (el._fige && el._posFor === id) { el._aRecaler = true; return; }
  el._posFor = id;
  var cx = cv.offsetLeft + (r.x + r.w / 2) * sc, ty = cv.offsetTop + (r.y + r.h) * sc + 8;
  el.style.left = Math.round(cx - el.offsetWidth / 2) + "px"; el.style.top = Math.round(ty) + "px";
};
