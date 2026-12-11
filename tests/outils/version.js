// Tampon de version : tous les fichiers css/ et js/ appelés par tm_cardmaker.html portent « ?v=… » (empreinte de leur contenu).
// Ainsi, après une mise à jour du site, le navigateur ne mélange jamais un ancien fichier gardé en mémoire avec les nouveaux.
// À lancer après toute modification d'un fichier css/ ou js/ :   node tests/outils/version.js
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const RACINE = path.join(__dirname, '..', '..'), PAGE = path.join(RACINE, 'tm_cardmaker.html');
const RE = /(<script src="|<link rel="stylesheet" href=")((?:js|css|equilibrage)\/[^"?]+)(?:\?v=[0-9a-f]*)?"/g;
function fichiers(html) { return [...html.matchAll(RE)].map(m => m[2]); }
function empreinte(html) {
  const h = crypto.createHash('sha1');
  fichiers(html).forEach(f => { h.update(f + '\n'); h.update(fs.readFileSync(path.join(RACINE, f))); });
  return h.digest('hex').slice(0, 10);
}
function tamponner(html) { const v = empreinte(html); return html.replace(RE, (t, a, f) => a + f + '?v=' + v + '"'); }
module.exports = { fichiers, empreinte, tamponner, PAGE, RACINE };
if (require.main === module) {
  const html = fs.readFileSync(PAGE, 'utf8'), neuf = tamponner(html);
  if (neuf !== html) { fs.writeFileSync(PAGE, neuf); console.log('Tampon de version mis à jour : ' + empreinte(html)); }
  else console.log('Tampon de version déjà à jour : ' + empreinte(html));
}
