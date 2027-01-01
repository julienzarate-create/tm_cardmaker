// ============================================================
// Flux de création de séries (A3, 22 décembre 2026) : MÉMOIRE DU NAVIGATEUR
//  - Paramètres : jauge discrète de la place utilisée par le site (cartes, illustrations, propositions).
//  - Alerte bien visible en haut de l'écran, seulement si un enregistrement échoue ou si la limite approche (avant, un échec
//    n'était écrit que dans la console).
// ============================================================
(function () {
  'use strict';
  var LIMITE = 0.9, RESTE_MIN = 150 * 1048576;   // alerte : plus de 90 % utilisés, ou moins de 150 Mo libres
  var _genre = null, _ferme = false;
  function mesurer() {
    if (!navigator.storage || !navigator.storage.estimate) return Promise.resolve(null);
    return navigator.storage.estimate().then(function (e) { return e && e.quota > 0 ? { utilise: e.usage || 0, total: e.quota } : null; }, function () { return null; });
  }
  function taille(o) { var m = o / 1048576; return m >= 1024 ? (m / 1024).toFixed(1).replace('.', ',') + ' Go' : m >= 10 ? Math.round(m) + ' Mo' : m.toFixed(1).replace('.', ',') + ' Mo'; }
  function serree(m) { return !!m && (m.utilise / m.total > LIMITE || m.total - m.utilise < RESTE_MIN); }

  // ---------- Alerte ----------
  function alerte(genre, texte) {
    if (_genre === 'echec' && genre !== 'echec') return;
    _genre = genre;
    var a = document.getElementById('memoire-alerte');
    if (!a) {
      a = document.createElement('div'); a.id = 'memoire-alerte'; a.setAttribute('role', 'alert');
      a.innerHTML = '<span></span><button type="button" data-m="cartes">Ouvrir « Mes cartes »</button><button type="button" data-m="fermer" title="Fermer">✕</button>';
      a.onclick = function (ev) {
        var b = ev.target.closest('[data-m]'); if (!b) return;
        if (b.getAttribute('data-m') === 'cartes' && window.TMCartes) TMCartes.ouvrir();
        else { retirer(); _ferme = genre !== 'echec'; }
      };
      document.body.appendChild(a);
    }
    a.className = genre; a.firstChild.textContent = texte;
  }
  function retirer() { _genre = null; var a = document.getElementById('memoire-alerte'); if (a) a.remove(); }
  // Une écriture a échoué : carte, image ou réglage.
  function echec(e, quoi) {
    var plein = /quota/i.test(((e && e.name) || '') + ' ' + ((e && e.message) || ''));
    alerte('echec', (quoi === 'image' ? 'L’illustration de cette carte n’a pas pu être enregistrée' : 'La dernière modification n’a pas pu être enregistrée') +
      (plein ? ' : la mémoire du navigateur est pleine. ' : ' dans la mémoire du navigateur. ') +
      'Enregistre tout de suite la carte sur ton ordinateur (Fichier, Exporter en RAW)' + (plein ? ', puis supprime des cartes déjà exportées dans « Mes cartes ».' : '.'));
  }
  function reussi() { if (_genre === 'echec') retirer(); surveiller(); }
  var _n = 0;
  function surveiller(tout_de_suite) {
    if (!tout_de_suite && (_n = (_n + 1) % 15) !== 1) return;
    mesurer().then(function (m) {
      if (!serree(m)) { if (_genre === 'limite') retirer(); return; }
      if (!_ferme) alerte('limite', 'La mémoire du navigateur est presque pleine : ' + taille(m.utilise) + ' utilisés sur ' + taille(m.total) + '. Exporte tes cartes terminées en RAW, puis supprime-les de « Mes cartes ».');
    });
  }

  // ---------- Jauge de Paramètres ----------
  // Audit A3 (31 décembre 2026) : « stockage persistant ». Sans cette demande, un navigateur a le droit d'effacer « Mes cartes » quand le
  // disque de l'ordinateur est presque plein. Une seule demande au démarrage (sans fenêtre dans Chrome et Edge) ; Paramètres dit le résultat.
  // null = le navigateur ne sait pas répondre.
  var _protege = null;
  function proteger() {
    var st = navigator.storage; if (!st || !st.persisted) return Promise.resolve(null);
    return st.persisted().then(function (ok) { return ok || !st.persist ? ok : st.persist(); }).then(function (ok) { _protege = !!ok; return _protege; }, function () { return null; });
  }
  function ligneProtection() {
    return '<div class="smod-label" id="memoire-protection">' + (_protege === true ? '🔒 Protection active : ce navigateur n’effacera pas « Mes cartes » tout seul, même si le disque est presque plein.'
      : _protege === false ? '⚠ Protection non accordée par ce navigateur : il pourrait effacer « Mes cartes » si le disque de l’ordinateur devenait presque plein. Tes fichiers RAW et ton dossier de sauvegarde ne risquent rien.'
      : 'Ce navigateur ne dit pas s’il protège « Mes cartes » contre un effacement automatique.') + '</div>';
  }
  function jauge() {
    var host = document.getElementById('stab-params'); if (!host) return;
    var d = document.getElementById('memoire-section');
    if (!d) { d = document.createElement('div'); d.className = 'smod-section'; d.id = 'memoire-section'; host.appendChild(d); }
    mesurer().then(function (m) {
      if (!m) { d.innerHTML = '<div class="smod-section-title">Mémoire du navigateur</div><div class="smod-label">Ce navigateur ne dit pas combien de place est utilisée.</div>' + ligneProtection(); return; }
      var p = Math.min(100, m.utilise / m.total * 100);
      d.innerHTML = '<div class="smod-section-title">Mémoire du navigateur</div><div class="mem-jauge' + (serree(m) ? ' pleine' : '') + '"><i style="width:' + Math.max(1, p).toFixed(1) + '%"></i></div>' +
        '<div class="smod-label">' + taille(m.utilise) + ' utilisés sur ' + taille(m.total) + ' (' + (p < 1 ? 'moins de 1' : Math.round(p)) + ' %) pour « Mes cartes », les illustrations et les propositions.</div>' + ligneProtection();
    });
  }
  function init() {
    jauge(); proteger().then(jauge);
    var b = document.getElementById('settings-btn'); if (b) b.addEventListener('click', jauge);
    setTimeout(function () { surveiller(true); }, 5000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.TMMemoire = { echec: echec, reussi: reussi, mesurer: mesurer, jauge: jauge, surveiller: surveiller, proteger: proteger, protege: function () { return _protege; } };
})();
