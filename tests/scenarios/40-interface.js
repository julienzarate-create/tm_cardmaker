// Ce que l'utilisateur lit à l'écran : barre de gauche (ordre, noms, sous-dossiers), écran d'accueil,
// panneau de réglages d'un calque, barre ◀ n ▶ sous une icône, menu de l'astérisque, paramètres, sélection au clavier, calques Allégé/Complet.
'use strict';

function aides() {
  // Tout le texte visible d'un morceau de page, ligne par ligne.
  T.lignes = function (el) { if (typeof el === 'string') el = document.querySelector(el); return el ? el.innerText.replace(/\n{2,}/g, '\n').split('\n').map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { return /Mo utilisés sur/.test(x) ? '(mémoire du navigateur)' : x; }) : null; };
  // Barre de gauche : chaque bouton dans l'ordre, avec sa rubrique, son nom, son info-bulle, et s'il est caché.
  T.barre = function () {
    TMErgo.updateSidebarForTemplate();   // sinon « Support badge » est lu avant ou après sa mise à jour, selon la vitesse de la page
    const out = [];
    document.querySelectorAll('.sb-sec-btn, .sb-icon, .sb-item, .sb-ready, .sb-folder-title, .sb-sub-btn, [id^="sbfolder-"], .tag-mode-btn, .click-mode-btn').forEach(function (e) {
      const p = e.closest('[id^="sbfolder-"]') && e.closest('[id^="sbfolder-"]') !== e ? e.closest('[id^="sbfolder-"]') : (e.closest('.sb-icon-grid') || e.closest('.sb-content') || e.parentNode);
      const b = /^image\d+$/.test(e.id) ? blockList[Number(e.id.slice(5))] : null;
      out.push([p && p.id || '', e.tagName.toLowerCase() + (e.id ? '#' + (b ? 'image:' + b.putUnder + '/' + b.src : e.id) : '') + '.' + String(e.className).trim().replace(/\s+/g, '.'),
        (e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 80), e.title || '', getComputedStyle(e).display === 'none' ? 'caché' : '']);
    });
    return out;
  };
  T.panneau = function () {
    const p = document.getElementById('params'); if (!p || !p.parentNode) return null;
    return Array.from(p.querySelectorAll('input, select, textarea')).filter(function (e) { return e.offsetParent !== null; }).map(function (e) {
      const row = e.closest('.pr'), lab = row ? row.querySelector('.pl') : null;
      return [e.id, lab ? lab.innerText.trim() : '', e.type === 'checkbox' ? e.checked : e.value, e.tagName === 'SELECT' ? Array.from(e.options).map(function (o) { return o.text; }).join(' | ').slice(0, 300) : ''];
    });
  };
  T.barreIcone = function () {
    const el = document.getElementById('sm-stepper'); if (!el || el.style.display === 'none') return null;
    return Array.from(el.querySelectorAll('button, select, span, label, input')).filter(function (e) { return e.offsetParent !== null; }).map(function (e) {
      return e.tagName.toLowerCase() + (e.className ? '.' + String(e.className).trim().replace(/\s+/g, '.') : '') + ' « ' + (e.tagName === 'SELECT' ? Array.from(e.options).map(function (o) { return (o.selected ? '▶' : '') + o.text; }).join(' | ') : (e.textContent || '').trim()) + ' »' + (e.title ? ' (' + e.title + ')' : '');
    });
  };
}

