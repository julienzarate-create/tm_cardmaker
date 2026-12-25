// Point 141 (14 décembre) : « Avis ChatGPT » sur l'équilibrage de la carte en cours.
// Deux avis, deux angles :
//  - « Avis Claude » (js/equilibrage.js) : l'analyste chiffré (barème, valeur en M€, verdict, corrections chiffrées) ;
//  - « Avis ChatGPT » (ici) : un joueur professionnel à la table, qui donne SON avis (différent, jamais recopié).
// Point 157 (14 décembre) : même présentation que l'« Avis Claude » (mêmes sections, même mise en page : image de la carte à
// gauche, avis à droite) : nom et style, résumé, avis sur le résultat du site, En partie, Composition, Idées, Effets
// uniques, Action ou effet, Propositions.
// Point 162 (14 décembre) : avis INDÉPENDANT : ChatGPT ne reçoit plus l'avis de Claude (plus de « Avec Claude : je suis
// d'accord… »), seulement la carte, son image et le résultat du site.
// Point 163 : section « Iconographie » (cohérence icônes ↔ texte, proposition, « Proposer une solution » : js/icone-proposee.js).
// L'avis est gardé : « Revoir l'avis ChatGPT » le rouvre sans nouvel appel. Même clé OpenAI que les illustrations.
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function TB() { return window.TMBalance; }
  function IMG() { return window.TMAssist && TMAssist.img; }
  // « chat-latest » = le modèle utilisé dans ChatGPT (documentation OpenAI : Chat Completions, sorties structurées, images).
  var MODELE = 'chat-latest', PRIX = { entree: 5, sortie: 30 };   // $ par million de jetons
  var st = { busy: false, res: null, sig: null, when: 0, error: null, abort: null };

  function sig() { try { return TB() && TB().hasCardInProgress() ? TMErgo.jeuSig() : ''; } catch (e) { return ''; } }
  function perime() { try { return !!st.res && (TB().hasCardInProgress() ? !TMErgo.memeJeu(st.sig, TB().currentCardText) : !!st.sig); } catch (e) { return true; } }
  function notify() { try { document.dispatchEvent(new CustomEvent('tm-balance-state')); } catch (e) { console.warn("[TM]", e); } }
  // Point 182 (habillage 13) : l'avis est rattaché à SA carte (fiche de « Mes cartes ») : jamais affiché sur une autre carte.
  function carteId() { try { return window.TMCartes && TMCartes.courante ? (TMCartes.courante() || '') : ''; } catch (e) { return ''; } }
  function autre() { return !!(st.res && (st.carte || '') !== carteId()); }
  // Point 198 (habillage 16) : sur une carte sans avis en mémoire, on reprend son dernier avis gardé (Mes cartes, RAW).
  function reprendre() {
    if (st.busy || !window.TMAvisDernier) return;
    if (st.res && !autre()) return;
    var d = TMAvisDernier.lire('gpt'); if (!d) return;
    st.res = d.res; st.sig = d.sig; st.carte = TMAvisDernier.carteId(); st.when = d.when; st.apercu = null; st.error = null; st.vu = true;
  }
  function revoir() { reprendre(); if (st.res && !autre()) montrer(); }
  function etat() { try { reprendre(); } catch (e) { console.warn('[TM]', e); } var a = autre(); return { busy: st.busy, has: !!st.res && !a, stale: !a && perime(), error: a ? null : st.error, when: st.when, vu: !!st.vu }; }

  function chaine() { return { type: 'string' }; }
  // Points 166 à 168 (15 décembre) : avis synthétique en 4 sections (js/avis-synthese.js), même plan que l'« Avis Claude ».
  // Les anciens champs (siteOpinion, timing…) ne sont plus demandés ; un ancien avis encore ouvert s'affiche comme avant.
  var SCHEMA = { type: 'object', additionalProperties: false,
    required: ['name', 'synthese', 'engine', 'iconography', 'proposals'],
    properties: {
      name: chaine(),
      synthese: window.TMSynthese ? TMSynthese.schema() : { type: 'object', additionalProperties: false, required: [], properties: {} },
      engine: chaine(),
      iconography: window.TMIcone ? TMIcone.schema() : { type: 'object', additionalProperties: false, required: [], properties: {} },
      proposals: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['label', 'why'], properties: { label: chaine(), why: chaine() } } }
    } };

  // Point 214 (habillage 17) : section « Clarté du texte » (js/clarte-texte.js, chargé après ce fichier) ajoutée au schéma
  // au moment de l'appel.
  function schemaAvis() {
    if (!window.TMClarte || !TMClarte.schemaAvis) return SCHEMA;
    var s = JSON.parse(JSON.stringify(SCHEMA)); s.properties.clarity = TMClarte.schemaAvis(); s.required = s.required.slice(0, -1).concat(['clarity', 'proposals']);
    return s;
  }
  function consigne() {
    return [
      'Tu es un joueur professionnel de Terraforming Mars (des milliers de parties, tournois, toutes les extensions en boîte : base, Vénus, Colonies, Prélude 1 et 2, Turmoil, Promo).',
      'Un créateur de cartes te montre sa carte, inventée par lui. Tu donnes TON avis de joueur, à la première personne (« je la prendrais… »), franc, concret, en français simple, sans jargon d’informaticien, en puces très courtes.',
      'Ton avis est le tien, de joueur : situations de jeu réelles, combos, abus, comparaison avec des cartes officielles, plaisir de jeu. Ne refais pas le calcul du barème ligne par ligne.',
      '"name" : le nom de la carte tel qu’écrit dessus.',
      window.TMSynthese ? TMSynthese.consigne() : '',
      '"engine" : si la carte a une action ou un effet, combien de fois je l’utilise vraiment en partie et ce que ça rapporte, en une ligne ; sinon vide.',
      '"proposals" : 1 à 3 changements concrets que je ferais (label = le changement en 4 à 10 mots, why = pourquoi, une ligne de 12 mots au plus).',
      window.TMIcone ? TMIcone.consigne() : '',
      window.TMClarte ? TMClarte.consigneAvis() : '',
      'Règles : ne parle jamais de toi comme d’une IA ; pas de nom de marque autre que celles du jeu ; sois honnête même si la carte est mauvaise.'
    ].join('\n');
  }

  function lancer() {
    var a = IMG(), tb = TB(); if (!a || !tb || st.busy) return;
    var key = a.keyOai();
    if (!key) { a.openKeys(); st.error = 'Ajoute ta clé API OpenAI dans ⚙️ Paramètres → Clés API (la même que pour les illustrations).'; notify(); return; }
    if (!tb.hasCardInProgress()) { st.error = 'Aucune carte en cours.'; notify(); return; }
    var txt = tb.currentCardText(), sum = '', proches = '', ch = window.TMProches ? TMProches.trois() : null;
    try { sum = tb.siteSummary(); } catch (e) { console.warn("[TM]", e); }
    try {
      var inp = window.TMErgo && TMErgo.balanceInput ? TMErgo.balanceInput() : null;
      if (inp && inp.r) proches = (window.TMProches ? TMProches.liste(inp.r) : []).slice(0, 9).map(function (o) { return o.c.f || o.c.n; }).join(', ');
    } catch (e) { console.warn("[TM]", e); }
    var texte = txt + (sum ? '\n\n' + sum : '') + (TMErgo.notePrerequis ? '\n\n' + TMErgo.notePrerequis() : '') + (proches ? '\n\nCartes officielles proches selon le site : ' + proches + '.' : '') + (ch ? '\n\n' + TMProches.consigneProches(ch) : '');
    var contenu = [{ type: 'text', text: 'Voici ma carte. Qu’en penses-tu, en joueur ?\n\n' + texte + (window.TMClarte ? '\n\n' + TMClarte.lexique() : '') }];
    var apercu = null;
    try { var b64 = tb.currentCardB64(); if (b64) { apercu = 'data:image/jpeg;base64,' + b64; contenu.push({ type: 'image_url', image_url: { url: apercu } }); } } catch (e) { console.warn("[TM]", e); }
    var corps = { model: MODELE, messages: [{ role: 'system', content: consigne() }, { role: 'user', content: contenu }],
      response_format: { type: 'json_schema', json_schema: { name: 'avis_joueur', strict: true, schema: schemaAvis() } } };
    st.busy = true; st.error = null; st.abort = new AbortController();
    var s0 = sig(), c0 = carteId();
    notify();
    fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', signal: st.abort.signal, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key }, body: JSON.stringify(corps) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { res: r, d: d }; }); })
      .then(function (r) {
        if (!r.res.ok) {
          var m = (r.d && r.d.error && r.d.error.message) || ('erreur ' + r.res.status);
          throw TMErreurApi.erreur('openai', r.res.status, r.d);   // point 299 (m reste pour les anciens journaux)
        }
        var u = r.d.usage || {}, cout = ((u.prompt_tokens || 0) * PRIX.entree + (u.completion_tokens || 0) * PRIX.sortie) / 1e6;
        if (window.TMCost) TMCost.noter('avis_chatgpt', cout);
        var msg = ((r.d.choices || [])[0] || {}).message || {};
        if (msg.refusal) throw new Error('ChatGPT a refusé de donner son avis.');
        var o; try { o = JSON.parse(msg.content || ''); } catch (e) { throw new Error('Réponse de ChatGPT illisible. Réessaie.'); }
        if (window.TMProches) TMProches.completer(o.synthese, ch);   // points 325 et 339
        st.res = o; st.sig = s0; st.carte = c0; st.when = Date.now(); st.apercu = apercu; st.busy = false; st.abort = null;
        st.vu = false;
        if (window.TMAvisDernier) TMAvisDernier.garder('gpt', c0, { res: o, sig: s0, when: st.when });   // point 198
        // Point 243 (16 décembre) : l'avis se charge en arrière-plan, comme l'« Avis Claude » ; on clique pour le voir.
        notify();
      })
      .catch(function (e) {
        st.busy = false; st.abort = null;
        if (e && e.name === 'AbortError') { st.error = null; notify(); return; }
        var m = (e && e.message) || String(e);
        if (/Failed to fetch|NetworkError|Load failed/i.test(m)) m = 'Connexion impossible à l’API OpenAI (réseau ou blocage du navigateur).';
        st.error = m; notify();
      });
  }
  function annuler() { if (st.abort) st.abort.abort(); }

  // ---------- Fenêtre (point 157 : même mise en page que l'« Avis Claude ») ----------
  function bati() {
    if ($('gpt-overlay')) return;
    var o = document.createElement('div');
    o.id = 'gpt-overlay'; o.className = 'overlay hidden';
    o.innerHTML = '<div class="modal"><h3>Avis ChatGPT <small class="tm-sous-titre">joueur pro à la table</small></h3>' +
      '<div class="eq-layout no-prev" id="gpt-layout"><div id="gpt-preview"></div><div id="gpt-body"></div></div>' +
      '<div class="mact"><button class="btn btn-g" type="button" id="gpt-redo"></button><button class="btn btn-p" type="button" id="gpt-close">Fermer</button></div></div>';
    document.body.appendChild(o);
    var css = document.createElement('style');
    css.textContent = '#gpt-overlay { z-index: 1100; } #gpt-overlay .modal { width: min(1180px, 96vw); max-height: 94vh; overflow-y: auto; }' +
      '#gpt-layout.no-prev #gpt-preview { display: none; } #gpt-preview { position: sticky; top: 0; }' +
      '#gpt-preview img { width: 100%; height: auto; border-radius: 10px; box-shadow: 0 4px 24px rgba(0,0,0,0.6); display: block; }' +
      '@media (max-width: 760px) { #gpt-preview { position: static; max-width: 300px; margin: 0 auto; } }';
    document.head.appendChild(css);
    $('gpt-close').onclick = function () { o.classList.add('hidden'); };
    $('gpt-redo').onclick = function () { o.classList.add('hidden'); lancer(); };
  }
  var STYLE_FR = { atypique: ['Atypique', 'good'], originale: ['Originale', 'good'], classique: ['Classique', 'mid'], banale: ['Banale', 'low'] };
  function para(t, lab) { return t ? '<p>' + (lab ? '<b>' + lab + ' :</b> ' : '') + esc(t) + '</p>' : ''; }
  function sec(lab, html) { return html ? '<div class="eq-sec"><div class="eq-lab">' + lab + '</div>' + html + '</div>' : ''; }
  function montrer() {
    if (!st.res || autre()) return;
    bati();
    var r = st.res, h = [];
    if (perime()) h.push('<div class="eq-stale">⚠️ La carte a changé depuis cet avis' + (st.when ? ' (' + new Date(st.when).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + ')' : '') + ' : il porte sur l’ancienne version.</div>');
    h.push('<div class="eq-claude">');
    if (r.synthese && window.TMSynthese) {
      h.push(TMSynthese.html(r.synthese, { nom: r.name, image: !!st.apercu, appliquer: true, proche: true, source: 'gpt',
        extra: { jouer: r.engine ? '<p class="eq-muted"><b>Action ou effet :</b> ' + esc(r.engine) + '</p>' : '' },
        apres: (window.TMIcone ? TMIcone.section(r.iconography, 'gpt') : '') + (window.TMClarte ? TMClarte.section(r.clarity, 'gpt') : '') }));
    } else {
    h.push('<div class="eq-claude-head">' + esc(r.name || 'Carte sans nom') + (r.style && STYLE_FR[r.style] ? ' <span class="eq-style ' + STYLE_FR[r.style][1] + '">' + STYLE_FR[r.style][0] + '</span>' : '') + '</div>');
    if (r.explanation) h.push('<p class="eq-claude-sum">' + esc(r.explanation) + '</p>');
    h.push(sec('🧮 Mon avis sur le résultat du site', para(r.siteOpinion)));
    h.push(sec('🏆 En partie (regard de joueur expert)', para(r.timing, 'Quand la jouer') + para(r.strong, 'Très forte quand') + para(r.weak, 'Faible quand') + para(r.risks, 'Risques') + para(r.variance, 'Variance')));
    h.push(sec('🎨 Composition', para(r.originality, 'Originalité') + para(r.interest, 'Intérêt')));
    h.push(sec('💡 Idées pour la carte', para(r.add, 'À ajouter') + para(r.remove, 'À enlever')));
    h.push(sec('✨ Effets uniques : place dans le jeu', para(r.unique)));
    h.push(sec('⚙️ Action ou effet', para(r.engine)));
    if (window.TMIcone) h.push(TMIcone.section(r.iconography, 'gpt'));
    if (window.TMClarte) h.push(TMClarte.section(r.clarity, 'gpt'));   // point 214
    }
    h.push('</div>');
    var props = (r.proposals || []).filter(function (p) { return p && (p.label || p.why); });
    if (props.length) h.push(sec('Propositions', props.map(function (p) { return '<div class="eq-prop"><b>' + esc(p.label) + '</b><br><span class="eq-muted">' + esc(p.why) + '</span><br><span class="eq-muted">Idée à faire à la main.</span></div>'; }).join('')));
    $('gpt-body').innerHTML = h.join('');
    TMProches.lier($('gpt-body').querySelector('.eq-claude'), r.synthese);
    if (window.TMIcone) TMIcone.brancher($('gpt-body'));
    if (window.TMClarte) TMClarte.brancherSection($('gpt-body'), 'gpt', r.clarity);
    var pv = $('gpt-preview'), lay = $('gpt-layout');
    pv.innerHTML = '';
    if (st.apercu) { var im = new Image(); im.src = st.apercu; im.alt = 'Carte analysée'; pv.appendChild(im); lay.classList.remove('no-prev'); } else lay.classList.add('no-prev');
    $('gpt-redo').innerHTML = '🔄 Nouvel avis' + (window.TMCost ? ' ' + TMCost.indice('avis_chatgpt') : '');
    $('gpt-redo').style.display = perime() ? '' : 'none';   // point 244 : seulement si la carte a changé
    // Point 166 (habillage 10) : fenêtre rangée sur le côté, la carte reste visible et suit en direct.
    $('gpt-overlay').classList.add('tm-cote');
    $('gpt-overlay').classList.remove('hidden');
    if (!st.vu) { st.vu = true; notify(); }   // point 246 : « Revoir » seulement après une première consultation
  }

  // Point 41 (habillage 4) : un appel ChatGPT à réponse JSON imposée (onglet « Clarté du texte », js/clarte-texte.js).
  // contenu = contenu du message (texte, images) ; renvoie l'objet lu. genre = rubrique des dépenses (TMCost).
  function appelerJson(consigneTxt, contenu, schema, nom, genre, signal) {
    var a = IMG(), key = a && a.keyOai();
    if (!key) { if (a) a.openKeys(); return Promise.reject(new Error('Ajoute ta clé API OpenAI dans ⚙️ Paramètres → Clés API.')); }
    var corps = { model: MODELE, messages: [{ role: 'system', content: consigneTxt }, { role: 'user', content: contenu }],
      response_format: { type: 'json_schema', json_schema: { name: nom, strict: true, schema: schema } } };
    return fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', signal: signal, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key }, body: JSON.stringify(corps) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { res: r, d: d }; }); })
      .then(function (r) {
        if (!r.res.ok) throw TMErreurApi.erreur('openai', r.res.status, r.d);
        var u = r.d.usage || {}, cout = ((u.prompt_tokens || 0) * PRIX.entree + (u.completion_tokens || 0) * PRIX.sortie) / 1e6;
        if (window.TMCost) TMCost.noter(genre || 'autre', cout);
        var msg = ((r.d.choices || [])[0] || {}).message || {};
        if (msg.refusal) throw new Error('ChatGPT a refusé de répondre.');
        try { return JSON.parse(msg.content || ''); } catch (e) { throw new Error('Réponse de ChatGPT illisible. Réessaie.'); }
      });
  }
  // Point 41 : la fenêtre s'ouvre aussi sans avis (pour l'onglet « Clarté du texte »).
  function fenetre() {
    bati();
    if (st.res && !autre()) { montrer(); return; }
    $('gpt-body').innerHTML = '<p class="eq-muted">Pas encore d’avis de ChatGPT sur cette carte : clique sur « Avis ChatGPT » dans la colonne de droite.</p>';
    $('gpt-layout').classList.add('no-prev'); $('gpt-redo').style.display = 'none';
    $('gpt-overlay').classList.remove('hidden');
  }

  // Point 166 : changement fait par un bouton « Appliquer » de cet avis : l'avis reste valable.
  document.addEventListener('tm-avis-applique', function (ev) {
    if (!ev.detail || ev.detail.source !== 'gpt' || !st.res) return;
    st.sig = sig();
    if (ev.detail.memeJeu && window.TMAvisDernier) TMAvisDernier.garder('gpt', st.carte, { res: st.res, sig: st.sig, when: st.when });
    var o = $('gpt-overlay'); if (o && !o.classList.contains('hidden')) try { montrer(); } catch (e) { console.warn('[TM]', e); }
  });
  window.TMAvisGPT = { lancer: lancer, revoir: revoir, annuler: annuler, montrer: montrer, etat: etat, avis: function () { return st.res && !autre() ? st.res : null; }, consigne: consigne, schema: SCHEMA, schemaAvis: schemaAvis, modele: MODELE, appelerJson: appelerJson, fenetre: fenetre };
})();
