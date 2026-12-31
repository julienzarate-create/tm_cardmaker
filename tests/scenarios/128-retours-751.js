// Points 751 à 767 (31 décembre 2026) : article des titres, pouces valables pour toutes les cartes, carte morte = alerte, lecture des séries
// comme la base officielle, alerte « icônes et texte différents », tuile spéciale à 3, propositions à droite de la carte, couleurs des images,
// micros, signe « − » collé au chiffre. AUCUN appel réel.
'use strict';
const fiche = require('../outils/fiche-officielle.js');
const { preparer, poser, bandeau, LUES } = require('./122-retours-708.js').outils;

// 760 : chaque carte officielle est construite sur le site (icônes posées par l'import, sans IA), relue par « Analyser la série », puis comparée
// case par case à la base officielle. La liste rendue est celle des écarts : elle doit rester vide.
const officielles = (deb, fin) => page => page.evaluate(async lot => {
  const out = [];
  for (const { c, f, prodVar } of lot) {
    let ev = null, err = '';
    try { await TMImport.creer(f); drawProject(); saveToHistory(); autoSaveImmediately(); ev = TMSerie.evaluerCarte({ json: lastAutoSave }); } catch (e) { err = String(e && e.message); }
    if (!ev) { out.push(c.titre + ' : ERREUR ' + err); continue; }
    const d = [], j = o => JSON.stringify(Object.keys(o || {}).sort().filter(k => o[k]).map(k => [k, o[k]])), s = a => (a || []).map(x => x.replace('_resource', '')).filter(x => x !== 'here').sort().join(',');
    ['production', 'pv', 'parametres', 'ressources', 'tuiles'].forEach(k => { if (!!ev.f[k] !== !!c.f[k]) d.push(k + ' ' + !!ev.f[k] + '≠' + !!c.f[k]); });
    if (j(ev.params) !== j(c.params)) d.push('paramètres ' + j(ev.params) + '≠' + j(c.params));
    if (!prodVar && j(ev.prodNet) !== j(c.prodNet)) d.push('production ' + j(ev.prodNet) + '≠' + j(c.prodNet));
    if (!!ev.pioche !== !!c.pioche) d.push('pioche ' + ev.pioche + '≠' + c.pioche);
    if ((ev.pvFixe || 0) !== (c.pvFixe || 0)) d.push('PV ' + ev.pvFixe + '≠' + c.pvFixe);
    ['ville', 'speciale', 'foret'].forEach(k => { if (!!ev[k] !== !!c[k]) d.push(k + ' ' + ev[k] + '≠' + c[k]); });
    if (s(ev.pose) !== s(c.pose)) d.push('ressource posée ' + s(ev.pose) + '≠' + s(c.pose));
    if (s(ev.retire) !== s(c.retire)) d.push('retrait ' + s(ev.retire) + '≠' + s(c.retire));
    if (d.length) out.push(c.titre + ' : ' + d.join(' ; '));
  }
  return { cartes: lot.length, ecarts: out };
}, LUES.slice(deb, fin).map(c => { const f = fiche(c), prodVar = f.prodVar; delete f.prodVar; return { c, f, prodVar }; }));

const B = { otherPlayer: false, marker: '', production: false, yellowOutline: false };
const I = (icon, o) => Object.assign({ type: 'icon', icon, value: '' }, B, o || {}), N = v => Object.assign({ type: 'number', icon: '', value: String(v) }, B), S = (v, o) => Object.assign({ type: 'symbol', icon: '', value: v }, B, o || {});
const FICHE = { cardFound: true, language: 'fr', cardType: 'green', layout: 'normal', cost: 12, title: { source: '', fr: 'Essai', coherent: true, short: '', reason: '', shortFlavor: '' }, tags: ['building'], requirement: null, vp: { kind: 'fixed', value: 2, per: 1, resource: '' }, effectAction: null,
  description: { source: '', fr: 'Diminuez votre production d’énergie de 2. Gagnez 3 aciers.' }, flavor: { source: '', fr: '' }, artPrompt: 'x', artBox: null, ignored: [], uncertain: [],
  body: [{ zone: 'body', items: [S('-', { production: true }), I('resources/power', { production: true }), I('resources/power', { production: true })] }, { zone: 'body', items: [N(3), I('resources/steel'), I('resources/card'), I('resources/card'), I('globalparameters/temperature'), I('tiles/ocean'), I('resources/TR')] }] };

