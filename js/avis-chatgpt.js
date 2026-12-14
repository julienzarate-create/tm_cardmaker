// Point 141 (14 décembre) : « Avis ChatGPT » sur l'équilibrage de la carte en cours.
// Deux avis, deux angles :
//  - « Avis Claude » (js/equilibrage.js) : l'analyste chiffré (barème, valeur en M€, verdict, corrections chiffrées) ;
//  - « Avis ChatGPT » (ici) : un joueur professionnel à la table, qui donne SON avis (différent, jamais recopié).
// Point 157 (14 décembre) : même présentation que l'« Avis Claude » (mêmes sections, même mise en page : image de la carte à
// gauche, avis à droite) : nom et style, résumé, avis sur le résultat du site, En partie, Composition, Idées, Effets
// uniques, Action ou effet, Propositions.
// Si un avis de Claude existe sur cette carte, ChatGPT le reçoit et commence par dire s'il est d'accord ou pas, et pourquoi.
// L'avis est gardé : « Revoir l'avis ChatGPT » le rouvre sans nouvel appel. Même clé OpenAI que les illustrations.
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function TB() { return window.TMBalance; }
  function IMG() { return window.TMAssist && TMAssist.img; }
  // « chat-latest » = le modèle utilisé dans ChatGPT (documentation OpenAI : Chat Completions, sorties structurées, images).
  var MODELE = 'chat-latest', PRIX = { entree: 5, sortie: 30 };   // $ par million de jetons
  var st = { busy: false, res: null, sig: null, when: 0, error: null, abort: null, avecClaude: false };

  function sig() { try { return TB() && TB().hasCardInProgress() ? TB().currentCardText() : ''; } catch (e) { return ''; } }
  function notify() { try { document.dispatchEvent(new CustomEvent('tm-balance-state')); } catch (e) {} }
  function etat() { return { busy: st.busy, has: !!st.res, stale: !!(st.res && st.sig !== sig()), error: st.error, when: st.when }; }

  function chaine() { return { type: 'string' }; }
  var SCHEMA = { type: 'object', additionalProperties: false,
    required: ['accordClaude', 'pourquoiAccord', 'name', 'style', 'explanation', 'siteOpinion', 'timing', 'strong', 'weak', 'risks', 'variance',
      'originality', 'interest', 'add', 'remove', 'unique', 'engine', 'proposals'],
    properties: {
      accordClaude: { type: 'string', enum: ['d’accord', 'pas d’accord', 'en partie d’accord', 'sans avis de Claude'] },
      pourquoiAccord: chaine(), name: chaine(),
      style: { type: 'string', enum: ['atypique', 'originale', 'classique', 'banale'] },
      explanation: chaine(), siteOpinion: chaine(), timing: chaine(), strong: chaine(), weak: chaine(), risks: chaine(), variance: chaine(),
      originality: chaine(), interest: chaine(), add: chaine(), remove: chaine(), unique: chaine(), engine: chaine(),
      proposals: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['label', 'why'], properties: { label: chaine(), why: chaine() } } }
    } };

  function consigne(avisClaude) {
    return [
      'Tu es un joueur professionnel de Terraforming Mars (des milliers de parties, tournois, toutes les extensions en boîte : base, Vénus, Colonies, Prélude 1 et 2, Turmoil, Promo).',
      'Un créateur de cartes te montre sa carte, inventée par lui. Tu donnes TON avis de joueur, à la première personne (« je la prendrais… »), franc, concret, en français simple, sans jargon d’informaticien.',
      'Ton avis doit être le tien : ne recopie pas celui de Claude, cherche ce qu’il n’a pas vu (situations de jeu réelles, combos, abus, comparaison avec des cartes officielles, plaisir de jeu). Ne refais pas le calcul du barème ligne par ligne.',
      avisClaude ? 'Claude (un autre analyste) a déjà donné son avis, ci-dessous. Dis si tu es « d’accord », « pas d’accord » ou « en partie d’accord » avec lui (champ accordClaude) et pourquoi en 2 ou 3 phrases (pourquoiAccord).' :
        'Il n’y a pas d’avis de Claude : accordClaude = « sans avis de Claude » et pourquoiAccord vide.',
      'Champs (en français, 1 à 4 phrases chacun, vide s’il n’y a rien à dire) :',
      '"name" : le nom de la carte tel qu’écrit dessus. "style" : atypique, originale, classique ou banale.',
      '"explanation" : ton verdict de joueur en 2 ou 3 phrases (je la prends souvent, parfois, jamais ; trop forte, juste, trop faible).',
      '"siteOpinion" : le RÉSULTAT DU SITE est donné avec la carte (ex. « équilibrée, écart +1 M€ ») : es-tu d’accord ? Compare avec 1 ou 2 cartes officielles proches (nom français si tu le connais, sinon anglais).',
      '"timing" : quand je la joue (génération, situation) et ce qui me la fait garder ou défausser au draft. "strong" : quand elle est très forte (combos avec des cartes ou corporations OFFICIELLES nommées). "weak" : quand elle est faible ou injouable. "risks" : comment un joueur malin pourrait en abuser, ou ce qui peut mal tourner. "variance" : stable ou forte variance, avec le meilleur et le pire cas.',
      '"originality" : est-elle originale ou déjà vue. "interest" : est-elle amusante à jouer (choix, tension, moment fort) ou plate.',
      '"add" : ce que j’ajouterais. "remove" : ce que j’enlèverais. "unique" : si un effet n’existe sur aucune carte officielle, sa place dans le jeu ; sinon vide. "engine" : si la carte a une action ou un effet, combien de fois je l’utilise vraiment en partie et ce que ça rapporte ; sinon vide.',
      '"proposals" : 1 à 3 changements concrets que je ferais (label = le changement en quelques mots, why = pourquoi).',
      'Règles : ne parle jamais de toi comme d’une IA ; pas de nom de marque autre que celles du jeu ; sois honnête même si la carte est mauvaise.'
    ].join('\n') + (avisClaude ? '\n\nAVIS DE CLAUDE :\n' + avisClaude : '');
  }

  function lancer() {
    var a = IMG(), tb = TB(); if (!a || !tb || st.busy) return;
    var key = a.keyOai();
    if (!key) { a.openKeys(); st.error = 'Ajoute ta clé API OpenAI dans ⚙️ Paramètres → Clés API (la même que pour les illustrations).'; notify(); return; }
    if (!tb.hasCardInProgress()) { st.error = 'Aucune carte en cours.'; notify(); return; }
    var avisClaude = '';
    try { var b = tb.bgState(); if (b.has && !b.stale) avisClaude = tb.claudeSummary(); } catch (e) { avisClaude = ''; }
    var txt = tb.currentCardText(), sum = '', proches = '';
    try { sum = tb.siteSummary(); } catch (e) {}
    try {
      var inp = window.TMErgo && TMErgo.balanceInput ? TMErgo.balanceInput() : null;
      if (inp && inp.r) proches = (tb.similar(inp.r, 5) || []).map(function (o) { return o.c.f || o.c.n; }).join(', ');
    } catch (e) {}
    var texte = txt + (sum ? '\n\n' + sum : '') + (proches ? '\n\nCartes officielles proches selon le site : ' + proches + '.' : '');
    var contenu = [{ type: 'text', text: 'Voici ma carte. Qu’en penses-tu, en joueur ?\n\n' + texte }];
    var apercu = null;
    try { var b64 = tb.currentCardB64(); if (b64) { apercu = 'data:image/jpeg;base64,' + b64; contenu.push({ type: 'image_url', image_url: { url: apercu } }); } } catch (e) {}
    var corps = { model: MODELE, messages: [{ role: 'system', content: consigne(avisClaude) }, { role: 'user', content: contenu }],
      response_format: { type: 'json_schema', json_schema: { name: 'avis_joueur', strict: true, schema: SCHEMA } } };
    st.busy = true; st.error = null; st.abort = new AbortController();
    var s0 = sig(), avec = !!avisClaude;
    notify();
    fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', signal: st.abort.signal, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key }, body: JSON.stringify(corps) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { res: r, d: d }; }); })
      .then(function (r) {
        if (!r.res.ok) {
          var m = (r.d && r.d.error && r.d.error.message) || ('erreur ' + r.res.status);
          throw new Error(r.res.status === 401 ? 'Clé OpenAI refusée.' : r.res.status === 429 ? 'Limite ou crédit OpenAI atteint.' : 'OpenAI a refusé la demande (erreur ' + r.res.status + ' : ' + m + ').');
        }
        var u = r.d.usage || {}, cout = ((u.prompt_tokens || 0) * PRIX.entree + (u.completion_tokens || 0) * PRIX.sortie) / 1e6;
        if (window.TMCost) TMCost.noter('avis_chatgpt', cout);
        var msg = ((r.d.choices || [])[0] || {}).message || {};
        if (msg.refusal) throw new Error('ChatGPT a refusé de donner son avis.');
        var o; try { o = JSON.parse(msg.content || ''); } catch (e) { throw new Error('Réponse de ChatGPT illisible. Réessaie.'); }
        st.res = o; st.sig = s0; st.when = Date.now(); st.avecClaude = avec; st.apercu = apercu; st.busy = false; st.abort = null;
        notify(); montrer();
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
    o.innerHTML = '<div class="modal"><h3>🎲 AVIS DE CHATGPT (JOUEUR PRO À LA TABLE)</h3>' +
      '<div class="eq-layout no-prev" id="gpt-layout"><div id="gpt-preview"></div><div id="gpt-body"></div></div>' +
      '<div class="mact"><button class="btn btn-g" type="button" id="gpt-redo"></button><button class="btn btn-p" type="button" id="gpt-close">Fermer</button></div></div>';
    document.body.appendChild(o);
    var css = document.createElement('style');
    css.textContent = '#gpt-overlay { z-index: 1100; } #gpt-overlay .modal { width: min(1180px, 96vw); max-height: 94vh; overflow-y: auto; }' +
      '#gpt-layout.no-prev #gpt-preview { display: none; } #gpt-preview { position: sticky; top: 0; }' +
      '#gpt-preview img { width: 100%; height: auto; border-radius: 10px; box-shadow: 0 4px 24px rgba(0,0,0,0.6); display: block; }' +
      '@media (max-width: 760px) { #gpt-preview { position: static; max-width: 300px; margin: 0 auto; } }' +
      '.gpt-accord { padding: 8px 10px; border-radius: 6px; margin: 8px 0; border: 1px solid var(--border); font-size: 12px; } .gpt-accord p { margin: 4px 0 0; line-height: 1.45; }' +
      '.gpt-accord.ok { background: #12301a; } .gpt-accord.ko { background: #3a1a12; } .gpt-accord.mid { background: #3a2a0a; }';
    document.head.appendChild(css);
    $('gpt-close').onclick = function () { o.classList.add('hidden'); };
    $('gpt-redo').onclick = function () { o.classList.add('hidden'); lancer(); };
  }
  var STYLE_FR = { atypique: ['Atypique', 'good'], originale: ['Originale', 'good'], classique: ['Classique', 'mid'], banale: ['Banale', 'low'] };
  function para(t, lab) { return t ? '<p>' + (lab ? '<b>' + lab + ' :</b> ' : '') + esc(t) + '</p>' : ''; }
  function sec(lab, html) { return html ? '<div class="eq-sec"><div class="eq-lab">' + lab + '</div>' + html + '</div>' : ''; }
  function montrer() {
    if (!st.res) return;
    bati();
    var r = st.res, h = [];
    if (st.sig !== sig()) h.push('<div class="eq-stale">⚠️ La carte a changé depuis cet avis' + (st.when ? ' (' + new Date(st.when).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + ')' : '') + ' : il porte sur l’ancienne version.</div>');
    h.push('<div class="eq-claude">');
    h.push('<div class="eq-claude-head">' + esc(r.name || 'Carte sans nom') + (r.style && STYLE_FR[r.style] ? ' <span class="eq-style ' + STYLE_FR[r.style][1] + '">' + STYLE_FR[r.style][0] + '</span>' : '') + '</div>');
    if (r.explanation) h.push('<p class="eq-claude-sum">' + esc(r.explanation) + '</p>');
    if (st.avecClaude && r.accordClaude && r.accordClaude !== 'sans avis de Claude') {
      var cl = /pas/.test(r.accordClaude) ? 'ko' : /partie/.test(r.accordClaude) ? 'mid' : 'ok';
      h.push('<div class="gpt-accord ' + cl + '"><b>Avec Claude : je suis ' + esc(r.accordClaude) + '.</b>' + para(r.pourquoiAccord) + '</div>');
    }
    h.push(sec('🧮 Mon avis sur le résultat du site', para(r.siteOpinion)));
    h.push(sec('🏆 En partie (regard de joueur expert)', para(r.timing, 'Quand la jouer') + para(r.strong, 'Très forte quand') + para(r.weak, 'Faible quand') + para(r.risks, 'Risques') + para(r.variance, 'Variance')));
    h.push(sec('🎨 Composition', para(r.originality, 'Originalité') + para(r.interest, 'Intérêt')));
    h.push(sec('💡 Idées pour la carte', para(r.add, 'À ajouter') + para(r.remove, 'À enlever')));
    h.push(sec('✨ Effets uniques : place dans le jeu', para(r.unique)));
    h.push(sec('⚙️ Action ou effet', para(r.engine)));
    h.push('</div>');
    var props = (r.proposals || []).filter(function (p) { return p && (p.label || p.why); });
    if (props.length) h.push(sec('Propositions', props.map(function (p) { return '<div class="eq-prop"><b>' + esc(p.label) + '</b><br><span class="eq-muted">' + esc(p.why) + '</span><br><span class="eq-muted">Idée à faire à la main.</span></div>'; }).join('')));
    $('gpt-body').innerHTML = h.join('');
    var pv = $('gpt-preview'), lay = $('gpt-layout');
    pv.innerHTML = '';
    if (st.apercu) { var im = new Image(); im.src = st.apercu; im.alt = 'Carte analysée'; pv.appendChild(im); lay.classList.remove('no-prev'); } else lay.classList.add('no-prev');
    $('gpt-redo').innerHTML = '🔄 Nouvel avis' + (window.TMCost ? ' ' + TMCost.indice('avis_chatgpt') : '');
    $('gpt-overlay').classList.remove('hidden');
  }

  window.TMAvisGPT = { lancer: lancer, annuler: annuler, montrer: montrer, etat: etat, consigne: consigne, schema: SCHEMA, modele: MODELE };
})();
