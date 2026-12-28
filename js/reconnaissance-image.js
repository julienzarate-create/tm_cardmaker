// Points 178 et 179 (15 décembre) : lecture d'une IMAGE de carte pour « 📊 Analyser une série », 100 % locale, sans IA.
//   1. Image exportée par le site depuis ce lot (« 🖼️ Export image ») : les calques de la carte sont rangés dans un bloc
//      de texte caché du PNG (« tm_cardmaker ») : lecture EXACTE, comme un RAW (sans les images importées).
//   2. Autre image (export plus ancien, image retouchée, JPEG…) : reconnaissance à l'œil, par comparaison de pixels :
//      - modèle de carte (couleur, type) : chaque image de modèle du catalogue est comparée à la carte ;
//      - coût : chaque coût possible (0 à 99, X) est redessiné avec la police du site à sa place, le plus proche gagne ;
//      - badges : chaque badge du catalogue est redessiné dans les 3 emplacements du haut à droite ;
//      - PV : forme du chiffre de la pastille comparée aux chiffres du site ;
//      - prérequis : encadré « minimum » ou « maximum », icône à l'intérieur ;
//      - corps : tout ce qui diffère du modèle vide est découpé en taches ; les petites taches (texte) sont ignorées,
//        une grande tache brune = boîte de production (redessinée avec le dessin du site pour isoler ses icônes),
//        chaque autre tache est comparée à toutes les icônes du catalogue redessinées à sa taille (et aux nombres).
//   Le résultat est une liste de calques comme celle d'un RAW : l'Analyse de série la calcule exactement comme un RAW.
//   Ce qui n'est pas reconnu est listé (vignette) pour être corrigé à la main ; rien ne bloque l'analyse.
// Fichier fermé : n'expose que TMReco.
(function () {
  'use strict';
  var CLE_PNG = 'tm_cardmaker';
  var V = { w: 826, h: 1126 }, HZ = { w: 1126, h: 826 };
  // Emplacements fixes (coordonnées de la carte, mesurés sur les modèles du site).
  var TAGS_V = [642, 531, 420], TAGS_P = [937, 822, 707], TAG_Y = { v: 67, prelude: 67, corporation: 90 }, TAG_T = 110;
  var COUT = { x: 118, y: 147, h: 66, zone: [52, 84, 186, 162] };
  var REQ_ZONE = [168, 74, 416, 168];
  var TITRE = [165, 264];
  var CAT_CORPS = { resources: 1, tiles: 1, globalparameters: 1, misc: 1, tags: 1, parties: 1 };
  var CAT_DECOR = { icons_extensions: 1, custom_assets: 1 };
  var NOMBRES = ['X'].concat(Array.apply(null, Array(31)).map(function (_, i) { return String(i); }));
  var _vu = 0;

  // ---------- Bloc de texte caché d'un PNG ----------
  function lireBloc(u8) {
    if (!u8 || u8.length < 16 || u8[0] !== 137 || u8[1] !== 80 || u8[2] !== 78 || u8[3] !== 71) return null;
    var p = 8, dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    while (p + 12 <= u8.length) {
      var n = dv.getUint32(p), t = String.fromCharCode(u8[p + 4], u8[p + 5], u8[p + 6], u8[p + 7]);
      if (t === 'tEXt') {
        var d = u8.subarray(p + 8, p + 8 + n), z = d.indexOf(0);
        if (z > 0 && String.fromCharCode.apply(null, d.subarray(0, z)) === CLE_PNG) {
          var s = ''; for (var i = z + 1; i < d.length; i += 8192) s += String.fromCharCode.apply(null, d.subarray(i, Math.min(d.length, i + 8192)));
          return s;
        }
      }
      if (t === 'IEND') break;
      p += 12 + n;
    }
    return null;
  }

  // ---------- Outils d'image ----------
  function toile(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function px(c) { return c.getContext('2d').getImageData(0, 0, c.width, c.height).data; }
  var _imgs = {};
  function imageDe(b) {
    var k = b.putUnder + '/' + b.src;
    if (_imgs[k]) return _imgs[k];
    if (b.obj && b.obj.complete && b.obj.naturalWidth) return (_imgs[k] = Promise.resolve(b.obj));
    return (_imgs[k] = new Promise(function (ok) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = k + '.png'; }));
  }
  // Partie opaque d'une image (bords transparents retirés) : c'est elle qui correspond à la tache vue sur la carte.
  var _rogne = {};
  function rogne(im, cle) {
    if (_rogne[cle]) return _rogne[cle];
    var W = im.naturalWidth, H = im.naturalHeight, k = Math.min(1, 160 / Math.max(W, H)), c = toile(W * k, H * k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    var d = px(c), x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (var y = 0; y < c.height; y++) for (var x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) { x0 = 0; y0 = 0; x1 = c.width - 1; y1 = c.height - 1; }
    return (_rogne[cle] = { x: x0 / k, y: y0 / k, w: (x1 - x0 + 1) / k, h: (y1 - y0 + 1) / k, W: W, H: H });
  }
  // Écart moyen (0 à 255) entre deux petites vignettes de même taille.
  function ecart(a, b) { var s = 0, n = 0; for (var i = 0; i < a.length; i += 4) { s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); n += 3; } return n ? s / n : 255; }
  var G = 28;   // taille des vignettes comparées
  function vignette(src, r) { var c = toile(G, G); c.getContext('2d').imageSmoothingQuality = 'high'; c.getContext('2d').drawImage(src, r.x, r.y, r.w, r.h, 0, 0, G, G); return px(c); }

  // ---------- Lecture ----------
  // Point 157 : même proportion que l'export au gabarit Make Playing Cards (1632 × 2220, ou couché).
  function enGabarit(img, g, hz) { var r = hz ? img.height / img.width : img.width / img.height; return Math.abs(r - g.court / g.long) < 0.0006; }
  function lire(img, nom) {
    var hz = img.width > img.height, B = hz ? HZ : V;
    // Point 157 : image au gabarit Make Playing Cards (export du site depuis le 20 décembre) : on retire le placement,
    // qui dépend un peu de la famille du modèle (cadre vert, bleu, rouge, prélude, corporation).
    var g = window.TMExport && TMExport.gabarit, gab = !!(g && enGabarit(img, g, hz)), cartes = {};
    function carteDe(fam) {
      var k = gab ? fam : '';
      if (cartes[k]) return cartes[k];
      var carte = toile(B.w, B.h), cx = carte.getContext('2d');
      cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, B.w, B.h); cx.imageSmoothingQuality = 'high';
      if (gab) { var cd = TMExport.cadre(fam, hz), e = (hz ? g.long : g.court) / img.width; cx.drawImage(img, -cd.ox / cd.k, -cd.oy / cd.k, img.width * e / cd.k, img.height * e / cd.k); }
      else cx.drawImage(img, 0, 0, B.w, B.h);
      return (cartes[k] = { carte: carte, D: px(carte) });
    }
    function famille(src) { return /^corporation/.test(src) ? 'corporation' : /^prelude/.test(src) ? 'prelude' : src.split('_')[0]; }
    var mods = [];
    blockList.forEach(function (b) { if (b.putUnder === 'templates' && (hz === /prelude|corporation/.test(b.src))) mods.push(b); });
    return Promise.all(mods.map(imageDe)).then(function (ims) {
      // 1. Modèle : part des pixels opaques du modèle identiques sur la carte.
      var best = null;
      mods.forEach(function (b, i) {
        var im = ims[i]; if (!im) return;
        var cc = carteDe(famille(b.src)), D = cc.D;
        var f = toile(B.w, B.h), fx = f.getContext('2d'); fx.drawImage(im, 0, 0, B.w, B.h);
        var F = px(f), ok = 0, n = 0;
        for (var y = 0; y < B.h; y += 3) for (var x = 0; x < B.w; x += 3) {
          var j = (y * B.w + x) * 4; if (F[j + 3] < 220) continue; n++;
          if (Math.abs(F[j] - D[j]) + Math.abs(F[j + 1] - D[j + 1]) + Math.abs(F[j + 2] - D[j + 2]) < 60) ok++;
        }
        var sc = n ? ok / n : 0;
        if (!best || sc > best.sc + 0.002) best = { b: b, im: im, sc: sc, cc: cc };
      });
      if (!best) throw new Error('modèle de carte introuvable');
      var tpl = best.b.src;
      var fond = toile(B.w, B.h), fx = fond.getContext('2d');
      fx.fillStyle = '#ffffff'; fx.fillRect(0, 0, B.w, B.h); fx.drawImage(best.im, 0, 0, B.w, B.h);
      var ctxR = { hz: hz, B: B, tpl: tpl, carte: best.cc.carte, D: best.cc.D, fond: fond, F: px(fond), modele: best.sc, nom: nom };
      return candidats().then(function (cands) { ctxR.cands = cands; return analyser(ctxR); });
    });
  }

  // Icônes du catalogue (corps de carte) avec leur partie opaque.
  var _cands = null;
  function candidats() {
    if (_cands) return _cands;
    var L = [];
    blockList.forEach(function (b, i) {
      if (!(CAT_CORPS[b.putUnder] || CAT_DECOR[b.putUnder])) return;
      if (b.text && /otherbg|_bg$/.test(b.text)) return;
      if (/other_player_background|colony_trade_bg|prod_nxn/.test(b.src)) return;
      L.push({ i: i, b: b });
    });
    return (_cands = Promise.all(L.map(function (c) { return imageDe(c.b); })).then(function (ims) {
      var out = [];
      L.forEach(function (c, k) { if (ims[k] && ims[k].naturalWidth) { c.im = ims[k]; c.cle = c.b.putUnder + '/' + c.b.src; c.r = rogne(ims[k], c.cle); out.push(c); } });
      return out;
    }));
  }

  // Masque des pixels qui diffèrent du fond (modèle vide, ou boîte de production redessinée).
  function masque(D, F, W, x0, y0, x1, y1, seuil) {
    var w = x1 - x0, h = y1 - y0, m = new Uint8Array(w * h);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var j = ((y + y0) * W + x + x0) * 4;
      if (Math.max(Math.abs(F[j] - D[j]), Math.abs(F[j + 1] - D[j + 1]), Math.abs(F[j + 2] - D[j + 2])) > seuil) m[y * w + x] = 1;
    }
    return { m: m, w: w, h: h, x0: x0, y0: y0 };
  }
  // Taches (composantes 8-connexes) d'un masque.
  function taches(M, exclure) {
    var w = M.w, h = M.h, m = M.m, vu = new Uint8Array(w * h), out = [], pile = [];
    for (var s = 0; s < w * h; s++) {
      if (!m[s] || vu[s]) continue;
      var x0 = w, y0 = h, x1 = -1, y1 = -1, n = 0; pile.length = 0; pile.push(s); vu[s] = 1;
      while (pile.length) {
        var p = pile.pop(), x = p % w, y = (p - x) / w; n++;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
          var xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          var q = yy * w + xx; if (m[q] && !vu[q]) { vu[q] = 1; pile.push(q); }
        }
      }
      var t = { x: x0 + M.x0, y: y0 + M.y0, w: x1 - x0 + 1, h: y1 - y0 + 1, n: n };
      if (!exclure || !exclure(t)) out.push(t);
    }
    return out;
  }
  // Tache entièrement dans une autre (creux d'une icône, reflet) : fait partie de la grande.
  function sansNiches(T) {
    return T.filter(function (t) { return !T.some(function (u) { return u !== t && u.n > t.n && t.x >= u.x && t.y >= u.y && t.x + t.w <= u.x + u.w && t.y + t.h <= u.y + u.h; }); });
  }
  function sombre(D, W, t) {
    var s = 0, n = 0;
    for (var y = t.y; y < t.y + t.h; y += 2) for (var x = t.x; x < t.x + t.w; x += 2) { var j = (y * W + x) * 4, l = D[j] * 0.3 + D[j + 1] * 0.59 + D[j + 2] * 0.11; n++; if (l < 70) s++; }
    return n ? s / n : 0;
  }

  // Compare une tache de la carte à une icône du catalogue redessinée sur le fond, à la même place.
  function scoreIcone(R, fondC, t, c) {
    var mg = 3, r = { x: t.x - mg, y: t.y - mg, w: t.w + 2 * mg, h: t.h + 2 * mg };
    var k = t.w / c.r.w, kh = t.h / c.r.h, ar = Math.abs(Math.log(k / kh));
    if (ar > 0.35) return 999;
    var s = toile(r.w, r.h), sx = s.getContext('2d');
    sx.drawImage(fondC, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
    var lw = c.r.W * k, lh = c.r.H * kh, lx = mg - c.r.x * k, ly = mg - c.r.y * kh;
    sx.drawImage(c.im, lx, ly, lw, lh);
    var a = vignette(R.carte, r), b = vignette(s, { x: 0, y: 0, w: r.w, h: r.h });
    return ecart(a, b) + ar * 40;
  }
  // Nombre écrit avec la police du site (Prototype), mis à la taille de la tache.
  var _glyphes = {};
  function glyphe(sx) {
    if (_glyphes[sx]) return _glyphes[sx];
    var c = toile(200, 140), x = c.getContext('2d'); x.font = 'normal normal 100px Prototype'; x.fillStyle = '#000'; x.textBaseline = 'alphabetic'; x.fillText(sx, 10, 110);
    var d = px(c), x0 = 200, y0 = 140, x1 = -1, y1 = -1;
    for (var y = 0; y < 140; y++) for (var xx = 0; xx < 200; xx++) if (d[(y * 200 + xx) * 4 + 3] > 80) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return (_glyphes[sx] = { c: c, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
  }
  function scoreNombre(R, fondC, t, sx) {
    var g = glyphe(sx); if (g.w <= 0) return 999;
    var ar = Math.abs(Math.log((t.w / t.h) / (g.w / g.h))); if (ar > 0.45) return 999;
    var mg = 3, r = { x: t.x - mg, y: t.y - mg, w: t.w + 2 * mg, h: t.h + 2 * mg };
    var s = toile(r.w, r.h), c2 = s.getContext('2d');
    c2.drawImage(fondC, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
    c2.drawImage(g.c, g.x, g.y, g.w, g.h, mg, mg, t.w, t.h);
    return ecart(vignette(R.carte, r), vignette(s, { x: 0, y: 0, w: r.w, h: r.h })) + ar * 30;
  }
  function classer(R, fondC, t, avecNombres) {
    var L = R.cands.map(function (c) { return { c: c, s: scoreIcone(R, fondC, t, c) }; });
    if (avecNombres) NOMBRES.forEach(function (n) { L.push({ nb: n, s: scoreNombre(R, fondC, t, n) }); });
    L.sort(function (a, b) { return a.s - b.s; });
    return L;
  }
  function apercu(R, t) {
    var mg = 4, k = Math.min(1, 64 / Math.max(t.w, t.h)), c = toile((t.w + 2 * mg) * k, (t.h + 2 * mg) * k);
    c.getContext('2d').drawImage(R.carte, t.x - mg, t.y - mg, t.w + 2 * mg, t.h + 2 * mg, 0, 0, c.width, c.height);
    try { return c.toDataURL('image/png'); } catch (e) { return ''; }
  }

  // ---------- Analyse d'une carte ----------
  var SEUIL_OK = 34;   // écart moyen au-delà duquel une tache est « non reconnue »
  function analyser(R) {
    var B = R.B, W = B.w, D = R.D, F = R.F, out = { modele: R.tpl, confianceModele: Math.round(R.modele * 100), cout: null, tags: [], pv: null, elements: [], inconnus: 0, zones: [] };
    var type = R.tpl === 'prelude' ? 'prelude' : R.tpl === 'corporation' ? 'corporation' : 'v';
    // Coût (cartes verticales) : chaque valeur redessinée à sa place.
    if (type === 'v') {
      var z = COUT.zone, cw = z[2] - z[0], ch = z[3] - z[1];
      var vraie = vignettePlus(R.carte, z), bestC = null;
      [''].concat(NOMBRES, Array.apply(null, Array(69)).map(function (_, i) { return String(i + 31); })).forEach(function (s) {
        var c = toile(cw, ch), x = c.getContext('2d');
        x.drawImage(R.fond, z[0], z[1], cw, ch, 0, 0, cw, ch);
        if (s) { x.font = 'normal normal ' + COUT.h + 'px Prototype'; x.fillStyle = '#000000'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(s, COUT.x - z[0], COUT.y - z[1]); }
        var e = ecart(vraie, vignettePlus(c, [0, 0, cw, ch]));
        if (!bestC || e < bestC.e) bestC = { s: s, e: e };
      });
      out.cout = bestC.s === '' ? null : bestC.s;
      out.coutSur = bestC.e < 18;
    }
    // Badges du haut à droite.
    var tx = type === 'v' ? TAGS_V : TAGS_P, ty = TAG_Y[type], tagsC = R.cands.filter(function (c) { return c.b.putUnder === 'tags' && c.b.src !== 'no_tag'; });
    tx.forEach(function (x) {
      var zr = [x - 3, ty - 3, x + TAG_T + 3, ty + TAG_T + 3], vraie = vignettePlus(R.carte, zr), vide = ecart(vraie, vignettePlus(R.fond, zr));
      if (vide < 6) return;
      var bestT = null;
      tagsC.forEach(function (c) {
        var s = toile(zr[2] - zr[0], zr[3] - zr[1]), sx = s.getContext('2d');
        sx.drawImage(R.fond, zr[0], zr[1], s.width, s.height, 0, 0, s.width, s.height); sx.drawImage(c.im, 3, 3, TAG_T, TAG_T);
        var e = ecart(vraie, vignettePlus(s, [0, 0, s.width, s.height]));
        if (!bestT || e < bestT.e) bestT = { c: c, e: e };
      });
      if (bestT && bestT.e < vide) out.tags.push({ cle: bestT.c.cle, x: x, y: ty, sur: bestT.e < 25, e: Math.round(bestT.e) });
    });
    // Zones à ne pas lire dans le corps.
    var art = (window.TMErgo && TMErgo.geo && TMErgo.geo.ART[R.tpl]) || [0, 0, 0, 0];
    function horsCorps(t) {
      var cx = t.x + t.w / 2, cy = t.y + t.h / 2;
      if (cy < TITRE[1]) return true;   // coût, prérequis, badges, bandeau du titre : lus à part
      if (cx > art[0] && cx < art[2] && cy > art[1] && cy < art[3]) return true;
      if (t.w < 6 || t.h < 6) return true;
      return false;
    }
    var M = masque(D, F, W, 2, 2, W - 2, B.h - 2, 46);
    var T = sansNiches(taches(M, horsCorps));
    // PV : grande tache ronde en bas à droite (cartes verticales).
    if (type === 'v') {
      T = T.filter(function (t) {
        if (t.w >= 140 && t.h >= 140 && t.x + t.w / 2 > W * 0.55 && t.y + t.h > B.h * 0.75 && t.x > W * 0.4) {
          var c = { x: t.x, y: Math.max(t.y, t.y + t.h - t.w), w: t.w, h: Math.min(t.h, t.w) };
          out.pv = lirePV(R, c); return false;
        }
        return true;
      });
    }
    // Corporations : effets non lus (comptées à part, seuls le type et les badges servent aux statistiques).
    if (type === 'corporation') T = [];
    // Boîtes de production : grande tache dont le bord est celui d'une boîte du site.
    var fondC = R.fond, boites = [], restes = [];
    T.forEach(function (t) {
      if (t.w >= 56 && t.h >= 56 && typeof drawProduction === 'function' && estBoite(R, t)) boites.push(t); else restes.push(t);
    });
    var fond2 = toile(W, B.h), f2 = fond2.getContext('2d'); f2.drawImage(R.fond, 0, 0);
    boites.forEach(function (b) { try { drawProduction(f2, { x: b.x, y: b.y, width: b.w, height: b.h }); } catch (e) { console.warn("[TM]", e); } });
    var F2 = px(fond2), dansBoites = [];
    boites.forEach(function (b, k) {
      var Mb = masque(D, F2, W, b.x + 3, b.y + 3, b.x + b.w - 3, b.y + b.h - 3, 46);
      sansNiches(taches(Mb)).forEach(function (t) { if (t.h >= 22 && t.w >= 8) { t.boite = k; dansBoites.push(t); } });
    });
    // Prérequis (cartes verticales) : encadré dans la zone en haut, à droite du coût.
    var req = null;
    if (type === 'v') req = lirePrerequis(R, fond2);
    // Taches du corps : le texte (petites lettres sombres, lignes) est ignoré.
    var elems = [];
    restes.concat(dansBoites).forEach(function (t) {
      var sb = sombre(D, W, t);
      if (t.h < 31 && !(sb > 0.5 && t.h <= 16 && t.w >= 12 && t.w <= 50 && t.w > t.h * 1.6)) return;   // texte, traits fins
      if (t.h < 31) { elems.push({ t: t, moins: true }); return; }   // signe « − »
      if (t.w < 12 && t.boite === undefined) return;   // parenthèse, trait
      if (sb > 0.45 && t.w > t.h * 2.6 && t.boite === undefined) return;   // ligne de texte
      elems.push({ t: t });
    });
    elems.forEach(function (e) {
      if (e.moins) return;
      var fc = e.t.boite !== undefined ? fond2 : fondC;
      var L = classer(R, fc, e.t, sombre(D, W, e.t) > 0.25);
      e.best = L[0]; e.alts = L.slice(0, 6).filter(function (x) { return x.c; }).map(function (x) { return x.c.cle; });
      e.ok = !!(L[0] && L[0].s < SEUIL_OK);
    });
    // Nombre devant une icône = quantité ; « − » devant = baisse.
    elems.sort(function (a, b) { var ca = a.t.y + a.t.h / 2, cb = b.t.y + b.t.h / 2; return Math.abs(ca - cb) > 30 ? ca - cb : a.t.x - b.t.x; });
    elems.forEach(function (e, i) {
      if (!(e.moins || (e.best && e.best.nb !== undefined && e.ok))) return;
      var suiv = null;
      for (var j = i + 1; j < elems.length; j++) {
        var f = elems[j]; if (!f.best || !f.best.c) continue;
        var cy = e.t.y + e.t.h / 2; if (cy < f.t.y - 4 || cy > f.t.y + f.t.h + 4) continue;
        if (f.t.x - (e.t.x + e.t.w) < Math.max(30, f.t.h * 0.8) && f.t.boite === e.t.boite) { suiv = f; break; }
      }
      if (suiv) { if (e.moins) suiv.neg = true; else suiv.n = e.best.nb; e.lie = true; }
    });
    elems.forEach(function (e) {
      if (e.lie || e.moins) return;
      var t = e.t, c = e.best && e.best.c;
      if (c && CAT_DECOR[c.b.putUnder] && e.ok) return;   // icône d'extension : décor, sans effet sur les statistiques
      var el = { x: t.x, y: t.y, w: t.w, h: t.h, boite: t.boite, ok: e.ok, alts: e.alts || [], score: e.best ? Math.round(e.best.s) : 999, apercu: apercu(R, t) };
      if (c) { el.cle = c.cle; el.lx = t.x - c.r.x * t.w / c.r.w; el.ly = t.y - c.r.y * t.h / c.r.h; el.lw = c.r.W * t.w / c.r.w; el.lh = c.r.H * t.h / c.r.h; }
      else if (e.best && e.best.nb !== undefined) { el.nombre = e.best.nb; el.ok = false; }
      if (c && c.b.src === 'megacredit') {
        el.n = mcValeur(R, fondC, el, t.boite === undefined && !e.neg) || e.n;
        if (typeof el.n === 'number' && el.n < 0) { el.n = -el.n; el.neg = true; el.negIn = true; }   // point 279 : « −1 » écrit dans la pièce
      }
      else if (e.n) el.n = e.n;
      if (e.neg) el.neg = true;
      if (!el.ok) out.inconnus++;
      out.elements.push(el);
    });
    out.boites = boites.map(function (b) { return { x: b.x, y: b.y, w: b.w, h: b.h }; });
    out.req = req;
    out.titre = '';
    return out;
  }
  function vignettePlus(src, z) { return vignette(src, { x: z[0], y: z[1], w: z[2] - z[0], h: z[3] - z[1] }); }
  // Boîte de production : intérieur brun (dégradé #9d6c43 → #5a412c), puis rectangle exact cherché en redessinant la boîte
  // avec le dessin du site (le bord clair du bas se confond parfois avec le gris de la carte).
  function brun(A, w, h) {
    var n = 0, b = 0;
    for (var y = 8; y < h - 8; y += 2) for (var x = 8; x < w - 8; x += 2) {
      var j = (y * w + x) * 4, r = A[j], g = A[j + 1], bl = A[j + 2], l = r * 0.3 + g * 0.59 + bl * 0.11; n++;
      if (r > bl + 25 && r >= g && l > 45 && l < 190) b++;
    }
    return n ? b / n : 0;
  }
  function estBoite(R, t) {
    var A = R.carte.getContext('2d').getImageData(t.x, t.y, t.w, t.h).data;
    if (brun(A, t.w, t.h) < 0.12) return false;
    var best = null, W = R.B.w, Hc = R.B.h;
    for (var a = -2; a <= 0; a++) for (var b = -2; b <= 0; b++) for (var c = 0; c <= 4; c++) for (var d = 0; d <= 4; d++) {
      var x0 = t.x + a, y0 = t.y + b, w = t.w - a + c, h = t.h - b + d;
      if (x0 < 0 || y0 < 0 || x0 + w > W || y0 + h > Hc) continue;
      var cv = toile(w, h), cx = cv.getContext('2d');
      cx.drawImage(R.fond, x0, y0, w, h, 0, 0, w, h);
      try { drawProduction(cx, { x: 0, y: 0, width: w, height: h }); } catch (e) { return false; }
      var Bd = px(cv), Av = R.carte.getContext('2d').getImageData(x0, y0, w, h).data, s = 0, n = 0;
      for (var y = 0; y < h; y++) for (var xx = 0; xx < w; xx++) {
        if (y > 5 && y < h - 6 && xx > 5 && xx < w - 6) continue;
        var j = (y * w + xx) * 4; s += Math.abs(Av[j] - Bd[j]) + Math.abs(Av[j + 1] - Bd[j + 1]) + Math.abs(Av[j + 2] - Bd[j + 2]); n += 3;
      }
      s = n ? s / n : 255;
      if (!best || s < best.s) best = { s: s, x: x0, y: y0, w: w, h: h };
    }
    if (!best || best.s > 40) return false;
    t.x = best.x; t.y = best.y; t.w = best.w; t.h = best.h;
    return true;
  }
  // Valeur écrite dans une icône M€ (même dessin que le site : chiffre centré, police Prototype).
  // signe : essayer aussi les valeurs négatives (point 279, « −1 » à « −10 » dans la pièce, hors boîte de production).
  // Point 284 : « - » = trait court dessiné par le site ; « – » = tiret de la police des images exportées avant le 23 décembre 2026.
  var SIGNES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  function mcValeur(R, fondC, el, signe) {
    var mc = R.cands.filter(function (c) { return c.b.src === 'megacredit' && c.b.putUnder === 'misc'; })[0]; if (!mc) return null;
    var r = { x: Math.round(el.lx), y: Math.round(el.ly), w: Math.round(el.lw), h: Math.round(el.lh) }, vraie = vignette(R.carte, r), best = null;
    [''].concat(NOMBRES, signe ? SIGNES.map(function (n) { return '–' + n; }).concat(SIGNES.map(function (n) { return '-' + n; })) : []).forEach(function (s) {
      var c = toile(r.w, r.h), x = c.getContext('2d');
      x.drawImage(fondC, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h); x.drawImage(mc.im, 0, 0, r.w, r.h);
      if (s.charAt(0) === '-') TMErgo.moinsPiece(x, s.slice(1), 0, 0, r.w, r.h);
      else if (s) {
        var fs = r.h * 0.5; x.font = 'normal normal ' + Math.round(fs) + 'px Prototype';
        while (fs > 8 && x.measureText(s).width > r.w * 0.78) { fs--; x.font = 'normal normal ' + Math.round(fs) + 'px Prototype'; }
        x.fillStyle = '#000000'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, r.w / 2, r.h / 2 + fs * 0.06);
      }
      var e = ecart(vraie, vignette(c, { x: 0, y: 0, w: r.w, h: r.h }));
      if (!best || e < best.e) best = { s: s, e: e };
    });
    return best && best.s && best.s !== 'X' ? Number(best.s.replace('–', '-')) : best && best.s === 'X' ? 'X' : null;
  }
  // PV : forme sombre (le chiffre noir) au centre de la pastille, comparée aux chiffres du site.
  var _pvForme = {};
  function formeSombre(d, w, h, alpha) {
    var x0 = w, y0 = h, x1 = -1, y1 = -1, m = new Uint8Array(w * h);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var j = (y * w + x) * 4, l = d[j] * 0.3 + d[j + 1] * 0.59 + d[j + 2] * 0.11;
      if ((alpha ? d[j + 3] > 128 : true) && l < 45) { m[y * w + x] = 1; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 < 0) return null;
    var g = new Uint8Array(16 * 22);
    for (var gy = 0; gy < 22; gy++) for (var gx = 0; gx < 16; gx++) {
      var sx = x0 + Math.floor((gx + 0.5) * (x1 - x0 + 1) / 16), sy = y0 + Math.floor((gy + 0.5) * (y1 - y0 + 1) / 22);
      g[gy * 16 + gx] = m[sy * w + sx];
    }
    return { g: g, ar: (x1 - x0 + 1) / (y1 - y0 + 1) };
  }
  function lirePV(R, t) {
    var res = { cle: null, val: null, par: false, neg: false, x: t.x, y: t.y, w: t.w, h: t.h };
    var ix = Math.round(t.x + t.w * 0.18), iy = Math.round(t.y + t.h * 0.12), iw = Math.round(t.w * 0.64), ih = Math.round(t.h * 0.76);
    var vraie = formeSombre(R.carte.getContext('2d').getImageData(ix, iy, iw, ih).data, iw, ih, false);
    if (!vraie) return res;
    var best = null;
    blockList.forEach(function (b) {
      if (b.putUnder !== 'VPs' || !/^(\d|n)(_for)?$/.test(b.src)) return;
      var f = _pvForme[b.src], im = _fixes['VPs/' + b.src];
      if (f === undefined && im) { var c = toile(im.naturalWidth, im.naturalHeight); c.getContext('2d').drawImage(im, 0, 0); f = _pvForme[b.src] = formeSombre(px(c), c.width, c.height, true); }
      if (!f) return;
      var d = 0; for (var i = 0; i < f.g.length; i++) if (f.g[i] !== vraie.g[i]) d++;
      d = d / f.g.length + Math.abs(Math.log(f.ar / vraie.ar)) * 0.3;
      if (!best || d < best.d) best = { b: b, d: d };
    });
    if (best) {
      res.cle = 'VPs/' + best.b.src; res.par = /_for$/.test(best.b.src);
      res.val = /^\d/.test(best.b.src) ? Number(best.b.src.charAt(0)) : null; res.sur = best.d < 0.22;
    }
    return res;
  }
  // Images des PV et des encadrés de prérequis (chargées une fois, sans toucher aux images de l'éditeur).
  var _fixes = {};
  // Motif des boîtes de production (redessinées avec drawProduction) : chargé comme le fait l'éditeur.
  function chargerBoite() {
    var i = typeof hiddenImage !== 'undefined' ? hiddenImage.prod_nxn : undefined, b = i !== undefined ? blockList[i] : null;
    if (!b) return Promise.resolve();
    if (!b.obj && typeof fetchBlock === 'function') fetchBlock(i);
    var im = b.obj; if (!im || (im.complete && im.naturalWidth)) return Promise.resolve();
    return new Promise(function (ok) { im.addEventListener('load', ok); im.addEventListener('error', ok); setTimeout(ok, 4000); });
  }
  function chargerPV() { return chargerBoite().then(function () { return chargerPV2(); }); }
  function chargerPV2() { return Promise.all(blockList.filter(function (b) { return b.putUnder === 'VPs' || b.putUnder === 'requisites'; }).map(function (b) { return imageDe(b).then(function (im) { if (im) _fixes[b.putUnder + '/' + b.src] = im; }); })); }
  // Prérequis : encadré orangé (minimum) ou rouge (maximum) à droite du coût, icône lue à l'intérieur.
  function lirePrerequis(R, fondC) {
    var z = REQ_ZONE, M = masque(R.D, R.F, R.B.w, z[0], z[1], z[2], z[3], 46), T = taches(M);
    var gros = T.filter(function (t) { return t.w > 50 && t.h > 30; }).sort(function (a, b) { return b.n - a.n; })[0];
    if (!gros) return null;
    var best = null;
    blockList.forEach(function (b) {
      var im = _fixes['requisites/' + b.src];
      if (b.putUnder !== 'requisites' || !/^(min_medium|max_big)$/.test(b.src) || !im) return;
      var c = toile(gros.w, gros.h), x = c.getContext('2d'), s = gros.h / im.naturalHeight, lw = Math.min(70 * s, gros.w / 2), rw = Math.min(40 * s, gros.w / 2);
      x.drawImage(fondC, gros.x, gros.y, gros.w, gros.h, 0, 0, gros.w, gros.h);
      x.drawImage(im, 0, 0, 70, im.naturalHeight, 0, 0, lw, gros.h);
      x.drawImage(im, 70, 0, im.naturalWidth - 110, im.naturalHeight, lw, 0, Math.max(0, gros.w - lw - rw), gros.h);
      x.drawImage(im, im.naturalWidth - 40, 0, 40, im.naturalHeight, gros.w - rw, 0, rw, gros.h);
      var d = px(c), A = R.carte.getContext('2d').getImageData(gros.x, gros.y, gros.w, gros.h).data, e = 0, n = 0;
      for (var y = 0; y < gros.h; y += 2) for (var xx = 0; xx < gros.w; xx += 2) { if (y > 6 && y < gros.h - 7 && xx > 6 && xx < gros.w - 7) continue; var j = (y * gros.w + xx) * 4; e += Math.abs(d[j] - A[j]) + Math.abs(d[j + 1] - A[j + 1]) + Math.abs(d[j + 2] - A[j + 2]); n += 3; }
      e = n ? e / n : 255;
      if (!best || e < best.e) best = { b: b, e: e, c: c };
    });
    if (!best) return null;
    var out = { cle: 'requisites/' + best.b.src, x: gros.x, y: gros.y, w: gros.w, h: gros.h, icone: null };
    // Icône dans l'encadré : chaque icône possible glissée le long de l'encadré, comparée seulement sur ses pixels opaques
    // (le fond orangé n'entre pas dans la comparaison).
    var A = R.carte.getContext('2d').getImageData(gros.x, gros.y, gros.w, gros.h).data, bestI = null;
    var cands = R.cands.filter(function (c) { return /^(globalparameters|tags|parties)$/.test(c.b.putUnder) || /^(ocean|city|colony|greenery|special)$/.test(c.b.src) && c.b.putUnder === 'tiles' || c.b.src === 'TR'; });
    cands.forEach(function (c) {
      [0.5, 0.6, 0.7, 0.8].forEach(function (f) {
        var h = Math.round(gros.h * f), k = h / c.r.h, w = Math.max(4, Math.round(c.r.w * k));
        if (w > gros.w - 10) return;
        var cv = toile(w, h); cv.getContext('2d').drawImage(c.im, c.r.x, c.r.y, c.r.w, c.r.h, 0, 0, w, h);
        var P = px(cv), y0 = Math.round((gros.h - h) / 2);
        for (var x0 = 4; x0 + w <= gros.w - 2; x0 += 4) {
          var e = 0, n = 0;
          for (var y = 0; y < h; y += 2) for (var x = 0; x < w; x += 2) {
            var j = (y * w + x) * 4; if (P[j + 3] < 200) continue;
            var q = ((y + y0) * gros.w + x + x0) * 4; e += Math.abs(P[j] - A[q]) + Math.abs(P[j + 1] - A[q + 1]) + Math.abs(P[j + 2] - A[q + 2]); n += 3;
          }
          if (n < 30) continue;
          e /= n;
          if (!bestI || e < bestI.s) bestI = { c: c, s: e, t: { x: gros.x + x0, y: gros.y + y0, w: w, h: h } };
        }
      });
    });
    if (bestI && bestI.s < 55) out.icone = { cle: bestI.c.cle, x: bestI.t.x, y: bestI.t.y, w: bestI.t.w, h: bestI.t.h };
    return out;
  }

  // ---------- Calques (format RAW) à partir de ce qui a été lu, corrections à la main comprises ----------
  function calques(reco, corr) {
    corr = corr || {};
    var mod = corr.modele || reco.modele, hz = mod === 'prelude' || mod === 'corporation', B = hz ? HZ : V;
    var L = [{ _jz: 1, v: 2 }, { type: 'base', color: '#ffffff', width: B.w, height: B.h, params: 'color' }];
    L.push({ type: 'block', cle: 'templates/' + mod, x: 0, y: 0, width: B.w, height: B.h, params: 'allimages', locked: true });
    if (!hz) {
      var cout = corr.cout !== undefined ? corr.cout : reco.cout;
      L.push({ type: 'text', data: cout === null || cout === undefined || cout === '' ? '' : String(cout), x: COUT.x, y: COUT.y, width: 100, height: COUT.h, color: '#000000', font: 'Prototype', style: 'normal', weight: 'normal', lineSpace: 4, justify: 'center', params: 'allimages color alltext allpreset', locked: true, role: 'cost', name: 'Coût' });
    }
    var tags = corr.tags || reco.tags.map(function (t) { return t.cle; });
    var tx = hz ? TAGS_P : TAGS_V, ty = TAG_Y[hz ? mod : 'v'];
    tags.forEach(function (cle, i) { if (cle) L.push({ type: 'block', cle: cle, x: tx[i] || tx[0], y: ty, width: TAG_T, height: TAG_T, params: 'allimages tag_otherbg allpreset', _tagSrc: true }); });
    var pv = corr.pv !== undefined ? corr.pv : reco.pv ? (reco.pv.cle || '') : '';
    if (pv && !hz) {
      var p = reco.pv || { x: 542, y: 836, w: 223, h: 223 };
      L.push({ type: 'block', cle: 'VPs/blank', x: p.x, y: p.y, width: p.w, height: p.h, params: 'allimages vp_otherbg allpreset', obg: false, obgSize: 2, locked: true });
      L.push({ type: 'block', cle: pv, x: p.x, y: p.y, width: p.w, height: p.h, params: 'allimages allpreset', locked: true, _vpSrc: pv.split('/')[1] });
    }
    if (reco.req && !hz && corr.req !== '') {
      var q = reco.req;
      L.push({ type: 'block', cle: q.cle, x: q.x, y: q.y, width: q.w, height: q.h, params: 'allimages allpreset', locked: true });
      if (q.icone) L.push({ type: 'block', cle: q.icone.cle, x: q.icone.x, y: q.icone.y, width: q.icone.w, height: q.icone.h, params: 'allimages', _inReq: true, _sm: { n: 1 } });
    }
    var sids = (reco.boites || []).map(function (b, i) { var s = 'pbreco' + i; L.push({ type: 'production', x: b.x, y: b.y, width: b.w, height: b.h, params: 'allimages allpreset', _sid: s }); return s; });
    reco.elements.forEach(function (e, i) {
      var cle = corr.el && corr.el[i] !== undefined ? corr.el[i] : e.ok ? e.cle : '';
      if (!cle) return;
      var l = { type: 'block', cle: cle, x: Math.round(e.lx !== undefined ? e.lx : e.x), y: Math.round(e.ly !== undefined ? e.ly : e.y), width: Math.round(e.lw || e.w), height: Math.round(e.lh || e.h), params: 'allimages allpreset', _auto: false };
      var sm = {};
      if (e.n !== undefined && e.n !== null && e.n !== 'X') sm.n = Number(e.n) || 1;
      if (e.n === 'X') sm.x = 'X';
      if (e.boite !== undefined && sids[e.boite]) { sm.g = sids[e.boite]; if (e.neg) sm.psg = '-'; if (e.negIn) sm.negIn = true; }
      else if (e.neg) { sm.neg = true; if (e.negIn) sm.negIn = true; }
      if (Object.keys(sm).length) l._sm = sm;
      L.push(l);
    });
    return L;
  }

  // ---------- Entrée : un fichier ----------
  function octets(f) { return new Promise(function (ok, ko) { var r = new FileReader(); r.onerror = function () { ko(new Error('fichier illisible')); }; r.onload = function () { ok(new Uint8Array(r.result)); }; r.readAsArrayBuffer(f); }); }
  function image(f) {
    return new Promise(function (ok, ko) {
      var u = URL.createObjectURL(f), im = new Image();
      im.onload = function () { URL.revokeObjectURL(u); ok(im); };
      im.onerror = function () { URL.revokeObjectURL(u); ko(new Error('ce n’est pas une image')); };
      im.src = u;
    });
  }
  // Renvoie { source: 'donnees', couches } (export du site) ou { source: 'vue', reco, couches }.
  function lireFichier(f) {
    return octets(f).then(function (u8) {
      var txt = lireBloc(u8);
      if (txt) { try { return { source: 'donnees', couches: JSON.parse(txt) }; } catch (e) { console.warn("[TM]", e); } }
      return image(f).then(function (im) {
        if (im.width < 200 || im.height < 200) throw new Error('image trop petite pour être lue');
        return chargerPV().then(function () { return lire(im, f.name); }).then(function (reco) { _vu++; return { source: 'vue', reco: reco, couches: calques(reco) }; });
      });
    });
  }
  window.TMReco = { lireFichier: lireFichier, calques: calques, lireBloc: lireBloc, cle: CLE_PNG, lues: function () { return _vu; } };
})();
