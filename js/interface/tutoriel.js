// ============================================================
// TUTORIEL INTERACTIF (point 22 des retours sur l'habillage, 19 décembre 2026)
// ============================================================
// Menu principal (écran d'accueil) → « Tutoriel » : créer une carte verte simple de A à Z.
// Jamais bloquant : pas de voile, pas de croix obligatoire, la page reste entièrement utilisable. Une bulle avec une flèche
// montre l'élément à utiliser ; l'étape avance toute seule quand l'action est faite (dans n'importe quel ordre : une étape
// faite plus tôt est cochée). « Passer » saute une étape, « Quitter » arrête le tutoriel à tout moment.
// Le tutoriel ne touche ni la carte ni les RAW : il regarde seulement la carte en cours.
// Fichier fermé : n'expose que TMTutoriel.
(function () {
  'use strict';
  function $(s) { return document.querySelector(s); }
  function E() { return window.TMErgo; }
  function entree() { try { return E().balanceInput().r; } catch (e) { return null; } }
  function textes() { try { return E().cardTexts(); } catch (e) { return {}; } }
  function surAccueil() { var s = document.getElementById('start-screen'); return !!(s && !s.classList.contains('hidden') && getComputedStyle(s).display !== 'none'); }
  function carteVerte() { return !surAccueil() && E() && /^green/.test(E().templateName() || ''); }
  function aDesCalques(dossier) { return Object.keys(window.aLayers || {}).some(function (id) { var l = aLayers[id], b = l && l.type === 'block' && typeof blockList !== 'undefined' ? blockList[l.iNum] : null; return !!(b && b.putUnder === dossier); }); }
  function ongletEcriture() { var t = $('#assist-panel .as-tab[data-t="wri"]'); return !!(t && t.classList.contains('on')); }
  // Une carte de l'accueil : celle du groupe des cartes vertes (la première, « Standard »).
  function carteVerteAccueil() {
    var g = Array.prototype.filter.call(document.querySelectorAll('#tpl-presets .tpl-group'), function (x) { var n = x.querySelector('.tpl-group-name'); return n && /vert/i.test(n.textContent); })[0];
    return g ? g.querySelector('.tpl-card') : null;
  }
  var COUT = 'Ce bouton fait appel à l’IA : quelques centimes sur ta clé API (boutons orange, prix au survol).';
  var ETAPES = [
    { id: 'carte', titre: 'Une carte verte', cible: carteVerteAccueil, texte: 'Sur l’écran d’accueil, clique une carte du groupe des cartes vertes (par exemple « Standard »).', fait: carteVerte },
    { id: 'badges', titre: 'Les badges', cible: function () { return $('#st .tag-mode-bar') || $('#tags'); },
      texte: 'Ajoute un ou plusieurs badges. Choisis d’abord où va un badge cliqué : « Zone badge », « Dans le texte » ou « Prérequis », puis clique un badge. Tu peux aussi glisser un badge directement sur la carte.',
      fait: function () { return carteVerte() && aDesCalques('tags'); } },
    { id: 'cout', titre: 'Le coût en M€', cible: function () { return $('#as-bal .as-price') || $('#assist-panel .as-tab[data-t="bal"]'); },
      texte: 'Le coût se calcule tout seul : coche « Auto » à côté de la pièce M€ (onglet Équilibrage) et le prix suit l’équilibre de la carte à chaque ajout. Tu peux aussi le régler avec − et +.',
      debut: function (st) { var r = entree(); st.cout0 = r ? r.cost : null; },
      fait: function (st) { var b = window.aLayers && aLayers.dragdropdiv0, r = entree(); return carteVerte() && !!((b && b._autoCost) || (r && st.cout0 !== undefined && r.cost !== st.cout0)); } },
    { id: 'prerequis', titre: 'Le prérequis', cible: function () { return $('#requisites'); },
      texte: 'Ajoute un prérequis : glisse un badge, une tuile ou un paramètre global sur la case du prérequis, en haut à gauche de la carte, ou clique un élément de la section « Prérequis ».',
      fait: function () { var r = entree(); return carteVerte() && !!(r && r.requirement && r.requirement.kind && r.requirement.kind !== 'none'); } },
    { id: 'texte', titre: 'Le texte de la carte', cible: function () { return $('#harmo-write'); },
      texte: 'Le texte s’écrit tout seul d’après tes icônes : clique « Écrire les textes ». Ensuite, double-clic sur le texte de la carte pour le réécrire à ta façon.',
      fait: function () { return carteVerte() && !!(E().texteEcrit && E().texteEcrit()); } },
    { id: 'pv', titre: 'Un point de victoire par…', cible: function () { return $('#VPs'); },
      texte: 'Ajoute « 1 point de victoire par … » : pose « 1 PV/ », puis glisse à côté la ressource, le badge ou la tuile de ton choix. C’est toi qui choisis : chacun crée ainsi des cartes différentes.',
      fait: function () { var r = entree(); return carteVerte() && !!(r && r.scaling && r.scaling.vp); } },
    { id: 'ecriture', titre: 'L’onglet Écriture', cible: function () { return $('#assist-panel .as-tab[data-t="wri"]'); },
      texte: 'Ouvre l’onglet « Écriture » : c’est là que tu trouves le titre, le texte d’ambiance et l’illustration.',
      fait: function () { return carteVerte() && (ongletEcriture() || !!textes().title); } },
    { id: 'titre', titre: 'Le titre', cible: function () { return $('#as-gen-t1') || $('#as-gen-t'); },
      texte: 'Propose un titre : Claude en invente un (ou dix) d’après ta carte. Tu peux aussi l’écrire toi-même : double-clic sur le titre de la carte.', cout: true,
      fait: function () { return carteVerte() && !!textes().title; } },
    { id: 'ambiance', titre: 'Le texte d’ambiance', cible: function () { return $('#as-gen-f1') || $('#as-gen-f'); },
      texte: 'Propose un texte d’ambiance (la petite phrase en italique en bas de la carte), ou écris-le toi-même au double-clic.', cout: true,
      fait: function () { return carteVerte() && !!textes().flavor; } },
    { id: 'illustration', titre: 'L’illustration', cible: function () { return $('#as-img-one') || $('#as-atelier'); },
      texte: 'Ajoute une illustration : « Proposer 1 illustration », ou l’Atelier d’images pour aller plus loin. Tu peux aussi glisser une image de ton ordinateur sur la carte.', cout: true,
      fait: function () { return carteVerte() && !!(E().artLayer && E().artLayer()); } }
  ];
  var st = null, bulle = null, timer = null, cibleVue = null;

  function demarrer() {
    arreter(true);
    st = { fait: {}, passe: {}, cour: null };
    bulle = document.createElement('div'); bulle.className = 'tuto-bulle'; bulle.id = 'tuto-bulle';
    bulle.setAttribute('role', 'dialog'); bulle.setAttribute('aria-live', 'polite');
    document.body.appendChild(bulle);
    timer = setInterval(suivre, 400);
    suivre();
  }
  function arreter(silence) {
    if (timer) clearInterval(timer); timer = null;
    if (bulle) bulle.remove(); bulle = null;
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
  function suivre() {
    if (!st || !bulle) return;
    // Toutes les étapes faites (dans n'importe quel ordre) sont cochées.
    ETAPES.forEach(function (e) { if (!st.fait[e.id]) { try { if (e.fait(st)) st.fait[e.id] = true; } catch (x) { /* étape pas encore vérifiable */ } } });
    var e = etapeCourante();
    if (!e) { fin(); return; }
    if (st.cour !== e.id) {
      st.cour = e.id;
      if (e.debut) try { e.debut(st); } catch (x) { console.warn('[TM]', x); }
      dessiner(e);
      var c0 = cible(e); if (c0 && c0.scrollIntoView) try { c0.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (x) { /* rien */ }
    }
    placer(e);
  }
  function cible(e) { try { var c = e.cible(); return c && c.getClientRects().length ? c : null; } catch (x) { return null; } }
  function points() {
    return '<span class="tuto-points">' + ETAPES.map(function (e) { return '<i class="' + (st.fait[e.id] ? 'fait' : st.cour === e.id ? 'ici' : '') + '" title="' + e.titre + '"></i>'; }).join('') + '</span>';
  }
  function dessiner(e) {
    var n = ETAPES.indexOf(e) + 1;
    bulle.innerHTML = '<div class="tuto-fleche" id="tuto-fleche"></div><div class="tuto-etape">Tutoriel · étape ' + n + ' sur ' + ETAPES.length + '</div>' +
      '<div class="tuto-titre">' + e.titre + '</div><p>' + e.texte + '</p>' + (e.cout ? '<p class="tuto-cout">' + COUT + '</p>' : '') +
      '<div class="tuto-act">' + points() + '<span class="tuto-liens"><button type="button" class="btn btn-g" id="tuto-passer" title="Sauter cette étape">Passer</button>' +
      '<button type="button" class="btn btn-g" id="tuto-quitter" title="Arrêter le tutoriel (le relancer : accueil → Tutoriel)">Quitter</button></span></div>';
    document.getElementById('tuto-passer').onclick = function () { st.passe[e.id] = true; st.cour = null; suivre(); };
    document.getElementById('tuto-quitter').onclick = function () { arreter(); };
  }
  function fin() {
    marquer(null);
    if (timer) clearInterval(timer); timer = null;
    bulle.innerHTML = '<div class="tuto-etape">Tutoriel terminé</div><div class="tuto-titre">Bravo, ta carte est prête !</div>' +
      '<p>Enregistre-la avec « Export image » (pour l’imprimer) et « Export RAW » (pour la modifier plus tard), dans le menu Fichier. Elle est aussi gardée dans « Mes cartes ».</p>' +
      '<div class="tuto-act">' + points() + '<span class="tuto-liens"><button type="button" class="btn btn-p" id="tuto-fin">Terminer</button></span></div>';
    bulle.style.left = ''; bulle.style.top = ''; bulle.style.right = '24px'; bulle.style.bottom = '24px';
    document.getElementById('tuto-fin').onclick = function () { arreter(); };
  }
  // La bulle se met à côté de l'élément visé (à droite s'il y a la place, sinon à gauche, sinon dessous), flèche vers lui.
  function placer(e) {
    var c = cible(e), f = document.getElementById('tuto-fleche');
    marquer(c);
    var W = window.innerWidth, H = window.innerHeight, bw = bulle.offsetWidth || 320, bh = bulle.offsetHeight || 160, m = 14;
    bulle.style.right = ''; bulle.style.bottom = '';
    if (!c) { bulle.style.left = (W - bw - 24) + 'px'; bulle.style.top = (H - bh - 24) + 'px'; if (f) f.style.display = 'none'; return; }
    var r = c.getBoundingClientRect(), x, y, cote;
    if (r.right + m + bw < W - 8) { cote = 'droite'; x = r.right + m; }
    else if (r.left - m - bw > 8) { cote = 'gauche'; x = r.left - m - bw; }
    else cote = 'dessous';
    if (cote === 'dessous') { x = Math.min(W - bw - 8, Math.max(8, r.left + r.width / 2 - bw / 2)); y = r.bottom + m; if (y + bh > H - 8) { y = r.top - m - bh; cote = 'dessus'; } }
    else y = Math.min(H - bh - 8, Math.max(8, r.top + r.height / 2 - bh / 2));
    y = Math.max(8, Math.min(H - bh - 8, y));
    bulle.style.left = Math.round(x) + 'px'; bulle.style.top = Math.round(y) + 'px';
    if (!f) return;
    f.style.display = '';
    var cy = Math.max(12, Math.min(bh - 28, r.top + r.height / 2 - y - 8)), cx = Math.max(12, Math.min(bw - 28, r.left + r.width / 2 - x - 8));
    f.style.left = cote === 'droite' ? '-8px' : cote === 'gauche' ? (bw - 8) + 'px' : cx + 'px';
    f.style.top = cote === 'dessous' ? '-8px' : cote === 'dessus' ? (bh - 8) + 'px' : cy + 'px';
  }
  document.addEventListener('click', function (ev) { var b = ev.target.closest && ev.target.closest('.tuto-open'); if (b) { ev.preventDefault(); demarrer(); } });
  window.TMTutoriel = { demarrer: demarrer, arreter: arreter, etapes: ETAPES.map(function (e) { return e.id; }), etat: function () { return st ? { cour: st.cour, fait: Object.keys(st.fait) } : null; } };
})();
