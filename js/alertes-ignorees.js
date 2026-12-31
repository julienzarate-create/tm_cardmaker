"use strict";
// ============================================================
// ALERTES IGNORÉES (points 756 et 761, 31 décembre 2026)
// Chaque alerte du site (carte morte, « Icônes et texte différents ») a un bouton « Ignorer ». Une alerte ignorée n'est plus montrée pour CETTE carte
// tant que ce qui l'a déclenchée ne change pas : on garde la carte + une signature de l'alerte (la raison de la carte morte ; les icônes et le texte
// en désaccord). Si l'auteur change les icônes ou le texte, la signature change et l'alerte peut revenir.
// Mémoire : ce navigateur seulement (`tm_alertes_ignorees` = { carte: { signature: date } }), jamais le RAW. Rien ici ne modifie une carte.
//  - TMIgnore.cle(serie, num, titre) : la carte (série + numéro quand elle en a, sinon son titre) : la même dans l'éditeur et dans « Analyser la série ».
//  - TMIgnore.est(carte, signature), ignorer(carte, signature), retablir(carte, signature | null).
// ============================================================
var TMIgnore = (function () {
  var LS = 'tm_alertes_ignorees', CARTES_MAX = 2000, PAR_CARTE = 30;
  function tout() { try { var o = JSON.parse(lsGet(LS) || 'null'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
  function ecrire(o) { lsSet(LS, Object.keys(o).length ? JSON.stringify(o) : null); try { document.dispatchEvent(new CustomEvent('tm-alertes-ignorees')); } catch (e) { console.warn('[TM]', e); } }
  function cle(serie, num, titre) { return num !== null && num !== undefined && num !== '' ? 's:' + (serie || '') + ':' + num : 't:' + String(titre || '').trim().toLowerCase(); }
  // Signature courte et stable d'un texte.
  function empreinte(t) { var h = 5381, s = String(t || ''); for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function est(carte, sig) { var f = tout()[carte]; return !!(f && f[sig]); }
  function ignorer(carte, sig) {
    var o = tout(), f = o[carte] || (o[carte] = {}); f[sig] = Date.now();
    var ks = Object.keys(f); if (ks.length > PAR_CARTE) ks.sort(function (a, b) { return f[a] - f[b]; }).slice(0, ks.length - PAR_CARTE).forEach(function (k) { delete f[k]; });
    var cs = Object.keys(o); if (cs.length > CARTES_MAX) { var d = function (c) { return Math.max.apply(null, Object.keys(o[c]).map(function (k) { return o[c][k]; })); }; cs.sort(function (a, b) { return d(a) - d(b); }).slice(0, cs.length - CARTES_MAX).forEach(function (c) { delete o[c]; }); }
    ecrire(o);
  }
  // sig absent : toutes les alertes ignorées de cette carte.
  function retablir(carte, sig) { var o = tout(); if (!o[carte]) return; if (sig == null) delete o[carte]; else { delete o[carte][sig]; if (!Object.keys(o[carte]).length) delete o[carte]; } ecrire(o); }
  return { cle: cle, empreinte: empreinte, est: est, ignorer: ignorer, retablir: retablir };
})();
