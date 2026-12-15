// Point 163 (14 décembre) : section « 🔣 Iconographie » dans l'« Avis Claude » ET l'« Avis ChatGPT ».
// Chaque avis dit si les icônes de la carte correspondent au texte de description (surtout une iconographie nouvelle ou
// atypique) et propose, si besoin, « pour ce texte, je ferais plutôt ça ».
// Bouton « 🖌️ Proposer une solution » : l'icône proposée est dessinée par OpenAI (PNG à fond transparent, comme le créateur
// de logos ; même clé, même prix qu'une illustration, affiché sur le bouton). Une icône à la fois ; « 🔄 Autre icône » la
// redessine ; « 📌 Poser sur la carte » l'ajoute en calque image déplaçable (rien n'est remplacé, Ctrl+Z pour annuler).
// Fichier fermé : n'expose que TMIcone. Aucune nouvelle clé d'élément : l'icône posée est un calque image ordinaire.
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function IMG() { return window.TMAssist && TMAssist.img; }
  var VERDICTS = ['cohérente', 'à améliorer', 'rien à dire'];

  function schema() {
    var s = { type: 'string' };
    return { type: 'object', additionalProperties: false, required: ['verdict', 'avis', 'proposition', 'icone', 'dessin'],
      properties: { verdict: { type: 'string', enum: VERDICTS }, avis: s, proposition: s, icone: s, dessin: s } };
  }
  function consigne() {
    return [
      'ICONOGRAPHIE ("iconography") : regarde les icônes de la carte et le texte de description (la phrase entre parenthèses dans la zone grise).',
      'Les icônes disent-elles bien la même chose que le texte, comme sur les cartes officielles ? Sois attentif surtout à une iconographie nouvelle ou atypique (effet inventé, symbole détourné, icône ambiguë ou qui manque).',
      '"iconography.verdict" : « cohérente », « à améliorer » ou « rien à dire » (carte sans icône à juger).',
      '"iconography.avis" : 1 ou 2 puces très courtes (3 à 12 mots, pas de phrases) sur ce qui est clair ou ambigu entre les icônes et le texte. Vide si rien.',
      '"iconography.proposition" : « Pour ce texte, je ferais plutôt ça » en une ligne : quelles icônes poser et dans quel ordre (avec les icônes officielles existantes si possible). Vide si c’est déjà bien.',
      '"iconography.icone" : si une icône NOUVELLE serait utile (aucune icône officielle ne dit cet effet), décris-la en quelques mots en français ; sinon vide (une seule icône).',
      '"iconography.dessin" : si "icone" est rempli, la description EN ANGLAIS pour la dessiner : un seul symbole simple dans le style des icônes du jeu (ressource ou badge), formes nettes, lisible en tout petit, sans texte ni chiffre, design original (aucun personnage, logo ou marque existants) ; sinon vide.'
    ].join('\n');
  }
  function nettoyer(x) {
    x = x && typeof x === 'object' ? x : {};
    return { verdict: VERDICTS.indexOf(x.verdict) >= 0 ? x.verdict : '', avis: String(x.avis || ''), proposition: String(x.proposition || ''),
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
    if (!it.url) h += '<button class="btn btn-g" type="button" data-ic-go="' + i + '"' + (it.busy ? ' disabled' : '') + '>🖌️ Proposer une solution' + prix() + '</button>';
    else h += '<button class="btn btn-g" type="button" data-ic-pose="' + i + '"' + (it.busy ? ' disabled' : '') + '>📌 Poser sur la carte</button>' +
      '<button class="btn btn-g" type="button" data-ic-go="' + i + '"' + (it.busy ? ' disabled' : '') + '>🔄 Autre icône' + prix() + '</button>';
    return h + '</div>';
  }
  var VCL = { 'cohérente': 'good', 'à améliorer': 'low', 'rien à dire': 'mid' };
  // Section HTML (vide si l'avis ne dit rien sur l'iconographie : anciens avis gardés dans l'historique compris).
  function section(ic, qui) {
    ic = nettoyer(ic);
    if (!ic.avis && !ic.proposition && !ic.icone) return '';
    var h = '<div class="eq-sec ic-sec"><div class="eq-lab">🔣 Iconographie' + (ic.verdict ? ' <span class="eq-style ' + VCL[ic.verdict] + '">' + esc(ic.verdict.charAt(0).toUpperCase() + ic.verdict.slice(1)) + '</span>' : '') + '</div>';
    if (ic.avis) h += '<p>' + esc(ic.avis) + '</p>';
    if (ic.proposition) h += '<p><b>Pour ce texte, je ferais plutôt :</b> ' + esc(ic.proposition) + '</p>';
    if (ic.icone) h += '<p><b>Icône à créer :</b> ' + esc(ic.icone) + '</p>';
    var i = itemFor(ic, qui || '');
    return h + '<div class="ic-zone" data-ic-zone="' + i + '">' + zoneHtml(i) + '</div></div>';
  }
  function majZones(i) {
    document.querySelectorAll('[data-ic-zone="' + i + '"]').forEach(function (z) { z.innerHTML = zoneHtml(i); brancher(z); });
  }
  function brancher(box) {
    if (!box) return;
    box.querySelectorAll('[data-ic-go]').forEach(function (b) { b.onclick = function () { dessiner(Number(b.getAttribute('data-ic-go'))); }; });
    box.querySelectorAll('[data-ic-pose]').forEach(function (b) { b.onclick = function () { poser(Number(b.getAttribute('data-ic-pose'))); }; });
  }
  function promptOf(ic) {
    var sujet = ic.dessin || ic.icone || ic.proposition;
    return 'Small board game icon for a fan-made card of a science-fiction terraforming board game: ' + sujet + '. ' +
      'One single bold symbol, centred, simple clean shapes, thick dark outline, flat vivid colors with light shading, readable at a very small size like resource and tag icons of board games. ' +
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
