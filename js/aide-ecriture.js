// ============================================================
// Lot 7 : colonne d'aide à droite des calques, onglets « ⚖️ Équilibrage » (calcul local, sans IA)
// et « ✍️ Écriture » (titres et textes d'ambiance par Claude, illustrations par OpenAI).
// ============================================================
(function () {
var E = window.TMErgo;
function jget(k, d) { try { var v = JSON.parse(lsGet(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
function fr(v) { return String(Math.round(v * 100) / 100).replace('.', ','); }
function S() { return window.TMImport && window.TMImport.shared; }
function TB() { return window.TMBalance; }

// ---------- Styles ----------
var css = document.createElement('style');
css.textContent = [
  '#assist-panel { background: var(--navy); border: 1px solid var(--border); border-radius: 8px; padding: 10px 11px; width: 330px; flex: 0 0 330px; margin-left: 8px;',
  '  max-height: calc(100vh - 40px); overflow-y: auto; position: sticky; top: 18px; font-size: 12.5px; color: var(--text); word-break: break-word; }',
  '#cmcanvas { max-width: calc(100vw - var(--sidebar) - 660px) !important; }',
  '@media (max-width: 900px) { #assist-panel { width: 100%; flex: 1 1 100%; position: static; margin: 10px 0 0; max-height: none; } #cmcanvas { max-width: 100% !important; } }',
  '.as-tabs { display: flex; gap: 4px; margin: 0 36px 9px 0; border-bottom: 1px solid var(--border); padding-bottom: 7px; }',
  '.as-tab { flex: 1; background: var(--panel); border: 1px solid var(--border); color: var(--muted); border-radius: 6px; padding: 6px 4px; cursor: pointer; font-weight: 700; font-size: 12px; }',
  '.as-tab.on { color: var(--gold); border-color: var(--gold); background: rgba(232,180,60,0.08); }',
  '.as-v { border-radius: 6px; padding: 7px 9px; margin-bottom: 7px; font-weight: 700; font-size: 14px; }',
  '.as-v-ok { background: rgba(60,170,90,0.18); border: 1px solid #3caa5a; color: #8fe0a6; }',
  '.as-v-warn { background: rgba(230,160,40,0.16); border: 1px solid #e6a028; color: #ffcf7a; }',
  '.as-v-bad { background: rgba(220,60,50,0.16); border: 1px solid #dc3c32; color: #ff9a92; }',
  '.as-v-none { background: rgba(255,255,255,0.05); border: 1px solid var(--border); color: var(--text); }',
  '.as-gauge { position: relative; height: 12px; border-radius: 6px; margin: 4px 0 2px; background: linear-gradient(90deg,#dc3c32 0%,#e6a028 25%,#3caa5a 42%,#3caa5a 58%,#e6a028 75%,#dc3c32 100%); }',
  '.as-gauge i { position: absolute; top: -4px; width: 4px; height: 20px; background: #fff; border-radius: 2px; box-shadow: 0 0 4px #000; transform: translateX(-2px); }',
  '.as-glab { display: flex; justify-content: space-between; font-size: 10px; color: var(--muted); margin-bottom: 6px; }',
  '.as-big { font-size: 13px; margin: 4px 0 6px; } .as-big b { color: var(--gold); }',
  '.as-tab2 { width: 100%; border-collapse: collapse; margin: 4px 0 6px; } .as-tab2 td { padding: 2px 3px; border-bottom: 1px solid rgba(255,255,255,0.06); vertical-align: top; }',
  '.as-tab2 td.n { text-align: right; white-space: nowrap; } .as-muted { color: var(--muted); font-size: 11px; }',
  '.as-sec { margin: 8px 0 4px; font-size: 10px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: var(--gold); }',
  '.as-warn { color: #ffcf7a; font-size: 11.5px; margin: 3px 0; }',
  '.as-btn { background: rgba(193,68,14,0.35); border: 1px solid var(--rust); color: var(--text); border-radius: 5px; padding: 4px 8px; cursor: pointer; font-size: 12px; margin: 2px 2px 2px 0; }',
  '.as-btn:hover { background: rgba(232,101,26,0.55); } .as-btn:disabled { opacity: 0.45; cursor: default; }',
  '.as-btn.alt { background: var(--panel); border-color: var(--border); }',
  '.as-sug { display: block; width: 100%; text-align: left; } .as-sug small { color: var(--muted); }',
  '.as-step { display: inline-flex; align-items: center; gap: 4px; margin: 2px 0; } .as-step button { width: 22px; padding: 1px 0; }',
  '.as-sims { margin: 2px 0 4px; } .as-sim { padding: 2px 0; font-size: 12px; } .as-sim a { color: var(--gold); text-decoration: none; } .as-sim a:hover { text-decoration: underline; }',
  '.as-auto { display: inline-flex; align-items: center; gap: 3px; margin-left: 6px; font-size: 11.5px; color: var(--muted); cursor: pointer; } .as-auto input { margin: 0; }',
  '.as-prop { display: flex; gap: 5px; align-items: flex-start; padding: 4px 3px; border-bottom: 1px solid rgba(255,255,255,0.06); }',
  '.as-prop .t { flex: 1; cursor: pointer; } .as-prop .t:hover { color: var(--gold); }',
  '.as-hint { display: flex; gap: 4px; margin: 2px 0 6px; } .as-hint .as-in { flex: 1; min-width: 0; font-size: 12px; }',
  '.as-mic { background: #2a2f40; border: 1px solid var(--border); border-radius: 6px; cursor: pointer; padding: 0 7px; font-size: 14px; } .as-mic.on { background: #c0392b; }',
  '.as-flen { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; margin: 0 0 6px; font-size: 12px; color: var(--muted); } .as-flen .as-btn { width: auto; margin: 0; padding: 3px 8px; font-size: 11.5px; } .as-flen .as-btn.on { border-color: var(--gold); color: var(--gold); }',
  '.as-angle { color: var(--gold); font-weight: 600; }',
  '.as-restyle { font-size: 10.5px; padding: 2px 5px; margin-top: 3px; }',
  '.as-prop .as-var { flex: 0 0 auto; padding: 1px 5px; margin: 0; font-size: 12px; }',
  '.as-gal { position: relative; } .as-gal .del { position: absolute; top: 4px; right: 4px; background: #000a; color: #fff; border: 1px solid var(--border); border-radius: 4px; cursor: pointer; font-size: 11px; padding: 0 5px; } .as-gal .del.ref { right: 30px; }',
  '.as-prop .lk { cursor: pointer; background: none; border: none; font-size: 13px; padding: 0 2px; opacity: 0.45; } .as-prop .lk.on { opacity: 1; }',
  '.as-title { font-family: Prototype, sans-serif; font-size: 14px; letter-spacing: 0.02em; }',
  '.as-flav { font-family: Pagella, serif; font-style: italic; font-weight: bold; }',
  '.as-chip { display: inline-block; font-size: 10px; padding: 0 5px; border-radius: 8px; border: 1px solid var(--border); color: var(--muted); margin-left: 4px; font-style: normal; font-family: Roboto, sans-serif; font-weight: normal; }',
  '.as-chip.ok { color: #8fe0a6; border-color: #3caa5a; } .as-chip.ko { color: #ffcf7a; border-color: #e6a028; }',
  '.as-in { width: 100%; background: var(--panel); border: 1px solid var(--border); color: var(--text); border-radius: 4px; padding: 4px 6px; font-size: 12px; margin: 2px 0 4px; }',
  '.as-status { font-size: 11.5px; margin: 4px 0; color: var(--muted); } .as-status.err { color: #ff9a92; }',
  '.as-imgs { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin: 6px 0; }',
  '.as-img { border: 1px solid var(--border); border-radius: 5px; padding: 3px; background: var(--panel); font-size: 10.5px; }',
  '.as-img img { width: 100%; display: block; border-radius: 3px; cursor: pointer; } .as-img .ph { height: 92px; display: flex; align-items: center; justify-content: center; color: var(--muted); text-align: center; }',
  '.as-img b { color: var(--gold); }',
  '.as-logo img, .atl-damier { background-color: #fff; background-image: linear-gradient(45deg, #d6d6d6 25%, transparent 25%, transparent 75%, #d6d6d6 75%), linear-gradient(45deg, #d6d6d6 25%, transparent 25%, transparent 75%, #d6d6d6 75%); background-size: 16px 16px; background-position: 0 0, 8px 8px; }',
  '#assist-panel details summary { cursor: pointer; color: var(--muted); font-size: 11.5px; margin: 4px 0; }'
].join('\n');
document.head.appendChild(css);

// ---------- Colonne ----------
var panel = document.createElement('div');
panel.id = 'assist-panel';
panel.innerHTML = '<div class="as-tabs"><button class="as-tab on" data-t="bal">⚖️ Équilibrage</button><button class="as-tab" data-t="wri">✍️ Écriture</button></div>' +
  '<div id="as-bal"></div><div id="as-wri" style="display:none"></div>';
function mount() {
  var area = $('canvas-area'); if (!area || $('assist-panel')) return;
  var far = $('resize-far-right');
  if (far && far.parentNode === area) area.insertBefore(panel, far.nextSibling); else area.appendChild(panel);
  panel.querySelectorAll('.as-tab').forEach(function (b) { b.onclick = function () { setTab(b.getAttribute('data-t')); }; });
  setTab(lsGet('tm_assist_tab') === 'wri' ? 'wri' : 'bal');
  setInterval(tick, 800);
}
var tab = 'bal';
function setTab(t) {
  tab = t; lsSet('tm_assist_tab', t);
  panel.querySelectorAll('.as-tab').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-t') === t); });
  $('as-bal').style.display = t === 'bal' ? '' : 'none';
  $('as-wri').style.display = t === 'wri' ? '' : 'none';
  if (t === 'bal') { lastSig = ''; tick(); } else renderWriting();
}

// ============================================================
// ⚖️ Équilibrage en direct
// ============================================================
var lastSig = '', bal = { uses: null, count: null, adj: {}, input: null, calc: null };
function tick() {
  if (!E || !E.balanceInput || !TB()) return;
  // Point 6 (13 décembre) : la valeur d'un PV revient à 5 quand on change de carte (nouvelle carte, projet ouvert…).
  var base = window.aLayers && aLayers.dragdropdiv0;
  if (base && bal.base !== base && !(bal.base && bal.cid && base._cid === bal.cid)) { bal.base = base; bal.cid = base._cid; delete bal.adj.vp; bal.count = null; }
  if (tab !== 'bal') return;
  if (document.hidden || bal.dragging) return;
  var inp;
  try { inp = E.balanceInput(); } catch (e) { $('as-bal').innerHTML = '<div class="as-status err">Lecture de la carte impossible : ' + esc(e.message || e) + '</div>'; return; }
  var bg = TB().bgState ? JSON.stringify(TB().bgState()) : '';
  var sig = JSON.stringify(inp) + '|' + bg + '|' + bal.uses + '|' + bal.count + '|' + JSON.stringify(bal.adj) + '|' + (lsGet('tm_eq_valeurs_perso') || '') + '|' + (lsGet('tm_depenses_api') || '').length;
  if (sig === lastSig) return;
  lastSig = sig;
  renderBalance(inp);
}
// Les éléments « adversaire » (0 au barème) sont listés à part, le reste passe au calcul.
function prep(inp) {
  var r = JSON.parse(JSON.stringify(inp.r)), zeros = [];
  r.items = r.items.filter(function (it) { if (it.key === 'zero') { zeros.push(it.label); return false; } return true; });
  TB().applyManual(r);
  return { r: r, zeros: zeros };
}
function calc(r) { return TB().compute(r, bal.uses, bal.count, bal.adj); }
// Distance à l'équilibre (0 = équilibre parfait), pour comparer les micro-ajustements.
function gap(r, c) { return c.ecart == null ? 99 : Math.abs(c.ecart); }
function renderBalance(inp) {
  var P = prep(inp), r = P.r, c, h = '';
  try { c = calc(r); } catch (e) { $('as-bal').innerHTML = '<div class="as-status err">Calcul impossible : ' + esc(e.message || e) + '</div>'; return; }
  bal.input = inp; bal.calc = c; bal.r = r;
  var nothing = !r.items.length && !r.tags.length && !r.engine && !r.scaling;
  // Point 154 : un seul bouton Claude, en haut de l'onglet (avec le prix d'un clic, point 162).
  h += deepHtml();
  // Session 6, point 186 : plus de ligne « carte rouge · calcul local… » (interface allégée).
  // Session 3, point 86 : le prix se règle ici en direct (le verdict suit à chaque clic).
  // Point 10 (13 décembre) : case « Auto » : le coût imprimé suit le prix conseillé à chaque changement de la carte.
  var b0 = window.aLayers && aLayers.dragdropdiv0, autoOn = !!(b0 && b0._autoCost), canAuto = c.mode === 'project' || c.mode === 'engine';
  if (r.kind === 'corporation' && E.corpStartId && E.corpStartId()) canAuto = true;
  var price = r.kind === 'corporation' && E.corpStartId && E.corpStartId() ? '<div class="as-step as-price">M€ de départ : <button class="as-btn alt" data-start="-1" title="1 M€ de moins">−</button><b>' + (r.cost || 0) + ' M€</b><button class="as-btn alt" data-start="1" title="1 M€ de plus">+</button>' +
    '<label class="as-auto" title="Cochée : les M€ de départ suivent l’équilibre (65 M€ au total) à chaque ajout d’élément. Elle se décoche si tu changes le montant à la main."><input type="checkbox" id="as-autocost"' + (autoOn ? ' checked' : '') + '> Auto</label></div>'
    : r.costId ? '<div class="as-step as-price">Prix de la carte : <button class="as-btn alt" data-cost="-1" title="1 M€ de moins">−</button><b>' + (r.costX ? 'X' : (r.cost != null ? r.cost : 0) + ' M€') + '</b><button class="as-btn alt" data-cost="1" title="1 M€ de plus">+</button>' +
    (canAuto ? '<label class="as-auto" title="Cochée : le coût de la carte suit le prix conseillé à chaque ajout d’élément (équilibre parfait). Elle se décoche si tu changes le coût à la main."><input type="checkbox" id="as-autocost"' + (autoOn ? ' checked' : '') + '> Auto</label>' : '') + '</div>' : '';
  if (nothing) {
    h += '<div class="eqp-v none">Carte vide</div>' + price;
    h += '<div class="as-status">Pose des icônes sur la carte : la valeur se calcule en direct, sans IA et sans frais.</div>';
  } else {
    h += TB().panelHtml(r, c, { live: true, price: price, gauge: gaugeHtml(r, c), askMention: true, x: r.hasX != null ? E.balX : null });
    var sg = suggestions(r, c);
    if (sg.length) {
      h += '<div class="as-sec">Micro-ajustements</div>';
      sg.forEach(function (s, i) { h += '<button class="as-btn alt as-sug" data-sg="' + i + '">' + esc(s.label) + '<br><small>→ ' + esc(s.after) + '</small></button>'; });
    }
    bal.sugs = sg;
    if (P.zeros.length) h += '<div class="as-muted">Compté 0 (règle du barème : nuire à un adversaire ne vaut rien) : ' + esc(P.zeros.join(', ')) + '</div>';
    (inp.notes || []).forEach(function (n) { h += '<div class="as-muted">ℹ️ ' + esc(n) + '</div>'; });
    h += simsHtml(r);
  }
  var box = $('as-bal');
  box.innerHTML = h;
  box.querySelectorAll('[data-sg]').forEach(function (b) { b.onclick = function () { applySug(bal.sugs[Number(b.getAttribute('data-sg'))]); }; });
  box.querySelectorAll('[data-eqs]').forEach(function (b) {
    b.onclick = function () {
      var k = b.getAttribute('data-eqs'), d = Number(b.getAttribute('data-d'));
      if (k === 'uses') bal.uses = Math.max(1, (bal.uses != null ? bal.uses : bal.calc.uses) + d);
      else if (k === 'uses-reset') bal.uses = null;
      else if (k === 'adj') { var ak = b.getAttribute('data-mk'), al = (bal.calc.lines || []).filter(function (x) { return x.adj && x.adj.k === ak; })[0]; bal.adj[ak] = Math.max(0, (bal.adj[ak] != null ? bal.adj[ak] : al ? al.adj.count : 0) + d); }
      else if (k === 'adj-reset') delete bal.adj[b.getAttribute('data-mk')];
      else if (k === 'count') bal.count = Math.max(0, (bal.count != null ? bal.count : bal.calc.count) + d);
      else if (k === 'count-reset') bal.count = null;
      else if (k === 'x') E.balX = Math.max(0, (E.balX || 0) + d);
      else if (k === 'vpv') bal.adj.vp = Math.max(0, Math.min(20, (bal.adj.vp != null ? bal.adj.vp : bal.calc.vpUnit) + d));
      else if (k === 'vpv-reset') delete bal.adj.vp;
      else if (k === 'eff') bal.adj.eff = Math.max(0, Math.min(40, (bal.adj.eff != null ? bal.adj.eff : bal.calc.effUses || 0) + d));   // point 92
      else if (k === 'eff-reset') delete bal.adj.eff;
      else if (k === 'man') { var mk = b.getAttribute('data-mk'), cur = TB().manualStore()[mk] || 0; TB().manualSet(mk, Math.max(-99, Math.min(99, cur + d))); }
      // Point 10 : avec « Auto », le coût suit aussi les curseurs (PV, nombre de cités, utilisations…).
      if (aLayers.dragdropdiv0 && aLayers.dragdropdiv0._autoCost && autoCost()) { drawProject(); saveToHistory(); }
      lastSig = ''; tick();
    };
  });
  box.querySelectorAll('[data-man-del]').forEach(function (b) { b.onclick = function () { TB().manualSet(b.getAttribute('data-man-del'), null); lastSig = ''; tick(); }; });
  box.querySelectorAll('[data-start]').forEach(function (b) {
    b.onclick = function () {
      var b1 = aLayers.dragdropdiv0; if (b1) { b1._autoCost = false; delete b1._autoLast; }   // montant choisi à la main : « Auto » se décoche
      var cur = bal.input && bal.input.r.cost || 0; if (E.setStartMC(cur + Number(b.getAttribute('data-start')))) { drawProject(); saveToHistory(); }
      lastSig = ''; tick();
    };
  });
  box.querySelectorAll('[data-cost]').forEach(function (b) {
    b.onclick = function () { var ri = bal.input && bal.input.r, cur = ri && ri.costX ? 'X' : ri && ri.cost != null ? ri.cost : 0; E.applyCost(E.costStep ? E.costStep(cur, Number(b.getAttribute('data-cost'))) : Math.min(99, Math.max(0, cur + Number(b.getAttribute('data-cost'))))); lastSig = ''; tick(); };
  });
  var ac = $('as-autocost');
  if (ac) ac.onchange = function () {
    var b1 = aLayers.dragdropdiv0; if (!b1) return;
    b1._autoCost = ac.checked; delete b1._autoLast;
    if (ac.checked) autoCost();
    drawProject(); saveToHistory(); lastSig = ''; tick();
  };
  wireDeep();
  wireGauge(r, c);
}
// Point 11 (13 décembre) : en bas de l'onglet, les cartes officielles (boîtes officielles seulement) qui ressemblent le
// plus à la carte en cours : nom, prix, extension, et un lien qui ouvre la carte. Calcul local, sans frais.
function simsHtml(r) {
  var list = []; try { list = TB().similar(r, 5) || []; } catch (e) { list = []; }
  var h = '<div class="as-sec">Cartes officielles proches</div>';
  if (!list.length) return h + '<div class="as-muted">Aucune carte officielle proche pour l’instant.</div>';
  h += '<div class="as-sims">' + list.map(function (o) {
    var cc = o.c, url = 'https://ssimeonoff.github.io/cards-list' + (cc.u ? '#' + encodeURIComponent(cc.u) : '');
    var price = cc.k === 'R' ? 'Prélude' : cc.c == null ? '?' : cc.k === 'C' ? cc.c + ' M€ de départ' : cc.c + ' M€';
    return '<div class="as-sim"><a href="' + url + '" target="_blank" rel="noopener" title="Ouvrir la carte (nouvel onglet)">' + esc(cc.f || cc.n) + '</a> <b>' + esc(price) + '</b> <span class="as-muted">' + esc(cc.m) + '</span></div>';
  }).join('') + '</div>';
  return h + '<div class="as-muted">Cartes des boîtes officielles (base, Vénus, Colonies, Prélude 1 et 2, Turmoil, Promo). Données du projet libre terraforming-mars (GPL-3.0).</div>';
}
// Point 10 (13 décembre) : « Auto » : le coût imprimé prend le prix conseillé par le barème (écart 0). Appelé à chaque
// enregistrement de l'historique (donc après chaque ajout, retrait ou réglage), avant la photo de l'état : Ctrl+Z reste
// cohérent. Un coût changé à la main (boutons −/+, jauge, texte du coût) décoche la case.
function autoCost() {
  var b = window.aLayers && aLayers.dragdropdiv0; if (!b || !b._autoCost || !E || !E.balanceInput || !TB()) return false;
  if (autoCost.busy) return false;
  autoCost.busy = true;
  try {
    var inp = E.balanceInput(), r0 = inp.r;
    // Point 90 (14 décembre) : corporation : « Auto » règle les M€ de départ (icône M€ de la zone de départ) pour viser 65.
    if (r0.kind === 'corporation') {
      if (!E.corpStartId || !E.corpStartId()) return false;
      if (b._autoLast != null && r0.cost !== b._autoLast) { b._autoCost = false; delete b._autoLast; return false; }   // montant changé à la main
      var cc = calc(prep(inp).r), want = Math.max(1, Math.min(199, Math.round(cc.startAdvice)));
      b._autoLast = want;
      return E.setStartMC(want);
    }
    if (!r0.costId || !aLayers[r0.costId]) return false;
    if (b._autoLast != null && r0.cost !== b._autoLast) { b._autoCost = false; delete b._autoLast; return false; }   // coût tapé à la main
    var P = prep(inp), c = calc(P.r);
    if (!(c.mode === 'project' || c.mode === 'engine') || c.cost == null || !isFinite(c.cost)) return false;
    var n = Math.max(0, Math.min(99, Math.round(c.cost)));
    b._autoLast = n;
    if (r0.cost === n) return false;
    aLayers[r0.costId].data = String(n);
    return true;
  } catch (e) { return false; } finally { autoCost.busy = false; }
}
// Session 5, point 166 : l'analyse de Claude tourne en arrière-plan, sans fenêtre ; on continue à modifier la carte.
// Quand elle est prête, le bouton devient « Voir l'analyse » (point 165 : rouvrir ne repaie pas).
function deepHtml() {
  var b = TB().bgState ? TB().bgState() : {}, prix = window.TMCost ? TMCost.indice('equilibrage') : '';
  if (b.busy) return '<div class="as-deep-row"><button class="as-btn" id="as-deep-see" title="Voir où en est l’analyse"><span class="as-spin"></span>Analyse de Claude en cours…</button>' +
    '<button class="as-btn alt" id="as-deep-cancel" style="flex:0 0 auto" title="Arrêter l’analyse">✕</button></div>' +
    '<div class="as-muted">Tu peux continuer à modifier la carte : l’analyse porte sur la carte au moment du clic.</div>';
  if (b.has) return '<div class="as-deep-row"><button class="as-btn" id="as-deep-see">📋 Voir l’analyse de Claude</button>' +
    '<button class="as-btn alt" id="as-deep" style="flex:0 0 auto" title="Refaire une analyse de la carte actuelle">🔄 Nouvelle' + prix + '</button></div>' +
    (b.stale ? '<div class="as-warn">La carte a changé depuis cette analyse : son texte est périmé.</div>' : '');
  return '<button class="as-btn" id="as-deep" style="width:100%">⚖️ Analyse par Claude' + prix + '</button>' +
    (b.error ? '<div class="as-status err">' + esc(b.error) + '</div>' : '');
}
function wireDeep() {
  var go = $('as-deep'), see = $('as-deep-see'), stop = $('as-deep-cancel');
  if (go) go.onclick = function () { try { (TB().startBackground || TB().analyzeCurrent)(); } catch (e) {} lastSig = ''; tick(); };
  if (see) see.onclick = function () { try { TB().show(); } catch (e) {} };
  if (stop) stop.onclick = function () { try { TB().cancel(); } catch (e) {} };
}
document.addEventListener('tm-balance-state', function () { lastSig = ''; tick(); });
// Point 146 : jauge. Écart 0 = curseur dans la zone vert foncé du centre (« Équilibre parfait »).
// Le curseur se glisse à la souris : il change le prix de la carte comme les boutons − et +.
var GAUGE_SCALE = 8;
function gaugePos(r, c) {
  if (c.ecart == null) return null;
  var sc = c.mode === 'prelude' ? 12 : c.mode === 'corporation' ? 20 : GAUGE_SCALE;
  return Math.max(-1, Math.min(1, -c.ecart / sc));
}
function gaugeHtml(r, c) {
  var pos = gaugePos(r, c); if (pos === null) return '';
  var lo = c.mode === 'prelude' ? 'Trop fort' : 'Trop forte', hi = c.mode === 'prelude' || c.mode === 'corporation' ? 'Trop faible' : 'Trop chère';
  var drag = r.costId && r.cost != null && (c.mode === 'project' || c.mode === 'engine');
  return '<div class="eqp-gauge' + (c.ecart === 0 ? ' perfect' : '') + '" id="as-gauge"' + (drag ? ' title="Glisse le curseur pour changer le prix de la carte"' : ' style="cursor:default"') + '><span class="zone"></span><span class="mark"></span><i style="left:' + (50 + pos * 48) + '%"></i></div>' +
    '<div class="eqp-glab"><span>' + lo + '</span><span class="c" id="as-gauge-lab">Équilibre parfait</span><span>' + hi + '</span></div>';
}
function wireGauge(r, c) {
  var g = $('as-gauge'); if (!g || !r.costId || r.cost == null || !(c.mode === 'project' || c.mode === 'engine')) return;
  var cur = g.querySelector('i'), lab = $('as-gauge-lab'), want = null;
  function at(ev) {
    var rc = g.getBoundingClientRect(), pct = Math.max(2, Math.min(98, (ev.clientX - rc.left) / rc.width * 100));
    var e = Math.round(-((pct - 50) / 48) * GAUGE_SCALE);
    if (Math.abs((pct - 50) / 48 * GAUGE_SCALE) < 0.6) e = 0;   // le curseur « s'accroche » au centre
    var cost = Math.max(0, Math.min(99, r.cost + (c.ecart - e)));
    cur.style.left = (50 + Math.max(-1, Math.min(1, -e / GAUGE_SCALE)) * 48) + '%';
    g.classList.toggle('perfect', e === 0);
    lab.textContent = 'Prix : ' + cost + ' M€' + (e === 0 ? ' · équilibre parfait' : '');
    want = cost;
  }
  g.addEventListener('pointerdown', function (ev) {
    ev.preventDefault(); bal.dragging = true; try { g.setPointerCapture(ev.pointerId); } catch (e) {} at(ev);
    function mv(e2) { at(e2); }
    function up() {
      g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up);
      bal.dragging = false;
      if (want !== null && want !== r.cost) E.applyCost(want);
      lastSig = ''; tick();
    }
    g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
  });
}
// Micro-ajustements : prix pour l'équilibre parfait, ±1 sur un élément, ±1 PV. On garde ceux qui rapprochent le plus de l'équilibre.
function suggestions(r, c) {
  var out = [], g0 = gap(r, c);
  if (g0 < 0.5 || (c.verdict && c.verdict[0] === 'ok')) return out;
  var proj = c.mode === 'project' || c.mode === 'engine';
  if (proj && r.cost != null && r.costId && c.ecart) {
    var nc = Math.max(0, r.cost + c.ecart);
    out.push({ kind: 'cost', v: nc, label: 'Mettre le prix à ' + nc + ' M€', after: verdictAfter(r, function (x) { x.cost = nc; }), g: -1 });
  }
  var cands = [];
  var tooStrong = c.ecart > 0;
  r.items.forEach(function (it, i) {
    if (!it.id || it.key === 'other' || !it.qty || /\(X = /.test(it.label || '')) return;
    var d = tooStrong ? -1 : 1, sgn = it.qty > 0 ? 1 : -1;
    // Gain : −1 si trop forte. Perte (qty < 0) : une perte de plus si trop forte.
    var dq = it.qty > 0 ? d : -d, newQ = it.qty + dq;
    if (it.key !== 'vp' && Math.abs(newQ) < 1) return;   // on ne supprime jamais une icône
    var lay = (window.aLayers || {})[it.id]; if (!lay) return;
    var dn = Math.abs(newQ) > Math.abs(it.qty) ? 1 : -1;
    var lab = (dn > 0 ? '+1 ' : '−1 ') + (it.key === 'vp' ? 'PV' : shortLab(it));
    if (it.key === 'vp' && sgn < 0) lab = (dn > 0 ? '−1 PV de plus' : '−1 PV de moins');
    cands.push({ kind: 'n', id: it.id, d: it.key === 'vp' ? (newQ - it.qty) : dn, label: lab, mod: function (x) { x.items[i].qty = newQ; } });
  });
  // Ajouter 1 PV quand la carte n'en a pas.
  if (!r.items.some(function (it) { return it.key === 'vp'; }) && !tooStrong && E.vpLayerId && E.vpLayerId()) cands.push({ kind: 'n', id: E.vpLayerId(), d: 1, label: '+1 PV', mod: function (x) { x.items.push({ key: 'vp', qty: 1, label: 'PV' }); } });
  cands.forEach(function (cd) {
    var x = JSON.parse(JSON.stringify(r)); cd.mod(x);
    var cx = calc(x), gx = gap(x, cx);
    if (gx < g0 - 0.3 && (!cx.verdict || cx.verdict[0] !== 'bad')) { cd.g = gx; cd.after = (cx.verdict ? cx.verdict[1] : '') + (cx.ecart != null ? ', écart ' + (cx.ecart > 0 ? '+' : '') + cx.ecart : ''); out.push(cd); }
  });
  out.sort(function (a, b) { return a.g - b.g; });
  var cost = out.filter(function (s) { return s.kind === 'cost'; }), rest = out.filter(function (s) { return s.kind !== 'cost'; });
  return cost.concat(rest).slice(0, 3);
}
function shortLab(it) { return String(it.label || '').replace(/^(−\s*)?\d+\s*/, '').replace(/ de \d+$/, '').replace(/^baisse de /, 'baisse de '); }
function verdictAfter(r, mod) {
  var x = JSON.parse(JSON.stringify(r)); mod(x); var cx = calc(x);
  return cx.verdict ? cx.verdict[1] : 'Équilibrée';
}
function applySug(s) {
  if (!s) return;
  if (s.kind === 'cost') E.applyCost(s.v);
  else if (s.kind === 'n') { E._explicit++; try { E.changeN(s.id, s.d); } finally { E._explicit--; } }
  lastSig = ''; tick();
}

// ============================================================
// ✍️ Écriture : titres, textes d'ambiance, illustrations
// ============================================================
var LS_W = 'tm_assist_writing', LS_HIST = 'tm_assist_hist';
var W = jget(LS_W, { titles: [], flavors: [], lockT: [], lockF: [], check: null });
if (!W.hint) W.hint = { t: '', f: '', i: '' };
if (!W.flen) W.flen = 'mix';
function saveW() { lsSet(LS_W, JSON.stringify({ titles: W.titles, flavors: W.flavors, lockT: W.lockT, lockF: W.lockF, check: W.check, hint: W.hint, flen: W.flen })); }
// Session 3, point 89 : nouvelle carte (modèle, import, projet ouvert) = propositions, cadenas, idées d'images et vérification remises à zéro.
// L'historique, lui, est gardé.
function resetCard() {
  W.titles = []; W.flavors = []; W.lockT = []; W.lockF = []; W.check = null; W.ideas = null; W.hint = { t: '', f: '', i: '' };
  saveW();
  if (IMG.items.length) IMG.prev = IMG.items.filter(function (x) { return x.url; }).concat(IMG.prev || []).slice(0, 12);
  IMG.ideas = null; IMG.styles = null; IMG.items = [];
  lastSig = '';
  try { if (tab === 'wri') renderWriting(); } catch (e) {}
}
var busy = {};
function hist(kind, list) {
  var h = jget(LS_HIST, []);
  list.forEach(function (t) { h.unshift({ k: kind, t: t, d: Date.now() }); });
  lsSet(LS_HIST, JSON.stringify(h.slice(0, 120)));
}
function situation(ct) {
  var eff = !!(ct.description || ct.effects.length);
  if (eff && ct.title && ct.flavor) return { k: 'all', txt: 'Effets, titre et texte d’ambiance remplis : vérifie la cohérence, ou demande d’autres propositions.' };
  if (eff && ct.title) return { k: 'title', txt: 'Effets et titre remplis : les textes d’ambiance suivront ton titre.' };
  if (eff && ct.flavor) return { k: 'flavor', txt: 'Effets et texte d’ambiance remplis : les titres suivront ton texte.' };
  if (eff) return { k: 'effects', txt: 'Effets seuls : commence par le titre, puis le texte d’ambiance, puis l’illustration.' };
  if (ct.title) return { k: 'titleonly', txt: 'Titre seul : je propose des textes d’ambiance et des pistes d’effets.' };
  return { k: 'empty', txt: 'Carte vide : pose d’abord des icônes ou écris un titre.' };
}
// Place réelle du texte d'ambiance (plus étroite avec un rond de PV : session 3, point 93).
function flavorBox() { var f = null; try { f = E.flavorInfo(); } catch (e) {} return f || { width: 600, font: 'italic bold 26px Pagella' }; }
function flavorLines(t) {
  var fb = flavorBox(), c = document.createElement('canvas').getContext('2d'); c.font = fb.font;
  var words = String(t).split(/\s+/), n = 1, line = '';
  words.forEach(function (w) { var tr = line ? line + ' ' + w : w; if (c.measureText(tr).width > fb.width && line) { n++; line = w; } else line = tr; });
  return n;
}
function charsPerLine() {
  var fb = flavorBox(), c = document.createElement('canvas').getContext('2d'); c.font = fb.font;
  var sample = 'Chaque découverte publiée fait germer une nouvelle récolte sur Mars';
  return Math.max(20, Math.floor(fb.width / (c.measureText(sample).width / sample.length)));
}
function hintHtml(k) {
  var mic = (window.SpeechRecognition || window.webkitSpeechRecognition) ? '<button class="as-mic' + (recog && dic.k === k ? ' on' : '') + '" data-mic="' + k + '" title="Dicter ton idée : clic pour parler, reclic pour arrêter (ou 5 secondes de silence)">🎤</button>' : '';
  return '<div class="as-hint"><input class="as-in" data-hint="' + k + '" placeholder="Ton idée (facultatif) : ambiance, thème, référence…" value="' + esc(W.hint[k] || '') + '">' + mic + '</div>';
}
function fitLabel(t) { try { return window.TMImport.titleFitLabel(t); } catch (e) { return ''; } }
function renderWriting() {
  var box = $('as-wri'); if (!box) return;
  var ct = E.cardTexts(), si = situation(ct), sh = S();
  var h = '<div class="as-status">' + esc(si.txt) + '</div>';
  var key = sh ? lsGet(sh.lsKey) : '';
  if (!key) h += '<div class="as-warn">Clé API Claude manquante : <a href="#" class="as-keys">⚙️ Paramètres → Clés API</a></div>';
  // Titres
  h += '<div class="as-sec">Titres</div>';
  h += hintHtml('t');
  // Session 7, points 220 et 221 : « Proposer 1 titre » (plus rapide, posé tout de suite sur la carte) et roue qui tourne pendant l'attente.
  h += '<div class="as-row2"><button class="as-btn" id="as-gen-t"' + (busy.t || busy.t1 ? ' disabled' : '') + '>' + (busy.t ? SPIN + 'Recherche…' : W.titles.length ? '🔄 Autres propositions' : '✨ Proposer 10 titres') + (busy.t ? '' : cout('titres')) + '</button>' +
    '<button class="as-btn alt" id="as-gen-t1"' + (busy.t || busy.t1 ? ' disabled' : '') + ' title="Un seul titre, plus rapide, posé directement sur la carte">' + (busy.t1 ? SPIN + 'Recherche…' : '⚡ Proposer 1 titre') + (busy.t1 ? '' : cout('titres', 1, TMCostOne('titres'))) + '</button></div>';
  h += propList('t', W.titles, W.lockT, function (x) { return '<span class="as-title">' + esc(x.t.toLocaleUpperCase('fr-FR')) + '</span>' + (/native/.test(fitLabel(x.t)) ? '' : '<span class="as-chip ko">⚠ police réduite</span>') + (x.idea || x.angle ? '<br><span class="as-muted">' + (x.angle ? '<b class="as-angle">' + esc(x.angle) + '</b> · ' : '') + esc(x.idea || '') + '</span>' : '') +
    (x.links ? '<br><span class="as-muted">🔗 relie : ' + esc(x.links) + '</span>' : '') + (x.missing ? '<br><span class="as-warn">⚠ n’évoque pas : ' + esc(x.missing) + '</span>' : ''); });
  // Textes d'ambiance
  h += '<div class="as-sec">Textes d’ambiance</div>';
  h += hintHtml('f');
  h += '<div class="as-flen">Longueur max : ' + [['1', '1 ligne'], ['2', '2 lignes'], ['3', '3 lignes'], ['mix', 'Mélange']].map(function (o) { return '<button class="as-btn alt' + (W.flen === o[0] ? ' on' : '') + '" data-flen="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>';
  h += '<div class="as-row2"><button class="as-btn" id="as-gen-f"' + (busy.f || busy.f1 ? ' disabled' : '') + '>' + (busy.f ? SPIN + 'Écriture…' : W.flavors.length ? '🔄 Autres propositions' : '✨ Proposer 10 textes') + (busy.f ? '' : cout('ambiance')) + '</button>' +
    '<button class="as-btn alt" id="as-gen-f1"' + (busy.f || busy.f1 ? ' disabled' : '') + ' title="Un seul texte d’ambiance, plus rapide, posé directement sur la carte">' + (busy.f1 ? SPIN + 'Écriture…' : '⚡ Proposer 1 texte d’ambiance') + (busy.f1 ? '' : cout('ambiance', 1, TMCostOne('ambiance'))) + '</button></div>';
  h += propList('f', W.flavors, W.lockF, function (x) { var n = flavorLines(x.t), over = W.flen !== 'mix' && n > Number(W.flen); return '<span class="as-flav">' + esc(x.t) + '</span><span class="as-chip' + (over ? ' ko' : '') + '">' + (over ? '⚠ trop long : ' : '') + n + ' ligne' + (n > 1 ? 's' : '') + '</span>' + (x.tone ? '<span class="as-chip">' + esc(x.tone) + '</span>' : '') + (x.angle ? '<br><span class="as-muted"><b class="as-angle">' + esc(x.angle) + '</b></span>' : ''); });
  if (W.ideas && W.ideas.length) h += '<div class="as-sec">Pistes d’effets</div>' + W.ideas.map(function (i) { return '<div class="as-muted">• ' + esc(i) + '</div>'; }).join('');
  // Cohérence
  if (si.k === 'all' || si.k === 'title' || si.k === 'flavor') {
    h += '<div class="as-sec">Cohérence</div><button class="as-btn alt" id="as-check"' + (busy.c ? ' disabled' : '') + '>' + (busy.c ? SPIN + 'Vérification…' : '🔍 Vérifier titre, texte et effets' + cout('verification')) + '</button>';
    if (W.check) h += '<div class="as-status">' + (W.check.ok ? '✅ ' : '⚠️ ') + esc(W.check.comment) + '</div>';
  }
  // Lot B, point 62 : Créateur de logo (corporations). Point 88 : le bloc « Textes par zone » est supprimé (doublon de la carte).
  h += logoHtml();
  // Illustrations
  h += imagesHtml();
  h += '<div class="as-status" id="as-wst"></div>';
  var hs = jget(LS_HIST, []);
  if (hs.length) h += '<details><summary>Historique (' + hs.length + ')</summary>' + hs.slice(0, 60).map(function (x, i) { return '<div class="as-prop"><span class="t" data-h="' + i + '">' + (x.k === 't' ? '<span class="as-title">' + esc(String(x.t).toLocaleUpperCase('fr-FR')) + '</span>' : '<span class="as-flav">' + esc(x.t) + '</span>') + '</span></div>'; }).join('') + '</details>';
  var stx = sh ? sh.getStats() : null;
  if (stx && stx.count) h += '<div class="as-muted">Claude : ' + stx.count + ' appel(s), ' + esc(sh.fmtUsd(stx.usd)) + ' au total (import, équilibrage et écriture).</div>';
  box.innerHTML = h;
  wire(box, hs);
}
function propList(k, list, locks, fmt) {
  if (!list.length) return '';
  return list.map(function (x, i) {
    var on = locks.indexOf(x.t) >= 0;
    return '<div class="as-prop"><button class="lk' + (on ? ' on' : '') + '" data-lk="' + k + i + '" title="' + (on ? 'Gardée pour la prochaine série' : 'Garder (cadenas)') + '">' + (on ? '🔒' : '🔓') + '</button><span class="t" data-ap="' + k + i + '" title="Cliquer pour mettre sur la carte">' + fmt(x) + '</span>' +
      '<button class="as-btn alt as-var" data-var="' + k + i + '"' + (busy[k] ? ' disabled' : '') + ' title="10 variantes autour de celle-ci (autres angles, pas des synonymes)' + (window.TMCost ? ', environ ' + esc(TMCost.format(TMCost.moyenne(k === 't' ? 'titres' : 'ambiance'))) : '') + '">🎯</button></div>';
  }).join('') + '<div class="as-muted">Clic sur une proposition = elle va sur la carte. 🔒 = gardée quand tu redemandes. 🎯 = 10 variantes autour d’elle.</div>';
}
function wire(box, hs) {
  box.querySelectorAll('.as-keys').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); openKeys(); }; });
  var gt = $('as-gen-t'); if (gt) gt.onclick = function () { generate('t'); };
  var gf = $('as-gen-f'); if (gf) gf.onclick = function () { generate('f'); };
  var gt1 = $('as-gen-t1'); if (gt1) gt1.onclick = function () { generate('t', null, true); };
  var gf1 = $('as-gen-f1'); if (gf1) gf1.onclick = function () { generate('f', null, true); };
  var ck = $('as-check'); if (ck) ck.onclick = function () { generate('c'); };
  box.querySelectorAll('[data-hint]').forEach(function (inp) { inp.oninput = function () { W.hint[inp.getAttribute('data-hint')] = inp.value; saveW(); }; });
  box.querySelectorAll('[data-mic]').forEach(function (b) { b.onclick = function () { dictate(b.getAttribute('data-mic'), b); }; });
  box.querySelectorAll('[data-flen]').forEach(function (b) { b.onclick = function () { W.flen = b.getAttribute('data-flen'); saveW(); renderWritingKeep(); }; });
  box.querySelectorAll('[data-lk]').forEach(function (b) {
    b.onclick = function () {
      var v = b.getAttribute('data-lk'), kk = v.charAt(0), i = Number(v.slice(1)), list = kk === 't' ? W.titles : W.flavors, lk = kk === 't' ? W.lockT : W.lockF;
      var t = list[i].t, p = lk.indexOf(t); if (p >= 0) lk.splice(p, 1); else lk.push(t);
      saveW(); renderWriting();
    };
  });
  box.querySelectorAll('[data-var]').forEach(function (b) {
    b.onclick = function (ev) {
      ev.stopPropagation();
      var v = b.getAttribute('data-var'), kk = v.charAt(0), i = Number(v.slice(1)), x = (kk === 't' ? W.titles : W.flavors)[i];
      if (x && !busy[kk]) generate(kk, x);
    };
  });
  box.querySelectorAll('[data-ap]').forEach(function (b) {
    b.onclick = function () {
      var v = b.getAttribute('data-ap'), kk = v.charAt(0), i = Number(v.slice(1));
      var t = (kk === 't' ? W.titles : W.flavors)[i].t;
      var ok = kk === 't' ? E.applyTitle(t) : E.applyFlavor(t);
      wst(ok ? 'Mis sur la carte (Ctrl+Z pour annuler).' : 'Je ne trouve pas le calque du ' + (kk === 't' ? 'titre' : 'texte d’ambiance') + ' sur la carte.', !ok);
      setTimeout(renderWritingKeep, 50);
    };
  });
  box.querySelectorAll('[data-h]').forEach(function (b) {
    b.onclick = function () { var x = hs[Number(b.getAttribute('data-h'))]; if (!x) return; var ok = x.k === 't' ? E.applyTitle(x.t) : E.applyFlavor(x.t); wst(ok ? 'Mis sur la carte.' : 'Calque introuvable.', !ok); };
  });
  wireImages(box);
}
// Dictée (reconnaissance vocale du navigateur, gratuite ; Chrome et Edge) : session 3, point 90.
// Session 5, point 181 : le micro reste ouvert jusqu'au second clic, ou jusqu'à 5 secondes de vrai silence ;
// si le navigateur le coupe plus tôt, il est relancé tout seul. Le texte dicté s'ajoute, rien n'est effacé.
var recog = null, dic = { k: null, stop: false, silT: null }, SILENCE_MS = 5000;
function micBtn() { return dic.k ? document.querySelector('[data-mic="' + dic.k + '"]') : null; }
function armSilence() { clearTimeout(dic.silT); dic.silT = setTimeout(function () { stopDictation('Arrêt après 5 secondes de silence : idée notée.'); }, SILENCE_MS); }
function stopDictation(msg) {
  dic.stop = true; clearTimeout(dic.silT);
  var r = recog; recog = null;
  if (r) { try { r.stop(); } catch (e) {} }
  var b = micBtn(); if (b) b.classList.remove('on');
  if (msg) wst(msg);
  dic.k = null; dic.say = null;
}
// Point 89 : le même micro sert aussi à l'Atelier d'images et à la discussion du logo (opts.onText reçoit le texte dicté).
function dictate(k, btn, opts) {
  opts = opts || {};
  var R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R) { wst('La dictée n’est pas disponible dans ce navigateur (essaie Chrome ou Edge).', true); return; }
  if (recog) { var same = dic.k === k; stopDictation('Idée notée.'); if (same) return; }
  dic.k = k; dic.stop = false; dic.say = opts.say || null;
  btn.classList.add('on'); wst('🎤 Je t’écoute… (reclique sur 🎤 pour arrêter ; arrêt tout seul après 5 secondes de silence)');
  function start() {
    var r = new R(); r.lang = 'fr-FR'; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1; recog = r;
    r.onresult = function (e) {
      armSilence();   // on parle encore : le compte des 5 secondes repart de zéro
      var t = ''; for (var i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) t += e.results[i][0].transcript;
      t = t.trim(); if (!t) return;
      if (opts.onText) { opts.onText(t); return; }
      W.hint[k] = (W.hint[k] ? W.hint[k] + ' ' : '') + t; saveW();
      var inp = document.querySelector('[data-hint="' + k + '"]'); if (inp) inp.value = W.hint[k];
    };
    r.onerror = function (e) {
      if (e && (e.error === 'not-allowed' || e.error === 'service-not-allowed')) { stopDictation(); wst('Micro refusé : autorise-le dans le navigateur.', true); }
      // « no-speech », « aborted », « network » : le navigateur a coupé ; on relance dans onend tant qu'on n'a pas fini.
    };
    r.onend = function () {
      if (dic.stop || recog !== r) return;
      try { start(); } catch (e2) { stopDictation('Dictée interrompue.'); }
    };
    try { r.start(); } catch (e) { stopDictation(); wst('Impossible d’ouvrir le micro.', true); }
  }
  armSilence();
  start();
}
function renderWritingKeep() { var m = $('as-wst') ? $('as-wst').innerHTML : ''; var cls = $('as-wst') ? $('as-wst').className : ''; renderWriting(); if ($('as-wst')) { $('as-wst').innerHTML = m; $('as-wst').className = cls; } }
function wst(m, err) { if (dic.say) { dic.say(m, err); return; } var e = $('as-wst'); if (e) { e.textContent = m; e.className = 'as-status' + (err ? ' err' : ''); } }

// ---------- Appels à Claude ----------
// Session 5, point 174 : lexique des ressources (« Fighter » = chasseur SPATIAL, pas un chasseur qui chasse).
var GLOSS = { fighter: 'chasseur (Fighter) = petit vaisseau de combat spatial armé, jamais un chasseur qui chasse des animaux',
  floater: 'flotteur = ballon ou aérostat qui flotte dans les nuages (souvent sur Vénus)', microbe: 'microbe = culture de bactéries',
  animal: 'animal = espèce animale vivante acclimatée', science: 'ressource Science = résultats de recherche scientifique',
  asteroid: 'astéroïde = rocher spatial capturé', data: 'donnée = information numérique, calcul', radiation: 'radiation = rayonnement dangereux',
  ore: 'minerai = roche riche en métal', disease: 'maladie = épidémie, virus', graphene: 'graphène = matériau de carbone ultra-résistant',
  hydroelectric: 'ressource hydroélectrique = énergie des barrages', cathedral: 'Cathédrale = grand édifice', TR: 'NT = niveau de terraformation du joueur (son score de terraformation)' };
// Session 5, point 179 : l'illustration générée posée sur la carte (son idée et sa description, jamais l'image elle-même).
function placedArt() {
  var out = null;
  Object.keys(window.aLayers || {}).forEach(function (id) { var l = aLayers[id]; if (l && l.type === 'userFile' && l.filename === 'illustration générée' && (l._artIdea || l._artPrompt)) out = l; });
  return out;
}
// Fiche complète de la carte envoyée à Claude pour les titres, les textes d'ambiance et les idées d'images (points 174 et 179).
function cardBrief(ct, kind) {
  var L = [], inp = null, kinds = {};
  try { inp = E.balanceInput(); } catch (e) {}
  Object.keys(window.aLayers || {}).forEach(function (id) { var l = aLayers[id], b = l && l.type === 'block' && typeof blockList !== 'undefined' ? blockList[l.iNum] : null; if (b && GLOSS[b.src]) kinds[b.src] = 1; });
  L.push('FICHE COMPLÈTE DE LA CARTE (tout compte : haut, bas, badges, prérequis, prix, illustration).');
  L.push('Type : ' + (((TB() && TB().kindFr) || {})[ct.kind] || ct.kind) + (ct.cost ? ', coût ' + ct.cost + ' M€' : ''));
  L.push('Badges : ' + (ct.tags.length ? ct.tags.join(', ') : 'aucun'));
  var r = inp && inp.r;
  if (r && r.requirement && r.requirement.kind !== 'none' && r.requirement.label) L.push('Prérequis : ' + r.requirement.label);
  if (ct.effects.length) L.push('Haut de la carte (actions / effets, texte officiel) : ' + ct.effects.join(' | '));
  if (ct.description) L.push('Bas de la carte (texte officiel) : ' + ct.description);
  if (r) {
    var els = (r.items || []).filter(function (it) { return it.label && it.key !== 'zero'; }).map(function (it) { return it.label; });
    if (r.scaling && r.scaling.label) els.push(r.scaling.label);
    if (r.engine && r.engine.label) els.push(r.engine.label);
    if (els.length) L.push('Éléments posés sur la carte (chacun compte) : ' + els.join(' ; '));
  }
  var gl = Object.keys(kinds).map(function (k) { return GLOSS[k]; });
  if (gl.length) L.push('Lexique des ressources de cette carte : ' + gl.join(' ; '));
  var art = placedArt();
  if (art) L.push('Illustration actuelle (générée) : ' + (art._artIdea || '') + (art._artPrompt ? ' (scène : ' + art._artPrompt + ')' : ''));
  L.push('Titre actuel : ' + (ct.title || '(vide)'));
  L.push('Texte d’ambiance actuel : ' + (ct.flavor || '(vide)'));
  // Les propositions gardées (🔒) passent avant tout le reste.
  if (kind !== 't' && W.lockT.length) L.push('Titres gardés par l’auteur (🔒, prioritaires) : ' + W.lockT.join(' ; '));
  if (kind !== 'f' && W.lockF.length) L.push('Textes d’ambiance gardés par l’auteur (🔒, prioritaires) : ' + W.lockF.join(' | '));
  return L.join('\n');
}
// Session 3, point 92 : 100 angles en 10 familles ; chaque série en tire un par famille, sans répéter avant d'avoir tout vu.
var ANGLES = [["Cinéma et séries de SF", ["Titre de film de SF détourné", "Titre de série de SF détourné", "Nom de vaisseau culte", "Nom de planète ou de lieu imaginaire célèbre", "Personnage de film de SF", "Robot ou IA de cinéma", "Gadget ou arme de film", "Scène culte évoquée", "Film catastrophe spatial", "Film d'horreur dans l'espace"]], ["Littérature et BD", ["Roman de SF classique", "Personnage de roman de SF", "Concept inventé par un auteur de SF", "Bande dessinée ou manga de SF", "Mythe ou légende revisité", "Conte de fées détourné", "Héros de littérature d'aventure", "Utopie ou dystopie célèbre", "Poème ou vers connu détourné", "Titre de chapitre façon roman-feuilleton"]], ["Expressions et répliques", ["Réplique de film culte détournée", "Proverbe détourné", "Expression française détournée", "Slogan publicitaire parodié", "Devise ou maxime latine", "Cri de ralliement", "Formule de politesse martienne", "Titre de journal à sensation", "Message radio ou code", "Onomatopée"]], ["Vraie science et conquête spatiale", ["Vraie mission spatiale", "Vrai savant ou inventeur", "Vrai rover ou sonde", "Loi ou théorème scientifique", "Unité de mesure", "Élément chimique ou molécule", "Nom latin d'espèce", "Phénomène astronomique", "Expérience scientifique célèbre", "Programme de recherche (sigle)"]], ["Lieux", ["Lieu martien réel (volcan, vallée, cratère)", "Lune ou astéroïde réel", "Station ou colonie imaginaire", "Quartier d'une cité martienne", "Lieu terrestre transposé sur Mars", "Monument futur", "Marché ou bazar", "Laboratoire secret", "Frontière ou zone interdite", "Paradis ou jardin mythique"]], ["Entreprises et pouvoir", ["Corporation au nom qui claque", "Marque futuriste", "Contrat ou clause", "Brevet ou invention déposée", "Fusion d'entreprises", "Cartel ou consortium", "Décret ou loi martienne", "Parti ou mouvement politique", "Syndicat ou guilde", "Banque ou monnaie"]], ["Opérations et événements", ["Opération militaire ou secrète", "Nom de code", "Grande fête ou festival", "Catastrophe ou accident", "Record battu", "Course ou compétition", "Expédition historique de la colonie", "Révolte ou grève", "Découverte fortuite", "Date anniversaire"]], ["Personnages et métiers", ["Surnom d'un pionnier", "Métier futuriste", "Héros local ou légende de la colonie", "Méchant ou rival", "Famille ou dynastie", "Équipe ou escouade", "Créature ou mascotte", "Fantôme ou rumeur", "Gourou ou prophète", "Enfant né sur Mars"]], ["Objets et machines", ["Objet du quotidien futuriste", "Machine géante", "Outil ou instrument", "Véhicule", "Recette ou plat martien", "Boisson ou remède", "Jouet ou jeu", "Vêtement ou équipement", "Œuvre d'art", "Relique ou trésor"]], ["Ton et style", ["Jeu de mots", "Titre ironique", "Titre absurde", "Image poétique", "Titre en un seul mot fort", "Titre-question", "Titre-ordre (à l'impératif)", "Oxymore", "Titre façon western", "Titre façon film noir"]]];
function pickAngles() {
  var used = jget('tm_assist_angles', []), out = [];
  ANGLES.forEach(function (f, fi) {
    var pool = f[1].map(function (a, ai) { return fi * 10 + ai; }).filter(function (k) { return used.indexOf(k) < 0; });
    if (!pool.length) { used = used.filter(function (k) { return Math.floor(k / 10) !== fi; }); pool = f[1].map(function (a, ai) { return fi * 10 + ai; }); }
    var k = pool[Math.floor(Math.random() * pool.length)]; used.push(k); out.push([f[0], f[1][k % 10]]);
  });
  lsSet('tm_assist_angles', JSON.stringify(used));
  for (var i = out.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = out[i]; out[i] = out[j]; out[j] = t; }
  return out;
}
// Point 121 : une référence à un personnage, une créature ou une œuvre protégée devient une créature ORIGINALE détaillée.
var REF_RULE_FR = 'RÉFÉRENCES PROTÉGÉES : si l’auteur cite un personnage, une créature, une mascotte ou une œuvre de marque (ex. un Pokémon, un héros de dessin animé), ' +
  'ne la nomme JAMAIS dans "prompt" et ne reproduis pas son apparence exacte ni ses signes distinctifs (couleurs exactes, marques sur les joues, forme de queue, costume, logo). ' +
  'Invente à la place une créature ou un personnage ORIGINAL qui en garde l’esprit, décrit en détail : animal réel d’inspiration (ex. écureuil, chinchilla), morphologie, ' +
  'couleurs du pelage ou de la peau, forme des oreilles, yeux, queue, attitude, effets (ex. petites étincelles bleutées), style du dessin et décor.';
var SYS = [
  'Tu aides un fan de Terraforming Mars à écrire ses propres cartes, en français, avec le lexique officiel français du jeu',
  '(M€, NT, badge, production, tuile Océan, Forêt, Cité, PV…). Ne reprends jamais le nom ni le texte d’une carte officielle de Terraforming Mars.',
  'Pour les titres et les textes d’ambiance, le champ est libre : clins d’œil à la science-fiction et à la culture populaire bienvenus',
  '(films, séries, livres, BD, jeux vidéo, personnages, vaisseaux, objets cultes, répliques célèbres détournées), sous forme d’allusion ou de court détournement.',
  'TITRES : courts (idéalement 22 caractères au plus, ils sont écrits en capitales dans le bandeau), très ICONIQUES et marquants, jamais banals :',
  'en lisant le seul nom, on comprend ce que fait la carte. Le titre tient compte de TOUS les éléments de la fiche (haut, bas, tuiles, ressources, badges, prérequis, PV, prix, illustration)',
  'et les relie en UNE SEULE histoire cohérente, comme un bon nom de carte officielle. Chaque titre suit l’angle imposé, les 10 sont très différents.',
  'Respecte le lexique des ressources donné avec la fiche.',
  'TEXTES D’AMBIANCE : style des cartes officielles, une phrase d’ambiance qui raconte le monde de la carte. Respecte la longueur demandée',
  '(nombre de caractères maximum donné dans la demande). Tons variés : sérieux, ironique, humoristique. Jamais de point final. Pas de guillemets autour du texte.',
  'Tiens compte de TOUT ce qui est déjà sur la carte (effets, titre, texte d’ambiance) pour rester cohérent.'
].join(' ');
// Point 122 : pour les idées d'images, aucune notion de « Terraforming Mars » : le décor et la palette suivent le SUJET.
var SYS_IMG = [
  'Tu aides un auteur de cartes de jeu de société à imaginer les illustrations de ses cartes, en français.',
  'Le décor, la lumière et la palette suivent le SUJET de la carte (Terre, campagne, mer, ville, laboratoire, usine, espace, autre planète, intérieur…) :',
  'une planète rouge ou un sol martien seulement si le sujet l’appelle vraiment, jamais par défaut.',
  'Ne reprends jamais un nom de jeu, de marque, d’auteur ni d’artiste.',
  REF_RULE_FR
].join(' ');
var SCHEMAS = {
  t: { type: 'object', additionalProperties: false, required: ['titles'], properties: { titles: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['title', 'idea', 'angle', 'links', 'missing'], properties: { title: { type: 'string' }, idea: { type: 'string' }, angle: { type: 'string' }, links: { type: 'string' }, missing: { type: 'string' } } } } } },
  f: { type: 'object', additionalProperties: false, required: ['flavors', 'effectIdeas'], properties: { flavors: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['text', 'tone', 'angle'], properties: { text: { type: 'string' }, tone: { type: 'string', enum: ['sérieux', 'ironique', 'humoristique'] }, angle: { type: 'string' } } } }, effectIdeas: { type: 'array', items: { type: 'string' } } } },
  c: { type: 'object', additionalProperties: false, required: ['ok', 'comment'], properties: { ok: { type: 'boolean' }, comment: { type: 'string' } } },
  i: { type: 'object', additionalProperties: false, required: ['ideas'], properties: { ideas: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['fr', 'prompt'], properties: { fr: { type: 'string' }, prompt: { type: 'string' } } } } } }
};
var LINKS_RULE = '\nPour chacun, "links" = les éléments de la fiche que le titre relie dans son histoire (quelques mots séparés par des virgules, ex. « forêt, chasseurs, prérequis Science ») ; ' +
  '"missing" = les éléments IMPORTANTS de la fiche que le titre n’évoque pas (vide s’il n’en manque aucun).';
