// Points 585 à 597 (26 décembre 2026) : croquis dans l'Atelier d'images, carte validée puis modifiée, copier-coller, titre qui ne touche rien,
// textes de la carte, vrai format des images, chronomètres, note de la série. AUCUN appel réel : OpenAI est remplacé par une petite image.
'use strict';
const { serie } = require('./80-optimiser.js').outils;
const { photo } = require('./96-retours-340.js').outils;
const attendre = (page, f, a) => page.waitForFunction(f, a, { timeout: 8000 });

// OpenAI simulé : rend une image du format demandé ; refus400 : le modèle refuse ce format-là. Les demandes sont dans le tableau rendu.
async function openai(page, refus400) {
  const l = []; await page.evaluate(() => { localStorage.setItem('tm_openai_key', 'cle-de-test-openai'); });
  const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 364; c.height = 200; const x = c.getContext('2d'); x.fillStyle = '#b5371f'; x.fillRect(0, 0, 364, 200); return c.toDataURL().split(',')[1]; });
  await page.route('https://api.openai.com/**', async r => {
    const t = r.request().postDataBuffer().toString('utf8'), multi = /form-data/.test(t), champ = n => (t.match(new RegExp('name="' + n + '"\\r\\n\\r\\n([\\s\\S]*?)\\r\\n--')) || [])[1];
    const d = multi ? { taille: champ('size'), prompt: champ('prompt'), images: (t.match(/filename="/g) || []).length, qualite: champ('quality') } : (j => ({ taille: j.size, prompt: j.prompt, images: 0, qualite: j.quality }))(JSON.parse(t));
    l.push(d);
    if (refus400 && !/^(1536x1024|1024x1536|1024x1024)$/.test(d.taille)) return r.fulfill({ status: 400, json: { error: { message: 'Invalid size', param: 'size' } } });
    return r.fulfill({ json: { data: [{ b64_json: png }] } });
  });
  return l;
}
const atelier = page => page.evaluate(async () => { await T.demarrer('green_normal'); hideStart(); T.clic('resources/plant'); TMErgo.applyTitle('Serre'); T.deselectionner(); TMAtelier.open(); });
const fini = (page, n) => attendre(page, n => !TMAtelier.state.busy && TMAtelier.state.hist.length >= n, n);
const enregistrer = page => page.evaluate(async () => { drawProject(); saveToHistory(); autoSaveImmediately(); await TMCartes.enregistrer(true); });
const coches = page => page.evaluate(async () => (await TMCartes.liste()).sort((a, b) => a.num - b.num).map(r => !!r.valide));

module.exports = [
  // 585 : dessiner, nommer, déplacer, annuler, puis demander l'illustration (page blanche, puis sur l'image). Rien n'atteint la carte.
  { nom: 'croquis', noeud: async page => {
    const out = {}, l = await openai(page); await page.setViewportSize({ width: 1600, height: 1000 }); await atelier(page); await page.waitForTimeout(300);
    const avant = await page.evaluate(() => T.ids().length);
    await page.click('#atl-croquis'); await page.waitForTimeout(200);
    const surface = () => page.evaluate(() => { const r = document.getElementById('crq-cv').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
    const s = await surface(), P = (x, y) => [s[0] + x * s[2], s[1] + y * s[3]];
    out.memeFormat = await page.evaluate(([w, h]) => Math.abs(w / h / TMAssist.img.artRatio() - 1) < 0.005, [s[2], s[3]]);
    const tracer = async (a, b, c, d) => { await page.mouse.move(...P(a, b)); await page.mouse.down(); await page.mouse.move(...P((a + c) / 2, (b + d) / 2)); await page.mouse.move(...P(c, d)); await page.mouse.up(); };
    const etat = () => page.evaluate(() => TMCroquis.etat().formes.map(f => [f.t, f.txt || '', f.pts ? f.pts.length > 5 : [f.x, f.y, f.w || 0, f.h || 0].map(v => Math.round(v * 100))]));
    await page.keyboard.press('r'); await tracer(.1, .55, .45, .85); await page.keyboard.type('voiture rouge'); await page.keyboard.press('Enter');
    await page.keyboard.press('o'); await tracer(.6, .3, .75, .8); await page.keyboard.press('Escape');
    await page.keyboard.press('t'); await page.mouse.click(...P(.67, .5)); await page.keyboard.type('personnage vu de dos'); await page.keyboard.press('Enter');
    await page.keyboard.press('l'); await page.keyboard.down('Shift'); await tracer(0, .45, .9, .47); await page.keyboard.up('Shift');
    await page.keyboard.press('p'); await page.mouse.move(...P(.1, .3)); await page.mouse.down(); for (let i = 0; i < 30; i++) await page.mouse.move(...P(.1 + i * .012, .3 - .1 * Math.sin(i / 5))); await page.mouse.up();
    await page.keyboard.press('r'); await page.keyboard.down('Shift'); await tracer(.85, .6, .93, .7); await page.keyboard.up('Shift'); await page.keyboard.type('plante'); await page.keyboard.press('Enter');
    out.dessine = await etat(); await page.keyboard.press('v'); await tracer(.88, .65, .83, .25); out.deplacee = (await etat())[4];
    await page.keyboard.press('Delete'); out.enlevee = (await etat()).length; await page.keyboard.press('Control+z'); out.annule = (await etat()).length;
    await page.fill('#crq-msg', 'désert martien au coucher du soleil'); await page.waitForTimeout(150); await photo(page, 'croquis');
    await page.click('#crq-go'); await fini(page, 1); out.demande = { ...l[0], prompt: l[0].prompt.replace(/ Art style:[\s\S]*/, '') };
    out.sansReglesDeCadrage = !/Safe margins|Framing:/.test(l[0].prompt); out.brouillon = await page.evaluate(() => [TMAtelier.state.cur.q, TMAtelier.state.cur.fr]);
    out.bouton = await page.textContent('#atl-croquis'); await page.click('#atl-croquis'); await page.click('[data-fond="image"]'); await page.waitForTimeout(200); await page.click('#crq-go'); await fini(page, 2);
    out.surImage = { images: l[1].images, taille: l[1].taille, debut: l[1].prompt.slice(0, 160) };
    // Échap ferme le croquis, pas l'Atelier ; le croquis est gardé ; la carte n'a pas bougé.
    await page.click('#atl-croquis'); await page.keyboard.press('Escape'); await page.waitForTimeout(100);
    out.echap = await page.evaluate(() => [!!document.getElementById('croquis'), document.getElementById('atl-overlay').classList.contains('hidden'), TMAtelier.state.croquis.formes.length]);
    out.carteIntacte = await page.evaluate(() => T.ids().length) === avant; return out;
  } },
  // 591 : chaque modèle, et une hauteur réglée à la main, demandent leur propre format ; un modèle d'image qui le refuse : format classique.
  { nom: 'vrai-format-des-images', noeud: async page => {
    const out = {}, l = await openai(page, true); await atelier(page);
    out.modeles = await page.evaluate(() => ['green_normal', 'blue_normal', 'red_normal', 'corporation_normal', 'prelude_normal'].map(t => { const [w, h] = TMAssist.img.artSize(t).split('x').map(Number), r = Math.min(3, TMAssist.img.artRatio(t)); return [t, w + 'x' + h, Math.abs(w / h / r - 1) < 0.01, w % 16 + h % 16, w * h <= 1536 * 1024 * 1.02]; }));
    out.hauteurReglee = await page.evaluate(() => { const a = TMAssist.img.artRatio(); TMErgo.setImgH('b', 60); const b = TMAssist.img.artRatio(), t = TMAssist.img.artSize().split('x'); TMErgo.setImgH('b', 0); return [a !== b, Math.abs(t[0] / t[1] / b - 1) < 0.01]; });
    await page.fill('#atl-own', 'une serre'); await page.click('#atl-go'); await fini(page, 1); out.refusee = l.map(d => d.taille); out.consigne = /this image is placed enlarged behind the illustration window/.test(l[0].prompt); return out;
  } },
  // 586, 589, 590 : validée = ni pouces ni avis, le bouton reste enfoncé ; le moindre changement la dévalide ; un reclic aussi.
  { nom: 'validee-puis-modifiee', noeud: async page => {
    const out = {}; await serie(page); await page.setViewportSize({ width: 1900, height: 1000 });
    await page.evaluate(async () => { localStorage.setItem('tm_coche_suivante', '0'); for (let n = 1; n <= 2; n++) { await T.demarrer('green_normal'); hideStart(); T.clic('resources/plant'); TMErgo.applyTitle('Carte ' + n); TMNum.depuisSauvegarde({ serie: 'B', num: n }); T.deselectionner(); drawProject(); saveToHistory(); await TMCartes.enregistrer(true); await TMCartes.marquer({ valide: true }); } });
    out.validees = await coches(page);
    await enregistrer(page); out.reenregistree = await coches(page);
    await page.evaluate(() => { const l = T.ids().map(i => aLayers[i]).find(x => x.type === 'block' && blockList[x.iNum].src === 'plant'); l.x += 3; l._man = true; }); await enregistrer(page); out.bougeeDe3px = await coches(page);
    await page.evaluate(() => TMSeries.basculerValide()); await page.waitForTimeout(300); out.revalidee = await coches(page);
    await page.evaluate(() => TMSeries.basculerValide()); await page.waitForTimeout(300); out.reclic = await coches(page);
    await page.evaluate(() => TMSeries.basculerValide()); await page.waitForTimeout(300); out.deuxValidees = await coches(page);
    // Une icône d'extension posée sur « toute la série » dévalide chaque carte changée, même celles qui ne sont pas à l'écran.
    await page.evaluate(async () => { TMErgo.extPoser('16_colony'); drawProject(); saveToHistory(); await TMSeries.majBande(); document.getElementById('ext-serie-appliquer').click(); });
    await page.click('text=Appliquer à toute la série'); await page.waitForFunction(() => TMCartes.liste().then(l => l.filter(r => /16_colony/.test(r.json)).length === 2), null, { timeout: 15000 }); await page.waitForTimeout(600); out.touteLaSerie = await coches(page); return out;
  } },
  // 588 : copie décalée et indépendante, plusieurs éléments à la fois, collages successifs qui ne se recouvrent pas.
  { nom: 'copier-coller', noeud: async page => {
    const out = {}; await page.evaluate(async () => { await T.demarrer('green_normal'); hideStart(); T.clic('resources/plant'); T.clic('resources/steel'); T.deselectionner(); document.activeElement.blur(); });
    const lire = () => page.evaluate(() => T.ids().map(i => aLayers[i]).filter(l => l.type === 'block' && /^(plant|steel)$/.test(blockList[l.iNum].src)).map(l => [blockList[l.iNum].src, Math.round(l.x), Math.round(l.y)]));
    const a = await lire(); await page.evaluate(() => { const id = T.ids().find(i => aLayers[i].type === 'block' && blockList[aLayers[i].iNum].src === 'plant'); T.selectionner(id); });
    await page.keyboard.press('Control+c'); await page.keyboard.press('Control+v'); await page.waitForTimeout(300); await page.keyboard.press('Control+v'); await page.waitForTimeout(300);
    const b = await lire(), src = a.find(x => /plant/.test(x[0])), pl = b.filter(x => /plant/.test(x[0]));
    out.nombre = [a.length, b.length]; out.decalages = pl.map(x => [x[1] - src[1], x[2] - src[2]]); return out;
  } },
  // 593 et 595 : un texte sélectionné = lui seul ; jamais de texte d'exemple sur une carte sans icône. 594 et prérequis flottant.
  { nom: 'ecrire-les-textes', noeud: async page => page.evaluate(async () => {
    const out = {}, textes = () => T.ids().map(i => aLayers[i]).filter(l => l.type === 'text').map(l => l.data);
    await T.demarrer('green_normal'); hideStart(); TMErgo.writeAllTexts(); out.sansIcone = textes().filter(t => /Description de la carte|adapte tout seul/.test(t));
    T.clic('resources/plant'); T.deselectionner(); TMErgo.writeAllTexts(); out.avecIcone = TMErgo.cardTexts().description;
    return out;
  }) },
  // 587 : temps restant = moyenne des trois dernières cartes, par genre.
  { nom: 'chronometre', noeud: async page => page.evaluate(() => {
    const e = document.createElement('div'); let t = 0; const vrai = performance.now; performance.now = () => t;
    try {
      const c = TMChrono.creer(() => e), out = []; c.carte('', ['', '', '', '']); out.push(e.textContent);
      for (const [d, n] of [[60, 3], [10, 2], [10, 1], [10, 0]]) { t += d * 1000; c.carte('', Array(n).fill('')); out.push(e.textContent); }
      t += 4000; c.pause(); out.push(e.textContent); c.fin(); out.push(e.textContent); return out;
    } finally { performance.now = vrai; }
  }) },
];
