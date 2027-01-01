// Point 15 (13 décembre, validé par Julien) : « Atelier d'images ».
// Grande fenêtre ouverte par « ⚙️ Peaufiner » sous une vignette (ou par « 🖼️ Atelier d'images »).
// Point 87 : mode « logo » (⚙️ Peaufiner sous un logo de corporation) : univers de graphiste, discussion, versions.
// Point 142 (14 décembre) : cadrage en direct, « Remplir les zones vides », retouche par zone, variation, référence de style.
// Point 148 : « Améliorer la résolution » (IA d'agrandissement dans le navigateur).
// Points 251 à 264 (16 décembre, refonte de l'Atelier pour les illustrations) :
//  - 256 : plus de réglages Sujet / Cadrage / Ambiance ni de « Retouches cumulables » : l'Atelier est centré sur UN champ
//    de message (écrit ou dicté) ; 259 : ce champ sert à la fois à la première image et aux retouches (plus d'onglet Remix) ;
//  - 257 : « Mettre sur la carte » et « Générer la variation » en haut de la fenêtre, toujours visibles ;
//  - 258 : les nouvelles images arrivent dans la bande du bas (toujours visible, sans défiler) ; un clic les affiche au centre ;
//  - 253 : vignettes de style plus grandes ; un clic les met en surbrillance SANS redessiner ni faire défiler la colonne ;
//    plusieurs styles cochés = un visuel par style ;
//  - 254 : « Générer » n'est jamais grisé d'office ; s'il manque une information, un message dit laquelle ;
//  - 255 : zoom et déplacement seulement quand la souris est sur l'image ; fond en damier ; image verrouillée et pastille qui
//    tourne pendant « Remplir les zones vides » ;
//  - 252, 260 : vignettes créées / régénérées / téléchargées par des boutons provisoires ;
//  - 265 à 267 : une scène par style, « Tester sur 3 styles », « Recréer toutes », « Ne recréer que les manquantes »,
//    refus d'OpenAI listés, coût estimé avant et coût réel après, plafond de test de 2 € ;
//  - 261 à 263 : grille continue des ~140 styles, classés par famille, bande des styles cochés fixe en haut ;
//  - 264 : trois « Surprends-moi » (même style autre image, autre style même image, tout changer).
// Points 268 à 274 (16 décembre) :
//  - vignettes : les 133 fichiers de Julien sont rangés dans le site (custom_assets/styles/) ; boutons provisoires retirés ;
//  - 268 : pastille qui tourne pendant « Générer » (bouton, ligne d'état, une case « en cours » par image attendue en bas) ;
//  - 269 : après « Générer », les vignettes cochées se décochent ; « Générer » attend qu'on recoche (ou qu'on change le message) ;
//  - 270 : « 🎲 Variante de cette idée » (en haut) : même style graphique, image complètement différente ; marche aussi avec une
//    image importée (« 📎 Importer une image » dans la bande du bas : son style sert de référence) ;
//  - 271 : plusieurs styles cochés : « Même description pour tous les styles » ou « Plus libre » (une idée différente par image) ;
//  - 272 : bande du bas : plus d'épingle, petite étiquette discrète du style de chaque image ;
//  - 274 : « Images par style » 2 ou 4 : des images vraiment différentes (une idée par image, jamais la même scène).
// Les anciennes images (historique, galerie, sauvegardes) restent ouvrables : elles gardent leur consigne et leur style.
(function () {
  'use strict';
  function A() { return window.TMAssist && TMAssist.img; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(id) { return document.getElementById(id); }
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
  function neuf(mode) { return { mode: mode, cur: null, hist: [], pins: {}, neuves: {}, msgs: [], msg: -1, used: {}, own: '', s: { styles: ['charte'], mix: false, libre: false }, ret: {}, free: '', nb: 1, busy: false, remplit: false, vue: 'carte', sig: null, n: 0, chat: [], lp: null, name: '', withName: true,
    zone: null, zAct: 'changer', zSel: false, vari: 'subtile', ref: null, refNom: '', croquis: null, cmp: false, split: 50, attente: 0, genFait: false, modif: '', discu: [], fid: 'subtile' }; }
  // Point 142 : actions possibles sur une zone sélectionnée, variations.
  var ZONE_ACT = [['changer', 'Changer cette zone'], ['enlever', 'Enlever l’élément'], ['garder', 'Garder la zone, changer le reste']];
  var VARI = [['subtile', 'Subtile'], ['forte', 'Forte']];
  var NB = [1, 2, 4];
  var ST_IMG = neuf('image'), ST_LOGO = neuf('logo'), ST = ST_IMG;
  function logo() { return ST.mode === 'logo'; }
  // Point 264 : idées de composition tirées au hasard quand l'idée vient de la carte sans Claude.
  var COMPOS = ['a wide landscape view', 'a close-up on the key object', 'a character in action', 'an aerial view of the site', 'a dramatic low-angle view of a building', 'a detailed interior scene', 'a view from orbit'];

  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function cardSig() { var b = window.aLayers && aLayers.dragdropdiv0; return b || null; }
  // Point 159 : identifiant unique même d'une ouverture à l'autre (il est gardé dans le calque, _atlId) : avant, « a1 »,
  // « a2 »… recommençaient à chaque carte et un réglage pouvait suivre la mauvaise image.
  function uid() { ST.n++; return typeof idSuite === 'function' ? idSuite('a') : 'a' + ST.n; }
  function status(m, err) { var e = $('atl-status'); if (e) { e.textContent = m || ''; e.className = 'atl-status' + (err ? ' err' : ST.busy ? ' busy' : ''); } }
  // Prix de n images (petit texte dans le coin du bouton) ; il suit le modèle d'image choisi dans les Paramètres.
  function prix(n, q) { return TMCost.indice('images', n, ['image', q || BROUILLON]); }
  // Point 600 : le réglage « Qualité » (Brouillon, Normal, Élevé) décide de la qualité demandée à OpenAI dès la génération ; il est retenu dans ce
  // navigateur, Brouillon au départ. Une retouche ne descend jamais en dessous du niveau de l'image de départ.
  // Point 491 : une nouvelle idée est un BROUILLON (qualité basse) si on ne règle rien. Une retouche garde le niveau de l'image de départ : brouillon pour un
  // brouillon ou une image importée, qualité moyenne pour une image déjà améliorée (ou dessinée avant les brouillons).
  var BROUILLON = 'low', FINIE = 'medium', HAUTE = 'high', LS_QUALITE = 'tm_atelier_qualite';
  var QUALITES = [[BROUILLON, 'Brouillon', 'Rapide et bon marché, pour chercher une idée'], [FINIE, 'Normal', 'Assez belle pour une carte imprimée'], [HAUTE, 'Élevé', 'La meilleure qualité d’OpenAI, la plus chère']];
  function qualite() { var v = lsGet(LS_QUALITE); return v === FINIE || v === HAUTE ? v : BROUILLON; }
  var DEHORS = false;   // retouche demandée depuis la zone à droite de la carte : le réglage de l'Atelier, invisible là-bas, ne compte pas (son prix non plus)
  function auMoins(q) { return q === HAUTE || qualite() === HAUTE ? HAUTE : q === FINIE || qualite() === FINIE ? FINIE : BROUILLON; }
  function qualiteFin(it) { return it && it.q === BROUILLON ? BROUILLON : FINIE; }   // « Remplir les zones vides » : jamais en dessous de l'image de départ
  function qualiteDe(it) { var q = !it || it.importe || it.q === BROUILLON ? BROUILLON : FINIE; return logo() ? FINIE : DEHORS ? q : auMoins(q); }

  // ---------- Fenêtre ----------
  function bati() {
    if ($('atl-overlay')) return;
    var o = document.createElement('div');
    o.id = 'atl-overlay'; o.className = 'overlay hidden';
    o.innerHTML = '<div class="modal atl-modal">' +
      '<div class="atl-top"><h3 id="atl-titre">Atelier d’images</h3><div class="atl-top-act" id="atl-top"></div>' +
      '<button class="btn btn-p" type="button" id="atl-use">Mettre sur la carte</button><button class="btn btn-g" type="button" id="atl-close">Fermer</button></div>' +
      '<div class="atl-grid"><div class="atl-col" id="atl-left"></div>' +
        '<div class="atl-poignee" id="atl-pg" title="Glisse pour élargir ou rétrécir la colonne des étapes"><button type="button" class="atl-plier" data-plier="g" title="Masquer / afficher la colonne des étapes"></button></div>' +
        '<div class="atl-mid" id="atl-mid"></div>' +
        '<div class="atl-poignee" id="atl-pd" title="Glisse pour élargir ou rétrécir la colonne des styles"><button type="button" class="atl-plier" data-plier="d" title="Masquer / afficher la colonne des styles"></button></div>' +
        '<div class="atl-col" id="atl-right"></div></div>' +
      '<div class="atl-go" id="atl-go-bar"></div><div id="atl-status" class="atl-status"></div><div class="atl-hist" id="atl-hist"></div></div>';
    document.body.appendChild(o);
    window.addEventListener('keydown', flechesBande, true);
    var css = document.createElement('style');
    css.textContent = [
      // Points 257 et 258 : la fenêtre tient dans l'écran ; seules les colonnes défilent ; haut et bande du bas toujours visibles.
      '#atl-overlay .modal.atl-modal { width: min(1560px, 98vw); height: 94vh; max-height: 94vh; overflow: hidden; padding: 12px 18px; display: flex; flex-direction: column; box-sizing: border-box; }',
      '#atl-overlay .modal.atl-modal { position: relative; } #atl-overlay .atl-modal > .fen-x { position: absolute; top: 10px; right: 10px; margin: 0; float: none; }',
      '.atl-top { padding-right: 40px; display: flex; align-items: center; gap: 10px; flex: 0 0 auto; border-bottom: 1px solid var(--border); padding-bottom: 8px; margin-bottom: 8px; flex-wrap: wrap; }',
      '.atl-top h3 { margin: 0; flex: 0 0 auto; } .atl-top-act { flex: 1 1 auto; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }',
      '.atl-top .btn { margin: 0; }',
      // Point 28 (habillage 2) : colonnes plus étroites, réglables à la souris (poignées), repliables ; l'image du centre a la place.
      '.atl-grid { display: grid; grid-template-columns: var(--atl-g, 270px) 12px minmax(0, 1fr) 12px var(--atl-d, 360px); gap: 6px; align-items: stretch; flex: 1 1 auto; min-height: 0; }',
      '.atl-modal.atl-logo .atl-grid { grid-template-columns: var(--atl-g, 300px) 12px minmax(0, 1fr) 12px var(--atl-d, 280px); }',
      '.atl-modal.atl-plie-g .atl-grid { --atl-g: 0px !important; } .atl-modal.atl-plie-d .atl-grid { --atl-d: 0px !important; }',
      '.atl-modal.atl-plie-g #atl-left, .atl-modal.atl-plie-d #atl-right { visibility: hidden; overflow: hidden; padding: 0; }',
      '.atl-poignee { position: relative; cursor: col-resize; border-radius: 4px; } .atl-poignee:hover, .atl-poignee.glisse { background: #F6CF1E30; }',
      '.atl-poignee::after { content: ""; position: absolute; left: 50%; top: 50%; width: 2px; height: 46px; transform: translate(-50%, -50%); border-radius: 2px; background: #C9CED4; opacity: .35; pointer-events: none; }',
      '.atl-poignee:hover::after, .atl-poignee.glisse::after { opacity: .9; background: var(--gold); }',
      '.atl-plier { position: absolute; left: 50%; top: 8px; transform: translateX(-50%); width: 14px; height: 26px; padding: 0; border: 0; border-radius: 4px; cursor: pointer; background: #00000070; color: #E6E8EB; font-size: 10px; line-height: 26px; box-shadow: 0 0 0 1px #000; z-index: 1; }',
      '.atl-plier:hover { background: #000000b0; color: var(--gold); }',
      '.atl-col, .atl-mid { min-height: 0; overflow-y: auto; } .atl-col { font-size: 12px; color: var(--text); padding-right: 4px; }',
      '.atl-step { border: 1px solid var(--border); border-radius: 6px; padding: 8px 10px; margin-bottom: 8px; }',
      '.atl-step h4 { font-size: 12px; color: var(--gold); margin: 0 0 6px; display: flex; justify-content: space-between; align-items: center; gap: 6px; }',
      '.atl-row { margin: 4px 0; } .atl-row > span { color: var(--muted); margin-right: 4px; }',
      '.atl-chip { display: inline-block; margin: 2px 3px 2px 0; padding: 2px 8px; border: 1px solid var(--border); border-radius: 12px; background: #0a1828; color: var(--text); cursor: pointer; font-size: 11px; }',
      '.atl-chip.on { border-color: var(--gold); background: #3a2a0a; color: var(--gold); }',
      '.atl-mini { font-size: 11px; padding: 1px 7px; border: 1px solid var(--border); border-radius: 4px; background: #0a1828; color: var(--text); cursor: pointer; }',
      '.atl-mini:disabled { opacity: .5; cursor: default; }',
      '.atl-msg { display: block; width: 100%; text-align: left; margin: 3px 0; }',
      '.atl-col textarea, .atl-col input[type=text], .atl-col select { width: 100%; box-sizing: border-box; background: #0a1828; border: 1px solid var(--border); border-radius: 4px; color: var(--text); font-size: 12px; padding: 5px 7px; margin: 3px 0; }',
      '#atl-own { font-size: 13px; min-height: 86px; resize: vertical; }',
      '.atl-prev { color: var(--muted); font-size: 11px; margin: 6px 0; }',
      '.atl-btn { display: block; width: 100%; margin: 4px 0; padding: 6px 8px; border-radius: 5px; border: 1px solid var(--rust); background: var(--rust); color: #fff; cursor: pointer; font-size: 12px; }',
      '.atl-btn.alt { background: transparent; color: var(--text); border-color: var(--border); }',
      '.atl-btn.gros { font-size: 14px; padding: 9px 10px; font-weight: bold; }',
      '.atl-btn:disabled { opacity: .5; cursor: default; }',
      '.atl-surp { display: grid; grid-template-columns: 1fr; gap: 4px; } .atl-surp .atl-btn { margin: 0; text-align: left; }',
      '.atl-mid { text-align: center; position: relative; } .atl-mid canvas, .atl-mid img { max-width: 100%; max-height: calc(94vh - 318px); border-radius: 6px; }',
      // Point 255 : fond en damier (zones vides visibles) au lieu du noir.
      '.atl-damier { background-color: #fff; background-image: linear-gradient(45deg, #d6d6d6 25%, transparent 25%, transparent 75%, #d6d6d6 75%), linear-gradient(45deg, #d6d6d6 25%, transparent 25%, transparent 75%, #d6d6d6 75%); background-size: 16px 16px; background-position: 0 0, 8px 8px; }',
      '.atl-vues { margin-bottom: 6px; } .atl-empty { color: var(--muted); padding: 80px 10px; border: 1px dashed var(--border); border-radius: 8px; }',
      '.atl-ret label { display: flex; align-items: center; gap: 6px; margin: 4px 0; cursor: pointer; } .atl-ret label.off { opacity: .45; }',
      '#atl-overlay .atl-ret input[type=checkbox] { width: auto; margin: 0; accent-color: var(--rust); }',
      '.atl-status { min-height: 18px; margin: 6px 0 2px; font-size: 12px; color: var(--muted); flex: 0 0 auto; } .atl-status.err { color: #e36a4f; }',
      '.atl-hist { display: flex; gap: 8px; overflow-x: auto; padding: 3px 0 1px; flex: 0 0 auto; min-height: 60px; align-items: center; border-top: 1px solid var(--border); }',
      '.atl-hist-lab { flex: 0 0 auto; font-size: 11px; color: var(--muted); width: 92px; text-align: left; line-height: 1.3; }',
      '.atl-th { position: relative; flex: 0 0 auto; } .atl-th img { height: 54px; border-radius: 4px; border: 2px solid transparent; cursor: pointer; display: block; }',
      '.atl-th.cur img { border-color: var(--rust); } .atl-th.pin img { box-shadow: 0 0 0 2px var(--gold); }',
      '.atl-th .atl-neuf { position: absolute; left: 2px; bottom: 2px; font-size: 9px; padding: 0 4px; border-radius: 3px; background: var(--gold); color: #1a1a1a; font-weight: bold; }',
      '.atl-mic { display: flex; gap: 4px; align-items: stretch; } .atl-mic > input, .atl-mic > textarea { flex: 1; min-width: 0; }',
      '.atl-col textarea.as-grand { resize: vertical; max-height: 50vh; overflow-y: auto; }',   // point 300
      '.atl-regs { gap: 14px; } .atl-reg { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; color: var(--text); } .atl-reg input[type=range] { width: 120px; } .atl-reg b { min-width: 30px; display: inline-block; text-align: right; }',   // point 312
      '.atl-chat { max-height: 160px; overflow-y: auto; margin: 4px 0; } .atl-chat div { margin: 3px 0; padding: 3px 7px; border-radius: 8px; }',
      '.atl-chat .toi { background: #3a2a0a; color: var(--gold); margin-left: 24px; } .atl-chat .gra { background: #0a1828; border: 1px solid var(--border); margin-right: 24px; }',
      '.atl-go { flex: 0 0 auto; text-align: center; } .atl-go:empty { display: none; } .atl-go:not(:empty) { border-top: 1px solid var(--border); margin-top: 8px; padding-top: 8px; }',
      '.atl-go .atl-row { margin-bottom: 6px; } .atl-go .atl-btn { display: inline-block; width: auto; min-width: 320px; font-size: 15px; padding: 9px 22px; }',
      '.atl-go .atl-prev { margin: 4px 0 0; }',
      '.atl-tools { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; justify-content: center; margin: 0 0 6px; }',
      '.atl-zoom { min-width: 48px; color: var(--muted); font-size: 11px; } .atl-fill { border-color: var(--rust); }',
      '.atl-mid canvas.atl-cross { cursor: crosshair; touch-action: none; } .atl-mid canvas { touch-action: none; }',
      // Point 255 : pendant « Remplir les zones vides », l'image est verrouillée et une pastille tourne.
      '.atl-cvbox { position: relative; display: inline-block; max-width: 100%; }',
      '.atl-lock { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; background: rgba(0,0,0,.35); border-radius: 6px; color: #fff; font-size: 13px; cursor: wait; }',
      '.atl-spin { width: 38px; height: 38px; border: 4px solid rgba(255,255,255,.35); border-top-color: var(--gold); border-radius: 50%; animation: atl-tourne 0.9s linear infinite; }',
      '@keyframes atl-tourne { to { transform: rotate(360deg); } }',
      // Points 253, 261 à 263 : grille continue, grandes vignettes, familles, bande des styles cochés fixe en haut.
      '.atl-band { position: sticky; top: 0; z-index: 2; background: var(--panel, #0d1b2a); border: 1px solid var(--border); border-radius: 6px; padding: 6px 8px; margin-bottom: 6px; height: 92px; box-sizing: border-box; }',
      '.atl-band-l { display: flex; gap: 4px; overflow-x: auto; white-space: nowrap; align-items: center; height: 28px; }',
      '.atl-band-l .atl-chip { flex: 0 0 auto; } .atl-band-t { font-size: 11px; color: var(--muted); display: flex; justify-content: space-between; align-items: center; gap: 6px; }',
      '.atl-fam { font-size: 11px; color: var(--muted); text-transform: uppercase; letter-spacing: .06em; margin: 10px 2px 4px; border-bottom: 1px solid var(--border); padding-bottom: 2px; }',
      '.atl-vgs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; }',
      '.atl-vg { position: relative; display: flex; flex-direction: column; border: 3px solid transparent; outline: 1px solid var(--border); border-radius: 6px; overflow: hidden; cursor: pointer; background: #0a1828; font-size: 11px; line-height: 1.25; user-select: none; }',
      '.atl-vg.on { border-color: var(--gold); outline-color: var(--gold); box-shadow: 0 0 10px rgba(240,190,80,.55); } .atl-vg.on .atl-vg-n { color: var(--gold); }',
      '.atl-vg .atl-vg-n { padding: 4px 5px; min-height: 28px; } .atl-vg .atl-coche { position: absolute; top: 4px; left: 4px; width: 20px; height: 20px; border-radius: 50%; background: var(--gold); color: #1a1a1a; font-weight: bold; display: none; align-items: center; justify-content: center; font-size: 13px; }',
      '.atl-vg.on .atl-coche { display: flex; }',
      '.atl-vg .vg-img, .atl-vg .vg-ph { display: block; width: 100%; aspect-ratio: 1 / 1; object-fit: cover; } .atl-vg .vg-ph { display: flex; align-items: center; justify-content: center; font-size: 40px; }',
      '.atl-dpi { font-size: 12px; color: var(--muted); } .atl-up { border-color: #8a63d2; } #atl-split { width: 140px; }',
      '.atl-gardes { display: flex; gap: 6px; align-items: center; flex: 0 0 auto; padding-left: 10px; border-left: 1px solid var(--border); font-size: 11px; color: var(--muted); }',
      '.atl-gardes img { height: 50px; border-radius: 4px; cursor: pointer; background: #fff linear-gradient(45deg, #ddd 25%, transparent 25%, transparent 75%, #ddd 75%) 0 0 / 10px 10px; }',
      '.atl-ref { height: 34px; vertical-align: middle; border-radius: 3px; border: 1px solid var(--border); }',
      // Point 272 : petite étiquette discrète du style, en bas de la vignette (une ligne, coupée si trop longue).
      '.atl-th .atl-sty { position: absolute; left: 2px; right: 2px; bottom: 2px; font-size: 9px; line-height: 12px; padding: 0 3px; border-radius: 3px; background: rgba(0,0,0,.55); color: rgba(255,255,255,.85); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; pointer-events: none; }',
      '.atl-th .atl-neuf { bottom: auto; top: 2px; }',
      // Point 268 : une case « en cours » par image attendue, pastille qui tourne sur le bouton et devant la ligne d'état.
      '.atl-th.atl-wait { width: 54px; height: 54px; border-radius: 4px; border: 1px dashed var(--border); display: flex; align-items: center; justify-content: center; }',
      '.atl-th.atl-wait .atl-spin { width: 26px; height: 26px; border-width: 3px; }',
      '.atl-spin.mini { display: inline-block; width: 14px; height: 14px; border-width: 2px; vertical-align: -2px; margin-right: 6px; }',
      '.atl-status.busy::before { content: ""; display: inline-block; width: 12px; height: 12px; margin-right: 6px; vertical-align: -2px; border: 2px solid rgba(255,255,255,.3); border-top-color: var(--gold); border-radius: 50%; animation: atl-tourne 0.9s linear infinite; }',
      '.atl-imp { flex: 0 0 auto; font-size: 11px; cursor: pointer; }',
      // Point 271 : interrupteur à deux positions sous la bande des styles cochés.
      '.atl-libre { display: flex; gap: 4px; margin-top: 3px; } .atl-libre .atl-chip { margin: 0; }',
      // Points 161 et 163 (habillage 10) : bouton « Alertes » orange au-delà du seuil ; champ « Rechercher un style ».
      '.atl-chip.atl-alerte-haut, .atl-chip.atl-alerte-haut.on { background: #e8651a !important; color: #fff !important; border-color: #ffb27a !important; }',
      '.atl-alv { font-size: 11px; opacity: .85; white-space: nowrap; } .atl-alv.haut { color: #ffb27a; font-weight: bold; opacity: 1; }',
      '.atl-cherche { position: relative; display: flex; align-items: center; margin: 4px 0 6px; } .atl-cherche input { flex: 1; min-width: 0; padding: 5px 26px 5px 8px; font-size: 13px; border-radius: 6px; }',
      '.atl-cherche button { position: absolute; right: 4px; border: 0; background: none; color: inherit; cursor: pointer; font-size: 14px; padding: 2px 5px; }',
      '.atl-rien { padding: 10px 4px; font-size: 12px; opacity: .8; }'
    ].join('\n');
    document.head.appendChild(css);
    poignees(o);
    $('atl-close').onclick = function () { if (window.TMCroquis && TMCroquis.ouvert()) { TMCroquis.fermer(); return; } o.classList.add('hidden'); };
    $('atl-use').onclick = function () {
      if (!ST.cur) { status('Choisis ou génère d’abord ' + (logo() ? 'un logo' : 'une image') + '.', true); return; }
      if (logo()) { A().useLogo(ST.cur); status('Logo mis sur la carte (Ctrl+Z pour annuler).'); }
      else if (remettreSurCouche(ST.cur)) status('Image remise sur la carte (Ctrl+Z pour annuler).');
      else { A().useImage(ST.cur, { remplace: estImage(ST.source) ? ST.source : null, cadrageDonne: true }); status('Image mise sur la carte (Ctrl+Z pour annuler).'); }
      // Point 12 (habillage) : c'est l'action finale : l'Atelier se ferme tout seul.
      o.classList.add('hidden');
    };
  }
  // Point 159 (habillage 10) : l'image affichée est déjà sur la carte (même calque) : elle y est remise EXACTEMENT avec le
  // cadrage et les réglages de l'Atelier, sans créer de nouveau calque (une image importée reste importée, à sa place).
  function remettreSurCouche(it) {
    var l = coucheDe(it), im = l && typeof userImageList !== 'undefined' ? userImageList[l.iNum] : null;
    if (!l || !im || !A().cadApply) return false;
    var c = cad(it), avant = { x: l.x, y: l.y, w: l.width, h: l.height };
    A().cadApply(l, c);
    if (!(l.width > 0) || !(l.height > 0)) { l.x = avant.x; l.y = avant.y; l.width = avant.w; l.height = avant.h; return false; }
    var r = lumCouche(it.lum); if (r) l._lum = r; else delete l._lum;
    if (typeof drawProject === 'function') drawProject();
    if (typeof saveToHistory === 'function') saveToHistory();
    return true;
  }
  // Point 28 (habillage 2) : poignées entre les colonnes (largeurs gardées dans ce navigateur) et petits boutons pour replier
  // la colonne des étapes ou celle des styles (l'image prend alors toute la place).
  function poignees(o) {
    var md = o.querySelector('.atl-modal'), grille = o.querySelector('.atl-grid');
    function lsG(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function lsS(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* rien */ } }
    function poser(cote, w) {
      w = Math.round(Math.max(cote === 'g' ? 200 : 230, Math.min(cote === 'g' ? 520 : 720, w)));
      grille.style.setProperty('--atl-' + cote, w + 'px'); return w;
    }
    ['g', 'd'].forEach(function (cote) {
      var w0 = Number(lsG('tm_atl_' + cote)); if (w0 > 0) poser(cote, w0);
      if (lsG('tm_atl_plie_' + cote) === '1') md.classList.add('atl-plie-' + cote);
      var p = $('atl-p' + cote), glisse = false;
      p.addEventListener('mousedown', function (e) { if (e.target.closest('.atl-plier') || md.classList.contains('atl-plie-' + cote)) return; glisse = true; e.preventDefault(); p.classList.add('glisse'); });
      document.addEventListener('mousemove', function (e) {
        if (!glisse) return;
        var r = grille.getBoundingClientRect();
        lsS('tm_atl_' + cote, String(poser(cote, cote === 'g' ? e.clientX - r.left - 6 : r.right - e.clientX - 6)));
      });
      document.addEventListener('mouseup', function () { if (glisse) { glisse = false; p.classList.remove('glisse'); } });
    });
    function majPlier() {
      o.querySelectorAll('.atl-plier').forEach(function (b) {
        var c = b.getAttribute('data-plier'), plie = md.classList.contains('atl-plie-' + c);
        b.textContent = (c === 'g') === plie ? '›' : '‹';
      });
    }
    o.querySelectorAll('.atl-plier').forEach(function (b) {
      b.onclick = function () { var c = b.getAttribute('data-plier'); md.classList.toggle('atl-plie-' + c); lsS('tm_atl_plie_' + c, md.classList.contains('atl-plie-' + c) ? '1' : '0'); majPlier(); };
    });
    majPlier();
  }
  function open(it, mode) {
    if (!A()) return;
    bati();
    ST = (mode === 'logo' || (it && it.logo)) ? ST_LOGO : ST_IMG;
    $('atl-titre').textContent = logo() ? 'Atelier d’images : logo de la corporation' : 'Atelier d’images';
    document.querySelector('#atl-overlay .atl-modal').classList.toggle('atl-logo', logo());
    if (logo()) return ouvrirLogo(it);
    // Une autre carte qu'à la dernière ouverture : on repart de zéro (l'historique est lié à la carte).
    if (ST.sig !== cardSig()) {
      var m0 = neuf('image'); Object.keys(m0).forEach(function (k) { ST[k] = m0[k]; }); ST.sig = cardSig();
      // Point 164 (habillage 10) : les idées (💡) déjà proposées pour cette carte reviennent.
      var id0 = window.TMAssist && TMAssist.ideesAtelier ? TMAssist.ideesAtelier() : null;
      if (Array.isArray(id0)) ST.msgs = id0.filter(function (x) { return x && x.prompt; }).slice(0, 4);
    }
    // Point 19 (habillage) : ouvert sans image choisie : l'illustration actuelle de la carte s'affiche d'office au centre.
    // Point 159 (habillage 10) : bouton « Peaufiner » du calque d'une image : { couche: id }.
    // Point 176 (habillage 12) : l'image de la carte d'où l'Atelier est ouvert (« Peaufiner » d'un calque, ou l'illustration
    // de la carte) est REMPLACÉE par la nouvelle image au clic sur « Mettre sur la carte » (avant : l'image d'une carte
    // importée restait par-dessus la nouvelle).
    ST.source = it && it.couche && window.aLayers ? aLayers[it.couche] || null : (!it || !it.url) && window.TMErgo && TMErgo.artLayer ? TMErgo.artLayer() : null;
    if (!it || !it.url) it = imageDeLaCarte(it && it.couche && window.aLayers ? aLayers[it.couche] : null) || (it && it.url ? it : null);
    if (it && it.url) {
      var dej = ST.hist.filter(function (h) { return h.url === it.url; })[0];
      if (!dej) { dej = { id: it.id && !byId(it.id) ? it.id : uid(), url: it.url, fr: it.fr || '', prompt: it.prompt || '', style: it.style != null ? it.style : 'charte', styles: it.styles, agr: it.agr, src0: it.src0 }; ST.hist.push(dej); }
      ST.cur = dej;
      // Point 159 : cette image est déjà sur la carte (« Peaufiner » d'une image de la colonne de droite) : l'aperçu reprend
      // EXACTEMENT son état sur la carte (zoom, cadrage, position, réglages), pas le cadrage d'origine de l'image.
      var lc = coucheDe(dej) || coucheDe(it);
      if (lc) { etatDepuisCouche(dej, lc); if (lc._atlId !== dej.id) lc._atlId = dej.id; }
      // Point 143 : les styles de l'image ouverte sont cochés (s'ils existent encore dans la liste).
      var ids0 = stylesDe(dej);
      if (ids0.length) ST.s.styles = ids0;
    }
    avecOrigine();
    $('atl-overlay').classList.remove('hidden');
    rendre();
    // Points 252 et 260 : les vignettes de la nouvelle scène sont lues dans le navigateur (IndexedDB), puis la grille est redessinée.
    if (A().vignettesCharger) A().vignettesCharger().then(function () { if (!logo() && !$('atl-overlay').classList.contains('hidden')) rendreDroite(); });
  }
  // Point 257 : l'image d'origine de la carte, remplacée depuis, reste en tête de la bande du bas.
  function avecOrigine() {
    var o = window.TMOrigine && !TMOrigine.posee() ? TMOrigine.lire() : null;
    if (!o || ST.hist.some(function (h) { return h.url === o.url; })) return;
    ST.hist.unshift({ id: uid(), url: o.url, fr: 'Image d’origine de la carte', prompt: '', style: null, styles: [], importe: true, styleLib: 'Image d’origine', lum: o.lum ? { l: o.lum.l || 0, c: o.lum.c || 0, v: o.lum.v || 0, s: o.lum.s || 0 } : null });
  }
  // Point 159 (habillage 10) : calque image de la carte lié à une image de l'Atelier (_atlId), ou null.
  function estImage(l) { return !!l && (l.type === 'userFile' || l.type === 'webFile' || l.type === 'embedded') && l.iNum !== -1; }
  function coucheDe(it) {
    if (!it || !it.id || !window.aLayers) return null;
    var ids = Object.keys(aLayers);
    for (var i = 0; i < ids.length; i++) { var l = aLayers[ids[i]]; if (estImage(l) && l._atlId === it.id) return l; }
    return null;
  }
  // Cadrage (zoom, décalage) et réglages d'un calque image, mesurés par rapport à la fenêtre d'illustration : l'aperçu de
  // l'Atelier montre l'image exactement comme sur la carte ; « Mettre sur la carte » la remet au même endroit.
  function cadDeCouche(l) {
    var W = A().artFrameRect ? A().artFrameRect() : null, sw = Number(l.swidth), sh = Number(l.sheight);
    if (!W || !(sw > 0) || !(sh > 0) || !(l.width > 0)) return null;
    var k = Math.max(W.w / sw, W.h / sh), z = l.width / (sw * k);
    return { z: Math.round(z * 10000) / 10000, dx: Math.round((Number(l.x) + l.width / 2 - (W.x + W.w / 2)) * 10) / 10, dy: Math.round((Number(l.y) + l.height / 2 - (W.y + W.h / 2)) * 10) / 10 };
  }
  function etatDepuisCouche(it, l) {
    var c = cadDeCouche(l); if (c) it.cad = c;
    it.lum = l._lum ? { l: l._lum.l || 0, c: l._lum.c || 0, v: l._lum.v || 0, s: l._lum.s || 0 } : { l: 0, c: 0, v: 0, s: 0 };
  }
  // L'illustration posée sur la carte (ou le calque image donné, point 159), comme une image de l'Atelier (cadrage repris
  // de la carte). null s'il n'y en a pas.
  function imageDeLaCarte(lc) {
    try {
      var E = window.TMErgo, l = lc && estImage(lc) ? lc : E && E.artLayer ? E.artLayer() : null, W = A().artFrameRect ? A().artFrameRect() : null;
      var im = l && typeof userImageList !== 'undefined' ? userImageList[l.iNum] : null;
      if (!l || !im || !W) return null;
      // Point 159 : image déjà connue de l'Atelier : son cadrage est remis à l'état ACTUEL de la carte (elle a pu être
      // déplacée ou zoomée sur la carte depuis).
      var dej = l._atlId ? byId(l._atlId) : null; if (dej) { etatDepuisCouche(dej, l); return dej; }
      var iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, sw = Number(l.swidth) || iw, sh = Number(l.sheight) || ih, sx = Number(l.sx) || 0, sy = Number(l.sy) || 0;
      if (!iw || !ih || !(l.width > 0) || !(l.height > 0)) return null;
      var url = im.src;
      if (sx || sy || sw !== iw || sh !== ih || !/^(data:|blob:|https?:)/.test(url || '')) {
        var c = document.createElement('canvas'); c.width = Math.round(sw); c.height = Math.round(sh);
        c.getContext('2d').drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height); url = c.toDataURL('image/png');
      }
      var it = { id: uid(), url: url, fr: l._artIdea || 'Illustration actuelle de la carte', prompt: l._artPrompt || '', style: null, styles: [], nomStyle: l._artStyle || '', importe: !l._artPrompt, styleLib: l._artPrompt ? '' : 'Image de la carte' };
      if (l._brouillon) it.q = BROUILLON;
      if (l._large) it.large = l._large;   // point 800
      etatDepuisCouche(it, l);
      l._atlId = it.id;
      ST.hist.push(it);
      return it;
    } catch (e) { console.warn('[TM]', e); return null; }
  }
  // Styles (identifiants encore dans la liste) d'une image de l'historique.
  function stylesDe(it) { return ((it && (it.styles || [it.style])) || []).filter(function (x) { return typeof x === 'string' && A().STYLES.some(function (st) { return st[2] === x; }); }); }

  // ---------- Rendu ----------
  function rendre() { rendreHaut(); rendreGauche(); rendreCentre(); rendreDroite(); rendreHist(); rendreBas(); }
  // Point 257 : en haut, toujours visibles : « Générer la variation » (subtile ou forte) à côté de « Mettre sur la carte ».
  function rendreHaut() {
    var T = $('atl-top'); if (!T) return;
    if (logo()) { T.innerHTML = ''; return; }
    var b = ST.busy;
    T.innerHTML = '<span class="atl-prev" style="margin:0">Variation :</span>' + VARI.map(function (o) { return '<button type="button" class="atl-chip' + (ST.vari === o[0] ? ' on' : '') + '" data-vari="' + o[0] + '" title="' + (o[0] === 'forte' ? 'Même idée et même style, composition nouvelle' : 'Mêmes sujet et composition, petits détails changés') + '">' + esc(o[1]) + '</button>'; }).join('') +
      '<button type="button" class="btn btn-g tm-paye" id="atl-var"' + (b ? ' disabled' : '') + ' title="Nouvelle version de l’image affichée au centre (elle reste dans la bande du bas)">Générer la variation ' + prix(ST.nb, qualite()) + '</button>' +
      // Point 270 : même style graphique, image complètement différente (autre sujet, autre scène).
      '<button type="button" class="btn btn-g tm-paye" id="atl-videe"' + (b ? ' disabled' : '') + ' title="Garde seulement le style graphique de l’image affichée au centre et dessine une image complètement différente (autre sujet, autre scène), toujours sur le thème de la carte. Marche aussi avec une image importée (📎 en bas).">Variante de cette idée ' + prix(1, qualite()) + '</button>';
    T.querySelectorAll('[data-vari]').forEach(function (x) { x.onclick = function () { ST.vari = x.getAttribute('data-vari'); rendreHaut(); }; });
    $('atl-var').onclick = function () { varier(ST.nb); };
    $('atl-videe').onclick = function () { varianteIdee(); };
  }
  // Point 89 : le micro du site (dictée du navigateur), le même que dans le panneau Écriture.
  function micHtml(k) { return (window.SpeechRecognition || window.webkitSpeechRecognition) ? '<button type="button" class="as-mic" data-mic="' + k + '" title="Dicter : clic pour parler, reclic pour arrêter (ou 5 secondes de silence)">🎤</button>' : ''; }
  function wireMic(root, k, onText) { var b = root.querySelector('[data-mic="' + k + '"]'); if (b) b.onclick = function () { A().dictate(k, b, { onText: onText, say: status }); }; }
  // Points 256 et 259 : à gauche, UN champ de message (première image ET retouche de l'image affichée), Générer, Surprends-moi.
  function rendreGauche() {
    if (logo()) return rendreGaucheLogo();
    var b = ST.busy, h = '';
    h += '<div class="atl-step"><h4>1. Ce que tu veux voir</h4>' +
      '<div class="atl-mic"><textarea id="atl-own" class="as-grand" rows="4" placeholder="Écris ou dicte ce que tu veux voir, ex. « une serre géante sous un dôme, au coucher du soleil ». Pour modifier l’image affichée, utilise le champ sous l’image.">' + esc(ST.own) + '</textarea>' + micHtml('atl-own') + '</div>';
    ST.msgs.forEach(function (m, i) { h += '<button type="button" class="atl-chip atl-msg' + (ST.msg === i ? ' on' : '') + '" data-msg="' + i + '" title="Mettre cette idée dans le message">💡 ' + esc(m.fr) + '</button>'; });
    h += '<button type="button" class="atl-mini tm-paye" id="atl-msgs"' + (b ? ' disabled' : '') + ' title="Claude propose 4 idées de scènes d’après la carte (titre, effets)">' + (ST.msgs.length ? 'Autres idées' : 'Idées d’après la carte') + ' ' + TMCost.indice('idees') + '</button>' +
      // Point 585 : dessiner soi-même le plan de l'image.
      '<button type="button" class="atl-btn alt" id="atl-croquis"' + (b ? ' disabled' : '') + ' title="Dessine toi-même où tu veux chaque élément, et à quelle taille : l’IA en fait une vraie illustration">' + (ST.croquis ? 'Reprendre le croquis' : 'Faire un croquis') + '</button></div>';
    h += '<div class="atl-step"><h4>2. Générer</h4><div class="atl-row"><span>Images par style :</span>' + NB.map(function (n) { return '<button type="button" class="atl-chip' + (ST.nb === n ? ' on' : '') + '" data-nb="' + n + '">' + n + '</button>'; }).join('') + '</div>' +
      '<div class="atl-row" id="atl-qualite"><span>Qualité :</span>' + QUALITES.map(function (q) { return '<button type="button" class="atl-chip' + (qualite() === q[0] ? ' on' : '') + '" data-qual="' + q[0] + '" title="' + q[2] + '">' + q[1] + ' ' + prix(1, q[0]) + '</button>'; }).join('') + '</div>' +
      '<button type="button" class="atl-btn gros tm-paye" id="atl-go"' + (b ? ' disabled' : '') + '></button><div class="atl-prev" id="atl-go-aide"></div></div>';
    // Point 264 : trois « Surprends-moi ».
    h += '<div class="atl-step"><h4>3. Surprends-moi</h4><div class="atl-surp">' +
      '<button type="button" class="atl-btn alt tm-paye" data-surp="style"' + (b ? ' disabled' : '') + ' title="On garde le style, autre composition sur le thème de la carte">Même style, autre image</button>' +
      '<button type="button" class="atl-btn alt tm-paye" data-surp="image"' + (b ? ' disabled' : '') + ' title="On garde l’image affichée (composition), dans un tout autre style">Même image, autre style</button>' +
      '<button type="button" class="atl-btn alt tm-paye" data-surp="tout"' + (b ? ' disabled' : '') + ' title="Autre style et autre composition, toujours sur le thème de la carte">Tout changer</button></div>' +
      '<div class="atl-prev">Une image à chaque clic (' + prix(1, qualite()) + ') : elle arrive dans la bande du bas.</div></div>';
    // Point 142.4 : image de référence de style (seulement le style : couleurs, touche, rendu ; jamais son contenu).
    h += '<div class="atl-step"><h4>Référence de style (facultatif)</h4>' + (ST.ref ? '<img class="atl-ref" src="' + ST.ref + '" alt=""> ' + esc(ST.refNom) + ' <button type="button" class="atl-mini" id="atl-ref-del" title="Ne plus utiliser cette image">✕</button>' +
      '<div class="atl-prev">Les nouvelles images copient seulement le style de cette image (couleurs, touche, rendu), jamais son sujet.</div>'
      : '<label class="atl-mini" style="display:inline-block">📎 Choisir une image<input type="file" id="atl-ref" accept="image/*" style="display:none"></label>') + '</div>';
    h += '<div class="atl-prev" id="atl-consigne"></div>';
    var L = $('atl-left'), sc = L.scrollTop; L.innerHTML = h; L.scrollTop = sc;
    L.querySelectorAll('[data-msg]').forEach(function (x) { x.onclick = function () {
      var i = Number(x.getAttribute('data-msg')); ST.msg = i; ST.own = ST.msgs[i].fr; ST.genFait = false; var o = $('atl-own'); if (o) o.value = ST.own;
      L.querySelectorAll('[data-msg]').forEach(function (y) { y.classList.toggle('on', y === x); }); majGo();
    }; });
    var own = $('atl-own'); own.oninput = function () { ST.own = own.value; ST.genFait = false; if (ST.msg >= 0 && (!ST.msgs[ST.msg] || ST.msgs[ST.msg].fr !== own.value)) { ST.msg = -1; L.querySelectorAll('[data-msg]').forEach(function (y) { y.classList.remove('on'); }); } majGo(); };
    own.addEventListener('keydown', function (e) { e.stopPropagation(); });
    wireMic(L, 'atl-own', function (t) { ST.own = (ST.own ? ST.own + ' ' : '') + t; ST.msg = -1; ST.genFait = false; var o = $('atl-own'); if (o) o.value = ST.own; majGo(); });
    L.querySelectorAll('[data-nb]').forEach(function (x) { x.onclick = function () { ST.nb = Number(x.getAttribute('data-nb')); L.querySelectorAll('[data-nb]').forEach(function (y) { y.classList.toggle('on', y === x); }); majGo(); rendreHaut(); majDiscu(); }; });
    L.querySelectorAll('[data-qual]').forEach(function (x) { x.onclick = function () { lsSet(LS_QUALITE, x.getAttribute('data-qual') === BROUILLON ? null : x.getAttribute('data-qual')); ST.genFait = false; rendreHaut(); rendreGauche(); rendreCentre(); majGo(); }; });
    $('atl-go').onclick = function () { generer(ST.nb); };
    L.querySelectorAll('[data-surp]').forEach(function (x) { x.onclick = function () { surprendre(x.getAttribute('data-surp')); }; });
    var rf = $('atl-ref'); if (rf) rf.onchange = function () {
      var f = rf.files && rf.files[0]; if (!f) return;
      var fr = new FileReader(); fr.onload = function () { reduire(fr.result, 1024).then(function (u) { ST.ref = u; ST.refNom = f.name; rendreGauche(); }); }; fr.readAsDataURL(f);
    };
    var rd = $('atl-ref-del'); if (rd) rd.onclick = function () { ST.ref = null; ST.refNom = ''; rendreGauche(); };
    $('atl-msgs').onclick = function () { messages(); };
    $('atl-croquis').onclick = function () { croquer(); };
    majGo();
  }
  // Styles utilisés pour « Générer » : ceux cochés, sinon la charte officielle (point 254 : jamais bloqué).
  function stylesCoches() { return ST.s.styles.length ? ST.s.styles.slice() : ['charte']; }
  // Point 253 : un visuel par style coché (× « Images par style ») ; ou, si « Mélanger » est coché, des images qui mélangent tout.
  function lots(n) {
    var l = stylesCoches(), out = [];
    if (ST.s.mix && l.length > 1) { for (var i = 0; i < n; i++) out.push(l); }
    else l.forEach(function (s) { for (var j = 0; j < n; j++) out.push([s]); });
    return out;
  }
  function message() { return ST.msg >= 0 && ST.msgs[ST.msg] && ST.msgs[ST.msg].fr === ST.own ? ST.msgs[ST.msg] : { fr: ST.own.trim(), prompt: ST.own.trim() }; }
  // Point 269 : juste après « Générer », les vignettes sont décochées : relancer tel quel redonnerait les mêmes images.
  function attendRecoche() { return ST.genFait && !ST.s.styles.length; }
  function majGo() {
    var g = $('atl-go'); if (!g || logo()) return;
    var k = lots(ST.nb).length, l = stylesCoches();
    // Point 268 : pendant le travail, le bouton montre une pastille qui tourne.
    if (ST.busy) g.innerHTML = '<span class="atl-spin mini"></span>' + (ST.attente > 1 ? ST.attente + ' images en cours…' : 'Génération en cours…');
    else g.innerHTML = esc('Générer ' + (k > 1 ? k + ' images' : '1 image') + (l.length > 1 && !ST.s.mix ? ' (' + (ST.nb > 1 ? ST.nb + ' par style' : 'une par style') + (ST.s.libre ? ', une idée par image' : '') + ')' : '')) + ' ' + prix(k, logo() ? FINIE : qualite());
    g.disabled = ST.busy || attendRecoche();
    var aide = [];
    if (attendRecoche()) { var e0 = $('atl-go-aide'); if (e0) e0.textContent = 'Images générées : les vignettes ont été décochées. Coche un ou plusieurs styles (ou change le message) pour générer à nouveau.'; return; }
    if (!ST.own.trim()) aide.push('Message vide : l’idée viendra de la carte (titre, effets).');
    if (!ST.s.styles.length) aide.push('Aucun style coché : « Charte officielle » sera utilisé.');
    if (ideesVoulues() > 1) aide.push(ideesVoulues() + ' idées différentes (une par image).');
    else aide.push('Style' + (l.length > 1 ? 's' : '') + ' : ' + l.map(A().styleName).join(ST.s.mix ? ' + ' : ', ') + (l.length > 1 ? (ST.s.mix ? ' (mélangés)' : '') : '') + '.');
    if (ST.ref) aide.push('D’après l’image de référence.');
    var e = $('atl-go-aide'); if (e) e.textContent = aide.join(' ');
    var c = $('atl-consigne'); if (c) c.innerHTML = '<b>Consigne envoyée :</b> ' + esc(ST.own.trim() || '(idée tirée de la carte)') + ' · marge de 15 à 20 % sur chaque bord';
  }
  // Consigne d'une image : le message + le style + les règles d'illustration (marges, sujet lisible).
  function consigne(msgPrompt, sty) { return msgPrompt + '. Art style: ' + A().stylesText(sty) + '. ' + regles(); }
  function rendreCentre() {
    var M = $('atl-mid');
    if (!ST.cur) { M.innerHTML = '<div class="atl-empty">Aucune ' + (logo() ? 'version du logo' : 'image') + ' pour l’instant.<br>' + (logo() ? 'Suis les étapes à gauche, puis « Générer ».' : 'Écris ce que tu veux voir à gauche (ou rien : l’idée vient de la carte), coche des styles à droite, puis « Générer ».') + '</div>'; return; }
    if (logo()) {
      M.innerHTML = '<div class="atl-prev">Fond transparent (damier) : seul le dessin est posé sur la carte.</div><canvas id="atl-canvas" class="atl-damier"></canvas><div class="atl-prev">' + esc(ST.cur.fr || '') + '</div>';
      dessiner(); return;
    }
    var b = ST.busy;
    // Point 28 (habillage 2) : tous les réglages du haut dans UNE barre compacte (elle ne passe à la ligne que si la place manque).
    var h = '<div class="atl-barre"><span class="atl-vues"><button type="button" class="atl-chip' + (ST.vue === 'carte' ? ' on' : '') + '" data-vue="carte" title="Image entière ; le rectangle blanc montre la partie visible sur la carte">Dans la carte</button>' +
      '<button type="button" class="atl-chip' + (ST.vue === 'image' ? ' on' : '') + '" data-vue="image" title="Image seule (marges de 15-20 % en pointillés)">Image seule</button></span>';
    // Point 491 : l'image affichée est un brouillon : une version finie, même scène, en qualité moyenne ou haute.
    if (ST.cur.q === BROUILLON) h += '<div class="atl-tools atl-affiner"><span class="tm-brouillon">Brouillon</span>' + affinerHtml('data-aff', 'atl-mini', b) + '</div>';
    if (ST.vue === 'carte') {
      // Point 142.1 et 142.2 : cadrage en direct et « Remplir les zones vides ».
      var c = cad(ST.cur);
      h += '<div class="atl-tools"><button type="button" class="atl-mini" id="atl-zm"' + (b ? ' disabled' : '') + ' title="Dézoomer">−</button><span class="atl-zoom" id="atl-zv">' + Math.round(c.z * 100) + ' %</span>' +
        '<button type="button" class="atl-mini" id="atl-zp"' + (b ? ' disabled' : '') + ' title="Zoomer">+</button><button type="button" class="atl-mini" id="atl-z0"' + (b ? ' disabled' : '') + ' title="L’image couvre juste le cadre, centrée">↺ Recentrer</button>' +
        '<button type="button" class="atl-mini atl-fill tm-paye" id="atl-fill"' + (b ? ' disabled' : '') + ' title="OpenAI prolonge l’image dans les zones vides du cadre (l’originale reste dans la bande du bas)">Remplir les zones vides ' + prix(1, qualiteFin(ST.cur)) + '</button></div>' +
        // Point 148 : qualité d'impression de l'image cadrée et agrandissement par IA (dans le navigateur, gratuit).
        '<div class="atl-tools">' +
        '<button type="button" class="atl-mini atl-up" id="atl-up"' + (b ? ' disabled' : '') + ' title="Une IA d’agrandissement (ESRGAN) tourne dans ton navigateur : même image, cadrage gardé, détails fins reconstitués, jusqu’à 400 dpi. Gratuit, sans clé ; le modèle se télécharge la 1re fois. L’originale reste dans la bande du bas.">Améliorer la résolution (400 dpi)</button>' +
        // Point 20 (habillage) : « Redessiner la partie visible » : OpenAI recrée la partie cadrée en haute définition.
        '<span class="atl-fid" title="Subtile : la même image, seulement plus nette et plus détaillée. Forte : l’IA peut réinterpréter les petits détails et les textures.">Fidélité :' +
        VARI.map(function (o) { return '<button type="button" class="atl-chip' + (ST.fid === o[0] ? ' on' : '') + '" data-fid="' + o[0] + '">' + esc(o[1]) + '</button>'; }).join('') + '</span>' +
        '<button type="button" class="atl-mini tm-paye" id="atl-hd"' + (b ? ' disabled' : '') + ' title="OpenAI redessine la partie de l’image visible dans le cadre, en haute définition (détails recréés, pas seulement agrandis). Le résultat arrive dans la bande du bas, avec un curseur avant / après ; l’originale reste.">Redessiner la partie visible ' + prix(1, FINIE) + '</button>' +
        (ST.cur.agr || ST.cur.av ? '<button type="button" class="atl-chip' + (ST.cmp ? ' on' : '') + '" id="atl-cmp" title="Curseur avant / après sur l’image">↔ Avant / après</button>' +
          (ST.cmp ? '<input type="range" id="atl-split" min="0" max="100" value="' + ST.split + '" title="Glisse : à gauche l’originale, à droite l’agrandie">' : '') +
          '<button type="button" class="atl-mini" id="atl-orig" title="Revenir à l’image d’origine (elle est dans la bande du bas)">↩ Originale</button>' : '') + '</div>';
    } else {
      h += '<div class="atl-tools"><button type="button" class="atl-chip' + (ST.zSel ? ' on' : '') + '" id="atl-zsel" title="Trace un rectangle sur l’image à la souris">Sélectionner une zone</button>' +
        (ST.zone ? '<button type="button" class="atl-mini" id="atl-zdel">✕ Effacer la zone</button>' : '') + '</div>';
      // Point 142.3 : que faire de la zone sélectionnée ; le message de gauche dit comment (bouton « Modifier l'image affichée »).
      if (ST.zone) h += '<div class="atl-tools">' + ZONE_ACT.map(function (o) { return '<button type="button" class="atl-chip' + (ST.zAct === o[0] ? ' on' : '') + '" data-zact="' + o[0] + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>';
    }
    h += reglagesHtml() + '</div>';   // point 312 ; fin de la barre compacte (point 28)
    h += '<div class="atl-cvbox"><canvas id="atl-canvas" class="atl-damier' + (ST.vue !== 'carte' && ST.zSel ? ' atl-cross' : '') + '"></canvas>' +
      (ST.vue === 'carte' ? '<span class="atl-dpi-pastille" id="atl-dpi" style="display:none"></span>' : '') +
      (ST.remplit ? '<div class="atl-lock" id="atl-lock"><div class="atl-spin"></div><div>OpenAI remplit les zones vides… image verrouillée</div></div>' : '') + '</div>';
    h += '<div class="atl-prev">' + (ST.vue === 'carte' ? 'Souris sur l’image : glisse pour la déplacer, molette pour zoomer ; « Mettre sur la carte » garde ce cadrage. ' : ST.zSel ? 'Trace un rectangle autour de l’élément. ' : ST.zone ? 'Choisis quoi faire de la zone, écris sous l’image ce que tu veux, puis « Modifier l’image ». ' : '') + esc(ST.cur.fr || '') + '</div>';
    h += discuHtml();
    M.innerHTML = h;
    brancherDiscu(M);
    M.querySelectorAll('[data-aff]').forEach(function (x) { x.onclick = function () { affiner(x.getAttribute('data-aff')); }; });
    M.querySelectorAll('[data-vue]').forEach(function (x) { x.onclick = function () { ST.vue = x.getAttribute('data-vue'); rendreCentre(); }; });
    M.querySelectorAll('[data-zact]').forEach(function (x) { x.onclick = function () { ST.zAct = x.getAttribute('data-zact'); rendreCentre(); }; });
    var cv = $('atl-canvas');
    brancherReglages();
    if (ST.vue === 'carte') {
      var zoom = function (f) { if (ST.busy) return; var c2 = cad(ST.cur); c2.z = Math.max(0.3, Math.min(5, Math.round(c2.z * f * 1000) / 1000)); majZoom(); };
      $('atl-zm').onclick = function () { zoom(1 / 1.1); };
      $('atl-zp').onclick = function () { zoom(1.1); };
      $('atl-z0').onclick = function () { if (ST.busy) return; ST.cur.cad = { z: 1, dx: 0, dy: 0 }; majZoom(); };
      $('atl-fill').onclick = function () { remplir(); };
      $('atl-up').onclick = function () { ameliorer(); };
      var cm = $('atl-cmp'); if (cm) cm.onclick = function () { ST.cmp = !ST.cmp; rendreCentre(); };
      var sp = $('atl-split'); if (sp) sp.oninput = function () { ST.split = Number(sp.value); dessiner(); };
      var og = $('atl-orig'); if (og) og.onclick = function () { var o = byId((ST.cur.agr || ST.cur.av).src); if (o) { ST.cur = o; ST.cmp = false; rendreCentre(); rendreHist(); } };
      M.querySelectorAll('[data-fid]').forEach(function (x) { x.onclick = function () { ST.fid = x.getAttribute('data-fid'); M.querySelectorAll('[data-fid]').forEach(function (y) { y.classList.toggle('on', y === x); }); }; });
      $('atl-hd').onclick = function () { redessiner(); };
      // Point 255 : la molette ne zoome que si la souris est sur l'image (dans la fenêtre d'illustration) ; ailleurs, la page défile.
      cv.addEventListener('wheel', function (ev) { if (ST.busy || !surImage(cv, ev)) return; ev.preventDefault(); zoom(ev.deltaY < 0 ? 1.08 : 1 / 1.08); }, { passive: false });
      cv.addEventListener('pointermove', function (ev) { if (!cv._glisse) cv.style.cursor = ST.busy ? 'wait' : surImage(cv, ev) ? 'grab' : 'default'; });
      glisser(cv, function (d) { var c3 = cad(ST.cur); c3.dx = Math.round(c3.dx + d.x); c3.dy = Math.round(c3.dy + d.y); dessiner(); });
    } else {
      $('atl-zsel').onclick = function () { ST.zSel = !ST.zSel; rendreCentre(); };
      var zd = $('atl-zdel'); if (zd) zd.onclick = function () { ST.zone = null; rendreCentre(); };
      if (ST.zSel) tracerZone(cv);
    }
    dessiner();
  }
  // ---------- Point 312 : luminosité et contraste (curseurs -100 à +100, aperçu en direct, image d'origine intacte) ----------
  // Point 160 (habillage 10) : + Vignettage (v, 0 à 100, 0 = rien), dessiné par le site, qui suit l'image.
  function lumDe(it) { if (!it.lum) it.lum = { l: 0, c: 0, v: 0, s: 0 }; if (it.lum.v == null) it.lum.v = 0; if (it.lum.s == null) it.lum.s = 0; return it.lum; }
  function reglagesHtml() {
    var r = lumDe(ST.cur), b = ST.busy ? ' disabled' : '';
    function curseur(k, nom, ic) {
      var vg = k === 'v';
      return '<label class="atl-reg" title="' + (vg ? 'Vignettage : bords assombris, centre clair (0 = rien, 100 = très fort)' : nom + ' de l’image (de -100 à +100 ; 0 = image d’origine)') + '">' + (ic ? ic + ' ' : '') + nom +
        ' <input type="range" id="atl-' + k + '" min="' + (vg ? 0 : -100) + '" max="100" step="1" value="' + r[k] + '"' + b + '> <b id="atl-' + k + 'v">' + (r[k] > 0 && !vg ? '+' : '') + r[k] + '</b></label>';
    }
    // Point 161 (habillage 10) : « Alertes » = zébrures rouges (blancs cramés) et bleues (noirs bouchés), à l'écran seulement.
    return '<div class="atl-tools atl-regs">' + curseur('l', 'Luminosité', '') + curseur('c', 'Contraste', '') + curseur('s', 'Saturation', '') + curseur('v', 'Vignettage', '') +
      '<button type="button" class="atl-mini" id="atl-lum0"' + b + ' title="Luminosité, contraste, saturation et vignettage remis à 0">↺ Zéro</button>' +
      '<button type="button" class="atl-chip' + (ST_ALERTES.on ? ' on' : '') + '" id="atl-alertes" title="Zébrures rouges = blancs cramés (plus aucun détail), bleues = noirs bouchés. Seulement à l’écran : jamais sur l’image ni sur la carte. Le bouton devient orange quand trop de zones sont touchées, même éteint.">Alertes</button>' +
      '<span class="atl-alv" id="atl-alv"></span></div>';
  }
  function brancherReglages() {
    if (!ST.cur || logo()) return;
    ['l', 'c', 's', 'v'].forEach(function (k) {
      var e = $('atl-' + k); if (!e) return;
      e.oninput = function () { var r = lumDe(ST.cur); r[k] = Number(e.value) || 0; var v = $('atl-' + k + 'v'); if (v) v.textContent = (r[k] > 0 && k !== 'v' ? '+' : '') + r[k]; dessiner(); surCarte(); };
    });
    var z = $('atl-lum0'); if (z) z.onclick = function () { ST.cur.lum = { l: 0, c: 0, v: 0, s: 0 }; rendreCentre(); surCarte(); };
    var al = $('atl-alertes'); if (al) al.onclick = function () {
      ST_ALERTES.on = !ST_ALERTES.on;
      try { localStorage.setItem('tm_atl_alertes', ST_ALERTES.on ? '1' : '0'); } catch (e) { /* rien */ }
      al.classList.toggle('on', ST_ALERTES.on); dessiner();
    };
    majAlertes();
  }
  // ---------- Point 161 (habillage 10) : alertes blancs cramés / noirs bouchés ----------
  // Calcul sur une copie réduite (320 px au plus) de la partie visible de l'image, avec luminosité, contraste et vignettage :
  // cramé = les trois couleurs à 250 ou plus, bouché = les trois à 5 ou moins. Les zébrures ne sont dessinées que sur
  // l'aperçu de l'Atelier (jamais dans l'image, jamais sur la carte ni à l'export).
  var ST_ALERTES = { on: (function () { try { return localStorage.getItem('tm_atl_alertes') === '1'; } catch (e) { return false; } })(), res: null }, ALERTE_SEUIL = 2;
  function analyseAlertes(im, R, clip, it) {
    try {
      var s = Math.min(1, 320 / Math.max(clip.w, clip.h)), w = Math.max(1, Math.round(clip.w * s)), h = Math.max(1, Math.round(clip.h * s));
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      var g = c.getContext('2d');
      g.scale(s, s); g.translate(-clip.x, -clip.y);
      var fl = it.direct ? lumFiltre(it.lum) : filtreDe(it); if (fl) g.filter = fl;
      g.drawImage(im, R.x, R.y, R.w, R.h); g.filter = 'none';
      if (typeof vignetteDessin === 'function') vignetteDessin(g, R.x, R.y, R.w, R.h, it.lum);
      var p = g.getImageData(0, 0, w, h).data, mk = document.createElement('canvas'); mk.width = w; mk.height = h;
      var mg = mk.getContext('2d'), md = mg.createImageData(w, h), q = md.data, n = 0, hi = 0, lo = 0;
      for (var j = 0, i = 0; j < w * h; j++, i += 4) {
        if (p[i + 3] < 128) continue;
        n++;
        var rr = p[i], gg = p[i + 1], bb = p[i + 2], raie = (((j % w) + Math.floor(j / w)) % 8) < 4;
        if (rr >= 250 && gg >= 250 && bb >= 250) { hi++; if (raie) { q[i] = 235; q[i + 1] = 20; q[i + 2] = 20; q[i + 3] = 235; } }
        else if (rr <= 5 && gg <= 5 && bb <= 5) { lo++; if (raie) { q[i] = 40; q[i + 1] = 110; q[i + 2] = 255; q[i + 3] = 235; } }
      }
      mg.putImageData(md, 0, 0);
      return { hi: n ? hi / n * 100 : 0, lo: n ? lo / n * 100 : 0, mask: mk };
    } catch (e) { return null; }   // image d'un autre site non lisible : pas d'alerte
  }
  function pct(v) { return v > 0 && v < 0.5 ? 'moins de 1 %' : Math.round(v) + ' %'; }
  function majAlertes() {
    var r = ST_ALERTES.res, b = $('atl-alertes'), t = $('atl-alv'); if (!b) return;
    var haut = !!r && (r.hi > ALERTE_SEUIL || r.lo > ALERTE_SEUIL);
    b.classList.toggle('atl-alerte-haut', haut);
    if (t) {
      var m = [];
      if (r && r.hi >= 0.05) m.push(pct(r.hi) + ' cramé');
      if (r && r.lo >= 0.05) m.push(pct(r.lo) + ' bouché');
      t.textContent = r ? (m.length ? m.join(' · ') : 'Rien de cramé ni de bouché') : '';
      t.className = 'atl-alv' + (haut ? ' haut' : '');
    }
  }
  function dessinerAlertes(x, im, R, clip, it, ox, oy) {
    ST_ALERTES.res = clip && clip.w > 0 && clip.h > 0 ? analyseAlertes(im, R, clip, it) : null;
    majAlertes();
    if (!ST_ALERTES.on || !ST_ALERTES.res) return;
    x.save(); x.imageSmoothingEnabled = false;
    x.drawImage(ST_ALERTES.res.mask, clip.x - ox, clip.y - oy, clip.w, clip.h);
    x.restore();
  }
  // L'image affichée est déjà sur la carte : le réglage s'y voit tout de suite (enregistré dans l'historique au relâché).
  var _lumT = null;
  function surCarte() {
    var it = ST.cur; if (!it || !window.aLayers) return;
    Object.keys(aLayers).forEach(function (id) {
      var l = aLayers[id]; if (!l || l._atlId !== it.id) return;
      l._lum = lumCouche(it.lum); if (!l._lum) delete l._lum;
      if (typeof drawProject === 'function') drawProject();
      clearTimeout(_lumT); _lumT = setTimeout(function () { if (typeof saveToHistory === 'function') saveToHistory(); }, 400);
    });
  }
  // Réglages rangés dans le calque (RAW) : { l, c } et v seulement s'il y a du vignettage (point 160) ; null = rien.
  function lumCouche(r) { return lumPropre(r); }
  function filtreDe(it) { return (typeof lumFiltre === 'function' && it && !logo()) ? lumFiltre(it.lum) : ''; }
  function majZoom() { var e = $('atl-zv'); if (e && ST.cur) e.textContent = Math.round(cad(ST.cur).z * 100) + ' %'; dessiner(); }
  // Point 255 : la souris est-elle sur l'image (partie visible dans la fenêtre d'illustration, jamais sur le bord de la carte) ?
  function surImage(cv, ev) {
    var z = cv._actif; if (!z) return false;
    var r = cv.getBoundingClientRect(), k = cv.width / Math.max(1, r.width), x = (ev.clientX - r.left) * k, y = (ev.clientY - r.top) * k;
    return x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h;
  }
  // Glisser à la souris sur l'image : d = déplacement en pixels du canevas (donc de la carte).
  function glisser(cv, f) {
    cv.addEventListener('pointerdown', function (ev) {
      if (ST.busy || !surImage(cv, ev)) return;
      ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (e) { console.warn("[TM]", e); }
      var k = cv.width / Math.max(1, cv.getBoundingClientRect().width), x0 = ev.clientX, y0 = ev.clientY;
      cv._glisse = true; cv.style.cursor = 'grabbing';
      function mv(e2) { if (ST.busy) return; var d = { x: (e2.clientX - x0) * k, y: (e2.clientY - y0) * k }; x0 = e2.clientX; y0 = e2.clientY; f(d); }
      function up() { cv._glisse = false; cv.style.cursor = 'grab'; cv.removeEventListener('pointermove', mv); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); }
      cv.addEventListener('pointermove', mv); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    });
  }
  // Cadrage d'une image (point 142.1) : z = zoom, dx / dy = décalage en pixels de carte (voir TMAssist.img.cadRect).
  function cad(it) { if (!it.cad) it.cad = { z: (A().largeDe && A().largeDe(it)) || 1, dx: 0, dy: 0 }; return it.cad; }   // point 800 : scène large = posée agrandie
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
        if (ST.zone) ST.zSel = false;
        rendreCentre();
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
    var W = !logo() && A().artFrameRect ? A().artFrameRect() : null, surCarteV = !logo() && ST.vue === 'carte' && W;
    charger(it.url).then(function (im) {
      if (ST.cur !== it || !$('atl-canvas')) return;
      var x = cv.getContext('2d');
      if (surCarteV) {
        // Point 235 (22 décembre) : plus de cadre de carte par-dessus l'aperçu : l'image se voit ENTIÈRE. Un trait et un voile
        // léger montrent la partie visible sur la carte (W) ; les zones vides montrent le damier (point 255).
        // (ox, oy) = coin de l'aperçu, en pixels de carte ; il ne bouge pas pendant un glisser. Très zoomée, l'image n'est
        // montrée que jusqu'à une fois et demie la fenêtre de chaque côté.
        var R = A().cadRect(im.naturalWidth, im.naturalHeight, cad(it), W);
        if (!cv._glisse || !cv._region) {
          var mg = Math.round(Math.max(W.w, W.h) * 0.03);
          var gx0 = Math.max(Math.min(R.x, W.x), W.x - W.w * 1.5) - mg, gy0 = Math.max(Math.min(R.y, W.y), W.y - W.h * 1.5) - mg;
          var gx1 = Math.min(Math.max(R.x + R.w, W.x + W.w), W.x + W.w * 2.5) + mg, gy1 = Math.min(Math.max(R.y + R.h, W.y + W.h), W.y + W.h * 2.5) + mg;
          cv._region = [Math.floor(gx0), Math.floor(gy0), Math.ceil(gx1 - gx0), Math.ceil(gy1 - gy0)];
        }
        var ox = cv._region[0], oy = cv._region[1], cw = cv._region[2], ch = cv._region[3];
        if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
        tailleApercu(cv);
        x.clearRect(0, 0, cv.width, cv.height);
        // Partie de l'image visible sur la carte (alertes, dpi) ; la souris zoome et déplace partout sur l'image.
        var ax = Math.max(R.x, W.x), ay = Math.max(R.y, W.y), aw = Math.min(R.x + R.w, W.x + W.w) - ax, ah = Math.min(R.y + R.h, W.y + W.h) - ay;
        cv._actif = { x: R.x - ox, y: R.y - oy, w: R.w, h: R.h };
        var fl = filtreDe(it); if (fl) x.filter = fl;
        x.drawImage(im, R.x - ox, R.y - oy, R.w, R.h);
        x.filter = 'none';
        if (typeof vignetteDessin === 'function') vignetteDessin(x, R.x - ox, R.y - oy, R.w, R.h, it.lum);   // point 160
        dessinerAlertes(x, im, R, aw > 0 && ah > 0 ? { x: ax, y: ay, w: aw, h: ah } : null, it, ox, oy);   // point 161
        x.save(); x.fillStyle = 'rgba(8,12,20,.45)'; x.beginPath(); x.rect(0, 0, cw, ch); x.rect(W.x - ox, W.y - oy, W.w, W.h); x.fill('evenodd');
        x.strokeStyle = '#fff'; x.lineWidth = Math.max(2, cw / 420); x.strokeRect(W.x - ox, W.y - oy, W.w, W.h); x.restore();
        majDpi(it, im, R, cv, W.x - ox + 10, W.y - oy + 10);
        // Point 148 : avant / après : à gauche du curseur, l'image d'origine à la même place.
        var o0 = (it.agr || it.av) && ST.cmp ? byId((it.agr || it.av).src) : null, im0 = o0 && _cache[o0.url];
        if (im0) {
          var g = it.agr, sx = W.x - ox + W.w * ST.split / 100;
          x.save(); x.beginPath(); x.rect(0, 0, sx, cv.height); x.clip();
          x.clearRect(0, 0, sx, cv.height);
          if (g) { var k0 = R.w / g.cw; x.drawImage(im0, R.x - ox - g.cx * k0, R.y - oy - g.cy * k0, im0.naturalWidth * k0, im0.naturalHeight * k0); }
          else { var R0 = A().cadRect(im0.naturalWidth, im0.naturalHeight, cad(o0), W); var f0 = filtreDe(o0); if (f0) x.filter = f0; x.drawImage(im0, R0.x - ox, R0.y - oy, R0.w, R0.h); x.filter = 'none'; }
          x.restore();
          x.save(); x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(sx, 0); x.lineTo(sx, cv.height); x.stroke();
          x.font = 'bold 22px Roboto, sans-serif'; x.fillStyle = '#fff'; x.shadowColor = '#000'; x.shadowBlur = 4;
          x.textAlign = 'right'; x.fillText('AVANT', sx - 10, W.y - oy + 30); x.textAlign = 'left'; x.fillText('APRÈS (IA)', sx + 10, W.y - oy + 30); x.restore();
        } else if (o0) charger(o0.url).then(function () { dessiner(); });
        // Le cadre comme sur la carte : modèle redessiné en tranches si la hauteur de l'image a été réglée (point 284).
      } else if (logo()) {
        cv.width = im.naturalWidth; cv.height = im.naturalHeight; x.drawImage(im, 0, 0);
      } else {
        if (cv.width !== im.naturalWidth || cv.height !== im.naturalHeight) { cv.width = im.naturalWidth; cv.height = im.naturalHeight; }
        var fl2 = filtreDe(it); if (fl2) x.filter = fl2;
        x.drawImage(im, 0, 0);
        x.filter = 'none';
        var R2 = { x: 0, y: 0, w: im.naturalWidth, h: im.naturalHeight };
        if (typeof vignetteDessin === 'function') vignetteDessin(x, 0, 0, R2.w, R2.h, it.lum);   // point 160
        dessinerAlertes(x, im, R2, R2, it, 0, 0);   // point 161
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
  // Point 37 (habillage 3) : l'aperçu « Dans la carte » prend toute la place libre du centre (largeur de la colonne, hauteur
  // limitée comme avant), même s'il faut l'agrandir à l'écran ; ses proportions ne changent jamais.
  function tailleApercu(cv) {
    var mid = cv.closest('.atl-mid'); if (!mid || !cv.width || !cv.height) return;
    var lw = mid.clientWidth - 4, lh = Math.max(160, window.innerHeight * 0.94 - 318);
    var w = Math.floor(Math.min(lw, lh * cv.width / cv.height));
    if (w > 0) { cv.style.width = w + 'px'; cv.style.height = Math.floor(w * cv.height / cv.width) + 'px'; cv.style.maxHeight = 'none'; }
  }
  // ---------- Point 148 : dpi de l'image cadrée et agrandissement par IA ----------
  var DPI_CIBLE = 400;
  function dpiDe(im, R) { return Math.round(300 * Math.min(im.naturalWidth / R.w, im.naturalHeight / R.h)); }
  // Point 21 (habillage) : pastille « ● N dpi » comme sur la carte (vert / orange / rouge, violet si agrandie par IA),
  // posée dans le coin en haut à gauche de l'image (cx, cy : coin de la fenêtre d'illustration, en pixels du canevas).
  function majDpi(it, im, R, cv, cx, cy) {
    var e = $('atl-dpi'); if (!e) return;
    var d = dpiDe(im, R), n = window.TMErgo && TMErgo.dpiNiveau ? TMErgo.dpiNiveau(d) : { mot: '', c: '#888' };
    var g = it.agr, fx = function (v) { return String(Math.round(v * 10) / 10).replace('.', ','); };
    e.textContent = d + ' dpi' + (g ? ' · agrandie ×' + fx(g.f) : '');
    e.style.background = g ? '#7b3fd0' : n.c;
    e.title = g ? 'Image agrandie par IA ×' + fx(g.f) + ' : ses vrais pixels font ' + Math.round(d / g.f) + ' dpi' : 'Qualité d’impression : ' + (n.mot || '') + ' (300 dpi ou plus = bonne)';
    if (cv && cv.width) { var k = (cv.clientWidth || cv.width) / cv.width; e.style.left = Math.round(cv.offsetLeft + cx * k) + 'px'; e.style.top = Math.round(cv.offsetTop + cy * k) + 'px'; }
    e.style.display = '';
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
  // Toile agrandie ×fr par l'IA (elle travaille en ×2, ×3 ou ×4, puis l'image est ramenée pile à la taille voulue).
  function agrandirToile(c, fr, scale, dire) {
    return libsUp(scale).then(function (up) {
      var txt = 'L’IA agrandit l’image ×' + scale + ' dans ton navigateur (quelques secondes)… ';
      dire(txt + '0 %');
      return up.upscale(c, { output: 'base64', patchSize: 64, padding: 6, awaitNextFrame: true, progress: function (p) { dire(txt + Math.round(p * 100) + ' %'); } })
        .then(function (b64) { try { up.dispose(); } catch (e) { console.warn("[TM]", e); } return charger(/^data:/.test(b64) ? b64 : 'data:image/png;base64,' + b64); });
    }).then(function (big) {
      var o = document.createElement('canvas'); o.width = Math.round(c.width * fr); o.height = Math.round(c.height * fr);
      var ox = o.getContext('2d'); ox.imageSmoothingQuality = 'high'; ox.drawImage(big, 0, 0, o.width, o.height);
      return o;
    });
  }
  // Point 256 : une image ENTIÈRE portée à 400 dpi sur la carte (gratuit, dans le navigateur). Rend { url, f } ; f = 1 si elle
  // y est déjà.
  // fenetre (facultatif) : celle d'une autre carte que la carte affichée (point 321).
  function agrandirEntiere(url, dire, fenetre) {
    var W = fenetre || A().artFrameRect(); if (!W) return Promise.resolve({ url: url, f: 1 });
    return charger(url).then(function (im) {
      var f = DPI_CIBLE / dpiDe(im, A().cadRect(im.naturalWidth, im.naturalHeight, { z: 1, dx: 0, dy: 0 }, W)); if (f <= 1.02) return { url: url, f: 1 };
      var scale = f <= 2 ? 2 : f <= 3 ? 3 : 4, c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0);
      f = Math.min(f, scale);
      return agrandirToile(c, f, scale, dire || function () { }).then(function (o) { return { url: o.toDataURL('image/jpeg', 0.93), f: Math.round(f * 100) / 100 }; });
    });
  }
  // Point 240 : « Remplir les zones vides » depuis la zone à droite de la carte : sans ouvrir la fenêtre, le résultat va tout seul
  // sur la carte (Ctrl+Z pour annuler). Rend '' ou le message d'erreur.
  function remplirCarte() {
    var l = window.TMErgo && TMErgo.artLayer(); if (!l) return Promise.resolve('Il n’y a pas d’illustration sur la carte.');
    ouvrirCouche(Object.keys(aLayers).filter(function (k) { return aLayers[k] === l; })[0]);
    var o = $('atl-overlay'), sig = ST.sig; o.classList.add('hidden');
    if (ST.busy) return Promise.resolve('L’Atelier d’images travaille déjà : attends la fin.');
    return remplir().then(function (ok) {
      if (!ok) return $('atl-status').textContent || 'Aucune image reçue.';
      if (ST.sig !== sig || cardSig() !== sig) return 'La carte a changé : l’image prolongée est dans l’Atelier de l’autre carte.';
      $('atl-use').onclick(); return '';
    });
  }
  // Point 260 : « Modifier l'illustration » depuis la zone à droite de la carte (js/zone-rapide.js), sans ouvrir la fenêtre.
  // o = { texte, styles (identifiants), zero }. Point 537 : plusieurs styles = une image par style, d'un coup. zero = nouvelle image d'après la description ; sinon l'image de la carte est
  // corrigée. Rend { avant, apres, toutes, manque } (images de l'Atelier, avant = null sans illustration, apres = la première, toutes = une par
  // style, manque = message si certaines ont échoué) ; l'erreur porte un message clair.
  function retoucherCarte(o) {
    var a = A(), l = window.TMErgo && TMErgo.artLayer(), zero = !!o.zero || !l, txt = String(o.texte || '').trim(), choix = (o.styles || []).slice();
    if (!a.keyOai()) { a.openKeys(); return Promise.reject(new Error('Ajoute ta clé API OpenAI dans Paramètres.')); }
    if (l) ouvrirCouche(Object.keys(aLayers).filter(function (k) { return aLayers[k] === l; })[0]); else open(null);
    $('atl-overlay').classList.add('hidden');
    if (ST.busy) return Promise.reject(new Error('L’Atelier d’images travaille déjà : attends la fin.'));
    var base = l ? ST.cur : null, etat = ST, avant = ST.hist.slice(), p;
    if (zero) {
      var stys = choix.length ? choix : [{ nom: 'Style libre', consigne: 'the art style that best serves this scene' }];
      var pr = function (sty) { return (txt ? 'Card illustration. Scene (the description may be written in French): ' + txt : sansStyle(base || {})) + '. Art style: ' + a.styleText(sty) + '. ' + regles(); };
      p = serie(stys.length, stys.length > 1 ? 'OpenAI dessine ' + stys.length + ' images, une par style (20 secondes)…' : 'OpenAI dessine la nouvelle image (20 secondes)…', function (i) { return a.drawOne(a.keyOai(), pr(stys[i])); },
        function (url, i) { return { fr: txt || (base && base.fr) || '', prompt: pr(stys[i]), style: stys[i] }; });
    } else {
      // Même moteur que « Modifier cette image » : une image par style ; les styles cochés de l'Atelier sont remis aussitôt.
      var g = { styles: ST.s.styles, nb: ST.nb, mix: ST.s.mix };
      ST.zone = null; ST.modif = txt || 'change only the art style'; ST.s.styles = choix; ST.s.mix = false; ST.nb = 1; DEHORS = true;
      try { p = modifier(); } finally { DEHORS = false; ST.s.styles = g.styles; ST.nb = g.nb; ST.s.mix = g.mix; }
    }
    return p.then(function (ok) {
      var dit = $('atl-status').textContent, toutes = etat.hist.filter(function (x) { return avant.indexOf(x) < 0; });
      if (!toutes.length) throw new Error(dit || 'Aucune image reçue.');
      toutes.sort(function (x, y) { return choix.indexOf(x.style) - choix.indexOf(y.style); });   // dans l'ordre des styles choisis
      var t = a.artSize().split('x'), r = l ? Number(l.swidth) / Number(l.sheight) : 0;
      // Image corrigée : même cadrage (si elle a les mêmes proportions) et mêmes réglages de lumière que celle d'avant.
      if (!zero && base) toutes.forEach(function (it) { if (base.lum) it.lum = { l: base.lum.l, c: base.lum.c, v: base.lum.v, s: base.lum.s || 0 }; if (base.cad && Math.abs(r / (t[0] / t[1]) - 1) < 0.03) it.cad = { z: base.cad.z, dx: base.cad.dx, dy: base.cad.dy }; });
      return { avant: base, apres: toutes[0], toutes: toutes, manque: ok ? '' : dit };
    });
  }
  // ---------- « Améliorer cette image » (point 491) ----------
  // Les illustrations arrivent en brouillon (qualité basse, bien moins chère). Celle qui plaît est redessinée en qualité
  // normale ou élevée. Le brouillon reste (bande du bas, « Toutes mes images »).
  // Point 601 (27 décembre) : la version finie n'est plus une retouche du brouillon (elle restait trop proche, avec des détails partout). Claude
  // regarde le brouillon et le décrit en texte ; OpenAI dessine une NOUVELLE image à partir de cette description. Sans clé Claude (ou si Claude
  // ne répond pas) : on repart de la description qui a servi au brouillon ; image sans description (importée) : elle sert de point de départ.
  var LISIBLE = ' This is artwork for a small printed game card, seen at 6 cm wide: ONE main subject, large, sharp and instantly recognisable, carries almost all of the detail. ' +
    'The background stays simple and calm: a few big soft shapes, less contrast, less texture and less detail than the subject, never busy, no clutter, no extra little objects or characters. ';
  var REPARTIR = 'This picture is only a rough first idea for a card illustration. Paint a new and clearly better picture of the same idea: keep the main subject, the mood and the art style, ' +
    'but feel free to change the pose, the viewpoint, the composition and the setting to make it stronger. Do not trace the sketch and do not simply sharpen it.';
  var DECRIRE = 'Tu regardes le brouillon d’une illustration de carte de jeu de société. Décris-le pour qu’un illustrateur en peigne une NOUVELLE version, plus belle, sans voir le brouillon. ' +
    '"scene" : EN ANGLAIS, 40 à 80 mots : le sujet principal (ce que c’est, ce qu’il fait, ses traits distinctifs), le décor en quelques mots seulement, la lumière et les vraies couleurs des principaux éléments (celle du sujet, celle du fond, celles qui tranchent). ' +
    'Garde l’idée, pas les défauts : ne parle ni des maladresses du dessin, ni des petits objets sans importance, ni des détails de l’arrière-plan. "style" : EN ANGLAIS, le style de dessin en 3 à 10 mots (technique, trait, rendu). ' +
    'Aucun nom de jeu ni d’artiste ; une œuvre, un personnage parodié ou du domaine public, une marque détournée ou une personne réelle seulement si l’idée de départ les nomme ou si le brouillon en est clairement la parodie. Aucun texte écrit dans l’image, sauf le logo de cette marque ou un mot bien lisible dans le brouillon qui fait partie de l’idée (donne-le entre guillemets).';
  var DECRIRE_SCHEMA = { type: 'object', additionalProperties: false, required: ['scene', 'style'], properties: { scene: { type: 'string' }, style: { type: 'string' } } };
  // Rend { scene, style }, ou null si Claude n'est pas joignable.
  function decrire(it) {
    var s = window.TMImport && TMImport.shared, key = s && lsGet(s.lsKey); if (!key) return Promise.resolve(null);
    var model = TMNiveaux.modele('claude', 'cadrage');
    return charger(it.url).then(function (im) {
      var k = Math.min(1, 768 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      var b64 = c.toDataURL('image/jpeg', 0.85).split(',')[1], idee = it.fr ? 'Idée de départ de l’auteur : « ' + it.fr + ' ». ' : '';
      return TMClaude.appeler({ key: key, model: model, maxTokens: 2000, effort: 'low', system: function () { return DECRIRE; }, schema: function () { return DECRIRE_SCHEMA; },
        content: function (avec) { return [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } }, { type: 'text', text: idee + 'Décris ce brouillon.' + (avec ? '' : ' Réponds uniquement en JSON conforme à ce schéma : ' + JSON.stringify(DECRIRE_SCHEMA)) }]; } });
    }).then(function (r) {
      if (!r.res.ok) throw new Error(s.apiErrorMessage(r.res, r.data));
      s.addStats(TMCost.appel('cadrage', model, r.data.usage));
      var j = s.extractJson((r.data.content || []).filter(function (x) { return x.type === 'text'; }).map(function (x) { return x.text; }).join(''));
      return String(j.scene || '').trim() ? { scene: String(j.scene).trim(), style: String(j.style || '').trim() } : null;
    }).catch(function (e) { console.warn('[TM] description du brouillon :', e); return null; });
  }
  // Les deux boutons (qualité moyenne conseillée, haute en choix), avec leur prix. attr : attribut qui porte la qualité.
  function affinerHtml(attr, cl, occupe) {
    var d = occupe ? ' disabled' : '';
    return '<button type="button" class="' + cl + ' tm-paye" ' + attr + '="medium"' + d + ' title="OpenAI dessine une nouvelle image d’après l’idée de ce brouillon : sujet net, arrière-plan simple. Elle peut être assez différente ; le brouillon reste.">Améliorer cette image ' + prix(1, 'medium') + '</button>' +
      '<button type="button" class="' + cl + ' tm-paye" ' + attr + '="high"' + d + ' title="Même chose, dans la meilleure qualité d’OpenAI (plus cher). La qualité normale suffit le plus souvent pour une carte imprimée.">En haute qualité ' + prix(1, 'high') + '</button>';
  }
  // Rend l'adresse de la version finie de it (une image { url, … }). info.neuve : image redessinée d'après un texte, donc à cadrer de nouveau.
  function finir(it, q, info) {
    return decrire(it).then(function (d) {
      var a = A(), scene = d ? d.scene : it.prompt ? sansStyle(it) : '', st = styleDe(it) || (d && d.style) || '';
      if (info) info.neuve = true;
      if (scene) return a.drawOne(a.keyOai(), scene + '.' + LISIBLE + (st ? 'Art style: ' + st + '. ' : '') + regles(), undefined, { quality: q });
      return editer(a.keyOai(), it, REPARTIR + LISIBLE + (st ? 'Art style: ' + st + '. ' : '') + regles(), { q: q });
    });
  }
  // ---------- Point 712 : mode « Fidèle à l'original » de l'optimisation ----------
  // L'illustration d'origine redessinée en mieux, sans rien changer à ce qu'elle montre. cadrage = { regles, taille, fenetre } de SA carte
  // (elle peut se préparer pendant qu'une autre est affichée). L'image part au format de la fenêtre, coupée autour du sujet s'il est connu.
  // Les règles habituelles de composition n'y sont pas : elles feraient changer la scène.
  var EMBELLIR = 'Repaint this exact card illustration as a cleaner, sharper and more beautiful version of itself. Someone who knows the original must recognise it immediately, as if the same artist had been given more time. ' +
    'Keep the same subject, the same pose, the same viewpoint, the same composition and framing, the same setting, the same colours and the same art style. Do not add, remove, replace or move any element. ' +
    'Improve only the execution: crisp details on the main subject, clean lines, richer light and depth, natural textures; remove blur, noise, print dots, scan or compression artefacts, and any leftover of a card frame, icon or text along the edges. ' +
    'Fill the whole image edge to edge: no border, no frame, no added text, letters or numbers.';
  function embellir(o, cadrage, q) {
    var t = String(cadrage.taille).split('x'), w = Number(t[0]), h = Number(t[1]);
    return charger(o.url).then(function (im) {
      var iw = im.naturalWidth, ih = im.naturalHeight, k = Math.max(w / iw, h / ih), dw = iw * k, dh = ih * k, s = Array.isArray(o.sujet) ? o.sujet : null;
      function bord(cadre, taille, a, b) { return Math.max(cadre - taille, Math.min(0, cadre / 2 - (s ? (a + b) / 2 : 0.5) * taille)); }
      var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; x.imageSmoothingQuality = 'high';
      x.drawImage(im, bord(w, dw, s && s[0], s && s[2]), bord(h, dh, s && s[1], s && s[3]), dw, dh);
      return canBlob(c);
    }).then(function (blob) { return editer(A().keyOai(), o, EMBELLIR, { image: blob, taille: cadrage.taille, q: q }); });
  }
  // La composition change : ni le cadrage, ni la place du sujet, ni la lumière réglés sur le brouillon ne valent pour la nouvelle image.
  function ficheFinie(base) { return { fr: base.fr || '', prompt: base.prompt, style: base.style, styles: base.styles, nomStyle: base.nomStyle }; }
  function affiner(q) {
    var base = ST.cur; q = q === 'high' ? 'high' : 'medium';
    if (!cle() || !base || ST.busy || logo()) return Promise.resolve(false);
    return serie(1, 'OpenAI dessine une nouvelle image d’après le brouillon (30 secondes)…', function () { return finir(base, q); }, function () { return ficheFinie(base); }, null, q);
  }
  // Le brouillon posé sur la carte, sans ouvrir la fenêtre. Rend { avant, apres } ; l'erreur porte un message clair.
  function affinerCarte(q) {
    var a = A(), l = window.TMErgo && TMErgo.artLayer();
    if (!l) return Promise.reject(new Error('Il n’y a pas d’illustration sur la carte.'));
    if (!a.keyOai()) { a.openKeys(); return Promise.reject(new Error('Ajoute ta clé API OpenAI dans Paramètres.')); }
    ouvrirCouche(Object.keys(aLayers).filter(function (k) { return aLayers[k] === l; })[0]);
    $('atl-overlay').classList.add('hidden');
    if (ST.busy) return Promise.reject(new Error('L’Atelier d’images travaille déjà : attends la fin.'));
    var base = ST.cur, etat = ST;
    return affiner(q).then(function (ok) { if (!ok) throw new Error($('atl-status').textContent || 'Aucune image reçue.'); return { avant: base, apres: etat.cur }; });
  }
  // Cadrage et lumière actuels de l'image posée, gardés avec elle avant qu'une autre la remplace.
  function noterCadrage(it) { var l = coucheDe(it); if (l) etatDepuisCouche(it, l); }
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
      return agrandirToile(c, fr, scale, status).then(function (o) {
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
  // ---------- Points 253, 261 à 263 : les styles (colonne de droite) ----------
  function rendreDroite() {
    if (logo()) return rendreDroiteLogo();
    var a = A(), R = $('atl-right'), sc = R.scrollTop, h = '';
    // Vignettes : fichiers du site (custom_assets/styles/), plus de boutons provisoires (points 268 et suivants).
    h += '<div class="atl-band" id="atl-band"></div>';
    // Point 16 (habillage) : styles favoris : étoile sur chaque vignette, filtre « Favoris » (gardé dans ce navigateur).
    var fv = favoris();
    h += '<div class="atl-filtres"><button type="button" class="atl-chip' + (!FAV_SEUL ? ' on' : '') + '" data-ffav="0">Tous les styles</button>' +
      '<button type="button" class="atl-chip' + (FAV_SEUL ? ' on' : '') + '" data-ffav="1" title="Seulement tes styles favoris (étoile sur une vignette)">★ Favoris (' + fv.length + ')</button></div>' +
      // Point 163 (habillage 10) : « Rechercher un style » : filtre en tapant (nom et famille, sans accents ni majuscules).
      '<div class="atl-cherche"><input type="search" id="atl-cherche" placeholder="Rechercher un style" autocomplete="off" value="' + esc(CHERCHE) + '" title="Tape une partie du nom du style ou de sa famille (accents et majuscules ignorés)">' +
      '<button type="button" id="atl-cherche-x" title="Effacer la recherche"' + (CHERCHE ? '' : ' style="display:none"') + '>✕</button></div>' +
      '<div class="atl-rien" id="atl-rien" style="display:none">Aucun style ne correspond à cette recherche.</div>';
    var famDe = {}; a.stylesParFamille().forEach(function (g) { g.styles.forEach(function (st) { famDe[st[2]] = g.nom; }); });
    var vg = function (st) {
      var on = ST.s.styles.indexOf(st[2]) >= 0, f = fv.indexOf(st[2]) >= 0;
      return '<div class="atl-vg' + (on ? ' on' : '') + '" data-sty="' + st[2] + '" data-cherche="' + esc(sansAccents(st[0] + ' ' + (famDe[st[2]] || ''))) + '" title="' + esc(st[0]) + '" role="checkbox" aria-checked="' + on + '">' + a.vignetteHtml(st) +
        '<span class="atl-coche">✓</span><button type="button" class="atl-fav' + (f ? ' on' : '') + '" data-fav="' + st[2] + '" title="' + (f ? 'Retirer des favoris' : 'Ajouter aux favoris') + '">' + (f ? '★' : '☆') + '</button><span class="atl-vg-n">' + esc(st[0]) + '</span></div>';
    };
    if (FAV_SEUL) {
      var lf = a.STYLES.filter(function (st) { return fv.indexOf(st[2]) >= 0; });
      h += lf.length ? '<div class="atl-fam">Mes favoris</div><div class="atl-vgs">' + lf.map(vg).join('') + '</div>' : '<div class="atl-fav-vide">Aucun favori pour l’instant : clique l’étoile ☆ d’une vignette pour l’ajouter ici.</div>';
    } else a.stylesParFamille().forEach(function (g) { h += '<div class="atl-fam">' + esc(g.nom) + '</div><div class="atl-vgs">' + g.styles.map(vg).join('') + '</div>'; });
    R.innerHTML = h; R.scrollTop = sc;
    rendreBande();
    // Point 253 : un clic = surbrillance, rien n'est redessiné (la colonne ne bouge pas).
    R.querySelectorAll('[data-sty]').forEach(function (x) { x.onclick = function () { basculerStyle(x.getAttribute('data-sty')); }; });
    R.querySelectorAll('[data-fav]').forEach(function (x) { x.onclick = function (e) { e.stopPropagation(); basculerFavori(x.getAttribute('data-fav')); }; });
    R.querySelectorAll('[data-ffav]').forEach(function (x) { x.onclick = function () { FAV_SEUL = x.getAttribute('data-ffav') === '1'; R.scrollTop = 0; rendreDroite(); }; });
    var ci = $('atl-cherche'), cx = $('atl-cherche-x');
    if (ci) {
      ci.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Escape' && ci.value) { e.preventDefault(); ci.value = ''; CHERCHE = ''; filtrerStyles(); } });
      ci.oninput = function () { CHERCHE = ci.value; filtrerStyles(); };
    }
    if (cx) cx.onclick = function () { CHERCHE = ''; if (ci) { ci.value = ''; ci.focus(); } filtrerStyles(); };
    filtrerStyles();
  }
  // Point 163 : filtre des vignettes (affichage seulement : les cases cochées ne changent pas, la liste n'est pas redessinée).
  var CHERCHE = '';
  function sansAccents(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function filtrerStyles() {
    var R = $('atl-right'); if (!R) return;
    var mots = sansAccents(CHERCHE).split(/\s+/).filter(Boolean), n = 0;
    R.querySelectorAll('.atl-vgs .atl-vg').forEach(function (v) {
      var t = v.getAttribute('data-cherche') || '', ok = mots.every(function (m) { return t.indexOf(m) >= 0; });
      v.style.display = ok ? '' : 'none'; if (ok) n++;
    });
    R.querySelectorAll('.atl-vgs').forEach(function (g) {
      var vis = Array.prototype.some.call(g.querySelectorAll('.atl-vg'), function (v) { return v.style.display !== 'none'; });
      g.style.display = vis ? '' : 'none';
      var t = g.previousElementSibling; if (t && t.classList.contains('atl-fam')) t.style.display = vis ? '' : 'none';
    });
    var r = $('atl-rien'); if (r) r.style.display = mots.length && !n ? '' : 'none';
    var x = $('atl-cherche-x'); if (x) x.style.display = CHERCHE ? '' : 'none';
  }
  var LS_FAV = 'tm_styles_favoris', FAV_SEUL = false;
  function favoris() { try { var l = JSON.parse(lsGet(LS_FAV) || '[]'); return Array.isArray(l) ? l.filter(function (x) { return typeof x === 'string'; }) : []; } catch (e) { return []; } }
  function basculerFavori(id) {
    var l = favoris(), i = l.indexOf(id);
    if (i >= 0) l.splice(i, 1); else l.push(id);
    lsSet(LS_FAV, l.length ? JSON.stringify(l) : null);
    var on = i < 0;
    if (FAV_SEUL) { rendreDroite(); return; }
    document.querySelectorAll('#atl-right [data-fav="' + id + '"]').forEach(function (x) { x.classList.toggle('on', on); x.textContent = on ? '★' : '☆'; x.title = on ? 'Retirer des favoris' : 'Ajouter aux favoris'; });
    var b = document.querySelector('#atl-right [data-ffav="1"]'); if (b) b.textContent = '★ Favoris (' + l.length + ')';
  }
  function basculerStyle(id) {
    var l = ST.s.styles.filter(function (y) { return y !== id; });
    if (l.length === ST.s.styles.length) l.push(id);
    ST.s.styles = l;
    if (l.length) ST.genFait = false;   // point 269 : un style recoché rend « Générer » de nouveau utile
    var on = l.indexOf(id) >= 0;
    document.querySelectorAll('#atl-right [data-sty="' + id + '"]').forEach(function (x) { x.classList.toggle('on', on); x.setAttribute('aria-checked', String(on)); });
    rendreBande(); majGo(); majDiscu();
  }
  // Bande des styles cochés, fixe en haut de la colonne (hauteur fixe : la grille ne saute pas quand on coche).
  function rendreBande() {
    var B = $('atl-band'); if (!B) return;
    var a = A(), l = ST.s.styles;
    B.innerHTML = '<div class="atl-band-t"><span>' + (l.length ? l.length + ' style' + (l.length > 1 ? 's' : '') + ' coché' + (l.length > 1 ? 's' : '') + (l.length > 1 && !ST.s.mix ? ' : une image par style' : '') : 'Aucun style coché : « Charte officielle » sera utilisé') + '</span>' +
      (l.length > 1 ? '<label style="cursor:pointer;white-space:nowrap"><input type="checkbox" id="atl-mix" style="width:auto;margin:0 3px 0 0;vertical-align:middle"' + (ST.s.mix ? ' checked' : '') + '>Mélanger en une seule image</label>' : '') +
      (l.length ? '<button type="button" class="atl-mini" id="atl-unall" title="Décocher tous les styles">Tout décocher</button>' : '') + '</div>' +
      '<div class="atl-band-l">' + l.map(function (id) { return '<button type="button" class="atl-chip on" data-unsty="' + id + '" title="Décocher">' + esc(a.styleName(id)) + ' ✕</button>'; }).join('') + '</div>' +
      // Point 271 : même scène déclinée dans chaque style, ou une idée différente par image (un style par vignette).
      (l.length > 1 && !ST.s.mix ? '<div class="atl-libre"><button type="button" class="atl-chip' + (!ST.s.libre ? ' on' : '') + '" data-libre="0" title="La même scène (ton message, ou une idée tirée de la carte) dessinée dans chaque style coché">Même description pour tous les styles</button>' +
        '<button type="button" class="atl-chip' + (ST.s.libre ? ' on' : '') + '" data-libre="1" title="Une idée différente pour chaque image, toujours dans l’esprit de ton message et de la carte ; chaque vignette garde son style">Plus libre (une idée par image)</button></div>' : '');
    B.querySelectorAll('[data-libre]').forEach(function (x) { x.onclick = function () { ST.s.libre = x.getAttribute('data-libre') === '1'; rendreBande(); majGo(); }; });
    B.querySelectorAll('[data-unsty]').forEach(function (x) { x.onclick = function () { basculerStyle(x.getAttribute('data-unsty')); }; });
    var mx = $('atl-mix'); if (mx) mx.onchange = function () { ST.s.mix = mx.checked; rendreBande(); majGo(); majDiscu(); };
    var un = $('atl-unall'); if (un) un.onclick = function () { ST.s.styles.slice().forEach(basculerStyle); };
  }
  // Mode logo : versions, discussion avec le graphiste et demandes rapides cumulables (inchangé).
  function nbRet() { return Object.keys(ST.ret).filter(function (k) { return ST.ret[k]; }).length + (ST.free.trim() ? 1 : 0); }
  function rendreDroiteLogo() {
    var R = $('atl-right'), b = ST.busy, LR = RET_LOGO, h = '';
    var idx = ST.cur ? ST.hist.indexOf(ST.cur) : -1;
    h += '<div class="atl-step"><h4>Versions</h4><button type="button" class="atl-btn alt" id="atl-back"' + (idx > 0 && !b ? '' : ' disabled') + '>↶ Version précédente</button></div>';
    h += '<div class="atl-step atl-ret"><h4>Discussion avec le graphiste</h4>';
    if (ST.chat.length) h += '<div class="atl-chat" id="atl-chat">' + ST.chat.map(function (m) { return '<div class="' + (m.toi ? 'toi' : 'gra') + '">' + esc(m.txt) + '</div>'; }).join('') + '</div>';
    if (!ST.cur) h += '<div class="atl-prev">Choisis ou génère d’abord un logo.</div>';
    LR.forEach(function (r) {
      var bloque = r[3] && LR.some(function (o) { return o[0] !== r[0] && o[3] === r[3] && ST.ret[o[0]]; });
      h += '<label class="' + (bloque ? 'off' : '') + '" title="' + (bloque ? 'Opposée à une demande déjà cochée' : '') + '"><input type="checkbox" data-ret="' + r[0] + '"' + (ST.ret[r[0]] ? ' checked' : '') + (bloque || !ST.cur ? ' disabled' : '') + '> ' + esc(r[1]) + '</label>';
    });
    h += '<div class="atl-mic"><textarea id="atl-free" class="as-grand" rows="2" placeholder="Dis au graphiste ce que tu veux (ex. « sans le dôme », « plus sobre »)"' + (ST.cur ? '' : ' disabled') + '>' + esc(ST.free) + '</textarea>' + micHtml('atl-free') + '</div>';
    h += '<div class="atl-prev">Coche tes demandes puis « Retoucher ce logo » en bas : le graphiste refait le logo avec toutes tes demandes. Chaque version reste dans l’historique.</div></div>';
    R.innerHTML = h;
    var ch = $('atl-chat'); if (ch) ch.scrollTop = ch.scrollHeight;
    $('atl-back').onclick = function () { var i = ST.hist.indexOf(ST.cur); if (i > 0) { ST.cur = ST.hist[i - 1]; rendreCentre(); rendreDroite(); rendreHist(); } };
    wireMic(R, 'atl-free', function (t) { ST.free = (ST.free ? ST.free + ' ' : '') + t; var f2 = $('atl-free'); if (f2) f2.value = ST.free; rendreBas(); });
    R.querySelectorAll('[data-ret]').forEach(function (c) { c.onchange = function () { ST.ret[c.getAttribute('data-ret')] = c.checked; rendreDroite(); rendreBas(); }; });
    var f = $('atl-free'); f.oninput = function () { ST.free = f.value; rendreBas(); };
  }
  // ---------- Mode logo : le bouton unique, en bas (points 133 et 136) ----------
  function rendreBas() {
    var B = $('atl-go-bar'); if (!B) return;
    if (!logo()) { B.innerHTML = ''; return; }
    var q = ST.cur && nbRet() ? 'retouche' : 'nouvelle', n = ST.nb, s = n > 1 ? ' (' + n + ' versions)' : '', k = nbRet();
    var lib = q === 'retouche' ? 'Retoucher ce logo' + s : n > 1 ? 'Générer ' + n + ' logos (univers différents)' : 'Générer 1 logo';
    var aide = q === 'retouche' ? k + ' demande' + (k > 1 ? 's' : '') + ' : le logo affiché est retouché (l’ancienne version reste dans l’historique).' : 'Rien n’est coché à droite : nouveau logo d’après tes choix de gauche.';
    B.innerHTML = '<div class="atl-row"><span>Nombre :</span>' + NB.map(function (m) { return '<button type="button" class="atl-chip' + (ST.nb === m ? ' on' : '') + '" data-nb="' + m + '">' + m + ' ' + (m > 1 ? 'logos' : 'logo') + '</button>'; }).join('') + '</div>' +
      '<button type="button" class="atl-btn tm-paye" id="atl-go"' + (ST.busy ? ' disabled' : '') + '>' + esc(lib) + ' ' + prix(ST.nb, FINIE) + '</button><div class="atl-prev">' + esc(aide) + '</div>';
    B.querySelectorAll('[data-nb]').forEach(function (x) { x.onclick = function () { ST.nb = Number(x.getAttribute('data-nb')); rendreBas(); }; });
    $('atl-go').onclick = function () { lancer(); };
  }
  function lancer() {
    if (logo()) return ST.cur && nbRet() ? retoucherLogo(ST.nb) : genererLogo(ST.nb);
    return generer(ST.nb);
  }
  // Point 258 : la bande du bas (toujours visible) : les nouvelles images arrivent en premier, un clic les montre au centre.
  // Point 272 : plus d'épingle ; une petite étiquette discrète dit le style de chaque image. Point 268 : une case qui tourne
  // par image attendue. Point 270 : « 📎 Importer une image » (son style peut servir à « Variante de cette idée »).
  function styleLabel(it) {
    if (it.styleLib) return it.styleLib;
    if (it.importe) return 'Image importée';
    var a = A(), l = (it.styles && it.styles.length ? it.styles : it.style != null ? [it.style] : []);
    return l.map(a.styleName).join(' + ');
  }
  function rendreHist() {
    var H = $('atl-hist');
    var lab = '<div class="atl-hist-lab">' + (logo() ? 'Versions' : 'Images<br>(clic = aperçu au centre)') + '</div>' +
      (logo() ? '' : '<label class="atl-mini atl-imp" title="Ajoute une image de ton ordinateur (dessin trouvé ailleurs, ancienne illustration…) : « 🎲 Variante de cette idée » peut ensuite reprendre son style">📎 Importer une image<input type="file" id="atl-imp" accept="image/*" style="display:none"></label>');
    var att = ''; for (var w = 0; w < (ST.attente || 0); w++) att += '<div class="atl-th atl-wait" title="Image en cours de création"><div class="atl-spin"></div></div>';
    if (!ST.hist.length && !att) { H.innerHTML = lab + '<span class="atl-prev">Les nouvelles images apparaîtront ici.</span>'; brancherImport(H); gardes(H); return; }
    var l = ST.hist.slice().reverse();
    H.innerHTML = lab + att + l.map(function (it) {
      var sl = logo() ? '' : styleLabel(it);
      return '<div class="atl-th' + (ST.cur === it ? ' cur' : '') + '"><img src="' + it.url + '" data-h="' + it.id + '" title="' + esc((sl ? sl + ' · ' : '') + (it.fr || '')) + '">' +
        (ST.neuves[it.id] ? '<span class="atl-neuf">Nouveau</span>' : '') + (it.q === BROUILLON ? '<span class="tm-brouillon">Brouillon</span>' : '') + (sl ? '<span class="atl-sty">' + esc(sl) + '</span>' : '') + '</div>';
    }).join('');
    H.scrollLeft = 0;
    H.querySelectorAll('[data-h]').forEach(function (x) { x.onclick = function () { if (ST.busy && ST.remplit) return; ST.navBande = true; montrerHist(x.getAttribute('data-h')); }; });
    brancherImport(H);
    gardes(H);
  }
  function montrerHist(id) {
    var it = byId(id); if (!it) return;
    ST.cur = it; delete ST.neuves[id]; ST.zone = null; rendreCentre(); if (logo()) rendreDroite(); rendreHist();
    var th = document.querySelector('#atl-hist .atl-th.cur'); if (th && th.scrollIntoView) th.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  // Point 221 (habillage 18) : après un clic sur une image de la bande du bas, les flèches gauche / droite du clavier font
  // défiler les images (même ordre qu'à l'écran : la plus récente à gauche). Rien pendant la saisie dans un champ de texte.
  function flechesBande(e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    var ov = $('atl-overlay'); if (!ov || ov.classList.contains('hidden') || !ST || !ST.navBande) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target, tag = t && t.tagName ? t.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || (t && t.isContentEditable)) return;
    if (ST.busy && ST.remplit) return;
    var l = ST.hist.slice().reverse(); if (l.length < 2) return;
    var i = l.indexOf(ST.cur), j = i < 0 ? 0 : i + (e.key === 'ArrowRight' ? 1 : -1);
    e.preventDefault(); e.stopImmediatePropagation();
    if (j < 0 || j >= l.length) return;
    montrerHist(l[j].id);
  }
  function brancherImport(H) {
    var f = H.querySelector('#atl-imp'); if (!f) return;
    f.onchange = function () {
      var fi = f.files && f.files[0]; if (!fi) return;
      var fr = new FileReader();
      fr.onload = function () { reduire(fr.result, 1536).then(function (u) {
        ajouter({ id: uid(), url: u, fr: 'Image importée : ' + fi.name, prompt: '', style: null, styles: [], importe: true });
        rendreCentre(); rendreHist(); status('Image importée : « 🎲 Variante de cette idée » dessine une image complètement différente dans son style.');
      }); };
      fr.readAsDataURL(fi);
    };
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
  function occupe(v, m) { ST.busy = v; if (m != null) status(m); rendreHaut(); rendreGauche(); if (logo()) rendreDroite(); rendreBas(); if (!logo()) { majOutils(); majDiscu(); } }
  // Pendant un travail, les boutons du centre sont grisés (sans redessiner l'image ni perdre le cadrage).
  function majOutils() { ['atl-zm', 'atl-zp', 'atl-z0', 'atl-fill', 'atl-up', 'atl-hd'].forEach(function (id) { var e = $(id); if (e) e.disabled = ST.busy; }); }
  // Claude propose 4 idées de scènes d'après la carte. silencieux : pas de message d'attente (utilisé par Surprends-moi).
  function messages(silencieux) {
    var a = A(), ct = TMErgo.cardTexts();
    if (!ct.description && !ct.effects.length && !ct.title) { status('Pose d’abord des icônes ou écris un titre : les idées partent de la carte.', true); return Promise.resolve(false); }
    if (!silencieux) occupe(true, 'Claude cherche 4 façons de suggérer l’effet de la carte…');
    var txt = 'Propose 4 idées d’image TRÈS différentes pour cette carte : 4 « messages » à faire passer, chacun avec une scène différente et, si possible, une façon différente de la charte (action, conséquence, objet symbole). ' + a.iconicRule(4) +
      '"fr" = le message en 6 à 12 mots en français. "prompt" = la scène EN ANGLAIS (sujet, éléments clés), 30 à 60 mots, SANS style de dessin (il est choisi à part), ' +
      '' + a.NOMS_IMAGE + '.';
    // Point 753 : l'Atelier suit les pouces (images aimées et refusées de cette carte).
    var pouces = window.TMPouces ? TMPouces.consigne(['i']) : ''; if (pouces) txt += '\n' + pouces;
    return a.callClaude('i', a.ask('i', ct, txt)).then(function (o) {
      var l = (o.j.ideas || []).filter(function (x) { return x && x.prompt; }).map(function (x) { return { fr: String(x.fr || ''), prompt: String(x.prompt) }; }).slice(0, 4);
      if (!l.length) throw new Error('Claude n’a pas proposé d’idée, réessaie.');
      ST.msgs = l; ST.msg = -1; ST.used = {};
      if (window.TMAssist && TMAssist.ideesAtelier) TMAssist.ideesAtelier(l);   // point 164 : gardées avec la carte
      if (!silencieux) occupe(false, 'Clique une idée pour la mettre dans le message (tu peux la modifier).');
      else rendreGauche();
      return true;
    }).catch(function (e) { if (!silencieux) occupe(false); status((e && e.message) || String(e), true); return false; });
  }
  // Point 264 : une idée sur le thème de la carte, jamais la même deux fois de suite (idées de Claude, sinon titre et effets).
  function ideeCarte() {
    var pick = function () {
      var libres = ST.msgs.map(function (m, i) { return i; }).filter(function (i) { return !ST.used[i]; });
      if (!libres.length) return null;
      var i = rnd(libres); ST.used[i] = true; return ST.msgs[i];
    };
    var m = pick(); if (m) return Promise.resolve(m);
    return messages(true).then(function (ok) {
      var m2 = ok && pick(); if (m2) return m2;
      var ct = TMErgo.cardTexts();
      if (!ct.title && !ct.description && !ct.effects.length) throw new Error('Écris ce que tu veux voir dans « 1. Ce que tu veux voir », ou pose des icônes / un titre sur la carte.');
      var eff = ct.description || ct.effects.join(', ');
      return { fr: ct.title || eff, prompt: 'An evocative card illustration for "' + (ct.title || 'a science-fiction card') + '"' + (eff ? ', suggesting this effect: ' + eff : '') + '. Composition: ' + rnd(COMPOS) };
    });
  }
  function cle() {
    var a = A(), k = a.keyOai();
    if (!k) { status('Ajoute ta clé API OpenAI dans ⚙️ Paramètres → Clés API.', true); a.openKeys(); }
    return k;
  }
  function ajouter(it) {
    ST.hist.push(it); ST.cur = it; ST.neuves[it.id] = true; ST.zone = null;
    if (!it.logo && !it.importe) A().galAdd(it);
    else if (A().logoHistAdd) { it.name = it.name || ST.name; it.withName = ST.withName; A().logoHistAdd(it).then(function () { if (logo()) rendreHist(); }); }   // point 151
  }
  // Points 253 et 254 : « Générer » = un visuel par style coché ; message vide = idée tirée de la carte ; aucun style = charte.
  // Points 271 et 274 : plusieurs images = plusieurs idées VRAIMENT différentes (une par image en « Plus libre », une par
  // rang d'image sinon : la 1re image de chaque style a la même idée, la 2e une autre…). Point 269 : vignettes décochées après.
  function ideesVoulues() {
    var k = lots(ST.nb).length, l = stylesCoches();
    if (ST.s.mix && l.length > 1) return ST.nb;
    return ST.s.libre && l.length > 1 ? k : ST.nb;
  }
  function generer(n) {
    if (logo()) return genererLogo(n);
    if (ST.busy || attendRecoche()) return Promise.resolve(false);
    var key = cle(); if (!key) return Promise.resolve(false);
    var m = message(), groupes = lots(n || 1), nb = ideesVoulues(), coches = ST.s.styles.length > 0;
    var fini = function (ok) {
      if (coches && ok !== false) { ST.s.styles.slice().forEach(basculerStyle); ST.genFait = true; majGo(); }
      return ok;
    };
    if (nb <= 1) {
      if (m.prompt) return dessinerLots(key, m, groupes).then(fini);
      occupe(true, 'Message vide : je cherche une idée d’après la carte…');
      return ideeCarte().then(function (m2) { ST.busy = false; return dessinerLots(key, m2, groupes).then(fini); }, function (e) { occupe(false); status((e && e.message) || String(e), true); return false; });
    }
    occupe(true, 'Claude cherche ' + nb + ' idées bien différentes' + (m.prompt ? ' dans l’esprit de ton message' : ' d’après la carte') + '…');
    return ideesVariees(m, nb).then(function (ids) {
      ST.busy = false;
      var parLot = groupes.map(function (g, i) { return ids[(ST.s.libre || ST.s.mix || stylesCoches().length < 2 ? i : i % ST.nb) % ids.length]; });
      return dessinerLots(key, parLot, groupes).then(fini);
    }, function (e) { occupe(false); status((e && e.message) || String(e), true); return false; });
  }
  // nb idées TRÈS différentes (sujet, lieu, cadrage, moment), dans l'esprit du message (ou de la carte si le message est vide).
  // eviter = scène à ne pas refaire (point 270). Sans clé Claude : le message, avec des cadrages tirés sans répétition.
  function ideesVariees(m, nb, eviter) {
    var a = A(), ct = TMErgo.cardTexts();
    var base = m && m.prompt ? m : null;
    var secours = function () {
      var c = COMPOS.slice().sort(function () { return Math.random() - 0.5; }), out = [];
      var p0 = base ? base.prompt : 'An evocative card illustration for "' + (ct.title || 'a science-fiction card') + '"' + (ct.description ? ', suggesting this effect: ' + ct.description : '');
      for (var i = 0; i < nb; i++) out.push({ fr: (base ? base.fr : ct.title || 'Idée d’après la carte') + (nb > 1 ? ' (idée ' + (i + 1) + ')' : ''), prompt: p0 + '. Composition: ' + c[i % c.length] + (base ? '. Exactly the subject and scene described, nothing replaced or added.' : '. A completely different subject, place and viewpoint from any other version.') });
      return out;
    };
    if (!base && !ct.title && !ct.description && !ct.effects.length) return Promise.reject(new Error('Écris ce que tu veux voir dans « 1. Ce que tu veux voir », ou pose des icônes / un titre sur la carte.'));
    // Point 790 : ce que l'auteur a écrit est suivi à la lettre sur toutes les images ; seuls le cadrage, le moment et le style changent.
    var txt = 'Propose exactement ' + nb + ' idée' + (nb > 1 ? 's' : '') + ' d’image ' + (base ? '' : nb > 1 ? 'TRÈS différentes les unes des autres : sujet principal, lieu, cadrage, point de vue, moment et composition changent d’une idée à l’autre (pas la même scène vue autrement). ' : 'COMPLÈTEMENT nouvelle. ') +
      (base ? 'pour cette description de l’auteur : « ' + (base.fr || base.prompt) + ' ». ' + a.suivreConsigne(nb).replace(/Ce que la consigne ne dit pas[^.]*\. $/, '') : 'Elles illustrent cette carte. ') +
      (eviter ? 'Surtout PAS cette scène déjà dessinée (ni son sujet, ni sa composition) : « ' + eviter + ' ». ' : '') +
      a.iconicRule(nb, !!base) + '"fr" = l’idée en 6 à 12 mots en français. "prompt" = la scène EN ANGLAIS (sujet, éléments clés, cadrage), 30 à 60 mots, SANS style de dessin (il est choisi à part), ' +
      '' + a.NOMS_IMAGE + '.';
    // Point 753 : l'Atelier suit les pouces (images aimées et refusées de cette carte).
    var pouces = window.TMPouces ? TMPouces.consigne(['i']) : ''; if (pouces) txt += '\n' + pouces;
    return a.callClaude('i', a.ask('i', ct, txt)).then(function (o) {
      var l = (o.j.ideas || []).filter(function (x) { return x && x.prompt; }).map(function (x) { return { fr: String(x.fr || ''), prompt: String(x.prompt) }; }).slice(0, nb);
      if (!l.length) throw new Error('vide');
      var s2 = secours(); while (l.length < nb) l.push(s2[l.length]);
      return l;
    }).catch(function () { return secours(); });
  }
  // Dessine une image par lot de styles (en parallèle) ; chaque réussite arrive dans la bande du bas.
  // m = une idée pour tous les lots, ou une liste (une idée par lot, points 271 et 274).
  function dessinerLots(key, m, groupes) {
    var a = A(), k = groupes.length, liste = Array.isArray(m) ? m : null, q = qualite();
    ST.attente = k;
    occupe(true, k === 1 ? 'OpenAI dessine l’image (20 secondes)…' : 'OpenAI dessine les ' + k + ' images (20 secondes)…');
    rendreHist();
    // Point 142.4 : image de référence de style : OpenAI part de cette image, mais n'en garde que le style.
    var refTxt = ' Use the attached image ONLY as a style reference (colour palette, brushwork, rendering, mood): do not copy its subject, characters, objects or composition; draw a completely new scene.';
    var une = function (p) {
      if (!ST.ref) return a.drawOne(key, p, undefined, { quality: q });
      return blobDe(ST.ref).then(function (b) { return editer(key, { url: ST.ref }, p + refTxt, { image: b, q: q }); }).catch(function (e) {
        if (e && (e.status === 401 || e.status === 429)) throw e;
        return a.drawOne(key, p, undefined, { quality: q });
      });
    };
    var calls = groupes.map(function (sty, i) {
      var mi = liste ? liste[i] : m, p = consigne(mi.prompt, sty);
      return une(p).then(function (url) { ST.attente = Math.max(0, ST.attente - 1); ajouter({ id: uid(), url: url, fr: mi.fr + (groupes.length > 1 && !liste ? ' (' + sty.map(a.styleName).join(' + ') + ')' : ''), prompt: p, style: sty[0], styles: sty, q: q }); rendreHist(); majGo(); },
        function (e) { ST.attente = Math.max(0, ST.attente - 1); rendreHist(); return e; });
    });
    return Promise.all(calls).then(function (r) {
      var bad = r.filter(function (x) { return x instanceof Error; });
      ST.attente = 0;
      occupe(false, bad.length ? bad.length + ' image(s) en échec : ' + bad[0].message : (k === 1 ? 'Image prête.' : k + ' images prêtes : clique dans la bande du bas pour comparer.'));
      if (bad.length) status($('atl-status').textContent, true);
      rendreCentre(); rendreHist();
      return bad.length < k;
    });
  }
  // ---------- « Faire un croquis » (point 585) ----------
  // La surface de dessin est dans croquis.js. Page blanche : une image par style coché, comme « Générer ». Sur l'image affichée : l'image
  // propre ET l'image annotée partent ensemble, et OpenAI rend la même image avec les éléments dessinés ; son style est gardé.
  function croquer() {
    if (ST.busy || logo()) return;
    var a = A(), W = a.artFrameRect(), base = ST.cur;
    TMCroquis.ouvrir({
      parent: document.querySelector('#atl-overlay .atl-modal'), ratio: a.artRatio(), image: base ? base.url : null,
      place: function (im) { return placeImage(im, base, W); },
      etat: ST.croquis, message: ST.own,
      infos: function (fond) {
        var l = lots(ST.nb), n = fond === 'image' ? ST.nb : l.length;
        return { style: fond === 'image' ? 'Le style de l’image affichée est gardé.' : 'Style : ' + (ST.s.mix && l[0].length > 1 ? 'mélange de ' : '') + stylesCoches().map(a.styleName).join(', ') + ' (colonne de droite de l’Atelier).',
          bouton: (n > 1 ? 'Créer ' + n + ' illustrations' : 'Créer l’illustration') + ' ' + prix(n, fond === 'image' ? qualiteDe(base) : qualite()) };
      },
      garder: function (e, m) { ST.croquis = e.formes.length ? e : null; if (m !== ST.own) { ST.own = m; ST.msg = -1; } rendreGauche(); },
      generer: function (e, m) { return dessinerCroquis(e, m, base); }
    });
  }
  // Place de l'image dans la zone d'illustration (cadrage de l'Atelier), en fractions de la zone.
  function placeImage(im, base, W) {
    var F = W && A().cadRect(im.naturalWidth, im.naturalHeight, cad(base), W); if (!F) return { x: 0, y: 0, w: 1, h: 1 };
    return { x: (F.x - W.x) / W.w, y: (F.y - W.y) / W.h, w: F.w / W.w, h: F.h / W.h };
  }
  var PLAN = 'The marks are a PLAN, not part of the picture: each outlined shape is a placeholder for one element, and its position and size are the position and size wanted for that element in the final image ' +
    '(it fills its outline). Labels (often in French) say what each element is; stroke colours only tell the shapes apart. In the final image NO outline, stroke, label, letter or flat placeholder shape remains: every element is fully painted, ' +
    'with natural perspective, light and shadows, and blends into the scene. Elements of the plan:\n';
  // Les règles habituelles, sans celles qui décident du cadrage : ici c'est le croquis qui le fixe.
  function reglesPlan() { return regles().replace(/Safe margins for cropping:[\s\S]*?zoomed freely\. /, '').replace(/ ?Framing: [\s\S]*$/, ''); }
  function dessinerCroquis(e, m, base) {
    var a = A(), key = cle(); if (!key || ST.busy) return Promise.resolve(false);
    var T = tailleArt(), sur = e.fond === 'image' && base, scene = m ? ' The whole scene, in the words of the author: ' + m + '.' : '', liste = TMCroquis.plan(e), quoi = TMCroquis.noms(e).join(', ');
    var fr = 'Croquis' + (quoi || m ? ' : ' + (quoi || m) : ''), priorite = ' The positions and sizes of the plan win over any other framing rule.';
    return (sur ? charger(base.url) : Promise.resolve(null)).then(function (im) {
      var r = im && placeImage(im, base, a.artFrameRect()), propre = im && canBlob(TMCroquis.image({ fond: 'image', formes: [] }, T.w, T.h, im, r));
      return Promise.all([canBlob(TMCroquis.image(e, T.w, T.h, im, r)), propre]);
    }).then(function (b) {
      if (sur) {
        var q = qualiteDe(base), st = styleDe(base);
        var pr = 'Image 1 is the current card illustration. Image 2 is the same illustration with hand-drawn marks of the author on it. Redraw image 1 with the elements asked by the marks, added or changed at exactly those places and sizes. ' +
          'Everything that is not marked stays the same: scene, composition, palette, light and art style' + (st ? ' (' + st + ')' : '') + '. ' + PLAN + liste + '\n' + scene + ' No text, no frame, no border.' + priorite;
        return serie(ST.nb, 'OpenAI dessine ton croquis sur l’image (20 secondes)…', function () { return editer(key, base, pr, { images: [b[1], b[0]], q: q }); },
          function () { return { fr: (base.fr && !/^Croquis/.test(base.fr) ? base.fr + ' + ' : '') + fr, prompt: (base.prompt ? sansStyle(base) : 'the same scene') + (quoi ? '. Also in the scene: ' + quoi : '') + (st ? '. Art style: ' + st : '') + '. ' + regles(), style: base.style, styles: base.styles }; }, null, q);
      }
      var l = lots(ST.nb);
      return serie(l.length, l.length === 1 ? 'OpenAI transforme ton croquis en illustration (20 secondes)…' : 'OpenAI transforme ton croquis en ' + l.length + ' illustrations (20 secondes)…', function (i) {
        return editer(key, { url: '' }, 'Turn this rough hand-drawn plan into a finished, richly painted card illustration. ' + PLAN + liste + '\n' + scene + ' Invent a full background scenery that suits them. Art style: ' + a.stylesText(l[i]) + '. ' + reglesPlan() + priorite, { image: b[0], q: qualite() });
      }, function (u, i) { return { fr: fr + (l.length > 1 ? ' (' + l[i].map(a.styleName).join(' + ') + ')' : ''), prompt: consigne((quoi ? 'A scene with: ' + quoi : 'A scene') + (m ? '. ' + m : ''), l[i]), style: l[i][0], styles: l[i] }; });
    }).catch(function (x) { occupe(false); status((x && x.message) || String(x), true); return false; });
  }
  // Point 270 : « Variante de cette idée » : on garde le style graphique de l'image affichée, tout le reste change
  // (autre sujet, autre scène). Image importée (style inconnu) : elle sert de référence de style.
  function varianteIdee() {
    var a = A(), base = ST.cur; if (ST.busy) return Promise.resolve(false);
    if (!base) { status('« Variante de cette idée » part de l’image affichée au centre : « Générer » d’abord, importe une image (📎 en bas) ou clique une image dans la bande du bas.', true); return Promise.resolve(false); }
    var key = cle(); if (!key) return Promise.resolve(false);
    var sty = base.importe ? [] : stylesDe(base), deja = base.importe ? '' : sansStyle(base);
    occupe(true, 'Claude cherche une idée complètement différente, dans le même style…');
    return ideesVariees(message(), 1, deja).then(function (ids) {
      var mi = ids[0];
      if (sty.length) { ST.busy = false; return dessinerLots(key, [mi], [sty]); }
      // Style inconnu (image importée ou ancienne image) : l'image elle-même sert de référence de style.
      var p = mi.prompt + '. ' + regles() + ' Use the attached image ONLY as a style reference (colour palette, brushwork, rendering, mood, line work): keep exactly the same art style, but do not copy its subject, characters, objects or composition; draw a completely different scene.';
      return serie(1, 'OpenAI dessine une image complètement différente dans le style de l’image affichée (20 secondes)…',
        function () { return blobDe(base.url).then(function (b) {
          return editer(key, base, p, { image: b, q: qualite() }).catch(function (e) { if (!e.safety) throw e; return a.rewriteSafe(p).then(function (p2) { return editer(key, base, p2, { image: b, q: qualite() }); }); });   // point 623
        }); },
        function () { return { fr: mi.fr + ' (variante d’idée)', prompt: p, style: base.style, styles: base.styles, importe: base.importe, styleLib: base.importe ? 'Style de l’image importée' : base.styleLib }; }, null, qualite());
    }, function (e) { occupe(false); status((e && e.message) || String(e), true); return false; });
  }
  // Points 14 et 15 (habillage, 19 décembre) : la modification de l'image affichée se fait dans le champ de discussion
  // SOUS l'image (le champ du haut ne sert qu'à la première image). Styles cochés à droite : une image modifiée par style
  // coché (× « Images par style »), chacune redessinée dans son style ; aucun style coché : le style de l'image est gardé.
  // L'image d'avant reste dans la bande du bas. Une zone sélectionnée (vue « Image seule ») limite la retouche à la zone.
  function lotsModif() {
    var l = ST.s.styles.slice(), n = ST.nb || 1, out = [];
    if (!l.length) { for (var i = 0; i < n; i++) out.push(null); return out; }
    if (ST.s.mix && l.length > 1) { for (var j = 0; j < n; j++) out.push(l); return out; }
    l.forEach(function (st) { for (var k = 0; k < n; k++) out.push([st]); });
    return out;
  }
  function modifier() {
    var a = A(), base = ST.cur, txt = (ST.modif || '').trim();
    if (!base) { status('Il n’y a pas encore d’image au centre : « Générer » d’abord, ou clique une image dans la bande du bas.', true); return Promise.resolve(false); }
    if (ST.zone) return parZone(ST.nb);
    if (!txt) { status('Écris d’abord sous l’image ce qu’il faut changer (ex. « ajoute un rover au loin »).', true); var f = $('atl-modif'); if (f) f.focus(); return Promise.resolve(false); }
    var key = cle(); if (!key || ST.busy) return Promise.resolve(false);
    var jobs = lotsModif(), st0 = styleDe(base), q = qualiteDe(base);
    var fini = function (ok) { if (ok !== false) { ST.discu.push(txt); ST.modif = ''; rendreCentre(); } return ok; };
    return serie(jobs.length, jobs.length > 1 ? 'OpenAI modifie l’image dans ' + jobs.length + ' versions (20 secondes)…' : 'OpenAI modifie l’image (20 secondes)…',
      function (i) {
        var sty = jobs[i], stx = sty ? a.stylesText(sty) : st0;
        var pr = 'Edit this card illustration following this request (it may be written in French): ' + txt + '. ' +
          (sty ? 'Redraw it in this art style: ' + stx + '. Keep the same subject, composition and framing unless the request asks to change them. ' : 'Keep everything else (subject, composition, framing, colour palette, art style) unless the request asks to change it. ') + regles();
        var redo = sansStyle(base) + '. Changes: ' + txt + '.' + (stx ? ' Art style: ' + stx + '.' : '') + ' ' + regles();
        return editer(key, base, pr, { q: q }).catch(function (e) { if (e && (e.status === 401 || e.status === 429)) throw e; return a.drawOne(key, redo, undefined, { quality: q }); });
      },
      function (url, i) {
        var sty = jobs[i];
        return { fr: (base.fr || '') + ' (modifiée : ' + txt + ')', prompt: sansStyle(base) + '. Changes: ' + txt + '.' + (sty ? ' Art style: ' + a.stylesText(sty) + '.' : st0 ? ' Art style: ' + st0 + '.' : '') + ' ' + regles(),
          style: sty ? sty[0] : base.style, styles: sty || base.styles, nomStyle: sty ? '' : base.nomStyle };
      }, null, q).then(fini);
  }
  function discuHtml() {
    if (logo() || !ST.cur) return '';
    var k = ST.zone ? ST.nb : lotsModif().length, l = ST.s.styles, b = ST.busy;
    var aide = ST.zone ? 'Seule la zone sélectionnée change.' : l.length ? (l.length > 1 && !ST.s.mix ? 'Une image par style coché (' + l.map(A().styleName).join(', ') + ').' : 'Style coché : ' + l.map(A().styleName).join(' + ') + '.') : 'Le style de l’image est gardé (coche des styles à droite pour la redessiner dans d’autres styles).';
    // Point 28 (habillage 2) : sur une seule ligne (champ + bouton), repliable ; l'aide passe au survol.
    return '<details class="atl-discu"' + (ST.discuPlie ? '' : ' open') + '><summary class="atl-discu-t">Modifier cette image</summary>' +
      (ST.discu.length ? '<div class="atl-discu-hist">Déjà demandé : ' + ST.discu.slice(-4).map(function (t) { return '« ' + esc(t) + ' »'; }).join(' · ') + '</div>' : '') +
      '<div class="atl-discu-ligne"><div class="atl-mic"><textarea id="atl-modif" rows="1" title="' + esc(aide + ' L’image d’avant reste dans la bande du bas.') + '" placeholder="Ce qu’il faut changer : « ajoute un rover au loin », « enlève le nuage »… (Entrée pour envoyer)">' + esc(ST.modif) + '</textarea>' + micHtml('atl-modif') + '</div>' +
      '<button type="button" class="atl-btn tm-paye" id="atl-modif-go"' + (b ? ' disabled' : '') + ' title="' + esc(aide) + '">Modifier l’image' + (k > 1 ? ' (' + k + ' images)' : '') + ' ' + prix(k, qualiteDe(ST.cur)) + '</button></div></details>';
  }
  function brancherDiscu(M) {
    var dt = M.querySelector('details.atl-discu'); if (dt) dt.addEventListener('toggle', function () { ST.discuPlie = !dt.open; });
    var f = M.querySelector('#atl-modif'); if (!f) return;
    f.oninput = function () { ST.modif = f.value; };
    f.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); modifier(); } });
    wireMic(M, 'atl-modif', function (t) { ST.modif = (ST.modif ? ST.modif + ' ' : '') + t; var f2 = $('atl-modif'); if (f2) f2.value = ST.modif; });
    $('atl-modif-go').onclick = function () { modifier(); };
  }
  function majDiscu() { var g = $('atl-modif-go'); if (!g || logo() || !ST.cur) return; var M = $('atl-mid'), old = M.querySelector('.atl-discu'); if (!old) return; var d = document.createElement('div'); d.innerHTML = discuHtml(); old.replaceWith(d.firstChild); brancherDiscu(M); }
  // Point 20 (habillage) : « Redessiner la partie visible » : la partie de l'image visible dans le cadre de la carte est
  // envoyée à l'IA d'édition d'images d'OpenAI, qui la recrée en haute définition (fidélité subtile ou forte). Le résultat
  // couvre exactement le cadre (même cadrage) et arrive dans la bande du bas avec un curseur avant / après ; l'original reste.
  function redessiner() {
    var a = A(), key = cle(), base = ST.cur; if (!key || !base || ST.busy || logo()) return Promise.resolve(false);
    var W = a.artFrameRect ? a.artFrameRect() : null; if (!W) { status('Ce modèle de carte n’a pas de fenêtre d’illustration connue.', true); return Promise.resolve(false); }
    var T = tailleArt(), forte = ST.fid === 'forte';
    return charger(base.url).then(function (im) {
      var F = a.cadRect(im.naturalWidth, im.naturalHeight, cad(base), W);
      var Rr = W.w / W.h > T.w / T.h ? { w: W.w, h: W.w * T.h / T.w } : { w: W.h * T.w / T.h, h: W.h };
      Rr.x = W.x + W.w / 2 - Rr.w / 2; Rr.y = W.y + W.h / 2 - Rr.h / 2;
      var k = T.w / Rr.w, c = document.createElement('canvas'); c.width = T.w; c.height = T.h;
      var cx = c.getContext('2d'), fl = filtreDe(base); if (fl) cx.filter = fl;
      cx.imageSmoothingQuality = 'high'; cx.drawImage(im, (F.x - Rr.x) * k, (F.y - Rr.y) * k, F.w * k, F.h * k);
      var pr = forte
        ? 'Recreate this card illustration as a high-definition picture with rich, sharp, crisp detail. Keep the same composition, framing, subjects, positions, colour palette and art style, but you may freely reinterpret small details and textures so that it looks like a true high-resolution artwork. Remove any blur, noise or pixelation. Fill any transparent border seamlessly. No text, no frame.'
        : 'Redraw this exact card illustration as a crisp high-definition version: keep exactly the same composition, framing, subjects and their positions, colours, lighting and art style; do not add or remove any element. Only recreate fine, clean, sharp detail and remove blur, noise and pixelation. Fill any transparent border seamlessly. No text, no frame.';
      return canBlob(c).then(function (b) {
        return serie(1, 'OpenAI redessine la partie visible en haute définition (fidélité ' + (forte ? 'forte' : 'subtile') + ', 20 secondes)…',
          function () { return editer(key, base, pr, { image: b, q: FINIE }); },
          function () { return { fr: (base.fr || '') + ' (redessinée en HD, fidélité ' + (forte ? 'forte' : 'subtile') + ')', prompt: base.prompt, style: base.style, styles: base.styles, cad: { z: 1, dx: 0, dy: 0 }, av: { src: base.id } }; },
          function () { ST.cmp = true; ST.split = 50; }, FINIE);
      });
    }).catch(function (e) { occupe(false); status((e && e.message) || String(e), true); return false; });
  }
  // Point 264 : les trois « Surprends-moi ».
  // Point 753 : le hasard suit les pouces, comme les propositions (TMPouces.tirage) : jamais un style enfantin, jouet ou jeu vidéo 3D
  // (TMPouces.auHasard) ; une fois sur deux un style aimé s'il y en a ; un style « rare » une fois sur huit seulement. Le choix à la main reste entier.
  function styleAuHasard(sauf) {
    var P = window.TMPouces, l = A().STYLES.filter(function (st) { return (sauf || []).indexOf(st[2]) < 0 && (!P || P.auHasard(st)); });
    if (!l.length) l = A().STYLES.filter(function (st) { return !P || P.auHasard(st); });
    if (!P) return rnd(l)[2];
    var aimes = l.filter(function (st) { return P.etatStyle(st[2]) === 'aime'; }), rares = l.filter(function (st) { return P.etatStyle(st[2]) === 'rare'; }),
      autres = l.filter(function (st) { var e = P.etatStyle(st[2]); return e !== 'aime' && e !== 'rare'; });
    if (aimes.length && (Math.random() < 0.5 || !autres.length)) return rnd(aimes)[2];
    if (rares.length && (Math.random() < 1 / 8 || !autres.length)) return rnd(rares)[2];
    return rnd(autres.length ? autres : l)[2];
  }
  function surprendre(quoi) {
    var a = A(); if (ST.busy) return Promise.resolve(false);
    var key = cle(); if (!key) return Promise.resolve(false);
    var base = ST.cur;
    if (quoi === 'image') {
      // Même image, autre style : la composition est gardée, seul le rendu change.
      if (!base) { status('« Même image, autre style » part de l’image affichée au centre : « Générer » d’abord, ou clique une image dans la bande du bas.', true); return Promise.resolve(false); }
      var q = qualite(), sid = styleAuHasard(stylesDe(base)), stx = a.styleText(sid);
      var pr = 'Redraw this exact card illustration in a completely different art style: ' + stx + '. Keep the same subject, elements, composition, layout and framing; change only the rendering style. ' + regles();
      var redo = sansStyle(base) + '. Art style: ' + stx + '. ' + regles();
      return serie(1, 'OpenAI redessine l’image dans le style « ' + a.styleName(sid) + ' » (20 secondes)…',
        function () { return editer(key, base, pr, { q: q }).catch(function (e) { if (e && (e.status === 401 || e.status === 429)) throw e; return a.drawOne(key, redo, undefined, { quality: q }); }); },
        function () { return { fr: (base.fr || '') + ' (style ' + a.styleName(sid) + ')', prompt: redo, style: sid, styles: [sid] }; }, null, q);
    }
    // Même style, autre image / Tout changer : nouvelle idée sur le thème de la carte.
    var sty = quoi === 'style' ? (stylesDe(base).length ? stylesDe(base) : ST.s.styles.length ? [rnd(ST.s.styles)] : ['charte']) : [styleAuHasard(stylesDe(base))];
    occupe(true, 'Je cherche une autre idée sur le thème de la carte…');
    return ideeCarte().then(function (m) { ST.busy = false; return dessinerLots(key, m, [sty]); }, function (e) { occupe(false); status((e && e.message) || String(e), true); return false; });
  }
  // Retouche : OpenAI modifie l'image actuelle (images/edits) ; s'il refuse, on redessine avec la consigne modifiée.
  function lire(r) { return r.json().catch(function () { return {}; }).then(function (d) { return { res: r, d: d }; }); }
  function erreurOai(r) {
    var m = (r.d && r.d.error && r.d.error.message) || ('erreur ' + r.res.status);
    // Point 299 : phrase claire + message d'origine + code ; 429 « plus de crédit » distinct de 429 « trop de demandes ».
    if (r.res.status !== 401 && r.res.status !== 429 && A().isSafetyMsg && A().isSafetyMsg(m)) { var se = new Error(A().SAFETY_FR); se.status = r.res.status; se.safety = true; return se; }   // point 121
    return TMErreurApi.erreur('openai', r.res.status, r.d);
  }
  // Point 591 : une image plus ancienne n'a pas les proportions de la zone d'illustration : c'est sa partie visible sur la carte qui part,
  // au vrai format, pour qu'OpenAI ne l'étire pas et ne la recadre pas à sa façon.
  function auFormat(it) {
    var a = A(), W = a.artFrameRect(); if (!W) return blobDe(it.url);
    return charger(it.url).then(function (im) {
      var T = tailleArt(); if (Math.abs(im.naturalWidth / im.naturalHeight / (T.w / T.h) - 1) < 0.03) return blobDe(it.url).then(function (b) { try { b._entiere = true; } catch (e) {} return b; });
      var r = placeImage(im, it, W), plein = r.x < 0.01 && r.y < 0.01 && r.x + r.w > 0.99 && r.y + r.h > 0.99;
      return canBlob(TMCroquis.image({ fond: 'image', formes: [] }, T.w, T.h, im, plein ? r : placeImage(im, {}, W)));
    });
  }
  // opt.images : plusieurs images de départ, dans l'ordre (point 585).
  // opt.image / opt.mask (point 142) : image et masque préparés (zones transparentes du masque = à redessiner).
  function editer(key, it, consigneRet, opt) {
    var a = A(), lg = !!it.logo; opt = opt || {};
    var entiere = false;   // point 800 : l'image part entière, au format de la carte : le résultat garde sa scène large
    return (opt.image || opt.images ? Promise.resolve(opt.image) : lg || opt.taille ? blobDe(it.url) : auFormat(it)).then(function (blob) {
      entiere = !lg && !opt.image && !opt.images && !opt.taille && !!blob && !!blob._entiere;
      function envoyer(taille) {
      var fd = new FormData();
      fd.append('model', a.oaiModel()); fd.append('prompt', consigneRet);
      if (opt.images) opt.images.forEach(function (x, i) { fd.append('image[]', x, 'image' + (i + 1) + '.png'); }); else fd.append('image', blob, 'image.png');
      if (opt.mask) fd.append('mask', opt.mask, 'masque.png');
      fd.append('size', taille); fd.append('n', '1'); fd.append('quality', opt.q || (lg ? FINIE : BROUILLON));
      if (lg) { fd.append('background', 'transparent'); fd.append('output_format', 'png'); }
      return fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { authorization: 'Bearer ' + key }, body: fd }).then(lire);
      }
      var t0 = lg ? '1024x1024' : opt.taille || a.artSize();
      // Point 591 : modèle d'image ancien qui refuse le vrai format de la carte : le format classique le plus proche.
      return envoyer(t0).then(function (r) { return !r.res.ok && a.tailleRefusee(r.res.status, r.d) && t0 !== a.tailleClassique(t0) ? envoyer(a.tailleClassique(t0)) : r; });
    }).then(function (r) {
      if (!r.res.ok) throw erreurOai(r);
      var d0 = (r.d.data || [])[0] || {};
      if ((d0.b64_json || d0.url) && window.TMCost) TMCost.noter('images', a.priceOne(opt.q || (lg ? FINIE : BROUILLON)) || TMCost.DEFAUT.images);
      var u = d0.b64_json ? 'data:image/png;base64,' + d0.b64_json : d0.url;
      if (!u) throw new Error('réponse sans image');
      if (entiere && a.largeDe && a.largeDe(it)) a.noterLarge(u, a.largeDe(it));
      return lg ? a.detourer(u) : u;
    });
  }
  // n = 1 ou 4 (réglage du bouton unique) : n retouches de la même image, en parallèle.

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
  function regles() { var a = A(); return a.artRules ? a.artRules() : a.ART_RULES; }
  function styleDe(it) { var a = A(); return it.style == null ? '' : it.styles && it.styles.length ? a.stylesText(it.styles) : a.styleText(it.style); }
  function sansStyle(it) { return it.prompt ? it.prompt.replace(/\. Art style:[\s\S]*$/, '') : (it.fr || 'the same scene'); }
  // n essais en parallèle ; fabrique() rend la promesse d'une adresse d'image ; chaque réussite entre dans l'historique.
  // q : qualité demandée (gardée avec l'image : « Brouillon » ou non).
  function serie(n, attente, fabrique, fiche, fin, q) {
    ST.attente = n;
    occupe(true, attente); rendreHist();
    var calls = []; for (var i = 0; i < n; i++) (function (i) { calls.push(fabrique(i).then(function (url) { ST.attente = Math.max(0, ST.attente - 1); var it = fiche(url, i); it.id = uid(); it.url = url; it.q = q || BROUILLON; ajouter(it); rendreHist(); }, function (e) { ST.attente = Math.max(0, ST.attente - 1); rendreHist(); return e instanceof Error ? e : new Error(String(e)); })); })(i);
    return Promise.all(calls).then(function (r) {
      var bad = r.filter(function (x) { return x instanceof Error; });
      ST.attente = 0;
      if (bad.length < n && fin) fin();
      ST.remplit = false;
      occupe(false, bad.length ? bad.length + ' image(s) en échec : ' + bad[0].message : n === 1 ? 'Image prête. L’image d’avant reste dans la bande du bas.' : n + ' images prêtes : clique dans la bande du bas pour comparer.');
      if (bad.length) status($('atl-status').textContent, true);
      rendreCentre(); if (logo()) rendreDroite(); rendreHist();
      return !bad.length;
    });
  }

  // Point 142.3 : retouche d'une zone (masque : partie transparente = partie redessinée).
  function parZone(n) {
    var key = cle(), base = ST.cur, z = ST.zone; if (!key || !base || !z || ST.busy) return Promise.resolve(false);
    var txt = (ST.modif || '').trim(), en = txt ? [txt] : [], act = ST.zAct;
    if (act === 'changer' && !txt) { status('Écris d’abord sous l’image comment changer la zone (ex. « un rover à la place »).', true); return Promise.resolve(false); }
    return charger(base.url).then(function (im) {
      // Tout ce qui est hors de la zone reste identique : l'image garde ses propres proportions (celles de la carte, sauf image plus ancienne).
      var t = A().tailleRatio(im.naturalWidth / im.naturalHeight), T = { w: Number(t.split('x')[0]), h: Number(t.split('x')[1]) }, kx = T.w / im.naturalWidth, ky = T.h / im.naturalHeight;
      var ci = document.createElement('canvas'); ci.width = T.w; ci.height = T.h; ci.getContext('2d').drawImage(im, 0, 0, T.w, T.h);
      var cm = document.createElement('canvas'); cm.width = T.w; cm.height = T.h; var m = cm.getContext('2d');
      var zx = z.x * kx, zy = z.y * ky, zw = z.w * kx, zh = z.h * ky;
      m.fillStyle = '#000';
      if (act === 'garder') m.fillRect(zx, zy, zw, zh);
      else { m.fillRect(0, 0, T.w, T.h); m.clearRect(zx, zy, zw, zh); }
      var ch = en.length ? en.join('; ') + ' (the request may be written in French)' : '';
      var pr = act === 'enlever' ? 'Remove the object or element inside the masked (transparent) area of this card illustration and fill that area with matching background scenery, seamlessly.' + (ch ? ' Also: ' + ch + '.' : '') + ' Everything outside that area stays exactly identical.'
        : act === 'garder' ? 'Keep the unmasked area (the selected element) exactly identical. Redraw everything else around it' + (ch ? ', applying these changes: ' + ch : ' as a fresh take on the same scene') + ', same art style, seamless blend.'
        : 'Edit only the masked (transparent) area of this card illustration: ' + (ch || 'redraw it with a different detail') + '. Everything outside that area stays exactly identical; blend seamlessly.';
      pr += ' ' + regles();
      return Promise.all([canBlob(ci), canBlob(cm)]).then(function (b) {
        var lib = act === 'enlever' ? 'élément enlevé' : act === 'garder' ? 'zone gardée, reste changé' : 'zone changée';
        return serie(n, n === 1 ? 'OpenAI retouche la zone (20 secondes)…' : 'OpenAI fait ' + n + ' versions de la zone (20 secondes)…',
          function () { return editer(key, base, pr, { image: b[0], mask: b[1], q: qualiteDe(base), taille: t }); },
          function () { return { fr: (base.fr || '') + ' (' + lib + (txt ? ' : ' + txt : '') + ')', prompt: base.prompt, style: base.style, styles: base.styles }; },
          function () { ST.zone = null; if (txt) { ST.discu.push(txt); ST.modif = ''; } }, qualiteDe(base));
      });
    }).catch(function (e) { occupe(false); status((e && e.message) || String(e), true); return false; });
  }
  // Point 142.4 : variation subtile (édition légère) ou forte (même idée, nouvelle composition).
  function varier(n) {
    var a = A(), base = ST.cur; if (ST.busy) return Promise.resolve(false);
    if (!base) { status('« Générer la variation » part de l’image affichée au centre : « Générer » d’abord, ou clique une image dans la bande du bas.', true); return Promise.resolve(false); }
    var key = cle(); if (!key) return Promise.resolve(false);
    var en = [], q = qualite(), st = styleDe(base), forte = ST.vari === 'forte';
    var redo = sansStyle(base) + '. A strongly different interpretation of the same idea: new composition, new viewpoint, different arrangement of the elements.' + (en.length ? ' Changes: ' + en.join('; ') + '.' : '') + (st ? ' Art style: ' + st + '.' : '') + ' ' + regles();
    var sub = 'Create a subtle variation of this card illustration: same subject, composition, palette and art style; only small details change (textures, minor elements, nuances of light).' + (en.length ? ' Also: ' + en.join('; ') + '.' : '') + ' ' + regles();
    return serie(n, 'OpenAI fait ' + (n > 1 ? n + ' variations' : 'la variation') + ' (20 secondes)…',
      function () { return forte ? a.drawOne(key, redo, undefined, { quality: q }) : editer(key, base, sub, { q: q }).catch(function (e) { if (e && (e.status === 401 || e.status === 429)) throw e; return a.drawOne(key, redo, undefined, { quality: q }); }); },
      function () { return { fr: (base.fr || '') + ' (variation ' + (forte ? 'forte' : 'subtile') + ')', prompt: forte ? redo : base.prompt, style: base.style, styles: base.styles }; }, null, q);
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
        ST.remplit = true; rendreCentre();
        return serie(1, 'OpenAI prolonge l’image dans les zones vides (20 secondes)…',
          function () { return editer(key, base, pr, { image: b, mask: b, q: qualiteFin(base) }); },
          function () { return { fr: (base.fr || '') + ' (prolongée)', prompt: base.prompt, style: base.style, styles: base.styles, cad: { z: 1, dx: 0, dy: 0 } }; }, null, qualiteFin(base));
      });
    }).catch(function (e) { occupe(false); status((e && e.message) || String(e), true); return false; })
      .then(function (r) { if (ST.remplit) { ST.remplit = false; rendreCentre(); } return r; });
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
      status(n === 1 ? 'OpenAI dessine le logo (20 secondes)…' : 'OpenAI dessine ' + n + ' logos d’univers différents (20 secondes)…');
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
    occupe(true, n === 1 ? 'Le graphiste retravaille le logo (20 secondes)…' : 'Le graphiste fait 4 versions retravaillées (20 secondes)…');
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

  // Point 159 (habillage 10) : « Peaufiner » du calque d'une image de la carte.
  function ouvrirCouche(id) { open({ couche: id }); }
  window.TMAtelier = { open: open, ouvrirCouche: ouvrirCouche, retouchesLogo: RET_LOGO, generer: generer, modifier: modifier, surprendre: surprendre, lancer: lancer, croquer: croquer,
    remplir: remplir, remplirCarte: remplirCarte, retoucherCarte: retoucherCarte, affiner: affiner, affinerCarte: affinerCarte, affinerHtml: affinerHtml, prixImage: prix, finir: finir, noterCadrage: noterCadrage, agrandirEntiere: agrandirEntiere, embellir: embellir, ameliorer: ameliorer, parZone: parZone, varier: varier, basculerStyle: basculerStyle, varianteIdee: varianteIdee, alertes: analyseAlertes, alerteSeuil: ALERTE_SEUIL };
  Object.defineProperty(window.TMAtelier, 'state', { get: function () { return ST; } });
})();
