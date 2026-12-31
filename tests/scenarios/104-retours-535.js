// Points 535 à 543 (26 décembre 2026) : pouces séparés (titre, ambiance, image), styles tirés au sort et nommés, plusieurs styles d'un coup, place et
// lumière selon l'image, icônes rondes, cases « Jeu de base » et « Ère des Corporations ». AUCUN appel réel.
'use strict';
const { ic, sy, fiche, titre, texte, serie, poserIA, pretes, FICHES } = require('./80-optimiser.js').outils;
const { photo } = require('./96-retours-340.js').outils, { grande } = require('./98-retours-386.js').outils;
// Les demandes envoyées à ChatGPT pour écrire des propositions.
function ecouter(page) { const l = []; page.on('request', r => { if (/chat\/completions/.test(r.url()) && r.method() === 'POST') { const c = JSON.parse(r.postData()); if (c.response_format.json_schema.name === 'associations') l.push([].concat(c.messages[c.messages.length - 1].content).map(x => x.text || '').join('\n')); } }); return l; }
const carte = page => page.evaluate(async f => { TMImport.creer(f); await TMCartes.enregistrer(true); await T.pause(500); }, FICHES.mimetiques);
const PROD = (i, o) => ic(i, Object.assign({ production: true }, o || {}));
const PLACE = fiche({ cost: 14, title: titre('Four solaire'), tags: ['building'], description: texte('Diminuez votre production d’énergie de 1 et augmentez votre production de M€ de 3. Augmentez l’oxygène de 1.'), flavor: texte('Le vent se mérite, même sur Mars'),
  body: [{ zone: 'body', items: [sy('-'), PROD('resources/power'), PROD('misc/megacredit', { value: '3' }), ic('globalparameters/oxygen')] }] });

