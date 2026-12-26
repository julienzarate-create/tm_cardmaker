// Point 499 (26 décembre 2026) : SAUVEGARDE DE LA PAGE, petit bloc de l'onglet « Fichier », à part des exports.
//  - « Sauvegarder maintenant » écrit la carte en cours dans « Mes cartes » et, s'il y en a un, dans le dossier de backup.
//  - Une ligne dit en permanence où on en est : « Tout est enregistré à 14:32 », ou en orange ce qui attend encore.
//  - TMSauvegarde.manque() : ce qui n'est pas encore écrit ('' = rien). js/mes-cartes.js s'en sert à la fermeture de l'onglet.
(function () {
  'use strict';
  if (window.TM_COULISSES) return;
  var enCours = false;
  function el(id) { return document.getElementById(id); }
  function deux(n) { return (n < 10 ? '0' : '') + n; }
  function heure(ms) { var d = new Date(ms); return deux(d.getHours()) + ':' + deux(d.getMinutes()); }
  function copies() { return window.TMBackup && TMBackup.nom() ? TMBackup.attente().length : 0; }
  function manque() {
    var s = TMCartes.sauvegarde(), n = copies(), l = [];
    if (s.ratee) l.push('la carte n’a pas pu être écrite dans « Mes cartes »'); else if (s.attente) l.push('la carte en cours');
    if (n) l.push(n > 1 ? n + ' copies de backup' : 'une copie de backup');
    return l.join(', ');
  }
  function maj() {
    var e = el('sauve-etat'), b = el('btn-sauver-page'); if (!e) return;
    var m = manque(), q = TMCartes.sauvegarde().quand;
    var t = m ? 'Enregistrement en attente : ' + m : q ? 'Tout est enregistré à ' + heure(q) : 'Rien à enregistrer pour l’instant';
    if (e.textContent !== t) e.textContent = t;
    e.classList.toggle('attente', !!m);
    b.disabled = enCours; b.textContent = enCours ? 'Sauvegarde…' : 'Sauvegarder maintenant';
  }
  function sauver() {
    if (enCours) return Promise.resolve();
    enCours = true; maj();
    if (!layerToDrag) autoSaveImmediately();
    // L'accès au dossier se demande d'abord : le navigateur ne l'accepte que juste après un clic.
    return (window.TMBackup ? TMBackup.autoriser() : Promise.resolve()).then(function () { return TMCartes.enregistrer(true); }).then(function () { return TMCartes.lire(TMCartes.courante()); }).then(function (fiche) {
      return window.TMBackup ? TMBackup.copier(fiche) : null;
    }).catch(function (e) { console.warn('[TM]', e); }).then(function () {
      enCours = false; maj();
      TMErgo.toast(el('sauve-etat').textContent + '.');
    });
  }
  function init() {
    var n = el('num-bloc'); if (!n || el('sauve-bloc')) return;
    var d = document.createElement('div'); d.id = 'sauve-bloc';
    d.innerHTML = '<div class="sauve-titre">Sauvegarde de la page</div><button type="button" class="btn" id="btn-sauver-page" title="Écrit la carte en cours dans « Mes cartes », et dans le dossier de backup s’il y en a un (Alt + S)">Sauvegarder maintenant</button><div id="sauve-etat" role="status"></div>';
    n.parentNode.insertBefore(d, n.nextSibling);
    el('btn-sauver-page').onclick = sauver;
    document.addEventListener('tm-mes-cartes', maj);
    setInterval(maj, 1000); maj();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.TMSauvegarde = { sauver: sauver, manque: manque, maj: maj };
})();
