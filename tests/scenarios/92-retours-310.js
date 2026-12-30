// Points 310 à 317 (24 décembre 2026) : l'enregistrement d'une série ne change aucune carte et dit précisément ce qui diffère, deux zones
// de prérequis gardées, flèches des calques, dossier de backup. Le dossier est un vrai dossier du navigateur, l'autorisation est simulée.
'use strict';
const { serie } = require('./80-optimiser.js').outils;
const { DISQUE } = require('./89-retours-296.js').outils;
const { exporter, CARTES } = require('./91-retours-307.js').outils;

// La carte de Julien : un prérequis en haut (2 plantes) ET un encadré de prérequis posé à la main dans l'effet, avec sa température.
const DEUX_ZONES = async () => {
  await T.demarrer('green_normal'); T.clic('requisites/min_medium'); T.deposer('resources/plant', 250, 120); await T.pause(100);
  const boite = T.deposer('requisites/min_medium', 330, 860), temp = T.deposer('globalparameters/temperature', 330, 860); await T.pause(100);
  TMErgo.applyTitle('Contrôle thermique'); T.deselectionner(); drawProject(); await T.pause(200); drawProject(); saveToHistory(); autoSaveImmediately();
  return { boite, temp };
};
// Ce qui compte : chaque élément, sa place, sa taille, ses marques.
const VUE = () => T.ids().slice(1).map(id => aLayers[id]).filter(l => l.type === 'block' && !/templates|icons_extensions/.test(blockList[l.iNum].putUnder)).map(l => [blockList[l.iNum].putUnder + '/' + blockList[l.iNum].src, Math.round(l.x), Math.round(l.y), Math.round(l.width), l._inReq ? 'prérequis du haut' : '', l._reqLibre ? 'posé à la main' : ''].filter(x => x !== '').join(' '));

// Faux sélecteur de dossier et autorisation réglable (window.__auto), y compris après un rechargement.
const DOSSIER = () => {
  window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle(window.__nomDossier || 'Backup', { create: true });
  FileSystemHandle.prototype.queryPermission = async () => localStorage.getItem('essai_autorisation') || 'granted';
  FileSystemHandle.prototype.requestPermission = async () => { localStorage.removeItem('essai_autorisation'); return 'granted'; };
};
const contenu = (page, nom) => page.evaluate(async n => {
  const d = await (await navigator.storage.getDirectory()).getDirectoryHandle(n || 'Backup'), o = {};
  for await (const k of d.keys()) { const f = await (await d.getFileHandle(k)).getFile(), h = await crypto.subtle.digest('SHA-1', await f.arrayBuffer()); o[k] = f.size + ' ' + [...new Uint8Array(h)].slice(0, 6).join('-'); }
  return o;
}, nom);
const forme = n => n.replace(/_\d{4}-\d\d-\d\d_\d\dh\d\dm\d\d(?=[._])/, '_(date et heure)');
const fini = page => page.waitForFunction(() => window.TMBackup && !TMBackup.enCours() && !TMBackup.attente().length, null, { timeout: 60000 });

