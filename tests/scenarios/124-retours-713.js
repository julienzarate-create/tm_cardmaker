// Points 713 et 714 (31 décembre 2026) : ton des textes d'ambiance choisi dans Paramètres, 10 titres et 10 textes d'ambiance par demande dans
// l'onglet Écriture. AUCUN appel réel.
'use strict';
const { CARTE_TEST, poserIA, serie } = require('./80-optimiser.js').outils;
const ligneTon = t => (/TON (IMPOSÉ|DES TEXTES)[^\n]*/.exec(t) || ['aucun ton'])[0];
const choisir = async (page, ton) => { await page.evaluate(() => { openSettings(); switchSettingsTab('optim'); }); await page.evaluate(v => { const h = TMTon.HUMOURS.some(x => x[0] === v), c = document.getElementById('optim-ton-choix'), s = document.getElementById('optim-ton-humour'); c.value = h ? 'humour' : v; c.dispatchEvent(new Event('change')); if (h) { s.value = v; s.dispatchEvent(new Event('change')); } }, ton); await page.evaluate(() => closeSettings()); };

module.exports = [
  { nom: 'ecriture-dix-propositions-et-ton', noeud: async page => {
    const demandes = [], out = {};
    await page.route(/^https:\/\/api\.anthropic\.com\//, r => {
      const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, q = r.request(); if (q.method() === 'OPTIONS') return r.fulfill({ status: 200, headers: h });
      const c = JSON.parse(q.postData()), t = c.messages[0].content[0].text, n = demandes.push(t), nb = Number(/Propose exactement (\d+)/.exec(t)[1]), L = f => Array.from({ length: nb }, (x, i) => f(n + '-' + i));
      const o = /"titles"/.test(JSON.stringify(c.output_config.format.schema)) ? { titles: L(i => ({ title: 'Titre ' + i, flavor: 'Ambiance ' + i, idea: '', angle: '', reference: false })) } : { flavors: L(i => ({ text: 'Texte ' + i, tone: 'sérieux', angle: '' })), effectIdeas: [] };
      return r.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(o) }], usage: { input_tokens: 1000, output_tokens: 100 * nb }, model: c.model, stop_reason: 'end_turn' }) });
    });
    await page.evaluate(async () => {
      localStorage.setItem('tm_import_key', 'cle-de-test-claude');
      // Des dépenses d'avant (demandes de 4, sans nombre noté) ne comptent plus dans le prix affiché.
      TMCost.noter('titres', 0.001, 1, { m: 'claude-opus-5-6', j: [10, 10, 0, 0] });
      await T.demarrer('green_normal'); hideStart(); T.clic('resources/plant'); T.deselectionner(); TMAssist.setTab('wri');
    });
    const boutons = () => page.evaluate(() => ['as-gen-t', 'as-gen-t1', 'as-gen-f', 'as-gen-f1'].map(i => document.getElementById(i).textContent));
    const demander = async sel => { await page.click(sel); await page.waitForFunction(() => /^(Fait|Mis)/.test((document.getElementById('as-wst') || {}).textContent || ''), null, { timeout: 8000 }); const t = demandes[demandes.length - 1]; return [/Propose exactement \d+[^,.:]*/.exec(t)[0], ligneTon(t)]; };
    out.avant = await boutons(); out.dOffice = await page.evaluate(() => { openSettings(); const v = document.getElementById('optim-ton-choix').value; closeSettings(); return v; });
    out.titres = await demander('#as-gen-t'); out.repartition = demandes[0].match(/^- (\d+) ×/gm);
    out.ambiances = await demander('#as-gen-f'); out.liste = await page.evaluate(() => [TMAssist.state.W.titles.length, TMAssist.state.W.flavors.length]);
    out.apres = await boutons();
    await choisir(page, 'cynique'); out.garde = await page.evaluate(() => localStorage.getItem('tm_ton_ambiance'));
    out.forceTitres = await demander('#as-gen-t'); out.forceAmbiances = await demander('#as-gen-f'); out.melangeEncore = /mélange les tons|MÉLANGE|autre ton/i.test(demandes[demandes.length - 1]);
    out.forceUn = await demander('#as-gen-f1'); out.unTitre = await demander('#as-gen-t1'); out.variantes = await demander('[data-var="f0"]');
    await page.fill('[data-cons="f"]', 'plutôt sérieux'); out.consigne = await demander('[data-regen="f"]');
    out.avisEtGenerateur = await page.evaluate(() => [TMSynthese.consigne(), TMBalance.buildSystemPrompt()].map(t => /TON IMPOSÉ/.test(t)));
    await choisir(page, ''); out.retour = [await page.evaluate(() => localStorage.getItem('tm_ton_ambiance')), await page.evaluate(() => /TON/.test(TMSynthese.consigne().replace(/BOUTON/g, '')) && /TON IMPOSÉ/.test(TMSynthese.consigne()))];
    if (process.env.PHOTO) { await page.setViewportSize({ width: 1920, height: 1080 }); await page.evaluate(() => { openSettings(); switchSettingsTab('optim'); }); await page.screenshot({ path: process.env.PHOTO + 'ton.png' }); await page.evaluate(() => closeSettings()); await page.waitForTimeout(500); await page.screenshot({ path: process.env.PHOTO + 'ecriture.png' }); }
    return out;
  } },
  // « Ajouter une carte et l'optimiser » : le ton part avec la préparation (toujours 4 propositions).
  { nom: 'ton-dans-l-optimisation', noeud: async page => {
    await poserIA(page); await serie(page); const vues = [];
    page.on('request', r => { if (/associations/.test(r.postData() || '') && /openai/.test(r.url())) { const t = JSON.parse(r.postData()).messages.map(m => typeof m.content === 'string' ? m.content : m.content.map(x => x.text || '').join('\n')).join('\n'); vues.push([(/propose exactement \d+ associations?/.exec(t) || [])[0], ligneTon(t).replace(/^.*?(TON )/, '$1'), /déjà dans le ton imposé/.test(t)]); } });
    await choisir(page, 'economique');
    const [choix] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-a="optimiser-ajout"]')]); await choix.setFiles(CARTE_TEST);
    await page.waitForFunction(() => { const s = TMOptim.etat(); return s && !s._occupe && s.associations.some(a => a.etat === 'prete'); }, null, { timeout: 20000 });
    return vues[0];
  } }
];
