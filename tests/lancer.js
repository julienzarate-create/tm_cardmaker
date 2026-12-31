#!/usr/bin/env node
// Tests automatiques du site : chaque scénario pilote le vrai site dans un navigateur (Chromium, via Playwright),
// puis son résultat (calques, textes, équilibrage, image de la carte) est comparé à la référence enregistrée.
//
//   node tests/lancer.js                 tout vérifier
//   node tests/lancer.js verte prod      seulement les scénarios dont le nom contient « verte » ou « prod »
//   node tests/lancer.js --maj [noms]    enregistrer le résultat actuel comme nouvelle référence
//   node tests/lancer.js --liste         lister les scénarios
//
// Une référence ne se met à jour (--maj) que lorsqu'un changement est VOULU et vérifié à l'œil.
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const servir = require('./outils/serveur.js');

const RACINE = path.resolve(__dirname, '..');
const REF = path.join(__dirname, 'reference');
const SORTIE = path.join(__dirname, '_sortie');
const args = process.argv.slice(2);
const MAJ = args.includes('--maj'), LISTE = args.includes('--liste');
const filtres = args.filter(a => !a.startsWith('--'));

function chargerScenarios() {
  const dir = path.join(__dirname, 'scenarios');
  let tous = [];
  fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort().forEach(f => {
    const groupe = f.replace(/\.js$/, '');
    require(path.join(dir, f)).forEach(s => tous.push(Object.assign({ groupe }, s, { nom: groupe + '--' + s.nom })));
  });
  const vus = {};
  tous.forEach(s => { if (vus[s.nom]) throw new Error('Deux scénarios portent le même nom : ' + s.nom); vus[s.nom] = 1; });
  return filtres.length ? tous.filter(s => filtres.some(f => s.nom.includes(f))) : tous;
}

// JSON stable (clés triées) pour que la comparaison ne dépende pas de l'ordre de création des propriétés.
function stable(v) {
  if (Array.isArray(v)) return v.map(stable);
  if (v && typeof v === 'object') { const o = {}; Object.keys(v).sort().forEach(k => { o[k] = stable(v[k]); }); return o; }
  return v;
}
function texte(v) { return JSON.stringify(stable(v), null, 1) + '\n'; }
function differences(a, b, max) {
  const la = a.split('\n'), lb = b.split('\n'), out = [];
  let i = 0, j = 0;
  while ((i < la.length || j < lb.length) && out.length < max) {
    if (la[i] === lb[j]) { i++; j++; continue; }
    // petit rattrapage : cherche la ligne suivante commune dans une fenêtre de 40 lignes
    let ok = false;
    for (let d = 1; d < 40 && !ok; d++) {
      if (la[i + d] !== undefined && la[i + d] === lb[j]) { for (let k = 0; k < d; k++) out.push('  - (référence) ' + la[i + k].trim()); i += d; ok = true; }
      else if (lb[j + d] !== undefined && lb[j + d] === la[i]) { for (let k = 0; k < d; k++) out.push('  + (obtenu)    ' + lb[j + k].trim()); j += d; ok = true; }
    }
    if (!ok) { out.push('  - (référence) ' + String(la[i]).trim()); out.push('  + (obtenu)    ' + String(lb[j]).trim()); i++; j++; }
  }
  return out.slice(0, max);
}

// Horloge et hasard fixes : les dates écrites dans les calques ou affichées ne changent pas d'un lancement à l'autre.
const DETERMINISME = `(() => {
  const Vraie = Date; let t = 1797000000000;
  function Fausse(...a) { if (!(this instanceof Fausse)) return new Vraie(t).toString(); return a.length ? new Vraie(...a) : new Vraie(t += 7); }
  Fausse.prototype = Vraie.prototype; Fausse.now = () => (t += 7); Fausse.parse = Vraie.parse; Fausse.UTC = Vraie.UTC;
  window.Date = Fausse;
  let s = 42; Math.random = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
})();`;

