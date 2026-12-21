// Calcul d'équilibrage (barème) : mêmes entrées, mêmes résultats, au centime près.
// Les entrées sont écrites à la main (ce que le site lit sur une carte, ou ce que Claude renvoie).
'use strict';

function it(key, qty, label, estimate) { return { key: key, qty: qty, label: label || key, estimate: estimate === undefined ? null : estimate }; }
function carte(o) { return Object.assign({ cardFound: true, name: 'Test', kind: 'automated', cost: 10, tags: [], items: [], requirement: { kind: 'none', label: '', amount: null, tag: null }, scaling: null, engine: null, explanation: '', proposals: [] }, o); }
const CAS = {
  'verte-simple': carte({ cost: 12, tags: ['plant'], items: [it('plants', 3), it('greenery', 1)] }),
  'verte-production': carte({ cost: 20, tags: ['building', 'power'], items: [it('prod_energy', 2), it('prod_megacredits', -1), it('tr', 1)] }),
  'verte-pv-et-inconnu': carte({ cost: 15, tags: ['science', 'jovian'], items: [it('vp', 2), it('card', 2), it('other', 1, 'effet maison', 4), it('other', 1, 'inconnu sans estimation')] }),
  'rouge-evenement': carte({ kind: 'event', cost: 21, tags: ['space', 'event'], items: [it('temperature', 1), it('ocean', 1), it('titanium', 2)] }),
  'prerequis-oxygene-min': carte({ cost: 10, items: [it('animal', 1), it('vp', 1)], requirement: { kind: 'oxygen_min', label: '13 % d’oxygène', amount: 13, tag: null } }),
  'prerequis-temperature-max': carte({ cost: 8, items: [it('prod_plants', 2)], requirement: { kind: 'temperature_max', label: 'max -12 °C', amount: -12, tag: null } }),
  'prerequis-badges': carte({ cost: 25, tags: ['science'], items: [it('tr', 2), it('card', 2)], requirement: { kind: 'tags', label: '3 badges Science', amount: 3, tag: 'science' } }),
  'prerequis-oceans': carte({ cost: 17, tags: ['plant'], items: [it('prod_megacredits', 2), it('prod_plants', 3), it('plants', 2), it('vp', 1)], requirement: { kind: 'ocean_min', label: '6 océans', amount: 6, tag: null } }),
  'echelle-par-badge': carte({ cost: 14, tags: ['earth'], items: [], scaling: { label: '1 M€ de production par badge Terre', unit: 'badges Terre', perUnit: 5, count: 4 } }),
  'bleue-action': carte({ kind: 'active', cost: 11, tags: ['microbe'], items: [it('microbe', 2)], engine: { kind: 'action', label: 'ajouter 1 microbe', gain: 3.33, uses: 5, confident: true, reasoning: '' } }),
  'bleue-effet-reduction': carte({ kind: 'active', cost: 18, tags: ['space', 'science'], items: [], engine: { kind: 'discount', label: '-2 M€ par badge Espace', gain: 2, uses: 6, confident: false, reasoning: 'dépend du deck' } }),
  'bleue-pv-par-ressource': carte({ kind: 'active', cost: 9, tags: ['animal'], items: [it('prod_plants', -1)], engine: { kind: 'resource_vp', label: '1 PV par animal', gain: 5, uses: 4, confident: true, reasoning: '' } }),
  'bleue-gain-nul': carte({ kind: 'active', cost: 5, items: [], engine: { kind: 'action', label: 'rien', gain: 0, uses: 3, confident: true, reasoning: '' } }),
  'prelude': carte({ kind: 'prelude', cost: null, tags: ['earth'], items: [it('megacredits', 21)] }),
  'prelude-production': carte({ kind: 'prelude', cost: null, items: [it('prod_steel', 1), it('prod_titanium', 1), it('steel', 2)] }),
  'corporation': carte({ kind: 'corporation', cost: null, tags: ['plant'], items: [it('megacredits', 36), it('prod_plants', 2), it('plants', 3)], engine: { kind: 'effect', label: 'forêt à 7 plantes', gain: 2, uses: 8, confident: true, reasoning: '' } }),
  'sans-cout': carte({ cost: null, items: [it('city', 1)] }),
  'cout-eleve-colonies-turmoil': carte({ cost: 35, tags: ['space', 'earth', 'venus'], items: [it('colony', 1), it('trade_fleet', 1), it('delegate', 2), it('venus', 2), it('floater', 3), it('special_tile', 1), it('space_city', 1), it('free_trade', 1), it('science', 1), it('heat', 4), it('steel', 3), it('energy', 2)] }),
  // Session 4 (points 132 à 134) : carte bleue avec prérequis de badges, effets permanents à valeur fixe.
  'fondation-nova-prerequis-5-science': carte({ kind: 'active', cost: 20, tags: ['building'], items: [it('prod_titanium', 2), it('prod_heat', 2), it('vp', 2), it('titanium_value', 1)], requirement: { kind: 'tag_min', label: '5 badges Science', amount: 5, tag: 'science' } }),
  'bleue-action-avec-prerequis': carte({ kind: 'active', cost: 11, tags: ['microbe'], items: [it('microbe', 2)], requirement: { kind: 'tag_min', label: '2 badges Science', amount: 2, tag: 'science' }, engine: { kind: 'action', label: 'ajouter 1 microbe', gain: 3.33, uses: 5, confident: true, reasoning: '' } }),
  'effets-fixes-reductions': carte({ kind: 'active', cost: 15, tags: ['space'], items: [it('discount_space', 2), it('discount_all', 1), it('steel_value', 1), it('req_adjust', 1), it('sp_bonus', 1), it('discount_venus', 2), it('discount_earth', 3), it('vp', 1)] }),
  'pioche-ciblee-et-au-choix': carte({ cost: 14, items: [it('card_targeted', 2), it('card_choice', 1), it('titanium_value', 1), it('steel_value', 1)] }),
  'pertes': carte({ cost: 4, items: [it('megacredits', -6), it('prod_heat', -2), it('vp', -1), it('tr', 2)] }),
  // Point 164 (15 décembre) : faire BAISSER l'oxygène, la température ou Vénus vaut 0 M€ ; une hausse vaut toujours 10.
  'baisse-parametres-gratuite': carte({ cost: 6, items: [it('oxygen', -1), it('temperature', -2), it('venus', -1), it('oxygen', 1), it('plants', 2)] })
};

