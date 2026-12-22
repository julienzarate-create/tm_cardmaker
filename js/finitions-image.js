// ============================================================
// Flux de création de séries (22 décembre 2026) : FINITIONS DE L'ILLUSTRATION
//  - Centrage par IA : Claude regarde l'image et dit où est le sujet principal ; le site déplace et agrandit l'image pour que
//    ce sujet soit au milieu de la partie visible de la fenêtre d'illustration. Quand la hauteur de l'image change (poignées,
//    « Optimiser la place », Harmoniser), le sujet est recentré tout seul, sans nouvel appel à Claude.
//  - Luminosité : montée jusqu'à la valeur juste avant les alertes « blancs cramés » (même calcul que l'Atelier d'images).
// Champs facultatifs du calque d'illustration : _sujet = [x0, y0, x1, y1] (place du sujet, de 0 à 1, dans l'image entière) et
// _sujetPos = [x, y, largeur, hauteur] posés par le dernier centrage : si tu déplaces l'image à la main, elle n'est plus
// touchée. Ancien fichier = pas de champ = rien ne change.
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
  var ZOOM_MAX = 1.6, PART = 0.8;
  function rectCentre(iw, ih, s, F) {
    var W = F.W, V = F.V, sx = s[0] * iw, sy = s[1] * ih, sw = Math.max(1, (s[2] - s[0]) * iw), sh = Math.max(1, (s[3] - s[1]) * ih);
    var cx = sx + sw / 2, cy = sy + sh / 2, vx = V.x + V.w / 2, vy = V.y + V.h / 2;
    var k0 = Math.max(W.w / iw, W.h / ih), kSujet = Math.min(PART * V.w / sw, PART * V.h / sh);
    var k = Math.max(k0, Math.min(k0 * ZOOM_MAX, kSujet));
    // Sujet décalé dans l'image : un peu de zoom en plus si c'est ce qui permet de le mettre vraiment au milieu.
    var kC = Math.max((vx - W.x) / Math.max(1, cx), (W.x + W.w - vx) / Math.max(1, iw - cx), (vy - W.y) / Math.max(1, cy), (W.y + W.h - vy) / Math.max(1, ih - cy));
    if (kC > k) k = Math.max(k, Math.min(kC, k0 * 1.3, Math.max(k, kSujet * 1.1)));
    var w = iw * k, h = ih * k, x = vx - cx * k, y = vy - cy * k;
    x = Math.min(W.x, Math.max(W.x + W.w - w, x)); y = Math.min(W.y, Math.max(W.y + W.h - h, y));
    return { x: Math.floor(x), y: Math.floor(y), w: Math.ceil(w) + 1, h: Math.ceil(h) + 1 };
  }
  function valide(s) { return Array.isArray(s) && s.length === 4 && s.every(num) && s[2] - s[0] > 0.02 && s[3] - s[1] > 0.02; }
  function bouge(l) { var p = l._sujetPos; return !(Array.isArray(p) && Math.abs(p[0] - l.x) < 1.5 && Math.abs(p[1] - l.y) < 1.5 && Math.abs(p[2] - l.width) < 1.5 && Math.abs(p[3] - l.height) < 1.5); }
  // force : même si l'image a été déplacée à la main (nouvelle image posée). Rend true si l'image est centrée.
  function cadrer(l, force) {
    if (!l || !valide(l._sujet) || !(l.swidth > 0) || !(l.sheight > 0)) return false;
    if (!force && bouge(l)) return false;
    var F = fenetre(); if (!F) return false;
    var r = rectCentre(l.swidth, l.sheight, l._sujet, F);
    l.x = r.x; l.y = r.y; l.width = r.w; l.height = r.h; l._sujetPos = [r.x, r.y, r.w, r.h];
    return true;
  }
  E.cadrerSujet = cadrer;

  // ---------- Claude repère le sujet ----------
  var CONSIGNE = 'Tu regardes une illustration de carte de jeu de société. Donne le rectangle qui contient le SUJET PRINCIPAL ENTIER (ce que l’œil regarde en premier : personnage, animal, objet, bâtiment, vaisseau, planète…), avec ce qu’il tient ou touche s’il fait partie de l’action. ' +
    'Le décor (ciel, sol, paysage, foule au loin, lueurs) n’en fait pas partie. S’il y a un petit groupe qui forme le sujet, prends le groupe entier. Coordonnées de 0 à 1000 : x de gauche à droite, y de haut en bas.';
  var SCHEMA = { type: 'object', additionalProperties: false, required: ['sujet', 'x0', 'y0', 'x1', 'y1'], properties: { sujet: { type: 'string' }, x0: { type: 'number' }, y0: { type: 'number' }, x1: { type: 'number' }, y1: { type: 'number' } } };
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
  // src : image (adresse data:) ; rend une promesse de [x0, y0, x1, y1] (0 à 1), ou null si Claude n'est pas joignable.
  function localiser(src, signal) {
    var s = sh(), key = cleClaude(); if (!s || !key) return Promise.resolve(null);
    var model = s.models[lsGet(s.lsModel)] ? lsGet(s.lsModel) : 'claude-opus-5-5';
    return chargerImage(src).then(function (im) {
      var b64 = reduite(im, 768).split(',')[1];
      return TMClaude.appeler({ key: key, model: model, maxTokens: 2000, effort: 'low', signal: signal, system: function () { return CONSIGNE; }, schema: function () { return SCHEMA; },
        content: function (avec) { return [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } }, { type: 'text', text: 'Où est le sujet principal ?' + (avec ? '' : ' Réponds uniquement en JSON conforme à ce schéma : ' + JSON.stringify(SCHEMA)) }]; } });
    }).then(function (r) {
      if (!r.res.ok) throw new Error(s.apiErrorMessage(r.res, r.data));
      var c = s.usageCost(model, r.data.usage); s.addStats(c); if (window.TMCost) TMCost.noter('cadrage', c);
      var j = s.extractJson((r.data.content || []).filter(function (x) { return x.type === 'text'; }).map(function (x) { return x.text; }).join(''));
      var b = [j.x0, j.y0, j.x1, j.y1].map(function (v) { return Math.max(0, Math.min(1, Number(v) / 1000)); });
      return valide(b) ? b : null;
    }).catch(function (e) { if (e && e.name === 'AbortError') throw e; console.warn('[TM] centrage du sujet :', e); return null; });
  }

  // ---------- Luminosité ----------
  // Monte la luminosité pas à pas tant que la part de blancs cramés reste au seuil des alertes de l'Atelier ou en dessous.
  var LUM_MAX = 40;
  function luminosite(l) {
    var F = fenetre(), A = window.TMAtelier, src = l && userImageList[l.iNum];
    if (!F || !src || !A || !A.alertes) return null;
    if (l.sx || l.sy) {   // image recadrée à l'import : seule la partie posée sur la carte compte
      var c = document.createElement('canvas'); c.width = l.swidth; c.height = l.sheight;
      c.getContext('2d').drawImage(src, l.sx, l.sy, l.swidth, l.sheight, 0, 0, l.swidth, l.sheight); src = c;
    }
    var ici = l._lum && typeof l._lum === 'object' ? l._lum : {}, clip = F.V, R = { x: l.x, y: l.y, w: l.width, h: l.height };
    function haut(v) { var r = A.alertes(src, R, clip, { direct: true, lum: { l: v, c: ici.c || 0, v: ici.v || 0 } }); return r ? r.hi : null; }
    var seuil = A.alerteSeuil, h0 = haut(0), bon = 0;
    if (h0 === null) return null;
    if (h0 <= seuil) for (var v = 2; v <= LUM_MAX; v += 2) { if (haut(v) > seuil) break; bon = v; }
    var n = { l: bon, c: ici.c || 0 }; if (ici.v) n.v = ici.v;
    if (n.l || n.c || n.v) l._lum = n; else delete l._lum;
    return bon;
  }
  window.TMFinitions = { localiser: localiser, cadrer: cadrer, luminosite: luminosite, fenetre: fenetre, rectCentre: rectCentre, reduite: reduite, chargerImage: chargerImage };
})();
