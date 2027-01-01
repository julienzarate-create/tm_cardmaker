// ============================================================
// Point 761 (31 décembre 2026) : alerte « Icônes et texte différents ».
// Le site compare ce que disent les ICÔNES de la carte et ce que dit son TEXTE de description, et ne parle que d'une contradiction FRANCHE :
// le même élément, un chiffre d'un côté, un autre chiffre de l'autre (icône énergie −2 dans la boîte de production, texte « de 3 »).
// Éléments comparés : production, ressources gagnées ou perdues, pioche, paramètres globaux (température, oxygène, Vénus), tuiles Océan, NT, PV fixes,
// et le prérequis (E.prerequisCites, point 460).
// DANS LE DOUTE, LE SITE SE TAIT : icône à astérisque, « X », « MAX », « par badge… », choix « OU », élément d'un adversaire, action ou effet (rangées du haut),
// phrase qu'il ne sait pas lire mot pour mot, tournure groupée (« vos productions de plantes et de chaleur de 1 chacune »), et toute carte qui porte
// une icône créée par l'auteur (image posée à la main, icône inconnue). Un élément présent d'un seul côté n'est jamais signalé.
// Jamais bloquant. Chaque alerte a son bouton « Ignorer », plus « Tout ignorer » : ignorée = plus montrée pour cette carte tant que ses icônes ou
// son texte ne changent pas (TMIgnore, js/alertes-ignorees.js : la signature contient les deux chiffres et la phrase).
//  - E.iconesTexte() : [{ sig, quoi, texte }] pour la carte en cours (ou la carte lue par « Analyser la série », dans son bac à sable) ;
//  - affichage : à la validation de la carte (panneau en bas à droite), et liste « Icônes et texte différents » de « Analyser la série ».
// ============================================================
(function () {
  "use strict";
  var MOTS = { megacredits: "M€", steel: "aciers?", titanium: "titanes?", plants: "plantes?", energy: "[ée]nergies?", heat: "chaleurs?" };
  var NOM = { megacredits: "M€", steel: "acier", titanium: "titane", plants: "plantes", energy: "énergie", heat: "chaleur" };
  var UN = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6 };
  function nb(t) { t = String(t).toLowerCase(); return UN[t] || Number(t); }
  function plat(t) { return String(t || "").replace(/[’`]/g, "'").replace(/[−–]/g, "-").replace(/\s+/g, " ").replace(/^\(|\)$/g, "").trim(); }
  function resDe(mot) { mot = mot.toLowerCase(); for (var k in MOTS) if (new RegExp("^(?:" + MOTS[k] + ")$", "i").test(mot)) return k; return null; }
  var RES_MOT = "(M€|aciers?|titanes?|plantes?|[ée]nergies?|chaleurs?)";
  // Icône créée par l'auteur : image posée à la main sur la carte (ni l'illustration, ni un logo, ni la photo de référence), ou icône inconnue de l'import.
  function iconePerso() {
    return Object.keys(aLayers).some(function (id) {
      var l = aLayers[id]; if (!l) return false; if (l._inconnu) return true;
      return /^(userFile|embedded|webFile)$/.test(l.type) && !l._art && !l._artIdea && !l._logo && !l._hzLogo && !l._isReference && l.alpha !== 0 &&
        !/^custom_assets\/corporation\/fond-/.test(l.filename || "") && (l.width || 999) < 300 && (l.height || 999) < 300;
    });
  }
  function douteuse(l) {
    if (!l) return true;
    if (l.obg || l._inReq || l._inVP) return true;
    if (l._sm && (l._sm.x === "X" || l._sm.maxDit || l._sm.max)) return true;
    try { if (astsOf(l).length) return true; if (l.type === "production" && members(l).some(function (m) { m = typeof m === "string" ? aLayers[m] : m; return m && (astsOf(m).length || m.obg || (m._sm && m._sm.x === "X")); })) return true; } catch (e) { return true; }
    return false;
  }
  // Ce que disent les icônes : { clé: somme } et les clés douteuses.
  function icones(r) {
    var v = {}, doute = {};
    (r.items || []).forEach(function (it) {
      var k = it.key; if (!k || k === "zero") return;
      if (k === "other") { doute.tout = 1; return; }
      var boite = null; try { boite = it.id && aLayers[it.id] ? boxOf(aLayers[it.id]) : null; } catch (e) { boite = null; }
      if (!it.id || douteuse(aLayers[it.id]) || (boite && douteuse(boite)) || it.manual) doute[k] = 1;
      v[k] = (v[k] || 0) + (Number(it.qty) || 0);
      if (/^prod_/.test(k) && (v[k + ":n"] = (v[k + ":n"] || 0) + 1) > 1) doute[k] = 1;   // la même production en plus ET en moins : on ne tranche pas
    });
    return { v: v, doute: doute };
  }
  // Ce que dit le texte : { clé: { n, cite } } ; une phrase mal comprise rend douteuses les clés qu'elle nomme.
  function texte(desc) {
    var v = {}, doute = {};
    function dit(k, n, cite) { if (v[k] || doute[k]) { doute[k] = 1; delete v[k]; } else v[k] = { n: n, cite: cite }; }
    function douter(p) {
      Object.keys(MOTS).forEach(function (k) { if (new RegExp("(?:^|[^a-zà-ü€])(?:" + MOTS[k] + ")(?![a-zà-ü])", "i").test(p)) { doute[k] = 1; doute["prod_" + k] = 1; } });
      if (/temp[ée]rature/i.test(p)) doute.temperature = 1; if (/oxyg[èe]ne/i.test(p)) doute.oxygen = 1; if (/v[ée]nus/i.test(p)) doute.venus = 1;
      if (/oc[ée]an/i.test(p)) doute.ocean = 1; if (/\bNT\b/.test(p)) doute.tr = 1; if (/cartes?\b/i.test(p)) doute.card = 1; if (/\bPV\b/.test(p)) doute.vp = 1;
    }
    plat(desc).split(/\s*[.;!?]\s+|\s*\.$/).forEach(function (ph) {
      ph.split(/,?\s+et\s+(?=(?:augmentez|diminuez|gagnez|perdez|piochez|placez)\b)/i).forEach(function (p) {
        p = plat(p).replace(/[.]$/, ""); if (!p) return;
        var m;
        if (/(?:^|[^a-zà-ü])(?:ou|par|pour chaque|pour chacun|jusqu'à|si|lorsque|quand|adversaire|n'importe)(?![a-zà-ü])/i.test(p) || /[A-ZÀ-Ü]{4,}/.test(p.replace(/\bM€|\bNT\b|\bPV\b/g, ""))) { douter(p); return; }
        if ((m = new RegExp("^(augmentez|diminuez) votre production (?:de |d')" + RES_MOT + " de (\\d+)$", "i").exec(p))) { dit("prod_" + resDe(m[2]), (/^d/i.test(m[1]) ? -1 : 1) * Number(m[3]), p); return; }
        if ((m = /^(gagnez|perdez) (.+)$/i.exec(p))) {
          var signe = /^p/i.test(m[1]) ? -1 : 1, morceaux = m[2].split(/,\s*|\s+et\s+/), lus = morceaux.map(function (x) { var q = new RegExp("^(\\d+) " + RES_MOT + "$", "i").exec(x.trim()); return q ? [resDe(q[2]), Number(q[1])] : null; });
          if (lus.every(Boolean)) lus.forEach(function (x) { dit(x[0], signe * x[1], p); }); else douter(p);
          return;
        }
        if ((m = /^piochez (\d+|une?|deux|trois) cartes?$/i.exec(p))) { dit("card", nb(m[1]), p); return; }
        if ((m = /^augmentez la temp[ée]rature de (\d+)(?: crans?)?$/i.exec(p))) { dit("temperature", Number(m[1]), p); return; }
        if ((m = /^augmentez (?:l'oxyg[èe]ne|le niveau d'oxyg[èe]ne) de (\d+)(?: crans?)?$/i.exec(p))) { dit("oxygen", Number(m[1]), p); return; }
        if ((m = /^augmentez v[ée]nus de (\d+)(?: crans?)?$/i.exec(p))) { dit("venus", Number(m[1]), p); return; }
        if ((m = /^placez (\d+|une|deux|trois) tuiles? oc[ée]ans?$/i.exec(p))) { dit("ocean", nb(m[1]), p); return; }
        if ((m = /^(augmentez|diminuez) votre NT de (\d+)$/i.exec(p))) { dit("tr", (/^d/i.test(m[1]) ? -1 : 1) * Number(m[2]), p); return; }
        if ((m = /^(-?\d+) PV$/i.exec(p))) { dit("vp", Number(m[1]), p); return; }
        douter(p);
      });
    });
    return { v: v, doute: doute };
  }
  function nomDe(k) {
    if (/^prod_/.test(k)) return "Production " + (/^[aeéi]/i.test(NOM[k.slice(5)]) ? "d’" : "de ") + NOM[k.slice(5)];
    return { card: "Pioche", temperature: "Température", oxygen: "Oxygène", venus: "Vénus", ocean: "Tuiles Océan", tr: "NT", vp: "PV" }[k] || NOM[k].charAt(0).toUpperCase() + NOM[k].slice(1);
  }
  function signe(n) { return (n < 0 ? "−" : "+") + Math.abs(n); }
  E.iconesTexte = function () {
    var out = [], r, t;
    try { r = E.balanceInput().r; t = E.cardTexts(); } catch (e) { console.warn("[TM]", e); return out; }
    // Prérequis (point 460) : le texte parle d'un prérequis qui n'est pas celui de l'encadré.
    try { E.prerequisCites().forEach(function (x) { out.push({ quoi: "Prérequis", texte: x.ou.charAt(0).toUpperCase() + x.ou.slice(1) + " parle de « " + x.cite + " », mais ce n’est pas le prérequis de la carte" }); }); } catch (e) { console.warn("[TM]", e); }
    var d = plat(t.description);
    if (d && !iconePerso() && !r.scaling && !r.hasX) {
      var I = icones(r), X = texte(d);
      if (!I.doute.tout) Object.keys(X.v).forEach(function (k) {
        if (X.doute[k] || I.doute[k] || I.v[k] === undefined || I.v[k] === X.v[k].n) return;
        var s = /^prod_|^tr$/.test(k) || I.v[k] < 0 || X.v[k].n < 0;
        out.push({ quoi: nomDe(k), texte: nomDe(k) + " : les icônes disent " + (s ? signe(I.v[k]) : I.v[k]) + ", le texte dit « " + X.v[k].cite + " »" });
      });
    }
    out.forEach(function (a) { a.sig = "it:" + TMIgnore.empreinte(a.texte); });
    return out;
  };
  // ---------- À la validation de la carte : panneau discret, jamais bloquant ----------
  function carteCle() {
    var n = null, s = ""; try { var x = window.TMNum && TMNum.etat ? TMNum.etat() : null; if (x && x.num !== null && x.num !== undefined) { n = x.num; s = x.serie || ""; } } catch (e) { console.warn("[TM]", e); }
    var t = ""; try { t = E.cardTexts().title; } catch (e) { console.warn("[TM]", e); }
    return TMIgnore.cle(s, n, t);
  }
  function fermer() { var p = document.getElementById("it-alerte"); if (p) p.remove(); }
  function montrer() {
    var cle = carteCle(), l = E.iconesTexte().filter(function (a) { return !TMIgnore.est(cle, a.sig); });
    fermer(); if (!l.length) return [];
    var p = document.createElement("div"); p.id = "it-alerte"; p.setAttribute("role", "status");
    p.innerHTML = '<div class="it-tete"><b>⚠ Icônes et texte différents</b><button type="button" class="it-x" data-it="fermer" title="Fermer" aria-label="Fermer">✕</button></div>' +
      '<div class="it-aide">La carte est bien validée. Le site a seulement un doute : corrige, ou ignore si c’est voulu.</div>' +
      l.map(function (a, i) { return '<div class="it-l"><span>' + esc(a.texte) + '.</span><button type="button" class="btn btn-g" data-it="' + i + '" title="Ne plus montrer cette alerte pour cette carte, tant que ses icônes et son texte ne changent pas.">Ignorer</button></div>'; }).join("") +
      (l.length > 1 ? '<div class="it-pied"><button type="button" class="btn btn-g" data-it="tout" title="Ne plus montrer ces alertes pour cette carte, tant que ses icônes et son texte ne changent pas.">Tout ignorer</button></div>' : "");
    p.addEventListener("click", function (ev) {
      var b = ev.target.closest && ev.target.closest("[data-it]"); if (!b) return;
      var q = b.getAttribute("data-it");
      if (q === "fermer") { fermer(); return; }
      (q === "tout" ? l : [l[Number(q)]]).forEach(function (a) { TMIgnore.ignorer(cle, a.sig); });
      montrer();
    });
    document.body.appendChild(p);
    // Le panneau parle de la carte validée : il se ferme si on passe à une autre carte.
    var carte = window.TMCartes ? TMCartes.courante() : null, guet = setInterval(function () { if (!p.isConnected) clearInterval(guet); else if (window.TMCartes && TMCartes.courante() !== carte) { clearInterval(guet); fermer(); } }, 800);
    return l;
  }
  E.iconesTexteMontrer = montrer; E.iconesTexteCle = carteCle;
  document.addEventListener("tm-carte-validee", function (ev) {
    try { if (ev.detail && window.TMCartes && ev.detail.id === TMCartes.courante()) montrer(); } catch (e) { console.warn("[TM]", e); }
  });
})();
