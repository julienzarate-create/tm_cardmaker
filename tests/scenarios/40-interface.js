// Ce que l'utilisateur lit à l'écran : barre de gauche (ordre, noms, sous-dossiers), écran d'accueil,
// panneau de réglages d'un calque, barre ◀ n ▶ sous une icône, menu de l'astérisque, paramètres, tutoriel.
'use strict';

function aides() {
  // Tout le texte visible d'un morceau de page, ligne par ligne.
  T.lignes = function (el) { if (typeof el === 'string') el = document.querySelector(el); return el ? el.innerText.replace(/\n{2,}/g, '\n').split('\n').map(function (x) { return x.trim(); }).filter(Boolean) : null; };
  // Barre de gauche : chaque bouton dans l'ordre, avec sa rubrique, son nom, son info-bulle, et s'il est caché.
  T.barre = function () {
    const out = [];
    document.querySelectorAll('.sb-sec-btn, .sb-icon, .sb-item, .sb-ready, .sb-folder-title, .sb-sub-btn, [id^="sbfolder-"], .tag-mode-btn, .click-mode-btn').forEach(function (e) {
      const p = e.closest('[id^="sbfolder-"]') && e.closest('[id^="sbfolder-"]') !== e ? e.closest('[id^="sbfolder-"]') : (e.closest('.sb-icon-grid') || e.closest('.sb-content') || e.parentNode);
      const b = /^image\d+$/.test(e.id) ? blockList[Number(e.id.slice(5))] : null;
      out.push([p && p.id || '', e.tagName.toLowerCase() + (e.id ? '#' + (b ? 'image:' + b.putUnder + '/' + b.src : e.id) : '') + '.' + String(e.className).trim().replace(/\s+/g, '.'),
        (e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 80), e.title || '', getComputedStyle(e).display === 'none' ? 'caché' : '']);
    });
    return out;
  };
  T.panneau = function () {
    const p = document.getElementById('params'); if (!p || !p.parentNode) return null;
    return Array.from(p.querySelectorAll('input, select, textarea')).filter(function (e) { return e.offsetParent !== null; }).map(function (e) {
      const row = e.closest('.pr'), lab = row ? row.querySelector('.pl') : null;
      return [e.id, lab ? lab.innerText.trim() : '', e.type === 'checkbox' ? e.checked : e.value, e.tagName === 'SELECT' ? Array.from(e.options).map(function (o) { return o.text; }).join(' | ').slice(0, 300) : ''];
    });
  };
  T.barreIcone = function () {
    const el = document.getElementById('sm-stepper'); if (!el || el.style.display === 'none') return null;
    return Array.from(el.querySelectorAll('button, select, span, label, input')).filter(function (e) { return e.offsetParent !== null; }).map(function (e) {
      return e.tagName.toLowerCase() + (e.className ? '.' + String(e.className).trim().replace(/\s+/g, '.') : '') + ' « ' + (e.tagName === 'SELECT' ? Array.from(e.options).map(function (o) { return (o.selected ? '▶' : '') + o.text; }).join(' | ') : (e.textContent || '').trim()) + ' »' + (e.title ? ' (' + e.title + ')' : '');
    });
  };
}

