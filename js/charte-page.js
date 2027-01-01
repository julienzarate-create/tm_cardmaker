// ============================================================
// Points 745 et 750 (31 décembre 2026) : onglet « Ma charte » de ⚙️ Paramètres.
//  - 750 : les cinq parties de la charte de création (Image, Titre, Texte d'ambiance, Texte de règle, Références), à lire et à modifier.
//    Chaque frappe est gardée dans ce navigateur (TMCharte, js/outils.js) et part à l'IA dès la demande suivante. « Revenir à la version
//    d'origine » par partie, et pour toute la charte. Une partie vidée n'est plus envoyée ; au-delà de TMCharte.MAX caractères, la fin n'est
//    pas envoyée : c'est écrit sous la partie, et aucune demande ne casse.
//  - 745 : les styles d'image appris par les pouces (TMPouces, js/pouces.js) : « Aimés », « À retenter autrement », « Rares », avec une croix
//    pour oublier un style et un menu pour en ranger un à la main.
// Rien ici ne touche aux cartes ni aux RAW.
// ============================================================
(function () {
  'use strict';
  function el(id) { return document.getElementById(id); }
  var AIDE = { image: 'Ce que l’IA doit montrer, et ce qu’elle doit écarter avant de dessiner.', titre: 'Comment un titre se trouve, avec tes exemples aimés et refusés.',
    ambiance: 'Le ton, la longueur, et ce qu’un texte d’ambiance ne fait jamais.', regle: 'Les tournures du texte de règle (« Écrire les textes », « Clarté du texte », générateur).',
    references: 'Quelles références sont bienvenues, et jusqu’où va un clin d’œil.' };
  var LISTES = [['aime', 'Aimés', 'reviennent souvent : sur 4 images, 2 partent de cette liste (pas toujours les mêmes).'],
    ['autre', 'À retenter autrement', 'un pouce rouge : le style reviendra plus tard, dessiné d’une autre façon.'],
    ['rare', 'Rares', 'deux pouces rouges : jamais bloqués, retentés de temps en temps. Un pouce vert les relance.']];
  function etatDe(k) {
    var t = TMCharte.lire(k), n = t.trim().length;
    if (!n) return ['vide', 'Partie vide : l’IA ne reçoit plus aucune règle pour cette partie (ses demandes marchent quand même).'];
    if (n > TMCharte.MAX) return ['long', n + ' caractères : seuls les ' + TMCharte.MAX + ' premiers partent à l’IA. Raccourcis cette partie.'];
    return [TMCharte.modifiee(k) ? 'modif' : 'origine', (TMCharte.modifiee(k) ? 'Modifiée par toi' : 'Version d’origine') + ' · ' + n + ' caractères sur ' + TMCharte.MAX + ' au plus'];
  }
  function majEtat(k) {
    var e = etatDe(k), d = el('charte-etat-' + k), b = el('charte-origine-' + k); if (!d) return;
    d.textContent = e[1]; d.className = 'smod-label charte-etat ' + e[0]; if (b) b.disabled = !TMCharte.modifiee(k);
  }
  function charte() {
    return '<div class="smod-section" id="charte-section"><div class="smod-section-title">Ma charte de création</div>' +
      '<div class="smod-label">Ce sont tes règles. Elles partent à l’IA à chaque demande de titre, de texte d’ambiance, d’image ou de texte de règle : « Optimiser cette carte », « Proposition suivante », colonne Écriture, Atelier d’images, générateur, avis. ' +
      'Modifie-les librement : chaque changement est gardé tout de suite dans ce navigateur et vaut dès la demande suivante. Les propositions déjà prêtes ne changent pas.</div>' +
      TMCharte.SECTIONS.map(function (s) {
        return '<div class="charte-partie"><div class="charte-nom">' + esc(s[1]) + '</div><div class="smod-label">' + AIDE[s[0]] + '</div>' +
          '<div class="charte-mic"><textarea class="as-in charte-texte" id="charte-texte-' + s[0] + '" data-charte="' + s[0] + '" rows="9" spellcheck="true" aria-label="Charte : ' + esc(s[1]) + '"></textarea>' +
          (window.TMMicro && TMMicro.possible() ? '<button type="button" class="as-mic" data-charte-mic="' + s[0] + '" title="Dicter une règle : elle s’ajoute à la fin de cette partie. Clic pour parler, reclic pour arrêter.">🎤</button>' : '') + '</div>' +
          '<div class="charte-pied"><div class="smod-label charte-etat" id="charte-etat-' + s[0] + '"></div>' +
          '<button type="button" class="btn btn-g" id="charte-origine-' + s[0] + '" data-charte-origine="' + s[0] + '" title="Remet le texte d’origine de cette partie. Ton texte actuel est perdu.">Revenir à la version d’origine</button></div></div>';
      }).join('') +
      '<div class="charte-pied"><button type="button" class="btn btn-g" id="charte-origine-tout" title="Remet le texte d’origine des cinq parties.">Remettre toute la charte à la version d’origine</button></div></div>';
  }
  function styles() {
    var L = window.TMPouces && TMPouces.listesStyles ? TMPouces.listesStyles() : null; if (!L) return '';
    var libres = L.libres.filter(function (x) { return x.hasard; });
    return '<div class="smod-section" id="styles-appris-section"><div class="smod-section-title">Styles d’image appris</div>' +
      '<div class="smod-label">Le site retient tes pouces sur les images, pour toutes les cartes. Aucun style n’est jamais bloqué. Les styles enfantins, les jouets et les jeux vidéo en 3D ne viennent jamais au hasard : tu les choisis à la main dans l’Atelier d’images.</div>' +
      LISTES.map(function (l) {
        var liste = L[l[0]];
        return '<div class="charte-partie"><div class="charte-nom">' + l[1] + ' (' + liste.length + ')</div><div class="smod-label">' + l[2] + '</div><div class="charte-puces" id="styles-' + l[0] + '">' +
          (liste.length ? liste.map(function (x) { return '<span class="charte-puce">' + esc(x.nom) + '<button type="button" data-style-oublier="' + esc(x.id) + '" title="Retirer « ' + esc(x.nom) + ' » de cette liste : il redevient un style jamais noté." aria-label="Retirer ' + esc(x.nom) + '">✕</button></span>'; }).join('') : '<span class="smod-label">Aucun pour le moment.</span>') + '</div></div>';
      }).join('') +
      '<div class="charte-pied charte-ajout"><select class="as-in" id="styles-choix" aria-label="Style à ranger">' + libres.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.nom) + '</option>'; }).join('') + '</select>' +
      '<select class="as-in" id="styles-liste" aria-label="Liste">' + LISTES.map(function (l) { return '<option value="' + l[0] + '">' + l[1] + '</option>'; }).join('') + '</select>' +
      '<button type="button" class="btn btn-g" id="styles-ranger">Ranger ce style</button></div></div>';
  }
  // Point 777 : corrections d'image gardées (TMCorrections, js/outils.js), avec une croix pour en oublier une.
  function corrections() {
    var l = window.TMCorrections ? TMCorrections.gardees() : [], cartes = {}; l.forEach(function (x) { cartes[x.c] = 1; });
    return '<div class="smod-section" id="corrections-section"><div class="smod-section-title">Corrections d’image retenues</div>' +
      '<div class="smod-label">Quand tu corriges une image dans « Modifier l’illustration » et que tu valides la carte avec l’image corrigée, le site retient ta phrase. Dès que deux cartes au moins en ont, les ' + TMCorrections.ENVOI + ' dernières partent à l’IA avec la partie Image : elle applique d’office celles qui se répètent. Une croix en oublie une.</div>' +
      '<div class="charte-puces" id="corrections-liste">' + (l.length ? l.slice().reverse().map(function (x) { return '<span class="charte-puce">' + esc(x.t) + '<button type="button" data-correction-oublier="' + x.d + '" title="Oublier cette correction : elle ne sera plus envoyée." aria-label="Oublier cette correction">✕</button></span>'; }).join('') : '<span class="smod-label">Aucune pour le moment.</span>') + '</div>' +
      (l.length && Object.keys(cartes).length < 2 ? '<div class="smod-label">Elles viennent toutes de la même carte : rien n’est encore envoyé.</div>' : '') + '</div>';
  }
  function rendreCorrections() { var s = el('corrections-section'); if (!s) return; var d = document.createElement('div'); d.innerHTML = corrections(); if (d.firstChild) s.replaceWith(d.firstChild); }
  function rendreStyles() { var s = el('styles-appris-section'); if (!s) return; var d = document.createElement('div'); d.innerHTML = styles(); if (d.firstChild) s.replaceWith(d.firstChild); }
  function remplir() {
    TMCharte.SECTIONS.forEach(function (s) { var t = el('charte-texte-' + s[0]); if (t && document.activeElement !== t) t.value = TMCharte.lire(s[0]); majEtat(s[0]); });
  }
  function ouvrir() {
    var host = el('stab-charte'); if (!host) return;
    if (!el('charte-section')) {
      host.innerHTML = charte() + corrections() + styles();
      host.addEventListener('input', function (ev) { var k = ev.target.getAttribute && ev.target.getAttribute('data-charte'); if (!k) return; TMCharte.ecrire(k, ev.target.value); majEtat(k); });
      host.addEventListener('click', function (ev) {
        var b = ev.target.closest && ev.target.closest('button'); if (!b) return;
        var k = b.getAttribute('data-charte-origine'), o = b.getAttribute('data-style-oublier'), co = b.getAttribute('data-correction-oublier');
        if (co) { TMCorrections.oublier(Number(co)); rendreCorrections(); return; }
        var mic = b.getAttribute('data-charte-mic');   // point 766 : la phrase dictée s'ajoute sur une nouvelle ligne, et elle est gardée comme une frappe
        if (mic) { TMAssist.dicter(b, function (t) { var z = el('charte-texte-' + mic); if (!z) return; z.value = z.value.replace(/\s+$/, '') + (z.value.trim() ? '\n' : '') + '- ' + t.charAt(0).toUpperCase() + t.slice(1); z.dispatchEvent(new Event('input', { bubbles: true })); z.scrollTop = z.scrollHeight; }); return; }
        if (k) { TMCharte.ecrire(k, null); el('charte-texte-' + k).value = TMCharte.lire(k); majEtat(k); }
        else if (b.id === 'charte-origine-tout') TMDialogue.confirmer('Remettre les cinq parties de la charte à leur version d’origine ? Tes modifications seront perdues.', { oui: 'Remettre la version d’origine', danger: true }).then(function (ok) { if (ok) { TMCharte.origine(); remplir(); } });
        else if (o) { TMPouces.rangerStyle(o, ''); rendreStyles(); }
        else if (b.id === 'styles-ranger' && el('styles-choix').value) { TMPouces.rangerStyle(el('styles-choix').value, el('styles-liste').value); rendreStyles(); }
      });
      document.addEventListener('tm-styles-appris', function () { if (el('stab-charte').style.display !== 'none') rendreStyles(); });
    } else { rendreStyles(); rendreCorrections(); }
    remplir();
  }
  window.TMChartePage = { ouvrir: ouvrir };
})();
