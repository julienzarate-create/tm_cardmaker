// Points 325 à 327 (24 décembre 2026) : carte officielle la plus proche dans « Pourquoi ? », 4 propositions d'avance sur plusieurs
// cartes, alerte du bilan qui retire la coche verte et ne revient pas sur une carte validée. AUCUN appel réel : IA simulées.
'use strict';
const { FICHES, SYNTHESE, poserIA, serie, pretes } = require('./80-optimiser.js').outils;
const { DISQUE } = require('./89-retours-296.js').outils;
const { exporter } = require('./91-retours-307.js').outils;
const { choisir } = require('./93-retours-318.js').outils;

const oui = async page => { await page.waitForSelector('.tm-dialogue'); await page.click('.tm-dialogue .btn-o, .tm-dialogue .tm-paye, .tm-dialogue .btn-p'); };
// Propositions prêtes de chaque carte de la bande : « 2 2 1 0 ».
const pretesParCarte = page => page.evaluate(async () => {
  const base = await new Promise(ok => { const r = indexedDB.open('tm_optim', 1); r.onsuccess = () => ok(r.result); });
  const l = await new Promise(ok => { const q = base.transaction('cartes').objectStore('cartes').getAll(); q.onsuccess = () => ok(q.result); }); base.close();
  return TMSeries.cartesVue().map(c => { const s = l.find(x => x.id === c.id); return s ? s.associations.filter(a => a.etat === 'prete').length : 0; }).join(' ');
});
const attendre = async (page, v) => { let p; for (let i = 0; i < 120; i++) { p = await pretesParCarte(page); if (p === v) break; await page.waitForTimeout(500); } await page.waitForTimeout(2500); return pretesParCarte(page); };
const ouvrir = async (page, i) => {
  const de = await page.evaluate(k => { const c = TMCartes.courante(); document.querySelectorAll('#lot-bande .lb-v .lb-img')[k].click(); return c; }, i);
  await page.waitForFunction(c => TMCartes.courante() !== c, de, { timeout: 15000 });
};

