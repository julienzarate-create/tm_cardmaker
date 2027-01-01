// Fiche mécanique d'une carte officielle (données de cartes-officielles-lues.json) pour TMImport.creer.
module.exports = function fiche(c) {
  const B = { otherPlayer: false, marker: '', production: false, yellowOutline: false };
  const I = (icon, o) => Object.assign({ type: 'icon', icon, value: '' }, B, o || {}), N = (v, o) => Object.assign({ type: 'number', icon: '', value: String(v) }, B, o || {}), S = (v, o) => Object.assign({ type: 'symbol', icon: '', value: v }, B, o || {});
  const RES = { plants: 'resources/plant', titanium: 'resources/titanium', steel: 'resources/steel', heat: 'resources/heat', energy: 'resources/power', power: 'resources/power', megacredits: 'misc/megacredit', cards: 'resources/card' };
  const POSE = { hydroelectric_resource: 'hydroelectric' };
  const qte = (k, n, o) => k === 'megacredits' ? [I(RES[k], Object.assign({ value: String(n) }, o))] : n > 3 ? [N(n, o), I(RES[k], o)] : Array.from({ length: n }, () => I(RES[k], o));
  const jeu = [], plus = []; let PAR_ACTION = null;
  const pn = Object.keys(c.prodNet || {});
  if (pn.length) { const P = { production: true }, r = []; pn.forEach(k => { const n = c.prodNet[k]; if (!RES[k] || !n) return; if (n < 0) r.push(S('-', P)); qte(k, Math.abs(n), P).forEach(x => r.push(x)); }); if (r.length) jeu.push(r); }
  const par = []; [['temperature', 'globalparameters/temperature'], ['oxygene', 'globalparameters/oxygen'], ['venus', 'globalparameters/venus'], ['ocean', 'tiles/ocean']].forEach(([k, i]) => { for (let n = 0; n < (c.params[k] || 0) - (k === 'oxygene' && c.foret ? 1 : 0); n++) par.push(I(i)); });
  if (c.ville) par.push(I('tiles/city')); if (c.foret) par.push(I('tiles/greenery')); if (c.speciale) par.push(I('tiles/special'));
  if (c.f.parametres && !par.some(x => /globalparameters|ocean|greenery/.test(x.icon))) (PAR_ACTION = [I('resources/TR')]);
  if (c.f.tuiles && !c.ville && !c.speciale) par.push(I('tiles/colony'));
  let prodVar = false; if (c.f.production && !pn.some(k => c.prodNet[k] > 0)) { prodVar = true; jeu.push([I('resources/power', { production: true }), S('/'), I('tags/power')]); }
  if (par.length) jeu.push(par);
  (c.retire || []).forEach(k => { if (!RES[k]) RES[k] = 'resources/' + k; const n = (c.retireQ || {})[k] || 1, O = { otherPlayer: true }; jeu.push([S('-')].concat(k === 'megacredits' ? [I(RES[k], { value: String(n), otherPlayer: true })] : [N(n), I(RES[k], O)])); });
  (c.gains || []).forEach(k => { if (RES[k]) plus.push.apply(plus, qte(k, 2)); });
  (c.pose || []).forEach(k => { if (k !== 'here') plus.push(I('resources/' + (POSE[k] || k))); });
  if (c.pioche) for (let n = 0; n < Math.max(1, Math.min(4, c.piocheN || 1)); n++) plus.push(I('resources/card'));
  if (c.f.ressources && !plus.length) plus.push(I('resources/steel'));
  if (PAR_ACTION) { if (c.kind === 'active' && c.action) plus.push(PAR_ACTION[0]); else jeu.push(PAR_ACTION); }
  const body = [];
  const bleue = c.kind === 'active';
  if (bleue && plus.length) body.push({ zone: 'effect', items: (c.action ? [S('arrow')] : [I('tags/science'), S(':')]).concat(plus) });
  else if (plus.length) jeu.push(plus);
  jeu.forEach(r => body.push({ zone: 'body', items: r }));
  let vp = null;
  if (c.pvFixe > 0) vp = { kind: 'fixed', value: c.pvFixe, per: 1, resource: '' }; else if (c.pvFixe < 0) vp = { kind: 'negative', value: c.pvFixe, per: 1, resource: '' };
  else if (c.pvPar) { const r = (c.pose || []).filter(k => k !== 'here')[0]; vp = { kind: 'per_resource', value: 1, per: c.pvTaux && c.pvTaux < 1 ? Math.round(1 / c.pvTaux) : 1, resource: c.pvJovien ? 'tags/jovian' : r ? 'resources/' + (POSE[r] || r) : 'tiles/city' }; }
  return { cardFound: true, language: 'fr', cardType: bleue ? 'blue' : c.kind === 'event' ? 'red' : 'green', layout: 'normal', cost: c.cout || 0,
    title: { source: '', fr: c.titre, coherent: true, short: '', reason: '', shortFlavor: '' }, tags: c.kind === 'event' ? ['event'] : [], requirement: null, vp,
    prodVar, effectAction: bleue && plus.length ? { kind: c.action ? 'action' : 'effect', source: '', fr: c.action ? 'Action.' : 'Effet.' } : null,
    description: { source: '', fr: '' }, flavor: { source: '', fr: '' }, artPrompt: '', artBox: null, ignored: [], uncertain: [], body };
};
