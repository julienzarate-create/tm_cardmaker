// Point 296 (23 décembre 2026) : « Enregistrer toutes les cartes de la série » et « Exporter (n) » EN COULISSES. Les cartes sont
// dessinées dans une copie cachée du site (js/coulisses.js) : la carte affichée ne bouge pas et on continue à travailler.
//  - Série : les deux dossiers (images, RAW) sont demandés au début, puis chaque fichier y est écrit directement, sans ZIP
//    (Chrome et Edge). Les deux derniers dossiers choisis sont reproposés.
//  - Navigateur sans accès aux dossiers : deux ZIP (SERIE_B_IMAGES.zip et SERIE_B_RAW.zip), comme avant.
//  - Une carte signalée par le bilan perd sa coche verte (point 327) : on la regarde, on la valide, et elle n'est plus signalée tant
//    qu'elle ne change pas (fiche de « Mes cartes » : champ facultatif valideSig).
//  - Point 336 : la liste « À regarder » (une ligne par carte) reste là tant qu'elle n'est pas fermée : pendant la navigation, après F5
//    (`tm_bilan_serie` dans ce navigateur, affichée réduite), et après un autre export pour les cartes qu'il n'a pas refaites. Ses
//    cartes portent un « ! » dans la bande (js/series.js), retiré quand la carte est validée.
//  - Point 343 : sous le résultat, une phrase dit QUOI FAIRE (« Rien à faire, tu peux fermer », ou quoi vérifier).
//  - La copie cachée est toujours de la même version que la page (point 327).
//  - Le contenu des cartes gardées n'est jamais modifié par l'export. Un fichier déjà présent n'est jamais remplacé sans réponse.
(function () {
  'use strict';
  var DEMARRAGE_MS = 60000, CARTE_MS = 60000, enCours = null;   // enCours : { annule, arreter } pendant un export
  function el(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pl(n, mot) { return n + ' ' + mot + (n > 1 ? 's' : ''); }
  function C() { return window.TMCartes; }
  function nomDe(c) { return ([TMNum.codePour(c.serie, c.num), c.titre].filter(Boolean).join(' ')) || 'carte sans titre'; }
  function avecDelai(p, ms, message) { var t; return Promise.race([p, new Promise(function (ok, ko) { t = setTimeout(function () { ko(new Error(message)); }, ms); })]).finally(function () { clearTimeout(t); }); }

  // ---------- La copie cachée ----------
  // Point 327, vraie cause des alertes qui revenaient : le navigateur garde la page quelques minutes, et il la garde À PART pour un cadre
  // caché. Après une mise à jour du site, F5 (même Ctrl + F5) ne rechargeait que la page : la copie cachée tournait encore avec
  // l'ANCIEN code. L'adresse porte donc le tampon de version de la page (tests/outils/version.js), contrôlé à l'arrivée.
  function version(d) { var s = d.querySelector('script[src*="js/coulisses.js"]'); return s ? (s.getAttribute('src').split('?v=')[1] || '') : ''; }
  function ouvrirCoulisses(creee) {
    var f = document.createElement('iframe'); creee(f); f.id = 'tm-coulisses'; f.title = 'Dessin des cartes en coulisses';
    f.setAttribute('inert', ''); f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
    f.style.cssText = 'position:fixed;left:0;top:0;width:1600px;height:1000px;border:0;visibility:hidden;pointer-events:none;z-index:-1';
    return avecDelai(new Promise(function (ok, ko) {
      f.onload = function () { var w = f.contentWindow; if (!w || !w.TMCoulisses) { ko(new Error('le site ne s’est pas chargé en entier')); return; }
        if (version(w.document) !== version(document)) { ko(new Error('le site vient d’être mis à jour : recharge la page (F5), puis recommence')); return; } w.TMCoulisses.pret().then(function () { ok(f); }, ko); };
      f.src = location.pathname + '?v=' + version(document); document.body.appendChild(f);
    }), DEMARRAGE_MS, 'la préparation est trop longue').catch(function (e) { f.remove(); throw e; });
  }

  // ---------- Avancement et résultat ----------
  function panneau() {
    var p = el('export-serie');
    if (!p) {
      p = document.createElement('div'); p.id = 'export-serie'; document.body.appendChild(p);
      p.addEventListener('click', function (e) {
        var b = e.target.closest('[data-es]'); if (!b) return;
        var a = b.getAttribute('data-es'), id = b.getAttribute('data-id');
        if (a === 'annuler') { if (enCours) enCours.arreter(); }
        else if (a === 'fermer') { noter(null); p.remove(); }
        else if (a === 'plier') { bilan.plie = !bilan.plie; noter(bilan); afficher(); }
        else if (a === 'liste') telecharger(new Blob(['\ufeff' + enTexte()], { type: 'text/plain' }), 'CARTES_A_REGARDER.txt');
        else if (a === 'ouvrir') { bilan.vue = id; noter(bilan); afficher(); TMSeries.ouvrirDepuisBilan(id); }
      });
    }
    return p;
  }
  function avancer(n, total, texte) {
    var p = panneau();
    if (!p.querySelector('.es-barre')) p.innerHTML = '<b></b><div class="es-carte"></div><div class="tm-chrono"></div><div class="es-barre" role="progressbar" aria-valuemin="0"><i></i></div><button type="button" class="btn btn-g" data-es="annuler">Annuler</button>';
    p.className = ''; p.querySelector('b').textContent = n ? 'Carte ' + n + ' sur ' + total : 'Préparation…'; p.querySelector('.es-carte').textContent = texte || '';
    var b = p.querySelector('.es-barre'); b.setAttribute('aria-valuemax', total); b.setAttribute('aria-valuenow', Math.max(0, n - 1)); b.firstChild.style.width = Math.round(100 * Math.max(0, n - 1) / total) + '%';
  }
  // ---------- Bilan gardé (point 336) ----------
  // bilan : { titre, lignes, erreurs: [{ id, nom, texte, ok }], plie, vue } ; id absent = simple phrase, ok = carte validée depuis.
  var LS_BILAN = 'tm_bilan_serie', bilan = null;
  function noter(b) { bilan = b; lsSet(LS_BILAN, b && b.erreurs.length ? JSON.stringify(b) : null); if (window.TMSeries) TMSeries.majBande(); }
  function aRegarder() { return bilan ? bilan.erreurs.filter(function (x) { return !x.ok; }) : []; }
  // Raison à montrer sur la vignette d'une carte ('' = rien à signaler).
  function alerte(id) { var x = aRegarder().filter(function (e) { return e.id === id; })[0]; return x ? x.texte : ''; }
  function enTexte() { return [bilan.titre].concat(bilan.lignes, ['', 'À regarder :'], bilan.erreurs.map(function (x) { return '- ' + (x.nom ? x.nom + ' : ' : '') + x.texte + (x.ok ? ' (validée depuis)' : ''); })).join('\r\n') + '\r\n'; }
  // res : résultat de dessiner(). Une ligne par carte ; les cartes signalées avant et pas refaites cette fois restent dans la liste.
  function resultat(titre, lignes, res) {
    var l = [];
    res.erreurs.forEach(function (x) { var d = x.id && l.filter(function (y) { return y.id === x.id; })[0]; if (d) d.texte += ' ; ' + x.texte.replace(/^enregistrée, mais /, ''); else l.push({ id: x.id, nom: x.nom, texte: x.texte }); });
    noter({ titre: titre, lignes: lignes, erreurs: l.concat(aRegarder().filter(function (x) { return x.id && res.vues.indexOf(x.id) < 0; })) });
    afficher();
  }
  // Point 343 : la phrase « quoi faire maintenant ». Une carte signalée a perdu sa coche verte (dessiner) ; son fichier existe quand même,
  // sauf si le texte ne commence pas par « enregistrée ».
  function quoiFaire() {
    var l = aRegarder(), ratees = l.filter(function (x) { return !/^enregistrée/.test(x.texte); }).length, vues = l.length - ratees, t = [];
    if (!bilan.erreurs.length) return /annulé|Aucun/.test(bilan.titre) ? '' : 'Rien à faire, tu peux fermer.';
    if (!l.length) return 'Tout est validé, tu peux fermer. Si tu as corrigé une carte depuis, relance l’enregistrement pour refaire son fichier.';
    if (vues) t.push((vues > 1 ? 'Ces ' + vues + ' cartes sont enregistrées, mais le site a un doute : elles ont' : 'Cette carte est enregistrée, mais le site a un doute : elle a') + ' perdu ' + (vues > 1 ? 'leur' : 'sa') + ' coche verte. Clique sur ' + (vues > 1 ? 'chacune' : 'son nom') + ' et regarde. Rien ne te gêne : clique « Valider la carte », c’est fini. Sinon, corrige, valide et relance l’enregistrement.');
    if (ratees) t.push((ratees > 1 ? ratees + ' lignes disent' : 'Une ligne dit') + ' qu’un fichier n’a pas été enregistré : relance l’enregistrement après avoir regardé la raison.');
    return t.join(' ');
  }
  function afficher() {
    var p = panneau(), quoi = quoiFaire(), l = bilan.erreurs, n = aRegarder().length;
    if (l.length && bilan.plie) {
      p.className = 'plie' + (n ? ' erreur' : ' fini');
      p.innerHTML = '<button type="button" class="es-deplier" data-es="plier" title="Afficher la liste">' + (n ? pl(n, 'carte') + ' à regarder' : 'Cartes à regarder : tout est validé') + '</button>'; return;
    }
    p.className = n ? 'erreur' : 'fini';
    p.innerHTML = '<div role="' + (n ? 'alert' : 'status') + '"><b>' + esc(bilan.titre) + '</b>' + bilan.lignes.map(function (t) { return '<div>' + esc(t) + '</div>'; }).join('') +
      (quoi ? '<p class="es-quoi">' + esc(quoi) + '</p>' : '') +
      (l.length ? '<div class="es-erreurs"><b>À regarder (' + n + ')</b><ul>' + l.map(function (x) {
        var t = (x.nom ? '<b>' + esc(x.nom) + '</b> : ' : '') + '<span>' + esc(x.texte) + '</span>' + (x.ok ? ' <em>✓ validée</em>' : '');
        return '<li' + (x.ok ? ' class="ok"' : '') + '>' + (x.id ? '<button type="button" class="es-ouvrir' + (bilan.vue === x.id ? ' vue' : '') + '" data-es="ouvrir" data-id="' + esc(x.id) + '" title="Ouvre la carte dans l’éditeur (la liste reste là)">' + t + '</button>' : t) + '</li>';
      }).join('') + '</ul></div>' : '') + '</div><div class="es-actions">' +
      (l.length ? '<small>« Fermer » efface la liste, « Réduire » la garde dans un coin, « Enregistrer la liste » en fait un fichier texte.</small>' : '') +
      (l.length ? '<button type="button" class="btn btn-g" data-es="liste" title="La même liste dans un fichier texte">Enregistrer la liste</button><button type="button" class="btn btn-g" data-es="plier">Réduire</button>' : '') +
      '<button type="button" class="btn btn-g" data-es="fermer">Fermer</button></div>';
  }
  document.addEventListener('tm-carte-validee', function (e) {
    var x = bilan && e.detail && bilan.erreurs.filter(function (y) { return y.id === e.detail.id && !y.ok; })[0]; if (!x) return;
    x.ok = true; noter(bilan); if (!enCours) afficher();
  });
  function reprendre() {
    if (window.TM_COULISSES || bilan) return;
    try { var b = JSON.parse(lsGet(LS_BILAN) || 'null'); if (b && Array.isArray(b.erreurs) && b.erreurs.length) { b.plie = true; noter(b); afficher(); } } catch (e) { console.warn('[TM]', e); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', reprendre); else reprendre();

  // Dessine les cartes l'une après l'autre ; traiter(fichiers, carte) range chaque paire de fichiers. Rend { ok, sures, erreurs, annule }
  // (sures : enregistrées ET vérifiées). Point 308 : une carte ratée, ou différente de sa vignette de « Mes cartes », est redessinée
  // une fois dans une copie toute neuve ; si ça ne suffit pas, elle est signalée.
  // Une erreur marquée « fatale » (dossier supprimé, autorisation retirée) arrête tout ; les autres passent à la carte suivante.
  // discret (« RAW de tout », avant l'envoi sur le compte) : aucune carte n'est signalée ni ne perd sa coche ; seuls les fichiers ratés comptent.
  function dessiner(cartes, traiter, discret) {
    var moi = enCours = { annule: false, arreter: null }, cadre = null, prete = false, res = { ok: 0, sures: 0, erreurs: [], vues: [], annule: false };
    var chrono = TMChrono.creer(function () { return document.querySelector('#export-serie .tm-chrono'); });   // point 587
    var arret = new Promise(function (ok) { moi.arreter = function () { moi.annule = true; ok('arret'); }; });
    function fermer() { if (cadre) cadre.remove(); cadre = null; prete = false; }   // même si elle se charge encore (annulation)
    function coulisses() { return prete ? Promise.resolve(cadre) : ouvrirCoulisses(function (f) { cadre = f; }).then(function (f) { prete = !moi.annule; return f; }); }
    function une(i) {
      if (i >= cartes.length || moi.annule) return Promise.resolve();
      var c = cartes[i];
      avancer(prete || i ? i + 1 : 0, cartes.length, nomDe(c));
      chrono.carte('', cartes.slice(i + 1).map(function () { return ''; }));
      return coulisses().catch(function (e) { e.fatale = true; throw e; }).then(function (f) {
        if (moi.annule) return;
        avancer(i + 1, cartes.length, nomDe(c));
        function dessin(cadre) { return avecDelai(cadre.contentWindow.TMCoulisses.rendre(c.id), CARTE_MS, 'le dessin de la carte est trop long').catch(function (e) { fermer(); throw e; }); }
        function encore() { if (moi.annule) return null; fermer(); avancer(i + 1, cartes.length, nomDe(c) + ' : deuxième dessin…'); return coulisses().then(function (n) { return moi.annule ? null : dessin(n); }); }
        return dessin(f).then(function (r) { return r.ecart && !discret ? encore().catch(function () { return r; }) : r; }, encore).then(function (r) {
          if (moi.annule || !r) return;
          if (discret) return traiter(r, c).then(function () { res.ok++; res.sures++; });
          if (r.ecart) r.alertes.push('sa vignette dans la bande montre autre chose ' + r.ecart + ' (vignette peut-être ancienne : ouvre la carte pour vérifier)');
          return traiter(r, c).then(function () { if (r.alertes.length) return C().devalider(c.id); }).then(function () { res.ok++; if (!r.alertes.length) res.sures++; r.alertes.forEach(function (a) { res.erreurs.push({ id: c.id, nom: nomDe(c), texte: 'enregistrée, mais ' + a }); }); });
        });
      }).catch(function (e) {
        if (moi.annule) return;
        console.warn('[TM] carte non enregistrée', e); res.erreurs.push({ id: c.id, nom: nomDe(c), texte: String(e && e.message || e) });
        if (e && e.fatale) { var reste = cartes.length - i - 1; if (reste) res.erreurs.push({ texte: 'Export arrêté : ' + pl(reste, 'carte') + ' non traitée' + (reste > 1 ? 's' : '') }); moi.fin = true; }
      }).then(function () { if (!moi.annule) res.vues.push(c.id); return moi.fin ? null : une(i + 1); });
    }
    // « Annuler » n'attend pas la fin du dessin ; l'écriture d'un fichier commencé se termine (jamais de fichier à moitié écrit).
    return Promise.race([une(0), arret]).then(function (r) { return r === 'arret' && moi.ecriture ? moi.ecriture.catch(function () {}) : null; }).then(function () { chrono.fin(); fermer(); res.annule = moi.annule; enCours = null; return res; });
  }
  function occupe() { if (!enCours) return false; TMErgo.toast('Un export est déjà en cours.'); return true; }

  // ---------- Fichiers ZIP ----------
  function octets(n, b) { return C().versOctets(b).then(function (o) { return { nom: n + '.png', octets: o }; }); }
  function unique(pris, r) { var k = 1, v = ''; while (pris.has(cle(r.nom + v)) || pris.has(cle(r.nomRaw + v))) v = '_v' + (++k); pris.add(cle(r.nom + v)); pris.add(cle(r.nomRaw + v)); return v; }
  function cle(n) { return String(n).normalize('NFC').toLowerCase(); }   // Windows ne distingue pas les majuscules
  // Point 308 : le bilan ne dit « vérifiées » que pour les cartes dont tous les contrôles ont réussi.
  function titreFin(res, total) {
    if (res.annule) return 'Export annulé';
    var s = res.sures > 1 ? 's' : '';
    return res.sures === total ? pl(total, 'carte') + ' enregistrée' + s + ' et vérifiée' + s : (res.sures || 'Aucune') + (res.sures ? ' carte' + s : ' carte') + ' sur ' + total + ' enregistrée' + s + ' et vérifiée' + s;
  }
  // Un seul ZIP (images, RAW, planche A4), ou deux (separes) : NOM_IMAGES.zip et NOM_RAW.zip.
  function lancerZip(cartes, nom, planche, separes) {
    var imgs = [], raws = [], blobs = [], pris = new Set();
    return dessiner(cartes, function (r) {
      var v = unique(pris, r);
      return Promise.all([octets(r.nom + v, r.image), octets(r.nomRaw + v, r.raw)]).then(function (o) { imgs.push(o[0]); raws.push(o[1]); if (planche) blobs.push(new Blob([o[0].octets], { type: 'image/png' })); });
    }).then(function (res) {
      if (res.annule || !imgs.length) { resultat(res.annule ? 'Export annulé' : 'Aucun fichier enregistré', [], res); return res; }
      return (planche ? C().planchesA4(blobs) : Promise.resolve([])).then(function (pages) {
        if (separes) { telecharger(C().zip(imgs), nom + '_IMAGES.zip'); setTimeout(function () { telecharger(C().zip(raws), nom + '_RAW.zip'); }, 400); }
        else telecharger(C().zip(imgs.concat(raws, pages)), nom + '.zip');
        resultat(titreFin(res, cartes.length), separes ? [pl(imgs.length, 'image') + ' dans ' + nom + '_IMAGES.zip', raws.length + ' RAW dans ' + nom + '_RAW.zip'] : [pl(imgs.length, 'image') + ', ' + raws.length + ' RAW' + (pages.length ? ' et la planche A4' : '') + ' dans ' + nom + '.zip'], res);
        return res;
      });
    });
  }
  function enZip(ids, nom, planche) {
    if (occupe()) return Promise.resolve();
    return Promise.all(ids.map(function (id) { return C().lire(id); })).then(function (l) {
      l = l.filter(Boolean);
      return brouillons(l).then(function (br) { return br.length ? TMDialogue.confirmer(phraseBrouillons(br), { titre: 'Avant d’exporter', oui: 'Exporter quand même', non: 'Annuler' }) : true; }).then(function (ok) { if (ok && !occupe()) return lancerZip(l, nom, planche, false); });
    });
  }

  // ---------- Dossiers ----------
  var CLES = { images: 'serieImages', raw: 'serieRaw' };
  function noms(d) { return (async function () { var s = new Set(); for await (var k of d.keys()) s.add(cle(k.replace(/\.png$/i, ''))); return s; })(); }
  function lancerDossiers(cartes, d, dedans, remplacer) {
    // Déjà présent : remplacé seulement si c'est la réponse donnée ; deux cartes du même nom gardent chacune leur fichier.
    var pris = new Set(remplacer ? [] : dedans), nImg = 0, nRaw = 0;
    return dessiner(cartes, function (r) {
      var v = unique(pris, r);
      var p = TMNum.disque.ecrire(d.images, r.nom + v + '.png', r.image).then(function () { nImg++; return TMNum.disque.ecrire(d.raw, r.nomRaw + v + '.png', r.raw); }).then(function () { nRaw++; }).catch(function (e) {
        var n = e && e.name, x = new Error(n === 'NotFoundError' ? 'le dossier est introuvable' : n === 'NotAllowedError' ? 'le navigateur refuse l’écriture dans le dossier' : n === 'QuotaExceededError' ? 'le disque est plein' : 'fichier non écrit (' + (e && e.message || e) + ')');
        x.fatale = n === 'NotFoundError' || n === 'NotAllowedError' || n === 'QuotaExceededError'; throw x;
      });
      if (enCours) enCours.ecriture = p;
      return p;
    }).then(function (res) {
      resultat(titreFin(res, cartes.length), [pl(nImg + nRaw, 'fichier') + ' enregistré' + (nImg + nRaw > 1 ? 's' : '') + ' :', pl(nImg, 'image') + ' dans « ' + d.images.name + ' »', nRaw + ' RAW dans « ' + d.raw.name + ' »'], res);
      return res;
    });
  }
  // Fenêtre du départ : les deux dossiers, puis « Enregistrer ». Tout est demandé ici, plus rien ensuite.
  function fenetre(code, cartes) {
    var d = { images: null, raw: null }, dedans = null, o = document.createElement('div'), nv = cartes.filter(function (c) { return !c.valide; });
    o.className = 'overlay'; o.id = 'es-fenetre';
    function ligne(k, t, aide) { return '<div class="es-dossier"><div><b>' + t + '</b><small>' + aide + '</small></div><span data-nom="' + k + '"></span><button type="button" class="btn btn-g" data-choix="' + k + '">Choisir…</button></div>'; }
    o.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-label="Enregistrer toutes les cartes de la série"><h3>Enregistrer ' + (cartes.length > 1 ? 'les ' + cartes.length + ' cartes' : 'la carte') + ' de la série ' + esc(code) + '</h3>' +
      '<p>Choisis les deux dossiers, puis continue à travailler : les fichiers s’enregistrent tout seuls.</p>' +
      (nv.length ? '<p class="es-alerte">' + (nv.length === 1 ? 'La carte ' + esc(nomDe(nv[0])) + ' n’est pas validée.' : nv.length + ' cartes ne sont pas validées : ' + esc(nv.slice(0, 6).map(nomDe).join(', ')) + (nv.length > 6 ? '…' : '.')) + '</p>' : '') +
      ligne('images', 'Dossier des images', 'à imprimer, 600 DPI') + ligne('raw', 'Dossier des RAW', 'pour rouvrir les cartes') +
      '<p class="es-message" role="alert"></p><div class="mact"></div></div>';
    document.body.appendChild(o);
    brouillons(cartes).then(function (l) { if (!l.length) return; var p = document.createElement('p'); p.className = 'es-alerte'; p.textContent = phraseBrouillons(l); o.querySelector('.es-dossier').before(p); });
    function message(t) { o.querySelector('.es-message').textContent = t || ''; }
    function rendre() {
      ['images', 'raw'].forEach(function (k) { var s = o.querySelector('[data-nom="' + k + '"]'); s.textContent = d[k] ? d[k].name : 'pas encore choisi'; s.classList.toggle('vide', !d[k]); o.querySelector('[data-choix="' + k + '"]').textContent = d[k] ? 'Changer…' : 'Choisir…'; });
      var deja = dedans ? dedans.deja : 0, pret = d.images && d.raw;
      message(deja ? (deja === 1 ? '1 fichier existe déjà dans ces dossiers.' : deja + ' fichiers existent déjà dans ces dossiers.') : '');
      o.querySelector('.mact').innerHTML = '<button type="button" class="btn btn-g" data-a="annuler">Annuler</button>' + (deja ? '<button type="button" class="btn btn-g" data-a="garder" title="Les nouveaux fichiers finissent par _v2">Garder les deux</button><button type="button" class="btn btn-p" data-a="remplacer">Remplacer</button>' :
        '<button type="button" class="btn btn-p" data-a="go"' + (pret ? '' : ' disabled') + '>Enregistrer</button>');
    }
    // Autorisation d'écrire : le navigateur peut demander un nouveau clic après sa première question.
    function autoriser() {
      return ['images', 'raw'].reduce(function (p, k) { return p.then(function (ok) { return ok && TMNum.disque.permission(d[k]).then(function (x) {
        if (x === 'granted') return true; message('Le navigateur n’a pas l’autorisation d’écrire dans « ' + d[k].name + ' ». Clique encore sur « Enregistrer » et accepte, ou choisis un autre dossier.'); return false;
      }, function (e) {
        if (e && e.name === 'SecurityError') message('Clique encore une fois sur « Enregistrer » pour autoriser « ' + d[k].name + ' ».');
        else { message('Le dossier « ' + d[k].name + ' » n’est plus utilisable : choisis-le à nouveau.'); }
        return false;
      }); }); }, Promise.resolve(true));
    }
    return new Promise(function (fini) {
      function fermer(r) { o.remove(); fini(r); }
      function partir(remplacer) { fermer({ d: d, dedans: dedans.tous, remplacer: remplacer }); }
      o.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b || b.disabled) return;
        var k = b.getAttribute('data-choix'), a = b.getAttribute('data-a');
        if (k) window.showDirectoryPicker({ id: 'tm-serie-' + k, mode: 'readwrite' }).then(function (h) { d[k] = h; dedans = null; TMNum.disque.garder(CLES[k], h); rendre(); }, function (x) { if (x && x.name !== 'AbortError') message('Dossier impossible à utiliser : ' + (x.message || x)); });
        else if (a === 'annuler') fermer(null);
        else if (a === 'garder' || a === 'remplacer') partir(a === 'remplacer');
        else if (a === 'go') {
          b.disabled = true;
          autoriser().then(function (ok) {
            if (!ok) { b.disabled = false; return; }
            return Promise.all([noms(d.images), noms(d.raw)]).then(function (l) {
              var deja = 0; cartes.forEach(function (c) { if (l[0].has(cle(TMNum.nomPour('CARTE', c.serie, c.num, c.titre)))) deja++; if (l[1].has(cle(TMNum.nomPour('RAW', c.serie, c.num, c.titre)))) deja++; });
              dedans = { tous: new Set(Array.from(l[0]).concat(Array.from(l[1]))), deja: deja };
              if (deja) rendre(); else partir(false);
            });
          }).catch(function (x) { b.disabled = false; message('Dossier impossible à lire : ' + (x && x.message || x) + '. Choisis-le à nouveau.'); });
        }
      });
      rendre();
      Promise.all([TMNum.disque.lire(CLES.images), TMNum.disque.lire(CLES.raw)]).then(function (l) { d.images = d.images || l[0]; d.raw = d.raw || l[1]; if (o.isConnected && !dedans) rendre(); });
    });
  }

  // Point 491 : cartes dont l'illustration est encore un brouillon : rappelées avant l'export.
  function brouillons(cartes) { return Promise.all(cartes.map(function (c) { return C().lire(c.id); })).then(function (l) { return cartes.filter(function (c, i) { return l[i] && /"_brouillon":true/.test(l[i].json || ''); }); }, function (e) { console.warn('[TM]', e); return []; }); }
  function abrege(l) { return l.slice(0, 6).map(nomDe).join(', ') + (l.length > 6 ? '…' : '.'); }
  function phraseBrouillons(l) { return (l.length === 1 ? 'L’illustration de ' + nomDe(l[0]) + ' est encore un brouillon.' : l.length + ' illustrations sont encore des brouillons : ' + abrege(l)) + ' « Améliorer cette image », à droite de la carte, en dessine une version finie.'; }
  function phraseNonValidees(nv) { return nv.length === 1 ? 'La carte ' + nomDe(nv[0]) + ' n’est pas validée.' : nv.length + ' cartes ne sont pas validées : ' + abrege(nv); }
  function nonValidees(cartes) {
    var nv = cartes.filter(function (c) { return !c.valide; }); if (!nv.length) return Promise.resolve(true);
    return TMDialogue.confirmer(phraseNonValidees(nv) + '\nVeux-tu enregistrer quand même toute la série ?', { titre: 'Attention : cartes non validées', oui: 'Enregistrer quand même', non: 'Annuler' });
  }
  // « Enregistrer toutes les cartes de la série » : cartes = fiches de la série, dans l'ordre.
  function serie(code, cartes) {
    if (occupe()) return Promise.resolve();
    // Point 619 : des cartes ne sont pas validées : la question est posée avant tout le reste.
    if (TMNum.disque.possible()) return nonValidees(cartes).then(function (ok) { return ok && !occupe() ? fenetre(code, cartes).then(function (r) { if (r && !occupe()) return lancerDossiers(cartes, r.d, r.dedans, r.remplacer); }) : null; });
    return brouillons(cartes).then(function (br) {
      var nv = cartes.filter(function (c) { return !c.valide; }), t = [];
      if (nv.length) t.push(phraseNonValidees(nv));
      if (br.length) t.push(phraseBrouillons(br));
      return t.length ? TMDialogue.confirmer(t.join('\n') + '\nSûr de vouloir tout exporter ?', { oui: 'Tout exporter', non: 'Annuler' }) : true;
    })
      .then(function (ok) { if (ok && !occupe()) return lancerZip(cartes, 'SERIE_' + code, false, true); });
  }

  // Point 564 : « Faire une sauvegarde maintenant » (avant de supprimer une série). UN seul dossier, demandé une fois : image et RAW de
  // chaque carte y sont écrits, sans rien remplacer. Sans accès aux dossiers : un seul ZIP. Rend { complet, annule, dossier }, ou null.
  function sauvegarder(code, cartes) {
    if (occupe() || !cartes.length) return Promise.resolve(null);
    function bilan(dossier) { return function (res) { return res ? { complet: !res.annule && res.ok === cartes.length, annule: res.annule, dossier: dossier } : null; }; }
    if (!TMNum.disque.possible()) return lancerZip(cartes, 'SAUVEGARDE_SERIE_' + code, false, false).then(bilan('SAUVEGARDE_SERIE_' + code + '.zip'));
    return window.showDirectoryPicker({ id: 'tm-serie-sauvegarde', mode: 'readwrite' }).then(function (d) {
      return noms(d).then(function (dedans) { return occupe() ? null : lancerDossiers(cartes, { images: d, raw: d }, dedans, false).then(bilan(d.name)); });
    }, function (x) { if (x && x.name !== 'AbortError') TMDialogue.alerte('Dossier impossible à utiliser : ' + (x.message || x)); return null; });
  }

  // Copie de sécurité avant l'envoi sur le compte (js/compte.js) : le RAW de TOUTES les cartes, dans un seul dossier, sans rien remplacer.
  // Sans accès aux dossiers : des ZIP de 40 cartes. Rend { complet, annule, ok, total, ou }, ou null (dossier non choisi).
  function rawDeTout(cartes) {
    if (occupe() || !cartes.length) return Promise.resolve(null);
    function lancer(d, dedans) {
      var pris = new Set(dedans), lot = [], n = 0;
      function vider() { if (!lot.length) return Promise.resolve(); telecharger(C().zip(lot), 'MES_CARTES_RAW_' + (++n) + '.zip'); lot = []; return new Promise(function (r) { setTimeout(r, 500); }); }
      return dessiner(cartes, function (r) {
        var v = unique(pris, { nom: r.nomRaw, nomRaw: r.nomRaw });
        if (!d) return octets(r.nomRaw + v, r.raw).then(function (o) { lot.push(o); return lot.length >= 40 ? vider() : null; });
        return TMNum.disque.ecrire(d, r.nomRaw + v + '.png', r.raw).catch(function (e) { e = new Error('fichier non écrit (' + (e && e.message || e) + ')'); e.fatale = true; throw e; });
      }, true).then(function (res) {
        return (res.annule ? Promise.resolve() : vider()).then(function () {
          if (el('export-serie')) el('export-serie').remove(); if (bilan) afficher();
          return { complet: !res.annule && res.ok === cartes.length, annule: res.annule, ok: res.ok, total: cartes.length, erreurs: res.erreurs, ou: d ? 'dans « ' + d.name + ' »' : 'dans tes téléchargements' };
        });
      });
    }
    if (!TMNum.disque.possible()) return lancer(null, []);
    return window.showDirectoryPicker({ id: 'tm-raw-tout', mode: 'readwrite' }).then(function (d) { return noms(d).then(function (dedans) { return lancer(d, dedans); }); },
      function (x) { if (x && x.name !== 'AbortError') TMDialogue.alerte('Dossier impossible à utiliser : ' + (x.message || x)); return null; });
  }

  window.TMExportSerie = { serie: serie, rawDeTout: rawDeTout, sauvegarder: sauvegarder, enZip: enZip, ouvrirCoulisses: ouvrirCoulisses, alerte: alerte, enCours: function () { return !!enCours; } };
})();
