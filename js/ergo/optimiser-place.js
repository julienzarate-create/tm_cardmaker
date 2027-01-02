"use strict";
// ============================================================
// Flux de création de séries (22 décembre 2026), partie C : « OPTIMISER LA PLACE »
// Le travail d'un infographiste, en un clic (cartes projet verticales) :
//  - C0, règle absolue : les textes et les icônes restent à leur taille NATIVE (100 %, texte 28, interligne 4). S'il manque de la
//    place, c'est l'IMAGE qui rétrécit, jamais eux ; Julien les réduit lui-même s'il le veut ;
//  - zone du haut (cartes bleues) : la rangée d'icônes juste sous le titre, le texte juste sous les icônes ;
//  - zone du bas : ambiance le plus bas possible (2 lignes au plus si elle tient), description et icônes juste au-dessus,
//    dans la disposition qui prend le moins de hauteur (icônes au-dessus, à gauche, ou empilées à la verticale) ;
//  - puis le haut et le bas de l'illustration sont poussés vers les textes, sans dépasser la hauteur utile pour la forme de l'image
//    (point 541, `hauteurUtile`) : au-delà, elle serait trop agrandie et coupée sur les côtés ;
//  - les cadres orange des textes sont serrés sur le texte (C5) : ils tiennent la mise en page, Julien affine à la main.
// Rien ne dépasse du cadre de la carte, rien ne se superpose : les courbes ci-dessous sont mesurées sur les images des modèles.
// Champ FACULTATIF `_place` sur le calque de fond : la carte a été optimisée (« Harmoniser » défait alors cette mise en page) ;
// `_sm.vert` posé ici porte aussi `_vertPlace` sur l'icône. Ancien fichier = pas de champ = rien ne change.
// ============================================================
(function () {
  // Courbes des modèles, tous les 10 px de x = 80 à x = 740. BAS : début de la zone grise du bas, par rapport à BODY_TOP.
  // HAUT : fin de la zone grise du haut (cartes bleues), par rapport à BLUE_TOP[1]. TITRE : bas du bandeau du titre.
  var X0 = 80, PAS = 10;
  function courbe(txt) { return txt.split(" ").map(Number); }
  var BAS = {
    blue: courbe("-29 -26 -23 -20 -17 -14 -11 -9 -7 -5 -3 -1 1 2 4 5 7 8 9 10 11 12 13 28 34 36 36 36 36 36 37 37 37 37 37 37 37 37 37 37 37 36 34 26 15 14 13 12 12 11 10 8 7 6 4 3 1 -1 -3 -5 -8 -10 9 9 9 9 -28"),
    green: courbe("-4 -5 -5 -5 -6 -6 -6 -6 -7 -7 -7 -7 -8 -8 -8 -8 -8 -8 -9 -9 -9 -9 -9 -9 -9 -9 -9 -9 -9 -9 -9 -9 -9 -9 -9 -9 -9 -9 -9 -9 -9 -9 -9 -9 -9 -9 -9 -9 -8 -8 -8 -8 -8 -7 -7 -7 -7 -7 -6 -6 -6 -6 16 16 16 16 -5"),
    red: courbe("-7 -7 -7 -7 -7 -7 -7 -7 -7 -7 -7 -7 -7 -6 -6 -6 -6 -6 -6 -6 -6 -6 -6 -6 -6 14 14 14 14 14 14 14 14 14 14 14 14 14 14 14 14 14 14 -7 -7 -7 -7 -7 -7 -7 -7 -7 -7 -7 -7 -7 -7 -7 -7 -7 -7 -7 8 8 8 8 -7")
  };
  var HAUT = courbe("0 3 7 10 13 16 18 20 22 24 26 28 29 31 32 34 35 36 37 38 39 40 38 30 26 26 26 26 26 26 26 26 26 26 26 26 26 26 26 26 26 26 27 31 42 43 43 42 41 40 39 38 36 35 34 32 30 28 26 24 22 19 16 13 9 6 2");
  var TITRE = courbe("219 219 220 220 221 221 222 222 223 223 224 224 224 225 225 225 226 226 226 227 227 227 227 227 228 228 228 228 228 228 229 229 229 229 229 229 229 229 229 229 229 228 228 228 228 228 228 227 227 227 227 226 226 226 225 225 225 224 224 223 223 222 222 221 221 220 220");
  var MARGE = 9;          // vide gardé entre un élément et le bord d'une zone
  var FL_X0 = 80, FL_MARGE = 8;
  function extreme(c, x0, x1, fn) {
    var a = Math.max(0, Math.min(c.length - 1, Math.floor((x0 - X0) / PAS))), b = Math.max(a, Math.min(c.length - 1, Math.ceil((x1 - X0) / PAS))), v = c[a];
    for (var i = a + 1; i <= b; i++) v = fn(v, c[i]);
    return v;
  }
  function famille(tpl) { return String(tpl || E.templateName()).split("_")[0]; }
  // Début de la zone grise du bas / fin de la zone grise du haut entre x0 et x1, pour l'image telle qu'elle est réglée.
  E.grisBas = function (x0, x1) { var c = BAS[famille()]; return c ? bodyTop() + extreme(c, x0, x1, Math.max) : bodyTop(); };
  E.grisHaut = function (x0, x1) { var bt = BLUE_TOP[E.templateName()]; return bt ? bt[1] + extreme(HAUT, x0, x1, Math.min) : null; };
  function base() { return aLayers.dragdropdiv0 || null; }
  E.placeOptimisee = function () { var b = base(); return !!(b && b._place); };

  // ---------- Remise à zéro : ce que « Optimiser la place » avait posé ----------
  E.placeEffacer = function () {
    var b = base(), r = roles(); if (!b || !b._place) return false;
    delete b._place; delete b._imgH; delete b._tplVerrou; delete b._placeV; delete b._placeN; delete b._placeH; delete b._placeAmb;
    [r.description, r.flavor].concat(effectTexts().map(idOf)).forEach(function (id) {
      var l = id && L(id); if (!l) return;
      delete l._frame; delete l._flow; delete l._overflow;
      if (l._alignPlace) { delete l._align; delete l._alignPlace; }
      if (l._evitPlace !== undefined) { if (l._evitPlace === "") delete l._evit; else l._evit = l._evitPlace; delete l._evitPlace; }
    });
    ids().map(L).forEach(function (l) {
      if (l && l._affPlace) { delete l._affPlace; if (l._sm) delete l._sm.aff; if (l.type === "block" && l._sm) l.width = smartWidth(l); }
      if (!l || !l._vertPlace) return;
      delete l._vertPlace; if (l._sm) delete l._sm.vert;
      if (typeof vertSync === "function") vertSync(l);
      l.width = smartWidth(l);
    });
    if (E.imgGeoSync) E.imgGeoSync();
    return true;
  };

  // ---------- Titre (C2) ----------
  // Point 793 (1er janvier 2027), RÈGLE DE JULIEN, qui remplace la recherche de hauteur du point 781 :
  //   1) le titre est centré en hauteur dans son bandeau de couleur : c'est la priorité ;
  //   2) ensuite seulement, la plus grande police possible à cette hauteur (E.titreVue : le titre rétrécit s'il dépasse du bandeau ou
  //      touche la case du coût ou un badge ; il ne descend plus pour l'éviter).
  // Centre du bandeau = TITRE_CENTRE : le bandeau de couleur va de y = 164 à y = 232 environ sur les modèles (son bas remonte à 226 sous
  // la languette du milieu). C'est le titre ENTIER, accents compris, qui est centré (E.titreVue centre déjà ce qui est écrit autour du Y du
  // calque) : cela donne Y = 221 pour tous les titres, la hauteur de référence de Julien (point 189). Vérifié sur ses 41 cartes validées du
  // 1er janvier : il laisse à 221 les titres avec accent comme les autres ; centrer les seules capitales (point 781) les remontait de 4 px.
  // Un titre déplacé à la main depuis le dernier rangement ne bouge plus : `_yAuto` (champ facultatif du RAW) garde la hauteur donnée ici.
  var TITRE_CENTRE = 198;
  E.placerTitre = function () {
    var r = roles(), t = r.title ? L(r.title) : null; if (!t || t._autoOff || Math.abs(Number(t.x) - 413) >= 30) return false;
    if (t._yAuto !== undefined && Number(t.y) !== Number(t._yAuto)) return false;
    // La police suit la place (jamais au-dessus de la taille du calque). Le réglage général « Taille automatique du titre » le fait déjà, en
    // évitant aussi la case du coût : on ne pose l'ajustement propre au titre que s'il est coupé.
    if (!t._tailleForcee && !E.titreAuto()) t._ajustCadre = true;
    var y0 = Math.round(TITRE_CENTRE - TITRE_YC_DEFAUT + TITRE_Y_DEFAUT);
    t.y = y0;
    // Point 803 (2 janvier 2027), retouche du 793 d'après ses 59 cartes validées depuis :
    //  - carte BLEUE dont le titre porte un accent (É, È, Ê, À…) : 4 px plus haut (8 cartes sur 8 : le bandeau bleu est plus bas sous la
    //    languette, l'accent y paraît tassé). Cartes vertes et rouges avec accent : ses gestes sont irréguliers, elles restent à 221 ;
    //  - titre long SANS accent que la case du coût ou un badge fait rétrécir à 221 : il descend, de TITRE_DESCEND px au plus, à la hauteur
    //    la plus proche du centre qui lui rend la plus grande taille, et seulement si la taille y gagne (OF114 : 42,5 → 50) ;
    //  - tous les autres : 221.
    var accent = titreAccent(t);
    if (accent && /^blue/.test(E.templateName() || "")) t.y = y0 - TITRE_MONTE_ACCENT;
    else if (!accent && !t._tailleForcee) {
      var h0 = Number(E.titreVue(t).height), best = h0, yb = y0;
      if (h0 < Number(t.height) - 0.05) for (var dy = 1; dy <= TITRE_DESCEND; dy++) { t.y = y0 + dy; var h = Number(E.titreVue(t).height); if (h > best + 0.05) { best = h; yb = t.y; } }
      t.y = yb;
    }
    t._yAuto = t.y;
    return true;
  };
  var TITRE_MONTE_ACCENT = 4, TITRE_DESCEND = 5;
  // Une capitale du titre porte-t-elle un accent au-dessus d'elle ? (la cédille, sous la lettre, ne compte pas)
  function titreAccent(t) { return /[\u0300-\u0326\u0328-\u036f]/.test(capsText(t, String(t.data || "")).normalize("NFD")); }
  // Point 793 : la même règle à l'ouverture d'une carte PAS ENCORE VALIDÉE (appelée par « Mes cartes » ; jamais pour une carte validée).
  // Seulement si le titre est encore à une hauteur donnée par le site : celle d'un modèle (218 ou 221) ou celle du dernier rangement
  // (`_yAuto`). Un titre placé à la main ne bouge pas. Renvoie vrai si le titre a changé de hauteur.
  E.titreOuverture = function () {
    if (!vertical() || magnetOff()) return false;
    var r = roles(), t = r.title ? L(r.title) : null; if (!t || !String(t.data || "").trim()) return false;
    var y = Number(t.y);
    if (t._yAuto === undefined && y !== TITRE_Y_DEFAUT && y !== 221) return false;
    return E.placerTitre() && Number(t.y) !== y;
  };

  // ---------- Texte d'ambiance (C4) ----------
  function cordeVP(y0, y1, m) {   // bord gauche du rond des PV entre deux hauteurs (null : le rond n'est pas à cette hauteur)
    var v = typeof vpCircleObs === "function" ? vpCircleObs(m) : null; if (!v) return null;
    var R = v.r + v.m; if (y0 >= v.cy + R || y1 <= v.cy - R) return null;
    var yc = Math.max(y0, Math.min(y1, v.cy));
    return v.cx - Math.sqrt(Math.max(0, R * R - (yc - v.cy) * (yc - v.cy)));
  }
  // Rectangles des éléments posés dans la pastille PV (chiffre, icône), qui débordent parfois à gauche du rond.
  function rectsVP() {
    var out = vpIcons().map(rectOf).filter(Boolean);
    return out;
  }
  function limiteDroite(y0, y1) {
    var x = SIDE_R, c = cordeVP(y0, y1, FL_MARGE); if (c !== null) x = Math.min(x, c);
    rectsVP().forEach(function (r) { if (r.y < y1 && r.y + r.h > y0) x = Math.min(x, r.x - FL_MARGE); });
    return x;
  }
  // Point 229 : le moins de lignes possible, puis des lignes de longueurs proches (plus de dernier mot tout seul). Si une ligne de
  // moins tient en s'approchant un peu plus du rond des PV, on s'en approche.
  function placerAmbiance() {
    var y = placerAmbianceB(80), x = bordLogo(); if (!x) return y;
    return placerAmbianceB(x);   // point 733 : le texte ne passe plus sous un logo d'extension posé sur le bord gauche
  }
  // Bord droit du logo d'extension que touche une ligne d'ambiance (0 : aucun).
  function bordLogo() {
    var id = roles().flavor, l = id && L(id); if (!l || !String(l.data || "").trim()) return 0;
    var h = Number(l.height) || FLAVOR_H, pas = h + (Number(l.lineSpace) || 0), out = 0, er = edgeRects(6);
    if (er.length) wrapLines(l).forEach(function (t, i) {
      setFont(l); var w = _mctx.measureText(t).width, b = Number(l.y) + i * pas, x = l.justify === "left" ? l.x : l.justify === "right" ? l.x - w : l.x - w / 2, q = { x: x, y: b - h * 0.7, w: w, h: h * 0.9 };
      er.forEach(function (e) { if (inter(q, e)) out = Math.max(out, Math.ceil(e.x + e.w)); });
    });
    return out;
  }
  function placerAmbianceB(bord) {
    var y = placerAmbianceA(bord, 8), r = roles(), fl = r.flavor ? L(r.flavor) : null;
    if (!fl || !String(fl.data || "").trim()) return y;
    var n = countLines(fl); if (n < 2) return y;
    var y2 = placerAmbianceA(bord, 3);
    return countLines(fl) < n ? y2 : placerAmbianceA(bord, 8);
  }
  var AMB_H = FLAVOR_H;   // point 291 : taille essayée (une proposition trop longue est réduite), 28 partout ailleurs
  function placerAmbianceA(bord, marge) {
    FL_X0 = bord; FL_MARGE = marge;
    var r = roles(), fl = r.flavor ? L(r.flavor) : null, ln = r.line ? L(r.line) : null;
    if (!fl || !String(fl.data || "").trim()) return ln ? ln.y : null;
    delete fl._frame; delete fl._overflow; fl.height = AMB_H; fl.justify = "center";
    if (!fl._sautsMain && String(fl.data).indexOf("\n") >= 0) fl.data = String(fl.data).replace(/\s*\n\s*/g, " ");
    var h = AMB_H, pas = h + (Number(fl.lineSpace) || 0), best = null;
    for (var x1 = Math.round(limiteDroite(flavorY() - h * 0.75, flavorY() + h * 0.22)); x1 >= 300; x1 -= 4) {
      fl.width = x1 - FL_X0; fl.x = (FL_X0 + x1) / 2;
      var lines = wrapLines(fl), n = lines.length, ok = true;
      setFont(fl);
      for (var i = 0; i < n && ok; i++) {
        var by = flavorY() - (n - 1 - i) * pas, w = _mctx.measureText(lines[i]).width;
        if (w > fl.width + 1 || fl.x + w / 2 > limiteDroite(by - h * 0.75, by + h * 0.22)) ok = false;
      }
      if (!ok) continue;
      if (!best || n < best.n) best = { n: n, x1: x1, xm: x1 };
      else if (n === best.n && n >= 2) best.x1 = x1;   // la largeur la plus étroite qui garde ce nombre de lignes (lignes équilibrées)
      if (best && n > best.n) break;
    }
    if (!best) best = { n: 0, x1: Math.round(limiteDroite(flavorY() - 120, flavorY())) };
    fl.width = best.x1 - FL_X0; fl.x = (FL_X0 + best.x1) / 2;
    // Lignes équilibrées, puis centrées dans la largeur libre (jusqu'au rond des PV).
    if (best.xm > best.x1) {
      var lg = wrapLines(fl); setFont(fl);
      for (var c = (FL_X0 + best.xm) / 2; c > fl.x; c -= 3) {
        if (lg.every(function (t, k) { var b1 = flavorY() - (lg.length - 1 - k) * pas; return c + _mctx.measureText(t).width / 2 <= limiteDroite(b1 - h * 0.75, b1 + h * 0.22); })) { fl.x = Math.round(c); break; }
      }
    }
    // Une seule ligne : centrée sur la largeur libre, comme les cartes officielles sans PV.
    if (best.n === 1 && best.x1 > 735 && bord <= 80) { fl.width = TEXT_W; fl.x = 413; }
    var nb = countLines(fl), haut = (nb - 1) * pas + h;
    fl.y = flavorY() - (nb - 1) * pas;
    var tb = E.textBounds(fl), y1 = Math.round(tb.y + tb.h + 3), y0 = Math.round(tb.y - 3);
    E.flavorFrameFit(fl, { x: fl.x - fl.width / 2, y: y0, w: fl.width, h: Math.max(haut, y1 - y0) });
    if (fl.y !== flavorY() - (nb - 1) * pas) { var dy = flavorY() - (nb - 1) * pas - fl.y; fl.y += dy; if (fl._frame) fl._frame.ty = Math.round((y0 - fl.y) * 100) / 100; }
    if (ln) { ln.y = fl.y + (ligneY() - flavorY()); ln.x = Math.max(SIDE_L, Math.round(fl.x - ln.len / 2)); }
    if (fl._align) poserJustify(fl, fl._align, { x: fl.x - fl.width / 2, w: fl.width });   // point 281
    return ln ? ln.y : fl.y - h;
  }

  // Point 606 : bouton « Auto » de la ligne d'ambiance : le texte et sa ligne prennent la place des nouvelles cartes, selon le nombre de
  // lignes et le rond des PV. Rien d'autre ne bouge.
  E.ambianceAutoPoser = function () {
    var r = roles(), fl = r.flavor ? L(r.flavor) : null; if (!vertical() || !fl || !String(fl.data || "").trim()) return false;
    if (!r.line) E.adapterLigneAmbiance();
    var h0 = AMB_H; base()._amb = 1; AMB_H = Math.min(FLAVOR_H, Number(fl.height) || FLAVOR_H);
    E._explicit++; try { placerAmbiance(); } finally { E._explicit--; AMB_H = h0; if (E.oublierPositions) E.oublierPositions(); }
    return true;
  };
  E.placerAmbiance = placerAmbiance;
  // L'ambiance est-elle exactement là où « Optimiser la place » la mettrait ? (calculé puis remis tel quel)
  E.ambianceAuto = function () {
    var r = roles(), l = r.flavor && L(r.flavor), ln = r.line ? L(r.line) : null; if (!l || !E.placeOptimisee()) return false;
    var c = ["x", "y", "width", "height", "justify", "data", "_frame", "_overflow"], av = {}, p = ln && [ln.x, ln.y]; c.forEach(function (k) { av[k] = l[k]; });
    placerAmbiance();
    var ok = ["x", "y", "width", "height"].every(function (k) { return Math.abs(Number(l[k]) - Number(av[k])) < 1.5; });
    c.forEach(function (k) { if (av[k] === undefined) delete l[k]; else l[k] = av[k]; }); if (p) { ln.x = p[0]; ln.y = p[1]; }
    return ok;
  };

  // Point 733 : combien de lignes d'ambiance la carte peut porter (1, 2 ou 3), d'après la place réellement libre dans le bas : la hauteur de la
  // zone grise, moins les icônes et la description avec leurs marges. Trois lignes seulement s'il reste vraiment beaucoup de place, une seule
  // si la carte est chargée. Le rond des PV compte par la largeur d'une ligne (E.flavorInfo).
  E.lignesAmbiance = function () {
    var r = roles(), d = r.description ? L(r.description) : null, pas = FLAVOR_H + 4, y0 = 1e9, y1 = -1e9, vert = vertical(), fl = r.flavor ? L(r.flavor) : null;
    function compte(q) { if (!q || !(q.w > 0)) return; y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y + q.h); }
    if (d && String(d.data || "").trim()) compte(E.textBounds(d));
    if (!vert) {   // Prélude, corporation : le vide entre l'ambiance et ce qui est au-dessus d'elle
      if (!fl) return 2;
      var bas = Number(fl.y) + (countLines(fl) - 1) * ((Number(fl.height) || FLAVOR_H) + (Number(fl.lineSpace) || 0)), fb = E.textBounds(fl);
      y1 = -1e9; ids().forEach(function (id) {
        var l = L(id); if (!l || id === r.flavor || l.type === "base" || l.type === "line" || l.type === "effect" || isImage(l) || isGradient(l) || isFrame(l)) return;
        if (l.type === "text" && !String(l.data || "").trim()) return;
        var q = l.type === "text" ? E.textBounds(l) : rectOf(l); if (q && q.y + q.h < bas && q.x < fb.x + fb.w && q.x + q.w > fb.x) y1 = Math.max(y1, q.y + q.h);
      });
      var vide = bas - FLAVOR_H - y1; return vide >= 2 * pas + 60 ? 3 : vide >= pas + 8 ? 2 : 1;
    }
    bodyIconIds().forEach(function (id) { compte(rectOf(L(id))); });
    if (y1 < 0) return 3;
    var fin = ligneY() - MARGE, tpl = E.templateName(), haut = bodyTop(E.placeOptimisee() && BAS[famille()] ? famille() + "_normal" : tpl) + MARGE;
    var libre = magnetOff() ? fin - y1 : fin - haut - (y1 - y0);   // aimant coupé : rien ne bougera, seul le vide sous les éléments compte
    return libre >= 2 * pas + 110 ? 3 : libre >= pas + MARGE ? 2 : 1;
  };

  E.replacerAmbiance = function () {
    var f = base(), av = Number(f._placeAmb) || 0, id = roles().flavor, n;
    E._explicit++; try { E.garderLigneMain(placerAmbiance); } finally { E._explicit--; if (E.oublierPositions) E.oublierPositions(); }
    n = id ? countLines(L(id)) : 0;
    if (n > av && !E._natif) E.optimiserPlace(true, f._placeH ? "harmonieux" : f._placeV);
  };

  // Point 271 : passer d'une proposition à l'autre change le texte d'ambiance et RIEN d'autre : même largeur, même taille, bas du
  // texte à la même place ; seule sa petite ligne le suit s'il prend une ligne de plus.
  // Point 291 : il doit toujours tenir. Plus de deux lignes, élément touché ou sortie de la carte : il est rangé sur la largeur libre,
  // en deux lignes si possible (28, puis un peu plus petit), sinon trois, puis plus petit encore. S'il ne tient vraiment pas, il prend
  // la place la moins gênante et l'appelant le signale (rien d'autre n'est décalé).
  // memo : { avant, apres } rendu par l'appel précédent (l'ambiance rangée autrement reprend sa place d'avant à l'appel suivant).
  var AMB = ["x", "y", "width", "height", "lineSpace", "justify", "_frame", "_overflow"];
  E.changerAmbiance = function (txt, memo, max) {   // max (point 733) : lignes permises à la taille normale, 2 d'habitude
    var r = roles(), id = r.flavor, l = id && L(id), ln = r.line ? L(r.line) : null; if (!l) return null;
    function etat() { var o = {}; AMB.forEach(function (k) { if (l[k] !== undefined) o[k] = l[k]; }); return JSON.parse(JSON.stringify({ t: o, l: ln ? [ln.x, ln.y] : null, d: String(l.data || "") })); }
    function remettre(e) { AMB.forEach(function (k) { if (e.t[k] === undefined) delete l[k]; else l[k] = e.t[k]; }); if (ln && e.l) { ln.x = e.l[0]; ln.y = e.l[1]; } }
    // Éléments touchés par le texte d'ambiance (une entrée par élément).
    function touches() {
      var o = {}, h = Number(l.height) || FLAVOR_H, pas = h + (Number(l.lineSpace) || 0);
      if (!String(l.data || "").trim()) return o;
      var rs = wrapLines(l).map(function (t, i) { setFont(l); var w = _mctx.measureText(t).width, b = Number(l.y) + i * pas, x = l.justify === "left" ? l.x : l.justify === "right" ? l.x - w : l.x - w / 2; return { x: x, y: b - h * 0.7, w: w, h: h * 0.9 }; });
      if (rs.some(function (q) { return vertical() ? q.x < 40 || q.x + q.w > 786 || q.y + q.h > 1054 : q.y + q.h > 735; })) o.hors = 1;   // bord de la carte
      if (vertical()) {
        if (rs[0].y < bodyTop()) o.bande = 1;
        rs.forEach(function (q) { var c = cordeVP(q.y, q.y + q.h, -4); if (c !== null && q.x + q.w > c) o.pv = 1; });
      }
      if (ln) rs.push({ x: ln.x, y: ln.y - 1, w: ln.len, h: 2 });
      ids().forEach(function (i) {
        var e = L(i); if (!e || i === id || i === r.line || e.type === "base" || e.type === "line" || e.type === "effect" || isImage(e) || isGradient(e) || isFrame(e) || (vertical() && cat(e) === "VPs")) return;
        if (e.type === "text" && !String(e.data || "").trim()) return;
        (e.type === "text" ? lignes(e) : [rectOf(e)]).forEach(function (q) { if (q && rs.some(function (a) { return inter(a, q); })) o[i] = 1; });
      });
      return o;
    }
    // Le texte revient avec sa place : sinon le nombre de lignes comparé plus bas n'était pas celui de cette place, et le nouveau texte
    // descendait sous la carte (point 291).
    if (memo && memo.apres === JSON.stringify(etat())) { remettre(memo.avant); if (memo.avant.d !== undefined) l.data = memo.avant.d; }
    var avant = etat(), deja = touches(), suit = vertical() && E.ligneSuit(l), h0 = Number(l.height) || FLAVOR_H, pas0 = h0 + (Number(l.lineSpace) || 0), n0 = countLines(l), f0 = l._frame ? E.frameRect(l, true) : null;
    delete deja.hors; delete deja.pv; Object.keys(deja).forEach(function (k) { if (L(k) && cat(L(k)) === "icons_extensions") delete deja[k]; });   // point 733 : jamais sur un logo ni sur les PV, même si l'ancien texte y était
    function genent() { var t = touches(); return Object.keys(t).filter(function (k) { return !deja[k]; }).length; }
    l.data = String(txt || "").replace(/\.\s*$/, ""); delete l._sautsMain; delete l._fmt; delete l._flow;
    var dn = String(l.data).trim() ? countLines(l) - n0 : 0;
    l.y = Number(l.y) - dn * pas0; if (ln && (suit || !vertical())) ln.y -= dn * pas0;
    if (f0) { var haut = Math.min(f0.y, l.y - h0 * 0.8); l._frame = { h: f0.y + f0.h - haut, ty: haut - l.y }; delete l._overflow; }
    if (!genent() && countLines(l) <= Math.max(2, max || 2)) return { tropLongue: false, memo: null };
    function rendre(gene) { return { tropLongue: !!gene, memo: { avant: avant, apres: JSON.stringify(etat()) } }; }
    if (!vertical()) {   // Prélude, corporation : le calcul habituel (le bloc monte, puis l'interligne, puis la taille)
      E._explicit++; try { l._hzH0 = l._hzH0 || h0; E.hzFlavorFit(); } finally { E._explicit--; }
      return rendre(genent());
    }
    var essais = [], moins = null;
    if (max === 3) essais.push([28, 3]);
    [28, 27, 26, 25, 24].forEach(function (h) { essais.push([h, 2]); });
    [28, 27, 26, 25, 24, 23, 22].forEach(function (h) { essais.push([h, 3]); });
    [23, 22, 21, 20].forEach(function (h) { essais.push([h, 2]); });
    [21, 20, 19, 18, 17, 16].forEach(function (h) { essais.push([h, 4]); });
    for (var e = 0; e < essais.length; e++) {
      AMB_H = Math.min(essais[e][0], Math.max(16, FLAVOR_H));
      E._explicit++; try { if (suit) placerAmbiance(); else E.garderLigneMain(placerAmbiance); } finally { AMB_H = FLAVOR_H; E._explicit--; if (E.oublierPositions) E.oublierPositions(); }
      if (countLines(l) > essais[e][1]) continue;
      var g = genent(); if (!g) return rendre(0);
      if (!moins || g < moins.g) moins = { g: g, e: etat() };
    }
    if (moins) remettre(moins.e);
    return rendre(1);
  };

  // ---------- Déplacement d'un bloc d'icônes ----------
  function rectDe(liste) { var b = unionRect(liste); return b ? { x: b.x, y: b.y, w: b.w, h: b.h } : null; }
  function bouger(liste, dx, dy) {
    liste.forEach(function (id) {
      var l = L(id); if (!l) return;
      l.x = Math.round(l.x + dx); l.y = Math.round(l.y + dy);
      if (l.type === "production") followBox(l);
    });
  }
  function avecAst(liste) {   // les astérisques comptent dans la place prise
    var out = liste.slice();
    liste.forEach(function (id) { astsOf(L(id)).forEach(function (a) { out.push(idOf(a)); }); });
    return out;
  }
  // Vide entre un rectangle et la zone grise du bas : de combien l'image pourrait descendre (négatif : elle doit remonter).
  function jeuBas(rc) { return rc.y - MARGE - E.grisBas(rc.x, rc.x + rc.w); }
  function lignes(d) {
    var fl = E.flowLines(d), h = Number(d.height) || DESC_H; setFont(d);
    if (!fl) return [E.textBounds(d)];
    return fl.map(function (ln) { var w = _mctx.measureText(ln.t).width; return { x: ln.cx - w / 2, y: ln.by - h * 0.75, w: w, h: h * 0.97 }; });
  }
  // Écart entre la ligne la plus longue et la plus courte : à hauteur égale, le texte le mieux équilibré gagne (pas de mot seul).
  function ecart(d) { var ws = lignes(d).map(function (q) { return q.w; }); return Math.max.apply(null, ws) - Math.min.apply(null, ws); }
  // Texte posé dans le cadre R à sa taille native. Renvoie faux s'il a fallu le réduire ou s'il déborde.
  // Évitement des icônes et du rond des PV : au moins EVIT px (une nouvelle carte part à -12, le texte mordrait sur le rond) ;
  // l'ancienne valeur est gardée dans `_evitPlace` et revient avec « Harmoniser ».
  var EVIT = 4;
  function ecrire(d, R) {
    if (d._evitPlace === undefined && !(Number(d._evit) >= EVIT)) { d._evitPlace = d._evit === undefined ? "" : d._evit; d._evit = EVIT; }
    delete d._flow; d.width = Math.round(R.w); d._frame = { h: R.h };
    fitFrame(d, idOf(d), { x: R.x, y: R.y, w: R.w, h: R.h });
    return !d._overflow && (Number(d.height) === E.tailleVoulue(d) || (!!d._regle && Number(d.height) > DESC_H)) && Number(d.lineSpace) === 4;
  }
  // Point 805 (2 janvier 2027) : texte centré resserré d'office : le cadre R rétrécit autour de son milieu tant que le texte garde le même
  // nombre de lignes et tient toujours à sa taille (lignes de longueur voisine, pas de mot seul sur la dernière). Une ligne : rien à faire.
  function affiner(d, R) {
    ecrire(d, R);
    if ((d.justify || "center") !== "center" || !d._flow) return R;
    var n = lignes(d).length, cx = R.x + R.w / 2, best = R.w; if (n < 2) return R;
    for (var w = Math.round(R.w) - 12; w >= 300; w -= 12) { if (!ecrire(d, { x: cx - w / 2, y: R.y, w: w, h: R.h }) || lignes(d).length !== n) break; best = w; }
    var out = { x: cx - best / 2, y: R.y, w: best, h: R.h }; ecrire(d, out);
    return out;
  }
  // Plus petite hauteur de cadre, calé en bas sur y1, où le texte tient à sa taille native.
  function hauteurTexte(d, x, w, y1, max) {
    for (var h = 30; h <= max; h += 4) if (ecrire(d, { x: x, y: y1 - h, w: w, h: h })) return h;
    return 0;
  }

  // ---------- Zone du haut des cartes bleues ----------
  // Coupe logique d'un texte d'action ou d'effet : chaque « ou » qui ouvre une autre action (« … ou retirez… », « …, OU dépensez… »)
  // et chaque nouvelle phrase commencent une ligne.
  var choixTexte = 0;
  function aPlatSauf(l) { return l._sautsMain ? String(l.data) : String(l.data).replace(/\s*\n\s*/g, " "); }   // point 263 : retours tapés à la main gardés
  function coupeActions(txt) {
    return txt.replace(/ (ou (?:bien )?(?:n[’']importe |[a-zà-ÿ]+[’'])?[a-zà-ÿ]{2,}ez(?![a-zà-ÿ]))/gi, "\n$1").replace(/([a-zà-ÿ)0-9]\.) (?=[A-ZÀ-Ý][a-zà-ÿ]+ez(?![a-zà-ÿ]))/g, "$1\n");
  }
  function placerHaut() {
    if (!BLUE_TOP[E.templateName()]) return null;
    var rows = topRows(); if (!rows.length) return null;
    var txts = topTextFor(rows), or = orText(), rects = [], y = null;
    rows.forEach(function (rw, i) {
      var els = [rw.a].concat(rw.left, rw.right).map(idOf), tous = avecAst(els), rc = rectDe(els);
      var haut = (y === null ? extreme(TITRE, rc.x, rc.x + rc.w, Math.max) + MARGE + 2 : y);
      if (i && or && or.y > 0 && rows.length > 1 && i === 1) { or.y = Math.round(haut + (Number(or.height) || 28) * 0.8); haut = or.y + 8; }
      bouger(tous.filter(function (id) { return !isAst(L(id)); }), 0, Math.round(haut - rc.y));
      followAsterisks();
      rw.a._man = true; rw.left.concat(rw.right).forEach(function (l) { l._man = true; });
      rc = rectDe(els); y = rc.y + rc.h;
      els.forEach(function (id) { rects.push(rectOf(L(id))); });
      var t = txts[i]; if (!t) { y += 12; return; }
      // Texte juste sous les icônes, une action par ligne (points 234 et 251). La largeur retenue laisse l'image monter le plus
      // possible ; à quelques pixels près, celle dont les lignes ont des longueurs proches. Cadre toujours assez haut : aucune
      // ligne n'est coupée par l'image.
      var y0 = Math.round(y + 7), dernier = !txts.slice(i + 1).some(Boolean) && i === rows.length - 1, essais = [];
      var plat = aPlatSauf(t), coupe = t._sautsMain ? plat : coupeActions(plat);   // point 263
      [plat].concat(coupe !== plat ? [coupe] : []).forEach(function (txt, avecCoupe) {
        t.data = txt;
        [664, 640, 616, 592, 568, 544, 520, 496, 472, 448].forEach(function (w) {
          for (var h = 30; h <= 330; h += 4) if (ecrire(t, { x: 413 - w / 2, y: y0, w: w, h: h })) break;
          if (h > 330) return;
          var s = -1e9, lg = lignes(t); lg.forEach(function (q) { s = Math.max(s, q.y + q.h + MARGE - 2 - extreme(HAUT, q.x, q.x + q.w, Math.min)); });
          if (!dernier) s = h;
          essais.push({ s: s, w: w, h: h, n: lg.length, txt: txt, coupe: !!avecCoupe, note: s + ecart(t) * 0.06 });
        });
      });
      var libre = essais.filter(function (e) { return !e.coupe; }), nMin = Math.min.apply(null, libre.map(function (e) { return e.n; }));
      // Une action par ligne tant que le texte tient en 3 lignes, ou qu'il n'en demande pas une de plus.
      var bons = essais.filter(function (e) { return e.coupe && (e.n <= 3 || e.n <= nMin); }); if (!bons.length) bons = libre;
      bons.sort(function (a, b) { return a.note - b.note; });
      if (dernier) { E._placeTextes = []; bons.forEach(function (e) { if (!E._placeTextes.some(function (o) { return o.n === e.n && Math.abs(o.w - e.w) < 90; })) E._placeTextes.push(e); }); }
      var best = (dernier && E._placeTextes[choixTexte]) || bons[0] || { w: 664, h: 330, txt: plat };
      t.data = best.txt;
      affiner(t, { x: 413 - best.w / 2, y: y0, w: best.w, h: best.h });   // point 805 (écrit le texte, puis le resserre)
      serrer(t);
      var tb = E.textBounds(t); y = tb.y + tb.h + 12;
      lignes(t).forEach(function (q) { rects.push(q); });
    });
    followAsterisks();
    // Décalage du haut de l'image : le bas de chaque élément reste au-dessus de la courbe.
    var bt1 = BLUE_TOP[E.templateName()][1] - (E.imgDecal().t || 0), t0 = -1e9;
    rects.forEach(function (q) { t0 = Math.max(t0, q.y + q.h + MARGE - 2 - extreme(HAUT, q.x, q.x + q.w, Math.min) - bt1); });
    return Math.ceil(t0);
  }
  // C5 : le cadre orange serré sur le texte (3 px de marge en hauteur), sans changer les retours à la ligne.
  function serrer(d) {
    if (!d || !d._frame) return;
    var tb = E.textBounds(d), y0 = tb.y - 3, h = tb.h + 6;
    d._frame = { h: h, dy: y0 - tb.y, ty: y0 - Number(d.y) };
  }

  // ---------- Zone du bas : icônes et description ----------
  function rangees() {   // rangées d'icônes telles que la mise en page native les a posées
    var out = [];
    bodyIconIds().filter(function (id) { var l = L(id); return !(l._sm && l._sm.g) && !isAst(l); }).map(function (id) { return { id: id, r: rectOf(L(id)) }; })
      .sort(function (a, b) { return (a.r.y + a.r.h / 2) - (b.r.y + b.r.h / 2); }).forEach(function (o) {
        var c = o.r.y + o.r.h / 2, p = out[out.length - 1];
        if (p && Math.abs(p.c - c) < 40) p.ids.push(o.id); else out.push({ c: c, ids: [o.id] });
      });
    out.forEach(function (rw) { rw.ids.sort(function (a, b) { return L(a).x - L(b).x; }); });
    return out.map(function (rw) { return rw.ids; });
  }
  function lien(l) { return (cat(l) === "misc" && src(l) === "bar") || flecheRang(l) || isOrL(l) || hasPlus(l); }
  function photo() { return bodyIconIds().map(function (id) { var l = L(id); return { id: id, x: l.x, y: l.y, w: l.width, h: l.height, vert: l._sm && l._sm.vert, vk: l._sm && l._sm.vk, vp: l._vertPlace }; }); }
  function remettrePhoto(ph) {
    ph.forEach(function (p) {
      var l = L(p.id); if (!l) return;
      l.x = p.x; l.y = p.y; l.width = p.w; l.height = p.h;
      if (l._sm) { if (p.vert) l._sm.vert = p.vert; else delete l._sm.vert; if (p.vk) l._sm.vk = p.vk; else delete l._sm.vk; }
      if (p.vp) l._vertPlace = p.vp; else delete l._vertPlace;
      if (l.type === "production") followBox(l);
    });
    followAsterisks();
  }
  function empiler(id) {   // icônes répétées l'une au-dessus de l'autre
    var l = L(id); if (!l._sm || l._sm.vert || !vertOk(l) || smCount(l) > 3) return false;
    var h = Number(l.height); l._sm.vert = true; l._vertPlace = true; l.height = vertUnit(l, h); l.width = smartWidth(l);
    return true;
  }
  // Pose des groupes d'icônes en rangées (centrées ou à gauche) dont le bas est y1. Renvoie le rectangle pris.
  function poserRangees(rgs, x0, x1, y1, gauche) {
    var rs = rgs.map(function (g) { return { g: g, r: rectDe(avecAst(g)) }; }), y = y1;
    for (var i = rs.length - 1; i >= 0; i--) {
      var o = rs[i], x = gauche ? x0 : Math.max(x0, (x0 + x1) / 2 - o.r.w / 2);
      bouger(o.g, x - o.r.x, y - o.r.h - o.r.y); y -= o.r.h + 12;
    }
    followAsterisks();
    var tous = []; rgs.forEach(function (g) { tous = tous.concat(avecAst(g)); });
    return rectDe(tous);
  }
  function uneLigne(rgs) {   // toutes les rangées bout à bout
    var tous = [], x = 0;
    var large = rgs.reduce(function (t, g) { return t + rectDe(avecAst(g)).w + ECART; }, -ECART) <= SIDE_R - SIDE_L - 20;
    if (!large) rgs.forEach(resserrer);
    rgs.forEach(function (g, i) { var r = rectDe(avecAst(g)); if (i && large) _plus[g[0]] = ECART - 20; bouger(g, x - r.x, -(r.y + r.h / 2) + 500); x += r.w + (large ? ECART : 20); tous = tous.concat(g); });
    return [tous];
  }
  // Point 592 : l'espace ajouté entre les icônes (E._ecartAvant, js/ergo/corps-pv-prerequis.js) se retire quand la largeur manque : icônes à côté du
  // texte, ou rangée qui devrait remonter au-dessus du rond des PV. _plus : ce qu'il y a encore à retirer pour la disposition en cours d'essai.
  var ECART = 60, _plus = {};
  function resserrer(g) {
    var c = 0; g.forEach(function (id, i) { if (i) c += _plus[id] || 0; delete _plus[id]; if (c) bouger([id], -c, 0); });
    if (c) followAsterisks();
  }
  function colonne(rgs) {   // une icône (ou un groupe relié par « / », « OU ») par ligne
    var out = [], g = null;
    rgs.forEach(function (rw) {
      rw.forEach(function (id, i) {
        var l = L(id);
        if (g && i && (lien(l) || lien(L(rw[i - 1])) || (cat(l) === "tiles" && l._sm && l._sm.adj))) g.push(id);
        else { g = [id]; out.push(g); }
      });
    });
    return out;
  }
  // Point 243 : icônes répétées écrites en chiffre (« 2 [microbe] »), quand l'illustration devient trop petite.
  var IMAGE_PETITE = 270, AIR = 26, VIDE_IMAGE = 15;   // VIDE_IMAGE : 23 avant le point 605
  // Point 541 (26 décembre) : hauteur de fenêtre UTILE d'après la forme de l'image. Sur les cartes validées de Julien, la fenêtre finit
  // autour de 460 px ; plus haute, une image en largeur est trop agrandie et coupée sur les côtés. Paysage : 420 à 480 ; carrée : 490 ;
  // portrait : 560. Sans illustration : comme un paysage (les images générées le sont).
  // Au-dessus de cette hauteur, un pixel de plus ne compte presque plus : le texte sous les icônes passe alors avant le texte à côté.
  var GAIN_TROP = 0.15, BONUS_DESSOUS = 70, DESSOUS_MIN = 400, PLUS_COTE = 40;
  E.formeImage = function (l) {
    l = l === undefined ? E.artLayer && E.artLayer() : l;
    var w = l && (Number(l.swidth) || Number(l.width)), h = l && (Number(l.sheight) || Number(l.height));
    if (!(w > 0) || !(h > 0)) return { forme: "aucune", ratio: 1.5 };
    var a = w / h; return { forme: a >= 1.25 ? "paysage" : a > 0.85 ? "carre" : "portrait", ratio: a };
  };
  function hauteurUtile() {
    var q = E.formeImage(), a = ART[E.templateName()];
    if (q.forme === "carre") return 490;
    if (q.forme === "portrait") return 560;
    return Math.round(Math.max(420, Math.min(480, (a[2] - a[0]) / q.ratio * 1.08)));   // 1,06 avant le point 605 : l'image était remontée un peu trop haut
  }
  function enChiffres() {
    var fait = [];
    bodyIconIds().forEach(function (id) {
      var l = L(id); if (!l || l.type !== "block" || !l._sm || l._sm.g || l._sm.aff || l._inReq || !affOk(l) || smKind(l) !== "icon" || smCount(l) < 2) return;
      if (l._vertPlace) { delete l._sm.vert; delete l._vertPlace; vertSync(l); }
      l._sm.aff = "chiffre"; l._affPlace = true; l.width = smartWidth(l); fait.push(l);
    });
    return fait;
  }
  function reranger() {   // les icônes du bas reprennent leurs rangées natives
    bodyIconIds().forEach(function (id) {
      var l = L(id); if (l._inReq || (l._sm && l._sm.g)) return;
      if (l._vertPlace) { delete l._sm.vert; delete l._vertPlace; vertSync(l); l.width = smartWidth(l); }
      l._auto = true; l._ax = l.x; l._ay = l.y;
    });
    relayoutAuto(); followAsterisks();
  }
  function placerBas(plancher, variante) {
    var r = roles(), d = r.description ? L(r.description) : null, rgs = rangees(), ph = photo(), ecarts = Object.assign({}, E._ecartAvant);
    if (d && !String(d.data || "").trim()) d = null;
    if (d) d.role = "description";
    var gx = SIDE_L; edgeRects(8).forEach(function (e) { gx = Math.max(gx, e.x + e.w); });
    var data0 = d ? String(d.data) : "", data1 = d ? aPlatSauf(d) : "", cands = [], alignJ = d && d._align && !d._alignPlace ? d._align : null;
    if (!rgs.length && !d) return null;
    var bleue = !!BLUE_TOP[E.templateName()], utile = hauteurUtile();   // carte bleue : le haut de l'image n'est pas encore connu ici
    // Où finit une rangée d'icônes : avant la pastille PV si elle est à cette hauteur.
    function droite(y0, y1) { var c = cordeVP(y0, y1, 6), x = SIDE_R; if (c !== null) x = Math.min(x, c); rectsVP().forEach(function (q) { if (q.y < y1 && q.y + q.h > y0) x = Math.min(x, q.x - 8); }); return x; }
    function rectsIcones() { var o = []; rgs.forEach(function (g) { avecAst(g).forEach(function (id) { o.push(rectOf(L(id))); }); }); return o; }
    function noter(nom, malus, sousIcones) {
      var rs = rectsIcones().concat(d ? lignes(d) : []), b = 1e9;
      rs.forEach(function (q) { b = Math.min(b, jeuBas(q)); });
      var hors = rs.some(function (q) { return q.x < SIDE_L - 6 || q.x + q.w > SIDE_R + 6 || q.x + q.w > droite(q.y, q.y + q.h) + 7; });
      if (hors) return false;
      var n = d ? lignes(d).length : 0, gain = b;
      if (!bleue) {
        var h = fenetreH(b, null), trop = Math.max(0, h - utile);
        gain = b - trop * (1 - GAIN_TROP) + (sousIcones && h >= DESSOUS_MIN ? BONUS_DESSOUS : 0);
      }
      cands.push({ nom: nom, b: b, note: gain - (malus || 0) - Math.max(0, n - 2) * 8 - Math.max(0, n - 3) * 15, ph: photo(), d: d ? { data: d.data, x: d.x, y: d.y, width: d.width, height: d.height, lineSpace: d.lineSpace, justify: d.justify, _frame: d._frame, _flow: d._flow, _align: d._align } : null });
      return true;
    }
    // Texte au-dessous des icônes (ou seul), sur toute la largeur libre.
    function dessous(nom, prep, malus) {
      remettrePhoto(ph); _plus = Object.assign({}, ecarts); var gs = prep ? prep(rgs) : rgs, y1 = plancher;
      if (d) {
        d.data = data1; if (alignJ) d._align = alignJ; else delete d._align;
        // Largeurs essayées : pleine, puis plus étroites (texte équilibré, il remonte moins sous la courbe).
        var best = null;
        [SIDE_R - gx, 600, 540, 480].forEach(function (w) {
          if (w > SIDE_R - gx) return;
          var x = vpLayer() ? gx : (gx + SIDE_R) / 2 - w / 2;
          var h = hauteurTexte(d, x, w, plancher, 420); if (!h) return;
          var top = 1e9, b = 1e9; lignes(d).forEach(function (q) { top = Math.min(top, q.y); b = Math.min(b, jeuBas(q)); });
          var note = gs.length ? top : b, ec = ecart(d);
          if (!best || note > best.note + 3 || (note > best.note - 3 && ec < best.ec - 20)) best = { note: note, x: x, w: w, h: h, top: top, ec: ec };
        });
        if (!best) return;
        affiner(d, { x: best.x, y: plancher - best.h, w: best.w, h: best.h });   // point 805
        y1 = 1e9; lignes(d).forEach(function (q) { y1 = Math.min(y1, q.y); }); y1 -= 12;
      }
      if (gs.length) {
        // Une rangée plus large que la place à côté du rond des PV se pose au-dessus de lui.
        var lMax = 0, hBas = 0; function mesurer() { lMax = 0; gs.forEach(function (g) { var q = rectDe(avecAst(g)); lMax = Math.max(lMax, q.w); hBas = q.h; }); }
        mesurer(); if (droite(y1 - hBas, y1) - gx < lMax) { gs.forEach(resserrer); mesurer(); }
        while (y1 > 300 && droite(y1 - hBas, y1) - gx < lMax) y1 -= 4;
        poserRangees(gs, gx, droite(y1 - hBas, y1), y1, false);
      }
      noter(nom, malus, true);
    }
    // Icônes à gauche, texte à droite.
    function acote(nom, prep, malus) {
      if (!d || !rgs.length) return;
      remettrePhoto(ph); _plus = Object.assign({}, ecarts); var gs = prep ? prep(rgs) : rgs; if (!gs) return;
      gs.forEach(resserrer);
      var rc = poserRangees(gs, gx + 2, SIDE_R, plancher, true); if (rc.w > 400) return;
      d.data = data1; if (alignJ) d._align = alignJ; else { d._align = "left"; d._alignPlace = true; }
      var x = Math.round(rc.x + rc.w + 20), w = SIDE_R - x, h = hauteurTexte(d, x, w, plancher, 420); if (!h) return;
      var tb = E.textBounds(d); if (tb.w < 150) return;
      var bas1 = plancher;
      // Le bloc le moins haut se centre sur l'autre, sans jamais faire remonter l'image.
      var jI = 1e9, jT = 1e9; rectsIcones().forEach(function (q) { jI = Math.min(jI, jeuBas(q)); }); lignes(d).forEach(function (q) { jT = Math.min(jT, jeuBas(q)); });
      if (tb.h < rc.h) {
        var dy = Math.round(Math.min((rc.h - tb.h) / 2, Math.max(0, jT - jI)));
        if (dy > 2) { bas1 = plancher - dy; h = hauteurTexte(d, x, w, bas1, 420) || h; }
      } else {
        var dy2 = Math.round(Math.min((tb.h - rc.h) / 2, Math.max(0, jI - jT)));
        if (dy2 > 2) gs.forEach(function (g) { bouger(g, 0, -dy2); }); followAsterisks();
      }
      // Synthèse du journal (26 décembre) : l'ensemble icônes + texte est centré dans la largeur libre, le texte reste près des icônes.
      var vide = 1e9; lignes(d).concat(rectsIcones()).forEach(function (q) { vide = Math.min(vide, droite(q.y, q.y + q.h) - q.x - q.w); });
      var dx = Math.floor(vide / 2);
      if (dx > 3) { gs.forEach(function (g) { bouger(g, dx, 0); }); followAsterisks(); hauteurTexte(d, x + dx, w - dx, bas1, 420); }
      if (noter(nom, malus + (melange ? 25 : 0))) cands[cands.length - 1].cote = true;
    }
    // Boîte de production ET plusieurs autres icônes : une rangée d'icônes au-dessus du texte se lit mieux (le texte à côté serait étroit).
    var libres = rgs.reduce(function (t, g) { return t.concat(g); }, []).filter(function (id) { var l = L(id); return l && !lien(l); }), melange = libres.length >= 3 && libres.some(function (id) { return L(id).type === "production"; });
    function vertical1(gs) {   // chaque icône répétée à la verticale
      var fait = false; gs.forEach(function (g) { g.forEach(function (id) { if (empiler(id)) fait = true; }); });
      return fait ? colonne(gs) : null;
    }
    // Point 804 (corrige le 796) : le corps ne porte que des boîtes de production : boîte d'une ligne = centrée au-dessus de la description,
    // boîte de deux lignes = à gauche de la description. L'autre disposition passe après (elle reste dans les flèches ◀ ▶).
    var toutes = rgs.reduce(function (t, g) { return t.concat(g); }, []), queBoites = !!d && toutes.length > 0 && toutes.every(function (id) { return L(id).type === "production"; });
    var dessus = queBoites && toutes.every(function (id) { return (Number(L(id)._nLines) || 1) < 2; }), mD = queBoites && !dessus ? 1000 : 0, mC = queBoites && dessus ? 1000 : 0;
    dessous("icônes au-dessus du texte", null, mD);
    if (rgs.length > 1) dessous("une rangée au-dessus du texte", uneLigne, mD);
    acote("icônes à gauche", null, mC);
    if (rgs.length > 1) acote("une rangée à gauche", uneLigne, mC);
    if (rgs.length) { acote("icônes en colonne", colonne, 4 + mC); acote("icônes à la verticale", vertical1, 4 + mC); }
    if (!cands.length) { remettrePhoto(ph); if (d) { d.data = data0; delete d._frame; delete d._flow; } return null; }
    cands.sort(function (a, b) { return b.note - a.note; });
    var vus = {}; cands = cands.filter(function (q) { var k = JSON.stringify([q.ph.map(function (p) { return [p.x, p.y, p.w]; }), q.d && [q.d.x, q.d.y, q.d.width]]); if (vus[k]) return false; vus[k] = 1; return true; });
    var c = cands[variante] || cands[0];
    remettrePhoto(c.ph);
    if (d) { delete d._flow; Object.keys(c.d).forEach(function (k) { if (c.d[k] === undefined) delete d[k]; else d[k] = c.d[k]; }); if (!d._align) delete d._alignPlace; }
    return { b: c.b, nom: c.nom, cote: !!c.cote, d: d, rgs: rgs, n: cands.length, cands: cands.map(function (q) { return q.nom + " : " + Math.round(q.note); }) };
  }

  // ---------- Tout ensemble ----------
  function fenetreH(b, t) { var a = ART[E.templateName()], d = E.imgDecal(); return a[3] - a[1] + b - ((t === null ? 0 : t) - d.t); }
  // muet : pas de message ni d'entrée dans l'historique (appelé par « Ajouter une carte et l'optimiser » et les associations).
  // v0 : autre disposition (0 = la meilleure), voir E.placeVariante.
  // ---------- Point 673 (28 décembre 2026) : « Espacement harmonieux » ----------
  // Une disposition de plus dans les flèches ◀ ▶ : les tailles ne changent pas, seuls les vides. Même écart entre toutes les icônes d'une
  // rangée (et d'une rangée à l'autre), chaque rangée centrée dans sa largeur libre, puis le bloc icônes + texte centré en hauteur entre
  // l'illustration et le bas. Les éléments liés (« / », tuiles collées) restent ensemble. Les badges et le prérequis ne bougent pas.
  function unites(ids0) {
    var out = [];
    ids0.forEach(function (id, i) {
      var l = L(id), p = i ? L(ids0[i - 1]) : null, barre = function (o) { return cat(o) === "misc" && src(o) === "bar" || flecheRang(o); };
      if (p && (barre(l) || barre(p) || (l._sm && l._sm.ov) || (cat(l) === "tiles" && l._sm && l._sm.adj))) out[out.length - 1].push(id); else out.push([id]);
    });
    return out;
  }
  function etaler(us, x0, x1, g) {   // même écart g entre les unités, rangée centrée entre x0 et x1
    var rs = us.map(function (u) { return rectDe(avecAst(u)); }), tot = rs.reduce(function (t, r) { return t + r.w; }, 0) + g * (rs.length - 1), x = (x0 + x1 - tot) / 2;
    us.forEach(function (u, i) { bouger(u, x - rs[i].x, 0); x += rs[i].w + g; });
  }
  function ecartDe(us, large, min, max) {
    var w = us.reduce(function (t, u) { return t + rectDe(avecAst(u)).w; }, 0);
    return Math.max(min, Math.min(max, (large - w) / (us.length + 1)));
  }
  E.espacer = function () {
    if (!vertical() || !BAS[famille()]) return false;
    var r = roles(), d = r.description ? L(r.description) : null, rgs = rangees(), gx = SIDE_L, change = false;
    if (d && !String(d.data || "").trim()) d = null;
    edgeRects(8).forEach(function (e) { gx = Math.max(gx, e.x + e.w); });
    function droite(y0, y1) { var c = cordeVP(y0, y1, 8), x = SIDE_R; if (c !== null) x = Math.min(x, c); rectsVP().forEach(function (q) { if (q.y < y1 && q.y + q.h > y0) x = Math.min(x, q.x - 8); }); return x; }
    var fl = r.flavor ? L(r.flavor) : null, ln = r.line ? L(r.line) : null, plein = fl && String(fl.data || "").trim();
    var fond = ln && plein ? ln.y - 10 : plein ? E.textBounds(fl).y - 10 : 1040;
    if (rgs.length || d) {
      // Texte à côté des icônes : elles se centrent dans la largeur qu'il leur laisse, et sur sa hauteur.
      var tx = d ? lignes(d) : [], tg = 1e9, th = 1e9, tb = -1e9, bloc = rgs.length ? rectDe([].concat.apply([], rgs)) : null;
      tx.forEach(function (q) { tg = Math.min(tg, q.x); th = Math.min(th, q.y); tb = Math.max(tb, q.y + q.h); });
      var cote = !!(d && bloc && bloc.x + bloc.w <= tg + 2 && Math.min(bloc.y + bloc.h, tb) - Math.max(bloc.y, th) > 10);
      var infos = rgs.map(function (g) { var q = rectDe(avecAst(g)); return { us: unites(g), r: q, x1: cote ? tg - 12 : droite(q.y, q.y + q.h) }; });
      var ec = infos.filter(function (o) { return o.us.length > 1; }).map(function (o) { return ecartDe(o.us, o.x1 - gx, 10, 60); }), g0 = ec.length ? Math.min.apply(null, ec) : 0;
      infos.forEach(function (o) {
        var w = o.us.reduce(function (t, u) { return t + rectDe(avecAst(u)).w; }, 0) + g0 * (o.us.length - 1); if (w > o.x1 - gx) return;
        etaler(o.us, gx, o.x1, g0); change = true;
      });
      followAsterisks();
      // En hauteur : mêmes vides au-dessus, entre les blocs et au-dessous, 36 px au plus entre deux blocs.
      var blocs = cote ? [{ ids: [].concat.apply([], rgs), d: d, y: Math.min(bloc.y, th), h: Math.max(bloc.y + bloc.h, tb) - Math.min(bloc.y, th) }]
        : infos.map(function (o, i) { return { ids: rgs[i], y: o.r.y, h: o.r.h }; }).concat(d ? [{ ids: [], d: d, y: th, h: tb - th }] : []).sort(function (a, b) { return a.y - b.y; });
      if (cote) { var dyI = (Math.min(bloc.y, th) + blocs[0].h / 2) - (bloc.y + bloc.h / 2), dyT = (Math.min(bloc.y, th) + blocs[0].h / 2) - (th + tb) / 2; }
      var ph = photo(), y0d = d ? Number(d.y) : 0, somme = blocs.reduce(function (t, b) { return t + b.h; }, 0);
      var toit = Math.max.apply(null, infos.map(function (o) { var q = rectDe(avecAst([].concat.apply([], o.us))); return E.grisBas(q.x, q.x + q.w); }).concat(tx.map(function (q) { return E.grisBas(q.x, q.x + q.w); })));
      var vide = fond - toit - somme, pas = Math.min(36, vide / (blocs.length + 1)), bord = (vide - pas * (blocs.length - 1)) / 2;
      function tient() {
        var q = [].concat.apply([], rgs.map(function (g) { return avecAst(g).map(function (id) { return rectOf(L(id)); }); })).concat(d ? lignes(d) : []);
        return q.every(function (o) { return o.x >= gx - 6 && o.x + o.w <= droite(o.y, o.y + o.h) + 8 && o.y + o.h <= fond + 4 && o.y >= E.grisBas(o.x, o.x + o.w) + 2; });
      }
      if (pas >= 6) for (var k = 1; k >= 0; k -= 0.25) {   // le rond des PV ou la courbe du modèle gênent : on va moins loin
        var y = toit + bord; remettrePhoto(ph); if (d) d.y = y0d;
        if (!k) break;
        blocs.forEach(function (b) {
          var dy = y - b.y; y += b.h + pas;
          bouger(b.ids, 0, (dy + (cote ? dyI : 0)) * k); if (b.d) b.d.y = Math.round(y0d + (dy + (cote ? dyT : 0)) * k);
        });
        followAsterisks();
        if (tient()) { change = true; break; }
      }
      bodyIconIds().forEach(function (id) { var l = L(id); if (l._inReq) return; l._auto = false; l._ax = l.x; l._ay = l.y; });
    }
    // Rangées d'action ou d'effet : même écart de part et d'autre de la flèche.
    if (BLUE_TOP[E.templateName()]) topRows().forEach(function (rw) {
      var els = rw.left.concat([rw.a], rw.right).filter(function (l) { return !isAst(l); }).sort(function (a, b) { return a.x - b.x; }), us = unites(els.map(idOf)); if (us.length < 2) return;
      var g = ecartDe(us, 640, 12, 40), w = us.reduce(function (t, u) { return t + rectDe(avecAst(u)).w; }, 0) + g * (us.length - 1); if (w > 660) return;
      etaler(us, 413 - 330, 413 + 330, g); els.forEach(function (l) { l._man = true; }); change = true;
    });
    followAsterisks();
    return change;
  };

  // v0 : numéro de la disposition ; « harmonieux » = la première, puis l'espacement harmonieux (la dernière de la liste, point 673).
  E.optimiserPlace = function (muet, v0) {
    var harmo = v0 === "harmonieux"; if (harmo) v0 = 0;
    var f = base(); if (!f || Object.keys(aLayers).length < 2) return null;
    if (!vertical() || !BAS[famille()]) {
      // Préludes et corporations : zones fixes, la mise en page native fait déjà ce travail.
      E._silentHarmo = true; try { E.harmonize(0); } finally { E._silentHarmo = false; }
      if (!muet) toast("Prélude ou corporation : la carte a été harmonisée (la hauteur de l’image ne se règle pas sur ce format).");
      return { horizontal: true };
    }
    var res = { t: 0, b: 0 }, aimant = f._magOff, silence = E._silentHarmo, hist = undoHistory.slice(), iHist = undoIndex;
    deselectAll(); E._silentHarmo = true; E._explicit++; E._natif = (E._natif || 0) + 1;
    var verrou = !f._place && f._tplVerrou, variante = Math.max(0, Math.round(Number(v0) || 0));
    try {
      // Point 719 : icônes du bas notées AVANT de remettre l'image à sa hauteur normale. Une disposition en colonne monte plus haut que la zone
      // normale : son icône du dessus n'était plus vue comme une icône du bas, et sa phrase disparaissait de la description.
      E._corps = {}; bodyIconIds().forEach(function (id) { E._corps[id] = 1; });
      E.placeEffacer();
      var r = roles();
      delete f._imgH; f._hmode = 1;
      [r.description, r.flavor].concat(effectTexts().map(idOf)).forEach(function (id) { var l = id && L(id); if (l) { delete l._frame; delete l._flow; delete l._overflow; } });
      E.imgGeoSync();
      // Toujours le modèle « normal » : c'est la hauteur de l'image qui s'adapte (même résultat à chaque clic).
      var normal = famille() + "_normal"; if (E.templateName() !== normal && megaTemplates[normal]) { swapTemplate(normal); r = roles(); }
      f._tplVerrou = true; try { E.harmonize(0); } finally { delete f._tplVerrou; }   // ordre des icônes, prérequis, PV, tailles officielles
      var tpl = E.templateName(), bleu = !!BLUE_TOP[tpl];
      E._corps = {}; bodyIconIds().forEach(function (id) { E._corps[id] = 1; });
      // Zones provisoires très grandes : tout se range à la taille native, sans rien réduire (C0).
      f._imgH = { tpl: tpl, b: -330, t: bleu ? 170 : 0 }; E.imgGeoSync();
      ids().map(L).forEach(function (l) { if (l) { delete l._gW; delete l._gH; } });
      topRows().forEach(function (rw) { rw.a._rowF = 1; delete rw.a._man; rw.left.concat(rw.right).forEach(function (l) { delete l._man; }); });
      if (bleu) E.layoutTopRows();
      applyBodyF(1);
      bodyIconIds().forEach(function (id) { var l = L(id); if (!l._inReq && !(l._sm && l._sm.g)) { l._auto = true; l._ax = l.x; l._ay = l.y; } });
      relayoutAuto(); followAsterisks();
      f._place = 1;
      E.placerTitre();
      var ligne = placerAmbiance(), plancher = ligne ? Math.round(ligne - 10) : 1040;
      choixTexte = 0;
      var bas = placerBas(plancher, variante), nBas = bas ? bas.n : 1;   // le bas d'abord : ses icônes quittent la zone provisoire du haut
      if (variante >= nBas) choixTexte = variante - nBas + 1;
      var t = bleu ? placerHaut() : null;
      // Illustration trop petite : les icônes répétées du bas passent en chiffre si l'image y gagne vraiment.
      if (bas && fenetreH(bas.b, t) < IMAGE_PETITE) {
        var chiffres = enChiffres();
        if (chiffres.length) {
          reranger(); var bas2 = placerBas(plancher, variante);
          if (bas2 && bas2.b > bas.b + 14) { bas = bas2; nBas = bas.n; }
          else { chiffres.forEach(function (l) { delete l._sm.aff; delete l._affPlace; l.width = smartWidth(l); }); reranger(); bas = placerBas(plancher, variante); }
        }
      }
      // Pastille PV : la zone grise reste au-dessus du rond.
      var bMax = 260, v = vpCircleObs(4), d0 = E.imgDecal();
      if (v) bMax = Math.min(bMax, v.cy - v.r - v.m - (E.grisBas(v.cx - v.r * 0.7, v.cx + v.r * 0.7) - d0.b));
      var b = bas ? Math.floor(bas.b + d0.b) : Math.round(plancher - 40 - bodyTop() + d0.b);
      var aere = false, plafond = b > bMax; b = Math.min(b, bMax, plancher - 30 - (E.grisBas(290, 540) - d0.b));
      if (t === null) t = 0;
      // Icônes à gauche du texte : un peu d'air au-dessus et au-dessous du bloc (toutes les cartes de Julien), si l'image reste assez grande.
      if (bas && bas.cote && fenetreH(b - d0.b, t) - AIR >= IMAGE_PETITE + 60) { b -= AIR; aere = true; }
      // Point 541 : pas plus haute que la hauteur utile pour cette forme d'image ; la place gagnée aère le bloc du bas.
      var enTrop = fenetreH(b - d0.b, t) - hauteurUtile() - (bas && bas.cote ? PLUS_COTE : 0);
      if (enTrop > 0) { b -= Math.round(enTrop); aere = true; }
      // Journal du 26 décembre (47 cartes validées) : quand le bas de l'image touchait presque les icônes ou le texte, Julien remontait
      // toujours la poignée orange, de 23 px en moyenne ; quand il restait déjà ce vide, il n'y touchait pas. On le laisse donc d'office.
      var manque = bas ? Math.min(Math.round(b - (bas.b + d0.b) + VIDE_IMAGE), Math.round(fenetreH(b - d0.b, t) - IMAGE_PETITE)) : 0;
      if (manque > 0) { b -= manque; aere = true; }
      // Fenêtre de l'illustration trop petite : on le dit, sans jamais réduire les textes ni les icônes (C0).
      f._imgH = { tpl: tpl, b: 0, t: 0 }; E.imgGeoSync();
      var lim = E.imgBornes(tpl);
      res.court = false;
      if (b < lim.b.min) { b = lim.b.min; res.court = true; }
      f._imgH = { tpl: tpl, b: b, t: t }; E.imgGeoSync();
      var a = ART[tpl]; if (a[3] - a[1] < 80) { f._imgH.t = t - (80 - (a[3] - a[1])); res.court = true; }
      if (!f._imgH.b && !f._imgH.t) delete f._imgH;
      E.imgGeoSync();
      // Bloc du bas recentré dans la zone grise quand la pastille PV (ou la limite du modèle) empêche l'image de descendre plus.
      if (bas && (plafond || aere)) {
        var jeu = 1e9, tout = []; bas.rgs.forEach(function (g) { tout = tout.concat(avecAst(g)); });
        tout.forEach(function (id) { jeu = Math.min(jeu, jeuBas(rectOf(L(id)))); }); if (bas.d) lignes(bas.d).forEach(function (q) { jeu = Math.min(jeu, jeuBas(q)); });
        var up = Math.floor(jeu / 2);
        if (up > 3) { bas.rgs.forEach(function (g) { bouger(g, 0, -up); }); if (bas.d) { bas.d.y -= up; if (bas.d._flow) bas.d._flow.y0 -= 0; } followAsterisks(); }
      }
      // Les icônes tiennent leur place : les automatismes ne les déplacent plus.
      bodyIconIds().forEach(function (id) { var l = L(id); l._auto = false; l._ax = l.x; l._ay = l.y; });
      if (bas && bas.d) serrer(bas.d);
      var nTextes = bleu && E._placeTextes ? E._placeTextes.length : 1;
      res.nBas = nBas; res.n = nBas + Math.max(0, Math.min(3, nTextes) - 1); res.v = variante < res.n ? variante : 0;
      f._placeN = res.n; delete f._placeH;   // _placeN : sans compter l'espacement harmonieux (champ facultatif _placeH)
      if (harmo) { f._placeH = 1; E.espacer(); }
      if (res.v) f._placeV = res.v; else delete f._placeV;
      if (verrou) f._tplVerrou = verrou;
      E.recalerFanMade();
      if (E.artLayer) E.imgCouvrir(E.artLayer());
      var dd = E.imgDecal(); res.t = dd.t; res.b = dd.b; res.disposition = bas ? bas.nom : ""; res.essais = bas ? bas.cands : [];
      res.lignesAmbiance = r.flavor && L(r.flavor) ? countLines(L(r.flavor)) : 0; f._placeAmb = res.lignesAmbiance;
    } finally { E._corps = null; E._explicit--; E._natif--; if (E.oublierPositions) E.oublierPositions(); E._silentHarmo = silence; if (aimant) f._magOff = aimant; undoHistory = hist; undoIndex = iHist; if (typeof updateUndoButtons === "function") updateUndoButtons(); }
    if (!muet) {
      drawProject(); if (E.placerPoigneesImage) E.placerPoigneesImage(); saveToHistory();
      toast(res.court ? "Place optimisée, mais il manque de la place : textes et icônes gardés à leur taille native, réduis-les à la main si besoin."
        : "Place optimisée : textes et icônes à leur taille native, illustration à la bonne taille pour la forme de ton image.");
    }
    return res;
  };

  // ---------- Point 806 (2 janvier 2027) : mise en page d'office à la PREMIÈRE ouverture d'une carte jamais retouchée ----------
  // Les règles de mise en page arrivées après la lecture d'une carte (794 « Texte de règle », 795 rangée d'effet sur une ligne, 796 corrigé par
  // le 804 boîte de production, 803 titre, 805 textes resserrés, 810 rangée du corps sur une ligne) ne s'appliquaient qu'à l'import : une carte
  // déjà montée (OF167 à OF208) ne les recevait jamais. Ici, la carte est rangée une fois par le moteur qui l'avait rangée : « Optimiser la
  // place » si elle était optimisée (même disposition), sinon la mise en page native. C'est l'APPELANT (« Mes cartes », ouvrirCarte) qui décide
  // si la carte y a droit : pas validée, jamais retouchée à la main. Champ facultatif `_office` sur le fond de carte : fait, ne se refait jamais
  // (ni après « Annuler », qui rend la carte d'avant avec ce champ en moins : l'appelant le repose).
  // Renvoie vrai si quelque chose a changé sur la carte.
  function empreinte() {
    return JSON.stringify(ids().map(function (id) { var l = L(id); return [id, l.x, l.y, l.width, l.height, l.data, l.lineSpace, l.justify, l._frame, l._regle ? 1 : 0, l.caps ? 1 : 0, l._H]; }).concat([base()._imgH || 0, E.templateName()]));
  }
  E.officeFait = function () { var f = base(); return !!(f && f._office); };
  E.officeMarquer = function () { var f = base(); if (f) f._office = 1; };
  E.officeOuverture = function () {
    var f = base(); if (!f || Object.keys(aLayers).length < 3) return false;
    f._office = 1;
    if (!vertical() || magnetOff() || !BAS[famille()]) return false;
    var av = empreinte(), silence = E._silentHarmo, muetAvant = E.quiet;
    E._silentHarmo = true;
    try {
      // Carte optimisée : même disposition qu'avant ; sauf quand le corps ne porte que des boîtes de production : la règle du 804 choisit.
      var corps = bodyIconIds().filter(function (id) { var l = L(id); return !(l._sm && l._sm.g) && !isAst(l); }), queBoites = corps.length > 0 && corps.every(function (id) { return L(id).type === "production"; });
      if (f._place) E.optimiserPlace(true, f._placeH ? "harmonieux" : queBoites ? 0 : f._placeV);
      else {
        var r = roles(), d = r.description ? L(r.description) : null;
        if (!E.texteRegleAuto() && !E.boiteEtDescription() && d && !d._frame && String(d.data || "").trim()) E.autoDescription(r.description, true);
        E.calerTout();
        if (BLUE_TOP[E.templateName()] && topRows().length) E.layoutTopRows();
        E.titreOuverture();
        followAsterisks();
      }
    } catch (e) { console.warn("[TM]", e); } finally { E._silentHarmo = silence; E.quiet = muetAvant; }
    return empreinte() !== av;
  };

  // Point 228 : carte optimisée, flèches ◀ ▶ de la barre « Harmoniser » : les autres dispositions trouvées par l'optimisation (icônes
  // à gauche, au-dessus, à la verticale, texte d'effet plus large ou plus étroit…), toujours à la taille native.
  E.placeVariante = function (dir) {
    var f = base(); if (!f || !f._place) return false;
    var n = Number(f._placeN) || 0; if (!n) n = (E.optimiserPlace(true) || {}).n || 1;
    var v = ((f._placeH ? n : Number(f._placeV) || 0) + dir + n + 1) % (n + 1), r = E.optimiserPlace(true, v === n ? "harmonieux" : v);
    drawProject(); if (E.placerPoigneesImage) E.placerPoigneesImage(); saveToHistory(); E.updateHarmoLabel();
    if (f._placeH) { toast("Disposition " + (r.n + 1) + "/" + (r.n + 1) + " : espacement harmonieux."); return true; }
    toast("Disposition " + (r.v + 1) + "/" + (r.n + 1) + (r.v && r.v >= r.nBas ? " : autre largeur du texte d’effet." : r.disposition ? " : " + r.disposition + "." : "."));
    return true;
  };

  // Bouton « Optimiser la place », à côté d'« Harmoniser ».
  function brancher() {
    var h = $("harmo-disp"); if (!h) { setTimeout(brancher, 300); return; }
    if ($("harmo-place")) return;
    var b = document.createElement("button"); b.type = "button"; b.id = "harmo-place"; b.textContent = "Optimiser la place";
    b.title = "Range la carte comme un infographiste : textes et icônes à leur taille native, serrés contre le titre et le bas de la carte, puis l’illustration à la bonne hauteur pour la forme de ton image. Un seul « Annuler » revient en arrière.";
    b.onclick = function (e) { e.stopPropagation(); E.optimiserPlace(); };
    h.parentNode.insertBefore(b, h.nextSibling);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", brancher); else brancher();
})();
