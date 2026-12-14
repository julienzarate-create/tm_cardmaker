// Aides injectées DANS la page du site pendant les tests (objet global T).
// Elles pilotent le site comme un utilisateur : clic dans la barre de gauche, glisser-déposer sur la carte, boutons ◀ ▶…
(function () {
  'use strict';
  var T = window.T = {};
  T.pause = function (ms) { return new Promise(function (r) { setTimeout(r, ms == null ? 60 : ms); }); };
  // Numéro (dans blockList) de l'élément « rubrique/nom », ex. T.idx('tiles/ocean').
  T.idx = function (cle) {
    var p = cle.split('/');
    for (var i = 0; i < blockList.length; i++) if (blockList[i].putUnder === p[0] && blockList[i].src === p[1] && !blockList[i].hidden) return i;
    throw new Error('Élément inconnu : ' + cle);
  };
  T.ids = function () { return Array.prototype.map.call(document.getElementById('layerlist').children, function (c) { return c.id; }); };
  // Le dernier élément posé ; l'icône d'extension ajoutée toute seule juste après (point 98) ne compte pas.
  T.dernier = function () { for (let k = ddcount - 1; k >= 0; k--) { const l = aLayers['dragdropdiv' + k]; if (l && !l._extAuto) return 'dragdropdiv' + k; } return 'dragdropdiv' + (ddcount - 1); };
  // Démarre une carte depuis l'accueil (mêmes options que les vignettes de l'accueil).
  // Préludes et corporations : on attend que les images par défaut (fond, logo) soient posées, pour un état reproductible.
  T.demarrer = async function (tpl, opts) {
    var p = { tpl: tpl }; for (var k in (opts || {})) p[k] = opts[k]; TMErgo.startPreset(p); await T.pause(10);
    for (var i = 0; i < 300 && TMErgo.hzPending; i++) await T.pause(10);
  };
  // Clic sur un bouton de la barre de gauche. Renvoie l'identifiant du calque créé.
  T.clic = function (cle) {
    var el = document.getElementById('image' + T.idx(cle));
    if (!el) throw new Error('Bouton absent de la barre de gauche : ' + cle);
    var avant = Object.keys(aLayers);
    el.click(); return nouveau(avant, T.idx(cle));
  };
  // Calque créé par la dernière action : le bloc de ce numéro qui n'existait pas avant (d'autres calques, comme le texte
  // du prérequis, peuvent être créés en même temps).
  function nouveau(avant, iNum) {
    var k = Object.keys(aLayers).filter(function (id) { return avant.indexOf(id) < 0; });
    var b = k.filter(function (id) { return aLayers[id].type === 'block' && aLayers[id].iNum === iNum; });
    return b.length ? b[0] : (k.length ? k[k.length - 1] : null);
  }
  function versEcran(x, y) {
    var c = document.getElementById('cmcanvas'), r = c.getBoundingClientRect();
    return { clientX: r.left + x * r.width / c.width, clientY: r.top + y * r.height / c.height };
  }
  // Glisser-déposer d'un bouton de la barre de gauche sur la carte, aux coordonnées (x, y) de la carte.
  T.deposer = function (cle, x, y) {
    _sbDragIdx = T.idx(cle);
    var p = versEcran(x, y), avant = Object.keys(aLayers);
    document.getElementById('cmcanvas').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, clientX: p.clientX, clientY: p.clientY }));
    return nouveau(avant, T.idx(cle));
  };
  // Glisser-déposer de la boîte de production (ou de la case d'effet) sur la carte.
  T.deposerBoite = function (type, x, y) {
    _sbDragType = type;
    var p = versEcran(x, y), avant = Object.keys(aLayers);
    document.getElementById('cmcanvas').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, clientX: p.clientX, clientY: p.clientY }));
    var k = Object.keys(aLayers).filter(function (id) { return avant.indexOf(id) < 0 && aLayers[id].type === type; });
    return k.length ? k[0] : null;
  };
  // Premier calque dont l'élément est « rubrique/nom ».
  T.trouver = function (cle) {
    var n = T.idx(cle), k = T.ids().filter(function (id) { return aLayers[id] && aLayers[id].type === 'block' && aLayers[id].iNum === n; });
    return k.length ? k[0] : null;
  };
  T.selectionner = function (id) { TMErgo.deselectAll(); TMErgo.selectId(id); };
  T.deselectionner = function () { TMErgo.deselectAll(); };
  T.centre = function (id) { var l = aLayers[id]; return { x: Math.round(l.x + (l.width || 0) / 2), y: Math.round(l.y + (l.height || 0) / 2) }; };
  // Écrit un texte comme le ferait l'utilisateur dans le champ « Contenu ».
  T.ecrire = function (id, texte) { aLayers[id].data = texte; drawProject(); };
  // Calques (dans l'ordre de la liste), sans les données lourdes des images.
  T.calques = function () {
    // L'onglet « Équilibrage » relit la carte toutes les 800 ms, et cette lecture range au passage les icônes des prérequis
    // (elle modifie les calques). On la déclenche ici pour que l'état ne dépende pas du moment où elle tombe.
    try { TMErgo.balanceInput(); } catch (e) {}
    return T.ids().map(function (id) {
      var l = JSON.parse(JSON.stringify(aLayers[id] || null)), n = document.getElementById('layername' + id.replace('dragdropdiv', ''));
      if (l && typeof l.data === 'string' && l.data.length > 3000) l.data = '(données ' + l.data.length + ' car.)';
      // Un élément est désigné par sa clé (« dossier/image »), pas par son numéro du moment dans le catalogue.
      if (l && l.type === 'block' && blockList[l.iNum]) { l.element = blockList[l.iNum].putUnder + '/' + blockList[l.iNum].src; delete l.iNum; }
      return { id: id, nom: n ? n.value : null, calque: l };
    });
  };
  T.textes = function () { var t = TMErgo.cardTexts(); return t; };
  T.equilibrage = function () {
    var inp = TMErgo.balanceInput(), r = JSON.parse(JSON.stringify(inp.r)), zeros = [];
    r.items = r.items.filter(function (it) { if (it.key === 'zero') { zeros.push(it.label); return false; } return true; });
    var calc = null, err = null;
    try { calc = TMBalance.compute(r, null, null); } catch (e) { err = String(e && e.message || e); }
    return { entree: inp, zeros: zeros, calcul: calc, erreur: err };
  };
  // Image « propre » de la carte (sans cadres de sélection), en PNG.
  T.png = function () { return withCleanCanvas(function () { return document.getElementById('cmcanvas').toDataURL('image/png'); }); };
  T.attendreImages = async function () {
    for (var k = 0; k < 100; k++) {
      var enCours = Array.prototype.some.call(document.images, function (im) { return !im.complete; });
      if (!enCours) break; await T.pause(50);
    }
    await T.pause(80); drawProject();
  };
  // État complet d'une carte pour comparaison.
  T.etat = async function () {
    await T.attendreImages();
    return { modele: currentTemplateName, calques: T.calques(), textes: T.textes(), equilibrage: T.equilibrage() };
  };
})();
