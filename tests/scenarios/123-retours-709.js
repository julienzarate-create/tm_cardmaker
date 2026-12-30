// Points 709, 711 et 712 (30 décembre 2026) : lettre dans le numéro de la carte, retours à la ligne tapés à la main jamais perdus, mode
// « Fidèle à l'original » de l'optimisation. AUCUN appel réel.
'use strict';
const AIDES = require('./20-editeur.js').AIDES, aides = page => page.evaluate(a => { (0, eval)('(' + a + ')')(); }, AIDES);
const { CARTE_TEST, poserIA, serie, pretes } = require('./80-optimiser.js').outils;
const taper = async (page, v) => { await page.evaluate(() => { const v = document.getElementById('num-verrou'), n = document.getElementById('num-numero'); if (n.readOnly) v.click(); }); await page.evaluate(v => { const n = document.getElementById('num-numero'); n.value = v; n.dispatchEvent(new Event('change')); n.blur(); }, v); await page.waitForTimeout(100); };
const vuNumero = page => page.evaluate(() => { TMNum.majChamps(); return { champ: document.getElementById('num-numero').value, case: TMNum.caseTexte(), fichier: TMNum.nomFichier('RAW'), tete: TMNum.tete() }; });
const attendre = (page, f, a) => page.waitForFunction(f, a, { timeout: 20000 });

