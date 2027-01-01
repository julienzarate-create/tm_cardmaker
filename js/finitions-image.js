// ============================================================
// Flux de création de séries (22 décembre 2026) : FINITIONS DE L'ILLUSTRATION
//  - Centrage par IA : Claude regarde l'image et dit où est le sujet principal ; le site déplace et agrandit l'image pour que
//    ce sujet soit au milieu de la partie visible de la fenêtre d'illustration. Quand la hauteur de l'image change (poignées,
//    « Optimiser la place », Harmoniser), le sujet est recentré tout seul, sans nouvel appel à Claude.
//  - Luminosité : montée jusqu'à la valeur juste avant les alertes « blancs cramés » (même calcul que l'Atelier d'images).
// Champs facultatifs du calque d'illustration : _sujet = [x0, y0, x1, y1] (place du sujet, de 0 à 1, dans l'image entière), suivi
// ou non du point que l'œil regarde en premier [.., fx, fy] (visage, détail qui dit l'effet ; point 226), et
// _sujetPos = [x, y, largeur, hauteur] posés par le dernier centrage : si tu déplaces l'image à la main, elle n'est plus
// touchée. _cadreAuto = [x, y, largeur, hauteur] (synthèse du journal du 26 décembre) : même chose pour une image sans sujet repéré.
// Ancien fichier = pas de champ = rien ne change.
// ============================================================
(function () {
  'use strict';
  var E = window.TMErgo;
  function num(v) { return typeof v === 'number' && isFinite(v); }
  // Partie de la fenêtre vraiment visible : les bandeaux du modèle recouvrent un peu le haut et le bas (mesuré).
  function fenetre() {
    var tpl = ''; try { tpl = E.templateName(); } catch (e) { return null; }
    var a = E.geo.ART[tpl]; if (!a) return null;
    var fam = String(tpl).split('_')[0], h = fam === 'blue' ? 27 : 0, b = fam === 'blue' ? 18 : fam === 'green' ? 25 : 0;
    return { W: { x: a[0] - 3, y: a[1] - 3, w: a[2] - a[0] + 6, h: a[3] - a[1] + 6 }, V: { x: a[0], y: a[1] + h, w: a[2] - a[0], h: Math.max(40, a[3] - a[1] - h - b) } };
  }
  // Rectangle de l'image (coordonnées de la carte) qui met le sujet au centre ; l'image couvre toujours toute la fenêtre.
  // Point 226 : le sujet passe vraiment au milieu, en hauteur surtout. L'image grandit autant qu'il le faut (ZOOM_CENTRE au plus) tant
  // que le sujet entier reste visible ; un sujet plus haut que la fenêtre est calé sur le point que l'œil regarde en premier.
  // Synthèse du journal (26 décembre) : sur ses cartes validées, Julien ramène l'image à 1,00 à 1,15 fois la taille minimale, centrée en
  // largeur : le sujet ne fait plus grossir l'image au-delà (avant : 1,6 et 1,8).
  var ZOOM_MAX = 1.1, ZOOM_CENTRE = 1.15, PART = 0.8, PART_MAX = 0.94;
  function rectCentre(iw, ih, s, F, zl) {
    var W = F.W, V = F.V, sx = s[0] * iw, sy = s[1] * ih, sw = Math.max(1, (s[2] - s[0]) * iw), sh = Math.max(1, (s[3] - s[1]) * ih);
    var cx = sx + sw / 2, cy = sy + sh / 2, vx = V.x + V.w / 2, vy = V.y + V.h / 2;
    var k0 = Math.max(W.w / iw, W.h / ih), kSujet = Math.min(PART * V.w / sw, PART * V.h / sh);
    var k = zl ? k0 * zl : Math.max(k0 * ZOOM_DEPART, Math.min(k0 * ZOOM_MAX, kSujet));
    if (s.length === 6) {
      var fx = s[4] * iw, fy = s[5] * ih, mx = sw / 2 - PART_MAX * V.w / k / 2, my = sh / 2 - PART_MAX * V.h / k / 2;
      if (mx > 0) cx = Math.max(cx - mx, Math.min(cx + mx, fx));
      if (my > 0) cy = Math.max(cy - my, Math.min(cy + my, fy));
    }
    // Sujet décalé dans l'image : un peu de zoom en plus si c'est ce qui permet de le mettre vraiment au milieu.
    var kC = Math.max((vx - W.x) / Math.max(1, cx), (W.x + W.w - vx) / Math.max(1, iw - cx), (vy - W.y) / Math.max(1, cy), (W.y + W.h - vy) / Math.max(1, ih - cy));
    if (kC > k) k = Math.max(k, Math.min(kC, k0 * (zl ? zl * 1.05 : ZOOM_CENTRE), Math.max(k, kSujet * PART_MAX / PART)));
    var w = iw * k, h = ih * k, x = vx - cx * k, y = vy - cy * k;
    x = Math.min(W.x, Math.max(W.x + W.w - w, x)); y = Math.min(W.y, Math.max(W.y + W.h - h, y));
    return { x: Math.floor(x), y: Math.floor(y), w: Math.ceil(w) + 1, h: Math.ceil(h) + 1 };
  }
  function valide(s) { return Array.isArray(s) && (s.length === 4 || s.length === 6) && s.every(num) && s[2] - s[0] > 0.02 && s[3] - s[1] > 0.02; }
  function bouge(l, champ) { var p = l[champ || '_sujetPos']; return !(Array.isArray(p) && Math.abs(p[0] - l.x) < 1.5 && Math.abs(p[1] - l.y) < 1.5 && Math.abs(p[2] - l.width) < 1.5 && Math.abs(p[3] - l.height) < 1.5); }
  // force : même si l'image a été déplacée à la main (nouvelle image posée). Rend true si l'image est centrée.
  // Image sans sujet repéré, jamais déplacée à la main : elle remplit la fenêtre, un peu agrandie (point 604).
  // Point 604 (27 décembre) : mesuré sur ses cartes validées, Julien agrandit l'image de 10 % (valeur médiane, toutes formes) et la fait
  // glisser un peu à gauche. Elle part donc ainsi ; elle couvre toujours toute la fenêtre (un vrai décalage de 100 px laisserait un vide à droite).
  var ZOOM_DEPART = 1.1, GLISSE = 15;
  // Point 800 : image à scène large (champ facultatif _large du calque = son zoom de pose) : posée agrandie, environ 15 % dépasse de chaque côté.
  function large(l) { var z = l && Number(l._large); return z > 1 && z < 3 ? z : 0; }
  function centrer(l) {
    if (!l || valide(l._sujet) || bouge(l, '_cadreAuto') || !(l.width > 0) || !(l.height > 0)) return false;
    var F = fenetre(); if (!F) return false;
    var W = F.W, V = F.V, k = Math.max(W.w / l.width, W.h / l.height) * (large(l) || ZOOM_DEPART), w = Math.ceil(l.width * k), h = Math.ceil(l.height * k);
    l.x = Math.round(W.x + (W.w - w) / 2 - Math.min(GLISSE, (w - W.w) / 2)); l.y = Math.round(Math.min(W.y, Math.max(W.y + W.h - h, V.y + V.h / 2 - h / 2))); l.width = w; l.height = h;
    l._cadreAuto = [l.x, l.y, w, h]; return true;
  }
  function cadrer(l, force) {
    if (centrer(l)) return true;
    if (!l || !valide(l._sujet) || !(l.swidth > 0) || !(l.sheight > 0)) return false;
    if (!force && bouge(l)) return false;
    var F = fenetre(); if (!F) return false;
    var r = rectCentre(l.swidth, l.sheight, l._sujet, F, large(l));
    l.x = r.x; l.y = r.y; l.width = r.w; l.height = r.h; l._sujetPos = [r.x, r.y, r.w, r.h];
    return true;
  }
  E.cadrerSujet = cadrer;

  // ---------- Claude repère le sujet ----------
  var CONSIGNE = 'Tu regardes une illustration de carte de jeu de société. Donne le rectangle qui contient le SUJET PRINCIPAL ENTIER (ce que l’œil regarde en premier : personnage, animal, objet, bâtiment, vaisseau, planète…), avec ce qu’il tient ou touche s’il fait partie de l’action. ' +
    'Le décor (ciel, sol, paysage, foule au loin, lueurs) n’en fait pas partie. S’il y a un petit groupe qui forme le sujet, prends le groupe entier. Donne aussi le POINT D’INTÉRÊT (fx, fy) : ce que l’œil regarde en premier DANS ce sujet (le visage ou les yeux d’un être vivant, la partie qui agit d’une machine), sinon le centre du sujet. Un rectangle juste au plus serré : ni vide au-dessus, ni ombre, ni reflet, ni traînée. "style" : le nom du style graphique de l’image, en français, 2 à 5 mots, même approximatif (« Peinture à l’huile », « Photo réaliste », « BD franco-belge »), sans nom d’artiste, de studio ni de marque. Coordonnées de 0 à 1000 : x de gauche à droite, y de haut en bas.';
  var SCHEMA = { type: 'object', additionalProperties: false, required: ['sujet', 'x0', 'y0', 'x1', 'y1', 'fx', 'fy', 'style'], properties: { sujet: { type: 'string' }, x0: { type: 'number' }, y0: { type: 'number' }, x1: { type: 'number' }, y1: { type: 'number' }, fx: { type: 'number' }, fy: { type: 'number' }, style: { type: 'string' } } };
  function sh() { return window.TMImport && TMImport.shared; }
  function cleClaude() { var s = sh(); return s ? lsGet(s.lsKey) : null; }
  function chargerImage(src) {
    return new Promise(function (ok, ko) { var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function () { ok(im); }; im.onerror = function () { ko(new Error('Image illisible.')); }; im.src = src; });
  }
  function reduite(im, cote, q) {
    var w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, k = Math.min(1, cote / Math.max(w, h)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', q || 0.85);
  }
  // Point 538 : la même demande donne aussi le nom du style ; stylesVus le garde pour la session (nommer()), sans autre appel.
  var stylesVus = {};
  function cleImage(src) { return src.length + ':' + src.slice(-60); }
  function nommer(src) { var k = cleImage(src); return k in stylesVus ? Promise.resolve(stylesVus[k]) : localiser(src).then(function () { return stylesVus[k] || (stylesVus[k] = ''); }); }
  // src : image (adresse data:) ; rend une promesse de [x0, y0, x1, y1] (0 à 1), ou null si Claude n'est pas joignable.
  function localiser(src, signal) {
    var s = sh(), key = cleClaude(); if (!s || !key) return Promise.resolve(null);
    var model = TMNiveaux.modele('claude', 'cadrage');
    return chargerImage(src).then(function (im) {
      var b64 = reduite(im, 512).split(',')[1];
      return TMClaude.appeler({ key: key, model: model, maxTokens: 2000, effort: 'low', signal: signal, system: function () { return CONSIGNE; }, schema: function () { return SCHEMA; },
        content: function (avec) { return [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } }, { type: 'text', text: 'Où est le sujet principal ?' + (avec ? '' : ' Réponds uniquement en JSON conforme à ce schéma : ' + JSON.stringify(SCHEMA)) }]; } });
    }).then(function (r) {
      if (!r.res.ok) throw new Error(s.apiErrorMessage(r.res, r.data));
      s.addStats(TMCost.appel('cadrage', model, r.data.usage));
      var j = s.extractJson((r.data.content || []).filter(function (x) { return x.type === 'text'; }).map(function (x) { return x.text; }).join(''));
      var ns = String(j.style || '').trim(); if (ns) stylesVus[cleImage(src)] = ns.charAt(0).toUpperCase() + ns.slice(1, 60);
      var b = [j.x0, j.y0, j.x1, j.y1].map(function (v) { return Math.max(0, Math.min(1, Number(v) / 1000)); });
      if (!valide(b)) return null;
      var f = [Number(j.fx) / 1000, Number(j.fy) / 1000];
      return f.every(num) && f[0] >= b[0] && f[0] <= b[2] && f[1] >= b[1] && f[1] <= b[3] ? b.concat(f) : b;
    }).catch(function (e) { if (e && e.name === 'AbortError') throw e; console.warn('[TM] centrage du sujet :', e); return null; });
  }

  // ---------- Luminosité ----------
  // Monte la luminosité pas à pas tant que la part de blancs cramés reste au seuil des alertes de l'Atelier ou en dessous.
  var LUM_MAX = 40;
  // Partie de l'image posée sur la carte (une image recadrée à l'import n'en montre qu'un morceau).
  var _coupe = { l: null, k: '', c: null };
  function source(l) {
    var src = l && userImageList[l.iNum]; if (!src || !(l.sx || l.sy)) return src || null;
    var k = [l.iNum, l.sx, l.sy, l.swidth, l.sheight].join(); if (_coupe.l === src && _coupe.k === k) return _coupe.c;
    var c = document.createElement('canvas'); c.width = l.swidth; c.height = l.sheight;
    c.getContext('2d').drawImage(src, l.sx, l.sy, l.swidth, l.sheight, 0, 0, l.swidth, l.sheight);
    _coupe = { l: src, k: k, c: c }; return c;
  }
  // Point 249 : blancs cramés et noirs bouchés de l'illustration telle qu'elle est réglée : { hi, lo, mask, clip } ou null.
  function alertes(l) {
    var F = fenetre(), A = window.TMAtelier, src = source(l); if (!F || !src || !A || !A.alertes) return null;
    var r = A.alertes(src, { x: l.x, y: l.y, w: l.width, h: l.height }, F.V, { direct: true, lum: l._lum || {} });
    if (r) { r.clip = F.V; r.seuil = A.alerteSeuil; } return r;
  }
  function luminosite(l) {
    var F = fenetre(), A = window.TMAtelier, src = source(l);
    if (!F || !src || !A || !A.alertes) return null;
    var ici = l._lum && typeof l._lum === 'object' ? l._lum : {}, clip = F.V, R = { x: l.x, y: l.y, w: l.width, h: l.height };
    function haut(v) { var r = A.alertes(src, R, clip, { direct: true, lum: { l: v, c: ici.c || 0, v: ici.v || 0, s: ici.s || 0 } }); return r ? r.hi : null; }
    var seuil = A.alerteSeuil, h0 = haut(0), bon = 0;
    if (h0 === null) return null;
    if (h0 <= seuil) for (var v = 2; v <= LUM_MAX; v += 2) { if (haut(v) > seuil) break; bon = v; }
    var n = lumPropre({ l: bon, c: ici.c, v: ici.v, s: ici.s }); if (n) l._lum = n; else delete l._lum;
    return bon;
  }
  // ---------- Point 307 (24 décembre) : « Réglage auto » ----------
  // Mesure locale (aucune IA) de la partie de l'image visible sur la carte, puis luminosité et contraste en douceur :
  //  - contraste : seulement si les tons (du 1er au 99e centile) n'occupent pas toute l'étendue, 20 au plus, sans boucher de noirs ;
  //  - luminosité : la plus haute qui garde moins de 1 % de blancs cramés (ou pas plus qu'à l'origine) et une moyenne vers le milieu ;
  //  - une scène sombre reste sombre (à peine relevée) ; une image claire reste claire, seule une image vraiment trop claire est baissée. Le vignettage ne change pas.
  var AUTO = { cMax: 20, cSombre: 8, lMax: 45, lMin: -20, crame: 1, moyenne: 0.47, tropClair: 0.72, sombre: 0.22 };
  function tons(l) {   // histogrammes : luminance, canal le plus sombre (blancs cramés), canal le plus clair (noirs bouchés)
    var F = fenetre(), src = source(l); if (!F || !src) return null;
    var V = F.V, s = Math.min(1, 320 / Math.max(V.w, V.h)), c = document.createElement('canvas'); c.width = Math.round(V.w * s); c.height = Math.round(V.h * s);
    var g = c.getContext('2d', { willReadFrequently: true }), p; g.scale(s, s); g.translate(-V.x, -V.y);
    try { g.drawImage(src, l.x, l.y, l.width, l.height); p = g.getImageData(0, 0, c.width, c.height).data; } catch (e) { return null; }
    var T = { lum: new Float64Array(256), min: new Float64Array(256), max: new Float64Array(256), n: 0 };
    for (var i = 0; i < p.length; i += 4) if (p[i + 3] >= 128) { var r = p[i], v = p[i + 1], b = p[i + 2]; T.lum[Math.round(0.2126 * r + 0.7152 * v + 0.0722 * b)]++; T.min[Math.min(r, v, b)]++; T.max[Math.max(r, v, b)]++; T.n++; }
    return T.n > 50 ? T : null;
  }
  function calculAuto(T) {
    function sortie(x, l, c) { x = Math.min(1, x / 255 * (1 + l / 100)); return Math.max(0, Math.min(1, (x - 0.5) * (1 + c / 100) + 0.5)) * 255; }   // même calcul que lumFiltre
    function part(h, test) { var s = 0; for (var i = 0; i < 256; i++) if (h[i] && test(i)) s += h[i]; return s / T.n * 100; }
    function etat(l, c) { var m = 0; for (var i = 0; i < 256; i++) if (T.lum[i]) m += T.lum[i] * sortie(i, l, c); return { moy: m / T.n / 255, hi: part(T.min, function (x) { return sortie(x, l, c) >= 250; }), lo: part(T.max, function (x) { return sortie(x, l, c) <= 5; }) }; }
    function centile(q) { var s = 0; for (var i = 0; i < 256; i++) { s += T.lum[i]; if (s >= T.n * q) return i; } return 255; }
    var E0 = etat(0, 0), sombre = E0.moy < AUTO.sombre, p1 = centile(0.01), p99 = centile(0.99);
    var but = sombre ? Math.min(E0.moy * 1.2, AUTO.sombre + 0.02) : Math.max(AUTO.moyenne, Math.min(E0.moy, AUTO.tropClair)), maxHi = Math.max(AUTO.crame, E0.hi + 0.05), maxLo = Math.max(AUTO.crame, E0.lo + 0.5);
    var etale = (p99 - p1) / 255, c = Math.round(Math.max(0, Math.min(sombre ? AUTO.cSombre : AUTO.cMax, (0.93 - etale) * 50))), choix = { l: 0, c: 0 };
    for (; c >= 0; c--) {
      var bon = null;
      for (var l = AUTO.lMax; l >= (sombre ? 0 : AUTO.lMin); l--) { var e = etat(l, c); if (e.hi <= maxHi && e.moy <= but + 0.002) { bon = e.lo <= maxLo ? l : null; break; } }
      if (bon !== null && bon < 0 && c > 0 && E0.moy <= AUTO.tropClair) continue;   // plutôt moins de contraste qu'une image claire assombrie
      if (bon !== null) { choix = { l: Math.abs(bon) < 2 ? 0 : bon, c: c < 2 ? 0 : c }; break; }
    }
    return choix;
  }
  // Rend { l, c } (posés sur l'illustration), ou null si l'image n'est pas lisible.
  function reglageAuto(l) {
    var T = l && tons(l); if (!T) return null;
    // Le vignettage et la saturation (point 695) restent le choix de l'auteur.
    var r = calculAuto(T), a = l._lum && typeof l._lum === 'object' ? l._lum : {}, n = lumPropre({ l: r.l, c: r.c, v: a.v, s: a.s });
    if (n) l._lum = n; else delete l._lum;
    return r;
  }
  window.TMFinitions = { reglageAuto: reglageAuto, localiser: localiser, nommer: nommer, cadrer: cadrer, luminosite: luminosite, alertes: alertes, fenetre: fenetre, rectCentre: rectCentre, reduite: reduite, chargerImage: chargerImage };
})();