// Session 5, point 180 : 10 variantes autour d'une proposition aimée (pas des synonymes).
function variantRule(kind, base) {
  var what = kind === 't' ? 'le titre' : 'le texte d’ambiance';
  return 'L’auteur aime ' + what + ' « ' + base.t + ' »' + (base.idea ? ' (idée : ' + base.idea + ')' : '') + '. Propose exactement 10 VARIANTES autour de cette proposition : ' +
    'même esprit et même histoire, mais PAS des synonymes ni la même phrase reformulée. Chaque variante prend un angle différent ' +
    '(autre construction, autre référence, autre point de vue, autre ton, autre longueur' + (kind === 't' ? ', jeu de mots, titre en un seul mot' : ', texte très court et percutant') + '…), ' +
    'nommé dans "angle" (2 à 5 mots). Jamais deux fois le même mot fort d’une variante à l’autre, et le mot principal de l’original revient dans 2 variantes au plus.';
}
function ask(kind, ct, extra, around, one) {
  var b = cardBrief(ct, kind) + '\n\n';
  if (W.hint && W.hint[kind] && W.hint[kind].trim()) b += 'IDÉE DE L’AUTEUR, à suivre en priorité : « ' + W.hint[kind].trim() + ' »\n\n';
  if (kind === 't' && around) {
    b += variantRule('t', around) + '\n"idea" = 4 à 10 mots en français qui disent ce que le titre évoque.' + LINKS_RULE;
    var seenV = W.titles.map(function (x) { return x.t; }); if (seenV.length) b += '\nDéjà proposés, à ne pas reprendre : ' + seenV.join(' ; ');
  } else if (kind === 't') {
    var ang = extra || [];
    if (one) b += 'Propose exactement 1 titre, selon cet angle :\n' + ang.slice(0, 1).map(function (a) { return a[1] + ' (' + a[0] + ')'; }).join('') +
      '\n"idea" = 4 à 10 mots en français qui disent ce que le titre évoque ; "angle" = l’angle suivi.' + LINKS_RULE;
    else b += 'Propose exactement 10 titres, UN PAR ANGLE, dans cet ordre :\n' + ang.map(function (a, i) { return (i + 1) + '. ' + a[1] + ' (' + a[0] + ')'; }).join('\n') +
      '\nPour chacun, "idea" = 4 à 10 mots en français qui disent ce que le titre évoque (et la référence s’il y en a une : film, livre, mission…) ; "angle" = l’angle suivi.' + LINKS_RULE;
    if (W.lockT.length) b += '\nTitres que l’auteur aime (garde leur esprit, ne les répète pas) : ' + W.lockT.join(' ; ');
    var seenT = W.titles.map(function (x) { return x.t; }); if (seenT.length) b += '\nDéjà proposés, à ne pas reprendre : ' + seenT.join(' ; ');
    if (ct.flavor) b += '\nLe titre doit coller au texte d’ambiance actuel.';
  } else if (kind === 'f') {
    var cpl = charsPerLine();
    if (around) b += variantRule('f', around) + '\n';
    if (one) b += 'Propose exactement 1 texte d’ambiance qui tient sur ' + (W.flen === 'mix' ? '1 à 3 lignes' : W.flen + ' ligne' + (W.flen === '1' ? '' : 's') + ' AU MAXIMUM') + ', soit au plus ' + Math.floor(cpl * (W.flen === 'mix' ? 3 : Number(W.flen)) * 0.95) + ' caractères (une ligne ≈ ' + cpl + ' caractères).';
    else if (W.flen === 'mix') b += 'Propose exactement 10 textes d’ambiance : environ 3 d’une ligne, 4 de deux lignes, 3 de trois lignes (une ligne ≈ ' + cpl + ' caractères) ; mélange les tons.';
    else b += 'Propose exactement 10 textes d’ambiance qui tiennent chacun sur ' + W.flen + ' ligne' + (W.flen === '1' ? '' : 's') + ' AU MAXIMUM, soit au plus ' + Math.floor(cpl * Number(W.flen) * 0.95) + ' caractères (une ligne ≈ ' + cpl + ' caractères). ' +
      'C’est un maximum, pas une longueur à remplir : varie les longueurs, et ose parfois des textes très courts et percutants (1 à 3 mots). Mélange les tons.';
    if (ct.title) b += '\nIls doivent coller au titre « ' + ct.title + ' ».';
    if (W.lockF.length) b += '\nTextes que l’auteur aime (garde leur esprit, ne les répète pas) : ' + W.lockF.join(' | ');
    if (!around) b += '\n"angle" = l’approche du texte en 2 à 5 mots (ex. « journal de bord », « réplique détournée »).';
    var seenF = W.flavors.map(function (x) { return x.t; }); if (seenF.length) b += '\nDéjà proposés, à ne pas reprendre : ' + seenF.join(' | ');
    b += '\n"effectIdeas" : ' + (ct.description || ct.effects.length ? 'laisse la liste vide.' : '3 pistes d’effets courtes qui iraient avec ce titre (lexique officiel).');
  } else if (kind === 'c') {
    b += 'Vérifie la cohérence : le titre explique-t-il l’effet principal (on comprend la carte en lisant le nom) ? Le texte d’ambiance va-t-il avec le titre et les effets ?' +
      ' "ok" = vrai si tout est cohérent. "comment" = 1 à 3 phrases courtes en français : ce qui va, ce qui cloche, et une piste concrète si besoin.';
  } else if (kind === 'i') {
    b += extra;
  }
  return b;
}
function callClaude(kind, text) {
  var sh = S(); if (!sh) return Promise.reject(new Error('Module d’import non chargé.'));
  var key = lsGet(sh.lsKey); if (!key) return Promise.reject(new Error('Ajoute ta clé API Claude dans ⚙️ Paramètres → Clés API.'));
  var model = sh.models[lsGet(sh.lsModel)] ? lsGet(sh.lsModel) : 'claude-opus-5-5';
  return TMClaude.appeler({ key: key, model: model, maxTokens: 4000, effort: kind === 't' ? 'medium' : 'low', system: function () { return kind === 'i' ? SYS_IMG : SYS; }, schema: function () { return SCHEMAS[kind]; },
    content: function (schema) { return [{ type: 'text', text: schema ? text : text + '\n\nRéponds uniquement en JSON conforme à ce schéma : ' + JSON.stringify(SCHEMAS[kind]) }]; }
  }).then(function (r) {
    if (!r.res.ok) throw new Error(sh.apiErrorMessage(r.res, r.data));
    var cost = sh.usageCost(model, r.data.usage); sh.addStats(cost);
    if (window.TMCost) TMCost.noter({ t: 'titres', f: 'ambiance', c: 'verification', i: 'idees' }[kind] || 'autre', cost);
    var txt = (r.data.content || []).filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('');
    var j; try { j = sh.extractJson(txt); } catch (e) { throw new Error('Réponse illisible, réessaie.'); }
    return { j: j, cost: cost };
  });
}
var OFFICIAL = null;
function isOfficialName(t) {
  if (!OFFICIAL) { OFFICIAL = {}; (window.TM_OFFICIAL_CARDS || []).forEach(function (c) { if (c && c.n) OFFICIAL[String(c.n).toLowerCase()] = 1; if (c && c.f) OFFICIAL[String(c.f).toLowerCase()] = 1; }); }
  return !!OFFICIAL[String(t).toLowerCase()];
}
function generate(kind, around, one) {
  var ct = E.cardTexts();
  if (!ct.description && !ct.effects.length && !ct.title) { wst('Pose d’abord des icônes (ou écris un titre) : je lis la carte pour proposer.', true); return; }
  var bk = one ? kind + '1' : kind;
  busy[bk] = 1; renderWritingKeep(); wst(kind === 'c' ? 'Vérification…' : around ? 'Claude écrit 10 variantes…' : one ? 'Claude écrit 1 proposition…' : 'Claude écrit 10 propositions…');
  var angles = kind === 't' && !around ? pickAngles() : null;
  callClaude(kind, ask(kind, ct, angles, around, one)).then(function (o) {
    busy[bk] = 0;
    // Point 220 : une seule proposition = posée tout de suite sur la carte et ajoutée en tête de la liste.
    if (one && (kind === 't' || kind === 'f')) {
      var x1 = kind === 't' ? (o.j.titles || [])[0] : (o.j.flavors || [])[0];
      var t1 = x1 ? String(kind === 't' ? x1.title || '' : x1.text || '').trim().replace(/^[«"“\s]+|[»"”\s]+$/g, '').replace(/\.\s*$/, '') : '';
      if (!t1 || (kind === 't' && isOfficialName(t1))) { saveW(); renderWritingKeep(); wst('Pas de proposition utilisable, réessaie.', true); return; }
      if (kind === 't') { W.titles = [{ t: t1, idea: String(x1.idea || ''), angle: String(x1.angle || ''), links: String(x1.links || ''), missing: String(x1.missing || '') }].concat(W.titles.filter(function (y) { return y.t !== t1; })); hist('t', [t1]); }
      else { W.flavors = [{ t: t1, tone: x1.tone || '', angle: String(x1.angle || '') }].concat(W.flavors.filter(function (y) { return y.t !== t1; })); hist('f', [t1]); }
      var ok1 = kind === 't' ? E.applyTitle(t1) : E.applyFlavor(t1);
      saveW(); renderWriting();
      wst((ok1 ? 'Mis sur la carte' : 'Proposé (calque introuvable)') + ' (' + S().fmtUsd(o.cost) + ').', !ok1);
      return;
    }
    if (kind === 't') {
      // Point 180 : la proposition de départ reste en tête (gardée), les variantes suivent.
      if (around && W.lockT.indexOf(around.t) < 0) W.lockT.push(around.t);
      var locked = W.titles.filter(function (x) { return W.lockT.indexOf(x.t) >= 0; });
      if (around) locked = [around].concat(locked.filter(function (x) { return x.t !== around.t; }));
      var fresh = (o.j.titles || []).map(function (x, i) { return { t: String(x.title || '').trim().replace(/\.$/, ''), idea: String(x.idea || ''), angle: String(x.angle || '') || (angles && angles[i] ? angles[i][1] : ''),
        links: String(x.links || ''), missing: String(x.missing || ''), variant: !!around }; })
        .filter(function (x) { return x.t && !isOfficialName(x.t) && !locked.some(function (y) { return y.t.toLowerCase() === x.t.toLowerCase(); }); }).slice(0, 10);
      W.titles = locked.concat(fresh); hist('t', fresh.map(function (x) { return x.t; }));
    } else if (kind === 'f') {
      if (around && W.lockF.indexOf(around.t) < 0) W.lockF.push(around.t);
      var lockedF = W.flavors.filter(function (x) { return W.lockF.indexOf(x.t) >= 0; });
      if (around) lockedF = [around].concat(lockedF.filter(function (x) { return x.t !== around.t; }));
      var freshF = (o.j.flavors || []).map(function (x) { return { t: String(x.text || '').trim().replace(/^[«"“\s]+|[»"”\s]+$/g, '').replace(/\.\s*$/, ''), tone: x.tone || '', angle: String(x.angle || ''), variant: !!around }; })
        .filter(function (x) { return x.t; }).slice(0, 10);
      W.flavors = lockedF.concat(freshF); W.ideas = (o.j.effectIdeas || []).slice(0, 3); hist('f', freshF.map(function (x) { return x.t; }));
    } else W.check = { ok: !!o.j.ok, comment: String(o.j.comment || '') };
    saveW(); renderWriting();
    wst('Fait (' + S().fmtUsd(o.cost) + ').');
  }).catch(function (e) {
    busy[bk] = 0; renderWritingKeep();
    var m = (e && e.message) || String(e);
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) m = 'Connexion impossible à l’API Anthropic.';
    wst(m, true);
  });
}

