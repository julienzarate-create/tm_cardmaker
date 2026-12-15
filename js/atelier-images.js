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
// Point 142 (14 décembre) : refonte de l'Atelier d'images :
//  1. cadrage en direct dans « Aperçu dans le cadre de la carte » : glisser pour déplacer, molette ou −/+ pour zoomer ;
//     ce cadrage est appliqué tel quel par « Mettre sur la carte » ;
//  2. « 🧩 Remplir les zones vides » : OpenAI prolonge l'image (édition avec masque) là où le cadre est vide ; l'originale
//     reste dans l'historique ;
//  3. retouche par zone (vue « Image seule ») : sélectionner une zone, puis la changer, enlever l'élément ou la garder
//     en changeant le reste ;
//  4. variation subtile ou forte, image de référence de style (étape 4), remix (nouvelle consigne, même image) ;
//  5. un seul bouton « Générer » : le nombre d'images est un réglage (1, 2 ou 4), le coût est écrit sur le bouton.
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
  var DEFAUT = { subject: 'one', plan: 'large', angle: 'eye', scale: 'humaine', pos: 'center', light: 'day', atmo: 'sujet', color: 'sujet', detail: 'normal', styles: ['charte'], mix: false };
  function neuf(mode) { return { mode: mode, cur: null, hist: [], pins: {}, msgs: [], msg: -1, own: '', s: JSON.parse(JSON.stringify(DEFAUT)), ret: {}, free: '', nb: 1, busy: false, vue: 'carte', sig: null, n: 0, chat: [], lp: null, name: '', withName: true,
    zone: null, zAct: 'changer', zSel: false, vari: '', ref: null, refNom: '', remix: '', cmp: false, split: 50, vgBusy: '' }; }
  // Point 142 : actions possibles sur une zone sélectionnée, variations.
  var ZONE_ACT = [['changer', 'Changer cette zone'], ['enlever', 'Enlever l’élément'], ['garder', 'Garder la zone, changer le reste']];
  var VARI = [['', 'Aucune'], ['subtile', 'Subtile'], ['forte', 'Forte']];
  var NB = [1, 2, 4];
  var ST_IMG = neuf('image'), ST_LOGO = neuf('logo'), ST = ST_IMG;
  function logo() { return ST.mode === 'logo'; }
  function retList() { return logo() ? RET_LOGO : RETOUCHES; }

  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function cardSig() { var b = window.aLayers && aLayers.dragdropdiv0; return b || null; }
  function uid() { ST.n++; return 'a' + ST.n; }
  function status(m, err) { var e = $('atl-status'); if (e) { e.textContent = m || ''; e.className = 'atl-status' + (err ? ' err' : ''); } }
  function prix(n) { var a = A(), p = a.priceOne(); return p != null ? '≈ ' + a.fmtUsd(p * n) : ''; }
  function prixVg(n) { var a = A(), p = a.oaiModel && /flare/.test(a.oaiModel()) ? 0.006 : 0.013; return '≈ ' + a.fmtUsd(p * n); }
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
      '.atl-tools { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; justify-content: center; margin: 0 0 6px; }',
      '.atl-zoom { min-width: 48px; color: var(--muted); font-size: 11px; } .atl-fill { border-color: var(--rust); }',
      '.atl-mid canvas.atl-move { cursor: grab; touch-action: none; } .atl-mid canvas.atl-cross { cursor: crosshair; touch-action: none; }',
      '.atl-vgs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; max-height: 330px; overflow-y: auto; margin: 4px 0; }',
      '.atl-vg { display: flex; flex-direction: column; border: 2px solid var(--border); border-radius: 5px; overflow: hidden; cursor: pointer; background: #0a1828; font-size: 10px; line-height: 1.2; }',
      '.atl-vg.on { border-color: var(--gold); } .atl-vg span { padding: 3px 4px; } #atl-overlay .atl-vg input[type=checkbox] { width: auto; margin: 0 2px 0 0; vertical-align: middle; accent-color: var(--gold); }',
      '.atl-vg .vg-img, .atl-vg .vg-ph { display: block; width: 100%; aspect-ratio: 1 / 1; object-fit: cover; } .atl-vg .vg-ph { display: flex; align-items: center; justify-content: center; font-size: 30px; }',
      '.atl-dpi { font-size: 12px; color: var(--muted); } .atl-up { border-color: #8a63d2; } #atl-split { width: 140px; }',
      '.atl-gardes { display: flex; gap: 6px; align-items: center; flex: 0 0 auto; padding-left: 10px; border-left: 1px solid var(--border); font-size: 11px; color: var(--muted); }',
      '.atl-gardes img { height: 50px; border-radius: 4px; cursor: pointer; background: #fff linear-gradient(45deg, #ddd 25%, transparent 25%, transparent 75%, #ddd 75%) 0 0 / 10px 10px; }',
      '.atl-ref { height: 34px; vertical-align: middle; border-radius: 3px; border: 1px solid var(--border); }',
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
    if (ST.sig !== cardSig()) { var m0 = neuf('image'); Object.keys(m0).forEach(function (k) { ST[k] = m0[k]; }); ST.sig = cardSig(); }
    if (it && it.url) {
      var dej = ST.hist.filter(function (h) { return h.url === it.url; })[0];
      if (!dej) { dej = { id: uid(), url: it.url, fr: it.fr || '', prompt: it.prompt || '', style: it.style != null ? it.style : 'charte', styles: it.styles, agr: it.agr, src0: it.src0 }; ST.hist.push(dej); }
      ST.cur = dej;
      // Point 143 : les styles de l'image ouverte sont cochés (s'ils existent encore dans la liste).
      var ids0 = (dej.styles || [dej.style]).filter(function (x) { return typeof x === 'string' && A().STYLES.some(function (st) { return st[2] === x; }); });
      if (ids0.length) ST.s.styles = ids0;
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
        // Point 143 : vignettes cochables, plusieurs styles possibles.
        h += '<div class="atl-vgs">' + a.STYLES.map(function (st) {
          var on = ST.s.styles.indexOf(st[2]) >= 0;
          return '<label class="atl-vg' + (on ? ' on' : '') + '" title="' + esc(st[0]) + '">' + a.vignetteHtml(st) + '<span><input type="checkbox" data-sty="' + st[2] + '"' + (on ? ' checked' : '') + '> ' + esc(st[0]) + '</span></label>';
        }).join('') + '</div>';
        var nbS = ST.s.styles.length;
        if (nbS > 1) h += '<div class="atl-row"><span>' + nbS + ' styles cochés :</span><button type="button" class="atl-chip' + (!ST.s.mix ? ' on' : '') + '" data-mix="0" title="Chaque image prend un des styles cochés, à tour de rôle">Un style par image</button>' +
          '<button type="button" class="atl-chip' + (ST.s.mix ? ' on' : '') + '" data-mix="1" title="Chaque image mélange tous les styles cochés">Styles mélangés</button></div>';
        var manq = a.vignettesManquantes().length;
        if (manq) h += '<div class="atl-prev">Vignettes d’exemple : ' + (ST.vgBusy ? ST.vgBusy : '<button type="button" class="atl-mini" id="atl-vg-make" title="Dessine une seule fois les vignettes manquantes (même sujet pour tous les styles, qualité basse), gardées dans ce navigateur">🎨 Créer les ' + manq + ' vignettes d’exemple ' + esc(prixVg(manq)) + '</button>') + '</div>';
        // Point 142 : image de référence de style (seulement le style : couleurs, touche, rendu ; jamais son contenu).
        h += '<div class="atl-row"><span>Référence de style :</span>' + (ST.ref ? '<img class="atl-ref" src="' + ST.ref + '" alt=""> ' + esc(ST.refNom) + ' <button type="button" class="atl-mini" id="atl-ref-del" title="Ne plus utiliser cette image">✕</button>'
          : '<label class="atl-mini" style="display:inline-block">📎 Choisir une image<input type="file" id="atl-ref" accept="image/*" style="display:none"></label>') + '</div>' +
          (ST.ref ? '<div class="atl-prev">Les nouvelles images copient seulement le style de cette image (couleurs, touche, rendu), jamais son sujet.</div>' : '');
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
    L.querySelectorAll('[data-sty]').forEach(function (x) { x.onchange = function () {
      var id = x.getAttribute('data-sty'), l = ST.s.styles.filter(function (y) { return y !== id; });
      if (x.checked) l.push(id);
      ST.s.styles = l.length ? l : [id];   // au moins un style coché
      rendreGauche();
    }; });
    L.querySelectorAll('[data-mix]').forEach(function (x) { x.onclick = function () { ST.s.mix = x.getAttribute('data-mix') === '1'; rendreGauche(); }; });
    var vg = $('atl-vg-make'); if (vg) vg.onclick = function () {
      ST.vgBusy = 'création… 0 / ' + a.vignettesManquantes().length; rendreGauche();
      a.creerVignettes(function (k, n, e) { ST.vgBusy = 'création… ' + k + ' / ' + n; if (e) status('Vignette en échec : ' + (e.message || e), true); rendreGauche(); })
        .then(function () { ST.vgBusy = ''; rendreGauche(); status('Vignettes d’exemple prêtes.'); }, function (e) { ST.vgBusy = ''; rendreGauche(); status((e && e.message) || String(e), true); });
    };
    var rf = $('atl-ref'); if (rf) rf.onchange = function () {
      var f = rf.files && rf.files[0]; if (!f) return;
      var fr = new FileReader(); fr.onload = function () { reduire(fr.result, 1024).then(function (u) { ST.ref = u; ST.refNom = f.name; rendreGauche(); }); }; fr.readAsDataURL(f);
    };
    var rd = $('atl-ref-del'); if (rd) rd.onclick = function () { ST.ref = null; ST.refNom = ''; rendreGauche(); };
    var ms = $('atl-msgs'); if (ms) ms.onclick = function () { messages(); };
    $('atl-all').onclick = function () { toutChoisir(); };
    rendreBas();
  }
  function majBoutons() { rendreBas(); }
  function lib(k) { var o = CHOIX[k][1].filter(function (x) { return x[0] === ST.s[k]; })[0]; return o || CHOIX[k][1][0]; }
  function apercu() {
    var m = ST.msg >= 0 && ST.msgs[ST.msg] ? ST.msgs[ST.msg].fr : ST.own.trim() || '(choisis un message)';
    return m + ' · ' + ['subject', 'plan', 'angle', 'scale', 'pos'].map(function (k) { return lib(k)[1].toLowerCase(); }).join(', ') + ' · ' +
      ['light', 'atmo', 'color', 'detail'].map(function (k) { return lib(k)[1].toLowerCase(); }).join(', ') + ' · style ' + ST.s.styles.map(A().styleName).join(ST.s.mix ? ' + ' : ' / ') + (ST.s.styles.length > 1 ? (ST.s.mix ? ' (mélangés)' : ' (un par image)') : '') + (ST.ref ? ' (d’après l’image de référence)' : '') + ' · marge de 15 à 20 % sur chaque bord';
  }
  // Point 143 : styles de l'image n° i d'une série (un par image à tour de rôle, ou tous mélangés).
  function stylesImage(i) { var l = ST.s.styles; return ST.s.mix || l.length < 2 ? l.slice() : [l[i % l.length]]; }
  function consigne(sty) {
    var a = A(), m = ST.msg >= 0 && ST.msgs[ST.msg] ? ST.msgs[ST.msg].prompt : ST.own.trim();
    return m + '. Composition: ' + ['subject', 'plan', 'angle', 'scale', 'pos'].map(function (k) { return lib(k)[2]; }).join(', ') + '. Mood: ' +
      ['light', 'atmo', 'color', 'detail'].map(function (k) { return lib(k)[2]; }).join(', ') + '. Art style: ' + a.stylesText(sty || stylesImage(0)) + '. ' + (a.artRules ? a.artRules() : a.ART_RULES);
  }
  function rendreCentre() {
    var M = $('atl-mid');
    if (!ST.cur) { M.innerHTML = '<div class="atl-empty">Aucune ' + (logo() ? 'version du logo' : 'image') + ' pour l’instant.<br>Suis les étapes à gauche, puis « Générer ».</div>'; return; }
    if (logo()) {
      M.innerHTML = '<div class="atl-prev">Fond transparent (damier) : seul le dessin est posé sur la carte.</div><canvas id="atl-canvas" class="atl-damier"></canvas><div class="atl-prev">' + esc(ST.cur.fr || '') + '</div>';
      dessiner(); return;
    }
    var h = '<div class="atl-vues"><button type="button" class="atl-chip' + (ST.vue === 'carte' ? ' on' : '') + '" data-vue="carte">Aperçu dans le cadre de la carte</button>' +
      '<button type="button" class="atl-chip' + (ST.vue === 'image' ? ' on' : '') + '" data-vue="image">Image seule (marges de 15-20 % en pointillés)</button></div>';
    if (ST.vue === 'carte') {
      // Point 142.1 et 142.2 : cadrage en direct et « Remplir les zones vides ».
      var c = cad(ST.cur);
      h += '<div class="atl-tools"><button type="button" class="atl-mini" id="atl-zm" title="Dézoomer">🔍 −</button><span class="atl-zoom" id="atl-zv">' + Math.round(c.z * 100) + ' %</span>' +
        '<button type="button" class="atl-mini" id="atl-zp" title="Zoomer">🔍 +</button><button type="button" class="atl-mini" id="atl-z0" title="L’image couvre juste le cadre, centrée">↺ Recentrer</button>' +
        '<button type="button" class="atl-mini atl-fill" id="atl-fill"' + (ST.busy ? ' disabled' : '') + ' title="OpenAI prolonge l’image dans les zones vides du cadre (l’originale reste dans l’historique)">🧩 Remplir les zones vides ' + esc(prix(1)) + '</button></div>' +
        // Point 148 : qualité d'impression de l'image cadrée et agrandissement par IA (dans le navigateur, gratuit).
        '<div class="atl-tools"><span class="atl-dpi" id="atl-dpi">… dpi</span>' +
        '<button type="button" class="atl-mini atl-up" id="atl-up"' + (ST.busy ? ' disabled' : '') + ' title="Une IA d’agrandissement (ESRGAN) tourne dans ton navigateur : même image, cadrage gardé, détails fins reconstitués, jusqu’à 400 dpi. Gratuit, sans clé ; le modèle se télécharge la 1re fois. L’originale reste dans l’historique.">🔬 Améliorer la résolution (400 dpi)</button>' +
        (ST.cur.agr ? '<button type="button" class="atl-chip' + (ST.cmp ? ' on' : '') + '" id="atl-cmp" title="Curseur avant / après sur l’image">↔ Avant / après</button>' +
          (ST.cmp ? '<input type="range" id="atl-split" min="0" max="100" value="' + ST.split + '" title="Glisse : à gauche l’originale, à droite l’agrandie">' : '') +
          '<button type="button" class="atl-mini" id="atl-orig" title="Revenir à l’image d’origine (elle est dans l’historique)">↩ Originale</button>' : '') + '</div>';
    } else {
      h += '<div class="atl-tools"><button type="button" class="atl-chip' + (ST.zSel ? ' on' : '') + '" id="atl-zsel" title="Trace un rectangle sur l’image à la souris">✂️ Sélectionner une zone</button>' +
        (ST.zone ? '<button type="button" class="atl-mini" id="atl-zdel">✕ Effacer la zone</button>' : '') + '</div>';
    }
    h += '<canvas id="atl-canvas"' + (ST.vue === 'carte' ? ' class="atl-move"' : ST.zSel ? ' class="atl-cross"' : '') + '></canvas>';
    h += '<div class="atl-prev">' + (ST.vue === 'carte' ? 'Glisse l’image pour la déplacer, molette pour zoomer ou dézoomer : « Mettre sur la carte » garde ce cadrage. ' : ST.zSel ? 'Trace un rectangle autour de l’élément, puis choisis quoi en faire à droite. ' : '') + esc(ST.cur.fr || '') + '</div>';
    M.innerHTML = h;
    M.querySelectorAll('[data-vue]').forEach(function (x) { x.onclick = function () { ST.vue = x.getAttribute('data-vue'); rendreCentre(); }; });
    var cv = $('atl-canvas');
    if (ST.vue === 'carte') {
      var zoom = function (f) { var c2 = cad(ST.cur); c2.z = Math.max(0.3, Math.min(5, Math.round(c2.z * f * 1000) / 1000)); majZoom(); };
      $('atl-zm').onclick = function () { zoom(1 / 1.1); };
      $('atl-zp').onclick = function () { zoom(1.1); };
      $('atl-z0').onclick = function () { ST.cur.cad = { z: 1, dx: 0, dy: 0 }; majZoom(); };
      $('atl-fill').onclick = function () { remplir(); };
      $('atl-up').onclick = function () { ameliorer(); };
      var cm = $('atl-cmp'); if (cm) cm.onclick = function () { ST.cmp = !ST.cmp; rendreCentre(); };
      var sp = $('atl-split'); if (sp) sp.oninput = function () { ST.split = Number(sp.value); dessiner(); };
      var og = $('atl-orig'); if (og) og.onclick = function () { var o = byId(ST.cur.agr.src); if (o) { ST.cur = o; ST.cmp = false; rendreCentre(); rendreDroite(); rendreHist(); } };
      cv.addEventListener('wheel', function (ev) { ev.preventDefault(); zoom(ev.deltaY < 0 ? 1.08 : 1 / 1.08); }, { passive: false });
      glisser(cv, function (d) { var c3 = cad(ST.cur); c3.dx = Math.round(c3.dx + d.x); c3.dy = Math.round(c3.dy + d.y); dessiner(); });
    } else {
      $('atl-zsel').onclick = function () { ST.zSel = !ST.zSel; rendreCentre(); };
      var zd = $('atl-zdel'); if (zd) zd.onclick = function () { ST.zone = null; rendreCentre(); rendreDroite(); rendreBas(); };
      if (ST.zSel) tracerZone(cv);
    }
    dessiner();
  }
  function majZoom() { var e = $('atl-zv'); if (e && ST.cur) e.textContent = Math.round(cad(ST.cur).z * 100) + ' %'; dessiner(); }
  // Cadrage d'une image (point 142.1) : z = zoom, dx / dy = décalage en pixels de carte (voir TMAssist.img.cadRect).
  function cad(it) { if (!it.cad) it.cad = { z: 1, dx: 0, dy: 0 }; return it.cad; }
  // Glisser à la souris sur le canevas : d = déplacement en pixels du canevas (donc de la carte).
  function glisser(cv, f) {
    cv.addEventListener('pointerdown', function (ev) {
      if (ST.busy) return;
      ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (e) { console.warn("[TM]", e); }
      var k = cv.width / Math.max(1, cv.getBoundingClientRect().width), x0 = ev.clientX, y0 = ev.clientY;
      function mv(e2) { var d = { x: (e2.clientX - x0) * k, y: (e2.clientY - y0) * k }; x0 = e2.clientX; y0 = e2.clientY; f(d); }
      function up() { cv.removeEventListener('pointermove', mv); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); }
      cv.addEventListener('pointermove', mv); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    });
  }
  // Point 142.3 : rectangle tracé sur l'image seule (coordonnées de l'image d'origine).
  function tracerZone(cv) {
    cv.addEventListener('pointerdown', function (ev) {
      if (ST.busy) return;
      ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (e) { console.warn("[TM]", e); }
      var r = cv.getBoundingClientRect(), k = cv.width / Math.max(1, r.width);
      var p0 = { x: (ev.clientX - r.left) * k, y: (ev.clientY - r.top) * k };
      function pt(e2) { return { x: Math.max(0, Math.min(cv.width, (e2.clientX - r.left) * k)), y: Math.max(0, Math.min(cv.height, (e2.clientY - r.top) * k)) }; }
      function mv(e2) { var p = pt(e2); ST.zone = { x: Math.round(Math.min(p0.x, p.x)), y: Math.round(Math.min(p0.y, p.y)), w: Math.round(Math.abs(p.x - p0.x)), h: Math.round(Math.abs(p.y - p0.y)) }; dessiner(); }
      function up() {
        cv.removeEventListener('pointermove', mv); cv.removeEventListener('pointerup', up);
        if (ST.zone && (ST.zone.w < 8 || ST.zone.h < 8)) ST.zone = null;
        if (ST.zone) { ST.zSel = false; rendreCentre(); }
        rendreDroite(); rendreBas();
      }
      cv.addEventListener('pointermove', mv); cv.addEventListener('pointerup', up);
    });
  }
  var _cache = {};
  function charger(src) {
    if (_cache[src] && _cache[src].complete && _cache[src].naturalWidth) return Promise.resolve(_cache[src]);
    return new Promise(function (ok, ko) { var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function () { _cache[src] = im; ok(im); }; im.onerror = ko; im.src = src; });
  }
  function dessiner() {
    var cv = $('atl-canvas'), it = ST.cur; if (!cv || !it) return;
    var tpl = window.TMErgo ? TMErgo.templateName() : '', W = !logo() && A().artFrameRect ? A().artFrameRect() : null, fr = window.aLayers && aLayers.dragdropdiv0;
    var avecCadre = !logo() && ST.vue === 'carte' && W && fr, corp = /^corporation/.test(tpl);
    Promise.all([charger(it.url), avecCadre ? charger('templates/' + tpl + '.png').catch(function () { return /^(corporation|prelude)./.test(tpl) ? charger('templates/' + (corp ? 'corporation' : 'prelude') + '.png') : null; }).catch(function () { return null; }) : Promise.resolve(null)]).then(function (r) {
      if (ST.cur !== it || !$('atl-canvas')) return;
      var im = r[0], cadre = r[1], x = cv.getContext('2d');
      if (avecCadre && cadre) {
        // Comme sur la carte : l'image cadrée (point 142.1), le cadre par-dessus ; les zones vides restent noires.
        var H = fr.height, top = Math.max(0, W.y - 120), bot = Math.min(H, W.y + W.h + 160);
        if (cv.width !== fr.width || cv.height !== bot - top) { cv.width = fr.width; cv.height = bot - top; }
        x.fillStyle = '#000'; x.fillRect(0, 0, cv.width, cv.height);
        var R = A().cadRect(im.naturalWidth, im.naturalHeight, cad(it), W);
        x.drawImage(im, R.x, R.y - top, R.w, R.h);
        majDpi(it, im, R);
        // Point 148 : avant / après : à gauche du curseur, l'image d'origine à la même place.
        var o0 = it.agr && ST.cmp ? byId(it.agr.src) : null, im0 = o0 && _cache[o0.url];
        if (im0) {
          var g = it.agr, k0 = R.w / g.cw, sx = W.x + W.w * ST.split / 100;
          x.save(); x.beginPath(); x.rect(0, 0, sx, cv.height); x.clip();
          x.fillStyle = '#000'; x.fillRect(0, 0, sx, cv.height);
          x.drawImage(im0, R.x - g.cx * k0, R.y - top - g.cy * k0, im0.naturalWidth * k0, im0.naturalHeight * k0); x.restore();
          x.save(); x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(sx, 0); x.lineTo(sx, cv.height); x.stroke();
          x.font = 'bold 22px Roboto, sans-serif'; x.fillStyle = '#fff'; x.shadowColor = '#000'; x.shadowBlur = 4;
          x.textAlign = 'right'; x.fillText('AVANT', sx - 10, W.y - top + 30); x.textAlign = 'left'; x.fillText('APRÈS (IA)', sx + 10, W.y - top + 30); x.restore();
        } else if (o0) charger(o0.url).then(function () { dessiner(); });
        x.save(); if (corp) x.globalAlpha = 0.7; x.drawImage(cadre, 0, -top, fr.width, H); x.restore();
      } else if (logo()) {
        cv.width = im.naturalWidth; cv.height = im.naturalHeight; x.drawImage(im, 0, 0);
      } else {
        if (cv.width !== im.naturalWidth || cv.height !== im.naturalHeight) { cv.width = im.naturalWidth; cv.height = im.naturalHeight; }
        x.drawImage(im, 0, 0);
        x.save(); x.setLineDash([14, 10]); x.lineWidth = Math.max(2, im.naturalWidth / 300); x.strokeStyle = 'rgba(255,215,90,0.9)';
        var mx = im.naturalWidth * 0.17, my = im.naturalHeight * 0.17;
        x.strokeRect(mx, my, im.naturalWidth - 2 * mx, im.naturalHeight - 2 * my); x.restore();
        if (ST.zone) {
          var z = ST.zone;
          x.save(); x.fillStyle = 'rgba(0,0,0,0.45)';
          x.fillRect(0, 0, cv.width, z.y); x.fillRect(0, z.y + z.h, cv.width, cv.height - z.y - z.h); x.fillRect(0, z.y, z.x, z.h); x.fillRect(z.x + z.w, z.y, cv.width - z.x - z.w, z.h);
          x.setLineDash([]); x.lineWidth = Math.max(3, im.naturalWidth / 250); x.strokeStyle = '#e0732f'; x.strokeRect(z.x, z.y, z.w, z.h); x.restore();
        }
      }
    }).catch(function () { status('Image illisible.', true); });
  }
  // ---------- Point 148 : dpi de l'image cadrée et agrandissement par IA ----------
  var DPI_CIBLE = 400;
  function dpiDe(im, R) { return Math.round(300 * Math.min(im.naturalWidth / R.w, im.naturalHeight / R.h)); }
  function majDpi(it, im, R) {
    var e = $('atl-dpi'); if (!e) return;
    var d = dpiDe(im, R), n = window.TMErgo && TMErgo.dpiNiveau ? TMErgo.dpiNiveau(d) : { mot: '', c: '#888' };
    var g = it.agr;
    e.innerHTML = '<b style="color:' + (g ? '#b58cff' : n.c) + '">' + d + ' dpi</b>' + (g ? ' · <span title="Image agrandie par IA : ses dpi d’origine (vrais pixels) étaient ' + Math.round(d / g.f) + '">agrandie ×' + String(Math.round(g.f * 10) / 10).replace('.', ',') + ' par IA (origine ' + Math.round(d / g.f) + ' dpi)</span>' : n.mot ? ' (' + n.mot.toLowerCase() + ')' : '');
    var b = $('atl-up'); if (b) { b.disabled = ST.busy || d >= DPI_CIBLE; b.title = d >= DPI_CIBLE ? 'Déjà ' + d + ' dpi : pas besoin d’agrandir.' : b.title; }
  }
  // Bibliothèques chargées à la demande (une seule fois) : TensorFlow.js, UpscalerJS et le modèle ESRGAN « medium ».
  var UP_LIBS = ['https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js', 'https://cdn.jsdelivr.net/npm/upscaler@1.0.0/dist/browser/umd/upscaler.min.js'];
  // Audit A7 : empreinte (SRI) de chaque fichier : le navigateur refuse un fichier modifié sur le serveur.
  // Empreintes calculées sur les paquets npm officiels de ces versions exactes (sha384).
  var SRI = {
    'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js': 'sha384-vE8hbVJ4lezako5rlvE7bY0BVzWlFhZncPlckrqNwcUQpVtgbENTgZ8TBbnPjZre',
    'https://cdn.jsdelivr.net/npm/upscaler@1.0.0/dist/browser/umd/upscaler.min.js': 'sha384-QMCS4oRU0yhc/triRbY4mcIreg38XzA/8NNuZfTWWvv/km8cX/L63yLb3hh0IaA3',
    'https://cdn.jsdelivr.net/npm/@upscalerjs/esrgan-medium@1.0.0/dist/umd/models/esrgan-medium/src/x2/index.min.js': 'sha384-NScIcbitHB2f44lnOmmm8RBZ50zbE6jrBoCy6mXOkYIM937WU3XbgqjR2g4n/YcP',
    'https://cdn.jsdelivr.net/npm/@upscalerjs/esrgan-medium@1.0.0/dist/umd/models/esrgan-medium/src/x3/index.min.js': 'sha384-gSxx3JjOX7OFfWXasbBnf/XepcTVlk4PnJpnT3hHJuUCpAxHphpFQZjBTdRZOHkj',
    'https://cdn.jsdelivr.net/npm/@upscalerjs/esrgan-medium@1.0.0/dist/umd/models/esrgan-medium/src/x4/index.min.js': 'sha384-5fJ01HD6+MUDQcTDVhBsqg1yPTfOJb6urBcnZ13EqPInN+9vUsTnoaN56Wlg1x9d',
    'https://cdn.jsdelivr.net/npm/@upscalerjs/esrgan-medium@1.0.0/dist/umd/models/esrgan-medium/src/x8/index.min.js': 'sha384-7VSPX61Q4Cie2fZcX9ajyosebkepOFIMJ9POcI0t/Tf8H9EW1Uu5LK7qEEABXM1C'
  };
  function script(src) {
    return new Promise(function (ok, ko) {
      if (document.querySelector('script[data-up="' + src + '"]')) return ok();
      var e = document.createElement('script'); e.src = src; e.async = true; e.setAttribute('data-up', src);
      if (SRI[src]) { e.integrity = SRI[src]; e.crossOrigin = 'anonymous'; }
      e.onload = function () { ok(); }; e.onerror = function () { ko(new Error('téléchargement de l’IA d’agrandissement impossible (connexion ?)')); };
      document.head.appendChild(e);
    });
  }
  function libsUp(scale) {
    var g = 'ESRGANMedium' + scale + 'x';
    return script(UP_LIBS[0]).then(function () { return script(UP_LIBS[1]); })
      .then(function () { return script('https://cdn.jsdelivr.net/npm/@upscalerjs/esrgan-medium@1.0.0/dist/umd/models/esrgan-medium/src/x' + scale + '/index.min.js'); })
      .then(function () { if (!window.Upscaler || !window[g]) throw new Error('IA d’agrandissement introuvable'); return new window.Upscaler({ model: window[g] }); });
  }
  // Agrandit la partie de l'image visible dans le cadre, jusqu'à 400 dpi. Le cadrage est gardé ; l'originale reste.
  function ameliorer() {
    var a = A(), base = ST.cur; if (!base || ST.busy || logo()) return Promise.resolve(false);
    var W = a.artFrameRect ? a.artFrameRect() : null; if (!W) { status('Ce modèle de carte n’a pas de fenêtre d’illustration connue.', true); return Promise.resolve(false); }
    return charger(base.url).then(function (im) {
      var R = a.cadRect(im.naturalWidth, im.naturalHeight, cad(base), W), d0 = dpiDe(im, R);
      if (d0 >= DPI_CIBLE) { status('Déjà ' + d0 + ' dpi : pas besoin d’agrandir.'); return false; }
      // Partie visible (cadre ∩ image), en pixels de l'image et de la carte.
      var I = { x: Math.max(W.x, R.x), y: Math.max(W.y, R.y) }; I.w = Math.min(W.x + W.w, R.x + R.w) - I.x; I.h = Math.min(W.y + W.h, R.y + R.h) - I.y;
      if (!(I.w > 4 && I.h > 4)) { status('L’image ne couvre pas le cadre.', true); return false; }
      var ks = im.naturalWidth / R.w, cx = Math.floor((I.x - R.x) * ks), cy = Math.floor((I.y - R.y) * ks);
      var cw = Math.min(im.naturalWidth - cx, Math.ceil(I.w * ks)), ch = Math.min(im.naturalHeight - cy, Math.ceil(I.h * ks));
      var f = DPI_CIBLE / d0, scale = f <= 2 ? 2 : f <= 3 ? 3 : 4, fr = Math.min(f, scale);
      var c = document.createElement('canvas'); c.width = cw; c.height = ch; c.getContext('2d').drawImage(im, cx, cy, cw, ch, 0, 0, cw, ch);
      occupe(true, 'Téléchargement de l’IA d’agrandissement (la 1re fois seulement)…');
      var t0 = Date.now();
      return libsUp(scale).then(function (up) {
        status('L’IA agrandit l’image ×' + scale + ' dans ton navigateur (de quelques secondes à 1 ou 2 minutes)… 0 %');
        return up.upscale(c, { output: 'base64', patchSize: 64, padding: 6, awaitNextFrame: true, progress: function (p) { status('L’IA agrandit l’image ×' + scale + ' dans ton navigateur (de quelques secondes à 1 ou 2 minutes)… ' + Math.round(p * 100) + ' %'); } })
          .then(function (b64) { try { up.dispose(); } catch (e) { console.warn("[TM]", e); } return charger(/^data:/.test(b64) ? b64 : 'data:image/png;base64,' + b64); });
      }).then(function (big) {
        // Ramenée pile à 400 dpi (×f) : l'IA travaille en ×2, ×3 ou ×4.
        var o = document.createElement('canvas'); o.width = Math.round(cw * fr); o.height = Math.round(ch * fr);
        var ox = o.getContext('2d'); ox.imageSmoothingQuality = 'high'; ox.drawImage(big, 0, 0, o.width, o.height);
        var url = o.toDataURL('image/png');
        // Nouveau cadrage : la partie agrandie retombe exactement à la même place sur la carte.
        var k = Math.max(W.w / o.width, W.h / o.height), z = (cw / ks) / (o.width * k);
        var nv = { id: uid(), url: url, fr: (base.fr || '') + ' (agrandie ×' + String(Math.round(fr * 10) / 10).replace('.', ',') + ' par IA)', prompt: base.prompt, style: base.style, styles: base.styles,
          cad: { z: Math.round(z * 10000) / 10000, dx: Math.round((I.x + I.w / 2) - (W.x + W.w / 2)), dy: Math.round((I.y + I.h / 2) - (W.y + W.h / 2)) },
          agr: { f: fr, dpi0: d0, src: base.id, cx: cx, cy: cy, cw: cw, ch: ch } };
        ajouter(nv); ST.cmp = true; ST.split = 50;
        occupe(false, 'Image agrandie ×' + String(Math.round(fr * 10) / 10).replace('.', ',') + ' par IA en ' + Math.round((Date.now() - t0) / 1000) + ' s : ' + d0 + ' → ' + DPI_CIBLE + ' dpi' + (f > 4 ? ' (×4 au plus : il manque encore de la résolution)' : '') + '. Compare avec le curseur avant / après ; l’originale reste dans l’historique.');
        rendreCentre(); rendreHist();
        return true;
      });
    }).catch(function (e) { occupe(false); status((e && e.message) || String(e), true); return false; });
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
    h += '<div class="atl-prev">' + (logo() ? 'Coche tes demandes puis « Retoucher ce logo » en bas : le graphiste refait le logo avec toutes tes demandes. Chaque version reste dans l’historique.' : 'Coche tes retouches puis « Générer » en bas : la nouvelle image combine toutes les retouches cochées. L’image d’avant reste dans l’historique.') + '</div></div>';
    if (!logo()) {
      // Point 142.3 : zone sélectionnée (vue « Image seule »).
      h += '<div class="atl-step"><h4>Retouche par zone</h4>';
      if (!ST.zone) h += '<div class="atl-prev">' + (ST.cur ? 'Vue « Image seule », puis « ✂️ Sélectionner une zone » : trace un rectangle autour d’un élément à garder, changer ou enlever.' : 'Choisis ou génère d’abord une image.') + '</div>';
      else h += ZONE_ACT.map(function (o) { return '<button type="button" class="atl-chip' + (ST.zAct === o[0] ? ' on' : '') + '" data-zact="' + o[0] + '">' + esc(o[1]) + '</button>'; }).join('') +
        '<div class="atl-prev">' + (ST.zAct === 'enlever' ? 'L’élément de la zone est effacé, le décor est complété.' : ST.zAct === 'garder' ? 'La zone reste identique ; le reste change selon tes retouches et ta phrase.' : 'Seule la zone change, selon tes retouches et ta phrase.') + '</div>';
      h += '</div>';
      // Point 142.4 : variation, remix.
      h += '<div class="atl-step"><h4>Variation</h4>' + VARI.map(function (o) { return '<button type="button" class="atl-chip' + (ST.vari === o[0] ? ' on' : '') + '" data-vari="' + o[0] + '"' + (ST.cur ? '' : ' disabled') + '>' + esc(o[1]) + '</button>'; }).join('') +
        '<div class="atl-prev">Subtile : mêmes sujet et composition, petits détails changés. Forte : même idée, composition nouvelle.</div></div>';
      h += '<div class="atl-step"><h4>Remix</h4><div class="atl-mic"><textarea id="atl-remix" rows="2" placeholder="Nouvelle consigne en gardant l’image (composition, couleurs, style), ex. « une serre à la place du dôme »"' + (ST.cur ? '' : ' disabled') + '>' + esc(ST.remix) + '</textarea>' + micHtml('atl-remix') + '</div></div>';
    }
    R.innerHTML = h;
    R.querySelectorAll('[data-zact]').forEach(function (x) { x.onclick = function () { ST.zAct = x.getAttribute('data-zact'); rendreDroite(); rendreBas(); }; });
    R.querySelectorAll('[data-vari]').forEach(function (x) { x.onclick = function () { ST.vari = x.getAttribute('data-vari'); rendreDroite(); rendreBas(); }; });
    var rx = $('atl-remix'); if (rx) { rx.oninput = function () { ST.remix = rx.value; rendreBas(); }; wireMic(R, 'atl-remix', function (t) { ST.remix = (ST.remix ? ST.remix + ' ' : '') + t; var r2 = $('atl-remix'); if (r2) r2.value = ST.remix; rendreBas(); }); }
    var ch = $('atl-chat'); if (ch) ch.scrollTop = ch.scrollHeight;
    $('atl-back').onclick = function () { var i = ST.hist.indexOf(ST.cur); if (i > 0) { ST.cur = ST.hist[i - 1]; rendreCentre(); rendreDroite(); rendreHist(); } };
    wireMic(R, 'atl-free', function (t) { ST.free = (ST.free ? ST.free + ' ' : '') + t; var f2 = $('atl-free'); if (f2) f2.value = ST.free; majApply(); });
    R.querySelectorAll('[data-ret]').forEach(function (c) { c.onchange = function () { ST.ret[c.getAttribute('data-ret')] = c.checked; rendreDroite(); rendreBas(); }; });
    var f = $('atl-free'); f.oninput = function () { ST.free = f.value; majApply(); };
  }
  function majApply() { rendreBas(); }
  // ---------- Points 133, 136 et 142.5 : le bouton unique, en bas ----------
  // Ce que fait « Générer », dans cet ordre : zone sélectionnée > remix > variation > retouches cochées > nouvelle image.
  function quoi() {
    if (logo()) return ST.cur && nbRet() ? 'retouche' : 'nouvelle';
    if (!ST.cur) return 'nouvelle';
    if (ST.zone) return 'zone';
    if (ST.remix.trim()) return 'remix';
    if (ST.vari) return 'variation';
    return nbRet() ? 'retouche' : 'nouvelle';
  }
  function libGo() {
    var n = ST.nb, q = quoi(), s = n > 1 ? ' (' + n + ' versions)' : '';
    if (logo()) return q === 'retouche' ? '✏️ Retoucher ce logo' + s : n > 1 ? '🎲 Générer ' + n + ' logos (univers différents)' : '🎨 Générer 1 logo';
    if (q === 'zone') return '🎨 Générer : ' + (ST.zAct === 'enlever' ? 'enlever l’élément de la zone' : ST.zAct === 'garder' ? 'garder la zone, changer le reste' : 'changer la zone') + s;
    if (q === 'remix') return '🎨 Générer : remix de cette image' + s;
    if (q === 'variation') return '🎨 Générer : variation ' + ST.vari + s;
    if (q === 'retouche') return '🎨 Générer : retoucher cette image' + s;
    return '🎨 Générer ' + (n > 1 ? n + ' images' : '1 image') + (ST.ref ? ' (style de la référence)' : '');
  }
  function aideGo() {
    var q = quoi(), k = nbRet();
    if (logo()) {
      if (q === 'retouche') return k + ' demande' + (k > 1 ? 's' : '') + ' : le logo affiché est retouché (l’ancienne version reste dans l’historique).';
      return 'Rien n’est coché à droite : nouveau logo d’après tes choix de gauche.';
    }
    if (q === 'zone') return 'Seule la zone sélectionnée' + (ST.zAct === 'garder' ? ' reste identique' : ' change') + (k ? ', avec ' + k + ' retouche' + (k > 1 ? 's' : '') : '') + ' (l’image d’avant reste dans l’historique).';
    if (q === 'remix') return 'Même image (composition, couleurs, style), nouvelle consigne' + (k ? ' + ' + k + ' retouche' + (k > 1 ? 's' : '') : '') + '.';
    if (q === 'variation') return ST.vari === 'forte' ? 'Même idée et même style, composition nouvelle.' : 'Mêmes sujet et composition, petits détails changés.';
    if (q === 'retouche') return k + ' retouche' + (k > 1 ? 's' : '') + ' : l’image affichée est retouchée (l’ancienne version reste dans l’historique).';
    if (!(ST.msg >= 0 || ST.own.trim())) return 'Choisis d’abord un message (étape 1, à gauche) ; coche des retouches à droite pour modifier l’image affichée.';
    return 'Rien n’est demandé à droite : nouvelle image d’après tes choix de gauche.';
  }
  function okGo() {
    if (ST.busy) return false;
    var q = quoi();
    if (q === 'zone') return true;
    return q !== 'nouvelle' || logo() || !!(ST.msg >= 0 || ST.own.trim());
  }
  function rendreBas() {
    var B = $('atl-go-bar'); if (!B) return;
    var u = logo() ? ['logo', 'logos'] : ['image', 'images'];
    B.innerHTML = '<div class="atl-row"><span>Nombre :</span>' + NB.map(function (n) { return '<button type="button" class="atl-chip' + (ST.nb === n ? ' on' : '') + '" data-nb="' + n + '">' + n + ' ' + (n > 1 ? u[1] : u[0]) + '</button>'; }).join('') + '</div>' +
      '<button type="button" class="atl-btn" id="atl-go"' + (okGo() ? '' : ' disabled') + '>' + esc(libGo()) + ' ' + esc(prix(ST.nb)) + '</button><div class="atl-prev">' + esc(aideGo()) + '</div>';
    B.querySelectorAll('[data-nb]').forEach(function (x) { x.onclick = function () { ST.nb = Number(x.getAttribute('data-nb')); rendreBas(); }; });
    $('atl-go').onclick = function () { lancer(); };
  }
  function lancer() {
    var q = quoi();
    if (logo()) return q === 'retouche' ? retoucherLogo(ST.nb) : genererLogo(ST.nb);
    if (q === 'zone') return parZone(ST.nb);
    if (q === 'remix') return remixer(ST.nb);
    if (q === 'variation') return varier(ST.nb);
    return q === 'retouche' ? retoucher(ST.nb) : generer(ST.nb);
  }
  function rendreHist() {
    var H = $('atl-hist');
    if (!ST.hist.length) { H.innerHTML = ''; gardes(H); return; }
    var l = ST.hist.slice().reverse().sort(function (a, b) { return (ST.pins[b.id] ? 1 : 0) - (ST.pins[a.id] ? 1 : 0); });
    H.innerHTML = l.map(function (it) {
      return '<div class="atl-th' + (ST.cur === it ? ' cur' : '') + (ST.pins[it.id] ? ' pin' : '') + '"><img src="' + it.url + '" data-h="' + it.id + '" title="' + esc(it.fr || '') + '">' +
        '<button type="button" data-pin="' + it.id + '" title="' + (ST.pins[it.id] ? 'Désépingler' : 'Épingler (reste en tête de l’historique)') + '">' + (ST.pins[it.id] ? '📌' : '📍') + '</button></div>';
    }).join('');
    H.querySelectorAll('[data-h]').forEach(function (x) { x.onclick = function () { ST.cur = byId(x.getAttribute('data-h')); rendreCentre(); rendreDroite(); rendreHist(); }; });
    H.querySelectorAll('[data-pin]').forEach(function (x) { x.onclick = function () { var id = x.getAttribute('data-pin'); ST.pins[id] = !ST.pins[id]; rendreHist(); }; });
    gardes(H);
  }
  // Point 151 : en mode logo, les logos gardés dans le navigateur (100 derniers), cliquables pour les reprendre.
  function gardes(H) {
    var a = A(); if (!logo() || !a.logoHist) return;
    var l = a.logoHist.list; if (!l.length) return;
    var d = document.createElement('div'); d.className = 'atl-gardes';
    d.innerHTML = '<span>Logos gardés (' + l.length + ') :</span>' + l.map(function (it) { return '<img src="' + it.thumb + '" data-lg="' + it.id + '" title="' + esc((it.name ? it.name + ' · ' : '') + (it.fr || '')) + '">'; }).join('');
    H.appendChild(d);
    d.querySelectorAll('[data-lg]').forEach(function (x) { x.onclick = function () {
      a.logoHistGet(x.getAttribute('data-lg')).then(function (r) {
        if (!r) { status('Logo introuvable.', true); return; }
        var dej = ST.hist.filter(function (h) { return h.url === r.url; })[0];
        if (!dej) { dej = { id: uid(), url: r.url, fr: r.fr || '', prompt: r.prompt || '', p: r.p, logo: true, name: r.name, withName: r.withName }; ST.hist.push(dej); }
        ST.cur = dej; if (r.p) ST.lp = JSON.parse(JSON.stringify(r.p));
        rendreCentre(); rendreDroite(); rendreHist();
      });
    }; });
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
    if (id === 'style') { ST.s.styles = [rnd(A().STYLES)[2]]; ST.s.mix = false; }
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
  function ajouter(it) {
    ST.hist.push(it); ST.cur = it;
    if (!it.logo) A().galAdd(it);
    else if (A().logoHistAdd) { it.name = it.name || ST.name; it.withName = ST.withName; A().logoHistAdd(it).then(function () { if (logo()) rendreHist(); }); }   // point 151
  }
  function generer(n) {
    if (logo()) return genererLogo(n);
    var a = A(), key = cle(); if (!key || ST.busy) return Promise.resolve(false);
    var m = ST.msg >= 0 && ST.msgs[ST.msg] ? ST.msgs[ST.msg] : { fr: ST.own.trim(), prompt: ST.own.trim() };
    occupe(true, n === 1 ? 'OpenAI dessine l’image (20 à 60 secondes)…' : 'OpenAI dessine les ' + n + ' images (20 à 60 secondes)…');
    // Point 142.4 : image de référence de style : OpenAI part de cette image, mais n'en garde que le style.
    var refTxt = ' Use the attached image ONLY as a style reference (colour palette, brushwork, rendering, mood): do not copy its subject, characters, objects or composition; draw a completely new scene.';
    var une = function (p) {
      if (!ST.ref) return a.drawOne(key, p);
      return blobDe(ST.ref).then(function (b) { return editer(key, { url: ST.ref }, p + refTxt, { image: b }); }).catch(function (e) {
        if (e && (e.status === 401 || e.status === 429)) throw e;
        return a.drawOne(key, p);
      });
    };
    var calls = []; for (var i = 0; i < n; i++) (function (sty) {
      var p = consigne(sty);
      calls.push(une(p).then(function (url) { ajouter({ id: uid(), url: url, fr: m.fr, prompt: p, style: sty[0], styles: sty }); rendreHist(); }, function (e) { return e; }));
    })(stylesImage(i));
    return Promise.all(calls).then(function (r) {
      var bad = r.filter(function (x) { return x instanceof Error; });
      occupe(false, bad.length ? bad.length + ' image(s) en échec : ' + bad[0].message : (n === 1 ? 'Image prête.' : n + ' images prêtes : clique dans l’historique pour comparer.'));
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
  // opt.image / opt.mask (point 142) : image et masque préparés (zones transparentes du masque = à redessiner).
  function editer(key, it, consigneRet, opt) {
    var a = A(), lg = !!it.logo; opt = opt || {};
    return (opt.image ? Promise.resolve(opt.image) : fetch(it.url).then(function (r) { return r.blob(); })).then(function (blob) {
      var fd = new FormData();
      fd.append('model', a.oaiModel()); fd.append('prompt', consigneRet); fd.append('image', blob, 'image.png');
      if (opt.mask) fd.append('mask', opt.mask, 'masque.png');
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
    var styleTxt = styleDe(base);
    var cEdit = 'Edit this card illustration. Keep the same subject, composition, art style and overall look, and apply only these changes: ' + en.join('; ') + '. ' + (a.artRules ? a.artRules() : a.ART_RULES);
    var cRedo = (base.prompt ? base.prompt.replace(/\. Art style:[\s\S]*$/, '') : (base.fr || 'the same scene')) + '. Changes: ' + en.join('; ') + '.' + (styleTxt ? ' Art style: ' + styleTxt + '.' : '') + ' ' + (a.artRules ? a.artRules() : a.ART_RULES);
    occupe(true, n === 1 ? 'OpenAI retouche l’image (20 à 60 secondes)…' : 'OpenAI fait ' + n + ' versions retouchées (20 à 60 secondes)…');
    var calls = []; for (var i = 0; i < n; i++) calls.push(editer(key, base, cEdit).catch(function (e) {
      if (e && (e.status === 401 || e.status === 429)) throw e;
      return a.drawOne(key, cRedo);
    }).then(function (url) {
      ajouter({ id: uid(), url: url, fr: (base.fr || '') + ' (retouchée : ' + libs.join(', ') + ')', prompt: cRedo, style: base.style, styles: base.styles });
      rendreHist();
    }, function (e) { return e instanceof Error ? e : new Error(String(e)); }));
    return Promise.all(calls).then(function (r) {
      var bad = r.filter(function (x) { return x instanceof Error; });
      if (bad.length < n) { ST.ret = {}; ST.free = ''; }
      occupe(false, bad.length ? bad.length + ' retouche(s) en échec : ' + bad[0].message : n === 1 ? 'Retouche prête. L’image d’avant est dans l’historique.' : n + ' versions retouchées prêtes : clique dans l’historique pour comparer.');
      if (bad.length) status($('atl-status').textContent, true);
      rendreCentre(); rendreHist();
      return !bad.length;
    });
  }

  // ---------- Point 142 : outils communs ----------
  function blobDe(url) { return fetch(url).then(function (r) { return r.blob(); }); }
  function canBlob(c) { return new Promise(function (ok, ko) { c.toBlob(function (b) { if (b) ok(b); else ko(new Error('image illisible')); }, 'image/png'); }); }
  function tailleArt() { var t = A().artSize().split('x'); return { w: Number(t[0]), h: Number(t[1]) }; }
  // Image ramenée à ~max px de large (référence de style : envoyée à OpenAI, inutile qu'elle soit énorme).
  function reduire(url, max) {
    return charger(url).then(function (im) {
      var k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      return c.toDataURL('image/png');
    }).catch(function () { return url; });
  }
  function retEn() { var en = RETOUCHES.filter(function (r) { return ST.ret[r[0]]; }).map(function (r) { return r[2]; }); if (ST.free.trim()) en.push(ST.free.trim()); return en; }
  function retLib() { var l = RETOUCHES.filter(function (r) { return ST.ret[r[0]]; }).map(function (r) { return r[1].toLowerCase(); }); if (ST.free.trim()) l.push(ST.free.trim()); return l; }
  function regles() { var a = A(); return a.artRules ? a.artRules() : a.ART_RULES; }
  function styleDe(it) { var a = A(); return it.style == null ? '' : it.styles && it.styles.length ? a.stylesText(it.styles) : a.styleText(it.style); }
  function sansStyle(it) { return it.prompt ? it.prompt.replace(/\. Art style:[\s\S]*$/, '') : (it.fr || 'the same scene'); }
  // n essais en parallèle ; fabrique() rend la promesse d'une adresse d'image ; chaque réussite entre dans l'historique.
  function serie(n, attente, fabrique, fiche, fin) {
    occupe(true, attente);
    var calls = []; for (var i = 0; i < n; i++) calls.push(fabrique().then(function (url) { var it = fiche(url); it.id = uid(); it.url = url; ajouter(it); rendreHist(); }, function (e) { return e instanceof Error ? e : new Error(String(e)); }));
    return Promise.all(calls).then(function (r) {
      var bad = r.filter(function (x) { return x instanceof Error; });
      if (bad.length < n && fin) fin();
      occupe(false, bad.length ? bad.length + ' image(s) en échec : ' + bad[0].message : n === 1 ? 'Image prête. L’image d’avant est dans l’historique.' : n + ' images prêtes : clique dans l’historique pour comparer.');
      if (bad.length) status($('atl-status').textContent, true);
      rendreCentre(); rendreDroite(); rendreHist();
      return !bad.length;
    });
  }

  // Point 142.3 : retouche d'une zone (masque : partie transparente = partie redessinée).
  function parZone(n) {
    var key = cle(), base = ST.cur, z = ST.zone; if (!key || !base || !z || ST.busy) return Promise.resolve(false);
    var en = retEn(), act = ST.zAct, T = tailleArt();
    return charger(base.url).then(function (im) {
      var kx = T.w / im.naturalWidth, ky = T.h / im.naturalHeight;
      var ci = document.createElement('canvas'); ci.width = T.w; ci.height = T.h; ci.getContext('2d').drawImage(im, 0, 0, T.w, T.h);
      var cm = document.createElement('canvas'); cm.width = T.w; cm.height = T.h; var m = cm.getContext('2d');
      var zx = z.x * kx, zy = z.y * ky, zw = z.w * kx, zh = z.h * ky;
      m.fillStyle = '#000';
      if (act === 'garder') m.fillRect(zx, zy, zw, zh);
      else { m.fillRect(0, 0, T.w, T.h); m.clearRect(zx, zy, zw, zh); }
      var ch = en.length ? en.join('; ') : '';
      var pr = act === 'enlever' ? 'Remove the object or element inside the masked (transparent) area of this card illustration and fill that area with matching background scenery, seamlessly.' + (ch ? ' Also: ' + ch + '.' : '') + ' Everything outside that area stays exactly identical.'
        : act === 'garder' ? 'Keep the unmasked area (the selected element) exactly identical. Redraw everything else around it' + (ch ? ', applying these changes: ' + ch : ' as a fresh take on the same scene') + ', same art style, seamless blend.'
        : 'Edit only the masked (transparent) area of this card illustration: ' + (ch || 'redraw it with a different detail') + '. Everything outside that area stays exactly identical; blend seamlessly.';
      pr += ' ' + regles();
      return Promise.all([canBlob(ci), canBlob(cm)]).then(function (b) {
        var lib = act === 'enlever' ? 'élément enlevé' : act === 'garder' ? 'zone gardée, reste changé' : 'zone changée';
        return serie(n, n === 1 ? 'OpenAI retouche la zone (20 à 60 secondes)…' : 'OpenAI fait ' + n + ' versions de la zone (20 à 60 secondes)…',
          function () { return editer(key, base, pr, { image: b[0], mask: b[1] }); },
          function () { return { fr: (base.fr || '') + ' (' + lib + (en.length ? ' : ' + retLib().join(', ') : '') + ')', prompt: base.prompt, style: base.style, styles: base.styles }; },
          function () { ST.zone = null; ST.ret = {}; ST.free = ''; });
      });
    }).catch(function (e) { occupe(false); status((e && e.message) || String(e), true); return false; });
  }
  // Point 142.4 : remix (même image, nouvelle consigne).
  function remixer(n) {
    var a = A(), key = cle(), base = ST.cur; if (!key || !base || ST.busy) return Promise.resolve(false);
    var txt = ST.remix.trim(), en = retEn(), st = styleDe(base);
    var pr = 'Keep the exact composition, layout, framing, camera angle, colour palette and art style of this image, but change its content to: ' + txt + (en.length ? '. Also: ' + en.join('; ') : '') + '. ' + regles();
    var redo = txt + (en.length ? '. ' + en.join('; ') : '') + '.' + (st ? ' Art style: ' + st + '.' : '') + ' ' + regles();
    return serie(n, 'OpenAI fait le remix (20 à 60 secondes)…',
      function () { return editer(key, base, pr).catch(function (e) { if (e && (e.status === 401 || e.status === 429)) throw e; return a.drawOne(key, redo); }); },
      function () { return { fr: 'Remix : ' + txt, prompt: redo, style: base.style, styles: base.styles }; },
      function () { ST.remix = ''; ST.ret = {}; ST.free = ''; });
  }
  // Point 142.4 : variation subtile (édition légère) ou forte (même idée, nouvelle composition).
  function varier(n) {
    var a = A(), key = cle(), base = ST.cur; if (!key || !base || ST.busy) return Promise.resolve(false);
    var en = retEn(), st = styleDe(base), forte = ST.vari === 'forte';
    var redo = sansStyle(base) + '. A strongly different interpretation of the same idea: new composition, new viewpoint, different arrangement of the elements.' + (en.length ? ' Changes: ' + en.join('; ') + '.' : '') + (st ? ' Art style: ' + st + '.' : '') + ' ' + regles();
    var sub = 'Create a subtle variation of this card illustration: same subject, composition, palette and art style; only small details change (textures, minor elements, nuances of light).' + (en.length ? ' Also: ' + en.join('; ') + '.' : '') + ' ' + regles();
    return serie(n, 'OpenAI fait ' + (n > 1 ? n + ' variations' : 'la variation') + ' (20 à 60 secondes)…',
      function () { return forte ? a.drawOne(key, redo) : editer(key, base, sub).catch(function (e) { if (e && (e.status === 401 || e.status === 429)) throw e; return a.drawOne(key, redo); }); },
      function () { return { fr: (base.fr || '') + ' (variation ' + (forte ? 'forte' : 'subtile') + ')', prompt: forte ? redo : base.prompt, style: base.style, styles: base.styles }; },
      function () { ST.ret = {}; ST.free = ''; });
  }
  // Point 142.2 : « Remplir les zones vides » : la partie du cadre non couverte par l'image (cadrage actuel) est
  // dessinée par OpenAI dans le prolongement de l'image. La nouvelle image couvre tout le cadre ; l'originale reste.
  function remplir() {
    var a = A(), key = cle(), base = ST.cur; if (!key || !base || ST.busy) return Promise.resolve(false);
    var W = a.artFrameRect ? a.artFrameRect() : null; if (!W) { status('Ce modèle de carte n’a pas de fenêtre d’illustration connue.', true); return Promise.resolve(false); }
    var T = tailleArt();
    return charger(base.url).then(function (im) {
      var F = a.cadRect(im.naturalWidth, im.naturalHeight, cad(base), W);
      if (F.x <= W.x + 1 && F.y <= W.y + 1 && F.x + F.w >= W.x + W.w - 1 && F.y + F.h >= W.y + W.h - 1) {
        status('Aucune zone vide dans le cadre : dézoome (🔍 −) ou déplace l’image pour laisser de la place à remplir.', true); return false;
      }
      // Zone dessinée : le cadre, élargi au format de l'image demandée à OpenAI.
      var R = W.w / W.h > T.w / T.h ? { w: W.w, h: W.w * T.h / T.w } : { w: W.h * T.w / T.h, h: W.h };
      R.x = W.x + W.w / 2 - R.w / 2; R.y = W.y + W.h / 2 - R.h / 2;
      var k = T.w / R.w, c = document.createElement('canvas'); c.width = T.w; c.height = T.h;
      c.getContext('2d').drawImage(im, (F.x - R.x) * k, (F.y - R.y) * k, F.w * k, F.h * k);
      var pr = 'Outpainting: extend this card illustration into the transparent empty areas. Keep the existing picture exactly as it is; continue its scenery, lighting, perspective and art style seamlessly so that the result looks like one single picture. No text, no frame, no border.';
      return canBlob(c).then(function (b) {
        return serie(1, 'OpenAI prolonge l’image dans les zones vides (20 à 60 secondes)…',
          function () { return editer(key, base, pr, { image: b, mask: b }); },
          function () { return { fr: (base.fr || '') + ' (prolongée)', prompt: base.prompt, style: base.style, styles: base.styles, cad: { z: 1, dx: 0, dy: 0 } }; });
      });
    }).catch(function (e) { occupe(false); status((e && e.message) || String(e), true); return false; });
  }

  // ---------- Mode logo (point 87) ----------
  var ETAPES_LOGO = [
    { id: 'univers', titre: '2. Univers du graphiste', cles: ['style', 'shape', 'symbol'] },
    { id: 'couleurs', titre: '3. Couleurs et finition', cles: ['palette', 'detail'] },
    { id: 'nom', titre: '4. Le nom écrit', cles: ['font', 'namePos'] }
  ];
  function ouvrirLogo(it) {
    var a = A();
    // Point 151 : l'historique des logos n'est plus effacé quand la carte change (Ctrl+Z, autre corporation…) ;
    // tous les logos sont aussi gardés dans le navigateur (100 derniers, bandeau « Logos gardés »).
    if (!ST.name) ST.name = a.logoName();
    if (!ST.want && a.logoState) ST.want = a.logoState.want || '';
    if (!ST.avoid && a.logoState) ST.avoid = a.logoState.avoid || '';
    if (a.logoHistLoad) a.logoHistLoad().then(function () { if (logo()) rendreHist(); });
    if (it && it.url) {
      var dej = ST.hist.filter(function (h) { return h.url === it.url; })[0];
      if (!dej) { dej = { id: uid(), url: it.url, fr: it.fr || '', prompt: it.prompt || '', p: it.p, logo: true, name: it.name, withName: it.withName }; ST.hist.push(dej); }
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
      // Point 150 : ce que je veux / ce que je ne veux pas (écrit ou dicté), transmis à l'IA en priorité.
      '<div class="atl-mic"><input type="text" id="atl-lwant" placeholder="Je veux : une fusée, des tons bleus…" value="' + esc(ST.want) + '">' + micHtml('atl-lwant') + '</div>' +
      '<div class="atl-mic"><input type="text" id="atl-lavoid" placeholder="Je ne veux pas : pas de planète, pas de rouge…" value="' + esc(ST.avoid) + '">' + micHtml('atl-lavoid') + '</div>' +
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
    [['atl-lwant', 'want'], ['atl-lavoid', 'avoid']].forEach(function (f) {
      var e = $(f[0]); e.oninput = function () { ST[f[1]] = e.value; if (a.logoState) a.logoState[f[1]] = e.value; };
      e.addEventListener('keydown', function (ev) { ev.stopPropagation(); });
      wireMic(L, f[0], function (t) { ST[f[1]] = (ST[f[1]] ? ST[f[1]] + ' ' : '') + t; var e2 = $(f[0]); if (e2) e2.value = ST[f[1]]; if (a.logoState) a.logoState[f[1]] = ST[f[1]]; });
    });
    $('atl-lwith').onchange = function () { ST.withName = $('atl-lwith').checked; if (!ST.withName && C.style[1][ST.lp.style][2]) ST.lp.style = 1; rendreGauche(); };
    L.querySelectorAll('[data-lc]').forEach(function (x) { x.onclick = function () { ST.lp[x.getAttribute('data-lc')] = Number(x.getAttribute('data-v')); rendreGauche(); }; });
    L.querySelectorAll('[data-lsur]').forEach(function (x) { x.onclick = function () {
      var e = ETAPES_LOGO.filter(function (y) { return y.id === x.getAttribute('data-lsur'); })[0], t = a.logoDraw(1, ST.withName)[0];
      e.cles.forEach(function (k) { ST.lp[k] = t[k]; }); rendreGauche();
    }; });
    $('atl-all').onclick = function () { ST.lp = a.logoDraw(1, ST.withName)[0]; rendreGauche(); status('Nouvel univers tiré : relis la consigne, puis « Générer ».'); };
    rendreBas();
  }
  // Points 152 et 153 : N logos = N univers différents (jamais les mêmes réglages) ; le motif vient du nom (lien évident),
  // le 1er est l'illustration la plus directe ; les souhaits « Je veux / Je ne veux pas » passent en premier.
  function genererLogo(n) {
    var a = A(), key = cle(); if (!key || ST.busy) return Promise.resolve(false);
    var ct = TMErgo.cardTexts(), picks = n === 1 ? [ST.lp] : a.logoDraw(n, ST.withName && !!ST.name), want = (ST.want || '').trim(), avoid = (ST.avoid || '').trim();
    occupe(true, 'Recherche de motifs tirés du nom…');
    var auto = picks.some(function (p) { return !p.symbol; });
    return (auto && a.logoConcepts ? a.logoConcepts(ST.name, n, ct, want, avoid) : Promise.resolve([])).then(function (cs) {
      status(n === 1 ? 'OpenAI dessine le logo (20 à 60 secondes)…' : 'OpenAI dessine ' + n + ' logos d’univers différents (20 à 60 secondes)…');
      var calls = picks.map(function (p, i) {
        var cc = cs[i] || {}, pr = a.logoPrompt(ST.name, ST.withName, ct, p, '', { want: want, avoid: avoid, motif: cc.motif, lien: cc.lien, rang: i });
        var lib = (cc.lien ? cc.lien + ' · ' : '') + a.logoLib(p);
        return a.drawOne(key, pr, '1024x1024', { transparent: true }).then(function (url) {
          ajouter({ id: uid(), url: url, fr: lib, prompt: pr, p: JSON.parse(JSON.stringify(p)), logo: true });
          ST.chat.push({ txt: 'Version ' + ST.hist.length + ' : ' + lib + '.' });
          rendreHist();
        }, function (e) { return e; });
      });
      return Promise.all(calls);
    }).then(function (r) {
      var bad = r.filter(function (x) { return x instanceof Error; });
      occupe(false, bad.length ? bad.length + ' logo(s) en échec : ' + bad[0].message : (n === 1 ? 'Logo prêt.' : n + ' logos prêts : clique dans l’historique pour comparer.'));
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

  window.TMAtelier = { open: open, retouches: RETOUCHES, retouchesLogo: RET_LOGO, choix: CHOIX, generer: generer, retoucher: retoucher, surprendre: surprendre, toutChoisir: toutChoisir, lancer: lancer,
    remplir: remplir, ameliorer: ameliorer, parZone: parZone, remixer: remixer, varier: varier, quoi: quoi };
  Object.defineProperty(window.TMAtelier, 'state', { get: function () { return ST; } });
})();
