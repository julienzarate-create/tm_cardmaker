// Points 503 à 531 (26 décembre 2026) : police SpaceX cachée, nom de la carte, numéro sur les vignettes, cartes officielles proches, import en une
// seule boîte de production, bas de carte et illustration, journal d'apprentissage complété. AUCUN appel réel.
'use strict';
const { ic, sy, fiche, titre, texte, serie, poserIA } = require('./80-optimiser.js').outils;
const pr = (icon, o) => ic(icon, Object.assign({ production: true }, o || {}));
const CARTES = {
  hub: fiche({ cost: 34, title: titre('Hub de Ganymède'), tags: ['jovian', 'space'], vp: { kind: 'per_resource', value: 1, per: 1, resource: 'tags/jovian' },
    description: texte('Augmentez votre production de M€ de 2 et votre production d’acier de 2. 1 PV par badge Jovien en votre possession.'),
    body: [{ zone: 'body', items: [pr('misc/megacredit', { value: '2' }), pr('resources/steel'), pr('resources/steel')] }] }),
  kickstarter: fiche({ cost: 3, title: titre('Kickstarter'), tags: ['earth'], description: texte('Augmentez votre production de M€ de 1 pour chaque groupe de 2 badges Terre en votre possession.'),
    body: [{ zone: 'body', items: [pr('misc/megacredit', { value: '1' }), Object.assign(sy('/'), { production: true }), pr('tags/earth', { value: '2' })] }] }),
  gisement: fiche({ cost: 14, title: titre('Gisement d’air'), tags: ['building'], description: texte('Diminuez votre production d’énergie de 1 et augmentez votre production de M€ de 3. Augmentez l’oxygène de 1.'),
    body: [{ zone: 'body', items: [sy('-'), pr('resources/power'), pr('misc/megacredit', { value: '3' }), ic('globalparameters/oxygen')] }] })
};
// Une boîte dessinée sur deux lignes, lue comme deux rangées : avec le numéro de boîte, sans numéro (à l'œil), et deux vraies boîtes.
const bo = (t, b) => ({ left: 300 + t[0] * 90, top: t[1], right: 380 + t[0] * 90, bottom: t[1] + 60 });
const boites = (n1, n2, y2) => fiche({ cost: 14, title: titre('Gisement'), tags: ['building'], description: texte('Diminuez votre production d’énergie de 1 et augmentez votre production de M€ de 3. Augmentez l’oxygène de 1.'), artBox: null,
  body: [{ zone: 'body', items: [Object.assign(sy('-'), { production: true, productionBox: n1, box: bo([0, 660]) }), pr('resources/power', { productionBox: n1, box: bo([1, 660]) }), ic('globalparameters/oxygen', { box: bo([4, 690]) })] },
    { zone: 'body', items: [Object.assign(sy('+'), { production: true, productionBox: n2, box: bo([0, y2]) }), pr('misc/megacredit', { value: '3', productionBox: n2, box: bo([1, y2]) })] }] });

