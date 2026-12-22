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
      'et dis-le dans « choix » (parIA vrai). Ne mentionne pas ce qui va de soi dans les règles officielles. Ne change pas l’effet de la carte.\n\n' + REGLES;
  }

  // ---------- Appels ----------
  function contenuCarte(st) {
    var txt = '', b64 = null;
    try { txt = TB().currentCardText(); } catch (e) { console.warn('[TM]', e); }
    try { b64 = TB().currentCardB64(); } catch (e) { b64 = null; }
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
    var model = sh.models[lsGet(sh.lsModel)] ? lsGet(sh.lsModel) : 'claude-opus-5-5';
    var parts = [];
    if (c.b64) parts.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: c.b64 } });
    parts.push({ type: 'text', text: c.texte });
    return TMClaude.appeler({ key: key, model: model, maxTokens: 6000, effort: 'medium', signal: st.abort.signal,
      system: function () { return cons; }, schema: function () { return schema; },
      content: function (avec) { return parts.concat([{ type: 'text', text: question + (avec ? '' : '\nRéponds uniquement en JSON conforme à ce schéma : ' + JSON.stringify(schema)) }]); } })
      .then(function (r) {
        if (!r.res.ok) throw TMErreurApi.erreur('claude', r.res.status, r.data);
        var c1 = sh.usageCost(model, r.data.usage); sh.addStats(c1); if (window.TMCost) TMCost.noter('clarte', c1);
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
  function poserTexte(l, txt) { l.data = txt; delete l._autoText; delete l._autoFull; delete l._autoShort; }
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
    z.effets.forEach(function (id, i) { if (effets[i] !== undefined && aLayers[id]) poserTexte(aLayers[id], effets[i]); });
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
  function prix() { return window.TMCost ? ' ' + TMCost.indice('clarte') : ''; }
  function rendre(m) {
    var p = panneau(m); if (!p) return;
    var st = ST[m], h = [], autre = m === 'claude' ? 'gpt' : 'claude';
    h.push('<p class="eq-muted">' + MOTEURS[m].nom + ' vérifie que le texte de la carte ne laisse aucune ambiguïté de règle. Il pose ses questions ; tu réponds (ou tu laisses vide : il tranche lui-même) ; puis il écrit le texte complet, le plus court et le plus clair possible.</p>');
    if (!carteEnCours()) h.push('<div class="eq-stale">Aucune carte en cours : ouvre ou crée une carte pour vérifier son texte.</div>');
    else if (st.sig && st.sig !== sig() && st.etape !== 'debut') h.push('<div class="eq-stale">La carte a changé depuis ces questions : elles portent sur l’ancienne version.</div>');
    if (st.busy) {
      h.push('<p class="cl-attente"><span class="as-spin"></span> ' + MOTEURS[m].nom + (st.etape === 'questions' ? ' écrit le texte complet…' : ' relit le texte de la carte…') + ' <button class="btn btn-g" type="button" data-cl="stop">Arrêter</button></p>');
    } else if (st.etape === 'debut') {
      h.push('<div class="mact" style="justify-content:flex-start"><button class="btn btn-p" type="button" data-cl="q"' + (carteEnCours() ? '' : ' disabled') + '>Vérifier la clarté du texte' + prix() + '</button></div>');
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
      h.push('<div class="mact" style="justify-content:flex-start;flex-wrap:wrap"><button class="btn btn-p" type="button" data-cl="t"' + (carteEnCours() ? '' : ' disabled') + '>' + (st.texte ? 'Réécrire le texte avec mes réponses' : 'Écrire le texte complet') + prix() + '</button>' +
        '<button class="btn btn-g" type="button" data-cl="q">Nouvelle relecture' + prix() + '</button></div>');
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
    return { type: 'object', additionalProperties: false, required: ['verdict', 'remarques', 'description', 'effets', 'choix'], properties: {
      verdict: { type: 'string', enum: VERDICTS_A }, remarques: t, description: t, effets: { type: 'array', items: t },
      choix: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['question', 'reponse'], properties: { question: t, reponse: t } } } } };
  }
  function consigneAvis() {
    return [
      'CLARTÉ DU TEXTE ("clarity") : relis le texte de la carte (la description entre parenthèses et les textes des cadres EFFET / ACTION), surtout quand ses icônes sont atypiques.',
      'Vérifie : le texte est-il cohérent avec les icônes posées ? assez clair (aucune ambiguïté de règle) ? assez court ? écrit dans le français officiel et l’esprit rédactionnel de Terraforming Mars (règles ci-dessous) ?',
      'Si le texte est bon : "verdict" = « clair », "remarques" = UNE ligne courte qui le dit, "description" = "", "effets" = [], "choix" = [].',
      'Sinon : "verdict" = « à revoir » ; "remarques" = 1 à 3 puces très courtes (ce qui ne va pas) ; "description" = le texte COMPLET de description que tu proposes (sans parenthèses autour), le plus court et le plus clair, sans changer l’effet de la carte ;',
      '"effets" = les textes des cadres EFFET / ACTION que tu proposes, dans l’ordre, chacun commençant par « Effet : » ou « Action : » ([] si la carte n’en a pas ou s’ils sont déjà bons) ;',
      '"choix" = chaque point ambigu que tu as tranché toi-même (question courte, ta réponse) : tu tranches toujours, tu ne poses jamais de question.',
      REGLES
    ].join('\n');
  }
  function nettoyerAvis(x) {
    if (!x || typeof x !== 'object') return null;
    var v = VERDICTS_A.indexOf(x.verdict) >= 0 ? x.verdict : '';
    if (!v) return null;
    return { verdict: v, remarques: String(x.remarques || ''), description: String(x.description || '').trim().replace(/^\(([\s\S]*)\)$/, '$1'),
      effets: (Array.isArray(x.effets) ? x.effets : []).map(String).filter(function (t) { return t.trim(); }),
      choix: (Array.isArray(x.choix) ? x.choix : []).filter(function (c) { return c && c.question; }).map(function (c) { return { question: String(c.question), reponse: String(c.reponse || '') }; }) };
  }
  // Relecture demandée à part (ancien avis sans cette section) : gardée par carte (texte de la carte) et par IA.
  var AV = { claude: null, gpt: null }, AVBUSY = { claude: false, gpt: false }, AVERR = { claude: '', gpt: '' };
  function avisCourant(cl, qui) {
    var c = nettoyerAvis(cl);
    if (c) return c;
    var a = AV[qui]; return a && a.sig === sig() ? a.cl : null;
  }
  function sectionAvis(cl, qui) {
    qui = MOTEURS[qui] ? qui : 'claude';
    var c = avisCourant(cl, qui), nom = MOTEURS[qui].nom, h = '<div class="eq-sec cl-sec" data-cl-sec="' + qui + '"><div class="eq-lab">✍️ Clarté du texte';
    if (!c) {
      h += '</div><p class="eq-muted">Cet avis ne relisait pas encore le texte de la carte.</p>';
      if (AVBUSY[qui]) h += '<p class="cl-attente"><span class="as-spin"></span> ' + nom + ' relit le texte de la carte…</p>';
      else h += '<div class="mact" style="justify-content:flex-start"><button class="btn btn-g" type="button" data-cla="verifier"' + (carteEnCours() ? '' : ' disabled') + '>Vérifier la clarté du texte' + prix() + '</button></div>';
      if (AVERR[qui]) h += '<div class="eq-status err">' + esc(AVERR[qui]) + '</div>';
      return h + '</div>';
    }
    var bon = c.verdict === 'clair' || (!c.description && !c.effets.length);
    h += ' <span class="eq-style ' + (bon ? 'good' : 'low') + '">' + (bon ? 'Texte clair' : 'À revoir') + '</span></div>';
    if (bon) return h + '<p>' + esc(c.remarques || 'Le texte est clair, court et écrit comme sur les cartes officielles.') + '</p></div>';
    if (c.remarques) h += '<p>' + esc(c.remarques) + '</p>';
    if (c.choix.length) h += '<div class="cl-choix"><div class="eq-lab">Ce que ' + nom + ' a tranché</div>' + c.choix.map(function (x) { return '<p><b>' + esc(x.question) + '</b> ' + esc(x.reponse) + '</p>'; }).join('') + '</div>';
    h += '<div class="cl-texte"><div class="eq-lab">Texte proposé</div>' + c.effets.map(function (x) { return '<p class="cl-eff">' + esc(x) + '</p>'; }).join('') +
      (c.description ? '<p class="cl-desc">(' + esc(c.description) + ')</p>' : '') + '</div>';
    h += '<div class="mact" style="justify-content:flex-start"><button class="btn btn-g" type="button" data-cla="copier">Copier</button>' +
      '<button class="btn btn-p" type="button" data-cla="poser"' + (carteEnCours() ? '' : ' disabled') + '>Mettre sur la carte</button><span class="cl-ok" aria-live="polite"></span></div>';
    return h + '</div>';
  }
  function majSection(qui, cl) {
    document.querySelectorAll('[data-cl-sec="' + qui + '"]').forEach(function (z) {
      var t = document.createElement('div'); t.innerHTML = sectionAvis(z._cl, qui); var n = t.firstChild;
      if (n) { n._cl = z._cl; z.replaceWith(n); brancherSection(n.parentNode, qui, n._cl); }
    });
    void cl;
  }
  function verifierAvis(qui) {
    if (AVBUSY[qui] || !carteEnCours()) return;
    var st = ST[qui];
    AVBUSY[qui] = true; AVERR[qui] = ''; st.abort = new AbortController(); majSection(qui);
    var s0 = sig(), j0 = window.TMErgo && TMErgo.jeuSig ? TMErgo.jeuSig() : s0;
    demandeAvis(qui).then(function (r) {
      var c = nettoyerAvis(r); if (!c) throw new Error('Réponse illisible, réessaie.');
      AV[qui] = { sig: s0, cl: c };
      try { if (window.TMAvisDernier && TMAvisDernier.completer) TMAvisDernier.completer(qui, 'clarity', c, [j0, s0]); } catch (e) { console.warn('[TM]', e); }
    }).catch(function (e) { if (!(e && e.name === 'AbortError')) AVERR[qui] = (e && e.message) || 'Erreur inconnue.'; })
      .then(function () { AVBUSY[qui] = false; st.abort = null; majSection(qui); });
  }
  function demandeAvis(m) {
    var c = contenuCarte(ST[m]), schema = { type: 'object', additionalProperties: false, required: ['clarity'], properties: { clarity: schemaAvis() } };
    var cons = 'Tu es rédacteur officiel des cartes Terraforming Mars en français. On te donne une carte (image et liste de ses calques).\n' + consigneAvis();
    var question = 'Relis le texte de cette carte (champ "clarity").';
    var lire = function (o) { return o && o.clarity; };
    if (m === 'gpt') {
      if (!window.TMAvisGPT || !TMAvisGPT.appelerJson) return Promise.reject(new Error('Le module ChatGPT n’est pas chargé.'));
      var contenu = [];
      if (c.b64) contenu.push({ type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + c.b64 } });
      contenu.push({ type: 'text', text: c.texte + '\n\n' + question });
      return TMAvisGPT.appelerJson(cons, contenu, schema, 'clarte_avis', 'clarte', ST[m].abort.signal).then(lire);
    }
    var sh = window.TMImport && TMImport.shared, key = window.TMImport ? TMImport.cle() : '';
    if (!sh || !key) return Promise.reject(new Error('Ajoute ta clé API Anthropic (⚙️ Paramètres → Clés API).'));
    var model = sh.models[lsGet(sh.lsModel)] ? lsGet(sh.lsModel) : 'claude-opus-5-5';
    var parts = [];
    if (c.b64) parts.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: c.b64 } });
    parts.push({ type: 'text', text: c.texte });
    return TMClaude.appeler({ key: key, model: model, maxTokens: 4000, effort: 'medium', signal: ST[m].abort.signal,
      system: function () { return cons; }, schema: function () { return schema; },
      content: function (avec) { return parts.concat([{ type: 'text', text: question + (avec ? '' : '\nRéponds uniquement en JSON conforme à ce schéma : ' + JSON.stringify(schema)) }]); } })
      .then(function (r) {
        if (!r.res.ok) throw TMErreurApi.erreur('claude', r.res.status, r.data);
        var c1 = sh.usageCost(model, r.data.usage); sh.addStats(c1); if (window.TMCost) TMCost.noter('clarte', c1);
        if (r.data.stop_reason === 'refusal') throw new Error('Claude a refusé de répondre.');
        var text = (r.data.content || []).filter(function (x) { return x.type === 'text'; }).map(function (x) { return x.text; }).join('');
        try { return lire(sh.extractJson(text)); } catch (e) { throw new Error('Réponse de Claude illisible. Réessaie.'); }
      });
  }
  // Branche les boutons des sections « Clarté du texte » d'une fenêtre d'avis. cl = champ « clarity » de l'avis affiché.
  function brancherSection(box, qui, cl) {
    if (!box) return;
    box.querySelectorAll('[data-cl-sec]').forEach(function (z) {
      var q = z.getAttribute('data-cl-sec'); if (qui && q !== qui) return;
      if (cl !== undefined) z._cl = cl;
      z.querySelectorAll('[data-cla]').forEach(function (b) {
        b.onclick = function (ev) {
          ev.preventDefault();
          var k = b.getAttribute('data-cla'), c = avisCourant(z._cl, q), ok = z.querySelector('.cl-ok');
          if (k === 'verifier') { verifierAvis(q); return; }
          if (!c) return;
          var t = { effets: c.effets, description: c.description };
          if (k === 'copier') {
            var tx = texteComplet(t);
            (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(tx) : Promise.reject()).then(function () { if (ok) ok.textContent = 'Copié.'; }, function () { if (ok) ok.textContent = 'Copie impossible : sélectionne le texte à la main.'; });
          } else if (k === 'poser') {
            if (carteEnCours() && poserTextes(t) && ok) ok.textContent = 'Texte mis sur la carte.';
          }
        };
      });
    });
  }

  return { brancher: brancher, onglet: onglet, ouvrir: ouvrir, ouvrirAvec: ouvrirAvec, REGLES: REGLES,
    schemaAvis: schemaAvis, consigneAvis: consigneAvis, nettoyerAvis: nettoyerAvis, section: sectionAvis, brancherSection: brancherSection, etat: function (m) { return ST[m || 'claude']; },
    mettreSurCarte: mettreSurCarte, poserTextes: poserTextes, zonesTexte: zonesTexte, SCHEMA_Q: SCHEMA_Q, SCHEMA_T: SCHEMA_T };
})();
