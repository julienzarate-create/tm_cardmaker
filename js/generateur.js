(function () {
'use strict';
function $(id) { return document.getElementById(id); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { return false; } }
function S() { return (window.TMImport && window.TMImport.shared) || null; }
var LS_HIST = 'tm_gen_history', MAX_HIST = 80;
var TAG_FR = { building: 'Construction', space: 'Espace', science: 'Science', power: 'Énergie', earth: 'Terre', jovian: 'Jovien', venus: 'Vénus',
  plant: 'Plante', microbe: 'Microbe', animal: 'Animal', city: 'Cité', event: 'Événement', wild: 'Joker', moon: 'Lune', mars: 'Mars' };
var TYPE_FR = { green: 'Verte', red: 'Rouge', blue: 'Bleue', prelude: 'Prélude', corporation: 'Corporation' };
var KIND_OF = { green: 'automated', red: 'event', blue: 'active', prelude: 'prelude', corporation: 'corporation' };
// Pistes d'inspiration tirées au hasard quand aucun thème n'est donné, pour varier les cartes.
var SPARKS = ['volcans', 'calottes polaires', 'tempêtes de poussière', 'satellites de Jupiter', 'commerce avec la Terre', 'bactéries extrêmophiles',
  'ascenseur spatial', 'mines d’astéroïdes', 'serres géantes', 'politique martienne', 'tourisme spatial', 'énergie géothermique', 'lichens',
  'cités sous dôme', 'comètes', 'nuages de Vénus', 'colonies lunaires', 'recherche scientifique', 'robots autonomes', 'océans souterrains',
  'élevage', 'aimants planétaires', 'contrebande', 'cartographie', 'médias', 'banques', 'lanceurs réutilisables', 'phytoplancton', 'Phobos', 'Titan'];

var st = { abort: null, busy: false };
function hist() { try { var h = JSON.parse(lsGet(LS_HIST) || '[]'); return Array.isArray(h) ? h : []; } catch (e) { return []; } }
function saveHist(h) {
  // Si le navigateur manque de place, on retire les plus anciennes cartes non gardées.
  while (!lsSet(LS_HIST, JSON.stringify(h)) && h.length) {
    var i = -1; for (var j = h.length - 1; j >= 0; j--) if (!h[j].kept) { i = j; break; }
    if (i < 0) break; h.splice(i, 1);
  }
}
function status(msg, isErr) { var el = $('gen-status'); el.textContent = msg || ''; el.style.color = isErr ? '#ff8a7a' : ''; }
function renderStats() {
  var sh = S(), el = $('gen-stats'); if (!sh || !el) return;
  var s = sh.getStats();
  el.textContent = s.count ? (s.count + ' appel(s) à Claude (import, équilibrage, générateur), ' + sh.fmtUsd(s.usd) + ' au total, ' + sh.fmtUsd(s.usd / s.count) + ' en moyenne.') : 'Aucun appel pour l’instant.';
}

function openGen() {
  var sh = S();
  if (!sh || !window.TMBalance) { alert('Les modules d’import et d’équilibrage ne sont pas chargés.'); return; }
  $('gen-key').value = lsGet(sh.lsKey) || '';
  var sel = $('gen-model');
  sel.innerHTML = Object.keys(sh.models).map(function (k) { return '<option value="' + k + '">' + esc(sh.models[k].label) + '</option>'; }).join('');
  sel.value = sh.models[lsGet(sh.lsModel)] ? lsGet(sh.lsModel) : 'claude-opus-5-5';
  renderStats(); status(''); renderList();
  var has = window.TMBalance.hasCardInProgress();
  $('gen-from-current').disabled = !has;
  $('gen-from-info').textContent = has ? 'Astuce : pose d’abord dans l’éditeur ce que tu veux imposer (type de carte, badges, coût, prérequis, une icône…).'
    : 'Aucune carte ouverte : le générateur part de zéro. Pour bloquer des éléments, commence une carte dans l’éditeur puis rouvre le générateur.';
  $('gen-overlay').classList.remove('hidden');
}
function closeGen() { if (st.abort) st.abort.abort(); $('gen-overlay').classList.add('hidden'); }

// ---------- Demande à Claude ----------
var LEVELS = ['simple', 'moyenne', 'complexe'];
var LEVEL_FR = { simple: 'Simple', moyenne: 'Moyenne', complexe: 'Complexe' };
function buildSchema() {
  var imp = window.TMImport.buildSchema(), bal = window.TMBalance.buildSchema();
  var one = { type: 'object', additionalProperties: false, required: ['fiche', 'balance'], properties: { fiche: imp, balance: bal } };
  var props = {}; LEVELS.forEach(function (l) { props[l] = one; });
  return { type: 'object', additionalProperties: false, required: LEVELS.slice(), properties: props };
}
function buildSystemPrompt() {
  return [
    'Tu es un créateur de cartes fan-made pour Terraforming Mars, très bon en équilibrage. Tu INVENTES une carte nouvelle, originale, jouable et amusante, qui respecte les règles et le vocabulaire officiel français du jeu.',
    'Tu proposes TROIS versions de la carte demandée : "simple", "moyenne" et "complexe". Chaque version a deux parties : "fiche" (le contenu de la carte, au format décrit dans la PARTIE A) et "balance" (son analyse d’équilibrage, au format décrit dans la PARTIE B).',
    '- simple : 1 ou 2 effets clairs, faciles à lire (mais pas une carte banale ni une copie d’une carte officielle).',
    '- moyenne : 3 ou 4 éléments qui se combinent (par ex. production + ressource + condition, ou un effet lié à un badge).',
    '- complexe : une vraie mécanique (action ou effet permanent, conversion, choix entre deux options, ressources sur la carte, PV par ressource, interaction avec d’autres badges ou joueurs), riche mais toujours jouable et lisible.',
    '- Les trois versions gardent la même idée et respectent toutes les contraintes et les éléments bloqués ; seule la complexité des effets change.',
    '',
    'RÈGLES DE CRÉATION',
    '- La carte doit être originale : pas une copie d’une carte officielle, ni d’une carte déjà générée (liste fournie).',
    '- Le titre explique les effets et colle à l’illustration (titre court en MAJUSCULES, en français). Texte d’ambiance court et assorti, sans point final.',
    '- Les effets utilisent uniquement les icônes du site (liste de la PARTIE A) pour que la carte puisse être construite.',
    '- Comme il n’y a pas d’image : dans "fiche", language = "fr", title.source = title.fr = ton titre, title.coherent = true, title.short = ton titre, title.reason = "", title.shortFlavor = texte d’ambiance ;',
    '  description.source = description.fr et flavor.source = flavor.fr (en français) ; artBox = null ; ignored = [] ; uncertain = [] ; cardFound = true.',
    '- "artPrompt" : un prompt Midjourney en anglais, détaillé, pour l’illustration (style science-fiction réaliste de Terraforming Mars).',
    '- Mets un coût cohérent avec le barème (le site le recalculera de toute façon) et le même coût dans fiche.cost et balance.cost (null pour un Prélude).',
    '- Respecte strictement les contraintes données (type, badges, coût maximum, extension, description). Si on te donne une carte en cours avec des éléments déjà posés, ces éléments sont BLOQUÉS : garde-les tels quels (type de carte, coût imprimé s’il n’est pas la valeur par défaut, titre, badges, prérequis, textes, icônes) et construis la carte autour. Les textes par défaut du site (ex. « NOM DE LA CARTE », « Description de carte… », « Texte d’ambiance ! ») ne sont pas bloqués : remplace-les.',
    '',
    '========== PARTIE A : FORMAT DE LA FICHE (même format que l’import de carte ; ici tu décris la carte que tu inventes au lieu de lire une image) ==========',
    window.TMImport.buildSystemPrompt(),
    '',
    '========== PARTIE B : ANALYSE D’ÉQUILIBRAGE (champ "balance") ==========',
    window.TMBalance.buildSystemPrompt()
  ].join('\n');
}
var DEFAULT_TEXTS = null;
function defaultTexts() {
  if (DEFAULT_TEXTS) return DEFAULT_TEXTS;
  var set = {};
  try {
    ['fr', 'en'].forEach(function (l) { var d = (typeof I18N !== 'undefined' && I18N[l]) || {}; Object.keys(d).forEach(function (k) { if (/^default_/.test(k)) set[String(d[k])] = 1; }); });
    if (typeof DEFAULT_CARD_TEXTS !== 'undefined') Object.keys(DEFAULT_CARD_TEXTS).forEach(function (k) { [].concat(DEFAULT_CARD_TEXTS[k]).forEach(function (v) { set[String(v)] = 1; }); });
  } catch (e) {}
  set['FAN MADE'] = 1;
  DEFAULT_TEXTS = set; return set;
}
function useCurrent() { return $('gen-from-current').checked && window.TMBalance.hasCardInProgress(); }
function currentCardForGen() {
  var defs = defaultTexts();
  var lines = window.TMBalance.currentCardText().split('\n').map(function (l) {
    var m = l.match(/^- Texte « ([\s\S]*) »/);
    if (m && defs[m[1]]) return l + ' [texte par défaut du site : NON bloqué, à remplacer]';
    if (m && m[1] === '10') return l + ' [10 est le coût par défaut du site : NON bloqué]';
    if (/requisites\/normal/.test(l)) return l + ' [case de prérequis vide par défaut : NON bloquée]';
    return l;
  });
  var tpl = (typeof currentTemplateName !== 'undefined' && currentTemplateName) ? 'Modèle de carte choisi : ' + currentTemplateName + '\n' : '';
  return 'CARTE EN COURS (éléments BLOQUÉS) :\n' + tpl + lines.join('\n');
}
function constraintsText() {
  var t = $('gen-type').value, t1 = $('gen-tag1').value, t2 = $('gen-tag2').value, mx = $('gen-maxcost').value, ex = $('gen-exp').value, th = ($('gen-theme').value || '').trim();
  var lines = ['Invente une nouvelle carte, en 3 versions (simple, moyenne, complexe).'];
  if (th) lines.push('Description de la carte voulue (à suivre de près) : ' + th);
  if (useCurrent()) lines.push(currentCardForGen());
  lines.push('Contraintes :');
  lines.push('- Type : ' + (t ? TYPE_FR[t] + ' (cardType "' + t + '")' : (useCurrent() ? 'celui de la carte en cours' : 'au choix, varie les types')));
  var tags = [t1, t2].filter(function (x) { return x && x !== 'none'; });
  if (t1 === 'none' && t2 === 'none') lines.push('- Badges : aucun badge');
  else if (tags.length) lines.push('- Badges imposés : ' + tags.map(function (x) { return TAG_FR[x] + ' (' + x + ')'; }).join(' et ') + (t1 === 'none' || t2 === 'none' ? ', et aucun autre' : ', tu peux en ajouter un autre si c’est logique'));
  else lines.push('- Badges : au choix');
  if (mx !== '') lines.push('- Coût maximum : ' + Number(mx) + ' M€ (ne le dépasse pas)');
  lines.push('- Extension : ' + (ex || 'au choix (toutes les extensions sont permises)'));
  if (!th && !useCurrent()) lines.push('- Piste d’inspiration tirée au hasard (libre de t’en écarter) : ' + SPARKS[Math.floor(Math.random() * SPARKS.length)]);
  var prev = hist().slice(0, 25).map(function (c) { return c.fiche && c.fiche.title && c.fiche.title.fr; }).filter(Boolean);
  if (prev.length) lines.push('Cartes déjà générées, à ne pas refaire : ' + prev.join(' ; '));
  lines.push('Graine de variété : ' + Math.floor(Math.random() * 1e6));
  return lines.join('\n');
}
function userContent(useSchema) {
  var content = [];
  if (useCurrent()) { try { content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: window.TMBalance.currentCardB64() } }); } catch (e) {} }
  content.push({ type: 'text', text: constraintsText() + (useSchema ? '' : '\nRéponds uniquement en JSON conforme à ce schéma : ' + JSON.stringify(buildSchema())) });
  return content;
}
function callClaude(key, model, useSchema, signal) {
  var sh = S();
  var body = {
    model: model, max_tokens: 32000, output_config: { effort: 'medium' },
    system: [{ type: 'text', text: buildSystemPrompt(), cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: userContent(useSchema) }]
  };
  if (useSchema) body.output_config.format = { type: 'json_schema', schema: buildSchema() };
  return fetch(sh.apiUrl, {
    method: 'POST', signal: signal,
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': sh.apiVersion, 'anthropic-dangerous-direct-browser-access': 'true' },
    body: JSON.stringify(body)
  }).then(function (res) { return res.json().catch(function () { return {}; }).then(function (data) { return { res: res, data: data }; }); });
}

