// Points 166 à 168 (15 décembre) : refonte du CONTENU des deux avis (« Avis Claude » et « Avis ChatGPT »), même plan :
//   1 ⚖️ Équilibrage (par rapport au barème du site, déjà affiché) ;
//   2 🏆 Jouer cette carte (quand, combinaisons, forces, faiblesses) ;
//   3 🎨 Composition (originalité, intérêt, plus-value, idées pour l'améliorer) ;
//   4 🧩 Cohérence PRÉCISE (titre / effets / prérequis / icônes / illustration / texte d'ambiance), suivie de la section
//     🔣 Iconographie qui existait déjà (js/icone-proposee.js) ;
//   5 dans CHAQUE section, toujours une solution proposée (« Je mettrais… »).
// Point 167 : format très synthétique, lu en quelques secondes : pas de phrases, verdict ✔ / ✘ par section, 3 puces
// d'une ligne au plus, la solution, puis « Détails » replié. L'image de la carte est envoyée aux deux avis (l'illustration
// est jugée), ce qui coûte un peu plus cher : c'est écrit dans la fenêtre.
// Point 492 (25 décembre 2026) : avis plus COURT, donc moins cher. « Composition » n'est plus demandée d'office (bouton :
// js/avis-demande.js) ; « Détails » seulement pour l'Équilibrage ; les contrôles de cohérence ne disent que ce qui cloche. Un avis
// d'avant ce point s'affiche comme avant, avec ses quatre sections et tous ses « Détails ».
// Fichier fermé : n'expose que TMSynthese. Les anciens avis (gardés dans l'historique) s'affichent encore avec l'ancienne
// présentation : les deux fichiers d'avis ne passent ici que si l'avis contient « synthese ».
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var SECTIONS = [
    ['equilibrage', '⚖️', 'Équilibrage'],
    ['jouer', '🏆', 'Jouer cette carte'],
    ['composition', '🎨', 'Composition'],
    ['coherence', '🧩', 'Cohérence']
  ];
  var ELEMENTS = ['titre', 'effets', 'prerequis', 'icones', 'illustration', 'ambiance'];
  var ELEM_FR = { titre: 'Titre', effets: 'Effets', prerequis: 'Prérequis', icones: 'Icônes', illustration: 'Illustration', ambiance: 'Texte d’ambiance' };
  var STATUTS = ['oui', 'non', 'absent'];
  var STYLES = ['atypique', 'originale', 'classique', 'banale'];
  var STYLE_FR = { atypique: ['Atypique', 'good'], originale: ['Originale', 'good'], classique: ['Classique', 'mid'], banale: ['Banale', 'low'] };

  // Point 166 (habillage 10) : changements que le site sait faire d'un clic (bouton « Appliquer » à côté de la solution).
  var QUOI = ['titre', 'cout', 'ambiance'];
  var QUOI_FR = { titre: 'titre', cout: 'coût', ambiance: 'texte d’ambiance' };
  function sec(extra, details) {
    var s = { type: 'string' };
    var app = { type: 'array', items: { type: 'object', additionalProperties: false, required: ['quoi', 'valeur'], properties: { quoi: { type: 'string', enum: QUOI }, valeur: s } } };
    var p = { ok: { type: 'boolean' }, puces: { type: 'array', items: s }, solution: s, appliquer: app }, req = ['ok', 'puces', 'solution', 'appliquer'];
    if (details) { p.details = s; req.push('details'); }
    if (extra) Object.keys(extra).forEach(function (k) { p[k] = extra[k]; req.push(k); });
    return { type: 'object', additionalProperties: false, required: req, properties: p };
  }
  function s1() { return { type: 'string' }; }
  function schema() {
    var ctl = { type: 'array', items: { type: 'object', additionalProperties: false, required: ['element', 'statut', 'note'],
      properties: { element: { type: 'string', enum: ELEMENTS }, statut: { type: 'string', enum: ['non'] }, note: { type: 'string' } } } };
    return { type: 'object', additionalProperties: false, required: ['style', 'verdict', 'resume', 'cartes', 'proches', 'equilibrage', 'jouer', 'coherence'],
      properties: { style: { type: 'string', enum: STYLES }, verdict: { type: 'string' },
        resume: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['changement', 'quoi', 'valeur', 'pourquoi'],
          properties: { changement: { type: 'string' }, quoi: { type: 'string', enum: QUOI.concat(['autre']) }, valeur: { type: 'string' }, pourquoi: { type: 'string' } } } },
        cartes: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['cite', 'anglais'], properties: { cite: { type: 'string' }, anglais: { type: 'string' } } } },
        proches: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['numero', 'effet', 'differences', 'bilan'], properties: { numero: { type: 'integer' }, effet: s1(), differences: { type: 'array', items: s1() }, bilan: s1() } } },
        equilibrage: sec(null, true), jouer: sec(), coherence: sec({ controles: ctl }) } };
  }
  // Consignes d'une section, communes à l'avis et à la Composition demandée à part.
  var REGLE_PUCES = '"ok" = true (✔ rien d’important à corriger) ou false (✘ un vrai problème) ; "puces" = 1 à 3 puces d’une ligne, les plus importantes d’abord (jamais plus de 3) ;',
    REGLE_SOLUTION = '"solution" = TOUJOURS une solution concrète en une ligne qui commence par « Je mettrais » (ou « Je garderais tel quel, sauf… » si tout va bien) : quoi changer exactement (coût, icône, badge, prérequis, titre, texte, illustration) ;',
    REGLE_APPLIQUER = '"appliquer" = 0 à 2 changements de ta solution que le site fait d’un clic : quoi = "titre" (valeur = le titre proposé seul, sans guillemets ni article au début, sauf référence ou expression figée), "cout" (valeur = le nouveau coût en M€, un nombre entier) ou "ambiance" (valeur = le texte d’ambiance complet proposé, sans guillemets). Liste vide si la solution n’est aucun de ces changements (ex. « reformuler l’effet »).';
  function consigneComposition() {
    return ['Le créateur veut lire TRÈS VITE, en français : jamais de phrases, des puces télégraphiques de 3 à 12 mots.',
      '"composition" : originalité (déjà vu ? quelle carte officielle lui ressemble), intérêt à jouer (choix, tension), plus-value pour le jeu, idées pour l’améliorer (à ajouter, à enlever).', REGLE_PUCES, REGLE_SOLUTION, REGLE_APPLIQUER].join('\n');
  }
  function consigne() {
    return [
      'FORMAT DE L’AVIS ("synthese") : le créateur veut lire TRÈS VITE. Jamais de phrases : des puces télégraphiques de 3 à 12 mots.',
      '"synthese.verdict" : ton verdict d’ensemble en UNE ligne (12 mots au plus). "synthese.style" : atypique, originale, classique ou banale.',
      '"synthese.resume" : ce que le créateur lit EN PREMIER à côté de sa carte. Tableau VIDE si tu valides la carte telle quelle (c’est le cas normal d’une bonne carte : ne cherche pas la petite bête). Sinon le SEUL changement qui compte vraiment (deux au grand maximum) : "changement" = l’ordre en 4 à 10 mots avec l’ancienne valeur (ex. « mettre le coût à 6 au lieu de 9 ») ; "quoi" = titre, cout, ambiance, ou autre si le site ne peut pas le faire d’un clic ; "valeur" = la nouvelle valeur seule (vide si autre) ; "pourquoi" = une ou deux phrases simples.',
      '"synthese.cartes" : TOUTES les cartes et corporations officielles que tu nommes dans ton avis, une entrée par carte : "cite" = le nom exactement comme tu l’as écrit, "anglais" = son nom anglais officiel exact (ex. « Mangeurs de régolithe » → "Regolith Eaters"). Écris leur nom français complet, sans mélanger les langues ni abréger. Tableau vide si tu n’en nommes aucune.',
      '"synthese.proches" : ma carte comparée à TROIS des CARTES OFFICIELLES PROCHES données avec elle (celles-là seules, avec leurs données exactes ; c’est ainsi que je fixe mes coûts), dans cet ordre : la 1, la 2, puis UNE des suivantes, celle dont le coût est le plus proche du prix que tu proposes (de mon prix si tu le gardes). Pour chacune : "numero" = son numéro dans la liste ; "effet" = ce qu’elle fait, en français, 4 à 14 mots ; "differences" = 1 à 3 différences de MA carte avec elle, une par ligne, 3 à 10 mots, chacune avec ce qu’elle vaut (ex. « 1 plante de plus : +2 M€ », « prérequis plus dur : −1 M€ »), le prérequis d’abord pour la carte 1 ; "bilan" = la conclusion en une ligne : le coût qui en découle (ex. « 11 + 2 − 1 : 12 M€ ») et si ma carte fait mieux, pareil ou moins bien à ce prix. Dis-le si une carte n’est pas vraiment proche. Si le changement de "resume" est un coût, il doit être cohérent avec ces bilans. Tableau vide si aucune carte n’est donnée.',
      'PRÉREQUIS : quand la ligne « PRÉREQUIS RÉEL DE LA CARTE » est donnée, elle seule fait foi. Si un texte (description, effet, ambiance) ou l’image cite un autre prérequis, ne propose JAMAIS de remplacer ou de retirer ce prérequis : dis « le texte parle d’un prérequis que la carte n’a plus, à corriger ».',
      'Trois sections, chacune avec : ' + REGLE_PUCES, REGLE_SOLUTION, REGLE_APPLIQUER,
      '- "equilibrage" : par rapport au RÉSULTAT DU SITE donné avec la carte (barème du site, déjà affiché : ne recopie pas ses chiffres) : d’accord ou non, et ce que le barème ne voit pas (moment de la partie, combos, nombre de joueurs). Une carte officielle proche (nom français si tu le connais).',
      '  "equilibrage.details" = le développement pour qui veut creuser : 2 à 5 puces qui commencent par « - », séparées par des retours à la ligne (affiché replié).',
      '- "jouer" : quand la jouer (génération), combinaisons avec des cartes ou corporations OFFICIELLES nommées, forces, faiblesses, risques ou abus.',
      '- "coherence" : vérifie PRÉCISÉMENT que le titre, les effets, le prérequis, les icônes, l’illustration (image de la carte jointe) et le texte d’ambiance racontent la même histoire.',
      '  Exemples de défauts : un prérequis (ex. 5 % d’oxygène) qu’on ne retrouve ni dans l’image, ni dans le titre, ni dans le texte d’ambiance ; une carte « Rongeurs » sans ressource Animal ; une illustration de forêt pour un effet d’énergie ; un texte d’ambiance qui parle d’autre chose.',
      '  "coherence.controles" : une entrée SEULEMENT pour chaque élément qui ne colle pas avec le reste (titre, effets, prerequis, icones, illustration, ambiance), statut « non », note = 3 à 10 mots (ce qui cloche). Tableau vide si tout colle ; un élément que la carte n’a pas n’est pas un défaut.'
    ].join('\n');
  }
  function nettoyerSec(x, avecCtl) {
    x = x && typeof x === 'object' ? x : {};
    var o = { ok: x.ok !== false, puces: (Array.isArray(x.puces) ? x.puces : []).map(function (p) { return String(p || '').trim(); }).filter(Boolean).slice(0, 3),
      solution: String(x.solution || '').trim(), details: String(x.details || '').trim(), appliquer: nettoyerApp(x.appliquer) };
    if (avecCtl) o.controles = (Array.isArray(x.controles) ? x.controles : []).filter(function (c) { return c && ELEMENTS.indexOf(c.element) >= 0; })
      .map(function (c) { return { element: c.element, statut: STATUTS.indexOf(c.statut) >= 0 ? c.statut : 'oui', note: String(c.note || '') }; });
    return o;
  }
  function nettoyerApp(l) {
    var vu = {};
    return (Array.isArray(l) ? l : []).map(function (a) {
      if (!a || QUOI.indexOf(a.quoi) < 0) return null;
      var v = String(a.valeur == null ? '' : a.valeur).trim().replace(/^[«"“\s]+|[»"”\s]+$/g, '');
      if (a.quoi === 'cout') { if (!/\d/.test(v)) return null; var n = Math.round(Number(String(v).replace(/[^\d.,-]/g, '').replace(',', '.'))); if (!isFinite(n) || n < 0 || n > 99) return null; v = String(n); }
      else if (a.quoi === 'titre') { v = v.replace(/\.\s*$/, ''); if (!v || v.length > 60) return null; }
      else { v = v.replace(/\.\s*$/, ''); if (!v || v.length > 300) return null; }
      var k = a.quoi + '|' + v; if (vu[k]) return null; vu[k] = 1;
      return { quoi: a.quoi, valeur: v };
    }).filter(Boolean).slice(0, 2);
  }
  function nettoyer(s) {
    if (!s || typeof s !== 'object') return null;
    var o = { style: STYLES.indexOf(s.style) >= 0 ? s.style : '', verdict: String(s.verdict || ''),
      equilibrage: nettoyerSec(s.equilibrage), jouer: nettoyerSec(s.jouer), composition: s.composition ? nettoyerSec(s.composition) : null, coherence: nettoyerSec(s.coherence, true) };
    if (o.composition && s.composition.demande) o.composition.demande = true;   // point 492 : demandée à part
    // Champs facultatifs. Point 339 : « proches » = trois cartes du site (« carte » = nom anglais). « proche » = une seule, avis des points 325 à 338.
    function diffs(x, n) { return (Array.isArray(x.differences) ? x.differences : []).map(function (d) { return String(d || '').trim(); }).filter(Boolean).slice(0, n); }
    if (Array.isArray(s.proches)) o.proches = s.proches.filter(function (x) { return x && x.carte; }).slice(0, 3).map(function (x) { return { carte: String(x.carte), role: String(x.role || ''), prix: x.prix == null || !isFinite(Number(x.prix)) ? null : Number(x.prix), effet: String(x.effet || '').trim(), differences: diffs(x, 3), bilan: String(x.bilan || '').trim() }; });
    if (s.proche && typeof s.proche === 'object') o.proche = { carte: String(s.proche.carte || ''), effet: String(s.proche.effet || '').trim(), differences: diffs(s.proche, 4), prix: String(s.proche.prix || '').trim() };
    if (Array.isArray(s.cartes)) o.cartes = s.cartes.filter(function (x) { return x && (x.cite || x.anglais); }).map(function (x) { return { cite: String(x.cite || '').trim(), anglais: String(x.anglais || '').trim() }; });
    if (Array.isArray(s.resume)) o.resume = s.resume.filter(function (x) { return x && String(x.changement || '').trim(); }).slice(0, 2).map(function (x) {
      var a = nettoyerApp([{ quoi: x.quoi, valeur: x.valeur }])[0] || null;
      return { changement: String(x.changement).trim().replace(/\.\s*$/, ''), quoi: a ? a.quoi : 'autre', valeur: a ? a.valeur : '', pourquoi: String(x.pourquoi || '').trim() };
    });
    return o;
  }
  // Point 255 : les changements demandés par un avis, en une ligne chacun ([] = la carte est validée). Un ancien avis n'a pas de
  // « resume » : ses sections marquées ✘ en tiennent lieu.
  function resume(s0) {
    var s = nettoyer(s0); if (!s) return null;
    if (s.resume) return s.resume;
    return SECTIONS.map(function (d) { return s[d[0]]; }).filter(function (x) { return x && !x.ok && x.solution; }).slice(0, 2).map(function (x) {
      var a = x.appliquer[0];
      return { changement: a ? 'mettre ' + libApp(a) : x.solution.replace(/^Je mettrais\s+/i, '').replace(/\.\s*$/, ''), quoi: a ? a.quoi : 'autre', valeur: a ? a.valeur : '', pourquoi: x.puces.join(' ; ') };
    });
  }
  function detailsHtml(t, extra) {
    var lignes = String(t || '').split(/\n+/).map(function (l) { return l.replace(/^\s*[-•·]\s*/, '').trim(); }).filter(Boolean);
    if (!lignes.length && !extra) return '';
    return '<details class="sy-det"><summary>Détails</summary>' + (lignes.length ? '<ul>' + lignes.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' : '') + (extra || '') + '</details>';
  }
  var ST_FR = { oui: ['✔', 'ok'], non: ['✘', 'ko'], absent: ['—', 'na'] };
  // opt.nom (titre affiché), opt.extra[section] (HTML ajouté dans « Détails »), opt.apres (HTML après « Cohérence »),
  // opt.image (true si l'image de la carte a été envoyée).
  function html(s0, opt) {
    var s = nettoyer(s0); if (!s) return '';
    opt = opt || {};
    var h = ['<div class="sy">'];
    h.push('<div class="eq-claude-head">' + esc(opt.nom || 'Carte sans nom') + (s.style && STYLE_FR[s.style] ? ' <span class="eq-style ' + STYLE_FR[s.style][1] + '">' + STYLE_FR[s.style][0] + '</span>' : '') + '</div>');
    if (s.verdict) h.push('<p class="sy-verdict">' + esc(s.verdict) + '</p>');
    SECTIONS.filter(function (d) { return s[d[0]] && !s[d[0]].demande; }).forEach(function (d, i) {
      h.push(section(d[0], s[d[0]], d[1] + ' ' + (i + 1) + '. ' + d[2], opt, s));
      if (d[0] === 'coherence' && opt.apres) h.push(opt.apres);
    });
    if (opt.image) h.push('<p class="sy-note">📷 L’image de la carte est jointe à l’avis (l’illustration est jugée) : coût un peu plus élevé.</p>');
    h.push('</div>');
    return h.join('');
  }
  // Une section : ✔ / ✘ et son nom, les puces, la solution, « Appliquer », « Détails » replié s'il y en a.
  function section(cle, x, titre, opt, s) {
    var h = [];
    h.push('<div class="sy-sec ' + (x.ok ? 'ok' : 'ko') + '" data-sy="' + cle + '"><div class="sy-head"><span class="sy-v">' + (x.ok ? '✔' : '✘') + '</span>' + titre + '</div>');
    if (x.puces.length) h.push('<ul class="sy-puces">' + x.puces.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>');
    if (x.controles && x.controles.length) {
      h.push('<div class="sy-ctl">' + ELEMENTS.map(function (e) {
        var c = x.controles.filter(function (k) { return k.element === e; })[0]; if (!c) return '';
        return '<span class="sy-chip ' + ST_FR[c.statut][1] + '" title="' + esc(c.note) + '">' + ST_FR[c.statut][0] + ' ' + ELEM_FR[e] + (c.note && c.statut === 'non' ? ' : ' + esc(c.note) : '') + '</span>';
      }).join('') + '</div>');
    }
    if (x.solution) h.push('<div class="sy-sol">→ ' + esc(x.solution) + '</div>');
    if (opt.appliquer && x.appliquer && x.appliquer.length) h.push('<div class="sy-apps">' + x.appliquer.map(function (a) { return boutonApp(a, opt.source); }).join('') + '</div>');
    if (cle === 'equilibrage' && window.TMProches) h.push(TMProches.encadre(s, opt.proche));   // points 325 et 339
    h.push(detailsHtml(x.details, (opt.extra || {})[cle]));
    h.push('</div>');
    return h.join('');
  }

  // ---------- Point 166 (habillage 10) : boutons « Appliquer » ----------
  // Un clic modifie la carte tout de suite (visible en direct à côté de la fenêtre), Ctrl+Z annule, un petit message confirme.
  // Pas de « Tout appliquer » : chaque proposition reste un choix.
  var FAITS = {};
  function libApp(a) { return a.quoi === 'cout' ? 'coût ' + a.valeur + ' M€' : QUOI_FR[a.quoi] + ' « ' + (a.valeur.length > 70 ? a.valeur.slice(0, 68) + '…' : a.valeur) + ' »'; }
  function boutonApp(a, source) {
    var fait = !!FAITS[a.quoi + '|' + a.valeur];
    return '<button type="button" class="btn btn-g sy-app' + (fait ? ' on' : '') + '" data-sy-app="' + a.quoi + '" data-sy-val="' + esc(a.valeur) + '" data-sy-src="' + esc(source || '') + '" title="Modifier la carte tout de suite (Ctrl+Z pour annuler)">' +
      (fait ? '✓ Appliqué : ' : 'Appliquer : ') + esc(libApp(a)) + '</button>';
  }
  function appliquer(quoi, v) {
    var E = window.TMErgo; if (!E) return false;
    if (quoi === 'titre') return !!(E.applyTitle && E.applyTitle(v));
    if (quoi === 'cout') return !!(E.applyCost && E.applyCost(Number(v)));
    if (quoi === 'ambiance') return !!(E.applyFlavor && E.applyFlavor(v));
    return false;
  }
  function message(m) { try { if (window.TMErgo && TMErgo.toast) TMErgo.toast(m); else if (typeof toast === 'function') toast(m); } catch (e) { console.warn('[TM]', e); } }
  document.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest && ev.target.closest('.sy-app'); if (!b) return;
    ev.preventDefault();
    var quoi = b.getAttribute('data-sy-app'), v = b.getAttribute('data-sy-val') || '', a = { quoi: quoi, valeur: v };
    var ok = false; try { ok = appliquer(quoi, v); } catch (e) { console.warn('[TM]', e); }
    if (!ok) { message('Impossible d’appliquer : ' + (QUOI_FR[quoi] || quoi) + ' introuvable sur la carte.'); return; }
    FAITS[quoi + '|' + v] = 1;
    b.classList.add('on'); b.textContent = '✓ Appliqué : ' + libApp(a);
    message('Appliqué sur la carte : ' + libApp(a) + ' (Ctrl+Z pour annuler).');
    // Les avis savent que ce changement vient d'eux (pas d'alerte « la carte a changé »).
    try { document.dispatchEvent(new CustomEvent('tm-avis-applique', { detail: { source: b.getAttribute('data-sy-src'), quoi: quoi, valeur: v } })); } catch (e) { console.warn('[TM]', e); }
    try { if (window.TMAssist && TMAssist.tick) TMAssist.tick(); } catch (e) { console.warn('[TM]', e); }
  });

  var css = document.createElement('style');
  css.textContent = '.sy-verdict { font-weight: 600; margin: 2px 0 8px; }' +
    '.sy-sec { border-left: 3px solid #4caf50; padding: 4px 0 4px 9px; margin: 8px 0; } .sy-sec.ko { border-left-color: #e5533d; }' +
    '.sy-head { font-weight: 700; display: flex; align-items: center; gap: 6px; } .sy-v { font-size: 15px; width: 16px; text-align: center; }' +
    '.sy-sec.ok .sy-v { color: #5fcf65; } .sy-sec.ko .sy-v { color: #ff7a63; }' +
    '.sy-puces { margin: 3px 0 3px 18px; padding: 0; } .sy-puces li { margin: 1px 0; line-height: 1.3; }' +
    '.sy-sol { color: var(--gold, #f0c040); margin: 3px 0; } .sy-note { font-size: 11.5px; color: var(--muted); margin-top: 8px; }' +
    '.sy-det summary { cursor: pointer; font-size: 12px; color: var(--muted); margin-top: 2px; } .sy-det ul { margin: 3px 0 3px 18px; padding: 0; font-size: 12.5px; }' +
    '.sy-ctl { display: flex; flex-wrap: wrap; gap: 4px; margin: 4px 0; } .sy-chip { font-size: 11.5px; padding: 1px 7px; border-radius: 10px; border: 1px solid var(--border); }' +
    '.sy-chip.ok { color: #7fdc84; } .sy-chip.ko { color: #ff8a7a; border-color: #a5433a; } .sy-chip.na { color: var(--muted); }' +
    '.sy-apps { display: flex; flex-wrap: wrap; gap: 5px; margin: 4px 0; } .sy-app { font-size: 12px; padding: 3px 9px; text-align: left; white-space: normal; } .sy-app.on { opacity: .75; }';
  document.head.appendChild(css);

  window.TMSynthese = { schema: schema, schemaSection: function () { return sec(); }, consigne: consigne, consigneComposition: consigneComposition, section: section, nettoyer: nettoyer, resume: resume, html: html, sections: SECTIONS, elements: ELEMENTS, appliquer: appliquer, QUOI: QUOI };
})();
