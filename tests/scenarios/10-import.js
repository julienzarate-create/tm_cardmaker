// Import d'une carte : on donne au site la « fiche » que Claude renverrait après lecture d'une image (aucun appel réseau),
// et la carte est créée tout de suite, comme des clics dans le panneau de gauche (refonte du 13/12/2026 : plus d'écran de
// relecture, titre fidèle ; « Harmoniser » lancé tout seul à la fin depuis le point 194 de l'habillage 15). Les cartes sont des cartes officielles (ou des cas tordus) choisies pour
// couvrir tous les modèles. « positions-inconnue-reference » vérifie le recalage aux positions d'origine, l'icône
// inconnue découpée et ciblée, son remplacement par un clic, le calque Référence et le journal.
'use strict';

function I(icon, o) { return Object.assign({ type: 'icon', icon: icon, value: '', otherPlayer: false, marker: '', production: false, yellowOutline: false }, o || {}); }
function N(v) { return { type: 'number', icon: '', value: String(v), otherPlayer: false, marker: '', production: false, yellowOutline: false }; }
function S(v) { return { type: 'symbol', icon: '', value: v, otherPlayer: false, marker: '', production: false, yellowOutline: false }; }
function P(icon, o) { return I(icon, Object.assign({ production: true }, o || {})); }
function PN(v) { return Object.assign(N(v), { production: true }); }
function PS(v) { return Object.assign(S(v), { production: true }); }
function fiche(o) {
  return Object.assign({
    cardFound: true, language: 'en', cardType: 'green', layout: 'normal', cost: null,
    title: { source: '', fr: '', coherent: true, short: '', reason: '', shortFlavor: '' },
    tags: [], requirement: null, vp: null, effectAction: null,
    description: { source: '', fr: '' }, flavor: { source: '', fr: '' },
    artPrompt: 'painted science-fiction illustration', artBox: null, body: [], ignored: [], uncertain: []
  }, o);
}
function titre(source, fr, o) { return Object.assign({ source: source, fr: fr, coherent: true, short: '', reason: '', shortFlavor: '' }, o || {}); }

