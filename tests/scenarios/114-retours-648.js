// Points 648 à 653 (28 décembre 2026) : chiffre à côté du logo NT, carte officielle absente d'ensonc.com, icônes carte verte / bleue / rouge,
// tailles des prérequis dans les statistiques, M€ perdus en prérequis. AUCUN appel réel.
'use strict';
const fs = require('fs'), path = require('path');
const { preparerSerie, analyser, photo } = require('./96-retours-340.js').outils;

module.exports = [
  // 648 : « 3 [NT] » ; une ancienne carte (_sm.chiffre) s'ouvre avec le chiffre à côté ; le bouton de la barre fait le tour des trois affichages.
  { nom: 'nt-chiffre-a-cote', image: true, page: async () => {
    await T.demarrer('green_normal'); const id = T.clic('resources/TR'), l = aLayers[id], out = {}; TMErgo.changeN(id, 2); await T.attendreImages();
    const dire = () => [l._sm.aff || '', !!l._sm.chiffre, l.width, l.height, (document.querySelector('#sm-stepper .sm-aff') || {}).textContent];
    out.auto = dire(); l._sm.chiffre = true; drawProject(); out.ancienne = dire();
    TMErgo.setSm(id, 'aff', 'icones'); out.icones = dire(); TMErgo.setSm(id, 'aff', 'chiffre'); out.chiffre = dire();
    out.boutons = [...document.querySelectorAll('#sm-stepper button')].map(b => b.textContent); TMErgo.refreshTexts(); out.texte = T.textes().description;
    T.deselectionner(); drawProject(); return out;
  } },
  // 649 : image d'hadronikle, fiche simplifiée si l'image ne répond pas ou si la carte n'est nulle part.
  { nom: 'carte-officielle-repli', noeud: async page => {
    let panne = true; const png = fs.readFileSync(path.join(__dirname, '../../templates/green_normal.png'));
    await page.route('https://cards.hadronikle.com/**', r => panne ? r.abort() : r.fulfill({ contentType: 'image/png', body: png }));
    const out = {}; await page.evaluate(async () => { await T.demarrer('green_normal'); hideStart(); const d = document.createElement('div'); d.id = 'essai-lien'; document.body.appendChild(d); });
    const ouvrir = async n => { await page.evaluate(x => { const d = document.getElementById('essai-lien'); d.innerHTML = TMProches.lien(TM_OFFICIAL_CARDS.find(y => y.n === x)); d.querySelector('a').click(); }, n); await page.waitForTimeout(400); };
    const lire = () => page.evaluate(() => { const v = document.getElementById('off-voir'), i = v.querySelector('.off-img'); return { texte: v.innerText.replace(/\s*\n\s*/g, ' | '), image: i && [i.src, i.classList.contains('la')], liens: [...v.querySelectorAll('a')].map(a => a.href), icones: [...v.querySelectorAll('.fo img')].map(x => x.getAttribute('src')), cassees: [...v.querySelectorAll('.fo img')].filter(x => !x.naturalWidth).length }; });
    // La panne d'abord : une image déjà vue resterait dans la mémoire du navigateur.
    for (const n of ['Boom Town', 'Sterling Vents', 'Septem Tribus']) { await ouvrir(n); out[n + ' (panne)'] = await lire(); await photo(page, 'panne-' + n.replace(/ /g, '-')); } panne = false;
    for (const n of ['Boom Town', 'Sterling Vents', 'Septem Tribus', 'Shipment to Earth', 'Floyd Continuum', 'New Holland', 'PolderTECH Dutch', 'Public Plans']) { await ouvrir(n); out[n] = await lire(); await photo(page, 'fiche-' + n.replace(/ /g, '-')); }
    return out;
  } },
  // 650 : trois boutons dans « Assets perso », une quantité, des phrases.
  { nom: 'icones-couleur-de-carte', image: true, page: async () => {
    const out = {}; await T.demarrer('green_normal'); const l = aLayers[T.clic('misc/card_green')]; T.deselectionner(); T.clic('misc/card_blue'); T.deselectionner(); const r = T.clic('misc/card_red'); TMErgo.changeN(r, 1);
    out.taille = [l.width, l.height]; out.rubrique = ['card_green', 'card_blue', 'card_red'].map(k => { const f = Catalogue.fiche('misc/' + k); return [f.fr, f.menuSection]; });
    TMErgo.refreshTexts(); out.corps = T.textes().description; await T.attendreImages(); T.deselectionner(); drawProject(); const image = await T.etat();
    await T.demarrer('blue_normal', { colon: true }); const p = Object.values(aLayers).find(x => x.type === 'block' && blockList[x.iNum].src === 'colon'), y = Math.round(p.y + p.height / 2);
    T.deposer('misc/card_red', p.x - 70, y); T.deposer('resources/steel', p.x + p.width + 70, y); TMErgo.refreshTexts(); out.effet = T.textes().effects;
    await T.demarrer('green_normal'); T.clic('requisites/min_medium'); T.deposer('misc/card_green', 250, 120); T.clic('misc/card_green'); T.clic('misc/card_blue'); TMErgo.refreshTexts(); out.prerequis = T.textes().description; out.calques = image && image.calques && image.calques.length; await T.attendreImages(); T.deselectionner(); drawProject(); return out;
  } },
  // 651 : hauteurs mesurées dans l'encadré, en part de sa hauteur (carte : 1, 0,97, 0,7).
  { nom: 'prerequis-des-statistiques', noeud: async page => {
    await preparerSerie(page); await page.evaluate(() => TMSerie.setExpert(true)); await analyser(page); await page.waitForTimeout(500);
    if (process.env.PHOTO) { await page.setViewportSize({ width: 1600, height: 5400 }); await page.waitForTimeout(300); await (await page.$('.sr-grille.quatre')).screenshot({ path: process.env.PHOTO + 'grille-prerequis.png' }); }
    return page.evaluate(() => ({ debord: [...document.querySelectorAll('.sr-grille.quatre .sr-j')].filter(x => x.scrollWidth > x.clientWidth + 1).length, cassees: [...document.querySelectorAll('.sr-grille.quatre img')].filter(i => !i.naturalWidth).length,
      tailles: [...new Set([...document.querySelectorAll('.sr-grille.quatre .sr-j-nom .sr-i-req img')].map(i => i.getAttribute('src') + ' ' + (i.getBoundingClientRect().height / i.closest('.sr-i-req').getBoundingClientRect().height).toFixed(2)))].sort() }));
  } },
  // 652 : ◀ sous 1 passe à −1 ; bouton « Perdus » ; minimum, maximum ; sauvegarde relue.
  { nom: 'prerequis-me-perdus', image: true, page: async () => {
    await T.demarrer('green_normal'); const q = T.clic('requisites/min_medium'), c = T.centre(q), id = T.deposer('misc/megacredit', c.x, c.y), l = aLayers[id], out = {};
    const dire = () => { TMErgo.refreshTexts(); return [l._sm.n, !!l._sm.perdu, T.textes().description]; };
    out.un = dire(); TMErgo.changeN(id, -1, true); TMErgo.changeN(id, -1, true); out.moinsUn = dire(); TMErgo.changeN(id, -1, true); TMErgo.changeN(id, -1, true); out.moinsTrois = dire();
    for (let i = 0; i < 4; i++) TMErgo.changeN(id, 1, true); out.retour = dire(); TMErgo.changeN(id, 2, true); TMErgo.setSm(id, 'perdu', true); out.bouton = dire();
    out.equilibrage = TMErgo.balanceInput().r.requirement; await T.attendreImages(); T.deselectionner(); drawProject(); return out;
  } },
  // 653 : « max 1 [Science] » : le bouton « En chiffre » existe aussi pour 1, dans l'encadré ; 2, puis retour à l'automatique.
  { nom: 'prerequis-max-1-en-chiffre', image: true, page: async () => {
    await T.demarrer('green_normal'); const q = T.clic('requisites/max_big'), c = T.centre(q), id = T.deposer('tags/science', c.x, c.y), l = aLayers[id], out = {};
    const bouton = () => document.querySelector('#sm-stepper .sm-aff'), dire = () => [l._sm.n, l._sm.aff || '', l.width > l.height * 1.2, (bouton() || {}).textContent];
    await T.attendreImages(); selectId(id); drawProject(); await new Promise(r => setTimeout(r, 200)); out.un = dire(); bouton().click(); out.unChiffre = dire(); TMErgo.changeN(id, 1, true); out.deux = dire(); TMErgo.changeN(id, -1, true); out.retourUn = dire();
    bouton().click(); out.auto = dire(); bouton().click(); TMErgo.refreshTexts(); out.texte = T.textes().description; T.deselectionner(); drawProject(); return out;
  } }
];
