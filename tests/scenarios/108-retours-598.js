// Points 598 à 619 (27 décembre 2026) : recharger une carte, boutons à droite de la carte agrandie, qualité des images, nouvelle version d'un
// brouillon, départ de l'illustration, ligne d'ambiance, équilibre parfait, réduction des cartes chères, analyse de série. AUCUN appel réel.
'use strict';
const path = require('path');
const { serie } = require('./80-optimiser.js').outils;
const RAW = path.join(__dirname, '..', 'fichiers', 'projet-prerequis-trois-badges-reduction.png');
const attendre = (page, f, a) => page.waitForFunction(f, a, { timeout: 8000 });

// Deux cartes numérotées de la série « Bio », la première affichée.
const deuxCartes = async page => {
  await serie(page); await page.setViewportSize({ width: 1900, height: 1000 });
  await page.evaluate(async () => {
    localStorage.setItem('tm_coche_suivante', '0');
    for (let n = 1; n <= 2; n++) { await T.demarrer('green_normal'); hideStart(); T.clic('resources/plant'); TMErgo.applyTitle('Carte ' + n); TMNum.depuisSauvegarde({ serie: 'B', num: n }); T.deselectionner(); drawProject(); saveToHistory(); await TMCartes.enregistrer(true); }
    await TMSeries.majBande();
  });
};
const bande = page => page.evaluate(async () => (await TMSeries.cartesDeLaSerie('B')).map(c => c.num + ' ' + c.titre + (c.valide ? ' (validée)' : '')));

// Faux OpenAI et faux Claude : note ce qui part, répond toujours la même image et la même description.
async function fausses(page) {
  const l = [], png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 364; c.height = 200; const x = c.getContext('2d'); x.fillStyle = '#b5371f'; x.fillRect(0, 0, 364, 200); return c.toDataURL().split(',')[1]; });
  await page.route('https://api.openai.com/**', async r => {
    const t = r.request().postDataBuffer().toString('utf8'), m = /name="prompt"/.test(t), j = m ? {} : JSON.parse(t);
    l.push({ ia: 'OpenAI', genre: m ? 'retouche' : 'nouvelle image', qualite: m ? (t.match(/name="quality"\r\n\r\n(\w+)/) || [])[1] : j.quality, decritParClaude: /giant greenhouse dome/.test(m ? t : j.prompt) });
    r.fulfill({ json: { data: [{ b64_json: png }] } });
  });
  await page.route('https://api.anthropic.com/**', r => {
    l.push({ ia: 'Claude', image: /"type":"image"/.test(r.request().postData()) });
    r.fulfill({ json: { content: [{ type: 'text', text: JSON.stringify({ scene: 'A giant greenhouse dome at sunset', style: 'oil painting' }) }], usage: { input_tokens: 10, output_tokens: 10 }, stop_reason: 'end_turn' } });
  });
  return l;
}

// Cartes inventées pour l'analyse : seules les mesures comptent, rien n'est dessiné.
const CARTES = () => {
  const c = o => Object.assign({ kind: 'automated', cout: 12, tags: ['building'], f: { production: true }, params: {}, prodRes: ['megacredits'], gains: [], retire: [], retireQ: {}, prodNet: { megacredits: 1 }, pose: [], piocheN: 0, pvFixe: 0, pvPar: '', req: '', reqPar: '', reqMoment: '', reqSci: 0 }, o), l = [];
  for (let i = 0; i < 120; i++) l.push(c({ titre: 'c' + i, tags: i < 14 ? ['science', 'building'] : i % 3 ? ['building'] : ['space', 'earth'], kind: i % 3 ? 'automated' : i % 2 ? 'active' : 'event', cout: 5 + i % 30 }));
  for (let i = 0; i < 10; i++) Object.assign(l[i], { req: 'badges', reqPar: 'badge', reqSci: 5 });
  for (let i = 20; i < 45; i++) Object.assign(l[i], { colonie: true, f: { tuiles: true } });
  for (let i = 45; i < 55; i++) l[i].flotte = true;
  return l;
};
const analyse = (page, f) => page.evaluate('(' + f + ')((' + CARTES + ')(), TMSerieConseils)');

