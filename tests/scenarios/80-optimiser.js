// Flux de création de séries (22 décembre 2026) : « Optimiser la place », cartes officielles proches, « Ajouter une carte et
// l'optimiser » (écran avant / après, propositions, avis), colonnes repliables, jauge et alerte de mémoire.
// AUCUN appel réel : Claude et ChatGPT sont simulés selon ce que le site leur demande.
'use strict';
const path = require('path');
const CARTE_TEST = path.join(__dirname, '..', 'fichiers', 'carte-a-importer.jpg');

const ic = (icon, o) => Object.assign({ type: 'icon', icon, value: '', otherPlayer: false, marker: '', production: false, yellowOutline: false }, o || {});
const sy = v => Object.assign(ic(''), { type: 'symbol', value: v });
const fiche = o => Object.assign({ cardFound: true, language: 'fr', cardType: 'green', layout: 'normal', cost: null, tags: [], requirement: null, vp: null, effectAction: null,
  description: { source: '', fr: '' }, flavor: { source: '', fr: '' }, artPrompt: 'x', artBox: null, body: [], ignored: [], uncertain: [] }, o);
const titre = t => ({ source: t, fr: t, coherent: true, short: '', reason: '', shortFlavor: '' }), texte = t => ({ source: t, fr: t });
const FICHES = {
  mimetiques: fiche({ cardType: 'blue', cost: 13, title: titre('Bactéries Mimétiques'), tags: ['science', 'microbe'], vp: { kind: 'per_resource', value: 1, per: 3, resource: 'resources/microbe' },
    effectAction: { kind: 'effect', source: 'x', fr: 'Effet : Lorsque vous jouez une carte avec un badge Plante, Animal ou Microbe, y compris celui-ci, ajoutez 1 microbe à N’IMPORTE QUELLE carte.' },
    description: texte('Gagnez 2 plantes.\n1 PV par groupe de 3 microbes sur cette carte.'), flavor: texte('En mimant la génétique environnante, elles augmentent leurs chances d’adaptation'),
    artBox: { left: 94, top: 380, right: 910, bottom: 690 },
    body: [{ zone: 'effect', items: [ic('tags/plant'), sy('/'), ic('tags/animal'), sy('/'), ic('tags/microbe'), sy(':'), ic('resources/microbe'), sy('*')] }, { zone: 'body', items: [ic('resources/plant'), ic('resources/plant')] }] }),
  comete: fiche({ cardType: 'red', cost: 21, title: titre('Pluie de glace'), tags: ['space', 'event'], description: texte('Augmentez la température de 1 et placez une tuile Océan.'), flavor: texte('Préparez-vous à être servis !'),
    body: [{ zone: 'body', items: [ic('globalparameters/temperature'), ic('tiles/ocean')] }] })
};
const PARTIE = { ok: true, puces: ['a'], solution: 'x', details: '', appliquer: [] };
const SYNTHESE = { style: 'classique', verdict: 'Bien.', equilibrage: PARTIE, jouer: PARTIE, composition: PARTIE, coherence: Object.assign({ controles: [] }, PARTIE) };
const BILAN = { cardFound: true, name: 'x', kind: 'active', cost: 13, tags: [], items: [], requirement: { kind: 'none', label: '', amount: null, tag: null }, scaling: null, engine: null, synthese: SYNTHESE, iconography: {}, clarity: {}, proposals: [] };
// Titre 3 = titre officiel (« Comète ») : le site doit l'écarter. Titre 4 = jugé passe-partout par Claude : dernier.
const TITRES = [['Le Chant des mimes', 'Elles ont appris à chanter comme les autres'], ['Caméléons moléculaires', 'Chaque génome voisin est un costume neuf, et elles adorent se déguiser pour la grande soirée de Mars'], ['Comète', 'y'], ['Technologie avancée', 'x']];

