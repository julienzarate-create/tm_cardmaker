// Points 493 à 502 (26 décembre 2026) : chemin du dossier, sauvegarde de la page, police du titre, journal d'apprentissage, règles apprises, touches.
'use strict';
const path = require('path');
const { serie } = require('./80-optimiser.js').outils;

// Une carte verte prête, enregistrée dans « Mes cartes ».
const CARTE = async titre => {
  await T.demarrer('green_normal', { vp: true }); hideStart(); T.clic('resources/plant'); T.clic('tiles/city'); T.deselectionner(); T.clic('tags/science'); TMErgo.applyTitle(titre); T.deselectionner();
  drawProject(); saveToHistory(); autoSaveImmediately(); await TMCartes.enregistrer(true); await T.pause(400); await TMApprentissage.ecrire();
};
const texte = f => new TextDecoder().decode(f.octets);   // utilisé dans la page
const attendreFiche = async page => { for (let i = 0; i < 60; i++) { if (await page.evaluate(async () => { const f = (await TMApprentissage.toutes()).filter(x => x.id === TMCartes.courante())[0]; return !!(f && f.fin); })) return; await page.waitForTimeout(200); } throw new Error('carte jamais notée comme validée'); };

module.exports = [
  // 494, 497 : « Enregistrer » ferme Paramètres ; plus de bouton jaune, « Valider la carte » reste vert. 495, 496 : un seul chemin, montré aux deux endroits.
  { nom: 'parametres-chemin-et-boutons', noeud: async page => {
    const out = {}; await page.evaluate(CARTE, 'Dossier');
    await page.evaluate(() => { openSettings(); });
    await page.evaluate(() => { const i = document.getElementById('chemin-dossier'); i.value = 'C:\\Cartes\\TM'; i.dispatchEvent(new Event('change', { bubbles: true })); });
    out.chemin = await page.evaluate(() => [localStorage.getItem('tm_chemin_dossier'), TMNum.cheminTexte('TM'), TMNum.cheminTexte('Autre')]);
    out.ouvertAvant = await page.evaluate(() => !document.getElementById('settings-modal').classList.contains('hidden') && document.getElementById('key-save').getClientRects().length >= 0);
    await page.evaluate(() => document.getElementById('key-save').click()); out.visibleApres = await page.evaluate(() => { const b = document.getElementById('key-save'); return b.getClientRects().length > 0; });
    out.fonds = await page.evaluate(() => { const f = id => { const c = getComputedStyle(document.getElementById(id)); return c.backgroundImage + c.backgroundColor + c.color; }; const g = f('btn-export-raw'); return { image: f('btn-export-image') === g, deux: f('btn-export-deux') === g, validerDifferent: f('btn-valider-carte') !== g }; });
    return out;
  } },
  // 499 : le bouton écrit tout, l'heure s'affiche, une carte pas encore écrite prévient à la fermeture.
  { nom: 'sauvegarde-de-la-page', noeud: async page => {
    const out = {}; await page.evaluate(CARTE, 'Sauvegarde');
    await page.evaluate(() => { TMErgo.applyTitle('Sauvegarde deux'); drawProject(); saveToHistory(); }); out.attente = await page.evaluate(() => { TMSauvegarde.maj(); return !!TMSauvegarde.manque(); });
    await page.evaluate(() => document.getElementById('btn-sauver-page').click()); await page.waitForFunction(() => /Tout est enregistré à \d\d:\d\d/.test(document.getElementById('sauve-etat').textContent));
    out.manque = await page.evaluate(() => !!TMSauvegarde.manque()); out.titre = await page.evaluate(async () => (await TMCartes.lire(TMCartes.courante())).titre); return out;
  } },
  // 502 : police du titre, gardée dans le RAW et retrouvée sur un navigateur qui ne la connaît pas.
  { nom: 'police-du-titre', image: true, noeud: async page => {
    const out = {}; await page.evaluate(CARTE, 'Été à Noël');
    await page.evaluate(async () => { const l = aLayers[TMErgo.roles().title], v = [...new DOMParser().parseFromString('<select>' + TMPolices.options(l.font) + '</select>', 'text/html').querySelectorAll('option')]; window.__opt = v.map(o => o.textContent); TMPolices.choix(v.filter(o => /SpaceX/.test(o.textContent))[0].value, l); await TMPolices.pretes(); await document.fonts.ready; T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately(); });
    out.options = await page.evaluate(() => window.__opt); await page.waitForTimeout(400); out.police = await page.evaluate(() => { drawProject(); return aLayers[TMErgo.roles().title].font; });
    // Une police à soi, ajoutée depuis l'ordinateur (dans le RAW : voir 50-sauvegardes, « police-du-titre »).
    out.ajout = await page.evaluate(async b => {
      TMDialogue.confirmer = t => { window.__licence = /licence/.test(t); return Promise.resolve(true); }; await TMPolices.recevoir(new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], 'Ma_Police.woff2'));
      const s = document.createElement('select'); s.innerHTML = TMPolices.options('Prototype'); return [window.__licence, [...s.options].map(x => x.textContent), !!document.querySelector('#polices-liste [data-police^="police-"]')];
    }, require('fs').readFileSync(path.join(__dirname, '..', '..', 'fonts', 'RobotoCondensed-Bold.woff2')).toString('base64'));
    return out;
  } },
  // 500 : les trois états, les différences en clair, les gestes ; jamais ce qui est tapé dans un champ de clé.
  { nom: 'journal-d-apprentissage', noeud: async page => {
    const out = {}; await page.evaluate(CARTE, 'Énergie solaire');
    await page.keyboard.press('Alt+p'); await page.waitForTimeout(500);
    await page.evaluate(() => { aLayers[T.trouver('tiles/city')].y += 12; aLayers[TMErgo.roles().title].y += 4; drawProject(); saveToHistory(); });
    await page.evaluate(() => { openSettings(); document.querySelectorAll('#settings-modal input[type=password]').forEach(i => { let p = i; while (p && p !== document.body) { if (p.style.display === 'none') p.style.display = ''; p = p.parentElement; } }); });
    const cles = await page.$$('#settings-modal input[type=password]'); out.clesTapees = 0; for (const c of cles) if (await c.isVisible()) { out.clesTapees++; await c.click(); await page.keyboard.type('sk-SECRET-123'); await page.keyboard.press('Tab'); }
    await page.evaluate(() => { document.querySelectorAll('#settings-modal input[type=password]').forEach(i => { i.value = ''; }); closeSettings(); });
    out.apercu = await page.evaluate(async () => { await TMApprentissage.apercu(); const o = document.querySelector('.appr-apercu'), r = [o.querySelectorAll('.appr-vue i').length, [...o.querySelectorAll('li')].map(x => x.textContent)]; document.getElementById('appr-apercu-close').click(); return r; });
    await page.keyboard.press('Alt+v'); await attendreFiche(page);
    Object.assign(out, await page.evaluate(async lire => {
      const t = new Function('f', 'return (' + lire + ')(f)'), z = await TMApprentissage.fabriquer(), j = JSON.parse(t(z.fichiers[1])), c = j.cartes.filter(x => x.fin)[0], tout = z.fichiers.filter(f => /txt|json/.test(f.nom)).map(t).join('\n');
      return { fichiers: z.fichiers.map(f => f.nom).sort(), clePresente: /SECRET/.test(tout), differences: c.differences.map(d => d.phrase), gestes: c.gestes.filter(g => /Alt/.test(g.detail)).map(g => g.quoi + ' ' + g.detail), etats: Object.keys(c.etats), reglages: [c.reglages.prixAuto, c.reglages.aimant], resume: /ACTIONS LES PLUS FRÉQUENTES SUR 1 CARTE/.test(tout), info: document.getElementById('appr-info').textContent };
    }, texte.toString()));
    // Briefing proposé à la dixième carte, repoussé par « Plus tard ».
    out.briefing = await page.evaluate(() => { localStorage.setItem('tm_apprentissage', JSON.stringify({ validees: 10, rappel: 10 })); TMApprentissage.maj(); const b = document.getElementById('briefing-pret'), r = [b.innerText.split('\n').filter(Boolean)]; b.querySelector('[data-br="non"]').click(); r.push(!!document.getElementById('briefing-pret'), TMApprentissage.compteur()); return r; });
    return out;
  } },
  // 501 : une cause nette est proposée, le bruit ne l'est pas ; la règle s'applique, se recale et s'arrête.
  { nom: 'regles-apprises', noeud: async page => {
    const out = {};
    out.recherche = await page.evaluate(() => {
      const car = (n, plus) => Object.assign({ titre: n, effet: 0, description: 2, ambiance: 1, icones: 2, type: 'green', pv: 'oui', prerequis: 'non' }, plus), t = c => { const r = TMRegles.chercher(c); return r && [TMRegles.phrase(Object.assign({ cible: 'titre.y' }, r)), r.justes, r.sur]; }, L = [8, 10, 12, 14, 16, 22, 24, 26, 28, 30, 25, 9];
      return { peu: t(L.slice(0, 9).map(n => ({ car: car(n), c: n > 20 ? 8 : 0 }))), titreLong: t(L.map(n => ({ car: car(n), c: n > 20 ? 8 : 0 }))), pente: t(L.map(n => ({ car: car(n), c: n > 16 ? (n - 16) * 1 : 0 }))), partout: t(L.map((n, i) => ({ car: car(n), c: -5 + i % 2 }))), type: t(L.map((n, i) => ({ car: car(n, { type: i % 2 ? 'blue' : 'green' }), c: i % 2 ? 6 : 0 }))),
        bruit: t(L.map((n, i) => ({ car: car(n), c: [9, -7, 3, 0, -12, 5, 0, 8, -3, 11, -6, 2][i] }))), rien: t(L.map(n => ({ car: car(n), c: 0 }))) };
    });
    // Neuf cartes déjà apprises, la dixième pour de vrai : la règle est proposée.
    await page.evaluate(() => { localStorage.setItem('tm_regles_apprises', JSON.stringify({ regles: [], cas: Array.from({ length: 9 }, (_, i) => ({ id: 'x' + i, car: { titre: 10 + i, effet: 0, description: 2, ambiance: 1, icones: 2, type: 'green', pv: 'oui', prerequis: 'non' }, c: { 'titre.y': 6 } })), poses: {} })); });
    await page.reload(); await page.waitForFunction(() => window.TMRegles && window.TMErgo); await page.addScriptTag({ path: path.join(__dirname, '..', 'outils', 'aide-page.js') }); await page.waitForTimeout(500);
    const carte = async (titre, corriger) => {
      await page.evaluate(CARTE, titre); await page.evaluate(() => { TMErgo.optimiserPlace(); }); await page.evaluate(() => TMApprentissage.ecrire());
      const y = await page.evaluate(() => aLayers[TMErgo.roles().title].y); await page.evaluate(d => { if (d) { aLayers[TMErgo.roles().title].y += d; drawProject(); saveToHistory(); } }, corriger); await page.evaluate(() => TMSeries.basculerValide()); await attendreFiche(page); await page.evaluate(() => TMApprentissage.ecrire()); return y;
    };
    const y0 = await carte('Rocher dix', 6); out.proposition = await page.evaluate(() => document.querySelector('#regle-proposee span').textContent); out.sansAccord = await page.evaluate(() => TMRegles.liste().length);
    await page.click('[data-re="active"]'); out.applique = await carte('Rocher onze', 0) - y0; out.suivi1 = await page.evaluate(() => TMRegles.bilan());
    for (let i = 0; i < 3; i++) await carte('Rocher bleu ' + i, -3); out.recalee = await page.evaluate(() => TMRegles.bilan()); out.nouvelle = await carte('Rocher gris', 0) - y0;
    for (let i = 0; i < 3; i++) await carte('Rocher brun ' + i, -3); out.arretee = await page.evaluate(() => TMRegles.bilan()); out.plusRien = await carte('Rocher fin', 0) - y0;
    out.reglages = await page.evaluate(() => [...document.querySelectorAll('#regles-section button')].map(b => b.textContent)); return out;
  } },
  // 501 : carte suivante au clavier ; « Cartes sûres d'abord » met la carte à confirmer à la fin.
  { nom: 'touches-et-cartes-sures', noeud: async page => {
    const out = {}; await serie(page); for (const [n, t] of [[1, 'Un'], [2, 'Deux'], [3, 'Trois']]) {
      await page.evaluate(([n, t]) => T.demarrer('green_normal').then(() => { hideStart(); T.clic('resources/steel'); TMErgo.applyTitle(t); TMNum.depuisSauvegarde({ serie: 'B', num: n }); T.deselectionner(); drawProject(); saveToHistory(); autoSaveImmediately(); return TMCartes.enregistrer(true); }), [n, t]); await page.waitForTimeout(300);
      if (n === 2) await page.evaluate(() => TMCartes.marquer({ aConfirmer: true }));
    }
    const num = () => page.evaluate(() => TMNum.etat().num), ouvrir = n => page.evaluate(async n => { await TMSeries.construire(TMSeries.cartesVue().filter(c => c.num === n)[0].id); hideStart(); }, n), touche = async (k, n) => { await page.keyboard.press(k); if (n) await page.waitForFunction(n => TMNum.etat().num === n && !TMSeries.ouvertureEnCours(), n, { timeout: 15000 }); else await page.waitForTimeout(600); };
    await page.waitForFunction(() => TMSeries.cartesVue().length === 3); out.bande = await page.evaluate(() => TMSeries.cartesVue().map(c => [c.num, !!c.aConfirmer]));
    await ouvrir(1); await touche('Alt+n', 2); out.dansLOrdre = await num();
    await page.evaluate(() => { const c = document.getElementById('optim-sures'); c.click(); return localStorage.getItem('tm_sures_dabord'); }); await ouvrir(1); await touche('Alt+n', 3); out.sureDabord = await num();
    await page.evaluate(() => openSettings()); await touche('Alt+n'); out.fenetreOuverte = await num(); return out;
  } }
];