// ---------- Illustrations (OpenAI) ----------
// 20 styles validés avec Julien (11 décembre 2026), 17 de plus au point 124 (14 décembre). Le 1er est toujours proposé ;
// les 3 autres sont tirés au sort, en évitant ceux vus récemment. Les consignes ne citent jamais un jeu, une marque ni un artiste.
// Point 122 : « Charte officielle » = une vraie photographie réaliste, sans planète ni couleurs imposées.
var STYLES = [
  ['Charte officielle', 'realistic photograph, like a real photo, natural light, true-to-life colors, simple framing'],
  ['Space opera peint', 'epic space opera digital painting, vast scale, dramatic lighting, rich saturated colors'],
  ['SF rétro années 70', 'retro 1970s science fiction paperback cover painting, airbrushed, bold shapes, warm vintage colors'],
  ['Cyberpunk néons', 'cyberpunk digital art, neon lights, night, magenta and cyan glow, high contrast'],
  ['Concept art industriel', 'industrial concept art, heavy machinery, hard surface design, muted metal tones, production design sketch-painting'],
  ['Peinture à l’huile épique', 'epic classical oil painting, visible brushstrokes, golden hour, romantic grandeur'],
  ['Peinture stylisée chaude', 'warm stylized painting with soft volumes, almost 3D, friendly shapes, glowing light, board game illustration feel'],
  ['Fantasy sombre gravée', 'dark engraved illustration, crosshatching, ink etching, ominous mood, limited palette'],
  ['Onirique surréaliste', 'dreamlike surrealist poetic painting, floating elements, soft pastel colors, strange calm'],
  ['Aquarelle naturaliste', 'naturalist watercolor illustration, delicate washes, paper texture, field-notebook feel'],
  ['Livre jeunesse', 'children’s book illustration, gentle, cute, rounded characters, soft colors, soft painted scenic background filling the whole image'],
  ['Cartoon humoristique', 'humorous cartoon, thick bold outlines, exaggerated expressions, flat bright colors'],
  ['Manga / anime', 'anime style illustration, clean cel shading, expressive, vivid sky'],
  ['Animation 3D', '3D animated film still, soft global illumination, appealing stylized characters and props'],
  ['BD ligne claire', 'European clear-line comic style, uniform clean black outlines, flat colors, precise backgrounds'],
  ['Icône flat design', 'flat design vector illustration, minimal geometric shapes, bold flat colors, centered symbol placed on a full-bleed colored background (sky gradient or stylized landscape suited to the subject) with a soft halo behind the symbol'],
  ['Affiche rétro 50s', '1950s retro space-age propaganda poster, bold limited colors, heroic composition, screen-print texture'],
  ['Pixel art', 'detailed pixel art, 16-bit video game style, limited palette, crisp pixels'],
  ['Blueprint', 'technical blueprint drawing, white lines on deep blue paper, schematic annotations without readable text'],
  ['Gravure scientifique', 'antique scientific engraving plate, fine line etching, encyclopedia illustration, a detailed engraved landscape or scene fills the whole image on aged sepia paper'],
  // Point 124 : 17 styles de plus (plusieurs genres de manga), décrits sans aucun nom de jeu, de marque ni d'artiste.
  ['Kawaii japonais', 'Japanese kawaii cartoon style, very cute round characters with big shiny eyes, soft pastel colors, clean outlines, cheerful mood'],
  ['Anime aquarelle douce', 'soft watercolor anime style, hand-painted backgrounds, gentle light, delicate pastel washes, nostalgic peaceful mood'],
  ['Chibi', 'chibi style, super-deformed characters with big heads and tiny bodies, playful poses, bright clean colors, cute and funny'],
  ['Manga shonen dynamique', 'dynamic shonen manga action style, speed lines, bold ink outlines, energetic poses, dramatic perspective, vivid colors'],
  ['Manga shojo', 'shojo manga style, romantic and luminous, sparkles and soft glows, elegant slender characters, flowers and light pastel tones'],
  ['Manga seinen', 'seinen manga style, realistic proportions, detailed ink rendering, dark mature atmosphere, muted colors, cinematic framing'],
  ['Dessin animé années 90', '1990s Western TV cartoon style, bold outlines, flat saturated colors, expressive exaggerated characters, painted cartoon backgrounds'],
  ['Gouache carte à collectionner', 'trading card game gouache painting, rich opaque colors, dramatic creature or scene portrait, painterly detailed background'],
  ['Fantasy peinte classique', 'classic painted fantasy illustration, rich oil and acrylic look, heroic composition, warm dramatic lighting, detailed scenery'],
  ['Gouache livre pour enfants', 'children’s picture book gouache painting, matte opaque colors, simple charming shapes, warm cozy mood, painted background filling the whole image'],
  ['Lavis d’encre et aquarelle', 'ink wash and watercolor travel sketchbook style, loose ink lines, transparent washes, paper texture, spontaneous on-location feel'],
  ['Estampe japonaise', 'Japanese woodblock print style, flat color areas, fine carved outlines, wood grain texture, traditional composition with stylized waves, clouds or mountains'],
  ['Photo macro', 'macro photography, extreme close-up of the subject, very shallow depth of field, creamy blurred background, crisp fine details'],
  ['Photo documentaire animalier', 'wildlife documentary photograph, telephoto lens, natural habitat, natural light, candid moment, realistic textures'],
  ['Diorama pâte à modeler', 'claymation stop-motion diorama, handmade modeling clay characters and props, visible fingerprints, miniature set, soft studio lighting'],
  ['Papier découpé en couches', 'layered cut paper art, several paper layers with soft shadows between them, depth effect, clean shapes, gentle colors'],
  ['Low poly 3D', 'low poly 3D render, faceted geometric shapes, flat shaded polygons, clean gradients, minimal stylized scene'],
  ['Synthwave néon', 'synthwave retro-futuristic art, neon pink and cyan glow, sunset gradient, grid horizon, 1980s retro mood'],
  ['Voxel / blocs cubiques', 'voxel art made of small cubic blocks, blocky cube-built characters and landscape, bright colors, isometric-friendly 3D look']
];
var LS_OAI = 'tm_openai_key', LS_OAI_M = 'tm_openai_model', LS_OAI_Q = 'tm_openai_quality', LS_RECENT = 'tm_assist_styles';
var OAI_MODELS = { 'gpt-image-2.6-flare': 'Rapide et pas cher (brouillons)', 'gpt-image-2.6-sunburst': 'Meilleure qualité (plus cher)' };
// Prix approximatifs par image (en $), d'après la grille publique d'OpenAI (décembre 2026).
var OAI_PRICE = { 'gpt-image-2.6-flare': { low: 0.006, medium: 0.02, high: 0.06 }, 'gpt-image-2.6-sunburst': { low: 0.013, medium: 0.053, high: 0.21 } };
var IMG = { ideas: null, styles: null, items: [], busy: false };
function oaiModel() { var m = lsGet(LS_OAI_M); return m || 'gpt-image-2.6-flare'; }
function oaiQuality() { var q = lsGet(LS_OAI_Q); return q === 'low' || q === 'high' ? q : 'medium'; }
function priceOne() { var p = OAI_PRICE[oaiModel()]; return p ? p[oaiQuality()] : null; }
function pickStyles() {
  var recent = jget(LS_RECENT, []), pool = [];
  for (var i = 1; i < STYLES.length; i++) if (recent.indexOf(i) < 0) pool.push(i);
  if (pool.length < 3) { pool = []; for (var j = 1; j < STYLES.length; j++) pool.push(j); recent = []; }
  var out = [0];
  while (out.length < 4) { var k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; out.push(k); }
  lsSet(LS_RECENT, JSON.stringify(recent.concat(out.slice(1)).slice(-9)));
  return out;
}
var IMG_LAST_N = 4;
function imagesHtml() {
  var key = lsGet(LS_OAI), p = priceOne();
  var h = '<div class="as-sec">Illustrations</div>';
  if (!key) h += '<div class="as-warn">Clé API OpenAI manquante : <a href="#" class="as-keys">⚙️ Paramètres → Clés API</a></div>';
  else h += '<div class="as-muted">Modèle et qualité des images : <a href="#" class="as-keys">⚙️ Paramètres → Clés API</a></div>';
  h += hintHtml('i');
  // Session 6, point 204 : on choisit 1 ou 4 illustrations à chaque fois.
  if (IMG.busy) h += '<button class="as-btn" disabled>' + SPIN + 'Dessin en cours…</button>';
  else h += '<div class="as-deep-row"><button class="as-btn" id="as-img-one">' + (IMG.items.length ? '💡 1 autre idée' : '🎨 Proposer 1 illustration') + coutImg(1, true) + '</button>' +
    '<button class="as-btn" id="as-img-new">' + (IMG.items.length ? '💡 4 autres idées' : '🎨 Proposer 4 illustrations') + coutImg(4, true) + '</button></div>';
  h += '<button class="as-btn alt" id="as-atelier" title="Grande fenêtre : assistant en étapes, retouches cumulables, historique">🖼️ Atelier d’images</button>';
  if (IMG.ideas) h += '<button class="as-btn alt" id="as-img-styles"' + (IMG.busy ? ' disabled' : '') + '>🖌️ Autres styles' + coutImg(IMG_LAST_N, false) + '</button>';
  if (p != null) h += '<div class="as-muted">Environ ' + esc(fmtUsd(p)) + ' par image + quelques centimes de Claude pour les idées.</div>';
  if (IMG.items.length) {
    h += '<div class="as-imgs">' + IMG.items.map(function (it, i) {
      return '<div class="as-img">' + (it.url ? '<img src="' + it.url + '" data-use="' + i + '" title="Cliquer pour la mettre sur la carte">' : '<div class="ph">' + (it.err ? esc(it.err) : '<span class="as-spin big"></span>') + '</div>') +
        '<b>' + esc(STYLES[it.style][0]) + '</b><br>' + esc(it.fr || '') +
        (it.url ? '<br><button class="as-btn alt as-refine" data-refine="' + i + '" title="Ouvrir cette image dans l’Atelier d’images : retouches, historique, aperçu du cadre">✏️ Peaufiner</button>' : '') +
        (it.url && lsGet(LS_OAI) ? '<br><button class="as-btn alt as-restyle" data-restyle="' + i + '"' + (IMG.busy ? ' disabled' : '') + ' title="Même idée, 4 images vraiment différentes (autres scènes, autres cadrages) dans 4 autres styles">🎨 Variantes de cette idée' + coutImg(4, true) + '</button>' : '') + '</div>';
    }).join('') + '</div><div class="as-muted">Clic sur une image = elle remplace l’illustration générée de la carte (Ctrl+Z pour annuler).</div>';
  }
  // Session 5, point 176 : toutes les images générées, gardées dans ce navigateur (même après fermeture de la page).
  if (GAL.list.length) h += '<details' + (GAL.open ? ' open' : '') + ' id="as-gal-box"><summary>🖼️ Toutes mes images (' + GAL.list.length + ')</summary><div class="as-imgs">' + GAL.list.map(function (it) {
    var d = new Date(it.t);
    return '<div class="as-img as-gal"><img src="' + it.thumb + '" data-gal="' + esc(it.id) + '" title="Remettre sur la carte"><button class="del" data-gal-del="' + esc(it.id) + '" title="Supprimer cette image">✕</button>' +
      '<b>' + esc((STYLES[it.style] || ['?'])[0]) + '</b> · ' + esc(d.toLocaleDateString('fr-FR')) + '<br>' + esc(it.fr || '') +
      // Point 125 : les mêmes boutons que les images du moment.
      '<br><button class="as-btn alt as-refine" data-gal-ref="' + esc(it.id) + '" title="Ouvrir cette image dans l’Atelier d’images : retouches, historique, aperçu du cadre">✏️ Peaufiner</button>' +
      (lsGet(LS_OAI) ? '<br><button class="as-btn alt as-restyle" data-gal-var="' + esc(it.id) + '"' + (IMG.busy ? ' disabled' : '') + ' title="Même idée, 4 images vraiment différentes (autres scènes, autres cadrages) dans 4 autres styles">🎨 Variantes de cette idée' + coutImg(4, true) + '</button>' : '') + '</div>';
  }).join('') + '</div><div class="as-muted">Clic sur une image = elle revient sur la carte. Les ' + GAL_MAX + ' dernières sont gardées.</div></details>';
  return h;
}
// Point 162 : petit prix estimé à côté de chaque bouton payant.
var SPIN = '<span class="as-spin"></span>';
// Prix d'un seul titre / texte : environ 40 % d'une série de 10 (la consigne et la fiche de la carte restent envoyées).
function TMCostOne(genre) { return window.TMCost ? TMCost.moyenne(genre) * 0.4 : null; }
function cout(genre, n, u) { return window.TMCost ? ' ' + TMCost.indice(genre, n, u) : ''; }
function coutImg(n, withIdeas) { var p = priceOne(); if (!window.TMCost) return ''; var u = (p != null ? p : TMCost.moyenne('images')) * n + (withIdeas ? TMCost.moyenne('idees') : 0); return ' ' + TMCost.indice('images', 1, u); }
function fmtUsd(v) { var sh = S(); return sh ? sh.fmtUsd(v) : '$' + v.toFixed(3); }
// ---------- Lot B, point 62 : Créateur de logo (corporations) ----------
// Points 84, 86, 87 et 93 : logo très fini sur FOND TRANSPARENT (PNG transparent demandé à OpenAI ; détourage
// automatique seulement en secours), seul texte possible = le nom de la corporation, et à chaque série des univers
// de graphistes RADICALEMENT différents (style, forme, symbole, palette, police tirés sans répéter les précédents).
var LOGO = { items: [], busy: false, name: '', withName: true };
var LS_LOGO_USED = 'tm_logo_deja_vus';
// [libellé, consigne en anglais, (vrai = seulement avec le nom écrit)]
var LOGO_CAT = {
  style: ['Style', [
    ['Emblème héraldique', 'heraldic crest emblem reinvented for a space-age company: symmetric, noble, finely engraved details'],
    ['Minimaliste géométrique', 'minimalist geometric mark built from a few perfect circles, lines and triangles, Swiss modernist precision'],
    ['Rétro-futuriste', 'retro-futurist 1960s space-age logo: streamlined curves, chrome accents, atomic-age optimism'],
    ['Industriel', 'heavy industrial logo: stencil and riveted-metal feel, bold blocky forms, engineering corporation'],
    ['Organique', 'organic biotech logo: flowing natural curves, leaf, cell and water forms'],
    ['Monogramme typographique', 'typographic monogram built from the initials of the company name, interlocking letters', true],
    ['Écusson de mission spatiale', 'space mission patch insignia: embroidered patch look, circular border, stars and orbit lines'],
    ['Néon', 'neon glow logo: luminous colored tubes, cyberpunk night vibe'],
    ['Relief métallique', 'polished metallic 3D badge with bevels, reflections and a premium finish'],
    ['Scientifique', 'scientific diagram logo: orbit paths, atom and molecule lines, precise thin strokes'],
    ['Art déco', 'art deco logo: sunburst rays, elegant symmetry, thin gold lines'],
    ['Constructiviste', 'constructivist poster emblem: bold diagonal dynamic shapes, strong flat colors'],
    ['Plat moderne', 'modern flat vector logo: bold simple shapes, a few solid colors, crisp edges'],
    ['Sceau gravé', 'engraved seal / official stamp look, fine guilloche linework like a banknote'],
    ['Espace négatif', 'clever negative-space logo: a second hidden shape appears in the empty space'],
    ['Pictogramme', 'bold pictogram logo: one strong iconic symbol, thick outlines, readable at tiny size']
  ]],
  shape: ['Forme', [
    ['Rond', 'circular badge'], ['Écusson', 'shield shape'], ['Hexagone', 'hexagonal shape'], ['Losange', 'diamond shape'],
    ['Triangle', 'triangular shape'], ['Anneau orbital', 'symbol surrounded by an orbital ring'], ['Étoile', 'star-shaped badge'], ['Sans cadre', 'free-standing symbol with no frame around it']
  ]],
  symbol: ['Symbole', [
    ['Planète', 'a planet'], ['Fusée', 'a rocket'], ['Dôme', 'a habitat dome'], ['Plante', 'a sprouting plant'], ['Engrenage', 'a gear'],
    ['Atome', 'an atom'], ['Cristal', 'a mineral crystal'], ['Goutte d’eau', 'a water drop'], ['Soleil', 'a sun'], ['Satellite', 'a satellite'],
    ['Éclair', 'a lightning bolt'], ['Montagne', 'a mountain'], ['ADN', 'a DNA helix'], ['Astéroïde', 'an asteroid'], ['Aile', 'a stylised wing'], ['Flamme', 'a flame']
  ]],
  palette: ['Palette', [
    ['Orange Mars', 'rusty Martian orange and deep red'], ['Bleu glacier', 'icy blues and white'], ['Vert biotech', 'fresh greens and teal'],
    ['Monochrome', 'a single dark color (monochrome)'], ['Noir et or', 'high-contrast black and gold'], ['Violet néon', 'neon violet and magenta'],
    ['Rouge et blanc', 'bold red and white'], ['Turquoise et corail', 'turquoise and coral'], ['Acier', 'steel grey and electric blue']
  ]],
  detail: ['Détail', [['Épuré', 'very clean, minimal details'], ['Normal', 'balanced level of detail'], ['Très détaillé', 'rich, intricate, highly finished details']]],
  font: ['Police du nom', [['Géométrique', 'clean geometric sans-serif lettering'], ['Avec empattement', 'classic elegant serif lettering'], ['Condensée industrielle', 'condensed industrial lettering'], ['Futuriste', 'rounded futuristic lettering'], ['Gravée', 'engraved capital lettering']]],
  namePos: ['Position du nom', [['Dessous', 'the name placed under the symbol'], ['Dessus', 'the name placed above the symbol'], ['À droite', 'the name placed to the right of the symbol'], ['En arc', 'the name curved in an arc around the symbol'], ['Intégré', 'the name integrated inside the emblem']]]
};
var LOGO_KEYS = ['style', 'shape', 'symbol', 'palette', 'detail', 'font', 'namePos'];
// Tirage sans répéter ce qui a déjà été montré (mémorisé dans le navigateur) ; la liste repart à zéro quand tout a été vu.
function logoDraw(n, withName, fixe) {
  var used = jget(LS_LOGO_USED, {}), out = [];
  for (var i = 0; i < n; i++) {
    var p = {};
    LOGO_KEYS.forEach(function (k) {
      if (fixe && fixe[k] != null) { p[k] = fixe[k]; return; }
      var all = LOGO_CAT[k][1].map(function (o, j) { return j; }).filter(function (j) { return withName || !LOGO_CAT[k][1][j][2]; });
      var seen = used[k] || [], taken = out.map(function (q) { return q[k]; });
      var pool = all.filter(function (j) { return seen.indexOf(j) < 0 && taken.indexOf(j) < 0; });
      if (!pool.length) { seen = []; pool = all.filter(function (j) { return taken.indexOf(j) < 0; }); if (!pool.length) pool = all; }
      p[k] = pool[Math.floor(Math.random() * pool.length)];
      seen.push(p[k]); used[k] = seen;
    });
    out.push(p);
  }
  lsSet(LS_LOGO_USED, JSON.stringify(used));
  return out;
}
function logoLib(p) { return [LOGO_CAT.style[1][p.style][0], LOGO_CAT.shape[1][p.shape][0].toLowerCase(), LOGO_CAT.symbol[1][p.symbol][0].toLowerCase(), LOGO_CAT.palette[1][p.palette][0].toLowerCase()].join(' · '); }
// Point 86 : les effets ne servent QUE d'inspiration ; le seul texte possible est le nom.
function logoInspiration(ct) {
  var act = [ct.description].concat(ct.effects || []).filter(Boolean).join(' ').replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 260);
  return act ? 'Inspiration only (NEVER write any of these words in the image): the company activity in the game is "' + act + '". ' : '';
}
function logoPrompt(name, withName, ct, p, extra) {
  var c = LOGO_CAT;
  return 'Highly polished professional logo for a fictional corporation of a science-fiction Mars colonisation board game, designed by a top branding agency. ' +
    'Style: ' + c.style[1][p.style][1] + '. Shape: ' + c.shape[1][p.shape][1] + '. Main symbol: ' + c.symbol[1][p.symbol][1] + '. Colors: ' + c.palette[1][p.palette][1] + '. Detail: ' + c.detail[1][p.detail][1] + '. ' +
    (withName && name ? 'The ONLY text in the image is the company name "' + name + '", spelled exactly like this, in ' + c.font[1][p.font][1] + ', ' + c.namePos[1][p.namePos][1] + '. No other words: no slogan, no tagline, no banner text, no sentence, no numbers. '
      : 'Absolutely no text: no letters, no words, no numbers. ') +
    logoInspiration(ct) + (extra ? extra + ' ' : '') +
    'Transparent background: only the logo itself, isolated, no background color, no backdrop, no square, no card, no mockup, no shadow on a surface, no photo. Centred with a small empty margin.';
}
function logoHtml() {
  if (!/^corporation/.test(E.templateName() || '')) return '';
  var key = lsGet(LS_OAI);
  var h = '<div class="as-sec">Créateur de logo</div><div class="as-muted">Logo sur fond transparent (seul le dessin est posé sur la carte), avec seulement le nom de la corporation. Chaque série tire des styles différents de ceux déjà vus. Clic sur un logo = il remplace celui de la carte (Ctrl+Z pour annuler) ; ✏️ Peaufiner = l’Atelier, pour le retravailler.</div>';
  if (!key) h += '<div class="as-warn">Clé API OpenAI manquante : <a href="#" class="as-keys">⚙️ Paramètres → Clés API</a></div>';
  h += '<input id="as-logo-name" class="as-input" style="width:100%;box-sizing:border-box;margin:4px 0;" placeholder="Nom de la corporation (sinon : le titre de la carte)" value="' + esc(LOGO.name) + '">';
  h += '<label class="as-muted" style="display:block;margin-bottom:4px;"><input type="checkbox" id="as-logo-txt"' + (LOGO.withName ? ' checked' : '') + '> Nom écrit dans le logo</label>';
  h += LOGO.busy ? '<button class="as-btn" disabled>' + SPIN + 'Dessin en cours…</button>' : '<button class="as-btn" id="as-logo-go"' + (key ? '' : ' disabled') + '>🏷️ ' + (LOGO.items.length ? '2 autres logos' : 'Créer 2 logos') + coutImg(2, false) + '</button>';
  if (LOGO.items.length) h += '<div class="as-imgs">' + LOGO.items.map(function (it, i) {
    return '<div class="as-img as-logo">' + (it.url ? '<img src="' + it.url + '" data-logo="' + i + '" title="Mettre ce logo sur la carte">' : '<div class="ph">' + (it.err ? esc(it.err) : '<span class="as-spin big"></span>') + '</div>') +
      (it.p ? '<span class="as-muted">' + esc(logoLib(it.p)) + '</span>' : '') +
      (it.url ? '<br><button class="as-btn alt as-refine" data-logo-ref="' + i + '" title="Ouvrir ce logo dans l’Atelier : discussion comme avec un graphiste, versions, retour arrière">✏️ Peaufiner</button>' : '') + '</div>';
  }).join('') + '</div>';
  return h;
}
function logoName() { var ct = E.cardTexts(); return LOGO.name || ct.title || ''; }
function createLogos() {
  var key = lsGet(LS_OAI); if (!key || LOGO.busy) return;
  var ct = E.cardTexts(), nm = logoName(), picks = logoDraw(2, LOGO.withName && !!nm);
  LOGO.busy = true; LOGO.items = picks.map(function (p) { return { url: null, err: '', p: p }; });
  renderWritingKeep(); wst('OpenAI dessine 2 logos (20 à 60 secondes)…');
  Promise.all(LOGO.items.map(function (it) {
    it.prompt = logoPrompt(nm, LOGO.withName, ct, it.p); it.fr = logoLib(it.p); it.logo = true; it.withName = LOGO.withName; it.name = nm;
    return drawOne(key, it.prompt, '1024x1024', { transparent: true }).then(function (url) { it.url = url; }).catch(function (e) { it.err = (e && e.message) || String(e); }).then(function () { renderWritingKeep(); });
  })).then(function () {
    LOGO.busy = false; renderWritingKeep();
    var bad = LOGO.items.filter(function (x) { return !x.url; });
    wst(bad.length ? bad.length + ' logo(s) en échec : ' + bad[0].err : '2 logos prêts : clique sur celui que tu veux mettre sur la carte.', !!bad.length);
  });
}
function useLogo(it) {
  if (!it || !it.url) return;
  var im = new Image(); im.crossOrigin = 'anonymous';
  im.onload = function () {
    var c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    c.getContext('2d').drawImage(im, 0, 0);
    if (E.hzPutLogo && E.hzPutLogo(c)) wst('Logo mis sur la carte.'); else wst('Le logo ne se pose que sur une corporation.', true);
  };
  im.onerror = function () { wst('Image illisible.', true); };
  im.src = it.url;
}
function wireLogo(box) {
  var nm = $('as-logo-name'); if (nm) { nm.oninput = function () { LOGO.name = nm.value; }; nm.addEventListener('keydown', function (e) { e.stopPropagation(); }); }
  var tx = $('as-logo-txt'); if (tx) tx.onchange = function () { LOGO.withName = tx.checked; };
  var go = $('as-logo-go'); if (go) go.onclick = createLogos;
  box.querySelectorAll('[data-logo]').forEach(function (im) { im.onclick = function () { useLogo(LOGO.items[Number(im.getAttribute('data-logo'))]); }; });
  box.querySelectorAll('[data-logo-ref]').forEach(function (b) { b.onclick = function () { if (window.TMAtelier) TMAtelier.open(LOGO.items[Number(b.getAttribute('data-logo-ref'))], 'logo'); }; });
}
// Point 84 (secours) : si le modèle a rendu un fond plein, on le retire en partant des bords (couleur du fond ± tolérance).
function detourer(url) {
  return new Promise(function (ok) {
    var im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = function () {
      try {
        var w = im.naturalWidth, h = im.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h;
        var x = c.getContext('2d'); x.drawImage(im, 0, 0);
        var d = x.getImageData(0, 0, w, h), a = d.data;
        function px(i, j) { return (j * w + i) * 4; }
        var corners = [px(0, 0), px(w - 1, 0), px(0, h - 1), px(w - 1, h - 1)];
        if (corners.every(function (k) { return a[k + 3] < 20; })) { ok(url); return; }   // déjà transparent
        var r = 0, g = 0, b = 0, n = 0;
        for (var i = 0; i < w; i += 8) [px(i, 0), px(i, h - 1)].forEach(function (k) { r += a[k]; g += a[k + 1]; b += a[k + 2]; n++; });
        for (var j = 0; j < h; j += 8) [px(0, j), px(w - 1, j)].forEach(function (k) { r += a[k]; g += a[k + 1]; b += a[k + 2]; n++; });
        r /= n; g /= n; b /= n;
        var T = 46, T2 = 80, seen = new Uint8Array(w * h), st = [];
        function dist(k) { var dr = a[k] - r, dg = a[k + 1] - g, db = a[k + 2] - b; return Math.sqrt(dr * dr + dg * dg + db * db); }
        function push(i, j) { var q = j * w + i; if (seen[q]) return; seen[q] = 1; if (dist(q * 4) < T) st.push(q); else seen[q] = 2; }
        for (i = 0; i < w; i++) { push(i, 0); push(i, h - 1); }
        for (j = 0; j < h; j++) { push(0, j); push(w - 1, j); }
        while (st.length) {
          var q = st.pop(), qi = q % w, qj = (q - qi) / w; a[q * 4 + 3] = 0;
          if (qi > 0) push(qi - 1, qj); if (qi < w - 1) push(qi + 1, qj); if (qj > 0) push(qi, qj - 1); if (qj < h - 1) push(qi, qj + 1);
        }
        // Bord adouci : les pixels du contour proches de la couleur du fond deviennent semi-transparents.
        for (q = 0; q < w * h; q++) if (seen[q] === 2) { var dd = dist(q * 4); if (dd < T2) a[q * 4 + 3] = Math.round(a[q * 4 + 3] * (dd - T) / (T2 - T)); }
        x.putImageData(d, 0, 0);
        ok(c.toDataURL('image/png'));
      } catch (e) { ok(url); }
    };
    im.onerror = function () { ok(url); };
    im.src = url;
  });
}
function wireImages(box) {
  wireLogo(box);
  var n = $('as-img-new'); if (n) n.onclick = function () { images(true, 4); };
  var n1 = $('as-img-one'); if (n1) n1.onclick = function () { images(true, 1); };
  var s = $('as-img-styles'); if (s) s.onclick = function () { images(false, IMG_LAST_N); };
  box.querySelectorAll('[data-use]').forEach(function (im) { im.onclick = function () { useImage(IMG.items[Number(im.getAttribute('data-use'))]); }; });
  box.querySelectorAll('[data-gal]').forEach(function (im) { im.onclick = function () { galGet(im.getAttribute('data-gal')).then(function (rec) { if (rec) useImage(rec); else wst('Image introuvable.', true); }); }; });
  box.querySelectorAll('[data-gal-del]').forEach(function (b) { b.onclick = function () { galDel(b.getAttribute('data-gal-del')); }; });
  var gb = $('as-gal-box'); if (gb) gb.ontoggle = function () { GAL.open = gb.open; };
  box.querySelectorAll('[data-refine]').forEach(function (b) { b.onclick = function () { if (window.TMAtelier) TMAtelier.open(IMG.items[Number(b.getAttribute('data-refine'))]); }; });
  box.querySelectorAll('[data-gal-ref]').forEach(function (b) { b.onclick = function () { galGet(b.getAttribute('data-gal-ref')).then(function (rec) { if (rec && window.TMAtelier) TMAtelier.open(rec); else if (!rec) wst('Image introuvable.', true); }); }; });
  var at = $('as-atelier'); if (at) at.onclick = function () { if (window.TMAtelier) TMAtelier.open(null); };
  box.querySelectorAll('[data-restyle]').forEach(function (b) { b.onclick = function () { restyle(IMG.items[Number(b.getAttribute('data-restyle'))]); }; });
  box.querySelectorAll('[data-gal-var]').forEach(function (b) { b.onclick = function () { galGet(b.getAttribute('data-gal-var')).then(function (rec) { if (rec) restyle(rec); else wst('Image introuvable.', true); }); }; });
}
function artSize() {
  var t = E.templateName() || '', w = (window.TMImport && window.TMImport.artWindow || {})[t];
  if (!w) return '1536x1024';
  var r = (w[2] - w[0]) / (w[3] - w[1]);
  return r > 1.25 ? '1536x1024' : r < 0.8 ? '1024x1536' : '1024x1024';
}
// Point 111 (14 décembre) : l'image remplit EXACTEMENT la zone blanche de la carte. OpenAI ne dessine qu'en 3 formats
// (carré, paysage 3:2, portrait 2:3) : on demande le plus proche, la consigne de cadrage donne le ratio exact de la zone,
// puis l'image est recadrée au centre à ce ratio en arrivant sur la carte (useImage, mode « cover »).
function artRatio() {
  var t = E.templateName() || '';
  if (/^corporation/.test(t)) return 956 / 646;   // fond de la corporation (sous le cadre)
  var w = (window.TMImport && window.TMImport.artWindow || {})[t];
  return w ? (w[2] - w[0]) / (w[3] - w[1]) : 1.5;
}
function artCompo() {
  var r = artRatio(), sz = artSize().split('x'), r0 = Number(sz[0]) / Number(sz[1]);
  var cut = r > r0 ? 'the top and bottom' : r < r0 ? 'the left and right sides' : '';
  var keep = r > r0 ? Math.round(100 * r0 / r) + '% of the height' : r < r0 ? Math.round(100 * r / r0) + '% of the width' : '';
  return 'Framing: the final card illustration has an aspect ratio of exactly ' + r.toFixed(2) + ':1 ' + (r > 2.5 ? '(a very wide panoramic band) ' : '') +
    (cut ? 'and is cut from the CENTER of this image: only the central ' + keep + ' is kept, ' + cut + ' are cropped away. ' : '. ') +
    'Group the whole main subject in the middle of that ' + r.toFixed(2) + ':1 area, small enough to fill only its central half, with plain background scenery all around it: ' +
    'the image will often be zoomed in about 2x, so nothing important may be placed outside the central half. ';
}
function artRules() { return (ART_RULES + ' ' + artCompo()).trim(); }
function images(newIdeas, n, autoUse) {
  var key = lsGet(LS_OAI);
  if (!key) { wst('Ajoute ta clé API OpenAI dans ⚙️ Paramètres → Clés API.', true); openKeys(); return Promise.resolve(false); }
  var ct = E.cardTexts();
  if (!ct.description && !ct.effects.length && !ct.title) { wst('Pose d’abord des icônes ou écris un titre : l’image part de la carte.', true); return Promise.resolve(false); }
  n = n === 1 ? 1 : 4; IMG_LAST_N = n;
  IMG.busy = true;
  if (IMG.items.length) IMG.prev = IMG.items.filter(function (x) { return x.url; }).concat(IMG.prev || []).slice(0, 12);
  // La première est toujours dans le style « Charte officielle » ; avec 4 images, 3 autres styles tirés au hasard.
  var styles = pickStyles().slice(0, n);
  var step = newIdeas || !IMG.ideas ? ideas(ct, styles) : Promise.resolve(IMG.ideas);
  IMG.items = styles.map(function (s) { return { style: s, fr: '', url: null, err: '' }; });
  var mot = n === 1 ? 'une idée d’image' : n + ' idées d’images';
  renderWritingKeep(); wst(newIdeas || !IMG.ideas ? 'Claude imagine ' + mot + '…' : 'Dessin de ' + n + ' nouveaux styles…');
  return step.then(function (ids) {
    IMG.ideas = ids; IMG.styles = styles;
    IMG.items.forEach(function (it, i) { it.fr = (ids[i] || ids[0]).fr; it.prompt = (ids[i] || ids[0]).prompt; });
    renderWritingKeep(); wst(n === 1 ? 'OpenAI dessine l’image (20 à 60 secondes)…' : 'OpenAI dessine les ' + n + ' images (20 à 60 secondes)…');
    return Promise.all(IMG.items.map(function (it, i) {
      var idea = ids[i] || ids[0];
      var prompt = idea.prompt + '. Art style: ' + STYLES[it.style][1] + '. ' + artRules();
      return drawOne(key, prompt).then(function (url) { it.url = url; galAdd(it); }).catch(function (e) { it.err = (e && e.message) || String(e); }).then(function () { renderWritingKeep(); });
    }));
  }).then(function () {
    IMG.busy = false; renderWritingKeep();
    var bad = IMG.items.filter(function (x) { return !x.url; }), ok = IMG.items.filter(function (x) { return x.url; });
    // Générateur (point 194) : la première image réussie est posée tout de suite sur la carte.
    if (autoUse && ok.length) { useImage(ok[0]); wst('Illustration posée sur la carte (Ctrl+Z pour l’enlever).'); return true; }
    wst(bad.length ? bad.length + ' image(s) en échec : ' + bad[0].err : (n === 1 ? 'Image prête : clique dessus pour la mettre sur la carte.' : n + ' images prêtes : clique sur celle que tu veux.'), !!bad.length);
    return !bad.length;
  }).catch(function (e) {
    IMG.busy = false; IMG.items = IMG.items.filter(function (x) { return x.url; }); renderWritingKeep();
    wst((e && e.message) || String(e), true);
    return false;
  });
}
// Session 3, points 95-96 ; points 12 et 14 (13 décembre) : marge de 15 à 20 % sur chaque bord (Julien cadre ensuite),
// image iconique qui suggère l'effet de la carte par la scène, sans texte ni chiffre, icônes du jeu rares et discrètes.
var ART_RULES = 'Card illustration, iconic: one clear main subject with a readable silhouette even at small size; the scene subtly suggests what the card does, ' +
  'through realistic objects, places and actions (not through symbols). ' +
  'Safe margins for cropping: keep the main subject and every key element (faces, heads, hands, key objects) inside the central area, with 15 to 20% of free background on EVERY edge (left, right, top and bottom); ' +
  'nothing important touches or comes near an edge; the outer band shows only background scenery (sky, ground, landscape) so the image can be cropped and zoomed freely. ' +
  'Full-bleed background: the whole image is filled edge to edge with a colored scene or textured background (landscape, sky, gradient, lighting effect) that suits the subject, ' +
  'never a plain white, empty or transparent background. No text, no letters, no numbers, no digits, no logo, no card frame, no border. ' +
  'No game icons or UI symbols, unless the description explicitly asks for one small discreet symbol.';