const FICHES = {
  'comete-rouge': fiche({ cardType: 'red', cost: 21, title: titre('Comet', 'Comète'), tags: ['space', 'event'],
    description: { source: 'Raise temperature 1 step and place an ocean tile. Remove up to 3 plants from any player.', fr: 'Augmentez la température de 1 et placez une tuile Océan. Retirez jusqu’à 3 plantes à n’importe quel joueur.' },
    flavor: { source: 'Prepare to be catered!', fr: 'Préparez-vous à être servis !' },
    body: [{ zone: 'body', items: [I('globalparameters/temperature'), I('tiles/ocean')] }, { zone: 'body', items: [S('-'), N(3), I('resources/plant', { otherPlayer: true })] }] }),

  'consortium-minier-verte-prerequis-production': fiche({ cost: 13, title: titre('Asteroid Mining Consortium', 'Consortium Minier'), tags: ['jovian'],
    requirement: { mode: 'min', valueText: '', icons: ['resources/titanium'], source: 'titanium production' },
    vp: { kind: 'fixed', value: 1, per: 1, resource: '' },
    description: { source: 'Requires that you have titanium production. Decrease any titanium production 1 step and increase your own 1 step.', fr: 'Vous devez avoir une production de titane. Diminuez la production de titane de n’importe quel joueur de 1 et augmentez la vôtre de 1.' },
    flavor: { source: 'Your hold on the titanium market tightens.', fr: 'Votre emprise sur le marché du titane se resserre' },
    body: [{ zone: 'body', items: [PS('-'), P('resources/titanium', { otherPlayer: true }), PS('+'), P('resources/titanium')] }] }),

  'oiseaux-bleue-action-pv-par-ressource': fiche({ cardType: 'blue', cost: 10, title: titre('Birds', 'Oiseaux'), tags: ['animal'],
    requirement: { mode: 'min', valueText: '13 %', icons: ['globalparameters/oxygen'], source: '13% oxygen' },
    vp: { kind: 'per_resource', value: 1, per: 1, resource: 'resources/animal' },
    effectAction: { kind: 'action', source: 'Action: Add an animal to this card.', fr: 'Action : Ajoutez 1 animal sur cette carte.' },
    description: { source: 'Requires 13% oxygen. Decrease any plant production 2 steps. 1 VP per animal on this card.', fr: 'Requiert 13 % d’oxygène. Diminuez la production de plantes de n’importe quel joueur de 2. 1 PV par animal sur cette carte.' },
    flavor: { source: 'Chirp, chirp!', fr: 'Cui-cui !' },
    body: [{ zone: 'effect', items: [S('arrow'), I('resources/animal')] }, { zone: 'body', items: [PS('-'), P('resources/plant', { otherPlayer: true }), P('resources/plant', { otherPlayer: true })] }] }),

  'chauffage-geothermique-verte': fiche({ cost: 13, title: titre('Deep Well Heating', 'Chauffage Géothermique'), tags: ['power', 'building'],
    description: { source: 'Increase your energy production 1 step. Increase temperature 1 step.', fr: 'Augmentez votre production d’énergie de 1. Augmentez la température de 1.' },
    flavor: { source: 'Digging deep to find heat from the core.', fr: 'Creuser profond pour trouver la chaleur du noyau' },
    body: [{ zone: 'body', items: [P('resources/power'), I('globalparameters/temperature')] }] }),

  'capitale-verte-grand-bas': fiche({ layout: 'big_bottom', cost: 26, title: titre('Capital', 'Capitale'), tags: ['city', 'building'],
    requirement: { mode: 'min', valueText: '4', icons: ['tiles/ocean'], source: '4 ocean tiles' },
    vp: { kind: 'other', value: 1, per: 1, resource: '' },
    description: { source: 'Requires 4 ocean tiles. Place this tile. Decrease your energy production 2 steps and increase your M€ production 5 steps. 1 additional VP for each ocean tile adjacent to this city tile.',
      fr: 'Requiert 4 tuiles Océan. Placez cette tuile. Diminuez votre production d’énergie de 2 et augmentez votre production de M€ de 5. 1 PV supplémentaire pour chaque tuile Océan adjacente à cette tuile Cité.' },
    flavor: { source: 'With its ideal placement and all its facilities, this is the true capital of Mars.', fr: 'Idéalement située et dotée de toutes les installations, voici la vraie capitale de Mars' },
    body: [{ zone: 'body', items: [PS('-'), P('resources/power'), P('resources/power'), PS('+'), P('misc/megacredit', { value: '5' }), I('tiles/sp_capital')] }] }),

  'asteroide-azote-rouge-petit-bas': fiche({ cardType: 'red', layout: 'small_bottom', cost: 31, title: titre('Nitrogen-Rich Asteroid', 'Astéroïde Riche en Azote'), tags: ['space', 'event'],
    description: { source: 'Raise your terraforming rating 2 steps and temperature 1 step. Increase your plant production 1 step, or 4 steps if you have 3 plant tags.', fr: 'Augmentez votre NT de 2 et la température de 1. Augmentez votre production de plantes de 1, ou de 4 si vous avez 3 badges Plante.' },
    flavor: { source: 'Adding nitrogen to Mars will both thicken the atmosphere and act as fertilizer.', fr: 'L’azote épaissit l’atmosphère et sert d’engrais' },
    body: [{ zone: 'body', items: [I('resources/TR'), I('resources/TR'), I('globalparameters/temperature'), P('resources/plant'), S('OR'), I('tags/plant'), I('tags/plant'), I('tags/plant'), S(':'), PN(4), P('resources/plant')] }] }),

  'plateforme-titan-bleue-grand-haut': fiche({ cardType: 'blue', layout: 'big_top', cost: 18, title: titre('Titan Floating Launch-pad', 'Plateforme de Lancement Flottante de Titan'), tags: ['jovian'],
    vp: { kind: 'fixed', value: 1, per: 1, resource: '' },
    effectAction: { kind: 'action', source: 'Action: Add 1 floater to ANY JOVIAN CARD or spend 1 floater here to trade for free.', fr: 'Action : Ajoutez 1 flotteur sur N’IMPORTE QUELLE CARTE JOVIENNE ou dépensez 1 flotteur d’ici pour commercer gratuitement.' },
    description: { source: 'Add two floaters to ANY JOVIAN CARD.', fr: 'Ajoutez 2 flotteurs sur N’IMPORTE QUELLE CARTE JOVIENNE.' },
    flavor: { source: 'The gateway to the Jovian system.', fr: 'La porte du système jovien' },
    body: [{ zone: 'effect', items: [S('arrow'), I('resources/floater', { marker: 'jovian' })] }, { zone: 'effect', items: [S('OR'), I('resources/floater'), S('arrow'), I('tiles/trade')] },
      { zone: 'body', items: [I('resources/floater', { marker: 'jovian' }), I('resources/floater', { marker: 'jovian' })] }] }),

  'fourmis-bleue-pv-un-pour-deux': fiche({ cardType: 'blue', cost: 9, title: titre('Ants', 'Fourmis'), tags: ['microbe'],
    requirement: { mode: 'min', valueText: '4 %', icons: ['globalparameters/oxygen'], source: '4% oxygen' },
    vp: { kind: 'per_resource', value: 1, per: 2, resource: 'resources/microbe' },
    effectAction: { kind: 'action', source: 'Action: Remove 1 microbe from any card to add 1 to this card.', fr: 'Action : Retirez 1 microbe de n’importe quelle carte pour ajouter 1 microbe sur cette carte.' },
    description: { source: 'Requires 4% oxygen. 1 VP per 2 microbes on this card.', fr: 'Requiert 4 % d’oxygène. 1 PV pour 2 microbes sur cette carte.' },
    flavor: { source: 'Although an important part of many ecosystems, ants can also be detrimental to other organisms.', fr: 'Essentielles aux écosystèmes, les fourmis peuvent aussi nuire aux autres organismes' },
    body: [{ zone: 'effect', items: [I('resources/microbe', { otherPlayer: true }), S('arrow'), I('resources/microbe')] }] }),

  'culture-varech-verte-pv': fiche({ cost: 17, title: titre('Kelp Farming', 'Culture de Varech'), tags: ['plant'],
    requirement: { mode: 'min', valueText: '6', icons: ['tiles/ocean'], source: '6 ocean tiles' },
    vp: { kind: 'fixed', value: 1, per: 1, resource: '' },
    description: { source: 'Requires 6 ocean tiles. Increase your M€ production 2 steps and your plant production 3 steps. Gain 2 plants.', fr: 'Requiert 6 tuiles Océan. Augmentez votre production de M€ de 2 et votre production de plantes de 3. Gagnez 2 plantes.' },
    flavor: { source: 'Seaweed is a valuable resource.', fr: 'Le varech est une ressource précieuse' },
    body: [{ zone: 'body', items: [P('misc/megacredit', { value: '2' }), PN(3), P('resources/plant'), I('resources/plant'), I('resources/plant')] }] }),

  'generateurs-champ-magnetique-verte': fiche({ cost: 20, title: titre('Magnetic Field Generators', 'Générateurs de Champ Magnétique'), tags: ['building'],
    description: { source: 'Decrease your energy production 4 steps and increase your plant production 2 steps. Raise your TR 3 steps.', fr: 'Diminuez votre production d’énergie de 4 et augmentez votre production de plantes de 2. Augmentez votre NT de 3.' },
    flavor: { source: 'By generating a magnetic field, you can protect organisms from cosmic radiation.', fr: 'Un champ magnétique protège les organismes des radiations cosmiques' },
    body: [{ zone: 'body', items: [PS('-'), PN(4), P('resources/power'), PS('+'), P('resources/plant'), P('resources/plant'), N(3), I('resources/TR')] }] }),

  'grand-convoi-rouge-pv': fiche({ cardType: 'red', cost: 36, title: titre('Large Convoy', 'Grand Convoi'), tags: ['earth', 'space', 'event'],
    vp: { kind: 'fixed', value: 2, per: 1, resource: '' },
    description: { source: 'Place an ocean tile and draw 2 cards. Gain 5 plants, or add 4 animals to ANOTHER card.', fr: 'Placez une tuile Océan et piochez 2 cartes. Gagnez 5 plantes ou ajoutez 4 animaux sur UNE AUTRE carte.' },
    flavor: { source: 'Huge delivery from Earth.', fr: 'Une énorme livraison venue de la Terre' },
    body: [{ zone: 'body', items: [I('tiles/ocean'), I('resources/card'), I('resources/card')] }, { zone: 'body', items: [N(5), I('resources/plant'), S('OR'), N(4), I('resources/animal'), S('*')] }] }),

  'zone-nucleaire-verte-pv-negatif': fiche({ cost: 10, title: titre('Nuclear Zone', 'Zone Nucléaire'), tags: ['earth'],
    vp: { kind: 'negative', value: 2, per: 1, resource: '' },
    description: { source: 'Place this tile and raise temperature 2 steps.', fr: 'Placez cette tuile et augmentez la température de 2.' },
    flavor: { source: 'Detonating obsolete nuclear weapons from Earth is an efficient method for raising the temperature.', fr: 'Faire sauter les vieilles armes nucléaires de la Terre réchauffe efficacement Mars' },
    body: [{ zone: 'body', items: [I('tiles/sp_nuclear_zone'), I('globalparameters/temperature'), I('globalparameters/temperature')] }] }),

  'camp-entrainement-verte-prerequis-max': fiche({ layout: 'small_bottom', cost: 8, title: titre('Colonizer Training Camp', 'Camp d’Entraînement'), tags: ['jovian', 'building'],
    requirement: { mode: 'max', valueText: 'max 5 %', icons: ['globalparameters/oxygen'], source: 'max 5% oxygen' },
    vp: { kind: 'fixed', value: 2, per: 1, resource: '' },
    description: { source: 'Oxygen must be 5% or less.', fr: 'L’oxygène doit être de 5 % ou moins.' },
    flavor: { source: 'Preparing for settlement of the moons of Jupiter.', fr: 'Se préparer à coloniser les lunes de Jupiter' } }),

  'prelude-biocarburants': fiche({ cardType: 'prelude', title: titre('Biofuels', 'Biocarburants'), tags: ['microbe'],
    description: { source: 'Increase your energy and plant production 1 step. Gain 2 plants.', fr: 'Augmentez votre production d’énergie et de plantes de 1. Gagnez 2 plantes.' },
    flavor: { source: 'Organic production of fuels.', fr: 'Une production organique de carburants' },
    body: [{ zone: 'body', items: [P('resources/power'), P('resources/plant'), I('resources/plant'), I('resources/plant')] }] }),

  'corporation-ecoline': fiche({ cardType: 'corporation', title: titre('Ecoline', 'Ecoline'), tags: ['plant'],
    effectAction: { kind: 'effect', source: 'Effect: You may always pay 7 plants, instead of 8, to place 1 greenery.', fr: 'Effet : Vous pouvez toujours payer 7 plantes, au lieu de 8, pour placer 1 Forêt.' },
    description: { source: 'You start with 2 plant production, 3 plants, and 36 M€.', fr: 'Vous commencez avec une production de plantes de 2, 3 plantes et 36 M€.' },
    flavor: { source: '', fr: '' },
    body: [{ zone: 'body', items: [P('resources/plant'), P('resources/plant'), N(3), I('resources/plant'), I('misc/megacredit', { value: '36' })] }, { zone: 'effect', items: [N(7), I('resources/plant'), S('arrow'), I('tiles/greenery')] }] }),

  // Carte fan-made tordue : contour jaune, badge en coin, croix rouge, tuile spéciale, titre proposé, éléments ignorés.
  'fan-made-cas-tordus': fiche({ cardType: 'green', cost: 14, language: 'en',
    title: titre('Directed Sabotage Impact', 'Impact de sabotage dirigé', { coherent: false, short: 'Comète déviée', reason: 'La glace de la comète crée l’océan, l’impact réchauffe Mars, et la cible y perd des M€.', shortFlavor: 'Un accident ? Personne ne pourra le prouver' }),
    tags: ['space', 'science', 'inconnu'],
    requirement: { mode: 'min', valueText: '2', icons: ['tags/science', 'tags/science'], source: '2 science tags' },
    vp: { kind: 'fixed', value: 1, per: 1, resource: '' },
    description: { source: 'Place a special tile. Remove up to 6 M€ from any player.', fr: 'Placez une tuile spéciale. Retirez jusqu’à 6 M€ à n’importe quel joueur.' },
    flavor: { source: 'Nobody will ever prove it.', fr: 'Personne ne pourra jamais le prouver.' },
    artBox: null,
    body: [{ zone: 'body', items: [I('tiles/special_antenna', { yellowOutline: true }), I('resources/steel'), I('tiles/ocean', { otherPlayer: true }), I('misc/red_cross')] },
      { zone: 'body', items: [S('-'), I('misc/megacredit', { value: '6', otherPlayer: true }), I('resources/card', { marker: 'space' }), S('X'), I('resources/microbe', { yellowOutline: true }), I('resources/inexistant')] }],
    ignored: [{ what: 'logo violet', why: 'logo d’extension' }], uncertain: ['flavor'] })
};

