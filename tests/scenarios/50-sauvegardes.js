// Sauvegardes : les projets enregistrés (image PNG qui contient les calques) doivent toujours se rouvrir à l'identique,
// y compris les ANCIENS fichiers. Les fichiers de tests/fichiers/projet-*.png ont été enregistrés avec la version du site
// d'avant le rangement du code (décembre 2026) : ils ne doivent JAMAIS être régénérés, ils jouent le rôle des cartes
// que Julien a sauvegardées sur son ordinateur.
//   Pour AJOUTER un nouveau fichier témoin : TESTS_CREER_PROJETS=1 node tests/lancer.js sauvegardes--creer
'use strict';
const fs = require('fs'), path = require('path');
const DOSSIER = path.join(__dirname, '..', 'fichiers');
const PHOTO = path.join(DOSSIER, 'photo-de-carte.jpg');
const editeur = require('./20-editeur.js');
const { OXY } = require('./85-zone-rapide.js').outils;

async function preparer(page) { await page.evaluate(([a, f]) => { (0, eval)('(' + a + ')')(); window._temoin = f; }, [editeur.AIDES, { OXY }]); }
// Clique « Sauvegarder » et récupère le fichier téléchargé.
async function sauvegarder(page, fichier) {
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.evaluate(() => clickSaveProject())]);
  await dl.saveAs(fichier);
  await page.waitForTimeout(300);
  return fichier;
}
// « Ouvrir projet » avec un fichier.
async function ouvrirProjet(page, fichier) {
  await page.evaluate(() => { resetProject(false); if (window.TMAssist && TMAssist.resetCard) TMAssist.resetCard(); projectLoad = true; });
  await page.setInputFiles('#fileselection', fichier);
  await page.waitForFunction(() => projectLoad === false && Object.keys(aLayers).length > 1, null, { timeout: 15000 });
  await page.waitForTimeout(400);
  await page.evaluate(() => { hideStart(); });
}
const etat = page => page.evaluate(() => T.etat());

