// Points 768 à 786 (1er janvier 2027) : Analyser la série (rôle des badges, énergie donnée / consommée, événements Espace), import (deux flèches
// sur une ligne, signes + et −, nombre après l'icône, badge seul dans une boîte de production), numéro gardé au chargement, tuile Zone nucléaire
// brune, règles d'illustration et corrections retenues, hauteur du titre, cadrage gardé par image, journal, bloc du texte à côté de la liste
// « Illustrations », « Améliorer » sous les brouillons de « Toutes mes images », icône déposée à sa taille officielle. AUCUN appel réel.
'use strict';
const { preparer } = require('./122-retours-708.js').outils;

// Fiches d'import écrites en abrégé : « E » = ligne du haut d'une carte bleue, « > » flèche rouge, « [ ] » boîte de production.
const B = { otherPlayer: false, marker: '', production: false, yellowOutline: false };
const RES = { en: 'resources/power', he: 'resources/heat', pl: 'resources/plant', st: 'resources/steel', ti: 'resources/titanium', mi: 'resources/microbe', sc: 'resources/science', ca: 'resources/card', tr: 'resources/TR', ox: 'globalparameters/oxygen' };
function ligne(s) {
  const zone = /^E /.test(s) ? 'effect' : 'body'; s = s.replace(/^E /, ''); let prod = false; const items = [];
  s.replace(/\[/g, ' [ ').replace(/\]/g, ' ] ').trim().split(/\s+/).forEach(t => {
    if (t === '[') { prod = true; return; } if (t === ']') { prod = false; return; }
    let o;
    if (t === '>') o = { type: 'symbol', icon: '', value: 'arrow' };
    else if (/^(\*|:|\/|\+|-|=|OR)$/.test(t)) o = { type: 'symbol', icon: '', value: t };
    else if (/^-?(\d+|X)$/.test(t)) o = { type: 'number', icon: '', value: t };
    else if (/^mc/.test(t)) o = { type: 'icon', icon: 'misc/megacredit', value: t.slice(2) };
    else if (/^t\./.test(t)) o = { type: 'icon', icon: 'tags/' + t.slice(2), value: '' };
    else o = { type: 'icon', icon: RES[t], value: '' };
    items.push(Object.assign({}, B, o, { production: prod }));
  });
  return { zone, items };
}
const fiche = c => ({ cardFound: true, language: 'fr', layout: 'normal', cardType: c.type || 'blue', cost: 10, tags: [], extensions: [], requirement: null, vp: c.vp || null,
  effectAction: c.ea ? { kind: c.ea[0], source: '', fr: c.ea[1] } : null, artPrompt: '', artBox: null, ignored: [], uncertain: [], title: { source: '', fr: c.id, coherent: true, short: '', reason: '', shortFlavor: '' },
  description: { source: '', fr: c.desc || '' }, flavor: { source: '', fr: '' }, body: c.rows.split(' || ').map(ligne) });
const CAS = [
  { id: 'TRACES DE VIE', rows: 'E mc1 > t.microbe * : sc', ea: ['action', 'Action : Dépensez 1 M€ pour révéler la première carte de la pioche. Si elle a un badge Microbe, placez 1 science ici.'], vp: { kind: 'fixed', value: 3, per: 1, resource: '' } },
  { id: 'REGOLITHOPHAGES', rows: 'E > mi OR mi mi > ox', ea: ['action', 'Action : Ajoutez 1 microbe à cette carte, ou retirez 2 microbes pour augmenter l’oxygène de 1.'] },
  { id: 'ALLIAGES', rows: 'E ti : mc+1 || E st : mc+1', ea: ['effect', 'Effet : Chaque titane et chaque acier valent 1 M€ de plus.'] },
  { id: 'UNIVERSITE', rows: 'E t.science : - ca + ca', ea: ['effect', 'Effet : Quand vous jouez un badge Science, vous pouvez défausser une carte pour en piocher une.'] },
  { id: 'ROBOT', type: 'green', rows: '[ t.building * ]', desc: 'Dupliquez la boîte de production d’un de vos badges Construction.' },
  { id: 'SIGNES', type: 'green', rows: '[ - en en + mc3 pl pl ] || - 2 pl + he he he || ti 3', desc: 'Essai des signes.' }
].map(fiche);

