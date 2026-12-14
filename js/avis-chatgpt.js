// Point 141 (14 décembre) : « Avis ChatGPT » sur l'équilibrage de la carte en cours.
// Deux avis, deux angles :
//  - « Avis Claude » (js/equilibrage.js) : l'analyste chiffré (barème, valeur en M€, verdict, corrections chiffrées) ;
//  - « Avis ChatGPT » (ici) : un joueur professionnel à la table, qui parle à la première personne : quand il la jouerait,
//    les combos et les abus, la comparaison avec 2 ou 3 cartes officielles, le plaisir de jeu.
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

  var SCHEMA = { type: 'object', additionalProperties: false,
    required: ['accordClaude', 'pourquoiAccord', 'verdict', 'quand', 'combos', 'abus', 'comparaisons', 'plaisir', 'conseil'],
    properties: {
      accordClaude: { type: 'string', enum: ['d’accord', 'pas d’accord', 'en partie d’accord', 'sans avis de Claude'] },
      pourquoiAccord: { type: 'string' },
      verdict: { type: 'string' },
      quand: { type: 'string' },
      combos: { type: 'string' },
      abus: { type: 'string' },
      comparaisons: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['carte', 'pourquoi'], properties: { carte: { type: 'string' }, pourquoi: { type: 'string' } } } },
      plaisir: { type: 'string' },
      conseil: { type: 'string' }
    } };

  function consigne(avisClaude) {
    return [
      'Tu es un joueur professionnel de Terraforming Mars (des milliers de parties, tournois, toutes les extensions en boîte : base, Vénus, Colonies, Prélude 1 et 2, Turmoil, Promo).',
      'Un créateur de cartes te montre sa carte, inventée par lui. Tu es assis à la table avec lui et tu réagis comme un joueur : à la première personne (« je la prendrais… », « moi, je… »), franc, concret, en français simple, sans jargon d’informaticien.',
      'Tu n’es PAS un analyste de barème : ne refais pas le calcul en M€ ligne par ligne (le site et Claude le font déjà). Ton angle est celui du jeu réel : quand je la joue, avec quoi, comment je l’abuserais, à quoi elle ressemble, est-ce amusant.',
      avisClaude ? 'Claude (un autre analyste) a déjà donné son avis, ci-dessous. Commence par dire si tu es « d’accord », « pas d’accord » ou « en partie d’accord » avec lui (champ accordClaude) et pourquoi en 2 ou 3 phrases (pourquoiAccord). Ne recopie pas son avis.' :
        'Il n’y a pas d’avis de Claude : accordClaude = « sans avis de Claude » et pourquoiAccord vide.',
      'Champs (2 à 4 phrases chacun, en français) :',
      '"verdict" : ton verdict de joueur en une ou deux phrases (je la prends souvent, parfois, jamais ; trop forte, juste, trop faible).',
      '"quand" : à quel moment de la partie je la jouerais (génération, situation) et ce qui me ferait la garder ou la défausser au draft.',
      '"combos" : les combinaisons concrètes avec des cartes ou des corporations OFFICIELLES (avec leur nom français si tu le connais, sinon anglais).',
      '"abus" : comment un joueur malin pourrait en abuser (boucle, effet cumulé, partie à 2 joueurs…). Vide s’il n’y a rien à abuser.',
      '"comparaisons" : 2 ou 3 cartes officielles proches (nom, et pourquoi la comparaison : meilleure, moins bonne, équivalente).',
      '"plaisir" : est-elle amusante à jouer (choix, tension, moment fort) ou plate ?',
      '"conseil" : UN seul changement que tu ferais, en tant que joueur.',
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
    try { var b64 = tb.currentCardB64(); if (b64) contenu.push({ type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + b64 } }); } catch (e) {}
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
        st.res = o; st.sig = s0; st.when = Date.now(); st.avecClaude = avec; st.busy = false; st.abort = null;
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

  // ---------- Fenêtre ----------
  function bati() {
    if ($('gpt-overlay')) return;
    var o = document.createElement('div');
    o.id = 'gpt-overlay'; o.className = 'overlay hidden';
    o.innerHTML = '<div class="modal"><h3>🎲 AVIS DE CHATGPT (JOUEUR PRO À LA TABLE)</h3><div id="gpt-body"></div>' +
      '<div class="mact"><button class="btn btn-g" type="button" id="gpt-redo"></button><button class="btn btn-p" type="button" id="gpt-close">Fermer</button></div></div>';
    document.body.appendChild(o);
    var css = document.createElement('style');
    css.textContent = '#gpt-overlay .modal { width: min(760px, 95vw); max-height: 92vh; overflow-y: auto; }' +
      '#gpt-body .eq-sec { margin: 10px 0; } #gpt-body p { margin: 4px 0; line-height: 1.45; }' +
      '.gpt-accord { padding: 8px 10px; border-radius: 6px; margin: 8px 0; border: 1px solid var(--border); }' +
      '.gpt-accord.ok { background: #12301a; } .gpt-accord.ko { background: #3a1a12; } .gpt-accord.mid { background: #3a2a0a; }';
    document.head.appendChild(css);
    $('gpt-close').onclick = function () { o.classList.add('hidden'); };
    $('gpt-redo').onclick = function () { o.classList.add('hidden'); lancer(); };
  }
  function p(t) { return t ? '<p>' + esc(t) + '</p>' : ''; }
  function sec(lab, html) { return html ? '<div class="eq-sec"><div class="eq-lab">' + lab + '</div>' + html + '</div>' : ''; }
  function montrer() {
    if (!st.res) return;
    bati();
    var r = st.res, h = '';
    if (st.sig !== sig()) h += '<div class="eq-stale">⚠️ La carte a changé depuis cet avis : il porte sur l’ancienne version.</div>';
    if (st.avecClaude && r.accordClaude && r.accordClaude !== 'sans avis de Claude') {
      var cl = /pas/.test(r.accordClaude) ? 'ko' : /partie/.test(r.accordClaude) ? 'mid' : 'ok';
      h += '<div class="gpt-accord ' + cl + '"><b>Avec Claude : je suis ' + esc(r.accordClaude) + '.</b>' + p(r.pourquoiAccord) + '</div>';
    }
    h += sec('🎯 Mon verdict', p(r.verdict));
    h += sec('⏱️ Quand je la joue', p(r.quand));
    h += sec('🔗 Combos', p(r.combos));
    h += sec('😈 Comment j’en abuserais', p(r.abus));
    var cmp = (r.comparaisons || []).map(function (c) { return '<p><b>' + esc(c.carte) + '</b> : ' + esc(c.pourquoi) + '</p>'; }).join('');
    h += sec('🃏 Comparée aux cartes officielles', cmp);
    h += sec('🎉 Plaisir de jeu', p(r.plaisir));
    h += sec('🛠️ Ce que je changerais', p(r.conseil));
    $('gpt-body').innerHTML = h;
    $('gpt-redo').innerHTML = '🔄 Nouvel avis' + (window.TMCost ? ' ' + TMCost.indice('avis_chatgpt') : '');
    $('gpt-overlay').classList.remove('hidden');
  }

  window.TMAvisGPT = { lancer: lancer, annuler: annuler, montrer: montrer, etat: etat, consigne: consigne, schema: SCHEMA, modele: MODELE };
})();
