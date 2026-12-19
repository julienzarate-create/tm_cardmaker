// ============================================================
// GUIDE TRÈS COURT (point 31 des retours « habillage 2 », 19 décembre 2026 ; remplace le tutoriel en bulles du point 22)
// ============================================================
// Un petit encadré de texte FIXE en haut à gauche, par-dessus le logo Mars et « Créateur de cartes TM » : il ne bouge pas
// et ne cache pas la carte. Une seule consigne à la fois ; elle avance toute seule dès que l'action est faite (une étape
// faite plus tôt est sautée). Jamais bloquant : pas de voile, la page reste entièrement utilisable ; « Suivant » passe une
// étape facultative, la petite croix ferme le guide.
// Il s'affiche tout seul à la toute première visite ; fermé, il ne revient pas tout seul (le bouton « Tutoriel » de
// l'écran d'accueil le relance). Ne touche ni la carte ni les RAW : il regarde seulement la carte en cours.
// Fichier fermé : n'expose que TMTutoriel.
(function () {
  'use strict';
  function $(s) { return document.querySelector(s); }
  function E() { return window.TMErgo; }
  function entree() { try { return E().balanceInput().r; } catch (e) { return null; } }
  function textes() { try { return E().cardTexts(); } catch (e) { return {}; } }
  function surAccueil() { var s = document.getElementById('start-screen'); return !!(s && !s.classList.contains('hidden') && getComputedStyle(s).display !== 'none'); }
  function uneCarte() { return !surAccueil() && !!(E() && E().templateName && E().templateName()); }
  function calques() { return Object.keys(window.aLayers || {}).map(function (id) { return aLayers[id]; }).filter(Boolean); }
  function aDesCalques(dossier) { return calques().some(function (l) { var b = l.type === 'block' && typeof blockList !== 'undefined' ? blockList[l.iNum] : null; return !!(b && b.putUnder === dossier); }); }
  function ecriture(id) { return function () { var t = $('#assist-panel .as-tab[data-t="wri"]'); return t && !t.classList.contains('on') ? t : $(id); }; }
  var ETAPES = [
    { id: 'carte', texte: 'Clique sur un modèle de carte, par exemple la carte verte « Standard ».', cible: function () { return $('#tpl-presets .tpl-card'); }, fait: uneCarte },
    { id: 'badges', texte: 'Glisse des badges où tu veux sur la carte.', cible: function () { return $('#tags'); }, fait: function () { return uneCarte() && aDesCalques('tags'); } },
    { id: 'prerequis', texte: 'Mets un prérequis si tu veux.', facultatif: true, cible: function () { return $('#requisites'); },
      fait: function () { var r = entree(); return uneCarte() && !!(r && r.requirement && r.requirement.kind && r.requirement.kind !== 'none'); } },
    { id: 'ressources', texte: 'Mets des ressources ou une zone de production où tu veux.', cible: function () { return $('#resources'); },
      fait: function () { return uneCarte() && (aDesCalques('resources') || aDesCalques('productionboxes') || calques().some(function (l) { return l.type === 'production'; })); } },
    { id: 'pv', texte: 'Mets des points de victoire où tu veux.', facultatif: true, cible: function () { return $('#VPs'); }, fait: function () { return uneCarte() && aDesCalques('VPs'); } },
    { id: 'titre', texte: 'Onglet Écriture : clique « 1 titre » (ou « 10 titres »).', cout: true, cible: ecriture('#as-gen-t1'), fait: function () { return uneCarte() && !!textes().title; } },
    { id: 'ambiance', texte: 'Clique « 1 texte d’ambiance ».', cout: true, cible: ecriture('#as-gen-f1'), fait: function () { return uneCarte() && !!textes().flavor; } },
    { id: 'illustration', texte: 'Clique « 1 illustration ».', cout: true, cible: ecriture('#as-img-one'), fait: function () { return uneCarte() && !!(E().artLayer && E().artLayer()); } }
  ];
  var LS_VU = 'tm_guide_vu';
  var st = null, boite = null, timer = null, cibleVue = null;

  function demarrer() {
    arreter();
    try { if (window.lsSet) lsSet(LS_VU, '1'); } catch (e) { /* rien */ }
    st = { fait: {}, passe: {}, cour: null };
    boite = document.createElement('div'); boite.className = 'guide-mini'; boite.id = 'tuto-bulle';
    boite.setAttribute('role', 'status'); boite.setAttribute('aria-live', 'polite');
    document.body.appendChild(boite);
    timer = setInterval(suivre, 400);
    suivre();
  }
  function arreter() {
    if (timer) clearInterval(timer); timer = null;
    if (boite) boite.remove(); boite = null;
    marquer(null);
    st = null;
  }
  function marquer(el) {
    if (cibleVue && cibleVue !== el) cibleVue.classList.remove('tuto-cible');
    cibleVue = el || null;
    if (el) el.classList.add('tuto-cible');
  }
  function etapeCourante() {
    for (var i = 0; i < ETAPES.length; i++) { var e = ETAPES[i]; if (!st.fait[e.id] && !st.passe[e.id]) return e; }
    return null;
  }
  function cible(e) { try { var c = e.cible(); return c && c.getClientRects().length ? c : null; } catch (x) { return null; } }
  function suivre() {
    if (!st || !boite) return;
    ETAPES.forEach(function (e) { if (!st.fait[e.id]) { try { if (e.fait(st)) st.fait[e.id] = true; } catch (x) { /* pas encore vérifiable */ } } });
    var e = etapeCourante();
    if (!e) { if (st.cour !== 'fin') { st.cour = 'fin'; dessiner(null); } marquer(null); return; }
    if (st.cour !== e.id) { st.cour = e.id; dessiner(e); }
    marquer(cible(e));
  }
  function dessiner(e) {
    var n = e ? ETAPES.indexOf(e) + 1 : ETAPES.length;
    boite.innerHTML = '<button type="button" class="guide-x" id="tuto-quitter" title="Fermer le guide (le relancer : accueil → Tutoriel)" aria-label="Fermer le guide">✕</button>' +
      '<div class="guide-n">' + (e ? 'Guide ' + n + '/' + ETAPES.length : 'Guide terminé') + '</div>' +
      '<div class="guide-t">' + (e ? e.texte : 'Ta carte est prête ! Enregistre-la dans Fichier : « Export image » et « Export RAW ».') + '</div>' +
      (e && e.cout ? '<div class="guide-cout">Bouton orange : quelques centimes sur ta clé API.</div>' : '') +
      (e ? '<button type="button" class="guide-suiv" id="tuto-passer" title="Passer cette étape">Suivant ›</button>' : '');
    document.getElementById('tuto-quitter').onclick = function () { arreter(); };
    var p = document.getElementById('tuto-passer');
    if (p) p.onclick = function () { st.passe[e.id] = true; st.cour = null; suivre(); };
  }
  document.addEventListener('click', function (ev) { var b = ev.target.closest && ev.target.closest('.tuto-open'); if (b) { ev.preventDefault(); demarrer(); } });
  // Toute première visite : le guide s'ouvre tout seul (une seule fois).
  function premiereVisite() { try { if (!window.lsGet || lsGet(LS_VU) || navigator.webdriver) return; } catch (e) { return; } demarrer(); }
  if (document.readyState === 'complete') setTimeout(premiereVisite, 600); else window.addEventListener('load', function () { setTimeout(premiereVisite, 600); });
  window.TMTutoriel = { demarrer: demarrer, arreter: arreter, etapes: ETAPES.map(function (e) { return e.id; }), etat: function () { return st ? { cour: st.cour, fait: Object.keys(st.fait) } : null; } };
})();