const S = [
  // Habillage 13 : point 185 (plus de réglage d'opacité pour le calque image, donnée gardée), point 187 (curseur de zoom
  // de longueur fixe), point 181 (« Écrire les textes » remplace un texte qui n'est plus celui de la carte).
  { nom: 'habillage13-opacite-image-zoom-ecrire-les-textes', page: async () => {
    const out = {};
    await T.demarrer('green_normal');
    const c = document.createElement('canvas'); c.width = 40; c.height = 30; c.getContext('2d').fillRect(0, 0, 40, 30);
    const im = new Image(); im.src = c.toDataURL('image/png'); await im.decode(); userImageList.push(im);
    addLayer('Illustration', { type: 'embedded', iNum: userImageList.length - 1, x: 100, y: 300, width: 600, height: 300, sx: 0, sy: 0, swidth: 40, sheight: 30, alpha: 40, params: 'allimages' });
    const id = T.ids().slice(-1)[0];
    T.deselectionner(); T.selectionner(id);
    const ra = document.getElementById('inputalpha').closest('.pr');
    out.opaciteImage = { curseur: !!document.getElementById('hz-alpha'), champ: ra.offsetParent !== null, donneeGardee: aLayers[id].alpha };
    T.deselectionner(); T.selectionner(T.role('title'));
    out.opaciteTitre = ra.offsetParent !== null;   // inchangé pour les autres calques
    T.deselectionner();
    const z = document.getElementById('zoom-slider'), larg = [];
    larg.push(Math.round(z.getBoundingClientRect().width));
    const zb = z.closest('.zoom-sidebar-bar'), p = zb.parentNode; p.style.width = '260px'; await T.pause(30); larg.push(Math.round(z.getBoundingClientRect().width)); p.style.width = '';
    out.zoomLongueurs = larg;
    T.clic('resources/plant'); T.deselectionner();
    const d = aLayers[T.role('description')];
    d.data = 'Texte de l’ancienne carte importée.'; drawProject(); saveToHistory();
    const msg = () => (document.getElementById('ergo-toast') || {}).textContent || null;
    TMErgo.writeAllTexts();
    out.apresEcrire = [aLayers[T.role('description')].data, msg()];
    TMErgo.writeAllTexts();
    out.deuxiemeClic = msg();
    // Point 190 : la Ronce, tuile rouge, avec son malus d'adjacence -2 M€ (comme la Zone nucléaire) sous « Fond jaune ».
    T.deselectionner(); const r = T.clic('tiles/sp_bramble'); TMErgo.setFondJaune(r, true);
    out.ronce = { nom: blockList[aLayers[r].iNum].fr, malus: fondJauneSpec(aLayers[r]), rangee: blockList[aLayers[r].iNum].folder };
    return out;
  } },
  // Habillage 14 (points 191 à 193) : nouvelles tuiles spéciales, Radioactif 1 / 2, mini icône, malus de ressources,
  // Wilderness et Dôme (assets perso) cachés mais toujours chargeables.
  { nom: 'habillage14-tuiles-speciales', image: true, page: async () => {
    const out = {};
    await T.demarrer('green_normal');
    const fiche = k => { const b = blockList[Catalogue.numero(k)]; return [b.fr, b.adj || '', b.folder || '', !!b.hidden]; };
    out.fiches = ['tiles/sp_energy_nexus', 'tiles/sp_ghg_factory', 'tiles/sp_great_harbor', 'tiles/sp_massive_solar_farm', 'tiles/sp_primal_park',
      'tiles/sp_wetlands', 'tiles/sp_esoteric', 'tiles/sp_military_base', 'tiles/sp_radiative_deflux', 'tiles/sp_radioactive', 'tiles/sp_dome',
      'tiles/sp_evacuation', 'tiles/sp_neutronia', 'tiles/sp_imperative', 'tiles/sp_wilderness', 'custom_assets/wilderness1', 'custom_assets/dome1'].map(k => [k].concat(fiche(k)));
    const r = T.clic('tiles/sp_radioactive'); TMErgo.setFondJaune(r, true);
    out.radio1 = fondJauneSpec(aLayers[r]);
    TMErgo.setSm(r, 'rn', 2); TMErgo.setSm(r, 'mi', 'ocean');
    out.radio2 = fondJauneSpec(aLayers[r]);
    out.menu = T.barreIcone();
    aLayers[r].x = 60; aLayers[r].y = 300;
    T.deselectionner(); const d = T.clic('tiles/sp_radiative_deflux'); TMErgo.setFondJaune(d, true); aLayers[d].x = 300; aLayers[d].y = 300;
    T.deselectionner(); const e = T.clic('tiles/sp_evacuation'); TMErgo.setFondJaune(e, true); TMErgo.setSm(e, 'mi', 'ville'); aLayers[e].x = 540; aLayers[e].y = 300;
    T.deselectionner(); const w = T.clic('tiles/sp_wilderness'); TMErgo.setSm(w, 'mi', 'foret'); aLayers[w].x = 300; aLayers[w].y = 620;
    T.deselectionner(); drawProject(); saveToHistory();
    out.phrases = [r, d, e].map(i => fondJaunePhrase(aLayers[i], motRes));
    await T.attendreImages();
    return out;
  } },
  // Habillage 15 : point 194 (Harmoniser lancé tout seul à la fin d'un import, annulable en un Ctrl + Z), point 195
  // (affichage d'une quantité forcé : Automatique / Chiffre / Icônes, par icône, champ facultatif _sm.aff), point 196
  // (« OU » posé à 120 % de son ancienne taille).
  { nom: 'habillage15-harmoniser-import-chiffre-icones-ou', image: true, page: async () => {
    const out = {};
    const I = (icon, o) => Object.assign({ type: 'icon', icon: icon, value: '', otherPlayer: false, marker: '', production: false, yellowOutline: false }, o || {});
    const PN = v => ({ type: 'number', icon: '', value: String(v), otherPlayer: false, marker: '', production: true, yellowOutline: false });
    const PS = v => ({ type: 'symbol', icon: '', value: v, otherPlayer: false, marker: '', production: true, yellowOutline: false });
    const f = { cardFound: true, language: 'fr', cardType: 'red', layout: 'normal', cost: 1, tags: ['event'], requirement: null, vp: null, effectAction: null,
      title: { source: 'Démantèlement industriel', fr: 'Démantèlement industriel', coherent: true, short: '', reason: '', shortFlavor: '' },
      description: { source: '', fr: 'Diminuez votre production d’énergie de 3 ou votre production de chaleur de 5. Gagnez 4 aciers.' }, flavor: { source: '', fr: '' },
      artPrompt: '', artBox: null, ignored: [], uncertain: [],
      body: [{ zone: 'body', items: [PS('-'), PN(3), I('resources/power', { production: true }), I('misc/or'), PS('-'), PN(5), I('resources/heat', { production: true })] },
        { zone: 'body', items: [{ type: 'number', icon: '', value: '4', otherPlayer: false, marker: '', production: false, yellowOutline: false }, I('resources/steel')] }] };
    await TMImport.creer(f);
    await T.pause(300);
    const pos = () => T.ids().map(id => aLayers[id]).filter(l => l && l.type !== 'text').map(l => Math.round(l.x) + ',' + Math.round(l.y) + ' ' + Math.round(l.width) + '×' + Math.round(l.height)).join(' ; ');
    out.importHarmonise = { version: aLayers.dragdropdiv0._hmode, historique: undoIndex + 1, calques: pos() };
    undo(); await T.pause(50);
    out.apresUnAnnuler = { historique: undoIndex + 1, change: pos() !== out.importHarmonise.calques };
    redo(); await T.pause(50);
    // 195 : énergie × 3 dans le corps : automatique (3 icônes), forcé chiffre, forcé icônes ; chaleur × 5 en icônes.
    await T.demarrer('green_normal');
    const e = T.clic('resources/power'); TMErgo.changeN(e, 1); TMErgo.changeN(e, 1);
    const parts = id => smParts(aLayers[id], 60).parts.map(p => p.k + (p.s ? ':' + p.s : '')).join(' ');
    out.energie = { auto: parts(e), menuAuto: T.barreIcone() };
    TMErgo.setSm(e, 'aff', 'chiffre'); out.energie.chiffre = [parts(e), aLayers[e]._sm.aff];
    TMErgo.setSm(e, 'aff', 'icones'); out.energie.icones = [parts(e), aLayers[e]._sm.aff, T.barreIcone()];
    TMErgo.setSm(e, 'aff', ''); out.energie.retourAuto = [parts(e), 'aff' in aLayers[e]._sm];
    T.deselectionner(); const h = T.clic('resources/heat'); for (let k = 0; k < 4; k++) TMErgo.changeN(h, 1);
    out.chaleur = { auto: parts(h) }; TMErgo.setSm(h, 'aff', 'icones'); out.chaleur.icones = parts(h);
    // 196 : « OU » posé dans le corps, à sa nouvelle taille officielle ; ancienne taille × 1,2.
    T.deselectionner(); const o = T.clic('misc/or');
    out.ou = { calque: [aLayers[o].width, aLayers[o].height, aLayers[o]._defW, aLayers[o]._defH], fiche: [blockList[aLayers[o].iNum].defW, blockList[aLayers[o].iNum].defH], pct: TMErgo.nativePct(aLayers[o]) };
    T.deselectionner(); drawProject(); saveToHistory();
    await T.attendreImages();
    return out;
  } },
  // Habillage 16 : 197 (évitements de départ d'un texte neuf, anciens textes inchangés), 198 (dernier avis gardé par carte,
  // tête de RAW facultative), 201 (cadre du texte d'ambiance réglé à la main : 1 ligne, texte calé en bas, ligne qui suit).
  { nom: 'habillage16-evitement-dernier-avis-cadre-ambiance', image: true, page: async () => {
    const out = {};
    await T.demarrer('green_normal');
    const r = TMErgo.roles(), d = aLayers[r.description];
    out.evitDescription = [d._evit, d._evitBord];
    const libre = addTextBox('Texte libre'); out.evitTexteLibre = [libre._evit, libre._evitBord];
    // Ancien texte chargé (RAW sans ces champs) : rien n'est ajouté.
    reloading = true; const vieux = addTextBox('Ancien texte'); reloading = false; out.evitAncienTexte = ['_evit' in vieux, '_evitBord' in vieux];
    TMErgo.deselectAll();
    // 198 : garder / relire / tête de RAW.
    const cid = TMAvisDernier.carteId();
    TMAvisDernier.garder('gpt', cid || 'carte-test', { res: { name: 'Avis test' }, sig: 'ancienne', when: 5 });
    out.avisRelu = cid ? (TMAvisDernier.lire('gpt') || {}).res : 'pas de carte';
    out.teteRaw = cid ? Object.keys(TMAvisDernier.tete() || {}) : [];
    TMAvisDernier.depuisRaw(undefined); TMAvisDernier.depuisRaw({ claude: { res: { verdict: 'ok' }, sig: 'x', when: 1 }, bidon: 1 });
    // 201 : texte d'ambiance sur 2 lignes, cadre élargi à la main : 1 ligne, calé en bas du cadre.
    const fl = aLayers[r.flavor], ln = aLayers[r.line];
    fl.data = 'Le ciel de Mars n’était plus jamais tout à fait rouge, hélas.'; TMErgo.layoutFlavor(); drawProject();
    const f0 = TMErgo.frameRect(fl, true); out.avant = { lignes: TMErgo.textBounds(fl).lines, cadre: TMErgo.frameRect(fl) };
    TMErgo.setFrame(fl, { x: 40, y: f0.y + 20, w: 746, h: f0.h - 20, asc: fl.y - TMErgo.textBounds(fl).y });
    TMErgo.layoutFlavor(); drawProject();
    const tb = TMErgo.textBounds(fl), fr = TMErgo.frameRect(fl);
    out.apres = { lignes: tb.lines, cadre: fr, frame: fl._frame, basDuTexte: Math.round(fr.y + fr.h - (tb.y + tb.h)), ligneAuDessus: ln.y < tb.y, depasse: !!fl._overflow };
    fl.data = 'Courte.'; TMErgo.layoutFlavor(); out.texteChange = { cadre: TMErgo.frameRect(fl), lignes: TMErgo.textBounds(fl).lines };
    // Cadre limité à la carte.
    TMErgo.setFrame(fl, { x: -50, y: 1000, w: 1000, h: 300 }); out.borne = TMErgo.frameRect(fl);
    T.deselectionner(); drawProject(); saveToHistory();
    return out;
  } },
  // Habillage 17 : 203 (badges d'une carte rouge), 205-207 (textes à 28, conversion 27 -> 28 d'une ancienne carte, repère
  // _t28, bilan), 210 (flèches sur une sélection multiple), 212 (proposition d'icônes gardée avec l'avis), 213 (ordre des calques).
  { nom: 'habillage17-badges-rouges-28px-fleches-ordre', image: true, page: async () => {
    const out = {};
    // 203 : même carte, verte puis rouge : badges Science / Espace / Événement.
    const r0 = { kind: 'automated', cost: 10, tags: ['science', 'space'], items: [], requirement: { kind: 'none', label: '', amount: null, tag: null }, scaling: null, engine: null };
    const val = c => TMBalance.compute(c).lines.filter(l => /^Badge/.test(l.label)).map(l => l.label + ' = ' + l.v);
    out.badgesVerte = val(r0);
    out.badgesRouge = val(Object.assign({}, r0, { kind: 'event', tags: ['science', 'space', 'event'] }));
    // 205 : modèle neuf en 28.
    await T.demarrer('green_normal');
    const ro = TMErgo.roles();
    out.neuf = { description: aLayers[ro.description].height, ambiance: aLayers[ro.flavor].height, repere: aLayers.dragdropdiv0._t28 };
    // 206 / 207 : ancienne carte (description et ambiance à 27, une autre taille à 25 réglée à la main), sans repère.
    aLayers[ro.description].height = 27; aLayers[ro.flavor].height = 27;
    const libre = addTextBox('Texte libre'); libre.height = 25; libre.role = 'description2';
    delete aLayers.dragdropdiv0._t28;
    const res = TMErgo.texte28();
    out.conversion = { res: res, description: aLayers[ro.description].height, ambiance: aLayers[ro.flavor].height, libre: libre.height, repere: aLayers.dragdropdiv0._t28 };
    out.deuxiemeFois = TMErgo.texte28();
    TMConv28.noter(res); TMConv28.bilan(true);
    out.bilan = TMConv28.dernier;
    // 210 : deux icônes sélectionnées au lasso, flèche droite ×3, Maj + flèche bas (25 px) ; Alt ignoré.
    T.deselectionner(); const a = T.clic('resources/plant'); T.deselectionner(); const b = T.clic('resources/heat'); T.deselectionner();
    const pos = () => [aLayers[a].x, aLayers[a].y, aLayers[b].x, aLayers[b].y];
    const p0 = pos();
    groupSelection = [a, b]; document.getElementById('groupmode').checked = true;
    const touche = (key, o) => document.dispatchEvent(new KeyboardEvent('keydown', Object.assign({ key: key, bubbles: true, cancelable: true }, o || {})));
    touche('ArrowRight'); touche('ArrowRight'); touche('ArrowRight'); touche('ArrowDown', { shiftKey: true }); touche('ArrowLeft', { altKey: true });
    const p1 = pos();
    out.fleches = { dx: [p1[0] - p0[0], p1[2] - p0[2]], dy: [p1[1] - p0[1], p1[3] - p0[3]], tailleGardee: aLayers[a].width };
    // 213 : ordre du groupe (garde son ordre interne), puis d'un calque seul.
    const ordre = () => Array.from(document.getElementById('layerlist').children).map(d => d.id);
    const i0 = ordre();
    changerOrdre('arriere');
    const i1 = ordre();
    out.ordreGroupe = { avantA: i0.indexOf(a) < i0.indexOf(b), apresA: i1.indexOf(a) < i1.indexOf(b), justeApresBase: [i1.indexOf(a), i1.indexOf(b)], barre: !!document.getElementById('ordre-groupe') && document.getElementById('ordre-groupe').style.display !== 'none' };
    changerOrdre('premier');
    const i2 = ordre(); out.premierPlan = [i2.length - 1 - i2.indexOf(b), i2.length - 1 - i2.indexOf(a)];
    T.deselectionner(); T.selectionner(a);
    out.boutonsCalque = Array.from(document.querySelectorAll('#ordre-row button')).map(x => x.textContent);
    const ia = ordre().indexOf(a); changerOrdre('reculer'); out.reculer = ordre().indexOf(a) - ia;
    // 212 : recette d'icône gardée avec le dernier avis de la carte, relue tant que la carte n'a pas changé.
    const cid = TMAvisDernier.carteId() || '';
    const sig = TMBalance.currentCardText();
    TMAvisDernier.garder('gpt', cid, { res: { name: 'Avis' }, sig: sig, when: 1 });
    TMAvisDernier.garderIcone('gpt', { force: { verdict: 'à améliorer', texte: 'phrase', icone: 'plante barrée', dessin: 'plant', proposition: '' }, items: [{ ic: { verdict: 'à améliorer', texte: 'phrase', icone: 'plante barrée', dessin: 'plant', proposition: '' }, recette: { elements: [{ cle: 'resources/plant', nombre: 1, dessus: false, taille: 1 }], manque: '' } }] });
    const lu = TMAvisDernier.lire('gpt') || {};
    out.iconeGardee = cid ? { force: !!(lu.icone && lu.icone.force), items: lu.icone ? lu.icone.items.length : 0, teteRaw: !!((TMAvisDernier.tete() || {}).gpt || {}).icone } : 'pas de carte';
    // 208 / 209 : « Une carte vierge » ouvre « Choisir un type de carte » sans animation ; « ◀ Accueil » ramène à l'éditeur.
    TMAccueil.ouvrirTypes(''); await T.pause(60);
    const ecran = document.getElementById('start-screen');
    out.carteVierge = { ecranTypes: ecran.style.display !== 'none' && ecran.classList.contains('ac-vue-types'), animation: ecran.classList.contains('ac-voyage') };
    document.getElementById('ac-types-retour').click(); await T.pause(30);
    out.carteVierge.retourEditeur = ecran.style.display === 'none';
    const box = document.createElement('div'); box.innerHTML = TMIcone.section({}, 'gpt'); out.sectionIcone = box.innerText.split('\n').map(x => x.trim()).filter(Boolean);
    T.deselectionner(); drawProject(); saveToHistory();
    return out;
  } },
  { nom: 'barre-de-gauche-et-accueil', page: async () => {
    const out = {};
    out.barre = T.barre(); out.accueil = T.lignes('#start-screen');
    await T.demarrer('green_normal'); T.clic('resources/plant');
    out.calques = T.calques().map(function (c) { return c.nom; });
    TMAssist.tick(); out.page = T.lignes('body');
    return out;
  } },
  { nom: 'panneau-de-reglages-par-type-de-calque', page: async () => {
    await T.demarrer('blue_normal', { vp: true });
    const out = {};
    function voir(nom, id) { T.deselectionner(); T.selectionner(id); out[nom] = T.panneau(); }
    voir('base', 'dragdropdiv0');
    voir('cadre', T.ids()[1]);
    voir('titre', T.role('title')); voir('description', T.role('description')); voir('cout', T.role('cost'));
    voir('ressource', T.clic('resources/plant')); voir('tuile', T.clic('tiles/ocean')); voir('badge', T.clic('tags/science'));
    voir('megacredit', T.clic('misc/megacredit')); voir('parametre', T.clic('globalparameters/oxygen'));
    const b = T.deposerBoite('production', 300, 900); voir('production', b);
    addLine(); voir('ligne', T.dernier()); addEffectBox(); voir('caseEffet', T.dernier()); addTextBox(); voir('texteLibre', T.dernier());
    voir('pv', T.trouver('VPs/1')); voir('prerequis', T.clic('requisites/min_medium'));
    voir('assetPerso', T.clic('custom_assets/cube_bleu')); voir('extension', T.clic('icons_extensions/1A'));
    return out;
  } },
  { nom: 'barre-sous-une-icone', page: async () => {
    const out = {};
    async function voir(nom, id) { T.deselectionner(); T.selectionner(id); TMErgo.updateStepper(); await T.pause(20); out[nom] = T.barreIcone(); }
    await T.demarrer('green_normal', { vp: true });
    await voir('ressource', T.clic('resources/plant'));
    await voir('megacredit', T.clic('misc/megacredit'));
    await voir('tuile', T.clic('tiles/city'));
    await voir('tuileSpeciale', T.clic('tiles/special'));
    await voir('carte', T.clic('resources/card'));
    await voir('badgeCorps', (TMErgo.setTagMode('body'), T.clic('tags/science'))); TMErgo.setTagMode('top');
    await voir('badgeHaut', T.clic('tags/earth'));
    await voir('nt', T.clic('resources/TR'));
    await voir('parametre', T.clic('globalparameters/temperature'));
    await voir('delegue', T.clic('misc/delegate'));
    await voir('parti', T.clic('parties/reds'));
    await voir('cout', T.role('cost'));
    const b = T.deposerBoite('production', 300, 900); const pr = T.dansBoite(b, 'resources/steel');
    await voir('dansProduction', pr); await voir('boiteProduction', b);
    const q = T.clic('requisites/min_medium'), c = T.centre(q);
    await voir('oxygenePrerequis', T.deposer('globalparameters/oxygen', c.x, c.y));
    await voir('badgePrerequis', T.deposer('tags/science', c.x, c.y));
    await voir('pvPrerequis', T.deposer('VPs/1', c.x, c.y));
    const cite = T.trouver('tiles/city'); TMErgo.toggleAst(cite); await T.pause(30);
    out.menuAsterisque = T.lignes('#ast-menu') || Array.from(document.querySelectorAll('[id*="ast"]')).map(function (e) { return e.id; });
    await T.demarrer('blue_normal');
    const a = T.ancre('arrow');
    await voir('coutAction', T.gaucheDe(a, 'misc/megacredit'));
    await voir('gainAction', T.droiteDe(a, 'resources/microbe'));
    await voir('fleche', T.trouver('misc/arrow'));
    return out;
  } },
  { nom: 'parametres-et-selection', page: async () => {
    const out = {};
    openSettings(); await T.pause(50);
    for (const t of ['params', 'optim', 'help', 'tos']) { switchSettingsTab(t); await T.pause(30); out['reglages-' + t] = T.lignes('#settings-overlay'); }
    closeSettings();
    await T.demarrer('green_normal');
    const p = T.clic('resources/plant');
    // 240: les flèches du clavier mettent à jour X et Y tout de suite.
    const touche = k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: k, bubbles: true }));
    const x0 = aLayers[p].x, y0 = aLayers[p].y;
    touche('ArrowRight'); touche('ArrowDown'); await T.pause(30);
    out.fleches = { dx: aLayers[p].x - x0, dy: aLayers[p].y - y0,
      champsAJour: +document.getElementById('inputx').value === Math.round(aLayers[p].x) && +document.getElementById('inputy').value === Math.round(aLayers[p].y) };
    // 250: Échap désélectionne.
    touche('Escape'); await T.pause(30);
    out.echapDeselectionne = !document.querySelector('#layerlist .selected');
    // 217-218: liste Allégé / Complet.
    const visibles = () => [...document.querySelectorAll('#layerlist .divRec')].filter(d => d.offsetParent).map(d => d.querySelector('input[type=text]') ? d.querySelector('input[type=text]').value : d.title);
    lsSet('tm_calques_mode', 'allege'); majBoutonModeCalques(); majVueCalques(); await T.pause(30);
    out.allege = { bouton: document.getElementById('calques-mode').textContent, calques: visibles(), tuiles: document.querySelectorAll('#layerlist .calque-tuile').length };
    lsSet('tm_calques_mode', 'complet'); majBoutonModeCalques(); majVueCalques(); await T.pause(30);
    out.complet = { bouton: document.getElementById('calques-mode').textContent, calques: visibles() };
    return out;
  } },
  // Habillage 10 : 158 taille du titre respectée (réduction automatique éteinte par défaut), 160 vignettage, 166 boutons
  // « Appliquer » des avis et Ctrl+C sur un texte sélectionné.
  { nom: 'habillage-10-titre-vignettage-appliquer', page: async () => {
    const out = {}, E = TMErgo;
    await T.demarrer('green_normal');
    E.applyTitle('Générateurs de champ magnétique géants');
    const tid = E.cardTexts().titleId, l = aLayers[tid];
    out.titre = { calque: l.height, dessin: E.titreVue(l).height };
    l.height = 40; out.titre.tailleMain = E.titreVue(l).height;
    localStorage.setItem('tm_titre_auto', '1'); out.titre.auto = E.titreVue(l).height; localStorage.removeItem('tm_titre_auto');
    // 160 : vignettage dessiné par-dessus (bord sombre, centre intact).
    const c = document.createElement('canvas'); c.width = 100; c.height = 60; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 100, 60); vignetteDessin(x, 0, 0, 100, 60, { l: 0, c: 0, v: 80 });
    out.vignette = { coin: x.getImageData(1, 1, 1, 1).data[0], centre: x.getImageData(50, 30, 1, 1).data[0], sansV: vignetteForce({ l: 10, c: 0 }) };
    // 166 b, 580 : un ancien avis garde son bouton pour le titre ; plus aucun bouton pour le coût.
    const vide = { ok: true, puces: [], solution: '', details: '', appliquer: [] };
    const html = TMSynthese.html({ style: 'classique', verdict: 'v', equilibrage: Object.assign({}, vide, { solution: 'Je mettrais 15 M€', appliquer: [{ quoi: 'cout', valeur: '15 M€' }, { quoi: 'cout', valeur: '' }] }),
      jouer: vide, composition: vide, coherence: Object.assign({}, vide, { controles: [], appliquer: [{ quoi: 'titre', valeur: '« Forge solaire »' }, { quoi: 'pv', valeur: '2' }] }) }, { appliquer: true, source: 'essai' });
    const d = document.createElement('div'); d.innerHTML = html; document.body.appendChild(d);
    out.boutons = [...d.querySelectorAll('.sy-app')].map(b => b.textContent);
    d.querySelectorAll('.sy-app').forEach(b => b.click()); await T.pause(30);
    out.apres = { titre: aLayers[tid].data, cout: Object.keys(aLayers).map(k => aLayers[k]).filter(m => m && m.type === 'text' && m.data === '15').length, boutons: [...d.querySelectorAll('.sy-app')].map(b => b.textContent) };
    d.remove();
    // 166 a : Ctrl+C sur un texte sélectionné n'est plus bloqué (copie normale du navigateur).
    const p = document.createElement('p'); p.textContent = 'FORGE SOLAIRE'; document.body.appendChild(p);
    const r = document.createRange(); r.selectNodeContents(p); getSelection().removeAllRanges(); getSelection().addRange(r);
    const ev = new KeyboardEvent('keydown', { key: 'c', ctrlKey: true, bubbles: true, cancelable: true }); document.body.dispatchEvent(ev);
    out.copieTexteLibre = !ev.defaultPrevented;
    getSelection().removeAllRanges(); p.remove();
    return out;
  } },
  { nom: 'equilibrage-en-direct-colonne-de-droite', page: async () => {
    const out = {};
    async function voir(nom) { TMAssist.setTab('bal'); TMAssist.tick(); await T.pause(30); out[nom] = T.lignes('#as-bal'); }
    await T.demarrer('green_normal'); await voir('carteVide');
    T.clic('tiles/ocean'); T.deselectionner(); const p = T.clic('resources/plant'); TMErgo.changeN(p, 1); T.deselectionner(); T.clic('tags/science'); TMErgo.applyCost(8);
    await voir('verteTropForte');
    const sg = document.querySelector('#as-bal [data-sg]'); if (sg) { sg.click(); await T.pause(50); await voir('apresSuggestion'); out.cout = aLayers[T.role('cost')].data; }
    await T.demarrer('blue_normal'); const a = T.ancre('arrow'); T.gaucheDe(a, 'misc/megacredit'); T.droiteDe(a, 'resources/card'); TMErgo.applyCost(12);
    await voir('bleueAction');
    await T.demarrer('prelude'); T.deposer('misc/megacredit', 400, 580); await voir('prelude');
    TMAssist.setTab('wri'); await T.pause(30); out.ecritureSansCle = T.lignes('#as-wri');
    return out;
  } },
  { nom: 'recherche-d-un-element', page: async () => {
    await T.demarrer('green_normal');
    const champ = document.getElementById('sb-search'), zone = document.getElementById('sb-search-results');
    function taper(t) { champ.value = t; champ.dispatchEvent(new Event('input')); return Array.prototype.map.call(zone.children, function (a) { return a.getAttribute('data-element') + ' = ' + a.textContent; }); }
    const out = { resultats: {} };
    ['océan', 'OCEAN', 'acier', 'steel', 'éclair', 'nt', 'm€', 'ou', 'cube', 'turmoil', 'cases de mars', 'pv', 'badge sci', 'spéciale', 'xyzz', '   '].forEach(function (q) { out.resultats[q] = taper(q); });
    out.messageAucun = [taper('xyzz').length, document.getElementById('sb-search-empty').style.display !== 'none', document.getElementById('sb-search-empty').textContent];
    // Un clic sur un résultat pose l'élément comme le bouton d'origine (ici une tuile rangée dans un sous-dossier).
    taper('ferme océ'); const avant = T.ids().length; zone.firstChild.click(); await T.pause(300);
    out.apresClic = T.calques().slice(avant).map(function (c) { return c.calque.element; });
    T.deselectionner();
    // Entrée pose le premier résultat ; Échap efface la recherche.
    taper('titane'); const avant2 = T.ids().length; champ.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await T.pause(300);
    out.apresEntree = T.calques().slice(avant2).map(function (c) { return c.calque.element; });
    champ.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    out.apresEchap = { texte: champ.value, resultats: zone.children.length, croixVisible: document.getElementById('sb-search-clear').style.display !== 'none' };
    out.invite = champ.placeholder; taper('');
    out.description = T.textes();
    return out;
  } },
  // Habillage 18 : 216 (Titre et Ambiance déverrouillés sur une carte neuve), 224 (titre ajusté au cadre, taille par défaut,
  // « Désactiver les automatismes »), 217 (icônes répétées à la verticale), 219 / 222 (bandeau FAN MADE descendu jusqu'à la
  // ligne d'ambiance et au-delà, texte FAN MADE à la place du modèle), 218 (« 28 px (normale) » du cadre), 225 (« OU » à 100 %).
  { nom: 'habillage18-verrous-titre-vertical-fan-made-ou', image: true, page: async () => {
    const out = {};
    await T.demarrer('blue_normal');
    let ro = TMErgo.roles();
    out.verrous = { titre: aLayers[ro.title].locked, ambiance: aLayers[ro.flavor].locked, ajust: aLayers[ro.title]._ajustCadre };
    // 224 : titre long : réduit au dessin seulement (calque inchangé), panneau du calque Titre.
    TMErgo.applyTitle('Captage d’astéroïdes azotés de la grande ceinture');
    const vue = () => Math.round(TMErgo.titreVue(aLayers[ro.title]).height * 10) / 10;
    T.selectionner(ro.title);
    const info = () => document.getElementById('titre-defaut-info').textContent;
    out.titre = { calque: aLayers[ro.title].height, dessin: vue(), info: info(), boutons: Array.from(document.querySelectorAll('#titre-defaut-row button')).map(b => b.textContent + (b.classList.contains('on') ? ' (allumé)' : '')) };
    document.getElementById('titre-auto-off').click();
    out.titreSansAuto = { autoOff: aLayers[ro.title]._autoOff, dessin: vue(), info: info() };
    document.getElementById('titre-auto-off').click();
    aLayers[ro.title].height = 40; document.getElementById('titre-defaut').click();
    out.tailleParDefaut = { calque: aLayers[ro.title].height, autoOff: !!aLayers[ro.title]._autoOff, dessin: vue() };
    TMErgo.applyTitle('Captage d’astéroïdes azotés');
    // 217 : deux astéroïdes dans le corps, à la verticale, puis 3, puis retour à l'horizontale.
    T.deselectionner(); const a = T.clic('resources/asteroid'); TMErgo.changeN(a, 1);
    const taille = () => [aLayers[a].width, aLayers[a].height, aLayers[a]._sm.vk || 1];
    const parts = () => smParts(aLayers[a], aLayers[a].height).parts.filter(p => p.k === 'img').map(p => Math.round(p.y || 0) + '/' + Math.round(p.h || aLayers[a].height));
    out.vertical = { horizontal: taille(), barre: T.barreIcone().filter(x => /sm-vert/.test(x)) };
    TMErgo.setSm(a, 'vert', true); out.vertical.vertical = [taille(), parts(), TMErgo.nativePct(aLayers[a])];
    TMErgo.changeN(a, 1); out.vertical.trois = [taille(), parts()];
    TMErgo.setSm(a, 'vert', false); out.vertical.retour = taille();
    TMErgo.changeN(a, -1); TMErgo.setSm(a, 'vert', true);
    TMErgo.harmonize(0); out.vertical.harmonise = [taille(), TMErgo.nativePct(aLayers[a])];
    // 225 : « OU » d'une rangée d'action (deux actions) à 100 % après Harmoniser.
    T.deselectionner(); const o = T.deposer('misc/or', 200, 330);
    TMErgo.harmonize(0);
    out.ou = TMErgo.nativePct(aLayers[o]);
    // 219 / 222 : bas de l'image tout en bas (butée), texte FAN MADE à la place du modèle (+ décalage).
    ro = TMErgo.roles();
    const fm = () => [aLayers[ro.fanmade].x, aLayers[ro.fanmade].y];
    aLayers[ro.fanmade].y += 7; aLayers[ro.fanmade].x += 5;
    TMErgo.setImgH('b', 1000);
    out.fanMade = { decalage: TMErgo.imgDecal().b, texte: fm(), ligne: 1012 };
    // 218 : cadre du texte : l'étiquette de taille dit « 28 px (normale) ».
    await T.attendreImages();
    T.deselectionner(); drawProject();
    return out;
  } },
];

const editeur = require('./20-editeur.js');
module.exports = S.map(function (s) {
  return { nom: s.nom, image: s.image, args: [editeur.AIDES, aides.toString(), s.page.toString()], page: async (a) => {
    (0, eval)('(' + a[0] + ')')(); (0, eval)('(' + a[1] + ')')();
    return await (0, eval)('(' + a[2] + ')')();
  } };
});
