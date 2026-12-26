// Points 226 à 259 (22 décembre 2026) : retours sur le flux de séries. Une action par ligne, « Centrer le cadre », zone rapide à
// droite de la carte, résumé des avis, image d'origine, piste ancrée dans la réalité, logos d'extension, cartes citées.
// AUCUN appel réel (IA simulées de 80-optimiser.js).
'use strict';
const { FICHES, SYNTHESE, CARTE_TEST, ic, sy, fiche, titre, texte, poserIA, serie, pretes, demanderAvis } = require('./80-optimiser.js').outils;
const M = 'resources/microbe';
const OXY = fiche({ cardType: 'blue', cost: 18, title: titre('Bactéries antioxydantes'), tags: ['science', 'microbe'],
  effectAction: { kind: 'action', source: 'x', fr: 'Action : Ajoutez 1 microbe sur cette carte ou retirez 2 microbes de cette carte pour augmenter l’oxygène de 1 cran.' },
  description: texte('Gagnez 2 plantes.'), flavor: texte('Elles rouillent à notre place, et elles ont l’air d’adorer cela'),
  body: [{ zone: 'effect', items: [sy('arrow'), ic(M)] }, { zone: 'effect', items: [sy('OU'), ic(M), ic(M), sy('arrow'), ic('globalparameters/oxygen')] }, { zone: 'body', items: [ic('resources/plant'), ic('resources/plant')] }] });
const ajouter = async page => { const [choix] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-a="optimiser-ajout"]')]); await choix.setFiles(CARTE_TEST); await pretes(page, 2); };
const illustrations = page => page.evaluate(() => T.ids().map(i => aLayers[i]).filter(l => l && (l.type === 'userFile' || l.type === 'embedded') && !l._isReference).length);

