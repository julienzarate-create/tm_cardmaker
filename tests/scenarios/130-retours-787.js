// Points 787 à 800 (1er janvier 2027) : signes « − » et « + » (boîtes de production, icônes l'une sous l'autre, anciennes cartes mises à jour à
// l'ouverture), lignes d'une boîte « À gauche » / « Centré », titre centré dans son bandeau, style « Texte de règle », longue rangée d'effet
// resserrée, boîte de production à côté de la description, astérisque plus près, mots collés, consigne d'image suivie à la lettre, couleurs
// naturelles, scène large posée agrandie. AUCUN appel réel.
'use strict';

const { FICHES, poserIA, serie } = require('./80-optimiser.js').outils;
const B = { otherPlayer: false, marker: '', production: false, yellowOutline: false };
const ic = (cle, prod, v) => Object.assign({}, B, { type: 'icon', icon: cle, value: v || '', production: !!prod });
const fiche = c => ({ cardFound: true, language: 'fr', layout: 'normal', cardType: c.type || 'green', cost: 10, tags: [], extensions: [], requirement: null, vp: null,
  effectAction: c.ea ? { kind: c.ea[0], source: '', fr: c.ea[1] } : null, artPrompt: '', artBox: null, ignored: [], uncertain: [], title: { source: '', fr: c.id, coherent: true, short: '', reason: '', shortFlavor: '' },
  description: { source: '', fr: c.desc || '' }, flavor: { source: '', fr: '' }, body: c.body });
const CAS = {
  boite: fiche({ id: 'CENTRALE', body: [{ zone: 'body', items: [ic('resources/power', true), ic('resources/power', true)] }], desc: 'Augmentez votre production d’énergie de 2.' }),
  regle: fiche({ id: 'REVENDICATION', type: 'red', body: [], desc: 'Placez votre marqueur sur une zone non réservée. Vous seul pouvez placer une tuile sur cette zone.' }),
  effet: fiche({ id: 'ELEVAGE', type: 'blue', body: [{ zone: 'effect', items: [ic('tags/animal'), Object.assign({}, B, { type: 'symbol', icon: '', value: ':' }), ic('resources/animal')] }], ea: ['effect', 'Effet : Quand vous jouez un badge Animal, ajoutez 1 animal à cette carte.'] })
};
// Dans la page : une boîte de production « − énergie » au-dessus de « + n chaleur ».
const BOITE = `(async (n, centre) => {
  await T.demarrer('green_normal'); const b = T.deposerBoite('production', 300, 800), l = aLayers[b];
  const i = T.deposer('resources/power', Math.round(l.x + l.width / 2), Math.round(l.y + l.height * 0.2)); TMErgo.toggleSm(i, 'neg'); T.deselectionner();
  const k = T.deposer('resources/heat', Math.round(l.x + l.width / 2), Math.round(l.y + l.height * 0.9)); for (let j = 1; j < n; j++) TMErgo.changeN(k, 1); TMErgo.toggleSm(k, 'pos');
  if (centre) TMErgo.prodAligner(aLayers[b], 'c');
  T.deselectionner(); drawProject(); await T.pause(200); return { b, i, k };
})`;
const signes = `(b => (aLayers[b]._deco || []).filter(d => d.t === 'sgn' || d.sgn || d.s).map(d => Object.keys(d).sort().map(q => q + '=' + (typeof d[q] === 'number' ? Math.round(d[q] * 10) / 10 : d[q])).join(' ')))`;
const IMAGE = `((w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#246'; g.fillRect(0, 0, w, h); g.fillStyle = '#fc3'; g.fillRect(w * 0.3, h * 0.28, w * 0.4, h * 0.44); return c.toDataURL('image/png'); })`;

