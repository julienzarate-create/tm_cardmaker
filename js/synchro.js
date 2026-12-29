// ============================================================
// Compte et synchro, 3 sur 4 : MOTEUR. Le navigateur reste la mémoire de travail du site (rien ne change sans compte, ni hors ligne) ; ce
// fichier recopie les changements notés par js/synchro-suivi.js vers le compte, et ceux des autres ordinateurs vers ce navigateur.
//  - Un tour = RECEVOIR (tout ce qui a changé depuis le dernier « ordre » vu) puis ENVOYER (les éléments notés). Un seul onglet à la fois.
//  - Chaque élément a une version. Envoyer dit sur quelle version on s'appuie : si elle a changé entre-temps, rien n'est écrit = conflit.
//  - CARTE modifiée des deux côtés : on demande (« conflits »), les deux versions restent où elles sont jusqu'à la réponse. Réglages en liste :
//    réunis. Le reste : le plus récent gagne, l'autre version est gardée dans « secours » (100 au plus).
//  - Ne supprime ailleurs que ce qui a été supprimé EXPRÈS ici ; une base vidée par le navigateur est retéléchargée (« Tout revérifier »).
//  - Une illustration part avant sa carte et arrive avant elle ; une illustration encore utilisée ici n'est jamais effacée.
// Tables, fichiers et règles : supabase/installation.sql.
// ============================================================
(function () {
  'use strict';
  if (window.TM_COULISSES) return;
  var U = window.TMSuivi, F = window.TMFormat, B = U.brut;
  var SEAU = 'tm-donnees', TABLE = 'tm_elements', PETIT = 6000, PAGE = 500, FICHIER_MAX = 50 * 1048576, PLACE = 1e9, PARALLELE = 4;
  var CARTES = 'i|tm_mes_cartes|cartes|', IMAGES = 'i|tm_mes_cartes|images|', SECRETS = ['tm_import_key', 'tm_openai_key'];
  // Gros et pas indispensable (propositions, images générées, journaux) : part en dernier, et seulement jusqu'à 85 % de la place. Le reste attend ici.
  var SECOND = /^i\|tm_(optim|origines|galerie|vignettes|apprentissage)\|/, PART = 0.85;
  var CALME = 10000, PATIENCE = 60000, VEILLE = 45000, LENT = 300000, JOUR = 86400000;
  var client = null, uid = null, appareil = '', place = null;
  var S = { etat: 'arret', reste: 0, conflits: 0, message: '', rates: [], laisses: 0, quand: 0 };   // état affiché

  // ---------- Appels au compte ----------
  function souci(genre, message) { var e = new Error(message); e.genre = genre; return e; }
  function verifier(r) {
    var e = r.error; if (!e) return r.data;
    var st = Number(r.status || e.status || e.statusCode) || 0, m = String(e.message || e);
    if (/Failed to fetch|NetworkError|Load failed|fetch failed|aborted/i.test(m)) throw souci('reseau', 'Pas de connexion au compte.');
    if (st === 401 || /JWT|not authenticated/i.test(m)) throw souci('session', 'Ta connexion a expiré : reconnecte-toi.');
    if (st === 404 && /tm_|schema cache/i.test(m) || /PGRST20[25]|42P01/.test(e.code || '')) throw souci('installation', 'Le compte n’est pas encore installé dans Supabase (fichier installation.sql).');
    if (st === 402 || /quota|exceeded/i.test(m)) throw souci('plein', 'Le compte Supabase a atteint sa limite gratuite.');
    if (st >= 500) throw souci('reseau', 'Le compte ne répond pas. S’il n’a pas servi depuis une semaine, Supabase l’a peut-être mis en pause : ouvre supabase.com et clique sur « Restore project ».');
    throw souci('autre', m);
  }
  function rpc(nom, o) { return Promise.resolve(client.rpc(nom, o)).then(verifier); }
  function lignesDepuis(ordre) { return Promise.resolve(client.from(TABLE).select('*').gt('ordre', ordre).order('ordre').limit(PAGE)).then(verifier); }
  function ligne(k) { return Promise.resolve(client.from(TABLE).select('*').eq('cle', k).limit(1)).then(verifier).then(function (l) { return l[0] || null; }); }
  function televerser(nom, octets) {
    if (octets.length > FICHIER_MAX) return Promise.reject(souci('autre', 'fichier trop gros (' + Math.round(octets.length / 1048576) + ' Mo, 50 au plus)'));
    if (place !== null && place + octets.length > PLACE * 0.98) return Promise.reject(souci('plein', 'Ton compte gratuit est plein (1 Go).'));
    return client.storage.from(SEAU).upload(uid + '/' + nom, new Blob([octets], { type: 'application/octet-stream' }), { upsert: false, contentType: 'application/octet-stream' }).then(function (r) {
      if (r.error && (String(r.error.statusCode) === '409' || /already exists|duplicate/i.test(r.error.message || ''))) return;
      verifier(r); if (place !== null) place += octets.length;
    });
  }
  function telecharger(nom) {
    return client.storage.from(SEAU).download(uid + '/' + nom).then(verifier).then(function (b) { return b.arrayBuffer(); }).then(function (a) { return new Uint8Array(a); });
  }
  function effacerFichiers(l) {
    if (!l || !l.length) return Promise.resolve();
    var lot = l.slice(0, 100);
    return client.storage.from(SEAU).remove(lot.map(function (f) { return uid + '/' + f; })).then(verifier).then(function () { return rpc('tm_effaces', { p_fichiers: lot }); }).then(function () { return effacerFichiers(l.slice(100)); });
  }

  // ---------- Mémoire de ce navigateur ----------
  var _bases = {};
  function ouvrir(nom) {
    return _bases[nom] || (_bases[nom] = new Promise(function (ok, ko) {
      var r = indexedDB.open(nom, 1), sch = U.BASES[nom];
      r.onupgradeneeded = function () { Object.keys(sch).forEach(function (m) { if (!r.result.objectStoreNames.contains(m)) r.result.createObjectStore(m, sch[m] ? { keyPath: sch[m] } : undefined); }); };
      r.onsuccess = function () { r.result.onversionchange = function () { r.result.close(); delete _bases[nom]; }; ok(r.result); };
      r.onerror = function () { delete _bases[nom]; ko(r.error); };
    }));
  }
  function idb(p, mode, fn) {
    return ouvrir(p.base).then(function (d) { return new Promise(function (ok, ko) { var t = d.transaction(p.magasin, mode), q = fn(t.objectStore(p.magasin)); t.oncomplete = function () { ok(q.result); }; t.onerror = t.onabort = function () { ko(t.error); }; }); });
  }
  function lireIci(p) {
    if (p.ls) { var v = localStorage.getItem(p.ls); return Promise.resolve(v === null ? undefined : v); }
    return idb(p, 'readonly', function (m) { return m.get(p.cle); });
  }
  function ecrireIci(p, v) {
    if (p.ls) { try { B.setItem.call(localStorage, p.ls, v); } catch (e) { throw souci('autre', 'mémoire du navigateur pleine'); } return Promise.resolve(); }
    return idb(p, 'readwrite', function (m) { return U.BASES[p.base][p.magasin] ? B.put.call(m, v) : B.put.call(m, v, p.cle); });
  }
  function effacerIci(p) {
    if (p.ls) { B.removeItem.call(localStorage, p.ls); return Promise.resolve(); }
    return idb(p, 'readwrite', function (m) { return B.delete.call(m, p.cle); });
  }
  function lit(m, k) { return U.tx(m, 'readonly', function (o) { return o.get(k); }); }
  function met(m, k, v) { return U.tx(m, 'readwrite', function (o) { return B.put.call(o, v, k); }); }
  function ote(m, k) { return U.tx(m, 'readwrite', function (o) { return B.delete.call(o, k); }); }
  function table(m) {
    return U.base().then(function (d) { return new Promise(function (ok, ko) { var t = d.transaction(m), s = t.objectStore(m), a = s.getAllKeys(), b = s.getAll(); t.oncomplete = function () { var r = {}; a.result.forEach(function (k, i) { r[k] = b.result[i]; }); ok(r); }; t.onerror = function () { ko(t.error); }; }); });
  }
  function noterEtat(k, r) { return met('etat', k, { v: r.version, h: r.empreinte, sup: !!r.supprime }); }
  // La marque part seulement si l'élément n'a pas rebougé pendant l'envoi.
  function nettoyer(k, sale) {
    if (!sale) return Promise.resolve();
    return U.verser().then(function () { return U.tx('sales', 'readwrite', function (o) { var q = o.get(k); q.onsuccess = function () { if (q.result && q.result.n === sale.n) B.delete.call(o, k); }; return q; }); });
  }
  function secourir(k, v) {
    return U.tx('secours', 'readwrite', function (o) {
      var q = B.put.call(o, { k: k, t: U.ms(), v: v }); var c = o.getAllKeys();
      c.onsuccess = function () { c.result.slice(0, Math.max(0, c.result.length - 100)).forEach(function (x) { B.delete.call(o, x); }); }; return q;
    }).catch(function (e) { console.warn('[TM] synchro : copie de secours', e); });
  }

  // ---------- Éléments ----------
  function rang(k) { return k.indexOf(IMAGES) === 0 ? 0 : k.indexOf('i|tm_mes_cartes|series|') === 0 ? 1 : k.indexOf(CARTES) === 0 ? 2 : SECOND.test(k) ? 4 : 3; }
  // Journaux, propositions, dépenses : ils changent à chaque geste, ils partent toutes les 5 minutes (et quand on quitte l'onglet).
  function lent(k) { return /^i\|tm_(apprentissage|optim)\|/.test(k) || /^l\|tm_(journal|depenses_api|propositions_cartes|apprentissage|moyenne_glissante|id_suite|assist_hist|regles_apprises)$/.test(k); }
  function genre(k) { return rang(k) === 1 ? 'series' : rang(k) === 2 ? 'cartes' : /^i\|tm_(mes_cartes\|images|galerie|logos|origines)\|/.test(k) ? 'images' : 'autres'; }
  function dependDe(p) { return (p.base === 'tm_optim' || p.base === 'tm_origines') ? U.cleIdb('tm_mes_cartes', 'cartes', p.cle) : null; }
  function empreinte(p, v, texte) { return p.base === 'tm_mes_cartes' && p.magasin === 'cartes' ? F.shaTexte(F.stable(F.essentiel(v))) : F.shaTexte(p.ls ? v : texte); }
  function empreinteIci(p, v) { return p.ls || p.base === 'tm_mes_cartes' && p.magasin === 'cartes' ? empreinte(p, v) : F.emballer(v).then(function (e) { return empreinte(p, v, e.texte); }); }
  // deja : morceaux qu'on a sous la main (empreinte → octets), pas retéléchargés.
  function contenu(r, p, deja) {
    if (p.ls && SECRETS.indexOf(p.ls) >= 0) return rpc('tm_cle_lire', { p_nom: p.ls }).then(function (v) { if (typeof v !== 'string') throw souci('autre', 'clé d’API introuvable dans le compte'); return v; });
    function octets(nom, attendu) { return telecharger(nom).then(function (o) { return attendu ? F.sha(o).then(function (h) { if (h !== attendu) throw souci('autre', 'fichier abîmé pendant le transfert'); return o; }) : o; }); }
    var t = /^@/.test(r.contenu || '') ? octets(r.contenu.slice(1)).then(F.desserrer) : Promise.resolve(r.contenu);
    return t.then(function (x) { return F.deballer(x, function (h) { return deja && deja[h] ? Promise.resolve(deja[h]) : octets(h, h); }); });
  }
  function C() { return window.TMCartes; }
  function ouverte(p) { return p.base === 'tm_mes_cartes' && p.magasin === 'cartes' && C() && C().courante() === p.cle; }

  // ---------- Recevoir ----------
  var recus = [], journalRecu = null;
  function poser(r, p, force) {
    var k = r.cle, valeur;
    if (r.supprime) {
      if (rang(k) === 0) return noterEtat(k, r);   // illustration : le ménage de « Mes cartes » s'en charge quand plus aucune carte ne l'utilise
      return Promise.resolve(ouverte(p) ? C().oublier(p.cle) : null).then(function () { return effacerIci(p); }).then(function () { recus.push(k); return Promise.all([noterEtat(k, r), ote('sales', k)]); });
    }
    var ici = rang(k) > 2 && !p.ls ? lireIci(p).then(function (v) { return v === undefined ? {} : F.emballer(v).then(function (e) { return e.morceaux; }); }) : Promise.resolve({});
    return ici.then(function (deja) { return contenu(r, p, deja); }).then(function (v) {
      valeur = v; if (rang(k) !== 2) return;
      var cles = Object.keys(v.images || {}).map(function (i) { return v.images[i]; });
      if (C()) C().proteger(cles);
      return enSerie(cles, function (c) {
        var pi = { base: 'tm_mes_cartes', magasin: 'images', cle: c }, ki = U.cleIdb('tm_mes_cartes', 'images', c);
        return lireIci(pi).then(function (b) { return b ? null : ligne(ki).then(function (ri) { if (!ri || !ri.contenu) return; return contenu(ri, pi).then(function (x) { return ecrireIci(pi, x); }).then(function () { return noterEtat(ki, ri); }); }); });
      });
    }).then(function () {
      if (!ouverte(p) || force) return true;
      // Carte ouverte dans l'éditeur : un dernier changement encore en attente fait d'elle un conflit.
      return C().enregistrer().then(U.verser).then(function () { return Promise.all([lit('sales', k), lit('etat', k), lireIci(p)]); }).then(function (x) {
        if (!x[0] || !x[2]) return true;
        return empreinteIci(p, x[2]).then(function (h) { if (x[1] && x[1].h === h) return true; return met('conflits', k, { ligne: r }).then(function () { return false; }); });
      });
    }).then(function (oui) {
      if (!oui) return;
      return ecrireIci(p, valeur).then(function () { return Promise.all([noterEtat(k, r), ote('sales', k)]); }).then(function () {
        recus.push(k); if (p.ls === 'tm_journal') journalRecu = valeur;
        if (rang(k) > 2) document.dispatchEvent(new CustomEvent('tm-synchro-recu', { detail: [k] }));   // tout de suite : un fichier qui l'a en mémoire ne doit pas réécrire l'ancien
        if (ouverte(p)) return C().recharger(p.cle);
      });
    });
  }
  // Une ligne du compte, plus récente que ce qu'on connaît.
  function recevoirUne(r) {
    var k = r.cle, p = U.lireCle(k);
    if (p.ls ? !U.reglageSuivi(p.ls) : !(U.BASES[p.base] && p.magasin in U.BASES[p.base])) return Promise.reject(souci('autre', 'élément d’une version plus récente du site'));
    return U.verser().then(function () { return Promise.all([lit('etat', k), lit('sales', k), lit('conflits', k), lireIci(p)]); }).then(function (x) {
      var etat = x[0], sale = x[1], ici = x[3], la = ici !== undefined;
      if (etat && etat.v >= r.version) return;
      if (x[2]) return met('conflits', k, { ligne: r });
      if (etat ? !sale : !la && !sale) return poser(r, p);
      if (!la && !(sale && sale.del)) return poser(r, p);
      return (la ? empreinteIci(p, ici) : Promise.resolve('')).then(function (h) {
        if (r.supprime ? !la : la && h === r.empreinte) return Promise.all([noterEtat(k, r), nettoyer(k, sale)]);
        if (etat && la && h === etat.h) return poser(r, p);            // réécrit à l'identique ici : pas un vrai changement
        var garder = function () { return noterEtat(k, r); };          // la version d'ici sera envoyée par-dessus celle-là
        if (!etat && r.supprime) return garder();                      // ordinateur relié après coup : ce qu'il contient n'est jamais effacé
        if (rang(k) === 0) return garder();
        if (rang(k) === 2) return met('conflits', k, { ligne: r });
        if (p.ls && la && !r.supprime && SECRETS.indexOf(p.ls) < 0) return contenu(r, p).then(function (v) {
          var m = F.reunir(p.ls, ici, v); if (m === null) return plusRecent();
          return ecrireIci(p, m).then(function () { recus.push(k); return Promise.all([garder(), met('sales', k, { n: 'r' + U.ms(), t: U.ms(), del: false })]); });
        });
        return plusRecent();
        function plusRecent() {
          if (sale && sale.t > Date.parse(r.modifie)) return garder();
          return (la ? secourir(k, ici) : Promise.resolve()).then(function () { return poser(r, p); });
        }
      });
    });
  }
  function enSerie(l, fn) { return l.reduce(function (p, x) { return p.then(function () { return fn(x); }); }, Promise.resolve()); }
  // Quelques-uns à la fois ; une coupure (réseau, session, compte plein) arrête tout, un élément illisible est seulement signalé.
  function enParallele(l, fn, rate) {
    var i = 0, arret = null;
    function suite() { if (arret || i >= l.length) return Promise.resolve(); var x = l[i++]; return Promise.resolve().then(function () { return fn(x); }).catch(function (e) { if (e && e.genre && e.genre !== 'autre') arret = e; else rate(x, e); }).then(suite); }
    return Promise.all(Array.from({ length: PARALLELE }, suite)).then(function () { if (arret) throw arret; });
  }
  function parRang(l, cle, fn, rate) { return enSerie([0, 1, 2, 3, 4], function (n) { return enParallele(l.filter(function (x) { return rang(cle(x)) === n; }), fn, rate); }); }
  function message(e) { return String(e && e.message || e); }

  function recevoir(suivi) {
    return Promise.all([lit('divers', 'curseur'), lit('divers', 'rates')]).then(function (x) {
      var curseur = x[0] || 0, rates = x[1] || [], lignes = [];
      function pages() { return lignesDepuis(curseur).then(function (l) { lignes = lignes.concat(l); if (l.length) curseur = Number(l[l.length - 1].ordre); if (l.length === PAGE) return pages(); }); }
      return pages().then(function () { return enSerie(rates.filter(function (k) { return !lignes.some(function (r) { return r.cle === k; }); }), function (k) { return ligne(k).then(function (r) { if (r) lignes.push(r); }); }); }).then(function () {
        var n = 0, encore = []; suivi.debut('recevoir', lignes);
        return parRang(lignes, function (r) { return r.cle; }, function (r) { return recevoirUne(r).then(function () { suivi.un(++n, lignes.length); }); }, function (r, e) {
          console.warn('[TM] synchro : non reçu', r.cle, e); encore.push(r.cle); S.rates.push({ k: r.cle, sens: 'recevoir', message: message(e) }); suivi.un(++n, lignes.length);
        }).then(function () { return Promise.all([met('divers', 'curseur', curseur), met('divers', 'rates', encore)]); });
      });
    });
  }

  // ---------- Envoyer ----------
  function utilisees() {
    return idb({ base: 'tm_mes_cartes', magasin: 'cartes' }, 'readonly', function (m) { return m.getAll(); }).then(function (l) { var o = {}; l.forEach(function (c) { Object.keys(c.images || {}).forEach(function (i) { o[c.images[i]] = 1; }); }); return o; });
  }
  function ecrireLa(k, base, h, texte, fichiers, sup, stock, essais) {
    return rpc('tm_ecrire', { p_cle: k, p_base: base, p_empreinte: h, p_contenu: texte, p_fichiers: fichiers, p_supprime: sup, p_appareil: appareil }).then(function (r) {
      if (r.etat === 'ok' || r.etat === 'conflit') return r;
      if (essais <= 0) throw souci('autre', 'envoi refusé par le compte');
      if (r.etat === 'manquants' && SECOND.test(k) && place !== null && place + r.fichiers.reduce(function (n, f) { return n + stock[f].length; }, 0) > PLACE * PART) throw souci('place', 'plus de place');
      return (r.etat === 'attendre' ? effacerFichiers(r.fichiers) : enParallele(r.fichiers, function (f) { return televerser(f, stock[f]); }, function (f, e) { throw e; })).then(function () { return ecrireLa(k, base, h, texte, fichiers, sup, stock, essais - 1); });
    });
  }
  function envoyerUne(k, sale) {
    var p = U.lireCle(k), etat, ici;
    function fini(r, h, sup) {
      if (r.etat === 'conflit') return recevoirUne(r.ligne);
      return met('etat', k, { v: r.version, h: h, sup: !!sup }).then(function () { return nettoyer(k, sale); }).then(function () { return effacerFichiers(r.liberes); });
    }
    return Promise.all([lit('etat', k), lireIci(p)]).then(function (x) {
      etat = x[0]; ici = x[1];
      var base = etat ? etat.v : 0;
      if (ici === undefined) {
        if (!sale.del || !etat || etat.sup) return nettoyer(k, sale);
        var remettre = function () { return ligne(k).then(function (r) { return r ? poser(r, p) : nettoyer(k, sale); }); };   // effacé par erreur : la carte existe encore
        var d = dependDe(p), utile = d ? lireIci(U.lireCle(d)).then(function (c) { return !!c; }) : rang(k) === 0 ? utilisees().then(function (o) { return !!o[p.cle]; }) : Promise.resolve(false);
        if (p.ls && SECRETS.indexOf(p.ls) >= 0) utile = rpc('tm_cle_ecrire', { p_nom: p.ls, p_valeur: '' }).then(function () { return false; });   // le coffre est vidé aussi
        return utile.then(function (u) { return u ? remettre() : ecrireLa(k, base, '', null, [], true, {}, 2).then(function (r) { return fini(r, '', true); }); });
      }
      if (p.ls && SECRETS.indexOf(p.ls) >= 0) return F.shaTexte(ici).then(function (h) {
        if (etat && !etat.sup && etat.h === h) return nettoyer(k, sale);
        return rpc('tm_cle_ecrire', { p_nom: p.ls, p_valeur: ici }).then(function () { return ecrireLa(k, base, h, null, [], false, {}, 2); }).then(function (r) { return fini(r, h); });
      });
      if (p.ls === 'tm_journal' && ici === '[]') journalRecu = null;   // journal vidé exprès
      if (p.ls === 'tm_journal' && journalRecu) { var m = F.reunir(p.ls, ici, journalRecu); if (m !== null && m !== ici) { ici = m; try { B.setItem.call(localStorage, p.ls, m); } catch (e) { /* mémoire pleine : la liste réunie part quand même */ } } }
      // Une illustration ne change jamais sous la même clé ; la version allégée du compte n'est pas une différence.
      if (rang(k) === 0 && etat && !etat.sup && etat.h) return nettoyer(k, sale);
      var avant = Promise.resolve();
      if (rang(k) === 2) avant = enSerie(Object.keys(ici.images || {}), function (i) {   // ses illustrations d'abord
        var ki = U.cleIdb('tm_mes_cartes', 'images', ici.images[i]);
        return lit('etat', ki).then(function (e) { return e && !e.sup ? null : lireIci(U.lireCle(ki)).then(function (b) { return b === undefined ? null : envoyerUne(ki, { n: '' }); }); });
      });
      return avant.then(function () { return rang(k) === 0 ? lit('divers', 'leger').then(function (l) { return F.alleger(ici, !!l || place > PLACE * 0.6); }) : ici; }).then(function (v) { return F.emballer(v); }).then(function (e) {
        return empreinte(p, ici, e.texte).then(function (h) {
          if (etat && !etat.sup && etat.h === h) return nettoyer(k, sale);
          var fichiers = Object.keys(e.morceaux), pret = Promise.resolve(e.texte);
          if (e.texte.length > PETIT) pret = Promise.all([F.shaTexte(e.texte), F.serrer(e.texte)]).then(function (y) { var nom = y[0] + '.m'; e.morceaux[nom] = y[1]; fichiers.push(nom); return '@' + nom; });
          return pret.then(function (texte) { return ecrireLa(k, base, h, texte, fichiers, false, e.morceaux, 4); }).then(function (r) { return fini(r, h); });
        });
      });
    });
  }
  function envoyer(suivi, tout) {
    return U.verser().then(function () { return Promise.all([table('sales'), table('conflits'), lit('divers', 'lent'), lit('divers', 'laisses')]); }).then(function (x) {
      // Laissés ici faute de place : réessayés une fois par jour, ou dès que 50 Mo se libèrent.
      var y = x[3] || {}, garde = {}, laisses = y.cles && U.ms() - y.t < JOUR && place > y.place - 50 * 1048576 ? y : { t: U.ms(), place: place, cles: {} };
      var passe = tout || U.ms() - (x[2] || 0) > LENT;
      var l = Object.keys(x[0]).filter(function (k) { return !x[1][k] && !laisses.cles[k] && (passe || !lent(k)); }), n = 0;
      suivi.debut('envoyer', l.map(function (k) { return { cle: k }; }));
      return parRang(l, function (k) { return k; }, function (k) { return envoyerUne(k, x[0][k]).then(function () { suivi.un(++n, l.length, k); }, function (e) { if (e.genre !== 'place') throw e; laisses.cles[k] = 1; laisses.place = place; suivi.un(++n, l.length); }); }, function (k, e) {
        console.warn('[TM] synchro : non envoyé', k, e); S.rates.push({ k: k, sens: 'envoyer', message: message(e) }); suivi.un(++n, l.length);
      }).then(function () {
        Object.keys(laisses.cles).forEach(function (k) { if (x[0][k]) garde[k] = 1; }); laisses.cles = garde;
        return Promise.all([met('divers', 'laisses', laisses), passe ? met('divers', 'lent', U.ms()) : null]);
      });
    });
  }
  // Tout ce qui est gardé ici et pas encore connu du compte (tout = vrai : tout est recomparé).
  function clesIci() {
    var cles = [];
    return enSerie(Object.keys(U.BASES), function (b) { return enSerie(Object.keys(U.BASES[b]), function (m) { return idb({ base: b, magasin: m }, 'readonly', function (o) { return o.getAllKeys(); }).then(function (l) { l.forEach(function (c) { cles.push(U.cleIdb(b, m, c)); }); }); }); }).then(function () {
      for (var i = 0; i < localStorage.length; i++) if (U.reglageSuivi(localStorage.key(i))) cles.push('l|' + localStorage.key(i));
      return cles;
    });
  }
  function recenser(tout) {
    return Promise.all([table('etat'), clesIci()]).then(function (x) {
      var t = U.ms(), l = x[1].filter(function (k) { return tout || !x[0][k] || x[0][k].sup; });
      return U.tx('sales', 'readwrite', function (o) { var q = o.count(); l.forEach(function (k) { var d = o.get(k); d.onsuccess = function () { if (!d.result) B.put.call(o, { n: 'c' + t, t: t, del: false }, k); }; }); return q; });
    });
  }
  // Ce que contient ce navigateur : { series, cartes, images, autres }.
  function inventaire() {
    var n = { series: 0, cartes: 0, images: 0, autres: 0 };
    return enSerie(Object.keys(U.BASES), function (b) { return enSerie(Object.keys(U.BASES[b]), function (m) { return idb({ base: b, magasin: m }, 'readonly', function (o) { return o.count(); }).then(function (c) { n[genre(U.cleIdb(b, m, ''))] += c; }); }); }).then(function () { return n; });
  }
  // Poids de ce navigateur une fois envoyé, à peu près : { essentiel, reste } en octets. Une image présente à plusieurs endroits compte une fois.
  function peser() {
    var n = { essentiel: 0, reste: 0 }, vus = {};
    function poids(v) {
      if (typeof v === 'string') {
        if (!/^data:/.test(v)) return v.length < 6000 ? v.length : v.length / 4;   // les longs textes partent compressés
        var s = v.length + v.slice(-120) + v.substr(v.length >> 1, 60); if (vus[s]) return 0; vus[s] = 1; return v.length * 0.75;
      }
      if (v instanceof Blob) return v.size;
      if (!v || typeof v !== 'object') return 8;
      if (typeof v.byteLength === 'number') return v.byteLength;
      return Object.keys(v).reduce(function (t, k) { return t + poids(v[k]); }, 0);
    }
    return clesIci().then(function (l) {
      l.sort(function (a, b) { return rang(a) - rang(b); });
      return enSerie(l, function (k) { return lireIci(U.lireCle(k)).then(function (v) { n[rang(k) === 4 ? 'reste' : 'essentiel'] += poids(v); }); });
    }).then(function () {
      n.leger = n.essentiel * 0.8 > PLACE * PART;   // même sans perte, les originaux ne rentreraient pas : toutes les illustrations partent allégées
      return met('divers', 'leger', n.leger ? 1 : 0).then(function () { return n; });
    });
  }
  // Ce que contient le compte (null = installation absente → erreur).
  function inventaireCompte() {
    function compter(motif) { return Promise.resolve(client.from(TABLE).select('cle', { count: 'exact', head: true }).eq('supprime', false).like('cle', motif)).then(function (r) { verifier(r); return r.count || 0; }); }
    return lignesDepuis(9e15).then(function () { return Promise.all([compter('i|tm\\_mes\\_cartes|series|%'), compter('i|tm\\_mes\\_cartes|cartes|%'), compter('i|tm\\_mes\\_cartes|images|%'), compter('%')]); })
      .then(function (l) { return { series: l[0], cartes: l[1], images: l[2], total: l[3] }; });
  }
  function menage() {
    return lit('divers', 'menage').then(function (t) {
      if (place !== null && U.ms() - (t || 0) < JOUR) return;
      return rpc('tm_place').then(function (o) { place = Number(o) || 0; if (U.ms() - (t || 0) < JOUR) return; return rpc('tm_menage').then(function (r) {
        return effacerFichiers(r.effacer).then(function () {
          // Un fichier manque dans le compte : l'élément d'ici est renvoyé en entier.
          return enSerie(r.absents, function (k) { return Promise.all([lit('etat', k), lireIci(U.lireCle(k))]).then(function (x) { if (!x[0] || x[1] === undefined) return; return Promise.all([met('etat', k, { v: x[0].v, h: '', sup: false }), met('sales', k, { n: 'm' + U.ms(), t: U.ms(), del: false })]); }); });
        }).then(function () { return met('divers', 'menage', U.ms()); });
      }); });
    });
  }

  // ---------- Un tour ----------
  function afficher(o) { Object.assign(S, o); try { document.dispatchEvent(new CustomEvent('tm-synchro-etat', { detail: S })); } catch (e) { console.warn('[TM]', e); } }
  function verrou(fn) { return navigator.locks ? navigator.locks.request('tm-synchro', fn) : fn(); }
  var canal = window.BroadcastChannel ? new window.BroadcastChannel('tm-synchro') : null;
  function annoncer(cles, ailleurs) {
    if (!cles.length) return;
    if (!ailleurs && canal) canal.postMessage(cles);
    document.dispatchEvent(new CustomEvent('tm-synchro-recu', { detail: cles }));
    if (cles.some(function (k) { return rang(k) <= 2; }) && C()) C().relire();
  }
  if (canal) canal.onmessage = function (e) {
    var ici = C() && C().courante();
    e.data.forEach(function (k) { if (rang(k) === 2 && U.lireCle(k).cle === ici) C().recharger(ici); });
    annoncer(e.data, true);
  };
  var RIEN = { debut: function () {}, un: function () {} }, _tour = null, _minuterie = null, _depuis = 0, _echecs = 0;
  // o : { tout : sans attendre les éléments lents, suivi : { debut(sens, liste), un(fait, total, cle) } }
  function tour(o) {
    o = o || {};
    if (!client || U.lie() !== uid) return Promise.resolve();
    if (_tour) return _tour.then(function () { return o.tout || o.suivi ? tour(o) : null; }, function () { return o.tout || o.suivi ? tour(o) : null; });
    clearTimeout(_minuterie); _minuterie = null; _depuis = 0;
    if (navigator.onLine === false) { afficher({ etat: 'horsligne' }); return Promise.resolve(); }
    afficher({ etat: 'encours', message: '' });
    var suivi = o.suivi || RIEN;
    _tour = verrou(function () {
      S.rates = []; recus = [];
      return recevoir(suivi).then(menage).then(function () { return lit('divers', 'aRecenser'); }).then(function (r) { return r ? recenser(r === 'tout').then(function () { return ote('divers', 'aRecenser'); }) : null; }).then(function () { return envoyer(suivi, o.tout); });
    }).then(function () { _echecs = 0; return bilan(); }, function (e) {
      _echecs++; console.warn('[TM] synchro', e);
      return bilan(e);
    }).then(function (e) { _tour = null; annoncer(recus.slice()); if (e && o.suivi) throw e; }, function (e) { _tour = null; throw e; });
    return _tour;
  }
  function bilan(e) {
    return Promise.all([table('sales'), table('conflits'), lit('divers', 'laisses')]).then(function (x) {
      var laisses = x[2] && x[2].cles || {}, nc = Object.keys(x[1]).length, reste = Object.keys(x[0]).filter(function (k) { return !lent(k) && !x[1][k] && !laisses[k]; }).length;
      var o = { reste: reste, conflits: nc, laisses: Object.keys(laisses).length, place: place, message: '' };
      if (e) { o.etat = e.genre === 'reseau' ? (navigator.onLine === false || /connexion/.test(message(e)) ? 'horsligne' : 'erreur') : e.genre === 'session' ? 'session' : e.genre === 'plein' ? 'plein' : 'erreur'; o.message = message(e); }
      else { o.etat = nc ? 'conflits' : S.rates.length ? 'erreur' : 'ok'; o.quand = U.ms(); if (!nc && S.rates.length) o.message = S.rates.length + (S.rates.length > 1 ? ' éléments n’ont pas pu être synchronisés.' : ' élément n’a pas pu être synchronisé.'); }
      afficher(o);
      if (e || reste) prevoir(Math.min(LENT, 30000 * Math.pow(2, Math.max(0, _echecs - 1))));
      return e;
    });
  }
  function prevoir(ms) { if (_minuterie) clearTimeout(_minuterie); _minuterie = setTimeout(function () { _minuterie = null; tour(); }, ms); }
  // Un changement vient d'être noté : envoi après 10 s de calme, une minute au plus tard.
  function change(k) {
    if (!client) return;
    if (!lent(k) && S.etat === 'ok') afficher({ etat: 'attente' });
    if (lent(k)) return;
    var t = U.ms(); _depuis = _depuis || t; prevoir(Math.max(0, Math.min(CALME, _depuis + PATIENCE - t)));
  }

  // ---------- Conflits de cartes ----------
  function conflits() {
    return table('conflits').then(function (t) {
      return Promise.all(Object.keys(t).map(function (k) {
        var p = U.lireCle(k), r = t[k].ligne;
        return Promise.all([lireIci(p), r.supprime ? null : contenu(r, p).catch(function () { return null; }), lit('sales', k)]).then(function (x) { return { k: k, ici: x[0] || null, autre: x[1], supprimee: !!r.supprime, quandAutre: Date.parse(r.modifie), quandIci: x[0] ? x[0].modifie : x[2] && x[2].t }; });
      }));
    });
  }
  // choix : 'ici' (cet ordinateur), 'autre' (l'autre ordinateur), 'deux' (la version d'ici devient une copie à part).
  function resoudre(k, choix) {
    var p = U.lireCle(k);
    return verrou(function () {
      return Promise.all([lit('conflits', k), ligne(k), choix === 'ici' || !ouverte(p) ? null : C().enregistrer()]).then(function (x) {
        if (!x[0]) return;
        var r = x[1] || x[0].ligne;
        if (choix === 'ici') return noterEtat(k, r).then(function () { return Promise.all([ote('conflits', k), met('sales', k, { n: 'x' + U.ms(), t: U.ms(), del: false })]); }).then(function () {
          return lireIci(p).then(function (v) { if (v === undefined) return met('sales', k, { n: 'y' + U.ms(), t: U.ms(), del: true }); });
        });
        return lireIci(p).then(function (v) {
          if (v === undefined) return;
          return secourir(k, v).then(function () { return choix === 'deux' ? C().copier(v) : null; });
        }).then(function () { return ote('sales', k); }).then(function () { recus = []; return poser(r, p, true); }).then(function () { return ote('conflits', k); }).then(function () { annoncer(recus.slice()); });
      });
    }).then(function () { return tour(); });
  }

  // ---------- Démarrer, relier, arrêter ----------
  function demarrer(c, id) {
    client = c; uid = id;
    return lit('divers', 'appareil').then(function (a) { appareil = a || Math.random().toString(36).slice(2, 10); if (!a) return met('divers', 'appareil', appareil); });
  }
  // Ce navigateur est relié à ce compte. Un autre compte que la dernière fois : tout est recomparé, rien n'est effacé.
  function relier() {
    return lit('divers', 'compte').then(function (avant) {
      if (avant === uid) return;
      return Promise.all(['etat', 'sales', 'conflits'].map(function (m) { return U.tx(m, 'readwrite', function (o) { return B.clear.call(o); }); })).then(function () { return Promise.all([ote('divers', 'curseur'), ote('divers', 'rates'), ote('divers', 'menage'), met('divers', 'compte', uid)]); });
    }).then(function () { B.setItem.call(localStorage, U.LIE, uid); });
  }
  // Première fois : relier ce navigateur, recevoir, puis (envoi) envoyer tout ce que le compte ne connaît pas. Coupé en route : reprend tout seul.
  function premier(suivi, envoi) {
    return (envoi ? met('divers', 'aRecenser', 'neuf') : Promise.resolve()).then(relier).then(function () { return tour({ tout: true, suivi: suivi }); });
  }
  // « Tout revérifier » : ce qui manque ici sans avoir été supprimé exprès est retéléchargé, et chaque élément d'ici est recomparé au compte.
  function reverifier(suivi) {
    return U.verser().then(function () { return Promise.all([table('etat'), table('sales'), clesIci()]); }).then(function (x) {
      var la = {}; x[2].forEach(function (k) { la[k] = 1; });
      var perdus = Object.keys(x[0]).filter(function (k) { return !x[0][k].sup && !la[k] && !x[1][k]; });
      return enSerie(perdus, function (k) { return ote('etat', k); }).then(function () { return perdus.length ? ote('divers', 'curseur') : null; });
    }).then(function () { return Promise.all([met('divers', 'aRecenser', 'tout'), ote('divers', 'laisses')]); }).then(function () { return tour({ tout: true, suivi: suivi }); });
  }
  function arreter() { client = null; uid = null; place = null; clearTimeout(_minuterie); _minuterie = null; afficher({ etat: 'arret', reste: 0, conflits: 0, message: '' }); }

  U.ecouter(change);
  window.addEventListener('online', function () { tour(); });
  window.addEventListener('offline', function () { if (client && U.lie() === uid) afficher({ etat: 'horsligne' }); });
  document.addEventListener('visibilitychange', function () {
    if (!client) return;
    if (document.visibilityState === 'visible') tour(); else tour({ tout: true });
  });
  setInterval(function () { if (client && document.visibilityState === 'visible' && !_minuterie) tour(); }, VEILLE);

  window.TMSynchro = { demarrer: demarrer, arreter: arreter, tour: tour, premier: premier, reverifier: reverifier, relie: function () { return !!uid && U.lie() === uid; }, inventaire: inventaire, peser: peser, inventaireCompte: inventaireCompte, conflits: conflits, resoudre: resoudre,
    etat: function () { return S; }, genre: genre, PLACE: PLACE, place: function () { return rpc('tm_place').then(function (o) { return (place = Number(o) || 0); }); } };
})();