module.exports = [
  // 503 : plus dans la liste ; une carte déjà en SpaceX la garde (et la voit dans sa liste).
  { nom: 'police-cachee', noeud: async page => page.evaluate(async () => {
    await T.demarrer('green_normal'); hideStart(); await TMPolices.pretes(); TMErgo.applyTitle('Essai');
    const lire = f => { const s = document.createElement('select'); s.innerHTML = TMPolices.options(f); return [...s.options].map(o => o.textContent); }, l = aLayers[TMErgo.roles().title], out = { nouvelle: lire(l.font) };
    TMPolices.choisir('SpaceX', l); out.ancienne = lire(l.font); out.garde = [l.font, (TMPolices.tete() || []).map(p => p.cle)]; out.parametres = document.getElementById('polices-liste').innerText; return out;
  }) },
  // 527 et 528 : nom donné à la main quand le titre est une image ; numéro sur toutes les vignettes.
  { nom: 'nom-et-numero-de-la-carte', image: true, noeud: async page => {
    const out = {}; await serie(page);
    for (const t of ['Première', 'Deuxième']) { await page.evaluate(async f => { TMImport.creer(f); await TMCartes.enregistrer(true); }, Object.assign({}, CARTES.gisement, { title: titre(t) })); await page.waitForTimeout(600); }
    const lire = () => page.evaluate(() => TMNum.majChamps() || ({ champ: document.getElementById('num-nom').value, fige: document.getElementById('num-nom').readOnly, fichiers: [TMNum.nomFichier('CARTE'), TMNum.nomFichier('RAW')], bande: [...document.querySelectorAll('#lot-bande .lb-v')].map(v => v.innerText.replace(/\s+/g, ' ').trim()) }));
    out.avecTitre = await lire();
    await page.evaluate(() => { TMErgo.removeLayer(TMErgo.roles().title); drawProject(); saveToHistory(); TMNum.majChamps(); }); out.sansTitre = await lire();
    await page.evaluate(async () => { const n = document.getElementById('num-nom'); n.value = 'Port de fusées'; n.dispatchEvent(new Event('change', { bubbles: true })); await TMCartes.enregistrer(true); }); await page.waitForTimeout(1800); out.nomme = await lire();
    out.dansLeRaw = await page.evaluate(async () => { const r = await TMCartes.lire(TMCartes.courante()); return [r.titre, JSON.parse(r.json).filter(l => l.type === 'base').map(l => l._nomCarte)]; });
    return out;
  } },
  // 521 à 523 : IO Mining, Cartel et Mine à ciel ouvert sont proposées.
  { nom: 'cartes-proches', noeud: async page => {
    const out = {};
    for (const k of Object.keys(CARTES)) out[k] = await page.evaluate(async f => { TMImport.creer(f); await T.pause(150); return TMProches.liste(TMErgo.balanceInput().r).map(o => [o.groupe, o.c.n, o.c.c, o.plus].filter(Boolean).join(' | ')); }, CARTES[k]);
    return out;
  } },
  // 526 : une seule boîte quand l'original n'en a qu'une ; les pertes et les gains gardent leur signe.
  { nom: 'import-une-seule-boite', image: true, noeud: async page => {
    const out = {}, cas = { deuxVraies: boites(1, 2, 725), memeNumero: boites(1, 1, 725), eloignees: boites(0, 0, 800), sansNumero: boites(0, 0, 725) };
    for (const k of Object.keys(cas)) out[k] = await page.evaluate(async f => {
      TMImport.creer(f); await T.pause(200); const l = Object.values(aLayers), r = TMErgo.balanceInput().r;
      return { boites: l.filter(x => x.type === 'production').length, elements: r.items.map(i => i.key + ' ' + i.qty), signes: l.filter(x => x._sm && x._sm.g).map(x => [blockList[x.iNum].src, x._sm.row, x._sm.psg]) };
    }, cas[k]);
    return out;
  } },
  // 529 à 531 : ce que le journal note en plus, les captures, puis l'export des seules cartes nouvelles.
  { nom: 'journal-complete', noeud: async page => {
    const out = {}; await poserIA(page);
    const carte = t => page.evaluate(async t => { await T.demarrer('green_normal', { vp: true }); hideStart(); T.clic('resources/plant'); T.clic('tiles/city'); T.deselectionner(); TMErgo.applyTitle(t); T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately(); await TMCartes.enregistrer(true); await T.pause(400); await TMApprentissage.ecrire(); }, t);
    await carte('Première'); await page.evaluate(() => TMApprentissage.capturer('départ'));
    // Flèche : le calque déplacé est nommé. Consigne : gardée, sans la clé.
    await page.evaluate(() => { TMErgo.selectId(T.trouver('tiles/city')); document.activeElement.blur(); }); await page.keyboard.press('ArrowDown');
    await page.evaluate(() => { T.deselectionner(); const i = document.getElementById('zr-idee'); i.value = 'plus drôle sk-SECRETE-123456'; i.dispatchEvent(new Event('input', { bubbles: true })); });
    // Avis suivi, coût, bouton d'où vient le texte.
    await page.evaluate(() => { TMCost.noter('titres', 0.02); document.dispatchEvent(new CustomEvent('tm-avis-applique', { detail: { source: 'claude', quoi: 'cout', valeur: '12' } })); });
    await page.waitForTimeout(1300); await page.click('.as-tab[data-t="wri"]'); await page.evaluate(() => { TMErgo.applyFlavor('Une phrase neuve'); drawProject(); saveToHistory(); }); await page.waitForTimeout(2300);
    out.capture = await page.evaluate(() => [TMApprentissage.capturer('essai'), TMApprentissage.capturer('sans changement')]);
    for (let i = 0; i < 30; i++) await page.evaluate(i => { aLayers[T.trouver('tiles/city')].y += 3; TMApprentissage.capturer(i === 5 ? 'gardée' : 'x'.slice(0, i % 2)); drawProject(); }, i);
    await page.evaluate(() => { for (let i = 0; i < 2; i++) TMErgo.optimiserPlace(); });
    await page.evaluate(() => TMSeries.basculerValide()); for (let i = 0; i < 40; i++) { if (await page.evaluate(async () => (await TMApprentissage.toutes()).some(f => f.fin))) break; await page.waitForTimeout(200); }
    const lire = () => page.evaluate(async () => { const z = await TMApprentissage.fabriquer(), t = f => new TextDecoder().decode(f.octets); window.__z = z; return z.rien ? 'rien de nouveau' : { fichiers: z.fichiers.map(f => f.nom.replace(/capture\d+/, 'captureN')).filter((x, i, l) => l.indexOf(x) === i).sort(), captures: z.fichiers.filter(f => /capture/.test(f.nom)).length, tete: t(z.fichiers[0]).split('\r\n')[0] }; });
    out.premier = await lire();
    Object.assign(out, await page.evaluate(() => { const t = f => new TextDecoder().decode(f.octets), c = JSON.parse(t(__z.fichiers[1])).cartes[0]; return { cle: /SECRETE/.test(__z.fichiers.filter(f => /txt|json/.test(f.nom)).map(t).join()), fleche: c.gestes.filter(g => /Arrow/.test(g.detail)).map(g => g.detail), consignes: c.consignes.map(x => x.texte), cout: c.cout, suivis: c.avisSuivis.map(x => [x.source, x.quoi, x.valeur]), textes: c.textes.filter(x => x.par !== 'le site')/* audit A1 : le veilleur passe toutes les secondes ; selon le moment, il voit ou non la carte vide avant son titre */.map(x => [x.quoi, x.par, x.texte]), etapes: c.etapes.map(x => [x.nom, x.fois || 1]), lieux: Object.keys(c.lieux || {}).sort() }; }));
    // Refusé : tout reste. Accepté : les images partent, l'historique reste, l'export suivant n'a que la nouvelle carte.
    const exporter = r => page.evaluate(async r => { TMDialogue.confirmer = () => Promise.resolve(r); await TMApprentissage.exporter(); }, r);
    await exporter(false); out.refuse = (await lire()).captures === out.premier.captures;
    await exporter(true); out.ensuite = await lire(); await carte('Seconde'); out.second = await lire();
    out.historique = await page.evaluate(() => { const h = JSON.parse(new TextDecoder().decode(__z.fichiers.filter(f => f.nom === 'historique.json')[0].octets)); return [h.cartes, h.liste[0].titre, h.liste[0].corrections.length > 0, Object.keys(h.liste[0].gestes).length > 0]; });
    return out;
  } },
  // Synthèse 6 : modèle de carte changé = pas de moyenne de déplacement. 526 : boîte séparée ou signe perdu, signalés.
  { nom: 'journal-calculs', noeud: async page => page.evaluate(() => {
    const f = (id, plus) => ({ id, titre: id, debut: 0, fin: 1000, actif: 500, temps: {}, gestes: [], alertes: [], etapes: [], etats: {}, differences: [{ genre: 'title', nom: 'titre', quoi: 'déplacé', dx: 0, dy: 10, phrase: '' }].concat(plus) });
    const r = TMApprentissage.resume([f('a', []), f('b', [{ genre: 'modele', nom: 'modèle', quoi: 'changé', phrase: '' }])]);
    const ic = (cle, q, moins) => Object.assign({ genre: cle.split('/')[0], cle, quantite: q, y: 700 }, moins ? { moins: true } : {}), bo = { genre: 'production', y: 700 };
    return { corrections: r.split('\r\n').filter(x => /titre|modèle/.test(x)), ecarts: TMApprentissage.ecartsLecture({ boites: 1, fleches: 0, icones: { 'resources/power': 1, 'misc/megacredit': 3 }, moins: { 'resources/power': 1 } }, { calques: [bo, bo, ic('resources/power', 1), ic('misc/megacredit', 2)] }) };
  }) }
];
