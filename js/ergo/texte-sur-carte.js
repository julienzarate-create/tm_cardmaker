"use strict";
// ============================================================
// Point 290 (18 décembre) : MODIFIER UN TEXTE DIRECTEMENT SUR LA CARTE, comme dans Word.
// Double-clic sur un texte : une zone d'écriture s'ouvre à sa place, curseur à l'endroit cliqué. On peut sélectionner une
// partie du texte ; une petite barre flottante propose Gras, Italique et la casse (MAJUSCULES / minuscules / Première
// Lettre). Ctrl+B et Ctrl+I marchent aussi. On sort par Échap ou par un clic en dehors : le texte est gardé.
// Le champ « Contenu » du panneau reste là, comme avant.
// Sauvegarde : le texte reste dans `data` (inchangé) ; la mise en forme partielle est un champ facultatif
//   _fmt = { t: <texte au moment du réglage>, r: [[début, fin, "b" | "i" | "bi" | ""], …] }
// (positions dans `data`, fin exclue ; "" = ni gras ni italique). Ancien fichier : pas de champ, rien ne change.
// ============================================================
(function () {
  var E = window.TMErgo;
  // ---------- Mise en forme partielle : lecture ----------
  function baseFlags(l) { return (/bold|[6-9]00/.test(String(l.weight || "")) ? "b" : "") + (/italic|oblique/.test(String(l.style || "")) ? "i" : ""); }
  // Le texte a changé ailleurs (champ « Contenu », description automatique) : les plages suivent (début et fin communs).
  function remap(l) {
    var f = l._fmt, d = String(l.data == null ? "" : l.data);
    if (!f || !f.r || !f.r.length) return null;
    if (f.t === d) return f.r;
    var o = String(f.t || ""), p = 0, s = 0;
    while (p < o.length && p < d.length && o[p] === d[p]) p++;
    while (s < o.length - p && s < d.length - p && o[o.length - 1 - s] === d[d.length - 1 - s]) s++;
    var delta = d.length - o.length, oe = o.length - s;
    function mp(x) { return x <= p ? x : x >= oe ? x + delta : p; }
    var r = f.r.map(function (q) { return [mp(q[0]), mp(q[1]), q[2]]; }).filter(function (q) { return q[1] > q[0]; });
    l._fmt = r.length ? { t: d, r: r } : undefined;
    if (!r.length) delete l._fmt;
    return r.length ? r : null;
  }
  // Point 117 (habillage 7) : la phrase « Payez son coût, puis jouez cette carte devant n'importe quel joueur… » (PV à fond
  // rouge sur une carte verte ou bleue) est toujours en GRAS dans la description, point final compris. null = absente.
  function grasAuto(l) {
    var ph = E.PV_ROUGE_DONNER; if (!ph || !l || l.type !== "text") return null;
    var d = String(l.data || ""), i = d.indexOf(ph); if (i < 0) return null;
    var f = i + ph.length; if (d.charAt(f) === ".") f++;
    return [i, f];
  }
  E.grasAuto = grasAuto;
  // Drapeaux de chaque caractère du texte (null = pas de mise en forme partielle).
  function charFlags(l) {
    var r = remap(l), g = grasAuto(l); if (!r && !g) return null;
    var d = String(l.data || ""), base = baseFlags(l), out = new Array(d.length);
    for (var i = 0; i < d.length; i++) out[i] = base;
    (r || []).forEach(function (q) { for (var j = Math.max(0, q[0]); j < Math.min(d.length, q[1]); j++) out[j] = q[2] || ""; });
    if (g) for (var k = g[0]; k < g[1]; k++) if (out[k].indexOf("b") < 0) out[k] = "b" + out[k];
    return out;
  }
  E.fmtFlags = charFlags;
  function fontFor(l, fl) {
    var it = fl.indexOf("i") >= 0, b = fl.indexOf("b") >= 0;
    return (it ? "italic" : "normal") + " " + (b ? "bold" : "normal") + " " + l.height + "px " + l.font;
  }
  // Retrouve, pour chaque ligne affichée, la position de ses caractères dans le texte (espaces multiples tolérés).
  function mapLines(text, lines) {
    var p = 0, out = [];
    lines.forEach(function (ln) {
      var idx = [];
      while (p < text.length && /\s/.test(text[p]) && ln.length && !/\s/.test(ln[0])) p++;
      for (var k = 0; k < ln.length; k++) {
        var ch = ln[k];
        if (/\s/.test(ch)) { idx.push(p < text.length && /\s/.test(text[p]) ? p : Math.max(0, p - 1)); while (p < text.length && /\s/.test(text[p])) p++; continue; }
        while (p < text.length && text[p] !== ch && /\s/.test(text[p])) p++;
        idx.push(p); p++;
      }
      out.push(idx);
    });
    return out;
  }
  function segments(l, ln, idx, flags) {
    var segs = [], cur = null;
    for (var k = 0; k < ln.length; k++) {
      var f = flags[idx[k]] !== undefined ? flags[idx[k]] : baseFlags(l);
      if (!cur || cur.f !== f) { cur = { f: f, s: "" }; segs.push(cur); }
      cur.s += ln[k];
    }
    return segs;
  }
  function drawLine(ctx, l, segs, x, y, align) {
    var w = 0;
    segs.forEach(function (sg) { ctx.font = fontFor(l, sg.f); sg.w = ctx.measureText(sg.s).width; w += sg.w; });
    var x0 = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
    ctx.textAlign = "left";
    segs.forEach(function (sg) { ctx.font = fontFor(l, sg.f); ctx.fillText(sg.s, x0, y); x0 += sg.w; });
  }
  var editId = null;
  // Appelé par drawProject pour chaque texte : true = déjà dessiné ici (texte mis en forme, ou caché pendant l'édition).
  E.drawFmtText = function (ctx, l) {
    if (editId && aLayers[editId] === l && !window.TM_CLEAN) return true;   // la zone d'écriture est par-dessus
    var flags = charFlags(l); if (!flags) return false;
    if (E.titreVue) l = E.titreVue(l);   // points 301 et 303
    var text = capsText(l, l.data);
    ctx.fillStyle = l.color;
    var fl = E.flowLines ? E.flowLines(l) : null;
    if (fl) {
      var m = mapLines(text, fl.map(function (q) { return q.t; }));
      fl.forEach(function (q, i) { drawLine(ctx, l, segments(l, q.t, m[i], flags), q.cx, q.by, "center"); });
      return true;
    }
    ctx.font = fontFor(l, baseFlags(l));
    var lines = [];
    text.split("\n").forEach(function (line) {
      var spl = line.split(" ");
      while (spl.length) {
        var o = spl.shift();
        while (spl.length && ctx.measureText(o + " " + spl[0]).width < l.width) o += " " + spl.shift();
        lines.push(o);
      }
    });
    var mm = mapLines(text, lines);
    lines.forEach(function (ln, i) { drawLine(ctx, l, segments(l, ln, mm[i], flags), l.x, l.y + (Number(l.height) + Number(l.lineSpace || 0)) * i, l.justify || "left"); });
    if (l._titreVue && l.font !== "Prototype" && window.TMPolices) TMPolices.accents(ctx, l);   // point 502
    return true;
  };

  // ---------- Zone d'écriture sur la carte ----------
  var ed = null, barre = null;
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function htmlOf(l) {
    var d = String(l.data || ""), flags = charFlags(l), base = baseFlags(l), h = "", cur = null, buf = "";
    function flush() {
      if (!buf) return;
      var st = cur === base ? "" : "font-weight:" + (cur.indexOf("b") >= 0 ? "bold" : "normal") + ";font-style:" + (cur.indexOf("i") >= 0 ? "italic" : "normal");
      h += st ? '<span style="' + st + '">' + esc(buf) + "</span>" : esc(buf); buf = "";
    }
    for (var i = 0; i < d.length; i++) { var f = flags ? flags[i] : base; if (f !== cur) { flush(); cur = f; } buf += d[i]; }
    flush();
    return h;
  }
  // Lit la zone d'écriture : texte brut + plages de mise en forme (d'après le style réellement affiché).
  function lire(root, base) {
    var txt = "", fl = [];
    (function walk(n) {
      if (n.nodeType === 3) {
        var cs = getComputedStyle(n.parentNode), f = (Number(cs.fontWeight) >= 600 || cs.fontWeight === "bold" ? "b" : "") + (cs.fontStyle === "italic" ? "i" : "");
        for (var k = 0; k < n.data.length; k++) { txt += n.data[k]; fl.push(f); }
        return;
      }
      if (n.nodeName === "BR") { txt += "\n"; fl.push(base); return; }
      var blk = n !== root && /^(DIV|P)$/.test(n.nodeName);
      if (blk && txt.length && txt[txt.length - 1] !== "\n") { txt += "\n"; fl.push(base); }
      for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
    })(root);
    txt = txt.replace(/\u00a0/g, " ");
    // Pas de retour à la ligne de trop à la fin.
    while (txt.length && txt[txt.length - 1] === "\n") { txt = txt.slice(0, -1); fl.pop(); }
    var r = [], a = -1;
    for (var i = 0; i <= txt.length; i++) {
      var f = i < txt.length ? fl[i] : base;
      if (a >= 0 && (f === base || f !== fl[a])) { r.push([a, i, fl[a]]); a = -1; }
      if (a < 0 && i < txt.length && f !== base) a = i;
    }
    return { t: txt, r: r };
  }
  function echelle() { var cv = $("cmcanvas"); return cv ? (cv.offsetWidth || 826) / 826 : 1; }
  // ---------- Point 32 (habillage 2) : la zone d'écriture reste dans le cadre du texte, la police suit en direct ----------
  // Titre : la zone a la largeur du bandeau du titre (avant : une bande sur toute la largeur de l'écran) ; à chaque lettre,
  // la taille est recalculée avec le MÊME calcul que le dessin de la carte (E.titreVue), donc ce qu'on voit est ce qui sera
  // exporté. Texte de la carte et texte d'ambiance : la mise en page automatique habituelle tourne pendant la frappe (comme
  // quand on écrit dans le champ « Contenu »), la zone suit la taille et la place obtenues.
  // Une petite alerte au-dessus du texte donne la taille de la police : verte à la taille normale, orange si elle est réduite.
  var genre = null, dataAvant = null, _vivT = null, alerte = null;
  function texteVue(l, txt) {
    if (genre !== "titre" || !E.titreVue) return l;
    var tmp = Object.create(l); if (txt !== undefined) tmp.data = txt; tmp._sansMessage = true;
    return E.titreVue(tmp);
  }
  function majAlerte(l, v) {
    if (!alerte) return;
    if (!genre) { alerte.style.display = "none"; return; }
    var nat = genre === "titre" ? E.titreZone(l).nat : genre === "ambiance" && !vertical() && l._hzH0 ? Number(l._hzH0) : (genre === "ambiance" ? FLAVOR_H : E.tailleVoulue(l));
    var t = Math.round(Number(v.height) * 10) / 10, reduit = t < nat - 0.05;
    alerte.style.display = "";
    alerte.className = reduit ? "reduit" : "ok";
    alerte.textContent = reduit ? "Police réduite : " + String(t).replace(".", ",") + " px" : "Taille normale : " + String(t).replace(".", ",") + " px";
    if (genre === "titre" && l._tailleForcee) { alerte.className = "reduit"; alerte.textContent = "Taille forcée : " + String(t).replace(".", ",") + " px"; alerte.title = "Taille choisie à la main : le titre peut dépasser du bandeau."; return; }
    alerte.title = reduit ? "Le texte est trop long pour tenir à sa taille normale (" + nat + " px) : la police est réduite, comme sur la carte exportée."
      : "Le texte tient à sa taille normale.";
  }
  // Point 283 : place de l'ambiance et de sa ligne avant l'écriture : chaque lettre repart de là (jamais de décalage qui s'ajoute).
  var geoAvant = null;
  function photoGeo(l) { var r = E.roles(), ln = r.line ? aLayers[r.line] : null; return { x: l.x, w: l.width, y: l.y, f: l._frame ? JSON.stringify(l._frame) : null, ln: ln, lx: ln && ln.x, ly: ln && ln.y }; }
  function remettreGeo(l) { var g = geoAvant; if (!g) return; l.data = dataAvant; l.x = g.x; l.width = g.w; l.y = g.y; if (g.f) l._frame = JSON.parse(g.f); else delete l._frame; if (g.ln) { g.ln.x = g.lx; g.ln.y = g.ly; } }
  function enDirect() {
    var l = aLayers[editId]; if (!l || !genre) return;
    var txt = lire(ed, baseFlags(l)).t;
    if (genre === "titre") { poser(l, txt); return; }
    clearTimeout(_vivT);
    _vivT = setTimeout(function () {
      var l2 = aLayers[editId]; if (!l2 || l2 !== l) return;
      if (genre !== "ambiance") l.data = txt;
      try {
        if (genre === "description" && E.autoDescription) E.autoDescription(editId, true);
        else if (genre === "ambiance") { remettreGeo(l); E.poserTexteAmbiance(l, txt); if (vertical()) { /* point 283 : calé, sa ligne le suit */ } else if (E.hzFlavorFit && E.hzFlavorFit()) E.hzLayoutAll(); }
      } catch (e) { console.warn("[TM]", e); }
      drawProject(); poser(l);
    }, 90);
  }
  // Distance entre le haut de la zone d'écriture et la ligne de base de sa 1re ligne, mesurée par le navigateur avec la même
  // police et la même hauteur de ligne (zone de mesure invisible, jamais dans la zone d'écriture : le curseur ne bouge pas).
  var _mesure = null, _sonde = null;
  function baseDansZone(police, hl) {
    if (!_mesure) {
      _mesure = document.createElement("div");
      _mesure.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;padding:0;border:0;margin:0";
      _mesure.appendChild(document.createTextNode("ÉHg"));
      _sonde = document.createElement("span");
      _sonde.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
      _mesure.appendChild(_sonde);
      document.body.appendChild(_mesure);
    }
    _mesure.style.font = police; _mesure.style.lineHeight = hl + "px";
    return _sonde.offsetTop;
  }
  function poser(l, txt) {
    var l0 = l;
    l = genre === "titre" ? texteVue(l, txt) : E.titreVue ? E.titreVue(l) : l;   // points 301 et 303 : la zone d'écriture prend la taille et la place du titre dessiné
    var cv = $("cmcanvas"), sc = echelle(), b = E.textBounds(l), fl = genre === "titre" ? null : E.flowLines ? E.flowLines(l) : null;
    var w = fl ? Math.max(b.w + 30, 200) : Math.max(Number(l.width) || 0, b.w) + 8, x;
    if (genre === "titre") { var z = E.titreZone(l0); x = z.x0; w = z.x1 - z.x0; }
    else if (fl) x = b.x + b.w / 2 - w / 2;
    else x = l.justify === "center" ? l.x - w / 2 : l.justify === "right" ? l.x - w : l.x - 4;
    ed.classList.toggle("tx-titre", genre === "titre");
    majAlerte(l0, l);
    var lh = Number(l.height) + Number(l.lineSpace || 0);
    var police = (l.style || "normal") + " " + (l.weight || "normal") + " " + Math.round(Number(l.height) * sc * 10) / 10 + "px " + l.font + (genre === "titre" && l.font !== "Prototype" ? ", Prototype" : "");
    var hl = Math.round(lh * sc * 10) / 10;
    // Point 65 (habillage 5) : la ligne de base du texte tapé tombe EXACTEMENT sur celle du texte dessiné (plus de petit
    // saut au double-clic). Base du dessin : y du titre (vue), sinon haut du cadre + 0,75 × taille (même règle que textBounds).
    var baseCarte = genre === "titre" ? Number(l.y) : b.y + Number(l.height) * 0.75;
    var top = cv.offsetTop + baseCarte * sc - baseDansZone(police, hl);
    ed.style.left = Math.round(cv.offsetLeft + x * sc) + "px";
    ed.style.top = Math.round(top * 10) / 10 + "px";
    ed.style.width = Math.round(w * sc) + "px";
    ed.style.minHeight = Math.round((b.h + 8) * sc) + "px";
    ed.style.font = police;
    ed.style.lineHeight = hl + "px";
    ed.style.color = l.color || "#000";
    ed.style.textAlign = fl ? "center" : (l.justify || "left");
    ed.style.textTransform = (capsVoulu || (E.isTitle && E.isTitle(l))) ? "uppercase" : "none";
    if (genre === "titre") ed.style.textAlign = "center";
    if (barre) {
      barre.style.left = Math.round(cv.offsetLeft + x * sc) + "px";
      barre.style.top = Math.round(Math.min(top, cv.offsetTop + (b.y - 4) * sc) - 40) + "px";
    }
  }
  function creer() {
    var wrap = $("canvas-main-wrap") || document.body;
    if (getComputedStyle(wrap).position === "static") wrap.style.position = "relative";
    ed = document.createElement("div"); ed.id = "tx-edit"; ed.contentEditable = "true"; ed.spellcheck = true; ed.setAttribute("lang", "fr");
    ed.addEventListener("keydown", function (e) {
      e.stopPropagation();
      if (e.key === "Escape") { e.preventDefault(); fermer(true); return; }
      if (e.key === "Enter") { e.preventDefault(); document.execCommand("insertText", false, "\n"); }
    });
    // Point 302 : « AA » actif = ce qui est tapé sort en MAJUSCULES.
    ed.addEventListener("beforeinput", function (e) {
      if (!majOn || e.inputType !== "insertText" || !e.data) return;
      var up = e.data.toLocaleUpperCase("fr-FR"); if (up === e.data) return;
      e.preventDefault(); document.execCommand("insertText", false, up);
    });
    ["mousedown", "click", "dblclick", "mouseup", "wheel"].forEach(function (k) { ed.addEventListener(k, function (e) { e.stopPropagation(); }); });
    // Coller : texte brut seulement.
    ed.addEventListener("paste", function (e) { e.preventDefault(); var t = (e.clipboardData || window.clipboardData).getData("text"); document.execCommand("insertText", false, t); });
    wrap.appendChild(ed);
    barre = document.createElement("div"); barre.id = "tx-barre";
    function bt(txt, title, fn, css) {
      var b = document.createElement("button"); b.type = "button"; b.innerHTML = txt; b.title = title; if (css) b.style.cssText = css;
      b.addEventListener("mousedown", function (e) { e.preventDefault(); e.stopPropagation(); fn(); });
      barre.appendChild(b); return b;
    }
    bt("<b>G</b>", "Gras (Ctrl+B) sur le texte sélectionné", function () { document.execCommand("bold"); });
    bt("<i>I</i>", "Italique (Ctrl+I) sur le texte sélectionné", function () { document.execCommand("italic"); });
    btCasse = bt("aa", "", casse);
    btCasse.id = "tx-casse";
    bt("✓", "Terminer (ou Échap, ou clic en dehors)", function () { fermer(true); }, "margin-left:6px");
    alerte = document.createElement("span"); alerte.id = "tx-alerte"; alerte.style.display = "none"; barre.appendChild(alerte);   // point 32
    ed.addEventListener("input", enDirect);
    ["mousedown", "click", "dblclick"].forEach(function (k) { barre.addEventListener(k, function (e) { e.stopPropagation(); }); });
    wrap.appendChild(barre);
    // Clic en dehors : on garde le texte et on sort.
    document.addEventListener("mousedown", function (e) {
      if (!editId) return;
      if (ed.contains(e.target) || barre.contains(e.target)) return;
      fermer(true);
    }, true);
  }
  // Point 302 (18 décembre) : « Aa » devient un interrupteur dont on voit l'état.
  //  - Actif : bouton enfoncé, « AA » ; ce qui est tapé sort en majuscules ; le texte sélectionné passe en majuscules.
  //  - Inactif : « aa » ; frappe normale ; le texte sélectionné passe en minuscules.
  //  - Texte réglé « tout en majuscules » (case du calque) : l'interrupteur la reflète et la change à la sortie.
  //  - Titre de carte : toujours en majuscules (règle de la PR 51), l'interrupteur reste actif.
  // Avant, le bouton ne faisait rien sans sélection, et sur un texte affiché en majuscules on ne voyait aucun changement.
  var majOn = false, capsVoulu = false, btCasse = null, estTitre = false;
  function majEtat() {
    if (!btCasse) return;
    btCasse.innerHTML = majOn ? "AA" : "aa";
    btCasse.classList.toggle("on", majOn);
    btCasse.setAttribute("aria-pressed", majOn ? "true" : "false");
    btCasse.title = estTitre ? "Le titre de la carte est toujours en MAJUSCULES"
      : majOn ? "MAJUSCULES activées : ce que tu tapes (et le texte sélectionné) passe en majuscules. Clic : minuscules"
        : "Minuscules : frappe normale (le texte sélectionné passe en minuscules). Clic : MAJUSCULES";
  }
  function casse() {
    if (estTitre) { majOn = true; majEtat(); if (E.toast) E.toast("Le titre de la carte est toujours en majuscules."); return; }
    majOn = !majOn;
    var l = aLayers[editId];
    if (l && (l.caps || capsVoulu !== !!l.caps)) { capsVoulu = majOn; ed.style.textTransform = majOn ? "uppercase" : "none"; }
    majEtat();
    changerSelection(majOn);
  }
  // Le texte sélectionné passe en majuscules (haut = true) ou en minuscules (mise en forme gardée).
  function changerSelection(haut) {
    var sel = window.getSelection(); if (!sel.rangeCount) return;
    var rg = sel.getRangeAt(0); if (rg.collapsed || !ed.contains(rg.commonAncestorContainer)) return;
    var nodes = [], w = document.createTreeWalker(ed, 4, null)   // 4 = textes seulement;
    for (var n = w.nextNode(); n; n = w.nextNode()) if (rg.intersectsNode(n)) nodes.push(n);
    var parts = nodes.map(function (n) {
      var a = n === rg.startContainer ? rg.startOffset : 0, b = n === rg.endContainer ? rg.endOffset : n.data.length;
      return { n: n, a: a, b: b, s: n.data.slice(a, b) };
    });
    var all = parts.map(function (p) { return p.s; }).join(""), up = all.toLocaleUpperCase("fr-FR"), lo = all.toLocaleLowerCase("fr-FR");
    var nv = haut ? up : lo;
    if (nv.length !== all.length) nv = all;
    var k = 0;
    parts.forEach(function (p) { var s2 = nv.slice(k, k + p.s.length); k += p.s.length; p.n.data = p.n.data.slice(0, p.a) + s2 + p.n.data.slice(p.b); });
    var r2 = document.createRange(); r2.setStart(parts[0].n, parts[0].a); var lp = parts[parts.length - 1]; r2.setEnd(lp.n, lp.b);
    sel.removeAllRanges(); sel.addRange(r2);
  }
  // Ouvre la zone d'écriture sur le texte (curseur à l'endroit du double-clic).
  E.ouvrirTexteSurCarte = function (id, clientX, clientY) {
    var l = aLayers[id]; if (!l || l.type !== "text") return false;
    if (editId) fermer(true);
    if (!ed) creer();
    editId = id;
    estTitre = !!(E.isTitle && E.isTitle(l));
    var rr = E.roles ? E.roles() : {};
    genre = estTitre ? "titre" : id === rr.description ? "description" : id === rr.flavor ? "ambiance" : null;
    dataAvant = l.data; geoAvant = genre === "ambiance" && vertical() ? photoGeo(l) : null;
    capsVoulu = !!l.caps; majOn = estTitre || capsVoulu;
    ed.innerHTML = htmlOf(l);
    poser(l);
    ed.style.display = "block"; barre.style.display = "flex"; majEtat();
    drawProject();
    ed.focus();
    var sel = window.getSelection(), rg = null;
    if (clientX !== undefined && document.caretRangeFromPoint) rg = document.caretRangeFromPoint(clientX, clientY);
    else if (clientX !== undefined && document.caretPositionFromPoint) { var cp = document.caretPositionFromPoint(clientX, clientY); if (cp) { rg = document.createRange(); rg.setStart(cp.offsetNode, cp.offset); } }
    if (!rg || !ed.contains(rg.startContainer)) { rg = document.createRange(); rg.selectNodeContents(ed); rg.collapse(false); }
    sel.removeAllRanges(); sel.addRange(rg);
    return true;
  };
  function fermer(garder) {
    var id = editId, l = id && aLayers[id]; if (!id) return;
    fermer0(garder);
    // Point 736 : texte créé d'un double-clic et laissé vide : rien ne reste sur la carte.
    if (E.texteNeuf === id) { E.texteNeuf = null; if (l && !String(l.data || "").trim()) { E.removeLayer(id); drawProject(); saveToHistory(); } else if (l && E.nommerTexte) E.nommerTexte(id); }
  }
  function fermer0(garder) {
    var id = editId, l = aLayers[id];
    editId = null; clearTimeout(_vivT);
    ed.style.display = "none"; barre.style.display = "none";
    // Point 32 : la mise en page en direct a pu écrire le texte en cours dans le calque : on repart du texte d'avant, puis le
    // chemin habituel (champ « Contenu ») enregistre le nouveau texte et refait la mise en page.
    var vivant = l && genre && genre !== "titre" && l.data !== dataAvant;
    if (l && genre && genre !== "titre") { l.data = dataAvant; remettreGeo(l); }
    genre = null;
    if (!l || !garder) {
      if (vivant) try { var r0 = E.roles(); if (id === r0.description && E.autoDescription) E.autoDescription(id, true); } catch (e) { console.warn("[TM]", e); }
      drawProject(); return;
    }
    var res = lire(ed, baseFlags(l)), avant = String(l.data || ""), fmtAvant = JSON.stringify(l._fmt || null);
    ed.innerHTML = "";
    if (res.t !== avant) {
      // Même chemin que le champ « Contenu » : le texte est « tapé à la main » (il n'est plus réécrit tout seul).
      var ta = selectedLayerId === id ? $("inputdata") : null;
      if (ta) { ta.value = res.t; try { updateValue(ta); } catch (e) { l.data = res.t; console.warn("[TM]", e); } }
      else { noterSauts(l, avant, res.t); if (E.roles().flavor === id) E.poserTexteAmbiance(l, res.t); else l.data = res.t; }
      if (l.role === "req" && !magnetOff()) arrangeReq();   // point 658 : l'encadré prend la largeur du nouveau texte
    }
    if (res.r.length) l._fmt = { t: String(l.data || ""), r: res.r }; else delete l._fmt;
    var capsChange = !estTitre && capsVoulu !== !!l.caps;
    if (capsChange) { if (typeof setCaps === "function") setCaps(l, capsVoulu); else l.caps = capsVoulu; if (selectedLayerId === id && typeof syncCapsBtn === "function") syncCapsBtn(l); }
    if (capsChange || res.t !== avant || JSON.stringify(l._fmt || null) !== fmtAvant) {
      drawProject();
      try { saveToHistory(); } catch (e) { console.warn("[TM]", e); }
    } else drawProject();
  }
  E.fermerTexteSurCarte = function () { fermer(true); };
  E.texteEnEdition = function () { return editId; };
})();
