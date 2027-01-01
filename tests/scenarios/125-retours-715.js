// Points 715 à 724 (31 décembre 2026) : cube or carré, pastille « PV −? », dispositions sans texte perdu, images cassées, boîte de production,
// deux belles images, humour de l'auteur, journal complet, ton simplifié. AUCUN appel réel.
'use strict';
const AIDES = require('./20-editeur.js').AIDES, aides = page => page.evaluate(a => { (0, eval)('(' + a + ')')(); }, AIDES);
const I = (icon, o) => Object.assign({ type: 'icon', icon, value: '', otherPlayer: false, marker: '', production: false, yellowOutline: false }, o || {});
const FICHE = {
  cardFound: true, language: 'en', cardType: 'blue', layout: 'normal', cost: 13, title: { source: 'Bribe Test', fr: 'Essai de corruption' },
  tags: [], requirement: null, vp: null, effectAction: { kind: 'effect', source: 'Effect: test', fr: 'Effet : test.' },
  description: { source: '', fr: '', box: null, align: 'center' }, flavor: { source: '', fr: '' }, artPrompt: '', artBox: null, ignored: [], uncertain: [], unknowns: [],
  cardBox: { left: 0, top: 0, right: 1000, bottom: 1000 },
  body: [{ zone: 'body', items: [I('misc/vp_negatif_inconnu'), I('misc/red_cross'), I('custom_assets/cube_or_carre', { box: { left: 510, top: 790, right: 605, bottom: 860 } })] }]
};

