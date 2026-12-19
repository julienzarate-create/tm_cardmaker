"use strict";
// ============================================================
// Points 120 et 121 (habillage 7, 19 décembre) : ICÔNE PV LIBRE.
//  - CLIC sur un élément de la rubrique « Points de victoire » de la barre de gauche : comme avant (le PV natif, en bas à
//    droite de la carte).
//  - GLISSER-DÉPOSER d'un élément PV sur la carte (hors case de prérequis) : une NOUVELLE icône PV, libre, posée à l'endroit
//    du dépôt, en calque NON verrouillé. Le PV natif n'est pas touché.
//  - Tous les PV : valeur fixe (1 à 5), PV « par quelque chose » (1/ ou 2/ + une icône dedans : badge, ressource, tuile…),
//    négatifs (−) et fond rouge (bouton « autre joueur » de la petite barre, comme le PV natif).
//  - Point 121 : aucune consigne de ligne ni d'alignement : elle se déplace librement en x ET en y, aimant coupé ou non.
// Sauvegarde : UN calque, clé « VPs/blank » (le fond PV, clé inchangée), avec le champ facultatif
//   _pvLibre = { v: valeur signée (−5…5, jamais 0), per: vrai si « N PV par … », icone: clé de l'icône dedans ou "" }
// Un ancien RAW n'a pas ce champ : rien ne change. Aucune clé renommée ni supprimée (RAW ouvrables à vie).
// Le chiffre, le signe et l'icône sont dessinés par-dessus le fond, avec la même mise en place que le PV natif.
// ============================================================
(function () {
  var TAILLE = 120;   // taille d'une icône PV libre à la pose (le PV natif fait 223)
  function libre(l) { return !!(l && l.type === "block" && l._pvLibre && cat(l) === "VPs"); }
  E.pvLibre = libre;
  function vMax(per) { return per ? 2 : 5; }
  function borne(v, per) { var m = vMax(per); v = Math.max(-m, Math.min(m, Math.round(Number(v) || 1))); return v || 1; }
  // État de départ selon l'élément glissé.
  function depuis(s) {
    if (s === "VPnegative") return { v: -1, per: false, icone: "" };
    if (s === "1_for" || s === "2_for") return { v: Number(s.charAt(0)), per: true, icone: "" };
    if (/^[1-5]$/.test(s)) return { v: Number(s), per: false, icone: "" };
    return { v: 1, per: false, icone: "" };
  }
  // Appelé par addBlock (js/editeur/parametres.js) quand vpBeforeAdd a répondu « libre » : le calque devient le fond PV.
  E.pvLibreNouveau = function (layer, s) {
    var bi = idxOf("VPs", "blank"); if (bi < 0) return layer;
    layer.iNum = bi;
    var b = blockList[bi];
    layer.params = "allimages" + (b.otherbg ? " " + b.otherbg : "");
    if (b.otherbg) { layer.obg = false; layer.obgSize = 2; }
    layer._pvLibre = depuis(s);
    layer.locked = false; layer.lockedRatio = true;
    layer._hidePresetMenu = true;
    return layer;
  };
  // Taille à la pose (après les réglages par défaut d'addBlock).
  E.pvLibreTaille = function (layer) { if (!libre(layer)) return; layer.width = TAILLE; layer.height = TAILLE; layer._appliedPreset = "PV libre"; };

  // ---------- Dessin ----------
  function imgDe(i) {
    if (i < 0 || !blockList[i]) return null;
    if (!blockList[i].obj && typeof fetchBlock === "function") fetchBlock(i);
    var o = blockList[i].obj; return o && o.complete && o.naturalWidth ? o : null;
  }
  function idxCle(cle) { var p = String(cle || "").split("/"); return p.length === 2 ? idxOf(p[0], p[1]) : -1; }
  function hauteurIcone(cle) { var p = String(cle || "").split("/"); return p[1] === "card" ? 0.42 : p[0] === "tiles" || p[0] === "tags" ? 0.4 : 0.31; }
  // Même mise en place que le PV natif (vpLayout, js/ergo/corps-pv-prerequis.js), sur le rectangle du calque.
  function miseEnPlace(l) {
    var P = l._pvLibre, per = !!P.per, n = Math.abs(borne(P.v, per)), sg = P.v < 0;
    var cleV = per ? n + "_for" : String(n), g = VP_GLYPH[cleV]; if (!g) return null;
    var u = l.width / 926, ss = per ? 0.5 : 1, sw = (VP_MINUS[1] - VP_MINUS[0]) * ss;
    var signPart = sg ? sw + (per ? 18 : VP_GAP_SIGN) : 0, glyphW = g[1] - g[0];
    var ic = per && P.icone ? imgDe(idxCle(P.icone)) : null, ih = 0, iw = 0;
    if (ic) { ih = 926 * hauteurIcone(P.icone); iw = ih * ic.naturalWidth / ic.naturalHeight; }
    var room = per ? VP_USE - signPart - glyphW - VP_GAP_ICON : 0;
    if (iw > room && room > 0) { ih = ih * room / iw; iw = room; }
    var total = signPart + glyphW + (per && iw ? VP_GAP_ICON + iw : 0);
    var start = 463 - total / 2 + (sg && !per && n === 1 ? -45 : 0);
    return { u: u, g: g, cleV: cleV, per: per, sg: sg, ss: ss, start: start, signPart: signPart, glyphW: glyphW, ic: ic, iw: iw, ih: ih };
  }
  E.drawPvLibre = function (ctx, l) {
    if (!libre(l) || !l.width) return;
    var m = miseEnPlace(l); if (!m) return;
    var u = m.u, x = Number(l.x), y = Number(l.y);
    var iv = imgDe(idxOf("VPs", m.cleV)), is = m.sg ? imgDe(idxOf("VPs", "VPnegative")) : null;
    if (is) ctx.drawImage(is, x + m.start * u - VP_MINUS[0] * u * m.ss, y + m.g[2] * u - VP_MINUS[2] * u * m.ss, l.width * m.ss, l.height * m.ss);
    if (iv) ctx.drawImage(iv, x + (m.start + m.signPart - m.g[0]) * u, y, l.width, l.height);
    if (m.ic) ctx.drawImage(m.ic, x + (m.start + m.signPart + m.glyphW + VP_GAP_ICON) * u, y + 0.49 * l.height - m.ih * u / 2, m.iw * u, m.ih * u);
  };

  // ---------- Dépôt d'un élément SUR une icône PV libre ----------
  function pvSous(x, y, sauf) {
    var out = null;
    ids().forEach(function (id) { var l = L(id); if (l !== sauf && libre(l) && x >= l.x && x <= l.x + l.width && y >= l.y && y <= l.y + l.height) out = l; });
    return out;
  }
  // Icône (badge, ressource, tuile, paramètre global…) lâchée sur une icône PV libre : elle va dedans (« N PV par … »).
  // Élément PV lâché dessus : chiffre = nouvelle valeur, « − » = bascule du signe, « 1/ » « 2/ » = PV « par ».
  E.pvLibreDepot = function (id, layer, x, y) {
    if (!layer || layer.type !== "block") return false;
    var cible = pvSous(x, y, layer); if (!cible) return false;
    var P = cible._pvLibre, c = cat(layer), s = src(layer);
    if (c === "VPs") {
      if (s === "VPnegative") P.v = -P.v;
      else if (s === "1_for" || s === "2_for") { P.per = true; P.v = (P.v < 0 ? -1 : 1) * Number(s.charAt(0)); }
      else if (/^[1-5]$/.test(s)) { P.per = false; P.icone = ""; P.v = (P.v < 0 ? -1 : 1) * Number(s); }
      else return false;
    } else if (c === "tags" || c === "resources" || c === "tiles" || c === "globalparameters" || c === "parties") {
      P.icone = Catalogue.cle(blockList[layer.iNum]); P.per = true; P.v = borne(P.v, true);
    } else return false;
    P.v = borne(P.v, P.per);
    removeLayer(id);
    deselectAll(); selectId(idOf(cible));
    return true;
  };

  // ---------- Petite barre sous l'icône (js/ergo/quantites-production.js, E.updateStepper) ----------
  E.pvLibreBarre = function (el, id, l, btn) {
    var P = l._pvLibre;
    btn("◀", "Baisser la valeur", function () { E.pvLibreRegle(id, "v", -1); });
    var lab = document.createElement("span"); lab.className = "sm-n";
    lab.textContent = (P.v < 0 ? "−" : "") + Math.abs(P.v) + (P.per ? " PV par…" : " PV"); el.appendChild(lab);
    btn("▶", "Monter la valeur", function () { E.pvLibreRegle(id, "v", 1); });
    btn("−", P.v < 0 ? "PV négatifs (cliquer pour repasser en positif)" : "PV négatifs", function () { E.pvLibreRegle(id, "signe"); }, P.v < 0);
    btn("/", P.per ? "PV « par quelque chose » : glisse une icône (badge, ressource, tuile…) sur ce PV. Cliquer pour revenir à une valeur fixe." : "PV « par quelque chose » (1 PV par badge, par ressource, par tuile…)", function () { E.pvLibreRegle(id, "per"); }, !!P.per);
    if (P.icone) btn("Retirer l’icône", "Retire l’icône dans ce PV", function () { E.pvLibreRegle(id, "icone"); });
    btn(SVG_PLAYER, "Fond rouge (PV à donner)", function () { E.pvLibreRegle(id, "obg"); }, !!l.obg, true);
  };
  E.pvLibreRegle = function (id, quoi, d) {
    var l = L(id); if (!libre(l)) return;
    var P = l._pvLibre;
    if (quoi === "v") { var a = Math.abs(P.v) + d, m = vMax(P.per); a = Math.max(1, Math.min(m, a)); P.v = (P.v < 0 ? -1 : 1) * a; }
    else if (quoi === "signe") P.v = -P.v;
    else if (quoi === "per") { P.per = !P.per; if (!P.per) P.icone = ""; P.v = borne(P.v, P.per); }
    else if (quoi === "icone") P.icone = "";
    else if (quoi === "obg") l.obg = !l.obg;
    drawProject(); saveToHistory();
    try { E.updateStepper(); } catch (e) { console.warn("[TM]", e); }
  };
})();
