"use strict";
// ============================================================
// Points 39 (habillage 3) puis 48 à 51 (habillage 4, 19 décembre) : ÉCRAN D'ACCUEIL ANIMÉ.
//  - Point 48 : rien de l'accueil ne s'affiche avant que tout soit prêt (styles, polices, pictogrammes) : la page cache
//    l'accueil (petite règle dans le <head>) jusqu'à la classe « tm-pret » posée ici. Plus d'icônes « brutes ».
//  - Arrivée d'environ 3 secondes à chaque chargement (F5) : ciel étoilé (certaines étoiles scintillent), Soleil détaillé
//    dont le halo brille, Lune derrière Mars, Mars détaillée qui tourne lentement sur elle-même (dessinée ici, en relief,
//    sans image), puis le logo et « Créateur de cartes TM », puis les boutons l'un après l'autre. Un clic ou une touche la
//    saute. Le bouton « Accueil » du créateur ramène au menu SANS cette arrivée.
//  - Points 49 et 50 : « Créer une carte » → petit voyage dans l'espace vers « Choisir un type de carte » ; un type de
//    carte → passage en « vitesse lumière » (environ 1 s) vers l'éditeur, dont les panneaux arrivent en mouvement.
// Points 55 et 80 (habillage 5, 19 décembre) :
//  - 55 : choisir un type de carte ouvre l'éditeur TOUT DE SUITE (plus de passage « vitesse lumière » ni d'éclair).
//  - 80 : l'arrivée n'a lieu qu'à la PREMIÈRE visite (mémorisée dans le navigateur) et suit une logique optique : on arrive
//    « en vitesse lumière » (les étoiles filent vers nous, de plus en plus lentement), puis arrêt ; au moment de l'arrêt le
//    logo et les boutons « pop ». Le Soleil, Mars et la Lune arrivent DEVANT nous depuis le point de fuite (centre de
//    l'écran), avec parallaxe : le plus proche (Mars) vient de plus loin et arrive en dernier. Les étoiles filantes ont leur
//    traînée dans le sens de leur déplacement. La Lune tourne très lentement autour de Mars : elle passe devant, puis
//    derrière (cachée par Mars), avec une taille presque constante (légère variation due à la distance).
// Point 309 (24 décembre) : Mars au premier plan, Jupiter (4 lunes), Vénus et Saturne derrière, Phobos et Déimos à la place de la
//    Lune de la Terre ; des événements tirés des cartes pendant TMAstres.DUREE secondes
//    (accueil-evenements.js), jamais deux fois dans le même ordre ; léger zoom de caméra. L'accueil s'affiche D'ABORD, les
//    planètes sont préparées ensuite. Tout s'arrête dans l'éditeur et quand l'onglet est caché. Réglage « Animation réduite ».
// Points 313 à 316 (24 décembre) : la vitesse lumière dure jusqu'à ce que les planètes soient prêtes (7 s au plus) ; tout, lunes
//    comprises, sort alors du point de fuite et est en place à l'arrêt, sans aucun fondu ensuite. L'évolution dure deux minutes, une
//    seule fois ; après, Mars tourne et les étoiles scintillent, plus rien d'autre ne change.
// Pas d'animation pour les tests automatiques (navigator.webdriver) ni si le système demande moins d'animations : tout
// s'affiche tout de suite, le décor est dessiné une fois, immobile.
// Affichage seulement : ne touche ni aux cartes, ni aux RAW.
// ============================================================
(function () {
  var ecran = document.getElementById('start-screen');
  if (!ecran || ecran.querySelector('.ac-ciel')) return;
  var racine = document.documentElement;
  if (window.TM_COULISSES) { racine.classList.add('tm-pret'); return; }   // copie cachée de l'export de série : personne ne regarde l'accueil

  var moinsDAnim = false;
  try { moinsDAnim = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { console.warn('[TM]', e); }
  // Réglage « Animation réduite » (⚙️ Paramètres, Affichage) : décor immobile. Retenu dans ce navigateur.
  var LS_REDUITE = 'tm_anim_reduite';
  function reduite() { try { return localStorage.getItem(LS_REDUITE) === '1'; } catch (e) { return false; } }
  var calme = !!(navigator.webdriver || moinsDAnim || reduite());

  // ---------- Le décor ----------
  var ciel = document.createElement('div');
  ciel.className = 'ac-ciel';
  ciel.setAttribute('aria-hidden', 'true');
  ciel.innerHTML = '<canvas class="ac-etoiles-cv"></canvas>' +
    '<div class="ac-soleil"><div class="ac-soleil-halo"></div><div class="ac-soleil-rayons"></div><div class="ac-soleil-coeur"></div><canvas class="ac-soleil-gl" width="480" height="480"></canvas></div>' +
    '<canvas class="ac-planete ac-jupiter" width="8" height="8"></canvas><canvas class="ac-planete ac-venus" width="8" height="8"></canvas><i class="ac-saturne"></i>' +
    '<canvas class="ac-scene ac-fond" width="1" height="1"></canvas>' +
    '<div class="ac-mars-boite"><div class="ac-mars-atmo"></div><canvas class="ac-mars" width="440" height="440"></canvas><canvas class="ac-mars-gl" width="480" height="480"></canvas></div>' +
    '<canvas class="ac-scene ac-impacts" width="1" height="1"></canvas>';
  ecran.insertBefore(ciel, ecran.firstChild);
  var cvE = ciel.querySelector('.ac-etoiles-cv'), cvM = ciel.querySelector('.ac-mars');

  // Bruit « fractal » 3D (valeurs aléatoires lissées) : sert à peindre Mars sans image.
  function bruit3(graine) {
    var P = new Uint8Array(512), a = [], s = graine >>> 0, i;
    function alea() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }
    for (i = 0; i < 256; i++) a.push(i);
    for (i = 255; i > 0; i--) { var j = Math.floor(alea() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    for (i = 0; i < 512; i++) P[i] = a[i & 255];
    var V = new Float32Array(256); for (i = 0; i < 256; i++) V[i] = alea();
    function f(t) { return t * t * (3 - 2 * t); }
    function n(x, y, z) {
      var X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = f(x - X), v = f(y - Y), w = f(z - Z);
      X &= 255; Y &= 255; Z &= 255;
      function h(a2, b2, c2) { return V[P[P[P[(X + a2) & 255] + ((Y + b2) & 255)] + ((Z + c2) & 255)]]; }
      var x1 = h(0, 0, 0) + (h(1, 0, 0) - h(0, 0, 0)) * u, x2 = h(0, 1, 0) + (h(1, 1, 0) - h(0, 1, 0)) * u;
      var x3 = h(0, 0, 1) + (h(1, 0, 1) - h(0, 0, 1)) * u, x4 = h(0, 1, 1) + (h(1, 1, 1) - h(0, 1, 1)) * u;
      var y1 = x1 + (x2 - x1) * v, y2 = x3 + (x4 - x3) * v;
      return y1 + (y2 - y1) * w;
    }
    return function (x, y, z, oct) {
      var t = 0, amp = 0.5, fr = 1, k;
      for (k = 0; k < (oct || 5); k++) { t += amp * n(x * fr, y * fr, z * fr); amp *= 0.5; fr *= 2.03; }
      return t;
    };
  }
  // Carte « équirectangulaire » (longitude × latitude) d'une planète, qui se raccorde d'un bord à l'autre.
  function carte(L, H, peindre) {
    var px = new Uint8ClampedArray(L * H * 3), x, y;
    for (y = 0; y < H; y++) {
      var lat = (0.5 - (y + 0.5) / H) * Math.PI;
      for (x = 0; x < L; x++) {
        var lon = (x / L) * Math.PI * 2, c = peindre(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon), lat), o = (y * L + x) * 3;
        px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2];
      }
    }
    return { L: L, H: H, px: px };
  }
  var nM = null;
  function melange(a, b, t) { t = Math.max(0, Math.min(1, t)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  // Mars : sol rouille, grandes régions sombres, poussière claire, canyon, cratères, calottes polaires.
  function texMars() { nM = nM || bruit3(4242); return carte(512, 256, function (X, Y, Z, lat) {
    var k = 2.2, g = nM(X * k + 5, Y * k + 5, Z * k + 5, 6), fin = nM(X * 9 + 1, Y * 9, Z * 9, 4), sombre = nM(X * 1.3 + 9, Y * 1.3, Z * 1.3 + 3, 4);
    var c = melange([196, 98, 52], [226, 146, 88], g * 1.6 - 0.35);
    c = melange(c, [104, 50, 32], (sombre - 0.5) * 3.2);
    c = melange(c, [150, 70, 40], (fin - 0.45) * 0.9);
    // Canyon (une longue cicatrice sombre près de l'équateur).
    var vm = Math.abs(Y + 0.05 + 0.06 * (nM(X * 3, 1, Z * 3, 2) - 0.5)), lonC = Math.atan2(Z, X);
    var bout = Math.max(0, Math.min(1, Math.min(lonC + 1.3, 0.3 - lonC) / 0.45)), larg = 0.012 + 0.022 * bout;
    if (vm < larg && bout > 0) c = melange(c, [96, 42, 28], (larg - vm) / larg * bout * 0.85);
    // Cratères (petites taches sombres cerclées de clair).
    var cr = nM(X * 22, Y * 22, Z * 22, 2);
    if (cr > 0.72) c = melange(c, [120, 58, 34], (cr - 0.72) * 4);
    else if (cr > 0.66) c = melange(c, [232, 160, 108], (cr - 0.66) * 4);
    // Calottes polaires, à bord irrégulier.
    var pol = Math.abs(lat) / (Math.PI / 2) + (nM(X * 6, Y * 6, Z * 6, 3) - 0.5) * 0.12;
    if (pol > 0.86) c = melange(c, [246, 240, 232], (pol - 0.86) * 9);
    return c;
  }); }
  // Sphère éclairée : tables de longitude / latitude / lumière calculées une fois, puis seule la rotation change.
  function sphere(cv, tex, lumiere) {
    var N = cv.width, R = N / 2, g = cv.getContext('2d'), img = g.createImageData(N, N), d = img.data;
    var lonT = new Float32Array(N * N), latT = new Int32Array(N * N), luT = new Float32Array(N * N), dedans = new Uint8Array(N * N);
    var lx = lumiere[0], ly = lumiere[1], lz = lumiere[2], ll = Math.hypot(lx, ly, lz); lx /= ll; ly /= ll; lz /= ll;
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      var i = y * N + x, nx = (x + 0.5 - R) / R, ny = (R - y - 0.5) / R, r2 = nx * nx + ny * ny;
      if (r2 > 1) continue;
      var nz = Math.sqrt(1 - r2);
      dedans[i] = r2 > 0.985 ? 2 : 1;
      lonT[i] = Math.atan2(nx, nz) / (Math.PI * 2);
      latT[i] = Math.min(tex.H - 1, Math.max(0, Math.round((0.5 - Math.asin(ny) / Math.PI) * (tex.H - 1))));
      var lam = nx * lx + ny * ly + nz * lz;
      luT[i] = Math.max(0.035, Math.min(1.12, 0.06 + 1.1 * Math.max(0, lam) + 0.12 * Math.pow(Math.max(0, lam), 8))) * (0.82 + 0.18 * nz);
    }
    return function (rot) {
      for (var i = 0; i < N * N; i++) {
        var o = i * 4;
        if (!dedans[i]) { d[o + 3] = 0; continue; }
        var u = lonT[i] + rot; u -= Math.floor(u);
        var t = (latT[i] * tex.L + Math.floor(u * tex.L)) * 3, lu = luT[i];
        d[o] = tex.px[t] * lu; d[o + 1] = tex.px[t + 1] * lu; d[o + 2] = tex.px[t + 2] * lu; d[o + 3] = dedans[i] === 2 ? 170 : 255;
      }
      g.putImageData(img, 0, 0);
    };
  }
  // 23 décembre : Mars (vraie photo, vrai relief) et le Soleil passent par la carte graphique (accueil-astres.js). Sans elle,
  // l'ancienne Mars dessinée ici est fabriquée à ce moment-là seulement (sans terraformation ni événements).
  // Point 309 : tout l'état tient dans `temps` (secondes depuis le début de l'animation) et `graine0` (le hasard).
  var A = window.TMAstres || null, EV = window.TMEvenements || null, DUREE = A ? A.DUREE : 120, TOUR_MARS = 0.0044, ROT0 = 0.30;
  var fini = true;   // faux pendant l'arrivée en vitesse lumière
  var arr = null;    // pendant l'arrivée : { reste, alpha }, la distance qui reste à parcourir ; null = tout est en place
  var marsGL = null, soleilGL = null, jupiterGL = null, venusGL = null, dessinMars = null;
  function nouvelleGraine() { return calme ? 1 : Math.floor(Math.random() * 1e9); }
  var temps = 0, graine0 = nouvelleGraine(), prog = null, INSTANT_CALME = 88;
  var elMars = ciel.querySelector('.ac-mars-boite'), elSoleil = ciel.querySelector('.ac-soleil'), elJup = ciel.querySelector('.ac-jupiter'), elVen = ciel.querySelector('.ac-venus'), elSat = ciel.querySelector('.ac-saturne');
  var cvF = ciel.querySelector('.ac-fond'), cvI = ciel.querySelector('.ac-impacts');
  function rotation() { return ROT0 + TOUR_MARS * temps; }
  // Les places viennent de css/accueil.css ; elles sont relues quand la fenêtre change, pas à chaque image.
  var places = null;
  function rect(el) { return { x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2, R: el.offsetWidth / 2 }; }
  function relirePlaces() { places = elMars.offsetWidth ? { mars: rect(elMars), jup: rect(elJup), ven: rect(elVen), sat: rect(elSat), W: window.innerWidth, H: window.innerHeight } : null; return places; }
  // Caméra : elle avance un peu vers Mars, puis recule, une seule fois (sans à-coup). Le premier plan grossit plus que le fond.
  function camera() { var k = 0.5 - 0.5 * Math.cos(Math.min(1, temps / DUREE) * Math.PI * 2); return { mars: 1 + 0.09 * k, fond: 1 + 0.03 * k }; }
  function cadrer() {
    var P = places || relirePlaces(); if (!P) return null;
    var z = camera(), c = P.mars;
    function loin(q) { return { x: c.x + (q.x - c.x) * z.fond, y: c.y + (q.y - c.y) * z.fond, R: q.R * z.fond }; }
    var S = { mars: { x: c.x, y: c.y, R: c.R * z.mars }, jup: loin(P.jup), ven: loin(P.ven), sat: loin(P.sat) };
    if (arr) {   // même perspective que poserAstres : les lunes suivent leur planète
      var cx = P.W / 2, cy = P.H / 2;
      [['mars', 1], ['jup', 5], ['ven', 2.6], ['sat', 8]].forEach(function (k) { var q = S[k[0]], f = k[1] / (k[1] + arr.reste); S[k[0]] = { x: cx + (q.x - cx) * f, y: cy + (q.y - cy) * f, R: q.R * f }; });
    } else {
      elMars.style.transform = 'scale(' + z.mars.toFixed(4) + ')';
      [[elJup, P.jup, S.jup], [elVen, P.ven, S.ven]].forEach(function (k) { k[0].style.transform = 'translate(' + (k[2].x - k[1].x).toFixed(2) + 'px,' + (k[2].y - k[1].y).toFixed(2) + 'px) scale(' + z.fond.toFixed(4) + ')'; });
    }
    return S;
  }
  function scene() {
    var S = cadrer(); if (!S) return null;
    if (EV && !prog) prog = EV.programme(graine0, ROT0, TOUR_MARS);
    S.sec = temps; S.T = temps; S.rot = rotation(); S.prog = marsGL && !calme ? prog || [] : [];
    return S;
  }
  function peindreAstres(S, tout) {
    var t = temps;
    if (marsGL) marsGL(S.rot, t, t, EV ? EV.foyers(S) : null); else if (dessinMars) dessinMars(S.rot);
    if (soleilGL && (tout || tour % 2 === 0)) soleilGL(t);
    // Jupiter et Vénus tournent lentement : une image sur quatre suffit.
    if (jupiterGL && (tout || tour % 4 === 1)) jupiterGL(0.12 + t / 170, t);
    if (venusGL && (tout || tour % 4 === 3)) venusGL(-t / 300, t);
  }
  // Les deux calques d'événements : derrière Mars (lunes de Jupiter, orbites) et devant.
  var netteteScene = 1.5;
  function peindreScene(S) {
    var W = places.W, H = places.H, dpr = Math.min(netteteScene, window.devicePixelRatio || 1), w = Math.round(W * dpr), h = Math.round(H * dpr);
    [cvF, cvI].forEach(function (cv) { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); });
    S.fond = cvF.getContext('2d'); S.avant = cvI.getContext('2d');
    if (EV && jupiterGL) EV.dessiner(S);
  }
  // Prépare les planètes (images, programmes de la carte graphique) pendant la vitesse lumière.
  var preparees = null;
  function preparer() {
    if (preparees) return preparees;
    function pose(el, f) { if (f) el.classList.add('ac-gl'); return f; }
    if (!A) dessinMars = sphere(cvM, texMars(), [0.55, 0.5, 0.67]);
    preparees = !A ? Promise.resolve() : A.mars(ciel.querySelector('.ac-mars-gl')).then(function (f) {
      marsGL = f; if (!f) dessinMars = sphere(cvM, texMars(), [0.55, 0.5, 0.67]);
      return Promise.all([A.soleil(ciel.querySelector('.ac-soleil-gl')), f ? A.jupiter(elJup) : null, f ? A.venus(elVen) : null]);
    }).then(function (r) { soleilGL = r[0]; jupiterGL = r[1]; venusGL = r[2]; });
    return preparees = preparees.then(function () {
      places = null; if (calme) temps = marsGL ? INSTANT_CALME : 0;
      var S = scene(); if (S) { peindreAstres(S, true); if (calme) peindreScene(S); }
      pose(elMars, marsGL); pose(elSoleil, soleilGL); pose(elJup, jupiterGL); pose(elVen, venusGL); ciel.classList.add('ac-astres-prets');
    });
  }

  // Étoiles : un ciel fixe, une partie scintille. Les mêmes étoiles servent au voyage (elles filent vers les bords).
  var etoiles = [];
  (function () { var s = 99; function a() { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; }
    for (var i = 0; i < 420; i++) etoiles.push({ x: a(), y: a(), r: a() < 0.08 ? 1.4 + a() : 0.4 + a() * 0.9, b: 0.35 + a() * 0.65, sc: a() < 0.22, ph: a() * 6.28, v: 0.6 + a() * 2.2, teinte: a() < 0.15 ? '#ffd9b0' : a() < 0.3 ? '#cfe0ff' : '#ffffff' }); })();
  var vitesse = 0;   // 0 = ciel calme ; > 0 = voyage (traînées)
  // Point 126 (habillage 8) : pendant la vitesse lumière, les étoiles AVANCENT vers nous : chacune part du centre (point de
  // fuite) et file vers le bord ; sa traînée est derrière elle, côté centre.
  // warpR = distance qui reste à parcourir ; warpV = vitesse du moment ; voile = fondu d'entrée (0 = noir).
  // Point 132 (habillage 9) : au freinage, les traits disparaissent en fondu court (traitsA, ~0,2 s), sans traînée. À la place,
  // un champ d'étoiles en points NETS et FIXES arrive en zoom rapide depuis le centre (champS : échelle, de CHAMP_S0 à 1, qui
  // décélère à la fin ; champA : fondu d'apparition). Le champ est dessiné bien plus large que l'écran (étoiles du ciel +
  // étoiles « autour ») : même petit au début du zoom, il couvre TOUT l'écran (jamais un rectangle de points sur fond noir).
  // À l'échelle 1, seules les étoiles du ciel calme sont à l'écran, à leur place exacte : aucun saut à la fin.
  var warpR = null, warpV = 0, voile = 1, traitsA = 1, champS = null, champA = 0, CHAMP_S0 = 0.3;
  etoiles.forEach(function (e, i) { e.zmax = 0.55 + ((i * 7919) % 1000) / 1000 * 1.6; });
  // Étoiles « autour » de l'écran (même densité que le ciel), sur [-m, 1 + m] avec m tel que l'échelle CHAMP_S0 couvre l'écran.
  var autour = [];
  (function () { var s = 4321, m = 0.5 / CHAMP_S0 - 0.5 + 0.05, L = 1 + 2 * m, n = Math.round(etoiles.length * (L * L - 1));
    function a() { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; }
    for (var i = 0; i < n; i++) {
      var x = -m + a() * L, y = -m + a() * L;
      if (x >= 0 && x <= 1 && y >= 0 && y <= 1) { i--; continue; }
      autour.push({ x: x, y: y, r: a() < 0.08 ? 1.4 + a() : 0.4 + a() * 0.9, b: 0.35 + a() * 0.65, teinte: a() < 0.15 ? '#ffd9b0' : a() < 0.3 ? '#cfe0ff' : '#ffffff' });
    } })();
  function dessinerEtoiles(t) {
    var W = window.innerWidth, H = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cvE.width !== Math.round(W * dpr) || cvE.height !== Math.round(H * dpr)) { cvE.width = Math.round(W * dpr); cvE.height = Math.round(H * dpr); }
    var g = cvE.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    var cx = W / 2, cy = H / 2;
    // Point 132 : champ d'étoiles fixe qui arrive en zoom (points nets, aucune traînée).
    if (champS !== null && champA > 0) {
      var pointChamp = function (e, a) {
        var x = cx + (e.x * W - cx) * champS, y = cy + (e.y * H - cy) * champS;
        if (x < -3 || y < -3 || x > W + 3 || y > H + 3) return;
        g.globalAlpha = Math.min(1, a) * champA * voile; g.fillStyle = e.teinte;
        g.beginPath(); g.arc(x, y, e.r, 0, 6.2832); g.fill();
      };
      etoiles.forEach(function (e) { pointChamp(e, e.b); });
      autour.forEach(function (e) { pointChamp(e, e.b); });
    }
    etoiles.forEach(function (e) {
      var a = e.b * (e.sc && !calme ? 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t / 1000 * e.v + e.ph)) : 1);
      var x = e.x * W, y = e.y * H;
      g.globalAlpha = Math.min(1, a) * voile;
      if (warpR !== null) {
        if (traitsA <= 0) return;
        g.globalAlpha = Math.min(1, a) * voile * traitsA;
        // z = 1 : l'étoile est à sa place ; z grand : près du centre. Quand elle a fini son trajet, elle repart du centre.
        var ev = 1 + 1.2 * Math.min(1, warpR / WARP_K), z = 1 + (warpR % e.zmax), dz = Math.max(0.004, warpV * 0.5), x0 = (x - cx) * ev, y0 = (y - cy) * ev;
        var hx = cx + x0 / z, hy = cy + y0 / z, qx = cx + x0 / (z + dz), qy = cy + y0 / (z + dz);
        g.strokeStyle = e.teinte; g.lineWidth = e.r * (0.7 + 0.6 / z); g.lineCap = 'round';
        g.beginPath(); g.moveTo(qx, qy); g.lineTo(hx, hy); g.stroke();
        return;
      }
      if (champS !== null) return;   // le champ en zoom remplace le ciel calme jusqu'à l'échelle 1
      if (vitesse > 0.02) {
        var dx = x - cx, dy = y - cy, k = vitesse * 0.9;
        g.strokeStyle = e.teinte; g.lineWidth = e.r; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx * k, y + dy * k); g.stroke();
      } else {
        g.fillStyle = e.teinte; g.beginPath(); g.arc(x, y, e.r, 0, 6.2832); g.fill();
        if (e.r > 1.4 && e.sc && !calme) { g.globalAlpha = a * 0.35; g.fillRect(x - e.r * 3, y - 0.3, e.r * 6, 0.6); g.fillRect(x - 0.3, y - e.r * 3, 0.6, e.r * 6); }
      }
    });
    g.globalAlpha = 1;
  }
  // Point 80 : étoiles filantes, dessinées sur le ciel ; la traînée suit la direction du déplacement (tête brillante).
  var filantes = [], prochaineFilante = 0;
  function dessinerFilantes(t) {
    var W = window.innerWidth, H = window.innerHeight, g = cvE.getContext('2d');
    if (!prochaineFilante) prochaineFilante = t + 4000 + Math.random() * 4000;
    if (t > prochaineFilante && vitesse < 0.02) {
      prochaineFilante = t + (7000 + Math.random() * 9000) * (temps > DUREE ? 3 : 1);
      var ang = (Math.random() < 0.5 ? 0.18 : Math.PI - 0.18) + (Math.random() - 0.5) * 0.5, v = (0.55 + Math.random() * 0.4) * Math.max(W, H) / 1000;
      filantes.push({ x: W * (0.1 + Math.random() * 0.8), y: H * (0.05 + Math.random() * 0.35), vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, t0: t, vie: 900 + Math.random() * 500, L: 90 + Math.random() * 90 });
    }
    filantes = filantes.filter(function (f) { return t - f.t0 < f.vie; });
    filantes.forEach(function (f) {
      var dt = t - f.t0, p = dt / f.vie, x = f.x + f.vx * dt, y = f.y + f.vy * dt, n = Math.hypot(f.vx, f.vy) || 1;
      var a = Math.sin(Math.PI * Math.min(1, p)) * 0.95, tx = x - f.vx / n * f.L, ty = y - f.vy / n * f.L;
      var gr = g.createLinearGradient(tx, ty, x, y); gr.addColorStop(0, 'rgba(255,217,168,0)'); gr.addColorStop(1, 'rgba(255,240,220,' + a.toFixed(3) + ')');
      g.strokeStyle = gr; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(tx, ty); g.lineTo(x, y); g.stroke();
      g.globalAlpha = a; g.fillStyle = '#fff6e6'; g.beginPath(); g.arc(x, y, 1.7, 0, 6.2832); g.fill(); g.globalAlpha = 1;
    });
  }
  // Ordinateur lent (moins de 14 images par seconde pendant 15 images) : les planètes sont calculées moins finement.
  var lentes = 0;
  function surveiller(dt) {
    if (dt > 400) return;   // onglet caché, page occupée : ne compte pas
    lentes = dt > 70 ? lentes + 1 : Math.max(0, lentes - 1);
    if (lentes >= 15 && window.TMAstres && TMAstres.finesse > 0.4) { TMAstres.finesse = Math.max(0.4, TMAstres.finesse * 0.7); netteteScene = 1; lentes = 0; }
  }
  // La boucle ne tourne QUE quand l'accueil est affiché et l'onglet visible : dans l'éditeur, plus aucun calcul.
  var derniere = 0, tVu = 0, tour = 0, enMarche = 0, FIN_LOGO = 112;
  function affiche() { return ecran.style.display !== 'none' && !document.hidden; }
  function boucle(t) {
    enMarche = 0; if (calme || !affiche()) return;
    enMarche = requestAnimationFrame(boucle);
    // Le temps d'arrière-plan ne compte pas : au plus 0,1 s par image. L'animation démarre quand les planètes sont là.
    if (!arr && tVu && preparees && ciel.classList.contains('ac-astres-prets')) temps += Math.min(0.1, (t - tVu) / 1000);
    tVu = t;
    var S = scene(), gros = t - derniere > 38;
    if (gros || !fini) { dessinerEtoiles(t); dessinerFilantes(t); }
    if (!S) return;
    if (gros) { if (derniere && fini) surveiller(t - derniere); derniere = t; tour++; if ((!arr || arr.alpha > 0) && (elMars.classList.contains('ac-gl') || dessinMars)) peindreAstres(S, false); }
    if (!arr) peindreScene(S);
    // Fin : Mars verte et bleue, le logo s'illumine et le reste.
    ecran.classList.toggle('ac-final', !!marsGL && fini && S.sec > FIN_LOGO);
  }
  function demarrer() { if (!enMarche && !calme && affiche()) { tVu = 0; derniere = 0; enMarche = requestAnimationFrame(boucle); } }
  function fixe() { if (ecran.style.display === 'none') return; relirePlaces(); dessinerEtoiles(0); var S = scene(); if (S) { if (preparees) peindreAstres(S, true); peindreScene(S); } }
  window.addEventListener('resize', function () { places = null; if (calme) fixe(); });
  document.addEventListener('visibilitychange', demarrer);
  // Retour à l'accueil depuis l'éditeur : l'animation repart du début, avec un autre tirage.
  var visible = ecran.style.display !== 'none';
  new MutationObserver(function () {
    var v = ecran.style.display !== 'none'; if (v === visible) return; visible = v; places = null;
    if (!v) { temps = calme && marsGL ? INSTANT_CALME : 0; prog = null; graine0 = nouvelleGraine(); ecran.classList.remove('ac-final'); return; }
    if (calme) fixe(); else demarrer();
  }).observe(ecran, { attributes: true, attributeFilter: ['style'] });
  if (calme) fixe(); else demarrer();
  function reduire(oui) {
    try { if (oui) localStorage.setItem(LS_REDUITE, '1'); else localStorage.removeItem(LS_REDUITE); } catch (e) { console.warn('[TM]', e); }
    finir(); calme = !!(navigator.webdriver || moinsDAnim || oui); temps = calme && marsGL ? INSTANT_CALME : 0; prog = null;
    ecran.classList.toggle('ac-calme', calme); ecran.classList.remove('ac-final');
    if (calme) { cancelAnimationFrame(enMarche); enMarche = 0; fixe(); } else demarrer();
  }
  ecran.classList.toggle('ac-calme', calme);

  // ---------- Point 48 : tout prêt → on montre ----------
  var montre = false;
  function pret() {
    if (montre) return; montre = true;
    racine.classList.add('tm-pret'); places = null;   // les styles sont là : les vraies places aussi
    if (!calme) intro();
    // Le ciel est affiché : on prépare les planètes au prochain moment libre.
    setTimeout(preparer, calme ? 0 : 60);
  }
  function quandPret() {
    var attentes = [new Promise(function (ok) { if (document.readyState === 'complete') ok(); else window.addEventListener('load', ok); })];
    try { if (document.fonts && document.fonts.ready) attentes.push(document.fonts.ready); } catch (e) { console.warn('[TM]', e); }
    Promise.all(attentes).then(pret, pret);
    setTimeout(pret, 4000);   // jamais bloqué plus de 4 secondes
  }
  quandPret();

  // ---------- Point 80 : arrivée (~2,6 s) ----------
  // Point 88 (habillage 6) : l'arrivée rejoue à CHAQUE chargement de la page (F5 compris) ; la règle « première visite
  // seulement » du point 80 est annulée. La clé tm_accueil_vu n'est plus lue (elle reste écrite, sans effet).
  var LS_VU = 'tm_accueil_vu', DUREE_ARRIVEE = 2700, minuteur = null;
  function premiereVisite() { return true; }
  // Point 114 (habillage 7) : ordre réaliste. 1) Vitesse lumière seule : longues traînées, AUCUN astre visible (tout est
  // « dans » le point de fuite). 2) Décélération : les traînées raccourcissent. 3) À la fin du freinage seulement, le Soleil,
  // Mars et la Lune sortent du point de fuite central : minuscules au centre, ils grossissent et s'écartent jusqu'à leur
  // place. Calcul en perspective (caméra qui avance puis s'arrête) : un astre à la distance D est vu à l'échelle
  // D / (D + reste) ; le plus proche (Mars) grossit le plus vite à la fin, le plus lointain (Soleil) est en place le premier
  // (parallaxe). La Lune suit la même loi (plus d'entrée par le côté), sur sa position d'orbite du moment.
  var T_WARP = 900, T_ATTENTE = 7000, T_FREIN = 1150, RESTE0 = 260;
  // Point 132 : fondu des traits (T_FONDU) et zoom du champ d'étoiles (T_ZOOM) ; les astres arrivent PENDANT ce zoom
  // (même départ, même fin), depuis une distance RESTE_Z assez courte pour qu'on les voie grossir pendant tout le zoom.
  var T_FONDU = 200, T_ZOOM = 1000, RESTE_Z = 24;
  var ASTRES = [
    { el: elSoleil, D: 9 }, { el: elJup, D: 5 }, { el: elVen, D: 2.6 }, { el: elMars, D: 1 }
  ];
  // Point 313 : le Soleil, les planètes ET les lunes (dessinées par peindreScene, voir cadrer) suivent cette loi.
  function poserAstres(reste, alpha) {
    arr = { reste: reste, alpha: alpha };
    cvF.style.opacity = cvI.style.opacity = alpha.toFixed(3);
    if (alpha > 0 && ciel.classList.contains('ac-astres-prets')) { var S = scene(); if (S) peindreScene(S); }
    var cx = window.innerWidth / 2, cy = window.innerHeight / 2;
    ASTRES.forEach(function (A) {
      var el = A.el;
      var f = A.D / (A.D + reste);
      // Position SANS transformation (offset*) : le ciel couvre tout l'écran, donc offset = position à l'écran.
      var ex = el.offsetLeft + el.offsetWidth / 2, ey = el.offsetTop + el.offsetHeight / 2;
      el.style.transform = 'translate(' + ((cx - ex) * (1 - f)).toFixed(1) + 'px,' + ((cy - ey) * (1 - f)).toFixed(1) + 'px) scale(' + f.toFixed(4) + ')';
      el.style.opacity = alpha.toFixed(3);
    });
  }
  // Distance encore à parcourir par les étoiles à l'instant dt (freinage à partir de `lache`), en « profondeur ». Le départ est assez
  // loin pour que la vitesse lumière puisse durer jusqu'à T_ATTENTE sans rupture.
  var WARP_K = 3.2;
  function resteWarp(dt, lache) {
    var pf = Math.min(1, Math.max(0, (dt - lache) / T_FREIN));
    return WARP_K * ((T_ATTENTE - Math.min(dt, lache)) / 1000 + 1 + (T_FREIN / 1000) * Math.pow(1 - pf, 2.7) / 2.7);
  }
  function libererAstres() {
    arr = null; cvF.style.opacity = cvI.style.opacity = '';
    ASTRES.forEach(function (A) { A.el.style.transform = ''; A.el.style.opacity = ''; });
  }
  function finir() {
    if (fini) return; fini = true;
    clearTimeout(minuteur);
    vitesse = 0; warpR = null; voile = 1; traitsA = 1; champS = null; champA = 0;
    libererAstres(); places = null;
    ecran.classList.remove('ac-intro', 'ac-arrive');
    document.removeEventListener('click', clic, true);
    document.removeEventListener('pointerdown', clic, true);
    document.removeEventListener('keydown', finir, true);
  }
  // Un clic pendant l'arrivée la saute seulement (il n'appuie pas sur un bouton encore invisible).
  function clic(e) {
    if (fini || !ecran.contains(e.target)) return;
    e.preventDefault(); e.stopPropagation();
    if (e.type === 'click') finir();
  }
  function intro() {
    if (ecran.style.display === 'none' || !premiereVisite()) return;
    try { localStorage.setItem(LS_VU, '1'); } catch (e) { console.warn('[TM]', e); }
    fini = false;
    var tMenu = T_ZOOM * 0.8 / 1000, k = 0, lache = Infinity;   // lache : instant du freinage, quand les planètes sont prêtes
    ecran.style.setProperty('--ac-menu-t', tMenu.toFixed(2) + 's');
    ecran.querySelectorAll('.ac-menu .start-actions .sbtn').forEach(function (b) { b.style.setProperty('--ac-delai', (tMenu + 0.12 + 0.035 * k++).toFixed(3) + 's'); });
    poserAstres(RESTE0, 0);
    ecran.classList.add('ac-intro');
    // Point 126 : première image NOIRE, puis les traînées apparaissent en fondu très court, déjà en mouvement.
    voile = 0; warpR = resteWarp(0, lache); warpV = 1; traitsA = 1; champS = null; champA = 0;
    var t0 = performance.now();
    (function pas(t) {
      if (fini) return;
      var dt = t - t0;
      voile = Math.min(1, dt / 180);
      // 1) Vitesse lumière (traits sur les côtés).
      if (lache === Infinity && dt >= T_WARP && (dt >= T_ATTENTE || ciel.classList.contains('ac-astres-prets'))) {
        lache = dt; ecran.classList.add('ac-arrive'); clearTimeout(minuteur); minuteur = setTimeout(finir, DUREE_ARRIVEE - T_WARP);
      }
      if (dt < lache) { vitesse = 1.6; warpV = 1; warpR = resteWarp(Math.min(dt, T_ATTENTE), lache); traitsA = 1; }
      else {
        // 2) Point 132 : les traits s'effacent en fondu court (ils continuent d'avancer, sans s'allonger).
        var pf = (dt - lache) / T_FONDU;
        traitsA = Math.max(0, 1 - pf);
        warpR = traitsA > 0 ? resteWarp(dt, lache) : null; warpV = 1 - Math.min(1, (dt - lache) / T_FREIN);
        vitesse = 0;
        // 3) Zoom rapide du champ d'étoiles fixe (décélère à la fin), et arrivée des astres PENDANT ce zoom.
        var pz = Math.min(1, (dt - lache) / T_ZOOM), ez = 1 - Math.pow(1 - pz, 3);
        champA = Math.min(1, pf); champS = CHAMP_S0 + (1 - CHAMP_S0) * ez;
        poserAstres(RESTE_Z * Math.pow(1 - pz, 2.5), Math.min(1, pz * 4));
        if (pz >= 1) { champS = null; champA = 0; warpR = null; libererAstres(); return; }
      }
      if (dt < lache) poserAstres(RESTE0, 0);
      requestAnimationFrame(pas);
    })(t0);
    document.addEventListener('pointerdown', clic, true);
    document.addEventListener('click', clic, true);
    document.addEventListener('keydown', finir, true);
    minuteur = setTimeout(finir, T_ATTENTE + DUREE_ARRIVEE);
  }

  // ---------- Points 49 et 50 : menu ↔ choix du type de carte ↔ éditeur ----------
  // Point 209 (habillage 17) : plus d'animation de passage (« Créer une carte » et « ◀ Accueil ») : l'écran suivant
  // s'affiche tout de suite. Seule l'animation d'ouverture du site reste (intro ci-dessus). Le 2e argument est ignoré.
  function vue(nom) {
    var types = nom === 'types';
    ecran.classList.remove('ac-voyage'); vitesse = 0;
    ecran.classList.toggle('ac-vue-types', types);
    if (types && window.TMAccueil && TMAccueil.majSeries) TMAccueil.majSeries();
  }
  // Point 55 (habillage 5) : un type de carte ouvre l'éditeur tout de suite, sans animation.
  function partir(fn) { fn(); }
  window.TMAccueilAnime = { finir: finir, vue: vue, partir: partir, calme: calme, reduire: reduire, reduite: reduite,
    // Pour les essais : une image fixe de l'accueil à `sec` secondes, événements tirés par `graine`. arrivee : distance restante (24 = début de l'arrivée).
    apercu: function (sec, graine, arrivee) {
      return preparer().then(function () {
        calme = false; cancelAnimationFrame(enMarche); enMarche = -1; finir(); libererAstres(); places = null;
        temps = sec; prog = null; if (graine !== undefined) graine0 = graine;
        if (arrivee) poserAstres(arrivee, 1);
        dessinerEtoiles(0); var S = scene(); if (!S) return null;
        peindreAstres(S, true); peindreScene(S); ecran.classList.toggle('ac-final', sec > FIN_LOGO);
        return { webgl: !!marsGL, prog: S.prog.map(function (e) { return e.nom + ' ' + e.t0.toFixed(1); }) };
      });
    } };
})();
