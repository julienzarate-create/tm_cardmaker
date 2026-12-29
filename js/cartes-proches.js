"use strict";
// ============================================================
// CARTES OFFICIELLES PROCHES ET CARTES CITÉES PAR LES AVIS (points 253 et 254, 22 décembre 2026)
// ============================================================
// - TMProches.trouver(nom) : la carte officielle qui porte ce nom, même approché (« Bactéries GHG » → Bactéries Productrices
//   de GES, « Améliorateur de virus » → Améliorateurs de Virus). null si aucune n'est assez ressemblante.
// - TMProches.citees(synthese) : les cartes officielles nommées dans un avis. L'avis en donne la liste (champ « cartes » :
//   nom écrit dans l'avis + nom anglais exact) ; un ancien avis est relu mot à mot.
// - TMProches.liste(r) : la liste « Cartes officielles proches » (points 475 et 476), du même genre que la carte (projet, Prélude ou
//   corporation). Carte projet : a) les 3 cartes au MÊME PRIX dont l'effet est le plus proche, b) les cartes à l'effet très proche à un
//   autre prix. Une carte citée par un avis n'est gardée que si elle entre dans a ou b. TMProches.noter(r) : ressemblance de chaque carte.
//   Points 521 à 523 (26 décembre) : acier et titane sont de la même famille (moitié des points) ; un badge identique et « 1 PV par badge X »
//   comptent ; même badge et mêmes PV par badge = jamais écartée ; « production par badge » = clé « b:prod_…:badge » ; une carte qui
//   contient mon effet et en fait plus est proche elle aussi (o.plus : « contient ton effet et plus », ou « une bonne partie » sous 85 %).
//   Point 533 (26 décembre) : en plus, jusqu'à 4 cartes des fichiers Excel branchés (groupe « fan ») ; elles n'entrent jamais dans les avis.
// - TMProches.trois() : les cartes comparées à la carte affichée (points 325 et 339), les mêmes pour les deux avis : { cartes, cout } ;
//   cartes[0] = prérequis semblable et mêmes effets ; cartes[1] = même genre d'effets à son prix actuel ; les suivantes = une carte par
//   prix voisin : l'avis (puis le site) prend celle du prix qu'il propose. Toujours trois cartes différentes.
//   TMProches.consigneProches(ch) = leurs vraies données jointes à la demande d'avis ; TMProches.completer(synthese, ch) = la réponse
//   (champ « proches ») rangée avec les cartes du site ; TMProches.encadre(synthese) = l'encadré du « Pourquoi ? ».
// - TMProches.lier(zone, synthese) : chaque carte nommée dans l'avis affiché devient un lien vers la carte officielle.
// - Point 643 (28 décembre 2026) : ce lien ouvre la carte sur place, dans une fenêtre (ensonc.com).
// - Point 649 : carte absente d'ensonc.com = son image chez hadronikle, sinon la fiche simplifiée (js/fiche-officielle.js).
(function () {
  var N_PRIX_EGAL = 3, N_PROCHES = 9, BOITES = { 'Base': 1, 'Prélude': 1, 'Prélude 2': 1, 'Vénus': 1, 'Colonies': 1, 'Turmoil': 1, 'Promo': 1 };
  // Autres noms français courants (traductions différentes de la même carte).
  var AUTRES = { 'Regolith Eaters': ['Mangeurs de régolithe', 'Bactéries mangeuses de régolithe'], 'GHG Producing Bacteria': ['Bactéries GHG', 'Bactéries à effet de serre'],
    'Nitrite Reducing Bacteria': ['Bactéries réductrices de nitrites'], 'Extreme-Cold Fungus': ['Champignon des grands froids'], 'Symbiotic Fungus': ['Champignon symbiotique'] };
  var VIDES = /^(?:de|des|du|la|le|les|un|une|et|en|sur|aux|au|the|of|and|from|to|for)$/, SYN = { ghg: 'ges' };
  var _base = null;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  // Même longueur que le texte d'origine (une lettre pour une lettre) : la position trouvée sert à poser le lien.
  function plat(t) { return String(t || '').replace(/[\s\S]/g, function (c) { var d = c.normalize('NFD').charAt(0).toLowerCase(); return d === '’' || d === '‘' ? "'" : /\s/.test(d) ? ' ' : d; }); }
  function net(t) { return plat(t).replace(/[^a-z0-9]+/g, ' ').trim(); }
  // Débuts des mots utiles : singulier, pluriel et accords se valent.
  function mots(t) { var o = {}; net(t).split(' ').forEach(function (m) { if (m.length > 1 && !VIDES.test(m)) { m = SYN[m] || m; o[m.slice(0, 6).replace(/s$/, '')] = 1; } }); return Object.keys(o); }
  function base() {
    if (_base) return _base;
    var l = (window.TM_OFFICIAL_CARDS || []).filter(function (c) { return BOITES[c.m]; }), df = {}, exact = {}, noms = [];
    l.forEach(function (c) {
      var vus = {};
      [c.f, c.n].concat(AUTRES[c.n] || []).filter(Boolean).forEach(function (n) {
        var k = net(n), m = mots(n); if (!k) return;
        if (!exact[k]) exact[k] = c;
        noms.push({ c: c, k: k, m: m }); m.forEach(function (x) { vus[x] = 1; });
      });
      Object.keys(vus).forEach(function (x) { df[x] = (df[x] || 0) + 1; });
    });
    // Un mot rare (« régolithe ») compte bien plus qu'un mot fréquent (« bactéries »).
    return (_base = { exact: exact, noms: noms, poids: function (m) { return Math.log(1 + l.length / (df[m] || 0.5)); } });
  }
  function trouver(nom, seuil) {
    var b = base(), k = net(nom); if (!k) return null;
    if (b.exact[k]) return b.exact[k];
    var m = mots(nom), best = null, sc = 0; if (!m.length) return null;
    function somme(l) { return l.reduce(function (a, x) { return a + b.poids(x); }, 0); }
    var pm = somme(m);
    b.noms.forEach(function (n) {
      var commun = n.m.filter(function (x) { return m.indexOf(x) >= 0; }); if (!commun.length) return;
      var s = 2 * somme(commun) / (pm + somme(n.m)); if (s > sc) { sc = s; best = n.c; }
    });
    return sc >= (seuil || 0.6) ? best : null;
  }
  function textes(o, out, cle) {
    if (typeof o === 'string') out.push(o);
    else if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { if (k !== 'appliquer' && k !== 'cartes' && k !== 'carte' && k !== 'role' && k !== 'valeur') textes(o[k], out, k); });
    return out;
  }
  // Noms officiels écrits en toutes lettres dans un texte (deux mots au moins : « Vers » ou « Mine » sont aussi des mots courants).
  function reperer(t) {
    var p = ' ' + plat(t).replace(/[^a-z0-9]/g, ' ') + ' ', out = [];
    base().noms.forEach(function (n) {
      if (n.k.indexOf(' ') < 0) return;
      var re = new RegExp(' ' + n.k.split(' ').join(' +') + '(?= )', 'g'), m;
      while ((m = re.exec(p))) out.push({ d: m.index, f: m.index + m[0].length - 1, c: n.c });
    });
    return out;
  }
  // Cartes officielles nommées dans un avis : [{ c: carte, noms: [écritures] }].
  function citees(s) {
    var out = [];
    if (!s) return out;
    function ajouter(c, nom) {
      if (!c) return;
      var e = out.filter(function (x) { return x.c === c; })[0]; if (!e) out.push(e = { c: c, noms: [] });
      if (nom && e.noms.indexOf(nom) < 0) e.noms.push(nom);
    }
    var liste = Array.isArray(s.cartes) ? s.cartes : null;
    (liste || []).forEach(function (x) { if (x) ajouter(trouver(x.anglais, 0.8) || trouver(x.cite), String(x.cite || '').trim()); });
    textes(s, []).forEach(function (t) {
      reperer(t).forEach(function (r) { ajouter(r.c, t.slice(r.d, r.f)); });
      // Ancien avis (sans liste) : un nom entre guillemets peut être une carte écrite autrement.
      if (!liste) t.replace(/«\s*([^«»]{3,50}?)\s*»/g, function (tout, nom) { ajouter(trouver(nom, 0.72), nom); });
    });
    return out;
  }
  // ---------- Point 643 : une seule source pour voir une carte officielle, ensonc.com, dans une fenêtre sur place ----------
  // Le numéro d'une carte y est presque toujours le nôtre (champ u). Ici : seulement les exceptions ('' = la carte n'existe pas sur ce site).
  var ENSONC = 'https://ensonc.com/terraformingmars/', NUMEROS = {"Aphrodite": "CORP13", "Arcadian Communities": "CORP18", "Aridor": "CORP26", "Arklight": "CORP27", "AstroDrill": "CORP39", "Beginner Corporation": "CORP00", "Celestic": "CORP14", "Cheung Shing MARS": "CORP21", "CrediCor": "CORP01", "Diaspora Movement": "T04", "EcoTec": "CORP41", "Ecoline": "CORP02", "Factorum": "CORP36", "Floyd Continuum": "", "Heather": "088", "Helion": "CORP03", "Interplanetary Cinematics": "CORP04", "Inventrix": "CORP05", "Kuiper Cooperative": "CORP46", "Lakefront Resorts": "CORP31", "Manutech": "CORP15", "Mining Guild": "CORP06", "Mons Insurance": "CORP37", "Morning Star Inc.": "CORP16", "New Holland": "", "Nirgal Enterprises": "CORP42", "Palladin Shipping": "CORP43", "Pharmacy Union": "CORP40", "Philares": "CORP38", "PhoboLog": "CORP07", "Point Luna": "CORP22", "PolderTECH Dutch": "", "Polyphemos": "CORP28", "Pristar": "CORP32", "Public Plans": "", "Recyclon": "CORP19", "Robinson Industries": "CORP23", "Saturn Systems": "CORP11", "Septem Tribus": "", "Shipment to Earth": "", "Spire": "CORP45", "Splice": "CORP20", "Stormcraft Incorporated": "CORP30", "Teractor": "CORP12", "TerraLabs Research": "CORP34", "Tharsis Republic": "CORP08", "ThorGate": "CORP09", "Tycho Magnetics": "CORP47", "United Nations Mars Initiative": "CORP10", "Utopia Invest": "CORP35", "Valley Trust": "CORP24", "Viron": "CORP17", "Boom Town": "", "Sterling Vents": ""};
  function numero(c) { return NUMEROS[c.n] !== undefined ? NUMEROS[c.n] : c.u || ''; }
  // Point 649 : cartes absentes d'ensonc.com que hadronikle possède : [page du site (?card=…), image].
  var HADRO = 'https://tm.hadronikle.com/?card=', HADRO_IMG = 'https://cards.hadronikle.com/', HADRO_CARTES = { 'Boom Town': ['prelude-promo-x80-boom-town', 'preludes/Prelude & Promo - X80 - Boom Town.jpg'],
    'Sterling Vents': ['promo-x79-sterling-vents', 'projects/Promo - X79 - Sterling Vents.png'], 'Septem Tribus': ['turmoil-septem-tribus', 'corporations/Turmoil - Septem Tribus.png'] };
  function url(c) { var i = numero(c), h = HADRO_CARTES[c.n]; return i ? ENSONC + 'card-selection#' + encodeURIComponent(i) : h ? HADRO + h[0] : TMFiche.recherche(c); }
  function fiche(c) { return TMFiche.html(c, profilOfficiel(c)) + '<p class="off-pied"><a class="off-chercher" href="' + esc(TMFiche.recherche(c)) + '" target="_blank" rel="noopener">Chercher une image</a></p><p class="off-pied off-pourquoi">Carte non disponible sur ensonc.com ni hadronikle : fiche visuelle simplifiée.</p>'; }
  function fermer() { var v = document.getElementById('off-voir'); if (v) v.remove(); document.removeEventListener('keydown', clavier, true); }
  function clavier(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fermer(); } }
  // Point 644 : la fenêtre se déplace et s'agrandit comme celles des avis (js/interface/fenetres-avis.js), à côté de la carte en cours ; le
  // reste du site reste utilisable. La carte (320 × 384 chez ensonc.com) suit la taille de la fenêtre.
  var CARTE_L = 320, CARTE_H = 384;
  function ajuster(cadre, f) { var z = Math.min(cadre.clientWidth / CARTE_L, cadre.clientHeight / CARTE_H); f.style.transform = 'translate(' + Math.round((cadre.clientWidth - CARTE_L * z) / 2) + 'px, 0) scale(' + z + ')'; }
  // Le cadre est fermé à tout le reste du site ; s'il ne répond pas, le lien du bas ouvre la même carte dans un onglet.
  function image(c) {
    var i = numero(c), h = !i && HADRO_CARTES[c.n];
    return i ? '<div class="off-cadre"><p class="off-msg">Chargement de la carte…</p><iframe title="Carte officielle" sandbox="allow-scripts allow-same-origin" referrerpolicy="no-referrer" scrolling="no" src="' + esc(url(c)) + '"></iframe></div><p class="off-pied">Carte en anglais. <a href="' + esc(url(c)) + '" target="_blank" rel="noopener">Ouvrir sur ensonc.com</a></p>'
      : h ? '<div class="off-cadre"><p class="off-msg">Chargement de la carte…</p><img class="off-img" alt="Carte officielle ' + esc(nom(c)) + '" referrerpolicy="no-referrer"></div><p class="off-pied">Carte en anglais. <a href="' + esc(url(c)) + '" target="_blank" rel="noopener">Ouvrir sur hadronikle.com</a></p>'
      : '<div class="off-fiche">' + fiche(c) + '</div>';
  }
  // La carte officielle dans une autre fenêtre du site (point 682 : les deux cartes en doublon côte à côte).
  function montrerDans(zone, c) { zone.innerHTML = image(c); animer(zone, c); }
  function voir(c) {
    fermer(); var v = document.createElement('div'); v.id = 'off-voir'; v.className = 'tm-cote'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-label', 'Carte officielle ' + nom(c));
    v.innerHTML = '<div class="modal off-boite"><button type="button" class="fen-x" title="Fermer (Échap)" aria-label="Fermer">✕</button><h3>' + esc(nom(c)) + '</h3>' +
      image(c) + '</div>';
    v.onclick = function (e) { if (e.target === v || e.target.closest('button')) fermer(); };
    document.body.appendChild(v); document.addEventListener('keydown', clavier, true); v.querySelector('button').focus();
    if (window.TMFenetresAvis) TMFenetresAvis.brancher('off');
    animer(v, c);
  }
  function animer(v, c) {
    var h = !numero(c) && HADRO_CARTES[c.n], g = v.querySelector('.off-img');
    if (g) {
      // Image lourde (jusqu'à 8 Mo) : elle s'affiche au fur et à mesure. Carte couchée (Prélude, corporation) : fenêtre moins haute.
      g.onload = function () { g.classList.add('la'); if (g.naturalWidth > g.naturalHeight) g.parentNode.style.aspectRatio = g.naturalWidth + ' / ' + g.naturalHeight, g.parentNode.style.height = 'auto'; };
      g.onerror = function () { var d = document.createElement('div'); d.className = 'off-fiche'; d.innerHTML = fiche(c); v.querySelector('.off-pied').remove(); g.parentNode.replaceWith(d); };
      g.src = HADRO_IMG + h[1].split('/').map(encodeURIComponent).join('/'); return;
    }
    var f = v.querySelector('iframe'), m = v.querySelector('.off-msg'); if (!f) return;
    ajuster(f.parentNode, f); if (window.ResizeObserver) new ResizeObserver(function () { ajuster(f.parentNode, f); }).observe(f.parentNode);
    f.onload = function () { f.classList.add('la'); };
    setTimeout(function () { if (!f.classList.contains('la')) m.textContent = 'La carte ne s’affiche pas. Utilise le lien « Ouvrir sur ensonc.com » en dessous.'; }, 8000);
  }
  // Ctrl + clic ou clic du milieu : nouvel onglet, comme tout lien.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-off]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    var c = parNom(a.getAttribute('data-off')); if (c) { e.preventDefault(); voir(c); }
  });
  function nom(c) { return c.f || c.n; }
  function lien(c, texte) { if (c.fan) return TMSeriesExcel.lienCarte(c, texte); return '<a class="tm-carte-off" data-off="' + esc(c.n) + '" href="' + esc(url(c)) + '" target="_blank" rel="noopener" title="Voir la carte officielle « ' + esc(nom(c)) + ' »">' + esc(texte || nom(c)) + '</a>'; }
  function synthese(k) { var a = k === 'gpt' ? window.TMAvisGPT && TMAvisGPT.avis() : TMBalance.avis(); return a && a.synthese; }
  // ---------- Ce que fait une carte, avec les quantités (point 475) ----------
  // La base ne dit que « production de M€ » : le nombre est lu dans le texte de la carte, français ou anglais. { élément: quantité }, avec
  // « a: » devant ce que rapporte une ACTION ou un effet permanent (à chaque fois), sans rien devant ce qui se gagne une seule fois.
  var RES = { megacredits: 'm€|m\\$', steel: 'aciers?|steel', titanium: 'titanes?|titanium', plants: 'plantes?|plants?', energy: '[eé]nergies?|energy', heat: 'chaleurs?|heat' };
  var POSES = { ocean: 'oc[eé]ans?', greenery: 'for[eê]ts?|greenery', city: 'cit[eé]s?|city|cities', colony: 'colon(?:ies?|y)' }, PISTES = { temperature: 'temp[eé]rature', oxygen: 'oxyg[eè]ne?', venus: 'v[eé]nus', tr: 'nt|tr' };
  var SUR_CARTE = { res_microbe: 'microbes?', res_animal: 'anim(?:al|als|aux)', res_floater: 'flotteurs?|floaters?', res_science: 'ressources? science|science resources?' };
  var CHIFFRES = { un: 1, une: 1, a: 1, an: 1, one: 1, two: 2, deux: 2, three: 3, trois: 3, four: 4 }, Q = '(\\d+|une?|an?|one|two|three|four|deux|trois)';
  var BADGES = [['joviens?|jovian', 'jovian'], ['terre|earth', 'earth'], ['espace|space', 'space'], ['science', 'science'], ['construction|building', 'building'], ['[eé]nergie|power|energy', 'power'], ['plantes?|plant', 'plant'], ['microbes?', 'microbe'], ['animal|animaux', 'animal'], ['v[eé]nus', 'venus'], ['cit[eé]s?|city', 'city'], ['[eé]v[eé]nements?|event', 'event']];
  function badge(t) { return t === 'energy' ? 'power' : t; }
  function chiffre(x) { return CHIFFRES[x] || Number(x) || 1; }
  function chaque(t, motif, f) { var re = new RegExp(motif, 'g'), m; while ((m = re.exec(t))) { f(m); if (!m[0]) re.lastIndex++; } }
  function lireTexte(texte, out, devant) {
    var t = String(texte || '').toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
    function plus(k, n) { k = devant + k; out[k] = (out[k] || 0) + n; }
    // « Retirez 2 microbes de cette carte pour augmenter l'oxygène » : un prix payé avec ses propres ressources, pas une attaque.
    t = t.replace(/(?:retirez|remove) [^.]*?(?:cette carte|this card|here|d'ici) (?:pour|to) /g, ' ');
    t = t.replace(/(?:diminuez|decrease) (?:n'importe quelle|any)[^.]*/g, ' ').replace(/(?:retirez|remove|volez|steal)[^.]*/g, ' ');   // subi par un adversaire
    // Point 522 : « … de 1 pour chaque badge Terre », « 1 PV par badge Jovien » : gain par badge, « b:gain:badge » (par groupe de 2 : la moitié).
    if (!devant) {
      var PAR = "[^.]{0,20}? (?:pour chaque|par|for each|per|for every) (?:groupes? de )?(?:(\\d+) )?(?:badges? )?(" + BADGES.map(function (b) { return b[0]; }).join('|') + ')(?: tags?)?(?![a-zé])';
      var parBadge = function (motif, f) { t = t.replace(new RegExp(motif + PAR, 'g'), function (tout) { if (!/badge|tag/.test(tout)) return tout; var g = [].slice.call(arguments, 1, -2), nb = g[g.length - 2], b = BADGES.filter(function (x) { return new RegExp('^(?:' + x[0] + ')$').test(g[g.length - 1]); })[0]; f(g, function (k, n) { plus('b:' + k + ':' + b[1], n / (Number(nb) || 1)); }); return ' '; }); };
      var chacune = function (texte, f) { Object.keys(RES).forEach(function (r) { if (new RegExp('(?:^|[^a-zé])(?:' + RES[r] + ')(?![a-zé])').test(texte)) f(r); }); };
      parBadge("productions? (?:de |d')([^.]*?) de (\\d+)", function (g, ok) { chacune(g[0], function (r) { ok('prod_' + r, Number(g[1])); }); });
      parBadge('increase your ([^.]*?) productions? ' + Q + ' steps?', function (g, ok) { chacune(g[0], function (r) { ok('prod_' + r, chiffre(g[1])); }); });
      parBadge(Q + ' (?:pv|vp)', function (g, ok) { ok('vp', chiffre(g[0])); });
      parBadge(Q + ' ?(' + Object.keys(RES).map(function (r) { return RES[r]; }).join('|') + ')', function (g, ok) { chacune(g[1], function (r) { ok(r, chiffre(g[0])); }); });
    }
    // Dépense d'une action : « Dépensez 2 énergies pour… » ; seul le gain compte ici.
    t = t.replace(/(?:d[eé]pensez|payez|spend|pay) [^.]*?(?:pour|to|→) /g, ' ');
    function signe(i) { var p = t.slice(0, i), h = Math.max(p.lastIndexOf('augment'), p.lastIndexOf('increase'), p.lastIndexOf('raise')), b = Math.max(p.lastIndexOf('diminu'), p.lastIndexOf('decrease'), p.lastIndexOf('reduce')); return b > h ? -1 : 1; }
    function prod(liste, n, i) { Object.keys(RES).forEach(function (r) { if (new RegExp('(?:^|[^a-zé])(?:' + RES[r] + ')(?![a-zé])').test(liste)) plus('prod_' + r, n * signe(i)); }); }
    chaque(t, "productions? (?:de |d')([^.]*?) de (\\d+)", function (m) { prod(m[1], Number(m[2]), m.index); });
    chaque(t, '(?:increase|decrease|raise|reduce) your ([^.]*?) productions? ' + Q + ' steps?', function (m) { prod(m[1], chiffre(m[2]), m.index + 9); });
    t = t.replace(/productions? (?:de |d')[^.]*? de \d+/g, ' ');
    chaque(t, '(?:gagnez|recevez|gain|gagner)([^.]*)', function (m) { Object.keys(RES).forEach(function (r) { chaque(m[1], Q + ' ?(?:' + RES[r] + ')(?![a-zé])', function (x) { plus(r, chiffre(x[1])); }); }); });
    chaque(t, '(?:piochez|piocher|draw)[^.]*? ' + Q + ' (?:[a-z]+ )?(?:cartes?|cards?)', function (m) { plus('card', chiffre(m[1])); });
    chaque(t, '(?:r[eé]v[eé]lez|reveal)(?=[^.]*(?:cartes?|cards?))', function () { plus('card', 1); });
    Object.keys(POSES).forEach(function (k) { chaque(t, '(?:placez|place|posez)[^.]*?' + Q + ' (?:tuiles? )?(?:' + POSES[k] + ')(?![a-zé])', function (m) { plus(k, chiffre(m[1])); }); });
    Object.keys(PISTES).forEach(function (k) { chaque(t, '(?:augmente[zr]|increase|raise)[^.]*?(?:' + PISTES[k] + ')(?![a-zé])(?: de)? ' + Q + '?', function (m) { plus(k, chiffre(m[1])); }); });
    Object.keys(SUR_CARTE).forEach(function (k) { chaque(t, '(?:ajoutez|ajouter|add)[^.]*? ' + Q + ' (?:' + SUR_CARTE[k] + ')(?![a-zé])', function (m) { plus(k, chiffre(m[1])); }); });
  }
  var SANS_EFFET = /^(?:tag_|req_|eng_|vp$|vp_|res_here$)/;
  function profilOfficiel(c) {
    if (c._profil) return c._profil;
    var p = {}, fixe = {}, reste = String(c.d || '').replace(/(?:Action|Effet) ?: ?([^.]*)\.?/g, function (t, x) { lireTexte(x, p, 'a:'); return ' '; });
    lireTexte(reste, fixe, '');
    // La liste d'éléments de la base fait foi pour ce qui est gagné ; le texte donne le nombre. Sans nombre lisible : null.
    c.x.forEach(function (x) {
      if (SANS_EFFET.test(x) || x === 'discount') { if (x === 'discount') p['a:discount'] = null; return; }
      var k = x.replace(/_neg$/, ''), n = fixe[k];
      if (n) p[k] = /_neg$/.test(x) ? -Math.abs(n) : n; else if (Object.keys(fixe).some(function (f) { return f.indexOf('b:' + k + ':') === 0; })) return; else if (p['a:' + k] === undefined) p[k] = null;
    });
    Object.keys(fixe).forEach(function (k) { if (k.indexOf('b:') === 0) p[k] = fixe[k]; });
    return (c._profil = p);
  }
  function monProfil(r, effets) {
    var p = {};
    (r.items || []).forEach(function (it) { var k = /^card/.test(it.key) ? 'card' : it.key === 'space_city' ? 'city' : it.key, q = Number(it.qty) || 0; if (q && !/^(?:vp|zero|other)$/.test(k)) p[k] = (p[k] || 0) + q; });
    (r.parBadge || []).forEach(function (x) { var k = 'b:' + (/^card/.test(x.key) ? 'card' : x.key) + ':' + badge(x.tag); if (x.qty) p[k] = (p[k] || 0) + x.qty; });
    effets.forEach(function (t) { lireTexte(String(t).replace(/^(?:Action|Effet) ?: ?/, ''), p, 'a:'); });
    if (r.engine) (r.engine.gains || r.engine.keys || []).forEach(function (k) { k = 'a:' + (/^card/.test(k) ? 'card' : k); if (p[k] === undefined) p[k] = null; });
    if (r.engine && r.engine.kind === 'discount' && p['a:discount'] === undefined) p['a:discount'] = null;
    (r.cardRes || []).forEach(function (k) { if (p['a:res_' + k] === undefined && p['res_' + k] === undefined) p['res_' + k] = null; });
    return p;
  }
  // Ressemblance de 0 à 1 : la part de valeur (M€ du barème) que les deux cartes ont en commun. Production de 4 M€ et de 1 M€ : 1/4.
  function valeur(k) {
    if (k.indexOf('b:') === 0) return 3 * valeur(k.split(':')[1]);   // par badge : trois badges en moyenne
    var B = TMBalance.bareme().B, n = k.replace(/^a:/, ''), v = B[n] ? Math.abs(B[n][0]) : /^res_/.test(n) ? 2 : 3; return Math.max(0.5, v) * (n === k ? 1 : 4);
  }
  var PARAMS = ['a:temperature', 'a:oxygen', 'a:venus', 'a:ocean', 'a:tr'];
  function commun(a, b) {
    var tout = 0, mien = 0, ens = 0, vus = {}, cle = '', part = 0;
    Object.keys(a).concat(Object.keys(b)).forEach(function (k) {
      if (vus[k]) return; vus[k] = 1;
      var v = valeur(k), x = a[k], y = b[k], ia = k in a, ib = k in b, qx = Math.abs(x || 1), qy = Math.abs(y || 1);
      if (ia) mien += v * qx;
      if (ia && ib) { var connu = x != null && y != null; if (!connu) { qx = qy = Math.max(qx, qy); } tout += v * Math.max(qx, qy); if (!connu || x > 0 === y > 0) { var m = v * Math.min(qx, qy) * (connu ? 1 : 0.7); ens += m; if (m > part) { part = m; cle = k; } } }
      else tout += v * (ia ? qx : qy);
    });
    // Point 521 : acier et titane, une même famille « production de métal » : la moitié des points sur ce qui n'est pas déjà commun.
    function metal(x, y) { var q = Math.min(Math.max(0, (x.prod_steel || 0) - Math.max(0, y.prod_steel || 0)) * valeur('prod_steel'), Math.max(0, (y.prod_titanium || 0) - Math.max(0, x.prod_titanium || 0)) * valeur('prod_titanium')); if (!(q > 0)) return; ens += q / 2; tout -= q / 2; if (!cle) cle = 'metal'; }
    metal(a, b); metal(b, a);
    // Point 522 : par badge des deux côtés mais un autre badge = la moitié ; par badge chez l'une, quantité fixe chez l'autre = un quart.
    [[a, b], [b, a]].forEach(function (z, i) {
      Object.keys(z[0]).forEach(function (k) {
        if (k.indexOf('b:') || k in z[1]) return;
        var g = k.split(':')[1], j = i ? null : Object.keys(z[1]).filter(function (x) { return x.indexOf('b:' + g + ':') === 0 && !(x in z[0]); })[0], m = 0;
        if (j) { m = 0.5 * valeur(k) * Math.min(Math.abs(z[0][k] || 1), Math.abs(z[1][j] || 1)); tout -= m; } else if (g in z[1] && z[1][g] > 0) m = 0.25 * valeur(g);
        ens += m; if (m > part) { part = m; cle = k; }
      });
    });
    // Le même gain, une fois par action chez l'une et une seule fois chez l'autre : un air de famille seulement.
    Object.keys(a).forEach(function (k) { var j = k.indexOf('a:') === 0 ? k.slice(2) : 'a:' + k; if (!(k in b) && j in b && !(j in a)) ens += 0.25 * Math.min(valeur(k), valeur(j)); });
    // Une action qui fait monter un AUTRE paramètre global (microbes → oxygène, microbes → température) : même mécanique.
    var reste = function (x, y) { return PARAMS.filter(function (k) { return k in x && !(k in y); }); }, pa = reste(a, b), pb = reste(b, a);
    if (pa.length && pb.length) { var g = Math.min(valeur(pa[0]), valeur(pb[0])); ens += 0.4 * g; tout -= 0.5 * g; }
    // cle : ce que les deux cartes ont surtout en commun ; couvert : part de MA carte (a) que l'on retrouve dans l'autre (point 523).
    return { e: tout ? Math.min(1, ens / tout) : 0, cle: cle, couvert: mien ? Math.min(1, ens / mien) : 0 };
  }
  // fan (533) : seulement les cartes des fichiers Excel branchés (js/series-excel.js), au lieu des cartes officielles.
  function noter(r, fan) {
    var effets = []; try { effets = window.TMErgo && TMErgo.cardTexts ? TMErgo.cardTexts().effects : []; } catch (e) { console.warn('[TM]', e); }
    var mien = monProfil(r, effets), tags = (r.tags || []).map(function (t) { return 'tag_' + t; });
    // similar() : même genre de carte, boîtes officielles, et l'effet permanent (quand il se déclenche, ce qu'il rapporte).
    // Les gains par badge comptent parmi les éléments de la carte (point 522).
    var rb = Object.assign({}, r, { items: (r.items || []).concat((r.parBadge || []).map(function (x) { return { key: x.key, qty: x.qty }; })) });
    var brut = TMBalance.similar(rb, 999, TMBalance.texteEffet(), fan);
    return brut.map(function (o) {
      var t = o.c.x.filter(function (x) { return /^tag_/.test(x); }), n = t.filter(function (x) { return tags.indexOf(x) >= 0; }).length, u = t.length + tags.length - n;
      var p = profilOfficiel(o.c), k = commun(mien, p), badges = k.e ? BONUS_BADGE * n : 0;   // un badge identique est un point commun, pas une raison suffisante
      // Même badge et mêmes PV par badge : jamais écartée (Hub de Ganymède → IO Mining Industries).
      var garde = Object.keys(mien).some(function (x) { return x.indexOf('b:vp:') === 0 && p[x] === mien[x] && tags.concat('tag_wild').indexOf('tag_' + x.slice(5)) >= 0 && t.indexOf('tag_' + x.slice(5)) >= 0; });
      var e = Math.min(1, k.e + badges + (o.eff || 0)), plus = k.couvert >= 0.5 && k.couvert > k.e + 0.15;
      return { c: o.c, e: Math.max(e, plus ? k.couvert : 0), cle: k.cle, s: e + (plus ? (k.couvert - k.e) / 3 : 0) + 0.08 * (u ? n / u : 0), garde: garde, plus: !plus ? '' : k.couvert >= 0.85 ? 'contient ton effet et plus' : 'contient une bonne partie de ton effet et plus' };
    }).sort(function (a, b) { return b.s - a.s; });
  }
  var BONUS_BADGE = 0.03, EFFET_MIN = 0.12, EFFET_PROCHE = 0.25;   // a) même prix : au moins un vrai point commun ; b) autre prix : effet vraiment proche
  function choisir(r) {
    var l = noter(r), projet = r.kind !== 'prelude' && r.kind !== 'corporation', a = [], b;
    if (projet && r.cost != null) {
      var au = function (d) { return l.filter(function (o) { return o.e >= EFFET_MIN && o.c.c != null && Math.abs(o.c.c - r.cost) === d; }); };
      a = au(0).slice(0, N_PRIX_EGAL); if (a.length < 2) a = a.concat(au(1)).slice(0, 2);
    }
    b = l.filter(function (o) { return a.indexOf(o) < 0 && (o.garde || o.e >= (projet ? EFFET_PROCHE : EFFET_MIN)); });
    // Assez de choix proches : l'écart de prix départage (1 M€ d'écart = 1 point sur 100).
    if (projet && r.cost != null) b.sort(function (x, y) { return y.s - 0.01 * Math.abs(y.c.c - r.cost) - x.s + 0.01 * Math.abs(x.c.c - r.cost); });
    return { a: a, b: tourATour(b) };
  }
  // Une carte à deux effets (action de pioche et production) montre des cartes proches de l'un ET de l'autre : chacun son tour.
  function tourATour(l) {
    var g = [], out = []; l.forEach(function (o) { var x = g.filter(function (y) { return y.cle === o.cle; })[0]; if (!x) g.push(x = { cle: o.cle, l: [] }); x.l.push(o); });
    while (out.length < l.length) g.forEach(function (x) { if (x.l.length) out.push(x.l.shift()); });
    return out;
  }
  var N_FAN = 4;
  // Point 533 : les cartes de Julien (fichiers Excel branchés) à l'effet proche, à part ; jamais la carte affichée elle-même.
  function mesCartes(r) {
    var l = window.TMSeriesExcel ? TMSeriesExcel.commeOfficielles() : [], ici = window.TMCartes ? TMCartes.courante() : ''; l = l.filter(function (c) { return !c.id || c.id !== ici; });
    return !l.length ? [] : noter(r, l).filter(function (o) { return o.garde || o.e >= EFFET_PROCHE; }).slice(0, N_FAN).map(function (o) { return { c: o.c, par: [], groupe: 'fan', plus: o.plus }; });
  }
  function liste(r) {
    var ch = choisir(r), n = N_PROCHES - ch.a.length;
    var l = ch.a.map(function (o) { return { c: o.c, par: [], groupe: 'prix', plus: o.plus }; }).concat(ch.b.filter(function (o, i) { return i < n || o.garde; }).map(function (o) { return { c: o.c, par: [], groupe: 'effet', plus: o.plus }; }));
    [['claude', 'Claude'], ['gpt', 'ChatGPT']].forEach(function (x) {
      citees(synthese(x[0])).forEach(function (o) {
        var e = l.filter(function (y) { return y.c === o.c; })[0];
        if (!e && ch.b.some(function (y) { return y.c === o.c; })) l.push(e = { c: o.c, par: [], groupe: 'effet' });
        if (e) e.par.push(x[1]);
      });
    });
    return l.concat(mesCartes(r));
  }
  // ---------- Trois cartes pour « Pourquoi ? » (point 339) ----------
  // Prérequis ramené à { quoi, n, max }, pour la carte affichée (TMBalance) comme pour une carte officielle (« oxygen 4 », « science count 3 »).
  var PORTEE = { oxygen: 8, temperature: 16, venus: 12, oceans: 6 };   // écart au-delà duquel deux prérequis n'ont plus rien de semblable (5 pour le reste)
  var PARTIS = /^(?:kelvinists|unity|reds|scientists|mars|greens|partyLeader)$/;
  function exigence(q) {
    var m = /^(\S+)( count)?(?: (-?\d+))?( max)?$/.exec(String(q || '').trim()); if (!m) return null;
    if (PARTIS.test(m[1])) return { quoi: 'parti', n: 1 };
    var seul = m[3] === undefined;   // « jovian », « venus » sans nombre : un badge
    return { quoi: m[2] || seul ? 'badge ' + m[1] : m[1], n: seul ? 1 : Number(m[3]), max: !!m[4] };
  }
  function monExigence(q) {
    if (!q || q.kind === 'none') return null;
    var k = q.kind === 'max' ? q.param : q.kind.replace(/_min$/, ''), n = q.amount == null ? 1 : Number(q.amount);
    var quoi = k === 'tag' ? 'badge ' + (q.tag === 'power' || q.tag === 'energy' ? 'power' : q.tag) : { ocean: 'oceans', party: 'parti', types: 'resourceTypes', colony: 'colonies' }[k] || String(k || 'autre').replace(/_(?:all|own)$/, '');
    return { quoi: quoi, n: n, max: q.kind === 'max' };
  }
  // 1 = le même prérequis (ou aucun des deux côtés), 0 = rien à voir.
  function semblables(a, b) {
    if (!a || !b) return a === b ? 1 : 0;
    return a.quoi === b.quoi && !!a.max === !!b.max ? Math.max(0, 1 - Math.abs(a.n - b.n) / (PORTEE[a.quoi] || 5)) : 0;
  }
  var N_PRIX = 6;   // cartes proposées pour les prix voisins
  function trois() {
    try {
      var inp = window.TMErgo && TMErgo.balanceInput ? TMErgo.balanceInput() : null; if (!inp || !inp.r) return null;
      var r = inp.r, mien = monExigence(r.requirement), sansPrix = r.kind === 'prelude' || r.cost == null, out = [];
      // s : ressemblance des effets. Une carte sans nom français passe après (cartes françaises de préférence).
      var l = noter(r).map(function (o) { return { c: o.c, s: o.s - (o.c.f ? 0 : 0.15), q: semblables(mien, exigence(o.c.q)) }; });
      function prendre(note) { var m = null, mn = -Infinity; l.forEach(function (o) { if (out.indexOf(o) >= 0) return; var n = note(o); if (n > mn) { mn = n; m = o; } }); if (m && mn > -Infinity) out.push(m); return m; }
      function auPrix(p) { return prendre(function (o) { var d = Math.abs(o.c.c - p); return d > 3 ? -Infinity : o.s - 0.05 * d; }) || prendre(function (o) { return o.s - 0.05 * Math.abs(o.c.c - p); }); }
      var a = prendre(function (o) { return o.s + 0.6 * o.q; }); if (!a) return null;
      if (sansPrix) { prendre(function (o) { return o.s; }); prendre(function (o) { return o.s; }); }
      else {
        auPrix(r.cost);
        [-1, 1, -3, 3, -6, 6, -9, 9].forEach(function (d) { if (out.length < 2 + N_PRIX && r.cost + d >= 0) auPrix(r.cost + d); });
      }
      return { cartes: out.map(function (o) { return o.c; }), cout: sansPrix ? null : r.cost, prerequis: a.q > 0 ? (mien ? 'semblable' : 'aucun') : '' };
    } catch (e) { console.warn('[TM]', e); return null; }
  }
  // Prix proposé par un avis (null = il garde celui de la carte).
  function prixPropose(s) {
    var l = [].concat(s && s.resume || [], s && s.equilibrage && s.equilibrage.appliquer || []).filter(function (x) { return x && x.quoi === 'cout' && /\d/.test(String(x.valeur)); });
    return l.length ? Number(String(l[0].valeur).replace(/[^\d]/g, '')) : null;
  }
  // Troisième carte : celle dont le coût est le plus proche du prix proposé, la première de la liste à égalité.
  function troisieme(ch, prix) {
    if (ch.cout == null) return 2;
    var k = -1; ch.cartes.forEach(function (c, i) { if (i > 1 && (k < 0 || Math.abs(c.c - prix) < Math.abs(ch.cartes[k].c - prix))) k = i; }); return k;
  }
  // Réponse de l'avis + cartes du site → s.proches = [{ carte (nom anglais), role, prix, choix }]. choix : le verdict de joueur (point 554).
  function completer(s, ch) {
    if (!s || !ch) return s;
    var p = prixPropose(s), vus = Array.isArray(s.proches) ? s.proches : [], prix = p == null ? ch.cout : p, k = troisieme(ch, prix);
    // L'avis a pu comparer une autre carte de la liste, à un prix aussi proche : on garde la sienne (ses phrases parlent d'elle).
    vus.forEach(function (x) { var i = x && x.numero - 1; if (i > 1 && ch.cartes[i] && ch.cout != null && Math.abs(ch.cartes[i].c - prix) <= Math.abs(ch.cartes[k].c - prix) + 1) k = i; });
    s.proches = [0, 1, k].filter(function (i) { return ch.cartes[i]; }).map(function (i, r) {
      var x = vus.filter(function (y) { return y && y.numero - 1 === i; })[0] || {};
      return { carte: ch.cartes[i].n, role: r === 0 && ch.prerequis ? (ch.prerequis === 'aucun' ? 'sans_prerequis' : 'prerequis') : ch.cout == null || r === 0 ? 'effets' : r === 1 ? 'prix' : p == null || p === ch.cout ? 'autre' : 'propose', prix: r === 1 ? ch.cout : r === 2 ? prix : null, choix: x.choix || '' };
    });
    return s;
  }
  function parNom(n) { return n ? (window.TM_OFFICIAL_CARDS || []).filter(function (c) { return c.n === n; })[0] || null : null; }
  function prix(c) { return c.k === 'R' ? 'Prélude' : c.c == null ? '' : c.k === 'C' ? c.c + ' M€ de départ' : c.c + ' M€'; }
  function consigneProches(ch) {
    if (!ch) return '';
    function ligne(c, i) { return (i + 1) + '. « ' + nom(c) + ' » (en anglais « ' + c.n + ' »), ' + (prix(c) || 'coût inconnu') + ', extension ' + c.m + (c.q ? ', prérequis : ' + c.q : ', sans prérequis') + ', éléments : ' + c.x.join(', ') + '. Texte : ' + (c.d || 'aucun'); }
    var l = ch.cartes.map(ligne);
    return 'CARTES OFFICIELLES PROCHES, choisies par le site (données exactes, ne les change pas) :\n' + (ch.prerequis === 'aucun' ? 'Sans prérequis elle non plus, mêmes effets à peu près' : ch.prerequis ? 'Prérequis le plus semblable, mêmes effets à peu près' : 'Effets les plus proches') + ' :\n' + l[0] +
      (ch.cout == null ? '\nAutres cartes aux effets proches :\n' + l.slice(1).join('\n') : (l[1] ? '\nPrix actuel de ma carte (' + ch.cout + ' M€) :\n' + l[1] : '') + (l.length > 2 ? '\nPrix voisins (tu n’en gardes qu’UNE : celle dont le coût est le plus proche du prix que TU proposes, ou de mon prix si tu le gardes) :\n' + l.slice(2).join('\n') : '')) +
      '\nCompare ma carte à trois d’entre elles dans "synthese.proches", et appuie-toi sur elles pour tout ce que tu dis du prix.';
  }
  var ROLES = { prerequis: 'Prérequis semblable', sans_prerequis: 'Sans prérequis, comme la tienne', prix: 'À ton prix', propose: 'Au prix proposé', autre: 'Autre carte à un prix voisin', effets: 'Effets proches' };
  // Point 554 : le nom (lien), le prix et le verdict de joueur ; ni l'effet de la carte ni les calculs.
  function uneCarte(titre, c, choix) {
    return '<div class="tm-proche"><div class="tm-proche-t">' + esc(titre) + '</div><div>' + lien(c) + (prix(c) ? ' <b>' + esc(prix(c)) + '</b>' : '') + '</div>' + (choix ? '<div class="tm-proche-p">' + esc(choix) + '</div>' : '') + '</div>';
  }
  // ici : avis de la carte affichée (un avis d'avant le point 325 montre alors les cartes choisies maintenant, sans commentaire).
  function encadre(s, ici) {
    var l = s && s.proches && s.proches.length ? s.proches : null, p = s && s.proche, c = !l && parNom(p && p.carte);
    if (c) return '<div class="tm-proches">' + uneCarte('Carte officielle la plus proche', c) + '</div>';   // avis des points 325 à 338
    if (!l && ici) { var ch = trois(); l = ch && completer({ resume: s && s.resume, equilibrage: s && s.equilibrage }, ch).proches; }
    l = (l || []).filter(function (x) { return parNom(x.carte); }); if (!l.length) return '';
    return '<div class="tm-proches"><div class="tm-proches-t">' + (l.length > 1 ? l.length + ' cartes officielles pour comparer' : 'Une carte officielle pour comparer') + '</div>' +
      l.map(function (x) { return uneCarte((ROLES[x.role] || ROLES.effets) + (x.prix != null && /^prix|^propose/.test(x.role) ? ' (' + x.prix + ' M€)' : ''), parNom(x.carte), x.choix); }).join('') + '</div>';
  }
  // Transforme en liens les cartes nommées dans une zone déjà affichée (jamais dans un bouton ni dans un autre lien).
  function lier(zone, s) {
    var l = citees(s); if (!zone || !l.length) return;
    var noms = [];
    l.forEach(function (o) { o.noms.concat([o.c.f, o.c.n]).filter(Boolean).forEach(function (n) { noms.push({ n: plat(n), c: o.c }); }); });
    noms = noms.filter(function (x) { return x.n.length > 2; }).sort(function (a, b) { return b.n.length - a.n.length; });
    var w = document.createTreeWalker(zone, window.NodeFilter.SHOW_TEXT), t, tous = [];
    while ((t = w.nextNode())) if (!t.parentNode.closest('a, button, textarea, input, script, style')) tous.push(t);
    tous.forEach(function (n) {
      var brut = n.nodeValue, p = plat(brut), h = '', i = 0, pos = 0, trouve = false;
      while (pos < p.length) {
        var m = /[a-z0-9]/.test(p.charAt(pos - 1)) ? null : noms.filter(function (x) { return p.startsWith(x.n, pos) && !/[a-z0-9]/.test(p.charAt(pos + x.n.length)); })[0];
        if (!m) { pos++; continue; }
        h += esc(brut.slice(i, pos)) + lien(m.c, brut.slice(pos, pos + m.n.length)); pos += m.n.length; i = pos; trouve = true;
      }
      if (!trouve) return;
      var sp = document.createElement('span'); sp.innerHTML = h + esc(brut.slice(i)); n.parentNode.replaceChild(sp, n);
    });
  }
  window.TMProches = { lireTexte: function (t, devant) { var o = {}; lireTexte(t, o, devant || ''); return o; }, trouver: trouver, citees: citees, montrerDans: montrerDans, liste: liste, noter: noter, lier: lier, lien: lien, trois: trois, consigneProches: consigneProches, completer: completer, encadre: encadre };
})();
