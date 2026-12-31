"use strict";
// ============================================================
// Points 736, 738 et 739 (31 décembre 2026) : CLICS SUR LA CARTE
//  - 738 : double-clic sur une icône ou une image = verrouillée ; encore un double-clic = déverrouillée. Verrouillée, elle ne bouge plus par
//    aucun moyen (souris, clavier, Harmoniser, aimant, champs X / Y) et ne change plus de taille ; on peut toujours la supprimer.
//    Un cadenas se montre 1 seconde au (dé)verrouillage, au survol, ou quand on essaie de la tirer ; jamais dans l'image exportée.
//    Sauvegarde : champs facultatifs `_verrou: 1` + `locked: true` (ancien fichier = pas de champ = rien ne change).
//    Une boîte de production, une case de prérequis ou le rond des PV se verrouille en entier, avec ses icônes.
//  - 739 : une image ne s'attrape que par sa partie VISIBLE : ce que le cadre de la carte cache est inactif.
//  - 736 : double-clic sur un endroit vide de la zone grise du bas = nouveau texte, curseur à cet endroit.
// Place figée : tant qu'un calque porte `_verrou`, ses x, y, largeur et hauteur ignorent toute écriture (accesseurs, installés avant chaque
// dessin). Aucun rangement automatique n'a donc besoin de connaître le verrou. E.sansVerrou(calque, fn) lève la protection le temps de fn.
// ============================================================
(function () {
  var E = window.TMErgo, GEO = ["x", "y", "width", "height"], poses = new WeakMap();
  function figer(l) {
    if (poses.has(l)) return;
    GEO.forEach(function (k) {
      var v = l[k];
      Object.defineProperty(l, k, { configurable: true, enumerable: true, get: function () { return v; },
        // Une vue du calque (Object.create) garde le droit d'avoir ses propres mesures.
        set: function (n) { if (this !== l) Object.defineProperty(this, k, { value: n, writable: true, enumerable: true, configurable: true }); } });
    });
    poses.set(l, 1);
  }
  function liberer(l) {
    if (!poses.has(l)) return;
    GEO.forEach(function (k) { Object.defineProperty(l, k, { value: l[k], writable: true, enumerable: true, configurable: true }); });
    poses.delete(l);
  }
  E.sansVerrou = function (l, fn) { liberer(l); try { return fn(); } finally { if (l._verrou) figer(l); } };
  var sync0 = E.sync;
  E.sync = function () {
    ids().forEach(function (id) {
      var l = L(id); if (!l) return;
      if (l._verrou && !l.locked) delete l._verrou;   // déverrouillé par un autre chemin
      if (l._verrou) figer(l); else liberer(l);
    });
    return sync0.apply(this, arguments);
  };

  // ---------- Ce qui se verrouille ----------
  function fondCorpo(l) { return /custom_assets\/corporation\/fond-\d\.jpg$/.test(l.filename || ""); }   // fond du site pour une corporation : verrouillé d'office
  function verrouPossible(l) {
    if (!l) return false;
    if (isImage(l)) return !l._isReference && !fondCorpo(l);
    if (l.type === "production") return true;
    return l.type === "block" && !isFrame(l) && cat(l) !== "requisites" && !isGradient(l);
  }
  E.verrouPossible = verrouPossible;
  // L'élément entier : la boîte et ses icônes, la case de prérequis, le rond des PV, l'icône et son astérisque.
  function ensemble(l) {
    if (isImage(l)) return [l];
    if (isAst(l)) { var t = astTarget(l); if (t) l = t; }
    var bx = boxOf(l), out = [bx || l], tete = out[0];
    if (tete._inReq) out = out.concat(ids().map(L).filter(function (o) { return o && o._inReq; }));
    if (tete._inVP || cat(tete) === "VPs") out = out.concat(vpCircleLayers(), vpIcons());
    out.slice().forEach(function (o) { if (o.type === "production") out = out.concat(members(o).map(L)); });
    out.slice().forEach(function (o) { out = out.concat(astsOf(o)); });
    return out.filter(function (o, i, a) { return o && a.indexOf(o) === i && verrouPossible(o); });
  }
  function cadenasListe() {
    ids().forEach(function (id) {
      var d = $(id), lk = d && d.querySelector(".layer-lock"), l = L(id); if (!lk || !l) return;
      lk.innerText = l.locked ? "🔒" : "🔓"; lk.title = l.locked ? "Déverrouiller" : "Verrouiller";
    });
  }
  E.basculerVerrou = function (id, px, py) {
    var l = L(id); if (!verrouPossible(l)) return false;
    var on = !l.locked, tout = ensemble(l); if (tout.indexOf(l) < 0) tout.push(l);
    tout.forEach(function (o) {
      if (on) { o.locked = true; o._verrou = 1; figer(o); } else { liberer(o); o.locked = false; delete o._verrou; }
    });
    if (E.oublierPositions) E.oublierPositions();
    cadenasListe(); montrer(id, !on);
    if (E.updateStepper) try { E.updateStepper(); } catch (e) { console.warn("[TM]", e); }
    if (typeof autoSaveImmediately === "function") autoSaveImmediately();
    saveToHistory();
    return true;
  };

  // Harmoniser range tout le reste ; une icône libre qui tombe sur une icône verrouillée glisse à côté.
  ["harmonize", "harmoVersion"].forEach(function (n) {
    var f0 = E[n]; if (typeof f0 !== "function") return;
    E[n] = function () {
      var r = f0.apply(this, arguments), bouge = false;
      if (vertical() && !magnetOff() && ids().some(function (id) { return L(id) && L(id)._verrou && !isImage(L(id)); })) {
        ids().forEach(function (id) { var l = L(id); if (l && !l._verrou && settleable(l) && E.settleIcon(id)) bouge = true; });
        if (bouge) { drawProject(); saveToHistory(); }
      }
      return r;
    };
  });

  // ---------- Cadenas (éditeur seulement) ----------
  var vu = null, survol = null, minuterie = null;   // vu = { id, ouvert } pendant 1 seconde ; survol = calque verrouillé sous la souris
  function montrer(id, ouvert) {
    vu = { id: id, ouvert: !!ouvert }; clearTimeout(minuterie);
    minuterie = setTimeout(function () { vu = null; drawProject(); }, 1000);
    drawProject();
  }
  E.montrerVerrou = function (l) { var id = idOf(l); if (id) montrer(id, false); };
  E.verrouVisible = function () { return vu ? (vu.ouvert ? "ouvert" : "ferme") : survol && L(survol) && L(survol)._verrou ? "ferme" : ""; };
  function placeCadenas(l) {
    var tete = isImage(l) ? l : boxOf(l) || l, r = isImage(l) ? E.imageVisible(l) || rectOf(l) : rectOf(tete), base = aLayers.dragdropdiv0;
    var d = isImage(l) ? 34 : 6;
    return { x: Math.max(24, Math.min(base.width - 24, r.x + r.w - d)), y: Math.max(24, Math.min(base.height - 24, r.y + d)) };
  }
  E.dessinerVerrou = function (ctx) {
    var id = vu ? vu.id : survol, l = id ? L(id) : null; if (!l || (!vu && !l._verrou)) return;
    var p = placeCadenas(l), ouvert = !!(vu && vu.ouvert);
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fillStyle = ouvert ? "#1a8f3c" : "#232323"; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    ctx.lineWidth = 3; ctx.beginPath();
    if (ouvert) { ctx.moveTo(-6, 0); ctx.lineTo(-6, -7); ctx.arc(0, -7, 6, Math.PI, 0); ctx.lineTo(6, -5); }
    else { ctx.moveTo(-6, 0); ctx.lineTo(-6, -4); ctx.arc(0, -4, 6, Math.PI, 0); ctx.lineTo(6, 0); }
    ctx.stroke(); ctx.fillStyle = "#ffffff"; ctx.fillRect(-9, -1, 18, 13);
    ctx.fillStyle = ouvert ? "#1a8f3c" : "#232323"; ctx.beginPath(); ctx.arc(0, 4.5, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };

  // ---------- Partie visible d'une image (739) ----------
  var masque = { cle: "", ctx: null };
  function cadresAuDessus(l) { var list = ids(), i = list.indexOf(idOf(l)); return i < 0 ? [] : list.slice(i + 1).map(L).filter(isFrame); }
  function fenetre() { var t = E.templateName(); if (E.imgGeoSync) E.imgGeoSync(); return E.geo.ART[t] || (/^prelude/.test(t) ? E.geo.ART.prelude : /^corporation/.test(t) ? E.geo.ART.corporation : null); }
  // Le cadre de la carte est-il opaque à cet endroit ? (dessiné une fois à part, avec la hauteur d'image réglée)
  function cadreOpaque(f, x, y) {
    var b = bl(f), img = b && b.obj, base = aLayers.dragdropdiv0; if (!img || !img.complete || !img.naturalWidth) return null;
    var cle = [src(f), f.x, f.y, f.width, f.height, base.width, base.height, JSON.stringify(base._imgH || 0)].join("|");
    try {
      if (masque.cle !== cle) {
        var c = document.createElement("canvas"); c.width = base.width; c.height = base.height; var g = c.getContext("2d", { willReadFrequently: true });
        if (!(E.drawTemplate && E.drawTemplate(g, f, img))) g.drawImage(img, f.x, f.y, f.width, f.height);
        g.getImageData(0, 0, 1, 1); masque = { cle: cle, ctx: g };
      }
      return masque.ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data[3] > 127;
    } catch (e) { masque.cle = ""; return null; }   // page ouverte depuis le disque : pixels illisibles
  }
  E.imageCachee = function (l, x, y) {
    var base = aLayers.dragdropdiv0; if (!base || x < 0 || y < 0 || x >= base.width || y >= base.height) return true;
    return cadresAuDessus(l).some(function (f) {
      var o = cadreOpaque(f, x, y); if (o !== null) return o;
      var w = fenetre(); return !!w && (x < w[0] || x > w[2] || y < w[1] || y > w[3]);
    });
  };
  // Rectangle de la partie visible (poignées, cadenas) ; null : rien de visible, ou image posée par-dessus le cadre (visible en entier).
  E.imageVisible = function (l) {
    if (!isImage(l) || !cadresAuDessus(l).length) return null;
    var w = fenetre(); if (!w) return null;
    var x0 = Math.max(l.x, w[0]), y0 = Math.max(l.y, w[1]), x1 = Math.min(l.x + l.width, w[2]), y1 = Math.min(l.y + l.height, w[3]);
    return x1 - x0 > 20 && y1 - y0 > 20 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
  };

  // ---------- Souris ----------
  function touche(x, y, garde) {
    for (var list = ids(), i = list.length - 1; i > 0; i--) { var l = L(list[i]); if (l && garde(l) && clickIsWithinLayer(l, x, y)) return list[i]; }
    return null;
  }
  // Appelé par dragStart pour le calque verrouillé cliqué : il est choisi (pour le supprimer, par ex.), il ne se tire pas.
  var tire = null;
  E.clicVerrou = function (id, m) { tire = { id: id, x: m.x, y: m.y }; };
  document.addEventListener("mousemove", function (e) {
    if (tire && e.buttons) { var p = getMousePos(e); if (Math.abs(p.x - tire.x) + Math.abs(p.y - tire.y) > 5) { var id = tire.id; tire = null; if (L(id)) montrer(id, false); } }
  }, false);
  document.addEventListener("mouseup", function () { tire = null; }, true);
  var cv = $("cmcanvas");
  cv.addEventListener("mousemove", function (e) {
    if (e.buttons) return;
    var n = null;
    if (ids().some(function (id) { return L(id) && L(id)._verrou; })) {
      var p = getMousePos(e), id = touche(p.x, p.y, function (l) { return l.type !== "text" && l.type !== "line"; });
      if (id && L(id)._verrou) n = id;
    }
    if (n !== survol) { survol = n; drawProject(); }
  }, false);
  cv.addEventListener("mouseleave", function () { if (survol) { survol = null; drawProject(); } }, false);

  // Double-clic : un texte touché (ses lettres, pas seulement son rectangle) s'écrit ; sinon l'icône ; sinon le rectangle d'un texte ; sinon
  // l'image ; sinon, dans la zone grise du bas, un nouveau texte. Rend { texte } ou { verrou } ou { neuf } ou null.
  function surLettres(l, x, y) {
    var fl = E.flowLines ? E.flowLines(l) : null; if (!fl || !fl.length) return true;
    setFont(l); var h = Number(l.height) || 28;
    return fl.some(function (q) { var w = _mctx.measureText(q.t).width / 2 + 4; return Math.abs(x - q.cx) <= w && y <= q.by + h * 0.35 && y >= q.by - h; });
  }
  E.cibleDoubleClic = function (x, y) {
    var texte = touche(x, y, function (l) { return l.type === "text"; });
    if (texte && surLettres(L(texte), x, y)) return { texte: texte };
    var ico = touche(x, y, function (l) { return !isImage(l) && verrouPossible(l); });
    if (ico) return { verrou: ico };
    if (texte) return { texte: texte };
    var im = touche(x, y, function (l) { return isImage(l) && verrouPossible(l); });
    if (im) return { verrou: im };
    if (touche(x, y, function (l) { return l.type !== "text" && l.type !== "line" && l.type !== "base" && !isGradient(l) && !isImage(l); })) return null;   // case de prérequis, boîte d'effet
    return dansGrisBas(x, y) ? { neuf: true } : null;
  };
  function dansGrisBas(x, y) {
    if (vertical()) return x > SIDE_L && x < SIDE_R && y > bodyTop() && y < 1095;
    if (typeof hzFam !== "function" || !hzFam()) return false;
    var r = hzZoneRect("body"); return x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1 + 30;
  }
  // Nom dans la liste des calques : le début du texte tapé (à sa création, le texte est encore vide).
  E.nommerTexte = function (id) { var n = $("layername" + id.replace("dragdropdiv", "")); if (n) { n.value = t("layer_text") + String(L(id).data).substr(0, 24); updateLayerName(n); } };
  E.nouveauTexteIci = function (x, y) {
    var g = vertical() ? SIDE_L : hzZoneRect("body").x0, d = vertical() ? SIDE_R : hzZoneRect("body").x1;
    var l = addTextBox(true); if (!l) return null;   // true : zone de texte libre, sans aller au champ « Contenu » du panneau
    l.data = ""; l.y = Math.round(y + l.height * 0.35);
    // Le curseur tombe sous le clic : texte centré dessus ; tout près d'un bord, il part de ce bord.
    var demi = Math.min(x - g, d - x);
    l.x = Math.round(x); l.justify = demi >= 120 ? "center" : x - g < d - x ? "left" : "right";
    l.width = Math.round(demi >= 120 ? Math.min(600, 2 * demi) : Math.min(600, x - g < d - x ? d - x : x - g));
    var id = idOf(l); deselectAll(); selectId(id); drawProject();
    E.texteNeuf = id; E.ouvrirTexteSurCarte(id);
    return id;
  };
})();
