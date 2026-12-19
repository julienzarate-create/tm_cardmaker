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
  majSeries();
  $('gen-overlay').classList.remove('hidden');
}
// Point 53 (habillage 4) : « Dans quelle série ? » avant de générer (séries de Mes cartes + Hors série).
function majSeries() {
  var sel = $('gen-serie'); if (!sel) return;
  var actif = '';
  try { actif = window.TMNum ? (TMNum.etat().compteurs.serie || '') : ''; } catch (e) { actif = ''; }
  var garde = sel.dataset.choisi !== undefined ? sel.dataset.choisi : actif;
  function remplir(series) {
    if (garde && !series.some(function (x) { return String(x.code).toUpperCase() === String(garde).toUpperCase(); })) series.push({ code: garde, nom: garde.length === 1 ? 'Série ' + garde.toUpperCase() : garde });
    sel.innerHTML = '<option value="">Hors série</option>' + series.map(function (x) { return '<option value="' + esc(x.code) + '">' + esc(x.nom && x.nom !== x.code ? x.nom + ' (' + x.code + ')' : x.code) + '</option>'; }).join('');
    sel.value = garde; if (sel.value !== garde) sel.value = '';
  }
  remplir([]);
  if (window.TMCartes && TMCartes.series) TMCartes.series().then(function (l) { l.sort(function (a, b) { return (a.cree || 0) - (b.cree || 0); }); remplir(l); }).catch(function (e) { console.warn('[TM]', e); });
}
function closeGen() { if (st.abort) st.abort.abort(); if (mic.r) micStop(); $('gen-overlay').classList.add('hidden'); }

// ---------- Demande à Claude ----------
// Session 6, point 188 : une seule version à la fois (plus de simple / moyenne / complexe).
var LEVEL_FR = { simple: 'Simple', moyenne: 'Moyenne', complexe: 'Complexe' };
var SCHEMA_CLARTE = { type: 'object', additionalProperties: false, required: ['texteComplet', 'effets', 'description', 'prerequisTexte', 'replis', 'questions'], properties: {
  texteComplet: { type: 'boolean', description: 'vrai si les icônes ne disent pas tout : le site pose alors tes textes au lieu de la description automatique.' },
  effets: { type: 'array', items: { type: 'string' }, description: 'Textes des cadres EFFET / ACTION (« Effet : … », « Action : … »), dans l’ordre ; vide si aucun.' },
  description: { type: 'string', description: 'Texte complet de la description, sans parenthèses autour ; vide si texteComplet est faux.' },
  prerequisTexte: { type: 'string', description: 'Prérequis atypique écrit en texte libre (zone Prérequis), sinon vide.' },
  replis: { type: 'array', items: { type: 'string' }, description: 'Ce qui a été fait en texte faute d’icône, une phrase française par élément.' },
  questions: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['question', 'proposition'], properties: { question: { type: 'string' }, proposition: { type: 'string' } } } } } };
