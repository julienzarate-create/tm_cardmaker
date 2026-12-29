// Compte et synchro (29 décembre 2026) : deux ordinateurs (deux navigateurs séparés) et un faux Supabase local. AUCUN appel réel.
'use strict';
const path = require('path'), faux = require('../outils/faux-supabase.js');
const EMAIL = 'essai@exemple.fr', MDP = 'motdepasse1', AIDE = path.join(__dirname, '../outils/aide-page.js');

// Ouvre des « ordinateurs » ; tout est refermé à la fin, même en cas d'échec.
const avec = fn => async (page, o) => {
  const S = await faux(), ctxs = [], erreurs = [];
  async function pret(p) { await p.addScriptTag({ path: AIDE }); await p.evaluate(() => T.attendreImages()); await p.waitForFunction(() => window.TMCompte && window.TMOptim); }
  async function pc(avant) {
    const c = await page.context().browser().newContext({ viewport: { width: 1600, height: 1000 }, locale: 'fr-FR', timezoneId: 'Europe/Paris', reducedMotion: 'reduce' }); ctxs.push(c); c.setDefaultTimeout(15000);
    await c.addInitScript(S.redirection); if (avant) await c.addInitScript(avant);
    const p = await c.newPage(); p.on('pageerror', e => erreurs.push(e.message));
    await p.route(u => !u.href.startsWith('http://127.0.0.1') && !u.href.startsWith('http://localhost') && !/^(data|blob):/.test(u.href), r => r.abort());
    p.recharger = async () => { await p.goto(o.serveur.url + '/tm_cardmaker.html'); await pret(p); };
    await p.recharger(); return p;
  }
  try { const r = await fn(pc, S).catch(async e => {
    // En cas d'échec : ce que montre chaque « ordinateur ».
    const l = await Promise.all(ctxs.map(c => c.pages()[0].evaluate(() => JSON.stringify([TMCompte.etat(), TMSynchro.etat(), (document.getElementById('compte-corps') || {}).innerText])).catch(x => String(x))));
    throw new Error(String(e.message).split('\n')[0] + ' ' + e.stack.split('\n').filter(x => /119-/.test(x)).map(x => x.trim().replace(/.*js:/, '')).join(' < ') + '\n' + l.join('\n') + '\n' + erreurs.join('\n'));
  }); return Object.assign(r, { erreursPages: erreurs }); } finally { for (const c of ctxs) await c.close(); S.fermer(); }
};
// Une carte avec une illustration de cette couleur.
const carte = (p, coul, titre) => p.evaluate(async ([coul, titre]) => {
  await T.demarrer('green_normal'); const c = document.createElement('canvas'); c.width = 900; c.height = 700; const x = c.getContext('2d'); x.fillStyle = coul; x.fillRect(0, 0, 900, 700); x.fillStyle = '#fff'; x.fillRect(90, 90, 200, 200);
  TMErgo.useArtCanvas(c); await T.attendreImages(); aLayers[TMErgo.cardTexts().titleId].data = titre; drawProject(); saveToHistory(); autoSaveImmediately(); await TMCartes.enregistrer(true); return TMCartes.courante();
}, [coul, titre]);
const poser = (p, cle, x, y) => p.evaluate(async ([cle, x, y]) => { T.deposer(cle, x, y); saveToHistory(); autoSaveImmediately(); await TMCartes.enregistrer(); }, [cle, x, y]);
const tour = p => p.evaluate(async () => { await TMSynchro.tour({ tout: true }); const e = TMSynchro.etat(); return e.etat + (e.message ? ' : ' + e.message : ''); });
const vue = (p, v) => p.waitForFunction(v => TMCompte.etat().vue === v && !/Calcul du poids/.test((document.getElementById('compte-corps') || {}).innerText), v, { timeout: 15000 });
const texte = p => p.evaluate(() => document.getElementById('compte-corps').innerText.replace(/\s+/g, ' ').trim());
const formulaire = async (p, mdp) => { await p.fill('#compte-corps [name=email]', EMAIL); await p.fill('#compte-corps [name=mdp]', mdp || MDP); await p.click('#compte-corps [type=submit]'); };
const connecter = async p => { await p.click('#compte-btn'); await formulaire(p); };
const creer = async p => { await p.click('#compte-btn'); await p.click('[data-cpt=vers-creer]'); await formulaire(p); };
const cartes = p => p.evaluate(async () => (await TMCartes.liste()).map(c => c.titre).sort());
const versions = S => [...S.b.lignes.values()].filter(l => /cartes\|cartes/.test(l.cle)).map(l => l.version).sort();
const envoyer = async p => { await creer(p); await vue(p, 'envoi'); await p.click('[data-cpt=envoyer]'); await vue(p, 'bilan'); };

