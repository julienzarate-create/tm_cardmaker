"use strict";
// ============================================================
// Points 206 et 207 (habillage 17, 21 décembre) : PASSAGE AUTOMATIQUE DES TEXTES DE 27 À 28 PX
// La taille par défaut de la description, des textes d'action / d'effet et du texte d'ambiance passe de 27 à 28 (points
// 205 et 207). Une carte ouverte (carte en cours après F5, carte de « Mes cartes » ou d'une série, fichier RAW, modèle)
// qui n'a pas encore été vue par cette version est convertie UNE fois :
//  - chaque description / texte d'action / d'effet / texte d'ambiance dont la taille vaut EXACTEMENT 27 passe à 28
//    (une autre taille, réglée à la main ou réduite faute de place, ne bouge pas) ;
//  - la mise en page de ces textes est refaite (comme « Harmoniser », sans bouger les icônes) ;
//  - la tête de la carte (calque de fond) reçoit le repère facultatif _t28 = 1 : la conversion ne se refait jamais, même
//    si l'utilisateur remet ensuite un texte à 27 à la main.
// Règle « RAW ouvrables à vie » : aucune clé renommée ni supprimée, FORMAT_RAW inchangé ; _t28 est un champ en plus,
// facultatif (absent = carte d'avant ce changement). Voir js/LISEZMOI.md.
// Le bilan (cartes converties, cartes à vérifier) est donné par js/conversion-28.js (TMConv28), en UN message.
// ============================================================
var T28_ROLES = { description: 1, effect: 1, effect2: 1, flavor: 1 };
// Texte qui déborde ou qui touche une icône (après la nouvelle mise en page) : la carte est « à vérifier ».
function t28Probleme(id) {
  var l = L(id); if (!l || !String(l.data || "").trim()) return false;
  if (l._overflow) return true;
  var g = guessRole(l), tb = E.textBounds(l);
  if (!tb || !isFinite(tb.x)) return false;
  var base = aLayers.dragdropdiv0, W = base ? Number(base.width) || 826 : 826, H = base ? Number(base.height) || 1126 : 1126;
  if (tb.x < 0 || tb.y < 0 || tb.x + tb.w > W || tb.y + tb.h > H) return true;
  if (g === "description" && vertical()) return descOverlaps();
  // Action / effet / ambiance : le cadre du texte ne doit chevaucher aucune icône (badges, cadre et icônes d'extension exclus).
  return ids().some(function (oid) {
    if (oid === id) return false;
    var o = L(oid); if (!o || o.type === "text" || o.type === "base" || o.type === "line" || isImage(o) || isGradient(o)) return false;
    var c = cat(o);
    if (c === "templates" || c === "icons_extensions" || c === "tags" || (g === "flavor" && c === "VPs")) return false;
    return inter(tb, rectOf(o), 0);
  });
}
// Appelé par loadFrom (js/editeur/blocs-et-projets.js) une fois la carte chargée.
// Renvoie null (rien à faire) ou { n: nombre de textes passés à 28, verifier: true/false }.
E.texte28 = function () {
  var base = aLayers.dragdropdiv0; if (!base) return null;
  if (base._t28) return null;
  base._t28 = 1;
  var faits = [];
  ids().forEach(function (id) {
    var l = L(id); if (!l || l.type !== "text") return;
    var g = guessRole(l); if (!T28_ROLES[g]) return;
    var ch = false;
    if (Number(l.height) === 27) { l.height = 28; ch = true; }
    if (g === "flavor" && Number(l._hzH0) === 27) { l._hzH0 = 28; ch = true; }
    if (ch) faits.push(id);
  });
  if (!faits.length) return null;
  // Nouvelle mise en page des textes seulement (les icônes restent où elles sont).
  var q = E.quiet, sh = E._silentHarmo, bf0 = base._bodyF;
  E._silentHarmo = true;
  try {
    if (!magnetOff()) {
      if (!vertical()) { if (hzFam()) hzLayoutAll(); }
      else {
        var r = roles(), eff = faits.some(function (id) { var g = guessRole(L(id)); return g === "effect" || g === "effect2"; });
        if (eff && typeof BLUE_TOP !== "undefined" && BLUE_TOP[E.templateName()]) E.layoutTopRows();
        var d = r.description ? L(r.description) : null;
        if (d && faits.indexOf(r.description) >= 0) {
          if (d._frame && typeof fitFrame === "function") fitFrame(d, r.description); else E.autoDescription(r.description, true);
        }
        if (r.flavor && faits.indexOf(r.flavor) >= 0) E.layoutFlavor();
      }
    }
  } catch (e) { console.warn("[TM] passage à 28 px", e); }
  finally { E.quiet = q; E._silentHarmo = sh; }
  if (bf0 === undefined && base._bodyF === 1) delete base._bodyF;   // valeur par défaut : rien de plus dans le RAW
  var verifier = faits.some(function (id) { try { return t28Probleme(id); } catch (e) { return false; } });
  return { n: faits.length, verifier: verifier };
};