function buildSchema() {
  var imp = window.TMImport.buildSchema(), bal = window.TMBalance.buildSchema();
  return { type: 'object', additionalProperties: false, required: ['fiche', 'balance', 'clarte'], properties: { fiche: imp, balance: bal, clarte: SCHEMA_CLARTE } };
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
    '- Respecte strictement les contraintes données (type, badges, coût maximum, extension, description).',
    // Point 109 (habillage 6) : règle copyright et personnes réelles.
    '- Personnes réelles (thème « personnages politiques », scientifiques…) : leur NOM et des effets inspirés de leur rôle sont permis, avec respect (pas d’insulte ni de diffamation). L’illustration ("artPrompt") ne reproduit JAMAIS un visage ni une ressemblance : scène symbolique, silhouette de dos ou lointaine, objets, lieux, foule anonyme. Jamais de personnage de fiction protégé (héros de film, de BD, de jeu, mascotte) : invente un personnage original.',
    '',
    'FIDÉLITÉ TOTALE À LA DESCRIPTION DE L’AUTEUR (points 52 et 54)',
    '- TOUS les éléments décrits par l’auteur se retrouvent sur la carte, sans exception : rien n’est abandonné, simplifié ni remplacé en silence.',
    '- Un effet inédit (que les icônes ne savent pas dire en entier) s’écrit EN TOUTES LETTRES : mets alors clarte.texteComplet = true et écris dans clarte.effets (cadres EFFET / ACTION) et clarte.description le texte COMPLET de la carte, dans la formulation officielle la plus courte et la plus claire (ex. « Tous les joueurs piochent 3 cartes, puis donnent 1 carte à leur voisin de gauche. »). Sinon texteComplet = false (la description est écrite toute seule d’après les icônes).',
    '- Ce que le site ne sait pas faire avec ses icônes se fait EN TEXTE (solution de repli) : par exemple un prérequis atypique (« le joueur le plus méchant ») va tel quel dans clarte.prerequisTexte (texte libre de la zone Prérequis ; requirement = null dans la fiche). Chaque repli est listé, en une phrase française, dans clarte.replis.',
    '- Si la description de l’auteur peut se lire de plusieurs façons sur un point de RÈGLE (cas vraiment ambigu), prends la lecture la plus probable et pose la question dans clarte.questions avec ta proposition (comme pour la relecture « Clarté du texte ») ; aucun question pour un cas simple.',
    '',
    window.TMClarte ? window.TMClarte.REGLES : '',
    '',
    '========== PARTIE A : FORMAT DE LA FICHE (même format que l’import de carte ; ici tu décris la carte que tu inventes au lieu de lire une image) ==========',
    window.TMImport.buildSystemPrompt(),
    '',
    '========== PARTIE B : ANALYSE D’ÉQUILIBRAGE (champ "balance") ==========',
    window.TMBalance.buildSystemPrompt()
  ].join('\n');
}
// Point 109 (habillage 6) : les contraintes viennent de l'écran « Générateur de cartes » (o absent) ou d'un objet donné par
// la génération de série (TMSerieGen) : { type, tag1, tag2, maxCost, exp, theme, besoins: [lignes imposées], deja: [titres] }.
function lireChamps() {
  return { type: $('gen-type').value, tag1: $('gen-tag1').value, tag2: $('gen-tag2').value, maxCost: $('gen-maxcost').value, exp: $('gen-exp').value, theme: ($('gen-theme').value || '').trim() };
}
function constraintsText(o) {
  o = o || lireChamps();
  var t = o.type || '', t1 = o.tag1 || '', t2 = o.tag2 || '', mx = o.maxCost === undefined || o.maxCost === null ? '' : String(o.maxCost), ex = o.exp || '', th = String(o.theme || '').trim();
  var lines = ['Invente une nouvelle carte.'];
  if (th) lines.push('Description de la carte voulue (à suivre de près) : ' + th);
  lines.push('Contraintes :');
  lines.push('- Type : ' + (t ? TYPE_FR[t] + ' (cardType "' + t + '")' : 'au choix, varie les types'));
  var tags = [t1, t2].filter(function (x) { return x && x !== 'none'; });
  if (t1 === 'none' && t2 === 'none') lines.push('- Badges : aucun badge');
  else if (tags.length) lines.push('- Badges imposés : ' + tags.map(function (x) { return TAG_FR[x] + ' (' + x + ')'; }).join(' et ') + (t1 === 'none' || t2 === 'none' ? ', et aucun autre' : ', tu peux en ajouter un autre si c’est logique'));
  else lines.push('- Badges : au choix');
  if (mx !== '') lines.push('- Coût maximum : ' + Number(mx) + ' M€ (ne le dépasse pas)');
  lines.push('- Extension : ' + (ex || 'au choix (toutes les extensions sont permises)'));
  (o.besoins || []).forEach(function (b) { lines.push('- ' + b); });
  if (!th) lines.push('- Piste d’inspiration tirée au hasard (libre de t’en écarter) : ' + SPARKS[Math.floor(Math.random() * SPARKS.length)]);
  var prev = (o.deja || []).concat(hist().slice(0, 25).map(function (c) { return c.fiche && c.fiche.title && c.fiche.title.fr; })).filter(Boolean).slice(0, 60);
  if (prev.length) lines.push('Cartes déjà générées, à ne pas refaire : ' + prev.join(' ; '));
  lines.push('Graine de variété : ' + Math.floor(Math.random() * 1e6));
  return lines.join('\n');
}
function userContent(useSchema, o) {
  var content = [];
  content.push({ type: 'text', text: constraintsText(o) + (useSchema ? '' : '\nRéponds uniquement en JSON conforme à ce schéma : ' + JSON.stringify(buildSchema())) });
  return content;
}
function callClaude(key, model, signal, o) {
  return TMClaude.appeler({ key: key, model: model, maxTokens: 16000, effort: 'medium', signal: signal, system: buildSystemPrompt, schema: buildSchema,
    content: o ? function (useSchema) { return userContent(useSchema, o); } : userContent });
}
// Point 109 (habillage 6) : une carte inventée sans passer par l'écran (génération de série en arrière-plan).
// Clé et modèle = ceux retenus par le site. Renvoie { item, cout } ; l'item n'entre pas dans l'historique du générateur.
function genererFiche(o, signal) {
  var sh = S(); if (!sh) return Promise.reject(new Error('Module d’import absent.'));
  var key = (lsGet(sh.lsKey) || '').trim();
  if (!key) return Promise.reject(new Error('Ajoute ta clé API Anthropic (⚙️ Paramètres → Clés API).'));
  var model = sh.models[lsGet(sh.lsModel)] ? lsGet(sh.lsModel) : 'claude-opus-5-5';
  return callClaude(key, model, signal, o || {}).then(function (r) {
    if (!r.res.ok) throw new Error(sh.apiErrorMessage(r.res, r.data));
    var cost = sh.usageCost(model, r.data.usage); sh.addStats(cost); if (window.TMCost) TMCost.noter('generateur', cost);
    if (r.data.stop_reason === 'refusal') throw new Error('Claude a refusé de générer cette carte.');
    var text = (r.data.content || []).filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('');
    var out;
    try { out = sh.extractJson(text); } catch (e) { throw new Error('Réponse illisible (' + (r.data.stop_reason || 'inconnue') + ').'); }
    return { item: makeItem(out), cout: cost };
  });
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
    var prompt = ($('gen-theme').value || '').trim();
    var one = makeItem(out); one.group = gid; one.prompt = prompt;
    var items = [one];
    var h = hist(); h.unshift(one);
    while (h.length > MAX_HIST) { var i = -1; for (var j = h.length - 1; j >= 0; j--) if (!h[j].kept) { i = j; break; } if (i < 0) break; h.splice(i, 1); }
    saveHist(h); renderList();
    var mx = $('gen-maxcost').value;
    var over = mx !== '' && items.some(function (it) { return it.fiche.cost !== null && it.fiche.cost > Number(mx); });
    status('Carte générée (' + sh.fmtUsd(cost) + ').' + (over ? ' ⚠️ Le coût calculé dépasse ton coût maximum.' : ''));
    // Point 53 (habillage 4) : la carte se construit tout de suite et entre dans Mes cartes (série choisie), repère « Générée ».
    construire(one, ($('gen-serie') || {}).value || '', over);
  }).catch(function (e) {
    if (e && e.name === 'AbortError') { status('Génération annulée.'); return; }
    var m = (e && e.message) || String(e);
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) m = 'Connexion impossible à l’API Anthropic (réseau ou blocage du navigateur).';
    status(m, true);
  }).then(function () { st.busy = false; st.abort = null; $('gen-go').disabled = false; $('gen-cancel').style.display = 'none'; });
}
// Construit la carte générée dans l'éditeur : série choisie, textes complets (effets inédits), prérequis en texte libre,
// repère « Générée » dans Mes cartes, puis message des replis en texte et questions de clarté (points 52 à 54).
// opts (point 109, habillage 6) : { sansImage: true, silence: true } pour une carte de série générée en arrière-plan
// (son illustration est déjà dessinée ; pas de message ni de fenêtre de questions).
function construire(item, serie, over, opts) {
  opts = opts || {};
  closeGen();
  if (window.TMNum && TMNum.choisirSerie && serie !== null) TMNum.choisirSerie(serie);
  var fiche = JSON.parse(JSON.stringify(item.fiche)), cl = item.clarte || null;
  if (cl && cl.prerequisTexte) fiche.requirement = null;
  return window.TMGenBuild.create(fiche, { sansImage: !!opts.sansImage, sansEnregistrer: !!opts.sansEnregistrer }).then(function () {
    var E = window.TMErgo;
    if (cl && E) {
      try {
        if (cl.texteComplet && window.TMClarte) TMClarte.poserTextes({ effets: cl.effets || [], description: cl.description || '' });
        if (cl.prerequisTexte && E.addReadyText) {
          E.addReadyText('req');
          var rq = E.roles().req, l = rq && aLayers[rq];
          if (l) { l.data = cl.prerequisTexte; delete l._autoText; l._appliedPreset = 'Prérequis'; drawProject(); saveToHistory(); }
        }
      } catch (e) { console.warn('[TM]', e); }
    }
    if (window.TMCartes && TMCartes.marquer) TMCartes.marquer({ genere: true });
    if (opts.silence) return;
    var replis = cl ? (cl.replis || []).filter(Boolean) : [], q = cl ? (cl.questions || []).filter(function (x) { return x && x.question; }) : [];
    if (replis.length || over) {
      var msg = (replis.length ? 'Fait en texte (le site n’a pas d’icône pour ça) :\n• ' + replis.join('\n• ') : '') + (over ? (replis.length ? '\n\n' : '') + 'Le coût calculé dépasse ton coût maximum.' : '');
      if (window.TMDialogue) TMDialogue.alerte(msg); else if (typeof toast === 'function') toast(msg);
    }
    if (q.length && window.TMClarte) setTimeout(function () { TMClarte.ouvrirAvec('claude', q); }, replis.length || over ? 400 : 0);
  });
}
function makeItem(out) {
  out = out && typeof out === 'object' ? out : {};
  var fiche = window.TMImport.sanitize(out.fiche || {});
  fiche.cardFound = true;
  var bal = window.TMBalance.sanitize(out.balance || {});
  if (!bal.name) bal.name = fiche.title && fiche.title.fr || '';
  var calc = settleCost(fiche, bal);
  var cl = out.clarte && typeof out.clarte === 'object' ? out.clarte : null;
  if (cl) cl = { texteComplet: !!cl.texteComplet, effets: (cl.effets || []).map(String).filter(function (t) { return t.trim(); }), description: String(cl.description || '').trim().replace(/^\(([\s\S]*)\)$/, '$1'),
    prerequisTexte: String(cl.prerequisTexte || '').trim(), replis: (cl.replis || []).map(String).filter(Boolean), questions: (cl.questions || []).filter(function (x) { return x && x.question; }) };
  return { id: Date.now() + '-' + Math.floor(Math.random() * 1e6), date: new Date().toISOString(), kept: false, fiche: fiche, balance: bal, clarte: cl,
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
    construire(h[i], ($('gen-serie') || {}).value || '');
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
  var gs = $('gen-serie'); if (gs) gs.onchange = function () { gs.dataset.choisi = gs.value; };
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

window.TMGenerator = { makeItem: makeItem, buildSchema: buildSchema, buildSystemPrompt: buildSystemPrompt, constraintsText: constraintsText, open: openGen, genererFiche: genererFiche, construire: construire, TAG_FR: TAG_FR, TYPE_FR: TYPE_FR };
})();
