"use strict";
// ============================================================
// DESCRIPTION AUTOMATIQUE (sans IA, rien n'est envoyé) : le site lit les icônes et écrit le texte
// avec les tournures officielles françaises. Le texte se met à jour tout seul tant qu'on ne l'a pas modifié.
// ============================================================
// Mots de la description automatique : lus dans les fiches du catalogue (js/catalogue.js), champs mot, prod, surCarte, fem.
var RES_FR = Catalogue.table("mot", ["resources", "misc"]);     // { steel: ["acier", "aciers"], … }
var PROD_OF = Catalogue.table("prod", ["resources", "misc"]);   // { steel: "d’acier", … }
var CARD_RES = Catalogue.table("surCarte", ["resources"]);      // ressources posées sur les cartes
var RES_FEM = Catalogue.table("fem", ["resources"]);            // mots féminins
var TAG_FR = Catalogue.table("mot", ["tags"]);                  // { building: "Construction", … }
var TILE_FR = Catalogue.table("mot", ["tiles"]);                // { city: "Cité", … }
var PARTY_FR = Catalogue.table("mot", ["parties"]);             // { reds: "Rouges", … }
// Point 295 : « les Scientifiques gouvernent », « l’Unité gouverne », « Priorité Mars gouverne ».
function partiGouverne(s) {
  var nm = PARTY_FR[s] || cap(s);
  if (s === "unity") return "l’Unité gouverne";
  if (s === "mars_first" || s === "spome") return nm + " gouverne";
  return "les " + nm + " gouvernent";
}
// Audit des textes 6 (20 décembre) : prérequis maximum d'un parti (« les Rouges ne gouvernent pas »).
function partiNeGouvernePas(s) { return partiGouverne(s).replace(/ gouvernent$/, " ne gouvernent pas").replace(/ gouverne$/, " ne gouverne pas"); }
// Audit des textes 5.10 : « le parti des Rouges », « le parti de l’Unité », « le parti Priorité Mars ».
function partiNom(s) {
  var nm = PARTY_FR[s] || cap(s);
  if (s === "unity") return "le parti de l’Unité";
  if (s === "mars_first" || s === "spome") return "le parti " + nm;
  return "le parti des " + nm;
}
// Point 329 (24 décembre 2026) : « Augmentez l’oxygène de 1 » (avant : « le niveau d’oxygène ») : la tournure la plus fréquente des cartes.
function gpNom(s) { return s === "oxygen" ? "l’oxygène" : s === "temperature" ? "la température" : "Vénus"; }
// Point 627 (27 décembre 2026) : tournures que Julien réécrivait à la main sur chaque carte. Servent à « Écrire les textes » et au texte lu à
// l'import. « UNE AUTRE CARTE VÉNUS » et « Diminuez … et augmentez Vénus » (deux verbes) ne changent pas.
E.tournures = function (txt) {
  return String(txt || "").split(/(\.\s+)/).map(function (p) {
    return /^\W*Augmentez\s/.test(p) && !/diminuez/i.test(p) ? p.replace(/(\s)et\saugmentez\s(Vénus\sde\s)/g, "$1et $2") : p;
  }).join("").replace(/(^|[^\wà-ÿ])(?:une|n[’']importe\s+quelle)\s+carte\s+vénus(?![\wà-ÿ])/gi, "$1une carte Vénus")
    .replace(/Gagnez\s(\d+\sPV)\spour\schaque\sgroupe\sde\s/g, "$1 par groupe de ");
};
// Audit des textes 3 (20 décembre) : « par tranche de 3 générations jouées » (la valeur écrite sur la pastille Génération).
function genTranche(list) {
  var k = 0; (list || []).forEach(function (l) { if (l && src(l) === "generation") k = Math.max(k, Number(genValue(l)) || 0); });
  return k;
}
function genPer(list) { var k = genTranche(list); return k > 1 ? " par tranche de " + k + " générations jouées, y compris celle-ci" : GEN_PER; }
// Audit F12-F22 (15 décembre) : jamais de nom interne anglais (oxygen, ocean, chairman…) dans une description.
// motRes(s) = [singulier, pluriel] ; prodDe(s) = « d’acier », « d’oxygène »… (production de …).
var FR_NOM = Catalogue.table("fr", ["resources", "misc", "globalparameters", "tiles"]);
var MOTS_EN_PLUS = {
  oxygen: ["cran d’oxygène", "crans d’oxygène", "d’oxygène"], temperature: ["cran de température", "crans de température", "de température"],
  venus: ["cran de Vénus", "crans de Vénus", "de Vénus"], ocean: ["Océan", "Océans", "d’Océan"],
  chairman: ["Président", "Présidents", "de Président"], party_leader: ["chef de parti", "chefs de parti", "de chef de parti"],
  delegate: ["délégué", "délégués", "de délégué"], generation: ["génération", "générations", "de génération"],
  influence: ["point d’influence", "points d’influence", "d’influence"], standard_projects: ["projet standard", "projets standard", "de projet standard"],
  card_green: ["carte verte", "cartes vertes", "de cartes vertes"], card_blue: ["carte bleue", "cartes bleues", "de cartes bleues"], card_red: ["carte rouge", "cartes rouges", "de cartes rouges"],   // point 650
  purification: ["projet standard Purification", "projets standards Purification", "de projet standard Purification"],
  action: ["action", "actions", "d’action"], opponent_pawn: ["adversaire", "adversaires", "d’adversaire"],   // points 655 et 656
  research_phase: ["phase de recherche", "phases de recherche", "de phase de recherche"]   // point 674
};
function motRes(s, c) {
  if (s === "milestone_plate") s = "milestone";   // point 676 : la plaque se dit exactement comme « Objectif »
  if (c === "tags" && CARD_RES[s] && RES_FR[s]) return RES_FR[s];   // badge Animal / Microbe en coût = la ressource sur la carte
  if (s === "no_tag") return ["carte sans badge", "cartes sans badge"];   // point 638
  if (c === "tags") { var tg = TAG_FR[s] || s; return ["badge " + tg, "badges " + tg]; }
  if (c === "tiles") return [tileWord(s, 1), tileWord(s, 2)];
  if (c === "parties") { var pt = PARTY_FR[s] || s; return ["délégué " + pt, "délégués " + pt]; }
  if (RES_FR[s]) return RES_FR[s];
  if (MOTS_EN_PLUS[s]) return MOTS_EN_PLUS[s];
  if (TILE_FR[s]) return ["tuile " + TILE_FR[s], "tuiles " + TILE_FR[s]];
  var f = FR_NOM[s]; if (f && typeof f === "string") { f = f.charAt(0).toLowerCase() + f.slice(1); return [f, f]; }
  return ["élément", "éléments"];
}
function prodDe(s) {
  if (PROD_OF[s]) return PROD_OF[s];
  if (MOTS_EN_PLUS[s]) return MOTS_EN_PLUS[s][2];
  var m = motRes(s)[1]; return (/^[aeéèiouyh]/i.test(m) ? "d’" : "de ") + m;
}
// Nom d'une tuile, sans article (« tuile Cité », « colonies », « tuiles spéciales ou Cités »).
function tileWord(s, n) {
  var pl = n > 1;
  if (s === "colony" || s === "colony_tile" || s === "colony_plus1") return pl ? "colonies" : "colonie";
  if (s === "empty" || s === "any_tile") return pl ? "tuiles" : "tuile";
  if (s === "volcanic_area") return pl ? "tuiles sur des zones volcaniques" : "tuile sur une zone volcanique";   // point 693
  if (s === "city_or_special") return pl ? "tuiles spéciales ou Cités" : "tuile spéciale ou Cité";
  if (TILE_FR[s]) return (pl ? "tuiles " : "tuile ") + TILE_FR[s];
  return pl ? "tuiles spéciales" : "tuile spéciale";
}
function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
function low(s) { return s ? s.charAt(0).toLowerCase() + s.slice(1) : s; }
function joinFr(list, word) { list = list.filter(Boolean); if (list.length < 2) return list[0] || ""; return list.slice(0, -1).join(", ") + " " + (word || "et") + " " + list[list.length - 1]; }
function nOf(l) { if (l._sm) return Math.max(1, l._sm.n || 1); var ov = smKind(l) === "mc" ? overlayNumber(l, false) : null; return ov ? ov.n : 1; }
function qty(n, s, c) { var f = motRes(s, c); return s === "megacredit" ? n + " M€" : n + " " + (n > 1 ? f[1] : f[0]); }
// Quantité d'une icône, avec la valeur en lettres du M€ (X, 2X…, point 32).
// Valeur X sur n'importe quelle icône (point 44) : « X titanes », « 2X M€ », « X cartes ».
function xOf(l) { return l && l.type === "block" && l._sm && l._sm.x && !l._inReq ? l._sm.x.replace("-", "−") : ""; }
function qtyL(l, n) {
  var x = xOf(l); if (!x) return qty(n, src(l), cat(l));
  var s0 = src(l), f = motRes(s0, cat(l)), mx = maxOf(l);
  if (maxDit(l)) return qty(mx, s0, cat(l)) + " au maximum";   // point 735
  return x + " " + (s0 === "megacredit" ? "M€" : f[1]) + (mx ? ", " + mx + " au maximum" : "");
}
// M€ payable avec de l'acier / du titane (point 26) ; « may » : tournure de Neptunian Power Consultants.
function payNote(l, may) {
  var p = l && l._sm && smKind(l) === "mc" && !l._inReq ? l._sm.pay : ""; if (!p) return "";
  if (may) return p === "steel" ? " (vous pouvez utiliser l’acier)" : p === "titanium" ? " (vous pouvez utiliser le titane)" : " (vous pouvez utiliser l’acier et le titane)";
  // Point 220 (habillage 18) : tournure des cartes « Impacteurs directs » (« vous pouvez utiliser du titane »).
  return p === "steel" ? " (vous pouvez utiliser de l’acier)" : p === "titanium" ? " (vous pouvez utiliser du titane)" : " (vous pouvez utiliser de l’acier et du titane)";
}
// Symboles Divers lus par la description sans être des icônes à quantité : récompense, objectif, échange (session 4, point 125).
// Audit des textes 5.9 et 5.11 (20 décembre) : influence et premier joueur s’écrivent aussi (gain d’action ou corps).
var MISC_ACT = { award: 1, milestone: 1, milestone_plate: 1, swap_arrows: 1, steal: 1, influence: 1, first_player: 1, first_player_marker: 1 };
// Audit des icônes P6b (20 décembre) : croix rouge, bouclier, coches rangés dans les rangées d'action / d'effet (taille 68 avec l'acier à 78).
var DIVERS_ROW = { red_cross: 1, shield: 1, checkmark: 1, circle_checkmark: 1, arrow_black: 1 };
function isDiversRow(l) { return !!(l && l.type === "block" && cat(l) === "misc" && DIVERS_ROW[src(l)]); }
function isMiscAct(l) { return !!(l && l.type === "block" && cat(l) === "misc" && MISC_ACT[src(l)]); }
// Session 7, point 241 : mot « VOLEZ » posé avant un montant : « Volez 3 M€ à n’importe quel joueur ».
function isSteal(l) { return !!(l && l.type === "block" && cat(l) === "misc" && src(l) === "steal"); }
function stealClause(l, n) { var q = qtyL(l, n); return { imp: "Volez " + q + " à n’importe quel joueur", inf: "voler " + q + " à n’importe quel joueur" }; }
function isSwap(l) { return !!(l && l.type === "block" && cat(l) === "misc" && src(l) === "swap_arrows"); }
function isCardL(l) { return !!(l && l.type === "block" && src(l) === "card" && cat(l) === "resources"); }
// Règle fan (session 4, point 114) : reculer une piste globale ne donne pas son bonus, et un bonus déjà obtenu ne se regagne pas.
// Audit des textes 14 (20 décembre) : une seule phrase, une seule fois par carte, jamais pour un PV ni un prérequis.
var PS_FIN = "\u0002";
var GP_BACK_RULE = "Les bonus de la piste déjà obtenus ne sont pas regagnés quand elle remonte";
// Session 7, point 225 : symboles sans mot dans une phrase (jamais de nom interne écrit dans le texte).
var NO_WORD = { plus_minus: 1, standard_projects: 1, purification: 1, action: 1, opponent_pawn: 1, research_phase: 1, generation: 1, steal: 1, eye: 1, arrow_black: 1, vp_negatif_inconnu: 1, action_banner: 1, corp_tag_holder: 1, effect: 1, chairman: 1, party_leader: 1, influence: 1 };
function noWord(l) { return !!(l && l.type === "block" && (cat(l) === "parties" || (cat(l) !== "resources" && cat(l) !== "tiles" && NO_WORD[src(l)]))); }
function isOrL(l) { return !!(l && l.type === "block" && cat(l) === "misc" && src(l) === "or"); }
// Nom d'une tuile pour la description (« une tuile Cité », « 2 TUILES SPÉCIALES OU CITÉS »…).
function tileNoun(l, n) {
  var s = src(l), sub = l._sm && l._sm.sub === "space" && s === "city", moon = l._sm && l._sm.sub === "moon" ? " SUR LA LUNE" : "";
  if (s === "city_or_special") return n > 1 ? n + " tuiles spéciales ou Cités" : "une tuile spéciale ou Cité";
  // Tuile vide / tuile « ? » : n'importe quelle tuile (Ingrid, Red Tourism Wave, HydroSol…), session 2 points 61 et 64.
  if (s === "empty" && l._sm && l._sm.own) return (n > 1 ? n + " de vos tuiles" : "une de vos tuiles") + moon;
  if (s === "empty" || s === "any_tile") return (n > 1 ? n + " tuiles" : "une tuile") + moon;
  if (s === "volcanic_area") return n > 1 ? n + " tuiles sur des zones volcaniques" : "une tuile sur une zone volcanique";
  if (moon) return (TILE_FR[s] ? (n > 1 ? n + " tuiles " + TILE_FR[s] : "une tuile " + TILE_FR[s]) : (n > 1 ? n + " tuiles" : "une tuile")) + moon;
  var t2;
  if (TILE_FR[s]) t2 = n > 1 ? n + " tuiles " + TILE_FR[s] : "une tuile " + TILE_FR[s];
  else if (s === "colony" || s === "colony_tile") t2 = n > 1 ? n + " colonies" : "une colonie";
  else t2 = n > 1 ? n + " de ces tuiles" : "cette tuile";
  // Cité hors de Mars (badge Espace sur la tuile, point 30) : texte officiel de Stanford Torus.
  if (s === "off-world_city" || sub) t2 += " DANS L’ESPACE" + (SHORT ? "" : ", en dehors et détachée" + (n > 1 ? "s" : "") + " de la planète");
  return t2;
}
// Session 2, point 84 : tuile voisine en forme courte, comme les cartes officielles (« adjacente à un Océan »).
function shortTile(l) {
  var s = src(l);
  if (s === "ocean") return "un Océan";
  if (s === "greenery" || s === "greenery_no_O2") return "une Forêt";
  if (s === "city" || s === "off-world_city") return "une Cité";
  if (s === "colony" || s === "colony_tile") return "une colonie";
  if (s === "city_or_special") return "une tuile spéciale ou Cité";
  return "une tuile spéciale";
}
// Point 478 : une tuile Océan n'appartient à personne : elle ne se retire pas de « vos » tuiles, elle retourne à sa réserve de départ.
function oceanRetire(n) {
  return n > 1 ? { imp: "Retirez " + n + " tuiles Océan en jeu et remettez-les dans la réserve de départ", inf: "retirer " + n + " tuiles Océan en jeu et les remettre dans la réserve de départ" }
    : { imp: "Retirez 1 tuile Océan en jeu et remettez-la dans la réserve de départ", inf: "retirer 1 tuile Océan en jeu et la remettre dans la réserve de départ" };
}
// Point 703 (remplace la phrase du 664) : retrait imposé par l'effet de la carte (pas un coût d'action, qui reste au choix du joueur).
function oceanRetireForce(n) {
  return { imp: n > 1 ? "Retirez " + n + " tuiles Océan en jeu. Remettez-les dans la réserve de départ" : "Retirez 1 tuile Océan en jeu. Remettez-la dans la réserve de départ", inf: oceanRetire(n).inf };
}
function tilePlural(l) {
  var s = src(l);
  if (s === "empty" || s === "any_tile") return "tuiles";
  if (s === "volcanic_area") return "tuiles sur des zones volcaniques";
  if (s === "city_or_special") return "tuiles spéciales ou Cités";
  return TILE_FR[s] ? "tuiles " + TILE_FR[s] : (s === "colony" || s === "colony_tile") ? "colonies" : "tuiles spéciales";
}
// Précision d'une carte piochée / jouée : symbole sur l'icône et coût minimal (point 29).
// Point 43 : deux symboles, reliés par « et » (« une carte Événement avec un badge Espace ») ou par « ou »
// (« une carte avec un badge Énergie ou Vénus ») ; symboles de ressource (« avec un symbole chaleur ») et de tuile.
function subBit(v, n) {
  if (v === "event") return { adj: " Événement" + (n > 1 ? "s" : "") };
  // Audit des textes 13 : dans un déclencheur d'effet, « carte active (bleue) » / « carte automatisée (verte) » (règle de base).
  if (v === "blue") return { adj: DECLENCHEUR ? (n > 1 ? " actives (bleues)" : " active (bleue)") : n > 1 ? " bleues" : " bleue" };
  if (v === "green") return { adj: DECLENCHEUR ? (n > 1 ? " automatisées (vertes)" : " automatisée (verte)") : n > 1 ? " vertes" : " verte" };
  if (v === "notag") return { sans: " sans badge" };
  if (v === "req") return { avec: "un prérequis" };
  if (v === "floater") return { avec: "un symbole flotteur" };
  if (v.indexOf("r:") === 0) { var r0 = v.slice(2); return { avec: "un symbole " + (RES_FR[r0] ? RES_FR[r0][0] : r0) }; }
  if (v.indexOf("t:") === 0) { var t0 = v.slice(2); return { avec: "un symbole de tuile " + (TILE_FR[t0] || (t0 === "special" ? "spéciale" : t0)) }; }
  if (v === "multitag") return { avec: "un badge différent", tag: "différent" };
  return { avec: "un badge " + tagName(v), tag: tagName(v) };
}
function cardSub(l, n) {
  var sm = l._sm || {}, bits = subList(l).map(function (v) { return subBit(v, n); }), out = "";
  var adj = bits.filter(function (b) { return b.adj; }), sans = bits.filter(function (b) { return b.sans; }), avec = bits.filter(function (b) { return b.avec; });
  if (sm.subOr && bits.length > 1) {
    if (avec.length === 2 && avec[0].tag && avec[1].tag) out = " avec un badge " + avec[0].tag + " ou " + avec[1].tag;
    else out = bits.map(function (b) { return b.adj ? b.adj : b.sans ? b.sans : " avec " + b.avec; }).join(" ou").replace(/^ ou/, "");
  } else {
    out = adj.map(function (b) { return b.adj; }).join("") + sans.map(function (b) { return b.sans; }).join("");
    if (avec.length) out += " avec " + joinFr(avec.map(function (b) { return b.avec; }));
  }
  if (sm.cost) out += " ayant un coût de base de " + sm.cost + " M€ ou " + (sm.costLe ? "moins" : "plus");
  return out;
}
// Point 677 (28 décembre 2026) : ce qu'une carte marquée « FREE » laisse acquérir. Avec un badge, un type ou un coût imposé, la carte se montre
// (« les cartes avec un badge Science en les révélant aux autres joueurs »), sinon seulement le nombre (« 1 carte »).
function carteGratuite(l, n) {
  var sm = l._sm || {};
  if (!subList(l).length && !sm.cost) return n > 1 ? n + " cartes" : "1 carte";
  return (n > 1 ? "jusqu’à " + n : "les") + " cartes" + cardSub(l, 2) + " en les révélant aux autres joueurs";
}
// Point 594 : « une carte Jovienne », « des cartes Joviennes » : le seul nom de badge qui s'accorde avec « carte ».
function tagCarte(s, plusieurs) { return s === "jovian" ? (plusieurs ? "Joviennes" : "Jovienne") : tagName(s); }
function tagName(s) { return s === "multitag" ? "différent" : TAG_FR[s] || cap(String(s).replace(/_/g, " ")); }
var DECLENCHEUR = false;   // vrai pendant l'écriture d'un déclencheur d'effet (« Lorsque vous jouez une carte active (bleue) »)
var SHORT = false;   // vrai pendant la fabrication de la version courte de la description (précisions facultatives retirées)
// Icônes identiques regroupées : deux cités -> « Placez 2 tuiles Cité » (point 17).
function sameKey(l) {
  if (!l || l.type !== "block" || !canSmart(l)) return null;
  var r = astRule(l);
  // Session 2, point 53 : deux cartes avec des symboles, un coût minimal, « payable avec » ou une valeur X
  // différents ne sont jamais regroupées.
  var sm = l._sm || {};
  return [cat(l), src(l), !!sm.neg, !!sm.pos, !!l.obg, r ? r.rule : "", sm.sub || "", sm.sub2 || "", sm.subOr ? 1 : 0, sm.cost || "", sm.costLe ? 1 : 0, sm.free ? 1 : 0, sm.pay || "", sm.x || "", sm.adj ? 1 : 0, sm.own ? 1 : 0].join("|");
}
function mergeSame(list) {
  var out = [], seen = {};
  list.forEach(function (l) {
    if (isOrL(l)) { seen = {}; out.push({ l: l, n: 1 }); return; }   // jamais de regroupement par-dessus un « OU »
    if (l && l._sm && l._sm.x) { out.push({ l: l, n: 1 }); return; }
    var k = sameKey(l);
    if (k && seen[k] && (cat(l) === "tiles" || smKind(l) !== "gp")) { seen[k].n += nOf(l); return; }
    var e = { l: l, n: l.type === "block" ? nOf(l) : 1 }; out.push(e); if (k) seen[k] = e;
  });
  return out;
}
// Session 7, point 227 : badges portés par la carte elle-même (coin en haut à droite).
// Point 116 : on compte combien de badges de la carte entrent dans le décompte (« celui-ci », « ces deux-là »…).
function ownTags() { var o = {}; ids().map(L).forEach(function (l) { if (l && cat(l) === "tags" && !l._inReq && !l._inVP && inTagZone(l.x + l.width / 2, l.y + l.height / 2)) o[src(l)] = (o[src(l)] || 0) + 1; }); return o; }
var NB_LETTRES = ["", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix"];
function selfTag(tg) {
  var o = ownTags(), vus = {}, n = 0;
  tg.forEach(function (t) { var k = src(t); if (!vus[k]) { vus[k] = 1; n += o[k] || 0; } });
  if (!n) return "";
  return n === 1 ? ", y compris celui-ci" : ", y compris ces " + (NB_LETTRES[n] || n) + "-là";
}
// « pour chaque badge Microbe en votre possession » / « … en jeu » (fond rouge) / « … possédé par vos ADVERSAIRES » (astérisque).
function tagPerPhrase(tg) {
  var t0 = tg[0], k = nOf(t0);
  if (tg.every(function (t3) { return src(t3) === "multitag"; }))
    return k > 1 ? " pour chaque groupe de " + k + " badges différents que vous avez en jeu" : " pour chaque badge différent que vous avez en jeu";
  // Point 638 : « aucun badge » = une carte sans badge.
  if (tg.every(function (t3) { return src(t3) === "no_tag"; })) {
    var kn = tg.reduce(function (a3, t3) { return a3 + nOf(t3); }, 0);
    return (kn > 1 ? " pour chaque groupe de " + kn + " cartes" : " pour chaque carte") + " sans badge " + (tg.some(function (t3) { return t3.obg; }) ? "en jeu" : "que vous avez en jeu");
  }
  // Session 2, point 83 : plusieurs badges identiques après le « / » = un groupe (« par groupe de 3 badges Radioactif »).
  var tgAll = tg;
  if (tg.length > 1 && tg.every(function (t3) { return src(t3) === src(t0); })) { k = tg.reduce(function (a3, t3) { return a3 + nOf(t3); }, 0); tg = [t0]; }
  var nm = joinFr(tg.map(function (t3) { return tagName(src(t3)); }), "ou");
  var owner = tgAll.some(function (t3) { return t3.obg; }) ? "en jeu" : "en votre possession", extra = "";
  // Audit des textes 10 : virgule devant « y compris celui-ci », « y compris les Événements », « sauf celui-ci » (officiel).
  tg.forEach(function (t3) { var r = astRule(t3); if (!r) return; if (r.m === "owner") owner = r.rule; else extra += (virguleAst(r.rule) ? ", " : " ") + r.rule; });
  var self = owner === "en votre possession" && !extra ? selfTag(tg) : "";
  return (k > 1 ? " pour chaque groupe de " + k + " badges " + nm + " " : " pour chaque badge " + nm + " ") + owner + extra + self;
}
function virguleAst(rule) { return /^(Y COMPRIS|SAUF)\b/i.test(String(rule || "")); }
// Une icône du corps -> { imp: « Gagnez 2 plantes », inf: « gagner 2 plantes » }
function clauseFor(l, nOverride) { return applyAst(l, clauseBase(l, nOverride)); }
function clauseBase(l, nOverride) {
  // Valeur X : la phrase est écrite au pluriel puis le nombre est remplacé par X (point 44).
  var xs = xOf(l);
  if (maxDit(l)) {   // point 735 : « MAX 2 [carte] » = « Piochez jusqu’à 2 cartes »
    var mx1 = maxOf(l), cm = clauseBase0(l, mx1), av = function (t) { return t.replace(new RegExp("(^|\\s)" + mx1 + "(?=\\s)"), "$1jusqu’à " + mx1); };
    return cm ? { imp: av(cm.imp), inf: av(cm.inf) } : null;
  }
  if (xs && smKind(l) !== "mc") {
    var cx0 = clauseBase0(l, 7777);
    return cx0 ? { imp: cx0.imp.replace(/7777/g, xs), inf: cx0.inf.replace(/7777/g, xs) } : null;
  }
  return clauseBase0(l, nOverride);
}
function clauseBase0(l, nOverride) {
  if (!l) return null;
  if (l.type === "production") { var p = prodSentence(l); return p ? { imp: p, inf: low(p).replace(/^augmentez/, "augmenter").replace(/^diminuez/, "diminuer").replace(/\. Augmentez/, ", et augmenter") } : null; }
  var c = cat(l), s = src(l), n = nOverride || nOf(l), neg = !!(l._sm && l._sm.neg) || !!(smKind(l) === "mc" && (overlayNumber(l, false) || {}).neg), other = !!l.obg;
  if (s === "delegate") { var dl = n > 1 ? n + " délégués" : "1 délégué"; return { imp: "Placez " + dl + " dans n’importe quel parti", inf: "placer " + dl + " dans n’importe quel parti" }; }
  // Plaque « RÉCOMPENSE » et « Objectif » seuls (session 4, point 125) : en plus de la limite de 3.
  // Audit des textes 19 et 5.1-5.2 (20 décembre) : phrase courte ; en gain d'action : « pour financer une récompense ».
  if (c === "misc" && s === "award") return { imp: "Financez gratuitement une récompense", inf: "financer une récompense" };
  if (c === "misc" && (s === "milestone" || s === "milestone_plate")) return { imp: "Validez un objectif, même si les 3 sont déjà validés", inf: "valider un objectif" };
  // Audit des textes 5.3 et 12 : l'Échange = ne rien faire (jamais « Passez votre tour »).
  if (c === "misc" && s === "swap_arrows") return { imp: "Ne faites rien (cela ne compte pas comme passer)", inf: "ne rien faire (cela ne compte pas comme passer)" };
  // Audit des textes 5.5 : projet standard (la marque PS_FIN devient « , et gagnez … » ou la parenthèse acier / titane, voir finMax).
  if (c === "misc" && s === "standard_projects") return { imp: "Réalisez un projet standard, sauf Vente de brevets" + PS_FIN, inf: "réaliser un projet standard, sauf Vente de brevets" + PS_FIN };
  if (c === "misc" && s === "purification") return { imp: "Réalisez le projet standard Purification", inf: "réaliser le projet standard Purification" };   // point 629
  if (c === "misc" && s === "action") { var ac = n > 1 ? n + " actions supplémentaires" : "1 action supplémentaire"; return { imp: "Réalisez " + ac + " pendant ce tour", inf: "réaliser " + ac + " pendant ce tour" }; }   // point 655
  // Audit des textes 5.7, 5.8, 5.9, 5.11 : symboles en gain (action ou corps).
  if (c === "misc" && s === "chairman") return { imp: "Devenez Président", inf: "devenir Président" };
  if (c === "misc" && s === "party_leader") return { imp: "Devenez chef d’un parti", inf: "devenir chef d’un parti" };
  if (c === "misc" && s === "influence") { var inf0 = n + (n > 1 ? " influences" : " influence"); return { imp: "Gagnez " + inf0, inf: "gagner " + inf0 }; }
  if (c === "misc" && (s === "first_player" || s === "first_player_marker")) return { imp: "Devenez le premier joueur à la génération suivante", inf: "devenir le premier joueur à la génération suivante" };
  if (c === "misc" && (s === "eye" || s === "arrow_black" || s === "vp_negatif_inconnu" || s === "action_banner")) return null;   // points 704, 705, 716 et 725 : dessin seulement
  // Audit des textes 5.10 : un parti en gain = « placer 1 délégué dans le parti des Rouges ».
  if (c === "parties") { var dp = n > 1 ? n + " délégués" : "1 délégué"; return { imp: "Placez " + dp + " dans " + partiNom(s), inf: "placer " + dp + " dans " + partiNom(s) }; }
  // Colonies (points 119 et 121).
  if (s === "colony_plus1") return { imp: "Progressez TOUTES les tuiles Colonie de " + n, inf: "progresser TOUTES les tuiles Colonie de " + n };
  if (s === "merchant_fleet") { var fm = n > 1 ? n + " flottes marchandes" : "1 flotte marchande"; return { imp: "Gagnez " + fm, inf: "gagner " + fm }; }
  // Cathédrale (St. Joseph of Cupertino Mission), point 62.
  if (s === "cathedral" && !neg) { var ct = n > 1 ? n + " Cathédrales dans des Cités" : "une Cathédrale dans une Cité"; return { imp: "Construisez " + ct, inf: "construire " + ct }; }
  if (c === "resources" || s === "megacredit") {
    var q = qtyL(l, n) + payNote(l);
    // Session 2, point 82 : NT précédé d'un « − » = « Diminuez votre NT de N » (formule officielle).
    // Session 7, point 240 : NT barré (Préservationnisme).
    if (s === "TR" && l.barre) return { imp: "Si vous n’avez pas augmenté votre NT", inf: "si vous n’avez pas augmenté votre NT" };
    if (s === "TR") return neg ? { imp: "Diminuez votre NT de " + n, inf: "diminuer votre NT de " + n } : { imp: "Augmentez votre NT de " + n, inf: "augmenter votre NT de " + n };
    // Badge en coin d'une ressource de carte (session 4, point 117) : « sur une carte Jovienne ».
    var coin = l._sm && l._sm.sub && (CARD_RES[s] || s === "wild" || s === "diverse") ? "une carte " + tagCarte(l._sm.sub) : "";
    if (coin && (s === "wild" || s === "diverse")) q = n + (n > 1 ? " ressources" : " ressource");
    // Carte défaussée (point 124) : « Défaussez une carte ».
    if (neg && s === "card" && !other) { var dc = n > 1 ? n + " cartes" : "une carte"; return { imp: "Défaussez " + dc, inf: "défausser " + dc }; }
    if (neg && coin) return { imp: "Retirez " + q + " d’" + coin, inf: "retirer " + q + " d’" + coin };
    if (neg) return other ? { imp: "Retirez jusqu’à " + q + " à n’importe quel joueur", inf: "retirer jusqu’à " + q + " à n’importe quel joueur" }
      : CARD_RES[s] ? { imp: "Retirez " + q + " de cette carte", inf: "retirer " + q + " de cette carte" } : { imp: "Perdez " + q, inf: "perdre " + q };
    if (coin) return { imp: "Ajoutez " + q + " sur " + coin, inf: "ajouter " + q + " sur " + coin };
    // Point 677 : bandeau « FREE » = cartes gardées sans les payer.
    if (carteFree(l) && !other) { var gr = carteGratuite(l, n); return { imp: "Vous pouvez acquérir gratuitement " + gr, inf: "acquérir gratuitement " + gr }; }
    // Cartes en fond rouge : ce sont tous vos adversaires qui piochent (Sponsored Academies, point 7).
    if (s === "card" && other) return { imp: "Tous vos ADVERSAIRES piochent " + (n > 1 ? n + " cartes" : "1 carte"), inf: "faire piocher " + (n > 1 ? n + " cartes" : "1 carte") + " à tous vos ADVERSAIRES" };
    // Session 4, point 137 : carte avec un symbole (badge, Événement…) = formule officielle « Révélez des cartes de la pioche
    // jusqu'à avoir 2 cartes avec un badge Espace : ajoutez ces cartes à votre main et défaussez les autres » (Acquired Space Agency).
    // Badge Joker en coin : le joueur choisit le badge (hormis Joker).
    if (s === "card" && subList(l).length) {
      var nb = n > 1 ? n + " cartes" : "1 carte", fin = " : ajoutez " + (n > 1 ? "ces cartes" : "cette carte") + " à votre main et défaussez les autres";
      if (subList(l).indexOf("wild") >= 0) {
        var rv = "révélez des cartes de la pioche jusqu’à avoir " + nb + " avec ce badge" + fin;
        return { imp: "Choisissez un badge (hormis Joker), puis " + rv, inf: "choisir un badge (hormis Joker), puis " + rv };
      }
      var rv2 = "des cartes de la pioche jusqu’à avoir " + nb + cardSub(l, n) + fin;
      return { imp: "Révélez " + rv2, inf: "révéler " + rv2 };
    }
    // Session 7, point 226 : « Piochez 1 carte » (tournure des cartes officielles).
    // Session 7, point 225 : cartes Corporation / Prélude (Merger : « Piochez 4 cartes Corporation »).
    if ((s === "card_corp" || s === "card_prelude") && !other) { var kc = qty(n, s); return { imp: "Piochez " + kc, inf: "piocher " + kc }; }
    if (s === "card") { var cd = (n > 1 ? n + " cartes" : "1 carte") + cardSub(l, n); return { imp: "Piochez " + cd, inf: "piocher " + cd }; }
    if (CARD_RES[s]) return { imp: "Ajoutez " + q + " sur cette carte", inf: "ajouter " + q + " sur cette carte" };
    return { imp: "Gagnez " + q, inf: "gagner " + q };
  }
  if (c === "tiles") {
    var t2;
    // Commerce (extension Colonies) : ce n'est pas une tuile, c'est l'action de commercer (point 20).
    if (s === "trade") return n > 1 ? { imp: "Commercez avec " + n + " colonies", inf: "commercer avec " + n + " colonies" } : { imp: "Commercez avec une colonie", inf: "commercer avec une colonie" };
    if (s === "mars_space" || s === "mars_space_group3" || /^nid_19_/.test(s) || s === "volcanic_area") return null;   // points 693 et 726 : un emplacement, pas un gain
    if ((s === "empty" || s === "any_tile") && neg) return { imp: "Retirez " + n + " de vos tuiles", inf: "retirer " + n + " de vos tuiles" };
    // Tuile retirée (signe moins, Kaguya Tech, point 22) : « Retirez 1 de vos tuiles Forêt ».
    if (neg && s === "ocean") return oceanRetireForce(n);
    if (neg) return { imp: "Retirez " + n + " de vos " + tilePlural(l), inf: "retirer " + n + " de vos " + tilePlural(l) };
    t2 = tileNoun(l, n);
    return { imp: "Placez " + t2, inf: "placer " + t2 };
  }
  if (c === "globalparameters") {
    var g = gpNom(s);
    // Signe moins (point 114) : la piste recule ; la règle fan est ajoutée à la fin de la description.
    if (neg) return { imp: "Diminuez " + g + " de " + n, inf: "diminuer " + g + " de " + n };
    return { imp: "Augmentez " + g + " de " + n, inf: "augmenter " + g + " de " + n };
  }
  return null;
}
function prodSentence(box) {
  var mem = members(box).map(L).sort(function (a, b) { return (a._sm.o || 0) - (b._sm.o || 0); });
  if (!mem.length) return "";
  // « OU » dans la boîte (session 4, point 116, Lunar Exports) : « Augmentez votre production de plantes de 2 ou votre production de M€ de 5 ».
  if (mem.some(isOrL)) {
    var runs = [[]]; mem.forEach(function (l) { if (isOrL(l)) runs.push([]); else runs[runs.length - 1].push(l); });
    var out = "", lv = "";
    runs.filter(function (r) { return r.length; }).forEach(function (r) { var t = prodSentenceOf(box, r); if (!t) return; out = out ? orJoin(out, lv, t) : t; lv = t.split(" ")[0]; });
    return out;
  }
  return prodSentenceOf(box, mem);
}
function prodSentenceOf(box, mem) {
  function prodOf(l, own) {
    var s = src(l), of = prodDe(s), n = xOf(l) || nOf(l);
    // Point 280 : Joker dans la boîte = « Augmentez une production de votre choix. » (« Diminuez… » en négatif).
    if (s === "wild") return applyAst(l, { imp: "une production de votre choix" + (String(n) === "1" ? "" : " de " + n), inf: "" }).imp;
    return applyAst(l, { imp: (l.obg && !own ? "n’importe quelle production " : "votre production ") + of + " de " + n, inf: "" }).imp;
  }
  // Après le « / » : badges, tuiles (point 115) ou pastille Génération (point 128).
  function perOf(tg) {
    var tags = tg.filter(function (l) { return cat(l) === "tags"; });
    if (tags.length) return perPhrase(tags);
    if (tg.some(function (l) { return src(l) === "generation"; })) return genPer(tg);
    return perPhrase(tg);
  }
  // Une rangée -> { fixed : « votre production de M€ de 1 », per : « votre production d'acier de 1 pour chaque badge… » }
  function part(list, own, row) {
    var main = list.filter(function (l) { return !perItem(l); }), tg = list.filter(perItem);
    // Points 19-20 (13 décembre) : plusieurs lignes « par badge » dans une rangée (2 M€ / Cité ; 1 acier / Animal).
    var groups = tg.length ? perGroups(box, row, main.filter(function (l) { return !isOrL(l); })).groups.filter(function (g) { return g.tg.some(function (m) { return list.indexOf(m) >= 0; }); }) : [];
    var per = []; groups.forEach(function (g) { per = per.concat(g.per); });
    var fixed = main.filter(function (l) { return per.indexOf(l) < 0; });
    return { fixed: grouped(fixed, own, false), per: joinFr(groups.map(function (g) { return (grouped(g.per, own, true) || "votre production") + perOf(g.tg.filter(function (m) { return list.indexOf(m) >= 0; })); })) };
  }
  // Session 7, point 224 : productions de même valeur regroupées, comme les cartes officielles :
  // « vos productions de plantes et d’énergie de 1 chacune », « vos productions de M€, d’acier et de titane de 1 chacune »
  // (point 307 : « chacune » dès 2 productions de même valeur, quel que soit leur nombre).
  var SIX_PROD = ["megacredit", "steel", "titanium", "plant", "power", "heat"];
  function grouped(list, own, hasPer) {
    var plain = function (l) { return !astRule(l) && !(l.obg && !own) && !xOf(l) && src(l) !== "wild"; };   // point 280 : Joker jamais regroupé
    var out = [], byN = {};
    list.forEach(function (l) {
      if (!plain(l)) { out.push({ one: l }); return; }
      var n = nOf(l);
      if (byN[n]) { byN[n].ls.push(l); return; }
      byN[n] = { n: n, ls: [l] }; out.push(byN[n]);
    });
    return joinFr(out.map(function (g) {
      if (g.one) return prodOf(g.one, own);
      if (g.ls.length < 2) return prodOf(g.ls[0], own);
      if (own && !hasPer && SIX_PROD.every(function (s0) { return g.ls.some(function (l) { return src(l) === s0; }); }) && g.ls.length === SIX_PROD.length) return "toutes vos productions de " + g.n;   // point 666
      var ofs = g.ls.map(function (l) { var s0 = src(l); return prodDe(s0); });
      return "vos productions " + joinFr(ofs) + " de " + g.n + (g.ls.length >= 2 && !hasPer ? " chacune" : "");
    }));
  }
  // Session 4, point 113 : chaque icône porte son signe (− = baisse) ; les badges / tuiles du « / » suivent la ligne de leur ressource.
  function rowOf(l) { return l._sm.row === "neg" ? "neg" : "pos"; }
  // Un badge (ou une tuile) après le « / » suit les ressources de sa ligne ; seul dans sa ligne, il garde son propre signe.
  var neg = mem.filter(function (l) {
    if (!perItem(l)) return prodNeg(l);
    var mn = mem.filter(function (m) { return !perItem(m) && rowOf(m) === rowOf(l); });
    return mn.length ? mn.every(prodNeg) : prodNeg(l);
  });
  var pos = mem.filter(function (l) { return neg.indexOf(l) < 0; });
  function split(list) { var a = list.filter(function (l) { return rowOf(l) === "neg"; }), b = list.filter(function (l) { return rowOf(l) !== "neg"; }); return [a, b]; }
  function parts(list, own) {
    var sp = split(list), fx = [], pr = [];
    [["neg", sp[0]], ["pos", sp[1]]].forEach(function (r) { if (!r[1].length) return; var p0 = part(r[1], own, r[0]); if (p0.fixed) fx.push(p0.fixed); if (p0.per) pr.push(p0.per); });
    return { fixed: joinFr(fx), per: joinFr(pr) };
  }
  var N = neg.length ? parts(neg, false) : null, P = pos.length ? parts(pos, true) : null, s1 = "", s2 = "";
  if (N) s1 = "Diminuez " + joinFr([N.fixed, N.per]);
  if (P) {
    // Production fixe et production « par badge » : deux phrases, comme Advanced Power Grid.
    if (P.fixed && P.per) { s1 += (s1 ? " et augmentez " : "Augmentez ") + P.fixed; s2 = "Augmentez " + P.per; }
    else if (P.fixed || P.per) s1 += (s1 ? " et augmentez " : "Augmentez ") + (P.fixed || P.per);
  }
  return s2 ? s1 + ". " + s2 : s1;
}
// « … pour chaque génération » (session 4, point 128) : la génération en cours compte (génération 5 = 5 fois).
var GEN_PER = " pour chaque génération jouée, y compris celle-ci";
// Phrase du prérequis (formules des cartes officielles françaises).
// Fond rouge sur une icône de la case = « en jeu » : tous les joueurs comptent (Rad-Suits, Martian Zoo…, point 25).
// Session 4 (points 104, 105, 109, 110, 126) : tournures relevées dans les textes officiels français
// (projet terraforming-mars, src/locales/fr) : « Nécessite 3 tuiles Océan », « Nécessite 3 tuiles Océan ou moins »,
// « Nécessite que vous possédiez une tuile Forêt », « Nécessite au moins 2 Cités en jeu », « Nécessite 2 badges Science »,
// Point 324 (24 décembre) : le nom d'un badge reste au singulier, comme partout ailleurs (« un badge Microbe », « 2 badges Animal ») ;
// une seule carte officielle écrit « un badge Microbes et un badge Animaux », Julien ne garde pas ce pluriel.
// Session 8, point 253 (validé par Julien) : prérequis de NT par rapport aux autres joueurs. Encadré jaune = minimum,
// rouge = maximum. Vocabulaire officiel (Turmoil, politique des Rouges) : « le joueur avec le plus faible NT ».
var TR_REFS = [["", "un nombre"], ["top", "le plus fort NT"], ["bottom", "le plus faible NT"], ["gapTop", "écart avec le plus fort NT"], ["gapBottom", "écart avec le plus faible NT"], ["each", "écart avec chaque autre joueur"]];
function trRefSentence(r, n, isMax) {
  var N = n + " NT";
  if (r === "top") return isMax ? "Nécessite de ne pas avoir le plus fort NT" : "Nécessite d’avoir le plus fort NT";
  if (r === "bottom") return isMax ? "Nécessite d’avoir le plus faible NT" : "Nécessite de ne pas avoir le plus faible NT";
  if (r === "gapTop") return isMax ? "Nécessite au plus " + N + " de moins que le joueur au plus fort NT" : "Nécessite " + N + " de plus que le joueur au plus fort NT";
  if (r === "gapBottom") return isMax ? "Nécessite au plus " + N + " de plus que le joueur au plus faible NT" : "Nécessite au moins " + N + " de plus que le joueur au plus faible NT";
  return isMax ? "Nécessite " + N + " de moins que chaque autre joueur" : "Nécessite " + N + " de plus que chaque autre joueur";
}
// Point 123 (habillage 7) : « 1 tuile Cité » / « 2 tuiles Cité » / « aucune tuile Cité » (accord singulier / pluriel).
function maxTuile(s, n, enJeu) {
  var mots = TILE_FR[s] ? ["tuile " + TILE_FR[s], "tuiles " + TILE_FR[s]] : (s === "colony" || s === "colony_tile") ? ["colonie", "colonies"]
    : s === "city_or_special" ? ["tuile spéciale ou Cité", "tuiles spéciales ou Cités"] : s === "volcanic_area" ? [tileWord(s, 1), tileWord(s, 2)] : ["tuile spéciale", "tuiles spéciales"];
  var zero = n === 0, qte = zero ? "aucune " + mots[0] : (n === 1 ? "1 " + mots[0] : n + " " + mots[1]);
  if (s === "ocean" && !zero) return "Nécessite " + qte + " ou moins";   // point 671 : tournure officielle
  if (enJeu) return zero ? "Nécessite qu’il n’y ait " + qte + " en jeu" : "Le nombre de " + mots[1] + " en jeu doit être de " + n + " ou moins";   // point 335 : phrase complète
  return zero ? "Nécessite que vous n’ayez " + qte : "Nécessite que vous ayez au maximum " + qte;
}
// Nom d'une tuile spéciale à un seul exemplaire (Capitale, Ferme océanique…) : les tuiles « sp_… » du catalogue.
function tuileUnique(s) {
  if (!(String(s).indexOf("sp_") === 0 || s === "special_antenna")) return "";
  var f = FR_NOM[s]; return f && typeof f === "string" ? f : "";
}
function reqSentence() {
  var box = reqBoxLayer(); if (!box) return "";
  var isMax = src(box) === "max_big", icons = reqIcons(box), need = [], inPlay = [], own = [], extra = [];
  var most = isMax ? "au plus " : "au moins ";
  // Point 108 (14 décembre) : le texte reprend la valeur AFFICHÉE dans l'encadré (0, X…), pas le 1 caché derrière.
  function reqN(l) { var x = l && l._sm && l._sm.x; if (!x) return nOf(l); return x === "0" ? 0 : String(x).replace("-", "−"); }
  icons.forEach(function (l) {
    var c = cat(l), s = src(l), n = reqN(l), red = !!l.obg;
    if (c === "tags") {
      if (s === "event") {
        var ev = n + (n > 1 ? " cartes Événements" : " carte Événement");
        if (red) inPlay.push(ev + (n > 1 ? " jouées" : " jouée"));
        else extra.push("Nécessite que vous ayez joué " + most + ev);   // point 24
        return;
      }
      var tg = s === "no_tag" ? n + (n > 1 ? " cartes" : " carte") + " sans badge" : s === "multitag" ? n + (n > 1 ? " badges différents" : " badge différent") : (n !== 1 ? n + " badges " : "un badge ") + tagName(s);
      if (red) inPlay.push(tg.replace(/^un badge/, "1 badge"));
      else if (isMax) extra.push("Nécessite " + tg.replace(/^un badge/, "1 badge") + " ou moins");   // session 7, point 228
      else need.push(tg);
      return;
    }
    // Prérequis en PV (session 2, point 10) : seuls les PV fixes comptent.
    // Point 122 (habillage 7) : PV fixes CUMULÉS sur toutes les cartes jouées (pas une seule carte) ; négatif : « PV négatifs ».
    if (c === "VPs") {
      var pv = Number(vpValue(l)) || 0, pa = Math.abs(pv), un = pa <= 1;
      var quoi = pa + " PV " + (pv < 0 ? (un ? "négatif fixe" : "négatifs fixes") : (un ? "fixe" : "fixes")) + " au total sur vos cartes jouées";
      extra.push("Nécessite " + (isMax ? "au maximum " : "au moins ") + quoi); return;
    }
    if (l.type === "production") {
      var m = members(l).map(L).filter(function (x) { return cat(x) !== "tags" && !isOrL(x); })[0];
      if (m) extra.push("Nécessite une production " + prodDe(src(m)) + " de " + reqN(m) + (isMax ? " ou moins" : ""));   // points 105 et 108
      return;
    }
    if (c === "globalparameters") {
      var v = gpValue(l);
      if (s === "oxygen") extra.push(isMax ? "Le niveau d’oxygène doit être de " + v + "% ou moins" : "Nécessite au moins " + v + "% d’oxygène");   // point 330 : minimum en forme courte ; maximum = phrase complète
      else if (s === "temperature") extra.push(isMax ? "La température doit être de " + (v > 0 ? "+" : "") + v + "°C ou moins" : "Nécessite une température d’au moins " + (v > 0 ? "+" : "") + v + "°C");
      else extra.push(isMax ? "Vénus doit être à " + v + "% ou moins" : "Nécessite que Vénus ait atteint " + v + "%");   // tournures des cartes françaises (audit F21)
      return;
    }
    // Pastille « Gen N » (point 126).
    if (s === "generation") { extra.push("Nécessite que la partie soit à la génération " + genValue(l) + " ou " + (isMax ? "moins" : "plus")); return; }
    // Point 295 : tournure des cartes françaises (« Nécessite que les Kelvinistes gouvernent ou que vous ayez 2 délégués
    // dans ce parti. »), avec l'accord du parti (l'Unité / Priorité Mars gouverne).
    // Audit des textes 6 (20 décembre) : maximum = « Nécessite que les Rouges ne gouvernent pas et que vous n’ayez aucun délégué dans ce parti ».
    if (c === "parties") { extra.push(isMax ? "Nécessite que " + partiNeGouvernePas(s) + " et que vous n’ayez aucun délégué dans ce parti" : "Nécessite que " + partiGouverne(s) + " ou que vous ayez 2 délégués dans ce parti"); return; }
    // Audit des textes 6 et 9 : tournures officielles du Président.
    if (s === "chairman") { extra.push(isMax ? "Nécessite que vous ne soyez pas Président" : "Nécessite que vous soyez Président"); return; }
    // Session 7, point 228 : maximum d'une chose qui se compte = « Nécessite N X ou moins » (comme les Océans).
    if (isMax && (s === "party_leader" || s === "delegate")) { extra.push("Nécessite " + n + " " + (s === "delegate" ? (n > 1 ? "délégués" : "délégué") : (n > 1 ? "chefs de parti" : "chef de parti")) + " ou moins"); return; }
    // Audit des textes 9 : « Nécessite que vous soyez Chef de 2 partis » (officiel).
    if (s === "party_leader") { extra.push("Nécessite que vous soyez Chef " + (n !== 1 ? "de " + n + " partis" : "d’un parti")); return; }
    if (s === "delegate") { need.push(n !== 1 ? n + " délégués" : "un délégué"); return; }
    // Point 123 (habillage 7) : prérequis MAXIMUM d'une tuile (Cité, Forêt, Océan, spéciales…). Sans fond rouge sur l'icône :
    // vos tuiles (« Nécessite que vous ayez au maximum 1 tuile Cité ») ; avec fond rouge : tous les joueurs (« … en jeu »).
    // Les Océans n'appartiennent à personne : toujours « en jeu ».
    if (c === "tiles" && isMax && s !== "empty") { extra.push(maxTuile(s, n, red || s === "ocean")); return; }
    // Point 693 (29 décembre 2026) : phrases voulues par Julien ; fond rouge = la tuile de n'importe quel joueur.
    if (s === "volcanic_area") {
      extra.push(n === 1 ? (red ? "N’importe quelle tuile sur une zone volcanique" : "Vous devez avoir une tuile sur une zone volcanique")
        : red ? "Nécessite " + n + " tuiles en jeu sur des zones volcaniques" : "Vous devez avoir " + n + " tuiles sur des zones volcaniques");
      return;
    }
    // Audit des textes 7 (20 décembre) : tuile spéciale nommée (un seul exemplaire) : « Nécessite que la tuile Capitale soit en jeu ».
    if (c === "tiles" && tuileUnique(s)) { extra.push("Nécessite que la tuile " + tuileUnique(s) + " soit en jeu"); return; }
    if (c === "tiles") {
      // Océans : on les compte tous, sans propriétaire (« Nécessite 3 tuiles Océan », « … ou moins »).
      if (s === "ocean") { extra.push(isMax ? "Nécessite " + n + (n > 1 ? " tuiles Océan" : " tuile Océan") + " ou moins" : "Nécessite " + (n !== 1 ? n + " tuiles Océan" : "une tuile Océan")); return; }
      var tl = null;
      if (red && (s === "city" || s === "off-world_city")) tl = n + (n > 1 ? " Cités" : " Cité");
      else if (TILE_FR[s]) tl = red ? n + (n > 1 ? " tuiles " : " tuile ") + TILE_FR[s] : (n !== 1 ? n + " tuiles " + TILE_FR[s] : "une tuile " + TILE_FR[s]);
      else if (s === "colony" || s === "colony_tile") tl = red ? n + (n > 1 ? " colonies" : " colonie") : (n !== 1 ? n + " colonies" : "une colonie");
      else if (s === "city_or_special") tl = n !== 1 ? n + " tuiles spéciales ou Cités" : (red ? "1" : "une") + " tuile spéciale ou Cité";
      else if (s !== "empty") tl = red ? n + (n > 1 ? " tuiles spéciales" : " tuile spéciale") : (n !== 1 ? n + " de ces tuiles" : "cette tuile");
      if (!tl) return;
      if (red) inPlay.push(tl);
      else if (isMax) extra.push("Nécessite " + (/^cette tuile$| de ces tuiles$/.test(tl) ? n + (n > 1 ? " tuiles spéciales" : " tuile spéciale") : tl.replace(/^une /, "1 ")) + " ou moins");
      else own.push(tl);
      return;
    }
    // Point 131 (habillage 8) : M€ dans l'encadré : « Nécessite d’avoir 10 M€ » (« … ou moins » en maximum).
    // Point 652 : pièce négative = M€ perdus pendant la génération.
    if (s === "megacredit" && mcPerdu(l)) { extra.push("Nécessite d’avoir perdu " + (isMax ? "" : "au moins ") + n + " M€" + (isMax ? " ou moins" : "") + " cette génération"); return; }
    if (s === "megacredit") { extra.push("Nécessite d’avoir " + n + " M€" + (isMax ? " ou moins" : "")); return; }
    if (s === "influence") { extra.push(isMax ? "Nécessite une influence de " + n + " ou moins" : "Nécessite une influence d’au moins " + n); return; }
    // Symboles Divers (croix rouge, bouclier, coches, échange) : dessin seulement, pas de phrase.
    if (typeof DIVERS_REQ !== "undefined" && DIVERS_REQ[s]) return;
    if (/^card_(green|blue|red)$/.test(s)) { extra.push("Nécessite que vous ayez joué " + (isMax ? "au maximum " : "") + n + " " + motRes(s)[n > 1 ? 1 : 0]); return; }   // point 650
    // Session 8, point 255 : cartes en main (« Nécessite 10 cartes en main », « … ou moins »).
    if (s === "card" && !red) { extra.push("Nécessite " + n + (n > 1 ? " cartes" : " carte") + " en main" + (isMax ? " ou moins" : "")); return; }
    // Session 8, point 253 : NT comparé aux autres joueurs.
    if (s === "TR" && l._sm && l._sm.trRef) { extra.push(trRefSentence(l._sm.trRef, n, isMax)); return; }
    // NT (point 109) : « Votre NT doit être de N ou moins ».
    if (s === "TR") { if (isMax) extra.push("Nécessite un NT de " + n + " ou moins"); else need.push("un NT d’au moins " + n); return; }
    // Types de ressources différentes (Diversity Support, point 37)
    if (s === "diverse") { var dv = n + (n > 1 ? " types de ressources différentes" : " type de ressource"); extra.push(isMax ? "Nécessite " + dv + " ou moins" : "Nécessite que vous possédiez " + dv); return; }
    // Ressources possédées (point 104) : « Nécessite que vous possédiez 4 plantes ».
    if (isMax) extra.push("Nécessite " + qty(n, s) + " ou moins");
    else own.push(qty(n, s) + (CARD_RES[s] ? " sur vos cartes" : ""));   // Julien l'ajoutait à la main à chaque fois
  });
  var out = [];
  if (need.length) out.push(isMax ? "Nécessite d’avoir au plus " + joinFr(need) : "Nécessite " + joinFr(need));
  if (own.length) out.push("Nécessite que vous possédiez " + joinFr(own));
  if (inPlay.length) out.push("Nécessite " + most + joinFr(inPlay) + " en jeu");
  return out.concat(extra);
}
// Rangées d'effet / d'action d'une carte bleue (flèche rouge ou deux-points), de haut en bas.
function topRows() {
  if (!vertical()) return hzRows();   // lot B : cadres EFFET / ACTION des Préludes et des corporations
  var bt = BLUE_TOP[E.templateName()]; if (!bt) return [];
  var anchors = ids().map(L).filter(function (l) {
    if (cat(l) !== "misc" || (src(l) !== "arrow" && src(l) !== "colon" && src(l) !== "equals")) return false;
    var cy = l.y + l.height / 2; return cy >= bt[0] - 10 && cy <= bt[1];
  }).sort(function (a, b) { return a.y - b.y; });
  // Point 286 : « = » posé dans une rangée qui a déjà sa flèche ou ses deux-points (« plante : plante = 3 M€ ») : un élément de
  // cette rangée, pas une rangée de plus.
  var forts = anchors.filter(function (a) { return src(a) !== "equals"; });
  var egaux = anchors.filter(function (l) { return src(l) === "equals" && forts.some(function (a) { return (l._rowA && l._rowA === a._uid) || Math.abs(a.y + a.height / 2 - (l.y + l.height / 2)) < 40; }); });
  // Point 772 : deuxième flèche ou deux-points d'une rangée (« 1 M€ → microbe* : science ») : rattaché par `_rowA` à la flèche ou aux
  // deux-points qui tiennent la rangée, c'est un élément de cette rangée, comme le « = ».
  // (cherché sur toute la carte : sur la deuxième ligne de sa rangée, il peut dépasser le bas de la zone du haut.)
  var liens2 = ids().map(L).filter(function (l) { return isLien2(l) && forts.some(function (a) { return a !== l && !a._rowA && a._uid === l._rowA; }); });
  egaux = egaux.concat(liens2);
  anchors = anchors.filter(function (l) { return egaux.indexOf(l) < 0; });
  var rows = anchors.map(function (a) { return { a: a, kind: src(a) === "arrow" ? "action" : src(a) === "equals" ? "equals" : "effect", left: [], right: [] }; });
  ids().forEach(function (id) {
    var l = L(id); if (!l || (l.type !== "production" && !canSmart(l) && !isOrL(l) && !isBarG(l) && !isSteal(l) && !isMiscAct(l) && !isDiversRow(l) && egaux.indexOf(l) < 0) || (l._sm && l._sm.g) || l._inReq) return;
    if (E._corps && E._corps[id]) return;   // « Optimiser la place » en cours : icône du bas, même si la zone provisoire du haut la touche
    if (l._inVP || (isBarG(l) && boxOf(l))) return;
    var r = rectOf(l), cy = r.y + r.h / 2, cx = r.x + r.w / 2, best = null;
    // Déposée dans une case d'action / d'effet (session 3, point 88) : elle y est, quelle que soit sa position.
    if (l._zone) { var zr = rows.filter(function (rw) { return rw.a._uid === l._zone.k; })[0]; if (zr) { (l._zone.s === "R" ? zr.right : zr.left).push(l); return; } }
    rows.forEach(function (rw) { if (l._zoneOut && l._zoneOut === rw.a._uid) return; var d = Math.abs(cy - (rw.a.y + rw.a.height / 2)); if (d < 75 && (!best || d < best.d)) best = { rw: rw, d: d }; });
    // Une icône déjà rangée dans une rangée y reste, même sur sa deuxième ligne (point 51).
    if (l._rowA) rows.forEach(function (rw) { if (rw.a._uid === l._rowA && Math.abs(cy - (rw.a.y + rw.a.height / 2)) < 170) best = { rw: rw, d: 0 }; });
    if (best) (cx < best.rw.a.x + best.rw.a.width / 2 ? best.rw.left : best.rw.right).push(l);
  });
  rows.forEach(function (rw) {
    // Le « OU » du modèle « Deux actions » ouvre toujours la ligne (point 27) ; ailleurs, l'ordre est celui des positions (point 54).
    var acy = rw.a.y + rw.a.height / 2;
    function ln(l) { return l.y + l.height / 2 > acy + rw.a.height * 0.9 ? 1 : 0; }
    rw.left.sort(function (a, b) { return ((isOrL(b) && b._lead ? 1 : 0) - (isOrL(a) && a._lead ? 1 : 0)) || a.x - b.x; });
    rw.right.sort(function (a, b) { return (ln(a) - ln(b)) || a.x - b.x; });
  });
  return rows;
}
E.topRows = function () { return topRows(); };
// « / » posé dans une rangée d'effet (session 2, point 71) : rangé et mis à l'échelle avec les icônes, sans texte propre.
function isLien2(l) { return !!(l && l.type === "block" && l._rowA && cat(l) === "misc" && (src(l) === "arrow" || src(l) === "colon")); }
function isEgalG(l) { return !!(l && l.type === "block" && cat(l) === "misc" && src(l) === "equals"); }
function isBarG(l) { return !!(l && l.type === "block" && cat(l) === "misc" && src(l) === "bar"); }
function inTopRow(l, rows) { return rows.some(function (rw) { return rw.left.indexOf(l) >= 0 || rw.right.indexOf(l) >= 0; }); }
// ---------- Zones des liens (session 3, points 87-88) ----------
// Chaque lien (« / » du corps, flèche d'action, deux-points d'effet, « = », « OU » du corps) a deux cases en pointillés,
// visibles seulement dans l'éditeur : ce qu'on glisse dans une case est lié au lien (l._zone = { k: uid du lien, s: "L" | "R" }).
// Sans dépôt explicite, les cases contiennent ce que la position des icônes donne (même lecture qu'avant).
function zoneItem(l) { return !!(l && (l.type === "production" || canSmart(l)) && !(l._sm && l._sm.g) && !l._inReq && !l._inVP && !isOrL(l) && !isBarG(l) && !isAst(l)); }
// Icône du corps de carte : d'après sa hauteur ; pendant « Optimiser la place », celles notées au départ le restent (point 719).
function enBas(l, r, bt) { return !!(E._corps && E._corps[idOf(l)]) || (r.y >= 200 && r.y + r.h / 2 > bt - 30 && r.y < 1000); }
function bodyCandidates(rows) {
  var bt = bodyTop();
  return ids().map(L).filter(function (l) {
    if (!l || (l.type !== "production" && !canSmart(l) && !isOrL(l) && !isMiscAct(l) && !isBarG(l)) || (l._sm && l._sm.g) || l._inReq || l._inVP || inTopRow(l, rows)) return false;
    if (isBarG(l) && boxOf(l)) return false;
    if (cat(l) === "tags" && inTagZone(l.x + l.width / 2, l.y + l.height / 2)) return false;
    var rc = rectOf(l); if (!rc) return false;
    return enBas(l, rc, bt);
  });
}
function bodyLinks(rows) { return bodyCandidates(rows).filter(function (l) { return isBarG(l) || isOrL(l); }); }
function sameRowAs(lk, l) { var a = rectOf(lk), b = rectOf(l); return Math.abs(b.y + b.h / 2 - (a.y + a.h / 2)) < Math.max(40, a.h * 0.6); }
// Cases d'un lien du corps : { L: [...], R: [...] } triées de gauche à droite.
function linkZone(lk, cands) {
  var id = uidOf(lk), br = rectOf(lk), cxl = br.x + br.w / 2;
  function cx(l) { var r = rectOf(l); return r.x + r.w / 2; }
  var others = cands.filter(function (l) { return l !== lk && (isBarG(l) || isOrL(l)) && sameRowAs(lk, l); });
  var lo = -1e9, hi = 1e9;
  others.forEach(function (o) { var c = cx(o); if (c < cxl) lo = Math.max(lo, c); else hi = Math.min(hi, c); });
  var free = cands.filter(function (l) { return zoneItem(l) && !l._zone && l._zoneOut !== id && sameRowAs(lk, l); });
  var left = free.filter(function (l) { var c = cx(l); return c < cxl && c > lo && (l.type !== "production" || isOrL(lk)); }).sort(function (a, b) { return a.x - b.x; });
  var right = free.filter(function (l) { var c = cx(l); return c >= cxl && c < hi; }).sort(function (a, b) { return a.x - b.x; });
  var Lm, Rm;
  if (isBarG(lk)) {
    // Avant le « / » : les icônes identiques collées (3 plantes séparées = « 3 plantes », point 87).
    Lm = []; for (var i = left.length - 1; i >= 0; i--) { if (Lm.length && sameKey(left[i]) !== sameKey(Lm[0])) break; Lm.unshift(left[i]); }
    // Après : une tuile, une suite de badges, ou « ressources différentes ».
    Rm = []; var f = right[0] ? cat(right[0]) : "";
    if (f === "tiles") { Rm.push(right[0]); for (var j0 = 1; j0 < right.length && cat(right[j0]) === "tiles" && src(right[j0]) === src(right[0]); j0++) Rm.push(right[j0]); }
    else if (f === "tags") for (var j = 0; j < right.length && cat(right[j]) === "tags"; j++) Rm.push(right[j]);
    else if (right[0] && (src(right[0]) === "diverse" || src(right[0]) === "generation")) Rm.push(right[0]);
    // « boîte de production / Gen » (session 4, point 128) : la boîte juste avant le « / » compte.
    if (right[0] && src(right[0]) === "generation" && !Lm.length) {
      var pl = free.filter(function (l) { var c = cx(l); return l.type === "production" && c < cxl && c > lo; }).sort(function (a, b) { return a.x - b.x; });
      if (pl.length) Lm.push(pl[pl.length - 1]);
    }
  } else { Lm = left; Rm = right; }
  ids().map(L).forEach(function (l) { if (l && l._zone && l._zone.k === id && zoneItem(l)) (l._zone.s === "R" ? Rm : Lm).push(l); });
  function uniq(a) { return a.filter(function (x, k) { return a.indexOf(x) === k; }).sort(function (p, q) { return p.x - q.x; }); }
  return { L: uniq(Lm), R: uniq(Rm) };
}
function zoneOwner(id) { var out = null; ids().forEach(function (k) { var l = L(k); if (l && l._uid === id) out = l; }); return out; }
// Rectangles des cases (coordonnées de la carte). skip = icône en cours de déplacement (elle ne compte pas dans les cases).
function zoneRects(skip) {
  var out = []; if (!vertical()) return out;
  var rows = topRows();
  function bbox(m) {
    m = m.filter(function (l) { return l !== skip; }); if (!m.length) return null;
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    m.forEach(function (l) { var r = rectOf(l); x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); x1 = Math.max(x1, r.x + r.w); y1 = Math.max(y1, r.y + r.h); });
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  function mk(lk, kind, Lm, Rm, sub) {
    var r = rectOf(lk), lb = bbox(Lm), rb = bbox(Rm), cy = r.y + r.h / 2, PAD = sub ? 3 : 8, EMPTY = sub ? 40 : 96;
    var top = Math.min(cy - 46, lb ? lb.y : 1e9, rb ? rb.y : 1e9) - PAD, bot = Math.max(cy + 46, lb ? lb.y + lb.h : -1e9, rb ? rb.y + rb.h : -1e9) + PAD;
    var lx0 = lb ? lb.x - PAD : r.x - 4 - EMPTY, lx1 = r.x - 3, rx0 = r.x + r.w + 3, rx1 = rb ? rb.x + rb.w + PAD : r.x + r.w + 4 + EMPTY;
    lx0 = Math.max(30, lx0); rx1 = Math.min(796, rx1);
    if (sub) { top = Math.max(top, sub.y + 3); bot = Math.min(bot, sub.y + sub.h - 3); lx0 = Math.max(lx0, sub.x + 3); rx1 = Math.min(rx1, sub.x + sub.w - 3); }
    var z = { lk: lk, kind: kind, L: { x: lx0, y: top, w: Math.max(20, lx1 - lx0), h: bot - top }, R: { x: rx0, y: top, w: Math.max(20, rx1 - rx0), h: bot - top } };
    out.push(z); return z;
  }
  rows.forEach(function (rw) {
    var z = mk(rw.a, rw.kind, rw.left.filter(function (l) { return !(isOrL(l) && l._lead); }), rw.right.filter(function (l) { return !isOrL(l); }).length ? rw.right : []);
    // Session 3, point 99 : un « OU » posé dans une case a ses deux cases à lui (option 1 / option 2), dans la case parente.
    [["L", rw.left], ["R", rw.right]].forEach(function (sd) {
      var list = sd[1].filter(function (l) { return !(isOrL(l) && l._lead); });
      list.forEach(function (o, i) {
        if (!isOrL(o) || o === skip) return;
        var a = [], b = [];
        for (var j = i - 1; j >= 0 && !isOrL(list[j]); j--) a.unshift(list[j]);
        for (var k = i + 1; k < list.length && !isOrL(list[k]); k++) b.push(list[k]);
        var sz = mk(o, "subor", a, b, z[sd[0]]); sz.pk = rw.a; sz.ps = sd[0];
      });
    });
  });
  var cands = bodyCandidates(rows);
  bodyLinks(rows).forEach(function (lk) { var z = linkZone(lk, cands); mk(lk, isBarG(lk) ? "per" : "or", z.L, z.R); });
  return out;
}
// Points 52 à 54 (après PR 43) : UN SEUL cadre bleu par lien (« / », flèche, deux-points, « = », « OU »), autour du symbole et
// de ses éléments. Une icône lâchée dans le cadre est liée ; le côté (avant / après le symbole) se déduit de l'endroit où
// elle est lâchée. Les cases orange d'un « OU » d'action restent doubles (option 1 / option 2).
function zoneFrame(z) {
  if (z.kind === "subor") return null;
  var x0 = Math.min(z.L.x, z.R.x), y0 = Math.min(z.L.y, z.R.y), x1 = Math.max(z.L.x + z.L.w, z.R.x + z.R.w), y1 = Math.max(z.L.y + z.L.h, z.R.y + z.R.h);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
function zoneAt(x, y, skip) {
  var hit = null;
  zoneRects(skip).forEach(function (z) {
    if (z.lk === skip) return;
    var f = zoneFrame(z);
    if (f) {
      if (x < f.x || x > f.x + f.w || y < f.y || y > f.y + f.h) return;
      var lr = rectOf(z.lk), sd0 = x < lr.x + lr.w / 2 ? "L" : "R";
      hit = { lk: z.lk, s: sd0, rect: z[sd0], kind: z.kind, pk: z.pk, ps: z.ps, frame: f };
      return;
    }
    ["L", "R"].forEach(function (sd) { var q = z[sd]; if (x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h) hit = { lk: z.lk, s: sd, rect: q, kind: z.kind, pk: z.pk, ps: z.ps }; });
  });
  return hit;
}
// Éléments liés à un lien (ses deux côtés) : ils suivent le symbole quand on le déplace (point 52).
function linkMembers(lk) {
  if (!lk || !vertical()) return [];
  var rows = topRows(), rw = rows.filter(function (r0) { return r0.a === lk; })[0];
  if (rw) return rw.left.concat(rw.right);
  if (!(isBarG(lk) && !boxOf(lk)) && !isOrL(lk)) return [];
  var cands = bodyCandidates(rows); if (cands.indexOf(lk) < 0) return [];
  var z = linkZone(lk, cands); return z.L.concat(z.R);
}
var _linkDrag = null;
E.dragLinked = function (id, dx, dy) {
  if (!dx && !dy) return;
  if (!vertical() && E.hzDragPanel(id, dx, dy)) return;
  var lk = L(id); if (!lk || magnetOff()) return;
  if (!_linkDrag || _linkDrag.id !== id) _linkDrag = { id: id, ms: linkMembers(lk) };
  _linkDrag.ms.forEach(function (m) {
    if (!L(idOf(m))) return;
    m.x = Math.round(m.x + dx); m.y = Math.round(m.y + dy); m._auto = false;
    if (m.type === "production") followBox(m);
  });
};
E.endLinkDrag = function () { _linkDrag = null; if (E.hzEndDrag) E.hzEndDrag(); };
E.drawZones = function (ctx) {
  if (!vertical() || typeof aLayers === "undefined") return;
  var drag = typeof layerToDrag !== "undefined" && layerToDrag && $("cmcanvas") && $("cmcanvas").classList.contains("dragging") ? layerToDrag : null;
  var zs = zoneRects(drag), hc = null;
  if (drag && zoneItem(drag)) { var dr = rectOf(drag); hc = { x: dr.x + dr.w / 2, y: dr.y + dr.h / 2 }; }
  ctx.save();
  zs.forEach(function (z) {
    var f = zoneFrame(z);
    if (f) {
      var on0 = hc && z.lk !== drag && hc.x >= f.x && hc.x <= f.x + f.w && hc.y >= f.y && hc.y <= f.y + f.h;
      if (on0) { ctx.fillStyle = "rgba(60,150,255,0.18)"; ctx.fillRect(f.x, f.y, f.w, f.h); }
      ctx.strokeStyle = on0 ? "rgba(30,120,255,0.95)" : "rgba(60,140,255,0.55)"; ctx.lineWidth = on0 ? 3 : 2; ctx.setLineDash([7, 5]);
      ctx.strokeRect(f.x, f.y, f.w, f.h);
      return;
    }
    ["L", "R"].forEach(function (sd) {
      var q = z[sd], on = hc && z.lk !== drag && hc.x >= q.x && hc.x <= q.x + q.w && hc.y >= q.y && hc.y <= q.y + q.h;
      var sub = z.kind === "subor";
      if (on) { ctx.fillStyle = sub ? "rgba(255,150,40,0.18)" : "rgba(60,150,255,0.18)"; ctx.fillRect(q.x, q.y, q.w, q.h); }
      ctx.strokeStyle = sub ? (on ? "rgba(235,120,20,0.95)" : "rgba(235,130,30,0.6)") : on ? "rgba(30,120,255,0.95)" : "rgba(60,140,255,0.55)";
      ctx.lineWidth = on ? 3 : 2; ctx.setLineDash(sub ? [4, 4] : [7, 5]);
      ctx.strokeRect(q.x, q.y, q.w, q.h);
    });
  });
  ctx.setLineDash([]); ctx.restore();
};
// Dépôt d'une icône : dans une case -> liée ; ailleurs -> détachée (et plus jamais devinée par la position pour ce lien).
function zoneDrop(id, x, y) {
  var l = L(id); if (!zoneItem(l) || !vertical()) return false;
  var hit = zoneAt(x, y, l);
  if (!hit) {
    var was = l._zone; delete l._zone;
    // Encore devinée dans une case par sa position ? On la marque « sortie » de ce lien.
    zoneRects(null).forEach(function (z) {
      if (z.kind !== "per" && z.kind !== "or") return;
      var zz = linkZone(z.lk, bodyCandidates(topRows()));
      if (zz.L.indexOf(l) >= 0 || zz.R.indexOf(l) >= 0) l._zoneOut = uidOf(z.lk);
    });
    if (was) { l._auto = false; }
    return false;
  }
  if (hit.kind === "subor") {
    // Case d'un « OU » d'action / d'effet : l'icône va dans la case parente, juste à côté du « OU » (point 99).
    if (boxOf(l)) leaveProd(l);
    var o = hit.lk, w0 = Number(l.width) || 92;
    l._zone = { k: uidOf(hit.pk), s: hit.ps }; delete l._zoneOut; delete l._man; l._auto = false;
    l.y = Math.round(o.y + o.height / 2 - (Number(l.height) || 92) / 2);
    l.x = Math.round(hit.s === "L" ? o.x - 2 - w0 : o.x + o.width + 2);
    E.layoutTopRows(); return true;
  }
  var k = uidOf(hit.lk), same = l._zone && l._zone.k === k && l._zone.s === hit.s;
  l._zone = { k: k, s: hit.s }; delete l._zoneOut;
  if (same) return false;   // simple micro-ajustement dans sa case : l'icône reste où on la lâche (point 46)
  if (boxOf(l)) leaveProd(l);
  // Placement physique au bord de la case, côté lien, puis remise en page.
  var a = rectOf(hit.lk), q = hit.rect, w = Number(l.width) || 92, h = Number(l.height) || 92;
  l.y = Math.round(a.y + a.h / 2 - h / 2);
  l.x = Math.round(hit.s === "L" ? Math.min(a.x - 8 - w, q.x + q.w - w - 8) : Math.max(a.x + a.w + 8, q.x + 8));
  if (hit.kind === "per" || hit.kind === "or") {
    if (hit.lk._auto && stillAuto(hit.lk)) { l._auto = true; l._ax = l.x; l._ay = l.y; relayoutAuto(); }
  } else { delete l._man; E.layoutTopRows(); }
  return true;
}
E.zoneRects = function () { return zoneRects(null); };
// « OU » glissé dans une case d'action / d'effet (point 99) : il se range entre les icônes, là où on le lâche.
function orDrop(id, x, y) {
  var o = L(id); if (!isOrL(o) || !vertical() || o._lead) return false;
  var hit = zoneAt(x, y, o); if (!hit) { if (o._zone) delete o._zone; return false; }
  var pk = hit.kind === "subor" ? hit.pk : hit.lk, ps = hit.kind === "subor" ? hit.ps : hit.s;
  if (hit.kind === "per" || hit.kind === "or") return false;   // corps de carte : la position suffit
  o._zone = { k: uidOf(pk), s: ps }; delete o._man; o._auto = false;
  o.y = Math.round(pk.y + pk.height / 2 - o.height / 2);
  E.layoutTopRows(); return true;
}
// « OU » ajouté au bord d'une case d'action / d'effet : il va au milieu des icônes (point 99).
function orToMiddle(o) {
  var rw = topRowOf(o); if (!rw || o._lead) return;
  var side = rw.left.indexOf(o) >= 0 ? rw.left : rw.right, list = side.filter(function (l) { return !(isOrL(l) && l._lead); });
  var i = list.indexOf(o), real = list.filter(function (l) { return !isOrL(l); });
  if (real.length < 2 || (i > 0 && i < list.length - 1)) return;
  var k = Math.ceil(real.length / 2), a = real[k - 1], b = real[k];
  o.x = Math.round((a.x + a.width + b.x) / 2 - o.width / 2);
  o._zone = { k: uidOf(rw.a), s: side === rw.left ? "L" : "R" };
}
E.orDrop = orDrop;
// Audit des textes 5.5 : le projet standard ouvre la phrase (« Réalisez un projet standard…, et gagnez 1 acier »).
function psFirst(r) { var a = r.filter(function (t) { return String(t).indexOf(PS_FIN) >= 0; }); return a.length ? a.concat(r.filter(function (t) { return a.indexOf(t) < 0; })) : r; }
function verbMerge(list) {
  // « Gagnez 2 plantes » + « Gagnez 1 acier » -> « Gagnez 2 plantes et 1 acier »
  var out = [];
  list.forEach(function (c) {
    var v = c.split(" ")[0], prev = out[out.length - 1];
    if (prev && prev.v === v && (v === "Gagnez" || v === "Placez" || v === "gagner" || v === "placer")) prev.rest.push(c.slice(v.length + 1));
    else out.push({ v: v, rest: [c.slice(v.length + 1)] });
  });
  return out.map(function (o) { return o.v + " " + joinFr(o.rest); });
}
// Session 2, point 77 : « Gagnez 5 plantes ou 4 aciers » : le verbe n'est pas répété après « ou » quand c'est le même
// (les cartes officielles ne le répètent que s'il change : « Ajoutez 1 astéroïde… OU gagnez… »).
function orJoin(prev, prevLast, next) {
  var nv = next.split(" ")[0];
  if (prevLast && nv.toLowerCase() === String(prevLast).toLowerCase() && next.length > nv.length + 1) return prev + " ou " + next.slice(nv.length + 1);
  return prev + " ou " + low(next);
}
function lastVerbOf(list) { var t = list[list.length - 1] || ""; return t.split(" ")[0]; }
// Suite de clauses avec les « OU » posés entre les icônes (point 27) : « gagnez 1 plante ou ajoutez 1 microbe… ».
function clauseRuns(items, form, glue) {
  var runs = [[]], ors = [], lv = "", steal = false;
  mergeSame(items).forEach(function (e) {
    if (isOrL(e.l)) { if (runs[runs.length - 1].length) { runs.push([]); ors.push(true); } return; }
    if (isSteal(e.l)) { steal = true; return; }
    var c = steal && e.l.type === "block" ? stealClause(e.l, e.n) : clauseFor(e.l, e.n); steal = false;
    if (c && c[form]) runs[runs.length - 1].push(c[form]);
  });
  var out = "";
  runs.forEach(function (r, i) {
    if (!r.length) return;
    r = psFirst(r);
    var vm = verbMerge(r), t = vm.map(function (x, j) { return j ? low(x) : x; }).join(glue || " et ");
    out = out ? orJoin(out, lv, t) : t; lv = lastVerbOf(vm);
  });
  return out;
}
// Coût d'une action (à gauche de la flèche) : production qui baisse, ressources retirées, M€ dépensés (point 40 i, j).
function actionCost(left) {
  var spend = [], remove = [], prods = [], discard = [];
  left.forEach(function (l) {
    if (l.type === "production") {
      members(l).map(L).filter(function (m) { return !perItem(m) && !isOrL(m); }).forEach(function (m) { prods.push("votre production " + prodDe(src(m)) + " de " + nOf(m)); });
      return;
    }
    var s0 = src(l), q = qtyL(l, nOf(l));
    // Audit des textes 5.7 et 5.8 (20 décembre) : Président / chef de parti à gauche de la flèche.
    if (cat(l) === "misc" && s0 === "chairman") { remove.push(l.obg ? "@Défaussez le Président actuel" : "votre Président"); return; }
    if (cat(l) === "misc" && s0 === "party_leader") { remove.push("le chef d’un parti (le joueur qui a alors la majorité dans ce parti en devient aussitôt le chef)"); return; }
    if (noWord(l)) return;
    // Session 7, point 225 : piste globale du côté coût (« Diminuez l’oxygène de 1 »), jamais son nom interne.
    if (cat(l) === "globalparameters") { prods.push(gpNom(s0) + " de " + nOf(l)); return; }
    // Audit des textes 11 : « Diminuez votre NT de 1 » (jamais « Dépensez 1 NT ») ; fond rouge : le NT de n'importe quel joueur.
    if (s0 === "TR" && cat(l) === "resources") { prods.push((l.obg ? "le NT de n’importe quel joueur de " : "votre NT de ") + nOf(l)); return; }
    if (s0 === "card" && !l.obg) { discard.push(nOf(l) > 1 ? nOf(l) + " cartes" : "une carte"); return; }   // point 124
    // Session 6, point 214 : une tuile du côté coût d'une flèche = « Retirez 1 tuile Océan ».
    if (cat(l) === "tiles" && s0 === "ocean") { remove.push("@" + oceanRetire(nOf(l)).imp); return; }   // point 478
    if (cat(l) === "tiles") { var k0 = nOf(l); remove.push(k0 + " " + tileWord(s0, k0)); return; }
    if (CARD_RES[s0]) {
      var r = astRule(l);
      remove.push(q + (r && r.m === "where" ? " de " + E.tournures(r.rule) : l.obg ? " de n’importe quelle carte" : " de cette carte"));
    } else spend.push(q + payNote(l));
  });
  var parts = [];
  if (prods.length) parts.push("Diminuez " + joinFr(prods));
  if (spend.length) parts.push("Dépensez " + joinFr(spend));
  var dfz = remove.filter(function (r) { return r.charAt(0) === "@"; }); remove = remove.filter(function (r) { return r.charAt(0) !== "@"; });
  dfz.forEach(function (r) { parts.push(r.slice(1)); });
  if (remove.length) parts.push("Retirez " + joinFr(remove));
  if (discard.length) parts.push("Défaussez " + joinFr(discard));
  return parts.map(function (p, i) { return i ? low(p) : p; }).join(" et ");
}
function isMcL(l) { return !!(l && l.type === "block" && smKind(l) === "mc"); }
// Points 297 et 298 (18 décembre) : « Dépensez votre chaleur pour gagner autant de M€ », « … le double en M€ »,
// « Dépensez jusqu’à 5 chaleurs pour gagner le double en M€ ». Une ressource marquée X à gauche, un gain X à 5X à droite.
var X_MULT = { "2": "le double", "3": "le triple", "4": "le quadruple", "5": "le quintuple" };
var X_POSS = { heat: "votre chaleur", power: "votre énergie", titanium: "votre titane", steel: "votre acier", plant: "vos plantes", megacredit: "vos M€" };
function xSpend(cost, gain) {
  if (!cost || !gain || cost.type !== "block" || gain.type !== "block") return "";
  var cx = cost._sm && cost._sm.x, gx = gain._sm && gain._sm.x, m = /^([1-5])?X$/.exec(gx || "");
  if (cx !== "X" || !m || CARD_RES[src(cost)] || cat(cost) !== "resources" && smKind(cost) !== "mc") return "";
  var cs = src(cost), f = motRes(cs, cat(cost)), mx = maxOf(cost) || maxOf(gain);
  var what = mx ? "jusqu’à " + mx + " " + (cs === "megacredit" ? "M€" : mx > 1 ? f[1] : f[0]) : (X_POSS[cs] || "vos " + f[1]);
  var gs = src(gain), gw = gs === "megacredit" ? "M€" : motRes(gs, cat(gain))[1];
  var mult = m[1] && m[1] !== "1" ? X_MULT[m[1]] + " en " + gw : "autant " + (/^[aeéèiouyh]/i.test(gw) ? "d’" : "de ") + gw;
  return "Dépensez " + what + " pour gagner " + mult;
}
function rowText(rw) { return finMax(rowText0(rw)); }   // point 304
function rowText0(rw) {
  // Point 286 : « déclencheur : ressource = valeur ». Tournure officielle (Martian Lumber Corp) : « Lorsque vous jouez un badge
  // Plante, les plantes peuvent être utilisées comme 3 M€ chacune ».
  var iE = -1, egal = ""; rw.right.some(function (l, i) { if (isEgalG(l)) { iE = i; return true; } return false; });
  if (iE >= 0 && rw.kind === "effect") egal = rowText0({ a: rw.a, kind: "equals", left: rw.right.slice(0, iE), right: rw.right.slice(iE + 1) }).replace(/^Effet : /, "");
  if (iE >= 0 || rw.left.some(isEgalG)) rw = { a: rw.a, kind: rw.kind, panel: rw.panel, egal: egal, left: rw.left.filter(function (l) { return !isEgalG(l); }), right: rw.right.filter(function (l) { return !isEgalG(l); }) };
  else egal = rw.egal || "";
  // Point 281 (18 décembre) : « / » dans la rangée, à droite de la flèche ou des deux-points : ce qui suit est le « par … »
  // (« Gagnez 1 M€ pour chaque badge Science que vous avez »), comme dans le corps de la carte.
  var rBar = -1; rw.right.some(function (l, i) { if (isBarG(l)) { rBar = i; return true; } return false; });
  var perR = rBar >= 0 ? rw.right.slice(rBar + 1).filter(function (l) { return !isOrL(l) && !isBarG(l); }) : [];
  function withPer(t) { return t && perR.length ? t + perPhrase(perR) : t; }
  var left = rw.left.filter(function (l) { return !isOrL(l) && !isBarG(l); }), right = (rBar >= 0 ? rw.right.slice(0, rBar) : rw.right).filter(function (l) { return !isBarG(l); }), realR = right.filter(function (l) { return !isOrL(l); });
  // Rien d'écrit avant le « / » (badge seul, par exemple) : on lit la rangée entière comme avant.
  if (perR.length && !clauseRuns(right, "imp")) { perR = []; right = rw.right.filter(function (l) { return !isBarG(l); }); realR = right.filter(function (l) { return !isOrL(l); }); }
  if (!realR.length && !left.length) return "";
  // « ressource = valeur » (Stormcraft, Carbon Nanosystems, point 31)
  if (rw.kind === "equals") {
    var ea = left[0], eb = realR[0]; if (!ea || !eb) return "";
    var es = src(ea), pl = RES_FR[es] ? RES_FR[es][1] : es;
    // Tournure officielle de Stormcraft : « Les flotteurs de cette carte peuvent être utilisés comme 2 chaleurs chacun » (point 47).
    var fem = !!RES_FEM[es];
    return "Effet : Les " + pl + (CARD_RES[es] ? " de cette carte" : "") + " peuvent être utilisé" + (fem ? "es" : "s") + " comme " + qtyL(eb, nOf(eb)) + " " + (fem ? "chacune" : "chacun");
  }
  if (rw.kind === "action") {
    var xs = left.length === 1 && realR.length === 1 && !perR.length ? xSpend(left[0], realR[0]) : "";
    if (xs) return "Action : " + xs;
    if (!left.length) return "Action : " + withPer(clauseRuns(right, "imp"));
    var gain = withPer(clauseRuns(right, "inf"));
    // Coût avec « OU » (point 99) : « Dépensez 2 M€ ou retirez 1 microbe de cette carte pour … ».
    var cruns = [[]]; rw.left.forEach(function (l) { if (isOrL(l) && !l._lead) cruns.push([]); else if (!isOrL(l) && !isBarG(l)) cruns[cruns.length - 1].push(l); });
    var cost = "", clv = "";
    cruns.filter(function (r) { return r.length; }).forEach(function (r) { var t = actionCost(r); if (!t) return; cost = cost ? orJoin(cost, clv, t) : t; clv = t.split(" ")[0]; });
    if (!cost) return "Action : " + withPer(clauseRuns(right, "imp"));
    return "Action : " + cost + (gain ? " pour " + gain : "");
  }
  // « ± N » (session 4, point 112, Adaptation Technology) : ajuster les prérequis des cartes jouées.
  var pm = realR.filter(function (l) { return src(l) === "plus_minus"; })[0];
  if (pm) {
    var gps = left.filter(function (l) { return cat(l) === "globalparameters"; });
    var which = gps.length === 1 ? ({ oxygen: "d’oxygène", temperature: "de température", venus: "de Vénus" })[src(gps[0])] : "globaux", pn = nOf(pm);
    return "Effet : Vous pouvez ajuster les prérequis " + which + " des cartes que vous jouez de +" + pn + "/-" + pn;
  }
  // Effet « acier : + 1 M€ » (Rego Plastics, Advanced Alloys, PhoboLog, point 39)
  var only = realR.length === 1 ? realR[0] : null;
  if (left.length && only && isMcL(only) && !(only._sm && only._sm.neg) && left.every(function (l) { return src(l) === "steel" || src(l) === "titanium"; })) {
    var v = nOf(only), names = [];
    if (left.some(function (l) { return src(l) === "steel"; })) names.push("acier");
    if (left.some(function (l) { return src(l) === "titanium"; })) names.push("titane");
    var subj = names.map(function (x) { return "chaque " + x; }).join(" et ");
    return "Effet : " + cap(subj) + " en votre possession " + (names.length > 1 ? "valent " : "vaut ") + v + " M€ supplémentaire" + (v > 1 ? "s" : "");
  }
  // Déclencheur avec « OU » (point 99) : « Lorsque vous placez une tuile Océan ou une tuile Forêt, … ».
  // (Des badges seuls sont déjà reliés par « ou » plus bas : « Lorsque vous jouez un badge Science ou Terre ».)
  var tRuns = [[]];
  rw.left.forEach(function (l) { if (isOrL(l) && !l._lead) tRuns.push([]); else if (!isOrL(l) && !isBarG(l)) tRuns[tRuns.length - 1].push(l); });
  tRuns = tRuns.filter(function (r) { return r.length; });
  if (tRuns.length > 1 && !left.every(function (l) { return cat(l) === "tags"; })) {
    var parts = tRuns.map(function (r) { return rowText({ a: rw.a, kind: rw.kind, egal: egal, left: r, right: rw.right }); }).filter(Boolean);
    if (parts.length > 1) {
      var suf = parts[0]; parts.forEach(function (p) { while (suf && p.slice(-suf.length) !== suf) suf = suf.slice(1); });
      var ci = suf.indexOf(", "); suf = ci >= 0 ? suf.slice(ci) : "";
      var trs = parts.map(function (p) { return p.replace(/^Effet : /, "").slice(0, p.replace(/^Effet : /, "").length - suf.length); });
      var head = trs[0].split(" ").slice(0, 3).join(" ") + " ", comb = trs[0];
      trs.slice(1).forEach(function (t) { comb += " ou " + (t.indexOf(head) === 0 ? t.slice(head.length) : low(t)); });
      return "Effet : " + comb + suf;
    }
  }
  // Effet : déclencheur à gauche des deux-points, résultat à droite (point 40 a à k).
  var trig = "", perAdj = "", carteSupp = false;
  // Session 7, point 240 : NT barré dans le déclencheur = condition « si vous n’avez pas augmenté votre NT ».
  var ntBar = left.filter(function (l) { return src(l) === "TR" && l.barre; }).length > 0;
  if (ntBar) left = left.filter(function (l) { return !(src(l) === "TR" && l.barre); });
  var tg = left.filter(function (l) { return cat(l) === "tags"; });
  if (tg.length) {
    var nm = joinFr(tg.map(function (l) { return tagName(src(l)); }), "ou");
    var anyRed = tg.some(function (l) { return l.obg; }), rl = tg.map(astRule).filter(Boolean)[0], hasAst = tg.some(function (l) { return astsOf(l).length; });
    if (tg.every(function (l) { return src(l) === "no_tag"; })) trig = (anyRed ? "Lorsque n’importe quel joueur joue" : "Lorsque vous jouez") + " une carte sans badge";   // point 638
    else if (!anyRed && tg.length === 1 && src(tg[0]) === "event" && !hasAst) trig = "Après avoir joué une carte Événement";
    else if (anyRed) trig = "Lorsque n’importe quel joueur joue un badge " + nm;
    else if (hasAst && !rl) trig = "Lorsque vous jouez une carte avec un badge " + nm;
    else trig = "Lorsque vous jouez un badge " + nm + (rl ? "" : selfTag(tg));
    if (rl && rl.rule) trig += ", " + rl.rule;
  } else if (left.length) {
    // Point 280 : paire de tuiles collées : le texte suit l'ordre des icônes. On pose la PREMIÈRE, la seconde est sa voisine
    // (« une tuile adjacente à une Forêt », « une Forêt adjacente à une tuile »). Tuile vide rouge en voisine = Martian Natural
    // Mechanics (plus bas).
    var pairNb = null, pl0 = left[0], pl1 = left[1];
    if (left.length === 2 && adjOn(pl0, pl1, true) && !((src(pl1) === "empty" || src(pl1) === "any_tile") && pl1.obg && !pl0.obg)) {
      pairNb = pl1;
    }
    var l0 = left[0], c0 = cat(l0), s0 = src(l0);
    if (s0 === "standard_projects") {
      // Session 4, point 123 (Standard Technology) : « Après avoir payé le coût d’un projet standard, sauf Vente de brevets, … ».
      var spr = astRule(l0);
      trig = "Après avoir payé le coût d’un projet standard" + (spr && /BREVETS/.test(spr.rule) ? ", sauf Vente de brevets" : "");
    } else if (s0 === "purification") {
      trig = "Après avoir payé le coût du projet standard Purification";   // point 629
    } else if (s0 === "research_phase") {
      trig = "Lors de la phase de recherche";   // point 674
    } else if (/^card_(green|blue|red)$/.test(s0)) {
      trig = (l0.obg ? "Lorsque n’importe quel joueur joue" : "Lorsque vous jouez") + " une " + motRes(s0)[0];   // point 650
    } else if (s0 === "generation") {
      // Session 4, point 128 : « Gen : » = au début de chaque génération ; « Génération N : » = au début de la génération N.
      trig = genValue(l0) ? "Au début de la génération " + genValue(l0) : "Au début de chaque génération";
    } else if (c0 === "tiles" && (s0 === "empty" || s0 === "any_tile")) {
      // Tuile vide ou « ? » : n'importe quelle tuile (Adamas, Martian Natural Mechanics), session 2 point 61.
      trig = l0.obg ? "Lorsqu’une tuile est placée" : "Lorsque vous placez une tuile";
      if (l0._sm && l0._sm.sub === "moon") trig += " SUR LA LUNE";
    } else if (c0 === "tiles") {
      if (s0 === "trade") trig = "Lorsque vous commercez";
      else if (l0.obg) trig = s0 === "city" || s0 === "off-world_city" ? "Lorsqu’une Cité est placée" : (s0 === "colony" || s0 === "colony_tile") ? "Lorsqu’une colonie est placée"
        : TILE_FR[s0] ? "Lorsqu’une tuile " + TILE_FR[s0] + " est placée" : s0 === "city_or_special" ? "Lorsqu’une tuile spéciale ou Cité est placée" : s0 === "volcanic_area" ? "Lorsqu’une tuile est placée sur une zone volcanique" : "Lorsqu’une tuile spéciale est placée";
      else trig = "Lorsque vous placez " + (pairNb && /^(ocean|greenery|greenery_no_O2|city)$/.test(s0) && !(l0._sm && l0._sm.sub) ? shortTile(l0) : tileNoun(l0, 1));
    }
    else if (c0 === "globalparameters" && l0.obg) trig = "Lorsque " + gpNom(s0) + (l0._sm && l0._sm.neg ? " diminue" : " augmente");   // point 630 : fond rouge = n'importe quel joueur
    else if (c0 === "globalparameters") trig = "Lorsque vous " + (l0._sm && l0._sm.neg ? "diminuez " : "augmentez ") + gpNom(s0);
    // Audit des textes 13 (20 décembre) : carte seule = achat (phase de recherche) ; ×2 / ×3 = « si vous achetez 2 cartes » ;
    // signe moins = défausse (« … supplémentaire ») ; fond rouge ignoré ; carte bleue / verte = « active (bleue) » / « automatisée (verte) ».
    else if (s0 === "card") {
      var nc = nOf(l0);
      if (l0._sm && (l0._sm.sub || l0._sm.cost)) { DECLENCHEUR = true; trig = "Lorsque vous jouez une carte" + cardSub(l0, 1); DECLENCHEUR = false; }
      else if (l0._sm && l0._sm.neg) { trig = "Lorsque vous défaussez une carte"; carteSupp = true; }
      else trig = nc > 1 ? "Pendant votre phase de recherche, si vous achetez " + nc + " cartes" : "À chaque fois que vous achetez une carte";
    }
    else if (!noWord(l0)) trig = "Lorsque vous gagnez " + qtyL(l0, nOf(l0));
    // Règle de placement de l'astérisque sur la tuile du déclencheur (« SUR UNE ZONE SANS BONUS DE PLACEMENT »).
    var tr0 = c0 === "tiles" ? astRule(l0) : null;
    if (tr0 && tr0.rule && (tr0.m || "after") === "after" && trig.toUpperCase().indexOf(tr0.rule.toUpperCase()) < 0) trig += " " + tr0.rule;
    // Deux tuiles collées (adjacence, points 61 et 64) : HydroSol « … est placée à côté d’une de vos tuiles » ;
    // seconde tuile vide en rouge (Martian Natural Mechanics) : « … par tuile adjacente ».
    var adjT = pairNb ? null : (left[1] && adjOn(left[0], left[1], true) ? left[1] : null);
    if (pairNb) {
      var sn = src(pairNb), own = pairNb._sm && pairNb._sm.own;
      trig += " adjacente à " + (sn === "empty" && own ? "une de vos tuiles" : (sn === "empty" || sn === "any_tile") ? (pairNb.obg ? "une tuile d’un ADVERSAIRE" : "une tuile") : shortTile(pairNb));
    }
    if (adjT) {
      var sa = src(adjT);
      if ((sa === "empty" || sa === "any_tile") && adjT.obg) perAdj = " par tuile adjacente";
      else trig += " à côté d’" + ((sa === "empty" || sa === "any_tile") ? "une de vos tuiles" : tileNoun(adjT, 1).replace(/^une /, "une "));
    }
  }
  var res, first = realR[0];
  if (egal) { res = low(egal); trig = trig.replace(/, y compris (celui-ci|ces [a-z0-9]+-là)/, ""); }
  // Point 498 : décote. Tournure officielle (Bureau sur Terre, Catapulte terrestre) : « Le coût des cartes Terre que vous jouez est réduit de 3 M€ ».
  else if (only && isMcL(only) && only._sm && only._sm.neg && !perR.length && (tg.length ? tg.length === left.length && !tg.some(function (l) { return l.obg || astRule(l); }) : !left.length)) {
    return "Effet : " + (ntBar ? "Si vous n’avez pas augmenté votre NT, le" : "Le") + " coût des cartes " + (tg.length ? joinFr(tg.map(function (l) { return tagCarte(src(l), true); }), "ou") + " " : "") + "que vous jouez est réduit de " + qtyL(only, nOf(only));
  }
  else if (only && isMcL(only) && only._sm && only._sm.neg) { res = "vous payez " + qtyL(only, nOf(only)) + " de moins"; trig = trig.replace(/, y compris (celui-ci|ces [a-z0-9]+-là)/, ""); if (!trig) trig = "Lorsque vous jouez une carte"; }
  else if (first && isMcL(first) && first._sm && first._sm.neg && realR.length > 1) {
    // « − 5 M€ + gains » : paiement facultatif (Neptunian Power Consultants, point 40 l).
    var rest = right.slice(right.indexOf(first) + 1);
    res = "vous POUVEZ payer " + qtyL(first, nOf(first)) + payNote(first, true) + " pour " + withPer(clauseRuns(rest, "inf"));
  }
  else res = low(withPer(clauseRuns(right, "imp")));
  if (!res) return "";
  if (perAdj) res += perAdj;
  if (carteSupp) res += realR.length === 1 && nOf(realR[0]) > 1 ? " supplémentaires" : " supplémentaire";
  if (ntBar) trig = trig ? trig + ", si vous n’avez pas augmenté votre NT" : "Si vous n’avez pas augmenté votre NT";
  return "Effet : " + (trig ? trig + ", " + res : cap(res));
}
// Audit des textes 16 (20 décembre) : tuiles collées (bouton ⬡⬡ ou règle d'astérisque) = une seule phrase :
// « Placez 2 tuiles Cité ADJACENTES L’UNE À L’AUTRE », « …, CHACUNE ADJACENTE À LA PRÉCÉDENTE » (chaîne),
// « …, CHACUNE ADJACENTE AUX 2 AUTRES » (triangle) ; une tuile spéciale se nomme (« et la tuile Capitale »).
// Le verbe est suivi d'une espace insécable : la phrase n'est jamais fusionnée avec un autre « Placez ».
function tuilesCollees(list) {
  var tiles = list.filter(function (l) { return l && l.type === "block" && cat(l) === "tiles" && !(l._sm && l._sm.neg) && tuileDuCorps(l); });
  if (tiles.length < 2) return list;
  var grp = new Map(); tiles.forEach(function (t) { grp.set(t, [t]); });
  function lier(a, b) { var ga = grp.get(a), gb = grp.get(b); if (ga === gb) return; gb.forEach(function (t) { ga.push(t); grp.set(t, ga); }); }
  tiles.forEach(function (t) {
    if (!(t._sm && t._sm.adj === true)) return;
    if (isTriTile(t)) {
      tiles.forEach(function (b) { if (b !== t && Math.abs(b.x - (t.x + t.width / 2)) < 14 && b.y < t.y) { lier(b, t); tiles.forEach(function (a) { if (a !== b && a !== t && Math.abs(a.x + a.width - b.x) < 14 && Math.abs(a.y - b.y) < 14) lier(a, t); }); } });
      return;
    }
    var g = null; tiles.forEach(function (a) { if (a !== t && Math.abs(a.x + a.width - t.x) < 14 && Math.abs(a.y + a.height / 2 - (t.y + t.height / 2)) < 30) g = a; });
    if (g) lier(g, t);
  });
  var vus = [], out = [];
  list.forEach(function (l) {
    var g = grp.get(l);
    if (!g || g.length < 2) { out.push(l); return; }
    if (vus.indexOf(g) >= 0) return; vus.push(g);
    var m = g.slice().sort(function (a, b) { return (isTriTile(a) ? 1 : 0) - (isTriTile(b) ? 1 : 0) || a.x - b.x; });
    var parts = [], n = m.reduce(function (s0, t) { return s0 + nOf(t); }, 0);
    m.forEach(function (t) {
      var last = parts[parts.length - 1];
      if (last && src(last.l) === src(t) && !tuileUnique(src(t)) && !!last.l.obg === !!t.obg) { last.n += nOf(t); return; }
      parts.push({ l: t, n: nOf(t) });
    });
    var noms = joinFr(parts.map(function (p0) { var u = tuileUnique(src(p0.l)); return u ? "la tuile " + u : tileNoun(p0.l, p0.n); }));
    var fin = n === 2 ? " ADJACENTES L’UNE À L’AUTRE" : m.some(isTriTile) ? ", CHACUNE ADJACENTE AUX 2 AUTRES" : ", CHACUNE ADJACENTE À LA PRÉCÉDENTE";
    out.push({ type: "tilegroup", txt: "Placez\u00a0" + noms + fin });
  });
  return out;
}
// Point 357 (remplace la règle « même rangée » du point 328) : deux effets qui se suivent sont joints par « et » dans deux cas seulement : ce sont deux
// changements de PRODUCTION (même de sens contraire : « Diminuez votre production d’énergie de 1 et augmentez votre production de M€ de 2 »), ou le
// verbe est le MÊME (il n'est pas répété : « Augmentez la température de 1 et l’oxygène de 1 »). Sinon, un point. Une phrase déjà composée
// (« … pour … », « … OU … », « pour chaque … », virgule, parenthèse, deux verbes) reste seule. \u0003 = marque « phrase libre » posée par dire().
function relier(list, ok) {
  var out = [];
  function verbe(c) { return c.split(" ")[0]; }
  function prod(c) { return /^(?:Augmentez|Diminuez) .*\bproductions?\b/.test(c); }
  list.forEach(function (c) {
    var libre = c.indexOf("\u0003") >= 0; c = c.replace(/\u0003/g, "");
    var seul = !ok || libre || /[\u0001\u0002.,:(]| pour | puis | ou |^Échangez| et (?:augmentez|perdez|gagnez) /i.test(c), p = out[out.length - 1], av = p && p.l[p.l.length - 1];
    if (!seul && p && !p.seul && (verbe(c) === verbe(av) || (prod(c) && prod(av)))) p.l.push(c);
    else out.push({ l: [c], seul: seul });
  });
  return out.map(function (o) {
    var virgule = o.l.length > 1 && o.l.some(function (c) { return / et /.test(c); });
    return o.l.reduce(function (t, c, i) {
      if (!i) return c;
      var v = verbe(c), av = o.l[i - 1];
      c = v === verbe(av) && !/ et /.test(av) ? c.slice(v.length + 1) : low(c);
      return t + (i < o.l.length - 1 ? ", " : virgule ? ", et " : " et ") + c;
    }, "");
  });
}
function bodyClauses(rows, skip0) {
  var bt = bodyTop(), list = ids().map(L).filter(function (l) {
    if (skip0 && skip0.indexOf(l) >= 0) return false;
    if (!l || (l.type !== "production" && !canSmart(l) && !isOrL(l) && !isMiscAct(l)) || (l._sm && l._sm.g) || l._inReq || l._inVP || inTopRow(l, rows)) return false;
    if (l.type === "production" && l._inReq) return false;
    var r = rectOf(l); if (!r) return false;
    return enBas(l, r, bt);
  }).sort(function (a, b) {
    // Même rangée = centres à la même hauteur (un « OU » est moins haut que les icônes, point 54).
    var ca = a.y + (Number(a.height) || 0) / 2, cb = b.y + (Number(b.height) || 0) / 2;
    return Math.abs(ca - cb) > 40 ? ca - cb : a.x - b.x;
  });
  // « ressource / badge » (ou tuile) hors boîte de production : « … pour chaque badge Science en votre possession » (session 2, point 11).
  var perAfter = [], skip = [];
  ids().map(L).forEach(function (b) {
    if (!b || cat(b) !== "misc" || src(b) !== "bar" || boxOf(b) || b._inReq || inTopRow(b, rows)) return;
    var br = rectOf(b); if (!(E._corps && E._corps[idOf(b)]) && (br.y < 200 || br.y + br.h / 2 < bt - 30)) return;
    // Cases du « / » (session 3, point 87) : avant = ce qu'on gagne (icônes identiques collées ou déposées), après = « par quoi ».
    var zb = linkZone(b, bodyCandidates(rows)), per = zb.R, left = zb.L;
    if (!per.length || !left.length) return;
    perAfter.push({ last: left[left.length - 1], group: left, phrase: perPhrase(per) });
    skip = skip.concat(per);
  });
  list = list.filter(function (l) { return skip.indexOf(l) < 0; });
  list = tuilesCollees(list);   // audit des textes 16
  // Session 4, point 125 : « carte ⇄ carte » = échange d'une carte avec un autre joueur, qui choisit la carte qu'il donne.
  for (var si = 1; si < list.length - 1; si++) {
    if (isSwap(list[si]) && isCardL(list[si - 1]) && isCardL(list[si + 1])) list.splice(si - 1, 3, { type: "swapcards", n: nOf(list[si - 1]) });
  }
  // Clauses dans l'ordre, avec les « OU » (point 27) et les paires « − … + … » (point 22) :
  // « − forêt + cité » -> « Retirez 1 de vos tuiles Forêt. Placez-y une tuile Cité » (Kaguya Tech) ;
  // « − microbe ✱ + 5 plantes » -> « Dépensez 1 microbe de N'IMPORTE QUELLE carte en votre possession pour gagner 5 plantes » (Soil Enrichment).
  var ents = mergeSame(list), runs = [[]];
  // La phrase « pour chaque … » va sur l'entrée qui regroupe la dernière icône avant le « / » (les icônes identiques sont fusionnées).
  function withPer(e, c) { perAfter.forEach(function (pa) { if (!pa.used && (pa.last === e.l || (pa.group.indexOf(e.l) >= 0 && sameKey(e.l) === sameKey(pa.last)))) { pa.used = true; c = { imp: c.imp + pa.phrase, inf: c.inf + pa.phrase }; } }); return c; }
  function isPlus(l) { return l && ((l._sm && l._sm.pos) || (l.type === "production" && l._sign === "+")); }
  // Une phrase « libre » (tuiles collées, échange de cartes, fond jaune) porte une marque invisible, retirée par relier : elle reste seule.
  function dire(l, txt) {
    var libre = l.type === "tilegroup" || l.type === "swapcards" || (typeof fondJaunePhrase === "function" && l.type === "block" && fondJaunePhrase(l, motRes));
    runs[runs.length - 1].push(txt + (libre ? "\u0003" : ""));
  }
  for (var k = 0; k < ents.length; k++) {
    var e = ents[k], l = e.l;
    if (isOrL(l)) { if (runs[runs.length - 1].length) runs.push([]); continue; }
    if (l.type === "tilegroup") { dire(l, l.txt); continue; }
    if (l.type === "swapcards") {
      var sc = l.n > 1 ? l.n + " cartes" : "une carte";
      dire(l, "Échangez " + sc + " de votre main contre " + sc + " de la main d’un autre joueur, qui choisit " + (l.n > 1 ? "les cartes qu’il vous donne" : "la carte qu’il vous donne"));
      continue;
    }
    var nx = ents[k + 1];
    if (isSteal(l)) { if (nx && nx.l.type === "block" && !isOrL(nx.l)) { dire(l, withPer(nx, stealClause(nx.l, nx.n)).imp); k++; } continue; }
    // Session 4, point 124 : « + carte − carte » = « Piochez une carte, puis défaussez une carte de votre main ».
    if (isCardL(l) && isPlus(l) && !l.obg && nx && isCardL(nx.l) && nx.l._sm && nx.l._sm.neg && !nx.l.obg) {
      var cp = clauseFor(l, e.n);
      if (cp) { dire(l, cp.imp + ", puis défaussez " + (nx.n > 1 ? nx.n + " cartes" : "une carte") + " de votre main"); k++; continue; }
    }
    if (l._sm && l._sm.neg && !l.obg && nx && isPlus(nx.l)) {
      var cn = clauseFor(nx.l, nx.n);
      if (cat(l) === "tiles" && cat(nx.l) === "tiles" && cn) {
        dire(l, src(l) === "ocean" ? oceanRetireForce(e.n).imp : "Retirez " + e.n + " de vos " + tilePlural(l));
        dire(l, src(l) === "ocean" ? cn.imp : cn.imp.replace(/^Placez /, "Placez-y "));
        k++; continue;
      }
      // « − carte + carte » (point 124) : « Défaussez une carte pour piocher une carte ».
      if (cn && isCardL(l)) { dire(l, "Défaussez " + (e.n > 1 ? e.n + " cartes" : "une carte") + " pour " + withPer(nx, cn).inf); k++; continue; }
      // Audit des textes 11 : « Diminuez votre NT de 1 pour gagner 1 acier ».
      if (cn && src(l) === "TR" && cat(l) === "resources") { dire(l, "Diminuez votre NT de " + e.n + " pour " + withPer(nx, cn).inf); k++; continue; }
      if (cn) {
        var s0 = src(l), cost = qtyL(l, e.n) + payNote(l);
        if (CARD_RES[s0]) { var r0 = astRule(l); cost += r0 && /N’IMPORTE QUELLE CARTE$/.test(r0.rule) ? " de N’IMPORTE QUELLE carte en votre possession" : r0 && r0.m === "where" ? " de " + E.tournures(r0.rule) : " de cette carte"; }
        dire(l, "Dépensez " + cost + " pour " + withPer(nx, cn).inf);
        k++; continue;
      }
    }
    // Session 5, point 184 : le texte suit le sens de lecture. « + 8 énergies − 4 chaleurs » (gain d'abord) :
    // « Gagnez 8 énergies et perdez 4 chaleurs » ; dans l'autre sens, « Dépensez 4 chaleurs pour gagner 8 énergies » (plus haut).
    if (isPlus(l) && !l.obg && !isCardL(l) && cat(l) !== "tiles" && nx && nx.l._sm && nx.l._sm.neg && !nx.l.obg && !isCardL(nx.l) && cat(nx.l) !== "tiles" && !isPlus(nx.l)) {
      var cg = clauseFor(l, e.n), cl = clauseFor(nx.l, nx.n);
      if (cg && cl) { dire(l, withPer(e, cg).imp + " et " + low(withPer(nx, cl).imp)); k++; continue; }
    }
    var c = clauseFor(l, e.n); if (!c) continue;
    dire(l, withPer(e, c).imp);
  }
  var out = [], lvB = "";
  runs.forEach(function (r, i) {
    if (!r.length) return;
    var m = relier(verbMerge(psFirst(r)), runs.length === 1);
    if (i && out.length) { out[out.length - 1] = orJoin(out[out.length - 1], lvB, m[0]); out = out.concat(m.slice(1)); }
    else out = out.concat(m);
    lvB = lastVerbOf(m);
  });
  return out;
}
// Point 304 (18 décembre, variante 3 validée) : limite « MAX N » sur l'élément compté = une phrase à part, juste après
// la phrase qui compte : « Gagnez 2 M€ pour chaque badge Science que vous possédez. Maximum 5 badges comptés. »
// (remplace « …, jusqu’à N fois » du point 298). Pluriel accordé (« Maximum 1 badge compté »).
// perPhrase laisse une marque invisible (MAXM N|mot MAXM) ; finMax la retire et place la phrase en fin de phrase.
var MAXM = "\u0001";
function maxNom(per, mx) {
  var t0 = per[0], c = cat(t0), s0 = src(t0), pl = mx > 1;
  if (c === "tags") return pl ? "badges comptés" : "badge compté";
  if (c === "tiles") return pl ? "tuiles comptées" : "tuile comptée";
  if (c === "globalparameters") return pl ? "paliers comptés" : "palier compté";
  if (s0 === "card") return pl ? "cartes comptées" : "carte comptée";
  if (s0 === "TR") return pl ? "niveaux de NT comptés" : "niveau de NT compté";
  if (s0 === "generation") return pl ? "générations comptées" : "génération comptée";
  if (typeof boxOf === "function" && boxOf(t0)) return pl ? "points de production comptés" : "point de production compté";
  return pl ? "ressources comptées" : "ressource comptée";
}
function perPhrase(per) {
  var mx = 0; per.forEach(function (l) { mx = Math.max(mx, maxOf(l)); });
  var t = perPhrase0(per);
  if (!mx || !t) return t;
  return t.replace(/ en votre possession\b/, " que vous possédez") + MAXM + mx + "|" + maxNom(per, mx) + MAXM;
}
// Place « Maximum N … comptés » après la phrase qui contient la marque (avant son point, ou à la fin du texte).
function finMax(t) {
  t = String(t == null ? "" : t);
  // Audit des textes 5.5 : projet standard suivi d'une ressource = « …, sauf Vente de brevets, et gagnez 1 acier » ;
  // seul : « … (vous pouvez dépenser de l’acier ou du titane pour le faire) ».
  t = t.replace(/\u0002(?:\.| et) ([Gg])agne(z|r) /g, ", et gagne$2 ").replace(/\u0002/g, " (vous pouvez dépenser de l’acier ou du titane pour le faire)");
  var re = /\u0001(\d+)\|([^\u0001]*)\u0001/, m, n = 0;
  while ((m = re.exec(t)) && n++ < 20) {
    var avant = t.slice(0, m.index), apres = t.slice(m.index + m[0].length), ph = "Maximum " + m[1] + " " + m[2];
    var fin = apres.search(/\.(\s|\)|$)/);
    if (fin < 0) apres = apres + ". " + ph;
    else apres = apres.slice(0, fin) + ". " + ph + apres.slice(fin);
    t = avant + apres;
  }
  return t;
}
// Libellé court (équilibrage) : la marque devient « (maximum N) ».
function sansMax(t) { return String(t == null ? "" : t).replace(/\u0002/g, "").replace(/\u0001(\d+)\|[^\u0001]*\u0001/g, " (maximum $1)"); }
E.finMax = finMax;
function perPhrase0(per) {
  var tg = per.filter(function (l) { return cat(l) === "tags"; });
  if (tg.length) return tagPerPhrase(tg);
  if (src(per[0]) === "diverse") return " pour chaque type de ressource différente que vous possédez";
  if (src(per[0]) === "generation") return genPer(per);
  // Audit F18 : plusieurs éléments différents après le « / » (carte ET animal) : une tournure pour chacun, sans en oublier.
  var srcs = []; per.forEach(function (l) { if (srcs.indexOf(src(l)) < 0) srcs.push(src(l)); });
  if (srcs.length > 1) return " " + joinFr(srcs.map(function (s1) { return perPhrase0(per.filter(function (l) { return src(l) === s1; })).trim(); }));
  var t0 = per[0], k = nOf(t0), s0 = src(t0), red = per.some(function (l) { return l.obg; });
  // Session 6, point 211 : après le « / », une carte, une NT ou une autre ressource.
  if (cat(t0) !== "tiles") {
    if (per.length > 1 && per.every(function (t3) { return src(t3) === s0; })) k = per.reduce(function (a3, t3) { return a3 + nOf(t3); }, 0);
    // Audit des textes 17 (20 décembre) : gains et production = « pour chaque groupe de N … » (officiel).
    if (s0 === "card") return k > 1 ? " pour chaque groupe de " + k + " cartes dans votre main" : " pour chaque carte dans votre main";
    if (s0 === "TR") return k > 1 ? " pour chaque groupe de " + k + " niveaux de NT que vous avez" : " pour chaque niveau de NT que vous avez";
    if (s0 === "opponent_pawn") return k > 1 ? " pour chaque groupe de " + k + " adversaires" : " pour chaque adversaire";   // point 656
    var nm = motRes(s0, cat(t0));
    // Audit des textes 2 : piste globale = « pour chaque cran d’oxygène atteint ».
    if (cat(t0) === "globalparameters") return k > 1 ? " pour chaque groupe de " + k + " " + nm[1] + " atteints" : " pour chaque " + nm[0] + " atteint";
    // Audit des textes 1 : ressources = « que vous possédez » (tournure officielle : « pour chaque flotteur que vous possédez »).
    var poss = (cat(t0) === "resources" || s0 === "megacredit") && !MOTS_EN_PLUS[s0] ? "que vous possédez" : "que vous avez";
    return k > 1 ? " pour chaque groupe de " + k + " " + nm[1] + " " + poss : " pour chaque " + nm[0] + " " + poss;
  }
  // Tuiles identiques posées à la suite après le « / » (session 4, point 115) : un groupe (« par groupe de 3 tuiles Océan »).
  if (per.length > 1 && per.every(function (t3) { return src(t3) === s0; })) k = per.reduce(function (a3, t3) { return a3 + nOf(t3); }, 0);
  // Les Océans n'appartiennent à personne : ils se comptent toujours « en jeu ».
  if (s0 === "ocean") return k > 1 ? " pour chaque groupe de " + k + " tuiles Océan en jeu" : " pour chaque tuile Océan en jeu";
  // « / tuile vide » : Hermetic Order of Mars ; « / tuile ? » : chacune de vos tuiles (points 61 et 64).
  // Point 293 : une tuile sans cadre rouge = « que vous possédez » ; « en jeu » seulement avec le cadre rouge (autre joueur).
  if (s0 === "empty" && t0._sm && t0._sm.own) return k > 1 ? " pour chaque groupe de " + k + " tuiles que vous possédez" : " pour chaque tuile que vous possédez";
  if (s0 === "empty") return red ? " pour chaque ZONE VIDE ADJACENTE À UNE TUILE" : " pour chaque ZONE VIDE ADJACENTE À VOS TUILES";
  if (s0 === "any_tile") return k > 1 ? " pour chaque groupe de " + k + " tuiles " + (red ? "en jeu" : "que vous possédez") : " pour chaque tuile " + (red ? "en jeu" : "que vous possédez");
  var one = tileWord(s0, 1);
  var many = tilePlural(t0);
  // Point 293 (remplace le point 211) : « que vous possédez » sans cadre rouge, « en jeu » avec le cadre rouge (autre joueur).
  var owner = red ? "en jeu" : "que vous possédez";
  return k > 1 ? " pour chaque groupe de " + k + " " + many + " " + owner : (one === "colonie" ? " pour chaque colonie " : " pour chaque " + one + " ") + owner;
}
// Session 6, point 213 : deux productions « par … » de la même ressource et du même propriétaire se disent en une phrase :
// « Augmentez votre production de M€ de 1 pour chaque badge Espace et de 1 pour chaque badge Microbe en votre possession. »
var PER_RX = /^(Augmentez|Diminuez) (votre production .+?) de (\d+|X) ((?:pour chaque|par groupe de) .+?) (en votre possession|en jeu|que vous avez|que vous possédez|dans votre main)$/;
function mergePerSentences(text) {
  var ss = text.replace(/\.$/, "").split(/\. (?=[A-ZÉÈÀ(«])/), out = [];
  ss.forEach(function (s0) {
    var m = PER_RX.exec(s0), prev = out.length ? out[out.length - 1] : null;
    if (m && prev && prev.m && prev.m[1] === m[1] && prev.m[2] === m[2] && prev.m[5] === m[5]) {
      prev.extra.push("de " + m[3] + " " + m[4]);
      prev.txt = prev.m[1] + " " + prev.m[2] + " " + prev.extra.join(" et ") + " " + prev.m[5];
      return;
    }
    out.push({ txt: s0, m: m, extra: m ? ["de " + m[3] + " " + m[4]] : [] });
  });
  return out.map(function (o) { return o.txt; }).join(". ") + ".";
}
// Point 117 (habillage 7) : PV à FOND ROUGE (PV négatifs « à donner »). Événement : phrase de la pile Événements, à la fin.
// Carte verte ou bleue (uniquement) : phrase EN GRAS et EN PREMIER (avant tout effet), pour qu'on ne croie pas que les effets
// sont pour soi. Pas de menu dans l'éditeur. Le gras est appliqué au dessin (js/ergo/texte-sur-carte.js, E.grasAuto).
var PV_ROUGE_EVENEMENT = "Placez cette carte face cachée dans la pile Événements de n’importe quel joueur";
var PV_ROUGE_DONNER = "Payez son coût, puis jouez cette carte devant n’importe quel joueur, qui en reçoit tous les effets";
E.PV_ROUGE_DONNER = PV_ROUGE_DONNER;
function pvRougeGenre() {
  if (!vertical() || !vpLayer() || !vpCircleLayers().some(function (l) { return l.obg; })) return "";
  var t = String(E.templateName() || "");
  return /^red/.test(t) ? "evenement" : /^(green|blue)/.test(t) ? "donner" : "";
}
E.pvRougeGenre = pvRougeGenre;
var PAPILLON_RULE = "Vous pouvez déplacer individuellement chaque marqueur Danger au palier supérieur ou inférieur";
E.generateDescription = function () {
  var rows = topRows(), parts = reqSentence() || [];
  // Lot B, point 60 : corporation : « Vous commencez avec 42 M€ et une production d’énergie de 1 », puis le reste.
  if (!vertical() && hzFam() === "corporation") {
    var sp = hzStartPhrase(hzItemsOf("body"));
    if (sp.have.length) parts.push("Vous commencez avec " + joinEt(sp.have));
    parts = parts.concat(bodyClauses(rows, sp.used));
  } else parts = parts.concat(bodyClauses(rows));
  // Point 197 : tuile spéciale avec Fond jaune : « Elle offre un bonus d’adjacence de … », juste après « Placez … » (sans doublon).
  if (typeof fondJaunePhrase === "function") {
    var adjs = [];
    ids().map(L).forEach(function (l) { if (l && !l._inReq && !l._inVP) { var ph = fondJaunePhrase(l, motRes); if (ph && adjs.indexOf(ph) < 0) adjs.push(ph); } });
    if (adjs.length) {
      var at = -1; parts.forEach(function (p0, k) { if (at < 0 && /[Pp]lacez/.test(p0)) at = k; });
      if (at < 0) parts = parts.concat(adjs); else parts = parts.slice(0, at + 1).concat(adjs, parts.slice(at + 1));
    }
  }
  // Point 200 : Effet papillon posé sur la carte : sa règle s'écrit toute seule.
  if (ids().some(function (id) { var l = L(id); return l && l.type === "block" && cat(l) === "misc" && src(l) === "effet_papillon"; })) parts.push(PAPILLON_RULE);
  var vs = vpSentence(); if (vs) parts.push(vs);
  var pvr = pvRougeGenre();   // point 117 (habillage 7)
  if (pvr === "evenement") parts.push(PV_ROUGE_EVENEMENT);
  else if (pvr === "donner") parts.unshift(PV_ROUGE_DONNER);
  // Point 114 : une piste globale qui recule (signe moins sur l'oxygène, la température ou Vénus) : règle fan rappelée.
  if (ids().some(function (id) { var l = L(id); return l && cat(l) === "globalparameters" && l._sm && l._sm.neg && !l._inReq && !l._inVP; })) parts.push(GP_BACK_RULE);
  return parts.length ? mergePerSentences(finMax(parts.join(". ") + ".")) : "";
};