// Les cartes témoins (créées une seule fois, voir plus haut).
const CONSTRUIRE = {
  'tous-les-elements': async page => {
    await page.evaluate(async () => {
      await T.demarrer('green_normal');
      let k = 0;
      for (let i = 0; i < blockList.length; i++) {
        const b = blockList[i]; if (b.hidden || b.putUnder === 'templates' || b.putUnder === 'requisites' || b.putUnder === 'VPs') continue;
        TMErgo.quiet = true; const l = addBlock(i); TMErgo.quiet = false;
        l.width = 46; l.height = 46; l.x = 20 + (k % 16) * 49; l.y = 250 + Math.floor(k / 16) * 49; k++;
        if (i % 7 === 0 && l.obg !== undefined) l.obg = true;
      }
      TMErgo.quiet = true; addBlock(T.idx('requisites/max_big')); addBlock(T.idx('VPs/blank')); addBlock(T.idx('VPs/2')); TMErgo.quiet = false;
      drawProject(); saveToHistory(); autoSaveImmediately();
    });
  },
  'carte-bleue-riche': async page => {
    await page.evaluate(async () => {
      await T.demarrer('blue_normal', { vp: true });
      const a = T.ancre('arrow');
      const m = T.gaucheDe(a, 'misc/megacredit'); TMErgo.changeN(m, 1); T.droiteDe(a, 'resources/microbe');
      const v = T.trouver('VPs/1'), vc = T.centre(v); const pv = T.deposer('resources/microbe', vc.x, vc.y); TMErgo.changeN(pv, 1);
      const q = T.clic('requisites/min_medium'), c = T.centre(q); const o = T.deposer('globalparameters/oxygen', c.x, c.y); TMErgo.changeN(o, 1); TMErgo.changeN(o, 1);
      T.deselectionner(); const b = T.deposerBoite('production', 250, 900); const e = T.dansBoite(b, 'resources/power', true); T.dansBoite(b, 'resources/plant'); T.dansBoite(b, 'resources/plant');
      T.deselectionner(); const cite = T.clic('tiles/city'); TMErgo.toggleAst(cite);
      T.deselectionner(); const r = T.clic('resources/animal'); TMErgo.toggleSm(r, 'neg'); TMErgo.toggleSm(r, 'obg'); aLayers[r].yob = true;
      T.deselectionner(); T.clic('tags/microbe'); T.clic('tags/science');
      T.habiller(9, 'Fourmilière géante', 'Petites mais costaudes');
    });
    await page.setInputFiles('#fileselection', PHOTO);   // illustration locale
    await page.waitForFunction(() => Object.values(aLayers).some(l => l.type === 'userFile'), null, { timeout: 8000 });
    await page.evaluate(() => { T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately(); });
  },
  // Lot des points 155 à 158 (14 décembre) : série et numéro (B07), titre, illustration plus grande que la carte
  // (recadrée dans le RAW à la partie visible + 10 %), format version 2.
  'serie-et-numero': async page => {
    await page.evaluate(async () => {
      await T.demarrer('green_normal', { vp: true });
      T.clic('resources/plant'); T.deselectionner(); T.clic('tags/plant');
      T.habiller(14, 'Vapeur de sous-croûte', 'Ça fume sous nos pieds');
      TMNum.changeSerie('B'); TMNum.changeNumero(7);
    });
    await page.setInputFiles('#fileselection', PHOTO);   // illustration locale
    await page.waitForFunction(() => Object.values(aLayers).some(l => l.type === 'userFile'), null, { timeout: 8000 });
    await page.evaluate(() => {
      const id = Object.keys(aLayers).filter(k => aLayers[k].type === 'userFile')[0], l = aLayers[id];
      l.x = -300; l.y = 150; l.width = 1400; l.height = 822;   // dépasse largement à gauche et à droite
      T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
    });
  },
  'prelude': async page => {
    await page.evaluate(async () => {
      await T.demarrer('prelude');
      T.clic('tags/earth'); const b = T.deposerBoite('production', 300, 560); T.dansBoite(b, 'resources/steel'); T.deselectionner();
      T.deposer('misc/megacredit', 520, 580); T.deposer('resources/card', 640, 580);
      T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
    });
  },
  // Audit complet (15 décembre) : format version 3 : Vénus au rapport 1,5, boîte de production où la carte et la
  // température gardent leur taille par rapport à une ressource, modèle verrouillé (cadenas), série C n° 3.
  'format-3-verrou-venus': async page => {
    await page.evaluate(async () => {
      await T.demarrer('green_normal');
      T.clic('globalparameters/venus'); T.deselectionner();
      const b = T.deposerBoite('production', 300, 760); T.dansBoite(b, 'resources/card'); T.dansBoite(b, 'globalparameters/temperature'); T.dansBoite(b, 'resources/plant');
      T.deselectionner(); TMErgo.basculerVerrouModele();
      T.habiller(12, 'Brume acide', 'Les nuages piquent les yeux');
      TMNum.changeSerie('C'); TMNum.changeNumero(3);
      T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
    });
  },
  // Points 185, 193 et 194 (15 décembre) : ajouts manuels de l'équilibrage (base._ajouts), évitement des bords de carte
  // sur la description (_evitBord), Vénus aux proportions de son image.
  'ajouts-manuels-bords-venus': async page => {
    await page.evaluate(async () => {
      await T.demarrer('green_normal', { vp: true });
      const v = T.clic('globalparameters/venus'); TMErgo.changeN(v, 1); T.deselectionner();
      T.clic('resources/plant'); T.deselectionner(); T.clic('tags/venus');
      T.habiller(9, 'Nuées dorées', 'Le ciel de Vénus brille enfin');
      const d = TMErgo.cardTexts && Object.keys(aLayers).filter(k => aLayers[k].role === 'description')[0];
      if (d) { aLayers[d]._evitBord = 24; TMErgo.autoDescription(d, true); }
      TMErgo.setAjouts([{ l: 'Pioche une carte de plus', v: 3 }, { l: 'Effet gênant', v: -1.5 }]);
      TMNum.changeSerie('D'); TMNum.changeNumero(1);
      T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
    });
  },
  // Points 281 à 299 (18 décembre) : format version 4 : hauteur de l'image réglée (base._imgH, deux poignées sur une
  // bleue), X → 2X avec limite « (5 MAX) » (_sm.max), prérequis libre glissé (_reqLibre), texte en partie en gras et en
  // italique (_fmt).
  'format-4-image-max-texte': async page => {
    await page.evaluate(async () => {
      await T.demarrer('blue_normal');
      const a = T.ancre('arrow');
      const h = T.gaucheDe(a, 'resources/heat'), m = T.droiteDe(a, 'misc/megacredit');
      TMErgo.setSm(h, 'x', 'X'); TMErgo.setSm(m, 'x', '2X'); TMErgo.setSm(h, 'max', 5);
      T.deselectionner();
      T.deposer('requisites/max_big', 420, 900); T.deselectionner();
      TMErgo.setImgH('b', 40); TMErgo.setImgH('t', -30);
      T.habiller(14, 'Four solaire', 'La chaleur se vend bien');
      const f = Object.keys(aLayers).filter(k => aLayers[k].type === 'text' && /Four solaire|FOUR SOLAIRE/i.test(aLayers[k].data))[0];
      const d = Object.keys(aLayers).filter(k => aLayers[k].type === 'text' && /^\(Action/.test(aLayers[k].data || ''))[0];
      if (d) aLayers[d]._fmt = { t: aLayers[d].data, r: [[1, 7, 'b'], [10, 18, 'i']] };
      void f;
      TMNum.changeSerie('E'); TMNum.changeNumero(2);
      T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
    });
  },
  // Points 300 à 313 (18 décembre) : format version 5 : illustration éclaircie et plus contrastée (_lum), titre très
  // long (réduit et centré au dessin), « MAX 5 » en exposant, deux productions « chacune », image réduite (verte).
  'format-5-lumiere-titre-max': async page => {
    await page.evaluate(async () => {
      await T.demarrer('green_normal', { vp: true });
      const b = T.deposerBoite('production', 250, 900); T.dansBoite(b, 'resources/plant'); T.dansBoite(b, 'resources/heat');
      T.deselectionner(); const s = T.clic('misc/megacredit'); TMErgo.setSm(s, 'max', 5);
      T.deselectionner(); T.clic('tags/science');
      T.habiller(12, 'Centrale de recherche orbitale avancée', 'La lumière de Mars change tout');
      TMErgo.setImgH('b', -60);
      TMNum.changeSerie('F'); TMNum.changeNumero(3);
    });
    await page.setInputFiles('#fileselection', PHOTO);   // illustration locale
    await page.waitForFunction(() => Object.values(aLayers).some(l => l.type === 'userFile'), null, { timeout: 8000 });
    await page.evaluate(() => {
      const id = Object.keys(aLayers).filter(k => aLayers[k].type === 'userFile')[0];
      aLayers[id]._lum = { l: 30, c: -20 };
      T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
    });
  },
  // Habillage 5 (19 décembre, points 64, 73 et 79) : titre descendu à la main (Y du calque), modèle verrouillé par
  // « Régler la hauteur de l'image », prix cible d'une carte préparée par l'analyse de la série (base._prixCible).
  'habillage-5-prix-cible-titre-y': async page => {
    await page.evaluate(async () => {
      await T.demarrer('blue_normal');
      T.clic('resources/power'); T.deselectionner(); T.clic('tags/power');
      T.habiller(14, 'Générateur atmosphérique', 'Le vent de Mars ne dort jamais');
      const t = Object.keys(aLayers).filter(k => TMErgo.isTitle(aLayers[k]))[0]; aLayers[t].y = 226;
      aLayers.dragdropdiv0._tplVerrou = true;
      aLayers.dragdropdiv0._prixCible = 14; aLayers.dragdropdiv0._autoCost = false;
      TMNum.changeSerie('H'); TMNum.changeNumero(5);
      T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
    });
  },
  // Habillage 14 (20 décembre, points 191 à 193) : tuile Radioactif réglée sur « 2 » (_sm.rn) avec la mini goutte
  // (_sm.mi = "ocean") et son Fond jaune, Défluxeur radiatif avec son malus « perdre une ressource au choix ».
  'habillage-14-tuiles-speciales': async page => {
    await page.evaluate(async () => {
      await T.demarrer('green_normal');
      const r = T.clic('tiles/sp_radioactive'); TMErgo.setSm(r, 'rn', 2); TMErgo.setSm(r, 'mi', 'ocean'); TMErgo.setFondJaune(r, true);
      T.deselectionner(); const d = T.clic('tiles/sp_radiative_deflux'); TMErgo.setFondJaune(d, true);
      T.habiller(8, 'Fuite contrôlée', 'Personne ne s’approche');
      TMNum.changeSerie('H'); TMNum.changeNumero(14);
      T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
    });
  },
  // Habillage 17 (21 décembre, points 205 à 207) : textes à 28 px et repère _t28 sur la base (pas de nouvelle conversion
  // à la réouverture).
  'habillage-17-textes-28': async page => {
    await page.evaluate(async () => {
      await T.demarrer('red_normal');
      T.clic('globalparameters/temperature'); T.deselectionner(); T.clic('tiles/ocean');
      T.habiller(14, 'Pluie tiède', 'Il pleut enfin sur Tharsis');
      TMNum.changeSerie('H'); TMNum.changeNumero(17);
      T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
    });
  },
  // Habillage 18 (21 décembre, points 216 à 224) : titre long ajusté au cadre (_ajustCadre), Titre et Ambiance déverrouillés,
  // astéroïdes empilés à la verticale (_sm.vert, _sm.vk), bandeau FAN MADE descendu sous la ligne d'ambiance (_imgH.b).
  'habillage-18-titre-vertical-fan-made': async page => {
    await page.evaluate(async () => {
      await T.demarrer('blue_normal');
      const a = T.clic('resources/asteroid'); TMErgo.changeN(a, 1); TMErgo.setSm(a, 'vert', true);
      T.habiller(9, 'Captage d’astéroïdes azotés de la grande ceinture', 'Chaque caillou compte');
      TMErgo.setImgH('b', 230);
      TMNum.changeSerie('H'); TMNum.changeNumero(18);
      T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
    });
  },
  // Flux de création de séries (22 décembre) : « Optimiser la place » (_place, _alignPlace, _evitPlace, _vertPlace) et
  // illustration centrée sur son sujet (_sujet, _sujetPos), luminosité posée.
  'flux-series-place-sujet': async page => {
    await page.evaluate(async () => {
      await T.demarrer('blue_normal', { vp: true });
      const a = T.ancre('arrow'); T.gaucheDe(a, 'resources/power'); T.droiteDe(a, 'resources/microbe'); T.deselectionner();
      T.clic('resources/plant'); T.deselectionner(); T.clic('resources/plant'); T.deselectionner(); T.clic('tags/microbe');
      T.habiller(13, 'Chant des mimes', 'Elles ont appris à chanter comme les autres');
      TMNum.changeSerie('S'); TMNum.changeNumero(1);
    });
    await page.evaluate(async () => {
      const c = document.createElement('canvas'); c.width = 384; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#35507f'; x.fillRect(0, 0, 384, 256); x.fillStyle = '#ffd257'; x.fillRect(38, 51, 154, 154);
      TMAssist.img.useImage({ id: 'temoin', url: c.toDataURL('image/png'), fr: 'Mime', prompt: 'p', style: 'charte' }); await T.pause(700);
      const l = TMErgo.artLayer(); l._sujet = [0.1, 0.2, 0.5, 0.8]; l._lum = { l: 16, c: 0 };
      TMErgo.optimiserPlace(true); TMErgo.cadrerSujet(l); T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
    });
  },
  // Points 226 à 259 (22 décembre) : image d'origine mise de côté (champ de tête « imageOrigine »), sujet à point de regard
  // (_sujet à 6 valeurs), carte optimisée à deux actions, nombre de lignes d'ambiance (_placeAmb), logo d'extension.
  'image-origine-sujet-deux-actions': async page => {
    await page.evaluate(async () => {
      const img = (f, r) => { const c = document.createElement('canvas'); c.width = 384; c.height = 256; const x = c.getContext('2d'); x.fillStyle = f; x.fillRect(0, 0, 384, 256); x.fillStyle = r; x.fillRect(60, 50, 120, 150); return c.toDataURL('image/png'); };
      const { OXY } = window._temoin, image = u => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = u; });
      TMImport.creer(OXY); await T.pause(200);
      TMNum.changeSerie('S'); TMNum.changeNumero(2); await TMCartes.enregistrer(true);
      TMImport.placeArt(await image(img('#35507f', '#ffd257')), TMErgo.templateName(), 'illustration de la carte d’origine', 'entiere'); await TMCartes.enregistrer(true); await T.pause(200);
      TMErgo.retirerIllustrations(); await T.pause(400);
      const l = aLayers[TMImport.placeArt(await image(img('#7f3535', '#57ffd2')), TMErgo.templateName(), 'illustration générée', 'entiere')];
      l._artIdea = 'Rouille'; l._artPrompt = 'p'; l._sujet = [0.15, 0.2, 0.5, 0.8, 0.3, 0.45];
      TMErgo.extPoser('16_colony'); TMErgo.optimiserPlace(true); TMErgo.cadrerSujet(l); T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
      if (!TMOrigine.tete()) throw new Error('image d’origine absente du témoin');
    });
  },
  // Points 260 à 274 (23 décembre) : retours à la ligne tapés à la main (_sautsMain) dans la description et l'ambiance d'une carte
  // optimisée, zone de texte libre avec son cadre (_frame), icône à fond rouge dans une boîte de production.
  'retours-tapes-cadre-libre': async page => {
    await page.evaluate(async () => {
      await T.demarrer('green_normal'); const b = T.deposerBoite('production', 413, 800), p = aLayers[b], e = T.deposer('resources/titanium', Math.round(p.x + p.width / 2), Math.round(p.y + p.height * 0.8)); aLayers[e].obg = true; T.deselectionner();
      TMErgo.optimiserPlace(true); const r = TMErgo.roles(), ecrire = (id, t) => { T.selectionner(id); const i = document.getElementById('inputdata'); i.value = t; updateValue(i); };
      ecrire(r.description, 'Diminuez une production de titane de 1.\nN’importe quel joueur.'); ecrire(r.flavor, 'Rien ne se perd\ntout se prend'); await T.pause(500); TMErgo.optimiserPlace(true);
      addTextBox(); const l = aLayers[selectedLayerId]; l.data = 'RETIRÉ DE CETTE CARTE'; TMErgo.setFrame(l, { x: 200, y: 420, w: 300, h: 90 });
      TMErgo.applyCost(9); TMErgo.applyTitle('Prise de titane'); TMNum.changeSerie('S'); TMNum.changeNumero(3); T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
      if (!aLayers[r.description]._sautsMain || !/\n/.test(aLayers[r.flavor].data)) throw new Error('retours tapés absents du témoin');
    });
  },
  // Points 275 et 279 (23 décembre) : titre à 50, « −2 » écrit dans la pièce M€ de l'effet (_sm.negIn) et « − » devant la pièce du corps.
  'moins-dans-la-piece-titre-50': async page => {
    await page.evaluate(async () => {
      await T.demarrer('blue_normal'); const a = T.ancre('arrow'); T.gaucheDe(a, 'tags/plant'); const m = T.droiteDe(a, 'misc/megacredit'); TMErgo.changeN(m, -1); TMErgo.changeN(m, -1);
      T.deselectionner(); const d = T.clic('misc/megacredit'); TMErgo.changeN(d, 2); TMErgo.toggleSm(d, 'neg'); T.deselectionner(); T.clic('tags/science');
      T.habiller(11, 'Contrat de biodiversité', 'Chaque espèce compte'); TMNum.changeSerie('S'); TMNum.changeNumero(4); T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
      if (!aLayers[m]._sm.negIn || aLayers[d]._sm.negIn || aLayers[TMErgo.roles().title].height !== 50) throw new Error('réglages absents du témoin');
    });
  },
  // Points 302 à 305 (24 décembre) : titre forcé (_tailleForcee), marges et taille de la boîte de production (_pm, _uf), texte autour du rond des PV.
  'titre-force-marges-production': async page => {
    await page.evaluate(async () => {
      await T.demarrer('green_normal', { vp: true }); const b = T.deposerBoite('production', 300, 800); T.dansBoite(b, 'resources/power'); const p = T.dansBoite(b, 'resources/plant'); TMErgo.toggleSm(p, 'obg');
      const l = aLayers[b]; TMErgo.prodRegler(l, 'h', 1); TMErgo.prodRegler(l, 'h', 1); TMErgo.prodRegler(l, 'c', -1); TMErgo.prodRegler(l, 'taille', -1);
      T.habiller(12, 'Importations commerciales du quartier', 'Tout arrive par le ciel'); const t = aLayers[TMErgo.roles().title]; t._ajustCadre = true; t.height = 55; t._tailleForcee = true;
      TMNum.changeSerie('S'); TMNum.changeNumero(5); T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
      if (!l._pm || l._pm.h === undefined || !l._uf) throw new Error('réglages absents du témoin');
    });
  },
  // Points 465 et 466 (25 décembre) : carte sortie du compte d'une statistique (base._horsCompte), icône Oxygène qui baisse.
  'hors-compte-serie': async page => {
    await page.evaluate(async () => {
      await T.demarrer('red_normal'); T.clic('tiles/ocean'); const o = T.clic('globalparameters/oxygen'); TMErgo.toggleSm(o, 'neg');
      T.habiller(9, 'Marée réglable', 'La mer attend son heure'); TMNum.changeSerie('S'); TMNum.changeNumero(6); T.deselectionner();
      aLayers.dragdropdiv0._horsCompte = ['g:ocean']; drawProject(); saveToHistory(); autoSaveImmediately();
      if (!aLayers[o]._sm.neg || !/_horsCompte/.test(lastAutoSave)) throw new Error('réglages absents du témoin');
    });
  },
  // Point 502 (26 décembre) : police du titre ajoutée par Julien, portée par le RAW (tête « polices ») : le navigateur qui l'ouvre ne la connaît pas.
  'police-du-titre': async page => {
    await page.evaluate(async b => {
      await T.demarrer('blue_normal'); T.clic('resources/heat'); T.habiller(7, 'Forge à ciel ouvert', 'Le métal chante'); TMNum.changeSerie('S'); TMNum.changeNumero(7); T.deselectionner();
      TMDialogue.confirmer = () => Promise.resolve(true); await TMPolices.recevoir(new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], 'Police_de_Julien.woff2'), aLayers[TMErgo.roles().title]);
      drawProject(); saveToHistory(); autoSaveImmediately(); if (!/^police-/.test(aLayers[TMErgo.roles().title].font)) throw new Error('police absente du témoin');
    }, fs.readFileSync(path.join(__dirname, '..', '..', 'fonts', 'RobotoCondensed-Bold.woff2')).toString('base64'));
  }
  // Point 527 et synthèse du journal : nom donné à une carte sans titre écrit, illustration cadrée par le site.
  ,'nom-de-carte-et-cadrage': async page => {
    await page.evaluate(async () => {
      await T.demarrer('green_normal'); hideStart(); T.clic('resources/steel'); T.deselectionner(); TMErgo.removeLayer(TMErgo.roles().title);
      const c = document.createElement('canvas'); c.width = 300; c.height = 200; const x = c.getContext('2d'); x.fillStyle = '#35507f'; x.fillRect(0, 0, 300, 200); x.fillStyle = '#ffd257'; x.fillRect(110, 60, 80, 80);
      TMErgo.useArtCanvas(c, 'illustration'); aLayers.dragdropdiv0._nomCarte = 'Port de fusées'; T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
    });
  }
  // Points 578 et 583 : trois badges répétés dans le prérequis, réduction du prérequis réglée à 0 pour cette carte (« _equil.adj.req »).
  ,'prerequis-trois-badges-reduction': async page => {
    await page.evaluate(async () => {
      await T.demarrer('green_normal', { vp: true }); hideStart(); T.clic('resources/plant'); T.deselectionner(); T.clic('tags/earth'); TMErgo.setTagMode('req'); for (let i = 0; i < 3; i++) T.clic('tags/earth');
      TMErgo.setTagMode('top'); T.deselectionner(); T.clic('VPs/1'); TMErgo.applyTitle('Accord des trois terres'); TMErgo.applyCost(12); aLayers.dragdropdiv0._equil = { adj: { req: 0 } }; T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
    });
  }
  // Points 598 à 619 : Vénus en chiffre (« _sm.aff »), texte d'ambiance placé au plus juste (« _amb »), réduction des cartes chères réglée (« _equil.adj.b20 »).
  ,'venus-en-chiffre-ambiance-reduction': async page => {
    await page.evaluate(async () => {
      await T.demarrer('green_normal', { vp: true }); hideStart(); const b = T.deposerBoite('production', 400, 850); T.deposer('misc/megacredit', Math.round(aLayers[b].x + 40), Math.round(aLayers[b].y + 40)); T.deselectionner();
      const v = T.deposer('globalparameters/venus', 400, 960); TMErgo.setSm(v, 'n', 3); TMErgo.setSm(v, 'aff', 'chiffre');
      TMErgo.applyTitle('Voiles de Vénus'); TMErgo.applyCost(23); aLayers.dragdropdiv0._equil = { adj: { b20: 6 } }; T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
    });
  },
  // Points 674 à 678 : logo glissé, Pastille Phase de recherche, Plaque Objectif, Cube blanc, carte « FREE » avec badge.
  'phase-de-recherche-et-free': async page => {
    await page.evaluate(async () => {
      await T.demarrer('blue_normal'); const f = T.ancre('arrow'), y = f.y + f.height / 2; TMErgo.removeLayer(T.trouver('misc/arrow'));
      const d = T.deposer('misc/colon', 413, y), a = aLayers[d];
      T.gaucheDe(a, 'misc/research_phase'); const c = T.droiteDe(a, 'resources/card'); TMErgo.setSubs(c, ['science']); TMErgo.setSm(c, 'free', true);
      T.deselectionner(); T.clic('misc/milestone_plate'); T.deselectionner(); T.clic('custom_assets/cube_blanc');
      const lg = document.createElement('canvas'); lg.width = lg.height = 120; lg.getContext('2d').fillStyle = '#d02020'; lg.getContext('2d').fillRect(20, 20, 80, 80); TMErgo.ajouterLogo(lg, 'logo.png', 650, 700);   // point 678
      TMErgo.applyTitle('Vol de brevets'); TMErgo.refreshTexts(); T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
    });
  },
  // Points 693 à 695 : zone volcanique (prérequis, fond autres), pièce M€ à 0, illustration saturée.
  'zone-volcanique-zero-saturation': async page => {
    await page.evaluate(async () => {
      await T.demarrer('green_normal'); const c = document.createElement('canvas'); c.width = 900; c.height = 600; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 900, 600);
      g.addColorStop(0, '#5f8f9f'); g.addColorStop(1, '#b08a70'); x.fillStyle = g; x.fillRect(0, 0, 900, 600); await TMErgo.useArtCanvas(c, 'essai'); await T.pause(400); TMErgo.artLayer()._lum = { l: 0, c: 0, s: 70 };
      T.deselectionner(); const q = T.clic('requisites/min_medium'), m = T.centre(q); TMErgo.toggleSm(T.deposer('tiles/volcanic_area', m.x, m.y), 'obg'); T.deselectionner();
      TMErgo.changeN(T.clic('misc/megacredit'), -1, true); T.deselectionner(); T.clic('resources/heat');
      TMErgo.applyTitle('Bains volcaniques'); TMErgo.refreshTexts(); T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
    });
  },
  // Points 709 et 711 (30 décembre) : numéro avec sa lettre (numLettre en tête), retour à la ligne dans un texte écrit par le site.
  'numero-avec-lettre-retour-garde': async page => {
    await page.evaluate(async () => {
      await T.demarrer('green_normal'); T.clic('resources/plant'); T.deselectionner(); T.clic('resources/steel'); T.deselectionner(); T.habiller(8, 'Parc', 'Un banc, un arbre');
      const d = TMErgo.roles().description; T.selectionner(d); const i = document.getElementById('inputdata'); i.value = i.value.replace(' et ', '\net '); updateValue(i);
      TMNum.changeSerie('S'); TMNum.changeNumero('X71'); T.deselectionner(); TMErgo.refreshTexts(); drawProject(); saveToHistory(); autoSaveImmediately();
      if (!/\n/.test(aLayers[d].data) || !aLayers[d]._sautsMain || TMNum.tete().numLettre !== 'X') throw new Error('lettre ou retour absents du témoin');
    });
  },
  // Points 715 et 716 (31 décembre) : Cube or carré, pastille « PV −? » barrée (« barre » du calque) et non barrée.
  'cube-or-carre-pv-inconnu-barre': async page => {
    await page.evaluate(async () => {
      await T.demarrer('green_normal'); T.deposer('resources/plant', 220, 780); const p = T.deposer('misc/vp_negatif_inconnu', 400, 790); T.deposer('misc/vp_negatif_inconnu', 560, 790); T.deposer('custom_assets/cube_or_carre', 700, 790); basculerBarre(p);
      TMErgo.applyTitle('Corruption'); TMErgo.refreshTexts(); T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately(); if (!aLayers[p].barre) throw new Error('pastille non barrée');
    });
  },
  // Points 787 à 800 (1er janvier 2027) : signes d'une boîte de production avec leur épaisseur (box._deco : w, t), lignes centrées (_al),
  // description en « Texte de règle » (_regle), illustration à scène large posée agrandie (_large), titre centré (_yAuto = 221).
  'signes-centre-texte-de-regle': async page => {
    await page.evaluate(async () => {
      await T.demarrer('green_normal'); const b = T.deposerBoite('production', 300, 800), l = aLayers[b];
      const i = T.deposer('resources/power', Math.round(l.x + l.width / 2), Math.round(l.y + l.height * 0.2)); TMErgo.toggleSm(i, 'neg'); T.deselectionner();
      const k = T.deposer('resources/heat', Math.round(l.x + l.width / 2), Math.round(l.y + l.height * 0.9)); TMErgo.changeN(k, 1); TMErgo.changeN(k, 1); TMErgo.toggleSm(k, 'pos');
      TMErgo.prodAligner(aLayers[b], 'c'); T.deselectionner();
      TMErgo.applyCost(12); TMErgo.applyTitle('Four à plasma'); TMErgo.placerTitre(); TMErgo.refreshTexts();
      const d = TMErgo.roles().description; TMErgo.texteRegle(d, true);
      const c = document.createElement('canvas'); c.width = 384; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#35507f'; x.fillRect(0, 0, 384, 256); x.fillStyle = '#ffd257'; x.fillRect(140, 80, 100, 100);
      const u = c.toDataURL('image/png'); TMAssist.img.noterLarge(u); TMAssist.img.useImage({ id: 'temoin-large', url: u, fr: 'Four', prompt: 'p', style: 'charte' }, { proposition: true }); await T.pause(700);
      TMNum.changeSerie('S'); TMNum.changeNumero(12); T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
      const a = TMErgo.artLayer(), t = aLayers[TMErgo.roles().title];
      if (aLayers[b]._al !== 'c' || !(aLayers[b]._deco || []).some(q => typeof q.t === 'number' && typeof q.w === 'number') || !aLayers[d]._regle || !a || a._large !== 1.43 || t._yAuto !== 221) throw new Error('réglages absents du témoin');
    });
  },
  // Points 801 à 812 (2 janvier 2027) : description à une taille choisie à la main (_tailleMain), texte d'effet en « Texte de règle » (_regle),
  // carte déjà rangée d'office (_office sur le fond), titre accentué d'une carte bleue (_yAuto = 217).
  'taille-main-regle-effet-office': async page => {
    await page.evaluate(async () => {
      await T.demarrer('blue_normal'); T.clic('resources/plant'); T.deselectionner(); TMErgo.applyCost(9); TMErgo.applyTitle('Pépinière'); TMErgo.placerTitre(); TMErgo.refreshTexts();
      const r = TMErgo.roles(), d = r.description, ef = Object.keys(aLayers).filter(i => aLayers[i].type === 'text' && /^effect/.test(aLayers[i].role || ''))[0];
      aLayers[ef].data = '(Action : Ajoutez 1 plante sur cette carte.)'; TMErgo.texteRegle(ef, true); TMErgo.poserTailleMain(d, 34); TMErgo.officeMarquer();
      TMNum.changeSerie('S'); TMNum.changeNumero(13); T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
      const t = aLayers[r.title];
      if (aLayers[d]._tailleMain !== 34 || aLayers[d].height !== 34 || !aLayers[ef]._regle || !aLayers.dragdropdiv0._office || t._yAuto !== 217) throw new Error('réglages absents du témoin : ' + JSON.stringify([aLayers[d]._tailleMain, aLayers[d].height, !!aLayers[ef]._regle, aLayers.dragdropdiv0._office, t._yAuto]));
    });
  },
  // Points 813 à 815 (2 janvier 2027) : bouton « Carte rectifiée » allumé (rectifiee en tête), icône d'extension V2, série « V2 » numéro 70
  // (fichier « V2-070 »), sur une carte bleue (mention plus petite et plus basse, sous la bande).
  'carte-rectifiee-icone-v2': async page => {
    await page.evaluate(async () => {
      await T.demarrer('blue_normal'); T.clic('resources/steel'); T.deselectionner(); TMErgo.applyCost(23); TMErgo.applyTitle('Catapulte'); TMErgo.extPoser('25_V2'); TMErgo.refreshTexts();
      TMNum.changeSerie('V2'); TMNum.changeNumero(70); TMNum.changeRectifiee(true); await T.attendreImages(); T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
      if (TMNum.tete().rectifiee !== true || TMNum.nomFichier('RAW') !== 'RAW_V2-070_Catapulte' || !T.trouver('icons_extensions/25_V2')) throw new Error('réglages absents du témoin : ' + JSON.stringify([TMNum.tete(), TMNum.nomFichier('RAW')]));
    });
  }
};
const NOMS = Object.keys(CONSTRUIRE);
const fichierDe = n => path.join(DOSSIER, 'projet-' + n + '.png');

