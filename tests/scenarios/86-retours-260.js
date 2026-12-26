// Points 260 à 274 (23 décembre 2026) : « Modifier l'illustration » à côté de la carte, poignées et retours à la ligne des textes,
// flèches de hauteur visibles d'office, zone toujours collée à la carte, encadré rouge de production, logos, propositions qui ne
// touchent plus à la mise en page, commentaires. AUCUN appel réel (IA simulées de 80-optimiser.js).
'use strict';
const { FICHES, poserIA, serie, pretes } = require('./80-optimiser.js').outils;

// Tire le coin bas droit du cadre orange du calque, à la souris.
async function tirer(page, id, dx, dy) {
  const q = await page.evaluate(id => { T.selectionner(id); drawProject(); const f = TMErgo.frameRect(aLayers[id]), c = document.getElementById('cmcanvas'), r = c.getBoundingClientRect(), k = r.width / c.width; return { x: r.left + (f.x + f.w) * k, y: r.top + (f.y + f.h) * k, k }; }, id);
  await page.mouse.move(q.x, q.y); await page.mouse.down(); await page.mouse.move(q.x + dx * q.k / 2, q.y + dy * q.k / 2); await page.mouse.move(q.x + dx * q.k, q.y + dy * q.k); await page.mouse.up(); await page.waitForTimeout(100);
}
async function ecrire(page, id, lignes) {
  await page.evaluate(id => { T.selectionner(id); TMErgo.ouvrirTexteSurCarte(id); }, id); await page.keyboard.press('Control+A');
  for (let i = 0; i < lignes.length; i++) { if (i) await page.keyboard.press('Enter'); await page.keyboard.type(lignes[i]); }
  await page.keyboard.press('Escape'); await page.waitForTimeout(450);
}
async function carte(page) { await serie(page); await page.evaluate(f => { TMImport.creer(f); return TMCartes.enregistrer(true); }, FICHES.mimetiques); await page.waitForTimeout(700); }
// Tout ce qui ne doit pas bouger d'une proposition à l'autre : ni le titre, ni l'ambiance (et sa ligne), ni l'illustration.
const place = page => page.evaluate(() => { const r = TMErgo.roles(); return T.ids().filter(k => ![r.title, r.flavor, r.line].includes(k) && !/File$|embedded/.test(aLayers[k].type)).map(k => { const l = aLayers[k]; return JSON.stringify([k, l.x, l.y, l.width, l.height, l.data, l._frame, l._flow, l._imgH]); }).join('\n'); });
const collee = page => page.evaluate(() => { const z = document.getElementById('zone-rapide').getBoundingClientRect(), c = document.getElementById('cmcanvas').getBoundingClientRect(); return !z.width ? 'absente (pas la place)' : Math.abs(z.left - c.right - 14 - TMZone.placePouces()) <= 2 && z.top >= c.top - 2; });

