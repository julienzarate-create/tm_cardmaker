// Point 163 (14 décembre) : section « 🔣 Iconographie » dans l'« Avis Claude » ET l'« Avis ChatGPT ».
// Point 251 (16 décembre, Julien) : la section ne sert PLUS à juger ni à remplacer l'iconographie déjà posée. Elle ne propose
// une icône QUE pour une phrase de la carte qui n'a aucune iconographie (ex. « Vos plantes ne peuvent pas être retirées »,
// « On ne peut pas retirer vos animaux de cette carte »). Jamais en remplacement d'une icône déjà présente (Titanogenèse :
// la boîte de production existe déjà, donc rien). L'icône proposée est UNIQUE, d'un seul tenant (« one shot »), elle contient
// tout le sens de la phrase et respecte la charte visuelle du jeu officiel.
// Rien à proposer : la section est masquée (anciens avis compris, s'ils ne proposaient pas d'icône à créer).
// Bouton « 🖌️ Proposer une icône » : l'icône est dessinée par OpenAI (PNG à fond transparent, même clé, même prix qu'une
// illustration, affiché sur le bouton). « 🔄 Autre icône » la redessine ; « 📌 Poser sur la carte » l'ajoute en calque image
// déplaçable (rien n'est remplacé, Ctrl+Z pour annuler).
// Point 273 (16 décembre) : quand l'avis ne propose rien, la section reste visible avec « 🔣 Forcer une iconographie » :
// ChatGPT (même clé OpenAI) propose quand même UNE icône d'après l'action de la carte, très fidèle à la charte du jeu
// (comme si elle avait existé dans la boîte de base, jamais un dessin au hasard), puis elle se dessine comme les autres.
// Point 309 (18 décembre) : ChatGPT NE DESSINE PLUS. Il reçoit la liste des éléments du site (le catalogue) et renvoie une
// « recette » : quels éléments, dans quel ordre, combien, quelle taille relative, lesquels se posent par-dessus le précédent
// (croix rouge…). Le site assemble l'aperçu avec ses vrais éléments, puis « Poser sur la carte » ajoute ces éléments comme
// des calques ordinaires (un groupe que l'on peut déplacer ou modifier). Si aucun élément ne convient : pas d'icône, et
// ChatGPT dit quel élément manque au site (jamais de dessin généré en dernier recours).
// Point 568 : combinaisons d'éléments (superposition) cherchées deux fois avant de dire qu'il manque un élément au site.
// Fichier fermé : n'expose que TMIcone. Aucune nouvelle clé d'élément.
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function IMG() { return window.TMAssist && TMAssist.img; }
  var VERDICTS = ['cohérente', 'à améliorer', 'rien à dire'];

  // Point 251 : "texte" = la phrase de la carte qui n'a aucune icône (ajouté ; les anciens avis sans ce champ restent lisibles).
  function schema() {
    var s = { type: 'string' };
    return { type: 'object', additionalProperties: false, required: ['verdict', 'texte', 'avis', 'proposition', 'icone', 'dessin'],
      properties: { verdict: { type: 'string', enum: VERDICTS }, texte: s, avis: s, proposition: s, icone: s, dessin: s } };
  }
  function consigne() {
    return [
      'ICONOGRAPHIE ("iconography") : son SEUL rôle est de proposer une icône pour une phrase de la carte qui n’a AUCUNE iconographie.',
      'Lis le texte de description (la phrase entre parenthèses dans la zone grise) et regarde les icônes posées sur la carte. Cherche une phrase d’effet que AUCUNE icône de la carte ne représente, souvent un effet unique qui n’existe pas en icône dans le jeu (ex. « Vos plantes ne peuvent pas être retirées », « On ne peut pas retirer vos animaux de cette carte »).',
      'INTERDIT : proposer de remplacer, redessiner ou améliorer une icône déjà posée sur la carte. Si chaque phrase a déjà son iconographie (boîte de production, ressources, badges, flèches…), même simple, tu ne proposes RIEN.',
      'S’il n’y a rien à proposer : "verdict" = « rien à dire » et TOUS les autres champs vides.',
      'Sinon : "verdict" = « à améliorer » ;',
      '"iconography.texte" : la phrase exacte de la carte qui n’a pas d’icône ;',
      '"iconography.avis" : une puce très courte (3 à 12 mots) qui dit pourquoi une icône aiderait ; vide si évident ;',
      '"iconography.proposition" : où poser l’icône sur la carte, en quelques mots (ex. « devant la phrase, dans la zone grise ») ;',
      '"iconography.icone" : l’icône UNIQUE proposée, d’un seul tenant, qui contient TOUT le sens de la phrase, décrite en quelques mots en français. Réutilise les symboles officiels du jeu quand ils existent (ressource plante, animal, acier, titane, énergie, chaleur, M€, badges, flèches…) et combine-les en UNE seule icône (ex. « une ressource plante protégée par un bouclier ») ;',
      '"iconography.dessin" : la même icône EN ANGLAIS : les symboles officiels du jeu à combiner et comment (ex. "a green plant resource token with a small black shield in front of it"). Elle sera ASSEMBLÉE avec les vrais éléments du site (ressources, tuiles, badges, flèche, « / », croix rouge, bouclier…), jamais dessinée : ne propose que des symboles qui existent dans le jeu.'
    ].join('\n');
  }
  function nettoyer(x) {
    x = x && typeof x === 'object' ? x : {};
    return { verdict: VERDICTS.indexOf(x.verdict) >= 0 ? x.verdict : '', texte: String(x.texte || ''), avis: String(x.avis || ''), proposition: String(x.proposition || ''),
      icone: String(x.icone || ''), dessin: String(x.dessin || '') };
  }

  // ---------- Icônes composées avec les éléments du site (une par proposition, gardées le temps de la session) ----------
  var ITEMS = [];
  function itemFor(ic, qui) {
    var k = qui + '|' + ic.icone + '|' + ic.dessin + '|' + ic.proposition;
    for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].k === k) return i;
    ITEMS.push({ k: k, ic: ic, busy: false, recette: null, err: null, posee: false });
    return ITEMS.length - 1;
  }
  function zoneHtml(i) {
    var it = ITEMS[i], h = '', r = it.recette;
    if (r && r.elements.length) h += '<canvas class="ic-img atl-damier" width="360" height="150" data-ic-vue="' + i + '" title="Aperçu assemblé avec les éléments du site"></canvas>' +
      '<div class="eq-muted">' + esc(r.elements.map(function (e) { return (e.dessus ? 'par-dessus : ' : '') + nomDe(e.cle) + (e.nombre > 1 ? ' ×' + e.nombre : ''); }).join(' · ')) + '</div>';
    if (r && !r.elements.length) h += '<div class="ic-err">Aucun élément du site ne convient pour cette icône' + (r.manque ? ' : il manque « ' + esc(r.manque) + ' » (élément à ajouter au site)' : '') + '.</div>';
    if (it.busy) h += '<div class="eq-muted">ChatGPT compose l’icône avec les éléments du site…</div>';
    if (it.err) h += '<div class="ic-err">⚠️ ' + esc(it.err) + '</div>';
    if (it.posee) h += '<div class="eq-muted">✓ Éléments posés sur la carte (groupe sélectionné) : déplace-les ou modifie-les comme les autres calques (Ctrl+Z pour annuler).</div>';
    h += '<div class="ic-act">';
    if (!r) h += '<button class="btn btn-g" type="button" data-ic-go="' + i + '"' + (it.busy ? ' disabled' : '') + ' title="ChatGPT compose l’icône avec les vrais éléments du site (aucun dessin)">🧩 Composer l’icône' + prix() + '</button>';
    else {
      if (r.elements.length) h += '<button class="btn btn-g" type="button" data-ic-pose="' + i + '"' + (it.busy ? ' disabled' : '') + '>📌 Poser sur la carte</button>';
      h += '<button class="btn btn-g" type="button" data-ic-go="' + i + '"' + (it.busy ? ' disabled' : '') + '>🔄 Autre composition' + prix() + '</button>';
    }
    return h + '</div>';
  }
  // ---------- Catalogue envoyé à ChatGPT (clé = « dossier/image », nom français) ----------
  var RUBRIQUES = { resources: 1, tiles: 1, tags: 1, misc: 1, globalparameters: 1, parties: 1 };
  function elementsSite() {
    var bl = window.blockList || [], out = [];
    bl.forEach(function (b) {
      var cube = b && b.putUnder === 'custom_assets' && /^cube_/.test(b.src);   // point 568 : un cube posé sur une tuile
      if (!b || !(RUBRIQUES[b.putUnder] || cube) || b.hidden || b.noMenu) return;
      var nom = b.fr || b.text || b.src; if (b.putUnder === 'tags') nom = 'badge ' + nom; if (b.src === 'cube_argent') nom += ', le cube en fil de fer';
      out.push({ cle: b.putUnder + '/' + b.src, nom: nom });
    });
    return out;
  }
  function nomDe(cle) { var e = elementsSite().filter(function (x) { return x.cle === cle; })[0]; return e ? e.nom : cle; }
  function idxDe(cle) { var p = String(cle || '').split('/'), bl = window.blockList || []; for (var i = 0; i < bl.length; i++) if (bl[i].putUnder === p[0] && bl[i].src === p[1]) return i; return -1; }
  function schemaRecette() {
    var cles = elementsSite().map(function (e) { return e.cle; });
    return { type: 'object', additionalProperties: false, required: ['possible', 'manque', 'elements'], properties: {
      possible: { type: 'boolean' }, manque: { type: 'string' },
      elements: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['cle', 'nombre', 'dessus', 'taille'], properties: {
        cle: { type: 'string', enum: cles }, nombre: { type: 'integer' }, dessus: { type: 'boolean' }, taille: { type: 'number' } } } } } };
  }
  function consigneRecette() {
    return ['Tu es le graphiste officiel d’un jeu de société de terraformation de Mars. Tu NE DESSINES PAS : tu composes une icône UNIQUEMENT avec les éléments du site listés ci-dessous (clé = nom).',
      'Renvoie une RECETTE : "elements" = les éléments dans l’ordre de lecture (de gauche à droite), 1 à 6 éléments.',
      '"nombre" = combien de fois l’élément (1 à 5 ; pour le M€, le montant écrit dessus) ; "taille" = taille relative (1 = une ressource standard, 0,6 = petit, 1,3 = grand) ;',
      '"dessus" = true si l’élément se pose PAR-DESSUS le précédent, centré sur lui (ex. misc/red_cross sur une ressource = « retirée », « interdite », « ne peut pas » ; misc/shield devant une ressource = « protégée »).',
      'Règles de lecture du jeu : misc/arrow = action (on paie à gauche, on gagne à droite) ; misc/colon = effet déclenché ; misc/bar = « par » (/) ; un cadre rouge = adversaire.',
      'COMBINE avant de renoncer (point 568). Presque tout effet du jeu se dit avec des éléments existants. Essaie, dans cet ordre : 1) l’élément seul ; 2) deux ou trois éléments côte à côte, avec flèche, « / » ou deux-points ; 3) un petit élément PAR-DESSUS un grand (cube, croix, bouclier, badge, M€, chiffre) ; 4) l’idée voisine la plus proche que les joueurs comprendraient.',
      'EXEMPLES de superposition : « n’importe quelle colonie », « une de vos colonies » = tiles/colony puis custom_assets/cube_argent (cube transparent, taille 0,45) "dessus" ; « une tuile qui vous appartient » = la tuile puis custom_assets/cube_argent "dessus" ; « n’importe quelle tuile » = tiles/any_tile ; « ne peut pas être retiré », « protégé » = la ressource puis misc/shield (taille 0,6) "dessus" ; « interdit », « sans » = l’élément puis misc/red_cross "dessus" ; « volez 3 M€ » = misc/megacredit (nombre 3) précédé ou suivi de misc/arrow ; « une fois par génération » = l’élément précédé de misc/arrow ; « pour chaque X » = le gain, misc/bar, puis X.',
      'Fais simple et lisible en petit, dans le style des cartes officielles. Une composition imparfaite mais compréhensible vaut mieux que rien. Seulement si AUCUNE composition avec ces éléments ne rend le sens, même de loin : "possible" = false, "elements" = [] et',
      '"manque" = l’élément qu’il faudrait ajouter au site, en quelques mots en français. Sinon "manque" = "".',
      'ÉLÉMENTS DU SITE : ' + elementsSite().map(function (e) { return e.cle + ' (' + e.nom + ')'; }).join(', ')].join('\n');
  }
  function nettoyerRecette(o) {
    o = o && typeof o === 'object' ? o : {};
    var els = (Array.isArray(o.elements) ? o.elements : []).filter(function (e) { return e && idxDe(e.cle) >= 0; }).slice(0, 6).map(function (e, k) {
      return { cle: String(e.cle), nombre: Math.max(1, Math.min(5, Math.round(Number(e.nombre) || 1))), dessus: !!e.dessus && k > 0, taille: Math.max(0.4, Math.min(1.6, Number(e.taille) || 1)) };
    });
    if (o.possible === false) els = [];
    return { elements: els, manque: String(o.manque || '') };
  }
  function appelGPT(sys, user, nom, sch) { return TMAvisGPT.appelerJson(sys, user, sch, nom, 'icones'); }
  // Point 568 : « il manque un élément » n'est cru qu'à la deuxième fois : ChatGPT est relancé une fois avec sa propre réponse.
  function recette(sys, user, nom, sch) {
    return appelGPT(sys, user, nom, sch).then(function (o) {
      if (nettoyerRecette(o).elements.length) return o;
      return appelGPT(sys, user + '\n\nTu as d’abord répondu qu’aucun élément ne convient' + (o && o.manque ? ' (il manquerait « ' + o.manque + ' »)' : '') + '. Cherche encore : décompose cet élément manquant en deux ou trois éléments de la liste, dont un PAR-DESSUS l’autre ("dessus" = true, "taille" réduite), ou prends l’idée la plus proche. Ne renvoie "possible" = false que si c’est vraiment impossible.', nom, sch)
        .then(function (o2) { return nettoyerRecette(o2).elements.length ? o2 : o; }, function () { return o; });
    });
  }
  function prix() { return TMCost.indice('icones', 1, null, 'gpt'); }
  function cleOai(it, qui) {
    var a = IMG(), key = a && a.keyOai();
    if (!key) { var m = 'Ajoute ta clé API OpenAI dans ⚙️ Paramètres → Clés API (la même que pour les illustrations).'; if (it) { it.err = m; } else FERR[qui] = m; if (a) a.openKeys(); return null; }
    return key;
  }
  // « Composer l'icône » : ChatGPT renvoie la recette pour l'idée d'icône de l'avis.
  function composer(i) {
    var it = ITEMS[i]; if (!it || it.busy) return;
    if (!cleOai(it)) { majZones(i); return; }
    it.busy = true; it.err = null; it.posee = false; majZones(i);
    var user = 'Carte :\n' + (carteSig() || '(carte en cours)') + '\n\nPhrase à illustrer : ' + (it.ic.texte || '') + '\nIdée d’icône : ' + (it.ic.icone || '') + (it.ic.dessin ? ' (' + it.ic.dessin + ')' : '');
    recette(consigneRecette(), user, 'recette_icone', schemaRecette())
      .then(function (o) { it.recette = nettoyerRecette(o); sauver(it.k.split('|')[0]); }, function (e) { it.err = 'Composition impossible : ' + ((e && e.message) || String(e)) + '.'; })
      .then(function () { it.busy = false; majZones(i); });
  }
  // ---------- Aperçu : les vrais éléments du site assemblés selon la recette ----------
  function imgDe(cle, apres) {
    var n = idxDe(cle), b = n >= 0 ? window.blockList[n] : null; if (!b) return null;
    if (b.obj && b.obj.complete && b.obj.naturalWidth) return b.obj;
    if (!b._icVue) { b._icVue = new Image(); b._icVue.onload = apres; b._icVue.src = b.putUnder + '/' + b.src + '.png'; }
    return b._icVue.complete && b._icVue.naturalWidth ? b._icVue : null;
  }
  function dessinerVue(cv, r) {
    if (!cv || !r) return;
    var x = cv.getContext('2d'), H = 92, gap = 14, rects = [], cur = 0, manque = false;
    function redo() { dessinerVue(cv, r); }
    r.elements.forEach(function (e) {
      var im = imgDe(e.cle, redo); if (!im) { manque = true; return; }
      var n = idxDe(e.cle), b = window.blockList[n], ratio = typeof ratioImg === 'function' ? ratioImg(b, im) : im.naturalWidth / im.naturalHeight;
      var h = H * e.taille * (b.putUnder === 'tags' ? 0.85 : 1), w = h * ratio, rep = e.cle === 'misc/megacredit' ? 1 : e.nombre;
      if (e.dessus && rects.length) {
        var p = rects[rects.length - 1], hh = Math.min(H * e.taille, p.h), ww = hh * ratio;
        rects.push({ im: im, b: b, x: p.x + (p.w - ww) / 2, y: p.y + (p.h - hh) / 2, w: ww, h: hh, e: e, dessus: true });
        return;
      }
      for (var k = 0; k < rep; k++) { if (rects.length) cur += gap; rects.push({ im: im, b: b, x: cur, y: -h / 2, w: w, h: h, e: e }); cur += w; }
    });
    x.clearRect(0, 0, cv.width, cv.height);
    if (!rects.length) return;
    var x0 = Math.min.apply(null, rects.map(function (q) { return q.x; })), x1 = Math.max.apply(null, rects.map(function (q) { return q.x + q.w; }));
    var y0 = Math.min.apply(null, rects.map(function (q) { return q.y; })), y1 = Math.max.apply(null, rects.map(function (q) { return q.y + q.h; }));
    var k = Math.min((cv.width - 20) / Math.max(1, x1 - x0), (cv.height - 20) / Math.max(1, y1 - y0), 1.2);
    var ox = (cv.width - (x1 - x0) * k) / 2 - x0 * k, oy = (cv.height - (y1 - y0) * k) / 2 - y0 * k;
    rects.forEach(function (q) {
      var X = ox + q.x * k, Y = oy + q.y * k, W = q.w * k, Hh = q.h * k;
      if (typeof dessineVis === 'function') dessineVis(x, q.im, q.b, X, Y, W, Hh); else x.drawImage(q.im, X, Y, W, Hh);
      if (q.e.cle === 'misc/megacredit' && q.e.nombre > 1) {
        x.save(); x.font = 'normal normal ' + Math.round(Hh * 0.55) + 'px Prototype'; x.fillStyle = '#000'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(String(q.e.nombre), X + W / 2, Y + Hh / 2 + Hh * 0.04); x.restore();
      }
    });
    void manque;
  }
  function vues(box) { (box || document).querySelectorAll('[data-ic-vue]').forEach(function (cv) { var it = ITEMS[Number(cv.getAttribute('data-ic-vue'))]; if (it) dessinerVue(cv, it.recette); }); }
  // « Poser sur la carte » : les éléments de la recette deviennent des calques ordinaires (rangés par le site comme si on
  // avait cliqué leurs boutons), sélectionnés ensemble.
  function poser(i) {
    var it = ITEMS[i], r = it && it.recette; if (!r || !r.elements.length) return;
    var E2 = window.TMErgo;
    if (!(window.aLayers && aLayers.dragdropdiv0) || !E2 || !E2.addForBalance) { it.err = 'Aucune carte en cours.'; majZones(i); return; }
    var avant = Object.keys(aLayers), ok = 0;
    // Un élément « dessus » (cube sur une tuile, croix rouge…) est posé au centre du précédent, à sa taille, comme dans l'aperçu.
    var porteur = null, poses = [];
    r.elements.forEach(function (e) {
      var la = Object.keys(aLayers); if (!E2.addForBalance(e.cle, e.dessus ? 1 : e.nombre)) return;
      ok++; var id = Object.keys(aLayers).filter(function (k) { return la.indexOf(k) < 0 && aLayers[k].type === 'block'; })[0]; if (!id) return;
      if (e.dessus && porteur) poses.push({ id: id, sur: porteur, taille: e.taille }); else porteur = id;
    });
    poses.forEach(function (p) {
      var l = aLayers[p.id], b = aLayers[p.sur]; if (!l || !b) return;
      var h = Math.min(b.height, Math.round(92 * p.taille)), w = Math.round(h * l.width / l.height);
      l.height = l._gH = h; l.width = l._gW = w; l._auto = false; l._man = true; l.x = Math.round(b.x + (b.width - w) / 2); l.y = Math.round(b.y + (b.height - h) / 2);
    });
    var nouveaux = Object.keys(aLayers).filter(function (id) { return avant.indexOf(id) < 0; });
    if (!ok) { it.err = 'Impossible de poser ces éléments.'; majZones(i); return; }
    try { if (typeof groupSelection !== 'undefined') { groupSelection.length = 0; nouveaux.forEach(function (id) { groupSelection.push(id); }); } } catch (e) { console.warn("[TM]", e); }
    if (typeof drawProject === 'function') drawProject();
    if (typeof saveToHistory === 'function') saveToHistory();
    it.posee = true; it.err = null; majZones(i);
  }
  var VCL = { 'cohérente': 'good', 'à améliorer': 'low', 'rien à dire': 'mid' };
  // Point 273 : icône « forcée » par carte (signature = texte de la carte) et par avis.
  var FORCE = {}, FBUSY = {}, FERR = {};
  function carteSig() { try { return window.TMBalance && TMBalance.hasCardInProgress() ? TMBalance.currentCardText() : ''; } catch (e) { return ''; } }
  // Point 212 (habillage 17) : la proposition (icône forcée et compositions) est gardée avec le dernier avis de la carte
  // (js/avis-dernier.js : navigateur + tête du RAW) et revient à la réouverture de la fenêtre d'avis ou après F5, tant que
  // la carte n'a pas changé (même texte qu'au moment de l'avis). Carte modifiée : proposition périmée, plus affichée.
  function dernier(qui) { try { return window.TMAvisDernier && (qui === 'claude' || qui === 'gpt') ? TMAvisDernier.lire(qui) : null; } catch (e) { return null; } }
  function sauver(qui) {
    if (!window.TMAvisDernier || !(qui === 'claude' || qui === 'gpt')) return;
    var d = dernier(qui), sig = carteSig(); if (!d || !d.sig || d.sig !== sig) return;
    var f = FORCE[qui] && FORCE[qui].sig === sig ? FORCE[qui].ic : null;
    var items = ITEMS.filter(function (it) { return it.k.indexOf(qui + '|') === 0 && it.recette; }).map(function (it) { return { ic: it.ic, recette: it.recette }; });
    try { TMAvisDernier.garderIcone(qui, { force: f, items: items }); } catch (e) { console.warn('[TM]', e); }
  }
  function restaurer(qui) {
    var d = dernier(qui), sig = carteSig();
    if (!d || !d.icone || !d.sig || d.sig !== sig) return;
    if (d.icone.force && !(FORCE[qui] && FORCE[qui].sig === sig)) FORCE[qui] = { sig: sig, ic: nettoyer(d.icone.force) };
    (d.icone.items || []).forEach(function (q) {
      var it = ITEMS[itemFor(nettoyer(q.ic), qui)];
      if (!it.recette && !it.busy) it.recette = nettoyerRecette(q.recette);
    });
  }
  function forceeDe(qui) { var f = FORCE[qui]; return f && f.sig === carteSig() ? f.ic : null; }
  function zoneForce(qui) {
    var h = '<div class="ic-act"><button class="btn btn-g" type="button" data-ic-force="' + esc(qui) + '"' + (FBUSY[qui] ? ' disabled' : '') + ' title="Demande quand même une icône d’après l’action de la carte, fidèle à la charte graphique du jeu original (comme si elle existait dans la boîte de base)">' +
      (FBUSY[qui] ? 'Recherche de l’icône…' : '🔣 Forcer une iconographie' + prix()) + '</button></div>';
    if (FERR[qui]) h += '<div class="ic-err">⚠️ ' + esc(FERR[qui]) + '</div>';
    return h;
  }
  // Section HTML. Point 251 : une icône est proposée seulement pour une phrase sans iconographie. Point 273 : sinon, la
  // section reste visible (courte) avec le bouton « Forcer une iconographie ».
  function section(ic, qui) {
    ic = nettoyer(ic); qui = qui || '';
    restaurer(qui);   // point 212
    if (!ic.icone.trim() || ic.verdict === 'rien à dire') {
      var f = forceeDe(qui);
      if (!f) return '<div class="eq-sec ic-sec" data-ic-sec="' + esc(qui) + '"><div class="eq-lab">🔣 Iconographie <span class="eq-style ' + VCL['rien à dire'] + '">Rien à proposer</span></div>' +
        '<p class="eq-muted">Chaque phrase de la carte a déjà son icône.</p>' + zoneForce(qui) + '</div>';
      ic = f;
    }
    var h = '<div class="eq-sec ic-sec" data-ic-sec="' + esc(qui) + '"><div class="eq-lab">🔣 Iconographie <span class="eq-style ' + VCL['à améliorer'] + '">' + (forceeDe(qui) === ic ? 'Icône demandée' : 'Phrase sans icône') + '</span></div>';
    if (ic.texte) h += '<p><b>Phrase sans icône :</b> « ' + esc(ic.texte) + ' »</p>';
    if (ic.avis) h += '<p>' + esc(ic.avis) + '</p>';
    h += '<p><b>Icône proposée :</b> ' + esc(ic.icone) + (ic.proposition ? ' <span class="eq-muted">(' + esc(ic.proposition) + ')</span>' : '') + '</p>';
    var i = itemFor(ic, qui || '');
    return h + '<div class="ic-zone" data-ic-zone="' + i + '">' + zoneHtml(i) + '</div></div>';
  }
  // Point 273 : ChatGPT choisit l'icône d'après l'action de la carte, puis elle est dessinée tout de suite.
  // Point 309 : la même réponse contient la recette (éléments du site), plus de dessin.
  function forceSchema() {
    var r = schemaRecette();
    return { type: 'object', additionalProperties: false, required: ['texte', 'icone', 'dessin', 'proposition', 'possible', 'manque', 'elements'],
      properties: { texte: { type: 'string' }, icone: { type: 'string' }, dessin: { type: 'string' }, proposition: { type: 'string' }, possible: r.properties.possible, manque: r.properties.manque, elements: r.properties.elements } };
  }
  function consigneForce() {
    return ['Tu es le graphiste officiel d’un jeu de société de terraformation de Mars. On te donne une carte créée par un fan.',
      'Propose UNE icône (une seule, d’un seul tenant) qui résume l’action ou l’effet principal de la carte, même si la carte a déjà ses icônes.',
      'EXIGENCE ABSOLUE : l’icône doit être si fidèle à l’iconographie officielle du jeu qu’on croirait qu’elle existait déjà dans la boîte de base. Pas de création libre ni « au hasard » :',
      'tu COMBINES les symboles officiels existants (ressources : plante, animal, microbe, acier, titane, énergie, chaleur, M€, carte ; tuiles : cité, forêt, océan ; badges ronds ; flèche rouge d’action ; boîte de production marron ; NT ; paramètres globaux) selon les règles de composition du jeu (flèche = convertir, boîte marron = production, fond rouge = autres joueurs, astérisque = règle spéciale).',
      '"texte" = la phrase ou l’action de la carte que l’icône représente ; "icone" = l’icône en quelques mots en français ; "proposition" = où la poser sur la carte, en quelques mots ;',
      '"dessin" = la même icône EN ANGLAIS : quels symboles officiels et leur assemblage exact, sans texte ni chiffre.',
      'Puis la RECETTE de cette icône avec les éléments du site ("possible", "manque", "elements") :', consigneRecette()].join('\n');
  }
  function forcer(qui) {
    if (FBUSY[qui]) return;
    if (!cleOai(null, qui)) { majForce(qui); return; }
    var txt = carteSig(); if (!txt) { FERR[qui] = 'Aucune carte en cours.'; majForce(qui); return; }
    FBUSY[qui] = true; FERR[qui] = ''; majForce(qui);
    recette(consigneForce(), 'Voici la carte :\n\n' + txt, 'icone_forcee', forceSchema())
      .then(function (o) {
        var ic = nettoyer({ verdict: 'à améliorer', texte: o.texte, icone: o.icone || o.dessin, dessin: o.dessin || o.icone, proposition: o.proposition });
        if (!ic.icone.trim()) throw new Error('ChatGPT n’a pas proposé d’icône, réessaie.');
        FORCE[qui] = { sig: carteSig(), ic: ic }; FBUSY[qui] = false;
        ITEMS[itemFor(ic, qui)].recette = nettoyerRecette(o);
        sauver(qui);
        majForce(qui);
      })
      .catch(function (e) { FBUSY[qui] = false; FERR[qui] = (e && e.message) || String(e); majForce(qui); });
  }
  function majForce(qui) {
    document.querySelectorAll('[data-ic-sec="' + qui + '"]').forEach(function (z) {
      var t = document.createElement('div'); t.innerHTML = section({}, qui); var n = t.firstChild;
      if (n) { z.replaceWith(n); brancher(n); }
    });
  }
  function majZones(i) {
    document.querySelectorAll('[data-ic-zone="' + i + '"]').forEach(function (z) { z.innerHTML = zoneHtml(i); brancher(z); });
  }
  function brancher(box) {
    if (!box) return;
    box.querySelectorAll('[data-ic-go]').forEach(function (b) { b.onclick = function () { composer(Number(b.getAttribute('data-ic-go'))); }; });
    box.querySelectorAll('[data-ic-pose]').forEach(function (b) { b.onclick = function () { poser(Number(b.getAttribute('data-ic-pose'))); }; });
    box.querySelectorAll('[data-ic-force]').forEach(function (b) { b.onclick = function () { forcer(b.getAttribute('data-ic-force')); }; });
    vues(box);
  }
  var css = document.createElement('style');
  css.textContent = '.ic-zone { margin-top: 6px; } .ic-act { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 4px; }' +
    '.ic-img { width: 360px; max-width: 100%; height: auto; border-radius: 6px; border: 1px solid var(--border); display: block; }' +
    '.ic-err { color: #ff9a92; font-size: 12px; margin: 4px 0; }';
  document.head.appendChild(css);

  window.TMIcone = { schema: schema, consigne: consigne, nettoyer: nettoyer, section: section, brancher: brancher, recette: nettoyerRecette, elementsSite: elementsSite, etat: function () { return ITEMS; } };
})();
