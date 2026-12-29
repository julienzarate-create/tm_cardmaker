// ============================================================
// Point 257 (22 décembre 2026) : IMAGE D'ORIGINE de la carte. La première illustration remplacée (celle d'une carte importée ou
// déposée, jamais un dessin généré) est mise de côté : bouton « Remettre l'image d'origine » (zone à droite de la carte) et bande
// de l'Atelier d'images. Elle ne reste jamais dans les calques de la carte.
// - Rangement : IndexedDB « tm_origines », une fiche par carte de « Mes cartes ».
// - RAW : en tête, champ FACULTATIF « imageOrigine » = { url (JPEG), nom, lum, idee, prompt, sujet }. Un ancien RAW sans ce champ
//   s'ouvre comme avant ; un RAW avec ce champ s'ouvre aussi dans une version plus ancienne (champ ignoré).
// Champ facultatif du calque : _origine (l'illustration posée EST l'image d'origine).
// ============================================================
(function () {
  'use strict';
  var COTE_MAX = 2000, _db = null, vues = {}, recu = null;   // vues : fiches lues (null = aucune) ; recu : image d'un RAW qu'on vient d'ouvrir
  function E() { return window.TMErgo; }
  function carteId() { try { return window.TMCartes && TMCartes.courante ? TMCartes.courante() || '' : ''; } catch (e) { return ''; } }
  function base() {
    return _db || (_db = new Promise(function (ok, ko) {
      var r = indexedDB.open('tm_origines', 1);
      r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains('images')) r.result.createObjectStore('images', { keyPath: 'id' }); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ko(r.error); };
    }));
  }
  function bdd(mode, fn) {
    return base().then(function (d) {
      return new Promise(function (ok, ko) { var t = d.transaction('images', mode), q = fn(t.objectStore('images')); t.oncomplete = function () { ok(q && q.result); }; t.onerror = t.onabort = function () { ko(t.error); }; });
    });
  }
  function ranger(id, o) {
    vues[id] = o;
    bdd('readwrite', function (s) { return s.put(Object.assign({ id: id }, o)); }).catch(function (e) { console.warn('[TM] image d’origine non gardée :', e); if (window.TMMemoire) TMMemoire.echec(e); });
    changer();
  }
  function changer() { try { document.dispatchEvent(new CustomEvent('tm-image-origine')); } catch (e) { console.warn('[TM]', e); } }
  function valide(o) { return !!(o && typeof o === 'object' && /^data:image\//.test(o.url || '')); }
  function propre(o) { return { url: o.url, nom: String(o.nom || ''), lum: o.lum || null, idee: String(o.idee || ''), prompt: String(o.prompt || ''), sujet: Array.isArray(o.sujet) ? o.sujet : null }; }
  // Fiche de la carte affichée, lue une fois (appelé à chaque changement de carte).
  function charger() {
    var id = carteId(); if (!id) return Promise.resolve(null);
    if (recu) { var r = recu; recu = null; ranger(id, r); return Promise.resolve(r); }
    if (id in vues) return Promise.resolve(vues[id]);
    return bdd('readonly', function (s) { return s.get(id); }).then(function (o) {
      if (valide(o)) return propre(o);
      // Carte optimisée avant ce jour : l'original est dans sa fiche d'optimisation.
      return window.TMOptim ? TMOptim.fiche(id).then(function (s) { var i = s && s.original && s.original.illustration; return valide(i) ? propre(i) : null; }) : null;
    }).catch(function (e) { console.warn('[TM]', e); return null; }).then(function (o) { if (!(id in vues)) { vues[id] = o; if (o) changer(); } return vues[id]; });
  }
  // Image reçue d'un autre ordinateur (js/synchro.js).
  document.addEventListener('tm-synchro-recu', function (e) {
    e.detail.forEach(function (k) { var p = window.TMSuivi && TMSuivi.lireCle(k); if (p && p.base === 'tm_origines') { delete vues[p.cle]; if (p.cle === carteId()) charger(); } });
  });
  function lire() { if (recu) charger(); return vues[carteId()] || null; }
  function enJpeg(l, im) {
    var w = Number(l.swidth) || im.naturalWidth || im.width, h = Number(l.sheight) || im.naturalHeight || im.height, k = Math.min(1, COTE_MAX / Math.max(w, h)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high';
    g.drawImage(im, l.sx || 0, l.sy || 0, w, h, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.92);
  }
  // Appelé juste avant qu'une illustration soit remplacée. Une image déjà mise de côté n'est jamais écrasée.
  function noter() {
    var id = carteId(), l = E().artLayer(), im = l && userImageList[l.iNum];
    if (!id || !im || l._origine || l._artPrompt || l._artIdea || valide(vues[id])) return;
    var o; try { o = { url: enJpeg(l, im), nom: l.filename || l.name || '', lum: l._lum || null, idee: '', prompt: '', sujet: l._sujet || null }; } catch (e) { console.warn('[TM]', e); return; }
    charger().then(function (deja) { if (!valide(deja)) ranger(id, o); });
  }
  // L'image d'origine reprend sa place d'illustration de la carte (Ctrl+Z pour annuler).
  function remettre() {
    var id = carteId();
    return charger().then(function (o) {
      if (!valide(o)) return false;
      return new Promise(function (ok, ko) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ko(new Error('Image illisible.')); }; i.src = o.url; }).then(function (im) {
        if (id !== carteId()) return false;
        E().retirerIllustrations();
        var n = TMImport.placeArt(im, E().templateName(), 'illustration de la carte d’origine', 'entiere'), l = n && aLayers[n];
        if (!l) { drawProject(); return false; }
        l._origine = true; if (o.lum) l._lum = o.lum;
        if (o.sujet && window.TMFinitions) { l._sujet = o.sujet; TMFinitions.cadrer(l, true); }
        E().deselectAll(); drawProject(); saveToHistory(); changer();
        E().toast('Image d’origine remise sur la carte (Ctrl+Z pour annuler).');
        return true;
      });
    }).catch(function (e) { console.warn('[TM]', e); E().toast('L’image d’origine n’a pas pu être remise.'); return false; });
  }
  function posee() { var l = E() && E().artLayer ? E().artLayer() : null; return !!(l && l._origine); }
  function tete() { var o = lire(); return valide(o) ? propre(o) : null; }
  // o : champ lu dans un RAW ; rangé sur la carte affichée dès qu'elle a sa fiche.
  function depuisRaw(o) { recu = valide(o) ? propre(o) : null; if (recu) setTimeout(charger, 0); }
  // Fiches de cartes supprimées de « Mes cartes » (une fois par ouverture du site).
  function nettoyer() {
    if (!window.TMCartes) return;
    Promise.all([TMCartes.liste(), bdd('readonly', function (s) { return s.getAllKeys(); })]).then(function (r) {
      var la = {}; r[0].forEach(function (c) { la[c.id] = 1; });
      var perdues = (r[1] || []).filter(function (k) { return !la[k] && k !== carteId() && !vues[k]; });
      if (perdues.length) return bdd('readwrite', function (s) { perdues.forEach(function (k) { s.delete(k); }); });
    }).catch(function (e) { console.warn('[TM]', e); });
  }
  setTimeout(nettoyer, 9000);
  window.TMOrigine = { noter: noter, lire: lire, charger: charger, remettre: remettre, posee: posee, tete: tete, depuisRaw: depuisRaw };
})();
