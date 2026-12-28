// Points 296 à 300 (23 décembre 2026) : export de la série en coulisses dans deux dossiers, champ de consigne sous les propositions,
// « Clarté du texte » en phrases officielles, avertissement à la fermeture, micro bien visible.
// AUCUN appel réel : IA, micro et dossiers du disque sont simulés.
'use strict';
const { FICHES, poserIA, serie } = require('./80-optimiser.js').outils;

// Faux micro du navigateur : __micro.dit('…') = phrase reconnue, __micro.refuse('not-allowed') = refus de Chrome.
const FAUX_MICRO = () => {
  window.__micro = { ouverts: 0, r: null, dit: t => { const f = [{ transcript: t }]; f.isFinal = true; window.__micro.r.onresult({ resultIndex: 0, results: [f] }); }, refuse: k => window.__micro.r.onerror({ error: k }) };
  window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { window.__micro.ouverts++; window.__micro.r = this; } stop() { window.__micro.ouverts--; if (this.onend) this.onend(); } };
};
// Faux dossiers du disque (mémoire privée du navigateur) : 1er choix = « Images », 2e = « Projets ».
const DISQUE = async () => {
  const r = await navigator.storage.getDirectory(), D = window.__disque = { liste: async () => { const o = {}; for (const n of ['Images', 'Projets']) { o[n] = []; for await (const k of D[n].keys()) o[n].push(k); o[n].sort(); } return o; },
    vider: async () => { for (const n of ['Images', 'Projets']) for (const k of (await D.liste())[n]) await D[n].removeEntry(k); } };
  for (const n of ['Images', 'Projets']) D[n] = await r.getDirectoryHandle(n, { create: true });
  window.showDirectoryPicker = async o => D[o.id === 'tm-serie-images' ? 'Images' : 'Projets'];
  FileSystemHandle.prototype.queryPermission = FileSystemHandle.prototype.requestPermission = async () => 'granted';
};
const etatMicro = (page, sel) => page.evaluate(s => {
  const b = document.querySelector(s), c = b.parentNode.querySelector('textarea, input'), st = getComputedStyle(b);
  return { texte: b.getAttribute('data-mic-etat'), affiche: getComputedStyle(b, '::after').content, rouge: st.backgroundColor, champEntoure: c.classList.contains('mic-champ') && getComputedStyle(c).outlineColor, champ: c.value, ouverts: window.__micro.ouverts };
}, sel);

// Point 619 : des cartes ne sont pas validées : la question passe avant la fenêtre des dossiers. Rend cette question, ou null.
const fenetreSerie = async page => {
  const oui = '.tm-dialogue .btn:has-text("Enregistrer quand même")'; await page.waitForSelector('#es-fenetre, ' + oui, { timeout: 6000 });
  if (!await page.$(oui)) return null;
  const q = await page.evaluate(() => document.querySelector('.tm-dialogue p').textContent); await page.click(oui); await page.waitForSelector('#es-fenetre', { timeout: 6000 }); return q;
};

