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
  '#cmcanvas { max-width: calc(100vw - var(--sidebar) - var(--tm-cols, 660px)) !important; }',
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
  '.as-ajout { display: flex; align-items: center; gap: 4px; padding: 2px 0; font-size: 12px; } .as-ajout-l { flex: 1 1 auto; min-width: 0; overflow-wrap: anywhere; } .as-ajout b.pos { color: #6fd08c; } .as-ajout b.neg { color: #ff8a80; } .as-ajout .as-btn { padding: 1px 7px; min-width: 0; }' +
  '.as-ajout-form { display: flex; gap: 4px; margin: 4px 0 2px; } .as-ajout-form input { min-width: 0; padding: 3px 5px; background: #0a1828; border: 1px solid var(--border); color: var(--text); border-radius: 4px; font-size: 12px; } #as-aj-l { flex: 1 1 auto; } #as-aj-v { width: 62px; flex: none; } .as-ajout-form .as-btn { flex: none; }' +
  '.as-sims { margin: 2px 0 4px; } .as-sim { padding: 2px 0; font-size: 12px; } .as-sim a { color: var(--gold); text-decoration: none; } .as-sim a:hover { text-decoration: underline; }',
  '.as-auto { display: inline-flex; align-items: center; gap: 3px; margin-left: 6px; font-size: 11.5px; color: var(--muted); cursor: pointer; } .as-auto input { margin: 0; }',
  '.as-prop { display: flex; gap: 5px; align-items: flex-start; padding: 4px 3px; border-bottom: 1px solid rgba(255,255,255,0.06); }',
  '.as-prop .t { flex: 1; cursor: pointer; } .as-prop .t:hover { color: var(--gold); }',
  '.as-hint { display: flex; gap: 4px; margin: 2px 0 6px; align-items: flex-start; } .as-hint .as-in { flex: 1; min-width: 0; font-size: 12px; }',
  // Point 300 : champs d'idée sur plusieurs lignes, tout le texte visible, poignée en bas à droite pour agrandir / réduire.
  'textarea.as-in.as-grand { resize: vertical; min-height: 2.6em; max-height: 60vh; line-height: 1.35; font-family: inherit; overflow-y: auto; white-space: pre-wrap; box-sizing: border-box; }',
  '.as-mic { background: #2a2f40; border: 1px solid var(--border); border-radius: 6px; cursor: pointer; padding: 0 7px; font-size: 14px; }',
  '.as-flen { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; margin: 0 0 6px; font-size: 12px; color: var(--muted); } .as-flen .as-btn { width: auto; margin: 0; padding: 3px 8px; font-size: 11.5px; } .as-flen .as-btn.on { border-color: var(--gold); color: var(--gold); }',
  '.as-angle { color: var(--gold); font-weight: 600; }',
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
panel.innerHTML = '<div class="as-tabs"><button class="as-tab on" data-t="bal">Équilibrage</button><button class="as-tab" data-t="wri">Écriture</button></div>' +
  '<div id="as-bal"></div><div id="as-wri" style="display:none"></div>';
function mount() {
  var area = $('canvas-area'); if (!area || $('assist-panel')) return;
  var lp = $('layer-panel');
  if (lp && lp.parentNode === area) area.insertBefore(panel, lp.nextSibling); else area.appendChild(panel);
  poigneeColonne(area);
  panel.querySelectorAll('.as-tab').forEach(function (b) { b.onclick = function () { setTab(b.getAttribute('data-t')); }; });
  setTab(lsGet('tm_assist_tab') === 'wri' ? 'wri' : 'bal');
  setInterval(tick, 800);
}
// Point 3 (habillage, 19 décembre) : largeur de la colonne Équilibrage / Écriture réglable. Gardée dans ce navigateur.
// Point 35 (habillage 3) : chaque poignée est à GAUCHE de sa colonne (Calques : entre la carte et les Calques ;
// Équilibrage / Écriture : entre les Calques et elle) ; tirée vers la droite, la colonne rétrécit.
var ASSIST_W = 330;
function majColonnes() {
  var lp = $('layer-panel'), lw = lp ? parseFloat(lp.style.width) || 0 : 0, aw = parseFloat(panel.style.width) || ASSIST_W;
  // Point 24 (habillage 2) : une colonne plus ÉTROITE que d'habitude ne change pas la carte (elle ne grandit pas) ; seule une
  // colonne plus LARGE lui prend de la place. Rien ne passe en bas (css/habillage.css, #canvas-area sans retour à la ligne).
  var extra = Math.max(0, lw - 290) + Math.max(0, aw - ASSIST_W);
  if (extra) document.documentElement.style.setProperty('--tm-cols', Math.round(660 + extra) + 'px'); else document.documentElement.style.removeProperty('--tm-cols');
}
window.TMMajColonnes = majColonnes;
function largeurAssist(w) {
  w = Math.max(260, Math.min(760, Math.round(w)));
  if (w === ASSIST_W) { panel.style.width = ''; panel.style.flexBasis = ''; } else { panel.style.width = w + 'px'; panel.style.flexBasis = w + 'px'; }
  majColonnes();
  return w;
}
function poigneeColonne(area) {
  if ($('resize-assist')) return;
  var h = document.createElement('div'); h.id = 'resize-assist'; h.className = 'resize-handle'; h.title = 'Glisse pour élargir ou rétrécir la colonne Équilibrage / Écriture';
  // Point 35 (habillage 3) : la poignée est ENTRE les Calques et cette colonne (à sa gauche), comme une frontière : tirée vers
  // la droite, la colonne Équilibrage / Écriture rétrécit ; vers la gauche, elle s'élargit. Les deux colonnes de droite sont
  // calées sur le bord droit de l'écran (css/habillage.css), donc la poignée suit la souris.
  area.insertBefore(h, panel);
  var w0 = Number(lsGet('tm_assist_w')); if (w0 > 0) largeurAssist(w0);
  var glisse = false;
  h.addEventListener('mousedown', function (e) { glisse = true; e.preventDefault(); h.classList.add('dragging'); });
  document.addEventListener('mousemove', function (e) { if (glisse) lsSet('tm_assist_w', String(largeurAssist(panel.getBoundingClientRect().right - e.clientX))); });
  document.addEventListener('mouseup', function () { if (glisse) { glisse = false; h.classList.remove('dragging'); } });
}
var tab = 'bal';
function setTab(t) {
  tab = t; lsSet('tm_assist_tab', t);
  panel.querySelectorAll('.as-tab').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-t') === t); });
  $('as-bal').style.display = t === 'bal' ? '' : 'none';
  $('as-wri').style.display = t === 'wri' ? '' : 'none';
  if (t === 'bal') { lastSig = ''; tick(); } else renderWriting();
  try { majPastille(); } catch (e) { console.warn("[TM]", e); }
}

