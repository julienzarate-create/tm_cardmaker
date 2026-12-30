// Points 644 à 647 (28 décembre 2026) : fenêtre de la carte officielle à déplacer, analyse dès la première carte, écarts acceptés dans la note,
// icône d'extension « J ». AUCUN appel réel.
'use strict';
const { preparerSerie, analyser, texte, photo } = require('./96-retours-340.js').outils;

module.exports = [
  // 644 : à côté de la carte, déplacée par le titre, agrandie par le bord (la carte suit), place retrouvée ; le reste du site reste utilisable.
  { nom: 'carte-officielle-deplacable', noeud: async page => {
    await page.setViewportSize({ width: 1800, height: 1000 }); await page.route('https://ensonc.com/**', r => r.fulfill({ contentType: 'text/html', body: '<body style="margin:0;background:#fff">carte</body>' }));
    const out = {}, ouvrir = n => page.evaluate(x => { let d = document.getElementById('essai-lien'); if (!d) { d = document.createElement('div'); d.id = 'essai-lien'; document.body.appendChild(d); } d.innerHTML = TMProches.lien(TM_OFFICIAL_CARDS.find(y => y.n === x)); d.querySelector('a').click(); }, n);
    const place = () => page.evaluate(() => { const r = document.querySelector('#off-voir .modal').getBoundingClientRect(), f = document.querySelector('#off-voir iframe').getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), carte: Math.round(f.width), dedans: f.left >= r.left && f.right <= r.right && f.bottom <= r.bottom }; });
    const tirer = async (x, y, dx, dy) => { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 4 }); await page.mouse.move(x + dx, y + dy, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(100); };
    await page.evaluate(async () => { await T.demarrer('green_normal'); hideStart(); }); await ouvrir('AI Central'); await page.waitForTimeout(500);
    const a = await place(); out.depart = a; await photo(page, 'off-depart');
    await tirer(a.x + 60, a.y + 20, -400, -60); const b = await place(); out.deplacee = [b.x - a.x, b.y - a.y, b.w - a.w];
    // Vers l'intérieur, à travers le cadre de la carte : le geste ne doit pas s'y perdre.
    await tirer(b.x + b.w - 1, b.y + b.h - 2, -150, -180); const c = await place(); out.reduite = [c.w - b.w, c.h - b.h, c.carte, c.dedans];
    await tirer(c.x + c.w - 1, c.y + c.h - 2, 300, 300); const d = await place(); out.agrandie = [d.w - c.w, d.h - c.h, d.carte, d.dedans]; await photo(page, 'off-grande');
    out.sousLaFenetre = await page.evaluate(() => { const e = document.elementFromPoint(5, 500); return !!e && !e.closest('#off-voir'); });
    await ouvrir('Heather'); await page.waitForTimeout(300); out.autreCarte = JSON.stringify(await place()) === JSON.stringify(d);
    await page.keyboard.press('Escape'); out.echap = await page.evaluate(() => !document.getElementById('off-voir'));
    await page.reload(); await page.waitForFunction(() => window.TMFenetresAvis && window.TMErgo && window.TMProches); await ouvrir('AI Central'); await page.waitForTimeout(500); out.retrouvee = JSON.stringify(await place()) === JSON.stringify(d);
    await page.mouse.dblclick(d.x + 60, d.y + 20); await page.waitForTimeout(200); out.origine = JSON.stringify(await place()) === JSON.stringify(a);
    await page.click('#off-voir .fen-x'); out.fermee = await page.evaluate(() => !document.getElementById('off-voir')); return out;
  } },
  // 645 : 1, 2 puis 5 cartes : analyse complète, simple avertissement ; plus rien à partir de 20.
  { nom: 'analyse-des-la-premiere-carte', noeud: async page => {
    const out = {}; await preparerSerie(page);
    for (const n of [1, 2, 5, 19, 20]) {
      await page.evaluate(async k => { const l = (await TMSeries.cartesDeLaSerie('B')).filter(c => !c.attente); await TMSerie.ouvrirDansBande('B', l.slice(0, k).map(c => c.id)); }, n); await page.waitForTimeout(300);
      for (const ex of [false, true]) { await page.evaluate(x => TMSerie.setExpert(x), ex); await page.waitForTimeout(150); }
      out[n] = await page.evaluate(() => ({ avertissement: [...document.querySelectorAll('.sr-band')].map(x => x.innerText), note: /\d/.test(document.querySelector('.sr-note-n').innerText), jauges: document.querySelectorAll('.sr-j').length > 20, solutions: document.querySelectorAll('.sr-solu').length > 0, casse: /NaN|undefined|Infinity/.test(document.getElementById('sr-body').innerText) }));
      if (n === 2) { await page.evaluate(() => (document.getElementById('sr-cocher') || document.querySelector('[data-sr-coche]')).click()); await page.waitForTimeout(300); out.cocher = /NaN|undefined|Infinity/.test(await page.evaluate(() => document.getElementById('sr-body').innerText)); await photo(page, 'deux-cartes'); }
    }
    return out;
  } },
  // 646 : tout refuser, puis tout créer : la note devient bonne, sans créer une carte de plus.
  { nom: 'note-apres-le-tri', noeud: async page => {
    const out = {}; await preparerSerie(page); await analyser(page);
    const lire = () => page.evaluate(() => ({ note: document.querySelector('.sr-note-n').innerText, si: (document.querySelector('.sr-si-note') || {}).innerText, creer: ((document.querySelector('.sr-si') || {}).innerText || '').match(/\d+ cartes? à créer/g), reste: [...document.querySelectorAll('.sr-reste-l')].map(x => x.textContent), ouvert: !!document.querySelector('div.sr-reste') }));
    const cocherTout = async () => { await page.evaluate(() => { const b = document.getElementById('sr-cocher'); if (b && /Tout cocher/.test(b.innerText)) b.click(); }); await page.waitForTimeout(400); };
    out.depart = await lire(); await cocherTout(); out.toutCreer = await lire(); await page.evaluate(() => document.querySelector('.sr-si').scrollIntoView()); await photo(page, 'n1');
    for (let i = 0; i < 60; i++) { const encore = await page.evaluate(() => { const b = document.querySelector('[data-sr-col="retirer"] [data-sr-non]'); if (b) b.click(); return !!b; }); if (!encore) break; }
    await page.waitForTimeout(300); out.toutRefuser = await lire(); out.problemes = await texte(page, '.sr-probl li .sr-lien'); await page.evaluate(() => document.querySelector('.sr-si').scrollIntoView()); await photo(page, 'n2');
    // « Recommencer » puis « Ignorer » une ligne : l'écart est rangé dans les écartées et ne retient plus la note.
    await page.evaluate(() => { localStorage.removeItem('tm_serie_ecartees'); TMSerie.etat().coches = {}; TMSerie.choisirFourchette('VCTDP'); }); await page.check('[data-sr-coche="creer:b:space"]'); await page.waitForTimeout(200); const a = await lire();
    const id = await page.evaluate(() => { const b = document.querySelector('.sr-reste-l'); b.querySelector('[data-sr-accepte]').click(); return b.getAttribute('data-sr-reste'); }); await page.waitForTimeout(300); const b = await lire();
    out.ignorer = { id, avant: a.si, apres: b.si, encoreLa: await page.evaluate(i => !!document.querySelector('[data-sr-reste="' + i + '"]'), id), ecartees: await texte(page, '.sr-ecartees summary') };
    // Sans solution proposée (708 : la première ligne sans bouton « Corriger » ou « Créer ») : même bouton, rangé avec les solutions écartées.
    const seule = await page.evaluate(() => { const l = [...document.querySelectorAll('.sr-reste-l')].find(x => !x.querySelector('[data-sr-aussi]')); l.querySelector('[data-sr-accepte]').click(); return l.getAttribute('data-sr-reste'); }); await page.waitForTimeout(300); out.sansSolution = await page.evaluate(i => [i, !!document.querySelector('[data-sr-reste="' + i + '"]'), document.querySelector('.sr-ecartees').textContent], seule);
    await page.evaluate(() => { document.querySelector('.sr-ecartees').open = true; }); await page.waitForTimeout(100); await page.evaluate(() => document.querySelector('[data-sr-oui]').click()); await page.waitForTimeout(200); out.remise = await page.evaluate(i => !!document.querySelector('[data-sr-reste="' + i + '"]'), id);
    return out;
  } },
  // 647 : rangée avec les icônes d'extension, posée comme les autres.
  { nom: 'extension-j', image: true, noeud: async page => page.evaluate(async () => {
    await T.demarrer('green_normal'); TMErgo.extPoser('24_J'); await T.attendreImages(); const l = Object.values(aLayers).find(x => x.type === 'block' && blockList[x.iNum].src === '24_J'); T.deselectionner(); drawProject();
    return { x: l.x, y: l.y, w: l.width, h: l.height, nom: Catalogue.fiche('icons_extensions/24_J').fr, dansLaBarre: !!document.querySelector('#icons_extensions [data-key="24_J"], #icons_extensions img[src*="24_J"]') || document.getElementById('icons_extensions').innerText.includes('J (série perso)') };
  }) }
];