module.exports = [
  // 715 et 716 : les deux éléments sont dans la bonne rubrique, « Barrer » met et enlève la croix, rien n'entre dans les textes ni le barème, le RAW les garde.
  { nom: 'cube-or-carre-et-pv-inconnu', image: true, noeud: async page => aides(page).then(() => page.evaluate(async () => {
    const out = {}, rub = k => { const e = document.getElementById('image' + T.idx(k)), s = e && e.parentNode; return s && s.id + ' après « ' + (e.previousElementSibling ? e.previousElementSibling.textContent.trim() : '') + ' »'; };
    for (let n = 0; n < 60 && !(rub('misc/vp_negatif_inconnu') && rub('custom_assets/cube_or_carre')); n++) await T.pause(50);
    await T.pause(80); out.rubriques = [rub('custom_assets/cube_or_carre'), rub('misc/vp_negatif_inconnu')];
    await T.demarrer('green_normal'); T.deposer('resources/plant', 300, 780); TMErgo.refreshTexts(); const t0 = JSON.stringify([T.textes(), TMErgo.balanceInput().r.items]);
    T.deposer('custom_assets/cube_or_carre', 620, 800); const p = T.deposer('misc/vp_negatif_inconnu', 480, 800); TMErgo.refreshTexts();
    out.textesInchanges = JSON.stringify([T.textes(), TMErgo.balanceInput().r.items]) === t0;
    T.selectionner(p); TMErgo.updateStepper(); const b = () => Array.from(document.querySelectorAll('#sm-stepper button')).filter(x => x.textContent === 'Barrer')[0];
    const etat = () => [!!aLayers[p].barre, b().className]; out.etats = [etat()]; b().click(); out.etats.push(etat()); b().click(); out.etats.push(etat()); b().click(); out.etats.push(etat());
    aLayers[p].x += 10; const raw = JSON.stringify(aLayers[p]); out.raw = /"barre":true/.test(raw);
    await T.attendreImages(); T.deselectionner(); drawProject(); return out;
  })) },
  { nom: 'import-pv-inconnu-barre', noeud: async page => page.evaluate(async f => {
    await TMImport.creer(f); const p = aLayers[T.trouver('misc/vp_negatif_inconnu')];
    return { barre: p && p.barre, croix: !!T.trouver('misc/red_cross'), cube: !!T.trouver('custom_assets/cube_or_carre'), inconnues: TMImport.pendingUnknowns().length, textes: T.textes() };
  }, FICHE) },
  // Erreurs du journal : une image qui n'a pas chargé n'arrête plus le dessin de la carte et revient toute seule ; une icône posée sur une ligne qui porte un « OU » ne plante plus.
  { nom: 'image-ratee-et-boite-de-production', noeud: async page => {
    await aides(page);
    const un = await page.evaluate(async () => {
      const n = hiddenImage.prod_nxn; await T.demarrer('green_normal'); T.deposerBoite('production', 300, 820); const id = Object.keys(aLayers).filter(k => aLayers[k].type === 'production')[0];
      const nom = blockList[n].src; blockList[n].src = 'image-absente'; fetchBlock(n); for (let i = 0; i < 60 && !blockList[n].obj.complete; i++) await T.pause(50); blockList[n].src = nom; const o = blockList[n].obj, res = { cassee: o.complete && !o.naturalWidth }; let err = '';
      try { drawProject(); } catch (e) { err = String(e); } res.erreur = err;
      const c = document.getElementById('cmcanvas'), l = aLayers[id], d = c.getContext('2d').getImageData(l.x + l.width / 2, l.y + 20, 1, 1).data; res.fond = Array.from(d).join(','); return res;
    });
    const deux = await page.evaluate(async () => { const n = hiddenImage.prod_nxn; for (let i = 0; i < 80 && !blockList[n].obj.naturalWidth; i++) await T.pause(100); return blockList[n].obj.naturalWidth > 0; });
    const trois = await page.evaluate(async () => {
      await T.demarrer('green_normal'); const bid = T.deposerBoite('production', 300, 820), box = aLayers[bid] || Object.values(aLayers).filter(l => l.type === 'production')[0];
      const a = T.deposer('resources/power', box.x + box.width / 2, box.y + box.height / 2), b = T.deposer('resources/steel', box.x + box.width / 2, box.y + box.height / 2);
      const err = [], h = e => err.push(e.message); window.addEventListener('error', h);
      const c = b; delete aLayers[a]._sm; let e1 = '';
      let ok = null; try { ok = TMErgo.prodLineDrop(c, box, box.x + box.width - 4, box.y + box.height / 2, ''); } catch (e) { e1 = String(e); }
      window.removeEventListener('error', h); return { ok, e1, err };
    });
    return { un, revenue: deux, trois };
  } },
  // 719 : tour complet des dispositions, dans les deux sens : chaque phrase reste, d'où que partent les icônes (X239 perdait ses 3 plantes).
  { nom: 'dispositions-gardent-le-texte', noeud: async page => {
    await aides(page);
    return page.evaluate(async () => {
      const out = {}, phrases = () => { const t = TMErgo.cardTexts(); return [t.description, ...t.effects].map(x => x.replace(/\s+/g, ' ').replace(/^\(|\)$/g, '').trim()); };
      const cartes = {
        X239: async () => {
          await T.demarrer('blue_normal', { arrow: true }); const a = T.ancre('arrow'); T.droiteDe(a, 'resources/microbe'); T.droiteDe(a, 'misc/or'); T.droiteDe(a, 'resources/animal'); T.deselectionner();
          const p = T.deposer('resources/plant', 200, 860); TMErgo.changeN(p, 1); TMErgo.changeN(p, 1); T.deposer('globalparameters/temperature', 400, 860); T.deposer('tiles/ocean', 560, 860);
        },
        verte: async () => { await T.demarrer('green_normal', { vp: true }); const p = T.deposer('resources/plant', 200, 860); TMErgo.changeN(p, 1); TMErgo.changeN(p, 1); T.deposer('globalparameters/temperature', 400, 860); T.deposer('tiles/ocean', 560, 860); },
        rouge: async () => { await T.demarrer('red_normal'); const p = T.deposer('resources/steel', 200, 860); TMErgo.changeN(p, 1); T.deposer('resources/card', 330, 860); T.deposer('tiles/city', 460, 860); T.deposer('globalparameters/oxygen', 600, 860); }
      };
      for (const nom of Object.keys(cartes)) {
        await cartes[nom](); T.habiller(12, 'Lac de Mohole'); T.deselectionner(); TMErgo.refreshTexts(); TMErgo.optimiserPlace(true);
        const ref = phrases(), pertes = []; let n = 0;
        for (const sens of [1, -1]) for (let i = 0; i < 9; i++) { TMErgo.harmoVersion(sens); n++; const p = phrases(); if (JSON.stringify(p) !== JSON.stringify(ref)) pertes.push([sens, i, document.getElementById('harmo-ver').textContent, p]); }
        out[nom] = { ref, n, dispositions: aLayers.dragdropdiv0._placeN, pertes };
      }
      return out;
    });
  } },
  // 724 et 722 : deux menus déroulants, ancien choix repris, au plus 3 textes sur 10 inspirés des siens, exemples qui changent, rien pour un ton sans humour.
  { nom: 'ton-simplifie-et-son-humour', noeud: async page => {
    const out = {}; await page.setViewportSize({ width: 1920, height: 1080 }); await page.evaluate(() => { localStorage.setItem('tm_ton_ambiance', 'decale'); openSettings(); switchSettingsTab('optim'); TMOptim.majMode(); });
    const lire = () => page.evaluate(() => { const a = document.getElementById('optim-ton-choix'), b = document.getElementById('optim-ton-humour'); return [a.selectedOptions[0].textContent, b.offsetParent ? b.selectedOptions[0].textContent : 'caché', document.getElementById('optim-ton-dit').textContent, localStorage.getItem('tm_ton_ambiance'), TMTon.nom()]; });
    out.listes = await page.evaluate(() => ['optim-ton-choix', 'optim-ton-humour'].map(i => [...document.getElementById(i).options].map(o => o.textContent))); out.ancien = await lire();
    await page.selectOption('#optim-ton-choix', 'poetique'); out.poetique = await lire(); await page.selectOption('#optim-ton-choix', 'humour'); out.humour = await lire(); await page.selectOption('#optim-ton-humour', 'cynique'); out.cynique = await lire(); await page.selectOption('#optim-ton-choix', ''); out.hasard = await lire();
    out.siens = await page.evaluate(() => {
      const r = {}, k = nb => (/HUMOUR DE L’AUTEUR.*?AU PLUS (\d+) des (\d+)/.exec(TMTon.consigne(nb)) || []).slice(1).join(' sur '); r.sansTexte = k(10);
      TMTon.retenir(Array.from({ length: 20 }, (x, i) => 'Purée, blague numéro ' + i)); TMTon.retenir('court'); r.gardes = TMTon.siens().length; r.nombres = [10, 4, 1].map(k);
      const ex = () => TMTon.consigne(10).match(/blague numéro \d+/g).join(); r.exemplesChangent = ex() !== ex(); r.nombreExemples = TMTon.consigne(10).match(/blague numéro/g).length;
      for (const t of ['humour', 'cynique', 'serieux', 'poetique', 'epique']) { TMTon.choisir(t); r[t] = k(10); } TMTon.choisir(''); return r;
    });
    return out;
  } },
  // 720 : deux images en haute qualité (action puis personnage), même si la relecture préfère d'autres idées ; la suivante, demandée, est un brouillon.
  { nom: 'deux-meilleures-images', noeud: async page => {
    const { CARTE_TEST, poserIA, serie, pretes } = require('./80-optimiser.js').outils, out = {}, dessins = []; let consigne = '';
    await poserIA(page, { genres: ['personnage', 'libre', 'libre', 'action'] }); await serie(page);
    page.on('request', r => { const t = r.postData() || ''; if (/images\/generations/.test(r.url()) && t) { const c = JSON.parse(t); dessins.push([c.quality, /colony ([^.]*)/.exec(c.prompt)[1], /One single clear idea/.test(c.prompt) ? 'action' : /expressive character/.test(c.prompt) ? 'personnage' : '']); } else if (/associations/.test(t) && /openai/.test(r.url())) consigne = consigne || t; });
    const [choix] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-a="optimiser-ajout"]')]); await choix.setFiles(CARTE_TEST); await pretes(page, 2);
    out.deux = dessins.slice(); out.position = await page.evaluate(() => document.querySelector('.opt-pos').textContent); out.consigne = [/LES DEUX MEILLEURES IMAGES/, /couleurs vives/, /SEULEMENT si un personnage a un vrai rôle/].map(x => x.test(consigne));
    await page.click('[data-o="suiv"]'); await page.waitForTimeout(1200); out.brouillonApres = await page.evaluate(() => document.querySelector('.opt-neuve') && document.querySelector('.opt-neuve').textContent.replace(/≈.*/, '').trim());
    await page.click('[data-o="suiv"]'); await pretes(page, 3); out.trois = dessins.slice(2); return out;
  } },
  // 723 : l'histoire d'une carte : propositions, pouce, consigne, nouvelle proposition, image remplacée par un fichier, texte écrit à la main, validation, export.
  { nom: 'journal-histoire-de-la-carte', noeud: async page => {
    const { CARTE_TEST, poserIA, serie, pretes } = require('./80-optimiser.js').outils, out = {};
    await poserIA(page, { genres: ['personnage', 'action', 'libre', 'libre'] }); await serie(page); await page.evaluate(() => { localStorage.setItem('tm_ton_ambiance', 'humour'); localStorage.setItem('tm_openai_key', 'sk-proj-SECRETE123456789'); });
    const [choix] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-a="optimiser-ajout"]')]); await choix.setFiles(CARTE_TEST); await pretes(page, 2); await page.waitForTimeout(1200);
    await page.evaluate(() => { const p = TMOptim.pouces().t, d = document.createElement('div'); d.innerHTML = TMPouces.html(p); document.body.appendChild(d); d.querySelector('[data-pouce="-1"]').click(); d.remove(); });
    await page.fill('#opt-commentaire', 'Plutôt un cirque de microbes'); await page.click('[data-o="variante"]'); await page.waitForFunction(() => { const s = TMOptim.etat(); return s.associations.filter(a => a.etat === 'prete').length >= 3 && !s._occupe && !s._applique && s.pos === 2; }, null, { timeout: 20000 }); await page.waitForTimeout(1300);
    // Son image, puis son texte, écrit à la main.
    await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 600; c.height = 400; c.getContext('2d').fillStyle = '#e33'; c.getContext('2d').fillRect(0, 0, 600, 400); const i = new Image(); i.src = c.toDataURL(); await i.decode(); TMErgo.retirerIllustrations(); TMImport.placeArt(i, TMErgo.templateName(), 'cirque.png', 'entiere'); drawProject(); });
    await page.waitForTimeout(1300);
    const id = await page.evaluate(() => { const i = TMErgo.roles().flavor; TMErgo.deselectAll(); selectId(i); return i; }); await page.evaluate(() => { document.querySelectorAll('.hidden').forEach(e => { if (e.contains(document.getElementById('inputdata'))) e.classList.remove('hidden'); }); });
    await page.evaluate(() => { const t = document.getElementById('inputdata'); t.focus(); }); await page.waitForTimeout(1200); const focus = await page.evaluate(() => document.activeElement.id);
    if (focus === 'inputdata') { await page.keyboard.press('Control+a'); await page.keyboard.type('Trois petits microbes et puis s’en vont'); } else await page.evaluate(i => { aLayers[i].data = 'Trois petits microbes et puis s’en vont'; drawProject(); }, id);
    await page.waitForTimeout(1200); await page.evaluate(() => { document.activeElement.blur(); TMErgo.deselectAll(); }); await page.waitForTimeout(1300);
    await page.click('#opt-valider'); await page.waitForTimeout(1500);
    Object.assign(out, await page.evaluate(async () => {
      const z = await TMApprentissage.fabriquer(), t = f => new TextDecoder().decode(f.octets), de = n => z.fichiers.filter(f => f.nom.endsWith(n))[0], j = JSON.parse(t(de('journal.json'))).cartes[0], ia = JSON.parse(t(z.fichiers.filter(f => f.nom.endsWith('demandes-ia.json')).pop()));
      return { fichiers: z.fichiers.map(f => f.nom.replace(/^cartes\/[^/]+\//, '')).filter(n => !/capture|etape/.test(n)).map(n => n.replace(/images\/\d+-/, 'images/N-')).sort()/* audit A1 : le numéro d'une image dépend de l'ordre d'arrivée, pas du site */, histoire: t(de('histoire.txt')).replace(/\[\+[^\]]*\]/g, '[+…]').replace(/images\/\d+-/g, 'images/N-').split('\r\n'), resume: t(de('RESUME.txt')).split('\r\n').filter(x => /gardée?s :|POUCE|^- titre «/.test(x)),
        suites: j.consignesEtSuites, cle: z.fichiers.some(f => /txt|json/.test(f.nom) && /SECRETE/.test(t(f))), demandes: ia.map(a => [a.service, a.adresse, a.statut, a.demande.length > 20, a.reponse.length > 10].join(' ')), siens: TMTon.siens() };
    })); out.focus = focus; return out;
  } }
];
