// ============================================================
// Points 240 à 242, 249, 252 et 255 (22 décembre 2026) : ZONE RAPIDE, dans l'espace libre à droite de la carte.
// Le but : la souris bouge le moins possible et rien ne demande de faire défiler la page.
//  - Chaque bouton est à la hauteur de l'élément qu'il change : « 10 titres » au titre, les outils de l'illustration à la
//    hauteur de l'image (« 4 illustrations », Atelier, « Remplir les zones vides », Luminosité, Contraste, Vignettage, Alertes,
//    Zéro, image d'origine), « 10 textes d'ambiance » en bas.
//  - Les propositions (les mêmes que dans la colonne Écriture) s'affichent ici, toutes visibles ; un clic = sur la carte.
//  - Avis de Claude et de ChatGPT : une ligne chacun (« Validé par Claude » ou le changement demandé, avec « Appliquer » et
//    « Pourquoi ? ») ; un clic sur la ligne ouvre l'avis complet.
//  - Point 277 (23 décembre) : un texte de la carte est sélectionné : ses réglages rapides apparaissent sous les avis (taille du
//    titre, de l'ambiance et d'un texte libre, police d'un texte libre, centrer, aligner, mettre à jour le texte d'après les
//    icônes, ligne d'ambiance) ; ils partent avec la sélection. Plusieurs éléments sélectionnés : « Centrer » l'ensemble (289).
// Rien n'est écrit dans la carte ni dans le RAW par ce fichier : il se sert des outils existants. La zone disparaît quand la
// place manque (moins de 200 px) : tout reste dans la colonne de droite.
// ============================================================
(function () {
  'use strict';
  var E = window.TMErgo, LARGEUR_MIN = 200, DEUX_COL = 430, MARGE = 14;
  var z = null, ouvert = null, pourquoi = {}, choisi = {}, remplit = false, errRempl = '', alerteOn = false, sigs = {};
  var NOMS = { t: ['titres', 'autres titres'], f: ['textes d’ambiance', 'autres textes d’ambiance'], i: ['illustrations', 'autres illustrations'] };
  function el(id) { return document.getElementById(id); }
  function R() { return window.TMAssist && TMAssist.rapide; }
  function q(s) { return z.querySelector(s); }
  function titreBouton(k, encore) { return (k === 'i' ? 4 : TMAssist.NB_PROPS) + ' ' + NOMS[k][encore ? 1 : 0]; }
  function art() { try { return E.artLayer(); } catch (e) { return null; } }

  // ---------- Construction (une fois) ----------
  function bati() {
    z = document.createElement('div'); z.id = 'zone-rapide'; z.className = 'cache';
    function reg(k, nom, min, aide) { return '<label class="zr-reg" title="' + aide + '"><span>' + nom + '</span><input type="range" min="' + min + '" max="100" step="1" value="0" data-reg="' + k + '"><b data-val="' + k + '">0</b></label>'; }
    z.innerHTML =
      '<div class="zr-bloc" data-z="titre"><button type="button" class="as-btn" data-zr="t"></button>' +
        '<div class="zr-idee"><input class="as-in" id="zr-idee" placeholder="Ton idée (facultatif)" title="Elle sert aux titres, aux textes d’ambiance et aux illustrations">' +
        ((window.SpeechRecognition || window.webkitSpeechRecognition) ? '<button type="button" class="as-mic" id="zr-mic" title="Dicter ton idée : clic pour parler, reclic pour arrêter">🎤</button>' : '') + '</div></div>' +
      '<div class="zr-bloc" data-z="avis"><div class="zr-avis" id="zr-avis"></div></div>' +
      '<div class="zr-bloc" data-z="image"><button type="button" class="as-btn" data-zr="i"></button>' +
        '<div class="zr-affiner cache"></div><div class="zr-style cache"></div>' +
        '<button type="button" class="as-btn alt" data-zr="modif" title="Dis ce que tu veux changer sur l’image de la carte, ou choisis un autre style, sans quitter cet écran"></button>' +
        '<div class="zr-duo"><button type="button" class="as-btn alt" data-zr="atelier" title="Grande fenêtre : retouches précises, styles, historique">Atelier d’images</button></div>' +
        '<button type="button" class="as-btn alt" data-zr="remplir"></button>' +
        '<button type="button" class="as-btn alt" data-zr="origine" title="Remet sur la carte l’illustration qu’elle avait avant d’être remplacée">Remettre l’image d’origine</button>' +
        '<div class="zr-regs">' + reg('l', 'Luminosité', -100, 'Luminosité de l’illustration (0 = image d’origine)') + reg('c', 'Contraste', -100, 'Contraste de l’illustration (0 = image d’origine)') + reg('s', 'Saturation', -100, 'Force des couleurs de l’illustration (−100 = noir et blanc, 0 = image d’origine, +100 = très vives)') + reg('v', 'Vignettage', 0, 'Bords assombris, centre clair (0 = rien)') +
        '<div class="zr-duo"><button type="button" class="as-btn alt as-compact" data-zr="alertes" title="Zébrures rouges = blancs cramés, bleues = noirs bouchés. Seulement à l’écran, jamais sur l’image exportée">Alertes</button>' +
        '<button type="button" class="as-btn alt as-compact zr-auto" data-zr="auto" title="Mesure l’image visible sur la carte et règle Luminosité et Contraste en douceur (sans IA). La saturation et le vignettage ne changent pas. « Zéro » annule.">Réglage auto</button>' +
        '<button type="button" class="as-btn alt as-compact" data-zr="zero" title="Luminosité, contraste, saturation et vignettage remis à 0">Zéro</button></div><div class="zr-alv" id="zr-alv"></div></div></div>' +
      '<div class="zr-bloc" data-z="ambiance"><button type="button" class="as-btn" data-zr="f"></button></div>' +
      '<div class="zr-bloc cache" data-z="texte"></div>' +
      '<div class="zr-props cache" id="zr-props"></div>' + modifHtml();
    document.body.appendChild(z);
    // La zone n'est pas la carte : ni sélection perdue, ni glisser, ni touche de l'éditeur.
    ['mousedown', 'pointerdown', 'click', 'keydown', 'wheel'].forEach(function (n) { z.addEventListener(n, function (ev) { if (!(n === 'click' && ev.target.closest('.sy-app'))) ev.stopPropagation(); }, n === 'wheel' ? { passive: true } : false); });
    z.addEventListener('click', clic);
    z.addEventListener('change', function (ev) { if (ev.target.hasAttribute('data-zr-police-titre')) { var tt = texteChoisi(); if (tt) TMPolices.choix(ev.target.value, tt.l); sigs = {}; maj(); return; }   // point 502
      if (ev.target.hasAttribute('data-zr-police')) { reglerTexte('police', ev.target.value); sigs = {}; maj(); } });   // point 295
    z.querySelectorAll('[data-reg]').forEach(function (e) { e.oninput = function () { regler(e.getAttribute('data-reg'), Number(e.value) || 0); }; e.onchange = function () { saveToHistory(); }; });
    var i = el('zr-idee'); i.oninput = function () { R().idee(i.value); };
    brancherModif();
    var m = el('zr-mic'); if (m) m.onclick = function () { TMAssist.dicter(m, function (t) { i.value = (i.value ? i.value + ' ' : '') + t; R().idee(i.value); }); };
  }

  // ---------- Clics ----------
  function clic(ev) {
    // (« Appliquer » d'un avis, classe sy-app : c'est js/avis-synthese.js qui écoute la page entière.)
    var b = ev.target.closest('[data-zr]'); if (!b || b.disabled) return;
    var a = b.getAttribute('data-zr'), k = b.getAttribute('data-k');
    if (a === 't' || a === 'f' || a === 'i') {
      // Des propositions existent déjà : le premier clic les montre, « 10 autres… » (dans la liste) en demande de nouvelles.
      ouvert = a; if (!R().liste(a).length && !R().occupe(a)) R().demander(a);
    } else if (a === 'encore') R().demander(ouvert);
    else if (a === 'regen') R().regenerer(ouvert, R().consigne(ouvert));   // point 297
    else if (a === 'revoir') R().revoir(ouvert);
    else if (a === 'fermer') ouvert = null;
    else if (a === 'poser') {
      var i = Number(b.getAttribute('data-i')), x = R().liste(ouvert)[i]; if (!x) return;
      if (R().poser(ouvert, i)) choisi[ouvert] = x;   // point 764 : la liste reste ouverte (✕ ou changement de carte la ferment), la proposition choisie reste entourée
    } else if (a === 'modif') ouvert = ouvert === 'm' ? null : 'm';
    else if (a === 'modif-go') modifier();
    else if (a === 'modif-mode') M.zero = b.getAttribute('data-v') === '1';
    else if (a === 'modif-style') { choisirStyle(b.getAttribute('data-v')); }
    else if (a === 'affiner') affiner(b.getAttribute('data-q'));
    // Point 763 : sous chaque brouillon de la liste « Illustrations » : « Améliorer » (payant, clic explicite), puis « Revenir au brouillon ».
    else if (a === 'aff-prop') { var ia = Number(b.getAttribute('data-i')), xa = R().liste('i')[ia], sel = choisi.i === xa; R().affiner(ia, b.getAttribute('data-q')).then(function (ok) { if (ok && sel) choisi.i = R().liste('i')[ia]; sigs = {}; maj(); }); }
    else if (a === 'ech-prop') { var ie = Number(b.getAttribute('data-i')), xe = R().liste('i')[ie], se = choisi.i === xe; if (R().echanger(ie) && se) choisi.i = R().liste('i')[ie]; }
    else if (a === 'modif-essai' || a === 'brouillon') { var x2 = lesEssais()[Number(b.getAttribute('data-i'))]; if (x2) poserEssai(x2); }
    else if (a === 'atelier') TMAtelier.open(null);
    else if (a === 'remplir') remplir();
    else if (a === 'origine') TMOrigine.remettre();
    else if (a === 'alertes') { alerteOn = !alerteOn; sigs.al = ''; }
    else if (a === 'auto') reglageAuto();   // point 307
    else if (a === 'zero') { var l = art(); if (l) { delete l._lum; drawProject(); saveToHistory(); } }
    else if (a === 'avis') TMAvisDemande.lancer();
    else if (a === 'voir') { if (k === 'gpt') TMAvisGPT.revoir(); else TMBalance.revoir(); }
    else if (a === 'pourquoi') pourquoi[k] = !pourquoi[k];
    else if (a.indexOf('tx-') === 0) reglerTexte(a.slice(3));
    sigs = {}; maj();
  }
  function remplir() {
    if (remplit) return;
    remplit = true; errRempl = ''; maj();
    TMAtelier.remplirCarte().catch(function (e) { return (e && e.message) || String(e); }).then(function (m) { remplit = false; errRempl = m || ''; if (m) E.toast(m); sigs = {}; maj(); });
  }

  // ---------- Réglages rapides du texte sélectionné (277) ----------
  var AMBIANCE_H = 28, NOMS_TEXTE = { titre: 'Titre', ambiance: 'Texte d’ambiance', effet: 'Texte d’effet', description: 'Description', libre: 'Zone de texte', prod: 'Boîte de production', ligne: 'Ligne d’ambiance', cost: 'Prix', req: 'Prérequis', fanmade: 'FAN MADE' };
  var TITRE_MAX = 70;
  var ALIGNER = { left: 'Aligné à gauche', center: 'Centré', right: 'Aligné à droite' };
  // { id, l, genre } du texte sélectionné, ou null (rien à régler ici). Plusieurs éléments sélectionnés
  // (point 289) : { genre: 'groupe', liste }.
  function texteChoisi() {
    if (groupActive() && groupMembers().length > 1) { var gm = groupMembers(); return { genre: 'groupe', liste: groupSelection.filter(function (i) { return gm.indexOf(aLayers[i]) >= 0; }) }; }
    var id = typeof selectedLayerId !== 'undefined' ? selectedLayerId : null, l = id && aLayers[id]; if (!l) return null;
    // Point 305 : une boîte de production (ou une icône posée dedans) : taille et marges de la boîte.
    var bx = l.type === 'production' ? l : l.type === 'block' ? boxOf(l) : null; if (bx) return { id: id, l: bx, genre: 'prod' };
    if (l.type === 'line') return vertical() && roles().line === id && roles().flavor ? { id: id, l: l, genre: 'ligne' } : null;   // point 607
    if (l.type !== 'text') return null;
    if (E.isTitle(l)) return { id: id, l: l, genre: 'titre' };
    var g = l.role || guessRole(l);
    if (!E.textHasHandles(l)) return { id: id, l: l, genre: g };   // point 737 : prix, prérequis, FAN MADE : la police seulement
    return { id: id, l: l, genre: g === 'flavor' ? 'ambiance' : g === 'effect' || g === 'effect2' ? 'effet' : g === 'description' ? 'description' : 'libre' };
  }
  // Tailles : r = réglée, v = celle qu'on voit (un texte trop long est réduit pour tenir), d = par défaut.
  function tailles(t) {
    if (t.genre === 'titre') return { r: Number(t.l.height), v: Number(E.titreVue(t.l).height), d: E.titreDefaut(t.l) };
    var h = Number(t.l.height) || AMBIANCE_H;
    if (tailleMain(t)) return { r: E.tailleVoulue(t.l), v: h, d: AMBIANCE_H };   // point 812
    return { r: vertical() ? h : Number(t.l._hzH0) || h, v: h, d: AMBIANCE_H };
  }
  // Point 812 : description et texte d'effet d'une carte projet : la taille se choisit ici aussi, et elle est gardée (`_tailleMain`).
  function tailleMain(t) { return (t.genre === 'effet' || t.genre === 'description') && vertical() && !E.texteRegleOn(t.l); }
  function poserTaille(t, h) {
    if (t.genre === 'libre') {   // point 293 : le haut du texte ne bouge pas, son cadre s'allonge s'il le faut
      var f = E.frameRect(t.l, true); t.l.height = Math.max(8, Math.min(200, Math.round(h)));
      var y = E.textBounds(t.l); t.l.y = Math.round(Number(t.l.y) + f.y - y.y); y = E.textBounds(t.l);
      if (t.l._frame) t.l._frame = { h: Math.max(f.h, Math.ceil(y.h)), ty: f.y - t.l.y };
      return;
    }
    h = Math.max(t.genre === 'titre' ? 20 : 18, Math.min(t.genre === 'titre' ? 90 : 48, Math.round(h)));
    if (tailleMain(t)) { E.poserTailleMain(t.id, h); return; }
    t.l.height = h;
    if (t.genre === 'ambiance') { if (vertical()) E.layoutFlavor(); else { t.l._hzH0 = h; E.hzLayoutAll(); } }
  }
  function reglerTexte(a, v) {
    var t = texteChoisi(); if (!t) return;
    if (t.genre === 'prod') { var pr = /^pm-(taille|h|b|c)-(plus|moins)$/.exec(a); if (pr) E.prodRegler(t.l, pr[1], pr[2] === 'plus' ? 1 : -1); else if (a === 'pm-defaut') E.prodRegler(t.l, 'defaut'); else if (a === 'pm-al-g' || a === 'pm-al-c') E.prodAligner(t.l, a === 'pm-al-c' ? 'c' : 'g'); champs(t.id); return; }
    // Point 607 : position de la ligne d'ambiance, évitement des icônes et des bords de carte, sans ouvrir la colonne des calques.
    var li = /^li-(haut|bas)$/.exec(a), ev = /^ev-(icones|bords)-(plus|moins)$/.exec(a);
    if (li) { var ln = L(roles().line); if (ln) ln.y = Number(ln.y) + (li[1] === 'haut' ? -1 : 1); }
    else if (ev) E.reglerEvitement(t.id, ev[1] === 'bords', ev[2] === 'plus' ? 1 : -1);
    else if (a === 'li-auto') { if (!E.ambianceAutoPoser()) { E.toast('Le texte d’ambiance est vide : la ligne n’a pas bougé.'); return; } }
    if (li || ev || a === 'li-auto') { champs(t.id); drawProject(); saveToHistory(); return; }
    if (t.genre === 'groupe') { if (a === 'centrer') E.centrerGroupe(t.liste); drawProject(); saveToHistory(); return; }
    var n = tailles(t);
    // Un texte réduit pour tenir : « − » part de la taille qu'on voit, sinon le bouton semblerait ne rien faire.
    if (t.genre === 'titre' && (a === 'plus' || a === 'moins')) forcerTitre(t.l, n, a === 'plus' ? 1 : -1);
    else if (a === 'moins') poserTaille(t, (n.v < n.r - 0.05 ? Math.ceil(n.v) : n.r) - 1);
    else if (a === 'plus') poserTaille(t, n.r + 1);
    else if (a === 'defaut') { delete t.l._tailleForcee; poserTaille(t, n.d); }
    else if (a === 'centrer') { if (t.genre === 'titre') E.centrerTitre(t.id); else E.centrerCadre(t.id); }
    else if (ALIGNER[a]) { E.setAlign(t.id, a); var m = el('inputjustify'); if (m) m.value = a; }
    else if (a === 'ligne') E.adapterLigneAmbiance();
    else if (a === 'regle') { E.texteRegle(t.id, !E.texteRegleOn(t.l)); var pf = el('inputfont'); if (pf) pf.value = t.l.font; }
    else if (a === 'police') choisirPolice(t.l, v);
    else if (a === 'maj' && !E.majTexte(t.id)) { E.toast('Aucune icône de la carte ne donne de phrase pour ce texte : il n’a pas changé.'); return; }
    var d = el('inputdata'); if (a === 'maj' && d) d.value = t.l.data;
    champs(t.id);
    drawProject(); saveToHistory();
  }
  function champs(id) { var l = aLayers[id]; if (l) ['x', 'y', 'width', 'height'].forEach(function (k) { var i = el('input' + k); if (i && l[k] !== undefined) i.value = Math.round(l[k] * 10) / 10; }); }
  // Point 302 : chaque clic change la taille du titre d'1 px, même s'il dépasse du bandeau (taille forcée, gardée dans la carte).
  // Le départ est la taille qu'on voit. Un titre forcé qui tient de nouveau redevient automatique.
  function forcerTitre(l, n, d) {
    var h = n.v < n.r - 0.05 ? (d > 0 ? Math.floor(n.v) : Math.ceil(n.v)) + d : Math.round(n.r) + d;
    l.height = Math.max(20, Math.min(Math.max(TITRE_MAX, n.r), h));
    if (d > 0 || l._tailleForcee) { if (E.titreDepasse(l)) l._tailleForcee = true; else delete l._tailleForcee; }
  }
  // Point 306 : alignements en petites icônes (lignes longues et courtes, comme dans Word).
  function icoAlign(k) {
    return '<svg viewBox="0 0 20 16" width="20" height="16" aria-hidden="true">' + [18, 11, 18, 11].map(function (w, i) { return '<rect x="' + (k === 'left' ? 1 : k === 'right' ? 19 - w : 10 - w / 2) + '" y="' + (1 + i * 4) + '" width="' + w + '" height="2" fill="currentColor"/>'; }).join('') + '</svg>';
  }
  function px(v) { return String(Math.round(v * 10) / 10).replace('.', ','); }
  function barreTexte(t) {
    var b = q('[data-z="texte"]'); b.classList.toggle('cache', !t); if (!t) { ecrire(b, ''); return; }
    function bt(a, nom, titre, off, on, dit) { return '<button type="button" class="as-btn alt as-compact' + (on ? ' on' : '') + '" data-zr="tx-' + a + '" title="' + titre + '"' + (dit ? ' aria-label="' + dit + '" aria-pressed="' + !!on + '"' : '') + (off ? ' disabled' : '') + '>' + nom + '</button>'; }
    var libre = t.genre === 'libre', g = t.genre, h = '<b class="zr-tx-nom">' + (g === 'groupe' ? t.liste.length + ' éléments sélectionnés' : NOMS_TEXTE[g]) + '</b>';
    if (g === 'prod') {   // point 305
      var r = E.prodReglages(t.l);
      if (r.fixe) { ecrire(b, h + '<div class="zr-alv">Taille et marges automatiques ' + (t.l._inVP ? 'dans la pastille des points de victoire.' : 'dans le prérequis.') + '</div>'); return; }
      h += [['taille', 'Taille', r.taille, 'Hauteur d’une ressource dans la boîte'], ['h', 'Marge du haut', r.h, 'Vide entre le haut de la boîte et l’icône la plus proche'], ['b', 'Marge du bas', r.b, 'Vide entre le bas de la boîte et l’icône la plus proche'], ['c', 'Marges des côtés', r.c, 'Vide à gauche et à droite des icônes']].map(function (x) {
        var tl = x[0] === 'taille', non = r.vide || (tl && r.rangee), aide = r.vide ? 'Pose d’abord une icône dans la boîte' : non ? 'Dans une action ou un effet, la boîte a la taille de sa rangée' : '';
        return '<div class="zr-tx-taille zr-pm"><em title="' + x[3] + '">' + x[1] + '</em>' + bt('pm-' + x[0] + '-moins', '−', aide || (tl ? 'Plus petite' : 'Rapprocher les icônes du bord'), non || x[2] <= (tl ? 30 : 0), false, x[1] + ' : moins') +
          '<span>' + x[2] + ' px</span>' + bt('pm-' + x[0] + '-plus', '+', aide || (tl ? 'Plus grande' : 'Éloigner les icônes du bord'), non || x[2] >= (tl ? 120 : 60), false, x[1] + ' : plus') + '</div>';
      }).join('') + bt('pm-defaut', 'Par défaut', 'Taille normale et marges automatiques', r.defaut);
      // Point 788 : lignes de la boîte à gauche (d'office) ou centrées, mêmes petites icônes que pour un texte.
      var al = E.prodAlign(t.l);
      h += '<div class="zr-tx-align">' + bt('pm-al-g', icoAlign('left'), 'À gauche : les lignes de la boîte commencent au même endroit', r.vide, al === 'g', 'À gauche') +
        bt('pm-al-c', icoAlign('center'), 'Centré : chaque ligne au milieu de la boîte, avec son signe', r.vide, al === 'c', 'Centré') + '</div>';
      ecrire(b, h); return;
    }
    // Réglages à pas fixe : nom, −, valeur, +.
    function pas(nom, aide, v, moins, plus) { return '<div class="zr-tx-taille zr-pm"><em title="' + aide + '">' + nom + '</em>' + bt(moins[0], moins[1], moins[2], moins[3], false, nom + ' : ' + moins[2]) + '<span>' + v + ' px</span>' + bt(plus[0], plus[1], plus[2], plus[3], false, nom + ' : ' + plus[2]) + '</div>'; }
    function ligne() {
      var ro = roles(), ln = ro.line && L(ro.line), fl = ro.flavor && L(ro.flavor), auto = bt('li-auto', 'Auto : ligne et texte bien placés', 'Place la ligne et le texte d’ambiance comme sur une nouvelle carte, selon le nombre de lignes et le rond des points de victoire');
      if (!ln || !fl) return auto;
      return pas('Ligne d’ambiance', 'Distance entre la ligne et le bas de la première ligne du texte', Math.round(Number(fl.y) - Number(ln.y)), ['li-haut', '▲', 'Monter la ligne de 1 px'], ['li-bas', '▼', 'Descendre la ligne de 1 px']) + auto;
    }
    if (g === 'ligne') { ecrire(b, h + ligne()); return; }
    if (g === 'groupe') { ecrire(b, h + bt('centrer', 'Centrer', 'L’ensemble au milieu de la carte. Chaque élément garde sa place dans le groupe, et sa hauteur')); return; }
    if ((g === 'description' || g === 'effet') && vertical()) h += bt('regle', 'Texte de règle', 'Gros, gras, en majuscules, sans parenthèses et centré, comme sur les cartes officielles sans icône. Un nouveau clic remet ' + (g === 'effet' ? 'le texte d’effet normal' : 'la description normale'), false, E.texteRegleOn(t.l), 'Texte de règle');   // points 794 et 809
    if (g === 'effet' || g === 'description') h += bt('maj', 'Mettre à jour le texte', 'Réécrit seulement ce texte d’après les icônes actuelles. Rien d’autre ne change');
    if (g === 'titre' || g === 'ambiance' || libre || tailleMain(t)) {
      var n = tailles(t), reduit = n.v < n.r - 0.05, force = g === 'titre' && !!t.l._tailleForcee, bute = g === 'titre' ? n.v >= TITRE_MAX : reduit;
      h += '<div class="zr-tx-taille">' + bt('moins', '−', 'Plus petit') + '<span title="' + (force ? 'Taille forcée : le titre dépasse du bandeau' : reduit ? 'Réglé à ' + px(n.r) + ' px, réduit pour tenir sur la carte' : 'Taille du texte') + '">' + px(n.v) + ' px' + (force ? '<small>forcée (dépasse)</small>' : reduit ? '<small>réduit pour tenir</small>' : '') + '</span>' +
        bt('plus', '+', g === 'titre' ? (bute ? 'Taille maximale : ' + TITRE_MAX + ' px' : reduit ? 'Agrandir quand même : le titre dépassera du bandeau' : 'Plus grand') : reduit ? 'Le texte touche déjà les bords : raccourcis-le pour l’agrandir' : 'Plus grand', bute) + '</div>' + bt('defaut', 'Taille par défaut (' + n.d + ')', g === 'titre' ? 'Remet le titre à sa taille normale, réduite toute seule s’il dépasse du bandeau' : 'Remet le texte à sa taille normale', n.r === n.d && !force);
    }
    if (g !== 'titre') h += '<label class="zr-tx-police"><span>Police</span><select class="as-in" data-zr-police>' + E.policesTexte(t.l) + '</select></label>';   // point 737
    if (/^(cost|req|fanmade)$/.test(g)) { ecrire(b, h); return; }
    if (g === 'titre') h += '<label class="zr-tx-police"><span>Police du titre</span><select class="as-in" data-zr-police-titre>' + TMPolices.options(t.l.font) + '</select></label>';
    if (g === 'titre') h += bt('centrer', 'Centrer le titre', 'Remet le titre au milieu de la carte. Sa taille et sa hauteur ne changent pas');
    else {
      h += bt('centrer', 'Centrer', 'Glisse le cadre du texte au milieu de la carte. Sa taille, ses lignes et son alignement ne changent pas') +
        '<div class="zr-tx-align">' + Object.keys(ALIGNER).map(function (k) { return bt(k, icoAlign(k), ALIGNER[k] + ' : les lignes du texte dans leur cadre, qui ne bouge pas', false, (t.l.justify || 'left') === k, ALIGNER[k]); }).join('') + '</div>';
    }
    if (g === 'effet' || g === 'description') h += ['icones', 'bords'].map(function (k) {
      var e = E.evitement(t.id, k === 'bords');
      return pas(k === 'bords' ? 'Évitement des bords de carte' : 'Évitement des icônes', k === 'bords' ? 'Marge gardée le long des bords gauche et droit' : 'Marge gardée autour des icônes et du rond des points de victoire', e.v,
        ['ev-' + k + '-moins', '−', 'Le texte s’approche', e.v <= e.min], ['ev-' + k + '-plus', '+', 'Le texte s’éloigne', e.v >= e.max]);
    }).join('');
    if (g === 'ambiance' && vertical()) h += ligne() + bt('ligne', 'Adapter la ligne d’ambiance', 'Remet la petite ligne à sa place, juste au-dessus du texte d’ambiance');
    ecrire(b, h);
  }

  // ---------- Modifier l'illustration (260) ----------
  // M : ce qui est tapé ou choisi. essais : par carte, les 8 dernières images essayées (celle d'avant comprise), le temps de la
  // session ; un clic remet l'image avec son cadrage et sa lumière.
  // Point 537 : jusqu'à STYLES_MAX styles choisis ensemble, une image par style.
  var STYLES_MAX = 4, ESSAIS_MAX = 8;
  var M = { styles: [], zero: false, enCours: null, affine: false, err: '' }, essais = {};
  function carteId() { return (window.TMCartes && TMCartes.courante()) || 'sans-fiche'; }
  function lesEssais() { return essais[carteId()] || []; }
  function modifHtml() {
    return '<div class="zr-props cache" id="zr-modif"><div class="zr-tete"><b>Modifier l’illustration</b><button type="button" class="as-btn alt" data-zr="fermer" title="Fermer (rien n’est perdu)">✕</button></div>' +
      '<div class="zr-idee"><textarea class="as-in" id="zr-modif-txt" rows="3" placeholder="Dis ce que tu veux changer"></textarea><button type="button" class="as-mic" id="zr-modif-mic" title="Dicter : clic pour parler, reclic pour arrêter">🎤</button></div>' +
      '<div class="zr-duo"><button type="button" class="as-btn alt as-compact" data-zr="modif-mode" data-v="0" title="L’image de la carte est gardée, seul ce que tu demandes change">Corriger l’image</button>' +
      '<button type="button" class="as-btn alt as-compact" data-zr="modif-mode" data-v="1" title="Nouvelle image, dessinée seulement d’après ta description">Repartir de zéro</button></div>' +
      '<button type="button" class="as-btn" data-zr="modif-go"></button><div id="zr-modif-etat"></div>' +
      '<div class="zr-essais" id="zr-essais"></div><div class="zr-alv">Styles (facultatif, plusieurs possibles) : <b id="zr-modif-sty"></b></div><div class="zr-styles" id="zr-styles"></div></div>';
  }
  function brancherModif() {
    var t = el('zr-modif-txt'), m = el('zr-modif-mic');
    t.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); modifier(); } });
    if (window.SpeechRecognition || window.webkitSpeechRecognition) m.onclick = function () { TMAssist.dicter(m, function (x) { t.value = (t.value ? t.value + ' ' : '') + x; }); }; else m.remove();
  }
  function choisirStyle(id) {
    var i = M.styles.indexOf(id);
    if (i >= 0) M.styles.splice(i, 1); else if (M.styles.length < STYLES_MAX) M.styles.push(id); else E.toast(STYLES_MAX + ' styles au plus à la fois : retire d’abord un style choisi.');
  }
  // Point 538 : nom du style de l'illustration posée. Inconnu (image importée) : Claude le donne une fois, à l'ouverture de « Modifier
  // l'illustration » ; il est gardé avec l'image (champ facultatif _artStyle).
  var nomme = {};
  function nomStyle(l) { return (l && l._artStyle) || ''; }
  // Une image déposée est gardée en canvas, sans adresse : une copie réduite en tient lieu.
  function adresse(l) {
    var im = l && typeof userImageList !== 'undefined' ? userImageList[l.iNum] : null; if (!im) return '';
    if (im.src) return im.src;
    if (!im._petite) { try { im._petite = TMFinitions.reduite(im, 512); } catch (e) { console.warn('[TM] image à nommer :', e); return ''; } }
    return im._petite;
  }
  function chercherNom(l) {
    var k = l && !l._artStyle ? adresse(l) : '';
    if (!k || nomme[k] || !lsGet(TMImport.shared.lsKey)) return;
    nomme[k] = 'encours';
    TMFinitions.nommer(k).then(function (n) { nomme[k] = 'fait'; if (n && !l._artStyle) l._artStyle = n; }, function () { nomme[k] = 'fait'; }).then(function () { sigs = {}; maj(); });
  }
  function enRecherche(l) { return !!l && !l._artStyle && nomme[adresse(l)] === 'encours'; }
  function retenir(it) {
    var id = carteId(), l = essais[id] || (essais[id] = []);
    if (it && !l.some(function (x) { return x.url === it.url; })) l.push(it);
    while (l.length > ESSAIS_MAX) l.shift();
  }
  function poserEssai(it) {
    lesEssais().forEach(TMAtelier.noterCadrage);
    TMAssist.img.useImage(it, { proposition: !it.cad });
    if (window.TMOptim) TMOptim.imageRetouchee(it);
  }
  function modifier() {
    var t = el('zr-modif-txt'), txt = t.value.trim(), id = carteId();
    if (M.enCours) return;
    M.err = !txt && !M.styles.length ? 'Dis d’abord ce que tu veux changer, ou choisis un style.' : '';
    if (M.err) { sigs = {}; maj(); return; }
    M.enCours = id; var zero0 = M.zero || !art();
    TMAtelier.retoucherCarte({ texte: txt, styles: M.styles.slice(), zero: M.zero }).then(function (r) {
      if (carteId() !== id) { essais[id] = (essais[id] || []).concat(r.avant || [], r.toutes).filter(function (x, i, l) { return l.indexOf(x) === i; }).slice(-ESSAIS_MAX); E.toast('L’image modifiée est prête : elle t’attend dans « Modifier l’illustration » de l’autre carte.'); return; }
      retenir(r.avant); r.toutes.forEach(retenir); poserEssai(r.apres); M.err = r.manque;
      // Point 777 : une correction écrite ou dictée (pas une nouvelle image, pas un simple changement de style) est notée ; elle sera « gardée » si la carte est validée avec cette image.
      if (txt && !zero0 && r.avant && window.TMCorrections) r.toutes.forEach(function (it) { if (!it.id) it.id = idSuite('i'); TMCorrections.noter(id, txt, it.id, r.avant.id || ''); });
      if (r.toutes.length > 1) E.toast(r.toutes.length + ' images prêtes, une par style : la première est sur la carte, clique sur les autres pour les comparer.');
      if (t.value.trim() === txt) t.value = '';
    }).catch(function (e) { M.err = (e && e.message) || String(e); }).then(function () { M.enCours = null; sigs = {}; maj(); });
    maj();
  }
  // Point 491 : l'illustration de la carte est un brouillon : sa version finie prend sa place (nouvelle image, cadrée et éclairée automatiquement, point 601). Le brouillon reste
  // dans « Dernières images essayées », et « Revenir au brouillon » le remet d'un clic.
  var affErr = '';
  function affiner(qualite) {
    var id = carteId(); if (M.enCours || !art()) return;
    M.enCours = id; M.affine = true; affErr = '';
    TMAtelier.affinerCarte(qualite).then(function (r) {
      r.apres.de = r.avant.url; delete r.apres.cad;   // jamais cadrée à la main : l'Atelier lui avait donné un cadrage neutre
      if (carteId() !== id) { essais[id] = (essais[id] || []).concat(r.avant, r.apres).filter(function (x, i, l) { return l.indexOf(x) === i; }).slice(-ESSAIS_MAX); E.toast('La version finie est prête : elle t’attend dans « Modifier l’illustration » de l’autre carte.'); return; }
      retenir(r.avant); retenir(r.apres); poserEssai(r.apres);
    }).catch(function (e) { affErr = (e && e.message) || String(e); }).then(function () { M.enCours = null; M.affine = false; sigs = {}; maj(); document.dispatchEvent(new CustomEvent('tm-affiner')); });
    maj(); document.dispatchEvent(new CustomEvent('tm-affiner'));
  }
  // Ce bloc se voit ici, ou dans le panneau « Optimisation de la carte » quand il est ouvert (js/optimiser-carte.js) : l'écran avant / après ne
  // laisse pas toujours de place à droite de la carte.
  // Point 782 : le brouillon et sa version finie côte à côte ; celle qui est affichée est entourée, un clic sur l'autre la met à sa place.
  function paire(b, f, montre, attr) {
    function mini(x, nom, on, aide) { return '<button type="button" class="zr-essai zr-mini' + (on ? ' on' : '') + '" aria-pressed="' + on + '" ' + (on ? 'data-zr="rien"' : attr) + ' title="' + aide + '"><img src="' + x.url + '" alt=""><span>' + nom + '</span></button>'; }
    return '<div class="zr-paire">' + mini(b, 'Brouillon', montre === 'b', montre === 'b' ? 'Le brouillon : c’est l’image affichée' : 'Revenir au brouillon ; la version finie n’est pas perdue') + mini(f, 'Version finie', montre === 'f', montre === 'f' ? 'La version finie : c’est l’image affichée' : 'Remettre la version finie déjà dessinée, sans rien payer') + '</div>';
  }
  function affinerBloc() {
    var l = art(), h = '', es = lesEssais();
    if (M.affine && M.enCours === carteId()) h = '<div class="zr-alv"><span class="as-spin"></span>Version finie en cours (20 secondes)…</div>';
    else if (l && l._brouillon) {
      var moi = es.filter(function (y) { return y.id === l._atlId; })[0], jf = moi ? es.map(function (y) { return y.de || ''; }).lastIndexOf(moi.url) : -1;
      h = (jf >= 0 ? paire(moi, es[jf], 'b', 'data-zr="modif-essai" data-i="' + jf + '"') : '') +
        '<div class="zr-alv"><span class="tm-brouillon">Brouillon</span> Elle te plaît ?</div>' + '<div class="zr-aff-b">' + TMAtelier.affinerHtml('data-zr="affiner" data-q', 'as-btn', !!M.enCours) + '</div>' + (affErr ? '<div class="zr-err">' + esc(affErr) + '</div>' : '');
    } else if (l) {
      var x = es.filter(function (y) { return y.id === l._atlId; })[0], i = x && x.de ? es.map(function (y) { return y.url; }).indexOf(x.de) : -1;
      if (i >= 0) h = paire(es[i], x, 'f', 'data-zr="brouillon" data-i="' + i + '"');
    }
    return h;
  }
  function panneauModif() {
    var p = el('zr-modif'), l = art(), A = TMAssist.img, zero = M.zero || !l; p.classList.toggle('cache', ouvert !== 'm'); if (ouvert !== 'm') return;
    p.querySelectorAll('[data-zr="modif-mode"]').forEach(function (b) { var z1 = b.getAttribute('data-v') === '1'; b.classList.toggle('on', z1 === zero); b.disabled = !z1 && !l; });
    var t = el('zr-modif-txt'), ph = zero ? 'Décris l’image que tu veux' : 'Dis ce que tu veux changer : « ajoute un rover au loin »'; if (t.placeholder !== ph) t.placeholder = ph;
    var g = q('[data-zr="modif-go"]'); g.disabled = !!M.enCours; g.classList.toggle('tm-paye', !M.enCours);
    var ns = M.styles.length || 1; chercherNom(l);
    ecrire(g, M.enCours ? '<span class="as-spin"></span>Image en cours (20 secondes)…' : (ns > 1 ? (zero ? 'Dessiner ' + ns + ' images, une par style' : 'Modifier l’image dans ' + ns + ' styles') : zero ? 'Dessiner la nouvelle image' : 'Modifier l’image') + A.coutImg(ns, false, !zero && !l._brouillon && l._artPrompt ? 'medium' : 'low'));
    ecrire(el('zr-modif-etat'), M.err ? '<div class="zr-err">' + esc(M.err) + '</div>' : '');
    ecrire(el('zr-modif-sty'), M.styles.length ? M.styles.map(function (x) { return esc(A.styleName(x)); }).join(', ') : zero ? 'libre' : 'celui de l’image' + (nomStyle(l) ? ' (' + esc(nomStyle(l)) + ')' : enRecherche(l) ? ' (Claude cherche son nom…)' : ''));
    var es = lesEssais();
    ecrire(el('zr-essais'), es.length > 1 ? '<div class="zr-alv">Dernières images essayées : un clic la remet sur la carte</div><div class="zr-essais-l">' + es.map(function (x, i) { return '<button type="button" class="zr-essai' + (l && l._atlId === x.id ? ' on' : '') + '" data-zr="modif-essai" data-i="' + i + '" title="' + esc(x.fr || '') + '"><img src="' + x.url + '" alt=""><span>' + esc(A.nomDuStyle(x) || 'Image d’avant') + '</span></button>'; }).join('') + '</div>' : '');
    var s = el('zr-styles');
    if (!s._h) { ecrire(s, A.stylesParFamille().map(function (f) { return '<div class="zr-fam">' + esc(f.nom) + '</div><div class="zr-vgs">' + f.styles.map(function (st) { return '<button type="button" class="zr-vg" data-zr="modif-style" data-v="' + st[2] + '" title="' + esc(st[0]) + '">' + A.vignetteHtml(st) + '<span>' + esc(st[0]) + '</span></button>'; }).join('') + '</div>'; }).join('')); }
    s.querySelectorAll('.zr-vg').forEach(function (b) { var on = M.styles.indexOf(b.getAttribute('data-v')) >= 0; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  }
  function regler(k, v) {
    var l = art(); if (!l) return;
    var r = l._lum && typeof l._lum === 'object' ? Object.assign({}, l._lum) : {};
    r[k] = v; r = lumPropre(r); if (r) l._lum = r; else delete l._lum;
    drawProject(); reglages();
  }

  var dejaBien = null, bienPour = '';   // réglage auto qui n'a rien trouvé à corriger : le dire sous les boutons, tant que l'image ne change pas
  function reglageAuto() {
    var l = art(); if (!l) return;
    var r = TMFinitions.reglageAuto(l); drawProject(); saveToHistory();
    dejaBien = !r ? 'Image non lisible : règle-la à la main' : !r.l && !r.c ? 'Déjà bien réglée' : null; bienPour = ''; sigs.al = null; reglages();
  }

  // ---------- Contenu ----------
  function ecrire(e, h) { if (e._h !== h) { e.innerHTML = h; e._h = h; } }
  function boutons() {
    ['t', 'i', 'f'].forEach(function (k) {
      var b = q('.zr-bloc > [data-zr="' + k + '"]'), n = R().liste(k).length, occ = R().occupe(k);
      ecrire(b, occ ? '<span class="as-spin"></span>En cours…' : n ? 'Voir les ' + n + ' ' + NOMS[k][0] : titreBouton(k) + R().cout(k));
      b.classList.toggle('tm-paye', !n && !occ); b.classList.toggle('on', ouvert === k); b.classList.toggle('tm-sans-cle', !R().cle(k));
    });
    var l = art(), im = q('[data-zr="remplir"]'), A = window.TMAssist.img;
    ecrire(im, remplit ? '<span class="as-spin"></span>Remplissage en cours…' : 'Remplir les zones vides' + A.coutImg(1, false, l && l._brouillon ? 'low' : 'medium'));
    im.classList.toggle('tm-paye', !remplit); im.disabled = remplit || !l;
    im.title = errRempl || 'OpenAI prolonge l’illustration là où elle ne couvre pas la fenêtre de la carte (dézoome ou déplace-la d’abord)';
    ecrire(q('[data-zr="modif"]'), M.enCours ? '<span class="as-spin"></span>Image en cours…' : 'Modifier l’illustration');
    q('[data-zr="modif"]').disabled = M.affine;
    var af = q('.zr-affiner'), po = el('opt-panneau'), ha = po && !po.classList.contains('cache') ? '' : affinerBloc(); ecrire(af, ha); af.classList.toggle('cache', !ha);
    // Point 538 : style de l'illustration posée (déjà dans le panneau « Optimisation de la carte » quand il est ouvert).
    var zs = q('.zr-style'), gen = l && (l._artIdea || l._artStyle), os = window.TMOptim && TMOptim.etat(), vuLa = po && !po.classList.contains('cache') && os && os.actif && !os.validee && os.pos >= 0;
var sty = gen && !vuLa ? nomStyle(l) : ''; ecrire(zs, sty ? '<span>Style graphique : <b>' + esc(sty) + '</b></span>' : ''); zs.classList.toggle('cache', !sty);
    q('[data-zr="origine"]').classList.toggle('cache', !(window.TMOrigine && TMOrigine.lire() && !TMOrigine.posee()));
    var i = el('zr-idee'), v = R().idee(); if (document.activeElement !== i && i.value !== v) i.value = v;
  }
  function reglages() {
    var l = art(), r = (l && l._lum) || {}, s = l && typeof selectedLayerId !== 'undefined' && aLayers[selectedLayerId] === l;
    z.querySelectorAll('[data-reg]').forEach(function (e) {
      var k = e.getAttribute('data-reg'), v = r[k] || 0; e.disabled = !l;
      if (Number(e.value) !== v) e.value = v;
      z.querySelector('[data-val="' + k + '"]').textContent = (v > 0 && k !== 'v' ? '+' : '') + v;
    });
    q('[data-zr="auto"]').disabled = !l;
    q('.zr-regs').classList.toggle('vise', !!s);   // point 242 : un clic sur l'illustration montre ses réglages
    alertes(l);
  }
  function pct(v) { return v < 0.5 ? 'moins de 1 %' : Math.round(v) + ' %'; }
  function alertes(l) {
    var w = el('canvas-main-wrap'), cv = el('cmcanvas'), c = el('zr-alertes'), f = l && window.TMFinitions ? TMFinitions.fenetre() : null;
    var s = l && f ? [l.iNum, l.x, l.y, l.width, l.height, JSON.stringify(l._lum || 0), JSON.stringify(f.V), alerteOn, cv.offsetWidth].join() : 'rien'; if (sigs.al === s) return; sigs.al = s;
    if (dejaBien && !bienPour) bienPour = s; if (bienPour !== s) dejaBien = null;
    var r = l && f ? TMFinitions.alertes(l) : null, t = el('zr-alv'), m = [], haut = !!r && (r.hi > r.seuil || r.lo > r.seuil);
    if (r && r.hi >= 0.05) m.push(pct(r.hi) + ' cramé'); if (r && r.lo >= 0.05) m.push(pct(r.lo) + ' bouché');
    t.textContent = dejaBien ? dejaBien + (m.length ? ' · ' + m.join(' · ') : '') : r ? m.join(' · ') || 'Rien de cramé ni de bouché' : l ? '' : 'Pas d’illustration sur la carte'; t.classList.toggle('haut', haut);
    q('[data-zr="alertes"]').classList.toggle('on', alerteOn);
    if (!alerteOn || !r) { if (c) c.remove(); return; }
    if (!c) { c = document.createElement('canvas'); c.id = 'zr-alertes'; w.appendChild(c); }
    var k = cv.offsetWidth / cv.width; c.width = r.mask.width; c.height = r.mask.height; c.getContext('2d').drawImage(r.mask, 0, 0);
    c.style.left = cv.offsetLeft + r.clip.x * k + 'px'; c.style.top = cv.offsetTop + r.clip.y * k + 'px'; c.style.width = r.clip.w * k + 'px'; c.style.height = r.clip.h * k + 'px';
  }

  // ---------- Avis (252 et 255) ----------
  var IA = { claude: 'Claude', gpt: 'ChatGPT' };
  function etat(k) { return k === 'gpt' ? (window.TMAvisGPT ? TMAvisGPT.etat() : {}) : TMBalance.bgState(); }
  function resume(k) { var r = k === 'gpt' ? TMAvisGPT.avis() : TMBalance.avis(); return r && window.TMSynthese ? TMSynthese.resume(r.synthese) : null; }
  function synthese(k) { return ((k === 'gpt' ? TMAvisGPT.avis() : TMBalance.avis()) || {}).synthese; }
  function verdict(k, txt, cl, titre) { return '<button type="button" class="zr-verdict ' + cl + '" data-zr="voir" data-k="' + k + '" title="' + (titre || 'Ouvrir l’avis complet') + '">' + txt + '</button>'; }
  function ligneAvis(k) {
    var e = etat(k), l = e.has ? resume(k) : null, h = '';
    if (e.busy) h = '<span class="as-spin"></span>Avis de ' + IA[k] + ' en cours…';
    else {
      if (e.error) h += '<div class="zr-err">' + esc(e.error) + '</div>';
      if (e.has && e.stale) h += verdict(k, 'Revoir le dernier avis de ' + IA[k], 'zr-vieux', 'La carte a changé depuis cet avis (coût, icônes, effet, points, badges ou prérequis)');
      if (!e.has || e.stale) { if (!h) return ''; }   // le bouton qui demande les deux avis est au-dessus (point 558)
      else if (!l) h += verdict(k, 'Avis de ' + IA[k], '');
      else if (!l.length) h += verdict(k, 'Validé par ' + IA[k], 'zr-ok');
      else {
        h += verdict(k, IA[k] + ' propose', '');
        l.forEach(function (c, i) {
          h += '<div class="zr-chg"><span>' + esc(c.changement.charAt(0).toLocaleUpperCase('fr-FR') + c.changement.slice(1)) + '</span>' +
            (c.quoi !== 'autre' ? '<button type="button" class="as-btn as-compact sy-app" data-sy-app="' + esc(c.quoi) + '" data-sy-val="' + esc(c.valeur) + '" data-sy-src="' + k + '" title="Modifier la carte tout de suite (Ctrl+Z pour annuler)">Appliquer</button>' : '') +
            (c.pourquoi ? '<button type="button" class="as-btn alt as-compact" data-zr="pourquoi" data-k="' + k + i + '">Pourquoi ?</button>' : '') + '</div>' +
            (c.pourquoi && pourquoi[k + i] ? '<div class="zr-pq">' + esc(c.pourquoi) + (i === l.map(function (x, j) { return x.pourquoi && pourquoi[k + j]; }).indexOf(true) ? TMProches.encadre(TMSynthese.nettoyer(synthese(k)), true) : '') + '</div>' : '');
        });
        h += '<div class="zr-reste">Tout le reste est validé.</div>';
      }
    }
    return '<div class="zr-ligne" data-ia="' + k + '">' + h + '</div>';
  }
  function avis() {
    var c = etat('claude'), g = etat('gpt'), bons = [['claude', c], ['gpt', g]].every(function (x) { var l = x[1].has && !x[1].stale && !x[1].busy ? resume(x[0]) : null; return l && !l.length; });
    var al = TMErgo.alertePrerequis ? TMErgo.alertePrerequis() : ''; al = al ? '<div class="zr-err zr-prereq">' + esc(al) + '</div>' : '';   // point 460
    ecrire(el('zr-avis'), al + (validee() ? '' : bons ? '<div class="zr-ligne">' + verdict('claude', 'Validé par Claude et ChatGPT', 'zr-ok', 'Ouvrir l’avis complet de Claude') + verdict('gpt', 'Voir l’avis de ChatGPT', 'zr-vieux') + '</div>' : TMAvisDemande.bouton('data-zr="avis"', 'as-btn tm-paye') + ligneAvis('claude') + ligneAvis('gpt')));
    ['claude', 'gpt'].forEach(function (k) { TMProches.lier(q('.zr-ligne[data-ia="' + k + '"]'), synthese(k)); });   // point 254
  }

  // ---------- Propositions (241) ----------
  // Point 763 : le bouton sous chaque image de la liste. Brouillon : « Améliorer » avec son prix (ou « Remettre la version finie », déjà payée) ;
  // version finie venue d'un brouillon : « Revenir au brouillon ». Clic sur l'image = essai sur la carte ; clic sur le bouton = version finie.
  function ameliorer(x, i) {
    if (!x.url) return '';
    if (x.finit) return '<div class="zr-amel"><span class="zr-alv"><span class="as-spin"></span>Version finie en cours (20 secondes)…</span></div>';
    if (x.brouillon && x.brouillon.url) return '<div class="zr-amel">' + paire(x.brouillon, x, 'f', 'data-zr="ech-prop" data-i="' + i + '"') + '</div>';
    if (x.q !== 'low') return '';
    if (x.finie && x.finie.url) return '<div class="zr-amel">' + paire(x, x.finie, 'b', 'data-zr="ech-prop" data-i="' + i + '"') + '</div>';
    return '<div class="zr-amel">' + (x.finErr ? '<div class="zr-err">' + esc(x.finErr) + '</div>' : '') + '<button type="button" class="as-btn as-compact tm-paye" data-zr="aff-prop" data-q="medium" data-i="' + i + '" title="OpenAI dessine la version finie de ce brouillon : sujet net, arrière-plan simple. Elle prend la place du brouillon dans cette case, et sur la carte s’il y est posé. « Revenir au brouillon » reste possible.">Améliorer ' + TMAtelier.prixImage(1, 'medium') + '</button></div>';
  }
  // Point 784 : pendant qu'une liste de propositions est ouverte (Illustrations, Titres, Textes d'ambiance), les réglages du texte sélectionné
  // (« Description », texte d'effet, titre, ambiance : police, centrer, alignements, évitements) restent accessibles. Le bloc se range dans la
  // place libre à DROITE de la liste, sans la fermer ni la déplacer ; sans place à droite, SOUS la liste, qui se raccourcit d'autant.
  // Rend true quand le bloc reste visible. placer() l'a déjà rangé pour le cas où aucune liste n'est ouverte.
  var PLACE_TEXTE = 230;
  function caserTexte() {
    var p = el('zr-props'), bx = q('[data-z="texte"]'); p.style.bottom = '';
    if (!ouvert || ouvert === 'm' || bx.classList.contains('cache')) return false;
    var tx = texteChoisi(); if (!tx) return false;
    var zr = z.getBoundingClientRect(), W = zr.width, H = zr.height, d = el('layer-panel').getBoundingClientRect(), libre = (d.left || window.innerWidth) - 14 - zr.right;
    if (libre >= PLACE_TEXTE) {
      bx.style.left = Math.round(W + 10) + 'px'; bx.style.width = Math.round(Math.min(300, libre - 10)) + 'px'; bx.style.maxHeight = Math.floor(H) + 'px';
      var cv = el('cmcanvas').getBoundingClientRect(), r = tx.l && rectOf(tx.l), y = r ? cv.top - zr.top + r.y * cv.height / el('cmcanvas').height : 0;
      bx.style.top = Math.round(Math.max(0, Math.min(y, H - bx.offsetHeight))) + 'px';
    } else {
      bx.style.left = '0px'; bx.style.width = Math.round(W) + 'px'; bx.style.maxHeight = Math.max(90, Math.floor(H * 0.45)) + 'px';
      bx.style.top = Math.round(H - bx.offsetHeight) + 'px'; p.style.bottom = bx.offsetHeight + 8 + 'px';
    }
    return true;
  }
  function propositions() {
    var p = el('zr-props'); p.classList.toggle('cache', !ouvert || ouvert === 'm'); panneauModif();
    var garde = caserTexte();
    ['titre', 'avis', 'image', 'ambiance', 'texte'].forEach(function (n) { q('[data-z="' + n + '"]').style.visibility = ouvert && !(garde && n === 'texte') ? 'hidden' : ''; });
    if (!ouvert || ouvert === 'm') return;
    var k = ouvert, l = R().liste(k), occ = R().occupe(k), m = R().message(), h = '';
    h += '<div class="zr-tete"><b>' + (k === 't' ? 'Titres' : k === 'f' ? 'Textes d’ambiance' : 'Illustrations') + '</b>' +
      (occ ? '<span class="as-spin"></span>' : '<button type="button" class="as-btn tm-paye" data-zr="encore">' + titreBouton(k, l.length) + R().cout(k) + '</button>') +
      '<button type="button" class="as-btn alt" data-zr="fermer" title="Fermer la liste (les propositions restent)">✕</button></div>';
    if (k === 'i') h += '<div class="zr-imgs">' + l.slice(0, 4).map(function (x, i) {
      var ns = R().styleName(x.style);
      return '<div class="zr-case"><button type="button" class="zr-img' + (choisi.i === x ? ' on' : '') + '" data-zr="poser" data-i="' + i + '"' + (x.url ? '' : ' disabled') + ' title="' + esc(x.fr || '') + '">' + (x.url ? '<img src="' + x.url + '" alt="">' + (x.q === 'low' ? '<span class="tm-brouillon">Brouillon</span>' : '') : '<div class="zr-att">' + (x.err ? esc(x.err) : '<span class="as-spin big"></span>') + '</div>') + '<span class="lg">' + esc(x.fr || ns) + '</span>' + (x.url ? '<span class="lg sty">' + esc(ns) + '</span>' : '') + '</button>' + (x.url ? TMPouces.html(TMPouces.image(x.fr, ns)) : '') + ameliorer(x, i) + '</div>';
    }).join('') + '</div>';
    else h += '<div class="zr-liste">' + l.map(function (x, i) {
      return '<div class="zr-ligne"><button type="button" class="zr-prop' + (k === 'f' ? ' amb' : '') + (choisi[k] === x ? ' on' : '') + '" data-zr="poser" data-i="' + i + '">' + esc(k === 't' ? x.t.toLocaleUpperCase('fr-FR') : x.t) + (k === 't' && !R().titreTient(x.t) ? ' <small>police réduite</small>' : '') + (k === 't' && x.f ? '<span class="zr-amb">' + esc(x.f) + '</span>' : '') + '</button>' + TMPouces.html({ k: k, c: x.t }) + '</div>';
    }).join('') + '</div>';
    // Point 785 : l'image de la carte est un brouillon qui ne fait plus partie des 4 images affichées (nouveau lot demandé) : son bouton « Améliorer cette image » reste là.
    var la = art(), hors = k === 'i' && la && !l.slice(0, 4).some(function (x) { return x.id && x.id === la._atlId; }) && (la._brouillon || (M.affine && M.enCours === carteId()));
    if (hors) h += '<div class="zr-hors"><div class="zr-alv">L’image posée sur la carte n’est plus dans cette liste.</div>' + affinerBloc() + '</div>';
    if (m.m && (occ || m.err || !l.length)) h += '<div class="' + (m.err ? 'zr-err' : 'zr-alv') + '">' + esc(m.m) + '</div>';
    // Point 297 : consigne sous les propositions ; le texte tapé et le curseur survivent quand la liste est redessinée.
    if (l.length) h += '<div class="zr-idee zr-cons"><textarea class="as-in" id="zr-consigne" rows="2" placeholder="' + esc(R().exemple(k)) + '"></textarea>' + (TMMicro.possible() ? '<button type="button" class="as-mic" id="zr-cons-mic" title="Dicter la consigne : clic pour parler, reclic pour arrêter">🎤</button>' : '') + '</div>' +
      '<div class="zr-duo zr-cons"><button type="button" class="as-btn tm-paye" data-zr="regen"' + (occ ? ' disabled' : '') + ' title="Les propositions affichées restent là jusqu’à l’arrivée des nouvelles">' + (occ ? 'En cours…' : 'Régénérer avec cette consigne' + R().cout(k)) + '</button>' +
      (R().precedentes(k).length ? '<button type="button" class="as-btn alt" data-zr="revoir" title="Remet les propositions d’avant (un nouveau clic revient à celles-ci)">Revoir les précédentes</button>' : '') + '</div>';
    var tc = el('zr-consigne'), foc = tc && document.activeElement === tc ? [tc.selectionStart, tc.selectionEnd] : null;
    ecrire(p, h);
    tc = el('zr-consigne');
    if (tc && !tc._pret) {
      tc._pret = true; tc.value = R().consigne(k);
      tc.oninput = function () { R().consigne(ouvert, tc.value); };
      tc.onkeydown = function (ev) { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); R().regenerer(ouvert, tc.value); } };
      var mc = el('zr-cons-mic'); if (mc) mc.onclick = function () { TMAssist.dicter(mc, function (t) { var c = el('zr-consigne'); if (c) TMMicro.ajouter(c, t); }); };
      if (foc) { tc.focus({ preventScroll: true }); tc.setSelectionRange(foc[0], foc[1]); }
    } else if (tc && document.activeElement !== tc && tc.value !== R().consigne(k)) tc.value = R().consigne(k);
    // Toute la liste visible sans défiler : les lignes se resserrent si la zone est basse.
    var li = p.querySelector('.zr-liste'); if (li) { li.style.setProperty('--zr-pad', '7px'); for (var d = 6; d >= 1 && li.scrollHeight > li.clientHeight + 1; d--) li.style.setProperty('--zr-pad', d + 'px'); }
  }

  // ---------- Place ----------
  function visible() {
    var ec = el('start-screen');
    return window.innerWidth > 900 && !!R() && !!aLayers.dragdropdiv0 && Object.keys(aLayers).length > 1 && !(ec && ec.style.display !== 'none') && !document.body.classList.contains('tuto-actif');
  }
  // Point 340 : fenêtre trop basse pour tout montrer : les avis (« Claude propose ») défilent dans leur propre cadre, sans jamais passer
  // par-dessus les boutons de l'illustration ; s'il manque encore de la place, les outils de l'illustration défilent aussi.
  var AVIS_MIN = 150;
  function borner(H, deux, tx) {
    function b(n) { return q('[data-z="' + n + '"]'); }
    function limite(e, h) { var v = h === null ? '' : Math.max(60, Math.floor(h)) + 'px'; if (e.style.maxHeight !== v) e.style.maxHeight = v; }
    var av = el('zr-avis'), im = b('image'), te = b('texte'), bas = b('ambiance').offsetHeight + b('titre').offsetHeight + 16, plein = av.scrollHeight;
    var outils = tx && !deux ? te : im, ho = outils.scrollHeight;
    if (deux) { limite(av, tx ? Math.max(AVIS_MIN, H - te.scrollHeight - 10) : H); limite(te, H - Math.min(plein, AVIS_MIN) - 10); limite(im, H - bas); return; }
    var reste = H - bas - 8 - ho, ha = Math.min(plein, Math.max(AVIS_MIN, reste), Math.max(60, H - bas - 8 - 60));   // 60 px au moins pour les outils
    limite(av, ha); limite(outils, H - bas - 8 - ha);
  }
  // Point 565 : pouces du titre, de l'image et du texte d'ambiance, à droite de la carte, chacun à la hauteur de ce qu'il juge : une
  // bande étroite entre la carte et cette zone, visible même quand la zone n'a pas la place de s'afficher.
  var LARGEUR_P = 34, placePouces = 0;   // largeur prise en ce moment (0 sans pouce)
  function validee() { return !!(window.TMOptim && TMOptim.estValidee()); }   // points 586 et 589 : ni pouces ni avis à côté d'une carte validée
  function aJuger() {
    var o = window.TMOptim && TMOptim.pouces(), l = art(); if (o) return o;
    var tx = E.cardTexts ? E.cardTexts() : {};
    // Hors optimisation : un titre ou un texte choisi dans les propositions du site, une image dessinée par le site.
    function pose(k, t) { var c = String(t || '').trim().toLocaleUpperCase('fr-FR'), x = c && R().liste(k).filter(function (y) { return String(y.t || '').trim().toLocaleUpperCase('fr-FR') === c; })[0]; return x ? { k: k, c: x.t } : null; }
    return { t: pose('t', tx.title), f: pose('f', tx.flavor), i: l && (l._artIdea || l._artStyle) ? TMPouces.image(l._artIdea, nomStyle(l)) : null };
  }
  // Point 599 : carte agrandie : la barre de défilement de la carte est à sa droite. Les pouces et les boutons orange partent du bord de
  // cette barre, jamais dessous. bord : premier pixel libre à droite ; barre : largeur de la barre (0 : la carte tient à l'écran).
  function aDroite(cv) {
    var st = el('canvas-stage'), l = st && st.scrollHeight > st.clientHeight + 1 ? st.offsetWidth - st.clientWidth : 0;
    return { bord: l ? Math.max(cv.right, st.getBoundingClientRect().right) : cv.right, barre: l };
  }
  function pouces(ok) {
    var p = el('pouces-carte'), q = ok && !validee() ? aJuger() : {}, h = ['t', 'i', 'f'].map(function (k) { return q[k] ? '<div data-p="' + k + '">' + TMPouces.html(q[k]) + '</div>' : ''; }).join(''), w = h ? LARGEUR_P : 0;
    if (!p) { if (!h) return; p = document.createElement('div'); p.id = 'pouces-carte'; document.body.appendChild(p); }
    ecrire(p, h);
    if (w !== placePouces) { placePouces = w; if (window.TMZoomAuto) TMZoomAuto.plusTard(); }
    if (!h) return;
    var cv = el('cmcanvas').getBoundingClientRect(), a = el('canvas-area').getBoundingClientRect(), d = el('layer-panel').getBoundingClientRect(), k = cv.height / el('cmcanvas').height;
    var dr = aDroite(cv), fin = (d.left || window.innerWidth) - LARGEUR_P, x = dr.bord + 6;
    if (x > fin) x = dr.barre ? Math.min(fin, dr.bord - dr.barre - LARGEUR_P) : fin;   // plus de place à droite : à gauche de la barre
    p.style.left = Math.round(x) + 'px';
    var ro = roles(), f = null; try { f = TMFinitions.fenetre(); } catch (e) { f = null; }
    function milieu(l, sinon) { var r = l && rectOf(l); return cv.top + (r ? r.y + r.h / 2 : sinon) * k; }
    var y = { t: milieu(ro.title && L(ro.title), 120), i: cv.top + (f ? f.V.y + f.V.h / 2 : 500) * k, f: milieu(ro.flavor && L(ro.flavor), el('cmcanvas').height - 120) }, bas = 0;
    Array.prototype.forEach.call(p.children, function (e) {
      var haut = Math.max(bas, Math.min(y[e.getAttribute('data-p')] - e.offsetHeight / 2, cv.bottom - e.offsetHeight)); bas = haut + e.offsetHeight + 8;
      e.style.top = Math.round(haut) + 'px'; e.style.visibility = haut < Math.max(0, a.top) ? 'hidden' : '';
    });
  }
  function placer() {
    var cv = el('cmcanvas').getBoundingClientRect(), a = el('canvas-area').getBoundingClientRect(), d = el('layer-panel').getBoundingClientRect();
    var x0 = aDroite(cv).bord + MARGE + placePouces, x1 = d.left - 14, y0 = Math.max(4, a.top, cv.top), y1 = Math.min(window.innerHeight, a.bottom > y0 + 100 ? a.bottom : window.innerHeight) - 6, w = x1 - x0;
    if (!(cv.width > 20) || w < LARGEUR_MIN || y1 - y0 < 260) return false;
    w = Math.min(w, 640); z.style.left = Math.round(x0) + 'px'; z.style.top = Math.round(y0) + 'px'; z.style.width = Math.round(w) + 'px'; z.style.height = Math.round(y1 - y0) + 'px';
    var k = cv.height / el('cmcanvas').height, H = y1 - y0, deux = w >= DEUX_COL, wg = deux ? Math.min(236, Math.round(w * 0.47)) : Math.min(w, 260);
    function haut(l) { var r = l && rectOf(l); return r ? cv.top - y0 + r.y * k : null; }
    var ro = roles(), f = null; try { f = TMFinitions.fenetre(); } catch (e) { f = null; }
    var yt = haut(ro.title && L(ro.title)), yf = haut(ro.flavor && L(ro.flavor)), yi = f ? cv.top - y0 + f.V.y * k : null;
    if (yt === null) yt = 0; if (yi === null) yi = yt + 80; if (yf === null) yf = H;
    // Zone étroite (une seule colonne) : les réglages du texte prennent la place de ceux de l'illustration.
    var tx = texteChoisi(); barreTexte(tx); q('[data-z="image"]').classList.toggle('cache', !!tx && !deux);
    var col = (deux ? [['titre', yt], ['image', yi], ['ambiance', yf]] : [['titre', yt], ['avis', yt], [tx ? 'texte' : 'image', yi], ['ambiance', yf]]).map(function (c) { var e = q('[data-z="' + c[0] + '"]'); e.style.left = '0px'; e.style.width = wg + 'px'; return { e: e, y: Math.max(0, c[1]), h: 0 }; });
    if (deux) q('[data-z="avis"]').style.width = Math.round(w - wg - 12) + 'px';
    borner(H, deux, tx);
    // À la hauteur de l'élément, sans que deux blocs se touchent : poussés vers le bas, puis vers le haut si le bas dépasse.
    col.forEach(function (c, i) { c.h = c.e.offsetHeight; if (i) c.y = Math.max(c.y, col[i - 1].y + col[i - 1].h + 8); });
    for (var i = col.length - 1, lim = H; i >= 0; i--) { col[i].y = Math.min(col[i].y, lim - col[i].h); lim = col[i].y - 8; }
    col.forEach(function (c) { c.e.style.top = Math.max(0, Math.round(c.y)) + 'px'; });
    if (deux) { var av = q('[data-z="avis"]'); av.style.left = wg + 12 + 'px'; av.style.top = Math.round(Math.max(0, Math.min(yt, H - av.offsetHeight))) + 'px';
      if (tx) { var bx = q('[data-z="texte"]'); bx.style.left = av.style.left; bx.style.width = av.style.width; bx.style.top = Math.round(Math.max(0, Math.min(av.offsetTop + av.offsetHeight + 10, H - bx.offsetHeight))) + 'px'; } }
    return true;
  }
  // Point 264 : la zone reste collée à la carte. Dès que la carte, l'écran avant / après, une colonne, le zoom ou le défilement
  // bouge, elle est replacée AVANT l'affichage (avant : jusqu'à une demi-seconde de retard, zone laissée au milieu de l'écran).
  var cle = '';
  function suivreCarte() {
    if (!z || document.hidden) return;
    var k = ['cmcanvas', 'canvas-area', 'layer-panel'].map(function (i) { var r = el(i).getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); }).join() + '|' + window.innerHeight;
    if (k !== cle) { cle = k; maj(); }
  }
  function maj() {
    if (!z) return;
    var v = visible(); if (v) z.classList.remove('cache');
    try { pouces(v); } catch (e) { console.warn('[TM] pouces :', e); }
    if (v) try { boutons(); avis(); v = placer(); if (v) { reglages(); propositions(); } } catch (e) { console.warn('[TM] zone rapide :', e); v = false; }
    z.classList.toggle('cache', !v); document.body.classList.toggle('zr-sans-place', !v && visible());
    if (!v && el('zr-alertes')) { el('zr-alertes').remove(); sigs.al = ''; }
  }
  var prevu = 0;
  function bientot() { if (!prevu) prevu = setTimeout(function () { prevu = 0; maj(); }, 60); }
  var vue = null;
  function suivre() {
    if (document.hidden) return;
    var id = window.TMCartes ? TMCartes.courante() : null; if (id !== vue) { vue = id; ouvert = null; pourquoi = {}; choisi = {}; errRempl = ''; affErr = ''; }
    maj();
  }
  function init() {
    if (!el('canvas-area') || !E) return;
    bati();
    ['tm-ecriture', 'tm-balance-state', 'tm-image-origine'].forEach(function (n) { document.addEventListener(n, bientot); });
    ['pointerup', 'keyup'].forEach(function (n) { document.addEventListener(n, bientot, true); });   // point 277 : texte sélectionné ou désélectionné
    window.addEventListener('resize', suivreCarte);
    document.addEventListener('scroll', suivreCarte, { capture: true, passive: true });
    if (window.ResizeObserver) {
      var ro = new window.ResizeObserver(suivreCarte), vus = [];
      var suivis = function () { ['cmcanvas', 'canvas-area', 'canvas-stage', 'layer-panel', 'opt-original', 'mySidebar', 'assist-panel'].forEach(function (i) { var e = el(i); if (e && vus.indexOf(e) < 0) { vus.push(e); ro.observe(e); } }); };
      suivis(); new window.MutationObserver(function () { suivis(); suivreCarte(); }).observe(el('canvas-area'), { childList: true });
    }
    setInterval(suivre, 500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.TMZone = { PLACE: LARGEUR_MIN - 8, placePouces: function () { return placePouces; }, suivreCarte: suivreCarte, maj: maj, affinerBloc: affinerBloc, clic: function (ev) { clic(ev); }, ouvrir: function (k) { ouvert = k; maj(); } };
})();
