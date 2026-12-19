// Point 41 (habillage 4, 19 décembre) : onglet « Clarté du texte » dans l'« Avis Claude » ET l'« Avis ChatGPT ».
// Fonctionnement en dialogue :
//   1. l'IA lit la carte et liste les ambiguïtés du texte sous forme de QUESTIONS, avec sa proposition de réponse ;
//   2. sous chaque question, une case pour la réponse de Julien (vide = l'IA tranche elle-même et dit ce qu'elle a choisi) ;
//   3. l'IA écrit le texte COMPLET de la carte (toute la description, y compris les parties déjà claires), dans la
//      formulation officielle la plus courte et la plus claire ; « Copier » et « Mettre sur la carte » (remplace tout d'un coup).
// Les deux demandes sont payantes (bouton orange, prix en bas à droite : TMCost 'clarte').
// Le générateur (points 52 à 54) peut ouvrir l'onglet avec ses propres questions : TMClarte.ouvrirAvec(moteur, questions).
// Rien n'est enregistré dans la carte (RAW inchangé) : seul le texte posé par « Mettre sur la carte » l'est, comme un texte tapé.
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
  function panneau(m) { var o = document.getElementById(MOTEURS[m].overlay); return o && o.querySelector('.cl-panneau'); }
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
          document.getElementById(MOTEURS[m].overlay).classList.add('hidden');
          ouvrir(autre);
        }
      };
    });
    p.querySelectorAll('textarea[data-q]').forEach(function (ta) { ta.oninput = function () { var q = st.questions[+ta.dataset.q]; if (q) q.reponse = ta.value; }; });
  }

  // ---------- Onglets dans les deux fenêtres ----------
  function brancher(o, m) {
    if (typeof o === 'string') o = document.getElementById(o);
    if (!o || o.querySelector('.cl-onglets')) return;
    var modal = o.querySelector('.modal'), h3 = modal && modal.querySelector('h3'); if (!h3) return;
    var bar = document.createElement('div'); bar.className = 'cl-onglets';
    bar.innerHTML = '<button type="button" data-o="avis" class="on">Avis</button><button type="button" data-o="clarte">Clarté du texte</button>';
    h3.insertAdjacentElement('afterend', bar);
    var pan = document.createElement('div'); pan.className = 'cl-panneau'; pan.id = 'cl-' + m;
    var act = modal.querySelector(':scope > .mact');
    modal.insertBefore(pan, act || null);
    bar.querySelectorAll('button').forEach(function (b) { b.onclick = function () { onglet(o, b.dataset.o); }; });
  }
  function onglet(o, nom) {
    if (typeof o === 'string') o = document.getElementById(o);
    if (!o) return;
    var modal = o.querySelector('.modal'), bar = o.querySelector('.cl-onglets'); if (!bar) return;
    modal.classList.toggle('cl-on', nom === 'clarte');
    bar.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.o === nom); });
    if (nom === 'clarte') rendre(o.id === 'gpt-overlay' ? 'gpt' : 'claude');
  }
  function ouvrir(m) {
    m = MOTEURS[m] ? m : 'claude';
    if (m === 'gpt') { if (!window.TMAvisGPT) return; TMAvisGPT.fenetre(); }
    else { if (!TB()) return; TB().open({ clarte: true }); }
    brancher(MOTEURS[m].overlay, m);
    onglet(MOTEURS[m].overlay, 'clarte');
  }
  // Le générateur ouvre l'onglet avec ses propres questions (réponses vides : l'IA proposera).
  function ouvrirAvec(m, questions) {
    m = MOTEURS[m] ? m : 'claude';
    var st = ST[m];
    st.questions = (questions || []).filter(function (q) { return q && q.question; }).map(function (q) { return { question: String(q.question), proposition: String(q.proposition || ''), reponse: '' }; });
    st.etape = 'questions'; st.texte = null; st.verdict = 'ambigu'; st.resume = ''; st.erreur = ''; st.sig = sig(); st.source = 'generateur';
    ouvrir(m);
  }
  function init() {
    brancher('eq-overlay', 'claude');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  return { brancher: brancher, onglet: onglet, ouvrir: ouvrir, ouvrirAvec: ouvrirAvec, REGLES: REGLES, etat: function (m) { return ST[m || 'claude']; },
    mettreSurCarte: mettreSurCarte, poserTextes: poserTextes, zonesTexte: zonesTexte, SCHEMA_Q: SCHEMA_Q, SCHEMA_T: SCHEMA_T };
})();
