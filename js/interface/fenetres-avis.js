// ============================================================
// FENÊTRES D'AVIS À DÉPLACER ET À AGRANDIR (point 579, 26 décembre 2026)
// « Avis Claude » (#eq-overlay) et « Avis ChatGPT » (#gpt-overlay), quand elles sont rangées à côté de la carte (.tm-cote), et la
// carte officielle affichée sur place (#off-voir, js/cartes-proches.js, point 644) :
// - le titre se tire à la souris pour déplacer la fenêtre, les bords et les coins pour changer sa taille ;
// - la place et la taille sont gardées dans ce navigateur (tm_fenetres_avis = { eq: { x, y, w, h }, gpt: …, off: … }, en pixels) et
//   reprises à chaque ouverture, ramenées dans l'écran s'il est plus petit ; double-clic sur le titre : place d'origine ;
// - la fenêtre touchée passe devant l'autre.
// Sans rien de gardé, la disposition est celle de css/ergonomie.css (rangées à droite, l'une à côté de l'autre).
// Les bords sont repérés à la position du pointeur (quelques pixels dedans et dehors) : la barre de défilement reste utilisable.
// ============================================================
var TMFenetresAvis = (function () {
  'use strict';
  var LS = 'tm_fenetres_avis', IDS = { eq: 'eq-overlay', gpt: 'gpt-overlay', off: 'off-voir' }, W_MIN = 320, H_MIN = 220, DEHORS = 7, DEDANS = 5;
  var CURSEURS = { n: 'ns', s: 'ns', e: 'ew', o: 'ew', no: 'nwse', se: 'nwse', ne: 'nesw', so: 'nesw' };
  var geste = null;
  function places() { try { return JSON.parse(lsGet(LS) || '{}') || {}; } catch (e) { return {}; } }
  function overlay(k) { return document.getElementById(IDS[k]); }
  function ouverte(k) { var o = overlay(k); return !!o && o.classList.contains('tm-cote') && !o.classList.contains('hidden') && window.innerWidth > 900; }
  function fenetre(k) { return overlay(k).querySelector('.modal'); }
  function borner(r) {
    var W = window.innerWidth, H = window.innerHeight, w = Math.min(Math.max(W_MIN, r.w), W), h = Math.min(Math.max(H_MIN, r.h), H);
    return { x: Math.round(Math.min(Math.max(0, r.x), W - w)), y: Math.round(Math.min(Math.max(0, r.y), H - h)), w: Math.round(w), h: Math.round(h) };
  }
  function poser(k, r) {
    var o = overlay(k); if (!o) return;
    o.classList.toggle('fa-placee', !!r);
    if (r) { r = borner(r); ['x', 'y', 'w', 'h'].forEach(function (c) { o.style.setProperty('--fa-' + c, r[c] + 'px'); }); }
  }
  function garder(k, r) { var p = places(); if (r) p[k] = borner(r); else delete p[k]; lsSet(LS, JSON.stringify(p)); }
  function appliquer() { var p = places(); Object.keys(IDS).forEach(function (k) { poser(k, p[k]); }); }
  function devant(k) { Object.keys(IDS).forEach(function (x) { var o = overlay(x); if (o) o.classList.toggle('fa-devant', x === k); }); }
  // Le bord (ou le coin) sous le pointeur : { k, bord } ; null ailleurs.
  function bordSous(ev) {
    var sous = Object.keys(IDS).filter(function (k) { return ouverte(k) && fenetre(k).contains(ev.target); })[0], r = null;
    Object.keys(IDS).forEach(function (k) {
      if (r || !ouverte(k) || (sous && sous !== k)) return;
      var b = fenetre(k).getBoundingClientRect(), x = ev.clientX, y = ev.clientY;
      if (x < b.left - DEHORS || x > b.right + DEHORS || y < b.top - DEHORS || y > b.bottom + DEHORS) return;
      var v = y < b.top + DEDANS ? 'n' : y > b.bottom - DEDANS ? 's' : '', h = x < b.left + DEDANS ? 'o' : x > b.right - 2 ? 'e' : '';
      if (v || h) r = { k: k, bord: v + h };
    });
    return r;
  }
  function curseur(c) { document.documentElement.setAttribute('data-fa', c || ''); }
  function debut(ev) {
    if (ev.button !== 0) return;
    var b = bordSous(ev), titre = !b && ev.target.closest && ev.target.closest('.tm-cote > .modal > h3');
    var k = b ? b.k : Object.keys(IDS).filter(function (x) { return ouverte(x) && fenetre(x).contains(ev.target); })[0];
    if (k) devant(k);
    if (!k || (!b && !titre)) return;
    var r = fenetre(k).getBoundingClientRect();
    geste = { k: k, bord: b ? b.bord : '', x: ev.clientX, y: ev.clientY, r: { x: r.left, y: r.top, w: r.width, h: r.height }, bouge: false };
    document.documentElement.classList.add('fa-geste');   // un cadre (iframe) sous la souris avalerait la suite du geste
    ev.preventDefault(); ev.stopPropagation();
  }
  function suivre(ev) {
    if (!geste) { var b = ev.buttons ? null : bordSous(ev); curseur(b && CURSEURS[b.bord]); return; }
    var dx = ev.clientX - geste.x, dy = ev.clientY - geste.y, r = Object.assign({}, geste.r), B = geste.bord;
    if (!geste.bouge && Math.abs(dx) + Math.abs(dy) < 3) return;
    geste.bouge = true; ev.preventDefault(); ev.stopPropagation();
    if (!B) { r.x += dx; r.y += dy; }
    else {
      if (/e/.test(B)) r.w = Math.min(Math.max(W_MIN, r.w + dx), window.innerWidth - r.x);
      if (/s/.test(B)) r.h = Math.min(Math.max(H_MIN, r.h + dy), window.innerHeight - r.y);
      if (/o/.test(B)) { var x2 = r.x + r.w; r.x = Math.max(0, Math.min(x2 - W_MIN, r.x + dx)); r.w = x2 - r.x; }
      if (/n/.test(B)) { var y2 = r.y + r.h; r.y = Math.max(0, Math.min(y2 - H_MIN, r.y + dy)); r.h = y2 - r.y; }
    }
    geste.fin = r; poser(geste.k, r);
  }
  function fin() { if (!geste) return; document.documentElement.classList.remove('fa-geste'); if (geste.fin) garder(geste.k, geste.fin); geste = null; curseur(''); }
  window.addEventListener('pointerdown', debut, true);
  // Le même appui ne doit ni sélectionner ni déplacer quelque chose sur la carte, juste derrière le bord.
  window.addEventListener('mousedown', function (ev) { if (geste) { ev.preventDefault(); ev.stopPropagation(); } }, true);
  window.addEventListener('pointermove', suivre, true);
  window.addEventListener('pointerup', fin, true); window.addEventListener('pointercancel', fin, true);
  document.addEventListener('dblclick', function (ev) {
    var t = ev.target.closest && ev.target.closest('.tm-cote > .modal > h3'); if (!t) return;
    var k = Object.keys(IDS).filter(function (x) { return ouverte(x) && fenetre(x).contains(t); })[0]; if (!k) return;
    garder(k, null); poser(k, null);
  });
  window.addEventListener('resize', appliquer);
  // Une fenêtre vient d'être créée ou ouverte : sa place gardée, et l'aide au survol du titre.
  function brancher(k) {
    poser(k, places()[k]);
    var t = overlay(k) && fenetre(k).querySelector('h3'); if (t) t.title = 'Tire le titre pour déplacer la fenêtre, un bord ou un coin pour changer sa taille. Double-clic : place d’origine.';
  }
  brancher('eq');
  return { brancher: brancher };
})();
