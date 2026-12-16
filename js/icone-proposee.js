// Point 163 (14 décembre) : section « 🔣 Iconographie » dans l'« Avis Claude » ET l'« Avis ChatGPT ».
// Point 251 (16 décembre, Julien) : la section ne sert PLUS à juger ni à remplacer l'iconographie déjà posée. Elle ne propose
// une icône QUE pour une phrase de la carte qui n'a aucune iconographie (ex. « Vos plantes ne peuvent pas être retirées »,
// « On ne peut pas retirer vos animaux de cette carte »). Jamais en remplacement d'une icône déjà présente (Titanogenèse :
// la boîte de production existe déjà, donc rien). L'icône proposée est UNIQUE, d'un seul tenant (« one shot »), elle contient
// tout le sens de la phrase et respecte la charte visuelle du jeu officiel (consigne de style détaillée dans promptOf).
// Rien à proposer : la section est masquée (anciens avis compris, s'ils ne proposaient pas d'icône à créer).
// Bouton « 🖌️ Proposer une icône » : l'icône est dessinée par OpenAI (PNG à fond transparent, même clé, même prix qu'une
// illustration, affiché sur le bouton). « 🔄 Autre icône » la redessine ; « 📌 Poser sur la carte » l'ajoute en calque image
// déplaçable (rien n'est remplacé, Ctrl+Z pour annuler).
// Point 273 (16 décembre) : quand l'avis ne propose rien, la section reste visible avec « 🔣 Forcer une iconographie » :
// ChatGPT (même clé OpenAI) propose quand même UNE icône d'après l'action de la carte, très fidèle à la charte du jeu
// (comme si elle avait existé dans la boîte de base, jamais un dessin au hasard), puis elle se dessine comme les autres.
// Fichier fermé : n'expose que TMIcone. Aucune nouvelle clé d'élément : l'icône posée est un calque image ordinaire.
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
      '"iconography.dessin" : la même icône EN ANGLAIS pour la dessiner : les symboles officiels à combiner et comment (ex. "a green plant resource token with a small blue shield in front of it"), sans texte ni chiffre, design original (aucun personnage, logo ou marque existants).'
    ].join('\n');
  }
  function nettoyer(x) {
    x = x && typeof x === 'object' ? x : {};
    return { verdict: VERDICTS.indexOf(x.verdict) >= 0 ? x.verdict : '', texte: String(x.texte || ''), avis: String(x.avis || ''), proposition: String(x.proposition || ''),
      icone: String(x.icone || ''), dessin: String(x.dessin || '') };
  }

  // ---------- Icônes dessinées (une par proposition, gardées le temps de la session) ----------
  var ITEMS = [];
  function itemFor(ic, qui) {
    var k = qui + '|' + ic.icone + '|' + ic.dessin + '|' + ic.proposition;
    for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].k === k) return i;
    ITEMS.push({ k: k, ic: ic, busy: false, url: null, err: null, posee: false });
    return ITEMS.length - 1;
  }
  function prix() { var a = IMG(); try { return a && a.coutImg ? a.coutImg(1) : ''; } catch (e) { return ''; } }
  function zoneHtml(i) {
    var it = ITEMS[i], h = '';
    if (it.url) h += '<div class="ic-img atl-damier"><img src="' + esc(it.url) + '" alt="Icône proposée"></div>';
    if (it.busy) h += '<div class="eq-muted">Dessin de l’icône en cours…</div>';
    if (it.err) h += '<div class="ic-err">⚠️ ' + esc(it.err) + '</div>';
    if (it.posee) h += '<div class="eq-muted">✓ Icône posée sur la carte : déplace-la ou redimensionne-la comme un calque (Ctrl+Z pour annuler).</div>';
    h += '<div class="ic-act">';
    if (!it.url) h += '<button class="btn btn-g" type="button" data-ic-go="' + i + '"' + (it.busy ? ' disabled' : '') + '>🖌️ Proposer une icône' + prix() + '</button>';
    else h += '<button class="btn btn-g" type="button" data-ic-pose="' + i + '"' + (it.busy ? ' disabled' : '') + '>📌 Poser sur la carte</button>' +
      '<button class="btn btn-g" type="button" data-ic-go="' + i + '"' + (it.busy ? ' disabled' : '') + '>🔄 Autre icône' + prix() + '</button>';
    return h + '</div>';
  }
  var VCL = { 'cohérente': 'good', 'à améliorer': 'low', 'rien à dire': 'mid' };
  // Point 273 : icône « forcée » par carte (signature = texte de la carte) et par avis.
  var FORCE = {}, FBUSY = {}, FERR = {};
  function carteSig() { try { return window.TMBalance && TMBalance.hasCardInProgress() ? TMBalance.currentCardText() : ''; } catch (e) { return ''; } }
  function forceeDe(qui) { var f = FORCE[qui]; return f && f.sig === carteSig() ? f.ic : null; }
  function zoneForce(qui) {
    var h = '<div class="ic-act"><button class="btn btn-g" type="button" data-ic-force="' + esc(qui) + '"' + (FBUSY[qui] ? ' disabled' : '') + ' title="Demande quand même une icône d’après l’action de la carte, fidèle à la charte graphique du jeu original (comme si elle existait dans la boîte de base)">' +
      (FBUSY[qui] ? 'Recherche de l’icône…' : '🔣 Forcer une iconographie') + '</button></div>';
    if (FERR[qui]) h += '<div class="ic-err">⚠️ ' + esc(FERR[qui]) + '</div>';
    return h;
  }
  // Section HTML. Point 251 : une icône est proposée seulement pour une phrase sans iconographie. Point 273 : sinon, la
  // section reste visible (courte) avec le bouton « Forcer une iconographie ».
  function section(ic, qui) {
    ic = nettoyer(ic); qui = qui || '';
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
  var FORCE_SCHEMA = { type: 'object', additionalProperties: false, required: ['texte', 'icone', 'dessin', 'proposition'],
    properties: { texte: { type: 'string' }, icone: { type: 'string' }, dessin: { type: 'string' }, proposition: { type: 'string' } } };
  function consigneForce() {
    return ['Tu es le graphiste officiel d’un jeu de société de terraformation de Mars. On te donne une carte créée par un fan.',
      'Propose UNE icône (une seule, d’un seul tenant) qui résume l’action ou l’effet principal de la carte, même si la carte a déjà ses icônes.',
      'EXIGENCE ABSOLUE : l’icône doit être si fidèle à l’iconographie officielle du jeu qu’on croirait qu’elle existait déjà dans la boîte de base. Pas de création libre ni « au hasard » :',
      'tu COMBINES les symboles officiels existants (ressources : plante, animal, microbe, acier, titane, énergie, chaleur, M€, carte ; tuiles : cité, forêt, océan ; badges ronds ; flèche rouge d’action ; boîte de production marron ; NT ; paramètres globaux) selon les règles de composition du jeu (flèche = convertir, boîte marron = production, fond rouge = autres joueurs, astérisque = règle spéciale).',
      '"texte" = la phrase ou l’action de la carte que l’icône représente ; "icone" = l’icône en quelques mots en français ; "proposition" = où la poser sur la carte, en quelques mots ;',
      '"dessin" = la même icône EN ANGLAIS pour la dessiner : quels symboles officiels, leur forme, leurs couleurs et leur assemblage exact, sans texte ni chiffre.'].join('\n');
  }
  function forcer(qui) {
    var a = IMG(); if (!a || FBUSY[qui]) return;
    var key = a.keyOai();
    if (!key) { FERR[qui] = 'Ajoute ta clé API OpenAI dans ⚙️ Paramètres → Clés API (la même que pour les illustrations).'; majForce(qui); a.openKeys(); return; }
    var txt = carteSig(); if (!txt) { FERR[qui] = 'Aucune carte en cours.'; majForce(qui); return; }
    FBUSY[qui] = true; FERR[qui] = ''; majForce(qui);
    var corps = { model: (window.TMAvisGPT && TMAvisGPT.modele) || 'chat-latest', messages: [{ role: 'system', content: consigneForce() }, { role: 'user', content: 'Voici la carte :\n\n' + txt }],
      response_format: { type: 'json_schema', json_schema: { name: 'icone_forcee', strict: true, schema: FORCE_SCHEMA } } };
    fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key }, body: JSON.stringify(corps) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { res: r, d: d }; }); })
      .then(function (r) {
        if (!r.res.ok) throw new Error(r.res.status === 401 ? 'Clé OpenAI refusée.' : r.res.status === 429 ? 'Limite ou crédit OpenAI atteint.' : 'OpenAI a refusé la demande (erreur ' + r.res.status + ').');
        var msg = ((r.d.choices || [])[0] || {}).message || {}, o;
        try { o = JSON.parse(msg.content || ''); } catch (e) { throw new Error('Réponse illisible, réessaie.'); }
        var ic = nettoyer({ verdict: 'à améliorer', texte: o.texte, icone: o.icone || o.dessin, dessin: o.dessin || o.icone, proposition: o.proposition });
        if (!ic.icone.trim()) throw new Error('ChatGPT n’a pas proposé d’icône, réessaie.');
        FORCE[qui] = { sig: carteSig(), ic: ic }; FBUSY[qui] = false; majForce(qui);
        dessiner(itemFor(ic, qui));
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
    box.querySelectorAll('[data-ic-go]').forEach(function (b) { b.onclick = function () { dessiner(Number(b.getAttribute('data-ic-go'))); }; });
    box.querySelectorAll('[data-ic-pose]').forEach(function (b) { b.onclick = function () { poser(Number(b.getAttribute('data-ic-pose'))); }; });
    box.querySelectorAll('[data-ic-force]').forEach(function (b) { b.onclick = function () { forcer(b.getAttribute('data-ic-force')); }; });
  }
  // Point 251 : charte visuelle du jeu officiel, décrite (sans nom de jeu ni de marque) pour que l'icône s'y fonde.
  var CHARTE = 'Match the official iconography of this board game exactly: glossy, slightly bevelled tokens that look a little 3D, with a thick dark outline, ' +
    'soft white highlights on top and saturated colors. Resources are small rounded squares: green leaf for plants, brown metal beam for steel, black tile with a yellow star for titanium, ' +
    'purple tile with a white lightning bolt for energy, orange-red tile with a flame for heat, golden coin for money, small animal paw for animals, microbe for microbes. ' +
    'Tags are round badges with a dark rim and a white symbol. Arrows are thick and simple. ' +
    // Point 273 : jamais un dessin au hasard : on doit croire que l'icône était déjà dans la boîte de base.
    'It must look as if it had always been printed in the original base game: same proportions, line weight, palette and finish as the official symbols, no new art style, no random decorative element. ';
  function promptOf(ic) {
    var sujet = ic.dessin || ic.icone || ic.proposition;
    return 'One single compact composite icon for a fan-made card of a science-fiction terraforming board game, meaning: ' + sujet + '. ' + CHARTE +
      'Combine the needed official symbols into ONE icon that says the whole effect at a glance (one shot, nothing else around it). Simple bold shapes, readable at a very small size. ' +
      'Original design: no existing character, mascot, logo or brand. No text, no letters, no numbers, no frame, no card. ' +
      'Transparent background: only the icon itself, isolated, no background color, no backdrop, no shadow on a surface. Small empty margin around it.';
  }
  function dessiner(i) {
    var it = ITEMS[i], a = IMG(); if (!it || it.busy || !a) return;
    var key = a.keyOai();
    if (!key) { it.err = 'Ajoute ta clé API OpenAI dans ⚙️ Paramètres → Clés API (la même que pour les illustrations).'; majZones(i); a.openKeys(); return; }
    it.busy = true; it.err = null; it.posee = false; majZones(i);
    a.drawOne(key, promptOf(it.ic), '1024x1024', { transparent: true })
      .then(function (url) { it.url = url; }, function (e) { it.err = 'Dessin impossible : ' + ((e && e.message) || String(e)) + '.'; })
      .then(function () { it.busy = false; majZones(i); });
  }
  function poser(i) {
    var it = ITEMS[i]; if (!it || !it.url) return;
    if (!(window.aLayers && aLayers.dragdropdiv0) || !window.TMImport) { it.err = 'Aucune carte en cours.'; majZones(i); return; }
    var im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = function () {
      var c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
      c.getContext('2d').drawImage(im, 0, 0);
      var hz = /^(prelude|corporation)/.test(window.E && E.templateName ? E.templateName() : ''), W = hz ? 1126 : 826, H = hz ? 826 : 1126, T = 120;
      var id = TMImport.addImageLayer(c, 'icône proposée', { x: Math.round((W - T) / 2), y: Math.round(H * (hz ? 0.55 : 0.66) - T / 2), w: T, h: T }, true);
      if (!id) { it.err = 'Impossible de poser l’icône.'; majZones(i); return; }
      if (window.E && E.selectId) { try { E.selectId(id); } catch (e) { console.warn("[TM]", e); } }
      if (typeof drawProject === 'function') drawProject();
      if (typeof saveToHistory === 'function') saveToHistory();
      it.posee = true; it.err = null; majZones(i);
    };
    im.onerror = function () { it.err = 'Image illisible.'; majZones(i); };
    im.src = it.url;
  }

  var css = document.createElement('style');
  css.textContent = '.ic-zone { margin-top: 6px; } .ic-act { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 4px; }' +
    '.ic-img { width: 120px; height: 120px; border-radius: 6px; border: 1px solid var(--border); overflow: hidden; } .ic-img img { width: 100%; height: 100%; object-fit: contain; display: block; }' +
    '.ic-err { color: #ff9a92; font-size: 12px; margin: 4px 0; }';
  document.head.appendChild(css);

  window.TMIcone = { schema: schema, consigne: consigne, nettoyer: nettoyer, section: section, brancher: brancher, promptOf: promptOf, etat: function () { return ITEMS; } };
})();
