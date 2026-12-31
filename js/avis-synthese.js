// Points 166 à 168 (15 décembre) : refonte du CONTENU des deux avis (« Avis Claude » et « Avis ChatGPT »), même plan :
//   1 ⚖️ Équilibrage (par rapport au barème du site, déjà affiché ; originalité et intérêt) ;
//   2 🏆 Jouer cette carte (quand, combinaisons, forces, faiblesses) ;
//   3 🧩 Cohérence PRÉCISE (titre / effets / prérequis / icônes / illustration / texte d'ambiance), suivie de la section
//     🔣 Iconographie qui existait déjà (js/icone-proposee.js) ;
//   4 dans CHAQUE section, toujours une solution proposée (« Je mettrais… »).
// Point 167 : format très synthétique, lu en quelques secondes : pas de phrases, verdict ✔ / ✘ par section, 3 puces
// d'une ligne au plus, la solution, puis « Détails » replié. L'image de la carte est envoyée aux deux avis (l'illustration
// est jugée), ce qui coûte un peu plus cher : c'est écrit dans la fenêtre.
// Point 492 (25 décembre 2026) : avis plus COURT, donc moins cher. « Détails » seulement pour l'Équilibrage ; les contrôles de cohérence ne disent que ce qui cloche. Un avis
// d'avant ce point s'affiche comme avant, avec ses quatre sections et tous ses « Détails ».
// Points 554, 557, 580, 581 (26 décembre 2026) : la composition (originalité, intérêt) se dit dans « Équilibrage » ; plus de bouton qui change
// le coût dans la fenêtre (Julien le règle dans le panneau Équilibrage) ; « proposition » = un titre et un texte d'ambiance qui vont ensemble,
// montrés en premier dans un cadre avec leurs boutons (proposition()). Un avis plus ancien s'affiche dans la même présentation : ses titres et
// ses ambiances à appliquer rejoignent le cadre, sa section Composition rejoint « Équilibrage ».
// Fichier fermé : n'expose que TMSynthese. Les anciens avis (gardés dans l'historique) s'affichent encore avec l'ancienne
// présentation : les deux fichiers d'avis ne passent ici que si l'avis contient « synthese ».
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var SECTIONS = [
    ['equilibrage', '⚖️', 'Équilibrage'],
    ['jouer', '🏆', 'Jouer cette carte'],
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
    var p = { ok: { type: 'boolean' }, puces: { type: 'array', items: s }, solution: s }, req = ['ok', 'puces', 'solution'];
    if (details) { p.details = s; req.push('details'); }
    if (extra) Object.keys(extra).forEach(function (k) { p[k] = extra[k]; req.push(k); });
    return { type: 'object', additionalProperties: false, required: req, properties: p };
  }
  function s1() { return { type: 'string' }; }
  function schema() {
    var ctl = { type: 'array', items: { type: 'object', additionalProperties: false, required: ['element', 'statut', 'note'],
      properties: { element: { type: 'string', enum: ELEMENTS }, statut: { type: 'string', enum: ['non'] }, note: { type: 'string' } } } };
    return { type: 'object', additionalProperties: false, required: ['style', 'verdict', 'resume', 'proposition', 'cartes', 'proches', 'equilibrage', 'jouer', 'coherence'],
      properties: { style: { type: 'string', enum: STYLES }, verdict: { type: 'string' },
        resume: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['changement', 'quoi', 'valeur', 'pourquoi'],
          properties: { changement: { type: 'string' }, quoi: { type: 'string', enum: QUOI.concat(['autre']) }, valeur: { type: 'string' }, pourquoi: { type: 'string' } } } },
        proposition: { type: 'object', additionalProperties: false, required: ['titre', 'ambiance'], properties: { titre: s1(), ambiance: s1() } },
        cartes: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['cite', 'anglais'], properties: { cite: { type: 'string' }, anglais: { type: 'string' } } } },
        proches: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['numero', 'choix'], properties: { numero: { type: 'integer' }, choix: s1() } } },
        equilibrage: sec(null, true), jouer: sec(), coherence: sec({ controles: ctl }) } };
  }
  // Consignes d'une section.
  var REGLE_PUCES = '"ok" = true (✔ rien d’important à corriger) ou false (✘ un vrai problème) ; "puces" = 1 à 3 puces d’une ligne, les plus importantes d’abord (jamais plus de 3) ;',
    REGLE_SOLUTION = '"solution" = TOUJOURS une solution concrète en une ligne qui commence par « Je mettrais » (ou « Je garderais tel quel, sauf… » si tout va bien) : quoi changer exactement (coût, icône, badge, prérequis, titre, texte, illustration) ;';
  function consigne() {
    return [
      'FORMAT DE L’AVIS ("synthese") : le créateur veut lire TRÈS VITE. Jamais de phrases : des puces télégraphiques de 3 à 12 mots.',
      '"synthese.verdict" : ton verdict d’ensemble en UNE ligne (12 mots au plus). "synthese.style" : atypique, originale, classique ou banale.',
      '"synthese.resume" : ce que le créateur lit EN PREMIER à côté de sa carte. Tableau VIDE si tu valides la carte telle quelle (c’est le cas normal d’une bonne carte : ne cherche pas la petite bête). Sinon le SEUL changement qui compte vraiment (deux au grand maximum) : "changement" = l’ordre en 4 à 10 mots avec l’ancienne valeur (ex. « mettre le coût à 6 au lieu de 9 ») ; "quoi" = titre, cout, ambiance, ou autre si le site ne peut pas le faire d’un clic ; "valeur" = la nouvelle valeur seule (vide si autre) ; "pourquoi" = une ou deux phrases simples.',
      '"synthese.cartes" : TOUTES les cartes et corporations officielles que tu nommes dans ton avis, une entrée par carte : "cite" = le nom exactement comme tu l’as écrit, "anglais" = son nom anglais officiel exact (ex. « Mangeurs de régolithe » → "Regolith Eaters"). Écris leur nom français complet, sans mélanger les langues ni abréger. Tableau vide si tu n’en nommes aucune.',
      '"synthese.proches" : ma carte comparée à TROIS des CARTES OFFICIELLES PROCHES données avec elle (celles-là seules, avec leurs données exactes ; c’est ainsi que je fixe mes coûts), dans cet ordre : la 1, la 2, puis UNE des suivantes, celle dont le coût est le plus proche du prix que tu proposes (de mon prix si tu le gardes). Pour chacune : "numero" = son numéro dans la liste ; "choix" = ton verdict de joueur, UNE phrase de 8 à 22 mots : si j’ai les deux en main, laquelle je prends et dans quelle situation (ex. « Si j’ai les deux en main, je prends plutôt la tienne dès qu’il y a une cité », « Je garde l’officielle, la tienne arrive trop tard »). Fais tes calculs pour toi : dans "choix", aucun chiffre en M€, aucune liste de différences, aucune description de l’effet. Si le changement de "resume" est un coût, il doit être cohérent avec ces verdicts. Tableau vide si aucune carte n’est donnée.',
      '"synthese.proposition" : TOUJOURS un titre et un texte d’ambiance différents de ceux de la carte, qui vont ENSEMBLE et avec les effets (même si les miens te plaisent : je choisirai). "titre" = le titre seul, 22 caractères au plus ; "ambiance" = un texte d’ambiance sans guillemets. Tous deux suivent cette charte. ' + TMCharte.pour(['titre', 'ambiance', 'references']) + (window.TMAssist && TMAssist.rapide ? TMAssist.rapide.placeTexte() : '') + ' Chaîne vide seulement si la carte ne peut pas en porter (corporation : pas de titre). ' + (TMTon.lire() ? TMTon.consigne(1) + ' ' : '') + REGLE_ARTICLE + ' ' + REGLE_COULEUR,
      'PRÉREQUIS : quand la ligne « PRÉREQUIS RÉEL DE LA CARTE » est donnée, elle seule fait foi. Si un texte (description, effet, ambiance) ou l’image cite un autre prérequis, ne propose JAMAIS de remplacer ou de retirer ce prérequis : dis « le texte parle d’un prérequis que la carte n’a plus, à corriger ».',
      'Trois sections, chacune avec : ' + REGLE_PUCES, REGLE_SOLUTION,
      '- "equilibrage" : par rapport au RÉSULTAT DU SITE donné avec la carte (barème du site, déjà affiché : ne recopie pas ses chiffres) : d’accord ou non, et ce que le barème ne voit pas (moment de la partie, combos, nombre de joueurs). Une carte officielle proche (nom français si tu le connais). Une puce de plus (4 au plus dans cette section) sur la composition : originalité et intérêt à jouer.',
      '  "equilibrage.details" = le développement pour qui veut creuser : 2 à 5 puces qui commencent par « - », séparées par des retours à la ligne (affiché replié).',
      '- "jouer" : quand la jouer (génération), combinaisons avec des cartes ou corporations OFFICIELLES nommées, forces, faiblesses, risques ou abus.',
      '- "coherence" : vérifie PRÉCISÉMENT que le titre, les effets, le prérequis, les icônes, l’illustration (image de la carte jointe) et le texte d’ambiance racontent la même histoire.',
      '  Exemples de défauts : un prérequis (ex. 5 % d’oxygène) qu’on ne retrouve ni dans l’image, ni dans le titre, ni dans le texte d’ambiance ; une carte « Rongeurs » sans ressource Animal ; une illustration de forêt pour un effet d’énergie ; un texte d’ambiance qui parle d’autre chose.',
      '  "coherence.controles" : une entrée SEULEMENT pour chaque élément qui ne colle pas avec le reste (titre, effets, prerequis, icones, illustration, ambiance), statut « non », note = 3 à 10 mots (ce qui cloche). Tableau vide si tout colle ; un élément que la carte n’a pas n’est pas un défaut.'
    ].join('\n');
  }
  function nettoyerSec(x, avecCtl) {
    x = x && typeof x === 'object' ? x : {};
    var o = { ok: x.ok !== false, puces: (Array.isArray(x.puces) ? x.puces : []).map(function (p) { return String(p || '').trim(); }).filter(Boolean).slice(0, 4),
      solution: String(x.solution || '').trim(), details: String(x.details || '').trim(), appliquer: nettoyerApp(x.appliquer) };
    if (avecCtl) o.controles = (Array.isArray(x.controles) ? x.controles : []).filter(function (c) { return c && ELEMENTS.indexOf(c.element) >= 0; })
      .map(function (c) { return { element: c.element, statut: STATUTS.indexOf(c.statut) >= 0 ? c.statut : 'oui', note: String(c.note || '') }; });
    return o;
  }
  // Une valeur prête à poser sur la carte, ou '' si elle est inutilisable.
  function valeur(quoi, x) {
    var v = String(x == null ? '' : x).trim().replace(/^[«"“\s]+|[»"”\s]+$/g, '');
    if (quoi === 'cout') { if (!/\d/.test(v)) return ''; var n = Math.round(Number(v.replace(/[^\d.,-]/g, '').replace(',', '.'))); return isFinite(n) && n >= 0 && n <= 99 ? String(n) : ''; }
    v = v.replace(/\.\s*$/, '');
    return v.length > (quoi === 'titre' ? 60 : 300) ? '' : v;
  }
  function nettoyerApp(l) {
    var vu = {};
    return (Array.isArray(l) ? l : []).map(function (a) {
      var v = a && QUOI.indexOf(a.quoi) >= 0 ? valeur(a.quoi, a.valeur) : ''; if (!v) return null;
      var k = a.quoi + '|' + v; if (vu[k]) return null; vu[k] = 1;
      return { quoi: a.quoi, valeur: v };
    }).filter(Boolean).slice(0, 2);
  }
  function nettoyer(s) {
    if (!s || typeof s !== 'object') return null;
    var o = { style: STYLES.indexOf(s.style) >= 0 ? s.style : '', verdict: String(s.verdict || ''),
      equilibrage: nettoyerSec(s.equilibrage), jouer: nettoyerSec(s.jouer), composition: s.composition ? nettoyerSec(s.composition) : null, coherence: nettoyerSec(s.coherence, true) };
    if (s.proposition && typeof s.proposition === 'object') o.proposition = { titre: valeur('titre', s.proposition.titre), ambiance: valeur('ambiance', s.proposition.ambiance) };
    // Champs facultatifs. Point 339 : « proches » = trois cartes du site (« carte » = nom anglais). « proche » = une seule, avis des points 325 à 338.
    // Point 554 : « choix » = le verdict de joueur ; les descriptions et les calculs des anciens avis ne sont plus montrés.
    if (Array.isArray(s.proches)) o.proches = s.proches.filter(function (x) { return x && x.carte; }).slice(0, 3).map(function (x) { return { carte: String(x.carte), role: String(x.role || ''), prix: x.prix == null || !isFinite(Number(x.prix)) ? null : Number(x.prix), choix: String(x.choix || '').trim() }; });
    if (s.proche && s.proche.carte) o.proche = { carte: String(s.proche.carte) };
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
    if (opt.appliquer) h.push(proposition(s, opt.source));
    if (s.composition) {   // avis d'avant le point 557
      var e = s.equilibrage, c = s.composition;
      s.equilibrage = { ok: e.ok, puces: e.puces.concat(c.puces), solution: [e.solution, c.ok ? '' : c.solution].filter(Boolean).join(' '), details: [e.details, c.details].filter(Boolean).join('\n'), appliquer: e.appliquer };
    }
    SECTIONS.forEach(function (d, i) {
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
    if (cle === 'equilibrage' && window.TMProches) h.push(TMProches.encadre(s, opt.proche));   // points 325 et 339
    h.push(detailsHtml(x.details, (opt.extra || {})[cle]));
    h.push('</div>');
    return h.join('');
  }

  // ---------- Titre et texte d'ambiance proposés (points 166 et 581) ----------
  // Un clic modifie la carte tout de suite (visible en direct à côté de la fenêtre), Ctrl+Z annule, un petit message confirme.
  var ignorees = {};
  document.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest && ev.target.closest('.sy-ign'); if (!b) return;
    ev.preventDefault(); var k = b.parentNode.getAttribute('data-sy-prop'), on = !ignorees[k]; if (on) ignorees[k] = 1; else delete ignorees[k];
    document.querySelectorAll('.sy-prop').forEach(function (p) { if (p.getAttribute('data-sy-prop') !== k) return; p.classList.toggle('plie', on); p.querySelector('.sy-ign').textContent = on ? 'Afficher' : 'Ignorer'; });
  });
  function proposition(s, source) {
    var t = s.proposition ? s.proposition.titre : '', a = s.proposition ? s.proposition.ambiance : '';
    if (!s.proposition) SECTIONS.map(function (d) { return s[d[0]]; }).concat(s.composition || []).forEach(function (x) {   // ancien avis
      x.appliquer.forEach(function (p) { if (p.quoi === 'titre' && !t) t = p.valeur; if (p.quoi === 'ambiance' && !a) a = p.valeur; });
    });
    if (!t && !a) return '';
    var ici = window.TMErgo && TMErgo.cardTexts ? TMErgo.cardTexts() : {}, mt = !!t && String(ici.title || '').toLocaleUpperCase('fr-FR') === t.toLocaleUpperCase('fr-FR'), ma = !!a && ici.flavor === a;
    function b(quoi, texte, fait, fort) {
      return '<button type="button" class="btn ' + (fort ? 'btn-p' : 'btn-g') + ' sy-app' + (fait ? ' on' : '') + '" data-sy-app="' + quoi + '" data-sy-val="' + esc(quoi === 'ambiance' ? a : t) + '"' + (quoi === 'duo' ? ' data-sy-amb="' + esc(a) + '"' : '') +
        ' data-sy-src="' + esc(source || '') + '"' + (fait ? ' disabled' : '') + ' title="Modifier la carte tout de suite (Ctrl+Z pour annuler)">' + (fait ? '✓ Sur la carte' : texte) + '</button>';
    }
    // « Ignorer » replie le bloc en une ligne, pour cette proposition (dans les deux fenêtres) ; « Afficher » la rouvre.
    var k = t + '|' + a;
    return '<div class="sy-prop' + (ignorees[k] ? ' plie' : '') + '" data-sy-prop="' + esc(k) + '"><button type="button" class="btn btn-g sy-ign" title="Replier cette proposition, ou la revoir">' + (ignorees[k] ? 'Afficher' : 'Ignorer') + '</button><div class="sy-prop-l">' + (t && a ? 'Titre et texte d’ambiance proposés' : t ? 'Titre proposé' : 'Texte d’ambiance proposé') + '</div>' +
      (t ? '<div class="sy-prop-t">' + esc(t.toLocaleUpperCase('fr-FR')) + '</div>' : '') + (a ? '<div class="sy-prop-a">' + esc(a) + '</div>' : '') +
      '<div class="sy-apps">' + (t && a ? b('duo', 'Appliquer les deux', mt && ma, true) : '') + (t && !(a && mt && ma) ? b('titre', a ? 'Titre seul' : 'Appliquer le titre', mt, !a) : '') +
      (a && !(t && mt && ma) ? b('ambiance', t ? 'Ambiance seule' : 'Appliquer le texte d’ambiance', ma, !t) : '') + '</div></div>';
  }
  function libApp(a) { return a.quoi === 'cout' ? 'coût ' + a.valeur + ' M€' : QUOI_FR[a.quoi] + ' « ' + (a.valeur.length > 70 ? a.valeur.slice(0, 68) + '…' : a.valeur) + ' »'; }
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
    var quoi = b.getAttribute('data-sy-app'), v = b.getAttribute('data-sy-val') || '', src = b.getAttribute('data-sy-src');
    var l = quoi === 'duo' ? [{ quoi: 'titre', valeur: v }, { quoi: 'ambiance', valeur: b.getAttribute('data-sy-amb') || '' }] : [{ quoi: quoi, valeur: v }];
    var duo = quoi === 'duo' ? TMErgo.applyDuo(l[0].valeur, l[1].valeur) : null;
    var faits = l.filter(function (a) { if (duo) return duo[a.quoi]; try { return appliquer(a.quoi, a.valeur); } catch (e) { console.warn('[TM]', e); return false; } }), rates = l.filter(function (a) { return faits.indexOf(a) < 0; });
    if (faits.length) { b.classList.add('on'); b.textContent = '✓ Sur la carte'; }
    message((faits.length ? 'Appliqué sur la carte : ' + faits.map(libApp).join(' et ') + ' (Ctrl+Z pour annuler).' : '') +
      (rates.length ? (faits.length ? ' ' : '') + 'Impossible d’appliquer : ' + rates.map(function (a) { return QUOI_FR[a.quoi] || a.quoi; }).join(' et ') + ' introuvable sur la carte.' : ''));
    // Les avis savent que ce changement vient d'eux (pas d'alerte « la carte a changé »).
    faits.forEach(function (a) { try { document.dispatchEvent(new CustomEvent('tm-avis-applique', { detail: { source: src, quoi: a.quoi, valeur: a.valeur } })); } catch (e) { console.warn('[TM]', e); } });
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
    '.sy-apps { display: flex; flex-wrap: wrap; gap: 5px; margin: 4px 0; } .sy-app { font-size: 12px; padding: 3px 9px; white-space: normal; } .sy-app.on { opacity: .75; }' +
    '.sy-prop { margin: 10px 0 12px; padding: 12px 14px; border: 2px solid #e0a63a; border-radius: 10px; background: #e0a63a1f; text-align: center; }' +
    '.sy-prop-l { font-size: 12px; font-weight: 700; color: var(--gold, #f0c040); } .sy-prop-t { font-size: 21px; font-weight: 800; line-height: 1.2; margin: 5px 0 3px; color: #fff; }' +
    '.sy-prop { position: relative; } .sy-ign { position: absolute; top: 6px; right: 6px; font-size: 12px; padding: 3px 9px; } .sy-prop > .sy-prop-l { padding: 0 76px; } .sy-prop.plie { padding: 9px 14px; } .sy-prop.plie > :not(.sy-ign):not(.sy-prop-l) { display: none; }' +
    '.sy-prop-a { font: italic 15px/1.35 Pagella, Georgia, serif; color: #fff; margin: 3px 0 6px; } .sy-prop .sy-apps { justify-content: center; margin-top: 8px; } .sy-prop .sy-app { font-size: 13px; padding: 6px 12px; }';
  document.head.appendChild(css);

  window.TMSynthese = { schema: schema, consigne: consigne, nettoyer: nettoyer, resume: resume, html: html, sections: SECTIONS, elements: ELEMENTS, appliquer: appliquer, QUOI: QUOI };
})();