// Point 14 : consigne commune des idées d'images (Claude).
function iconicRule(nb) {
  return 'Chaque image doit SUGGÉRER SUBTILEMENT ce que fait la carte : on devine l’effet en regardant, sans le lire. Pars des effets réels de la carte (productions, ressources, tuiles, badges, PV) ' +
    'et montre-les par la scène, avec des objets, des lieux et des actions réalistes (ex. production de titane = une mine ou une cargaison de métal brut ; chaleur = un paysage qui fond ; colonie = une base éclairée sur une lune). ' +
    'Le titre et le texte d’ambiance donnent le thème, mais l’effet prime. Un seul sujet principal, une silhouette lisible en petit, pas de détails inutiles. Jamais de texte ni de chiffre dans l’image. ' +
    (nb > 1 ? 'Les icônes du jeu (symboles de ressources, de PV, de badges) ne sont pas interdites mais RARES : au plus UNE des ' + nb + ' idées en contient une, petite et discrète, jamais comme sujet principal ; les autres n’en ont aucune. '
      : 'En général aucune icône du jeu (symboles de ressources, de PV, de badges) ; si c’est vraiment utile, une seule, petite et discrète, jamais comme sujet principal. ') +
    'Cadrage : plan assez large, sujet principal au centre avec 15 à 20 % de marge vide sur chaque bord (on doit pouvoir recadrer sans couper une tête ou un objet clé), décor qui remplit toute l’image. ' +
    // Point 122 : le décor et la palette suivent le sujet (ex. du bétail = une vache dans un pré sur Terre).
    'Le DÉCOR et la PALETTE suivent le sujet de la carte (Terre, campagne, mer, ville, intérieur, espace, lune…) : la planète Mars et ses tons rouille seulement si le sujet l’appelle. ' +
    REF_RULE_FR + ' ';
}
function ideas(ct, styles) {
  var nb = styles.length;
  var txt = (nb === 1 ? 'Imagine 1 illustration pour cette carte, à partir du titre, du texte d’ambiance et des effets. Elle doit être ICONIQUE (règles ci-dessous). ' +
      'Elle sera dessinée dans ce style : ' + STYLES[styles[0]][0] + '. '
    : 'Imagine ' + nb + ' illustrations TRÈS différentes pour cette carte, à partir du titre, du texte d’ambiance et des effets. ' +
      'Chacune doit être ICONIQUE (règles ci-dessous). ' +
      'Les ' + nb + ' idées montrent ' + nb + ' scènes ou sujets différents. Elles seront dessinées dans ces styles, dans l’ordre : ' + styles.map(function (s) { return STYLES[s][0]; }).join(', ') + '. ') +
    iconicRule(nb) +
    '"fr" = l’idée en 6 à 12 mots en français. "prompt" = description de la scène EN ANGLAIS pour un générateur d’images (sujet, cadrage, éléments clés, ambiance), ' +
    '40 à 70 mots, sans nom de jeu, de marque, d’auteur ni d’artiste, sans texte écrit dans l’image.';
  return callClaude('i', ask('i', ct, txt)).then(function (o) {
    // (l'idée de l'auteur pour les illustrations est ajoutée par ask() quand la case est remplie)
    var l = (o.j.ideas || []).filter(function (x) { return x && x.prompt; }).map(function (x) { return { fr: String(x.fr || ''), prompt: String(x.prompt) }; });
    if (!l.length) throw new Error('Claude n’a pas proposé d’idée, réessaie.');
    return l.slice(0, nb);
  });
}
// Point 84 : opts.transparent = PNG à fond transparent demandé à OpenAI (background « transparent ») ; si le modèle
// refuse ce réglage, on redemande sans, puis le fond est retiré par détourage automatique (secours).
// Point 121 : image refusée par le filtre de sécurité d'OpenAI (souvent une référence à un personnage de marque) :
// message clair en français, et UNE seule relance par image, avec une description réécrite par Claude encore plus
// éloignée de la référence (jamais de boucle).
function isSafetyMsg(m) { return /safety|moderation|content[_ ]?policy|rejected|not allowed|inappropriate|violat/i.test(String(m || '')); }
var SAFETY_FR = 'image refusée par le filtre de sécurité d’OpenAI (sans doute une référence trop proche d’un personnage ou d’une marque protégés)';
function rewriteSafe(prompt) {
  var txt = 'Le générateur d’images a REFUSÉ cette description (filtre de sécurité), sans doute parce qu’elle évoque un personnage, une créature ou une marque protégés : « ' + prompt + ' ». ' +
    'Réécris-la pour qu’elle passe : garde le même sujet, le même décor, le même style et les mêmes consignes de cadrage, mais remplace toute référence par une créature ou un personnage ' +
    'entièrement ORIGINAL décrit en détail (animal réel d’inspiration, morphologie, couleurs, yeux, oreilles, queue, attitude, effets), encore plus éloigné de la référence, ' +
    'sans aucun nom propre ni signe distinctif. Donne exactement 1 idée : "fr" = l’idée en 6 à 12 mots en français, "prompt" = la description complète EN ANGLAIS.';
  return callClaude('i', txt).then(function (o) {
    var x = (o.j.ideas || [])[0]; if (!x || !x.prompt) throw new Error('pas de réécriture');
    return String(x.prompt);
  });
}
function drawOne(key, prompt, size, opts) {
  return drawOne0(key, prompt, size, opts).catch(function (e) {
    if (!(e && e.safety) || (opts && opts.noRetry)) throw e;
    var o2 = {}; for (var k in (opts || {})) o2[k] = opts[k]; o2.noRetry = true;
    if (typeof wst === 'function') wst('Image refusée par le filtre d’OpenAI : nouvel essai avec une description plus originale…');
    return rewriteSafe(prompt).then(function (p2) { return drawOne0(key, p2, size, o2); }, function () { throw e; })
      .catch(function (e2) { throw (e2 && e2.safety) ? new Error(SAFETY_FR + ', même après un nouvel essai : reformule l’idée') : e2; });
  });
}
function drawOne0(key, prompt, size, opts) {
  var model = oaiModel(), q = oaiQuality(), tr = !!(opts && opts.transparent);
  function go(withQ) {
    var body = { model: model, prompt: prompt, n: 1, size: size || artSize() };
    if (withQ) body.quality = q;
    if (tr) { body.background = 'transparent'; body.output_format = 'png'; }
    return fetch('https://api.openai.com/v1/images/generations', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key }, body: JSON.stringify(body) })
      .then(function (res) { return res.json().catch(function () { return {}; }).then(function (d) { return { res: res, d: d }; }); });
  }
  return go(true).then(function (r) {
    if (!r.res.ok && r.res.status === 400 && /quality/i.test(JSON.stringify(r.d))) return go(false);
    if (!r.res.ok && r.res.status === 400 && tr && /background|output_format|transparen/i.test(JSON.stringify(r.d))) { tr = false; return go(true); }
    return r;
  }).then(function (r) {
    if (!r.res.ok) {
      var m = (r.d && r.d.error && r.d.error.message) || ('erreur ' + r.res.status);
      if (r.res.status === 401) m = 'clé OpenAI refusée';
      else if (r.res.status === 404 || /model/i.test(m) && /not|exist|found/i.test(m)) m = 'modèle « ' + model + ' » inconnu (change-le dans ⚙️ Paramètres → Clés API)';
      else if (r.res.status === 429) m = 'limite ou crédit OpenAI atteint';
      else if (isSafetyMsg(m) || (r.d && r.d.error && isSafetyMsg(r.d.error.code))) { var se = new Error(SAFETY_FR); se.safety = true; throw se; }
      else m = 'OpenAI a refusé la demande (erreur ' + r.res.status + ' : ' + m + ')';
      throw new Error(m);
    }
    var d0 = (r.d.data || [])[0] || {};
    if ((d0.b64_json || d0.url) && window.TMCost) TMCost.noter('images', priceOne() || TMCost.DEFAUT.images);
    var u = d0.b64_json ? 'data:image/png;base64,' + d0.b64_json : d0.url;
    if (!u) throw new Error('réponse sans image');
    return opts && opts.transparent ? detourer(u) : u;
  }).catch(function (e) {
    if (e && e.safety) throw e;
    var m = (e && e.message) || String(e);
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) m = 'connexion impossible à OpenAI';
    throw new Error(m);
  });
}
// Session 3, points 94 et 101 : « Variantes de cette idée » : même idée, 4 scènes vraiment différentes dans 4 autres styles.
function pickOtherStyles(cur) {
  var pool = []; for (var i = 0; i < STYLES.length; i++) if (i !== cur) pool.push(i);
  var out = []; while (out.length < 4 && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return out;
}
// Session 3, point 101 : même idée, mais 4 images radicalement différentes (autres scènes, cadrages, moments), chacune dans un autre style.
function restyle(src) {
  var key = lsGet(LS_OAI); if (!key || !src || !src.url || IMG.busy) return;
  var ct = E.cardTexts();
  IMG.busy = true;
  IMG.prev = IMG.items.filter(function (x) { return x.url; }).concat(IMG.prev || []).slice(0, 12);
  var styles = pickOtherStyles(src.style);
  IMG.items = styles.map(function (st) { return { style: st, fr: src.fr, url: null, err: '' }; });
  renderWritingKeep(); wst('Claude imagine 4 variantes de cette idée…');
  var txt = 'L’auteur aime cette idée d’illustration : « ' + (src.fr || '') + ' »' + (src.prompt ? ' (description : ' + src.prompt + ')' : '') + '. ' +
    'Garde la MÊME IDÉE (le même sujet, le même sens), mais imagine 4 images RADICALEMENT différentes entre elles et de l’originale : ' +
    'autre point de vue, autre cadrage, autre moment de l’histoire, autres éléments mis en avant, autre composition. Jamais la même scène redessinée. ' +
    'Elles seront dessinées dans ces styles, dans l’ordre : ' + styles.map(function (k) { return STYLES[k][0]; }).join(', ') + '. ' +
    iconicRule(4) +
    '"fr" = l’idée en 6 à 12 mots en français. "prompt" = description de la scène EN ANGLAIS pour un générateur d’images (sujet, cadrage, éléments clés, ambiance), ' +
    '40 à 70 mots, sans nom de jeu, de marque, d’auteur ni d’artiste, sans texte écrit dans l’image.';
  callClaude('i', ask('i', ct, txt)).then(function (o) {
    var l = (o.j.ideas || []).filter(function (x) { return x && x.prompt; }).map(function (x) { return { fr: String(x.fr || ''), prompt: String(x.prompt) }; });
    if (!l.length) throw new Error('Claude n’a pas proposé de variante, réessaie.');
    IMG.items.forEach(function (it, i) { var v = l[i] || l[0]; it.fr = v.fr; it.prompt = v.prompt; });
    renderWritingKeep(); wst('OpenAI dessine les 4 variantes (20 à 60 secondes)…');
    return Promise.all(IMG.items.map(function (it) {
      return drawOne(key, it.prompt + '. Art style: ' + STYLES[it.style][1] + '. ' + artRules()).then(function (url) { it.url = url; galAdd(it); }).catch(function (e) { it.err = (e && e.message) || String(e); }).then(function () { renderWritingKeep(); });
    }));
  }).then(function () {
    IMG.busy = false; renderWritingKeep();
    var bad = IMG.items.filter(function (x) { return !x.url; });
    wst(bad.length ? bad.length + ' image(s) en échec : ' + bad[0].err : '4 variantes prêtes (l’image de départ est dans « Toutes mes images »).', !!bad.length);
  }).catch(function (e) {
    IMG.busy = false; IMG.items = IMG.items.filter(function (x) { return x.url; }); renderWritingKeep();
    wst((e && e.message) || String(e), true);
  });
}
function useImage(it) {
  if (!it || !it.url) return;
  var im = new Image(); im.crossOrigin = 'anonymous';
  im.onload = function () {
    var c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    c.getContext('2d').drawImage(im, 0, 0);
    // L'illustration générée précédente est remplacée (pas empilée).
    Object.keys(window.aLayers || {}).forEach(function (id) { var l = aLayers[id]; if (l && l.type === 'userFile' && l.filename === 'illustration générée') E.removeLayer(id); });
    var tpl = E.templateName();
    // Point 111 : l'image remplit toute la zone blanche (recadrée au centre au ratio exact de la zone).
    var ok = window.TMImport && window.TMImport.placeArt(c, tpl, 'illustration générée', 'cover');
    if (!ok) { wst('Ce modèle de carte n’a pas de fenêtre d’illustration connue.', true); return; }
    // Point 179 : l'idée et la description de l'image restent attachées à elle, pour les prochains titres et textes.
    if (aLayers[ok]) { aLayers[ok]._artIdea = it.fr || ''; aLayers[ok]._artPrompt = it.prompt || ''; }
    if (typeof drawProject === 'function') drawProject();
    if (typeof saveToHistory === 'function') saveToHistory();
    wst('Illustration mise sur la carte (style ' + STYLES[it.style][0] + ').');
  };
  im.onerror = function () { wst('Image illisible.', true); };
  im.src = it.url;
}

// ---------- Galerie des images générées (session 5, point 176) ----------
// IndexedDB (le stockage local classique est trop petit pour des images) : une vignette + l'image entière + son idée.
var GAL = { list: [], open: false }, GAL_MAX = 60;
function galDb() {
  return new Promise(function (ok, ko) {
    if (!window.indexedDB) { ko(new Error('IndexedDB indisponible')); return; }
    var r = indexedDB.open('tm_galerie', 1);
    r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains('img')) r.result.createObjectStore('img', { keyPath: 'id' }); };
    r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ko(r.error); };
  });
}
function galLoad() {
  galDb().then(function (db) {
    var out = [], q = db.transaction('img').objectStore('img').openCursor();
    q.onsuccess = function (e) {
      var c = e.target.result;
      if (c) { var v = c.value; out.push({ id: v.id, thumb: v.thumb, fr: v.fr, prompt: v.prompt, style: v.style, t: v.t }); c.continue(); return; }
      // Une image ajoutée pendant la lecture (galAdd) est gardée : la lecture ne l'écrase pas.
      var have = {}; out.forEach(function (x) { have[x.id] = 1; });
      GAL.list = GAL.list.filter(function (x) { return !have[x.id]; }).concat(out).sort(function (a, b) { return b.t - a.t; });
      if (tab === 'wri') renderWritingKeep();
    };
  }).catch(function () {});
}
function galThumb(url) {
  return new Promise(function (ok) {
    var im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = function () {
      try {
        var k = Math.min(1, 260 / Math.max(1, im.naturalWidth)), c = document.createElement('canvas');
        c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.8));
      } catch (e) { ok(url); }
    };
    im.onerror = function () { ok(url); }; im.src = url;
  });
}
function galAdd(it) {
  if (!it || !it.url) return;
  galThumb(it.url).then(function (thumb) {
    var rec = { id: 'g' + Date.now() + '-' + Math.floor(Math.random() * 1e6), url: it.url, thumb: thumb, fr: it.fr || '', prompt: it.prompt || '', style: it.style, t: Date.now() };
    return galDb().then(function (db) {
      var tx = db.transaction('img', 'readwrite'), os = tx.objectStore('img');
      os.put(rec);
      GAL.list.unshift({ id: rec.id, thumb: thumb, fr: rec.fr, prompt: rec.prompt, style: rec.style, t: rec.t });
      while (GAL.list.length > GAL_MAX) os.delete(GAL.list.pop().id);
      tx.oncomplete = function () { if (tab === 'wri') renderWritingKeep(); };
      setTimeout(function () { if (tab === 'wri') renderWritingKeep(); }, 0);
    });
  }).catch(function () {});
}
function galGet(id) {
  return galDb().then(function (db) { return new Promise(function (ok) { var q = db.transaction('img').objectStore('img').get(id); q.onsuccess = function () { ok(q.result || null); }; q.onerror = function () { ok(null); }; }); }).catch(function () { return null; });
}
function galDel(id) {
  GAL.list = GAL.list.filter(function (x) { return x.id !== id; });
  galDb().then(function (db) { db.transaction('img', 'readwrite').objectStore('img').delete(id); }).catch(function () {});
  renderWritingKeep();
}

