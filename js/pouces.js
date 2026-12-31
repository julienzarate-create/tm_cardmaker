// ============================================================
// Points 535 et 536 (26 décembre 2026) : POUCES sur les propositions, et STYLES graphiques plus variés.
//  - Pouce vert / pouce rouge, séparés : sur le titre, sur le texte d'ambiance et sur l'image (un seul pouce pour l'image : son style, son
//    idée, ou les deux). Ils se posent partout où une proposition s'affiche : panneau « Optimisation de la carte », zone à droite de
//    la carte, colonne Écriture, illustration posée. Un deuxième clic retire le pouce.
//  - Les propositions suivantes de LA MÊME carte les reçoivent (consigne()) : elles se rapprochent des verts et s'éloignent des rouges.
//  - tirage() : pour chaque image à proposer, le site tire au sort trois styles de familles différentes, en évitant ceux qui viennent de
//    servir, sur cette carte et sur les autres ; l'IA prend celui des trois qui sert le mieux la carte. Laissée libre, elle
//    revenait toujours aux mêmes. L'IA reçoit la description des traits, jamais le nom affiché (il peut citer une œuvre).
// Mémoire : ce navigateur seulement (`tm_pouces`, `tm_styles_recents`, `tm_styles_appris`), jamais le RAW.
// Point 745 (31 décembre 2026) : les STYLES D'IMAGE s'apprennent sur TOUTES les cartes, façon recommandations (`tm_styles_appris`).
//  - pouce vert sur une image : son style devient « aimé » ; sur plusieurs images demandées, la moitié des lots part des styles aimés
//    (pas toujours les mêmes : les moins récemment servis d'abord), l'autre moitié sont des découvertes ;
//  - 1er pouce rouge : le style revient plus tard avec son AUTRE version de consigne (7e champ de STYLES ; sinon l'IA doit l'interpréter autrement) ;
//  - 2e pouce rouge, sur l'autre version : style « rare », jamais bloqué, retenté de temps en temps (1 lot de découverte sur RARE_SUR) ;
//  - un pouce vert efface les rouges. Listes visibles et modifiables dans ⚙️ Paramètres → « Ma charte » (js/charte-page.js).
//  - styles enfantins ou jouets (auHasard) : jamais tirés au sort, quoi qu'il arrive ; le choix à la main reste intact.
// ============================================================
(function () {
  'use strict';
  var LS = 'tm_pouces', LS_REC = 'tm_styles_recents', LS_APP = 'tm_styles_appris', CARTES_MAX = 300, PAR_CARTE = 60, RECENTS_MAX = 45, RARE_SUR = 8;
  function lire(cle, vide) { try { var o = JSON.parse(lsGet(cle) || 'null'); return o && typeof o === 'object' ? o : vide; } catch (e) { return vide; } }
  function courante() { return (window.TMCartes && TMCartes.courante()) || 'sans-fiche'; }
  function IMG() { return window.TMAssist && TMAssist.img; }

  // ---------- Les pouces d'une carte ----------
  // { k: 't' | 'f' | 'i', c: texte ou idée de l'image, s: nom du style, v: 1 | -1 }
  function de(id) { var f = lire(LS, {})[id || courante()]; return f && Array.isArray(f.l) ? f.l : []; }
  function meme(a, b) { return a.k === b.k && a.c === b.c && (a.s || '') === (b.s || ''); }
  function valeur(x, id) { var p = de(id).filter(function (y) { return meme(x, y); })[0]; return p ? p.v : 0; }
  // Même pouce recliqué : il est retiré. Rend la nouvelle valeur.
  function poser(x, v, id) {
    id = id || courante();
    var tout = lire(LS, {}), avant = de(id).filter(function (y) { return meme(x, y); })[0], l = de(id).filter(function (y) { return !meme(x, y); }), n = valeur(x, id) === v ? 0 : v;
    // Point 754 : un pouce d'image garde l'état du style juste AVANT lui (p), pour le rendre tel quel si le pouce est retiré.
    // Vert changé en rouge sur la même image : on garde l'état d'avant le premier des deux.
    var st = x.k === 'i' && x.s ? parNom(x.s) : null, photo = !st ? undefined : avant && avant.p !== undefined ? avant.p : avant ? undefined : (appris()[st[2]] ? JSON.parse(JSON.stringify(appris()[st[2]])) : 0);
    if (n) { var np = { k: x.k, c: x.c, s: x.s || '', v: n }; if (photo !== undefined) np.p = photo; l.push(np); }
    if (l.length) tout[id] = { l: l.slice(-PAR_CARTE), d: Date.now() }; else delete tout[id];
    var ks = Object.keys(tout); if (ks.length > CARTES_MAX) ks.sort(function (a, b) { return tout[a].d - tout[b].d; }).slice(0, ks.length - CARTES_MAX).forEach(function (k) { delete tout[k]; });
    lsSet(LS, JSON.stringify(tout));
    if (st) { if (n) apprendre(x.s, n); else oublier(x.s, avant); }   // point 745 : le style, pour toutes les cartes ; point 754 : pouce retiré
    return n;
  }
  function image(fr, style) { return { k: 'i', c: String(fr || ''), s: String(style || '') }; }

  // ---------- Boutons ----------
  var DESSIN = '<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M2 9h3v9H2zM7 9l3.6-7c1.7 0 2.6 1.2 2.2 2.9L12.2 8H17c1.2 0 2 1 1.7 2.2l-1.5 6c-.3 1.1-1.1 1.8-2.2 1.8H7z"/></svg>';
  var QUOI = { t: 'Ce titre', f: 'Ce texte d’ambiance', i: 'Cette image (son style, son idée, ou les deux)' };
  function html(x) {
    var v = valeur(x);
    function b(n, nom, aide) {
      return '<button type="button" class="tm-pouce ' + nom + (v === n ? ' on' : '') + '" data-pouce="' + n + '" data-pk="' + x.k + '" data-pc="' + esc(x.c) + '" data-ps="' + esc(x.s || '') + '" aria-pressed="' + (v === n) + '" title="' + aide + '" aria-label="' + aide + '">' + DESSIN + '</button>';
    }
    return '<span class="tm-pouces">' + b(1, 'vert', QUOI[x.k] + ' te plaît : les prochaines propositions de cette carte s’en rapprochent' + (x.k === 'i' ? ', et son style revient plus souvent sur toutes les cartes' : '')) + b(-1, 'rouge', QUOI[x.k] + ' ne te plaît pas : les prochaines propositions de cette carte s’en éloignent' + (x.k === 'i' ? ' ; son style reviendra plus tard, dessiné autrement' : '')) + '</span>';
  }
  // En capture : un pouce posé sur une proposition ne met pas la proposition sur la carte.
  ['mousedown', 'pointerdown', 'click'].forEach(function (n) {
    document.addEventListener(n, function (ev) {
      var b = ev.target.closest && ev.target.closest('[data-pouce]'); if (!b) return;
      ev.stopPropagation(); if (n !== 'click') return;
      ev.preventDefault();
      var x = { k: b.getAttribute('data-pk'), c: b.getAttribute('data-pc'), s: b.getAttribute('data-ps') }, v = poser(x, Number(b.getAttribute('data-pouce')));
      document.querySelectorAll('[data-pouce]').forEach(function (o) {
        if (!meme(x, { k: o.getAttribute('data-pk'), c: o.getAttribute('data-pc'), s: o.getAttribute('data-ps') })) return;
        var on = Number(o.getAttribute('data-pouce')) === v; o.classList.toggle('on', on); o.setAttribute('aria-pressed', String(on));
      });
      document.dispatchEvent(new CustomEvent('tm-pouce', { detail: { quoi: x.k, texte: x.c, style: x.s, valeur: v } }));
    }, true);
  });

  // ---------- Ce que l'IA reçoit ----------
  // Un style du site a un nom qui peut citer une œuvre ou une marque : l'IA reçoit sa description.
  function parNom(nom) { var S = IMG() ? IMG().STYLES : []; return S.filter(function (st) { return st[0] === nom; })[0] || null; }
  function stylePourIA(nom) { var st = parNom(nom); return st ? st[1].split(/[,:]/)[0] : nom; }
  var NOMS = { t: 'Titres', f: 'Textes d’ambiance', i: 'Images' };
  // quoi : liste de 't', 'f', 'i'. Texte vide sans pouce.
  function consigne(quoi, id) {
    var l = de(id), out = [];
    quoi.forEach(function (k) {
      [1, -1].forEach(function (v) {
        var m = l.filter(function (x) { return x.k === k && x.v === v; }).slice(-12); if (!m.length) return;
        out.push('- ' + NOMS[k] + (v > 0 ? ' AIMÉ' : ' REFUSÉ') + (k === 'i' ? 'ES' : 'S') + (v > 0 ? ' (pouce vert) : ' : ' (pouce rouge) : ') + m.map(function (x) { return '« ' + x.c + ' »' + (x.s ? ' (style : ' + stylePourIA(x.s) + ')' : ''); }).join(' ; ') + '.');
      });
    });
    var ailleurs = gouts(quoi, id);
    if (!out.length) return ailleurs;
    var im = quoi.indexOf('i') >= 0 && l.some(function (x) { return x.k === 'i'; });
    return 'POUCES DU CRÉATEUR sur les propositions déjà faites pour cette carte, à suivre en priorité :\n' + out.join('\n') +
      '\nRapproche-toi nettement de ce qui est aimé (même esprit, même registre, même genre d’idée) sans le recopier, et éloigne-toi nettement de ce qui est refusé.' +
      (im ? ' Image aimée : son style, son genre d’image, ou les deux, sont la bonne direction. Image refusée : ni son style, ni ce genre d’image ; relis la carte, elle était peut-être hors sujet.' : '') + '\n' + ailleurs;
  }
  // Point 752 : les pouces des TITRES et des TEXTES D'AMBIANCE valent pour TOUTES les cartes. Ceux des AUTRES cartes partent comme exemples du goût
  // de l'auteur (les plus récents : GOUTS_MAX aimés et GOUTS_MAX refusés par genre), jamais comme modèles à recopier : leur sujet n'est pas celui de la carte.
  var GOUTS_MAX = 10;
  function gouts(quoi, id) {
    id = id || courante();
    var tout = lire(LS, {}), cartes = Object.keys(tout).filter(function (c) { return c !== id; }).sort(function (a, b) { return (tout[a].d || 0) - (tout[b].d || 0); }), out = [];
    quoi.forEach(function (k) {
      if (k !== 't' && k !== 'f') return;
      [1, -1].forEach(function (v) {
        var m = [], vus = {};
        cartes.forEach(function (c) { (tout[c].l || []).forEach(function (x) { if (x.k === k && x.v === v && x.c && !vus[x.c]) { vus[x.c] = 1; m.push(x.c); } }); });
        m = m.slice(-GOUTS_MAX); if (!m.length) return;
        out.push('- ' + NOMS[k] + (v > 0 ? ' qu’il a AIMÉS' : ' qu’il a REFUSÉS') + ' : ' + m.map(function (c) { return '« ' + c + ' »'; }).join(' ; ') + '.');
      });
    });
    if (!out.length) return '';
    return 'GOÛTS DU CRÉATEUR, appris sur ses AUTRES cartes (pouces verts et rouges) :\n' + out.join('\n') +
      '\nCe sont des exemples de son goût : retrouve l’esprit, le registre et le genre d’idée de ce qu’il aime, évite ceux de ce qu’il refuse. Ils parlent d’autres cartes : ne les recopie jamais, ne les adapte pas mot pour mot, et ne reprends pas leur sujet.\n';
  }

  // ---------- Point 745 : styles appris sur toutes les cartes ----------
  // tm_styles_appris = { identifiant du style: { a: 1 (aimé), r: [versions refusées : 1, 2], v: dernière version servie, d: date } }
  function appris() { return lire(LS_APP, {}); }
  function ecrireAppris(o) { lsSet(LS_APP, Object.keys(o).length ? JSON.stringify(o) : null); try { document.dispatchEvent(new CustomEvent('tm-styles-appris')); } catch (e) { console.warn('[TM]', e); } }
  function ficheStyle(o, id) { return o[id] || (o[id] = { r: [] }); }
  // 'aime', 'autre' (refusé une fois : revient avec l'autre version), 'rare' (refusé dans ses deux versions) ou '' (jamais noté).
  function etat(id) { var f = appris()[id]; if (!f) return ''; if (f.a) return 'aime'; var r = f.r || []; return r.length >= 2 ? 'rare' : r.length ? 'autre' : ''; }
  // Version de consigne à servir : l'autre que celle qui a été refusée ; sinon la 1.
  function version(id) { var f = appris()[id], r = (f && f.r) || []; return r.length === 1 ? (r[0] === 1 ? 2 : 1) : (f && f.a && f.v) || 1; }
  // v : 1 = pouce vert, -1 = pouce rouge. Un pouce retiré passe par oublier().
  function apprendre(nom, v) {
    var st = parNom(nom); if (!st || !v) return;
    var o = appris(), f = ficheStyle(o, st[2]), ver = f.v || 1; f.d = Date.now();
    if (v > 0) { f.a = 1; f.r = []; f.v = ver; }
    else { delete f.a; if (f.r.indexOf(ver) < 0) f.r.push(ver); }
    ecrireAppris(o);
  }
  // Point 754 : pouce d'image retiré → le style revient EXACTEMENT à son état d'avant ce pouce (retire.p, gardé par poser). Un style encore
  // aimé par le pouce vert d'une autre image (de cette carte ou d'une autre) reste aimé. Pouce posé avant ce point (pas d'état gardé) : un vert
  // retiré ne laisse le style aimé que si un autre vert existe ; un rouge retiré enlève le dernier refus.
  function oublier(nom, retire) {
    var st = parNom(nom); if (!st) return;
    var o = appris(), id = st[2], p = retire ? retire.p : undefined;
    if (p !== undefined) { if (p) o[id] = JSON.parse(JSON.stringify(p)); else delete o[id]; }
    else if (o[id] && retire) { if (retire.v > 0) delete o[id].a; else if (o[id].r && o[id].r.length) o[id].r.pop(); if (!o[id].a && !(o[id].r || []).length) delete o[id]; }
    var tout = lire(LS, {}), vert = Object.keys(tout).some(function (c) { return (tout[c].l || []).some(function (y) { return y.k === 'i' && y.s === nom && y.v > 0; }); });
    if (vert) { var f = ficheStyle(o, id); f.a = 1; f.r = []; f.v = f.v || 1; f.d = f.d || Date.now(); }
    // Les pouces qui restent sur ce style héritent de l'état « d'avant » du pouce retiré quand celui-ci était vierge : sinon, retirés à leur
    // tour dans un autre ordre, ils rendraient un état qui contenait encore le pouce déjà retiré.
    if (p === 0) {
      var touche = false;
      Object.keys(tout).forEach(function (c) { (tout[c].l || []).forEach(function (y) { if (y.k === 'i' && y.s === nom && y.p) { y.p = 0; touche = true; } }); });
      if (touche) lsSet(LS, JSON.stringify(tout));
      var rouge = !vert && Object.keys(tout).some(function (c) { return (tout[c].l || []).some(function (y) { return y.k === 'i' && y.s === nom && y.v < 0; }); });
      if (rouge) { var g = ficheStyle(o, id); if (!g.r.length) g.r.push(g.v || 1); g.d = g.d || Date.now(); }
    }
    ecrireAppris(o);
  }
  // Listes de Paramètres : ranger(id, 'aime' | 'autre' | 'rare' | '') à la main.
  function ranger(id, e) {
    var o = appris(); if (!e) { delete o[id]; ecrireAppris(o); return; }
    var f = ficheStyle(o, id); f.d = Date.now(); delete f.a; f.r = [];
    if (e === 'aime') f.a = 1; else if (e === 'autre') f.r = [f.v || 1]; else if (e === 'rare') f.r = [1, 2];
    ecrireAppris(o);
  }
  function listes() {
    var S = IMG() ? IMG().STYLES : [], out = { aime: [], autre: [], rare: [], libres: [] };
    S.forEach(function (st) { var e = etat(st[2]); (out[e] || out.libres).push({ id: st[2], nom: st[0], hasard: auHasard(st) }); });
    return out;
  }
  // Consigne anglaise d'un style dans la version voulue. Sans deuxième version écrite : la première, à interpréter autrement.
  // Point 748 : un style de jeu vidéo donne la vue, le décor, le dessin et les couleurs du jeu, jamais son personnage ni son logo.
  var SANS_HEROS = ' (only the look of that kind of game: its viewpoint, scenery, drawing and colours; never the game’s own characters, title or logo)';
  function consigneStyle(st, ver) {
    var t = ver === 2 ? (st[6] || st[1] + ' (a clearly different take on this style than the usual one: other viewpoint, other palette balance, other level of detail)') : st[1];
    return t + (/^jv/.test(st[5] || '') ? SANS_HEROS : '');
  }

  // ---------- Styles tirés au sort ----------
  function recents() { var l = lire(LS_REC, []); return Array.isArray(l) ? l : []; }
  function noter(ids) { lsSet(LS_REC, JSON.stringify(recents().filter(function (x) { return ids.indexOf(x) < 0; }).concat(ids).slice(-RECENTS_MAX))); }
  function melanger(l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
  // Un lot de trois styles par image. Une image aimée : le premier lot reste dans sa famille. Une image refusée : son style ne revient pas,
  // et sa famille passe en dernier.
  // Point 727 : jamais tirés au sort, parce qu'enfantins, façon jouet ou façon jeu vidéo. Ils restent tous au choix à la main (Atelier, « Modifier l'image »),
  // et un pouce vert sur l'un d'eux le fait revenir pour cette carte.
  // Point 748 : les jeux vidéo 2D reviennent au hasard (leurs consignes sont réécrites) ; les jeux 3D et les jouets restent au choix à la main.
  var FAMILLES_HORS = { jv3d: 1, jouet: 1 };
  var STYLES_HORS = {}; ('pixar kawaii voxel lowpoly pate naive crayons cahier trottoir bdhumour shojo chibi rubber anim60 samedi marionnettes simpsons mobile ps1 iso infographie caisse carton origami pointcroix patchwork feutre')
    .split(' ').forEach(function (k) { STYLES_HORS[k] = 1; });
  function auHasard(s) { return !FAMILLES_HORS[s[5]] && !STYLES_HORS[s[2]]; }
  function tirage(nb, id) {
    if (!IMG()) return null;
    var fam = IMG().stylesParFamille().map(function (f) { return { id: f.id, nom: f.nom, styles: f.styles.filter(auHasard) }; }).filter(function (f) { return f.styles.length; }), vus = recents(), l = de(id).filter(function (x) { return x.k === 'i'; }), pris = {}, lots = [], codes = [];
    function deV(v) { return l.filter(function (x) { return x.v === v; }).map(function (x) { return parNom(x.s); }).filter(Boolean); }
    var aimes = deV(1), refuses = deV(-1), famRefusees = refuses.map(function (s) { return s[5]; }).filter(function (f) { return !aimes.some(function (s) { return s[5] === f; }); });
    refuses.forEach(function (s) { pris[s[2]] = 1; });
    function ancien(a, b) { return vus.indexOf(a[2]) - vus.indexOf(b[2]); }   // jamais servi (-1) d'abord, puis le plus ancien
    // Point 745 : aimés partout (les moins récemment servis d'abord), rares (retentés de temps en temps), « autre version » après les jamais notés.
    var partout = melanger([].concat.apply([], fam.map(function (f) { return f.styles; })).filter(function (s) { return etat(s[2]) === 'aime'; })).sort(ancien);
    function decouverte(s) { var e = etat(s[2]); return e !== 'aime' && e !== 'rare'; }
    function unDe(f, rare) {
      var c = melanger(f.styles.filter(function (s) { return !pris[s[2]] && (rare ? etat(s[2]) === 'rare' : decouverte(s)); })); if (!c.length) return null;
      c.sort(function (a, b) { return (etat(a[2]) === 'autre') - (etat(b[2]) === 'autre') || ancien(a, b); });
      pris[c[0][2]] = 1; return c[0];
    }
    function unAime() { for (var i = 0; i < partout.length; i++) if (!pris[partout[i][2]]) { pris[partout[i][2]] = 1; return partout[i]; } return null; }
    var file = [];
    function famille() {
      if (!file.length) { var m = melanger(fam); file = m.filter(function (f) { return famRefusees.indexOf(f.id) < 0; }).concat(m.filter(function (f) { return famRefusees.indexOf(f.id) >= 0; })); }
      return file.shift();
    }
    // Sur plusieurs images : la moitié des lots part des styles aimés, l'autre moitié sont des découvertes. Une seule image : une fois sur deux.
    var nbAimes = !partout.length ? 0 : nb > 1 ? Math.floor(nb / 2) : (Math.random() < 0.5 ? 1 : 0);
    for (var i = 0; i < nb; i++) {
      var lot = [];
      if (i === 0 && aimes.length) { var a = aimes[aimes.length - 1], fa = fam.filter(function (f) { return f.id === a[5]; })[0]; pris[a[2]] = 1; lot.push(a); while (fa && lot.length < 3) { var s0 = unDe(fa); if (!s0) break; lot.push(s0); } }
      else if (i < nbAimes) { while (lot.length < 3) { var sa = unAime(); if (!sa) break; lot.push(sa); } }
      else if (Math.random() < 1 / RARE_SUR) { for (var g0 = 0; g0 < 40 && !lot.length; g0++) { var sr = unDe(famille(), true); if (sr) lot.push(sr); } }
      for (var g = 0; g < 40 && lot.length < 3; g++) { var s = unDe(famille()); if (s) lot.push(s); }
      lots.push(lot);
    }
    lots.forEach(function (lot) { lot.forEach(function (s) { codes.push(s); }); });
    return {
      lots: lots,
      // champ : nom du champ JSON où l'IA écrit le code ; nom : « le dessin » ou « l'image ».
      consigne: function (champ, nom) {
        var n = 0;
        return 'STYLES GRAPHIQUES tirés au sort pour varier : ' + (nb > 1 ? 'pour chaque ' + nom + ', prends UN des trois styles de SON lot' : 'prends UN de ces trois styles') + ', celui qui sert le mieux la carte et la scène ; écris seulement son code dans "' + champ + '" (ex. « S1 »).\n' +
          lots.map(function (lot, k) { return (nb > 1 ? 'Lot ' + (k + 1) + ' : ' : '') + lot.map(function (s) { n++; return 'S' + n + ' = ' + consigneStyle(s, version(s[2])); }).join(' | '); }).join('\n') +
          '\n"styleConsigne" reprend la description du style choisi, adaptée à la scène. Seule exception : le créateur demande lui-même un style précis (idée, commentaire, consigne) ; suis-le alors, et écris le nom de ce style (2 à 5 mots, en français) à la place du code.\n';
      },
      // Réponse de l'IA → { nom, consigne } : le nom affiché est celui du site. Un nom libre est gardé tel quel.
      lire: function (nom, texte) {
        var m = /^\s*S\s?(\d+)\b/i.exec(String(nom || '')), s = m && codes[Number(m[1]) - 1];
        if (!s) return { nom: String(nom || 'Style libre'), consigne: String(texte || '') };
        var ver = version(s[2]), o = appris();
        if (o[s[2]] || ver === 2) { ficheStyle(o, s[2]).v = ver; lsSet(LS_APP, JSON.stringify(o)); }   // version servie : c'est elle que le prochain pouce note
        noter([s[2]]); return { nom: s[0], consigne: String(texte || '').trim() || consigneStyle(s, ver) };
      }
    };
  }

  window.TMPouces = { apprendre: apprendre, gouts: gouts, etatStyle: etat, versionStyle: version, rangerStyle: ranger, listesStyles: listes, consigneStyle: consigneStyle, auHasard: auHasard, html: html, image: image, valeur: valeur, poser: poser, liste: de, consigne: consigne, tirage: tirage, stylePourIA: stylePourIA };
})();