module.exports = [
  // 299 : message du navigateur seulement si une écriture de « Mes cartes » attend.
  { nom: 'avertissement-a-la-fermeture', noeud: async page => {
    const demande = () => page.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; });
    const out = {};
    await page.evaluate(() => T.demarrer('green_normal')); await page.waitForTimeout(1300);
    out.modeleVierge = await demande();
    await page.evaluate(() => { T.clic('resources/plant'); }); out.toutJusteModifiee = await demande();
    await page.evaluate(() => TMCartes.enregistrer()); out.enregistree = await demande();
    await page.evaluate(() => { drawProject(); autoSaveImmediately(); }); out.redessineeSansChangement = await demande();
    await page.evaluate(() => { TMErgo.applyTitle('Serre'); autoSaveImmediately(); }); out.titreChange = await demande();
    await page.waitForTimeout(500);   // « Rester sur la page » : l'écriture est partie tout de suite
    out.ensuite = await demande(); out.titreGarde = await page.evaluate(() => TMCartes.lire(TMCartes.courante()).then(r => r.titre));
    return out;
  } },
  // 296 : la carte affichée ne bouge pas, rien n'est écrit dans « Mes cartes », fichiers identiques à ceux de l'éditeur.
  { nom: 'serie-enregistree-en-coulisses', noeud: async page => {
    const out = {}; await serie(page); await page.evaluate(DISQUE);
    // Trois cartes : une avec illustration, une simple, une lue mais pas encore ouverte.
    await page.evaluate(async f => {
      const img = document.createElement('canvas'); img.width = 600; img.height = 400; const x = img.getContext('2d'); x.fillStyle = '#35507f'; x.fillRect(0, 0, 600, 400); x.fillStyle = '#ffd257'; x.fillRect(90, 90, 140, 180);
      TMImport.creer(f.mimetiques); await T.pause(300); TMNum.depuisSauvegarde({ serie: 'B', num: 1 }); TMImport.placeArt(img, TMErgo.templateName(), 'essai', 'entiere'); drawProject(); saveToHistory(); autoSaveImmediately(); await T.pause(200); await TMCartes.enregistrer(true);
      TMImport.creer(f.comete); await T.pause(300); TMNum.depuisSauvegarde({ serie: 'B', num: 2 }); drawProject(); saveToHistory(); autoSaveImmediately(); await T.pause(200); await TMCartes.enregistrer(true);
      const c = T.ids().find(i => aLayers[i].type === 'block'); T.selectionner ? T.selectionner(c) : TMErgo.selectId && TMErgo.selectId(c);
    }, FICHES);
    const photo = () => page.evaluate(async () => JSON.stringify({ json: lastAutoSave, calques: Object.keys(aLayers), histo: [undoHistory.length, undoIndex], courante: TMCartes.courante(), num: TMNum.etat(), sel: (document.querySelector('.divRec.selected') || {}).id || null,
      cartes: (await TMCartes.liste()).map(r => JSON.stringify(Object.assign({}, r, { modifie: 0 }))), memoire: Object.keys(localStorage).filter(k => k !== 'tm_journal').sort().map(k => k + '=' + localStorage.getItem(k)) }));
    await page.waitForTimeout(3000); await page.evaluate(async () => {   // minuteries du chargement passées
      await TMCartes.enregistrer(true); const s = (await TMCartes.series())[0]; await TMCartes.ajouterAttente({ attente: true, contenu: { genre: 'site', couches: JSON.parse(lastAutoSave).map((l, i) => i ? l : { _jz: 1, v: 6 }) }, titre: 'Pluie de glace', serie: 'B', serieId: s.id, num: 3, p: {} });
    });
    const avant = await photo(); out.illustration = await page.evaluate(async () => Object.keys((await TMCartes.liste()).find(r => r.num === 1).images).length);
    await page.evaluate(() => document.getElementById('btn-export-serie').click()); await fenetreSerie(page);
    out.fenetre = await page.evaluate(() => document.querySelector('#es-fenetre .modal').innerText.split('\n').map(x => x.trim()).filter(Boolean));
    out.boutonAvantChoix = await page.evaluate(() => document.querySelector('#es-fenetre [data-a="go"]').disabled);
    await page.click('[data-choix="images"]'); await page.click('[data-choix="raw"]'); await page.waitForTimeout(100);
    await page.click('#es-fenetre [data-a="go"]'); await page.waitForSelector('#export-serie');
    out.pendant = await page.evaluate(() => ({ annuler: !!document.querySelector('#export-serie [data-es="annuler"]'), cadreCache: getComputedStyle(document.getElementById('tm-coulisses')).visibility }));
    await page.waitForSelector('#export-serie [data-es="fermer"]', { timeout: 60000 });
    out.resultat = await page.evaluate(() => document.getElementById('export-serie').innerText.split('\n').filter(Boolean));
    out.rienNaBouge = (await photo()) === avant; out.fichiers = await page.evaluate(() => __disque.liste());
    out.cadreRetire = await page.evaluate(() => !document.getElementById('tm-coulisses'));
    // Mêmes fichiers que « Export image » et « Export RAW » de l'éditeur, à l'octet près.
    out.identiques = await page.evaluate(async () => {
      const lire = async (d, n) => new Uint8Array(await (await (await __disque[d].getFileHandle(n)).getFile()).arrayBuffer()), egal = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]), r = {};
      for (const c of (await TMCartes.liste()).filter(x => !x.attente)) {
        resetProject(false); userImageList.length = 0;   // le numéro d'ordre de l'image dans la session est écrit dans le RAW
        await TMCartes.ouvrirCarte(c.id); await TMOrigine.charger(); await TMCartes.attendrePret();
        const i = TMNum.nomFichier('CARTE'), w = TMNum.nomFichier('RAW');
        r[i] = egal(await lire('Images', i + '.png'), new Uint8Array(await TMExport.imageBlob().arrayBuffer())); r[w] = egal(await lire('Projets', w + '.png'), new Uint8Array(await TMExport.rawBlob().arrayBuffer()));
      }
      return r;
    });
    // Deuxième fois : dossiers déjà proposés, une seule question pour les fichiers déjà là.
    await page.click('#export-serie [data-es="fermer"]'); await page.evaluate(() => document.getElementById('btn-export-serie').click()); await fenetreSerie(page); await page.waitForFunction(() => { const b = document.querySelector('#es-fenetre [data-a="go"]'); return b && !b.disabled; });
    await page.click('#es-fenetre [data-a="go"]'); await page.waitForSelector('#es-fenetre [data-a="garder"]'); out.dejaLa = await page.evaluate(() => document.querySelector('.es-message').textContent);
    await page.click('#es-fenetre [data-a="garder"]'); await page.waitForSelector('#export-serie [data-es="fermer"]', { timeout: 60000 }); out.apresGarder = await page.evaluate(() => __disque.liste());
    return out;
  } },
  // 296 : image perdue, dossier supprimé en route, annulation, et les deux ZIP d'un navigateur sans accès aux dossiers.
  { nom: 'serie-en-coulisses-erreurs-et-secours', noeud: async page => {
    const out = {}; await serie(page); await page.evaluate(DISQUE);
    await page.evaluate(async f => {
      for (let n = 1; n <= 3; n++) {
        TMImport.creer(f.comete); await T.pause(300); TMNum.depuisSauvegarde({ serie: 'B', num: n }); const c = document.createElement('canvas'); c.width = 60; c.height = 40; c.getContext('2d').fillRect(0, 0, 60, 40); if (n === 2) TMImport.placeArt(c, TMErgo.templateName(), 'x', 'entiere');
        drawProject(); saveToHistory(); autoSaveImmediately(); await T.pause(150); await TMCartes.enregistrer(true); await TMCartes.marquer({ valide: true });
      }
      const r = (await TMCartes.liste()).find(x => x.num === 2); r.images = {}; await TMCartes.ecrireCarte(r);
    }, FICHES);
    const lancer = async () => { await page.evaluate(() => document.getElementById('btn-export-serie').click()); await fenetreSerie(page); await page.click('[data-choix="images"]'); await page.click('[data-choix="raw"]'); await page.waitForTimeout(100); await page.click('#es-fenetre [data-a="go"]'); };
    const fin = async () => { await page.waitForSelector('#export-serie [data-es="fermer"]', { timeout: 60000 }); const t = await page.evaluate(() => { const p = document.getElementById('export-serie'); return { role: p.querySelector('[role]').getAttribute('role'), texte: p.innerText.split('\n').filter(Boolean) }; }); await page.click('#export-serie [data-es="fermer"]'); return t; };
    await lancer(); out.imagePerdue = await fin();
    await page.evaluate(() => __disque.vider()); await page.evaluate(() => { TMNum.disque.ecrire = (e => (d, n, b) => /B02/.test(n) ? Promise.reject(new DOMException('x', 'NotFoundError')) : e(d, n, b))(TMNum.disque.ecrire); });
    await lancer(); out.dossierSupprime = await fin();
    await page.evaluate(() => __disque.vider()); await lancer(); await page.waitForSelector('#export-serie [data-es="annuler"]'); await page.click('#export-serie [data-es="annuler"]'); out.annule = await fin();
    out.apresAnnulation = await page.evaluate(() => ({ cadre: !!document.getElementById('tm-coulisses'), enCours: TMExportSerie.enCours() }));
    await page.evaluate(() => { window.showDirectoryPicker = undefined; window.__zips = []; window.telecharger = (b, n) => __zips.push(n + (b.size > 1000 ? '' : ' (vide)')); });
    await page.evaluate(() => document.getElementById('btn-export-serie').click());
    // Point 327 : la carte signalée plus haut a perdu sa coche verte : le site le dit et demande avant de tout exporter.
    await page.waitForSelector('.tm-dialogue'); out.question = await page.evaluate(() => document.querySelector('.tm-dialogue').innerText.split('\n').filter(Boolean)); await page.click('.tm-dialogue .btn-o, .tm-dialogue .btn-p');
    out.secours = await fin(); await page.waitForTimeout(500); out.zips = await page.evaluate(() => __zips);
    return out;
  } },
  // 297 : consigne sous les propositions de la zone à droite de la carte : longueur vérifiée et redemandée, liste gardée jusqu'à
  // l'arrivée de la nouvelle, retour possible, champ dicté.
  { nom: 'consigne-sous-les-propositions', avantChargement: page => page.addInitScript(FAUX_MICRO), noeud: async page => {
    await page.setViewportSize({ width: 2400, height: 1000 }); const demandes = [], out = {}; let retard = 0, nImg = 0;
    const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 60; c.height = 40; c.getContext('2d').fillRect(0, 0, 60, 40); return c.toDataURL('image/png').split(',')[1]; });
    const court = 'Un dôme, deux serres', deux = 'Sous le dôme, les fraises ont un goût de fer';
    await page.route(/^https:\/\/(api\.anthropic\.com|api\.openai\.com)\//, async r => {
      const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, q = r.request(); if (q.method() === 'OPTIONS') return r.fulfill({ status: 200, headers: h });
      const rend = o => r.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify(o) }).catch(() => {}), c = JSON.parse(q.postData());
      if (/openai/.test(q.url())) { nImg++; return rend({ data: [{ b64_json: png }] }); }
      const t = c.messages[0].content[0].text, n = demandes.push(t), cle = Object.keys(c.output_config.format.schema.properties)[0], nb = Number((/Propose exactement (\d+)/.exec(t) || [])[1]) || 4;
      if (retard) await new Promise(o => setTimeout(o, retard));
      const L = (f, k) => Array.from({ length: k }, (x, i) => f(i));
      const o = cle === 'titles' ? { titles: L(i => ({ title: 'Titre ' + n + '-' + i, idea: '', angle: '' }), nb) } : cle === 'flavors' ? { flavors: L(i => ({ text: (/CONSIGNE/.test(t) && i % 2 ? deux : court) + ' ' + n + i, tone: 'sérieux', angle: '' }), nb), effectIdeas: [] }
        : { ideas: L(i => ({ fr: 'idée ' + n + '-' + i, prompt: 'scene ' + n + '-' + i, style: 'Style ' + n + i, styleConsigne: 'oil' }), 4) };
      return rend({ content: [{ type: 'text', text: JSON.stringify(o) }], usage: { input_tokens: 10, output_tokens: 10 }, model: c.model, stop_reason: 'end_turn' });
    });
    await page.evaluate(async f => { localStorage.setItem('tm_import_key', 'cle-de-test-claude'); localStorage.setItem('tm_openai_key', 'cle-de-test-openai'); hideStart(); TMImport.creer(f); await T.pause(400); T.deselectionner(); }, FICHES.mimetiques); await page.waitForTimeout(700);
    const liste = () => page.evaluate(() => [...document.querySelectorAll('.zr-prop, .zr-img .lg:not(.sty)')].map(e => e.textContent)), pret = k => page.waitForFunction(k => !TMAssist.rapide.occupe(k) && !document.querySelector('[data-zr="regen"]').disabled, k, { timeout: 15000 });
    // Ambiance : 2 textes sur 4 trop courts ; le site redemande ceux qui manquent (3 demandes au plus).
    await page.click('.zr-bloc > [data-zr="f"]'); await page.waitForSelector('#zr-consigne'); await pret('f'); const avant = await liste();
    await page.click('#zr-cons-mic'); await page.evaluate(() => __micro.dit('sur 2 lignes')); out.dicte = await page.inputValue('#zr-consigne'); await page.click('#zr-cons-mic');
    retard = 300; const d0 = demandes.length; await page.click('[data-zr="regen"]'); await page.waitForTimeout(150); out.garderPendant = JSON.stringify(await liste()) === JSON.stringify(avant);
    await page.focus('#zr-consigne'); await page.waitForTimeout(500); out.curseurGarde = await page.evaluate(() => document.activeElement.id);
    await pret('f'); retard = 0; const l2 = await liste(); out.ambiance = { demandes: demandes.slice(d0).map(t => (/Propose exactement \d+/.exec(t) || [])[0]), lignes: await page.evaluate(l => l.map(TMAssist.rapide.lignes), l2), message: await page.evaluate(() => TMAssist.rapide.message().m.replace(/\(.*/, '')) };
    out.consigneEnvoyee = { texte: /CONSIGNE DE L’AUTEUR[^«]*« sur 2 lignes »/.test(demandes[d0]), dejaVus: demandes[d0].includes(avant[3]), longueur: (/Longueur : [^.]*/.exec(demandes[d0]) || [])[0], rates: /Essais précédents écartés/.test(demandes[d0 + 1]) };
    await page.click('[data-zr="revoir"]'); out.revenir = JSON.stringify(await liste()) === JSON.stringify(avant); await page.click('[data-zr="revoir"]'); out.revenirEncore = JSON.stringify(await liste()) === JSON.stringify(l2);
    await page.click('[data-zr="fermer"]');
    // Titres : consignes précédentes et titres refusés envoyés.
    await page.click('.zr-bloc > [data-zr="t"]'); await page.waitForSelector('#zr-consigne'); await pret('t'); const t1 = await liste();
    await page.click('[data-zr="regen"]'); await page.waitForTimeout(80); out.sansConsigne = await page.evaluate(() => TMAssist.rapide.message().m);
    await page.fill('#zr-consigne', 'plus humoristique'); await page.press('#zr-consigne', 'Enter'); await pret('t'); await page.fill('#zr-consigne', 'parle plutôt de fourmis'); await page.click('[data-zr="regen"]'); await pret('t');
    const dt = demandes[demandes.length - 1]; out.titres = { nb: (await liste()).length, consigneAvant: /Consignes déjà données[^:]*: « plus humoristique »/.test(dt), premiersRefuses: t1.every(t => dt.toLowerCase().includes(t.replace('police réduite', '').trim().toLowerCase())) };
    await page.click('[data-zr="fermer"]');
    // Illustrations.
    await page.click('.zr-bloc > [data-zr="i"]'); await page.waitForSelector('#zr-consigne'); await pret('i'); const i1 = await liste(), n1 = nImg;
    await page.fill('#zr-consigne', 'de nuit'); retard = 300; await page.click('[data-zr="regen"]'); await page.waitForTimeout(150); out.imagesGardees = JSON.stringify(await liste()) === JSON.stringify(i1); await pret('i');
    const di = demandes[demandes.length - 1]; out.illustrations = { neuves: (await liste()).filter(x => !i1.includes(x)).length, dessins: nImg - n1, consigne: /CONSIGNE DE L’AUTEUR[^«]*« de nuit »/.test(di), scenesDonnees: /scene \d+-3/.test(di) };
    await page.click('[data-zr="revoir"]'); out.imagesRevenues = JSON.stringify(await liste()) === JSON.stringify(i1);
    out.colonneEcriture = await page.evaluate(() => { TMAssist.setTab('wri'); return [...document.querySelectorAll('#as-wri [data-regen], #as-wri [data-revoir]')].map(b => b.getAttribute('data-regen') ? 'régénérer ' + b.getAttribute('data-regen') : 'revoir ' + b.getAttribute('data-revoir')); });
    out.lectures = await page.evaluate(() => Object.fromEntries(['sur 2 lignes', 'deux lignes maximum', '2 ou 3 lignes', 'une seule ligne', 'pas sur 3 lignes', 'une ligne de plus', 'plus long', 'mets-le plutôt sur trois lignes'].map(t => [t, TMAssist.rapide.lignesVoulues(t)])));
    return out;
  } },
  // 297, écran avant / après : la consigne refait la proposition affichée ; seul le texte est visé : le dessin est repris, sans rien repayer.
  { nom: 'consigne-dans-l-ecran-avant-apres', noeud: async page => {
    await page.setViewportSize({ width: 1886, height: 870 }); const demandes = [], out = {}, { journal } = await poserIA(page); let force = false;
    await page.route(/chat\/completions/, async r => {
      const q = r.request(), c = q.method() === 'POST' ? JSON.parse(q.postData()) : null; if (!c || c.response_format.json_schema.name !== 'associations' || !force) return r.fallback();
      const t = c.messages[c.messages.length - 1].content[0].text; demandes.push(t);
      const o = { origine: { titre: 'x', ambiance: 'z', effet: 'e', noteTitre: 6, noteAmbiance: 4, avis: 'x' }, associations: [{ titre: 'Caméléons moléculaires', ambiance: demandes.length < 2 ? 'Trop court' : 'Chaque génome voisin devient un costume neuf pour la soirée', dessinGarde: true, synthese: 'x', image: { idee: 'x', description: 'x', style: 'x', styleConsigne: 'x' } }] };
      return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ choices: [{ message: { content: JSON.stringify(o) } }], usage: { prompt_tokens: 10, completion_tokens: 10 } }) });
    });
    await serie(page); await page.evaluate(async f => { hideStart(); TMImport.creer(f); await T.pause(200); drawProject(); saveToHistory(); autoSaveImmediately(); await T.pause(1200); await TMSeries.majBande(); }, FICHES.mimetiques);
    await page.waitForSelector('[data-a="optimiser"]'); await page.click('[data-a="optimiser"]');
    const pretes = k => page.waitForFunction(k => { const s = TMOptim.etat(); return s && s.pos >= 0 && !s._occupe && !s._applique && s.associations.filter(a => a.etat === 'prete').length >= k; }, k, { timeout: 25000 }); await pretes(2);
    const bouton = () => page.evaluate(() => document.querySelector('[data-o="variante"]').textContent.replace(/≈.*/, '').trim()); out.boutonVide = await bouton();
    await page.fill('#opt-commentaire', 'ambiance sur 2 lignes'); out.boutonEcrit = await bouton(); force = true;
    const nb = await page.evaluate(() => TMOptim.etat().associations.filter(a => a.etat === 'prete').length), dessins = journal.filter(x => /^image/.test(x)).length, img0 = await page.evaluate(() => TMOptim.etat().associations[TMOptim.etat().pos].image.url.length);
    await page.click('[data-o="variante"]'); await page.waitForFunction(n => TMOptim.etat().pos === n && !TMOptim.etat()._applique, nb, { timeout: 12000 });
    out.apres = await page.evaluate(() => ({ titre: TMErgo.cardTexts().title, ambiance: TMErgo.cardTexts().flavor, lignes: TMAssist.rapide.lignes(TMErgo.cardTexts().flavor) }));
    out.demandesAuMoins2 = demandes.length >= 2;   // une troisième peut déjà préparer la proposition d’avance (point 326)
    out.dessinsEnPlus = journal.filter(x => /^image/.test(x)).length - dessins; out.memeImage = await page.evaluate(() => TMOptim.etat().associations[TMOptim.etat().pos].image.url.length) === img0;
    out.consigne = (/CONSIGNE DU CRÉATEUR[^»]*»/.exec(demandes[0]) || [])[0]; out.relance = /Essais écartés, mauvaise longueur : « Trop court »/.test(demandes[1] || '');
    await page.click('[data-o="prec"]'); await page.waitForFunction(n => TMOptim.etat().pos === n - 1 && !TMOptim.etat()._applique, nb); out.revenir = await page.evaluate(() => TMErgo.cardTexts().flavor);
    return out;
  } },
  // 300 : tous les micros passent par js/dictee.js.
  { nom: 'micro-bien-visible', avantChargement: page => page.addInitScript(FAUX_MICRO), noeud: async page => {
    const out = {};
    await page.evaluate(async () => { localStorage.setItem('tm_import_key', 'cle-de-test-claude'); await T.demarrer('green_normal'); T.clic('resources/plant'); T.deselectionner(); TMAssist.setTab('wri'); });
    const m = '#as-wri [data-mic="t"]';
    out.repos = await etatMicro(page, m);
    await page.click(m); out.ecoute = await etatMicro(page, m);
    await page.evaluate(() => { window.__micro.dit('une serre'); TMAssist.setTab('wri'); }); await page.waitForTimeout(100);
    out.panneauRedessine = await etatMicro(page, m);
    await page.click(m); out.arret = await etatMicro(page, m);
    await page.click(m); await page.evaluate(() => window.__micro.refuse('not-allowed')); out.refus = await etatMicro(page, m);
    out.message = await page.evaluate(() => document.getElementById('as-wst').textContent);
    // Un autre micro arrête le premier.
    await page.click(m); await page.evaluate(() => document.getElementById('gen-overlay').classList.remove('hidden'));
    await page.click('#gen-mic'); out.premierArrete = await page.evaluate(s => document.querySelector(s).classList.contains('on'), m); out.generateur = await etatMicro(page, '#gen-mic');
    await page.evaluate(() => document.getElementById('gen-overlay').classList.add('hidden')); await page.waitForTimeout(700);
    out.fenetreFermee = await page.evaluate(() => ({ ouverts: window.__micro.ouverts, actif: !!TMMicro.actif() }));
    return out;
  } }
];
module.exports.outils = { DISQUE, fenetreSerie };