// ---------- ⚙️ Paramètres → Clés API : les deux clés au même endroit ----------
function keysSection() {
  var host = $('stab-params'); if (!host || $('keys-section')) return;
  var sec = document.createElement('div');
  sec.className = 'smod-section'; sec.id = 'keys-section';
  sec.innerHTML = '<div class="smod-section-title">Clés API</div>' +
    '<div class="smod-label" style="margin-bottom:4px">Clé Claude (Anthropic) : import, équilibrage détaillé, générateur, titres et textes d’ambiance</div>' +
    '<input class="as-in" id="key-claude" type="password" autocomplete="off" placeholder="sk-ant-…">' +
    '<div class="smod-label" style="margin:8px 0 4px">Clé OpenAI : illustrations</div>' +
    '<input class="as-in" id="key-openai" type="password" autocomplete="off" placeholder="sk-…">' +
    '<div class="smod-row" style="margin-top:6px"><span class="smod-label">Modèle d’image</span><select class="as-in" id="key-oai-model" style="width:60%"></select></div>' +
    '<div class="smod-row"><span class="smod-label">Qualité d’image</span><select class="as-in" id="key-oai-q" style="width:60%"><option value="low">Basse</option><option value="medium">Moyenne</option><option value="high">Haute</option></select></div>' +
    '<div class="smod-row"><span class="smod-label">Autre modèle (nom exact)</span><input class="as-in" id="key-oai-custom" style="width:60%" placeholder="facultatif"></div>' +
    '<div class="smod-row"><button class="smod-btn" id="key-save">Enregistrer</button><button class="smod-btn" id="key-forget">Effacer les clés</button></div>' +
    '<div class="smod-label" id="key-msg">Les clés restent dans ce navigateur, elles ne sont envoyées qu’à Anthropic et OpenAI.</div>';
  host.insertBefore(sec, host.firstChild);
  $('key-save').onclick = function () {
    var sh = S(), c = $('key-claude').value.trim(), o = $('key-openai').value.trim(), cu = $('key-oai-custom').value.trim();
    if (sh) { if (c) lsSet(sh.lsKey, c); else try { localStorage.removeItem(sh.lsKey); } catch (e) {} }
    if (o) lsSet(LS_OAI, o); else try { localStorage.removeItem(LS_OAI); } catch (e) {}
    lsSet(LS_OAI_M, cu || $('key-oai-model').value); lsSet(LS_OAI_Q, $('key-oai-q').value);
    $('key-msg').textContent = '✅ Enregistré : clé Claude ' + (c ? 'présente' : 'absente') + ', clé OpenAI ' + (o ? 'présente' : 'absente') + '.';
    syncKeyFields(); if (tab === 'wri') renderWritingKeep();
  };
  $('key-forget').onclick = function () {
    var sh = S(); try { if (sh) localStorage.removeItem(sh.lsKey); localStorage.removeItem(LS_OAI); } catch (e) {}
    fillKeys(); $('key-msg').textContent = 'Clés effacées de ce navigateur.'; syncKeyFields(); if (tab === 'wri') renderWritingKeep();
  };
  fillKeys();
  var btn = $('settings-btn'); if (btn) btn.addEventListener('click', fillKeys);
}
function fillKeys() {
  var sh = S(); if (!$('key-claude')) return;
  $('key-claude').value = (sh && lsGet(sh.lsKey)) || '';
  $('key-openai').value = lsGet(LS_OAI) || '';
  var m = oaiModel();
  $('key-oai-model').innerHTML = Object.keys(OAI_MODELS).map(function (k) { return '<option value="' + k + '">' + esc(OAI_MODELS[k]) + '</option>'; }).join('') +
    (OAI_MODELS[m] ? '' : '<option value="' + esc(m) + '">' + esc(m) + '</option>');
  $('key-oai-model').value = m; $('key-oai-q').value = oaiQuality(); $('key-oai-custom').value = '';
}
// Les champs de clé des autres fenêtres (import, équilibrage, générateur) suivent.
function syncKeyFields() { var sh = S(); ['imp-key', 'eq-key', 'gen-key'].forEach(function (id) { if ($(id) && sh) $(id).value = lsGet(sh.lsKey) || ''; }); }
function openKeys() {
  try { openSettings(); switchSettingsTab('params'); } catch (e) {}
  fillKeys();
  var sec = $('keys-section'); if (sec) { sec.scrollIntoView({ block: 'start' }); var f = !$('key-claude').value ? $('key-claude') : $('key-openai'); f.focus(); }
}
// ---------- ⚙️ Paramètres → Dépenses d'API (point 164) ----------
function depensesSection() {
  var host = $('stab-params'); if (!host || $('depenses-section') || !window.TMCost) return;
  var sec = document.createElement('div');
  sec.className = 'smod-section'; sec.id = 'depenses-section';
  var k = $('keys-section');
  if (k && k.nextSibling) host.insertBefore(sec, k.nextSibling); else host.appendChild(sec);
  renderDepenses();
  document.addEventListener('tm-depense', renderDepenses);
  var btn = $('settings-btn'); if (btn) btn.addEventListener('click', renderDepenses);
}
function renderDepenses() {
  var sec = $('depenses-section'); if (!sec) return;
  var l = TMCost.liste(), tot = 0, byK = {}, byD = {};
  l.forEach(function (e) {
    tot += e.usd; byK[e.k] = (byK[e.k] || 0) + e.usd;
    var d = new Date(e.t).toLocaleDateString('fr-FR'); byD[d] = (byD[d] || 0) + e.usd;
  });
  var F = TMCost.format, h = '<div class="smod-section-title">Dépenses d’API</div>';
  h += '<div class="smod-label">Estimation des sommes payées avec tes clés (gardée dans ce navigateur). Le montant exact est sur ta facture Anthropic / OpenAI.</div>';
  if (!l.length) h += '<div class="smod-label" style="margin-top:6px">Aucune dépense notée pour l’instant.</div>';
  else {
    h += '<div class="smod-label" style="margin-top:6px"><b>Total : ' + F(tot) + '</b> (' + l.length + ' appel' + (l.length > 1 ? 's' : '') + ')</div>';
    h += '<div class="smod-label" style="margin-top:6px">Par fonction</div><table>' + Object.keys(byK).sort(function (x, y) { return byK[y] - byK[x]; }).map(function (x) {
      return '<tr><td>' + esc(TMCost.NOMS[x] || x) + '</td><td class="n">' + F(byK[x]) + '</td></tr>'; }).join('') + '</table>';
    h += '<div class="smod-label">Par jour</div><table>' + Object.keys(byD).slice(0, 14).map(function (x) { return '<tr><td>' + esc(x) + '</td><td class="n">' + F(byD[x]) + '</td></tr>'; }).join('') + '</table>';
    h += '<details><summary class="smod-label">Détail des derniers appels</summary><table>' + l.slice(0, 60).map(function (e) {
      var d = new Date(e.t);
      return '<tr><td>' + esc(d.toLocaleDateString('fr-FR') + ' ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })) + '</td><td>' + esc(TMCost.NOMS[e.k] || e.k) + '</td><td class="n">' + F(e.usd) + '</td></tr>';
    }).join('') + '</table></details>';
  }
  h += '<div class="smod-row"><button class="smod-btn" id="dep-reset">Remettre à zéro</button></div>';
  sec.innerHTML = h;
  $('dep-reset').onclick = function () { TMCost.vider(); renderDepenses(); TMCost.majBoutons && TMCost.majBoutons(); };
}
function boot() { mount(); keysSection(); depensesSection(); galLoad(); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
// Point 15 : outils partagés avec l'Atelier d'images (js/atelier-images.js).
var IMG_API = { LOGO_CAT: LOGO_CAT, LOGO_KEYS: LOGO_KEYS, logoDraw: logoDraw, logoLib: logoLib, logoPrompt: logoPrompt, logoName: logoName, useLogo: useLogo, detourer: detourer, dictate: dictate, stopDictation: stopDictation, STYLES: STYLES, ART_RULES: ART_RULES, artRules: artRules, iconicRule: iconicRule, drawOne: drawOne, useImage: useImage, galAdd: galAdd, galGet: galGet, callClaude: callClaude, ask: ask,
  priceOne: priceOne, oaiModel: oaiModel, oaiQuality: oaiQuality, artSize: artSize, coutImg: coutImg, fmtUsd: fmtUsd, keyOai: function () { return lsGet(LS_OAI); }, openKeys: function () { openKeys(); }, wst: wst, SPIN: SPIN, isSafetyMsg: isSafetyMsg, SAFETY_FR: SAFETY_FR };
window.TMAssist = { img: IMG_API, autoCost: autoCost, autoImage: function () { try { setTab('wri'); } catch (e) {} return images(true, 1, true); }, hasImageKey: function () { return !!lsGet(LS_OAI); }, resetCard: resetCard, tick: function () { lastSig = ''; tick(); }, setTab: setTab, styles: STYLES, pickStyles: pickStyles, renderWriting: renderWriting, state: { W: W, IMG: IMG, bal: bal } };
})();
