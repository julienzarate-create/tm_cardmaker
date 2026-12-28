"use strict";
// ============================================================
// FICHE SIMPLIFIÉE D'UNE CARTE OFFICIELLE (point 649, 28 décembre 2026)
// ============================================================
// Quand ni ensonc.com ni hadronikle n'ont la carte, la fenêtre de js/cartes-proches.js montre cette fiche : bandeau de la couleur de la carte
// (coût, titre, badges), effet en icônes du site, texte. Ce n'est pas une carte redessinée, seulement un repli.
// - TMFiche.html(c, profil) : la fiche d'une carte de TM_OFFICIAL_CARDS ; profil = { élément: quantité } (profilOfficiel de cartes-proches.js).
// - TMFiche.recherche(c) : adresse de la recherche d'images du nom de la carte.
(function () {
  // Cartes absentes des deux sites (puis celles de hadronikle, si leur image ne répond pas) : effet écrit à la main. e : icônes, un mot par élément (voir icone()) ; q : prérequis ; t : texte ; pv : points.
  var FICHES = {
    'Shipment to Earth': { e: '- resources/plant ×3 resources/steel ×3 | 3 resources/TR | + mc:2 / tags/earth', t: 'Perdez 3 plantes et 3 aciers. Augmentez votre NT de 3. Gagnez 2 M€ par badge Terre.' },
    'Floyd Continuum': { e: 'misc/arrow mc:3 / globalparameters/temperature globalparameters/oxygen tiles/ocean', t: 'Action : gagnez 3 M€ par paramètre de terraformation terminé.' },
    'New Holland': { q: '4 tiles/city', e: 'prod:mc:3', t: 'Nécessite 4 tuiles Cité SUR MARS. Augmentez votre production de M€ de 3.' },
    'PolderTECH Dutch': { e: 'mc:35 | tiles/ocean : resources/power | tiles/greenery : resources/plant | tiles/ocean tiles/greenery', t: 'Vous commencez avec 35 M€. Effet : lorsque vous placez une tuile Océan, gagnez 1 énergie. Effet : lorsque vous placez une Forêt, gagnez 1 plante. Pour votre première action, placez une tuile Océan et une tuile Forêt adjacentes, SANS TENIR COMPTE DES RÈGLES DE PLACEMENT DES FORÊTS.' },
    'Public Plans': { e: '+ mc:1 / resources/card', pv: 1, t: 'Révélez autant de cartes de votre main que vous voulez (les autres joueurs peuvent les regarder). Gagnez 1 M€ par carte révélée.' },
    'Boom Town': { e: 'tiles/city | 2 prod:resources/titanium | resources/titanium : - mc:1', t: 'Placez une tuile Cité sur une case AVEC UN BONUS DE PLACEMENT ACIER OU TITANE. Augmentez votre production de titane de 2. Effet : votre titane vaut 1 M€ de moins.' },
    'Sterling Vents': { e: '- 2 prod:resources/heat | + 2 prod:resources/power', pv: 1, t: 'Diminuez votre production de chaleur de 2. Augmentez votre production d’énergie de 2.' },
    'Septem Tribus': { e: 'mc:36 | misc/arrow mc:2 / misc/delegate', t: 'Vous commencez avec 36 M€. Action : gagnez 2 M€ par parti où vous avez au moins 1 délégué. Lorsque vous réalisez une action, le badge Joker compte comme le badge de votre choix.' }
  };
  var COULEURS = { P: ['vert', 'Carte verte'], A: ['bleu', 'Carte bleue'], E: ['rouge', 'Événement'], R: ['prelude', 'Prélude'], C: ['corpo', 'Corporation'] };
  var RES = { megacredits: 'mc', steel: 'resources/steel', titanium: 'resources/titanium', plants: 'resources/plant', energy: 'resources/power', heat: 'resources/heat', card: 'resources/card', tr: 'resources/TR',
    ocean: 'tiles/ocean', greenery: 'tiles/greenery', city: 'tiles/city', colony: 'tiles/colony', temperature: 'globalparameters/temperature', oxygen: 'globalparameters/oxygen', venus: 'globalparameters/venus' };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function image(cle) { return Catalogue.numero(cle) < 0 ? '' : '<img src="' + cle + '.png" alt="' + esc(Catalogue.fiche(cle).fr || '') + '"' + (/^tags\//.test(cle) ? ' class="rond"' : '') + '>'; }
  // « mc:3 » = pièce M€, « prod:… » = boîte de production, « × 3 », « 3 », « - », « / », « : »… = texte, le reste = une image du site.
  function icone(m) {
    if (m.indexOf('prod:') === 0) return '<span class="fo-prod">' + icone(m.slice(5)) + '</span>';
    if (m.indexOf('mc:') === 0) return '<span class="fo-mc">' + esc(m.slice(3)) + '</span>';
    return m.indexOf('/') > 0 ? image(m) : '<b' + (m.charAt(0) === '×' ? ' class="fois"' : '') + '>' + esc(m === '-' ? '−' : m) + '</b>';
  }
  function icones(e) { return e.split(' | ').map(function (g) { return '<span class="fo-g">' + g.split(' ').map(icone).join('') + '</span>'; }).join(''); }
  // Toute autre carte (image du site introuvable) : icônes d'après ce que la base sait d'elle.
  function lireProfil(c, p) {
    var l = c.k === 'C' && c.c ? ['mc:' + c.c] : [];
    Object.keys(p).forEach(function (k) {
      if (p[k] == null && (c.x || []).indexOf(k + '_neg') >= 0) { l.push('- ' + element(k, null)); return; }
      if (k.indexOf('b:') === 0) { var d = k.split(':'), g = element(d[1], p[k]); if (g) l.push(g + ' / tags/' + d[2]); return; }
      var x = element(k.replace(/^a:/, ''), p[k]); if (x) l.push((k.indexOf('a:') === 0 ? 'misc/arrow ' : '') + x);
    });
    return l.join(' | ');
  }
  function element(k, n) {
    var prod = k.indexOf('prod_') === 0, r = RES[prod ? k.slice(5) : k] || (/^res_/.test(k) && Catalogue.numero('resources/' + k.slice(4)) >= 0 ? 'resources/' + k.slice(4) : ''), a = Math.abs(n || 1);
    if (!r) return ''; var devant = n < 0 ? '- ' : '';
    if (r === 'mc') return devant + (prod ? 'prod:' : '') + 'mc:' + (n ? a : '');
    return devant + (a > 1 ? a + ' ' : '') + (prod ? 'prod:' : '') + r;
  }
  function badges(c) { return (c.x || []).filter(function (x) { return /^tag_/.test(x); }).map(function (x) { return 'tags/' + x.slice(4); }).filter(function (k) { return Catalogue.numero(k) >= 0; }); }
  function html(c, profil) {
    var f = FICHES[c.n] || {}, k = COULEURS[c.k] || COULEURS.P, b = badges(c), e = f.e || lireProfil(c, profil || {}), prix = c.k !== 'R' && c.k !== 'C' && c.c != null;
    return '<div class="fo"><div class="fo-tete ' + k[0] + '">' + (prix ? '<span class="fo-mc">' + c.c + '</span>' : '') + '<strong>' + esc(c.f || c.n) + '</strong><span class="fo-badges">' + (c.k === 'E' ? ['tags/event'] : []).concat(b).map(image).join('') + '</span></div>' +
      '<div class="fo-corps">' + (f.q ? '<div class="fo-req">' + icones(f.q) + '</div>' : '') + (e || f.pv ? '<div class="fo-ico">' + icones(e) + (f.pv ? '<span class="fo-g"><span class="fo-pv">' + f.pv + '</span></span>' : '') + '</div>' : '') +
      (f.t || c.d ? '<p>' + esc(f.t || c.d) + '</p>' : '') + '<small>' + esc([c.m, k[1]].concat(b.map(function (x) { return Catalogue.fiche(x).fr; })).join(' · ')) + '</small></div></div>';
  }
  window.TMFiche = { html: html, recherche: function (c) { return 'https://www.google.com/search?udm=2&q=' + encodeURIComponent('"Terraforming Mars" "' + c.n + '" card'); }, connue: function (c) { return !!FICHES[c.n]; } };
})();
