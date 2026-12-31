// ============================================================
// Point 198 (habillage 16) : dernier avis Claude et dernier avis ChatGPT gardés, carte par carte.
// ============================================================
// Un avis fait sur une carte n'est plus perdu quand on modifie la carte : il reste derrière le bouton
// « Revoir le dernier avis » (colonne de droite, onglet Équilibrage). Un seul dernier avis par IA et par carte,
// remplacé à chaque nouvel avis.
// - Rangement : localStorage « tm_avis_dernier » = { idCarte: { claude: {...}, gpt: {...}, t } } (cartes de « Mes cartes »).
// - RAW : en tête, champ FACULTATIF « avis » = { claude: {...}, gpt: {...} } (texte seulement, sans image).
//   Un ancien RAW sans ce champ s'ouvre comme avant ; un RAW avec ce champ s'ouvre aussi dans une version plus ancienne
//   (champ ignoré). Chaque avis = { res, sig, when } : res = réponse de l'IA, sig = texte de la carte au moment de l'avis.
(function () {
  var LS = 'tm_avis_dernier', MAX_CARTES = 80, IAS = ['claude', 'gpt'];
  var enAttente = null;   // avis lus dans un RAW qu'on vient d'ouvrir, rangés sur la carte affichée au premier besoin
  function carteId() { try { return window.TMCartes && TMCartes.courante ? (TMCartes.courante() || '') : ''; } catch (e) { return ''; } }
  function tout() { try { var o = JSON.parse(lsGet(LS) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function ecrire(o) {
    var ids = Object.keys(o);
    if (ids.length > MAX_CARTES) ids.sort(function (a, b) { return (o[a].t || 0) - (o[b].t || 0); }).slice(0, ids.length - MAX_CARTES).forEach(function (k) { delete o[k]; });
    if (!lsSet(LS, JSON.stringify(o))) {   // stockage plein : on ne garde que les cartes les plus récentes
      ids = Object.keys(o).sort(function (a, b) { return (o[b].t || 0) - (o[a].t || 0); });
      var p = {}; ids.slice(0, 10).forEach(function (k) { p[k] = o[k]; });
      lsSet(LS, JSON.stringify(p));
    }
  }
  function valide(a) { return !!(a && a.res && typeof a.res === 'object'); }
  // Point 212 (habillage 17) : « icone » (facultatif) = proposition d'icônes de la section Iconographie, gardée avec l'avis :
  // { force: icône demandée par « Forcer une iconographie » ou null, items: [{ ic, recette }] (compositions « Composer
  // l'icône » / « Autre composition ») }. Absent = rien de gardé (anciens avis, anciens RAW).
  function propreIcone(x) {
    if (!x || typeof x !== 'object') return null;
    var it = (Array.isArray(x.items) ? x.items : []).filter(function (q) { return q && q.ic && typeof q.ic === 'object' && q.recette && typeof q.recette === 'object'; }).slice(-6);
    var f = x.force && typeof x.force === 'object' ? x.force : null;
    return f || it.length ? { force: f, items: it } : null;
  }
  function propre(a) {
    if (!valide(a)) return null;
    var o = { res: a.res, sig: typeof a.sig === 'string' ? a.sig : null, when: Number(a.when) || 0 }, ic = propreIcone(a.icone);
    if (ic) o.icone = ic;
    return o;
  }
  // Avis rangés pour la carte affichée (les avis d'un RAW qu'on vient d'ouvrir passent d'abord sur cette carte).
  function pourCarte(id) {
    if (enAttente) {
      var cid = carteId();
      if (cid) {
        var o = tout(), e = o[cid] || {};
        IAS.forEach(function (ia) { if (enAttente[ia]) e[ia] = enAttente[ia]; });
        e.t = Date.now(); o[cid] = e; ecrire(o); enAttente = null;
      } else if (!id) return enAttente;
    }
    if (!id) return null;
    return tout()[id] || null;
  }
  // ia = 'claude' | 'gpt' ; id = carte à laquelle l'avis est rattaché (celle affichée au clic).
  function garder(ia, id, a) {
    a = propre(a); if (!a || !id) return;
    var o = tout(), e = o[id] || {};
    e[ia] = a; e.t = Date.now(); o[id] = e; ecrire(o);
    document.dispatchEvent(new CustomEvent('tm-avis-recu', { detail: { carte: id, ia: ia, avis: a } }));   // point 723
  }
  // Point 212 : la proposition d'icônes change (icône forcée, composition) : rangée avec le dernier avis de la carte affichée.
  function garderIcone(ia, icone) {
    var id = carteId(); if (!id) return;
    var o = tout(), e = o[id]; if (!e || !valide(e[ia])) return;
    var ic = propreIcone(icone);
    if (ic) e[ia].icone = ic; else delete e[ia].icone;
    e.t = Date.now(); o[id] = e; ecrire(o);
  }
  // Point 214 : une section demandée à part (« Clarté du texte » d'un ancien avis) complète le dernier avis, si c'est
  // bien le même état de la carte (sig).
  function completer(ia, champ, valeur, sig) {
    var id = carteId(); if (!id) return;
    var o = tout(), e = o[id]; if (!e || !valide(e[ia]) || (sig && [].concat(sig).indexOf(e[ia].sig) < 0)) return;
    e[ia].res[champ] = valeur; e.t = Date.now(); o[id] = e; ecrire(o);
  }
  function lire(ia) { var e = pourCarte(carteId()); return e && valide(e[ia]) ? propre(e[ia]) : null; }
  // Tête de RAW : avis de la carte affichée, ou rien.
  function tete() {
    var e = pourCarte(carteId()); if (!e) return null;
    var out = {}, n = 0;
    IAS.forEach(function (ia) { var a = propre(e[ia]); if (a) { out[ia] = a; n++; } });
    return n ? out : null;
  }
  function depuisRaw(av) {
    if (!av || typeof av !== 'object') { enAttente = null; return; }
    var p = {}, n = 0;
    IAS.forEach(function (ia) { var a = propre(av[ia]); if (a) { p[ia] = a; n++; } });
    enAttente = n ? p : null;
  }
  window.TMAvisDernier = { garder: garder, garderIcone: garderIcone, completer: completer, lire: lire, tete: tete, depuisRaw: depuisRaw, carteId: carteId };
})();
