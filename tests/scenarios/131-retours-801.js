// Points 801 à 812 (2 janvier 2027) : image déposée notée « gardée » dans le journal, titre (accent d'une carte bleue, long titre descendu),
// boîte de production d'une ligne au-dessus de la description, textes resserrés et centrés, mise en page d'office à la première ouverture
// d'une carte jamais retouchée, version finie posée au cadrage du brouillon, astérisque un peu plus loin, « Texte de règle » sur un texte
// d'effet, rangée du corps gardée sur une ligne, taille de texte choisie à la main gardée. AUCUN appel réel.
'use strict';

const { poserIA, serie } = require('./80-optimiser.js').outils;
const B = { otherPlayer: false, marker: '', production: false, yellowOutline: false };
const ic = (cle, prod, v) => Object.assign({}, B, { type: 'icon', icon: cle, value: v || '', production: !!prod });
const fiche = c => ({ cardFound: true, language: 'fr', layout: 'normal', cardType: c.type || 'green', cost: 10, tags: [], extensions: [], requirement: null, vp: null,
  effectAction: c.ea ? { kind: c.ea[0], source: '', fr: c.ea[1] } : null, artPrompt: '', artBox: null, ignored: [], uncertain: [], title: { source: '', fr: c.id, coherent: true, short: '', reason: '', shortFlavor: '' },
  description: { source: '', fr: c.desc || '' }, flavor: { source: '', fr: '' }, body: c.body });
const CAS = {
  uneLigne: fiche({ id: 'CENTRALE', body: [{ zone: 'body', items: [ic('resources/power', true), ic('resources/power', true)] }], desc: 'Augmentez votre production d’énergie de 2.' }),
  deuxLignes: fiche({ id: 'USINE', body: [{ zone: 'body', items: [ic('resources/power', true, '-1'), ic('resources/steel', true), ic('resources/steel', true)] }], desc: 'Réduisez votre production d’énergie de 1 et augmentez votre production d’acier de 2.' }),
  effet: fiche({ id: 'ELEVAGE', type: 'blue', body: [{ zone: 'effect', items: [ic('tags/animal'), Object.assign({}, B, { type: 'symbol', icon: '', value: ':' }), ic('resources/animal')] }], ea: ['effect', 'Effet : Quand vous jouez un badge Animal, ajoutez 1 animal à cette carte.'] }),
  rangee: fiche({ id: 'CONVOI', body: [{ zone: 'body', items: [ic('resources/titanium', false, '3'), ic('resources/steel', false, '4'), ic('resources/plant', false, '5'), ic('resources/heat', false, '6'), ic('resources/card', false, '2')] }], desc: 'Gagnez 3 titanes, 4 aciers, 5 plantes, 6 chaleurs et piochez 2 cartes.' })
};
const IMAGE = `((w, h, c1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = c1 || '#246'; g.fillRect(0, 0, w, h); g.fillStyle = '#fc3'; g.fillRect(w * 0.3, h * 0.28, w * 0.4, h * 0.44); return c.toDataURL('image/png'); })`;
// Dans la page : ce qui compte dans la mise en page d'une carte.
const ETAT = `(() => { const r = TMErgo.roles(), t = aLayers[r.title], d = aLayers[r.description], o = {};
  if (t) o.titre = { y: t.y, taille: t.height };
  if (d) o.description = { x: d.x, y: d.y, largeur: d.width, taille: d.height, lignes: TMErgo.lignesPosees(d), regle: !!d._regle };
  const bo = Object.keys(aLayers).map(i => aLayers[i]).filter(l => l.type === 'production')[0];
  if (bo) { o.boite = { x: bo.x, y: bo.y, largeur: bo.width, hauteur: bo.height }; if (d) o.boiteAuDessus = bo.y + bo.height <= d.y + 6; }
  const ef = Object.keys(aLayers).map(i => aLayers[i]).filter(l => l.type === 'text' && /^\\(?(Effet|Action)/.test(l.data || ''))[0]; if (ef) o.effet = { x: ef.x, y: ef.y, largeur: ef.width, taille: ef.height, lignes: TMErgo.lignesPosees(ef) };
  o.office = !!aLayers.dragdropdiv0._office; return o; })`;

