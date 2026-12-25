// Fonctions qui appellent Claude ou OpenAI (import, équilibrage par Claude, générateur, aide à l'écriture, illustrations).
// AUCUN appel réel : les réponses sont simulées. On enregistre la requête exacte que le site enverrait
// (adresse, en-têtes, consigne, schéma…) et ce que le site affiche avec la réponse.
'use strict';
const crypto = require('crypto'), path = require('path');
const CARTE_TEST = path.join(__dirname, '..', 'fichiers', 'carte-a-importer.jpg');   // image au format exact d'une carte : analysée directement
const PHOTO_TEST = path.join(__dirname, '..', 'fichiers', 'photo-de-carte.jpg');     // photo plus large : passe par l'étape de recadrage

// Remplace les grosses données d'image par leur empreinte (la requête reste comparable, la référence reste petite).
function alleger(v) {
  if (Array.isArray(v)) return v.map(alleger);
  if (v && typeof v === 'object') {
    const o = {};
    Object.keys(v).forEach(k => { o[k] = (k === 'data' && typeof v[k] === 'string' && v[k].length > 500) ? '(image ' + v[k].length + ' car., sha256 ' + crypto.createHash('sha256').update(v[k]).digest('hex').slice(0, 16) + ')' : alleger(v[k]); });
    return o;
  }
  return v;
}
// Pose les fausses API. reponses = liste de réponses servies dans l'ordre (la dernière est répétée).
async function fausseApi(page, reponses) {
  const requetes = []; let n = 0;
  await page.route(/^https:\/\/(api\.anthropic\.com|api\.openai\.com)\//, async route => {
    const rq = route.request(), h = rq.headers(), garde = {};
    ['content-type', 'x-api-key', 'anthropic-version', 'anthropic-dangerous-direct-browser-access', 'authorization'].forEach(k => { if (h[k] !== undefined) garde[k] = h[k]; });
    let corps = rq.postData(); try { corps = alleger(JSON.parse(corps)); } catch (e) {}
    // Formulaire multipart (retouche d'image, Atelier d'images) : champs texte gardés, fichiers remplacés par leur nom.
    if (/^multipart\//.test(h['content-type'] || '')) {
      const brut = (rq.postDataBuffer() || Buffer.alloc(0)).toString('latin1'), champs = {};
      brut.replace(/name="([^"]+)"(; filename="([^"]*)")?\r\n(?:Content-Type: [^\r]*\r\n)?\r\n([\s\S]*?)\r\n--/g, (m, nom, f, fichier, val) => { champs[nom] = f ? '(fichier ' + fichier + ')' : Buffer.from(val, 'latin1').toString('utf8'); return m; });
      corps = champs; garde['content-type'] = 'multipart/form-data';
    }
    requetes.push({ methode: rq.method(), adresse: rq.url(), entetes: garde, corps: corps });
    const r = reponses[Math.min(n++, reponses.length - 1)];
    await route.fulfill({ status: r.status || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(r.body) });
  });
  return requetes;
}
function claude(obj, usage) {
  return { body: { id: 'msg_test', type: 'message', role: 'assistant', stop_reason: 'end_turn', content: [{ type: 'text', text: typeof obj === 'string' ? obj : JSON.stringify(obj) }],
    usage: usage || { input_tokens: 12000, output_tokens: 900, cache_creation_input_tokens: 3000, cache_read_input_tokens: 0 } } };
}
function erreur(status, message) { return { status: status, body: { type: 'error', error: { type: 'x', message: message } } }; }
function memoire(page, prefixes) {
  return page.evaluate(p => { const o = {}; Object.keys(localStorage).sort().forEach(k => { if (p.some(x => k.indexOf(x) === 0)) o[k] = localStorage.getItem(k); }); return o; }, prefixes);
}
const texte = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); return e ? (e.offsetParent === null ? e.textContent : e.innerText).replace(/\n{2,}/g, '\n').split('\n').map(x => x.trim()).filter(Boolean) : null; }, sel);

const FICHE = { cardFound: true, language: 'en', cardType: 'red', layout: 'normal', cost: 21,
  title: { source: 'Comet', fr: 'Comète', coherent: true, short: '', reason: '', shortFlavor: '' }, tags: ['space', 'event'], requirement: null, vp: null, effectAction: null,
  description: { source: 'Raise temperature 1 step and place an ocean tile.', fr: 'Augmentez la température de 1 et placez une tuile Océan.' }, flavor: { source: 'Prepare to be catered!', fr: 'Préparez-vous à être servis !' },
  artPrompt: 'a comet', artBox: { left: 100, top: 210, right: 900, bottom: 530 },
  body: [{ zone: 'body', items: [{ type: 'icon', icon: 'globalparameters/temperature', value: '', otherPlayer: false, marker: '', production: false, yellowOutline: false }, { type: 'icon', icon: 'tiles/ocean', value: '', otherPlayer: false, marker: '', production: false, yellowOutline: false }] }],
  ignored: [], uncertain: [] };
const BILAN = { cardFound: true, name: 'Comète', kind: 'event', cost: 21, tags: ['space', 'event'],
  items: [{ key: 'temperature', qty: 1, label: '1 température', estimate: null }, { key: 'ocean', qty: 1, label: '1 océan', estimate: null }, { key: 'other', qty: 1, label: 'retirer 3 plantes', estimate: 2 }],
  requirement: { kind: 'none', label: '', amount: null, tag: null }, scaling: null, engine: null,
  // Points 166 à 168 : avis synthétique (4 sections, ✔ / ✘, solution, Détails repliés).
  synthese: { style: 'classique', verdict: 'Proche de la valeur attendue.',
    equilibrage: { ok: true, puces: ['D’accord avec le site'], solution: 'Je garderais tel quel.', details: '- Comète officielle : même effet' },
    jouer: { ok: true, puces: ['Milieu de partie', 'Avec Optimal Aerobraking'], solution: 'Je mettrais 1 titane en plus.', details: '' },
    composition: { ok: false, puces: ['Copie de Comète'], solution: 'Je mettrais un effet de glace en plus.', details: '' },
    coherence: { ok: true, puces: ['Titre et effets collent'], solution: 'Je garderais tel quel.', details: '', controles: [{ element: 'titre', statut: 'oui', note: 'comète = océan + chaleur' }, { element: 'ambiance', statut: 'absent', note: '' }] } },
  explanation: 'Carte proche de la valeur attendue.', proposals: [{ label: 'Baisser le coût', why: 'Un peu chère', newCost: 19 }] };

async function ouvrirImport(page) { await page.evaluate(() => { document.querySelector('.imp-open').click(); document.getElementById('imp-key').value = 'cle-de-test-claude'; }); }
const visible = (page, sel) => page.waitForFunction(s => { const e = document.querySelector(s); return e && e.offsetParent !== null; }, sel, { timeout: 8000 });
async function attendreFin(page, sel) { await page.waitForFunction(s => { const e = document.querySelector(s); return e && e.offsetParent !== null; }, sel, { timeout: 8000 }); await page.waitForTimeout(150); }

