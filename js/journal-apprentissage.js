// Point 500 (26 décembre 2026) : JOURNAL D'APPRENTISSAGE, tout automatique. Julien le télécharge toutes les 10 cartes et l'envoie dans le fil : on
// y voit ses gestes et ses corrections, pour changer le site en conséquence. Le site n'envoie rien lui-même, à personne.
//  - Pour chaque carte, 3 états : « origine » (juste après l'import ou l'ajout), « optimisee » (après le rangement du site), « validee ».
//    Un état = les calques en clair (place, taille, texte, coût, badges) + une petite image de la carte (450 px, JPEG).
//  - Les grosses actions (Optimiser la place, Harmoniser, illustration remplacée) sont gardées aussi : « etapes ».
//  - Gestes : fournis par js/journal.js (TMJournal.action), qui ne note jamais les champs de clés API ni les mots de passe.
//  - Points 529 à 531 (26 décembre) : attente de l'IA à part du travail, coût de l'IA, bouton qui a écrit chaque texte, consignes tapées, fenêtre ou
//    onglet ouvert, suggestions des avis suivies ou non, écarts d'import ; « captures » = la carte photographiée au fil du travail (12 au plus).
//    Un export ne contient que les cartes nouvelles, plus un historique léger de toutes les autres ; une fois le fichier bien reçu, leurs images
//    sont effacées du navigateur (nettoyer()).
//  - La page ne peut pas photographier sa propre interface : le navigateur demande une permission à chaque fois. Seule la CARTE est prise.
//  - Rangement : IndexedDB « tm_apprentissage » : `cartes` (fiches légères) et `images` (clé « carte|état »). 200 cartes au plus.
//    Rien n'est écrit dans les cartes ni dans les RAW.
(function () {
  'use strict';
  if (window.TM_COULISSES) return;
  var MAX_CARTES = 200, MAX_GESTES = 20000, MAX_ETAPES = 100, LARGEUR = 450, PAUSE = 60000, BRIEFING = 10, MAX_CAPTURES = 200, CAPTURE = 20000, LS = 'tm_apprentissage';
  var fiches = {}, tampon = {}, sale = {}, dernierGeste = null, _file = Promise.resolve();
  function el(id) { return document.getElementById(id); }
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
      if (l._sm && (l._sm.row === 'neg' || l._sm.psg === '-' || l._sm.neg)) o.moins = true;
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
  function reduire(src, w, h, large, q) {
    var c = document.createElement('canvas'); c.width = large || LARGEUR; c.height = Math.round(c.width * h / w);
    var g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', q || 0.75);
  }
  function photo(large, q) { try { return withCleanCanvas(function () { var c = el('cmcanvas'); return reduire(c, c.width, c.height, large, q); }); } catch (e) { rate(e); return ''; } }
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
  // Espaces insécables, retours à la ligne : le même texte à l'œil n'est pas une réécriture (« 2 titanes » → « 2 titanes »).
  function memeTexte(a, b) { return a.texte === b.texte || (a.texte !== undefined && b.texte !== undefined && String(a.texte).replace(/\s+/g, ' ').trim() === String(b.texte).replace(/\s+/g, ' ').trim()); }
  function ecarts(avant, apres) {
    var out = [], reste = apres.calques.slice(), paires = [];
    function dire(c, quoi, phrase, plus) { out.push(Object.assign({ genre: c.genre, nom: c.nom, quoi: quoi, zone: zone(c), phrase: phrase }, plus)); }
    var e = accord;
    function prendre(a, exact) {
      var m = -1, d0 = Infinity;
      reste.forEach(function (b, i) { if (!memeSorte(a, b)) return; var d = Math.abs(a.x - b.x) + Math.abs(a.y - b.y); if (exact && (d >= 1 || !memeTexte(a, b))) return; if (d < d0) { d0 = d; m = i; } });
      return m < 0 ? null : reste.splice(m, 1)[0];
    }
    var seuls = avant.calques.filter(function (a) { var b = prendre(a, true); if (b) paires.push([a, b]); return !b; });
    seuls.forEach(function (a) { var b = prendre(a, false); if (b) paires.push([a, b]); else dire(a, 'retiré', a.nom + ' retiré' + e(a), { texte: a.texte }); });
    reste.forEach(function (b) { dire(b, 'ajouté', b.nom + ' ajouté' + e(b), { texte: b.texte }); });
    if (avant.modele !== apres.modele) out.push({ genre: 'modele', nom: 'modèle', quoi: 'changé', phrase: 'modèle de carte changé : ' + avant.modele + ' → ' + apres.modele });
    paires.forEach(function (p) {
      var a = p[0], b = p[1], dx = b.x - a.x, dy = b.y - a.y, dh = b.h - a.h;
      if (!memeTexte(a, b)) dire(b, 'texte', b.nom + ' réécrit' + e(b) + ' : « ' + court(a.texte) + ' » → « ' + court(b.texte) + ' »', { de: a.texte, a: b.texte });
      if (Math.abs(dx) >= 1 || Math.abs(dy) >= 1) dire(b, 'déplacé', b.nom + ' déplacé' + e(b) + ' de ' + sens(dx, dy), { dx: dx, dy: dy, memeTexte: memeTexte(a, b) });
      if (Math.abs(dh) >= 1 || Math.abs(b.l - a.l) >= 1) dire(b, 'taille', b.nom + (a.texte !== undefined ? ' : ' + [Math.abs(dh) >= 1 ? 'taille ' + px(a.h) + ' → ' + px(b.h) : '', Math.abs(b.l - a.l) >= 1 ? 'largeur ' + px(a.l) + ' → ' + px(b.l) : ''].filter(Boolean).join(', ') : ' : ' + px(a.l) + ' × ' + px(a.h) + ' → ' + px(b.l) + ' × ' + px(b.h)), { dl: b.l - a.l, dh: dh });
      if ((a.police || '') !== (b.police || '')) dire(b, 'police', b.nom + ' : autre police');
      if (a.quantite !== b.quantite) dire(b, 'quantité', b.nom + ' : quantité ' + (a.quantite || 1) + ' → ' + (b.quantite || 1));
      if (a.cle && a.moins !== undefined !== (b.moins !== undefined)) dire(b, 'signe', b.nom + ' : ' + (b.moins ? 'signe « − » ajouté' : 'signe « − » retiré'));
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
          var d = donnees(JSON.parse(r.json)); noterEtat(f, 'origine', d, v, r.valide ? 'carte déjà validée avant ce journal' : '');
          if (_lu && _lu.id === id) f.ecartsImport = ecartsLecture(_lu.lu, d); if (_lu && _lu.id === id) _lu = null;
          f.dejaValidee = !!r.valide;
          if (im) garderImage(id, 'photo', reduire(im, im.naturalWidth || im.width, im.naturalHeight || im.height));
        });
      });
    }).catch(rate);
  }
  // ---------- Écarts d'import (points 526 et 529) ----------
  // _lu : ce que la lecture de l'image a vu (js/import.js, resumeLu), comparé à la carte réellement importée.
  var _lu = null;
  function iconesDe(d) {
    var o = { icones: {}, moins: {}, boites: 0, fleches: 0 };
    d.calques.forEach(function (c) {
      if (c.genre === 'production') o.boites++;
      if (c.cle === 'misc/arrow' || c.cle === 'misc/arrow_black') o.fleches++;
      if (!c.cle || c.prerequis || c.pv || /^(templates|requisites|VPs|expansions?|icons_extensions|parties)$/.test(c.genre) || (c.genre === 'tags' && c.y < 200) || (c.genre === 'misc' && c.cle !== 'misc/megacredit')) return;
      var q = Number(c.quantite) || 1; o.icones[c.cle] = (o.icones[c.cle] || 0) + q; if (c.moins) o.moins[c.cle] = (o.moins[c.cle] || 0) + q;
    });
    return o;
  }
  function ecartsLecture(lu, d) {
    var ici = iconesDe(d), out = [];
    if (lu.boites !== ici.boites) out.push('boîtes de production : ' + lu.boites + ' sur l’original, ' + ici.boites + ' sur la carte importée');
    if (lu.fleches > ici.fleches) out.push('flèches : ' + lu.fleches + ' sur l’original, ' + ici.fleches + ' sur la carte importée');
    Object.keys(Object.assign({}, lu.icones, ici.icones)).forEach(function (k) {
      if (/^misc\//.test(k) && k !== 'misc/megacredit') return;
      var a = lu.icones[k] || 0, b = ici.icones[k] || 0; if (a !== b) out.push('icône ' + nomIcone(k) + ' : ' + a + ' sur l’original, ' + b + ' sur la carte importée');
      else if ((lu.moins[k] || 0) !== (ici.moins[k] || 0)) out.push('icône ' + nomIcone(k) + ' : signe « − » différent de l’original');
    });
    return out;
  }
  // Point 540 : le logo d'extension est posé par la série, pas lu sur l'original : jamais un écart. Les cartes du journal notées avant
  // cette correction gardent leurs fausses lignes (« icône Violet 2 : 0 sur l’original… ») : elles sont écartées à l'affichage.
  function sansLogos(l) {
    var noms = Catalogue.table('text', ['icons_extensions']), debuts = Object.keys(noms).map(function (k) { return 'icône ' + noms[k] + ' : 0 sur l’original'; });
    return (l || []).filter(function (x) { return !debuts.some(function (d) { return x.indexOf(d) === 0; }); });
  }
  // Carte importée → carte rangée par le site : boîtes réunies ou séparées, icônes en plus ou en moins, signes.
  function ecartsRangement(f) {
    var a = f.etats.origine, b = f.etats.optimisee; if (!a || !b) return [];
    var na = iconesDe(a.donnees).boites, nb = iconesDe(b.donnees).boites, out = na === nb ? [] : ['boîtes de production : ' + na + ' à l’import, ' + nb + ' après rangement (' + (nb < na ? 'réunies' : 'séparées') + ')'];
    return out.concat(ecarts(a.donnees, b.donnees).filter(function (x) { return x.genre !== 'production' && !/^(illustration|image|line)$/.test(x.genre) && /^(ajouté|retiré|quantité|signe)$/.test(x.quoi); }).map(function (x) { return x.phrase; }));
  }

  // ---------- Captures de la carte au fil du travail (point 530) ----------
  function enFrappe() { var a = document.activeElement; return !!a && (a.isContentEditable || a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && /^(text|search|number)$/.test(a.type))) && a.getClientRects().length > 0; }
  var _cap = { id: null, d: null, sig: '', t: 0 }, _appui = false, _annules = 0;
  function capturer(pourquoi) {
    var id = courante(); if (!id || _appui || TMSeries.ouvertureEnCours()) return false;
    if (!pourquoi && enFrappe()) return false;   // un texte à moitié tapé (« sur vos . Placez… ») n'est pas un état de la carte
    var l = calquesIci(); if (!l.length) return false;
    var d = donnees(l), sig = JSON.stringify(d);
    if (_cap.id !== id) { _cap = { id: id, d: d, sig: sig, t: ms() }; return false; }   // carte qui vient de s'ouvrir : point de départ
    if (sig === _cap.sig) return false;
    if (!pourquoi && ms() - _cap.t < CAPTURE) return false;
    var ch = ecarts(_cap.d, d).map(function (x) { return x.phrase; }); _cap = { id: id, d: d, sig: sig, t: ms() };
    if (!ch.length) return false;
    var img = photo(360, 0.6);
    modifier(id, function (f) {
      var c = f.captures || (f.captures = []), k = c.length ? c[c.length - 1].n + 1 : 1;
      TMHistoire.inscrire(f, { t: ms(), type: 'changements', pourquoi: pourquoi || '', changements: ch }); c.push({ n: k, t: ms(), pourquoi: pourquoi || '', changements: ch }); garderImage(id, 'capture' + k, img);
      if (c.length <= MAX_CAPTURES) return;
      // Trop de captures : celle qui suit de plus près la précédente s'efface, ses changements passent à la suivante.
      var m = 0; for (var i = 1; i < c.length - 1; i++) if (!c[i].pourquoi && (m === 0 || c[i].t - c[i - 1].t < c[m].t - c[m - 1].t)) m = i;
      var v = c.splice(m, 1)[0]; c[m].changements = v.changements.concat(c[m].changements).slice(-60);
      bdd('images', 'readwrite', function (o) { return o.delete(id + '|capture' + v.n); }).catch(rate);
    });
    return true;
  }

  // ---------- Textes, consignes, coût, attente (point 529) ----------
  // Attente de l'IA : temps pendant lequel au moins une demande est en route.
  var _ia = { n: 0, depuis: 0, total: 0 };
  function iaMs() { return _ia.total + (_ia.n ? ms() - _ia.depuis : 0); }
  function suivreIA() {
    var vrai = window.fetch; if (!vrai) return;
    window.fetch = function (u) {
      var p = vrai.apply(this, arguments); if (!/^https:\/\/api\.(anthropic|openai)\.com\//.test(String(u && u.url || u))) return p;
      if (window.TMHistoire) { try { TMHistoire.appelIA(String(u && u.url || u), arguments[1], p); } catch (e) { rate(e); } }   // point 723
      if (!_ia.n++) _ia.depuis = ms();
      function fin() { if (!--_ia.n) _ia.total += ms() - _ia.depuis; }
      p.then(fin, fin); return p;
    };
  }
  function masquer(t) { return String(t || '').replace(/\b(?:sk|key|pk|ghp|xox)[-_][\w-]{6,}/gi, '[clé masquée]'); }
  function sansCle(t) { return masquer(t).replace(/\s+/g, ' ').trim().slice(0, 5000); }
  // Fenêtre ou onglet ouvert au moment du geste.
  var LIEUX = { 'eq-overlay': 'Avis Claude', 'gpt-overlay': 'Avis ChatGPT', 'atl-overlay': 'Atelier d’images', 'imp-overlay': 'Import', 'gen-overlay': 'Générateur', 'serie-overlay': 'Analyse de série', 'settings-overlay': 'Paramètres' };
  function lieu() {
    var o = [].filter.call(document.querySelectorAll('.overlay, #settings-overlay'), function (e) { return !e.classList.contains('hidden') && e.getClientRects().length; }).pop();
    if (o) { var h = o.querySelector('h2, h3'); return LIEUX[o.id] || (h ? 'fenêtre ' + court(h.textContent).slice(0, 40) : 'fenêtre'); }
    var t = document.querySelector('.as-tab.on'); return t && t.getClientRects().length ? 'onglet ' + t.textContent.trim() : 'carte';
  }
  // Bouton d'où vient chaque nouveau texte de la carte.
  var _tx = { id: null, t: null }, _clic = null, CHAMPS = [['titre', 'titre'], ['effet', 'texte d’effet'], ['description', 'description'], ['ambiance', 'texte d’ambiance']];
  function veillerTextes() {
    var id = courante(); if (!id || TMSeries.ouvertureEnCours()) return;
    var a = document.activeElement, tape = !!a && (a.isContentEditable || /^(INPUT|TEXTAREA)$/.test(a.tagName)) && a.getClientRects().length > 0; if (tape && _tx.id === id) { _tx.main = a.id === 'inputdata' || a.isContentEditable || _tx.main; return; }
    var d = donnees(calquesIci()), av = _tx, l = [];
    _tx = { id: id, t: {} }; CHAMPS.forEach(function (c) { _tx.t[c[0]] = d[c[0]]; });
    if (av.id !== id || !av.t) return;
    CHAMPS.forEach(function (c) { var x = av.t[c[0]], y = d[c[0]]; if (normal(x) !== normal(y) && y) l.push({ t: ms(), quoi: c[1], par: av.main ? 'écrit à la main' : _clic ? _clic.nom + (_clic.ou && _clic.ou !== 'carte' ? ' (' + _clic.ou + ')' : '') : 'le site', avant: x || '', texte: y }); });
    if (l.length) modifier(id, function (f) { f.textes = (f.textes || []).concat(l).slice(-1000); l.forEach(function (x) { TMHistoire.inscrire(f, { t: x.t, type: 'texte', quoi: x.quoi, par: x.par, avant: x.avant, apres: x.texte }); }); });
  }
  // Consignes écrites à l'IA (« Ton idée », commentaires…) : jamais un champ de clé ni de mot de passe.
  var _saisie = {};
  function suivreConsignes() {
    document.addEventListener('input', function (e) {
      var i = e.target; if (!i || !(i.tagName === 'TEXTAREA' || i.id === 'zr-idee') || i.id === 'inputdata' || /key|cl[eé]\b|pass|mdp/i.test(i.id + ' ' + (i.name || '')) || i.closest('#settings-overlay')) return;
      _saisie[i.id || i.getAttribute('data-hint') || i.getAttribute('data-cons') || 'texte'] = { champ: court(i.placeholder).slice(0, 50) || i.id, texte: i.value, t: ms(), id: courante(), ou: lieu() };
    }, true);
    // Point 723 : une phrase dictée (js/dictee.js) ne passe pas par le clavier : le champ voisin du micro est relu.
    document.addEventListener('tm-dictee', function (e) {
      var b = e.detail.bouton, p = b, i = null; for (var k = 0; k < 4 && p && !i; k++) { p = p.parentElement; i = p && p.querySelector('textarea, input[type="text"], input:not([type])'); }
      if (i && (i.id === 'inputdata' || /key|cl[eé]\b|pass|mdp/i.test(i.id + ' ' + (i.name || '')) || i.closest('#settings-overlay'))) return;
      _saisie[i && i.id || 'dictee'] = { champ: i ? court(i.placeholder).slice(0, 50) || i.id || 'dictée' : 'dictée', texte: i && i.value.trim() || e.detail.texte, t: ms(), id: courante(), ou: lieu(), dictee: true };
    });
  }
  function rangerConsignes(tout) {
    Object.keys(_saisie).forEach(function (k) {
      var s = _saisie[k]; if (!tout && ms() - s.t < 3000) return; delete _saisie[k];
      var t = sansCle(s.texte); if (!s.id || t.length < 3) return;
      modifier(s.id, function (f) { var l = f.consignes || (f.consignes = []), d = l[l.length - 1]; if (d && d.champ === s.champ && (t.indexOf(d.texte) === 0 || d.texte.indexOf(t) === 0)) { if (t.length > d.texte.length) d.texte = t; TMHistoire.consigne(f, s, t); return; } l.push({ t: s.t, champ: s.champ, ou: s.ou, texte: t, dictee: s.dictee || undefined }); if (l.length > 500) l.shift(); TMHistoire.consigne(f, s, t); });
    });
  }
  function suivreCout() {
    document.addEventListener('tm-depense', function () {
      var e = TMCost.liste()[0], id = courante(); if (!e || !id) return;
      modifier(id, function (f) { var c = f.cout || (f.cout = { total: 0, detail: {} }); c.total += e.usd; c.detail[e.k] = (c.detail[e.k] || 0) + e.usd; });
    });
  }
  // Toutes les suggestions d'un avis, avec ce que Julien en a fait.
  function suggestions(id, source, r) {
    var o = [], vus = {}, faits = (fiches[id] && fiches[id].avisSuivis || []).filter(function (x) { return x.source === source; });
    function lireUne(x) { if (vus[x.quoi + x.valeur]) return; vus[x.quoi + x.valeur] = 1; o.push({ quoi: x.quoi, valeur: x.valeur, appliquee: faits.some(function (y) { return y.quoi === x.quoi && String(y.valeur) === String(x.valeur); }) }); }
    (function lire(x) {
      if (!x || typeof x !== 'object') return;
      if (x.quoi && x.valeur !== undefined) lireUne(x);
      Object.keys(x).forEach(function (k) { lire(x[k]); });
    })(r.synthese);
    var p = r.synthese && r.synthese.proposition; if (p) ['titre', 'ambiance'].forEach(function (k) { if (p[k]) lireUne({ quoi: k, valeur: p[k] }); });   // point 581
    return o;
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
      // La même liste que la fois d'avant (CE026 : trois fois de suite) : comptée, pas répétée.
      var ch = av ? ecarts(av.donnees, ap.donnees).map(function (x) { return x.phrase; }) : [], meme = av && f.etapes.filter(function (x) { return x.nom === nom; }).pop();
      if (meme && JSON.stringify(meme.changements) === JSON.stringify(ch)) { meme.fois = (meme.fois || 1) + 1; return; }
      var k = f.etapes.length ? f.etapes[f.etapes.length - 1].n + 1 : 1;
      f.etapes.push({ n: k, t: ms(), nom: nom, changements: ch }); if (av) TMHistoire.inscrire(f, { t: ms(), type: 'etape', nom: nom, changements: ch });   // l'illustration a son propre événement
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
    if (id && id === avant.id && (avant.im || im)) TMHistoire.noter(id, { type: 'illustration', quoi: !im ? 'retirée' : avant.im ? 'remplacée' : 'posée', origine: im ? origineImage(l) : '', idee: im ? ideeImage(l) : '' }, [avant.im && [avant.im, 'image-d-avant'], im && [im, 'image-posee']]);
    if (id && id === avant.id && avant.im && im) etape(id, 'Illustration remplacée', null, { image: photo() }, false);
  }

  function estIllustration(x) { return !!x && /^(embedded|userFile|webFile)$/.test(x.type) && !x._logo && !x._hzLogo && !x._isReference && !x._inconnu && x.alpha !== 0 && !!(x._art || x._origine || x._artIdea || x._artPrompt || x._atlId || /^illustration /.test(x.filename || '')); }
  function ideeImage(l) { return !l ? '' : l._origine ? 'Illustration d’origine' : l._artIdea || ''; }
  function origineImage(l) { return l._origine ? 'image de la carte d’origine' : l._artIdea || l._artPrompt || l._brouillon || /générée/.test(l.filename || '') ? 'proposée par le site' : 'fichier « ' + (l.filename || 'image') + ' » mis par Julien'; }

  // ---------- Gestes, alertes, temps ----------
  var SORTES = [['illustration', /illustration|image|atelier|luminosité|contraste|vignettage|réglage auto|style/i], ['titre', /titre/i], ['équilibrage', /équilibr|prix|coût|avis|m€/i], ['texte', /texte|ambiance|description|effet|écrire|inputdata/i],
    ['rangement', /harmoniser|optimiser|disposition|aimant|aligner|centrer/i], ['navigation', /carte|série|accueil|fichier|zoom|paramètres|export|sauvegarder/i], ['icônes', /calque|icône|lib|glisser|quantité/i], ['autres gestes', /./]];
  function sorte(t) { return SORTES.filter(function (s) { return s[1].test(t); })[0][0]; }
  // Appelé par js/journal.js pour chaque action notée ; plus = { souris: [x, y] } ou { dx, dy } en pixels de la carte.
  function carteFinie() { return !!(window.TMOptim && TMOptim.estValidee()); }
  function geste(quoi, detail, plus) {
    var id = courante(); if (!id) return;
    var t = ms(), g = { t: t, quoi: quoi, detail: plus && plus.nom || detail || '', ou: lieu() };
    if (/^clic/.test(quoi)) { rangerConsignes(true); _clic = { nom: g.detail, ou: g.ou }; }
    if (/^Ctrl\+Z|^Annuler/.test(g.detail)) { if (++_annules === 3) setTimeout(function () { capturer('après 3 « Annuler » de suite'); }, 300); } else _annules = 0;
    if (dernierGeste && dernierGeste.id === id) { g.apres = t - dernierGeste.t; var at = Math.min(g.apres, iaMs() - dernierGeste.ia); if (g.apres > 5000 && at > 1000) g.attente = Math.round(at); }
    if (carteFinie()) g.apresValidation = true;   // point 603 : le chronomètre de la carte est arrêté
    if (plus && plus.souris) g.souris = plus.souris;
    if (plus && plus.dx !== undefined) { g.dx = plus.dx; g.dy = plus.dy; g.distance = Math.round(Math.sqrt(plus.dx * plus.dx + plus.dy * plus.dy)); }
    dernierGeste = { id: id, t: t, ia: iaMs() };
    (tampon[id] || (tampon[id] = [])).push(g);
  }
  function verser() {
    var t = tampon; tampon = {};
    Object.keys(t).forEach(function (id) {
      modifier(id, function (f) {
        t[id].forEach(function (g) {
          f.gestes.push(g);
          var d = (g.apres || 0) - (g.attente || 0), s = sorte(g.quoi + ' ' + g.detail); if (d > PAUSE) d = 0;   // une pause n'est pas du travail, l'attente de l'IA non plus
          if (g.apresValidation) return;   // point 603 : la carte est finie ; le temps repart si elle est dévalidée
          f.attente = (f.attente || 0) + (g.attente || 0); f.lieux = f.lieux || {}; f.lieux[g.ou] = (f.lieux[g.ou] || 0) + d;
          f.actif += d; f.temps[s] = (f.temps[s] || 0) + d;
        });
        if (f.gestes.length > MAX_GESTES) { f.gestesOublies = (f.gestesOublies || 0) + f.gestes.length - MAX_GESTES; f.gestes = f.gestes.slice(-MAX_GESTES); }
      });
    });
  }
  function alerte(genre, texte) {
    texte = String(texte || '').replace(/\s+/g, ' ').trim().slice(0, 300); var id = courante(); if (!texte || !id) return;
    modifier(id, function (f) { var d = f.alertes[f.alertes.length - 1]; if (d && d.texte === texte) { d.n = (d.n || 1) + 1; return; } f.alertes.push({ t: ms(), genre: genre, texte: texte }); if (f.alertes.length > 1000) f.alertes.shift(); });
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
  var REGLAGES = ['tm_optim_mode', 'tm_ton_ambiance', 'tm_mode_expert', 'tm_titre_auto', 'tm_optim_cases', 'tm_optim_avance_490', 'tm_optim_fond_490', 'tm_coche_suivante', 'tm_niveau_claude', 'tm_niveau_chatgpt', 'tm_serie_tolerance'];
  function reglages(fond) {
    var o = { prixAuto: !!fond._autoCost, aimant: !fond._magOff, tolerance: Number(lsGet('tm_serie_tolerance')) || null };
    REGLAGES.forEach(function (k) { var v = lsGet(k); if (v !== null) o[k] = v; });
    var ch = window.TMCharte ? Object.keys(TMCharte.tout()) : []; if (ch.length) o.charteModifiee = ch;   // point 750 : parties de la charte modifiées par l'auteur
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
    Object.keys(t).forEach(function (k) { var r = t[k].res || {}, s = r.synthese || {}; o[k] = { quand: t[k].when, verdict: s.verdict || '', style: s.style || '', cout: r.cost, equilibrage: s.equilibrage ? { ok: s.equilibrage.ok, solution: s.equilibrage.solution } : null, propositions: (r.proposals || []).slice(0, 10), suggestions: suggestions(courante(), k, r) }; });
    return o;
  }
  function validee(r) {
    if (!r || !r.json) return;
    var cal = JSON.parse(r.json), d = donnees(cal), fond = cal.filter(function (x) { return x && x.type === 'base'; })[0] || {}, ici = r.id === courante(), p = ici ? propositions(d) : null, a = ici ? avis() : null;
    rangerConsignes(true); if (ici) capturer('carte validée'); verser();
    depuisVignette(r.vignette).then(function (v) {
      return modifier(r.id, function (f) {
        entete(f, r); noterEtat(f, 'validee', d, v);
        var ref = f.etats.optimisee || f.etats.origine;
        f.differences = ref ? ecarts(ref.donnees, d) : []; f.compareeA = f.etats.optimisee ? 'optimisee' : 'origine';
        if (window.TMRegles) TMRegles.observer(f, ici ? TMRegles.caracteristiques() : null);
        f.ecartsRangement = ecartsRangement(f);
        f.reglages = reglages(fond); if (p) f.propositions = p; if (a) f.avis = a;
        // Point 783 : une image posée depuis la colonne Écriture ou la zone à droite n'a pas le champ _art (réservé aux images déposées) : on la reconnaît aussi à son idée, à son nom ou à son origine.
        var ill = cal.filter(estIllustration)[0]; TMHistoire.inscrire(f, { t: ms(), type: 'validee', titre: d.titre, ambiance: d.ambiance, effet: d.effet, description: d.description, cout: d.cout, idee: ideeImage(ill) || (ill ? origineImage(ill) : '') });
        var mien = TMHistoire.siens(f); if (mien) TMTon.retenir(mien);   // point 722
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
  // Gestes comptés par sorte ; une carte déjà exportée ne garde que ces nombres (f.comptes).
  function comptes(f) { var o = Object.assign({}, f.comptes); f.gestes.forEach(function (g) { var k = g.quoi + (/^(clic|touche)/.test(g.quoi) ? ' « ' + g.detail + ' »' : ''); o[k] = (o[k] || 0) + 1; }); return o; }
  function classer(o) { return Object.keys(o).map(function (k) { return Object.assign({ nom: k }, o[k]); }).sort(function (a, b) { return b.n - a.n; }); }
  function compter(o, k, id, v) { var x = o[k] || (o[k] = { n: 0, cartes: {}, somme: 0 }); x.n += v && v.fois || 1; x.cartes[id] = 1; x.somme += v && v.val || 0; }
  function nomCarte(f) { return [f.code, f.titre || 'Sans titre'].filter(Boolean).join(' '); }
  function moyenne(l) { return l.length ? l.reduce(function (s, v) { return s + v; }, 0) / l.length : 0; }
  function resume(l) {
    var faites = l.filter(function (f) { return f.fin; }), gestes = {}, corrections = {}, al = {}, temps = {}, refaits = 0, annules = 0, t = [], modeles = 0;
    l.forEach(function (f) {
      var c = comptes(f); Object.keys(c).forEach(function (k) {
        compter(gestes, k, f.id, { fois: c[k] });
        if (/Annuler|Ctrl\+Z/.test(k)) annules += c[k]; if (/Rétablir|Refaire|Ctrl\+Y/.test(k)) refaits += c[k];
      });
      f.alertes.forEach(function (a) { compter(al, a.texte, f.id, { fois: a.n || 1 }); });
      Object.keys(f.temps).forEach(function (k) { temps[k] = (temps[k] || 0) + f.temps[k]; });
    });
    faites.forEach(function (f) { var autre = (f.differences || []).some(function (d) { return d.genre === 'modele'; }); if (autre) modeles++; (f.differences || []).forEach(function (d) {
      if (autre && /^(déplacé|taille)$/.test(d.quoi)) return;   // autre modèle de carte (CE038) : tout a bougé, la moyenne n'aurait pas de sens
      var k = d.nom + (/^(retiré|ajouté)$/.test(d.quoi) ? ' ' + d.quoi + accord(d) : d.quoi === 'texte' ? ' réécrit' + accord(d) : ' : ' + d.quoi), v = 0;
      if (d.quoi === 'déplacé') { if (Math.abs(d.dy) >= Math.abs(d.dx)) { k = d.nom + ' déplacé' + accord(d) + ' vers le ' + (d.dy > 0 ? 'bas' : 'haut'); v = Math.abs(d.dy); } else { k = d.nom + ' déplacé' + accord(d) + ' vers la ' + (d.dx > 0 ? 'droite' : 'gauche'); v = Math.abs(d.dx); } }
      compter(corrections, k, f.id, { val: v });
    }); });
    var nb = l.length, cartes = function (x) { return Object.keys(x.cartes).length; };
    t.push('JOURNAL D’APPRENTISSAGE', 'Version du site : ' + version(), pl(nb, 'carte') + ', dont ' + pl(faites.length, 'validée') + '.', '');
    t.push('ACTIONS LES PLUS FRÉQUENTES SUR ' + pl(nb, 'CARTE').toUpperCase()); classer(gestes).slice(0, 25).forEach(function (x) { t.push('- ' + x.nom + ' : ' + x.n + ' fois, sur ' + pl(cartes(x), 'carte')); });
    t.push('- Annuler : ' + annules + ' fois ; Rétablir : ' + refaits + ' fois', '');
    t.push('CORRECTIONS LES PLUS FRÉQUENTES (carte rangée par le site → carte validée)'); classer(corrections).sort(function (a, b) { return cartes(b) - cartes(a); }).slice(0, 25).forEach(function (x) { t.push('- ' + x.nom + ' : ' + pl(cartes(x), 'carte') + ' sur ' + faites.length + (x.somme ? ', ' + px(x.somme / x.n) + ' en moyenne' : '')); });
    if (modeles) t.push('- (déplacements non comptés sur ' + pl(modeles, 'carte') + ' : le modèle a changé)');
    t.push('', 'TEMPS', '- Par carte validée : ' + duree(moyenne(faites.map(function (f) { return f.actif; }))) + ' de travail en moyenne, ' + duree(moyenne(faites.map(function (f) { return f.fin - f.debut; }))) + ' entre l’ajout et la validation');
    Object.keys(temps).sort(function (a, b) { return temps[b] - temps[a]; }).forEach(function (k) { t.push('- ' + k + ' : ' + duree(temps[k] / Math.max(1, nb)) + ' par carte'); });
    var avecAttente = faites.filter(function (f) { return f.attente !== undefined; }), avecCout = faites.filter(function (f) { return f.cout; });
    if (avecAttente.length) t.push('- attente de l’IA (hors travail) : ' + duree(moyenne(avecAttente.map(function (f) { return f.attente; }))) + ' par carte validée');
    if (avecCout.length) t.push('- coût de l’IA : ' + TMCost.format(moyenne(avecCout.map(function (f) { return f.cout.total; }))) + ' par carte validée (préparation de la carte suivante comprise)');
    var lieux = {}; l.forEach(function (f) { Object.keys(f.lieux || {}).forEach(function (k) { lieux[k] = (lieux[k] || 0) + f.lieux[k]; }); });
    if (Object.keys(lieux).length) { t.push('', 'OÙ TU TRAVAILLES (fenêtre ou onglet ouvert)'); Object.keys(lieux).sort(function (a, b) { return lieux[b] - lieux[a]; }).slice(0, 12).forEach(function (k) { t.push('- ' + k + ' : ' + duree(lieux[k])); }); }
    var ecrits = {}; l.forEach(function (f) { (f.textes || []).forEach(function (x) { compter(ecrits, x.quoi + ' : ' + x.par, f.id); }); });
    if (Object.keys(ecrits).length) { t.push('', 'QUI A ÉCRIT LES TEXTES'); classer(ecrits).slice(0, 20).forEach(function (x) { t.push('- ' + x.nom + ' : ' + x.n + ' fois'); }); }
    var sugg = { oui: 0, non: 0 }; faites.forEach(function (f) { Object.keys(f.avis || {}).forEach(function (k) { (f.avis[k].suggestions || []).forEach(function (x) { sugg[x.appliquee ? 'oui' : 'non']++; }); }); });
    if (sugg.oui + sugg.non) t.push('', 'SUGGESTIONS DES AVIS', '- suivies : ' + sugg.oui + ' ; ignorées : ' + sugg.non);
    t = t.concat(TMHistoire.resume(l));
    var imp = []; l.forEach(function (f) { sansLogos(f.ecartsImport).concat(f.ecartsRangement || []).forEach(function (x) { imp.push('- ' + nomCarte(f) + ' : ' + x); }); });
    if (imp.length) t.push('', 'ÉCARTS ENTRE L’ORIGINAL, L’IMPORT ET LE RANGEMENT'); t = t.concat(imp.slice(0, 60));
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
    if (f.attente || f.cout) t.push('', 'Attente de l’IA : ' + duree(f.attente || 0) + (f.cout ? ' ; coût de l’IA : ' + TMCost.format(f.cout.total) : ''));
    function bloc(titre, l) { if (l && l.length) { t.push('', titre); l.forEach(function (x) { t.push('- ' + x); }); } }
    bloc('ÉCARTS ENTRE L’ORIGINAL ET LA CARTE IMPORTÉE', sansLogos(f.ecartsImport)); bloc('ÉCARTS ENTRE LA CARTE IMPORTÉE ET LA CARTE RANGÉE', f.ecartsRangement);
    bloc('QUI A ÉCRIT LES TEXTES', (f.textes || []).map(function (x) { return x.quoi + ', ' + x.par + ' : « ' + court(x.texte) + ' »'; }));
    bloc('TES CONSIGNES', (f.consignes || []).map(function (x) { return (x.ou && x.ou !== 'carte' ? x.ou + ', ' : '') + x.champ + ' : « ' + x.texte + ' »'; }));
    Object.keys(f.avis || {}).forEach(function (k) { bloc('SUGGESTIONS DE ' + (k === 'gpt' ? 'CHATGPT' : 'CLAUDE'), (f.avis[k].suggestions || []).map(function (x) { return x.quoi + ' = ' + x.valeur + (x.appliquee ? ' : suivie' : ' : ignorée'); })); });
    (f.captures || []).forEach(function (x) { bloc('CAPTURE ' + x.n + ' (' + duree(Math.max(0, x.t - f.debut)) + ' après l’ajout' + (x.pourquoi ? ', ' + x.pourquoi : '') + ')', x.changements); });
    f.etapes.forEach(function (x) { t.push('', x.n + '. ' + x.nom.toUpperCase() + (x.fois > 1 ? ' (' + x.fois + ' fois, mêmes changements)' : '')); x.changements.forEach(function (c) { t.push('- ' + c); }); });
    return t.join('\r\n') + '\r\n';
  }
  // Nouvelle depuis le dernier export : jamais exportée, ou retravaillée depuis.
  function nouvelle(f) { return !f.exporte || n(f.fin) > f.exporte || (f.captures || []).concat(f.etapes, f.histoire || []).some(function (x) { return x.t > f.exporte; }); }
  // Toutes les cartes déjà exportées, sans image : de quoi garder des moyennes justes.
  function historique(l) {
    return { cartes: l.length, liste: l.map(function (f) { return { code: f.code, titre: f.titre, serie: f.serie, debut: f.debut, fin: f.fin || null, exporte: f.exporte, travail: f.actif, attente: f.attente || 0, cout: f.cout || null, temps: f.temps, lieux: f.lieux, corrections: (f.differences || []).map(function (d) { return d.phrase; }), textes: f.textes, consignes: f.consignes, ecartsImport: f.ecartsImport && sansLogos(f.ecartsImport), ecartsRangement: f.ecartsRangement, gestes: comptes(f) }; }) };
  }
  // Fichier bien reçu : les cartes exportées et validées perdent leurs images et le détail de leurs gestes ; leurs nombres restent.
  function nettoyer(ids, quand) {
    return ids.reduce(function (p, id) {
      return p.then(function () {
        return modifier(id, function (f) {
          var apres = f.gestes.filter(function (g) { return g.t > quand; }); f.exporte = quand;
          if (!f.fin || f.fin > quand) return;
          f.gestes = f.gestes.filter(function (g) { return g.t <= quand; }); f.comptes = comptes(f); f.gestes = apres; f.captures = []; f.etapes = []; f.histoire = []; delete f.reglagesVus;   // les numéros continuent (f.numero)
          return bdd('images', 'readwrite', function (o) { return o.delete(IDBKeyRange.bound(id + '|', id + '|\uffff')); });
        });
      });
    }, Promise.resolve()).then(ecrire);
  }
  function fabriquer() {
    rangerConsignes(true); var quand = ms();
    return ecrire().then(toutes).then(function (tout) {
      if (!tout.length) return null;
      tout.sort(function (a, b) { return a.debut - b.debut; });
      var l = tout.filter(nouvelle), vieilles = tout.filter(function (f) { return l.indexOf(f) < 0; }); if (!l.length) return { rien: true };
      var fichiers = [{ nom: 'RESUME.txt', octets: octets((vieilles.length ? 'Ce fichier contient ' + pl(l.length, 'carte nouvelle', 'cartes nouvelles') + ' depuis le dernier export. Les nombres ci-dessous comptent aussi ' + pl(vieilles.length, 'carte déjà exportée', 'cartes déjà exportées') + ' (historique.json).\r\n\r\n' : '') + resume(tout)) }, { nom: 'journal.json', octets: octets(JSON.stringify({ version: 1, site: version(), regles: window.TMRegles ? TMRegles.liste() : [], cartes: l.map(function (f) { return f.histoire && f.histoire.length ? Object.assign({}, f, { sortDesPropositions: TMHistoire.bilan(f), consignesEtSuites: TMHistoire.chaines(f) }) : f; }) }, null, 1)) }], pris = {};
      if (vieilles.length) fichiers.push({ nom: 'historique.json', octets: octets(JSON.stringify(historique(vieilles), null, 1)) });
      return l.reduce(function (p, f) {
        return p.then(function () { return bdd('images', 'readonly', function (o) { return o.getAllKeys(IDBKeyRange.bound(f.id + '|', f.id + '|\uffff')); }); }).then(function (cles) {
          var d = 'cartes/' + ((f.code ? f.code + '_' : '') + (TMNum.camel(f.titre) || 'SansTitre')); if (pris[d]) d += '_' + f.id; pris[d] = 1;
          fichiers.push({ nom: d + '/differences.txt', octets: octets(texteCarte(f)) });
          if ((f.histoire || []).length) fichiers.push({ nom: d + '/histoire.txt', octets: octets(TMHistoire.raconter(f, nomCarte(f))) });
          var ia = [];
          return Promise.all((cles || []).map(function (c) { return bdd('images', 'readonly', function (o) { return o.get(c); }).then(function (u) { var k = c.split('|')[1]; if (/^ia\d/.test(k)) { ia.push(JSON.parse(u)); return; } fichiers.push({ nom: d + '/' + (TMHistoire.fichierDe(f, k) || (IMAGES[k] || k) + '.jpg'), octets: depuisUrl(u) }); }); })).then(function () {
            if (ia.length) fichiers.push({ nom: d + '/demandes-ia.json', octets: octets(JSON.stringify(ia.sort(function (a, b) { return a.t - b.t; }), null, 1)) });
          });
        });
      }, Promise.resolve()).then(function () { return { zip: TMCartes.zip(fichiers), fichiers: fichiers, cartes: l.length, ids: l.map(function (f) { return f.id; }), quand: quand }; });
    });
  }
  function exporter() {
    if (enExport) return Promise.resolve();
    enExport = true;
    return fabriquer().then(function (z) {
      if (!z) { TMErgo.toast('Le journal est vide : il se remplit tout seul dès que tu travailles sur une carte.'); return; }
      if (z.rien) { TMErgo.toast('Rien de nouveau depuis le dernier export du journal.'); return; }
      var nom = 'JOURNAL_APPRENTISSAGE_' + new Date(ms()).toISOString().slice(0, 10) + '.zip'; telecharger(z.zip, nom);
      // La page ne sait pas si l'enregistrement a réussi : rien n'est effacé sans la réponse de Julien.
      return TMDialogue.confirmer('Le fichier « ' + nom + ' » (' + pl(z.cartes, 'carte') + ') est-il bien dans tes téléchargements ?\n\nSi oui, les images de ces cartes sont retirées du journal, pour ne pas remplir le navigateur. Tes cartes ne changent pas. Glisse ensuite le fichier dans le fil.', { titre: 'Journal téléchargé', oui: 'Oui, il y est', non: 'Non, tout garder' }).then(function (ok) {
        if (!ok) { TMErgo.toast('Tout est gardé : le prochain export contiendra encore ces cartes.'); return; }
        ecrireCompteur({ validees: 0, rappel: BRIEFING }); maj();
        return nettoyer(z.ids, z.quand).then(function () { TMErgo.toast('Journal exporté. Le prochain ne contiendra que les nouvelles cartes.'); });
      });
    }).catch(function (e) { rate(e); TMDialogue.alerte('Le journal n’a pas pu être téléchargé : ' + (e && e.message || e)); }).then(function () { enExport = false; });
  }

  // ---------- Chronomètre (501) et aperçu de mes corrections ----------
  var _faites = null;   // fiches lues une fois, jusqu'à la prochaine carte validée
  // Point 625 : un clic sur la ligne passe de la moyenne de toutes les cartes à celle des 10 dernières terminées (choix gardé).
  var LS_MOY = 'tm_moyenne_glissante', GLISSANTE = 10;
  function moyenneTexte(l) {
    if (!l.length) return '';
    var court = lsGet(LS_MOY) === '1', d = court ? l.slice().sort(function (a, b) { return b.fin - a.fin; }).slice(0, GLISSANTE) : l, m = duree(moyenne(d.map(function (x) { return x.actif; })));
    return ' · moyenne ' + (court ? (d.length > 1 ? 'des ' + d.length + ' dernières cartes' : 'de la dernière carte') + ' : ' + m : 'de toutes les cartes : ' + m + ' sur ' + pl(d.length, 'carte'));
  }
  function basculerMoyenne() { lsSet(LS_MOY, lsGet(LS_MOY) === '1' ? '0' : '1'); chrono(); }
  function chrono() {
    var e = el('appr-chrono'), id = courante(); if (!e || !e.offsetParent || !id) return;
    verser();
    _file = _file.then(function () { return Promise.all([fiche(id), _faites || (_faites = toutes())]); }).then(function (r) {
      var f = r[0], l = r[1].filter(function (x) { return x.fin && x.actif && x.id !== id; });
      e.textContent = 'Cette carte : ' + duree(f.actif) + (carteFinie() ? ' (validée, chronomètre arrêté)' : '') + moyenneTexte(l);
    }).catch(rate);
  }
  function init() {
    var h = el('sauve-bloc'); if (!h) return;
    var d = document.createElement('div'); d.id = 'appr-bloc';
    d.innerHTML = '<div class="sauve-titre">Journal d’apprentissage</div><button type="button" class="btn" id="btn-journal-appr" title="Un fichier ZIP : les nouvelles cartes depuis le dernier export (gestes, images, différences) et un historique léger des autres. À envoyer dans le fil. Tout s’enregistre tout seul, rien n’est envoyé par le site">Exporter le journal d’apprentissage</button><div class="appr-info" id="appr-info"></div>' +
      '<div class="appr-info" id="appr-chrono" role="button" tabindex="0" title="Clic : moyenne de toutes les cartes, ou des 10 dernières cartes terminées"></div>';
    h.parentNode.insertBefore(d, h.nextSibling);
    el('btn-journal-appr').onclick = function () { exporter(); };
    el('appr-chrono').onclick = basculerMoyenne;
    el('appr-chrono').onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); basculerMoyenne(); } };
    // « Optimiser la place » et « Harmoniser » : seulement quand ils sont demandés (pas quand le site s'en sert lui-même).
    suivre('Optimiser la place', TMErgo, 'optimiserPlace', true, function (a) { return !!a[0]; });
    suivre('Harmoniser', TMErgo, 'harmonize', true, function () { return !!TMErgo._silentHarmo; });
    suivre('Autre disposition', TMErgo, 'harmoVersion', true, function () { return false; });
    document.addEventListener('tm-optimisee', function (e) { optimisee('Optimiser cette carte', e.detail.complet); });
    document.addEventListener('tm-mes-cartes', origine);
    document.addEventListener('tm-carte-validee', function (e) { _faites = null; validee(e.detail); });
    document.addEventListener('tm-avis-applique', function (e) { if (!e.detail || e.detail.memeJeu) return; var a = e.detail, ici = courante(); modifier(ici, function (f) { (f.avisSuivis || (f.avisSuivis = [])).push({ t: ms(), source: a.source, quoi: a.quoi, valeur: a.valeur }); }); geste('avis appliqué', (e.detail.source === 'gpt' ? 'ChatGPT' : 'Claude') + ' : ' + e.detail.quoi + ' = ' + e.detail.valeur); });
    document.addEventListener('tm-importee', function (e) { _lu = { id: courante(), lu: e.detail }; });
    document.addEventListener('pointerdown', function () { _appui = true; }, true); ['pointerup', 'pointercancel', 'dragend'].forEach(function (n) { document.addEventListener(n, function () { _appui = false; }, true); });
    suivreAlertes(); suivreConsignes(); suivreCout(); maj();
    setInterval(veillerTextes, 1000); setInterval(function () { capturer(''); rangerConsignes(false); }, 5000);
    setInterval(veillerIllustration, 1000); setInterval(chrono, 2000); setInterval(ecrire, 5000);
    window.addEventListener('pagehide', ecrire); document.addEventListener('visibilitychange', function () { if (document.hidden) ecrire(); });
  }
  suivreIA();
  if (document.readyState === 'complete') init(); else window.addEventListener('load', init);
  window.TMApprentissage = { outils: { estIllustration: estIllustration, courante: courante, ms: ms, masquer: masquer, sansCle: sansCle, reduire: reduire, garderImage: garderImage, suggestions: suggestions, duree: duree }, geste: geste, ecarts: ecarts, donnees: donnees, calquesIci: calquesIci, decrire: decrire, exporter: exporter, fabriquer: fabriquer, nettoyer: nettoyer, capturer: capturer, ecartsLecture: ecartsLecture, resume: resume, toutes: function () { return ecrire().then(toutes); }, fiche: fiche, modifier: modifier, ecrire: ecrire, maj: maj, compteur: compteur };
})();