const S = NOMS.map(n => ({ nom: 'ancien-projet-' + n, image: true, noeud: async page => {
  await preparer(page);
  await ouvrirProjet(page, fichierDe(n));
  const ouvert = await etat(page);
  // Aller-retour : on ré-enregistre ce projet avec le site actuel, on le rouvre, tout doit être pareil.
  const tmp = path.join(require('os').tmpdir(), 'tm-test-' + n + '-' + process.pid + '.png');
  await sauvegarder(page, tmp);
  await ouvrirProjet(page, tmp);
  const rouvert = await etat(page);
  fs.unlinkSync(tmp);
  const pareil = JSON.stringify(ouvert) === JSON.stringify(rouvert);
  // Point 156 : série et numéro gardés (ou lus dans le nom du fichier) ; un ancien RAW sans numéro n'en reçoit pas.
  const numero = await page.evaluate(() => ({ caseDuNumero: TMNum.caseTexte(), nomDeFichier: TMNum.nomFichier(), modeleVerrouille: TMErgo.modeleVerrouille(), prixCible: aLayers.dragdropdiv0 ? aLayers.dragdropdiv0._prixCible : undefined }));
  return { ouvert: ouvert, numero: numero, allerRetour: pareil ? 'identique' : rouvert };
} }));

S.push({ nom: 'reprise-automatique-apres-fermeture', image: true, noeud: async page => {
  await preparer(page);
  await CONSTRUIRE['prelude'](page);
  await page.evaluate(async () => { await T.demarrer('green_normal', { vp: true }); T.clic('resources/plant'); T.deselectionner(); T.clic('tags/plant'); TMErgo.applyTitle('Reprise'); T.deselectionner(); drawProject(); saveToHistory(); });
  await page.waitForTimeout(1200);
  const avant = await page.evaluate(() => ({ calques: T.calques(), sauvegardeAuto: (localStorage.getItem('autosave') || '').length > 100 }));
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  await page.addScriptTag({ path: path.join(__dirname, '..', 'outils', 'aide-page.js') });
  await page.waitForTimeout(600);
  const apres = await page.evaluate(async () => { await T.attendreImages(); return { accueilVisible: document.getElementById('start-screen').style.display !== 'none', boutonRevenirALaCarte: getComputedStyle(document.getElementById('start-back')).display !== 'none', calques: T.calques() }; });
  // Point 186 (habillage 13) : F5 dans l'éditeur garde l'éditeur (ci-dessus) ; F5 sur l'accueil garde l'accueil.
  await page.evaluate(() => showStart());
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  await page.addScriptTag({ path: path.join(__dirname, '..', 'outils', 'aide-page.js') });
  await page.waitForTimeout(600);
  const f5SurAccueil = await page.evaluate(() => document.getElementById('start-screen').style.display !== 'none');
  return { avant, apres, f5SurAccueil };
} });