module.exports = [
  // 310 : la carte rouverte, relue d'un RAW, annulée / refaite garde ses DEUX zones ; « Prérequis » et « Sans prérequis » ne touchent que celle du haut.
  { nom: 'deux-zones-de-prerequis', image: true, page: new Function('return (async () => { const VUE = ' + VUE + ', DEUX_ZONES = ' + DEUX_ZONES + `;
    const out = {}; await DEUX_ZONES(); out.carte = VUE(); const avant = out.carte.join('|'), pareil = () => VUE().join('|') === avant ? 'identique' : VUE();
    await TMCartes.enregistrer(true); const id = TMCartes.courante(), json = (await TMCartes.lire(id)).json;
    for (let i = 0; i < 3; i++) { await TMCartes.ouvrirCarte(id); await TMCartes.attendrePret(); drawProject(); await T.pause(150); }
    out.rouverteTroisFois = pareil(); await TMCartes.enregistrer(true); out.memeFiche = TMComparaison.differences(JSON.parse(json), JSON.parse((await TMCartes.lire(id)).json));
    const raw = await TMComparaison.lireRaw(await TMExport.rawBlob(true)); out.raw = TMComparaison.differences(JSON.parse(json), raw);
    T.clic('resources/steel'); await T.pause(80); undo(); await T.pause(150); out.annuler = pareil();
    TMErgo.deselectAll(); T.clic('requisites/max_big'); await T.pause(150); out.autrePrerequis = VUE();
    TMErgo.deselectAll(); document.getElementById('image' + T.idx('requisites/normal')).click(); await T.pause(150); out.sansPrerequis = VUE();
    TMErgo.deselectAll(); T.clic('requisites/min_medium'); await T.pause(150); out.prerequisRemis = VUE(); T.deselectionner(); return out; })()`) },
  // 310 : « Enregistrer toutes les cartes de la série » : fiches, vignettes et RAW strictement identiques, avant comme après.
  { nom: 'serie-ne-change-aucune-carte', noeud: async page => {
    await serie(page); await page.evaluate(DISQUE); const out = {};
    await page.evaluate(CARTES); await page.evaluate(DEUX_ZONES); await page.evaluate(async () => { TMNum.depuisSauvegarde({ serie: 'B', num: 79 }); drawProject(); autoSaveImmediately(); await TMCartes.enregistrer(true); await TMCartes.marquer({ valide: true }); });
    const photo = () => page.evaluate(async () => ({ fiches: (await TMCartes.liste()).map(r => JSON.stringify(r)).sort(), calques: lastAutoSave + JSON.stringify(T.ids().map(i => aLayers[i])), ecran: T.png() }));
    await page.waitForTimeout(2500); const avant = await photo(); out.bilan = (await exporter(page)).bilan; await exporter(page); const apres = await photo();
    out.cartes = avant.fiches.length; const sansVignette = f => JSON.stringify(Object.assign(JSON.parse(f), { vignette: 0, vd: 0 })); out.fichesIdentiques = avant.fiches.every((f, i) => sansVignette(f) === sansVignette(apres.fiches[i])); /* point 696 : la vignette, elle, est refaite */ out.calquesIdentiques = avant.calques === apres.calques;
    // Chromium peut changer de moteur de dessin en route : un contour bouge alors de quelques nuances, sans que rien n'ait changé.
    out.ecranIdentique = await page.evaluate(async l => { const [x, y] = await Promise.all(l.map(async s => { const i = new Image(); i.src = s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; })); let max = 0; for (let k = 0; k < x.length; k++) max = Math.max(max, Math.abs(x[k] - y[k])); return max <= 24 || max; }, [avant.ecran, apres.ecran]);
    out.rawIdentiques = await page.evaluate(async () => { const o = []; for await (const k of __disque.Projets.keys()) { const c = await TMComparaison.lireRaw(await (await __disque.Projets.getFileHandle(k)).getFile()), r = (await TMCartes.liste()).find(x => k.includes('_' + TMNum.codePour(x.serie, x.num) + '_')); o.push(...TMComparaison.differences(JSON.parse(r.json), c).map(d => k + ' : ' + d)); } return o; });
    // Une carte déjà abîmée (l'encadré du haut manque, son icône est restée) est nommée ; rien n'est réparé.
    await page.evaluate(async () => { await TMCartes.ouvrirCarte((await TMCartes.liste()).find(x => x.num === 1).id); await TMCartes.attendrePret(); await T.pause(1500); });
    await page.evaluate(async () => { const r = (await TMCartes.liste()).find(x => x.num === 79), l = JSON.parse(r.json), k = l.findIndex(c => /min_medium/.test(c.cle || '') && !c._reqLibre); l.splice(k, 1); r.json = JSON.stringify(l); await TMCartes.ecrireCarte(r); });
    out.carteAbimee = (await exporter(page)).bilan; return out;
  } },
  // 310 : la phrase dit ce qui diffère. 312 : le même dessin en JPEG, réduit ou décalé d'un pixel n'est pas une différence.
  { nom: 'comparaison-precise', page: new Function('return (async () => { const DEUX_ZONES = ' + DEUX_ZONES + `;
    await DEUX_ZONES(); const a = JSON.parse(lastAutoSave), c = () => JSON.parse(JSON.stringify(a)), D = b => TMComparaison.differences(a, b), out = {}; let b;
    out.rien = D(c()); b = c().filter(l => !(/min_medium/.test(l.cle || '') && !l._reqLibre)); out.sansPrerequis = D(b); b = c().filter(l => !/temperature/.test(l.cle || '')); out.sansTemperature = D(b);
    b = c(); b.find(l => /temperature/.test(l.cle || '')).x += 40; out.deplacee = D(b); b = c(); b.find(l => l.type === 'text').data = 'Autre titre'; out.texte = D(b); return out; })()`) },
  { nom: 'vignette-fausse-alerte', noeud: async page => {
    await serie(page); await page.evaluate(DISQUE); await page.evaluate(CARTES);
    await page.evaluate(async () => {   // vignettes refaites : très compressée, petite, décalée d'un pixel
      const l = (await TMCartes.liste()).filter(r => r.num <= 3);
      for (const r of l) {
        const im = new Image(); im.src = r.vignette; await im.decode(); const c = document.createElement('canvas'), k = r.num === 2 ? 0.6 : 1; c.width = im.naturalWidth * k; c.height = im.naturalHeight * k;
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, r.num === 3 ? 1 : 0, r.num === 3 ? 1 : 0, c.width, c.height); r.vignette = c.toDataURL('image/jpeg', r.num === 1 ? 0.4 : 0.82); await TMCartes.ecrireCarte(r);
      }
    });
    return (await exporter(page)).bilan;
  } },
  // 311 : ▲ ▼ sur chaque ligne, en « Allégé » (calques cachés sautés) et en « Complet » ; l'encadré posé à la main est dans la liste.
  { nom: 'calques-fleches', page: new Function('return (async () => { const DEUX_ZONES = ' + DEUX_ZONES + `;
    const { boite, temp } = await DEUX_ZONES(), out = {}, visibles = () => T.ids().filter(id => document.getElementById(id).offsetParent), rang = id => T.ids().indexOf(id);
    const fl = (id, s) => document.querySelector('#' + id + ' [data-fleche="' + s + '"]'); await T.pause(100);
    out.surChaqueLigne = T.ids().slice(1).every(id => !!fl(id, 'avancer') && !!fl(id, 'reculer')); out.surLaBase = !!fl('dragdropdiv0', 'avancer'); out.boiteVisible = !!document.getElementById(boite).offsetParent;
    out.depart = rang(boite) < rang(temp) ? 'icône devant' : 'boîte devant'; const n = undoHistory.length, v = visibles().indexOf(boite), image = T.png();
    fl(boite, 'avancer').click(); await T.pause(80); out.apresUnClic = rang(boite) < rang(temp) ? 'icône devant' : 'boîte devant'; out.uneLignePlusBas = visibles().indexOf(boite) - v; out.dessinChange = T.png() !== image; out.pasDAnnuler = undoHistory.length - n; out.rienDeSelectionne = !selectedLayerId;
    undo(); await T.pause(150); const ids = T.ids(); out.annule = T.png() === image; out.flechesApresAnnuler = ids.slice(1).every(id => !!fl(id, 'avancer'));
    document.querySelector('#calques-mode [data-m="complet"]').click(); const d = ids[ids.length - 1], r = ids.length - 1; fl(d, 'avancer').click(); out.dejaDevant = rang(d) === r; fl(d, 'reculer').click(); out.recule = rang(d) - r; return out; })()`) },
  // 317 : chaque validation écrit l'image et le RAW, jamais par-dessus ; dossier perdu ou autorisation retirée : bandeau, puis tout est rattrapé.
  { nom: 'dossier-de-backup', noeud: async page => {
    const out = {}; await page.addInitScript(DOSSIER); await page.evaluate(DOSSIER); await serie(page);
    const carte = (n, t) => page.evaluate(async ([n, t]) => { await T.demarrer('green_normal', { vp: true }); T.clic('resources/steel'); TMErgo.applyTitle(t); TMNum.depuisSauvegarde({ serie: 'B', num: n }); T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately(); await TMCartes.enregistrer(true); }, [n, t]);
    const valider = () => page.evaluate(() => TMSeries.basculerValide()), bandeau = () => page.evaluate(() => { const b = document.getElementById('backup-alerte'); return b ? [b.querySelector('span').textContent].concat([...b.querySelectorAll('button')].map(x => x.textContent)) : null; });
    await carte(1, 'Avant le dossier'); await valider(); await page.waitForTimeout(300); out.sansDossier = await page.evaluate(() => [TMBackup.attente().length, !!document.getElementById('tm-coulisses')]);
    await page.evaluate(() => document.getElementById('btn-backup').click()); await page.waitForFunction(() => /Backup/.test(document.getElementById('backup-nom').textContent)); out.reglage = await page.evaluate(() => document.getElementById('ligne-backup').innerText.split('\n').concat([...document.querySelectorAll('#ligne-backup button')].map(b => b.textContent)));
    await carte(79, 'Contrôle thermique'); const avant = await page.evaluate(async () => lastAutoSave + JSON.stringify(await TMCartes.lire(TMCartes.courante())));
    await valider(); await fini(page); const un = await contenu(page); out.premiere = Object.keys(un).map(forme).sort(); out.message = await page.evaluate(() => document.getElementById('ergo-toast').textContent); out.cadreRetire = await page.evaluate(() => !document.getElementById('tm-coulisses'));
    out.carteInchangee = await page.evaluate(async a => { const r = await TMCartes.lire(TMCartes.courante()); delete r.valide; const b = JSON.parse(a.slice(lastAutoSave.length)); return a.startsWith(lastAutoSave) && r.json === b.json && r.vignette === b.vignette; }, avant);
    // Dévalider ne copie rien ; revalider crée deux nouveaux fichiers, les premiers restent tels quels.
    await valider(); await page.waitForTimeout(1100); out.devalider = Object.keys(await contenu(page)).length; await valider(); await fini(page); const deux = await contenu(page); out.revalider = Object.keys(deux).length; out.premiersIntacts = Object.keys(un).every(k => un[k] === deux[k]);
    // Export RAW (la carte passe en « validée ») : une copie. Export d'une carte déjà validée : pas de copie.
    await carte(80, 'Exportée'); await page.evaluate(async () => { TMCartes.exporte('raw'); TMCartes.exporte('image'); await T.pause(400); }); await fini(page); out.parExport = Object.keys(await contenu(page)).filter(k => /B80/.test(k)).map(forme).sort();
    // Le RAW de backup se relit et contient la carte.
    out.rawRelu = await page.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Backup'); for await (const k of d.keys()) if (/RAW_B80/.test(k)) return TMComparaison.differences(JSON.parse(lastAutoSave), await TMComparaison.lireRaw(await (await d.getFileHandle(k)).getFile())); });
    // Autorisation retirée : rien n'est perdu, même après un rechargement ; un clic suffit.
    await page.evaluate(() => localStorage.setItem('essai_autorisation', 'prompt')); await carte(81, 'Autorisation'); await valider(); await page.waitForSelector('#backup-alerte'); out.autorisation = await bandeau();
    await page.evaluate(() => TMCartes.enregistrer(true)); await page.reload(); await page.waitForSelector('#backup-alerte'); out.apresRechargement = await bandeau(); await page.click('#backup-alerte [data-bk="reconnecter"]'); await fini(page); await page.waitForTimeout(100);
    out.rattrapee = Object.keys(await contenu(page)).filter(k => /B81/.test(k)).map(forme).sort(); out.bandeauParti = await bandeau();
    // Dossier supprimé : dit clairement, un autre dossier reprend la copie en attente.
    await page.evaluate(async () => { await (await navigator.storage.getDirectory()).removeEntry('Backup', { recursive: true }); window.__nomDossier = 'Backup2'; }); await valider(); await page.waitForTimeout(100); await valider(); await page.waitForSelector('#backup-alerte'); out.introuvable = await bandeau();
    await page.click('#backup-alerte [data-bk="choisir"]'); await fini(page); out.autreDossier = Object.keys(await contenu(page, 'Backup2')).map(forme).sort();
    return out;
  } }
];

module.exports.outils = { serie, DOSSIER, contenu, fini };
