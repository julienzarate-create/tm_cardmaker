// Points 679 à 695 (29 décembre 2026) : Excel (nom, description de l'image, logo), doublons partout, deux cartes côte à côte, retour à l'analyse,
// séries à cocher dans la bande, Zone volcanique, pièce M€ à 0, références des images, saturation. AUCUN appel réel.
'use strict';
const AIDES = require('./20-editeur.js').AIDES, aides = page => page.evaluate(a => { (0, eval)('(' + a + ')')(); }, AIDES);
const { photo } = require('./96-retours-340.js').outils;
const attendre = (page, f, a) => page.waitForFunction(f, a, { timeout: 15000 });

// Deux séries : « base game » (B) et « promo JZ » (P). P01 a le titre de B02 et l'effet de B01 ; B03 porte un titre officiel.
async function deuxSeries(page) {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.evaluate(async () => {
    window.TM_TEST_MIN_SERIE = 1; localStorage.setItem('tm_coche_suivante', '0'); hideStart();
    await TMCartes.ajouterSerie({ nom: 'base game', code: 'B' }); await TMCartes.ajouterSerie({ nom: 'promo JZ : été/hiver', code: 'P' });
    const carte = async (serie, nom, cout, poser) => { TMNum.choisirSerie(serie); await T.demarrer('green_normal'); hideStart(); await poser(); T.deselectionner(); TMErgo.applyTitle(nom); TMErgo.applyCost(cout); drawProject(); saveToHistory(); await TMCartes.enregistrer(true); return TMCartes.courante(); };
    const mer = () => { T.clic('tags/plant'); T.deposer('tiles/ocean', 400, 900); T.deposer('resources/plant', 560, 900); };
    window.__ids = [await carte('B', 'Lac profond', 18, mer), await carte('B', 'Verger suspendu', 9, () => { T.clic('icons_extensions/5_Venus'); T.deselectionner(); T.clic('icons_extensions/16_colony'); }), await carte('B', 'Archeobacteries', 6, () => { T.clic('tags/microbe'); }), await carte('P', 'Verger  suspendu', 18, mer)];
    const u = URL.createObjectURL; URL.createObjectURL = b => { if (b instanceof Blob && /sheet|zip/.test(b.type)) window.__xl = b; return u.call(URL, b); };
    await TMSeriesExcel.siteLu();
  });
}
const doublons = page => page.evaluate(() => [...document.querySelectorAll('#sr-doublons .sr-carte')].map(e => e.innerText.replace(/\s+/g, ' ').trim()));

