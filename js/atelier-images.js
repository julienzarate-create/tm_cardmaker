// Point 15 (13 décembre, validé par Julien) : « Atelier d'images ».
// Grande fenêtre ouverte par « ✏️ Peaufiner » sous une vignette (ou par « 🖼️ Atelier d'images ») :
//  - à gauche, l'assistant en étapes (message, sujet et cadrage, ambiance, style) avec « Surprends-moi » et « Tout choisir pour moi » ;
//  - au centre, l'image en grand, avec l'aperçu du cadre de la carte posé dessus ;
//  - à droite, les retouches cumulables (les opposées s'excluent), une phrase libre et « Appliquer (n retouches) » avec le prix ;
//  - en bas, l'historique et les images épinglées ; « Mettre sur la carte » pose l'image choisie.
// Les vignettes de la colonne restent pour les premières propositions. Fermer la fenêtre ne perd rien (même carte).
(function () {
  'use strict';
  function A() { return window.TMAssist && TMAssist.img; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(id) { return document.getElementById(id); }

  // Choix des étapes 2 et 3 : [clé, libellé, consigne en anglais pour le générateur].
  var CHOIX = {
    subject: ['Sujet', [['one', 'Un seul sujet', 'a single main subject'], ['two', 'Deux sujets', 'two main subjects that interact']]],
    plan: ['Plan', [['large', 'Plan large', 'wide shot'], ['medium', 'Plan moyen', 'medium shot'], ['close', 'Gros plan', 'close-up on the subject, still keeping the safe margins']]],
    pos: ['Position', [['left', 'À gauche', 'main subject in the left third'], ['center', 'Au centre', 'main subject centered'], ['right', 'À droite', 'main subject in the right third']]],
    light: ['Lumière', [['day', 'Jour', 'bright daylight'], ['dawn', 'Aube', 'soft dawn light'], ['dusk', 'Crépuscule', 'warm dusk light with long shadows'], ['night', 'Nuit', 'night scene lit by artificial lights'], ['dust', 'Tempête de poussière', 'hazy dust storm atmosphere']]],
    color: ['Couleurs', [['mars', 'Rouge martien', 'dominant rusty red and orange Martian palette'], ['blue', 'Bleu froid', 'dominant cold blue palette'], ['green', 'Vert vivant', 'dominant lush green palette'], ['gold', 'Doré', 'dominant warm golden palette']]],
    detail: ['Détail', [['simple', 'Épuré', 'minimal details, clean simple shapes'], ['normal', 'Normal', 'moderate level of detail'], ['rich', 'Riche', 'rich detailed scenery, the subject stays clear']]]
  };
  var ETAPES = [
    { id: 'msg', titre: '1. Le message à faire passer' },
    { id: 'cadre', titre: '2. Sujet et cadrage', cles: ['subject', 'plan', 'pos'] },
    { id: 'amb', titre: '3. Ambiance', cles: ['light', 'color', 'detail'] },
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
    ['calme', 'Fond plus calme', 'calmer, less busy background', '']
  ];
  var DEFAUT = { subject: 'one', plan: 'large', pos: 'center', light: 'day', color: 'mars', detail: 'normal', style: 0 };
  var ST = { cur: null, hist: [], pins: {}, msgs: [], msg: -1, own: '', s: JSON.parse(JSON.stringify(DEFAUT)), ret: {}, free: '', busy: false, vue: 'carte', sig: null, n: 0 };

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
    o.innerHTML = '<div class="modal"><h3>🖼️ Atelier d’images</h3>' +
      '<div class="atl-grid"><div class="atl-col" id="atl-left"></div><div class="atl-mid" id="atl-mid"></div><div class="atl-col" id="atl-right"></div></div>' +
      '<div id="atl-status" class="atl-status"></div><div class="atl-hist" id="atl-hist"></div>' +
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
      '.atl-th button { position: absolute; top: 2px; right: 2px; font-size: 10px; padding: 0 3px; background: #000a; color: #fff; border: 1px solid var(--border); border-radius: 3px; cursor: pointer; }'
    ].join('\n');
    document.head.appendChild(css);
    $('atl-close').onclick = function () { o.classList.add('hidden'); };
    $('atl-use').onclick = function () { if (!ST.cur) return; A().useImage(ST.cur); status('Image mise sur la carte (Ctrl+Z pour annuler).'); };
  }
  function open(it) {
    if (!A()) return;
    bati();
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
  function rendre() { rendreGauche(); rendreCentre(); rendreDroite(); rendreHist(); }
  function chips(k) {
    var c = CHOIX[k];
    return '<div class="atl-row"><span>' + esc(c[0]) + ' :</span>' + c[1].map(function (o) {
      return '<button type="button" class="atl-chip' + (ST.s[k] === o[0] ? ' on' : '') + '" data-ch="' + k + '" data-v="' + o[0] + '">' + esc(o[1]) + '</button>';
    }).join('') + '</div>';
  }
  function surprise(id) { return '<button type="button" class="atl-mini" data-sur="' + id + '" title="Claude choisit pour toi">🎲 Surprends-moi</button>'; }
  function rendreGauche() {
    var a = A(), b = ST.busy, h = '';
    h += '<button type="button" class="atl-btn alt" id="atl-all"' + (b ? ' disabled' : '') + ' title="Remplit toutes les étapes d’un coup ; tu n’as plus qu’à générer">✨ Tout choisir pour moi</button>';
    ETAPES.forEach(function (e) {
      h += '<div class="atl-step"><h4>' + esc(e.titre) + surprise(e.id) + '</h4>';
      if (e.id === 'msg') {
        if (!ST.msgs.length) h += '<button type="button" class="atl-mini" id="atl-msgs"' + (b ? ' disabled' : '') + '>💡 Proposer des messages ' + esc(prixIdees()) + '</button>';
        ST.msgs.forEach(function (m, i) { h += '<button type="button" class="atl-chip atl-msg' + (ST.msg === i ? ' on' : '') + '" data-msg="' + i + '">' + esc(m.fr) + '</button>'; });
        if (ST.msgs.length) h += '<button type="button" class="atl-mini" id="atl-msgs"' + (b ? ' disabled' : '') + '>💡 Autres messages ' + esc(prixIdees()) + '</button>';
        h += '<input type="text" id="atl-own" placeholder="… ou écris ton idée" value="' + esc(ST.own) + '">';
      } else if (e.id === 'style') {
        h += '<select id="atl-style">' + a.STYLES.map(function (s, i) { return '<option value="' + i + '"' + (ST.s.style === i ? ' selected' : '') + '>' + esc(s[0]) + '</option>'; }).join('') + '</select>';
      } else e.cles.forEach(function (k) { h += chips(k); });
      h += '</div>';
    });
    h += '<div class="atl-prev"><b>Consigne :</b> ' + esc(apercu()) + '</div>';
    var ok = !!(ST.msg >= 0 || ST.own.trim()) && !b;
    h += '<button type="button" class="atl-btn" id="atl-gen1"' + (ok ? '' : ' disabled') + '>🎨 Générer 1 image ' + esc(prix(1)) + '</button>';
    h += '<button type="button" class="atl-btn alt" id="atl-gen4"' + (ok ? '' : ' disabled') + '>🎨 Générer 4 variantes ' + esc(prix(4)) + '</button>';
    var L = $('atl-left'); L.innerHTML = h;
    L.querySelectorAll('[data-ch]').forEach(function (x) { x.onclick = function () { ST.s[x.getAttribute('data-ch')] = x.getAttribute('data-v'); rendreGauche(); }; });
    L.querySelectorAll('[data-msg]').forEach(function (x) { x.onclick = function () { var i = Number(x.getAttribute('data-msg')); ST.msg = ST.msg === i ? -1 : i; rendreGauche(); }; });
    L.querySelectorAll('[data-sur]').forEach(function (x) { x.onclick = function () { surprendre(x.getAttribute('data-sur')); }; });
    var own = $('atl-own'); own.oninput = function () { ST.own = own.value; if (own.value.trim()) ST.msg = -1; majBoutons(); };
    own.onchange = function () { rendreGauche(); };
    $('atl-style').onchange = function () { ST.s.style = Number($('atl-style').value); rendreGauche(); };
    var ms = $('atl-msgs'); if (ms) ms.onclick = function () { messages(); };
    $('atl-all').onclick = function () { toutChoisir(); };
    $('atl-gen1').onclick = function () { generer(1); };
    $('atl-gen4').onclick = function () { generer(4); };
  }
  function majBoutons() {
    var ok = !!(ST.msg >= 0 || ST.own.trim()) && !ST.busy;
    ['atl-gen1', 'atl-gen4'].forEach(function (id) { var b = $(id); if (b) b.disabled = !ok; });
  }
  function lib(k) { var o = CHOIX[k][1].filter(function (x) { return x[0] === ST.s[k]; })[0]; return o || CHOIX[k][1][0]; }
  function apercu() {
    var m = ST.msg >= 0 && ST.msgs[ST.msg] ? ST.msgs[ST.msg].fr : ST.own.trim() || '(choisis un message)';
    return m + ' · ' + ['subject', 'plan', 'pos'].map(function (k) { return lib(k)[1].toLowerCase(); }).join(', ') + ' · ' +
      ['light', 'color', 'detail'].map(function (k) { return lib(k)[1].toLowerCase(); }).join(', ') + ' · style ' + A().STYLES[ST.s.style][0] + ' · marge de 15 à 20 % sur chaque bord';
  }
  function consigne() {
    var a = A(), m = ST.msg >= 0 && ST.msgs[ST.msg] ? ST.msgs[ST.msg].prompt : ST.own.trim();
    return m + '. Composition: ' + ['subject', 'plan', 'pos'].map(function (k) { return lib(k)[2]; }).join(', ') + '. Mood: ' +
      ['light', 'color', 'detail'].map(function (k) { return lib(k)[2]; }).join(', ') + '. Art style: ' + a.STYLES[ST.s.style][1] + '. ' + a.ART_RULES;
  }
  function rendreCentre() {
    var M = $('atl-mid');
    if (!ST.cur) { M.innerHTML = '<div class="atl-empty">Aucune image pour l’instant.<br>Suis les étapes à gauche, puis « Générer ».</div>'; return; }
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
    var avecCadre = ST.vue === 'carte' && win && fr;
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
    var R = $('atl-right'), b = ST.busy, h = '<div class="atl-step atl-ret"><h4>Retouches cumulables</h4>';
    if (!ST.cur) h += '<div class="atl-prev">Choisis ou génère d’abord une image.</div>';
    RETOUCHES.forEach(function (r) {
      var bloque = r[3] && RETOUCHES.some(function (o) { return o[0] !== r[0] && o[3] === r[3] && ST.ret[o[0]]; });
      h += '<label class="' + (bloque ? 'off' : '') + '" title="' + (bloque ? 'Opposée à une retouche déjà cochée' : '') + '"><input type="checkbox" data-ret="' + r[0] + '"' + (ST.ret[r[0]] ? ' checked' : '') + (bloque || !ST.cur ? ' disabled' : '') + '> ' + esc(r[1]) + '</label>';
    });
    h += '<textarea id="atl-free" rows="2" placeholder="Autre chose ? (ex. « ajoute un rover au loin »)"' + (ST.cur ? '' : ' disabled') + '>' + esc(ST.free) + '</textarea>';
    var n = nbRet();
    h += '<button type="button" class="atl-btn" id="atl-apply"' + (n && ST.cur && !b ? '' : ' disabled') + '>Appliquer (' + n + ' retouche' + (n > 1 ? 's' : '') + ') ' + esc(prix(1)) + '</button>';
    h += '<div class="atl-prev">Une seule nouvelle image combine toutes les retouches cochées. L’image d’avant reste dans l’historique.</div></div>';
    R.innerHTML = h;
    R.querySelectorAll('[data-ret]').forEach(function (c) { c.onchange = function () { ST.ret[c.getAttribute('data-ret')] = c.checked; rendreDroite(); }; });
    var f = $('atl-free'); f.oninput = function () { ST.free = f.value; var ap = $('atl-apply'), k = nbRet(); ap.disabled = !(k && ST.cur && !ST.busy); ap.textContent = 'Appliquer (' + k + ' retouche' + (k > 1 ? 's' : '') + ') ' + prix(1); };
    $('atl-apply').onclick = function () { retoucher(); };
  }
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
  function occupe(v, m) { ST.busy = v; if (m != null) status(m); rendreGauche(); rendreDroite(); }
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
  function ajouter(it) { ST.hist.push(it); ST.cur = it; A().galAdd(it); }
  function generer(n) {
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
    var e = new Error(m); e.status = r.res.status; return e;
  }
  function editer(key, it, consigneRet) {
    var a = A();
    return fetch(it.url).then(function (r) { return r.blob(); }).then(function (blob) {
      var fd = new FormData();
      fd.append('model', a.oaiModel()); fd.append('prompt', consigneRet); fd.append('image', blob, 'image.png');
      fd.append('size', a.artSize()); fd.append('n', '1'); fd.append('quality', a.oaiQuality());
      return fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { authorization: 'Bearer ' + key }, body: fd }).then(lire);
    }).then(function (r) {
      if (!r.res.ok) throw erreurOai(r);
      var d0 = (r.d.data || [])[0] || {};
      if ((d0.b64_json || d0.url) && window.TMCost) TMCost.noter('images', a.priceOne() || TMCost.DEFAUT.images);
      if (d0.b64_json) return 'data:image/png;base64,' + d0.b64_json;
      if (d0.url) return d0.url;
      throw new Error('réponse sans image');
    });
  }
  function retoucher() {
    var a = A(), key = cle(), base = ST.cur; if (!key || !base || ST.busy) return Promise.resolve(false);
    var chg = RETOUCHES.filter(function (r) { return ST.ret[r[0]]; }), libs = chg.map(function (r) { return r[1].toLowerCase(); });
    var en = chg.map(function (r) { return r[2]; });
    if (ST.free.trim()) { en.push(ST.free.trim()); libs.push(ST.free.trim()); }
    if (!en.length) return Promise.resolve(false);
    var styleTxt = typeof base.style === 'number' && a.STYLES[base.style] ? a.STYLES[base.style][1] : '';
    var cEdit = 'Edit this card illustration. Keep the same subject, composition, art style and overall look, and apply only these changes: ' + en.join('; ') + '. ' + a.ART_RULES;
    var cRedo = (base.prompt ? base.prompt.replace(/\. Art style:[\s\S]*$/, '') : (base.fr || 'the same scene')) + '. Changes: ' + en.join('; ') + '.' + (styleTxt ? ' Art style: ' + styleTxt + '.' : '') + ' ' + a.ART_RULES;
    occupe(true, 'OpenAI retouche l’image (20 à 60 secondes)…');
    return editer(key, base, cEdit).catch(function (e) {
      if (e && (e.status === 401 || e.status === 429)) throw e;
      return a.drawOne(key, cRedo);
    }).then(function (url) {
      ajouter({ id: uid(), url: url, fr: (base.fr || '') + ' (retouchée : ' + libs.join(', ') + ')', prompt: cRedo, style: base.style });
      ST.ret = {}; ST.free = '';
      occupe(false, 'Retouche prête. L’image d’avant est dans l’historique.');
      rendreCentre(); rendreHist();
      return true;
    }).catch(function (e) { occupe(false); status((e && e.message) || String(e), true); return false; });
  }

  window.TMAtelier = { open: open, state: ST, retouches: RETOUCHES, choix: CHOIX, generer: generer, retoucher: retoucher, surprendre: surprendre, toutChoisir: toutChoisir };
})();