// Fausses IA : Claude rend 4 propositions, OpenAI une petite image.
const fausses = async (page, compte) => {
  const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 60; c.height = 40; c.getContext('2d').fillRect(0, 0, 60, 40); return c.toDataURL('image/png').split(',')[1]; });
  await page.route(/^https:\/\/(api\.anthropic\.com|api\.openai\.com)\//, async r => {
    const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, q = r.request(); if (q.method() === 'OPTIONS') return r.fulfill({ status: 200, headers: h });
    const rend = o => r.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify(o) }).catch(() => {});
    if (/openai/.test(q.url())) { compte.n++; return rend({ data: [{ b64_json: png }] }); }
    const c = JSON.parse(q.postData()), cle = Object.keys(c.output_config.format.schema.properties)[0], L = f => Array.from({ length: 4 }, (x, i) => f(i));
    const o = cle === 'titles' ? { titles: L(i => ({ title: 'Titre ' + i, idea: '', angle: '' })) } : cle === 'flavors' ? { flavors: L(i => ({ text: 'Une ambiance ' + i + '.', tone: 'sérieux', angle: '' })), effectIdeas: [] }
      : { ideas: L(i => ({ fr: 'idée ' + i, prompt: 'scene ' + i, style: 'Style ' + i, styleConsigne: 'oil' })) };
    return rend({ content: [{ type: 'text', text: JSON.stringify(o) }], usage: { input_tokens: 10, output_tokens: 10 }, model: c.model, stop_reason: 'end_turn' });
  });
  await page.evaluate(() => { localStorage.setItem('tm_import_key', 'cle-de-test-claude'); localStorage.setItem('tm_openai_key', 'cle-de-test-openai'); });
};
const IMAGE = `(c => { const x = document.createElement('canvas'); x.width = 300; x.height = 200; const g = x.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 300, 200); g.fillStyle = '#fff'; g.fillRect(120, 70, 60, 60); return x.toDataURL('image/png'); })`;