module.exports = [
  { nom: 'calculs', args: CAS, page: async (cas) => {
    const out = { bareme: TMBalance.bareme(), types: TMBalance.kindFr, resultats: {} };
    Object.keys(cas).forEach(function (n) {
      const r = TMBalance.sanitize(cas[n]), o = out.resultats[n] = {};
      try { o.base = TMBalance.compute(r); } catch (e) { o.base = 'ERREUR ' + e.message; }
      try { o.utilisations8 = TMBalance.compute(r, 8, null).verdict; o.compte2 = TMBalance.compute(r, null, 2).verdict; } catch (e) { o.reglages = 'ERREUR ' + e.message; }
      try { o.proches = TMBalance.similar(r); } catch (e) { o.proches = 'ERREUR ' + e.message; }
    });
    out.nettoyage = TMBalance.sanitize({ kind: 'nimporte', cost: '12', tags: ['science', 'faux'], items: [{ key: 'faux', qty: 'x', low: 2, high: 4 }, null, { key: 'vp' }], requirement: { kind: 'faux' }, scaling: { perUnit: 'x' }, engine: { kind: 'faux', gainLow: 1, gainHigh: 3, usesLow: 2, usesHigh: 5 }, proposals: [1, 2, 3, 4].map(function (i) { return { label: 'p' + i, newCost: i }; }) });
    out.consigne = TMBalance.buildSystemPrompt(); out.schema = TMBalance.buildSchema();
    return out;
  } },
  { nom: 'fenetre-resultat-et-bareme-modifie', args: CAS, page: async (cas) => {
    function lignes(sel) { const el = document.querySelector(sel); return el ? el.innerText.replace(/\n{2,}/g, '\n').split('\n').map(function (x) { return x.trim(); }).filter(Boolean) : null; }
    const out = {};
    for (const n of ['verte-pv-et-inconnu', 'prerequis-oxygene-min', 'bleue-action', 'echelle-par-badge', 'prelude', 'corporation', 'fondation-nova-prerequis-5-science', 'bleue-action-avec-prerequis']) { TMBalance.render(cas[n], null); await T.pause(30); out[n] = lignes('#eq-result'); }
    out.bareme = lignes('#eq-bareme') || lignes('#eq-overlay details');
    // Barème personnalisé (comme si l'utilisateur avait changé des valeurs dans « Barème utilisé »).
    const champ = document.querySelector('#eq-overlay input[data-k], #eq-overlay input[type=number]');
    out.premierChamp = champ ? [champ.getAttribute('data-g'), champ.getAttribute('data-k'), champ.value] : null;
    if (champ) { champ.value = '9'; champ.dispatchEvent(new Event('change', { bubbles: true })); champ.dispatchEvent(new Event('input', { bubbles: true })); await T.pause(50); }
    out.memoire = localStorage.getItem('tm_bareme_perso');
    out.apresModification = TMBalance.compute(TMBalance.sanitize(cas['verte-simple']));
    out.baremeApres = TMBalance.bareme().B;
    return out;
  } },
  { nom: 'import-consigne-et-schema', page: async () => {
    return { consigne: TMImport.buildSystemPrompt(), schema: TMImport.buildSchema(), generateur: { consigne: TMGenerator.buildSystemPrompt(), schema: JSON.stringify(TMGenerator.buildSchema()).length, contraintes: TMGenerator.constraintsText() },
      titres: ['Comète', 'Plateforme de Lancement Flottante de Titan', 'Générateurs de Champ Magnétique'].map(function (t) { return [t, TMImport.titleWidth(t), TMImport.titleFitLabel(t)]; }),
      modeles: ['green/normal', 'green/big_top', 'blue/big_top', 'red/big_bottom', 'prelude/normal', 'corporation/x', 'unknown/normal'].map(function (k) { const p = k.split('/'); return [k, TMImport.templateKey({ cardType: p[0], layout: p[1] })]; }),
      fenetres: TMImport.artWindow, styles: TMAssist.styles.map(function (s) { return s[0]; }) };
  } }
];

