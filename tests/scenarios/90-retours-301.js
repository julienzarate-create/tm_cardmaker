// Points 302 à 306 (24 décembre 2026) : taille du titre forcée, texte ligne par ligne autour du rond des PV, marges et boutons de la
// boîte de production, alignements en icônes. (Le point 301 est dans 60-api, « clarte-du-texte-section-de-l-avis ».)
'use strict';
const { AIDES } = require('./20-editeur.js');
const large = async page => { await page.setViewportSize({ width: 2400, height: 1000 }); await page.evaluate(a => { localStorage.setItem('tm_zoom_auto', '1'); localStorage.setItem('tm_guide_vu', '1'); (0, eval)('(' + a + ')')(); }, String(AIDES)); };
const bloc = page => page.evaluate(() => { const b = document.querySelector('[data-z="texte"]'); return b.getBoundingClientRect().width ? { texte: b.innerText.split('\n').map(x => x.trim()).filter(Boolean).join(' | '), gris: [...b.querySelectorAll('button:disabled')].map(x => x.getAttribute('aria-label') || x.textContent) } : 'absent'; });
const clic = async (page, a, n) => { for (let i = 0; i < (n || 1); i++) await page.click('[data-zr="tx-' + a + '"]'); await page.waitForTimeout(60); };
const choisir = async (page, id) => { await page.evaluate(i => { hideStart(); T.selectionner(i); }, id); await page.waitForTimeout(600); };
const photo = async (page, nom) => { if (process.env.VOIR) await page.screenshot({ path: '/tmp/' + nom + '.png' }); };
// Vide entre le bord de la boîte et ce qu'elle contient (fond rouge compris).
const vides = (page, b) => page.evaluate(b => {
  const l = aLayers[b], m = Object.values(aLayers).filter(x => x._sm && x._sm.g === l._sid).map(x => { const o = x.obg ? Number(x.obgSize) || 6 : 0; return [x.x - o, x.y - o, x.x + x.width + o, x.y + x.height + o]; });
  const f = (i, q) => q(...m.map(r => r[i])); return { haut: f(1, Math.min) - l.y, bas: l.y + l.height - f(3, Math.max), gauche: f(0, Math.min) - l.x, droite: l.x + l.width - f(2, Math.max), boite: l.width + '×' + l.height };
}, b);

