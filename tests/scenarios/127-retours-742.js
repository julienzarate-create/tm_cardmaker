// Points 742 à 750 (31 décembre 2026) : 7 tuiles spéciales, charte de création envoyée à toutes les IA et modifiable dans Paramètres,
// styles d'image appris par les pouces, styles de jeux vidéo en deux versions. AUCUN appel réel.
'use strict';
const TUILES = ['sp_paradise_city', 'sp_suburbs', 'sp_pumping_hub', 'sp_dish', 'sp_industrial_metropolis', 'sp_mobile_biodome', 'sp_sedimentary_rocks'];

module.exports = [
  // 742 : les 7 fiches existent, dans « Tuiles spéciales », avec leur bonus ; posées, elles se dessinent.
  { nom: 'sept-tuiles-speciales', noeud: page => page.evaluate(async cles => {
    await T.demarrer('green_normal'); hideStart(); const out = {};
    out.fiches = cles.map(c => { const f = CATALOGUE.filter(x => x.src === c)[0]; return f ? [c, f.fr || f.nom || '', f.folder || '', JSON.stringify(f.adj || null)] : [c, 'ABSENTE']; });
    T.clic('tiles/sp_pumping_hub'); T.deselectionner(); return out;
  }, TUILES), image: true },
  // 743, 750 : la charte est la source commune ; modifiée, vidée ou trop longue, elle ne casse rien ; le bouton d'origine la remet.
  { nom: 'charte-source-commune', noeud: page => page.evaluate(async () => {
    await T.demarrer('green_normal'); hideStart(); T.clic('resources/plant'); TMErgo.applyTitle('Serre'); T.deselectionner(); localStorage.setItem('tm_import_key', 'cle-de-test');
    const out = {}, a = TMAssist.img, C = TMCharte, ct = TMErgo.cardTexts(), a1 = /CHARTE DE CRÉATION DE L’AUTEUR/;
    out.sections = C.SECTIONS.map(s => s[0]);
    out.partout = { titres: a1.test(a.sysTextes('t')), ambiances: a1.test(a.sysTextes('f')), images: a1.test(a.sysImages()), optimiser: a1.test(TMOptim.consigne), generateur: a1.test(TMGenerator.buildSystemPrompt()), avis: a1.test(TMSynthese.consigne()), clarte: a1.test(TMClarte.REGLES) };
    out.anciennesRetirees = ['REFERENCES_FR', 'TITRE_ICONIQUE', 'REGLE_AMBIANCE', 'IMAGE_UNIVERS', 'STYLES_ADULTES', 'IMAGE_QUI_RACONTE', 'IMAGE_VRAIS_NOMS'].filter(n => typeof window[n] !== 'undefined');
    out.gardees = [typeof REGLE_ARTICLE, typeof REGLE_COULEUR];
    C.ecrire('titre', 'MA RÈGLE À MOI : des titres en un seul mot.'); out.modifiee = [C.modifiee('titre'), /MA RÈGLE À MOI/.test(a.sysTextes('t')), /MA RÈGLE À MOI/.test(a.sysImages())];
    C.ecrire('titre', '   '); out.videe = [C.envoyee('titre') === '', a1.test(a.sysTextes('t'))];
    C.SECTIONS.forEach(s => C.ecrire(s[0], '')); out.toutVide = [C.pour(['image', 'titre']), typeof a.sysTextes('t'), a.iconicRule(4).length > 200];
    C.ecrire('image', 'x'.repeat(20000)); out.tropLongue = [C.envoyee('image').length <= C.MAX, C.lire('image').length];
    C.origine(); out.origine = [C.SECTIONS.some(s => C.modifiee(s[0])), C.lire('titre') === C.ORIGINE.titre, localStorage.getItem(C.LS)];
    out.controle = [/slop|dix autres cartes/i.test(C.controle('images')), /expression toute faite/.test(C.controle('textes')), a.iconicRule(4).includes(C.controle('images'))];
    return out;
  }) },
  // 750 : l'onglet « Ma charte » de Paramètres : on lit, on modifie, c'est gardé ; « Revenir à la version d'origine ».
  { nom: 'onglet-ma-charte', noeud: async page => {
    const out = {}; await page.setViewportSize({ width: 1920, height: 1080 });
    await page.evaluate(async () => { await T.demarrer('green_normal'); hideStart(); openSettings(); }); await page.click('#tab-charte'); await page.waitForTimeout(200);
    out.zones = await page.evaluate(() => [...document.querySelectorAll('#stab-charte textarea')].map(t => [t.id, t.value.length > 100]));
    await page.fill('#charte-texte-ambiance', 'Toujours une chute.'); await page.waitForTimeout(100);
    out.gardee = await page.evaluate(() => [TMCharte.lire('ambiance'), document.getElementById('charte-etat-ambiance').textContent, /Toujours une chute/.test(TMAssist.img.sysTextes('f'))]);
    await page.click('[data-charte-origine="ambiance"]'); await page.waitForTimeout(100);
    out.remise = await page.evaluate(() => [TMCharte.modifiee('ambiance'), document.getElementById('charte-texte-ambiance').value === TMCharte.ORIGINE.ambiance, document.getElementById('charte-etat-ambiance').textContent]);
    // Styles appris : rangés à la main, visibles, oubliés avec la croix.
    await page.selectOption('#styles-choix', 'mario2d'); await page.selectOption('#styles-liste', 'aime'); await page.click('#styles-ranger'); await page.waitForTimeout(100);
    out.range = await page.evaluate(() => [TMPouces.etatStyle('mario2d'), document.getElementById('styles-appris-section').textContent.includes('Façon Mario 2D')]);
    await page.click('[data-style-oublier="mario2d"]'); await page.waitForTimeout(100); out.oublie = await page.evaluate(() => TMPouces.etatStyle('mario2d'));
    return out;
  } },
  // 745 : vert = aimé partout ; 1er rouge = l'autre version ; 2e rouge = rare, jamais bloqué ; vert = de retour ; enfantins et jouets jamais au hasard.
  { nom: 'styles-appris-par-les-pouces', noeud: page => page.evaluate(async () => {
    await T.demarrer('green_normal'); hideStart(); const out = {}, P = TMPouces, S = TMAssist.img.STYLES, st = S.filter(s => s[2] === 'mario2d')[0], nom = st[0];
    out.mario2d = [nom, st[5], P.auHasard(st), !!st[6]]; out.deuxVersions = S.filter(s => /^jv/.test(s[5])).every(s => s[6] && s[6] !== s[1]);
    out.sansPersonnageNiLogo = S.filter(s => /^jv/.test(s[5])).filter(s => !/never the game’s own characters, title or logo/.test(P.consigneStyle(s, 1)) || !/never the game’s own characters/.test(P.consigneStyle(s, 2)) || !/never the game’s own characters/.test(TMAssist.img.styleText(s[2]))).map(s => s[2]);
    out.depart = [P.etatStyle('mario2d'), P.versionStyle('mario2d')];
    P.apprendre(nom, -1); out.rouge1 = [P.etatStyle('mario2d'), P.versionStyle('mario2d'), P.consigneStyle(st, P.versionStyle('mario2d')).indexOf(st[6]) === 0];
    // La version 2 est servie puis refusée à son tour.
    const o = JSON.parse(localStorage.getItem('tm_styles_appris')); o.mario2d.v = 2; localStorage.setItem('tm_styles_appris', JSON.stringify(o));
    P.apprendre(nom, -1); out.rouge2 = P.etatStyle('mario2d');
    let rare = 0, enDecouverte = 0; for (let i = 0; i < 400; i++) { const t = P.tirage(4, 'carte-x'); t.lots.forEach(l => l.forEach(s => { if (s[2] === 'mario2d') rare++; })); }
    out.rareMaisPasBloque = [rare > 0, rare < 200];
    P.apprendre(nom, 1); out.vert = P.etatStyle('mario2d');
    let aimes = 0; for (let i = 0; i < 30; i++) if (P.tirage(4, 'carte-y').lots.slice(0, 2).some(l => l.some(s => s[2] === 'mario2d'))) aimes++;
    out.aimeRevient = aimes === 30;
    // Deux lots aimés, deux découvertes.
    S.filter(s => P.auHasard(s)).slice(0, 12).forEach(s => P.apprendre(s[0], 1));
    const t = P.tirage(4, 'carte-z'); out.moitie = t.lots.map(l => l.every(s => P.etatStyle(s[2]) === 'aime'));
    // Un style enfantin ou jouet aimé ne revient jamais au hasard.
    const hors = S.filter(s => !P.auHasard(s)); hors.forEach(s => P.apprendre(s[0], 1)); let vuHors = 0;
    for (let i = 0; i < 200; i++) P.tirage(4, 'carte-w').lots.forEach(l => l.forEach(s => { if (!P.auHasard(s)) vuHors++; }));
    out.horsHasard = [hors.length > 0, vuHors]; out.listes = Object.keys(P.listesStyles());
    return out;
  }) }
];
