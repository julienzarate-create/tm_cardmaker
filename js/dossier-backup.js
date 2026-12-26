// Point 317 (24 décembre 2026) : le DOSSIER DE BACKUP. Choisi une fois dans Paramètres › Enregistrement (Chrome et Edge). Chaque fois
// qu'une carte passe en « Carte validée » (coche verte, export, optimisation…), une copie de l'image et du RAW y est écrite, telle que
// la carte était à cet instant : CARTE_B79_Titre_2026-12-24_13h39m05.png et RAW_B79_Titre_2026-12-24_13h39m05.png.
//  - Jamais d'écrasement : revalider une carte crée deux nouveaux fichiers.
//  - Rien ne se perd en silence : une copie pas encore écrite reste dans la liste d'attente (gardée même si la page se ferme) et un
//    bandeau dit ce qui bloque, avec le bouton « Reconnecter le dossier de backup » si le navigateur a retiré l'autorisation.
//  - Les cartes sont dessinées par la copie cachée du site (js/coulisses.js), qui ne peut rien modifier.
(function () {
  'use strict';
  if (window.TM_COULISSES) return;
  var LS_NOM = 'tm_backup_dossier', LS_ATTENTE = 'tm_backup_attente', CLE = 'backup', DESSIN_MS = 60000;
  var aRemplacer = [];   // point 477 : copies faites mais différentes de la carte : [{ c, noms: [image, raw] }]
  var fiches = {}, enCours = false, encore = false, dossier = null;   // fiches : version exacte à la validation, par copie en attente
  function $(id) { return document.getElementById(id); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { console.warn('[TM]', e); } }
  function nomDossier() { return lsGet(LS_NOM); }
  function possible() { return TMNum.disque.possible(); }
  function pl(n, un, plusieurs) { return n > 1 ? n + ' ' + plusieurs : un; }

  // ---------- Copies en attente : [{ id, quand, nom }] ----------
  function attente() { try { var l = JSON.parse(lsGet(LS_ATTENTE) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  function garderAttente(l) { lsSet(LS_ATTENTE, l.length ? JSON.stringify(l) : null); }
  function cle(c) { return c.id + '@' + c.quand; }
  function retirer(c) { delete fiches[cle(c)]; garderAttente(attente().filter(function (x) { return cle(x) !== cle(c); })); }
  function deux(n) { return (n < 10 ? '0' : '') + n; }
  function suffixe(quand) { var d = new Date(quand); return '_' + d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate()) + '_' + deux(d.getHours()) + 'h' + deux(d.getMinutes()) + 'm' + deux(d.getSeconds()); }

  function validee(fiche) { if (nomDossier() && fiche) mettreEnAttente(fiche); }
  function mettreEnAttente(fiche) {
    var c = { id: fiche.id, quand: Date.now(), nom: [TMNum.codePour(fiche.serie, fiche.num), fiche.titre].filter(Boolean).join(' ') || 'carte sans titre' };
    fiches[cle(c)] = fiche; garderAttente(attente().concat(c));
    ecrireTout();
  }

  // Point 499 : « Sauvegarder maintenant » copie aussi la carte en cours, validée ou non. La même version n'est pas copiée deux fois.
  var copiees = {}, fins = [];   // copiees : empreinte de la dernière version copiée, par carte ; fins : à prévenir quand tout est écrit
  function copier(fiche) {
    if (!nomDossier() || !fiche) return Promise.resolve();
    if (copiees[fiche.id] !== fiche.h) mettreEnAttente(fiche); else if (attente().length) ecrireTout();
    return new Promise(function (ok) { if (enCours) fins.push(ok); else ok(); });
  }

  // ---------- Écriture ----------
  function erreur(message, genre) { var e = new Error(message); e.genre = genre; return e; }
  function traduire(e) {
    var n = e && e.name;
    if (e && e.genre) return e;
    if (n === 'NotAllowedError' || n === 'SecurityError') return erreur('', 'permission');
    if (n === 'NotFoundError') return erreur('', 'introuvable');
    if (n === 'QuotaExceededError') return erreur('le disque est plein', 'disque');
    return erreur(e && e.message || String(e), 'carte');
  }
  function lireDossier() { return dossier ? Promise.resolve(dossier) : TMNum.disque.lire(CLE).then(function (d) { if (!d) throw erreur('', 'introuvable'); dossier = d; return d; }); }
  function autorise(d) { return d.queryPermission({ mode: 'readwrite' }).then(function (p) { if (p !== 'granted') throw erreur('', 'permission'); return d; }); }
  function existe(d, nom) { return d.getFileHandle(nom).then(function () { return true; }, function (e) { if (e && e.name === 'NotFoundError') return false; if (e && e.name === 'TypeMismatchError') return true; throw e; }); }
  // Les deux fichiers portent le même nom libre ; _2, _3… si la même seconde a déjà servi.
  function nomLibre(d, r, s, k) {
    var v = s + (k > 1 ? '_' + k : '');
    return Promise.all([existe(d, r.nom + v + '.png'), existe(d, r.nomRaw + v + '.png')]).then(function (l) { return l[0] || l[1] ? nomLibre(d, r, s, k + 1) : v; });
  }
  // Un dossier supprimé donne la même erreur qu'un fichier absent : on vérifie en le lisant.
  function present(d) { return d.keys().next().then(function () { return d; }); }
  function delai(p) { var t; return Promise.race([p, new Promise(function (ok, ko) { t = setTimeout(function () { ko(new Error('le dessin de la carte est trop long')); }, DESSIN_MS); })]).finally(function () { clearTimeout(t); }); }

  function ecrireTout() {
    if (enCours) { encore = true; return; }
    if (!nomDossier() || !attente().length) return;
    enCours = true; encore = false;
    var cadre = null, faites = [], ratees = [], alertes = [], diffs = [];
    function coulisses() { return cadre ? Promise.resolve(cadre) : TMExportSerie.ouvrirCoulisses(function (f) { cadre = f; }).catch(function (e) { cadre = null; throw e; }); }
    function fermer() { if (cadre) cadre.remove(); cadre = null; }
    function dessin(c) { return coulisses().then(function (f) { return delai(f.contentWindow.TMCoulisses.rendre(c.id, fiches[cle(c)])); }); }
    function une(d, vues) {
      var c = attente().filter(function (x) { return vues.indexOf(cle(x)) < 0; })[0];
      if (!c) return null;
      vues.push(cle(c)); var noms;
      return finExport().then(function () { return dessin(c).catch(function () { fermer(); return dessin(c); }); }).then(function (r) {
        return autorise(d).then(present).then(function () { return nomLibre(d, r, suffixe(c.quand), 1); }).then(function (v) {
          noms = [r.nom + v + '.png', r.nomRaw + v + '.png'];
          return TMNum.disque.ecrire(d, noms[0], r.image).then(function () { return TMNum.disque.ecrire(d, noms[1], r.raw); });
        }).then(function () { if (fiches[cle(c)]) copiees[c.id] = fiches[cle(c)].h; retirer(c); faites.push(c); if (differe(r)) diffs.push({ c: c, noms: noms }); r.alertes.forEach(function (a) { alertes.push(c.nom + ' : ' + a); }); });
      }).catch(function (e) {
        e = traduire(e); console.warn('[TM] copie de backup non écrite', e);
        if (e.genre !== 'carte') throw e;
        ratees.push(c.nom + ' : ' + e.message);
      }).then(function () { return une(d, vues); });
    }
    // Un seul onglet écrit à la fois : la liste d'attente est commune à tous les onglets du site.
    function seul(f) { return navigator.locks ? navigator.locks.request('tm-backup', f) : f(); }
    seul(function () { return lireDossier().then(autorise).then(present).then(function (d) { return une(d, []); }); }).then(function () {
      if (ratees.length) bandeau('carte', ratees.join(' ; '));
      else if (alertes.length) { aRemplacer = diffs; bandeau('alerte', alertes.join(' ; ')); }
      else masquer();
      if (faites.length) TMErgo.toast((faites.length > 1 ? faites.length + ' cartes copiées' : faites[0].nom + ' : image et RAW copiés') + ' dans le dossier de backup « ' + nomDossier() + ' ».');
    }, function (e) { e = traduire(e); bandeau(e.genre, e.message); }).then(function () { fermer(); enCours = false; if (encore) ecrireTout(); if (!enCours) fins.splice(0).forEach(function (f) { f(); }); });
  }
  // Point 477 : « Remplacer la copie par la carte de la bande » : les deux mêmes fichiers sont récrits d'après la carte telle qu'elle est
  // maintenant dans la bande, puis comparés à nouveau. C'est le seul cas où un fichier du dossier est récrit, et toujours sur un clic.
  function differe(r) { return r.alertes.some(function (a) { return /différent de la carte/.test(a); }); }
  function remplacer() {
    var liste = aRemplacer.slice(), cadre = null, alertes = []; if (!liste.length || enCours) return Promise.resolve();
    enCours = true; masquer(); TMErgo.toast('Copie de backup en cours de remplacement…');
    function une(d) {
      var x = liste[0]; if (!x) return null;
      return delai(cadre.contentWindow.TMCoulisses.rendre(x.c.id)).then(function (r) {
        return TMNum.disque.ecrire(d, x.noms[0], r.image).then(function () { return TMNum.disque.ecrire(d, x.noms[1], r.raw); }).then(function () {
          liste.shift(); if (!differe(r)) aRemplacer = aRemplacer.filter(function (y) { return y !== x; });
          r.alertes.forEach(function (a) { alertes.push(x.c.nom + ' : ' + a); }); return une(d);
        });
      });
    }
    var n = liste.length;
    return (window.TMCartes ? TMCartes.enregistrer(true) : Promise.resolve()).then(finExport).then(function () { return TMExportSerie.ouvrirCoulisses(function (f) { cadre = f; }); }).then(lireDossier).then(autorise).then(present).then(une).then(function () {
      if (alertes.length) bandeau('alerte', alertes.join(' ; ')); else TMErgo.toast(n > 1 ? n + ' copies remplacées par les cartes de la bande.' : 'Copie remplacée par la carte de la bande.');
    }).catch(function (e) { e = traduire(e); bandeau(e.genre, e.message); }).then(function () { if (cadre) cadre.remove(); enCours = false; if (encore) ecrireTout(); });
  }
  // Un export de série en cours passe d'abord (une seule copie cachée au travail).
  function finExport() { return new Promise(function (ok) { (function b() { if (TMExportSerie.enCours()) setTimeout(b, 500); else ok(); })(); }); }

  // ---------- Bandeau ----------
  function masquer() { var b = $('backup-alerte'); if (b) b.remove(); }
  function bandeau(genre, detail) {
    var n = attente().length, nom = '« ' + (nomDossier() || '') + ' »', suite = n ? ' ' + pl(n, '1 carte validée attend sa copie.', 'cartes validées attendent leur copie.') : '';
    var t = {
      permission: ['Le navigateur a coupé l’accès au dossier de backup ' + nom + '.' + suite, [['reconnecter', 'Reconnecter le dossier de backup']]],
      introuvable: ['Le dossier de backup ' + nom + ' est introuvable : déplacé, supprimé, ou disque débranché.' + suite, [['reconnecter', 'Réessayer'], ['choisir', 'Choisir un autre dossier']]],
      disque: ['Copie de backup impossible : ' + detail + '.' + suite, [['reconnecter', 'Réessayer'], ['choisir', 'Choisir un autre dossier']]],
      carte: ['Copie de backup non faite. ' + detail + '.', [['reconnecter', 'Réessayer']]],
      alerte: ['Copie de backup faite, mais à regarder. ' + detail + '.', aRemplacer.length ? [['remplacer', aRemplacer.length > 1 ? 'Remplacer les copies par les cartes de la bande' : 'Remplacer la copie par la carte de la bande']] : []]
    }[genre];
    masquer();
    var b = document.createElement('div'), s = document.createElement('span'); b.id = 'backup-alerte'; b.setAttribute('role', 'alert'); b.setAttribute('data-genre', genre);
    s.textContent = t[0]; b.appendChild(s);
    t[1].concat([['fermer', t[1].length && genre !== 'alerte' ? 'Plus tard' : 'Fermer']]).forEach(function (x) { var k = document.createElement('button'); k.type = 'button'; k.setAttribute('data-bk', x[0]); k.textContent = x[1]; b.appendChild(k); });
    b.addEventListener('click', function (e) { var k = e.target.closest('[data-bk]'); if (k) agir(k.getAttribute('data-bk')); });
    document.body.appendChild(b);
  }
  function agir(a) {
    if (a === 'fermer') masquer(); else if (a === 'remplacer') remplacer(); else if (a === 'choisir') choisir(); else if (a === 'arreter') arreter(); else reconnecter();
  }
  // Appelé par un clic : le navigateur n'accepte de reposer sa question qu'à ce moment-là.
  function reconnecter() {
    return lireDossier().then(function (d) { return TMNum.disque.permission(d).then(function (p) { if (p !== 'granted') throw erreur('', 'permission'); return present(d); }); }).then(function () {
      masquer(); majReglage(); if (attente().length) ecrireTout(); else TMErgo.toast('Dossier de backup « ' + nomDossier() + ' » reconnecté.');
    }).catch(function (e) { e = traduire(e); bandeau(e.genre, e.message); });
  }

  // ---------- Paramètres › Enregistrement ----------
  function choisir() {
    if (!possible()) { TMDialogue.alerte('Le dossier de backup ne marche que dans Chrome ou Edge, sur ordinateur.'); return Promise.resolve(); }
    return window.showDirectoryPicker({ id: 'tm-backup', mode: 'readwrite' }).then(function (d) {
      return TMNum.disque.garder(CLE, d).then(function () { return TMNum.disque.lire(CLE); }).then(function (lu) {
        dossier = d; lsSet(LS_NOM, d.name); masquer(); majReglage();
        if (!lu) TMDialogue.alerte('Le navigateur n’a pas pu retenir ce dossier : il faudra le choisir à nouveau à la prochaine ouverture du site.');
        ecrireTout();
      });
    }).catch(function (e) { if (!e || e.name !== 'AbortError') TMDialogue.alerte('Dossier impossible à utiliser : ' + (e && e.message || e)); });
  }
  function arreter() { dossier = null; fiches = {}; lsSet(LS_NOM, null); garderAttente([]); TMNum.disque.garder(CLE, null); masquer(); majReglage(); }
  function majReglage() {
    var n = nomDossier(), s = $('backup-nom'), b = $('btn-backup'), x = $('btn-backup-stop'); if (!s) return;
    s.textContent = !possible() ? 'Chrome ou Edge seulement' : n ? TMNum.cheminTexte(n) : 'Aucun dossier'; b.textContent = n ? 'Changer…' : 'Choisir…'; b.disabled = !possible(); x.style.display = n ? '' : 'none';
  }

  // Le navigateur ne redonne l'accès au dossier que sur un clic : demandé ici, avant d'enregistrer.
  function autoriser() { return nomDossier() && possible() ? lireDossier().then(TMNum.disque.permission).catch(function (e) { console.warn('[TM]', e); }) : Promise.resolve(); }

  function init() {
    majReglage();
    var b = $('btn-backup'), x = $('btn-backup-stop'); if (b) b.onclick = function () { choisir(); }; if (x) x.onclick = arreter;
    document.addEventListener('tm-carte-validee', function (e) { validee(e.detail); });
    // À l'ouverture du site : l'autorisation est contrôlée tout de suite, et les copies restées en attente repartent.
    if (nomDossier() && possible()) lireDossier().then(autorise).then(present).then(ecrireTout).catch(function (e) { e = traduire(e); bandeau(e.genre, e.message); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.TMBackup = { choisir: choisir, reconnecter: reconnecter, arreter: arreter, attente: attente, enCours: function () { return enCours; }, nom: nomDossier, copier: copier, autoriser: autoriser, majReglage: majReglage };
})();
