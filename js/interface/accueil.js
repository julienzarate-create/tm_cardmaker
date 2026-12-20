"use strict";
// ============================================================
// Points 45, 49, 50 et 51 (habillage 4, 19 décembre) : boutons de l'écran d'accueil.
//  - « Créer une carte » (seul bouton jaune) → petit voyage vers « Choisir un type de carte » (tient sur un écran) ;
//    « ◀ Accueil » ramène au menu.
//  - Au-dessus des types : « Dans quelle série ? » (Hors série en premier) dès qu'une série existe. Le choix est appliqué
//    à la carte créée (numéro de la série, icônes d'extension de la série) ; « Hors série » sort vraiment du mode série.
//  - « Importer une carte (RAW ou image) » : un ou plusieurs fichiers, reconnus tout seuls (js/series.js, TMSeries).
// Affichage et navigation seulement.
// ============================================================
var TMAccueil = (function () {
  var choix = null;   // code de la série choisie ('' = hors série), null = pas encore choisi pendant cette visite
  function el(id) { return document.getElementById(id); }
  function echappe(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function serieActive() { try { return window.TMNum ? (TMNum.etat().compteurs.serie || '') : ''; } catch (e) { return ''; } }

  function majSeries() {
    var boite = el('ac-serie-choix'); if (!boite) return;
    if (!window.TMCartes || !TMCartes.series) { boite.innerHTML = ''; return; }
    TMCartes.series().then(function (series) {
      series.sort(function (a, b) { return (a.cree || 0) - (b.cree || 0); });
      var actif = choix !== null ? choix : serieActive();
      // Une série tapée à la main (rubrique Fichier) sans fiche reste proposée.
      if (actif && !series.some(function (s) { return String(s.code).toUpperCase() === String(actif).toUpperCase(); })) series.push({ code: actif, nom: actif.length === 1 ? 'Série ' + actif.toUpperCase() : actif });
      if (!series.length) { boite.innerHTML = ''; choix = null; return; }
      choix = actif;
      var h = '<span class="ac-serie-q">Dans quelle série ?</span>' +
        '<button type="button" class="ac-serie-btn' + (actif ? '' : ' on') + '" data-code="">Hors série</button>';
      series.forEach(function (s) {
        var on = actif && String(s.code).toUpperCase() === String(actif).toUpperCase();
        h += '<button type="button" class="ac-serie-btn' + (on ? ' on' : '') + '" data-code="' + echappe(s.code) + '">' + echappe(s.nom || s.code) + (s.nom && s.nom !== s.code ? ' <small>' + echappe(s.code) + '</small>' : '') + '</button>';
      });
      boite.innerHTML = h;
      boite.querySelectorAll('.ac-serie-btn').forEach(function (b) {
        b.onclick = function () { choix = b.getAttribute('data-code'); boite.querySelectorAll('.ac-serie-btn').forEach(function (x) { x.classList.toggle('on', x === b); }); };
      });
    }).catch(function (e) { console.warn('[TM]', e); boite.innerHTML = ''; });
  }
  // Clic sur un type de carte : la série choisie s'applique, puis passage vers l'éditeur.
  function choisirType(go) {
    if (window.TMNum && choix !== null) TMNum.choisirSerie(choix);
    choix = null;
    if (window.TMAccueilAnime) TMAccueilAnime.partir(go); else go();
  }
  function init() {
    var c = el('start-creer'); if (c) c.onclick = function () { choix = null; if (window.TMAccueilAnime) TMAccueilAnime.vue('types', true); };
    var r = el('ac-types-retour'); if (r) r.onclick = function () { if (window.TMAccueilAnime) TMAccueilAnime.vue('menu', true); };
    var imp = document.querySelector('.ac-importer'), f = el('ac-importer-fichiers');
    if (imp && f) {
      imp.onclick = function () { f.click(); };
      // Point 168 (habillage 11) : série ouverte → « Inclure dans la série en cours » ou « Hors série » d'abord.
      f.onchange = function () { var l = Array.prototype.slice.call(f.files || []); f.value = ''; if (l.length && window.TMSeries) TMSeries.importerDepuisMenu(l); };
      // Fichiers glissés sur le bouton : même chose.
      imp.addEventListener('dragover', function (ev) { var tp = ev.dataTransfer && ev.dataTransfer.types; if (!tp || Array.prototype.indexOf.call(tp, 'Files') < 0) return; ev.preventDefault(); imp.classList.add('eq-dropping'); });
      imp.addEventListener('dragleave', function () { imp.classList.remove('eq-dropping'); });
      imp.addEventListener('drop', function (ev) {
        var l = Array.prototype.slice.call((ev.dataTransfer && ev.dataTransfer.files) || []); if (!l.length) return;
        ev.preventDefault(); ev.stopPropagation(); imp.classList.remove('eq-dropping'); if (window.TMSeries) TMSeries.importerDepuisMenu(l);
      });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  return { majSeries: majSeries, choisirType: choisirType, choix: function () { return choix; } };
})();
