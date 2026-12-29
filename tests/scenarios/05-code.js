// Vérifications du code lui-même (sans ouvrir le site) : chaque fichier js/ est lu par un analyseur.
//  - un même nom ne doit pas être déclaré dans deux fichiers « globaux » (le second écraserait le premier sans prévenir) ;
//  - tout nom utilisé doit être déclaré quelque part (ou être fourni par le navigateur) ;
//  - tout fichier de js/ et css/ doit être appelé par tm_cardmaker.html, et le tampon de version doit être à jour.
const fs = require('fs'), path = require('path');
const analyse = require('../outils/analyse-js.js'), version = require('../outils/version.js');

// Noms fournis par le navigateur (ou par JavaScript) que le site utilise.
const NAVIGATEUR = ('window document MutationObserver ResizeObserver ReferenceError localStorage sessionStorage navigator location console alert confirm prompt fetch setTimeout clearTimeout setInterval clearInterval ' +
  'BroadcastChannel requestAnimationFrame getComputedStyle Image FileReader Blob FormData URL AbortController FontFace Event MouseEvent CustomEvent DragEvent indexedDB IDBKeyRange ClipboardItem performance ' +
  'Object Array String Number Boolean Math JSON Date RegExp Error Promise Set Map parseInt parseFloat isNaN isFinite undefined NaN Infinity ' +
  'encodeURIComponent decodeURIComponent decodeURI atob btoa DataView Uint8Array Uint8ClampedArray Uint32Array Int32Array Float32Array Float64Array cancelAnimationFrame createImageBitmap WeakMap crypto KeyboardEvent TextEncoder TextDecoder Storage unescape arguments ' +
  'cmcanvas' /* le <canvas id="cmcanvas"> de la page, que le navigateur rend accessible par son nom */).split(' ');

function lister(dossier) {
  const out = [];
  (function va(d) { fs.readdirSync(path.join(version.RACINE, d), { withFileTypes: true }).forEach(e => { if (e.isDirectory()) va(d + '/' + e.name); else if (/\.(js|css)$/.test(e.name)) out.push(d + '/' + e.name); }); })(dossier);
  return out.sort();
}

// Lit js/catalogue.js hors du navigateur.
function chargerCatalogue() {
  const code = fs.readFileSync(path.join(version.RACINE, 'js/catalogue.js'), 'utf8');
  return new Function('LANG', code + '\nreturn { CATALOGUE: CATALOGUE, Catalogue: Catalogue, ANCIENS_NUMEROS: ANCIENS_NUMEROS, ANCIENNES_CLES: ANCIENNES_CLES, DOSSIERS_TEXTE: DOSSIERS_TEXTE };')('fr');
}

module.exports = [
  // Le catalogue des éléments (js/catalogue.js) : fiches complètes, images présentes, anciens projets toujours lisibles.
  { nom: 'catalogue-des-elements', noeud: async () => {
    const c = chargerCatalogue(), cles = c.CATALOGUE.map(f => f.putUnder + '/' + f.src);
    const fonds = new Set(c.CATALOGUE.filter(f => f.hidden).map(f => f.text));
    const dossiers = new Set(c.CATALOGUE.filter(f => f.folderOwner).map(f => f.folderOwner).concat(Object.keys(c.DOSSIERS_TEXTE)));
    return {
      nombreDeFiches: cles.length,
      clesEnDouble: cles.filter((k, i) => cles.indexOf(k) !== i),
      imagesAbsentes: c.CATALOGUE.filter(f => !fs.existsSync(path.join(version.RACINE, f.putUnder, f.src + '.png'))).map(f => f.putUnder + '/' + f.src),
      boutonsSansNom: c.CATALOGUE.filter(f => !f.hidden && !(f.fr && f.en) && !f.text).map(f => f.putUnder + '/' + f.src),
      fondsAutreJoueurInconnus: c.CATALOGUE.filter(f => f.otherbg && !fonds.has(f.otherbg)).map(f => f.putUnder + '/' + f.src + ' → ' + f.otherbg),
      sousDossiersSansBouton: c.CATALOGUE.filter(f => f.folder && !dossiers.has(f.folder)).map(f => f.putUnder + '/' + f.src + ' → ' + f.folder),
      // Pour information : éléments que l'import ne sait pas reconnaître (pas de champ « ia ») parmi les rubriques proposées à Claude.
      nonReconnusALImport: c.CATALOGUE.filter(f => !f.hidden && !f.ia && ['tags', 'resources', 'tiles', 'globalparameters'].indexOf(f.putUnder) !== -1).map(f => f.putUnder + '/' + f.src),
      // Liste figée des anciens numéros : ne doit JAMAIS changer, et chaque clé doit toujours mener à une fiche.
      anciensNumeros: c.ANCIENS_NUMEROS.length + ' clés, empreinte ' + require('crypto').createHash('sha1').update(c.ANCIENS_NUMEROS.join('|')).digest('hex').slice(0, 12),
      anciensNumerosPerdus: c.ANCIENS_NUMEROS.filter(k => c.Catalogue.numero(k) < 0),
      anciennesClesPerdues: Object.keys(c.ANCIENNES_CLES).filter(k => c.Catalogue.numero(k) < 0),
    };
  } },

  // Session 6, point 208 : les images des modèles gardent leur taille (1703 × 2319 en vertical, 1126 × 826 en horizontal).
  { nom: 'taille-des-images-de-modeles', noeud: async () => {
    const out = {};
    fs.readdirSync(path.join(version.RACINE, 'templates')).filter(f => /\.png$/.test(f)).sort().forEach(f => {
      const b = fs.readFileSync(path.join(version.RACINE, 'templates', f));
      out[f] = b.readUInt32BE(16) + ' x ' + b.readUInt32BE(20);
    });
    return out;
  } },
  { nom: 'noms-en-double-ou-inconnus', noeud: async () => {
    const html = fs.readFileSync(version.PAGE, 'utf8');
    const appeles = version.fichiers(html), js = appeles.filter(f => /\.js$/.test(f));
    const declare = new Map(), doublons = [], analyses = {};
    js.forEach(f => {
      const a = analyses[f] = analyse(fs.readFileSync(path.join(version.RACINE, f), 'utf8'));
      a.top.forEach(n => { if (declare.has(n)) doublons.push(n + ' : ' + declare.get(n) + ' et ' + f); else declare.set(n, f); });
    });
    const connus = new Set(NAVIGATEUR), inconnus = [];
    // Noms posés sur window par une affectation (window.TMErgo = …) : connus aussi.
    js.forEach(f => { (fs.readFileSync(path.join(version.RACINE, f), 'utf8').match(/window\.([A-Za-z_$][\w$]*)\s*=[^=]/g) || []).forEach(m => connus.add(m.replace(/^window\./, '').replace(/\s*=.*$/, ''))); });
    js.forEach(f => { analyses[f].libres.forEach((lignes, n) => { if (!declare.has(n) && !connus.has(n)) inconnus.push(n + ' : ' + f + ' ligne ' + lignes[0]); }); });
    const presents = lister('js').concat(lister('css'));
    return {
      nomsDeclaresDeuxFois: doublons,
      nomsInconnus: inconnus,
      fichiersJamaisAppeles: presents.filter(f => appeles.indexOf(f) < 0),
      fichiersAppelesAbsents: appeles.filter(f => !fs.existsSync(path.join(version.RACINE, f))),
      tamponDeVersion: version.tamponner(html) === html ? 'à jour' : 'PAS À JOUR : lancer « node tests/outils/version.js »',
    };
  } },
];
