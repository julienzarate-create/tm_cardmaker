// Points 310 et 312 (24 décembre 2026) : COMPARER deux versions d'une carte et dire en clair ce qui diffère (« prérequis du haut absent »).
// Sert à la vérification de fin de « Enregistrer toutes les cartes de la série » et du dossier de backup : la carte écrite dans le
// fichier RAW est relue et comparée, calque par calque, à la carte de « Mes cartes ». Lecture seule : rien n'est jamais corrigé ici.
//  - TMComparaison.differences(avant, apres) → liste de phrases (vide = même carte) ; calques au format RAW, tête comprise ou non.
//  - TMComparaison.manques(calques) → ce qui manque déjà dans la carte elle-même (encadré du prérequis perdu par une ancienne version, son contenu encore visible).
//  - TMComparaison.signature(calques, images) → empreinte de ce qui se voit sur la carte (point 327) : la même tant que la carte n'a pas changé, même rouverte.
//  - TMComparaison.lireRaw(blob) → promesse des calques écrits dans un fichier RAW.
(function () {
  'use strict';
  var TOLERANCE = 2;   // pixels
  function sansTete(l) { return (l || []).filter(function (x, i) { return x && !(i === 0 && x._jz); }); }
  function cle(l) { return l.type === 'block' ? String(l.cle || '') : /^(embedded|userFile|webFile)$/.test(l.type) ? 'image' : l.type; }
  function rubrique(l) { return cle(l).split('/')[0]; }
  function encadre(l) { return /^requisites\/(max_big|min_medium)$/.test(cle(l)); }
  function encadreDuHaut(l) { return rubrique(l) === 'requisites' && !l._reqLibre; }
  function nom(l) {
    var c = cle(l);
    if (encadre(l)) return l._reqLibre ? 'encadré de prérequis posé à la main' : 'prérequis du haut';
    if (l.type === 'text') { var t = String(l.data || '').replace(/\s+/g, ' ').trim(); return 'texte « ' + (t.length > 40 ? t.slice(0, 38) + '…' : t) + ' »'; }
    if (l.type === 'block') { for (var i = 0; i < blockList.length; i++) if (blockList[i].putUnder + '/' + blockList[i].src === c) return '« ' + (blockList[i].text || blockList[i].fr || c) + ' »' + (l._inReq ? ' du prérequis' : ''); return '« ' + c + ' »'; }
    return { image: l._art ? 'illustration' : 'image importée', production: 'boîte de production', effect: 'cadre d’effet', line: 'ligne d’ambiance', base: 'fond de la carte' }[c] || c;
  }
  function n(v) { return Number(v) || 0; }
  function loin(a, b) { return Math.abs(n(a.x) - n(b.x)) + Math.abs(n(a.y) - n(b.y)); }
  // Réglages visibles d'une icône : quantité, valeur, X, signe, petite icône jointe, fond rouge.
  function reglages(l) { var s = l._sm || {}; return JSON.stringify([s.n || 1, s.v === undefined ? null : s.v, s.x || 0, !!s.neg, s.sub || 0, !!s.free, s.row || 0, s.aff || 0, !!l.obg]); }

  function differences(avant, apres) {
    avant = sansTete(avant); apres = sansTete(apres);
    var reste = apres.slice(), paires = [], out = [];
    // D'abord les calques identiques à leur place, puis le plus proche de la même sorte.
    function prendre(l, exact) {
      var m = -1;
      reste.forEach(function (r, i) {
        if (cle(r) !== cle(l) || !!r._reqLibre !== !!l._reqLibre) return;
        if (exact ? r.x === l.x && r.y === l.y && r.data === l.data : m < 0 || loin(r, l) < loin(reste[m], l)) { if (!exact || m < 0) m = i; }
      });
      return m < 0 ? null : reste.splice(m, 1)[0];
    }
    var orphelins = [];
    avant.forEach(function (l, i) { var r = prendre(l, true); if (r) paires.push([l, r, i]); else orphelins.push([l, i]); });
    orphelins.forEach(function (o) { var r = prendre(o[0], false); if (r) paires.push([o[0], r, o[1]]); else out.push(nom(o[0]) + ' absent' + (/^(illustration|image|ligne|boîte)/.test(nom(o[0])) ? 'e' : '')); });
    reste.forEach(function (r) { out.push(nom(r) + ' en plus'); });
    // Ce que le site remet à jour lui-même en ouvrant une ancienne carte (textes passés de 27 à 28, carte de 750 px) n'est pas une différence.
    var base = avant.filter(function (l) { return l.type === 'base'; })[0] || {}, ancienne = !base._t28 || n(base.width) === 750;
    paires.sort(function (a, b) { return a[2] - b[2]; });
    paires.forEach(function (p) {
      var a = p[0], b = p[1], c = rubrique(a);
      if (a.type === 'text' && a.data !== b.data) out.push(nom(a) + ' devenu ' + nom(b));
      if (a.type === 'block' && reglages(a) !== reglages(b)) out.push('réglage différent pour ' + nom(a));
      if (ancienne || a.type === 'base' || c === 'icons_extensions' || c === 'image') return;
      if (Math.abs(n(a.x) - n(b.x)) > TOLERANCE || Math.abs(n(a.y) - n(b.y)) > TOLERANCE) out.push(nom(a) + ' à une autre place');
      else if (Math.abs(n(a.width) - n(b.width)) > TOLERANCE || Math.abs(n(a.height) - n(b.height)) > TOLERANCE) out.push(nom(a) + ' d’une autre taille');
    });
    var rang = -1, melange = null;
    paires.forEach(function (p) { var i = apres.indexOf(p[1]); if (i < rang) melange = melange || p[0]; else rang = i; });
    if (melange) out.push('ordre des calques différent (' + nom(melange) + ')');
    return out;
  }

  function manques(calques) {
    var l = sansTete(calques), base = l.filter(function (x) { return x.type === 'base'; })[0] || {};
    if (n(base.width) > n(base.height) || l.some(encadreDuHaut)) return [];
    // Point 318 : un prérequis retiré exprès n'est pas une anomalie. Seul un reste VISIBLE à la place de l'encadré du haut (icône du
    // prérequis ou son texte, sans encadré derrière) en est une ; un encadré posé à la main ailleurs, un texte vide ou un badge rangé
    // en haut à droite ne disent rien.
    function visible(x) { return x.alpha === undefined || n(x.alpha) > 0; }
    var trace = l.some(function (x) {
      if (!visible(x)) return false;
      if (x.role === 'req') return !!String(x.data || '').trim() && n(x.y) < 200;
      return !!x._inReq && n(x.y) + n(x.height) / 2 < 200 && n(x.x) + n(x.width) / 2 <= 390;
    });
    return trace ? ['un reste de prérequis se voit en haut de la carte, sans son encadré'] : [];
  }

  // Point 327 : ce qui se voit, et rien d'autre. Les champs techniques (« _… », cadenas, nom du calque) et le numéro d'une image dans la
  // session changent sans que la carte change ; une image est repérée par sa clé dans la mémoire du navigateur (images : numéro → clé).
  var MUETS = ['name', 'params', 'locked', 'lockedRatio', 'lockedHeight', 'lockedWidth', 'filename', 'iNum'];
  function signature(calques, images) {
    var t = JSON.stringify(sansTete(calques).map(function (l) {
      var o = [cle(l), cle(l) === 'image' ? (images || {})[l.iNum] || '' : '', l.type === 'block' ? reglages(l) : '', l._lum ? JSON.stringify(l._lum) : ''];
      Object.keys(l).sort().forEach(function (k) { if (k.charAt(0) !== '_' && MUETS.indexOf(k) < 0) o.push(k, typeof l[k] === 'number' ? Math.round(l[k] * 10) / 10 : l[k]); });
      return o;
    })), h = 5381;
    for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36) + ':' + t.length;
  }

  function lireRaw(blob) {
    return createImageBitmap(blob).then(function (im) {
      var c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); im.close();
      var d = g.getImageData(0, 0, c.width, c.height).data, o = array2string(d, 0, 8);
      if (o.str !== 'tm_cmV01') throw new Error('le fichier RAW est illisible');
      return JSON.parse(array2string(d, array2string(d, o.pos, 0).pos, 0).str);
    });
  }
  window.TMComparaison = { differences: differences, manques: manques, signature: signature, lireRaw: lireRaw };
})();