module.exports = [
  // 751, 765 : les nouvelles règles sont dans la charte ; une charte modifiée par l'auteur les reçoit une fois, sans rien perdre de son texte.
  { nom: 'charte-article-et-couleurs', page: async () => {
    const C = TMCharte, out = {}, o = C.ORIGINE;
    out.article = /- Un article au début \(Le, La, Les\) seulement quand le titre sonne mieux avec lui : « Le Monolithe »\. Sinon, pas d’article : « Moulin à carbone », « Dunes »\./.test(o.titre);
    out.debut = o.image.includes('Début de partie : Mars n’est pas encore transformée, sans verdure ni océan. Le décor varie : nuit, aube froide, coucher de soleil bleu, glace, roche sombre, intérieur d’une base, orbite. Le sol rouge est une possibilité parmi d’autres, jamais un réflexe.');
    out.couleurs = o.image.includes('Les couleurs varient d’une image à l’autre : sur 4 images, 4 couleurs dominantes différentes, et une seule au plus tire vers l’orange ou le rouge.');
    out.plusDeSolRouge = !/sol rouge et dômes/.test(o.image); out.regleHorsCharte = typeof REGLE_ARTICLE; out.articleGarde = ['Le Monolithe', 'Les dunes', 'Moulin à carbone'].map(t => sansArticle(t));
    // Une charte modifiée AVANT cette version : la phrase remplacée et les deux règles ajoutées, le texte de l'auteur gardé.
    localStorage.setItem('tm_charte', JSON.stringify({ image: '- Ma règle à moi.\nDébut de partie : sol rouge et dômes.\n- Autre règle.', titre: '- Titres courts.' })); localStorage.removeItem('tm_charte_v'); C.mettreAJour();
    const m = C.tout(); out.migree = { image: m.image.split('\n').map(l => l.slice(0, 46)), titre: m.titre.split('\n').map(l => l.slice(0, 46)), version: localStorage.getItem('tm_charte_v') };
    C.mettreAJour(); out.uneSeuleFois = JSON.stringify(C.tout()) === JSON.stringify(m); C.origine();
    out.consigneCouleurs = [TMCouleurs.consigne(4)]; localStorage.setItem('tm_couleurs_recentes', JSON.stringify(['orange ou rouge', 'orange ou rouge', 'bleu'])); out.consigneCouleurs.push(TMCouleurs.consigne(4), TMCouleurs.consigne(1));
    out.familles = [0, 30, 60, 120, 180, 230, 300, 350].map(h => TMCouleurs.famille(h)); localStorage.removeItem('tm_couleurs_recentes');
    out.envoyee = [TMCharte.pour(['titre']).includes('Le Monolithe'), TMCharte.pour(['image']).includes('jamais un réflexe')];
    return out;
  } },
  // 752, 754 : les goûts de titre et d'ambiance servent aux AUTRES cartes ; retirer un pouce d'image remet le style dans son état d'avant.
  { nom: 'pouces-pour-toutes-les-cartes', page: async () => {
    const P = TMPouces, out = {};
    P.poser({ k: 't', c: 'Le Monolithe' }, 1, 'carteA'); P.poser({ k: 't', c: 'Usine triste' }, -1, 'carteA'); P.poser({ k: 'f', c: 'Le vent n’oublie rien.' }, 1, 'carteA');
    out.goutsAutreCarte = [P.gouts(['t'], 'carteB'), P.gouts(['f'], 'carteB')]; out.pasLaSienne = P.gouts(['t'], 'carteA'); out.dansLaConsigne = /Le Monolithe/.test(P.consigne(['t'], 'carteB'));
    P.poser({ k: 'i', c: 'idée 1', s: 'Style carte Magic (fantasy peinte)' }, 1, 'carteA'); P.poser({ k: 'i', c: 'idée 2', s: 'Style carte Magic (fantasy peinte)' }, 1, 'carteB'); out.aime = P.etatStyle(TMAssist.img.STYLES[1][2]);
    P.poser({ k: 'i', c: 'idée 1', s: 'Style carte Magic (fantasy peinte)' }, 0, 'carteA'); out.encoreAimeParLAutre = P.etatStyle(TMAssist.img.STYLES[1][2]);
    P.poser({ k: 'i', c: 'idée 2', s: 'Style carte Magic (fantasy peinte)' }, 0, 'carteB'); out.plusRien = P.etatStyle(TMAssist.img.STYLES[1][2]);
    P.poser({ k: 'i', c: 'idée 3', s: 'Dessin animé jaune façon Simpsons' }, -1, 'carteA'); out.refuse = P.etatStyle(TMAssist.img.STYLES[2][2]); P.poser({ k: 'i', c: 'idée 3', s: 'Dessin animé jaune façon Simpsons' }, 0, 'carteA'); out.refusAnnule = P.etatStyle(TMAssist.img.STYLES[2][2]);
    return out;
  } },
  // 756 : une carte morte ne bloque plus la note : alerte orange, « Ignorer » et « Rétablir ».
  { nom: 'carte-morte-alerte-ignorable', noeud: async page => {
    await preparer(page); const out = {};
    await page.evaluate(() => { localStorage.removeItem('tm_alertes_ignorees'); TMSerie.ouvrir(); }); await page.waitForTimeout(300);
    await poser(page, 'VCT', c => true);
    await page.evaluate(() => { const s = TMSerie.etat(), m = Object.assign({}, s.cartes[0], { titre: 'Alliance impossible', serie: 'A', num: 999, idCarte: 'morte', cle: 'morte' }); O.K.lireTextes(m, { effets: ['Gagnez 1 point d’influence.'], prerequis: 'Vous devez être chef de 2 partis' }); s.cartes.push(m); TMSerie.choisirFourchette(''); });
    await page.waitForTimeout(300); out.sansTurmoil = await bandeau(page);
    out.bouton = await page.evaluate(() => { const b = document.querySelector('[data-sr-liste="mortes"]'); return b ? b.innerText.trim() : null; });
    if (out.bouton) { await page.click('[data-sr-liste="mortes"]'); await page.waitForTimeout(200); out.liste = await page.evaluate(() => [...document.querySelectorAll('[data-sr-ignorer]')].length);
      await page.click('[data-sr-ignorer]'); await page.waitForTimeout(300); out.apresIgnorer = await bandeau(page); out.retablir = await page.evaluate(() => document.querySelectorAll('[data-sr-retablir]').length);
      if (out.retablir) { await page.click('[data-sr-retablir]'); await page.waitForTimeout(300); out.apresRetablir = await page.evaluate(() => { const b = document.querySelector('[data-sr-liste="mortes"]'); return b ? b.innerText.trim() : null; }); } }
    return out;
  } },
  // 759, 760 : cartes officielles construites sur le site, en quatre paquets.
  { nom: 'officielles-relues-1', noeud: officielles(0, 107) },
  { nom: 'officielles-relues-2', noeud: officielles(107, 214) },
  { nom: 'officielles-relues-3', noeud: officielles(214, 321) },
  { nom: 'officielles-relues-4', noeud: officielles(321, 999) },
  // 761 : icônes et texte différents : alertes nettes seulement, silence dans le doute, « Ignorer » qui tient tant que rien ne change.
  { nom: 'icones-et-texte-differents', noeud: page => page.evaluate(async f => {
    await TMImport.creer(f); await T.pause(300); const out = {}, E = TMErgo;
    const ro = Object.values(aLayers).find(l => l.type === 'text' && /production/.test(l.data || '')), id = Object.keys(aLayers).find(k => aLayers[k] === ro), essai = t => { T.ecrire(id, t); return E.iconesTexte().map(a => a.texte); };
    out.accord = essai('Diminuez votre production d’énergie de 2. Gagnez 3 aciers. Piochez 2 cartes. Augmentez la température de 1. Placez 1 tuile Océan. Augmentez votre NT de 1.');
    out.production = essai('Diminuez votre production d’énergie de 3. Gagnez 3 aciers. Piochez 2 cartes.');
    out.plusieurs = essai('Diminuez votre production d’énergie de 2. Gagnez 4 aciers. Piochez 3 cartes. Augmentez la température de 2. Placez 2 tuiles Océan. Augmentez votre NT de 2.');
    out.groupe = essai('Diminuez vos productions de plantes et d’énergie de 1 chacune. Gagnez 2 aciers et 1 titane.');
    out.majuscules = essai('Diminuez votre production d’énergie de 1 SUR UNE AUTRE CARTE. Gagnez 4 aciers par badge Terre.');
    const a = essai('Diminuez votre production d’énergie de 3. Gagnez 3 aciers.'), al = E.iconesTexte(), carte = E.iconesTexteCle();
    al.forEach(x => TMIgnore.ignorer(carte, x.sig)); out.ignoree = [a.length, E.iconesTexte().filter(x => !TMIgnore.est(carte, x.sig)).length];
    T.ecrire(id, 'Diminuez votre production d’énergie de 4. Gagnez 3 aciers.'); out.revientSiLeTexteChange = E.iconesTexte().filter(x => !TMIgnore.est(carte, x.sig)).length;
    TMIgnore.retablir(carte, null); return out;
  }, FICHE) },
  // 763, 764 : la liste à droite de la carte reste ouverte après un clic sur une proposition ; sous chaque brouillon d'image, un bouton pour
  // l'améliorer : la version finie prend la place du brouillon (case et carte), retour au brouillon possible sans rien payer.
  { nom: 'propositions-liste-ouverte-et-amelioration', noeud: async page => {
    await page.setViewportSize({ width: 2400, height: 1000 }); const out = {}; let nImg = 0;
    const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 60; c.height = 40; c.getContext('2d').fillRect(0, 0, 60, 40); return c.toDataURL('image/png').split(',')[1]; });
    await page.route(/^https:\/\/(api\.anthropic\.com|api\.openai\.com)\//, async r => {
      const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, q = r.request(); if (q.method() === 'OPTIONS') return r.fulfill({ status: 200, headers: h });
      const rend = o => r.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify(o) }).catch(() => {});
      if (/openai/.test(q.url())) { nImg++; return rend({ data: [{ b64_json: png }] }); }
      const c = JSON.parse(q.postData()), cle = Object.keys(c.output_config.format.schema.properties)[0], L = f => Array.from({ length: 4 }, (x, i) => f(i));
      const o = cle === 'titles' ? { titles: L(i => ({ title: 'Titre ' + i, idea: '', angle: '' })) } : cle === 'flavors' ? { flavors: L(i => ({ text: 'Une ambiance assez longue pour tenir sur la carte ' + i + '.', tone: 'sérieux', angle: '' })), effectIdeas: [] }
        : { ideas: L(i => ({ fr: 'idée ' + i, prompt: 'scene ' + i, style: 'Style ' + i, styleConsigne: 'oil' })) };
      return rend({ content: [{ type: 'text', text: JSON.stringify(o) }], usage: { input_tokens: 10, output_tokens: 10 }, model: c.model, stop_reason: 'end_turn' });
    });
    await page.evaluate(async f => { localStorage.setItem('tm_import_key', 'cle-de-test-claude'); localStorage.setItem('tm_openai_key', 'cle-de-test-openai'); hideStart(); TMImport.creer(f); await T.pause(400); T.deselectionner(); }, FICHE); await page.waitForTimeout(700);
    const pret = k => page.waitForFunction(k => !TMAssist.rapide.occupe(k) && document.querySelectorAll('[data-zr="poser"]:not([disabled])').length >= 4, k, { timeout: 20000 });
    const ouverte = () => page.evaluate(() => [...document.querySelectorAll('[data-zr="poser"]')].filter(b => b.offsetWidth).length);
    await page.click('.zr-bloc > [data-zr="t"]'); await pret('t'); await page.click('[data-zr="poser"] >> nth=1'); await page.waitForTimeout(300);
    out.titre = { pose: await page.evaluate(() => TMErgo.cardTexts().title), listeEncoreOuverte: await ouverte() };
    await page.click('[data-zr="poser"] >> nth=2'); await page.waitForTimeout(300); out.titre.deuxieme = await page.evaluate(() => TMErgo.cardTexts().title);
    await page.click('[data-zr="fermer"] >> visible=true'); await page.waitForTimeout(200); out.fermeeParLaCroix = await ouverte();
    await page.click('.zr-bloc > [data-zr="i"]'); await pret('i'); await page.waitForTimeout(400);
    out.images = { brouillons: nImg, boutons: await page.evaluate(() => [...document.querySelectorAll('.zr-amel button')].map(b => b.textContent.replace(/\s*[≈(].*/, '').trim())) };
    await page.click('[data-zr="poser"] >> nth=0'); await page.waitForTimeout(500); out.images.listeEncoreOuverte = await ouverte();
    await page.click('[data-zr="aff-prop"] >> nth=0'); await page.waitForFunction(() => document.querySelector('[data-zr="ech-prop"]'), null, { timeout: 20000 }); await page.waitForTimeout(400);
    out.images.apresAmelioration = { demandes: nImg, boutons: await page.evaluate(() => [...document.querySelectorAll('.zr-amel button')].map(b => b.textContent.replace(/\s*[≈(].*/, '').trim())), cases: await ouverte() };
    await page.click('[data-zr="ech-prop"]'); await page.waitForTimeout(400); out.images.retourAuBrouillon = { demandes: nImg, bouton: await page.evaluate(() => document.querySelector('.zr-amel button').textContent.trim()) };
    return out;
  } },
  // 766 : un micro sur « La scène (facultatif) » et le nom des éléments du croquis, le thème d'une série à générer, les textes de « Ma charte ».
  { nom: 'micros-ajoutes', page: async () => { const lire = f => fetch(f).then(r => r.text()); const [c, s, p] = await Promise.all(['js/croquis.js', 'js/serie-generation.js', 'js/charte-page.js'].map(lire)); return { scene: /id="crq-msg-mic"/.test(c), exemple: /nuit froide, lumière bleue des projecteurs/.test(c) && !/désert martien au coucher du soleil/.test(c), element: /crq-nom-mic/.test(c), theme: /sg-theme-mic/.test(s), charte: /data-charte-mic/.test(p) }; } },
  // 762 : tuile spéciale et tuile « ? » à 3 M€.
  { nom: 'tuile-speciale-a-3', page: async () => { const out = {}; for (const t of ['tiles/special', 'tiles/any_tile', 'tiles/city']) { await T.demarrer('green_normal'); T.clic(t); T.deselectionner(); const c = T.equilibrage().calcul; out[t] = c && c.lines ? c.lines.map(l => [l.label, l.v]) : Object.keys(c || {}); } return out; } },
  // 767 : le « − » collé à un chiffre est court, épais et proche du chiffre ; seul devant une icône, « + » ou dans une boîte de production, il ne change pas.
  { nom: 'moins-colle-au-chiffre', image: true, page: async () => {
    await T.demarrer('green_normal'); const out = {}, mk = (cle, x, y, sm) => { const o = T.deposer(cle, x, y), l = aLayers[o]; Object.assign(l._sm, sm); const cx = l.x + l.width / 2; l.width = Math.max(4, Math.round(TMErgo.smParts(l, l.height).w)); l.x = Math.round(cx - l.width / 2); return l; };
    const dire = l => TMErgo.smParts(l, 60).parts.filter(p => p.k === 'sgn' || p.k === 'txt').map(p => p.k === 'sgn' ? ['signe', Math.round(p.w * 10) / 10, p.t ? Math.round(p.t * 10) / 10 : 'fin'] : ['chiffre', Math.round(p.x * 10) / 10]);
    out.moins5 = dire(mk('resources/plant', 250, 830, { n: 5, neg: true })); out.moins1 = dire(mk('resources/plant', 560, 830, { n: 1, neg: true }));
    out.plus5 = dire(mk('resources/steel', 250, 930, { n: 5, pos: true })); out.moinsX = dire(mk('resources/steel', 560, 930, { n: 1, neg: true, x: 'X' }));
    drawProject(); T.deselectionner(); return out;
  } },
];
