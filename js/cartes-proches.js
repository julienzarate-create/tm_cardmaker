"use strict";
// ============================================================
// CARTES OFFICIELLES PROCHES ET CARTES CITÉES PAR LES AVIS (points 253 et 254, 22 décembre 2026)
// ============================================================
// - TMProches.trouver(nom) : la carte officielle qui porte ce nom, même approché (« Bactéries GHG » → Bactéries Productrices
//   de GES, « Améliorateur de virus » → Améliorateurs de Virus). null si aucune n'est assez ressemblante.
// - TMProches.citees(synthese) : les cartes officielles nommées dans un avis. L'avis en donne la liste (champ « cartes » :
//   nom écrit dans l'avis + nom anglais exact) ; un ancien avis est relu mot à mot.
// - TMProches.liste(r) : les cartes les plus proches trouvées par le site (8), plus TOUTES celles citées par les deux avis.
// - TMProches.plusProche() : LA carte officielle la plus proche de la carte affichée (point 325), la même pour les deux avis.
//   TMProches.consigneProche(c) = ses vraies données jointes à la demande d'avis ; TMProches.encadre(synthese) = l'encadré du
//   « Pourquoi ? » (sa fiche vient du site, ses différences et le prix qui en découle viennent de l'avis : champ « proche »).
// - TMProches.lier(zone, synthese) : chaque carte nommée dans l'avis affiché devient un lien vers la carte officielle.
(function () {
  var N_PROCHES = 8, BOITES = { 'Base': 1, 'Prélude': 1, 'Prélude 2': 1, 'Vénus': 1, 'Colonies': 1, 'Turmoil': 1, 'Promo': 1 };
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
    else if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { if (k !== 'appliquer' && k !== 'cartes' && k !== 'valeur') textes(o[k], out, k); });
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
  function url(c) { return 'https://ssimeonoff.github.io/cards-list' + (c.u ? '#' + encodeURIComponent(c.u) : ''); }
  function nom(c) { return c.f || c.n; }
  function lien(c, texte) { return '<a class="tm-carte-off" href="' + esc(url(c)) + '" target="_blank" rel="noopener" title="Voir la carte officielle « ' + esc(nom(c)) + ' » (nouvel onglet)">' + esc(texte || nom(c)) + '</a>'; }
  function synthese(k) { var a = k === 'gpt' ? window.TMAvisGPT && TMAvisGPT.avis() : TMBalance.avis(); return a && a.synthese; }
  function liste(r) {
    var l = TMBalance.similar(r, N_PROCHES, TMBalance.texteEffet()).map(function (o) { return { c: o.c, par: [] }; });
    [['claude', 'Claude'], ['gpt', 'ChatGPT']].forEach(function (x) {
      citees(synthese(x[0])).forEach(function (o) {
        var e = l.filter(function (y) { return y.c === o.c; })[0]; if (!e) l.push(e = { c: o.c, par: [] });
        e.par.push(x[1]);
      });
    });
    return l;
  }
  // Point 325 : une seule carte, choisie par ce qu'elle fait (TMBalance.similar : effet, éléments, puis type et coût).
  function plusProche() {
    try { var inp = window.TMErgo && TMErgo.balanceInput ? TMErgo.balanceInput() : null, l = inp && inp.r ? TMBalance.similar(inp.r, 1, TMBalance.texteEffet()) : []; return l.length ? l[0].c : null; } catch (e) { console.warn('[TM]', e); return null; }
  }
  function parNom(n) { return n ? (window.TM_OFFICIAL_CARDS || []).filter(function (c) { return c.n === n; })[0] || null : null; }
  function prix(c) { return c.k === 'R' ? 'Prélude' : c.c == null ? '' : c.k === 'C' ? c.c + ' M€ de départ' : c.c + ' M€'; }
  function consigneProche(c) {
    if (!c) return '';
    return 'CARTE OFFICIELLE LA PLUS PROCHE, choisie par le site (données exactes, ne les change pas) : « ' + nom(c) + ' » (en anglais « ' + c.n + ' »), ' + (prix(c) || 'coût inconnu') + ', extension ' + c.m + (c.q ? ', prérequis : ' + c.q : ', sans prérequis') +
      ', éléments : ' + c.x.join(', ') + '. Texte : ' + (c.d || 'aucun') + '\nCompare ma carte à celle-ci dans "synthese.proche", et appuie-toi sur elle pour tout ce que tu dis du prix.';
  }
  // Texte français de la carte : une partie de la base n'a que le texte anglais, jamais montré (site 100 % français).
  function texteFr(c) {
    if (c.d && !/\b(?:when|you|your|the|this card|add|gain|draw|spend)\b/i.test(c.d)) return c.d;
    var k = net(c.f), o = c.f && (window.TM_TEXTES_OFFICIELS || []).filter(function (x) { return net(x[0]) === k; })[0];
    return o ? o[1].join(' ') : '';
  }
  function encadre(s, ici) {   // ici : avis de la carte affichée (un avis d'avant le point 325 montre alors la carte choisie maintenant)
    var p = s && s.proche, c = parNom(p && p.carte) || (ici ? plusProche() : null); if (!c) return '';
    var texte = p && p.effet || texteFr(c);
    return '<div class="tm-proche"><div class="tm-proche-t">Carte officielle la plus proche</div><div>' + lien(c) + (prix(c) ? ' <b>' + esc(prix(c)) + '</b>' : '') + '</div>' + (texte ? '<div class="tm-proche-e">' + esc(texte) + '</div>' : '') +
      (p && p.differences.length ? '<ul>' + p.differences.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>' : '') + (p && p.prix ? '<div class="tm-proche-p">' + esc(p.prix) + '</div>' : '') + '</div>';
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
  window.TMProches = { trouver: trouver, citees: citees, liste: liste, lier: lier, lien: lien, plusProche: plusProche, consigneProche: consigneProche, encadre: encadre };
})();
