// ============================================================
// RECHERCHE D'UN ÉLÉMENT — champ au-dessus de la barre de gauche
// On tape « océan », « acier », « badge »… : les éléments du catalogue (js/catalogue.js) qui correspondent
// s'affichent juste sous le champ, y compris ceux rangés dans un sous-dossier. Un clic ou un glisser-déposer
// sur un résultat fait exactement la même chose que sur le bouton d'origine. Entrée = premier résultat, Échap = effacer.
// ============================================================
(function () {
'use strict';
var MAX = 30;
// Mots de la rubrique, pour trouver « tuile », « badge », « ressource »…
var RUBRIQUES = { tags: 'badge tag', resources: 'ressource resource', tiles: 'tuile tile', globalparameters: 'parametre global parameter', parties: 'parti party turmoil',
  misc: 'symbole divers symbol misc', requisites: 'prerequis requirement', VPs: 'pv point de victoire vp victory point', custom_assets: 'asset perso custom', icons_extensions: 'extension icone icon' };

// Minuscules, sans accents : « Océan » et « ocean » se trouvent l'un l'autre.
function simple(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/₂/g, '2').replace(/[^a-z0-9€]+/g, ' ').replace(/\s+/g, ' ').trim(); }

// Bouton d'origine de l'élément dans la barre de gauche (absent ou masqué : l'élément n'est pas proposé).
function bouton(i) { var el = document.getElementById('image' + i); return el && el.style.display !== 'none' ? el : null; }

// Résultats pour un texte tapé : [{ i (numéro dans le catalogue), nom }], les meilleurs d'abord.
function chercher(texte) {
  var q = simple(texte); if (!q) return [];
  var mots = q.split(' '), out = [];
  blockList.forEach(function (f, i) {
    if (f.hidden || f.noMenu || f.putUnder === 'templates' || !bouton(i)) return;
    var noms = simple([f.fr, f.en, f.text].join(' '));
    var dossier = f.folder && typeof _subFolderTitle === 'function' ? _subFolderTitle(f.folder) : '';
    var plus = simple([Array.isArray(f.mot) ? f.mot.join(' ') : f.mot, f.src, RUBRIQUES[f.menuSection || f.putUnder], dossier].join(' '));
    var ia = simple(f.ia);
    // Dans le nom : le texte peut être au milieu d'un mot (dès 3 lettres). Ailleurs (rubrique, sous-dossier, description) : début de mot seulement.
    function debut(t, m) { return (' ' + t).indexOf(' ' + m) !== -1; }
    function trouve(m) { return (m.length >= 3 ? noms.indexOf(m) !== -1 : debut(noms, m)) || debut(plus, m) || (m.length >= 4 && debut(ia, m)); }
    if (!mots.every(trouve)) return;
    // Classement : le nom commence par le texte, puis le nom le contient, puis un mot du nom commence par lui, puis le reste.
    var rang = noms.indexOf(q) === 0 ? 0 : (' ' + noms).indexOf(' ' + q) !== -1 ? 1 : noms.indexOf(q) !== -1 ? 2 : mots.every(function (m) { return noms.indexOf(m) !== -1; }) ? 3 : 4;
    out.push({ i: i, nom: f.text, rang: rang });
  });
  out.sort(function (a, b) { return a.rang - b.rang || a.i - b.i; });
  return out.slice(0, MAX).map(function (r) { return { i: r.i, nom: r.nom }; });
}

function afficher() {
  var champ = $('sb-search'), zone = $('sb-search-results'), vide = $('sb-search-empty'), croix = $('sb-search-clear');
  if (!champ || !zone) return;
  var res = chercher(champ.value);
  zone.innerHTML = '';
  croix.style.display = champ.value ? '' : 'none';
  vide.style.display = champ.value.trim() && !res.length ? '' : 'none';
  res.forEach(function (r) {
    var f = blockList[r.i], a = document.createElement('a');
    a.href = '#'; a.className = 'sb-icon sb-search-item'; a.title = r.nom; a.setAttribute('data-element', f.putUnder + '/' + f.src);
    var img = document.createElement('img'); img.src = f.putUnder + '/' + f.src + '.png'; img.alt = r.nom;
    var lbl = document.createElement('span'); lbl.textContent = r.nom;
    a.appendChild(img); a.appendChild(lbl);
    a.addEventListener('click', function (e) { e.preventDefault(); var b = bouton(r.i); if (b) b.click(); });
    a.draggable = true;
    a.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/plain', String(r.i)); e.dataTransfer.effectAllowed = 'copy'; _sbDragIdx = r.i; });
    zone.appendChild(a);
  });
}
function effacer() { var champ = $('sb-search'); if (champ) { champ.value = ''; afficher(); } }

function init() {
  var champ = $('sb-search'); if (!champ) return;
  champ.addEventListener('input', afficher);
  champ.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { effacer(); champ.blur(); }
    else if (e.key === 'Enter') { e.preventDefault(); var premier = $('sb-search-results').firstChild; if (premier) premier.click(); }
  });
  $('sb-search-clear').addEventListener('click', function () { effacer(); champ.focus(); });
  afficher();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
window.TMRecherche = { chercher: chercher, afficher: afficher, effacer: effacer };
})();
