// Points 280 à 295 (23 décembre 2026) : ordre des tuiles collées, « = » gardé dans une rangée, « − » court dans la pièce M€, boutons
// du texte sélectionné (centrer, aligner, mettre à jour, ligne d'ambiance, taille et police d'un texte libre), sélection de plusieurs
// éléments, propositions arrêtées à 4 et textes d'ambiance qui tiennent. AUCUN appel réel : les IA sont simulées.
'use strict';
const { FICHES, ic, sy, poserIA, serie } = require('./80-optimiser.js').outils;

const mc = v => ic('misc/megacredit', { value: v }), texte = t => ({ source: t, fr: t });
const rangee = (items, effet, plus) => Object.assign({}, FICHES.mimetiques, { vp: null, tags: ['earth', 'plant'], effectAction: { kind: 'effect', source: 'x', fr: effet }, body: [{ zone: 'effect', items }, { zone: 'body', items: [ic('resources/plant', { production: true })] }] }, plus || {});
const LECTURES = {
  contratEcologique: rangee([ic('tags/plant'), sy(':'), ic('resources/plant'), sy('='), mc('3')], 'Effet : Lorsque vous jouez un badge Plante, vous pouvez utiliser des plantes pour 3 M€ chacune.'),
  foretPuisX: rangee([ic('tiles/greenery'), ic('tiles/empty'), sy(':'), mc('1')], 'Effet : x'),
  xPuisForet: rangee([ic('tiles/empty'), ic('tiles/greenery'), sy(':'), mc('1')], 'Effet : x'),
  actionPlusMoins: rangee([mc('8'), sy('arrow'), sy('-'), ic('resources/plant'), sy('+'), ic('resources/heat')], 'Action : x')
};
const DOMES = rangee([mc('8'), sy('arrow'), ic('resources/plant', { production: true })], 'Action : Dépensez 8 M€ pour augmenter votre production de plantes de 1.',
  { vp: { kind: 'fixed', value: 1 }, title: { source: 'Bio-dômes', fr: 'Bio-dômes', coherent: true, short: '', reason: '', shortFlavor: '' }, description: texte('Le niveau d’oxygène doit être de 5% ou moins.'), flavor: texte('Ils abritent des espèces végétales modifiées pour maximiser leur potentiel'), body: [{ zone: 'effect', items: [mc('8'), sy('arrow'), ic('resources/plant', { production: true })] }] });

// Dans la page : ce que l'ambiance occupe (lignes, taille, bords, écart avec sa petite ligne).
const AMBIANCE = `(() => { const E = TMErgo, r = E.roles(), l = aLayers[r.flavor], ln = aLayers[r.line], b = E.textBounds(l); return { lignes: E.countLines(l), taille: l.height, tient: b.x >= 40 && b.x + b.w <= 786 && b.y + b.h <= 1060, ecartLigne: Math.round(l.y - ln.y), y: Math.round(l.y) }; })()`;