// Habillage 13, points 179, 180 et 184.
async function poserImage(page, geo) {
  return page.evaluate(async g => {
    const c = document.createElement('canvas'); c.width = 400; c.height = 300; const x = c.getContext('2d'); x.fillStyle = '#ff0000'; x.fillRect(0, 0, 400, 300);
    const im = new Image(); im.src = c.toDataURL('image/png'); await im.decode();
    userImageList.push(im);
    addLayer('Illustration', { type: 'embedded', iNum: userImageList.length - 1, x: g.x, y: g.y, width: g.w, height: g.h, sx: 0, sy: 0, swidth: 400, sheight: 300, params: 'allimages' });
    T.deselectionner(); drawProject(); saveToHistory();
    return T.ids().slice(-1)[0];
  }, geo);
}
S.push({ nom: 'habillage13-export-image-qui-depasse-cadre-blanc', noeud: async page => {
  await preparer(page);
  await page.evaluate(async () => { await T.demarrer('green_normal'); });
  // Illustration agrandie qui dépasse de 200 px à gauche et à droite de la carte.
  await poserImage(page, { x: -200, y: 300, w: 1226, h: 300 });
  return page.evaluate(async () => {
    const bl = TMExport.imageBlob(), cd = TMExport.cadre(), im = await createImageBitmap(bl), c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, im.width, im.height).data;
    const rouge = (i, y) => { const k = (y * im.width + i) * 4; return d[k] > 200 && d[k + 1] < 60 && d[k + 2] < 60; };
    const g = Math.floor(cd.ox) - 1, dr = Math.ceil(cd.ox + 826 * cd.k) + 1, y0 = Math.round(cd.oy + 450 * cd.k);
    let horsCarte = 0, dansCarte = 0;
    for (let y = y0 - 100; y < y0 + 100; y++) { for (let i = 0; i < g; i++) if (rouge(i, y)) horsCarte++; for (let i = dr; i < im.width; i++) if (rouge(i, y)) horsCarte++; for (let i = g + 40; i < dr - 40; i++) if (rouge(i, y)) dansCarte++; }
    return { taille: [im.width, im.height], rougeHorsCarte: horsCarte, rougeDansLaCarte: dansCarte > 1000 };
  });
} });
S.push({ nom: 'habillage13-avant-apres-image-au-gabarit', noeud: async page => {
  await preparer(page);
  return page.evaluate(async () => {
    await T.demarrer('green_normal', { vp: true }); T.clic('resources/plant'); TMErgo.applyTitle('Gabarit'); T.deselectionner(); drawProject();
    const im = await createImageBitmap(TMExport.imageBlob()), src = document.createElement('canvas'); src.width = im.width; src.height = im.height; src.getContext('2d').drawImage(im, 0, 0);
    const r = TMImport.refGabarit(src, { w: 826, h: 1126 }, 'green_normal');
    const c = document.createElement('canvas'); c.width = 826; c.height = 1126; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 826, 1126);
    x.drawImage(src, 0, 0, src.width, src.height, r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
    const a = x.getImageData(0, 0, 826, 1126).data;
    window.TM_CLEAN = true; drawProject(); const e = cmcanvas.getContext('2d').getImageData(0, 0, 826, 1126).data; window.TM_CLEAN = false; drawProject();
    let tres = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - e[i]) + Math.abs(a[i + 1] - e[i + 1]) + Math.abs(a[i + 2] - e[i + 2]) > 90) tres++;
    const photo = document.createElement('canvas'); photo.width = 800; photo.height = 1000;
    return { cadreSurCadre: tres < 0.01 * a.length / 4 ? 'moins de 1 % de pixels différents' : tres, horsGabarit: TMImport.refGabarit(photo, { w: 826, h: 1126 }, 'green_normal') };
  });
} });
S.push({ nom: 'habillage13-cadenas-image-garde-au-changement-de-carte', noeud: async page => {
  await preparer(page);
  await page.evaluate(async () => { await T.demarrer('green_normal'); TMErgo.applyTitle('Carte A'); T.deselectionner(); drawProject(); saveToHistory(); });
  const id = await poserImage(page, { x: 100, y: 300, w: 600, h: 300 });
  await page.click('#' + id + ' .layer-lock');
  const a = await page.evaluate(async () => { await TMCartes.enregistrer(true); return TMCartes.courante(); });
  await page.evaluate(async () => { await T.demarrer('red_normal'); TMErgo.applyTitle('Carte B'); T.deselectionner(); drawProject(); saveToHistory(); });
  await page.waitForTimeout(1500);
  await page.evaluate(async idA => { await TMCartes.ouvrirCarte(idA); }, a);
  await page.waitForTimeout(800);
  return page.evaluate(() => {
    const ids = T.ids(), img = ids.map(i => aLayers[i]).filter(l => l.type === 'embedded' || l.type === 'userFile');
    return { titre: TMErgo.cardTexts().title, images: img.length, verrouillee: img.map(l => !!l.locked), cadenas: ids.filter(i => aLayers[i].type === 'embedded').map(i => document.querySelector('#' + i + ' .layer-lock').innerText) };
  });
} });

