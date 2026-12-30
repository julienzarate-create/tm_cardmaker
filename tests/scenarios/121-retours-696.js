// Points 696 à 707 (30 décembre 2026) : vignettes de série, clarté du texte, pastille qui suit le clic, « − Océan », Œil, flèche noire, cubes,
// Marqueur premier joueur, consignes des titres et des images. AUCUN appel réel.
'use strict';
const AIDES = require('./20-editeur.js').AIDES, aides = page => page.evaluate(a => { (0, eval)('(' + a + ')')(); }, AIDES);
const { photo } = require('./96-retours-340.js').outils, { serie } = require('./80-optimiser.js').outils;

module.exports = [
  // 703 à 707 : tailles, phrases, et rien au barème pour l'Œil et la flèche noire.
  { nom: 'nouveaux-elements-et-ocean', image: true, noeud: async page => aides(page).then(() => page.evaluate(async () => {
    const out = {}, lire = () => { TMErgo.refreshTexts(); return T.textes(); }, taille = id => [Math.round(aLayers[id].width), Math.round(aLayers[id].height)];
    const cles = ['misc/eye', 'misc/arrow', 'misc/arrow_black', 'misc/first_player', 'misc/first_player_marker', 'custom_assets/cube_blanc', 'custom_assets/cube_blanc_3d', 'custom_assets/cube_gris', 'custom_assets/cube_multicolore', 'custom_assets/cube_bleu'];
    out.elements = {}; for (const c of cles) { await T.demarrer('green_normal'); const id = T.deposer(c, 400, 860), f = Catalogue.fiche(c); out.elements[c] = [f.fr || f.text, taille(id), lire().description, TMErgo.balanceInput().r.items]; }
    out.ocean = {}; for (const n of [1, 2]) { await T.demarrer('green_normal'); const id = T.clic('tiles/ocean'); if (n > 1) TMErgo.changeN(id, 1); TMErgo.toggleSm(id, 'neg'); out.ocean[n] = lire().description; }
    await T.demarrer('blue_normal', { arrow: true }); const a = T.ancre('arrow'); if (a) { const o = T.gaucheDe(a, 'tiles/ocean'); TMErgo.toggleSm(o, 'neg'); T.droiteDe(a, 'resources/plant'); out.oceanAction = lire().effects; }
    await T.demarrer('green_normal'); T.deposer('misc/eye', 250, 800); T.deposer('misc/megacredit', 400, 800); T.deposer('misc/arrow_black', 550, 800); T.deposer('misc/first_player_marker', 200, 930);
    let x = 330; for (const c of cles.slice(5)) { T.deposer(c, x, 930); x += 105; }
    await T.attendreImages(); T.deselectionner(); drawProject(); return out;
  })) },
  // 700 : clic sur une zone vide ou un élément ; titre et coût : rien ; nouvelle carte : la pastille choisie à la main revient.
  { nom: 'pastille-suit-le-clic', noeud: async page => {
    await aides(page); await page.setViewportSize({ width: 1700, height: 1000 }); const out = {};
    await page.evaluate(async () => {
      await T.demarrer('green_normal', { vp: true }); hideStart(); const q = T.clic('requisites/min_medium'), c = T.centre(q); T.deposer('globalparameters/oxygen', c.x, c.y); T.deselectionner(); T.clic('tags/plant'); T.deposer('resources/plant', 400, 860); T.habiller(12, 'Bosquet'); T.deselectionner(); await T.attendreImages(); drawProject();
    });
    const actif = () => page.evaluate(() => [...document.querySelectorAll('.tag-mode-btn.on:not(.click-mode-btn)')].map(x => x.textContent.trim()).join('/'));
    const cliquer = async (x, y) => { const p = await page.evaluate(([x, y]) => { const c = document.getElementById('cmcanvas'), r = c.getBoundingClientRect(), b = aLayers.dragdropdiv0; return [r.left + x * r.width / b.width, r.top + y * r.height / b.height]; }, [x, y]); await page.mouse.click(p[0], p[1]); await page.waitForTimeout(350); };
    const milieu = c => page.evaluate(c => { const i = c === 'titre' ? TMErgo.roles().title : c === 'pv' ? T.ids().find(i => aLayers[i].type === 'block' && blockList[aLayers[i].iNum].putUnder === 'VPs') : T.trouver(c), l = aLayers[i]; return [l.x + l.width / 2, l.y + l.height / 2]; }, c);
    out.depart = await actif();
    await cliquer(400, 960); out.bas = await actif(); out.badgeDansLeTexte = await page.evaluate(() => { const id = T.clic('tags/science'); return aLayers[id].y > 600; });
    await page.evaluate(() => T.deselectionner());
    await cliquer(...await milieu('globalparameters/oxygen')); out.prerequis = await actif();
    await cliquer(...await milieu('tags/plant')); out.badge = await actif();
    await cliquer(...await milieu('pv')); out.pv = await actif();
    await cliquer(...await milieu('titre')); out.titre = await actif();
    await cliquer(400, 960); out.texte = await actif(); out.garde = await page.evaluate(() => localStorage.getItem('tm_tagmode'));
    await page.evaluate(() => T.demarrer('green_normal')); out.nouvelleCarte = await actif();
    await page.evaluate(() => TMErgo.setTagMode('req')); await cliquer(400, 960); await page.evaluate(() => T.demarrer('green_normal')); out.choisieALaMain = [await actif(), await page.evaluate(() => localStorage.getItem('tm_tagmode'))];
    return out;
  } },
  // 696 : vignettes anciennes : redessinées en coulisses, rien d'autre ne change dans la fiche ; une deuxième passe ne fait rien.
  { nom: 'vignettes-toutes-seules', noeud: async page => {
    const out = {}; await serie(page); await page.evaluate(async () => {
      hideStart(); for (const n of [1, 2]) { await T.demarrer('green_normal'); hideStart(); TMNum.depuisSauvegarde({ serie: 'B', num: n }); T.clic(n === 1 ? 'resources/plant' : 'tiles/ocean'); T.deselectionner(); TMErgo.applyTitle('Carte ' + n); drawProject(); saveToHistory(); autoSaveImmediately(); await T.pause(200); await TMCartes.enregistrer(true); }
      await T.pause(1500); await TMCartes.enregistrer(true);
    });
    const reste = () => page.evaluate(async () => JSON.stringify((await TMCartes.liste()).map(r => Object.assign({}, r, { vignette: 0, vd: 0 }))));
    const vieillir = () => page.evaluate(async () => { for (const r of await TMCartes.liste()) { r.vignette = 'data:image/gif;base64,R0lGODlhAQABAAAAACw='; r.vd = 'ancienne'; await TMCartes.ecrireCarte(r); } });
    const vues = () => page.evaluate(async () => (await TMCartes.liste()).map(r => [r.num, /^data:image\/jpeg/.test(r.vignette), r.vd === TMCartes.versionSite]).sort());
    await vieillir(); const avant = await reste(); out.changees = await page.evaluate(() => TMVignettes.passer()); out.apres = await vues(); out.resteIdentique = (await reste()) === avant; out.cadre = await page.evaluate(() => !!document.getElementById('tm-coulisses')); out.encore = await page.evaluate(() => TMVignettes.passer());
    return out;
  } },
  // 697 et 698 : ce qui part à l'IA.
  { nom: 'consignes-titres-et-images', page: async () => {
    const i = TMAssist.img.iconicRule(4); return { regle: REGLE_D_ABORD, petite: IMAGE_PETITE, idees: [i.includes(REGLE_D_ABORD), i.includes(IMAGE_PETITE)], noms: TMAssist.img.NOMS_IMAGE };
  } },
  // 699 : questions et phrases à ajouter, une seule réponse par question, réponse gardée quand on prend une rédaction.
  { nom: 'clarte-questions-et-reponses', noeud: async page => {
    await page.setViewportSize({ width: 1500, height: 1400 });
    const F = 'Si la terraformation est achevée, ce retrait ne l’annule pas : la partie se termine à la fin de cette génération.', G = 'Si la terraformation est achevée, ce retrait est impossible.';
    const CL = { verdict: 'à revoir', remarques: 'Un cas n’est pas tranché.', redactions: [{ effets: [], description: 'Retirez 1 tuile Océan. Gagnez 6 M€.', note: 'La plus courte.' }, { effets: [], description: 'Retirez 1 tuile Océan en jeu et gagnez 6 M€.', note: 'Une seule phrase, comme Comète.' }],
      questions: [{ question: 'Et si la terraformation est déjà achevée ?', zone: 'description', pistes: [{ reponse: 'La partie se termine quand même', phrase: F }, { reponse: 'On ne peut pas', phrase: G }] }] };
    await page.evaluate(async CL => {
      await T.demarrer('red_normal'); hideStart(); const o = T.clic('tiles/ocean'); TMErgo.toggleSm(o, 'neg'); T.deselectionner(); T.clic('misc/megacredit'); T.deselectionner(); TMErgo.refreshTexts(); drawProject(); saveToHistory();
      const d = document.createElement('div'); d.className = 'modal'; d.id = 'essai-cl'; d.style.cssText = 'position:fixed;left:20px;top:20px;width:720px;z-index:99999;max-height:none'; document.body.appendChild(d);
      window.__voir = () => { d.innerHTML = TMClarte.section(CL, 'claude', true); TMClarte.brancherSection(d, 'claude', CL, true); }; document.addEventListener('tm-avis-applique', __voir); __voir();
    }, CL);
    const lire = () => page.evaluate(() => [document.querySelector('#essai-cl').innerText.split('\n').map(x => x.trim()).filter(Boolean), aLayers[TMErgo.roles().description].data]), out = {};
    out.debut = await lire(); await photo(page, 'clarte'); const b = s => page.evaluate(s => document.querySelector('#essai-cl ' + s).click(), s);
    await b('[data-cla="ajouter"][data-i="0-1"]'); out.reponseB = (await lire())[1]; await b('[data-cla="ajouter"][data-i="0-0"]'); out.reponseA = await lire();
    await b('[data-cla="poser"][data-i="1"]'); out.redaction = await lire(); await photo(page, 'clarte-reglee');
    out.nettoye = await page.evaluate(() => TMClarte.nettoyerAvis({ verdict: 'clair', redactions: [{ effets: [], description: 'x', note: '' }], questions: [{ question: 'q', pistes: [] }] })); return out;
  } }
];