module.exports = [
  { nom: 'import-analyse-puis-creation', image: true, noeud: async (page) => {
    const requetes = await fausseApi(page, [claude(FICHE)]);
    await ouvrirImport(page);
    await page.setInputFiles('#imp-file', CARTE_TEST);
    // Refonte du 13/12/2026 : plus d'écran de relecture, la carte est créée dès la fin de l'analyse.
    await page.waitForFunction(() => { return document.getElementById('imp-overlay').classList.contains('hidden') && Object.keys(aLayers).some(k => aLayers[k]._isReference); }, null, { timeout: 8000 });
    await page.waitForTimeout(450);
    const statut = await texte(page, '#imp-status'), stats = await texte(page, '#imp-stats');
    return { requetes, statut, stats, bandeau: await page.evaluate(() => document.querySelector('#imp-banner span').textContent), fenetreFermee: await page.evaluate(() => document.getElementById('imp-overlay').classList.contains('hidden')),
      memoire: await memoire(page, ['tm_import']), etat: await page.evaluate(() => T.etat()) };
  } },
  { nom: 'import-recadrage-puis-repli-sans-schema', noeud: async (page) => {
    const requetes = await fausseApi(page, [erreur(400, 'output_config.format: json_schema is not supported'), claude('Voici la fiche : ' + JSON.stringify(FICHE) + ' Fin.')]);
    await ouvrirImport(page);
    await page.setInputFiles('#imp-file', PHOTO_TEST);
    await visible(page, '#imp-crop-go');
    const statutRecadrage = await texte(page, '#imp-status');
    await page.click('#imp-crop-go');
    await page.waitForFunction(() => { return document.getElementById('imp-overlay').classList.contains('hidden') && Object.keys(aLayers).some(k => aLayers[k]._isReference); }, null, { timeout: 8000 });
    await page.waitForTimeout(300);
    return { requetes, statutRecadrage, statut: await texte(page, '#imp-status'), textes: await page.evaluate(() => T.textes()), modele: await page.evaluate(() => currentTemplateName) };
  } },
  { nom: 'import-erreurs', noeud: async (page) => {
    const cas = [erreur(401, 'invalid x-api-key'), erreur(403, 'forbidden'), erreur(429, 'rate limit'), erreur(529, 'overloaded'), erreur(500, 'boom'),
      { body: { stop_reason: 'refusal', content: [], usage: { input_tokens: 10, output_tokens: 1 } } }, claude('pas de json ici'), claude(Object.assign({}, FICHE, { cardFound: false }))];
    const requetes = await fausseApi(page, cas), statuts = [];
    await ouvrirImport(page);
    for (let i = 0; i < cas.length; i++) {
      await page.setInputFiles('#imp-file', PHOTO_TEST);
      await visible(page, '#imp-crop-full');
      await page.click('#imp-crop-full');
      await visible(page, '#imp-step-pick');
      statuts.push(await page.evaluate(() => document.getElementById('imp-status').textContent));
    }
    return { nbRequetes: requetes.length, statuts, stats: await texte(page, '#imp-stats') };
  } },
  { nom: 'equilibrage-par-claude-carte-en-cours', noeud: async (page) => {
    const requetes = await fausseApi(page, [claude(BILAN)]);
    await page.evaluate(async () => {
      await T.demarrer('red_normal'); T.clic('globalparameters/temperature'); T.deselectionner(); T.clic('tiles/ocean'); TMErgo.applyCost(21); TMErgo.applyTitle('Comète');
      localStorage.setItem('tm_import_key', 'cle-de-test-claude');
      TMBalance.open(); document.getElementById('eq-model').value = 'claude-sonnet-5-5';
    });
    await page.click('#eq-current');
    await attendreFin(page, '#eq-result');
    return { requetes, resultat: await texte(page, '#eq-result'), statut: await texte(page, '#eq-status'), memoire: await memoire(page, ['tm_import']) };
  } },
  { nom: 'equilibrage-par-claude-image-et-erreur', noeud: async (page) => {
    const requetes = await fausseApi(page, [erreur(401, 'invalid x-api-key'), erreur(400, 'schema too complex for output_config'), claude(BILAN)]);
    await page.evaluate(() => { localStorage.setItem('tm_import_key', 'cle-de-test-claude'); TMBalance.open(); });
    await page.setInputFiles('#eq-file', CARTE_TEST);
    await page.waitForFunction(() => /Clé (API|Claude) refusée/.test(document.getElementById('eq-status').textContent), null, { timeout: 8000 });
    const statut1 = await texte(page, '#eq-status');
    await page.setInputFiles('#eq-file', CARTE_TEST);
    await attendreFin(page, '#eq-result');
    return { requetes, statut1, resultat: await texte(page, '#eq-result'), statut: await texte(page, '#eq-status') };
  } },
  { nom: 'generateur-une-carte-puis-creation', image: true, noeud: async (page) => {
    // Session 6, points 188 à 194 : une seule version, construite directement dans l'éditeur (point 53, habillage 4 :
    // dès la génération, sans clic sur « Créer cette carte »), avec les compteurs (2 cartes + badge Construction en coin, 2 aciers) et la description écrite d'après les icônes.
    const ico = (icon, extra) => Object.assign({ type: 'icon', icon: icon, value: '', otherPlayer: false, marker: '', production: false, yellowOutline: false }, extra || {});
    const num = v => ({ type: 'number', value: v });
    const fiche = Object.assign({}, FICHE, { cardType: 'green', cost: 12, tags: ['building'], title: Object.assign({}, FICHE.title, { fr: 'Chantier naval', source: 'Chantier naval', short: 'Chantier naval' }),
      description: { source: '', fr: 'Piochez 2 cartes Construction et gagnez 2 aciers.' }, flavor: { source: '', fr: 'On recrute.' },
      requirement: { mode: 'min', icons: ['globalparameters/oxygen'], valueText: '5%' },
      body: [{ zone: 'body', items: [num('2'), ico('resources/card', { marker: 'building' }), num('2'), ico('resources/steel')] },
        { zone: 'body', items: [ico('misc/megacredit', { value: '1', production: true }), { type: 'symbol', value: '/', production: true }, ico('resources/card', { production: true })] }] });
    const clarte = { texteComplet: false, effets: [], description: '', prerequisTexte: '', replis: [], questions: [] };
    const requetes = await fausseApi(page, [claude({ fiche: fiche, balance: Object.assign({}, BILAN, { name: 'Chantier naval', cost: 12, kind: 'automated' }), clarte })]);
    await page.evaluate(() => { localStorage.setItem('tm_import_key', 'cle-de-test-claude'); TMGenerator.open(); document.getElementById('gen-theme').value = 'un chantier naval'; });
    const contraintes = await page.evaluate(() => TMGenerator.constraintsText().replace(/Graine de variété : \d+/, 'Graine de variété : (hasard)').replace(/Piste d’inspiration[^\n]*\n/, ''));
    await page.click('#gen-go');
    await page.waitForFunction(() => document.getElementById('gen-overlay').classList.contains('hidden') && Object.keys(aLayers).length > 5, null, { timeout: 8000 });
    const liste = await texte(page, '#gen-list'), statut = await texte(page, '#gen-status');
    const hist = await page.evaluate(() => JSON.parse(localStorage.getItem('tm_gen_history')).map(h => ({ titre: h.fiche.title.fr, cout: h.fiche.cost, verdict: h.verdict, demande: h.prompt })));
    await page.waitForTimeout(400);
    const fenetreImport = await page.evaluate(() => !document.getElementById('imp-overlay').classList.contains('hidden'));
    const focus = await page.evaluate(() => document.activeElement && document.activeElement.id);
    return { nbRequetes: requetes.length, liste, statut, historique: hist, contraintes, fenetreImportOuverte: fenetreImport, champActif: focus, carte: await page.evaluate(() => T.etat()) };
  } },
  { nom: 'serie-carte-generee-en-arriere-plan', noeud: async (page) => {
    // Habillage 6, points 106 à 111 : carte de série créée en arrière-plan (sans écran ni confirmation), rangée « à ouvrir » à
    // la fin de la bande avec le numéro suivant, puis construite ; point 108 : bandeau « À ne pas toucher » et alerte non bloquante.
    const ico = (icon, extra) => Object.assign({ type: 'icon', icon: icon, value: '', otherPlayer: false, marker: '', production: false, yellowOutline: false }, extra || {});
    const fiche = Object.assign({}, FICHE, { cardType: 'green', cost: 12, tags: ['building'], title: Object.assign({}, FICHE.title, { fr: 'Fonderie', source: 'Fonderie', short: 'Fonderie' }),
      description: { source: '', fr: 'Augmentez votre production d’acier de 2.' }, flavor: { source: '', fr: 'Ça chauffe' }, requirement: { mode: 'min', icons: ['globalparameters/oxygen'], valueText: '5%' },
      body: [{ zone: 'body', items: [ico('resources/steel', { production: true }), { type: 'number', value: '2', production: true }] }] });
    const clarte = { texteComplet: false, effets: [], description: '', prerequisTexte: '', replis: [], questions: [] };
    const requetes = await fausseApi(page, [claude({ fiche: fiche, balance: Object.assign({}, BILAN, { name: 'Fonderie', cost: 12, kind: 'automated', tags: ['building'], items: [{ key: 'prod_steel', qty: 2, label: '2 productions d’acier', estimate: null }], requirement: { kind: 'oxygen_min', label: '5 % d’oxygène', amount: 5, tag: null } }), clarte })]);
    await page.evaluate(async () => {
      localStorage.setItem('tm_import_key', 'cle-de-test-claude'); window.TM_TEST_MIN_SERIE = 1;   // série de 2 cartes : l'alerte (378) a besoin de statistiques
      const s = await TMCartes.ajouterSerie({ code: 'G', nom: 'Série générée' });
      TMCartes.activerSerie(s.id); TMNum.choisirSerie('G');
      await T.demarrer('green_normal'); T.clic('resources/plant'); TMErgo.applyTitle('Première'); T.deselectionner();
      await TMCartes.enregistrer(true);
      TMSeries.majBande();
      await TMSerieGen.creer('G', [{ couleur: 'vert', type: 'green', badges: ['building'], cout: 12, req: 'parametre', reqNom: 'Paramètre global ou NT', pv: false, prod: true }]);
    });
    await page.evaluate(async () => { for (let i = 0; i < 80; i++) { if ((await TMCartes.liste()).some(r => r.genere && r.attente)) return; await new Promise(ok => setTimeout(ok, 100)); } });
    const rangee = await page.evaluate(async () => { const r = (await TMCartes.liste()).filter(x => x.genere)[0]; return { serie: r.serie, num: r.num, titre: r.titre, attente: r.attente, plan: r.protege }; });
    const demande = requetes[0] && JSON.stringify(requetes[0].corps).match(/Contraintes :[\s\S]*?Graine/);
    await page.evaluate(() => TMSeries.ouvrirEnAttente('G'));
    const id = await page.evaluate(async () => { const r = (await TMCartes.liste()).filter(x => x.genere)[0]; r.protege.quand = 1; await TMCartes.ecrireCarte(r); return r.id; });
    await page.evaluate(id => TMSeries.construire(id), id);
    await page.waitForTimeout(1600);
    const bandeau = await texte(page, '#protege-bandeau');
    await page.evaluate(() => { T.deselectionner(); T.clic('tags/space'); T.deselectionner(); T.clic('tiles/ocean'); T.deselectionner(); T.clic('tiles/ocean'); T.deselectionner(); });   // 2 océans : hors du vert même avec le minimum d'une carte et demie (406)
    await page.waitForFunction(() => document.querySelector('.tm-dialogue'), null, { timeout: 5000 });
    const alerte = await page.evaluate(() => document.querySelector('.tm-dialogue .modal').innerText);
    await page.evaluate(() => document.querySelector('.tm-dialogue .btn').click());
    const bande = await texte(page, '#lot-bande');
    return { nbRequetes: requetes.length, contraintes: demande ? demande[0].split('\\n').filter(l => !/Piste d’inspiration/.test(l)) : null, rangee, bandeau, alerte, bande, carte: await page.evaluate(() => { const r = TMErgo.balanceInput().r; return { kind: r.kind, cost: r.cost, tags: r.tags, req: r.requirement && r.requirement.kind }; }) };
  } },
  { nom: 'generateur-ignore-la-carte-en-cours', noeud: async (page) => {
    // Point 52 (habillage 4) : plus d'option « partir de la carte en cours » : la demande ne contient ni l'image ni les calques.
    const requetes = await fausseApi(page, [erreur(429, 'credit')]);
    await page.evaluate(async () => {
      await T.demarrer('green_normal'); T.clic('resources/plant'); T.deselectionner(); T.clic('tags/plant'); TMErgo.applyTitle('Serre');
      localStorage.setItem('tm_import_key', 'cle-de-test-claude'); TMGenerator.open();
    });
    await page.click('#gen-go');
    await page.waitForFunction(() => /429/.test(document.getElementById('gen-status').textContent), null, { timeout: 8000 });
    return { requetes, statut: await texte(page, '#gen-status'), caseCarteEnCours: await page.evaluate(() => !!document.getElementById('gen-from-current')) };
  } },
  { nom: 'generateur-texte-complet-repli-et-serie', noeud: async (page) => {
    // Points 52 à 54 (habillage 4) : effet inédit écrit en toutes lettres, prérequis atypique en texte libre, série choisie,
    // repère « Générée » dans Mes cartes, message des replis, questions de clarté ouvertes dans l'« Avis Claude ».
    const fiche = Object.assign({}, FICHE, { cardType: 'red', cost: 9, tags: ['event'], title: Object.assign({}, FICHE.title, { fr: 'Grand partage', source: 'Grand partage', short: 'Grand partage' }),
      description: { source: '', fr: '' }, flavor: { source: '', fr: 'Partager, c’est survivre.' }, requirement: null,
      body: [{ zone: 'body', items: [{ type: 'number', value: '3' }, { type: 'icon', icon: 'resources/card', value: '', otherPlayer: true, marker: '', production: false, yellowOutline: false }] }] });
    const clarte = { texteComplet: true, effets: [], description: 'Tous les joueurs piochent 3 cartes, puis donnent 1 carte à leur voisin de gauche.',
      prerequisTexte: 'Le joueur le plus méchant', replis: ['Prérequis « le joueur le plus méchant » écrit en texte libre dans la zone Prérequis.'],
      questions: [{ question: 'Les cartes données sont-elles choisies avant de voir celles reçues ?', proposition: 'Oui, tout le monde choisit en même temps.' }] };
    const requetes = await fausseApi(page, [claude({ fiche, balance: Object.assign({}, BILAN, { name: 'Grand partage', cost: 9, kind: 'event' }), clarte })]);
    await page.evaluate(() => { localStorage.setItem('tm_import_key', 'cle-de-test-claude'); TMNum.choisirSerie('B'); TMGenerator.open(); document.getElementById('gen-theme').value = 'tout le monde pioche 3 cartes puis passe une carte à gauche ; prérequis : le joueur le plus méchant'; });
    const serieChoisie = await page.evaluate(() => document.getElementById('gen-serie').value);
    await page.click('#gen-go');
    await page.waitForFunction(() => document.getElementById('gen-overlay').classList.contains('hidden') && Object.keys(aLayers).length > 5, null, { timeout: 8000 });
    await page.waitForFunction(() => { const o = document.getElementById('cl-overlay'); return o && !o.classList.contains('hidden'); }, null, { timeout: 8000 });
    await page.waitForTimeout(300);
    const message = await page.evaluate(() => { const d = document.querySelector('.tm-dialogue'); return d ? d.innerText : (window.TM_DERNIER_MESSAGE || ''); });
    const textes = await page.evaluate(() => { const r = TMErgo.roles(); return { description: r.description && aLayers[r.description].data, prerequis: r.req && aLayers[r.req].data }; });
    const clarteOnglet = await texte(page, '#cl-overlay .cl-panneau');
    const fiches = await page.evaluate(() => new Promise(res => setTimeout(() => TMCartes.liste().then(l => res(l.map(r => ({ genere: !!r.genere, serie: r.serie || null, num: r.num || null })))).catch(e => res(String(e))), 600)));
    return { nbRequetes: requetes.length, serieChoisie, message, textes, clarteOnglet, numero: await page.evaluate(() => TMNum.etat().carte), mesCartes: fiches };
  } },
  { nom: 'clarte-du-texte-section-de-l-avis', noeud: async (page) => {
    // Points 214 et 298 : section de l'avis (champ clarity) : formulations de la phrase douteuse seulement, « Mettre sur la carte ».
    // Point 301 : chaque formulation cite une carte officielle et sa phrase ; le site retrouve la vraie phrase.
    const F = (texte, change, carte, modele) => ({ texte, change, carte, modele });
    const CL = { verdict: 'à revoir', remarques: '', phrases: [{ phrase: 'Placez 2 tuiles Cité côte à côte mais seules', probleme: '« Seules » ne dit pas de quelles tuiles.', formulations: [
      F('Placez 2 tuiles Cité ADJACENTES ENTRE ELLES, et ADJACENTES À AUCUNE AUTRE TUILE CITÉ.', 'Dit que seules les Cités comptent.', 'Poste de recherche', '« Placez une tuile Cité adjacente à aucune autre tuile. »'),
      F('Placez 2 tuiles Cité ADJACENTES ENTRE ELLES, à deux crans des mégalopoles.', 'Plus vague.', 'Carte qui n’existe pas', 'Phrase inventée'),
      F('Placez 2 tuiles Cité côte à côte mais seules.', 'Rien.', 'Capitale', 'x'),
      F('Placez 2 tuiles Cité ADJACENTES ENTRE ELLES.', 'La plus courte.', 'Zone Urbanisée', 'Placez deux villes près d’autres villes')] }] };
    const ANCIEN = { verdict: 'à revoir', remarques: '', phrases: [{ phrase: 'Placez 2 tuiles Cité', probleme: '', formulations: [{ texte: 'Placez 2 tuiles Cité ici.', change: '', source: 'neutre', carte: '' }] }] };
    const requetes = await fausseApi(page, [claude(Object.assign({}, BILAN, { clarity: CL }))]);
    await page.evaluate(async () => {
      await T.demarrer('red_normal'); T.clic('tiles/city'); TMErgo.applyTitle('Duopolis');
      const id = TMErgo.roles().description; aLayers[id].data = '(Gagnez 3 M€. Placez 2 tuiles Cité côte à côte\nmais seules. Piochez une carte.)'; delete aLayers[id]._autoText; drawProject(); saveToHistory();
      localStorage.setItem('tm_import_key', 'cle-de-test-claude');
      TMBalance.open(); document.getElementById('eq-model').value = 'claude-sonnet-5-5';
    });
    await page.click('#eq-current');
    await attendreFin(page, '#eq-result');
    if (process.env.VOIR) await (await page.$('#eq-result [data-cl-sec]')).screenshot({ path: '/tmp/clarte.png' });
    const Z = '#eq-result [data-cl-sec="claude"]', desc = () => page.evaluate(() => aLayers[TMErgo.roles().description].data), out = { section: await texte(page, Z) };
    await page.click(Z + ' [data-cla="phrase"][data-f="0"]'); out.premiere = await desc(); out.boutons = await page.evaluate(z => [...document.querySelectorAll(z + ' [data-cla="phrase"]')].map(b => b.textContent + (b.disabled ? ' (éteint)' : '')), Z);
    // La plus courte est le début de la première : c'est bien toute la première qui est remplacée.
    await page.click(Z + ' [data-cla="phrase"][data-f="2"]'); out.derniere = await desc();
    const envoi = JSON.stringify(requetes[0]); out.lexiqueEnvoye = { titre: /LEXIQUE OFFICIEL/.test(envoi), modele: /ADJACENTE À AUCUNE AUTRE TUILE \[Poste de Recherche\]/.test(envoi) };
    out.lexique = await page.evaluate(() => TMClarte.lexique().split('\n').slice(1, 13));
    // Texte conforme : des formulations quand même (301) ; avis sans aucune formulation : bouton pour en demander. Avis gardé d'avant : son texte complet reste posable, sans les questions tranchées.
    const lire = cl => page.evaluate(cl => TMClarte.section(cl, 'claude').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), cl);
    out.conforme = await lire({ verdict: 'clair', remarques: '', phrases: CL.phrases });
    out.conformeSansFormulation = await lire({ verdict: 'clair', remarques: '', phrases: [] }); out.avisDu298 = await lire(ANCIEN);
    out.ancienAvis = await lire({ verdict: 'à revoir', remarques: 'Ancien.', description: 'Diminuez l’oxygène de 1.', effets: [], choix: [{ question: 'Jouable au maximum ?', reponse: 'Oui.' }] });
    out.officiellesSignaleesATort = await page.evaluate(() => TM_TEXTES_OFFICIELS.map(c => c[1]).flat().filter(t => TMClarte.horsLexique(t, '').length));
    out.schema = await page.evaluate(() => Object.keys(TMClarte.schemaAvis().properties));
    return out;
  } },
  { nom: 'clarte-du-texte-questions-puis-texte', noeud: async (page) => {
    // Point 41 (habillage 4) : questions, réponse de Julien (une vide), texte complet, « Mettre sur la carte ».
    const Q = { verdict: 'ambigu', resume: 'Le texte ne dit pas ce qui se passe au maximum.', questions: [
      { question: 'Peut-on la jouer quand l’oxygène est au maximum ?', proposition: 'Oui.' },
      { question: 'Regagne-t-on le bonus de piste ?', proposition: 'Non.' }] };
    const TX = { effets: [], description: 'Diminuez l’oxygène de 1, même au maximum. La fin de partie reste amorcée. Le bonus de piste ne se regagne pas.',
      choix: [{ question: 'Regagne-t-on le bonus de piste ?', reponse: 'Non.', parIA: true }], remarque: '' };
    const requetes = await fausseApi(page, [claude(Q), claude(TX)]);
    await page.evaluate(async () => {
      await T.demarrer('red_normal'); T.clic('globalparameters/oxygen'); TMErgo.applyTitle('Générateur atmosphérique');
      localStorage.setItem('tm_import_key', 'cle-de-test-claude'); TMClarte.ouvrir('claude');
    });
    const debut = await texte(page, '#cl-overlay .cl-panneau');
    await page.click('#cl-overlay .cl-panneau [data-cl="q"]');
    await page.waitForSelector('#cl-overlay .cl-panneau textarea[data-q="0"]', { timeout: 8000 });
    const questions = await texte(page, '#cl-overlay .cl-panneau');
    await page.fill('#cl-overlay .cl-panneau textarea[data-q="0"]', 'Oui, mais la fin de partie reste amorcée.');
    await page.click('#cl-overlay .cl-panneau [data-cl="t"]');
    await page.waitForSelector('#cl-overlay .cl-panneau [data-cl="poser"]', { timeout: 8000 });
    const propose = await texte(page, '#cl-overlay .cl-panneau');
    await page.click('#cl-overlay .cl-panneau [data-cl="poser"]');
    const description = await page.evaluate(() => { const r = TMErgo.roles(); return r.description && aLayers[r.description].data; });
    return { requetes, debut, questions, propose, description };
  } },
  { nom: 'ecriture-titres-ambiance-coherence', noeud: async (page) => {
    const titres = { titles: Array.from({ length: 10 }, (_, i) => ({ title: 'Titre proposé ' + (i + 1), idea: 'idée ' + (i + 1) })) };
    const ambiances = { flavors: Array.from({ length: 10 }, (_, i) => ({ text: 'Texte d’ambiance numéro ' + (i + 1) + '.', tone: ['sérieux', 'ironique', 'humoristique'][i % 3] })), effectIdeas: ['Gagnez 2 plantes'] };
    const requetes = await fausseApi(page, [claude(titres), claude(ambiances), claude({ ok: false, comment: 'Le titre ne parle pas de plantes.' })]);
    await page.evaluate(async () => {
      localStorage.setItem('tm_import_key', 'cle-de-test-claude');
      await T.demarrer('green_normal'); T.clic('resources/plant'); T.deselectionner(); T.clic('tags/plant');
      TMAssist.setTab('wri');
    });
    await page.click('#as-gen-t'); await page.waitForFunction(() => /^Fait/.test((document.getElementById('as-wst') || {}).textContent || ''), null, { timeout: 8000 });
    const apresTitres = await texte(page, '#as-wri');
    await page.click('[data-ap="t2"]'); await page.waitForTimeout(120);
    // Point 137 : plus de cadenas sur les titres.
    const cadenasTitres = await page.evaluate(() => document.querySelectorAll('[data-lk^="t"]').length);
    await page.click('#as-gen-f'); await page.waitForFunction(() => /^Fait/.test((document.getElementById('as-wst') || {}).textContent || ''), null, { timeout: 8000 });
    await page.click('[data-ap="f1"]'); await page.waitForTimeout(120);
    // Point 183 (habillage 13) : plus de bouton « Cohérence ».
    const boutonCoherence = await page.evaluate(() => !!document.getElementById('as-check'));
    return { requetes, apresTitres, cadenasTitres, boutonCoherence, fin: await texte(page, '#as-wri'), textes: await page.evaluate(() => T.textes()), memoire: await memoire(page, ['tm_assist_writing', 'tm_assist_hist', 'tm_import_stats']) };
  } },
  { nom: 'ecriture-illustrations-openai', image: true, noeud: async (page) => {
    // Petite image PNG rouge 4×3 renvoyée par la fausse API OpenAI.
    const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 400; c.height = 300; const x = c.getContext('2d'); x.fillStyle = '#b5371f'; x.fillRect(0, 0, 400, 300); x.fillStyle = '#f2c14e'; x.beginPath(); x.arc(200, 150, 90, 0, 7); x.fill(); return c.toDataURL('image/png').split(',')[1]; });
    const idees = { ideas: [1, 2, 3, 4].map(i => ({ fr: 'Idée ' + i, prompt: 'A scene number ' + i, style: 'Style inventé ' + i, styleConsigne: 'invented style number ' + i })) };
    const img = { body: { data: [{ b64_json: png }] } };
    // La dernière réponse : Claude trouve le sujet de l'image choisie, le site le met au centre.
    const requetes = await fausseApi(page, [claude(idees), img, img, img, img, claude({ sujet: 'soleil', x0: 100, y0: 200, x1: 500, y1: 800 })]);
    await page.evaluate(async () => {
      localStorage.setItem('tm_import_key', 'cle-de-test-claude'); localStorage.setItem('tm_openai_key', 'cle-de-test-openai');
      await T.demarrer('green_normal'); T.clic('resources/plant'); TMErgo.applyTitle('Serre');
      TMAssist.setTab('wri');
    });
    await page.click('#as-img-new');
    await page.waitForFunction(() => /4 images prêtes/.test((document.getElementById('as-wst') || {}).textContent || ''), null, { timeout: 10000 });
    // Les 4 images vont dans la galerie (IndexedDB) un peu après : on attend son compteur (4) avant de lire le panneau.
    await page.waitForFunction(() => /Toutes mes images \(4\)/.test((document.getElementById('as-wri') || {}).textContent || ''), null, { timeout: 5000 });
    const panneau = await texte(page, '#as-wri');
    await page.click('[data-use="1"]'); await page.waitForFunction(() => { const l = TMErgo.artLayer(); return l && l._sujetPos; }, null, { timeout: 5000 }); await page.waitForTimeout(200);
    return { requetes, panneau, etat: await page.evaluate(() => T.etat()) };
  } },
  // Point 15 (13 décembre) : Atelier d'images. Refonte points 251 à 264 (16 décembre) : un seul champ de message, idées de
  // Claude, plusieurs styles cochés = une image par style (253), message qui modifie l'image affichée (259), bande du bas.
  { nom: 'atelier-images', image: true, noeud: async (page) => {
    const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 450; c.height = 300; const x = c.getContext('2d'); x.fillStyle = '#b5371f'; x.fillRect(0, 0, 450, 300); x.fillStyle = '#f2c14e'; x.beginPath(); x.arc(225, 150, 70, 0, 7); x.fill(); return c.toDataURL('image/png').split(',')[1]; });
    const idees = { ideas: [1, 2, 3, 4].map(i => ({ fr: 'Message ' + i, prompt: 'A scene suggesting the effect, number ' + i, style: 'Style inventé ' + i, styleConsigne: 'invented style number ' + i })) };
    const requetes = await fausseApi(page, [claude(idees), { body: { data: [{ b64_json: png }] } }]);
    await page.evaluate(async () => {
      localStorage.setItem('tm_import_key', 'cle-de-test-claude'); localStorage.setItem('tm_openai_key', 'cle-de-test-openai');
      await T.demarrer('green_normal'); T.clic('resources/plant'); TMErgo.applyTitle('Serre');
      TMAssist.setTab('wri');
    });
    await page.click('#as-atelier'); await visible(page, '#atl-overlay .modal');
    // Idées d'après la carte, la 2e est mise dans le message.
    await page.click('#atl-msgs'); await page.waitForSelector('[data-msg="1"]', { timeout: 8000 });
    await page.click('[data-msg="1"]');
    // Point 253 : un clic sur une vignette = surbrillance, sans redessiner la colonne ni la faire défiler.
    await page.evaluate(() => { const v = document.querySelector('#atl-right [data-sty="pixar"]'); v.scrollIntoView({ block: 'center' }); window._vg = v; window._defil = document.getElementById('atl-right').scrollTop; });
    await page.click('#atl-right [data-sty="pixar"]');
    const coche = await page.evaluate(() => ({ memeElement: window._vg === document.querySelector('#atl-right [data-sty="pixar"]'), surbrillance: window._vg.classList.contains('on'), colonneImmobile: window._defil === document.getElementById('atl-right').scrollTop, styles: TMAtelier.state.s.styles.slice() }));
    const gauche = await texte(page, '#atl-left');
    const bande = await texte(page, '#atl-band');
    const haut = await texte(page, '#atl-top');
    await page.click('#atl-go'); await page.waitForFunction(() => /2 images prêtes/.test(document.getElementById('atl-status').textContent) && !TMAtelier.state.busy, null, { timeout: 8000 });
    // Points 14-15 (habillage) : le champ sous l'image modifie l'image affichée, une image par style coché.
    await page.fill('#atl-modif', 'ajoute un rover au loin');
    await page.click('#atl-modif-go'); await page.waitForFunction(() => /prêtes?/.test(document.getElementById('atl-status').textContent) && !TMAtelier.state.busy, null, { timeout: 8000 });
    await page.waitForTimeout(300);
    const apres = { historique: await page.evaluate(() => TMAtelier.state.hist.map(h => h.fr)), bandeDuBas: await texte(page, '#atl-hist') };
    await page.click('#atl-use'); await page.waitForTimeout(600);
    await page.keyboard.press('Escape'); await page.waitForTimeout(150);
    return { requetes, gauche, bande, haut, coche, apres, fermee: await page.evaluate(() => document.getElementById('atl-overlay').classList.contains('hidden')), etat: await page.evaluate(() => T.etat()) };
  } },
  // Points 265 à 267 (16 décembre) : vignettes d'exemple, une scène par style, sans nom protégé dans le prompt.
  // Points 268 et suivants : les 133 vignettes sont des fichiers du site (custom_assets/styles/), boutons provisoires retirés.
  { nom: 'atelier-vignettes-par-style', noeud: async (page) => {
    const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#4f7d9c'; x.fillRect(0, 0, 64, 64); return c.toDataURL('image/png').split(',')[1]; });
    const ok = { body: { data: [{ b64_json: png }] } }, refus = { status: 400, body: { error: { code: 'moderation_blocked', message: 'Your request was rejected by the safety system.' } } };
    const requetes = await fausseApi(page, [ok, ok, refus, refus, { status: 429, body: { error: { code: 'insufficient_quota', message: 'You exceeded your current quota.' } } }]);
    await page.evaluate(async () => {
      localStorage.setItem('tm_openai_key', 'cle-de-test-openai'); localStorage.setItem('tm_openai_quality', 'high');
      await T.demarrer('green_normal'); TMAssist.setTab('wri');
    });
    // Les prompts : un par style, tous différents, jamais de nom de jeu, d'artiste, de studio ni de personnage.
    const prompts = await page.evaluate(() => {
      const A = TMAssist.img, interdits = /zelda|mario|sonic|gta|grand theft|fallout|borderlands|skyrim|fortnite|overwatch|portal|hollow knight|cuphead|stardew|minecraft|pok[eé]mon|pixar|ghibli|simpsons|tintin|dragon ball|blade runner|m[ée]tal hurlant|hokusai|wallace|gromit|nintendo|lego|disney|marvel|dal[ií]|link\b|hyrule|triforce|master sword|pip-boy|vault/i;
      const l = A.STYLES.map(st => ({ id: st[2], p: A.vignettePrompt(st), g: A.vignettePrompt(st, true) }));
      return { nombre: l.length, differents: new Set(l.map(x => x.p)).size, sansScene: l.filter(x => !window.TM_VIGNETTES.SCENES[x.id]).map(x => x.id),
        nomsInterdits: l.filter(x => interdits.test(x.p) || interdits.test(x.g)).map(x => x.id), avecRegles: l.filter(x => /Subtle, balanced palette/.test(x.p)).length,
        macro: l.find(x => x.id === 'macro').p.split('. Rendered')[0], satellite: l.find(x => x.id === 'satellite').p.split('. Rendered')[0] };
    });
    // Points 268 et suivants : les 133 vignettes sont des fichiers du site ; plus de boutons provisoires.
    await page.click('#as-atelier'); await visible(page, '#atl-overlay .modal');
    await page.evaluate(() => Promise.all([...document.querySelectorAll('#atl-right .vg-img')].map(im => { im.loading = 'eager'; return im.complete ? null : new Promise(ok => { im.onload = im.onerror = ok; }); })));
    const vignettes = await page.evaluate(() => {
      const ims = [...document.querySelectorAll('#atl-right .atl-vg')];
      return { cases: ims.length, fichiersDuSite: ims.filter(v => /^custom_assets\/styles\/[a-z0-9-]+\.jpg$/.test((v.querySelector('.vg-img') || {}).getAttribute ? v.querySelector('.vg-img').getAttribute('src') : '')).length,
        illisibles: ims.filter(v => { const im = v.querySelector('.vg-img'); return !im || !im.naturalWidth; }).map(v => v.getAttribute('data-sty')),
        boutonsProvisoires: document.querySelectorAll('#atl-right .atl-vgtools, #atl-right [data-vgre], #atl-vg-zip').length };
    });
    return { prompts, vignettes, requetes: requetes.length };
  } },
  // Points 268 à 274 (16 décembre) : pastille pendant « Générer », vignettes décochées après, « Plus libre » (une idée par
  // image), 4 images par style = 4 idées, étiquette de style dans la bande du bas (plus d'épingle), « Variante de cette idée »
  // sur une image importée (son style sert de référence).
  { nom: 'atelier-points-268-274', noeud: async (page) => {
    const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 300; c.height = 200; const x = c.getContext('2d'); x.fillStyle = '#7a3fb0'; x.fillRect(0, 0, 300, 200); return c.toDataURL('image/png').split(',')[1]; });
    const img = { body: { data: [{ b64_json: png }] } };
    const idees = n => claude({ ideas: Array.from({ length: n }, (v, i) => ({ fr: 'Idée ' + (i + 1), prompt: 'Completely different scene number ' + (i + 1), style: 'Style inventé ' + (i + 1), styleConsigne: 'invented style number ' + (i + 1) })) });
    const requetes = await fausseApi(page, [idees(2), img, img, idees(4), img, img, img, img, idees(1), img]);
    await page.evaluate(async () => {
      localStorage.setItem('tm_import_key', 'cle-de-test-claude'); localStorage.setItem('tm_openai_key', 'cle-de-test-openai');
      await T.demarrer('green_normal'); T.clic('resources/plant'); TMErgo.applyTitle('Serre'); TMAssist.setTab('wri');
    });
    await page.click('#as-atelier'); await visible(page, '#atl-overlay .modal');
    await page.fill('#atl-own', 'une serre sous un dôme');
    await page.evaluate(() => { TMAtelier.basculerStyle('charte'); TMAtelier.basculerStyle('pixar'); TMAtelier.basculerStyle('macro'); });
    const bande = await texte(page, '#atl-band');
    await page.click('#atl-band [data-libre="1"]');
    // Point 268 : la pastille qui tourne pendant le travail (bouton, ligne d'état, cases « en cours » en bas).
    await page.evaluate(() => { window._pastille = {}; const ob = new MutationObserver(() => {
      if (document.querySelector('#atl-go .atl-spin')) window._pastille.bouton = true;
      if (document.querySelector('#atl-status.busy')) window._pastille.etat = true;
      if (document.querySelector('#atl-hist .atl-wait')) window._pastille.bas = true;
    }); ob.observe(document.getElementById('atl-overlay'), { subtree: true, childList: true, attributes: true }); });
    await page.click('#atl-go'); await page.waitForFunction(() => /2 images prêtes/.test(document.getElementById('atl-status').textContent) && !TMAtelier.state.busy, null, { timeout: 8000 });
    const libre = await page.evaluate(() => ({ pastille: window._pastille, styles: TMAtelier.state.s.styles.slice(), cochees: document.querySelectorAll('#atl-right .atl-vg.on').length,
      goGrise: document.getElementById('atl-go').disabled, aide: document.getElementById('atl-go-aide').textContent,
      prompts: TMAtelier.state.hist.map(h => h.prompt.split('. Art style')[0]) }));
    // Point 274 : 4 images par style = 4 idées différentes.
    await page.evaluate(() => TMAtelier.basculerStyle('macro'));
    await page.click('#atl-left [data-nb="4"]');
    await page.click('#atl-go'); await page.waitForFunction(() => /4 images prêtes/.test(document.getElementById('atl-status').textContent) && !TMAtelier.state.busy, null, { timeout: 8000 });
    const quatre = await page.evaluate(() => TMAtelier.state.hist.slice(-4).map(h => h.prompt.split('. Art style')[0]));
    // Point 272 : bande du bas : étiquettes de style, plus d'épingle.
    const basDePage = await page.evaluate(() => ({ etiquettes: [...document.querySelectorAll('#atl-hist .atl-sty')].map(e => e.textContent), epingles: document.querySelectorAll('#atl-hist [data-pin]').length }));
    // Point 270 : image importée puis « Variante de cette idée » (édition avec l'image comme référence de style).
    await page.setInputFiles('#atl-imp', { name: 'dessin.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
    await page.waitForFunction(() => TMAtelier.state.cur && TMAtelier.state.cur.importe, null, { timeout: 5000 });
    await page.click('#atl-videe'); await page.waitForFunction(() => /Image prête/.test(document.getElementById('atl-status').textContent) && !TMAtelier.state.busy, null, { timeout: 8000 });
    const variante = await page.evaluate(() => { const h = TMAtelier.state.hist; const d = h[h.length - 1]; return { fr: d.fr, etiquette: document.querySelector('#atl-hist .atl-th .atl-sty').textContent }; });
    const derniere = requetes[requetes.length - 1];
    return { bande, libre, quatre, basDePage, variante, derniere: { adresse: derniere.adresse, image: derniere.corps.image, debut: String(derniere.corps.prompt).slice(0, 120) },
      adresses: requetes.map(r => r.adresse.replace('https://', '')) };
  } },
  // Point 142 (14 décembre) : cadrage en direct, « Remplir les zones vides » (édition avec masque), retouche par zone,
  // variation (bouton en haut, point 257), « Surprends-moi » (point 264) ; le cadrage est gardé sur la carte.
  { nom: 'atelier-images-cadrage-zones-variations', image: true, noeud: async (page) => {
    const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 450; c.height = 300; const x = c.getContext('2d'); x.fillStyle = '#2f7d4f'; x.fillRect(0, 0, 450, 300); x.fillStyle = '#f2c14e'; x.fillRect(150, 80, 150, 140); return c.toDataURL('image/png').split(',')[1]; });
    const requetes = await fausseApi(page, [{ body: { data: [{ b64_json: png }] } }]);
    await page.evaluate(async (png) => {
      localStorage.setItem('tm_openai_key', 'cle-de-test-openai');
      await T.demarrer('green_normal'); T.clic('resources/plant');
      TMAtelier.open({ url: 'data:image/png;base64,' + png, fr: 'Serre géante', prompt: 'A giant greenhouse. Art style: x', style: 0 });
    }, png);
    await visible(page, '#atl-overlay .modal');
    // Point 255 : la molette sur le bord de la carte ne zoome pas ; sur l'image, si.
    const cv = await page.evaluate(() => { const r = document.getElementById('atl-canvas').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    await page.mouse.move(cv.x + 4, cv.y + 4); await page.mouse.wheel(0, -200); await page.waitForTimeout(100);
    const zoomBord = await texte(page, '#atl-zv');
    await page.mouse.move(cv.x + cv.w / 2, cv.y + cv.h / 2); await page.mouse.wheel(0, -200); await page.waitForTimeout(100);
    const zoomImage = await texte(page, '#atl-zv');
    await page.click('#atl-z0');
    // Dézoom (zones vides), puis « Remplir les zones vides » : image verrouillée et pastille pendant le travail.
    await page.click('#atl-zm'); await page.click('#atl-zm'); await page.click('#atl-zm');
    const zoom = await texte(page, '#atl-zv');
    // On note ce qui s'affiche pendant le travail (la fausse API répond tout de suite).
    await page.evaluate(() => { window._verrou = { pastille: false, boutonsGrises: false }; const ob = new MutationObserver(() => {
      if (document.querySelector('#atl-lock .atl-spin')) window._verrou.pastille = true;
      const zp = document.getElementById('atl-zp'); if (zp && zp.disabled && document.getElementById('atl-lock')) window._verrou.boutonsGrises = true;
    }); ob.observe(document.getElementById('atl-mid'), { subtree: true, childList: true, attributes: true }); window._obVerrou = ob; });
    await page.click('#atl-fill');
    await page.waitForFunction(() => /Image prête/.test(document.getElementById('atl-status').textContent) && !TMAtelier.state.busy, null, { timeout: 8000 });
    const verrou = await page.evaluate(() => { window._obVerrou.disconnect(); return window._verrou; });
    const verrouParti = await page.evaluate(() => !document.getElementById('atl-lock'));
    // Vue « Image seule », zone tracée à la souris, « Enlever l'élément ».
    await page.click('[data-vue="image"]'); await page.click('#atl-zsel'); await page.waitForTimeout(100);
    const b = await page.evaluate(() => { const r = document.getElementById('atl-canvas').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    await page.mouse.move(b.x + b.w * 0.3, b.y + b.h * 0.3); await page.mouse.down(); await page.mouse.move(b.x + b.w * 0.6, b.y + b.h * 0.6, { steps: 4 }); await page.mouse.up();
    await page.click('[data-zact="enlever"]');
    await page.click('#atl-modif-go'); await page.waitForFunction(() => TMAtelier.state.hist.length === 3 && /Image prête/.test(document.getElementById('atl-status').textContent) && !TMAtelier.state.busy, null, { timeout: 8000 });
    // Variation forte (en haut), 2 images.
    await page.click('[data-vari="forte"]'); await page.click('[data-nb="2"]');
    const haut = await texte(page, '#atl-top');
    await page.click('#atl-var'); await page.waitForFunction(() => TMAtelier.state.hist.length === 5 && !TMAtelier.state.busy && /2 images prêtes/.test(document.getElementById('atl-status').textContent), null, { timeout: 8000 });
    // Point 264 : « Autre style, même image ».
    await page.click('[data-nb="1"]');
    await page.evaluate(() => { Math.random = () => 0.5; });
    await page.click('[data-surp="image"]'); await page.waitForFunction(() => TMAtelier.state.hist.length === 6 && !TMAtelier.state.busy, null, { timeout: 8000 });
    // Cadrage gardé sur la carte.
    await page.click('[data-vue="carte"]'); await page.click('#atl-zp'); await page.waitForTimeout(100);
    await page.click('#atl-use'); await page.waitForTimeout(600);
    await page.keyboard.press('Escape'); await page.waitForTimeout(150);
    return { requetes, zoomBord, zoomImage, zoom, verrou, verrouParti, haut, historique: await page.evaluate(() => TMAtelier.state.hist.map(h => h.fr)), etat: await page.evaluate(() => T.etat()) };
  } },
  // Point 141 (14 décembre) : « Avis ChatGPT » (joueur pro à la table). Point 162 : avis indépendant (il ne reçoit plus
  // l'avis de Claude). Point 163 : section « Iconographie », « Poser sur la carte ». Point 309 : plus de dessin, ChatGPT
  // renvoie une recette (éléments du site) ; le site assemble l'aperçu et pose les vrais éléments sur la carte.
  // Point 182 (habillage 13) : l'avis est rattaché à sa carte : sur la carte B on ne revoit pas l'avis de la carte A
  // (deux boutons seulement : « Avis Claude » et « Avis ChatGPT ») ; revenu sur A, l'avis s'y rouvre.
  { nom: 'habillage13-avis-lie-a-la-carte', noeud: async (page) => {
    await fausseApi(page, [claude(BILAN)]);
    await page.evaluate(async () => { localStorage.setItem('tm_import_key', 'cle-de-test-claude'); localStorage.setItem('tm_openai_key', 'cle-de-test-openai'); await T.demarrer('green_normal'); T.clic('resources/plant'); TMErgo.applyTitle('Carte A'); T.deselectionner(); drawProject(); saveToHistory(); TMAssist.setTab('bal'); });
    await page.waitForTimeout(900);
    await page.click('#as-deep'); await page.waitForSelector('#as-deep-see', { timeout: 8000 });
    await page.evaluate(() => document.getElementById('eq-overlay').classList.add('hidden'));
    const boutonsDe = () => page.evaluate(() => { TMAssist.tick(); return Array.from(document.querySelectorAll('#as-bal .as-avis-duo button')).map(b => b.id); });
    const surA = await boutonsDe();
    const a = await page.evaluate(async () => { await TMCartes.enregistrer(true); return TMCartes.courante(); });
    await page.evaluate(async () => { await T.demarrer('red_normal'); TMErgo.applyTitle('Carte B'); T.deselectionner(); drawProject(); saveToHistory(); TMAssist.setTab('bal'); });
    await page.waitForTimeout(900);
    const surB = await boutonsDe();
    await page.evaluate(async idA => { await TMCartes.ouvrirCarte(idA); TMAssist.setTab('bal'); }, a);
    await page.waitForTimeout(900);
    const retourSurA = await boutonsDe();
    return { surA, surB, retourSurA };
  } },
  { nom: 'avis-chatgpt', noeud: async (page) => {
    // Point 157 : mêmes sections que l'« Avis Claude ».
    // Points 166 à 168 : avis synthétique en 4 sections (✔ / ✘, 3 puces, solution, Détails repliés).
    const sec = (ok, puces, solution, details) => ({ ok, puces, solution, details });
    const avis = { name: 'Plante test', engine: '',
      synthese: { style: 'classique', verdict: 'Correcte, sans surprise.',
        equilibrage: sec(true, ['D’accord avec le site', 'Proche de Lichen'], 'Je garderais tel quel.', '- Coût juste pour 1 plante'),
        jouer: sec(true, ['Génération 1 à 3', 'Combo avec Écoline'], 'Je mettrais un badge Plante.', ''),
        composition: sec(false, ['Déjà vue', 'Plate', 'Un quatrième point coupé'], 'Je mettrais un effet de serre en plus.', '- Ajouter un badge Plante\n- Rien à enlever'),
        coherence: Object.assign(sec(false, ['Prérequis absent du titre'], 'Je mettrais une serre dans l’illustration.', ''),
          { controles: [{ element: 'titre', statut: 'oui', note: 'colle aux effets' }, { element: 'illustration', statut: 'non', note: 'pas de plante visible' }, { element: 'prerequis', statut: 'absent', note: '' }] }) },
      iconography: { verdict: 'à améliorer', texte: 'Vos plantes ne peuvent pas être retirées.', avis: 'Aucune icône ne dit cette protection.', proposition: 'devant la phrase, dans la zone grise', icone: 'Une ressource plante protégée par un bouclier', dessin: 'a green plant resource token with a small blue shield in front of it' },
      proposals: [{ label: 'Ajouter un badge Plante', why: 'Pour les combos.' }] };
    const recette = { possible: true, manque: '', elements: [{ cle: 'resources/plant', nombre: 1, dessus: false, taille: 1 }, { cle: 'misc/shield', nombre: 1, dessus: true, taille: 0.7 }, { cle: 'resources/inexistant', nombre: 1, dessus: false, taille: 1 }] };
    const requetes = await fausseApi(page, [claude(BILAN), { body: { choices: [{ message: { role: 'assistant', content: JSON.stringify(avis) } }], usage: { prompt_tokens: 3000, completion_tokens: 600 } } }, { body: { choices: [{ message: { role: 'assistant', content: JSON.stringify(recette) } }], usage: { prompt_tokens: 2000, completion_tokens: 100 } } }]);
    await page.evaluate(async () => { localStorage.setItem('tm_import_key', 'cle-de-test-claude'); localStorage.setItem('tm_openai_key', 'cle-de-test-openai'); await T.demarrer('green_normal'); T.clic('resources/plant'); TMAssist.setTab('bal'); });
    await page.waitForTimeout(900);
    await page.click('#as-deep'); await page.waitForFunction(() => document.getElementById('as-deep-see') && /Voir l’avis Claude|Revoir/.test(document.getElementById('as-deep-see').textContent), null, { timeout: 8000 });
    await page.evaluate(() => document.getElementById('eq-overlay').classList.add('hidden'));
    await page.waitForTimeout(900);
    // Point 243 : l'avis ChatGPT arrive en arrière-plan, sans s'ouvrir ; « Voir l'avis ChatGPT » l'ouvre.
    await page.click('#as-gpt'); await page.waitForSelector('#as-gpt-see', { timeout: 8000 });
    const pret = await texte(page, '#as-gpt-see');
    await page.click('#as-gpt-see'); await visible(page, '#gpt-overlay .modal'); await page.waitForTimeout(200);
    const fenetre = await texte(page, '#gpt-body');
    await page.click('#gpt-body [data-ic-go]'); await page.waitForSelector('#gpt-body [data-ic-pose]', { timeout: 8000 });
    const apresDessin = await texte(page, '#gpt-body .ic-sec');
    const avant = await page.evaluate(() => T.ids().length);
    await page.click('#gpt-body [data-ic-pose]'); await page.waitForTimeout(400);
    const posee = await page.evaluate((n) => T.ids().slice(n).map(id => [aLayers[id].type, Catalogue.cle(blockList[aLayers[id].iNum]), groupSelection.indexOf(id) >= 0]), avant);
    const apresPose = await texte(page, '#gpt-body .ic-sec');
    await page.click('#gpt-overlay .fen-x'); await page.waitForTimeout(900);
    const boutons = await texte(page, '#as-bal .as-avis-duo');
    return { requetes: requetes.slice(1).map(r => [r.adresse, r.corps && r.corps.response_format ? r.corps.response_format.json_schema.name : '', r.corps && r.corps.messages ? r.corps.messages[1].content : '']), pret, fenetre, apresDessin, posee, apresPose, boutons };
  } },
  // Points 84, 86, 87, 89 et 93 (14 décembre) : Créateur de logo (fond transparent demandé à OpenAI, détourage de secours,
  // seul texte = le nom), « ✏️ Peaufiner » qui ouvre l'Atelier en mode logo, demande au graphiste, version précédente.
  { nom: 'createur-de-logo-et-atelier', image: true, noeud: async (page) => {
    const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 300; c.height = 300; const x = c.getContext('2d'); x.fillStyle = '#2050c0'; x.fillRect(0, 0, 300, 300); x.fillStyle = '#f08020'; x.beginPath(); x.arc(150, 150, 80, 0, 7); x.fill(); return c.toDataURL('image/png').split(',')[1]; });
    const requetes = await fausseApi(page, [{ body: { data: [{ b64_json: png }] } }]);
    await page.evaluate(async () => {
      let g = 0; Math.random = function () { g = (g * 7 + 3) % 11; return g / 11; };   // tirages reproductibles
      localStorage.setItem('tm_openai_key', 'cle-de-test-openai'); localStorage.removeItem('tm_logo_deja_vus');
      await T.demarrer('corporation');
      TMAssist.setTab('wri');
    });
    await page.fill('#as-logo-name', 'Hélios Industries');
    await page.click('#as-logo-go');
    await page.waitForFunction(() => /2 logos prêts/.test((document.getElementById('as-wst') || {}).textContent || ''), null, { timeout: 10000 });
    await page.waitForTimeout(300);
    const panneau = await texte(page, '#as-wri');
    const transparence = await page.evaluate(async () => {
      const im = new Image(); im.src = document.querySelector('.as-logo img').src; await new Promise(r => { im.onload = r; });
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
      return { coin: x.getImageData(3, 3, 1, 1).data[3], centre: x.getImageData(150, 150, 1, 1).data[3] };
    });
    await page.click('[data-logo-ref="0"]'); await visible(page, '#atl-overlay .modal');
    const gauche = await texte(page, '#atl-left');
    await page.click('[data-ret="simple"]'); await page.fill('#atl-free', 'sans la fusée');
    await page.click('#atl-go'); await page.waitForFunction(() => /Nouvelle version prête/.test(document.getElementById('atl-status').textContent), null, { timeout: 8000 });
    const droite = await texte(page, '#atl-right');
    await page.click('#atl-back'); await page.waitForTimeout(150);
    const retour = await page.evaluate(() => TMAtelier.state.hist.indexOf(TMAtelier.state.cur));
    await page.click('#atl-use'); await page.waitForTimeout(600);
    await page.keyboard.press('Escape'); await page.waitForTimeout(150);
    return { requetes, panneau, transparence, gauche, droite, retour, etat: await page.evaluate(() => T.etat()) };
  } },
  // Habillage 12 : aimant décoché par un vrai clic de souris (174), plus de bouton « Avant / après » sous l'aimant (265), Peaufiner qui
  // remplace l'image d'une carte importée (176), évitement des bords négatif (170).
  { nom: 'habillage12-aimant-avant-apres-peaufiner', noeud: async (page) => {
    await page.evaluate(async () => { await T.demarrer('green_normal'); T.clic('resources/plant'); T.deselectionner(); await T.pause(200); });
    const aimant = async () => { const b = await page.locator('#magnet-btn').boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(150); return page.evaluate(() => !!aLayers.dragdropdiv0._magOff); };
    const aimantCoupe = [await aimant(), await aimant()];
    // La carte d'origine, même rendue visible (calque à 80 %), n'est jamais dans l'export.
    const exportSansReference = await page.evaluate(() => {
      const c = document.createElement('canvas'); c.width = 826; c.height = 1126; c.getContext('2d').fillStyle = '#2244aa'; c.getContext('2d').fillRect(0, 0, 826, 1126);
      const id = TMImport.addImageLayer(c, 'Référence', { x: 0, y: 0, w: 826, h: 1126 }, true); aLayers[id].alpha = 80; aLayers[id]._isReference = true;
      window.TM_CLEAN = true; drawProject(); const d = document.getElementById('cmcanvas').getContext('2d').getImageData(20, 20, 1, 1).data; window.TM_CLEAN = false; drawProject(); return Array.from(d);
    });
    const peaufiner = await page.evaluate(async () => {
      const c = document.createElement('canvas'); c.width = 400; c.height = 300; c.getContext('2d').fillStyle = '#c03'; c.getContext('2d').fillRect(0, 0, 400, 300);
      const id = TMImport.placeArt(c, 'green_normal', 'illustration de la carte d’origine'); await T.pause(150);
      TMAtelier.ouvrirCouche(id); await T.pause(150);
      const c2 = document.createElement('canvas'); c2.width = 400; c2.height = 300; c2.getContext('2d').fillStyle = '#0a3'; c2.getContext('2d').fillRect(0, 0, 400, 300);
      const it = { id: 'nouvelle-image', url: c2.toDataURL(), fr: 'n', prompt: 'p', style: 'charte' };
      TMAtelier.state.hist.push(it); TMAtelier.state.cur = it;
      document.getElementById('atl-use').click(); await T.pause(500);
      return Object.keys(aLayers).map(k => aLayers[k]).filter(l => l.type === 'userFile' && !l._isReference).map(l => l.filename);
    });
    const bords = await page.evaluate(async () => {
      T.selectionner(TMErgo.roles().description); await T.pause(100);
      for (let i = 0; i < 20; i++) document.querySelector('.evit-bord-moins').click();
      return document.querySelector('.evit-bord b').textContent;
    });
    return { aimantCoupe, exportSansReference, boutonAvantApres: await page.evaluate(() => !!document.getElementById('carte-avant-apres')), peaufiner, bords };
  } },
  { nom: 'ecriture-sans-cle-et-parametres-cles', noeud: async (page) => {
    const requetes = await fausseApi(page, [erreur(500, 'x')]);
    await page.evaluate(async () => { await T.demarrer('green_normal'); T.clic('resources/plant'); TMAssist.setTab('wri'); });
    await page.click('#as-gen-t'); await page.waitForTimeout(200);
    const sansCle = await texte(page, '#as-wst');
    await page.click('#as-img-new');
    await page.waitForFunction(() => { const o = document.getElementById('settings-overlay'), k = document.getElementById('key-claude'); return o && !o.classList.contains('hidden') && k && k.offsetParent !== null; }, null, { timeout: 8000 });
    await page.waitForTimeout(300);
    const reglages = (await texte(page, '#settings-overlay')).map(x => x.replace(/[\d,]+ .o utilisés sur [^)]*\)/, '(mémoire)'));
    const champs = await page.evaluate(() => Array.from(document.querySelectorAll('#settings-overlay input, #settings-overlay select')).filter(e => e.offsetParent !== null).map(e => [e.id, e.type, e.value]));
    return { nbRequetes: requetes.length, sansCle, reglages, champs };
  } },
  // Points 167 et 168 (habillage 11) : « Importer une carte » du menu principal, comme Julien : image lue par Claude (réponse
  // simulée) puis carte construite. La carte importée ne doit JAMAIS rester vide (« Sans titre », coût 10, texte par défaut).
  // Série ouverte : petite fenêtre « Inclure dans la série en cours » / « Hors série » / « Annuler » d'abord.
  { nom: 'import-menu-principal-carte-remplie-et-serie', noeud: async (page) => {
    await fausseApi(page, [claude(Object.assign({}, FICHE, { title: Object.assign({}, FICHE.title, { source: 'Titanium Comet', fr: 'Comète de titane' }) }))]);
    await page.evaluate(() => localStorage.setItem('tm_import_key', 'cle-de-test-claude'));
    const dialogue = () => page.evaluate(() => { const d = document.querySelector('.tm-dialogue'); return d ? { texte: d.querySelector('p').textContent, boutons: Array.from(d.querySelectorAll('button[data-i]')).map(b => b.textContent) } : null; });
    const cliquer = t => page.evaluate(t => { const b = Array.from(document.querySelectorAll('.tm-dialogue button[data-i]')).find(x => x.textContent.indexOf(t) === 0); if (!b) throw new Error('Bouton absent : ' + t); b.click(); }, t);
    const attendreDialogue = () => page.waitForSelector('.tm-dialogue', { timeout: 8000 });
    async function importer(choix) {
      await page.evaluate(() => showStart());
      await page.setInputFiles('#ac-importer-fichiers', CARTE_TEST);
      let question = null;
      if (choix) { await attendreDialogue(); question = await dialogue(); await cliquer(choix); if (choix === 'Annuler') { await page.waitForTimeout(300); return { question, annule: true, dialogue: await dialogue() }; } }
      await page.waitForFunction(() => { const d = document.querySelector('.tm-dialogue'); return d && /Lancer la lecture/.test(d.textContent); }, null, { timeout: 8000 });
      await cliquer('Lancer la lecture');
      await page.waitForFunction(() => TMSeries.lot() && TMSeries.lot().fini && !TMSeries.ouvertureEnCours(), null, { timeout: 15000 });
      await page.waitForTimeout(600);
      return { question, carte: await page.evaluate(() => {
        const r = TMErgo.roles(), d = id => id && aLayers[id] ? aLayers[id].data : null;
        const n = TMNum.etat();
        return { titre: d(r.title), cout: d(r.cost), description: d(r.description), serie: n.serie, num: n.num,
          erreur: Array.from(document.querySelectorAll('#toast, .toast, .tm-toast')).map(e => e.textContent).filter(t => /Erreur/.test(t)) };
      }) };
    }
    const o = {};
    o.sansSerie = await importer(null);
    await page.evaluate(async () => { await TMCartes.ajouterSerie({ code: 'B', nom: 'base game' }); TMNum.choisirSerie('B'); });
    await page.evaluate(() => T.demarrer('red_normal'));
    await page.waitForTimeout(300);
    o.serieDeLaCarteOuverte = await page.evaluate(() => TMNum.etat().serie);
    o.annuler = await importer('Annuler');
    o.horsSerie = await importer('Hors série');
    await page.evaluate(() => { TMNum.choisirSerie('B'); });
    await page.evaluate(() => T.demarrer('red_normal'));
    await page.waitForTimeout(300);
    o.inclure = await importer('Inclure dans la série en cours');
    return o;
  } },
  // Point 167 : un fichier du site raté au chargement (ici, celui des modèles de carte) : le site le retélécharge et se
  // recharge une fois tout seul ; s'il manque encore, un bandeau « Recharger le site » s'affiche au lieu de casser l'import.
  { nom: 'fichier-du-site-rate-au-chargement', noeud: async (page) => {
    let n = 0, chargements = 0;
    page.on('load', () => { chargements++; });
    await page.route(/\/js\/editeur\/modeles\.js/, r => { n++; if (n === 1) r.fulfill({ status: 404, body: 'introuvable' }); else r.continue(); });
    await page.reload();
    for (let k = 0; k < 100 && chargements < 2; k++) await new Promise(ok => setTimeout(ok, 100));
    await page.waitForFunction(() => typeof applyTemplateLocks === 'function', null, { timeout: 8000 });
    const apres = await page.evaluate(() => ({ modelesCharges: typeof applyTemplateLocks, bandeau: !!document.getElementById('tm-chargement-rate'), rates: window.TM_FICHIERS_RATES.length }));
    // Toujours manquant après le rechargement automatique (moins d'une minute plus tard) : le bandeau.
    await page.unroute(/\/js\/editeur\/modeles\.js/);
    await page.route(/\/js\/editeur\/modeles\.js/, r => r.fulfill({ status: 404, body: 'introuvable' }));
    await page.evaluate(() => sessionStorage.setItem('tm_recharge_auto', String(Date.now())));
    await page.reload();
    await page.waitForSelector('#tm-chargement-rate', { timeout: 8000 });
    const bandeau = await page.evaluate(() => ({ texte: document.getElementById('tm-chargement-rate').innerText, modelesCharges: typeof applyTemplateLocks }));
    return { rechargementAuto: chargements >= 2, apresRechargementAuto: apres, toujoursManquant: bandeau };
  } }
];