// Audit A1 + D4 (15 décembre) : « 🗂️ Mes cartes » : après F5, la carte revient AVEC son illustration ; la carte
// est rangée dans l'historique (titre, pastilles) ; « Dupliquer pour la suivante » donne le numéro suivant sans illustration.
S.push({ nom: 'mes-cartes-illustration-apres-f5', noeud: async page => {
  await preparer(page);
  await page.evaluate(async () => { await T.demarrer('green_normal'); T.clic('resources/plant'); TMErgo.applyTitle('Forêt de brume'); TMNum.changeSerie('D'); TMNum.changeNumero(4); T.deselectionner(); });
  await page.setInputFiles('#fileselection', PHOTO);
  await page.waitForFunction(() => Object.values(aLayers).some(l => l.type === 'userFile' || l.type === 'embedded'), null, { timeout: 8000 });
  await page.evaluate(() => { T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately(); TMCartes.enregistrer(true); });
  await page.waitForTimeout(1500);
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  await page.addScriptTag({ path: path.join(__dirname, '..', 'outils', 'aide-page.js') });
  await page.waitForTimeout(2500);
  const apres = await page.evaluate(async () => {
    const cartes = await TMCartes.liste();
    return { imagesSurLaCarte: Object.values(aLayers).filter(l => l.type === 'embedded' || l.type === 'userFile').length,
      cartesGardees: cartes.length, titre: cartes[0] && cartes[0].titre, code: cartes[0] && (cartes[0].serie + cartes[0].num),
      pastilles: cartes[0] && cartes[0].p };
  });
  await page.evaluate(async () => { hideStart(); TMCartes.dupliquer(); });
  await page.waitForTimeout(800);
  const double = await page.evaluate(() => ({ caseDuNumero: TMNum.caseTexte(), nomImage: TMNum.nomFichier('CARTE'), nomRaw: TMNum.nomFichier('RAW'), images: Object.values(aLayers).filter(l => l.type === 'embedded' || l.type === 'userFile').length }));
  return { apres, double };
} });

// Sauvegarde automatique laissée par une version du site d'avant le catalogue : les éléments y sont notés par leur
// ancien numéro (iNum) et non par leur clé. Elle doit se rouvrir à l'identique.
S.push({ nom: 'reprise-automatique-ancien-format', image: true, noeud: async page => {
  await preparer(page);
  await page.evaluate(async () => {
    await T.demarrer('blue_normal', { vp: true });
    T.clic('tiles/ocean'); T.deselectionner(); T.clic('resources/card'); T.deselectionner(); T.clic('tags/space'); T.deselectionner(); T.clic('misc/megacredit');
    T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately();
  });
  const avant = await page.evaluate(() => {
    const neuf = JSON.parse(localStorage.getItem('autosave'));
    const ancien = neuf.map(l => { if (l.type !== 'block') return l; const o = Object.assign({}, l); o.iNum = ANCIENS_NUMEROS.indexOf(o.cle); delete o.cle; return o; });
    localStorage.setItem('autosave', JSON.stringify(ancien)); sessionStorage.clear();   // onglet neuf, comme avec un site d'avant le point 688
    return { calques: T.calques(), formatActuel: neuf.filter(l => l.type === 'block').map(l => [l.cle, l.iNum === undefined ? 'sans numéro' : l.iNum]), ancienFormat: ancien.filter(l => l.type === 'block').map(l => l.iNum) };
  });
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  await page.addScriptTag({ path: path.join(__dirname, '..', 'outils', 'aide-page.js') });
  await page.waitForTimeout(600);
  const apres = await page.evaluate(async () => { await T.attendreImages(); return T.calques(); });
  const sansNom = c => JSON.stringify(c.map(x => x.calque));
  return { avant, apresRechargement: sansNom(avant.calques) === sansNom(apres) ? 'identique' : apres };
} });

S.push({ nom: 'ancien-format-sliceofbread', image: true, tolerance: { ecart: 48, pixels: 1500 }, page: async () => {
  // Fichier du site d'origine (SliceOfBread) : pas de marqueur, anciens numéros d'éléments à convertir.
  const anciens = [];
  for (let n = 30; n <= 99; n++) anciens.push(n);
  const calques = [{ type: 'base', color: '#ffffff', height: 1126, width: 826, params: 'color' }, { type: 'block', iNum: 0, x: 0, y: 0, width: 826, height: 1126, params: 'allimages allpreset' }];
  anciens.forEach(function (n, k) { calques.push({ type: 'block', name: 'ancien ' + n, iNum: n, x: 20 + (k % 12) * 65, y: 250 + Math.floor(k / 12) * 65, width: 60, height: 60, params: 'allimages' }); });
  calques.push({ type: 'text', data: 'ANCIENNE CARTE', x: 413, y: 214, width: 600, height: 46, color: '#000000', font: 'Prototype', style: 'normal', weight: 'normal', lineSpace: 4, justify: 'center', params: 'allimages color alltext allpreset' });
  resetProject(false); loadFrom(calques, false); hideStart();
  await T.pause(200);
  return { conversion: T.calques().filter(function (c) { return c.calque.type === 'block'; }).map(function (c) { return [c.nom, c.calque.element]; }), etat: await T.etat() };
} });

