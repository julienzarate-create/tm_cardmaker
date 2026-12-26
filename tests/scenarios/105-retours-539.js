// Points 539 à 577 (26 décembre 2026) : fausses alertes du journal, icônes non reconnues, suppression d'une série, pouces à côté de la carte, carte
// initiale, colonne repliée, « Harmoniser » d'une sélection, tailles et astérisque des colonies, Ère des Corporations. AUCUN appel réel.
'use strict';
const path = require('path');
const { ic, fiche, titre, texte, serie, poserIA, pretes, FICHES } = require('./80-optimiser.js').outils;
const { photo } = require('./96-retours-340.js').outils;
const CARTE_TEST = path.join(__dirname, '..', 'fichiers', 'carte-a-importer.jpg');
const carte = page => page.evaluate(async f => { TMImport.creer(f); await TMCartes.enregistrer(true); await T.pause(500); }, FICHES.mimetiques);
const COMETE = fiche({ cardType: 'red', cost: 21, title: titre('Comète'), tags: ['event'], description: texte('Augmentez la température de 1.'), body: [{ zone: 'body', items: [ic('globalparameters/temperature'), ic('resources/inexistante', { box: { left: 487, top: 646, right: 581, bottom: 717 } })] }],
  unknowns: [{ what: 'badge noir avec une étoile jaune', zone: 'tags', closest: 'tags/event', box: { left: 642, top: 60, right: 775, bottom: 157 } }, { what: 'logo violet', zone: 'extension', closest: '', box: { left: 10, top: 600, right: 60, bottom: 650 } }, { what: 'symbole sans place', zone: 'body', closest: 'x/y', box: { left: 0, top: 0, right: 0, bottom: 0 } }] });

