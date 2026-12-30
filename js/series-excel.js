// Points 533 et 552 (26 décembre 2026) : les séries en fichiers Excel.
//  - « Exporter l'Excel » (onglet Fichier) : une ligne par carte de la série, lisible par Julien, par une IA et par le site ; une feuille « Lisez-moi »
//    explique les colonnes. La colonne « Données du site » porte la lecture exacte de la carte (résultat de TMSerie.fiche) et une empreinte des colonnes
//    lisibles : si une colonne a été changée depuis (ou si le fichier vient d'ailleurs), la carte est relue d'après ses TEXTES.
//  - Fichiers Excel chargés (« Ajouter le fichier Excel », fenêtre « Analyser une série ») : rangés dans ce navigateur (IndexedDB `tm_excel`). Une coche
//    par fichier : cochée = branchée partout : comparaison de l'analyse (branchees()), alertes de doublon, « Cartes officielles proches », recherche
//    et générateur (consigneEviter(), doublonDe()). Décochée = ignorée partout.
//  - Points 680, 686 et 687 (29 décembre 2026) : les doublons, « Cartes proches » et le générateur regardent aussi toutes les séries du site (SITE, relues en
//    fond dès qu'une carte change) et, pour le titre, toutes les cartes officielles : rien à cocher. La comparaison de l'analyse (branchees()) ne change pas.
//  - Doublons : titre ou effet EXACTEMENT identique (alerte rouge) ; un titre ou un effet voisin ne dit rien (point 613). Une carte n'est jamais
//    comparée à elle-même : le fichier garde l'identifiant de la carte du site.
//  - Recherche par mots (chercher()) dans toutes les cartes du site et dans les fichiers cochés ; textes lus une fois par carte (LUES).
//  - Une carte de fichier n'a pas d'image : cliquer dessus montre une carte THÉORIQUE construite avec ses données.
// Fichier fermé : n'expose que TMSeriesExcel.
(function () {
  'use strict';
  if (window.TM_COULISSES) return;
  function el(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pl(n, m) { return n + ' ' + m + (n > 1 ? 's' : ''); }
  function plat(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function dire(t) { if (window.TMErgo && TMErgo.toast) TMErgo.toast(t); }

  // ---------- Les colonnes ----------
  var TYPES = [['automated', 'Verte'], ['active', 'Bleue'], ['event', 'Rouge'], ['prelude', 'Prélude'], ['corporation', 'Corporation']], CODE = { automated: 'P', event: 'E', active: 'A', prelude: 'R', corporation: 'C' };
  var BADGES = [['building', 'Construction'], ['space', 'Espace'], ['science', 'Science'], ['power', 'Énergie'], ['earth', 'Terre'], ['jovian', 'Jovien'], ['venus', 'Vénus'], ['plant', 'Plante'], ['microbe', 'Microbe'], ['animal', 'Animal'], ['city', 'Cité'], ['event', 'Événement'], ['wild', 'Joker'], ['moon', 'Lune'], ['mars', 'Mars']];
  var RES = [['megacredits', 'M€', /m€|megacredit/], ['steel', 'Acier', /acier/], ['titanium', 'Titane', /titane/], ['plants', 'Plantes', /plante/], ['energy', 'Énergie', /energie/], ['heat', 'Chaleur', /chaleur/]];
  // clé, en-tête, largeur, explication (feuille « Lisez-moi »).
  var COLS = [['num', 'Numéro', 11, 'Lettre de la série et numéro de la carte.'], ['titre', 'Titre', 28, 'Titre de la carte. Seule colonne obligatoire pour que le site relise le fichier.'], ['type', 'Type', 12, 'Verte (effet immédiat), Bleue (action ou effet permanent), Rouge (événement), Prélude ou Corporation.'],
    ['cout', 'Coût (M€)', 9, 'Coût imprimé, en M€. Vide pour un Prélude ; M€ de départ pour une corporation.'], ['badges', 'Badges', 22, 'Badges de la carte, séparés par des virgules : ' + BADGES.map(function (b) { return b[1]; }).join(', ') + '.'],
    ['prerequis', 'Prérequis', 30, 'Condition pour jouer la carte. Vide s’il n’y en a pas.'], ['effets', 'Effet / Action', 55, 'Textes des cadres « Effet : … » et « Action : … », un par ligne.'], ['description', 'Description', 55, 'Ce qui se passe quand on joue la carte.'],
    ['production', 'Production', 24, 'Productions gagnées (+) ou perdues (−) par le joueur, par exemple « M€ +2, Énergie −1 ».'], ['pv', 'PV', 18, 'Points de victoire : un nombre, ou une phrase (« 1 PV par badge Jovien »).'], ['ambiance', 'Texte d’ambiance', 45, 'Texte d’ambiance, sans effet sur le jeu.'],
    // Points 690 et 691 : à lire seulement ; hors de l'empreinte, pour que les fichiers faits avant ces colonnes restent relus exactement.
    ['image', 'Description de l’image', 45, 'Ce que montre l’illustration, si le site le sait : « Image ajoutée, pas de description » pour une image ajoutée à la main, « Pas d’illustration » s’il n’y en a pas.'], ['logo', 'Logo d’extension', 18, 'Logos d’extension posés sur la carte (Vénus, Colonies, Turmoil…). Vide s’il n’y en a pas.'],
    ['donnees', 'Données du site (ne pas modifier)', 14, 'Lecture exacte de la carte par le site. À laisser telle quelle ; si une autre colonne est changée, le site relit la carte d’après ses textes.']];
  var LISIBLES = COLS.slice(0, -1).map(function (c) { return c[0]; });
  var SIGNEES = LISIBLES.filter(function (k) { return k !== 'image' && k !== 'logo'; });
  function nomType(k) { return (TYPES.filter(function (t) { return t[0] === k; })[0] || ['', ''])[1]; }
  function nomBadge(k) { return (BADGES.filter(function (b) { return b[0] === k; })[0] || [k, k])[1]; }
  // Empreinte des colonnes lisibles : dit si elles ont été changées depuis l'export (Excel réécrit les fins de ligne et les espaces).
  function empreinte(c) { var t = SIGNEES.map(function (k) { return String(c[k] == null ? '' : c[k]).replace(/\s+/g, ' ').trim(); }).join('|'), h = 5381; for (var i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36); }
  function signe(n) { return (n < 0 ? '−' : '+') + String(Math.abs(n)).replace('.', ','); }
  // Une carte de « Mes cartes » (rec) et sa lecture (TMSerie.fiche) → une carte du fichier.
  function carteDe(rec, f) {
    var ev = f.ev, tags = (ev.tags || []).filter(function (t) { return t !== 'event' || ev.kind !== 'event'; });
    var prod = RES.filter(function (r) { return ev.prodNet && ev.prodNet[r[0]]; }).map(function (r) { return r[1] + ' ' + signe(ev.prodNet[r[0]]); });
    return { num: rec.num == null && !rec.serie ? '' : TMNum.codePour(rec.serie, rec.num) || '', titre: rec.titre || ev.titre || '', type: nomType(ev.kind), cout: ev.cout, badges: tags.map(nomBadge).join(', '), prerequis: f.prerequis || '', effets: (f.effets || []).join('\n'), description: f.description || '',
      production: prod.join(', '), pv: f.pv || (ev.pvFixe ? String(ev.pvFixe) : ''), ambiance: f.ambiance || '', image: f.image || '', logo: f.logo || '', ev: ev, x: f.x || [], id: rec.id };
  }
  function exporter(code) {
    var b = el('btn-serie-excel'); if (b) b.disabled = true;
    return Promise.all([lireSite(code), TMCartes.series()]).then(function (r) {
      var L = r[0], fs = TMCartes.ficheDeCode(r[1], code), nomS = fs && String(fs.nom || '').trim();
      if (!L.length) { TMDialogue.alerte('Aucune carte à exporter dans cette série.'); return null; }
      var lignes = [COLS.map(function (c) { return c[1]; })].concat(L.map(function (c) {
        var ev = Object.assign({}, c.ev); delete ev.titre; delete ev.hors;
        return LISIBLES.map(function (k) { var v = c[k]; return k === 'pv' && /^-?\d+$/.test(v) ? Number(v) : v; }).concat(JSON.stringify({ v: 1, id: c.id, e: empreinte(c), ev: ev, x: c.x }));
      }));
      var aide = [['Colonne', 'Ce qu’elle contient']].concat(COLS.map(function (c) { return [c[1], c[3]]; }), [['', ''], ['À propos', 'Cartes fan made pour le jeu Terraforming Mars, série ' + code + ', ' + pl(L.length, 'carte') + '. Une ligne par carte dans la première feuille. Fichier fait par TM Card Maker ; il se recharge dans « Analyser une série », bouton « Ajouter le fichier Excel ».']]);
      // Point 679 : le nom de la série (champ « Nom »), sans les signes refusés dans un nom de fichier ; série sans nom : sa lettre, comme avant.
      var nom = (String(nomS || '').replace(/[\\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').replace(/^[ .]+|[ .]+$/g, '') || 'SERIE_' + String(code).replace(/[^\p{L}\p{N}_-]+/gu, '_')) + '.xlsx';
      telecharger(TMExcel.classeur([{ nom: 'Série ' + code, lignes: lignes, largeurs: COLS.map(function (c) { return c[2]; }) }, { nom: 'Lisez-moi', lignes: aide, largeurs: [32, 110] }]), nom);
      dire(pl(L.length, 'carte') + ' dans ' + nom + '.');
      return nom;
    }).catch(function (e) { console.warn('[TM] Excel', e); TMDialogue.alerte('Export Excel impossible : ' + (e && e.message || e)); return null; }).then(function (n) { if (b) b.disabled = false; return n; });
  }

  // ---------- Les cartes du site, lues une fois ----------
  var LUES = {};   // { id: { modifie, c } }
  // Par petits paquets : la page reste fluide. code absent = toutes les cartes du site.
  // fond : lecture en arrière-plan (une carte à la fois, avec des pauses). Chaque carte porte le nom de sa série (c.serie ; '' = hors série).
  function lireSite(code, fond) {
    return Promise.all([code ? TMSeries.cartesDeLaSerie(code) : TMCartes.liste(), TMCartes.series()]).then(function (r) {
      var l = r[0].filter(function (c) { return !c.attente && c.json; }), series = r[1], i = 0, out = [];
      return new Promise(function (ok) {
        (function lot() {
          for (var t = performance.now(); i < l.length && performance.now() - t < (fond ? 8 : 40); i++) {
            var r = l[i], v = LUES[r.id], s = TMCartes.serieDeCarte(r, series);
            if (!v || v.modifie !== (r.modifie || 0) || v.c.titre !== (r.titre || v.c.titre)) { try { v = { modifie: r.modifie || 0, c: carteDe(r, TMSerie.fiche(JSON.parse(r.json))) }; LUES[r.id] = v; } catch (e) { console.warn('[TM] carte illisible', r.titre, e); v = null; } }
            if (v) { v.c.serie = s ? String(s.nom || '').trim() || 'Série ' + s.code : ''; out.push(v.c); }
          }
          if (i < l.length) setTimeout(lot, fond ? 25 : 0); else ok(out);
        })();
      });
    });
  }

  // ---------- Relire un fichier ----------
  function nombre(t) { var m = /[-−]?\s*\d+(?:[.,]\d+)?/.exec(String(t || '')); return m ? Number(m[0].replace('−', '-').replace(/\s/g, '').replace(',', '.')) : null; }
  function badgesDe(t) { var o = []; String(t || '').split(/[,;/\n+]+/).forEach(function (m) { var k = plat(m).trim(); if (!k) return; BADGES.forEach(function (b) { if (k.indexOf(plat(b[1])) >= 0 || k.indexOf(b[0]) >= 0) { var n = Number((/\d+/.exec(k) || [1])[0]); for (var i = 0; i < Math.min(n, 4); i++) o.push(b[0]); } }); }); return o; }
  // Carte d'un fichier sans données du site : lecture d'après les textes (mêmes règles de lecture que les cartes officielles, js/cartes-proches.js).
  function depuisTextes(c) {
    var ty = plat(c.type), kind = /evenement|roug|event|red/.test(ty) ? 'event' : /bleu|blue|activ/.test(ty) ? 'active' : /prelud/.test(ty) ? 'prelude' : /corpo/.test(ty) ? 'corporation' : /vert|green|autom/.test(ty) || !c.effets ? 'automated' : 'active';
    var ev = { kind: kind, cout: c.cout, tags: badgesDe(c.badges), f: {}, params: { temperature: 0, oxygene: 0, ocean: 0, venus: 0 }, prodRes: [], prodNet: {}, gains: [], retire: [], retireQ: {}, retireProd: false, pose: [], piocheN: 0, pioche: false, piocheAction: false, action: /action ?:/.test(plat(c.effets)),
      ville: false, speciale: /tuile speciale/.test(plat(c.description)), foret: false, req: '', reqPar: '', reqMoment: '', reqVal: null, reqSci: 0, pvFixe: 0, pvPar: '', pvTaux: 0, pvK: '', valeur: null, prix: null, ecart: null, verdict: null, horsBareme: ['lue d’après ses textes'] };
    if (kind === 'event' && ev.tags.indexOf('event') < 0) ev.tags.push('event');
    var p = TMProches.lireTexte(c.description, ''), a = TMProches.lireTexte(String(c.effets || '').replace(/(?:action|effet) ?: ?/gi, ''), 'a:');
    // La colonne Production fait foi quand elle est remplie.
    if (String(c.production || '').trim()) { Object.keys(p).forEach(function (k) { if (/^prod_/.test(k)) delete p[k]; }); String(c.production).split(/[,;\n]+/).forEach(function (m) { var n = nombre(m), t = plat(m); RES.forEach(function (r) { if (n && r[2].test(t)) p['prod_' + r[0]] = (p['prod_' + r[0]] || 0) + n; }); }); }
    Object.keys(p).forEach(function (k) {
      var q = p[k], r = k.replace(/^prod_/, '');
      if (/^b:/.test(k)) { if (/^b:prod_/.test(k)) ev.f.production = true; return; }
      if (r !== k) { ev.prodNet[r] = q; if (q > 0) { ev.prodRes.push(r); ev.f.production = true; } }
      else if (k === 'temperature' || k === 'venus' || k === 'ocean') ev.params[k] += q; else if (k === 'oxygen') ev.params.oxygene += q;
      else if (k === 'greenery') { ev.foret = q > 0; ev.params.oxygene += q; } else if (k === 'city') ev.ville = q > 0; else if (k === 'card') ev.piocheN += q;
      else if (RES.some(function (x) { return x[0] === k; }) && q > 0) { ev.gains.push(k); ev.f.ressources = true; }
    });
    ev.f.parametres = !!p.tr || Object.keys(ev.params).some(function (k) { return ev.params[k] > 0; }); ev.f.tuiles = ev.ville || ev.speciale || !!p.colony; ev.f.moteur = !!String(c.effets || '').trim();
    ev.pioche = ev.piocheN > 0 || !!a['a:card']; ev.piocheAction = ev.action && !!a['a:card']; if (ev.piocheN) ev.f.ressources = true;
    Object.keys(a).concat(Object.keys(p)).forEach(function (k) { var m = /res_(animal|microbe|floater|science)$/.exec(k); if (m && ev.pose.indexOf(m[1]) < 0) ev.pose.push(m[1]); });
    var pv = plat(c.pv), n = nombre(c.pv);
    if (/par|pour|\//.test(pv)) { ev.pvPar = /badge/.test(pv) ? 'badge' : /tuile|cite|colon|ocean|foret/.test(pv) ? 'tuile' : 'ressource'; ev.pvTaux = n || 1; ev.pvK = ev.pvPar === 'ressource' ? 'ressource' : 'autre'; } else if (n) { ev.pvFixe = n; ev.pvK = n < 0 ? 'negatif' : n >= 3 ? '3+' : String(n); }
    ev.f.pv = !!(ev.pvFixe || ev.pvPar);
    var q = plat(c.prerequis), v = nombre(c.prerequis);
    if (q) {
      var par = /temperature|°/.test(q) ? 'temperature' : /oxygene/.test(q) ? 'oxygene' : /ocean/.test(q) ? 'ocean' : /venus/.test(q) && !/badge/.test(q) ? 'venus' : '', bad = /badge/.test(q) ? badgesDe(q.replace(/\d+|badges?/g, ' '))[0] : '';
      ev.req = /max|ou moins/.test(q) ? 'maximum' : par || /\bnt\b/.test(q) ? 'parametre' : bad || /badge/.test(q) ? 'badges' : /cite|colonie|foret|tuile/.test(q) ? 'tuiles' : 'autre';
      ev.reqPar = par || (ev.req === 'badges' ? 'badge' : ''); ev.reqVal = par ? v : null; ev.reqMoment = par && v !== null ? TMSerieConseils.moment(par, v) : ''; ev.reqSci = bad === 'science' ? v || 1 : 0;
    }
    ev.crans = Object.keys(ev.params).reduce(function (s, k) { return s + ev.params[k]; }, 0); ev.famille = ev.f.parametres || ev.f.tuiles || ev.pvFixe > 0 ? 'accelere' : ev.f.production || ev.f.moteur ? 'investit' : 'neutre';
    c.ev = ev;
    c.x = Object.keys(p).filter(function (k) { return !/^b:/.test(k); }).map(function (k) { return k + (p[k] < 0 ? '_neg' : ''); }).concat(Object.keys(a).map(function (k) { return k.slice(2); }), ev.tags.map(function (t) { return 'tag_' + t; }), ev.action ? ['eng_action'] : ev.f.moteur ? ['eng_effect'] : [], ev.pvFixe ? [ev.pvFixe < 0 ? 'vp_neg' : 'vp'] : [])
      .filter(function (k, i, l) { return l.indexOf(k) === i; });
    return c;
  }
  // En-têtes reconnus même un peu différents (fichier retouché ou fait par une IA), dans n'importe quel ordre.
  var ENTETES = [['donnees', /donnees/], ['image', /image|illustration/], ['logo', /logo/], ['prerequis', /prerequis|condition/], ['production', /production/], ['num', /numero|^n°|^no\b|^num/], ['titre', /titre|^nom/], ['cout', /cout|prix/], ['badges', /badge/], ['effets', /effet|action/], ['description', /description|^texte$/], ['pv', /^pv|points? de victoire/], ['ambiance', /ambiance/], ['type', /type|couleur/]];
  function cartesDuClasseur(feuilles) {
    for (var i = 0; i < feuilles.length; i++) for (var j = 0; j < Math.min(10, feuilles[i].lignes.length); j++) {
      var ou = {}; feuilles[i].lignes[j].forEach(function (t, k) { var e = ENTETES.filter(function (x) { return ou[x[0]] === undefined && x[1].test(plat(t).trim()); })[0]; if (e) ou[e[0]] = k; });
      if (ou.titre === undefined || Object.keys(ou).length < 3) continue;
      return feuilles[i].lignes.slice(j + 1).map(function (l) {
        var c = {}; LISIBLES.forEach(function (k) { c[k] = String(ou[k] === undefined || l[ou[k]] === undefined ? '' : l[ou[k]]).replace(/\r\n?/g, '\n').trim(); });
        c.cout = c.cout === '' ? null : nombre(c.cout);
        var d = null; try { d = ou.donnees !== undefined && l[ou.donnees] ? JSON.parse(l[ou.donnees]) : null; } catch (e) { d = null; }
        if (d && d.id) c.id = String(d.id);
        if (d && d.e === empreinte(c) && d.ev && d.ev.f && Array.isArray(d.ev.tags) && Array.isArray(d.x)) { c.ev = d.ev; c.x = d.x.map(String); return c; }
        return depuisTextes(c);
      }).filter(function (c) { return c.titre; });
    }
    throw new Error('aucune colonne « Titre » trouvée');
  }

  // ---------- Fichiers gardés dans ce navigateur ----------
  var _db = null, F = [], pret = null, version = 0;   // F : [{ id, nom, date, coche, cartes }]
  function base() {
    return _db || (_db = new Promise(function (ok, ko) { var r = indexedDB.open('tm_excel', 1); r.onupgradeneeded = function () { r.result.createObjectStore('fichiers', { keyPath: 'id' }); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ko(r.error); }; }));
  }
  function bdd(mode, fn) { return base().then(function (d) { return new Promise(function (ok, ko) { var t = d.transaction('fichiers', mode), q = fn(t.objectStore('fichiers')); t.oncomplete = function () { ok(q && q.result); }; t.onerror = t.onabort = function () { ko(t.error); }; }); }); }
  function charger() { return pret || (pret = bdd('readonly', function (o) { return o.getAll(); }).then(function (l) { F = l.sort(function (a, b) { return a.date - b.date; }); if (F.length) change(); }, function (e) { console.warn('[TM] fichiers Excel', e); })); }
  function change() { version++; _index = null; try { document.dispatchEvent(new CustomEvent('tm-excel')); } catch (e) { console.warn('[TM]', e); } }
  function garder(f) { return bdd('readwrite', function (o) { return o.put(f); }).catch(function (e) { console.warn('[TM] fichier Excel', e); dire('Le navigateur n’a pas pu garder ce fichier : il faudra le recharger la prochaine fois.'); }); }
  // Un fichier du même nom remplace l'ancien. → nombre de fichiers ajoutés.
  function ajouter(fichiers) {
    var n = 0, ratees = [];
    return charger().then(function () {
      return Array.prototype.slice.call(fichiers || []).reduce(function (p, fi) {
        return p.then(function () { return TMExcel.lire(fi); }).then(function (cl) {
          var cartes = cartesDuClasseur(cl); if (!cartes.length) throw new Error('aucune carte dans ce fichier');
          var nom = String(fi.name).replace(/\.xlsx$/i, ''), vieux = F.filter(function (x) { return x.nom === nom; })[0];
          var f = { id: vieux ? vieux.id : 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), nom: nom, date: vieux ? vieux.date : Date.now(), coche: true, cartes: cartes };
          if (vieux) F[F.indexOf(vieux)] = f; else F.push(f);
          n++; change(); return garder(f);
        }).catch(function (e) { console.warn('[TM] Excel', e); ratees.push('« ' + fi.name + ' » : ' + (e && e.message || 'fichier illisible')); });
      }, Promise.resolve());
    }).then(function () { if (ratees.length) TMDialogue.alerte('Fichier Excel non chargé :\n• ' + ratees.join('\n• ')); return n; });
  }
  function cocher(id, oui) { var f = F.filter(function (x) { return x.id === id; })[0]; if (!f) return; f.coche = !!oui; change(); garder(f); }
  function retirer(id) { F = F.filter(function (x) { return x.id !== id; }); change(); return bdd('readwrite', function (o) { return o.delete(id); }).catch(function (e) { console.warn('[TM]', e); }); }
  function fichiers() { return F.map(function (f) { return { id: f.id, nom: f.nom, coche: f.coche, n: f.cartes.length }; }); }

  // ---------- Index des fichiers cochés ----------
  var _index = null, STOP = /^(?:de|des|du|la|le|les|un|une|et|en|sur|a|au|aux|d|l|votre|vos|vous|effet|action)$/;
  function net(t) { return plat(t).replace(/[’‘]/g, "'").replace(/\b(?:effet|action) ?: ?/g, '').replace(/[^a-z0-9€%°+*'-]+/g, ' ').trim(); }
  function titreNet(t) { return String(t || '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().toLocaleUpperCase('fr-FR'); }
  function mots(t) { var o = Object.create(null); t.split(/[ ']+/).forEach(function (m) { if (m && !STOP.test(m)) o[m] = (o[m] || 0) + 1; }); return o; }
  function total(m) { var n = 0; for (var k in m) n += m[k]; return n; }
  function jeu(c) { return net([].concat(c.effets || [], c.description || '').join(' ')); }
  function entree(c, f, ref) { var j = jeu(c), m = mots(j), t = titreNet(c.titre); return { c: c, f: f, ref: ref, titre: t === 'NOM DE LA CARTE' ? '' : t, jeu: j, mots: m, n: total(m) }; }
  function index() {
    if (_index) return _index;
    var l = [];
    F.forEach(function (f) { if (f.coche) f.cartes.forEach(function (c, i) { l.push(entree(c, f, f.id + ':' + i)); }); });
    return (_index = l);
  }

  // ---------- Toutes les séries du site et les cartes officielles (points 680, 686 et 687) ----------
  var SITE = [], vSite = 0, _tout = null, _toutDe = '', _sale = true, _luA = 0, _luPour = null, _enCours = null;
  function entreeSite(c) { var n = c.serie || 'hors série'; return c._e && c._e.f.nom === n ? c._e : (c._e = entree(c, { nom: n }, 's:' + c.id)); }
  function siteLu(fond) {
    if (_enCours) return _enCours;
    _sale = false; _luA = performance.now(); _luPour = TMCartes.courante() || '';
    return (_enCours = lireSite('', fond).then(function (L) { SITE = L.filter(function (c) { return c.serie; }).map(entreeSite); vSite++; return SITE; }, function (e) { console.warn('[TM] séries du site', e); return SITE; }).then(function (l) { _enCours = null; return l; }));
  }
  // Séries du site, puis cartes des fichiers Excel cochés qui n'y sont pas déjà.
  function tout() {
    var k = version + '|' + vSite; if (_tout && _toutDe === k) return _tout;
    var ids = {}, num = {}; SITE.forEach(function (o) { ids[o.c.id] = 1; if (o.c.num) num[o.c.num + '|' + o.titre] = 1; });
    _toutDe = k; return (_tout = SITE.concat(index().filter(function (o) { return o.c.id ? !ids[o.c.id] : !num[o.c.num + '|' + o.titre]; })));
  }
  // Titres officiels des boîtes du jeu : le nom français, ou l'anglais quand la carte n'a pas été traduite (Cartel, Mangrove, CrediCor…).
  var BOITES = { 'Base': 1, 'Prélude': 1, 'Prélude 2': 1, 'Vénus': 1, 'Colonies': 1, 'Turmoil': 1, 'Promo': 1 }, _off = null;
  function cleTitre(t) { return plat(t).replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function officielle(titre) {
    if (!_off) { _off = Object.create(null); (window.TM_OFFICIAL_CARDS || []).forEach(function (c) { var k = cleTitre(c.f || c.n); if (BOITES[c.m] && k && !_off[k]) _off[k] = { off: c, ref: 'o:' + c.n, c: { titre: c.f || c.n, num: '' }, f: { nom: 'carte officielle, ' + (c.m === 'Base' ? 'jeu de base' : c.m) } }; }); }
    return _off[cleTitre(titre)] || null;
  }
  // Une carte a changé : relue en fond, au plus tôt quand on passe à une autre carte (la carte affichée n'est jamais comparée à elle-même).
  document.addEventListener('tm-mes-cartes', function () { _sale = true; });
  function accueil() { var s = el('start-screen'); return !!s && s.style.display !== 'none'; }
  function veiller() {
    if (document.hidden || !window.TMCartes || !window.TMSerie || !window.TMErgo) return;
    if (_sale && !_enCours && (!_luA || (TMCartes.courante() || '') !== _luPour || performance.now() - _luA > 20000)) siteLu(true);
    if (!accueil()) annoncer();
  }
  if (!window.TM_COULISSES) setInterval(veiller, 1500);
  var MOTS_MIN = 4;   // un effet plus court (« Gagnez 1 plante ») revient forcément
  // La même carte (identifiant du site, sinon même numéro ET même titre : fichier retouché qui a perdu ses données).
  function memeCarte(a, b) { return a.id && b.id ? a.id === b.id : !!a.num && a.num === b.num && titreNet(a.titre) === titreNet(b.titre); }
  // c : { id, num, titre, effets, description } → [{ genre: 'titre' | 'effet', o: entrée de l'index }] ; o.off = carte officielle (titre seulement). Point 613 : seulement ce qui est EXACTEMENT identique ; plus d'alerte
  // pour un effet « très proche ».
  function doublons(c, l) {
    var t = titreNet(c.titre), j = jeu(c), n = total(mots(j)), out = [], off = t && t !== 'NOM DE LA CARTE' ? officielle(c.titre) : null;
    if (off) out.push({ genre: 'titre', o: off });
    (l || tout()).forEach(function (o) {
      if (memeCarte(o.c, c)) return;
      if (t && o.titre === t) out.push({ genre: 'titre', o: o });
      if (n >= MOTS_MIN && j === o.jeu) out.push({ genre: 'effet', o: o });
    });
    return out;
  }
  function ou(o) { return [o.c.num, o.f.nom].filter(Boolean).join(' · '); }   // point 681 : « P26 · promo JZ »
  function nomDe(o) { return '« ' + o.c.titre + ' » (' + ou(o) + ')'; }
  function lien(o, texte) {
    if (o.off) return TMProches.lien(o.off, texte || '« ' + o.c.titre + ' »');
    return '<a href="#" class="tm-carte-off tm-carte-fan" data-fan="' + esc(o.ref) + '" title="' + (/^s:/.test(o.ref) ? 'Voir cette carte' : 'Voir cette carte (carte théorique, sans illustration)') + '">' + esc(texte || '« ' + o.c.titre + ' »') + '</a>';
  }
  var PHRASES = { titre: 'Titre déjà pris par ', effet: 'Effet identique à ' };
  // id : la carte en doublon, quand on peut voir les deux côte à côte (point 682).
  function htmlDoublon(d, id) {
    return '<div class="xl-dbl"><span>' + PHRASES[d.genre] + lien(d.o) + ' (' + esc(ou(d.o)) + ').</span>' + (typeof id === 'string' && id ? ' <button type="button" class="xl-deux" data-xl-deux="' + esc(id) + '" data-xl-avec="' + esc(d.o.ref) + '" title="Voir les deux cartes côte à côte">Voir les deux cartes</button>' : '') + '</div>';
  }
  // Alertes de la carte affichée (onglets Équilibrage et Écriture). quoi : 'titre' ou 'effet'.
  var _vu = { cle: '', l: [], dit: '' }, dits = {};
  function verifier() {
    var t = TMErgo.cardTexts(), e = TMNum.etat(), id = TMCartes.courante() || '', cle = JSON.stringify([version, vSite, id, e.serie, e.num, t.title, t.effects, t.description]);
    if (cle !== _vu.cle) _vu = { cle: cle, id: id, dit: '', l: doublons({ id: id, num: e.serie ? TMNum.codePour(e.serie, e.num) : '', titre: t.title, effets: t.effects, description: t.description }) };
    return _vu;
  }
  function alertes(quoi) {
    if (!window.TMErgo || !window.TMCartes) return '';
    try { return verifier().l.filter(function (d) { return (d.genre === 'titre') === (quoi === 'titre'); }).slice(0, 3).map(function (d) { return htmlDoublon(d); }).join(''); }
    catch (e) { console.warn('[TM]', e); return ''; }
  }
  // Point 687 : un nouveau doublon est aussi annoncé en bas de l'écran, une fois, quel que soit l'onglet ouvert ; jamais au milieu d'un mot (le texte n'a
  // pas bougé depuis le passage précédent).
  function annoncer() {
    try {
      var v = verifier(); if (v.dit === 'oui') return; if (!v.dit) { v.dit = 'vu'; return; } v.dit = 'oui';
      var l = v.l.filter(function (d) { var k = v.id + '|' + d.genre + '|' + d.o.ref; return dits[k] ? false : (dits[k] = true); }).sort(function (a, b) { return (a.genre === 'titre' ? 0 : 1) - (b.genre === 'titre' ? 0 : 1); });
      if (l.length) dire(PHRASES[l[0].genre] + nomDe(l[0].o) + '.' + (l.length > 1 ? ' Et ' + pl(l.length - 1, 'autre') + ' doublon' + (l.length > 2 ? 's' : '') + '.' : ''));
    } catch (e) { console.warn('[TM]', e); }
  }
  // Doublons d'une série analysée : contre toutes les séries du site, les fichiers Excel cochés, les cartes officielles, et entre ses propres cartes. ids :
  // cartes de « Mes cartes ». Une paire n'est dite qu'une fois.
  function doublonsDeSerie(ids) {
    return lireSite().then(function (L) {
      SITE = L.filter(function (c) { return c.serie; }).map(entreeSite); vSite++;
      var veut = {}; ids.forEach(function (i) { veut[i] = 1; });
      var P = L.filter(function (c) { return veut[c.id]; }), entre = P.map(entreeSite), autres = tout().filter(function (o) { return !veut[o.c.id]; }), out = [];
      P.forEach(function (c, i) { var l = doublons(c, autres.concat(entre.slice(i + 1))); if (l.length) out.push({ c: c, ou: ou(entre[i]), l: l }); });
      return out;
    });
  }

  // ---------- Recherche par mots ----------
  function texteCherche(c) { return c._t || (c._t = ' ' + plat([c.num, c.titre, c.type, c.badges, c.prerequis, c.effets, c.description, c.production, c.pv, c.ambiance].join(' ')).replace(/[^a-z0-9€]+/g, ' ')); }
  // → [{ c, site: true } ou { c, o: entrée de l'index }] : tous les mots cherchés, par leur début ; titre d'abord.
  function chercher(q) {
    var m = plat(q).replace(/[^a-z0-9€]+/g, ' ').trim().split(' ').filter(Boolean); if (!m.length) return Promise.resolve([]);
    return lireSite().then(function (L) {
      return L.map(function (c) { return { c: c, site: true }; }).concat(index().filter(function (o) { return !L.some(function (c) { return memeCarte(c, o.c); }); }).map(function (o) { return { c: o.c, o: o }; }))
        .filter(function (x) { var t = texteCherche(x.c); return m.every(function (k) { return t.indexOf(' ' + k) >= 0; }); })
        .map(function (x, i) { var t = ' ' + plat(x.c.titre); return { x: x, i: i, s: m.every(function (k) { return t.indexOf(k) >= 0; }) ? 0 : 1 }; }).sort(function (a, b) { return a.s - b.s || a.i - b.i; }).map(function (z) { return z.x; });
    });
  }

  // ---------- Cartes proches et générateur ----------
  // Point 680 : les cartes de toutes les séries du site et celles des fichiers cochés, écrites comme celles de la base officielle (equilibrage/cartes_officielles.js) ; fan : leur adresse ici.
  function commeOfficielles() {
    return tout().map(function (o) { return o.comme || (o.comme = { n: o.c.titre, f: o.c.titre, k: CODE[o.c.ev.kind] || 'P', m: o.f.nom, c: o.c.cout, q: '', d: [o.c.effets, o.c.description].filter(Boolean).join('. '), x: o.c.x || [], fan: o.ref, id: o.c.id || '' }); });
  }
  function lienCarte(c, texte) { return lien({ ref: c.fan, c: { titre: c.f } }, texte || c.f); }
  var MAX_TITRES = 300, MAX_EFFETS = 60;
  // Pour le générateur : ni ces titres, ni ces effets. badges : ceux demandés (leurs cartes d'abord).
  function consigneEviter(badges) {
    var l = tout(); if (!l.length) return '';
    var b = badges || [], tri = l.map(function (o, i) { return { o: o, i: i, n: b.filter(function (t) { return (o.c.ev.tags || []).indexOf(t) >= 0; }).length }; }).sort(function (x, y) { return y.n - x.n || x.i - y.i; }).map(function (z) { return z.o; });
    return 'Séries déjà créées par l’auteur, à ne PAS refaire.\nTitres pris : ' + tri.slice(0, MAX_TITRES).map(function (o) { return o.c.titre; }).join(' ; ') + '\nEffets pris (n’en propose ni un identique, ni un presque identique) :\n' +
      tri.filter(function (o) { return o.n >= MOTS_MIN; }).slice(0, MAX_EFFETS).map(function (o) { return '- ' + String([o.c.effets, o.c.description].filter(Boolean).join(' ')).replace(/\s+/g, ' ').slice(0, 160); }).join('\n');
  }
  // La carte inventée (réponse du générateur) refait-elle une carte des fichiers ? → phrase, ou ''.
  function doublonDe(fiche, clarte) {
    if (!fiche) return '';
    var t = fiche.title && (fiche.title.short || fiche.title.fr) || '', plein = clarte && clarte.texteComplet;
    var d = doublons({ titre: t, effets: plein ? clarte.effets : [], description: plein ? clarte.description : fiche.description && fiche.description.fr || '' })[0];
    return d ? PHRASES[d.genre] + nomDe(d.o) + (d.genre === 'titre' ? '' : ' : ' + String([d.o.c.effets, d.o.c.description].filter(Boolean).join(' ')).replace(/\s+/g, ' ').slice(0, 200)) : '';
  }

  // ---------- Carte théorique ----------
  function htmlCarte(c) {
    var hz = c.ev.kind === 'prelude' || c.ev.kind === 'corporation', b = (c.ev.tags || []).map(function (t) { return Catalogue.fiche('tags/' + t) || t === 'wild' ? '<img src="tags/' + t + '.png" alt="' + esc(nomBadge(t)) + '" title="' + esc(nomBadge(t)) + '">' : '<span>' + esc(nomBadge(t)) + '</span>'; }).join('');
    function zone(cl, t) { return t ? '<div class="' + cl + '">' + esc(t).replace(/\n/g, '<br>') + '</div>' : ''; }
    return '<div class="xl-carte xl-' + esc(c.ev.kind) + (hz ? ' hz' : '') + '"><div class="xl-haut">' + (c.cout !== null && c.cout !== undefined ? '<b class="xl-cout">' + esc(c.cout) + '</b>' : '<span></span>') + (c.prerequis ? zone('xl-req', c.prerequis) : '<span></span>') + '<span class="xl-badges">' + b + '</span></div>' +
      '<div class="xl-titre">' + esc(titreNet(c.titre)) + '</div>' + zone('xl-effet', c.effets) + '<div class="xl-art">Carte théorique, sans illustration</div><div class="xl-bas">' + zone('xl-desc', c.description) + zone('xl-prod', c.production && 'Production : ' + c.production) + zone('xl-amb', c.ambiance) + '</div>' + (c.pv ? '<div class="xl-pv">' + esc(/^[-−]?\d+$/.test(c.pv) ? c.pv + ' PV' : c.pv) + '</div>' : '') + '</div>';
  }
  function fermer() { var v = el('xl-voir'); if (v) v.remove(); document.removeEventListener('keydown', clavier, true); }
  function clavier(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fermer(); } }
  // ref : « s:… » carte du site, « o:… » carte officielle, sinon carte d'un fichier Excel.
  function trouver(ref) {
    ref = String(ref || '');
    if (/^o:/.test(ref)) { var n = ref.slice(2), c = (window.TM_OFFICIAL_CARDS || []).filter(function (x) { return x.n === n; })[0]; return c ? officielle(c.f || c.n) : null; }
    if (/^s:/.test(ref) && LUES[ref.slice(2)]) return entreeSite(LUES[ref.slice(2)].c);
    return tout().concat(index()).filter(function (x) { return x.ref === ref; })[0] || null;
  }
  function boite(o) {
    var site = /^s:/.test(o.ref);
    return '<div class="xl-boite" data-xl-boite="' + esc(o.ref) + '">' + (o.off || site ? '<div class="xl-place"></div>' : htmlCarte(o.c)) + '<div class="xl-pied"><span>' + (o.off || site ? '<b>' + esc(o.c.titre) + '</b><br>' : '') + esc(o.off || site ? ou(o) : (o.c.num ? o.c.num + ', ' : '') + o.f.nom) + '</span>' +
      (site ? '<button type="button" class="btn btn-p" data-xl-ouvrir="' + esc(o.c.id) + '" title="Ouvrir cette carte dans l’éditeur">Ouvrir cette carte</button>' : '') + '</div></div>';
  }
  // Une carte, ou deux côte à côte (point 682). Carte du site : son image ; carte officielle : la même que partout ailleurs ; carte d'un fichier Excel : carte théorique.
  function afficher(l) {
    l = l.filter(Boolean); if (!l.length) return;
    fermer();
    var v = document.createElement('div'); v.id = 'xl-voir'; if (l.length > 1) v.className = 'deux'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-label', (l.length > 1 ? 'Cartes ' : 'Carte ') + l.map(function (o) { return o.c.titre; }).join(' et '));
    v.innerHTML = '<div class="xl-rang">' + l.map(boite).join('') + '</div>'; var f = document.createElement('button'); f.type = 'button'; f.className = 'btn btn-g xl-fermer'; f.textContent = 'Fermer';
    (l.length > 1 ? v : v.querySelector('.xl-pied')).appendChild(f);
    v.onclick = function (e) {
      var b = e.target.closest('[data-xl-ouvrir]'); if (b) { fermer(); TMSerie.ouvrirCarte(b.getAttribute('data-xl-ouvrir')); return; }
      if (e.target === v || e.target.classList.contains('xl-rang') || e.target.closest('.xl-fermer')) fermer();
    };
    document.body.appendChild(v); document.addEventListener('keydown', clavier, true); f.focus();
    v.querySelectorAll('[data-xl-boite]').forEach(function (b, i) {
      var o = l[i], z = b.querySelector('.xl-place'); if (!z) return;
      if (o.off) { TMProches.montrerDans(z, o.off); return; }
      TMCartes.lire(o.c.id).then(function (r) {
        if (r && r.vignette) { var im = new Image(); im.className = 'xl-img'; im.alt = 'Carte ' + o.c.titre; im.src = r.vignette; z.appendChild(im); } else z.innerHTML = htmlCarte(o.c);
      }).catch(function (e) { console.warn('[TM]', e); z.innerHTML = htmlCarte(o.c); });
    });
  }
  function montrer(ref) { afficher([trouver(ref)]); }
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-fan]'); if (a) { e.preventDefault(); montrer(a.getAttribute('data-fan')); return; }
    var d = e.target.closest && e.target.closest('[data-xl-deux]'); if (d) { e.preventDefault(); afficher([trouver('s:' + d.getAttribute('data-xl-deux')), trouver(d.getAttribute('data-xl-avec'))]); } });

  // Référence de l'analyse : les fichiers cochés, cartes projet seulement.
  // Point 708 : un Excel fait avant ne dit pas ce que la carte demande à Turmoil, ni ses PV par badge Jovien : lu dans ses textes.
  function completer(c) { if (!c.ev.effetsDe) { TMSerieConseils.lireTextes(c.ev, { effets: c.effets, description: c.description, prerequis: c.prerequis }); c.ev.pvJovien = c.ev.pvPar === 'badge' && /jovien/i.test(c.pv || ''); } return c.ev; }
  function branchees() { return F.filter(function (f) { return f.coche; }).map(function (f) { return { id: f.id, nom: f.nom, cartes: f.cartes.map(function (c) { return completer(c); }).filter(function (v) { return v.kind !== 'prelude' && v.kind !== 'corporation'; }) }; }).filter(function (f) { return f.cartes.length; }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', charger); else charger();
  window.TMSeriesExcel = { exporter: exporter, ajouter: ajouter, cocher: cocher, retirer: retirer, siteLu: siteLu, fichiers: fichiers, branchees: branchees, version: function () { return version; }, charger: charger, alertes: alertes, doublons: doublons, doublonsDeSerie: doublonsDeSerie, htmlDoublon: htmlDoublon, chercher: chercher, commeOfficielles: commeOfficielles, lien: lien, lienCarte: lienCarte, consigneEviter: consigneEviter, doublonDe: doublonDe };
})();