// ============================================================
// ⚖️ Équilibrage en direct
// ============================================================
var lastSig = '', bal = { uses: null, count: null, adj: {}, input: null, calc: null };
// Point 8 (habillage, 19 décembre) : pastille de notification sur l'onglet « Équilibrage », comme sur une application.
// Pendant l'avis de Claude ou de ChatGPT, elle tourne ; quand un avis est prêt et pas encore lu, c'est un point orange (NT) qui
// attire l'œil. Elle s'efface dès qu'on ouvre l'onglet (et ne revient que pour un nouvel avis). Affichage seulement.
var _pastilleVue = '', _wriOccupe = false, _wriNouveau = false;
// Point 27 (habillage 2) : la même pastille sur l'onglet « Écriture » : elle tourne pendant qu'un titre, un texte d'ambiance,
// une vérification, une illustration ou un logo se prépare, puis signale « nouveau » si ça s'est terminé pendant qu'on était
// sur l'onglet Équilibrage. Couleur orange du Niveau de Terraformation (css/habillage.css).
function ecritureOccupee() {
  for (var k in busy) if (busy[k]) return true;
  return !!((typeof IMG !== 'undefined' && IMG.busy) || (typeof LOGO !== 'undefined' && LOGO.busy));
}
function poserPastille(t, etat, titres) {
  var p = t.querySelector('.as-pastille');
  if (!etat) { if (p) p.remove(); return; }
  if (!p) { p = document.createElement('span'); p.className = 'as-pastille'; t.appendChild(p); }
  if (p.getAttribute('data-e') !== etat) { p.setAttribute('data-e', etat); p.className = 'as-pastille ' + etat; p.title = titres[etat === 'tourne' ? 0 : 1]; }
}
function majPastille() {
  var tw = panel.querySelector('.as-tab[data-t="wri"]');
  if (tw) {
    var occ = ecritureOccupee();
    if (_wriOccupe && !occ && tab !== 'wri') _wriNouveau = true;
    _wriOccupe = occ; if (tab === 'wri') _wriNouveau = false;
    poserPastille(tw, tab === 'wri' ? '' : occ ? 'tourne' : _wriNouveau ? 'pret' : '', ['Écriture en cours…', 'Nouveau résultat prêt : ouvre l’onglet Écriture']);
  }
  var t = panel.querySelector('.as-tab[data-t="bal"]'); if (!t || !TB() || !TB().bgState) return;
  var b = TB().bgState() || {}, g = window.TMAvisGPT ? TMAvisGPT.etat() || {} : {};
  var occB = !!(b.busy || g.busy), cle = (b.has && !b.vu ? 'c' + b.when : '') + (g.has && !g.vu ? 'g' + g.when : '');
  if (tab === 'bal') _pastilleVue = cle;
  poserPastille(t, tab === 'bal' ? '' : occB ? 'tourne' : cle && cle !== _pastilleVue ? 'pret' : '', ['Avis en cours…', 'Nouvel avis prêt : ouvre l’onglet Équilibrage']);
}
function tick() {
  if (!E || !E.balanceInput || !TB()) return;
  try { majPastille(); } catch (e) { console.warn("[TM]", e); }
  lireEquil();
  if (tab !== 'bal') return;
  if (document.hidden || bal.dragging) return;
  var inp;
  try { inp = E.balanceInput(); } catch (e) { $('as-bal').innerHTML = '<div class="as-status err">Lecture de la carte impossible : ' + esc(e.message || e) + '</div>'; return; }
  var bg = (TB().bgState ? JSON.stringify(TB().bgState()) : '') + (window.TMAvisGPT ? JSON.stringify(TMAvisGPT.etat()) : '');
  var sig = JSON.stringify(inp) + '|' + bg + '|' + bal.uses + '|' + bal.count + '|' + JSON.stringify(bal.adj) + '|' + (lsGet('tm_eq_valeurs_perso') || '') + '|' + (lsGet('tm_eq_expert') || '') + (lsGet('tm_eq_unites_perso') || '') + '|' + (lsGet('tm_depenses_api') || '').length;
  if (E.alertePrerequis) sig += '|' + E.alertePrerequis();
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
function calc(r) { lireEquil(); return TB().compute(r, bal.uses, bal.count, bal.adj); }
// Point 477 : les réglages de l'onglet Équilibrage (utilisations, quantité comptée, valeurs réglées, valeur de X) sont ceux de LA carte :
// gardés dans le champ facultatif _equil du fond, relus dès que le fond change (autre carte, F5, Annuler / Refaire). Rien de réglé = pas de champ.
var X_DEFAUT = 3;
function lireEquil() {
  var b = window.aLayers && aLayers.dragdropdiv0; if (!b || bal.base === b) return;
  var q = b._equil && typeof b._equil === 'object' ? b._equil : {}, nb = function (v) { return typeof v === 'number' && isFinite(v) ? v : null; };
  bal.base = b; bal.uses = nb(q.uses); bal.count = nb(q.count); bal.adj = {};
  if (q.adj && typeof q.adj === 'object') Object.keys(q.adj).forEach(function (k) { if (nb(q.adj[k]) !== null) bal.adj[k] = q.adj[k]; });
  if (E) E.balX = nb(q.x) === null ? X_DEFAUT : q.x;
}
function garderEquil() {
  var b = window.aLayers && aLayers.dragdropdiv0, q = {}; if (!b) return;
  if (bal.uses != null) q.uses = bal.uses;
  if (bal.count != null) q.count = bal.count;
  if (Object.keys(bal.adj).length) q.adj = Object.assign({}, bal.adj);
  if (E.balX !== X_DEFAUT) q.x = E.balX;
  if (Object.keys(q).length) b._equil = q; else delete b._equil;
}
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
  var price = r.kind === 'corporation' && E.corpStartId && E.corpStartId() ? '<div class="as-step as-price">M€ de départ : <button class="as-btn alt" data-start="-1" title="1 M€ de moins">−</button><b class="as-piece" title="' + (r.cost || 0) + ' M€">' + (r.cost || 0) + '</b><button class="as-btn alt" data-start="1" title="1 M€ de plus">+</button>' +
    '<label class="as-auto" title="Cochée : les M€ de départ suivent l’équilibre (65 M€ au total) à chaque ajout d’élément. Elle se décoche si tu changes le montant à la main."><input type="checkbox" id="as-autocost"' + (autoOn ? ' checked' : '') + '> Auto</label></div>'
    : r.costId ? '<div class="as-step as-price">Prix de la carte : <button class="as-btn alt" data-cost="-1" title="1 M€ de moins">−</button><b class="as-piece" title="' + (r.costX ? 'X' : (r.cost != null ? r.cost : 0)) + ' M€">' + (r.costX ? 'X' : (r.cost != null ? r.cost : 0)) + '</b><button class="as-btn alt" data-cost="1" title="1 M€ de plus">+</button>' +
    (canAuto && b0 && b0._prixCible != null ? '<span class="as-auto" title="Carte préparée par l’analyse de la série : le prix cible ne bouge pas tout seul. Tu peux toujours le changer avec − et +.">Prix cible verrouillé</span>'
      : canAuto ? '<label class="as-auto" title="Cochée : le coût de la carte suit le prix conseillé à chaque ajout d’élément (équilibre parfait). Elle se décoche si tu changes le coût à la main."><input type="checkbox" id="as-autocost"' + (autoOn ? ' checked' : '') + '> Auto</label>' : '') + '</div>' : '';
  if (nothing) {
    h += '<div class="eqp-v none">Carte vide</div>' + price;
    h += '<div class="as-status">Pose des icônes sur la carte : la valeur se calcule en direct, sans IA et sans frais.</div>';
  } else {
    h += TB().panelHtml(r, c, { live: true, expert: expertOn(), price: price, gauge: gaugeHtml(r, c), askMention: true, x: r.hasX != null ? E.balX : null, ajoutForm: ajoutsHtml() });
    var sg = suggestions(r, c);
    if (sg.length) {
      h += '<div class="as-sec">Micro-ajustements</div>';
      sg.forEach(function (s, i) { h += '<button class="as-btn alt as-sug" data-sg="' + i + '">' + esc(s.label) + '<br><small>→ ' + esc(s.after) + '</small></button>'; });
    }
    bal.sugs = sg;
    if (P.zeros.length) h += '<div class="as-muted">Compté 0 (règle du barème : nuire à un adversaire ne vaut rien) : ' + esc(P.zeros.join(', ')) + '</div>';
    (inp.notes || []).forEach(function (n) { h += '<div class="as-muted">ℹ️ ' + esc(n) + '</div>'; });
  }
  if (nothing) h += ajoutsHtml();
  if (!nothing) h += (window.TMSeriesExcel ? TMSeriesExcel.alertes('effet') : '') + simsHtml(r);
  h += expertHtml();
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
      else if (k === 'req') bal.adj.req = Math.max(0, Math.min(99, (bal.adj.req != null ? bal.adj.req : Math.round(bal.calc.redReq || 0)) - d));   // point 583 : ▶ monte vers 0
      else if (k === 'req-reset') delete bal.adj.req;
      else if (k === 'big') { var bk = b.getAttribute('data-mk'); bal.adj[bk] = Math.max(0, Math.min(90, (bal.adj[bk] != null ? bal.adj[bk] : Math.round(bal.calc.big * 100)) - d)); }   // point 611 : ▶ monte vers 0
      else if (k === 'big-reset') delete bal.adj[b.getAttribute('data-mk')];
      else if (k === 'eff') bal.adj.eff = Math.max(0, Math.min(40, (bal.adj.eff != null ? bal.adj.eff : bal.calc.effUses || 0) + d));   // point 92
      else if (k === 'eff-reset') delete bal.adj.eff;
      else if (k === 'astv') { var au = b.getAttribute('data-mk'), al2 = (bal.calc.lines || []).filter(function (x) { return x.ast && x.ast.uid === au; })[0]; if (al2) E.setAstValue(au, al2.ast.v + d); }
      else if (k === 'astv-reset') E.setAstValue(b.getAttribute('data-mk'), null);
      else if (k === 'unite') { var uk = b.getAttribute('data-mk'), ul = (bal.calc.lines || []).filter(function (x) { return uk === (x.tag ? 'tag:' + x.tag : x.key); })[0], uv = TB().expertStore()[uk]; TB().expertSet(uk, (uv != null ? uv : ul ? (ul.tag ? ul.v : ul.unit) : 0) + d); }
      else if (k === 'unite-reset') TB().expertSet(b.getAttribute('data-mk'), null);
      else if (k === 'man') { var mk = b.getAttribute('data-mk'), cur = TB().manualStore()[mk] || 0; TB().manualSet(mk, Math.max(-99, Math.min(99, cur + d))); }
      // Point 10 : avec « Auto », le coût suit aussi les curseurs (PV, nombre de cités, utilisations…). Point 477 : le réglage est gardé dans la carte.
      if (/^(uses|count|adj|x|vpv|eff|req|big)(-reset)?$/.test(k)) { garderEquil(); autoCost(); drawProject(); saveToHistory(); }
      else if (aLayers.dragdropdiv0 && aLayers.dragdropdiv0._autoCost && autoCost()) { drawProject(); saveToHistory(); }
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
    prixFige = null;
    if (ac.checked) autoCost();
    drawProject(); saveToHistory(); lastSig = ''; tick();
  };
  wireDeep();
  var ex = $('as-expert'); if (ex) ex.onclick = function () { lsSet(TB().LS_EXPERT, expertOn() ? null : '1'); lastSig = ''; tick(); };
  wireGauge(r, c);
  wireAjouts();
}
// Point 185 : ajouts MANUELS (libellé + valeur en M€, positive ou négative) : comptés dans le prix et l'équilibre de la
// carte, envoyés à « Avis Claude » et « Avis ChatGPT », enregistrés dans la carte (RAW, Mes cartes, Annuler / Refaire).
// Point 7 (habillage, 19 décembre) : « Mode expert », désactivé par défaut, en bas de l'onglet. Activé, chaque ligne de
// « Ce que rapporte la carte » / « Ce qu'elle fait perdre » montre la valeur d'une unité (ou du badge), réglable.
function expertOn() { return !!(TB() && TB().expertActif && TB().expertActif()); }
function expertHtml() {
  if (!TB() || !TB().expertActif) return '';
  var on = expertOn(), n = Object.keys(TB().expertStore()).length;
  return '<div class="as-expert-row"><button type="button" class="as-btn alt tm-expert' + (on ? ' on' : '') + '" id="as-expert" title="Activé : la valeur de chaque élément et de chaque badge se règle à la main sur sa ligne (gardée dans ce navigateur). Désactivé : barème officiel.">Mode expert' + (on ? ' : activé' : '') + '</button>' +
    (on ? '<span class="as-muted">Règle la valeur sur chaque ligne' + (n ? ' · ' + n + ' valeur' + (n > 1 ? 's' : '') + ' à toi' : '') + '. Désactive pour revenir au barème.</span>' : '<span class="as-muted">Pour régler à la main la valeur de chaque élément.</span>') + '</div>';
}
function ajoutsHtml() {
  // Point 247 (16 décembre) : plus de section « Ajouts manuels » en double. Chaque ajout est sur sa ligne dans « Ce que
  // rapporte la carte » ou « Ce qu'elle fait perdre » (js/equilibrage.js) ; il reste ici le formulaire d'ajout.
  return '<div class="as-ajout-form" title="Pour un effet que les icônes ne montrent pas : valeur positive = bonus, négative = malus. Gardé dans la carte.">' +
    '<input type="text" id="as-aj-l" maxlength="80" placeholder="Ajout manuel (libellé)">' +
    '<input type="number" id="as-aj-v" step="0.5" min="-99" max="99" placeholder="M€" title="Valeur en M€ : positive (bonus) ou négative (malus)">' +
    '<button type="button" class="as-btn" id="as-aj-ok">Ajouter</button></div>';
}
function wireAjouts() {
  var box = $('as-bal'); if (!box || !E || !E.setAjouts) return;
  function maj(list) { E.setAjouts(list); lastSig = ''; tick(); }
  box.querySelectorAll('[data-aj-suppr]').forEach(function (b) { b.onclick = function () { var l = E.ajouts(); l.splice(Number(b.getAttribute('data-aj-suppr')), 1); maj(l); }; });
  box.querySelectorAll('[data-aj]').forEach(function (b) { b.onclick = function () { var l = E.ajouts(), i = Number(b.getAttribute('data-aj')); if (!l[i]) return; l[i].v += 0.5 * Number(b.getAttribute('data-aj-d')); maj(l); }; });
  var ok = $('as-aj-ok'), li = $('as-aj-l'), vi = $('as-aj-v');
  if (!ok) return;
  function ajouter() {
    var v = parseFloat(String(vi.value || '').replace(',', '.'));
    if (!isFinite(v) || v === 0) { vi.focus(); toast('Écris une valeur en M€ (positive ou négative), par exemple 3 ou -2.'); return; }
    var l = E.ajouts(); l.push({ l: (li.value || '').trim() || 'Ajout manuel', v: v }); maj(l);
  }
  ok.onclick = ajouter;
  [li, vi].forEach(function (x) { x.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); ajouter(); } }); });
}
// Point 11 (13 décembre) : en bas de l'onglet, les cartes officielles (boîtes officielles seulement) qui ressemblent le
// plus à la carte en cours : nom, prix, extension, et un lien qui ouvre la carte. Calcul local, sans frais.
function simsHtml(r) {
  // Points 475 et 476 : même genre de carte ; d'abord les cartes au même prix, puis celles à l'effet très proche.
  var list = []; try { list = TMProches.liste(r); } catch (e) { console.warn('[TM]', e); }
  var h = '<div class="as-sec">Cartes officielles proches</div>';
  if (!list.length) return h + '<div class="as-muted">Aucune carte officielle proche pour l’instant.</div>';
  h += '<div class="as-sims">' + list.map(function (o, i) {
    var cc = o.c, price = cc.k === 'R' ? 'Prélude' : cc.c == null ? '?' : cc.k === 'C' ? cc.c + ' M€ de départ' : cc.c + ' M€';
    var t = i && list[i - 1].groupe === o.groupe ? '' : '<div class="as-sims-t">' + (o.groupe === 'fan' ? 'Tes cartes (séries du site et Excel)' : o.groupe === 'prix' ? 'Même prix et effet le plus proche' : list[0].groupe === 'prix' ? 'Effet très proche, autre prix' : 'Effet très proche') + '</div>';
    return t + '<div class="as-sim">' + TMProches.lien(cc) + ' <b>' + esc(price) + '</b> <span class="as-muted">' + esc(cc.m) + (o.par.length ? ' · citée par ' + o.par.join(' et ') : '') + (o.plus ? ' · ' + o.plus : '') + '</span></div>';
  }).join('') + '</div>';
  return h + '<div class="as-muted">Cartes des boîtes officielles (base, Vénus, Colonies, Prélude 1 et 2, Turmoil, Promo). Données du projet libre terraforming-mars (GPL-3.0).</div>';
}
// Point 10 (13 décembre) : « Auto » : le coût imprimé prend le prix conseillé par le barème (écart 0). Appelé à chaque
// enregistrement de l'historique (donc après chaque ajout, retrait ou réglage), avant la photo de l'état : Ctrl+Z reste
// cohérent. Un coût changé à la main (boutons −/+, jauge, texte du coût) décoche la case.
// Point 477 : OUVRIR une carte ne change jamais son prix. prixFige : ce que la carte valait à l'ouverture (tout sauf le prix) ; tant que
// rien de cela ne bouge, « Auto » laisse le prix imprimé. true = carte ouverte avant que le site soit prêt, lue au premier passage.
var prixFige = null;
function signaturePrix(r) { var s = JSON.parse(JSON.stringify(r)); delete s.cost; return JSON.stringify([s, bal.uses, bal.count, bal.adj, E.balX, lsGet('tm_eq_valeurs_perso'), lsGet('tm_eq_unites_perso')]); }
function figerPrix(oui) {
  prixFige = oui ? true : null; if (!oui) return;
  try { lireEquil(); prixFige = signaturePrix(E.balanceInput().r); } catch (e) { console.warn('[TM]', e); }
}
function autoCost() {
  if (typeof reloading !== "undefined" && reloading) return false;   // carte en cours de lecture : pas encore entière
  if (window.TM_COULISSES) return false;   // la copie cachée dessine la carte telle qu'elle est
  lireEquil();
  var b = window.aLayers && aLayers.dragdropdiv0; if (!b || !b._autoCost || !E || !E.balanceInput || !TB()) return false;
  if (b._prixCible != null) { b._autoCost = false; return false; }   // point 79 (habillage 5) : prix cible verrouillé
  if (autoCost.busy) return false;
  autoCost.busy = true;
  try {
    var inp = E.balanceInput(), r0 = inp.r, prixSig = signaturePrix(r0);
    if (prixFige === true) prixFige = prixSig;
    if (prixFige === prixSig && !(b._autoLast != null && r0.cost !== b._autoLast)) return false;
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
// Point 558 (26 décembre 2026) : un seul bouton pour les deux avis, qui partent ensemble (TMAvisDemande.lancer) ; dessous, l'état de
// chacun : en cours (✕ = arrêter), « Voir l'avis » (signal ● tant qu'il n'a jamais été ouvert, points 243 à 246) puis « Revoir », erreur.
// Points 182 et 198 : l'état est celui de la carte affichée ; carte changée depuis : le dernier avis reste derrière « Revoir le dernier avis ».
function avisHtml(qui, nom, e, icone) {
  var h = '', id = qui === 'gpt' ? 'as-gpt' : 'as-deep', image = ic('icones_interface/' + icone + '.svg', 1);
  if (e.busy) h += '<div class="as-deep-row"><button class="as-btn" id="' + id + '-see" disabled>' + SPIN + 'Avis de ' + nom + ' en cours…</button><button class="as-btn alt" id="' + id + '-cancel" style="flex:0 0 auto" title="Arrêter">✕</button></div>';
  else if (e.has && !e.stale) h += '<div class="as-deep-row"><button class="as-btn' + (e.vu ? '' : ' as-pret') + '" id="' + id + '-see">' + image + (e.vu ? 'Revoir l’avis ' + nom : 'Voir l’avis ' + nom + ' <span class="as-pret-pt" title="Avis prêt">●</span>') + '</button></div>';
  else if (e.error) h += '<div class="as-status err">' + esc(e.error) + '</div>';
  if (e.has && (e.stale || e.busy)) h += '<button class="as-btn alt as-revoir" id="' + id + '-last" title="Rouvre le dernier avis de ' + nom + ' sur cette carte, tel qu’il était (il peut porter sur une version précédente de la carte)">Revoir le dernier avis de ' + nom + '</button>';
  return h ? '<div class="as-avis-col">' + h + '</div>' : '';
}
function deepHtml() {
  var b = TB().bgState(), g = TMAvisGPT.etat(), al = E.alertePrerequis ? E.alertePrerequis() : '';
  return (al ? '<div class="as-status err">' + esc(al) + '</div>' : '') +   // point 460
    TMAvisDemande.bouton('id="as-avis"', 'as-btn') +
    '<div class="as-avis-duo">' + avisHtml('claude', 'Claude', b, 'avis-claude') + avisHtml('gpt', 'ChatGPT', g, 'avis-chatgpt') + '</div>' +
    ((b.has && b.stale) || (g.has && g.stale) ? '<div class="as-muted">La carte a changé depuis le dernier avis : un clic en demande un nouveau.</div>' : '') +
    (b.busy || g.busy ? '<div class="as-muted">Tu peux continuer à modifier la carte : l’avis porte sur la carte au moment du clic.</div>' : '');
}
// Point 146 (habillage 9, audit E15) : sans clé API, les boutons orange (payants) sont GRISÉS ; un clic dessus ouvre
// le message habituel du bouton (clé manquante, ⚙ Paramètres → Clés API). La clé est relue au moment du clic.
var CLE_BOUTONS = { claude: ['as-gen-t', 'as-gen-t1', 'as-gen-f', 'as-gen-f1', 'as-check'], openai: ['as-img-new', 'as-img-one'], une: ['as-avis'] };
function cleDe(k) {
  var sh = S(), c = sh ? String(lsGet(sh.lsKey) || '').trim() : '', o = String(lsGet(LS_OAI) || '').trim();
  return k === 'claude' ? !!c : k === 'openai' ? !!o : !!(c || o);
}
function marquerSansCle(root) {
  Object.keys(CLE_BOUTONS).forEach(function (k) {
    var ok = cleDe(k), nom = k === 'claude' ? 'Claude (Anthropic)' : k === 'openai' ? 'OpenAI' : 'Claude ou OpenAI';
    CLE_BOUTONS[k].forEach(function (id) {
      var b = $(id); if (!b || (root && !root.contains(b))) return;
      b.setAttribute('data-cle', k); b.classList.toggle('tm-sans-cle', !ok);
      if (!ok) { if (!b.hasAttribute('data-titre0')) b.setAttribute('data-titre0', b.title || ''); b.title = 'Clé API ' + nom + ' manquante (à ajouter dans ⚙ Paramètres → Clés API).'; }
      else if (b.hasAttribute('data-titre0')) { b.title = b.getAttribute('data-titre0'); b.removeAttribute('data-titre0'); }
    });
  });
  (root || document).querySelectorAll('[data-var]').forEach(function (b) { b.setAttribute('data-cle', 'claude'); b.classList.toggle('tm-sans-cle', !cleDe('claude')); });
}
document.addEventListener('click', function (e) {
  var b = e.target && e.target.closest ? e.target.closest('[data-cle]') : null; if (!b) return;
  if (cleDe(b.getAttribute('data-cle'))) b.classList.remove('tm-sans-cle');   // sinon : le bouton explique lui-même (message, Paramètres)
}, true);
// Flux de création de séries (G2) : ouvrir un avis ouvre aussi l'autre s'il est prêt et à jour : les deux restent affichés
// côte à côte (css/ergonomie.css), jusqu'à ce que tu fermes l'un ou l'autre.
function voirAvis(lequel) {
  try {
    var b = TB().bgState ? TB().bgState() : {}, g = window.TMAvisGPT ? TMAvisGPT.etat() : {};
    if (lequel === 'claude' || (b.has && !b.stale && !b.busy)) TB().show();
    if (window.TMAvisGPT && (lequel === 'gpt' || (g.has && !g.stale && !g.busy && !b.busy))) TMAvisGPT.montrer();
  } catch (e) { console.warn("[TM]", e); }
}
function wireDeep() {
  marquerSansCle($('as-bal'));
  function au(id, f) { var x = $(id); if (x) x.onclick = function () { try { f(); } catch (e) { console.warn("[TM]", e); } }; }
  au('as-avis', function () { TMAvisDemande.lancer(); lastSig = ''; tick(); });
  au('as-deep-see', function () { voirAvis('claude'); }); au('as-gpt-see', function () { voirAvis('gpt'); });
  au('as-deep-cancel', function () { TB().cancel(); }); au('as-gpt-cancel', function () { TMAvisGPT.annuler(); });
  au('as-deep-last', function () { TB().revoir(); }); au('as-gpt-last', function () { TMAvisGPT.revoir(); });   // point 198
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
  // Point 609 : le prix conseillé (celui que « Auto » mettrait) se lit sans cliquer.
  var conseil = drag ? ' : <b>' + Math.max(0, Math.min(99, Math.round(c.cost))) + ' M€</b>' : '';
  return '<div class="eqp-gauge' + (c.ecart === 0 ? ' perfect' : '') + '" id="as-gauge"' + (drag ? ' title="Glisse le curseur pour changer le prix de la carte"' : ' style="cursor:default"') + '><span class="zone"></span><span class="mark"></span><i style="left:' + (50 + pos * 48) + '%"></i></div>' +
    '<div class="eqp-glab"><span>' + lo + '</span><span class="c" id="as-gauge-lab">Équilibre parfait' + conseil + '</span><span>' + hi + '</span></div>';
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
    ev.preventDefault(); bal.dragging = true; try { g.setPointerCapture(ev.pointerId); } catch (e) { console.warn("[TM]", e); } at(ev);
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
W.vus = { t: [], f: [] }; W.consignes = { t: [], f: [], i: [] }; W.cons = { t: '', f: '', i: '' };   // point 297, par carte (propsCharger)
if (!W.flen) W.flen = 'mix';
// Point 137 (14 décembre) : plus de cadenas sur les titres (un titre qui ne plaît pas ne plaît pas) : liste toujours vide.
W.lockT = [];
function saveW() { lsSet(LS_W, JSON.stringify({ titles: W.titles, flavors: W.flavors, lockT: [], lockF: W.lockF, check: W.check, hint: W.hint, flen: W.flen })); propsGarder(); }
// ---------- Point 164 (habillage 10) : propositions gardées PAR CARTE ----------
// Titres, textes d'ambiance, pistes d'effets et idées d'images (et les propositions précédentes) sont rangés dans ce
// navigateur pour chaque carte de « Mes cartes » (identifiant TMCartes.courante()) : ils survivent à F5 et au passage à une
// autre carte de la série. Jamais dans le RAW. Une nouvelle série remplace la précédente, gardée pour « Revoir les
// propositions précédentes ». Les 300 cartes les plus récentes sont gardées.
var LS_PROPS = 'tm_propositions_cartes', PROPS_MAX = 300;
function carteId() { try { return window.TMCartes && TMCartes.courante ? TMCartes.courante() : null; } catch (e) { return null; } }
function propsTout() { var o = jget(LS_PROPS, {}); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }
function propsGarder() {
  var id = W._carte; if (!id || id !== carteId()) return;
  var o = propsTout();
  var e = { t: W.titles || [], f: W.flavors || [], lf: W.lockF || [], e: W.ideas || null, i: IMG.ideas || null, pt: W.prevT || null, pf: W.prevF || null, ai: W.idAtl || null, d: Math.round(performance.timeOrigin + performance.now()) };
  if (W.vus.t.length || W.vus.f.length) e.v = W.vus;   // point 297 : tout ce qui a déjà été proposé, et les consignes déjà données
  if (W.consignes.t.length || W.consignes.f.length || W.consignes.i.length) e.c = W.consignes;
  if (!e.t.length && !e.f.length && !e.e && !e.i && !e.pt && !e.pf && !e.ai && !e.v && !e.c) delete o[id]; else o[id] = e;
  var ks = Object.keys(o);
  if (ks.length > PROPS_MAX) ks.sort(function (a, b) { return (o[a].d || 0) - (o[b].d || 0); }).slice(0, ks.length - PROPS_MAX).forEach(function (k) { delete o[k]; });
  if (!lsSet(LS_PROPS, JSON.stringify(o))) {   // stockage plein : on garde la moitié la plus récente
    ks = Object.keys(o).sort(function (a, b) { return (o[b].d || 0) - (o[a].d || 0); });
    ks.slice(Math.ceil(ks.length / 2)).forEach(function (k) { if (k !== id) delete o[k]; });
    lsSet(LS_PROPS, JSON.stringify(o));
  }
}
function propsCharger(id) {
  var e = propsTout()[id] || {};
  W._carte = id;
  W.titles = Array.isArray(e.t) ? e.t : []; W.flavors = Array.isArray(e.f) ? e.f : []; W.lockF = Array.isArray(e.lf) ? e.lf : [];
  W.ideas = e.e || null; W.prevT = e.pt || null; W.prevF = e.pf || null; W.idAtl = e.ai || null;
  W.vus = e.v || { t: [], f: [] }; W.consignes = e.c || { t: [], f: [], i: [] }; W.cons = { t: '', f: '', i: '' };
  IMG.ideas = e.i || null; IMG.styles = null; IMG.avant = null;
  lsSet(LS_W, JSON.stringify({ titles: W.titles, flavors: W.flavors, lockT: [], lockF: W.lockF, check: W.check, hint: W.hint, flen: W.flen }));
}
// La carte en cours a changé (ou première ouverture) : ses propositions reviennent. Au tout premier passage après la mise
// à jour, une carte sans fiche garde les propositions déjà affichées (celles de la carte reprise après F5).
function propsSuivre() {
  var cid = carteId(); if (!cid || cid === W._carte) return false;
  if (W._carte === undefined && !propsTout()[cid]) { W._carte = cid; propsGarder(); return false; }
  propsCharger(cid); return true;
}
function carteChangee() { if (propsSuivre()) { try { if (tab === 'wri') renderWriting(); } catch (e) { console.warn('[TM]', e); } } }
// Session 3, point 89 : nouvelle carte (modèle, import, projet ouvert) = propositions, cadenas, idées d'images et vérification remises à zéro.
// L'historique, lui, est gardé.
function resetCard() {
  // Point 164 : les propositions de la carte quittée restent rangées sous son identifiant ; celles de la carte suivante
  // reviennent dès qu'elle est connue (propsSuivre).
  W._carte = null;
  W.titles = []; W.flavors = []; W.lockT = []; W.lockF = []; W.check = null; W.ideas = null; W.prevT = null; W.prevF = null; W.idAtl = null; W.hint = { t: '', f: '', i: '' };
  W.vus = { t: [], f: [] }; W.consignes = { t: [], f: [], i: [] }; W.cons = { t: '', f: '', i: '' }; IMG.avant = null;
  saveW();
  if (IMG.items.length) IMG.prev = IMG.items.filter(function (x) { return x.url; }).concat(IMG.prev || []).slice(0, 12);
  IMG.ideas = null; IMG.styles = null; IMG.items = [];
  lastSig = '';
  try { if (tab === 'wri') renderWriting(); } catch (e) { console.warn("[TM]", e); }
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
function flavorBox() { var f = null; try { f = E.flavorInfo(); } catch (e) { console.warn("[TM]", e); } return f || { width: 600, font: 'italic bold 26px Pagella' }; }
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
// Point 733 : place libre pour le texte d'ambiance sur la carte affichée : { lignes: 1 à 3, car: caractères par ligne }, et la phrase dite à l'IA.
function placeAmbiance() { var n = 2; try { n = E.lignesAmbiance(); } catch (e) { console.warn('[TM]', e); } return { lignes: n, car: charsPerLine() }; }
function placeTexte(p) {
  p = p || placeAmbiance(); var n = p.lignes;
  return 'PLACE LIBRE pour l’ambiance sur cette carte, mesurée par le site : ' + n + ' ligne' + (n > 1 ? 's' : '') + ' AU MAXIMUM, soit ' + Math.floor(p.car * n * 0.92) + ' caractères au plus, espaces compris' +
    (n === 1 ? ' (la carte est chargée : phrase très courte).' : n === 2 ? '. C’est un maximum : une seule ligne percutante est souvent meilleure.' : '. C’est un maximum, pas une longueur à remplir : la plupart des bons textes tiennent sur une ou deux lignes.');
}
// Longueur demandée dans l'onglet Écriture : le choix de l'auteur, jamais plus que la place libre pour « Mélange ».
function lignesMax() { return W.flen === 'mix' ? placeAmbiance().lignes : Number(W.flen); }
// Point 300 : un champ d'idée grandit tout seul quand le texte est long (jamais plus petit que la taille choisie à la poignée).
function grandir(el) {
  if (!el || el.tagName !== 'TEXTAREA') return;
  var max = Math.round(window.innerHeight * 0.6);
  if (el.scrollHeight > el.clientHeight + 1) el.style.height = Math.min(max, el.scrollHeight + 2) + 'px';
}
function grandirTout(box) { (box || document).querySelectorAll('textarea.as-grand').forEach(grandir); }
document.addEventListener('input', function (e) { if (e.target && e.target.classList && e.target.classList.contains('as-grand')) grandir(e.target); }, true);
// Point 138 (habillage 9, audit E6) : UN seul champ « Ton idée » (avec micro) en haut de l'onglet Écriture, qui sert aux
// titres, aux textes d'ambiance et aux illustrations. Il est rangé sous la clé « t » (W.hint.t) ; les anciennes idées
// « ambiance » et « illustrations » d'avant sont relues si « t » est vide.
function ideeAuteur() { var h = W.hint || {}; return String(h.t || '').trim() || String(h.f || '').trim() || String(h.i || '').trim(); }
function hintHtml(k) {
  var mic = (window.SpeechRecognition || window.webkitSpeechRecognition) ? '<button class="as-mic" data-mic="' + k + '" title="Dicter ton idée : clic pour parler, reclic pour arrêter (ou 5 secondes de silence)">🎤</button>' : '';
  return '<div class="as-hint"><textarea class="as-in as-grand" rows="2" data-hint="' + k + '" placeholder="Ton idée (facultatif) : ambiance, thème, référence… Elle sert aux titres, aux textes d’ambiance et aux illustrations.">' + esc(k === 't' ? ideeAuteur() : (W.hint[k] || '')) + '</textarea>' + mic + '</div>';
}
function fitLabel(t) { try { return window.TMImport.titleFitLabel(t); } catch (e) { return ''; } }
function renderWriting() {
  try { document.dispatchEvent(new CustomEvent('tm-ecriture')); } catch (e) { console.warn('[TM]', e); }   // zone rapide (js/zone-rapide.js)
  var box = $('as-wri'); if (!box) return;
  propsSuivre();   // point 164
  var foc = document.activeElement, saisie = foc && box.contains(foc) && foc.getAttribute('data-cons') ? { k: foc.getAttribute('data-cons'), a: foc.selectionStart, b: foc.selectionEnd } : null;
  var ct = E.cardTexts(), si = situation(ct), sh = S();
  var h = '<div class="as-status">' + esc(si.txt) + '</div>';
  var key = sh ? lsGet(sh.lsKey) : '';
  if (!key) h += '<div class="as-warn">Clé API Claude manquante : <a href="#" class="as-keys">⚙️ Paramètres → Clés API</a></div>';
  h += '<div class="as-sec">Ton idée</div>' + hintHtml('t');
  // Titres
  h += '<div class="as-sec">' + (isCorp() ? 'Noms de corporation' : 'Titres') + '</div>';
  // Point 188 : après une série, le bouton garde le nombre dans son nom (« 10 autres titres ») : on voit qu'il existe toujours.
  // Session 7, points 220 et 221 : « Proposer 1 titre » (plus rapide, posé tout de suite sur la carte) et roue qui tourne pendant l'attente.
  h += '<div class="as-row2"><button class="as-btn" id="as-gen-t"' + (busy.t || busy.t1 ? ' disabled' : '') + '>' + (busy.t ? SPIN + 'Recherche…' : W.titles.length ? NB_PROPS + (isCorp() ? ' autres noms' : ' autres titres') : NB_PROPS + (isCorp() ? ' noms' : ' titres')) + (busy.t ? '' : cout('titres')) + '</button>' +
    '<button class="as-btn alt" id="as-gen-t1"' + (busy.t || busy.t1 ? ' disabled' : '') + ' title="Un seul titre, plus rapide, posé directement sur la carte">' + (busy.t1 ? SPIN + 'Recherche…' : (isCorp() ? '1 nom' : '1 titre')) + (busy.t1 ? '' : cout('titres', 1, ['unSeul', 'titres'])) + '</button></div>';
  // Point 145 : la liste des titres seule (ni explication ni angle).
  h += revoirHtml('t') + propList('t', W.titles, null, function (x) { return '<span class="as-title">' + esc(x.t.toLocaleUpperCase('fr-FR')) + '</span>' + (/native/.test(fitLabel(x.t)) ? '' : '<span class="as-chip ko">⚠ police réduite</span>') + (x.f ? '<span class="as-flav as-flav-t">' + esc(x.f) + '</span>' : ''); }) + consigneHtml('t');
  if (window.TMSeriesExcel) h += TMSeriesExcel.alertes('titre');   // point 533 : titre déjà pris dans un fichier Excel branché
  // Textes d'ambiance
  h += '<div class="as-sec">Textes d’ambiance</div>';
  h += '<div class="as-flen">Longueur max : ' + [['1', '1 ligne'], ['2', '2 lignes'], ['3', '3 lignes'], ['mix', 'Mélange']].map(function (o) { return '<button class="as-btn alt' + (W.flen === o[0] ? ' on' : '') + '" data-flen="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>';
  h += '<div class="as-row2"><button class="as-btn" id="as-gen-f"' + (busy.f || busy.f1 ? ' disabled' : '') + '>' + (busy.f ? SPIN + 'Écriture…' : NB_PROPS + (W.flavors.length ? ' autres textes d’ambiance' : ' textes d’ambiance')) + (busy.f ? '' : cout('ambiance')) + '</button>' +
    '<button class="as-btn alt" id="as-gen-f1"' + (busy.f || busy.f1 ? ' disabled' : '') + ' title="Un seul texte d’ambiance, plus rapide, posé directement sur la carte">' + (busy.f1 ? SPIN + 'Écriture…' : '1 texte d’ambiance') + (busy.f1 ? '' : cout('ambiance', 1, ['unSeul', 'ambiance'])) + '</button></div>';
  var nMax = lignesMax();
  h += revoirHtml('f') + propList('f', W.flavors, W.lockF, function (x) { var n = flavorLines(x.t), over = n > nMax; return '<span class="as-flav">' + esc(x.t) + '</span><span class="as-chip' + (over ? ' ko' : '') + '">' + (over ? '⚠ trop long : ' : '') + n + ' ligne' + (n > 1 ? 's' : '') + '</span>' + (x.tone ? '<span class="as-chip">' + esc(x.tone) + '</span>' : '') + (x.angle ? '<br><span class="as-muted"><b class="as-angle">' + esc(x.angle) + '</b></span>' : ''); }) + consigneHtml('f');
  if (W.ideas && W.ideas.length) h += '<div class="as-sec">Pistes d’effets</div>' + W.ideas.map(function (i) { return '<div class="as-muted">• ' + esc(i) + '</div>'; }).join('');
  // Point 183 (habillage 13) : le bouton « Cohérence » est retiré (les avis Claude et ChatGPT vérifient déjà la cohérence).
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
  if (saisie) { var sc = box.querySelector('[data-cons="' + saisie.k + '"]'); if (sc) { sc.focus({ preventScroll: true }); sc.setSelectionRange(saisie.a, saisie.b); } }
}
// Point 164 : « Revoir les propositions précédentes » : échange la liste affichée et la précédente (un nouveau clic revient).
// Point 297 : champ de consigne sous les propositions (titres, textes d'ambiance, illustrations).
function consigneHtml(k) {
  var l = k === 't' ? W.titles : k === 'f' ? W.flavors : IMG.items; if (!l.length) return '';
  var occ = k === 'i' ? IMG.busy : busy[k] || busy[k + '1'];
  return '<div class="as-hint"><textarea class="as-in as-grand" rows="2" data-cons="' + k + '" placeholder="' + CONSIGNE_EX[k] + '">' + esc(W.cons[k]) + '</textarea>' + (TMMicro.possible() ? '<button class="as-mic" type="button" data-mic="cons-' + k + '" title="Dicter la consigne : clic pour parler, reclic pour arrêter">🎤</button>' : '') + '</div>' +
    '<button class="as-btn" data-regen="' + k + '"' + (occ ? ' disabled' : '') + ' title="Les propositions affichées restent là jusqu’à l’arrivée des nouvelles">' + (occ ? SPIN + 'En cours…' : 'Régénérer avec cette consigne' + (k === 'i' ? coutImg(4, true) : cout(k === 't' ? 'titres' : 'ambiance'))) + '</button>';
}
var CONSIGNE_EX = { t: 'Ta consigne : « plus humoristique », « en un seul mot », « parle plutôt de… »', f: 'Ta consigne : « sur 2 lignes », « plus long », « plus humoristique », « parle plutôt de… »', i: 'Ta consigne : « de nuit », « plus réaliste », « montre plutôt… »' };
// Échange la liste affichée et la précédente (point 164 ; illustrations : point 297).
function revoirAvant(k) {
  if (k === 't') { var t0 = W.titles; W.titles = W.prevT || []; W.prevT = t0.length ? t0 : null; }
  else if (k === 'f') { var f0 = W.flavors; W.flavors = W.prevF || []; W.prevF = f0.length ? f0 : null; }
  else { if (IMG.busy) return; var i0 = IMG.items.filter(function (x) { return x.url; }); IMG.items = IMG.avant || []; IMG.avant = i0.length ? i0 : null; }
  saveW(); renderWritingKeep();
}
function precedentes(k) { return (k === 't' ? W.prevT : k === 'f' ? W.prevF : IMG.busy ? null : IMG.avant) || []; }
function revoirHtml(k) {
  var p = precedentes(k);
  if (!p || !p.length) return '';
  return '<button class="as-btn alt as-compact as-revoir" data-revoir="' + k + '" title="Remettre la série de propositions d’avant (un nouveau clic revient à celle-ci)">Revoir les propositions précédentes (' + p.length + ')</button>';
}
// locks = null : pas de cadenas (titres, point 137).
function propList(k, list, locks, fmt) {
  if (!list.length) return '';
  return list.map(function (x, i) {
    var on = !!locks && locks.indexOf(x.t) >= 0;
    return '<div class="as-prop">' + (locks ? '<button class="lk' + (on ? ' on' : '') + '" data-lk="' + k + i + '" title="' + (on ? 'Gardée pour la prochaine série' : 'Garder (cadenas)') + '">' + (on ? '🔒' : '🔓') + '</button>' : '') + '<span class="t" data-ap="' + k + i + '" title="Cliquer pour mettre sur la carte">' + fmt(x) + '</span>' + TMPouces.html({ k: k, c: x.t }) +
      '<button class="as-btn alt as-var" data-var="' + k + i + '"' + (busy[k] ? ' disabled' : '') + ' title="' + NB_VARIANTES + ' variantes autour de celle-ci (autres angles, pas des synonymes)' + (window.TMCost ? ', environ ' + esc(TMCost.format(TMCost.moyenne(k === 't' ? 'titres' : 'ambiance', null, NB_VARIANTES))) : '') + '">🎯</button></div>';
  }).join('') + '<div class="as-muted">' + (k === 't' && list.some(function (x) { return x.f; }) ? 'Clic sur un titre = il va sur la carte avec son texte d’ambiance.' : 'Clic sur une proposition = elle va sur la carte.') + (locks ? ' 🔒 = gardée quand tu redemandes.' : '') + ' 🎯 = ' + NB_VARIANTES + ' variantes autour d’elle.</div>';
}
// Point 582 : un titre se pose avec le texte d'ambiance qui va avec. null : nom de corporation parti dans le créateur de logo.
function poserProp(k, i) {
  var x = (k === 't' ? W.titles : W.flavors)[i]; if (!x) return false;
  if (k === 't' && corpName(x.t)) return null;
  return k === 't' ? E.applyDuo(x.t, x.f).titre : E.applyFlavor(x.t);
}
function wire(box, hs) {
  box.querySelectorAll('.as-keys').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); openKeys(); }; });
  var gt = $('as-gen-t'); if (gt) gt.onclick = function () { generate('t'); };
  var gf = $('as-gen-f'); if (gf) gf.onclick = function () { generate('f'); };
  var gt1 = $('as-gen-t1'); if (gt1) gt1.onclick = function () { generate('t', null, true); };
  var gf1 = $('as-gen-f1'); if (gf1) gf1.onclick = function () { generate('f', null, true); };
  var ck = $('as-check'); if (ck) ck.onclick = function () { generate('c'); };
  box.querySelectorAll('[data-revoir]').forEach(function (b) {
    b.onclick = function () { revoirAvant(b.getAttribute('data-revoir')); };
  });
  box.querySelectorAll('[data-cons]').forEach(function (inp) {
    var k0 = inp.getAttribute('data-cons');
    inp.oninput = function () { W.cons[k0] = inp.value; };
    inp.onkeydown = function (ev) { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); regenerer(k0, inp.value); } };
  });
  box.querySelectorAll('[data-regen]').forEach(function (b) { b.onclick = function () { var k0 = b.getAttribute('data-regen'); regenerer(k0, W.cons[k0]); }; });
  box.querySelectorAll('[data-hint]').forEach(function (inp) { inp.oninput = function () { var k0 = inp.getAttribute('data-hint'); W.hint[k0] = inp.value; if (k0 === 't') { W.hint.f = ''; W.hint.i = ''; } saveW(); }; });   // point 138 : une seule idée
  grandirTout(box);
  box.querySelectorAll('[data-mic]').forEach(function (b) {
    var k0 = b.getAttribute('data-mic'), c0 = /^cons-/.test(k0) ? k0.slice(5) : null;
    b.onclick = function () { dictate(k0, b, c0 ? { onText: function (t) { var inp = box.querySelector('[data-cons="' + c0 + '"]'); if (inp) TMMicro.ajouter(inp, t); else W.cons[c0] = (W.cons[c0] ? W.cons[c0] + ' ' : '') + t; } } : null); };
  });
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
      var ok = poserProp(kk, i); if (ok === null) return;
      wst(ok ? 'Mis sur la carte (Ctrl+Z pour annuler).' : 'Je ne trouve pas le calque du ' + (kk === 't' ? 'titre' : 'texte d’ambiance') + ' sur la carte.', !ok);
      setTimeout(renderWritingKeep, 50);
    };
  });
  box.querySelectorAll('[data-h]').forEach(function (b) {
    b.onclick = function () { var x = hs[Number(b.getAttribute('data-h'))]; if (!x) return; var ok = x.k === 't' ? E.applyTitle(x.t) : E.applyFlavor(x.t); wst(ok ? 'Mis sur la carte.' : 'Calque introuvable.', !ok); };
  });
  wireImages(box);
  marquerSansCle(box);
}
// Dictée (reconnaissance vocale du navigateur, gratuite ; Chrome et Edge) : session 3, point 90.
// Session 5, point 181 : le micro reste ouvert jusqu'au second clic, ou jusqu'à 5 secondes de vrai silence ;
// si le navigateur le coupe plus tôt, il est relancé tout seul. Le texte dicté s'ajoute, rien n'est effacé.
// Point 300 : la dictée elle-même et l'état visible du micro sont dans js/dictee.js.
// Point 89 : le même micro sert aussi à l'Atelier d'images et à la discussion du logo (opts.onText reçoit le texte dicté).
function dictate(k, btn, opts) {
  opts = opts || {};
  TMMicro.dicter({ bouton: btn, dire: opts.say || wst, texte: function (t) {
    if (opts.onText) { opts.onText(t); return; }
    W.hint[k] = (W.hint[k] ? W.hint[k] + ' ' : '') + t; saveW();
    var inp = document.querySelector('[data-hint="' + k + '"]'); if (inp) { inp.value = W.hint[k]; grandir(inp); }
  } });
}
function renderWritingKeep() { var m = $('as-wst') ? $('as-wst').innerHTML : ''; var cls = $('as-wst') ? $('as-wst').className : ''; renderWriting(); if ($('as-wst')) { $('as-wst').innerHTML = m; $('as-wst').className = cls; } }
var _wst = { m: '', err: false };   // dernier message (repris par la zone rapide)
function wst(m, err) { _wst = { m: m || '', err: !!err }; try { document.dispatchEvent(new CustomEvent('tm-ecriture')); } catch (e0) { console.warn('[TM]', e0); } var e = $('as-wst'); if (e) { e.textContent = m; e.className = 'as-status' + (err ? ' err' : ''); } }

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
  try { inp = E.balanceInput(); } catch (e) { console.warn("[TM]", e); }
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
  if (kind !== 'f' && W.lockF.length) L.push('Textes d’ambiance gardés par l’auteur (🔒, prioritaires) : ' + W.lockF.join(' | '));
  return L.join('\n');
}
// Point 623 (27 décembre) : 4 titres iconiques à référence sur 10, les 6 autres gardent les angles sobres ci-dessous, en plus petit nombre.
// Point 145 (14 décembre, validé par Julien) : 10 titres par série, répartis par angle (l'angle n'est jamais affiché) :
// 3 proches de l'orientation de l'auteur, 2 sur ce que fait la carte, 2 imagés, 2 inventés / futuristes, 1 décalé.
// Exemple validé (3 Cités groupées, orientation « mégalopole ») : Hyperpole, Métropolis, Ville-monde / Triple Cité,
// Mains jointes / Essaim, Éclosion / Néo-Tharsis, Marsopole / Embouteillage martien.
// Point 714 (31 décembre 2026) : de nouveau 10 titres et 10 textes d'ambiance par demande (4 depuis le point 657). Les 🎯 variantes restent à 3.
// Point 697 (30 décembre 2026) : le titre part de la règle : surtout ce que fait la carte, 2 références au plus.
var NB_PROPS = 10, NB_VARIANTES = 3;
// Points 743 et 749 (31 décembre 2026) : angles réécrits d'après la charte (nom + mot qui frappe, jeu de mots qui aide, référence connue de tous ;
// plus de vraie marque plaquée, plus de mot savant inventé pour faire futuriste).
var TITLE_ANGLES = [
  [3, 'effet', 'CE QUE FAIT LA CARTE : un nom et un mot qui frappe, qui disent l’effet principal (ex. 3 Cités groupées → « Cités siamoises », « Triple Cité »)'],
  [2, 'proche', 'PROCHES DE L’ORIENTATION : mots proches de l’idée de l’auteur (ou, sans idée, de la règle de la carte) : synonyme fort, variante, image voisine'],
  [2, 'jeu', 'JEU DE MOTS QUI AIDE À COMPRENDRE : un mot forgé ou un double sens qui dit la règle (ex. « Triopolis » pour trois cités), jamais un mot savant qu’il faut déchiffrer'],
  [2, 'reference', 'RÉFÉRENCE CONNUE DE TOUS, qui colle directement à la carte et à son décor, prise dans deux familles différentes de la charte ; 1 à 4 mots, 22 caractères au plus si possible. Si aucune référence ne s’impose, donne à la place un autre titre qui dit ce que fait la carte'],
  [1, 'image', 'IMAGÉ : une métaphore ou une image forte, qui se comprend tout de suite (ex. « Essaim », « Éclosion »)']
];
// Point 154 : sur une corporation, les propositions sont des NOMS DE MARQUE ou d'entreprise (mélange libre).
var CORP_ANGLES = [
  [3, 'invente', 'NOMS DE MARQUE INVENTÉS, courts et sonores (ex. « Aquanova », « Hydrion », « Ferrolux », « Titanor »)'],
  [2, 'realiste', 'NOMS D’ENTREPRISE RÉALISTES (ex. « Source Mars », « Ondine Industries », « Consortium des Eaux »)'],
  [2, 'reference', 'NOMS EN CLIN D’ŒIL : le détournement d’une marque ou d’une entreprise connue de tous, adapté à Mars et à ce que fait la corporation, jamais la vraie marque telle quelle ni un air de produit officiel'],
  [1, 'guilde', 'NOMS D’ORGANISATION OU D’INDUSTRIE (guilde, consortium, république, coopérative… ex. « Guilde des Forgerons »)'],
  [1, 'serieux', 'NOMS SÉRIEUX DE GROUPE INDUSTRIEL (ex. « Bluecore », style Teractor, Helion, Credicor)'],
  [1, 'fun', 'UN NOM PLUS FUN, qui fait sourire tout en sonnant comme une vraie marque']
];
function isCorp() { return /^corporation/.test((E.templateName && E.templateName()) || ''); }
// Point 154 : sur une corporation sans calque de titre, un nom choisi devient le nom du créateur de logo.
function corpName(t) {
  if (!isCorp() || (E.roles && E.roles().title)) return false;
  LOGO.name = t; renderWriting(); wst('Nom « ' + t + ' » repris dans le créateur de logo (plus bas) : crée les logos avec ce nom.');
  return true;
}
function titleAngles() { return isCorp() ? CORP_ANGLES : TITLE_ANGLES; }
// Point 749 (31 décembre 2026) : références directes et assumées. La règle commune est IMAGE_REFERENCES (js/outils.js) ; elle remplace
// « créature originale à la place de tout personnage de fiction » (121) et « vrais noms » (623).
var NOMS_IMAGE = 'sans nom de jeu, d’auteur ni d’artiste, sans texte écrit dans l’image, sauf un mot discret, le mot qui fait la blague ou le logo détourné d’une marque nommée';
// Consignes relues à chaque demande : la charte peut avoir changé (⚙️ Paramètres → « Ma charte »).
function sysTextes(kind) {
  return [
    'Tu aides un fan de Terraforming Mars à écrire ses propres cartes, en français, avec le lexique officiel français du jeu',
    '(M€, NT, badge, production, tuile Océan, Forêt, Cité, PV…). Ne recopie jamais le texte d’une carte officielle de Terraforming Mars.',
    TMCharte.pour(kind === 'f' ? ['ambiance', 'references'] : ['titre', 'ambiance', 'references']),
    'TITRES : le titre vient de ce que la carte FAIT (effets, ressources, tuiles, badges), de son illustration et de l’idée de l’auteur.',
    'Il ne contredit JAMAIS la carte : ni le nombre (« jumelles » = 2), ni le sens, ni une ressource absente (pas d’eau sans océan).',
    'Les noms de cartes officielles sont acceptés, une variante ou un mot ajouté est bienvenu. Accents corrects. Les titres d’une série sont TOUS différents',
    '(pas des variantes du même mot). Pas de phrase d’explication : "idea" reste vide.', REGLE_COULEUR, REGLE_D_ABORD,
    'CORPORATIONS : quand la carte est une corporation, chaque proposition est un NOM DE MARQUE, d’entreprise ou d’industrie (comme Teractor, Helion, Ecoline,',
    'Credicor, Guilde minière), jamais un titre de carte projet.',
    'TEXTES D’AMBIANCE : un texte écrit pour un titre à référence prolonge cette référence. Respecte la longueur demandée (nombre de caractères maximum donné dans la demande) et le ton demandé. Pas de guillemets autour du texte.',
    PERSONNES_REELLES,
    'Respecte le lexique des ressources donné avec la fiche.',
    'Tiens compte de TOUT ce qui est déjà sur la carte (effets, titre, texte d’ambiance) pour rester cohérent.',
    TMCharte.controle('textes')
  ].join(' ');
}
function sysImages() {
  return [
    'Tu aides un auteur de cartes de jeu de société à imaginer les illustrations de ses cartes, en français.',
    TMCharte.pour(['image', 'references']),
    'Ne reprends jamais un nom d’auteur ni d’artiste, et n’écris pas le nom du jeu dans une description.',
    IMAGE_REFERENCES
  ].join(' ');
}
var SCHEMAS = {
  t: { type: 'object', additionalProperties: false, required: ['titles'], properties: { titles: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['title', 'reference', 'flavor', 'idea', 'angle'], properties: { title: { type: 'string' }, flavor: { type: 'string' }, reference: { type: 'boolean' }, idea: { type: 'string' }, angle: { type: 'string' } } } } } },
  f: { type: 'object', additionalProperties: false, required: ['flavors', 'effectIdeas'], properties: { flavors: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['text', 'tone', 'angle'], properties: { text: { type: 'string' }, tone: { type: 'string', enum: TMTon.NOMS }, angle: { type: 'string' } } } }, effectIdeas: { type: 'array', items: { type: 'string' } } } },
  c: { type: 'object', additionalProperties: false, required: ['ok', 'comment'], properties: { ok: { type: 'boolean' }, comment: { type: 'string' } } },
  lc: { type: 'object', additionalProperties: false, required: ['concepts'], properties: { concepts: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['motif', 'lien'], properties: { motif: { type: 'string' }, lien: { type: 'string' } } } } } },
  i: { type: 'object', additionalProperties: false, required: ['ideas'], properties: { ideas: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['fr', 'prompt'], properties: { fr: { type: 'string' }, prompt: { type: 'string' } } } } } },
  // Idées d'illustrations avec un style choisi librement par l'IA pour chacune (« 4 illustrations »).
  is: { type: 'object', additionalProperties: false, required: ['ideas'], properties: { ideas: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['fr', 'prompt', 'style', 'styleConsigne'], properties: { fr: { type: 'string' }, prompt: { type: 'string' }, style: { type: 'string' }, styleConsigne: { type: 'string' } } } } } }
};
// Point 145 : plus de phrase d'explication sous les titres.
var IDEA_RULE = '"idea" = chaîne vide. "angle" = le code de l’angle suivi.';
// Point 582 : chaque titre arrive avec son texte d'ambiance. seul : un titre posé directement, il garde l'ambiance de la carte.
function regleAmbiance(ct, seul) {
  if (isCorp() || seul) return '"flavor" = chaîne vide.' + (ct.flavor && !isCorp() ? '\nLe titre doit coller au texte d’ambiance actuel.' : '');
  var n = W.flen === 'mix' ? Math.min(2, lignesMax()) : lignesMax();
  return '"flavor" = le texte d’ambiance écrit POUR ce titre : les deux racontent la même idée et se complètent (l’ambiance ne répète pas le titre). ' + n + ' ligne' + (n > 1 ? 's' : '') + ' au maximum, soit ' + Math.floor(charsPerLine() * n * 0.95) + ' caractères au plus. ' +
    'Les règles des textes d’ambiance s’appliquent (voir la charte) ; aucun ne ressemble à un autre. Ne tiens pas compte du texte d’ambiance actuel : il sera remplacé.\n' + TMTon.consigne(NB_PROPS);
}
// Session 5, point 180 : des variantes autour d'une proposition aimée (pas des synonymes).
function variantRule(kind, base) {
  var what = kind === 't' ? 'le titre' : 'le texte d’ambiance';
  if (kind === 't') return 'L’auteur aime ' + (isCorp() ? 'le nom de corporation' : 'le titre') + ' « ' + base.t + ' ». Propose exactement ' + NB_VARIANTES + ' VARIANTES autour de lui, toutes différentes : ' +
    'même esprit, mais d’autres mots (mot proche, mot forgé sur la même racine, mot ajouté, image voisine, version plus futuriste, version décalée), ' +
    'le plus souvent courtes, jamais en contradiction avec la carte. "idea" = chaîne vide, "angle" = 2 à 5 mots.';
  return 'L’auteur aime ' + what + ' « ' + base.t + ' »' + (base.idea ? ' (idée : ' + base.idea + ')' : '') + '. Propose exactement ' + NB_VARIANTES + ' VARIANTES autour de cette proposition : ' +
    'même esprit et même histoire, mais PAS des synonymes ni la même phrase reformulée. Chaque variante prend un angle différent ' +
    '(autre construction, autre référence, autre point de vue, ' + (TMTon.lire() ? '' : 'autre ton, ') + 'autre longueur' + (kind === 't' ? ', jeu de mots, titre en un seul mot' : ', texte très court et percutant') + '…), ' +
    'nommé dans "angle" (2 à 5 mots). Jamais deux fois le même mot fort d’une variante à l’autre, et le mot principal de l’original revient dans 2 variantes au plus.';
}
function ask(kind, ct, extra, around, one) {
  var b = cardBrief(ct, kind) + '\n\n';
  if (ideeAuteur()) b += 'IDÉE DE L’AUTEUR, à suivre en priorité : « ' + ideeAuteur() + ' »\n\n';
  if (kind === 't' && around) {
    b += variantRule('t', around) + '\n' + IDEA_RULE + '\n' + regleAmbiance(ct);
    var seenV = dejaVus('t'); if (seenV.length) b += '\nDéjà proposés, à ne pas reprendre : ' + seenV.join(' ; ');
  } else if (kind === 't') {
    var ang = extra || titleAngles(), corp = isCorp(), quoi = corp ? 'noms de corporation' : 'titres';
    if (!ideeAuteur()) b += 'Pas d’idée de l’auteur : l’angle « proches » part du thème principal de la carte.\n';
    if (one) { var tir = [].concat.apply([], ang.map(function (a) { return Array(a[0]).fill(a); })), a1 = tir[Math.floor(Math.random() * tir.length)]; b += 'Propose exactement 1 ' + (corp ? 'nom de corporation' : 'titre') + ', selon cet angle : ' + a1[2] + '.\n' + IDEA_RULE; }
    else b += 'Propose exactement ' + NB_PROPS + ' ' + quoi + ', répartis par angle, dans cet ordre :\n' + ang.map(function (a) { return '- ' + a[0] + ' × ' + a[2] + ' (angle « ' + a[1] + ' »)'; }).join('\n') + '\n' + IDEA_RULE;
    var seenT = dejaVus('t'); if (seenT.length) b += '\nDéjà proposés : n’en reprends AUCUN et trouve d’autres mots : ' + seenT.join(' ; ');
    b += '\n' + regleAmbiance(ct, one);
  } else if (kind === 'f') {
    var cpl = charsPerLine(), nb = around ? NB_VARIANTES : NB_PROPS;
    if (around) b += variantRule('f', around) + '\n';
    var nl = lignesMax(), auMax = nl + ' ligne' + (nl > 1 ? 's' : '') + ' AU MAXIMUM, soit au plus ' + Math.floor(cpl * nl * 0.92) + ' caractères (une ligne ≈ ' + cpl + ' caractères)';
    if (one) b += 'Propose exactement 1 texte d’ambiance qui tient sur ' + auMax + '.';
    else if (W.flen === 'mix') b += 'Propose exactement ' + nb + ' textes d’ambiance' + (nl > 1 ? ' de longueurs variées' : ' très courts') + '. ' + placeTexte({ lignes: nl, car: cpl });
    else b += 'Propose exactement ' + nb + ' textes d’ambiance qui tiennent chacun sur ' + W.flen + ' ligne' + (W.flen === '1' ? '' : 's') + ' AU MAXIMUM, soit au plus ' + Math.floor(cpl * Number(W.flen) * 0.95) + ' caractères (une ligne ≈ ' + cpl + ' caractères). ' +
      'C’est un maximum, pas une longueur à remplir : varie les longueurs, et ose parfois des textes très courts et percutants (1 à 3 mots).';
    if (!around || TMTon.lire()) b += '\n' + TMTon.consigne(one ? 1 : nb);   // point 713
    if (ct.title) b += '\nIls doivent coller au titre « ' + ct.title + ' ».';
    if (W.lockF.length) b += '\nTextes que l’auteur aime (garde leur esprit, ne les répète pas) : ' + W.lockF.join(' | ');
    b += '\n' + 'Des textes très différents les uns des autres (situation choisie, construction' + (TMTon.lire() ? '' : ', ton') + ').';
    if (!around) b += '\n"angle" = la petite histoire racontée, en 2 à 5 mots (ex. « le conseil municipal », « le facteur perdu »).';
    var seenF = dejaVus('f'); if (seenF.length) b += '\nDéjà proposés, à ne pas reprendre : ' + seenF.join(' | ');
    b += '\n"effectIdeas" : ' + (ct.description || ct.effects.length ? 'laisse la liste vide.' : '3 pistes d’effets courtes qui iraient avec ce titre (lexique officiel).');
  } else if (kind === 'c') {
    b += 'Vérifie la cohérence : le titre explique-t-il l’effet principal (on comprend la carte en lisant le nom) ? Le texte d’ambiance va-t-il avec le titre et les effets ?' +
      ' "ok" = vrai si tout est cohérent. "comment" = 1 à 3 phrases courtes en français : ce qui va, ce qui cloche, et une piste concrète si besoin.';
  } else if (kind === 'i' || kind === 'is') {
    b += extra;
  }
  if (kind === 't' || kind === 'f') { var pouces = TMPouces.consigne([kind]); if (pouces) b += '\n' + pouces; }   // point 535
  return b;
}
// nb : nombre de propositions demandées (titres et ambiances), noté avec la dépense : le prix affiché dépend de ce nombre (point 714).
function callClaude(kind, text, nb) {
  var sh = S(); if (!sh) return Promise.reject(new Error('Module d’import non chargé.'));
  var key = lsGet(sh.lsKey); if (!key) return Promise.reject(new Error('Ajoute ta clé API Claude dans ⚙️ Paramètres → Clés API.'));
  var genre = { t: 'titres', f: 'ambiance', c: 'verification', i: 'idees', is: 'idees', lc: 'idees' }[kind] || 'autre', model = TMNiveaux.modele('claude', genre);
  return TMClaude.appeler({ key: key, model: model, maxTokens: 4000, effort: kind === 't' ? 'medium' : 'low', system: function () { return kind === 'i' || kind === 'is' || kind === 'lc' ? sysImages() : sysTextes(kind); }, schema: function () { return SCHEMAS[kind]; },
    content: function (schema) { return [{ type: 'text', text: schema ? text : text + '\n\nRéponds uniquement en JSON conforme à ce schéma : ' + JSON.stringify(SCHEMAS[kind]) }]; }
  }).then(function (r) {
    if (!r.res.ok) throw new Error(sh.apiErrorMessage(r.res, r.data));
    var cost = TMCost.appel(genre, model, r.data.usage, nb); sh.addStats(cost);
    if (r.data.stop_reason === 'refusal') throw new Error('Claude a refusé de répondre.');
    var txt = (r.data.content || []).filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('');
    var j; try { j = sh.extractJson(txt); } catch (e) { throw new Error('Réponse illisible, réessaie.'); }
    return { j: j, cost: cost };
  });
}
function ambiancePropre(x) { return String(x || '').trim().replace(/^[«"“\s]+|[»"”\s]+$/g, '').replace(/\.\s*$/, ''); }
// Titre reçu → titre affiché (point 342 : sans article au début ; un nom de corporation garde le sien).
function titrePropose(x) { var t = String((x && x.title) || '').trim().replace(/^[«"“\s]+|[»"”\s]+$/g, '').replace(/\.\s*$/, ''); return isCorp() ? t : sansArticle(t, x && x.reference); }
function generate(kind, around, one, encore) {
  var ct = E.cardTexts();
  if (!ct.description && !ct.effects.length && !ct.title) { wst('Pose d’abord des icônes (ou écris un titre) : je lis la carte pour proposer.', true); return; }
  var bk = one ? kind + '1' : kind;
  busy[bk] = 1; renderWritingKeep(); wst(kind === 'c' ? 'Vérification…' : around ? 'Claude écrit ' + NB_VARIANTES + ' variantes…' : one ? 'Claude écrit 1 proposition…' : 'Claude écrit ' + NB_PROPS + ' propositions…');
  var angles = kind === 't' && !around ? titleAngles() : null, connus = kind === 't' || kind === 'f' ? dejaVus(kind) : [];
  callClaude(kind, ask(kind, ct, angles, around, one), one ? 1 : around ? NB_VARIANTES : NB_PROPS).then(function (o) {
    busy[bk] = 0;
    // Point 220 : une seule proposition = posée tout de suite sur la carte et ajoutée en tête de la liste.
    if (one && (kind === 't' || kind === 'f')) {
      var x1 = kind === 't' ? (o.j.titles || [])[0] : (o.j.flavors || [])[0];
      var t1 = !x1 ? '' : kind === 't' ? titrePropose(x1) : ambiancePropre(x1.text);
      if (!t1) { saveW(); renderWritingKeep(); wst('Pas de proposition utilisable, réessaie.', true); return; }
      if (dejaVu(connus, t1)) { if (!encore) return generate(kind, around, one, true); saveW(); renderWritingKeep(); wst(TOUS_VUS, true); return; }   // point 657
      if (kind === 't') { W.titles = [{ t: t1, idea: String(x1.idea || ''), angle: String(x1.angle || '') }].concat(W.titles.filter(function (y) { return y.t !== t1; })); noterVus('t', [{ t: t1 }]); hist('t', [t1]); annoncer('t', [{ t: t1, idea: x1.idea }], '', 'une seule, posée tout de suite'); }
      else { W.flavors = [{ t: t1, tone: x1.tone || '', angle: String(x1.angle || '') }].concat(W.flavors.filter(function (y) { return y.t !== t1; })); noterVus('f', [{ t: t1 }]); hist('f', [t1]); annoncer('f', [{ t: t1, tone: x1.tone }], '', 'une seule, posée tout de suite'); }
      if (kind === 't' && corpName(t1)) { saveW(); return; }
      var ok1 = kind === 't' ? E.applyTitle(t1) : E.applyFlavor(t1);
      saveW(); renderWriting();
      wst((ok1 ? 'Mis sur la carte' : 'Proposé (calque introuvable)') + ' (' + S().fmtUsd(o.cost) + ').', !ok1);
      return;
    }
    if (kind === 't') {
      // Point 180 : la proposition de départ reste en tête, les variantes suivent (point 137 : plus de cadenas sur les titres).
      var locked = around ? [around] : [];
      var fresh = (o.j.titles || []).map(function (x, i) { return { t: titrePropose(x), f: ambiancePropre(x.flavor), idea: String(x.idea || ''), angle: String(x.angle || ''),
        variant: !!around }; })
        .filter(function (x, i, l) { return x.t && !dejaVu(connus, x.t) && !locked.concat(l.slice(0, i)).some(function (y) { return y.t.toLowerCase() === x.t.toLowerCase(); }); }).slice(0, NB_PROPS);
      if (!fresh.length) { renderWritingKeep(); wst(TOUS_VUS, true); return; }
      if (W.titles.length) W.prevT = W.titles.slice();   // point 164
      W.titles = locked.concat(fresh); noterVus('t', fresh); hist('t', fresh.map(function (x) { return x.t; })); annoncer('t', fresh, W.hint.t, around ? 'variantes de « ' + around.t + ' »' : '');
    } else if (kind === 'f') {
      if (around && W.lockF.indexOf(around.t) < 0) W.lockF.push(around.t);
      var lockedF = W.flavors.filter(function (x) { return W.lockF.indexOf(x.t) >= 0; });
      if (around) lockedF = [around].concat(lockedF.filter(function (x) { return x.t !== around.t; }));
      var freshF = (o.j.flavors || []).map(function (x) { return { t: ambiancePropre(x.text), tone: x.tone || '', angle: String(x.angle || ''), variant: !!around }; })
        .filter(function (x) { return x.t && !dejaVu(connus, x.t); }).slice(0, around ? NB_VARIANTES : NB_PROPS);
      if (!freshF.length) { renderWritingKeep(); wst(TOUS_VUS, true); return; }
      var nM = lignesMax(); freshF = freshF.filter(function (x) { return flavorLines(x.t) <= nM; }).concat(freshF.filter(function (x) { return flavorLines(x.t) > nM; }));   // point 733 : trop longs pour la place libre = à la fin
      if (W.flavors.length) W.prevF = W.flavors.slice();   // point 164
      W.flavors = lockedF.concat(freshF); noterVus('f', freshF); W.ideas = (o.j.effectIdeas || []).slice(0, 3); hist('f', freshF.map(function (x) { return x.t; })); annoncer('f', freshF, W.hint.f, around ? 'variantes de « ' + around.t + ' »' : '');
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

// ---------- Point 297 : régénérer avec une consigne ----------
// Tout ce qui a déjà été proposé pour cette carte (refusé ou non), le plus récent à la fin.
// Point 657 : les propositions de l'optimisation (« Proposition suivante ») comptent aussi ; ce qui a été montré ne revient pas.
var VUS_MAX = 120, TOUS_VUS = 'Claude n’a redonné que des propositions déjà montrées : elles ne sont pas affichées une deuxième fois. Redemande, ou écris une consigne.';
function dejaVu(l, t) { var c = String(t).trim().toLowerCase(); return l.some(function (x) { return String(x).trim().toLowerCase() === c; }); }
function dejaVus(k) {
  var vu = {}, opt = window.TMOptim && TMOptim.montres ? TMOptim.montres(k) : [], l = opt.concat(W.vus[k], (k === 't' ? W.titles : W.flavors).map(function (x) { return x.t; }));
  return l.filter(function (t) { var c = String(t).toLowerCase(); if (vu[c]) return false; vu[c] = 1; return true; }).slice(-VUS_MAX);
}
function noterVus(k, l) { W.vus[k] = dejaVus(k).concat(l.map(function (x) { return x.t; })).filter(function (t, i, a) { return a.indexOf(t) === i; }).slice(-VUS_MAX); }
function consignesAvant(k, txt) { var l = W.consignes[k].filter(function (x) { return x !== txt; }).slice(-5); return l.length ? 'Consignes déjà données pour cette carte, toujours valables si elles ne contredisent pas celle-ci : ' + l.map(function (x) { return '« ' + x + ' »'; }).join(' ; ') + '. ' : ''; }
// « sur 2 lignes », « deux lignes maximum », « 2 ou 3 lignes » → { min, max } ; null si la consigne ne fixe pas de nombre de lignes.
function lignesVoulues(txt) {
  var N = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4 }, m = '(une?|deux|trois|quatre|[1-4])', s = ' ' + String(txt || '').toLowerCase().replace(/[’']/g, ' ').replace(/\s+/g, ' ') + ' ', r = null, x;
  function v(q) { return N[q] || Number(q); }
  var re = new RegExp('((?:\\S+ ){0,2}?)(?:' + m + ' ?(?:à|a|ou|-) ?)?' + m + ' (?:seules? |petites? )?lignes?((?: \\S+){0,2})', 'g');
  s = s.replace(/une seule ligne/g, '1 ligne');
  while ((x = re.exec(s))) {
    if (/\b(pas|moins de|plus de|sans|ajoute|enlève|retire)\b/.test(x[1]) || /^ (de|en) (plus|moins)/.test(x[4]) || /^ ?(de|en)? ?(plus|moins)\b/.test(x[4])) continue;
    var b = v(x[3]), a = x[2] ? v(x[2]) : /max|au plus/.test(x[1] + x[4]) ? 1 : b; r = { min: Math.min(a, b), max: Math.max(a, b) };
  }
  return r;
}
// Un titre est toujours sur une ligne : « 1 ligne » veut dire à sa taille normale. Un texte d'ambiance est mesuré à la largeur de la carte.
function tientLignes(k, t, lv) { if (!lv) return true; if (k === 't') return lv.max > 1 || /native/.test(fitLabel(t)); var n = flavorLines(t); return n >= lv.min && n <= lv.max; }
function lignesFr(lv) { return lv.min === lv.max ? 'exactement ' + lv.max + ' ligne' + (lv.max > 1 ? 's' : '') : 'de ' + lv.min + ' à ' + lv.max + ' lignes'; }
function longueurRegle(lv) { var c = charsPerLine(); return lignesFr(lv) + ' sur la carte, soit entre ' + (lv.min > 1 ? Math.ceil(c * (lv.min - 1) * 1.12) : 10) + ' et ' + Math.floor(c * lv.max * 0.93) + ' caractères, espaces compris (une ligne ≈ ' + c + ' caractères)'; }
function propositionsDe(k, j) {
  return ((k === 't' ? j.titles : j.flavors) || []).map(function (x) {
    var t = k === 't' ? titrePropose(x) : ambiancePropre(x.text);
    return k === 't' ? { t: t, f: ambiancePropre(x.flavor), idea: String(x.idea || ''), angle: String(x.angle || '') } : { t: t, tone: x.tone || '', angle: String(x.angle || '') };
  }).filter(function (x) { return x.t; });
}
function askConsigne(k, ct, txt, lv, nb, rates) {
  var quoi = k === 't' ? (isCorp() ? 'noms de corporation' : 'titres') : 'textes d’ambiance', l = k === 't' ? W.titles : W.flavors, b = cardBrief(ct, k) + '\n\n';
  if (ideeAuteur()) b += 'Idée de départ de l’auteur : « ' + ideeAuteur() + ' »\n\n';
  b += 'CONSIGNE DE L’AUTEUR, prioritaire sur tout le reste, même sur les règles générales de longueur, de nombre de mots et de ton : « ' + txt + ' »\n' +
    'Elle répond à ces ' + quoi + ' affichés en ce moment : ' + l.map(function (x) { return '« ' + x.t + ' »' + (k === 'f' ? ' (' + flavorLines(x.t) + ' l.)' : ''); }).join(' ; ') + '.\n' + consignesAvant(k, txt) +
    '\nPropose exactement ' + nb + ' ' + quoi + ' qui respectent TOUS cette consigne, différents les uns des autres.';
  if (k === 'f' && lv) b += '\nLongueur : chaque texte fait ' + longueurRegle(lv) + '. Le site mesure chaque texte et écarte ceux qui ne tiennent pas : compte les caractères.';
  if (k === 't' && lv && lv.max === 1) b += '\nChaque titre tient sur une ligne à la taille normale : 22 caractères au plus, espaces compris.';
  if (rates.length) b += '\nEssais précédents écartés, mauvaise longueur : ' + rates.map(function (x) { return '« ' + x + ' » (' + (k === 'f' ? flavorLines(x) + ' ligne' + (flavorLines(x) > 1 ? 's' : '') + ', ' : '') + x.length + ' caractères)'; }).join(' ; ') + '.';
  var pouces = TMPouces.consigne([k]); if (pouces) b += '\n' + pouces;
  b += '\nDéjà proposés (refusés par l’auteur) : n’en reprends aucun, sauf si la consigne demande de repartir de l’un d’eux : ' + dejaVus(k).concat(rates).join(k === 't' ? ' ; ' : ' | ');
  if (k === 't') b += '\n' + regleAmbiance(ct);
  if (k === 'f') b += '\n' + TMTon.consigne(nb) + (lv ? '' : '\n' + placeTexte());
  if (k === 'f' && ct.title) b += '\nIls doivent coller au titre « ' + ct.title + ' ».';
  return b + (k === 't' ? '\n"idea" et "angle" = chaînes vides.' : '\n"angle" = la petite histoire racontée, en 2 à 5 mots. "effectIdeas" : laisse la liste vide.');
}
// Les propositions affichées restent jusqu'à l'arrivée des nouvelles. Un nombre de lignes demandé est vérifié sur la carte ; s'il manque
// des textes à la bonne longueur, le site redemande tout seul (3 demandes au plus).
var REGEN_MAX = 3;
function regenerer(k, txt) {
  txt = String(txt || '').trim();
  if (!txt) { wst('Écris ou dicte d’abord ta consigne.', true); return Promise.resolve(false); }
  if (k === 'i' ? IMG.busy : busy[k] || busy[k + '1']) return Promise.resolve(false);
  function retenir() { W.consignes[k] = W.consignes[k].filter(function (x) { return x !== txt; }).concat([txt]).slice(-8); }
  if (k === 'i') return images(true, 4, false, txt).then(function (ok) { if (ok) { retenir(); saveW(); } return ok; });
  var ct = E.cardTexts(), cid = carteId(), lv = lignesVoulues(txt), bons = [], rates = [], total = 0, nb = NB_PROPS, connus = dejaVus(k), repris = 0;
  busy[k] = 1; renderWritingKeep(); wst('Claude suit ta consigne…');
  function tour(n) {
    return callClaude(k, askConsigne(k, ct, txt, lv, nb - bons.length, rates), nb - bons.length).then(function (o) {
      total += o.cost;
      propositionsDe(k, o.j).forEach(function (x) {
        if (dejaVu(connus, x.t)) { repris++; return; }   // point 657
        if (bons.some(function (y) { return y.t.toLowerCase() === x.t.toLowerCase(); })) return;
        if (tientLignes(k, x.t, lv)) bons.push(x); else rates.push(x.t);
      });
      if (bons.length >= nb || !rates.length || n >= REGEN_MAX || carteId() !== cid) return;
      wst(bons.length + ' sur ' + nb + ' à la bonne longueur, Claude réécrit les autres…');
      return tour(n + 1).catch(function (e) { if (!bons.length) throw e; console.warn('[TM]', e); });   // la suite a échoué : on garde ce qui est bon
    });
  }
  return tour(1).then(function () {
    busy[k] = 0; hist(k, bons.map(function (x) { return x.t; }));
    if (carteId() !== cid) { renderWritingKeep(); return false; }   // carte changée entre-temps : les textes restent dans l'historique
    if (!bons.length && repris && !rates.length) { renderWritingKeep(); wst(TOUS_VUS, true); return false; }
    if (!bons.length) { renderWritingKeep(); wst('Aucune proposition ne tient sur ' + lignesFr(lv || { min: 1, max: 1 }).replace('exactement ', '') + ' : les précédentes sont gardées. Reformule ta consigne.', true); return false; }
    bons = bons.slice(0, nb);
    if (k === 't') { if (W.titles.length) W.prevT = W.titles.slice(); W.titles = bons; }
    else { if (W.flavors.length) W.prevF = W.flavors.slice(); W.flavors = W.flavors.filter(function (x) { return W.lockF.indexOf(x.t) >= 0; }).concat(bons); }
    noterVus(k, bons); retenir(); saveW(); renderWriting(); annoncer(k, bons, txt);
    wst('Fait' + (lv && (k === 'f' || lv.max === 1) ? ', longueur vérifiée' : '') + (bons.length < nb ? ' : ' + bons.length + ' proposition' + (bons.length > 1 ? 's' : '') : '') + ' (' + S().fmtUsd(total) + ').');
    return true;
  }).catch(function (e) {
    busy[k] = 0; renderWritingKeep();
    var m = (e && e.message) || String(e);
    wst(/Failed to fetch|NetworkError|Load failed/i.test(m) ? 'Connexion impossible à l’API Anthropic.' : m, true); return false;
  });
}

// ---------- Illustrations (OpenAI) ----------
// Point 143 (14 décembre, validé par Julien) : ~20 styles aux noms PARLANTS (le nom peut citer une référence connue pour
// dire à quoi le style cherche à ressembler), choisis sur des VIGNETTES qu'on coche (plusieurs styles possibles).
// RÈGLE : la consigne envoyée à l'IA décrit seulement les TRAITS du style (aplats, contours, palette, rendu…), JAMAIS le
// nom d'une série, d'un jeu, d'un studio, d'un artiste ni d'un personnage.
// [nom affiché, consigne en anglais, identifiant (gardé dans les images), emoji et dégradé de la vignette de secours]
// Le 1er (« Charte officielle ») est toujours proposé dans la colonne de droite ; il reste le style par défaut.
// Points 261 à 263 (16 décembre) : environ 140 styles, tous différents ; 6e champ = famille (classement automatique de la grille).
// Les noms peuvent citer un jeu (« Façon Zelda… »), la consigne décrit seulement le style visuel (jamais de nom de jeu,
// d'artiste ni de personnage). Ne jamais renommer ni retirer un identifiant (il est rangé dans les images et les séries).
// Point 748 (31 décembre 2026) : un 7e champ facultatif = DEUXIÈME version de la consigne (autre vue, autre décor du même jeu). Les styles de jeux
// vidéo en ont tous une : on doit reconnaître le jeu par sa vue, son décor, son dessin et ses couleurs, jamais par un personnage, un nom ni un logo.
// Elle sert au point 745 (js/pouces.js) : un style mal noté revient plus tard avec son autre version. Identifiants jamais renommés.
var STYLES = [
  ['Charte officielle (photo réaliste)', 'realistic photograph, like a real photo, natural light, true-to-life colors', 'charte', '📷', '#6b7f8f,#c9b28a', 'photo'],
  ['Style carte Magic (fantasy peinte)', 'painted fantasy trading card illustration, rich oil and acrylic look, dramatic lighting, heroic composition, detailed painterly scenery', 'magic', '🐉', '#3b2a5a,#c2873a', 'peinture'],
  ['Dessin animé jaune façon Simpsons', 'American TV sitcom cartoon style: thick clean black outlines, flat bright colors, characters with bright yellow skin and big round eyes, simple flat painted backgrounds', 'simpsons', '🟡', '#f6d32d,#4aa3df', 'anim'],
  ['Anime aquarelle façon Ghibli', 'soft hand-painted Japanese animation style, watercolor backgrounds, gentle warm light, delicate pastel washes, peaceful nostalgic mood', 'ghibli', '🍃', '#8fc9a8,#f3e3b1', 'anim'],
  ['Animation 3D façon Pixar', '3D animated feature film still, soft global illumination, appealing rounded stylized shapes, expressive, rich warm colors', 'pixar', '🎬', '#3a7bd5,#f9c74f', 'anim'],
  ['BD ligne claire façon Tintin', 'European clear-line comic style, uniform clean black outlines, flat colors without gradients, precise detailed backgrounds', 'tintin', '🖋️', '#e63946,#f1faee', 'bd'],
  ['Manga shonen façon Dragon Ball', 'dynamic shonen manga action style, speed lines, bold ink outlines, energetic poses, dramatic perspective, vivid cel-shaded colors', 'shonen', '💥', '#ff7b00,#1d3557', 'bd'],
  ['Kawaii mignon façon Pokémon', 'Japanese kawaii cartoon style, very cute round original creatures with big shiny eyes, soft pastel colors, clean outlines, cheerful mood', 'kawaii', '🌸', '#ffafcc,#a2d2ff', 'anim'],
  ['Affiche de film space opera', 'epic painted science-fiction movie poster, vast scale, dramatic rim lighting, rich saturated colors, cinematic grandeur', 'spaceopera', '🚀', '#0b132b,#ff9f1c', 'affiche'],
  ['Cyberpunk néon façon Blade Runner', 'cyberpunk night scene, neon lights, rain reflections, magenta and cyan glow, high contrast, dense futuristic atmosphere', 'cyberpunk', '🌃', '#ff00a8,#00e5ff', 'epoque'],
  ['BD SF années 70 façon Métal hurlant', '1970s European science-fiction comic art, fine ink hatching, surreal vast desert landscapes, flat airbrushed pastel colors', 'bdsf70', '🪐', '#f4a261,#2a9d8f', 'bd'],
  ['Affiche rétro spatiale années 50', '1950s retro space-age poster, bold limited colors, heroic optimistic composition, screen-print texture', 'retro50', '🛸', '#e76f51,#264653', 'affiche'],
  ['Pixel art 16 bits façon Super Nintendo', '16-bit console role-playing game screen, detailed pixel art with crisp visible pixels, three-quarter top-down view of a small town and its surroundings, tiled ground, tiny houses with coloured roofs, rich but limited palette, soft dithered shading', 'pixel', '👾', '#5f0f40,#0f4c5c', 'jv2d', '16-bit console action game screen seen from the side, detailed pixel art with crisp visible pixels, large layered parallax background, big expressive sprites, bold dark outlines, limited saturated palette'],
  ['Monde en cubes façon Minecraft', 'world built entirely from large cubes, first-person view: grass-topped dirt cubes, blocky trees with cubic leaves, square sun and square clouds, low-resolution pixelated textures on every cube face, bright daylight', 'voxel', '🧊', '#55a630,#8d5524', 'jv3d', 'isometric cut-out diorama of a world made of large cubes: stacked stone, dirt and water cubes showing their layers, blocky buildings, pixelated cube textures, bright simple colours, soft even light'],
  ['Pâte à modeler façon Wallace et Gromit', 'claymation stop-motion diorama, handmade modeling clay props and figures, visible fingerprints, miniature set, soft studio lighting', 'pate', '🧱', '#d4a373,#e9edc9', 'anim'],
  ['Estampe japonaise façon Hokusai', 'Japanese woodblock print style, flat color areas, fine carved outlines, wood grain texture, stylized waves, clouds or mountains', 'estampe', '🌊', '#1d3557,#f1e3c6', 'dessin'],
  ['Aquarelle naturaliste', 'naturalist watercolor illustration, delicate washes, paper texture, field-notebook feel', 'aquarelle', '🖌️', '#a8dadc,#f6eac2', 'peinture'],
  ['Concept art industriel', 'industrial concept art, heavy machinery, hard surface design, muted metal tones, production design painting', 'concept', '🏭', '#495057,#adb5bd', 'peinture'],
  ['Gravure scientifique ancienne', 'antique scientific engraving plate, fine line etching, encyclopedia illustration on aged sepia paper, the engraved scene fills the whole image', 'gravure', '📜', '#7f5539,#ede0d4', 'dessin'],
  ['Plan technique (blueprint)', 'technical blueprint drawing, white lines on deep blue paper, schematic annotations without readable text', 'blueprint', '📐', '#023e8a,#48cae4', 'dessin'],
  ['Synthwave années 80', 'synthwave retro-futuristic art, neon pink and cyan glow, sunset gradient, grid horizon, 1980s retro mood', 'synthwave', '🌅', '#7209b7,#f72585', 'epoque'],
  ['Low poly 3D', 'low poly 3D render, faceted geometric shapes, flat shaded polygons, clean gradients, minimal stylized scene', 'lowpoly', '🔺', '#118ab2,#ffd166', '3d']
,
  ['Peinture à l’huile romantique', 'romantic oil painting, dramatic sky, visible expressive brushstrokes, glowing golden light, sublime grand landscape mood', 'huile', '🖼️', '#5a3e1b,#e0a458', 'peinture'],
  ['Impressionniste', 'impressionist painting, small vibrant dabs of pure color, shimmering light, loose visible brushwork, outdoor plein-air feel', 'impression', '🌻', '#7fb3d5,#f7dc6f', 'peinture'],
  ['Pointillisme', 'pointillist painting made entirely of countless tiny dots of pure color, luminous optical color mixing, calm composition', 'pointillisme', '🔵', '#5dade2,#f5b041', 'peinture'],
  ['Fauvisme', 'fauvist painting, wild flat pure colors used unnaturally, simplified forms, bold loose brushstrokes', 'fauvisme', '🎨', '#e74c3c,#27ae60', 'peinture'],
  ['Expressionnisme', 'expressionist painting, violent unnatural colors, distorted swirling forms, thick agitated brushstrokes, intense emotional mood', 'expression', '😱', '#c0392b,#1a5276', 'peinture'],
  ['Cubisme', 'cubist painting, objects broken into geometric facets seen from several angles at once, fragmented flat planes, muted earthy palette with a few bright accents', 'cubisme', '🔷', '#7e5109,#aab7b8', 'peinture'],
  ['Baroque clair-obscur', 'baroque oil painting, dramatic chiaroscuro, deep black shadows and one strong warm light source, rich dark palette, theatrical', 'baroque', '🕯️', '#1b1b1b,#d4a017', 'peinture'],
  ['Renaissance italienne', 'Italian Renaissance painting, balanced harmonious composition, soft sfumato modelling, linear perspective, rich natural pigments, serene light', 'renaissance', '⛪', '#8e6e53,#d5c4a1', 'peinture'],
  ['Préraphaélite', 'pre-Raphaelite painting, meticulous detail, jewel-like saturated colors, lush flowers and nature, romantic poetic mood', 'preraph', '🌹', '#1e8449,#a93226', 'peinture'],
  ['Surréalisme onirique', 'dreamlike surrealist painting, impossible floating objects, strange perspective, smooth precise rendering, uncanny calm', 'surreal', '🌀', '#85c1e9,#f8c471', 'peinture'],
  ['Peinture naïve', 'naive folk art painting, flat perspective, bright cheerful colors, simple charming figures, many small details', 'naive', '🏡', '#f4d03f,#52be80', 'peinture'],
  ['Peinture sur soie chinoise', 'traditional Chinese painting on silk, delicate fine ink lines, soft mineral colors, misty mountains, generous empty space', 'soie', '🎋', '#d5dbdb,#7dcea0', 'peinture'],
  ['Fresque murale antique', 'ancient wall fresco, faded pigments on cracked plaster, earthy ochre and terracotta tones, flat stylized figures', 'fresque', '🏺', '#c39b77,#e8d8c3', 'peinture'],
  ['Peinture sur velours noir', 'kitsch painting on black velvet, glowing saturated colors on a deep black background, soft airbrushed glow', 'velours', '🌌', '#000000,#e056fd', 'peinture'],
  ['Fusain et craie sur papier gris', 'charcoal and white chalk drawing on mid-grey toned paper, smudged soft shadows, bright chalk highlights, monochrome', 'fusain', '✏️', '#5d6d7e,#d5d8dc', 'dessin'],
  ['Encre de Chine et lavis', 'black Indian ink line drawing with grey ink washes, brush strokes of varying width, soft diluted ink gradients on white paper', 'lavis', '🖋️', '#17202a,#d6dbdf', 'dessin'],
  ['Crayons de couleur, dessin d’enfant', 'child’s colored pencil drawing, naive wobbly shapes, uneven scribbled coloring, visible paper texture, joyful and simple', 'crayons', '🖍️', '#f5b7b1,#aed6f1', 'dessin'],
  ['Croquis au stylo bille', 'detailed blue ballpoint pen drawing on white paper, fine crosshatching, realistic shading, only blue ink', 'bille', '🖊️', '#1f3a93,#ecf0f1', 'dessin'],
  ['Griffonnage de cahier d’école', 'doodle in the margin of a lined school notebook, playful simple blue ballpoint scribbles, ruled lines visible', 'cahier', '📓', '#2e86c1,#fdfefe', 'dessin'],
  ['Plume et encre sépia', 'pen and sepia ink drawing, fine nib lines, old explorer sketchbook paper, light sepia washes', 'sepiaplume', '🪶', '#784212,#f6ddcc', 'dessin'],
  ['Pastel gras', 'oil pastel drawing, thick waxy strokes, vivid blended colors, rough textured paper', 'pastel', '🖌️', '#e67e22,#8e44ad', 'dessin'],
  ['Craie sur trottoir', 'colorful chalk drawing on grey asphalt pavement, dusty chalk texture, sidewalk art', 'trottoir', '🧱', '#566573,#f9e79f', 'dessin'],
  ['Dessin technique en coupe', 'technical cutaway illustration, cross-section revealing the inside, clean precise lines, arrows without text, muted colors', 'coupe', '⚙️', '#566573,#f0b27a', 'dessin'],
  ['Esquisse d’architecte', 'architect’s concept sketch, loose fine-liner lines, light grey and colored marker shading, perspective guidelines', 'archi', '📏', '#abb2b9,#f8f9f9', 'dessin'],
  ['Linogravure / gravure sur bois', 'linocut print, bold carved black lines, high contrast, rough gouge marks, one or two ink colors on cream paper', 'lino', '🪵', '#1c2833,#f5cba7', 'dessin'],
  ['Comics américain des années 90', '1990s American superhero comic book art, heavy black inks, dramatic shadows, dynamic angles, bold saturated digital coloring, crosshatching', 'comics90', '🦸', '#1a5276,#e74c3c', 'bd'],
  ['Comics des années 50', '1950s vintage comic book, four-color printing, visible halftone dots on yellowed newsprint, slightly off-register colors', 'comics50', '📰', '#f7dc6f,#c0392b', 'bd'],
  ['BD jeunesse humoristique', 'Franco-Belgian humorous comic for kids, big-nosed cartoony characters, round dynamic shapes, bright flat colors, clean outlines', 'bdhumour', '😄', '#f39c12,#3498db', 'bd'],
  ['Roman graphique noir et blanc', 'black and white graphic novel art, heavy brush ink, stark contrast, moody cinematic framing, no text', 'romangraph', '📕', '#000000,#f2f3f4', 'bd'],
  ['Manga shojo', 'shojo manga, sparkling big eyes, flowers and soft glows, delicate thin lines, light pastel tones', 'shojo', '💮', '#f5b7b1,#d7bde2', 'bd'],
  ['Webtoon couleur', 'modern webtoon digital comic, clean lines, soft gradient coloring, glossy polished look', 'webtoon', '📱', '#a569bd,#5dade2', 'bd'],
  ['Chibi', 'chibi style, super-deformed characters with big heads and tiny bodies, playful poses, bright clean colors, cute and funny', 'chibi', '🍡', '#fadbd8,#a3e4d7', 'bd'],
  ['Dessin animé années 30 (noir et blanc)', '1930s black and white rubber-hose cartoon, bendy noodle limbs, pie-cut eyes, film scratches and flicker', 'rubber', '🎞️', '#1c1c1c,#bfc9ca', 'anim'],
  ['Animation limitée années 60', '1960s limited-animation TV cartoon, flat stylized backgrounds, thin lines, retro mid-century colors and shapes', 'anim60', '📺', '#e59866,#48c9b0', 'anim'],
  ['Dessin animé du samedi matin', '1980s Saturday morning TV cartoon, bold outlines, flat bright colors, simple painted backgrounds, action poses', 'samedi', '🥣', '#f4d03f,#e74c3c', 'anim'],
  ['Marionnettes en papier découpé', 'cut-out paper puppet animation, flat colored construction-paper pieces with visible joints and fasteners, simple shapes, handmade stop-motion feel', 'marionnettes', '✂️', '#82e0aa,#f5b041', 'anim'],
  ['Anime de science-fiction années 80', '1980s science-fiction anime cel, hand-painted cels, detailed machinery, glossy highlights, film grain, retro VHS colors', 'anime80', '🤖', '#2e4053,#ec7063', 'anim'],
  ['Jeu vidéo 8 bits', '8-bit home console game screen, very limited palette of about four flat colours per object, large chunky square pixels, tiny simple sprites, black background, side view with a flat ground line', 'bits8', '🕹️', '#212f3d,#58d68d', 'jv2d', '8-bit home console game screen seen from above, very limited flat palette, large chunky square pixels, repeating tile patterns for ground, water and walls, tiny simple sprites'],
  ['Façon Zelda 2D (vue de dessus)', 'top-down 2D action-adventure game screen, bright 16-bit pixel art, tile-based countryside seen from above: square bushes, round-topped trees, cliffs with stairs, a small lake, stone ruins, chunky dark outlines, cheerful green and sand palette', 'zelda2d', '🗡️', '#58d68d,#f4d03f', 'jv2d', 'top-down 2D action-adventure game screen, 16-bit pixel art, one stone dungeon room seen from above: tiled floor, thick walls with a doorway on each side, pots, torches and a treasure chest, chunky dark outlines, cool blue-grey palette with warm torch light'],
  ['Façon Sonic (années 90)', '16-bit side-scrolling speed platform game screen: checkered brown-and-orange earth topped with bright green grass, huge loops and corkscrew ramps, palm trees and sunflowers, blue sea and waterfalls in the background, saturated blue sky, motion streaks', 'sonic', '💨', '#2e86c1,#58d68d', 'jv2d', '16-bit side-scrolling speed platform game screen in an industrial night zone: neon-lit city skyline, metal girders, tubes and bumpers, checkered floor panels, steep ramps and loops, saturated blues, purples and yellows, motion streaks'],
  ['Façon Stardew Valley (pixel champêtre)', 'cosy farming game screen in soft pixel art, three-quarter top-down view of a small farm: tilled soil squares with crops, wooden fences, a little barn, fruit trees, a pond, warm soft palette, tiny detailed pixel tiles', 'stardew', '🌾', '#7dcea0,#f8c471', 'jv2d', 'cosy village game screen in soft pixel art, three-quarter top-down view of a small town square in autumn: cobbled paths, little shops with wooden signs, lamp posts, orange trees, warm evening light, tiny detailed pixel tiles'],
  ['Façon Cuphead (cartoon années 30 en couleur)', '1930s hand-drawn rubber-hose cartoon in colour, run-and-gun game screen seen from the side, bouncy pie-eyed objects with white gloves, thick ink outlines, watercolour painted background, vintage film grain and scratches, muted retro colours', 'cuphead', '☕', '#d35400,#f9e79f', 'jv2d', '1930s hand-drawn rubber-hose cartoon in colour, big boss encounter seen from the side: one huge grinning living object fills half the frame, thick ink outlines, watercolour painted background, vintage film grain, muted retro colours'],
  ['Façon Hollow Knight (gravure sombre 2D)', 'dark hand-drawn 2D exploration game screen seen from the side, vast underground cavern in layered depth, inky black silhouettes in the foreground, small pale horned figure shapes, muted blue-grey palette, soft glowing lamps and drifting particles, melancholic mood', 'hollow', '🦋', '#1b2631,#85c1e9', 'jv2d', 'dark hand-drawn 2D exploration game screen seen from the side, overgrown underground garden: tangled vines and giant leaves in black silhouette, pale glowing mist, muted green-teal palette, soft bloom, delicate thin ink lines, quiet melancholic mood'],
  ['Façon GTA (illustration de couverture)', 'open-world crime game cover art: bold painted digital illustration with thick black outlines, sunny saturated colours, stylised realistic figures in confident poses, palm trees, sports cars and a city skyline at sunset', 'gtacouv', '🌴', '#f39c12,#8e44ad', 'jv2d', 'open-world crime game cover art laid out as a collage of tilted comic-style panels, each panel a different scene: a car, a helicopter, a street corner, a portrait; thick black outlines, sunny saturated colours, high contrast'],
  ['Façon Zelda 3D cel-shading', 'toon-shaded 3D adventure game, cel-shading with bold flat shadows, endless bright blue sea with stylised curly white waves and puffs of cartoon smoke, small islands, cartoon proportions, simple expressive shapes, saturated sky', 'zeldacel', '⛵', '#3498db,#f7dc6f', 'jv3d', 'toon-shaded 3D adventure game, cel-shading with bold flat shadows, a colourful seaside village on a small island: crooked houses, wooden bridges, a lighthouse, curly stylised clouds and wind swirls, saturated cheerful colours'],
  ['Façon Zelda 3D réaliste sombre', 'dark realistic 3D fantasy adventure game, perpetual twilight: desaturated sepia and teal tones, soft bloom, drifting black square particles in the air, ancient stone bridge and castle in the mist, moody low light', 'zeldasombre', '🌒', '#4d5656,#a9cce3', 'jv3d', 'dark realistic 3D fantasy adventure game, gloomy forest temple interior: mossy carved stone, twisted roots, shafts of pale light, desaturated green-brown palette, soft bloom, heavy shadows, solemn mood'],
  ['Façon Zelda monde ouvert aquarellé', 'open-world 3D adventure game with soft painterly cel shading, wide view from a cliff over grassy plains, scattered ancient ruins, a distant volcano and a floating haze, watercolour-like pastel textures, gentle morning light', 'zeldaouvert', '⛰️', '#a9dfbf,#aed6f1', 'jv3d', 'open-world 3D adventure game with soft painterly cel shading, close view in tall wind-blown grass with wild flowers, mushrooms and a small stone shrine glowing blue, pastel watercolour-like textures, gentle golden light'],
  ['Façon GTA (rendu des années 2000)', 'early 2000s 3D open-world city game graphics: blocky low-polygon cars and buildings, low-resolution textures, hazy orange sunset bloom, palm-lined boulevard seen from behind a car, slightly washed-out colours', 'gta2000', '🚗', '#e67e22,#5d6d7e', 'jv3d', 'early 2000s 3D open-world city game graphics: blocky low-polygon models, low-resolution textures, grey overcast downtown street with fire escapes and yellow cabs, short draw distance fading into fog'],
  ['Façon Fallout (rétro-futurisme post-apo)', '1950s retro-futuristic post-apocalyptic wasteland seen in first person: rusty ruins, bulbous atomic-age cars and robots, cheerful vintage advertising billboards peeling in the dust, muted greens and browns, hazy sky', 'fallout', '☢️', '#6e7c3a,#d4ac0d', 'jv3d', '1950s retro-futuristic underground shelter interior: riveted steel walls, a giant gear-shaped door, vacuum-tube computers with green monochrome screens, cheerful vintage safety posters, warm yellow lamps, worn metal'],
  ['Façon Borderlands (cel-shading BD)', '3D game with comic-book cel shading, thick black ink outlines around everything, hand-drawn hatching on textures, lawless desert planet with scrap-metal shacks, junk vehicles and oversized gadgets, gritty orange and teal palette', 'borderlands', '🔫', '#ca6f1e,#1c1c1c', 'jv3d', '3D game with comic-book cel shading, thick black ink outlines around everything, hand-drawn hatching on textures, close-up of an absurd oversized contraption covered in stickers, warning stripes and bolts, gritty saturated palette'],
  ['Façon Mario 3D (colorée et ronde)', 'colourful 3D platform game world seen from slightly above: small round floating planetoids and grassy islands, checkered hills, giant mushrooms and flowers with simple faces, smooth rounded shapes, bright primary colours, cheerful sunny light', 'mario', '🍄', '#e74c3c,#3498db', 'jv3d', 'colourful 3D platform game level seen from above like a playground: wide green lawns, brick paths, wooden bridges, a castle with red-roofed towers, coloured blocks floating in the air, smooth rounded shapes, bright primary colours'],
  // Point 748 : la version 2D manquait (seul « Façon Mario 3D » existait, avec un rendu de jouet en plastique).
  ['Façon Mario 2D (plateformes vues de côté)', '2D side-scrolling platform game screen, flat side view: floating brick and question-mark-like blocks, green pipes rising from the ground, rounded green hills, fluffy white clouds with simple shapes, a flagpole and a small castle, bright sky blue, chunky clean pixel art in primary colours', 'mario2d', '🧱', '#5dade2,#e74c3c', 'jv2d', '2D side-scrolling platform game screen in hand-painted cartoon style, flat side view: grassy platforms at several heights, wooden bridges, green pipes, climbing vines, an underground cave section with glowing crystals, layered parallax hills, bright cheerful colours, thick clean outlines'],
  ['Façon Skyrim (fantasy réaliste froide)', 'realistic cold Nordic fantasy role-playing game, first-person view of a snowy mountain trail: misty pine forests, ancient carved stone ruins, a wooden longhouse town below, aurora in a pale sky, cold blue-grey light', 'skyrim', '🏔️', '#5d6d7e,#d6eaf8', 'jv3d', 'realistic cold Nordic fantasy role-playing game, inside a timber great hall: long fire pit, carved wooden pillars, fur and iron, shields on the walls, warm firelight against cold blue shadows, drifting smoke'],
  ['Façon Fortnite (3D cartoon)', 'vibrant stylised 3D cartoon game seen from behind and above: a colourful island with exaggerated chunky buildings, wooden ramps and walls built in mid-air, a flying bus-like balloon in the sky, saturated colours, painterly textures, sunny', 'fortnite', '🪂', '#8e44ad,#f4d03f', 'jv3d', 'vibrant stylised 3D cartoon game, close view of chunky exaggerated props: an oversized glowing chest, a llama-shaped paper party figure, patched-up wooden walls, saturated colours, painterly textures, purple storm clouds closing in'],
  ['Façon Overwatch (3D stylisé héroïque)', 'stylised heroic 3D team game art, clean painterly textures, bright optimistic near-future city street with rounded hover vehicles and a payload cart, dynamic low-angle view, polished rim lighting, warm saturated colours', 'overwatch', '🛡️', '#f39c12,#2e86c1', 'jv3d', 'stylised heroic 3D team game art, clean painterly textures, a high-tech mountain observatory or space-launch base at golden hour, rounded friendly robots, banners, polished rim lighting, optimistic saturated colours'],
  ['Façon Portal (laboratoire blanc)', 'sterile white science test chamber seen in first person: large square white wall panels and dark metal panels, a glowing oval opening in one wall showing another part of the room, a single red light beam, a round door, cool even lighting, subtle orange and blue glows', 'portal', '🔵', '#f2f3f4,#f39c12', 'jv3d', 'the hidden back side of a science test facility: white panels pulled apart to reveal rusty catwalks, pipes and vast dark machinery behind them, one glowing white room far below, a few orange and blue lights, cold industrial atmosphere'],
  ['Rendu 3D de jeu mobile', 'casual mobile game 3D render, chunky glossy shapes, bright candy colors, soft lighting, cute stylized props', 'mobile', '📲', '#ff7eb9,#7afcff', '3d'],
  ['3D brute des années 90', 'late 1990s early 3D video game graphics, low-resolution blurry textures, jagged low-polygon models, distance fog', 'ps1', '💾', '#626567,#a3e4d7', '3d'],
  ['Isométrique de jeu de gestion', 'isometric city-builder game view, small detailed buildings and tiles, clean bright colors, 45-degree diorama look', 'iso', '🏙️', '#48c9b0,#f5cba7', '3d'],
  ['Rendu en argile blanche', 'white clay render, every object in matte unpainted white clay, soft ambient occlusion, monochrome sculpture look', 'argile', '⚪', '#d5d8dc,#ffffff', '3d'],
  ['Hologramme', 'glowing blue hologram projection, translucent wireframe and scan lines, flickering light, dark background', 'holo', '🔹', '#0b1d3a,#00e5ff', '3d'],
  ['Art déco', 'art deco illustration, elegant symmetrical composition, gold and black with jewel tones, streamlined geometric shapes, sunburst motifs, luxurious 1920s poster feel', 'artdeco', '🏛️', '#1c1c1c,#d4af37', 'affiche'],
  ['Art nouveau', 'art nouveau illustration, flowing organic curves, ornamental floral frame, soft muted colors, decorative outlines, 1900s poster elegance', 'artnouveau', '🌿', '#a9cce3,#d4ac0d', 'affiche'],
  ['Pop art', 'pop art, bold flat primary colors, thick black outlines, large halftone dots, screen-print look, punchy graphic contrast', 'popart', '💬', '#f4d03f,#e74c3c', 'affiche'],
  ['Affiche suisse / Bauhaus', 'modernist geometric poster style, simple circles, squares and triangles, strict grid, flat primary colors on off-white, minimalist abstract composition', 'bauhaus', '🔴', '#e74c3c,#f4f6f6', 'affiche'],
  ['Risographie', 'risograph print, two or three overlapping spot inks (fluorescent pink, blue, yellow), grainy texture, slight misregistration, zine look', 'riso', '🖨️', '#ff6b9d,#4d9de0', 'affiche'],
  ['Vecteur plat minimaliste', 'minimalist flat vector illustration, simple geometric shapes, no outlines, flat colors without gradients, clean negative space', 'vecteur', '🟦', '#5dade2,#f8c471', 'affiche'],
  ['Infographie plate', 'flat infographic style, simple pictograms, diagram-like layout with arrows, limited corporate palette, no text', 'infographie', '📊', '#2e86c1,#58d68d', 'affiche'],
  ['Street art / pochoir', 'street art stencil graffiti on a concrete wall, spray paint drips, bold stencil layers, urban texture', 'pochoir', '🧯', '#566573,#ff5733', 'affiche'],
  ['Enseigne néon', 'the whole scene drawn as glowing neon tube signs on a dark brick wall, bright colored light lines, glow halos, night', 'neon', '💡', '#1c1c1c,#ff00d4', 'affiche'],
  ['Affiche de cinéma années 80', '1980s painted movie poster, airbrushed, chrome highlights, dramatic montage composition, glowing sunset colors, no text', 'affiche80', '🎥', '#6c3483,#f5b041', 'affiche'],
  ['Couverture de roman pulp', '1940s pulp magazine cover painting, lurid saturated colors, dramatic action, rough printed texture, no text', 'pulp', '📚', '#b03a2e,#f4d03f', 'affiche'],
  ['Affiche de voyage vintage', 'vintage 1930s travel poster, flat gouache colors, panoramic sunny view, simplified shapes, lithograph texture, no text', 'voyage', '🧳', '#48c9b0,#f5cba7', 'affiche'],
  ['Timbre-poste', 'vintage postage stamp, fine engraved lines, perforated edges, limited ink colors, small framed scene, no readable text', 'timbre', '✉️', '#a93226,#fdebd0', 'affiche'],
  ['Carte à jouer ancienne', 'antique playing card illustration, flat colors, ornate symmetrical frame, woodcut lines, aged paper, no letters or numbers', 'cartejeu', '🃏', '#922b21,#f6ddcc', 'affiche'],
  ['Étiquette de caisse ancienne', 'vintage fruit crate label, bold lithograph colors, decorative border, cheerful stylized scene, no readable text', 'caisse', '🍊', '#e67e22,#1f618d', 'affiche'],
  ['Collage de papier découpé', 'mixed-media collage of torn magazine photos and colored paper scraps, visible cut edges, glue texture, layered handmade composition', 'collage', '📎', '#f1948a,#85c1e9', 'matiere'],
  ['Maquette en carton plié', 'diorama built from folded cardboard and paper, visible corrugated edges, craft glue, handmade miniature set, soft studio light', 'carton', '📦', '#a0522d,#f5deb3', 'matiere'],
  ['Origami', 'origami paper sculpture, folded paper with crisp creases, soft shadows, pastel papers', 'origami', '🦢', '#f9e79f,#aed6f1', 'matiere'],
  ['Ombres chinoises', 'shadow puppet theater, black cut-paper silhouettes against a glowing warm backlit screen', 'ombres', '🎭', '#000000,#f39c12', 'matiere'],
  ['Tapisserie médiévale', 'medieval embroidered tapestry, woven wool texture, flat stylized figures, limited earthy palette, decorative border', 'tapisserie', '🧵', '#7b241c,#d4ac0d', 'matiere'],
  ['Broderie point de croix', 'cross-stitch embroidery on aida fabric, visible X-shaped stitches forming pixel-like shapes, colored threads', 'pointcroix', '🪡', '#fdfefe,#e74c3c', 'matiere'],
  ['Patchwork', 'patchwork quilt, stitched fabric patches with different prints, visible seams, cozy textile', 'patchwork', '🧶', '#e59866,#76d7c4', 'matiere'],
  ['Laine feutrée', 'needle felted wool, fuzzy soft fibers, cute rounded shapes, handmade craft', 'feutre', '🐑', '#f5cba7,#a9cce3', 'matiere'],
  ['Vitrail', 'stained glass window, bright translucent colored glass pieces, thick dark lead lines, light shining through', 'vitrail', '🪟', '#1f618d,#f4d03f', 'matiere'],
  ['Mosaïque de verre', 'modern glass mosaic, shiny colored glass pieces, bright reflections, grout lines', 'verremosaique', '💠', '#17a589,#5b2c6f', 'matiere'],
  ['Mosaïque romaine', 'ancient Roman floor mosaic, small stone tesserae, earthy colors, slightly irregular tiles, worn surface', 'mosaique', '🏛️', '#a04000,#f6ddcc', 'matiere'],
  ['Céramique peinte', 'hand-painted glazed ceramic tiles, cobalt blue and colored glaze on white, glossy surface', 'ceramique', '🍶', '#1f3a93,#fdfefe', 'matiere'],
  ['Bas-relief en pierre', 'carved stone bas-relief, sculpted shallow relief, weathered grey stone, side lighting', 'basrelief', '🗿', '#7f8c8d,#d5d8dc', 'matiere'],
  ['Dessin dans le sable', 'drawing traced in fine sand, grooves and ridges in the sand, soft shadows, warm beige monochrome', 'sable', '🏖️', '#d4ac6e,#f9e79f', 'matiere'],
  ['Peinture rupestre', 'prehistoric cave painting, ochre and charcoal on a rough rock wall, simple stylized figures', 'rupestre', '🦬', '#935116,#e5c49b', 'epoque'],
  ['Égypte ancienne', 'ancient Egyptian wall painting, figures in profile, flat colors, decorative bands of symbols without real text', 'egypte', '𓂀', '#d4ac0d,#1a5276', 'epoque'],
  ['Vase grec à figures noires', 'ancient Greek black-figure vase painting, black silhouettes on terracotta orange, fine incised details, decorative bands', 'grec', '⚱️', '#d35400,#1c1c1c', 'epoque'],
  ['Enluminure médiévale', 'medieval illuminated manuscript page, gold leaf, flat bright pigments, ornate margins, stylized perspective, parchment texture, no readable text', 'enluminure', '📜', '#d4af37,#7b241c', 'epoque'],
  ['Steampunk', 'steampunk, brass gears, copper pipes and steam, Victorian machinery, warm sepia tones', 'steampunk', '⚙️', '#7e5109,#d4ac0d', 'epoque'],
  ['Atompunk (futur optimiste années 50)', 'optimistic atomic-age retro-futurism, chrome curves, tail fins, pastel colors, bright clean future', 'atompunk', '⚛️', '#76d7c4,#f1948a', 'epoque'],
  ['Post-apocalyptique usé', 'gritty post-apocalyptic scene, ruined rusty structures, dust and debris, desaturated palette, realistic', 'postapo', '🏚️', '#6e6259,#b9a48a', 'epoque'],
  ['Film noir', 'film noir black and white cinematography, hard dramatic shadows, venetian blind light, high contrast, smoky mysterious mood', 'noir', '🕵️', '#000000,#bdc3c7', 'photo'],
  ['Photo ancienne sépia', 'antique 19th century sepia photograph, soft focus, faded brown tones, scratches and vignetting, glass plate look', 'sepia', '🟫', '#6e4b2a,#e5d3b3', 'photo'],
  ['Polaroïd / argentique granuleux', 'instant film or grainy analog photo, faded warm colors, light leaks, soft focus, visible film grain', 'polaroid', '📸', '#f5cba7,#85c1e9', 'photo'],
  ['Reportage noir et blanc', 'black and white photojournalism, grainy 35mm film, candid documentary moment, natural light', 'reportage', '🎞️', '#2c3e50,#ecf0f1', 'photo'],
  ['Double exposition', 'double exposure photograph, two images blended together, silhouette filled with a landscape, dreamy', 'doubleexpo', '👥', '#34495e,#f0b27a', 'photo'],
  ['Photo macro', 'macro photography, extreme close-up, very shallow depth of field, crisp tiny details, creamy blurred background', 'macro', '🔍', '#27ae60,#f9e79f', 'photo'],
  ['Photo infrarouge', 'infrared photography, glowing white foliage, dark sky, false surreal colors', 'infrarouge', '🌳', '#fdfefe,#c39bd3', 'photo'],
  ['Vue satellite', 'satellite view from orbit looking straight down, realistic terrain, map-like', 'satellite', '🛰️', '#1b4f72,#a9dfbf', 'photo'],
  ['Cliché de télescope', 'astronomical telescope image, deep space colors, stars and nebula glow, scientific imaging', 'telescope', '🔭', '#0b0b2b,#bb8fce', 'photo'],
  ['Jouets en plastique, effet miniature', 'glossy plastic toy miniature set photographed with tilt-shift, shallow depth of field, bright toy colors, tiny world look', 'miniature', '🧸', '#f1c40f,#3498db', 'jouet'],
  ['Briques de jeu de construction', 'built entirely from plastic interlocking toy bricks with visible studs, bright primary colors, toy photography', 'briques', '🧱', '#e74c3c,#f4d03f', 'jouet'],
  ['Figurines articulées', 'articulated action figures photographed in a diorama, visible plastic joints, toy photography', 'figurines', '🦾', '#566573,#e59866', 'jouet'],
  ['Peluches', 'soft plush toys, fuzzy fabric, stitched seams, cute stuffed characters and objects', 'peluches', '🐻', '#f5cba7,#d7bde2', 'jouet'],
  ['Jouets en bois', 'wooden toys, smooth painted wood, simple rounded shapes, visible wood grain', 'bois', '🪀', '#ba8b5f,#f9e79f', 'jouet'],
  ['Jeu de société illustré', 'board game box cover illustration, warm painted style, inviting composition, rich details, no text', 'jeusociete', '🎲', '#6c3483,#f4d03f', 'jouet'],
  // Points 199 et 200 (habillage 16) : deux styles de concept art science-fiction demandés par Julien (noms donnés par lui),
  // famille « Science-fiction / tech » ; vignettes = ses deux images d'exemple (custom_assets/styles/).
  ['Stylized Sci-Fi Concept Art', 'stylized science-fiction concept art, digital painting with bold defined outlines, visible painterly brush textures, saturated vivid colors, clean graphic shapes', 'scifistylise', '🛸', '#2b59c3,#ff8c42', 'scifi'],
  ['Cinematic Sci-Fi Concept Art', 'cinematic science-fiction concept art, semi-realistic rendering, dramatic cinematic lighting with light beams, finely detailed textures, deep atmospheric perspective and haze', 'scificinema', '🎬', '#1d3557,#f4a261', 'scifi'],
  // Habillage 16 (message de Julien du 21 décembre, ajouté au même lot) : cel-shading SF, lisible en petit format.
  ['Stylized Sci-Fi Cel-Shading', 'stylized science-fiction cel-shaded illustration, semi-realistic video game concept art, sharp angular geometric shapes, large flat areas of saturated color, hard-edged shadows, simplified textures, few secondary details, strong contrasted cinematic lighting, keeps a 3D sense of depth, clean graphic composition close to modern sci-fi comics, very readable at small size', 'scificel', '🔷', '#3a2e7a,#f2a33a', 'scifi'],
  // Point 202 (habillage 17) : affiche publicitaire rétrofuturiste (description et mots-clés donnés par Julien), sans texte, marges généreuses.
  ['Rétrofuturisme publicitaire – Atompunk', 'retro-futuristic advertising art, atompunk aesthetic, 1940s to 1960s vintage american advertising and propaganda poster transposed to science fiction, mid-century illustration, bold flat colors, warm vintage palette, characters with exaggeratedly optimistic expressions, composition idealizing scientific progress, slightly grainy aged lithographic texture, aged inks and print imperfections, deliberately naive optimism with a hint of satire, generous margins, no text, no title, no slogan', 'atompunkpub', '🚀', '#e07a3f,#2f6f73', 'scifi']
];
// Avant le point 143, les images gardaient le NUMÉRO de leur style dans cette ancienne liste (figée : ne pas modifier).
var STYLES_V1 = [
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
// Style d'une image : identifiant (nouveau) ou numéro (ancienne liste). Rend [nom, consigne, id].
// Flux de création de séries (E2) : un style inventé par l'IA est un objet { nom, consigne }, sans identifiant.
function styleOf(v) {
  if (v && typeof v === 'object') return [String(v.nom || 'Style libre'), String(v.consigne || ''), 'libre'];
  if (typeof v === 'number') { var o = STYLES_V1[v]; return o ? [o[0], o[1], 'v1-' + v] : STYLES[0]; }
  for (var i = 0; i < STYLES.length; i++) if (STYLES[i][2] === v) return STYLES[i];
  return STYLES[0];
}
function styleName(v) { return styleOf(v)[0]; }
// Points 745 et 748 : la version de consigne apprise par les pouces (js/pouces.js), aussi pour un style choisi à la main.
function styleText(v) { var s = styleOf(v); return window.TMPouces && s[2] ? TMPouces.consigneStyle(s, TMPouces.versionStyle(s[2])) : s[1]; }
// Point 538 : nom du style d'une image, '' s'il n'est pas connu (image importée, style jamais nommé).
function nomDuStyle(it) { return it.nomStyle || (it.styles && it.styles.length > 1 ? it.styles.map(styleName).join(' + ') : it.style != null ? styleName(it.style) : ''); }
// Plusieurs styles cochés pour UNE image : la consigne les mélange.
function stylesText(list) {
  list = (list || []).filter(function (x) { return x != null; });
  if (!list.length) return STYLES[0][1];
  if (list.length === 1) return styleText(list[0]);
  return 'a blend of these art styles: ' + list.map(styleText).join('; AND ');
}
// Point 143 : vignettes d'exemple. Points 252 et 260 (16 décembre) : NOUVELLE scène, identique pour tous les styles,
// colorée (rouge, bleu, jaune) : paysage (océan, ciel, nuages, forêt), bâtiment (dôme), personnage, objet.
// Ordre de priorité d'une vignette (depuis les points 268 et suivants) : le fichier rangé dans le site
// (custom_assets/styles/<id>.jpg, liste VIGNETTES_SITE), puis celle créée dans ce navigateur (IndexedDB), puis l'ancienne vignette
// gardée dans le navigateur (ancienne scène), puis une vignette de secours (emoji sur dégradé).
// Les boutons provisoires de l'Atelier (créer / régénérer / télécharger les vignettes) sont retirés depuis l'intégration des
// 133 fichiers ; les fonctions ci-dessous (creerVignettes, vignettesZip) restent pour un futur style à illustrer.
// Points 265 à 267 (16 décembre) : la scène unique est remplacée par une scène PAR STYLE (js/vignettes-scenes.js),
// palette subtile et équilibrée. Le prompt envoyé ne contient jamais le nom affiché du style (« Façon Zelda… »).
// generique = scène de secours, envoyée une seule fois si OpenAI refuse la première (point 266).
function vignettePrompt(st, generique) {
  var V = window.TM_VIGNETTES || { SCENES: {}, GENERIQUE_STYLE: {}, GENERIQUE: 'A simple original landscape', REGLES: '' };
  var sc = generique ? (V.GENERIQUE_STYLE[st[2]] || V.GENERIQUE) : (V.SCENES[st[2]] || V.GENERIQUE);
  return sc + '. Rendered in the style of: ' + st[1] + '. ' + V.REGLES;
}
function vignetteVersion() { return (window.TM_VIGNETTES && TM_VIGNETTES.VERSION) || 1; }
var LS_VIGN = 'tm_styles_vignettes';   // anciennes vignettes (ancienne scène, 192 px) : encore affichées en secours
function vignettesPerso() { return jget(LS_VIGN, {}); }
// Vignettes rangées dans le site (custom_assets/styles/<id>.jpg) : ajouter ici l'identifiant quand le fichier existe.
// Points 268 et suivants (16 décembre) : les 133 vignettes créées par Julien (VIGNETTES_STYLES.zip) sont rangées dans le site ;
// elles passent avant celles gardées dans le navigateur. Un futur style sans fichier garde son emoji de secours.
var VIGNETTES_SITE = [
  'charte', 'magic', 'simpsons', 'ghibli', 'pixar', 'tintin', 'shonen', 'kawaii', 'spaceopera', 'cyberpunk', 'bdsf70', 'retro50', 'pixel', 'voxel',
  'pate', 'estampe', 'aquarelle', 'concept', 'gravure', 'blueprint', 'synthwave', 'lowpoly', 'huile', 'impression', 'pointillisme', 'fauvisme',
  'expression', 'cubisme', 'baroque', 'renaissance', 'preraph', 'surreal', 'naive', 'soie', 'fresque', 'velours', 'fusain', 'lavis', 'crayons',
  'bille', 'cahier', 'sepiaplume', 'pastel', 'trottoir', 'coupe', 'archi', 'lino', 'comics90', 'comics50', 'bdhumour', 'romangraph', 'shojo',
  'webtoon', 'chibi', 'rubber', 'anim60', 'samedi', 'marionnettes', 'anime80', 'bits8', 'zelda2d', 'sonic', 'stardew', 'cuphead', 'hollow',
  'gtacouv', 'zeldacel', 'zeldasombre', 'zeldaouvert', 'gta2000', 'fallout', 'borderlands', 'mario', 'mario2d', 'skyrim', 'fortnite', 'overwatch', 'portal',
  'mobile', 'ps1', 'iso', 'argile', 'holo', 'artdeco', 'artnouveau', 'popart', 'bauhaus', 'riso', 'vecteur', 'infographie', 'pochoir', 'neon',
  'affiche80', 'pulp', 'voyage', 'timbre', 'cartejeu', 'caisse', 'collage', 'carton', 'origami', 'ombres', 'tapisserie', 'pointcroix', 'patchwork',
  'feutre', 'vitrail', 'verremosaique', 'mosaique', 'ceramique', 'basrelief', 'sable', 'rupestre', 'egypte', 'grec', 'enluminure', 'steampunk',
  'atompunk', 'postapo', 'noir', 'sepia', 'polaroid', 'reportage', 'doubleexpo', 'macro', 'infrarouge', 'satellite', 'telescope', 'miniature',
  'briques', 'figurines', 'peluches', 'bois', 'jeusociete',
  'scifistylise', 'scificinema', 'scificel',   // points 199 et 200 (habillage 16)
  'atompunkpub'   // point 202 (habillage 17)
];
// Familles de styles (points 261 à 263) : ordre de la grille continue, petit titre de séparation discret.
// Points 199 et 200 (habillage 16) : famille « Science-fiction / tech » (concept art SF), juste après Peinture.
var FAMILLES = [['photo', 'Photo'], ['peinture', 'Peinture'], ['scifi', 'Science-fiction / tech'], ['dessin', 'Dessin et gravure'], ['bd', 'BD et manga'], ['anim', 'Dessin animé et animation'],
  ['jv2d', 'Jeux vidéo 2D'], ['jv3d', 'Jeux vidéo 3D'], ['3d', '3D et numérique'], ['affiche', 'Affiche et graphisme'], ['matiere', 'Matières et artisanat'],
  ['epoque', 'Époques et ambiances'], ['jouet', 'Jouets et miniatures']];
function stylesParFamille() {
  return FAMILLES.map(function (f) { return { id: f[0], nom: f[1], styles: STYLES.filter(function (st) { return (st[5] || 'peinture') === f[0]; }) }; })
    .filter(function (g) { return g.styles.length; });
}
// Nouvelles vignettes (scène du point 252) : IndexedDB « tm_vignettes » (le stockage classique est trop petit pour ~140 images).
var VG2 = {}, VG2V = {}, VG2_PRET = false;   // VG2V = version de scène de chaque vignette (point 265)
function vgDb() {
  return new Promise(function (ok, ko) {
    if (!window.indexedDB) { ko(new Error('IndexedDB indisponible')); return; }
    var r = indexedDB.open('tm_vignettes', 1);
    r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains('vg')) r.result.createObjectStore('vg', { keyPath: 'id' }); };
    r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ko(r.error); };
  });
}
function vignettesCharger() {
  if (VG2_PRET) return Promise.resolve(VG2);
  return vgDb().then(function (db) {
    return new Promise(function (ok) {
      var q = db.transaction('vg').objectStore('vg').openCursor();
      q.onsuccess = function (e) { var c = e.target.result; if (c) { if (!VG2[c.value.id]) { VG2[c.value.id] = c.value.url; VG2V[c.value.id] = c.value.v || 2; } c.continue(); } else { VG2_PRET = true; ok(VG2); } };
      q.onerror = function () { VG2_PRET = true; ok(VG2); };
    });
  }).catch(function () { VG2_PRET = true; return VG2; });
}
function vignetteRanger(id, url) {
  VG2[id] = url; VG2V[id] = vignetteVersion();
  return vgDb().then(function (db) {
    return new Promise(function (ok) { var t = db.transaction('vg', 'readwrite'); t.objectStore('vg').put({ id: id, url: url, v: vignetteVersion() }); t.oncomplete = function () { ok(); }; t.onerror = function () { ok(); }; });
  }).catch(function () {});
}
function vignetteSrc(st) {
  if (VIGNETTES_SITE.indexOf(st[2]) >= 0) return 'custom_assets/styles/' + st[2] + '.jpg';
  if (VG2[st[2]]) return VG2[st[2]];
  return vignettesPerso()[st[2]] || '';
}
function vignetteHtml(st) {
  var u = vignetteSrc(st), c = String(st[4] || '#444,#888').split(',');
  if (u) return '<img class="vg-img" src="' + u + '" alt="" loading="lazy">';
  return '<span class="vg-ph" style="background:linear-gradient(135deg,' + c[0] + ',' + c[1] + ')">' + st[3] + '</span>';
}
// Manquantes = sans vignette de la scène ACTUELLE (point 265 : celles des anciennes scènes sont à refaire ; elles restent
// affichées en attendant d'être remplacées).
function vignetteAJour(st) { return (!!VG2[st[2]] && VG2V[st[2]] >= vignetteVersion()) || VIGNETTES_SITE.indexOf(st[2]) >= 0; }
function vignettesManquantes() { return STYLES.filter(function (st) { return !vignetteAJour(st); }); }
function vignettesCreees() { return STYLES.filter(function (st) { return !!VG2[st[2]] && VG2V[st[2]] >= vignetteVersion(); }); }
// Point 267 : coût des vignettes. Toujours qualité BASSE et plus petite taille (1024 × 1024, le minimum d'OpenAI ; réduite
// ensuite à 384 px), quel que soit le réglage de qualité du reste de l'Atelier. Plafond de 2 € en phase de test.
var VG_QUALITE = 'low', VG_TAILLE = '1024x1024', VG_PLAFOND_EUR = 2, USD_EUR = 0.9;   // taux approximatif
function vignettePrix() { var p = OAI_PRICE[oaiModel()]; return p ? p.low : 0.013; }
function vignetteCout(n) { var usd = vignettePrix() * n; return { usd: usd, eur: usd * USD_EUR }; }
function fmtEur(v) { var x = Number(v) || 0; return (x < 0.1 ? x.toFixed(3) : x.toFixed(2)).replace('.', ',') + ' €'; }
function fmtCoutVg(c) { return fmtEur(c.eur); }   // point 36 (habillage 3) : prix en euros seulement
// Le plafond de la clé (crédit épuisé, limite de dépense) arrête la série : inutile d'insister sur les suivantes.
function estPlafond(e) { return !!(e && !e.trop && (e.plafond || /limite ou crédit|plus de crédit|quota|billing|hard limit|insufficient/i.test(e.message || ''))); }
// Crée des vignettes avec la clé OpenAI, une par style, réduites à 384 px (JPEG) et gardées dans ce navigateur.
// liste = styles à (re)faire ; par défaut, les manquantes. onStep(fait, total, erreur, style).
// opts.budgetEur = dépense maximale (par défaut le plafond de 2 €) : la série s'arrête avant de le dépasser.
// Point 266 : si OpenAI refuse une vignette, UN seul nouvel essai avec la scène de secours (plus générique) ; si c'est encore
// refusé, l'emoji de secours reste et la vignette va dans la liste récapitulative, sans bloquer les autres.
// Renvoie le bilan : { total, faites, refusees: [{ nom, raison }], echecs: [{ nom, raison }], arret, cout: { usd, eur } }.
function creerVignettes(onStep, liste, opts) {
  var key = lsGet(LS_OAI); if (!key) return Promise.reject(new Error('Ajoute ta clé API OpenAI dans ⚙️ Paramètres → Clés API.'));
  var todo = liste || vignettesManquantes(), done = 0, images = 0, stop = '';
  var budget = (opts && opts.budgetEur) || VG_PLAFOND_EUR;
  var B = { total: todo.length, faites: 0, refusees: [], echecs: [], arret: '', cout: { usd: 0, eur: 0 } };
  var o = { quality: VG_QUALITE, strictQuality: true };
  function reduire(url) {
    return new Promise(function (ok) {
      var im = new Image(); im.onload = function () { var c = document.createElement('canvas'); c.width = 384; c.height = 384; c.getContext('2d').drawImage(im, 0, 0, 384, 384); ok(c.toDataURL('image/jpeg', 0.86)); };
      im.onerror = function () { ok(null); }; im.src = url;
    });
  }
  function dessiner(st) {
    return drawOne0(key, vignettePrompt(st), VG_TAILLE, o).then(function (u) { images++; return u; }, function (e) {
      if (!(e && e.safety)) throw e;
      return drawOne0(key, vignettePrompt(st, true), VG_TAILLE, o).then(function (u) { images++; return u; }, function (e2) {
        if (e2 && e2.safety) { var r = new Error('refusée par OpenAI, même avec une scène plus simple : description trop proche d’une œuvre protégée'); r.refus = true; throw r; }
        throw e2;
      });
    });
  }
  return vignettesCharger().then(function () {
    return todo.reduce(function (pr, st) {
      return pr.then(function () {
        if (stop) { done++; return; }
        if (vignetteCout(images + 1).eur > budget + 1e-9) { stop = 'plafond de dépense atteint (' + fmtEur(budget) + ')'; done++; return; }
        return dessiner(st).then(reduire).then(function (u) {
          return u ? vignetteRanger(st[2], u).then(function () { B.faites++; }) : null;
        }).then(function () { done++; if (onStep) onStep(done, todo.length, null, st); }, function (e) {
          done++;
          if (e && e.refus) B.refusees.push({ id: st[2], nom: st[0], raison: e.message });
          else if (e && e.stopSerie && !estPlafond(e) && !e.trop) stop = e.message;
          else if (estPlafond(e)) stop = 'plus de crédit sur ta clé OpenAI, ou plafond de dépense atteint : change de clé ou relève ta limite de dépense, puis « Ne recréer que les manquantes »' + (e.brut ? ' (message d’origine : « ' + e.brut + ' », code ' + e.code + ')' : '');
          else if (e && e.trop) stop = 'trop de demandes envoyées à OpenAI en peu de temps : attends une minute, puis « Ne recréer que les manquantes »';
          else B.echecs.push({ id: st[2], nom: st[0], raison: (e && e.message) || String(e) });
          if (onStep) onStep(done, todo.length, e, st);
        });
      });
    }, Promise.resolve());
  }).then(function () { B.arret = stop; B.cout = vignetteCout(images); return B; });
}
// « Télécharger toutes les vignettes » : un ZIP avec un fichier <id>.jpg par vignette de la nouvelle scène.
function vignettesZip() {
  return vignettesCharger().then(function () {
    var l = vignettesCreees(); if (!l.length) throw new Error('Aucune vignette avec les nouvelles scènes dans ce navigateur : crée-les d’abord.');
    if (!window.TMCartes || !TMCartes.zip) throw new Error('Export ZIP indisponible.');
    var f = l.map(function (st) {
      var b = atob(VG2[st[2]].split(',')[1] || ''), o = new Uint8Array(b.length);
      for (var i = 0; i < b.length; i++) o[i] = b.charCodeAt(i);
      return { nom: st[2] + '.jpg', octets: o };
    });
    var blob = TMCartes.zip(f), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'VIGNETTES_STYLES.zip'; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    return l.length;
  });
}
var LS_OAI = 'tm_openai_key', LS_OAI_M = 'tm_openai_model';   // l'ancien réglage de qualité (tm_openai_quality) ne sert plus (point 491)
var OAI_MODELS = { 'gpt-image-2.6-flare': 'Rapide et pas cher (brouillons)', 'gpt-image-2.6-sunburst': 'Meilleure qualité (plus cher)' };
// Prix approximatifs par image (en $), d'après la grille publique d'OpenAI (décembre 2026).
var OAI_PRICE = { 'gpt-image-2.6-flare': { low: 0.006, medium: 0.02, high: 0.06 }, 'gpt-image-2.6-sunburst': { low: 0.013, medium: 0.053, high: 0.21 } };
var IMG = { ideas: null, styles: null, items: [], busy: false, vus: { carte: null, styles: [], idees: [] } };
function oaiModel() { var m = lsGet(LS_OAI_M); return m || 'gpt-image-2.6-flare'; }
// Point 491 : une illustration est d'abord un BROUILLON (qualité basse) ; « Améliorer cette image » en fait une version finie. Les logos sont
// dessinés directement en qualité moyenne.
var QUALITE_LOGO = 'medium';
function priceOne(q) { var p = OAI_PRICE[oaiModel()]; return p ? p[q || 'low'] : null; }
var IMG_LAST_N = 4;
function imagesHtml() {
  var key = lsGet(LS_OAI), p = priceOne();
  var h = '<div class="as-sec">Illustrations</div>';
  if (!key) h += '<div class="as-warn">Clé API OpenAI manquante : <a href="#" class="as-keys">⚙️ Paramètres → Clés API</a></div>';
  else h += '<div class="as-muted">Les illustrations arrivent en brouillon, bien moins cher (réglage « Qualité » de l’Atelier d’images). « Améliorer cette image » en dessine une nouvelle, plus belle, d’après celle que tu gardes. Modèle d’image : <a href="#" class="as-keys">⚙️ Paramètres → Clés API</a></div>';
  // Session 6, point 204 : on choisit 1 ou 4 illustrations à chaque fois.
  if (IMG.busy) h += '<button class="as-btn" disabled>' + SPIN + 'Dessin en cours…</button>';
  // Point 34 (habillage 2) : même ordre que les titres et les textes d'ambiance : le gros lot à gauche, le choix unique à droite.
  else h += '<div class="as-deep-row"><button class="as-btn" id="as-img-new">' + (IMG.items.length ? '4 autres illustrations' : '4 illustrations') + coutImg(4, true) + '</button>' +
    '<button class="as-btn alt" id="as-img-one">' + (IMG.items.length ? '1 autre illustration' : '1 illustration') + coutImg(1, true) + '</button></div>';
  h += '<button class="as-btn alt" id="as-atelier" title="Grande fenêtre : assistant en étapes, retouches cumulables, historique">' + ic('tags/galactic.png') + 'Atelier d’images</button>';
  if (IMG.ideas) h += '<button class="as-btn alt" id="as-img-styles"' + (IMG.busy ? ' disabled' : '') + '>' + 'Autres styles' + coutImg(IMG_LAST_N, false) + '</button>';
  if (p != null) h += '<div class="as-muted">Environ ' + esc(fmtUsd(p)) + ' par brouillon, ' + esc(fmtUsd(priceOne('medium'))) + ' pour en améliorer un, + les idées de Claude.</div>';
  if (IMG.items.length) {
    h += '<div class="as-imgs">' + IMG.items.map(function (it, i) {
      return '<div class="as-img">' + (it.url ? '<img src="' + it.url + '" data-use="' + i + '" title="Cliquer pour la mettre sur la carte">' : '<div class="ph">' + (it.err ? esc(it.err) : '<span class="as-spin big"></span>') + '</div>') +
        (it.url && it.q === 'low' ? '<span class="tm-brouillon">Brouillon</span>' : '') + (it.url ? TMPouces.html(TMPouces.image(it.fr, styleName(it.style))) : '') + '<b>' + esc(styleName(it.style)) + '</b><br>' + esc(it.fr || '') +
        (it.url && it.q === 'low' ? '<div class="as-affiner">' + (it.finit ? '<button class="as-btn as-compact" disabled>' + SPIN + 'Version finie en cours…</button>' : (it.finErr ? '<div class="as-warn">' + esc(it.finErr) + '</div>' : '') + TMAtelier.affinerHtml('data-aff-i="' + i + '" data-aff', 'as-btn as-compact', false)) + '</div>' : '') +
        (it.url ? '<br><button class="as-btn alt as-refine as-compact" data-refine="' + i + '" title="' + REFINE_TIP + '">' + ic('resources/tool.png') + 'Peaufiner</button>' : '') + '</div>';
    }).join('') + '</div><div class="as-muted">Clic sur une image = elle remplace tout de suite l’illustration de la carte, quelle qu’elle soit, avec son sujet centré et sa luminosité réglée (Ctrl+Z pour annuler).</div>' + revoirHtml('i') + consigneHtml('i');
  }
  // Session 5, point 176 : toutes les images générées, gardées dans ce navigateur (même après fermeture de la page).
  if (GAL.list.length) h += '<details' + (GAL.open ? ' open' : '') + ' id="as-gal-box"><summary>' + ic('icones_interface/images.svg', 1) + 'Toutes mes images (' + GAL.list.length + ')</summary><div class="as-imgs">' + GAL.list.map(function (it) {
    var d = new Date(it.t);
    return '<div class="as-img as-gal"><img src="' + it.thumb + '" data-gal="' + esc(it.id) + '" title="Remettre sur la carte">' + (it.q === 'low' ? '<span class="tm-brouillon">Brouillon</span>' : '') + '<button class="del" data-gal-del="' + esc(it.id) + '" title="Supprimer cette image">✕</button>' +
      '<b>' + esc(styleName(it.style)) + '</b> · ' + esc(d.toLocaleDateString('fr-FR')) + '<br>' + esc(it.fr || '') +
      // Point 125 : les mêmes boutons que les images du moment.
      // Point 785 : sous chaque BROUILLON, « Améliorer » avec son prix (payant, clic explicite) : l'image va sur la carte et sa version finie la remplace ; le brouillon reste dans la liste.
      '<br>' + (it.q === 'low' ? (it.finit ? '<button class="as-btn as-compact" disabled>' + SPIN + 'Version finie en cours…</button>' : (it.finErr ? '<div class="as-warn">' + esc(it.finErr) + '</div>' : '') + '<button type="button" class="as-btn as-compact tm-paye" data-gal-aff="' + esc(it.id) + '" title="Met ce brouillon sur la carte, puis OpenAI en dessine la version finie : sujet net, arrière-plan simple. Le brouillon reste dans « Toutes mes images ».">Améliorer ' + TMAtelier.prixImage(1, 'medium') + '</button>') : '') +
      '<button class="as-btn alt as-refine as-compact" data-gal-ref="' + esc(it.id) + '" title="' + REFINE_TIP + '">' + ic('resources/tool.png') + 'Peaufiner</button></div>';
  }).join('') + '</div><div class="as-muted">Clic sur une image = elle revient sur la carte. Les ' + GAL_MAX + ' dernières sont gardées.</div></details>';
  return h;
}
// Point 133 : un seul outil pour peaufiner une image (plus de variantes au hasard).
var REFINE_TIP = 'Ouvrir cette image dans l’Atelier d’images : retouches précises à cocher (cadrage, lumière, couleurs, style…), phrase libre, puis un seul bouton « Générer »';
// Point 162 : petit prix estimé à côté de chaque bouton payant.
var SPIN = '<span class="as-spin"></span>';
TMCost.CALCULS.unSeul = function (genre) { return TMCost.moyenne(genre, null, 1); };
// Point 1 (habillage) : icône du jeu à la place d'un émoji dans un bouton.
// Point 26 (habillage 2) : ic(src, 1) = pictogramme dessiné pour l'interface (icones_interface/), quand aucune icône du jeu n'a de sens.
function ic(src, picto) { return '<img class="tm-ico' + (picto ? ' tm-picto' : '') + '" src="' + src + '" alt="">'; }
function cout(genre, n, u) { return window.TMCost ? ' ' + TMCost.indice(genre, n, u) : ''; }
// Prix d'une illustration (q : qualité ; d'office celle d'un brouillon) et de n illustrations avec leurs idées.
TMCost.CALCULS.image = function (q) { var p = priceOne(q); return p != null ? p : TMCost.DEFAUT.images; };
TMCost.CALCULS.illustrations = function (n, idees) { return TMCost.CALCULS.image() * n + (idees ? TMCost.moyenne('idees') : 0); };
function coutImg(n, withIdeas, q) { return ' ' + (q ? TMCost.indice('images', n, ['image', q]) : TMCost.indice('images', 1, ['illustrations', n, !!withIdeas])); }
function fmtUsd(v) { return TMCost.format(v); }   // audit C3
// Prix écrits dans des phrases ou des bulles (pas sur un bouton) : la colonne est refaite quand le niveau de modèle change (point 490).
document.addEventListener('tm-niveau', function () { if (tab === 'wri') renderWritingKeep(); });
// ---------- Lot B, point 62 : Créateur de logo (corporations) ----------
// Points 84, 86, 87 et 93 : logo très fini sur FOND TRANSPARENT (PNG transparent demandé à OpenAI ; détourage
// automatique seulement en secours), seul texte possible = le nom de la corporation, et à chaque série des univers
// de graphistes RADICALEMENT différents (style, forme, symbole, palette, police tirés sans répéter les précédents).
var LOGO = { items: [], busy: false, name: '', withName: true, want: '', avoid: '', histOpen: false };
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
  // Point 153 : « Tiré du nom » (par défaut) = le motif est déduit du nom, avec un lien évident (jamais au hasard).
  symbol: ['Symbole', [
    ['Tiré du nom', ''], ['Planète', 'a planet'], ['Fusée', 'a rocket'], ['Dôme', 'a habitat dome'], ['Plante', 'a sprouting plant'], ['Engrenage', 'a gear'],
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
      if (k === 'symbol') { p[k] = 0; return; }   // point 153 : le symbole vient du nom, pas du hasard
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
// Points 150, 152 et 153 : o.want / o.avoid = souhaits du client ; o.motif / o.lien = motif tiré du nom (Claude) ;
// o.rang = rang du logo dans la série (0 = l'illustration la plus directe du nom).
function logoPrompt(name, withName, ct, p, extra, o) {
  var c = LOGO_CAT; o = o || {};
  var sym = c.symbol[1][p.symbol] || c.symbol[1][0], wants = !!(o.want || o.avoid);
  var motif = sym[1] ? 'Main symbol: ' + sym[1] + '. '
    : o.motif ? 'Main symbol: ' + o.motif + ' (it must read at first glance as a picture of the company name' + (o.lien ? ': ' + o.lien : '') + '). '
    : 'Main symbol: an OBVIOUS visual translation of the company name' + (name ? ' "' + name + '"' : '') + ': someone reading the name must immediately see the link (a name about water shows water, never a flame); ' +
      (o.rang ? 'use a different visual translation of the same meaning than the most literal one (interpretation #' + (o.rang + 1) + '). ' : 'the most direct, literal illustration of the name. ');
  return 'Highly polished professional logo for a fictional corporation of a science-fiction Mars colonisation board game, designed by a top branding agency. ' +
    motif + 'Style: ' + c.style[1][p.style][1] + '. Shape: ' + c.shape[1][p.shape][1] + '. Colors: ' + c.palette[1][p.palette][1] + '. Detail and finish: ' + c.detail[1][p.detail][1] + '. ' +
    (wants ? 'The client\'s wishes come FIRST (they may be written in French): ' + (o.want ? 'WANTED: ' + o.want + '. ' : '') + (o.avoid ? 'NOT WANTED (never show): ' + o.avoid + '. ' : '') : '') +
    (withName && name ? 'The ONLY text in the image is the company name "' + name + '", spelled exactly like this, in ' + c.font[1][p.font][1] + ', ' + c.namePos[1][p.namePos][1] + '. No other words: no slogan, no tagline, no banner text, no sentence, no numbers. '
      : 'Absolutely no text: no letters, no words, no numbers. ') +
    logoInspiration(ct) + (extra ? extra + ' ' : '') +
    'Transparent background: only the logo itself, isolated, no background color, no backdrop, no square, no card, no mockup, no shadow on a surface, no photo. Centred with a small empty margin.';
}
// Point 153 : avant de dessiner, Claude choisit N motifs TIRÉS DU NOM, avec un lien de cause à effet évident (le 1er =
// l'illustration la plus littérale ; les suivants = d'autres traductions graphiques du même sens). Sans clé Claude
// (ou en cas d'échec), la consigne d'image demande elle-même un motif évident tiré du nom.
function logoConcepts(name, n, ct, want, avoid) {
  var sh = S(); if (!name || !sh || !lsGet(sh.lsKey)) return Promise.resolve([]);
  var txt = 'Nom d’une corporation (jeu de société de science-fiction sur Mars) : « ' + name + ' ».\n' +
    (want || avoid ? 'Souhaits du client, à suivre EN PRIORITÉ : ' + (want ? 'je veux : ' + want + '. ' : '') + (avoid ? 'je ne veux pas : ' + avoid + '.' : '') + '\n'
      : 'Le client ne donne QUE le nom : tu es un graphiste qui ne sait rien d’autre ; le dessin se déduit du seul nom.\n') +
    'Propose exactement ' + n + ' motifs centraux de logo, TRÈS différents entre eux, chacun avec un lien de cause à effet ÉVIDENT avec le nom ' +
    '(ex. « Fontaine à eau » → une goutte, un jet d’eau, une vasque ; jamais une flamme). Le 1er est l’illustration la plus directe et littérale du nom ; ' +
    'les suivants sont d’autres traductions graphiques du même sens. Écarte tout motif dont le lien n’est pas évident. ' +
    '"motif" = le motif EN ANGLAIS (8 à 20 mots, sans texte écrit, sans nom de marque). "lien" = en français, 4 à 10 mots : pourquoi ce motif illustre le nom.';
  return callClaude('lc', txt).then(function (o) {
    return (o.j.concepts || []).filter(function (x) { return x && x.motif; }).slice(0, n).map(function (x) { return { motif: String(x.motif), lien: String(x.lien || '') }; });
  }).catch(function () { return []; });
}
// Point 151 : historique PERSISTANT de tous les logos générés (100 derniers), dans ce navigateur (IndexedDB).
var LOGO_HIST = { list: [], loaded: false }, LOGO_MAX = 100;
function logoDb() {
  return new Promise(function (ok, ko) {
    if (!window.indexedDB) { ko(new Error('IndexedDB indisponible')); return; }
    var r = indexedDB.open('tm_logos', 1);
    r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains('logo')) r.result.createObjectStore('logo', { keyPath: 'id' }); };
    r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ko(r.error); };
  });
}
function logoHistLoad() {
  return logoDb().then(function (db) {
    return new Promise(function (ok) {
      var out = [], q = db.transaction('logo').objectStore('logo').openCursor();
      q.onsuccess = function (e) {
        var c = e.target.result;
        if (c) { var v = c.value; out.push({ id: v.id, thumb: v.thumb, fr: v.fr, name: v.name, t: v.t }); c.continue(); return; }
        var have = {}; out.forEach(function (x) { have[x.id] = 1; });
        LOGO_HIST.list = LOGO_HIST.list.filter(function (x) { return !have[x.id]; }).concat(out).sort(function (a, b) { return b.t - a.t; });
        LOGO_HIST.loaded = true; ok(LOGO_HIST.list);
      };
      q.onerror = function () { ok(LOGO_HIST.list); };
    });
  }).catch(function () { return LOGO_HIST.list; });
}
function logoHistAdd(it) {
  if (!it || !it.url) return Promise.resolve(null);
  return galThumb(it.url).then(function (thumb) {
    var rec = { id: 'l' + Date.now() + '-' + Math.floor(Math.random() * 1e6), url: it.url, thumb: thumb, fr: it.fr || '', prompt: it.prompt || '', p: it.p || null, name: it.name || '', withName: it.withName !== false, t: Date.now() };
    return logoDb().then(function (db) {
      var tx = db.transaction('logo', 'readwrite'), os = tx.objectStore('logo');
      os.put(rec);
      LOGO_HIST.list.unshift({ id: rec.id, thumb: thumb, fr: rec.fr, name: rec.name, t: rec.t });
      while (LOGO_HIST.list.length > LOGO_MAX) os.delete(LOGO_HIST.list.pop().id);
      setTimeout(function () { if (tab === 'wri') renderWritingKeep(); }, 0);
      return rec;
    });
  }).catch(function () { return null; });
}
function logoHistGet(id) {
  return logoDb().then(function (db) { return new Promise(function (ok) { var q = db.transaction('logo').objectStore('logo').get(id); q.onsuccess = function () { ok(q.result || null); }; q.onerror = function () { ok(null); }; }); }).catch(function () { return null; });
}
function logoHistDel(id) {
  LOGO_HIST.list = LOGO_HIST.list.filter(function (x) { return x.id !== id; });
  logoDb().then(function (db) { db.transaction('logo', 'readwrite').objectStore('logo').delete(id); }).catch(function () {});
}
function logoHtml() {
  if (!/^corporation/.test(E.templateName() || '')) return '';
  var key = lsGet(LS_OAI);
  var h = '<div class="as-sec">Créateur de logo</div><div class="as-muted">Logo sur fond transparent (seul le dessin est posé sur la carte), avec seulement le nom de la corporation. Le dessin part du nom (lien évident), et chaque logo d’une série a son propre univers (style, couleurs, finition). Clic sur un logo = il remplace celui de la carte (Ctrl+Z pour annuler) ; ⚙️ Peaufiner = l’Atelier, pour le retravailler.</div>';
  if (!key) h += '<div class="as-warn">Clé API OpenAI manquante : <a href="#" class="as-keys">⚙️ Paramètres → Clés API</a></div>';
  h += '<input id="as-logo-name" class="as-input" style="width:100%;box-sizing:border-box;margin:4px 0;" placeholder="Nom de la corporation (sinon : le titre de la carte)" value="' + esc(LOGO.name) + '">';
  // Point 150 : ce que je veux / ce que je ne veux pas dans le logo (écrit ou dicté), transmis à l'IA.
  var mic = function (k) { return (window.SpeechRecognition || window.webkitSpeechRecognition) ? '<button class="as-mic" data-mic="' + k + '" title="Dicter : clic pour parler, reclic pour arrêter (ou 5 secondes de silence)">🎤</button>' : ''; };
  h += '<div class="as-hint"><textarea class="as-in as-grand" rows="2" id="as-logo-want" placeholder="Je veux (facultatif) : une fusée, des tons bleus…">' + esc(LOGO.want) + '</textarea>' + mic('logo-want') + '</div>';
  h += '<div class="as-hint"><textarea class="as-in as-grand" rows="2" id="as-logo-avoid" placeholder="Je ne veux pas (facultatif) : pas de planète, pas de rouge…">' + esc(LOGO.avoid) + '</textarea>' + mic('logo-avoid') + '</div>';
  h += '<label class="as-muted" style="display:block;margin-bottom:4px;"><input type="checkbox" id="as-logo-txt"' + (LOGO.withName ? ' checked' : '') + '> Nom écrit dans le logo</label>';
  h += LOGO.busy ? '<button class="as-btn" disabled>' + SPIN + 'Dessin en cours…</button>' : '<button class="as-btn" id="as-logo-go"' + (key ? '' : ' disabled') + '>' + (LOGO.items.length ? '2 autres logos' : 'Créer 2 logos') + coutImg(2, false, QUALITE_LOGO) + '</button>';
  if (LOGO.items.length) h += '<div class="as-imgs">' + LOGO.items.map(function (it, i) {
    return '<div class="as-img as-logo">' + (it.url ? '<img src="' + it.url + '" data-logo="' + i + '" title="Mettre ce logo sur la carte">' : '<div class="ph">' + (it.err ? esc(it.err) : '<span class="as-spin big"></span>') + '</div>') +
      (it.p ? '<span class="as-muted">' + esc(it.lien ? it.lien + ' · ' : '') + esc(logoLib(it.p)) + '</span>' : '') +
      (it.url ? '<br><button class="as-btn alt as-refine as-compact" data-logo-ref="' + i + '" title="Ouvrir ce logo dans l’Atelier : discussion comme avec un graphiste, versions, retour arrière">' + ic('resources/tool.png') + 'Peaufiner</button>' : '') + '</div>';
  }).join('') + '</div>';
  // Point 151 : tous les logos déjà générés (100 derniers), gardés dans ce navigateur.
  if (LOGO_HIST.list.length) h += '<details' + (LOGO.histOpen ? ' open' : '') + ' id="as-logo-hist"><summary>🏷️ Tous mes logos (' + LOGO_HIST.list.length + ')</summary><div class="as-imgs">' + LOGO_HIST.list.map(function (it) {
    return '<div class="as-img as-logo"><img src="' + it.thumb + '" data-lh="' + it.id + '" title="Mettre ce logo sur la carte">' + (it.name ? '<span class="as-muted">' + esc(it.name) + '</span>' : '') +
      '<br><button class="as-btn alt as-refine as-compact" data-lh-ref="' + it.id + '" title="Ouvrir ce logo dans l’Atelier">' + ic('resources/tool.png') + 'Peaufiner</button><button class="as-btn alt" data-lh-del="' + it.id + '" title="Retirer de l’historique">✕</button></div>';
  }).join('') + '</div></details>';
  return h;
}
function logoName() { var ct = E.cardTexts(); return LOGO.name || ct.title || ''; }
// Points 152 et 153 : N logos = N univers différents (style, forme, palette, finition, police) et N motifs tirés du nom.
function createLogos() {
  var key = lsGet(LS_OAI); if (!key || LOGO.busy) return;
  var ct = E.cardTexts(), nm = logoName(), picks = logoDraw(2, LOGO.withName && !!nm), want = LOGO.want.trim(), avoid = LOGO.avoid.trim();
  LOGO.busy = true; LOGO.items = picks.map(function (p) { return { url: null, err: '', p: p }; });
  renderWritingKeep(); wst('Recherche de motifs tirés du nom…');
  logoConcepts(nm, 2, ct, want, avoid).then(function (cs) {
    wst('OpenAI dessine 2 logos (20 secondes)…');
    return Promise.all(LOGO.items.map(function (it, i) {
      var cc = cs[i] || {};
      it.prompt = logoPrompt(nm, LOGO.withName, ct, it.p, '', { want: want, avoid: avoid, motif: cc.motif, lien: cc.lien, rang: i }); it.fr = (cc.lien ? cc.lien + ' · ' : '') + logoLib(it.p); it.lien = cc.lien || '';
      it.logo = true; it.withName = LOGO.withName; it.name = nm; it.want = want; it.avoid = avoid; it.motif = cc.motif || '';
      return drawOne(key, it.prompt, '1024x1024', { transparent: true }).then(function (url) { it.url = url; logoHistAdd(it); }).catch(function (e) { it.err = (e && e.message) || String(e); }).then(function () { renderWritingKeep(); });
    }));
  }).then(function () {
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
  [['as-logo-want', 'want'], ['as-logo-avoid', 'avoid']].forEach(function (f) {
    var e = $(f[0]); if (e) { e.oninput = function () { LOGO[f[1]] = e.value; }; e.addEventListener('keydown', function (ev) { ev.stopPropagation(); }); }
  });
  [['logo-want', 'want', 'as-logo-want'], ['logo-avoid', 'avoid', 'as-logo-avoid']].forEach(function (f) {
    var b = box.querySelector('[data-mic="' + f[0] + '"]');
    if (b) b.onclick = function () { dictate(f[0], b, { onText: function (t) { LOGO[f[1]] = (LOGO[f[1]] ? LOGO[f[1]] + ' ' : '') + t; var e = $(f[2]); if (e) e.value = LOGO[f[1]]; } }); };
  });
  var tx = $('as-logo-txt'); if (tx) tx.onchange = function () { LOGO.withName = tx.checked; };
  var go = $('as-logo-go'); if (go) go.onclick = createLogos;
  box.querySelectorAll('[data-logo]').forEach(function (im) { im.onclick = function () { useLogo(LOGO.items[Number(im.getAttribute('data-logo'))]); }; });
  box.querySelectorAll('[data-logo-ref]').forEach(function (b) { b.onclick = function () { if (window.TMAtelier) TMAtelier.open(LOGO.items[Number(b.getAttribute('data-logo-ref'))], 'logo'); }; });
  var hb = $('as-logo-hist'); if (hb) hb.ontoggle = function () { LOGO.histOpen = hb.open; };
  box.querySelectorAll('[data-lh]').forEach(function (im) { im.onclick = function () { logoHistGet(im.getAttribute('data-lh')).then(function (r) { if (r) useLogo(r); else wst('Logo introuvable.', true); }); }; });
  box.querySelectorAll('[data-lh-ref]').forEach(function (b) { b.onclick = function () { logoHistGet(b.getAttribute('data-lh-ref')).then(function (r) { if (r && window.TMAtelier) TMAtelier.open({ url: r.url, fr: r.fr, prompt: r.prompt, p: r.p, logo: true, name: r.name, withName: r.withName }, 'logo'); else if (!r) wst('Logo introuvable.', true); }); }; });
  box.querySelectorAll('[data-lh-del]').forEach(function (b) { b.onclick = function () { logoHistDel(b.getAttribute('data-lh-del')); renderWritingKeep(); }; });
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
  box.querySelectorAll('[data-use]').forEach(function (im) { im.onclick = function () { useImage(IMG.items[Number(im.getAttribute('data-use'))], { proposition: true }); }; });
  box.querySelectorAll('[data-gal]').forEach(function (im) { im.onclick = function () { galGet(im.getAttribute('data-gal')).then(function (rec) { if (rec) useImage(rec, { proposition: true }); else wst('Image introuvable.', true); }); }; });
  box.querySelectorAll('[data-gal-aff]').forEach(function (b) { b.onclick = function () { affinerGalerie(b.getAttribute('data-gal-aff')); }; });
  box.querySelectorAll('[data-gal-del]').forEach(function (b) { b.onclick = function () { galDel(b.getAttribute('data-gal-del')); }; });
  box.querySelectorAll('[data-aff]').forEach(function (b) { b.onclick = function () { affinerProposition(IMG.items[Number(b.getAttribute('data-aff-i'))], b.getAttribute('data-aff')); }; });
  var gb = $('as-gal-box'); if (gb) gb.ontoggle = function () { GAL.open = gb.open; };
  box.querySelectorAll('[data-refine]').forEach(function (b) { b.onclick = function () { if (window.TMAtelier) TMAtelier.open(IMG.items[Number(b.getAttribute('data-refine'))]); }; });
  box.querySelectorAll('[data-gal-ref]').forEach(function (b) { b.onclick = function () { galGet(b.getAttribute('data-gal-ref')).then(function (rec) { if (rec && window.TMAtelier) TMAtelier.open(rec); else if (!rec) wst('Image introuvable.', true); }); }; });
  var at = $('as-atelier'); if (at) at.onclick = function () { if (window.TMAtelier) TMAtelier.open(null); };
}
// Point 491 : version finie d'un brouillon de la liste. Elle se range juste après lui (rien n'est perdu) ; si ce brouillon est sur la carte,
// elle prend sa place, cadrée et éclairée automatiquement (nouvelle composition, point 601).
// Point 763 : dans la liste « Illustrations » à droite de la carte (remplace = true), la version finie PREND LA PLACE du brouillon dans sa case ;
// le brouillon est gardé sur elle (n.brouillon) pour « Revenir au brouillon », et elle sur lui (it.finie) pour la remettre sans rien repayer.
function affinerProposition(it, q, remplace) {
  if (!it || !it.url || it.finit) return Promise.resolve(false);
  if (!lsGet(LS_OAI)) { wst('Ajoute ta clé API OpenAI dans ⚙️ Paramètres → Clés API.', true); openKeys(); return Promise.resolve(false); }
  var liste = IMG.items, cid = carteId() || '';
  it.finit = true; it.finErr = ''; renderWritingKeep(); wst('OpenAI dessine la version finie du brouillon (20 secondes)…');
  return TMAtelier.finir(it, q).then(function (url) {
    var n = { url: url, fr: it.fr, prompt: it.prompt, style: it.style, styles: it.styles, q: q, source: 'version finie d’un brouillon' };
    galAdd(n); var pos = liste.indexOf(it);
    if (remplace && pos >= 0) { liste.splice(pos, 1, n); Object.defineProperty(n, 'brouillon', { value: it, enumerable: false, writable: true }); Object.defineProperty(it, 'finie', { value: n, enumerable: false, writable: true }); }
    else liste.splice(pos + 1, 0, n);
    var l = (carteId() || '') === cid && E.artLayer && E.artLayer();
    if (l && it.id && l._atlId === it.id) {
      TMAtelier.noterCadrage(it);
      // Point 807 : le brouillon a été déplacé ou zoomé à la main : la version finie est posée au même endroit, au même zoom (même format d'image).
      // Sinon elle garde sa place d'office (point 601 : c'est une nouvelle composition).
      if (cadrageMain(l) && it.cad) n.cad = { z: it.cad.z, dx: it.cad.dx, dy: it.cad.dy };
      useImage(n, { proposition: true }); if (window.TMOptim) TMOptim.imageRetouchee(n);
    }
    wst('Version finie prête' + (n.id ? ' et posée sur la carte' : '') + (remplace ? '. « Revenir au brouillon » le remet à sa place.' : '. Le brouillon reste juste avant.')); return true;
  }, function (e) { it.finErr = (e && e.message) || String(e); wst(it.finErr, true); return false; }).then(function (ok) { delete it.finit; renderWritingKeep(); return ok; });
}
// Point 763 : la case i de la liste repasse au brouillon, ou revient à sa version finie déjà payée. L'image de la carte suit si c'est elle.
function echangerBrouillon(i) {
  var liste = IMG.items, x = liste[i], y = x && (x.brouillon || x.finie); if (!y || !y.url) return false;
  liste.splice(i, 1, y);
  var l = E.artLayer && E.artLayer();
  if (l && x.id && l._atlId === x.id) useImage(y, { proposition: true });
  renderWritingKeep(); return true;
}
// Point 112 (habillage 6) : les fonctions de cadrage acceptent un modèle de carte (tpl) pour dessiner l'illustration d'une
// carte de série générée en arrière-plan, avant qu'elle ne soit ouverte (sinon : modèle de la carte à l'écran).
// Point 591 : l'image est demandée au VRAI ratio de la zone d'illustration de la carte en cours, lu au moment de la demande (la zone change avec le
// modèle, la hauteur réglée et le texte). OpenAI accepte toute taille en multiples de 16, de 1:3 à 3:1 (doc de l'API, décembre 2026) ; même nombre
// de pixels qu'une image 1536 × 1024, donc même prix. Rien n'est coupé en arrivant sur la carte.
var PIXELS = 1536 * 1024;
function tailleRatio(r) {
  r = Math.max(1 / 3, Math.min(3, Number(r) || 1.5));
  var best = null;
  for (var h = 512; h <= 2304; h += 16) {
    var w = Math.round(h * r / 16) * 16, n = w * h, q = w / h; if (n < PIXELS * 0.86 || n > PIXELS * 1.02 || q > 3 || q < 1 / 3) continue;
    var e = Math.abs(q / r - 1); if (!best || e < best.e - 0.0005 || (e < best.e + 0.0005 && n > best.n)) best = { e: e, n: n, t: w + 'x' + h };
  }
  return best ? best.t : '1536x1024';
}
// Ancien modèle d'image choisi à la main dans les Paramètres, qui refuse ces tailles : le format classique le plus proche.
function tailleClassique(t) { var q = String(t).split('x'), r = q[0] / q[1]; return r > 1.25 ? '1536x1024' : r < 0.8 ? '1024x1536' : '1024x1024'; }
function tailleRefusee(status, d) { return status === 400 && /size|resolution|dimension/i.test(JSON.stringify((d && d.error) || '')); }
function artRatio(tpl) {
  var W = artFrameRect(tpl); return W && W.h > 0 ? W.w / W.h : 1.5;
}
function artSize(tpl) { return tailleRatio(artRatio(tpl)); }
function artCompo(tpl, classique) {
  var r = artRatio(tpl), t = r.toFixed(2);
  // Bandeau des Préludes : plus large que ce qu'OpenAI accepte (3:1) : le haut et le bas dépassent un peu de la carte.
  if (r > 3.05) return 'Framing: this image goes into a very wide horizontal banner (' + t + ':1): the full width stays visible but only a central band of about ' + Math.round(300 / r) + '% of the height is kept. ' +
    'Keep the whole main subject, complete and uncut, inside that central band; only plain background scenery above and below it. ';
  // Point 800 (1er janvier 2027) : scène dessinée PLUS LARGE que la fenêtre, sujet plus petit dedans. L'image est ensuite posée agrandie
  // (ZOOM_LARGE) : environ 15 % dépasse de chaque côté, le sujet garde sa taille d'avant sur la carte, et l'image peut être déplacée sans trou.
  if (!classique && !/^(corporation|prelude)/.test(tpl || E.templateName() || '')) return 'Framing: ' + MARQUE_LARGE + ' the illustration window of the card (' + t + ':1' + (r > 2.5 ? ', a wide panoramic band' : r < 0.9 ? ', taller than wide' : '') + '). ' +
    'Only the central 70% of the width and of the height is visible at first; the outer band (15% on every side) is spare scenery kept so the picture can be moved around. ' +
    'Compose a wide shot: the whole main subject, complete and uncut, in the middle, fairly small, filling about 40 to 45% of the image height and never more than 55% of its width. ' +
    'The scene simply continues to the four edges (same ground, sky and scenery, same level of finish): nothing important in the outer band, no vignette, no dark or blurred border, no frame. ';
  return 'Framing: this image has the exact proportions of the illustration window of the card (' + t + ':1' + (r > 2.5 ? ', a wide panoramic band' : r < 0.9 ? ', taller than wide' : '') + '): it is shown whole, nothing is cropped. ' +
    'Compose for these proportions: put the whole main subject, complete and uncut, in the middle, filling about 60 to 70% of the height, with plain background scenery all around it. ';
}
// Point 800 : une image dessinée avec la scène large est reconnue à sa consigne (MARQUE_LARGE) au moment du dessin, puis suivie par son adresse
// le temps de la page ; l'image, sa fiche de galerie (`large`) et son calque (`_large`, champ facultatif du RAW) gardent le zoom de pose.
// Absent = image d'avant, posée comme avant. classique = true : ancienne composition (cartes de série dessinées en coulisses).
var ZOOM_LARGE = 1.43, MARQUE_LARGE = 'this image is placed enlarged behind', LARGES = {};
function cleLarge(u) { u = String(u || ''); return u.length + ':' + u.slice(-80); }
function noterLarge(u, z) { if (u) LARGES[cleLarge(u)] = z || ZOOM_LARGE; }
function largeDe(it) { var z = it && (Number(it.large) || LARGES[cleLarge(it.url)]); return z > 1 && z < 3 ? z : 0; }
function artRules(tpl, classique) { return (ART_RULES + ' ' + artCompo(tpl, classique)).trim(); }
function images(newIdeas, n, autoUse, consigne) {
  var key = lsGet(LS_OAI);
  if (!key) { wst('Ajoute ta clé API OpenAI dans ⚙️ Paramètres → Clés API.', true); openKeys(); return Promise.resolve(false); }
  var ct = E.cardTexts();
  if (!ct.description && !ct.effects.length && !ct.title) { wst('Pose d’abord des icônes ou écris un titre : l’image part de la carte.', true); return Promise.resolve(false); }
  n = n === 1 ? 1 : 4; IMG_LAST_N = n;
  IMG.busy = true;
  if (IMG.items.length) IMG.prev = IMG.items.filter(function (x) { return x.url; }).concat(IMG.prev || []).slice(0, 12);
  // Flux de création de séries (E1 à E3) : plus de « Charte officielle » d'office ni de style tiré au hasard : l'IA lit la carte
  // et choisit librement, pour chaque dessin, une idée différente ET le style qui la sert le mieux. À chaque nouvel appui pour
  // la même carte, idées et styles différents de tout ce qui a déjà servi (mémoire de la session, par carte ; point 162).
  // « Autres styles » : mêmes scènes, nouveaux styles.
  var cid = carteId() || '';
  if (IMG.vus.carte !== cid) IMG.vus = { carte: cid, styles: [], idees: [] };
  var garder = !newIdeas && IMG.ideas && IMG.ideas.length ? IMG.ideas.slice(0, n) : null;
  var step = ideesStyles(ct, n, IMG.vus.idees, IMG.vus.styles, garder, consigne), items = [], avant = IMG.items.filter(function (x) { return x.url; });
  for (var q = 0; q < n; q++) items.push({ style: { nom: 'Style en cours de choix' }, fr: '', url: null, err: '' });
  // Point 297 : avec une consigne, les illustrations affichées restent là jusqu'à l'arrivée des nouvelles. Dans tous les cas, on peut y revenir.
  function montrer() { IMG.items = items; if (avant.length) IMG.avant = avant; }
  if (!consigne) montrer();
  var mot = n === 1 ? 'une idée d’image et son style' : n + ' idées d’images et leurs styles';
  renderWritingKeep(); wst(garder ? 'Claude cherche de nouveaux styles…' : 'Claude imagine ' + mot + '…');
  return step.then(function (ids) {
    IMG.ideas = ids; IMG.styles = ids.map(function (x) { return x.style; }); propsGarder();
    IMG.vus.styles = IMG.vus.styles.concat(IMG.styles.map(styleName).filter(function (x) { return IMG.vus.styles.indexOf(x) < 0; }));
    ids.forEach(function (x) { if (x && x.fr && IMG.vus.idees.indexOf(x.fr) < 0) IMG.vus.idees.push(x.fr); });   // point 164 : idées d'images gardées avec la carte
    items.forEach(function (it, i) { var x = ids[i] || ids[0]; it.fr = x.fr; it.prompt = x.prompt; it.style = x.style; });
    renderWritingKeep(); wst(n === 1 ? 'OpenAI dessine l’image (20 secondes)…' : 'OpenAI dessine les ' + n + ' images (20 secondes)…');
    return Promise.all(items.map(function (it, i) {
      var idea = ids[i] || ids[0];
      var prompt = idea.prompt + '. Art style: ' + styleText(it.style) + '. ' + artRules();
      return drawOne(key, prompt).then(function (url) { it.url = url; it.q = 'low'; it.source = 'illustrations'; it.consigne = consigne || W.hint.i || ''; galAdd(it); }).catch(function (e) { it.err = (e && e.message) || String(e); }).then(function () { renderWritingKeep(); });
    }));
  }).then(function () {
    var bad = items.filter(function (x) { return !x.url; }), ok = items.filter(function (x) { return x.url; });
    IMG.busy = false; if (consigne && ok.length && (carteId() || '') === cid) montrer();
    renderWritingKeep();
    // Générateur (point 194) : la première image réussie est posée tout de suite sur la carte.
    if (autoUse && ok.length) { useImage(ok[0], { proposition: true }); wst('Illustration posée sur la carte (Ctrl+Z pour l’enlever).'); return true; }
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
var ART_RULES = 'Card illustration, iconic: one clear main subject with a readable silhouette even at small size; the scene makes the card title obvious and hints at what the card does, ' +
  'without drawing game icons or quantities. Vivid, saturated, contrasting colours; never dull, greyish or static. ' +
  // Point 765 : pas de voile orangé ; la dominante vient de la scène décrite, pas d'un réflexe « Mars = orange ».
  'No orange, red or rust-coloured haze, tint or filter laid over the whole picture: the dominant colour is the one the scene description asks for, and a red or orange Martian ground appears only when the description says so. ' +
  'Safe margins for cropping: keep the main subject and every key element (faces, heads, hands, key objects) inside the central area, with 15 to 20% of free background on EVERY edge (left, right, top and bottom); ' +
  'nothing important touches or comes near an edge; the outer band shows only background scenery (sky, ground, landscape) so the image can be cropped and zoomed freely. ' +
  'Full-bleed background: the whole image is filled edge to edge with a colored scene or textured background (landscape, sky, gradient, lighting effect) that suits the subject, ' +
  'never a plain white, empty or transparent background. No card frame, no border. No text, letters, numbers or logo, except a word quoted in the description or the twisted logo of a brand named in it. ' +
  'A real person named in the description is painted as a dignified, stylised illustration, never as a realistic photograph. ' +
  'No game icons or UI symbols, unless the description explicitly asks for one small discreet symbol. ' +
  // Point 149 (Julien) : contraste fort, lumière dirigée, fond simple mais souple (pas de « peu de détails » ni de « cadrage serré »).
  'The picture is printed about 6 cm wide: understood at a glance, few details and few objects unless the description asks for more. Good contrast around the main subject. Directed lighting from one clear light source that gives volume. ' +
  'Keep the background simple and uncluttered behind the subject (it may be richer when the chosen style or variation calls for it).';
// Consigne commune des idées d'images (Claude), réécrite pour la charte (points 743, 746, 747, 749) : le fond est dans la charte (sysImages),
// il ne reste ici que la méthode, le climat, le contrôle et le cadrage.
// sansMelange : l'auteur a écrit lui-même ce qu'il veut voir, aucune référence n'est ajoutée d'office.
function iconicRule(nb, sansMelange) {
  return 'Chaque image suit la partie IMAGE de la charte. ' + REGLE_D_ABORD + IMAGE_PETITE +
    'CLIMAT : lis le prérequis et le coût de la carte pour savoir quand un joueur expert la poserait, et donne ce climat à toute scène en extérieur sur Mars (voir la charte) ; ne montre pas Mars si l’idée ne le demande pas. ' +
    TMCouleurs.consigne(nb) +
    (sansMelange ? '' : melangeImages(nb, 'idées')) +
    (nb > 1 ? 'Les icônes du jeu (symboles de ressources, de PV, de badges) ne sont pas interdites mais RARES : au plus UNE des ' + nb + ' idées en contient une, petite et discrète, jamais comme sujet principal ; les autres n’en ont aucune. '
      : 'En général aucune icône du jeu (symboles de ressources, de PV, de badges) ; si c’est vraiment utile, une seule, petite et discrète, jamais comme sujet principal. ') +
    'Cadrage : plan assez large, sujet principal au centre avec 15 à 20 % de marge vide sur chaque bord (on doit pouvoir recadrer sans couper une tête ou un objet clé), décor qui remplit toute l’image. ' +
    TMCharte.controle('images');
}
// Point 790 (1er janvier 2027, journal : 28 images pour une seule consigne sur OF060) : une consigne écrite par l'auteur est suivie À LA LETTRE
// sur toutes les images. La variété ne vient plus que du cadrage, du moment et du style : plus d'idée voisine « pour varier ».
function suivreConsigne(nb) {
  return (nb > 1 ? 'Les ' + nb + ' images appliquent TOUTES cette consigne À LA LETTRE : le même sujet et la même scène, exactement ce qu’elle demande, avec chaque détail qu’elle donne (objet, personnage, lieu, couleur, action). ' +
    'Seuls changent d’une image à l’autre : le cadrage ou le point de vue, le moment précis de la scène, et le style. ' : 'L’image applique cette consigne À LA LETTRE : exactement ce qu’elle demande, avec chaque détail qu’elle donne. ') +
    'N’interprète pas, ne remplace rien par une idée voisine, n’ajoute ni gag ni autre sujet, et ne t’écarte jamais de la consigne pour faire varié ou pour suivre une autre règle. ' +
    'Ce que la consigne ne dit pas reste comme sur les illustrations affichées. ';
}
// Idées ET styles libres (E2, E3). garder = scènes déjà trouvées, à redessiner dans d'autres styles.
var STYLE_LIBRE = '"style" = le nom du style en français (2 à 5 mots). "styleConsigne" = la consigne de style EN ANGLAIS pour le générateur d’images (15 à 35 mots : technique, matière, trait, lumière, palette). ' +
  'Jamais de style enfantin ou de jouet (briques, figurines, jouets, peluches, pâte à modeler, 3D ronde et brillante), sauf si l’auteur le demande. Tu choisis le style LIBREMENT, sans liste : celui qui sert le mieux cette carte et cette scène (ex. photo de télescope pour une nébuleuse, plan d’ingénieur annoté sans texte pour une machine, peinture à l’huile, affiche, gravure, maquette, photo de reportage, image de synthèse…). ' +
  'Jamais le nom d’un artiste ou d’un studio dans la consigne de style ; un jeu vidéo ou une œuvre se fait reconnaître par sa vue, son décor, son dessin et ses couleurs. ';
function ideesStyles(ct, nb, idees, styles, garder, consigne) {
  var dejI = (idees || []).filter(Boolean).slice(-16), dejS = (styles || []).filter(Boolean).slice(-24);
  var txt;
  if (garder) txt = 'Voici ' + (garder.length > 1 ? garder.length + ' scènes déjà choisies' : 'une scène déjà choisie') + ' pour cette carte : ' + garder.map(function (x, i) { return (i + 1) + ') « ' + x.fr + ' » : ' + x.prompt; }).join(' ') +
    ' Garde ces scènes telles quelles, dans le même ordre ("fr" et "prompt" recopiés), et donne à chacune un NOUVEAU style, très différent des autres. ';
  else txt = (nb === 1 ? 'Imagine 1 illustration pour cette carte' : 'Imagine ' + nb + ' illustrations pour cette carte') + ', à partir du titre, du type de carte, des effets et du texte d’ambiance. ' +
    // Point 790 (1er janvier 2027) : avec une consigne écrite, les images ne cherchent plus à être des idées différentes (voir plus bas).
    (nb > 1 && !consigne ? 'Les ' + nb + ' dessins doivent être VRAIMENT différents : ' + nb + ' idées différentes (autre sujet, autre moment, autre point de vue), pas quatre fois le même sujet habillé autrement, et ' + nb + ' styles pertinents pour la carte. ' : '') +
    'On doit comprendre le sujet au premier coup d’œil, sur une carte tenue en main. ' + iconicRule(nb);
  if (consigne) txt += 'CONSIGNE DE L’AUTEUR, prioritaire sur tout le reste (sujet, style, cadrage) : « ' + consigne + ' ». Elle répond aux illustrations affichées en ce moment : ' +
    IMG.items.filter(function (x) { return x.prompt; }).map(function (x, i) { return (i + 1) + ') « ' + x.fr + ' » (' + TMPouces.stylePourIA(styleName(x.style)) + ') : ' + x.prompt; }).join(' ') + ' ' + suivreConsigne(nb) + consignesAvant('i', consigne) +
    'Si elle demande de garder ou de modifier une de ces illustrations, repars de sa scène ou de son style malgré les listes ci-dessous. ';
  if (dejI.length && !garder && !consigne) txt += 'Ces idées ont DÉJÀ été proposées pour cette carte : n’en reprends AUCUNE, ni la même scène ni le même sujet principal, trouve des angles neufs : ' + dejI.map(function (x) { return '« ' + x + ' »'; }).join(' ; ') + '. ';
  if (dejS.length) txt += 'Styles déjà utilisés pour cette carte, à ne pas reprendre (sauf pouce vert) : ' + dejS.map(TMPouces.stylePourIA).join(', ') + '. ';
  var pouces = TMPouces.consigne(['i']); if (pouces) txt += '\n' + pouces;   // point 535
  txt += '"fr" = l’idée en 6 à 12 mots en français. "prompt" = description de la scène EN ANGLAIS pour un générateur d’images (sujet, action, cadrage, éléments clés, ambiance), 40 à 70 mots, ' + NOMS_IMAGE + ', sans parler du style. ';
  // Point 536 : trois styles tirés au sort pour chaque image, l'IA prend le meilleur des trois. Avec une consigne, elle reste libre.
  var styles = consigne ? null : TMPouces.tirage(nb);
  txt += styles ? '\n' + styles.consigne('style', 'dessin') : STYLE_LIBRE;
  return callClaude('is', ask('is', ct, txt)).then(function (o) {
    var l = (o.j.ideas || []).filter(function (x) { return x && x.prompt; }).map(function (x) {
      return { fr: String(x.fr || ''), prompt: String(x.prompt), style: styles && x.style ? styles.lire(x.style, x.styleConsigne) : x.styleConsigne ? { nom: String(x.style || 'Style libre'), consigne: String(x.styleConsigne) } : 'charte' };
    });
    if (!l.length) throw new Error('Claude n’a pas proposé d’idée, réessaie.');
    return l.slice(0, nb);
  });
}
// Point 84 : opts.transparent = PNG à fond transparent demandé à OpenAI (background « transparent ») ; si le modèle
// refuse ce réglage, on redemande sans, puis le fond est retiré par détourage automatique (secours).
// Point 121 : image refusée par le filtre de sécurité d'OpenAI (souvent une référence à un personnage de marque) :
// message clair en français, et UNE seule relance par image, avec une description réécrite par Claude encore plus
// éloignée de la référence (jamais de boucle).
function isSafetyMsg(m) { return /safety|moderation|copyright|trademark|likeness|public figure|content[_ ]?policy|rejected|not allowed|inappropriate|violat/i.test(String(m || '')); }
var SAFETY_FR = 'image refusée par le filtre de sécurité d’OpenAI (sans doute une personne réelle, ou une référence trop proche d’un personnage ou d’une marque protégés)';
// Point 623, plan B : la même scène sans aucun vrai nom, tirée automatiquement de la description refusée. Claude l'écrit ; sans clé Claude
// (ou s'il échoue), ChatGPT, dont la clé est forcément là puisque c'est OpenAI qui dessine.
function rewriteSafe(prompt) {
  var txt = 'PLAN B. Le générateur d’images a REFUSÉ cette description (filtre de sécurité ou droits d’auteur), sans doute parce qu’elle nomme une personne, une marque, un logo, un personnage ou une créature protégés : « ' + prompt + ' ». ' +
    'Réécris-la pour qu’elle passe : garde la MÊME scène, la même situation drôle, le même décor, le même style et les mêmes consignes de cadrage, mais retire TOUT nom propre (la règle des images à référence ne vaut plus ici). ' +
    'Personnage ou créature de fiction : une créature ou un personnage entièrement ORIGINAL, décrit en détail (morphologie, couleurs, yeux, attitude), qui joue le même rôle dans la scène, sans signe distinctif de la référence. ' +
    'Personne réelle : une personne anonyme décrite par son rôle, sa tenue et son attitude, sans chercher de ressemblance. Marque ou produit : un objet du même genre décrit par sa forme générale et sa matière, avec un logo INVENTÉ, abstrait et sans lettres. ' +
    'Donne exactement 1 idée : "fr" = l’idée en 6 à 12 mots en français, "prompt" = la description complète EN ANGLAIS.';
  function lire(j) { var x = (j.ideas || [])[0]; if (!x || !x.prompt) throw new Error('pas de réécriture'); return String(x.prompt); }
  return callClaude('i', txt).then(function (o) { return lire(o.j); }).catch(function (e) {
    console.warn('[TM] plan B par ChatGPT :', e);
    return TMAvisGPT.appelerJson(sysImages(), [{ type: 'text', text: txt }], SCHEMAS.i, 'plan_b', 'associations').then(lire);
  });
}
// Plan A : la description telle quelle. Refus (ou réponse sans image) : UN seul nouvel essai, avec le plan B.
function drawOne(key, prompt, size, opts) {
  return drawOne0(key, prompt, size, opts).catch(function (e) {
    if (!(e && (e.safety || e.vide)) || (opts && opts.noRetry)) throw e;
    var o2 = {}; for (var k in (opts || {})) o2[k] = opts[k]; o2.noRetry = true;
    if (typeof wst === 'function') wst('OpenAI a refusé cette référence : nouvel essai automatique, la même scène avec une créature originale…');
    return rewriteSafe(prompt).then(function (p2) { return drawOne0(key, p2, size, o2); }, function () { throw e; })
      .catch(function (e2) { throw (e2 && e2.safety) ? new Error(SAFETY_FR + ', même après un nouvel essai avec une créature originale : reformule l’idée') : e2; });
  });
}
function drawOne0(key, prompt, size, opts) {
  size = size || artSize();
  var model = oaiModel(), tr = !!(opts && opts.transparent), q = (opts && opts.quality) || (tr ? QUALITE_LOGO : 'low');
  function go(withQ) {
    var body = { model: model, prompt: prompt, n: 1, size: size };
    if (withQ) body.quality = q;
    if (tr) { body.background = 'transparent'; body.output_format = 'png'; }
    return fetch('https://api.openai.com/v1/images/generations', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key }, body: JSON.stringify(body) })
      .then(function (res) { return res.json().catch(function () { return {}; }).then(function (d) { return { res: res, d: d }; }); });
  }
  return go(true).then(function (r) {
    // Point 267 : pour les vignettes (strictQuality), jamais de nouvel essai sans qualité (le prix pourrait monter).
    if (!r.res.ok && r.res.status === 400 && /quality/i.test(JSON.stringify(r.d))) { if (opts && opts.strictQuality) { var qe = new Error('le modèle « ' + model + ' » refuse la qualité basse : vignettes arrêtées pour ne pas payer plus cher'); qe.stopSerie = true; throw qe; } q = null; return go(false); }
    if (!r.res.ok && r.res.status === 400 && tr && /background|output_format|transparen/i.test(JSON.stringify(r.d))) { tr = false; return go(true); }
    if (!r.res.ok && tailleRefusee(r.res.status, r.d) && size !== tailleClassique(size)) { size = tailleClassique(size); return go(!!q); }
    return r;
  }).then(function (r) {
    if (!r.res.ok) {
      var m = (r.d && r.d.error && r.d.error.message) || ('erreur ' + r.res.status);
      if (r.res.status === 401) throw TMErreurApi.erreur('openai', 401, r.d);   // point 299
      else if (r.res.status === 404 || /model/i.test(m) && /not|exist|found/i.test(m)) m = 'modèle « ' + model + ' » inconnu (change-le dans ⚙️ Paramètres → Clés API)';
      // Point 299 : 429 « plus de crédit / plafond » (série arrêtée) distinct de 429 « trop de demandes » (réessayer dans une minute).
      else if (r.res.status === 429 || /insufficient_quota|billing_hard_limit|billing/i.test(JSON.stringify(r.d))) { var pe = TMErreurApi.erreur('openai', r.res.status, r.d); if (pe.trop) pe.stopSerie = true; throw pe; }
      else if (isSafetyMsg(m) || (r.d && r.d.error && isSafetyMsg(r.d.error.code))) { var se = new Error(SAFETY_FR); se.safety = true; throw se; }
      else throw TMErreurApi.erreur('openai', r.res.status, r.d);   // point 299
      throw new Error(m);
    }
    var d0 = (r.d.data || [])[0] || {};
    if ((d0.b64_json || d0.url) && window.TMCost) TMCost.noter('images', priceOne(q || 'medium') || TMCost.DEFAUT.images);   // point 267 : prix de la qualité réellement demandée
    var u = d0.b64_json ? 'data:image/png;base64,' + d0.b64_json : d0.url;
    if (!u) { var ve = new Error('réponse sans image'); ve.vide = true; throw ve; }
    if (prompt.indexOf(MARQUE_LARGE) >= 0 && !(opts && opts.transparent)) noterLarge(u);   // point 800
    if (!(opts && (opts.transparent || opts.strictQuality))) TMCouleurs.noter(u);   // point 765 : couleur dominante retenue (illustrations seulement : ni logos, ni vignettes de style)
    return opts && opts.transparent ? detourer(u) : u;
  }).catch(function (e) {
    if (e && (e.safety || e.vide || e.stopSerie || e.status)) throw e;   // point 299 : erreur d’API déjà en français, code gardé
    var m = (e && e.message) || String(e);
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) m = 'connexion impossible à OpenAI';
    throw new Error(m);
  });
}
// Point 133 (14 décembre) : « Variantes de cette idée » (4 variantes au hasard) est retiré : on peaufine une image dans
// l'Atelier d'images (retouches précises cochées une à une, phrase libre, un seul bouton « Générer »).
// L'Atelier donne un cadrage neutre à toute image affichée : seul un cadrage changé compte comme réglé à la main.
// Point 800 : le cadrage neutre d'une image à scène large est son zoom de pose.
function cadree(it) { return !!(it.cad && (it.cad.z !== (largeDe(it) || 1) || it.cad.dx || it.cad.dy)); }
// Point 782 : chaque image garde son dernier cadrage (zoom, place) et sa lumière, PARTOUT où l'on change d'image : liste des illustrations,
// brouillon / version finie, dernières images essayées, galerie, Atelier, propositions d'optimisation. Au moment où une image en remplace une
// autre sur la carte, le cadrage de celle qui part est noté ici (par identifiant d'image, le temps de la page) ; quand elle revient, elle le
// retrouve tel quel, sans recadrage ni réglage automatiques. opts.cadrageDonne : l'appelant vient de régler le cadrage lui-même (Atelier).
var CADRAGES = {};
// Point 807 : l'illustration de la carte n'est plus là où le site l'a posée (ni son cadrage d'office, ni celui de son sujet repéré).
function cadrageMain(l) {
  if (!l) return false;
  var pos = [l.x, l.y, l.width, l.height], reperes = [l._cadreAuto, l._sujetPos].filter(Array.isArray);
  if (!reperes.length) { var m = { id: l._atlId, url: l.src, large: l._large }; TMAtelier.noterCadrage(m); return cadree(m); }
  return !reperes.some(function (p) { return pos.every(function (v, i) { return Math.abs(v - p[i]) < 1.5; }); });
}
function noterCadrageCarte() {
  var l = E.artLayer && E.artLayer(); if (!l || !l._atlId || !window.TMAtelier) return;
  var m = { id: l._atlId }; TMAtelier.noterCadrage(m); if (m.cad) CADRAGES[l._atlId] = { cad: m.cad, lum: m.lum };
}
function useImage(it, opts) {
  if (!it || !it.url) return;
  var remplace = opts && opts.remplace;   // point 176 : calque image à remplacer (celui d'où l'Atelier a été ouvert)
  var im = new Image(); im.crossOrigin = 'anonymous';
  im.onload = function () {
    var c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    c.getContext('2d').drawImage(im, 0, 0);
    var donne = !!(opts && opts.cadrageDonne), part = E.artLayer && E.artLayer(); if (!donne || (part && part._atlId !== it.id)) noterCadrageCarte();
    var memo = (!donne && it.id && CADRAGES[it.id]) || null, prop = !!(opts && opts.proposition) && !memo;
    if (memo) { it.cad = memo.cad; it.lum = memo.lum; }
    var lz = largeDe(it); if (lz) it.large = lz;
    // L'illustration précédente, quelle qu'elle soit (générée, déposée, celle de la carte d'origine), est remplacée, jamais empilée (E4, 248).
    E.retirerIllustrations();
    if (remplace && !remplace._isReference && !remplace._hzLogo && !remplace._logo) Object.keys(aLayers).forEach(function (id) { if (aLayers[id] === remplace) E.removeLayer(id); });
    var tpl = E.templateName();
    // Point 111 : l'image remplit toute la zone blanche. Point 129 : l'image reste ENTIÈRE (le cadre cache ce qui dépasse).
    var ok = window.TMImport && window.TMImport.placeArt(c, tpl, 'illustration générée', 'entiere');
    if (!ok) { wst('Ce modèle de carte n’a pas de fenêtre d’illustration connue.', true); return; }
    // Point 179 : l'idée et la description de l'image restent attachées à elle, pour les prochains titres et textes.
    if (aLayers[ok]) { aLayers[ok]._artIdea = it.fr || ''; aLayers[ok]._artPrompt = it.prompt || ''; var ns = nomDuStyle(it); if (ns) aLayers[ok]._artStyle = ns; }   // _artStyle : point 538, champ facultatif du RAW
    if (aLayers[ok] && it.q === 'low') aLayers[ok]._brouillon = true;   // point 491 : champ facultatif du RAW, seulement pour un brouillon
    // Point 142 : cadrage fait dans l'Atelier (déplacer, zoomer, dézoomer) appliqué tel quel sur la carte.
    if (aLayers[ok] && lz) aLayers[ok]._large = lz;   // point 800 : champ facultatif du RAW
    if (aLayers[ok] && (cadree(it) || (memo && it.cad))) cadApply(aLayers[ok], it.cad);
    else if (aLayers[ok] && lz && !(opts && opts.proposition)) { cadApply(aLayers[ok], { z: lz }); if (aLayers[ok]._cadreAuto) aLayers[ok]._cadreAuto = [aLayers[ok].x, aLayers[ok].y, aLayers[ok].width, aLayers[ok].height]; }
    // Point 148 : image agrandie par IA : la pastille dpi de la carte le dit (jamais confondue avec une vraie haute résolution).
    if (aLayers[ok] && it.agr) aLayers[ok]._agr = { f: Math.round(it.agr.f * 100) / 100 };
    // Point 312 : luminosité et contraste de l'Atelier, gardés dans le RAW (l'image d'origine reste intacte).
    // Point 160 (habillage 10) : + vignettage (v), seulement s'il y en a.
    if (aLayers[ok] && lumPropre(it.lum)) aLayers[ok]._lum = lumPropre(it.lum);
    // Point 159 : chaque image posée garde un identifiant, pour que « Peaufiner » la retrouve sur la carte.
    if (!it.id) it.id = idSuite('i');
    if (aLayers[ok]) aLayers[ok]._atlId = it.id;
    var pose = aLayers[ok], lumAuto = false;
    if (prop && pose && window.TMFinitions) {
      if (it.sujet) { pose._sujet = it.sujet; TMFinitions.cadrer(pose, true); }
      else if (!cadree(it)) TMFinitions.cadrer(pose);   // point 604 : même départ qu'une image importée, en attendant que Claude repère le sujet
      // Synthèse du journal (solution 3, 26 décembre) : lumière de départ calculée sur l'image elle-même (« Réglage auto »), plus de valeur
      // poussée au maximum. « Zéro » l'annule.
      if (!pose._lum) { TMFinitions.reglageAuto(pose); lumAuto = true; }
    }
    if (typeof drawProject === 'function') drawProject();
    if (typeof saveToHistory === 'function') saveToHistory();
    if (prop && pose && !it.sujet && !cadree(it)) centrerApres(it, pose, lumAuto);
    wst('Illustration mise sur la carte (style ' + (it.styles && it.styles.length > 1 ? it.styles.map(styleName).join(' + ') : styleName(it.style)) + ').');
  };
  im.onerror = function () { wst('Image illisible.', true); };
  im.src = it.url;
}

// E6 : une fois l'image posée, Claude repère son sujet et le site le met au milieu de la fenêtre (sauf si, pendant ce temps,
// l'image a été déplacée à la main, remplacée, ou si on a changé de carte).
function centrerApres(it, l, lumAuto) {
  if (!window.TMFinitions || /^(corporation|prelude)/.test(E.templateName() || '')) return;
  var av = [l.x, l.y, l.width, l.height].join(), lum0 = JSON.stringify(l._lum || 0);
  TMFinitions.localiser(it.url).then(function (s) {
    if (!s) return;
    it.sujet = s;
    var id = Object.keys(aLayers).filter(function (k) { return aLayers[k] === l || (l._atlId && aLayers[k] && aLayers[k]._atlId === l._atlId); })[0], q = id && aLayers[id];
    if (!q || q._verrou || [q.x, q.y, q.width, q.height].join() !== av) return;
    q._sujet = s;
    // La lumière n'est recalculée que si c'est encore celle du réglage automatique.
    if (TMFinitions.cadrer(q, true)) { if (lumAuto && JSON.stringify(q._lum || 0) === lum0) TMFinitions.reglageAuto(q); drawProject(); saveToHistory(); }
  }).catch(function (e) { console.warn('[TM]', e); });
}

// Point 142 : zone que l'illustration doit couvrir (coordonnées de la carte) : fenêtre du dessin (+3 px cachés par le
// cadre) ou, sur une corporation, le fond sous le cadre. Le cadrage de l'Atelier se mesure par rapport à elle :
// z = zoom (1 = l'image couvre juste la zone), dx / dy = décalage du centre de l'image en pixels de carte.
function artFrameRect(tpl) {
  if (E.imgGeoSync) E.imgGeoSync();
  var t = tpl || E.templateName() || '';
  if (/^corporation/.test(t) && window.HZ_BG) { var R = window.HZ_BG; return { x: R.x0, y: R.y0, w: R.x1 - R.x0, h: R.y1 - R.y0 }; }
  var aw = (window.TMImport && window.TMImport.artWindow) || {}, w = aw[t] || (/^prelude/.test(t) ? aw.prelude : null);
  if (!w) return null;
  return { x: w[0] - 3, y: w[1] - 3, w: w[2] - w[0] + 6, h: w[3] - w[1] + 6 };
}
function cadRect(iw, ih, cad, W) {
  W = W || artFrameRect(); if (!W || !iw || !ih) return null;
  var c = cad || {}, z = c.z || 1, k = Math.max(W.w / iw, W.h / ih) * z, w = iw * k, h = ih * k;
  return { x: W.x + W.w / 2 + (c.dx || 0) - w / 2, y: W.y + W.h / 2 + (c.dy || 0) - h / 2, w: w, h: h };
}
function cadApply(l, cad) {
  var r = cadRect(l.swidth, l.sheight, cad); if (!r) return;
  l.x = Math.round(r.x); l.y = Math.round(r.y); l.width = Math.round(r.w); l.height = Math.round(r.h);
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
      if (c) { var v = c.value; out.push({ id: v.id, thumb: v.thumb, fr: v.fr, prompt: v.prompt, style: v.style, t: v.t, q: v.q }); c.continue(); return; }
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
// Point 723 : chaque proposition est annoncée au journal d'apprentissage (js/journal-histoire.js).
function annoncer(k, l, consigne, demande) {
  document.dispatchEvent(new CustomEvent('tm-propositions', { detail: { carte: carteId(), genre: k === 't' ? 'titre' : 'ambiance', source: 'Claude, titres et ambiances', consigne: consigne || '', demande: demande || '',
    liste: l.map(function (x) { return k === 't' ? { titre: x.t, ambiance: x.f, pourquoi: x.idea, angle: x.angle } : { ambiance: x.t, ton: x.tone, angle: x.angle }; }) } }));
}
function annoncerImage(it, carte) {
  document.dispatchEvent(new CustomEvent('tm-image-proposee', { detail: { carte: carte || carteId(), url: it.url, idee: it.fr, prompt: it.prompt, style: it.style ? styleName(it.style) : '', qualite: { low: 'brouillon', medium: 'finie', high: 'haute' }[it.q] || '', source: it.source || '', consigne: it.consigne || '' } }));
}
// deja : image déjà annoncée (carte préparée en arrière-plan).
function galAdd(it, deja) {
  if (!it || !it.url) return;
  if (!deja) annoncerImage(it);
  galThumb(it.url).then(function (thumb) {
    var rec = { id: 'g' + Date.now() + '-' + Math.floor(Math.random() * 1e6), url: it.url, thumb: thumb, fr: it.fr || '', prompt: it.prompt || '', style: it.style, t: Date.now(), q: it.q }; if (largeDe(it)) rec.large = largeDe(it);
    return galDb().then(function (db) {
      var tx = db.transaction('img', 'readwrite'), os = tx.objectStore('img');
      os.put(rec);
      GAL.list.unshift({ id: rec.id, thumb: thumb, fr: rec.fr, prompt: rec.prompt, style: rec.style, t: rec.t, q: rec.q });
      while (GAL.list.length > GAL_MAX) os.delete(GAL.list.pop().id);
      tx.oncomplete = function () { if (tab === 'wri') renderWritingKeep(); };
      setTimeout(function () { if (tab === 'wri') renderWritingKeep(); }, 0);
    });
  }).catch(function () {});
}
// Point 785 : « Améliorer » sous un brouillon de « Toutes mes images ». Le brouillon va sur la carte ; sa version finie le remplace dès qu'elle
// arrive (si la carte n'a pas changé entre-temps) et s'ajoute à la galerie. Le brouillon reste dans la galerie.
function affinerGalerie(id) {
  var g = GAL.list.filter(function (x) { return x.id === id; })[0]; if (!g || g.finit) return Promise.resolve(false);
  if (!lsGet(LS_OAI)) { wst('Ajoute ta clé API OpenAI dans ⚙️ Paramètres → Clés API.', true); openKeys(); return Promise.resolve(false); }
  g.finit = true; g.finErr = ''; renderWritingKeep();
  return galGet(id).then(function (rec) {
    if (!rec) throw new Error('Image introuvable.');
    var cid = carteId() || ''; useImage(rec, { proposition: true }); wst('OpenAI dessine la version finie du brouillon (20 secondes)…');
    return TMAtelier.finir(rec, 'medium').then(function (url) {
      var n = { url: url, fr: rec.fr, prompt: rec.prompt, style: rec.style, q: 'medium', de: rec.url, source: 'version finie d’un brouillon' };
      galAdd(n);
      var l = (carteId() || '') === cid && E.artLayer && E.artLayer(), pose = !!(l && l._atlId === rec.id);
      if (pose) { useImage(n, { proposition: true }); if (window.TMOptim) TMOptim.imageRetouchee(n); }
      wst('Version finie prête' + (pose ? ' et posée sur la carte' : ' : elle est dans « Toutes mes images »') + '. Le brouillon reste dans la liste.'); return true;
    });
  }).catch(function (e) { g.finErr = (e && e.message) || String(e); wst(g.finErr, true); return false; }).then(function (ok) { delete g.finit; renderWritingKeep(); return ok; });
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
    '<input class="as-in" id="key-claude" type="password" autocomplete="off" placeholder="sk-ant-…"><div data-niveaux-de="claude"></div>' +
    '<div class="smod-label" style="margin:8px 0 4px">Clé OpenAI : illustrations, avis ChatGPT et propositions de « Optimiser »</div>' +
    '<input class="as-in" id="key-openai" type="password" autocomplete="off" placeholder="sk-…"><div data-niveaux-de="chatgpt"></div>' +
    '<div class="smod-row" style="margin-top:6px"><span class="smod-label">Modèle d’image</span><select class="as-in" id="key-oai-model" style="width:60%"></select></div>' +
    '<div class="smod-label">Qualité des images : les illustrations arrivent en brouillon (qualité basse, bien moins chère), sauf si tu choisis « Normal » ou « Élevé » dans l’Atelier d’images. « Améliorer cette image » dessine une nouvelle image, en qualité moyenne ou haute, d’après l’idée de celle que tu gardes : elle peut être différente. Le brouillon n’est pas perdu.</div>' +
    '<div class="smod-row"><span class="smod-label">Autre modèle (nom exact)</span><input class="as-in" id="key-oai-custom" style="width:60%" placeholder="facultatif"></div>' +
    '<div class="smod-row"><button class="smod-btn" id="key-save">Enregistrer</button><button class="smod-btn" id="key-forget">Effacer les clés</button></div>' +
    '<div class="smod-label" id="key-msg">Les clés restent dans ce navigateur, elles ne sont envoyées qu’à Anthropic et OpenAI.</div>';
  host.insertBefore(sec, host.firstChild);
  $('key-save').onclick = function () {
    var sh = S(), c = $('key-claude').value.trim(), o = $('key-openai').value.trim(), cu = $('key-oai-custom').value.trim();
    if (sh) { if (c) lsSet(sh.lsKey, c); else try { localStorage.removeItem(sh.lsKey); } catch (e) { console.warn("[TM]", e); } }
    if (o) lsSet(LS_OAI, o); else try { localStorage.removeItem(LS_OAI); } catch (e) { console.warn("[TM]", e); }
    lsSet(LS_OAI_M, cu || $('key-oai-model').value);
    $('key-msg').textContent = '✅ Enregistré : clé Claude ' + (c ? 'présente' : 'absente') + ', clé OpenAI ' + (o ? 'présente' : 'absente') + '.';
    syncKeyFields(); TMCost.rafraichir(); if (tab === 'wri') renderWritingKeep();
    // Point 494 : « Enregistrer » ferme aussi la fenêtre ; le message part avec elle, il est donc redit en bas de l'écran.
    closeSettings(); if (window.TMErgo && TMErgo.toast) TMErgo.toast($('key-msg').textContent.replace(/^✅ /, ''));
  };
  $('key-forget').onclick = function () {
    var sh = S(); try { if (sh) localStorage.removeItem(sh.lsKey); localStorage.removeItem(LS_OAI); } catch (e) { console.warn("[TM]", e); }
    fillKeys(); $('key-msg').textContent = 'Clés effacées de ce navigateur.'; syncKeyFields(); if (tab === 'wri') renderWritingKeep();
  };
  fillKeys(); TMNiveaux.rendre(sec);
  var btn = $('settings-btn'); if (btn) btn.addEventListener('click', fillKeys);
}
function fillKeys() {
  var sh = S(); if (!$('key-claude')) return;
  $('key-claude').value = (sh && lsGet(sh.lsKey)) || '';
  $('key-openai').value = lsGet(LS_OAI) || '';
  var m = oaiModel();
  $('key-oai-model').innerHTML = Object.keys(OAI_MODELS).map(function (k) { return '<option value="' + k + '">' + esc(OAI_MODELS[k]) + '</option>'; }).join('') +
    (OAI_MODELS[m] ? '' : '<option value="' + esc(m) + '">' + esc(m) + '</option>');
  $('key-oai-model').value = m; $('key-oai-custom').value = '';
}
// Les champs de clé des autres fenêtres (import, équilibrage, générateur) suivent.
function syncKeyFields() { var sh = S(); ['imp-key', 'eq-key', 'gen-key'].forEach(function (id) { if ($(id) && sh) $(id).value = lsGet(sh.lsKey) || ''; }); }
function openKeys() {
  try { openSettings(); switchSettingsTab('params'); } catch (e) { console.warn("[TM]", e); }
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
  // Point 227 (16 décembre) : seulement le total ; le détail est dans un menu déroulant fermé au départ.
  var F = TMCost.format, h = '<div class="smod-section-title">Dépenses d’API</div>';
  if (!l.length) h += '<div class="smod-label">Aucune dépense notée pour l’instant.</div>';
  else {
    h += '<div class="smod-label"><b>Total : ' + F(tot) + '</b> (' + l.length + ' appel' + (l.length > 1 ? 's' : '') + ')</div>';
    h += '<details class="dep-detail"><summary class="smod-label">Voir le détail</summary>';
    h += '<div class="smod-label" style="margin-top:6px">Estimation des sommes payées avec tes clés (gardée dans ce navigateur). Le montant exact est sur ta facture Anthropic / OpenAI.</div>';
    h += '<div class="smod-label" style="margin-top:6px">Par fonction</div><table>' + Object.keys(byK).sort(function (x, y) { return byK[y] - byK[x]; }).map(function (x) {
      return '<tr><td>' + esc(TMCost.NOMS[x] || x) + '</td><td class="n">' + F(byK[x]) + '</td></tr>'; }).join('') + '</table>';
    h += '<div class="smod-label">Par jour</div><table>' + Object.keys(byD).slice(0, 14).map(function (x) { return '<tr><td>' + esc(x) + '</td><td class="n">' + F(byD[x]) + '</td></tr>'; }).join('') + '</table>';
    h += '<div class="smod-label">Derniers appels</div><table>' + l.slice(0, 60).map(function (e) {
      var d = new Date(e.t);
      return '<tr><td>' + esc(d.toLocaleDateString('fr-FR') + ' ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })) + '</td><td>' + esc(TMCost.NOMS[e.k] || e.k) + (TMNiveaux.MODELES[e.m] ? '<br><small>' + esc(TMNiveaux.MODELES[e.m].nom) + '</small>' : '') + '</td><td class="n">' + F(e.usd) + '</td></tr>';
    }).join('') + '</table>';
    h += '<div class="smod-row"><button class="smod-btn" id="dep-reset">Remettre à zéro</button></div></details>';
  }
  var ouvert = sec.querySelector('details.dep-detail[open]');
  sec.innerHTML = h;
  if (ouvert && sec.querySelector('details.dep-detail')) sec.querySelector('details.dep-detail').open = true;
  var rz = $('dep-reset'); if (rz) rz.onclick = function () { TMCost.vider(); renderDepenses(); TMCost.majBoutons && TMCost.majBoutons(); };
}
function boot() { mount(); keysSection(); depensesSection(); galLoad(); logoHistLoad().then(function () { if (tab === 'wri') renderWritingKeep(); }); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
// Point 15 : outils partagés avec l'Atelier d'images (js/atelier-images.js).
var IMG_API = { galerie: { ajouter: galAdd, liste: function () { return GAL.list; }, ameliorer: affinerGalerie }, sysTextes: sysTextes, sysImages: sysImages, annoncerImage: annoncerImage, LOGO_CAT: LOGO_CAT, LOGO_KEYS: LOGO_KEYS, logoDraw: logoDraw, logoLib: logoLib, logoPrompt: logoPrompt, logoConcepts: logoConcepts, logoHistAdd: logoHistAdd, logoHistLoad: logoHistLoad, logoHistGet: logoHistGet, logoState: LOGO, logoHist: LOGO_HIST, logoName: logoName, useLogo: useLogo, detourer: detourer, dictate: dictate, STYLES: STYLES, styleOf: styleOf, nomDuStyle: nomDuStyle, styleName: styleName, styleText: styleText, stylesText: stylesText, vignetteHtml: vignetteHtml, vignettesManquantes: vignettesManquantes, creerVignettes: creerVignettes, vignettesCharger: vignettesCharger, vignettesCreees: vignettesCreees, vignettesZip: vignettesZip, vignettePrompt: vignettePrompt, vignetteCout: vignetteCout, fmtCoutVg: fmtCoutVg, fmtEur: fmtEur, VG_PLAFOND_EUR: VG_PLAFOND_EUR, USD_EUR: USD_EUR, FAMILLES: FAMILLES, stylesParFamille: stylesParFamille, ART_RULES: ART_RULES, artRules: artRules, NOMS_IMAGE: NOMS_IMAGE, iconicRule: iconicRule, rewriteSafe: rewriteSafe, drawOne: drawOne, useImage: useImage, galAdd: galAdd, galGet: galGet, callClaude: callClaude, ask: ask,
  priceOne: priceOne, artFrameRect: artFrameRect, cadApply: cadApply, cadRect: cadRect, oaiModel: oaiModel, artSize: artSize, artRatio: artRatio, suivreConsigne: suivreConsigne, largeDe: largeDe, noterLarge: noterLarge, tailleRatio: tailleRatio, tailleClassique: tailleClassique, tailleRefusee: tailleRefusee, coutImg: coutImg, fmtUsd: fmtUsd, keyOai: function () { return lsGet(LS_OAI); }, openKeys: function () { openKeys(); }, wst: wst, SPIN: SPIN, isSafetyMsg: isSafetyMsg, SAFETY_FR: SAFETY_FR };
// 🗂️ Mes cartes et vérification avant export : verdict de l'équilibrage en direct ('ok', 'warn', 'bad' ou null).
function verdictCourant() {
  try { if (!E || !E.balanceInput || !TB()) return null; lireEquil(); var p = prep(E.balanceInput()), c = calc(p.r); return c && c.verdict ? c.verdict[0] : null; }
  catch (e) { console.warn('Verdict d’équilibrage indisponible', e); return null; }
}
// Points 240 et 241 (22 décembre) : la zone à droite de la carte (js/zone-rapide.js) se sert des mêmes propositions que la colonne Écriture.
// k = 't' (titres), 'f' (textes d'ambiance) ou 'i' (illustrations).
var RAPIDE = {
  liste: function (k) { propsSuivre(); return k === 't' ? W.titles : k === 'f' ? W.flavors : IMG.items; },
  occupe: function (k) { return !!(k === 'i' ? IMG.busy : busy[k] || busy[k + '1']); },
  demander: function (k) { return k === 'i' ? images(true, 4) : generate(k); },
  affiner: function (i, q) { return affinerProposition(IMG.items[i], q, true); }, echanger: echangerBrouillon,   // point 763
  poser: function (k, i) {
    if (k === 'i') { useImage(IMG.items[i], { proposition: true }); return true; }
    return poserProp(k, i) !== false;
  },
  cout: function (k) { return k === 'i' ? coutImg(4, true) : cout(k === 't' ? 'titres' : 'ambiance'); },
  cle: function (k) { return !!lsGet(k === 'i' ? LS_OAI : S().lsKey); },
  message: function () { return _wst; },
  consigne: function (k, v) { if (v !== undefined) W.cons[k] = v; return W.cons[k]; }, exemple: function (k) { return CONSIGNE_EX[k]; },   // point 297
  placeAmbiance: placeAmbiance, placeTexte: placeTexte, regenerer: regenerer, precedentes: precedentes, revoir: revoirAvant, lignesVoulues: lignesVoulues, tientLignes: tientLignes, longueurRegle: longueurRegle,
  styleName: styleName, lignes: flavorLines, titreTient: function (t) { return /native/.test(fitLabel(t)); },
  idee: function (v) { if (v === undefined) return ideeAuteur(); W.hint = { t: v, f: '', i: '' }; saveW(); return v; }
};
window.TMAssist = { vus: dejaVus, rapide: RAPIDE, NB_PROPS: NB_PROPS, voirAvis: voirAvis, dicter: function (btn, onText) { dictate('sg', btn, { onText: onText }); }, img: IMG_API, verdictCourant: verdictCourant, autoCost: autoCost, figerPrix: figerPrix, autoImage: function () { try { setTab('wri'); } catch (e) { console.warn("[TM]", e); } return images(true, 1, true); }, hasImageKey: function () { return !!lsGet(LS_OAI); }, resetCard: resetCard, carteChangee: carteChangee,
  // Point 164 : idées de l'Atelier d'images (💡) gardées avec la carte.
  ideesAtelier: function (l) { if (l === undefined) { propsSuivre(); return W.idAtl || null; } propsSuivre(); W.idAtl = l && l.length ? l : null; propsGarder(); return W.idAtl; }, tick: function () { lastSig = ''; tick(); }, setTab: setTab, styles: STYLES, renderWriting: renderWriting, state: { W: W, IMG: IMG, bal: bal } };
})();