async function ouvrir(nav, serveur, options) {
  options = options || {};
  // Point 248 : « réduire les animations » activé : le site est instantané, les résultats ne dépendent pas du moment de la mesure.
  const ctx = await nav.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1, locale: 'fr-FR', timezoneId: 'Europe/Paris', reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const journal = [];
  page.on('console', m => { if (m.type() === 'error') { const t = m.text(); if (!/ERR_FAILED|Failed to load resource/.test(t)) journal.push('console.error : ' + t); } });
  page.on('pageerror', e => journal.push('ERREUR JS : ' + e.message + ' | ' + String(e.stack || '').split('\n').slice(1, 3).join(' | ')));
  page.on('dialog', d => d.accept().catch(() => {}));
  await page.addInitScript(DETERMINISME);
  if (options.avantChargement) await options.avantChargement(page, ctx);
  // Aucune requête ne sort : tout ce qui n'est pas le site local est coupé (les scénarios « api » posent leurs propres réponses simulées).
  await page.route(u => !u.href.startsWith(serveur.url), r => r.abort());
  await page.goto(serveur.url + '/tm_cardmaker.html');
  await page.evaluate(() => document.fonts.ready);
  await page.addScriptTag({ path: path.join(__dirname, 'outils', 'aide-page.js') });
  await page.evaluate(async () => {
    // Polices du canevas chargées avant de dessiner (sinon le premier rendu utilise une police de secours).
    await Promise.all(['46px Prototype', '28px Pagella', 'italic bold 22px Pagella', 'bold 28px Pagella', 'italic 28px Pagella'].map(f => document.fonts.load(f)));
    await T.attendreImages();
  });
  return { ctx, page, journal };
}

async function comparerImages(page, refB64, obtB64) {
  return page.evaluate(async ([a, b]) => {
    function charge(src) { return new Promise((ok, ko) => { const im = new Image(); im.onload = () => ok(im); im.onerror = ko; im.src = src; }); }
    const [ia, ib] = await Promise.all([charge(a), charge(b)]);
    if (ia.width !== ib.width || ia.height !== ib.height) return { taille: [ia.width, ia.height, ib.width, ib.height] };
    function pix(im) { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); return x.getImageData(0, 0, im.width, im.height).data; }
    const pa = pix(ia), pb = pix(ib); let n = 0, max = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let i = 0; i < pa.length; i += 4) {
      const d = Math.max(Math.abs(pa[i] - pb[i]), Math.abs(pa[i + 1] - pb[i + 1]), Math.abs(pa[i + 2] - pb[i + 2]), Math.abs(pa[i + 3] - pb[i + 3]));
      if (d) { n++; if (d > max) max = d; const p = i / 4, x = p % ia.width, y = (p - x) / ia.width; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    return { pixels: n, ecartMax: max, zone: n ? [x0, y0, x1, y1] : null };
  }, ['data:image/png;base64,' + refB64, 'data:image/png;base64,' + obtB64]);
}

