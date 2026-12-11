"use strict";
// ---------- Bouton « Harmoniser » (point 12) ----------
// Sur demande : range et remet à la bonne taille ce qui est sélectionné (ou toute la carte si rien ne l'est),
// puis replace la description en 28. Les boutons − / + règlent finement la taille des icônes.
// Taille officielle d'une icône du corps de carte (mêmes valeurs que quand on l'ajoute à la carte).
function officialSize(l) {
  var c = cat(l), s = src(l), b = bl(l) || {};
  if (c === "tags") return { w: TAG_SMALL, h: TAG_SMALL };
  if (b.defW && b.defH) return { w: b.defW, h: b.defH };
  if (c === "tiles") return { w: s === "greenery" ? 169 : 142, h: (s === "colony" || s === "trade") ? 120 : 142 };
  if (c === "resources") { if (s === "card") return { w: 88, h: 122 }; if (s === "TR") return { w: 166, h: 123 }; return { w: 92, h: 92 }; }
  if (c === "globalparameters") { if (s === "temperature") return { w: 42, h: 141 }; if (s === "venus") return { w: 220, h: 123 }; return { w: 141, h: 141 }; }
  if (c === "parties") return { w: 187, h: 135 };
  if (c === "misc") {
    var m = { megacredit: [92, 92], arrow: [116, 55], bar: [17, 69], chairman: [77, 99], colon: [11, 55], delegate: [77, 99], influence: [117, 123], party_leader: [77, 99] }[s];
    if (m) return { w: m[0], h: m[1] };
  }
  return null;
}
function natSize(l) {
  if (l._defW && l._defH) return { w: l._defW, h: l._defH };
  if (l._natW && l._natH) return { w: l._natW, h: l._natH };
  return { w: l.width, h: l.height };
}
function harmoTargets() {
  var list = groupSelection && groupSelection.length ? groupSelection.slice() : (selectedLayerId ? [selectedLayerId] : []);
  return list.filter(function (id) { return L(id); });
}
E.harmonize = function (delta) {
  ids().forEach(function (id) { var l = L(id); if (l) { delete l._gW; delete l._gH; } });
  if (!vertical()) { toast("L’harmonisation automatique marche sur les cartes verticales."); return; }
  var sel = harmoTargets(), whole = !sel.length, r = roles();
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
  var body = bodyIconIds().filter(function (id) { return whole || sel.indexOf(id) >= 0; });
  body.forEach(function (id) {
    var l = L(id);
    if (l.type === "production") { l._manual = false; l._uf = delta ? Math.max(0.5, Math.min(1.4, (l._uf || 1) * f)) : 1; l._H = Math.round(92 * l._uf); arrangeProd(l); }
    else {
      var n = delta ? natSize(l) : (officialSize(l) || natSize(l)); if (delta) { n = { w: Math.round(n.w * f), h: Math.round(n.h * f) }; }
      l._defW = n.w; l._defH = n.h; delete l._natW; delete l._natH;
      l.height = n.h; l.width = l._sm ? smartWidth(l) : n.w;
    }
    l._auto = true; l._ax = l.x; l._ay = l.y;
  });
  if (body.length) relayoutAuto();
  followAsterisks();
  // 3) Description en 28, placée dans l'espace libre ; prérequis et texte d'ambiance recalés.
  if (r.description) harmoDescription(L(r.description), r.description);
  else {
    // Sans description : les icônes rapetissent jusqu'à tenir dans la carte (point 81).
    var fs0 = [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2];
    for (var q0 = 0; q0 < fs0.length; q0++) { applyBodyF(fs0[q0]); relayoutAuto(); followAsterisks(); if (layoutViable(null)) break; }
  }
  // Textes d'action / d'effet dans un cadre réglé à la main : le cadre se recentre sous sa rangée (point 8).
  if (whole) effectTexts().forEach(function (t2) { if (t2._frame) centerFrameAt(t2, 413, null); });
  arrangeReq(); E.layoutFlavor();
  drawProject(); saveToHistory(); updateHarmoLabel();
  if (!E._silentHarmo) toast(delta ? (delta > 0 ? "Icônes agrandies." : "Icônes réduites.") : (whole ? "Toute la carte a été harmonisée (version " + hmIndex() + "/10 : " + hm().n + ")." : "Sélection harmonisée."));
};
// ◀ N/10 ▶ : jusqu'à 10 mises en page différentes ; une version identique à celle affichée est sautée (point 56).
function layoutSig() {
  var out = [];
  ids().forEach(function (id) {
    var l = L(id); if (!l || l.type === "base" || isFrame(l) || isImage(l)) return;
    if (l.type === "text") { var fl = E.flowLines(l); out.push([id, l.x, l.y, l.height, l.lineSpace, l.width, fl ? fl.map(function (x) { return x.t + x.cx; }).join("/") : ""].join(",")); }
    else out.push([id, Math.round(l.x), Math.round(l.y), Math.round(l.width), Math.round(l.height)].join(","));
  });
  return out.join(";");
}
E.harmoVersion = function (dir) {
  var b = aLayers.dragdropdiv0; if (!b || !vertical()) return;
  var before = layoutSig(), start = hmIndex(), m = start;
  E._silentHarmo = true;
  try {
    // Session 2, points 70 et 81 : toujours 10 versions, on avance d'un cran à chaque clic (jamais de saut de 1 à 10).
    m = ((m - 1 + dir + 10) % 10) + 1;
    b._hmode = m; groupSelection = []; selectedLayerId = null;
    E.harmonize(0);
  } finally { E._silentHarmo = false; }
  updateHarmoLabel();
  toast("Version " + hmIndex() + "/10 : " + hm().n);
};
function updateHarmoLabel() {
  updateMagnetBtn();
  var lab = $("harmo-ver"); if (!lab) return;
  lab.textContent = hmIndex() + "/10"; lab.title = "Version de mise en page : " + hm().n;
}
E.updateHarmoLabel = updateHarmoLabel;
// Session 2, point 8 : un cadre de texte réglé à la main garde sa taille, mais « Harmoniser » le replace là où
// le site mettrait la description, et centre le texte dedans (en largeur et en hauteur).
function centerFrameAt(t2, cx, cy) {
  var fw = Number(t2.width) || 300, fh = t2._frame ? t2._frame.h : 0, f0 = E.frameRect(t2);
  t2.justify = "center"; if (t2.role === "description" || t2.role === "effect" || t2.role === "effect2") t2.height = DESC_H;
  cx = Math.max(SIDE_L + fw / 2, Math.min(SIDE_R - fw / 2, cx));
  if (cy === null || cy === undefined) cy = f0.y + f0.h / 2;
  t2.x = Math.round(cx);
  var tb = E.textBounds(t2), top = cy - fh / 2, pad = Math.max(0, (fh - tb.h) / 2), textTop = top + pad;
  t2.y = Math.round(t2.y + (textTop - tb.y));
  if (t2._frame) t2._frame.dy = -Math.round(pad);   // le cadre commence au-dessus du texte : texte centré en hauteur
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
function buildHarmoBar() {
  if ($("harmo-bar")) return;
  var bar = document.createElement("div"); bar.id = "harmo-bar";
  bar.addEventListener("mousedown", function (e) { e.stopPropagation(); });
  function b(txt, title, fn) { var x = document.createElement("button"); x.type = "button"; x.textContent = txt; x.title = title; x.onclick = function (e) { e.stopPropagation(); fn(); }; bar.appendChild(x); return x; }
  b("✨ Harmoniser", "Remet les icônes à leur taille officielle (proportions du jeu d’origine) et les range en rangées centrées : la sélection, ou toute la carte si rien n’est sélectionné. La description revient en 28.", function () { E.harmonize(0); });
  b("◀", "Version précédente de la mise en page", function () { E.harmoVersion(-1); });
  var lab = document.createElement("span"); lab.id = "harmo-ver"; lab.textContent = "1/10"; lab.style.cssText = "color:#fff;background:#1c2233e6;border:1px solid var(--gold);border-radius:6px;font:600 12px Roboto,sans-serif;padding:5px 6px;min-width:34px;text-align:center;"; bar.appendChild(lab);
  b("▶", "Version suivante de la mise en page (jusqu’à 10 : équilibrée, grandes icônes, icônes à gauche…)", function () { E.harmoVersion(1); });
  b("−", "Icônes un peu plus petites", function () { E.harmonize(-1); });
  b("+", "Icônes un peu plus grandes", function () { E.harmonize(1); });
  var mg = b("🧲 Aimant", "", function () { E.toggleMagnet(); }); mg.id = "magnet-btn";
  updateMagnetBtn();
  var wrap = $("canvas-main-wrap") || document.body; wrap.appendChild(bar);
}

// ---------- « Support badge » : seulement pour les corporations et les préludes (point 22) ----------
function updateSidebarForTemplate() {
  updateHarmoLabel();
  var i = idxOf("misc", "corp_tag_holder"), el = i >= 0 ? $("image" + i) : null;
  if (el) el.style.display = vertical() ? "none" : "";
  var hb = $("harmo-bar"); if (hb) hb.style.display = vertical() && Object.keys(aLayers).length > 1 ? "flex" : "none";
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
  try { saved = JSON.parse(localStorage.getItem("tm_sb_open") || "{}") || {}; } catch (e) {}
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
    } catch (e) {}
  };
}

