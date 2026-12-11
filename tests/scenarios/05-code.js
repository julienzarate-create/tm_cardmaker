// Vérifications du code lui-même (sans ouvrir le site) : chaque fichier js/ est lu par un analyseur.
//  - un même nom ne doit pas être déclaré dans deux fichiers « globaux » (le second écraserait le premier sans prévenir) ;
//  - tout nom utilisé doit être déclaré quelque part (ou être fourni par le navigateur) ;
//  - tout fichier de js/ et css/ doit être appelé par tm_cardmaker.html, et le tampon de version doit être à jour.
const fs = require('fs'), path = require('path');
const analyse = require('../outils/analyse-js.js'), version = require('../outils/version.js');

// Noms fournis par le navigateur (ou par JavaScript) que le site utilise.
const NAVIGATEUR = ('window document localStorage navigator location console alert confirm prompt fetch setTimeout clearTimeout setInterval clearInterval ' +
  'requestAnimationFrame getComputedStyle Image FileReader Blob URL AbortController FontFace Event MouseEvent ClipboardItem performance ' +
  'Object Array String Number Boolean Math JSON Date RegExp Error Promise Set Map parseInt parseFloat isNaN isFinite undefined NaN Infinity ' +
  'encodeURIComponent decodeURIComponent atob btoa Uint8Array Uint8ClampedArray TextEncoder TextDecoder Storage unescape arguments ' +
  'cmcanvas' /* le <canvas id="cmcanvas"> de la page, que le navigateur rend accessible par son nom */).split(' ');

function lister(dossier) {
  const out = [];
  (function va(d) { fs.readdirSync(path.join(version.RACINE, d), { withFileTypes: true }).forEach(e => { if (e.isDirectory()) va(d + '/' + e.name); else out.push(d + '/' + e.name); }); })(dossier);
  return out.sort();
}

module.exports = [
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
