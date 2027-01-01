// Points 106 à 112 (habillage 6, 19 décembre) : cartes de série créées EN ARRIÈRE-PLAN, sans confirmation (point 110).
//   - « Générer une carte aléatoire » (bande de la série, point 111) : une carte qui comble ce qui manque à la série ;
//   - « Carte complète » et « Créer toutes les cartes manquantes » (analyse de la série, points 106 et 107) ;
//   - générateur de série (point 109) : « crée-moi 30 cartes » aux proportions des cartes officielles (badges, nombre de
//     badges, prérequis, PV, coût, couleur), thème facultatif ; bouton ORANGE avec le prix, illustrations TOUJOURS comprises
//     (point 112).
// Le planificateur (TMSerie.planifier, js/analyse-serie.js) choisit pour chaque carte ce qui manque le plus ; Claude invente la
// carte avec ces contraintes (TMGenerator.genererFiche), OpenAI dessine l'illustration (modèle de la carte, style « charte
// officielle »). La carte est rangée « à ouvrir » à la fin de la bande (dernier numéro + 1), puis ouverte toute seule quand
// l'éditeur est libre (js/series.js). Elle garde la liste de ce qui ne doit pas bouger (champ « protege » de Mes cartes) :
// bandeau « À ne pas toucher » au-dessus des Calques et alerte forte, non bloquante, si on le change (point 108).
// Points 378 et 379 (24 décembre) : l'alerte ne vient que si le changement ÉLOIGNE la série des cartes officielles (TMSerie.aggrave), pour les cartes
// créées par l'analyse (générées ou préparées, champ « protege »), jamais pour les autres. Case « Afficher les messages d'alerte » du bandeau,
// carte par carte : champ facultatif « sansAlerte » de la fiche de Mes cartes.
// Personnes réelles : nom et effets possibles, illustration jamais ressemblante ; personnage protégé seulement en parodie (charte, point 749).
// Fichier fermé : n'expose que TMSerieGen.
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function C() { return window.TMCartes; }
  function majus(s) { return String(s || '').toUpperCase(); }
  var PARALLELE = 3, MAX_N = 60;
  var BADGE_FR = { building: 'Construction', space: 'Espace', science: 'Science', power: 'Énergie', earth: 'Terre', jovian: 'Jovien', venus: 'Vénus',
    plant: 'Plante', microbe: 'Microbe', animal: 'Animal', city: 'Cité', event: 'Événement', wild: 'Joker', moon: 'Lune', mars: 'Mars' };
  var COUL_FR = { vert: 'verte', bleu: 'bleue', rouge: 'rouge' };

  // ---------- File d'attente ----------
  var F = { jobs: [], enCours: 0, total: 0, faites: 0, erreurs: [], code: '', abort: null, sauve: Promise.resolve(), sansImage: false };
  function etat() {
    var reste = F.jobs.length + F.enCours;
    return { total: reste ? F.total : 0, enCours: F.enCours + F.jobs.length, code: F.code,
      texte: reste ? 'Génération : ' + F.faites + ' / ' + F.total + ' carte' + (F.total > 1 ? 's' : '') + '…' : '' };
  }
  TMCost.CALCULS.carteGeneree = function () { return TMCost.moyenne('generateur') + TMCost.CALCULS.image(); };
  function prixHtml(n) { return window.TMCost ? TMCost.indice('autre', n || 1, ['carteGeneree']) : ''; }
  function maj() { if (window.TMSeries && TMSeries.majBande) TMSeries.majBande(); }
  function toast2(t) { if (typeof toast === 'function') toast(t); else if (window.TMErgo && TMErgo.toast) TMErgo.toast(t); }

  function clesOk() {
    var sh = window.TMImport && TMImport.shared;
    if (!sh || !lsGet(sh.lsKey)) { TMDialogue.alerte('Ajoute d’abord ta clé API Anthropic (⚙️ Paramètres → Clés API) : c’est Claude qui invente les cartes.'); return false; }
    return true;
  }
  function ficheDe(code) {
    return C().series().then(function (l) { return C().ficheDeCode(l, code) || { code: code, nom: code }; });
  }
  // Contraintes données à Claude pour une carte planifiée.
  function contraintes(spec, fiche, theme) {
    var b = spec.badges || [], o = { type: spec.type || '', theme: theme || fiche.theme || '', besoins: [] };
    if (!b.length) { o.tag1 = 'none'; o.tag2 = 'none'; }
    else if (b.length === 1) { o.tag1 = b[0]; o.tag2 = 'none'; }
    else if (b.length === 2) { o.tag1 = b[0]; o.tag2 = b[1]; }
    else o.besoins.push('Badges imposés, exactement : ' + b.map(function (t) { return BADGE_FR[t] + ' (' + t + ')'; }).join(', ') + ', et aucun autre');
    var horsProjet = spec.type === 'prelude' || spec.type === 'corporation';
    if (typeof spec.coutMin === 'number' && typeof spec.coutMax === 'number') o.besoins.push('Coût affiché imposé : entre ' + spec.coutMin + ' et ' + spec.coutMax + ' M€ : ajuste la puissance des effets pour que le barème donne ce coût');
    else if (!horsProjet && typeof spec.cout === 'number') o.besoins.push('Coût affiché visé : ' + spec.cout + ' M€ (entre ' + Math.max(0, spec.cout - 3) + ' et ' + (spec.cout + 3) + ' M€) : ajuste la puissance des effets pour que le barème donne ce coût');
    if (!horsProjet) o.besoins.push(spec.req ? 'Prérequis OBLIGATOIRE, de type « ' + spec.reqNom + ' »' : 'Pas de prérequis');
    if (!horsProjet) o.besoins.push(spec.pv ? 'La carte donne des ' + (spec.pvNom || 'PV') : 'La carte ne donne pas de PV');
    // Point 354 : carte type du plan d'action : UN seul type d'effet, celui qui manque à la série.
    if (spec.effet) o.besoins.push('Effet principal IMPOSÉ : ' + spec.effet + '. C’est le seul type d’effet de la carte (carte simple : pas d’autre famille d’effet en plus, à part les PV s’ils sont demandés)');
    else if (spec.prod) o.besoins.push('La carte augmente au moins une production');
    if (spec.libre) o.besoins.push('Réglages choisis par l’utilisateur dans la fenêtre « Générer une carte aléatoire » : ils sont prioritaires.');
    o.besoins.push('Cette carte est créée pour équilibrer la série « ' + (fiche.nom || fiche.code) + ' » : la couleur, les badges, le coût, le prérequis et les PV ci-dessus sont imposés. Tout le reste (thème, titre, effets précis, texte d’ambiance, illustration) est libre et doit être original et varié.');
    return o;
  }
  function ajouter(fiche, specs, theme) {
    if (!specs || !specs.length) return;
    if (F.code && majus(F.code) !== majus(fiche.code) && (F.jobs.length || F.enCours)) { TMDialogue.alerte('Une génération est déjà en cours pour la série ' + F.code + ' : attends qu’elle finisse (ou « Arrêter »).'); return; }
    if (!F.jobs.length && !F.enCours) { F.total = 0; F.faites = 0; F.erreurs = []; F.abort = new AbortController(); }
    F.code = fiche.code;
    specs.slice(0, MAX_N).forEach(function (s) { F.jobs.push({ fiche: fiche, spec: s, theme: theme || '' }); F.total++; });
    F.sansImage = !(window.TMAssist && TMAssist.hasImageKey && TMAssist.hasImageKey());
    if (F.sansImage) toast2('Pas de clé OpenAI : les cartes seront créées sans illustration (ajoute la clé dans ⚙️ Paramètres → Clés API).');
    toast2(specs.length + ' carte' + (specs.length > 1 ? 's' : '') + ' en cours de création pour la série ' + fiche.code + ', en arrière-plan : tu peux continuer à travailler.');
    pomper(); maj();
  }
  function pomper() {
    while (F.enCours < PARALLELE && F.jobs.length) lancer(F.jobs.shift());
    if (!F.enCours && !F.jobs.length) fin();
  }
  function fin() {
    if (!F.total) return;
    var ok = F.faites - F.erreurs.length;
    if (F.erreurs.length) TMDialogue.alerte(ok + ' carte' + (ok > 1 ? 's' : '') + ' créée' + (ok > 1 ? 's' : '') + ', ' + F.erreurs.length + ' en échec :\n• ' + F.erreurs.slice(0, 6).join('\n• '));
    else toast2(ok + ' carte' + (ok > 1 ? 's' : '') + ' créée' + (ok > 1 ? 's' : '') + ' dans la série ' + F.code + ' : elles s’ouvrent toutes seules dans la bande.');
    F.total = 0; F.faites = 0; F.erreurs = [];
    maj();
  }
  function lancer(job) {
    F.enCours++;
    var signal = F.abort ? F.abort.signal : undefined, item = null;
    window.TMGenerator.genererFiche(contraintes(job.spec, job.fiche, job.theme), signal).then(function (r) {
      item = r.item;
      return F.sansImage ? null : dessiner(item, signal).catch(function (e) { if (e && e.name === 'AbortError') throw e; console.warn('[TM] illustration', e); return null; });
    }).then(function (image) {
      return ranger(job, item, image);
    }).catch(function (e) {
      if (e && e.name === 'AbortError') return;
      F.erreurs.push((e && e.message) || String(e));
    }).then(function () { F.enCours--; F.faites++; maj(); pomper(); });
  }
  // Illustration OpenAI : idée de Claude (artPrompt), style « charte officielle », cadrage du modèle de la carte.
  function dessiner(item, signal) {
    var A = window.TMAssist && TMAssist.img; if (!A || !item || !item.fiche) return Promise.resolve(null);
    if (signal && signal.aborted) return Promise.reject(Object.assign(new Error('arrêt'), { name: 'AbortError' }));
    var key = lsGet('tm_openai_key');   // même clé que l'onglet Écriture (js/aide-ecriture.js, LS_OAI)
    if (!key) return Promise.resolve(null);
    var tpl = window.TMImport && TMImport.templateKey ? TMImport.templateKey(item.fiche) : '';
    var style = A.STYLES && A.STYLES[0] ? A.styleText(A.STYLES[0][2]) : '';
    var idee = item.fiche.artPrompt || ((item.fiche.title && item.fiche.title.fr) || 'science-fiction scene on Mars');
    var prompt = idee + '. Art style: ' + style + '. ' + (A.artRules ? A.artRules(tpl, true) : A.ART_RULES) +
      ' Never draw the face or the likeness of a real person. A well-known fictional character may only appear as an obvious parody redrawn in our own style, in a funny offbeat situation, never as an exact copy.';
    return A.drawOne(key, prompt, A.artSize ? A.artSize(tpl) : undefined);
  }
  // Rangée à la fin de la bande (dernier numéro + 1), « à ouvrir ». Les enregistrements passent un par un (numéros uniques).
  function ranger(job, item, image) {
    var fiche = job.fiche, spec = job.spec;
    F.sauve = F.sauve.then(function () {
      return C().dernierNumero(fiche.code, fiche.id).then(function (m) {
        var num = m + 1, titre = (item.fiche.title && (item.fiche.title.short || item.fiche.title.fr)) || 'Carte générée';
        if (window.TMNum && TMNum.auMoins) TMNum.auMoins(fiche.code, num);
        return C().ajouterAttente({ attente: true, contenu: { genre: 'genere', item: item, image: image || null, brouillon: !!image }, serie: fiche.code, serieId: fiche.id || undefined, num: num,
          titre: titre, genere: true, protege: { badges: (spec.badges || []).slice(), cout: spec.cout, pv: !!spec.pv, req: spec.req || '', couleur: spec.couleur, prod: !!spec.prod, plan: true } });
      }).then(function () {
        if (F.ouvrirApres && (F.ouvrirApres === fiche.id || F.ouvrirApres === fiche.code)) { F.ouvrirApres = null; if (window.TMSeries && TMSeries.ouvrirBande) TMSeries.ouvrirBande(fiche); }
      });
    }).catch(function (e) { F.erreurs.push((e && e.message) || String(e)); });
    return F.sauve;
  }
  function arreter() {
    if (F.abort) F.abort.abort();
    var n = F.jobs.length; F.jobs = []; F.total -= n;
    toast2('Génération arrêtée' + (F.enCours ? ' (les cartes déjà commencées s’arrêtent aussi)' : '') + '.');
    maj();
  }

  // ---------- Entrées ----------
  function idsSerie(code) { return window.TMSeries ? TMSeries.cartesDeLaSerie(code) : Promise.resolve([]); }
  // Point 111 : une carte qui comble ce qui manque à la série.
  // Point 125 (habillage 8) : réglages facultatifs de la fenêtre (type, badges imposés, fourchette de coût, thème).
  function evalSerie(fiche) {
    return idsSerie(fiche.code).then(function (l) {
      return TMSerie.evaluerIds(l.filter(function (c) { return !c.attente; }).map(function (c) { return c.id; })).then(function (ev) {
        // Les cartes encore « à ouvrir » générées comptent avec leur plan (sinon la carte suivante viserait le même manque).
        l.filter(function (c) { return c.attente && c.protege; }).forEach(function (c) { ev.push(depuisPlan(c.protege)); });
        F.jobs.concat([]).forEach(function (j) { if (majus(j.fiche.code) === majus(fiche.code)) ev.push(depuisPlan(j.spec)); });
        return ev;
      });
    });
  }
  function genererUne(fiche, reglages) {
    if (!fiche || !clesOk()) return;
    var R0 = reglages || {};
    return evalSerie(fiche).then(function (ev) {
      var force = {};
      if (R0.couleur) force.couleur = R0.couleur;
      if (R0.badges && R0.badges.length) force.badges = R0.badges.slice();
      if (typeof R0.coutMin === 'number' && typeof R0.coutMax === 'number') force.cout = Math.round((R0.coutMin + R0.coutMax) / 2);
      var spec = TMSerie.planifier(ev, 1, force)[0];
      if (!spec) return;
      if (typeof R0.coutMin === 'number' && typeof R0.coutMax === 'number') { spec.coutMin = R0.coutMin; spec.coutMax = R0.coutMax; }
      if (R0.type === 'prelude' || R0.type === 'corporation') { spec.type = R0.type; spec.couleur = ''; spec.cout = null; spec.req = ''; spec.reqNom = ''; spec.pv = false; spec.badges = (R0.badges || []).slice(); }
      if (reglages) spec.libre = true;
      ajouter(fiche, [spec], R0.theme || '');
    }).catch(function (e) { TMDialogue.alerte('Génération impossible : ' + ((e && e.message) || e)); });
  }
  // Point 125 : le bouton de la bande ouvre cette fenêtre ; le bouton orange (avec son prix) est DANS la fenêtre.
  // Point 142 (habillage 9, audit E11, E20, E21, E30) : « Générer une ou des cartes… » : on choisit le NOMBRE de cartes
  // (1 = une seule carte, réglable : type, badges, coût ; plus = les cartes suivent ensemble les proportions des cartes
  // officielles, comme l'ancien « Générateur de cartes de la série », que cette fenêtre remplace). Même présentation que
  // « Générer une carte » de l'accueil : champs en colonne, pleine largeur.
  var TYPES_GEN = [['', 'Automatique'], ['vert', 'Verte'], ['bleu', 'Bleue'], ['rouge', 'Événement'], ['prelude', 'Prélude'], ['corporation', 'Corporation']];
  function fenetreUne(fiche, opts) {
    if (!fiche) { TMDialogue.alerte('Ouvre d’abord une carte de la série.'); return; }
    opts = opts || {};
    var o = document.createElement('div'); o.className = 'overlay tm-dialogue';
    var badges = Object.keys(BADGE_FR).filter(function (t) { return t !== 'event' && t !== 'wild'; });
    var mic = (window.SpeechRecognition || window.webkitSpeechRecognition) ? '<button class="as-mic" type="button" id="sgu-mic" title="Dicter le thème : clic pour parler, reclic pour arrêter">🎤</button>' : '';
    o.innerHTML = '<div class="modal sg-une" style="width:min(640px,94vw)"><h3>Générer une ou des cartes</h3>' +
      '<p class="lot-aide">Cartes complètes (illustrations comprises), créées en arrière-plan à la fin de la bande de la série « ' + esc(fiche.nom || fiche.code) + ' ». Tout est facultatif : ce que tu laisses sur « Automatique » comble ce qui manque à la série.</p>' +
      '<label class="gen-lab sg-l" for="sgu-n">Nombre de cartes</label><input type="number" id="sgu-n" class="sg-n" min="1" max="' + MAX_N + '" value="' + Math.max(1, Math.min(MAX_N, opts.n || 1)) + '">' +
      '<div class="sg-une-seule">' +
      '<div class="gen-lab sg-l">Type de carte</div><div class="sg-choix" id="sgu-type">' + TYPES_GEN.map(function (t, i) { return '<button type="button" class="btn btn-g' + (i ? '' : ' on') + '" data-v="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="gen-lab sg-l">Badges imposés (2 au plus) <span class="sg-propose" id="sgu-propose"></span></div><div class="sg-choix" id="sgu-badges">' + badges.map(function (t) { return '<button type="button" class="btn btn-g sg-badge" data-v="' + t + '" title="' + esc(BADGE_FR[t]) + '"><img src="tags/' + t + '.png" alt=""> ' + esc(BADGE_FR[t]) + '</button>'; }).join('') + '</div>' +
      '<div class="gen-lab sg-l">Coût</div><div class="sg-choix"><button type="button" class="btn btn-g on" id="sgu-cout-auto">Automatique</button><button type="button" class="btn btn-g" id="sgu-cout-four">Fourchette</button>' +
      '<span id="sgu-four" style="display:none"> de <input type="number" id="sgu-min" min="0" max="60" value="10" style="width:64px"> à <input type="number" id="sgu-max" min="0" max="60" value="20" style="width:64px"> M€</span></div>' +
      '</div>' +
      '<p class="lot-aide sg-plusieurs" style="display:none">Plusieurs cartes : ensemble, elles suivent les proportions des cartes officielles (couleurs, badges, nombre de badges, prérequis, PV, coût). Tu les retouches ensuite une par une.</p>' +
      '<label class="gen-lab sg-l" for="sgu-theme">Thème (facultatif)</label><div class="gen-theme-row"><textarea id="sgu-theme" rows="3" placeholder="Ex. : une carte d’animaux marins ; un effet lié aux Océans"></textarea>' + mic + '</div>' +
      '<p class="lot-aide sg-reels" style="display:none">Personnes réelles : leur nom et des effets inspirés de leur rôle sont possibles ; l’illustration ne reproduit jamais un visage. Jamais de personnage de film, de BD ou de jeu protégé.</p>' +
      '<div class="mact"><button type="button" class="btn btn-g" id="sgu-fermer">Fermer</button><button type="button" class="btn tm-paye" id="sgu-go"></button></div></div>';
    document.body.appendChild(o);
    function fermer() { o.remove(); }
    o.querySelector('#sgu-fermer').onclick = fermer;
    o.addEventListener('click', function (e) { if (e.target === o) fermer(); });
    var type = '', choisis = [], four = false, champN = o.querySelector('#sgu-n');
    function nombre() { return Math.max(1, Math.min(MAX_N, parseInt(champN.value, 10) || 1)); }
    function majN() {
      var n = nombre(), un = n === 1;
      o.querySelector('.sg-une-seule').style.display = un ? '' : 'none';
      o.querySelector('.sg-plusieurs').style.display = un ? 'none' : '';
      o.querySelector('.sg-reels').style.display = un ? 'none' : '';
      o.querySelector('#sgu-go').innerHTML = (un ? 'Générer la carte' : 'Générer ' + n + ' cartes') + prixHtml(n);
    }
    champN.oninput = majN; majN();
    var micB = o.querySelector('#sgu-mic');
    if (micB && window.TMAssist && TMAssist.dicter) micB.onclick = function () { TMAssist.dicter(micB, function (t) { var ta = o.querySelector('#sgu-theme'); ta.value = (ta.value ? ta.value + ' ' : '') + t; }); };
    else if (micB) micB.remove();
    o.querySelectorAll('#sgu-type button').forEach(function (b) { b.onclick = function () { type = b.getAttribute('data-v'); o.querySelectorAll('#sgu-type button').forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
    o.querySelectorAll('#sgu-badges button').forEach(function (b) {
      b.onclick = function () {
        var v = b.getAttribute('data-v'), i = choisis.indexOf(v);
        if (i >= 0) choisis.splice(i, 1); else { choisis.push(v); if (choisis.length > 2) choisis.shift(); }
        o.querySelectorAll('#sgu-badges button').forEach(function (x) { x.classList.toggle('on', choisis.indexOf(x.getAttribute('data-v')) >= 0); });
      };
    });
    o.querySelector('#sgu-cout-auto').onclick = function () { four = false; this.classList.add('on'); o.querySelector('#sgu-cout-four').classList.remove('on'); o.querySelector('#sgu-four').style.display = 'none'; };
    o.querySelector('#sgu-cout-four').onclick = function () { four = true; this.classList.add('on'); o.querySelector('#sgu-cout-auto').classList.remove('on'); o.querySelector('#sgu-four').style.display = ''; };
    if (fiche.theme) o.querySelector('#sgu-theme').value = fiche.theme;
    // Badges les moins présents de la série (au regard des cartes officielles) : proposés, entourés.
    evalSerie(fiche).then(function (ev) {
      var sp = TMSerie.planifier(ev, 1)[0], pr = sp ? (sp.badges || []).filter(function (t) { return BADGE_FR[t] && t !== 'event'; }) : [];
      if (!pr.length || !document.body.contains(o)) return;
      o.querySelector('#sgu-propose').textContent = '· proposés (les moins présents dans la série) : ' + pr.map(function (t) { return BADGE_FR[t]; }).join(', ');
      o.querySelectorAll('#sgu-badges button').forEach(function (x) { x.classList.toggle('propose', pr.indexOf(x.getAttribute('data-v')) >= 0); });
    }).catch(function (e) { console.warn('[TM]', e); });
    o.querySelector('#sgu-go').onclick = function () {
      var n = nombre(), theme = o.querySelector('#sgu-theme').value.trim();
      if (n > 1) {
        if (!clesOk()) return;
        fermer();
        // Série qui a déjà des cartes : sa bande s'ouvre tout de suite ; série vide : elle s'ouvre à la première carte créée.
        idsSerie(fiche.code).then(function (l) {
          if (l.length && window.TMSeries && TMSeries.ouvrirBande && fiche.id) TMSeries.ouvrirBande(fiche);
          else F.ouvrirApres = fiche.id || fiche.code;
        });
        genererSerie(fiche, n, theme);
        return;
      }
      var R0 = { theme: theme, badges: choisis.slice() };
      if (type === 'prelude' || type === 'corporation') R0.type = type; else if (type) R0.couleur = type;
      if (four) {
        var a = parseInt(o.querySelector('#sgu-min').value, 10), b = parseInt(o.querySelector('#sgu-max').value, 10);
        if (isNaN(a) || isNaN(b)) { TMDialogue.alerte('Indique les deux bornes du coût.'); return; }
        R0.coutMin = Math.max(0, Math.min(a, b)); R0.coutMax = Math.max(a, b);
      }
      fermer();
      genererUne(fiche, R0);
    };
  }
  function depuisPlan(p) { return { kind: { vert: 'automated', bleu: 'active', rouge: 'event' }[p.couleur] || 'automated', tags: (p.badges || []).slice(), cout: p.cout, req: p.req ? 'parametre' : '', pvK: p.pv ? '1' : '', f: { production: !!p.prod } }; }
  // Points 106 et 107 : cartes demandées par l'analyse (déjà planifiées).
  function creer(code, specs) {
    if (!clesOk()) return;
    return ficheDe(code).then(function (fiche) { ajouter(fiche, specs); });
  }
  // Point 109 : N cartes pour la série (en plus de celles qui existent), aux proportions officielles.
  function genererSerie(fiche, n, theme) {
    if (!fiche || !(n >= 1) || !clesOk()) return Promise.resolve();
    n = Math.min(MAX_N, Math.round(n));
    if (theme !== undefined) { fiche.theme = String(theme || '').trim(); if (fiche.id) C().ecrireSerie(fiche).catch(function (e) { console.warn('[TM]', e); }); }
    return idsSerie(fiche.code).then(function (l) {
      return TMSerie.evaluerIds(l.filter(function (c) { return !c.attente; }).map(function (c) { return c.id; }));
    }).then(function (ev) { ajouter(fiche, TMSerie.planifier(ev, n), fiche.theme || ''); });
  }

  // ---------- Formulaire « Générer des cartes pour la série » (fenêtre de série et menu Fichier) ----------
  // Point 142 (habillage 9, audit E20) : fenêtre « Créer / éditer une série » : même présentation que « Générer une ou des
  // cartes » (titre avec marge, champs en colonne et pleine largeur, « Thème » assez grand).
  function formulaireHtml() {
    return '<div class="sg-form"><h4>Générer des cartes pour cette série</h4>' +
      '<p class="lot-aide">Le site crée toutes les cartes d’un coup, en arrière-plan, sans rien te demander : ensemble, elles suivent les proportions des cartes officielles (couleurs, badges, nombre de badges, prérequis, PV, coût). Illustrations comprises. Tu les retouches ensuite une par une.</p>' +
      '<label class="gen-lab sg-l" for="sg-n">Nombre de cartes</label><input type="number" id="sg-n" class="sg-n" min="1" max="' + MAX_N + '" value="30">' +
      '<label class="gen-lab sg-l" for="sg-theme">Thème (facultatif)</label><div class="sg-mic"><textarea id="sg-theme" rows="3" placeholder="Ex. : personnages politiques français ; chaque carte = un personnage avec un effet qui lui ressemble"></textarea>' + (window.TMMicro && TMMicro.possible() ? '<button type="button" class="as-mic" id="sg-theme-mic" title="Dicter le thème : clic pour parler, reclic pour arrêter (ou 5 secondes de silence)">🎤</button>' : '') + '</div>' +
      '<p class="lot-aide">Personnes réelles : leur nom et des effets inspirés de leur rôle sont possibles ; l’illustration ne reproduit jamais un visage. Jamais de personnage de film, de BD ou de jeu protégé.</p>' +
      '<div class="lot-boutons"><button type="button" class="btn tm-paye" id="sg-go">Générer <span id="sg-n2">30</span> cartes<span id="sg-prix">' + prixHtml(30) + '</span></button></div></div>';
  }
  function brancherFormulaire(corps, fiche, fermer) {
    var n = corps.querySelector('#sg-n'), go = corps.querySelector('#sg-go'), th = corps.querySelector('#sg-theme');
    if (!n || !go) return;
    if (th && fiche && fiche.theme) th.value = fiche.theme;
    var mt = corps.querySelector('#sg-theme-mic'); if (mt && th) mt.onclick = function () { TMAssist.dicter(mt, function (t) { TMMicro.ajouter(th, t); }); };   // point 766
    function majPrix() { var v = Math.max(1, Math.min(MAX_N, parseInt(n.value, 10) || 1)); corps.querySelector('#sg-n2').textContent = v; corps.querySelector('#sg-prix').innerHTML = prixHtml(v); }
    n.oninput = majPrix; majPrix();
    go.onclick = function () {
      var v = Math.max(1, Math.min(MAX_N, parseInt(n.value, 10) || 0)); if (!v) return;
      if (!clesOk()) return;
      if (fermer) fermer();
      // Série qui a déjà des cartes : sa bande s'ouvre tout de suite ; série vide : elle s'ouvre à la première carte créée.
      idsSerie(fiche.code).then(function (l) {
        if (l.length && window.TMSeries && TMSeries.ouvrirBande && fiche.id) TMSeries.ouvrirBande(fiche);
        else F.ouvrirApres = fiche.id || fiche.code;
      });
      genererSerie(fiche, v, th ? th.value : '');
    };
  }
  // Point 142 (habillage 9) : l'ancienne fenêtre « Générer des cartes pour la série » est remplacée par « Générer une ou des
  // cartes » (même fenêtre que le bouton de la bande), ouverte sur 30 cartes.
  function ouvrir(fiche) { fenetreUne(fiche, { n: 30 }); }

  // ---------- Construction d'une carte générée (appelée par TMSeries.construire) ----------
  function construireCarte(rec) {
    var c = rec.contenu || {}, item = c.item;
    if (!item || !window.TMGenerator || !TMGenerator.construire) return Promise.reject(new Error('carte générée illisible'));
    return TMGenerator.construire(item, null, false, { sansImage: true, silence: true, sansEnregistrer: true }).then(function () {
      return c.image ? poserImage(c.image, item, c.brouillon) : null;
    }).then(function () { return poserIcones(rec); }).then(function () {
      // Ce qui ne doit pas bouger = ce que la carte porte vraiment une fois construite.
      var p = instantane(); if (p) { p.plan = rec.protege || {}; p.quand = Date.now(); return C().marquer({ protege: p, genere: true }); }
    });
  }
  function poserImage(url, item, brouillon) {
    return new Promise(function (ok) {
      var im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = function () {
        try {
          var cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; cv.getContext('2d').drawImage(im, 0, 0);
          TMErgo.retirerIllustrations();
          var id = TMImport.placeArt(cv, TMErgo.templateName(), 'illustration générée', 'entiere');
          if (id && aLayers[id]) aLayers[id]._artPrompt = (item.fiche && item.fiche.artPrompt) || '';
          if (brouillon && id && aLayers[id]) aLayers[id]._brouillon = true;   // point 491
          drawProject(); saveToHistory();
        } catch (e) { console.warn('[TM]', e); }
        ok();
      };
      im.onerror = function () { ok(); };
      im.src = url;
    });
  }
  function poserIcones(rec) {
    return C().series().then(function (l) {
      var f = l.filter(function (s) { return s.id === rec.serieId; })[0] || C().ficheDeCode(l, rec.serie);
      var cles = C().iconesDe(f); if (!cles.length) return;
      var pose = false;
      cles.forEach(function (cle) {
        var p = cle.split('/'), deja = false;
        for (var k in aLayers) { var x = aLayers[k]; if (x && x.type === 'block' && blockList[x.iNum] && blockList[x.iNum].src === p[1]) deja = true; }
        if (!deja && p[0] === 'icons_extensions' && TMErgo.extPoser && TMErgo.extPoser(p[1])) pose = true;
      });
      if (pose) { drawProject(); saveToHistory(); }
    });
  }

  // ---------- Point 108 : « À ne pas toucher » ----------
  function instantane() {
    if (!window.TMErgo || !TMErgo.balanceInput) return null;
    try {
      var r = TMErgo.balanceInput().r || {}, it = r.items || [];
      return { badges: (r.tags || []).slice().sort(), cout: typeof r.cost === 'number' ? r.cost : null, couleur: r.kind || '', req: !!r.requirement,
        pv: it.some(function (x) { return x.key === 'vp' && Number(x.qty); }) || !!r.vpPerRes || !!(r.scaling && r.scaling.vp),
        prod: it.filter(function (x) { return /^prod_/.test(x.key) && Number(x.qty) > 0; }).map(function (x) { return x.key; }).sort() };
    } catch (e) { console.warn('[TM]', e); return null; }
  }
  var ELEMENTS = [['badges', 'Badges'], ['cout', 'Coût'], ['pv', 'PV'], ['prod', 'Production'], ['req', 'Prérequis'], ['couleur', 'Couleur']];
  var KIND_FR = { automated: 'verte', active: 'bleue', event: 'rouge' };
  // P.base = la carte telle qu'elle était à l'ouverture (ou une fois construite) : les changements sont jugés par rapport à elle.
  var P = { id: null, prot: null, alerte: {}, relire: false, base: null, serie: '', modifie: 0, muet: false, occupe: false };
  function lireProt(id) {
    return C().lire(id).then(function (r) {
      if (P.id !== id) return;
      var p = r && !r.attente && r.protege; P.prot = p && typeof p.plan === 'object' ? p : null; P.muet = !!(r && r.sansAlerte); bandeau();
      if (!P.prot || !r.json || !window.TMSerie) return;
      // Les premières secondes, le site finit de régler la carte (coût automatique…) : pas d'alerte, la carte sert de départ.
      if (!P.base || (P.prot.quand && Date.now() - P.prot.quand < 8000)) { P.base = TMSerie.evaluerCarte(r); P.serie = r.serie; P.modifie = r.modifie; return; }
      if (P.muet || P.modifie === r.modifie) return;
      P.modifie = r.modifie;
      return TMSerie.aggrave(r.serie, id, P.base, TMSerie.evaluerCarte(r)).then(function (l) { if (P.id === id) prevenir(l); });
    }).catch(function (e) { console.warn('[TM]', e); });
  }
  function bandeau() {
    var b = $('protege-bandeau'); if (!b) return;
    if (!P.prot) { b.classList.add('cache'); b.innerHTML = ''; return; }
    b.innerHTML = (P.muet ? '' : P.prot.prepare ? '<b class="pb-t">Carte créée pour la série</b><span>Il manquait ' + esc(besoin(P.prot)) + '.</span>' :
      '<b class="pb-t">À ne pas toucher</b>' + ELEMENTS.filter(function (e) { return e[0] !== 'prod' || (P.prot.prod && P.prot.prod.length); }).map(function (e) { return '<span class="pb-p">' + e[1] + '</span>'; }).join('')) +
      '<label class="pb-al" title="Pour cette carte seulement. Le site prévient quand un changement éloigne la série des cartes officielles."><input type="checkbox" id="pb-alerte"' + (P.muet ? '' : ' checked') + '> Afficher les messages d’alerte</label>';
    b.classList.remove('cache');
    $('pb-alerte').onchange = function () { P.muet = !this.checked; bandeau(); C().marquer({ sansAlerte: P.muet ? true : null }); };
  }
  function verifier() {
    var C0 = C(); if (!C0) return;
    var id = C0.courante(), s = $('start-screen');
    if (s && s.style.display !== 'none') id = null;
    if (window.TMSeries && TMSeries.enLot && TMSeries.enLot()) return;
    if (id !== P.id) {
      P.id = id; P.prot = null; P.alerte = {}; P.relire = false; P.base = null; P.muet = false; bandeau();
      if (id) lireProt(id);
      return;
    }
    if (!P.relire || !id || P.occupe || document.querySelector('.tm-dialogue')) return;
    P.relire = false; P.occupe = true; lireProt(id).then(function () { P.occupe = false; });
  }
  function prevenir(l) {
    var ids = l.map(function (x) { return x.id; }), neuves = l.filter(function (x) { return !P.alerte[x.id]; });
    P.alerte = {}; ids.forEach(function (k) { P.alerte[k] = 1; });   // une seule fois par problème ; corrigé puis refait = prévenu de nouveau
    if (!neuves.length) return;
    TMDialogue.alerte('Cette carte a été créée parce qu’il manquait ' + besoin(P.prot) + ' à la série.\n\nTon changement éloigne la série de l’équilibre :\n' +
      neuves.slice(0, 4).map(function (x) { return '• ' + x.nom + ' : ' + (x.trop ? 'il y en a trop' : 'il n’y en a pas assez'); }).join('\n') +
      '\n\nJe ne te le conseille pas, mais tu peux le garder (Ctrl+Z pour revenir en arrière).');
  }
  function besoin(p) {
    var l = [];
    if (p.badges && p.badges.length) l.push((p.badges.length > 1 ? 'les badges ' : 'le badge ') + p.badges.map(function (t) { return BADGE_FR[t] || t; }).join(' + '));
    else l.push('une carte sans badge');
    if (p.couleur) l.push('une carte ' + (KIND_FR[p.couleur] || COUL_FR[p.couleur] || p.couleur));
    if (typeof p.cout === 'number') l.push('un coût de ' + p.cout + ' M€');
    if (p.req) l.push('un prérequis');
    if (p.pv) l.push('des PV');
    if (p.effet && !/PV/.test(p.effet)) l.push('cet effet : ' + p.effet);
    return l.join(', ');
  }
  setInterval(verifier, 1200);
  document.addEventListener('tm-mes-cartes', function () { P.relire = true; });

  window.TMSerieGen = { etat: etat, prixHtml: prixHtml, genererUne: genererUne, fenetreUne: fenetreUne, genererSerie: genererSerie, creer: creer, arreter: arreter, ouvrir: ouvrir,
    formulaireHtml: formulaireHtml, brancherFormulaire: brancherFormulaire, construireCarte: construireCarte, instantane: instantane, contraintes: contraintes };
})();