module.exports = [
  // 261 et 263 : la zone de texte libre a ses 4 poignées ; les retours tapés restent, seuls les retours automatiques se recalculent.
  { nom: 'poignees-et-retours-a-la-ligne', noeud: async page => {
    const out = {}, L2 = ['Gagnez une plante.', 'Puis une autre'];
    await page.evaluate(async () => { await T.demarrer('blue_normal'); T.clic('resources/plant'); T.deselectionner(); T.clic('misc/arrow'); T.deselectionner(); TMErgo.optimiserPlace(true); });
    const roles = await page.evaluate(() => TMErgo.roles());
    for (const r of ['description', 'effect', 'flavor']) {
      await ecrire(page, roles[r], L2); await tirer(page, roles[r], -60, 40);
      out[r] = await page.evaluate(id => { const t = aLayers[id].data; return { poignees: TMErgo.textHasHandles(aLayers[id]), texte: t }; }, roles[r]);
    }
    out.apresOptimiserLaPlace = await page.evaluate(r => { TMErgo.optimiserPlace(true); return ['description', 'effect', 'flavor'].map(k => aLayers[r[k]].data); }, roles);
    const libre = await page.evaluate(() => { addTextBox(); return selectedLayerId; }); await page.waitForTimeout(80);
    await ecrire(page, libre, ['Les adversaires ne peuvent pas', 'retirer d’animaux de cette carte']);
    const av = await page.evaluate(id => ({ w: aLayers[id].width, police: aLayers[id].font }), libre); await tirer(page, libre, -200, 30);
    out.libre = await page.evaluate(([id, av]) => { const l = aLayers[id], f = TMErgo.frameRect(l), t = TMErgo.textBounds(l); return { police: av.police, poignees: TMErgo.textHasHandles(l), cadrePlusEtroit: l.width < av.w - 150, texte: l.data, texteDansLeCadre: t.y + t.h <= f.y + f.h + 1 }; }, [libre, av]);
    out.titreEtCout = await page.evaluate(r => [r.title, r.cost].map(i => TMErgo.textHasHandles(aLayers[i])), roles);
    return out;
  } },
  // 262 : flèches de hauteur de l'image visibles sans rien sélectionner ; le bouton les cache ; une hauteur réglée verrouille le modèle.
  { nom: 'fleches-hauteur-image', noeud: async page => {
    const out = {}; const vues = () => page.evaluate(() => [...document.querySelectorAll('.imgh-poignee')].filter(e => e.offsetParent).length);
    out.accueil = await vues(); await page.evaluate(async () => { await T.demarrer('green_normal'); T.deselectionner(); }); await page.waitForTimeout(200); out.verte = await vues();   // la page se met en place en deux images
   
    out.verrouAvant = await page.evaluate(() => TMErgo.modeleVerrouille());
    const b = await page.locator('.imgh-poignee[data-imgh="b"]').boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2, b.y + 40); await page.mouse.up();
    out.apres = await page.evaluate(() => ({ hauteur: TMErgo.imgDecal().b > 10, verrou: TMErgo.modeleVerrouille() }));
    await page.click('#harmo-imgh'); out.cachees = await vues(); await page.evaluate(async () => { await T.demarrer('blue_normal'); }); out.choixGarde = await vues();
    await page.click('#harmo-imgh'); out.bleue = await vues(); await page.evaluate(async () => { await T.demarrer('prelude'); }); out.prelude = await vues(); return out;
  } },
  // 266 : l'encadré rouge ne fait plus grandir la boîte de production.
  { nom: 'boite-production-encadre-rouge', image: true, noeud: async page => page.evaluate(async () => {
    await T.demarrer('green_normal'); const out = {}, b = T.deposerBoite('production', 413, 760); const dans = cle => { const p = aLayers[b]; return T.deposer(cle, Math.round(p.x + p.width / 2), Math.round(p.y + p.height * 0.8)); }, e = dans('resources/titanium'); dans('resources/power'); T.deselectionner(); await T.pause(80);
    const taille = () => { const p = Object.values(aLayers).filter(l => l.type === 'production')[0]; return [p.width, p.height]; };
    out.sans = taille(); aLayers[e].obg = true; TMErgo.harmonize(0); T.deselectionner(); await T.pause(80); aLayers[e].obg = false; TMErgo.harmonize(0); out.sansHarmonise = taille(); aLayers[e].obg = true; TMErgo.harmonize(0); await T.pause(80);
    out.avec = taille(); T.deselectionner(); drawProject(); return out;
  }) },
  // 264 : la zone suit la carte tout de suite, dans toutes les dispositions. 265 : plus de bouton « Avant / après » sous l'aimant.
  { nom: 'zone-collee-a-la-carte', noeud: async page => {
    await page.setViewportSize({ width: 1886, height: 900 }); await page.evaluate(() => localStorage.setItem('tm_zoom_auto', '1')); await poserIA(page); const out = {}; await carte(page);
    out.carteSeule = await collee(page); await page.click('[data-a="optimiser"]'); await pretes(page, 2); out.avantApres = await collee(page);
    await page.click('[data-o="vue"]'); await page.waitForTimeout(60); out.originaleMasquee = await collee(page);
    await page.click('[data-o="vue"]'); await page.waitForTimeout(60); out.retour = await collee(page);
    await page.setViewportSize({ width: 1700, height: 800 }); await page.waitForTimeout(60); out.fenetreReduite = await collee(page);
    await page.click('#pli-calques'); await page.waitForTimeout(400); out.calquesPlies = await collee(page);
    out.boutonAvantApres = await page.evaluate(() => !!document.getElementById('carte-avant-apres')); return out;
  } },
  // 271 à 274 : ◀ ▶ ne touchent qu'au titre, à l'ambiance et à l'illustration ; commentaires ; variante ; panneau allégé.
  { nom: 'propositions-et-commentaires', noeud: async page => {
    await page.setViewportSize({ width: 1886, height: 870 }); const demandes = [], out = {};
    page.on('request', r => { if (!/chat\/completions/.test(r.url()) || r.method() !== 'POST') return; const j = JSON.parse(r.postData()); if (j.response_format.json_schema.name === 'associations') demandes.push(j.messages[j.messages.length - 1].content[0].text); });
    await poserIA(page); await carte(page); await page.click('[data-a="optimiser"]'); await pretes(page, 2);
    // Retouches à la main : hauteur de l'image, icône déplacée, texte d'effet déplacé.
    await page.evaluate(() => { const r = TMErgo.roles(); TMErgo.setImgH('b', TMErgo.imgDecal().b - 30); aLayers[r.effect].x += 11; const i = T.ids().find(k => aLayers[k].type === 'block' && blockList[aLayers[k].iNum].src === 'plant' && aLayers[k].y > 600); aLayers[i].x += 6; drawProject(); saveToHistory(); });
    const p0 = await place(page), aller = async (b, n) => { await page.click('[data-o="' + b + '"]'); await page.waitForFunction(n => TMOptim.etat().pos === n && !TMOptim.etat()._applique, n, { timeout: 9000 }); await page.waitForTimeout(80); return { titre: await page.evaluate(() => TMErgo.cardTexts().title), placeIntacte: (await place(page)) === p0 }; };
    out.suivante = await aller('suiv', 1); out.precedente = await aller('prec', 0); out.original = await aller('original', -1); out.retour = await aller('suiv', 0);
    const lignes = () => page.evaluate(() => [...document.querySelectorAll('#opt-panneau button, #opt-panneau p, #opt-panneau .as-muted, #opt-panneau .opt-pos')].filter(e => e.offsetParent).map(e => e.textContent.replace(/≈.*/, '').trim()).filter(Boolean));
    out.panneau = await lignes(); await page.click('[data-o="critique"]'); out.critique = (await lignes()).slice(-2);
    await page.fill('#opt-commentaire', 'J’aime le caméléon, mais le dessin est trop sombre'); const n0 = demandes.length;
    const nb = await page.evaluate(() => { let k = 0; const l = TMOptim.etat().associations; while (l[k] && l[k].etat === 'prete') k++; return k; });
    out.variante = await aller('variante', nb); out.champNeuf = await page.inputValue('#opt-commentaire');
    const v = demandes.slice(n0).find(t => /VARIANTE de la proposition/.test(t)) || ''; out.demandeVariante = { une: /exactement 1 association/.test(v), commentaire: /COMMENTAIRE DU CRÉATEUR : « J’aime le caméléon/.test(v), derniere: v.split('\n').pop() };
    await page.fill('#opt-commentaire', 'Titre trop bateau'); const n1 = demandes.length; await page.click('[data-o="autre"]'); await page.waitForFunction(n => TMOptim.etat().pos > n && !TMOptim.etat()._applique, nb, { timeout: 9000 });
    const d = demandes.slice(n1).find(t => /exactement 1 association/.test(t)) || ''; out.demandeAutre = { lesDeuxCommentaires: /caméléon, mais/.test(d) && /Titre trop bateau/.test(d), derniere: d.split('\n').pop() };
    out.placeApresTout = (await place(page)) === p0;
    out.commentaireGarde = await page.evaluate(async () => { const s = TMOptim.etat(), k = s.associations.findIndex(a => /caméléon/.test(a.commentaire || '')); while (TMOptim.etat().pos > k) { document.querySelector('[data-o="prec"]').click(); await T.pause(700); } return document.getElementById('opt-commentaire').value; });
    // Ambiance trop longue : rien ne bouge, c'est signalé.
    out.tropLongue = await page.evaluate(() => { const r = TMErgo.changerAmbiance('Une phrase vraiment interminable '.repeat(9)); return r && r.tropLongue; }); out.placeApresTropLongue = (await place(page)) === p0;
    await page.click('#opt-valider'); await page.waitForTimeout(1000); out.apresCoche = await page.evaluate(() => ({ commentaires: TMOptim.etat().associations.filter(a => a.commentaire).length, champ: !!document.getElementById('opt-commentaire').offsetParent }));
    return out;
  } },
  // 260 : corriger l'image de la carte, repartir de zéro, revenir à une image essayée, sans ouvrir l'Atelier.
  { nom: 'modifier-l-illustration', noeud: async page => {
    await page.setViewportSize({ width: 1886, height: 870 }); await poserIA(page); const out = {}, edits = [];
    const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 1536; c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#7f3535'; x.fillRect(0, 0, 1536, 1024); return c.toDataURL('image/png').split(',')[1]; });
    await page.route(/images\/edits/, async r => { const e = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }; if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 200, headers: e }); edits.push(r.request().postDataBuffer().toString('utf8').match(/name="prompt"\r\n\r\n([\s\S]*?)\. Keep/)[1]); return r.fulfill({ status: 200, contentType: 'application/json', headers: e, body: JSON.stringify({ data: [{ b64_json: png }] }) }); });
    await carte(page); await page.click('[data-a="optimiser"]'); await pretes(page, 2); await page.click('#pli-gauche'); await page.click('#pli-calques'); await page.waitForTimeout(500); const p0 = await place(page);
    const lire = () => page.evaluate(() => { const l = TMErgo.artLayer(); return { image: l._artIdea, cadrage: [l.x, l.y, l.width, l.height].map(v => Math.round(v / 4)), essais: [...document.querySelectorAll('.zr-essai')].map(b => b.classList.contains('on') ? 'posée' : '-'), proposition: TMOptim.etat().associations[TMOptim.etat().pos].image.fr, fenetreAtelier: !document.getElementById('atl-overlay').classList.contains('hidden') }; });
    await page.click('[data-zr="modif"]'); await page.click('[data-zr="modif-go"]'); out.vide = await page.textContent('#zr-modif-etat'); out.styles = await page.evaluate(() => document.querySelectorAll('.zr-vg').length > 100);
    await page.fill('#zr-modif-txt', 'ajoute un rover au loin'); await page.press('#zr-modif-txt', 'Enter'); await page.waitForFunction(() => document.querySelectorAll('.zr-essai').length === 2, null, { timeout: 9000 }); await page.waitForTimeout(500); out.corrigee = await lire();
    await page.click('[data-zr="modif-mode"][data-v="1"]'); await page.fill('#zr-modif-txt', 'un volcan'); await page.click('[data-zr="modif-go"]'); await page.waitForFunction(() => document.querySelectorAll('.zr-essai').length === 3, null, { timeout: 9000 }); await page.waitForTimeout(900); out.deZero = await lire();
    await page.click('.zr-essai >> nth=0'); await page.waitForTimeout(500); out.revenue = await lire(); out.demandes = edits; out.placeIntacte = (await place(page)) === p0; return out;
  } }
];
