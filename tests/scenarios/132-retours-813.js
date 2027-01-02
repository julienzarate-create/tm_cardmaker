// Points 813 à 817 (2 janvier 2027) : bouton « Carte rectifiée » (mention grise à gauche de la case du numéro), icône d'extension V2,
// fichiers « V2-070 » pour une série qui finit par un chiffre, barème de la pioche (carte piochée 4, regardée 2, badge imposé 5,
// badge au choix 6, échange 3). AUCUN appel réel.
'use strict';

module.exports = [
  // 813 : éteint par défaut, allumé au clic, gardé dans la sauvegarde et le RAW, absent d'un ancien RAW, éteint sur une nouvelle carte.
  { nom: 'carte-rectifiee-bouton', image: true, page: async () => {
    const out = {}, b = () => document.getElementById('num-rectifiee'), vu = () => ({ allume: b().classList.contains('on'), appuye: b().getAttribute('aria-pressed'), tete: TMNum.tete().rectifiee === true, mention: TMNum.mention(TMErgo.templateName()) });
    await T.demarrer('green_normal'); TMNum.changeSerie('V2'); TMNum.changeNumero('70'); TMErgo.applyTitle('Catapulte');
    out.bouton = { texte: b().textContent, pres: b().parentNode.contains(document.getElementById('num-numero')) };
    out.parDefaut = vu();
    b().click(); out.allume = vu(); out.apercu = document.getElementById('num-apercu').textContent;
    out.teteEnregistree = JSON.parse(lastAutoSave)[0].rectifiee === true;
    // Aller-retour par le RAW, puis un ancien RAW sans le champ.
    const s = JSON.parse(lastAutoSave); resetProject(false); loadFrom(JSON.parse(JSON.stringify(s)), false); out.rouverte = vu();
    delete s[0].rectifiee; resetProject(false); loadFrom(JSON.parse(JSON.stringify(s)), false); out.ancienRaw = vu();
    b().click(); b().click(); out.eteint = vu(); out.teteEteinte = 'rectifiee' in JSON.parse(lastAutoSave)[0];
    TMNum.nouvelleCarte(true); out.nouvelleCarte = vu();
    // Sans numéro : la mention reste, à côté de la case vide.
    await T.demarrer('red_normal'); TMNum.quitterSerie(); TMNum.changeRectifiee(true); out.sansNumero = { case: TMNum.caseTexte(), mention: !!TMNum.mention('red_normal') };
    await T.demarrer('green_normal'); TMNum.changeSerie('V2'); TMNum.changeNumero('70'); TMErgo.applyTitle('Catapulte'); TMNum.changeRectifiee(true); T.deselectionner(); drawProject();
    return out;
  } },
  // 813 : place de la mention sur chaque modèle ; plus petite et plus basse sur les cartes bleues (bande courbe) ; rien sur une corporation ;
  // elle suit la case quand la hauteur de l'image change.
  { nom: 'carte-rectifiee-modeles', image: true, page: async () => {
    const out = { modeles: {} };
    for (const t of ['green_normal', 'green_small_bottom', 'green_big_bottom', 'green_xl_text', 'green_xl_art', 'blue_normal', 'blue_big_bottom', 'blue_big_top', 'blue_mid_top', 'blue_xl_top', 'blue_xl_art', 'red_normal', 'red_small_bottom', 'red_xl_text', 'red_xl_art', 'prelude', 'corporation']) {
      await T.demarrer(t); TMNum.changeSerie('V2'); TMNum.changeNumero('70'); TMNum.changeRectifiee(true);
      const n = TMErgo.templateName(), m = TMNum.mention(n), r = TMNum.caseRect(n);
      out.modeles[t] = m ? [m.taille, m.x, m.y, r.x - m.x, m.y - r.y] : null;
    }
    await T.demarrer('blue_mid_top'); TMNum.changeSerie('V2'); TMNum.changeNumero('70'); TMErgo.applyTitle('Catapulte'); TMNum.changeRectifiee(true); await T.attendreImages(); T.deselectionner(); drawProject();
    return out;
  } },
  // 814 : l'icône V2 est dans la grille des icônes d'extension et se pose comme les autres.
  { nom: 'extension-v2', image: true, page: async () => {
    await T.demarrer('green_normal'); const id = T.clic('icons_extensions/25_V2'); await T.attendreImages(); const l = aLayers[id]; T.deselectionner(); drawProject();
    const f = Catalogue.fiche('icons_extensions/25_V2'), j = Catalogue.fiche('icons_extensions/24_J');
    return { x: l.x, y: l.y, w: l.width, h: l.height, nom: f.fr || f.text, ia: f.ia, apresJ: Catalogue.numero('icons_extensions/25_V2') === Catalogue.numero('icons_extensions/24_J') + 1, jToujoursLa: !!j,
      dansLaBarre: !!document.getElementById('image' + T.idx('icons_extensions/25_V2')), bascule: (T.clic('icons_extensions/25_V2'), !T.trouver('icons_extensions/25_V2')), remise: !!TMErgo.extPoser('25_V2') };
  } },
  // 815 : tiret seulement quand la série finit par un chiffre ; les nouveaux noms et les anciens sont relus.
  { nom: 'fichiers-serie-chiffre', page: async () => {
    const out = {};
    out.codes = [['V2', 70], ['V2', 7], ['B', 7], ['Souscroute', 1], ['', 12], ['OF', 70], ['S3B', 5], ['V2', null]].map(a => [a[0], a[1], TMNum.codePour(a[0], a[1]), TMNum.nomPour('CARTE', a[0], a[1], 'Catapulte terrestre'), TMNum.nomPour('RAW', a[0], a[1], 'Catapulte terrestre')]);
    out.lus = ['CARTE_V2-070_CatapulteTerrestre.png', 'RAW_V2-070_CatapulteTerrestre.png', 'RAW_V2-070_X (1).png', 'CARTE_V2070_Ancien.png', 'CARTE_B07_X.png', 'RAW_Souscroute001_X.png', 'CardB07_X.png', 'Card012_X.png', 'CARTE_OF070_X.png', 'RAW_S3-005_X.png', 'C:\\cartes\\RAW_V2-070_X.png', 'Vapeur.png'].map(n => [n, TMNum.depuisNom(n)]);
    out.numeroDe = [['CARTE_V2-070_X.png', 'V2'], ['CARTE_V2070_Ancien.png', 'V2'], ['carte V2 12.png', 'V2'], ['V2_7.png', 'V2'], ['CARTE_OF070_X.png', 'OF'], ['CARTE_B07_X.png', 'B'], ['Titre sans numéro.png', 'V2']].map(a => [a[0], a[1], TMSeries.numeroDe(a[0], a[1].length === 1 ? a[1] : '', a[1])]);
    await T.demarrer('green_normal'); TMNum.changeSerie('V2'); TMNum.changeNumero('70'); TMErgo.applyTitle('Catapulte terrestre'); TMNum.majChamps();
    out.editeur = { case: TMNum.caseTexte(), image: document.getElementById('nom-export-image').textContent, raw: document.getElementById('nom-export-raw').textContent };
    // Aller-retour : le numéro lu dans le nom du fichier quand la tête n'en a pas.
    const s = JSON.parse(lastAutoSave); delete s[0].serie; delete s[0].num; TMNum.depuisSauvegarde(s[0], 'RAW_V2-070_CatapulteTerrestre.png'); out.depuisLeNom = [TMNum.etat().serie, TMNum.etat().num, TMNum.nomFichier('RAW')];
    return out;
  } },
  // 816 et 817 : valeurs fixes du barème, et rien d'autre ne change autour.
  { nom: 'bareme-pioche', page: async () => {
    const B = TMBalance.bareme().B, v = k => B[k] ? [B[k][0], B[k][1]] : null;
    return { card: v('card'), card_look: v('card_look'), card_targeted: v('card_targeted'), card_choice: v('card_choice'), card_swap: v('card_swap'), megacredits: v('megacredits'), vp: v('vp'), special_tile: v('special_tile') };
  } }
];