// ---------- Coût fixé par le barème ----------
function settleCost(fiche, bal) {
  var B = window.TMBalance;
  var type = fiche.cardType;
  if (KIND_OF[type]) bal.kind = KIND_OF[type];
  var c;
  if (bal.kind === 'prelude') { bal.cost = null; fiche.cost = null; }
  else if (bal.kind === 'corporation') {
    bal.cost = 0; c = B.compute(bal);
    var start = c.startAdvice;
    bal.cost = start; fiche.cost = start;
  } else {
    c = B.compute(bal);
    if (typeof c.cost === 'number') {
      var cost = c.cost;
      bal.cost = cost; fiche.cost = cost;
    }
  }
  c = B.compute(bal);
  return c;
}
function generate() {
  var sh = S();
  var key = ($('gen-key').value || '').trim();
  if (!key) { status('Ajoute ta clé API Anthropic dans les réglages ci-dessus.', true); $('gen-settings').open = true; return; }
  if (st.busy) return;
  lsSet(sh.lsKey, key);
  var model = $('gen-model').value; lsSet(sh.lsModel, model);
  st.busy = true; $('gen-go').disabled = true; $('gen-cancel').style.display = '';
  status('Claude invente 3 versions… (environ 40 à 90 secondes)');
  st.abort = new AbortController();
  var signal = st.abort.signal;
  callClaude(key, model, true, signal).then(function (r) {
    if (!r.res.ok && r.res.status === 400 && /output_config|format|schema/i.test(JSON.stringify(r.data))) return callClaude(key, model, false, signal);
    return r;
  }).then(function (r) {
    if (!r.res.ok) throw new Error(sh.apiErrorMessage(r.res, r.data));
    var cost = sh.usageCost(model, r.data.usage); sh.addStats(cost); renderStats();
    if (r.data.stop_reason === 'refusal') throw new Error('Claude a refusé de générer cette carte.');
    var text = (r.data.content || []).filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('');
    var out;
    try { out = sh.extractJson(text); } catch (e) { throw new Error('Réponse illisible (' + (r.data.stop_reason || 'inconnue') + '). Réessaie.'); }
    var gid = Date.now() + '-' + Math.floor(Math.random() * 1e4);
    var prompt = ($('gen-theme').value || '').trim(), fromCur = useCurrent();
    var items = LEVELS.map(function (l) {
      var it = makeItem(out && out[l]); it.group = gid; it.level = l; it.prompt = prompt; it.fromCurrent = fromCur; return it;
    });
    var item = items[items.length - 1];
    var h = hist(); for (var k = items.length - 1; k >= 0; k--) h.unshift(items[k]);
    while (h.length > MAX_HIST) { var i = -1; for (var j = h.length - 1; j >= 0; j--) if (!h[j].kept) { i = j; break; } if (i < 0) break; h.splice(i, 1); }
    saveHist(h); renderList();
    var mx = $('gen-maxcost').value;
    var over = mx !== '' && items.some(function (it) { return it.fiche.cost !== null && it.fiche.cost > Number(mx); });
    status('3 versions générées (' + sh.fmtUsd(cost) + ').' + (over ? ' ⚠️ Un coût calculé dépasse ton coût maximum.' : ''));
  }).catch(function (e) {
    if (e && e.name === 'AbortError') { status('Génération annulée.'); return; }
    var m = (e && e.message) || String(e);
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) m = 'Connexion impossible à l’API Anthropic (réseau ou blocage du navigateur).';
    status(m, true);
  }).then(function () { st.busy = false; st.abort = null; $('gen-go').disabled = false; $('gen-cancel').style.display = 'none'; });
}
function makeItem(out) {
  out = out && typeof out === 'object' ? out : {};
  var fiche = window.TMImport.sanitize(out.fiche || {});
  fiche.cardFound = true;
  var bal = window.TMBalance.sanitize(out.balance || {});
  if (!bal.name) bal.name = fiche.title && fiche.title.fr || '';
  var calc = settleCost(fiche, bal);
  return { id: Date.now() + '-' + Math.floor(Math.random() * 1e6), date: new Date().toISOString(), kept: false, fiche: fiche, balance: bal,
    verdict: calc.verdict || null, headline: calc.headline || '' };
}

