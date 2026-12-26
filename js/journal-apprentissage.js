// Point 500 (26 décembre 2026) : JOURNAL D'APPRENTISSAGE, tout automatique. Julien le télécharge toutes les 10 cartes et l'envoie dans le fil : on
// y voit ses gestes et ses corrections, pour changer le site en conséquence. Le site n'envoie rien lui-même, à personne.
//  - Pour chaque carte, 3 états : « origine » (juste après l'import ou l'ajout), « optimisee » (après le rangement du site), « validee ».
//    Un état = les calques en clair (place, taille, texte, coût, badges) + une petite image de la carte (450 px, JPEG).
//  - Les grosses actions (Optimiser la place, Harmoniser, illustration remplacée) sont gardées aussi : « etapes ».
//  - Gestes : fournis par js/journal.js (TMJournal.action), qui ne note jamais les champs de clés API ni les mots de passe.
//  - Rangement : IndexedDB « tm_apprentissage » : `cartes` (fiches légères) et `images` (clé « carte|état »). 200 cartes au plus.
//    Rien n'est écrit dans les cartes ni dans les RAW.
(function () {
  'use strict';
  if (window.TM_COULISSES) return;
  var MAX_CARTES = 200, MAX_GESTES = 800, MAX_ETAPES = 8, LARGEUR = 450, PAUSE = 60000, BRIEFING = 10, LS = 'tm_apprentissage';
  var fiches = {}, tampon = {}, sale = {}, dernierGeste = null, _file = Promise.resolve();
  function el(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ms() { return Math.round(performance.timeOrigin + performance.now()); }   // horloge propre au module (Date.now est figé dans les essais)
  function courante() { return window.TMCartes ? TMCartes.courante() : null; }
  function n(v) { return Number(v) || 0; }
  function px(v) { return String(Math.round(v * 10) / 10).replace('.', ',') + ' px'; }
  function pl(k, un, plusieurs) { return k + ' ' + (k > 1 ? plusieurs || un + 's' : un); }
  function duree(m) { var s = Math.round(m / 1000); return s < 60 ? s + ' s' : Math.floor(s / 60) + ' min' + (s % 60 ? ' ' + (s % 60 < 10 ? '0' : '') + s % 60 : ''); }

  // ---------- Mémoire du navigateur ----------
  var _db = null;
  function base() {
    return _db || (_db = new Promise(function (ok, ko) {
      var r = indexedDB.open('tm_apprentissage', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('cartes', { keyPath: 'id' }); r.result.createObjectStore('images'); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ko(r.error); };
    }));
  }
  function bdd(magasin, mode, fn) {
    return base().then(function (d) { return new Promise(function (ok, ko) { var t = d.transaction(magasin, mode), q = fn(t.objectStore(magasin)); t.oncomplete = function () { ok(q && q.result); }; t.onerror = t.onabort = function () { ko(t.error); }; }); });
  }
  function rate(e) { console.warn('[TM] journal d’apprentissage', e); }
  function garderImage(id, etat, url) { if (url) bdd('images', 'readwrite', function (o) { return o.put(url, id + '|' + etat); }).catch(rate); }
  // Fiche d'une carte, lue une fois puis gardée en mémoire.
  function fiche(id) {
    if (fiches[id]) return Promise.resolve(fiches[id]);
    return bdd('cartes', 'readonly', function (o) { return o.get(id); }).then(function (f) { return fiches[id] || (fiches[id] = f || { id: id, debut: ms(), etats: {}, etapes: [], gestes: [], alertes: [], actif: 0, temps: {}, regles: [] }); });
  }
  // Les écritures passent l'une après l'autre, dans l'ordre des gestes.
  function modifier(id, fn) {
    if (!id) return Promise.resolve();
    _file = _file.then(function () { return fiche(id); }).then(function (f) { var r = fn(f); f.dernier = ms(); f.version = version(); sale[id] = 1; return r; }).catch(rate);
    return _file;
  }
  function ecrire() {
    verser();
    _file = _file.then(function () {
      var ids = Object.keys(sale); sale = {};
      return Promise.all(ids.map(function (id) { return bdd('cartes', 'readwrite', function (o) { return o.put(fiches[id]); }); })).then(function () { if (ids.length) return limiter(); });
    }).catch(rate);
    return _file;
  }
  function limiter() {
    return bdd('cartes', 'readonly', function (o) { return o.count(); }).then(function (nb) {
      if (nb <= MAX_CARTES) return;
      return toutes().then(function (l) {
        l.sort(function (a, b) { return n(b.dernier) - n(a.dernier); });
        return Promise.all(l.slice(MAX_CARTES).map(function (f) {
          delete fiches[f.id];
          return bdd('cartes', 'readwrite', function (o) { return o.delete(f.id); }).then(function () { return bdd('images', 'readwrite', function (o) { return o.delete(IDBKeyRange.bound(f.id + '|', f.id + '|\uffff')); }); });
        }));
      });
    });
  }
  function toutes() { return bdd('cartes', 'readonly', function (o) { return o.getAll(); }).then(function (l) { return l || []; }); }
  function version() { var s = document.querySelector('script[src*="journal-apprentissage.js"]'), m = s && /[?&]v=([\w-]+)/.exec(s.src); return m ? m[1] : ''; }

  // ---------- Un état : les calques en clair ----------
  var ROLES = { cost: 'coût', title: 'titre', description: 'description', flavor: 'texte d’ambiance', effect: 'texte d’effet', effect2: 'second texte d’effet', fanmade: 'texte FAN MADE', req: 'texte du prérequis' };
  var FEMININ = /^(description|icône|illustration|image|boîte|ligne)/;
  function nomIcone(cle) { for (var i = 0; i < blockList.length; i++) if (blockList[i].putUnder + '/' + blockList[i].src === cle) return blockList[i].text || blockList[i].fr || cle; return cle; }
  function decrire(l) {
    var o = { genre: l.type, nom: '', x: n(l.x), y: n(l.y), l: n(l.width), h: n(l.height) };
    if (l.type === 'text') {
      o.genre = guessRole(l) || 'texte'; o.nom = ROLES[o.genre] || 'texte libre'; o.texte = String(l.data == null ? '' : l.data);
      if (l.font && l.font !== 'Prototype' && l.font !== 'Pagella') o.police = l.font;
    } else if (l.type === 'block') {
      o.cle = l.cle || Catalogue.cle(blockList[l.iNum]); o.genre = o.cle.split('/')[0]; o.nom = 'icône ' + nomIcone(o.cle);
      if (l._sm && (l._sm.n > 1 || l._sm.v !== undefined)) o.quantite = l._sm.v !== undefined ? l._sm.v : l._sm.n;
      if (l._inReq) o.prerequis = true; if (l._inVP) o.pv = true;
    } else if (/^(embedded|userFile|webFile)$/.test(l.type)) { o.genre = l._art ? 'illustration' : 'image'; o.nom = l._art ? 'illustration' : 'image importée'; if (l._lum) o.lumiere = l._lum; if (l._brouillon) o.brouillon = true; }
    else o.nom = { production: 'boîte de production', effect: 'cadre d’effet', line: 'ligne d’ambiance' }[l.type] || l.type;
    return o;
  }
  // calques : au format d'une sauvegarde (tête comprise ou non) ou calques de la session.
  function donnees(calques) {
    var l = (calques || []).filter(function (x, i) { return x && x.type && !(i === 0 && x._jz) && !x._isReference; }), fond = l.filter(function (x) { return x.type === 'base'; })[0] || {}, d = l.filter(function (x) { return x.type !== 'base'; }).map(decrire);
    var modele = d.filter(function (x) { return x.genre === 'templates'; })[0], cout = d.filter(function (x) { return x.genre === 'cost'; })[0];
    function texteDe(g) { return d.filter(function (x) { return x.genre === g && x.texte; }).map(function (x) { return x.texte; }).join('\n'); }
    return { modele: modele ? modele.cle.split('/')[1] : '', cout: cout ? cout.texte : '', titre: texteDe('title'), effet: [texteDe('effect'), texteDe('effect2')].filter(Boolean).join('\n'), description: texteDe('description'), ambiance: texteDe('flavor'),
      badges: d.filter(function (x) { return x.genre === 'tags' && !x.prerequis; }).map(function (x) { return x.cle.split('/')[1]; }), image: fond._imgH ? { haut: n(fond._imgH.t), bas: n(fond._imgH.b) } : null,
      calques: d.filter(function (x) { return x.genre !== 'templates'; }) };
  }
  function calquesIci() { return [].map.call(document.getElementsByClassName('divRec'), function (d) { return aLayers[d.id]; }).filter(Boolean); }

  // ---------- Petite image de la carte ----------
  function reduire(src, w, h) {
    var c = document.createElement('canvas'); c.width = LARGEUR; c.height = Math.round(LARGEUR * h / w);
    var g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.75);
  }
  function photo() { try { return withCleanCanvas(function () { var c = el('cmcanvas'); return reduire(c, c.width, c.height); }); } catch (e) { rate(e); return ''; } }
  function depuisVignette(v) { return new Promise(function (ok) { if (!v) { ok(''); return; } var im = new Image(); im.onload = function () { ok(reduire(im, im.naturalWidth, im.naturalHeight)); }; im.onerror = function () { ok(''); }; im.src = v; }); }

  // ---------- Écarts entre deux états, en clair ----------
  // Rend [{ genre, nom, quoi, dx, dy, dh, de, a, zone, phrase }] ; zone = où regarder sur la carte d'arrivée.
  function accord(c) { return FEMININ.test(c.nom) ? 'e' : ''; }
  function sens(dx, dy) {
    var l = []; if (Math.abs(dy) >= 1) l.push(px(Math.abs(dy)) + ' vers le ' + (dy > 0 ? 'bas' : 'haut')); if (Math.abs(dx) >= 1) l.push(px(Math.abs(dx)) + ' vers la ' + (dx > 0 ? 'droite' : 'gauche'));
    return l.join(' et ');
  }
  function memeSorte(a, b) { return a.genre === b.genre && (a.cle || '') === (b.cle || '') && !!a.prerequis === !!b.prerequis; }
  function court(t) { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > 160 ? t.slice(0, 158) + '…' : t; }
  function zone(c) { return c.texte === undefined ? { x: c.x, y: c.y, w: c.l, h: c.h } : { x: c.x - c.l / 2, y: c.y - c.h, w: c.l, h: c.h * 1.3 * (1 + (c.texte.match(/\n/g) || []).length) }; }
  function ecarts(avant, apres) {
    var out = [], reste = apres.calques.slice(), paires = [];
    function dire(c, quoi, phrase, plus) { out.push(Object.assign({ genre: c.genre, nom: c.nom, quoi: quoi, zone: zone(c), phrase: phrase }, plus)); }
    var e = accord;
    function prendre(a, exact) {
      var m = -1, d0 = Infinity;
      reste.forEach(function (b, i) { if (!memeSorte(a, b)) return; var d = Math.abs(a.x - b.x) + Math.abs(a.y - b.y); if (exact && (d >= 1 || a.texte !== b.texte)) return; if (d < d0) { d0 = d; m = i; } });
      return m < 0 ? null : reste.splice(m, 1)[0];
    }
    var seuls = avant.calques.filter(function (a) { var b = prendre(a, true); if (b) paires.push([a, b]); return !b; });
    seuls.forEach(function (a) { var b = prendre(a, false); if (b) paires.push([a, b]); else dire(a, 'retiré', a.nom + ' retiré' + e(a), { texte: a.texte }); });
    reste.forEach(function (b) { dire(b, 'ajouté', b.nom + ' ajouté' + e(b), { texte: b.texte }); });
    if (avant.modele !== apres.modele) out.push({ genre: 'modele', nom: 'modèle', quoi: 'changé', phrase: 'modèle de carte changé : ' + avant.modele + ' → ' + apres.modele });
    paires.forEach(function (p) {
      var a = p[0], b = p[1], dx = b.x - a.x, dy = b.y - a.y, dh = b.h - a.h;
      if (a.texte !== b.texte) dire(b, 'texte', b.nom + ' réécrit' + e(b) + ' : « ' + court(a.texte) + ' » → « ' + court(b.texte) + ' »', { de: a.texte, a: b.texte });
      if (Math.abs(dx) >= 1 || Math.abs(dy) >= 1) dire(b, 'déplacé', b.nom + ' déplacé' + e(b) + ' de ' + sens(dx, dy), { dx: dx, dy: dy, memeTexte: a.texte === b.texte });
      if (Math.abs(dh) >= 1 || Math.abs(b.l - a.l) >= 1) dire(b, 'taille', b.nom + (a.texte !== undefined ? ' : ' + [Math.abs(dh) >= 1 ? 'taille ' + px(a.h) + ' → ' + px(b.h) : '', Math.abs(b.l - a.l) >= 1 ? 'largeur ' + px(a.l) + ' → ' + px(b.l) : ''].filter(Boolean).join(', ') : ' : ' + px(a.l) + ' × ' + px(a.h) + ' → ' + px(b.l) + ' × ' + px(b.h)), { dl: b.l - a.l, dh: dh });
      if ((a.police || '') !== (b.police || '')) dire(b, 'police', b.nom + ' : autre police');
      if (a.quantite !== b.quantite) dire(b, 'quantité', b.nom + ' : quantité ' + (a.quantite || 1) + ' → ' + (b.quantite || 1));
      if (JSON.stringify(a.lumiere) !== JSON.stringify(b.lumiere)) dire(b, 'lumière', b.nom + ' : lumière réglée');
    });
    var ia = avant.image || { haut: 0, bas: 0 }, ib = apres.image || { haut: 0, bas: 0 };
    if (Math.abs(ia.bas - ib.bas) >= 1) out.push({ genre: 'cadre', nom: 'cadre de l’image', quoi: 'déplacé', dy: ib.bas - ia.bas, dx: 0, phrase: 'bas de l’image déplacé de ' + sens(0, ib.bas - ia.bas) });
    if (Math.abs(ia.haut - ib.haut) >= 1) out.push({ genre: 'cadre', nom: 'cadre de l’image', quoi: 'déplacé', dy: ib.haut - ia.haut, dx: 0, phrase: 'haut de l’image déplacé de ' + sens(0, ib.haut - ia.haut) });
    return out;
  }

  // ---------- Prendre un état ----------
  function noterEtat(f, nom, d, img, par) { f.etats[nom] = { t: ms(), par: par || '', donnees: d }; garderImage(f.id, nom, img); }
  function entete(f, r) { if (!r) return; f.serie = r.serie || ''; f.num = r.num; f.titre = r.titre || ''; f.code = r.serie || typeof r.num === 'number' ? TMNum.codePour(r.serie || '', r.num) : ''; }
  // Premier enregistrement d'une carte dans « Mes cartes » : son état d'origine (données et vignette de cette version exacte).
  var origines = {};
  function origine() {
    var id = courante(); if (!id || origines[id]) return;
    var ref = calquesIci().filter(function (l) { return l._isReference; })[0], im = ref && userImageList[ref.iNum];
    TMCartes.lire(id).then(function (r) {
      if (!r || r.attente || !r.json || origines[id]) return;
      origines[id] = 1;
      return depuisVignette(r.vignette).then(function (v) {
        return modifier(id, function (f) {
          entete(f, r);
          if (f.etats.origine) return;
          noterEtat(f, 'origine', donnees(JSON.parse(r.json)), v, r.valide ? 'carte déjà validée avant ce journal' : '');
          f.dejaValidee = !!r.valide;
          if (im) garderImage(id, 'photo', reduire(im, im.naturalWidth || im.width, im.naturalHeight || im.height));
        });
      });
    }).catch(rate);
  }
  // Le site vient de ranger la carte : c'est l'état « optimisee », avec lequel la carte validée sera comparée.
  // Les règles apprises (js/regles-apprises.js) passent d'abord : l'état gardé est la carte que Julien a sous les yeux.
  function optimisee(par, complet, avant) {
    var id = courante(); if (!id) return;
    if (window.TMRegles) TMRegles.appliquer(id, complet, avant, fiches[id] && fiches[id].etats.origine);
    var d = donnees(calquesIci()), img = photo();
    modifier(id, function (f) { noterEtat(f, 'optimisee', d, img, par); });
  }
  // Grosse action : état avant et après.
  var dedans = 0;
  function suivre(nom, objet, cle, compte, muet) {
    var vraie = objet && objet[cle]; if (typeof vraie !== 'function') return;
    objet[cle] = function () {
      var id = courante(), noter = !dedans && !muet(arguments) && id, av = noter ? { donnees: donnees(calquesIci()), image: photo() } : null;
      dedans++;
      try { var r = vraie.apply(this, arguments); } finally { dedans--; }
      if (noter) etape(id, nom, av, { donnees: donnees(calquesIci()), image: photo() }, compte);
      return r;
    };
  }
  function etape(id, nom, av, ap, compte) {
    modifier(id, function (f) {
      var k = f.etapes.length ? f.etapes[f.etapes.length - 1].n + 1 : 1;
      f.etapes.push({ n: k, t: ms(), nom: nom, changements: av ? ecarts(av.donnees, ap.donnees).map(function (x) { return x.phrase; }) : [] });
      if (av) garderImage(id, 'etape' + k + '-avant', av.image);
      garderImage(id, 'etape' + k + '-apres', ap.image);
      if (f.etapes.length > MAX_ETAPES) { var v = f.etapes.shift(); bdd('images', 'readwrite', function (o) { o.delete(id + '|etape' + v.n + '-avant'); return o.delete(id + '|etape' + v.n + '-apres'); }).catch(rate); }
    });
    if (compte) optimisee(nom, nom === 'Optimiser la place', av.donnees);
  }
  // Illustration remplacée (proposition, Atelier, fichier déposé) : repérée au passage, d'où qu'elle vienne.
  var art = { id: null, im: null };
  function veillerIllustration() {
    var id = courante(), l = null; try { l = TMErgo.artLayer(); } catch (e) { return; }
    var im = l ? userImageList[l.iNum] : null, avant = art; if (id === avant.id && im === avant.im) return;
    if (TMSeries.ouvertureEnCours()) return;
    art = { id: id, im: im };
    if (id && id === avant.id && avant.im && im) etape(id, 'Illustration remplacée', null, { image: photo() }, false);
  }

  // ---------- Gestes, alertes, temps ----------
  var SORTES = [['illustration', /illustration|image|atelier|luminosité|contraste|vignettage|réglage auto|style/i], ['titre', /titre/i], ['équilibrage', /équilibr|prix|coût|avis|m€/i], ['texte', /texte|ambiance|description|effet|écrire|inputdata/i],
    ['rangement', /harmoniser|optimiser|disposition|aimant|aligner|centrer/i], ['navigation', /carte|série|accueil|fichier|zoom|paramètres|export|sauvegarder/i], ['icônes', /calque|icône|lib|glisser|quantité/i], ['autres gestes', /./]];
  function sorte(t) { return SORTES.filter(function (s) { return s[1].test(t); })[0][0]; }
  // Appelé par js/journal.js pour chaque action notée ; plus = { souris: [x, y] } ou { dx, dy } en pixels de la carte.
  function geste(quoi, detail, plus) {
    var id = courante(); if (!id) return;
    var t = ms(), g = { t: t, quoi: quoi, detail: plus && plus.nom || detail || '' };
    if (dernierGeste && dernierGeste.id === id) g.apres = t - dernierGeste.t;
    if (plus && plus.souris) g.souris = plus.souris;
    if (plus && plus.dx !== undefined) { g.dx = plus.dx; g.dy = plus.dy; g.distance = Math.round(Math.sqrt(plus.dx * plus.dx + plus.dy * plus.dy)); }
    dernierGeste = { id: id, t: t };
    (tampon[id] || (tampon[id] = [])).push(g);
  }
  function verser() {
    var t = tampon; tampon = {};
    Object.keys(t).forEach(function (id) {
      modifier(id, function (f) {
        t[id].forEach(function (g) {
          f.gestes.push(g);
          var d = Math.min(g.apres || 0, PAUSE), s = sorte(g.quoi + ' ' + g.detail); if (g.apres > PAUSE) d = 0;   // une pause n'est pas du travail
          f.actif += d; f.temps[s] = (f.temps[s] || 0) + d;
        });
        if (f.gestes.length > MAX_GESTES) { f.gestesOublies = (f.gestesOublies || 0) + f.gestes.length - MAX_GESTES; f.gestes = f.gestes.slice(-MAX_GESTES); }
      });
    });
  }
  function alerte(genre, texte) {
    texte = String(texte || '').replace(/\s+/g, ' ').trim().slice(0, 300); var id = courante(); if (!texte || !id) return;
    modifier(id, function (f) { var d = f.alertes[f.alertes.length - 1]; if (d && d.texte === texte) { d.n = (d.n || 1) + 1; return; } f.alertes.push({ t: ms(), genre: genre, texte: texte }); if (f.alertes.length > 200) f.alertes.shift(); });
  }
  function suivreAlertes() {
    function message(e) { alerte('message', e.textContent); new MutationObserver(function () { alerte('message', e.textContent); }).observe(e, { childList: true }); }
    new MutationObserver(function (l) {
      l.forEach(function (m) { m.addedNodes.forEach(function (e) {
        if (e.nodeType !== 1) return;
        if (e.id === 'ergo-toast') message(e);
        else if (e.id === 'backup-alerte' || e.id === 'memoire-alerte') alerte('alerte', (e.querySelector('span') || e).textContent);
        else if (e.classList.contains('tm-dialogue')) { var q = e.querySelector('p') || e.querySelector('.modal') || e; alerte('question', q.textContent); }
      }); });
    }).observe(document.body, { childList: true });
    if (el('ergo-toast')) message(el('ergo-toast'));
    window.addEventListener('error', function (e) { if (e.message) alerte('erreur', e.message + ' (' + String(e.filename || '').split('/').pop().split('?')[0] + ':' + e.lineno + ')'); });
  }

  // ---------- Carte validée ----------
  var REGLAGES = ['tm_mode_expert', 'tm_titre_auto', 'tm_optim_cases', 'tm_optim_avance_490', 'tm_optim_fond_490', 'tm_coche_suivante', 'tm_niveau_claude', 'tm_niveau_chatgpt', 'tm_serie_tolerance'];
  function reglages(fond) {
    var o = { prixAuto: !!fond._autoCost, aimant: !fond._magOff, tolerance: Number(lsGet('tm_serie_tolerance')) || null };
    REGLAGES.forEach(function (k) { var v = lsGet(k); if (v !== null) o[k] = v; });
    return o;
  }
  function normal(t) { return String(t || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
  // Propositions reçues pour la carte affichée : choisie = celle qui est sur la carte validée.
  function propositions(d) {
    var R = window.TMAssist && TMAssist.rapide, o = [], s = window.TMOptim && TMOptim.etat();
    if (R) [['t', 'titre'], ['f', 'ambiance']].forEach(function (k) { (R.liste(k[0]) || []).forEach(function (x) { o.push({ genre: k[1], texte: x.t, choisie: normal(x.t) === normal(d[k[1]]) }); }); });
    if (s) s.associations.forEach(function (a, i) { o.push({ genre: 'association', titre: a.titre, ambiance: a.ambiance, image: a.image && a.image.fr || '', commentaire: a.commentaire || '', choisie: i === s.pos }); });
    return o;
  }
  function avis() {
    var t = window.TMAvisDernier ? TMAvisDernier.tete() : null, o = {}; if (!t) return null;
    Object.keys(t).forEach(function (k) { var r = t[k].res || {}, s = r.synthese || {}; o[k] = { quand: t[k].when, verdict: s.verdict || '', style: s.style || '', cout: r.cost, equilibrage: s.equilibrage ? { ok: s.equilibrage.ok, solution: s.equilibrage.solution } : null, propositions: (r.proposals || []).slice(0, 10) }; });
    return o;
  }
  function validee(r) {
    if (!r || !r.json) return;
    var cal = JSON.parse(r.json), d = donnees(cal), fond = cal.filter(function (x) { return x && x.type === 'base'; })[0] || {}, ici = r.id === courante(), p = ici ? propositions(d) : null, a = ici ? avis() : null;
    verser();
    depuisVignette(r.vignette).then(function (v) {
      return modifier(r.id, function (f) {
        entete(f, r); noterEtat(f, 'validee', d, v);
        var ref = f.etats.optimisee || f.etats.origine;
        f.differences = ref ? ecarts(ref.donnees, d) : []; f.compareeA = f.etats.optimisee ? 'optimisee' : 'origine';
        if (window.TMRegles) TMRegles.observer(f, ici ? TMRegles.caracteristiques() : null);
        f.reglages = reglages(fond); if (p) f.propositions = p; if (a) f.avis = a;
        var neuve = !f.fin; f.fin = ms();
        if (neuve) { var c = compteur(); c.validees++; ecrireCompteur(c); }
      });
    }).then(ecrire).then(maj);
  }

  // ---------- Briefing : toutes les 10 cartes validées ----------
  // { validees : cartes validées depuis le dernier téléchargement, rappel : à partir de combien le proposer de nouveau }
  function compteur() { var c = null; try { c = JSON.parse(lsGet(LS) || 'null'); } catch (e) { c = null; } return c && typeof c === 'object' ? { validees: n(c.validees), rappel: n(c.rappel) || BRIEFING } : { validees: 0, rappel: BRIEFING }; }
  function ecrireCompteur(c) { lsSet(LS, JSON.stringify(c)); }
  function maj() {
    var c = compteur(), i = el('appr-info'), pret = c.validees >= BRIEFING; if (!i) return;
    i.textContent = pret ? 'Briefing prêt : ' + pl(c.validees, 'carte validée', 'cartes validées') + ' depuis le dernier téléchargement.' : pl(c.validees, 'carte validée', 'cartes validées') + ' depuis le dernier briefing (proposé à ' + BRIEFING + ').';
    var b = el('briefing-pret');
    if (c.validees < c.rappel) { if (b) b.remove(); return; }
    if (b) return;
    b = document.createElement('div'); b.id = 'briefing-pret'; b.className = 'appr-carte'; b.setAttribute('role', 'status');
    b.innerHTML = '<b>Briefing prêt</b><span>' + pl(c.validees, 'carte validée', 'cartes validées') + '. Télécharge le journal et envoie-le dans le fil : on en parle ensemble.</span><div><button type="button" class="as-btn alt" data-br="oui">Télécharger le journal</button><button type="button" class="as-btn alt" data-br="non">Plus tard</button></div>';
    b.addEventListener('click', function (e) { var q = e.target.closest('[data-br]'); if (!q) return; if (q.getAttribute('data-br') === 'oui') exporter(); else { var k = compteur(); k.rappel = k.validees + BRIEFING; ecrireCompteur(k); maj(); } });
    document.body.appendChild(b);
  }

  // ---------- Résumé ----------
  function classer(o) { return Object.keys(o).map(function (k) { return Object.assign({ nom: k }, o[k]); }).sort(function (a, b) { return b.n - a.n; }); }
  function compter(o, k, id, v) { var x = o[k] || (o[k] = { n: 0, cartes: {}, somme: 0 }); x.n += v && v.fois || 1; x.cartes[id] = 1; x.somme += v && v.val || 0; }
  function nomCarte(f) { return [f.code, f.titre || 'Sans titre'].filter(Boolean).join(' '); }
  function moyenne(l) { return l.length ? l.reduce(function (s, v) { return s + v; }, 0) / l.length : 0; }
  function resume(l) {
    var faites = l.filter(function (f) { return f.fin; }), gestes = {}, corrections = {}, al = {}, temps = {}, refaits = 0, annules = 0, t = [];
    l.forEach(function (f) {
      f.gestes.forEach(function (g) {
        compter(gestes, g.quoi + (/^(clic|touche)/.test(g.quoi) ? ' « ' + g.detail + ' »' : ''), f.id);
        if (/Annuler|Ctrl\+Z/.test(g.detail)) annules++; if (/Rétablir|Refaire|Ctrl\+Y/.test(g.detail)) refaits++;
      });
      f.alertes.forEach(function (a) { compter(al, a.texte, f.id, { fois: a.n || 1 }); });
      Object.keys(f.temps).forEach(function (k) { temps[k] = (temps[k] || 0) + f.temps[k]; });
    });
    faites.forEach(function (f) { (f.differences || []).forEach(function (d) {
      var k = d.nom + (/^(retiré|ajouté)$/.test(d.quoi) ? ' ' + d.quoi + accord(d) : d.quoi === 'texte' ? ' réécrit' + accord(d) : ' : ' + d.quoi), v = 0;
      if (d.quoi === 'déplacé') { if (Math.abs(d.dy) >= Math.abs(d.dx)) { k = d.nom + ' déplacé' + accord(d) + ' vers le ' + (d.dy > 0 ? 'bas' : 'haut'); v = Math.abs(d.dy); } else { k = d.nom + ' déplacé' + accord(d) + ' vers la ' + (d.dx > 0 ? 'droite' : 'gauche'); v = Math.abs(d.dx); } }
      compter(corrections, k, f.id, { val: v });
    }); });
    var nb = l.length, cartes = function (x) { return Object.keys(x.cartes).length; };
    t.push('JOURNAL D’APPRENTISSAGE', 'Version du site : ' + version(), pl(nb, 'carte') + ', dont ' + pl(faites.length, 'validée') + '.', '');
    t.push('ACTIONS LES PLUS FRÉQUENTES SUR ' + pl(nb, 'CARTE').toUpperCase()); classer(gestes).slice(0, 25).forEach(function (x) { t.push('- ' + x.nom + ' : ' + x.n + ' fois, sur ' + pl(cartes(x), 'carte')); });
    t.push('- Annuler : ' + annules + ' fois ; Rétablir : ' + refaits + ' fois', '');
    t.push('CORRECTIONS LES PLUS FRÉQUENTES (carte rangée par le site → carte validée)'); classer(corrections).sort(function (a, b) { return cartes(b) - cartes(a); }).slice(0, 25).forEach(function (x) { t.push('- ' + x.nom + ' : ' + pl(cartes(x), 'carte') + ' sur ' + faites.length + (x.somme ? ', ' + px(x.somme / x.n) + ' en moyenne' : '')); });
    t.push('', 'TEMPS', '- Par carte validée : ' + duree(moyenne(faites.map(function (f) { return f.actif; }))) + ' de travail en moyenne, ' + duree(moyenne(faites.map(function (f) { return f.fin - f.debut; }))) + ' entre l’ajout et la validation');
    Object.keys(temps).sort(function (a, b) { return temps[b] - temps[a]; }).forEach(function (k) { t.push('- ' + k + ' : ' + duree(temps[k] / Math.max(1, nb)) + ' par carte'); });
    if (window.TMRegles) { var suivi = []; faites.forEach(function (f) { (f.regles || []).forEach(function (x) { suivi.push('- ' + nomCarte(f) + ' : ' + x.phrase); }); }); if (suivi.length) t.push('', 'CE QUE TU AS FAIT DES RÈGLES APPLIQUÉES'); t = t.concat(suivi); }
    t.push('', 'MESSAGES ET ALERTES'); classer(al).slice(0, 20).forEach(function (x) { t.push('- ' + x.nom + ' : ' + x.n + ' fois'); });
    if (window.TMRegles) { t.push('', 'RÈGLES APPRISES'); var r = TMRegles.bilan(); if (r.length) r.forEach(function (x) { t.push('- ' + x); }); else t.push('- aucune'); }
    return t.join('\r\n') + '\r\n';
  }

  // ---------- Téléchargement ----------
  var IMAGES = { photo: '0-photo-d-origine', origine: '1-origine', optimisee: '2-apres-optimisation', validee: '3-validee' }, enExport = false;
  function octets(t) { return new TextEncoder().encode(t); }
  function depuisUrl(u) { var b = atob(u.split(',')[1]), o = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; }
  function texteCarte(f) {
    var t = [nomCarte(f), f.serie ? 'Série : ' + f.serie : 'Hors série', f.fin ? 'Validée. Travail : ' + duree(f.actif) + ', de l’ajout à la validation : ' + duree(f.fin - f.debut) : 'Pas encore validée. Travail : ' + duree(f.actif), ''];
    if (f.fin) { t.push('DIFFÉRENCES ENTRE ' + (f.compareeA === 'optimisee' ? 'LA CARTE RANGÉE PAR LE SITE (' + f.etats.optimisee.par + ')' : 'LA CARTE D’ORIGINE') + ' ET LA CARTE VALIDÉE'); (f.differences.length ? f.differences.map(function (d) { return d.phrase; }) : ['aucune']).forEach(function (x) { t.push('- ' + x); }); }
    f.etapes.forEach(function (x) { t.push('', x.n + '. ' + x.nom.toUpperCase()); x.changements.forEach(function (c) { t.push('- ' + c); }); });
    return t.join('\r\n') + '\r\n';
  }
  function fabriquer() {
    return ecrire().then(toutes).then(function (l) {
      if (!l.length) return null;
      l.sort(function (a, b) { return a.debut - b.debut; });
      var fichiers = [{ nom: 'RESUME.txt', octets: octets(resume(l)) }, { nom: 'journal.json', octets: octets(JSON.stringify({ version: 1, site: version(), regles: window.TMRegles ? TMRegles.liste() : [], cartes: l }, null, 1)) }], pris = {};
      return l.reduce(function (p, f) {
        return p.then(function () { return bdd('images', 'readonly', function (o) { return o.getAllKeys(IDBKeyRange.bound(f.id + '|', f.id + '|\uffff')); }); }).then(function (cles) {
          var d = 'cartes/' + ((f.code ? f.code + '_' : '') + (TMNum.camel(f.titre) || 'SansTitre')); if (pris[d]) d += '_' + f.id; pris[d] = 1;
          fichiers.push({ nom: d + '/differences.txt', octets: octets(texteCarte(f)) });
          return Promise.all((cles || []).map(function (c) { return bdd('images', 'readonly', function (o) { return o.get(c); }).then(function (u) { var k = c.split('|')[1]; fichiers.push({ nom: d + '/' + (IMAGES[k] || k) + '.jpg', octets: depuisUrl(u) }); }); }));
        });
      }, Promise.resolve()).then(function () { return { zip: TMCartes.zip(fichiers), fichiers: fichiers, cartes: l.length }; });
    });
  }
  function exporter() {
    if (enExport) return Promise.resolve();
    enExport = true;
    return fabriquer().then(function (z) {
      if (!z) { TMErgo.toast('Le journal est vide : il se remplit tout seul dès que tu travailles sur une carte.'); return; }
      telecharger(z.zip, 'JOURNAL_APPRENTISSAGE_' + new Date(ms()).toISOString().slice(0, 10) + '.zip');
      ecrireCompteur({ validees: 0, rappel: BRIEFING }); maj();
      TMErgo.toast('Journal téléchargé (' + pl(z.cartes, 'carte') + '). Glisse ce fichier dans le fil.');
    }).catch(function (e) { rate(e); TMDialogue.alerte('Le journal n’a pas pu être téléchargé : ' + (e && e.message || e)); }).then(function () { enExport = false; });
  }

  // ---------- Chronomètre (501) et aperçu de mes corrections ----------
  var _faites = null;   // fiches lues une fois, jusqu'à la prochaine carte validée
  function chrono() {
    var e = el('appr-chrono'), id = courante(); if (!e || !e.offsetParent || !id) return;
    verser();
    _file = _file.then(function () { return Promise.all([fiche(id), _faites || (_faites = toutes())]); }).then(function (r) {
      var f = r[0], l = r[1].filter(function (x) { return x.fin && x.actif && x.id !== id; });
      e.textContent = 'Cette carte : ' + duree(f.actif) + (l.length ? ' · moyenne : ' + duree(moyenne(l.map(function (x) { return x.actif; }))) + ' sur ' + pl(l.length, 'carte') : '');
    }).catch(rate);
  }
  // Carte rangée par le site à gauche, carte actuelle à droite, chaque différence entourée et numérotée.
  function apercu() {
    var id = courante(), d = donnees(calquesIci()), img = photo(), b = aLayers.dragdropdiv0; if (!id) return Promise.resolve();
    return modifier(id, function () {}).then(function () { return fiche(id); }).then(function (f) {
      var k = f.etats.optimisee ? 'optimisee' : 'origine'; if (!f.etats[k]) { TMErgo.toast('Rien à comparer pour l’instant : modifie d’abord la carte.'); return; }
      return bdd('images', 'readonly', function (o) { return o.get(id + '|' + k); }).then(function (av) {
        var l = ecarts(f.etats[k].donnees, d), o = document.createElement('div'); o.className = 'overlay appr-apercu';
        o.innerHTML = '<div class="modal"><h3>Avant / après</h3><div class="appr-duo"><figure><img alt="" src="' + (av || '') + '"><figcaption>' + (k === 'optimisee' ? 'Rangée par le site (' + esc(f.etats[k].par) + ')' : 'Carte d’origine') + '</figcaption></figure><figure><div class="appr-vue"><img alt="" src="' + img + '">' +
          l.map(function (x, i) { if (!x.zone) return ''; var z = x.zone; return '<i style="left:' + z.x / b.width * 100 + '%;top:' + z.y / b.height * 100 + '%;width:' + z.w / b.width * 100 + '%;height:' + z.h / b.height * 100 + '%"><b>' + (i + 1) + '</b></i>'; }).join('') + '</div><figcaption>Maintenant</figcaption></figure></div>' +
          (l.length ? '<ol>' + l.map(function (x) { return '<li>' + esc(x.phrase) + '</li>'; }).join('') + '</ol>' : '<p>Aucune différence.</p>') + '<button type="button" id="appr-apercu-close" style="display:none"></button></div>';
        document.body.appendChild(o); el('appr-apercu-close').onclick = function () { o.remove(); };
      });
    });
  }

  function init() {
    var h = el('sauve-bloc'); if (!h) return;
    var d = document.createElement('div'); d.id = 'appr-bloc';
    d.innerHTML = '<div class="sauve-titre">Journal d’apprentissage</div><button type="button" class="btn" id="btn-journal-appr" title="Un fichier ZIP : tes gestes, les 3 états de chaque carte et leurs différences. À envoyer dans le fil. Tout s’enregistre tout seul, rien n’est envoyé par le site">Exporter le journal d’apprentissage</button><div class="appr-info" id="appr-info"></div>' +
      '<button type="button" class="btn" id="btn-avant-apres" title="La carte rangée par le site à côté de la carte actuelle, avec chaque différence entourée">Voir avant / après</button><div class="appr-info" id="appr-chrono"></div>';
    h.parentNode.insertBefore(d, h.nextSibling);
    el('btn-journal-appr').onclick = function () { exporter(); };
    el('btn-avant-apres').onclick = apercu;
    // « Optimiser la place » et « Harmoniser » : seulement quand ils sont demandés (pas quand le site s'en sert lui-même).
    suivre('Optimiser la place', TMErgo, 'optimiserPlace', true, function (a) { return !!a[0]; });
    suivre('Harmoniser', TMErgo, 'harmonize', true, function () { return !!TMErgo._silentHarmo; });
    suivre('Autre disposition', TMErgo, 'harmoVersion', true, function () { return false; });
    document.addEventListener('tm-optimisee', function (e) { optimisee('Optimiser cette carte', e.detail.complet); });
    document.addEventListener('tm-mes-cartes', origine);
    document.addEventListener('tm-carte-validee', function (e) { _faites = null; validee(e.detail); });
    document.addEventListener('tm-avis-applique', function (e) { if (e.detail && !e.detail.memeJeu) geste('avis appliqué', (e.detail.source === 'gpt' ? 'ChatGPT' : 'Claude') + ' : ' + e.detail.quoi + ' = ' + e.detail.valeur); });
    suivreAlertes(); maj();
    setInterval(veillerIllustration, 1000); setInterval(chrono, 2000); setInterval(ecrire, 5000);
    window.addEventListener('pagehide', ecrire); document.addEventListener('visibilitychange', function () { if (document.hidden) ecrire(); });
  }
  if (document.readyState === 'complete') init(); else window.addEventListener('load', init);
  window.TMApprentissage = { geste: geste, ecarts: ecarts, donnees: donnees, calquesIci: calquesIci, decrire: decrire, exporter: exporter, fabriquer: fabriquer, apercu: apercu, toutes: function () { return ecrire().then(toutes); }, fiche: fiche, modifier: modifier, ecrire: ecrire, maj: maj, compteur: compteur };
})();