module.exports = [
  // 787 : boîte avec un « − » et un « + » : mêmes signes (0,34 de l'icône), icônes l'une sous l'autre, signes alignés à gauche.
  { nom: 'signes-boite-moins-et-plus', image: true, noeud: page => page.evaluate(async src => {
    const r = await eval(src.BOITE)(4), out = {}, I = aLayers[r.i], K = aLayers[r.k];
    out.signes = eval(src.signes)(r.b); out.icones = { energie: [I.x, I.width], chaleur: [K.x, K.width] }; out.alignement = TMErgo.prodAlign(aLayers[r.b]);
    return out;
  }, { BOITE, signes }) },
  // 787 : signes hors boîte et dans une boîte à un seul signe : « − » court (0,20), « + » 0,34, même longueur avec ou sans chiffre.
  { nom: 'signes-courts-partout', page: async () => {
    const out = {};
    const nu = async (cle, n, sg) => { await T.demarrer('green_normal'); const i = T.clic(cle); TMErgo.toggleSm(i, sg); for (let j = 1; j < n; j++) TMErgo.changeN(i, 1); T.deselectionner(); drawProject(); const l = aLayers[i]; return [l.width, l.height]; };
    out['− plante'] = await nu('resources/plant', 1, 'neg'); out['−4 plantes'] = await nu('resources/plant', 4, 'neg');
    out['+ plante'] = await nu('resources/plant', 1, 'pos'); out['+4 plantes'] = await nu('resources/plant', 4, 'pos'); out['− M€'] = await nu('misc/megacredit', 1, 'neg');
    await T.demarrer('green_normal'); const b = T.deposerBoite('production', 300, 800), l = aLayers[b];
    const i = T.deposer('resources/plant', Math.round(l.x + l.width / 2), Math.round(l.y + l.height * 0.5)); TMErgo.toggleSm(i, 'neg'); TMErgo.changeN(i, 1); T.deselectionner(); drawProject();
    out['boîte −2 plantes'] = (aLayers[b]._deco || []).map(d => Object.keys(d).sort().map(q => q + '=' + (typeof d[q] === 'number' ? Math.round(d[q] * 10) / 10 : d[q])).join(' '));
    return out;
  } },
  // 788 : « Centré » met chaque ligne au milieu de la boîte ; « À gauche » rend la boîte d'avant. Champ facultatif _al.
  { nom: 'boite-lignes-centrees', image: true, noeud: page => page.evaluate(async src => {
    const out = {}, pos = r => [aLayers[r.i].x, aLayers[r.k].x, aLayers[r.b].width];
    let r = await eval(src.BOITE)(3); out.gauche = pos(r);
    TMErgo.prodAligner(aLayers[r.b], 'c'); drawProject(); out.centre = pos(r); out.champ = aLayers[r.b]._al;
    TMErgo.prodAligner(aLayers[r.b], 'g'); drawProject(); out.retour = pos(r); out.champRetire = aLayers[r.b]._al === undefined;
    TMErgo.prodAligner(aLayers[r.b], 'c');
    T.deselectionner(); drawProject(); return out;
  }, { BOITE }) },
  // 787 : une boîte enregistrée avant ce lot (signes sans épaisseur dans _deco) est réarrangée une fois à l'ouverture, centre gardé.
  { nom: 'anciens-signes-a-l-ouverture', page: async () => {
    await T.demarrer('green_normal'); const b = T.deposerBoite('production', 300, 800), l = aLayers[b], out = {};
    const i = T.deposer('resources/plant', Math.round(l.x + l.width / 2), Math.round(l.y + l.height * 0.5)); TMErgo.toggleSm(i, 'neg'); T.deselectionner(); drawProject();
    const centre = () => [Math.round(l.x + l.width / 2), Math.round(l.y + l.height / 2)];
    const neuf = JSON.stringify(l._deco), c0 = centre();
    l._deco.forEach(d => { if ('t' in d && typeof d.t === 'number') { delete d.t; d.w = Math.round(d.w * 2); } });   // comme l'écrivait l'ancien site
    out.ancienDifferent = JSON.stringify(l._deco) !== neuf;
    TMErgo.signes787(); drawProject();
    out.remisAJour = JSON.stringify(l._deco) === neuf; out.centreGarde = JSON.stringify(centre()) === JSON.stringify(c0);
    const avant = JSON.stringify(l._deco); TMErgo.signes787(); out.uneSeuleFois = JSON.stringify(l._deco) === avant;
    return out;
  } },
  // 788 et 794 : les boutons du bloc à droite de la carte : « À gauche » / « Centré » pour une boîte de production, « Texte de règle » pour
  // la description.
  { nom: 'boutons-a-droite-de-la-carte', noeud: async page => {
    await page.setViewportSize({ width: 1886, height: 900 }); await page.evaluate(() => localStorage.setItem('tm_zoom_auto', '1')); await poserIA(page); await serie(page);
    await page.evaluate(f => { TMImport.creer(f); return TMCartes.enregistrer(true); }, FICHES.mimetiques); await page.waitForTimeout(700);
    const out = {}, boutons = sel => page.evaluate(sel => [...document.querySelectorAll(sel)].map(b => (b.getAttribute('aria-label') || b.textContent.trim()) + (b.classList.contains('on') ? ' (allumé)' : '') + (b.disabled ? ' (grisé)' : '')), sel);
    const boite = await page.evaluate(() => { T.deselectionner(); const b = T.deposerBoite('production', 300, 800), l = aLayers[b]; const i = T.deposer('resources/power', Math.round(l.x + l.width / 2), Math.round(l.y + l.height * 0.2)); TMErgo.toggleSm(i, 'neg'); T.deselectionner();
      const k = T.deposer('resources/heat', Math.round(l.x + l.width / 2), Math.round(l.y + l.height * 0.9)); TMErgo.changeN(k, 1); TMErgo.changeN(k, 1); TMErgo.toggleSm(k, 'pos'); T.selectionner(b); return b; });
    await page.waitForTimeout(700); out.boite = await boutons('[data-zr="tx-pm-al-g"], [data-zr="tx-pm-al-c"]');
    await page.click('[data-zr="tx-pm-al-c"]'); await page.waitForTimeout(700); out.centre = [await page.evaluate(b => aLayers[b]._al, boite), await boutons('[data-zr="tx-pm-al-g"], [data-zr="tx-pm-al-c"]')];
    await page.click('[data-zr="tx-pm-al-g"]'); await page.waitForTimeout(700); out.gauche = [await page.evaluate(b => aLayers[b]._al === undefined, boite), await boutons('[data-zr="tx-pm-al-g"], [data-zr="tx-pm-al-c"]')];
    await page.evaluate(() => T.selectionner(TMErgo.roles().description)); await page.waitForTimeout(700); out.description = await boutons('[data-zr="tx-regle"]');
    await page.click('[data-zr="tx-regle"]'); await page.waitForTimeout(700); out.regle = [await page.evaluate(() => { const d = aLayers[TMErgo.roles().description]; return [!!d._regle, d.font, !!d.caps]; }), await boutons('[data-zr="tx-regle"]')];
    await page.click('[data-zr="tx-regle"]'); await page.waitForTimeout(700); out.normale = await page.evaluate(() => { const d = aLayers[TMErgo.roles().description]; return [!!d._regle, d.font, !!d.caps, /^\(/.test(d.data)]; });
    return out;
  } },
  // 793 : le titre est centré en hauteur dans son bandeau, puis ajusté au cadre ; un titre déplacé à la main ne bouge plus ;
  // à l'ouverture, seul un titre resté à sa place d'office est recalé.
  { nom: 'titre-centre-dans-le-bandeau', page: async () => {
    const out = {}, t = () => aLayers[TMErgo.roles().title];
    for (const titre of ['Mine', 'Élevage de bétail', 'Captage d’astéroïdes azotés de la grande ceinture']) {
      await T.demarrer('green_normal'); TMErgo.applyTitle(titre); t().y = 218; const y0 = t().y; TMErgo.placerTitre(); drawProject();
      out[titre] = { avant: y0, apres: t().y, taille: t().height, ajuste: !!t()._ajustCadre, note: t()._yAuto };
    }
    t().y = 230; TMErgo.placerTitre(); out.deplaceALaMain = t().y;
    await T.demarrer('green_normal'); TMErgo.applyTitle('Mine'); out.ouvertureDOffice = [t().y, TMErgo.titreOuverture(), t().y];
    await T.demarrer('green_normal'); TMErgo.applyTitle('Mine'); t().y = 205; out.ouvertureDeplace = [TMErgo.titreOuverture(), t().y];
    return out;
  } },
  // 794 : style « Texte de règle » : gros, gras, majuscules, sans parenthèses, centré ; « éteint » rend la description d'avant.
  { nom: 'texte-de-regle', image: true, page: async () => {
    const out = {}; await Promise.all(['28px Pagella', 'bold 35px RobotoCondensed'].map(f => document.fonts.load(f)));
    await T.demarrer('red_normal'); const id = TMErgo.roles().description, d = aLayers[id], etat = () => ({ texte: d.data, taille: d.height, police: d.font, gras: d.weight, maj: !!d.caps, alignement: d.justify, regle: d._regle || null });
    d.data = '(Placez votre marqueur sur une zone non réservée. Vous seul pouvez placer une tuile sur cette zone.)'; TMErgo.autoDescription(id, true); drawProject();
    out.avant = etat(); out.eteint = TMErgo.texteRegleOn(d);
    TMErgo.texteRegle(id, true); drawProject(); await T.pause(200); out.allume = etat();
    TMErgo.texteRegle(id, false); drawProject(); out.retour = etat(); out.pareil = JSON.stringify(out.retour.texte) === JSON.stringify(out.avant.texte) && out.retour.taille === out.avant.taille;
    TMErgo.texteRegle(id, true);
    T.deselectionner(); drawProject(); await T.pause(200); return out;
  } },
  // 794 et 796 à l'import : carte sans icône = « Texte de règle » d'office ; corps fait seulement de boîtes de production = boîte à côté de la
  // description ; texte d'effet d'une carte bleue calé seul.
  { nom: 'import-regle-boite-et-effet', noeud: async page => {
    const out = {};
    for (const k of Object.keys(CAS)) out[k] = await page.evaluate(async f => {
      hideStart(); TMImport.creer(f); await document.fonts.ready; await T.pause(700); T.deselectionner(); drawProject();
      const r = TMErgo.roles(), d = aLayers[r.description], o = {};
      if (d) o.description = { x: d.x, y: d.y, largeur: d.width, taille: d.height, regle: !!d._regle, lignes: TMErgo.lignesPosees(d), texte: d.data };
      const bo = Object.keys(aLayers).map(i => aLayers[i]).filter(l => l.type === 'production')[0]; if (bo) o.boite = { x: bo.x, y: bo.y, largeur: bo.width, hauteur: bo.height };
      if (d && bo) o.coteACote = bo.y < d.y + 20 && bo.y + bo.height > d.y && (bo.x + bo.width <= d.x + 4 || d.x + d.width <= bo.x + 4);
      const ef = Object.keys(aLayers).map(i => aLayers[i]).filter(l => l.type === 'text' && /^\(?(Effet|Action)/.test(l.data || ''))[0]; if (ef) o.effet = { x: ef.x, y: ef.y, largeur: ef.width, lignes: TMErgo.lignesPosees(ef) };
      return o;
    }, CAS[k]);
    return out;
  } },
  // 797 : l'astérisque suit son icône de plus près ; sur une tuile à six côtés, il se loge dans le coin en haut à droite.
  { nom: 'asterisque-plus-pres', image: true, page: async () => {
    const out = {};
    for (const cle of ['resources/microbe', 'tiles/greenery', 'tiles/ocean', 'tiles/sp_mining_area']) {
      await T.demarrer('green_normal'); const i = T.clic(cle), a = T.clic('misc/asterisc'); T.deselectionner(); drawProject();
      const I = aLayers[i], A = aLayers[a]; out[cle] = { ecart: Math.round((A.x - (I.x + I.width)) * 10) / 10, haut: Math.round((A.y - I.y) * 10) / 10 };
    }
    return out;
  } },
  // 795 : une longue rangée d'effet (barres obliques, astérisques) reste sur UNE ligne : icônes rapprochées d'abord, puis toutes un peu plus
  // petites, à taille égale.
  { nom: 'longue-rangee-sur-une-ligne', image: true, page: async () => {
    const out = {}, E = TMErgo;
    const nom = l => blockList[l.iNum] ? blockList[l.iNum].src : l.type, rg = () => E.topRows().map(rw => ({ rangee: rw.left.map(nom).concat('[' + nom(rw.a) + ']', rw.right.map(nom)).join(' '), hauteurs: Array.from(new Set(rw.left.concat(rw.right).filter(l => !/bar|asterisc/.test(nom(l))).map(l => l.height))), lignes: Array.from(new Set(rw.right.map(l => Math.round(l.y + l.height / 2)))).length }));
    await T.demarrer('blue_normal', { colon: true }); const c = T.trouver('misc/colon'), u = uidOf(aLayers[c]);
    const add = (s, cle) => { T.deselectionner(); E.zone = { k: 'row', a: u, s: s }; const av = Object.keys(aLayers); addBlock(T.idx(cle)); E.zone = null; return Object.keys(aLayers).filter(i => !av.includes(i) && aLayers[i].type === 'block')[0]; };
    const bar = i => { T.selectionner(i); return T.clic('misc/bar'); };
    const t1 = add('L', 'tags/plant'), t2 = add('L', 'tags/microbe'), t3 = add('L', 'tags/animal');
    T.selectionner(c); const p1 = T.clic('resources/plant'), b1 = bar(p1); T.selectionner(b1); const m = T.clic('resources/microbe'), b2 = bar(m); T.selectionner(b2); const an = T.clic('resources/animal');
    [t1, t2, t3].sort((x, y) => aLayers[x].x - aLayers[y].x).slice(0, 2).forEach(bar);
    for (const i of [m, an]) { T.selectionner(i); T.clic('misc/asterisc'); }
    T.deselectionner(); E.layoutTopRows(); drawProject(); await T.pause(200); out.rangee = rg();
    E.optimiserPlace(true); drawProject(); await T.pause(200); out.optimisee = rg();
    return out;
  } },
  // 798 : un mot inconnu qui se coupe en deux mots connus est souligné en rouge sur la carte (à l'écran seulement) ; un clic propose la
  // correction ou « Ignorer ». Jamais dans l'image exportée.
  { nom: 'mots-colles', noeud: async page => {
    const out = await page.evaluate(async () => {
      const o = {}; await T.demarrer('green_normal'); const id = TMErgo.roles().description, d = aLayers[id];
      d.data = '(Nécessite au moins 13% d’oxygène. Diminuez n’importe quelleproduction de plantes de 2. 1 PV par animal sur cette carte.)'; TMErgo.autoDescription(id, true); drawProject();
      await TMMots.pret();
      const phrases = ['Diminuez n’importe quelleproduction de plantes', 'La surface de Mars, autrefois désertique, accueille aujourd’hui des mégacrédits et Ganymède', 'Piochezune carte', 'PLACEZ VOTREMARQUEUR SUR UNE ZONE', 'Terraformation jovienne puisque toutefois longtemps parfois', 'Augmentez votreproduction de M€ de 2', 'Les Phobolog sont arrivés', 'Chaqueville vous rapporte', 'vous pouvezdéfausser'];
      o.essais = phrases.map(x => [x, TMMots.colles(x).map(a => a.mot + ' -> ' + a.correction)]);
      const avant = T.png(); await T.pause(700); drawProject(); await T.pause(400);
      const b = document.getElementById('mots-colles'); o.soulignes = b ? b.querySelectorAll('.mc-vague').length : -1; o.imageInchangee = T.png() === avant;
      if (o.soulignes > 0) { b.querySelector('.mc-vague').click(); await T.pause(100); o.bulle = Array.from(b.querySelectorAll('.mc-bulle button')).map(x => x.textContent.trim()); }
      return o;
    });
    await page.click('.mc-bulle button'); await page.waitForTimeout(800);
    Object.assign(out, await page.evaluate(() => ({ corrige: aLayers[TMErgo.roles().description].data, restants: document.querySelectorAll('#mots-colles .mc-vague').length })));
    // « Ignorer » : le mot n'est plus signalé sur cette carte.
    Object.assign(out, await page.evaluate(async () => {
      const d = aLayers[TMErgo.roles().description]; d.data = '(Piochezune carte.)'; TMErgo.autoDescription(TMErgo.roles().description, true); drawProject(); await T.pause(900); drawProject(); await T.pause(400);
      const b = document.getElementById('mots-colles'), n0 = b.querySelectorAll('.mc-vague').length; b.querySelector('.mc-vague').click(); await T.pause(100);
      const bts = b.querySelectorAll('.mc-bulle button'); bts[bts.length - 1].click(); await T.pause(900); drawProject(); await T.pause(400);
      return { avantIgnorer: n0, apresIgnorer: document.querySelectorAll('#mots-colles .mc-vague').length, texteGarde: d.data };
    }));
    return out;
  } },
  // 790 et 791 : consigne écrite suivie à la lettre sur les 4 images (plus « 4 idées VRAIMENT différentes ») ; couleurs naturelles, plusieurs teintes
  // par image ; la charte déjà modifiée par l'auteur reçoit les deux règles sans que le reste de son texte change.
  { nom: 'consigne-a-la-lettre-couleurs-naturelles', noeud: async page => {
    const demandes = [];
    const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 60; c.height = 40; c.getContext('2d').fillRect(0, 0, 60, 40); return c.toDataURL('image/png').split(',')[1]; });
    await page.route(/^https:\/\/(api\.anthropic\.com|api\.openai\.com)\//, async r => {
      const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, q = r.request(); if (q.method() === 'OPTIONS') return r.fulfill({ status: 200, headers: h });
      const rend = o => r.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify(o) }).catch(() => {});
      if (/openai/.test(q.url())) { try { demandes.push({ openai: JSON.parse(q.postData()).prompt }); } catch (e) {} return rend({ data: [{ b64_json: png }] }); }
      const c = JSON.parse(q.postData()); demandes.push({ claude: JSON.stringify(c.messages) + JSON.stringify(c.system || '') });
      return rend({ content: [{ type: 'text', text: JSON.stringify({ ideas: Array.from({ length: 4 }, (x, i) => ({ fr: 'idée ' + i, prompt: 'scene ' + i, style: 'Style ' + i, styleConsigne: 'oil' })) }) }], usage: { input_tokens: 10, output_tokens: 10 }, model: c.model, stop_reason: 'end_turn' });
    });
    const out = await page.evaluate(async () => {
      localStorage.setItem('tm_import_key', 'cle-de-test-claude'); localStorage.setItem('tm_openai_key', 'cle-de-test-openai');
      await T.demarrer('green_normal'); TMErgo.applyTitle('Arbres'); T.clic('resources/plant'); T.deselectionner();
      const o = {}; o.sansConsigne = await TMAssist.rapide.demander('i');
      o.avecConsigne = await TMAssist.rapide.regenerer('i', 'Newton et la pomme qui tombe');
      return o;
    });
    const cl = demandes.filter(d => d.claude).map(d => d.claude), oa = demandes.filter(d => d.openai).map(d => d.openai);
    out.demandes = { claude: cl.length, openai: oa.length };
    out.sansConsigne = { variees: /VRAIMENT différents/.test(cl[0]), aLaLettre: /À LA LETTRE/.test(cl[0]), naturelles: /couleurs NATURELLES/.test(cl[0]), quatreDominantes: /couleurs dominantes différentes/.test(cl[0]) };
    const c2 = cl[cl.length - 1];
    out.avecConsigne = { consigne: /Newton et la pomme qui tombe/.test(c2), variees: /VRAIMENT différents/.test(c2), aLaLettre: /À LA LETTRE/.test(c2), seulsChangent: /Seuls changent d’une image à l’autre : le cadrage ou le point de vue, le moment précis de la scène, et le style/.test(c2), dejaProposees: /DÉJÀ été proposées/.test(c2) };
    out.sceneLarge = oa.length > 0 && oa.every(p => /this image is placed enlarged behind/.test(p));
    // La charte : texte d'origine, puis une charte modifiée par l'auteur (version 2) qui reçoit les règles du 791.
    out.charte = await page.evaluate(() => {
      const o = {}, vieux = TMCharte.MAJ.filter(m => m.v === 3).map(m => m.ancien), neuf = TMCharte.MAJ.filter(m => m.v === 3).map(m => m.nouveau);
      o.origine = neuf.every(t => TMCharte.ORIGINE.image.includes(t)) && !vieux.some(t => TMCharte.ORIGINE.image.includes(t));
      const sienne = '- Ma règle à moi, écrite par l’auteur.\n' + vieux[0] + '\n- Une métaphore, toujours, c’est ma règle.\n- Encore une règle à moi.';
      localStorage.setItem(TMCharte.LS, JSON.stringify({ image: sienne })); localStorage.setItem(TMCharte.LS_V, '2'); TMCharte.mettreAJour();
      const t = TMCharte.lire('image'); o.couleursRemplacees = t.includes(neuf[0]) && !t.includes(vieux[0]);
      o.sesReglesGardees = t.includes('- Ma règle à moi, écrite par l’auteur.') && t.includes('- Une métaphore, toujours, c’est ma règle.') && t.includes('- Encore une règle à moi.');
      o.regleReecriteNonTouchee = !t.includes(neuf[1]); o.version = localStorage.getItem(TMCharte.LS_V); o.lignes = t.split('\n').length;
      localStorage.removeItem(TMCharte.LS); return o;
    });
    return out;
  } },
  // 800 : une image dessinée en scène large est posée agrandie (environ 15 % dépasse de chaque côté) ; une image d'avant, un Prélude et une
  // corporation sont posés comme avant. Champ facultatif _large.
  { nom: 'scene-large-posee-agrandie', args: IMAGE, page: async src => {
    const out = {}, A = TMAssist.img, img = eval(src);
    const place = () => { const l = TMErgo.artLayer(), W = A.artFrameRect(); return l ? { gauche: W.x - l.x, haut: W.y - l.y, droite: (l.x + l.width) - (W.x + W.w), bas: (l.y + l.height) - (W.y + W.h), zoom: Math.round(l.width / W.w * 100) / 100, champ: l._large || null } : null; };
    for (const tpl of ['green_normal', 'blue_normal', 'prelude', 'corporation']) {
      await T.demarrer(tpl); const t = A.artSize().split('x').map(Number), large = A.artRules().indexOf('this image is placed enlarged behind') >= 0, o = out[tpl] = { consigneLarge: large };
      const u = img(t[0], t[1]); if (large) A.noterLarge(u);
      A.useImage({ url: u, fr: 'x', q: 'low' }, { proposition: true }); await T.pause(500); o.proposee = place();
      const u2 = img(t[0], t[1] + 16); if (large) A.noterLarge(u2); A.useImage({ url: u2, fr: 'x', q: 'low' }, {}); await T.pause(500); o.posee = place();
      A.useImage({ url: img(t[0] + 16, t[1]), fr: 'x', q: 'low' }, { proposition: true }); await T.pause(500); o.imageDAvant = place();
    }
    out.serieEnCoulisses = A.artRules('green_normal', true).indexOf('this image is placed enlarged behind') < 0;
    return out;
  } }
];