module.exports = [
  // Copie RAW d'abord (dossier choisi), envoi, puis un ordinateur vide reçoit tout ; rouvrir ou recharger ne crée aucun changement.
  { nom: 'premier-envoi-et-ordinateur-vide', noeud: avec(async (pc, S) => {
    const out = {}, A = await pc(() => { window.showDirectoryPicker = async () => { const r = await navigator.storage.getDirectory(); return r.getDirectoryHandle('copies', { create: true }); }; });
    await carte(A, '#26c', 'Bleue'); await carte(A, '#c22', 'Rouge');
    await A.evaluate(async () => { await TMCartes.ecrireSerie({ id: 's1', code: 'B', nom: 'Belle', cree: 1 }); localStorage.setItem('tm_import_key', 'sk-ant-essai'); localStorage.setItem('tm_styles_favoris', '["a"]'); localStorage.setItem('tm_dossiers_auto', '1'); });
    out.sansCompte = await A.evaluate(() => ({ bouton: document.getElementById('compte-btn').innerText, biblio: !!window.supabase, suivi: TMSuivi.lie() }));
    await creer(A); await vue(A, 'envoi'); out.envoi = await texte(A); out.rienEnvoye = S.b.lignes.size;
    await A.click('[data-cpt=raw]'); await A.waitForSelector('.cpt-info, .cpt-faute', { timeout: 60000 }); out.raw = await texte(A);
    out.fichiers = await A.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle('copies'), l = []; for await (const k of d.keys()) l.push(k); return l.sort(); });
    await A.click('[data-cpt=envoyer]'); await vue(A, 'bilan'); out.bilan = await texte(A); out.resteIci = await cartes(A);
    out.cleEnClair = JSON.stringify([...S.b.lignes.values()]).includes('sk-ant') || [...S.b.fichiers.values()].some(b => b.includes('sk-ant')); out.dossierEnvoye = [...S.b.lignes.keys()].some(k => /dossiers|carte_courante|compte/.test(k));
    const B = await pc(); await connecter(B); await vue(B, 'bilan'); out.recu = await texte(B);
    await B.recharger(); await B.waitForFunction(() => TMSynchro.etat().etat === 'ok');
    out.surB = { cartes: await cartes(B), series: await B.evaluate(async () => (await TMCartes.series()).map(s => s.nom)), cle: await B.evaluate(() => localStorage.getItem('tm_import_key')), favoris: await B.evaluate(() => localStorage.getItem('tm_styles_favoris')), bouton: await B.evaluate(() => document.getElementById('compte-btn').innerText) };
    for (const t of ['Bleue', 'Rouge']) await B.evaluate(async t => { const c = (await TMCartes.liste()).find(c => c.titre === t); await TMCartes.ouvrirCarte(c.id); await T.attendreImages(); await TMCartes.enregistrer(true); }, t);
    out.images = await B.evaluate(() => TMCartes.imagesPerdues()); await tour(B); await B.recharger(); await tour(B); await tour(A); out.versions = versions(S); out.etats = [await tour(A), await tour(B)];
    return out;
  }) },
  // Une carte modifiée arrive dans l'éditeur ouvert ; hors ligne, rien n'est perdu ; une suppression se propage, une mémoire vidée non.
  { nom: 'changements-hors-ligne-et-suppressions', noeud: avec(async (pc, S) => {
    const out = {}, A = await pc(); const id1 = await carte(A, '#26c', 'Une'), id2 = await carte(A, '#c22', 'Deux'); await envoyer(A); await A.click('[data-cpt=fermer-ok]');
    const B = await pc(); await connecter(B); await vue(B, 'bilan'); await B.recharger(); await B.evaluate(async id => { await TMCartes.ouvrirCarte(id); await T.attendreImages(); }, id2);
    await poser(B, 'resources/heat', 500, 800); await tour(B); await tour(A);
    out.arrive = await A.evaluate(() => [!!T.trouver('resources/heat'), !!TMErgo.artLayer()]); await A.waitForTimeout(1300); await tour(A); out.pasReecrite = versions(S);
    S.coupe = true; await poser(A, 'resources/plant', 300, 800); out.coupe = await tour(A); out.bouton = await A.evaluate(() => document.getElementById('compte-btn').innerText);
    S.coupe = false; await tour(A); await tour(B); out.apresCoupure = await B.evaluate(() => [!!T.trouver('resources/heat'), !!T.trouver('resources/plant')]);
    // Mémoire vidée par le navigateur (rien d'exprès) : rien n'est supprimé ailleurs, et « Tout revérifier » ramène tout.
    await B.evaluate(() => new Promise(ok => { const r = indexedDB.open('tm_mes_cartes'); r.onsuccess = () => { const t = r.result.transaction(['cartes', 'images'], 'readwrite'); TMSuivi.brut.clear.call(t.objectStore('cartes')); TMSuivi.brut.clear.call(t.objectStore('images')); t.oncomplete = () => { r.result.close(); ok(); }; }; }));
    out.videe = (await cartes(B)).length; await B.click('#compte-btn'); await B.click('[data-cpt=reverifier]'); await B.waitForFunction(() => /Vérification finie/.test(document.getElementById('compte-corps').innerText)); await B.evaluate(() => document.getElementById('compte-close').click()); await tour(A); out.revenues = [await cartes(A), await cartes(B)];
    // Suppression exprès, pendant que la carte est ouverte sur l'autre ordinateur.
    await A.evaluate(id => TMCartes.effacerCarte(id), id1); await tour(A); await tour(B); out.supprimee = [await cartes(A), (await cartes(B)).includes('Une')];
    out.etats = [await tour(A), await tour(B)]; return out;
  }) },
  // Même carte modifiée des deux côtés : rien n'est écrasé, trois réponses possibles ; suppression contre modification ; réglages réunis.
  { nom: 'conflits-de-cartes', noeud: avec(async (pc, S) => {
    const out = {}, A = await pc(), id = await carte(A, '#26c', 'Disputée'); await envoyer(A); await A.click('[data-cpt=fermer-ok]');
    const B = await pc(); await connecter(B); await vue(B, 'bilan'); await B.recharger(); await B.evaluate(async id => { await TMCartes.ouvrirCarte(id); await T.attendreImages(); }, id);
    const contient = (p, i) => p.evaluate(async i => { const r = await TMCartes.lire(i); return r && ['heat', 'plant', 'steel', 'titanium'].filter(k => r.json.includes('resources/' + k)); }, i || id);
    const dispute = async (a, b) => { await poser(A, 'resources/' + a, 300, 800); await poser(B, 'resources/' + b, 500, 800); await tour(B); return tour(A); };
    const choisir = async (p, c) => { await p.click('#compte-btn'); await p.waitForSelector('.cpt-versions'); const t = await texte(p); await p.click('[data-cpt=garde-' + c + ']'); await p.waitForFunction(() => TMSynchro.etat().etat === 'ok', null, { timeout: 20000 }); await p.evaluate(() => document.getElementById('compte-close').click()); return t.replace(/\d+ \S+ à \d\d:\d\d/g, 'DATE'); };
    out.etat = await dispute('heat', 'plant'); out.intact = [await contient(A), await contient(B)]; out.question = await choisir(A, 'ici'); await tour(B); out.ici = [await contient(A), await contient(B)];
    await dispute('steel', 'titanium'); await choisir(A, 'autre'); out.autre = [await contient(A), await contient(B), await A.evaluate(() => !!T.trouver('resources/titanium'))];
    await dispute('steel', 'plant'); await choisir(A, 'deux'); await tour(B); out.deux = [(await cartes(A)).length, (await cartes(B)).length];
    await A.evaluate(() => localStorage.setItem('tm_styles_favoris', '["a"]')); await B.evaluate(() => localStorage.setItem('tm_styles_favoris', '["b"]')); await tour(A); await tour(B); await tour(A);
    out.reglages = [await A.evaluate(() => JSON.parse(localStorage.getItem('tm_styles_favoris')).sort()), await B.evaluate(() => JSON.parse(localStorage.getItem('tm_styles_favoris')).sort())];
    await A.evaluate(id => TMCartes.effacerCartes([id]), id); await poser(B, 'resources/heat', 300, 860); await tour(B); out.supprimeeContreModifiee = await tour(A); out.question2 = await choisir(A, 'autre'); out.revenue = !!(await contient(A));
    out.etats = [await tour(A), await tour(B)]; return out;
  }) },
  // Deux ordinateurs qui ont déjà des cartes : tout est gardé des deux côtés. Messages de la connexion.
  { nom: 'reunir-et-connexion', noeud: avec(async (pc, S) => {
    const out = {}, A = await pc(), B = await pc(); await carte(A, '#26c', 'De A'); await carte(B, '#c22', 'De B'); await envoyer(A);
    await B.click('#compte-btn'); await formulaire(B, 'mauvais-mdp'); await B.waitForSelector('.cpt-faute'); out.mauvais = await B.textContent('.cpt-faute');
    await formulaire(B); await vue(B, 'reunion'); out.reunion = await texte(B); await B.click('[data-cpt=reunir]'); await vue(B, 'bilan'); out.bilan = await texte(B); await tour(A); out.cartes = [await cartes(A), await cartes(B)];
    // Mot de passe oublié : le lien de l'e-mail ouvre le site, qui demande le nouveau.
    const C = await pc(); await C.click('#compte-btn'); await C.click('[data-cpt=vers-oubli]'); await C.fill('[name=email]', EMAIL); await C.click('#compte-corps [type=submit]'); await C.waitForSelector('.cpt-info'); out.oubli = await C.textContent('.cpt-info');
    const s = S.session(EMAIL); await C.goto('about:blank'); await C.goto(A.url().split('#')[0] + '#access_token=' + s.access_token + '&expires_at=4000000000&expires_in=3600&refresh_token=' + s.refresh_token + '&token_type=bearer&type=recovery');
    await vue(C, 'nouveau'); await C.fill('[name=mdp]', 'nouveau-secret'); await C.click('#compte-corps [type=submit]'); await vue(C, 'bilan'); out.nouveauMdp = S.comptes.get(EMAIL).mdp === 'nouveau-secret'; out.adressePropre = !/access_token/.test(C.url());
    await A.click('[data-cpt=fermer-ok]'); await A.click('#compte-btn'); await A.click('[data-cpt=deconnexion]'); await vue(A, 'connexion'); out.deconnecte = [await cartes(A), await A.evaluate(() => document.getElementById('compte-btn').innerText)]; return out;
  }) },
  // Compte presque plein (1 Go) : les cartes partent, les images générées qui ne rentrent pas restent ici et c'est dit.
  { nom: 'compte-presque-plein', noeud: avec(async (pc, S) => {
    const out = {}, A = await pc(); await carte(A, '#26c', 'Essentielle');
    await A.evaluate(() => new Promise(ok => { const r = indexedDB.open('tm_galerie', 1); r.onupgradeneeded = () => r.result.createObjectStore('img', { keyPath: 'id' }); r.onsuccess = () => { const t = r.result.transaction('img', 'readwrite'), o = new Uint8Array(3e6); for (let i = 0; i < o.length; i += 999) o[i] = i; t.objectStore('img').put({ id: 'grosse', url: 'data:image/png;base64,' + btoa(Array.from(o, x => String.fromCharCode(x)).join('')) }); t.oncomplete = () => { r.result.close(); ok(); }; }; }));
    S.occupe = 848e6; await creer(A); await vue(A, 'envoi'); await A.waitForFunction(() => /générées et journaux/.test(document.getElementById('compte-corps').innerText)); out.envoi = await texte(A);
    await A.click('[data-cpt=envoyer]'); await vue(A, 'bilan'); out.bilan = await texte(A); out.galerie = [...S.b.lignes.keys()].some(k => /galerie/.test(k)); out.carte = versions(S);
    S.occupe = 100e6; await A.evaluate(() => TMSynchro.place()); await tour(A); out.apres = [[...S.b.lignes.keys()].some(k => /galerie/.test(k)), await A.evaluate(() => TMSynchro.etat().laisses)]; return out;
  }) },
  // Illustrations : sans perte = mêmes points, sinon l'original ; allégée = bien plus petite ; l'image d'ici ne change pas.
  { nom: 'illustrations-allegees', noeud: async page => page.evaluate(async () => {
    const im = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), d = x.createImageData(w, h); for (let y = 0; y < h; y++) for (let k = 0; k < w; k++) d.data.set(fn(k, y), 4 * (y * w + k)); x.putImageData(d, 0, 0); return new Promise(r => c.toBlob(r)); };
    const photo = await im(900, 700, (x, y) => { const v = 120 + 60 * Math.sin(x / 90) + 40 * Math.cos(y / 70) + ((x * 7 + y * 13) % 9); return [v, v * 0.8, 255 - v, 255]; });
    const points = async b => { const i = await createImageBitmap(b), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return TMFormat.sha(new Uint8Array(x.getImageData(0, 0, c.width, c.height).data.buffer)); };
    const voile = await im(900, 700, (x, y) => [(x * 31 + y * 17) % 256, (x * y) % 256, (x + y) % 256, (x * 3 + y * 5) % 256]);
    const s = await TMFormat.alleger(photo, false), l = await TMFormat.alleger(photo, true), v = await TMFormat.alleger(voile, false);
    return { sansPerte: [s.type, s.size < photo.size, await points(s) === await points(photo)], legere: [l.type, l.size < photo.size / 3], transparenteIntacte: await points(v) === await points(voile) };
  }) },
  // Les bases créées par la synchro ont exactement la forme attendue par le site, et celles du site sont toutes dans l'inventaire.
  { nom: 'inventaire-des-bases', noeud: async () => {
    const fs = require('fs'), js = path.join(__dirname, '../../js'), l = []; (function va(d) { fs.readdirSync(d, { withFileTypes: true }).forEach(f => f.isDirectory() ? va(path.join(d, f.name)) : l.push(path.join(d, f.name))); })(js);
    const t = l.filter(f => !/synchro/.test(f)).map(f => fs.readFileSync(f, 'utf8')).join('\n'), noms = new Set([...t.matchAll(/indexedDB\.open\(\s*(?:'([^']+)'|(\w+))/g)].map(m => m[1] || (new RegExp('\\b' + m[2] + "\\s*=\\s*'(tm_[a-z_]+)'").exec(t) || [])[1] || m[2]));
    const suivi = [.../^    (tm_\w+): \{/gm[Symbol.matchAll](fs.readFileSync(path.join(js, 'synchro-suivi.js'), 'utf8'))].map(m => m[1]); return { duSite: [...noms].sort(), suivies: suivi.sort() };
  } }
];