module.exports = [
  // 540 : logo d'extension posé par la série : jamais un écart d'import, anciennes lignes comprises.
  { nom: 'journal-sans-logos-d-extension', noeud: async page => page.evaluate(async () => {
    await T.demarrer('green_normal'); hideStart(); T.clic('resources/plant'); T.deselectionner(); TMErgo.applyTitle('Essai'); TMErgo.extPoser('15_violet2'); TMErgo.extPoser('8_corpera'); await TMCartes.enregistrer(true); await T.pause(400);
    const lu = { boites: 0, fleches: 0, moins: {}, icones: { 'resources/plant': 1 } }, d = TMApprentissage.donnees(TMApprentissage.calquesIci()), out = { logos: d.calques.filter(c => /^icons_extensions/.test(c.cle || '')).length };
    out.ecarts = TMApprentissage.ecartsLecture(lu, d); lu.icones['resources/plant'] = 2; out.vraiEcart = TMApprentissage.ecartsLecture(lu, d);
    const id = TMCartes.courante(); await TMApprentissage.modifier(id, f => { f.ecartsImport = ['icône Prélude 2 : 0 sur l’original, 1 sur la carte importée', 'icône Plante : 2 sur l’original, 1 sur la carte importée']; f.fin = f.debut = Date.now(); f.differences = []; }); await TMApprentissage.ecrire();
    const z = await TMApprentissage.fabriquer(), t = z.fichiers.filter(f => /txt|json/.test(f.nom)).map(f => typeof f.octets === 'string' ? f.octets : new TextDecoder().decode(f.octets)).join('\n'); out.export = [/icône Prélude 2 : 0/.test(t), /icône Plante : 2/.test(t)]; return out;
  }) },
  // 547 et 567 : gardées en silence, une seule fois, avec l'élément qui ressemble ; un clic = un ZIP. Le logo d'extension n'y est pas.
  { nom: 'icones-non-reconnues', noeud: async page => {
    const b64 = require('fs').readFileSync(CARTE_TEST).toString('base64'), out = {};
    const importer = () => page.evaluate(async ([f, u]) => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); await TMImport.creer(f, c); await T.pause(700); }, [COMETE, 'data:image/jpeg;base64,' + b64]);
    const lire = () => page.evaluate(async () => (await TMIconesInconnues.liste()).map(e => [e.n, e.quoi, e.zone, e.proche, e.carte, /^data:image\/png/.test(e.img), /^data:image\/jpeg/.test(e.imageCarte)]).sort((a, b) => a[0] - b[0]));
    await importer(); out.gardees = await lire(); await importer(); out.deuxiemeImport = (await lire()).length;
    out.rienSurLaCarte = await page.evaluate(() => Object.values(aLayers).filter(l => l._inconnu).length); await page.waitForTimeout(300);
    await page.click('#serie-bandeau .ii-open'); await page.waitForSelector('.ii-row'); out.boutons = await page.evaluate(() => [...document.querySelectorAll('.ii-bar .btn')].map(b => b.textContent)); out.ligne = await page.evaluate(() => [...document.querySelectorAll('.ii-row .ii-t')].map(b => b.innerText).filter(t => /étoile/.test(t))[0].split('\n')[2]);
    await page.evaluate(() => { const z = TMCartes.zip; TMCartes.zip = f => { window.__f = f; return z(f); }; }); await page.click('#ii-zip');
    out.zip = await page.evaluate(() => __f.map(x => x.nom)); return out;
  } },
  // 568 : « il manque un élément » : une deuxième demande ; le cube est posé au centre de la tuile.
  { nom: 'composition-insistante', noeud: async page => {
    let n = 0; const out = {};
    await page.route(/api\.openai\.com/, r => {
      const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }; if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 200, headers: h });
      const u = r.request().postData(); n++; if (n === 2) out.insiste = /décompose cet élément manquant/.test(u);
      const o = { texte: 'x', icone: 'une colonie', dessin: 'x', proposition: 'y', possible: n > 1, manque: n > 1 ? '' : 'cube sur colonie', elements: n > 1 ? [{ cle: 'tiles/colony', nombre: 1, dessus: false, taille: 1 }, { cle: 'custom_assets/cube_argent', nombre: 1, dessus: true, taille: 0.45 }] : [] };
      return r.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify({ choices: [{ message: { content: JSON.stringify(o) } }], usage: { prompt_tokens: 1, completion_tokens: 1 } }) });
    });
    await page.evaluate(async () => { localStorage.setItem('tm_openai_key', 'cle'); await T.demarrer('green_normal'); hideStart(); T.clic('resources/plant'); T.deselectionner(); TMErgo.applyTitle('Essai'); const d = document.createElement('div'); d.id = 'essai-ic'; d.style.cssText = 'position:fixed;left:0;top:0;z-index:9999;background:#222'; d.innerHTML = TMIcone.section({}, 'essai'); document.body.appendChild(d); TMIcone.brancher(d); });
    await page.click('#essai-ic [data-ic-force]'); await page.waitForSelector('#essai-ic [data-ic-pose]', { timeout: 8000 }); out.demandes = n; await page.click('#essai-ic [data-ic-pose]');
    out.pose = await page.evaluate(() => { const t = aLayers[T.trouver('tiles/colony')], c = aLayers[T.trouver('custom_assets/cube_argent')]; return { hauteur: c.height, centre: [Math.abs(t.x + t.width / 2 - c.x - c.width / 2) <= 1, Math.abs(t.y + t.height / 2 - c.y - c.height / 2) <= 1] }; }); return out;
  } },
  // 562 et 564 : nombre de cartes ; alerte, sauvegarde en un dossier, suppression simple ; sans sauvegarde : deuxième confirmation.
  { nom: 'supprimer-une-serie', noeud: async page => {
    const out = {};
    await page.evaluate(async () => {
      localStorage.setItem('tm_coche_suivante', '0'); hideStart(); const r = await navigator.storage.getDirectory(); window.showDirectoryPicker = async () => { window.__choix = (window.__choix || 0) + 1; return r.getDirectoryHandle('Sauvegarde', { create: true }); };
      const D = await r.getDirectoryHandle('Sauvegarde', { create: true }); window.__fichiers = async () => { const l = []; for await (const k of D.keys()) l.push(k); return l.sort(); };
      FileSystemHandle.prototype.queryPermission = FileSystemHandle.prototype.requestPermission = async () => 'granted';
      for (const [nom, code, cartes] of [['Bio', 'B', ['Un', 'Deux']], ['Eau', 'E', ['Trois']], ['Vide', 'V', []]]) {
        const s = await TMCartes.ajouterSerie({ nom, code }); if (cartes.length) TMCartes.activerSerie(s.id);
        for (const t of cartes) { TMNum.choisirSerie(code); await T.demarrer('green_normal'); hideStart(); T.clic('resources/plant'); T.deselectionner(); TMErgo.applyTitle(t); await TMCartes.enregistrer(true); TMNum.changeNumero(String(cartes.indexOf(t) + 1)); await TMCartes.enregistrer(true); await T.pause(200); }
      }
    });
    const ouvrir = async () => { await page.evaluate(() => TMSeries.ouvrir('liste')); await page.waitForSelector('[data-suppr]'); }, reste = () => page.evaluate(async () => (await TMCartes.liste()).map(c => c.titre).sort());
    const alerte = () => page.evaluate(() => { const a = document.querySelector('.lot-alerte'); return a && [a.querySelector('b').textContent, a.querySelector('p').textContent.replace(/\s+/g, ' ')].concat([...a.querySelectorAll('button')].map(b => b.textContent)); });
    await ouvrir(); out.nombres = await page.evaluate(() => [...document.querySelectorAll('.lot-ligne')].map(b => b.querySelector('b').textContent + ' : ' + b.querySelector('.lot-nb').textContent));
    await page.click('[data-suppr] >> nth=0'); await page.waitForSelector('.lot-alerte'); out.alerte = await alerte(); await photo(page, 'alerte');
    await page.click('[data-sauver]'); await page.waitForTimeout(4000); await photo(page, 'sauver'); await page.waitForFunction(() => /✓/.test((document.querySelector('.lot-alerte') || {}).textContent || ''), null, { timeout: 15000 });
    out.sauvee = { alerte: await alerte(), fichiers: await page.evaluate(() => __fichiers()), dossiersDemandes: await page.evaluate(() => __choix) };
    await page.click('[data-suppr-oui]'); await page.waitForFunction(() => document.querySelectorAll('[data-suppr]').length === 2, null, { timeout: 8000 }); out.apres = { cartes: await reste(), nombres: await page.evaluate(() => document.querySelectorAll('.lot-ligne').length) };
    // Sans sauvegarde, et la carte ouverte en fait partie.
    await page.click('[data-suppr] >> nth=0'); await page.waitForSelector('.lot-alerte'); await page.evaluate(() => { TMDialogue.confirmer = t => { window.__q = t; return Promise.resolve(!!window.__oui); }; }); await page.click('[data-suppr-oui]'); await page.waitForTimeout(500);
    out.refus = [await page.evaluate(() => __q), await reste()]; await page.evaluate(() => { window.__oui = true; }); await page.click('[data-suppr-oui]'); await page.waitForTimeout(900); out.sansSauvegarde = [await reste(), await page.evaluate(() => TMNum.etat().serie)];
    return out;
  } },
  // 553, 573, 575 : un seul bouton, choix gardé d'une carte à l'autre, aucune colonne repliée. 565 : pouces à côté de la carte. 574 : fine bande.
  { nom: 'carte-initiale-pouces-et-colonne', noeud: async page => {
    await page.setViewportSize({ width: 1920, height: 950 }); await page.evaluate(() => localStorage.setItem('tm_zoom_auto', '1')); await poserIA(page); const out = {}; await serie(page); await carte(page);
    await page.click('[data-a="optimiser"]'); await pretes(page, 1); await page.waitForTimeout(500);
    const lire = () => page.evaluate(() => { const v = i => { const e = document.getElementById(i); return !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0; }; return { initiale: v('opt-original'), gauche: v('mySidebar'), calques: !document.body.classList.contains('tm-calques-plies'), bouton: document.querySelector('[data-o="vue"]').textContent, miniBarre: v('mini-barre') }; });
    const places = () => page.evaluate(() => { const c = document.getElementById('cmcanvas').getBoundingClientRect(), z = document.getElementById('zone-rapide'), zr = z.classList.contains('cache') ? null : z.getBoundingClientRect(), d = document.getElementById('layer-panel').getBoundingClientRect(); return [...document.querySelectorAll('#pouces-carte > div')].map(e => { const r = e.getBoundingClientRect(), y = (r.top + r.height / 2 - c.top) / c.height; return e.getAttribute('data-p') + ' : ' + (r.left >= c.right && (!zr || r.right <= zr.left) && r.right <= d.left ? 'à droite de la carte' : 'mal placé') + ', ' + (y < 0.25 ? 'en haut' : y < 0.72 ? 'au milieu' : 'en bas'); }); });
    out.depart = await lire(); out.pouces = await places(); out.dansLePanneau = await page.evaluate(() => document.querySelectorAll('#opt-panneau .tm-pouce, .zr-style .tm-pouce').length); await photo(page, 'pouces');
    await page.click('[data-o="vue"]'); await page.waitForTimeout(500); out.masquee = await lire(); out.poucesSansInitiale = await places();
    await page.click('#opt-valider'); await page.waitForTimeout(1500); out.validee = await lire(); await page.click('[data-o="vue"]'); await page.waitForTimeout(300); out.remise = await lire();
    await page.click('#pli-gauche'); await page.waitForTimeout(500); out.pliee = await lire(); await photo(page, 'pliee');
    out.annuler = await page.evaluate(async () => { const m = document.getElementById('mini-undo'), g = document.getElementById('btn-undo'), av = undoIndex; T.clic('resources/steel'); saveToHistory(); const actif = !m.disabled && m.disabled === g.disabled, i = undoIndex; m.click(); return [actif, undoIndex < i, document.getElementById('mini-redo').disabled]; });
    out.bandeLibre = await page.evaluate(() => { const m = document.getElementById('mini-barre').getBoundingClientRect(), b = document.getElementById('serie-bandeau').getBoundingClientRect(); return m.right <= b.left; });
    await page.click('#mini-barre button >> nth=0'); await page.waitForTimeout(300); out.accueil = await page.evaluate(() => getComputedStyle(document.getElementById('start-screen')).display !== 'none'); return out;
  } },
  // 569 : seulement la taille des icônes choisies ; le cube suit sa tuile ; rien d'autre ne bouge. 570, 576, 577 : tailles et astérisque.
  { nom: 'harmoniser-une-selection', image: true, noeud: async page => page.evaluate(async () => {
    await T.demarrer('green_normal'); hideStart(); const out = {}, P = [[300, 760], [470, 760], [600, 860]].map(p => T.deposer('tiles/colony', p[0], p[1])), cube = T.deposer('custom_assets/cube_argent', 0, 0); TMErgo.applyTitle('Trois colonies'); TMErgo.applyFlavor('Une de trop');
    P.forEach((id, i) => { const l = aLayers[id]; l._auto = false; l._man = true; l.x = [220, 420, 580][i]; l.y = [700, 700, 830][i]; });
    const b = aLayers[P[1]], pct = id => TMErgo.nativePct(aLayers[id]); b.width = Math.round(b.width * 0.7); b.height = Math.round(b.height * 0.7); b._gW = b.width; b._gH = b.height;
    const c = aLayers[cube]; c.width = 30; c.height = 30; c._auto = false; c.x = Math.round(b.x + b.width / 2 - 15); c.y = Math.round(b.y + b.height / 2 - 15);
    const autres = () => JSON.stringify(Object.keys(aLayers).filter(id => [P[0], P[1], cube].indexOf(id) < 0).map(id => { const l = aLayers[id]; return [l.x, l.y, l.width, l.height, l.data]; }));
    out.avant = P.map(pct); const av = autres(), centre = [b.x + b.width / 2, b.y + b.height / 2]; T.deselectionner(); groupSelection = [P[0], P[1], cube]; TMErgo.harmonize(0); await T.pause(80);
    out.apres = P.map(pct); out.resteIntact = autres() === av; out.cube = [c.width, Math.abs(c.x + c.width / 2 - b.x - b.width / 2) <= 2, Math.abs(c.y + c.height / 2 - b.y - b.height / 2) <= 2]; out.surPlace = Math.abs(b.x + b.width / 2 - centre[0]) <= 1 && Math.abs(b.y + b.height / 2 - centre[1]) <= 1;
    const taille = b.height; TMErgo.harmonize(0); out.encore = b.height === taille; T.deselectionner();
    // Astérisque dans le rectangle de l'image en triangle ; à côté d'une icône carrée.
    const ast = async cle => { await T.demarrer('green_normal'); const id = T.clic(cle); TMErgo.toggleAst(id); T.deselectionner(); await T.pause(50); const l = aLayers[id], a = Object.values(aLayers).filter(x => x._ast)[0]; const p = a.width * 40 / 193; return { taille: [l.width, l.height], dedans: a.x + a.width - p <= l.x + l.width + 1 && a.x + p >= l.x && a.y + p >= l.y - 1 }; };
    for (const k of ['tiles/colony', 'tiles/trade', 'tiles/colony_plus1', 'resources/plant', 'tiles/merchant_fleet']) out[k] = await ast(k);
    return out;
  }) },
  // 539 : l'Ère des Corporations se décoche comme les autres. 571 et 572 : flotte marchande. 561 : le numéro seul.
  { nom: 'reference-valeurs-et-numero', noeud: async page => page.evaluate(async () => {
    await T.demarrer('green_normal'); hideStart(); const out = {}, r = () => TMBalance.similar({ kind: 'automated', cost: 10, tags: ['science'], requirement: { kind: 'none' }, items: [{ key: 'card', qty: 2 }] }, 999, '');
    const nb = l => ({ total: l.length, base: l.filter(o => o.c.m === 'Base' && !o.c.e).length, ere: l.filter(o => o.c.e).length }), cocher = (n, v) => { const c = document.querySelector('[data-ref-boite="' + n + '"]'); c.checked = v; c.onchange(); };
    out.cases = [...document.querySelectorAll('#reference-section label')].map(l => l.textContent.trim() + (l.querySelector('input').checked ? ' ✓' : '')); out.tout = nb(r()); cocher('Ère des Corporations', false); out.sansEre = nb(r()); cocher('Base', false); out.sansBase = nb(r()); cocher('Base', true); cocher('Ère des Corporations', true); out.remis = nb(r()); out.memoire = localStorage.getItem('tm_reference_sans');
    T.clic('tiles/merchant_fleet'); T.deselectionner(); out.texte = T.textes().description || TMErgo.cardTexts().description; out.valeurs = TMBalance.compute({ kind: 'automated', cost: 5, tags: [], requirement: { kind: 'none' }, items: [{ key: 'trade_fleet', qty: 1 }, { key: 'free_trade', qty: 1 }] }, null, null).lines;
    TMNum.changeSerie('CE'); TMNum.changeNumero('3'); TMErgo.applyTitle('Essai'); out.deux = [TMNum.caseTexte(), TMNum.nomFichier()]; TMNum.changeSerie('B'); out.une = [TMNum.caseTexte(), TMNum.nomFichier()]; return out;
  }) }
];
