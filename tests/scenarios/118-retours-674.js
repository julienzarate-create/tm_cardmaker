// Points 674 à 677 (28 décembre 2026) : Pastille Phase de recherche, Cube blanc, Plaque Objectif, carte « FREE ». AUCUN appel réel.
'use strict';
const AIDES = require('./20-editeur.js').AIDES, aides = page => page.evaluate(a => { (0, eval)('(' + a + ')')(); }, AIDES);
const I = (icon, o) => Object.assign({ type: 'icon', icon, value: '', otherPlayer: false, marker: '', production: false, yellowOutline: false }, o || {});
const FICHE = {
  cardFound: true, language: 'en', cardType: 'blue', layout: 'normal', cost: 10, title: { source: 'Patent Theft Test', fr: 'Vol de brevets' },
  tags: [], requirement: null, vp: null, effectAction: { kind: 'effect', source: 'Effect: test', fr: 'Effet : test.' },
  description: { source: '', fr: '', box: null, align: 'center' }, flavor: { source: '', fr: '' }, artPrompt: '', artBox: null, ignored: [], uncertain: [], unknowns: [],
  cardBox: { left: 0, top: 0, right: 1000, bottom: 1000 },
  body: [{ zone: 'effect', items: [I('misc/research_phase'), { type: 'symbol', icon: '', value: ':' }, I('resources/card', { marker: 'science', free: true })] },
    { zone: 'body', items: [I('custom_assets/cube_blanc', { box: { left: 200, top: 770, right: 305, bottom: 845 } }), I('misc/milestone_plate', { box: { left: 510, top: 790, right: 805, bottom: 835 } })] }]
};