module.exports = [
  // 327 : la carte signalée perd sa coche ; regardée et validée, elle n'est plus signalée, même rouverte ; modifiée, elle peut l'être.
  { nom: 'alerte-retire-la-coche-puis-se-tait', noeud: async page => {
    const out = {}; await serie(page); await page.evaluate(DISQUE);
    await page.evaluate(async () => {
      for (let n = 1; n <= 2; n++) {
        await T.demarrer('green_normal'); T.clic('requisites/min_medium'); T.deposer('resources/plant', 250, 120); await T.pause(80); TMErgo.applyTitle('Carte ' + n); TMNum.depuisSauvegarde({ serie: 'B', num: n });
        const c = document.createElement('canvas'); c.width = 60; c.height = 40; c.getContext('2d').fillRect(0, 0, 60, 40); TMImport.placeArt(c, TMErgo.templateName(), 'x', 'entiere');
        T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately(); await TMCartes.enregistrer(true); await TMCartes.marquer({ valide: true });
      }
      const r = (await TMCartes.liste()).find(x => x.num === 1), l = JSON.parse(r.json); l.splice(l.findIndex(c => /min_medium/.test(c.cle || '')), 1); r.json = JSON.stringify(l); await TMCartes.ecrireCarte(r);
    });
    const coches = () => page.evaluate(async () => (await TMCartes.liste()).sort((a, b) => a.num - b.num).map(r => !!r.valide));
    const bilan = async () => (await exporter(page)).bilan.filter(t => !/fichiers|images? dans|RAW dans|Fermer/.test(t));
    out.premier = [await bilan(), await coches()];
    await page.click('.es-ouvrir'); await page.waitForTimeout(1200); out.encoreNonValidee = await bilan();
    await page.evaluate(() => TMSeries.basculerValide()); await page.waitForTimeout(500); out.validee = [await bilan(), await coches()];
    await page.evaluate(async () => { for (const n of [2, 1]) { await TMCartes.ouvrirCarte((await TMCartes.liste()).find(r => r.num === n).id); await TMCartes.attendrePret(); autoSaveImmediately(); await TMCartes.enregistrer(true); } });
    out.rouverte = [await bilan(), await coches()];
    await page.evaluate(async () => { TMErgo.applyTitle('Carte changée'); drawProject(); saveToHistory(); autoSaveImmediately(); await TMCartes.enregistrer(true); });
    out.modifiee = [await bilan(), await coches()]; return out;
  } },
  // 327 : la vraie B83 : une barre de prérequis posée à la main DANS l'effet n'est pas un prérequis perdu.
  { nom: 'barre-de-prerequis-dans-l-effet', noeud: async page => {
    await serie(page); await page.evaluate(DISQUE);
    await page.evaluate(async () => { await T.demarrer('blue_normal'); T.deposer('requisites/min_medium', 296, 286); T.deposer('tiles/ocean', 299, 285); await T.pause(100); TMErgo.applyTitle('Marée réglable'); TMNum.depuisSauvegarde({ serie: 'B', num: 83 }); T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately(); await TMCartes.enregistrer(true); });
    return { libre: await page.evaluate(() => T.ids().map(i => aLayers[i]).filter(l => l._reqLibre).length), bilan: (await exporter(page)).bilan };
  } },
  // 327 : la copie cachée demande la version de la page ; si le serveur en donne une autre, on le dit au lieu de vérifier avec.
  { nom: 'copie-cachee-meme-version', noeud: async (page, { serveur }) => {
    const out = {}, essai = () => page.evaluate(() => { let c; return TMExportSerie.ouvrirCoulisses(f => { c = f; }).then(f => { const m = /^\?v=[0-9a-f]{10}$/.test(f.contentWindow.location.search); f.remove(); return m; }, e => { c.remove(); return e.message; }); });
    out.adresseAvecVersion = await essai();
    await page.route(u => u.href.startsWith(serveur.url) && /tm_cardmaker\.html\?v=/.test(u.href), async r => { const p = await r.fetch(); await r.fulfill({ response: p, body: (await p.text()).replace(/\?v=[0-9a-f]{10}/g, '?v=0000000000') }); });
    out.siteMisAJour = await essai(); return out;
  } },
  // 338 (remplace 326) : cinq cartes envoyées d'un coup : les 4 propositions de la carte affichée, puis les 4 de la suivante, et on
  // s'arrête là ; la suite quand on avance. La suivante commence sans attendre un choix (la proposition 1 est toujours affichée).
  { nom: 'deux-propositions-puis-carte-suivante', noeud: async page => {
    const { journal, attente } = await poserIA(page), out = {}, images = () => journal.filter(x => /^image/.test(x)).length; await serie(page); attente.image = 250;
    await choisir(page, ['a.jpg', 'b.jpg', 'c.jpg', 'd.jpg', 'e.jpg']); out.question = await page.waitForSelector('.tm-dialogue').then(d => d.innerText()).then(t => t.split('\n').filter(x => /propositions/.test(x))); await oui(page); await pretes(page, 1);
    out.ordre = []; for (let i = 0; i < 400; i++) { const p = await pretesParCarte(page); if (out.ordre[out.ordre.length - 1] !== p) out.ordre.push(p); if (p === '2 2 0 0 0') break; await page.waitForTimeout(60); }
    // L'ordre seul compte (une étape peut passer entre deux regards) : jamais la carte 2 avant que la carte 1 soit complète.
    out.ordre = { respecte: out.ordre.every(p => { const [a, b, ...x] = p.split(' ').map(Number); return (b === 0 || a === 2) && x.every(n => !n); }), fin: out.ordre.pop() };
    out.depart = await attendre(page, '2 2 0 0 0'); out.images = images(); out.position = await page.evaluate(() => TMOptim.etat().pos);
    await page.click('[data-o="suiv"]'); out.proposition2 = await attendre(page, '2 2 0 0 0');
    await ouvrir(page, 1); await pretes(page, 2); out.carte2 = await page.evaluate(() => ({ position: TMOptim.etat().pos, texte: document.querySelector('.opt-pos').textContent })); out.bandeCarte2 = await attendre(page, '2 2 2 0 0');
    await ouvrir(page, 4); out.derniereCarte = await attendre(page, '2 2 2 0 2'); out.imagesEnTout = images(); return out;
  } },
  // 326 : image refusée : relancée une fois sans rien dire, puis proposition suivante ; clé refusée : message, aucune relance.
  { nom: 'echec-relance-puis-suivante', noeud: async page => {
    const { journal } = await poserIA(page), out = {}, vus = []; let panne = p => /Caméléons/.test(p) && 500;
    await page.route(/images\/generations/, async r => {
      if (r.request().method() === 'OPTIONS') return r.fallback(); const p = JSON.parse(r.request().postData()).prompt, st = panne(p); vus.push(p.slice(0, 22) + (st ? ' : ' + st : ''));
      return st ? r.fulfill({ status: st, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ error: { message: 'x' } }) }) : r.fallback();
    });
    await serie(page); await page.evaluate(() => localStorage.setItem('tm_optim_avance_490', '1')); const lire = () => page.evaluate(() => { const s = TMOptim.etat(); return { titres: s.associations.map(a => a.titre + ' : ' + a.etat), erreur: s.erreur }; });
    await choisir(page, ['a.jpg']); await pretes(page, 2); out.passeALaSuivante = await lire(); out.demandes = vus.splice(0);
    await page.click('[data-o="suiv"]'); await page.waitForTimeout(1200); panne = () => 401; await page.click('[data-o="suiv"]'); await page.waitForFunction(() => TMOptim.etat().erreur, null, { timeout: 15000 }); out.cleRefusee = await lire(); out.demandesCle = vus.splice(0); out.recherches = journal.filter(x => /associations/.test(x)).length;
    return out;
  } },
  // 325 et 339 : les mêmes cartes officielles, avec leurs vraies données, envoyées à Claude et à ChatGPT ; trois affichées dans les deux
  // « Pourquoi ? » : prérequis, prix de la carte, prix proposé (11 : l'avis compare la carte n° 3, le site vérifie).
  { nom: 'trois-cartes-proches-dans-pourquoi', noeud: async page => {
    await page.setViewportSize({ width: 2400, height: 1000 }); const out = {}, demandes = {};
    const s = JSON.parse(JSON.stringify(SYNTHESE)); s.resume = [{ changement: 'baisser le coût de 13 à 11', quoi: 'cout', valeur: '11', pourquoi: 'Trop chère.' }];
    s.proches = [1, 2, 3, 4, 5, 6, 7, 8].map(n => ({ numero: n, choix: 'Raison de la carte ' + n }));
    await poserIA(page, { synthese: s });
    await page.route(/^https:\/\/(api\.anthropic\.com|api\.openai\.com)\//, async r => {
      const q = r.request(); if (q.method() === 'OPTIONS') return r.fallback(); const c = JSON.parse(q.postData()), t = JSON.stringify(c), m = /CARTES OFFICIELLES PROCHES, choisies.*?synthese\.proches/.exec(t);
      demandes[/anthropic/.test(q.url()) ? 'claude' : 'gpt'] = m && m[0];
      if (!/anthropic/.test(q.url())) return r.fallback();
      const BILAN = { cardFound: true, name: 'x', kind: 'active', cost: 13, tags: [], items: [], requirement: { kind: 'none', label: '', amount: null, tag: null }, scaling: null, engine: null, synthese: s, iconography: {}, clarity: {}, proposals: [] };
      return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(BILAN) }], usage: { input_tokens: 1, output_tokens: 1 }, model: c.model, stop_reason: 'end_turn' }) });
    });
    await serie(page); await page.evaluate(f => { TMImport.creer(f); return TMCartes.enregistrer(true); }, FICHES.mimetiques); await page.waitForTimeout(800);
    await page.evaluate(() => { TMBalance.startBackground(); TMAvisGPT.lancer(); }); await page.waitForFunction(() => TMBalance.bgState().has && TMAvisGPT.etat().has); await page.waitForTimeout(700);
    out.donnees = demandes.claude.split('\\n'); out.memesCartesAuxDeux = demandes.claude === demandes.gpt;
    for (const k of ['claude', 'gpt']) { await page.click('[data-zr="pourquoi"][data-k="' + k + '0"]'); await page.waitForTimeout(200); }
    out.pourquoi = await page.evaluate(() => [...document.querySelectorAll('.zr-pq')].map(p => p.innerText.split('\n').filter(Boolean)));
    out.lien = await page.evaluate(() => [...document.querySelectorAll('.zr-ligne[data-ia="gpt"] .tm-proche a')].map(a => a.getAttribute('href')));
    // « Appliquer » change le coût : la carte de l'avis reste la même. Avis complet, puis avis d'avant ce point (sans carte), puis avis des points 325 à 338 (une seule carte).
    await page.click('.zr-chg .sy-app'); await page.waitForTimeout(500);
    await page.evaluate(() => TMAvisGPT.montrer()); out.avisComplet = await page.evaluate(() => [...document.querySelectorAll('#gpt-body .tm-proches')].map(p => p.innerText.split('\n').filter(Boolean)));
    out.ancienAvis = await page.evaluate(() => { const d = document.createElement('div'); const lu = h => { d.innerHTML = h; return [...d.querySelectorAll('.tm-proche')].map(x => [...x.children].map(y => y.textContent).join(' | ')); }; return { sansCarte: lu(TMProches.encadre({}, true)), autreCarte: TMProches.encadre({}, false), une: lu(TMProches.encadre(TMSynthese.nettoyer({ proche: { carte: 'Viral Enhancers', effet: 'e', differences: ['d'], prix: '9 + 1 : 10 M€' } }), true)) }; });
    if (process.env.PHOTO) { await page.evaluate(() => document.querySelector('#gpt-close').click()); await page.waitForTimeout(300); await page.screenshot({ path: process.env.PHOTO }); await page.evaluate(() => TMAvisGPT.montrer()); await page.screenshot({ path: process.env.PHOTO.replace('.png', '-2.png') }); }
    return out;
  } },
  // 331 : la règle choisie sous l'astérisque change le texte : automatique ou repris d'une image, aimant allumé ou coupé, astérisque
  // posée aimant coupé (reliée à l'icône qu'elle touche), règle tapée à la main, règle retirée. Le reste du texte ne change pas.
  { nom: 'asterisque-change-le-texte', noeud: async page => {
    const out = {};
    const cas = { automatique: {}, sansAimant: { coupe: 1 }, repris: { texte: '(Nécessite une température d’au moins\n-12°C. Gagnez 1 plante. Ajoutez\n1 animal sur cette carte.)' },
      reprisSansAimant: { coupe: 1, texte: '(Nécessite -12°C. Gagnez 1 plante. Ajoutez\n1 animal sur cette carte.)' }, tournure: { texte: 'Gagnez 1 plante et ajoutez un animal à cette carte.\n1 PV par animal sur cette carte.' },
      etrangere: { texte: 'Un texte sans rapport.' }, deposeeSansAimant: { coupe: 1, libre: 1, texte: '(Gagnez 1 plante. Ajoutez 1 animal sur cette carte.)' } };
    for (const nom of Object.keys(cas)) out[nom] = await page.evaluate(async c => {
      document.querySelectorAll('.toast, #tm-toast, #ergo-toast').forEach(x => { x.textContent = ''; }); await T.demarrer('green_normal'); T.clic('resources/plant'); await T.pause(50); const an = T.clic('resources/animal'); await T.pause(100);
      const d = aLayers[TMErgo.roles().description], geo = () => [aLayers[an].x, aLayers[an].y].join();
      if (c.texte) { d.data = c.texte; delete d._autoText; delete d._autoFull; }
      aLayers.dragdropdiv0._magOff = !!c.coupe; const place = geo(), r = [];
      const ast = () => Object.keys(aLayers).find(k => aLayers[k].iNum !== undefined && blockList[aLayers[k].iNum].src === 'asterisc');
      if (c.libre) { const l = aLayers[an]; T.deposer('misc/asterisc', Math.round(l.x + l.width + 14), Math.round(l.y + 10)); } else TMErgo.toggleAst(an);
      await T.pause(150);
      const regle = async v => { T.selectionner(ast()); drawProject(); await T.pause(100); const s = document.querySelector('#ast-menu select'); s.value = v; s.onchange(); await T.pause(150);
        // Point 602 : le texte ne parle pas de l'icône : une question remplace l'ancien message.
        const q = [...document.querySelectorAll('.tm-dialogue .btn')].find(x => /Garder mon texte/.test(x.textContent)); if (q) { r.push(q.closest('.tm-dialogue').querySelector('p').textContent); q.click(); await T.pause(50); } };
      if (c.libre) { await regle('free'); const z = document.querySelector('.tm-dialogue input, .tm-dialogue textarea'); z.value = 'sur une autre carte'; document.querySelector('.tm-dialogue .btn-o, .tm-dialogue .btn-p').click(); await T.pause(200); }
      else await regle('r0');
      r.push(d.data); await regle('r1'); r.push(d.data); TMErgo.toggleAst(an); await T.pause(150); r.push(d.data);
      if (c.coupe) r.push('icône en place : ' + (geo() === place));
      return r;
    }, cas[nom]);
    return out;
  } },
  // 332 : ◀ sous l'icône (vrais clics) : M€ d'une boîte de production : 1, −1, −2… puis retour ; X ou 1 est un plancher, jamais de disparition.
  { nom: 'fleche-moins-sans-disparition', image: true, page: async () => {
    const out = {}; T.dansBoite = (b, cle) => { const o = aLayers[b]; return T.deposer(cle, Math.round(o.x + o.width / 2), Math.round(o.y + o.height * 0.8)); };
    const clic = async (id, t) => { if (selectedLayerId !== id) T.selectionner(id); drawProject(); await T.pause(60); const b = [...document.querySelectorAll('#sm-stepper button')].find(x => x.textContent === t); if (b) b.click(); await T.pause(60); };
    const etat = id => aLayers[id] ? (document.querySelector('#sm-stepper .sm-n') || {}).textContent : 'DISPARUE';
    const suite = async (id, l) => { const r = []; for (const t of l) { await clic(id, t); r.push(t + ' ' + etat(id)); } return r; };
    await T.demarrer('green_normal'); const b = T.deposerBoite('production', 300, 900), m = T.dansBoite(b, 'misc/megacredit'); T.dansBoite(b, 'resources/plant');
    out.boite = await suite(m, ['◀', '◀', '◀', '▶']); out.texte = T.textes().description;
    out.retour = await suite(m, ['▶', '▶', '▶', '◀', 'X', '◀', '◀', '▶']); out.texteRetour = T.textes().description;
    const p = Object.keys(aLayers).find(k => aLayers[k].iNum !== undefined && blockList[aLayers[k].iNum].src === 'plant'); out.planteDansBoite = await suite(p, ['◀', '◀', '◀', '▶']);
    T.deselectionner(); const q = T.clic('resources/steel'); out.acierDuCorps = await suite(q, ['◀', '◀', '◀', '▶']);
    TMErgo.changeN(m, -1, true); T.deselectionner(); await T.attendreImages(); drawProject(); return out;
  } },
  // 333 et 334 : carte optimisée, validée, dévalidée : coche cliquable (rien devant elle), bouton sous la carte de retour, couleurs de Fichier.
  { nom: 'devalider-puis-revalider', noeud: async page => {
    await page.setViewportSize({ width: 1850, height: 1000 }); await poserIA(page); await serie(page);
    await page.evaluate(async f => { localStorage.setItem('tm_import_key', 'cle-de-test-claude'); localStorage.setItem('tm_openai_key', 'cle-de-test-openai'); TMImport.creer(f); await T.pause(500); autoSaveImmediately(); await TMCartes.enregistrer(true); TMOptim.demarrer(); }, FICHES.mimetiques);
    await pretes(page, 1);
    // Le cas de Julien : la marque « préparée en coulisses » est restée sur la carte ouverte.
    await page.evaluate(() => TMCartes.marquer({ aOptimiser: true })); await page.waitForTimeout(600);
    const vue = () => page.evaluate(() => {
      const ok = document.querySelector('#lot-bande .lb-v.en-cours .lb-ok'), r = ok.getBoundingClientRect(), f = document.getElementById('btn-valider-carte'), o = document.getElementById('opt-valider');
      return { devant: document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === ok, bandeau: !!document.querySelector('.lb-v.en-cours .lb-optim'), fichier: f.textContent + ' ' + getComputedStyle(f).backgroundColor, sousLaCarte: !!o && !o.classList.contains('cache') };
    });
    const out = { avant: await vue() };
    for (const k of ['validee', 'devalidee', 'revalidee']) { await page.click(k === 'revalidee' ? '#opt-valider' : '#lot-bande .lb-v.en-cours .lb-ok'); await page.mouse.move(900, 950); await page.waitForTimeout(900); out[k] = await vue(); }
    return out;
  } }
];