module.exports = [
  // 694 : corps, encadré de prérequis et boîte : 2, 1, 0, −1, −2 puis retour ; touche 0 ; texte et équilibrage.
  { nom: 'piece-a-zero', image: true, noeud: async page => aides(page).then(() => page.evaluate(async () => {
    const out = {}, lire = () => { TMErgo.refreshTexts(); return T.textes().description; };
    const suite = id => { const l = aLayers[id], o = []; TMErgo.changeN(id, 1, true); for (const d of [0, -1, -1, -1, -1, 1, 1, 1]) { if (d) TMErgo.changeN(id, d, true); selectId(id); TMErgo.updateStepper(); o.push(document.querySelector('#sm-stepper .sm-n').textContent + ' | ' + JSON.stringify([l._sm.n, l._sm.x || '', !!l._sm.neg, !!l._sm.perdu, l._sm.psg || '']) + ' | ' + lire()); } return o; };
    await T.demarrer('green_normal'); const c = T.clic('misc/megacredit'); out.corps = suite(c); TMErgo.changeN(c, -1, true); out.bareme = T.equilibrage().entree.r.items; out.sansX = TMErgo.balanceInput().r.hasX || 0;
    await T.demarrer('green_normal'); const q = T.clic('requisites/max_big'), m = T.centre(q); out.prerequis = suite(T.deposer('misc/megacredit', m.x, m.y));
    await T.demarrer('green_normal'); const b = T.deposerBoite('production', 400, 900), p = T.dansBoite(b, 'misc/megacredit'); out.boite = suite(p);
    const touche = k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); T.deselectionner(); selectId(p); touche('0'); out.touche0 = aLayers[p]._sm.x; await T.pause(1000); touche('1'); touche('0'); out.touche10 = [aLayers[p]._sm.n, aLayers[p]._sm.x || '']; await T.pause(1000); touche('0');
    T.deselectionner(); const v = T.deposer('misc/megacredit', 400, 760); TMErgo.changeN(v, -1, true); const r = T.deposer('resources/plant', 560, 760); TMErgo.changeN(r, -1, true); out.planteInchangee = aLayers[r]._sm.x || aLayers[r]._sm.n;
    await T.attendreImages(); T.deselectionner(); drawProject(); return out;
  })) },
  // 693 : les deux phrases voulues, le maximum, l'effet, « / », l'équilibrage et le genre du prérequis dans l'analyse.
  { nom: 'zone-volcanique', image: true, noeud: async page => aides(page).then(() => page.evaluate(async () => {
    const out = {}, lire = () => { TMErgo.refreshTexts(); return T.textes(); };
    const req = (cadre, n, rouge) => { const q = T.clic(cadre), c = T.centre(q), id = T.deposer('tiles/volcanic_area', c.x, c.y); if (n > 1) TMErgo.changeN(id, n - 1); if (rouge) TMErgo.toggleSm(id, 'obg'); return id; };
    for (const [nom, cadre, n, rouge] of [['une', 'requisites/min_medium', 1, false], ['rouge', 'requisites/min_medium', 1, true], ['deux', 'requisites/min_medium', 2, false], ['deuxRouge', 'requisites/min_medium', 2, true], ['max', 'requisites/max_big', 1, false], ['maxRouge', 'requisites/max_big', 1, true]]) { await T.demarrer('green_normal'); req(cadre, n, rouge); out[nom] = lire().description; const r = TMErgo.balanceInput().r; out[nom + 'Req'] = r.requirement; }
    out.analyse = TMSerie.fiche(JSON.parse(lastAutoSave)).ev.req; await T.demarrer('green_normal'); req('requisites/min_medium', 1, true); saveToHistory(); out.genre = TMSerie.fiche(JSON.parse(lastAutoSave)).ev.req;
    await T.demarrer('blue_normal', { colon: true }); const f = T.ancre('colon'), t = T.gaucheDe(f, 'tiles/volcanic_area'); T.droiteDe(f, 'resources/heat'); out.effet = lire().effects; TMErgo.toggleSm(t, 'obg'); out.effetRouge = lire().effects;
    out.bouton = Catalogue.fiche('tiles/volcanic_area').fr; await T.demarrer('green_normal'); req('requisites/min_medium', 1, true); T.deposer('tiles/volcanic_area', 300, 900); const d = T.deposer('tiles/volcanic_area', 520, 900); TMErgo.toggleSm(d, 'obg'); await T.attendreImages(); T.deselectionner(); drawProject(); return out;
  })) },
  // 692 : une référence au plus sur quatre, jamais imposée. 695 : filtre, champ rangé, Auto n'y touche pas, Zéro l'enlève.
  { nom: 'references-et-saturation', page: async () => {
    const out = { quatre: melangeImages(4, 'idées').split('VARIE')[0], deux: melangeImages(2, 'idées').split('VARIE')[0], une: melangeImages(1, 'idées').split('RÉF')[0] };
    out.filtres = [{ s: 40 }, { s: -100 }, { l: 5, c: -5, s: 20 }, { l: 5 }, {}, { s: 0 }].map(lumFiltre); out.propre = [{ s: 40 }, { l: 0, c: 0, v: 0, s: 0 }, { l: 2, v: 3 }].map(lumPropre); return out;
  } },
  { nom: 'curseur-saturation', noeud: async page => {
    await page.setViewportSize({ width: 1700, height: 1000 });
    await page.evaluate(async () => {
      await T.demarrer('green_normal'); hideStart(); const c = document.createElement('canvas'); c.width = 900; c.height = 600; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 900, 600); g.addColorStop(0, '#6f8f9f'); g.addColorStop(1, '#b09a80'); x.fillStyle = g; x.fillRect(0, 0, 900, 600); await TMErgo.useArtCanvas(c, 'essai'); await T.pause(400); T.deselectionner(); drawProject();
    });
    await page.click('#pli-gauche'); await page.click('#pli-calques'); await page.waitForTimeout(500); await page.waitForSelector('[data-reg="s"]:not([disabled])'); const couleur = () => page.evaluate(() => { const p = document.getElementById('cmcanvas').getContext('2d').getImageData(200, 450, 1, 1).data; return Math.max(p[0], p[1], p[2]) - Math.min(p[0], p[1], p[2]); }), lum = () => page.evaluate(() => TMErgo.artLayer()._lum || null);
    const out = { ordre: await page.evaluate(() => [...document.querySelectorAll('#zone-rapide .zr-reg span')].map(e => e.textContent)) }, a = await couleur();
    const regler = v => page.evaluate(v => { const e = document.querySelector('[data-reg="s"]'); e.value = v; e.oninput(); e.onchange(); }, v);
    await regler(60); out.plus = (await couleur()) > a; await page.click('[data-zr="auto"]'); out.apresAuto = (await lum()).s; await photo(page, 'saturation'); await regler(-100); out.gris = (await couleur()) <= 2; await page.click('[data-zr="zero"]'); out.zero = await lum(); return out;
  } },
  // 679, 690, 691 : nom du fichier, deux colonnes de plus ; un fichier d'avant (sans ces colonnes) est relu exactement.
  { nom: 'excel-nom-image-logo', noeud: async page => {
    await deuxSeries(page); return page.evaluate(async () => {
      const out = {}; const l = aLayers; out.nom = await TMSeriesExcel.exporter('P'); out.nomB = await TMSeriesExcel.exporter('B');
      const f = (await TMExcel.lire(new File([__xl], 'a.xlsx')))[0].lignes; out.entetes = f[0]; out.lignes = f.slice(1).map(x => [x[1], x[11], x[12]]);
      const avant = f.map(x => x.slice(0, 11).concat(x[13])); await TMSeriesExcel.ajouter([new File([TMExcel.classeur([{ nom: 'Cartes', lignes: avant }])], 'ancien.xlsx')]); out.ancienExact = TMSeriesExcel.branchees()[0].cartes.map(c => !(c.horsBareme || []).some(h => /textes/.test(h)));
      const base = JSON.parse(lastAutoSave), img = o => TMSerie.fiche(base.slice(0, 2).concat([Object.assign({ type: 'embedded', x: 0, y: 0, width: 10, height: 10, name: 'i' }, o)], base.slice(2))).image;
      out.images = [img({ _art: true, _artIdea: 'Un verger sous un dôme' }), img({ _art: true }), img({ _logo: true })]; return out;
    });
  } },
  // 680, 686, 687 : sans rien cocher, la carte affichée est comparée aux séries du site et aux cartes officielles.
  { nom: 'alertes-sans-rien-cocher', noeud: async page => {
    await deuxSeries(page); return page.evaluate(async () => {
      const out = {}, dits = [], t0 = TMErgo.toast; TMErgo.toast = t => { dits.push(t); return t0(t); }; const txt = h => { const d = document.createElement('div'); d.innerHTML = h; return d.innerText; };
      out.titre = txt(TMSeriesExcel.alertes('titre')); out.effet = txt(TMSeriesExcel.alertes('effet')); await T.pause(4000); out.annonce = dits.slice();
      TMErgo.applyTitle('Zeppelins'); drawProject(); saveToHistory(); out.officielle = txt(TMSeriesExcel.alertes('titre')); TMErgo.applyTitle('Titre tout neuf'); out.libre = TMSeriesExcel.alertes('titre');
      out.proches = TMSeriesExcel.commeOfficielles().map(c => [c.f, c.m]); out.consigne = TMSeriesExcel.consigneEviter([]).split('\n').slice(0, 2); out.genere = [TMSeriesExcel.doublonDe({ title: { fr: 'Lac profond' } }), TMSeriesExcel.doublonDe({ title: { fr: 'Virus' } }), TMSeriesExcel.doublonDe({ title: { fr: 'Rien de tel' } })]; return out;
    });
  } },
  // 681 à 683 : noms des séries, deux cartes côte à côte, ouvrir l'une, revenir au même endroit avec la carte relue. 684 : tout décoché.
  { nom: 'analyse-depuis-l-accueil', noeud: async page => {
    const out = {}; await deuxSeries(page); await page.route(/ensonc\.com/, r => r.fulfill({ contentType: 'text/html', body: '<body style="background:#a43">Carte</body>' }));
    await page.evaluate(() => { showStart(); TMSerie.ouvrir(); }); for (const s of ['B', 'P']) { await page.waitForSelector('[data-sr-serie="' + s + '"]'); await page.check('[data-sr-serie="' + s + '"]'); await page.waitForTimeout(400); }
    await attendre(page, () => TMSerie.etat().cartes.length === 4 && document.querySelectorAll('#sr-doublons .sr-carte').length === 3); out.doublons = await doublons(page);
    const voir = i => page.evaluate(i => document.querySelectorAll('#sr-doublons .xl-deux')[i].click(), i), dire = () => page.evaluate(() => [...document.querySelectorAll('#xl-voir .xl-boite')].map(b => [b.innerText.replace(/\s+/g, ' ').trim(), !!b.querySelector('.xl-img, iframe')]));
    await page.evaluate(() => { document.getElementById('sr-doublons').scrollIntoView(); }); await photo(page, 'doublons');
    await voir(0); await page.waitForSelector('#xl-voir .xl-img'); await page.waitForTimeout(300); out.deux = await dire(); await photo(page, 'cote-a-cote'); await page.keyboard.press('Escape');
    await voir(2); await page.waitForSelector('#xl-voir iframe'); await page.waitForTimeout(500); out.officielle = await dire(); await photo(page, 'officielle'); const y = await page.evaluate(() => { const m = document.querySelector('#serie-overlay .modal'); m.scrollTop = 250; return m.scrollTop; });
    await page.click('#xl-voir [data-xl-ouvrir]'); await page.waitForSelector('#sr-retour'); await attendre(page, () => TMCartes.courante() === __ids[2] && document.getElementById('serie-overlay').classList.contains('hidden')); await page.waitForTimeout(600); await photo(page, 'retour');
    out.bouton = await page.evaluate(() => document.getElementById('sr-retour').innerText); await page.evaluate(() => { TMErgo.applyTitle('Bactéries d’argile'); drawProject(); saveToHistory(); });
    await page.click('#sr-retour'); await attendre(page, () => document.querySelectorAll('#sr-doublons .sr-carte').length === 2); out.memeEndroit = Math.abs(y - await page.evaluate(() => document.querySelector('#serie-overlay .modal').scrollTop)) < 3; out.relue = await page.evaluate(() => [!document.getElementById('sr-retour'), TMSerie.etat().cartes.length, TMSerie.etat().cartes.some(c => c.titre.toUpperCase() === 'BACTÉRIES D’ARGILE')]);
    for (const e of ['b', 'e', 'V', 'C', 'T', 'D', 'P']) await page.uncheck('[data-sr-ext="' + e + '"]'); out.rienCoche = await page.evaluate(() => [document.querySelector('#sr-suite').innerText, document.querySelector('#sr-base').innerText.includes('Coche au moins une extension.')]); await photo(page, 'rien-coche');
    await page.check('[data-sr-ext="V"]'); out.recoche = await page.evaluate(() => !!document.querySelector('#sr-suite .sr-grille')); return out;
  } },
  // 685 : depuis la bande, la série ouverte est cochée, une autre s'ajoute et reste après une mise à jour en direct.
  { nom: 'series-a-cocher-dans-la-bande', noeud: async page => {
    const out = {}; await deuxSeries(page); await page.evaluate(() => TMSerie.ouvrirDansBande('P', [__ids[3]])); await page.waitForSelector('[data-sr-serie="B"]');
    const lire = () => page.evaluate(() => [[...document.querySelectorAll('#sr-series input')].map(i => i.dataset.srSerie + (i.checked ? ' ☑' : ' ☐') + (i.disabled ? ' fixe' : '')).join(', '), document.querySelector('#sr-tete .sr-top span').innerText, TMSerie.etat().cartes.length]);
    out.avant = await lire(); await page.check('[data-sr-serie="B"]'); await attendre(page, () => TMSerie.etat().cartes.length === 4); await page.waitForTimeout(400); out.coche = await lire(); await photo(page, 'bande');
    await page.evaluate(async () => { TMErgo.applyCost(20); drawProject(); saveToHistory(); await TMCartes.enregistrer(true); document.dispatchEvent(new CustomEvent('tm-mes-cartes')); }); await page.waitForTimeout(1500); out.enDirect = await lire();
    await page.uncheck('[data-sr-serie="B"]'); await page.waitForTimeout(400); out.decoche = await lire(); return out;
  } }
];