module.exports = [
  // 280 et 286 : la rangée garde l'ordre lu et son « = » ; le texte suit l'ordre des icônes.
  { nom: 'rangees-lues-dans-l-ordre', image: true, noeud: async page => page.evaluate(async lectures => {
    const E = TMErgo, out = {}, nom = l => blockList[l.iNum] ? blockList[l.iNum].src : l.type;
    const lire = () => { const rw = E.topRows()[0]; return { rangees: E.topRows().length, ordre: rw.left.map(nom).concat('[' + nom(rw.a) + ']', rw.right.map(nom)).join(' '), icones: rw.left.concat(rw.a, rw.right).map(l => [Math.round(l.x), Math.round(l.width), Math.round(l.height)].join('/')) }; };
    for (const k of Object.keys(lectures).reverse()) {
      TMImport.creer(lectures[k]); await T.pause(100); const o = out[k] = lire();
      E.harmonize(0); await T.pause(40); o.harmonise = lire().ordre; E.optimiserPlace(true); await T.pause(40); o.placeOptimisee = lire().ordre; const id = Object.keys(aLayers).find(i => aLayers[i].role === 'effect');
      o.imprime = aLayers[id].data; E.majTexte(id); o.texte = aLayers[id].data;
    }
    return out;
  }, LECTURES) },
  // 280 : au clic, le X passe devant ; 286 : « = » cliqué après une icône de la rangée y entre ; Prélude et corporation : pareil.
  { nom: 'x-devant-et-egal-au-clic', noeud: async page => page.evaluate(async lecture => {
    const E = TMErgo, out = {}, nom = l => blockList[l.iNum] ? blockList[l.iNum].src : l.type, rg = () => E.topRows().map(rw => rw.left.map(nom).concat('[' + nom(rw.a) + ']', rw.right.map(nom)).join(' ')), effet = () => (Object.values(aLayers).find(l => l && l.role === 'effect') || {}).data;
    await T.demarrer('blue_normal', { colon: true }); let c = T.trouver('misc/colon');
    T.deselectionner(); E.zone = { k: 'row', a: uidOf(aLayers[c]), s: 'L' }; addBlock(T.idx('tiles/greenery')); const f = T.trouver('tiles/greenery'); E.zone = null; T.selectionner(f); T.clic('tiles/empty'); T.selectionner(c); T.clic('misc/megacredit'); await T.pause(60); out.foretPuisXAuClic = [rg(), effet()];
    await T.demarrer('blue_normal', { colon: true }); c = T.trouver('misc/colon');
    T.selectionner(c); const p = T.clic('resources/plant'); T.selectionner(p); T.clic('misc/megacredit'); T.selectionner(p); T.clic('misc/equals'); await T.pause(60); out.egalAuClic = [rg(), effet()];
    for (const t of ['prelude', 'corporation']) { TMImport.creer(Object.assign({}, lecture, { layout: t, cardType: t, body: [{ zone: 'effect', items: lecture.body[0].items }] })); await T.pause(200); out[t] = rg(); }
    return out;
  }, LECTURES.contratEcologique) },
  // 284 et 285 : « − » court et proche du chiffre ; un montant positif n'a jamais de signe dans la pièce.
  { nom: 'moins-court-dans-la-piece', image: true, page: async () => {
    const E = TMErgo, d = [], vrai = CanvasRenderingContext2D.prototype.fillText; await T.demarrer('blue_normal', { colon: true });
    const c = T.trouver('misc/colon'); T.selectionner(c); const a = T.clic('misc/megacredit'); E.mcMettreNegIn(a); E.changeN(a, -3);
    T.deselectionner(); const b = T.clic('misc/megacredit'); E.mcMettreNegIn(b); E.changeN(b, -11); T.deselectionner(); const p = T.clic('misc/megacredit'); E.changeN(p, 6); await T.pause(60);
    CanvasRenderingContext2D.prototype.fillText = function (t) { if (/Prototype/.test(this.font)) d.push(String(t)); return vrai.apply(this, arguments); };
    try { drawProject(); } finally { CanvasRenderingContext2D.prototype.fillText = vrai; }
    T.deselectionner(); return { ecrits: d.filter(t => /\d/.test(t)).sort(), signes: [a, b, p].map(i => aLayers[i]._sm) };
  } },
  // 281, 282, 288, 292 à 295 : boutons de la zone à droite. Pour chacun : ce qui bouge, et rien d'autre.
  { nom: 'boutons-du-texte', noeud: async page => {
    await page.setViewportSize({ width: 1886, height: 900 }); await page.evaluate(() => localStorage.setItem('tm_zoom_auto', '1')); await poserIA(page); await serie(page);
    await page.evaluate(f => { TMImport.creer(f); return TMCartes.enregistrer(true); }, FICHES.mimetiques); await page.waitForTimeout(700);
    const out = {}, clic = async a => { await page.click('[data-zr="tx-' + a + '"]'); await page.waitForTimeout(60); };
    const choisir = async id => { await page.evaluate(i => T.selectionner(i), id); await page.waitForTimeout(600); return page.evaluate(() => [...document.querySelectorAll('[data-z="texte"] button')].map(x => x.textContent || x.getAttribute('aria-label'))); };
    // Différences entre deux états de la carte : { calque : champs changés }.
    const photo = () => page.evaluate(() => { const o = {}; T.ids().forEach(i => { const l = aLayers[i], f = l.type === 'text' ? TMErgo.frameRect(l) : null; o[i] = JSON.parse(JSON.stringify(Object.assign({}, l, { cadre: f, _ax: 0, _ay: 0, lignes: f ? TMErgo.countLines(l) : 0 }))); }); return o; });
    const diff = (a, b) => { const o = {}; Object.keys(b).forEach(i => { const c = [...new Set(Object.keys(a[i] || {}).concat(Object.keys(b[i])))].filter(k => JSON.stringify((a[i] || {})[k]) !== JSON.stringify(b[i][k])); if (c.length) o[b[i].role || b[i].type] = c.sort().join(' '); }); return o; };
    const roles = await page.evaluate(() => { const r = TMErgo.roles(); r.effect = T.ids().find(i => aLayers[i].role === 'effect'); return r; });
    for (const r of ['effect', 'description', 'flavor']) {
      const o = out[r] = { boutons: await choisir(roles[r]) };
      // Cadre poussé sur le côté, près des icônes : « Centrer » ne change que sa place (294).
      await page.evaluate(i => { const l = aLayers[i], f = TMErgo.frameRect(l); TMErgo.setFrame(l, { x: f.x + 20, y: f.y, w: 420, h: f.h }); TMErgo.fitFrame(l); l.x -= 37; drawProject(); }, roles[r]);
      let p = await photo(); await clic('centrer'); let q = await photo(); o.centrer = diff(p, q); o.milieu = q[roles[r]].cadre.x + q[roles[r]].cadre.w / 2; o.lignes = [p[roles[r]].lignes, q[roles[r]].lignes];
      for (const a of ['left', 'right', 'center']) { p = q; await clic(a); q = await photo(); o[a] = [diff(p, q), JSON.stringify(p[roles[r]].cadre) === JSON.stringify(q[roles[r]].cadre)]; }
      if (r !== 'flavor') { await page.evaluate(i => { aLayers[i].data = 'Texte tapé à la main'; }, roles[r]); p = await photo(); await clic('maj'); q = await photo(); o.maj = [diff(p, q), q[roles[r]].data]; }
    }
    out.titre = { boutons: await choisir(roles.title) }; await page.evaluate(i => { aLayers[i].x = 380; aLayers[i].y += 6; drawProject(); }, roles.title);
    let p = await photo(); await clic('centrer'); let q = await photo(); out.titre.centrer = [diff(p, q), q[roles.title].x];
    const libre = await page.evaluate(() => { TMErgo.deselectAll(); addTextBox('Une ligne à moi'); return T.dernier(); });
    out.libre = { boutons: await choisir(libre) }; await page.evaluate(i => { aLayers[i].x -= 60; }, libre);
    p = await photo(); await clic('plus'); await clic('plus'); await clic('plus'); q = await photo(); out.libre.plus = [q[libre].height, q[libre].cadre.y - p[libre].cadre.y]; await clic('moins'); out.libre.moins = (await photo())[libre].height; await clic('defaut'); out.libre.defaut = (await photo())[libre].height;
    p = await photo(); await page.selectOption('[data-zr-police]', 'times'); await page.waitForTimeout(60); q = await photo(); out.libre.police = [diff(p, q), q[libre].font]; p = q; await clic('centrer'); q = await photo(); out.libre.centrer = diff(p, q); p = q; await clic('right'); q = await photo(); out.libre.right = [diff(p, q), p[libre].cadre.x === q[libre].cadre.x];
    out.libre.panneau = await page.evaluate(() => ({ police: getComputedStyle(document.getElementById('pr-police')).display !== 'none', boutons: [...document.querySelectorAll('#ergo-auto-btns button')].map(b => b.textContent).filter(Boolean) }));
    await choisir(roles.effect); out.policeAilleurs = await page.evaluate(() => getComputedStyle(document.getElementById('pr-police')).display !== 'none');
    // 289 : plusieurs éléments : l'ensemble au milieu, places relatives et hauteurs gardées.
    const groupe = await page.evaluate(() => { const rw = TMErgo.topRows()[0], l = rw.left.concat(rw.a, rw.right), m = T.ids().filter(i => l.indexOf(aLayers[i]) >= 0 || aLayers[i].role === 'effect'); T.deselectionner(); m.forEach(i => { aLayers[i].x -= 50; aLayers[i]._man = true; }); document.getElementById('groupmode').checked = true; groupSelection = m; drawProject(); TMZone.maj(); return m; });
    await page.waitForTimeout(100); p = await photo(); out.groupe = { zone: await page.evaluate(() => document.querySelector('[data-z="texte"]').innerText.split('\\n')) }; await clic('centrer'); q = await photo();
    out.groupe.deplacements = [...new Set(groupe.map(i => q[i].x - p[i].x + ' / ' + (q[i].y - p[i].y)))]; out.groupe.milieu = await page.evaluate(() => { const b = groupBBox(); return Math.round(b.x + b.w / 2); });
    return out;
  } },
  // 283 : l'ambiance change de nombre de lignes : elle se cale et sa petite ligne la suit, sauf si elle a été déplacée à la main.
  { nom: 'ligne-d-ambiance', noeud: async page => page.evaluate(async ([f, lire]) => {
    const E = TMErgo, out = {}, etat = () => (0, eval)(lire); TMImport.creer(f); await T.pause(100); E.optimiserPlace(true); const r = E.roles();
    const taper = t => { T.selectionner(r.flavor); const c = document.getElementById('inputdata'); c.value = t; c.dispatchEvent(new Event('input', { bubbles: true })); };
    const LONG = 'Elles changent de costume à chaque génome croisé, et ne rendent jamais celui de la veille';
    out.depart = etat(); taper('Copieuses'); out.uneLigne = etat(); taper(LONG); out.longue = etat(); taper('Copieuses'); out.retour = etat();
    aLayers[r.line].y -= 100; const y = aLayers[r.line].y; taper(LONG); out.deplacee = { ligneImmobile: aLayers[r.line].y === y }; E.applyFlavor('Autre texte'); out.deplacee.apresProposition = aLayers[r.line].y === y;
    document.getElementById('ligne-adapter').click(); out.adaptee = etat();
    return out;
  }, [FICHES.mimetiques, AMBIANCE]) },
  // 287, 290 et 291 : quatre propositions, puis ▶ en demande une ; l'ambiance tient à chaque fois ; titres de la bande en majuscules.
  { nom: 'propositions-arretees-a-deux', image: true, noeud: async page => {
    // (La 3e association est écartée : titre officiel. La 4e passe en dernier.)
    const AMB = ['Chaque dôme est un morceau de printemps arraché au désert', 'Sous le verre, les fougères poussent plus vite que la peur, plus vite que la poussière, plus vite que nous', 'Ici, la rosée du matin est brevetée', 'Un printemps loué à la journée, livré sous cloche, avec garantie contre le gel et contre la nostalgie de la Terre, renouvelable chaque année', 'Court'];
    const { journal } = await poserIA(page, { ambiances: AMB }), out = {}; await serie(page);
    await page.evaluate(f => { TMImport.creer(f); return TMCartes.enregistrer(true); }, DOMES); await page.waitForTimeout(700); await page.evaluate(() => localStorage.setItem('tm_optim_avance_490', '4'));
    const pretes = n => page.waitForFunction(k => { const s = TMOptim.etat(); return s && !s._occupe && !s._applique && s.pos >= 0 && s.associations.filter(a => a.etat === 'prete').length >= k; }, n, { timeout: 40000 }).then(() => page.waitForTimeout(500));
    const nav = () => page.evaluate(() => { const p = document.getElementById('opt-panneau'), b = p.querySelector('[data-o="suiv"]'); return [p.querySelector('.opt-pos').textContent, b.disabled ? '▶ gris' : '▶', (p.querySelector('.opt-neuve') || { textContent: '' }).textContent.replace(/≈.*/, '').trim()]; });
    await page.click('[data-a="optimiser"]'); await pretes(2); out.debut = await nav();
    const dessins = () => journal.filter(x => /^image/.test(x)).length; out.vues = [];
    for (let i = 0; i < 4; i++) {
      out.vues.push([await page.evaluate(() => TMErgo.cardTexts().flavor), await page.evaluate(AMBIANCE), await page.evaluate(() => !!TMOptim.etat().ambianceLongue)]);
      if (i < 3) { await page.click('[data-o="suiv"]'); await page.waitForTimeout(150); await pretes(i + 2); await page.waitForTimeout(700); }   // point 720 : deux arrivent seules, les suivantes se demandent
    }
    await page.waitForTimeout(800); out.quatrieme = await nav(); out.dessins = dessins();
    await page.click('[data-o="prec"]'); await page.waitForTimeout(700); out.retour = await nav(); await page.click('[data-o="suiv"]'); await page.waitForTimeout(700);
    await page.click('[data-o="suiv"]'); await page.waitForTimeout(150); await pretes(5); await page.waitForTimeout(700); out.cinquieme = await nav(); out.dessinsEnsuite = dessins(); out.derniereAmbiance = await page.evaluate(AMBIANCE);
    out.bande = await page.evaluate(async () => { const id = TMCartes.courante(); await TMCartes.enregistrer(true); await TMSeries.majBande(); const f = await TMCartes.lire(id); return [document.querySelector('.lb-v.en-cours .lb-nom').textContent, !!f.titre]; });
    return out;
  } }
];