module.exports = [
  // 786 : une icône glissée-déposée arrive à sa taille officielle, aimant allumé ou coupé, dans le corps ou dans l'image.
  { nom: 'icone-deposee-taille-officielle', page: async () => {
    const out = {};
    for (const coupe of [false, true]) {
      await T.demarrer('green_normal'); if (coupe) TMErgo.toggleMagnet();
      const par = T.clic('resources/plant'), l0 = aLayers[par]; out['clic' + (coupe ? ' aimant coupé' : '')] = [l0.width, l0.height];
      for (const [x, y] of [[620, 760], [413, 420], [60, 600]]) { const id = T.deposer('resources/plant', x, y), l = aLayers[id]; await T.pause(80); out[(coupe ? 'aimant coupé ' : '') + x + ',' + y] = l ? [l.width, l.height] : null; }
    }
    return out;
  } },
  // 773 et 778 : un RAW chargé dans une série garde le numéro écrit dans le fichier ; une copie (numéro déjà pris) va au bout. La carte est lue
  // même si la page est redessinée pendant le chargement (cause du 778), et deux cartes au même numéro sont signalées.
  { nom: 'numero-garde-au-chargement', page: async () => {
    const out = {}, b = await (await fetch('tests/fichiers/projet-serie-et-numero.png')).blob(), tete = (await TMComparaison.lireRaw(b))[0];
    out.dansLeFichier = { serie: tete.serie, num: tete.num };
    const se = { id: 's-essai', nom: 'Essai', code: tete.serie }; await TMCartes.ajouterSerie(se);
    const agite = setInterval(() => { try { drawProject(); } catch (e) {} }, 8);
    await TMSeries.importerFichiers([new File([b], 'carte.png', { type: 'image/png' }), new File([b], 'copie.png', { type: 'image/png' })], { serie: se, sansQuestion: true, aLaSuite: true });
    for (let i = 0; i < 200; i++) { await T.pause(100); const l = await TMCartes.liste(); if (l.length >= 2 && !l.some(c => c.attente)) break; }
    clearInterval(agite); await T.pause(300);
    const l = (await TMCartes.liste()).sort((a, b) => a.num - b.num);
    out.cartes = l.map(c => ({ num: c.num, titre: c.titre, attente: !!c.attente })); out.memesNumeros = TMSeries.memesNumeros(l).length;
    out.doublons = TMSeries.memesNumeros([{ num: 26, titre: 'A' }, { num: 27, titre: 'B' }, { num: 27, titre: 'C' }, { num: 0, titre: 'D' }, { num: 0, titre: 'E' }]).map(x => [x.num, x.cartes.map(c => c.titre).join('+')]);
    return out;
  } },
  // 772 et 774 : deux flèches ou « flèche puis : » sur une même ligne ; + et − qui valent pour les icônes suivantes ; nombre écrit après l'icône ;
  // « + » gardé hors d'une boîte de production ; deux rangées d'effet au même gain jamais fusionnées ; badge seul dans une boîte, sans « / ».
  { nom: 'import-fleches-et-signes', noeud: page => page.evaluate(async F => {
    const out = {}, cle = l => blockList[l.iNum].putUnder + '/' + blockList[l.iNum].src;
    for (const f of F) {
      hideStart(); TMImport.creer(f); await document.fonts.ready; await T.pause(700); T.deselectionner();
      out[f.title.fr] = { icones: Object.values(aLayers).filter(l => l && l.type === 'block' && !/templates/.test(cle(l))).map(l => cle(l).split('/')[1] + (l._sm ? (l._sm.neg ? ' −' : '') + (l._sm.pos ? ' +' : '') + (l._sm.n > 1 ? ' ×' + l._sm.n : '') + (l._sm.seul ? ' seul' : '') : '') + (l._rowA ? ' (2e lien)' : '')),
        lignes: (typeof topRows === 'function' ? topRows() : []).map(r => r.kind + ' ' + r.left.length + '|' + r.right.length), texte: TMErgo.generateDescription() };
    }
    return out;
  }, CAS) },
  { nom: 'import-deux-fleches-image', image: true, noeud: page => page.evaluate(async f => { hideStart(); TMImport.creer(f); await document.fonts.ready; await T.pause(700); T.deselectionner(); drawProject(); return { titre: TMErgo.cardTexts().title }; }, CAS[1]) },
  // 775 : la Zone nucléaire brune du jeu de base s'ajoute à côté de la rouge, qui ne change pas.
  { nom: 'zone-nucleaire-brune', image: true, page: async () => {
    const out = {}; await T.demarrer('green_normal');
    out.brune = blockList[T.idx('tiles/sp_nuclear_zone_brune')].fr; out.rouge = blockList[T.idx('tiles/sp_nuclear_zone')].fr;
    T.clic('tiles/sp_nuclear_zone_brune'); T.deselectionner(); drawProject(); out.texte = TMErgo.generateDescription();
    return out;
  } },
  // 768, 770, 776 : les cartes officielles mesurées par les trois nouveaux groupes de lignes, puis une série déformée (Joviens sans PV, énergie
  // seulement consommée, aucun événement Espace).
  { nom: 'serie-roles-energie-evenements', noeud: async page => {
    await preparer(page);
    return page.evaluate(() => {
      const r1 = v => Math.round(v * 100) / 100, lire = (P, l) => O.mesurer(P, l).filter(m => /^(ee|rb|es):/.test(m.id)).map(m => [m.id, m.nom, r1(m.serie), m.cnt, m.N, m.min, m.max, m.role || '', m.bloc].join(' ; '));
      const out = { base: lire(O.de(''), ''), toutes: lire(O.de('VCTDP'), 'VCTDP') };
      const P = O.de('').map(c => Object.assign({}, c, c.tags.includes('jovian') ? { pvFixe: 0, pvPar: '', pvJovien: false, f: Object.assign({}, c.f, { pv: false }) } : {}, { prodNet: Object.assign({}, c.prodNet, (c.prodNet || {}).energy > 0 ? { energy: 0 } : {}) }, c.kind === 'event' ? { tags: c.tags.filter(t => t !== 'space') } : {}));
      const M = O.mesurer(P, ''), q = O.K.parId(M), T = O.K.tolerance ? 10 : 10;
      out.deformee = ['rb:jovian', 'ee:ratio', 'es:espace'].map(id => { const m = q[id]; return m ? [id, r1(m.serie), m.min, m.max, O.K.verdict(m, T), (O.K.action(m, T) || '').slice(0, 160)].join(' ; ') : id + ' absente'; });
      const m = q['rb:jovian']; out.horsRole = m && m.horsRole ? P.filter(m.horsRole).length : null;
      return out;
    });
  } },
  // 777, 779, 780 : les nouvelles règles sont dans la charte d'origine et rejoignent une charte déjà modifiée ; une correction d'image gardée sur
  // deux cartes part avec la partie Image, et s'efface.
  { nom: 'charte-illustrations-et-corrections', page: async () => {
    const C = TMCharte, K = TMCorrections, out = {}, o = C.ORIGINE.image;
    out.regles = ['se détache nettement du fond par la COULEUR ou par la LUMINOSITÉ', 'il n’a pas à être sombre', 'ni petits vaisseaux au loin', 'Les badges de la carte ne sont pas un sujet', 'un PERSONNAGE qui vit la situation', 'sans proportion fixe', 'DÉPENSE de l’énergie ou en diminue la production', 'Jamais pour une simple production d’énergie'].map(t => o.includes(t));
    localStorage.setItem('tm_charte', JSON.stringify({ image: '- Ma règle à moi.\nUne note.' })); localStorage.setItem('tm_charte_v', '1'); C.mettreAJour();
    const m = C.tout(); out.migree = { lignes: m.image.split('\n').map(l => l.slice(0, 40)), version: localStorage.getItem('tm_charte_v') }; C.mettreAJour(); out.uneSeuleFois = JSON.stringify(C.tout()) === JSON.stringify(m); C.origine();
    localStorage.removeItem(K.LS);
    K.noter('carte1', 'fond plus simple, sans planète', 'i1', 'i0'); K.noter('carte1', 'et sans vaisseaux', 'i2', 'i1'); K.noter('carte2', 'enlève la planète du fond', 'j1', 'j0'); K.noter('carte3', 'jamais gardée', 'k1', 'k0');
    out.avant = [K.gardees().length, K.consigne()];
    K.garder('carte1', 'i2'); out.uneCarte = [K.gardees().map(x => x.t), K.consigne()];
    K.garder('carte2', 'j1'); out.deuxCartes = [K.gardees().map(x => x.t), K.consigne(), C.pour(['image']).includes('CORRECTIONS DÉJÀ DEMANDÉES'), C.pour(['titre']).includes('CORRECTIONS DÉJÀ DEMANDÉES')];
    K.oublier(K.gardees()[0].d); out.apresOubli = K.gardees().map(x => x.t); localStorage.removeItem(K.LS);
    return out;
  } },
  // 781 : le titre prend la hauteur la plus proche du centre du bandeau où il garde sa plus grande taille ; déplacé à la main, il ne bouge plus.
  { nom: 'titre-hauteur-automatique', page: async () => {
    const out = {};
    for (const titre of ['Dunes', 'Réserve du chasma d’Eos', 'Colonie interstellaire géante']) {
      await T.demarrer('green_normal'); T.clic('tags/space'); T.clic('tags/earth');
      const t = aLayers[roles().title]; t.data = titre; t._ajustCadre = true; drawProject();
      const fait = TMErgo.placerTitre(), y = t.y, h = Number(TMErgo.titreVue(t).height);
      t.y = y + 7; const refait = TMErgo.placerTitre();
      out[titre] = { fait, y, taille: h, yAuto: t._yAuto, aLaMain: { refait, y: t.y } };
    }
    return out;
  } },
  // 782 : une image retrouve son dernier cadrage et sa lumière quand elle revient sur la carte ; 783 : le journal reconnaît l'image gardée.
  { nom: 'cadrage-garde-par-image', noeud: async page => {
    const img = c => page.evaluate('(' + IMAGE + ')("' + c + '")'), a = { url: await img('#246'), fr: 'idée A', prompt: 'scene A', id: 'essai-a' }, b = { url: await img('#642'), fr: 'idée B', prompt: 'scene B', id: 'essai-b' };
    const pose = it => page.evaluate(async it => { TMAssist.img.useImage(it, {}); await T.pause(500); const l = TMErgo.artLayer(); return l ? { id: l._atlId, x: l.x, y: l.y, w: l.width, h: l.height, lum: l._lum || null } : null; }, it);
    const out = {}; await page.evaluate(() => T.demarrer('green_normal'));
    out.a = await pose(a);
    out.recadree = await page.evaluate(() => { const l = TMErgo.artLayer(); l.x -= 40; l.y -= 25; l.width = Math.round(l.width * 1.3); l.height = Math.round(l.height * 1.3); l._lum = { l: 12, c: 5 }; drawProject(); return { x: l.x, y: l.y, w: l.width, h: l.height }; });
    out.b = await pose(b); out.aRevenue = await pose(a); out.bRevenue = await pose(b);
    out.journal = await page.evaluate(() => { const e = TMApprentissage.outils.estIllustration, l = TMErgo.artLayer(); return { posee: e(JSON.parse(JSON.stringify(l))), champArt: !!l._art, logo: e({ type: 'embedded', _logo: true, _artIdea: 'x' }), simpleImage: e({ type: 'embedded', filename: 'photo.png' }) }; });
    return out;
  } },
  // 782 (suite) et 784, 785 : brouillon et version finie côte à côte ; le bloc « Description » reste à côté de la liste « Illustrations » (à droite
  // s'il y a la place, dessous sinon) ; « Améliorer cette image » reste quand l'image de la carte n'est plus dans la liste.
  { nom: 'liste-illustrations-et-bloc-du-texte', noeud: async page => {
    const out = {}, compte = { n: 0 }; await page.setViewportSize({ width: 2400, height: 1000 }); await fausses(page, compte);   // en essai, la zone à droite de la carte n'a sa place qu'à partir de 2400 px de large
    await page.evaluate(async f => { hideStart(); TMImport.creer(f); await T.pause(500); T.deselectionner(); }, CAS[4]); await page.waitForTimeout(600);
    const pret = () => page.waitForFunction(() => !TMAssist.rapide.occupe('i') && document.querySelectorAll('[data-zr="poser"]:not([disabled])').length >= 4, null, { timeout: 20000 });
    const bloc = () => page.evaluate(() => { const b = document.querySelector('#zone-rapide [data-z="texte"]'), p = document.getElementById('zr-props'), r = b.getBoundingClientRect(), q = p.getBoundingClientRect(), d = document.getElementById('layer-panel').getBoundingClientRect();
      const vu = !b.classList.contains('cache') && getComputedStyle(b).visibility !== 'hidden' && r.width > 50; return { visible: vu, nom: vu ? b.querySelector('.zr-tx-nom').textContent : '', aDroite: vu && r.left >= q.right, dessous: vu && r.top >= q.bottom - 1, dansLEcran: r.right <= (d.left || innerWidth) + 1 && r.bottom <= innerHeight + 1, listeVisible: q.height > 200 }; });
    const choisir = () => page.evaluate(() => { T.selectionner(roles().description); document.dispatchEvent(new Event('pointerup', { bubbles: true })); });
    await page.click('.zr-bloc > [data-zr="i"]'); await pret(); await page.waitForTimeout(300);
    out.sansTexteChoisi = await bloc(); await choisir(); await page.waitForTimeout(300);
    const colonne = await page.evaluate(() => document.getElementById('layer-panel').getBoundingClientRect().width);
    out['colonne de droite ' + (colonne > 60 ? 'ouverte' : 'fermée')] = await bloc();
    await page.click('#pli-calques'); await page.waitForTimeout(600); await choisir(); await page.waitForTimeout(300);
    out.apresBascule = Object.assign({ colonne: await page.evaluate(() => Math.round(document.getElementById('layer-panel').getBoundingClientRect().width) > 60) }, await bloc());
    // Brouillon posé, amélioré : les deux vignettes côte à côte ; un clic sur « Brouillon » le remet.
    await page.click('[data-zr="poser"] >> nth=0'); await page.waitForTimeout(500);
    await page.click('[data-zr="aff-prop"] >> nth=0'); await page.waitForFunction(() => document.querySelector('.zr-paire [data-zr="ech-prop"]'), null, { timeout: 20000 }); await page.waitForTimeout(400);
    const paire = () => page.evaluate(() => [...document.querySelectorAll('#zr-props .zr-paire .zr-mini')].map(b => b.textContent.trim() + (b.classList.contains('on') ? ' (affichée)' : '')));
    out.paire = await paire(); out.brouillonSurLaCarte = await page.evaluate(() => !!TMErgo.artLayer()._brouillon);
    await page.click('.zr-paire [data-zr="ech-prop"]'); await page.waitForTimeout(500); out.apresClicBrouillon = { paire: await paire(), brouillonSurLaCarte: await page.evaluate(() => !!TMErgo.artLayer()._brouillon), demandes: compte.n };
    // Nouveau lot : l'image de la carte (un brouillon) n'est plus dans la liste.
    await page.click('[data-zr="encore"]'); await page.waitForTimeout(300); await pret(); await page.waitForTimeout(400);
    out.horsListe = await page.evaluate(() => { const h = document.querySelector('#zr-props .zr-hors'); return h ? [...h.querySelectorAll('button')].map(b => b.textContent.replace(/\s*[≈(].*/, '').trim()) : null; });
    return out;
  } },
  // 785 : « Améliorer » sous un brouillon de « Toutes mes images » : l'image va sur la carte, sa version finie la remplace, le brouillon reste.
  { nom: 'ameliorer-un-brouillon-de-la-galerie', noeud: async page => {
    const out = {}, compte = { n: 0 }; await fausses(page, compte);
    const url = await page.evaluate('(' + IMAGE + ')("#264")');
    await page.evaluate(async u => { await T.demarrer('green_normal'); const G = TMAssist.img.galerie; G.ajouter({ url: u, fr: 'un brouillon', prompt: 'a draft scene', style: 0, q: 'low' }, true); G.ajouter({ url: u, fr: 'une image finie', prompt: 'a finished scene', style: 0, q: 'medium' }, true); await T.pause(600); }, url);
    out.galerie = await page.evaluate(() => TMAssist.img.galerie.liste().map(x => x.fr + ' : ' + x.q).sort());
    out.fait = await page.evaluate(async () => { const G = TMAssist.img.galerie, g = G.liste().filter(x => x.q === 'low')[0], ok = await G.ameliorer(g.id); await T.pause(700); return ok; });
    out.apres = await page.evaluate(() => { const l = TMErgo.artLayer(); return { galerie: TMAssist.img.galerie.liste().map(x => x.fr + ' : ' + x.q).sort(), carte: l ? { idee: l._artIdea, brouillon: !!l._brouillon } : null }; });
    out.dessins = compte.n;
    out.boutonSeulementSurBrouillon = await page.evaluate(async () => { const s = await (await fetch('js/aide-ecriture.js')).text(); return /it\.q === 'low' \? \(it\.finit[^\n]*data-gal-aff/.test(s); });
    return out;
  } }
];
