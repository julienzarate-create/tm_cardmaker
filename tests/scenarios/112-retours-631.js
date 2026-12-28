// Points 631 à 643 (28 décembre 2026) : statistiques de la série en icônes, écarts en cartes et en badges, badge « aucun badge », carte officielle
// affichée sur place. AUCUN appel réel.
'use strict';
const { preparerSerie, analyser, photo } = require('./96-retours-340.js').outils;
const AIDES = require('./20-editeur.js').AIDES, aides = page => page.evaluate(a => { (0, eval)('(' + a + ')')(); }, AIDES);

module.exports = [
  // 631 à 642 : icônes d'office, choix gardé, images toutes trouvées, sous-statistiques en retrait, plus aucun « pts ».
  { nom: 'statistiques-en-icones', noeud: async page => {
    const out = {}; await preparerSerie(page); await page.evaluate(() => TMSerie.setExpert(true)); await analyser(page); await page.waitForTimeout(500);
    const lire = () => page.evaluate(() => {
      const g = document.querySelector('.sr-grille.quatre'), l = [...g.querySelectorAll('.sr-j')], ico = x => x.querySelector('.sr-j-nom .sr-ico');
      return { bouton: document.getElementById('sr-icones').innerText, lignes: l.length, icones: l.filter(ico).length, vides: l.filter(x => ico(x) && !ico(x).innerHTML).length,
        cassees: [...g.querySelectorAll('img')].filter(i => !i.naturalWidth).map(i => i.getAttribute('src')), pts: / pts/.test(g.innerText), debord: l.filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.innerText.split('\n')[0]) };
    });
    out.icones = await lire(); await photo(page, 'icones-haut');
    out.noms = await page.evaluate(() => [...document.querySelectorAll('.sr-grille.quatre .sr-j')].map(x => (x.classList.contains('sr-j-sous') ? '└ ' : '') + x.querySelector('.sr-j-lib').innerText));
    out.ecarts = await page.evaluate(() => [...document.querySelectorAll('.sr-grille.quatre .sr-j-txt:not(.ok)')].map(x => x.innerText.replace(/\s*\n\s*/g, ' | ')));
    if (process.env.PHOTO) { await page.setViewportSize({ width: 1600, height: 5400 }); await page.waitForTimeout(300); await (await page.$('.sr-grille.quatre')).screenshot({ path: process.env.PHOTO + 'grille-icones.png' }); }
    await page.click('#sr-icones'); await page.waitForTimeout(200); out.texte = await lire();
    if (process.env.PHOTO) await (await page.$('.sr-grille.quatre')).screenshot({ path: process.env.PHOTO + 'grille-texte.png' });
    await analyser(page); out.garde = (await lire()).bouton; return out;
  } },
  // 638 : rangé avec les badges spéciaux ; jamais compté comme un badge de la carte ; phrases.
  { nom: 'aucun-badge', image: true, noeud: async page => aides(page).then(() => page.evaluate(async () => {
    const out = {}; await T.demarrer('green_normal'); T.clic('tags/building'); T.clic('tags/no_tag'); const f = Catalogue.fiche('tags/no_tag');
    out.badges = [TMErgo.balanceInput().r.tags, TMErgo.cardTexts().tags]; out.fiche = [f.fr, f.folder];
    await T.demarrer('blue_normal', { colon: true }); const p = Object.values(aLayers).find(l => l.type === 'block' && blockList[l.iNum].src === 'colon'), y = Math.round(p.y + p.height / 2);
    T.deposer('tags/no_tag', p.x - 70, y); T.deposer('resources/steel', p.x + p.width + 70, y); TMErgo.refreshTexts(); out.effet = T.textes().effects;
    await T.demarrer('green_normal'); T.clic('requisites/min_medium'); T.deposer('tags/no_tag', 250, 120); TMErgo.refreshTexts(); out.prerequis = T.textes().description;
    await T.attendreImages(); T.deselectionner(); drawProject(); return out;
  })) },
  // 643 : la carte s'ouvre sur place ; message clair quand elle n'existe pas sur ensonc.com ; Échap ferme.
  { nom: 'carte-officielle-sur-place', noeud: async page => {
    await page.route('https://ensonc.com/**', r => r.fulfill({ contentType: 'text/html', body: '<body>carte</body>' }));
    const out = {}; await page.evaluate(async () => { await T.demarrer('green_normal'); hideStart(); const d = document.createElement('div'); d.id = 'essai-lien'; document.body.appendChild(d); });
    const ouvrir = n => page.evaluate(x => { const d = document.getElementById('essai-lien'); d.innerHTML = TMProches.lien(TM_OFFICIAL_CARDS.find(y => y.n === x)); d.querySelector('a').click(); }, n);
    const lire = () => page.evaluate(() => { const v = document.getElementById('off-voir'), f = v && v.querySelector('iframe'); return v && { texte: v.innerText.replace(/\s*\n\s*/g, ' | '), cadre: f && f.src, visible: !!f && f.classList.contains('la') }; });
    for (const n of ['AI Central', 'Aphrodite', 'Allied Bank', 'Heather', 'Septem Tribus']) { await ouvrir(n); await page.waitForTimeout(400); out[n] = await lire(); }
    await page.keyboard.press('Escape'); out.echap = await lire(); out.onglets = page.context().pages().length;
    out.sources = await page.evaluate(() => [...new Set(TM_OFFICIAL_CARDS.map(c => new DOMParser().parseFromString(TMProches.lien(c), 'text/html').querySelector('a').host))]); return out;
  } }
];
