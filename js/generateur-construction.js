(function () {
'use strict';
// ---------- Générateur : la carte se construit avec les outils de l'éditeur (session 6, points 190 à 194) ----------
// Plus d'écran de relecture de l'import : « Créer cette carte » part d'un modèle vierge (comme « Nouvelle carte »), puis
// pose chaque élément comme le ferait un clic dans la barre de gauche : compteurs ◀ n ▶, badge en coin, boîte de production,
// encadré de prérequis, rangées d'action / d'effet. La description s'écrit ensuite toute seule d'après les icônes.
var E = function () { return window.TMErgo; };
var DESC_PH = 'Description de carte (effet immédiat éventuel).';
var LS_IMG = 'tm_gen_image';
var _import = false;   // construction d'une carte LUE sur une image (carte fidèle), pas d'une carte inventée

function exists(id) { return !!(id && aLayers[id]); }
// Clic sur un élément de la barre de gauche (sel = calque sélectionné avant le clic, zone = zone active).
function add(key, sel, zone) {
  var i = Catalogue.numero(key); if (i < 0) return null;
  deselectAll(); if (sel && exists(sel)) selectId(sel);
  E().zone = zone || null;
  var before = ddcount;
  addBlock(i);
  E().zone = null;
  // Le calque créé par ce clic (un texte de prérequis ou une astérisque peut être créé juste après lui).
  for (var n = before; n < ddcount; n++) { var id = 'dragdropdiv' + n; if (exists(id) && aLayers[id].type === 'block' && aLayers[id].iNum === i) return id; }
  return null;
}
function prodId() { for (var n = ddcount - 1; n >= 0; n--) { var id = 'dragdropdiv' + n; if (exists(id) && aLayers[id].type === 'production') return id; } return null; }
function setN(id, n) { if (exists(id) && n > 1) E().changeN(id, n - (aLayers[id]._sm && aLayers[id]._sm.n || 1)); }
function decorate(id, t) {
  if (!exists(id)) return;
  var l = aLayers[id];
  if (t.x) E().setSm(id, 'x', t.x);
  else setN(id, t.n);
  if (t.max && exists(id)) { E().setSm(id, 'max', t.max); if (t.maxDit) E().setSm(id, 'maxDit', 1); }   // point 735
  if (t.obg && l.type === 'block' && blockList[l.iNum] && blockList[l.iNum].otherbg && !l.obg) E().toggleSm(id, 'obg');
  if (t.dedans && _import && exists(id)) E().mcMettreNegIn(id);   // point 279 : « −1 » écrit dans la pièce M€
  if (t.marker && exists(id)) E().setSubs(id, [t.marker]);
  if (t.free && exists(id)) E().setSm(id, 'free', true);   // point 677
  if (t.barre && exists(id)) aLayers[id].barre = true;   // point 716
  // Point 197 : tuile spéciale entourée de jaune = Fond jaune ; les ressources entourées de jaune juste après = son bonus d'adjacence.
  if (t.yob && exists(id) && typeof isTuileSpeciale === 'function' && isTuileSpeciale(aLayers[id])) {
    E().setFondJaune(id, true);
    if (t.adj && t.adj.length) E().setSm(id, 'fjb', t.adj.join('+'));
  }
}
// Une ligne d'icônes de la fiche -> suite de jetons : icône (avec son nombre, son signe, son badge en coin) ou symbole.
// Deux icônes identiques à la suite deviennent une seule icône avec le compteur 2 (comme dans l'éditeur).
// Point 735 : « MAX 2 », « max. 2 », « 2 max » → 2 ; 0 si ce n'est pas une limite écrite (« MAX » était lu comme un X).
function limite(v) { var m = /max(?:imum)?\.?\s*:?\s*(\d+)/i.exec(v) || /(\d+)\s*max/i.exec(v); return m ? Number(m[1]) : 0; }
function tokens(items) {
  var out = [], num = null, sign = '', max = 0, maxSeul = false;
  // Point 774 : le signe lu reste valable pour les icônes qui le suivent (suite = { s : signe, prod, boite }) : dans une boîte de production,
  // toutes les icônes jusqu'au signe suivant ; ailleurs, les icônes identiques (« + chaleur chaleur chaleur » = + 3 chaleurs).
  // Un nombre écrit APRÈS son icône (« titane 3 »), sans icône derrière lui, revient à cette icône (apres()).
  var suite = null;
  function apres() {
    var p = out[out.length - 1];
    if (num !== null && p && p.k === 'icon' && !p.explicit && p.n === 1 && !p.x) { if (num === 'X') p.x = 'X'; else if (num > 0) p.n = num; if (sign === '-' && !p.sign) p.sign = '-'; p.explicit = true; }
  }
  (items || []).forEach(function (it, rang) {
    if (rang === items.length - 1 && it.type === 'number') { chiffre(it); apres(); return; }
    if (it.type === 'number') { chiffre(it); return; }
    jeton(it);
  });
  return out;
  function chiffre(it) {
    {
      var v = String(it.value || '').trim().replace(/^[−–]\s*/, '-');
      var li = limite(v); if (li) { max = li; if (num !== 'X') num = null; maxSeul = !/x/i.test(v.replace(/max(imum)?/ig, '')); return; }
      if (/^max(imum)?\.?$/i.test(v)) { maxSeul = true; return; }
      if (maxSeul && !max && /^\d+$/.test(v)) { max = Number(v); return; }
      if (/^[+-]?\d+$/.test(v)) { num = Math.abs(parseInt(v, 10)); if (v.charAt(0) === '-') sign = '-'; }
      else if (/x/i.test(v)) num = 'X';
      return;
    }
  }
  function jeton(it) {
    if (it.type === 'symbol') {
      if (it.value === '-' || it.value === '+') { if (num !== null) { apres(); num = null; } sign = it.value; suite = null; return; }
      apres();
      out.push({ k: 'sym', v: it.value, prod: !!it.production, boite: it.boite || 0 }); num = null; sign = ''; max = 0; maxSeul = false; suite = null; return;
    }
    if (it.type !== 'icon' || !it.icon) return;
    // Point 716 : une croix rouge lue juste après la pastille « PV −? » = la pastille est barrée.
    if (it.icon === 'misc/red_cross') { var pv = out[out.length - 1]; if (pv && pv.key === 'misc/vp_negatif_inconnu') pv.barre = true; return; }
    var t = { k: 'icon', key: it.icon, n: 1, x: '', sign: sign, obg: !!it.otherPlayer, marker: it.marker || '', free: !!it.free, prod: !!it.production, boite: it.boite || 0, yob: !!it.yellowOutline };
    // Point 197 : bonus d'adjacence (ressource ou M€ entourés de jaune) collé à une tuile spéciale entourée de jaune.
    var pt = out[out.length - 1], ptN = pt && pt.k === 'icon' ? Catalogue.numero(pt.key) : -1;
    if (t.yob && !t.prod && ptN >= 0 && pt.yob && (blockList[ptN].folder === 'special_tiles' || blockList[ptN].folderOwner === 'special_tiles') && /^(resources|misc\/megacredit)/.test(it.icon)) {
      var rk = it.icon === 'misc/megacredit' ? 'megacredit:' + (parseInt(it.value, 10) || 1) : it.icon.replace('resources/', '');
      (pt.adj = pt.adj || []).push(rk); num = null; sign = ''; return;
    }
    var v2 = String(it.value || '').trim().replace(/^[−–]\s*/, '-'), l2 = limite(v2);
    if (l2) { max = l2; maxSeul = !/x/i.test(v2.replace(/max(imum)?/ig, '')); v2 = ''; }
    if (/^[+-]?\d+$/.test(v2)) { t.n = Math.abs(parseInt(v2, 10)) || 1; if (v2.charAt(0) === '-') { t.sign = '-'; if (t.key === 'misc/megacredit' && !t.prod) t.dedans = true; } else if (v2.charAt(0) === '+' && !t.sign) t.sign = '+'; }
    else if (/x/i.test(v2)) t.x = 'X';
    if (t.key === 'misc/megacredit' && (v2 === '0' || num === 0)) t.x = '0';   // point 694 : pièce « 0 »
    if (num === 'X') t.x = 'X'; else if (num) t.n = num;
    if (max) { t.max = max; if (num === null) { t.x = 'X'; t.maxDit = maxSeul; } t.explicit = true; max = 0; maxSeul = false; }
    var p = out[out.length - 1];
    // Signe hérité (point 774) : même boîte de production, ou même icône que celle d'avant.
    if (!t.sign && suite && suite.prod === t.prod && suite.boite === t.boite && (t.prod || (p && p.k === 'icon' && p.key === t.key))) { t.sign = suite.s; t.herite = true; }
    if (num === null && !v2 && p && p.k === 'icon' && p.key === t.key && p.prod === t.prod && p.boite === t.boite && p.obg === t.obg && p.marker === t.marker && p.free === t.free && p.sign === t.sign && !p.x && !p.explicit) p.n++;
    else { if (num !== null || v2) t.explicit = true; out.push(t); }
    suite = t.sign ? { s: t.sign, prod: t.prod, boite: t.boite } : null;
    num = null; sign = '';
  }
}
function plusDevant(id) { var l = aLayers[id]; if (l && l.type === 'block' && l._sm && !l._sm.pos && !l._sm.neg) E().toggleSm(id, 'pos'); }
// Ligne du corps de carte.
// perdu(clé) (facultatif) : la carte dit « Diminuez votre production de … » pour cette ressource (point 526).
function buildBodyRow(items, report, perdu) {
  var box = null, lastProd = null, lastIcon = null, boite = 0;
  tokens(items).forEach(function (t) {
    if (t.prod) {
      if (t.boite && boite && t.boite !== boite) { box = null; lastProd = null; }   // deux boîtes côte à côte
      boite = t.boite || boite;
      if (!exists(box)) {
        deselectAll(); E().zone = null; addProduction(); box = prodId(); lastProd = box;
      }
      if (t.k === 'sym') {
        if (t.v === '/') { add('misc/bar', lastProd || box); }
        else if (t.v === 'OR') { var o = add('misc/or', lastProd || box); if (o) lastProd = o; }
        return;
      }
      var seule = lastProd === box;
      var id = add(t.key, lastProd || box);
      if (!id) { report.push('Icône ' + t.key + ' non créée'); return; }
      var l = aLayers[id];
      // Point 774 : un badge seul dans une boîte de production (« Main-d'œuvre robotique ») : pas de « / » ajouté devant lui.
      if (_import && seule && t.key.indexOf('tags/') === 0 && l._sm) l._sm.seul = 1;
      // Signe hérité de l'icône d'avant (point 774) : il cède devant le texte de la carte, qui dit ce qui est perdu (point 526).
      if (t.herite && t.sign === '-' && _import && perdu && !perdu(t.key)) t.sign = '';
      if (l._sm && l._sm.g && t.sign === '-') { l._sm.row = 'neg'; l._sm.psg = '-'; }
      // Point 526 : une icône posée après une perte la suivait dans la ligne « − » (« −1 énergie, +3 M€ » devenait « −3 M€ »).
      else if (_import && perdu && l._sm && l._sm.g && l._sm.row === 'neg' && (t.sign === '+' || !perdu(t.key))) { l._sm.row = 'pos'; if (t.sign === '+') l._sm.psg = '+'; else delete l._sm.psg; }
      else if (_import && l._sm && l._sm.g && t.sign === '+') l._sm.psg = '+';   // « + » imprimé : gardé
      decorate(id, t);
      var bx = boxOf(aLayers[id] || {}); if (bx) arrangeProd(bx);
      lastProd = exists(id) ? id : lastProd;
      return;
    }
    box = null; lastProd = null; boite = 0;
    if (t.k === 'sym') {
      if (t.v === 'OR') add('misc/or', lastIcon);
      else if (t.v === '*') add('misc/asterisc', lastIcon);
      else if (t.v === '/') add('misc/bar', null);
      else if (t.v === 'arrow' && lastIcon && vertical()) { var fl = add('misc/arrow_black', null); if (fl) { aLayers[fl]._rang = 1; placeInBody(fl); } }   // point 735 : « acier / titane → 2 M€ », la flèche se perdait
      return;
    }
    var id2 = add(t.key, null);
    if (!id2) { report.push('Icône ' + t.key + ' non créée'); return; }
    if (t.sign === '-') E().toggleSm(id2, 'neg');
    else if (t.sign === '+' && _import && !t.herite) plusDevant(id2);   // point 774 : « + » imprimé hors d'une boîte de production
    decorate(id2, t);
    lastIcon = exists(id2) ? id2 : lastIcon;
  });
}
// Flux de création de séries, C1 : dans une rangée d'action / d'effet, l'ordre des icônes est celui de leurs positions. Les
// « / » (et les « OU ») posés par un clic tombaient après les icônes (« plante animal microbe // ») : chaque élément reprend
// ici la place lue sur la carte (« plante / animal / microbe ») avant que la rangée ne se mette en page.
function rangerDansLOrdre(suite, anchor, cote) {
  var liste = suite.filter(function (id) { return exists(id); });
  if (liste.length < 2) return;   // point 286 : toujours, pour que la rangée garde exactement l'ordre imprimé
  var cy = anchor.y + anchor.height / 2;
  liste.forEach(function (id, i) {
    var l = aLayers[id];
    l.x = cote === 'L' ? anchor.x - 1200 + i : anchor.x + anchor.width + 1 + i;   // la rangée est triée par le bord gauche
    l.y = cy - l.height / 2; l._rowA = uidOf(anchor);
  });
}
// Point 772 : flèche ou deux-points de plus dans une rangée qui a déjà son signe principal. Posé sans passer par le clic de la barre
// de gauche (qui en ferait une rangée de plus) ; `_rowA` le rattache à la rangée, `topRows()` le range avec les icônes.
function lien2(v, anchor) {
  var i = Catalogue.numero(v === 'arrow' ? 'misc/arrow' : 'misc/colon'); if (i < 0) return null;
  var avant = E().quiet, before = ddcount, id = null;
  E().quiet = true;
  try { deselectAll(); E().zone = null; addBlock(i); } finally { E().quiet = avant; }
  for (var n = before; n < ddcount; n++) { var k = 'dragdropdiv' + n; if (exists(k) && aLayers[k].type === 'block' && aLayers[k].iNum === i) { id = k; break; } }
  if (!id) return null;
  var l = aLayers[id], ar = v === 'arrow';
  l.height = Math.round(anchor.height * (ar ? 1 : 1)); l.width = ar ? Math.round(l.height * 116 / 55) : Math.max(4, Math.round(l.height * 11 / 55));
  l._rowA = uidOf(anchor); l._auto = false; l._top = true;
  l.y = Math.round(anchor.y + anchor.height / 2 - l.height / 2); l.x = anchor.x + anchor.width + 1;
  return id;
}
// Rangée d'action / d'effet d'une carte bleue : chaque élément va du bon côté de la flèche (ou des deux-points).
function buildTopRow(items, anchor, report) {
  var k = -1;
  items.forEach(function (it, i) { if (k < 0 && it.type === 'symbol' && (it.value === 'arrow' || it.value === ':' || it.value === '=')) k = i; });
  var sides = k < 0 ? [['R', items]] : [['L', items.slice(0, k)], ['R', items.slice(k + 1)]];
  sides.forEach(function (sd) {
    var zone = { k: 'row', a: uidOf(anchor), s: sd[0] }, box = null, lastProd = null, last = null, suite = [];
    tokens(sd[1]).forEach(function (t) {
      if (t.prod) {
        if (!exists(box)) { deselectAll(); E().zone = zone; addProduction(); E().zone = null; box = prodId(); lastProd = box; suite.push(box); }
        if (t.k === 'sym') { if (t.v === '/') add('misc/bar', lastProd || box); return; }
        var id = add(t.key, lastProd || box);
        if (!id) { report.push('Icône ' + t.key + ' non créée'); return; }
        if (aLayers[id]._sm && aLayers[id]._sm.g && t.sign === '-') { aLayers[id]._sm.row = 'neg'; aLayers[id]._sm.psg = '-'; }
        decorate(id, t); var bx = boxOf(aLayers[id] || {}); if (bx) arrangeProd(bx);
        lastProd = exists(id) ? id : lastProd; return;
      }
      box = null; lastProd = null;
      if (t.k === 'sym') {
        // « OU » en tête de rangée : le modèle « Deux actions » le dessine déjà (sinon il tomberait dans le corps de carte).
        if (t.v === 'OR') { if (last) suite.push(add('misc/or', last)); }
        else if (t.v === '*') add('misc/asterisc', last);
        else if (t.v === '/') suite.push(add('misc/bar', last));
        else if (t.v === '=' && last) suite.push(add('misc/equals', last));   // point 286 : « plante : plante = 3 M€ »
        // Point 772 : deuxième flèche ou deux-points de la rangée (« 1 M€ → microbe* : science », « → microbe OU 2 microbes → oxygène ») :
        // un élément de la rangée, à sa place dans l'ordre imprimé (avant, il était perdu).
        else if (t.v === 'arrow' || t.v === ':') { var l2 = lien2(t.v, anchor); if (l2) suite.push(l2); }
        return;
      }
      var id2 = add(t.key, last && sd[0] === 'L' ? last : null, last && sd[0] === 'L' ? null : zone);
      if (!id2) { report.push('Icône ' + t.key + ' non créée'); return; }
      if (t.sign === '-') E().toggleSm(id2, 'neg');
      else if (t.sign === '+' && _import && !t.herite) plusDevant(id2);   // point 774
      decorate(id2, t);
      if (exists(id2)) { last = id2; suite.push(id2); }
    });
    rangerDansLOrdre(suite, anchor, sd[0]);
  });
  E().layoutTopRows();
}
// Rangée d'un cadre EFFET / ACTION (Prélude, corporation) : la flèche ou les deux-points d'abord, puis chaque élément de son côté.
function buildPanelRow(items, panel, report) {
  var zu = uidOf(panel), k = -1;
  items.forEach(function (it, i) { if (k < 0 && it.type === 'symbol' && (it.value === 'arrow' || it.value === ':' || it.value === '=')) k = i; });
  E().hzZone = zu;
  try {
    var anc = null;
    if (k >= 0) {
      var sym = items[k].value, ak = sym === 'arrow' ? 'misc/arrow' : sym === '=' ? 'misc/equals' : 'misc/colon';
      deselectAll(); selectId(idOfLayer(panel));
      var before = ddcount; addBlock(Catalogue.numero(ak));
      for (var n = before; n < ddcount; n++) { var id0 = 'dragdropdiv' + n; if (exists(id0) && aLayers[id0].type === 'block') { anc = id0; break; } }
    }
    var sides = k < 0 ? [['R', items]] : [['L', items.slice(0, k)], ['R', items.slice(k + 1)]];
    sides.forEach(function (sd) {
      var box = null, lastProd = null;
      tokens(sd[1]).forEach(function (t) {
        var made = [];
        var b0 = ddcount;
        if (t.prod) {
          if (!exists(box)) { deselectAll(); addProduction(); box = prodId(); lastProd = box; made.push(box); }
          if (t.k === 'sym') { if (t.v === '/') add('misc/bar', lastProd || box); return; }
          var id = add(t.key, lastProd || box);
          if (!id) { report.push('Icône ' + t.key + ' non créée'); return; }
          if (aLayers[id]._sm && aLayers[id]._sm.g && t.sign === '-') { aLayers[id]._sm.row = 'neg'; aLayers[id]._sm.psg = '-'; }
          decorate(id, t); var bx = boxOf(aLayers[id] || {}); if (bx) arrangeProd(bx);
          lastProd = exists(id) ? id : lastProd;
        } else {
          box = null; lastProd = null;
          if (t.k === 'sym') { if (t.v === '/') add('misc/bar', null); else if (t.v === '*') add('misc/asterisc', null); else if (t.v === '=' && anc) { add('misc/equals', null); marquer(); } return; }
          var id2 = add(t.key, null);
          if (!id2) { report.push('Icône ' + t.key + ' non créée'); return; }
          if (t.sign === '-') E().toggleSm(id2, 'neg');
          decorate(id2, t); made.push(id2);
        }
        // Côté de la flèche : chaque nouvel élément de la zone (pas les icônes rangées dans une boîte).
        marquer();
        function marquer() {
          if (anc) for (var n2 = b0; n2 < ddcount; n2++) {
            var l2 = aLayers['dragdropdiv' + n2];
            if (l2 && l2._hz === zu && !boxOf(l2)) l2._hzRow = { a: uidOf(aLayers[anc]), s: sd[0] };
          }
        }
      });
    });
  } finally { E().hzZone = null; }
}
function rowKind(row) {
  var s = (row.items || []).filter(function (it) { return it.type === 'symbol'; }).map(function (it) { return it.value; });
  // Point 772 : flèche ET deux-points dans la même rangée : le premier des deux tient la rangée (« 1 M€ → microbe* : science » = action).
  var f = s.indexOf('arrow'), d = s.indexOf(':');
  if (f >= 0 && d >= 0) return f < d ? 'a' : 'e';
  return d >= 0 || s.indexOf('=') >= 0 ? 'e' : 'a';
}
function anchors() {
  var bt = BLUE_TOP[E().templateName()]; if (!bt) return [];
  return ids().map(L).filter(function (l) { return l && l.type === 'block' && cat(l) === 'misc' && (src(l) === 'arrow' || src(l) === 'colon' || src(l) === 'equals') && l.y >= bt[0] - 30 && l.y <= bt[1] + 30; })
    .sort(function (a, b) { return a.y - b.y; });
}
// Point 578 : « Nécessite 3 badges Jovien » : le nombre ÉCRIT sur la carte (chiffre ou lettres), quand un seul badge est demandé.
var NOMBRES_ECRITS = { deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, two: 2, three: 3, four: 4, five: 5, seven: 7 };
function badgesEcrits(req, f) {
  var cles = (req.icons || []).filter(function (k, i, a) { return a.indexOf(k) === i; });
  if (cles.length !== 1 || cles[0].indexOf('tags/') !== 0) return 0;
  var d = f && f.description, t = String((d && (d.fr || d.source)) || (typeof d === 'string' ? d : '')) + ' . ' + String(req.source || '');
  var m = /(?:n[ée]cessite|requires?|demande)\s+(?:au moins\s+|que vous ayez\s+(?:au moins\s+)?|d[’']avoir\s+(?:au moins\s+)?)?(\d+|[a-z]+)\s+(?:badges?|[a-z]+\s+tags?)/i.exec(t);
  return m ? Number(m[1]) || NOMBRES_ECRITS[m[1].toLowerCase()] || 0 : 0;
}
function buildReq(req, report, f) {
  if (!req || !req.icons || !req.icons.length) return;
  add(req.mode === 'max' ? 'requisites/max_big' : 'requisites/min_medium', null);
  var val = parseInt(String(req.valueText || '').replace(/[^\d-]/g, ''), 10), placed = {}, ecrit = badgesEcrits(req, f);
  if (ecrit > 1) val = ecrit;
  req.icons.slice(0, 3).forEach(function (key) {
    // Le nombre lu est déjà posé : une icône de plus ne l'augmente pas.
    if (placed[key]) { if (key.indexOf('tags/') === 0 && val > 1) return; setN(placed[key], (aLayers[placed[key]]._sm.n || 1) + 1); return; }
    var id = add(key, null, { k: 'req' });
    if (!id) { report.push('Prérequis ' + key + ' non créé'); return; }
    placed[key] = id;
    var l = aLayers[id];
    if (!isNaN(val)) {
      if (cat(l) === 'globalparameters') { ensureSm(l); l._sm.v = val; }
      else if (smKind(l) === 'icon' && val > 1) setN(id, val);
    }
  });
  arrangeReq();
}
function buildVP(vp, report) {
  if (!vp) return;
  var Q = function (key) { var i = Catalogue.numero(key); if (i < 0) return; E().quiet = true; try { addBlock(i); } finally { E().quiet = false; } };
  if (vp.kind === 'fixed' || vp.kind === 'negative') {
    var v = Math.abs(Number(vp.value) || 1);
    if (v > 5) { report.push('PV : ' + v + ' ramené à 5'); v = 5; }
    Q('VPs/blank'); Q('VPs/' + v); if (vp.kind === 'negative' || Number(vp.value) < 0) Q('VPs/VPnegative');
    handleVPChange(true);
  } else if (vp.kind === 'per_resource' && vp.resource) {
    Q('VPs/blank'); Q('VPs/' + (Number(vp.value) === 2 ? 2 : 1) + '_for'); handleVPChange(true);
    var id = add(vp.resource, null, { k: 'vp' });
    if (id && vp.per > 1) setN(id, vp.per);
  }
}
function presetFor(f, tpl) {
  var p = { tpl: tpl };
  if (!BLUE_TOP[tpl]) return p;
  var top = (f.body || []).filter(function (r) { return r.zone === 'effect'; });
  var kinds = top.map(rowKind);
  if (!kinds.length && f.effectAction && f.effectAction.kind === 'effect') kinds = ['e'];
  if (kinds.length === 1 && kinds[0] === 'e') p.colon = true;
  if (kinds.length >= 2) p.dual = kinds[0] === 'e' && kinds[1] === 'e' ? 'ee' : (kinds[0] === 'a' && kinds[1] === 'a') ? 'aa' : 'ae';
  return p;
}
// opts.import (refonte de l'import, 13/12/2026) : même construction que des clics, mais carte FIDÈLE à l'originale :
// titre traduit fidèlement (jamais le titre court), description et textes d'effet tels qu'imprimés (pas de texte
// automatique), pas d'« Harmoniser » (Julien le lance lui-même). opts.onRow(rangée, premier n°, dernier n°) : calques
// créés pour chaque rangée du corps, pour les recaler ensuite à leur position d'origine.
function build(f, opts) {
  // Points 276 et 278 (23 décembre) : le sélecteur « Un clic place dans : » de la colonne de gauche (retenu d'une visite à
  // l'autre) détournait la construction : réglé sur « Prérequis », toutes les icônes de l'effet après la première barre
  // partaient dans l'encadré à droite du coût, et les barres restées seules se suivaient (« // »). La construction ne dépend
  // plus du réglage de l'utilisateur : badges du haut, prérequis et rangées reçoivent chacun leurs icônes, rien d'autre.
  var mode0 = tagMode; _import = !!(opts && opts.import);
  try { tagMode = 'top'; return construire(f, opts || {}); } finally { tagMode = mode0; _import = false; }
}
// Icônes d'une rangée : un badge y reste un badge de la rangée, jamais un badge du haut de la carte.
function dansLaRangee(fn) { var m = tagMode; tagMode = 'body'; try { return fn(); } finally { tagMode = m; } }
function construire(f, opts) {
  var imp = !!opts.import;
  var report = [], tpl = TMImport.templateKey(f), Er = E();
  // Point 90 : la carte construite (import, générateur) apporte ses propres M€ de départ : pas d'icône M€ ajoutée d'office.
  Er._noStartMC = true; try { Er.startPreset(presetFor(f, tpl)); } finally { Er._noStartMC = false; }
  var r = Er.roles();
  var title = imp ? ((f.title && f.title.fr) || '') : ((f.title && (f.title.short || f.title.fr)) || '');
  if (title && r.title) Er.applyTitle(title);
  if (r.cost && f.cost !== null && f.cost !== undefined && f.cost !== '') aLayers[r.cost].data = String(f.cost);
  if (r.flavor && aLayers[r.flavor]) {
    var fl = (f.flavor && f.flavor.fr) || '';
    if (fl) aLayers[r.flavor].data = fl.replace(/\s*\.\s*$/, '');
    else if (imp) { removeLayer(r.flavor); if (r.line && exists(r.line)) removeLayer(r.line); }
  }
  // Badges en haut à droite.
  // Import : badges lus de gauche à droite, mais le premier clic prend la case la plus à droite : on clique de droite à gauche.
  var tagList = (f.tags || []).slice(0, 3); if (imp) tagList.reverse();
  tagList.forEach(function (tg) { if (!add('tags/' + tg, null, vertical() ? { k: 'tags' } : null)) report.push('Badge ' + tg + ' non créé'); });
  if ((f.tags || []).length > 3) report.push('Plus de 3 badges : les suivants sont ignorés');
  var MOTS = { megacredit: 'm€|m\\$|megacr', steel: 'acier', titanium: 'titane', plant: 'plante', power: '[ée]nergie', heat: 'chaleur' };
  var pertes = (String(f.description && f.description.fr || '').toLowerCase().match(/(?:diminu|r[ée]dui|baiss|perd)(?:(?!augment)[^.])*/g) || []).join(' ');
  function perdu(cle) { var m = MOTS[String(cle).split('/')[1]]; return !m || new RegExp(m).test(pertes); }
  function bodyRow(row) {
    var s = ddcount;
    dansLaRangee(function () { buildBodyRow(row.items || [], report, perdu); });
    if (opts.onRow) opts.onRow(row, s, ddcount);
  }
  if (vertical()) {
    buildReq(f.requirement, report, f);
    var top = (f.body || []).filter(function (row) { return row.zone === 'effect'; }), an = anchors();
    // Ordre des rangées : les actions d'abord, comme les modèles « Action + effet ».
    if (top.length >= 2 && rowKind(top[0]) === 'e' && rowKind(top[1]) === 'a') top = [top[1], top[0]];
    top.forEach(function (row, i) { if (an[i]) dansLaRangee(function () { buildTopRow(row.items || [], an[i], report); }); else report.push('Rangée d’effet en trop ignorée'); });
    (f.body || []).filter(function (row) { return row.zone !== 'effect'; }).forEach(bodyRow);
    buildVP(f.vp, report);
  } else {
    // Prélude, corporation (lot B) : rangées du corps dans la zone d'effet immédiat (boîte de production comprise),
    // rangées « effect » dans les cadres EFFET / ACTION (ajoutés au besoin), rangées construites autour de la flèche ou des deux-points.
    var effRows = (f.body || []).filter(function (row) { return row.zone === 'effect'; });
    if (effRows.length && typeof hzPanels === 'function') {
      var ek = f.effectAction && f.effectAction.kind;
      var kinds = effRows.map(function (row) { return effRows.length === 1 && (ek === 'effect' || ek === 'action') ? ek.charAt(0) : rowKind(row); }), fam = E().templateName();
      if (!hzPanels().length || (fam === 'prelude' && effRows.length > hzPanels().length)) {
        var hasA = kinds.indexOf('a') >= 0, hasE = kinds.indexOf('e') >= 0;
        E().hzSetVariant(fam + (hasA && hasE ? '_double' : hasA ? '_action' : fam === 'prelude' ? '_effet' : ''));
      }
      if (fam === 'corporation' && hzPanels().length === 1 && effRows.length === 1) hzPanels()[0].titre = kinds[0] === 'a' ? 'ACTION' : 'EFFET';
    }
    var pans = typeof hzPanels === 'function' ? hzPanels() : [];
    (f.body || []).filter(function (row) { return row.zone !== 'effect'; }).forEach(function (row) {
      E().hzZone = 'body'; try { bodyRow(row); } finally { E().hzZone = null; }
    });
    effRows.forEach(function (row, i) {
      var p = pans[Math.min(i, pans.length - 1)];
      if (!p) { E().hzZone = 'body'; try { bodyRow(row); } finally { E().hzZone = null; } return; }
      dansLaRangee(function () { buildPanelRow(row.items || [], p, report); });
    });
  }
  r = Er.roles();
  if (imp) {
    // Textes de la carte d'origine, tels quels (traduits si la carte est en anglais).
    try { Er.refreshTexts(true); } catch (e) { console.warn(e); }
    r = Er.roles();
    var dI = r.description ? aLayers[r.description] : null, txt = (f.description && f.description.fr) || '';
    var eff = (f.effectAction && f.effectAction.fr) || '', texts = effectTextLayers();
    // Pas de zone de texte d'effet sur ce modèle (corporation…) : l'effet passe en tête de la description.
    // Point 4 (13 décembre) : un texte d'action ou d'effet est TOUJOURS entre parenthèses, comme sur les cartes officielles.
    if (eff && !texts.length) { txt = Er.paren(eff) + (txt ? '\n' + txt : ''); eff = ''; }
    if (dI) {
      // Point 12 : taille officielle du site (27), même si la place manque (Julien corrige ensuite).
      if (txt) { dI.data = txt.replace(/(\d) (?=\S)/g, '$1\u00a0'); dI.height = DESC_H; delete dI._autoText; delete dI._autoFull; delete dI._autoShort; }
      else removeLayer(r.description);
    }
    if (texts.length) {
      // Deux rangées (Action + Effet…) : le texte se coupe au deuxième « Action : » / « Effet : ».
      var parts = texts.length > 1 ? eff.split(/\s+(?=(?:Action|Effet) : )/) : [eff];
      if (parts.length > texts.length) parts = [parts.slice(0, parts.length - texts.length + 1).join(' ')].concat(parts.slice(parts.length - texts.length + 1));
      texts.forEach(function (t2, i) {
        var p = parts[i] || '';
        if (p) { t2.data = Er.paren(p.trim()).replace(/(\d) (?=\S)/g, '$1\u00a0'); t2.height = DESC_H; delete t2._autoText; }
        else if (i > 0 || !eff) removeLayer(idOfLayer(t2));
      });
    }
    try { Er.layoutFlavor(); } catch (e) { console.warn(e); }
    // Prélude, corporation : les zones se rangent avec les textes définitifs (le texte peut prendre 2 lignes).
    if (!vertical() && E().hzLayoutAll) { try { E().hzLayoutAll(); } catch (e) { console.warn(e); } }
    refreshNames(); drawProject();
    return report;
  }
  // Description et textes d'action / d'effet : écrits automatiquement d'après les icônes (point 190).
  if (r.description && aLayers[r.description]) { var d = aLayers[r.description]; d.data = DESC_PH; d._autoText = DESC_PH; delete d._autoFull; }
  try { Er.refreshTexts(true); } catch (e) { console.warn(e); }
  r = Er.roles();
  var dl = r.description ? aLayers[r.description] : null, claudeDesc = (f.description && f.description.fr) || '';
  if (dl && dl.data === DESC_PH) {
    if (claudeDesc) { dl.data = claudeDesc.replace(/(\d) (?=\S)/g, '$1 '); delete dl._autoText; } else removeLayer(r.description);
  }
  Er._silentHarmo = true;
  try { Er.harmonize(); } catch (e) { console.warn(e); } finally { Er._silentHarmo = false; }
  refreshNames(); drawProject();
  undoHistory = []; undoIndex = -1; saveToHistory();
  if (typeof autoSaveImmediately === 'function') autoSaveImmediately();
  if (window.TMCartes) TMCartes.commencee();
  // Point 192 : le titre est prêt à être retouché.
  r = Er.roles();
  if (r.title && exists(r.title)) { deselectAll(); selectId(r.title); if (typeof focusContentField === 'function') focusContentField(); }
  return report;
}
// Textes d'action / d'effet de la zone du haut d'une carte bleue, de haut en bas.
function effectTextLayers() {
  var out = [];
  ids().forEach(function (id) { var l = aLayers[id]; if (l && l.type === 'text' && (l.role === 'effect' || l.role === 'effect2')) out.push(l); });
  return out.sort(function (a, b) { return a.y - b.y; });
}
function idOfLayer(l) { for (var k in aLayers) if (aLayers[k] === l) return k; return null; }
function wantImage() { var v = lsGet(LS_IMG); return v === null || v === undefined || v === '' ? true : v === '1'; }
function create(fiche, opts) {
  opts = opts || {};
  // La carte en cours n'est plus perdue : elle reste dans « 🗂️ Mes cartes » (plus de question).
  // Point 109 (habillage 6) : une carte de série générée en arrière-plan est construite par TMSeries (déjà enregistrée).
  if (window.TMCartes && !opts.sansEnregistrer) TMCartes.enregistrer();
  var fontsReady = (document.fonts && document.fonts.load)
    ? Promise.all(['40px Prototype', 'italic bold 26px Pagella', '27px Pagella'].map(function (f) { return document.fonts.load(f).catch(function () {}); }))
    : Promise.resolve();
  return fontsReady.then(function () {
    if (typeof hideStart === 'function') { try { hideStart(); } catch (e) { console.warn("[TM]", e); } }
    var report;
    try { report = window.TMJournal ? TMJournal.silence(function () { return build(fiche); }) : build(fiche); } catch (err) { console.error(err); report = ['Erreur inattendue : ' + (err && err.message || err)]; }
    if (report.length && typeof toast === 'function') toast('Carte générée. ' + report.join(' · '));
    // Point 194 : une illustration générée et posée tout de suite (case cochée par défaut).
    if (!opts.sansImage && wantImage() && window.TMAssist && TMAssist.hasImageKey && TMAssist.hasImageKey()) { try { TMAssist.autoImage(); } catch (e) { console.warn(e); } }
    return report;
  });
}
window.TMGenBuild = { create: create, build: build, tokens: tokens, wantImage: wantImage, LS_IMG: LS_IMG };
})();
