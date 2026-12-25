// ============================================================
// NIVEAUX DE MODÈLE (point 490) — un seul réglage par clé API : Économique, Conseillé (d'office) ou Meilleure qualité.
// Tout appel à une IA demande ici son modèle (TMNiveaux.modele) et son prix (TMNiveaux.cout) : aucun nom de modèle ailleurs.
// Réglage : ⚙️ Paramètres → Clés API. Les anciens choix de modèle (tm_import_model, tm_avis_modele) ne sont plus lus.
// ============================================================
var TMNiveaux = (function () {
  'use strict';
  // Prix publics, en $ par million de jetons (25 décembre 2026) : entrée, sortie, écriture et lecture du cache. effort : réflexion demandée à ChatGPT.
  var MODELES = {
    'claude-opus-5-6': { f: 'claude', nom: 'Claude Opus 5.6', entree: 4, sortie: 20, ecrit: 5, lu: 0.2 },
    'claude-sonnet-5-6': { f: 'claude', nom: 'Claude Sonnet 5.6', entree: 2, sortie: 10, ecrit: 2.5, lu: 0.1 },
    'gpt-6.1-terra': { f: 'chatgpt', nom: 'GPT-6.1 Terra', entree: 1, sortie: 5, ecrit: 1.25, lu: 0.05, effort: 'low' },
    'gpt-6.2-sol': { f: 'chatgpt', nom: 'GPT-6.2 Sol', entree: 2, sortie: 10, ecrit: 2.5, lu: 0.1, effort: 'low' },
    'chat-latest': { f: 'chatgpt', nom: 'chat-latest, le modèle de l’application ChatGPT', entree: 5, sortie: 30, ecrit: 5, lu: 0.5 }
  };
  var O = 'claude-opus-5-6', S = 'claude-sonnet-5-6';
  // Au niveau Conseillé, Claude Opus garde ce qui demande de lire une carte sans erreur ou d'inventer ; Sonnet fait le reste.
  var CREATIF = { import: 1, generateur: 1, titres: 1, ambiance: 1, idees: 1 };
  var NIVEAUX = [['eco', 'Économique'], ['conseille', 'Conseillé'], ['max', 'Meilleure qualité']];
  var CLES = { claude: 'tm_niveau_claude', chatgpt: 'tm_niveau_chatgpt' }, NOMS = { claude: 'Claude', chatgpt: 'ChatGPT' };
  var TEXTES = {
    claude: { eco: 'Le moins cher : Claude Sonnet partout. Bien pour les avis ; les lectures de cartes et les titres sont un peu moins fins.',
      conseille: 'Claude Opus pour importer, inventer des cartes, les titres, l’ambiance et les idées ; Claude Sonnet, deux fois moins cher, pour les avis et les relectures.',
      max: 'Claude Opus partout : avis plus fouillés, deux fois plus chers.' },
    chatgpt: { eco: 'Le moins cher. Bien pour dégrossir ; propositions et avis plus simples.', conseille: 'Très bon pour les avis et les propositions, environ trois fois moins cher que la meilleure qualité.',
      max: 'Le modèle de l’application ChatGPT, le plus cher.' }
  };
  // Actions courantes montrées dans Paramètres : [genre de dépense, nom].
  var ACTIONS = { claude: [['equilibrage', 'Avis Claude'], ['import', 'Importer une carte'], ['generateur', 'Générer une carte'], ['titres', '10 titres']], chatgpt: [['avis_chatgpt', 'Avis ChatGPT'], ['associations', 'Propositions titre, ambiance et dessin']] };

  function four(f) { return f === 'gpt' || f === 'openai' || f === 'chatgpt' ? 'chatgpt' : 'claude'; }
  function niveau(f) { var v = lsGet(CLES[four(f)]); return v === 'eco' || v === 'max' ? v : 'conseille'; }
  function modeleDe(f, genre, n) {
    if (four(f) === 'chatgpt') return { eco: 'gpt-6.1-terra', conseille: 'gpt-6.2-sol', max: 'chat-latest' }[n];
    return n === 'eco' ? S : n === 'max' || CREATIF[genre] ? O : S;
  }
  function modele(f, genre) { return modeleDe(f, genre, niveau(f)); }
  // Jetons d'une réponse : [entrée au prix normal, sortie, écrits en cache, lus en cache]. OpenAI compte le cache DANS prompt_tokens, Claude à part.
  function jetons(u) {
    u = u || {};
    if (u.prompt_tokens !== undefined || u.completion_tokens !== undefined) { var d = u.prompt_tokens_details || {}, lu = d.cached_tokens || 0, ec = d.cache_write_tokens || 0; return [Math.max(0, (u.prompt_tokens || 0) - lu - ec), u.completion_tokens || 0, ec, lu]; }
    return [u.input_tokens || 0, u.output_tokens || 0, u.cache_creation_input_tokens || 0, u.cache_read_input_tokens || 0];
  }
  function prix(id, j) { var m = MODELES[id] || MODELES[O]; return (j[0] * m.entree + j[1] * m.sortie + (j[2] || 0) * m.ecrit + (j[3] || 0) * m.lu) / 1e6; }
  function choisir(f, n) {
    lsSet(CLES[four(f)], n === 'conseille' ? null : n);
    document.dispatchEvent(new CustomEvent('tm-niveau')); if (window.TMCost) TMCost.rafraichir();
  }
  // Ligne « Modèle » des fenêtres Import, Avis Claude et Générateur : ce qui est utilisé, et où le changer.
  function ligne(f, genre) { return 'Modèle : ' + MODELES[modele(f, genre)].nom + ' (niveau « ' + NIVEAUX.filter(function (x) { return x[0] === niveau(f); })[0][1] + ' »). <a href="#" data-niveaux>Changer dans Paramètres</a>'; }
  function lignes() { document.querySelectorAll('[data-ligne-modele]').forEach(function (e) { e.innerHTML = ligne('claude', e.getAttribute('data-ligne-modele')); }); }
  document.addEventListener('click', function (ev) { if (ev.target.closest && ev.target.closest('[data-niveaux]') && window.TMAssist) { ev.preventDefault(); TMAssist.img.openKeys(); } });

  // ---------- Paramètres : trois colonnes, une par niveau ----------
  function html(f) {
    var n0 = niveau(f);
    return '<div class="niv" role="radiogroup" aria-label="Niveau de ' + NOMS[f] + '"><div class="niv-t">Niveau de ' + NOMS[f] + '</div><div class="niv-c">' + NIVEAUX.map(function (n) {
      var id = modeleDe(f, ACTIONS[f][0][0], n[0]), noms = f === 'claude' && n[0] === 'conseille' ? 'Claude Opus 5.6 et Sonnet 5.6' : MODELES[id].nom;
      return '<button type="button" class="niv-b' + (n[0] === n0 ? ' on' : '') + '" role="radio" aria-checked="' + (n[0] === n0) + '" data-niveau="' + n[0] + '" data-niveau-f="' + f + '"><b>' + n[1] + '</b><span>' + TEXTES[f][n[0]] + '</span>' +
        '<span class="niv-p">' + ACTIONS[f].map(function (a) { return a[1] + ' : ≈ ' + TMCost.format(TMCost.prixPour(a[0], modeleDe(f, a[0], n[0]))); }).join('<br>') + '</span><small>' + noms + '</small></button>';
    }).join('') + '</div></div>';
  }
  function rendre(root) {
    (root || document).querySelectorAll('[data-niveaux-de]').forEach(function (e) { var act = document.activeElement, k = act && e.contains(act) ? act.getAttribute('data-niveau') : null; e.innerHTML = html(e.getAttribute('data-niveaux-de')); if (k) e.querySelector('[data-niveau="' + k + '"]').focus(); });
  }
  document.addEventListener('click', function (ev) { var b = ev.target.closest && ev.target.closest('[data-niveau]'); if (b) choisir(b.getAttribute('data-niveau-f'), b.getAttribute('data-niveau')); });
  function tout() { lignes(); rendre(); }
  ['tm-niveau', 'tm-depense', 'DOMContentLoaded'].forEach(function (e) { document.addEventListener(e, tout); });

  return { MODELES: MODELES, NIVEAUX: NIVEAUX, niveau: niveau, modele: modele, modeleDe: modeleDe, fournisseur: four, jetons: jetons, prix: prix, choisir: choisir, rendre: rendre };
})();
