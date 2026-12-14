// Point 158 (14 décembre) : bouton « 🔎 Relecture automatique » (barre d'Harmoniser).
// Relecture GRATUITE, sans IA : des règles locales relisent tous les textes de la carte (titre, description, textes
// d'action et d'effet, texte d'ambiance, prérequis) : orthographe courante (accents oubliés, mots doublés, espaces),
// vocabulaire officiel français, point final interdit, longueur du titre, formulation des effets (« Gagnez », pas
// « Gagner » ni « Gagne »). Chaque remarque propose sa correction : l'utilisateur décide (Corriger / Ignorer).
// Résultat dans une petite fenêtre qu'on peut fermer et déplacer.
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var NBSP = ' ';
  var TITRE_MAX = 24;   // au-delà, le titre est rétréci dans son bandeau

  // ---------- Règles ----------
  // Vocabulaire officiel (cartes et règles françaises en boîte, glossaire du projet).
  // Limites de mot qui comprennent les lettres accentuées (\b de JavaScript ne connaît que a-z).
  var L0 = '(?<![A-Za-zÀ-ÿ0-9])', L1 = '(?![A-Za-zÀ-ÿ0-9])';
  function mot(src, fl) { return new RegExp(L0 + src + L1, fl || 'g'); }
  var VOCAB = [
    [mot('m[ée]ga[- ]?cr[ée]dits?', 'gi'), 'M€', 'On écrit « M€ » sur les cartes'],
    [/(\d)\s*(?:MC|Mc|mc|M\$)(?![A-Za-zÀ-ÿ0-9])/g, '$1' + NBSP + 'M€', 'On écrit « M€ » sur les cartes'],
    [mot('VP'), 'PV', 'En français : « PV » (points de victoire)'],
    [mot('TR'), 'NT', 'En français : « NT » (niveau de terraformation)'],
    [mot('([ÉéEe])v[èe]nements?', 'g'), function (m, e) { return (/[ÉE]/.test(e) ? 'É' : 'é') + 'vé' + m.slice(3); }, 'Orthographe officielle : « Événement » (accent aigu)'],
    [mot('[ÉE]V[ÈE]NEMENTS?', 'g'), function (m) { return 'ÉVÉ' + m.slice(3); }, 'Orthographe officielle : « ÉVÉNEMENT » (accent aigu)'],
    [mot('verdures?', 'gi'), function (m) { return /s$/i.test(m) ? 'forêts' : 'forêt'; }, 'Terme officiel : « forêt »'],
    [mot('greener(?:y|ies)', 'gi'), 'forêt', 'Terme officiel : « forêt »'],
    [mot('flottants?', 'gi'), function (m) { return /s$/i.test(m) ? 'flotteurs' : 'flotteur'; }, 'Terme officiel : « flotteur »'],
    [mot('(badges?) b[âa]timents?', 'gi'), function (m, b) { return b + ' Construction'; }, 'Le BADGE s’appelle « Construction » (la ressource s’appelle « Bâtiment »)'],
    [mot('tags?', 'gi'), function (m) { return /s$/i.test(m) ? 'badges' : 'badge'; }, 'En français : « badge »'],
    [mot('cards?', 'gi'), function (m) { return /s$/i.test(m) ? 'cartes' : 'carte'; }, 'Mot anglais'],
    [mot('steel', 'gi'), 'acier', 'Mot anglais'], [mot('titanium', 'gi'), 'titane', 'Mot anglais'], [mot('heat', 'gi'), 'chaleur', 'Mot anglais'],
    [mot('energy', 'gi'), 'énergie', 'Mot anglais'], [mot('plants', 'gi'), 'plantes', 'Mot anglais']
  ];

  // Accents oubliés (mots du jeu).
  var ACCENTS = { energie: 'énergie', ocean: 'océan', oceans: 'océans', oxygene: 'oxygène', temperature: 'température', prerequis: 'prérequis',
    generation: 'génération', generations: 'générations', venus: 'Vénus', depensez: 'dépensez', reduisez: 'réduisez', reduction: 'réduction',
    elevez: 'élevez', deplacez: 'déplacez', defaussez: 'défaussez', revelez: 'révélez', recoltez: 'récoltez', foret: 'forêt', forets: 'forêts',
    cite: 'cité', cites: 'cités', batiment: 'bâtiment', batiments: 'bâtiments', ressource: null, megacredit: 'M€', a: null,
    evenement: 'événement', evenements: 'événements', jovien: null, terraformation: null, delegue: 'délégué', delegues: 'délégués', parametre: 'paramètre', parametres: 'paramètres' };
  // Formulation des effets : impératif en « vous », comme sur les cartes officielles.
  var IMPERATIF = { augmenter: 'Augmentez', gagner: 'Gagnez', piocher: 'Piochez', placer: 'Placez', retirer: 'Retirez', ajouter: 'Ajoutez',
    'dépenser': 'Dépensez', 'réduire': 'Réduisez', recevoir: 'Recevez', diminuer: 'Diminuez', prendre: 'Prenez', 'défausser': 'Défaussez',
    payer: 'Payez', utiliser: 'Utilisez', 'révéler': 'Révélez', doubler: 'Doublez', 'élever': 'Élevez', 'déplacer': 'Déplacez',
    augmente: 'Augmentez', gagne: 'Gagnez', pioche: 'Piochez', place: 'Placez', retire: 'Retirez', ajoute: 'Ajoutez', 'dépense': 'Dépensez',
    'réduis': 'Réduisez', 'reçois': 'Recevez', diminue: 'Diminuez', prends: 'Prenez', 'défausse': 'Défaussez', paie: 'Payez', utilise: 'Utilisez' };

  function memeCasse(modele, mot) {
    if (modele.length > 1 && modele === modele.toUpperCase()) return mot.toUpperCase();
    if (modele.charAt(0) === modele.charAt(0).toUpperCase() && modele.charAt(0) !== modele.charAt(0).toLowerCase()) return mot.charAt(0).toUpperCase() + mot.slice(1);
    return mot;
  }
  // Applique une règle « remplacer » ; renvoie le nouveau texte (ou le même).
  function remplacer(t, re, rep) {
    re.lastIndex = 0;
    return t.replace(re, function () {
      var m = arguments[0], r = typeof rep === 'function' ? rep.apply(null, arguments) : m.replace(new RegExp(re.source, re.flags.replace('g', '')), rep);
      return /\$/.test(String(rep)) ? r : memeCasse(m, r);
    });
  }

  // Remarques pour un texte : [{ msg, apres }] (apres = texte corrigé ; null = simple avertissement).
  function relire(t, zone) {
    var out = [], cur = t;
    // fn = la correction, rejouée sur le texte du moment quand on clique « Corriger ».
    function regle(msg, fn) { var nouveau = fn(cur); if (nouveau !== cur) { out.push({ msg: msg, avant: cur, apres: nouveau, fn: fn }); cur = nouveau; } }
    // Espaces : doubles, avant une virgule ou un point ; espace insécable avant « : ; ! ? » (typographie française).
    regle('Espaces en trop', function (x) { return x.replace(/[ \t]{2,}/g, ' ').replace(/ +([,.])/g, '$1').replace(/^ +| +$/gm, ''); });
    regle('Il faut une espace avant « : ; ! ? »', function (x) { return x.replace(/([^\s (])([:;!?])(?=\s|$)/g, '$1' + NBSP + '$2'); });
    // Apostrophe oubliée : « d energie » → « d’énergie ».
    regle('Apostrophe oubliée', function (x) { return x.replace(/(^|[^A-Za-zÀ-ÿ])([dDlLjJ]|[qQ]u) (?=[aeiouyéèêàâîôûhAEIOUYÉÈÊÀÂÎÔÛ])/g, '$1$2’'); });
    // Mots doublés.
    regle('Mot répété deux fois', function (x) { return x.replace(/(?<![A-Za-zÀ-ÿ0-9])([A-Za-zÀ-ÿ]+)\s+\1(?![A-Za-zÀ-ÿ0-9])/gi, '$1'); });
    // Accents oubliés.
    regle('Accent oublié', function (x) { return x.replace(/[A-Za-zÀ-ÿ]+/g, function (w) { var k = w.toLowerCase(), r = ACCENTS[k]; return r ? (r === 'M€' ? r : r === 'Vénus' ? (w === w.toUpperCase() && w.length > 1 ? 'VÉNUS' : 'Vénus') : memeCasse(w, r)) : w; }); });
    // Vocabulaire officiel.
    VOCAB.forEach(function (v) { regle(v[2], function (x) { return remplacer(x, v[0], v[1]); }); });
    // Formulation des effets (description, actions et effets, prérequis).
    if (zone !== 'Titre' && zone !== 'Texte d’ambiance') {
      regle('Formulation des cartes officielles : impératif en « vous » (« Gagnez », « Piochez »…)', function (x) { return x.replace(/(^|[.!?:]\s*|\(\s*|\n)([A-Za-zÀ-ÿ]+)/g, function (m, pre, w) {
        var r = IMPERATIF[w.toLowerCase()]; if (!r) return m;
        return pre + (w === w.toUpperCase() && w.length > 1 ? r.toUpperCase() : /^[a-zà-ÿ]/.test(w) && pre && !/^\s*$/.test(pre) && !/[.!?(\n]/.test(pre) ? r.toLowerCase() : r);
      }); });
      // Formes en « tu » au milieu d'une phrase (« … et augmente » → « … et augmentez »).
      regle('Formulation des cartes officielles : impératif en « vous » (« Gagnez », « Piochez »…)', function (x) { return x.replace(/((?:^|[^A-Za-zÀ-ÿ])(?:et|puis|ou),?\s+)([a-zà-ÿ]+)(?![A-Za-zÀ-ÿ])/g, function (m, pre, w) {
        var r = IMPERATIF[w]; return r && !/(er|re|ir)$/.test(w) ? pre + r.toLowerCase() : m; }); });
      regle('Les cartes vouvoient : « votre », « vos »', function (x) { return x.replace(mot('(ta|ton|tes)', 'gi'), function (m) { var r = /^tes$/i.test(m) ? 'vos' : 'votre'; return memeCasse(m, r); }); });
      regle('Une phrase commence par une majuscule', function (x) { return x.replace(/^(\(?\s*)([a-zà-ÿ])/, function (m, a, b) { return a + b.toUpperCase(); }); });
    }
    // Point final interdit (règle de Julien), aussi devant une parenthèse fermante.
    regle('Pas de point final', function (x) { return x.replace(/([^.])\.(\)?)\s*$/, '$1$2'); });
    if (zone === 'Titre') {
      var n = cur.replace(/\s+/g, ' ').trim().length;
      if (n > TITRE_MAX) out.push({ msg: 'Titre long (' + n + ' caractères) : il sera rétréci dans le bandeau. Vise ' + TITRE_MAX + ' caractères au plus.', avant: cur, apres: null });
    }
    return out;
  }

  // ---------- Textes de la carte ----------
  var ZONES = { title: 'Titre', description: 'Description', effect: 'Texte d’action / d’effet', effect2: 'Texte d’action / d’effet', flavor: 'Texte d’ambiance', req: 'Prérequis' };
  function textes() {
    var out = [];
    if (typeof aLayers === 'undefined') return out;
    var divs = document.getElementsByClassName('divRec');
    for (var i = 0; i < divs.length; i++) {
      var id = divs[i].id, l = aLayers[id];
      if (!l || l.type !== 'text') continue;
      var d = String(l.data || '');
      if (!d.trim() || d === 'FAN MADE' || /^(P R E L|C O R P|E F F E|F A N)/.test(d)) continue;
      var g = l.role || (typeof guessRole === 'function' ? guessRole(l) : null);
      if (g === 'cost' || g === 'fanmade') continue;
      if (window.TMErgo && TMErgo.isTitle && TMErgo.isTitle(l)) g = 'title';
      if (g && typeof knownTexts === 'function') {
        var k = { title: 'card_name', description: 'description', flavor: 'flavor', effect: 'effect_action' }[g];
        if (k && knownTexts(k).indexOf(d.trim()) >= 0) continue;   // texte par défaut du modèle
      }
      if (/^\d+$/.test(d.trim())) continue;   // chiffres seuls (coût, quantités)
      out.push({ id: id, zone: ZONES[g] || 'Texte', texte: d });
    }
    return out;
  }
  function analyser() {
    var res = [];
    textes().forEach(function (t) {
      relire(t.texte, t.zone).forEach(function (r) { res.push({ id: t.id, zone: t.zone, msg: r.msg, avant: r.avant, apres: r.apres, texte: t.texte }); });
    });
    return res;
  }
  // Correction d'une remarque : on refait toute la relecture du texte jusqu'à cette règle (les règles s'enchaînent).
  function corriger(r) {
    var l = aLayers[r.id]; if (!l || r.apres === null) return false;
    // Le texte a changé depuis : on applique seulement si le morceau « avant » est toujours le texte du calque.
    if (String(l.data) !== r.avant) return false;
    var E = window.TMErgo, g = l.role || (typeof guessRole === 'function' ? guessRole(l) : null);
    if (E && E.isTitle && E.isTitle(l) && E.applyTitle) { E.applyTitle(r.apres); return true; }
    if (g === 'flavor' && E && E.applyFlavor) { E.applyFlavor(r.apres); return true; }
    l.data = r.apres;
    try { drawProject(); saveToHistory(); } catch (e) {}
    return true;
  }

  // ---------- Fenêtre ----------
  var liste = [], ignores = {};
  function cle(r) { return r.id + '|' + r.msg + '|' + r.avant; }
  function fenetre() {
    var w = $('relecture-win'); if (w) return w;
    w = document.createElement('div'); w.id = 'relecture-win';
    w.innerHTML = '<div class="rl-tete"><span>🔎 Relecture automatique</span><span><button type="button" id="rl-relancer" title="Relire à nouveau">↻</button><button type="button" id="rl-fermer" title="Fermer">✕</button></span></div><div class="rl-corps" id="rl-corps"></div>';
    w.style.left = Math.max(10, window.innerWidth - 470) + 'px'; w.style.top = '90px';
    document.body.appendChild(w);
    w.addEventListener('mousedown', function (e) { e.stopPropagation(); });
    w.addEventListener('keydown', function (e) { e.stopPropagation(); });
    $('rl-fermer').onclick = fermer;
    $('rl-relancer').onclick = function () { ignores = {}; lancer(); };
    // Déplacer la fenêtre en tirant sa barre de titre.
    var tete = w.querySelector('.rl-tete');
    tete.addEventListener('mousedown', function (e) {
      if (e.target.tagName === 'BUTTON') return;
      var x0 = e.clientX - w.offsetLeft, y0 = e.clientY - w.offsetTop;
      function bouge(ev) { w.style.left = Math.max(0, Math.min(window.innerWidth - 60, ev.clientX - x0)) + 'px'; w.style.top = Math.max(0, Math.min(window.innerHeight - 30, ev.clientY - y0)) + 'px'; }
      function fin() { document.removeEventListener('mousemove', bouge); document.removeEventListener('mouseup', fin); }
      document.addEventListener('mousemove', bouge); document.addEventListener('mouseup', fin); e.preventDefault();
    });
    return w;
  }
  function fermer() { var w = $('relecture-win'); if (w) w.remove(); }
  function montrer() {
    var w = fenetre(), corps = $('rl-corps');
    var vis = liste.filter(function (r) { return !ignores[cle(r)]; });
    if (!vis.length) { corps.innerHTML = '<div class="rl-rien">✓ Rien à signaler : les textes de la carte suivent les règles de relecture.</div>'; return w; }
    var nb = vis.filter(function (r) { return r.apres !== null; }).length;
    corps.innerHTML = (nb > 1 ? '<div class="rl-act" style="margin-bottom:8px"><button type="button" class="ok" id="rl-tout">✓ Tout corriger (' + nb + ')</button></div>' : '') +
      vis.map(function (r, i) {
        return '<div class="rl-item"><div class="rl-zone">' + esc(r.zone) + '</div><div>' + esc(r.msg) + '</div>' +
          (r.apres !== null ? '<div><span class="rl-avant">' + esc(r.avant) + '</span><br><span class="rl-apres">' + esc(r.apres) + '</span></div>' : '<div>« ' + esc(r.avant) + ' »</div>') +
          '<div class="rl-act">' + (r.apres !== null ? '<button type="button" class="ok" data-rl-ok="' + i + '">Corriger</button>' : '') + '<button type="button" data-rl-non="' + i + '">' + (r.apres !== null ? 'Ignorer' : 'OK, vu') + '</button></div></div>';
      }).join('');
    corps.querySelectorAll('[data-rl-ok]').forEach(function (b) { b.onclick = function () { var r = vis[+b.getAttribute('data-rl-ok')]; if (!corriger(r)) ignores[cle(r)] = 1; lancer(); }; });
    corps.querySelectorAll('[data-rl-non]').forEach(function (b) { b.onclick = function () { ignores[cle(vis[+b.getAttribute('data-rl-non')])] = 1; montrer(); }; });
    var tout = $('rl-tout');
    if (tout) tout.onclick = function () {
      // Une correction à la fois, en relisant après chacune (les règles s'enchaînent sur le même texte).
      for (var n = 0; n < 60; n++) {
        var r = analyser().filter(function (x) { return x.apres !== null && !ignores[cle(x)]; })[0];
        if (!r) break;
        if (!corriger(r)) ignores[cle(r)] = 1;
      }
      lancer();
    };
    return w;
  }
  function lancer() { liste = analyser(); return montrer(); }

  window.TMRelecture = { lancer: lancer, fermer: fermer, relire: relire, analyser: analyser, corriger: corriger };
})();
