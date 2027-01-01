'use strict';
// Fabrique donnees/mots-fr.js (point 798, mots collés) : un « filtre de Bloom » des mots français, c'est-à-dire un tableau de bits
// qui dit si un mot existe, sans contenir la liste elle-même (14 bits par mot, 10 empreintes : environ 1 erreur sur 1000, toujours
// dans le sens « mot inconnu pris pour connu »).
// Source : paquet npm « an-array-of-french-words » (licence MIT, Zeke Sikelianos), fichier index.json (~336 000 formes).
//   node tests/outils/mots-fr.js chemin/vers/index.json
// Les empreintes (h1, h2) doivent rester les mêmes que dans js/mots-colles.js.
const fs = require('fs'), path = require('path');
const source = process.argv[2];
if (!source) { console.error('Usage : node tests/outils/mots-fr.js chemin/vers/index.json'); process.exit(1); }
function norme(m) { return String(m).toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae'); }
function h1(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
function h2(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) | 0; return (h | 1) >>> 0; }
const mots = new Set();
JSON.parse(fs.readFileSync(source, 'utf8')).forEach(m => norme(m).split(/[^a-zàâäçéèêëîïôöùûüÿ]+/).forEach(p => { if (p) mots.add(p); }));
const K = 10, M = mots.size * 14, bits = new Uint8Array(Math.ceil(M / 8));
mots.forEach(m => { const a = h1(m), b = h2(m); for (let i = 0; i < K; i++) { const j = (a + i * b) % M; bits[j >> 3] |= 1 << (j & 7); } });
const sortie = path.join(__dirname, '..', '..', 'donnees', 'mots-fr.js');
fs.writeFileSync(sortie, '// Fabriqué par tests/outils/mots-fr.js (ne pas modifier à la main) : filtre de Bloom de ' + mots.size + ' mots français.\n' +
  '// Source : an-array-of-french-words (licence MIT, Zeke Sikelianos). Lu par js/mots-colles.js (point 798).\n' +
  'window.TM_MOTS_FR = { m: ' + M + ', k: ' + K + ', bits: "' + Buffer.from(bits).toString('base64') + '" };\n');
console.log(mots.size + ' mots, ' + Math.round(fs.statSync(sortie).size / 1024) + ' Ko : ' + sortie);
