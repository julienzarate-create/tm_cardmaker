// ============================================================
// Flux de création de séries (22 décembre 2026) : « AJOUTER UNE CARTE ET L'OPTIMISER »
//  - Boutons du bandeau au-dessus de la carte : « Ajouter une carte et l'optimiser » (choix de l'image, import habituel, puis tout
//    s'enchaîne) et « Optimiser cette carte » (carte déjà dans la série). Cases mémorisées : Titre, Ambiance, Illustration.
//  - Enchaînement : place (textes et icônes natifs), puis (les avis d'équilibrage ne partent plus tout seuls, point 490 : ils se demandent)
//    ASSOCIATIONS titre + ambiance + illustration. ChatGPT, dans la peau d'un auteur, regarde l'IMAGE ENTIÈRE de la carte
//    d'origine (jamais le résultat de l'import) ; Claude classe les propositions ; OpenAI dessine ; Claude repère le sujet.
//  - « Voir la carte initiale » (points 553, 573, 575) : carte d'origine (simple image) à gauche de la carte. Un seul bouton ; choix gardé
//    pour toutes les cartes ; aucune colonne n'est repliée.
//  - Flèches ◀ ▶ : seuls le titre, l'ambiance et l'illustration changent (point 271) ; la mise en page n'est faite qu'au départ.
//  - Commentaire par proposition (point 272), « Autre proposition » et « Variante de celle-ci » : ChatGPT reçoit tout ce qui a
//    été proposé et tous les commentaires ; la nouvelle proposition s'ajoute à la suite.
//  - Plusieurs images choisies (point 321) : la première s'ouvre et s'optimise ; les suivantes se préparent en coulisses, une à la
//    fois et seulement quand la carte affichée n'attend plus rien. Point 338 : la carte affichée d'abord, avec ses 4 propositions ;
//    dès qu'elles sont prêtes, celles de la carte suivante, puis on s'arrête : la suivante de la suivante attend qu'on avance. Leur
//    place et leur première proposition sont posées à l'ouverture. Point 490 : seulement si la case de Paramètres est cochée (elle ne l'est
//    pas d'office) ; sinon, chaque carte s'optimise à son ouverture. Fiche : champ facultatif aOptimiser jusqu'à cette ouverture.
//  - « Propositions d'avance » (Paramètres) : 0, 1 (d'office, point 490), 2 ou 4, une après l'autre, pour chaque carte.
// Mémoire : base du navigateur « tm_optim » (une fiche par carte de « Mes cartes ») ; l'original est gardé après validation.
// Fiche de « Mes cartes » : champ facultatif aVerifier (vrai jusqu'à la coche verte). Rien de nouveau dans le RAW.
// ============================================================
(function () {
  'use strict';
  var E = window.TMErgo;
  function C() { return window.TMCartes; }
  function A() { return window.TMAssist && TMAssist.img; }
  function toast(m) { if (E.toast) E.toast(m); }
  function courante() { return C() ? C().courante() : null; }
  function el(id) { return document.getElementById(id); }

  // ---------- Réglages ----------
  var LS_CASES = 'tm_optim_cases', LS_AVANCE = 'tm_optim_avance_490', LS_FOND = 'tm_optim_fond_490', LS_SUIVANTE = 'tm_coche_suivante', LS_MODE = 'tm_optim_mode';
  // Point 712 : « Fidèle à l'original » (cartes reprises d'originaux) : le titre ne change jamais ; la 1re proposition est l'illustration
  // d'origine en mieux, les suivantes sont libres dans l'esprit du titre ; rien n'est posé sur la carte sans un clic sur ▶.
  function fidele() { return lsGet(LS_MODE) === 'fidele'; }
  function cases() {
    var c = null; try { c = JSON.parse(lsGet(LS_CASES) || 'null'); } catch (e) { c = null; }
    c = c || {}; var o = { titre: c.titre !== false, ambiance: c.ambiance !== false, illustration: c.illustration !== false };
    if (fidele()) { o.titre = false; o.fidele = true; }
    return o;
  }
  function avance() { var v = Number(lsGet(LS_AVANCE)); return lsGet(LS_AVANCE) !== null && [0, 1, 4].indexOf(v) >= 0 ? v : 1; }   // point 490 : 1 d'office (nouvelle clé : l'ancien choix, fait quand la règle était autre, ne compte plus)
  function fond() { return lsGet(LS_FOND) === '1'; }   // point 490 : préparer aussi la carte suivante de la bande, jamais d'office
  function cocheSuivante() { return lsGet(LS_SUIVANTE) !== '0'; }   // point 341 : d'office

  // ---------- Mémoire (IndexedDB) ----------
  var _db = null, memoire = {};   // memoire : fiches déjà lues pendant la session
  function base() {
    return _db || (_db = new Promise(function (ok, ko) {
      var r = indexedDB.open('tm_optim', 1);
      r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains('cartes')) r.result.createObjectStore('cartes', { keyPath: 'id' }); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ko(r.error); };
    }));
  }
  function bdd(mode, fn) {
    return base().then(function (d) {
      return new Promise(function (ok, ko) { var t = d.transaction('cartes', mode), q = fn(t.objectStore('cartes')); t.oncomplete = function () { ok(q && q.result); }; t.onerror = t.onabort = function () { ko(t.error); }; });
    });
  }
  function garder(s) {
    var c = {}; Object.keys(s).forEach(function (k) { if (k.charAt(0) !== '_') c[k] = s[k]; });
    return bdd('readwrite', function (o) { return o.put(c); }).then(function () { return true; }, function (e) { console.warn('[TM] optimisation non gardée :', e); if (window.TMMemoire) TMMemoire.echec(e); return false; });
  }
  function fiche(id) {
    if (!id) return Promise.resolve(null);
    if (id in memoire) return Promise.resolve(memoire[id]);
    return bdd('readonly', function (o) { return o.get(id); }).then(function (s) { if (!(id in memoire)) memoire[id] = s || null; return memoire[id]; }, function (e) { console.warn('[TM]', e); return null; });
  }
  // Fiches de cartes supprimées de « Mes cartes » : effacées (une fois par ouverture du site).
  function nettoyer() {
    if (!C()) return;
    Promise.all([C().liste(), bdd('readonly', function (o) { return o.getAllKeys(); })]).then(function (r) {
      var la = {}; r[0].forEach(function (c) { la[c.id] = 1; });
      var perdues = (r[1] || []).filter(function (k) { return !la[k] && k !== courante() && !memoire[k]; });
      if (C().nettoyerImages) C().nettoyerImages();   // illustrations remplacées, que plus aucune carte n'utilise
      if (perdues.length) return bdd('readwrite', function (o) { perdues.forEach(function (k) { o.delete(k); }); });
    }).catch(function (e) { console.warn('[TM]', e); });
  }

  // ---------- La carte d'origine ----------
  function reference() { return Object.keys(aLayers).map(function (k) { return aLayers[k]; }).filter(function (l) { return l && l._isReference; })[0] || null; }
  function enJpeg(im, q, coupe) {
    var w = coupe ? coupe.w : im.naturalWidth || im.width, h = coupe ? coupe.h : im.naturalHeight || im.height, c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    if (coupe) g.drawImage(im, coupe.x, coupe.y, coupe.w, coupe.h, 0, 0, c.width, c.height); else g.drawImage(im, 0, 0);
    return c.toDataURL('image/jpeg', q);
  }
  function photoOriginale() {
    var r = reference(), im = r && userImageList[r.iNum];
    if (im) return enJpeg(im, 0.9);
    return 'data:image/jpeg;base64,' + TMBalance.currentCardB64();   // carte sans image d'origine : la carte telle qu'elle est
  }
  function original() {
    var t = E.cardTexts(), a = E.artLayer(), im = a && userImageList[a.iNum], o = { titre: t.title, ambiance: t.flavor, carte: photoOriginale(), illustration: null };
    if (im) o.illustration = { url: enJpeg(im, 0.95, { x: a.sx || 0, y: a.sy || 0, w: a.swidth, h: a.sheight }), nom: a.filename || 'illustration importée', lum: a._lum || null, brouillon: !!a._brouillon, idee: a._artIdea || '', prompt: a._artPrompt || '', sujet: a._sujet || null };
    return o;
  }

  // ---------- Appliquer (titre, ambiance, illustration) puis tout remettre en forme ----------
  function carteStable(id) { return courante() === id && !(window.TMSeries && TMSeries.ouvertureEnCours && TMSeries.ouvertureEnCours()) && !(el('start-screen') && el('start-screen').style.display !== 'none'); }
  function poserIllustration(im, it) {
    var tpl = E.templateName();
    E.retirerIllustrations();
    // L'image elle-même (JPEG), pas une copie : « Mes cartes » la garde une seule fois, sans la regonfler en PNG.
    var idN = TMImport.placeArt(im, tpl, it.nom || 'illustration générée', 'entiere'), l = idN && aLayers[idN];
    if (!l) return null;
    if (it.posee) { Object.keys(it.posee).forEach(function (k) { l[k] = JSON.parse(JSON.stringify(it.posee[k])); }); return l; }   // point 732 : telle qu'il l'avait laissée
    if (it.fr) l._artIdea = it.fr;
    if (it.prompt) l._artPrompt = it.prompt;
    if (it.style && it.style.nom && !it.conservee) l._artStyle = it.style.nom;   // point 538 : nom du style, champ facultatif du RAW
    else if (it.nomStyle) l._artStyle = it.nomStyle;
    var lz = A().largeDe && A().largeDe(it); if (lz) l._large = lz;   // point 800
    if (it.sujet) { l._sujet = it.sujet; TMFinitions.cadrer(l, true); }
    else if (!it.conservee) TMFinitions.cadrer(l);   // point 604 : sujet pas repéré, départ habituel
    if (it.lum) l._lum = it.lum;
    if (it.agr) l._agr = { f: it.agr };
    if (it.q === 'low') l._brouillon = true;
    if (it.conservee) l._origine = true;   // point 257 : l'image posée est celle d'origine
    return l;
  }
  // Une seule image par proposition pendant la session (les flèches ◀ ▶ ne la recréent pas).
  var _images = {};
  function imageDe(url) {
    var k = url.length + ':' + url.slice(-60), s = _images[k];
    return s || (_images[k] = TMFinitions.chargerImage(url).then(function (im) { _adresses.set(im, url); return im; }).catch(function (e) { delete _images[k]; throw e; }));
  }
  // ---------- Point 732 : chaque proposition se souvient de l'image qu'il y a mise ----------
  // En quittant une proposition (ou la carte d'origine), l'illustration posée est notée avec son cadrage, sa lumière et son verrou :
  // posee = { url, calque } ; url absente = l'image de la proposition elle-même. Elle revient telle quelle avec ◀ ▶. Rien n'est noté si l'image
  // n'a pas changé depuis l'affichage. Gardé dans la fiche de la carte (IndexedDB), jamais dans le RAW.
  var _adresses = new WeakMap();   // image chargée → son adresse
  function signeArt() { var l = E.artLayer(); return l ? JSON.stringify(l) : ''; }
  function noterImage(s) {
    if (!s.options.illustration || s.validee || !carteStable(s.id) || s._signeArt === signeArt()) return;
    var hote = s.surOriginal || s.pos < 0 ? s.original : s.associations[s.pos], sienne = hote && (hote === s.original ? '' : hote.image.url), l = E.artLayer(), im = l && userImageList[l.iNum];
    if (!hote || (hote === s.original && s._signeArt === undefined)) return;
    if (!im) { delete hote.posee; return; }
    try {
      var url = _adresses.get(im); if (!url) { url = enJpeg(im, 0.93); _adresses.set(im, url); }
      var c = JSON.parse(JSON.stringify(l)); ['type', 'iNum', 'params'].forEach(function (k) { delete c[k]; });
      hote.posee = { calque: c }; if (url !== sienne) hote.posee.url = url;
    } catch (e) { console.warn('[TM] image de la proposition non notée', e); }
  }
  function avecPosee(hote, image) {
    var q = hote.posee, url = q && (q.url || (image && image.url)); if (!url) return image;
    return { url: url, nom: q.calque.filename || (image && image.nom), posee: q.calque };
  }
  // p = { titre, ambiance, image: { url, fr, prompt, sujet, nom, lum } } ; champ absent = élément laissé tel quel.
  // Un seul « Annuler » revient à la carte d'avant.
  // ranger = true : toute la carte est rangée (« Optimiser la place »), au départ seulement. Sinon (point 271) : icônes, textes,
  // cadres, retours à la ligne et hauteur de l'illustration restent exactement où ils sont.
  var PLACE = ['x', 'y', 'width', 'height', 'lineSpace', 'justify', 'data', '_frame', '_flow', '_imgH', 'alpha'];
  function photoPlace(sauf) {
    var o = {}; Object.keys(aLayers).forEach(function (k) {
      var l = aLayers[k]; if (!l || sauf.indexOf(k) >= 0 || (/^(userFile|webFile|embedded)$/.test(l.type) && !l._isReference)) return;
      o[k] = {}; PLACE.forEach(function (c) { if (l[c] !== undefined) o[k][c] = JSON.stringify(l[c]); });
    });
    return o;
  }
  function remettrePlace(o) { Object.keys(o).forEach(function (k) { var l = aLayers[k]; if (!l) return; PLACE.forEach(function (c) { if (o[k][c] === undefined) delete l[c]; else if (JSON.stringify(l[c]) !== o[k][c]) l[c] = JSON.parse(o[k][c]); }); }); }
  function signePlace() { return JSON.stringify(photoPlace([])); }
  var _enAppli = Promise.resolve();
  function appliquer(s, p, ranger) {
    _enAppli = _enAppli.catch(function () { }).then(function () {
      return (p.image && p.image.url ? imageDe(p.image.url) : Promise.resolve(null)).then(function (im) {
        if (!carteStable(s.id)) return false;
        var av = jugeAvis(), hist = undoHistory.slice(), i = undoIndex, l = null;
        E.deselectAll();
        var r = E.roles(), fixe = ranger ? null : photoPlace([r.title, r.flavor, r.line]), titre0 = fixe && r.title ? [aLayers[r.title].x, aLayers[r.title].y, aLayers[r.title].height] : null;
        s.ambianceLongue = false;
        try {
          if (p.titre != null && p.titre !== E.cardTexts().title) E.applyTitle(p.titre);
          if (p.ambiance != null && p.ambiance !== E.cardTexts().flavor) {
            if (!r.flavor && p.ambiance) E.addReadyText('flavor');
            if (ranger) E.applyFlavor(p.ambiance);
            else { var am = E.changerAmbiance(p.ambiance, s.memoAmbiance, lignesPermises(s)); if (am) { s.memoAmbiance = am.memo; s.ambianceLongue = am.tropLongue; } }
          }
          if (im) l = poserIllustration(im, p.image);
          E.deselectAll();
          if (ranger) {
            E.optimiserPlace(true);
            // Point 291 : trois lignes ou plus à la taille normale : deux lignes un peu plus petites, comme l'original.
            if (r.flavor && p.ambiance && E.countLines(aLayers[r.flavor]) > Math.max(2, lignesPermises(s))) { var am2 = E.changerAmbiance(p.ambiance, null, lignesPermises(s)); if (am2) { s.memoAmbiance = am2.memo; s.ambianceLongue = am2.tropLongue; } }
          }
          else { remettrePlace(fixe); if (titre0) { var ti = aLayers[r.title]; ti.x = titre0[0]; ti.y = titre0[1]; ti.height = titre0[2]; } }
          if (l ? !p.image.lum && !p.image.posee : p.lumiere) TMFinitions.reglageAuto(l || E.artLayer());   // point 322 : exactement le bouton « Réglage auto »
        } finally { undoHistory = hist; undoIndex = i; }
        if (s.ambianceLongue) toast('Texte d’ambiance trop long : même réduit, il touche un autre élément. Rien d’autre n’a été décalé, à toi de l’ajuster.');
        E.deselectAll(); drawProject(); if (E.placerPoigneesImage) E.placerPoigneesImage(); saveToHistory();
        // Point 500 : le site a fini de ranger la carte (ranger = tout a été recalculé, sinon seuls le titre, l'ambiance ou l'image ont changé).
        document.dispatchEvent(new CustomEvent('tm-optimisee', { detail: { complet: !!ranger } }));
        avisGardes(av);
        return true;
      });
    });
    return _enAppli;
  }

  // ---------- Équilibrage : les avis déjà donnés restent valables ----------
  // Le titre, l'ambiance et l'illustration ne changent rien à l'équilibrage : tant que le jeu de la carte est le même, les avis
  // restent valables d'une association à l'autre.
  function jeu() { try { return E.jeuSig(); } catch (e) { return ''; } }
  function etats() { return { claude: TMBalance.bgState(), gpt: window.TMAvisGPT ? TMAvisGPT.etat() : {} }; }
  function jugeAvis() { var e = etats(); return { jeu: jeu(), claude: e.claude.has && !e.claude.stale, gpt: e.gpt.has && !e.gpt.stale }; }
  function avisGardes(av) {
    if (av.jeu !== jeu()) return;
    ['claude', 'gpt'].forEach(function (x) { if (av[x]) document.dispatchEvent(new CustomEvent('tm-avis-applique', { detail: { source: x, memeJeu: true } })); });
  }

  // ---------- Les associations : ChatGPT auteur, Claude lecteur ----------
  function normal(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  var _officiels = null;
  function officiels() {
    if (!_officiels) { _officiels = {}; (window.TM_OFFICIAL_CARDS || []).forEach(function (c) { [c.n, c.f].forEach(function (x) { if (x) _officiels[normal(x)] = 1; }); }); }
    return _officiels;
  }
  function titresSerie(id) {
    var num = window.TMNum ? TMNum.etat() : {}, code = String(num.serie || '').toUpperCase();
    if (!code || !C()) return Promise.resolve([]);
    return C().liste().then(function (l) { return l.filter(function (c) { return c.id !== id && String(c.serie || '').toUpperCase() === code && c.titre; }).map(function (c) { return c.titre; }); });
  }
  // Points 743, 746, 747, 749 (31 décembre 2026) : la consigne de l'auteur est refaite autour de la charte (js/outils.js, TMCharte) et relue à
  // chaque demande. Retirés : « tu es libre : expression détournée, mot savant, mot forgé », les vraies marques en titre, « bases et dômes »,
  // le personnage inventé obligatoire.
  function auteur() {
    return [
      'Tu es un auteur. Tu écris des romans de science-fiction et tu crées des jeux de société. Tu connais Terraforming Mars par cœur, et tout autant les autres univers : romans, films et séries de science-fiction, jeux vidéo, mythes, histoire des sciences, exploration spatiale, villes réelles ou inventées.',
      'On pose devant toi une carte créée par un joueur pour Terraforming Mars. Tu la regardes en entier, comme un lecteur : son coût, son prérequis, ses badges, ses points de victoire, ses effets, toutes ses icônes, son titre, son texte d’ambiance, son dessin. C’est l’ensemble qui compte, pas un seul élément. L’effet de jeu ne change pas. Tu vas donner à cette carte la forme qu’elle aurait dû avoir : un titre, une phrase d’ambiance et un dessin nés de la même idée.',
      TMCharte.pour(['image', 'titre', 'ambiance', 'references']),
      'Une carte réussie est ICONIQUE : en lisant seulement le titre, ou en voyant seulement le dessin, on devine ce que fait la carte, et on s’en souvient après la partie. Cherche LE titre, celui qui donne l’impression que la carte a toujours porté ce nom.',
      REGLE_D_ABORD,
      'Ton critère le plus sévère : la SPÉCIFICITÉ. Relis chaque titre et chaque dessin en l’imaginant sur dix autres cartes du jeu ; s’il leur irait aussi bien, ce n’est pas encore le bon : continue à chercher.',
      REGLE_COULEUR,
      'Le titre tient en principe en 22 caractères, espaces compris (au-delà, il faut réduire la police) ; un titre plus long est accepté s’il est vraiment exceptionnel. Le texte d’ambiance tient dans la place libre donnée avec la carte.',
      'Interdit : un titre qui existe déjà sur une carte officielle de Terraforming Mars, ou exactement identique à une autre carte de la série (une variante est permise). Tout est écrit en français, avec les accents.',
      'Pour le dessin, tu es aussi directeur artistique : un style graphique choisi pour CETTE carte. ' + IMAGE_PETITE + 'CLIMAT : le prérequis et le coût disent quand un joueur expert poserait la carte ; une scène en extérieur sur Mars a ce climat (voir la charte). ' + TMCouleurs.consigne(4) + 'La description ne cite aucun studio ni artiste, et pas le nom du jeu. Pas d’icône de jeu dans le dessin.',
      IMAGE_REFERENCES,
      TMCharte.controle('textes') + TMCharte.controle('images')
    ].filter(Boolean).join('\n');
  }
  function ch() { return { type: 'string' }; }
  function objet(p) { return { type: 'object', additionalProperties: false, required: Object.keys(p), properties: p }; }
  var SCHEMA = objet({
    origine: objet({ titre: ch(), ambiance: ch(), effet: ch(), noteTitre: { type: 'number' }, noteAmbiance: { type: 'number' }, avis: ch(),
      dessin: objet({ bon: { type: 'boolean' }, avis: ch(), titre: ch(), reference: { type: 'boolean' }, titreGarde: { type: 'boolean' }, ambiance: ch(), ambianceGardee: { type: 'boolean' }, synthese: ch() }) }),
    ancrage: objet({ possible: { type: 'boolean' }, explication: ch() }),
    associations: { type: 'array', items: objet({ genre: { type: 'string', enum: ['action', 'personnage', 'libre'] }, ancree: { type: 'boolean' }, reel: ch(), titre: ch(), reference: { type: 'boolean' }, titreGarde: { type: 'boolean' }, ambiance: ch(), ambianceGardee: { type: 'boolean' }, dessinGarde: { type: 'boolean' }, synthese: ch(),
      image: objet({ idee: ch(), description: ch(), style: ch(), styleConsigne: ch() }) }) }
  });
  // d (points 272 et 274) : null = les 4 premières ; { type: 'autre' } = une nouvelle, très différente ; { type: 'variante', de: association }.
  // Point 297 : un commentaire écrit sous la proposition est la consigne de « Régénérer avec cette consigne ».
  function consigneDe(d) { return d && d.type === 'variante' ? String(d.de.commentaire || '').trim() : ''; }
  function lignesDe(d) { return R() ? R().lignesVoulues(consigneDe(d)) : null; }
  function R() { return window.TMAssist && TMAssist.rapide; }
  // Point 536 : styles imposés (tirés au sort) sauf pour une variante, qui garde ou corrige le sien.
  function demande(s, serie, d, styles) {
    var o = s.options, l = [], vus = s.associations, une = !!d;
    l.push('Voici la carte d’origine, en entier. Lis-la (ne te fie à rien d’autre), puis propose exactement ' + (une ? '1 association COMPLÈTE titre + ambiance + dessin.' : '4 associations COMPLÈTES titre + ambiance + dessin, très différentes les unes des autres, la meilleure en premier.'));
    l.push('"origine.effet" = la RÈGLE de la carte en une phrase simple : ce qu’elle change pour le joueur. Chaque titre et chaque dessin partent de cette phrase ; "synthese" dit comment.');
    l.push('Prends TOUTE la carte en compte : coût, prérequis, badges, points de victoire, effets, chaque icône. Le titre, l’ambiance et le dessin vont avec l’ensemble de la carte.');
    l.push('"origine" : ce que tu lis sur la carte (titre, ambiance, effet en une phrase) ; "noteTitre" et "noteAmbiance" = à quel point ils sont déjà iconiques pour cet effet, de 0 à 10 ; "avis" = une phrase simple qui explique ces notes.');
    // Point 232 : une piste ancrée dans la réalité ; point 256 : le dessin d'origine peut être gardé.
    if (une) l.push('Si ton association part d’un organisme, d’une technique, d’un phénomène, d’un lieu ou d’un projet qui existe vraiment : "ancree" = true et "reel" = une ou deux phrases simples et exactes qui disent ce qui est vrai. Sinon "ancree" = false et "reel" vide. "ancrage" : "possible" = true, "explication" vide.');
    else l.push('UNE des 4 associations (une seule, à la place que tu veux) est ANCRÉE DANS LA RÉALITÉ : elle part d’un organisme, d’une technique, d’un phénomène, d’un lieu ou d’un projet qui existe vraiment et qui colle à l’effet ("ancree" = true ; "reel" = une ou deux phrases simples et exactes qui disent ce qui est vrai). Les trois autres ont "ancree" = false et "reel" vide. "ancrage" : "possible" = false si rien de réel ne colle vraiment à cet effet (ne force jamais, n’invente jamais un fait) ; "explication" dit alors pourquoi en une phrase, et les 4 associations sont libres.');
    if (!une) l.push('Les 4 associations sont RADICALEMENT différentes : ni le même angle, ni le même sujet dessiné, ni la même construction de titre.');
    if (o.fidele) l.push('CARTE REPRISE D’UN ORIGINAL : son titre est définitif, c’est lui qui donne l’esprit de tout le reste. Chaque dessin illustre ce TITRE et la règle de la carte ; il peut être radicalement différent de celui d’origine (autre scène, autre cadrage, autre style), jamais hors sujet par rapport au titre.');
    if (o.fidele && o.illustration && !une && s.original.illustration) l.push('"origine.dessin" : l’illustration d’origine est gardée et embellie, c’est la première proposition du créateur. "bon" = true. "avis" = une phrase. "titre" = le titre d’origine ("titreGarde" = true). "ambiance" = celle qui va le mieux avec CE dessin et ce titre (mêmes règles que plus bas ; "ambianceGardee" = true si c’est celle d’origine), "synthese" = ce que ce dessin raconte de la carte. Tes 4 associations, elles, ont un dessin nouveau.');
    else if (o.illustration && !une) l.push('"origine.dessin" : juge l’illustration de la carte d’origine. "bon" = true seulement si elle est belle, lisible, et fait comprendre l’effet : le créateur pourra alors la garder. "avis" = une phrase. "titre" et "ambiance" = ceux qui vont le mieux avec CE dessin (mêmes règles que plus bas ; "titreGarde" et "ambianceGardee" = true si ce sont ceux d’origine), "synthese" = pourquoi garder ce dessin.');
    else l.push('"origine.dessin" : "bon" = false et textes vides.');
    // Point 697 (remplace le quota du 623) : une référence seulement si elle sert la règle de la carte, au plus 2 sur 4.
    // Point 692 : titre gardé = le dessin n'a plus de quota de références (outils.js, melangeImages).
    if (!une && !o.titre) {
      if (o.ambiance) l.push('RÉFÉRENCES : AU PLUS 2 des 4 textes d’ambiance font un clin d’œil à une référence connue de tous, seulement s’il va vraiment avec la carte ; les autres n’en ont pas.');
      if (o.illustration) l.push(melangeImages(4, 'dessins'));
    } else if (!une) l.push('RÉFÉRENCES : AU PLUS 2 des 4 associations ont un titre ou une ambiance à référence, et seulement si cette référence, connue de tous, colle directement à la carte et à son décor ; aucune est très bien aussi. Jamais de marque plaquée dans un titre. ' + (o.illustration ? melangeImages(4, 'dessins') : ''));
    if (o.titre) l.push('Titre : si le titre d’origine est déjà clair et raconte la règle, ' + (une ? 'tu peux le garder' : 'garde-le dans la première association') + ' ("titreGarde" = true) ; ne le remplace que par nettement mieux.');
    else l.push('Titre : l’auteur garde son titre d’origine. Recopie-le dans chaque association ("titreGarde" = true) et construis l’ambiance et le dessin autour de lui.');
    if (o.ambiance) l.push('Ambiance : si la phrase d’origine est déjà excellente et va avec le titre et le dessin proposés, garde-la ("ambianceGardee" = true)' + (TMTon.lire() ? ', mais seulement si elle est déjà dans le ton imposé' : '') + '. ' + TMTon.consigne(une ? 1 : 4) + (lignesDe(d) ? '' : '\n' + R().placeTexte((s.cadrage || {}).ambiance)));   // points 713, 733
    else l.push('Ambiance : l’auteur garde son texte d’origine. Recopie-le dans chaque association ("ambianceGardee" = true).');
    if (o.illustration) l.push('Dessin : TOUJOURS nouveau, jamais celui de la carte d’origine. "idee" = l’idée en 6 à 12 mots en français. "description" = la scène EN ANGLAIS pour un générateur d’images (sujet, action, cadrage, éléments clés, ambiance), 40 à 70 mots, sans parler du style. "style" = nom du style en français (2 à 5 mots). "styleConsigne" = consigne de style EN ANGLAIS (15 à 35 mots : technique, matière, trait, lumière, palette).');
    // Point 720 : les deux belles images de la carte (genresVoulus) ; deux idées de chaque, la relecture garde la meilleure.
    if (o.illustration && !une) l.push('LES DEUX MEILLEURES IMAGES : le créateur recevra DEUX images en haute qualité, elles doivent lui plaire du premier coup. Les 4 dessins prennent des façons DIFFÉRENTES de la charte (action, conséquence, objet symbole). DEUX des 4 associations ont "genre" = "action" : il s’y passe quelque chose que l’on comprend d’un coup d’œil. ' +
      'Les deux autres ont "genre" = "personnage" SEULEMENT si un personnage a un vrai rôle dans l’idée (parodie et personnages du domaine public permis, voir la charte) ; sinon "genre" = "libre" et aucun personnage. ' +
      'Pour chacune : UNE idée, des couleurs vives' + (styles ? ', et parmi les styles permis le plus coloré qui aille à la scène' : '') + '.');
    else l.push('"genre" : ' + (o.illustration ? '"action" si le dessin est d’abord une action, "personnage" s’il repose sur un personnage, sinon "libre".' : 'toujours "libre".'));
    if (o.illustration && styles) l.push(styles.consigne('style', 'dessin'));
    if (!o.illustration) l.push('Dessin : l’auteur garde l’illustration de sa carte ; décris-la telle quelle dans "image" et tiens-en compte.');
    l.push('"synthese" = UNE seule ligne simple adressée au créateur (20 mots au plus) : pourquoi ça colle à la carte.');
    if (serie.length) l.push('Titres déjà pris par les autres cartes de la série : ' + serie.join(' ; ') + '.');
    if (vus.length) {
      l.push('Déjà proposé pour cette carte :\n' + vus.map(function (a, i) {
        return (i + 1) + '. « ' + a.titre + ' » | ' + (a.ambiance || 'sans ambiance') + ' | dessin : ' + a.image.fr + ' (' + TMPouces.stylePourIA(a.image.style.nom) + ')' + (String(a.commentaire || '').trim() ? ' | COMMENTAIRE DU CRÉATEUR : « ' + String(a.commentaire).trim() + ' »' : ''); }).join('\n'));
      if (vus.some(function (a) { return String(a.commentaire || '').trim(); })) l.push('Tiens compte de TOUS ces commentaires : ce qu’il a aimé, garde-le comme direction ; le défaut précis qu’il signale, corrige-le, sans en faire une règle générale.');
    }
    // Point 535 : pouces verts et rouges de cette carte (titre, ambiance, image, séparément).
    var pouces = TMPouces.consigne(['titre', 'ambiance', 'illustration'].filter(function (k) { return o[k]; }).map(function (k) { return { titre: 't', ambiance: 'f', illustration: 'i' }[k]; }), s.id);
    if (pouces) l.push(pouces);
    var cons = consigneDe(d), lv = lignesDe(d);
    l.push('"dessinGarde" : ' + (cons && s.options.illustration ? 'true si la consigne du créateur ne parle que du titre ou du texte d’ambiance : le dessin de la proposition ' + (vus.indexOf(d.de) + 1) + ' est alors gardé tel quel (recopie-le dans "image"). false si le dessin doit changer.' : 'toujours false.'));
    if (cons) l.push('CONSIGNE DU CRÉATEUR, prioritaire sur tout le reste, même sur les règles de longueur et de ton : « ' + cons + ' ». Elle répond à la proposition ' + (vus.indexOf(d.de) + 1) + ' (« ' + d.de.titre + ' »). Ta réponse est une VARIANTE de la proposition ' + (vus.indexOf(d.de) + 1) + ' : la même, corrigée exactement comme il le demande : ce dont la consigne ne parle pas reste tel quel (même titre, même ambiance si elle n’est pas visée).' +
      (lv && s.options.ambiance ? ' Le texte d’ambiance fait ' + R().longueurRegle(lv) + '. Le site le mesure.' + (d.rates && d.rates.length ? ' Essais écartés, mauvaise longueur : ' + d.rates.map(function (t) { return '« ' + t + ' » (' + R().lignes(t) + ' l., ' + t.length + ' caractères)'; }).join(' ; ') + '.' : '') : ''));
    else if (une && d.type === 'variante') l.push('Ta réponse est une VARIANTE de la proposition ' + (vus.indexOf(d.de) + 1) + ' (« ' + d.de.titre + ' ») : garde son idée et son esprit, garde tel quel ce que le créateur aime (même le titre, si c’est le reste qui le gêne), et change seulement ce qui corrige le défaut signalé' + (String(d.de.commentaire || '').trim() ? '.' : ' ; sans commentaire, cherche une autre façon, meilleure, de dire la même idée.'));
    else if (vus.length) l.push('Trouve complètement autre chose que ce qui a déjà été proposé : autre angle, autre titre, autre idée de dessin, autre style' + (pouces ? ', en restant dans l’esprit de ce qui a un pouce vert.' : '.'));
    return l.join('\n');
  }
  // La carte d'origine, à la taille juste suffisante pour être lue (point 490).
  function photoReduite(s, cote) { return TMFinitions.chargerImage(s.original.carte).then(function (im) { return TMFinitions.reduite(im, cote, 0.88); }); }
  // Claude relit : il classe les propositions et écarte un titre passe-partout. Sans clé Claude ou en cas d'échec : ordre de ChatGPT.
  function juger(s, l) {
    var sh = TMImport.shared, key = lsGet(sh.lsKey); if (!key || l.length < 2) return Promise.resolve(l);
    var model = TMNiveaux.modele('claude', 'classement');
    var sch = objet({ classement: { type: 'array', items: objet({ numero: { type: 'integer' }, specifique: { type: 'boolean' } }) } });
    var txt = 'Un auteur propose ' + l.length + ' associations titre + ambiance + dessin pour la carte de jeu ci-dessus :\n' + l.map(function (a, i) { return (i + 1) + '. « ' + a.titre + ' » | ' + a.ambiance + ' | dessin : ' + a.image.fr; }).join('\n') +
      '\nClasse-les de la plus iconique à la moins iconique : on devine l’effet de la carte rien qu’avec le titre, le dessin colle au titre, et l’ambiance fait réagir sans redire la carte. "specifique" = false seulement si le titre irait aussi bien à dix autres cartes du jeu, ou s’il n’est qu’une expression toute faite. Donne tous les numéros, une seule fois chacun.';
    return photoReduite(s, 800).then(function (carte) { return TMClaude.appeler({ key: key, model: model, maxTokens: 2000, effort: 'low', system: function () { return 'Tu relis des propositions pour un créateur de cartes Terraforming Mars. Tu juges l’iconicité et la cohérence, sans rien réécrire.'; }, schema: function () { return sch; },
      content: function (avec) { return [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: carte.split(',')[1] } }, { type: 'text', text: txt + (avec ? '' : '\nRéponds uniquement en JSON conforme à ce schéma : ' + JSON.stringify(sch)) }]; }
    }); }).then(function (r) {
      if (!r.res.ok) throw new Error(sh.apiErrorMessage(r.res, r.data));
      sh.addStats(TMCost.appel('classement', model, r.data.usage));
      var j = sh.extractJson((r.data.content || []).filter(function (x) { return x.type === 'text'; }).map(function (x) { return x.text; }).join('')), out = [], faibles = [], pris = {};
      (j.classement || []).forEach(function (x) { var a = l[x.numero - 1]; if (!a || pris[x.numero]) return; pris[x.numero] = 1; (x.specifique === false && !a.titreGarde ? faibles : out).push(a); });
      l.forEach(function (a, i) { if (!pris[i + 1]) out.push(a); });
      faibles.forEach(function (a) { Object.defineProperty(a, '_faible', { value: true, configurable: true }); });
      return out.concat(faibles);
    }).catch(function (e) { console.warn('[TM] classement des propositions :', e); return l; });
  }
  // Point 720 : « action » d'abord, « personnage » ensuite, en haute qualité ; les autres idées restent des brouillons, dessinés seulement si on les demande.
  // Un titre jugé passe-partout reste possible pour ces deux-là s'il n'y a pas mieux ; sinon il est écarté, comme avant.
  function ordonner(s, l) {
    var bons = l.filter(function (a) { return !a._faible; }); if (!bons.length) bons = l;
    if (!s.options.illustration) return bons;
    var tete = [];
    genresVoulus(s).forEach(function (g) {
      function libre(a) { return tete.indexOf(a) < 0; }
      var a = bons.filter(function (x) { return libre(x) && x.image.genre === g; })[0] || l.filter(function (x) { return libre(x) && x.image.genre === g; })[0] || bons.filter(libre)[0] || l.filter(libre)[0];
      if (a) { a.image.belle = g; tete.push(a); }
    });
    return tete.concat(bons.filter(function (a) { return tete.indexOf(a) < 0; }));
  }
  function genresVoulus(s) { return ['action', 'personnage'].filter(function (g) { return !s.associations.some(function (a) { return a.image.belle === g; }); }); }
  function chercher0(s, d, encore) {
    return Promise.all([titresSerie(s.id), photoReduite(s, 1100)]).then(function (x) {
      var serie = x[0], styles = s.options.illustration && !(d && d.type === 'variante') ? TMPouces.tirage(d ? 1 : 4, s.id) : null;
      return TMAvisGPT.appelerJson(auteur(), [{ type: 'text', text: demande(s, serie, d, styles) }, { type: 'image_url', image_url: { url: x[1] } }], SCHEMA, 'associations', 'associations').then(function (r) {
        if (r.origine && !(d && s.lecture)) s.lecture = r.origine;
        var pris = {}, off = officiels(); serie.forEach(function (t) { pris[normal(t)] = 1; }); s.associations.forEach(function (a) { if (!a.titreGarde && !(d && d.de === a)) pris[normal(a.titre)] = 1; });
        if (s.id === courante() && s.options.titre && window.TMAssist && TMAssist.vus) TMAssist.vus('t').forEach(function (t) { if (!(d && normal(d.de && d.de.titre) === normal(t)) && normal(t) !== normal(s.original.titre)) pris[normal(t)] = 1; });   // point 657
        if (r.ancrage && !d) s.ancrage = r.ancrage;
        function asso(a, image) {
          var tg = !s.options.titre || !!a.titreGarde || !a.titre, ag = !s.options.ambiance || !!a.ambianceGardee;
          var o = { titre: tg ? s.original.titre || a.titre : sansArticle(a.titre, a.reference), titreGarde: tg, ambiance: ag ? s.original.ambiance : String(a.ambiance || '').trim().replace(/\.$/, ''), ambianceGardee: ag, pourquoi: String(a.synthese || ''), image: image, etat: 'idee' };
          // La consigne ne vise que les textes : le dessin déjà fait est repris (rien à redessiner, rien à payer).
          if (a.dessinGarde && consigneDe(d) && d.de.image && d.de.image.url) { if (s.associations[s.pos] === d.de) noterImage(s); if (d.de.posee) o.posee = JSON.parse(JSON.stringify(d.de.posee)); o.image = JSON.parse(JSON.stringify(d.de.image)); o.etat = 'prete'; }
          if (a.ancree && String(a.reel || '').trim()) o.reel = String(a.reel).trim();
          return o;
        }
        var l = (r.associations || []).filter(function (a) { return a && a.image; }).map(function (a) {
          return asso(a, { genre: a.genre, fr: String(a.image.idee || ''), prompt: String(a.image.description || ''), style: styles ? styles.lire(a.image.style, a.image.styleConsigne) : { nom: String(a.image.style || 'Style libre'), consigne: String(a.image.styleConsigne || '') } });
        }).filter(function (a) { var n = normal(a.titre); if (a.titreGarde) return true; if (!n || pris[n] || off[n]) return false; pris[n] = 1; return true; });
        // Point 256 : l'illustration d'origine est bonne : la garder (résolution améliorée) est la PREMIÈRE proposition.
        var o0 = r.origine && r.origine.dessin, garde = null;
        if (s.options.fidele && s.options.illustration && s.original.illustration && !s.associations.length) {   // point 712
          var i0 = s.original.illustration;
          garde = asso(o0 && String(o0.ambiance || '').trim() ? o0 : { ambianceGardee: true, synthese: (o0 && o0.synthese) || '' }, { fidele: true, fr: i0.idee || 'Illustration d’origine, embellie', prompt: i0.prompt || '', style: { nom: 'Comme l’original', consigne: '' } });
        } else if (o0 && o0.bon && s.options.illustration && s.original.illustration && !s.associations.length) {
          garde = asso(o0, { conservee: true, fr: 'Illustration d’origine', prompt: '', style: { nom: 'Image conservée', consigne: '' } });
          if (!garde.titreGarde && (off[normal(garde.titre)] || serie.some(function (t) { return normal(t) === normal(garde.titre); }))) { garde.titre = s.original.titre; garde.titreGarde = true; }
        }
        if (!l.length) { if (!encore) return chercher0(s, d, true); throw new Error('Tous les titres proposés existent déjà : demande une autre proposition.'); }
        if (d) {
          // Nombre de lignes demandé : vérifié sur la carte, redemandé tout seul (3 demandes au plus).
          var lv = lignesDe(d); d.rates = d.rates || [];
          if (lv && s.options.ambiance && !R().tientLignes('f', l[0].ambiance, lv) ) {
            if (d.rates.length < 2) { d.rates.push(l[0].ambiance); return chercher0(s, d); }
            toast('Texte d’ambiance : la longueur demandée n’a pas été obtenue après 3 essais.');
          }
          return [l[0]];
        }
        return juger(s, l).then(function (x) { x = ordonner(s, x); return garde ? [garde].concat(x) : x; });
      });
    });
  }
  function chercher(s, d) {
    return chercher0(s, d).then(function (l) {
      var neuves = l.filter(function (a) { return s.associations.indexOf(a) < 0; }), k = 0; while (prete(s, k)) k++;
      if (neuves.length) document.dispatchEvent(new CustomEvent('tm-propositions', { detail: { carte: s.id, genre: 'association', source: 'optimisation de la carte', consigne: consigneDe(d), demande: !d ? '' : d.type === 'variante' ? 'variante de « ' + d.de.titre + ' »' : 'autre proposition',   // point 723
        liste: neuves.map(function (a) { return { titre: a.titre, ambiance: a.ambiance, idee: a.image.fr, style: a.image.style.nom, genre: a.image.belle || a.image.genre, pourquoi: a.pourquoi, reel: a.reel }; }) } }));
      if (neuves.length) s.associations.splice.apply(s.associations, [d ? k : s.associations.length, 0].concat(neuves));   // une nouvelle demandée passe avant les idées pas encore dessinées
      return l;
    });
  }

  // Point 256 : image d'origine gardée, portée à 400 dpi par l'IA d'agrandissement du navigateur (gratuit) quand elle est en dessous.
  // Sans connexion à l'IA, l'image est gardée telle quelle et le panneau le dit.
  function conserver(s, a) {
    var im = a.image, src = s.original.illustration;
    return TMAtelier.agrandirEntiere(src.url, null, s.id === courante() ? null : (s.cadrage || {}).fenetre).catch(function (e) { console.warn('[TM] agrandissement :', e); im.sansAgr = true; return { url: src.url, f: 1 }; }).then(function (r) {
      im.url = r.url; if (r.f > 1) im.agr = r.f;
      if (src.sujet) { im.sujet = src.sujet; return null; }
      return TMFinitions.localiser(r.url).then(function (b) { if (b) im.sujet = b; });
    }).then(function () { a.etat = 'prete'; });
  }

  // ---------- Préparation, une proposition après l'autre ----------
  var QUALITE_BELLE = 'high';   // point 720 : les deux images de la carte
  var QUALITE_FIDELE = 'medium';   // point 712 : en brouillon, l'image serait moins belle que l'original
  function dessiner(s, a) {
    if (!s.options.illustration) { a.etat = 'prete'; return Promise.resolve(); }
    a.etat = 'dessin'; rendre();
    if (a.image.conservee) return conserver(s, a);
    var im = a.image, prompt = im.prompt + '. Art style: ' + im.style.consigne + '.' + (im.belle ? IMAGE_BELLE[im.genre === 'personnage' ? 'personnage' : 'action'] : '') + ' ' + s.cadrage.regles, q = im.fidele ? QUALITE_FIDELE : im.belle ? QUALITE_BELLE : 'low';
    return (im.fidele ? TMAtelier.embellir(s.original.illustration, s.cadrage, q) : A().drawOne(A().keyOai(), prompt, s.cadrage.taille, { quality: q })).then(function (url) {
      im.q = q;   // point 491 : un brouillon ; « Améliorer cette image » (à droite de la carte) en fait une version finie
      var g = { url: url, fr: im.fr, prompt: im.prompt, style: im.style, q: im.q, source: 'optimisation de la carte' }; A().annoncerImage(g, s.id);
      if (s.id === courante()) A().galAdd(g, true);
      else im.galerie = true;   // carte préparée en coulisses : rangée dans l'Atelier à son ouverture
      return Promise.all([TMFinitions.chargerImage(url).then(function (x) { im.url = enJpeg(x, 0.93); }), TMFinitions.localiser(url).then(function (b) { if (b) im.sujet = b; })]);
    }).then(function () { a.etat = 'prete'; }, function (e) {
      if (!im.fidele || !e || !e.safety) throw e;
      // OpenAI refuse de redessiner cette image : l'illustration d'origine elle-même, agrandie par le navigateur (gratuit).
      delete im.fidele; im.conservee = true; im.refusee = true; im.style = { nom: 'Image conservée', consigne: '' };
      return conserver(s, a);
    });
  }
  // Combien de propositions doivent être prêtes : celle affichée + les propositions d'avance (4 = toutes d'emblée).
  // Point 290 : jamais plus de 4 toutes seules (point 720 : deux belles images, plus celle d'origine si elle est gardée) ; la suite se demande (▶ sur la dernière, « Autre proposition », « Variante »).
  var AUTO_MAX = 4, BELLES = 2;
  function autoMax(s) { var a = s.associations[0]; return s.options.illustration ? BELLES + (a && (a.image.fidele || a.image.conservee) ? 1 : 0) : AUTO_MAX; }
  function voulu(s) { var v = avance(); return Math.max(1, Math.min(autoMax(s), Math.max(s.pos + 1 + (s.pos < 0 ? 0 : v === 4 ? 3 : v), v === 4 ? AUTO_MAX : 1)), s.attendue || 0); }
  function nbPretes(s) { var k = 0; while (prete(s, k)) k++; return k; }
  // ▶ sur la dernière proposition, quand plus rien n'arrive tout seul : il en demande une nouvelle.
  function suivDemande(s) { return s.pos >= 0 && s.pos === nbPretes(s) - 1 && !s._occupe && !s._applique && !s._demande && !s.erreur && nbPretes(s) >= voulu(s); }
  function prete(s, i) { return !!(s.associations[i] && s.associations[i].etat === 'prete'); }
  // Point 326 : une proposition ratée est relancée une fois sans rien dire, puis on passe à la suivante. Deux de suite, ou une cause
  // qu'une relance ne change pas (clé refusée, plus de crédit) : le message s'affiche.
  function sansEspoir(e) { return !!e && (e.plafond || e.status === 401 || e.status === 403); }
  function apresEchec(s, a, d, e) {
    var essai = a || d || s;   // la même proposition, la même demande, ou la première recherche de la carte
    if (!sansEspoir(e) && !essai._relance) { console.warn('[TM] proposition relancée :', e); Object.defineProperty(essai, '_relance', { value: true, configurable: true }); return new Promise(function (ok) { setTimeout(ok, e && e.trop ? 20000 : 1500); }); }
    delete essai._relance;
    if (a && !sansEspoir(e) && !s._saut && s.associations.length > s.associations.indexOf(a) + 1) { console.warn('[TM] proposition abandonnée :', e); var ia = s.associations.indexOf(a); s.associations.splice(ia, 1); if (a.image.belle && !s.associations[ia].image.belle) s.associations[ia].image.belle = a.image.belle; s._saut = true; return; }
    s._saut = false; s.erreur = (e && e.message) || String(e);
  }
  // fond (points 321 et 326) : nombre de propositions voulues pour une carte préparée en coulisses ; rien n'est posé. Rend une promesse.
  function avancer(s, fond) {
    if (s._occupe || s.validee || s.erreur || (!fond && courante() !== s.id)) return Promise.resolve();
    var k = 0; while (prete(s, k)) k++;
    var d = s._demande || null;   // point 272 : « Autre proposition » ou « Variante de celle-ci »
    if (!d && k >= (fond || voulu(s))) { rendre(); return Promise.resolve(); }
    s._occupe = true; s._rang = k; s._cherche = !!d || !s.associations[k]; rendre();
    var a = d ? null : s.associations[k];
    return (a ? dessiner(s, a) : chercher(s, d)).then(function () {
      // Une proposition demandée est dessinée puis montrée dès qu'elle est prête, sauf si une autre a été choisie entre-temps.
      s._saut = false; delete s._relance;
      if (d) { s._demande = null; s.attendue = k + 1; s._depuis = d.pos; }
    }, function (e) {
      if (a) a.etat = 'idee';
      return apresEchec(s, a, d, e);
    }).then(function () {
      s._occupe = false;
      if (s.validee) { garder(purger(s)); rendre(); return; }
      var ecrite = garder(s);
      if (s.id !== courante()) return fond ? ecrite.then(function (ok) { return s._occupe || s.id === courante() ? null : avancer(s, fond).then(function () { return ok; }); }) : undefined;
      if (s.aInstaller || s._installe) return;   // en cours d'ouverture : installer() pose la première proposition
      // La première arrive toute seule sur la carte ; « Autre proposition » aussi.
      if (prete(s, k) && ((s.pos < 0 && !s.surOriginal && k === 0) || (s.attendue === k + 1 && s.pos === (s._depuis === undefined ? k - 1 : s._depuis)))) return aller(s, k);
      avancer(s);
    });
  }
  function aller(s, i) {
    noterImage(s);
    var o = s.original, p;
    if (i < 0) p = { titre: o.titre, ambiance: o.ambiance, image: o.illustration && s.options.illustration ? { url: o.illustration.url, nom: o.illustration.nom, fr: o.illustration.idee, prompt: o.illustration.prompt, sujet: o.illustration.sujet, lum: o.illustration.lum, q: o.illustration.brouillon ? 'low' : undefined } : null };
    else {
      if (!prete(s, i)) return Promise.resolve();
      var a = s.associations[i], im = a.image; p = { image: im.url ? { url: im.url, fr: im.conservee ? '' : im.fr, prompt: im.prompt, style: im.style, sujet: im.sujet, nom: im.conservee ? 'illustration de la carte d’origine' : '', agr: im.agr, conservee: im.conservee, q: im.q } : null };
      if (s.options.titre) p.titre = a.titre;
      if (s.options.ambiance) p.ambiance = a.ambiance;
    }
    if (s.options.illustration) p.image = avecPosee(i < 0 ? o : s.associations[i], p.image);   // point 732
    // La toute première proposition arrive seule : la carte est rangée avec elle, sauf si elle a été retouchée entre-temps.
    var ranger = i >= 0 && s.pos < 0 && !s.surOriginal && !!s._place && s._place === signePlace();
    s._applique = true; rendre();
    return appliquer(s, p, ranger).catch(function (e) { console.warn('[TM]', e); toast('Cette proposition n’a pas pu être appliquée.'); return null; }).then(function (ok) {
      s._applique = false;
      if (ok) {
        document.dispatchEvent(new CustomEvent('tm-proposition-affichee', { detail: { carte: s.id, rang: i, titre: i < 0 ? '' : s.associations[i].titre, ambiance: i < 0 ? '' : s.associations[i].ambiance, idee: i < 0 || !s.options.illustration ? '' : s.associations[i].image.fr } }));   // point 723
        s._signeArt = signeArt();
        s.pos = i; s.surOriginal = i < 0; if (s.attendue && s.attendue <= i + 1) { s.attendue = 0; delete s._depuis; }
        garder(s);
        if (i >= 0) C().marquer({ aVerifier: true });
      }
      rendre(); avancer(s);
    });
  }

  // Point 260 : illustration retouchée à côté de la carte : elle devient celle de la proposition affichée (elle revient avec ◀ ▶).
  function imageRetouchee(it) {
    var s = memoire[courante()], a = s && !s.validee && s.associations[s.pos]; if (!a || !it || !it.url) return;
    TMFinitions.chargerImage(it.url).then(function (im) {
      a.image.url = enJpeg(im, 0.93); a.image.fr = it.fr || a.image.fr; a.image.prompt = it.prompt || a.image.prompt; a.image.retouchee = true; a.image.q = it.q;
      if (it.style != null) a.image.style = { nom: A().styleName(it.style), consigne: A().styleText(it.style) };   // point 538 : le nom affiché suit l'image
      delete a.posee; s._signeArt = undefined;   // point 732 : son nouveau cadrage sera noté en partant
      delete a.image.conservee; delete a.image.fidele; delete a.image.agr; if (it.sujet) a.image.sujet = it.sujet; else if (!it.cad) delete a.image.sujet;
      garder(s); rendre();
    }).catch(function (e) { console.warn('[TM]', e); });
  }

  // ---------- Démarrer ----------
  function cadrageIci() { return { regles: A().artRules(), taille: A().artSize(), fenetre: A().artFrameRect(), ambiance: R().placeAmbiance() }; }
  function lignesPermises(s) { var a = (s.cadrage || {}).ambiance; return a ? a.lignes : 2; }   // point 733 (fiche d'avant : deux lignes)
  function nouvelle(id, opt, orig) { return { id: id, options: opt, original: orig, associations: [], pos: -1, attendue: 0, erreur: null, validee: false, surOriginal: !!opt.fidele }; }
  function demarrer() {
    var id = courante(); if (!id || !Object.keys(aLayers).length) { toast('Ouvre d’abord une carte.'); return Promise.resolve(); }
    return fiche(id).then(function (av) {
      if (av && av.aInstaller) return installer(av);
      if (av && av._occupe) return;
      var s = nouvelle(id, cases(), av ? av.original : original());
      memoire[id] = s;
      return installer(s);
    });
  }
  // Carte affichée : place, lumière, avis, puis les propositions (déjà prêtes si la carte a été préparée en coulisses).
  function installer(s) {
      if (s._installe) return Promise.resolve();
      var opt = s.options;
      delete s.aInstaller; s._installe = true; s.erreur = null; rendre();
      if (window.TMLogos) TMLogos.poser();   // point 236 : logos d'extension des nouvelles cartes
      var utile = opt.titre || opt.ambiance || opt.illustration, pas = utile && !(A() && A().keyOai());
      if (utile) s.actif = !pas;
      return appliquer(s, { lumiere: true }, true).then(function (ok) {
        s._installe = false;
        if (!ok) { s.aInstaller = true; if (_vu === s.id) _vu = null; return; }   // carte quittée entre-temps : reprise à sa prochaine ouverture
        s._place = signePlace(); s._signeArt = signeArt();
        s.cadrage = cadrageIci();
        s.associations.forEach(function (a) { var im = a.image; if (im.galerie && im.url) { A().galAdd({ url: im.url, fr: im.fr, prompt: im.prompt, style: im.style, q: im.q }, true); delete im.galerie; } });
        C().marquer({ aVerifier: true, aOptimiser: null });
        garder(s);
        if (pas) { s.erreur = 'Place optimisée. Pour les propositions de titre, d’ambiance et d’illustration, ajoute ta clé API OpenAI dans Paramètres.'; rendre(); return; }
        rendre();
        if (!utile) return;
        if (prete(s, 0) && s.pos < 0 && !s.surOriginal) return aller(s, 0);
        avancer(s);
      }, function (e) { s._installe = false; throw e; });
  }

  // ---------- Point 321 : les cartes suivantes, préparées en coulisses ----------
  // _pretes = propositions prêtes de chaque carte pas encore ouverte (sa fiche attend dans la base du navigateur).
  var _fond = null, _etats = {}, _pretes = {};   // _etats : id → 'prepa' | 'prete' | 'erreur'
  function etatFond(id) { return { prepa: 'en préparation…', prete: 'prête', erreur: 'à optimiser' }[_etats[id]] || ''; }
  function noterFond(id, e) { if (_etats[id] === e) return; _etats[id] = e; if (window.TMSeries) TMSeries.majBande(); }
  // Appelé DANS la copie cachée du site (js/coulisses.js) : la carte y est construite et rangée, rien n'est écrit.
  function lireIci(id, opt) {
    return TMSeries.construire(id).then(function (r) {
      if (r === false) throw new Error('la carte n’a pas pu être construite');
      return C().attendrePret(20000);
    }).then(function () {
      if (window.TMLogos) TMLogos.poser();
      var s = nouvelle(id, opt, original());
      return appliquer(s, {}, true).then(function (ok) { if (!ok) throw new Error('la carte n’a pas pu être rangée'); s.cadrage = cadrageIci(); return JSON.stringify(s); });
    });
  }
  function lireEnCoulisses(id) {
    var cadre = null;
    function fermer() { if (cadre) cadre.remove(); cadre = null; }
    return TMExportSerie.ouvrirCoulisses(function (f) { cadre = f; }).then(function (f) {
      return Promise.race([f.contentWindow.TMOptim.lireIci(id, cases()), new Promise(function (ok, ko) { setTimeout(function () { ko(new Error('la lecture de la carte est trop longue')); }, 60000); })]);
    }).then(function (t) { fermer(); return JSON.parse(t); }, function (e) { fermer(); throw e; });
  }
  function occupee() {
    var id = courante(), s = memoire[id];
    return !carteStable(id) || _vu !== id || !!(s && s.actif && !s.validee && !s.erreur && (s._occupe || s._applique || s._demande || s._installe || (s.pos < 0 && !s.surOriginal)));
  }
  function suivante() {
    if (!fond()) return;
    if (_fond || window.TM_COULISSES || !C() || !A() || !A().keyOai() || occupee()) return;
    if (window.TMExportSerie.enCours() || (window.TMBackup && TMBackup.enCours())) return;   // une seule copie cachée à la fois
    var l = TMSeries.cartesVue(), i = l.map(function (c) { return c.id; }).indexOf(courante()); if (i < 0) return;
    var c = plan(l.slice(i + 1)); if (c && !(_pretes[c.id] >= parCarte())) preparer(c.id, parCarte());
  }
  // Point 338 : autant de propositions pour la carte suivante que pour la carte affichée.
  function parCarte() { var c = cases(); return Math.min(c.illustration ? BELLES + (c.fidele ? 1 : 0) : AUTO_MAX, 1 + avance()); }
  // La seule carte à préparer : la prochaine carte à optimiser de la bande, après celle affichée. Une carte ratée est sautée une fois
  // (la suivante est tentée), mais une panne ne parcourt pas toute la bande.
  function plan(suite) {
    var l = suite.filter(function (c) { return c.aOptimiser && !c.valide; });
    l = l.slice(0, l[0] && _etats[l[0].id] === 'erreur' ? 2 : 1);
    return l.filter(function (c) { return _etats[c.id] !== 'erreur'; })[0] || null;
  }
  // Point 688 : un seul onglet prépare à la fois (sinon la même carte serait payée deux fois). L'autre réessaie plus tard.
  function preparer(id, nb) {
    _fond = id;
    return TMOnglets.unSeul('optimisation', function () { return preparerIci(id, nb); }).then(function () { _fond = null; }, function () { _fond = null; });
  }
  function preparerIci(id, nb) {
    if (memoire[id] === null) delete memoire[id];   // relue : un autre onglet l'a peut-être préparée
    return fiche(id).then(function (s) {
      if (s && (nbPretes(s) >= nb || !s.actif)) return s;   // déjà prête (site rouvert)
      if (!(s && prete(s, 0))) noterFond(id, 'prepa');
      return (s ? Promise.resolve(s) : lireEnCoulisses(id).then(function (n) {
        if (memoire[id] || id === courante()) return null;   // ouverte pendant la lecture : elle s'optimise à l'écran
        var o = n.options; n.actif = !!(o.titre || o.ambiance || o.illustration); n.aInstaller = true;
        return (memoire[id] = n);
      })).then(function (n) {
        if (!n || !n.actif || id === courante()) return n;
        n.erreur = null; return avancer(n, nb).then(function () { return n; });
      });
    }).then(function (s) {
      // Une deuxième proposition ratée n'empêche pas la première d'être prête : elle sera retentée à l'ouverture.
      _pretes[id] = !s ? 0 : s.actif && !s.erreur ? nbPretes(s) : AUTO_MAX;
      noterFond(id, !s ? null : s.erreur && !prete(s, 0) ? 'erreur' : 'prete');
      // Les images attendent dans la base du navigateur, pas dans la mémoire de la page.
      if (s && id !== courante() && !s._occupe) return garder(s).then(function (ok) { if (ok && id !== courante() && !s._occupe && !s._installe) delete memoire[id]; });
    }).catch(function (e) { console.warn('[TM] préparation en arrière-plan :', e); noterFond(id, 'erreur'); }).then(function () { _fond = null; });
  }
  function purger(s) {
    var garde = s.associations[s.pos];
    s.associations = garde ? [garde] : []; s.pos = garde ? 0 : -1; s.attendue = 0; s.erreur = null;
    delete s.memoAmbiance; delete s.original.posee; if (garde) delete garde.posee;
    if (garde) delete garde.commentaire;   // point 272 : les commentaires servent jusqu'à la coche verte
    if (garde) garde.image = { fr: garde.image.fr, prompt: garde.image.prompt, style: garde.image.style, sujet: garde.image.sujet, conservee: garde.image.conservee, fidele: garde.image.fidele, agr: garde.image.agr, q: garde.image.q };   // l'image choisie est déjà dans la carte
    return s;
  }
  // Valider = coche verte : ce qui n'est pas commencé est annulé, les colonnes reviennent.
  function valider() {
    var id = courante(); if (!id) return;
    C().lire(id).then(function (r) { if (r) return TMSeries.basculerValide(r.id); });
  }
  // Appelé par js/series.js quand une carte reçoit sa coche verte.
  function validee(id) {
    fiche(id).then(function (s) { if (!s || s.validee) return; s.validee = true; if (!s._occupe) garder(purger(s)); rendre(); });
  }

  // ---------- La carte initiale, à gauche de la carte (points 553, 573, 575) ----------
  // Un seul réglage, gardé dans le navigateur et valable pour toutes les cartes : le site ne le change jamais lui-même. Les colonnes de
  // gauche et de droite restent comme elles sont.
  var LS_VUE = 'tm_vue_initiale', _vue = false;   // _vue : la carte initiale est affichée en ce moment
  function voulue() { return lsGet(LS_VUE) !== '0'; }
  function vue(on) { lsSet(LS_VUE, on ? null : '0'); rendre(); }
  function rendreOriginal(s) {
    var o = el('opt-original'), st = el('canvas-stage'), voir = voulue() && !!(s && s.original && s.original.carte);
    if (voir !== _vue) { _vue = voir; document.body.classList.toggle('opt-vue', voir); if (window.TMZoomAuto) TMZoomAuto.plusTard(); }
    if (!o) { o = document.createElement('div'); o.id = 'opt-original'; o.className = 'cache'; o.innerHTML = '<div class="opt-leg">Carte initiale</div><img alt="Carte initiale">'; if (st) st.parentNode.insertBefore(o, st); }
    var change = o.classList.contains('cache') === voir;
    o.classList.toggle('cache', !voir);
    if (voir) { var im = o.querySelector('img'); if (im.getAttribute('src') !== s.original.carte) im.src = s.original.carte; ajuster(); }
    if (change && window.TMZoomAuto) TMZoomAuto.plusTard();
  }
  // La carte d'origine a exactement la taille affichée de la carte optimisée, à la même hauteur (appelé aussi par le zoom « Auto »).
  function ajuster() {
    var o = el('opt-original'), cv = el('cmcanvas'); if (!o || o.classList.contains('cache') || !cv) return;
    var r = cv.getBoundingClientRect(), im = o.querySelector('img'); if (!(r.width > 20)) return;
    im.style.width = Math.round(r.width) + 'px'; im.style.height = Math.round(r.height) + 'px';
    o.style.paddingTop = Math.max(0, Math.round(r.top - el('canvas-stage').getBoundingClientRect().top - 20)) + 'px';
  }

  // Point 247 : « Valider la carte » juste sous la carte optimisée (à la place de l'ancien bouton de la colonne de droite).
  // Point 590 : il reste là une fois la carte validée (« Carte validée ✓ ») ; un nouveau clic la dévalide.
  var _valide = null, _boutonDe = null;   // coche verte de la carte affichée (js/series.js) ; carte qui a eu ce bouton
  function estValidee() { return _valide === true; }
  function valideVue(ok) {
    if (ok === _valide) return; _valide = ok; rendreValider(memoire[courante()] || null);
    // Point 589 : une carte validée n'a plus besoin des avis ; dévalidée, ils se rouvrent comme d'habitude.
    // (La fermeture au clic sur « Valider la carte » : TMAvisDemande.fermer, js/avis-demande.js, point 612.)
    if (ok) ['eq-overlay', 'gpt-overlay'].forEach(function (i) { var o = el(i); if (o && o.classList.contains('tm-cote') && !o.classList.contains('hidden')) o.classList.add('hidden'); });
    if (window.TMZone && TMZone.maj) TMZone.maj();
  }
  function rendreValider(s) {
    var b = el('opt-valider'), st = el('canvas-stage'), id = courante(), voir = !!id && (!!s || estValidee() || _boutonDe === id);   // point 333 : aussi sous une carte dévalidée
    if (!b) {
      if (!st) return;
      b = document.createElement('button'); b.type = 'button'; b.id = 'opt-valider'; b.className = 'cache';
      b.onclick = function (ev) { ev.stopPropagation(); valider(); }; b.addEventListener('mousedown', function (ev) { ev.stopPropagation(); });
      st.appendChild(b);
    }
    if (voir) _boutonDe = id;
    var ok = estValidee(); b.classList.toggle('on', ok); b.setAttribute('aria-pressed', ok); b.textContent = ok ? 'Carte validée ✓' : 'Valider la carte';
    b.title = ok ? 'Carte validée (finie). Clic : la remettre en cours.' : 'Coche verte : la carte est terminée. Les propositions pas encore commencées sont annulées.';
    if (b.classList.contains('cache') === !voir) return;
    b.classList.toggle('cache', !voir); if (window.TMZoomAuto) TMZoomAuto.plusTard();
  }

  // ---------- Panneau (en haut de la colonne de droite) ----------
  function panneau() {
    var p = el('opt-panneau'), h = el('assist-panel'); if (p || !h) return p;
    p = document.createElement('div'); p.id = 'opt-panneau'; p.className = 'cache'; h.insertBefore(p, h.firstChild);
    p.innerHTML = '<div></div><div class="opt-comm cache"><textarea class="as-in" id="opt-commentaire" rows="2" placeholder="Ta consigne ou ton commentaire : « ambiance sur 2 lignes », « plus humoristique », « parle plutôt de… », ce qui ne va pas"></textarea>' + ((window.SpeechRecognition || window.webkitSpeechRecognition) ? '<button type="button" class="as-mic" id="opt-comm-mic" title="Dicter : clic pour parler, reclic pour arrêter">🎤</button>' : '') + '</div><div></div>';
    brancherCommentaire(p);
    p.addEventListener('click', function (ev) {
      if (ev.target.closest('.zr-affiner')) { TMZone.clic(ev); rendre(); return; }   // point 491 : « Améliorer cette image », « Revenir au brouillon »
      var b = ev.target.closest('[data-o]'), s = memoire[courante()]; if (!b || b.disabled || !s) return;
      var a = b.getAttribute('data-o');
      if (a === 'prec') aller(s, s.pos - 1);
      else if (a === 'suiv' && prete(s, s.pos + 1)) aller(s, s.pos + 1);
      else if (a === 'suiv') { if (!suivDemande(s)) return; if (!s.cadrage) s.cadrage = cadrageIci(); demander(s, 'autre'); avancer(s); rendre(); }
      else if (a === 'autre' || a === 'variante' || a === 'encore') {
        s.erreur = null; s.validee = false; if (a !== 'encore') demander(s, a);
        if (!s.cadrage) s.cadrage = cadrageIci();
        avancer(s); rendre();
      }
      else if (a === 'titre') {   // point 657
        var x = s.associations[Number(b.getAttribute('data-i'))]; if (!x) return;
        if (s.options.ambiance && x.ambiance) E.applyDuo(x.titre, x.ambiance); else E.applyTitle(x.titre);
        C().marquer({ aVerifier: true }); rendre();
      }
      else if (a === 'critique') { s._critique = !s._critique; rendre(); }
      else if (a === 'original') aller(s, -1);
      else if (a === 'vue') vue(!voulue());
    });
    return p;
  }
  // Point 272 : une seule proposition est demandée à la fois ; elle s'ajoute à la suite. Une idée des 4 premières, pas encore
  // dessinée, sert d'abord à « Autre proposition » tant qu'aucun commentaire n'a été écrit.
  function ideeLibre(s) { return !!s.associations[nbPretes(s)] && !TMPouces.liste(s.id).length && !s.associations.some(function (a) { return String(a.commentaire || '').trim(); }); }
  function demander(s, type) {
    var k = 0; while (prete(s, k)) k++;
    if (type === 'autre' && ideeLibre(s)) { s.attendue = k + 1; s._depuis = s.pos; } else s._demande = { type: type, de: s.associations[s.pos], pos: s.pos };
  }
  var _commT = null, _avecConsigne = false;
  function brancherCommentaire(p) {
    var t = p.querySelector('textarea'), m = p.querySelector('.as-mic');
    // Rangé avec la proposition affichée (fiche « tm_optim »), donc relu après ◀ ▶ ou en rouvrant la carte.
    function noter() { var s = memoire[courante()], a = s && s.associations[s.pos]; if (!a) return; if (t.value.trim()) a.commentaire = t.value; else delete a.commentaire; if (!!a.commentaire !== _avecConsigne) rendre(); clearTimeout(_commT); _commT = setTimeout(function () { garder(s); }, 400); }
    t.addEventListener('input', noter); t.addEventListener('keydown', function (ev) { ev.stopPropagation(); });
    if (m) m.onclick = function () { TMAssist.dicter(m, function (x) { t.value = (t.value.trim() ? t.value.trim() + ' ' : '') + x; noter(); }); };
  }
  function commentaire(s, a) {
    var c = el('opt-commentaire'), voir = !!a && s.actif && !s.validee; c.parentNode.classList.toggle('cache', !voir);
    var v = (voir && a.commentaire) || '', k = s.id + '|' + s.pos; if (c._k !== k || c.value.trim() !== v.trim()) { c.value = v; c._k = k; }
  }
  function ecrirePartie(e, h) { if (e._h !== h) { e.innerHTML = h; e._h = h; } }
  function etatTexte(s) {
    if (s.erreur) return '<div class="as-status err">' + esc(s.erreur) + '</div>';
    if (s._applique) return '<div class="opt-prep"><span class="as-spin"></span>Mise en forme de la carte…</div>';
    if (!s._occupe) return '';
    var a = s._cherche ? null : s.associations[s._rang];
    return '<div class="opt-prep"><span class="as-spin"></span>Proposition ' + (s._rang + 1) + ' en préparation… <small>' + (a ? (a.image.conservee ? 'amélioration de la résolution de l’image d’origine' : a.image.fidele ? 'l’image d’origine, en mieux' : a.image.belle ? 'dessin en haute qualité : ' + (a.image.belle === 'action' ? 'une scène d’action' : 'un personnage') : 'dessin de l’illustration') : 'recherche du titre, de l’ambiance et de l’idée du dessin') + '</small></div>';
  }
  TMCost.CALCULS.proposition = function (q) { return TMCost.CALCULS.image(q) + TMCost.moyenne('cadrage') + TMCost.moyenne('associations') / 2; };
  function prixProposition(q) { return TMCost.indice('associations', 1, q ? ['proposition', q] : ['proposition']); }
  // Prix de ▶, « Autre proposition » et « Réessayer » : la prochaine image peut être une des deux belles, pas encore dessinée (js : demander()).
  function prixSuivante(s, forcee) { var a = s.associations[nbPretes(s)]; return prixProposition(s.options.illustration && !s._demande && a && a.image.belle && (forcee || ideeLibre(s)) ? QUALITE_BELLE : null); }
  function note(v) { v = Number(v); return isFinite(v) ? Math.round(v) + '/10' : '?'; }
  // Point 538 : style graphique de la proposition affichée. Point 565 : les pouces sont à côté de la carte (js/zone-rapide.js).
  function styleProposition(s, a) { return s.options.illustration && a.image.style.nom ? '<div class="opt-avis">Style graphique : <b>' + esc(a.image.style.nom) + '</b></div>' : ''; }
  // Ce qui reçoit un pouce sur la carte affichée : { t, f, i }, ou null sans proposition de l'optimisation.
  function pouces() {
    var s = memoire[courante()], a = s && s.actif && s.associations[s.pos]; if (!a) return null;
    var o = s.options;
    return { t: o.titre && a.titre ? { k: 't', c: a.titre } : null, f: o.ambiance && a.ambiance ? { k: 'f', c: a.ambiance } : null, i: o.illustration ? TMPouces.image(a.image.fr, a.image.style.nom) : null };
  }
  // Les idées déjà écrites mais pas encore dessinées ne connaissent pas ce pouce : elles sont retirées, la prochaine en tient compte.
  document.addEventListener('tm-pouce', function () {
    var s = memoire[courante()]; if (!s || s.validee || !s.actif) return;
    var n = s.associations.length; s.associations = s.associations.filter(function (a) { return a.etat !== 'idee' || !!a.image.conservee; });
    if (s.associations.length !== n) garder(s);
  });
  // Point 657 : les titres déjà écrits par l'IA se voient d'un coup (4 par demande), sans passer par ▶. Un clic pose le titre et son texte
  // d'ambiance sur la carte ; l'illustration ne change pas.
  function listeTitres(s) {
    if (!s.actif || s.validee || !s.options.titre) return '';
    var t = E.cardTexts().title, l = s.associations.map(function (a, i) { return { a: a, i: i }; }).filter(function (x, i, tous) { return x.a.titre && !tous.slice(0, i).some(function (y) { return normal(y.a.titre) === normal(x.a.titre); }); }).slice(-4);
    if (l.length < 2) return '';
    return '<div class="opt-titres"><small>Titres proposés (un clic pose le titre' + (s.options.ambiance ? ' et son ambiance' : '') + ', l’illustration reste)</small>' + l.map(function (x) {
      return '<button type="button" data-o="titre" data-i="' + x.i + '"' + (normal(x.a.titre) === normal(t) ? ' class="on"' : '') + (s._applique ? ' disabled' : '') + '><b>' + esc(x.a.titre) + '</b>' + (s.options.ambiance && x.a.ambiance ? '<span>' + esc(x.a.ambiance) + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function montres(k) {   // titres ('t') ou ambiances ('f') déjà proposés pour la carte ouverte
    var s = memoire[courante()]; if (!s) return [];
    return s.associations.map(function (a) { return k === 't' ? a.titre : a.ambiance; }).filter(Boolean);
  }
  function rendre() {
    var p = panneau(), id = courante(), s = memoire[id] || null;
    if (!p) return;
    p.classList.toggle('cache', !s);
    rendreOriginal(s); rendreValider(s);
    if (!s) return;
    var a = s.associations[s.pos]; _avecConsigne = !!(a && String(a.commentaire || '').trim());
    var suiv = prete(s, s.pos + 1), neuve = !suiv && suivDemande(s), h = '';
    h += '<div class="opt-tete"><b>Optimisation de la carte</b><button type="button" class="as-btn alt as-compact" data-o="vue">' + (voulue() ? 'Masquer la carte initiale' : 'Voir la carte initiale') + '</button></div><p class="opt-place">Les boutons de droite (titres, illustration, avis) n’ont pas la place de s’afficher : masque la carte initiale ou replie une colonne.</p>';
    if (s.actif && !s.validee) {
      h += '<div class="opt-nav"><button type="button" class="as-btn alt" data-o="prec" title="' + (s.pos > 0 ? 'Proposition précédente' : 'Carte d’origine') + '"' + (s.pos < 0 || s._applique ? ' disabled' : '') + '>◀</button>' +
        '<span class="opt-pos">' + (s.pos < 0 ? (s.surOriginal ? 'Contenu d’origine' : 'En attente de la 1<sup>re</sup> proposition') : 'Proposition <b>' + (s.pos + 1) + '/' + Math.max(nbPretes(s), avance() === 4 ? autoMax(s) : 0) + '</b>') + '</span>' +
        '<button type="button" class="as-btn alt" data-o="suiv" title="' + (suiv ? 'Proposition suivante' : neuve ? 'Demande une nouvelle proposition, ajoutée à la suite' : 'La proposition suivante n’est pas encore prête') + '"' + ((suiv || neuve) && !s._applique ? '' : ' disabled') + '>▶</button></div>' +
        (suiv && s.options.fidele && s.pos < 0 ? '<div class="opt-neuve">Proposition 1 prête (l’image d’origine en mieux) : ▶ la pose sur la carte</div>' : '') +
        (neuve ? '<div class="opt-neuve">▶ demande une nouvelle proposition' + prixSuivante(s) + '</div>' : '');
    }
    h += etatTexte(s) + listeTitres(s);
    if (a && s.actif) h += styleProposition(s, a);
    // Point 273 : titre, ambiance et dessin se voient déjà sur la carte : le panneau dit seulement « pourquoi ça colle ».
    if (a && (a.pourquoi || a.reel || a.image.conservee || a.image.fidele)) {
      h += '<div class="opt-asso">' + (a.pourquoi ? '<p>' + esc(a.pourquoi) + '</p>' : '') + (a.reel ? '<div class="opt-reel"><b>Ancrée dans la réalité</b> : ' + esc(a.reel) + '</div>' : '') +
        (s.options.illustration && a.image.fidele ? '<div class="opt-img"><b class="opt-conservee">Image d’origine, en mieux</b></div>' : '') +
        (s.options.illustration && a.image.refusee ? '<div class="opt-img">OpenAI n’a pas voulu redessiner cette image : c’est l’originale.</div>' : '') +
        (s.options.illustration && a.image.conservee ? '<div class="opt-img"><b class="opt-conservee">Image conservée</b>' + (a.image.agr ? ' <small>résolution améliorée (400 dpi visés)</small>' : a.image.sansAgr ? ' <small>résolution inchangée : l’IA d’agrandissement n’a pas répondu</small>' : '') + '</div>' : '') + '</div>';
    }
    var aff = window.TMZone && s.options.illustration ? TMZone.affinerBloc() : ''; if (aff) h += '<div class="zr-affiner">' + aff + '</div>';
    if (a && s.ambianceLongue) h += '<div class="opt-long">Texte d’ambiance trop long : même réduit, il touche un autre élément.</div>';
    var b = '', sansPiste = s.ancrage && s.ancrage.possible === false && s.ancrage.explication, dispo = s.actif && !s.validee && !s._demande && !s._applique;
    if (s.erreur && s.actif) b += '<button type="button" class="as-btn" data-o="encore">Réessayer' + prixSuivante(s, true) + '</button>';
    if (s.actif && !s.validee && !s.erreur && a) {
      b += '<button type="button" class="as-btn" data-o="variante"' + (dispo ? '' : ' disabled') + ' title="' + (_avecConsigne ? 'Refait cette proposition en suivant ton texte ci-dessus. Elle s’ajoute à la suite : ◀ revient à celle-ci' : 'Garde l’idée de cette proposition et cherche une meilleure façon de la dire. Elle s’ajoute à la suite') + '">' + (_avecConsigne ? 'Régénérer avec cette consigne' : 'Variante de celle-ci') + prixProposition() + '</button>' +
        '<button type="button" class="as-btn" data-o="autre"' + (dispo ? '' : ' disabled') + ' title="Une proposition très différente, qui tient compte de tous tes commentaires. Elle s’ajoute à la suite">Autre proposition' + prixSuivante(s) + '</button>';
    }
    if (s.pos >= 0) b += '<button type="button" class="as-btn alt" data-o="original" title="Remet le titre, l’ambiance et l’illustration de la carte d’origine (la mise en page ne bouge pas)">Revenir à l’original</button>';
    if (b) b = '<div class="opt-actions">' + b + '</div>';
    if (s.lecture && !s.validee) {
      b += '<button type="button" class="opt-lien" data-o="critique" aria-expanded="' + !!s._critique + '">' + (s._critique ? 'Masquer la critique de l’original' : 'Voir la critique de l’original') + '</button>';
      if (s._critique) b += '<div class="as-muted">Carte d’origine : titre ' + note(s.lecture.noteTitre) + ', ambiance ' + note(s.lecture.noteAmbiance) + '. ' + esc(s.lecture.avis) + (sansPiste ? '<br>Pas de piste ancrée dans la réalité : ' + esc(s.ancrage.explication) : '') + '</div>';
    }
    // Le champ du commentaire est entre les deux parties réécrites : ni le texte en cours ni le curseur ne sont perdus.
    ecrirePartie(p.children[0], h); ecrirePartie(p.children[2], b); commentaire(s, a);
  }

  // Changement de carte : la fiche de la nouvelle carte s'affiche ; sa préparation reprend là où elle en était.
  var _vu = null;
  function suivre() {
    var id = courante(); if (id === _vu || !id || !carteStable(id)) return;
    _vu = id;
    fiche(id).then(function (s) {
      if (id !== courante()) return;
      rendre();
      if (s && s.aInstaller && !s.validee) return installer(s);
      if (!s) return C().lire(id).then(function (r) { if (r && r.aOptimiser && !r.valide && id === courante()) return demarrer(); });   // ouverte avant d'être préparée
      if (!s.actif || s.validee) return;
      if (s.pos < 0 && !s.surOriginal && prete(s, 0)) aller(s, 0); else avancer(s);
    });
  }

  // ---------- Bandeau : boutons et cases ----------
  // Une demande à ChatGPT, le classement de Claude, puis les illustrations préparées. lire : la carte est d'abord lue par Claude (import).
  TMCost.CALCULS.optimiser = function (lire) {
    var c = cases(), p = lire ? TMCost.moyenne('import') : 0;
    if (c.titre || c.ambiance || c.illustration) p += TMCost.moyenne('associations') + TMCost.moyenne('classement') + (c.illustration ? parCarte() * (TMCost.CALCULS.image(QUALITE_BELLE) + TMCost.moyenne('cadrage')) + (c.fidele ? TMCost.CALCULS.image(QUALITE_FIDELE) - TMCost.CALCULS.image(QUALITE_BELLE) : 0) : 0);
    return p;
  };
  function bandeauHtml(carteOuverte) {
    var c = cases();
    return '<button type="button" class="sb-b opt-b" data-a="optimiser-ajout" title="Tu choisis une ou plusieurs cartes (image ou RAW) ; le site les lit, range la place, puis propose un titre, une ambiance et une nouvelle illustration. Les avis d’équilibrage se demandent ensuite avec leurs boutons.">Ajouter une carte et l’optimiser' + TMCost.indice('associations', 1, ['optimiser', true]) + '</button>' +
      // Mode et cases l'un sur l'autre : la bande du haut garde sa largeur.
      '<span class="opt-choix">' +
      '<button type="button" class="opt-mode' + (c.fidele ? ' on' : '') + '" data-a="optimiser-mode" title="' + (c.fidele ? 'Le titre ne change jamais. 1re proposition : l’image d’origine en mieux ; les suivantes sont créatives, dans l’esprit du titre.' : 'Titre, ambiance et illustration nouveaux.') + ' Clic : changer de mode dans Paramètres">Mode : ' + (c.fidele ? 'fidèle à l’original' : 'créatif') + '</button>' +
      '<span class="opt-cases" title="Ce que l’optimisation a le droit de changer (choix gardé)">' + [['titre', 'Titre'], ['ambiance', 'Ambiance'], ['illustration', 'Illustration']].map(function (x) {
        var bloque = x[0] === 'titre' && c.fidele;
        return '<label' + (bloque ? ' title="Mode fidèle à l’original : le titre ne change jamais"' : '') + '><input type="checkbox" data-opt-case="' + x[0] + '"' + (c[x[0]] ? ' checked' : '') + (bloque ? ' disabled' : '') + '>' + x[1] + '</label>'; }).join('') + '</span>' + '</span>' +
      (carteOuverte ? '<button type="button" class="sb-b opt-b" data-a="optimiser" title="Même chose sur la carte affichée">Optimiser cette carte' + TMCost.indice('associations', 1, ['optimiser']) + '</button>' : '');
  }
  document.addEventListener('change', function (ev) {
    var k = ev.target && ev.target.getAttribute && ev.target.getAttribute('data-opt-case'); if (!k) return;
    var c = {}; try { c = JSON.parse(lsGet(LS_CASES) || 'null') || {}; } catch (e) { c = {}; }
    c[k] = ev.target.checked; lsSet(LS_CASES, JSON.stringify(c)); if (window.TMSeries) TMSeries.majBande();
  });
  function ajouter() {
    var fi = document.createElement('input'); fi.type = 'file'; fi.id = 'opt-fichier'; fi.multiple = true; fi.accept = 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp'; fi.style.display = 'none';
    fi.onchange = function () { var l = Array.prototype.slice.call(fi.files || []); fi.remove(); if (l.length) importer(l); };
    document.body.appendChild(fi); fi.click();
  }
  // f : un fichier, ou plusieurs (point 321). Plusieurs : la première carte s'ouvre et s'optimise dès qu'elle est lue (suivre()).
  // Point 560 : cible = série créée à partir de cartes existantes (« Créer / éditer une série ») : mêmes gestes, numéros repris des fichiers.
  function importer(f, cible) {
    var s = cible || TMSeries.serieVue(), l = [].concat(f);
    if (l.length > 1) return Promise.all([C().series(), C().enregistrer(true)]).then(function (r) {
      // Aucune carte affichée : la série choisie est celle de la prochaine carte.
      if (!s && Object.keys(aLayers).length < 2 && window.TMNum) s = C().ficheDeCode(r[0], TMNum.etat().compteurs.serie || '') || null;
      var o = { sansQuestion: true, optimiser: { parCarte: parCarte(), fond: fond() } }; if (s) { o.serie = s; if (cible) o.numeros = true; else o.aLaSuite = true; }
      return TMSeries.importerFichiers(l, o);
    });
    return Promise.resolve(C().enregistrer(true)).then(function () { return TMSeries.importerFichiers(l, s ? { serie: s, aLaSuite: !cible, sansQuestion: true } : { sansQuestion: true }); }).then(function () {
      var lot = TMSeries.lot(), it = lot && lot.items && lot.items[0];
      if (!it || !it.id || it.etat === 'erreur') return;
      return (courante() === it.id ? Promise.resolve() : TMSeries.construire(it.id)).then(function () { return demarrer(); });
    });
  }

  // ---------- Paramètres ----------
  function reglages() {
    var host = el('stab-optim'); if (!host || el('optim-section')) return;
    var m = document.createElement('div'); m.className = 'smod-section'; m.id = 'optim-mode';
    m.innerHTML = '<div class="smod-section-title">Mode</div>' + [['creatif', 'Créatif', 'le site propose un nouveau titre, un nouveau texte d’ambiance et une nouvelle illustration ; la première proposition se pose toute seule sur la carte.'],
      ['fidele', 'Fidèle à l’original', 'pour les cartes reprises d’un original. Le titre ne change jamais. Première proposition : l’image d’origine, presque identique mais plus belle (qualité normale, plus chère qu’un brouillon). Les suivantes sont créatives, dans l’esprit du titre. Le texte d’ambiance peut changer. Rien n’est posé sur la carte sans ton clic sur ▶.']].map(function (x) {
        return '<label class="smod-label opt-regl"><input type="radio" name="optim-mode" value="' + x[0] + '"> <span><b>' + x[1] + '</b> : ' + x[2] + '</span></label>'; }).join('') +
      '<div class="smod-label opt-regl">Le mode vaut pour toutes les cartes dont les propositions ne sont pas encore commencées, jusqu’à ce que tu le changes. Choisis-le avant d’ajouter tes cartes.</div>';
    host.appendChild(m);
    m.querySelectorAll('input').forEach(function (r) { r.onchange = function () { lsSet(LS_MODE, r.value === 'fidele' ? 'fidele' : null); if (window.TMSeries) TMSeries.majBande(); }; }); majMode();
    // Points 713 et 724 : ton imposé à tous les textes d'ambiance proposés (TMTon, js/outils.js) ; second menu seulement sous « Humour ».
    var t = document.createElement('div'); t.className = 'smod-section'; t.id = 'optim-ton';
    var menu = function (id, nom, l) { return '<select id="' + id + '" class="as-in opt-ton" aria-label="' + nom + '">' + l.map(function (x) { return '<option value="' + x[0] + '">' + x[1] + '</option>'; }).join('') + '</select>'; };
    t.innerHTML = '<div class="smod-section-title">Ton des textes d’ambiance</div>' + menu('optim-ton-choix', 'Ton des textes d’ambiance', TMTon.MENU) + menu('optim-ton-humour', 'Quel humour', TMTon.HUMOURS) +
      '<div class="smod-label opt-regl" id="optim-ton-dit"></div>' +
      '<div class="smod-label opt-regl">Vaut pour tous les textes d’ambiance proposés à partir de maintenant (cartes ajoutées, onglet Écriture, avis, générateur), jusqu’à ce que tu le changes. Les propositions déjà prêtes ne changent pas. Une consigne écrite sur une carte peut demander un autre ton.</div>';
    host.appendChild(t);
    ['optim-ton-choix', 'optim-ton-humour'].forEach(function (id) { el(id).onchange = function () { TMTon.choisir(this.value); majMode(); }; }); majMode();
    var d = document.createElement('div'); d.className = 'smod-section'; d.id = 'optim-section';
    d.innerHTML = '<div class="smod-section-title">Optimisation des cartes</div>' +
      '<div class="smod-row"><span class="smod-label">Propositions d’avance</span><select id="optim-avance" class="as-in">' + [[0, '0 : seulement la première (le moins cher)'], [1, '1 : la suivante se prépare pendant que tu regardes'], [4, 'Toutes d’emblée (le plus cher)']].map(function (x) { return '<option value="' + x[0] + '">' + x[1] + '</option>'; }).join('') + '</select></div>' +
      '<div class="smod-label">Chaque carte reçoit deux images en haute qualité : une scène d’action, puis une autre idée, avec un personnage seulement s’il y joue un rôle (après l’image d’origine en mode « Fidèle à l’original »). Les propositions que tu demandes ensuite sont des brouillons, bien moins chers : « Améliorer cette image » en fait une version finie. Valider la carte annule ce qui n’est pas commencé.</div>' +
      '<label class="smod-label opt-regl"><input type="checkbox" id="optim-fond"> Préparer aussi la carte suivante de la bande en arrière-plan (plus cher : ses propositions sont payées même si tu ne l’ouvres pas)</label>' +
      '<label class="smod-label opt-regl"><input type="checkbox" id="optim-suivante"> « Valider la carte » ouvre tout de suite la carte suivante de la bande (les cartes déjà validées sont sautées)</label>' +
      '<label class="smod-label opt-regl"><input type="checkbox" id="optim-sures"> Cartes sûres d’abord : celles qui ont une alerte ou une lecture à confirmer passent à la fin de la série</label>';   // point 501
    host.appendChild(d);
    el('optim-sures').checked = lsGet('tm_sures_dabord') === '1'; el('optim-sures').onchange = function () { lsSet('tm_sures_dabord', this.checked ? '1' : null); };
    el('optim-avance').value = String(avance());
    el('optim-avance').onchange = function () { lsSet(LS_AVANCE, this.value); var s = memoire[courante()]; if (s && s.actif && !s.validee) avancer(s); if (window.TMSeries) TMSeries.majBande(); };
    el('optim-fond').checked = fond();
    el('optim-fond').onchange = function () { lsSet(LS_FOND, this.checked ? '1' : null); };
    el('optim-suivante').checked = cocheSuivante();
    el('optim-suivante').onchange = function () { lsSet(LS_SUIVANTE, this.checked ? null : '0'); };
  }
  function majMode() { document.querySelectorAll('#optim-mode input').forEach(function (r) { r.checked = (r.value === 'fidele') === fidele(); });
    var tc = el('optim-ton-choix'), th = el('optim-ton-humour'); if (!tc || !th) return;   // aussi à l'ouverture de Paramètres (autre onglet du navigateur)
    var v = TMTon.lire(), c = TMTon.categorie(), h = c === 'humour'; tc.value = c; th.style.display = h ? '' : 'none'; if (h) th.value = v;
    var x = (h ? TMTon.HUMOURS : TMTon.MENU).filter(function (y) { return y[0] === (h ? v : c); })[0]; el('optim-ton-dit').textContent = x[1] + ' : ' + x[2]; }
  ['tm-affiner', 'tm-image-origine'].forEach(function (n) { document.addEventListener(n, function () { if (memoire[courante()]) rendre(); }); });
  function init() { panneau(); reglages(); setInterval(suivre, 700); setInterval(suivante, 1000); setTimeout(nettoyer, 8000); window.addEventListener('resize', ajuster); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.TMOptim = { fidele: fidele, majMode: majMode, montres: montres, valideVue: valideVue, estValidee: estValidee, lireIci: lireIci, etatFond: etatFond, enPreparation: function () { return _fond; }, demarrer: demarrer, imageRetouchee: imageRetouchee, ajouter: ajouter, importer: importer, bandeauHtml: bandeauHtml, validee: validee, pouces: pouces, vue: vue, visible: function () { return _vue; }, ajusterOriginal: ajuster,
    cocheSuivante: cocheSuivante, avance: avance, fiche: fiche, etat: function () { return memoire[courante()] || null; }, get consigne() { return auteur(); } };
})();
