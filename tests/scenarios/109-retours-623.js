// Point 623 (27 décembre 2026) : propositions « iconiques » (références connues en France, une partie seulement) et images en plan A / plan B.
// AUCUN appel réel : Claude et OpenAI sont simulés.
'use strict';
const CLE_CLAUDE = 'cle-de-test-claude';

// OpenAI refuse toute description qui contient un vrai nom (« Elon ») ; toujours : il refuse tout. Rend les demandes, dans l'ordre.
async function ia(page, { claude = true, toujours = false } = {}) {
  const l = [];
  await page.evaluate(([c, k]) => { localStorage.setItem('tm_openai_key', 'cle-de-test-openai'); if (c) localStorage.setItem(TMImport.shared.lsKey, k); else localStorage.removeItem(TMImport.shared.lsKey); }, [claude, CLE_CLAUDE]);
  const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 364; c.height = 200; c.getContext('2d').fillRect(0, 0, 364, 200); return c.toDataURL().split(',')[1]; });
  const idee = { ideas: [{ fr: 'Homme d’affaires sur une voiture cubique', prompt: 'PLANB businessman on a cubic metal car, invented logo' }] };
  await page.route('https://api.openai.com/**', r => {
    const j = JSON.parse(r.request().postData());
    if (/chat\/completions/.test(r.request().url())) { l.push(['chatgpt', j.messages[1].content[0].text]); return r.fulfill({ json: { choices: [{ message: { content: JSON.stringify(idee) } }], usage: {} } }); }
    l.push(['image', j.prompt]);
    if (toujours || /Elon/.test(j.prompt)) return r.fulfill({ status: 400, json: { error: { message: 'Your request was rejected as a result of our safety system.', code: 'moderation_blocked' } } });
    return r.fulfill({ json: { data: [{ b64_json: png }] } });
  });
  await page.route('https://api.anthropic.com/**', r => { l.push(['claude', JSON.parse(r.request().postData()).messages[0].content[0].text]); return r.fulfill({ json: { stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(idee) }], usage: { input_tokens: 1, output_tokens: 1 } } }); });
  return l;
}
const dessiner = (page, p) => page.evaluate(p => TMAssist.img.drawOne('cle-de-test-openai', p).then(u => u.slice(0, 15), e => 'ERREUR ' + e.message), p);
const NOM = 'Elon Musk on a Tesla Cybertruck, SpaceX logo';

module.exports = [
  { nom: 'plan-a-plan-b', noeud: async page => {
    const out = {}; let l = await ia(page);
    out.accepte = [await dessiner(page, 'a greenhouse'), l.map(x => x[0])]; l.length = 0;
    out.refuse = [await dessiner(page, NOM), l.map(x => x[0]), l[0][1] === NOM, l[1][1].includes(NOM), /^PLANB/.test(l[2][1])];
    await page.unrouteAll(); l = await ia(page, { claude: false });
    out.sansCleClaude = [await dessiner(page, NOM), l.map(x => x[0])];
    await page.unrouteAll(); l = await ia(page, { toujours: true });
    out.toutRefuse = [await dessiner(page, NOM), l.map(x => x[0])]; return out;
  } },
  { nom: 'melange-iconique-et-sobre', noeud: async page => page.evaluate(async () => {
    await T.demarrer('green_normal'); hideStart(); T.clic('resources/plant'); TMErgo.applyTitle('Serre'); T.deselectionner();
    const a = TMAssist.img, ct = TMErgo.cardTexts(), titres = a.ask('t', ct), lots = [...titres.matchAll(/^- (\d+) × .*\(angle « (\w+) »\)$/gm)].map(m => [Number(m[1]), m[2]]);
    const melange = t => (t.match(/MÉLANGE : [^:]*|RÉFÉRENCES, AVEC RETENUE : [^,]*/) || [''])[0];
    return { titres: lots, total: lots.reduce((s, x) => s + x[0], 0), images: [4, 2, 1].map(n => melange(a.iconicRule(n))), messageDeLAuteur: melange(a.iconicRule(4, true)),
      charteEnvoyee: /CHARTE DE CRÉATION DE L’AUTEUR/.test(a.sysImages()), parodiePermise: /parodi/i.test(IMAGE_REFERENCES) && !/ORIGINAL/.test(a.iconicRule(4)), logoDetourne: /twisted logo/.test(a.ART_RULES) };
  }) }
];