module.exports = [
  { nom: 'lettre-dans-le-numero', image: true, noeud: async page => {
    const out = {}; await aides(page); await serie(page);
    for (const [v, t] of [['X71', 'Parc'], ['210', 'Digue'], ['3', 'Mare']]) {
      await page.evaluate(async t => { await T.demarrer('green_normal'); hideStart(); T.clic('resources/plant'); TMErgo.applyTitle(t); TMNum.choisirSerie('B'); TMNum.nouvelleCarte(true); T.deselectionner(); }, t);
      await taper(page, v); out[v] = await vuNumero(page);
      await page.evaluate(async () => { saveToHistory(); autoSaveImmediately(); await TMCartes.enregistrer(true); });
    }
    out.saisies = {}; for (const v of ['x7', 'X 12', 'AB71', '']) { await taper(page, v); out.saisies[v] = (await vuNumero(page)).case; }
    await taper(page, '3'); await page.evaluate(async () => { autoSaveImmediately(); await TMCartes.enregistrer(true); await TMSeries.majBande(); });
    const bande = () => page.evaluate(() => [...document.querySelectorAll('#lot-bande .lb-v[data-id]')].map(v => v.title.split(' (')[0]));
    out.bande = await bande();
    const ouvrir = t => page.evaluate(async t => { const c = (await TMSeries.cartesDeLaSerie('B')).filter(c => c.titre.toLowerCase() === t)[0]; await TMSeries.construire(c.id); await T.pause(200); }, t);
    await ouvrir('parc'); out.rouverte = await vuNumero(page);
    // La lettre suit la carte quand la série est renumérotée ; une nouvelle carte n'en a pas.
    await page.evaluate(async () => { await TMCartes.renumeroter((await TMSeries.cartesDeLaSerie('B')).map(c => c.id)); await TMSeries.majBande(); });
    await ouvrir('digue'); await ouvrir('parc'); out.renumerotee = await vuNumero(page); out.bandeApres = await bande();
    // Aller-retour par le RAW (tête du fichier), puis une ancienne tête sans lettre.
    out.raw = await page.evaluate(async () => { const s = JSON.parse(lastAutoSave); resetProject(false); loadFrom(JSON.parse(JSON.stringify(s)), false); const a = TMNum.caseTexte(); delete s[0].numLettre; resetProject(false); loadFrom(s, false); return [a, TMNum.caseTexte()]; });
    await page.evaluate(() => TMNum.nouvelleCarte(true)); out.nouvelle = (await vuNumero(page)).case;
    await taper(page, 'X71'); await page.evaluate(() => { T.deselectionner(); drawProject(); }); return out;
  } },
  // Une vraie saisie (double-clic, Entrée) ; puis tout ce qui effaçait les retours.
  { nom: 'retours-a-la-ligne-gardes', image: true, noeud: async page => {
    const out = {}; await aides(page); await page.setViewportSize({ width: 1700, height: 1050 });
    const lire = () => page.evaluate(() => { const r = TMErgo.roles(), f = i => i && aLayers[i] ? aLayers[i].data : null, e = T.ids().filter(i => /^effect/.test(aLayers[i].role || ''))[0]; return { description: f(r.description), effet: f(e), ambiance: f(r.flavor) }; });
    // Coupe le texte devant le mot donné, comme au clavier.
    const couper = (quoi, mot) => page.evaluate(async ([quoi, mot]) => {
      const r = TMErgo.roles(), id = quoi === 'effet' ? T.ids().filter(i => /^effect/.test(aLayers[i].role || ''))[0] : r[quoi];
      TMErgo.ouvrirTexteSurCarte(id); const ed = document.getElementById('tx-edit'), w = document.createTreeWalker(ed, 4), rg = document.createRange(); let n, i = -1;
      while ((n = w.nextNode())) { i = n.data.indexOf(mot); if (i > 0) break; } if (!n) throw new Error('mot absent : ' + mot + ' / ' + ed.textContent);
      rg.setStart(n, i - 1); rg.setEnd(n, i); const s = getSelection(); s.removeAllRanges(); s.addRange(rg);
    }, [quoi, mot]).then(() => page.keyboard.press('Enter')).then(() => page.waitForTimeout(200)).then(() => page.keyboard.press('Escape')).then(() => page.waitForTimeout(400));
    await page.evaluate(async () => { await T.demarrer('blue_normal', { arrow: true }); hideStart(); const a = T.ancre('arrow'); T.gaucheDe(a, 'resources/power'); T.droiteDe(a, 'resources/card'); T.deselectionner(); T.clic('resources/plant'); T.deselectionner(); T.clic('resources/steel'); T.deselectionner(); T.habiller(12, 'Bosquet', 'Rien ne se perd et tout pousse encore'); T.deselectionner(); });
    out.depart = await lire();
    await couper('description', 'plante'); await couper('effet', 'pour'); await couper('flavor', 'tout'); out.tapes = await lire();
    const etape = async (nom, f) => { await page.evaluate(f); await page.waitForTimeout(500); const l = await lire(); out[nom] = JSON.stringify(l) === JSON.stringify(out.tapes) ? 'identique' : l; };
    await etape('textes relus', () => { TMErgo.refreshTexts(); drawProject(); });
    await etape('icône déplacée', () => { const i = T.trouver('resources/plant'), c = T.centre(i); T.glisser ? T.glisser(i, c.x + 40, c.y + 10) : (aLayers[i].x += 40); TMErgo.refreshTexts(); drawProject(); });
    await etape('texte redimensionné', () => { const d = aLayers[TMErgo.roles().description]; TMErgo.setFrame(d, { x: 330, y: 850, w: 330, h: 150 }); TMErgo.autoDescription(null, true); drawProject(); });
    await etape('optimiser la place', () => { TMErgo.optimiserPlace(true); });
    await etape('optimiser la place, 2e fois', () => { TMErgo.optimiserPlace(true); });
    // Retour DÉPLACÉ : même nombre de lignes, il était oublié.
    const deplacer = (quoi, t) => page.evaluate(([quoi, t]) => { const id = TMErgo.roles()[quoi]; T.selectionner(id); const i = document.getElementById('inputdata'); i.value = t; updateValue(i); }, [quoi, t]);
    await deplacer('flavor', 'Rien ne se perd et tout\npousse encore'); out.tapes = await lire();
    await etape('retour déplacé puis optimisé', () => { T.deselectionner(); TMErgo.optimiserPlace(true); });
    await etape('enregistrée et rouverte', async () => { saveToHistory(); autoSaveImmediately(); const s = JSON.parse(lastAutoSave); resetProject(false); loadFrom(s, false); await T.pause(300); TMErgo.refreshTexts(); TMErgo.optimiserPlace(true); });
    // Le texte change vraiment (une icône de plus) : les retours restent entre les mêmes mots.
    await page.evaluate(() => { const p = T.trouver('resources/plant'); TMErgo.changeN(p, 2); TMErgo.refreshTexts(); T.deselectionner(); drawProject(); }); await page.waitForTimeout(400); out.iconeChangee = await lire();
    out.miseAJour = await page.evaluate(() => { const d = TMErgo.roles().description; TMErgo.majTexte(d); return aLayers[d].data; });
    // Retours enlevés à la main : ils ne reviennent pas.
    await deplacer('description', out.miseAJour.replace(/\s*\n\s*/g, ' ')); await page.evaluate(() => { T.deselectionner(); TMErgo.optimiserPlace(true); }); out.enleves = (await lire()).description;
    // Report d'un retour quand un mot voisin change.
    out.reports = await page.evaluate(() => [['Gagnez 2 plantes.\nPiochez 1 carte.', 'Gagnez 3 plantes. Piochez 1 carte.'], ['Gagnez 2\nplantes.', 'Gagnez 3 plantes.'], ['Gagnez 2 plantes\net 1 acier.', 'Gagnez 2 plantes et 3 titanes.'], ['Un\ndeux.', 'Tout autre texte.']].map(x => TMErgo.avecSauts({ data: x[0], _sautsMain: true }, x[1])));
    return out;
  } },
  { nom: 'mode-fidele-a-l-original', noeud: async page => {
    const dessin = { bon: false, avis: 'x', titre: 'Autre titre', reference: false, titreGarde: false, ambiance: 'Le dessin d’origine raconte déjà tout', ambianceGardee: false, synthese: 'La colonie se déguise.' };
    const { retouches, demandes, journal } = await poserIA(page, { dessin }), out = {}; await serie(page); let consigne = '';
    page.on('request', r => { if (/chat\/completions|responses/.test(r.url()) && /associations/.test(r.postData() || '')) consigne = r.postData(); });
    const mode = () => page.evaluate(() => document.querySelector('.opt-mode').textContent);
    out.depart = await mode(); await page.click('[data-a="optimiser-mode"]'); out.onglet = await page.evaluate(() => [document.getElementById('tab-optim').className, document.getElementById('stab-optim').offsetHeight > 100, document.getElementById('stab-params').offsetHeight]);
    await page.click('#optim-mode input[value="fidele"]'); await page.evaluate(() => closeSettings()); await page.waitForTimeout(300);
    out.choisi = [await mode(), await page.evaluate(() => { const c = document.querySelector('[data-opt-case="titre"]'); return [c.checked, c.disabled, localStorage.getItem('tm_optim_cases')]; })];
    const [choix] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-a="optimiser-ajout"]')]); await choix.setFiles(CARTE_TEST);
    await attendre(page, () => { const s = TMOptim.etat(); return s && !s._occupe && s.associations.filter(a => a.etat === 'prete').length >= 3; }); await page.waitForTimeout(500);
    const lire = () => page.evaluate(() => { const s = TMOptim.etat(), l = TMErgo.artLayer(), t = TMErgo.cardTexts(); return { position: s.pos, titre: t.title, ambiance: t.flavor, origine: !!(l && l._origine), brouillon: !!(l && l._brouillon), idee: l && l._artIdea || '' }; });
    out.avant = await lire(); out.propositions = await page.evaluate(() => TMOptim.etat().associations.map(a => [a.titre, a.titreGarde, !!a.image.fidele, a.image.q || '', a.etat]));
    out.dit = await page.evaluate(() => (document.querySelector('.opt-neuve') || {}).textContent);
    out.retouches = retouches.map(r => [r.quality, r.size, /Repaint this exact card illustration/.test(r.prompt), r.model]);
    out.consigne = [/CARTE REPRISE D’UN ORIGINAL/.test(consigne), /l’auteur garde son titre d’origine/.test(consigne)];
    await page.click('[data-o="suiv"]'); await attendre(page, () => TMOptim.etat().pos === 0 && !TMOptim.etat()._applique); out.premiere = await lire();
    await page.click('[data-o="suiv"]'); await attendre(page, () => TMOptim.etat().pos === 1 && !TMOptim.etat()._applique); out.deuxieme = await lire();
    await page.click('[data-o="original"]'); await attendre(page, () => TMOptim.etat().pos === -1 && !TMOptim.etat()._applique); out.original = await lire();
    out.imagesDessinees = demandes.filter(d => /generations/.test(d)).length >= 2;
    // Retour au mode créatif : la case « Titre » reprend son réglage.
    await page.evaluate(() => { openSettings(); switchSettingsTab('optim'); }); await page.click('#optim-mode input[value="creatif"]'); await page.evaluate(() => closeSettings()); await page.waitForTimeout(300);
    out.creatif = [await mode(), await page.evaluate(() => { const c = document.querySelector('[data-opt-case="titre"]'); return [c.checked, c.disabled]; })]; return out;
  } },
  // OpenAI refuse de redessiner l'image : l'originale, agrandie, prend sa place. Le site le dit.
  { nom: 'mode-fidele-image-refusee', noeud: async page => {
    await poserIA(page); await serie(page); await page.evaluate(() => { localStorage.setItem('tm_optim_mode', 'fidele'); localStorage.setItem('tm_optim_avance_490', '0'); TMAtelier.agrandirEntiere = u => Promise.resolve({ url: u, f: 1 }); });
    await page.route(/images\/edits/, r => r.request().method() === 'OPTIONS' ? r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } }) : r.fulfill({ status: 400, headers: { 'access-control-allow-origin': '*' }, json: { error: { message: 'Your request was rejected by the safety system.' } } }));
    const [choix] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-a="optimiser-ajout"]')]); await choix.setFiles(CARTE_TEST);
    await attendre(page, () => { const s = TMOptim.etat(); return s && !s._occupe && s.associations.some(a => a.etat === 'prete'); }); await page.click('[data-o="suiv"]'); await attendre(page, () => TMOptim.etat().pos === 0 && !TMOptim.etat()._applique);
    return page.evaluate(() => { const a = TMOptim.etat().associations[0]; return { titreGarde: a.titreGarde, conservee: a.image.conservee, fidele: !!a.image.fidele, erreur: TMOptim.etat().erreur, dit: [...document.querySelectorAll('#opt-panneau .opt-img')].map(x => x.textContent.trim()) }; });
  } }
];
