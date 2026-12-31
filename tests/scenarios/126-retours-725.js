// Points 725 à 741 (31 décembre 2026) : bandeau Action, nids de 19 cases, verrou au double-clic, texte au double-clic, image active seulement
// dans sa partie visible, police de tous les textes, boutons maintenus, image de chaque proposition, consignes des textes et des images.
// AUCUN appel réel.
'use strict';
const AIDES = require('./20-editeur.js').AIDES, aides = page => page.evaluate(a => { (0, eval)('(' + a + ')')(); }, AIDES);
// Point de la carte → point de l'écran, et gestes de souris.
const ecran = (page, x, y) => page.evaluate(([x, y]) => { const c = document.getElementById('cmcanvas'), r = c.getBoundingClientRect(); return [r.left + x * r.width / c.width, r.top + y * r.height / c.height]; }, [x, y]);
const souris = page => ({
  double: async (x, y) => { const p = await ecran(page, x, y); await page.mouse.dblclick(p[0], p[1]); await page.waitForTimeout(120); },
  clic: async (x, y) => { const p = await ecran(page, x, y); await page.mouse.click(p[0], p[1]); await page.waitForTimeout(60); },
  survol: async (x, y) => { const p = await ecran(page, x, y); await page.mouse.move(p[0], p[1]); await page.waitForTimeout(40); },
  tirer: async (x, y, dx, dy) => { const a = await ecran(page, x, y), b = await ecran(page, x + dx, y + dy); await page.mouse.move(a[0], a[1]); await page.mouse.down(); await page.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); await page.mouse.move(b[0], b[1]); await page.mouse.up(); await page.waitForTimeout(80); }
});
// Une illustration unie (deux couleurs) posée comme une image importée.
const POSER_IMAGE = `(function () { var c = document.createElement('canvas'); c.width = 900; c.height = 900; var x = c.getContext('2d'); x.fillStyle = '#336699'; x.fillRect(0, 0, 900, 900); x.fillStyle = '#ffcc00'; x.fillRect(300, 300, 300, 300); return TMImport.placeArt(c, TMErgo.templateName(), 'essai', 'entiere'); })()`;

const { FICHES, poserIA, serie } = require('./80-optimiser.js').outils;
// Carte enregistrée, zone rapide visible à droite de la carte.
const avecZone = async page => { await page.setViewportSize({ width: 1886, height: 900 }); await page.evaluate(() => localStorage.setItem('tm_zoom_auto', '1')); await poserIA(page); await serie(page); await page.evaluate(f => { TMImport.creer(f); return TMCartes.enregistrer(true); }, FICHES.mimetiques); await page.waitForTimeout(700); };
const choisir = async (page, role) => { await page.evaluate(k => T.selectionner(TMErgo.roles()[k] || k), role); await page.waitForTimeout(700); };   // la zone rapide se met à jour toutes les 500 ms