// Comète (tests/fichiers/carte-a-importer.jpg, 826 × 1126) avec les positions lues sur l'image, en millièmes.
function B(l, t, r, b) { return { left: l, top: t, right: r, bottom: b }; }
const FICHE_POSITIONS = fiche({ cardType: 'red', cost: 21, title: { source: 'Comet', fr: 'Comète' }, tags: ['event'],
  description: { source: 'Raise temperature 1 step and place an ocean tile. Remove up to 3 plants from any player.', fr: 'Augmentez la température de 1 et placez une tuile Océan. Retirez jusqu’à 3 plantes à n’importe quel joueur.', box: B(212, 700, 805, 782) },
  flavor: { source: 'Prepare to be catered!', fr: 'Préparez-vous à être servis !' },
  artBox: B(94, 210, 910, 577), cardBox: B(0, 0, 1000, 1000),
  body: [{ zone: 'body', items: [I('globalparameters/temperature', { box: B(418, 646, 450, 717) }), I('tiles/ocean', { box: B(487, 646, 581, 717) })] },
    { zone: 'body', items: [S('-'), N(3), I('resources/plant', { otherPlayer: true, box: B(493, 737, 602, 810) })] }],
  unknowns: [{ what: 'badge noir avec une étoile jaune', zone: 'tags', box: B(642, 60, 775, 157) }] });