// plus (facultatif) : { dessin, reel, synthese, ambiances, codes (styles « S1 »…, point 536), nomStyle (point 538) }, ce que l'IA simulée répond de particulier (points 232, 254, 256).
async function poserIA(page, plus = {}) {
  const journal = [], retouches = [], demandes = [], attente = { image: 0 }; let lot = 0;
  const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 384; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#35507f'; x.fillRect(0, 0, 384, 256); x.fillStyle = '#ffd257'; x.fillRect(60, 60, 90, 120); return c.toDataURL('image/png').split(',')[1]; });
  await page.route(/^https:\/\/(api\.anthropic\.com|api\.openai\.com)\//, async route => {
    const rq = route.request(), entete = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    if (rq.method() === 'OPTIONS') return route.fulfill({ status: 200, headers: entete });
    const rend = o => route.fulfill({ status: 200, contentType: 'application/json', headers: entete, body: JSON.stringify(o) }).catch(() => {});
    if (/images\/edits/.test(rq.url())) {   // formulaire : [champ, valeur] sans l'image
      const f = {}; (rq.postDataBuffer() || Buffer.from('')).toString('latin1').replace(/name="([^"]+)"\r\n\r\n([\s\S]*?)\r\n--/g, (t, k, v) => { f[k] = v; });
      retouches.push(f); if (attente.image) await new Promise(o => setTimeout(o, attente.image));
      return rend({ data: [{ b64_json: png }] });
    }
    const c = JSON.parse(rq.postData()); demandes.push([rq.url().replace(/^.*?\/v1\//, ''), c.model, c.quality].filter(Boolean).join(' | '));
    if (/images\/generations/.test(rq.url())) {
      journal.push('image : ' + c.prompt.slice(0, 60)); if (attente.image) await new Promise(o => setTimeout(o, attente.image));
      return rend({ data: [{ b64_json: png }] });
    }
    if (/anthropic/.test(rq.url())) {
      const sch = c.output_config && c.output_config.format && c.output_config.format.schema, cles = sch ? Object.keys(sch.properties) : [];
      let o = {}, nom = cles[0];
      if (nom === 'sujet') o = { sujet: 'x', x0: 156, y0: 234, x1: 391, y1: 703, ...(plus.nomStyle ? { style: plus.nomStyle } : {}) };
      else if (nom === 'classement') o = { classement: [{ numero: 2, specifique: true }, { numero: 1, specifique: true }, { numero: 3, specifique: false }, { numero: 4, specifique: false }] };
      else if (/"cardType"/.test(JSON.stringify(sch))) { o = FICHES.mimetiques; nom = 'lecture de la carte'; }
      else { o = BILAN; nom = 'avis'; }
      journal.push('Claude : ' + nom);
      return rend({ content: [{ type: 'text', text: JSON.stringify(o) }], usage: { input_tokens: 100, output_tokens: 50 }, model: c.model, stop_reason: 'end_turn' });
    }
    const nom = c.response_format.json_schema.name; let o = { name: 'x', synthese: plus.synthese || SYNTHESE, engine: '', iconography: {}, clarity: {}, proposals: [] };
    if (nom === 'associations') {
      lot++; const n = lot > 1 ? ' ' + lot : '';
      o = { origine: { titre: 'Bactéries mimétiques', ambiance: 'z', effet: 'e', noteTitre: 6, noteAmbiance: 4, avis: 'Le titre dit le mimétisme, pas la récolte.', ...(plus.dessin ? { dessin: plus.dessin } : {}) },
        ...(plus.reel ? { ancrage: { possible: true, explication: '' } } : {}),
        associations: TITRES.map((t, i) => ({ ...(plus.reel ? { ancree: i === 1, reel: i === 1 ? plus.reel : '' } : {}), titre: t[0] === 'Comète' ? t[0] : t[0] + n, titreGarde: false, ...(plus.genres ? { genre: plus.genres[i] } : {}), ambiance: plus.ambiances ? plus.ambiances[(4 * (lot - 1) + i) % plus.ambiances.length] : t[1], ambianceGardee: false, synthese: 'Chaque badge joué devient un costume.', image: { idee: 'colonie qui change de peau', description: 'a colony ' + t[0], style: plus.codes ? plus.codes[i] : 'Gravure ancienne', styleConsigne: 'old engraving' } })) };
      const m = c.messages[c.messages.length - 1].content;
      nom && journal.push('ChatGPT : ' + nom + (Array.isArray(m) && m.some(x => x.type === 'image_url') ? ' (avec l’image de la carte entière)' : ''));
    } else journal.push('ChatGPT : ' + nom);
    return rend({ choices: [{ message: { content: JSON.stringify(o) } }], usage: { prompt_tokens: 10, completion_tokens: 10 } });
  });
  return { journal, attente, retouches, demandes };
}
async function serie(page) {
  await page.evaluate(async () => {
    localStorage.setItem(TMImport.shared.lsKey, 'cle-de-test-claude'); localStorage.setItem('tm_openai_key', 'cle-de-test-openai');
    // Tout préparer d'avance, carte suivante comprise : ce n'est plus le réglage d'office (point 490, essayé dans 101-retours-475.js).
    localStorage.setItem('tm_optim_avance_490', '4'); localStorage.setItem('tm_optim_fond_490', '1');
    const s = await TMCartes.ajouterSerie({ nom: 'Bio', code: 'B' }); TMCartes.activerSerie(s.id); TMNum.choisirSerie('B'); hideStart(); await TMSeries.majBande();
  });
  await page.waitForTimeout(400);
}
const lire = page => page.evaluate(() => {
  const s = TMOptim.etat(), l = TMErgo.artLayer(), t = TMErgo.cardTexts();
  return { position: s ? s.pos : null, validee: s ? !!s.validee : null, propositions: s ? s.associations.map(a => a.titre + ' : ' + a.etat) : null, titre: t.title, ambiance: t.flavor,
    illustration: l ? { sujet: l._sujet, luminosite: l._lum, centree: !!l._sujetPos } : null, avisPerimes: [TMBalance.bgState().stale, TMAvisGPT.etat().stale], avisPrets: [TMBalance.bgState().has, TMAvisGPT.etat().has],
    ecran: ['opt-vue', 'tm-gauche-pliee', 'tm-calques-plies'].filter(c => document.body.classList.contains(c)) };
});
const pretes = (page, n) => page.waitForFunction(k => { const s = TMOptim.etat(); return s && s.pos !== null && s.pos >= 0 && !s._occupe && s.associations.filter(a => a.etat === 'prete').length >= k; }, n, { timeout: 25000 }).then(() => page.waitForTimeout(700));
// Point 490 : les avis ne partent plus tout seuls, ils se demandent avec leurs boutons.
const demanderAvis = async page => { await page.evaluate(() => { TMBalance.startBackground(); TMAvisGPT.lancer(); }); await page.waitForFunction(() => TMBalance.bgState().has && TMAvisGPT.etat().has, null, { timeout: 15000 }); await page.waitForTimeout(500); };
const historique = page => page.evaluate(() => undoIndex);

module.exports = [
  // C : textes et icônes en taille native, image la plus haute possible, une seule annulation, deux fois = pareil.
  { nom: 'optimiser-la-place', image: true, noeud: async page => {
    return page.evaluate(async f => {
      const E = TMErgo, photo = () => T.calques().map(c => JSON.stringify(Object.assign({}, c.calque, { name: '' }))).join('|');
      TMImport.creer(f); await T.pause(100);
      const h = () => Math.round(TMFinitions.fenetre().V.h), tailles = () => T.ids().map(i => aLayers[i]).filter(l => l && l.type === 'text').map(l => l.height);
      const out = { avant: { image: h(), textes: tailles() } }, p0 = photo(), u0 = undoIndex;
      document.getElementById('harmo-place').click(); await T.pause(80);
      out.apres = { image: h(), textes: tailles() }; out.annulations = undoIndex - u0;
      const p1 = photo(); E.optimiserPlace(true); out.deuxiemeClicIdentique = photo() === p1;
      while (undoIndex > u0) { undo(); await T.pause(40); } out.annule = photo() === p0;
      E.optimiserPlace(true); out.etat = await T.etat(); return out;
    }, FICHES.mimetiques);
  } },
  // G1 : la carte officielle qui a le même effet passe devant.
  { nom: 'cartes-officielles-proches', noeud: async page => {
    const out = {};
    for (const k of Object.keys(FICHES)) out[k] = await page.evaluate(async f => { TMImport.creer(f); await T.pause(60); return TMBalance.similar(TMErgo.balanceInput().r, 6, TMBalance.texteEffet()).map(o => o.c.f || o.c.n); }, FICHES[k]);
    return out;
  } },
  // B, B bis, D, E, F1, G3, K1 : du fichier choisi jusqu'à la carte validée.
  { nom: 'ajouter-et-optimiser', image: true, noeud: async page => {
    const { journal } = await poserIA(page), out = {}; await serie(page);
    const [choix] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-a="optimiser-ajout"]')]); await choix.setFiles(CARTE_TEST);
    await pretes(page, 2); out.sansAvis = (await lire(page)).avisPrets; await demanderAvis(page); out.premiere = await lire(page);
    out.panneau = await page.evaluate(() => document.getElementById('opt-panneau').innerText.split('\n').map(x => x.trim()).filter(Boolean));
    out.coteACote = await page.evaluate(() => { const a = document.querySelector('#opt-original img').getBoundingClientRect(), b = document.getElementById('cmcanvas').getBoundingClientRect(); return { aGauche: a.right <= b.left, memeHauteur: Math.abs(a.height - b.height) < 40, dansLaPage: b.right <= innerWidth }; });
    out.vignette = await page.evaluate(() => document.querySelector('.lb-verif').textContent);
    const h0 = await historique(page);
    await page.click('[data-o="suiv"]'); await page.waitForFunction(() => TMOptim.etat().pos === 1, null, { timeout: 8000 }); await pretes(page, 2); out.suivante = await lire(page);
    out.uneSeuleAnnulation = (await historique(page)) - h0;
    await page.click('[data-o="original"]'); await page.waitForTimeout(700); out.original = await lire(page);
    await page.click('[data-o="suiv"]'); await page.waitForTimeout(900);
    await page.click('[data-o="vue"]'); await page.waitForTimeout(150); out.originalMasque = await page.evaluate(() => getComputedStyle(document.getElementById('opt-original')).display === 'none');
    await page.click('#opt-valider'); await page.waitForTimeout(1200);
    const fin = await lire(page); out.validee = { titre: fin.titre, validee: fin.validee, ecran: fin.ecran };
    out.fini = await page.evaluate(() => ({ aVerifier: !!document.querySelector('.lb-verif'), carteOriginaleMasquee: getComputedStyle(document.getElementById('opt-original')).display === 'none' }));
    out.appels = [...new Set(journal)].sort(); return out;
  } },
  // K1 : réglage 0 (rien d'avance), « Autre proposition », autre carte ouverte pendant un dessin, F5.
  { nom: 'propositions-changement-de-carte', noeud: async page => {
    const { attente } = await poserIA(page), out = {}; await serie(page);
    for (const k of ['comete', 'mimetiques']) { await page.evaluate(f => { TMImport.creer(f); return TMCartes.enregistrer(true); }, FICHES[k]); await page.waitForTimeout(700); }
    await page.evaluate(() => { localStorage.setItem('tm_optim_avance_490', '0'); localStorage.setItem('tm_coche_suivante', '1'); });
    await page.click('[data-a="optimiser"]'); await pretes(page, 1); await demanderAvis(page); out.rienDAvance = await lire(page);
    out.boutons = await page.evaluate(() => [...document.querySelectorAll('#opt-panneau [data-o]')].map(b => b.textContent.replace(/≈.*/, '').trim() + (b.disabled ? ' (gris)' : '')));
    attente.image = 1500; await page.click('[data-o="autre"]'); await page.waitForTimeout(400); out.indicateur = await page.evaluate(() => document.querySelector('.opt-prep').textContent);
    const autre = '#lot-bande .lb-v:not(.en-cours)';
    await page.click(autre); await page.waitForTimeout(2800); const b = await lire(page); out.autreCarteIntacte = { titre: b.titre, ambiance: b.ambiance, illustration: b.illustration, ecran: b.ecran };
    await page.click(autre); await page.waitForTimeout(1500); attente.image = 0; out.retour = await lire(page);
    out.avisCoteACote = await page.evaluate(async () => { TMAssist.voirAvis('claude'); await T.pause(200); const v = i => { const e = document.querySelector(i + ' .modal') || document.querySelector(i); return e.getBoundingClientRect(); }, a = v('#eq-overlay'), g = v('#gpt-overlay'); document.getElementById('gpt-close').click(); document.getElementById('eq-close').click(); return a.width > 100 && g.width > 100 && a.right <= g.left + 1; });
    await page.waitForTimeout(1300); await page.reload(); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(1800);
    const f5 = await lire(page); out.apresF5 = { propositions: f5.propositions, titre: f5.titre, avisPerimes: f5.avisPerimes };
    await page.evaluate(() => TMOptim.vue(true)); await page.click('#opt-valider'); await page.waitForTimeout(1800);
    out.cocheOuvreLaSuivante = (await lire(page)).titre; return out;
  } },
  // Sans clé OpenAI : la place est optimisée, le message dit quoi faire ; Prélude (carte horizontale) accepté.
  { nom: 'sans-cle-openai-prelude', noeud: async page => {
    await poserIA(page); await serie(page); const out = {};
    await page.evaluate(async () => { localStorage.removeItem('tm_openai_key'); await T.demarrer('prelude'); T.clic('resources/plant'); TMErgo.applyTitle('Biolab'); });
    await page.waitForTimeout(300); await page.click('[data-a="optimiser"]'); await page.waitForTimeout(1500);
    out.sansCle = await page.evaluate(() => document.getElementById('opt-panneau').innerText.split('\n').filter(x => /clé/.test(x)));
    await page.evaluate(() => localStorage.setItem('tm_openai_key', 'cle')); await page.click('[data-a="optimiser"]'); await pretes(page, 1); out.prelude = await lire(page);
    return out;
  } },
  // B ter, A3 : colonnes repliées sans optimisation (gardées après F5), jauge et alerte de mémoire.
  { nom: 'colonnes-et-memoire', noeud: async page => {
    const out = {}; await page.evaluate(async () => { await T.demarrer('green_normal'); });
    const mesure = () => page.evaluate(() => ({ gauche: document.getElementById('mySidebar').offsetWidth > 60, calques: document.getElementById('layer-panel').offsetWidth > 60, zoom: document.getElementById('cmcanvas').getBoundingClientRect().width }));
    const a = await mesure(); await page.click('#pli-gauche'); await page.click('#pli-calques'); await page.waitForTimeout(400); const b = await mesure();
    await page.evaluate(() => autoSaveImmediately()); await page.reload(); await page.waitForTimeout(900); const c = await mesure();
    await page.click('#pli-gauche'); await page.click('#pli-calques'); await page.waitForTimeout(300); const d = await mesure();
    const net = x => [x.gauche, x.calques]; out.colonnes = { ouvertes: net(a), pliees: net(b), apresF5: net(c), rouvertes: net(d), cartePasPlusPetite: b.zoom >= a.zoom };
    out.alerteAvant = await page.evaluate(() => { const e = document.getElementById('memoire-alerte'); return !!e && e.offsetParent !== null; });
    Object.assign(out, await page.evaluate(async () => { TMMemoire.echec({ name: 'QuotaExceededError' }, 'image'); openSettings(); await new Promise(r => setTimeout(r, 300));
      return { jauge: /Mo utilisés sur/.test(document.getElementById('memoire-section').innerText), alerte: document.getElementById('memoire-alerte').innerText.replace(/\s+/g, ' ') }; }));
    return out;
  } }
];
module.exports.outils = { FICHES, SYNTHESE, CARTE_TEST, ic, sy, fiche, titre, texte, poserIA, serie, lire, pretes, demanderAvis };