module.exports = [
  // 598 : la carte garde son numéro et sa place ; un fichier qui n'est pas un RAW ne change rien.
  { nom: 'recharger-depuis-un-raw', noeud: async page => {
    const out = {}; await deuxCartes(page); await page.evaluate(async () => { await TMCartes.ouvrirCarte((await TMSeries.cartesDeLaSerie('B'))[0].id, { garderCourante: true }); await TMSeries.majBande(); }); await page.waitForSelector('[data-a="recharger"]', { state: 'attached' });
    const choisir = async f => { const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.evaluate(() => document.querySelector('[data-a="recharger"]').click())]); await fc.setFiles(f); await page.waitForSelector('.tm-dialogue'); };
    out.avant = await bande(page); await choisir(path.join(__dirname, '..', '..', 'resources', 'plant.png'));
    out.pasUnRaw = await page.evaluate(() => document.querySelector('.tm-dialogue').innerText.replace(/\s+/g, ' ')); await page.keyboard.press('Escape'); await page.waitForSelector('.tm-dialogue', { state: 'detached' }); out.inchangee = await bande(page);
    await choisir(RAW); out.question = await page.evaluate(() => document.querySelector('.tm-dialogue').innerText.replace(/\s+/g, ' ')); await page.click('.tm-dialogue .btn-p, .tm-dialogue .btn-o');
    await attendre(page, () => TMSeries.cartesDeLaSerie('B').then(l => l[0].titre === 'Accord des trois terres')); await page.waitForTimeout(500);
    out.apres = await bande(page); out.affichee = await page.evaluate(() => aLayers[TMErgo.roles().title].data); return out;
  } },
  // 599 : carte agrandie, la barre de défilement, les pouces et les boutons orange ne se recouvrent jamais.
  { nom: 'boutons-a-droite-carte-agrandie', noeud: async page => {
    const out = {}; await deuxCartes(page); await page.setViewportSize({ width: 2400, height: 1000 });
    // La vraie barre est cachée pendant les essais : 14 px lui sont réservés quand la carte dépasse, comme sous Windows.
    await page.evaluate(() => { const st = document.getElementById('canvas-stage'); Object.defineProperty(st, 'clientWidth', { get: () => st.offsetWidth - (st.scrollHeight > st.clientHeight + 1 ? 14 : 0) }); TMOptim.pouces = () => ({ t: { k: 't', c: 'Carte 2' }, f: { k: 'f', c: 'Sous le dôme' }, i: null }); });
    for (const z of [50, 70, 100, 140]) {
      await page.evaluate(z => { const s = document.getElementById('zoom-slider'); s.value = z; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); T.clic('resources/plant'); }, z); await page.waitForTimeout(500);
      out['zoom ' + z] = await page.evaluate(() => {
        const st = document.getElementById('canvas-stage'), r = st.getBoundingClientRect(), barre = st.scrollHeight > st.clientHeight + 1 ? { left: r.right - (st.offsetWidth - st.clientWidth), right: r.right } : null;
        const vus = ['pouces-carte', 'zone-rapide'].map(i => document.getElementById(i)).filter(e => e && e.offsetWidth).map(e => [e.id, e.getBoundingClientRect()]);
        const croise = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5;
        return { barre: !!barre, vus: vus.map(v => v[0]), surLaBarre: barre ? vus.filter(v => croise(v[1], barre)).map(v => v[0]) : [], ensemble: vus.length > 1 && croise(vus[0][1], vus[1][1]) };
      });
    }
    return out;
  } },
  // 600, 601 : le réglage « Qualité », puis « Améliorer cette image » = une NOUVELLE image d'après l'idée du brouillon.
  { nom: 'qualite-et-nouvelle-version', image: true, noeud: async page => {
    const out = {}; await page.evaluate(() => localStorage.setItem('tm_openai_key', 'x')); const l = await fausses(page);
    await page.evaluate(async () => { await T.demarrer('green_normal'); hideStart(); T.clic('resources/plant'); TMErgo.applyTitle('Serre'); T.deselectionner(); TMAtelier.open(); }); await page.waitForTimeout(300); await page.fill('#atl-own', 'une serre');
    const fini = n => attendre(page, n => !TMAtelier.state.busy && TMAtelier.state.hist.length >= n, n), envoye = () => l.splice(0);
    out.reglage = await page.evaluate(() => document.getElementById('atl-qualite').innerText.replace(/\s+/g, ' ')); await page.click('#atl-go'); await fini(1); out.dOffice = envoye();
    await page.click('[data-aff="medium"]'); await fini(2); out.amelioreeSansClaude = envoye();
    await page.evaluate(() => { localStorage.setItem(TMImport.shared.lsKey, 'cle-de-test-claude'); [...document.querySelectorAll('#atl-hist .atl-th img')].pop().click(); }); await page.waitForTimeout(300);
    await page.click('[data-aff="high"]'); await fini(3); out.amelioreeAvecClaude = envoye();
    await page.click('[data-qual="high"]'); out.bouton = await page.evaluate(() => [document.getElementById('atl-go').textContent, localStorage.getItem('tm_atelier_qualite')]);
    await page.click('#atl-go'); await fini(4); out.eleve = envoye().filter(x => x.ia === 'OpenAI'); out.gardees = await page.evaluate(() => TMAtelier.state.hist.map(h => h.q)); return out;
  } },
  // 604 : toute forme d'image part à 110 %, un peu à gauche, sans vide ; déplacée à la main, elle ne bouge plus.
  { nom: 'depart-illustration', noeud: async page => page.evaluate(async () => {
    const out = {}, place = () => { const l = TMErgo.artLayer(), F = TMAssist.img.artFrameRect(); return { l: [l.x, l.y, l.width, l.height], zoom: +(Math.min(l.width / F.w, l.height / F.h)).toFixed(2), couvre: l.x <= F.x && l.x + l.width >= F.x + F.w && l.y <= F.y && l.y + l.height >= F.y + F.h, gauche: l.x + l.width / 2 < F.x + F.w / 2 }; };
    for (const [w, h] of [[1536, 1024], [1024, 1024], [1024, 1536], [1840, 1010]]) for (const m of ['green_normal', 'blue_normal']) {
      await T.demarrer(m); T.clic('resources/plant'); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').fillRect(0, 0, w, h);
      TMAssist.img.useImage({ url: c.toDataURL(), fr: 'x', q: 'low' }, { proposition: true }); await T.pause(400); out[m + ' ' + w + 'x' + h] = place();
    }
    const l = TMErgo.artLayer(); l.x -= 5; l.y -= 3; const avant = [l.x, l.y, l.width]; TMFinitions.cadrer(l); out.deplacee = [l.x, l.y, l.width].join() === avant.join(); return out;
  }) },
  // 606, 607 : ambiance d'une carte neuve, puis ses réglages à droite de la carte ; une ancienne carte ne bouge que par « Auto ».
  { nom: 'ligne-et-texte-d-ambiance', noeud: async page => {
    const out = {}; await page.setViewportSize({ width: 2600, height: 1000 });
    const ou = () => page.evaluate(() => { const r = TMErgo.roles(); return { texte: aLayers[r.flavor].y, ligne: aLayers[r.line].y, neuve: !!aLayers.dragdropdiv0._amb }; });
    await page.evaluate(async () => { await T.demarrer('green_normal', { vp: true }); hideStart(); T.clic('resources/plant'); }); out.neuve = await ou();
    await page.evaluate(() => { const r = TMErgo.roles(); delete aLayers.dragdropdiv0._amb; aLayers[r.flavor].data = 'Sous le dôme, on compte les feuilles comme ailleurs les étoiles, sans jamais finir'; aLayers[r.flavor].y += 12; T.selectionner(r.line); }); await page.waitForTimeout(700);
    out.boutons = await page.evaluate(() => document.querySelector('[data-z="texte"]').innerText.replace(/\s+/g, ' ')); await page.click('[data-zr="tx-li-haut"]'); out.monteeDe1 = await ou();
    await page.click('[data-zr="tx-li-auto"]'); out.auto = await ou();
    await page.evaluate(() => T.selectionner(TMErgo.roles().description)); await page.waitForTimeout(700); await page.click('[data-zr="tx-ev-icones-plus"]'); await page.click('[data-zr="tx-ev-bords-plus"]');
    out.evitement = await page.evaluate(() => { const d = aLayers[TMErgo.roles().description]; return [d._evit, d._evitBord]; }); return out;
  } },
  // 609, 611 : le chiffre de l'équilibre parfait ; la réduction des cartes chères se règle en mode expert, pour cette carte.
  { nom: 'equilibre-parfait-et-reduction', noeud: async page => {
    const out = {}, lignes = () => page.evaluate(() => document.getElementById('as-bal').innerText.split('\n').filter(x => /Équilibre parfait|20/.test(x)));
    await page.evaluate(async () => { localStorage.setItem('tm_eq_expert', '1'); await T.demarrer('green_normal', { vp: true }); for (let i = 0; i < 12; i++) T.clic('resources/card'); TMAssist.setTab('bal'); }); await page.waitForTimeout(400); out.avant = await lignes();
    for (let i = 0; i < 3; i++) { await page.click('[data-eqs="big"][data-d="1"]'); await page.waitForTimeout(150); } out.trois = await lignes(); out.raw = await page.evaluate(() => aLayers.dragdropdiv0._equil);
    await page.click('[data-eqs="big-reset"]'); await page.waitForTimeout(150); out.remise = await lignes(); return out;
  } },
  // 603, 612 : carte validée = chronomètre arrêté et fenêtre d'avis fermée.
  { nom: 'validee-chronometre-et-avis', noeud: async page => {
    const out = {}; await deuxCartes(page);
    await page.evaluate(() => { ['eq-overlay', 'gpt-overlay'].forEach(i => { let o = document.getElementById(i); if (!o) { o = document.createElement('div'); o.id = i; o.className = 'overlay'; document.body.appendChild(o); } o.classList.remove('hidden'); }); });
    await page.evaluate(() => TMSeries.basculerValide()); await page.waitForTimeout(400);
    out.avisFermes = await page.evaluate(() => ['eq-overlay', 'gpt-overlay'].map(i => document.getElementById(i).classList.contains('hidden')));
    out.finie = await page.evaluate(() => TMOptim.estValidee());
    // 603 : un geste de plus sur la carte validée n'allonge pas son temps de travail ; dévalidée, il l'allonge à nouveau.
    const temps = async () => { await page.waitForTimeout(300); return page.evaluate(async () => { const id = TMCartes.courante(); return ((await TMApprentissage.toutes()).find(f => f.id === id) || {}).actif || 0; }); };
    const geste = async () => { await page.evaluate(() => TMApprentissage.geste('clic', 'Essai')); await page.waitForTimeout(700); await page.evaluate(() => TMApprentissage.geste('clic', 'Essai')); return temps(); };
    const t0 = await geste(), t1 = await geste(); await page.evaluate(() => TMSeries.basculerValide()); await geste(); const t2 = await geste();
    out.chronometre = { arretee: t1 === t0, repart: t2 > t1 }; return out;
  } },
  // 602 et suite : Vénus et flotteur en chiffre.
  { nom: 'venus-et-flotteur-en-chiffre', image: true, noeud: async page => {
    const out = {}; await page.evaluate(async () => { await T.demarrer('green_normal', { vp: true }); hideStart(); const v = T.deposer('globalparameters/venus', 400, 900); TMErgo.setSm(v, 'n', 3); T.selectionner(v); }); await page.waitForTimeout(200);
    const large = () => page.evaluate(() => { const l = aLayers[T.trouver('globalparameters/venus')]; return [l.width, l._sm.aff || 'auto', aLayers[TMErgo.roles().description].data]; });
    out.icones = await large(); await page.getByText('Affichage auto', { exact: true }).click(); out.chiffre = await large();
    out.flotteur = await page.evaluate(() => { T.deselectionner(); TMErgo.setTagMode('req'); const id = T.clic('resources/floater'); TMErgo.setSm(id, 'n', 3); const l = aLayers[id]; return { dansPrerequis: !!l._inReq, largeur: l.width }; });
    await page.evaluate(() => { TMErgo.setTagMode('top'); T.deselectionner(); drawProject(); }); return out;
  } },
  // 614 à 616, 618 : Joker, badges Science, colonies ; des solutions qui ajoutent, pas seulement qui retirent.
  { nom: 'analyse-nouvelles-mesures', noeud: page => analyse(page, (P, K) => {
    const R = K.fourchette('VCTDP'), o = { tol: 10, venus: true, colonies: true, simple: false, ignores: {} }, M = K.mesures(P, R, o), q = K.parId(M), out = { mesures: {} };
    ['b:wild', 'rs:tous', 'rs:offre', 'rs:moy', 'co:flotte', 'co:commerce', 'co:colonie'].forEach(i => { const m = q[i]; out.mesures[i] = m && [m.cnt, +m.serie.toFixed(2), m.verdict, K.officiel(m), K.action(m)]; });
    out.solutions = K.solutions(P, R, o).filter(s => /plus:|co:|rs:|wild/.test(s.id)).map(s => [s.id, s.t, s.cartes.length]);
    out.pasDeNombre = M.filter(m => !isFinite(m.serie) || !isFinite(m.ecart)).map(m => m.id); out.sansColonies = K.mesures(P, R, Object.assign({}, o, { colonies: false })).filter(m => m.bloc === 'colonies').length; return out;
  }) },
  // 617 et 708 : ignorer une statistique rouge ne fait jamais baisser la note ; tout ignorer rend tous les points.
  { nom: 'analyse-statistiques-ignorees', noeud: page => analyse(page, (P, K) => {
    const R = K.fourchette('VCTDP'), o = { tol: 10, venus: true, colonies: true, simple: false, ignores: {} }, M = K.mesures(P, R, o), perte = m => Math.round(K.note(m).familles.reduce((s, f) => s + f.pts, 0) * 100) / 100, n0 = perte(M), avec = l => { const i = {}; l.forEach(x => { i[x] = true; }); return K.mesures(P, R, Object.assign({}, o, { ignores: i })); };
    const hors = M.filter(m => m.verdict !== 'ok' && !m.ignoree).map(m => m.id), pertes = hors.map(i => perte(avec([i]))), tout = avec(hors);
    return { retire: n0, baisse: hors.filter((x, i) => pertes[i] > n0 + 0.01), monte: pertes.filter(n => n < n0 - 0.01).length > 5, toutIgnore: K.note(tout).note, comptees: K.note(tout).ignorees > 10 };
  }) },
  // 619 : tout est demandé d'abord, dans une seule fenêtre ; « Enregistrer » attend les deux dossiers.
  { nom: 'enregistrer-la-serie-une-fenetre', noeud: async page => {
    await deuxCartes(page); await page.evaluate(() => { TMSeries.basculerValide(); }); await page.waitForTimeout(300);
    await page.evaluate(() => { window.showDirectoryPicker = async o => ({ kind: 'directory', name: /raw/.test(o.id) ? 'Mes RAW' : 'Mes images', queryPermission: async () => 'granted', requestPermission: async () => 'granted', entries: async function* () {}, values: async function* () {}, keys: async function* () {} }); TMNum.disque.garder = async () => 0; });
    await page.evaluate(async () => { TMExportSerie.serie('B', await TMSeries.cartesDeLaSerie('B')); }); await page.waitForSelector('.tm-dialogue');
    const question = await page.evaluate(() => document.querySelector('.tm-dialogue').innerText.replace(/\s+/g, ' ')); await page.click('.tm-dialogue .btn-p, .tm-dialogue .btn-o'); await page.waitForSelector('#es-fenetre');
    const texte = () => page.evaluate(() => [document.getElementById('es-fenetre').innerText.replace(/\s+/g, ' '), document.querySelector('#es-fenetre [data-a="go"]').disabled]), out = { question, ouverture: await texte() };
    await page.click('[data-choix="images"]'); out.unDossier = await texte(); await page.click('[data-choix="raw"]'); out.deux = await texte(); await page.click('[data-a="annuler"]'); out.annulee = !(await page.$('#es-fenetre')); return out;
  } }
];
