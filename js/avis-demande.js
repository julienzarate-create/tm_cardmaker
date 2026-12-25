// ============================================================
// AVIS À LA DEMANDE (point 492) — ce qu'un avis ne donne plus d'office, parce que rarement lu : Composition, Iconographie et
// Clarté du texte. Chacun a son bouton avec son prix, dans la fenêtre d'avis, et part chez l'IA de cet avis (Claude ou ChatGPT).
// - TMAvisDemande.appel(qui, d) : une demande sur la carte en cours (image + calques), réponse imposée par d.schema.
//   d = { consigne, question, schema, nom, genre, signal, max } ; genre = rubrique des dépenses (TMCost).
// - La réponse est rangée dans l'avis ouvert ET dans le dernier avis gardé (js/avis-dernier.js, RAW compris), seulement si la
//   carte n'a pas changé depuis cet avis. Sinon elle reste affichée tant que la carte ne bouge plus.
// - Composition : synthese.composition, marquée « demande: true » (les avis d'avant le point 492 l'avaient d'office).
// ============================================================
var TMAvisDemande = (function () {
  'use strict';
  var NOMS = { claude: 'Claude', gpt: 'ChatGPT' };
  var MEM = {}, BUSY = {}, ERR = {};   // par « qui|genre »
  function sig() { try { return TMBalance.hasCardInProgress() ? TMBalance.currentCardText() : ''; } catch (e) { return ''; } }
  function avis(qui) { return qui === 'gpt' ? TMAvisGPT.avis() : TMBalance.avis(); }
  function perime(qui) { return (qui === 'gpt' ? TMAvisGPT.etat() : TMBalance.bgState()).stale; }

  // ---------- Une demande, à l'une ou l'autre IA ----------
  function appel(qui, d) {
    var texte = sig(), b64 = null;
    try { b64 = TMBalance.currentCardB64(TMBalance.COTE_AVIS); } catch (e) { b64 = null; }
    if (qui === 'gpt') {
      var contenu = [];
      if (b64) contenu.push({ type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + b64 } });
      contenu.push({ type: 'text', text: texte + '\n\n' + d.question });
      return TMAvisGPT.appelerJson(d.consigne, contenu, d.schema, d.nom, d.genre, d.signal);
    }
    var sh = TMImport.shared, key = TMImport.cle();
    if (!key) return Promise.reject(new Error('Ajoute ta clé API Anthropic (⚙️ Paramètres → Clés API).'));
    var model = TMNiveaux.modele('claude', d.genre), parts = [];
    if (b64) parts.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } });
    parts.push({ type: 'text', text: texte });
    return TMClaude.appeler({ key: key, model: model, maxTokens: d.max || 4000, effort: 'medium', signal: d.signal,
      system: function () { return d.consigne; }, schema: function () { return d.schema; },
      content: function (avec) { return parts.concat([{ type: 'text', text: d.question + (avec ? '' : '\nRéponds uniquement en JSON conforme à ce schéma : ' + JSON.stringify(d.schema)) }]); } })
      .then(function (r) {
        if (!r.res.ok) throw TMErreurApi.erreur('claude', r.res.status, r.data);
        sh.addStats(TMCost.appel(d.genre, model, r.data.usage));
        if (r.data.stop_reason === 'refusal') throw new Error('Claude a refusé de répondre.');
        var text = (r.data.content || []).filter(function (x) { return x.type === 'text'; }).map(function (x) { return x.text; }).join('');
        try { return sh.extractJson(text); } catch (e) { throw new Error('Réponse de Claude illisible. Réessaie.'); }
      });
  }
  // Range une réponse dans l'avis. poser(res) l'écrit dans l'avis ; champ = la partie de l'avis touchée ; sigs = la carte au moment de la demande.
  function ranger(qui, champ, poser, sigs) {
    try {
      var a = avis(qui); if (a && !perime(qui)) poser(a);
      var d = TMAvisDernier.lire(qui); if (d) { poser(d.res); TMAvisDernier.completer(qui, champ, d.res[champ], sigs); }
    } catch (e) { console.warn('[TM]', e); }
  }
  function sigs() { return [window.TMErgo && TMErgo.jeuSig ? TMErgo.jeuSig() : sig(), sig()]; }

  // ---------- Composition et Iconographie ----------
  function objet(cle, s) { var p = {}; p[cle] = s; return { type: 'object', additionalProperties: false, required: [cle], properties: p }; }
  var PARTIES = {
    composition: { titre: '🎨 Composition', bouton: 'Avis sur la composition', attente: 'regarde la composition…', champ: 'synthese',
      demande: function () {
        return { nom: 'avis_composition', schema: objet('composition', TMSynthese.schemaSection()), consigne: 'Tu es un joueur expert de Terraforming Mars. On te donne une carte inventée par un fan (image et liste de ses calques).\n' + TMSynthese.consigneComposition(),
          question: 'Donne ton avis sur la composition de cette carte (champ "composition").' };
      },
      lire: function (o) { return o && o.composition ? Object.assign({}, o.composition, { demande: true }) : null; },
      poser: function (res, v) { if (res.synthese) res.synthese.composition = v; },
      de: function (res) { var c = res.synthese && res.synthese.composition; return c && c.demande ? c : null; },
      html: function (qui, v) { return TMSynthese.section('composition', v, '🎨 Composition', { appliquer: true, source: qui }); } },
    icones: { titre: '🔣 Iconographie', bouton: 'Chercher une phrase sans icône', attente: 'regarde les icônes…', champ: 'iconography',
      demande: function () {
        return { nom: 'avis_iconographie', schema: objet('iconography', TMIcone.schema()), consigne: 'Tu connais parfaitement l’iconographie de Terraforming Mars. On te donne une carte inventée par un fan (image et liste de ses calques).\n' + TMIcone.consigne(),
          question: 'Regarde l’iconographie de cette carte (champ "iconography").' };
      },
      lire: function (o) { var v = o && o.iconography && TMIcone.nettoyer(o.iconography); return v && v.verdict ? v : null; },
      poser: function (res, v) { res.iconography = v; },
      de: function (res) { return res.iconography && res.iconography.verdict ? res.iconography : null; },
      html: function (qui, v) { return TMIcone.section(v, qui); } }
  };
  // Réponse déjà obtenue pour la carte en cours : dans l'avis ouvert, sinon en mémoire.
  function reponse(genre, qui) {
    var a = null; try { a = avis(qui); } catch (e) { a = null; }
    var v = a && PARTIES[genre].de(a), m = MEM[qui + '|' + genre];
    return v || (m && m.sig === sig() ? m.v : null);
  }
  // Une ligne : le nom de la partie à gauche, le bouton et son prix à droite.
  function ligne(titre, bouton, erreur) { return '<div class="eq-lab">' + titre + '</div>' + bouton + (erreur ? '<div class="eq-status err">' + esc(erreur) + '</div>' : ''); }
  function attente(qui, texte) { return '<span class="cl-attente"><span class="as-spin"></span> ' + NOMS[qui] + ' ' + texte + '</span>'; }
  function bouton(genre, qui) {
    var p = PARTIES[genre], k = qui + '|' + genre;
    return ligne(p.titre, BUSY[k] ? attente(qui, p.attente) : '<button class="btn btn-g" type="button" data-ad-go="' + genre + '" data-ad-qui="' + qui + '">' + p.bouton + TMCost.indice(genre, 1, null, qui) + '</button>', ERR[k]);
  }
  function section(genre, qui) {
    var v = reponse(genre, qui);
    return '<div data-ad="' + qui + '|' + genre + '"' + (v ? '' : ' class="eq-sec ad-ligne"') + '>' + (v ? PARTIES[genre].html(qui, v) : bouton(genre, qui)) + '</div>';
  }
  function maj(genre, qui) {
    document.querySelectorAll('[data-ad="' + qui + '|' + genre + '"]').forEach(function (z) {
      var t = document.createElement('div'); t.innerHTML = section(genre, qui);
      var n = t.firstChild; z.replaceWith(n); if (genre === 'icones') TMIcone.brancher(n);
    });
  }
  function demander(genre, qui) {
    var p = PARTIES[genre], k = qui + '|' + genre, s0 = sig(), ss = sigs(); if (BUSY[k] || !s0) return;
    BUSY[k] = true; ERR[k] = ''; maj(genre, qui);
    appel(qui, Object.assign({ genre: genre }, p.demande())).then(function (o) {
      var v = p.lire(o); if (!v) throw new Error('Réponse illisible, réessaie.');
      MEM[k] = { sig: s0, v: v }; ranger(qui, p.champ, function (res) { p.poser(res, v); }, ss);
    }).catch(function (e) { ERR[k] = (e && e.message) || 'Erreur inconnue.'; }).then(function () { BUSY[k] = false; maj(genre, qui); });
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-ad-go]'); if (!b) return;
    ev.preventDefault(); demander(b.getAttribute('data-ad-go'), b.getAttribute('data-ad-qui'));
  });
  // Bas d'un avis : ce qu'il contient déjà (avis d'avant le point 492), sinon les boutons. actif = l'avis porte sur la carte en cours.
  function bas(res, qui, actif) {
    var ic = PARTIES.icones.de(res), ancien = res.synthese && res.synthese.composition && !res.synthese.composition.demande, cl = TMClarte.nettoyerAvis(res.clarity);
    if (!actif) return (ic ? TMIcone.section(ic, qui) : '') + (cl ? TMClarte.section(res.clarity, qui) : '');
    return (ancien || !res.synthese ? '' : section('composition', qui)) + section('icones', qui) + TMClarte.section(res.clarity, qui);
  }
  return { appel: appel, ranger: ranger, sigs: sigs, bas: bas, ligne: ligne, attente: attente };
})();