module.exports = [
  { nom: 'titre-force', noeud: async page => {
    await large(page); const out = {};
    await page.evaluate(async () => { await T.demarrer('green_normal'); TMErgo.applyTitle('Importations commerciales du quartier'); });
    const id = await page.evaluate(() => TMErgo.roles().title); await choisir(page, id);
    const etat = () => page.evaluate(i => ({ calque: aLayers[i].height, dessine: TMErgo.titreVue(aLayers[i]).height, force: aLayers[i]._tailleForcee }), id);
    out.auto = [await etat(), await bloc(page)];
    await clic(page, 'plus'); out.plus1 = [await etat(), await bloc(page)];
    await clic(page, 'plus', 5); out.plus6 = await etat(); await photo(page, 'titre'); await clic(page, 'moins', 2); out.moins2 = await etat();
    for (let i = 0; i < 40; i++) if (await page.evaluate(() => { const b = document.querySelector('[data-zr="tx-plus"]'); if (b.disabled) return true; b.click(); return false; })) break;
    out.maximum = [await etat(), (await bloc(page)).gris];
    out.enregistre = await page.evaluate(i => { autoSaveImmediately(); return JSON.parse(localStorage.getItem('autosave')).filter(l => l._tailleForcee).length; });
    await clic(page, 'defaut'); out.defaut = [await etat(), await bloc(page)];
    // Titre court : « + » reste normal ; un titre forcé puis réduit redevient automatique dès qu'il tient.
    await page.evaluate(() => TMErgo.applyTitle('Lac')); await clic(page, 'plus'); out.court = await etat(); await clic(page, 'defaut');
    await page.evaluate(() => TMErgo.applyTitle('Importations commerciales du quartier')); await page.waitForTimeout(600); await clic(page, 'plus'); await clic(page, 'moins', 2); out.retourAuto = await etat();
    return out;
  } },
  // 303 : chaque ligne : largeur, et distance au vrai rond des PV.
  { nom: 'texte-autour-du-rond-des-pv', image: true, noeud: async page => {
    await large(page); const out = {};
    await page.evaluate(async () => {
      await T.demarrer('green_normal', { vp: true }); T.clic('resources/plant'); T.deselectionner(); T.habiller(12, 'Quartiers d’affaires', 'Tout se vend');
      const id = TMErgo.roles().description, l = aLayers[id]; delete l._autoText; l._evit = 12; l._evitBord = 0;
      l.data = '(Augmentez votre production de M€ de 1 pour chaque tuile Cité posée sur la carte, puis placez une tuile Cité ADJACENTE À AUCUNE AUTRE TUILE et gagnez 3 plantes.)'; TMErgo.autoDescription(id, true); drawProject(); saveToHistory();
    });
    const lignes = () => page.evaluate(() => {
      const d = aLayers[TMErgo.roles().description], v = Object.values(aLayers).find(l => l.type === 'block' && blockList[l.iNum].putUnder === 'VPs'), cx = v.x + v.width / 2, cy = v.y + v.height / 2, r = Math.min(v.width, v.height) * 0.47;
      const c = document.createElement('canvas').getContext('2d'); c.font = d.height + 'px Pagella';
      return { justify: d.justify, lignes: TMErgo.flowLines(d).map(n => { const w = c.measureText(n.t).width, h = d.height, y0 = n.by - h * 0.75, y1 = n.by + h * 0.22, croise = y1 > cy - r && y0 < cy + r, y = Math.max(y0, Math.min(y1, cy)); return { t: n.t, x1: Math.round(n.cx + w / 2), croiseLeRond: croise, ecart: croise ? Math.round(cx - Math.sqrt(r * r - (y - cy) * (y - cy)) - n.cx - w / 2) : null }; }) };
    });
    out.automatique = await lignes();
    // Cadre réglé à la main, calé à droite : l'écart de chaque ligne se voit au pixel.
    await page.evaluate(() => { const id = TMErgo.roles().description, l = aLayers[id]; TMErgo.setFrame(l, { x: 90, y: 830, w: 650, h: 190 }); TMErgo.fitFrame(l, { x: 90, y: 830, w: 650, h: 190 }); TMErgo.setAlign(id, 'right'); drawProject(); });
    out.cadreADroite = await lignes();
    await page.evaluate(() => { T.deselectionner(); });
    return out;
  } },
  // 304 et 305 : marges automatiques, boutons, fond rouge, boîte d'une carte d'avant.
  { nom: 'boite-de-production-marges-et-boutons', image: true, noeud: async page => {
    await large(page); const out = {};
    const b = await page.evaluate(async () => { await T.demarrer('green_normal'); const b = T.deposerBoite('production', 413, 760); T.dansBoite(b, 'resources/power'); T.dansBoite(b, 'resources/plant'); T.deselectionner(); drawProject(); return b; });
    out.automatique = await vides(page, b); await choisir(page, b); out.bloc = await bloc(page); await photo(page, 'prod');
    await clic(page, 'pm-h-plus', 3); await clic(page, 'pm-b-moins', 2); await clic(page, 'pm-c-plus'); out.marges = [await vides(page, b), await bloc(page)];
    await clic(page, 'pm-taille-plus', 2); out.taille = [await vides(page, b), await bloc(page)];
    for (let i = 0; i < 70; i++) if (await page.evaluate(() => { const x = document.querySelector('[data-zr="tx-pm-b-moins"]'); if (x.disabled) return true; x.click(); return false; })) break;
    out.basAuBord = await vides(page, b);
    out.annuler = await page.evaluate(b => { undo(); return TMErgo.prodReglages(aLayers[b]).b; }, b).catch(e => String(e.message).split('\n')[0]);
    await choisir(page, b); await clic(page, 'pm-defaut'); out.defaut = [await vides(page, b), (await bloc(page)).gris];
    // Une icône de la boîte choisie : le même bloc ; hors boîte : rien.
    await choisir(page, await page.evaluate(() => T.trouver('resources/power'))); out.iconeDedans = (await bloc(page)).texte;
    // Fond rouge, icônes plus hautes, deux lignes, toutes marges à 0 : rien ne sort de la boîte.
    out.rouge = await page.evaluate(async () => {
      const r = {};
      for (const [nom, els, deux] of [['plante', ['resources/plant']], ['carte', ['resources/plant', 'resources/card']], ['temperature', ['resources/plant', 'globalparameters/temperature']], ['ocean', ['resources/plant', 'tiles/ocean']], ['deuxLignes', ['resources/plant', 'resources/power'], true]]) {
        for (const obg of [false, true]) {
          await T.demarrer('green_normal'); const b = T.deposerBoite('production', 413, 760), l = aLayers[b];
          els.forEach((e, i) => { if (i && deux) TMErgo.newLine(l); const id = T.dansBoite(b, e); if (obg && id && aLayers[id]) { aLayers[id].obg = true; aLayers[id].obgSize = 6; } }); TMErgo.arrangeProd(l);
          const mes = () => { const m = Object.values(aLayers).filter(x => x._sm && x._sm.g === l._sid).map(x => { const o = x.obg ? 6 : 0; return [x.y - o - l.y, l.y + l.height - x.y - x.height - o, x.x - o - l.x, l.x + l.width - x.x - x.width - o]; }); return [0, 1, 2, 3].map(i => Math.round(Math.min(...m.map(q => q[i])))).join(' '); };
          const auto = mes(); l._pm = { h: 0, b: 0, c: 0 }; TMErgo.arrangeProd(l); r[nom + (obg ? ' rouge' : '')] = Object.values(aLayers).filter(x => x._sm && x._sm.g === l._sid).length + ' icône(s) : ' + auto + ' / à zéro : ' + mes();
        }
      }
      return r;
    });
    // Boîte d'une carte enregistrée avant : mêmes marges tant qu'on n'y touche pas, « − » part de ce qu'on voit, « Par défaut » resserre.
    const v = await page.evaluate(async () => { await T.demarrer('green_normal'); const b = T.deposerBoite('production', 413, 760); T.dansBoite(b, 'resources/power'); T.dansBoite(b, 'resources/plant'); delete aLayers[b]._pm; TMErgo.arrangeProd(aLayers[b]); drawProject(); return b; });
    out.avant = await vides(page, v); await choisir(page, v); await clic(page, 'pm-h-moins'); out.avantMoins = await vides(page, v); await clic(page, 'pm-defaut'); out.avantDefaut = await vides(page, v);
    // Étirée à la souris, puis réglée.
    await page.evaluate(b => { const l = aLayers[b]; l.width += 80; l.height += 60; drawProject(); }, v); out.etiree = await vides(page, v); await page.waitForTimeout(600); await clic(page, 'pm-c-moins'); out.etireeReglee = await vides(page, v);
    // Prélude ; dans une action ; aimant coupé.
    await page.setViewportSize({ width: 3000, height: 1000 });
    const p = await page.evaluate(async () => { await T.demarrer('prelude'); T.clic('resources/power'); T.deselectionner(); const b = T.deposerBoite('production', 500, 560); T.dansBoite(b, 'resources/plant'); drawProject(); return b; });
    await choisir(page, p); await clic(page, 'pm-taille-moins', 3); await clic(page, 'pm-b-plus', 2); out.prelude = [await vides(page, p), await bloc(page)];
    const a = await page.evaluate(async () => { await T.demarrer('blue_normal'); const f = T.ancre('arrow'); T.gaucheDe(f, 'misc/megacredit'); const b = T.deposerBoite('production', f.x + f.width + 70, f.y + f.height / 2); T.dansBoite(b, 'resources/plant'); drawProject(); return b; });
    await choisir(page, a); out.action = [await vides(page, a), await bloc(page)]; await clic(page, 'pm-h-plus', 2); out.actionMarge = await vides(page, a);
    await page.evaluate(b => { TMErgo.deselectAll(); drawProject(); }, a);
    return out;
  } },
  { nom: 'alignements-en-icones', noeud: async page => {
    await large(page); await page.evaluate(async () => { await T.demarrer('green_normal'); T.clic('resources/plant'); });
    const id = await page.evaluate(() => TMErgo.roles().description), out = {}; await choisir(page, id);
    const vue = () => page.evaluate(() => { const b = [...document.querySelectorAll('.zr-tx-align button')], r = b.map(x => x.getBoundingClientRect()); return { uneLigne: new Set(r.map(x => Math.round(x.top))).size === 1, larges: r.every(x => x.width > 30), bulles: b.map(x => x.title), actif: b.filter(x => x.classList.contains('on')).map(x => [x.getAttribute('aria-label'), getComputedStyle(x).boxShadow]), dessins: b.every(x => x.querySelector('svg')), enTexte: ['tx-maj', 'tx-centrer'].map(k => document.querySelector('[data-zr="' + k + '"]').textContent) }; });
    out.depart = await vue(); await clic(page, 'right'); out.droite = await vue(); out.justify = await page.evaluate(i => aLayers[i].justify, id); await photo(page, 'align');
    await page.setViewportSize({ width: 1500, height: 900 }); await page.waitForTimeout(700); out.etroit = await vue(); return out;
  } }
];
