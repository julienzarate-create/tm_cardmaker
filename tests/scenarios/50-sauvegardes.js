// Sauvegardes : les projets enregistrés (image PNG qui contient les calques) doivent toujours se rouvrir à l'identique,
// y compris les ANCIENS fichiers. Les fichiers de tests/fichiers/projet-*.png ont été enregistrés avec la version du site
// d'avant le rangement du code (décembre 2026) : ils ne doivent JAMAIS être régénérés, ils jouent le rôle des cartes
// que Julien a sauvegardées sur son ordinateur.
//   Pour AJOUTER un nouveau fichier témoin : TESTS_CREER_PROJETS=1 node tests/lancer.js sauvegardes--creer
'use strict';
const fs = require('fs'), path = require('path');
const DOSSIER = path.join(__dirname, '..', 'fichiers');
const PHOTO = path.join(DOSSIER, 'photo-de-carte.jpg');
const editeur = require('./20-editeur.js');

async function preparer(page) { await page.evaluate(a => { (0, eval)('(' + a + ')')(); }, editeur.AIDES); }
// Clique « Sauvegarder » et récupère le fichier téléchargé.
async function sauvegarder(page, fichier) {
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.evaluate(() => clickSaveProject())]);
  await dl.saveAs(fichier);
  await page.waitForTimeout(300);
  return fichier;
}
// « Ouvrir projet » avec un fichier.
async function ouvrirProjet(page, fichier) {
  await page.evaluate(() => { resetProject(false); if (window.TMAssist && TMAssist.resetCard) TMAssist.resetCard(); projectLoad = true; });
  await page.setInputFiles('#fileselection', fichier);
  await page.waitForFunction(() => projectLoad === false && Object.keys(aLayers).length > 1, null, { timeout: 15000 });
  await page.waitForTimeout(400);
  await page.evaluate(() => { hideStart(); });
}
const etat = page => page.evaluate(() => T.etat());

// Les cartes témoins (créées une seule fois, voir plus haut).
const CONSTRUIRE = {
  'tous-les-elements': async page => {
    await page.evaluate(async () => {
      await T.demarrer('green_normal');
      let k = 0;
      for (let i = 0; i < blockList.length; i++) {
        const b = blockList[i]; if (b.hidden || b.putUnder === 'templates' || b.putUnder === 'requisites' || b.putUnder === 'VPs') continue;
        TMErgo.quiet = true; const l = addBlock(i); TMErgo.quiet = false;
        l.width = 46; l.height = 46; l.x = 20 + (k % 16) * 49; l.y = 250 + Math.floor(k / 16) * 49; k++;
        if (i % 7 === 0 && l.obg !== undefined) l.obg = true;
      }
      TMErgo.quiet = true; addBlock(T.idx('requisites/max_big')); addBlock(T.idx('VPs/blank')); addBlock(T.idx('VPs/2')); TMErgo.quiet = false;
      drawProject(); saveToHistory(); autoSaveImmediately();
    });
  },
  'carte-bleue-riche': async page => {
    await page.evaluate(async () => {
      await T.demarrer('blue_normal', { vp: true });
      const a = T.ancre('arrow');
      const m = T.gaucheDe(a, 'misc/megacredit'); TMErgo.changeN(m, 1); T.droiteDe(a, 'resources/microbe');
      const v = T.trouver('VPs/1'), vc = T.centre(v); const pv = T.deposer('resources/microbe', vc.x, vc.y); TMErgo.changeN(pv, 1);
      const q = T.clic('requisites/min_medium'), c = T.centre(q); const o = T.deposer('globalparameters/oxygen', c.x, c.y); TMErgo.changeN(o, 1); TMErgo.changeN(o, 1);
      T.deselectionner(); const b = T.deposerBoite('production', 250, 900); const e = T.dansBoite(b, 'resources/power', true); T.dansBoite(b, 'resources/plant'); T.dansBoite(b, 'resources/plant');
      T.deselectionner(); const cite = T.clic('tiles/city'); TMErgo.toggleAst(cite);
      T.deselectionner(); const r = T.clic('resources/animal'); TMErgo.toggleSm(r, 'neg'); TMErgo.toggleSm(r, 'obg'); aLayers[r].yob = true;
      T.deselectionner(); T.clic('tags/microbe'); T.clic('tags/science');
      T.habiller(9, 'Fourmilière géante', 'Petites mais costaudes');
    });
    await page.setInputFiles('#fileselection', PHOTO);   // illustration locale
    await page.waitForFunction(() => Object.values(aLayers).some(l => l.type === 'userFile'), null, { timeout: 8000 });
    await page.evaluate(() => { T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately(); });
  },
  'prelude': async page => {
    await page.evaluate(async () => {
      await T.demarrer('prelude');
      T.clic('tags/earth'); const b = T.deposerBoite('production', 300, 560); T.dansBoite(b, 'resources/steel'); T.deselectionner();
      T.deposer('misc/megacredit', 520, 580); T.deposer('resources/card', 640, 580);
      T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
    });
  }
};
const NOMS = Object.keys(CONSTRUIRE);
const fichierDe = n => path.join(DOSSIER, 'projet-' + n + '.png');