// ---------- Ressources : boîte de production d'abord, puis le plateau joueur, puis les autres ----------
var RES_ORDER = ["megacredit", "steel", "titanium", "plant", "power", "heat", "power_heat", "TR", "card", "animal", "microbe", "floater",
  "science", "asteroid", "fighter", "data", "radiation", "ore", "disease", "graphene", "hydroelectric", "cathedral", "wild", "diverse"];
function sortResources() {
  var host = $("resources"); if (!host) return;
  var kids = Array.prototype.slice.call(host.children), owners = [], prod = $("sb-prod-res");
  kids.forEach(function (k) { if (k.classList.contains("sb-icon") && k !== prod) owners.push(k); });
  function rank(el) { var i = Number(el.id.slice(5)), b = blockList[i]; var r = b ? RES_ORDER.indexOf(b.src) : -1; return r < 0 ? 99 : r; }
  owners.sort(function (a, b) { return rank(a) - rank(b); });
  if (prod) host.appendChild(prod);
  owners.forEach(function (o) {
    host.appendChild(o);
    var b = blockList[Number(o.id.slice(5))], f = b && b.folderOwner ? $("sbfolder-" + b.folderOwner) : null;
    if (f && f.parentNode === host) host.appendChild(f);
  });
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

// Boutons cliqués exprès : ils agissent même quand l'aimant est coupé (point 73).
["harmonize", "harmoVersion", "changeN", "toggleSm", "setSm", "pickSub", "setSubs", "toggleAst"].forEach(function (n) { if (typeof E[n] === "function") E[n] = explicitly(E[n]); });
E.toggleMagnet = function () {
  var b = aLayers.dragdropdiv0; if (!b) return;
  if (b._magOff) delete b._magOff; else b._magOff = true;
  updateMagnetBtn(); saveToHistory();
  toast(b._magOff ? "Aimant coupé : plus rien ne bouge ni ne s’écrit tout seul. Harmoniser et la barre sous une icône marchent toujours." : "Aimant remis : placement et textes automatiques.");
};
function updateMagnetBtn() {
  var x = $("magnet-btn"); if (!x) return;
  var off = !!(aLayers.dragdropdiv0 && aLayers.dragdropdiv0._magOff);
  x.textContent = off ? "🧲 Aimant coupé" : "🧲 Aimant";
  x.style.background = off ? "#c62828" : ""; x.style.color = off ? "#fff" : "";
  x.title = off ? "Aimant coupé : rien n’est automatique. Clique pour remettre le placement et les textes automatiques." : "Coupe tout ce qui est automatique (placement, aimantation, tailles, textes écrits tout seuls…) pour reprendre la main";
}
E.updateMagnetBtn = updateMagnetBtn;
function init() {
  wrapReqButtons();
  setupResources();
  buildClickModeBars();
  buildHarmoBar();
  E.setTagMode(tagMode);
  E.renderHome();
  initSections();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
