// Point 688 (29 décembre 2026) : PLUSIEURS ONGLETS du site ouverts en même temps.
//  - Chaque onglet a SA carte en cours : elle est notée dans la mémoire de l'onglet (sessionStorage), gardée après F5 et après un
//    rechargement automatique de Chrome. La mémoire commune (localStorage) ne sert plus qu'à un onglet neuf : la dernière carte.
//  - Une carte n'est écrite que par UN onglet : il tient un verrou du navigateur (navigator.locks) à son nom, rendu tout seul quand
//    l'onglet change de carte, se ferme ou plante. Les autres onglets montrent la carte derrière un voile, avec « Travailler ici ».
//  - Les onglets se préviennent (BroadcastChannel) quand une carte ou une série change : js/mes-cartes.js relit alors ses listes.
// Navigateur sans verrous : chaque onglet garde sa carte, sans avertissement. Dans les coulisses (js/coulisses.js) : rien de tout ça.
(function () {
  'use strict';
  var seul = !!window.TM_COULISSES, verrous = !seul && navigator.locks && navigator.locks.request ? navigator.locks : null;
  // Un nom par chargement de page, noté sur chaque fiche écrite. crypto : ne consomme pas Math.random (essais reproductibles).
  var jeton = Array.from(crypto.getRandomValues(new Uint32Array(2))).map(function (n) { return n.toString(36); }).join('');
  var ecoute = {}, canal = null;
  function sur(genre, fn) { ecoute[genre] = fn; }
  function appeler(genre, v) { if (ecoute[genre]) return ecoute[genre](v); }

  // ---------- Mémoire de l'onglet ----------
  function lire(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  // Rend false si la valeur n'a pas pu être écrite (mémoire pleine) : l'ancienne est alors retirée, jamais laissée périmée.
  function noter(k, v) {
    try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); return true; }
    catch (e) { console.warn('[TM] mémoire de l’onglet', e); try { sessionStorage.removeItem(k); } catch (e2) { /* rien à faire */ } return false; }
  }

  // ---------- Verrous : une carte = un seul onglet qui écrit ----------
  var tenus = {};   // identifiant → { rendre } : cartes que cet onglet a le droit d'écrire
  function demander(id, options, tenu) {
    return new Promise(function (ok) {
      verrous.request('tm-carte-' + id, options, function (verrou) {
        if (!verrou || tenu.fini) { ok(!!verrou); return; }
        tenus[id] = tenu; ok(true);
        return new Promise(function (r) { tenu.rendre = r; });
      }).catch(function (e) {
        var pris = !!e && e.name === 'AbortError';
        if (!pris) { console.warn('[TM] verrous indisponibles', e); verrous = null; }   // refusés par le navigateur : comme s'il n'y en avait pas
        ok(!pris);
        if (tenus[id] === tenu && tenu.rendre) { delete tenus[id]; appeler('perdue', id); }   // pris de force par un autre onglet
      });
    });
  }
  // Attend le verrou au plus « max » ms. Rend vrai si cet onglet peut écrire la carte.
  function attendre(id, max) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, max);
    return demander(id, { signal: c.signal }, {}).then(function (ok) { clearTimeout(t); return ok; });
  }
  function prendre(id, max) {
    if (!verrous || tenus[id]) return Promise.resolve(true);
    return attendre(id, max || 250);
  }
  // Carte toute neuve : personne d'autre ne connaît son identifiant, elle est à cet onglet tout de suite.
  function neuve(id) { if (!verrous || tenus[id]) return; tenus[id] = {}; demander(id, {}, tenus[id]); }
  function rendre(id) { var t = tenus[id]; if (!t) return; delete tenus[id]; t.fini = true; if (t.rendre) { var r = t.rendre; t.rendre = null; r(); } }
  function tient(id) { return !verrous || !!tenus[id]; }
  // « Travailler ici » : l'autre onglet enregistre sa carte puis la rend ; s'il ne répond pas (onglet endormi), elle est prise de force.
  function reprendre(id) {
    if (tient(id)) return Promise.resolve(true);
    dire('ceder', id);
    return attendre(id, 3000).then(function (ok) { return ok || demander(id, { steal: true }, {}); });
  }
  // Un travail de fond fait par un seul onglet à la fois. Rend « sinon » si un autre onglet s'en occupe déjà.
  function unSeul(nom, fn, sinon) {
    if (!verrous) return Promise.resolve(fn());
    return verrous.request('tm-travail-' + nom, { ifAvailable: true }, function (v) { return v ? fn() : sinon; });
  }

  // ---------- Messages entre onglets ----------
  function dire(genre, v) { if (canal) try { canal.postMessage({ genre: genre, v: v }); } catch (e) { console.warn('[TM]', e); } }
  if (!seul && typeof BroadcastChannel === 'function') {
    canal = new BroadcastChannel('tm-onglets');
    canal.onmessage = function (ev) {
      var m = ev.data || {};
      if (m.genre === 'ceder') { if (verrous && tenus[m.v]) Promise.resolve(appeler('ceder', m.v)).then(function () { if (tenus[m.v]) { rendre(m.v); appeler('perdue', m.v); } }); }
      else if (m.genre === 'change') prevenu();
    };
  }
  // Une liste a changé ailleurs : relue une fois le calme revenu, et seulement quand l'onglet est regardé (les vignettes sont lourdes).
  var _aRelire = false, _t = null;
  function prevenu() { _aRelire = true; if (document.hidden) return; clearTimeout(_t); _t = setTimeout(relire, 250); }
  function relire() { if (!_aRelire || document.hidden) return; _aRelire = false; appeler('change'); }
  if (!seul) document.addEventListener('visibilitychange', relire);

  // ---------- Voile « ouverte dans un autre onglet » ----------
  var _v = null, _tv = null;
  function voile(titre, texte, actions) {
    clearTimeout(_tv);
    if (!titre) { if (_v) _v.classList.add('cache'); return; }
    // Un court instant d'attente : une carte seulement traversée par un travail en série ne fait pas clignoter le voile.
    _tv = setTimeout(function () {
      if (!_v) { _v = document.createElement('div'); _v.id = 'onglet-voile'; document.body.appendChild(_v); }
      _v.innerHTML = '<div class="ov-boite" role="alertdialog" aria-labelledby="ov-titre"><h3 id="ov-titre"></h3><p></p><div class="mact"></div></div>';
      _v.querySelector('h3').textContent = titre; _v.querySelector('p').textContent = texte;
      actions.forEach(function (a, i) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (i ? 'btn-g' : 'btn-p'); b.textContent = a.texte;
        b.onclick = function () { if (!i) b.disabled = true; a.fn(); }; _v.querySelector('.mact').appendChild(b);
      });
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      _v.classList.remove('cache');
    }, 200);
  }
  function voileMis() { return !!_v && !_v.classList.contains('cache'); }
  // Sous le voile, le clavier ne touche pas à la carte (l'accueil et les fenêtres ouvertes par-dessus gardent le leur).
  function clavier(e) {
    if (!voileMis() || _v.contains(e.target)) return;
    var s = document.getElementById('start-screen'); if (s && s.style.display !== 'none') return;
    if (document.querySelector('.overlay:not(.hidden)')) return;
    if (/^F\d+$/.test(e.key) || e.key === 'Tab' || ((e.ctrlKey || e.metaKey) && /^[rtwn]$/i.test(e.key))) return;
    e.stopImmediatePropagation(); e.preventDefault();
  }
  if (!seul) ['keydown', 'paste'].forEach(function (t) { window.addEventListener(t, clavier, true); });

  window.TMOnglets = { jeton: jeton, sur: sur, lire: lire, noter: noter, prendre: prendre, neuve: neuve, rendre: rendre, tient: tient, reprendre: reprendre, unSeul: unSeul,
    change: function () { dire('change'); }, voile: voile, voileMis: voileMis };
})();
