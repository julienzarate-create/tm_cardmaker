// Point 300 (23 décembre 2026) : la dictée, une seule pour tout le site (reconnaissance vocale du navigateur, gratuite ; Chrome et
// Edge). On voit toujours si le micro écoute : bouton rouge qui pulse avec « J’écoute… » et contour rouge sur le champ (css/habillage.css).
// Le micro reste ouvert jusqu'au second clic ou jusqu'à 5 secondes de silence ; coupé plus tôt par le navigateur, il est relancé.
//   TMMicro.dicter({ bouton, champ?, dire?, fin?, texte }) : texte(t) reçoit chaque phrase dictée ; dire(message, erreur) suit l'état.
//   Le même bouton une deuxième fois = arrêt. Un seul micro à la fois : en ouvrir un autre arrête le premier.
(function () {
  'use strict';
  var SILENCE_MS = 5000, REFUS_MS = 8000;
  var a = null;       // micro ouvert : { sel, bouton, champ, o, r, tSilence, tSuivi, oeil }
  var refus = null;   // dernier micro refusé, le temps de son message : { sel, bouton, texte, t }

  function moteur() { return window.SpeechRecognition || window.webkitSpeechRecognition || null; }
  // Un panneau redessiné pendant la dictée remplace son bouton : on le retrouve par son id ou son data-mic.
  function selecteur(b) { return b.id ? '#' + b.id : b.getAttribute('data-mic') ? '[data-mic="' + b.getAttribute('data-mic') + '"]' : null; }
  function vivant(e) { if (e.bouton && e.bouton.isConnected) return e.bouton; e.bouton = e.sel ? document.querySelector(e.sel) : null; return e.bouton; }
  function champDe(b) { return b && b.parentNode ? b.parentNode.querySelector('textarea, input:not([type]), input[type="text"]') : null; }
  function poser(b, etat, texte) {
    if (!b) return;
    if (!b.hasAttribute('data-mic-titre')) b.setAttribute('data-mic-titre', b.title || '');
    b.classList.toggle('on', etat === 'ecoute'); b.classList.toggle('refus', etat === 'refus');
    b.setAttribute('aria-pressed', etat === 'ecoute' ? 'true' : 'false');
    if (texte) { b.setAttribute('data-mic-etat', texte); b.setAttribute('aria-label', texte); } else { b.removeAttribute('data-mic-etat'); b.removeAttribute('aria-label'); }
    b.title = etat === 'ecoute' ? 'Clic pour arrêter (ou 5 secondes de silence)' : etat === 'refus' ? 'Clique sur l’icône à gauche de l’adresse du site, puis Micro : Autoriser' : b.getAttribute('data-mic-titre');
  }
  function peindre() {
    if (!a) return;
    var avant = a.bouton, b = vivant(a); if (!b) return;
    if (!b.classList.contains('on')) poser(b, 'ecoute', 'J’écoute…');
    var c = a.o.champ && a.o.champ.isConnected ? a.o.champ : champDe(b);
    if (c !== a.champ || avant !== b) { if (a.champ) a.champ.classList.remove('mic-champ'); a.champ = c; }
    if (c) c.classList.add('mic-champ');
  }
  function dire(o, m, err) { if (o.dire) try { o.dire(m, err); } catch (e) { console.warn('[TM]', e); } }
  function arreter(msg) {
    var x = a; if (!x) return; a = null;
    clearTimeout(x.tSilence); clearInterval(x.tSuivi); if (x.oeil) x.oeil.disconnect();
    if (x.r) try { x.r.stop(); } catch (e) { console.warn('[TM]', e); }
    poser(vivant(x), 'repos'); if (x.champ) x.champ.classList.remove('mic-champ');
    if (msg) dire(x.o, msg);
    if (x.o.fin) x.o.fin();
  }
  function finRefus() { if (!refus) return; clearTimeout(refus.t); poser(vivant(refus), 'repos'); refus = null; }
  function refuser(o, texte, conseil) {
    arreter(); finRefus();
    refus = { sel: selecteur(o.bouton), bouton: o.bouton, texte: texte }; poser(vivant(refus), 'refus', texte);
    refus.t = setTimeout(finRefus, REFUS_MS);
    dire(o, texte + ' : ' + conseil, true);
  }
  function silence() { clearTimeout(a.tSilence); a.tSilence = setTimeout(function () { arreter('Arrêt après 5 secondes de silence : texte noté.'); }, SILENCE_MS); }

  function dicter(o) {
    var R = moteur(), b = o.bouton, meme = a && vivant(a) === b;
    if (a) { arreter('Texte noté.'); if (meme) return; }
    finRefus();
    if (!R) { refuser(o, 'Micro indisponible', 'la dictée marche dans Chrome et Edge.'); return; }
    a = { sel: selecteur(b), bouton: b, champ: null, o: o, r: null };
    var moi = a;
    peindre();
    moi.oeil = new MutationObserver(peindre); moi.oeil.observe(document.body, { childList: true, subtree: true });
    // Fenêtre fermée ou bouton disparu : le micro ne reste pas ouvert sans qu'on le voie.
    moi.tSuivi = setInterval(function () { var v = vivant(moi); if (!v || !v.offsetParent && getComputedStyle(v).position !== 'fixed') arreter(); }, 500);
    dire(o, 'J’écoute… (reclique sur le micro pour arrêter ; arrêt tout seul après 5 secondes de silence)');
    silence(); ouvrir();
    function ouvrir() {
      var r = new R(); r.lang = 'fr-FR'; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1; moi.r = r;
      r.onresult = function (e) {
        if (a !== moi) return;
        silence();   // on parle encore : le compte des 5 secondes repart de zéro
        var t = ''; for (var i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) t += e.results[i][0].transcript;
        t = t.trim(); if (t) { o.texte(t); document.dispatchEvent(new CustomEvent('tm-dictee', { detail: { texte: t, bouton: vivant(moi) || b } })); }   // point 723 : journal d'apprentissage
      };
      r.onerror = function (e) {
        if (a !== moi) return;
        var k = e && e.error;
        if (k === 'not-allowed' || k === 'service-not-allowed') refuser(o, 'Micro non autorisé', 'clique sur l’icône à gauche de l’adresse du site, puis Micro : Autoriser.');
        else if (k === 'audio-capture') refuser(o, 'Micro introuvable', 'vérifie qu’un micro est branché.');
        // « no-speech », « aborted », « network » : le navigateur a coupé ; on relance dans onend tant qu'on n'a pas fini.
      };
      r.onend = function () { if (a !== moi || moi.r !== r) return; try { ouvrir(); } catch (e2) { arreter('Dictée interrompue.'); } };
      try { r.start(); } catch (e) { refuser(o, 'Micro indisponible', 'impossible de l’ouvrir.'); }
    }
  }
  // Ajoute une phrase dictée à la fin d'un champ (et prévient la page, comme si on l'avait tapée).
  function ajouter(champ, t) { champ.value = (champ.value.trim() ? champ.value.trim() + ' ' : '') + t; champ.dispatchEvent(new Event('input', { bubbles: true })); }

  window.TMMicro = { possible: function () { return !!moteur(); }, dicter: dicter, arreter: arreter, ajouter: ajouter, actif: function () { return a ? vivant(a) : null; } };
})();
