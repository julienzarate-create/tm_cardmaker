// Création de cartes dans l'éditeur, comme le ferait un utilisateur : clics dans la barre de gauche,
// glisser-déposer sur la carte, barre ◀ n ▶, Harmoniser, changement de modèle, annuler / rétablir…
'use strict';

// Petites aides utilisées dans la page par plusieurs scénarios (ajoutées à T avant chaque scénario).
function aides() {
  T.ancre = function (nom) { const id = T.trouver('misc/' + nom); return id ? aLayers[id] : null; };
  T.gaucheDe = function (a, cle, d) { return T.deposer(cle, a.x - (d || 70), Math.round(a.y + a.height / 2)); };
  T.droiteDe = function (a, cle, d) { return T.deposer(cle, a.x + a.width + (d || 70), Math.round(a.y + a.height / 2)); };
  T.dansBoite = function (boite, cle, baisse) { const b = aLayers[boite]; return T.deposer(cle, Math.round(b.x + b.width / 2), Math.round(b.y + b.height * (baisse ? 0.2 : 0.8))); };
  T.role = function (role) { return T.ids().filter(function (i) { return aLayers[i] && aLayers[i].role === role; })[0] || null; };
  T.habiller = function (cout, titre, ambiance) { TMErgo.applyCost(cout); TMErgo.applyTitle(titre); if (ambiance) TMErgo.applyFlavor(ambiance); };
}

