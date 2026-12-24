"use strict";
// ============================================================
// Accueil, 24 décembre 2026 (point 309) : LES ÉVÉNEMENTS de l'animation, tirés des cartes du jeu.
//  - `TMEvenements.programme(graine)` : choisit et place dans les deux minutes un peu plus de vingt événements (l'ordre change à
//    chaque visite), « Zone nucléaire » au milieu ; plus rien ne démarre à la fin (points 314 à 316). Plafonds : 3 chutes et 6 événements en même temps.
//  - `TMEvenements.dessiner(S)` : dessine l'instant S.sec. Rien n'est mémorisé d'une image à l'autre : l'image ne dépend que
//    de l'instant, du programme et des dimensions, ce qui permet de vérifier n'importe quel moment (TMAccueilAnime.apercu).
//  - `TMEvenements.foyers(S)` : ce qui pousse ou brille SUR le sol (forêts, villes, lave), donné au dessin de Mars.
// S = { sec, T, prog, rot, mars, jup, ven, sat, fond, avant } : mars, jup… = { x, y, R } ; fond = calque derrière Mars,
// avant = calque devant ; T = temps total (les lunes tournent toujours, même après la fin).
// Affichage seulement : ne touche ni aux cartes, ni aux RAW.
// ============================================================
(function () {
  var DPI = Math.PI * 2, DUREE = (window.TMAstres && TMAstres.DUREE) || 120, DERNIER = 105;
  var SOLEIL = (window.TMAstres && TMAstres.LUMIERE) || [0.75, 0.5, 0.43];
  function borne(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function doux(x) { x = borne(x); return x * x * (3 - 2 * x); }
  // Apparition au début, disparition à la fin d'un événement de durée d.
  function voile(t, d, entree, sortie) { return doux(t / (entree || 0.8)) * doux((d - t) / (sortie || 1.2)); }
  function hasard(graine) { var s = (graine * 2654435761 + 12345) >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function rgba(c, a) { return 'rgba(' + c + ',' + (a < 0.001 ? 0 : a > 1 ? 1 : a).toFixed(3) + ')'; }

  // ---------- Petits outils de dessin ----------
  function lueur(g, x, y, r, arrets) { if (!(r > 0)) return; var q = g.createRadialGradient(x, y, 0, x, y, r); arrets.forEach(function (a) { q.addColorStop(a[0], a[1]); }); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, DPI); g.fill(); }
  function point(g, x, y, r, c, a) { lueur(g, x, y, r * 3.4, [[0, rgba(c, a * 0.75)], [1, rgba(c, 0)]]); g.fillStyle = rgba('255,255,255', a); g.beginPath(); g.arc(x, y, r, 0, DPI); g.fill(); }
  // Un petit vaisseau vu de loin : coque claire, moteur et traînée derrière lui.
  function vaisseau(g, x, y, ang, r, c, a, traine) {
    var dx = Math.cos(ang), dy = Math.sin(ang), L = r * (traine || 9), q = g.createLinearGradient(x, y, x - dx * L, y - dy * L);
    q.addColorStop(0, rgba(c, a * 0.9)); q.addColorStop(1, rgba(c, 0));
    g.strokeStyle = q; g.lineWidth = r * 0.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - dx * r, y - dy * r); g.lineTo(x - dx * L, y - dy * L); g.stroke();
    lueur(g, x - dx * r, y - dy * r, r * 1.8, [[0, rgba(c, a)], [1, rgba(c, 0)]]);
    g.fillStyle = rgba('232,236,244', a); g.beginPath(); g.moveTo(x + dx * r * 1.7, y + dy * r * 1.7); g.lineTo(x - dx * r - dy * r * 0.7, y - dy * r + dx * r * 0.7); g.lineTo(x - dx * r + dy * r * 0.7, y - dy * r - dx * r * 0.7); g.fill();
  }
  // Point d'une courbe douce entre deux lieux, et sa direction.
  function courbe(a, b, p, creux) {
    var mx = (a.x + b.x) / 2 - (b.y - a.y) * creux, my = (a.y + b.y) / 2 + (b.x - a.x) * creux, i = 1 - p;
    return { x: i * i * a.x + 2 * i * p * mx + p * p * b.x, y: i * i * a.y + 2 * i * p * my + p * p * b.y, ang: Math.atan2(2 * i * (my - a.y) + 2 * p * (b.y - my), 2 * i * (mx - a.x) + 2 * p * (b.x - mx)) };
  }
  // Un lieu du sol de Mars (il tourne avec elle) : position à l'écran et profondeur z (< 0 = face cachée).
  function lieu(S, lat, lon) { var l = lon - S.rot * DPI, c = Math.cos(lat), nx = Math.sin(l) * c, ny = Math.sin(lat), z = Math.cos(l) * c; return { x: S.mars.x + nx * S.mars.R, y: S.mars.y - ny * S.mars.R, nx: nx, ny: ny, z: z }; }
  // Dessine à plat sur la sphère (écrasé vers le bord du disque).
  function aPlat(g, L, f) { g.save(); g.translate(L.x, L.y); g.rotate(Math.atan2(-L.ny, L.nx)); g.scale(Math.max(0.28, L.z), 1); f(); g.restore(); }

  // ---------- Lunes ----------
  // Tailles et distances de cinéma, mais dans le bon ordre : Io, Europe, Ganymède (la plus grosse), Callisto.
  var LUNES = [
    { nom: 'Io', a: 1.42, r: 0.080, tour: 26, ph: 0.6, c: ['255,232,150', '214,164,70', '70,44,14'] },
    { nom: 'Europe', a: 1.82, r: 0.070, tour: 42, ph: 2.6, c: ['255,250,238', '206,186,160', '62,52,44'] },
    { nom: 'Ganymède', a: 2.35, r: 0.112, tour: 68, ph: 5.7, c: ['222,210,194', '142,124,106', '40,34,30'] },
    { nom: 'Callisto', a: 3.0, r: 0.100, tour: 104, ph: 3.6, c: ['176,168,160', '92,84,78', '24,22,22'] }
  ];
  function lune(S, i) { var L = LUNES[i], a = L.ph + S.T / L.tour * DPI, x = Math.cos(a) * L.a * S.jup.R, y = Math.sin(a) * L.a * 0.13 * S.jup.R; return { x: S.jup.x + x * 0.985 + y * 0.17, y: S.jup.y - x * 0.17 + y, R: L.r * S.jup.R, devant: Math.sin(a) > 0, cachee: Math.sin(a) <= 0 && Math.hypot(x, y) < S.jup.R * 0.99 }; }
  function bille(g, x, y, r, c) {
    var q = g.createRadialGradient(x + r * 0.42, y - r * 0.36, r * 0.08, x + r * 0.1, y - r * 0.08, r * 1.12);
    q.addColorStop(0, rgba(c[0], 1)); q.addColorStop(0.5, rgba(c[1], 1)); q.addColorStop(1, rgba(c[2], 1));
    g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, DPI); g.fill();
  }
  // Phobos et Déimos : deux petits cailloux irréguliers, pas des billes.
  var FORMES = [[1, 0.93, 0.78, 0.84, 0.97, 0.90, 0.72, 0.80, 0.95, 0.88, 0.74, 0.86], [0.96, 0.82, 0.74, 0.9, 0.98, 0.78, 0.7, 0.88, 0.94, 0.8, 0.76, 0.9]];
  function caillou(g, x, y, r, forme, ang, c, ombre) {
    var n = forme.length, i, P = [];
    for (i = 0; i < n; i++) { var b = ang + i / n * DPI, k = r * forme[i]; P.push([Math.cos(b) * k * 1.18, Math.sin(b) * k * 0.9]); }
    g.save(); g.translate(x, y); g.beginPath();
    for (i = 0; i <= n; i++) { var p = P[i % n], s = P[(i + 1) % n], mx = (p[0] + s[0]) / 2, my = (p[1] + s[1]) / 2; if (i) g.quadraticCurveTo(p[0], p[1], mx, my); else g.moveTo(mx, my); }
    g.closePath();
    var q = g.createRadialGradient(r * 0.5, -r * 0.45, r * 0.1, r * 0.1, -r * 0.05, r * 1.35); q.addColorStop(0, rgba(c[0], 1)); q.addColorStop(0.5, rgba(c[1], 1)); q.addColorStop(1, rgba(c[2], 1));
    g.fillStyle = q; g.fill(); g.clip();
    [[0.25, -0.2, 0.3], [-0.35, 0.15, 0.24], [0.1, 0.42, 0.18], [-0.1, -0.5, 0.16], [0.62, 0.2, 0.15]].forEach(function (k) {
      var kx = (k[0] * Math.cos(ang) - k[1] * Math.sin(ang)) * r, ky = (k[0] * Math.sin(ang) + k[1] * Math.cos(ang)) * r;
      g.fillStyle = rgba(c[2], 0.5); g.beginPath(); g.arc(kx, ky, k[2] * r, 0, DPI); g.fill();
      g.strokeStyle = rgba(c[0], 0.4); g.lineWidth = Math.max(0.5, r * 0.05); g.beginPath(); g.arc(kx, ky, k[2] * r, 1.2, 3.6); g.stroke();
    });
    if (ombre) { g.fillStyle = 'rgba(0,0,0,' + ombre + ')'; g.fillRect(-r * 2, -r * 2, r * 4, r * 4); }
    g.restore();
  }
  function orbite(S, a, tour, ph, plat, inc) { var an = ph + S.T / tour * DPI, x = Math.cos(an) * a * S.mars.R, y = Math.sin(an) * a * plat * S.mars.R; return { x: S.mars.x + x * Math.cos(inc) - y * Math.sin(inc), y: S.mars.y + x * Math.sin(inc) + y * Math.cos(inc), devant: Math.sin(an) > 0, ang: an }; }
  function phobos(S) { var o = orbite(S, 1.24, 34, 3.9, 0.30, -0.3); o.R = S.mars.R * 0.075; return o; }
  function deimos(S) { var o = orbite(S, 1.42, 88, 5.2, 0.22, 0.24); o.R = S.mars.R * 0.050; return o; }
  function dessinerPhobos(S) {
    var o = phobos(S), g = o.devant ? S.avant : S.fond, base = 1;
    caillou(g, o.x, o.y, o.R, FORMES[0], 0.4 + S.T * 0.02, ['206,184,166', '130,108,94', '34,27,25'], 0);
    // « Refuge spatial de Phobos » : une base éclairée, avec son feu qui clignote.
    [[-0.34, 0.12], [-0.12, 0.26], [0.1, 0.18], [-0.5, -0.06], [-0.2, 0.0]].forEach(function (p, i) { point(g, o.x + p[0] * o.R, o.y + p[1] * o.R, Math.max(0.7, o.R * 0.055), i % 2 ? '255,196,110' : '150,214,255', base * 0.95); });
    var cl = Math.max(0, Math.sin(S.T * 3.2)); point(g, o.x - 0.12 * o.R, o.y - 0.72 * o.R, Math.max(0.7, o.R * 0.05), '255,90,70', base * cl);
  }
  function dessinerDeimos(S) {
    var e = S.prog.filter(function (x) { return x.nom === 'Destruction de Déimos'; })[0], t = e ? S.sec - e.t0 : -1;
    if (t >= 0) return;   // la suite est dessinée par l'événement
    var o = deimos(S), g = o.devant ? S.avant : S.fond;
    caillou(g, o.x, o.y, o.R, FORMES[1], 1 + S.T * 0.03, ['226,210,190', '150,134,118', '42,36,32'], 0);
  }
  function dessinerJoviens(S) {
    LUNES.forEach(function (L, i) { var m = lune(S, i); if (!m.cachee) bille(S.fond, m.x, m.y, m.R, L.c); });
  }
  function dessinerSaturne(S) {
    var g = S.fond, s = S.sat; if (!s || !(s.R > 0)) return;
    function anneau(de, a) { g.save(); g.translate(s.x, s.y); g.rotate(-0.38); g.scale(1, 0.3); [[2.15, 0.34, '214,190,146'], [1.68, 0.36, '236,214,170']].forEach(function (k) { g.strokeStyle = rgba(k[2], 0.85); g.lineWidth = s.R * k[1]; g.beginPath(); g.arc(0, 0, s.R * k[0], de, a); g.stroke(); }); g.restore(); }
    anneau(Math.PI, DPI); bille(g, s.x, s.y, s.R, ['255,238,196', '216,180,120', '64,46,24']); anneau(0, Math.PI);
    var t = titan(S); bille(g, t.x, t.y, t.R, ['255,214,140', '204,140,62', '56,34,14']);
  }
  function titan(S) { var a = 2.4 + S.T / 90 * DPI; return { x: S.sat.x + Math.cos(a) * S.sat.R * 3.5, y: S.sat.y + Math.sin(a) * S.sat.R * 1.1 - Math.cos(a) * S.sat.R * 1.3, R: S.sat.R * 0.24 }; }

  // ---------- Chutes sur Mars ----------
  // Teintes : roche = le corps ; feu = sa traînée ; choc = l'éclair et l'onde ; nuage = ce qu'il soulève ; braise = la trace au sol.
  var TEINTES = {
    roche: { roche: '92,72,60', feu: ['255,214,150', '255,132,48'], choc: '255,206,120', nuage: '214,150,104', braise: '255,120,30' },
    comete: { roche: '214,236,248', feu: ['236,250,255', '120,196,255'], choc: '214,240,255', nuage: '226,238,244', braise: '120,200,255' },
    glace: { roche: '190,222,240', feu: ['230,248,255', '84,170,240'], choc: '190,232,255', nuage: '206,232,246', braise: '50,130,220' },
    azote: { roche: '150,120,170', feu: ['240,214,255', '170,104,240'], choc: '226,196,255', nuage: '196,170,220', braise: '170,110,230' }
  };
  function choc(S, L, u, s, vie, T, eclats) {
    var g = S.avant, x = L.x, y = L.y; if (L.z < 0.05) return;
    aPlat(g, L, function () {
      var cr = Math.max(0, 1 - s / vie) * Math.min(1, s * 3);
      lueur(g, 0, 0, u * 0.75, [[0, rgba('24,10,6', 0.85 * cr)], [0.6, rgba('50,20,10', 0.55 * cr)], [1, 'rgba(50,20,10,0)']]);
      var br = Math.max(0, 1 - s / 4); lueur(g, 0, 0, u * 0.6, [[0, rgba(T.braise, 0.9 * br)], [1, rgba(T.braise, 0)]]);
      var po = Math.min(1, s * 2) * Math.max(0, 1 - s / 3.4); lueur(g, 0, 0, u * (0.9 + 1.3 * Math.sqrt(s)), [[0, rgba(T.nuage, 0.7 * po)], [0.6, rgba(T.nuage, 0.42 * po)], [1, rgba(T.nuage, 0)]]);
      if (s < 1.1) { var o = s / 1.1; g.strokeStyle = rgba(T.feu[0], 0.7 * (1 - o)); g.lineWidth = Math.max(0.8, u * 0.12 * (1 - o)); g.beginPath(); g.arc(0, 0, u * (0.3 + 2.1 * Math.sqrt(o)), 0, DPI); g.stroke(); }
    });
    if (s < 1) eclats.forEach(function (e) { var d = u * 2.3 * e.v * Math.sqrt(s), a = 1 - s; g.fillStyle = rgba(T.feu[0], a); g.beginPath(); g.arc(x + Math.cos(e.a) * d, y + Math.sin(e.a) * d * 0.8 - u * 1.2 * e.v * s * (1 - s) * 2, Math.max(0.6, u * 0.07 * a), 0, DPI); g.fill(); });
    if (s < 0.9) { var c = Math.pow(1 - s / 0.9, 1.6); lueur(g, x, y, u * (1.1 + 1.6 * Math.min(1, s * 7)), [[0, rgba('255,252,236', c)], [0.3, rgba(T.choc, 0.85 * c)], [1, rgba(T.choc, 0)]]); }
  }
  function chute(teinte, taille, queue) {
    return function (S, e, t) {
      var g = S.avant, T = TEINTES[teinte], L = lieu(S, e.lat, e.lon), R = S.mars.R, k = taille * e.k, u = R * 0.052 * k;
      if (t >= VOL) { choc(S, L, u, t - VOL, e.duree - VOL, T, e.eclats); return; }
      // Le vol : il vient de vers nous (il rapetisse), de plus en plus vite.
      var p = t / VOL, f = 1 - Math.pow(p, 1.7), dx = Math.cos(e.ang), dy = Math.sin(e.ang), ax = L.x + dx * R * 2.1 * f, ay = L.y + dy * R * 2.1 * f, r = (1.8 + 4.2 * f) * k * R / 300, q = Math.min(1, p * 5), tr = (50 + 110 * p) * queue * R / 260;
      var gr = g.createLinearGradient(ax, ay, ax + dx * tr, ay + dy * tr); gr.addColorStop(0, rgba(T.feu[0], 0.95 * q)); gr.addColorStop(0.3, rgba(T.feu[1], 0.55 * q)); gr.addColorStop(1, rgba(T.feu[1], 0));
      g.fillStyle = gr; g.beginPath(); g.moveTo(ax - dy * r, ay + dx * r); g.lineTo(ax + dx * tr - dy * r * (queue - 1), ay + dy * tr + dx * r * (queue - 1)); g.lineTo(ax + dx * tr + dy * r * (queue - 1), ay + dy * tr - dx * r * (queue - 1)); g.lineTo(ax + dy * r, ay - dx * r); g.fill();
      lueur(g, ax, ay, r * 3.2, [[0, rgba(T.feu[0], 0.8 * q)], [1, rgba(T.feu[1], 0)]]);
      g.fillStyle = rgba(T.roche, q); g.beginPath();
      for (var i = 0; i < 8; i++) { var b = i / 8 * DPI + t * 3.8, rr = r * (0.82 + 0.3 * ((i * 37) % 10) / 10); g[i ? 'lineTo' : 'moveTo'](ax + Math.cos(b) * rr, ay + Math.sin(b) * rr); }
      g.fill();
    };
  }
  var VOL = 1.5, CHUTE_DEIMOS = 4.2;
  function chuteDeimos(S, e, t) {
    var g = S.avant, L = lieu(S, e.lat, e.lon), T = TEINTES.roche, u = S.mars.R * 0.125;
    if (t >= CHUTE_DEIMOS) { choc(S, L, u, t - CHUTE_DEIMOS, e.duree - CHUTE_DEIMOS, T, e.eclats); return; }
    // Il quitte son orbite, descend en spirale vers le point visé, puis s'embrase.
    var o = deimos(S), p = t / CHUTE_DEIMOS, q = Math.pow(p, 2.2), a = { x: o.x, y: o.y }, pos = courbe(a, L, q, 0.35), feu = doux((p - 0.55) / 0.4);
    if (feu > 0) {
      var tr = S.mars.R * 0.5 * feu, dx = -Math.cos(pos.ang), dy = -Math.sin(pos.ang), r = o.R * 0.9, gr = g.createLinearGradient(pos.x, pos.y, pos.x + dx * tr, pos.y + dy * tr);
      gr.addColorStop(0, rgba('255,220,160', 0.9 * feu)); gr.addColorStop(0.35, rgba('255,120,40', 0.5 * feu)); gr.addColorStop(1, 'rgba(255,70,20,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(pos.x - dy * r, pos.y + dx * r); g.lineTo(pos.x + dx * tr, pos.y + dy * tr); g.lineTo(pos.x + dy * r, pos.y - dx * r); g.fill();
      lueur(g, pos.x, pos.y, o.R * 3, [[0, rgba('255,170,90', 0.7 * feu)], [1, 'rgba(255,110,30,0)']]);
    }
    caillou(o.devant || p > 0.3 ? g : S.fond, pos.x, pos.y, o.R * (1 - 0.35 * q), FORMES[1], 1 + S.T * 0.03 + p * p * 4, ['236,214,190', '156,134,116', '46,36,30'], 0);
  }

  // ---------- Autour de Mars ----------
  function convoi(S, e, t) {   // Grand convoi : une file de vaisseaux entre dans l'atmosphère
    var L = lieu(S, e.lat, e.lon), R = S.mars.R, d = { x: L.x + Math.cos(e.ang) * R * 2.3, y: L.y + Math.sin(e.ang) * R * 2.3 };
    for (var i = 0; i < 7; i++) {
      var p = (t - i * 0.42) / 3.6; if (p <= 0 || p >= 1) continue;
      var q = 1 - Math.pow(1 - p, 1.8), c = courbe(d, L, q, 0.16), r = R / 300 * (5.4 - 3.6 * q); vaisseau(S.avant, c.x + ((i * 53) % 17 - 8) * R / 300 * (1 - q), c.y + ((i * 31) % 13 - 6) * R / 300 * (1 - q), c.ang, r, '120,200,255', Math.min(1, p * 6) * Math.min(1, (1 - p) * 8), 11);
    }
  }
  function miroir(S, e, t) {   // Miroir spatial géant / Soletta : les miroirs se déploient et renvoient un faisceau
    var g = S.avant, R = S.mars.R, a = voile(t, e.duree, 1.2, 1.4), x = S.mars.x + R * 0.98, y = S.mars.y - R * 0.86, L = lieu(S, e.lat, e.lon), ouv = doux(t / 1.8), f = doux((t - 1.6) / 1.2) * a, h = R * 0.052;
    if (f > 0) {
      var w = R * 0.16, dx = L.x - x, dy = L.y - y, n = Math.hypot(dx, dy), px = -dy / n, py = dx / n;
      g.save(); g.globalCompositeOperation = 'lighter';
      // Trois cônes l'un dans l'autre, qui s'effacent avant le sol : pas de bord net.
      [1, 0.84, 0.68, 0.52, 0.36].forEach(function (k) {
        var q = g.createLinearGradient(x, y, L.x, L.y); q.addColorStop(0, rgba('255,236,180', 0.10 * f)); q.addColorStop(0.7, rgba('255,220,140', 0.055 * f)); q.addColorStop(1, 'rgba(255,214,130,0)');
        g.fillStyle = q; g.beginPath(); g.moveTo(x + px * h * 2.6 * k, y + py * h * 2.6 * k); g.lineTo(L.x + px * w * k, L.y + py * w * k); g.lineTo(L.x - px * w * k, L.y - py * w * k); g.lineTo(x - px * h * 2.6 * k, y - py * h * 2.6 * k); g.fill();
      });
      aPlat(g, L, function () { lueur(g, 0, 0, w * 1.5, [[0, rgba('255,226,150', 0.62 * f)], [0.6, rgba('255,176,90', 0.32 * f)], [1, 'rgba(255,150,60,0)']]); });
      g.restore();
    }
    g.save(); g.translate(x, y); g.rotate(-0.72); g.scale(0.62, 1);
    for (var i = 0; i < 19; i++) {
      var an = i === 0 ? 0 : i < 7 ? (i - 1) / 6 * DPI : (i - 7) / 12 * DPI, ra = i === 0 ? 0 : i < 7 ? 1.78 : (i % 2 ? 3.56 : 3.08), k = doux(ouv * 2.2 - ra * 0.3); if (k <= 0) continue;
      var hx = Math.cos(an) * ra * h * k, hy = Math.sin(an) * ra * h * k, ec = 0.55 + 0.45 * Math.sin(S.T * 1.4 + i * 1.7);
      g.beginPath(); for (var j = 0; j < 6; j++) { var b = j / 6 * DPI + Math.PI / 6; g[j ? 'lineTo' : 'moveTo'](hx + Math.cos(b) * h * k * 0.96, hy + Math.sin(b) * h * k * 0.96); } g.closePath();
      g.fillStyle = 'rgba(' + Math.round(190 + 60 * ec) + ',' + Math.round(180 + 60 * ec) + ',' + Math.round(150 + 50 * ec) + ',' + (0.92 * a).toFixed(3) + ')'; g.fill(); g.strokeStyle = rgba('96,74,40', 0.8 * a); g.lineWidth = Math.max(0.6, h * 0.08); g.stroke();
    }
    g.restore();
  }
  function champ(S, e, t) {   // Générateur de champ magnétique : lignes de champ et halo
    var g = S.avant, R = S.mars.R, a = voile(t, e.duree, 1.6, 1.8), ouv = doux(t / 2.6); g.save(); g.translate(S.mars.x, S.mars.y); g.rotate(0.22);
    var q = g.createRadialGradient(0, 0, R * 0.98, 0, 0, R * 1.3); q.addColorStop(0, rgba('110,190,255', 0.30 * a)); q.addColorStop(1, 'rgba(90,150,255,0)');
    g.fillStyle = q; g.beginPath(); g.arc(0, 0, R * 1.3, 0, DPI); g.arc(0, 0, R * 0.985, 0, DPI, true); g.fill();
    [1.18, 1.32, 1.48].forEach(function (L, i) {
      var l = 1 + (L - 1) * ouv, th0 = Math.asin(Math.sqrt(1 / l));
      [-1, 1].forEach(function (cote) {
        g.beginPath(); for (var k = 0; k <= 40; k++) { var th = th0 + (Math.PI - 2 * th0) * k / 40, r = l * Math.sin(th) * Math.sin(th) * R, x = cote * Math.sin(th) * r, y = -Math.cos(th) * r; g[k ? 'lineTo' : 'moveTo'](x, y); }
        g.setLineDash([]); g.strokeStyle = rgba('130,200,255', (0.30 - i * 0.05) * a); g.lineWidth = Math.max(1, R * 0.007); g.stroke();
        g.setLineDash([R * 0.06, R * 0.2]); g.lineDashOffset = -S.T * R * 0.22; g.strokeStyle = rgba('224,244,255', (0.8 - i * 0.15) * a); g.lineWidth = Math.max(1, R * 0.009); g.stroke();
      });
    });
    g.setLineDash([]); g.restore();
  }
  function ascenseur(S, e, t) {   // Ascenseur spatial : un câble planté dans le sol, qui tourne avec Mars, et ses cabines
    var g = S.avant, a = voile(t, e.duree, 0.6, 1.6), L = lieu(S, e.lat, e.lon), h = 0.62 * doux(t / 3); if (L.z < 0.02) return;
    function p(k) { return { x: S.mars.x + L.nx * S.mars.R * (1 + k), y: S.mars.y - L.ny * S.mars.R * (1 + k) }; }
    var b = p(h), u = S.mars.R / 300; g.strokeStyle = rgba('214,232,250', 0.85 * a); g.lineWidth = Math.max(1, 1.5 * u); g.beginPath(); g.moveTo(L.x, L.y); g.lineTo(b.x, b.y); g.stroke();
    point(g, L.x, L.y, 2.2 * u, '255,206,130', a); point(g, b.x, b.y, 3.6 * u, '150,214,255', a);
    g.strokeStyle = rgba('190,214,240', 0.9 * a); g.lineWidth = 1.4 * u; g.beginPath(); g.ellipse(b.x, b.y, 9 * u, 4 * u, -0.3, 0, DPI); g.stroke();
    for (var i = 0; i < 3; i++) { var q = (S.T / 7 + i / 3) % 1, c = p(h * (i % 2 ? q : 1 - q)); point(g, c.x, c.y, 1.7 * u, '255,226,160', a * Math.sin(q * Math.PI)); }
  }
  function satellites(S, e, t) {   // Satellites, Observatoire de Lagrange : ils restent pour toujours
    var u = S.mars.R / 300;
    [[1.10, 13, 0.0, 0.34, 0.5], [1.16, 17, 2.2, 0.26, -0.6], [1.13, 15, 4.1, 0.5, 0.1], [1.2, 21, 1.1, 0.18, 0.9], [1.18, 19, 5.3, 0.4, -0.25]].forEach(function (k, i) {
      var a = doux((t - i * 0.5) / 0.8); if (a <= 0) return;
      var o = orbite(S, k[0], k[1], k[2], k[3], k[4]), g = o.devant ? S.avant : S.fond, ec = Math.pow(Math.max(0, Math.sin(S.T * 1.3 + i * 2)), 12);
      g.save(); g.translate(o.x, o.y); g.rotate(k[4] + 0.5); g.fillStyle = rgba('96,140,214', a); g.fillRect(-8 * u, -1.7 * u, 5.4 * u, 3.4 * u); g.fillRect(2.6 * u, -1.7 * u, 5.4 * u, 3.4 * u); g.fillStyle = rgba('238,232,214', a); g.fillRect(-2 * u, -2.2 * u, 4 * u, 4.4 * u); g.restore();
      if (ec > 0.02) lueur(g, o.x, o.y, 12 * u * ec, [[0, rgba('255,255,255', ec * a)], [1, 'rgba(200,220,255,0)']]);
    });
  }
  // Zone nucléaire (point 314) : éclair, onde de choc, boule de feu qui monte, champignon qui s'étale, puis une zone qui luit encore.
  function bouffee(g, x, y, r, clair, sombre, a) { var q = g.createRadialGradient(x + r * 0.34, y - r * 0.36, r * 0.05, x, y, r); q.addColorStop(0, rgba(clair, a)); q.addColorStop(0.55, rgba(sombre, a * 0.92)); q.addColorStop(1, rgba(sombre, 0)); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, DPI); g.fill(); }
  function teinte(a, b, k) { return a.map(function (v, i) { return Math.round(v + (b[i] - v) * k); }).join(','); }
  function nucleaire(S, e, s) {
    var g = S.avant, L = lieu(S, e.lat, e.lon), u = S.mars.R * 0.085, i; if (L.z < 0.05) return;
    var froid = 1 - Math.exp(-s * 0.42), a = Math.min(1, s * 5) * (1 - doux((s - 8.5) / 5)), h = u * 3.5 * (1 - Math.exp(-s * 0.55)), etale = 1 - Math.exp(-s * 0.4);
    aPlat(g, L, function () {
      var z = doux(s / 2) * (1 - doux((s - e.duree + 4) / 4)); lueur(g, 0, 0, u * 1.7, [[0, rgba('30,18,12', 0.85 * z)], [0.45, rgba('200,226,70', 0.42 * z)], [1, 'rgba(120,160,40,0)']]);
      [0, 0.5].forEach(function (r) { var o = (s - r) / 2.6; if (o <= 0 || o >= 1) return; g.strokeStyle = rgba('255,246,220', 0.85 * (1 - o)); g.lineWidth = u * 0.2 * (1 - o) + 0.6; g.beginPath(); g.arc(0, 0, u * 5.2 * Math.sqrt(o), 0, DPI); g.stroke(); });
      var po = Math.min(1, s * 1.5) * (1 - doux((s - 5) / 5)); lueur(g, 0, 0, u * (1.2 + 1.5 * etale), [[0, rgba('216,150,104', 0.75 * po)], [0.6, rgba('196,128,86', 0.45 * po)], [1, 'rgba(190,120,80,0)']]);
    });
    if (a > 0) {
      var clair = teinte([255, 244, 200], [226, 200, 178], froid), sombre = teinte([255, 132, 40], [118, 84, 70], froid), feu = Math.exp(-s * 0.3);
      // Le champignon se dresse à la verticale du sol, donc penché comme la surface à cet endroit.
      g.save(); g.translate(L.x, L.y); g.rotate(Math.atan2(L.nx, L.ny + 0.35));
      for (i = 0; i < 11; i++) { var k = i / 10, pied = Math.pow(1 - k, 3); bouffee(g, Math.sin(i * 2.4 + s * 0.6) * u * 0.07, -h * k, u * (0.33 + 0.42 * pied + 0.08 * k) * Math.min(1, 0.4 + s), clair, sombre, 0.8 * a); }
      var rr = u * (0.35 + 1.0 * etale), rb = u * (0.5 + 0.28 * etale), rang = [];
      for (i = 0; i < 14; i++) { var b = i / 14 * DPI + s * 0.12; rang.push([Math.cos(b) * rr, -h + Math.sin(b) * rr * 0.3, rb * (0.86 + 0.14 * Math.sin(i * 5.1)), Math.sin(b)]); }
      rang.sort(function (p, q) { return p[3] - q[3]; }); rang.forEach(function (p) { bouffee(g, p[0], p[1], p[2], clair, sombre, 0.86 * a); });
      for (i = 0; i < 8; i++) { var c = i / 8 * DPI + 0.4 + s * 0.1, q = i === 7 ? 0 : 0.56; bouffee(g, Math.cos(c) * rr * q, -h - rb * 0.62 + Math.sin(c) * rr * q * 0.3, rb * 0.98, clair, sombre, 0.86 * a); }
      // Le feu au cœur, sous le chapeau.
      g.globalCompositeOperation = 'lighter'; lueur(g, 0, -h + rb * 0.35, rr * 1.15, [[0, rgba('255,170,70', 0.75 * feu * a)], [1, 'rgba(255,90,20,0)']]); lueur(g, 0, -h * 0.4, u * 0.7, [[0, rgba('255,150,60', 0.5 * feu * a)], [1, 'rgba(255,90,20,0)']]);
      g.restore();
    }
    var ec = Math.max(Math.pow(borne(1 - s / 0.35), 2), 0.95 * Math.pow(borne(1 - Math.abs(s - 0.7) / 0.65), 2)); if (ec > 0) lueur(g, L.x, L.y, u * 8 * (0.5 + ec * 0.5), [[0, rgba('255,255,244', ec)], [0.22, rgba('255,240,180', 0.75 * ec)], [1, 'rgba(255,200,90,0)']]);
  }
  function chantier(S, e, t) {   // Capitale, Cité de la coupole : une navette se pose, la coupole s'allume (les lumières du sol suivent)
    var g = S.avant, L = lieu(S, e.lat, e.lon), u = S.mars.R / 300, a = doux((t - 1.6) / 1.2); if (L.z < 0.12) return;
    if (t < 2) { var p = t / 2, c = courbe({ x: L.x + Math.cos(e.ang) * S.mars.R * 0.7, y: L.y + Math.sin(e.ang) * S.mars.R * 0.7 }, L, 1 - Math.pow(1 - p, 2), 0.2); vaisseau(g, c.x, c.y, c.ang, u * (3.6 - 1.8 * p), '255,190,110', Math.min(1, p * 5) * Math.min(1, (1 - p) * 5), 8); }
    if (a <= 0) return;
    var r = 11 * u * (0.8 + 0.2 * L.z);
    aPlat(g, L, function () {
      lueur(g, 0, 0, r * 2.4, [[0, rgba('255,208,130', 0.5 * a)], [1, 'rgba(255,170,80,0)']]);
      g.fillStyle = rgba('150,214,255', 0.22 * a); g.beginPath(); g.arc(0, 0, r, 0, DPI); g.fill(); g.strokeStyle = rgba('210,238,255', 0.75 * a); g.lineWidth = Math.max(0.7, u); g.stroke();
      for (var i = 0; i < 11; i++) { var b = i * 2.4, k = r * 0.8 * Math.sqrt((i + 0.5) / 11); g.fillStyle = rgba(i % 3 ? '255,224,150' : '255,255,255', a * (0.75 + 0.25 * Math.sin(S.T * 2 + i))); g.beginPath(); g.arc(Math.cos(b) * k, Math.sin(b) * k, Math.max(0.6, u * 0.95), 0, DPI); g.fill(); }
    });
  }
  function pousse(S, e, t) {   // Lichen, Arbres : une onde verte très légère au départ (la forêt elle-même est peinte sur Mars)
    var L = lieu(S, e.lat, e.lon), s = t / 2.4; if (s > 1 || L.z < 0.05) return; var g = S.avant;
    aPlat(g, L, function () { g.strokeStyle = rgba('150,230,120', 0.6 * (1 - s)); g.lineWidth = Math.max(0.8, S.mars.R * 0.008 * (1 - s)); g.beginPath(); g.arc(0, 0, S.mars.R * 0.16 * Math.sqrt(s), 0, DPI); g.stroke(); });
  }
  function rien() {}

  // ---------- Vénus ----------
  function habitats(S, e, t) {   // Habitats flottants : des plateformes éclairées qui dérivent au-dessus des nuages
    var g = S.avant, V = S.ven, a = voile(t, e.duree, 1.4, 1.4), u = V.R / 70;
    [[-0.32, 0.22, 1], [0.12, -0.06, 1.25], [0.36, 0.36, 0.85], [-0.12, -0.42, 0.8]].forEach(function (k, i) {
      var x = V.x + (k[0] + 0.02 * t - 0.08) * V.R, y = V.y + k[1] * V.R + Math.sin(S.T * 0.9 + i * 2) * 1.6 * u, r = 7.5 * u * k[2] * doux((t - i * 0.4) / 1.2); if (r <= 0) return;
      g.fillStyle = rgba('70,40,14', 0.3 * a); g.beginPath(); g.ellipse(x - r * 0.3, y + r * 0.95, r * 1.05, r * 0.26, 0, 0, DPI); g.fill();
      g.fillStyle = rgba('206,236,255', 0.75 * a); g.beginPath(); g.arc(x, y, r * 0.72, Math.PI, DPI); g.fill(); g.fillStyle = rgba('78,84,98', a); g.beginPath(); g.ellipse(x, y, r, r * 0.3, 0, 0, DPI); g.fill();
      for (var j = 0; j < 4; j++) { g.fillStyle = rgba('255,214,120', a); g.fillRect(x + (j - 1.7) * r * 0.46, y - r * 0.07, Math.max(0.8, r * 0.16), Math.max(0.8, r * 0.16)); }
    });
  }
  function ecopage(S, e, t) {   // Écopage atmosphérique : des vaisseaux frôlent les nuages et en arrachent une traînée
    var g = S.avant, V = S.ven;
    for (var i = 0; i < 3; i++) {
      var p = (t - i * 1.1) / 4; if (p <= 0 || p >= 1) continue;
      var b = -0.35 + p * 3.0 + Math.PI, r = V.R * (1.02 + 1.5 * Math.pow(Math.abs(p - 0.5) * 2, 2.4)), x = V.x + Math.cos(b) * r, y = V.y + Math.sin(b) * r, a = Math.sin(p * Math.PI), pr = 1 - Math.min(1, Math.abs(p - 0.5) * 3.4);
      for (var k = 1; k < 9 && pr > 0; k++) { var c = b - k * 0.07; lueur(g, V.x + Math.cos(c) * V.R * (1.02 + k * 0.004), V.y + Math.sin(c) * V.R * (1.02 + k * 0.004), V.R * 0.07 * (1 + k * 0.13), [[0, rgba('255,222,150', 0.42 * pr * (1 - k / 9))], [1, 'rgba(255,200,110,0)']]); }
      var b2 = b + 0.03, r2 = V.R * (1.02 + 1.5 * Math.pow(Math.abs(p + 0.01 - 0.5) * 2, 2.4)); vaisseau(g, x, y, Math.atan2(V.y + Math.sin(b2) * r2 - y, V.x + Math.cos(b2) * r2 - x), V.R / 70 * 3, '255,190,110', a, 9);
    }
  }
  function reflecteurs(S, e, t) {   // Réflecteurs orbitaux : un anneau de panneaux qui scintillent autour de Vénus
    var V = S.ven, a = voile(t, e.duree, 1.2, 1.4), u = V.R / 70;
    for (var i = 0; i < 14; i++) {
      var b = i / 14 * DPI + S.T * 0.22, dev = Math.sin(b) > 0, x = Math.cos(b) * V.R * 1.42, y = Math.sin(b) * V.R * 0.36; if (!dev && Math.hypot(x, y) < V.R) continue;
      var k = doux(t * 1.4 - i * 0.12) * a, X = V.x + x * 0.94 + y * 0.34, Y = V.y - x * 0.34 + y * 0.94, ec = Math.pow(Math.max(0, Math.sin(b * 2 + S.T)), 6), g = S.avant;
      g.save(); g.translate(X, Y); g.rotate(-0.34); g.fillStyle = rgba('214,226,244', 0.9 * k); g.fillRect(-4.4 * u, -1.7 * u, 8.8 * u, 3.4 * u); g.strokeStyle = rgba('90,110,150', 0.8 * k); g.lineWidth = 0.6 * u; g.strokeRect(-4.4 * u, -1.7 * u, 8.8 * u, 3.4 * u); g.restore();
      if (ec > 0.03) lueur(g, X, Y, 13 * u * ec, [[0, rgba('255,250,226', ec * k)], [1, 'rgba(255,236,180,0)']]);
    }
  }
  function oiseaux(S, e, t) {   // Oiseaux stratosphériques : un vol en V au-dessus des nuages
    var g = S.avant, V = S.ven, p = t / e.duree, a = voile(t, e.duree, 0.8, 0.8), u = V.R / 70, x0 = V.x + (-1.25 + 2.5 * p) * V.R, y0 = V.y + (0.34 - 0.62 * p + 0.06 * Math.sin(t * 1.1)) * V.R;
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    for (var i = 0; i < 9; i++) {
      var rang = Math.ceil(i / 2), c = i % 2 ? 1 : -1, x = x0 - rang * 7.5 * u, y = y0 + c * rang * 5 * u + rang * 1.8 * u, b = Math.sin(t * 7 + i * 0.9), s = 4.4 * u;
      g.strokeStyle = rgba(Math.hypot(x - V.x, y - V.y) < V.R ? '74,34,20' : '250,226,190', 0.95 * a); g.lineWidth = Math.max(1, 1.5 * u); g.beginPath(); g.moveTo(x - s * 0.5, y - s * (0.2 + 0.7 * b)); g.quadraticCurveTo(x - s * 0.1, y - s * 0.3 * b, x + s * 0.3, y); g.quadraticCurveTo(x - s * 0.1, y + s * 0.3 * b, x - s * 0.5, y + s * (0.2 + 0.7 * b)); g.stroke();
    }
    g.restore();
  }

  // ---------- Colonies ----------
  function colonie(cible) {   // un vaisseau quitte Mars, la colonie s'allume et reste allumée pour toujours
    return function (S, e, t) {
      var C = cible(S), g = S.fond, d = { x: S.mars.x + (C.x < S.mars.x ? -0.72 : 0.72) * S.mars.R, y: S.mars.y + (C.y < S.mars.y ? -0.72 : 0.72) * S.mars.R };
      if (t < 3.2) { var p = doux(t / 3.2), c = courbe(d, C, p, 0.18); vaisseau(C.y < S.mars.y || C.x > S.mars.x ? S.avant : g, c.x, c.y, c.ang, S.mars.R / 300 * (3.8 - 1.8 * p), '140,220,255', Math.min(1, t * 2) * Math.min(1, (3.2 - t) * 3), 12); }
      if (C.cachee) return;
      var a = doux((t - 3) / 1); if (a <= 0) return;
      if (t < 5) { var o = (t - 3) / 2; g.strokeStyle = rgba('150,224,255', 0.8 * (1 - o)); g.lineWidth = 1.2; g.beginPath(); g.arc(C.x, C.y, C.R * (1 + 1.8 * o), 0, DPI); g.stroke(); }
      var r = Math.max(0.65, C.R * 0.10);
      [[-0.45, 0.1], [-0.2, 0.34], [-0.62, -0.18], [0.02, 0.05], [-0.1, 0.62], [-0.38, 0.5]].forEach(function (k, i) { point(g, C.x + k[0] * C.R, C.y + k[1] * C.R, r, i % 2 ? '255,200,110' : '140,216,255', a * (0.8 + 0.2 * Math.sin(S.T * 2.4 + i))); });
    };
  }
  function navettes(S, e, t) {   // Spatioport : pistes de commerce et navettes entre Mars, Phobos et Ganymède
    var g = S.avant, a = voile(t, e.duree, 1, 1.2), u = S.mars.R / 300, ph = phobos(S), ga = lune(S, 2), de = lieu(S, 0.45, S.rot * DPI - 0.55), de2 = lieu(S, 0.1, S.rot * DPI + 0.5);
    [[de, ga, 0.14, !ga.cachee, 5.5], [de2, ph, -0.25, ph.devant, 3.2]].forEach(function (k, j) {
      if (!k[3]) return; var i, c;
      g.save(); g.setLineDash([2.5 * u, 6 * u]); g.lineDashOffset = -S.T * 12 * u; g.strokeStyle = rgba('255,214,130', 0.55 * a); g.lineWidth = Math.max(0.8, 1.1 * u);
      g.beginPath(); for (i = 0; i <= 30; i++) { c = courbe(k[0], k[1], i / 30, k[2]); g[i ? 'lineTo' : 'moveTo'](c.x, c.y); } g.stroke(); g.restore();
      for (i = 0; i < 4; i++) { var p = (S.T / k[4] + i / 4) % 1, ret = i % 2; c = courbe(k[0], k[1], ret ? 1 - p : p, k[2]); vaisseau(g, c.x, c.y, c.ang + (ret ? Math.PI : 0), 2.5 * u, j ? '255,180,100' : '140,220,255', a * Math.min(1, Math.sin(p * Math.PI) * 4), 6); }
    });
  }
  function eauEurope(S, e, t) {   // Convoi depuis Europe : des citernes d'eau quittent Europe et se vident sur Mars
    var g = S.avant, E = lune(S, 1), L = lieu(S, e.lat, e.lon), u = S.mars.R / 300, d = { x: E.x, y: E.y };
    for (var i = 0; i < 6; i++) { var p = (t - i * 0.45) / 4; if (p <= 0 || p >= 1) continue; var q = doux(p), c = courbe(d, L, q, -0.12); lueur(g, c.x, c.y, 8 * u, [[0, rgba('120,200,255', 0.8 * Math.min(1, p * 5))], [1, 'rgba(70,150,255,0)']]); vaisseau(g, c.x, c.y, c.ang, 3 * u, '110,190,255', Math.min(1, p * 5) * Math.min(1, (1 - p) * 8), 11); }
    var s = t - 4; if (s <= 0 || L.z < 0.05) return; var a = Math.min(1, s * 2) * Math.max(0, 1 - s / 4.5);
    aPlat(g, L, function () { lueur(g, 0, 0, S.mars.R * 0.13, [[0, rgba('80,170,250', 0.75 * a)], [0.6, rgba('60,140,230', 0.35 * a)], [1, 'rgba(60,140,230,0)']]); for (var k = 0; k < 3; k++) { var o = (s * 0.55 + k / 3) % 1; g.strokeStyle = rgba('190,232,255', 0.7 * a * (1 - o)); g.lineWidth = Math.max(0.7, 1.4 * u); g.beginPath(); g.arc(0, 0, S.mars.R * 0.17 * o, 0, DPI); g.stroke(); } });
  }

  // ---------- Le catalogue : nom de la carte, famille, fenêtre de départ (secondes), durée ----------
  // zone : où ça se passe sur Mars (jour = face éclairée, nuit = face sombre). reste : visible pour toujours.
  var CATALOGUE = [
    { nom: 'Astéroïde', f: 'chute', de: 2, a: 80, duree: 9, zone: 'jour', dessin: chute('roche', 1, 1) },
    { nom: 'Comète', f: 'chute', de: 6, a: 92, duree: 8, zone: 'jour', dessin: chute('comete', 0.95, 2.6) },
    { nom: 'Astéroïde de glace géant', f: 'chute', de: 18, a: 92, duree: 9, zone: 'jour', dessin: chute('glace', 1.7, 1.3) },
    { nom: 'Astéroïde riche en azote', f: 'chute', de: 6, a: 68, duree: 8, zone: 'jour', dessin: chute('azote', 1.1, 1.6) },
    { nom: 'Destruction de Déimos', f: 'deimos', de: 38, a: 80, duree: 14, zone: 'jour', dessin: chuteDeimos },
    { nom: 'Grand convoi', f: 'orbite', de: 26, a: 92, duree: 6.5, zone: 'jour', foret: 0.20, dessin: convoi },
    { nom: 'Soletta', f: 'orbite', de: 2, a: 48, duree: 8.5, zone: 'jour', dessin: miroir },
    { nom: 'Générateur de champ magnétique', f: 'orbite', de: 6, a: 68, duree: 8, dessin: champ },
    { nom: 'Ascenseur spatial', f: 'orbite', de: 14, a: 68, duree: 18, zone: 'est', dessin: ascenseur },
    { nom: 'Satellites', f: 'orbite', de: 10, a: 72, duree: 8, reste: true, dessin: satellites },
    { nom: 'Fleuves de lave', f: 'sol', de: 2, a: 44, duree: 10, zone: 'ombre', lave: true, dessin: rien },
    { nom: 'Zone nucléaire', f: 'nucleaire', de: 57, a: 63, duree: 16, zone: 'profil', dessin: nucleaire },
    { nom: 'Lichen', f: 'sol', de: 10, a: 56, duree: 5, zone: 'jour', foret: 0.24, reste: true, dessin: pousse },
    { nom: 'Arbres', f: 'sol', de: 34, a: 84, duree: 5, zone: 'jour', foret: 0.34, reste: true, dessin: pousse },
    { nom: 'Capitale', f: 'ville', de: 8, a: 68, duree: 6, zone: 'nuit', cite: 0.42, reste: true, dessin: chantier },
    { nom: 'Cité de la coupole', f: 'ville', de: 8, a: 60, duree: 6, zone: 'nuit', cite: 0.32, reste: true, dessin: chantier },
    { nom: 'Habitats flottants', f: 'venus', de: 4, a: 94, duree: 9, dessin: habitats },
    { nom: 'Écopage atmosphérique', f: 'venus', de: 4, a: 94, duree: 6.5, dessin: ecopage },
    { nom: 'Réflecteurs orbitaux', f: 'venus', de: 4, a: 90, duree: 9, dessin: reflecteurs },
    { nom: 'Oiseaux stratosphériques', f: 'venus', de: 26, a: 94, duree: 7, dessin: oiseaux },
    { nom: 'Colonie de Ganymède', f: 'colonie', de: 8, a: 88, duree: 5, reste: true, dessin: colonie(function (S) { return lune(S, 2); }) },
    { nom: 'Colonie de la Lune de Glace', f: 'colonie', de: 8, a: 88, duree: 5, reste: true, dessin: colonie(function (S) { return lune(S, 1); }) },
    { nom: 'Quai flottant de Titan', f: 'colonie', de: 14, a: 92, duree: 5, reste: true, dessin: colonie(titan) },
    { nom: 'Spatioport', f: 'colonie', de: 18, a: 88, duree: 9, dessin: navettes },
    { nom: 'Convoi depuis Europe', f: 'colonie', de: 14, a: 88, duree: 8.5, zone: 'jour', dessin: eauEurope }
  ];
  // Nombre d'événements tirés par famille, pour les deux minutes (plus la base de Phobos, toujours là). Point 315 : 5 chutes, une
  // toutes les 20 secondes environ. « Zone nucléaire » a sa place réservée, au milieu : rien d'autre ne démarre pendant qu'elle éclate.
  var TIRAGE = { chute: 4, deimos: 1, orbite: 5, sol: 3, ville: 2, venus: 4, colonie: 4 }, CALME_NUCLEAIRE = 7;
  var MAX_CHUTES = 3, MAX_EFFETS = 6;

  function choisirLieu(zone, H) {   // longitude et latitude vues de l'écran au milieu de l'événement
    for (var k = 0; k < 200; k++) {
      var an = H() * DPI, r = Math.sqrt(H()) * 0.74, x = Math.cos(an) * r, y = Math.sin(an) * r, z = Math.sqrt(1 - r * r), l = x * SOLEIL[0] + y * SOLEIL[1] + z * SOLEIL[2];
      if (zone === 'jour' ? l > 0.42 && Math.abs(y) < 0.62 : zone === 'nuit' ? l < 0.12 && l > -0.35 && Math.abs(y) < 0.62 : zone === 'profil' ? r > 0.5 && x > -0.1 && x < 0.5 && y > 0.4 && y < 0.6 : zone === 'ombre' ? l < 0.35 && l > -0.05 : x > 0.6 && y > -0.35 && y < 0.1) return { lat: Math.asin(y), lon: Math.atan2(x, z) };
    }
    return { lat: 0.1, lon: 0.3 };
  }
  // tour : tours de Mars par seconde ; rot0 : rotation de Mars au début de l'animation.
  function programme(graine, rot0, tour) {
    var H = hasard(graine), choisis = [], sortie = [];
    Object.keys(TIRAGE).forEach(function (f) { var l = CATALOGUE.filter(function (e) { return e.f === f; }); for (var i = 0; i < TIRAGE[f] && l.length; i++) choisis.push(l.splice(Math.floor(H() * l.length), 1)[0]); });
    function placer(m, t) {
      var e = { nom: m.nom, f: m.f, t0: Math.min(Math.max(t, m.de), DUREE - m.duree), duree: m.duree, reste: !!m.reste, dessin: m.dessin, foret: m.foret, cite: m.cite, lave: m.lave, k: 0.85 + H() * 0.35, eclats: [] };
      if (m.zone) { var q = choisirLieu(m.zone, H); e.lat = q.lat; e.lon = q.lon + (rot0 + tour * (e.t0 + Math.min(e.duree, 6) / 2)) * DPI; }
      // Il vient de la droite ou du haut : jamais par-dessus le menu, à gauche.
      e.ang = -0.62 * Math.PI + H() * 0.85 * Math.PI;
      for (var j = 0; j < 12; j++) e.eclats.push({ a: H() * DPI, v: 0.35 + H() * 0.65 });
      return e;
    }
    var bombe = CATALOGUE.filter(function (e) { return e.f === 'nucleaire'; })[0], N = placer(bombe, bombe.de + H() * (bombe.a - bombe.de)); sortie.push(N);
    var n = choisis.length, pas = (DERNIER - 2 - CALME_NUCLEAIRE) / n, avant = '';
    for (var i = 0; i < n; i++) {
      var t = 2 + (i + H() * 0.55) * pas; if (t > N.t0 - 2) t += CALME_NUCLEAIRE;
      // Parmi ceux qui peuvent partir maintenant : d'abord ceux dont la fenêtre se referme, sinon au hasard, sans répéter une famille.
      var possibles = choisis.filter(function (e) { return e.de <= t; }), presses = possibles.filter(function (e) { return e.a < t + pas * 2.2; });
      var liste = presses.length ? presses : possibles.length ? possibles : choisis, autres = liste.filter(function (e) { return e.f !== avant; });
      var m = (autres.length ? autres : liste)[Math.floor(H() * (autres.length ? autres : liste).length)];
      choisis.splice(choisis.indexOf(m), 1); avant = m.f;
      var e = placer(m, t);
      if (enCours(sortie, e.t0).length < MAX_EFFETS && (e.f !== 'chute' || enCours(sortie, e.t0).filter(function (x) { return x.f === 'chute' || x.f === 'deimos'; }).length < MAX_CHUTES)) sortie.push(e);
    }
    return sortie.sort(function (a, b) { return a.t0 - b.t0; });
  }
  function enCours(prog, sec) { return prog.filter(function (e) { return sec >= e.t0 && sec < e.t0 + e.duree; }); }

  function dessiner(S) {
    dessinerSaturne(S); dessinerJoviens(S);
    dessinerDeimos(S); dessinerPhobos(S);
    S.prog.forEach(function (e) { var t = S.sec - e.t0; if (t >= 0 && (e.reste || t < e.duree)) e.dessin(S, e, t); });
  }
  // Pour le dessin de Mars : 4 forêts et 2 villes au plus (x, y, z sur la sphère, rayon), 1 coulée de lave (x, y, z, force).
  function foyers(S) {
    var forets = [], cites = [], lave = [0, 0, 1, 0];
    function pos(e) { return [Math.cos(e.lat) * Math.sin(e.lon), Math.sin(e.lat), Math.cos(e.lat) * Math.cos(e.lon)]; }
    S.prog.forEach(function (e) {
      var t = S.sec - e.t0; if (t < 0) return;
      if (e.foret) forets.push(pos(e).concat(e.foret * doux((t - (e.f === 'orbite' ? 3 : 0.4)) / 9)));
      if (e.cite) cites.push(pos(e).concat(e.cite * doux((t - 1.8) / 5)));
      if (e.lave) lave = pos(e).concat(voile(t, e.duree, 2.5, 3));
    });
    while (forets.length < 4) forets.push([0, 0, 1, 0]); while (cites.length < 2) cites.push([0, 0, 1, 0]);
    return { foret: [].concat.apply([], forets.slice(0, 4)), cite: [].concat.apply([], cites.slice(0, 2)), lave: lave };
  }
  window.TMEvenements = { DUREE: DUREE, MAX_CHUTES: MAX_CHUTES, MAX_EFFETS: MAX_EFFETS, catalogue: CATALOGUE, programme: programme, enCours: enCours, dessiner: dessiner, foyers: foyers };
})();