const S = [
  { nom: 'barre-de-gauche-et-accueil', page: async () => {
    const out = {};
    out.barre = T.barre(); out.accueil = T.lignes('#start-screen');
    await T.demarrer('green_normal'); T.clic('resources/plant');
    out.calques = T.calques().map(function (c) { return c.nom; });
    TMAssist.tick(); out.page = T.lignes('body');
    return out;
  } },
  { nom: 'panneau-de-reglages-par-type-de-calque', page: async () => {
    await T.demarrer('blue_normal', { vp: true });
    const out = {};
    function voir(nom, id) { T.deselectionner(); T.selectionner(id); out[nom] = T.panneau(); }
    voir('base', 'dragdropdiv0');
    voir('cadre', T.ids()[1]);
    voir('titre', T.role('title')); voir('description', T.role('description')); voir('cout', T.role('cost'));
    voir('ressource', T.clic('resources/plant')); voir('tuile', T.clic('tiles/ocean')); voir('badge', T.clic('tags/science'));
    voir('megacredit', T.clic('misc/megacredit')); voir('parametre', T.clic('globalparameters/oxygen'));
    const b = T.deposerBoite('production', 300, 900); voir('production', b);
    addLine(); voir('ligne', T.dernier()); addEffectBox(); voir('caseEffet', T.dernier()); addTextBox(); voir('texteLibre', T.dernier());
    voir('pv', T.trouver('VPs/1')); voir('prerequis', T.clic('requisites/min_medium'));
    voir('assetPerso', T.clic('custom_assets/cube_bleu')); voir('extension', T.clic('icons_extensions/1A'));
    return out;
  } },
  { nom: 'barre-sous-une-icone', page: async () => {
    const out = {};
    async function voir(nom, id) { T.deselectionner(); T.selectionner(id); TMErgo.updateStepper(); await T.pause(20); out[nom] = T.barreIcone(); }
    await T.demarrer('green_normal', { vp: true });
    await voir('ressource', T.clic('resources/plant'));
    await voir('megacredit', T.clic('misc/megacredit'));
    await voir('tuile', T.clic('tiles/city'));
    await voir('tuileSpeciale', T.clic('tiles/special'));
    await voir('carte', T.clic('resources/card'));
    await voir('badgeCorps', (TMErgo.setTagMode('body'), T.clic('tags/science'))); TMErgo.setTagMode('top');
    await voir('badgeHaut', T.clic('tags/earth'));
    await voir('nt', T.clic('resources/TR'));
    await voir('parametre', T.clic('globalparameters/temperature'));
    await voir('delegue', T.clic('misc/delegate'));
    await voir('parti', T.clic('parties/reds'));
    await voir('cout', T.role('cost'));
    const b = T.deposerBoite('production', 300, 900); const pr = T.dansBoite(b, 'resources/steel');
    await voir('dansProduction', pr); await voir('boiteProduction', b);
    const q = T.clic('requisites/min_medium'), c = T.centre(q);
    await voir('oxygenePrerequis', T.deposer('globalparameters/oxygen', c.x, c.y));
    await voir('badgePrerequis', T.deposer('tags/science', c.x, c.y));
    await voir('pvPrerequis', T.deposer('VPs/1', c.x, c.y));
    const cite = T.trouver('tiles/city'); TMErgo.toggleAst(cite); await T.pause(30);
    out.menuAsterisque = T.lignes('#ast-menu') || Array.from(document.querySelectorAll('[id*="ast"]')).map(function (e) { return e.id; });
    await T.demarrer('blue_normal');
    const a = T.ancre('arrow');
    await voir('coutAction', T.gaucheDe(a, 'misc/megacredit'));
    await voir('gainAction', T.droiteDe(a, 'resources/microbe'));
    await voir('fleche', T.trouver('misc/arrow'));
    return out;
  } },
  { nom: 'parametres-et-tutoriel', page: async () => {
    const out = {};
    openSettings(); await T.pause(50);
    for (const t of ['params', 'help', 'tos']) { switchSettingsTab(t); await T.pause(30); out['reglages-' + t] = T.lignes('#settings-overlay'); }
    closeSettings();
    await T.demarrer('green_normal');
    startTutorial(); await T.pause(200);
    out.tutoriel = [];
    for (let k = 0; k < 40; k++) {
      const ov = document.getElementById('tutorial-overlay'); if (!ov || ov.classList.contains('hidden')) break;
      out.tutoriel.push(T.lignes(ov)); tutorialNext(); await T.pause(120);
    }
    return out;
  } },
  { nom: 'equilibrage-en-direct-colonne-de-droite', page: async () => {
    const out = {};
    async function voir(nom) { TMAssist.setTab('bal'); TMAssist.tick(); await T.pause(30); out[nom] = T.lignes('#as-bal'); }
    await T.demarrer('green_normal'); await voir('carteVide');
    T.clic('tiles/ocean'); T.deselectionner(); const p = T.clic('resources/plant'); TMErgo.changeN(p, 1); T.deselectionner(); T.clic('tags/science'); TMErgo.applyCost(8);
    await voir('verteTropForte');
    const sg = document.querySelector('#as-bal [data-sg]'); if (sg) { sg.click(); await T.pause(50); await voir('apresSuggestion'); out.cout = aLayers[T.role('cost')].data; }
    await T.demarrer('blue_normal'); const a = T.ancre('arrow'); T.gaucheDe(a, 'misc/megacredit'); T.droiteDe(a, 'resources/card'); TMErgo.applyCost(12);
    await voir('bleueAction');
    await T.demarrer('prelude'); T.deposer('misc/megacredit', 400, 580); await voir('prelude');
    TMAssist.setTab('wri'); await T.pause(30); out.ecritureSansCle = T.lignes('#as-wri');
    return out;
  } },
  { nom: 'recherche-d-un-element', page: async () => {
    await T.demarrer('green_normal');
    const champ = document.getElementById('sb-search'), zone = document.getElementById('sb-search-results');
    function taper(t) { champ.value = t; champ.dispatchEvent(new Event('input')); return Array.prototype.map.call(zone.children, function (a) { return a.getAttribute('data-element') + ' = ' + a.textContent; }); }
    const out = { resultats: {} };
    ['océan', 'OCEAN', 'acier', 'steel', 'éclair', 'nt', 'm€', 'ou', 'cube', 'turmoil', 'cases de mars', 'pv', 'badge sci', 'spéciale', 'xyzz', '   '].forEach(function (q) { out.resultats[q] = taper(q); });
    out.messageAucun = [taper('xyzz').length, document.getElementById('sb-search-empty').style.display !== 'none', document.getElementById('sb-search-empty').textContent];
    // Un clic sur un résultat pose l'élément comme le bouton d'origine (ici une tuile rangée dans un sous-dossier).
    taper('ferme océ'); const avant = T.ids().length; zone.firstChild.click(); await T.pause(300);
    out.apresClic = T.calques().slice(avant).map(function (c) { return c.calque.element; });
    T.deselectionner();
    // Entrée pose le premier résultat ; Échap efface la recherche.
    taper('titane'); const avant2 = T.ids().length; champ.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await T.pause(300);
    out.apresEntree = T.calques().slice(avant2).map(function (c) { return c.calque.element; });
    champ.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    out.apresEchap = { texte: champ.value, resultats: zone.children.length, croixVisible: document.getElementById('sb-search-clear').style.display !== 'none' };
    out.invite = champ.placeholder; taper('');
    out.description = T.textes();
    return out;
  } },
  // Point 158 : « 🔎 Relecture automatique » (règles locales, sans IA) : remarques, correction proposée, l'utilisateur décide.
  { nom: 'relecture-automatique', page: async function () {
    await T.demarrer('green_normal', { vp: true }); T.clic('resources/plant'); T.deselectionner();
    TMErgo.applyTitle('Évènement de la grande vapeur souterraine');
    var ro = TMErgo.roles(); aLayers[ro.description].data = 'Gagner 3 megacrédits et augmente ta production d energie de 1.'; drawProject();
    var out = {};
    out.bouton = (document.getElementById('harmo-relecture') || {}).textContent || null;
    document.getElementById('harmo-relecture').click(); await T.pause(100);
    out.fenetre = Array.prototype.map.call(document.querySelectorAll('#relecture-win .rl-item'), function (e) { return e.innerText.replace(/\s+/g, ' ').trim(); });
    document.querySelector('#relecture-win [data-rl-ok]').click(); await T.pause(100);
    out.apresUneCorrection = aLayers[ro.description].data;
    document.getElementById('rl-tout').click(); await T.pause(100);
    out.apresToutCorriger = { titre: aLayers[ro.title].data, description: aLayers[ro.description].data };
    out.fenetreFinale = Array.prototype.map.call(document.querySelectorAll('#relecture-win .rl-item, #relecture-win .rl-rien'), function (e) { return e.innerText.replace(/\s+/g, ' ').trim(); });
    document.getElementById('rl-fermer').click();
    out.fermee = !document.getElementById('relecture-win');
    return out;
  } },
];

const editeur = require('./20-editeur.js');
module.exports = S.map(function (s) {
  return { nom: s.nom, args: [editeur.AIDES, aides.toString(), s.page.toString()], page: async (a) => {
    (0, eval)('(' + a[0] + ')')(); (0, eval)('(' + a[1] + ')')();
    return await (0, eval)('(' + a[2] + ')')();
  } };
});