const S = NOMS.map(n => ({ nom: 'ancien-projet-' + n, image: true, noeud: async page => {
  await preparer(page);
  await ouvrirProjet(page, fichierDe(n));
  const ouvert = await etat(page);
  // Aller-retour : on ré-enregistre ce projet avec le site actuel, on le rouvre, tout doit être pareil.
  const tmp = path.join(require('os').tmpdir(), 'tm-test-' + n + '-' + process.pid + '.png');
  await sauvegarder(page, tmp);
  await ouvrirProjet(page, tmp);
  const rouvert = await etat(page);
  fs.unlinkSync(tmp);
  const pareil = JSON.stringify(ouvert) === JSON.stringify(rouvert);
  return { ouvert: ouvert, allerRetour: pareil ? 'identique' : rouvert };
} }));

S.push({ nom: 'reprise-automatique-apres-fermeture', image: true, noeud: async page => {
  await preparer(page);
  await CONSTRUIRE['prelude'](page);
  await page.evaluate(async () => { await T.demarrer('green_normal', { vp: true }); T.clic('resources/plant'); T.deselectionner(); T.clic('tags/plant'); TMErgo.applyTitle('Reprise'); T.deselectionner(); drawProject(); saveToHistory(); });
  await page.waitForTimeout(1200);
  const avant = await page.evaluate(() => ({ calques: T.calques(), sauvegardeAuto: (localStorage.getItem('autosave') || '').length > 100 }));
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  await page.addScriptTag({ path: path.join(__dirname, '..', 'outils', 'aide-page.js') });
  await page.waitForTimeout(600);
  const apres = await page.evaluate(async () => { await T.attendreImages(); return { accueilVisible: document.getElementById('start-screen').style.display !== 'none', boutonRevenirALaCarte: getComputedStyle(document.getElementById('start-back')).display !== 'none', calques: T.calques() }; });
  return { avant, apres };
} });

// Sauvegarde automatique laissée par une version du site d'avant le catalogue : les éléments y sont notés par leur
// ancien numéro (iNum) et non par leur clé. Elle doit se rouvrir à l'identique.
S.push({ nom: 'reprise-automatique-ancien-format', image: true, noeud: async page => {
  await preparer(page);
  await page.evaluate(async () => {
    await T.demarrer('blue_normal', { vp: true });
    T.clic('tiles/ocean'); T.deselectionner(); T.clic('resources/card'); T.deselectionner(); T.clic('tags/space'); T.deselectionner(); T.clic('misc/megacredit');
    T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
  });
  const avant = await page.evaluate(() => {
    const neuf = JSON.parse(localStorage.getItem('autosave'));
    const ancien = neuf.map(l => { if (l.type !== 'block') return l; const o = Object.assign({}, l); o.iNum = ANCIENS_NUMEROS.indexOf(o.cle); delete o.cle; return o; });
    localStorage.setItem('autosave', JSON.stringify(ancien));
    return { calques: T.calques(), formatActuel: neuf.filter(l => l.type === 'block').map(l => [l.cle, l.iNum === undefined ? 'sans numéro' : l.iNum]), ancienFormat: ancien.filter(l => l.type === 'block').map(l => l.iNum) };
  });
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  await page.addScriptTag({ path: path.join(__dirname, '..', 'outils', 'aide-page.js') });
  await page.waitForTimeout(600);
  const apres = await page.evaluate(async () => { await T.attendreImages(); return T.calques(); });
  const sansNom = c => JSON.stringify(c.map(x => x.calque));
  return { avant, apresRechargement: sansNom(avant.calques) === sansNom(apres) ? 'identique' : apres };
} });

S.push({ nom: 'ancien-format-sliceofbread', image: true, page: async () => {
  // Fichier du site d'origine (SliceOfBread) : pas de marqueur, anciens numéros d'éléments à convertir.
  const anciens = [];
  for (let n = 30; n <= 99; n++) anciens.push(n);
  const calques = [{ type: 'base', color: '#ffffff', height: 1126, width: 826, params: 'color' }, { type: 'block', iNum: 0, x: 0, y: 0, width: 826, height: 1126, params: 'allimages allpreset' }];
  anciens.forEach(function (n, k) { calques.push({ type: 'block', name: 'ancien ' + n, iNum: n, x: 20 + (k % 12) * 65, y: 250 + Math.floor(k / 12) * 65, width: 60, height: 60, params: 'allimages' }); });
  calques.push({ type: 'text', data: 'ANCIENNE CARTE', x: 413, y: 214, width: 600, height: 46, color: '#000000', font: 'Prototype', style: 'normal', weight: 'normal', lineSpace: 4, justify: 'center', params: 'allimages color alltext allpreset' });
  resetProject(false); loadFrom(calques, false); hideStart();
  await T.pause(200);
  return { conversion: T.calques().filter(function (c) { return c.calque.type === 'block'; }).map(function (c) { return [c.nom, c.calque.element]; }), etat: await T.etat() };
} });

if (process.env.TESTS_CREER_PROJETS) {
  S.push({ nom: 'creer', noeud: async page => {
    await preparer(page);
    const faits = [];
    for (const n of NOMS) {
      if (fs.existsSync(fichierDe(n))) { faits.push(n + ' : existe déjà, non touché'); continue; }
      await CONSTRUIRE[n](page); await page.waitForTimeout(300);
      await sauvegarder(page, fichierDe(n)); faits.push(n + ' : créé');
    }
    return faits;
  } });
}
module.exports = S;
