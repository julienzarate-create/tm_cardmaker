"use strict";
// ============================================================
// LOGOS D'EXTENSION DES NOUVELLES CARTES (point 236, 22 décembre 2026)
// ============================================================
// Zone du menu « Fichier » : elle montre en direct les logos d'extension posés sur toutes les nouvelles cartes. Un clic sur
// un logo le retire, un clic dans « Ajouter un logo » l'ajoute. Les logos vont aussi sur la carte ouverte.
// - Dans une série : ce sont les logos de la fiche de la série (champ « icones », le même que dans « Mes cartes »).
// - Hors série : une liste gardée dans ce navigateur (tm_logos_hors_serie).
// Les logos sont posés tout seuls sur une carte neuve, une carte importée depuis une image et une carte optimisée. Un fichier
// RAW garde les siens : il n'est jamais modifié à l'ouverture. Trois logos au plus, et « Épique » en plus (il a sa place à part).
(function () {
  var LS = 'tm_logos_hors_serie', EPIQUE = '21_epic', MAX = 3, deplie = false, vu = '';
  function C() { return window.TMCartes; }
  function el(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function horsSerie() { try { var l = JSON.parse(lsGet(LS) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  // Logos (« icons_extensions/… ») des nouvelles cartes : ceux de la série ouverte, sinon la liste hors série.
  function nouvelles() { var s = C() && C().serieCourante(); return s ? C().iconesDe(s) : horsSerie(); }
  function cle(k) { return String(k).split('/')[1] || ''; }
  function calque(src) {
    return Object.keys(aLayers).filter(function (id) { var l = aLayers[id], b = l && l.type === 'block' && blockList[l.iNum]; return b && b.putUnder === 'icons_extensions' && b.src === src; })[0] || null;
  }
  // Pose sur la carte ouverte les logos qui manquent. Renvoie true si la carte a changé.
  function poser(liste) {
    var pose = false;
    (liste || nouvelles()).forEach(function (k) {
      if (String(k).split('/')[0] !== 'icons_extensions' || calque(cle(k))) return;
      if (TMErgo.extPoser(cle(k))) pose = true;
    });
    return pose;
  }
  // Mêmes règles que sur la carte : une seule variante par extension, le plus ancien part quand il y en a trop.
  function basculer(k) {
    var l = nouvelles().slice(), on = l.indexOf(k) >= 0;
    l = l.filter(function (x) { return x !== k && (on || !TMErgo.extMemeExtension(cle(x), cle(k))); });
    if (!on) {
      l.push(k);
      var autres = l.filter(function (x) { return cle(x) !== EPIQUE; });
      if (autres.length > MAX) l.splice(l.indexOf(autres[0]), 1);
    }
    var s = C() && C().serieCourante();
    (s ? (s.icones = l, s.icone = l[0] || '', C().ecrireSerie(s)) : Promise.resolve(lsSet(LS, JSON.stringify(l)))).then(maj, function (e) { console.warn('[TM]', e); });
    if (carteOuverte()) {
      var id = calque(cle(k)), change = false;
      if (on && id) { TMErgo.removeLayer(id); TMErgo.extLayout(); change = true; }
      else if (!on) change = poser([k]);
      if (change) { TMErgo.deselectAll(); drawProject(); saveToHistory(); }
    }
    maj();
  }
  function carteOuverte() { var s = el('start-screen'); return Object.keys(aLayers).length > 1 && !(s && s.style.display !== 'none'); }
  function bouton(b, on) {
    var k = 'icons_extensions/' + b.src, nom = b.text || b.src;
    return '<button type="button" class="mc-ic' + (on ? ' on' : '') + '" data-logo="' + esc(k) + '" title="' + esc(nom) + (on ? ' : clic pour le retirer' : ' : clic pour l’ajouter') + '"><img alt="' + esc(nom) + '" src="' + esc(k) + '.png"></button>';
  }
  function maj() {
    var z = el('logos-nouvelles'); if (!z) return;
    var l = nouvelles(), s = C() && C().serieCourante(), sig = JSON.stringify([l, s && (s.nom || s.code), deplie]);
    if (sig === vu) return;
    vu = sig;
    var tous = blockList.filter(function (b) { return b.putUnder === 'icons_extensions' && !b.hidden; });
    var mis = l.map(function (k) { return blockList.filter(function (b) { return b.putUnder + '/' + b.src === k; })[0]; }).filter(Boolean);
    z.innerHTML = '<div class="logos-titre">Logos d’extension des nouvelles cartes <span>' + (s ? 'série « ' + esc(s.nom || s.code) + ' »' : 'hors série') + '</span></div>' +
      (mis.length ? '<div class="mc-ic-grille" id="logos-poses">' + mis.map(function (b) { return bouton(b, true); }).join('') + '</div>' : '<div class="logos-vide">Aucun logo pour l’instant.</div>') +
      '<a href="#" class="sb-item" id="logos-ajouter" aria-expanded="' + deplie + '">' + (deplie ? 'Fermer la liste' : 'Ajouter un logo') + '</a>' +
      (deplie ? '<div class="mc-ic-grille" id="logos-choix">' + tous.filter(function (b) { return mis.indexOf(b) < 0; }).map(function (b) { return bouton(b, false); }).join('') + '</div>' : '');
    z.querySelectorAll('[data-logo]').forEach(function (b) { b.onclick = function () { basculer(b.getAttribute('data-logo')); }; });
    el('logos-ajouter').onclick = function (e) { e.preventDefault(); deplie = !deplie; maj(); };
  }
  function init() {
    var n = el('num-bloc'); if (!n) { setTimeout(init, 300); return; }
    var d = document.createElement('div'); d.id = 'logos-nouvelles'; n.parentNode.insertBefore(d, n.nextSibling);
    maj();
    document.addEventListener('tm-mes-cartes', maj);
    setInterval(maj, 1000);   // la série ouverte peut changer depuis la bande, « Mes cartes » ou la case Série
  }
  window.TMLogos = { nouvelles: nouvelles, poser: poser, maj: maj };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
