// ============================================================
// Compte et synchro, 2 sur 4 : FORMAT d'un élément envoyé, comparaison de deux versions d'une carte, réunion de deux listes de réglages.
// Rien ici ne touche au navigateur ni à internet.
//  - emballer(valeur) → { texte, morceaux } : la valeur en JSON ; ses images et fichiers à part, nommés par leur empreinte SHA-256 (la même
//    image n'est donc envoyée qu'une fois). deballer(texte, lire) refait exactement la même valeur.
//  - Format versionné (« f ») : toujours savoir relire les anciens.
// ============================================================
(function () {
  'use strict';
  var FORMAT = 1, GROS = 2000;
  function hex(b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join(''); }
  function sha(octets) { return crypto.subtle.digest('SHA-256', octets).then(hex); }
  function shaTexte(t) { return sha(new TextEncoder().encode(t)); }
  function octetsDe64(s) { var b = atob(s), o = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; }
  function en64(o) { var s = ''; for (var i = 0; i < o.length; i += 32768) s += String.fromCharCode.apply(null, o.subarray(i, i + 32768)); return btoa(s); }

  function emballer(valeur) {
    var attente = [], morceaux = {};
    function morceau(source, fiche) {   // source : promesse d'octets
      attente.push(source.then(function (o) { return sha(o).then(function (h) { fiche.s = h; morceaux[h] = o; }); })); return fiche;
    }
    function va(v) {
      if (v === undefined) return { $: 'u' };
      if (v === null || typeof v === 'boolean') return v;
      if (typeof v === 'number') return isFinite(v) ? v : { $: 'n', v: String(v) };
      if (typeof v === 'string') {
        var m = v.length > GROS && /^data:([\w.+/-]+);base64,/.exec(v.slice(0, 100));
        if (m) { try { var b = v.slice(m[0].length), o = octetsDe64(b); if (en64(o) === b) return morceau(Promise.resolve(o), { $: 'd', m: m[1] }); } catch (e) { /* pas du vrai base64 : gardé en texte */ } }
        return v;
      }
      if (v instanceof Blob) {
        var f = { $: v.name !== undefined ? 'f' : 'b', m: v.type }; if (f.$ === 'f') { f.n = v.name; f.l = v.lastModified; }
        return morceau(v.arrayBuffer().then(function (a) { return new Uint8Array(a); }), f);
      }
      if (v instanceof window.ArrayBuffer) return morceau(Promise.resolve(new Uint8Array(v)), { $: 'a' });
      if (v instanceof Date) return { $: 't', v: v.getTime() };
      if (Object.prototype.toString.call(v.buffer) === '[object ArrayBuffer]') return morceau(Promise.resolve(new Uint8Array(v.buffer, v.byteOffset, v.byteLength).slice()), { $: 'y', c: v.constructor.name });
      if (Array.isArray(v)) return v.map(va);
      if (Object.prototype.toString.call(v) !== '[object Object]') throw new Error('contenu impossible à envoyer (' + Object.prototype.toString.call(v) + ')');
      var ks = Object.keys(v);
      if (ks.indexOf('$') >= 0) return { $: 'o', e: ks.map(function (k) { return [k, va(v[k])]; }) };
      var r = {}; ks.forEach(function (k) { r[k] = va(v[k]); }); return r;
    }
    return Promise.resolve().then(function () {
      var arbre = va(valeur);
      return Promise.all(attente).then(function () { return { texte: JSON.stringify({ f: FORMAT, v: arbre }), morceaux: morceaux }; });
    });
  }
  // lire(empreinte) → promesse d'octets.
  function deballer(texte, lire) {
    var doc = JSON.parse(texte);
    if (!(doc && doc.f <= FORMAT)) return Promise.reject(new Error('écrit par une version plus récente du site : recharge la page (F5)'));
    var TYPES = { Uint8Array: Uint8Array, Uint8ClampedArray: Uint8ClampedArray, Uint32Array: Uint32Array, Int32Array: Int32Array, Float32Array: Float32Array, Float64Array: Float64Array };
    function va(v) {
      if (v === null || typeof v !== 'object') return Promise.resolve(v);
      if (Array.isArray(v)) return Promise.all(v.map(va));
      function tous(paires) { return Promise.all(paires.map(function (p) { return va(p[1]); })).then(function (l) { var r = {}; paires.forEach(function (p, i) { r[p[0]] = l[i]; }); return r; }); }
      if (!('$' in v)) return tous(Object.keys(v).map(function (k) { return [k, v[k]]; }));
      switch (v.$) {
        case 'u': return Promise.resolve(undefined);
        case 'n': return Promise.resolve(Number(v.v));
        case 't': return Promise.resolve(new Date(v.v));
        case 'o': return tous(v.e);
      }
      return lire(v.s).then(function (o) {
        switch (v.$) {
          case 'd': return 'data:' + v.m + ';base64,' + en64(o);
          case 'b': return new Blob([o], { type: v.m });
          case 'f': return new window.File([o], v.n, { type: v.m, lastModified: v.l });
          case 'a': return o.slice().buffer;
          case 'y': return new TYPES[v.c](o.slice().buffer);
        }
        throw new Error('contenu inconnu');
      });
    }
    return va(doc.v);
  }
  function flux(octets, f) { return new window.Response(new Blob([octets]).stream().pipeThrough(f)).arrayBuffer().then(function (a) { return new Uint8Array(a); }); }
  function serrer(texte) { return flux(new TextEncoder().encode(texte), new window.CompressionStream('gzip')); }
  function desserrer(octets) { return flux(octets, new window.DecompressionStream('gzip')).then(function (o) { return new TextDecoder().decode(o); }); }

  // Illustration à envoyer, moins lourde. leger = faux : WebP SANS PERTE, gardé seulement si chaque point est identique (vérifié) ; leger = vrai
  // (compte trop petit pour les originaux) : WebP très haute qualité. Rend l'original si on n'y gagne rien. L'image d'ici ne change jamais.
  function alleger(blob, leger) {
    if (!(blob instanceof Blob) || !/^image\/(png|jpeg|webp)$/.test(blob.type) || blob.size < 200000 || !leger && blob.type !== 'image/png') return Promise.resolve(blob);
    function lire(b) { return window.createImageBitmap(b).then(function (i) { var k = document.createElement('canvas'); k.width = i.width; k.height = i.height; var x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); i.close(); return { k: k, x: x }; }); }
    function points(o) { return new Uint32Array(o.x.getImageData(0, 0, o.k.width, o.k.height).data.buffer); }
    return lire(blob).then(function (a) {
      return new Promise(function (ok) { a.k.toBlob(ok, 'image/webp', leger ? 0.95 : 1); }).then(function (w) {
        if (!w || w.type !== 'image/webp' || w.size > blob.size * 0.95) return blob;
        if (leger) return w;
        return lire(w).then(function (b) { var p = points(a), q = points(b); for (var i = 0; i < p.length; i++) if (p[i] !== q[i]) return blob; return p.length === q.length ? w : blob; });
      });
    }).catch(function (e) { console.warn('[TM] image envoyée telle quelle', e); return blob; });
  }

  // JSON aux clés triées : la même valeur donne toujours le même texte.
  function stable(v) {
    if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().filter(function (k) { return v[k] !== undefined; }).map(function (k) { return JSON.stringify(k) + ':' + stable(v[k]); }).join(',') + '}';
    return JSON.stringify(v === undefined ? null : v);
  }
  // Ce qui fait vraiment une carte : rouvrir une carte change sa date, sa vignette et le numéro de ses images, pas la carte.
  var MUETS = ['modifie', 'vignette', 'h', 'p', 'expImage', 'expRaw', 'valideSig', 'images', 'json', 'aConfirmer'];
  function essentiel(rec) {
    var r = {}; Object.keys(rec).forEach(function (k) { if (MUETS.indexOf(k) < 0) r[k] = rec[k]; });
    if (rec.json) r.calques = JSON.parse(rec.json).map(function (l, i) {
      l = Object.assign({}, l);
      if (i === 0 && l._jz) { delete l.v; return l; }
      if (l.type === 'userFile' || l.type === 'embedded') { l.type = 'embedded'; l.iNum = (rec.images || {})[l.iNum] || null; delete l.name; }
      return l;
    });
    return r;
  }

  // ---------- Réglages modifiés sur deux ordinateurs ----------
  // Listes et tables : réunies, rien n'est perdu. Les autres réglages (une seule valeur) : le plus récent gagne.
  var REUNIS = ['tm_pouces', 'tm_avis_dernier', 'tm_propositions_cartes', 'tm_decisions_icones', 'tm_styles_favoris', 'tm_journal', 'tm_eq_historique', 'tm_gen_history', 'tm_assist_hist', 'tm_depenses_api',
    'tm_eq_valeurs_perso', 'tm_eq_unites_perso', 'tm_series_sauvees', 'tm_logo_deja_vus', 'tm_numerotation', 'tm_id_suite'];
  function simple(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
  // Rend le texte réuni, ou null si ce réglage ne se réunit pas.
  function reunir(nom, ici, la) {
    if (REUNIS.indexOf(nom) < 0 || ici === null || la === null) return null;
    var a, b; try { a = JSON.parse(ici); b = JSON.parse(la); } catch (e) { return null; }
    if (nom === 'tm_id_suite') return String(Math.max(Number(a) || 0, Number(b) || 0));
    if (nom === 'tm_numerotation' && simple(a) && simple(b)) {
      var p = Object.assign({}, b.prochain); Object.keys(a.prochain || {}).forEach(function (k) { p[k] = Math.max(p[k] || 0, a.prochain[k]); });
      return JSON.stringify(Object.assign({}, b, a, { prochain: p }));
    }
    if (Array.isArray(a) && Array.isArray(b)) {
      var vus = {}, l = a.concat(b).filter(function (x) { var s = stable(x); if (vus[s]) return false; vus[s] = 1; return true; });
      var date = function (x) { return x && (typeof x.t === 'number' ? x.t : typeof x.t === 'string' ? Date.parse(x.t) : NaN); };
      if (l.length > 1 && l.every(function (x) { return date(x) >= 0; })) {   // même sens que les listes d'origine
        var ref = a.length > 1 ? a : b, sens = ref.length > 1 && date(ref[0]) > date(ref[ref.length - 1]) ? -1 : 1;
        if (ref.length < 2 && nom !== 'tm_journal') sens = -1;
        l.sort(function (x, y) { return sens * (date(x) - date(y)); });
      }
      return JSON.stringify(l);
    }
    return simple(a) && simple(b) ? JSON.stringify(Object.assign({}, b, a)) : null;
  }
  window.TMFormat = { emballer: emballer, deballer: deballer, alleger: alleger, serrer: serrer, desserrer: desserrer, sha: sha, shaTexte: shaTexte, stable: stable, essentiel: essentiel, reunir: reunir };
})();