module.exports = [
  // 535, 536 et 538 : trois pouces sous la proposition, le style est nommé ; la demande suivante reçoit les pouces et trois styles.
  { nom: 'pouces-et-styles-des-propositions', noeud: async page => {
    await page.setViewportSize({ width: 1886, height: 960 }); await poserIA(page, { codes: ['S1', 'S4', 'S7', 'S10'] }); const lots = ecouter(page), out = {}; await serie(page); await carte(page);
    await page.click('[data-a="optimiser"]'); await pretes(page, 1);
    const ids = await page.evaluate(() => TMAssist.img.STYLES.map(s => [s[0], s[1], s[5]])), dans = t => ids.filter(s => t.includes(' = ' + s[1]));
    const p1 = dans(lots[0]); out.premiereDemande = { styles: p1.length, lots: (lots[0].match(/^Lot \d/gm) || []).length, famillesDifferentes: new Set(p1.map(s => s[2])).size, nomsCaches: !p1.some(s => lots[0].includes('= ' + s[0])), pouces: /POUCES/.test(lots[0]) };
    const lire = () => page.evaluate(() => { const s = TMOptim.etat(), a = s.associations[s.pos]; return { lignes: [['t', 'Titre'], ['f', 'Texte d’ambiance'], ['i', 'Image']].map(k => [document.querySelector('#pouces-carte [data-p="' + k[0] + '"]'), k[1]]).filter(x => x[0]).map(([e, nom]) => nom + ' : ' + [...e.querySelectorAll('.tm-pouce')].map(b => b.classList.contains('on') ? 'mis' : '-').join(' ')), styleDit: (document.querySelector('.opt-avis') || {}).textContent === 'Style graphique : ' + a.image.style.nom, duCatalogue: TMAssist.img.STYLES.some(x => x[0] === a.image.style.nom), surLaCarte: TMErgo.artLayer()._artStyle === a.image.style.nom, zoneDroite: document.querySelector('.zr-style').classList.contains('cache') }; });
    out.avant = await lire(); const titreAvant = await page.evaluate(() => TMErgo.cardTexts().title);
    const p = (n, c) => page.click('#pouces-carte [data-p="' + 'tfi'[n] + '"] .tm-pouce.' + c);
    await p(0, 'vert'); await p(1, 'rouge'); await p(2, 'rouge'); await page.waitForTimeout(150); out.poses = (await lire()).lignes; await photo(page, 'pouces');
    await p(1, 'rouge'); out.retire = (await lire()).lignes[1]; await p(1, 'vert'); await p(1, 'rouge'); out.change = (await lire()).lignes[1];
    out.carteIntacte = titreAvant === await page.evaluate(() => TMErgo.cardTexts().title);
    const refuse = await page.evaluate(() => { const s = TMOptim.etat(); return [s.associations[s.pos].titre, s.associations[s.pos].ambiance, s.associations[s.pos].image.style.nom]; });
    await page.waitForTimeout(500); const n = lots.length; await page.evaluate(() => { const s = TMOptim.etat(); s.associations.length = s.pos + 1; }); await page.click('[data-o="autre"]'); await page.waitForFunction(k => TMOptim.etat().associations.length > k, 1, { timeout: 15000 });
    const d = lots[n]; out.deuxieme = { titreAime: d.includes('- Titres AIMÉS (pouce vert) : « ' + refuse[0]), ambianceRefusee: d.includes('- Textes d’ambiance REFUSÉS (pouce rouge) : « ' + refuse[1]), imageRefusee: d.includes('- Images REFUSÉES (pouce rouge)'), styles: dans(d).length, styleRefuseAbsent: !dans(d).some(s => s[0] === refuse[2]), dejaVus: dans(d).some(s => p1.some(x => x[0] === s[0])) };
    // Une autre carte ne reçoit pas ces pouces.
    out.autreCarte = await page.evaluate(() => [TMPouces.liste().length, TMPouces.liste('autre').length, TMPouces.consigne(['t', 'f', 'i'], 'autre')]); return out;
  } },
  // 536 : cent tirages ; tous les styles finissent par sortir, une image aimée garde sa famille.
  { nom: 'tirage-des-styles', noeud: async page => page.evaluate(() => {
    const S = TMAssist.img.STYLES, sortis = {}, out = {}; let doublon = 0;
    for (let i = 0; i < 100; i++) { const t = TMPouces.tirage(4, 'x'), l = [].concat(...t.lots).map(s => s[2]); if (new Set(l).size !== 12) doublon++; l.forEach(x => { sortis[x] = 1; }); t.lire('S' + (1 + i % 12), ''); }
    out.doublons = doublon; out.sortis = Object.keys(sortis).length === S.filter(TMPouces.auHasard).length; const s = S[5]; TMPouces.poser(TMPouces.image('un phare', s[0]), 1, 'y');
    out.aime = TMPouces.tirage(4, 'y').lots[0].every(x => x[5] === s[5]); TMPouces.poser(TMPouces.image('un phare', s[0]), -1, 'y'); out.refuse = [...Array(60)].every(() => ![].concat(...TMPouces.tirage(4, 'y').lots).includes(s));
    out.libre = TMPouces.tirage(1, 'z').lire('Papier découpé', 'cut paper'); return out;
  }) },
  // 537 et 538 : deux styles choisis = deux images ; style inconnu nommé par Claude.
  { nom: 'plusieurs-styles-et-nom-du-style', noeud: async page => {
    await page.setViewportSize({ width: 2400, height: 960 }); await poserIA(page, { nomStyle: 'peinture à l’huile' }); const out = {}; let retouches = 0;
    const pngs = await page.evaluate(() => ['#7f3535', '#357f45'].map(t => { const c = document.createElement('canvas'); c.width = 384; c.height = 256; const x = c.getContext('2d'); x.fillStyle = t; x.fillRect(0, 0, 384, 256); return c.toDataURL('image/png').split(',')[1]; }));
    await page.route(/images\/edits/, r => { const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }; return r.request().method() === 'OPTIONS' ? r.fulfill({ status: 200, headers: h }) : r.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify({ data: [{ b64_json: pngs[retouches++ % 2] }] }) }); });
    await serie(page); await carte(page);
    await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 600; c.height = 400; c.getContext('2d').fillRect(0, 0, 600, 400); TMErgo.useArtCanvas(c, 'x'); await T.pause(300); T.deselectionner(); await T.pause(300); delete TMErgo.artLayer()._artStyle; });
    await page.click('[data-zr="modif"]'); await page.waitForFunction(() => /huile/.test(document.getElementById('zr-modif-sty').textContent), null, { timeout: 8000 }); out.nomme = await page.textContent('#zr-modif-sty'); out.garde = await page.evaluate(() => TMErgo.artLayer()._artStyle);
    const bouton = () => page.evaluate(() => document.querySelector('[data-zr="modif-go"]').textContent.replace(/\s*[≈(].*/, ''));
    out.bouton = [await bouton()]; const vg = page.locator('.zr-vg'); for (const i of [0, 3]) await vg.nth(i).click(); out.bouton.push(await bouton());
    for (const i of [5, 7, 9]) await vg.nth(i).click(); out.maximum = await page.evaluate(() => document.querySelectorAll('.zr-vg.on').length); for (const i of [5, 7]) await vg.nth(i).click();
    const noms = await page.evaluate(() => [...document.querySelectorAll('.zr-vg.on')].map(b => TMAssist.img.styleName(b.getAttribute('data-v'))));
    await page.click('[data-zr="modif-go"]'); await page.waitForFunction(() => document.querySelectorAll('.zr-essai').length === 3, null, { timeout: 9000 }); await page.waitForTimeout(600); await photo(page, 'styles');
    const lire = () => page.evaluate(() => ({ essais: [...document.querySelectorAll('.zr-essai')].map(b => b.innerText.trim()), pose: [...document.querySelectorAll('.zr-essai')].findIndex(b => b.classList.contains('on')), style: TMErgo.artLayer()._artStyle, zone: document.querySelector('.zr-style').textContent.trim() }));
    const r = await lire(); out.demandes = retouches; out.images = [r.essais[0], r.essais[1] === noms[0], r.essais[2] === noms[1], r.pose, r.style === noms[0], r.zone === 'Style graphique : ' + noms[0]];
    await page.click('.zr-essai >> nth=2'); await page.waitForTimeout(500); const r2 = await lire(); out.deuxieme = [r2.pose, r2.style === noms[1]];
    await page.click('#zone-rapide [data-zr="fermer"] >> visible=true', { timeout: 4000 }); await page.waitForTimeout(200); await photo(page, 'zone'); await page.click('#pouces-carte [data-p="i"] .tm-pouce.vert'); out.pouce = await page.evaluate(() => TMPouces.liste().map(x => [x.k, x.v, x.s === TMErgo.artLayer()._artStyle]));
    out.dansLeRaw = await page.evaluate(async () => { await TMCartes.enregistrer(true); const x = await TMCartes.lire(TMCartes.courante()); return JSON.parse(x.json).filter(l => l._artStyle).length; }); return out;
  } },
  // 541 et lumière : forme de l'image → hauteur de fenêtre ; image sombre éclaircie, image claire non.
  { nom: 'place-et-lumiere-selon-l-image', image: true, noeud: async page => page.evaluate(async f => {
    const out = {};
    for (const [nom, w, h, teinte] of [['claire', 1024, 1024, '#c9c4b8'], ['paysage', 1536, 1024, '#777'], ['portrait', 1024, 1536, '#777'], ['sombre', 1536, 1024, '#1c1a18']]) {
      TMImport.creer(f); await T.pause(150); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = teinte; g.fillRect(0, 0, w, h); g.fillStyle = '#0a0a0a'; g.fillRect(w * 0.4, h * 0.4, w * 0.2, h * 0.3);
      TMErgo.useArtCanvas(c, 'x'); await T.pause(100); const r = TMErgo.optimiserPlace(true); T.deselectionner(); drawProject(); await T.attendreImages(); drawProject(); const l = TMErgo.artLayer(), a = TMErgo.geo.ART[TMErgo.templateName()];
      out[nom] = { modele: r.disposition, fenetre: Math.round(a[3] - a[1]), image: [l.width, l.height], lumiere: l._lum || null };
    }
    return out;
  }, PLACE) },
  // 542 : deux cases cochées d'office, une par une ; ancien réglage gardé ; peu de cartes = prévenu.
  { nom: 'jeu-de-base-et-ere-des-corporations', noeud: async page => {
    const out = {}; await grande(page); await page.evaluate(() => TMSerie.choisirFourchette('VCTDP')); const lire = () => page.evaluate(() => { const R = TMSerieConseils; return { cases: [...document.querySelectorAll('#sr-base [data-sr-ext]')].map(e => (e.checked ? '☑ ' : '☐ ') + e.closest('label').innerText.trim()), texte: [...document.querySelectorAll('#sr-base .sr-muted')].find(e => /Prélude toujours/.test(e.innerText)).innerText, n: R.fourchette((localStorage.getItem('tm_serie_extensions') || 'VCTDP').replace('-', '')).n, batiment: (m => m ? [m.min, m.max].map(v => Math.round(v * 10) / 10) : null)((TMSerie.etat().M || []).find(m => m.id === 'b:building')) }; });
    out.office = await lire(); await photo(page, 'cases'); await page.click('[data-sr-ext="b"]'); out.sansBase = await lire(); await page.click('[data-sr-ext="e"]'); out.sansRien = await lire(); await page.click('[data-sr-ext="b"]'); out.sansEre = await lire();
    await page.click('[data-sr-ext="V"]'); out.garde = await page.evaluate(() => localStorage.getItem('tm_serie_extensions')); for (const l of ['b', 'C', 'T', 'D', 'P']) await page.click('[data-sr-ext="' + l + '"]'); out.preludeSeul = await lire(); await page.click('[data-sr-ext="e"]'); out.ereSeule = [await page.evaluate(() => localStorage.getItem('tm_serie_extensions')), (await lire()).n];
    // Réglage d'avant (lettres seules) : les deux cases restent cochées.
    await page.evaluate(() => localStorage.setItem('tm_serie_extensions', 'VP')); await page.reload(); await page.waitForFunction(() => window.TMSerie && window.TMErgo); await grande(page); await page.click('#sr-fourch'); out.ancienReglage = (await lire()).cases; return out;
  } },
  // 543 : 8 % de plus pour les ronds du corps et des boîtes de production ; ni la zone des badges ni le prérequis.
  { nom: 'icones-rondes', image: true, noeud: async page => page.evaluate(async f => {
    TMImport.creer(f); await T.pause(200); T.deselectionner(); drawProject();
    const out = {}; for (const k of ['tags/earth', 'tags/science', 'misc/megacredit', 'resources/plant']) out[k] = T.ids().map(i => aLayers[i]).filter(x => x && x.type === 'block' && x.iNum === T.idx(k)).map(x => [x.width, x.height, x.y > 500 ? 'corps' : x.x < 400 ? 'prérequis' : 'badges']);
    return out;
  }, fiche({ cost: 9, title: titre('Allô la métropole'), tags: ['earth', 'science'], requirement: { mode: 'min', valueText: '2', icons: ['tags/science'], source: '2' }, description: texte('Augmentez votre production de M€ de 1 par badge Terre. Gagnez 2 plantes.'),
    body: [{ zone: 'body', items: [PROD('misc/megacredit', { value: '1' }), Object.assign(sy('/'), { production: true }), PROD('tags/earth')] }, { zone: 'body', items: [ic('resources/plant'), ic('resources/plant'), ic('tags/earth')] }] })) }
];
