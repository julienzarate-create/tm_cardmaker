"use strict";
// ============================================================
// CARTES OFFICIELLES PROCHES ET CARTES CITÉES PAR LES AVIS (points 253 et 254, 22 décembre 2026)
// ============================================================
// - TMProches.trouver(nom) : la carte officielle qui porte ce nom, même approché (« Bactéries GHG » → Bactéries Productrices
//   de GES, « Améliorateur de virus » → Améliorateurs de Virus). null si aucune n'est assez ressemblante.
// - TMProches.citees(synthese) : les cartes officielles nommées dans un avis. L'avis en donne la liste (champ « cartes » :
//   nom écrit dans l'avis + nom anglais exact) ; un ancien avis est relu mot à mot.
// - TMProches.liste(r) : les cartes les plus proches trouvées par le site (8), plus TOUTES celles citées par les deux avis.
// - TMProches.trois() : les cartes comparées à la carte affichée (points 325 et 339), les mêmes pour les deux avis : { cartes, cout } ;
//   cartes[0] = prérequis semblable et mêmes effets ; cartes[1] = même genre d'effets à son prix actuel ; les suivantes = une carte par
//   prix voisin : l'avis (puis le site) prend celle du prix qu'il propose. Toujours trois cartes différentes.
//   TMProches.consigneProches(ch) = leurs vraies données jointes à la demande d'avis ; TMProches.completer(synthese, ch) = la réponse
//   (champ « proches ») rangée avec les cartes du site ; TMProches.encadre(synthese) = l'encadré du « Pourquoi ? ».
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
      var l = TMBalance.similar(r, 999, TMBalance.texteEffet()).map(function (o) { return { c: o.c, s: o.s - (o.c.f ? 0 : 0.15), q: semblables(mien, exigence(o.c.q)) }; });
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
  // Réponse de l'avis + cartes du site → s.proches = [{ carte (nom anglais), role, prix, effet, differences, bilan }].
  function completer(s, ch) {
    if (!s || !ch) return s;
    var p = prixPropose(s), vus = Array.isArray(s.proches) ? s.proches : [], prix = p == null ? ch.cout : p, k = troisieme(ch, prix);
    // L'avis a pu comparer une autre carte de la liste, à un prix aussi proche : on garde la sienne (ses phrases parlent d'elle).
    vus.forEach(function (x) { var i = x && x.numero - 1; if (i > 1 && ch.cartes[i] && ch.cout != null && Math.abs(ch.cartes[i].c - prix) <= Math.abs(ch.cartes[k].c - prix) + 1) k = i; });
    s.proches = [0, 1, k].filter(function (i) { return ch.cartes[i]; }).map(function (i, r) {
      var x = vus.filter(function (y) { return y && y.numero - 1 === i; })[0] || {};
      return { carte: ch.cartes[i].n, role: r === 0 && ch.prerequis ? (ch.prerequis === 'aucun' ? 'sans_prerequis' : 'prerequis') : ch.cout == null || r === 0 ? 'effets' : r === 1 ? 'prix' : p == null || p === ch.cout ? 'autre' : 'propose', prix: r === 1 ? ch.cout : r === 2 ? prix : null,
        effet: x.effet || '', differences: x.differences || [], bilan: x.bilan || '' };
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
  // Texte français de la carte : une partie de la base n'a que le texte anglais, jamais montré (site 100 % français).
  function texteFr(c) {
    if (c.d && !/\b(?:when|you|your|the|this card|add|gain|draw|spend)\b/i.test(c.d)) return c.d;
    var k = net(c.f), o = c.f && (window.TM_TEXTES_OFFICIELS || []).filter(function (x) { return net(x[0]) === k; })[0];
    return o ? o[1].join(' ') : '';
  }
  var ROLES = { prerequis: 'Prérequis semblable', sans_prerequis: 'Sans prérequis, comme la tienne', prix: 'À ton prix', propose: 'Au prix proposé', autre: 'Autre carte à un prix voisin', effets: 'Effets proches' };
  function uneCarte(titre, c, x) {
    var texte = x.effet || texteFr(c), fin = x.bilan || x.prix_ecrit;
    return '<div class="tm-proche"><div class="tm-proche-t">' + esc(titre) + '</div><div>' + lien(c) + (prix(c) ? ' <b>' + esc(prix(c)) + '</b>' : '') + '</div>' + (texte ? '<div class="tm-proche-e">' + esc(texte) + '</div>' : '') +
      ((x.differences || []).length ? '<ul>' + x.differences.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>' : '') + (fin ? '<div class="tm-proche-p">' + esc(fin) + '</div>' : '') + '</div>';
  }
  // ici : avis de la carte affichée (un avis d'avant le point 325 montre alors les cartes choisies maintenant, sans commentaire).
  function encadre(s, ici) {
    var l = s && s.proches && s.proches.length ? s.proches : null, p = s && s.proche, c = !l && parNom(p && p.carte);
    if (c) return uneCarte('Carte officielle la plus proche', c, { effet: p.effet, differences: p.differences, prix_ecrit: p.prix });   // avis des points 325 à 338
    if (!l && ici) { var ch = trois(); l = ch && completer({ resume: s && s.resume, equilibrage: s && s.equilibrage }, ch).proches; }
    l = (l || []).filter(function (x) { return parNom(x.carte); }); if (!l.length) return '';
    return '<div class="tm-proches"><div class="tm-proches-t">' + (l.length > 1 ? l.length + ' cartes officielles pour comparer' : 'Une carte officielle pour comparer') + '</div>' +
      l.map(function (x) { return uneCarte((ROLES[x.role] || ROLES.effets) + (x.prix != null && /^prix|^propose/.test(x.role) ? ' (' + x.prix + ' M€)' : ''), parNom(x.carte), x); }).join('') + '</div>';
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
  window.TMProches = { trouver: trouver, citees: citees, liste: liste, lier: lier, lien: lien, trois: trois, consigneProches: consigneProches, completer: completer, encadre: encadre };
})();