module.exports = [
  // 725 et 726 : les nouveaux éléments, sans phrase ni valeur ; « Effet (fond) » n'a plus de bouton mais reste dessiné.
  { nom: 'bandeau-action-et-nids', image: true, noeud: async page => aides(page).then(() => page.evaluate(async () => {
    const out = {}, bouton = k => { const e = document.getElementById('image' + T.idx(k)); return e && e.style.display !== 'none' ? e.parentNode.id + ' : ' + e.textContent.trim() : null; };
    await T.demarrer('green_normal'); out.boutons = ['misc/effect', 'misc/action_banner', 'tiles/nid_19_foret', 'tiles/nid_19_ville'].map(bouton);
    T.deposer('resources/plant', 200, 700); TMErgo.refreshTexts(); const t0 = JSON.stringify([T.textes(), TMErgo.balanceInput().r.items]);
    const a = T.deposer('misc/action_banner', 560, 690), f = T.deposer('tiles/nid_19_foret', 250, 870), v = T.deposer('tiles/nid_19_ville', 570, 870); TMErgo.refreshTexts();
    out.tailles = [a, f, v].map(i => [aLayers[i].width, aLayers[i].height]); out.sansEffet = JSON.stringify([T.textes(), TMErgo.balanceInput().r.items]) === t0;
    await T.attendreImages(); T.deselectionner(); drawProject(); return out;
  })) },
  // 738 : double-clic = verrou ; plus aucun geste ne bouge l'élément ; cadenas 1 seconde, au survol, quand on tire, jamais dans l'export.
  { nom: 'verrou-icone', noeud: async page => {
    await aides(page); const s = souris(page), out = {};
    const id = await page.evaluate(async () => { await T.demarrer('green_normal'); const p = T.deposer('resources/plant', 300, 800); T.deposer('resources/steel', 560, 800); await T.attendreImages(); T.deselectionner(); return p; });
    const c = await page.evaluate(i => T.centre(i), id), place = () => page.evaluate(i => { const l = aLayers[i]; return [l.x, l.y, l.width, l.height].join(); }, id), cad = () => page.evaluate(() => TMErgo.verrouVisible());
    await s.double(c.x, c.y); out.verrouille = await page.evaluate(i => [aLayers[i].locked, aLayers[i]._verrou, document.querySelector('#' + i + ' .layer-lock').innerText], id); out.montre = await cad();
    const p0 = await place(); await s.survol(400, 400); await page.waitForTimeout(1100); out.apresUneSeconde = await cad(); await s.survol(c.x, c.y); out.survol = await cad(); await s.survol(400, 400);
    out.export = await page.evaluate(() => { const f = drawProject.toString.length; const a = T.png(); TMErgo.montrerVerrou(Object.values(aLayers).filter(l => l._verrou)[0]); return a === T.png() && f >= 0; });
    await page.waitForTimeout(1100);
    const a = await ecran(page, c.x, c.y); await page.mouse.move(a[0], a[1]); await page.mouse.down(); await page.mouse.move(a[0] + 40, a[1] + 20); await page.mouse.move(a[0] + 80, a[1] + 20); out.tire = await cad(); await page.mouse.up();
    out.immobile = {}; out.immobile.souris = await place() === p0;
    await page.keyboard.press('ArrowRight'); out.immobile.clavier = await place() === p0;
    await s.tirer(c.x + 38, c.y + 38, 40, 40); out.immobile.poignee = await place() === p0;
    await page.evaluate(() => { TMErgo.deselectAll(); TMErgo.harmonize(0); }); out.immobile.harmoniser = await place() === p0;
    await page.evaluate(() => { TMErgo.harmoVersion(1); }); out.immobile.version = await place() === p0;
    await page.evaluate(i => { T.selectionner(i); const x = document.getElementById('inputx'); if (x) { x.value = 10; updateValue(x); } aLayers[i].x = 5; drawProject(); }, id); out.immobile.champs = await place() === p0;
    out.barre = await page.evaluate(() => { TMErgo.updateStepper(); const e = document.getElementById('sm-stepper'); return !e || e.style.display === 'none'; });
    // Annuler / Refaire, RAW : le verrou est gardé.
    out.json = await page.evaluate(i => { const j = JSON.parse(JSON.stringify(aLayers[i])); return [j._verrou, j.locked, j.x === aLayers[i].x]; }, id);
    await s.double(c.x, c.y); out.libre = await page.evaluate(i => [!!aLayers[i].locked, aLayers[i]._verrou === undefined], id);
    await s.tirer(c.x, c.y, 0, 60); out.bougeEncore = await place() !== p0;
    const d = await page.evaluate(i => T.centre(i), id); await s.double(d.x, d.y); await page.keyboard.press('Delete'); await page.waitForTimeout(80); out.supprime = await page.evaluate(i => !aLayers[i], id);
    return out;
  } },
  // Une boîte de production se verrouille avec ses icônes ; Harmoniser range le reste autour.
  { nom: 'verrou-boite-et-harmoniser', noeud: async page => {
    await aides(page); const s = souris(page);
    const b = await page.evaluate(async () => { await T.demarrer('green_normal'); const b = T.deposerBoite('production', 420, 760); T.dansBoite(b, 'resources/steel'); T.deposer('resources/plant', 200, 900); T.deposer('resources/heat', 600, 900); await T.attendreImages(); T.deselectionner(); return b; });
    const c = await page.evaluate(i => T.centre(i), b); await s.double(c.x, c.y);
    return page.evaluate(b => {
      const m = members(aLayers[b]), geo = () => [b].concat(m).map(i => [aLayers[i].x, aLayers[i].y, aLayers[i].width, aLayers[i].height].join()).join('|'), g0 = geo();
      const out = { verrouilles: [b].concat(m).map(i => aLayers[i]._verrou) }; T.deselectionner(); for (let i = 0; i < 4; i++) TMErgo.harmoVersion(1); TMErgo.harmonize(0); out.immobile = geo() === g0;
      const r = rectOf(aLayers[b]); out.chevauche = Object.values(aLayers).filter(l => l !== aLayers[b] && l.type === 'block' && /^resources/.test(l.cle || cat(l)) && !l._sm.g).filter(l => { const q = rectOf(l); return q.x < r.x + r.w && q.x + q.w > r.x && q.y < r.y + r.h && q.y + q.h > r.y; }).length;
      return out;
    }, b);
  } },
  // 739 et 738 : l'image ne s'attrape que dans sa partie visible ; verrouillée, elle ne bouge plus.
  { nom: 'image-partie-visible-et-verrou', noeud: async page => {
    await aides(page); const s = souris(page), out = {};
    const id = await page.evaluate(async code => { await T.demarrer('green_normal'); const i = (0, eval)(code); await T.attendreImages(); await T.pause(200); const l = aLayers[i]; l.x = -40; l.y = 150; l.width = 900; l.height = 900; T.deselectionner(); drawProject(); return i; }, POSER_IMAGE);
    const place = () => page.evaluate(i => { const l = aLayers[i]; return [l.x, l.y, l.width, l.height].join(); }, id), p0 = await place();
    await s.tirer(400, 850, 60, 20); out.grisNeBougePas = await place() === p0; out.grisNeChoisitPas = await page.evaluate(() => selectedLayerId);
    await s.tirer(20, 500, 30, 0); out.bordNeBougePas = await place() === p0;
    await s.tirer(400, 400, 30, 10); const p1 = await place(); out.visibleBouge = p1;
    await s.tirer(400, 850, 60, 20); out.grisChoisieNeBougePas = await place() === p1;
    // Poignées aux coins de la partie visible.
    await s.clic(400, 400); out.poignees = await page.evaluate(i => { const l = aLayers[i], v = TMErgo.imageVisible(l); return [getResizeHandle(l, v.x + 2, v.y + 2), getResizeHandle(l, v.x + v.w - 2, v.y + v.h - 2), getResizeHandle(l, l.x + l.width, l.y + l.height)]; }, id);
    await s.double(400, 400); out.verrou = await page.evaluate(i => aLayers[i]._verrou, id); await s.tirer(400, 400, 50, 0); out.verrouilleeNeBougePas = await place() === p1;
    const e = await ecran(page, 400, 400); await page.mouse.move(e[0], e[1]); await page.mouse.wheel(0, -300); await page.waitForTimeout(80); out.molette = await place() === p1;
    await s.double(400, 400); await s.tirer(400, 400, 0, 25); out.libreBouge = await place() !== p1;
    return out;
  } },
  // 736 : double-clic sur un endroit vide de la zone grise = nouveau texte où l'on tape ; laissé vide, il ne reste rien.
  { nom: 'double-clic-nouveau-texte', image: true, noeud: async page => {
    await aides(page); const s = souris(page), out = {}, nb = () => page.evaluate(() => Object.values(aLayers).filter(l => l.type === 'text').length);
    await page.evaluate(async code => { await T.demarrer('green_normal'); T.deposer('resources/plant', 300, 700); (0, eval)(code); await T.attendreImages(); T.deselectionner(); drawProject(); }, POSER_IMAGE);
    const n0 = await nb(); await s.double(420, 880); out.ouvert = await page.evaluate(() => !!TMErgo.texteEnEdition()); await page.keyboard.type('Mon texte'); await page.keyboard.press('Escape'); await page.waitForTimeout(80);
    out.cree = (await nb()) - n0; out.texte = await page.evaluate(() => { const l = aLayers[selectedLayerId]; return [l.data, l.x, l.y, l.width, l.justify, l.font]; });
    await s.double(420, 880); out.reecrire = await page.evaluate(() => TMErgo.texteEnEdition() === selectedLayerId); await page.keyboard.press('Escape'); out.pasDeDouble = (await nb()) - n0;
    await s.double(110, 960); await page.keyboard.press('Escape'); await page.waitForTimeout(80); out.videRetire = (await nb()) - n0;
    await s.double(400, 400); await s.double(20, 1110); out.ailleursRien = (await nb()) - n0; await page.evaluate(() => { Object.keys(aLayers).forEach(i => { if (aLayers[i]._verrou) TMErgo.basculerVerrou(i); }); T.deselectionner(); });
    await page.waitForTimeout(1100); return out;
  } },
  // 737 : liste « Police » pour tous les textes, police d'origine marquée ; le rôle du texte ne change pas et le reste de la carte non plus.
  { nom: 'police-de-tous-les-textes', noeud: async page => {
    await avecZone(page); const out = {};
    const lire = k => page.evaluate(k => { const l = aLayers[TMErgo.roles()[k]]; return l ? [l.font, l.role || ''] : null; }, k), autres = () => page.evaluate(() => JSON.stringify(TMErgo.roles()));
    const r0 = await autres();
    for (const k of ['description', 'effect', 'flavor', 'fanmade', 'cost']) {
      if (!await lire(k)) continue; await choisir(page, k); const o = out[k] = { avant: await lire(k) };
      o.zone = await page.evaluate(() => { const s = document.querySelector('[data-zr-police]'); return s ? [...s.options].map(x => x.textContent + (x.selected ? ' *' : '')) : null; });
      o.panneau = await page.evaluate(() => getComputedStyle(document.getElementById('pr-police')).display !== 'none' && document.getElementById('inputfont').value);
      await page.selectOption('[data-zr-police]', 'times'); await page.waitForTimeout(150); o.apres = await lire(k);
    }
    out.memesRoles = await autres() === r0; await choisir(page, 'title'); await page.waitForTimeout(500); out.titre = await page.evaluate(() => [document.querySelector('[data-z="texte"]').textContent.slice(0, 60), !!document.querySelector('[data-zr-police]'), !!document.querySelector('[data-zr-police-titre]'), getComputedStyle(document.getElementById('pr-police')).display]);
    return out;
  } },
  // 741 : un clic = un pas ; maintenu, la valeur défile et Annuler ne compte qu'un pas.
  { nom: 'bouton-maintenu', noeud: async page => {
    await avecZone(page); const out = {}, val = (k, c) => page.evaluate(([k, c]) => Number(aLayers[TMErgo.roles()[k]][c]), [k, c]);
    const tenir = async (sel, ms, fini) => { const b = await page.locator(sel).first().boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(ms); for (let i = 0; fini && i < 60 && !(await fini()); i++) await page.waitForTimeout(100); await page.mouse.up(); await page.waitForTimeout(150); };
    const essai = async (nom, k, c, sel) => { const a = await val(k, c); await tenir(sel, 40); const b = await val(k, c); await tenir(sel, 900, async () => Math.abs(await val(k, c) - b) >= 5); const d = await val(k, c); await page.waitForTimeout(200); out[nom] = { clic: Math.abs(b - a), defile: Math.abs(d - b) >= 5, arrete: await val(k, c) === d }; return b; };
    await choisir(page, 'title'); const t = await essai('titre', 'title', 'height', '[data-zr="tx-moins"]');
    await page.evaluate(() => undo()); await page.waitForTimeout(300); out.annulerUnSeulPas = await val('title', 'height') === t;
    await choisir(page, 'cost'); await essai('prix', 'cost', 'data', '#sm-stepper.sm-cost button:last-of-type');
    await page.evaluate(() => T.deselectionner()); await page.waitForTimeout(500); await essai('prixEquilibrage', 'cost', 'data', '[data-cost="1"]');
    return out;
  } },
  // 732 : son image mise sur la 1re proposition revient (cadrage, lumière, verrou) quand il repasse dessus ; les autres gardent la leur.
  { nom: 'image-de-chaque-proposition', noeud: async page => {
    const o = require('./80-optimiser.js').outils; await o.poserIA(page); await o.serie(page); const out = {};
    const [choix] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-a="optimiser-ajout"]')]); await choix.setFiles(o.CARTE_TEST); await o.pretes(page, 2);
    const art = () => page.evaluate(() => { const l = TMErgo.artLayer(), im = userImageList[l.iNum]; return JSON.stringify([im.naturalWidth || im.width, l.x, l.y, l.width, l.height, l._lum || null, l._verrou || 0]); });
    const va = async (b, pos) => { await page.click('[data-o="' + b + '"]'); await page.waitForFunction(p => TMOptim.etat().pos === p, pos, { timeout: 8000 }); await page.waitForTimeout(250); };
    const p1 = await art();
    await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 700; c.height = 500; const x = c.getContext('2d'); x.fillStyle = '#993311'; x.fillRect(0, 0, 700, 500); TMErgo.useArtCanvas(c, 'la mienne'); const l = TMErgo.artLayer(); l.x -= 23; l.y += 7; l._lum = { l: 12, c: 5 }; TMErgo.basculerVerrou(Object.keys(aLayers).filter(i => aLayers[i] === l)[0]); });
    const mienne = await art(); out.change = mienne !== p1;
    await va('suiv', 1); const p2 = await art(); out.deuxiemeAlaSienne = p2 !== mienne && JSON.parse(p2)[6] === 0;
    await va('prec', 0); out.revient = await art() === mienne; out.erreur = await art() === mienne ? '' : [await art(), mienne];
    await va('suiv', 1); out.deuxiemePareille = await art() === p2;
    await page.evaluate(() => { TMErgo.artLayer().x += 15; drawProject(); }); const p2b = await art(); await va('prec', 0); await va('suiv', 1); out.cadrageGarde = await art() === p2b;
    return out;
  } },
  // 727, revu au 748 : styles tirés au sort sans styles enfantins, jouets ni jeux vidéo en 3D (les jeux en 2D sont de retour) ; tous restent au choix à la main, un pouce vert en fait revenir un.
  { nom: 'styles-tires-au-sort', noeud: async page => { await avecZone(page); return page.evaluate(() => {
    const out = {}, img = TMAssist.img, vus = {}; for (let i = 0; i < 150; i++) TMPouces.tirage(4, 'x').lots.forEach(l => l.forEach(s => { vus[s[2]] = 1; TMPouces.tirage(1, 'x').lire('S1', ''); }));
    out.tires = Object.keys(vus).sort(); out.jamais = img.STYLES.filter(s => !vus[s[2]]).map(s => s[0]);
    out.coherent = img.STYLES.every(s => !!vus[s[2]] === TMPouces.auHasard(s)); out.auChoix = img.stylesParFamille().reduce((n, f) => n + f.styles.length, 0) === img.STYLES.length;
    return out;
  }); } },
  // 728, 729, 733 : règles données à l'IA et place libre mesurée.
  { nom: 'regles-ambiance-image-et-place', noeud: page => page.evaluate(async () => {
    const out = {}, E = TMErgo; localStorage.setItem('tm_import_key', 'cle-de-test');
    const mesure = () => { const r = E.roles(); return { lignes: E.lignesAmbiance(), phrase: TMAssist.rapide.placeTexte() }; };
    await T.demarrer('green_normal'); hideStart(); T.clic('resources/plant'); T.deselectionner(); out.peu = mesure();
    ['resources/steel', 'resources/titanium', 'globalparameters/temperature', 'tiles/ocean', 'tiles/city', 'resources/heat', 'tiles/greenery'].forEach((k, i) => { T.clic(k); T.deselectionner(); if (i === 2) out.moyen = mesure(); }); out.charge = mesure();
    const a = TMAssist.img, contexte = E.cardTexts(), i = a.iconicRule(4), regle = t => [/CHARTE DE CRÉATION DE L’AUTEUR/.test(t), t.includes(REGLE_D_ABORD)];
    out.idees = regle(a.sysImages() + i); out.avis = regle(TMSynthese.consigne()); out.generateur = regle(TMGenerator.buildSystemPrompt());
    out.marsPasObligatoire = /ne montre pas Mars si l’idée ne le demande pas/.test(i);
    return out;
  }) },
  // 735 : « MAX 2 » imprimé, ou dit par la règle, écrit d'emblée devant l'icône ; deux rangées au même gain groupées avec « / ».
  { nom: 'pictos-disent-la-regle', image: true, noeud: async page => page.evaluate(async f => {
    const o = (x, y) => Object.assign({ type: 'icon', icon: '', value: '', otherPlayer: false, marker: '', production: false, yellowOutline: false }, x), I = (k, v) => o({ icon: k, value: v || '' }), S = v => o({ type: 'symbol', value: v }), N = v => o({ type: 'number', value: v }), out = {};
    const jet = l => TMGenBuild.tokens(l).map(t => t.k === 'sym' ? t.v : t.key.split('/')[1] + (t.x ? ' x=' + t.x : ' ' + t.n) + (t.max ? ' max ' + t.max + (t.maxDit ? ' dit' : '') : ''));
    out.jetons = [['MAX 2'], ['max. 3'], ['2 max'], ['X', 'max 5'], ['MAX', '2'], ['X'], ['3']].map(v => jet(v.map(N).concat([I('resources/card')]))); out.jetons.push(jet([N('MAX 2'), I('resources/card'), S('/'), I('resources/plant')]));
    const corps = b => TMImport.sanitize(Object.assign({}, f, { body: b }), { import: true }).body.map(r => r.items.map(i => i.icon || i.value).join(' '));
    const A = (k, n) => ({ zone: 'body', items: [I(k), S('arrow'), I('misc/megacredit', n)] });
    out.groupe = corps([A('resources/steel', '2'), A('resources/titanium', '2')]); out.differents = corps([A('resources/steel', '2'), A('resources/titanium', '3')]); out.trois = corps([A('resources/steel', '2'), A('resources/titanium', '2'), A('resources/heat', '2')]);
    const bleu = { cardType: 'blue', effectAction: { kind: 'effect', source: '', fr: 'Effet : Lors de la phase de recherche, vous ne pouvez conserver que 2 cartes au maximum.' }, body: [{ zone: 'effect', items: [I('misc/research_phase'), S(':'), N('X'), I('resources/card')] }, A('resources/steel', '2'), A('resources/titanium', '2')] };
    TMImport.creer(Object.assign({}, f, bleu)); await T.attendreImages(); await new Promise(r => setTimeout(r, 600));
    out.carte = Object.keys(aLayers).map(k => aLayers[k]).filter(l => l.type === 'block' && l._sm).map(l => blockList[l.iNum].src + (l._sm.x ? ' ' + l._sm.x : '') + (l._sm.max ? ' max ' + l._sm.max + ' ' + l._sm.maxDit : '')); T.deselectionner(); drawProject();
    return out;
  }, FICHES[Object.keys(FICHES)[0]]) },
  { nom: 'max-a-la-place-du-x', noeud: async page => {
    await page.setViewportSize({ width: 1886, height: 900 });
    await page.evaluate(async () => { hideStart(); await T.demarrer('green_normal'); T.clic('resources/card'); const id = Object.keys(aLayers).filter(k => aLayers[k].type === 'block' && blockList[aLayers[k].iNum].src === 'card')[0]; TMErgo.setSm(id, 'x', 'X'); TMErgo.setSm(id, 'max', 2); T.selectionner(id); });
    await page.waitForTimeout(400); const b = page.locator('#sm-stepper button', { hasText: 'MAX à la place du X' }), lire = async () => [await b.getAttribute('class'), await page.evaluate(() => T.textes().description || aLayers[TMErgo.roles().description].data)];
    const out = { avant: await lire() }; await b.click(); await page.waitForTimeout(300); out.apres = await lire(); await b.click(); await page.waitForTimeout(300); out.retour = await lire(); return out;
  } },
  // 733 : l'ambiance ne passe jamais sous un logo d'extension du bord gauche ni sur le rond des PV.
  { nom: 'ambiance-evite-logo-et-pv', image: true, noeud: page => page.evaluate(async () => {
    const E = TMErgo, out = {}; await T.demarrer('green_normal'); T.clic('resources/plant'); T.clic('VPs/2'); T.deselectionner();
    T.clic('icons_extensions/promo'); T.deselectionner(); const l = Object.keys(aLayers).filter(i => aLayers[i].type === 'block' && blockList[aLayers[i].iNum].putUnder === 'icons_extensions')[0];
    for (const t of ['Affaire conclue !', 'Western Union : vos métaux voyagent moins loin que votre argent', 'Les économies permettront de mieux choisir nos projets, mais espérons ne pas en laisser passer d’importants']) {
      E.applyFlavor(t); E.optimiserPlace(true); const f = aLayers[E.roles().flavor], b = E.textBounds(f), g = aLayers[l], v = Object.values(aLayers).filter(x => x.type === 'block' && blockList[x.iNum].putUnder === 'VPs')[0];
      out[t.slice(0, 12)] = { lignes: E.countLines(f), touche: b.x < g.x + g.width && b.x + b.w > g.x && b.y < g.y + g.height && b.y + b.h > g.y, gauche: Math.round(b.x), droite: Math.round(b.x + b.w), logo: Math.round(g.x + g.width), basDansLaCarte: b.y + b.h < 1054, pv: Math.round(v.x) };
    }
    await T.attendreImages(); drawProject(); return out;
  }) }
];
