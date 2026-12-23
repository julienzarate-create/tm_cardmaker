"use strict";
// ============================================================
// Point 284 (18 décembre) : HAUTEUR DE L'ILLUSTRATION RÉGLABLE sur un seul modèle de carte.
// Bouton « ↕ Régler la hauteur de l'image » (à gauche de la carte) : cache ou remontre une poignée (cartes vertes, rouges…)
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
  // Point 222 (habillage 18) : place du texte FAN MADE d'après le modèle du site (donnees.js), plus le décalage du bas de
  // l'image. Cartes verticales seulement. Appelé après un réglage de hauteur, après Harmoniser et après un import.
  function fanMadeModele(tpl) {
    var tp = typeof megaTemplates !== "undefined" && megaTemplates[tpl];
    var t0 = tp && tp.layers ? tp.layers.filter(function (x) { return x && x.type === "text" && x.data === "FAN MADE"; })[0] : null;
    return t0 ? { x: Number(t0.x), y: Number(t0.y) } : null;
  }
  E.recalerFanMade = function () {
    var tpl = tplName(); if (!BANDES[tpl]) return false;
    var ref = fanMadeModele(tpl); if (!ref) return false;
    var y = Math.round(ref.y + decal(tpl).b), fait = false;
    ids().forEach(function (id) {
      var l = L(id); if (!l || l.type !== "text" || guessRole(l) !== "fanmade") return;
      if (l.x !== ref.x || l.y !== y) { l.x = ref.x; l.y = y; fait = true; }
      if (l._ay !== undefined) { l._ax = l.x; l._ay = l.y; }
    });
    return fait;
  };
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
    // Point 219 : le bas de la carte (texte d'ambiance, bord) est dessiné d'abord ; le bandeau FAN MADE, descendu plus bas que
    // la zone grise, passe ainsi PAR-DESSUS (la zone grise du texte, réduite à rien, n'est alors plus dessinée).
    // (Ordre d'origine tant que le bandeau reste dans la zone grise : les anciennes cartes se dessinent au pixel près.)
    var n = P.s.length - 1, B0 = BANDES[tpl], ordre = [];
    for (var k = 0; k < n; k++) ordre.push(k);
    if (d.b > B0.G[1] - B0.G[0]) ordre = [n - 1].concat(ordre.slice(0, n - 1));
    ordre.forEach(function (i) {
      var s0 = Math.round(P.s[i] * ky), s1 = Math.round(P.s[i + 1] * ky), t0 = P.t[i] * sy, t1 = P.t[i + 1] * sy;
      if (s1 <= s0 || t1 <= t0) return;
      // 1 px de recouvrement : pas de fine ligne claire entre deux tranches.
      ctx.drawImage(img, 0, s0, kx, s1 - s0, layer.x, layer.y + t0, layer.width, t1 - t0 + (i + 2 < P.s.length ? 1 : 0));
    });
    return true;
  };

  // ---------- Réglage : bornes, calques qui suivent ----------
  // Point 219 (habillage 18) : la limite basse descend beaucoup plus bas : le bandeau FAN MADE peut aller jusqu'à la ligne
  // du texte d'ambiance et la dépasser (bas du bandeau jusqu'à BAS_MAX ; avant, il restait 60 px de zone grise).
  var BAS_MAX = 1090;
  function bornes(tpl, which, d) {
    var B = BANDES[tpl];
    if (which === "b") return { min: Math.max(-(B.A[1] - B.A[0]) + MIN_A + d.t, -400), max: BAS_MAX - B.G[0] };
    return { min: -(B.T[1] - B.T[0]) + MIN_T, max: (B.A[1] - B.A[0]) - MIN_A + d.b };
  }
  E.imgBornes = function (tpl) { return { b: bornes(tpl, "b", { b: 0, t: 0 }), t: BANDES[tpl].T ? bornes(tpl, "t", { b: 0, t: 0 }) : null }; };
  function couvrir(art) {
    // L'illustration garde la fenêtre remplie : elle grandit (à partir de son centre en x) si la fenêtre devient plus haute.
    var win = geo.ART[tplName()]; if (!art || !win) return;
    // Sujet repéré par Claude : il reste au milieu de la fenêtre. Aimant coupé (point 259) : aucun recentrage ; l'image ne
    // change que si une bande vide apparaissait.
    if (!magnetOff() && E.cadrerSujet && E.cadrerSujet(art)) return;
    var top = win[1] - 3, bot = win[3] + 3;
    if (art.y > top) art.y = top;   // la fenêtre monte (carte bleue) : l'image remonte avec elle
    if (art.y + art.height < bot) {
      // Plus assez haute : elle grandit (mêmes proportions), autour de son centre en x.
      var f = (bot - art.y) / art.height, cx = art.x + art.width / 2;
      art.width = Math.round(art.width * f); art.height = Math.round(art.height * f); art.x = Math.round(cx - art.width / 2);
    }
  }
  E.imgCouvrir = couvrir;
  // Applique un nouveau décalage (which = "b" bas, "t" haut) : le modèle, les calques et les textes suivent.
  E.setImgH = function (which, v, quiet) {
    var f = fond(), tpl = tplName(); if (!f || !BANDES[tpl]) return;
    var d = decal(tpl), lim = bornes(tpl, which, d);
    v = Math.max(lim.min, Math.min(lim.max, Math.round(v)));
    var old = which === "b" ? d.b : d.t, dv = v - old; if (!dv) return;
    // Point 178 (habillage 12) : régler la hauteur de l'image ne bouge PLUS les icônes ni les textes (plus de remise en
    // place automatique : tant pis s'ils chevauchent l'image). Seul le texte « FAN MADE », imprimé sur le bandeau du
    // modèle, suit la limite basse de l'image avec son bandeau.
    // Point 222 (habillage 18) : le texte FAN MADE est remis à la place de NOTRE modèle (+ décalage du bandeau), jamais
    // déplacé de proche en proche (avant, sur les cartes bleues, il n'était pas reconnu et ne suivait pas le bandeau).
    var art = E.artLayer && E.artLayer();
    f._imgH = { tpl: tpl, b: which === "b" ? v : d.b, t: which === "t" ? v : d.t };
    if (!f._imgH.b && !f._imgH.t) delete f._imgH;
    geoSync();
    if (which === "b") E.recalerFanMade();
    couvrir(art);
    if (!quiet) { drawProject(); placer(); }
  };

  // ---------- Bouton et poignées (éléments de la page, jamais dans l'image exportée) ----------
  // Point 262 : poignées visibles d'office sur la carte ouverte (discrètes ; pleines au survol). Le bouton ⇕ les cache ou les
  // remontre ; choix gardé dans le navigateur.
  var LS_POIGNEES = "tm_poignees_image", actif = lsGet(LS_POIGNEES) !== "0", poignees = {};
  function canvas() { return $("cmcanvas"); }
  function creer(which) {
    var h = document.createElement("div"); h.className = "imgh-poignee"; h.setAttribute("data-imgh", which);
    h.title = which === "t" ? "Glisse pour régler le haut de l’image" : "Glisse pour régler le bas de l’image";
    h.innerHTML = "<span>⇕</span>";
    h.addEventListener("mousedown", function (e) {
      e.preventDefault(); e.stopPropagation();
      var cv = canvas(), sc = cv.getBoundingClientRect().height / 1126 || 1, y0 = e.clientY, v0 = decal()[which], f0 = fond();
      document.body.classList.add("imgh-glisse");
      function mv(ev) { E.setImgH(which, v0 + (ev.clientY - y0) / sc); }
      function up() {
        // Point 73 (habillage 5) : une hauteur réglée verrouille le modèle (il ne change plus tout seul).
        if (f0 && f0 === fond() && decal()[which] !== v0) f0._tplVerrou = true;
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
      var h = poignees[w], on = actif && B && (w === "b" || B.T) && cv && vertical() && Object.keys(aLayers).length > 1;
      if (!on) { if (h) h.style.display = "none"; return; }
      if (!h) {
        h = poignees[w] = creer(w);
        var wrap = $("canvas-main-wrap") || cv.parentNode;
        if (getComputedStyle(wrap).position === "static") wrap.style.position = "relative";
        wrap.appendChild(h);
      }
      var win = geo.ART[tpl], y = w === "b" ? win[3] : win[1], sc = (cv.offsetWidth || 826) / 826;
      h.style.display = "flex";
      h.style.left = Math.round(cv.offsetLeft + 30 * sc - h.offsetWidth / 2) + "px";   // dans la marge, contre le bord de la carte : ne cache ni texte ni image (point 251)
      h.style.top = Math.round(cv.offsetTop + y * sc - h.offsetHeight / 2) + "px";
    });
    var bt = $("harmo-imgh"); if (bt) { bt.classList.toggle("on", actif); bt.style.display = B && vertical() ? "" : "none"; }
  }
  E.placerPoigneesImage = placer;
  E.basculerHauteurImage = function () {
    if (!BANDES[tplName()]) { toast("Ce modèle de carte n’a pas de hauteur d’image réglable."); return; }
    actif = !actif; lsSet(LS_POIGNEES, actif ? null : "0");
    placer();
    if (actif) toast(BANDES[tplName()].T ? "Glisse les poignées ⇕ pour régler le haut et le bas de l’image (double-clic : hauteur d’origine)." : "Glisse la poignée ⇕ pour régler le bas de l’image (double-clic : hauteur d’origine).");
  };
  function brancher() {
    var bar = $("harmo-bar");
    if (!bar) { setTimeout(brancher, 300); return; }
    if ($("harmo-imgh")) return;
    var b = document.createElement("button"); b.type = "button"; b.id = "harmo-imgh"; b.textContent = "⇕"; b.className = "harmo-ico"; b.setAttribute("aria-label", "Régler la hauteur de l’image");   // point 72
    b.title = "Régler la hauteur de l’image : montre (ou cache) les flèches ⇕ qui règlent la hauteur de l’illustration, contre le bord gauche de la carte ; le bandeau FAN MADE suit ; les icônes et les textes ne bougent pas. Une hauteur réglée verrouille le modèle de carte (il ne change plus tout seul). Les poignées ne sont jamais dans l’image exportée.";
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