// Point 223 (habillage 18) : deux actions liées (« payer 6 M€ → 1 astéroïde sur n'importe quelle carte » OU « retirer 1 astéroïde
// d'ici → gain ») : la chaîne est comptée (gain − dépense, en 2 actions). Référence : Impacteurs directs (8 M€, température).
function I2(icon, o) { return Object.assign({ type: 'icon', icon: icon, value: '', otherPlayer: false, marker: '', production: false, yellowOutline: false }, o || {}); }
function S2(v) { return { type: 'symbol', icon: '', value: v, otherPlayer: false, marker: '', production: false, yellowOutline: false }; }
function fiche2(titre, cout, gain) {
  return { cardFound: true, language: 'fr', cardType: 'blue', layout: 'big_top', cost: cout,
    title: { source: titre, fr: titre, coherent: true, short: '', reason: '', shortFlavor: '' }, tags: ['space'], requirement: null, vp: null, effectAction: null,
    description: { source: '', fr: '' }, flavor: { source: '', fr: '' }, artPrompt: '', artBox: null,
    body: [{ zone: 'effect', items: [I2('misc/megacredit', { value: '6' }), S2('arrow'), I2('resources/asteroid')] },
      { zone: 'effect', items: [S2('OR'), I2('resources/asteroid'), S2('arrow'), I2(gain)] }], ignored: [], uncertain: [] };
}
module.exports.push({ nom: 'deux-actions-liees-asteroides', args: fiche2('Impacteurs directs', 8, 'globalparameters/temperature'), page: async (f) => {
  const out = {};
  function cle(id) { const l = aLayers[id]; return l && l.type === 'block' && blockList[l.iNum] ? blockList[l.iNum].putUnder + '/' + blockList[l.iNum].src : ''; }
  for (const nom of ['Impacteurs directs', 'Captage d’astéroïdes azotés']) {
    await TMImport.creer(f);
    await T.pause(300);
    // Comme sur la carte de Julien : M€ payable avec du titane, astérisque sur l'astéroïde ajouté (n'importe quelle carte).
    let ids = T.ids();
    const mc = ids.filter(function (id) { return cle(id) === 'misc/megacredit'; })[0], ast = ids.filter(function (id) { return cle(id) === 'resources/asteroid'; });
    if (mc) TMErgo.setSm(mc, 'pay', 'titanium');
    if (ast[0]) TMErgo.toggleAst(ast[0]);
    // Captage : même carte, 1 NT au lieu du cran de température (même mise en page).
    if (nom !== 'Impacteurs directs') { const t = T.ids().filter(function (id) { return cle(id) === 'globalparameters/temperature'; })[0]; if (t) TMErgo.replaceForBalance(t, 'resources/TR'); TMErgo.applyTitle(nom); }
    await T.pause(100);
    const e = T.equilibrage();
    out[nom] = { textes: T.textes().effects, moteur: e.entree.r.engine, notes: e.entree.notes, calcul: e.calcul };
  }
  return out;
} });
