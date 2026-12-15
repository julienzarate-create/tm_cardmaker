(function () {
'use strict';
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
function status(msg, isErr, spin) { var el = $('gen-status'); el.textContent = msg || ''; el.style.color = isErr ? '#ff8a7a' : ''; if (spin) el.insertAdjacentHTML('afterbegin', '<span class="as-spin"></span>'); }
function renderStats() {
  var sh = S(), el = $('gen-stats'); if (!sh || !el) return;
  var s = sh.getStats();
  el.textContent = s.count ? (s.count + ' appel(s) à Claude (import, équilibrage, générateur), ' + sh.fmtUsd(s.usd) + ' au total, ' + sh.fmtUsd(s.usd / s.count) + ' en moyenne.') : 'Aucun appel pour l’instant.';
}

function openGen() {
  var sh = S();
  if (!sh || !window.TMBalance) { TMDialogue.alerte('Les modules d’import et d’équilibrage ne sont pas chargés.'); return; }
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
function closeGen() { if (st.abort) st.abort.abort(); if (mic.r) micStop(); $('gen-overlay').classList.add('hidden'); }

// ---------- Demande à Claude ----------
// Session 6, point 188 : une seule version à la fois (plus de simple / moyenne / complexe).
var LEVEL_FR = { simple: 'Simple', moyenne: 'Moyenne', complexe: 'Complexe' };
function buildSchema() {
  var imp = window.TMImport.buildSchema(), bal = window.TMBalance.buildSchema();
  return { type: 'object', additionalProperties: false, required: ['fiche', 'balance'], properties: { fiche: imp, balance: bal } };
}
function buildSystemPrompt() {
  return [
    'Tu es un créateur de cartes fan-made pour Terraforming Mars, très bon en équilibrage. Tu INVENTES une carte nouvelle, originale, jouable et amusante, qui respecte les règles et le vocabulaire officiel français du jeu.',
    'Tu proposes UNE carte, en deux parties : "fiche" (le contenu de la carte, au format décrit dans la PARTIE A) et "balance" (son analyse d’équilibrage, au format décrit dans la PARTIE B).',
    '- La description libre de l’auteur fait foi : elle peut tout fixer (type, coût, prérequis, badges, effets, PV, idée de titre, texte d’ambiance, illustration). Suis-la à la lettre ; complète seulement ce qu’elle laisse libre.',
    '- La carte est construite ensuite avec les icônes de l’éditeur : le champ "body" (PARTIE A) doit contenir TOUTES les icônes de la carte, dans l’ordre de lecture, avec leurs nombres. Deux cartes piochées = "number" "2" puis l’icône carte (pas deux icônes). Un badge dessiné dans le coin d’une icône (carte piochée avec badge Construction, flotteur Jovien…) = champ "marker" de cette icône, jamais une icône de plus. Une production = items avec production = true. La description est réécrite d’après ces icônes avec les tournures officielles.',
    '',
    'RÈGLES DE CRÉATION',
    '- La carte doit être originale : pas une copie d’une carte officielle, ni d’une carte déjà générée (liste fournie).',
    '- Le titre explique les effets et colle à l’illustration (titre court en MAJUSCULES, en français). Texte d’ambiance court et assorti, sans point final.',
    '- Les effets utilisent uniquement les icônes du site (liste de la PARTIE A) pour que la carte puisse être construite.',
    '- Comme il n’y a pas d’image : dans "fiche", language = "fr", title.source = title.fr = ton titre, title.coherent = true, title.short = ton titre, title.reason = "", title.shortFlavor = texte d’ambiance ;',
    '  description.source = description.fr et flavor.source = flavor.fr (en français) ; artBox = null ; ignored = [] ; uncertain = [] ; cardFound = true.',
    '- "artPrompt" : un prompt en anglais pour l’illustration (point 193) : UNE scène précise qui montre l’effet principal de la carte et colle au titre, plan large, sujet principal au centre (environ 70 % de l’image), bords occupés seulement par le décor, fond plein (paysage martien, ciel, intérieur de station…), jamais de texte ni de logo, style science-fiction réaliste de Terraforming Mars.',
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
    ['fr'].forEach(function (l) { var d = (typeof I18N !== 'undefined' && I18N[l]) || {}; Object.keys(d).forEach(function (k) { if (/^default_/.test(k)) set[String(d[k])] = 1; }); });
    if (typeof DEFAULT_CARD_TEXTS !== 'undefined') Object.keys(DEFAULT_CARD_TEXTS).forEach(function (k) { [].concat(DEFAULT_CARD_TEXTS[k]).forEach(function (v) { set[String(v)] = 1; }); });
  } catch (e) { console.warn("[TM]", e); }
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
  var lines = ['Invente une nouvelle carte.'];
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
  if (useCurrent()) { try { content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: window.TMBalance.currentCardB64() } }); } catch (e) { console.warn("[TM]", e); } }
  content.push({ type: 'text', text: constraintsText() + (useSchema ? '' : '\nRéponds uniquement en JSON conforme à ce schéma : ' + JSON.stringify(buildSchema())) });
  return content;
}
function callClaude(key, model, signal) {
  return TMClaude.appeler({ key: key, model: model, maxTokens: 16000, effort: 'medium', signal: signal, system: buildSystemPrompt, schema: buildSchema, content: userContent });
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
  status('Claude invente la carte… (environ 20 à 60 secondes)', false, true);
  st.abort = new AbortController();
  var signal = st.abort.signal;
  callClaude(key, model, signal).then(function (r) {
    if (!r.res.ok) throw new Error(sh.apiErrorMessage(r.res, r.data));
    var cost = sh.usageCost(model, r.data.usage); sh.addStats(cost); if (window.TMCost) TMCost.noter('generateur', cost); renderStats();
    if (r.data.stop_reason === 'refusal') throw new Error('Claude a refusé de générer cette carte.');
    var text = (r.data.content || []).filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('');
    var out;
    try { out = sh.extractJson(text); } catch (e) { throw new Error('Réponse illisible (' + (r.data.stop_reason || 'inconnue') + '). Réessaie.'); }
    var gid = Date.now() + '-' + Math.floor(Math.random() * 1e4);
    var prompt = ($('gen-theme').value || '').trim(), fromCur = useCurrent();
    var one = makeItem(out); one.group = gid; one.prompt = prompt; one.fromCurrent = fromCur;
    var items = [one];
    var h = hist(); h.unshift(one);
    while (h.length > MAX_HIST) { var i = -1; for (var j = h.length - 1; j >= 0; j--) if (!h[j].kept) { i = j; break; } if (i < 0) break; h.splice(i, 1); }
    saveHist(h); renderList();
    var mx = $('gen-maxcost').value;
    var over = mx !== '' && items.some(function (it) { return it.fiche.cost !== null && it.fiche.cost > Number(mx); });
    status('Carte générée (' + sh.fmtUsd(cost) + '). Clique sur « Créer cette carte » pour la construire dans l’éditeur.' + (over ? ' ⚠️ Le coût calculé dépasse ton coût maximum.' : ''));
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
  // Point 168 : l'analyse ne donne plus « explanation » mais un verdict d'une ligne (synthese.verdict).
  var bv = b.explanation || (b.synthese && b.synthese.verdict) || '';
  if (bv) h += '<div class="gen-meta">' + esc(bv) + '</div>';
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
  $('gen-list').innerHTML = list.length ? out.join('') : '<p class="eq-muted">' + (only ? 'Aucune carte gardée pour l’instant.' : 'Aucune carte générée pour l’instant. Clique sur « Générer une carte ».') + '</p>';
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
    // Session 6, point 192 : plus d'écran intermédiaire, la carte se construit directement dans l'éditeur.
    closeGen();
    window.TMGenBuild.create(JSON.parse(JSON.stringify(h[i].fiche)));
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
    TMDialogue.confirmer('Supprimer toutes les cartes générées sauf celles gardées (⭐) ?', { oui: 'Supprimer', non: 'Annuler' }).then(function (ok) {
      if (ok) { saveHist(hist().filter(function (c) { return c.kept; })); renderList(); }
    });
  };
  $('gen-key').onchange = function () { var sh = S(); if (sh) lsSet(sh.lsKey, (this.value || '').trim() || null); };
  $('gen-list').addEventListener('click', onListClick);
  // Point 194 : « Générer aussi l'illustration », coché par défaut, retenu.
  var ic = $('gen-img');
  if (ic) { ic.checked = window.TMGenBuild ? TMGenBuild.wantImage() : true; ic.onchange = function () { lsSet(window.TMGenBuild ? TMGenBuild.LS_IMG : 'tm_gen_image', this.checked ? '1' : '0'); }; }
  var mb = $('gen-mic');
  if (mb) { if (window.SpeechRecognition || window.webkitSpeechRecognition) mb.onclick = function (ev) { ev.preventDefault(); dictate(mb); }; else mb.style.display = 'none'; }
}
// ---------- Dictée de la description (point 189) : même fonctionnement que les autres micros ----------
// Le micro reste ouvert jusqu'au second clic, ou jusqu'à 5 secondes de silence ; relancé tout seul si le navigateur le coupe.
var mic = { r: null, stop: false, t: null };
function micStop(msg) {
  mic.stop = true; clearTimeout(mic.t);
  var r = mic.r; mic.r = null; if (r) { try { r.stop(); } catch (e) { console.warn("[TM]", e); } }
  var b = $('gen-mic'); if (b) b.classList.remove('on');
  if (msg) status(msg);
}
function dictate(btn) {
  var R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (mic.r) { micStop('Description notée.'); return; }
  mic.stop = false; btn.classList.add('on');
  status('🎤 Je t’écoute… (reclique sur 🎤 pour arrêter ; arrêt tout seul après 5 secondes de silence)');
  function arm() { clearTimeout(mic.t); mic.t = setTimeout(function () { micStop('Arrêt après 5 secondes de silence : description notée.'); }, 5000); }
  function start() {
    var r = new R(); r.lang = 'fr-FR'; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1; mic.r = r;
    r.onresult = function (e) {
      arm();
      var t = ''; for (var i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) t += e.results[i][0].transcript;
      t = t.trim(); if (!t) return;
      var ta = $('gen-theme'); ta.value = (ta.value.trim() ? ta.value.trim() + ' ' : '') + t;
    };
    r.onerror = function (e) { if (e && (e.error === 'not-allowed' || e.error === 'service-not-allowed')) { micStop(); status('Micro refusé : autorise-le dans le navigateur.', true); } };
    r.onend = function () { if (mic.stop || mic.r !== r) return; try { start(); } catch (e2) { micStop('Dictée interrompue.'); } };
    try { r.start(); } catch (e) { micStop(); status('Impossible d’ouvrir le micro.', true); }
  }
  arm(); start();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

window.TMGenerator = { makeItem: makeItem, buildSchema: buildSchema, buildSystemPrompt: buildSystemPrompt, constraintsText: constraintsText, open: openGen };
})();
