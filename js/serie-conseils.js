// Points 344 à 356 (24 décembre 2026) : les CALCULS de « Analyser la série » (aucun affichage ici ; la fenêtre est js/analyse-serie.js).
//  - mesures(cartes, reference, options) : toutes les statistiques, chacune avec sa valeur, celle des cartes officielles et sa couleur ;
//  - tolérance (353) : v = réglage de 1 à 10 % (6 d'office). Vert si l'écart ≤ v % de la valeur officielle (au moins v/6 point, et
//    jamais moins d'une demi-carte : on ne peut pas faire mieux), orange jusqu'à 2,5 fois plus, rouge au-delà ;
//  - solutions(...) : le MINIMUM de cartes à retoucher ou à créer pour qu'une statistique passe au vert (352) ; une carte retouchée règle
//    plusieurs statistiques à la fois si possible ; jamais de conseil de changer un coût (347) ni de carte « déséquilibrée » (352) ;
//  - appliquer(cartes, solutions) : la série telle qu'elle serait si on faisait les solutions cochées (« Si tu fais ça ») ;
//  - plan(...) (354) : le plus petit nombre de cartes types à créer qui met au vert ce qui manque, sans faire de nouvel excès.
// Une carte = résultat de evaluer() (js/analyse-serie.js). Une statistique ignorée (356) n'entre ni dans les solutions ni dans le plan.
// Fichier fermé : n'expose que TMSerieConseils.
(function () {
  'use strict';
  var TOL = 6, CAP = 60;
  var COUL = { automated: 'vert', active: 'bleu', event: 'rouge' }, KIND = { vert: 'automated', bleu: 'active', rouge: 'event' };
  var BADGES = [['building', 'Construction'], ['space', 'Espace'], ['event', 'Événement'], ['science', 'Science'], ['earth', 'Terre'], ['power', 'Énergie'],
    ['plant', 'Plante'], ['microbe', 'Microbe'], ['city', 'Cité'], ['jovian', 'Jovien'], ['animal', 'Animal'], ['venus', 'Vénus']];
  var RES = [['megacredits', 'M€'], ['steel', 'Acier'], ['titanium', 'Titane'], ['plants', 'Plantes'], ['energy', 'Énergie'], ['heat', 'Chaleur']];
  var PARAMS = [['temperature', 'Température'], ['oxygene', 'Oxygène'], ['ocean', 'Océans'], ['venus', 'Vénus']];
  var FAM_EFFET = ['production', 'parametres', 'ressources', 'tuiles'];
  var EFFETS = [['production', 'Production'], ['parametres', 'Paramètres globaux, NT'], ['ressources', 'Ressources, cartes'], ['moteur', 'Action ou effet'], ['pv', 'Donnent des PV'], ['mixte', 'Mixtes (2 types d’effets ou plus)'], ['tuiles', 'Tuiles (cité, spéciale, colonie)']];
  var TRANCHES = [[0, 9, '0 à 9 M€'], [10, 19, '10 à 19 M€'], [20, 29, '20 à 29 M€'], [30, 999, '30 M€ et plus']], COUT_TYPE = [6, 14, 24, 33];
  // Mots du titre ou du texte d'ambiance qui montrent qu'un badge irait bien à la carte (352 d : échange de badge).
  var THEME = {
    building: /\b(mines?|minière|usines?|constru|bâti|dômes?|fonderie|tunnel|barrage|chantier|béton|tours?)\b/i, space: /espace|orbit|satellit|astéro|comète|vaisseau|fusée|étoile|\blunes?\b/i,
    science: /labo|scien|recherch|étude|expéri|génét|théor|analyse|données|ordinateur|robot|intelligence artificielle/i, earth: /\bterre\b|terrien|mondial|\bonu\b|nations/i,
    power: /énerg|électr|réacteur|solaire|éolien|centrale|batterie|fusion/i, plant: /plante|algue|forêt|arbre|herbe|mousse|fleur|lichen|végét|jardin|serre\b/i,
    microbe: /microb|bactéri|virus|champignon|levure|spore|plancton/i, city: /\bvilles?\b|\bcités?\b|habitat|colonie|quartier|métropole|habitants/i,
    jovian: /jupiter|jovien|ganymède|callisto|\btitan\b|saturne/i, animal: /anim|poisson|oiseau|insecte|élevage|\bchiens?\b|mammif|troupeau|baleine/i, venus: /vénus/i
  };

  function badgesDe(c) { return (c.tags || []).filter(function (t) { return t !== 'wild'; }); }
  function mixte(c) { return FAM_EFFET.filter(function (f) { return c.f && c.f[f]; }).length >= 2; }
  function un(x) { return x ? 1 : 0; }
  function pl(n, m) { return n + ' ' + m + (n > 1 ? 's' : ''); }
  function fr1(v) { return String(Math.round(v * 10) / 10).replace('.', ','); }

  // ---------- Tolérance (point 353) ----------
  function tolerance(ref, v, N) {
    v = v || TOL; var r = Math.abs(Number(ref) || 0), t = Math.max(v / 100 * r, v / 6, N ? 50 / N : 0);
    return { vert: t, orange: Math.max(2.5 * t, 0) };
  }
  function verdict(serie, ref, v, N) { var d = Math.abs(serie - ref), t = tolerance(ref, v, N); return d <= t.vert + 1e-9 ? 'ok' : d <= t.orange + 1e-9 ? 'warn' : 'bad'; }

  // ---------- Les statistiques ----------
  // { id, bloc, nom, val(carte) → 0/1 ou nombre de crans, ref (pour 100 cartes), unite, role }. role : 'conseil' (solutions et plan),
  // 'info' (affichée, sert à orienter l'effet des cartes à créer), 'discret' (ignorée d'office : point 356).
  function definitions(R, o) {
    var L = [], venus = o && o.venus;
    function add(id, bloc, nom, val, ref, plus) { var d = { id: id, bloc: bloc, nom: nom, val: val, ref: Number(ref) || 0, unite: '%', role: 'conseil' }; for (var k in plus || {}) d[k] = plus[k]; L.push(d); }
    [['vert', 'Cartes vertes'], ['bleu', 'Cartes bleues'], ['rouge', 'Cartes rouges']].forEach(function (k) { add('k:' + k[0], 'couleur', k[1], function (c) { return un(COUL[c.kind] === k[0]); }, R.couleur[k[0]]); });
    [0, 1, 2, 3].forEach(function (i) { add('n:' + i, 'nb', ['Sans badge', '1 badge', '2 badges', '3 badges ou plus'][i], function (c) { return un(Math.min(3, badgesDe(c).length) === i); }, R.badgesParCarte[i]); });
    BADGES.forEach(function (b) {
      if (b[0] === 'venus' && !venus) return;
      add('b:' + b[0], 'badge', b[1], function (c) { return un((c.tags || []).indexOf(b[0]) >= 0); }, (R.badges[b[0]] || 0) * 100 / R.badges.n, b[0] === 'event' ? { role: 'info' } : null);   // Événement = cartes rouges
    });
    TRANCHES.forEach(function (t, i) { add('c:' + i, 'cout', t[2], function (c) { return un(typeof c.cout === 'number' && c.cout >= t[0] && c.cout <= t[1]); }, R.cout.tranches[i], { compte: function (c) { return typeof c.cout === 'number'; } }); });
    add('r:min', 'req', 'Prérequis minimum', function (c) { return un(c.req && c.req !== 'maximum'); }, R.prerequisMin);
    add('r:max', 'req', 'Prérequis maximum', function (c) { return un(c.req === 'maximum'); }, R.prerequisMax);
    EFFETS.forEach(function (e) { add('p:' + e[0], 'effet', e[1], function (c) { return un(e[0] === 'mixte' ? mixte(c) : c.f && c.f[e[0]]); }, R.profil[e[0]], e[0] === 'tuiles' ? { role: 'discret' } : null); });
    PARAMS.forEach(function (p) { if (p[0] === 'venus' && !venus) return; add('g:' + p[0], 'param', p[1], function (c) { return (c.params && c.params[p[0]]) || 0; }, R.params[p[0]] * 100, { unite: 'cran' }); });
    add('x:tous', 'retire', 'Retirent des ressources aux autres', function (c) { return un(c.retire && c.retire.length); }, R.retire.total);
    [['plants', 'Plantes'], ['energy', 'Énergie'], ['steel', 'Acier'], ['titanium', 'Titane'], ['megacredits', 'M€'], ['animal', 'Animaux'], ['microbe', 'Microbes']].forEach(function (t) {
      add('x:' + t[0], 'retire', 'dont ' + t[1], function (c) { return un(c.retire && c.retire.indexOf(t[0]) >= 0); }, R.retire.types[t[0]], { role: 'info', sous: true }); });
    add('x:prod', 'retire', 'Baissent une production des autres', function (c) { return un(c.retireProd); }, R.retire.production, { role: 'info' });
    RES.forEach(function (r) { add('d:' + r[0], 'production', r[1], function (c) { return un(c.prodRes && c.prodRes.indexOf(r[0]) >= 0); }, R.production[r[0]], { role: 'info' }); });
    add('i:tous', 'gain', 'Ressources gagnées tout de suite', function (c) { return un(c.gains && c.gains.length); }, R.gains.total, { role: 'info' });
    RES.forEach(function (r) { add('i:' + r[0], 'gain', 'dont ' + r[1], function (c) { return un(c.gains && c.gains.indexOf(r[0]) >= 0); }, R.gains.types[r[0]], { role: 'info', sous: true }); });
    add('i:pioche', 'gain', 'Font piocher des cartes', function (c) { return un(c.pioche); }, R.pioche, { role: 'info' });
    add('o:action', 'pose', 'Ont une action', function (c) { return un(c.action); }, R.action, { role: 'info' });
    add('o:tous', 'pose', 'Posent des ressources sur une carte', function (c) { return un(c.pose && c.pose.length); }, R.pose.total, { role: 'info' });
    [['animal', 'Animaux'], ['microbe', 'Microbes'], ['floater', 'Flotteurs']].forEach(function (t) {
      if (t[0] === 'floater' && !R.pose.types.floater) return;
      add('o:' + t[0], 'pose', 'dont ' + t[1], function (c) { return un(c.pose && c.pose.indexOf(t[0]) >= 0); }, R.pose.types[t[0]], { role: 'info', sous: true }); });
    add('o:pv', 'pose', 'PV fixes par carte', function (c) { return c.pvFixe || 0; }, R.pvMoyen * 100, { unite: 'pv', role: 'info' });
    add('v:ressource', 'pose', 'PV par ressource', function (c) { return un(c.pvK === 'ressource'); }, R.pv.types.ressource, { role: 'info', note: 'Normal si ta série a beaucoup d’animaux ou de microbes. À corriger seulement si tu veux.' });
    add('t:ville', 'tuile', 'Posent une Cité', function (c) { return un(c.ville); }, R.tuiles.ville, { role: 'discret' });
    add('t:speciale', 'tuile', 'Posent une tuile spéciale', function (c) { return un(c.speciale); }, R.tuiles.speciale, { role: 'discret' });
    add('t:foret', 'tuile', 'Posent une Forêt', function (c) { return un(c.foret); }, R.tuiles.foret, { role: 'discret' });
    return L;
  }
  // o : { tol, venus, ignores: { id: true ou false } } ; ignores[id] absent = réglage d'office.
  function ignoree(d, o) { var g = (o && o.ignores) || {}; return d.role === 'info' ? true : g[d.id] !== undefined ? !!g[d.id] : d.role === 'discret'; }
  function mesures(P, R, o) {
    return definitions(R, o).map(function (d) {
      var B = d.compte ? P.filter(d.compte) : P, N = B.length, s = 0; B.forEach(function (c) { s += d.val(c); });
      var serie = N ? s * 100 / N : 0, t = tolerance(d.ref, o && o.tol, N);
      return { id: d.id, bloc: d.bloc, nom: d.nom, unite: d.unite, role: d.role, sous: !!d.sous, note: d.note || '', cnt: s, N: N, serie: serie, ref: d.ref, ecart: serie - d.ref, tol: t,
        verdict: verdict(serie, d.ref, o && o.tol, N), ignoree: ignoree(d, o), val: d.val };
    });
  }
  function parId(M) { var o = {}; M.forEach(function (m) { o[m.id] = m; }); return o; }

  // ---------- Retouches : une carte telle qu'elle serait après ----------
  // op : { c: carte, sans: [badges], plus: [badges], req: true (retiré), fam: [familles d'effet retirées], cran: { parametre: n }, retire: true }
  function copie(c) { var n = {}; for (var k in c) n[k] = c[k]; n.tags = (c.tags || []).slice(); n.f = {}; for (var j in c.f || {}) n.f[j] = c.f[j]; n.params = {}; for (var p in c.params || {}) n.params[p] = c.params[p]; return n; }
  function retoucher(c, op) {
    (op.sans || []).forEach(function (t) { var i = c.tags.indexOf(t); if (i >= 0) c.tags.splice(i, 1); });
    (op.plus || []).forEach(function (t) { if (c.tags.indexOf(t) < 0) c.tags.push(t); });
    if (op.req) c.req = '';
    (op.fam || []).forEach(function (f) {
      c.f[f] = false;
      if (f === 'production') c.prodRes = []; if (f === 'ressources') { c.gains = []; c.pioche = c.pioche && c.f.moteur; }
      if (f === 'parametres') { c.params = {}; c.foret = false; } if (f === 'tuiles') { c.ville = false; c.speciale = false; } if (f === 'pv') { c.pvK = ''; c.pvFixe = 0; }
    });
    if (op.cran) for (var k in op.cran) { c.params[k] = Math.max(0, (c.params[k] || 0) - op.cran[k]); if (!PARAMS.some(function (p) { return c.params[p[0]] > 0; }) && !c.nt) c.f.parametres = false; }
    if (op.retire) c.retire = [];
  }
  function appliquer(P, L) {
    var ops = []; (L || []).forEach(function (s) { ops = ops.concat(s.ops || []); });
    return P.map(function (c) { var l = ops.filter(function (o) { return o.c === c; }); if (!l.length) return c; var n = copie(c); l.forEach(function (o) { retoucher(n, o); }); return n; });
  }
  // Retoucher ? Combien de cartes en moins (excès) ou en plus (manque) suffisent pour entrer dans le vert.
  function enTrop(m) { return m.serie > m.ref && m.verdict !== 'ok' ? Math.max(1, Math.ceil(m.cnt - (m.ref + m.tol.vert) / 100 * m.N - 1e-9)) : 0; }
  function manque(m) { if (m.serie >= m.ref || m.verdict === 'ok') return 0; var p = Math.max(0, m.ref - m.tol.vert) / 100; return Math.max(1, Math.ceil((p * m.N - m.cnt) / (1 - Math.min(0.95, p)) - 1e-9)); }

  // ---------- Solutions (points 346, 347, 350 à 352) ----------
  function crans1(x) { return fr1(x) + (Math.abs(x) >= 2 ? ' crans' : ' cran'); }
  function valeurFr(m, x) { return m.unite === 'cran' ? crans1(x * m.N / 100) : fr1(x) + ' %'; }
  function solutions(P, R, o) {
    var M = mesures(P, R, o), m = parId(M), out = [], touchees = new Map();
    function suivie(id) { var x = m[id]; return x && !x.ignoree && x.verdict !== 'ok' ? x : null; }
    function trop(id) { var x = suivie(id); return x ? enTrop(x) : 0; }
    function peu(id) { var x = suivie(id); return x ? manque(x) : 0; }
    function deja(c) { return touchees.get(c) || 0; }
    function noter(ops) { ops.forEach(function (op) { if (!touchees.has(op.c)) touchees.set(op.c, 1); }); return ops; }
    // Nombre d'excès qu'une carte porte : on retouche d'abord celles qui règlent plusieurs problèmes.
    var exces = M.filter(function (x) { return !x.ignoree && x.verdict !== 'ok' && x.serie > x.ref; });
    var poids = new Map(); P.forEach(function (c) { var s = 0; exces.forEach(function (x) { if (x.val(c)) s++; }); poids.set(c, s); });
    function ordre(l) { return l.slice().sort(function (a, b) { return deja(b) - deja(a) || poids.get(b) - poids.get(a); }); }
    function sol(s) {
      s.effort = s.n; s.cartes = s.ops ? s.ops.map(function (x) { return x.c; }).filter(function (c, i, l) { return l.indexOf(c) === i; }) : [];
      // Résultat attendu sur la ou les statistiques visées.
      var ap = s.ops ? parId(mesures(appliquer(P, [s]), R, o)) : null;
      // Progrès, en « fois la tolérance » (point 350 : le résumé montre d'abord ce qui corrige le plus).
      s.gain = s.corrige.reduce(function (t, id) { var x = m[id]; return t + Math.min(20, Math.abs(x.ecart) / x.tol.vert) - (ap ? Math.min(20, Math.abs(ap[id].ecart) / x.tol.vert) : 1); }, 0);
      s.r = s.corrige.map(function (id) { var x = m[id], fin = ap ? ap[id].serie : (x.cnt + s.n) * 100 / (x.N + s.n); return x.nom.replace(/^dont /, '') + ' : ' + valeurFr(x, x.serie) + ' → ' + (x.unite === 'cran' ? crans1(ap ? ap[id].cnt : x.cnt + s.n) : fr1(fin) + ' %') + ' (officiel ' + valeurFr(x, x.ref) + ')'; }).join(' ; ');
      out.push(s);
    }
    function creer(id, grp, n, t) { if (n) sol({ id: 'creer:' + id, grp: grp, type: 'creer', n: n, t: t, corrige: [id], but: id }); }

    // Badges. n:2 et n:3 en excès : les badges à retirer sont pris sur ces cartes d'abord.
    var B = BADGES.filter(function (b) { return m['b:' + b[0]] && b[0] !== 'event'; }), sans = new Map();   // carte → badges déjà retirés
    var n2 = trop('n:2'), n3 = trop('n:3');
    function reste(c) { return badgesDe(c).length - (sans.get(c) || []).length; }
    function peutPerdre(c, b) { return (c.tags || []).indexOf(b) >= 0 && (sans.get(c) || []).indexOf(b) < 0 && reste(c) >= 2; }
    function utile(c) { var l = badgesDe(c).length; return l === 2 ? (n2 ? 3 : 1) : l >= 3 ? (n3 ? 3 : 0) : 0; }
    var badgesTrop = B.map(function (b) { return { b: b, n: trop('b:' + b[0]) }; }).filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; });
    var retraits = {};
    badgesTrop.forEach(function (x) {
      var k = x.b[0], cand = P.filter(function (c) { return peutPerdre(c, k); });
      // Une carte qui porte un seul badge en excès lui est réservée ; à égalité, celle qui règle aussi « 2 badges ».
      function autres(c) { return badgesTrop.filter(function (y) { return y !== x && !retraits[y.b[0]] && (c.tags || []).indexOf(y.b[0]) >= 0; }).length; }
      cand.sort(function (a, b) { return un(sans.has(a)) - un(sans.has(b)) || utile(b) - utile(a) || autres(a) - autres(b) || poids.get(b) - poids.get(a); });
      retraits[k] = cand.slice(0, x.n); retraits[k].forEach(function (c) { sans.set(c, (sans.get(c) || []).concat([k])); });
    });
    badgesTrop.forEach(function (x) {
      var k = x.b[0], l = retraits[k]; if (!l.length) return;
      sol({ id: 'sans:' + k, grp: 'badges', type: 'retouche', n: l.length, t: 'Retirer le badge ' + x.b[1] + ' de ' + pl(l.length, 'carte'), ops: noter(l.map(function (c) { return { c: c, sans: [k] }; })), corrige: ['b:' + k], suite: l.length < x.n ? 'Les autres cartes ' + x.b[1] + ' n’ont que ce badge.' : '' });
    });
    // 346 : trop de cartes à 2 (ou 3) badges : les retraits ci-dessus comptent, complétés par le badge le plus au-dessus de l'officiel.
    [[2, n2, 'à 2 badges'], [3, n3, 'à 3 badges ou plus']].forEach(function (q) {
      if (!q[1]) return;
      var aNb = function (c) { var l = badgesDe(c).length; return q[0] === 2 ? l === 2 : l >= 3; };
      var l = P.filter(function (c) { return aNb(c) && sans.has(c); }), dejaN = Math.min(l.length, q[1]);
      var ops = l.slice(0, q[1]).map(function (c) { return { c: c, sans: sans.get(c).slice() }; });
      ordre(P.filter(function (c) { return aNb(c) && !sans.has(c); })).map(function (c) {
        var b = badgesDe(c).filter(function (t) { return t !== 'event' && m['b:' + t]; }).sort(function (a, z) { return m['b:' + z].ecart - m['b:' + a].ecart; })[0];
        return { c: c, b: b, e: b ? m['b:' + b].ecart : -99 };
      }).filter(function (x) { return x.b && x.e > -m['b:' + x.b].tol.vert; }).sort(function (a, z) { return z.e - a.e; }).slice(0, Math.max(0, q[1] - ops.length)).forEach(function (x) { ops.push({ c: x.c, sans: [x.b] }); });
      if (!ops.length) return;
      sol({ id: 'nb:' + q[0], grp: 'badges', type: 'retouche', n: ops.length, t: 'Retirer un badge à ' + pl(ops.length, 'carte') + ' ' + q[2], ops: noter(ops), corrige: ['n:' + q[0]],
        suite: dejaN ? (dejaN === ops.length ? 'Ce sont les mêmes cartes que ci-dessus.' : 'Dont ' + dejaN + ' déjà comptée' + (dejaN > 1 ? 's' : '') + ' ci-dessus.') : '' });
    });
    // 352 d : échange, seulement si le titre ou le texte d'ambiance de la carte parle du badge qui manque.
    var paires = [];
    badgesTrop.forEach(function (x) {
      B.forEach(function (b) {
        var nb = peu('b:' + b[0]); if (!nb || !THEME[b[0]]) return;
        var l = P.filter(function (c) { return (c.tags || []).indexOf(x.b[0]) >= 0 && (c.tags || []).indexOf(b[0]) < 0 && THEME[b[0]].test(c.texte || ''); });
        l.sort(function (a, z) { return un(retraits[x.b[0]].indexOf(z) >= 0) - un(retraits[x.b[0]].indexOf(a) >= 0); });
        l = l.slice(0, Math.min(x.n, nb)); if (l.length) paires.push({ x: x, b: b, l: l });
      });
    });
    paires.sort(function (a, z) { return z.l.length - a.l.length; }).slice(0, 2).forEach(function (q) {
      sol({ id: 'echange:' + q.x.b[0] + '-' + q.b[0], grp: 'badges', type: 'retouche', n: q.l.length, t: 'Changer le badge ' + q.x.b[1] + ' en ' + q.b[1] + ' sur ' + pl(q.l.length, 'carte'), ops: q.l.map(function (c) { return { c: c, sans: [q.x.b[0]], plus: [q.b[0]] }; }),
        corrige: ['b:' + q.x.b[0], 'b:' + q.b[0]], suite: 'Leur titre ou leur ambiance s’y prête.' });
    });
    B.map(function (b) { return [b, peu('b:' + b[0])]; }).filter(function (x) { return x[1]; }).sort(function (a, z) { return z[1] - a[1]; }).forEach(function (x) { creer('b:' + x[0][0], 'badges', x[1], 'Créer ' + pl(x[1], 'carte') + ' avec un badge ' + x[0][1]); });
    if (trop('n:0')) {
      var bm = B.slice().sort(function (a, z) { return m['b:' + a[0]].ecart - m['b:' + z[0]].ecart; })[0], l0 = P.filter(function (c) { return !(c.tags || []).length; }).slice(0, trop('n:0'));
      sol({ id: 'nb:0', grp: 'badges', type: 'retouche', n: l0.length, t: 'Mettre un badge sur ' + pl(l0.length, 'carte') + ' sans badge', ops: l0.map(function (c) { return { c: c, plus: [bm[0]] }; }), corrige: ['n:0'], suite: 'Celui qui colle au thème ; ' + bm[1] + ' est le plus rare dans ta série.' });
    }
    if (!n2 && !n3) [1, 2, 3].forEach(function (i) { creer('n:' + i, 'badges', peu('n:' + i), 'Créer ' + pl(peu('n:' + i), 'carte') + ' avec ' + (i === 1 ? '1 seul badge' : i === 2 ? '2 badges' : '3 badges')); });
    creer('n:0', 'badges', peu('n:0'), 'Créer ' + pl(peu('n:0'), 'carte') + ' sans badge');

    // Couleurs et coûts : on crée, on ne change ni une couleur ni un coût (347).
    [['vert', 'verte'], ['bleu', 'bleue'], ['rouge', 'rouge']].forEach(function (k) { var n = peu('k:' + k[0]); creer('k:' + k[0], 'couleurs', n, 'Créer ' + pl(n, 'carte') + ' ' + k[1] + (n > 1 ? 's' : '')); });
    TRANCHES.forEach(function (t, i) { var n = peu('c:' + i); creer('c:' + i, 'couleurs', n, 'Créer ' + pl(n, 'carte') + ' à ' + (i === 3 ? '30 M€ et plus' : t[0] + '-' + t[1] + ' M€')); });

    // Effets : retirer une famille d'effet aux cartes qui en ont plusieurs (la carte devient plus simple).
    var fam = ['production', 'parametres', 'ressources', 'moteur', 'pv'].map(function (f) { return { f: f, n: trop('p:' + f) }; }).filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; });
    var NOMF = { production: 'la production', parametres: 'le paramètre global ou le NT', ressources: 'le gain de ressources', moteur: 'l’action ou l’effet permanent', pv: 'les PV' };
    var famSans = new Map();
    function familles(c) { return FAM_EFFET.concat(['moteur', 'pv']).filter(function (f) { return c.f && c.f[f] && (famSans.get(c) || []).indexOf(f) < 0; }); }
    // Prérequis : minimum et maximum séparés (352 g).
    [['r:min', 'minimum', function (c) { return c.req && c.req !== 'maximum'; }], ['r:max', 'maximum', function (c) { return c.req === 'maximum'; }]].forEach(function (q) {
      var n = trop(q[0]), c = peu(q[0]);
      if (n) sol({ id: 'sansreq:' + q[1], grp: 'effets', type: 'retouche', n: n, t: 'Retirer le prérequis ' + q[1] + ' de ' + pl(n, 'carte'), ops: noter(ordre(P.filter(q[2])).slice(0, n).map(function (x) { return { c: x, req: true }; })), corrige: [q[0]] });
      creer(q[0], 'effets', c, 'Créer ' + pl(c, 'carte') + ' avec un prérequis ' + q[1]);
    });
    fam.forEach(function (x) {
      var l = P.filter(function (c) { return c.f && c.f[x.f] && familles(c).length >= 2 && !(x.f === 'moteur' && c.kind === 'active'); }).sort(function (a, b) { return un(mixte(b)) - un(mixte(a)) || un(famSans.has(a)) - un(famSans.has(b)) || deja(b) - deja(a) || poids.get(b) - poids.get(a); }).slice(0, x.n);
      if (!l.length) return;
      l.forEach(function (c) { famSans.set(c, (famSans.get(c) || []).concat([x.f])); });
      sol({ id: 'sansfam:' + x.f, grp: 'effets', type: 'retouche', n: l.length, t: 'Retirer ' + NOMF[x.f] + ' de ' + pl(l.length, 'carte'), ops: noter(l.map(function (c) { return { c: c, fam: [x.f] }; })), corrige: ['p:' + x.f], suite: 'Ces cartes gardent leur autre effet.' });
    });
    var nm = trop('p:mixte');
    if (nm) {
      var dm = P.filter(function (c) { return mixte(c); }), dejaM = dm.filter(function (c) { return famSans.has(c); }), lm = dejaM.concat(ordre(dm.filter(function (c) { return !famSans.has(c); }))).slice(0, nm);
      var nd = lm.filter(function (c) { return famSans.has(c); }).length;
      sol({ id: 'simple', grp: 'effets', type: 'retouche', n: lm.length, t: 'Simplifier ' + pl(lm.length, 'carte') + ' : un seul type d’effet', ops: noter(lm.map(function (c) {
        var fs = FAM_EFFET.filter(function (f) { return c.f[f]; }).sort(function (a, b) { return m['p:' + b].ecart - m['p:' + a].ecart; }), dj = (famSans.get(c) || []).filter(function (f) { return FAM_EFFET.indexOf(f) >= 0; });
        return { c: c, fam: dj.length ? dj : fs.slice(0, fs.length - 1) }; })), corrige: ['p:mixte'], suite: nd ? (nd === lm.length ? 'Ce sont les mêmes cartes que ci-dessus.' : 'Dont ' + nd + ' déjà comptée' + (nd > 1 ? 's' : '') + ' ci-dessus.') : '' });
    }
    [['production', 'avec une production'], ['parametres', 'avec un paramètre global ou un NT'], ['ressources', 'qui gagnent des ressources'], ['moteur', 'avec une action ou un effet'], ['pv', 'avec des PV'], ['mixte', 'à 2 types d’effets'], ['tuiles', 'qui posent une tuile']].forEach(function (e) {
      var n = peu('p:' + e[0]); creer('p:' + e[0], 'effets', n, 'Créer ' + pl(n, 'carte') + ' ' + (n > 1 ? e[1] : e[1].replace('gagnent', 'gagne').replace('posent', 'pose'))); });

    // Paramètres globaux : un conseil PAR paramètre (351, 352 e).
    var DE = { temperature: 'de température', oxygene: 'd’oxygène', ocean: 'd’océan', venus: 'de Vénus' };
    PARAMS.forEach(function (p) {
      var id = 'g:' + p[0], n = trop(id), k = peu(id);
      if (n) {
        var lp = ordre(P.filter(function (c) { return c.params && c.params[p[0]] > 0; })), ops = [], q = n;
        for (var tour = 1; q > 0 && tour < 9; tour++) lp.forEach(function (c) { if (q > 0 && c.params[p[0]] >= tour) { var op = ops.filter(function (y) { return y.c === c; })[0]; if (op) op.cran[p[0]]++; else { op = { c: c, cran: {} }; op.cran[p[0]] = 1; ops.push(op); } q--; } });
        sol({ id: 'moins:' + p[0], grp: 'parametres', type: 'retouche', n: ops.length, t: 'Retirer ' + pl(n, 'cran') + ' ' + DE[p[0]] + (p[0] === 'ocean' ? ' (tuiles Océan)' : '') + ' sur ' + pl(ops.length, 'carte'), ops: noter(ops), corrige: [id] });
      }
      creer(id, 'parametres', k, 'Créer ' + pl(k, 'carte') + ' avec 1 ' + (p[0] === 'ocean' ? 'tuile Océan' : 'cran ' + DE[p[0]]));
    });
    var nx = trop('x:tous');
    if (nx) sol({ id: 'moins:retire', grp: 'parametres', type: 'retouche', n: nx, t: 'Ne plus retirer de ressources aux autres sur ' + pl(nx, 'carte'), ops: noter(ordre(P.filter(function (c) { return c.retire && c.retire.length; })).slice(0, nx).map(function (c) { return { c: c, retire: true }; })), corrige: ['x:tous'] });
    creer('x:tous', 'parametres', peu('x:tous'), 'Créer ' + pl(peu('x:tous'), 'carte') + ' qui retire' + (peu('x:tous') > 1 ? 'nt' : '') + ' des plantes aux autres');
    [['ville', 'une Cité'], ['speciale', 'une tuile spéciale'], ['foret', 'une Forêt']].forEach(function (t) {
      var n = peu('t:' + t[0]), k = trop('t:' + t[0]); creer('t:' + t[0], 'parametres', n, 'Créer ' + pl(n, 'carte') + ' qui pose' + (n > 1 ? 'nt ' : ' ') + t[1]);
      if (k) sol({ id: 'trop:' + t[0], grp: 'parametres', type: 'info', n: 0, t: 'Ne plus créer de carte qui pose ' + t[1] + ' (' + k + ' en trop)', corrige: [] });
    });
    return out;
  }
  // 350 : les priorités du résumé : les solutions qui corrigent les plus gros écarts (comptés en « fois la tolérance »), sans doublon.
  function priorites(L, n) {
    var vu = {};
    return L.filter(function (s) { return s.corrige.length; }).map(function (s) { return { s: s, p: s.gain }; })
      .sort(function (a, b) { return b.p - a.p; }).filter(function (x) { var k = x.s.corrige.filter(function (id) { return !vu[id]; }); x.s.corrige.forEach(function (id) { vu[id] = 1; }); return k.length; }).slice(0, n || 5).map(function (x) { return x.s; });
  }

  // ---------- Plan d'action (point 354) ----------
  // Une carte type est SIMPLE : une couleur, 0 à 3 badges, une tranche de coût, un seul type d'effet, prérequis et PV facultatifs.
  // e : code de l'effet. couleurs possibles, tranche de coût la plus basse possible (1 cran ne tient pas à moins de 10 M€).
  var EFFET = {
    production: { nom: 'une production', c: ['vert'], f: ['production'], t: 0 }, ressources: { nom: 'un gain de ressources', c: ['vert', 'rouge'], f: ['ressources'], t: 0, max: 2 },
    moteur: { nom: 'une action ou un effet permanent', c: ['bleu'], f: ['moteur'], t: 0 }, nt: { nom: 'du NT', c: ['vert', 'rouge'], f: ['parametres'], t: 1 },
    temperature: { nom: '1 cran de température', c: ['vert', 'rouge'], f: ['parametres'], g: 'temperature', t: 1 }, oxygene: { nom: '1 cran d’oxygène', c: ['vert', 'rouge'], f: ['parametres'], g: 'oxygene', t: 1 },
    ocean: { nom: '1 tuile Océan', c: ['vert', 'rouge'], f: ['parametres'], g: 'ocean', t: 1 }, venus: { nom: '1 cran de Vénus', c: ['vert', 'rouge'], f: ['parametres'], g: 'venus', t: 1 },
    retire: { nom: 'retirer des plantes aux autres joueurs', c: ['rouge'], f: [], x: true, t: 0, max: 1 }, pv: { nom: 'seulement des PV', c: ['vert'], f: [], t: 0, pv: true },
    ville: { nom: 'une tuile Cité', c: ['vert'], f: ['tuiles'], u: 'ville', t: 1 }, speciale: { nom: 'une tuile spéciale', c: ['vert'], f: ['tuiles'], u: 'speciale', t: 0 }, foret: { nom: 'une tuile Forêt', c: ['vert'], f: ['parametres'], g: 'oxygene', u: 'foret', t: 2 }
  };
  function crans(s) { return EFFET[s.effet].g && !EFFET[s.effet].u && s.tranche >= 2 ? 2 : 1; }   // une carte à 20 M€ ou plus en porte 2
  function carteType(s) {
    var e = EFFET[s.effet] || EFFET.production, f = { production: false, pv: !!s.pv, parametres: false, ressources: false, tuiles: false, moteur: false }, c;
    e.f.forEach(function (k) { f[k] = true; });
    c = { kind: KIND[s.couleur], tags: s.badges.slice(), cout: COUT_TYPE[s.tranche], req: s.req === 'max' ? 'maximum' : s.req ? 'parametre' : '', f: f, params: {}, retire: e.x ? ['plants'] : [], pvK: s.pv ? '1' : '', pvFixe: s.pv ? 1 : 0, type: true };
    if (e.g) c.params[e.g] = crans(s); if (e.u) c[e.u] = true;
    return c;
  }
  function permis(s) {
    var e = EFFET[s.effet]; if (!e || e.c.indexOf(s.couleur) < 0 || s.tranche < e.t || s.tranche > (e.max === undefined ? 3 : e.max)) return false;
    if (s.pv && !e.pv && s.tranche === 0) return false;   // une carte bon marché n'a pas la place pour un effet ET des PV
    if ((s.couleur === 'rouge') !== (s.badges.indexOf('event') >= 0)) return false;
    return !(e.pv && !s.pv) && !(s.couleur === 'rouge' && s.pv);
  }
  // buts : identifiants des statistiques à corriger (null = toutes celles qui manquent) ; n : nombre de cartes imposé (null = le minimum).
  function plan(P, R, o, buts, nImpose) {
    var M = mesures(P, R, o).filter(function (x) { return !x.ignoree; });
    var vise = M.filter(function (x) { return buts ? buts.indexOf(x.id) >= 0 : x.serie < x.ref && x.verdict !== 'ok'; });
    if (!vise.length) return { n: 0, specs: [], groupes: [], corrige: [], reste: M.filter(function (x) { return x.verdict !== 'ok'; }) };
    var K = M.length, cnt = M.map(function (x) { return x.cnt; }), Nb = M.map(function (x) { return x.N; }), D = definitions(R, o), val = {}; D.forEach(function (d) { val[d.id] = d.val; });
    var but = M.map(function (x) { return vise.indexOf(x) >= 0; }), avant = M.map(function (x) { return x.verdict !== 'ok' && x.serie > x.ref; }), enRetard = M.map(function (x) { return x.verdict !== 'ok' && x.serie < x.ref; });
    // Bornes du vert pour N + n cartes. Un excès déjà là ne doit pas s'aggraver ; un manque qu'on ne vise pas non plus.
    function bornes(n) {
      return M.map(function (x, i) { var N = Nb[i] + n, t = tolerance(x.ref, o && o.tol, N).vert; return [Math.ceil((x.ref - t) / 100 * N - 1e-6), Math.floor((x.ref + t) / 100 * N + 1e-6), x.ref / 100 * N]; });
    }
    function manques(s, B) {   // s : totaux par statistique → [score, ce qui n'est pas au vert (0 = tout est réglé)]
      var sc = 0, nb = 0;
      for (var i = 0; i < K; i++) {
        var bas = B[i][0] - s[i], haut = s[i] - B[i][1];
        sc += 0.1 * Math.abs(s[i] - B[i][2]);   // à égalité, rester près de l'officiel
        if (bas > 0) { if (but[i]) { sc += 10 * bas; nb += poids[i]; } else if (!buts) sc += (enRetard[i] ? 1 : 6) * bas; }
        if (haut > 0) { sc += (avant[i] ? 3 : 8) * haut; if (!avant[i]) nb += 8; }
      }
      return [sc, nb];
    }
    // Ce que « coûte » une statistique laissée dans l'orange ou le rouge : un peu plus que les cartes qu'il faudrait pour elle seule.
    var poids = M.map(function (x) { return buts ? 100 : Math.min(30, Math.max(6, 1.3 * manque(x) + 2)); });
    var cache = {};
    function vec(s) { var k = s.couleur + s.badges.join('.') + s.tranche + s.req + s.effet + s.pv; if (!cache[k]) { var c = carteType(s); cache[k] = M.map(function (x) { return val[x.id](c); }); } return cache[k]; }
    var badges = BADGES.map(function (b) { return b[0]; }).filter(function (b) { return b !== 'event' && val['b:' + b]; });
    var enPlus = badges.filter(function (b) { return M.some(function (x, i) { return x.id === 'b:' + b && !avant[i]; }); });   // jamais un badge déjà en trop
    var ens = [[]].concat(enPlus.map(function (b) { return [b]; })); enPlus.forEach(function (a, i) { enPlus.slice(i + 1).forEach(function (b) { ens.push([a, b]); }); });
    var aussi = {}; M.forEach(function (x) { aussi[x.id] = 1; });
    var effets = Object.keys(EFFET).filter(function (e) { return (e !== 'venus' || (o && o.venus)) && (['ville', 'speciale', 'foret'].indexOf(e) < 0 || aussi['t:' + e] || (aussi['p:tuiles'] && e !== 'foret')); });
    function variantes(s) {
      var l = [], q;
      ['vert', 'bleu', 'rouge'].forEach(function (k) {
        effets.forEach(function (e) {
          if (EFFET[e].c.indexOf(k) < 0) return;
          q = { couleur: k, effet: e, badges: s.badges.filter(function (b) { return b !== 'event'; }), tranche: Math.max(s.tranche, EFFET[e].t), req: s.req, pv: EFFET[e].pv ? true : k === 'rouge' ? false : s.pv }; if (k === 'rouge') q.badges = ['event'].concat(q.badges); l.push(q);
        });
      });
      ens.forEach(function (b) { q = { couleur: s.couleur, effet: s.effet, badges: s.couleur === 'rouge' ? ['event'].concat(b) : b, tranche: s.tranche, req: s.req, pv: s.pv }; l.push(q); });
      [0, 1, 2, 3].forEach(function (t) { l.push({ couleur: s.couleur, effet: s.effet, badges: s.badges, tranche: t, req: s.req, pv: s.pv }); });
      ['', 'min', 'max'].forEach(function (r) { [false, true].forEach(function (v) { l.push({ couleur: s.couleur, effet: s.effet, badges: s.badges, tranche: s.tranche, req: r, pv: v }); }); });
      return l.filter(permis);
    }
    function somme(S) { var t = cnt.slice(); S.forEach(function (s) { var v = vec(s); for (var i = 0; i < K; i++) t[i] += v[i]; }); return t; }
    function ameliorer(S, B) {
      var t = somme(S), sc = manques(t, B)[0];
      for (var tour = 0; tour < 4 && sc > 0; tour++) {
        var mieux = false;
        for (var j = 0; j < S.length; j++) {
          var v0 = vec(S[j]), L = variantes(S[j]), best = null, bs = sc, u = new Array(K), i;
          for (var q = 0; q < L.length; q++) { var v = vec(L[q]); for (i = 0; i < K; i++) u[i] = t[i] - v0[i] + v[i]; var z = manques(u, B)[0]; if (z < bs - 1e-9) { bs = z; best = L[q]; } }
          if (best) { var vb = vec(best); for (i = 0; i < K; i++) t[i] += vb[i] - v0[i]; S[j] = best; sc = bs; mieux = true; }
        }
        if (!mieux) break;
      }
      return manques(t, B);
    }
    var S = [], choix = null, max = nImpose || Math.min(CAP, vise.reduce(function (a, x) { return a + (manque(x) || 1); }, 0) + 4);
    for (var n = 1; n <= max; n++) {
      S = S.slice(); S.push(S.length ? S[S.length - 1] : { couleur: 'vert', effet: 'production', badges: [], tranche: 0, req: '', pv: false });
      if (nImpose && n < nImpose) continue;
      var r = ameliorer(S, bornes(n)), cout = n + r[1];
      if (!choix || cout < choix.cout - 1e-9 || (nImpose && n === nImpose)) choix = { cout: cout, n: n, S: S.slice(), rate: r[1] };
      if (!r[1]) break;
    }
    // Effet détaillé : la ressource la plus en retard d'abord (statistiques « pour information »).
    var info = parId(mesures(P, R, o)), donnes = {};
    function detail(pre, l) { var b = l.map(function (r) { var x = info[pre + r[0]]; return x ? [r, x.ref / 100 * (x.N + choix.n) - x.cnt - (donnes[pre + r[0]] || 0)] : null; }).filter(Boolean).sort(function (a, z) { return z[1] - a[1]; })[0]; if (!b) return null; donnes[pre + b[0][0]] = (donnes[pre + b[0][0]] || 0) + 1; return b[0]; }
    var types = (R.prerequis || {}).types || {};
    var specs = choix.S.map(function (s) {
      var e = EFFET[s.effet], nom = crans(s) === 2 ? e.nom.replace('1 cran', '2 crans').replace('1 tuile', '2 tuiles') : e.nom, d;
      if (s.effet === 'production') { d = detail('d:', RES); if (d) nom = 'production de ' + ({ megacredits: 'M€', energy: 'd’énergie', steel: 'd’acier' }[d[0]] || d[1].toLowerCase()); nom = nom.replace('de d’', 'd’'); }
      if (s.effet === 'ressources') { d = detail('i:', RES.concat([['pioche', 'Cartes']])); if (d) nom = d[0] === 'pioche' ? 'piocher des cartes' : 'gain de ' + ({ energy: 'd’énergie', steel: 'd’acier', megacredits: 'M€' }[d[0]] || d[1].toLowerCase()); nom = nom.replace('de d’', 'd’'); }
      var rq = s.req === 'max' ? 'maximum' : s.req ? (badgeReq(P, types) ? 'badges' : 'parametre') : '';
      return { couleur: s.couleur, type: { vert: 'green', bleu: 'blue', rouge: 'red' }[s.couleur], badges: s.badges.slice(), cout: COUT_TYPE[s.tranche], tranche: s.tranche, req: rq, reqNom: { maximum: 'Maximum', badges: 'Badges', parametre: 'Paramètre global ou NT' }[rq] || '', pv: s.pv, prod: s.effet === 'production', effet: nom, genre: s.effet, detail: d ? d[1] : '', touche: M.filter(function (x) { return vise.indexOf(x) >= 0 && val[x.id](carteType(s)); }).map(function (x) { return x.id; }) };
    });
    var ap = mesures(P.concat(choix.S.map(carteType)), R, o).filter(function (x) { return !x.ignoree; }), av = parId(M);
    return { n: specs.length, specs: specs, groupes: grouper(specs), corrige: ap.filter(function (x) { return x.verdict === 'ok' && av[x.id].verdict !== 'ok'; }), reste: ap.filter(function (x) { return x.verdict !== 'ok'; }), apres: ap, types: choix.S.map(carteType) };
  }
  function badgeReq(P, t) { var n = { b: 0, p: 0 }; P.forEach(function (c) { if (c.req === 'badges') n.b++; if (c.req === 'parametre') n.p++; }); return n.p * (t.badges || 0) > n.b * (t.parametre || 0); }
  var BNOM = {}; BADGES.forEach(function (b) { BNOM[b[0]] = b[1]; });
  // Une phrase par groupe de cartes semblables.
  function grouper(specs) {
    var G = {}, l = [];
    specs.forEach(function (s) { var k = [s.couleur, s.badges.join('+'), s.tranche, s.req, s.pv, s.genre].join('|'); if (!G[k]) { G[k] = { n: 0, spec: s, specs: [] }; l.push(G[k]); } G[k].n++; G[k].specs.push(s); });
    l.sort(function (a, b) { return b.n - a.n || a.spec.tranche - b.spec.tranche; });
    l.forEach(function (g) { g.texte = phrase(g); g.touche = g.spec.touche; });
    return l;
  }
  function phrase(g) {
    var s = g.spec, n = g.n, d = [], eff = s.effet;
    g.specs.forEach(function (x) { if (x.detail && d.indexOf(x.detail) < 0) d.push(x.detail); });
    if (d.length > 1) eff = (s.genre === 'production' ? 'une production' : 'un gain') + ' (' + d.join(', ') + ')';
    var b = s.badges.filter(function (t) { return t !== 'event'; }).map(function (t) { return BNOM[t]; });
    return pl(n, 'carte') + ' ' + { vert: 'verte', bleu: 'bleue', rouge: 'rouge' }[s.couleur] + (n > 1 ? 's' : '') + (b.length ? ' ' + b.join(' + ') : s.couleur === 'rouge' ? '' : ' sans badge') + ', ' + TRANCHES[s.tranche][2] + ', ' + eff + (s.pv && s.effet !== 'seulement des PV' ? ' + PV' : '') + (s.req ? ', prérequis ' + (s.req === 'maximum' ? 'maximum' : 'minimum') : '');
  }

  window.TMSerieConseils = { TOL: TOL, tolerance: tolerance, verdict: verdict, mesures: mesures, parId: parId, solutions: solutions, priorites: priorites, appliquer: appliquer, plan: plan, badgesDe: badgesDe, mixte: mixte, BADGES: BADGES, TRANCHES: TRANCHES };
})();