module.exports = [
  // 803 : carte bleue dont le titre porte un accent : 4 px plus haut ; long titre sans accent réduit : descendu de 5 px au plus, seulement si
  // sa taille augmente ; les autres restent à 221 ; un titre déplacé à la main ne bouge pas.
  { nom: 'titre-accent-bleu-et-long-descendu', page: async () => {
    const out = {}, t = () => aLayers[TMErgo.roles().title];
    for (const [tpl, titre] of [['green_normal', 'Mine'], ['green_normal', 'Élevage de bétail'], ['blue_normal', 'Élevage de bétail'], ['blue_normal', 'Elevage de betail'], ['blue_normal', 'Façade'],
      ['green_normal', 'Captage d’astéroïdes azotés de la grande ceinture'], ['green_normal', 'Grand captage de roches de la ceinture principale'], ['green_normal', 'Satellites de cartographie'], ['green_normal', 'Centrale geothermique profonde'], ['green_normal', 'Exploitation miniere des lunes'], ['red_normal', 'Industrie lourde de Ganymede'], ['red_normal', 'Importation de gaz a effet de serre venus de loin']]) {
      await T.demarrer(tpl); TMErgo.applyTitle(titre); TMErgo.placerTitre(); const a = { y: t().y, taille: t().height, vue: Math.round(TMErgo.titreVue(t()).height * 10) / 10 };
      t().y = 221; delete t()._yAuto; drawProject(); a.tailleA221 = Math.round(TMErgo.titreVue(t()).height * 10) / 10; out[tpl.split('_')[0] + ' « ' + titre + ' »'] = a;
    }
    await T.demarrer('blue_normal'); TMErgo.applyTitle('Élevage de bétail'); TMErgo.placerTitre(); t().y = 230; TMErgo.placerTitre(); out.deplaceALaMain = t().y;
    return out;
  } },
  // 804 et 805 à l'import : boîte d'une ligne centrée au-dessus de la description, boîte de deux lignes à gauche de la description ; description
  // et texte d'effet resserrés (même nombre de lignes, lignes équilibrées) et centrés.
  { nom: 'import-boite-dessus-et-textes-resserres', noeud: async page => {
    const out = {};
    for (const k of ['uneLigne', 'deuxLignes', 'effet']) out[k] = await page.evaluate(async ([f, ETAT]) => {
      hideStart(); TMImport.creer(f); await document.fonts.ready; await T.pause(700); T.deselectionner(); drawProject();
      const o = eval(ETAT)(), r = TMErgo.roles(), d = aLayers[r.description], bo = Object.keys(aLayers).map(i => aLayers[i]).filter(l => l.type === 'production')[0];
      if (d && bo) { o.boiteCentree = Math.abs(bo.x + bo.width / 2 - 414) <= 2; o.boiteAGauche = bo.x + bo.width <= d.x + 4; }
      if (d) o.descriptionCentree = d.justify;
      return o;
    }, [CAS[k], ETAT]);
    return out;
  } },
  { nom: 'boite-une-ligne-au-dessus', image: true, page: async f => {
    hideStart(); TMImport.creer(f); await document.fonts.ready; await T.pause(700); T.deselectionner(); drawProject(); await T.pause(200); return null;
  }, args: CAS.uneLigne },
  // 805 : un cadre de description réglé à la main n'est jamais resserré.
  { nom: 'cadre-a-la-main-jamais-resserre', page: async () => {
    await T.demarrer('green_normal'); const id = TMErgo.roles().description, d = aLayers[id], out = {};
    d.data = '(Augmentez votre production d’énergie de 2 et gagnez 3 plantes.)'; TMErgo.autoDescription(id, true); drawProject(); out.dOffice = { largeur: d.width, lignes: TMErgo.lignesPosees(d).length };
    TMErgo.setFrame(d, { x: 140, y: 800, w: 540, h: 150 }); TMErgo.fitFrame(id); TMErgo.autoDescription(id, true); drawProject(); out.aLaMain = { cadre: d._frame, lignes: TMErgo.lignesPosees(d).length };
    return out;
  } },
  // 806 : carte enregistrée jamais retouchée : à la première ouverture depuis « Mes cartes », la mise en page d'office est appliquée, un seul
  // « Annuler » rend la carte d'avant, et rien ne recommence à l'ouverture suivante. Carte retouchée à la main ou validée : jamais.
  { nom: 'office-a-la-premiere-ouverture', noeud: async page => {
    await poserIA(page); await serie(page); const out = {};
    // Une carte comme le site les rangeait avant le lot : titre plus bas, description sur toute la largeur, boîte à côté.
    const creer = (f, titre) => page.evaluate(async ([f, titre]) => {
      hideStart(); TMImport.creer(Object.assign({}, f, { title: Object.assign({}, f.title, { fr: titre }) })); await document.fonts.ready; await T.pause(600);
      const r = TMErgo.roles(), t = aLayers[r.title], d = aLayers[r.description], bo = Object.keys(aLayers).map(i => aLayers[i]).filter(l => l.type === 'production')[0];
      t.y = 221; t._yAuto = 221; d.x = 414; d.width = 664; d.y = 940; bo.x = 110; bo.y = 800; delete aLayers.dragdropdiv0._office; delete aLayers.dragdropdiv0._place;
      drawProject(); saveToHistory(); autoSaveImmediately(); await TMCartes.enregistrer(true); await T.pause(400);
      const rec = await TMCartes.lire(TMCartes.courante()); delete rec.main; await TMCartes.ecrireCarte(rec); return rec.id;
    }, [f, titre]);
    const ouvrir = id => page.evaluate(async ([id, ETAT]) => { await T.demarrer('red_normal'); await T.pause(300); await TMCartes.ouvrirCarte(id); await TMCartes.attendrePret(); await T.pause(900); return eval(ETAT)(); }, [id, ETAT]);
    const a = await creer(CAS.uneLigne, 'ÉOLIENNES'), b = await creer(CAS.uneLigne, 'RETOUCHÉE'), c = await creer(CAS.uneLigne, 'VALIDÉE');
    await page.evaluate(async ([b, c]) => { const r = await TMCartes.lire(b); r.main = 1; await TMCartes.ecrireCarte(r); const v = await TMCartes.lire(c); v.valide = 1; await TMCartes.ecrireCarte(v); }, [b, c]);
    out.jamaisRetouchee = await ouvrir(a);
    out.annonce = await page.evaluate(() => (document.getElementById('ergo-toast') || {}).textContent || '');
    await page.waitForTimeout(1500); out.enregistree = await page.evaluate(async a => { const r = await TMCartes.lire(a); return { marque: /"_office":1/.test(r.json), retouchee: !!r.main }; }, a);
    out.unSeulAnnuler = await page.evaluate(ETAT => { undo(); return eval(ETAT)(); }, ETAT);
    await page.evaluate(() => { redo(); }); await page.waitForTimeout(1500);
    out.retouchee = await ouvrir(b); out.validee = await ouvrir(c);
    out.deuxiemeOuverture = await ouvrir(a);
    return out;
  } },
  // 807 : le brouillon a été déplacé et agrandi à la main : la version finie est posée au même cadrage. Brouillon laissé en place : place d'office.
  { nom: 'version-finie-au-cadrage-du-brouillon', noeud: async page => {
    await poserIA(page); const out = {};
    const essai = bouge => page.evaluate(async ([IMAGE, bouge]) => {
      localStorage.setItem('tm_openai_key', 'cle-de-test-openai');
      await T.demarrer('green_normal'); hideStart(); T.clic('resources/steel'); T.deselectionner(); const mk = eval(IMAGE), L = TMAssist.rapide.liste('i'); L.length = 0;
      L.push({ url: mk(768, 512), fr: 'Un brouillon', prompt: 'a sketch', q: 'low' }); TMAssist.rapide.poser('i', 0); await T.pause(900);
      const l = () => TMErgo.artLayer(), cad = () => { const m = { id: l()._atlId }; TMAtelier.noterCadrage(m); return m.cad; }, o = { brouillon: cad() };
      if (bouge) { const x = l(); x.width = Math.round(x.width * 1.3); x.height = Math.round(x.height * 1.3); x.x -= 90; x.y -= 40; drawProject(); saveToHistory(); o.aLaMain = cad(); }
      TMAtelier.finir = () => Promise.resolve(mk(1536, 1024, '#642')); o.faite = await TMAssist.rapide.affiner(0, 'medium'); await T.pause(1200);
      o.versionFinie = cad(); o.estLaVersionFinie = !l()._brouillon; return o;
    }, [IMAGE, bouge]);
    out.deplace = await essai(true); out.pasTouche = await essai(false);
    return out;
  } },
  // 808 : l'astérisque est environ 6 px plus à droite et 5 px plus haut qu'au point 797.
  { nom: 'asterisque-un-peu-plus-loin', image: true, page: async () => {
    const out = {};
    for (const cle of ['resources/microbe', 'resources/card', 'tiles/greenery', 'tiles/ocean']) {
      await T.demarrer('green_normal'); const i = T.clic(cle), a = T.clic('misc/asterisc'); T.deselectionner(); drawProject();
      const I = aLayers[i], A = aLayers[a]; out[cle] = { ecart: Math.round((A.x - (I.x + I.width)) * 10) / 10, haut: Math.round((A.y - I.y) * 10) / 10 };
    }
    return out;
  } },
  // 809 : « Texte de règle » sur le texte d'effet d'une carte bleue : gros, gras, majuscules, sans parenthèses ; éteint, le texte revient.
  { nom: 'texte-de-regle-sur-un-effet', image: true, noeud: async page => {
    await page.setViewportSize({ width: 1886, height: 900 }); await page.evaluate(() => localStorage.setItem('tm_zoom_auto', '1')); await poserIA(page); await serie(page); const out = {};
    await page.evaluate(async f => { TMImport.creer(f); await document.fonts.ready; await TMCartes.enregistrer(true); await T.pause(700); }, CAS.effet);
    const ef = await page.evaluate(() => { const id = Object.keys(aLayers).filter(i => aLayers[i].type === 'text' && /^\(?(Effet|Action)/.test(aLayers[i].data || ''))[0]; T.selectionner(id); return id; });
    await page.waitForTimeout(700); const etat = () => page.evaluate(id => { const d = aLayers[id]; return { texte: d.data, taille: d.height, police: d.font, maj: !!d.caps, regle: !!d._regle, lignes: TMErgo.lignesPosees(d) }; }, ef);
    out.bouton = await page.evaluate(() => [...document.querySelectorAll('[data-zr="tx-regle"]')].map(b => b.textContent.trim() + (b.classList.contains('on') ? ' (allumé)' : '')));
    out.avant = await etat(); await page.click('[data-zr="tx-regle"]'); await page.waitForTimeout(700); out.allume = await etat();
    await page.evaluate(() => { T.deselectionner(); drawProject(); }); await page.waitForTimeout(300);
    return out;
  } },
  // 810 : cinq icônes à chiffre : la rangée tient sur une ligne (icônes rapprochées, puis toutes un peu plus petites, à la même taille).
  { nom: 'rangee-du-corps-sur-une-ligne', image: true, page: async f => {
    hideStart(); TMImport.creer(f); await document.fonts.ready; await T.pause(700); T.deselectionner(); drawProject(); await T.pause(200);
    const ic = Object.keys(aLayers).map(i => aLayers[i]).filter(l => l.type === 'block' && l.y > 700 && l.y < 1250 && l.height > 60);
    return { rangees: [...new Set(ic.map(l => Math.round((l.y + l.height / 2) / 20)))].length, hauteurs: [...new Set(ic.map(l => Math.round(l.height)))], reduction: aLayers.dragdropdiv0._rangF || 1, gauche: Math.min(...ic.map(l => l.x)), droite: Math.max(...ic.map(l => l.x + l.width)) };
  }, args: CAS.rangee },
  // 812 : une taille choisie à la main (description, texte d'effet) est gardée quand le texte ou le cadre change ; « Par défaut » rend 28.
  // Un texte jamais touché reste à 28.
  { nom: 'taille-a-la-main-gardee', page: async () => {
    const out = {}; await T.demarrer('green_normal'); const id = TMErgo.roles().description, d = aLayers[id];
    d.data = '(Augmentez votre production d’énergie de 2.)'; TMErgo.autoDescription(id, true); out.jamaisTouchee = d.height;
    TMErgo.setFrame(d, { x: 150, y: 800, w: 520, h: 140 }); TMErgo.fitFrame(id); out.cadreSansTaille = d.height; delete d._frame; TMErgo.autoDescription(id, true);
    TMErgo.poserTailleMain(id, 36); out.choisie = [d.height, d._tailleMain];
    d.data = '(Augmentez votre production d’énergie de 3.)'; TMErgo.autoDescription(id, true); out.texteChange = d.height;
    TMErgo.setFrame(d, { x: 150, y: 800, w: 520, h: 150 }); TMErgo.fitFrame(id); out.cadreChange = d.height;
    TMErgo.setFrame(d, { x: 130, y: 790, w: 560, h: 160 }); TMErgo.fitFrame(id); out.cadreChangeEncore = d.height;
    TMErgo.poserTailleMain(id, 28); TMErgo.fitFrame(id); out.parDefaut = [d.height, d._tailleMain === undefined];
    // Ancienne carte : une taille au-dessus de 28 déjà écrite dans le fichier compte comme choisie à la main.
    d.height = 34; out.ancienneCarte = TMErgo.tailleMain(d); TMErgo.setFrame(d, { x: 150, y: 800, w: 520, h: 150 }); TMErgo.fitFrame(id); out.ancienneCarteCadre = d.height;
    return out;
  } },
  // 801 : l'image que Julien a déposée lui-même et qui est sur la carte validée est notée « gardée », à part des propositions du site.
  { nom: 'journal-image-deposee-gardee', page: async () => {
    const f = { debut: 0, fin: 9000, etats: { validee: { donnees: { titre: 'ZONE', ambiance: '' } } }, histoire: [
      { t: 1000, n: 1, type: 'image', idee: 'Un champignon atomique', style: 'Photo', source: 'OpenAI', images: [{ cle: 'h1-1', nom: 'proposee' }] },
      { t: 2000, n: 2, type: 'illustration', quoi: 'posée', origine: 'proposée par le site', idee: 'Un champignon atomique', images: [{ cle: 'h2-1', nom: 'image-posee' }] },
      { t: 5000, n: 3, type: 'illustration', quoi: 'remplacée', origine: 'fichier « illustration déposée » mis par Julien', idee: '', images: [{ cle: 'h3-1', nom: 'image-d-avant' }, { cle: 'h3-2', nom: 'image-posee' }] },
      { t: 9000, n: 4, type: 'validee', titre: 'ZONE', ambiance: '', idee: 'fichier « illustration déposée » mis par Julien' }] };
    const sansDepot = JSON.parse(JSON.stringify(f)); sansDepot.histoire.splice(2, 1); sansDepot.histoire[2].idee = 'Un champignon atomique';
    return { sort: TMHistoire.bilan(f).map(x => x.texte + ' : ' + x.sort + (x.fichier ? ' → ' + x.fichier : '')), histoire: TMHistoire.raconter(f, 'ZONE').split('\r\n').filter(l => /gardée|remplacée$/.test(l) || /^- image/.test(l)),
      resume: TMHistoire.resume([f]).filter(Boolean), sansDepot: TMHistoire.bilan(sansDepot).map(x => x.texte + ' : ' + x.sort), resumeSansDepot: TMHistoire.resume([sansDepot]).filter(Boolean) };
  } }
];
