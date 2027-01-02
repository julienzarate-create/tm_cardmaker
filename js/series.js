// ============================================================
// Points 42 à 47 (habillage 4, 19 décembre) : SÉRIES ET IMPORT DE PLUSIEURS CARTES
//  - « Créer / éditer une série » (accueil) : série neuve, série à partir de cartes PNG existantes, éditer une série
//    (nom entier, lettre, icônes d'extension en visuels cliquables, ouvrir sa bande).
//  - Import de plusieurs fichiers (série ou pas) : les fichiers sont lus DANS L'ORDRE de leurs noms (B1, B2, B3…), le
//    numéro de la carte est repris du nom du fichier. Coût estimé affiché avant de lancer. « Carte 2 sur 3 » + barre.
//    Arrêter / Reprendre. Chaque carte lue est rangée tout de suite dans « Mes cartes » (rien perdu, rien payé deux fois :
//    une carte déjà lue de la même série et du même numéro est sautée).
//    Un fichier RAW ou une image exportée par le site est relu exactement (gratuit) ; une autre image est lue par Claude.
//    Tant qu'on travaille sur une carte, les cartes suivantes lues restent « à ouvrir » (clic sur leur vignette) : la
//    carte en cours n'est jamais remplacée sous les yeux.
//  - Bande des cartes en haut de l'éditeur (façon Paint.NET), repliable : vignettes cliquables, pastilles d'avancement
//    (comme dans « Mes cartes »), carte validée, icônes à confirmer.
//  - Bandeau au-dessus de la carte : « Série : nom · B07 » ou « Hors série », « Valider la carte », « Quitter la série ».
//  - Point 44 bis : une icône découpée (inconnue) devenue un élément du site est remplacée à l'ouverture d'une carte
//    (RAW, « Mes cartes »), même place et même taille ; le fichier d'origine n'est jamais modifié.
// Points 56 à 63, 67, 77 à 79 (habillage 5, 19 décembre) :
//  - 62 : plus de pastilles rouges/vertes sur les vignettes ; un seul repère, le V vert « validée » ; « Valider la carte »
//    est un bouton jaune bien visible, au début du bandeau.
//  - 67 : la place de la bande est réservée dès qu'une série est active (hauteur fixe) : plus de saut de la zone de travail.
//  - 63 : la carte est réduite si besoin pour tenir sous la bande (la colonne de la carte ne défile pas pour rien).
//  - 78 : flèches gauche / droite = carte précédente / suivante de la bande (rien de sélectionné sur la carte, pas en train
//    d'écrire) ; la carte en cours est enregistrée avant de changer. Un clic sur une vignette désélectionne tout.
//  - 61 : « Enregistrer toutes les cartes de la série » (rubrique Fichier) : deux fichiers ZIP, les RAW et les images.
//  - 77 : « Analyser la série » dans la bande : l'analyse de série, sur les cartes de la bande, dans une grande fenêtre sous elle (344).
//  - 60 : les décisions prises sur une icône inconnue (même logo) s'appliquent aussi à l'ouverture des autres cartes.
// Points 81 à 113 (habillage 6, 19 décembre) :
//  - 81 : la fenêtre de création n'a plus la partie « icônes d'extension » (elles se posent dans l'éditeur, point 87).
//  - 90 : nom de série UNIQUE (création refusée si le nom existe) ; lettre de 2 caractères au plus ; même lettre qu'une autre
//    série = avertissement, sans blocage.
//  - 97 : « Choisir les images PNG ou RAW ».
//  - 98 : « Éditer une série » > clic sur une série = sa bande s'ouvre directement, toutes ses cartes ouvertes (plus de fiche
//    intermédiaire) ; nom de la série modifiable dans la rubrique Fichier (« Renommer la série »).
//  - 82 et 84 : « Lancer la lecture » = bouton orange (payant) avec son prix ; ensuite, écran d'édition tout de suite, avec un
//    petit logo qui tourne tant que la 1re carte n'est pas prête.
//  - 83 : la bande ne montre que les cartes de la FICHE de la série (identifiant), plus les anciennes cartes de même lettre.
//  - 96 : les cartes lues ou générées s'ouvrent TOUTES seules en arrière-plan (plus de « à ouvrir ») : dès que tu ne touches
//    à rien quelques secondes, à la fin d'une lecture, à l'ouverture de la bande et avant « Analyser la série ». La carte
//    en cours est rouverte ensuite, avec son Annuler / Refaire.
//  - 92 et 113 : « Supprimer la carte » (bande et Fichier, avec confirmation), aucune renumérotation automatique ; trou dans
//    les numéros signalé dans le bandeau ; « Renuméroter la série » à la demande (Fichier).
//  - 99 : (abandonné, point 645) « Analyser la série » refusée sous 20 cartes. 102 : plus de bouton « Quitter la série ».
//  - 111 : « Générer une carte aléatoire » (bouton orange, payant) dans le bandeau (js/serie-generation.js).
//  - 87 : « Appliquer à toutes les cartes de la série » (icônes d'extension de la carte en cours).
// Ne change pas le format des RAW (règle « RAW ouvrables à vie »).
// ============================================================
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { console.warn('[TM]', e); } }
  function toast(m) { if (window.TMErgo && TMErgo.toast) TMErgo.toast(m); }
  function C() { return window.TMCartes; }
  function majus(s) { return String(s || '').toUpperCase(); }

  // ---------- Lecture des fichiers ----------
  function octets(f) { return new Promise(function (ok, ko) { var r = new FileReader(); r.onerror = function () { ko(new Error('fichier illisible')); }; r.onload = function () { ok(new Uint8Array(r.result)); }; r.readAsArrayBuffer(f); }); }
  function dataUrl(f) { return new Promise(function (ok, ko) { var r = new FileReader(); r.onerror = function () { ko(new Error('fichier illisible')); }; r.onload = function () { ok(r.result); }; r.readAsDataURL(f); }); }
  function image(src) { return new Promise(function (ok, ko) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ko(new Error('ce n’est pas une image')); }; im.src = src; }); }
  // Fichier RAW du site : les premiers pixels portent la marque « tm_cmV01 » (js/editeur/divers.js).
  function estRaw(im) {
    try {
      var c = document.createElement('canvas'); c.width = Math.min(64, im.width); c.height = 1;
      var g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, 1, 0, 0, c.width, 1);
      return typeof array2string === 'function' && array2string(g.getImageData(0, 0, c.width, 1).data, 0, 8).str === 'tm_cmV01';
    } catch (e) { return false; }
  }
  // genre : 'raw' (projet du site), 'site' (image exportée par le site : calques exacts), 'image' (lue par Claude).
  function classer(f) {
    return octets(f).then(function (u8) {
      var txt = window.TMReco ? TMReco.lireBloc(u8) : null;
      return dataUrl(f).then(function (src) {
        return image(src).then(function (im) {
          // Point 773 : la tête du fichier ({ _jz, serie, num }) est lue tout de suite, pour que la carte garde son numéro.
          if (estRaw(im)) return (window.TMComparaison ? TMComparaison.lireRaw(f).then(function (cal) { return cal && cal[0] && cal[0]._jz ? cal[0] : null; }, function () { return null; }) : Promise.resolve(null)).then(function (tete) { return { genre: 'raw', src: src, im: im, tete: tete }; });
          if (txt) { try { var cs = JSON.parse(txt); return { genre: 'site', couches: cs, src: src, im: im, tete: cs && cs[0] && cs[0]._jz ? cs[0] : null }; } catch (e) { console.warn('[TM]', e); } }
          return { genre: 'image', src: src, im: im };
        });
      });
    });
  }
  function petite(im, cote, q) {
    var k = Math.min(1, cote / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', q || 0.8);
  }

  // ---------- Numéro repris du nom du fichier (point 42) ----------
  // « carte B12.png », « B-12 », « B012_titre » → 12 pour la série B ; CARTE_B07_… / RAW_B07_… ; sinon le dernier nombre.
  function numeroDe(nom, lettre, serie) {
    var n = String(nom || '').replace(/^.*[\\\/]/, '').replace(/\.[a-z0-9]+$/i, '');
    if (lettre) {
      var m = new RegExp('(?:^|[^A-Za-z])' + lettre.replace(/[^A-Za-z0-9]/g, '') + '[\\s_-]*0*(\\d{1,4})(?!\\d)', 'i').exec(n);
      if (m) return parseInt(m[1], 10);
    }
    // Point 815 : série qui finit par un chiffre (« V2 ») : « V2-070 », « V2 070 », et l'ancien nom collé « V2070 » (3 chiffres) = 70.
    if (serie && /\d$/.test(serie)) {
      var m2 = new RegExp('(?:^|[^A-Za-z0-9])' + serie.replace(/[^A-Za-z0-9]/g, '') + '(?:[\\s_-]+0*(\\d{1,4})|(\\d{3}))(?!\\d)', 'i').exec(n);
      if (m2) return parseInt(m2[1] || m2[2], 10);
    }
    var d = window.TMNum ? TMNum.depuisNom(nom) : null;
    if (d) return d.num;
    var all = n.match(/\d{1,4}/g);
    return all && all.length ? parseInt(all[all.length - 1], 10) : null;
  }
  function trier(fichiers) { return fichiers.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'fr', { numeric: true, sensitivity: 'base' }); }); }

  // ---------- Le lot en cours ----------
  // lot = { serie: fiche ou null, code, items: [{ f, nom, num, etat, genre, id, err }], i, stop, cout, premier, dernierAuto, ids }
  var lot = null, _enLot = 0;
  function enLot() { return _enLot > 0; }
  function libre() {
    var s = $('start-screen');
    if (s && s.style.display !== 'none') return true;
    if (!lot) return true;
    if (lot.premier) return true;
    return !!(lot.dernierAuto && C() && C().courante() === lot.dernierAuto && (typeof undoHistory === 'undefined' || undoHistory.length <= 1));
  }

  function importerFichiers(fichiers, opts) {
    opts = opts || {};
    fichiers = (fichiers || []).filter(function (f) { return f && (/^image\//.test(f.type) || /\.(png|jpe?g|webp)$/i.test(f.name)); });
    if (!fichiers.length) { toast('Aucune image : choisis des fichiers PNG, JPEG ou WebP.'); return Promise.resolve(); }
    if (lot && !lot.fini) { TMDialogue.alerte('Une lecture de cartes est déjà en cours : arrête-la ou attends la fin.'); return Promise.resolve(); }
    var serie = opts.serie || null, code = serie ? serie.code : '';
    // Une seule image, hors série, qui n'est pas au format d'une carte : la fenêtre d'import (recadrage des 4 coins).
    // Point 321 : « Ajouter une carte et l'optimiser » avec plusieurs images : l'ordre du choix est gardé.
    // Point 560 : série créée à partir de cartes existantes : ordre et numéros repris des noms de fichiers (opts.numeros).
    var liste = opts.optimiser && !opts.numeros ? fichiers.slice() : trier(fichiers);
    lot = { serie: serie, code: code, optimiser: !!opts.optimiser, horsSerie: opts.horsSerie || '', items: liste.map(function (f) { return { f: f, nom: f.name, num: null, etat: 'attente' }; }), i: 0, stop: false, cout: 0, premier: true, fini: false, ids: [], erreurs: [] };
    panneau();
    majPanneau('Préparation des fichiers…');
    var existants = {};
    var maxNum = 0;
    return (C() ? C().liste() : Promise.resolve([])).then(function (cartes) {
      if (code) cartes.forEach(function (c) { if (majus(c.serie) === majus(code) && (!c.serieId || !serie.id || c.serieId === serie.id) && typeof c.num === 'number') { existants[c.num] = c.id; if (c.num > maxNum) maxNum = c.num; } });
      // Classement de chaque fichier, dans l'ordre (gratuit : rien n'est envoyé).
      return lot.items.reduce(function (p, it, k) {
        return p.then(function () {
          majPanneau('Préparation des fichiers… ' + (k + 1) + ' sur ' + lot.items.length, k / lot.items.length);
          return classer(it.f).then(function (r) {
            it.genre = r.genre; it.src = r.src; it.im = r.im; it.couches = r.couches; it.tete = r.tete || null;
            it.vignette = petite(r.im, 170, 0.75);
          }, function (e) { it.etat = 'erreur'; it.err = e.message; });
        });
      }, Promise.resolve());
    }).then(function () {
      // Numéros : repris du nom du fichier ; sans numéro lisible, le suivant dans l'ordre des fichiers.
      var prec = 0;
      // Point 115 (habillage 7) : « Ajouter une carte » (bouton ou glisser-déposer sur la bande) : la carte va en BOUT de
      // série, numéro = plus grand numéro de la série + 1 (comme « Dupliquer »), quel que soit le nom du fichier.
      // Point 773 (remplace le 115 pour les fichiers du site) : un RAW (ou une image exportée par le site) qui contient un numéro le
      // GARDE, s'il est libre dans la série. Numéro lu dans le fichier (sa tête), nom du fichier en secours. Numéro déjà pris,
      // ou carte sans numéro : au bout de la série, comme avant. Rien n'est écrasé.
      if (opts.aLaSuite && code) {
        var pris = {};
        lot.items.forEach(function (it) {
          if (it.etat === 'erreur' || (it.genre !== 'raw' && it.genre !== 'site')) return;
          var n = it.tete && typeof it.tete.num === 'number' ? it.tete.num : null, d = n === null && window.TMNum ? TMNum.depuisNom(it.nom) : null;
          if (n === null && d) n = d.num;
          if (typeof n !== 'number' || !isFinite(n) || n < 1 || n !== Math.floor(n) || existants[n] || pris[n]) return;
          pris[n] = 1; it.num = n; it.numGarde = true;
        });
        Object.keys(pris).forEach(function (n) { if (+n > maxNum) maxNum = +n; });
        lot.items.forEach(function (it) { if (it.etat !== 'erreur' && !it.numGarde) it.num = ++maxNum; });
      }
      else lot.items.forEach(function (it) {
        var n = numeroDe(it.nom, code && code.length === 1 ? code : '', code);
        if (n === null && code) n = prec + 1;
        if (opts.optimiser && !opts.numeros) n = null;   // hors série, sans numéro : la bande garde l'ordre du choix
        it.num = n; if (typeof n === 'number') prec = n;
        if (code && typeof n === 'number' && existants[n] && it.etat !== 'erreur') { it.etat = 'deja'; it.id = existants[n]; }
      });
      if (liste.length === 1 && !code && lot.items[0].genre === 'image' && lot.items[0].im && window.TMImport && !TMImport.estFormatCarte(lot.items[0].im)) {
        fermerPanneau(); lot = null; TMImport.ouvrirAvec(liste[0]); return;
      }
      var aLire = lot.items.filter(function (it) { return it.etat === 'attente'; });
      var claude = aLire.filter(function (it) { return it.genre === 'image'; }).length, gratuits = aLire.length - claude;
      var deja = lot.items.filter(function (it) { return it.etat === 'deja'; }).length;
      majBande();
      if (!aLire.length) { lot.fini = true; majPanneau(deja ? 'Toutes ces cartes sont déjà dans « Mes cartes » (série ' + code + ') : rien à relire.' : 'Aucune carte lisible.', 1); return; }
      if (claude && window.TMImport && !TMImport.cle()) {
        lot.fini = true; majPanneau('Il faut ta clé API Anthropic pour lire les images : ouvre « Importer une carte » et ajoute-la dans les réglages.', 0, true);
        TMImport.ouvrir(); return;
      }
      var prix = window.TMCost ? TMCost.moyenne('import') : 0.08;
      var txt = lot.items.length + ' fichier' + (lot.items.length > 1 ? 's' : '') + (code ? ' pour la série « ' + (serie.nom || code) + ' »' : '') + ' :\n' +
        (claude ? '• ' + claude + ' carte' + (claude > 1 ? 's' : '') + ' lue' + (claude > 1 ? 's' : '') + ' par Claude (prix total estimé sur le bouton)\n' : '') +
        (gratuits ? '• ' + gratuits + ' fichier' + (gratuits > 1 ? 's' : '') + ' du site (RAW ou image exportée), relu' + (gratuits > 1 ? 's' : '') + ' gratuitement\n' : '') +
        (deja ? '• ' + deja + ' carte' + (deja > 1 ? 's' : '') + ' déjà dans « Mes cartes », sautée' + (deja > 1 ? 's' : '') + ' (pas payée' + (deja > 1 ? 's' : '') + ' deux fois)\n' : '') +
        'Les cartes sont lues dans l’ordre des fichiers et rangées une à une dans « Mes cartes ». Tu peux arrêter à tout moment.';
      // Point 82 (habillage 6) : bouton orange (payant), prix en euros en bas à droite du bouton.
      if (opts.optimiser) txt = lot.items.length + ' cartes à ajouter' + (code ? ' à la série « ' + (serie.nom || code) + ' »' : '') + ' et à optimiser, dans cet ordre :\n' +
        lot.items.slice(0, 12).map(function (it, k) { return (k + 1) + '. ' + it.nom; }).join('\n') + (lot.items.length > 12 ? '\n… et ' + (lot.items.length - 12) + ' de plus' : '') +
        '\nToutes les cartes sont lues d’abord. Les propositions se préparent ensuite ' + (opts.optimiser.fond ? 'une carte après l’autre : ' + (opts.optimiser.parCarte > 1 ? 'les ' + opts.optimiser.parCarte + ' propositions' : 'la proposition') + ' de la carte que tu regardes, puis ' + (opts.optimiser.parCarte > 1 ? 'celles' : 'celle') + ' de la carte suivante.' : 'quand tu ouvres une carte.') + (window.TMOptim && TMOptim.fidele() ? '\nMode : fidèle à l’original (titres gardés, première image proche de l’originale).' : '') + ' Le prix du bouton est celui de toutes les cartes, payé au fur et à mesure.';
      var go = opts.optimiser ? TMDialogue.confirmer(txt, { oui: 'Ajouter et optimiser', non: 'Annuler', prix: window.TMCost ? prix * claude + TMCost.CALCULS.optimiser() * aLire.length : null }) :
        claude && !opts.sansQuestion ? TMDialogue.confirmer(txt, { oui: 'Lancer la lecture', non: 'Annuler', prix: window.TMCost ? prix * claude : null }) : Promise.resolve(true);
      return go.then(function (ok) {
        if (!ok) { lot.fini = true; fermerPanneau(); lot = null; majBande(); return; }
        if (code && window.TMNum) { TMNum.choisirSerie(code); if (opts.aLaSuite && maxNum && TMNum.auMoins) TMNum.auMoins(code, maxNum); }
        if (serie && serie.id && C().activerSerie) C().activerSerie(serie.id);
        // Point 84 : écran d'édition tout de suite, petit logo qui tourne tant que la 1re carte n'est pas prête.
        if (typeof hideStart === 'function') { try { hideStart(); } catch (e) { console.warn('[TM]', e); } }
        voile('Lecture de la première carte…');
        return suite();
      });
    }).catch(function (e) { console.warn(e); if (lot) { lot.fini = true; majPanneau('Import impossible : ' + (e && e.message || e), 0, true); } });
  }
  // Point 168 (habillage 11) : « Importer une carte » du menu principal. Quand une série est ouverte, une petite fenêtre
  // demande d'abord si la carte va dans cette série (au bout, numéro suivant) ou hors série ; sans série : rien ne change.
  // Point 551 : code = série choisie sur l'écran « Choisir un type de carte » ('' = hors série) : plus de question ; absent = question.
  function importerDepuisMenu(fichiers, code) {
    fichiers = (fichiers || []).slice();
    if (!fichiers.length) return Promise.resolve();
    if (typeof code === 'string') {
      if (!code) { var en = C() && C().serieCourante ? C().serieCourante() : null; if (window.TMNum) TMNum.choisirSerie(''); return importerFichiers(fichiers, en ? { horsSerie: en.code } : {}); }
      return C().series().then(function (l) { var x = C().ficheDeCode(l, code); return importerFichiers(fichiers, x ? { serie: x, aLaSuite: true } : {}); });
    }
    var s = C() && C().serieCourante ? C().serieCourante() : null;
    if (!s) return importerFichiers(fichiers, {});
    var n = fichiers.length, nom = s.nom || s.code;
    return TMDialogue.choisir('La série « ' + nom + ' » est ouverte. Où ranger ' + (n > 1 ? 'ces ' + n + ' cartes' : 'cette carte') + ' ?\n' +
      '• Inclure dans la série en cours : au bout de la série, numéro suivant.\n• Hors série : sans série ni numéro.',
      [{ texte: 'Inclure dans la série en cours', valeur: 'serie' }, { texte: 'Hors série', valeur: 'hors' }], 'Importer une carte').then(function (v) {
      if (!v) return;
      if (v === 'serie') return importerFichiers(fichiers, { serie: s, aLaSuite: true });
      if (window.TMNum) TMNum.choisirSerie('');
      return importerFichiers(fichiers, { horsSerie: s.code });
    });
  }
  function arreter() { if (!lot) return; lot.stop = true; if (lot.abort) lot.abort.abort(); majPanneau('Arrêt demandé…'); }
  function reprendre() { if (!lot || !lot.stop) return; lot.stop = false; lot.fini = false; suite(); }
  function suite() {
    if (!lot) return Promise.resolve();
    var it = null, k;
    for (k = 0; k < lot.items.length; k++) if (lot.items[k].etat === 'attente') { it = lot.items[k]; break; }
    if (!it) return finLot();
    if (lot.stop) { if (lot.chrono) lot.chrono.pause(); voile(false); majPanneau('Lecture arrêtée. « Reprendre » continue à la carte ' + (k + 1) + '.', null, false, true); return Promise.resolve(); }
    var rang = k + 1, total = lot.items.length;
    it.etat = 'lecture'; majBande();
    lot.chrono = lot.chrono || TMChrono.creer(function () { return $('la-chrono'); });   // point 587
    majPanneau('Carte ' + rang + ' sur ' + total + ' — ' + it.nom + (it.genre === 'image' ? ' (Claude lit la carte…)' : ''), (rang - 1) / total);
    lot.chrono.carte(it.genre, lot.items.slice(k + 1).filter(function (x) { return x.etat === 'attente'; }).map(function (x) { return x.genre; }));
    var lecture;
    if (it.genre === 'image') {
      lot.abort = new AbortController();
      lecture = image(it.src).then(function (im) {
        var cv = TMImport.canevasPour(im);
        return TMImport.analyserImage(cv, lot.abort.signal).then(function (r) { lot.cout += r.cout; return { genre: 'image', fiche: r.fiche, cout: r.cout }; });
      });
    } else lecture = Promise.resolve({ genre: it.genre, couches: it.couches });
    return lecture.then(function (contenu) {
      lot.abort = null;
      // Rangée tout de suite dans « Mes cartes » (à ouvrir), puis construite si on ne travaille pas sur une autre carte.
      return garderEnAttente(it, contenu).then(function (id) {
        it.id = id; it.etat = 'lue'; lot.ids.push(id);
        if (lot.optimiser ? lot.premier : libre()) return construire(id).then(function () { if (lot.premier) voile(false); lot.premier = false; lot.dernierAuto = C() ? C().courante() : null; });
      });
    }).catch(function (e) {
      lot.abort = null;
      if (e && e.name === 'AbortError') { it.etat = 'attente'; if (lot.chrono) lot.chrono.pause(); voile(false); return; }
      it.etat = 'erreur'; it.err = (e && e.message) || String(e); lot.erreurs.push(it.nom + ' : ' + it.err);
      if (e && e.stopSerie) lot.stop = true;
    }).then(function () { majBande(); return suite(); });
  }
  function finLot() {
    lot.fini = true; voile(false); if (lot.chrono) lot.chrono.fin();
    var lues = lot.items.filter(function (it) { return it.etat === 'lue'; }).length, err = lot.items.filter(function (it) { return it.etat === 'erreur'; }).length;
    majPanneau(lues + ' carte' + (lues > 1 ? 's' : '') + ' lue' + (lues > 1 ? 's' : '') + (lot.cout && window.TMCost ? ' (≈ ' + TMCost.format(lot.cout) + ')' : '') + (err ? ', ' + err + ' en erreur' : '') + '. Elles sont dans « Mes cartes »' + (lot.code ? ', série ' + lot.code : '') + '.', 1);
    // Point 171 (habillage 12) : plus de bulle « n cartes lues… » en bas à droite à la fin : elle se ferme toute seule,
    // sauf s'il y a des erreurs à lire.
    if (!err) fermerPanneau();
    majBande();
    // Point 96 : les cartes restées « en attente » (lues pendant que tu travaillais) s'ouvrent toutes seules.
    if (lot.code) setTimeout(function () { ouvrirEnAttente(lot && lot.code, true); }, 300);
    return Promise.resolve();
  }

  // Carte lue mais pas encore construite : gardée dans « Mes cartes » avec son contenu (attente = true).
  function garderEnAttente(it, contenu) {
    var code = lot.code, rec = { attente: true, contenu: contenu, src: it.src, vignette: it.vignette, titre: titreDe(contenu, it), serie: code || '', num: typeof it.num === 'number' ? it.num : null, fichier: it.nom, p: {} };
    if (lot.serie && lot.serie.id) rec.serieId = lot.serie.id;   // point 83
    if (lot.horsSerie) rec.horsSerie = lot.horsSerie;   // point 168 : « Hors série » choisi à l'import
    if (lot.optimiser) rec.aOptimiser = true;   // point 321 : préparée en coulisses par js/optimiser-carte.js, jamais ouverte toute seule
    return C().ajouterAttente(rec);
  }
  function titreDe(contenu, it) {
    if (contenu.fiche && contenu.fiche.title) return contenu.fiche.title.fr || contenu.fiche.title.source || '';
    return String(it.nom || '').replace(/\.[a-z0-9]+$/i, '');
  }

  // ---------- Construire une carte « à ouvrir » dans l'éditeur ----------
  function attendre(cond, max) {
    return new Promise(function (ok) { var t0 = performance.now(); (function b() { if (cond() || performance.now() - t0 > (max || 6000)) ok(); else setTimeout(b, 40); })(); });
  }
  // Point 688 : une carte à construire l'est par un seul onglet ; elle est relue une fois réservée (l'autre vient peut-être de la finir).
  var _dblDit = '';
  var _ratees = {};   // point 778 : cartes en attente dont l'ouverture a échoué (2 échecs : plus ouverte toute seule, seulement au clic)
  function ouvrable(c) { return (_ratees[c.id] || 0) < 2; }
  function construire(id) {
    return C().lire(id).then(function (rec) {
      if (!rec || !rec.attente) return rec;
      return C().prendre(id).then(function (ok) { return ok ? C().lire(id) : false; });
    }).then(function (rec) {
      if (rec === false) { toast('Cette carte est en train de s’ouvrir dans un autre onglet.'); return false; }
      if (!rec || !rec.attente) return C().ouvrirCarte(id).then(function (r) { apresOuverture(); return r; });
      _enLot++;
      var c = rec.contenu || {};
      C().enregistrer();
      C().preparer(id);
      var fait;
      if (c.genre === 'genere' && window.TMSerieGen) {
        fait = TMSerieGen.construireCarte(rec);   // points 106 à 111 : carte générée (fiche + illustration)
      } else if (c.genre === 'image') {
        fait = image(rec.src).then(function (im) { var cv = TMImport.canevasPour(im); return TMImport.creerLue(c.fiche, cv, c.cout || 0); });
      } else if (c.genre === 'site') {
        fait = Promise.resolve().then(function () {
          if (typeof hideStart === 'function') hideStart();
          resetProject(false); if (window.TMAssist && TMAssist.resetCard) TMAssist.resetCard();
          loadFrom(JSON.parse(JSON.stringify(c.couches)), false);
          undoHistory = []; undoIndex = -1; saveToHistory();
          if (C()) C().commencee();
        });
      } else {
        fait = image(rec.src).then(function (im) {
          if (typeof hideStart === 'function') hideStart();
          mostRecentFile = { name: rec.fichier || '' }; projectLoad = true; _projetDejaVide = false;
          userImageLoaded.call(im);
          return attendre(function () { return !projectLoad; });
        });
      }
      return fait.then(function () {
        // Point 778 : la carte n'a pas pu être ouverte (fichier illisible, autre carte ouverte entre-temps) : on ne touche à RIEN.
        // Avant, son numéro et sa fiche étaient quand même écrits… sur la carte restée à l'écran (026 devenait 027).
        if (C().courante() !== id) { C().preparer(null); _ratees[id] = (_ratees[id] || 0) + 1; throw new Error('le fichier n’a pas pu être lu' + (_ratees[id] < 2 ? ' (nouvel essai dans un instant)' : '')); }
        delete _ratees[id];
        // Série et numéro repris du nom du fichier (sinon ceux du fichier du site).
        if (window.TMNum && rec.serie && typeof rec.num === 'number') { TMNum.depuisSauvegarde({ serie: rec.serie, num: rec.num, numLettre: rec.numLettre !== undefined ? rec.numLettre : TMNum.tete().numLettre, rectifiee: TMNum.tete().rectifiee }); TMNum.reserve(); }   // point 709 : la lettre d'un RAW reste
        // Point 168 : « Hors série » : la carte ne garde pas la série qui était ouverte (un RAW de cette série compris).
        if (window.TMNum && rec.horsSerie && String(TMNum.etat().serie || '').toUpperCase() === String(rec.horsSerie).toUpperCase()) TMNum.quitterSerie();
        convertirInconnues();
        // Point 236 : une carte importée depuis une image reçoit les logos d'extension des nouvelles cartes.
        if (c.genre === 'image' && window.TMLogos && TMLogos.poser()) { TMErgo.deselectAll(); drawProject(); saveToHistory(); }
        try { if (window.TMImport && TMImport.appliquerDecisions) TMImport.appliquerDecisions(); } catch (e) { console.warn('[TM]', e); }   // point 60
        if (typeof autoSaveImmediately === 'function') autoSaveImmediately();
        return C().marquer({ attente: null, contenu: null, src: null, fichier: rec.fichier || null });
      }).then(function () { _enLot--; majBande(); ajusterZoom(); }, function (e) { _enLot--; console.warn(e); toast('Carte non ouverte : ' + (e && e.message || e)); return false; });
    });
  }

  // Point 60 : une carte déjà construite, rouverte depuis la bande, reçoit les décisions prises sur les mêmes logos.
  function apresOuverture() {
    try { convertirInconnues(); if (window.TMImport && TMImport.appliquerDecisions) TMImport.appliquerDecisions(); } catch (e) { console.warn('[TM]', e); }
    majBande(); ajusterZoom();
  }
  // Point 63 : la carte tient sous la bande (réduite si besoin, jamais agrandie au-delà du zoom choisi).
  var zoomVoulu = null, zoomMis = null;
  function ajusterZoom() {
    if (window.TMZoomAuto && TMZoomAuto.actif()) { TMZoomAuto.plusTard(); return; }   // point 95
    var w = $('canvas-main-wrap'); if (!w || typeof zoomAjuste !== 'function') return;
    var s = $('start-screen'); if (s && s.style.display !== 'none') return;
    var z = w.style.zoom;
    if (zoomMis === null || z !== zoomMis) zoomVoulu = Number(z) || 1;   // zoom réglé par la personne (ou par le site au départ)
    var nz = zoomAjuste(w, zoomVoulu);
    zoomMis = w.style.zoom = nz;
    if (typeof _syncZoomSlider === 'function') _syncZoomSlider();
  }
  // ---------- Point 44 bis : icône découpée devenue un élément du site ----------
  // Une fiche du catalogue peut lister les empreintes des icônes découpées qu'elle remplace (champ « inconnues ») ;
  // sinon, une icône d'extension découpée est comparée aux icônes d'extension du site (empreinte presque identique).
  var _empCat = null;
  function distance(a, b) { if (!a || !b || a.length !== b.length) return 99; var d = 0; for (var i = 0; i < a.length; i++) { var x = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (x) { d += x & 1; x >>= 1; } } return d; }
  function empreintesCatalogue() {
    if (_empCat) return _empCat;
    _empCat = { exact: {}, ext: [] };
    blockList.forEach(function (b, i) {
      if (b.hidden) return;
      (b.inconnues || []).forEach(function (e) { _empCat.exact[e] = i; });
      if (b.putUnder === 'icons_extensions' && b.obj && b.obj.complete && b.obj.naturalWidth && window.TMImport) {
        try { _empCat.ext.push({ i: i, e: TMImport.empreinteImage(b.obj) }); } catch (e) { console.warn('[TM]', e); }
      }
    });
    if (!_empCat.ext.length) setTimeout(function () { _empCat = null; }, 2000);   // images pas encore chargées : on réessaiera
    return _empCat;
  }
  function convertirInconnues() {
    if (!window.TMImport || typeof aLayers === 'undefined') return 0;
    var cat = empreintesCatalogue(), n = 0;
    Object.keys(aLayers).forEach(function (id) {
      var l = aLayers[id]; if (!l || !l._inconnu || !(l.type === 'embedded' || l.type === 'userFile')) return;
      var emp = l._inconnu.emp || (userImageList[l.iNum] ? TMImport.empreinteImage(userImageList[l.iNum]) : '');
      var i = cat.exact[emp];
      if (i === undefined && l._inconnu.zone === 'extension') cat.ext.forEach(function (x) { if (i === undefined && distance(x.e, emp) <= 4) i = x.i; });
      if (i === undefined) return;
      var b = blockList[i], nl;
      try {
        if (b.putUnder === 'icons_extensions' && TMErgo.extPoser) nl = TMErgo.extPoser(b.src);
        else { nl = addBlock(i); if (nl) { var r = nl.width && nl.height ? nl.width / nl.height : 1; nl.height = l.height; nl.width = Math.round(l.height * r); nl.x = Math.round(l.x + (l.width - nl.width) / 2); nl.y = l.y; nl._auto = false; } }
      } catch (e) { console.warn('[TM]', e); }
      if (!nl) return;
      var div = $(id); if (div && div.parentNode) { if (typeof domParams !== 'undefined' && domParams.parentNode === div) div.removeChild(domParams); div.parentNode.removeChild(div); }
      delete aLayers[id]; n++;
    });
    if (n) { drawProject(); saveToHistory(); toast(n === 1 ? 'Une icône découpée est maintenant un élément du site : elle a été remplacée (même place). Le fichier d’origine n’est pas modifié.' : n + ' icônes découpées sont maintenant des éléments du site : remplacées (même place). Le fichier d’origine n’est pas modifié.'); }
    return n;
  }

  // ---------- Panneau d'avancement (point 43) ----------
  function panneau() {
    var p = $('lot-avance');
    if (!p) {
      p = document.createElement('div'); p.id = 'lot-avance';
      p.innerHTML = '<div class="la-tete"><b id="la-titre">Lecture des cartes</b><button type="button" class="la-x" id="la-fermer" title="Fermer (la lecture continue)">✕</button></div>' +
        '<div id="la-texte"></div><div class="tm-chrono" id="la-chrono"></div><div class="la-barre"><i id="la-niveau"></i></div><div id="la-erreurs"></div>' +
        '<div class="la-actions"><button type="button" class="btn btn-g" id="la-stop">Arrêter</button><button type="button" class="btn btn-p" id="la-reprendre" style="display:none">Reprendre</button></div>';
      document.body.appendChild(p);
      $('la-fermer').onclick = function () { p.classList.add('cache'); };
      $('la-stop').onclick = arreter;
      $('la-reprendre').onclick = reprendre;
    }
    p.classList.remove('cache');
    return p;
  }
  function fermerPanneau() { var p = $('lot-avance'); if (p) p.classList.add('cache'); }
  function majPanneau(texte, part, erreur, arrete) {
    var p = panneau();
    $('la-titre').textContent = lot && lot.code ? 'Série « ' + ((lot.serie && lot.serie.nom) || lot.code) + ' »' : 'Lecture des cartes';
    var t = $('la-texte'); t.textContent = texte || ''; t.classList.toggle('err', !!erreur);
    if (typeof part === 'number') $('la-niveau').style.width = Math.round(Math.max(0, Math.min(1, part)) * 100) + '%';
    var fini = !lot || lot.fini;
    $('la-stop').style.display = !fini && !arrete ? '' : 'none';
    $('la-reprendre').style.display = arrete ? '' : 'none';
    $('la-erreurs').innerHTML = lot && lot.erreurs.length ? lot.erreurs.slice(-4).map(function (e) { return '<div>' + esc(e) + '</div>'; }).join('') : '';
    p.classList.toggle('fini', fini);
  }

  // ---------- Bandeau et bande des cartes (points 42, 45, 47) ----------
  var LS_PLIE = 'tm_bande_pliee', LS_FERMEE = 'tm_bande_fermee', LS_SURES = 'tm_sures_dabord';
  var vue = { serie: null, cartes: [], courant: null };
  function zone() {
    var z = $('serie-zone');
    if (!z) {
      var main = $('main-content'); if (!main) return null;
      z = document.createElement('div'); z.id = 'serie-zone';
      z.innerHTML = '<div id="serie-bandeau"></div><div id="lot-bande"></div>';
      main.insertBefore(z, main.firstChild);
      z.addEventListener('click', clicZone);
      brancherDepot(z);
    }
    return z;
  }
  function fichesSeries() { return C() ? C().series() : Promise.resolve([]); }
  var _majPrevue = null;
  function majBande() { if (_majPrevue) return; _majPrevue = setTimeout(function () { _majPrevue = null; rendreZone(); }, 120); }
  function rendreZone() {
    var z = zone(); if (!z || !C()) return;
    var num = window.TMNum ? TMNum.etat() : { serie: '', num: null, compteurs: {} };
    Promise.all([fichesSeries(), C().liste(), C().courante() ? C().lire(C().courante()) : Promise.resolve(null)]).then(function (r) {
      var series = r[0], cartes = r[1], rec = r[2];
      var code = num.serie || '', fiche = code ? C().ficheDeCode(series, code) : null;
      if (!fiche && lot && lot.serie && !lot.fini) fiche = lot.serie;
      vue.serie = fiche; vue.courant = C().courante();
      var liste = [];
      if (fiche) liste = cartes.filter(function (c) { var x = C().serieDeCarte(c, series); return x ? x.id === fiche.id : (lot && lot.serie && lot.serie.id === fiche.id && lot.ids.indexOf(c.id) >= 0); });
      else if (lot) liste = cartes.filter(function (c) { return lot.ids.indexOf(c.id) >= 0; });
      liste.sort(function (a, b) { return (a.num == null ? 1e9 : a.num) - (b.num == null ? 1e9 : b.num) || (a.cree || 0) - (b.cree || 0); });
      vue.cartes = liste;
      majFichier(rec);
      // Bandeau.
      var nCarte = window.TMNum && typeof num.num === 'number' ? TMNum.codeVu(num) : '';
      var aConf = window.TMImport && TMImport.pendingUnknowns ? TMImport.pendingUnknowns().length : 0;
      var valide = !!(rec && rec.valide);
      var dansSerie = !!(fiche && rec && liste.some(function (c) { return c.id === rec.id; }));
      var gen = window.TMSerieGen ? TMSerieGen.etat() : null;
      var h = '<span class="sb-serie' + (code ? '' : ' hors') + '">' + (code ? 'Série : <b>' + esc(fiche ? (fiche.nom || fiche.code) : code) + '</b>' + (nCarte ? ' · ' + esc(nCarte) : '') : 'Hors série') + '</span>' +
        // Flux de création de séries : import + optimisation complète, tout en haut (js/optimiser-carte.js).
        (window.TMOptim ? TMOptim.bandeauHtml(typeof aLayers !== 'undefined' && Object.keys(aLayers).length > 1) : '') +
        // Point 134 (habillage 9) : « Valider la carte » passe dans le menu Fichier (le V de la vignette reste cliquable).
        // Point 139 : « Ajouter une carte » (image de carte ou RAW) aussi hors série : il remplace les deux liens de Fichier.
        '<button type="button" class="sb-b sb-ajout" data-a="ajouter" title="' + (fiche ? 'Ajouter à la série une carte existante : une image de carte ou un fichier RAW. Elle prend le dernier numéro + 1. Tu peux aussi glisser-déposer des cartes sur la bande.' : 'Ouvrir une carte existante : une image de carte ou un fichier RAW (elle reste hors série)') + '">Ajouter une carte</button>' +
        // Point 143 : « Dupliquer pour la carte suivante » sort du menu Fichier.
        '<button type="button" class="sb-b" data-a="dupliquer" title="Même mise en page et même série, numéro suivant ; titre, ambiance et illustration à refaire">Dupliquer pour la carte suivante</button>' +
        (fiche ? '<button type="button" class="sb-b" data-a="analyser" title="Analyse toutes les cartes de la bande (statistiques officielles, conseils, plan d’action) dans une grande fenêtre">Analyser la série</button>' : '') +
        // Point 111 : une carte qui comble ce qui manque à la série (payant : bouton orange, prix en bas à droite).
        // Point 125 (habillage 8) : bouton gris qui ouvre la fenêtre de réglages ; le bouton orange de génération est dans la fenêtre.
        (fiche && window.TMSerieGen ? '<button type="button" class="sb-b sb-gen" data-a="generer" title="Ouvre une fenêtre : nombre de cartes à créer (1 = une seule, réglable), thème, puis génération (payante)">Générer une ou des cartes…</button>' : '') +
        (aConf ? '<button type="button" class="sb-b att" data-a="inconnues" title="Clique pour voir la première : Valider ou « Elle existe déjà »">' + aConf + ' icône' + (aConf > 1 ? 's' : '') + ' à confirmer</button>' : '') +
        (window.TMIconesInconnues && TMIconesInconnues.nombre() ? '<button type="button" class="sb-b ii-open" title="Icônes que l’import n’a pas reconnues : à télécharger en un ZIP et à envoyer dans le fil">Icônes à ajouter au site (' + TMIconesInconnues.nombre() + ')</button>' : '') +   // point 547
        // Point 598 : le contenu de CETTE carte repris d'un fichier RAW (image perdue…) ; numéro et place gardés.
        (dansSerie ? '<button type="button" class="sb-b" data-a="recharger" title="Choisis un fichier RAW : il remplace le contenu de cette carte. Elle garde son numéro et sa place dans la série, aucune carte n’est ajoutée.">Recharger depuis un RAW</button>' : '') +
        // Point 92 : supprimer la carte en cours de la série (rouge, avec confirmation ; aucune renumérotation).
        (dansSerie ? '<button type="button" class="sb-b tm-danger" data-a="supprimer" title="Retire cette carte de la série et de « Mes cartes » (confirmation). Les autres cartes gardent leur numéro : le trou reste (« Renuméroter la série » dans Fichier).">Supprimer la carte</button>' : '') +
        (fiche ? '<button type="button" class="sb-b" data-a="plier" title="Replier ou déplier la bande des cartes de la série">' + (lsGet(LS_PLIE) === '1' ? 'Afficher la bande ▾' : 'Replier la bande ▴') + '</button>' : '') +
        (gen && gen.total ? '<span class="sb-gen-etat">' + esc(gen.texte) + ' <button type="button" class="sb-b" data-a="gen-stop">Arrêter</button></span>' : '');
      // Point 143 : l'alerte « la carte n° N n'existe pas » est dans Fichier, près de « Renuméroter la série ».
      $('serie-bandeau').innerHTML = h + filtreHtml(liste);
      // Bande.
      var bande = $('lot-bande'), montrer = !!fiche && lsGet(LS_PLIE) !== '1' && lsGet(LS_FERMEE) !== majus(fiche.code);
      var lotSansSerie = lot && !lot.code && lot.items.length > 1;
      if (lotSansSerie && lsGet(LS_PLIE) !== '1') montrer = true;
      bande.classList.toggle('vide', !montrer);
      reserver();
      if (!montrer) { bande.innerHTML = ''; return; }
      var vus = {}; liste.forEach(function (c) { if (typeof c.num === 'number') vus[c.num] = 1; });
      var html = liste.map(vignetteHtml);
      // Fichiers pas encore lus du lot en cours : emplacements gris, dans l'ordre.
      if (lot && (fiche ? majus(lot.code) === majus(fiche.code) : !lot.code)) lot.items.forEach(function (it) {
        if (it.etat === 'attente' || it.etat === 'lecture' || it.etat === 'erreur') if (!(typeof it.num === 'number' && vus[it.num])) html.push(placeHtml(it));
      });
      // Cartes en cours de génération (points 106 à 111) : emplacements qui tournent, en fin de bande.
      if (gen && fiche && gen.code && majus(gen.code) === majus(fiche.code)) for (var g = 0; g < gen.enCours; g++) html.push('<div class="lb-v place lecture" title="Carte en cours de génération"><span class="lb-img"><span class="as-spin"></span></span><span class="lb-nom">Génération…</span></div>');
      // Point 124 (habillage 8) : la bande ne défile plus quand on change de carte (clic, ajout, suppression, flèches) : elle garde
      // sa position ; elle ne bouge que si la carte en cours sort de l'écran, et juste assez pour la montrer.
      var ancien = bande.querySelector('.lb-defile'), gauche = ancien ? ancien.scrollLeft : 0;
      bande.innerHTML = '<div class="lb-defile">' + html.join('') + '</div>';
      var defile = bande.querySelector('.lb-defile'); defile.scrollLeft = gauche;
      if (filtreActif()) bande.querySelectorAll('.lb-v').forEach(function (v) { v.classList.toggle('lb-cachee', !v.getAttribute('data-id') || cachee(v.getAttribute('data-id'))); });
      var cur = bande.querySelector('.lb-v.en-cours:not(.lb-cachee)');
      if (cur) {
        var rc = cur.getBoundingClientRect(), rd = defile.getBoundingClientRect(), g0 = rc.left - rd.left + defile.scrollLeft, d0 = g0 + rc.width, vu0 = defile.scrollLeft, vu1 = vu0 + defile.clientWidth;
        if (g0 < vu0) defile.scrollLeft = Math.max(0, g0 - 6); else if (d0 > vu1) defile.scrollLeft = d0 - defile.clientWidth + 6;
      }
    }).catch(function (e) { console.warn('[TM]', e); });
  }
  // Point 113 : trou dans les numéros de la série (ex. « Attention : la carte n° 97 n'existe pas »), de 1 au plus grand numéro.
  function trous(liste) {
    var vus = {}, max = 0, out = [];
    liste.forEach(function (c) { if (typeof c.num === 'number' && c.num > 0) { vus[c.num] = 1; if (c.num > max) max = c.num; } });
    for (var n = 1; n <= max; n++) if (!vus[n]) out.push(n);
    return out;
  }
  function plages(l) {
    var out = [], i = 0;
    while (i < l.length) { var j = i; while (j + 1 < l.length && l[j + 1] === l[j] + 1) j++; out.push(j > i + 1 ? l[i] + ' à ' + l[j] : j === i + 1 ? l[i] + ', ' + l[j] : String(l[i])); i = j + 1; }
    return out.length > 1 ? out.slice(0, -1).join(', ') + ' et ' + out[out.length - 1] : out[0];
  }
  // Point 778 : deux cartes de la série avec le même numéro (« Attention : les cartes « A » et « B » ont toutes les deux le n° 27 »).
  function memesNumeros(liste) {
    var par = {}, out = [];
    liste.forEach(function (c) { if (typeof c.num === 'number' && c.num > 0) (par[c.num] = par[c.num] || []).push(c); });
    Object.keys(par).map(Number).sort(function (a, b) { return a - b; }).forEach(function (n) { if (par[n].length > 1) out.push({ num: n, cartes: par[n] }); });
    return out;
  }
  function memesNumerosTexte(liste) {
    var d = memesNumeros(liste); if (!d.length) return '';
    return d.slice(0, 4).map(function (x) {
      var noms = x.cartes.map(function (c) { return '« ' + (c.titre || 'sans titre') + ' »'; });
      return 'Attention : ' + noms.slice(0, -1).join(', ') + ' et ' + noms[noms.length - 1] + ' ont le même n° ' + x.num;
    }).join(' ; ') + (d.length > 4 ? ' ; et ' + (d.length - 4) + ' autre' + (d.length > 5 ? 's' : '') + ' numéro' + (d.length > 5 ? 's' : '') + ' en double' : '') + '. Change le numéro de l’une d’elles (champ « Numéro de la carte » du menu Fichier).';
  }
  function trousTexte(liste) {
    var t = trous(liste); if (!t.length) return '';
    return t.length === 1 ? 'Attention : la carte n° ' + t[0] + ' n’existe pas' : 'Attention : les cartes n° ' + plages(t) + ' n’existent pas';
  }
  function code(rec) { return window.TMNum && typeof rec.num === 'number' ? TMNum.codeVu(rec) : ''; }
  function optim(rec) { return window.TMOptim ? TMOptim.etatFond(rec.id) : ''; }
  function vignetteHtml(rec) {
    var en = rec.id === vue.courant, al = window.TMExportSerie ? TMExportSerie.alerte(rec.id) : '';   // point 336 : signalée par le dernier enregistrement de la série
    // Point 96 : une carte pas encore ouverte s'ouvre toute seule : petit logo qui tourne (plus de « à ouvrir »).
    return '<button type="button" class="lb-v' + (en ? ' en-cours' : '') + (rec.attente ? ' attente' : '') + (rec.valide ? ' valide' : '') + (al ? ' alerte' : '') + '" data-id="' + esc(rec.id) + '" title="' + esc((code(rec) ? code(rec) + ' · ' : '') + (rec.titre || 'Sans titre')) + (rec.aOptimiser ? ' (' + (optim(rec) || 'à optimiser') + ')' : rec.attente ? ' (ouverture automatique en cours)' : '') + '">' +
      '<span class="lb-img">' + (rec.vignette ? '<img alt="" src="' + rec.vignette + '">' : '') + '<b class="lb-ok' + (rec.valide ? '' : ' non') + '" data-v="1" title="' + (rec.valide ? 'Carte validée (finie). Clic : la remettre en cours.' : 'Clic : valider la carte (finie)') + '">' + (rec.valide ? '✓' : '') + '</b>' + (rec.aVerifier && !rec.valide ? '<b class="lb-verif" title="Carte optimisée automatiquement, à vérifier (la coche verte retire cette marque)">à vérifier</b>' : '') + (al ? '<b class="lb-alerte" title="À regarder : ' + esc(al) + '">!</b>' : '') + (rec.aConfirmer ? '<b class="lb-att" title="Icônes à confirmer">' + rec.aConfirmer + '</b>' : '') + (rec.aOptimiser && !rec.valide && !en ? '<b class="lb-optim" title="Les propositions se préparent en arrière-plan, une carte après l’autre">' + (optim(rec) || 'à optimiser') + '</b>' : rec.attente ? '<span class="as-spin"></span>' : '') + '</span>' +
      // Point 528 : numéro de la carte (« CE040 ») sur toutes les vignettes, au-dessus du nom.
      (code(rec) ? '<b class="lb-num">' + esc(code(rec)) + '</b>' : '') + '<span class="lb-nom">' + esc(rec.titre ? String(rec.titre).toLocaleUpperCase('fr-FR') : 'Sans titre') + '</span></button>';   // point 62 : plus de pastilles
  }
  function placeHtml(it) {
    var c = window.TMNum && typeof it.num === 'number' ? TMNum.codePour(lot.code, it.num) : '';
    return '<div class="lb-v place ' + it.etat + '" title="' + esc(it.nom) + (it.err ? ' : ' + esc(it.err) : '') + '"><span class="lb-img">' + (it.vignette ? '<img alt="" src="' + it.vignette + '">' : '') +
      (it.etat === 'lecture' ? '<span class="as-spin"></span>' : it.etat === 'erreur' ? '<b class="lb-err">erreur</b>' : '') + '</span><span class="lb-nom">' + (c ? '<b>' + esc(c) + '</b> ' : '') + esc(it.nom) + '</span></div>';
  }
  // Point 345 : filtre de la bande, choisi dans l'analyse de la série (js/analyse-serie.js). Les autres cartes sont seulement
  // cachées : rien n'est supprimé. f = { code, ids, pastilles: [{ cle, nom }], retirer(cle), tout() } ; null = tout montrer.
  var _filtre = null;
  function filtreActif() { return _filtre && vue.serie && majus(_filtre.code) === majus(vue.serie.code) ? _filtre : null; }
  function cachee(id) { var f = filtreActif(); return !!f && f.ids.indexOf(id) < 0; }
  function filtrer(f) {
    var avant = _filtre; _filtre = f && f.pastilles && f.pastilles.length ? f : null;
    if (_filtre && (!avant || avant.pastilles.length !== _filtre.pastilles.length)) { lsSet(LS_PLIE, null); lsSet(LS_FERMEE, null); var d = document.querySelector('#lot-bande .lb-defile'); if (d) d.scrollLeft = 0; }
    if (avant || _filtre) majBande();
  }
  function filtreHtml(liste) {
    var f = filtreActif(); if (!f) return '';
    var n = liste.filter(function (c) { return !cachee(c.id); }).length;
    return '<span class="sb-filtre"><b>' + n + ' carte' + (n > 1 ? 's' : '') + ' sur ' + liste.length + '</b>' + f.pastilles.map(function (p) {
      return '<button type="button" class="sb-pastille" data-a="filtre-moins" data-f="' + esc(p.cle) + '" title="Retirer ce filtre">' + esc(p.nom) + ' ✕</button>'; }).join('') +
      '<button type="button" class="sb-b" data-a="filtre-tout" title="Retire tous les filtres : toute la série revient dans la bande">Tout afficher</button></span>';
  }
  // Point 134 (habillage 9) : valider / dévalider une carte (bouton de Fichier ou V de sa vignette).
  function basculerValide(id) {
    id = id || C().courante(); if (!id) return Promise.resolve();
    return C().lire(id).then(function (r) {
      if (!r) return;
      var oui = !r.valide, ici = id === C().courante();
      if (oui && window.TMOptim) TMOptim.validee(id);   // propositions pas encore commencées : annulées
      if (ici) return C().marquer(oui ? { valide: true, aVerifier: null, aOptimiser: null } : { valide: null }).then(function () { if (oui && window.TMOptim && TMOptim.cocheSuivante()) return ouvrirProchaine(id); });
      if (r.valide) { delete r.valide; delete r.valideSig; } else { C().signer(r); delete r.aVerifier; }
      return C().ecrireCarte(r).then(function () { if (oui) C().vientDEtreValidee(r); });
    }).then(majBande);
  }
  // Point 341 : après « Valider la carte », la carte suivante de la bande s'ouvre (la prochaine pas encore validée ; bande filtrée :
  // la suivante du filtre). Après la dernière, rien ne se passe. Se coupe dans Paramètres.
  function ouvrirProchaine(id) {
    var l = vue.cartes || [], i = l.map(function (c) { return c.id; }).indexOf(id); if (i < 0) return;
    var reste = l.slice(i + 1).filter(function (c) { return !c.valide && !cachee(c.id); }), p = reste[0];
    // Point 501 : « cartes sûres d'abord » : celles qui ont une alerte ou une lecture à confirmer passent à la fin (toute la bande est relue).
    if (lsGet(LS_SURES) === '1') { reste = reste.concat(l.slice(0, i).filter(function (c) { return !c.valide && !cachee(c.id); })); p = reste.filter(function (c) { return !delicate(c); })[0] || reste[0]; }
    if (!p) return;
    if (lot) lot.dernierAuto = null;
    return construire(p.id).then(function () { if (window.TMErgo && TMErgo.deselectAll) { TMErgo.deselectAll(); drawProject(); } });
  }
  function delicate(c) { return !!(c.aConfirmer || (window.TMExportSerie && TMExportSerie.alerte(c.id))); }
  // Point 501 : touche Alt + N : la carte suivante à faire, sans valider celle-ci.
  function prochaine() { var id = C().courante(); return id && Promise.resolve(ouvrirProchaine(id)); }
  // Point 320 : carte ouverte depuis le bilan de « Enregistrer toutes les cartes de la série » ; sa bande se déplie pour la montrer.
  function ouvrirDepuisBilan(id) {
    return C().lire(id).then(function (r) {
      if (!r) { toast('Cette carte n’existe plus.'); return; }
      lsSet(LS_FERMEE, null); lsSet(LS_PLIE, null);
      if (window.TMErgo && TMErgo.deselectAll) TMErgo.deselectAll();
      if (lot) lot.dernierAuto = null;
      return (id === C().courante() ? Promise.resolve(typeof hideStart === 'function' && hideStart()) : construire(id)).then(function () { reserver(); majBande(); if (window.TMErgo && TMErgo.deselectAll) { TMErgo.deselectAll(); drawProject(); } });
    });
  }
  function clicZone(ev) {
    var ok = ev.target.closest('.lb-ok[data-v]');
    if (ok) { var vv = ok.closest('.lb-v[data-id]'); if (vv) { ev.stopPropagation(); basculerValide(vv.getAttribute('data-id')); return; } }
    var v = ev.target.closest('.lb-v[data-id]');
    if (v) {
      if (window.TMErgo && TMErgo.deselectAll) TMErgo.deselectAll();   // point 78 : les flèches passent ensuite d'une carte à l'autre
      var id = v.getAttribute('data-id'); if (id !== C().courante()) { if (lot) lot.dernierAuto = null; construire(id).then(function () { if (window.TMErgo && TMErgo.deselectAll) { TMErgo.deselectAll(); drawProject(); } }); } return;
    }
    var b = ev.target.closest('[data-a]'); if (!b) return;
    var a = b.getAttribute('data-a');
    if (a === 'valider') basculerValide();
    else if (a === 'dupliquer') { if (C()) C().dupliquer(); }
    else if (a === 'plier') { lsSet(LS_PLIE, lsGet(LS_PLIE) === '1' ? null : '1'); reserver(); majBande(); }
    else if (a === 'analyser') analyserSerie();
    else if (a === 'filtre-moins') { if (_filtre) _filtre.retirer(b.getAttribute('data-f')); }
    else if (a === 'filtre-tout') { if (_filtre) _filtre.tout(); }
    else if (a === 'ajouter') ajouterUneCarte();
    else if (a === 'optimiser-ajout') TMOptim.ajouter();
    else if (a === 'optimiser') TMOptim.demarrer();
    else if (a === 'optimiser-mode') { openSettings(); switchSettingsTab('optim'); }
    else if (a === 'supprimer') supprimerCarte();
    else if (a === 'recharger') choisirRechargement();
    else if (a === 'generer') { if (window.TMSerieGen && vue.serie) TMSerieGen.fenetreUne(vue.serie); }
    else if (a === 'gen-stop') { if (window.TMSerieGen) TMSerieGen.arreter(); }
    else if (a === 'inconnues') { var p = TMImport.pendingUnknowns(); if (p.length && window.TMErgo) { TMErgo.deselectAll(); TMErgo.selectId(p[0]); } }
  }
  // Point 115 (habillage 7) : « Ajouter une carte » : choix image de carte OU fichier RAW, puis le sélecteur de fichiers.
  function ajouterUneCarte() {
    var s = vue.serie;
    var dlg = TMDialogue.choisir((s ? 'Que veux-tu ajouter à la série « ' + (s.nom || s.code) + ' » ? La carte prend le dernier numéro + 1.' : 'Quelle carte veux-tu ouvrir ? Elle reste hors série.') +
      '\nTu peux aussi glisser-déposer ici une image de carte ou un fichier RAW (un ou plusieurs).',
      [{ texte: 'Une image de carte', valeur: 'image' }, { texte: 'Un fichier RAW', valeur: 'raw' }, { texte: 'Une carte vierge', valeur: 'vierge' }], 'Ajouter une carte');
    // Point 215 (habillage 18) : glisser-déposer sur TOUT l'écran « Ajouter une carte » : chaque fichier déposé devient une
    // nouvelle carte (image = même chemin que « Importer une carte », RAW = ouverture), sans cliquer sur les boutons.
    var ovs = document.querySelectorAll('.overlay.tm-dialogue'), ov = ovs[ovs.length - 1], depose = null;
    var msg = document.createElement('div'); msg.className = 'tm-depot-msg'; msg.textContent = 'Déposez pour ajouter';
    if (ov) ov.appendChild(msg);
    function dSur(ev) { if (!avecFichiers(ev)) return; ev.preventDefault(); ev.stopPropagation(); if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'copy'; if (ov) ov.classList.add('tm-depot-ecran'); }
    function dHors(ev) { if (!ev.relatedTarget && ov) ov.classList.remove('tm-depot-ecran'); }
    function dDepot(ev) {
      if (!avecFichiers(ev)) return;
      ev.preventDefault(); ev.stopPropagation();
      var l = Array.prototype.slice.call(ev.dataTransfer.files || []).filter(function (f) { return /^image\//.test(f.type) || /\.(png|jpe?g|webp)$/i.test(f.name); });
      if (ov) ov.classList.remove('tm-depot-ecran');
      if (!l.length) { toast('Dépose une image de carte ou un fichier RAW (PNG, JPEG ou WebP).'); return; }
      depose = l; var x = ov && ov.querySelector('[id^="tm-dlg-"][id$="-close"]'); if (x) x.click();
    }
    window.addEventListener('dragover', dSur, true); window.addEventListener('dragleave', dHors, true); window.addEventListener('drop', dDepot, true);
    dlg.then(function (v) {
      window.removeEventListener('dragover', dSur, true); window.removeEventListener('dragleave', dHors, true); window.removeEventListener('drop', dDepot, true);
      if (depose) { if (s && vue.serie) importerFichiers(depose, { serie: vue.serie, aLaSuite: true }); else importerFichiers(depose, {}); return; }
      if (!v) return;
      // Point 208 (habillage 17) : « Une carte vierge » = écran « Choisir un type de carte » (comme « Créer une carte »), série
      // courante présélectionnée (Hors série sinon) ; la carte prend le dernier numéro de la série + 1.
      if (v === 'vierge') {
        var code = s && vue.serie ? vue.serie.code : '';
        C().enregistrer(true);
        var pret = code ? C().dernierNumero(code, vue.serie.id).then(function (m) { if (window.TMNum && TMNum.fixerProchain) TMNum.fixerProchain(code, m + 1, true); }) : Promise.resolve();
        pret.catch(function (e) { console.warn('[TM]', e); }).then(function () { if (window.TMAccueil && TMAccueil.ouvrirTypes) TMAccueil.ouvrirTypes(code); });
        return;
      }
      var fi = document.createElement('input'); fi.type = 'file'; fi.multiple = true; fi.style.display = 'none';
      fi.accept = v === 'raw' ? 'image/png,.png' : 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp';
      fi.onchange = function () { var l = Array.prototype.slice.call(fi.files || []); fi.remove(); if (!l.length) return; if (s && vue.serie) importerFichiers(l, { serie: vue.serie, aLaSuite: true }); else importerFichiers(l, {}); };
      document.body.appendChild(fi); fi.click();
    });
  }
  function avecFichiers(ev) { var tp = ev.dataTransfer && ev.dataTransfer.types; return !!(tp && Array.prototype.indexOf.call(tp, 'Files') >= 0); }
  function brancherDepot(z) {
    // Point 215 (habillage 18) : la bande accepte aussi les cartes déposées HORS série (elles s'ouvrent comme de nouvelles cartes).
    z.addEventListener('dragover', function (ev) { if (!avecFichiers(ev)) return; ev.preventDefault(); ev.stopPropagation(); z.classList.add('sb-depot'); });
    z.addEventListener('dragleave', function (ev) { if (!z.contains(ev.relatedTarget)) z.classList.remove('sb-depot'); });
    z.addEventListener('drop', function (ev) {
      z.classList.remove('sb-depot');
      if (!avecFichiers(ev)) return;
      ev.preventDefault(); ev.stopPropagation();
      var l = Array.prototype.slice.call(ev.dataTransfer.files || []);
      if (l.length) { if (vue.serie) importerFichiers(l, { serie: vue.serie, aLaSuite: true }); else importerFichiers(l, {}); }
    });
  }
  // Point 98 : ouvrir la bande d'une série (clic dans « Éditer une série ») : sa première carte s'ouvre, puis toutes les
  // autres s'ouvrent en arrière-plan (point 96).
  function ouvrirBande(s) {
    lsSet(LS_FERMEE, null); lsSet(LS_PLIE, null);
    if (window.TMNum) TMNum.choisirSerie(s.code);
    if (C().activerSerie) C().activerSerie(s.id);
    return cartesDeLaSerie(s.code).then(function (l) {
      if (!l.length) { if (typeof showStart === 'function') showStart('types'); toast('La série « ' + (s.nom || s.code) + ' » n’a pas encore de carte : choisis un type de carte.'); return; }
      var pret = l.filter(function (c) { return !c.attente; })[0] || l[0];
      return construire(pret.id).then(function () { majBande(); return ouvrirEnAttente(s.code, true); });
    }).then(majBande);
  }

  // ---------- Point 96 : ouverture automatique des cartes « en attente » (lues ou générées), en arrière-plan ----------
  // Chaque carte est construite dans l'éditeur sous un voile (petit logo qui tourne), puis la carte en cours est rouverte
  // avec son historique Annuler / Refaire. Rien n'est perdu : chaque carte est enregistrée dans « Mes cartes ».
  var _ouvr = null, _derniereAction = 0;
  ['pointerdown', 'keydown', 'wheel'].forEach(function (t) { document.addEventListener(t, function () { if (!_ouvrantes) _derniereAction = performance.now(); }, true); });
  var _ouvrantes = 0;
  function voile(texte) {
    var st = $('canvas-stage') || $('main-content'); if (!st) return;
    var v = $('serie-voile');
    if (texte === false) { if (v) v.classList.add('cache'); return; }
    if (!v) {
      v = document.createElement('div'); v.id = 'serie-voile';
      v.innerHTML = '<div class="sv-boite"><span class="as-spin"></span><span id="sv-texte"></span></div>';
      st.appendChild(v);
    }
    $('sv-texte').textContent = texte || '';
    v.classList.remove('cache');
  }
  // saufOptim (point 321) : les cartes qui attendent leur optimisation restent fermées, elles se préparent en coulisses.
  function ouvrirEnAttente(codeS, saufOptim) {
    if (_ouvr) return _ouvr;
    codeS = codeS || (window.TMNum ? TMNum.etat().serie : '');
    if (!codeS || !C()) return Promise.resolve(0);
    if (lot && !lot.fini) return Promise.resolve(0);   // la lecture en cours construit elle-même ses cartes
    var retour = null, histo = null, faites = 0;
    _ouvr = TMOnglets.unSeul('ouverture', function () { return cartesDeLaSerie(codeS).then(function (l) {
      var att = l.filter(function (c) { return c.attente && !(saufOptim && c.aOptimiser) && ouvrable(c); });
      if (!att.length) return;
      var s = $('start-screen'), surAccueil = !!(s && s.style.display !== 'none');
      retour = C().courante();
      if (!surAccueil && typeof undoHistory !== 'undefined') histo = { h: undoHistory.slice(), i: undoIndex };
      _ouvrantes++;
      return Promise.resolve(C().enregistrer(true)).then(function () {
        return att.reduce(function (p, c, k) {
          return p.then(function () {
            voile('Ouverture des cartes de la série : ' + (k + 1) + ' sur ' + att.length + '…');
            return construire(c.id).then(function () { faites++; });
          });
        }, Promise.resolve());
      }).then(function () {
        if (!retour) return;
        return C().lire(retour).then(function (r) {
          if (!r) return;
          return construire(retour).then(function () {
            if (histo && histo.h.length) { undoHistory = histo.h; undoIndex = histo.i; if (typeof updateUndoButtons === 'function') updateUndoButtons(); }
            if (surAccueil && typeof showStart === 'function') showStart();
          });
        });
      });
    }); }).catch(function (e) { console.warn('[TM]', e); }).then(function () {
      if (_ouvrantes) _ouvrantes--;
      voile(false); _ouvr = null; majBande();
      if (window.TMErgo && TMErgo.deselectAll) { try { TMErgo.deselectAll(); drawProject(); } catch (e) { console.warn('[TM]', e); } }
      return faites;
    });
    return _ouvr;
  }
  // Toutes les ~1,5 s : une carte en attente dans la série en cours, et personne n'a touché à rien depuis 4 secondes.
  function ouvertureAuto() {
    if (_ouvr || enLot() || (lot && !lot.fini) || !vue.serie) return;
    if (!vue.cartes || !vue.cartes.some(function (c) { return c.attente && !c.aOptimiser && ouvrable(c); })) return;
    if (performance.now() - _derniereAction < 4000) return;
    if (document.querySelector('.overlay:not(.hidden)')) return;
    if (window.TMErgo && TMErgo.texteEnEdition && TMErgo.texteEnEdition()) return;
    var cv = $('cmcanvas'); if (cv && cv.classList.contains('dragging')) return;
    ouvrirEnAttente(vue.serie.code, true);
  }

  // ---------- Point 598 : recharger la carte en cours depuis un fichier RAW ----------
  function choisirRechargement() {
    var id = C().courante(), fi = document.createElement('input'); fi.type = 'file'; fi.accept = 'image/png,.png'; fi.style.display = 'none'; fi.id = 'sb-recharger';
    fi.onchange = function () { var f = fi.files && fi.files[0]; fi.remove(); if (f) recharger(id, f); };
    fi.addEventListener('cancel', function () { fi.remove(); });
    var vieux = $('sb-recharger'); if (vieux) vieux.remove();
    document.body.appendChild(fi); fi.click();
  }
  // Le RAW est lu AVANT la question, et l'ancienne carte revient si le fichier ne s'ouvre pas.
  function recharger(id, f) {
    return classer(f).then(function (c) {
      if (c.genre !== 'raw') { TMDialogue.alerte('« ' + f.name + ' » n’est pas un fichier RAW du site. Choisis un fichier dont le nom commence par RAW_ : la carte n’a pas changé.'); return; }
      return C().enregistrer(true).then(function () { return C().lire(id); }).then(function (rec) {
        if (!rec) { toast('Cette carte n’existe plus.'); return; }
        return TMDialogue.confirmer('Remplacer le contenu de la carte ' + (code(rec) ? code(rec) + ' ' : '') + '« ' + (rec.titre || 'Sans titre') + ' » par celui de « ' + f.name + ' » ?\nElle garde son numéro et sa place dans la série.', { titre: 'Recharger depuis un RAW', oui: 'Remplacer' }).then(function (ok) {
          if (!ok || id !== C().courante()) return;
          var neuve = Object.assign({}, rec, { attente: true, contenu: { genre: 'raw' }, src: c.src, fichier: f.name, numLettre: rec.numLettre || '' });
          ['valide', 'valideSig', 'aVerifier', 'aOptimiser'].forEach(function (k) { delete neuve[k]; });
          if (lot) lot.dernierAuto = null;
          return C().ecrireCarte(neuve).then(function () { return construire(id); }).then(function (r) {
            if (r === false) return C().ecrireCarte(rec).then(function () { return C().ouvrirCarte(id, { garderCourante: true }); });
            if (window.TMErgo && TMErgo.deselectAll) { TMErgo.deselectAll(); drawProject(); }
            toast('Carte rechargée depuis « ' + f.name + ' ».');
          });
        });
      });
    }).catch(function (e) { toast('Fichier non ouvert : ' + (e && e.message || e)); }).then(majBande);
  }

  // ---------- Point 92 : supprimer la carte en cours de la série ----------
  function supprimerCarte() {
    var id = C().courante(); if (!id || !vue.serie) return Promise.resolve();
    var l = vue.cartes || [], i = -1;
    l.forEach(function (c, k) { if (c.id === id) i = k; });
    if (i < 0) { toast('Cette carte ne fait pas partie de la série.'); return Promise.resolve(); }
    var c = l[i], voisineId = (l[i + 1] || l[i - 1] || {}).id || null, codeS = vue.serie.code;
    return TMDialogue.confirmer('Supprimer la carte ' + (code(c) ? code(c) + ' ' : '') + '« ' + (c.titre || 'Sans titre') + ' » de la série ? Elle disparaît aussi de « Mes cartes » (les fichiers déjà exportés ne sont pas touchés). Les autres cartes gardent leur numéro.', { oui: 'Supprimer la carte', danger: true }).then(function (ok) {
      if (!ok) return;
      return C().effacerCarte(id).then(function () {
        // Le prochain numéro reste « dernier + 1 » (une carte supprimée à la fin libère son numéro).
        return cartesDeLaSerie(codeS);
      }).then(function (reste) {
        var max = 0; reste.forEach(function (x) { if (typeof x.num === 'number' && x.num > max) max = x.num; });
        if (window.TMNum && TMNum.fixerProchain) TMNum.fixerProchain(codeS, max + 1);
        toast('Carte supprimée. Les autres cartes gardent leur numéro.');
        if (voisineId) return construire(voisineId);
        if (typeof showStart === 'function') showStart('types');
      }).then(majBande);
    });
  }
  // Point 92 : « Renuméroter la série » (Fichier) : 1, 2, 3… dans l'ordre de la bande, après confirmation.
  function renumeroter() {
    var codeS = window.TMNum ? TMNum.etat().serie : '';
    if (!codeS) { toast('Aucune série en cours.'); return Promise.resolve(); }
    var retour = C().courante();
    return C().enregistrer(true).then(function () { return cartesDeLaSerie(codeS); }).then(function (l) {
      if (!l.length) return;
      var t = trous(l);
      return TMDialogue.confirmer('Renuméroter les ' + l.length + ' cartes de la série de 1 à ' + l.length + ', dans l’ordre de la bande ?' + (t.length ? ' (numéros manquants aujourd’hui : ' + plages(t) + ')' : '') + '\nLes fichiers déjà exportés gardent leur ancien numéro.', { oui: 'Renuméroter', non: 'Annuler', titre: 'Renuméroter la série' }).then(function (ok) {
        if (!ok) return;
        return C().renumeroter(l.map(function (c) { return c.id; })).then(function (n) {
          if (window.TMNum && TMNum.fixerProchain) TMNum.fixerProchain(codeS, l.length + 1, true);
          toast(n ? n + ' carte' + (n > 1 ? 's' : '') + ' renumérotée' + (n > 1 ? 's' : '') + '.' : 'Les numéros se suivaient déjà.');
          if (n && retour) return construire(retour);
        });
      });
    }).then(majBande);
  }
  // Point 98 : « Renommer la série » (Fichier) : nom unique (point 90).
  // Point 143 (habillage 9) : le nom de la série se change dans son champ du menu Fichier (plus de « Renommer la série »).
  function renommerEn(v) {
    var codeS = window.TMNum ? TMNum.etat().serie : '';
    return fichesSeries().then(function (series) {
      var f = C().ficheDeCode(series, codeS);
      if (!f) { toast('Aucune série en cours.'); return; }
      v = String(v || '').trim();
      if (!v || v === f.nom) { majBande(); return; }
      if (nomPris(series, v, f.id)) { TMDialogue.alerte('Une série s’appelle déjà « ' + v + ' ». Choisis un autre nom.'); majBande(); return; }
      f.nom = v;
      return C().ecrireSerie(f).then(function () { majBande(); toast('Série renommée : « ' + v + ' ».'); });
    });
  }
  function nomPris(series, nom, sauf) {
    var n = String(nom || '').trim().toLocaleLowerCase('fr-FR');
    return series.some(function (s) { return s.id !== sauf && String(s.nom || '').trim().toLocaleLowerCase('fr-FR') === n; });
  }

  // ---------- Point 67 : place de la bande réservée (hauteur fixe) dès qu'une série est active ----------
  function reserver() {
    var b = $('lot-bande'); if (!b) return;
    var code = window.TMNum ? TMNum.etat().serie : '';
    var on = !!code && lsGet(LS_PLIE) !== '1' && lsGet(LS_FERMEE) !== majus(code);
    b.classList.toggle('reserve', on || !b.classList.contains('vide'));
  }

  // ---------- Point 78 : flèches gauche / droite = carte précédente / suivante de la bande ----------
  function ordreBande() { return Array.prototype.map.call(document.querySelectorAll('#lot-bande .lb-v[data-id]:not(.lb-cachee), #lot-bande .lb-v.en-cours'), function (v) { return v.getAttribute('data-id'); }); }
  function rienDeSelectionne() {
    if (typeof selectedLayerId !== 'undefined' && selectedLayerId) return false;
    if (typeof keyFocusLayer !== 'undefined' && keyFocusLayer) return false;
    if (typeof groupSelection !== 'undefined' && groupSelection && groupSelection.length) return false;
    if (document.querySelector('#layerlist .groupcheck:checked')) return false;
    return true;
  }
  function voisine(sens) {
    var l = ordreBande(), i = l.indexOf(C() ? C().courante() : null);
    if (!l.length || i < 0) return null;
    var j = i + sens; return j >= 0 && j < l.length ? l[j] : null;
  }
  function changerDeCarte(sens) {
    var id = voisine(sens); if (!id) return false;
    if (lot) lot.dernierAuto = null;
    Promise.resolve(C().enregistrer ? C().enregistrer(true) : null).then(function () { return construire(id); }).then(function () {
      // La carte ouverte n'a rien de sélectionné : les flèches continuent de passer d'une carte à l'autre.
      if (window.TMErgo && TMErgo.deselectAll) { TMErgo.deselectAll(); drawProject(); }
    });
    return true;
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.defaultPrevented) return;
    var t = e.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
    if (window.TMErgo && TMErgo.texteEnEdition && TMErgo.texteEnEdition()) return;
    if (document.querySelector('.overlay:not(.hidden)')) return;
    var b = $('lot-bande'); if (!b || b.classList.contains('vide') || !b.querySelector('.lb-v[data-id]')) return;
    if (!rienDeSelectionne() || enLot()) return;
    if (changerDeCarte(e.key === 'ArrowLeft' ? -1 : 1)) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);

  // ---------- Point 61 : enregistrer toutes les cartes de la série ----------
  // Point 83 : cartes de la FICHE de la série (identifiant), pas seulement de la même lettre.
  function cartesDeLaSerie(codeS) {
    return Promise.all([C().liste(), fichesSeries()]).then(function (r) {
      var cartes = r[0], series = r[1], f = C().ficheDeCode(series, codeS);
      return cartes.filter(function (c) { if (majus(c.serie) !== majus(codeS)) return false; var x = C().serieDeCarte(c, series); return f ? !!x && x.id === f.id : true; })
        .sort(function (a, b) { return (a.num == null ? 1e9 : a.num) - (b.num == null ? 1e9 : b.num) || (a.cree || 0) - (b.cree || 0); });
    });
  }
  function enregistrerToute() {
    var codeS = window.TMNum ? TMNum.etat().serie : '';
    if (!codeS) { toast('Aucune série en cours : ouvre d’abord une carte de la série.'); return Promise.resolve(); }
    if (enLot() || (lot && !lot.fini)) { toast('Attends la fin de la lecture des cartes.'); return Promise.resolve(); }
    return C().mettreAJour().then(function () { return cartesDeLaSerie(codeS); }).then(function (l) {
      if (!l.length) { toast('La série ' + codeS + ' n’a pas encore de carte.'); return; }
      // Point 296 : dossiers choisis au début, cartes dessinées en coulisses (js/export-serie.js).
      return TMExportSerie.serie(codeS, l);
    });
  }
  // Points 92 et 98 (habillage 6) : actions de la série dans la rubrique Fichier (visibles seulement dans une série).
  // Point 143 (habillage 9) : le menu Fichier garde, pour une série, le nom de la série (modifiable, à gauche du champ
  // « Série »), « Enregistrer toutes les cartes de la série », « Renuméroter la série » et l'alerte des numéros manquants.
  function brancherFichier() {
    var ref = $('btn-export-raw'); if (!ref || $('btn-export-serie')) return !!ref;
    var lg = document.querySelector('#num-bloc .num-ligne'), sl = lg && lg.querySelector('label[for="num-serie"]');
    if (sl) {
      var nm = document.createElement('span'); nm.id = 'num-serie-nom-l'; nm.style.display = 'none';
      nm.innerHTML = '<label for="num-serie-nom">Nom</label><input id="num-serie-nom" type="text" maxlength="60" autocomplete="off" spellcheck="false" title="Nom entier de la série (la lettre ne change pas). Entrée pour valider.">';
      lg.insertBefore(nm, sl);
      var ni = $('num-serie-nom');
      ni.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') ni.blur(); if (e.key === 'Escape') { ni.value = vue.serie ? (vue.serie.nom || '') : ''; ni.blur(); } });
      ni.addEventListener('change', function () { renommerEn(ni.value); });
    }
    var d = document.createElement('div'); d.id = 'ligne-export-serie'; d.style.display = 'none';
    d.innerHTML = '<button type="button" class="btn btn-g" id="btn-export-serie" title="Toutes les cartes de la série en cours, d’un coup : les images (600 DPI) dans un dossier, les RAW dans un autre. Tu peux continuer à travailler pendant ce temps">Enregistrer toutes les cartes de la série</button>' +
      '<button type="button" class="btn btn-g" id="btn-serie-excel" title="Un tableau Excel avec une ligne par carte : numéro, titre, coût, badges, prérequis, textes, production, PV, ambiance. À donner à une IA, ou à recharger dans « Analyser une série »">Exporter l’Excel</button>' +
      '<button type="button" class="btn btn-g" id="btn-serie-renum" title="Renumérote 1, 2, 3… dans l’ordre de la bande (après confirmation)">Renuméroter la série</button>' +
      '<div class="sb-trou" id="serie-trous" style="display:none"></div>';
    var bl = $('num-bloc'); bl.appendChild(d);
    $('btn-export-serie').onclick = function () { enregistrerToute(); };
    $('btn-serie-excel').onclick = function () { var c = window.TMNum ? TMNum.etat().serie : ''; if (c) Promise.resolve(C().enregistrer(true)).then(function () { return TMSeriesExcel.exporter(c); }); };
    $('btn-serie-renum').onclick = function () { renumeroter(); };
    return true;
  }
  function majFichier(rec) {
    brancherExtension();
    var e = $('ext-serie-ligne'); if (e) e.style.display = vue.serie ? '' : 'none';
    var bv = $('btn-valider-carte');
    if (bv && rec !== undefined) {
      var ok = !!(rec && rec.valide);
      bv.classList.toggle('on', ok); bv.textContent = ok ? 'Carte validée ✓' : 'Valider la carte';
      if (window.TMOptim) TMOptim.valideVue(ok);   // point 333 : bouton sous la carte
      bv.title = ok ? 'Carte validée (finie). Clic : la remettre en cours.' : 'Marquer la carte comme finie (aussi fait tout seul à l’export) : un V vert apparaît sur sa vignette';
    }
    if (!brancherFichier()) return;
    var enSerie = !!(window.TMNum && TMNum.etat().serie);
    var d = $('ligne-export-serie'); if (d) d.style.display = enSerie ? '' : 'none';
    var nl = $('num-serie-nom-l'), ni = $('num-serie-nom');
    if (nl) nl.style.display = vue.serie ? '' : 'none';
    if (ni && document.activeElement !== ni) ni.value = vue.serie ? (vue.serie.nom || '') : '';
    var tr = $('serie-trous');
    var dbl = vue.serie ? memesNumerosTexte(vue.cartes) : '';
    if (tr) { var t = vue.serie ? [trousTexte(vue.cartes), dbl].filter(Boolean).join('. ') : ''; tr.textContent = t; tr.style.display = t ? '' : 'none'; }
    // Point 778 : dit une fois, en bas de l'écran, dès qu'un numéro en double apparaît (le rappel reste dans le menu Fichier).
    if (dbl && dbl !== _dblDit && !enLot() && !_ouvr) toast(dbl);
    if (!enLot() && !_ouvr) _dblDit = dbl;
  }

  // ---------- Point 87 : « Appliquer à toutes les cartes de la série » (icônes d'extension) ----------
  // Bouton sous la grille « Icône d'extension » de la barre de gauche (dans une série seulement). Les icônes d'extension de
  // la carte en cours remplacent celles de toutes les autres cartes de la série, et deviennent celles de la série (les
  // prochaines cartes les reçoivent toutes seules). Chaque carte est ouverte sous le voile, puis la carte en cours revient.
  function brancherExtension() {
    var g = $('icons_extensions'); if (!g || $('ext-serie-ligne')) return;
    var d = document.createElement('div'); d.id = 'ext-serie-ligne'; d.style.display = 'none';
    d.innerHTML = '<a href="#" class="sb-item" id="ext-serie-appliquer" title="Pose les icônes d’extension de cette carte sur TOUTES les cartes de la série (les anciennes sont remplacées), et sur les prochaines cartes de la série">Appliquer à toutes les cartes de la série</a>';
    g.parentNode.insertBefore(d, g.nextSibling);
    $('ext-serie-appliquer').onclick = function (e) { e.preventDefault(); appliquerIcones(); };
  }
  function extCalques() {
    var out = [];
    Object.keys(aLayers).forEach(function (id) { var l = aLayers[id], b = l && l.type === 'block' ? blockList[l.iNum] : null; if (b && b.putUnder === 'icons_extensions') out.push({ id: id, cle: b.src }); });
    return out;
  }
  function appliquerIcones() {
    if (!vue.serie) return Promise.resolve();
    var fiche = vue.serie, cles = extCalques().map(function (x) { return x.cle; }), retour = C().courante();
    var histo = typeof undoHistory !== 'undefined' ? { h: undoHistory.slice(), i: undoIndex } : null, n = 0;
    var txt = cles.length ? 'Poser ' + (cles.length > 1 ? 'les ' + cles.length + ' icônes d’extension' : 'l’icône d’extension') + ' de cette carte sur toutes les cartes de la série « ' + (fiche.nom || fiche.code) + ' » ? Leurs icônes d’extension actuelles sont remplacées.'
      : 'Cette carte n’a pas d’icône d’extension : retirer les icônes d’extension de toutes les cartes de la série « ' + (fiche.nom || fiche.code) + ' » ?';
    return TMDialogue.confirmer(txt, { oui: 'Appliquer à toute la série', titre: 'Icônes d’extension de la série' }).then(function (ok) {
      if (!ok) return;
      fiche.icones = cles.map(function (k) { return 'icons_extensions/' + k; }); fiche.icone = fiche.icones[0] || '';
      return C().ecrireSerie(fiche).then(function () { return ouvrirEnAttente(fiche.code); }).then(function () { return C().enregistrer(true); }).then(function () { return cartesDeLaSerie(fiche.code); }).then(function (l) {
        var autres = l.filter(function (c) { return c.id !== retour && !c.attente; });
        _ouvrantes++;
        return autres.reduce(function (p, c, k) {
          return p.then(function () {
            voile('Icônes d’extension : carte ' + (k + 1) + ' sur ' + autres.length + '…');
            return construire(c.id).then(function () {
              var avant = extCalques().map(function (x) { return x.cle; }).sort().join('|');
              if (avant === cles.slice().sort().join('|')) return;
              extCalques().forEach(function (x) { try { TMErgo.removeLayer(x.id); } catch (e) { console.warn('[TM]', e); } });
              cles.forEach(function (k2) { try { TMErgo.extPoser(k2); } catch (e) { console.warn('[TM]', e); } });
              drawProject(); saveToHistory(); if (typeof autoSaveImmediately === 'function') autoSaveImmediately();
              n++;
              return C().enregistrer(true);
            });
          });
        }, Promise.resolve()).then(function () {
          if (!retour) return;
          return construire(retour).then(function () { if (histo && histo.h.length) { undoHistory = histo.h; undoIndex = histo.i; if (typeof updateUndoButtons === 'function') updateUndoButtons(); } });
        });
      }).catch(function (e) { console.warn('[TM]', e); }).then(function () {
        if (_ouvrantes) _ouvrantes--;
        voile(false); majBande();
        toast(n ? 'Icônes d’extension appliquées à ' + n + ' carte' + (n > 1 ? 's' : '') + ' de la série (et aux prochaines cartes).' : 'Toutes les cartes de la série avaient déjà ces icônes d’extension.');
      });
    });
  }

  // ---------- Point 77 : « Analyser la série » depuis la bande ----------
  // Point 645 : dès la première carte. Point 96 : les cartes pas encore ouvertes le sont d'abord.
  function analyserSerie() {
    if (!window.TMSerie || !vue.serie) return;
    var codeS = vue.serie.code;
    C().enregistrer(true).then(function () { return cartesDeLaSerie(codeS); }).then(function (l) {
      if (!l.length) { TMDialogue.alerte('Cette série n’a encore aucune carte.', 'Série vide'); return; }
      return (l.some(function (c) { return c.attente; }) ? ouvrirEnAttente(codeS).then(function () { return cartesDeLaSerie(codeS); }) : Promise.resolve(l)).then(function (l2) {
        var ids = l2.filter(function (c) { return !c.attente; }).map(function (c) { return c.id; });
        if (TMSerie.ouvrirDansBande) TMSerie.ouvrirDansBande(codeS, ids);
      });
    });
  }
  // ---------- Fenêtre « Créer / éditer une série » (point 42) ----------
  var F = { vue: 'choix', serie: null, suppr: null };
  // Point 564 : dernière sauvegarde faite par le bouton de l'alerte, par série : { id : { quand, cartes, dossier } }. Elle ne compte plus
  // dès qu'une carte de la série a changé ou a été ajoutée depuis.
  var LS_SAUVES = 'tm_series_sauvees';
  function sauvees() { try { return JSON.parse(lsGet(LS_SAUVES) || '{}') || {}; } catch (e) { return {}; } }
  function sauvegardeValable(s, l) {
    var x = sauvees()[s.id]; if (!x || !x.cartes) return null;   // carte → date de sa dernière modification au moment de la sauvegarde
    return l.every(function (c) { return x.cartes[c.id] === (c.modifie || 0); }) ? x : null;
  }
  function pluriel(n, mot) { return n + ' ' + mot + (n > 1 ? 's' : ''); }
  function alerteSuppression(s, l) {
    var ok = sauvegardeValable(s, l);
    return '<div class="lot-alerte" role="alert"><b>⚠ Attention, ceci va supprimer TOUTES les cartes de cette série du site' + ' (' + pluriel(l.length, 'carte') + ').</b>' +
      '<p>' + (ok ? '✓ Sauvegarde faite' + (ok.dossier ? ' dans « ' + esc(ok.dossier) + ' »' : '') + ' : tu peux supprimer la série.' : 'Assure-toi d’avoir fait une sauvegarde avant.') + '</p><div class="lot-alerte-b">' +
      (ok ? '' : '<button type="button" class="btn btn-p" data-sauver="' + esc(s.id) + '" title="Un seul dossier à choisir : l’image à imprimer et le RAW de chaque carte y sont enregistrés">Faire une sauvegarde maintenant</button>') +
      '<button type="button" class="btn tm-danger" data-suppr-oui="' + esc(s.id) + '">' + (ok ? 'Supprimer la série' : 'Supprimer sans sauvegarde') + '</button>' +
      '<button type="button" class="btn btn-g" data-suppr-non="1">Annuler</button></div></div>';
  }
  function sauverSerie(s) {
    if (TMExportSerie.enCours()) { toast('Un export est déjà en cours.'); return Promise.resolve(); }
    return C().mettreAJour().then(function () { return cartesDeFiche(s); }).then(function (l) {
      return TMExportSerie.sauvegarder(s.code, l).then(function (r) {
        if (!r) return;
        if (r.complet) { var o = sauvees(), m = {}; l.forEach(function (c) { m[c.id] = c.modifie || 0; }); o[s.id] = { cartes: m, dossier: r.dossier }; lsSet(LS_SAUVES, JSON.stringify(o)); toast('Sauvegarde faite : ' + pluriel(l.length, 'carte') + (r.dossier ? ' dans « ' + r.dossier + ' »' : '') + '.'); }
        else if (!r.annule) TMDialogue.alerte('Toutes les cartes n’ont pas pu être sauvegardées : la liste est en bas à droite. La série n’est pas supprimée.', 'Sauvegarde incomplète');
        if (!fenetre().classList.contains('hidden')) rendreFenetre();
      });
    });
  }
  function supprimerSerie(s) {
    return cartesDeFiche(s).then(function (l) {
      return C().effacerCartes(l.map(function (c) { return c.id; })).then(function (avecCourante) {
        return C().effacerSerie(s.id).then(function () {
          var o = sauvees(); delete o[s.id]; lsSet(LS_SAUVES, JSON.stringify(o));
          return fichesSeries().then(function (reste) {
            if (window.TMNum && !C().ficheDeCode(reste, s.code)) { TMNum.fixerProchain(s.code, 1, true); if (majus(TMNum.etat().serie) === majus(s.code)) TMNum.quitterSerie(); }
            F.suppr = null; F.vue = reste.length ? 'liste' : 'choix'; rendreFenetre(); majBande();
            if (avecCourante && typeof showStart === 'function') showStart('types');
            toast('Série « ' + (s.nom || s.code) + ' » supprimée' + (l.length ? ' avec ' + (l.length > 1 ? 'ses ' + l.length + ' cartes' : 'sa carte') : '') + '.');
          });
        });
      });
    }).catch(function (e) { console.warn('[TM]', e); TMDialogue.alerte('La série n’a pas pu être supprimée en entier : ' + (e && e.message || e)); });
  }
  function cartesDeFiche(s) {
    return Promise.all([C().liste(), fichesSeries()]).then(function (r) { return parSerie(r[0], r[1])[s.id] || []; });
  }
  // { id de série : ses cartes }, en un seul passage.
  function parSerie(cartes, series) {
    var o = {};
    cartes.forEach(function (c) { var x = C().serieDeCarte(c, series); if (x) (o[x.id] = o[x.id] || []).push(c); });
    Object.keys(o).forEach(function (k) { o[k].sort(function (a, b) { return (a.num || 0) - (b.num || 0); }); });
    return o;
  }
  function fenetre() {
    var o = $('lot-overlay');
    if (!o) {
      o = document.createElement('div'); o.className = 'overlay hidden'; o.id = 'lot-overlay';
      o.innerHTML = '<div class="modal lot-modal"><h3>Créer / éditer une série</h3><div id="lot-corps"></div><div class="mact"><button type="button" class="btn btn-g" id="lot-close">Fermer</button></div></div>';
      document.body.appendChild(o);
      $('lot-close').onclick = function () { o.classList.add('hidden'); };
      o.addEventListener('keydown', function (e) { if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) e.stopPropagation(); });
    }
    return o;
  }
  function ouvrirFenetre(vueInit) { F.vue = vueInit || 'choix'; F.serie = null; F.suppr = null; fenetre().classList.remove('hidden'); rendreFenetre(); }
  // Point 81 : plus de partie « icônes d'extension » (elles se posent dans l'éditeur ; point 87 pour toute la série).
  // Point 90 : lettre de 2 caractères au plus.
  function formulaire(s, bouton) {
    return '<div class="lot-form"><label>Nom entier de la série<input type="text" id="lot-nom" value="' + esc(s.nom || '') + '" placeholder="ex. Les Ludophiles"></label>' +
      '<label title="La lettre des noms de fichiers, comme CARTE_B07 (2 caractères au plus)">Lettre de la série<input type="text" id="lot-lettre" maxlength="2" value="' + esc(s.code || '') + '" placeholder="ex. B"></label>' +
      (bouton || '') + '</div>';
  }
  function lireFormulaire(s) {
    s = s || {};
    var nom = ($('lot-nom').value || '').trim(), c = window.TMNum ? TMNum.nettoieSerie($('lot-lettre').value) : ($('lot-lettre').value || '').trim();
    c = c.slice(0, 2);
    if (!c && nom) c = (window.TMNum ? TMNum.nettoieSerie(nom) : nom).slice(0, 1).toUpperCase();
    s.nom = nom || (c ? 'Série ' + c.toUpperCase() : ''); s.code = c;
    if (!Array.isArray(s.icones)) s.icones = [];
    return s;
  }
  function rendreFenetre() {
    var corps = $('lot-corps');
    Promise.all([fichesSeries(), C().liste()]).then(function (r) {
      var series = r[0], cartes = parSerie(r[1], series), h = '';
      series.sort(function (a, b) { return (a.cree || 0) - (b.cree || 0); });
      if (F.vue !== 'choix' && F.vue !== 'creee') h += '<div class="lot-fil"><a href="#" id="lot-retour">◀ Retour</a></div>';
      if (F.vue === 'choix') {
        h += '<div class="lot-choix">' +
          '<button type="button" class="lot-gros" data-v="neuve"><b>Série neuve</b><span>À partir de rien : nom et lettre. Puis tu crées ses cartes une à une, ou le générateur de la série les crée pour toi.</span></button>' +
          // Point 97 : PNG ou RAW.
          '<button type="button" class="lot-gros" data-v="png"><b>Série à partir de cartes existantes</b><span>Tu choisis les images PNG ou RAW de tes cartes : elles sont lues dans l’ordre, numérotées d’après le nom des fichiers (B1, B2…) et rangées dans la série.</span></button>' +
          '<button type="button" class="lot-gros" data-v="liste"' + (series.length ? '' : ' disabled') + '><b>Éditer une série</b><span>' + (series.length ? series.length + ' série' + (series.length > 1 ? 's' : '') + ' : un clic ouvre sa bande avec toutes ses cartes.' : 'Aucune série pour l’instant.') + '</span></button></div>';
      } else if (F.vue === 'neuve') {
        h += '<p class="lot-aide">Donne un nom (unique) et une lettre. Ensuite : créer les cartes une à une, ou lancer le générateur de la série.</p>' +
          formulaire({}, '<button type="button" class="btn btn-p" id="lot-creer">Créer la série</button>');
      } else if (F.vue === 'creee' && F.serie) {
        // Point 109 : série neuve créée : cartes une à une, ou générateur de la série (N cartes aux proportions officielles).
        h += '<p class="lot-aide">Série « <b>' + esc(F.serie.nom || F.serie.code) + '</b> » (' + esc(F.serie.code) + ') créée.</p>' +
          '<div class="lot-boutons"><button type="button" class="btn btn-g" id="lot-une-a-une">Créer les cartes une à une</button></div>' +
          (window.TMSerieGen ? TMSerieGen.formulaireHtml() : '');
      } else if (F.vue === 'png') {
        h += '<p class="lot-aide">Indique d’abord le nom et la lettre de la série, puis choisis toutes les images PNG ou RAW de tes cartes dans leur dossier. Le numéro de chaque carte est repris du nom du fichier (« carte B1 », « B2 »…). Le coût total estimé s’affiche avant de lancer.</p>' +
          formulaire({}, '<button type="button" class="btn btn-p" id="lot-png">Choisir les images PNG ou RAW…</button>');
      } else if (F.vue === 'liste') {
        // Point 98 : un clic sur une série ouvre directement sa bande. Point 89 : « Supprimer » en rouge.
        h += '<div class="lot-liste">' + series.map(function (s) {
          return '<div class="lot-ligne-l"><button type="button" class="lot-ligne" data-s="' + esc(s.id) + '" title="Ouvrir la bande de la série, toutes ses cartes ouvertes">' + C().iconesDe(s).slice(0, 3).map(function (k) { return '<img alt="" src="' + esc(k) + '.png">'; }).join('') + '<b>' + esc(s.nom || s.code) + '</b> <span>' + esc(s.code) + '</span><span class="lot-nb">' + pluriel((cartes[s.id] || []).length, 'carte') + '</span></button>' +   // point 562
            '<button type="button" class="btn tm-danger lot-suppr" data-suppr="' + esc(s.id) + '" title="Supprime la série et toutes ses cartes du site (une alerte s’affiche avant)">Supprimer</button></div>' + (F.suppr === s.id ? alerteSuppression(s, cartes[s.id] || []) : '');
        }).join('') + '</div>';
      }
      h += '<input type="file" id="lot-fichiers" accept="image/png,image/jpeg,image/webp,.png" multiple style="display:none">';
      corps.innerHTML = h;
      brancherFenetre(series, cartes);
    });
  }
  function brancherFenetre(series, cartes) {
    var corps = $('lot-corps'), o = fenetre();
    var r = $('lot-retour'); if (r) r.onclick = function (e) { e.preventDefault(); F.vue = 'choix'; rendreFenetre(); };
    corps.querySelectorAll('[data-v]').forEach(function (b) { b.onclick = function () { F.vue = b.getAttribute('data-v'); rendreFenetre(); }; });
    corps.querySelectorAll('[data-s]').forEach(function (b) { b.onclick = function () { var s = series.filter(function (x) { return x.id === b.getAttribute('data-s'); })[0]; if (!s) return; o.classList.add('hidden'); ouvrirBande(s); }; });
    // Point 564 : l'alerte s'ouvre sous la série. Sauvegarde faite par son bouton : un clic suffit ; sinon, deuxième confirmation.
    function trouver(b, attr) { return series.filter(function (x) { return x.id === b.getAttribute(attr); })[0]; }
    corps.querySelectorAll('[data-suppr]').forEach(function (b) {
      b.onclick = function () {
        var s = trouver(b, 'data-suppr'); if (!s) return;
        if (enLot() || (lot && !lot.fini)) { toast('Attends la fin de la lecture des cartes.'); return; }
        if (!(cartes[s.id] || []).length) { TMDialogue.confirmer('Supprimer la série « ' + (s.nom || s.code) + ' » ? Elle n’a aucune carte.', { oui: 'Supprimer la série', danger: true }).then(function (ok) { if (ok) supprimerSerie(s); }); return; }
        F.suppr = F.suppr === s.id ? null : s.id; rendreFenetre();
      };
    });
    corps.querySelectorAll('[data-suppr-non]').forEach(function (b) { b.onclick = function () { F.suppr = null; rendreFenetre(); }; });
    corps.querySelectorAll('[data-sauver]').forEach(function (b) { b.onclick = function () { var s = trouver(b, 'data-sauver'); if (s) sauverSerie(s); }; });
    corps.querySelectorAll('[data-suppr-oui]').forEach(function (b) {
      b.onclick = function () {
        var s = trouver(b, 'data-suppr-oui'), n = s ? (cartes[s.id] || []).length : 0; if (!s) return;
        if (TMExportSerie.enCours()) { toast('Attends la fin de la sauvegarde.'); return; }
        // La carte ouverte a pu changer depuis la sauvegarde : elle est enregistrée puis tout est relu.
        C().mettreAJour().then(function () { return cartesDeFiche(s); }).then(function (l) {
          if (sauvegardeValable(s, l)) return true;
          return TMDialogue.confirmer('Aucune sauvegarde à jour de cette série. Supprimer quand même « ' + (s.nom || s.code) + ' » et ' + (n > 1 ? 'ses ' + n + ' cartes' : 'sa carte') + ' ? On ne pourra pas revenir en arrière.', { titre: 'Supprimer sans sauvegarde', oui: 'Oui, tout supprimer', non: 'Annuler', danger: true });
        }).then(function (ok) { if (ok) supprimerSerie(s); });
      };
    });
    var fich = $('lot-fichiers'), cible = null;
    if (fich) fich.onchange = function () { var l = Array.prototype.slice.call(fich.files || []); fich.value = ''; if (l.length && cible) { o.classList.add('hidden'); TMOptim.importer(l, cible); } };   // point 560 : ajoutées ET optimisées
    // Point 90 : nom unique (bloquant), même lettre qu'une autre série = avertissement (non bloquant).
    function valider(s) {
      if (!s.nom || !s.code) { TMDialogue.alerte('Donne au moins le nom de la série.'); return null; }
      if (nomPris(series, s.nom, s.id)) { TMDialogue.alerte('Une série s’appelle déjà « ' + s.nom + ' ». Le nom d’une série doit être unique : choisis un autre nom, ou édite cette série.', 'Nom déjà pris'); return null; }
      return s;
    }
    function avertirLettre(s) {
      var autre = series.filter(function (x) { return x.id !== s.id && majus(x.code) === majus(s.code); })[0];
      if (autre) toast('Attention : la série « ' + (autre.nom || autre.code) + ' » a déjà la lettre ' + s.code + '. Ce n’est pas bloquant, mais les fichiers de leurs cartes porteront les mêmes noms de carte (' + s.code + '01…).');
    }
    var cr = $('lot-creer'); if (cr) cr.onclick = function () {
      var s = valider(lireFormulaire({})); if (!s) return;
      avertirLettre(s);
      C().ajouterSerie(s).then(function () {
        if (window.TMNum) TMNum.choisirSerie(s.code);
        if (C().activerSerie) C().activerSerie(s.id);
        lsSet(LS_FERMEE, null);
        F.serie = s; F.vue = 'creee'; rendreFenetre(); majBande();
      });
    };
    var una = $('lot-une-a-une'); if (una) una.onclick = function () {
      o.classList.add('hidden');
      if (typeof showStart === 'function') showStart('types');
      toast('Série « ' + (F.serie.nom || F.serie.code) + ' » : choisis le type de la première carte.');
    };
    if (F.vue === 'creee' && window.TMSerieGen) TMSerieGen.brancherFormulaire(corps, F.serie, function () { o.classList.add('hidden'); });
    var pg = $('lot-png'); if (pg) pg.onclick = function () {
      var s = lireFormulaire({}); if (!s.code) { TMDialogue.alerte('Donne au moins le nom de la série.'); return; }
      var deja = series.filter(function (x) { return String(x.nom || '').trim().toLocaleLowerCase('fr-FR') === s.nom.toLocaleLowerCase('fr-FR'); })[0];
      var p;
      if (deja) p = Promise.resolve(deja);   // même nom : on ajoute les cartes à cette série
      else { if (!valider(s)) return; avertirLettre(s); p = C().ajouterSerie(s); }
      p.then(function (fiche) { cible = fiche; if (C().activerSerie) C().activerSerie(fiche.id); lsSet(LS_FERMEE, null); fich.click(); });
    };
  }

  // ---------- Branchements ----------
  function init() {
    document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.lot-open'); if (b) { e.preventDefault(); ouvrirFenetre(); } });
    document.addEventListener('tm-mes-cartes', majBande);
    zone();
    // La carte en cours change (ouverture, nouvelle carte, Annuler…) : bandeau et bande suivent.
    var dernier = null;
    setInterval(function () {
      if (!C()) return;
      var c = C().courante(), n = window.TMNum ? JSON.stringify([TMNum.etat().serie, TMNum.etat().num, TMNum.etat().compteurs.serie]) : '', p = window.TMImport && TMImport.pendingUnknowns ? TMImport.pendingUnknowns().length : 0;
      var cle = c + '|' + n + '|' + p;
      if (cle !== dernier) { dernier = cle; majBande(); reserver(); majFichier(); }
      ouvertureAuto();   // point 96
    }, 700);
    majBande(); reserver(); majFichier();
    // Point 63 : la hauteur de la bande change (ouverte, repliée, fenêtre) : la carte est réajustée.
    var z = zone();
    if (z && window.ResizeObserver) { var h0 = z.offsetHeight; new window.ResizeObserver(function () { if (z.offsetHeight !== h0) { h0 = z.offsetHeight; ajusterZoom(); } }).observe(z); }
    window.addEventListener('resize', function () { clearTimeout(ajusterZoom._t); ajusterZoom._t = setTimeout(ajusterZoom, 200); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.TMSeries = { prochaine: prochaine, importerFichiers: importerFichiers, importerDepuisMenu: importerDepuisMenu, ouvrir: ouvrirFenetre, enLot: enLot, construire: construire, convertirInconnues: convertirInconnues,
    numeroDe: numeroDe, trier: trier, majBande: majBande, arreter: arreter, reprendre: reprendre, lot: function () { return lot; }, ouvrirBande: ouvrirBande, ouvertureEnCours: function () { return !!_ouvr || _enLot > 0; },
    enregistrerToute: enregistrerToute, changerDeCarte: changerDeCarte, analyserSerie: analyserSerie, ajusterZoom: ajusterZoom, cartesDeLaSerie: cartesDeLaSerie,
    ouvrirEnAttente: ouvrirEnAttente, voile: voile, supprimerCarte: supprimerCarte, renumeroter: renumeroter, renommer: renommerEn, basculerValide: basculerValide, filtrer: filtrer, trous: trous, memesNumeros: memesNumeros,
    ouvrirDepuisBilan: ouvrirDepuisBilan, ajouterUneCarte: ajouterUneCarte, serieVue: function () { return vue.serie; }, cartesVue: function () { return (vue.cartes || []).slice(); } };
})();
