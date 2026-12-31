// Point 502 (26 décembre 2026) : POLICE DU TITRE, choisie carte par carte.
//  - Trois sortes de polices : l'officielle (Prototype, d'office), celles du site (SITE) et celles ajoutées avec « Ajouter une police »
//    (.ttf, .otf, .woff2), gardées dans ce navigateur (IndexedDB « tm_polices_titre »).
//  - Le calque du titre porte la CLÉ de sa police (champ `font`) : une clé ne change jamais de sens et n'est jamais supprimée du site. La clé
//    d'une police ajoutée vient de son contenu : le même fichier a la même clé sur tous les ordinateurs.
//  - Le fichier de la police part DANS le RAW de la carte (tête, champ facultatif `polices`) : la carte s'ouvre partout, à vie.
//  - Retirer une police la cache de la liste ; les cartes qui s'en servent la gardent.
//  - Point 503 : SpaceX n'est plus proposée (SITE.cachee) ; sa clé et son fichier restent, pour les cartes et les RAW qui s'en servent.
//  - Beaucoup de polices gratuites n'ont pas les lettres accentuées : la case existe mais elle est vide (« ÉNERGIE » devient « NERGIE »). C'est le
//    cas de SpaceX. La lettre est alors écrite sans accent et l'accent est dessiné par-dessus (accents()).
(function () {
  'use strict';
  var OFFICIELLE = 'Prototype', SITE = { SpaceX: { nom: 'SpaceX', fichier: 'fonts/SpaceX.ttf', cachee: true } }, TAILLE_MAX = 3 * 1048576;
  var POLICES = {};   // clé → { nom, octets, retiree, sans: { 'É': 1… } }
  function el(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dire(m) { if (window.TMErgo && TMErgo.toast) TMErgo.toast(m); }

  // ---------- Mémoire du navigateur ----------
  function bdd(mode, fn) {
    return new Promise(function (ok, ko) {
      var r = indexedDB.open('tm_polices_titre', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('polices', { keyPath: 'cle' }); };
      r.onerror = function () { ko(r.error); };
      r.onsuccess = function () { var d = r.result, t = d.transaction('polices', mode), q = fn(t.objectStore('polices')); t.oncomplete = function () { d.close(); ok(q && q.result); }; t.onerror = t.onabort = function () { d.close(); ko(t.error); }; };
    });
  }
  function garder(cle) {
    if (window.TM_COULISSES) return Promise.resolve(true);
    var p = POLICES[cle];
    return bdd('readwrite', function (o) { return o.put({ cle: cle, nom: p.nom, octets: p.octets, retiree: !!p.retiree }); }).then(function () { return true; }, function (e) { console.warn('[TM] police non gardée', e); if (window.TMMemoire) TMMemoire.echec(e); return false; });
  }

  // ---------- Lettres vides ----------
  // Lettre écrite à la place, et accent dessiné dessus.
  var LETTRES = { 'À': 'A`', 'Â': 'A^', 'Ä': 'A¨', 'Ç': 'C¸', 'É': 'E´', 'È': 'E`', 'Ê': 'E^', 'Ë': 'E¨', 'Î': 'I^', 'Ï': 'I¨', 'Ô': 'O^', 'Ö': 'O¨', 'Ù': 'U`', 'Û': 'U^', 'Ü': 'U¨', 'Ÿ': 'Y¨' };
  var SANS_ACCENT = { 'Æ': 'AE', 'Œ': 'OE', '«': '"', '»': '"', '…': '...', '\u00a0': ' ' };
  function vides(famille) {
    var c = document.createElement('canvas'), o = {}; c.width = 90; c.height = 80;
    var g = c.getContext('2d', { willReadFrequently: true }); g.font = '40px ' + famille; g.textBaseline = 'alphabetic';
    Object.keys(LETTRES).concat('Æ', 'Œ', '«', '»', '…', 'à', 'â', 'ä', 'ç', 'é', 'è', 'ê', 'ë', 'î', 'ï', 'ô', 'ö', 'ù', 'û', 'ü', 'ÿ', 'æ', 'œ', '’').forEach(function (l) {
      g.clearRect(0, 0, 90, 80); g.fillText(l, 12, 55);
      var d = g.getImageData(0, 0, 90, 80).data; for (var i = 3; i < d.length; i += 4) if (d[i]) return;
      o[l] = 1;
    });
    return o;
  }
  // La police n'est pas consultée pour ses lettres vides : dans la zone d'écriture, elles s'affichent en Prototype.
  function plages(sans) {
    var n = Object.keys(sans).map(function (l) { return l.charCodeAt(0); }).sort(function (a, b) { return a - b; }), d = 0, out = [];
    n.concat(0x110000).forEach(function (c) { if (c > d) out.push('U+' + d.toString(16) + '-' + (c - 1).toString(16)); d = c + 1; });
    return out.join(', ');
  }
  function installer(cle, nom, octets, retiree) {
    var essai = new FontFace(cle + '-essai', octets.slice(0));
    return essai.load().then(function () {
      document.fonts.add(essai); var sans = vides(cle + '-essai'); document.fonts.delete(essai);
      var f = new FontFace(cle, octets.slice(0), Object.keys(sans).length ? { unicodeRange: plages(sans) } : {});
      return f.load().then(function () { document.fonts.add(f); POLICES[cle] = { nom: nom, octets: octets, retiree: !!retiree, sans: sans }; });
    });
  }

  // Texte d'un titre tel qu'il est mesuré et écrit : les lettres vides sont remplacées (appelé par capsText, js/outils.js).
  function lisible(cle, texte) {
    var p = POLICES[cle]; if (!p) return texte;
    return Array.from(texte).map(function (l) { return !p.sans[l] ? l : LETTRES[l] ? LETTRES[l].charAt(0) : SANS_ACCENT[l] || l; }).join('');
  }
  // Dessine les accents des lettres vides par-dessus le titre qui vient d'être écrit (centré en x, ligne de base en y).
  function accents(ctx, l) {
    var p = POLICES[l.font]; if (!p) return;
    var t = String(l.data).toLocaleUpperCase('fr-FR').trim(), h = Number(l.height), fait = '';
    var x0 = Number(l.x) - (l.justify === 'center' ? ctx.measureText(lisible(l.font, t)).width / 2 : 0), haut = ctx.measureText('E').actualBoundingBoxAscent, e = Math.max(1.5, h * 0.085);
    Array.from(t).forEach(function (c) {
      var ec = lisible(l.font, c);
      if (p.sans[c] && LETTRES[c]) {
        var a = LETTRES[c].charAt(1), g = ctx.measureText(ec), x = x0 + ctx.measureText(fait).width + (g.actualBoundingBoxRight - g.actualBoundingBoxLeft) / 2 + (l.justify === 'center' ? g.width / 2 - (g.actualBoundingBoxRight - g.actualBoundingBoxLeft) / 2 : 0);
        marque(ctx, a, x, Number(l.y) - (a === '¸' ? 0 : haut + h * 0.07), h, e);
      }
      fait += ec;
    });
  }
  function marque(ctx, a, x, y, h, e) {
    var u = h * 0.11, m = h * 0.12;   // demi-largeur et hauteur de l'accent
    function forme(pts) { ctx.beginPath(); pts.forEach(function (q, i) { ctx[i ? 'lineTo' : 'moveTo'](x + q[0], y + q[1]); }); ctx.closePath(); ctx.fill(); }
    if (a === '´') forme([[-u, 0], [u * 0.3, -m], [u * 0.3 + e * 1.4, -m], [-u + e * 1.4, 0]]);
    else if (a === '`') forme([[u, 0], [-u * 0.3, -m], [-u * 0.3 - e * 1.4, -m], [u - e * 1.4, 0]]);
    else if (a === '^') forme([[-u * 1.5, 0], [-e * 0.7, -m], [e * 0.7, -m], [u * 1.5, 0], [u * 1.5 - e * 1.4, 0], [0, -m + e * 0.9], [-u * 1.5 + e * 1.4, 0]]);
    else if (a === '¨') [-1, 1].forEach(function (s) { ctx.fillRect(x + s * u * 1.1 - e * 0.65, y - e * 1.4, e * 1.3, e * 1.3); });
    else forme([[-e * 0.6, 0], [e * 0.6, 0], [e * 0.6, e], [u, e], [u, e * 2.6], [-u, e * 2.6], [-u, e * 1.8], [u - e, e * 1.8], [-e * 0.6, e * 1.4]]);
  }

  // ---------- Choisir ----------
  function calque() { var id = TMErgo.roles().title; return id ? aLayers[id] : null; }
  function choisir(cle, l) {
    l = l || calque(); if (!l || (cle !== OFFICIELLE && !POLICES[cle])) return false;
    if (!TMErgo.isTitle(l) && l !== calque()) { choisirPolice(l, cle); drawProject(); saveToHistory(); return true; }   // point 737 : un autre texte de la carte
    l.role = 'title';   // le titre est aussi reconnu à sa police officielle : avec une autre, il faut le dire
    l.font = cle; delete l.filename;
    if (!l._autoOff && !l._tailleForcee) l._ajustCadre = true;   // une police plus large tient dans le bandeau
    drawProject(); saveToHistory();
    return true;
  }
  function cles(toutes) { return [OFFICIELLE].concat(Object.keys(POLICES).filter(function (k) { return !(SITE[k] && SITE[k].cachee) && (toutes || !POLICES[k].retiree); })); }
  function nom(cle) { return cle === OFFICIELLE ? 'Officielle (Prototype)' : POLICES[cle] ? POLICES[cle].nom : 'Police absente'; }
  // Liste déroulante du titre (zone rapide et calque Titre) ; dernière ligne = ajouter une police.
  function options(cle) {
    var l = cles(false); if (l.indexOf(cle) < 0) l.push(cle);
    return l.map(function (k) { return '<option value="' + esc(k) + '"' + (k === cle ? ' selected' : '') + '>' + esc(nom(k)) + '</option>'; }).join('') + '<option value="+">Ajouter une police…</option>';
  }
  // Point 737 : polices ajoutées, pour tous les textes ; cle : celle du texte, montrée même retirée de la liste.
  function ajoutees(cle) { return Object.keys(POLICES).filter(function (k) { return k === cle || (!SITE[k] && !POLICES[k].retiree); }).map(function (k) { return [k, POLICES[k].nom]; }); }
  function choix(v, l) { if (v === '+') { ajouter(l); return; } if (choisir(v, l)) dire(v === OFFICIELLE ? 'Titre dans la police officielle.' : 'Titre en « ' + nom(v) + ' ». Elle part avec la carte dans le fichier RAW.'); }

  // ---------- Ajouter, retirer ----------
  function cleDe(octets) { return crypto.subtle.digest('SHA-256', octets).then(function (h) { return 'police-' + Array.from(new Uint8Array(h)).slice(0, 8).map(function (o) { return (o < 16 ? '0' : '') + o.toString(16); }).join(''); }); }
  function ajouter(l) {
    var fi = document.createElement('input'); fi.type = 'file'; fi.accept = '.ttf,.otf,.woff2'; fi.style.display = 'none'; fi.id = 'police-fichier';
    fi.onchange = function () { var f = fi.files[0]; fi.remove(); if (f) recevoir(f, l); };
    fi.addEventListener('cancel', function () { fi.remove(); if (window.TMZone) TMZone.maj(); });
    document.body.appendChild(fi); fi.click();
  }
  function recevoir(f, l) {
    if (!/\.(ttf|otf|woff2)$/i.test(f.name)) { TMDialogue.alerte('Choisis un fichier de police : .ttf, .otf ou .woff2.'); return Promise.resolve(); }
    if (f.size > TAILLE_MAX) { TMDialogue.alerte('Cette police pèse plus de 3 Mo. Elle serait copiée dans chaque fichier RAW : choisis-en une plus légère.'); return Promise.resolve(); }
    var n = f.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim();
    return TMDialogue.confirmer('Ajouter la police « ' + n + ' » ?\n\nVérifie sa licence : elle doit autoriser ton usage, et la copie de la police dans tes fichiers RAW. Le site ne peut pas le contrôler à ta place.', { titre: 'Licence de la police', oui: 'Ajouter la police', non: 'Annuler' }).then(function (ok) {
      if (!ok) { if (window.TMZone) TMZone.maj(); return; }
      return f.arrayBuffer().then(function (o) { return cleDe(o).then(function (c) { return installer(c, n, o).then(function () { return garder(c); }).then(function (garde) {
        if (l) choisir(c, l);
        liste(); dire('Police « ' + n + ' » ajoutée' + (garde ? '.' : ', mais elle n’a pas pu être gardée dans ce navigateur.'));
      }); }); }).catch(function (e) { console.warn('[TM]', e); TMDialogue.alerte('Cette police est illisible par le navigateur : le fichier est abîmé ou d’un autre format.'); });
    });
  }
  function retirer(cle, oui) { var p = POLICES[cle]; if (!p || SITE[cle]) return; p.retiree = oui; garder(cle); liste(); if (oui) dire('Police « ' + p.nom + ' » retirée de la liste. Les cartes qui s’en servent la gardent.'); }

  // ---------- Fichier RAW ----------
  function enBase64(b) { var o = new Uint8Array(b), s = ''; for (var i = 0; i < o.length; i += 8192) s += String.fromCharCode.apply(null, o.subarray(i, i + 8192)); return btoa(s); }
  function deBase64(t) { var b = atob(t), o = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o.buffer; }
  // Polices des titres de la carte, pour la tête du RAW : [{ cle, nom, octets (base64) }] ou null.
  function tete() {
    var v = {}; Object.keys(aLayers).forEach(function (k) { var l = aLayers[k]; if (l && l.type === 'text' && POLICES[l.font]) v[l.font] = 1; });
    var l = Object.keys(v).map(function (k) { return { cle: k, nom: POLICES[k].nom, octets: enBase64(POLICES[k].octets) }; });
    return l.length ? l : null;
  }
  function depuisRaw(l) {
    if (!Array.isArray(l)) return;
    _pret = _pret.then(function () {
      return Promise.all(l.map(function (p) {
        if (!p || !/^[A-Za-z][\w-]*$/.test(p.cle || '') || !p.octets || POLICES[p.cle] || p.cle === OFFICIELLE) return null;
        return Promise.resolve().then(function () { return installer(p.cle, String(p.nom || p.cle).slice(0, 60), deBase64(p.octets)); }).then(function () { return garder(p.cle); }).catch(function (e) { console.warn('[TM] police du RAW illisible', e); });
      }));
    }).then(function () { liste(); redessiner(); });
  }
  function redessiner() { try { if (Object.keys(aLayers).length > 1) drawProject(); } catch (e) { console.warn('[TM]', e); } if (window.TMZone) TMZone.maj(); }

  // ---------- Paramètres › Polices du titre ----------
  function liste() {
    var h = el('polices-liste'); if (!h) return;
    h.innerHTML = cles(true).map(function (k) {
      var p = POLICES[k], perso = p && !SITE[k];
      return '<div class="smod-row"><span class="smod-label">' + esc(nom(k)) + (p && p.retiree ? ' (retirée de la liste)' : '') + ' <span class="police-exemple" style="font-family:' + esc(k) + ', Prototype">TERRAFORMING</span></span>' +
        (perso ? '<button type="button" class="smod-btn" data-police="' + esc(k) + '">' + (p.retiree ? 'Remettre' : 'Retirer') + '</button>' : '') + '</div>';
    }).join('');
  }
  function reglages() {
    var host = el('stab-params'); if (!host || el('polices-section')) return;
    var s = document.createElement('div'); s.className = 'smod-section'; s.id = 'polices-section';
    s.innerHTML = '<div class="smod-section-title">Polices du titre</div><div class="smod-label">Elles se choisissent carte par carte : clic sur le titre de la carte, puis « Police du titre ».</div><div id="polices-liste"></div><div class="smod-row"><button type="button" class="smod-btn" id="police-ajouter">Ajouter une police</button></div>';
    host.appendChild(s);
    el('police-ajouter').onclick = function () { ajouter(null); };
    s.addEventListener('click', function (e) { var b = e.target.closest('[data-police]'); if (b) { var k = b.getAttribute('data-police'); retirer(k, !POLICES[k].retiree); } });
    liste();
  }

  // ---------- Démarrage ----------
  function charger() {
    var site = Object.keys(SITE).map(function (k) { return fetch(SITE[k].fichier).then(function (r) { if (!r.ok) throw new Error(SITE[k].fichier); return r.arrayBuffer(); }).then(function (o) { return installer(k, SITE[k].nom, o); }).catch(function (e) { console.warn('[TM] police du site absente', e); }); });
    var perso = (window.indexedDB ? bdd('readonly', function (o) { return o.getAll(); }) : Promise.resolve([])).then(function (l) { return Promise.all((l || []).map(function (p) { return POLICES[p.cle] || SITE[p.cle] ? null : installer(p.cle, p.nom, p.octets, p.retiree).catch(function (e) { console.warn('[TM]', e); }); })); }).catch(function (e) { console.warn('[TM]', e); });
    // La carte n'est redessinée qu'une fois tous les fichiers du site chargés.
    var page = document.readyState === 'complete' ? null : new Promise(function (ok) { window.addEventListener('load', function () { ok(); }); });
    return Promise.all(site.concat(perso, page)).then(function () { liste(); redessiner(); });
  }
  var _pret = charger();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', reglages); else reglages();
  window.TMPolices = { connue: function (cle) { return !!POLICES[cle]; }, pretes: function () { return _pret; }, lisible: lisible, accents: accents, choisir: choisir, choix: choix, options: options, ajoutees: ajoutees, nom: nom, tete: tete, depuisRaw: depuisRaw, recevoir: recevoir, retirer: retirer, cles: cles };
})();
