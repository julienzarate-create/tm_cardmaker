// Points 275 et 276 (16 décembre, Julien) : icônes inconnues vues à l'import d'une carte.
//  - 275 : dans l'encadré rouge du calque (« ❓ Icône inconnue » / « 🆕 Icône à ajouter au site »), bouton
//    « 💾 Télécharger l'icône » : le morceau découpé de la carte d'origine, en PNG, nommé d'après ce que Claude a vu ;
//  - 276 : chaque icône inconnue détectée est gardée toute seule dans la mémoire du navigateur (IndexedDB
//    « tm_icones_inconnues », comme « Mes cartes » : elle survit à F5 et à la fermeture du site, pas au nettoyage des
//    données du site). Écran « 🆕 Icônes à ajouter au site » (accueil, et lien dans l'encadré rouge) : cases à cocher,
//    « Télécharger la sélection » (un seul ZIP, avec un fichier texte qui décrit chaque icône), « Supprimer la sélection ».
//    Une icône remplacée par un élément du site (clic dans la barre de gauche) n'était pas inconnue : elle quitte la liste.
// Rien n'est envoyé sur internet. Aucune clé d'élément ni de sauvegarde n'est touchée (fichiers RAW inchangés).
// Fichier fermé : n'expose que TMIconesInconnues.
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(m) { if (window.TMErgo && TMErgo.toast) TMErgo.toast(m); }

  // ---------- Mémoire du navigateur ----------
  var _db = null;
  function base() {
    if (_db) return _db;
    _db = new Promise(function (ok, ko) {
      if (!window.indexedDB) { ko(new Error('Mémoire du navigateur indisponible')); return; }
      var r = indexedDB.open('tm_icones_inconnues', 1);
      r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains('icones')) r.result.createObjectStore('icones', { keyPath: 'id' }); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ko(r.error); };
    });
    _db.catch(function (e) { console.warn('Icônes inconnues : mémoire indisponible', e); });
    return _db;
  }
  function tx(mode, fn) {
    return base().then(function (d) {
      return new Promise(function (ok, ko) { var t = d.transaction('icones', mode), o = {}; t.oncomplete = function () { ok(o.v); }; t.onerror = function () { ko(t.error); }; fn(t.objectStore('icones'), o); });
    });
  }
  function liste() { return tx('readonly', function (s, o) { var q = s.getAll(); q.onsuccess = function () { o.v = (q.result || []).sort(function (a, b) { return b.date - a.date || (a.n || 0) - (b.n || 0); }); }; }); }
  function ajouter(e) { if (!e || !e.id || !e.img) return Promise.resolve(); return tx('readwrite', function (s) { s.put(e); }).catch(function () {}); }
  function retirer(id) { return tx('readwrite', function (s) { s.delete(id); }).catch(function () {}); }

  // ---------- Noms de fichiers ----------
  function slug(t) {
    return String(t || 'icone').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'icone';
  }
  function nomPng(e, k) { return (k != null ? String(k + 1).padStart(2, '0') + '_' : '') + 'ICONE_' + slug(e.quoi) + '.png'; }
  function octetsDe(url) {
    var b = atob(String(url).split(',')[1] || ''), o = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) o[i] = b.charCodeAt(i);
    return o;
  }
  function telecharger(blob, nom) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function description(e) {
    return 'Claude a vu : ' + (e.quoi || 'icône inconnue') + (e.zone ? ' (' + e.zone + ')' : '') + (e.carte ? ' — carte « ' + e.carte + ' »' : '') +
      (e.date ? ' — importée le ' + new Date(e.date).toLocaleString('fr-FR') : '');
  }
  // Point 275 : une seule icône (canvas découpé à l'import), téléchargée en PNG.
  function telechargerUne(canvas, info) {
    // Point 74 (habillage 5) : une image <img> (carte rouverte) n'a pas toBlob : elle est recopiée sur une toile.
    if (canvas && typeof canvas.toBlob !== 'function' && window.TMImport && TMImport.enCanevas) canvas = TMImport.enCanevas(canvas);
    try { canvas.toBlob(function (b) { if (b) telecharger(b, nomPng(info)); }, 'image/png'); toast('Icône téléchargée : dépose le fichier dans le fil pour qu’on l’ajoute au site.'); }
    catch (e) { toast('Téléchargement impossible : ' + ((e && e.message) || e)); }
  }

  // ---------- Écran « 🆕 Icônes à ajouter au site » ----------
  var ST = { list: [], coche: {} };
  function bati() {
    if ($('ii-overlay')) return;
    var o = document.createElement('div'); o.id = 'ii-overlay'; o.className = 'overlay hidden';
    o.innerHTML = '<div class="modal"><h3>Icônes à ajouter au site</h3><div id="ii-body"></div>' +
      '<div class="mact"><button class="btn btn-p" type="button" id="ii-close">Fermer</button></div></div>';
    document.body.appendChild(o);
    var css = document.createElement('style');
    css.textContent = '#ii-overlay .modal { width: min(860px, 96vw); max-height: 92vh; overflow-y: auto; }' +
      '.ii-bar { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin: 6px 0 10px; } .ii-bar .btn { margin: 0; }' +
      '.ii-list { display: flex; flex-direction: column; gap: 6px; } .ii-row { display: flex; gap: 10px; align-items: center; padding: 6px 8px; border: 1px solid var(--border); border-radius: 6px; cursor: pointer; }' +
      '.ii-row.on { border-color: var(--gold); background: rgba(240,190,80,.08); } .ii-row input { width: auto; margin: 0; }' +
      '.ii-row img { width: 64px; height: 64px; object-fit: contain; border-radius: 4px; background: #fff; flex: 0 0 auto; }' +
      '.ii-row .ii-t { flex: 1; font-size: 12px; line-height: 1.4; } .ii-row .ii-t b { font-size: 13px; } .ii-muted { color: var(--muted); font-size: 12px; }';
    document.head.appendChild(css);
    $('ii-close').onclick = function () { o.classList.add('hidden'); };
  }
  function ouvrir() {
    bati(); $('ii-overlay').classList.remove('hidden');
    $('ii-body').innerHTML = '<div class="ii-muted">Lecture…</div>';
    liste().then(function (l) { ST.list = l || []; var c = {}; ST.list.forEach(function (e) { if (ST.coche[e.id]) c[e.id] = true; }); ST.coche = c; rendre(); },
      function (e) { $('ii-body').innerHTML = '<div class="ic-err">Mémoire du navigateur indisponible : ' + esc((e && e.message) || e) + '</div>'; });
  }
  function choisies() { return ST.list.filter(function (e) { return ST.coche[e.id]; }); }
  function rendre() {
    var B = $('ii-body'); if (!B) return;
    var n = choisies().length, h = '<p class="ii-muted">Toutes les icônes que l’import n’a pas reconnues sont gardées ici, dans ce navigateur. Coche celles à envoyer, télécharge-les en un seul ZIP et dépose-le dans le fil : elles seront ajoutées au site. Supprime celles que tu ne veux pas garder.</p>';
    if (!ST.list.length) { B.innerHTML = h + '<p>Aucune icône inconnue pour l’instant : elles arrivent ici toutes seules quand tu importes une carte.</p>'; return; }
    h += '<div class="ii-bar"><button class="btn btn-g" type="button" id="ii-all">' + (n === ST.list.length ? 'Tout décocher' : 'Tout cocher') + '</button>' +
      '<button class="btn btn-p" type="button" id="ii-zip"' + (n ? '' : ' disabled') + '>💾 Télécharger la sélection (' + n + ')</button>' +
      '<button class="btn btn-g" type="button" id="ii-del"' + (n ? '' : ' disabled') + '>🗑️ Supprimer la sélection (' + n + ')</button>' +
      '<span class="ii-muted">' + ST.list.length + ' icône' + (ST.list.length > 1 ? 's' : '') + ' gardée' + (ST.list.length > 1 ? 's' : '') + '</span></div>';
    h += '<div class="ii-list">' + ST.list.map(function (e) {
      var on = !!ST.coche[e.id];
      return '<label class="ii-row' + (on ? ' on' : '') + '"><input type="checkbox" data-ii="' + esc(e.id) + '"' + (on ? ' checked' : '') + '><img src="' + esc(e.img) + '" alt="">' +
        '<span class="ii-t"><b>' + esc(e.quoi || 'Icône inconnue') + '</b>' + (e.ok ? ' · <span style="color:#7fd17f">confirmée inconnue</span>' : '') + '<br>' +
        '<span class="ii-muted">' + esc((e.zone ? e.zone + ' · ' : '') + (e.carte ? 'carte « ' + e.carte + ' » · ' : '') + (e.date ? new Date(e.date).toLocaleString('fr-FR') : '')) + '</span></span></label>';
    }).join('') + '</div>';
    B.innerHTML = h;
    B.querySelectorAll('[data-ii]').forEach(function (c) { c.onchange = function () { ST.coche[c.getAttribute('data-ii')] = c.checked; rendre(); }; });
    $('ii-all').onclick = function () { var tous = choisies().length === ST.list.length; ST.coche = {}; if (!tous) ST.list.forEach(function (e) { ST.coche[e.id] = true; }); rendre(); };
    $('ii-zip').onclick = function () { zipSelection(); };
    $('ii-del').onclick = function () { supprimerSelection(); };
  }
  function zipSelection() {
    var l = choisies(); if (!l.length) return;
    if (!window.TMCartes || !TMCartes.zip) { toast('Export ZIP indisponible.'); return; }
    var f = l.map(function (e, k) { return { nom: nomPng(e, k), octets: octetsDe(e.img) }; });
    var txt = l.map(function (e, k) { return nomPng(e, k) + ' : ' + description(e); }).join('\r\n') + '\r\n';
    f.push({ nom: 'ICONES_DESCRIPTION.txt', octets: new TextEncoder().encode(txt) });
    telecharger(TMCartes.zip(f), 'ICONES_INCONNUES.zip');
    toast(l.length + ' icône' + (l.length > 1 ? 's' : '') + ' téléchargée' + (l.length > 1 ? 's' : '') + ' (ICONES_INCONNUES.zip) : dépose ce fichier dans le fil.');
  }
  function supprimerSelection() {
    var l = choisies(); if (!l.length) return;
    var go = function () { Promise.all(l.map(function (e) { return retirer(e.id); })).then(function () { ST.coche = {}; ouvrir(); }); };
    var q = 'Supprimer ' + l.length + ' icône' + (l.length > 1 ? 's' : '') + ' de la liste ? (Les cartes ne changent pas.)';
    if (window.TMDialogue && TMDialogue.confirmer) TMDialogue.confirmer(q).then(function (ok) { if (ok) go(); }); else go();
  }
  // Une icône confirmée inconnue (« ✓ Elle est vraiment inconnue ») est marquée dans la liste.
  function confirmer(id) {
    return tx('readwrite', function (s) { var q = s.get(id); q.onsuccess = function () { if (q.result) { q.result.ok = true; s.put(q.result); } }; }).catch(function () {});
  }

  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.ii-open'); if (b) { e.preventDefault(); ouvrir(); } });

  window.TMIconesInconnues = { ajouter: ajouter, retirer: retirer, confirmer: confirmer, liste: liste, ouvrir: ouvrir, telechargerUne: telechargerUne, nomPng: nomPng };
})();
