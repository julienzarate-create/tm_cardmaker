// ============================================================
// JOURNAL (refonte de l'import, 13 décembre 2026, point 9)
// Un seul journal, gardé dans ce navigateur jusqu'à son téléchargement :
//  - ce que l'import a vu : icônes inconnues (avec le morceau découpé et la carte d'origine), icônes confirmées
//    inconnues, corrections de Julien (« vu comme inconnu, en fait : badge Espace ») ;
//  - les actions dans l'éditeur (clics, calques déplacés ou redimensionnés, touches, champs modifiés), pour en tirer
//    des améliorations d'ergonomie. Les clés API et les mots de passe ne sont jamais notés.
// « Télécharger le journal » donne une seule page HTML, lisible dans le navigateur, avec les données dedans pour Claude.
// ============================================================
(function () {
'use strict';
var LS = 'tm_journal', LS_ON = 'tm_journal_actions';
var MAX_ACTIONS = 4000;
var busy = 0;
var entries = load();

function load() {
  try { var v = JSON.parse(lsGet(LS) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
}
// Enregistre ; si le navigateur manque de place, les actions les plus anciennes partent d'abord, puis les images.
function save() {
  for (var tries = 0; tries < 8; tries++) {
    try { localStorage.setItem(LS, JSON.stringify(entries)); return true; } catch (e) {
      var drop = Math.max(50, Math.floor(entries.length / 4)), removed = 0;
      entries = entries.filter(function (x) { if (removed < drop && x.type === 'action') { removed++; return false; } return true; });
      if (!removed) {
        var stripped = false;
        entries.forEach(function (x) { if (!stripped && (x.carte || x.img)) { delete x.carte; delete x.img; x.imageRetiree = true; stripped = true; } });
        if (!stripped) return false;
      }
    }
  }
  return false;
}
// Horloge propre au journal (ne consomme pas Date.now, figé dans les tests).
function ms() { try { return Math.round(performance.timeOrigin + performance.now()); } catch (e) { return 0; } }
function now() { try { return new Date(ms()).toISOString(); } catch (e) { return ''; } }
function actionsOn() { return lsGet(LS_ON) !== '0'; }
function counts() {
  var c = { total: entries.length, actions: 0, icones: 0 };
  entries.forEach(function (x) { if (x.type === 'action') c.actions++; else if (x.type === 'inconnue' || x.type === 'correction' || x.type === 'confirmee') c.icones++; });
  return c;
}
function note(type, data) {
  var e = Object.assign({ t: now(), type: type }, data || {});
  entries.push(e);
  save(); refreshUI();
  return e;
}
// plus (point 500) : place de la souris ou déplacement en pixels, pour le journal d'apprentissage (js/journal-apprentissage.js).
function action(quoi, detail, plus) {
  if (busy || !actionsOn()) return;
  if (window.TMApprentissage) TMApprentissage.geste(quoi, detail, plus);
  var last = entries[entries.length - 1], t = ms();
  // Même action répétée tout de suite (flèches du clavier, clics rapides) : un seul enregistrement avec un compteur.
  if (last && last.type === 'action' && last.quoi === quoi && last.detail === detail && t - Date.parse(last.t) < 3000) {
    last.n = (last.n || 1) + 1; last.t = now(); save(); refreshUI(); return;
  }
  entries.push({ t: now(), type: 'action', quoi: quoi, detail: detail || '' });
  var nA = 0; for (var i = entries.length - 1; i >= 0; i--) if (entries[i].type === 'action') nA++;
  if (nA > MAX_ACTIONS) { var k = 0; entries = entries.filter(function (x) { if (k < nA - MAX_ACTIONS && x.type === 'action') { k++; return false; } return true; }); }
  save(); refreshUI();
}
// Pendant une construction automatique (import, générateur), les clics simulés ne sont pas notés.
function silence(fn) { busy++; try { return fn(); } finally { busy--; } }

// ---------- Enregistreur d'actions ----------
function txt(el) { return String((el && (el.getAttribute('title') || el.innerText || el.textContent || el.value)) || '').replace(/\s+/g, ' ').trim().slice(0, 70); }
function layerName(id) {
  if (!id) return '';
  var inp = document.getElementById('layername' + String(id).replace('dragdropdiv', ''));
  if (inp && inp.value) return String(inp.value).slice(0, 60);
  var l = aLayers[id];
  if (l && l.type === 'block' && blockList[l.iNum]) return blockList[l.iNum].text || blockList[l.iNum].src;
  return l && l.filename ? String(l.filename).slice(0, 60) : id;
}
function describeClick(el) {
  if (!el) return null;
  if (el.closest('#journal-chip')) return null;
  var sb = el.closest('a.sb-icon');
  if (sb && /^image\d+$/.test(sb.id)) {
    var b = blockList[Number(sb.id.slice(5))];
    return ['panneau de gauche', b ? (b.text || b.src) + ' (' + b.putUnder + '/' + b.src + ')' : sb.id];
  }
  var lay = el.closest('#layerlist .inside');
  if (lay) return ['liste des calques', layerName(lay.parentNode.id)];
  var card = el.closest('.tpl-card');
  if (card) return ['écran d’accueil', txt(card.querySelector('.tpl-name')) + ' ' + txt(card.querySelector('.tpl-sub'))];
  var btn = el.closest('button, a, summary, label, .sb-item, .sb-sec-btn, [onclick]');
  if (!btn) return null;
  if (btn.tagName === 'LABEL' && btn.querySelector('input[type=password]')) return null;
  var where = btn.closest('.modal, #settings-modal, #domparams, #paramdiv, .overlay');
  var name = txt(btn) || btn.id || btn.className;
  return ['bouton', (where && where.id ? '[' + where.id + '] ' : '') + name];
}
// Texte écrit sur le bouton (son nom pour Julien), quand il est court ; sinon la description habituelle.
function nomVisible(el) { var b = el.closest('button, label'), t = b ? String(b.innerText || '').replace(/\s+/g, ' ').trim() : ''; return t.length > 2 && t.length <= 60 ? t : ''; }
function rectOfLayer(id) {
  var l = id && aLayers[id]; if (!l) return null;
  return { x: Math.round(Number(l.x) || 0), y: Math.round(Number(l.y) || 0), w: Math.round(Number(l.width) || 0), h: Math.round(Number(l.height) || 0) };
}
var down = null;
function installRecorder() {
  document.addEventListener('click', function (ev) {
    if (busy || !actionsOn() || !ev.isTrusted) return;
    var d = describeClick(ev.target); if (d) action('clic : ' + d[0], d[1], { souris: [Math.round(ev.clientX), Math.round(ev.clientY)], nom: nomVisible(ev.target) });
  }, true);
  var cv = document.getElementById('cmcanvas');
  if (cv) {
    cv.addEventListener('pointerdown', function () {
      setTimeout(function () { down = { id: typeof selectedLayerId !== 'undefined' ? selectedLayerId : null }; down.r = rectOfLayer(down.id); }, 0);
    }, true);
    document.addEventListener('pointerup', function () {
      if (!down) return;
      var was = down; down = null;
      setTimeout(function () {
        if (busy || !actionsOn()) return;
        var id = typeof selectedLayerId !== 'undefined' ? selectedLayerId : null, r = rectOfLayer(id);
        if (id && id === was.id && was.r && r) {
          if (r.w !== was.r.w || r.h !== was.r.h) action('calque redimensionné', layerName(id) + ' : ' + was.r.w + '×' + was.r.h + ' → ' + r.w + '×' + r.h);
          else if (r.x !== was.r.x || r.y !== was.r.y) action('calque déplacé', layerName(id) + ' : (' + was.r.x + ', ' + was.r.y + ') → (' + r.x + ', ' + r.y + ')', { dx: r.x - was.r.x, dy: r.y - was.r.y });
        } else if (id && id !== was.id) action('calque sélectionné sur la carte', layerName(id));
      }, 40);
    }, true);
  }
  document.addEventListener('keydown', function (ev) {
    if (busy || !actionsOn()) return;
    var inField = /^(INPUT|TEXTAREA|SELECT)$/.test((ev.target && ev.target.tagName) || '') || (ev.target && ev.target.isContentEditable);
    var k = ev.key, mod = ev.ctrlKey || ev.metaKey;
    if (mod && /^[zyvcdsa]$/i.test(k) && !(inField && /^[vca]$/i.test(k))) { action('touche', 'Ctrl+' + k.toUpperCase()); return; }
    if (inField) return;
    if (k === 'Delete' || k === 'Backspace' || k === 'Escape' || /^Arrow/.test(k)) {
      // Point 529 : une flèche seule dit quel calque elle déplace.
      var g = typeof groupSelection !== 'undefined' && groupSelection && groupSelection.length > 1 ? groupSelection.length + ' calques' : typeof selectedLayerId !== 'undefined' && selectedLayerId ? layerName(selectedLayerId) : '';
      action('touche', (ev.shiftKey ? 'Maj+' : '') + (ev.altKey ? 'Alt+' : '') + k + (g && !/Escape/.test(k) ? ' sur « ' + g + ' »' : ''));
    }
  }, true);
  document.addEventListener('change', function (ev) {
    if (busy || !actionsOn()) return;
    var el = ev.target; if (!el || !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
    if (el.type === 'password' || el.type === 'file' || /key|cle|clé/i.test(el.id || '')) return;
    var v = el.type === 'checkbox' ? (el.checked ? 'coché' : 'décoché') : String(el.value || '').replace(/\s+/g, ' ').slice(0, 100);
    action('champ modifié', (el.id || el.name || txt(el.closest('label')) || el.tagName) + ' = ' + v);
  }, true);
  document.addEventListener('drop', function () {
    if (busy || !actionsOn()) return;
    if (typeof _sbDragIdx !== 'undefined' && _sbDragIdx !== null && blockList[_sbDragIdx]) {
      var b = blockList[_sbDragIdx]; action('glissé depuis le panneau de gauche', (b.text || b.src) + ' (' + b.putUnder + '/' + b.src + ')');
    }
  }, true);
}

// ---------- Téléchargement : une page HTML lisible, avec les données pour Claude ----------
function esc2(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function heure(t) { try { return new Date(t).toLocaleString('fr-FR'); } catch (e) { return t; } }
function buildHtml() {
  var c = counts(), imports = {}, h = [];
  entries.forEach(function (x) { if (x.type === 'import') imports[x.id] = { e: x, items: [] }; });
  entries.forEach(function (x) {
    if ((x.type === 'inconnue' || x.type === 'confirmee' || x.type === 'correction') && imports[x.importId]) imports[x.importId].items.push(x);
  });
  h.push('<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Journal du créateur de cartes</title><style>' +
    'body{font-family:system-ui,sans-serif;margin:24px;color:#222;max-width:1100px}h1{font-size:22px}h2{font-size:17px;margin-top:28px;border-bottom:1px solid #ccc}' +
    'table{border-collapse:collapse;width:100%;font-size:13px}td,th{border:1px solid #ddd;padding:4px 6px;text-align:left;vertical-align:top}' +
    '.carte{display:flex;gap:16px;align-items:flex-start;margin:12px 0 20px}.carte img.orig{max-width:260px;border:1px solid #ccc}' +
    'img.crop{max-width:90px;max-height:90px;background:#eee}.ok{color:#1a7f37}.fix{color:#0550ae}.todo{color:#b35900}</style></head><body>');
  h.push('<h1>📓 Journal du créateur de cartes</h1><p>Téléchargé le ' + esc2(heure(now())) + ' · ' + c.total + ' entrées, dont ' + c.icones +
    ' sur des icônes et ' + c.actions + ' actions dans l’éditeur.</p><p>Glisse ce fichier dans un fil Claude : les données sont aussi rangées dans la page pour lui.</p>');
  h.push('<h2>Imports et icônes inconnues</h2>');
  var keys = Object.keys(imports);
  if (!keys.length) h.push('<p>Aucun import noté.</p>');
  keys.forEach(function (k) {
    var im = imports[k], e = im.e;
    h.push('<div class="carte">' + (e.carte ? '<img class="orig" src="' + e.carte + '" alt="">' : '') + '<div><b>' + esc2(e.titre || 'Carte sans titre') + '</b> (' + esc2(e.modele || '') + ', ' + esc2(heure(e.t)) + ')<br>' +
      esc2(e.langue === 'fr' ? 'Carte en français' : e.langue === 'en' ? 'Carte en anglais, traduite' : '') + '<br>' + (e.rapport && e.rapport.length ? 'Remarques : ' + esc2(e.rapport.join(' · ')) : ''));
    if (im.items.length) {
      h.push('<table><tr><th>Icône</th><th>Ce que Claude a vu</th><th>Où</th><th>Décision de Julien</th></tr>');
      im.items.filter(function (x) { return x.type === 'inconnue'; }).forEach(function (x) {
        var dec = im.items.filter(function (y) { return y.type !== 'inconnue' && y.n === x.n; }).pop();
        var d = !dec ? '<span class="todo">pas encore vérifiée</span>' : dec.type === 'confirmee' ? '<span class="ok">confirmée inconnue : à ajouter au site</span>'
          : '<span class="fix">existait déjà : ' + esc2(dec.devient || '') + ' (' + esc2(dec.cle || '') + ')</span>';
        h.push('<tr><td>' + (x.img ? '<img class="crop" src="' + x.img + '" alt="">' : '') + '</td><td>' + esc2(x.quoi) + '</td><td>' + esc2(x.zone) + '</td><td>' + d + '</td></tr>');
      });
      h.push('</table>');
    }
    h.push('</div></div>');
  });
  h.push('<h2>Actions dans l’éditeur</h2>');
  var acts = entries.filter(function (x) { return x.type === 'action'; });
  if (!acts.length) h.push('<p>Aucune action notée.</p>');
  else {
    h.push('<table><tr><th>Heure</th><th>Action</th><th>Détail</th></tr>');
    acts.forEach(function (x) { h.push('<tr><td>' + esc2(heure(x.t)) + '</td><td>' + esc2(x.quoi) + (x.n > 1 ? ' ×' + x.n : '') + '</td><td>' + esc2(x.detail) + '</td></tr>'); });
    h.push('</table>');
  }
  h.push('<script type="application/json" id="donnees-journal">' + JSON.stringify({ version: 1, entrees: entries }).replace(/</g, '\\u003c') + '</' + 'script>');
  h.push('</body></html>');
  return h.join('\n');
}
function download() {
  var blob = new Blob([buildHtml()], { type: 'text/html' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'journal-createur-de-cartes-' + now().slice(0, 10) + '.html';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
}
function clear(force) {
  if (!force) {
    TMDialogue.confirmer('Vider le journal ? Pense à le télécharger avant si tu veux me l’envoyer.', { oui: 'Vider', non: 'Garder' }).then(function (ok) { if (ok) clear(true); });
    return false;
  }
  entries = []; save(); refreshUI(); return true;
}

// ---------- Compteur visible + section dans ⚙️ Paramètres ----------
function chipText() { var c = counts(); return '📓 Journal : ' + c.total; }
function refreshUI() {
  var chip = document.getElementById('journal-chip');
  if (chip) { chip.textContent = chipText(); chip.style.display = entries.length ? '' : 'none'; }
  var info = document.getElementById('journal-info');
  if (info) { var c = counts(); info.textContent = c.total + ' entrée(s) : ' + c.icones + ' sur des icônes, ' + c.actions + ' action(s) dans l’éditeur.'; }
  var cb = document.getElementById('journal-actions-cb'); if (cb) cb.checked = actionsOn();
}
function installUI() {
  var chip = document.createElement('button');
  chip.id = 'journal-chip'; chip.type = 'button';
  chip.title = 'Journal des imports et de tes actions : clique pour le télécharger ou le vider (⚙️ Paramètres)';
  chip.onclick = function () { if (typeof openSettings === 'function') { openSettings(); switchSettingsTab('params'); } var s = document.getElementById('journal-section'); if (s) s.scrollIntoView({ block: 'center' }); };
  // Audit C5 : la pastille se range dans l'en-tête de la barre de gauche au lieu de flotter par-dessus ses rubriques.
  var tete = document.querySelector('#mySidebar .sb-head');
  (tete || document.body).appendChild(chip);
  var host = document.getElementById('stab-params');
  if (host) {
    var sec = document.createElement('div');
    sec.className = 'smod-section'; sec.id = 'journal-section';
    sec.innerHTML = '<div class="smod-section-title">📓 Journal</div>' +
      '<div class="smod-row"><span class="smod-label" id="journal-info"></span></div>' +
      '<div class="smod-row"><span class="smod-label">Enregistrer mes actions dans l’éditeur (clics, déplacements, touches) pour améliorer l’ergonomie</span>' +
      '<input type="checkbox" class="smod-cb" id="journal-actions-cb"></div>' +
      '<div class="smod-row"><span class="smod-label">Un seul fichier à glisser dans un fil Claude</span>' +
      '<span><button class="smod-btn" type="button" id="journal-dl">Télécharger le journal</button> <button class="smod-btn" type="button" id="journal-clear">Vider le journal</button></span></div>';
    host.insertBefore(sec, host.firstChild ? host.firstChild.nextSibling : null);
    document.getElementById('journal-actions-cb').onchange = function () { lsSet(LS_ON, this.checked ? '1' : '0'); refreshUI(); };
    document.getElementById('journal-dl').onclick = download;
    document.getElementById('journal-clear').onclick = function () { clear(false); };
  }
  refreshUI();
}
function init() { installUI(); installRecorder(); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

window.TMJournal = { note: note, action: action, silence: silence, entries: function () { return entries.slice(); }, counts: counts,
  download: download, buildHtml: buildHtml, clear: clear, actionsOn: actionsOn };
})();
