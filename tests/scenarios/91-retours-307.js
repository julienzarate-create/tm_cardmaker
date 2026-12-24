// Points 307 à 309 (24 décembre 2026) et retours du même jour : carte reprise après Ctrl + F5, export de série sans image manquante,
// chiffre forcé dans le prérequis, animation de l'accueil, « Réglage auto ». AUCUN appel réel.
'use strict';
const path = require('path');
const { serie } = require('./80-optimiser.js').outils;
const { DISQUE } = require('./89-retours-296.js').outils;
const AIDE = path.join(__dirname, '..', 'outils', 'aide-page.js');

// Lance « Enregistrer toutes les cartes de la série » dans les faux dossiers ; rend le bilan et l'empreinte de chaque image.
async function exporter(page) {
  await page.evaluate(() => { const f = document.querySelector('#export-serie [data-es="fermer"]'); if (f) f.click(); return __disque.vider(); });
  await page.evaluate(() => document.getElementById('btn-export-serie').click()); await page.waitForSelector('#es-fenetre', { timeout: 6000 });
  await page.click('[data-choix="images"]'); await page.click('[data-choix="raw"]'); await page.waitForTimeout(100); await page.click('#es-fenetre [data-a="go"]');
  await page.waitForSelector('#export-serie [data-es="fermer"]', { timeout: 90000 });
  return page.evaluate(async () => {
    const r = {}, d = __disque.Images;
    for (const n of (await __disque.liste()).Images) { const h = await crypto.subtle.digest('SHA-1', await (await (await d.getFileHandle(n)).getFile()).arrayBuffer()); r[n] = [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join(''); }
    return { bilan: document.getElementById('export-serie').innerText.split('\n').filter(Boolean), images: r };
  });
}
// Une carte par sorte de fond caché : boîte de production, fond rouge d'une ressource, du M€, d'un badge, d'une tuile, d'une colonie,
// des PV, mini icône et logo blanc d'une tuile spéciale.
const CARTES = async () => {
  const L = [['production'], ['resources/plant', 1], ['misc/megacredit', 1], ['tags/plant', 1], ['tiles/city', 1], ['tiles/colony', 1], ['VPs/1', 1], ['tiles/sp_ocean_farm', 0, { lb: true, mi: 'ville' }]];
  for (let n = 0; n < L.length; n++) {
    const [cle, rouge, sm] = L[n]; await T.demarrer('green_normal', { vp: cle === 'VPs/1' });
    let id; if (cle === 'production') { id = T.deposerBoite('production', 300, 800); T.clic('resources/steel'); } else id = cle === 'VPs/1' ? TMErgo.roles().vp || T.trouver('VPs/blank') : T.deposer(cle, 300, 800);
    if (rouge && aLayers[id]) aLayers[id].obg = true; if (sm) aLayers[id]._sm = Object.assign(aLayers[id]._sm || {}, sm);
    TMErgo.applyTitle('Fond ' + (n + 1)); TMNum.depuisSauvegarde({ serie: 'B', num: n + 1 }); T.deselectionner(); drawProject(); await T.pause(350);
    drawProject(); saveToHistory(); autoSaveImmediately(); await TMCartes.enregistrer(true); await TMCartes.marquer({ valide: true });
  }
};

module.exports = [
  // Un fichier du site qui traîne au rechargement (Ctrl + F5) : la carte n'est reprise qu'ensuite, entière, et la fiche gardée ne perd rien.
  { nom: 'carte-reprise-site-lent', noeud: async page => {
    await page.evaluate(async () => {
      await T.demarrer('green_normal', { vp: true }); T.deposerBoite('production', 300, 800); T.clic('resources/steel'); T.clic('tags/building'); TMErgo.applyTitle('Machine de forage'); T.deselectionner();
      const c = document.createElement('canvas'); c.width = 60; c.height = 40; c.getContext('2d').fillRect(0, 0, 60, 40); TMImport.placeArt(c, TMErgo.templateName(), 'x', 'entiere'); drawProject(); saveToHistory(); autoSaveImmediately(); await TMCartes.enregistrer(true);
    });
    const etat = () => page.evaluate(async () => { const r = await TMCartes.lire(TMCartes.courante()), n = t => JSON.parse(t).slice(1).map(l => /File|embedded/.test(l.type) ? 'image' : l.cle || l.type + (l.type === 'text' ? ' ' + l.data : '')); return { fiche: n(r.json), sauvegarde: n(localStorage.getItem('autosave')), images: Object.keys(r.images).length, titre: r.titre }; });
    const avant = await etat(), out = { calques: avant.fiche.length, images: avant.images };
    for (const f of ['texte-mise-en-page', 'quantites-production']) {
      const re = new RegExp('/js/ergo/' + f); await page.route(re, async r => { await new Promise(o => setTimeout(o, 1500)); await r.continue(); });
      await page.reload(); await page.waitForTimeout(1500); out[f] = JSON.stringify(await etat()) === JSON.stringify(avant) ? 'carte entière' : await etat(); await page.unroute(re);
    }
    // Fichier introuvable, même après le rechargement automatique : rien n'est repris, rien n'est écrit.
    await page.evaluate(() => sessionStorage.setItem('tm_recharge_auto', String(Date.now()))); await page.route(/quantites-production/, r => r.fulfill({ status: 404, body: '' }));
    await page.reload(); await page.waitForSelector('#tm-chargement-rate'); await page.waitForTimeout(1300); out.fichierManquant = JSON.stringify(await etat()) === JSON.stringify(avant) ? 'carte gardée intacte' : await etat();
    return out;
  } },
  // 308 : images du site retardées exprès : fichiers identiques à ceux d'un site rapide, à l'octet près.
  { nom: 'export-serie-images-en-retard', noeud: async page => {
    await serie(page); await page.evaluate(DISQUE); await page.evaluate(CARTES); const out = {}, vite = await exporter(page); out.normal = vite.bilan;
    const re = /(nxn|other_player_background|colony_trade_bg|vp_bg|_logo_blanc|sp_mini_ville)\.png/; let n = 0;
    await page.route(re, async r => { n++; await new Promise(o => setTimeout(o, 1200)); await r.continue(); });
    const lent = await exporter(page); out.enRetard = lent.bilan; out.retardees = n >= 8; out.memesImages = Object.keys(vite.images).filter(k => vite.images[k] === lent.images[k]).length + ' sur ' + Object.keys(vite.images).length;
    await page.unroute(re); await page.route(/nxn\.png/, r => r.fulfill({ status: 404, body: '' })); const sans = await exporter(page); out.fondIntrouvable = sans; return out;
  } },
  // 308 : carte différente de sa vignette (fond marron ou fond rouge absent d'un côté) : redessinée puis signalée, jamais « vérifiée ».
  { nom: 'export-serie-controle-vignette', noeud: async page => {
    await serie(page); await page.evaluate(DISQUE); await page.evaluate(CARTES);
    await page.evaluate(async () => {
      for (const n of [1, 2]) {
        const r = (await TMCartes.liste()).find(x => x.num === n), v = r.vignette; await TMCartes.ouvrirCarte(r.id); await TMCartes.attendrePret();
        for (const k in aLayers) { if (n === 1 && aLayers[k].type === 'production') aLayers[k].type = 'line', aLayers[k].len = 0; if (aLayers[k].obg) aLayers[k].obg = false; }
        const c = document.createElement('canvas'); withCleanCanvas(() => { const s = document.getElementById('cmcanvas'); c.width = 600; c.height = 818; c.getContext('2d').drawImage(s, 0, 0, 600, 818); });
        resetProject(false); r.vignette = c.toDataURL('image/jpeg', 0.82); await TMCartes.ecrireCarte(r);
      }
    });
    return (await exporter(page)).bilan;
  } },
  // Prérequis « max 3 » + une tuile Océan : le bouton « Affichage auto » / « En chiffre » / « En icônes » de l'icône marche aussi dans l'encadré.
  { nom: 'prerequis-chiffre-force', image: true, page: async () => {
    await T.demarrer('green_normal'); T.clic('requisites/max_big'); const n = T.deposer('tiles/ocean', 250, 120), out = {}; await T.pause(100);
    const etat = () => { const c = TMErgo.cardTexts(), b = document.querySelector('.sm-aff'); return { bouton: b && b.textContent, largeur: aLayers[n].width, encadre: aLayers[T.trouver('requisites/max_big')].width, texte: c.description }; };
    out.un = etat(); TMErgo.changeN(n, 1); TMErgo.changeN(n, 1); T.selectionner(n); await T.pause(400); out.auto = etat();
    document.querySelector('.sm-aff').click(); await T.pause(400); out.chiffre = etat(); out.sauve = JSON.parse(JSON.stringify(aLayers[n]._sm)).aff;
    document.querySelector('.sm-aff').click(); await T.pause(400); out.icones = etat(); TMErgo.setSm(n, 'aff', 'chiffre'); T.deselectionner(); return out;
  } }
];