// Point 156b : un élément inconnu (retiré du site, ou venu d'une version plus récente) est ignoré avec un message en
// français, jamais bloquant ; les autres calques s'ouvrent normalement.
S.push({ nom: 'element-inconnu-ignore-avec-message', image: true, page: async () => {
  const calques = [{ _jz: 1, v: 99, serie: 'B', num: 12 }, { type: 'base', color: '#ffffff', height: 1126, width: 826, params: 'color' },
    { type: 'block', cle: 'templates/green_normal', x: 0, y: 0, width: 826, height: 1126, params: 'allimages allpreset' },
    { type: 'block', cle: 'tags/element-qui-n-existe-plus', x: 300, y: 700, width: 60, height: 60, params: 'allimages' },
    { type: 'block', cle: 'resources/plant', x: 380, y: 700, width: 60, height: 60, params: 'allimages' },
    { type: 'hologramme', x: 10, y: 10 }];
  resetProject(false); window.TM_DERNIER_MESSAGE = ''; loadFrom(calques, false); hideStart();
  await T.pause(200);
  return { message: window.TM_DERNIER_MESSAGE, calques: T.calques().map(c => c.calque.type + ' ' + (c.calque.element || '')), numero: TMNum.caseTexte() };
} });

// Point 156 : série, numéro, case de la carte, nom des fichiers, numéro suivant seulement après un enregistrement.
S.push({ nom: 'serie-numero-et-nom-de-fichier', image: true, noeud: async page => {
  await preparer(page);
  const o = {};
  const nomTelecharge = async fn => { const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.evaluate(fn)]); const n = dl.suggestedFilename(); await dl.path(); return n; };
  o.sansSerie = await page.evaluate(async () => { await T.demarrer('green_normal'); return [TMNum.caseTexte(), TMNum.nomFichier()]; });
  o.serieB = await page.evaluate(async () => { TMNum.changeSerie('B'); TMErgo.applyTitle('Vapeur de sous-croûte'); return [TMNum.caseTexte(), TMNum.nomFichier()]; });
  o.nouvelleCarteSansEnregistrer = await page.evaluate(async () => { await T.demarrer('blue_normal'); return TMNum.caseTexte(); });
  o.exportRaw = await nomTelecharge(() => clickSaveProject());
  o.apresEnregistrement = await page.evaluate(async () => { const avant = TMNum.caseTexte(); await T.demarrer('red_normal'); return [avant, TMNum.caseTexte(), TMNum.nomFichier()]; });
  o.exportImage = await nomTelecharge(() => saveProjectCont(false));
  o.reEnregistrerNeSautePas = await page.evaluate(async () => { saveProjectCont(false); await T.demarrer('green_normal'); return TMNum.caseTexte(); });
  o.serieMot = await page.evaluate(async () => { TMNum.changeSerie('Souscroute'); TMErgo.applyTitle('Fourmilière géante'); return [TMNum.caseTexte(), TMNum.nomFichier()]; });
  o.retourSerieB = await page.evaluate(async () => { TMNum.changeSerie('B'); return TMNum.caseTexte(); });
  o.numeroALaMain = await page.evaluate(async () => { TMNum.changeNumero('7'); return [TMNum.caseTexte(), TMNum.nomFichier()]; });
  o.nomsLus = await page.evaluate(() => ['CardB07_VapeurDeSousCroute.png', 'CardSouscroute001_Titre.png', 'Card012_X.png', 'Vapeur.png'].map(n => [n, TMNum.depuisNom(n)]));
  o.camel = await page.evaluate(() => ['Vapeur de sous-croûte', 'FOURMILIÈRE GÉANTE', 'L’œuf : « 2 » !', ''].map(TMNum.camel));
  o.casesParModele = await page.evaluate(() => ['green_normal', 'blue_big_top', 'red_xl_art', 'prelude', 'corporation'].map(t => [t, TMNum.caseRect(t)]));
  o.compteurs = await page.evaluate(() => TMNum.etat().compteurs);
  await page.evaluate(async () => { await T.demarrer('green_normal', { vp: true }); TMNum.changeSerie('B'); TMNum.changeNumero('7'); T.clic('resources/plant'); TMErgo.applyTitle('Vapeur'); T.deselectionner(); drawProject(); });
  return o;
} });

// Points 42 à 47 (habillage 4) : cartes d'une série importées en une fois (ici deux RAW : lecture gratuite), numéros repris
// du nom de fichier, ordre des fichiers, cartes rangées tout de suite dans Mes cartes, bande des cartes en haut.
S.push({ nom: 'serie-import-de-cartes-raw-et-bande', noeud: async page => {
  await preparer(page);
  const b64 = n => fs.readFileSync(path.join(DOSSIER, n)).toString('base64');
  const fichiers = [['B12 - Bleue.png', b64('projet-carte-bleue-riche.png')], ['B2 - Prelude.png', b64('projet-prelude.png')]];
  const o = {};
  o.numeros = await page.evaluate(() => ['B1.png', 'carte B07 - Titre.png', 'CardB12_X.png', 'Titre sans numéro.png', 'b3.png'].map(n => [n, TMSeries.numeroDe(n, 'B')]));
  o.ordre = await page.evaluate(() => TMSeries.trier(['B10.png', 'B2.png', 'B1.png'].map(n => ({ name: n }))).map(f => f.name));
  await page.evaluate(async l => {
    const fs = l.map(([n, d]) => { const bin = atob(d), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new File([u], n, { type: 'image/png' }); });
    const s = await TMCartes.ajouterSerie({ code: 'B', nom: 'Série de test' });
    await TMSeries.importerFichiers(fs, { serie: s });
  }, fichiers);
  await page.waitForFunction(() => TMSeries.lot() && TMSeries.lot().fini, null, { timeout: 20000 });
  await page.waitForTimeout(1200);
  // Habillage 6, point 96 : les cartes lues s'ouvrent toutes seules ; on attend la fin de cette ouverture.
  await page.evaluate(async () => { for (let i = 0; i < 150; i++) { if (!TMSeries.ouvertureEnCours() && !(await TMCartes.liste()).some(r => r.attente)) return; await new Promise(ok => setTimeout(ok, 100)); } });
  await page.waitForTimeout(300);
  o.lot = await page.evaluate(() => TMSeries.lot().items.map(it => ({ nom: it.nom, num: it.num, genre: it.genre, etat: it.etat })));
  o.avancement = await page.evaluate(() => { const e = document.getElementById('lot-avance'); return e ? (e.classList.contains('cache') ? 'fermé tout seul (point 171)' : e.innerText) : null; });
  o.mesCartes = await page.evaluate(() => TMCartes.liste().then(l => l.map(r => ({ serie: r.serie, num: r.num, attente: !!r.attente })).sort((a, b) => a.num - b.num)));
  o.bande = await page.evaluate(() => { const e = document.getElementById('lot-bande'); return e ? e.innerText : null; });
  o.vignettes = await page.evaluate(() => document.querySelectorAll('#lot-bande .lb-v').length);
  o.bandeau = await page.evaluate(() => { const e = document.getElementById('serie-bandeau'); return e ? e.innerText : null; });
  return o;
} });

// Point 155 : « Export image » = la même carte en 600 DPI, résolution écrite dans le PNG.
// Point 157 (habillage 10) : au gabarit Make Playing Cards (1632 × 2220 px, ligne de coupe à 72 px des bords).
S.push({ nom: 'export-image-600-dpi', noeud: async page => {
  await preparer(page);
  return page.evaluate(async () => {
    // Habillage 10 : point le plus extérieur d'une image exportée (pixels non blancs), en px depuis la ligne de coupe.
    const bords = async bl => {
      const im = await createImageBitmap(bl), c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, im.width, im.height).data;
      let g = im.width, h = im.height, dr = 0, ba = 0;
      for (let y = 0; y < im.height; y++) for (let i = 0; i < im.width; i++) { const k = (y * im.width + i) * 4; if (d[k] + d[k + 1] + d[k + 2] < 690) { if (i < g) g = i; if (i > dr) dr = i; if (y < h) h = y; if (y > ba) ba = y; } }
      return { gauche: g - 72, haut: h - 72, droite: im.width - 73 - dr, bas: im.height - 73 - ba };
    };
    // Carte verte avec 3 icônes d'extension : le badge du coût reste le point le plus à gauche, sur la ligne rose (76 px).
    await T.demarrer('green_normal'); T.clic('icons_extensions/16_colony'); T.clic('icons_extensions/5_Venus'); T.clic('icons_extensions/20_turmoil'); T.deselectionner(); drawProject();
    const verteIcones = await bords(TMExport.imageBlob());
    const badgeSeul = await (async () => { await T.demarrer('red_normal'); return bords(TMExport.imageBlob()); })();
    const preludeEpique = await (async () => { await T.demarrer('prelude'); T.clic('icons_extensions/21_epic'); T.deselectionner(); drawProject(); return bords(TMExport.imageBlob()); })();
    await T.demarrer('green_normal', { vp: true }); T.clic('resources/plant'); TMErgo.applyTitle('Haute résolution'); T.deselectionner(); drawProject();
    const ecran = [cmcanvas.width, cmcanvas.height];
    const b = await TMExport.imageBlob().arrayBuffer(), o = new Uint8Array(b), dv = new DataView(b);
    const larg = dv.getUint32(16), haut = dv.getUint32(20), bloc = String.fromCharCode(o[37], o[38], o[39], o[40]);
    const ppm = dv.getUint32(41), dpi = Math.round(ppm * 0.0254);
    // L'image HD ramenée à la taille de l'écran (en retirant le placement du gabarit) ressemble à l'image de l'écran.
    const cd = TMExport.cadre(), im = await createImageBitmap(new Blob([b])), c = document.createElement('canvas'); c.width = ecran[0]; c.height = ecran[1];
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, ecran[0], ecran[1]); x.drawImage(im, -cd.ox / cd.k, -cd.oy / cd.k, larg / cd.k, haut / cd.k);
    // Habillage 10 : cadre vert à ~3,9 mm (93 px) de la coupe, badge du coût sur la ligne rose ; zone de coupe 1488 × 2076 px.
    const coupe = { cadreGauche: Math.round(cd.ox + 68.9 * cd.k - 72), cadreHaut: Math.round(cd.oy + 75.3 * cd.k - 72), cadreDroite: Math.round(72 + 1488 - cd.ox - 761.5 * cd.k), cadreBas: Math.round(72 + 2076 - cd.oy - 1057.5 * cd.k) };
    const a = x.getImageData(0, 0, ecran[0], ecran[1]).data;
    window.TM_CLEAN = true; drawProject(); const e = cmcanvas.getContext('2d').getImageData(0, 0, ecran[0], ecran[1]).data; window.TM_CLEAN = false; drawProject();
    let tres = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - e[i]) + Math.abs(a[i + 1] - e[i + 1]) + Math.abs(a[i + 2] - e[i + 2]) > 90) tres++;
    const hz = await (async () => { await T.demarrer('prelude'); const b2 = await TMExport.imageBlob().arrayBuffer(), d2 = new DataView(b2); return [d2.getUint32(16), d2.getUint32(20)]; })();
    return { ecran, image: [larg, haut], coupe, blocApresEntete: bloc, dpi, pixelsTresDifferents: tres < 0.01 * a.length / 4 ? 'moins de 1 %' : tres, preludeHorizontale: hz, plusExterieur: { verteIcones, badgeSeul, preludeEpique }, canevasRemisATailleEcran: [cmcanvas.width, cmcanvas.height] };
  });
} });

