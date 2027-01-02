// Point 723 (31 décembre 2026) : L'HISTOIRE DE CHAQUE CARTE, comme un développeur assis derrière Julien qui note chaque mouvement : ce que le site propose
// (titres, textes d'ambiance, associations, images), ce qu'il regarde, garde, refuse, écrit ou dicte, corrige, ce que les avis conseillent, avec quels réglages.
// Complète js/journal-apprentissage.js (fiche `histoire`, dans la même base du navigateur) : rien n'est envoyé, rien n'est écrit dans les cartes ni les RAW.
//  - Un événement : { n, t, type, … }. Types : reglages, propositions, image, affichee, texte, illustration, pouce, consigne, avis, conseil, changements, etape,
//    alerte, validee. Images rangées sous « carte|h<n>-<k> », dans le ZIP : images/<n>-<nom>.jpg.
//  - Le site prévient par des événements de page : `tm-propositions` { carte, genre, source, consigne, liste }, `tm-image-proposee` { carte, url, idee… },
//    `tm-proposition-affichee`, `tm-avis-recu`, `tm-pouce`, `tm-dictee`. Toute nouvelle façon de proposer un texte ou une image doit en envoyer un.
//  - chaines() : proposition refusée → consigne tapée ou dictée → nouvelle proposition → gardée ou non. bilan() : le sort de chaque proposition.
//  - Demandes à l'IA et réponses (texte seulement, jamais la clé ni les images) : demandes-ia.json.
(function () {
  'use strict';
  var J = window.TMApprentissage; if (window.TM_COULISSES || !J || !J.outils) return;
  var U = J.outils, COTE = 1024, MAX = 5000;
  var REGLAGES = { tm_optim_mode: 'Mode', tm_ton_ambiance: 'Ton des textes d’ambiance', tm_optim_cases: 'Cases Titre / Ambiance / Illustration', tm_optim_avance_490: 'Propositions d’avance', tm_optim_fond_490: 'Carte suivante préparée', tm_coche_suivante: 'Valider ouvre la suivante',
    tm_niveau_claude: 'Niveau de Claude', tm_niveau_chatgpt: 'Niveau de ChatGPT', tm_openai_model: 'Modèle d’image', tm_atelier_qualite: 'Qualité de l’Atelier', tm_mode_expert: 'Mode expert', tm_titre_auto: 'Titre automatique', tm_serie_tolerance: 'Tolérance de série', tm_vue_initiale: 'Carte initiale affichée' };
  var GENRES = { t: 'titre', f: 'ambiance', i: 'image' };
  function normal(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  function reglages() {
    var o = {}; Object.keys(REGLAGES).forEach(function (k) { var v = lsGet(k); if (v !== null) o[REGLAGES[k]] = v; });
    o.Mode = window.TMOptim && TMOptim.fidele() ? 'fidèle à l’original' : 'créatif'; o['Ton des textes d’ambiance'] = TMTon.nom(); return o;
  }

  // ---------- Noter ----------
  // e : événement ; images : [url ou image, nom]. Écrit dans l'ordre. id absent = carte affichée.
  function noter(id, e, images) {
    id = id || U.courante(); if (!id) return Promise.resolve();
    e.t = e.t || U.ms(); var r = JSON.stringify(reglages());
    return Promise.all((images || []).filter(Boolean).map(function (x) { return enPetit(x[0]).then(function (u) { return u && [u, x[1]]; }); })).then(function (l) {
      return J.modifier(id, function (f) {
        inscrire(f, e, r);
        l.filter(Boolean).forEach(function (x, k) { var c = 'h' + e.n + '-' + (k + 1); (e.images || (e.images = [])).push({ cle: c, nom: x[1] }); U.garderImage(id, c, x[0]); });
      });
    }).catch(function (x) { console.warn('[TM] histoire de la carte :', x); });
  }
  // Dans la fiche ouverte ; les réglages en cours sont écrits d'abord quand ils ont changé.
  function inscrire(f, e, r) {
    var h = f.histoire || (f.histoire = []); r = r || JSON.stringify(reglages());
    function ajouter(x) { x.n = f.numero = (f.numero || 0) + 1; h.push(x); }
    if (f.reglagesVus !== r) { f.reglagesVus = r; ajouter({ t: e.t, type: 'reglages', reglages: JSON.parse(r) }); }
    ajouter(e); if (h.length > MAX) f.histoireOubliee = (f.histoireOubliee || 0) + h.splice(0, h.length - MAX).length;
  }
  // Une image proposée ou posée, réduite à 1024 px : assez pour la juger.
  function enPetit(x) {
    if (!x) return Promise.resolve('');
    function dessiner(im) { var w = im.naturalWidth || im.width, h = im.naturalHeight || im.height; return w && h ? U.reduire(im, w, h, Math.min(COTE, w), 0.85) : ''; }
    if (typeof x !== 'string') { try { return Promise.resolve(dessiner(x)); } catch (e) { return Promise.resolve(''); } }
    return new Promise(function (ok) { var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function () { try { ok(dessiner(im)); } catch (e) { ok(''); } }; im.onerror = function () { ok(''); }; im.src = x; });
  }

  // ---------- Ce que le site propose ----------
  // Dernière consigne de la carte, pas encore suivie d'une proposition : elle a provoqué celle qui arrive.
  function propre(l) { return (l || []).map(function (x) { var o = {}; Object.keys(x).forEach(function (k) { if (x[k] !== '' && x[k] !== null && x[k] !== undefined && x[k] !== false) o[k] = x[k]; }); return o; }); }
  document.addEventListener('tm-propositions', function (ev) {
    var d = ev.detail; noter(d.carte, { type: 'propositions', genre: d.genre, source: d.source, consigne: d.consigne ? U.sansCle(d.consigne) : undefined, demande: d.demande, liste: propre(d.liste) });
  });
  document.addEventListener('tm-image-proposee', function (ev) {
    var d = ev.detail; noter(d.carte, { type: 'image', idee: d.idee || '', style: d.style || '', demande: d.prompt || '', qualite: d.qualite || '', source: d.source || '', consigne: d.consigne ? U.sansCle(d.consigne) : undefined }, [[d.url, 'proposee']]);
  });
  document.addEventListener('tm-proposition-affichee', function (ev) { var d = ev.detail; noter(d.carte, { type: 'affichee', rang: d.rang, titre: d.titre, ambiance: d.ambiance, idee: d.idee }); });
  document.addEventListener('tm-avis-recu', function (ev) {
    var d = ev.detail, a = d.avis || {}, s = (a.res || a).synthese || {}; if (d.carte !== U.courante()) return;
    noter(d.carte, { type: 'avis', ia: d.ia === 'gpt' ? 'ChatGPT' : 'Claude', verdict: s.verdict || '', conseils: U.suggestions(d.carte, d.ia, a.res || a).map(function (x) { return x.quoi + ' = ' + x.valeur; }), avis: s });
  });

  // ---------- Ce que Julien fait ----------
  document.addEventListener('tm-pouce', function (ev) { var d = ev.detail; noter(null, { type: 'pouce', genre: GENRES[d.quoi], texte: d.texte, style: d.style || '', valeur: d.valeur > 0 ? 'vert' : d.valeur < 0 ? 'rouge' : 'retiré' }); });
  document.addEventListener('tm-avis-applique', function (ev) { var d = ev.detail; if (!d || d.memeJeu) return; noter(null, { type: 'conseil', ia: d.source === 'gpt' ? 'ChatGPT' : 'Claude', quoi: d.quoi, valeur: d.valeur }); });
  // Appelé par js/journal-apprentissage.js, dans la fiche ouverte. Une consigne qui s'allonge ou se corrige reste sur une seule ligne.
  function consigne(f, s, texte) {
    var h = f.histoire || [], d = h[h.length - 1];
    if (d && d.type === 'consigne' && d.champ === s.champ && (texte.indexOf(d.texte) === 0 || d.texte.indexOf(texte) === 0)) { if (texte.length > d.texte.length) d.texte = texte; if (s.dictee) d.dictee = true; return; }
    inscrire(f, { t: s.t, type: 'consigne', champ: s.champ, ou: s.ou, dictee: s.dictee || undefined, texte: texte });
  }

  // ---------- Demandes à l'IA (texte seulement) ----------
  function texteDe(c) { return typeof c === 'string' ? c : Array.isArray(c) ? c.map(function (x) { return x && x.text ? x.text : x && /image/.test(x.type || '') ? '[image jointe]' : ''; }).filter(Boolean).join('\n') : ''; }
  function appelIA(url, opts, p) {
    var id = (window.TMOptim && TMOptim.enPreparation && TMOptim.enPreparation()) || U.courante(), corps = null; if (!id || !opts) return;
    try { corps = typeof opts.body === 'string' ? JSON.parse(opts.body) : null; } catch (e) { return; }
    var t = U.ms(), a = { t: t, service: /openai/.test(url) ? 'OpenAI' : 'Claude', adresse: url.replace(/^https:\/\/[^/]+/, '').split('?')[0] };
    if (corps) { a.modele = corps.model; a.qualite = corps.quality; a.demande = U.masquer(corps.prompt || (corps.messages || []).filter(function (m) { return m.role === 'user'; }).map(function (m) { return texteDe(m.content); }).join('\n')); }
    else if (opts.body && opts.body.get) { a.modele = opts.body.get('model') || ''; a.qualite = opts.body.get('quality') || ''; a.demande = U.masquer(opts.body.get('prompt') || ''); }
    p.then(function (r) {
      a.ms = U.ms() - t; a.statut = r.status; if (/images\//.test(a.adresse) && r.ok) return '';
      return r.clone().json().then(function (j) { return j.content ? texteDe(j.content) : j.choices ? texteDe(j.choices[0] && j.choices[0].message && j.choices[0].message.content) : j.error ? 'ERREUR : ' + (j.error.message || '') : ''; });
    }).catch(function (e) { a.statut = a.statut || 'échec'; return ''; }).then(function (rep) {
      a.reponse = U.masquer(rep); J.modifier(id, function (f) { f.nbIA = (f.nbIA || 0) + 1; U.garderImage(id, 'ia' + f.nbIA, JSON.stringify(a)); });
    });
  }

  // ---------- Lire l'histoire ----------
  function elements(f) {
    var o = []; (f.histoire || []).forEach(function (e) {
      if (e.type === 'propositions') (e.liste || []).forEach(function (x, i) {
        ['titre', 'ambiance', 'idee'].forEach(function (k) { if (x[k]) o.push({ genre: k === 'idee' ? 'image' : k, texte: x[k], style: k === 'idee' ? x.style || '' : '', n: e.n, rang: i + 1 }); });
      });
      else if (e.type === 'image') {
        // L'idée déjà écrite avec son titre : le dessin la complète, elle ne compte qu'une fois.
        var idee = o.filter(function (x) { return x.genre === 'image' && !x.fichier && normal(x.texte) === normal(e.idee) && (x.style || '') === (e.style || ''); })[0], fic = e.images && e.images[0] ? nomImage(e, 0) : '';
        if (idee && fic) idee.fichier = fic; else o.push({ genre: 'image', texte: e.idee, style: e.style, n: e.n, rang: 1, fichier: fic }); }
    });
    return o;
  }
  function finale(f) { var v = f.etats && f.etats.validee; if (!v) return null; var h = (f.histoire || []).filter(function (e) { return e.type === 'validee'; }).pop(); return { titre: v.donnees.titre, ambiance: v.donnees.ambiance, image: h ? h.idee || '' : '' }; }
  // Le sort de chaque proposition : gardée sur la carte validée, essayée sur la carte puis remplacée, jamais posée ; avec son pouce.
  function bilan(f) {
    var fin = finale(f), poses = {}, pouces = {};
    (f.histoire || []).forEach(function (e) {
      if (e.type === 'texte') poses[(e.quoi === 'titre' ? 'titre' : 'ambiance') + normal(e.apres)] = 1;
      if (e.type === 'affichee') [['titre', e.titre], ['ambiance', e.ambiance], ['image', e.idee]].forEach(function (x) { if (x[1]) poses[x[0] + normal(x[1])] = 1; });
      if (e.type === 'illustration' && e.idee) poses['image' + normal(e.idee)] = 1;
      if (e.type === 'pouce') pouces[e.genre + normal(e.texte)] = e.valeur;
    });
    var liste = elements(f).map(function (x) {
      var k = x.genre + normal(x.texte), o = Object.assign({}, x, { sort: fin && normal(fin[x.genre]) === normal(x.texte) && x.texte ? 'gardée sur la carte validée' : poses[k] ? (fin ? 'essayée puis remplacée' : 'essayée sur la carte') : x.genre === 'image' && !x.fichier ? 'idée jamais dessinée' : fin ? 'refusée (jamais posée)' : 'pas posée' });
      if (pouces[k] && pouces[k] !== 'retiré') o.pouce = pouces[k]; return o;
    });
    // Point 801 : l'image que Julien a déposée lui-même et qui est sur la carte validée est notée « gardée » elle aussi (sans numéro de
    // proposition : elle ne compte ni dans les propositions du site, ni dans les chaînes de consignes).
    if (fin && DEPOSEE.test(fin.image)) {
      var pose = ''; (f.histoire || []).forEach(function (e) { if (e.type === 'illustration' && DEPOSEE.test(e.origine || '') && e.images) (e.images || []).forEach(function (x, k) { if (/posee/.test(x.nom)) pose = nomImage(e, k); }); });
      liste.push({ genre: 'image', texte: fin.image, deposee: true, sort: 'gardée sur la carte validée (déposée par Julien)', fichier: pose });
    }
    return liste;
  }
  var DEPOSEE = /mis par Julien/;
  // Proposition refusée → consigne → nouvelle proposition → gardée ou non.
  function chaines(f) {
    var h = f.histoire || [], b = bilan(f), out = [];
    function de(e) { return b.filter(function (x) { return x.n === e.n; }).map(function (x) { return { genre: x.genre, texte: x.texte, style: x.style || undefined, sort: x.sort, pouce: x.pouce, fichier: x.fichier || undefined }; }); }
    function avant(i, genre) { for (var k = i - 1; k >= 0; k--) if ((h[k].type === 'propositions' || h[k].type === 'image') && (!genre || genreDe(h[k]) === genre)) return h[k]; return null; }
    function genreDe(e) { return e.type === 'image' ? 'image' : e.genre; }
    h.forEach(function (e, i) {
      if (e.type !== 'propositions' && e.type !== 'image') return;
      var c = e.consigne; if (!c) { for (var k = i - 1; k >= 0 && h[k].type !== 'propositions' && h[k].type !== 'image'; k--) if (h[k].type === 'consigne') { c = h[k].texte; break; } }
      if (!c) return;
      // Plusieurs images d'une même consigne : une seule chaîne.
      var d = out[out.length - 1]; if (d && e.type === 'image' && d.consigne === c && d._genre === 'image') { d.nouvelle = d.nouvelle.concat(de(e)); return; }
      var p = avant(i, genreDe(e)) || avant(i); out.push({ _genre: genreDe(e), t: e.t, avant: p ? de(p) : [], consigne: c, nouvelle: de(e) });
    });
    out.forEach(function (x) { delete x._genre; x.gardee = x.nouvelle.some(function (y) { return /^gardée/.test(y.sort); }); });
    return out;
  }
  function nomImage(e, k) { var x = e.images[k]; return 'images/' + ('00' + e.n).slice(-3) + '-' + x.nom + '.jpg'; }
  function fichierDe(f, cle) { var r = ''; (f.histoire || []).some(function (e) { return (e.images || []).some(function (x, k) { if (x.cle === cle) { r = nomImage(e, k); return true; } return false; }); }); return r; }

  // histoire.txt : la carte racontée dans l'ordre.
  function raconter(f, tete) {
    var t = [tete, 'L’HISTOIRE DE CETTE CARTE, DANS L’ORDRE', ''], d0 = f.debut;
    function q(x) { return '« ' + String(x || '').replace(/\s*\n\s*/g, ' / ') + ' »'; }
    function fic(e) { return (e.images || []).map(function (x, k) { return nomImage(e, k); }).join(', '); }
    (f.histoire || []).forEach(function (e) {
      var l = '', sous = [];
      if (e.type === 'reglages') l = 'RÉGLAGES : ' + Object.keys(e.reglages).map(function (k) { return k + ' = ' + e.reglages[k]; }).join(' ; ');
      else if (e.type === 'propositions') { l = 'LE SITE PROPOSE (' + e.source + ')' + (e.consigne ? ', d’après la consigne ' + q(e.consigne) : e.demande ? ', ' + e.demande : ''); sous = (e.liste || []).map(function (x, i) { return (i + 1) + '. ' + [x.titre && 'titre ' + q(x.titre), x.ambiance && 'ambiance ' + q(x.ambiance), x.idee && 'image : ' + x.idee + (x.style ? ' (' + x.style + ')' : ''), x.genre && 'genre ' + x.genre, x.ton && 'ton ' + x.ton, x.pourquoi && 'pourquoi : ' + x.pourquoi].filter(Boolean).join(' ; '); }); }
      else if (e.type === 'image') l = 'LE SITE PROPOSE UNE IMAGE (' + [e.source, e.qualite && 'qualité ' + e.qualite, e.style].filter(Boolean).join(', ') + ') : ' + e.idee + (e.consigne ? ', d’après la consigne ' + q(e.consigne) : '') + ' → ' + fic(e);
      else if (e.type === 'affichee') l = e.rang < 0 ? 'Julien revient au contenu d’origine' : 'La proposition ' + (e.rang + 1) + ' est posée sur la carte : ' + [e.titre && q(e.titre), e.ambiance && q(e.ambiance), e.idee && 'image : ' + e.idee].filter(Boolean).join(' ; ');
      else if (e.type === 'texte') l = e.quoi.toUpperCase() + ', ' + e.par + ' : ' + q(e.avant) + ' → ' + q(e.apres);
      else if (e.type === 'illustration') l = 'ILLUSTRATION ' + (e.quoi || 'REMPLACÉE').toUpperCase() + ' (' + e.origine + ')' + (e.idee ? ' : ' + e.idee : '') + (e.images ? ' → ' + fic(e) : '');
      else if (e.type === 'pouce') l = 'POUCE ' + e.valeur.toUpperCase() + ' sur ' + (e.genre === 'titre' ? 'le titre ' : e.genre === 'image' ? 'l’image ' : 'le texte d’ambiance ') + q(e.texte) + (e.style ? ' (' + e.style + ')' : '');
      else if (e.type === 'consigne') l = 'JULIEN ' + (e.dictee ? 'DICTE' : 'ÉCRIT') + ' UNE CONSIGNE (' + [e.ou !== 'carte' && e.ou, e.champ].filter(Boolean).join(', ') + ') : ' + q(e.texte);
      else if (e.type === 'avis') { l = 'AVIS DE ' + e.ia.toUpperCase() + ' : ' + (e.verdict || 'reçu'); sous = (e.conseils || []).map(function (x) { return 'conseil : ' + x; }); }
      else if (e.type === 'conseil') l = 'JULIEN SUIT UN CONSEIL DE ' + e.ia.toUpperCase() + ' : ' + e.quoi + ' = ' + e.valeur;
      else if (e.type === 'changements') { l = 'SUR LA CARTE' + (e.pourquoi ? ' (' + e.pourquoi + ')' : ''); sous = e.changements; }
      else if (e.type === 'etape') { l = e.nom.toUpperCase(); sous = e.changements; }
      else if (e.type === 'validee') l = 'CARTE VALIDÉE : ' + q(e.titre) + ' ; ' + q(e.ambiance) + (e.idee ? ' ; image : ' + e.idee : '');
      else l = e.type;
      t.push('[+' + U.duree(Math.max(0, e.t - d0)) + '] ' + l); sous.forEach(function (x) { t.push('      ' + x); });
    });
    var b = bilan(f); if (b.length) { t.push('', 'LE SORT DE CHAQUE PROPOSITION'); b.forEach(function (x) { t.push('- ' + x.genre + ' ' + q(x.texte) + (x.style ? ' (' + x.style + ')' : '') + ' : ' + x.sort + (x.pouce ? ', pouce ' + x.pouce : '') + (x.fichier ? ' → ' + x.fichier : '')); }); }
    var c = chaines(f); if (c.length) { t.push('', 'CE QUE CHAQUE CONSIGNE A CHANGÉ'); c.forEach(function (x, i) {
      function dit(l) { return l.map(function (y) { return y.genre + ' ' + q(y.texte) + (y.pouce ? ' (pouce ' + y.pouce + ')' : ''); }).join(' ; ') || 'rien'; }
      t.push((i + 1) + '. Avant : ' + dit(x.avant), '   Consigne : ' + q(x.consigne), '   Nouvelle proposition : ' + dit(x.nouvelle), '   ' + (x.gardee ? 'Gardée sur la carte validée.' : f.fin ? 'Pas gardée.' : 'Carte pas encore validée.')); }); }
    var ig = Object.keys(f.avis || {}).reduce(function (l, k) { return l.concat((f.avis[k].suggestions || []).map(function (s) { return (k === 'gpt' ? 'ChatGPT' : 'Claude') + ' : ' + s.quoi + ' = ' + s.valeur + (s.appliquee ? ' : suivi' : ' : ignoré'); })); }, []);
    if (ig.length) t.push('', 'CONSEILS DES AVIS', ig.map(function (x) { return '- ' + x; }).join('\r\n'));
    return t.join('\r\n') + '\r\n';
  }
  function resume(l) {
    var o = { titre: [0, 0], ambiance: [0, 0], image: [0, 0] }, vert = [], rouge = [], ch = 0, gard = 0, dep = 0;
    l.forEach(function (f) {
      var fini = !!f.fin; if (!f.histoire) return;
      bilan(f).forEach(function (x) { if (x.deposee) { if (fini) dep++; return; } if (fini && x.sort !== 'idée jamais dessinée') { o[x.genre][0]++; if (/^gardée/.test(x.sort)) o[x.genre][1]++; } if (x.pouce) (x.pouce === 'vert' ? vert : rouge).push(x.genre + ' « ' + x.texte + ' »' + (x.style ? ' (' + x.style + ')' : '')); });
      chaines(f).forEach(function (c) { ch++; if (c.gardee) gard++; });
    });
    var t = []; if (o.titre[0] + o.ambiance[0] + o.image[0]) t.push('', 'PROPOSITIONS DU SITE SUR LES CARTES VALIDÉES (détail : histoire.txt de chaque carte)', '- titres : ' + o.titre[0] + ' ; gardés : ' + o.titre[1], '- textes d’ambiance : ' + o.ambiance[0] + ' ; gardés : ' + o.ambiance[1], '- images dessinées : ' + o.image[0] + ' ; gardées : ' + o.image[1]);
    function uniques(x) { return x.filter(function (y, i) { return x.indexOf(y) === i; }); }
    if (dep) { if (!t.length) t.push('', 'PROPOSITIONS DU SITE SUR LES CARTES VALIDÉES (détail : histoire.txt de chaque carte)'); t.push('- cartes validées avec une image déposée par Julien (gardée) : ' + dep); }
    if (ch) t.push('- propositions refaites après une consigne : ' + ch + ' ; gardées : ' + gard);
    [['POUCES VERTS', vert], ['POUCES ROUGES', rouge]].forEach(function (x) { var u = uniques(x[1]); if (u.length) t.push('', x[0]); u.forEach(function (y) { t.push('- ' + y); }); });
    return t;
  }

  // ---------- Point 722 : ses textes d'ambiance écrits à la main, retenus quand la carte est validée ----------
  function siens(f) { var v = f.etats && f.etats.validee, a = v && v.donnees.ambiance, l = (f.textes || []).filter(function (x) { return x.quoi === 'texte d’ambiance'; }).pop(); return a && l && l.par === 'écrit à la main' && normal(l.texte.replace(/…$/, '')) && normal(a).indexOf(normal(l.texte.replace(/…$/, ''))) === 0 ? a : ''; }
  // Première ouverture : ceux que le journal connaît déjà.
  function amorcer() { if (lsGet(TMTon.LS_SIENS) !== null) return; J.toutes().then(function (l) { l.sort(function (a, b) { return (a.fin || 0) - (b.fin || 0); }); var x = l.map(siens).filter(Boolean); if (x.length) TMTon.retenir(x); }).catch(function (e) { console.warn('[TM]', e); }); }
  setTimeout(amorcer, 3000);

  window.TMHistoire = { noter: noter, consigne: consigne, appelIA: appelIA, inscrire: inscrire, bilan: bilan, chaines: chaines, raconter: raconter, resume: resume, fichierDe: fichierDe, reglages: reglages, siens: siens, amorcer: amorcer };
})();
