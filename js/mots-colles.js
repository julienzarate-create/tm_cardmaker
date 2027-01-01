"use strict";
// ============================================================
// MOTS COLLÉS (point 798, 1er janvier 2027) : « quelleproduction » au lieu de « quelle production ».
// Gratuit, sans IA : un mot de la carte qui n'existe pas en français et qui se coupe en deux mots qui existent est souligné d'une vague rouge,
// directement sur la carte. La vague est un élément de la PAGE posé par-dessus la carte : elle n'est jamais dans l'image exportée, ni dans le
// RAW, ni dans les vignettes. Un clic ouvre une petite bulle : la correction (« quelle production ») ou « Ignorer » (TMIgnore, gardé pour
// cette carte). Rien ne bloque « Valider la carte ».
// Mots français : donnees/mots-fr.js (filtre de Bloom fabriqué par tests/outils/mots-fr.js), chargé seulement quand une carte a du texte.
// Pour éviter les fausses alertes : titre jamais vérifié (noms propres), mot avec une majuscule au milieu d'une phrase ignoré (nom propre),
// mots du jeu connus (MOTS_JEU), morceau de 3 lettres ou moins accepté seulement si c'est un petit mot courant (PETITS).
// TMMots.colles(texte) -> [{ mot, debut, correction }] ; TMMots.pret() ; TMMots.apresDessin() (appelé à la fin de chaque dessin à l'écran).
// ============================================================
var TMMots = (function () {
  var VERSION = "1", LONGUEUR_MIN = 6;
  var MOTS_JEU = "mégacrédit mégacrédits terraformation terraformer terraformé terraformée prérequis corpo corpos deimos phobos ganymède callisto titan europa cérès vesta io triton miranda pluton jovien joviens jovienne joviennes vénusien vénusienne astéroïde astéroïdes flotteur flotteurs microbe microbes nt pv prélude préludes tharsis hellas elysium".split(" ");
  var PETITS = "le la les de des du un une en et ou où à au aux ce ces se sa son ses ne ni si il ils on y par sur pour pas que qui est ont a as sans sous vos nos mes tes ton mon ma ta leur plus tout dans avec chez vers peu très bien mal car donc or mais je tu nous vous elle eux lui me te cet été eau air feu mer sol gaz fer lot jeu tour vie sud est nord fin bas haut par dix six un deux".split(" ");
  var jeu = {}, petits = {}; MOTS_JEU.forEach(function (m) { jeu[m] = 1; }); PETITS.forEach(function (m) { petits[m] = 1; });
  var filtre = null, attente = null, echec = false;
  function norme(m) { return String(m).toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae"); }
  // Les deux empreintes doivent rester celles de tests/outils/mots-fr.js.
  function h1(s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
  function h2(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) | 0; return (h | 1) >>> 0; }
  function dansFiltre(m) {
    var a = h1(m), b = h2(m);
    for (var i = 0; i < filtre.k; i++) { var j = (a + i * b) % filtre.m; if (!(filtre.bits[j >> 3] & (1 << (j & 7)))) return false; }
    return true;
  }
  function connu(m) { m = norme(m); return !!jeu[m] || (!!filtre && dansFiltre(m)); }
  function installer(d) {
    var bin = atob(d.bits), bits = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) bits[i] = bin.charCodeAt(i);
    filtre = { m: d.m, k: d.k, bits: bits };
  }
  function pret() {
    if (filtre) return Promise.resolve(true);
    if (echec) return Promise.resolve(false);
    if (attente) return attente;
    attente = new Promise(function (ok) {
      if (window.TM_MOTS_FR) { installer(window.TM_MOTS_FR); ok(true); return; }
      var s = document.createElement("script"); s.src = "donnees/mots-fr.js?v=" + VERSION;
      s.onload = function () { try { installer(window.TM_MOTS_FR); ok(true); } catch (e) { console.warn("[TM]", e); echec = true; ok(false); } };
      s.onerror = function () { echec = true; ok(false); };
      document.head.appendChild(s);
    });
    return attente;
  }
  // Meilleure coupe d'un mot inconnu en deux mots connus (les deux morceaux les plus longs possible), ou null.
  function couper(mot) {
    var m = norme(mot), best = null;
    for (var i = 2; i <= m.length - 2; i++) {
      var a = m.slice(0, i), b = m.slice(i);
      if ((a.length <= 3 && !petits[a]) || (b.length <= 3 && !petits[b])) continue;
      if (!connu(a) || !connu(b)) continue;
      var q = Math.min(a.length, b.length); if (!best || q > best.q) best = { i: i, q: q };
    }
    return best ? best.i : null;
  }
  var LETTRES = /[A-Za-zÀ-ÖØ-öø-ÿŒœ]+/g;
  function colles(texte) {
    var out = []; if (!filtre) return out;
    var t = String(texte || ""), m; LETTRES.lastIndex = 0;
    while ((m = LETTRES.exec(t))) {
      var mot = m[0]; if (mot.length < LONGUEUR_MIN || connu(mot)) continue;
      // Nom propre : majuscule au début, minuscules ensuite, ailleurs qu'en début de phrase.
      var maj = mot.charAt(0) !== mot.charAt(0).toLowerCase(), tout = mot === mot.toUpperCase(), avant = t.slice(0, m.index).replace(/[\s(«"“]+$/, "");
      if (maj && !tout && avant && !/[.!?:]$/.test(avant)) continue;
      // Élision collée au mot d'avant (« d’oxygène ») : le mot seul est déjà vérifié par le découpage sur l'apostrophe.
      var i = couper(mot); if (i === null) continue;
      out.push({ mot: mot, debut: m.index, correction: mot.slice(0, i) + " " + mot.slice(i) });
    }
    return out;
  }

  // ---------- Sur la carte ----------
  var boite = null, bulle = null, minuterie = null, memo = {};
  function E() { return window.TMErgo; }
  function carteCle() {
    var n = null, s = ""; try { var x = window.TMNum && TMNum.etat ? TMNum.etat() : null; if (x && x.num !== null && x.num !== undefined) { n = x.num; s = x.serie || ""; } } catch (e) { console.warn("[TM]", e); }
    var t = ""; try { t = E().cardTexts().title; } catch (e) { console.warn("[TM]", e); }
    return TMIgnore.cle(s, n, t);
  }
  function signature(mot) { return "mots:" + norme(mot); }
  function textes() {
    var out = [];
    Object.keys(aLayers).forEach(function (id) {
      var l = aLayers[id]; if (!l || l.type !== "text" || l.hidden || E().isTitle(l)) return;
      var g = l.role || ""; if (/^(cost|req|fanmade|title)$/.test(g)) return;
      var d = String(l.data == null ? "" : l.data); if (d.length < LONGUEUR_MIN) return;
      out.push({ id: id, l: l, data: d });
    });
    return out;
  }
  // Alertes de la carte affichée : [{ id, mot, correction, x, y, w }] en unités de la carte (y = ligne de base).
  function alertes() {
    var out = [], cle = null;
    textes().forEach(function (t) {
      var c = memo[t.data] || (memo[t.data] = colles(t.data)); if (!c.length) return;
      if (cle === null) cle = carteCle();
      var lignes = null;
      c.forEach(function (a) {
        if (TMIgnore.est(cle, signature(a.mot))) return;
        if (!lignes) lignes = E().lignesPosees(t.l);
        var vu = a.mot.toLowerCase();
        for (var i = 0; i < lignes.length; i++) {
          var k = lignes[i].t.toLowerCase().indexOf(vu); if (k < 0) continue;
          out.push({ id: t.id, mot: a.mot, correction: a.correction, x: lignes[i].x + E().largeurTexte(t.l, lignes[i].t.slice(0, k)), y: lignes[i].by, w: E().largeurTexte(t.l, lignes[i].t.slice(k, k + vu.length)), h: Number(t.l.height) || 28 });
          break;
        }
      });
    });
    return out;
  }
  function fermerBulle() { if (bulle) { bulle.remove(); bulle = null; } }
  function vider() { if (boite) boite.innerHTML = ""; fermerBulle(); }
  function visible() {
    var c = document.getElementById("cmcanvas"); if (!c || !c.offsetParent || !c.offsetWidth) return null;
    return c;
  }
  function placer() {
    minuterie = null;
    var c = visible(); if (!c || !filtre || window.TM_CLEAN || (typeof reloading !== "undefined" && reloading)) { vider(); return; }
    var l; try { l = alertes(); } catch (e) { console.warn("[TM]", e); l = []; }
    if (!boite) { boite = document.createElement("div"); boite.id = "mots-colles"; }
    if (boite.parentNode !== c.offsetParent) c.offsetParent.appendChild(boite);
    var k = c.offsetWidth / c.width;
    boite.style.left = c.offsetLeft + c.clientLeft + "px"; boite.style.top = c.offsetTop + c.clientTop + "px";
    var sig = JSON.stringify([l, k]); if (boite._sig === sig) return; boite._sig = sig;
    boite.innerHTML = ""; fermerBulle();
    l.forEach(function (a) {
      var v = document.createElement("button"); v.type = "button"; v.className = "mc-vague"; v.title = "Deux mots collés ? Clique pour corriger ou ignorer";
      v.setAttribute("aria-label", "Mots collés : " + a.mot);
      v.style.left = Math.round(a.x * k) + "px"; v.style.top = Math.round((a.y - a.h * 0.8) * k) + "px"; v.style.width = Math.max(8, Math.round(a.w * k)) + "px"; v.style.height = Math.round(a.h * 1.1 * k) + "px";
      v.addEventListener("mousedown", function (e) { e.stopPropagation(); });
      v.addEventListener("click", function (e) { e.stopPropagation(); ouvrirBulle(a, v); });
      boite.appendChild(v);
    });
  }
  function ouvrirBulle(a, v) {
    fermerBulle();
    bulle = document.createElement("div"); bulle.className = "mc-bulle";
    bulle.style.left = v.style.left; bulle.style.top = (parseFloat(v.style.top) + parseFloat(v.style.height) + 4) + "px";
    var ok = document.createElement("button"); ok.type = "button"; ok.className = "as-btn as-compact"; ok.textContent = "« " + a.correction + " »"; ok.title = "Remplacer « " + a.mot + " » par « " + a.correction + " »";
    var non = document.createElement("button"); non.type = "button"; non.className = "as-btn alt as-compact"; non.textContent = "Ignorer"; non.title = "Ne plus souligner ce mot sur cette carte";
    ok.addEventListener("click", function (e) { e.stopPropagation(); corriger(a); });
    non.addEventListener("click", function (e) { e.stopPropagation(); TMIgnore.ignorer(carteCle(), signature(a.mot)); boite._sig = ""; placer(); });
    bulle.addEventListener("mousedown", function (e) { e.stopPropagation(); });
    bulle.appendChild(ok); bulle.appendChild(non); boite.appendChild(bulle);
  }
  function corriger(a) {
    var l = aLayers[a.id]; if (!l) return;
    var d = String(l.data || ""), i = d.indexOf(a.mot); if (i < 0) return;
    var auto = l._autoText !== undefined && l.data === l._autoText;
    l.data = d.slice(0, i) + a.correction + d.slice(i + a.mot.length); delete l._flow;
    if (auto) l._autoText = l.data;
    try {
      var g = l.role || "";
      if (E().apresPolice) E().apresPolice(l);   // même remise en page que pour une police plus large ou plus étroite : le texte reste où il est
      if (typeof selectedLayerId !== "undefined" && selectedLayerId === a.id) { var ch = document.getElementById("inputdata"); if (ch) ch.value = l.data; }
      void g;
    } catch (e) { console.warn("[TM]", e); }
    boite._sig = ""; drawProject(); saveToHistory();
  }
  function apresDessin() {
    if (window !== window.top) return;   // page cachée des coulisses : rien à montrer
    if (minuterie) return;
    minuterie = setTimeout(function () {
      if (!filtre) { if (!textes().length) { minuterie = null; vider(); return; } pret().then(function (ok) { minuterie = null; if (ok) apresDessin(); }); return; }
      placer();
    }, 250);
  }
  document.addEventListener("mousedown", function (e) { if (bulle && !bulle.contains(e.target)) fermerBulle(); }, true);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") fermerBulle(); });
  window.addEventListener("resize", function () { if (boite) { boite._sig = ""; apresDessin(); } });
  document.addEventListener("tm-alertes-ignorees", function () { if (boite) { boite._sig = ""; apresDessin(); } });
  return { pret: pret, connu: connu, colles: colles, alertes: alertes, apresDessin: apresDessin };
})();