// ---------- Affichage de l'historique ----------
function cardHtml(c) {
  var f = c.fiche || {}, b = c.balance || {};
  var type = TYPE_FR[f.cardType] ? f.cardType : 'green';
  var title = (f.title && (f.title.short || f.title.fr)) || b.name || 'Sans titre';
  var tags = (f.tags || []).map(function (t) { return TAG_FR[t] || t; }).join(', ');
  var req = f.requirement ? ((f.requirement.mode === 'max' ? 'Maximum ' : '') + (f.requirement.valueText || '') + ' ' + (f.requirement.icons || []).map(function (i) { return i.split('/')[1]; }).join(' ')) : '';
  var vp = f.vp ? (f.vp.kind === 'per_resource' ? f.vp.value + ' PV / ' + f.vp.per + ' ' + String(f.vp.resource || '').split('/')[1] : f.vp.value + ' PV') : '';
  var v = c.verdict || ['none', 'non calculé'];
  var h = '<div class="gen-card' + (c.kept ? ' kept' : '') + '" data-id="' + esc(c.id) + '">';
  h += '<div class="gen-head gen-t-' + type + '">' + (f.cost !== null && f.cost !== undefined ? '<div class="gen-cost">' + esc(f.cost) + '</div>' : '') +
    '<div><div class="gen-title">' + esc(String(title).toLocaleUpperCase('fr-FR')) + '</div><div style="font-size:10px;color:#eee">' + esc(TYPE_FR[type]) + (tags ? ' · ' + esc(tags) : '') + '</div></div>' +
    (c.level ? '<span class="gen-level">' + esc(LEVEL_FR[c.level] || c.level) + '</span>' : '') + '</div>';
  h += '<div class="gen-body"><span class="gen-verdict gen-v-' + esc(v[0]) + '">' + esc(v[1]) + '</span>';
  if (c.headline) h += '<div class="gen-meta">' + esc(c.headline) + '</div>';
  if (req || vp) h += '<div class="gen-meta">' + (req ? 'Prérequis : ' + esc(req) : '') + (req && vp ? ' · ' : '') + (vp ? esc(vp) : '') + '</div>';
  if (f.effectAction && f.effectAction.fr) h += '<p><b>' + (f.effectAction.kind === 'action' ? 'Action' : 'Effet') + ' :</b> ' + esc(f.effectAction.fr.replace(/^(Action|Effet)\s*:\s*/i, '')) + '</p>';
  if (f.description && f.description.fr) h += '<p>' + esc(f.description.fr) + '</p>';
  if (f.flavor && f.flavor.fr) h += '<p class="gen-flavor">' + esc(f.flavor.fr) + '</p>';
  if (b.explanation) h += '<div class="gen-meta">' + esc(b.explanation) + '</div>';
  if (f.artPrompt) h += '<div class="gen-prompt">🎨 ' + esc(f.artPrompt) + '</div>';
  h += '</div><div class="gen-actions">' +
    '<button class="btn btn-p" type="button" data-act="create">Créer cette carte</button>' +
    '<button class="btn btn-g" type="button" data-act="keep">' + (c.kept ? '⭐ Gardée' : '☆ Garder') + '</button>' +
    (f.artPrompt ? '<button class="btn btn-g" type="button" data-act="copy">Copier le prompt</button>' : '') +
    '<button class="btn btn-g" type="button" data-act="del">🗑</button></div></div>';
  return h;
}
function renderList() {
  var h = hist(), only = $('gen-only-kept').checked;
  var list = only ? h.filter(function (c) { return c.kept; }) : h;
  var out = [], last = null;
  list.forEach(function (c) {
    var g = c.group || c.id;
    if (g !== last && !only) {
      var d = new Date(c.date);
      out.push('<div class="gen-group"><b>' + esc(isNaN(d) ? '' : d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })) + '</b>' +
        (c.fromCurrent ? ' · à partir de la carte en cours' : '') + (c.prompt ? ' · « ' + esc(c.prompt.length > 140 ? c.prompt.slice(0, 137) + '…' : c.prompt) + ' »' : '') + '</div>');
    }
    last = g; out.push(cardHtml(c));
  });
  $('gen-list').innerHTML = list.length ? out.join('') : '<p class="eq-muted">' + (only ? 'Aucune carte gardée pour l’instant.' : 'Aucune carte générée pour l’instant. Clique sur « Générer 3 versions ».') + '</p>';
}
function onListClick(ev) {
  var btn = ev.target.closest('[data-act]'); if (!btn) return;
  var id = btn.closest('.gen-card').getAttribute('data-id');
  var h = hist(), i = h.findIndex(function (c) { return c.id === id; }); if (i < 0) return;
  var act = btn.getAttribute('data-act');
  if (act === 'keep') { h[i].kept = !h[i].kept; saveHist(h); renderList(); }
  else if (act === 'del') { h.splice(i, 1); saveHist(h); renderList(); }
  else if (act === 'copy') {
    var txt = h[i].fiche.artPrompt || '';
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { status('Prompt Midjourney copié.'); }, function () { window.prompt('Copie le prompt :', txt); });
  } else if (act === 'create') {
    // On passe par l'écran de relecture de l'import : tu vérifies, puis « Créer la carte ».
    closeGen();
    // La carte en cours est remplacée par la version choisie (l'import demande confirmation).
    window.TMImport.renderReview(JSON.parse(JSON.stringify(h[i].fiche)));
  }
}