const S = [
  { nom: 'verte-production-nt-badges', page: async () => {
    await T.demarrer('green_normal');
    const b = T.deposerBoite('production', 300, 760);
    const e = T.dansBoite(b, 'resources/power', true); TMErgo.changeN(e, 1);
    // Session 4, point 113 : la ligne ne donne plus le signe, chaque icône a ses boutons − / +.
    TMErgo.toggleSm(e, 'neg');
    const m = T.dansBoite(b, 'misc/megacredit', false); for (let k = 0; k < 4; k++) TMErgo.changeN(m, 1);
    TMErgo.toggleSm(m, 'pos');
    T.deselectionner();
    const nt = T.clic('resources/TR'); TMErgo.changeN(nt, 1);
    T.deselectionner(); T.clic('tags/building'); T.clic('tags/city');
    T.habiller(26, 'Capitale', 'La vraie capitale de Mars');
    return T.etat();
  } },
  { nom: 'verte-pv-prerequis-oxygene', page: async () => {
    await T.demarrer('green_normal', { vp: true });
    const q = T.clic('requisites/min_medium'), c = T.centre(q);
    const o = T.deposer('globalparameters/oxygen', c.x, c.y); for (let k = 0; k < 4; k++) TMErgo.changeN(o, 1);
    T.deselectionner();
    const p = T.clic('resources/plant'); TMErgo.changeN(p, 1); TMErgo.changeN(p, 1); TMErgo.changeN(p, 1);
    T.deselectionner(); T.clic('tiles/greenery'); T.deselectionner(); T.clic('tags/plant');
    T.habiller(12, 'Bosquet', 'Un coin de verdure');
    return T.etat();
  } },
  // Point 195 : pastille « Gen 10 » dans l'encadré, à la taille unique des prérequis (même taille que « 5% » ou « max »).
  { nom: 'verte-prerequis-generation-taille-unique', page: async () => {
    await T.demarrer('green_normal');
    const q = T.clic('requisites/min_medium'), c = T.centre(q);
    const g = T.deposer('misc/generation', c.x, c.y); for (let k = 0; k < 12; k++) TMErgo.changeN(g, 1);
    T.deselectionner();
    T.habiller(8, 'Vétérans', 'Ils ont tout vu');
    return T.etat();
  } },
  { nom: 'verte-prerequis-max-temperature-et-badges', page: async () => {
    await T.demarrer('green_small_bottom');
    const q = T.clic('requisites/max_big'), c = T.centre(q);
    const t = T.deposer('globalparameters/temperature', c.x, c.y); TMErgo.changeN(t, -1); TMErgo.changeN(t, -1);
    T.deselectionner();
    T.clic('resources/heat'); T.deselectionner(); T.clic('tags/power');
    const e1 = await T.etat();
    // Le prérequis devient « 2 badges Science » (mode de clic « Prérequis » des badges).
    TMErgo.removeLayer(t); TMErgo.setTagMode('req');
    const s1 = T.clic('tags/science'); T.clic('tags/science');
    TMErgo.setTagMode('top');
    return { temperature: e1, badges: await T.etat() };
  } },
  { nom: 'verte-grand-bas-tuiles-adjacence', page: async () => {
    await T.demarrer('green_big_bottom');
    const cite = T.clic('tiles/city'); TMErgo.toggleAst(cite);
    T.deselectionner();
    const sp = T.clic('tiles/sp_mining_area'); T.clic('resources/steel');
    T.deselectionner();
    const oc = T.clic('tiles/ocean'); TMErgo.changeN(oc, 1);
    T.deselectionner(); T.clic('tiles/greenery_no_O2');
    T.habiller(18, 'Zone minière');
    return T.etat();
  } },
  { nom: 'bleue-action-cout-gain-pv-par-ressource', page: async () => {
    await T.demarrer('blue_normal', { vp: true });
    const a = T.ancre('arrow');
    const m = T.gaucheDe(a, 'misc/megacredit'); TMErgo.changeN(m, 1);
    T.droiteDe(a, 'resources/microbe');
    const v = T.ids().map(function (i) { return aLayers[i]; }).filter(function (l) { return l.type === 'block' && blockList[l.iNum].putUnder === 'VPs' && blockList[l.iNum].src !== 'blank'; })[0];
    const pv = T.deposer('resources/microbe', Math.round(v.x + v.width / 2), Math.round(v.y + v.height / 2)); TMErgo.changeN(pv, 1);
    T.deselectionner(); T.clic('tags/microbe');
    T.deselectionner(); const c = T.clic('resources/card'); 
    T.habiller(9, 'Fourmis', 'Petites mais costaudes');
    return T.etat();
  } },
  { nom: 'bleue-effet-reduction-badge', page: async () => {
    await T.demarrer('blue_normal', { colon: true });
    const a = T.ancre('colon');
    T.gaucheDe(a, 'tags/space');
    const m = T.droiteDe(a, 'misc/megacredit'); TMErgo.changeN(m, 1); TMErgo.toggleSm(m, 'neg');
    T.deselectionner(); T.clic('tags/space'); T.clic('tags/science');
    const p = T.clic('resources/titanium'); TMErgo.changeN(p, 1);
    T.habiller(11, 'Chantier orbital');
    return T.etat();
  } },
  { nom: 'bleue-grand-haut-action-plus-effet', page: async () => {
    await T.demarrer('blue_big_top', { dual: 'ae' });
    const a = T.ancre('arrow'), c = T.ancre('colon');
    T.gaucheDe(a, 'resources/titanium'); const f = T.droiteDe(a, 'resources/floater'); TMErgo.changeN(f, 1);
    T.gaucheDe(c, 'tags/jovian'); T.droiteDe(c, 'resources/floater');
    T.deselectionner(); T.clic('tags/jovian');
    T.habiller(21, 'Dirigeables joviens');
    return T.etat();
  } },
  { nom: 'bleue-deux-actions-ou', page: async () => {
    await T.demarrer('blue_normal', { dual: 'aa' });
    const fl = T.ids().filter(function (i) { const l = aLayers[i]; return l.type === 'block' && blockList[l.iNum].src === 'arrow'; }).map(function (i) { return aLayers[i]; }).sort(function (x, y) { return x.y - y.y; });
    T.gaucheDe(fl[0], 'resources/power'); T.droiteDe(fl[0], 'resources/steel');
    T.gaucheDe(fl[1], 'misc/megacredit'); const o = T.droiteDe(fl[1], 'globalparameters/oxygen');
    T.habiller(15, 'Usine double');
    return T.etat();
  } },
  // Session 7, points 245-246 : pastille « 1 » qui devient « 1/ », et production dans la pastille (« 1 / 2 [plante] »).
  // Points 2, 7 et 10 (13 décembre) : alignement de la description, production par cité (compteur conseillé 2,5),
  // case « Auto » du prix (le coût suit le prix conseillé, se décoche quand on change le coût à la main).
  { nom: 'alignement-production-par-cite-prix-auto', image: true, page: async () => {
    await T.demarrer('green_normal');
    const b = T.deposerBoite('production', 300, 760); const e = T.dansBoite(b, 'resources/power'); T.deselectionner();
    T.dansBoite(b, 'tiles/city'); T.deselectionner(); T.clic('tags/power');
    T.habiller(15, 'Économies d’énergie', 'Chaque ville compte');
    const d = TMErgo.roles().description, avant = aLayers[d].justify;
    TMErgo.setAlign(d, 'right'); drawProject();
    const droite = { justify: aLayers[d].justify, x: aLayers[d].x };
    const r = TMErgo.balanceInput().r;
    const cout = () => T.ids().map(i => aLayers[i]).filter(l => l.type === 'text' && /^\s*\d+\s*$/.test(String(l.data))).map(l => l.data)[0];
    aLayers.dragdropdiv0._autoCost = true; saveToHistory();
    const auto1 = cout();
    TMErgo.changeN(e, 1); saveToHistory();
    const auto2 = cout();
    TMErgo.applyCost(30);
    const manuel = { cout: cout(), auto: !!aLayers.dragdropdiv0._autoCost };
    return { avant, droite, echelle: r.scaling && { unit: r.scaling.unit, count: r.scaling.count, why: r.scaling.why }, auto1, auto2, manuel, etat: T.etat() };
  } },
  { nom: 'verte-pv-par-production', page: async () => {
    await T.demarrer('green_normal', { vp: true });
    const v = T.ids().map(function (i) { return aLayers[i]; }).filter(function (l) { return l.type === 'block' && blockList[l.iNum].putUnder === 'VPs' && blockList[l.iNum].src !== 'blank'; })[0];
    const b = T.deposerBoite('production', Math.round(v.x + v.width * 0.65), Math.round(v.y + v.height / 2));
    const bb = aLayers[b];
    const p = T.deposer('resources/plant', Math.round(bb.x + bb.width / 2), Math.round(bb.y + bb.height / 2)); TMErgo.changeN(p, 1);
    T.deselectionner(); T.clic('tags/plant');
    T.habiller(12, 'Serres partagées', 'Chaque pousse compte');
    return T.etat();
  } },
  { nom: 'bleue-grand-bas-deux-effets', page: async () => {
    await T.demarrer('blue_big_bottom', { dual: 'ee' });
    const dp = T.ids().filter(function (i) { const l = aLayers[i]; return l.type === 'block' && blockList[l.iNum].src === 'colon'; }).map(function (i) { return aLayers[i]; }).sort(function (x, y) { return x.y - y.y; });
    T.gaucheDe(dp[0], 'tiles/city'); const m = T.droiteDe(dp[0], 'misc/megacredit'); TMErgo.changeN(m, 1);
    T.gaucheDe(dp[1], 'tags/plant'); T.droiteDe(dp[1], 'resources/plant');
    T.deselectionner(); const b = T.deposerBoite('production', 413, 960); T.dansBoite(b, 'resources/plant');
    T.habiller(13, 'Jardins urbains', 'La ville reverdit'); T.deselectionner(); TMErgo.harmonize(); await T.pause(50);
    return T.etat();
  } },
  { nom: 'rouge-adversaire-harmoniser-versions', page: async () => {
    await T.demarrer('red_normal', { vp: true });
    T.clic('globalparameters/temperature'); T.deselectionner();
    T.clic('tiles/ocean'); T.deselectionner();
    const p = T.clic('resources/plant'); TMErgo.changeN(p, 1); TMErgo.changeN(p, 1); TMErgo.toggleSm(p, 'neg'); TMErgo.toggleSm(p, 'obg');
    T.deselectionner(); T.clic('tags/space'); T.clic('tags/event');
    T.habiller(21, 'Comète', 'Préparez-vous à être servis !');
    const versions = [];
    TMErgo.harmonize(); versions.push({ v: TMErgo.hmIndex(), calques: T.calques() });
    for (let k = 0; k < 3; k++) { TMErgo.harmoVersion(1); versions.push({ v: TMErgo.hmIndex(), calques: T.calques() }); }
    TMErgo.harmoVersion(-1);
    TMErgo.harmonize(1);
    return { versions: versions, fin: await T.etat() };
  } },
  { nom: 'rouge-petit-bas-ou-et-x', page: async () => {
    await T.demarrer('red_small_bottom');
    const s = T.clic('resources/steel'); TMErgo.changeN(s, 1);
    T.clic('misc/or');
    const t = T.clic('resources/titanium');
    T.deselectionner();
    const m = T.clic('misc/megacredit'); TMErgo.changeN(m, -1); TMErgo.setSm(m, 'x', '2X');
    T.deselectionner(); const c = T.clic('resources/card'); TMErgo.setSm(c, 'sub', 'space');
    T.habiller(7, 'Récupération');
    return T.etat();
  } },
  { nom: 'changement-de-modele', page: async () => {
    await T.demarrer('green_normal', { vp: true });
    const b = T.deposerBoite('production', 300, 760); T.dansBoite(b, 'resources/heat'); T.deselectionner();
    T.clic('resources/plant'); T.deselectionner(); T.clic('tags/plant');
    const q = T.clic('requisites/min_medium'), c = T.centre(q); T.deposer('tiles/ocean', c.x, c.y); T.deselectionner();
    T.habiller(14, 'Serres chauffées', 'Il y fait bon');
    const etapes = {};
    for (const tpl of ['blue_normal', 'red_small_bottom', 'green_big_bottom', 'blue_big_top', 'red_normal']) { swapTemplate(tpl); await T.pause(20); etapes[tpl] = { calques: T.calques(), textes: T.textes() }; }
    swapTemplate('green_normal'); await T.pause(20);
    return { etapes: etapes, fin: await T.etat() };
  } },
  { nom: 'aimant-coupe', page: async () => {
    await T.demarrer('green_normal');
    T.clic('resources/steel');
    TMErgo.toggleMagnet();
    T.clic('resources/titanium'); T.clic('tiles/city'); T.clic('tags/building');
    T.deposer('resources/plant', 200, 900);
    const b = T.deposerBoite('production', 600, 760);
    const coupe = T.calques();
    TMErgo.toggleMagnet();
    T.deselectionner(); T.clic('resources/heat');
    return { coupe: coupe, fin: await T.etat() };
  } },
  // Points 258 et 259 : aimant coupé, chaque calque bouge SEUL (souris, flèches, champ X), sauf le contenu d'une boîte, qui la suit
  // du même pas (sans recentrage). « suiveurs » = calques qui ont bougé avec lui ; « anomalies » doit rester vide.
  { nom: 'aimant-coupe-rien-ne-bouge-tout-seul', noeud: async page => {
    const cartes = {
      verte: async () => {
        await T.demarrer('green_normal'); T.clic('tags/science'); T.clic('tags/venus');
        T.clic('requisites/min_medium'); T.clic('globalparameters/oxygen'); T.deselectionner();
        const b = T.deposerBoite('production', 300, 800), p = T.deposer('resources/plant', 300, 800); T.deselectionner();
        const cite = T.deposer('tiles/city', 560, 800); TMErgo.toggleAst(cite); T.deselectionner();
        T.clic('VPs/1_for'); T.clic('resources/microbe'); T.deselectionner(); T.clic('resources/steel'); T.deselectionner();
        TMErgo.toggleMagnet(); T.deposer('resources/heat', aLayers[b].x + 20, aLayers[b].y + 20); T.deselectionner();
        return { boite: b, plante: p, cite: cite };
      },
      bleue: async () => {
        await T.demarrer('blue_normal'); T.clic('misc/arrow'); T.clic('resources/microbe'); T.clic('resources/microbe'); T.deselectionner();
        T.clic('resources/plant'); T.deselectionner(); T.clic('icons_extensions/' + blockList.filter(b => b.putUnder === 'icons_extensions')[0].src); T.deselectionner(); TMErgo.toggleMagnet(); return {};
      }
    };
    await page.evaluate(() => {
      window.G = {
        nom: id => { const l = aLayers[id]; return l.type === 'block' ? blockList[l.iNum].putUnder + '/' + blockList[l.iNum].src : l.type === 'text' ? 'texte ' + (l.role || String(l.data).slice(0, 12)) : l.type; },
        photo: () => { try { TMErgo.balanceInput(); } catch (e) {} const o = {}; T.ids().forEach(id => { const l = aLayers[id]; o[id] = [l.x, l.y, l.width, l.height, l.len, l.data, l.lineSpace].map(v => v === undefined ? null : v); }); return o; },
        ecarts: (av, id) => {
          const ap = G.photo(), d = [ap[id][0] - av[id][0], ap[id][1] - av[id][1]], suiveurs = [], anomalies = [];
          Object.keys(ap).forEach(k => {
            if (JSON.stringify(ap[k]) === JSON.stringify(av[k])) return;
            const e = [ap[k][0] - av[k][0], ap[k][1] - av[k][1]], pareil = e[0] === d[0] && e[1] === d[1] && JSON.stringify(ap[k].slice(2)) === JSON.stringify(av[k].slice(2));
            if (k === id) { if (!pareil || (!d[0] && !d[1])) anomalies.push(G.nom(k) + ' ' + JSON.stringify([av[k], ap[k]])); } else (pareil ? suiveurs : anomalies).push(G.nom(k));
          });
          return { d, suiveurs, anomalies };
        }
      };
    });
    const out = {};
    for (const nom of Object.keys(cartes)) {
      const cles = await page.evaluate(cartes[nom]), r = out[nom] = { suiveurs: {}, anomalies: [], immobiles: [] };
      await page.waitForTimeout(100);
      const mobiles = await page.evaluate(() => T.ids().filter(id => { const l = aLayers[id]; return l.type !== 'base' && !(l.type === 'block' && /^(templates|VPs)$/.test(blockList[l.iNum].putUnder)); }));
      for (const id of mobiles) for (const geste of ['souris', 'fleches', 'champ']) {
        const pos = await page.evaluate(([id, geste]) => {
          TMErgo.deselectAll(); aLayers[id].locked = false; TMErgo.selectId(id); drawProject(); window._av = G.photo();
          const l = aLayers[id], c = document.getElementById('cmcanvas').getBoundingClientRect(), k = c.width / 826;
          if (geste === 'champ') { const e = document.getElementById('inputx'); if (e) { e.value = Number(l.x) + 13; updateValue(e); } return null; }
          const x = l.type === 'text' ? l.x : l.x + (l.width || l.len) / 2, y = l.type === 'text' ? l.y - 8 : l.y + (l.height || 0) / 2; return [c.left + x * k, c.top + y * k];
        }, [id, geste]);
        if (geste === 'souris') { await page.mouse.move(pos[0], pos[1]); await page.mouse.down(); await page.mouse.move(pos[0] + 9, pos[1] - 5); await page.mouse.move(pos[0] + 15, pos[1] - 9); await page.mouse.up(); }
        if (geste === 'fleches') { await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Shift+ArrowLeft'); await page.keyboard.press('Shift+ArrowRight'); }
        // À la souris, l'élément saisi peut être celui posé au-dessus : c'est lui qui est suivi.
        const e = await page.evaluate(([id, souris]) => G.ecarts(window._av, souris && selectedLayerId ? selectedLayerId : id), [id, geste === 'souris']);
        const n = await page.evaluate(([id, s]) => G.nom(s && selectedLayerId ? selectedLayerId : id), [id, geste === 'souris']);
        e.anomalies.forEach(a => r.anomalies.push(geste + ' de ' + n + ' : ' + a));
        if (!e.d[0] && !e.d[1]) r.immobiles.push(geste + ' : ' + n);
        if (e.suiveurs.length) r.suiveurs[n] = [...new Set((r.suiveurs[n] || []).concat(e.suiveurs))].sort();
      }
      if (cles.boite) r.plusUnePlante = await page.evaluate(c => {
        const av = G.photo(), ce = T.centre(c.boite); TMErgo.changeN(c.plante, 1); const ap = G.photo(), c2 = T.centre(c.boite);
        return { quantite: aLayers[c.plante]._sm.n, boiteCentree: Math.abs(ce.x - c2.x) < 2 && Math.abs(ce.y - c2.y) < 2, autresCalquesDeplaces: Object.keys(av).filter(k => k !== c.boite && !(aLayers[k]._sm && aLayers[k]._sm.g) && JSON.stringify(av[k].slice(0, 4)) !== JSON.stringify(ap[k].slice(0, 4))).map(G.nom) };
      }, cles);
    }
    return out;
  } },
  { nom: 'textes-prets-et-texte-ecrit-a-la-main', page: async () => {
    await T.demarrer('blue_normal');
    T.clic('resources/plant');
    const d = T.role('description');
    T.ecrire(d, 'Texte écrit à la main, qui ne doit plus être remplacé.');
    T.deselectionner(); T.clic('resources/steel');
    TMErgo.addReadyText('req'); TMErgo.addReadyText('flavor'); TMErgo.addReadyText('effect'); TMErgo.addReadyText('description');
    addTextBox(); addLine(); addEffectBox();
    return T.etat();
  } },
  { nom: 'prelude-et-corporation', page: async () => {
    const out = {};
    for (const tpl of ['prelude', 'corporation']) {
      await T.demarrer(tpl);
      T.clic('tags/earth'); T.clic('tags/science');
      const b = T.deposerBoite('production', 300, 560); T.dansBoite(b, 'resources/steel'); T.deselectionner();
      const m = T.deposer('misc/megacredit', 520, 580); T.deposer('resources/card', 640, 580);
      T.clic('misc/corp_tag_holder'); T.clic('misc/effect');
      out[tpl] = { calques: T.calques(), textes: T.textes(), equilibrage: T.equilibrage(), png: (await T.attendreImages(), T.png().length) };
    }
    return out;
  } },
  // Points 197 et 200 (16 décembre) : « Fond jaune » de tuiles spéciales (bonus officiel, bonus changé, malus de la Zone nucléaire,
  // Fond jaune coupé = bonus retiré) et Effet papillon avec sa règle écrite toute seule.
  // Point 214 : Capitale + « 1 PV / Océan » : l'astérisque « ADJACENTE À CETTE TUILE CITÉ » se pose d'office (phrase officielle),
  // dans les deux ordres de pose ; le menu de l'astérisque propose cette règle.
  { nom: 'capitale-pv-par-ocean-adjacent', page: async () => {
    await T.demarrer('green_normal', { vp: true });
    T.deselectionner(); T.clic('VPs/1_for'); T.clic('tiles/ocean'); T.deselectionner(); T.clic('tiles/sp_capital'); T.deselectionner();
    T.habiller(26, 'Capitale', 'La vraie capitale de Mars');
    return T.etat();
  } },
  { nom: 'fond-jaune-bonus-adjacence-effet-papillon', page: async () => {
    await T.demarrer('green_normal');
    const c = T.clic('tiles/sp_capital'); TMErgo.setFondJaune(c, true);
    T.deselectionner(); const m = T.clic('tiles/sp_mining_area'); TMErgo.setFondJaune(m, true);
    T.deselectionner(); const g = T.clic('tiles/sp_great_dam'); TMErgo.setFondJaune(g, true); TMErgo.setSm(g, 'fjb', 'plant+microbe');
    T.deselectionner(); const n = T.clic('tiles/sp_nuclear_zone'); TMErgo.setFondJaune(n, true);
    T.deselectionner(); const o = T.clic('tiles/sp_oceanic_city'); TMErgo.setFondJaune(o, true); TMErgo.setFondJaune(o, false);
    T.deselectionner(); T.clic('misc/effet_papillon');
    T.deselectionner();
    return T.etat();
  } },
  { nom: 'tuiles-bleues-logo-blanc', page: async () => {   // point 202
    await T.demarrer('green_normal');
    const f = T.clic('tiles/sp_ocean_farm'); T.selectionner(f); TMErgo.updateStepper();
    const boutons = Array.from(document.querySelectorAll('#sm-stepper button')).map(function (b) { return b.textContent; });
    TMErgo.setSm(f, 'lb', true);
    T.deselectionner(); T.clic('tiles/sp_oceanic_city');
    T.deselectionner(); const s = T.clic('tiles/sp_ocean_sanctuary'); TMErgo.setSm(s, 'lb', true); TMErgo.setSm(s, 'lb', false);
    T.deselectionner(); const m = T.clic('tiles/sp_mining_area'); T.selectionner(m); TMErgo.updateStepper();
    const boutonsBrune = Array.from(document.querySelectorAll('#sm-stepper button')).map(function (b) { return b.textContent; });
    T.deselectionner(); await T.pause(400); drawProject();
    return { boutonLogoBlanc: boutons.indexOf('Logo blanc') >= 0, pasSurTuileBrune: boutonsBrune.indexOf('Logo blanc') < 0, fin: await T.etat() };
  } },
  { nom: 'contour-jaune-fond-adversaire-reglages-du-panneau', page: async () => {
    await T.demarrer('green_normal');
    const t = T.clic('tiles/special'); T.selectionner(t);
    function regler(idChamp, val) { const el = document.getElementById(idChamp); if (el.type === 'checkbox') el.checked = val; else el.value = val; updateValue(el); }
    regler('inputyob', true); regler('inputyobSize', 8);
    T.deselectionner(); const r = T.clic('resources/animal'); T.selectionner(r);
    regler('inputyob', true);
    const obg = document.getElementById('inputobg'); if (obg) { obg.checked = true; updateValue(obg); }
    T.deselectionner(); const tx = T.role('title'); T.selectionner(tx);
    regler('inputdata', 'TITRE SAISI AU PANNEAU'); regler('inputcolor', '#aa0000');
    T.deselectionner();
    return T.etat();
  } },
  { nom: 'annuler-retablir-copier-coller-supprimer', page: async () => {
    await T.demarrer('green_normal');
    saveToHistory();
    const a = T.clic('resources/steel'); await T.pause(900);
    const b = T.clic('resources/titanium'); await T.pause(900);
    const etapes = {};
    etapes.avant = T.calques().length;
    undo(); etapes.apresAnnuler = T.calques().map(function (c) { return c.calque.element || c.calque.type; });
    redo(); etapes.apresRetablir = T.calques().map(function (c) { return c.calque.element || c.calque.type; });
    T.selectionner(T.trouver('resources/steel')); copySelectedLayer(); pasteLayer(); etapes.apresColler = T.calques().length;
    T.selectionner(T.trouver('resources/titanium'));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true }));
    etapes.apresSuppr = T.calques().length;
    return { etapes: etapes, fin: await T.etat() };
  } },
  { nom: 'tous-les-modeles-vides', page: async () => {
    const out = {};
    const liste = [['green_normal'], ['green_normal', { vp: true }], ['green_big_bottom'], ['green_small_bottom'], ['blue_normal'], ['blue_normal', { colon: true }], ['blue_normal', { vp: true }], ['blue_normal', { colon: true, vp: true }],
      ['blue_big_top', { dual: 'ae' }], ['blue_normal', { dual: 'aa' }], ['blue_big_bottom', { dual: 'ee' }], ['red_normal'], ['red_normal', { vp: true }], ['red_small_bottom'], ['prelude'], ['corporation'], ['green_xl_art'], ['green_xl_text'], ['red_xl_art'], ['red_xl_text'], ['blue_xl_top'], ['blue_xl_art', { colon: true }]];
    for (const p of liste) { await T.demarrer(p[0], p[1]); out[p[0] + (p[1] ? ' ' + JSON.stringify(p[1]) : '')] = T.calques(); }
    return out;
  } },
  // Session 6, point 208 : la taille de la carte exportée ne change jamais (modèles d'origine et 6 nouveaux modèles,
  // bordure blanche intégrée sans calque en plus).
  { nom: 'taille-export-tous-les-modeles', page: async () => {
    const out = {};
    for (const tpl of Object.keys(megaTemplates)) {
      await T.demarrer(tpl);
      const c = document.getElementById('cmcanvas');
      out[tpl] = { canevas: c.width + ' x ' + c.height, calques: Object.keys(aLayers).length };
    }
    return out;
  } },
  // Session 4, points 135 et 137 : pioche ciblée (badge Espace) et pioche au badge choisi (Joker en coin).
  { nom: 'pioche-ciblee-et-badge-au-choix', page: async () => {
    await T.demarrer('green_normal');
    const a = T.clic('resources/card'); TMErgo.changeN(a, 1); TMErgo.setSubs(a, ['space']);
    T.deselectionner();
    const b = T.clic('resources/card'); TMErgo.setSubs(b, ['wild']);
    T.deselectionner();
    T.habiller(14, 'Prospection', 'On trouve toujours ce qu’on cherche');
    return T.etat();
  } },
  { nom: 'badges-identiques-superposes-apres-le-slash', page: async () => {
    // « 1 M€ / 3 badges Science » posés en 5 clics, hors boîte de production : les 3 badges se chevauchent tout seuls.
    await T.demarrer('green_normal');
    TMErgo.setTagMode('body');
    T.clic('misc/megacredit'); await T.pause(200); T.clic('misc/bar'); await T.pause(200);
    for (let i = 0; i < 3; i++) { T.clic('tags/science'); await T.pause(200); }
    T.clic('resources/plant'); await T.pause(200);   // une autre icône ensuite : côte à côte, pas superposée
    T.deselectionner();
    TMErgo.setTagMode('top');
    return T.etat();
  } },
  // Point 159 (14 décembre) : « 1 M€ / 3 cartes en main » = « 3 » + UNE seule carte ; les badges restent répétés.
  { nom: 'cartes-en-main-apres-le-slash', page: async () => {
    // Carte « Orbithèque » : production de 1 M€ / 3 cartes en main, dans une boîte de production.
    await T.demarrer('green_normal');
    const b = T.deposerBoite('production', 413, 760); T.dansBoite(b, 'misc/megacredit'); await T.pause(100);
    T.selectionner(b); T.clic('misc/bar'); await T.pause(200);
    const k = T.clic('resources/card'); await T.pause(200); TMErgo.changeN(k, 1); TMErgo.changeN(k, 1); await T.pause(200);
    T.deselectionner();
    return T.etat();
  } },
  { nom: 'ressource-standard-et-cartes-en-main', page: async () => {
    // Session 8, points 250 et 255 : « Ressource standard » (rond à 6 couleurs sur le coin), dans le corps et dans une
    // boîte de production ; prérequis « Nécessite 10 cartes en main ».
    await T.demarrer('green_normal');
    const q = T.clic('requisites/min_medium'), c = T.centre(q);
    const k = T.deposer('resources/card', c.x, c.y); for (let i = 0; i < 9; i++) TMErgo.changeN(k, 1);
    T.deselectionner();
    const w = T.clic('resources/wild_standard'); TMErgo.changeN(w, 1);
    T.deselectionner(); T.clic('resources/wild');
    T.deselectionner();
    const b = T.deposerBoite('production', 413, 900);
    T.dansBoite(b, 'resources/wild_standard', false);
    T.deselectionner();
    T.habiller(15, 'Comptoir', 'Tout se négocie');
    return T.etat();
  } },
  { nom: 'nt-compare-aux-autres-joueurs', page: async () => {
    // Session 8, points 253 et 254 : NT dans un encadré de prérequis maximum, « écart avec le plus fort NT », 5.
    await T.demarrer('green_normal');
    const q = T.clic('requisites/max_big'), c = T.centre(q);
    const n = T.deposer('resources/TR', c.x, c.y); for (let i = 0; i < 4; i++) TMErgo.changeN(n, 1);
    TMErgo.setSm(n, 'trRef', 'gapTop');
    T.deselectionner();
    T.clic('resources/plant');
    T.deselectionner();
    T.habiller(8, 'Rattrapage', 'Personne ne reste derrière');
    return T.etat();
  } },
  { nom: 'nt-le-plus-faible-et-chaque-autre-joueur', page: async () => {
    // Session 8, point 253 : « le plus fort NT » (encadré minimum), puis « chaque autre joueur » dans le texte.
    await T.demarrer('green_normal');
    const q = T.clic('requisites/min_medium'), c = T.centre(q);
    const n = T.deposer('resources/TR', c.x, c.y);
    TMErgo.setSm(n, 'trRef', 'top');
    const t1 = T.textes();
    TMErgo.setSm(n, 'trRef', 'each'); TMErgo.changeN(n, 1); TMErgo.changeN(n, 1);
    T.deselectionner();
    T.habiller(10, 'Domination', 'Loin devant');
    return { textePlusFort: t1, fin: T.etat() };
  } },
  // Points 43 à 48 (après PR 43) : boutons PV. Valeur sans fond = le fond arrive ; « − » est une bascule ; la phrase suit le
  // signe ; une valeur fixe remplace le « par X » ; « Supprimer le point de victoire » remet le texte d'ambiance.
  { nom: 'pv-boutons-signe-fixe-supprimer', page: async () => {
    const pv = function () { return T.calques().filter(function (c) { return /^VPs\//.test(c.calque.element || '') || /resources\/data/.test(c.calque.element || ''); }).map(function (c) { return c.calque.element; }); };
    const desc = function () { const d = T.role('description'); return d ? aLayers[d].data : null; };
    await T.demarrer('green_normal');
    T.clic('VPs/3'); const e1 = pv();
    T.deselectionner(); T.clic('VPs/1_for'); T.clic('resources/data'); T.deselectionner(); T.clic('VPs/VPnegative');
    const e2 = { pv: pv(), description: desc(), equilibrage: T.equilibrage() };
    T.deselectionner(); T.clic('VPs/VPnegative'); const e3 = { pv: pv(), description: desc() };
    T.deselectionner(); T.clic('VPs/2'); const e4 = { pv: pv(), description: desc() };
    TMErgo.removeVP(); const e5 = await T.etat();
    return { fondAuto: e1, negatif: e2, signeRetire: e3, valeurFixe: e4, supprime: e5 };
  } },
  // Points 117, 120 à 123 (habillage 7) : icône PV libre (glisser-déposer : le PV natif reste), icône dedans, signe, fond
  // rouge, aller-retour sauvegarde ; textes du PV à fond rouge (vert/bleu en gras en premier, événement) ; prérequis PV et
  // MAXIMUM de tuile.
  { nom: 'pv-libre-fond-rouge-prerequis', page: async () => {
    const out = {};
    const desc = function () { return TMErgo.generateDescription(); };
    await T.demarrer('green_normal');
    T.clic('VPs/2'); T.deselectionner();
    const lib = T.deposer('VPs/3', 250, 760); const L0 = aLayers[lib];
    out.libre = { pv: JSON.parse(JSON.stringify(L0._pvLibre)), verrou: !!L0.locked, taille: [L0.width, L0.height], natif: T.calques().map(function (c) { return c.calque.element; }).filter(function (e) { return /^VPs\//.test(e || ''); }) };
    T.deposer('tags/space', L0.x + L0.width / 2, L0.y + L0.height / 2);
    TMErgo.pvLibreRegle(lib, 'signe'); TMErgo.pvLibreRegle(lib, 'obg');
    out.avecIcone = JSON.parse(JSON.stringify(aLayers[lib]._pvLibre));
    // Déplacement libre (point 121) : la position reste celle qu'on donne.
    aLayers[lib].x = 333; aLayers[lib].y = 701; TMErgo.afterMove(lib); out.deplace = [aLayers[lib].x, aLayers[lib].y];
    // Aller-retour sauvegarde : le PV natif et le PV libre reviennent tous les deux.
    const sauve = JSON.parse(JSON.stringify(layersForSaving(T.ids().map(function (k) { return aLayers[k]; }))));
    resetProject(false); loadFrom(sauve, false, 'natif'); hideStart(); await T.pause(50);
    out.rouvert = T.calques().filter(function (c) { return /^VPs\//.test(c.calque.element || ''); }).map(function (c) { return [c.calque.element, !!c.calque._pvLibre]; });
    // Fond rouge du PV natif (point 117).
    await T.demarrer('green_normal'); T.clic('VPs/1'); aLayers[T.trouver('VPs/blank')].obg = true; T.clic('resources/plant');
    out.verteRouge = desc();
    await T.demarrer('red_normal'); T.clic('VPs/1'); aLayers[T.trouver('VPs/blank')].obg = true;
    out.evenementRouge = desc();
    // Prérequis PV (point 122) et MAXIMUM de tuile (point 123).
    await T.demarrer('green_normal'); let q = T.clic('requisites/min_medium'), c = T.centre(q);
    T.deposer('VPs/3', c.x, c.y); out.prerequisPV = desc();
    await T.demarrer('green_normal'); q = T.clic('requisites/max_big'); c = T.centre(q);
    T.deposer('tiles/city', c.x, c.y); const t = T.trouver('tiles/city');
    out.maxCite = desc(); TMErgo.changeN(t, 1); out.maxCites = desc();
    aLayers[t].obg = true; out.maxCitesEnJeu = desc(); aLayers[t]._sm.x = '0'; out.aucuneEnJeu = desc();
    delete aLayers[t]._sm.x;
    // Le fond rouge se charge au premier dessin : on attend qu'il soit là pour l'image de référence.
    drawProject(); await T.pause(300); drawProject(); await T.attendreImages(); drawProject();
    return out;
  } },
  // Point 39 (après PR 43) : versions d'Harmoniser dans l'ordre 1, 2, 3, 4 puis retour à 1 (et l'inverse).
  { nom: 'harmoniser-versions-regulieres', page: async () => {
    await T.demarrer('green_normal');
    T.clic('resources/plant'); T.deselectionner(); T.clic('tiles/city');
    TMErgo.harmonize(); const v = [TMErgo.hmIndex()];
    for (let k = 0; k < 5; k++) { TMErgo.harmoVersion(1); v.push(TMErgo.hmIndex()); }
    for (let k = 0; k < 5; k++) { TMErgo.harmoVersion(-1); v.push(TMErgo.hmIndex()); }
    return { versions: v, nombre: TMErgo.hmCount };
  } },
  // Point 116 : « y compris celui-ci » devient « y compris ces deux-là » quand deux badges de la carte comptent.
  { nom: 'y-compris-ces-deux-la', page: async () => {
    const out = {};
    for (const n of [1, 2, 3]) {
      await T.demarrer('green_normal');
      for (let k = 0; k < n; k++) T.clic('tags/power');
      T.deselectionner(); T.deposer('misc/megacredit', 300, 800); T.deposer('misc/bar', 380, 800); T.deposer('tags/power', 450, 800);
      out[n] = T.textes().description;
    }
    return out;
  } },
  // Point 120 : « Harmoniser » d'un Prélude ou d'une corporation : chaque nouveau clic sans changement = variante suivante.
  // Points 128, 129 et 138 (14 décembre) : image glissée sur la carte puis image collée (Ctrl+V) = l'illustration,
  // entière (rien de rogné), et pastille dpi (300 dpi pour une image affichée pixel pour pixel).
  { nom: 'illustration-deposee-collee-dpi', page: async () => {
    function fichier(w, h, coul) {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = coul; x.fillRect(0, 0, w, h);
      x.fillStyle = '#f2c14e'; x.beginPath(); x.arc(w / 2, h / 2, h / 4, 0, 7); x.fill();
      return new Promise(r => c.toBlob(b => r(new File([b], 'dessin.png', { type: 'image/png' })), 'image/png'));
    }
    async function attendre(nom) { for (let i = 0; i < 200; i++) { if (Object.values(aLayers).some(l => l.filename === nom)) return; await T.pause(10); } }
    await T.demarrer('green_normal');
    const dt = new DataTransfer(); dt.items.add(await fichier(1536, 1024, '#2050c0'));
    const cv = document.getElementById('cmcanvas'), r = cv.getBoundingClientRect();
    cv.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: r.left + r.width / 2, clientY: r.top + r.height * 0.35 }));
    cv.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: r.left + r.width / 2, clientY: r.top + r.height * 0.35 }));
    await attendre('illustration déposée'); await T.pause(50);
    const l1 = TMErgo.artLayer(), depose = [l1.filename, l1.x, l1.y, l1.width, l1.height, l1.sx, l1.sy, l1.swidth, l1.sheight, TMErgo.artDpi(l1), TMErgo.dpiNiveau(TMErgo.artDpi(l1)).mot];
    // Zoom ×3 : l'image devient floue à l'impression.
    l1.width *= 3; l1.height *= 3; drawProject();
    const zoome = [TMErgo.artDpi(l1), TMErgo.dpiNiveau(TMErgo.artDpi(l1)).mot];
    const dt2 = new DataTransfer(); dt2.items.add(await fichier(800, 600, '#b5371f'));
    document.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt2 }));
    for (let i = 0; i < 200 && TMErgo.artLayer() === l1; i++) await T.pause(10);
    await T.pause(50);
    const l2 = TMErgo.artLayer(), colle = [l2.filename, l2.x, l2.y, l2.width, l2.height, l2.sx, l2.sy, l2.swidth, l2.sheight, TMErgo.artDpi(l2), TMErgo.dpiNiveau(TMErgo.artDpi(l2)).mot];
    const nbIllustrations = Object.values(aLayers).filter(l => l.filename === 'illustration déposée').length;
    T.deselectionner();
    return { depose, zoome, colle, nbIllustrations, fin: await T.etat() };
  } },
  // Point 160 (14 décembre) : une icône glissée depuis la colonne de gauche n'est jamais prise pour une image de
  // l'ordinateur (même si le navigateur dit « Files ») : pas de zone bleue, pas d'illustration ; un vrai fichier, si.
  { nom: 'glisser-icone-pas-illustration', page: async () => {
    function fichier() {
      const c = document.createElement('canvas'); c.width = 64; c.height = 64; c.getContext('2d').fillRect(0, 0, 64, 64);
      return new Promise(r => c.toBlob(b => r(new File([b], 'icone.png', { type: 'image/png' })), 'image/png'));
    }
    await T.demarrer('green_normal');
    const dt = new DataTransfer(); dt.items.add(await fichier());
    const cv = document.getElementById('cmcanvas'), r = cv.getBoundingClientRect(), pos = { clientX: r.left + 200, clientY: r.top + 300 };
    const icone = document.getElementById('image' + T.idx('resources/plant'));
    icone.dispatchEvent(new DragEvent('dragstart', Object.assign({ bubbles: true, cancelable: true, dataTransfer: dt }, pos)));
    const ov = new DragEvent('dragover', Object.assign({ bubbles: true, cancelable: true, dataTransfer: dt }, pos)); cv.dispatchEvent(ov);
    const zoneBleueSite = window._artDropOn;
    cv.dispatchEvent(new DragEvent('drop', Object.assign({ bubbles: true, cancelable: true, dataTransfer: dt }, pos)));
    icone.dispatchEvent(new DragEvent('dragend', Object.assign({ bubbles: true, dataTransfer: dt }, pos)));
    await T.pause(300);
    const illusSite = Object.values(aLayers).filter(l => l.filename === 'illustration déposée').length;
    // Le même fichier venant de l'ordinateur (aucun glisser parti du site) devient l'illustration.
    const dt2 = new DataTransfer(); dt2.items.add(await fichier());
    cv.dispatchEvent(new DragEvent('dragover', Object.assign({ bubbles: true, cancelable: true, dataTransfer: dt2 }, pos)));
    cv.dispatchEvent(new DragEvent('drop', Object.assign({ bubbles: true, cancelable: true, dataTransfer: dt2 }, pos)));
    for (let i = 0; i < 200 && !Object.values(aLayers).some(l => l.filename === 'illustration déposée'); i++) await T.pause(10);
    const illusOrdi = Object.values(aLayers).filter(l => l.filename === 'illustration déposée').length;
    return { zoneBleueSite, illusSite, illusOrdi };
  } },
  { nom: 'variantes-harmoniser-horizontales', page: async () => {
    const out = {};
    for (const tpl of ['prelude', 'corporation']) {
      await T.demarrer(tpl);
      T.clic('resources/plant'); T.clic('resources/steel'); T.deselectionner();
      const v = [];
      for (let k = 0; k < 5; k++) { TMErgo.harmonize(0); v.push([TMErgo.hzModeIndex(), T.calques().filter(c => c.calque && c.calque.element === 'resources/plant').map(c => [c.calque.x, c.calque.y])[0]]); }
      out[tpl] = v;
    }
    return out;
  } }
  ,
  // Points 300 à 313 (18 décembre) : « MAX 5 » en exposant sur le badge compté et phrase « Maximum 5 badges comptés. »
  // (304), « chacune » dès 2 productions de même valeur, même à 5 (307), titre long sur une seule ligne, plus petit,
  // centré dans le bandeau et loin de la case du coût (301, 303).
  { nom: 'max-exposant-chacune-titre-long', page: async () => {
    await T.demarrer('green_normal');
    T.deselectionner(); T.deposer('misc/megacredit', 300, 800); T.deposer('misc/bar', 380, 800);
    const sc = T.deposer('tags/science', 450, 800); TMErgo.setSm(sc, 'max', 5); T.deselectionner();
    const desc1 = T.textes().description;
    TMErgo.setSm(sc, 'max', 1); const desc2 = T.textes().description; TMErgo.setSm(sc, 'max', 5);
    T.habiller(20, 'Un titre vraiment très très long pour voir', 'Tout compte');
    const tl = TMErgo.cardTexts().titleId, v = TMErgo.titreVue(aLayers[tl]);
    const fin = T.etat();
    const chacune = {};
    for (const n of [2, 3, 5]) {
      await T.demarrer('green_normal');
      const b = T.deposerBoite('production', 300, 760);
      ['misc/megacredit', 'resources/steel', 'resources/titanium', 'resources/power', 'resources/heat'].slice(0, n).forEach(function (k) { const e = T.dansBoite(b, k, false); TMErgo.toggleSm(e, 'pos'); });
      T.deselectionner();
      chacune[n] = T.textes().description;
    }
    return { maxUn: desc2, maxCinq: desc1, chacune: chacune, titre: { taille: v.height, y: v.y, calqueInchange: aLayers[tl].height }, fin: fin };
  } },
  // Point 311 (18 décembre) : ressource Chasseur à droite de la flèche, titane à gauche : même taille visible, centres alignés.
  { nom: 'chasseur-aligne-sur-titane', page: async () => {
    await T.demarrer('blue_normal');
    const a = T.ancre('arrow');
    const ti = T.gaucheDe(a, 'resources/titanium'), ch = T.droiteDe(a, 'resources/fighter');
    T.deselectionner(); T.habiller(12, 'Flotte de sûreté', 'Toujours prêts');
    const L = id => aLayers[id], c = l => Math.round((l.y + l.height / 2) * 10) / 10;
    return { centres: { titane: c(L(ti)), fleche: c(a), chasseur: c(L(ch)) }, tailles: { titane: [L(ti).width, L(ti).height], chasseur: [L(ch).width, L(ch).height] }, fin: T.etat() };
  } }
  ,
  // Points 305 et 306 (18 décembre) : hauteur de l'image réglée : taille native tant que ça tient (autre disposition au
  // besoin), puis icônes ET texte réduits ensemble (même coefficient), et retour à la taille native quand la place revient.
  // Point 178 (habillage 12) : régler la hauteur de l'image ne bouge plus ni ne réduit les icônes et les textes.
  { nom: 'hauteur-image-reduction-proportionnelle', page: async () => {
    const mesure = function () {
      const d = Object.keys(aLayers).map(k => aLayers[k]).filter(l => l.type === 'text' && /^\(/.test(l.data || ''))[0];
      const ic = Object.keys(aLayers).map(k => aLayers[k]).filter(l => l.type === 'block' && l.iNum >= 0 && blockList[l.iNum].putUnder === 'resources');
      return { texte: d ? d.height : null, icones: ic.map(l => l.height) };
    };
    const out = {};
    await T.demarrer('green_normal');
    const b = T.deposerBoite('production', 300, 760);
    ['misc/megacredit', 'resources/steel', 'resources/titanium'].forEach(function (k) { const e = T.dansBoite(b, k, false); TMErgo.toggleSm(e, 'pos'); });
    T.deselectionner(); T.clic('resources/plant'); T.deselectionner(); T.clic('resources/heat'); T.deselectionner();
    T.habiller(20, 'Usine', 'Tout tourne');
    out.natif = mesure();
    TMErgo.setImgH('b', 150); out.zoneReduite = mesure();
    TMErgo.setImgH('b', 260); out.zoneTresReduite = mesure();
    TMErgo.setImgH('b', 0); out.retour = mesure();
    await T.demarrer('blue_normal');
    const a = T.ancre('arrow');
    T.gaucheDe(a, 'resources/titanium'); T.droiteDe(a, 'resources/fighter');
    T.deselectionner(); T.habiller(12, 'Flotte', 'Toujours prêts');
    const haut = () => { const f = Object.keys(aLayers).map(k => aLayers[k]).filter(l => l.type === 'block' && l.iNum >= 0 && blockList[l.iNum].src === 'fighter')[0]; const t = Object.keys(aLayers).map(k => aLayers[k]).filter(l => l.type === 'text' && /^\(Action/.test(l.data || ''))[0]; return { chasseur: [f.y, f.height], texte: t ? [t.y, t.height] : null }; };
    out.bleueNatif = haut();
    TMErgo.setImgH('t', -60); out.bleueHautReduit = haut();
    TMErgo.setImgH('t', 40); out.bleueHautAgrandi = haut();
    return { mesures: out, fin: T.etat() };
  } }
];

// Les scénarios qui finissent par T.etat() (ou { fin: T.etat() }) ont aussi leur image de référence.
const AVEC_IMAGE = { 'prelude-et-corporation': false, 'tous-les-modeles-vides': false };
const liste = S.map(function (s) {
  if (s.noeud) return s;
  const corps = s.page;
  return { nom: s.nom, image: AVEC_IMAGE[s.nom] !== false, args: [aides.toString(), corps.toString()], page: async (a) => {
    (0, eval)('(' + a[0] + ')')();
    return await (0, eval)('(' + a[1] + ')')();
  } };
});
liste.AIDES = aides.toString();
module.exports = liste;
