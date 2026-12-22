"use strict";
// ============================================================
// AIMANT COUPÉ (points 258 et 259, 22 décembre 2026)
// ============================================================
// Règle de Julien : aimant coupé = AUCUN automatisme de connexion, de déplacement ou de recentrage, sur aucun calque.
// Un élément déplacé bouge seul. Deux précisions :
//  - ce qui est DANS une boîte la suit telle quelle, sans être recentré : boîte de production et ses icônes, encadré de
//    prérequis et son contenu, rond des PV et son contenu, icône et son astérisque ;
//  - la barre sous une icône (◀ ▶, −, +, ✱…) marche toujours, mais ne change que cette icône (ou sa boîte).
(function () {
  var E = window.TMErgo;
  var suivi = null, geste = { cle: "", contenus: null };
  // Oublie les places retenues : après une action voulue (Harmoniser, barre sous une icône…), rien ne doit « suivre ».
  E.oublierPositions = function () { suivi = null; geste = { cle: "", contenus: null }; };
  function place(l) { return { x: Number(l.x) || 0, y: Number(l.y) || 0, w: Number(l.width) || 0, h: Number(l.height) || 0 }; }
  // Icônes posées dans la boîte sans y être rattachées (déposées aimant coupé) : leur centre est dans la boîte, au-dessus d'elle.
  function poseesDans(id, p) {
    var list = ids(), i = list.indexOf(id);
    return list.slice(i + 1).map(L).filter(function (o) {
      if (!isIcon(o) || o.type !== "block" || o._inReq || o._inVP || boxOf(o) || cat(o) === "VPs" || cat(o) === "requisites") return false;
      var a = suivi.get(o) || place(o), cx = a.x + a.w / 2, cy = a.y + a.h / 2;
      return cx > p.x && cx < p.x + p.w && cy > p.y && cy < p.y + p.h;
    });
  }
  function contenu(id, l, avant) {
    var out = [], rb = reqBoxLayer(), v = vpCircle();
    if (l.type === "production") out = members(l).map(L).concat(poseesDans(id, avant));
    else if (l === rb) out = ids().map(L).filter(function (o) { return o && o !== l && (o._inReq || o === reqTextLayer()); }).concat(poseesDans(id, avant));
    else if (l === v) out = vpCircleLayers().filter(function (o) { return o !== l; }).concat(vpIcons());
    return out.concat(astsOf(l));
  }
  // Remplace E.sync quand l'aimant est coupé : à chaque dessin, une boîte déplacée emmène son contenu du même pas.
  E.suivreSansAimant = function () {
    var cle = (selectedLayerId || "") + "|" + groupSelection.join();
    if (geste.cle !== cle) geste = { cle: cle, contenus: new Map() };
    if (!suivi) { suivi = new WeakMap(); ids().forEach(function (id) { suivi.set(L(id), place(L(id))); }); }
    var bouges = [];
    ids().forEach(function (id) {
      var l = L(id), a = suivi.get(l); if (!l || !a) return;
      var p = place(l); if (p.x !== a.x || p.y !== a.y || p.w !== a.w || p.h !== a.h) bouges.push({ id: id, l: l, a: a, dx: p.x - a.x, dy: p.y - a.y, taille: p.w !== a.w || p.h !== a.h });
    });
    var faits = bouges.map(function (b) { return b.l; });
    function emmener(b) {
      if (b.taille || (!b.dx && !b.dy)) return;   // boîte agrandie ou rétrécie : son contenu ne bouge pas
      // Contenu retenu au début du geste : une boîte qu'on fait passer au-dessus d'autres icônes ne les ramasse pas.
      if (!geste.contenus.has(b.l)) geste.contenus.set(b.l, contenu(b.id, b.l, b.a));
      geste.contenus.get(b.l).forEach(function (o) {
        var id = idOf(o); if (!id || faits.indexOf(o) >= 0) return;
        faits.push(o); var a = suivi.get(o) || place(o);
        o.x = (Number(o.x) || 0) + b.dx; o.y = (Number(o.y) || 0) + b.dy;
        emmener({ id: id, l: o, a: a, dx: b.dx, dy: b.dy, taille: false });
      });
    }
    bouges.forEach(emmener);
    var v = vpCircle();
    ids().forEach(function (id) {
      var l = L(id); if (!l) return; suivi.set(l, place(l));
      // Repères de la mise en page automatique tenus à jour : l'aimant remis, rien ne saute.
      if (l._rx !== undefined) { var bx = boxOf(l); if (bx) { l._rx = l.x - bx.x; l._ry = l.y - bx.y; } }
      if (l._px !== undefined) { l._px = l.x; l._py = l.y; }
      if (l.type === "production" && l._aw !== undefined && (l.width !== l._aw || l.height !== l._ah)) { l._aw = l.width; l._ah = l.height; l._manual = true; }
      if (v && l._inVP && l._vpx !== undefined) { l._vpx = v.x; l._vpy = v.y; }
    });
  };

  // ---------- Barre sous une icône : seule cette icône (ou sa boîte) change ----------
  var GEO = ["x", "y", "width", "height", "len", "lineSpace", "_frame", "_flow", "_ax", "_ay", "_auto", "_man", "_rx", "_ry", "_px", "_py"];
  function famille(l) {
    var bx = boxOf(l), out = [l];
    if (bx) out.push(bx);
    if (l._inReq || (bx && bx._inReq)) out = out.concat(ids().map(L).filter(function (o) { return o && (o._inReq || o === reqTextLayer() || o === reqBoxLayer()); }));
    if (l._inVP || (bx && bx._inVP) || cat(l) === "VPs") out = out.concat(vpCircleLayers(), vpIcons());
    out.slice().forEach(function (o) { if (o.type === "production") out = out.concat(members(o).map(L)); });
    out.slice().forEach(function (o) { out = out.concat(astsOf(o)); });
    return out;
  }
  function centre(l) { return { x: (Number(l.x) || 0) + (Number(l.width) || 0) / 2, y: (Number(l.y) || 0) + (Number(l.height) || 0) / 2 }; }
  function seule(fn) {
    return function (id) {
      var base = aLayers.dragdropdiv0, l = L(id);
      if (!base || !base._magOff || !l || E._explicit) return fn.apply(this, arguments);
      var fam = famille(l), tete = boxOf(l) || l, libre = !l._inReq && !tete._inReq && !l._inVP && !tete._inVP && cat(l) !== "VPs", c0 = centre(tete);
      var photo = ids().map(L).filter(function (o) { return fam.indexOf(o) < 0 && o !== base; }).map(function (o) {
        var g = {}; GEO.forEach(function (k) { if (o[k] !== undefined) g[k] = JSON.stringify(o[k]); }); return { l: o, g: g, texte: o.data };
      });
      var verrou = base._tplVerrou, garder = window.saveToHistory; base._tplVerrou = true; window.saveToHistory = function () { };
      try { return explicitly(fn).apply(this, arguments); }
      finally {
        window.saveToHistory = garder; if (verrou === undefined) delete base._tplVerrou; else base._tplVerrou = verrou;
        photo.forEach(function (p) {
          GEO.forEach(function (k) {
            if (k === "_flow" && p.texte !== p.l.data) return;   // le texte a changé (« 2 plantes » → « 3 plantes ») : ses lignes aussi
            if (p.g[k] === undefined) delete p.l[k]; else p.l[k] = JSON.parse(p.g[k]);
          });
        });
        if (libre && idOf(tete)) {
          var c1 = centre(tete), dx = Math.round(c0.x - c1.x), dy = Math.round(c0.y - c1.y), vus = [];
          if (dx || dy) famille(tete).forEach(function (o) { if (vus.indexOf(o) >= 0) return; vus.push(o); o.x += dx; o.y += dy; });
        }
        E.oublierPositions(); drawProject(); saveToHistory();
      }
    };
  }
  ["changeN", "toggleSm", "setSm", "pickSub", "setSubs", "toggleAst", "setFondJaune"].forEach(function (n) { if (typeof E[n] === "function") E[n] = seule(E[n]); });
  ["harmonize", "harmoVersion"].forEach(function (n) { if (typeof E[n] === "function") E[n] = explicitly(E[n]); });
})();
