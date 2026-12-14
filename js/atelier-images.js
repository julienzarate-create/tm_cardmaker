// Point 15 (13 décembre, validé par Julien) : « Atelier d'images ».
// Grande fenêtre ouverte par « ⚙️ Peaufiner » sous une vignette (ou par « 🖼️ Atelier d'images ») :
//  - à gauche, l'assistant en étapes (message, sujet et cadrage, ambiance, style) avec « Surprends-moi » et « Tout choisir pour moi » ;
//  - au centre, l'image en grand, avec l'aperçu du cadre de la carte posé dessus ;
//  - à droite, les retouches cumulables (les opposées s'excluent), une phrase libre et « Appliquer (n retouches) » avec le prix ;
//  - en bas, l'historique et les images épinglées ; « Mettre sur la carte » pose l'image choisie.
// Les vignettes de la colonne restent pour les premières propositions. Fermer la fenêtre ne perd rien (même carte).
// Point 87 : mode « logo » (⚙️ Peaufiner sous un logo de corporation) : choix d'univers de graphiste (style, forme,
// symbole, palette, détail, police et position du nom), discussion « comme avec un graphiste », versions et retour arrière ;
// beaucoup plus de choix et de retouches pour les images. Point 89 : micro du site.
// Points 133 et 136 (14 décembre) : UN SEUL bouton « Générer » en bas de l'Atelier, avec le réglage « 1 image / 4 images »
// juste au-dessus : il tient compte de tout (choix de gauche, retouches cochées, phrase libre). Rien de coché = nouvelle
// image ; des retouches cochées = « Retoucher cette image ». Plus de « variante » au hasard ni de boutons séparés.
(function () {
  'use strict';
  function A() { return window.TMAssist && TMAssist.img; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(id) { return document.getElementById(id); }

  // Choix des étapes 2 et 3 : [clé, libellé, consigne en anglais pour le générateur].
  var CHOIX = {
    subject: ['Sujet', [['one', 'Un seul sujet', 'a single main subject'], ['two', 'Deux sujets', 'two main subjects that interact']]],
    plan: ['Plan', [['large', 'Plan large', 'wide shot'], ['medium', 'Plan moyen', 'medium shot'], ['close', 'Gros plan', 'close-up on the subject, still keeping the safe margins']]],
    angle: ['Vue', [['eye', 'À hauteur d’homme', 'eye-level view'], ['high', 'Plongée', 'high-angle view looking down'], ['low', 'Contre-plongée', 'low-angle view looking up, heroic'], ['aerial', 'Vue aérienne', 'aerial bird’s-eye view'], ['orbit', 'Depuis l’espace', 'view from orbit']]],
    scale: ['Échelle', [['intime', 'Intime', 'intimate small-scale scene'], ['humaine', 'Humaine', 'human-scale scene'], ['monu', 'Monumentale', 'monumental gigantic scale, tiny humans for scale']]],
    pos: ['Position', [['left', 'À gauche', 'main subject in the left third'], ['center', 'Au centre', 'main subject centered'], ['right', 'À droite', 'main subject in the right third']]],
    light: ['Lumière', [['day', 'Jour', 'bright daylight'], ['dawn', 'Aube', 'soft dawn light'], ['dusk', 'Crépuscule', 'warm dusk light with long shadows'], ['night', 'Nuit', 'night scene lit by artificial lights'], ['dust', 'Tempête de poussière', 'hazy dust storm atmosphere']]],
    // Point 122 : par défaut, les couleurs et le ciel suivent le sujet de la carte (Mars seulement si le sujet l'appelle).
    color: ['Couleurs', [['sujet', 'Selon le sujet', 'colour palette that naturally suits the subject and its setting'], ['mars', 'Rouge martien', 'dominant rusty red and orange Martian palette'], ['blue', 'Bleu froid', 'dominant cold blue palette'], ['green', 'Vert vivant', 'dominant lush green palette'], ['gold', 'Doré', 'dominant warm golden palette']]],
    atmo: ['Ciel', [['sujet', 'Selon le sujet', 'sky and surroundings that naturally suit the subject and its setting'], ['clair', 'Clair', 'clear sky'], ['brume', 'Brume', 'light haze in the air'], ['etoiles', 'Étoilé', 'starry sky visible'], ['nuages', 'Nuages', 'dramatic clouds'], ['terre', 'Terre au loin', 'Earth or a moon visible in the sky']]],
    detail: ['Détail', [['simple', 'Épuré', 'minimal details, clean simple shapes'], ['normal', 'Normal', 'moderate level of detail'], ['rich', 'Riche', 'rich detailed scenery, the subject stays clear']]]
  };
  var ETAPES = [
    { id: 'msg', titre: '1. Le message à faire passer' },
    { id: 'cadre', titre: '2. Sujet et cadrage', cles: ['subject', 'plan', 'angle', 'scale', 'pos'] },
    { id: 'amb', titre: '3. Ambiance', cles: ['light', 'atmo', 'color', 'detail'] },
    { id: 'style', titre: '4. Style' }
  ];
  // Retouches cumulables : [clé, libellé, consigne, groupe] ; deux retouches du même groupe s'excluent.
  var RETOUCHES = [
    ['marge', 'Plus de marge autour', 'zoom out: more empty background around the subject on every edge', 'zoom'],
    ['grand', 'Sujet plus grand', 'zoom in a little so the subject is bigger, still keeping safe margins', 'zoom'],
    ['clair', 'Plus clair', 'brighter overall lighting', 'lum'],
    ['sombre', 'Plus sombre', 'darker, moodier lighting', 'lum'],
    ['simple', 'Plus simple, moins de détails', 'simpler, fewer details, cleaner background', 'det'],
    ['riche', 'Plus de détails', 'more details in the scenery', 'det'],
    ['chaud', 'Couleurs plus chaudes', 'warmer colors', 'col'],
    ['froid', 'Couleurs plus froides', 'colder colors', 'col'],
    ['nuit', 'De nuit', 'turn it into a night scene', 'heure'],
    ['jour', 'De jour', 'turn it into a daylight scene', 'heure'],
    ['sanspers', 'Sans personnage', 'remove all people and characters', ''],
    ['calme', 'Fond plus calme', 'calmer, less busy background', ''],
    ['contraste', 'Plus de contraste', 'stronger contrast', 'con'],
    ['doux', 'Plus doux', 'softer, lower contrast', 'con'],
    ['vif', 'Couleurs plus vives', 'more vivid saturated colors', 'sat'],
    ['sobre', 'Couleurs plus sobres', 'more muted, desaturated colors', 'sat'],
    ['gauche', 'Sujet vers la gauche', 'move the main subject toward the left third', 'pos'],
    ['droite', 'Sujet vers la droite', 'move the main subject toward the right third', 'pos'],
    ['profondeur', 'Plus de profondeur', 'stronger depth with clear foreground, middle ground and background', ''],
    ['cine', 'Plus cinématographique', 'more cinematic lighting and composition', ''],
    ['realiste', 'Plus réaliste', 'more realistic rendering', 'rea'],
    ['stylise', 'Plus stylisé', 'more stylised, illustrative rendering', 'rea'],
    // Point 123 : rendre la scène plausible (ex. des lapins naturels branchés à des câbles = bizarre).
    ['credible', 'Crédibilité / cohérence', 'make the whole scene believable and coherent: every creature, object and technology looks plausible in its setting and is shown in a way that makes physical and logical sense (for example a futuristic device is worn or built in a credible way, not wires plugged into a natural animal); nothing absurd or incoherent', '']
  ];
  // Point 87 : demandes rapides au graphiste (mode logo), cumulables comme les retouches.
  var RET_LOGO = [
    ['simple', 'Plus simple', 'simpler, fewer elements, bolder shapes', 'det'],
    ['riche', 'Plus détaillé', 'more refined details and finish', 'det'],
    ['froid', 'Couleurs plus froides', 'colder colors', 'col'],
    ['chaud', 'Couleurs plus chaudes', 'warmer colors', 'col'],
    ['contraste', 'Plus de contraste', 'stronger contrast between colors', ''],
    ['nomgros', 'Nom plus gros', 'make the company name bigger and more readable', 'nom'],
    ['nompetit', 'Nom plus petit', 'make the company name smaller', 'nom'],
    ['rond', 'Plus arrondi', 'rounder, softer shapes', 'forme'],
    ['angle', 'Plus anguleux', 'sharper, more angular shapes', 'forme'],
    ['epais', 'Traits plus épais', 'thicker lines and strokes', 'trait'],
    ['fin', 'Traits plus fins', 'thinner, more delicate lines', 'trait'],
    ['sanscadre', 'Sans cadre', 'remove the frame or border around the symbol', ''],
    ['symbole', 'Symbole plus grand', 'make the main symbol bigger', '']
  ];
  var DEFAUT = { subject: 'one', plan: 'large', angle: 'eye', scale: 'humaine', pos: 'center', light: 'day', atmo: 'sujet', color: 'sujet', detail: 'normal', style: 0 };
  function neuf(mode) { return { mode: mode, cur: null, hist: [], pins: {}, msgs: [], msg: -1, own: '', s: JSON.parse(JSON.stringify(DEFAUT)), ret: {}, free: '', nb: 1, busy: false, vue: 'carte', sig: null, n: 0, chat: [], lp: null, name: '', withName: true }; }
  var ST_IMG = neuf('image'), ST_LOGO = neuf('logo'), ST = ST_IMG;
  function logo() { return ST.mode === 'logo'; }
  function retList() { return logo() ? RET_LOGO : RETOUCHES; }

  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function cardSig() { var b = window.aLayers && aLayers.dragdropdiv0; return b || null; }
  function uid() { ST.n++; return 'a' + ST.n; }
  function status(m, err) { var e = $('atl-status'); if (e) { e.textContent = m || ''; e.className = 'atl-status' + (err ? ' err' : ''); } }
  function prix(n) { var a = A(), p = a.priceOne(); return p != null ? '≈ ' + a.fmtUsd(p * n) : ''; }
  function prixIdees() { var v = window.TMCost ? TMCost.moyenne('idees') : 0; return v > 0 ? '≈ ' + A().fmtUsd(v) : ''; }

  // ---------- Fenêtre ----------
  function bati() {
    if ($('atl-overlay')) return;
    var o = document.createElement('div');
    o.id = 'atl-overlay'; o.className = 'overlay hidden';
    o.innerHTML = '<div class="modal"><h3 id="atl-titre">🖼️ Atelier d’images</h3>' +
      '<div class="atl-grid"><div class="atl-col" id="atl-left"></div><div class="atl-mid" id="atl-mid"></div><div class="atl-col" id="atl-right"></div></div>' +
      '<div class="atl-go" id="atl-go-bar"></div><div id="atl-status" class="atl-status"></div><div class="atl-hist" id="atl-hist"></div>' +
      '<div class="mact"><button class="btn btn-p" type="button" id="atl-use">Mettre sur la carte</button><button class="btn btn-g" type="button" id="atl-close">Fermer</button></div></div>';
    document.body.appendChild(o);
    var css = document.createElement('style');
    css.textContent = [
      '#atl-overlay .modal { width: min(1320px, 97vw); max-height: 95vh; overflow-y: auto; padding: 20px 24px; }',
      '.atl-grid { display: grid; grid-template-columns: 300px 1fr 280px; gap: 16px; align-items: start; }',
      '.atl-col { font-size: 12px; color: var(--text); }',
      '.atl-step { border: 1px solid var(--border); border-radius: 6px; padding: 8px 10px; margin-bottom: 8px; }',
      '.atl-step h4 { font-size: 12px; color: var(--gold); margin: 0 0 6px; display: flex; justify-content: space-between; align-items: center; gap: 6px; }',
      '.atl-row { margin: 4px 0; } .atl-row > span { color: var(--muted); margin-right: 4px; }',
      '.atl-chip { display: inline-block; margin: 2px 3px 2px 0; padding: 2px 8px; border: 1px solid var(--border); border-radius: 12px; background: #0a1828; color: var(--text); cursor: pointer; font-size: 11px; }',
      '.atl-chip.on { border-color: var(--gold); background: #3a2a0a; color: var(--gold); }',
      '.atl-mini { font-size: 11px; padding: 1px 7px; border: 1px solid var(--border); border-radius: 4px; background: #0a1828; color: var(--text); cursor: pointer; }',
      '.atl-msg { display: block; width: 100%; text-align: left; margin: 3px 0; }',
      '.atl-col textarea, .atl-col input[type=text], .atl-col select { width: 100%; box-sizing: border-box; background: #0a1828; border: 1px solid var(--border); border-radius: 4px; color: var(--text); font-size: 12px; padding: 5px 7px; margin: 3px 0; }',
      '.atl-col input[type=text] { margin-bottom: 3px; }',
      '.atl-prev { color: var(--muted); font-size: 11px; margin: 6px 0; }',
      '.atl-btn { display: block; width: 100%; margin: 4px 0; padding: 6px 8px; border-radius: 5px; border: 1px solid var(--rust); background: var(--rust); color: #fff; cursor: pointer; font-size: 12px; }',
      '.atl-btn.alt { background: transparent; color: var(--text); border-color: var(--border); }',
      '.atl-btn:disabled { opacity: .5; cursor: default; }',
      '.atl-mid { text-align: center; } .atl-mid canvas, .atl-mid img { max-width: 100%; max-height: 62vh; border-radius: 6px; background: #000; }',
      '.atl-vues { margin-bottom: 6px; } .atl-empty { color: var(--muted); padding: 80px 10px; border: 1px dashed var(--border); border-radius: 8px; }',
      '.atl-ret label { display: flex; align-items: center; gap: 6px; margin: 4px 0; cursor: pointer; } .atl-ret label.off { opacity: .45; }',
      '#atl-overlay .atl-ret input[type=checkbox] { width: auto; margin: 0; accent-color: var(--rust); }',
      '.atl-status { min-height: 18px; margin: 8px 0 4px; font-size: 12px; color: var(--muted); } .atl-status.err { color: #e36a4f; }',
      '.atl-hist { display: flex; gap: 8px; overflow-x: auto; padding: 6px 0 10px; }',
      '.atl-th { position: relative; flex: 0 0 auto; } .atl-th img { height: 74px; border-radius: 4px; border: 2px solid transparent; cursor: pointer; display: block; }',
      '.atl-th.cur img { border-color: var(--rust); } .atl-th.pin img { box-shadow: 0 0 0 2px var(--gold); }',
      '.atl-mid canvas.atl-damier { background: #fff linear-gradient(45deg, #d6d6d6 25%, transparent 25%, transparent 75%, #d6d6d6 75%) 0 0 / 16px 16px; }',
      '.atl-mid canvas.atl-damier { background-image: linear-gradient(45deg, #d6d6d6 25%, transparent 25%, transparent 75%, #d6d6d6 75%), linear-gradient(45deg, #d6d6d6 25%, transparent 25%, transparent 75%, #d6d6d6 75%); background-size: 16px 16px; background-position: 0 0, 8px 8px; }',
      '.atl-mic { display: flex; gap: 4px; align-items: stretch; } .atl-mic > input, .atl-mic > textarea { flex: 1; min-width: 0; }',
      '.atl-chat { max-height: 160px; overflow-y: auto; margin: 4px 0; } .atl-chat div { margin: 3px 0; padding: 3px 7px; border-radius: 8px; }',
      '.atl-chat .toi { background: #3a2a0a; color: var(--gold); margin-left: 24px; } .atl-chat .gra { background: #0a1828; border: 1px solid var(--border); margin-right: 24px; }',
      '.atl-go { border-top: 1px solid var(--border); margin-top: 10px; padding-top: 10px; text-align: center; }',
      '.atl-go .atl-row { margin-bottom: 6px; } .atl-go .atl-btn { display: inline-block; width: auto; min-width: 320px; font-size: 15px; padding: 9px 22px; }',
      '.atl-go .atl-prev { margin: 4px 0 0; }',
      '.atl-th button { position: absolute; top: 2px; right: 2px; font-size: 10px; padding: 0 3px; background: #000a; color: #fff; border: 1px solid var(--border); border-radius: 3px; cursor: pointer; }'
    ].join('\n');
    document.head.appendChild(css);
    $('atl-close').onclick = function () { o.classList.add('hidden'); };
    $('atl-use').onclick = function () {
      if (!ST.cur) return;
      if (logo()) { A().useLogo(ST.cur); status('Logo mis sur la carte (Ctrl+Z pour annuler).'); }
      else { A().useImage(ST.cur); status('Image mise sur la carte (Ctrl+Z pour annuler).'); }
    };
  }
  function open(it, mode) {
    if (!A()) return;
    bati();
    ST = (mode === 'logo' || (it && it.logo)) ? ST_LOGO : ST_IMG;
    $('atl-titre').textContent = logo() ? '🏷️ Atelier d’images : logo de la corporation' : '🖼️ Atelier d’images';
    if (logo()) return ouvrirLogo(it);
    // Une autre carte qu'à la dernière ouverture : on repart de zéro (l'historique est lié à la carte).
    if (ST.sig !== cardSig()) { ST.hist = []; ST.pins = {}; ST.cur = null; ST.msgs = []; ST.msg = -1; ST.own = ''; ST.s = JSON.parse(JSON.stringify(DEFAUT)); ST.ret = {}; ST.free = ''; ST.sig = cardSig(); }
    if (it && it.url) {
      var dej = ST.hist.filter(function (h) { return h.url === it.url; })[0];
      if (!dej) { dej = { id: uid(), url: it.url, fr: it.fr || '', prompt: it.prompt || '', style: it.style || 0 }; ST.hist.push(dej); }
      ST.cur = dej;
      if (typeof dej.style === 'number') ST.s.style = dej.style;
    }
    $('atl-overlay').classList.remove('hidden');
    rendre();
  }

  // ---------- Rendu ----------
  function rendre() { rendreGauche(); rendreCentre(); rendreDroite(); rendreHist(); rendreBas(); }
  // Point 89 : le micro du site (dictée du navigateur), le même que dans le panneau Écriture.
  function micHtml(k) { return (window.SpeechRecognition || window.webkitSpeechRecognition) ? '<button type="button" class="as-mic" data-mic="' + k + '" title="Dicter : clic pour parler, reclic pour arrêter (ou 5 secondes de silence)">🎤</button>' : ''; }
  function wireMic(root, k, onText) { var b = root.querySelector('[data-mic="' + k + '"]'); if (b) b.onclick = function () { A().dictate(k, b, { onText: onText, say: status }); }; }
  function chips(k) {
    var c = CHOIX[k];
    return '<div class="atl-row"><span>' + esc(c[0]) + ' :</span>' + c[1].map(function (o) {
      return '<button type="button" class="atl-chip' + (ST.s[k] === o[0] ? ' on' : '') + '" data-ch="' + k + '" data-v="' + o[0] + '">' + esc(o[1]) + '</button>';
    }).join('') + '</div>';
  }
  function surprise(id) { return '<button type="button" class="atl-mini" data-sur="' + id + '" title="Claude choisit pour toi">🎲 Surprends-moi</button>'; }
  function rendreGauche() {
    if (logo()) return rendreGaucheLogo();
    var a = A(), b = ST.busy, h = '';
    h += '<button type="button" class="atl-btn alt" id="atl-all"' + (b ? ' disabled' : '') + ' title="Remplit toutes les étapes d’un coup ; tu n’as plus qu’à générer">✨ Tout choisir pour moi</button>';
    ETAPES.forEach(function (e) {
      h += '<div class="atl-step"><h4>' + esc(e.titre) + surprise(e.id) + '</h4>';
      if (e.id === 'msg') {
        if (!ST.msgs.length) h += '<button type="button" class="atl-mini" id="atl-msgs"' + (b ? ' disabled' : '') + '>💡 Proposer des messages ' + esc(prixIdees()) + '</button>';
        ST.msgs.forEach(function (m, i) { h += '<button type="button" class="atl-chip atl-msg' + (ST.msg === i ? ' on' : '') + '" data-msg="' + i + '">' + esc(m.fr) + '</button>'; });
        if (ST.msgs.length) h += '<button type="button" class="atl-mini" id="atl-msgs"' + (b ? ' disabled' : '') + '>💡 Autres messages ' + esc(prixIdees()) + '</button>';
        h += '<div class="atl-mic"><input type="text" id="atl-own" placeholder="… ou écris ton idée" value="' + esc(ST.own) + '">' + micHtml('atl-own') + '</div>';
      } else if (e.id === 'style') {
        h += '<select id="atl-style">' + a.STYLES.map(function (s, i) { return '<option value="' + i + '"' + (ST.s.style === i ? ' selected' : '') + '>' + esc(s[0]) + '</option>'; }).join('') + '</select>';
      } else e.cles.forEach(function (k) { h += chips(k); });
      h += '</div>';
    });
    h += '<div class="atl-prev"><b>Consigne :</b> ' + esc(apercu()) + '</div>';
    var L = $('atl-left'); L.innerHTML = h;
    L.querySelectorAll('[data-ch]').forEach(function (x) { x.onclick = function () { ST.s[x.getAttribute('data-ch')] = x.getAttribute('data-v'); rendreGauche(); }; });
    L.querySelectorAll('[data-msg]').forEach(function (x) { x.onclick = function () { var i = Number(x.getAttribute('data-msg')); ST.msg = ST.msg === i ? -1 : i; rendreGauche(); }; });
    L.querySelectorAll('[data-sur]').forEach(function (x) { x.onclick = function () { surprendre(x.getAttribute('data-sur')); }; });
    var own = $('atl-own'); own.oninput = function () { ST.own = own.value; if (own.value.trim()) ST.msg = -1; majBoutons(); };
    own.onchange = function () { rendreGauche(); };
    wireMic(L, 'atl-own', function (t) { ST.own = (ST.own ? ST.own + ' ' : '') + t; ST.msg = -1; var o = $('atl-own'); if (o) o.value = ST.own; majBoutons(); });
    $('atl-style').onchange = function () { ST.s.style = Number($('atl-style').value); rendreGauche(); };
    var ms = $('atl-msgs'); if (ms) ms.onclick = function () { messages(); };
    $('atl-all').onclick = function () { toutChoisir(); };
    rendreBas();
  }
  function majBoutons() { rendreBas(); }
  function lib(k) { var o = CHOIX[k][1].filter(function (x) { return x[0] === ST.s[k]; })[0]; return o || CHOIX[k][1][0]; }
  function apercu() {
    var m = ST.msg >= 0 && ST.msgs[ST.msg] ? ST.msgs[ST.msg].fr : ST.own.trim() || '(choisis un message)';
    return m + ' · ' + ['subject', 'plan', 'angle', 'scale', 'pos'].map(function (k) { return lib(k)[1].toLowerCase(); }).join(', ') + ' · ' +
      ['light', 'atmo', 'color', 'detail'].map(function (k) { return lib(k)[1].toLowerCase(); }).join(', ') + ' · style ' + A().STYLES[ST.s.style][0] + ' · marge de 15 à 20 % sur chaque bord';
  }
  function consigne() {
    var a = A(), m = ST.msg >= 0 && ST.msgs[ST.msg] ? ST.msgs[ST.msg].prompt : ST.own.trim();
    return m + '. Composition: ' + ['subject', 'plan', 'angle', 'scale', 'pos'].map(function (k) { return lib(k)[2]; }).join(', ') + '. Mood: ' +
      ['light', 'atmo', 'color', 'detail'].map(function (k) { return lib(k)[2]; }).join(', ') + '. Art style: ' + a.STYLES[ST.s.style][1] + '. ' + (a.artRules ? a.artRules() : a.ART_RULES);
  }
  function rendreCentre() {
    var M = $('atl-mid');
    if (!ST.cur) { M.innerHTML = '<div class="atl-empty">Aucune ' + (logo() ? 'version du logo' : 'image') + ' pour l’instant.<br>Suis les étapes à gauche, puis « Générer ».</div>'; return; }
    if (logo()) {
      M.innerHTML = '<div class="atl-prev">Fond transparent (damier) : seul le dessin est posé sur la carte.</div><canvas id="atl-canvas" class="atl-damier"></canvas><div class="atl-prev">' + esc(ST.cur.fr || '') + '</div>';
      dessiner(); return;
    }
    M.innerHTML = '<div class="atl-vues"><button type="button" class="atl-chip' + (ST.vue === 'carte' ? ' on' : '') + '" data-vue="carte">Aperçu dans le cadre de la carte</button>' +
      '<button type="button" class="atl-chip' + (ST.vue === 'image' ? ' on' : '') + '" data-vue="image">Image seule (marges de 15-20 % en pointillés)</button></div>' +
      '<canvas id="atl-canvas"></canvas><div class="atl-prev">' + esc(ST.cur.fr || '') + '</div>';
    M.querySelectorAll('[data-vue]').forEach(function (x) { x.onclick = function () { ST.vue = x.getAttribute('data-vue'); rendreCentre(); }; });
    dessiner();
  }
  function charger(src) { return new Promise(function (ok, ko) { var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function () { ok(im); }; im.onerror = ko; im.src = src; }); }
  function dessiner() {
    var cv = $('atl-canvas'), it = ST.cur; if (!cv || !it) return;
    var tpl = window.TMErgo ? TMErgo.templateName() : '', win = (window.TMImport && TMImport.artWindow || {})[tpl], fr = window.aLayers && aLayers.dragdropdiv0;
    var avecCadre = !logo() && ST.vue === 'carte' && win && fr;
    Promise.all([charger(it.url), avecCadre ? charger('templates/' + tpl + '.png').catch(function () { return null; }) : Promise.resolve(null)]).then(function (r) {
      if (ST.cur !== it || !$('atl-canvas')) return;
      var im = r[0], cadre = r[1], x = cv.getContext('2d');
      if (avecCadre && cadre) {
        // Comme sur la carte : l'image entière dans la fenêtre d'illustration (point 12), le cadre par-dessus.
        var W = fr.width, H = fr.height, top = Math.max(0, win[1] - 120), bot = Math.min(H, win[3] + 160);
        cv.width = W; cv.height = bot - top;
        x.fillStyle = '#000'; x.fillRect(0, 0, cv.width, cv.height);
        var ww = win[2] - win[0] + 6, wh = win[3] - win[1] + 6, k = Math.min(ww / im.naturalWidth, wh / im.naturalHeight), dw = im.naturalWidth * k, dh = im.naturalHeight * k;
        x.drawImage(im, win[0] - 3 + (ww - dw) / 2, win[1] - 3 - top + (wh - dh) / 2, dw, dh);
        x.drawImage(cadre, 0, -top, W, H);
      } else if (logo()) {
        cv.width = im.naturalWidth; cv.height = im.naturalHeight; x.drawImage(im, 0, 0);
      } else {
        cv.width = im.naturalWidth; cv.height = im.naturalHeight;
        x.drawImage(im, 0, 0);
        x.save(); x.setLineDash([14, 10]); x.lineWidth = Math.max(2, im.naturalWidth / 300); x.strokeStyle = 'rgba(255,215,90,0.9)';
        var mx = im.naturalWidth * 0.17, my = im.naturalHeight * 0.17;
        x.strokeRect(mx, my, im.naturalWidth - 2 * mx, im.naturalHeight - 2 * my); x.restore();
      }
    }).catch(function () { status('Image illisible.', true); });
  }
  function nbRet() { return Object.keys(ST.ret).filter(function (k) { return ST.ret[k]; }).length + (ST.free.trim() ? 1 : 0); }
  function rendreDroite() {
    var R = $('atl-right'), b = ST.busy, LR = retList(), h = '';
    // Point 87 : version précédente (retour arrière).
    var idx = ST.cur ? ST.hist.indexOf(ST.cur) : -1;
    h += '<div class="atl-step"><h4>Versions</h4><button type="button" class="atl-btn alt" id="atl-back"' + (idx > 0 && !b ? '' : ' disabled') + '>↶ Version précédente</button></div>';
    h += '<div class="atl-step atl-ret"><h4>' + (logo() ? 'Discussion avec le graphiste' : 'Retouches cumulables') + '</h4>';
    if (logo() && ST.chat.length) h += '<div class="atl-chat" id="atl-chat">' + ST.chat.map(function (m) { return '<div class="' + (m.toi ? 'toi' : 'gra') + '">' + esc(m.txt) + '</div>'; }).join('') + '</div>';
    if (!ST.cur) h += '<div class="atl-prev">Choisis ou génère d’abord ' + (logo() ? 'un logo' : 'une image') + '.</div>';
    LR.forEach(function (r) {
      var bloque = r[3] && LR.some(function (o) { return o[0] !== r[0] && o[3] === r[3] && ST.ret[o[0]]; });
      h += '<label class="' + (bloque ? 'off' : '') + '" title="' + (bloque ? 'Opposée à une retouche déjà cochée' : '') + '"><input type="checkbox" data-ret="' + r[0] + '"' + (ST.ret[r[0]] ? ' checked' : '') + (bloque || !ST.cur ? ' disabled' : '') + '> ' + esc(r[1]) + '</label>';
    });
    h += '<div class="atl-mic"><textarea id="atl-free" rows="2" placeholder="' + (logo() ? 'Dis au graphiste ce que tu veux (ex. « sans le dôme », « plus sobre »)' : 'Autre chose ? (ex. « ajoute un rover au loin »)') + '"' + (ST.cur ? '' : ' disabled') + '>' + esc(ST.free) + '</textarea>' + micHtml('atl-free') + '</div>';
    h += '<div class="atl-prev">' + (logo() ? 'Coche tes demandes puis « Retoucher ce logo » en bas : le graphiste refait le logo avec toutes tes demandes. Chaque version reste dans l’historique.' : 'Coche tes retouches puis « Retoucher cette image » en bas : la nouvelle image combine toutes les retouches cochées. L’image d’avant reste dans l’historique.') + '</div></div>';
    R.innerHTML = h;
    var ch = $('atl-chat'); if (ch) ch.scrollTop = ch.scrollHeight;
    $('atl-back').onclick = function () { var i = ST.hist.indexOf(ST.cur); if (i > 0) { ST.cur = ST.hist[i - 1]; rendreCentre(); rendreDroite(); rendreHist(); } };
    wireMic(R, 'atl-free', function (t) { ST.free = (ST.free ? ST.free + ' ' : '') + t; var f2 = $('atl-free'); if (f2) f2.value = ST.free; majApply(); });
    R.querySelectorAll('[data-ret]').forEach(function (c) { c.onchange = function () { ST.ret[c.getAttribute('data-ret')] = c.checked; rendreDroite(); rendreBas(); }; });
    var f = $('atl-free'); f.oninput = function () { ST.free = f.value; majApply(); };
  }
  function majApply() { rendreBas(); }
  // ---------- Points 133 et 136 : le bouton unique, en bas ----------
  // « retouche » si une image est affichée et qu'au moins une retouche (ou la phrase libre) est demandée ; sinon « nouvelle ».
  function quoi() { return ST.cur && nbRet() ? 'retouche' : 'nouvelle'; }
  function libGo() {
    var n = ST.nb, q = quoi();
    if (logo()) return q === 'retouche' ? '✏️ Retoucher ce logo' + (n > 1 ? ' (4 versions)' : '') : n > 1 ? '🎲 Générer 4 logos (4 univers différents)' : '🎨 Générer 1 logo';
    return q === 'retouche' ? '✏️ Retoucher cette image' + (n > 1 ? ' (4 versions)' : '') : n > 1 ? '🎨 Générer 4 images' : '🎨 Générer 1 image';
  }
  function aideGo() {
    var q = quoi(), k = nbRet();
    if (q === 'retouche') return k + (logo() ? ' demande' : ' retouche') + (k > 1 ? 's' : '') + ' : ' + (logo() ? 'le logo affiché' : 'l’image affichée') + ' est retouché' + (logo() ? '' : 'e') + ' (l’ancienne version reste dans l’historique).';
    if (!logo() && !(ST.msg >= 0 || ST.own.trim())) return 'Choisis d’abord un message (étape 1, à gauche) ; coche des retouches à droite pour modifier l’image affichée.';
    return logo() ? 'Rien n’est coché à droite : nouveau logo d’après tes choix de gauche.' : 'Rien n’est coché à droite : nouvelle image d’après tes choix de gauche.';
  }
  function okGo() { return !ST.busy && (quoi() === 'retouche' || logo() || !!(ST.msg >= 0 || ST.own.trim())); }
  function rendreBas() {
    var B = $('atl-go-bar'); if (!B) return;
    var u = logo() ? ['1 logo', '4 logos'] : ['1 image', '4 images'];
    B.innerHTML = '<div class="atl-row"><span>Nombre :</span>' + [1, 4].map(function (n, i) { return '<button type="button" class="atl-chip' + (ST.nb === n ? ' on' : '') + '" data-nb="' + n + '">' + u[i] + '</button>'; }).join('') + '</div>' +
      '<button type="button" class="atl-btn" id="atl-go"' + (okGo() ? '' : ' disabled') + '>' + esc(libGo()) + ' ' + esc(prix(ST.nb)) + '</button><div class="atl-prev">' + esc(aideGo()) + '</div>';
    B.querySelectorAll('[data-nb]').forEach(function (x) { x.onclick = function () { ST.nb = Number(x.getAttribute('data-nb')); rendreBas(); }; });
    $('atl-go').onclick = function () { lancer(); };
  }
  function lancer() { return quoi() === 'retouche' ? retoucher(ST.nb) : generer(ST.nb); }
  function rendreHist() {
    var H = $('atl-hist');
    if (!ST.hist.length) { H.innerHTML = ''; return; }
    var l = ST.hist.slice().reverse().sort(function (a, b) { return (ST.pins[b.id] ? 1 : 0) - (ST.pins[a.id] ? 1 : 0); });
    H.innerHTML = l.map(function (it) {
      return '<div class="atl-th' + (ST.cur === it ? ' cur' : '') + (ST.pins[it.id] ? ' pin' : '') + '"><img src="' + it.url + '" data-h="' + it.id + '" title="' + esc(it.fr || '') + '">' +
        '<button type="button" data-pin="' + it.id + '" title="' + (ST.pins[it.id] ? 'Désépingler' : 'Épingler (reste en tête de l’historique)') + '">' + (ST.pins[it.id] ? '📌' : '📍') + '</button></div>';
    }).join('');
    H.querySelectorAll('[data-h]').forEach(function (x) { x.onclick = function () { ST.cur = byId(x.getAttribute('data-h')); rendreCentre(); rendreDroite(); rendreHist(); }; });
    H.querySelectorAll('[data-pin]').forEach(function (x) { x.onclick = function () { var id = x.getAttribute('data-pin'); ST.pins[id] = !ST.pins[id]; rendreHist(); }; });
  }
  function byId(id) { return ST.hist.filter(function (h) { return h.id === id; })[0] || null; }

  // ---------- Actions ----------
  function occupe(v, m) { ST.busy = v; if (m != null) status(m); rendreGauche(); rendreDroite(); rendreBas(); }
  function messages() {
    var a = A(), ct = TMErgo.cardTexts();
    if (!ct.description && !ct.effects.length && !ct.title) { status('Pose d’abord des icônes ou écris un titre : les messages partent de la carte.', true); return Promise.resolve(false); }
    occupe(true, 'Claude cherche 4 façons de suggérer l’effet de la carte…');
    var txt = 'Propose 4 façons TRÈS différentes de suggérer l’effet de cette carte en image : 4 « messages » à faire passer, chacun avec une scène différente. ' + a.iconicRule(4) +
      '"fr" = le message en 6 à 12 mots en français. "prompt" = la scène EN ANGLAIS (sujet, éléments clés), 30 à 60 mots, SANS cadrage, ambiance ni style (ils sont choisis à part), ' +
      'sans nom de jeu, de marque, d’auteur ni d’artiste, sans texte écrit dans l’image.';
    return a.callClaude('i', a.ask('i', ct, txt)).then(function (o) {
      var l = (o.j.ideas || []).filter(function (x) { return x && x.prompt; }).map(function (x) { return { fr: String(x.fr || ''), prompt: String(x.prompt) }; }).slice(0, 4);
      if (!l.length) throw new Error('Claude n’a pas proposé de message, réessaie.');
      ST.msgs = l; ST.msg = -1;
      occupe(false, 'Choisis un message (ou « Surprends-moi »).');
      return true;
    }).catch(function (e) { occupe(false); status((e && e.message) || String(e), true); return false; });
  }
  function surprendre(id) {
    var e = ETAPES.filter(function (x) { return x.id === id; })[0]; if (!e) return Promise.resolve();
    if (id === 'msg') {
      var pick = function () { if (ST.msgs.length) { ST.msg = Math.floor(Math.random() * ST.msgs.length); ST.own = ''; } rendreGauche(); };
      if (ST.msgs.length) { pick(); return Promise.resolve(); }
      return messages().then(function (ok) { if (ok) pick(); });
    }
    if (id === 'style') ST.s.style = Math.floor(Math.random() * A().STYLES.length);
    else e.cles.forEach(function (k) { ST.s[k] = rnd(CHOIX[k][1])[0]; });
    rendreGauche();
    return Promise.resolve();
  }
  function toutChoisir() {
    ['cadre', 'amb', 'style'].forEach(function (id) { surprendre(id); });
    return surprendre('msg').then(function () { if (ST.msg >= 0) status('Tout est choisi : relis la consigne, puis « Générer ».'); });
  }
  function cle() {
    var a = A(), k = a.keyOai();
    if (!k) { status('Ajoute ta clé API OpenAI dans ⚙️ Paramètres → Clés API.', true); a.openKeys(); }
    return k;
  }
  function ajouter(it) { ST.hist.push(it); ST.cur = it; if (!it.logo) A().galAdd(it); }
  function generer(n) {
    if (logo()) return genererLogo(n);
    var a = A(), key = cle(); if (!key || ST.busy) return Promise.resolve(false);
    var m = ST.msg >= 0 && ST.msgs[ST.msg] ? ST.msgs[ST.msg] : { fr: ST.own.trim(), prompt: ST.own.trim() }, p = consigne(), style = ST.s.style;
    occupe(true, n === 1 ? 'OpenAI dessine l’image (20 à 60 secondes)…' : 'OpenAI dessine les 4 variantes (20 à 60 secondes)…');
    var calls = []; for (var i = 0; i < n; i++) calls.push(a.drawOne(key, p).then(function (url) { ajouter({ id: uid(), url: url, fr: m.fr, prompt: p, style: style }); rendreHist(); }, function (e) { return e; }));
    return Promise.all(calls).then(function (r) {
      var bad = r.filter(function (x) { return x instanceof Error; });
      occupe(false, bad.length ? bad.length + ' image(s) en échec : ' + bad[0].message : (n === 1 ? 'Image prête.' : '4 variantes prêtes : clique dans l’historique pour comparer.'));
      if (bad.length) status($('atl-status').textContent, true);
      rendreCentre(); rendreHist();
      return !bad.length;
    });
  }
  // Retouche : OpenAI modifie l'image actuelle (images/edits) ; s'il refuse, on redessine avec la consigne modifiée.
  function lire(r) { return r.json().catch(function () { return {}; }).then(function (d) { return { res: r, d: d }; }); }
  function erreurOai(r) {
    var m = (r.d && r.d.error && r.d.error.message) || ('erreur ' + r.res.status);
    if (r.res.status === 401) m = 'clé OpenAI refusée'; else if (r.res.status === 429) m = 'limite ou crédit OpenAI atteint';
    else if (A().isSafetyMsg && A().isSafetyMsg(m)) m = A().SAFETY_FR;   // point 121 : message en français
    else m = 'OpenAI a refusé la demande (erreur ' + r.res.status + ' : ' + m + ')';
    var e = new Error(m); e.status = r.res.status; return e;
  }
  function editer(key, it, consigneRet) {
    var a = A(), lg = !!it.logo;
    return fetch(it.url).then(function (r) { return r.blob(); }).then(function (blob) {
      var fd = new FormData();
      fd.append('model', a.oaiModel()); fd.append('prompt', consigneRet); fd.append('image', blob, 'image.png');
      fd.append('size', lg ? '1024x1024' : a.artSize()); fd.append('n', '1'); fd.append('quality', a.oaiQuality());
      if (lg) { fd.append('background', 'transparent'); fd.append('output_format', 'png'); }
      return fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { authorization: 'Bearer ' + key }, body: fd }).then(lire);
    }).then(function (r) {
      if (!r.res.ok) throw erreurOai(r);
      var d0 = (r.d.data || [])[0] || {};
      if ((d0.b64_json || d0.url) && window.TMCost) TMCost.noter('images', a.priceOne() || TMCost.DEFAUT.images);
      var u = d0.b64_json ? 'data:image/png;base64,' + d0.b64_json : d0.url;
      if (!u) throw new Error('réponse sans image');
      return lg ? a.detourer(u) : u;
    });
  }
  // n = 1 ou 4 (réglage du bouton unique) : n retouches de la même image, en parallèle.
  function retoucher(n) {
    if (logo()) return retoucherLogo(n);
    n = n || 1;
    var a = A(), key = cle(), base = ST.cur; if (!key || !base || ST.busy) return Promise.resolve(false);
    var chg = RETOUCHES.filter(function (r) { return ST.ret[r[0]]; }), libs = chg.map(function (r) { return r[1].toLowerCase(); });
    var en = chg.map(function (r) { return r[2]; });
    if (ST.free.trim()) { en.push(ST.free.trim()); libs.push(ST.free.trim()); }
    if (!en.length) return Promise.resolve(false);
    var styleTxt = typeof base.style === 'number' && a.STYLES[base.style] ? a.STYLES[base.style][1] : '';
    var cEdit = 'Edit this card illustration. Keep the same subject, composition, art style and overall look, and apply only these changes: ' + en.join('; ') + '. ' + (a.artRules ? a.artRules() : a.ART_RULES);
    var cRedo = (base.prompt ? base.prompt.replace(/\. Art style:[\s\S]*$/, '') : (base.fr || 'the same scene')) + '. Changes: ' + en.join('; ') + '.' + (styleTxt ? ' Art style: ' + styleTxt + '.' : '') + ' ' + (a.artRules ? a.artRules() : a.ART_RULES);
    occupe(true, n === 1 ? 'OpenAI retouche l’image (20 à 60 secondes)…' : 'OpenAI fait 4 versions retouchées (20 à 60 secondes)…');
    var calls = []; for (var i = 0; i < n; i++) calls.push(editer(key, base, cEdit).catch(function (e) {
      if (e && (e.status === 401 || e.status === 429)) throw e;
      return a.drawOne(key, cRedo);
    }).then(function (url) {
      ajouter({ id: uid(), url: url, fr: (base.fr || '') + ' (retouchée : ' + libs.join(', ') + ')', prompt: cRedo, style: base.style });
      rendreHist();
    }, function (e) { return e instanceof Error ? e : new Error(String(e)); }));
    return Promise.all(calls).then(function (r) {
      var bad = r.filter(function (x) { return x instanceof Error; });
      if (bad.length < n) { ST.ret = {}; ST.free = ''; }
      occupe(false, bad.length ? bad.length + ' retouche(s) en échec : ' + bad[0].message : n === 1 ? 'Retouche prête. L’image d’avant est dans l’historique.' : '4 versions retouchées prêtes : clique dans l’historique pour comparer.');
      if (bad.length) status($('atl-status').textContent, true);
      rendreCentre(); rendreHist();
      return !bad.length;
    });
  }

  // ---------- Mode logo (point 87) ----------
  var ETAPES_LOGO = [
    { id: 'univers', titre: '2. Univers du graphiste', cles: ['style', 'shape', 'symbol'] },
    { id: 'couleurs', titre: '3. Couleurs et finition', cles: ['palette', 'detail'] },
    { id: 'nom', titre: '4. Le nom écrit', cles: ['font', 'namePos'] }
  ];
  function ouvrirLogo(it) {
    var a = A();
    if (ST.sig !== cardSig()) { var m = neuf('logo'); Object.keys(m).forEach(function (k) { ST[k] = m[k]; }); ST.sig = cardSig(); }
    if (!ST.name) ST.name = a.logoName();
    if (it && it.url) {
      var dej = ST.hist.filter(function (h) { return h.url === it.url; })[0];
      if (!dej) { dej = { id: uid(), url: it.url, fr: it.fr || '', prompt: it.prompt || '', p: it.p, logo: true }; ST.hist.push(dej); }
      ST.cur = dej; if (it.p) ST.lp = JSON.parse(JSON.stringify(it.p));
      if (it.withName != null) ST.withName = it.withName;
      if (it.name) ST.name = it.name;
    }
    if (!ST.lp) ST.lp = a.logoDraw(1, ST.withName)[0];
    $('atl-overlay').classList.remove('hidden');
    rendre();
  }
  function rendreGaucheLogo() {
    var a = A(), C = a.LOGO_CAT, b = ST.busy, h = '';
    h += '<button type="button" class="atl-btn alt" id="atl-all"' + (b ? ' disabled' : '') + ' title="Tire un univers de graphiste jamais vu ; tu n’as plus qu’à générer">✨ Tout choisir pour moi</button>';
    h += '<div class="atl-step"><h4>1. Le nom</h4><input type="text" id="atl-lname" placeholder="Nom de la corporation" value="' + esc(ST.name) + '">' +
      '<label class="atl-row" style="display:flex;gap:6px;align-items:center;cursor:pointer;"><input type="checkbox" id="atl-lwith" style="width:auto;margin:0;"' + (ST.withName ? ' checked' : '') + '> Nom écrit dans le logo (aucun autre texte)</label></div>';
    ETAPES_LOGO.forEach(function (e) {
      if (e.id === 'nom' && !ST.withName) return;
      h += '<div class="atl-step"><h4>' + esc(e.titre) + '<button type="button" class="atl-mini" data-lsur="' + e.id + '" title="Tirage au hasard">🎲 Surprends-moi</button></h4>';
      e.cles.forEach(function (k) {
        h += '<div class="atl-row"><span>' + esc(C[k][0]) + ' :</span>' + C[k][1].map(function (o, i) {
          if (o[2] && !ST.withName) return '';
          return '<button type="button" class="atl-chip' + (ST.lp[k] === i ? ' on' : '') + '" data-lc="' + k + '" data-v="' + i + '">' + esc(o[0]) + '</button>';
        }).join('') + '</div>';
      });
      h += '</div>';
    });
    h += '<div class="atl-prev"><b>Consigne :</b> ' + esc(a.logoLib(ST.lp)) + (ST.withName && ST.name ? ' · nom « ' + esc(ST.name) + ' »' : ' · sans texte') + ' · fond transparent</div>';
    var L = $('atl-left'); L.innerHTML = h;
    var nm = $('atl-lname'); nm.oninput = function () { ST.name = nm.value; }; nm.onchange = function () { rendreGauche(); };
    nm.addEventListener('keydown', function (e) { e.stopPropagation(); });
    $('atl-lwith').onchange = function () { ST.withName = $('atl-lwith').checked; if (!ST.withName && C.style[1][ST.lp.style][2]) ST.lp.style = 1; rendreGauche(); };
    L.querySelectorAll('[data-lc]').forEach(function (x) { x.onclick = function () { ST.lp[x.getAttribute('data-lc')] = Number(x.getAttribute('data-v')); rendreGauche(); }; });
    L.querySelectorAll('[data-lsur]').forEach(function (x) { x.onclick = function () {
      var e = ETAPES_LOGO.filter(function (y) { return y.id === x.getAttribute('data-lsur'); })[0], t = a.logoDraw(1, ST.withName)[0];
      e.cles.forEach(function (k) { ST.lp[k] = t[k]; }); rendreGauche();
    }; });
    $('atl-all').onclick = function () { ST.lp = a.logoDraw(1, ST.withName)[0]; rendreGauche(); status('Nouvel univers tiré : relis la consigne, puis « Générer ».'); };
    rendreBas();
  }
  function genererLogo(n) {
    var a = A(), key = cle(); if (!key || ST.busy) return Promise.resolve(false);
    var ct = TMErgo.cardTexts(), picks = n === 1 ? [ST.lp] : a.logoDraw(n, ST.withName && !!ST.name);
    occupe(true, n === 1 ? 'OpenAI dessine le logo (20 à 60 secondes)…' : 'OpenAI dessine 4 logos d’univers différents (20 à 60 secondes)…');
    var calls = picks.map(function (p) {
      var pr = a.logoPrompt(ST.name, ST.withName, ct, p);
      return a.drawOne(key, pr, '1024x1024', { transparent: true }).then(function (url) {
        ajouter({ id: uid(), url: url, fr: a.logoLib(p), prompt: pr, p: JSON.parse(JSON.stringify(p)), logo: true });
        ST.chat.push({ txt: 'Version ' + ST.hist.length + ' : ' + a.logoLib(p) + '.' });
        rendreHist();
      }, function (e) { return e; });
    });
    return Promise.all(calls).then(function (r) {
      var bad = r.filter(function (x) { return x instanceof Error; });
      occupe(false, bad.length ? bad.length + ' logo(s) en échec : ' + bad[0].message : (n === 1 ? 'Logo prêt.' : '4 logos prêts : clique dans l’historique pour comparer.'));
      if (bad.length) status($('atl-status').textContent, true);
      rendreCentre(); rendreHist();
      return !bad.length;
    });
  }
  function retoucherLogo(n) {
    n = n || 1;
    var a = A(), key = cle(), base = ST.cur; if (!key || !base || ST.busy) return Promise.resolve(false);
    var chg = RET_LOGO.filter(function (r) { return ST.ret[r[0]]; }), libs = chg.map(function (r) { return r[1].toLowerCase(); }), en = chg.map(function (r) { return r[2]; });
    if (ST.free.trim()) { en.push(ST.free.trim()); libs.push('« ' + ST.free.trim() + ' »'); }
    if (!en.length) return Promise.resolve(false);
    var keepTxt = ST.withName && ST.name ? 'Keep the company name "' + ST.name + '" spelled exactly like this, and no other text. ' : 'Keep it without any text. ';
    var cEdit = 'Edit this corporation logo like a professional graphic designer would after client feedback. Keep the same concept and overall style, and apply these requests (they may be written in French): ' + en.join('; ') + '. ' + keepTxt + 'Transparent background, only the logo itself.';
    var cRedo = (base.prompt || '') + ' Client feedback to apply (may be in French): ' + en.join('; ') + '. ' + keepTxt;
    ST.chat.push({ toi: true, txt: libs.join(', ') });
    occupe(true, n === 1 ? 'Le graphiste retravaille le logo (20 à 60 secondes)…' : 'Le graphiste fait 4 versions retravaillées (20 à 60 secondes)…');
    var calls = []; for (var i = 0; i < n; i++) calls.push(editer(key, base, cEdit).catch(function (e) {
      if (e && (e.status === 401 || e.status === 429)) throw e;
      return a.drawOne(key, cRedo, '1024x1024', { transparent: true });
    }).then(function (url) {
      ajouter({ id: uid(), url: url, fr: (base.fr || '') + ' (retravaillé : ' + libs.join(', ') + ')', prompt: cRedo, p: base.p, logo: true });
      rendreHist();
    }, function (e) { return e instanceof Error ? e : new Error(String(e)); }));
    return Promise.all(calls).then(function (r) {
      var bad = r.filter(function (x) { return x instanceof Error; });
      if (bad.length) ST.chat.push({ txt: 'Échec : ' + bad[0].message });
      if (bad.length < n) {
        ST.chat.push({ txt: n === 1 ? 'Voilà la version ' + ST.hist.length + '. La précédente reste dans l’historique (↶ Version précédente).' : 'Voilà ' + (n - bad.length) + ' nouvelles versions. Les précédentes restent dans l’historique.' });
        ST.ret = {}; ST.free = '';
      }
      occupe(false, bad.length ? bad.length + ' version(s) en échec : ' + bad[0].message : n === 1 ? 'Nouvelle version prête.' : '4 nouvelles versions prêtes : clique dans l’historique pour comparer.');
      if (bad.length) status($('atl-status').textContent, true);
      rendreCentre(); rendreHist();
      return !bad.length;
    });
  }

  window.TMAtelier = { open: open, retouches: RETOUCHES, retouchesLogo: RET_LOGO, choix: CHOIX, generer: generer, retoucher: retoucher, surprendre: surprendre, toutChoisir: toutChoisir, lancer: lancer };
  Object.defineProperty(window.TMAtelier, 'state', { get: function () { return ST; } });
})();
