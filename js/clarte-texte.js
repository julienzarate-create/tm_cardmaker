// Point 41 (habillage 4, 19 décembre) : onglet « Clarté du texte » dans l'« Avis Claude » ET l'« Avis ChatGPT ».
// Fonctionnement en dialogue :
//   1. l'IA lit la carte et liste les ambiguïtés du texte sous forme de QUESTIONS, avec sa proposition de réponse ;
//   2. sous chaque question, une case pour la réponse de Julien (vide = l'IA tranche elle-même et dit ce qu'elle a choisi) ;
//   3. l'IA écrit le texte COMPLET de la carte (toute la description, y compris les parties déjà claires), dans la
//      formulation officielle la plus courte et la plus claire ; « Copier » et « Mettre sur la carte » (remplace tout d'un coup).
// Les deux demandes sont payantes (bouton orange, prix en bas à droite : TMCost 'clarte').
// Le générateur (points 52 à 54) peut ouvrir l'onglet avec ses propres questions : TMClarte.ouvrirAvec(moteur, questions).
// Rien n'est enregistré dans la carte (RAW inchangé) : seul le texte posé par « Mettre sur la carte » l'est, comme un texte tapé.
// Point 214 (habillage 17, 21 décembre) : PLUS D'ONGLET dans les deux avis. La clarté du texte est une SECTION de l'avis,
// comme « Iconographie » : l'avis (Claude ou ChatGPT) relit la description et les textes EFFET / ACTION dans la même
// réponse (champ « clarity ») : cohérence avec les icônes (surtout atypiques), clarté, brièveté, français officiel
// (REGLES). Texte bon : une ligne. Sinon : remarques, texte proposé, « Copier » et « Mettre sur la carte ». Les points
// ambigus sont tranchés par l'IA, qui dit son choix (plus d'étape de questions). Un ancien avis sans cette section propose
// « Vérifier la clarté du texte » (appel à part, payant : TMCost 'clarte'). La section fait partie du dernier avis gardé
// (js/avis-dernier.js). Le dialogue à questions ne sert plus qu'au générateur (ouvrirAvec), dans sa propre petite fenêtre.
// Point 298 (23 décembre 2026) : l'avis ne tranche plus de questions à la place de Julien. Il relit les phrases de la carte
// comme l'auteur du jeu et, pour chaque phrase douteuse SEULEMENT, propose 2 à 4 formulations dans le style des cartes
// officielles (de la plus claire à la plus courte), avec ce que chacune change et d'où elle vient (carte officielle ou
// tournure neutre). « Mettre sur la carte » ne remplace que cette phrase. (Texte bon : voir le point 301.) Le lexique
// (equilibrage/textes_officiels.js, cartes_officielles.js) part avec la demande : lexique().
// Point 301 (24 décembre 2026, remplace « texte bon : rien n'est proposé » du 298) : TOUJOURS 2 ou 3 formulations, même si le texte
// est conforme, chacune avec la carte officielle qui sert de modèle et sa phrase exacte. Le site retrouve cette phrase dans sa propre
// liste (modeleDe) : phrase connue = affichée telle qu'imprimée ; carte connue mais phrase différente = la vraie phrase la plus
// proche ; sinon c'est dit. Avis sans formulation (gardé d'avant, ou réponse incomplète) : bouton « Proposer 2 ou 3 formulations ».
// Points 555 et 556 (26 décembre 2026, remplacent les propositions phrase par phrase des 298 et 301) : la relecture porte sur le texte ENTIER
// (prérequis compris) et fait partie de chaque avis, sans bouton. Texte clair : c'est dit, rien de plus. Sinon UNE réécriture complète
// (effets + description), les changements en couleur (vert = nouveau, barré = retiré), « Remplacer le texte de la carte » et « Copier ce texte ».
// Un avis gardé d'avant (formulations par phrase) devient lui aussi une réécriture complète : reecriture().
// Point 699 (30 décembre 2026, remplace la présentation des 555 et 556) : ni couleurs ni mots barrés. Texte clair : « Texte clair », rien de plus.
// Sinon : le texte actuel, puis 2 ou 3 rédactions complètes dans la logique du jeu de base (note : une ligne), chacune avec « Remplacer le texte
// de la carte ». L'IA se met aussi à la place du joueur : chaque cas que la carte ne tranche pas est une question avec des pistes, et chaque
// piste porte sa phrase prête à ajouter (« Ajouter à la carte »). C'est Julien qui choisit la règle de sa carte. Une phrase ajoutée reste
// quand on change de rédaction ; choisir une autre piste de la même question la remplace.
var TMClarte = (function () {
  'use strict';
  var MOTEURS = { claude: { overlay: 'eq-overlay', nom: 'Claude' }, gpt: { overlay: 'gpt-overlay', nom: 'ChatGPT' } };
  var ST = { claude: etatVide(), gpt: etatVide() };
  function etatVide() { return { etape: 'debut', sig: null, verdict: '', resume: '', questions: [], texte: null, erreur: '', busy: false, abort: null, source: '' }; }
  function TB() { return window.TMBalance; }
  function E() { return window.TMErgo; }
  function carteEnCours() { try { return !!(TB() && TB().hasCardInProgress()); } catch (e) { return false; } }
  function sig() { try { return carteEnCours() ? TB().currentCardText() : ''; } catch (e) { return ''; } }

  // Règles d'écriture françaises (lexique officiel), partagées avec le générateur.
  // Point 743 : ce lexique reste (il s'accorde avec la charte) ; les règles d'écriture de l'auteur viennent de la charte, relue à chaque demande (regles()).
  var REGLES = [
    'FRANÇAIS OFFICIEL de Terraforming Mars (règles Intrafin et cartes françaises), jamais une traduction littérale :',
    '- Impératif en « vous » : Augmentez, Diminuez, Gagnez, Perdez, Piochez, Placez, Ajoutez, Retirez, Dépensez, Défaussez, Volez.',
    '- « Augmentez votre production de X de N », « Augmentez votre NT de N », « Augmentez la température / l’oxygène / Vénus de N ». Jamais « crans » ni « niveaux ».',
    '- Prérequis : « Nécessite 3 tuiles Océan. », « Nécessite au moins 4% d’oxygène. », « Nécessite 3 badges Science. », « La température doit être de -12°C ou moins. »',
    '- Termes : badge (jamais symbole/indicateur), Construction, Espace, Énergie, Événement, Forêt, Cité, Océan, NT, M€ (« 2 M€ »), PV, « sur cette carte », N’IMPORTE QUEL(LE), CHAQUE ADVERSAIRE, ressource standard.',
    '- Jamais : verdure, indicateur, symbole, Bâtiment, Spatial, crans, VP, MC.',
    '- Badges : « badge Plante », « 3 badges Science » (nom au singulier). Pourcentages et degrés collés : « 6% », « -10°C ».',
    '- Ressources au pluriel : « 2 titanes », « 4 aciers », « 3 chaleurs », « 2 énergies », « 2 plantes ».',
    '- « Lorsque vous jouez un badge X », « Retirez N ressources de cette carte ». Espace avant « : » (« Effet : », « Action : »).',
    '- Texte le plus COURT possible avec la meilleure clarté, dans le style des cartes officielles ; un effet inédit s’écrit en entier, jamais résumé ni supprimé.'
  ].join('\n');
  function regles() { return TMCharte.pour(['regle']) + REGLES; }

  // ---------- Schémas ----------
  var SCHEMA_Q = { type: 'object', additionalProperties: false, required: ['verdict', 'resume', 'questions'], properties: {
    verdict: { type: 'string', enum: ['clair', 'ambigu'] },
    resume: { type: 'string', description: 'Une ou deux phrases : le texte actuel est-il clair, et où sont les zones d’ombre.' },
    questions: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['question', 'proposition'], properties: {
      question: { type: 'string', description: 'Une question précise de règle que le texte actuel ne tranche pas.' },
      proposition: { type: 'string', description: 'Ta réponse conseillée, courte (la plus probable et la plus équilibrée selon les règles officielles).' } } } } } };
  var SCHEMA_T = { type: 'object', additionalProperties: false, required: ['effets', 'description', 'choix', 'remarque'], properties: {
    effets: { type: 'array', items: { type: 'string' }, description: 'Textes des cadres bleus EFFET / ACTION, dans l’ordre, chacun commençant par « Effet : » ou « Action : ». Vide si la carte n’en a pas.' },
    description: { type: 'string', description: 'Le texte COMPLET de la description de la carte (zone sous les icônes), sans parenthèses autour.' },
    choix: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['question', 'reponse', 'parIA'], properties: {
      question: { type: 'string' }, reponse: { type: 'string' }, parIA: { type: 'boolean', description: 'vrai si Julien n’a pas répondu et que tu as tranché toi-même.' } } } },
    remarque: { type: 'string', description: 'Une phrase si besoin (ce qui a été raccourci, ou ce qui ne peut pas être dit en icônes), sinon vide.' } } };

  function consigneQ() {
    return 'Tu es relecteur des règles de Terraforming Mars. On te donne une carte (image et liste de ses calques). ' +
      'Ta tâche : vérifier que son texte (surtout les effets atypiques, non officiels) est limpide et ne laisse AUCUNE ambiguïté de règle. ' +
      'Liste chaque ambiguïté sous forme de QUESTION précise (exemple pour « Diminuez l’oxygène de 1 » : « Peut-on la jouer quand l’oxygène est déjà au maximum ? », ' +
      '« La fin de partie, déjà amorcée, peut-elle être annulée ? », « Regagne-t-on le bonus de piste en remontant ? »). ' +
      'Ne pose pas de question que les règles officielles tranchent déjà clairement. Pour chaque question, donne ta réponse conseillée. ' +
      'Si le texte est déjà parfaitement clair : verdict « clair » et aucune question. Réponds en français.';
  }
  function consigneT() {
    return 'Tu es rédacteur officiel des cartes Terraforming Mars en français. On te donne une carte (image et liste de ses calques) ' +
      'et une liste de questions de règle avec les réponses de son créateur. Écris le texte COMPLET de la carte : tous les textes des cadres EFFET / ACTION ' +
      'et toute la description (y compris les parties déjà claires et ce que montrent les icônes, comme sur les cartes officielles), ' +
      'de façon à trancher chaque question. Quand une réponse du créateur est vide, choisis toi-même la réponse la plus logique et la plus équilibrée, ' +
      'et dis-le dans « choix » (parIA vrai). Ne mentionne pas ce qui va de soi dans les règles officielles. Ne change pas l’effet de la carte.\n\n' + regles();
  }

  // ---------- Appels ----------
  function contenuCarte(st) {
    var txt = '', b64 = null;
    try { txt = TB().currentCardText(); } catch (e) { console.warn('[TM]', e); }
    try { b64 = TB().currentCardB64(TB().COTE_AVIS); } catch (e) { b64 = null; }
    return { texte: txt, b64: b64 };
  }
  function demande(m, etape) {
    var st = ST[m], c = contenuCarte(st), schema = etape === 'q' ? SCHEMA_Q : SCHEMA_T, cons = etape === 'q' ? consigneQ() : consigneT();
    var question = etape === 'q' ? 'Liste les ambiguïtés du texte de cette carte.' : 'Questions et réponses du créateur :\n' +
      (st.questions.length ? st.questions.map(function (q, i) { return (i + 1) + '. ' + q.question + '\n   Réponse du créateur : ' + (String(q.reponse || '').trim() || '(vide : tranche toi-même ; ta proposition était « ' + q.proposition + ' »)'); }).join('\n') : '(aucune question : le texte était jugé clair)') +
      '\n\nÉcris maintenant le texte complet de la carte.';
    if (m === 'gpt') {
      if (!window.TMAvisGPT || !TMAvisGPT.appelerJson) return Promise.reject(new Error('Le module ChatGPT n’est pas chargé.'));
      var contenu = [];
      if (c.b64) contenu.push({ type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + c.b64 } });
      contenu.push({ type: 'text', text: c.texte + '\n\n' + question });
      return TMAvisGPT.appelerJson(cons, contenu, schema, etape === 'q' ? 'clarte_questions' : 'clarte_texte', 'clarte', st.abort.signal);
    }
    var sh = window.TMImport && TMImport.shared, key = window.TMImport ? TMImport.cle() : '';
    if (!sh || !key) return Promise.reject(new Error('Ajoute ta clé API Anthropic (⚙️ Paramètres → Clés API).'));
    var model = TMNiveaux.modele('claude', 'clarte');
    var parts = [];
    if (c.b64) parts.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: c.b64 } });
    parts.push({ type: 'text', text: c.texte });
    return TMClaude.appeler({ key: key, model: model, maxTokens: 6000, effort: 'medium', signal: st.abort.signal,
      system: function () { return cons; }, schema: function () { return schema; },
      content: function (avec) { return parts.concat([{ type: 'text', text: question + (avec ? '' : '\nRéponds uniquement en JSON conforme à ce schéma : ' + JSON.stringify(schema)) }]); } })
      .then(function (r) {
        if (!r.res.ok) throw TMErreurApi.erreur('claude', r.res.status, r.data);
        sh.addStats(TMCost.appel('clarte', model, r.data.usage));
        if (r.data.stop_reason === 'refusal') throw new Error('Claude a refusé de répondre.');
        var text = (r.data.content || []).filter(function (x) { return x.type === 'text'; }).map(function (x) { return x.text; }).join('');
        try { return sh.extractJson(text); } catch (e) { throw new Error('Réponse de Claude illisible. Réessaie.'); }
      });
  }
  function lancer(m, etape) {
    var st = ST[m];
    if (st.busy) return;
    if (!carteEnCours()) { st.erreur = 'Aucune carte en cours : ouvre ou crée une carte d’abord.'; rendre(m); return; }
    lireReponses(m);
    st.busy = true; st.erreur = ''; st.abort = new AbortController(); rendre(m);
    var s0 = sig();
    demande(m, etape).then(function (r) {
      st.busy = false; st.abort = null;
      if (etape === 'q') {
        st.verdict = r.verdict === 'clair' ? 'clair' : 'ambigu'; st.resume = String(r.resume || '');
        st.questions = (r.questions || []).filter(function (q) { return q && q.question; }).map(function (q) { return { question: String(q.question), proposition: String(q.proposition || ''), reponse: '' }; });
        st.texte = null; st.etape = 'questions'; st.sig = s0; st.source = 'avis';
      } else {
        st.texte = { effets: (r.effets || []).map(String).filter(function (t) { return t.trim(); }), description: String(r.description || '').trim().replace(/^\((.*)\)$/s, '$1'),
          choix: (r.choix || []).filter(function (c) { return c && c.question; }), remarque: String(r.remarque || '') };
        st.etape = 'texte'; st.sig = s0;
      }
      rendre(m);
    }).catch(function (e) {
      st.busy = false; st.abort = null;
      if (e && e.name === 'AbortError') st.erreur = ''; else st.erreur = (e && e.message) || 'Erreur inconnue.';
      rendre(m);
    });
  }
  function lireReponses(m) {
    var p = panneau(m); if (!p) return;
    p.querySelectorAll('textarea[data-q]').forEach(function (ta) { var q = ST[m].questions[+ta.dataset.q]; if (q) q.reponse = ta.value; });
  }

  // ---------- Mettre le texte sur la carte ----------
  function texteComplet(t) { return (t.effets || []).concat(t.description ? ['(' + t.description + ')'] : []).join('\n\n'); }
  function zonesTexte() {
    var e = E(); if (!e) return { effets: [], desc: null };
    if (e.hzTextZones && e.hzTextZones().length) {
      var z = e.hzTextZones();
      return { effets: z.filter(function (x) { return x.k === 'panel'; }).map(function (x) { return x.id; }), desc: (z.filter(function (x) { return x.k === 'desc'; })[0] || {}).id || null };
    }
    var effets = Object.keys(aLayers).map(function (id) { return { id: id, l: aLayers[id] }; })
      .filter(function (o) { return o.l && o.l.type === 'text' && (o.l.role === 'effect' || o.l.role === 'effect2'); })
      .sort(function (a, b) { return a.l.y - b.l.y; }).map(function (o) { return o.id; });
    return { effets: effets, desc: (e.roles() || {}).description || null };
  }
  function poserTexte(l, txt) { l.data = TMErgo.avecSauts(l, txt); delete l._autoText; delete l._autoFull; delete l._autoShort; }
  function mettreSurCarte(m) {
    var t = ST[m].texte; if (!t || !carteEnCours()) return false;
    if (!poserTextes(t)) return false;
    ST[m].sig = sig();
    return true;
  }
  // Pose un texte complet { effets: [...], description } sur la carte en cours (aussi utilisé par le générateur).
  function poserTextes(t) {
    var e = E(); if (!t || !e || !Object.keys(aLayers).length) return false;
    var z = zonesTexte(), effets = t.effets.slice(), desc = t.description;
    // Plus de textes d'effet que de cadres : le surplus rejoint le dernier cadre ; aucun cadre : tout va dans la description.
    if (!z.effets.length && effets.length) { desc = effets.join(' ') + (desc ? ' ' + desc : ''); effets = []; }
    else if (effets.length > z.effets.length) effets = effets.slice(0, z.effets.length - 1).concat([effets.slice(z.effets.length - 1).join(' ')]);
    z.effets.forEach(function (id, i) { if (effets[i] !== undefined && aLayers[id]) poserTexte(aLayers[id], /^\s*\(/.test(aLayers[id].data) ? e.paren(sansParentheses(effets[i])) : effets[i]); });   // les parenthèses déjà là restent
    if (desc) {
      var did = z.desc;
      if (!did && e.addReadyText) { e.addReadyText('description'); did = (e.roles() || {}).description; }
      var d = did && aLayers[did];
      if (d) {
        var paren = /^\(/.test(String(d.data || '').trim()) || !(e.hzTextZones && e.hzTextZones().length);
        poserTexte(d, paren ? e.paren(desc) : desc);
        try { e.autoDescription(did, true); } catch (er) { console.warn('[TM]', er); }
      }
    }
    try { if (e.layoutFlavor) e.layoutFlavor(); } catch (er) { console.warn('[TM]', er); }
    drawProject(); saveToHistory();
    return true;
  }

  // ---------- Affichage ----------
  // Point 214 : le dialogue à questions (générateur) s'ouvre dans sa propre fenêtre « Clarté du texte » (plus d'onglet).
  function fenetreClarte(m) {
    var o = document.getElementById('cl-overlay');
    if (!o) {
      o = document.createElement('div'); o.id = 'cl-overlay'; o.className = 'overlay hidden';
      o.innerHTML = '<div class="modal cl-on" style="width:min(720px,94vw);max-height:92vh;overflow-y:auto"><h3 id="cl-titre"></h3><div class="cl-panneau"></div>' +
        '<div class="mact"><button class="btn btn-g" type="button" id="cl-close">Fermer</button></div></div>';
      document.body.appendChild(o);
      document.getElementById('cl-close').onclick = function () { o.classList.add('hidden'); };
    }
    o.dataset.m = m;
    document.getElementById('cl-titre').textContent = 'Clarté du texte (' + MOTEURS[m].nom + ')';
    return o;
  }
  function panneau(m) { var o = document.getElementById('cl-overlay'); return o && o.dataset.m === m ? o.querySelector('.cl-panneau') : null; }
  function prix(m) { return ' ' + TMCost.indice('clarte', 1, null, m); }   // m : 'claude' ou 'gpt'
  function rendre(m) {
    var p = panneau(m); if (!p) return;
    var st = ST[m], h = [], autre = m === 'claude' ? 'gpt' : 'claude';
    h.push('<p class="eq-muted">' + MOTEURS[m].nom + ' vérifie que le texte de la carte ne laisse aucune ambiguïté de règle. Il pose ses questions ; tu réponds (ou tu laisses vide : il tranche lui-même) ; puis il écrit le texte complet, le plus court et le plus clair possible.</p>');
    if (!carteEnCours()) h.push('<div class="eq-stale">Aucune carte en cours : ouvre ou crée une carte pour vérifier son texte.</div>');
    else if (st.sig && st.sig !== sig() && st.etape !== 'debut') h.push('<div class="eq-stale">La carte a changé depuis ces questions : elles portent sur l’ancienne version.</div>');
    if (st.busy) {
      h.push('<p class="cl-attente"><span class="as-spin"></span> ' + MOTEURS[m].nom + (st.etape === 'questions' ? ' écrit le texte complet…' : ' relit le texte de la carte…') + ' <button class="btn btn-g" type="button" data-cl="stop">Arrêter</button></p>');
    } else if (st.etape === 'debut') {
      h.push('<div class="mact" style="justify-content:flex-start"><button class="btn btn-p" type="button" data-cl="q"' + (carteEnCours() ? '' : ' disabled') + '>Vérifier la clarté du texte' + prix(m) + '</button></div>');
    } else {
      if (st.source === 'generateur') h.push('<p class="cl-resume">Questions laissées par le générateur : le texte de ta description pouvait se lire de plusieurs façons.</p>');
      else if (st.resume) h.push('<p class="cl-resume"><b>' + (st.verdict === 'clair' ? 'Texte clair.' : 'Des zones d’ombre.') + '</b> ' + esc(st.resume) + '</p>');
      if (st.questions.length) {
        h.push('<div class="cl-questions">');
        st.questions.forEach(function (q, i) {
          h.push('<div class="cl-q"><div class="cl-q-t">' + (i + 1) + '. ' + esc(q.question) + '</div>' +
            '<textarea data-q="' + i + '" rows="2" placeholder="Ta réponse (vide = ' + esc(MOTEURS[m].nom) + ' tranche : « ' + esc(q.proposition) + ' »)">' + esc(q.reponse || '') + '</textarea></div>');
        });
        h.push('</div>');
      } else h.push('<p class="eq-muted">Aucune question : le texte ne laisse pas d’ambiguïté. Tu peux quand même demander le texte complet le plus court.</p>');
      h.push('<div class="mact" style="justify-content:flex-start;flex-wrap:wrap"><button class="btn btn-p" type="button" data-cl="t"' + (carteEnCours() ? '' : ' disabled') + '>' + (st.texte ? 'Réécrire le texte avec mes réponses' : 'Écrire le texte complet') + prix(m) + '</button>' +
        '<button class="btn btn-g" type="button" data-cl="q">Nouvelle relecture' + prix(m) + '</button></div>');
      if (st.texte) {
        var t = st.texte;
        h.push('<div class="cl-texte"><div class="eq-lab">Texte complet proposé</div>' +
          t.effets.map(function (x) { return '<p class="cl-eff">' + esc(x) + '</p>'; }).join('') +
          (t.description ? '<p class="cl-desc">(' + esc(t.description) + ')</p>' : '') + '</div>');
        var parIA = t.choix.filter(function (c) { return c.parIA; });
        if (parIA.length) h.push('<div class="cl-choix"><div class="eq-lab">Ce que ' + MOTEURS[m].nom + ' a choisi pour toi</div>' + parIA.map(function (c) { return '<p><b>' + esc(c.question) + '</b> ' + esc(c.reponse) + '</p>'; }).join('') + '</div>');
        if (t.remarque) h.push('<p class="eq-muted">' + esc(t.remarque) + '</p>');
        h.push('<div class="mact" style="justify-content:flex-start"><button class="btn btn-g" type="button" data-cl="copier">Copier</button>' +
          '<button class="btn btn-p" type="button" data-cl="poser"' + (carteEnCours() ? '' : ' disabled') + '>Mettre sur la carte</button><span class="cl-ok" aria-live="polite"></span></div>');
      }
    }
    if (st.erreur) h.push('<div class="eq-status err">' + esc(st.erreur) + '</div>');
    h.push('<p class="eq-muted cl-autre"><a href="#" data-cl="autre">Demander plutôt à ' + MOTEURS[autre].nom + '</a></p>');
    p.innerHTML = h.join('');
    p.querySelectorAll('[data-cl]').forEach(function (b) {
      b.onclick = function (ev) {
        ev.preventDefault();
        var k = b.dataset.cl, ok = p.querySelector('.cl-ok');
        if (k === 'q') lancer(m, 'q');
        else if (k === 't') lancer(m, 't');
        else if (k === 'stop') { if (st.abort) st.abort.abort(); }
        else if (k === 'copier') {
          var tx = texteComplet(st.texte);
          (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(tx) : Promise.reject()).then(function () { if (ok) ok.textContent = 'Copié.'; }, function () { if (ok) ok.textContent = 'Copie impossible : sélectionne le texte à la main.'; });
        } else if (k === 'poser') { if (mettreSurCarte(m) && ok) ok.textContent = 'Texte mis sur la carte.'; }
        else if (k === 'autre') {
          lireReponses(m);
          var o = ST[m], d = ST[autre];
          if (d.etape === 'debut' && o.questions.length) { d.questions = o.questions.map(function (q) { return { question: q.question, proposition: q.proposition, reponse: q.reponse }; }); d.etape = 'questions'; d.verdict = o.verdict; d.resume = o.resume; d.sig = o.sig; d.source = o.source; }
          ouvrir(autre);
        }
      };
    });
    p.querySelectorAll('textarea[data-q]').forEach(function (ta) { ta.oninput = function () { var q = st.questions[+ta.dataset.q]; if (q) q.reponse = ta.value; }; });
  }

  // Point 214 : plus d'onglet « Clarté du texte » dans les fenêtres d'avis (fonctions gardées, sans effet, pour les appels existants).
  function brancher() {}
  function onglet() {}
  function ouvrir(m) {
    m = MOTEURS[m] ? m : 'claude';
    var o = fenetreClarte(m);
    o.classList.remove('hidden');
    rendre(m);
  }
  // Le générateur ouvre l'onglet avec ses propres questions (réponses vides : l'IA proposera).
  function ouvrirAvec(m, questions) {
    m = MOTEURS[m] ? m : 'claude';
    var st = ST[m];
    st.questions = (questions || []).filter(function (q) { return q && q.question; }).map(function (q) { return { question: String(q.question), proposition: String(q.proposition || ''), reponse: '' }; });
    st.etape = 'questions'; st.texte = null; st.verdict = 'ambigu'; st.resume = ''; st.erreur = ''; st.sig = sig(); st.source = 'generateur';
    ouvrir(m);
  }

  // ---------- Point 214 : section « Clarté du texte » de l'avis ----------
  var VERDICTS_A = ['clair', 'à revoir'];
  function schemaAvis() {
    var t = { type: 'string' };
    function objet(p) { return { type: 'object', additionalProperties: false, required: Object.keys(p), properties: p }; }
    return objet({ verdict: { type: 'string', enum: VERDICTS_A }, remarques: t,
      redactions: { type: 'array', items: objet({ effets: { type: 'array', items: t }, description: t, note: t }) },
      questions: { type: 'array', items: objet({ question: t, zone: { type: 'string', enum: ZONES }, pistes: { type: 'array', items: objet({ reponse: t, phrase: t }) } }) } });
  }
  var ZONES = ['description', 'effet'];
  function consigneAvis() {
    return [
      'CLARTÉ DU TEXTE ("clarity") : relis le texte ENTIER de la carte d’un seul tenant (prérequis, cadres EFFET / ACTION, description) comme si tu étais l’auteur du jeu de base de Terraforming Mars. Tu ne juges pas la force de l’effet et tu ne le changes pas.',
      'Fais deux lectures. 1) L’AUTEUR : la phrase est-elle écrite comme sur les cartes officielles, et d’accord avec les icônes ? 2) LE JOUEUR qui a la carte en main : à quel moment, dans quel cas limite, ne saurait-il pas quoi faire ?',
      'Texte clair (c’est le cas de la plupart des cartes simples) : "verdict" = « clair », "remarques" = "", "redactions" = [], "questions" = []. Ce que le livret de règles tranche déjà ne rend pas un texte douteux : ne cherche pas la petite bête.',
      'Sinon "verdict" = « à revoir » et "remarques" = pourquoi, une ligne simple.',
      '"redactions" = 2 ou 3 rédactions COMPLÈTES du texte, prêtes à imprimer, vraiment différentes entre elles (par exemple la plus proche d’une carte officielle, la plus courte, la plus précise), la meilleure en premier. "effets" = tous les textes des cadres EFFET / ACTION, dans l’ordre de la carte, chacun commençant par « Effet : » ou « Action : » ([] s’il n’y a pas de cadre) ; "description" = toute la description, prérequis compris, sans parenthèses autour ; "note" = une ligne simple : ce qui distingue cette rédaction, et la carte officielle qui sert de modèle s’il y en a une. [] seulement si la formulation est déjà bonne et qu’il ne reste qu’un cas à trancher.',
      'Reprends d’abord les tournures du LEXIQUE OFFICIEL joint, dans la logique d’écriture du jeu de base.',
      'Modèles souvent utiles : Lac Artificiel (« SUR UNE ZONE NON RÉSERVÉE POUR UN OCÉAN »), Noctis Ville (« SUR LA ZONE RÉSERVÉE, en ignorant toute restriction de placement »), Poste de Recherche (« ADJACENTE À AUCUNE AUTRE TUILE »), Zone Urbanisée (« ADJACENTE À AU MOINS DEUX AUTRES TUILES CITÉ »), Droits Miniers (« sur une zone offrant un bonus d’acier ou de titane »).',
      'N’invente aucune tournure hors du lexique officiel : assemble des morceaux de phrases officielles, même quand aucune carte ne fait la même chose. Les précisions de placement s’écrivent en CAPITALES, comme sur les cartes, et l’icône concernée porte un astérisque (voir la charte) : dans "remarques", signale une icône à astérisque dont le complément n’est pas en majuscules dans la phrase, et des majuscules sans astérisque qui ne remplacent pas une icône.',
      '"questions" = les cas que ni la carte ni le livret de règles ne tranchent (0 à 3, les plus gênants en partie d’abord ; [] s’il n’y en a pas). Tu ne tranches pas : c’est le créateur qui fixe la règle de sa carte. "question" = la question qu’un joueur poserait à table. "zone" = où irait la réponse : « effet » (cadre EFFET / ACTION) ou « description ». "pistes" = 2 ou 3 réponses possibles, la plus naturelle en premier : "reponse" = la réponse en quelques mots ; "phrase" = LA phrase courte, complète et prête à ajouter au texte de la carte qui dit cette règle.',
      'Exemple de question : une carte retire un océan. « Et si la terraformation est déjà achevée ? » ; piste « La partie se termine quand même », phrase : « Si la terraformation est achevée, ce retrait ne l’annule pas : la partie se termine à la fin de cette génération. » Autres cas à examiner : jouable à tout moment, au maximum ou au minimum d’un paramètre, sans cible, plusieurs fois, sur les tuiles ou les cartes d’un adversaire.',
      'Une rédaction ne répond pas en douce à une question : ce qui dépend du créateur reste dans "questions".',
      'Exemples de rédactions validées par le créateur : « Placez une tuile Cité sur une zone offrant un bonus d’acier, même adjacente à une Cité. » ; « Placez 2 tuiles Cité ADJACENTES ENTRE ELLES, et ADJACENTES À AUCUNE AUTRE TUILE CITÉ. » (calquée sur Poste de Recherche).',
      regles()
    ].join('\n');
  }
  function liste(x) { return Array.isArray(x) ? x : []; }
  function sansParentheses(t) { return String(t || '').trim().replace(/^\(([\s\S]*)\)$/, '$1').trim(); }
  function nettoyerAvis(x) {
    if (!x || typeof x !== 'object') return null;
    var v = VERDICTS_A.indexOf(x.verdict) >= 0 ? x.verdict : '';
    if (!v) return null;
    // Avis gardés avant le point 555 : une phrase douteuse et ses formulations.
    var phrases = liste(x.phrases).filter(function (p) { return p && sansParentheses(p.phrase); }).map(function (p) {
      return { phrase: sansParentheses(p.phrase), probleme: String(p.probleme || ''), formulations: liste(p.formulations).map(function (f) { return { texte: sansParentheses(f && f.texte) }; }).filter(function (f) { return f.texte; }) };
    }).filter(function (p) { return p.formulations.length; });
    function effetsDe(o) { return liste(o.effets).map(sansParentheses).filter(Boolean); }
    var o = { verdict: v, remarques: String(x.remarques || ''), phrases: phrases, description: sansParentheses(x.description), effets: effetsDe(x), redactions: [], questions: [] };
    if (v === 'clair') return o;
    o.redactions = liste(x.redactions).filter(Boolean).map(function (r) { return { effets: effetsDe(r), description: sansParentheses(r.description), note: String(r.note || '').trim() }; })
      .filter(function (r) { return r.effets.length || r.description; }).slice(0, 3);
    o.questions = liste(x.questions).filter(function (q) { return q && String(q.question || '').trim(); }).map(function (q) {
      return { question: String(q.question).trim(), zone: q.zone === 'effet' ? 'effet' : 'description', pistes: liste(q.pistes).filter(Boolean).map(function (p) { return { reponse: String(p.reponse || '').trim(), phrase: sansParentheses(p.phrase) }; }).filter(function (p) { return p.phrase; }).slice(0, 3) };
    }).filter(function (q) { return q.pistes.length; }).slice(0, 3);
    return o;
  }

  // ---------- Point 298 : le lexique officiel ----------
  function cle(t) { return String(t || '').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').replace(/[\s.]+$/, '').trim(); }
  function nu(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe'); }
  function mots(t) { return nu(t).match(/[a-z]{3,}/g) || []; }
  function racine(m) { return m.length > 6 ? m.slice(0, 6) : m.replace(/[sx]$/, ''); }
  var LEX = null;
  function base() {
    if (LEX) return LEX;
    var ph = [], freq = {}, connues = {};
    function ajoute(carte, texte, sure) {
      var r = {}; mots(texte).forEach(function (m) { r[racine(m)] = 1; });
      var l = Object.keys(r); l.forEach(function (m) { freq[m] = (freq[m] || 0) + 1; });
      ph.push({ carte: carte, texte: texte, sure: sure, mots: l });
    }
    (window.TM_TEXTES_OFFICIELS || []).forEach(function (c) { connues[nu(c[0])] = 1; c[1].forEach(function (t) { ajoute(c[0], t, true); }); });
    // Extensions en boîte : traductions relevées ailleurs, gardées seulement quand elles sont vraiment en français.
    (window.TM_OFFICIAL_CARDS || []).forEach(function (c) {
      if (!c.f) return;
      var connue = connues[nu(c.f)]; connues[nu(c.f)] = 1;
      if (connue || !/^(Promo|Base|Prélude|Prélude 2|Turmoil|Vénus|Colonies)$/.test(c.m) || /\b(the|your|you|this|when|gain|requires|with|each|any)\b/i.test(c.d) || /\bcrans?\b/i.test(c.d)) return;
      String(c.d || '').split(/\.\s+/).forEach(function (t) { if (t.trim().length > 8) ajoute(c.f, t.trim().replace(/\.$/, ''), false); });
    });
    return LEX = { ph: ph, freq: freq };
  }
  function calquesTexte() {
    var ro = (E() && E().roles && E().roles()) || {};
    return Object.keys(aLayers).filter(function (id) { var l = aLayers[id]; return l && l.type === 'text' && id !== ro.title && id !== ro.flavor && l.role !== 'title' && l.role !== 'flavor' && String(l.data || '').trim(); });
  }
  // Phrases officielles les plus proches de la carte en cours, jointes à la demande.
  function lexique(imageSeule) {
    var b = base(), veut = {}, n = b.ph.length || 1, ici = !imageSeule && carteEnCours();   // image d’une autre carte : modèles généraux
    if (ici) Object.keys(aLayers).forEach(function (id) {
      var l = aLayers[id], t = l && l.type === 'block' && typeof blockList !== 'undefined' && blockList[l.iNum] ? blockList[l.iNum].fr : '';
      if (t) mots(t).forEach(function (m) { veut[racine(m)] = 1; });
    });
    if (ici) calquesTexte().forEach(function (id) { mots(aLayers[id].data).forEach(function (m) { veut[racine(m)] = 2; }); });
    var tri = b.ph.map(function (p, i) {
      var s = 0; p.mots.forEach(function (m) { if (veut[m]) s += veut[m] * Math.log(n / b.freq[m]); });
      return { p: p, i: i, s: s / Math.sqrt(p.mots.length + 3) + (p.sure ? 0.5 : 0) };
    }).sort(function (x, y) { return y.s - x.s || x.i - y.i; }), vus = {}, out = [];
    for (var k = 0; k < tri.length && out.length < 45; k++) { var c = cle(tri[k].p.texte); if (vus[c]) continue; vus[c] = 1; out.push('- ' + tri[k].p.texte + ' [' + tri[k].p.carte + ']'); }
    return out.length ? 'LEXIQUE OFFICIEL, pour "clarity" seulement : phrases de cartes officielles françaises proches de cette carte, avec leur nom entre crochets. Reprends leurs tournures (les règles d’écriture ci-dessus passent avant si une vieille phrase les contredit) :\n' + out.join('\n') : '';
  }

  // ---------- La section « Clarté du texte » d'un avis (points 555 et 556) ----------
  function texteActuel() {
    var z = zonesTexte(), d = z.desc && aLayers[z.desc];
    return { effets: z.effets.map(function (id) { return sansParentheses(aLayers[id].data); }), description: d ? sansParentheses(d.data) : '' };
  }
  function motif(t) {
    var m = String(t).trim().replace(/[\s.]+$/, '').split(/\s+/).map(function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’`]/g, "['’`]"); });
    return m.length && m[0] ? new RegExp(m.join('\\s+').replace(/\\s\+([:;!?%])/g, '\\s*$1'), 'i') : null;
  }
  // Avis gardé d'avant le point 699 : le texte complet qu'il propose ; null : il n'en propose pas d'utilisable.
  function reecriture(c, ici) {
    if (c.effets.length || c.description) return { effets: c.effets, description: c.description };
    if (!ici || !c.phrases.length) return null;
    var fait = false, t = { effets: ici.effets.slice(), description: ici.description };
    function mettre(texte, p) {
      var re = motif(p.phrase), m = re && re.exec(texte); if (!m) return texte;
      fait = true;
      var avant = texte.slice(0, m.index), apres = texte.slice(m.index + m[0].length), n = p.formulations[0].texte, tete = /^(?:Effet|Action)\s*:\s*/i.exec(n);
      if (/^\s*[.,;]/.test(apres)) n = n.replace(/[\s.]+$/, '');
      if (tete && /(?:Effet|Action)\s*:\s*$/i.test(avant)) n = n.slice(tete[0].length);
      return avant + n + apres;
    }
    c.phrases.forEach(function (p) { t.effets = t.effets.map(function (e) { return mettre(e, p); }); t.description = mettre(t.description, p); });
    return fait ? t : null;
  }
  function plat(t) { return String(t || '').replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim().replace(/\.$/, ''); }
  function pareil(a, b) { return plat(a.effets.join(' ')) === plat(b.effets.join(' ')) && plat(a.description) === plat(b.description); }
  function contient(t, phrase) { var x = plat(phrase); return !!x && (plat(t.effets.join(' ')) + ' ' + plat(t.description)).indexOf(x) >= 0; }
  function sansPhrase(t, phrase) {
    var m = motif(phrase); if (!m) return t;
    var re = new RegExp('\\s*' + m.source + '\\s*\\.?', 'i');
    function ote(x) { return x.replace(re, '').trim(); }
    return { effets: t.effets.map(ote), description: ote(t.description) };
  }
  function avecPhrase(t, phrase, zone) {
    function fin(x) { x = String(x || '').trim(); return (!x ? '' : /[.!?…]$/.test(x) ? x + ' ' : x + '. ') + phrase.trim().replace(/([^.!?…])$/, '$1.'); }
    var o = { effets: t.effets.slice(), description: t.description }, n = o.effets.length;
    if (n && (zone === 'effet' || !o.description)) o.effets[n - 1] = fin(o.effets[n - 1]); else o.description = fin(o.description);
    return o;
  }
  // Phrases-réponses déjà sur la carte, ajoutées au texte t s'il ne les a pas.
  function garderReponses(t, e) {
    e.c.questions.forEach(function (q) { q.pistes.forEach(function (p) { if (contient(e.ici, p.phrase) && !contient(t, p.phrase)) t = avecPhrase(t, p.phrase, q.zone); }); });
    return t;
  }
  // actif : l'avis porte sur la carte affichée (sinon les textes sont seulement montrés et copiables).
  function etatSection(cl, actif) {
    var c = nettoyerAvis(cl); if (!c) return null;
    var ici = actif && carteEnCours() ? texteActuel() : null, e = { c: c, ici: ici, l: [] };
    if (c.verdict !== 'clair') { var t = c.redactions.length ? null : reecriture(c, ici); e.l = t ? [{ effets: t.effets, description: t.description, note: '' }] : c.redactions; }
    e.posee = ici ? e.l.map(function (r) { return pareil(garderReponses(r, e), ici); }) : [];
    // Une question a sa réponse quand une de ses phrases est sur la carte.
    e.clair = c.verdict === 'clair' || !!(ici && (e.l.length || c.questions.length) && (!e.l.length || e.posee.indexOf(true) >= 0) && c.questions.every(function (q) { return q.pistes.some(function (p) { return contient(ici, p.phrase); }); }));
    return e;
  }
  function htmlTexte(t) { return '<div class="cl-texte">' + t.effets.map(function (x) { return '<p class="cl-eff">' + esc(x) + '</p>'; }).join('') + (t.description ? '<p class="cl-desc">' + esc(t.description) + '</p>' : '') + '</div>'; }
  function bouton(quoi, i, texte, aide, fait) { return fait ? '<span class="cl-fait">✓ ' + fait + '</span>' : '<button class="btn ' + (quoi === 'copier' ? 'btn-g' : 'btn-p') + '" type="button" data-cla="' + quoi + '" data-i="' + i + '" title="' + aide + '">' + texte + '</button>'; }
  function sectionAvis(cl, qui, actif) {
    var e = etatSection(cl, actif); if (!e) return '';   // avis gardé d'avant le point 214 : rien à montrer
    var h = '<div class="eq-sec cl-sec" data-cl-sec="' + qui + '"><div class="eq-lab">✍️ Clarté du texte <span class="eq-style ' + (e.clair ? 'good' : 'low') + '">' + (e.clair ? 'Texte clair' : 'À préciser') + '</span></div>';
    if (e.c.verdict === 'clair') return h + '</div>';
    if (!e.l.length && !e.c.questions.length && !e.c.remarques) return '';   // avis gardé d'avant le point 555 : plus rien à en montrer
    if (e.c.remarques && !e.clair) h += '<p>' + esc(e.c.remarques) + '</p>';
    if (e.ici && (e.ici.effets.length || e.ici.description)) h += '<div class="cl-titre">Texte actuel</div>' + htmlTexte(e.ici);
    e.l.forEach(function (r, i) {
      h += '<div class="cl-red"><div class="cl-titre">' + (e.l.length > 1 ? 'Rédaction ' + (i + 1) : 'Autre rédaction') + '</div>' + htmlTexte(r) + (r.note ? '<p class="cl-note">' + esc(r.note) + '</p>' : '') + '<div class="cl-act">' +
        (e.ici ? bouton('poser', i, 'Remplacer le texte de la carte', 'Cette rédaction remplace tout le texte de la carte (Ctrl+Z pour annuler)', e.posee[i] ? 'C’est le texte de la carte' : '') : bouton('copier', i, 'Copier ce texte', 'Copie cette rédaction')) + '</div></div>';
    });
    if (e.c.questions.length) h += '<div class="cl-titre">Cas à trancher : à toi de choisir la règle de ta carte</div>';
    e.c.questions.forEach(function (q, i) {
      h += '<div class="cl-cas"><p class="cl-q-t">' + esc(q.question) + '</p>' + q.pistes.map(function (p, k) {
        return '<div class="cl-piste"><div><b>' + esc(p.reponse) + '</b><span class="cl-phrase">« ' + esc(p.phrase) + ' »</span></div>' + (e.ici ? bouton('ajouter', i + '-' + k, 'Ajouter à la carte', 'Ajoute cette phrase à la fin du texte de la carte (Ctrl+Z pour annuler)', contient(e.ici, p.phrase) ? 'Sur la carte' : '') : '') + '</div>';
      }).join('') + '</div>';
    });
    return h + '<span class="cl-ok" aria-live="polite"></span></div>';
  }
  // Branche les boutons de la section. cl = champ « clarity » de l'avis affiché.
  function brancherSection(box, qui, cl, actif) {
    var z = box && box.querySelector('[data-cl-sec="' + qui + '"]'); if (!z) return;
    z.querySelectorAll('[data-cla]').forEach(function (b) {
      b.onclick = function (ev) {
        ev.preventDefault();
        var e = etatSection(cl, actif), ok = z.querySelector('.cl-ok'), quoi = b.getAttribute('data-cla'), i = b.getAttribute('data-i').split('-'), t = null; if (!e) return;
        if (quoi === 'copier') {
          (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(texteComplet(e.l[i[0]])) : Promise.reject()).then(function () { ok.textContent = 'Copié.'; }, function () { ok.textContent = 'Copie impossible : sélectionne le texte à la main.'; });
          return;
        }
        if (!e.ici) return;
        if (quoi === 'poser') t = garderReponses(e.l[i[0]], e);
        else {
          var q = e.c.questions[i[0]], p = q.pistes[i[1]]; t = e.ici;
          q.pistes.forEach(function (x) { if (x !== p && contient(t, x.phrase)) t = sansPhrase(t, x.phrase); });
          t = avecPhrase(t, p.phrase, q.zone);
        }
        if (!poserTextes(t)) return;
        E().toast((quoi === 'poser' ? 'Texte remplacé sur la carte' : 'Phrase ajoutée à la carte') + ' (Ctrl+Z pour annuler).');
        // L'avis se redessine : son texte est maintenant celui de la carte.
        document.dispatchEvent(new CustomEvent('tm-avis-applique', { detail: { source: qui, quoi: 'texte', valeur: texteComplet(t) } }));
      };
    });
  }

  return { brancher: brancher, onglet: onglet, ouvrir: ouvrir, ouvrirAvec: ouvrirAvec, get REGLES() { return regles(); },
    schemaAvis: schemaAvis, consigneAvis: consigneAvis, nettoyerAvis: nettoyerAvis, lexique: lexique, section: sectionAvis, brancherSection: brancherSection, etat: function (m) { return ST[m || 'claude']; },
    mettreSurCarte: mettreSurCarte, poserTextes: poserTextes, zonesTexte: zonesTexte, SCHEMA_Q: SCHEMA_Q, SCHEMA_T: SCHEMA_T };
})();