// Point 155b : RAW allégé. L'image plus grande que la carte n'y garde que la partie visible + 10 % ; le rendu ne change pas.
S.push({ nom: 'raw-allege-image-recadree', noeud: async page => {
  await preparer(page);
  await page.evaluate(async () => { await T.demarrer('green_normal'); });
  await page.setInputFiles('#fileselection', PHOTO);
  await page.waitForFunction(() => Object.values(aLayers).some(l => l.type === 'userFile'), null, { timeout: 8000 });
  const avant = await page.evaluate(() => {
    const id = Object.keys(aLayers).filter(k => aLayers[k].type === 'userFile')[0], l = aLayers[id];
    l.x = -500; l.y = -200; l.width = 2000; l.height = 1500; T.deselectionner(); window.TM_CLEAN = true; drawProject();
    const px = Array.from(cmcanvas.getContext('2d').getImageData(0, 0, 826, 1126).data.filter((v, i) => i % 97 === 0)); window.TM_CLEAN = false; drawProject();
    const img = userImageList[l.iNum];
    return { px, image: [img.naturalWidth || img.width, img.naturalHeight || img.height] };
  });
  const tmp = path.join(require('os').tmpdir(), 'tm-test-allege-' + process.pid + '.png');
  await sauvegarder(page, tmp);
  const poids = fs.statSync(tmp).size;
  await ouvrirProjet(page, tmp);
  fs.unlinkSync(tmp);
  const apres = await page.evaluate(() => {
    const id = Object.keys(aLayers).filter(k => aLayers[k].type === 'embedded')[0], l = aLayers[id], img = userImageList[l.iNum];
    window.TM_CLEAN = true; drawProject();
    const px = Array.from(cmcanvas.getContext('2d').getImageData(0, 0, 826, 1126).data.filter((v, i) => i % 97 === 0)); window.TM_CLEAN = false; drawProject();
    return { px, image: [img.width, img.height], calque: { x: l.x, y: l.y, width: l.width, height: l.height, sx: l.sx, sy: l.sy, swidth: l.swidth, sheight: l.sheight } };
  });
  let ecart = 0; for (let i = 0; i < avant.px.length; i++) ecart = Math.max(ecart, Math.abs(avant.px[i] - apres.px[i]));
  return { imageAvant: avant.image, imageDansLeRaw: apres.image, calqueRouvert: apres.calque, rawPlusPetitQue2Mo: poids < 2e6, ecartMaxDuRendu: ecart <= 8 ? 'identique (≤ 8)' : ecart };
} });

