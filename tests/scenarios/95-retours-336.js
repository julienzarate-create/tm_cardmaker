// Points 336 et 339 (24 décembre 2026) : liste « À regarder » qui reste, cartes officielles choisies pour « Pourquoi ? ».
// (338 : 94-retours-325.js, quatre-propositions-puis-carte-suivante.) AUCUN appel réel : IA simulées.
'use strict';
const { poserIA, serie, pretes } = require('./80-optimiser.js').outils;
const { DISQUE } = require('./89-retours-296.js').outils;
const { exporter } = require('./91-retours-307.js').outils;
const { choisir } = require('./93-retours-318.js').outils;

const vue = page => page.evaluate(() => {
  const p = document.getElementById('export-serie');
  return { liste: p && p.innerText.split('\n').map(x => x.trim()).filter(Boolean), bande: [...document.querySelectorAll('#lot-bande .lb-v')].map(v => (v.querySelector('.lb-alerte') || {}).title || '-'), titre: TMErgo.cardTexts().title };
});

module.exports = [
  // 336 : trois cartes, deux signalées. La liste reste quand on ouvre l'une puis l'autre, après F5, et pendant un export d'autres cartes ;
  // une carte validée est cochée dans la liste et perd son « ! » ; « Fermer » efface tout.
  { nom: 'liste-a-regarder-qui-reste', noeud: async page => {
    const out = {}; await serie(page); await page.evaluate(DISQUE);
    await page.evaluate(async () => {
      for (let n = 1; n <= 3; n++) { await T.demarrer('green_normal'); T.clic('requisites/min_medium'); T.deposer('resources/plant', 250, 120); await T.pause(80); TMErgo.applyTitle('Carte ' + n); TMNum.depuisSauvegarde({ serie: 'B', num: n }); T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately(); await TMCartes.enregistrer(true); await TMCartes.marquer({ valide: true }); }
      for (const n of [1, 2]) { const r = (await TMCartes.liste()).find(x => x.num === n), l = JSON.parse(r.json); l.splice(l.findIndex(c => /min_medium/.test(c.cle || '')), 1); r.json = JSON.stringify(l); await TMCartes.ecrireCarte(r); }
    });
    await exporter(page); await page.waitForTimeout(500); out.depart = await vue(page);
    if (process.env.PHOTO) await page.screenshot({ path: process.env.PHOTO });
    const ligne = async i => { await page.evaluate(k => document.querySelectorAll('#export-serie .es-ouvrir')[k].click(), i); await page.waitForTimeout(1200); };
    await ligne(0); out.premiere = await vue(page); await ligne(1); out.deuxieme = (await vue(page)).titre;
    const [fichier] = await Promise.all([page.waitForEvent('download'), page.click('[data-es="liste"]')]); out.fichier = [fichier.suggestedFilename(), require('fs').readFileSync(await fichier.path(), 'utf8')];
    await page.evaluate(() => TMSeries.basculerValide()); await page.waitForTimeout(600); out.deuxiemeValidee = await vue(page);
    await page.click('[data-es="plier"]'); out.reduite = (await vue(page)).liste; await page.evaluate(() => TMCartes.enregistrer(true));
    await page.reload(); await page.waitForSelector('#export-serie'); await page.waitForTimeout(1500); out.apresF5 = await vue(page);
    await page.click('.es-deplier'); out.depliee = (await vue(page)).liste;
    // Un autre enregistrement (la carte 3 seule) ne fait pas oublier la carte 1.
    await page.evaluate(async () => { const c = (await TMCartes.liste()).find(x => x.num === 3); await TMExportSerie.enZip([c.id], 'UNE', false); }); out.autreExport = await vue(page);
    await page.click('[data-es="fermer"]'); await page.waitForTimeout(500); out.fermee = await vue(page); out.memoire = await page.evaluate(() => localStorage.getItem('tm_bilan_serie')); return out;
  } },
  // 336, d'où viennent les messages : une série ajoutée et optimisée, enregistrée pendant que la suite se prépare encore : rien à signaler.
  { nom: 'serie-optimisee-enregistree', noeud: async page => {
    const { attente } = await poserIA(page), out = {}; attente.image = 400; await serie(page); await page.evaluate(DISQUE);
    await choisir(page, ['a.jpg', 'b.jpg', 'c.jpg']); await page.waitForSelector('.tm-dialogue'); await page.click('.tm-dialogue .btn-o, .tm-dialogue .tm-paye, .tm-dialogue .btn-p'); await pretes(page, 2);
    out.pendant = (await exporter(page)).bilan; await pretes(page, 4); await page.click('[data-o="suiv"]'); await page.waitForTimeout(1500); out.apres = (await exporter(page)).bilan; return out;
  } },
  // 336, vraie perte trouvée : proposition 1, puis 2, ménage des images inutiles (8 s après l'ouverture du site, ou carte supprimée), Annuler
  // (Ctrl+Z) : l'illustration revenue sur la carte avait été effacée de « Mes cartes ». Même chose si un autre onglet fait le ménage : l'image est réécrite.
  { nom: 'illustration-gardee-apres-menage', noeud: async page => {
    const out = {}; await poserIA(page); await serie(page); await choisir(page, ['a.jpg']); await pretes(page, 2);
    const aller = async sens => { await page.click('[data-o="' + sens + '"]'); await page.waitForTimeout(900); await page.evaluate(() => TMCartes.enregistrer(true)); };
    const manquantes = () => page.evaluate(async () => {
      const d = await new Promise(o => { const q = indexedDB.open('tm_mes_cartes'); q.onsuccess = () => o(q.result); }), cles = await new Promise(o => { const q = d.transaction('images').objectStore('images').getAllKeys(); q.onsuccess = () => o(q.result); }); d.close();
      return Object.values((await TMCartes.liste())[0].images).filter(k => !cles.includes(k)).length;
    });
    await page.waitForTimeout(900); await aller('suiv'); await page.evaluate(() => TMCartes.nettoyerImages()); await page.evaluate(async () => { document.getElementById('undo-btn') ? document.getElementById('undo-btn').click() : undo(); await T.pause(500); await TMCartes.enregistrer(true); }); out.apresMenageEtAnnuler = await manquantes();
    // Ménage pendant qu'une image vient d'être écrite et que la fiche de la carte ne la cite pas encore.
    await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 90; c.height = 60; c.getContext('2d').fillRect(0, 0, 90, 60); TMImport.placeArt(c, TMErgo.templateName(), 'x', 'entiere'); drawProject(); saveToHistory(); autoSaveImmediately(); const e = TMCartes.enregistrer(true); for (let i = 0; i < 25; i++) { await TMCartes.nettoyerImages(); } await e; }); out.menagePendantUneEcriture = await manquantes();
    await page.evaluate(async () => { const d = await new Promise(o => { const q = indexedDB.open('tm_mes_cartes'); q.onsuccess = () => o(q.result); }); await new Promise(o => { const t = d.transaction('images', 'readwrite'); t.objectStore('images').clear(); t.oncomplete = o; }); d.close(); });
    out.effaceesAilleurs = await manquantes(); await page.evaluate(() => TMCartes.enregistrer(true)); out.reecrites = await manquantes();
    await page.reload(); await page.waitForFunction(() => window.TMErgo && TMErgo.artLayer()); out.apresF5 = await page.evaluate(() => !!userImageList[TMErgo.artLayer().iNum]); return out;
  } },
  // 339 : choix du site pour plusieurs cartes types : trois cartes différentes, prérequis semblable, prix de la carte, prix proposé.
  { nom: 'choix-des-trois-cartes', page: async () => {
    const out = {}, cas = {
      'oxygène 4 %, 2 plantes, 1 prod de plante': async () => { T.clic('resources/plant'); T.clic('resources/plant'); T.clic('requisites/min_medium'); T.deposer('globalparameters/oxygen', 250, 120); await T.pause(60); const b = T.deposerBoite('production', 300, 900), o = aLayers[b]; T.deposer('resources/plant', Math.round(o.x + o.width / 2), Math.round(o.y + o.height / 2)); },
      'maximum d’océans, océan': async () => { T.clic('tiles/ocean'); T.clic('requisites/max_big'); T.deposer('tiles/ocean', 250, 120); await T.pause(60); },
      'badge Science exigé, piocher': async () => { T.clic('tags/science'); T.clic('resources/card'); T.clic('resources/card'); T.clic('requisites/min_medium'); T.deposer('tags/science', 250, 120); await T.pause(60); },
      'sans prérequis, titane': async () => { T.clic('tags/space'); await T.pause(60); T.clic('resources/titanium'); T.clic('resources/titanium'); }
    };
    for (const nom of Object.keys(cas)) for (const cout of nom.startsWith('sans') ? [3, 12, 40] : [12]) {
      await T.demarrer('green_normal'); await cas[nom](); await T.pause(80); TMErgo.applyCost(cout); await T.pause(80);
      const ch = TMProches.trois(), lire = c => (c.f || c.n) + ' ' + c.c + ' M€' + (c.q ? ' [' + c.q + ']' : ''), propose = p => TMProches.completer({ resume: p == null ? [] : [{ quoi: 'cout', valeur: String(p) }] }, ch).proches.map(x => x.role + ' : ' + lire(TM_OFFICIAL_CARDS.find(c => c.n === x.carte)));
      out[nom + ', ' + cout + ' M€'] = ch && { liste: ch.cartes.map(lire), differentes: new Set(ch.cartes).size === ch.cartes.length, moinsCher: propose(Math.max(0, cout - 4)), plusCher: propose(cout + 4), prixGarde: propose(null), requis: TMErgo.balanceInput().r.requirement };
    }
    for (const m of ['prelude', 'corporation']) { try { await T.demarrer(m); await T.pause(100); T.clic('resources/plant'); await T.pause(100); const ch = TMProches.trois(); out[m] = ch && { cout: ch.cout, liste: ch.cartes.map(c => c.f || c.n) }; } catch (e) { out[m] = String(e.message); } }
    return out;
  } }
];
