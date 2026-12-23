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
// Pas d'animation pour les tests automatiques (navigator.webdriver) ni si le système demande moins d'animations : tout
// s'affiche tout de suite, le décor est dessiné une fois, immobile.
// Affichage seulement : ne touche ni aux cartes, ni aux RAW.
// ============================================================
(function () {
  var ecran = document.getElementById('start-screen');
  if (!ecran || ecran.querySelector('.ac-ciel')) return;
  var racine = document.documentElement;

  var moinsDAnim = false;
  try { moinsDAnim = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { console.warn('[TM]', e); }
  var calme = !!(navigator.webdriver || moinsDAnim);

  // ---------- Le décor ----------
  var ciel = document.createElement('div');
  ciel.className = 'ac-ciel';
  ciel.setAttribute('aria-hidden', 'true');
  ciel.innerHTML = '<canvas class="ac-etoiles-cv"></canvas>' +
    '<div class="ac-soleil"><div class="ac-soleil-halo"></div><div class="ac-soleil-rayons"></div><div class="ac-soleil-coeur"></div><canvas class="ac-soleil-gl" width="480" height="480"></canvas></div>' +
    '<canvas class="ac-lune" width="160" height="160"></canvas>' +
    '<div class="ac-mars-boite"><div class="ac-mars-atmo"></div><canvas class="ac-mars" width="440" height="440"></canvas><canvas class="ac-mars-gl" width="480" height="480"></canvas></div>' +
    '<canvas class="ac-impacts" width="1" height="1"></canvas>';
  ecran.insertBefore(ciel, ecran.firstChild);
  var cvE = ciel.querySelector('.ac-etoiles-cv'), cvM = ciel.querySelector('.ac-mars'), cvL = ciel.querySelector('.ac-lune');

  // Bruit « fractal » 3D (valeurs aléatoires lissées) : sert à peindre Mars et la Lune sans image.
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
  var nM = bruit3(4242), nL = bruit3(77);
  function melange(a, b, t) { t = Math.max(0, Math.min(1, t)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  // Mars : sol rouille, grandes régions sombres, poussière claire, canyon, cratères, calottes polaires.
  function texMars() { return carte(512, 256, function (X, Y, Z, lat) {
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
  var texLune = carte(256, 128, function (X, Y, Z) {
    var g = nL(X * 2.5, Y * 2.5, Z * 2.5, 6), m = nL(X * 1.2 + 4, Y * 1.2, Z * 1.2, 3), cr = nL(X * 16, Y * 16, Z * 16, 2);
    var c = melange([150, 148, 144], [204, 202, 196], g * 1.5 - 0.3);
    c = melange(c, [92, 92, 96], (m - 0.52) * 3);
    if (cr > 0.7) c = melange(c, [110, 108, 106], (cr - 0.7) * 4);
    return c;
  });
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
  var dessinLune = sphere(cvL, texLune, [0.6, 0.45, 0.66]); dessinLune(0.3);
  // 23 décembre : Mars (vraie photo, vrai relief) et le Soleil passent par la carte graphique (accueil-astres.js). Sans elle,
  // l'ancienne Mars dessinée ici est fabriquée à ce moment-là seulement.
  // secTerra : secondes de terraformation (Mars devient habitable en 2 minutes si on laisse l'accueil affiché) ; elle repart
  // de zéro quand on revient à l'accueil depuis l'éditeur.
  var rotMars = 0.30, secTerra = 0, TOUR_MARS = 0.0044, dessinMars = null, marsGL = null, soleilGL = null, A = window.TMAstres || null;
  function peindreMars(t) {
    if (marsGL) marsGL(rotMars, secTerra, t / 1000);
    else if (dessinMars) dessinMars(rotMars);
  }
  soleilGL = A ? A.soleil(ciel.querySelector('.ac-soleil-gl')) : null;
  if (soleilGL) { ciel.querySelector('.ac-soleil').classList.add('ac-gl'); soleilGL(0); }
  var marsPrete = (A ? A.mars(ciel.querySelector('.ac-mars-gl')) : Promise.resolve(null)).then(function (f) {
    if (f) { marsGL = f; ciel.querySelector('.ac-mars-boite').classList.add('ac-gl'); }
    else dessinMars = sphere(cvM, texMars(), [0.55, 0.5, 0.67]);
    peindreMars(0);
  });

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
      prochaineFilante = t + 7000 + Math.random() * 9000;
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
  // Point 80 : la Lune sur une orbite inclinée autour de Mars (vue presque par la tranche) : devant Mars quand elle est en bas
  // de l'ellipse, derrière (cachée) quand elle est en haut. Un tour en 6 minutes environ.
  var boiteMars = ciel.querySelector('.ac-mars-boite'), angleLune = 3.55, tLune = 0;
  function placerLune(dt) {
    var vmin = Math.min(window.innerWidth, window.innerHeight) / 100;
    angleLune += dt * (Math.PI * 2 / 360000);
    // Point 114 : position de Mars SANS sa transformation d'arrivée (sinon la Lune suivait Mars minuscule au centre).
    if (!boiteMars.offsetWidth) return;
    var cx = boiteMars.offsetLeft + boiteMars.offsetWidth / 2, cy = boiteMars.offsetTop + boiteMars.offsetHeight / 2, a = 47 * vmin, b = 8 * vmin, inc = -0.2;
    var ox = a * Math.cos(angleLune), oy = b * Math.sin(angleLune), prof = Math.sin(angleLune);
    var x = cx + ox * Math.cos(inc) - oy * Math.sin(inc), y = cy + ox * Math.sin(inc) + oy * Math.cos(inc);
    var k = 1 + 0.05 * prof, taille = 9 * vmin;
    cvL.style.left = Math.round(x - taille / 2) + 'px'; cvL.style.top = Math.round(y - taille / 2) + 'px';
    cvL.style.right = 'auto'; cvL.style.bottom = 'auto';
    cvL.style.setProperty('--ac-lune-k', k.toFixed(4));
    cvL.style.zIndex = prof > 0 ? '3' : '1';
  }
  // 23 décembre : de temps en temps, un astéroïde file vers Mars et s'écrase : petit éclair, boule de feu, onde de choc,
  // poussière, puis une trace qui refroidit et tourne avec la planète. Plus aucun impact quand la vie s'installe (~90 s).
  var cvI = ciel.querySelector('.ac-impacts'), impact = null, prochainImpact = 0, VOL = 1500, VIE = 9000, FIN_IMPACTS = 90;
  function lancerImpact(t) {
    // Point visé : sur la face visible, plutôt éclairé, dans la partie de Mars qui est à l'écran.
    var B = marsRect(), x, y, k = 0;
    do { var an = Math.random() * 6.2832, r = Math.sqrt(Math.random()) * 0.72; x = Math.cos(an) * r; y = Math.sin(an) * r; k++; }
    while (k < 60 && (B.x + x * B.R > window.innerWidth - 30 || B.y - y * B.R > window.innerHeight - 30 || x * 0.72 + y * 0.48 < -0.1));
    var z = Math.sqrt(1 - x * x - y * y), eclats = [];
    for (var i = 0; i < 12; i++) eclats.push({ a: Math.random() * 6.2832, v: 0.35 + Math.random() * 0.65 });
    impact = { t0: t, y: y, lon: Math.atan2(x, z) + rotMars * 6.2832, c: Math.sqrt(1 - y * y), ang: Math.PI * (1.12 + Math.random() * 0.26), L: 0.75 * Math.min(window.innerWidth, window.innerHeight), eclats: eclats, taille: 0.8 + Math.random() * 0.5 };
  }
  function marsRect() { return { x: boiteMars.offsetLeft + boiteMars.offsetWidth / 2, y: boiteMars.offsetTop + boiteMars.offsetHeight / 2, R: boiteMars.offsetWidth / 2 }; }
  function lueur(g, x, y, r, arrets) { if (!(r > 0)) return; var q = g.createRadialGradient(x, y, 0, x, y, r); arrets.forEach(function (a) { q.addColorStop(a[0], a[1]); }); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); }
  function dessinerImpact(t) {
    var W = window.innerWidth, H = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1), g = cvI.getContext('2d');
    if (!impact) return;
    if (cvI.width !== Math.round(W * dpr) || cvI.height !== Math.round(H * dpr)) { cvI.width = Math.round(W * dpr); cvI.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    var dt = t - impact.t0, B = marsRect(), lon = impact.lon - rotMars * 6.2832, nx = Math.sin(lon) * impact.c, nz = Math.cos(lon) * impact.c;
    if (dt > VOL + VIE || nz < 0.05) { impact = null; return; }
    var x = B.x + nx * B.R, y = B.y - impact.y * B.R, u = B.R * 0.058 * impact.taille;   // u : taille de l'explosion
    if (dt < VOL) {   // le vol : il vient de vers nous (il rapetisse), de plus en plus vite
      var p = dt / VOL, f = 1 - Math.pow(p, 1.7), dx = Math.cos(impact.ang), dy = Math.sin(impact.ang);
      var ax = x + dx * impact.L * f, ay = y + dy * impact.L * f, r = (1.6 + 3.4 * f) * impact.taille * B.R / 230, q = Math.min(1, p * 5), tr = (50 + 110 * p) * B.R / 230;
      var gr = g.createLinearGradient(ax, ay, ax + dx * tr, ay + dy * tr); gr.addColorStop(0, 'rgba(255,214,150,' + 0.95 * q + ')'); gr.addColorStop(0.3, 'rgba(255,132,48,' + 0.55 * q + ')'); gr.addColorStop(1, 'rgba(255,80,20,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(ax - dy * r, ay + dx * r); g.lineTo(ax + dx * tr, ay + dy * tr); g.lineTo(ax + dy * r, ay - dx * r); g.fill();
      lueur(g, ax, ay, r * 3.2, [[0, 'rgba(255,190,110,' + 0.8 * q + ')'], [1, 'rgba(255,110,30,0)']]);
      g.fillStyle = 'rgba(92,72,60,' + q + ')'; g.beginPath();
      for (var i = 0; i < 8; i++) { var b = i / 8 * 6.2832 + dt / 260, rr = r * (0.82 + 0.3 * ((i * 37) % 10) / 10); g[i ? 'lineTo' : 'moveTo'](ax + Math.cos(b) * rr, ay + Math.sin(b) * rr); }
      g.fill(); return;
    }
    // L'explosion, posée à plat sur la sphère (écrasée vers le bord du disque).
    var s = (dt - VOL) / 1000, an = Math.atan2(-impact.y, nx), plat = Math.max(0.3, nz);
    g.save(); g.translate(x, y); g.rotate(an); g.scale(plat, 1);
    var cr = Math.max(0, 1 - s / (VIE / 1000));
    lueur(g, 0, 0, u * 0.75, [[0, 'rgba(24,10,6,' + 0.9 * cr * Math.min(1, s * 3) + ')'], [0.6, 'rgba(50,20,10,' + 0.6 * cr * Math.min(1, s * 3) + ')'], [1, 'rgba(50,20,10,0)']]);
    var br = Math.max(0, 1 - s / 4); lueur(g, 0, 0, u * 0.6, [[0, 'rgba(255,120,30,' + 0.9 * br + ')'], [1, 'rgba(255,60,10,0)']]);   // la roche fondue refroidit
    var po = Math.min(1, s * 2) * Math.max(0, 1 - s / 3.4); lueur(g, 0, 0, u * (0.9 + 1.3 * Math.sqrt(s)), [[0, 'rgba(214,150,104,' + 0.7 * po + ')'], [0.6, 'rgba(200,130,86,' + 0.45 * po + ')'], [1, 'rgba(190,120,80,0)']]);
    if (s < 1.1) { var o = s / 1.1; g.strokeStyle = 'rgba(255,226,184,' + 0.7 * (1 - o) + ')'; g.lineWidth = Math.max(0.8, u * 0.12 * (1 - o)); g.beginPath(); g.arc(0, 0, u * (0.3 + 2.1 * Math.sqrt(o)), 0, 6.2832); g.stroke(); }
    g.restore();
    if (s < 1) impact.eclats.forEach(function (e) { var d = u * 2.3 * e.v * Math.sqrt(s), a = 1 - s; g.fillStyle = 'rgba(255,190,110,' + a + ')'; g.beginPath(); g.arc(x + Math.cos(e.a) * d, y + Math.sin(e.a) * d * 0.8 - u * 1.2 * e.v * s * (1 - s) * 2, Math.max(0.6, u * 0.07 * a), 0, 6.2832); g.fill(); });
    if (s < 0.9) { var c = Math.pow(1 - s / 0.9, 1.6); lueur(g, x, y, u * (1.1 + 1.6 * Math.min(1, s * 7)), [[0, 'rgba(255,252,236,' + c + ')'], [0.3, 'rgba(255,206,120,' + 0.85 * c + ')'], [1, 'rgba(255,110,30,0)']]); }
  }
  // Ordinateur lent (moins de 14 images par seconde pendant 15 images) : Mars et le Soleil sont calculés moins finement.
  var lentes = 0;
  function surveiller(dt) {
    if (dt > 400) return;   // onglet caché, page occupée : ne compte pas
    lentes = dt > 70 ? lentes + 1 : Math.max(0, lentes - 1);
    if (lentes >= 15 && window.TMAstres && TMAstres.finesse > 0.4) { TMAstres.finesse = Math.max(0.4, TMAstres.finesse * 0.7); lentes = 0; }
  }
  var derniere = 0, tVu = 0, tFin = 0;
  function boucle(t) {
    if (ecran.style.display !== 'none') {
      dessinerEtoiles(t);
      dessinerFilantes(t);
      placerLune(tLune ? t - tLune : 0); tLune = t;
      // Le temps d'arrière-plan (onglet caché) ne compte pas : au plus 0,25 s par image.
      if (fini && tVu) { secTerra = Math.min(600, secTerra + Math.min(0.25, (t - tVu) / 1000)); if (!tFin) tFin = t; } tVu = t;
      if (t - derniere > 40) {
        if (derniere && fini) surveiller(t - derniere);
        rotMars += TOUR_MARS * Math.min(0.25, derniere ? (t - derniere) / 1000 : 0); derniere = t;
        peindreMars(t); if (soleilGL) soleilGL(t / 1000);
      }
      if (fini && tFin && !impact) {
        if (!prochainImpact) prochainImpact = t + 5000 + Math.random() * 4000;
        if (t > prochainImpact) { prochainImpact = t + 14000 + Math.random() * 12000; if (secTerra < FIN_IMPACTS) lancerImpact(t); }
      }
      dessinerImpact(t);
    } else if (tVu) { tLune = 0; tVu = 0; derniere = 0; secTerra = 0; prochainImpact = 0; impact = null; cvI.width = 1; cvI.height = 1; }
    requestAnimationFrame(boucle);
  }
  if (calme) {
    var fixe = function () { dessinerEtoiles(0); placerLune(0); peindreMars(0); if (soleilGL) soleilGL(0); };
    fixe(); window.addEventListener('resize', fixe); window.addEventListener('load', fixe);
  }
  else requestAnimationFrame(boucle);

  // ---------- Point 48 : tout prêt → on montre ----------
  var montre = false;
  function pret() {
    if (montre) return; montre = true;
    racine.classList.add('tm-pret');
    if (!calme) intro();
  }
  function quandPret() {
    var attentes = [marsPrete, new Promise(function (ok) { if (document.readyState === 'complete') ok(); else window.addEventListener('load', ok); })];
    try { if (document.fonts && document.fonts.ready) attentes.push(document.fonts.ready); } catch (e) { console.warn('[TM]', e); }
    Promise.all(attentes).then(pret, pret);
    setTimeout(pret, 4000);   // jamais bloqué plus de 4 secondes
  }
  quandPret();

  // ---------- Point 80 : arrivée (~2,6 s) ----------
  // Point 88 (habillage 6) : l'arrivée rejoue à CHAQUE chargement de la page (F5 compris) ; la règle « première visite
  // seulement » du point 80 est annulée. La clé tm_accueil_vu n'est plus lue (elle reste écrite, sans effet).
  var LS_VU = 'tm_accueil_vu', DUREE = 4000, fini = true, minuteur = null;
  function premiereVisite() { return true; }
  // Point 114 (habillage 7) : ordre réaliste. 1) Vitesse lumière seule : longues traînées, AUCUN astre visible (tout est
  // « dans » le point de fuite). 2) Décélération : les traînées raccourcissent. 3) À la fin du freinage seulement, le Soleil,
  // Mars et la Lune sortent du point de fuite central : minuscules au centre, ils grossissent et s'écartent jusqu'à leur
  // place. Calcul en perspective (caméra qui avance puis s'arrête) : un astre à la distance D est vu à l'échelle
  // D / (D + reste) ; le plus proche (Mars) grossit le plus vite à la fin, le plus lointain (Soleil) est en place le premier
  // (parallaxe). La Lune suit la même loi (plus d'entrée par le côté), sur sa position d'orbite du moment.
  var T_WARP = 900, T_FREIN = 1150, RESTE0 = 260;
  // Point 132 : fondu des traits (T_FONDU) et zoom du champ d'étoiles (T_ZOOM) ; les astres arrivent PENDANT ce zoom
  // (même départ, même fin), depuis une distance RESTE_Z assez courte pour qu'on les voie grossir pendant tout le zoom.
  var T_FONDU = 200, T_ZOOM = 1000, RESTE_Z = 24;
  var ASTRES = [
    { el: function () { return ciel.querySelector('.ac-soleil'); }, D: 9, lune: false },
    { el: function () { return cvL; }, D: 1.6, lune: true },
    { el: function () { return boiteMars; }, D: 1, lune: false }
  ];
  function poserAstres(reste, alpha) {
    var cx = window.innerWidth / 2, cy = window.innerHeight / 2;
    ASTRES.forEach(function (A) {
      var el = A.el(); if (!el) return;
      var f = A.D / (A.D + reste);
      // Position SANS transformation (offset*) : le ciel couvre tout l'écran, donc offset = position à l'écran.
      var ex = el.offsetLeft + el.offsetWidth / 2, ey = el.offsetTop + el.offsetHeight / 2;
      var k = A.lune ? parseFloat(el.style.getPropertyValue('--ac-lune-k') || '1') || 1 : 1;
      el.style.transform = 'translate(' + ((cx - ex) * (1 - f)).toFixed(1) + 'px,' + ((cy - ey) * (1 - f)).toFixed(1) + 'px) scale(' + (f * k).toFixed(4) + ')';
      el.style.opacity = alpha.toFixed(3);
    });
  }
  // Distance encore à parcourir par les étoiles à l'instant dt (intégrale de la vitesse jusqu'à l'arrêt), en « profondeur ».
  var WARP_K = 3.2;
  function resteWarp(dt) {
    var r = dt < T_WARP ? (T_WARP - dt) / 1000 : 0, pf = Math.min(1, Math.max(0, (dt - T_WARP) / T_FREIN));
    return WARP_K * (r + (T_FREIN / 1000) * Math.pow(1 - pf, 2.7) / 2.7);
  }
  function libererAstres() {
    ASTRES.forEach(function (A) { var el = A.el(); if (el) { el.style.transform = ''; el.style.opacity = ''; } });
  }
  function finir() {
    if (fini) return; fini = true;
    clearTimeout(minuteur);
    vitesse = 0; warpR = null; voile = 1; traitsA = 1; champS = null; champA = 0;
    libererAstres();
    ecran.classList.remove('ac-intro');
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
    var tMenu = (T_WARP + T_ZOOM * 0.8) / 1000, k = 0;
    ecran.style.setProperty('--ac-menu-t', tMenu.toFixed(2) + 's');
    ecran.querySelectorAll('.ac-menu .start-actions .sbtn').forEach(function (b) { b.style.setProperty('--ac-delai', (tMenu + 0.12 + 0.035 * k++).toFixed(3) + 's'); });
    poserAstres(RESTE0, 0);
    ecran.classList.add('ac-intro');
    // Point 126 : première image NOIRE, puis les traînées apparaissent en fondu très court, déjà en mouvement.
    voile = 0; warpR = resteWarp(0); warpV = 1; traitsA = 1; champS = null; champA = 0;
    var t0 = performance.now();
    (function pas(t) {
      if (fini) return;
      var dt = t - t0;
      voile = Math.min(1, dt / 180);
      // 1) Vitesse lumière (traits sur les côtés).
      if (dt < T_WARP) { vitesse = 1.6; warpV = 1; warpR = resteWarp(dt); traitsA = 1; }
      else {
        // 2) Point 132 : les traits s'effacent en fondu court (ils continuent d'avancer, sans s'allonger).
        var pf = (dt - T_WARP) / T_FONDU;
        traitsA = Math.max(0, 1 - pf);
        warpR = traitsA > 0 ? resteWarp(dt) : null; warpV = 1 - Math.min(1, (dt - T_WARP) / T_FREIN);
        vitesse = 0;
        // 3) Zoom rapide du champ d'étoiles fixe (décélère à la fin), et arrivée des astres PENDANT ce zoom.
        var pz = Math.min(1, (dt - T_WARP) / T_ZOOM), ez = 1 - Math.pow(1 - pz, 3);
        champA = Math.min(1, pf); champS = CHAMP_S0 + (1 - CHAMP_S0) * ez;
        poserAstres(RESTE_Z * Math.pow(1 - pz, 2.5), Math.min(1, pz * 4));
        if (pz >= 1) { champS = null; champA = 0; warpR = null; libererAstres(); return; }
      }
      if (dt < T_WARP) poserAstres(RESTE0, 0);
      requestAnimationFrame(pas);
    })(t0);
    document.addEventListener('pointerdown', clic, true);
    document.addEventListener('click', clic, true);
    document.addEventListener('keydown', finir, true);
    minuteur = setTimeout(finir, DUREE);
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
  window.TMAccueilAnime = { finir: finir, vue: vue, partir: partir, calme: calme,
    // Pour les essais : une image fixe de l'accueil à `sec` secondes de terraformation, `dtImpact` ms après le départ d'un astéroïde.
    apercu: function (sec, dtImpact, rot) { secTerra = sec; if (rot !== undefined) rotMars = rot; peindreMars(sec * 1000); if (soleilGL) soleilGL(sec); if (dtImpact !== undefined) { if (!impact) lancerImpact(0); dessinerImpact(dtImpact); } return { webgl: !!marsGL, impact: !!impact }; } };
})();
