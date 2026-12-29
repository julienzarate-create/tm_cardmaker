// Point 688 (29 décembre 2026) : deux onglets du site ouverts en même temps (même navigateur, mémoire partagée). AUCUN appel réel.
'use strict';
const path = require('path');
const AIDE = path.join(__dirname, '..', 'outils', 'aide-page.js');
const VOILE = '#onglet-voile:not(.cache)';

// Deuxième onglet du même navigateur : les réseaux extérieurs restent coupés, les erreurs JavaScript vont dans le journal du scénario.
async function onglet(ctx, serveur, journal, page) {
  const p = page || await ctx.newPage();
  if (!page) {
    p.on('pageerror', e => journal.push('ERREUR JS (onglet 2) : ' + e.message));
    p.on('dialog', d => d.accept().catch(() => {}));
    await p.route(u => !u.href.startsWith(serveur.url), r => r.abort());
    await p.goto(serveur.url + '/tm_cardmaker.html');
  }
  await pret(p); return p;
}
async function pret(p) { await p.waitForFunction(() => window.TMCartes && !_ecritureSuspendue.demarrage && !_ecritureSuspendue.images); await p.evaluate(() => document.fonts.ready); await p.addScriptTag({ path: AIDE }); await p.waitForTimeout(500); }
async function f5(p) { await p.reload(); await pret(p); }
const creer = (p, titre, image) => p.evaluate(async ([t, im]) => {
  await T.demarrer('green_normal'); T.clic('resources/plant'); TMErgo.applyTitle(t);
  if (im) { const c = document.createElement('canvas'); c.width = 60; c.height = 40; c.getContext('2d').fillRect(0, 0, 60, 40); TMImport.placeArt(c, TMErgo.templateName(), 'x', 'entiere'); }
  T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately(); await TMCartes.enregistrer(true); return TMCartes.courante();
}, [titre, !!image]);
const titrer = (p, t) => p.evaluate(async t => { TMErgo.applyTitle(t); drawProject(); saveToHistory(); autoSaveImmediately(); }, t);
const ecrire = p => p.evaluate(() => TMCartes.enregistrer());
const affiche = p => p.evaluate(() => ({ titre: TMErgo.cardTexts().title, images: Object.values(aLayers).filter(l => /embedded|userFile/.test(l.type)).length }));
const fiches = p => p.evaluate(async () => (await TMCartes.liste()).map(r => r.titre).sort());
const titreDe = (p, id) => p.evaluate(id => TMCartes.lire(id).then(r => r && r.titre), id);
const voile = p => p.locator(VOILE).count().then(n => n > 0);