module.exports = [
  // 231, 234, 239, 243, 244 : une action par ligne, « OU » ouvre la ligne, icônes à 100 %, texte à 28, texte au-dessus de l'image.
  { nom: 'une-action-par-ligne', image: true, noeud: async page => page.evaluate(async f => {
    TMImport.creer(f); await T.pause(150); const out = {}, E = TMErgo;
    for (let v = 0; v < 3; v++) {
      E.optimiserPlace(true, v); await T.pause(60);
      const haut = T.ids().map(i => aLayers[i]).filter(l => l && l.y > 250 && l.y < 560), fl = haut.filter(l => l.type === 'block' && blockList[l.iNum].src === 'arrow'), ou = haut.filter(l => l.type === 'block' && blockList[l.iNum].src === 'or')[0], te = haut.filter(l => l.role === 'effect')[0];
      out['variante ' + v] = { flechesSurDeuxLignes: fl.length === 2 && Math.abs(fl[0].y - fl[1].y) > 40, ouOuvreLaLigne: !!ou && haut.filter(l => l !== ou && l.type === 'block' && Math.abs(l.y + l.height / 2 - Math.max(fl[0].y, fl[1].y) - 27) < 30).every(l => l.x > ou.x),
        texte: te && te.height, microbes: [...new Set(haut.filter(l => l.type === 'block' && blockList[l.iNum].src === 'microbe').map(l => Math.round(l.height)))] };
    }
    E.optimiserPlace(true, 0); drawProject(); out.etat = await T.etat(); return out;
  }, OXY) },
  // 246 : « Centrer le cadre » déplace le cadre de texte sans le redimensionner.
  { nom: 'centrer-le-cadre', noeud: async page => page.evaluate(async f => {
    TMImport.creer(f); await T.pause(150); TMErgo.optimiserPlace(true); const out = {};
    for (const role of ['effect', 'flavor', 'description']) {
      const id = T.ids().filter(i => aLayers[i] && aLayers[i].role === role)[0]; if (!id) { out[role] = null; continue; }
      const l = aLayers[id], w0 = l.width, centrer = async () => { T.selectionner(id); await T.pause(80); const b = document.getElementById('cadre-centrer'); if (b) b.click(); await T.pause(60); return !!b; };
      const b = await centrer(), x0 = l.x; l.x = x0 + 37; await centrer();
      out[role] = { bouton: b, revenu: Math.abs(l.x - x0) <= 2, memeLargeur: l.width === w0 }; T.deselectionner();
    }
    return out;
  }, OXY) },
  // 248 : l'ancienne image ne reste jamais sous la nouvelle, même quand elle ne porte plus son nom d'illustration.
  // 240, 241, 247, 252, 255, 257 : zone à droite de la carte, avis résumés, image d'origine.
  { nom: 'zone-rapide-et-avis', image: true, noeud: async page => {
    const s = JSON.parse(JSON.stringify(SYNTHESE)), out = {};
    s.resume = [{ changement: 'baisser le coût de 13 à 11', quoi: 'cout', valeur: '11', pourquoi: 'Elle rapporte moins que les Mangeurs de régolithe.' }]; s.cartes = [{ cite: 'Mangeurs de régolithe', anglais: 'Regolith Eaters' }];
    await page.setViewportSize({ width: 1886, height: 870 }); await poserIA(page, { synthese: s }); await serie(page); await ajouter(page); await demanderAvis(page); await page.click('#pli-gauche'); await page.click('#pli-calques'); await page.waitForTimeout(500);
    out.illustrations = await illustrations(page);
    const zone = () => page.evaluate(() => { const z = document.getElementById('zone-rapide'), r = z.getBoundingClientRect(), c = document.getElementById('cmcanvas').getBoundingClientRect(); return { aDroiteDeLaCarte: r.left >= c.right - 2, boutons: [...z.querySelectorAll('button')].filter(b => b.offsetParent && b.style.visibility !== 'hidden').map(b => b.textContent.replace(/≈.*/, '').trim()).filter(Boolean) }; });
    out.zone = await zone();
    out.avis = await page.evaluate(() => document.getElementById('zr-avis').innerText.replace(/≈.*/g, '').split('\n').map(x => x.trim()).filter(Boolean));
    await page.click('[data-zr="pourquoi"]'); await page.waitForTimeout(150);
    out.pourquoi = await page.evaluate(() => { const p = document.querySelector('.zr-pq'), a = p.querySelector('a'); return { texte: p.textContent, lien: a && a.textContent, adresse: a && a.getAttribute('href') }; });
    // Une retouche de mise en page, un titre ou une ambiance ne périment pas les avis ; un coût, si.
    const perimes = () => page.evaluate(() => [TMBalance.bgState().stale, TMAvisGPT.etat().stale]);
    await page.evaluate(() => { const E = TMErgo, l = Object.values(aLayers).filter(x => x.role === 'effect')[0]; l.x += 9; l.width -= 20; E.applyTitle('Autre nom'); E.applyFlavor('Une autre ambiance'); drawProject(); }); await page.waitForTimeout(300); out.perimesApresRetouche = await perimes();
    await page.click('#zone-rapide .sy-app'); await page.waitForTimeout(400); out.cout = await page.evaluate(() => TMErgo.cardTexts().cost); out.avisPerimeApresLeCout = (await perimes())[0];
    out.origine = await page.evaluate(async () => { const a = !!TMOrigine.lire(), b = !!TMErgo.artLayer()._origine; await TMOrigine.remettre(); await T.pause(200); return { gardee: a, poseeAvant: b, poseeApres: !!TMErgo.artLayer()._origine }; });
    out.illustrationsApres = await illustrations(page);
    out.valider = await page.evaluate(() => { const b = document.getElementById('opt-valider').getBoundingClientRect(), c = document.getElementById('cmcanvas').getBoundingClientRect(); return { sousLaCarte: b.top >= c.bottom - 2 && b.left >= c.left && b.right <= c.right, visibleSansDefiler: b.bottom <= innerHeight }; });
    return out;
  } },
  // 232, 256 : l'image d'origine jugée bonne est la première proposition ; une piste ancrée dans la réalité est expliquée.
  { nom: 'image-conservee-et-piste-reelle', noeud: async page => {
    await poserIA(page, { reel: 'Les bactéries Geobacter produisent vraiment un courant.', dessin: { bon: true, avis: 'Belle.', titre: 'Volta vivante', titreGarde: false, ambiance: '', ambianceGardee: true, synthese: 'Le dessin montre déjà l’effet.' } });
    await serie(page); await ajouter(page); const out = {};
    const p = () => page.evaluate(() => ({ titre: TMErgo.cardTexts().title, origine: !!TMErgo.artLayer()._origine, conservee: (document.querySelector('.opt-conservee') || {}).textContent, reel: (document.querySelector('.opt-reel') || {}).textContent }));
    out.premiere = await p(); await page.click('[data-o="suiv"]'); await page.waitForFunction(() => TMOptim.etat().pos === 1, null, { timeout: 8000 }); await page.waitForTimeout(700);
    out.suivante = await p(); out.illustrations = await illustrations(page); return out;
  } },
  // 236 : logos d'extension des nouvelles cartes, dans le menu Fichier.
  { nom: 'logos-extension-des-nouvelles-cartes', noeud: async page => {
    await poserIA(page); await serie(page); const out = {};
    const surLaCarte = () => page.evaluate(() => T.ids().map(i => aLayers[i]).filter(l => l && l.type === 'block' && blockList[l.iNum].putUnder === 'icons_extensions').map(l => blockList[l.iNum].src));
    const zone = () => page.evaluate(() => { TMLogos.maj(); return { zone: document.querySelector('#logos-nouvelles .logos-titre span').textContent, poses: [...document.querySelectorAll('#logos-poses [data-logo]')].map(b => b.getAttribute('data-logo')) }; });
    const clic = k => page.evaluate(async k => { if (!document.getElementById('logos-choix')) document.getElementById('logos-ajouter').click(); const b = document.querySelector('#logos-nouvelles [data-logo="icons_extensions/' + k + '"]'); b.click(); await T.pause(250); }, k);
    await page.evaluate(f => { TMImport.creer(f); return TMCartes.enregistrer(true); }, FICHES.comete); await page.waitForTimeout(500);
    out.vide = await zone();
    for (const k of ['2prelude', '21_epic', '16_colony', 'off_prelude2']) await clic(k);
    out.choisis = await zone(); out.carteOuverte = await surLaCarte();
    await clic('16_colony'); out.retire = await zone(); out.carteApresRetrait = await surLaCarte();
    await ajouter(page); out.carteImporteeEtOptimisee = await surLaCarte(); return out;
  } },
  // 253, 254 : noms approchés rattachés aux cartes officielles ; cartes citées ajoutées à la liste ; 8 cartes proches.
  { nom: 'cartes-officielles-citees', noeud: async page => page.evaluate(async f => {
    TMImport.creer(f); await T.pause(150); const P = TMProches, n = c => c && c.n, out = { noms: {} };
    ['Mangeurs de régolithe', 'Bactéries GHG', 'Bactéries productrices de GES', 'Améliorateur de virus', 'Regolith Eaters', 'Tardigrades', 'Viande synthétique de luxe', 'Le Chant des mimes'].forEach(x => { out.noms[x] = n(P.trouver(x)); });
    out.ancienAvis = P.citees({ verdict: 'Proche des « Bactéries GHG ».', jouer: { puces: ['Avec Terraformation à Laser et les Améliorateurs de Virus'] } }).map(o => [n(o.c), o.noms]);
    out.liste = P.liste(TMErgo.balanceInput().r).map(o => n(o.c));
    const d = document.createElement('div'); d.innerHTML = '<p>Comme les Bactéries GHG, <button>Bactéries GHG</button> &lt;b&gt;</p>'; P.lier(d, { cartes: [{ cite: 'Bactéries GHG', anglais: 'GHG Producing Bacteria' }] }); out.html = d.innerHTML; return out;
  }, OXY) }
];
module.exports.outils = { OXY };
