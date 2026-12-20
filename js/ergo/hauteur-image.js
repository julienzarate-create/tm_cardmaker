"use strict";
// ============================================================
// Point 284 (18 décembre) : HAUTEUR DE L'ILLUSTRATION RÉGLABLE sur un seul modèle de carte.
// Bouton « ↕ Régler la hauteur de l'image » (barre au-dessus de la carte) : montre une poignée (cartes vertes, rouges…)
// pour la limite basse de l'image, ou deux poignées (cartes bleues : haut et bas). Les poignées ne sont jamais dessinées
// dans l'image exportée (ce sont des éléments de la page, pas du dessin).
// Le modèle est redessiné en tranches : la fenêtre de l'image s'allonge (ou rétrécit), le bandeau FAN MADE descend
// (ou monte), la zone grise du texte rétrécit (ou grandit) d'autant. Seules des bandes sans motif sont étirées.
// Sauvegarde : champ facultatif `_imgH` = { tpl, b, t } sur le calque de fond (ancien fichier = pas de champ = rien ne change).
// ============================================================
(function () {
  var E = window.TMErgo;
  // Bandes « sans motif » de chaque modèle (coordonnées de la carte, mesurées sur les images) :
  // T = zone grise du haut des cartes bleues, A = fenêtre de l'image, G = zone grise du texte.
  var BANDES = {
    green_normal: { A: [263, 550], G: [678, 1000] }, green_big_bottom: { A: [263, 519], G: [626, 1000] },
    green_small_bottom: { A: [263, 623], G: [730, 1000] }, green_xl_art: { A: [263, 683], G: [790, 1000] },
    green_xl_text: { A: [263, 452], G: [559, 1000] },
    red_normal: { A: [241, 646], G: [722, 1000] }, red_small_bottom: { A: [241, 678], G: [754, 1000] },
    red_xl_art: { A: [241, 735], G: [812, 1000] }, red_xl_text: { A: [241, 555], G: [631, 1000] },
    blue_normal: { T: [241, 361], A: [429, 725], G: [830, 1000] }, blue_big_bottom: { T: [241, 361], A: [429, 678], G: [784, 1000] },
    blue_big_top: { T: [239, 500], A: [569, 775], G: [881, 1000] }, blue_mid_top: { T: [241, 417], A: [497, 742], G: [846, 1000] },
    blue_xl_art: { T: [241, 361], A: [429, 793], G: [898, 1000] }, blue_xl_top: { T: [239, 591], A: [659, 866], G: [971, 1000] }
  };
  var MIN_A = 80, MIN_G = 60, MIN_T = 50;
  // Valeurs d'origine (copiées une fois) : la géométrie du modèle en cours est recalculée à chaque dessin.
  var geo = E.geo, ART0 = JSON.parse(JSON.stringify(geo.ART)), BT0 = JSON.parse(JSON.stringify(geo.BODY_TOP)), BL0 = JSON.parse(JSON.stringify(geo.BLUE_TOP));
  var AW0 = null;
  function fond() { return aLayers.dragdropdiv0 || null; }
  function tplName() { try { return E.templateName(); } catch (e) { return ""; } }
  // Décalages en cours { b, t } pour le modèle affiché (0 si le réglage a été fait sur un autre modèle).
  function decal(tpl) {
    var f = fond(), h = f && f._imgH; tpl = tpl || tplName();
    if (!h || h.tpl !== tpl || !BANDES[tpl]) return { b: 0, t: 0 };
    return { b: Math.round(Number(h.b) || 0), t: BANDES[tpl].T ? Math.round(Number(h.t) || 0) : 0 };
  }
  E.imgDecal = decal;
  var _dernier = null;
  function geoSync() {
    var tpl = tplName(), d = decal(tpl);
    if (_dernier && _dernier !== tpl) remettre(_dernier);
    _dernier = tpl;
    if (!ART0[tpl]) return;
    var a = ART0[tpl];
    geo.ART[tpl] = [a[0], a[1] + d.t, a[2], a[3] + d.b];
    if (BT0[tpl] !== undefined) geo.BODY_TOP[tpl] = BT0[tpl] + d.b;
    if (BL0[tpl]) geo.BLUE_TOP[tpl] = [BL0[tpl][0], BL0[tpl][1] + d.t];
    var aw = window.TMImport && TMImport.artWindow;
    if (aw && aw[tpl]) { if (!AW0) AW0 = JSON.parse(JSON.stringify(aw)); aw[tpl] = [AW0[tpl][0], AW0[tpl][1] + d.t, AW0[tpl][2], AW0[tpl][3] + d.b]; }
  }
  function remettre(tpl) {
    if (ART0[tpl]) geo.ART[tpl] = ART0[tpl].slice();
    if (BT0[tpl] !== undefined) geo.BODY_TOP[tpl] = BT0[tpl];
    if (BL0[tpl]) geo.BLUE_TOP[tpl] = BL0[tpl].slice();
    var aw = window.TMImport && TMImport.artWindow; if (aw && AW0 && AW0[tpl]) aw[tpl] = AW0[tpl].slice();
  }
  E.imgGeoSync = geoSync;
  var sync0 = E.sync;
  E.sync = function () { geoSync(); return sync0.apply(this, arguments); };

  // ---------- Dessin du modèle en tranches ----------
  function points(tpl, d) {
    var B = BANDES[tpl], H = 1126, s = [0], t = [0];
    function add(a, b) { s.push(a); t.push(b); }
    if (B.T) { add(B.T[0], B.T[0]); add(B.T[1], B.T[1] + d.t); }
    add(B.A[0], B.A[0] + d.t); add(B.A[1], B.A[1] + d.b);
    add(B.G[0], B.G[0] + d.b); add(B.G[1], B.G[1]);
    add(H, H);
    return { s: s, t: t };
  }
  E.drawTemplate = function (ctx, layer, img) {
    if (!isFrame(layer) || !img || !img.naturalWidth) return false;
    var tpl = src(layer), d = decal(tpl);
    if (!d.b && !d.t) return false;
    var P = points(tpl, d), kx = img.naturalWidth, ky = img.naturalHeight / 1126, sy = layer.height / 1126;
    for (var i = 0; i + 1 < P.s.length; i++) {
      var s0 = Math.round(P.s[i] * ky), s1 = Math.round(P.s[i + 1] * ky), t0 = P.t[i] * sy, t1 = P.t[i + 1] * sy;
      if (s1 <= s0 || t1 <= t0) continue;
      // 1 px de recouvrement : pas de fine ligne claire entre deux tranches.
      ctx.drawImage(img, 0, s0, kx, s1 - s0, layer.x, layer.y + t0, layer.width, t1 - t0 + (i + 2 < P.s.length ? 1 : 0));
    }
    return true;
  };

  // ---------- Réglage : bornes, calques qui suivent ----------
  function bornes(tpl, which, d) {
    var B = BANDES[tpl];
    if (which === "b") return { min: Math.max(-(B.A[1] - B.A[0]) + MIN_A + d.t, -400), max: (B.G[1] - B.G[0]) - Math.min(MIN_G, B.G[1] - B.G[0] - 10) };
    return { min: -(B.T[1] - B.T[0]) + MIN_T, max: (B.A[1] - B.A[0]) - MIN_A + d.b };
  }
  // Calques entre deux hauteurs (centre), sauf le fond, le modèle, l'illustration, le texte d'ambiance et sa ligne.
  function suiveurs(y0, y1) {
    var r = roles(), out = [];
    ids().forEach(function (id) {
      var l = L(id); if (!l || l.type === "base" || isFrame(l) || l.type === "line" || id === r.flavor) return;
      if (isImage(l) && l._art) return;
      if (l === (E.artLayer && E.artLayer())) return;
      var cy = Number(l.y) + (l.type === "text" ? 0 : (Number(l.height) || 0) / 2);
      if (cy >= y0 && cy < y1) out.push(l);
    });
    return out;
  }
  function couvrir(art) {
    // L'illustration garde la fenêtre remplie : elle grandit (à partir de son centre en x) si la fenêtre devient plus haute.
    var win = geo.ART[tplName()]; if (!art || !win) return;
    var top = win[1] - 3, bot = win[3] + 3;
    if (art.y > top) art.y = top;   // la fenêtre monte (carte bleue) : l'image remonte avec elle
    if (art.y + art.height < bot) {
      // Plus assez haute : elle grandit (mêmes proportions), autour de son centre en x.
      var f = (bot - art.y) / art.height, cx = art.x + art.width / 2;
      art.width = Math.round(art.width * f); art.height = Math.round(art.height * f); art.x = Math.round(cx - art.width / 2);
    }
  }
  // Applique un nouveau décalage (which = "b" bas, "t" haut) : le modèle, les calques et les textes suivent.
  E.setImgH = function (which, v, quiet) {
    var f = fond(), tpl = tplName(); if (!f || !BANDES[tpl]) return;
    var d = decal(tpl), lim = bornes(tpl, which, d);
    v = Math.max(lim.min, Math.min(lim.max, Math.round(v)));
    var old = which === "b" ? d.b : d.t, dv = v - old; if (!dv) return;
    var B = BANDES[tpl];
    if (which === "b") {
      // Le bandeau FAN MADE et tout ce qui est dans la zone grise suivent la limite basse de l'image.
      // Zone grise : les calques gardent leur place relative (la zone se tasse ou s'étire entre le bandeau et la ligne du bas).
      var top0 = geo.BODY_TOP[tpl], top1 = top0 + dv, bas = LINE_Y - 4;
      suiveurs(geo.ART[tpl][3] - 40, bas).forEach(function (l) {
        var hh = l.type === "text" ? 0 : (Number(l.height) || 0) / 2, cy = Number(l.y) + hh, ny;
        if (cy < top0 + 12 || (l.type === "text" && /^F ?A ?N/.test(String(l.data || "")))) ny = cy + dv;   // bandeau FAN MADE
        else ny = top1 + (cy - top0) * (bas - top1) / Math.max(1, bas - top0);
        l.y = Math.round(ny - hh);
        if (l._ay !== undefined) { l._ax = l.x; l._ay = l.y; }
        if (l.type === "production" && typeof followBox === "function") followBox(l);
      });
    } else {
      // Carte bleue, limite haute : les rangées d'action / d'effet restent dans la zone grise du haut (rangées recentrées).
      // Point 306 : tout ce qui est dans la zone du haut (même placé à la main) suit la nouvelle limite, positions relatives
      // gardées ; les rangées automatiques sont ensuite reposées (taille native d'abord, puis réduction proportionnelle).
      var bt = geo.BLUE_TOP[tpl];
      if (bt) {
        var z0 = bt[0], z1 = bt[1], z2 = z1 + dv;
        suiveurs(z0, z1 + 8).forEach(function (l) {
          var hh2 = l.type === "text" ? 0 : (Number(l.height) || 0) / 2, cy2 = Number(l.y) + hh2;
          l.y = Math.round(z0 + (cy2 - z0) * (z2 - z0) / Math.max(1, z1 - z0) - hh2);
          if (l._ay !== undefined) { l._ax = l.x; l._ay = l.y; }
          if (l.type === "production" && typeof followBox === "function") followBox(l);
        });
      }
    }
    var art = E.artLayer && E.artLayer();
    f._imgH = { tpl: tpl, b: which === "b" ? v : d.b, t: which === "t" ? v : d.t };
    if (!f._imgH.b && !f._imgH.t) delete f._imgH;
    geoSync();
    couvrir(art);
    if (which === "t" && E.layoutTopRows) E.layoutTopRows();
    if (typeof extLayout === "function") { try { extLayout(); } catch (e) { console.warn("[TM]", e); } }
    if (typeof relayoutAuto === "function") { try { relayoutAuto(); } catch (e) { console.warn("[TM]", e); } }
    if (!quiet) { try { fixDescription(); } catch (e) { console.warn("[TM]", e); } drawProject(); placer(); }
  };

  // ---------- Bouton et poignées (éléments de la page, jamais dans l'image exportée) ----------
  var actif = false, poignees = {};
  function canvas() { return $("cmcanvas"); }
  function creer(which) {
    var h = document.createElement("div"); h.className = "imgh-poignee"; h.setAttribute("data-imgh", which);
    h.title = which === "t" ? "Glisse pour régler le haut de l’image" : "Glisse pour régler le bas de l’image";
    h.innerHTML = "<span>⇕</span>";
    h.addEventListener("mousedown", function (e) {
      e.preventDefault(); e.stopPropagation();
      var cv = canvas(), sc = cv.getBoundingClientRect().height / 1126 || 1, y0 = e.clientY, v0 = decal()[which];
      document.body.classList.add("imgh-glisse");
      function mv(ev) { E.setImgH(which, v0 + (ev.clientY - y0) / sc); }
      function up() {
        document.removeEventListener("mousemove", mv); document.removeEventListener("mouseup", up);
        document.body.classList.remove("imgh-glisse");
        try { saveToHistory(); } catch (er) { console.warn("[TM]", er); }
      }
      document.addEventListener("mousemove", mv); document.addEventListener("mouseup", up);
    });
    h.addEventListener("dblclick", function (e) { e.stopPropagation(); E.setImgH(which, 0); saveToHistory(); });
    return h;
  }
  function placer() {
    var cv = canvas(), tpl = tplName(), B = BANDES[tpl];
    ["b", "t"].forEach(function (w) {
      var h = poignees[w], on = actif && B && (w === "b" || B.T) && cv && vertical();
      if (!on) { if (h) h.style.display = "none"; return; }
      if (!h) {
        h = poignees[w] = creer(w);
        var wrap = $("canvas-main-wrap") || cv.parentNode;
        if (getComputedStyle(wrap).position === "static") wrap.style.position = "relative";
        wrap.appendChild(h);
      }
      var win = geo.ART[tpl], y = w === "b" ? win[3] : win[1], sc = (cv.offsetWidth || 826) / 826;
      h.style.display = "flex";
      h.style.left = Math.round(cv.offsetLeft + 200 * sc - h.offsetWidth / 2) + "px";   // à gauche du bandeau FAN MADE (il reste lisible)
      h.style.top = Math.round(cv.offsetTop + y * sc - h.offsetHeight / 2) + "px";
    });
    var bt = $("harmo-imgh"); if (bt) { bt.classList.toggle("on", actif); bt.style.display = B && vertical() ? "" : "none"; }
  }
  E.placerPoigneesImage = placer;
  E.basculerHauteurImage = function () {
    if (!BANDES[tplName()]) { toast("Ce modèle de carte n’a pas de hauteur d’image réglable."); return; }
    actif = !actif;
    // Point 73 (habillage 5) : régler la hauteur de l'image verrouille le modèle (il ne change plus tout seul).
    var f0 = fond(); if (actif && f0 && !f0._tplVerrou) { f0._tplVerrou = true; if (typeof saveToHistory === "function") saveToHistory(); }
    placer();
    if (actif) toast(BANDES[tplName()].T ? "Glisse les poignées ⇕ pour régler le haut et le bas de l’image (double-clic : hauteur d’origine)." : "Glisse la poignée ⇕ pour régler le bas de l’image (double-clic : hauteur d’origine).");
  };
  function brancher() {
    var bar = $("harmo-bar");
    if (!bar) { setTimeout(brancher, 300); return; }
    if ($("harmo-imgh")) return;
    var b = document.createElement("button"); b.type = "button"; b.id = "harmo-imgh"; b.textContent = "⇕"; b.className = "harmo-ico"; b.setAttribute("aria-label", "Régler la hauteur de l’image");   // point 72
    b.title = "Régler la hauteur de l’image : montre (ou cache) la poignée ⇕ qui règle la hauteur de l’illustration ; le bandeau FAN MADE et le texte suivent. Le modèle de carte est alors verrouillé (il ne change plus tout seul). Les poignées ne sont jamais dans l’image exportée.";
    b.onclick = function (e) { e.stopPropagation(); E.basculerHauteurImage(); };
    var ref = $("magnet-btn"); (ref ? ref.parentNode : bar).insertBefore(b, ref || null);   // point 72 : entre « Écrire les textes » et l'aimant (point 147 : à gauche de la carte)
    placer();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", brancher); else brancher();
  // Les poignées suivent la carte (zoom, changement de modèle, fenêtre).
  var draw0 = window.drawProject;
  if (typeof draw0 === "function") window.drawProject = function () { var r = draw0.apply(this, arguments); if (actif) placer(); return r; };
  window.addEventListener("resize", function () { if (actif) placer(); });
})();