module.exports = [
  // Le bug d'origine : F5 dans l'onglet 2 mettait la carte de l'onglet 1 dans la fiche de l'onglet 2.
  { nom: 'chaque-onglet-garde-sa-carte', noeud: async (a, { serveur, ctx, journal }) => {
    const out = {}, idA = await creer(a, 'Carte A', true), b = await onglet(ctx, serveur, journal);
    out.ongletNeufVide = await b.evaluate(() => ({ accueil: document.getElementById('start-screen').style.display !== 'none', revenir: !document.getElementById('start-back').disabled })); out.voileNeuf = await voile(b);
    const idB = await creer(b, 'Carte B', true); out.differentes = idA !== idB;
    await titrer(a, 'Carte A retouchée'); await ecrire(a);
    await f5(b); out.b = await affiche(b); out.memeCarteB = await b.evaluate(() => TMCartes.courante()) === idB;
    await titrer(b, 'Carte B retouchée'); await ecrire(b); await f5(a); out.a = await affiche(a);
    // Retouche pas encore rangée dans « Mes cartes » au moment du F5 : gardée.
    await titrer(b, 'Carte B juste avant F5'); await f5(b); out.bJusteAvant = (await affiche(b)).titre; await ecrire(b);
    out.fiches = await fiches(a); out.voiles = [await voile(a), await voile(b)];
    // Les deux onglets fermés, un neuf reprend la dernière carte écrite, sans la mélanger.
    await b.close(); await a.evaluate(() => { window.onbeforeunload = null; }); const c = await ctx.newPage(); await a.close();
    await c.goto(serveur.url + '/tm_cardmaker.html'); await onglet(ctx, serveur, journal, c);
    const d = await c.evaluate(() => TMCartes.courante()); out.reprise = { titre: (await affiche(c)).titre, memeFiche: await titreDe(c, d) };
    return out;
  } },
  // La même carte ouverte deux fois : voile, « Travailler ici », rien d'écrasé.
  { nom: 'meme-carte-dans-deux-onglets', noeud: async (a, { serveur, ctx, journal }) => {
    const out = {}, id = await creer(a, 'Partagée', true), b = await onglet(ctx, serveur, journal);
    await b.evaluate(id => TMCartes.ouvrirCarte(id), id); await b.waitForSelector(VOILE);
    out.message = await b.evaluate(() => Array.from(document.querySelectorAll('#onglet-voile h3, #onglet-voile p, #onglet-voile button')).map(e => e.textContent)); out.voileA = await voile(a);
    await titrer(b, 'Ne doit pas être écrit'); await b.evaluate(() => TMCartes.enregistrer(true)); out.protegee = await titreDe(a, id);
    await b.keyboard.press('Delete'); await f5(b); out.voileApresF5 = await voile(b); out.bRelue = await affiche(b);
    // Une retouche de l'onglet 1 encore en attente est enregistrée avant d'être rendue.
    await titrer(a, 'Retouche du premier onglet');
    await b.evaluate(() => hideStart()); await b.click('#onglet-voile .btn-p'); await b.waitForSelector('#onglet-voile', { state: 'hidden' }); await a.waitForSelector(VOILE);
    out.reprise = await affiche(b); out.voileDansA = await a.locator('#onglet-voile h3').textContent();
    await titrer(b, 'Suite dans le deuxième'); await ecrire(b); await titrer(a, 'Vieille version'); await a.evaluate(() => TMCartes.enregistrer(true)); out.finale = await titreDe(b, id);
    // L'onglet 2 se ferme : F5 dans l'onglet 1 rend la dernière version, modifiable.
    await b.close(); await f5(a); out.a = await affiche(a); out.voileFin = await voile(a); await titrer(a, 'Encore modifiable'); await ecrire(a); out.modifiable = await titreDe(a, id);
    return out;
  } },
  // Onglet endormi par Chrome : la carte a avancé ailleurs, son rechargement ne ramène pas l'ancienne version.
  { nom: 'onglet-endormi-puis-recharge', noeud: async (a, { serveur, ctx, journal }) => {
    const out = {}, id = await creer(a, 'Avant la sieste'), memoire = await a.evaluate(() => Object.assign({}, sessionStorage)); await a.goto('about:blank');
    const b = await onglet(ctx, serveur, journal); out.reprisDansB = (await affiche(b)).titre;
    await titrer(b, 'Avancée ailleurs'); await ecrire(b); await b.evaluate(() => T.demarrer('red_normal'));
    await a.goto(serveur.url + '/css/site.css'); await a.evaluate(m => { sessionStorage.clear(); Object.keys(m).forEach(k => sessionStorage.setItem(k, m[k])); }, memoire); await a.goto(serveur.url + '/tm_cardmaker.html'); await pret(a);
    out.reveil = (await affiche(a)).titre; out.memeCarte = await a.evaluate(() => TMCartes.courante()) === id; await titrer(a, 'Puis reprise'); await ecrire(a); out.fiche = await titreDe(b, id);
    return out;
  } },
  // Bande, numéros, série choisie et suppression entre onglets.
  { nom: 'bande-et-numeros-entre-onglets', noeud: async (a, { serveur, ctx, journal }) => {
    const out = {};
    await a.evaluate(async () => { for (const c of ['B', 'C']) await TMCartes.ecrireSerie({ id: 's' + c, code: c, nom: 'Série ' + c, icones: [], cree: 1 }); TMNum.choisirSerie('B'); TMCartes.activerSerie('sB'); });
    const id1 = await creer(a, 'Une'), b = await onglet(ctx, serveur, journal); await b.evaluate(() => TMNum.choisirSerie('B')); const id2 = await creer(b, 'Deux');
    const num = p => p.evaluate(() => TMNum.codePour(TMNum.etat().serie, TMNum.etat().num)), bande = p => p.evaluate(() => Array.from(document.querySelectorAll('#lot-bande .lb-v[data-id]')).map(v => v.textContent.replace(/\s+/g, ' ').trim()));
    out.numeros = [await num(a), await num(b)];
    const montree = async (p, n) => { await p.bringToFront(); await p.waitForFunction(n => document.querySelectorAll('#lot-bande .lb-v[data-id]').length === n, n, { timeout: 5000 }).catch(() => {}); return bande(p); };
    out.bandeA = await montree(a, 2);
    // Série C choisie dans l'onglet 2 : la prochaine carte de l'onglet 1 reste dans la série B.
    await b.evaluate(() => TMNum.choisirSerie('C')); await creer(a, 'Trois'); out.suivanteA = await num(a); await creer(b, 'Autre série'); out.suivanteB = await num(b);
    // « Une » supprimée puis série renumérotée dans l'onglet 2 : la carte ouverte dans l'onglet 1 prend son nouveau numéro et le garde.
    await b.evaluate(async id => { await TMCartes.effacerCartes([id]); const l = (await TMCartes.liste()).filter(c => c.serie === 'B').sort((x, y) => x.num - y.num); await TMCartes.renumeroter(l.map(c => c.id)); }, id1);
    await a.waitForFunction(() => TMNum.etat().num === 2, null, { timeout: 5000 }).catch(() => {}); out.renumerotee = await num(a); await titrer(a, 'Trois bis'); await ecrire(a);
    out.fiches = await a.evaluate(async () => (await TMCartes.liste()).map(r => r.serie + r.num + ' ' + r.titre + ' ' + JSON.parse(r.json)[0].num).sort());
    // Carte supprimée dans l'onglet 2 alors qu'elle est ouverte dans l'onglet 1 : elle ne revient pas toute seule.
    const idA = await a.evaluate(() => TMCartes.courante()); await b.evaluate(id => TMCartes.effacerCartes([id]), idA); await a.waitForFunction(id => TMCartes.courante() !== id, idA, { timeout: 5000 }).catch(() => {});
    await a.evaluate(() => { drawProject(); autoSaveImmediately(); return TMCartes.enregistrer(); }); out.apresSuppression = await fiches(a); out.deuxLa = !!(await titreDe(a, id2)); out.bandeFin = await montree(a, 1);
    return out;
  } }
];