if (process.env.TESTS_CREER_PROJETS) {
  S.push({ nom: 'creer', noeud: async page => {
    await preparer(page);
    const faits = [];
    for (const n of NOMS) {
      if (fs.existsSync(fichierDe(n))) { faits.push(n + ' : existe déjà, non touché'); continue; }
      await CONSTRUIRE[n](page); await page.waitForTimeout(300);
      await sauvegarder(page, fichierDe(n)); faits.push(n + ' : créé');
    }
    return faits;
  } });
}
// Point 257 : l'image d'origine voyage dans le RAW et se remet d'un clic ; un RAW sans ce champ n'en a pas.
S.push({ nom: 'image-origine-dans-le-raw', noeud: async page => {
  await preparer(page); const out = {};
  const lire = () => page.evaluate(async () => { await TMCartes.enregistrer(true); await TMOrigine.charger(); const o = TMOrigine.tete(), l = TMErgo.artLayer(); return { gardee: !!o, posee: TMOrigine.posee(), sujet: l && l._sujet }; });
  await ouvrirProjet(page, fichierDe('image-origine-sujet-deux-actions')); out.ouvert = await lire();
  out.remise = await page.evaluate(() => TMOrigine.remettre()); out.apres = await lire();
  await ouvrirProjet(page, fichierDe('flux-series-place-sujet')); out.ancienRaw = await lire(); return out;
} });
// Points 169 à 177 (15 décembre) : « 📊 Analyser une série » lit plusieurs RAW (anciens témoins compris) sans toucher à la
// carte en cours ; statistiques comparées aux cartes officielles, tri, filtre, solutions, carte rechargée = remplacée.
// RAW et images dans « Analyser une série » : glissés dans la fenêtre (552 : le bouton ne prend plus que des fichiers Excel).
async function glisser(page, fichiers) {
  await page.evaluate(() => { let i = document.getElementById('essai-fichiers'); if (!i) { i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.id = 'essai-fichiers'; i.hidden = true; document.body.appendChild(i); } });
  await page.setInputFiles('#essai-fichiers', fichiers);
  await page.evaluate(() => { const d = new DataTransfer(); [...document.getElementById('essai-fichiers').files].forEach(f => d.items.add(f)); document.querySelector('#serie-overlay .modal').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: d })); });
}
S.push({ nom: 'analyse-de-serie', noeud: async page => {
  await preparer(page);
  await page.evaluate(async () => { await T.demarrer('green_normal'); T.clic('resources/plant'); });
  const avant = await etat(page);
  await page.evaluate(() => { showStart(); document.querySelector('.serie-open').click(); });
  await page.waitForSelector('#serie-overlay:not(.hidden) #sr-files', { state: 'attached' });
  const out = { accueil: await page.evaluate(() => document.querySelector('.serie-open').textContent), vide: await page.evaluate(() => document.getElementById('sr-body').innerText) };
  await glisser(page, NOMS.map(fichierDe));
  await page.waitForFunction(n => TMSerie.etat().cartes.length === n, NOMS.length, { timeout: 15000 });
  await page.waitForTimeout(300);
  const lire = () => page.evaluate(() => document.getElementById('sr-body').innerText.replace(/\n{2,}/g, '\n').split('\n').map(x => x.trim()).filter(Boolean));
  out.cartes = await page.evaluate(() => TMSerie.etat().cartes.map(c => { const o = {}; ['fichier', 'titre', 'serie', 'num', 'kind', 'tags', 'cout', 'req', 'pvK', 'f', 'famille', 'crans', 'horsBareme', 'valeur', 'prix', 'ecart', 'erreur'].forEach(k => { o[k] = c[k]; }); return o; }));
  // Points 99 et 100 (habillage 6) : moins de 20 cartes = analyse refusée ; version simple (jauges) par défaut.
  out.refusPetiteSerie = (await lire()).filter(x => /au moins/.test(x));
  await page.evaluate(() => { window.TM_TEST_MIN_SERIE = 1; TMSerie.choisirReference('bp'); });
  await page.waitForTimeout(100);
  out.versionSimple = await lire();
  out.planTroisCartes = await page.evaluate(() => TMSerie.planifier(TMSerie.etat().cartes, 3));
  await page.evaluate(() => { TMSerie.setExpert(true); TMSerie.choisirReference('bp'); });
  await page.waitForTimeout(100);
  out.basePrelude = await lire();
  out.carteEnCoursIntacte = JSON.stringify(await etat(page)) === JSON.stringify(avant);
  if (process.env.PHOTO) await page.screenshot({ path: process.env.PHOTO + 'fichiers.png' });
  await page.selectOption('#sr-ref', 'tous'); await page.waitForTimeout(100);
  out.toutEnsemble = await lire();
  await page.click('[data-sr-f="b:microbe"]'); await page.waitForTimeout(100);
  await page.click('[data-sr-tri="cout"]'); await page.waitForTimeout(100);
  out.filtreMicrobeTriCout = await page.evaluate(() => Array.from(document.querySelectorAll('.sr-grp')).map(g => g.innerText.replace(/\n{2,}/g, '\n')));
  // Carte rechargée (modifiée) : elle remplace l'ancienne version au lieu de s'ajouter.
  await glisser(page, [fichierDe(NOMS[0])]);
  await page.waitForFunction(() => /remplacée/.test(document.getElementById('sr-body').innerText), null, { timeout: 15000 });
  out.recharge = await page.evaluate(() => [TMSerie.etat().cartes.length, document.querySelector('.sr-msg').textContent]);
  out.solutions = await page.evaluate(() => TMSerie.solutions(TMSerie.stats()).map(x => [x.t, x.effort, x.r]));
  out.carteEnCoursToujoursIntacte = JSON.stringify(await etat(page)) === JSON.stringify(avant);
  return out;
} });
module.exports = S;
// Points 178 à 183 (15 décembre) : images de cartes (exportées par le site : lecture exacte ; sans le bloc caché : reconnaissance
// locale, sans IA), mélange RAW + images, RAW ancien abîmé lu sans erreur, correction à la main, tolérance proportionnelle.
S.push({ nom: 'analyse-de-serie-images', noeud: async page => {
  await preparer(page);
  const out = {};
  await page.evaluate(() => { window.TM_TEST_MIN_SERIE = 1; TMSerie.setExpert(true); });   // habillage 6 : vue détaillée, petit lot accepté
  // Deux cartes construites dans l'éditeur, exportées en image (Export image).
  const exporter = () => page.evaluate(async () => { T.deselectionner(); drawProject(); const b = TMExport.imageBlob(); return await new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b); }); });
  const lire = () => page.evaluate(() => { const r = TMErgo.balanceInput().r; return { kind: r.kind, cost: r.cost, tags: r.tags }; });
  await page.evaluate(async () => {
    await T.demarrer('blue_normal', { vp: true });
    const a = T.ancre('arrow'); const m = T.gaucheDe(a, 'misc/megacredit'); TMErgo.changeN(m, 1); T.droiteDe(a, 'resources/microbe');
    T.deselectionner(); const b = T.deposerBoite('production', 250, 900); T.dansBoite(b, 'resources/power'); T.dansBoite(b, 'resources/plant');
    T.deselectionner(); T.clic('tags/microbe'); T.clic('tags/science'); T.habiller(9, 'Fourmilière géante', 'Petites mais costaudes');
  });
  out.bleueEditeur = await lire(); const bleue = await exporter();
  await page.evaluate(async () => {
    await T.demarrer('red_normal'); T.clic('globalparameters/temperature'); T.clic('globalparameters/temperature'); T.clic('tiles/ocean');
    T.deselectionner(); T.clic('tags/space'); T.habiller(31, 'Comète glacée', '');
  });
  out.rougeEditeur = await lire(); const rouge = await exporter();
  await page.evaluate(async () => {
    await T.demarrer('green_normal'); const q = T.clic('requisites/min_medium'), c = T.centre(q); const o = T.deposer('globalparameters/oxygen', c.x, c.y); TMErgo.changeN(o, 1);
    T.deselectionner(); const b = T.deposerBoite('production', 300, 760); T.dansBoite(b, 'resources/steel'); T.dansBoite(b, 'resources/steel');
    T.deselectionner(); T.clic('tags/building'); T.habiller(6, 'Mine profonde', '');
  });
  out.verteEditeur = await lire(); const verte = await exporter();
  await page.evaluate(async () => { await T.demarrer('green_normal'); T.clic('resources/plant'); });
  const avant = await etat(page);
  await page.evaluate(() => { showStart(); document.querySelector('.serie-open').click(); });
  await page.waitForSelector('#serie-overlay:not(.hidden) #sr-files', { state: 'attached' });
  // Fichiers : image exportée (exacte), même image réenregistrée sans le bloc caché (PNG et JPEG), RAW ancien abîmé.
  await page.evaluate(async ([bleue, rouge, verte]) => {
    const charge = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = src; });
    const versFichier = async (src, nom, type) => { const im = await charge(src), c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0); const b = await new Promise(ok => c.toBlob(ok, type, 0.92)); return new File([b], nom, { type }); };
    const tel = async (src, nom) => new File([await (await fetch(src)).blob()], nom, { type: 'image/png' });
    // RAW d'une ancienne version : carte 750 × 1050, sans tête, calques abîmés (null, texte numérique, élément inconnu).
    const vieux = [null, { type: 'base', color: '#ffffff', width: 750, height: 1050 }, { type: 'block', cle: 'templates/red_normal', x: 0, y: 0, width: 750, height: 1050 },
      { type: 'text', data: 12, x: 107, y: 137, width: 91, height: 61, font: 'Prototype', role: 'cost', justify: 'center', color: '#000000', style: 'normal', weight: 'normal', lineSpace: 4 },
      { type: 'block', cle: 'tags/earth', x: 583, y: 62, width: 100, height: 100 }, { type: 'block', cle: 'nexistepas/du_tout', x: 10, y: 10, width: 5, height: 5 }, 'abime'];
    const c = document.createElement('canvas'); c.width = 200; const txt = projectDataToJson(vieux);
    const rows = Math.ceil(8 + (txt.length + 12) / 0.375 / 200); c.height = rows;
    const x = c.getContext('2d'), d = x.createImageData(200, rows); d.data.fill(255);
    let p = string2array('tm_cmV01', d.data, 0, false); p = string2array('[]', d.data, p, true); string2array(txt, d.data, p, true); x.putImageData(d, 0, 0);
    const raw = new File([await new Promise(ok => c.toBlob(ok, 'image/png'))], 'vieux-raw.png', { type: 'image/png' });
    window._fichiersTest = [await tel(bleue, 'CardA01_Fourmiliere.png'), await versFichier(bleue, 'fourmiliere-sans-donnees.png', 'image/png'), await versFichier(rouge, 'comete.jpg', 'image/jpeg'),
      await versFichier(verte, 'mine-profonde.jpg', 'image/jpeg'), raw];
  }, [bleue, rouge, verte]);
  await page.evaluate(() => TMSerie.charger(window._fichiersTest));
  await page.waitForFunction(() => TMSerie.etat().cartes.length === 5, null, { timeout: 60000 });
  const champs = c => { const o = {}; ['fichier', 'source', 'titre', 'kind', 'tags', 'cout', 'req', 'pvK', 'f', 'crans', 'horsBareme', 'nonReconnus', 'valeur', 'ecart', 'erreur', 'partielle'].forEach(k => { o[k] = c[k]; }); if (c.reco) o.elements = c.reco.elements.map(e => (e.ok ? '' : '? ') + e.cle + (e.n ? ' ×' + e.n : '') + (e.boite !== undefined ? ' (production)' : '')); return o; };
  out.cartes = await page.evaluate(f => TMSerie.etat().cartes.map(eval(f)), champs.toString());
  out.memeValeurExacteEtVue = await page.evaluate(() => { const c = TMSerie.etat().cartes; return c[0].valeur === c[1].valeur && c[0].ecart === c[1].ecart && c[0].cout === c[1].cout && c[0].tags.join() === c[1].tags.join(); });
  out.panneau = await page.evaluate(() => { const d = document.querySelector('.sr-imgs'); return d ? d.querySelector('summary').innerText : null; });
  // Correction à la main : badge Espace remplacé par Jovien sur la carte rouge, coût 30, une icône « ignorée ».
  await page.evaluate(() => { const i = TMSerie.etat().cartes.findIndex(c => c.fichier === 'comete.jpg'); const box = document.querySelector('[data-sr-i="' + i + '"]');
    const t = box.querySelector('[data-sr-c="tag"][data-sr-k="0"]'); t.value = 'tags/jovian'; t.onchange();
  });
  await page.evaluate(() => { const i = TMSerie.etat().cartes.findIndex(c => c.fichier === 'comete.jpg'); const box = document.querySelector('[data-sr-i="' + i + '"]');
    const c = box.querySelector('[data-sr-c="cout"]'); c.value = '30'; c.onchange();
    const e = box.querySelector('[data-sr-c="el"][data-sr-k="0"]'); e.value = ''; e.onchange();
  });
  out.corrigee = await page.evaluate(f => { const g = eval(f); return g(TMSerie.etat().cartes.find(c => c.fichier === 'comete.jpg')); }, champs.toString());
  // Tolérance proportionnelle (exemples de Julien).
  out.tolerance = await page.evaluate(() => [[35, 36], [5.4 + 27.9, 27.9], [54.4 + 4.4, 54.4], [17.7 + 1, 17.7], [5.6 + 0.8, 5.6], [53, 50], [53.5, 50], [56.6, 50], [6, 5], [6.1, 5], [33.9, 36], [33.7, 36], [38.1, 36]].map(([s, r]) => [s, r, TMSerieConseils.verdict(s, r, TMSerieConseils.TOL, 1000)]));
  out.texte = await page.evaluate(() => { const b = document.getElementById('sr-body').cloneNode(true); b.querySelectorAll('.sr-imgs select').forEach(x => x.remove()); document.body.appendChild(b); const t = b.innerText; b.remove(); return t; }).then(t => t.replace(/\n{2,}/g, '\n').split('\n').map(x => x.trim()).filter(Boolean).filter(l => /Tolérance|Coût affiché|Moyenne|Médiane|Verte|Bleue|Rouge|Images|Lues exactement|reconnu|à vérifier/.test(l)));
  out.carteEnCoursIntacte = JSON.stringify(await etat(page)) === JSON.stringify(avant);
  return out;
} });