module.exports = [
  // Effet « [Phase de recherche] : [carte + badge + FREE] » : phrase validée par Julien, badge suivi, carte sans badge.
  { nom: 'phase-de-recherche-et-carte-free', image: true, noeud: async page => aides(page).then(() => page.evaluate(async () => {
    const out = {}, lire = () => { TMErgo.refreshTexts(); return T.textes().effets || T.textes(); };
    await T.demarrer('blue_normal'); const f = T.ancre('arrow'), y = f.y + f.height / 2; TMErgo.removeLayer(T.trouver('misc/arrow'));
    const a = aLayers[T.deposer('misc/colon', 413, y)], p = T.gaucheDe(a, 'misc/research_phase'), c = T.droiteDe(a, 'resources/card');
    out.pastille = [aLayers[p].width, aLayers[p].height]; out.sansFree = lire();
    const w0 = aLayers[c].width; TMErgo.setSm(c, 'free', true); out.free = lire(); out.plusLarge = aLayers[c].width > w0;
    TMErgo.changeN(c, 1); out.deux = lire(); TMErgo.changeN(c, -1);
    for (const s of ['jovian', 'event', 'notag', 'science']) { TMErgo.setSubs(c, [s]); out[s] = lire(); }
    // Bouton « FREE » de la barre sous l'icône.
    T.deselectionner(); selectId(c); TMErgo.updateStepper(); const b = document.querySelector('.sm-free'); out.bouton = b ? b.textContent : null;
    b.click(); out.retire = !aLayers[c]._sm.free; document.querySelector('.sm-free').click(); out.remis = aLayers[c]._sm.free;
    const pl = T.deposer('resources/plant', 300, 800); selectId(pl); TMErgo.updateStepper(); out.boutonPlante = !!document.querySelector('.sm-free');
    TMErgo.removeLayer(pl); T.deselectionner(); T.deposer('custom_assets/cube_blanc', 250, 860); TMErgo.refreshTexts();
    await T.attendreImages(); T.deselectionner(); drawProject(); return out;
  })) },
  // Plaque Objectif : les mêmes textes et la même valeur que « Objectif », dans le corps et en gain d'action.
  { nom: 'plaque-objectif-comme-objectif', noeud: async page => aides(page).then(() => page.evaluate(async () => {
    const out = {};
    for (const k of ['misc/milestone', 'misc/milestone_plate']) {
      await T.demarrer('green_normal'); T.clic(k); TMErgo.refreshTexts(); const o = { corps: T.textes(), bareme: TMErgo.balanceInput().r.items.map(i => [i.key, i.qty]) };
      await T.demarrer('blue_normal'); T.droiteDe(T.ancre('arrow'), k); TMErgo.refreshTexts(); o.action = T.textes(); out[k] = o;
    }
    out.pareil = JSON.stringify(out['misc/milestone']) === JSON.stringify(out['misc/milestone_plate']); return out;
  })) },
  // Import : la pastille, la carte FREE avec son badge, le cube et la plaque arrivent sur la carte ; rien d'« inconnu ».
  { nom: 'import-des-quatre-icones', image: true, noeud: async page => page.evaluate(async f => {
    await TMImport.creer(f); await T.attendreImages(); T.deselectionner(); drawProject();
    const c = aLayers[T.trouver('resources/card')];
    return { elements: ['misc/research_phase', 'misc/colon', 'resources/card', 'custom_assets/cube_blanc', 'misc/milestone_plate'].map(k => k + ' ' + !!T.trouver(k)), carte: c && c._sm, inconnues: TMImport.pendingUnknowns().length, textes: T.textes() };
  }, FICHE) },
  // Point 678 : image glissée hors de la zone du dessin = logo en plus ; il survit au remplacement de l'illustration, même posé sur elle.
  { nom: 'logo-glisse-sans-remplacer', image: true, noeud: async page => page.evaluate(async () => {
    const out = {}, cv = document.getElementById('cmcanvas');
    const fichier = (w, h, coul, nom) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = coul; x.beginPath(); x.arc(w / 2, h / 2, h / 2, 0, 7); x.fill(); if (w > 700) x.fillRect(0, 0, w, h); return new Promise(r => c.toBlob(b => r(new File([b], nom, { type: 'image/png' })), 'image/png')); };
    const images = () => Object.values(aLayers).filter(l => l.type === 'userFile' || l.type === 'embedded');
    async function lacher(f, x, y, cible) {
      const r = cv.getBoundingClientRect(), dt = new DataTransfer(); dt.items.add(f);
      const o = () => ({ bubbles: true, cancelable: true, dataTransfer: dt, clientX: r.left + x * r.width / cv.width, clientY: r.top + y * r.height / cv.height }), avant = images().slice();
      (cible || cv).dispatchEvent(new DragEvent('dragover', o())); const zone = _artDropOn; (cible || cv).dispatchEvent(new DragEvent('drop', o()));
      for (let i = 0; i < 300 && !images().some(l => avant.indexOf(l) < 0); i++) await T.pause(10); await T.pause(50); return zone;
    }
    const etat = () => images().map(l => [l._art ? 'illustration' : l._logo ? 'logo' : '?', l.filename, l.width, l.height]);
    await T.demarrer('green_normal');
    out.zone1 = await lacher(await fichier(1200, 900, '#2050c0', 'a.png'), 413, 400);
    out.zone2 = await lacher(await fichier(400, 400, '#d02020', 'logo.png'), 200, 850); out.apresLogo = etat();
    const l1 = images().find(l => l._logo); out.centre = [l1.x + l1.width / 2, l1.y + l1.height / 2];
    out.zone3 = await lacher(await fichier(90, 90, '#20a040', 'logo2.png'), -60, 500, document.getElementById('canvas-area')); out.aCote = etat(); out.bord = images().find(l => l.filename === 'logo2.png').x;
    l1.x = 330; l1.y = 330;   // le logo est posé sur l'illustration, puis elle est remplacée
    out.zone4 = await lacher(await fichier(1000, 800, '#e0a020', 'b.png'), 413, 520); out.remplacee = etat();
    T.clic('templates/green_big_bottom'); out.modele = [l1.x, l1.y, l1.width, l1.height, etat().length];
    out.illustration = TMErgo.artLayer()._art === true; await T.attendreImages(); T.deselectionner(); drawProject(); return out;
  }) }
];
