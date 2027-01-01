// Point 585 : « Faire un croquis » dans l'Atelier d'images. Une petite surface de dessin au format exact de la zone d'illustration : page blanche,
// ou par-dessus l'image affichée. Chaque forme = un élément voulu ; sa taille et sa place = la taille et la place voulues dans l'illustration.
// Ici : le dessin seulement (formes, sélection, annuler, image et description du plan). L'envoi à OpenAI est dans atelier-images.js.
// Les coordonnées sont des fractions de la surface (0 à 1) : le croquis suit la zone si elle change de hauteur.
(function () {
  'use strict';
  var NOMS = { stylo: 'Trait', ovale: 'Ovale', rect: 'Rectangle', ligne: 'Ligne', texte: 'Étiquette' };
  var OUTILS = [
    ['choisir', 'Sélectionner', 'V', 'Clique une forme pour la déplacer, l’agrandir ou la supprimer ; double-clic pour la nommer', '<path d="M5 3l13 8-6 1.5L9 19z"/>'],
    ['stylo', 'Stylo', 'P', 'Dessin à main levée', '<path d="M4 20l1-4L16 5l3 3L8 19z"/>'],
    ['ovale', 'Ovale', 'O', 'Ovale (touche Maj : cercle)', '<ellipse cx="12" cy="12" rx="9" ry="6.5"/>'],
    ['rect', 'Rectangle', 'R', 'Rectangle (touche Maj : carré)', '<rect x="3.5" y="6" width="17" height="12"/>'],
    ['ligne', 'Ligne', 'L', 'Ligne droite, par exemple l’horizon (touche Maj : bien droite)', '<path d="M4 19L20 5"/>'],
    ['texte', 'Étiquette', 'T', 'Quelques mots à un endroit précis, par exemple « personnage vu de dos »', '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>']
  ];
  var COULEURS = [['#1b1b1b', 'Noir'], ['#ffffff', 'Blanc'], ['#e53935', 'Rouge'], ['#fb8c00', 'Orange'], ['#fdd835', 'Jaune'], ['#43a047', 'Vert'], ['#1e88e5', 'Bleu'], ['#8e24aa', 'Violet']];
  var TRAITS = [[0.004, 'Fin'], [0.008, 'Moyen'], [0.016, 'Épais']];
  var C = null;   // croquis ouvert

  function neuf() { return { fond: 'blanc', formes: [] }; }
  function copie(x) { return JSON.parse(JSON.stringify(x)); }
  function borne(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // ---------- Géométrie ----------
  // Cadre d'une forme en fractions { x, y, w, h }. mesure : largeur d'un texte en fraction (étiquettes).
  function cadre(f, W, H) {
    if (f.t === 'stylo') {
      var xs = f.pts.map(function (p) { return p[0]; }), ys = f.pts.map(function (p) { return p[1]; }), x = Math.min.apply(null, xs), y = Math.min.apply(null, ys);
      return { x: x, y: y, w: Math.max.apply(null, xs) - x, h: Math.max.apply(null, ys) - y };
    }
    if (f.t === 'texte') { var h = corps(W, H), l = Math.max(1, (f.txt || '').length) * h * 0.56 + h * 0.8; return { x: f.x - l / 2 / W, y: f.y - h * 0.75 / H, w: l / W, h: h * 1.5 / H }; }
    return { x: Math.min(f.x, f.x + f.w), y: Math.min(f.y, f.y + f.h), w: Math.abs(f.w), h: Math.abs(f.h) };
  }
  function corps(W, H) { return Math.max(11, Math.min(W, H) * 0.045); }
  function distance(px, py, a, b) {   // d'un point à un segment, en pixels
    var dx = b[0] - a[0], dy = b[1] - a[1], n = dx * dx + dy * dy, t = n ? borne(((px - a[0]) * dx + (py - a[1]) * dy) / n, 0, 1) : 0;
    return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
  }
  function touche(f, x, y, W, H) {
    var c = cadre(f, W, H), m = 8, px = x * W, py = y * H;
    if (f.t === 'ligne') return distance(px, py, [f.x * W, f.y * H], [(f.x + f.w) * W, (f.y + f.h) * H]) < m;
    if (f.t === 'stylo') return f.pts.some(function (p, i) { var q = f.pts[Math.max(0, i - 1)]; return distance(px, py, [q[0] * W, q[1] * H], [p[0] * W, p[1] * H]) < m; });
    return px > c.x * W - m && px < (c.x + c.w) * W + m && py > c.y * H - m && py < (c.y + c.h) * H + m;
  }
  // La forme visée : la plus petite sous la souris (un petit carré dessiné dans un grand reste attrapable).
  function sous(x, y, W, H, garde) {
    var l = C.e.formes.filter(function (f) { return (!garde || garde(f)) && touche(f, x, y, W, H); });
    return l.sort(function (a, b) { var p = cadre(a, W, H), q = cadre(b, W, H); return p.w * p.h - q.w * q.h; })[0] || null;
  }

  // ---------- Dessin ----------
  function tracer(x, f, W, H, halo) {
    var e = Math.max(1.5, (f.e || TRAITS[1][0]) * Math.max(W, H));
    x.beginPath();
    if (f.t === 'stylo') {
      var p = f.pts.map(function (q) { return [q[0] * W, q[1] * H]; });
      x.moveTo(p[0][0], p[0][1]); if (p.length === 1) x.lineTo(p[0][0] + 0.1, p[0][1]);
      for (var i = 1; i < p.length - 1; i++) x.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
      if (p.length > 1) x.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
    } else if (f.t === 'ligne') { x.moveTo(f.x * W, f.y * H); x.lineTo((f.x + f.w) * W, (f.y + f.h) * H); }
    else if (f.t !== 'texte') { var c = cadre(f, W, H); if (f.t === 'rect') x.rect(c.x * W, c.y * H, c.w * W, c.h * H); else x.ellipse((c.x + c.w / 2) * W, (c.y + c.h / 2) * H, c.w * W / 2, c.h * H / 2, 0, 0, 7); }
    if (f.t !== 'texte') {
      x.lineCap = x.lineJoin = 'round';
      if (halo || f.c === '#ffffff') { x.strokeStyle = f.c === '#ffffff' ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.75)'; x.lineWidth = e + Math.max(2, e * 0.8); x.stroke(); }
      x.strokeStyle = f.c; x.lineWidth = e; x.stroke();
    }
    if (f.txt) {
      var b = cadre(f, W, H), h = corps(W, H), tx = (b.x + b.w / 2) * W, ty = (b.y + b.h / 2) * H, dehors = f.t === 'stylo' || f.t === 'ligne';
      if (dehors) ty = b.y * H - h * 0.9 < h ? (b.y + b.h) * H + h : b.y * H - h * 0.9;
      x.font = '600 ' + h + 'px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      var l = x.measureText(f.txt).width + h * 0.8; tx = borne(tx, Math.min(l / 2, W / 2), Math.max(W - l / 2, W / 2));
      x.fillStyle = 'rgba(255,255,255,.88)'; x.fillRect(tx - l / 2, ty - h * 0.7, l, h * 1.4);
      x.fillStyle = '#111'; x.fillText(f.txt, tx, ty);
    }
  }
  // Le croquis entier dans un nouveau canvas : sur blanc, ou sur l'image (im, posée dans le rectangle r en fractions).
  function image(e, W, H, im, r) {
    var c = document.createElement('canvas'); c.width = W; c.height = H; peindre(c.getContext('2d'), e, W, H, im, r); return c;
  }
  function peindre(x, e, W, H, im, r) {
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    var surImage = e.fond === 'image' && im;
    if (surImage) x.drawImage(im, r.x * W, r.y * H, r.w * W, r.h * H);
    e.formes.forEach(function (f) { tracer(x, f, W, H, surImage); });
  }

  // ---------- Description du plan (en anglais, comme toutes les consignes d'image) ----------
  function plan(e) {
    var pc = function (v) { return Math.round(borne(v, 0, 1) * 100) + '%'; }, l = [], traits = 0;
    var formes = e.formes, prises = [];
    var W = 1500, H = 1000;
    // Une étiquette posée dans une forme sans nom la nomme (« ovale » + « personnage vu de dos »).
    function nom(f) {
      if (f.txt) return f.txt;
      var c = cadre(f, W, H), t = formes.filter(function (g) { return g.t === 'texte' && prises.indexOf(g) < 0 && g.x >= c.x && g.x <= c.x + c.w && g.y >= c.y && g.y <= c.y + c.h; })[0];
      if (t) { prises.push(t); return t.txt; }
      return '';
    }
    var taille = function (f) { var c = cadre(f, W, H); return c.w * c.h; };
    formes.filter(function (f) { return f.t === 'rect' || f.t === 'ovale'; }).sort(function (a, b) { return taille(a) - taille(b); }).forEach(function (f) {
      var c = cadre(f, W, H), n = nom(f);
      l.push((n ? '"' + n + '"' : 'an unnamed element (guess it from the drawing, the other labels and the scene)') + ': ' + (f.t === 'rect' ? 'rectangle' : 'oval') + ', centre at ' + pc(c.x + c.w / 2) + ' from the left and ' + pc(c.y + c.h / 2) + ' from the top, ' + pc(c.w) + ' of the image width and ' + pc(c.h) + ' of its height');
    });
    formes.forEach(function (f) {
      var c = cadre(f, W, H);
      if (f.t === 'ligne') l.push((f.txt ? '"' + f.txt + '"' : 'a straight edge or axis (horizon, ground, wall, direction…)') + ': straight line from ' + pc(f.x) + ' left / ' + pc(f.y) + ' top to ' + pc(f.x + f.w) + ' left / ' + pc(f.y + f.h) + ' top');
      if (f.t === 'stylo') { if (f.txt) l.push('"' + f.txt + '": freehand drawing, centre at ' + pc(c.x + c.w / 2) + ' from the left and ' + pc(c.y + c.h / 2) + ' from the top, ' + pc(c.w) + ' of the image width and ' + pc(c.h) + ' of its height'); else traits++; }
      if (f.t === 'texte' && prises.indexOf(f) < 0) l.push('label "' + f.txt + '" at ' + pc(f.x) + ' from the left and ' + pc(f.y) + ' from the top: it names what stands at that spot (or the drawing right next to it)');
    });
    if (traits) l.push('freehand strokes without a name: follow the silhouette, pose or direction they draw');
    return l.map(function (t, i) { return (i + 1) + '. ' + t; }).join('\n');
  }
  function noms(e) { return e.formes.map(function (f) { return f.txt || ''; }).filter(function (t, i, l) { return t && l.indexOf(t) === i; }); }

  // ---------- Fenêtre ----------
  // o : { parent, ratio, image (adresse ou null), place(im) → rectangle en fractions, etat, message, infos(fond) → { style, bouton }, garder(etat, message), generer(etat, message) }
  function ouvrir(o) {
    fermer();
    var e = o.etat ? copie(o.etat) : neuf(); if (!o.etat && o.image) e.fond = 'image'; if (!o.image) e.fond = 'blanc';
    var d = document.createElement('div'); d.className = 'crq'; d.id = 'croquis';
    d.innerHTML = '<div class="crq-haut"><h3>Faire un croquis</h3><div class="crq-fonds"><button type="button" class="atl-chip" data-fond="blanc">Page blanche</button>' +
        '<button type="button" class="atl-chip" data-fond="image"' + (o.image ? '' : ' disabled title="Aucune image affichée dans l’Atelier pour l’instant"') + '>Sur l’image affichée</button></div>' +
        '<button type="button" class="btn btn-g" id="crq-retour" title="Le croquis est gardé : tu peux y revenir">Retour à l’Atelier</button></div>' +
      '<div class="crq-corps"><div class="crq-outils">' + OUTILS.map(function (t) {
        return '<button type="button" data-outil="' + t[0] + '" title="' + t[3] + ' (touche ' + t[2] + ')"><svg viewBox="0 0 24 24" aria-hidden="true">' + t[4] + '</svg><span>' + t[1] + '</span></button>';
      }).join('') + '</div>' +
      '<div class="crq-centre"><div class="crq-barre"><span class="crq-coul">' + COULEURS.map(function (c) { return '<button type="button" data-coul="' + c[0] + '" title="' + c[1] + ' : la couleur sert seulement à te repérer. Pour une couleur voulue, écris-la dans le nom (« voiture rouge »)" style="background:' + c[0] + '"></button>'; }).join('') + '</span>' +
        '<span class="crq-traits">' + TRAITS.map(function (t, i) { return '<button type="button" data-trait="' + t[0] + '" title="Trait ' + t[1].toLowerCase() + '"><i style="height:' + (2 + i * 2) + 'px"></i></button>'; }).join('') + '</span>' +
        '<button type="button" class="atl-mini" id="crq-annuler" title="Annuler (Ctrl+Z)">Annuler</button><button type="button" class="atl-mini" id="crq-refaire" title="Rétablir (Ctrl+Y)">Rétablir</button>' +
        '<button type="button" class="atl-mini" id="crq-vider">Tout effacer</button></div>' +
        '<div class="crq-surface" id="crq-surface"><canvas id="crq-cv"></canvas><input type="text" id="crq-nom" maxlength="60" autocomplete="off" hidden>' + (window.TMMicro && TMMicro.possible() ? '<button type="button" class="as-mic" id="crq-nom-mic" hidden title="Dicter le nom de cet élément : clic pour parler, reclic pour arrêter">🎤</button>' : '') + '</div>' +
        '<div class="atl-prev" id="crq-aide"></div></div>' +
      '<div class="crq-droite"><div class="atl-step"><h4>Éléments du croquis</h4><div id="crq-liste"></div></div>' +
        '<div class="atl-step"><h4>La scène (facultatif)</h4><div class="atl-mic"><textarea id="crq-msg" rows="3" placeholder="Le décor, l’ambiance, l’heure… ex. « nuit froide, lumière bleue des projecteurs »"></textarea>' + (window.TMMicro && TMMicro.possible() ? '<button type="button" class="as-mic" id="crq-msg-mic" title="Dicter la scène : clic pour parler, reclic pour arrêter (ou 5 secondes de silence)">🎤</button>' : '') + '</div></div>' +
        '<div class="atl-step"><div class="atl-prev" id="crq-style"></div><button type="button" class="atl-btn gros tm-paye" id="crq-go"></button><div class="atl-prev">L’illustration arrive dans l’Atelier, en brouillon. Les traits et les étiquettes n’y apparaissent pas.</div></div></div></div>';
    o.parent.appendChild(d);
    C = { o: o, d: d, e: e, outil: 'rect', c: e.fond === 'image' ? '#e53935' : '#1b1b1b', trait: TRAITS[1][0], sel: null, passe: [], futur: [], im: null, r: null };
    var q = function (id) { return d.querySelector(id); };
    C.cv = q('#crq-cv'); C.nom = q('#crq-nom'); q('#crq-msg').value = o.message || '';
    d.querySelectorAll('[data-outil]').forEach(function (b) { b.onclick = function () { outil(b.getAttribute('data-outil')); }; });
    d.querySelectorAll('[data-fond]').forEach(function (b) { b.onclick = function () {
      photo(); C.e.fond = b.getAttribute('data-fond'); var im = C.e.fond === 'image'; if (im && C.c === '#1b1b1b') C.c = '#e53935'; else if (!im && C.c === '#ffffff') C.c = '#1b1b1b'; maj();
    }; });
    d.querySelectorAll('[data-coul]').forEach(function (b) { b.onclick = function () { C.c = b.getAttribute('data-coul'); if (C.sel && C.sel.t !== 'texte') { photo(); C.sel.c = C.c; } maj(); }; });
    d.querySelectorAll('[data-trait]').forEach(function (b) { b.onclick = function () { C.trait = Number(b.getAttribute('data-trait')); if (C.sel && C.sel.t !== 'texte') { photo(); C.sel.e = C.trait; } maj(); }; });
    q('#crq-annuler').onclick = annuler; q('#crq-refaire').onclick = refaire;
    q('#crq-vider').onclick = function () { if (!C.e.formes.length) return; photo(); C.e.formes = []; C.sel = null; maj(); };
    q('#crq-retour').onclick = function () { fermer(); };
    q('#crq-go').onclick = function () {
      finirNom(); if (!C.e.formes.length) return;
      var c = C, m = q('#crq-msg').value.trim(); fermer(); c.o.generer(copie(c.e), m);
    };
    // Point 766 : micro sur « La scène (facultatif) », et sur le nom d'un élément du croquis (le clic sur ce micro ne ferme pas le champ du nom).
    var micScene = q('#crq-msg-mic'); if (micScene) micScene.onclick = function () { TMAssist.dicter(micScene, function (t) { var m = C && C.d.querySelector('#crq-msg'); if (m) TMMicro.ajouter(m, t); }); };
    C.micNom = q('#crq-nom-mic');
    if (C.micNom) {
      C.micNom.addEventListener('mousedown', function (ev) { ev.preventDefault(); ev.stopPropagation(); });   // le champ du nom garde la main
      C.micNom.addEventListener('pointerdown', function (ev) { ev.stopPropagation(); });
      C.micNom.onclick = function (ev) { ev.stopPropagation(); TMAssist.dicter(C.micNom, function (t) { if (C && C.nomme) { C.nom.value = (C.nom.value.trim() ? C.nom.value.trim() + ' ' : '') + t.slice(0, 60); placerNom(); } }); };
    }
    C.nom.addEventListener('blur', function (ev) { if (C && C.micNom && ev.relatedTarget === C.micNom) return; finirNom(); });
    C.nom.addEventListener('input', placerNom);
    brancher(C.cv);
    window.addEventListener('keydown', clavier, true); window.addEventListener('paste', coller, true); window.addEventListener('resize', taille);
    if (o.image) charger(o.image).then(function (im) { if (!C || C.d !== d) return; C.im = im; C.r = o.place(im); peinture(); }, function () { if (C && C.d === d) { C.e.fond = 'blanc'; C.o.image = null; q('[data-fond="image"]').disabled = true; maj(); } });
    taille(); maj();
  }
  function charger(u) { return new Promise(function (ok, ko) { var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function () { ok(im); }; im.onerror = ko; im.src = u; }); }
  function fermer() {
    if (!C) return;
    finirNom(); var c = C, m = c.d.querySelector('#crq-msg').value.trim(); C = null;
    window.removeEventListener('keydown', clavier, true); window.removeEventListener('paste', coller, true); window.removeEventListener('resize', taille);
    c.d.remove(); c.o.garder(copie(c.e), m);
  }
  function outil(t) { finirNom(); C.outil = t; if (t !== 'choisir') C.sel = null; maj(); }
  function photo() { C.passe.push(JSON.stringify(C.e)); if (C.passe.length > 100) C.passe.shift(); C.futur = []; }
  function remettre(de, vers) { finirNom(); if (!de.length) return; vers.push(JSON.stringify(C.e)); C.e = JSON.parse(de.pop()); if (!C.o.image) C.e.fond = 'blanc'; C.sel = null; maj(); }
  function annuler() { remettre(C.passe, C.futur); }
  function refaire() { remettre(C.futur, C.passe); }
  function supprimer(f) { if (!f) return; photo(); C.e.formes = C.e.formes.filter(function (g) { return g !== f; }); if (C.sel === f) C.sel = null; maj(); }

  // La surface occupe la place disponible, au ratio exact de la zone d'illustration.
  function taille() {
    if (!C) return;
    var s = C.d.querySelector('.crq-centre'), l = s.clientWidth - 16, h = s.clientHeight - 90, w = Math.max(120, Math.min(l, h * C.o.ratio)), k = window.devicePixelRatio || 1;
    C.W = Math.round(w); C.H = Math.round(w / C.o.ratio);
    C.cv.style.width = C.W + 'px'; C.cv.style.height = C.H + 'px'; C.cv.width = Math.round(C.W * k); C.cv.height = Math.round(C.H * k); C.k = k;
    peinture(); placerNom();
  }
  function peinture() {
    if (!C || !C.W) return;
    var x = C.cv.getContext('2d'), W = C.W, H = C.H; x.setTransform(C.k, 0, 0, C.k, 0, 0);
    var e = C.nomme ? { fond: C.e.fond, formes: C.e.formes.map(function (f) { if (f !== C.nomme) return f; var g = Object.assign({}, f); g.txt = ''; return g; }) } : C.e;   // le nom en cours de frappe est dans le champ
    peindre(x, e, W, H, C.im, C.r);
    if (C.sel) {
      var c = cadre(C.sel, W, H); x.setLineDash([5, 4]); x.lineWidth = 1; x.strokeStyle = '#E8651A';
      if (C.sel.t !== 'ligne') x.strokeRect(c.x * W - 5, c.y * H - 5, c.w * W + 10, c.h * H + 10);
      x.setLineDash([]); poignees(C.sel).forEach(function (p) { x.fillStyle = '#fff'; x.fillRect(p.x - 4, p.y - 4, 8, 8); x.strokeRect(p.x - 4, p.y - 4, 8, 8); });
    }
  }
  // Poignées : les 4 coins, ou les deux bouts d'une ligne ; aucune pour une étiquette. px, py : le coin opposé, qui ne bouge pas.
  function poignees(f) {
    var W = C.W, H = C.H; if (f.t === 'texte') return [];
    if (f.t === 'ligne') return [{ x: f.x * W, y: f.y * H, bout: 0 }, { x: (f.x + f.w) * W, y: (f.y + f.h) * H, bout: 1 }];
    var c = cadre(f, W, H), g = c.x * W - 5, d = (c.x + c.w) * W + 5, h = c.y * H - 5, b = (c.y + c.h) * H + 5;
    return [{ x: g, y: h, fx: c.x + c.w, fy: c.y + c.h }, { x: d, y: h, fx: c.x, fy: c.y + c.h }, { x: g, y: b, fx: c.x + c.w, fy: c.y }, { x: d, y: b, fx: c.x, fy: c.y }];
  }
  function maj() {
    var d = C.d, n = C.e.formes.length;
    d.querySelectorAll('[data-outil]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-outil') === C.outil); });
    d.querySelectorAll('[data-fond]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-fond') === C.e.fond); });
    d.querySelectorAll('[data-coul]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-coul') === C.c); });
    d.querySelectorAll('[data-trait]').forEach(function (b) { b.classList.toggle('on', Number(b.getAttribute('data-trait')) === C.trait); });
    d.querySelector('#crq-annuler').disabled = !C.passe.length; d.querySelector('#crq-refaire').disabled = !C.futur.length; d.querySelector('#crq-vider').disabled = !n;
    var i = C.o.infos(C.e.fond); d.querySelector('#crq-style').textContent = i.style;
    var g = d.querySelector('#crq-go'); g.innerHTML = i.bouton; g.disabled = !n; g.title = n ? '' : 'Dessine d’abord au moins une forme';
    d.querySelector('#crq-aide').textContent = C.outil === 'choisir' ? 'Glisse une forme pour la déplacer, un coin pour l’agrandir. Double-clic : la nommer. Suppr : l’enlever.'
      : C.outil === 'texte' ? 'Clique à l’endroit voulu, puis écris quelques mots.'
      : C.outil === 'stylo' ? 'Dessine à main levée : une silhouette, un relief, une direction…'
      : 'Trace à la taille et à la place voulues dans l’illustration, puis dis ce que c’est.';
    C.cv.style.cursor = C.outil === 'choisir' ? 'default' : C.outil === 'texte' ? 'text' : 'crosshair';
    liste(); peinture();
  }
  function liste() {
    var L = C.d.querySelector('#crq-liste'), formes = C.e.formes.filter(function (f) { return f.t !== 'stylo' || f.txt || f === C.sel; }), autres = C.e.formes.length - formes.length;
    L.innerHTML = formes.map(function (f, i) {
      return '<div class="crq-el' + (f === C.sel ? ' on' : '') + '" data-el="' + i + '"><i style="background:' + (f.c || '#888') + '"></i><button type="button" class="crq-lib' + (f.txt ? '' : ' vide') + '" title="Changer le nom">' + esc(f.txt || NOMS[f.t] + ' : c’est quoi ?') + '</button><button type="button" class="crq-sup" title="Enlever">✕</button></div>';
    }).join('') + (autres ? '<div class="atl-prev">+ ' + autres + ' trait' + (autres > 1 ? 's' : '') + ' au stylo</div>' : '') + (C.e.formes.length ? '' : '<div class="atl-prev">Rien encore. Trace un rectangle là où tu veux une voiture, un ovale là où tu veux un personnage…</div>');
    L.querySelectorAll('[data-el]').forEach(function (b) {
      var f = formes[Number(b.getAttribute('data-el'))];
      b.querySelector('.crq-lib').onclick = function () { finirNom(); if (C.e.formes.indexOf(f) < 0) return; C.outil = 'choisir'; C.sel = f; maj(); nommer(f); };
      b.querySelector('.crq-sup').onclick = function () { finirNom(); supprimer(f); };
    });
  }

  // ---------- Nom d'une forme : écrit directement sur le croquis ----------
  function nommer(f, neuve) {
    C.nomme = f; C.nomNeuf = !!neuve; C.nom.value = f.txt || ''; C.nom.hidden = false;
    C.nom.placeholder = f.t === 'texte' ? 'ex. personnage vu de dos' : 'C’est quoi ? ex. une voiture'; placerNom(); peinture(); C.nom.focus(); C.nom.select();
  }
  function placerNom() {
    if (!C || !C.nomme) return;
    var c = cadre(C.nomme, C.W, C.H), l = borne((C.nom.value || C.nom.placeholder).length * 7.6 + 24, 120, Math.max(120, C.W - 8));
    var gauche = borne((c.x + c.w / 2) * C.W - l / 2, 0, Math.max(0, C.W - l)), haut = borne((c.y + c.h / 2) * C.H - 14, 0, C.H - 28);
    C.nom.style.width = l + 'px'; C.nom.style.left = gauche + 'px'; C.nom.style.top = haut + 'px';
    if (C.micNom) { C.micNom.hidden = false; C.micNom.style.left = (gauche + l + 34 <= C.W ? gauche + l + 4 : Math.max(0, gauche - 34)) + 'px'; C.micNom.style.top = haut + 'px'; }
  }
  function finirNom() {
    if (!C || !C.nomme) return;
    var f = C.nomme, t = C.nom.value.trim(); C.nomme = null; C.nom.hidden = true;
    if (C.micNom) { C.micNom.hidden = true; if (window.TMMicro && TMMicro.actif() === C.micNom) TMMicro.arreter(); }
    if (t !== (f.txt || '')) { if (!C.nomNeuf) photo(); f.txt = t; }
    // Étiquette posée dans une forme sans nom : elle la nomme.
    var dans = f.t === 'texte' && t && C.nomNeuf && sous(f.x, f.y, C.W, C.H, function (g) { return (g.t === 'rect' || g.t === 'ovale') && !g.txt; });
    if (dans) { dans.txt = t; C.e.formes = C.e.formes.filter(function (g) { return g !== f; }); C.sel = dans; }
    if (f.t === 'texte' && !t) { C.e.formes = C.e.formes.filter(function (g) { return g !== f; }); if (C.sel === f) C.sel = null; if (C.nomNeuf) C.passe.pop(); }
    maj();
  }

  // ---------- Souris (ou doigt, ou stylet) ----------
  function brancher(cv) {
    var g = null;
    function pt(ev) { var r = cv.getBoundingClientRect(); return [borne((ev.clientX - r.left) / r.width, 0, 1), borne((ev.clientY - r.top) / r.height, 0, 1)]; }
    cv.addEventListener('pointerdown', function (ev) {
      if (ev.button) return; ev.preventDefault(); finirNom(); C.nom.blur();
      try { cv.setPointerCapture(ev.pointerId); } catch (e) { console.warn('[TM]', e); }
      var p = pt(ev), W = C.W, H = C.H, f = null;
      var pg = C.sel && poignees(C.sel).filter(function (k) { return Math.abs(k.x - p[0] * W) < 9 && Math.abs(k.y - p[1] * H) < 9; })[0];
      if (pg) { photo(); g = { mode: 'taille', f: C.sel, p: pg, d: copie(C.sel), c: cadre(C.sel, W, H) }; return; }
      if (C.outil === 'choisir') {
        f = sous(p[0], p[1], W, H); C.sel = f; if (f) g = { mode: 'bouge', f: f, d: copie(f), p: p, fait: false }; maj(); return;
      }
      photo();
      if (C.outil === 'texte') { f = { t: 'texte', x: p[0], y: p[1], txt: '' }; C.e.formes.push(f); C.sel = f; g = { mode: 'texte', f: f }; return; }
      f = C.outil === 'stylo' ? { t: 'stylo', pts: [p], c: C.c, e: C.trait } : { t: C.outil, x: p[0], y: p[1], w: 0, h: 0, c: C.c, e: C.trait };
      C.sel = null; C.e.formes.push(f); g = { mode: 'trace', f: f, p: p }; peinture();
    });
    cv.addEventListener('pointermove', function (ev) {
      if (!g || !C) return; var p = pt(ev), W = C.W, H = C.H, f = g.f, d = g.d;
      if (g.mode === 'trace' && f.t === 'stylo') { var u = f.pts[f.pts.length - 1]; if (Math.hypot((p[0] - u[0]) * W, (p[1] - u[1]) * H) > 2.5) f.pts.push(p.map(function (v) { return Math.round(v * 1e4) / 1e4; })); }
      else if (g.mode === 'trace') { var t = droit(f.t, p[0] - f.x, p[1] - f.y, ev.shiftKey); f.w = t[0]; f.h = t[1]; }
      else if (g.mode === 'bouge') {
        var c = cadre(d, W, H), dx = borne(p[0] - g.p[0], -c.x, Math.max(-c.x, 1 - c.x - c.w)), dy = borne(p[1] - g.p[1], -c.y, Math.max(-c.y, 1 - c.y - c.h));
        if (!g.fait) { if (Math.hypot((p[0] - g.p[0]) * W, (p[1] - g.p[1]) * H) < 3) return; photo(); g.fait = true; }
        if (f.t === 'stylo') f.pts = d.pts.map(function (q) { return [q[0] + dx, q[1] + dy]; }); else { f.x = d.x + dx; f.y = d.y + dy; }
      } else if (g.mode === 'taille') {
        if (f.t === 'ligne') {
          if (g.p.bout) { var v = droit('ligne', p[0] - f.x, p[1] - f.y, ev.shiftKey); f.w = v[0]; f.h = v[1]; } else { f.x = p[0]; f.y = p[1]; f.w = d.x + d.w - p[0]; f.h = d.y + d.h - p[1]; }
        } else {
          var w = p[0] - g.p.fx, h = p[1] - g.p.fy, m = droit(f.t, w, h, ev.shiftKey);
          if (f.t === 'stylo') {
            var nx = Math.min(g.p.fx, g.p.fx + w), ny = Math.min(g.p.fy, g.p.fy + h), kx = g.c.w ? Math.abs(w) / g.c.w : 1, ky = g.c.h ? Math.abs(h) / g.c.h : 1;
            f.pts = d.pts.map(function (q) { return [nx + (q[0] - g.c.x) * kx, ny + (q[1] - g.c.y) * ky]; });
          } else { f.x = g.p.fx; f.y = g.p.fy; f.w = m[0]; f.h = m[1]; }
        }
      }
      peinture();
    });
    function fin() {
      if (!g || !C) { g = null; return; } var f = g.f, m = g.mode; g = null;
      if (m === 'texte') { nommer(f, true); return; }
      if (m === 'trace' && f.t !== 'stylo') {
        // Un simple clic (forme minuscule) ne laisse rien.
        if (Math.hypot(f.w * C.W, f.h * C.H) < 8) { C.e.formes.pop(); C.passe.pop(); maj(); return; }
        C.sel = f; maj(); if (f.t !== 'ligne') nommer(f, true); return;
      }
      maj();
    }
    cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
    cv.addEventListener('dblclick', function (ev) { var p = pt(ev), f = C.outil === 'choisir' && sous(p[0], p[1], C.W, C.H); if (f) { C.sel = f; maj(); nommer(f); } });
  }
  // Touche Maj : cercle, carré ; ligne horizontale, verticale ou à 45°.
  function droit(t, w, h, maj) {
    if (!maj) return [w, h];
    var x = w * C.W, y = h * C.H;
    if (t === 'ligne') { var a = Math.round(Math.atan2(y, x) / (Math.PI / 4)) * Math.PI / 4, l = Math.hypot(x, y); return [Math.cos(a) * l / C.W, Math.sin(a) * l / C.H]; }
    var m = Math.max(Math.abs(x), Math.abs(y)); return [(x < 0 ? -m : m) / C.W, (y < 0 ? -m : m) / C.H];
  }
  // Tant que le croquis est ouvert, les touches sont pour lui (Suppr ou Ctrl+Z n'atteignent jamais la carte).
  function coller(e) { if (C && !/^(INPUT|TEXTAREA)$/.test((e.target && e.target.tagName) || '')) e.stopImmediatePropagation(); }
  function clavier(e) {
    if (!C) return;
    var t = e.target, saisie = t && /^(INPUT|TEXTAREA)$/.test(t.tagName), k = e.key, ctrl = e.ctrlKey || e.metaKey;
    e.stopImmediatePropagation();
    if (saisie) {
      if (t === C.nom && (k === 'Enter' || k === 'Escape')) { e.preventDefault(); if (k === 'Escape') t.value = C.nomme && C.nomme.txt || ''; finirNom(); t.blur(); }
      else if (k === 'Escape') t.blur();
      else if (t === C.nom && ctrl && k.toLowerCase() === 'z' && !t.value) { e.preventDefault(); annuler(); }
      return;
    }
    if (ctrl) {
      var l = k.toLowerCase(); if (l === 'z') { e.preventDefault(); if (e.shiftKey) refaire(); else annuler(); } else if (l === 'y') { e.preventDefault(); refaire(); }
      return;
    }
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); supprimer(C.sel); return; }
    if (k === 'Escape') { e.preventDefault(); if (C.sel) { C.sel = null; maj(); } else fermer(); return; }
    var o = OUTILS.filter(function (x) { return x[2] === k.toUpperCase(); })[0]; if (o && !e.altKey) { e.preventDefault(); outil(o[0]); }
  }

  window.TMCroquis = { ouvrir: ouvrir, fermer: fermer, image: image, plan: plan, noms: noms, ouvert: function () { return !!C; }, etat: function () { return C && copie(C.e); } };
})();
