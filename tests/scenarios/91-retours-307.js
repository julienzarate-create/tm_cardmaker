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
  } },
  // 307 : « Réglage auto » (Luminosité et Contraste mesurés sur la partie visible, sans IA) ; le vignettage reste, « Zéro » annule.
  { nom: 'illustration-reglage-auto', page: async () => {
    const out = {};
    // Images fabriquées : dégradé + grain, entre deux tons donnés (0 à 255) ; `blanc` = part de pixels tout blancs.
    const image = (bas, haut, gamma, blanc) => { const c = document.createElement('canvas'); c.width = 400; c.height = 260; const g = c.getContext('2d'), d = g.createImageData(400, 260); let s = 7; const h = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 104000; i++) { const v = h() < blanc ? 255 : bas + (haut - bas) * Math.pow(h(), gamma); d.data[i * 4] = v; d.data[i * 4 + 1] = v * 0.96; d.data[i * 4 + 2] = v * 0.9; d.data[i * 4 + 3] = 255; if (v === 255) d.data[i * 4 + 1] = d.data[i * 4 + 2] = 255; } g.putImageData(d, 0, 0); return c.toDataURL('image/png'); };
    const cas = { terne: [70, 150, 1, 0], sousExposee: [5, 150, 1.4, 0], nuit: [2, 90, 3, 0], tropClaire: [150, 250, 0.7, 0], dejaBonne: [4, 246, 1.1, 0], deuxPourCentDeBlancs: [20, 200, 1.2, 0.02] };
    for (const k of Object.keys(cas)) {
      await T.demarrer('green_normal'); const im = await TMFinitions.chargerImage(image(...cas[k])), n = TMImport.placeArt(im, TMErgo.templateName(), 'illustration', 'entiere'), l = aLayers[n]; l._lum = { l: 0, c: 0, v: 30 }; drawProject(); TMZone.maj(); await T.pause(250);
      const av = TMFinitions.alertes(l); document.querySelector('[data-zr="auto"]').click(); await T.pause(150); const ap = TMFinitions.alertes(l), r1 = x => Math.round(x * 10) / 10;
      out[k] = { lum: Object.assign({}, l._lum), crame: [r1(av.hi), r1(ap.hi)], bouche: [r1(av.lo), r1(ap.lo)], message: document.getElementById('zr-alv').textContent };
      document.querySelector('[data-zr="zero"]').click(); await T.pause(80); out[k].apresZero = l._lum === undefined; await T.pause(50);
    }
    return out;
  } },
  // 309, 314 à 316 : les deux minutes d'accueil, « Zone nucléaire » au milieu, puis un état final qui ne change plus. Tout avance ensemble, plafonds tenus, tirages différents, chaque événement finit par sortir.
  { nom: 'accueil-programme-des-evenements', page: async () => {
    const E = TMEvenements, out = { duree: TMAstres.DUREE, etapes: {} };
    [0, 20, 40, 60, 80, 104, 120, 300, 5000].forEach(s => { const e = TMAstres.etapes(s), o = {}; Object.keys(e).forEach(k => { o[k] = Math.round(e[k] * 100) / 100; }); out.etapes[s] = o; });
    const vus = {}, ordres = {}; let nMin = 99, nMax = 0, effets = 0, chutes = 0, tard = 0, sansFin = 0, finTard = 0, bombe = [999, 0], voisin = 99, impacts = [99, 0];
    for (let g = 0; g < 400; g++) {
      const P = E.programme(g, 0.3, 0.0044); nMin = Math.min(nMin, P.length); nMax = Math.max(nMax, P.length); ordres[P.map(e => e.nom).join()] = 1; P.forEach(e => { vus[e.nom] = 1; tard = Math.max(tard, e.t0); if (!e.reste) finTard = Math.max(finTard, e.t0 + e.duree); });
      const B = P.filter(e => e.nom === 'Zone nucléaire'), I = P.filter(e => e.f === 'chute' || e.f === 'deimos').length; if (B.length !== 1) sansFin++; bombe = [Math.min(bombe[0], B[0].t0), Math.max(bombe[1], B[0].t0)]; impacts = [Math.min(impacts[0], I), Math.max(impacts[1], I)];
      P.forEach(e => { if (e.t0 > B[0].t0) voisin = Math.min(voisin, e.t0 - B[0].t0); });
      if (new Set(P.map(e => e.nom)).size !== P.length) sansFin++;
      for (let t = 0; t < 120; t += 0.5) { const c = E.enCours(P, t); effets = Math.max(effets, c.length); chutes = Math.max(chutes, c.filter(e => e.f === 'chute' || e.f === 'deimos').length); }
    }
    out.evenementsParBoucle = [nMin, nMax]; out.jamaisSortis = E.catalogue.map(e => e.nom).filter(n => !vus[n]); out.catalogue = E.catalogue.length; out.ordresDifferents = Object.keys(ordres).length; out.doublons = sansFin;
    out.plafonds = { effets: effets <= E.MAX_EFFETS, chutes: chutes <= E.MAX_CHUTES }; out.plusRienNeDemarreApres = Math.ceil(tard); out.toutEstFiniA120s = finTard <= 120;
    out.zoneNucleaire = { entre: bombe.map(Math.round), secondesSansAutreDepart: Math.floor(voisin) }; out.impacts = impacts;
    return out;
  } },
  // 309 : rien ne tourne dans l'éditeur ni avec « Animation réduite » ; 313 : la vitesse lumière attend les planètes, puis tout est en place d'un coup ;
  // le menu ne passe jamais sous Mars (écran large). Le navigateur se présente ici comme celui d'une personne.
  { nom: 'accueil-anime-arrets-et-place', nouvellePage: true, noeud: async page => {
    const c = await page.context().browser().newContext({ viewport: { width: 1366, height: 700 } }), p = await c.newPage(), out = {}, erreurs = []; p.on('pageerror', e => erreurs.push(e.message));
    try {
      await p.addInitScript(() => { Object.defineProperty(navigator, 'webdriver', { get: () => false }); const r = window.requestAnimationFrame; window.__raf = 0; window.requestAnimationFrame = f => { if (f.name === 'boucle') window.__raf++; return r.call(window, f); }; });
      // Les photos de Mars traînent : on reste en vitesse lumière, sans menu ni astre.
      let lacher; const attente = new Promise(ok => { lacher = ok; }); await p.route('**/images/accueil/mars-*', async r => { await attente; await r.continue(); });
      await p.goto(page.url().split('?')[0]); await p.waitForFunction(() => document.documentElement.classList.contains('tm-pret'));
      await p.waitForTimeout(1600);
      out.vitesseLumiereSansMars = await p.evaluate(() => !document.querySelector('.ac-astres-prets') && !document.querySelector('.ac-arrive') && getComputedStyle(document.querySelector('.ac-menu')).visibility); lacher();
      // À l'arrêt : planètes et lunes toutes visibles, sans aucun fondu.
      await p.waitForFunction(() => document.querySelector('.ac-arrive') && !document.querySelector('.ac-fond').style.opacity, null, { timeout: 30000 });
      out.aLArret = await p.evaluate(() => ['.ac-mars-boite', '.ac-mars-gl', '.ac-jupiter', '.ac-venus', '.ac-soleil', '.ac-fond', '.ac-impacts'].map(s => { const e = getComputedStyle(document.querySelector(s)); return s + ' ' + e.opacity + ' ' + e.transitionDuration; }));
      await p.waitForSelector('.ac-astres-prets', { state: 'attached', timeout: 30000 }); await p.waitForFunction(() => !document.querySelector('.ac-intro')); await p.waitForTimeout(500);   // arrivée finie
      const compte = async ms => { const a = await p.evaluate(() => window.__raf); await p.waitForTimeout(ms); return (await p.evaluate(() => window.__raf)) - a > 0; };
      out.menuHorsDeMars = await p.evaluate(() => { const m = document.querySelector('.ac-mars-boite').getBoundingClientRect(); return [...document.querySelectorAll('.ac-menu .sbtn')].every(b => b.getBoundingClientRect().right < m.left) && document.querySelector('.start-grand-logo').getBoundingClientRect().left < 60; });
      out.tourneSurLAccueil = await compte(800);
      await p.evaluate(() => hideStart()); await p.waitForTimeout(400); out.tourneDansLEditeur = await compte(800);
      await p.evaluate(() => showStart()); await p.waitForTimeout(300); out.repartSurLAccueil = await compte(800);
      await p.evaluate(() => { const cb = document.getElementById('cb-anim-reduite'); cb.checked = true; cb.dispatchEvent(new Event('change')); }); await p.waitForTimeout(400);
      out.tourneAnimationReduite = await compte(800); out.retenu = await p.evaluate(() => localStorage.getItem('tm_anim_reduite'));
      out.erreurs = erreurs;
    } finally { await c.close(); }
    return out;
  } }
];
module.exports.outils = { exporter, CARTES };