// ---------- Câblage ----------
function init() {
  var opts = '<option value="">Libre</option><option value="none">Aucun</option>' + Object.keys(TAG_FR).map(function (t) { return '<option value="' + t + '">' + TAG_FR[t] + '</option>'; }).join('');
  document.querySelectorAll('.gen-tag').forEach(function (s) { s.innerHTML = opts; });
  document.querySelectorAll('.gen-open').forEach(function (b) { b.addEventListener('click', function (ev) { ev.preventDefault(); openGen(); }); });
  $('gen-go').onclick = generate;
  $('gen-cancel').onclick = function () { if (st.abort) st.abort.abort(); };
  $('gen-close').onclick = closeGen;
  $('gen-only-kept').onchange = renderList;
  $('gen-clear').onclick = function () {
    if (!confirm('Supprimer toutes les cartes générées sauf celles gardées (⭐) ?')) return;
    saveHist(hist().filter(function (c) { return c.kept; })); renderList();
  };
  $('gen-key').onchange = function () { var sh = S(); if (sh) lsSet(sh.lsKey, (this.value || '').trim() || null); };
  $('gen-list').addEventListener('click', onListClick);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

window.TMGenerator = { makeItem: makeItem, buildSchema: buildSchema, buildSystemPrompt: buildSystemPrompt, constraintsText: constraintsText, open: openGen };
})();