(async () => {
  const scenarios = chargerScenarios();
  if (LISTE) { scenarios.forEach(s => console.log(s.nom)); return; }
  if (!scenarios.length) { console.log('Aucun scénario ne correspond.'); process.exit(1); }
  fs.mkdirSync(REF, { recursive: true });
  fs.rmSync(SORTIE, { recursive: true, force: true });
  const serveur = await servir(RACINE);
  const nav = await chromium.launch();
  let echecs = 0, crees = 0, t0 = Date.now();
  const lignes = [];
  async function jouer(s, premierEssai) {
    const t1 = Date.now();
    let res, png = null, erreur = null, o;
    try {
      o = await ouvrir(nav, serveur, s);
      if (s.noeud) res = await s.noeud(o.page, { serveur, ctx: o.ctx, journal: o.journal });
      else res = await o.page.evaluate(s.page, s.args === undefined ? null : s.args);
      if (s.image) png = (await o.page.evaluate(async () => { await T.attendreImages(); return T.png(); })).split(',')[1];
    } catch (e) { erreur = e; }
    const journal = o ? o.journal : [];
    const fJson = path.join(REF, s.nom + '.json'), fPng = path.join(REF, s.nom + '.png');
    const obtenu = erreur ? null : texte({ resultat: res, erreursJs: journal });
    let etat = 'ok', details = [];
    if (erreur) { etat = 'ÉCHEC'; details.push('  ' + String(erreur.message || erreur).split('\n').slice(0, 6).join('\n  ')); }
    else if (MAJ || !fs.existsSync(fJson)) {
      const avant = fs.existsSync(fJson) ? fs.readFileSync(fJson, 'utf8') : null;
      fs.writeFileSync(fJson, obtenu);
      if (png) fs.writeFileSync(fPng, Buffer.from(png, 'base64'));
      etat = avant === null ? 'référence créée' : avant === obtenu ? 'ok (référence inchangée)' : 'référence MISE À JOUR';
      if (avant === null) crees++;
      if (journal.length) details.push('  attention, erreurs JavaScript enregistrées dans la référence :', ...journal.map(j => '    ' + j));
    } else {
      const ref = fs.readFileSync(fJson, 'utf8');
      if (ref !== obtenu) {
        etat = 'ÉCHEC'; details.push(' données différentes :', ...differences(ref, obtenu, 24));
        fs.mkdirSync(SORTIE, { recursive: true }); fs.writeFileSync(path.join(SORTIE, s.nom + '.obtenu.json'), obtenu);
      }
      if (png) {
        const refPng = fs.existsSync(fPng) ? fs.readFileSync(fPng).toString('base64') : null;
        if (refPng !== png) {
          const d = refPng ? await comparerImages(o.page, refPng, png) : { absente: true };
          // Audit A1 : `tolerance: { ecart, pixels }` sur un scénario = image acceptée si elle ne s'écarte que de peu (une très petite image
          // réduite n'est pas dessinée au pixel près d'un lancement à l'autre). Sans ce champ : identique au pixel près, comme avant.
          const tol = s.tolerance && d.pixels > 0 && d.ecartMax <= s.tolerance.ecart && d.pixels <= s.tolerance.pixels;
          if (!(d.pixels === 0) && !tol) {
            etat = 'ÉCHEC'; details.push(' image différente : ' + JSON.stringify(d));
            fs.mkdirSync(SORTIE, { recursive: true }); fs.writeFileSync(path.join(SORTIE, s.nom + '.obtenu.png'), Buffer.from(png, 'base64'));
          }
        }
      }
    }
    if (o) await o.ctx.close();
    // Audit A1 : un échec pendant le passage à plusieurs est rejoué une fois, seul, à la fin (certains essais dépendent de la vitesse de la
    // machine). S'il passe seul, c'est écrit en clair ; s'il échoue encore, c'est un vrai échec.
    if (etat === 'ÉCHEC' && premierEssai) { aRejouer.push(s); console.log('… ' + s.nom + '  [échec à plusieurs, rejoué seul à la fin]'); return; }
    if (etat === 'ÉCHEC') echecs++;
    if (etat !== 'ÉCHEC' && premierEssai === false) rattrapes++;
    console.log((etat === 'ÉCHEC' ? '✗ ' : '✓ ') + s.nom + '  [' + etat + (premierEssai === false ? ', 2e essai, seul' : '') + ', ' + (Date.now() - t1) + ' ms]');
    if (details.length) console.log(details.join('\n'));
  }
  const aRejouer = []; let rattrapes = 0;
  // Plusieurs scénarios en parallèle (chacun dans son propre contexte de navigateur, donc sans mémoire partagée).
  const file = scenarios.slice(), PARALLELE = Math.max(1, Number(process.env.TESTS_PARALLELE) || 4);
  await Promise.all(Array.from({ length: Math.min(PARALLELE, file.length) }, async () => { while (file.length) await jouer(file.shift(), PARALLELE > 1 && scenarios.length > 1 && !MAJ && !process.env.TESTS_SANS_REPRISE ? true : undefined); }));
  for (const s of aRejouer) await jouer(s, false);
  await nav.close(); serveur.close();
  console.log('\n' + scenarios.length + ' scénario(s), ' + echecs + ' échec(s)' + (crees ? ', ' + crees + ' référence(s) créée(s)' : '') + (rattrapes ? ', ' + rattrapes + ' passé(s) seulement au 2e essai (seul)' : '') + ', ' + Math.round((Date.now() - t0) / 1000) + ' s.');
  if (echecs) console.log('Résultats obtenus dans tests/_sortie/ (à comparer aux fichiers de tests/reference/).');
  process.exit(echecs ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