async function chargerImage(url) {
  const im = new Image(); im.src = url; await new Promise(function (r) { im.onload = r; });
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0);
  return c;
}

module.exports = Object.keys(FICHES).map(function (nom) {
  return { nom: nom, image: true, args: FICHES[nom], page: async (f) => {
    TMJournal.clear(true);
    await TMImport.creer(f);
    await T.pause(400);
    const bandeau = document.querySelector('#imp-banner span').textContent;
    const etat = await T.etat();
    return { bandeau: bandeau, etat: etat, journal: TMJournal.entries().map(function (e) { return e.type + (e.quoi ? ' : ' + e.quoi : '') + (e.titre ? ' : ' + e.titre : ''); }) };
  } };
}).concat([
  { nom: 'positions-inconnue-reference', image: true, args: [FICHE_POSITIONS, chargerImage.toString()], page: async (a) => {
    const f = a[0], charger = new Function('return ' + a[1])();
    TMJournal.clear(true);
    const image = await charger('tests/fichiers/carte-a-importer.jpg');
    await TMImport.creer(f, image);
    await T.pause(400);
    const apres = { bandeau: document.querySelector('#imp-banner span').textContent, aCibler: TMImport.pendingUnknowns().length,
      calques: T.calques().map(function (l) { const c = l.calque || {}; return l.nom + ' | ' + Math.round(c.x) + ',' + Math.round(c.y) + ' ' + Math.round(c.width) + '×' + Math.round(c.height) + (c.alpha !== undefined ? ' alpha ' + c.alpha : '') + (c.locked ? ' verrouillé' : ''); }) };
    // L'icône inconnue sélectionnée : son encadré, puis un clic sur « Espace » la remplace.
    const u = TMImport.pendingUnknowns()[0];
    T.selectionner(u);
    const encadre = (document.getElementById('imp-unknown-box') || {}).innerText || null;
    T.clic('tags/space');
    await T.pause(100);
    const remplacee = { aCibler: TMImport.pendingUnknowns().length, bandeau: document.querySelector('#imp-banner span').textContent, badges: T.calques().filter(function (l) { return l.calque && /^tags\//.test(l.calque.element || ''); }).map(function (l) { return l.calque.element + ' ' + l.calque.x + ',' + l.calque.y; }) };
    const ref = TMImport.toggleReference();
    const html = TMJournal.buildHtml();
    TMImport.toggleReference();
    const etat = await T.etat();
    return { apres: apres, encadre: encadre, remplacee: remplacee, referenceAffichee: ref,
      journal: TMJournal.entries().map(function (e) { return [e.type, e.quoi || e.titre || '', e.devient || '', e.cle || '', e.img ? 'image' : '', e.carte ? 'carte' : ''].filter(Boolean).join(' | '); }),
      journalHtml: { titre: /Journal du créateur de cartes/.test(html), donnees: /id="donnees-journal"/.test(html), decision: /existait déjà : Espace/.test(html) }, etat: etat };
  } }
]);
