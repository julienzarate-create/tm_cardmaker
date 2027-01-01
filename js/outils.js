"use strict";
// ============================================================
// OUTILS COMMUNS — petites fonctions utilisées par tous les fichiers (une seule copie de chacune)
// ============================================================
function $(id) { return document.getElementById(id); }
// Texte rendu inoffensif avant d'être inséré dans du HTML.
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
// Mémoire du navigateur (localStorage) sans jamais planter : lsSet(k, null) efface ; renvoie false si l'écriture échoue (mémoire pleine).
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { if (v !== null && window.TMMemoire && /quota/i.test(e && e.name)) TMMemoire.echec(e); return false; } }
// ============================================================
// CHARTE DE CRÉATION (points 743, 746, 747, 749 et 750, 31 décembre 2026) : LA source commune de tout ce que les IA du site reçoivent pour proposer
// un titre, un texte d'ambiance, une image ou un texte de règle. Elle remplace les anciennes consignes éparpillées (tableau avant / après :
// notes/consignes-avant-apres.md). L'auteur la lit et la modifie dans ⚙️ Paramètres → « Ma charte » ; elle est relue à CHAQUE demande, donc aucune
// consigne ne doit être assemblée une fois pour toutes au chargement : passer par TMCharte.pour([...]).
// Mémoire : ce navigateur (`tm_charte` = { section: texte } pour les seules sections modifiées), jamais le RAW.
// Une section vidée n'est simplement plus envoyée ; une section trop longue est coupée à MAX caractères : aucune demande ne casse.
// ============================================================
var TMCharte = {
  LS: 'tm_charte', MAX: 6000,
  SECTIONS: [['image', 'Image'], ['titre', 'Titre'], ['ambiance', 'Texte d’ambiance'], ['regle', 'Texte de règle'], ['references', 'Références']],
  // Version d'origine : la charte validée par Julien le 31 décembre 2026 (document « Charte de création des cartes »), exemples aimés et refusés compris.
  ORIGINE: {
    image: [
      '- L’image est ICONIQUE : en la voyant, on se dit « bah oui, le titre correspond parfaitement », puis on retrouve l’esprit des effets de la carte. Une seule scène réunit les deux. Le titre d’abord ; si la carte a plusieurs effets, un mélange de leur esprit.',
      '- L’idée est FORTE et DIRECTE : on montre la chose elle-même, de la façon la plus parlante. Trois façons directes : l’ACTION (quelque chose se passe), la CONSÉQUENCE (ce qui reste après), l’OBJET SYMBOLE (un seul objet qui dit tout). Varie-les d’une image à l’autre. La MÉTAPHORE (le diable pour un forage très profond) reste l’exception : une image sur 4 au plus, et seulement si elle se comprend à la seconde.',   // point 791
      '- Le contraire d’iconique est le « slop IA » : une image générique, sans idée, qui irait aussi bien à dix autres cartes.',
      '- Chaque objet a une raison d’être liée au titre ou à l’effet. S’il faut expliquer sa présence, l’idée est hors sujet.',
      '- La scène reste logique dans la vraie vie : une broyeuse ne recrache pas de pièces d’or. Une exagération passe si elle représente un élément de la carte et se comprend tout de suite : des nuages derrière les vitres d’un vaisseau pour l’oxygène, le diable pour les enfers.',
      '- Elle suggère la règle sans la paraphraser : elle ne redessine ni les icônes ni les quantités de la carte.',
      '- L’idée de la carte choisit la scène : un objet, un intérieur, l’espace ou un paysage. Mars n’a pas à apparaître.',
      '- Si la scène est dehors sur Mars, le climat est celui du moment où un joueur expert poserait la carte. Début de partie : Mars n’est pas encore transformée, sans verdure ni océan. Le décor varie : nuit, aube froide, coucher de soleil bleu, glace, roche sombre, intérieur d’une base, orbite. Le sol rouge est une possibilité parmi d’autres, jamais un réflexe. Milieu : premières plantes et premiers lacs. Fin de partie (le cas le plus fréquent) : verdure, océans, villes ouvertes. Un prérequis utile donne le climat : « −10 °C au maximum » veut dire une Mars encore froide, avec du gel ou de la neige. Une carte jouable à tout moment laisse le choix.',
      '- Un prérequis purement technique ne compte pas pour le décor : « 8 océans au maximum » sur une carte qui retire un océan évite seulement une situation impossible.',
      '- L’univers reste celui de Terraforming Mars (conquête et transformation de Mars, espace, corporations, science-fiction crédible), sauf pour une image poétique.',
      '- Un personnage a toujours un rôle dans l’idée. Si l’image marche aussi bien sans lui, il disparaît.',
      '- Peu de détails en général, davantage quand la carte le demande.',
      '- Des couleurs vives et un sujet bien détaché du fond, lisible sur une petite carte imprimée. Une image figée ou terne est toujours refusée.',
      '- Les couleurs sont NATURELLES et variées DANS chaque image : chaque chose a sa vraie couleur (feuillage vert, ciel bleu, métal gris, peau, lave orange), avec au moins trois teintes bien distinctes ; jamais une seule teinte qui baigne toute l’image. Le sujet a une autre teinte que le fond. D’une image à l’autre l’ambiance change aussi (heure, lumière, lieu), et une seule image sur 4 au plus tire vers l’orange ou le rouge.',   // point 791 (remplace « 4 couleurs dominantes différentes »)
      // Points 777, 779 et 780 (1er janvier 2027), tirés du journal de 34 cartes officielles illustrées.
      '- Le sujet se détache nettement du fond par la COULEUR ou par la LUMINOSITÉ : jamais un sujet verdâtre sur un fond verdâtre. L’arrière-plan est simple et peu détaillé ; il n’a pas à être sombre (un fond rougeâtre va très bien). Rien n’est ajouté pour décorer : ni planète, ni aurore, ni coucher de soleil, ni petits vaisseaux au loin.',
      '- Les badges de la carte ne sont pas un sujet : un badge Terre ne fait pas dessiner la Terre (de même Jovien, Vénus, Espace…), sauf si le titre en parle.',
      '- L’humour dépend de la carte, sans proportion fixe, et l’image montre toujours ce que dit le titre. Un gag réussi est un PERSONNAGE qui vit la situation (un liftier blasé, un livreur d’iceberg, un diable qui grelotte) ; un objet du quotidien mis à la place du sujet (boule de bowling, frein de vélo, moulin à poivre) est refusé. Cités, bâtiments et vaisseaux : une scène directe. Animaux et microbes : l’humour est plus libre.',
      '- Une ambiance violette est une possibilité seulement quand la carte DÉPENSE de l’énergie ou en diminue la production : sur une image des 4 au plus, et pas à chaque carte. Jamais pour une simple production d’énergie.',
      '- Les styles varient : des styles déjà aimés, et toujours une part de surprise. Un style mal noté devient rare sans être banni. Les styles enfantins (jouets, briques, peluches, figurines, 3D ronde et brillante) ne viennent jamais d’eux-mêmes : seulement si l’auteur les demande.',
      'CONTRÔLE AVANT DE DESSINER. Écarte et remplace toute idée qui : irait aussi bien à dix autres cartes ; montre un objet sans lien évident avec le titre ou l’effet ; contient un personnage sans rôle ; serait illogique dans la vraie vie ; ne fait que redessiner les icônes.',
      'Exemples pour une carte « Économie de budget » (s’en inspirer, ne jamais les recopier). BONS : des ciseaux qui coupent le plan d’une fusée ; un feutre rouge qui barre le plan d’une base ; un chantier arrêté avec le panneau « Budget épuisé ». MAUVAIS : une montgolfière-tirelire (sans lien), un laboratoire éteint (générique), une broyeuse qui recrache de l’or (illogique).'
    ].join('\n'),
    titre: [
      '- Il est iconique et dit ce que fait la carte : « Chaleur marine » plutôt que « Capture thermique océanique ».',
      '- Il nomme une chose, un lieu ou un événement, avec un mot qui frappe : un nom + un mot fort.',
      '- Un jeu de mots est bon s’il aide à comprendre : « Triopolis » pour trois cités, « Forage des enfers » pour creuser profond.',
      '- Une référence est connue de tous et colle directement à la carte ; jamais une référence qu’il faudrait expliquer, ni une marque plaquée.',
      '- Le titre colle aussi au décor de la carte : un titre de banque est hors sujet pour des pirates de l’espace.',
      '- Pas d’expression toute faite.',
      '- Les longueurs varient : beaucoup de titres courts, quelques longs.',
      '- Un article au début (Le, La, Les) seulement quand le titre sonne mieux avec lui : « Le Monolithe ». Sinon, pas d’article : « Moulin à carbone », « Dunes ».',
      'EXEMPLES (s’en inspirer, ne jamais les recopier), avec entre parenthèses la carte d’origine.',
      'Aimés : Tchernobyl-sur-Mars, Voisinage toxique, Périmètre irradié (Zone contaminée) ; Marée très basse, Évaporation massive (Sécheresse) ; Cités siamoises, Double agglomération (Mégalopole) ; Coupe budgétaire, Régime sec, Plan de rigueur (Économie de budget) ; Racket orbital, Abordage orbital, Flibustiers stellaires, Corsaires de Mars, Embuscade en orbite (Pirates de l’espace) ; Louvre martien, Cabinet de curiosités, Collection universelle (Musée planétaire) ; Robots hors la loi, Allergie au progrès, Terminator, Panique technologique (Technophobie) ; Taxe balnéaire, Front de mer (Pipeline).',
      'Refusés : Pas dans mon jardin, Se serrer la ceinture, Voisins de palier, Le grand plongeon annulé, La bourse ou le vide (expressions toutes faites) ; Mer d’Aral, Budapest martienne, Riviera martienne, Barberousse (référence inconnue ou faible) ; Prélèvement automatique (oublie le décor de pirates) ; Saint-Tropez-sur-Mars, Une nuit au musée ; Airbnb forcé, Butagaz martien (marque plaquée).'
    ].join('\n'),
    ambiance: [
      '- Il ne répète JAMAIS la carte, même en d’autres mots ou avec humour : ni prérequis, ni montant, ni prix, ni nombre de tuiles, ni ce que la carte donne, retire ou produit. Le joueur lit déjà tout cela sur la carte.',
      '- Sa longueur varie, sans point final : une ligne si la carte est chargée, deux ou trois quand il y a de la place.',
      '- Il part du sens exact du titre et reste crédible : une forêt synthétique est en plastique, on n’y entend pas de moteur.',
      '- Il provoque une réaction : un sourire, une image, une pique. Une phrase mystérieuse qui irait à n’importe quelle carte est du « slop IA », même bien écrite. Pas de faux profond.',
      '- Une seule idée, avec une chute claire : une chute, une référence ou un détail absurde.',
      '- Le ton varie d’une carte à l’autre : blague, cynisme, sérieux, poésie, petite histoire. Les blagues de budget, de service après-vente et de pot-de-vin restent rares.',
      '- Une référence garde sa forme la plus connue, même en anglais : « I’ll be back ».',
      'EXEMPLES (s’en inspirer, ne jamais les recopier), avec entre parenthèses la carte.',
      'Très aimés : « La dernière fois, ce sont des singes qui l’ont touché. Regardez où on en est » ; « Prière de ne pas toucher. Le dernier stagiaire corrige maintenant Einstein » (Le Monolithe) ; « On les a chassés de toutes les cités. Alors ils en ont bâti une, et ils ont gardé la clé » ; « Ici, personne ne demande ce que vous avez fait. C’est la seule règle, et la seule politesse » ; « Voleurs, menteurs, tricheurs : enfin un maire qui ressemble à ses électeurs » (Cité des bannis).',
      'Aimés : « Jamais deux sans toit » (Triopolis) ; « Sortie obligatoire par la boutique » (Musée planétaire) ; « Allô la Terre ? Non mais allô, quoi » (Réseaux sociaux) ; « Ctrl+C, Ctrl+Usine » (Systèmes Cyberia) ; « Purée, ça rapporte » (Patates) ; « Personne ne vous entendra crier au voleur » ; « Rendez l’argent, gardez l’oxygène » ; « Merci de ne pas nourrir les fossiles » ; « Indiana Jones est prié de tout reposer » ; « Avez-vous essayé de l’éteindre, puis de le brûler ? » ; « Ils ont eu peur du futur, alors ils l’ont débranché » ; « Baignade autorisée, sortie de l’eau déconseillée » ; « Les anciens racontent qu’ici, on entendait les vagues. Les enfants croient à une légende » ; « Zéro entretien, zéro feuille morte. Merci de ne pas fumer à proximité ».',
      'Refusés : « Dans le vide, même la loi finit par flotter » ; « Le silence est tombé sur la vallée, et il brille la nuit » (flou) ; « Il était là avant nous, et rien n’indique qu’il nous attendait » (faux profond) ; « Un enfant a collé son oreille contre l’écorce. Il n’a entendu qu’un moteur » (contresens : la forêt est en plastique) ; « Zéro oxygène » (paraphrase) ; « Au printemps, on passe l’aspirateur » ; « Le capitaine a un crochet, un perroquet et un casier ».'
    ].join('\n'),
    regle: [
      '- Les mots des cartes officielles françaises, toujours les mêmes d’une carte à l’autre.',
      '- Les pictogrammes et la phrase disent exactement la même chose, limites comprises (« MAX 2 »).',
      '- « Lorsque… » introduit un effet déclenché.',
      '- Ordre : le prérequis d’abord, puis les icônes de gauche à droite et de haut en bas, dans le sens de lecture.',
      '- Verbes : « Augmentez » et « Diminuez » pour une production, « Gagnez » et « Perdez » pour vos ressources, « Ajoutez » pour une ressource posée sur une carte, « Retirez » pour les ressources d’un joueur.',
      '- Nombres : en chiffres (« 1 microbe », « 2 titanes »). Seule exception : « une tuile », comme dans « Placez une tuile Océan ».',
      '- Astérisque et MAJUSCULES vont ensemble : l’astérisque dit que l’icône ne suffit pas, et le texte en majuscules donne ce qui manque (« ajoutez 4 animaux à une AUTRE carte »). Toute icône avec astérisque a son complément en majuscules dans la phrase, et inversement.',
      '- Majuscules sans astérisque : rares, seulement quand le texte remplace une icône ou annonce une permission inhabituelle.',
      '- Qui est concerné : vous, un adversaire ou tous les joueurs, sans doute possible. Un comptage de badges précise « y compris celui-ci » quand la carte se compte elle-même.',
      '- « Action : » pour ce qu’on active une fois par génération, « Effet : » pour ce qui est permanent.',
      '- Clarté : le plus d’informations possible dans le texte le plus court possible, sans aucune ambiguïté.'
    ].join('\n'),
    references: [
      '- Oui : clin d’œil, parodie, ambiance d’un film ou d’un jeu vidéo. Les références sont directes et assumées : on reconnaît l’œuvre au premier regard, par sa situation, son décor, ses couleurs et ses objets.',
      '- Familles bienvenues : mèmes Internet, pubs et slogans, répliques de films et de séries, moments d’histoire, conquête spatiale réelle, mythes et religions, informatique, administration et vie quotidienne, sport, jeux de société, théories du complot. Varie les familles d’une proposition à l’autre.',
      '- Romans et tableaux : seulement les plus célèbres, comme Frankenstein, La Joconde ou Le Cri. Chansons : à éviter.',
      '- Une référence est connue de tous, sert l’idée de la carte et se comprend sans explication. Toutes les cartes n’en ont pas besoin.',
      '- Un mème est redessiné : on reprend la situation avec des personnages originaux, jamais la photo ou le dessin d’origine.',
      '- Quatre voies pour une image à référence : 1) la PARODIE d’un personnage connu, reconnaissable, dans une situation drôle et décalée, dessinée à notre façon (la créature d’Alien au guichet de l’immigration martienne, son ticket à la main) ; 2) la SCÈNE CULTE sans le personnage (couloir suintant, trou d’acide dans le sol, détecteur de mouvement, queue qui disparaît dans un conduit) ; 3) les personnages du DOMAINE PUBLIC (Dracula, le monstre de Frankenstein, les Martiens de La Guerre des mondes), sans copier la version d’un film récent ; 4) les MARQUES en clin d’œil ou en détournement, sans air de produit officiel.',
      '- Limite : jamais la copie exacte, trait pour trait, d’un personnage protégé ou d’une image existante.'
    ].join('\n')
  },
  // Points 751 et 765 : règles ajoutées à la charte d'origine APRÈS sa première version. Une partie que l'auteur a modifiée dans « Ma charte » est gardée
  // telle quelle dans son navigateur : sans ce rattrapage, elle ne recevrait jamais la nouvelle règle. Au chargement (une seule fois par numéro de
  // version, `tm_charte_v`) : `ancien` présent dans SON texte → remplacé par `nouveau` ; sinon `nouveau` est ajouté après sa dernière règle (ligne « - »).
  // Rien d'autre de son texte ne change. Toute nouvelle règle validée par Julien s'ajoute ICI (numéro suivant) en plus d'ORIGINE.
  LS_V: 'tm_charte_v',
  MAJ: [
    { v: 1, k: 'titre', nouveau: '- Un article au début (Le, La, Les) seulement quand le titre sonne mieux avec lui : « Le Monolithe ». Sinon, pas d’article : « Moulin à carbone », « Dunes ».' },
    { v: 1, k: 'image', ancien: 'Début de partie : sol rouge et dômes.', nouveau: 'Début de partie : Mars n’est pas encore transformée, sans verdure ni océan. Le décor varie : nuit, aube froide, coucher de soleil bleu, glace, roche sombre, intérieur d’une base, orbite. Le sol rouge est une possibilité parmi d’autres, jamais un réflexe.' },
    { v: 1, k: 'image', nouveau: '- Les couleurs varient d’une image à l’autre : sur 4 images, 4 couleurs dominantes différentes, et une seule au plus tire vers l’orange ou le rouge.' },
    { v: 2, k: 'image', nouveau: '- Le sujet se détache nettement du fond par la COULEUR ou par la LUMINOSITÉ : jamais un sujet verdâtre sur un fond verdâtre. L’arrière-plan est simple et peu détaillé ; il n’a pas à être sombre (un fond rougeâtre va très bien). Rien n’est ajouté pour décorer : ni planète, ni aurore, ni coucher de soleil, ni petits vaisseaux au loin.' },
    { v: 2, k: 'image', nouveau: '- Les badges de la carte ne sont pas un sujet : un badge Terre ne fait pas dessiner la Terre (de même Jovien, Vénus, Espace…), sauf si le titre en parle.' },
    { v: 2, k: 'image', nouveau: '- L’humour dépend de la carte, sans proportion fixe, et l’image montre toujours ce que dit le titre. Un gag réussi est un PERSONNAGE qui vit la situation (un liftier blasé, un livreur d’iceberg, un diable qui grelotte) ; un objet du quotidien mis à la place du sujet (boule de bowling, frein de vélo, moulin à poivre) est refusé. Cités, bâtiments et vaisseaux : une scène directe. Animaux et microbes : l’humour est plus libre.' },
    { v: 2, k: 'image', nouveau: '- Une ambiance violette est une possibilité seulement quand la carte DÉPENSE de l’énergie ou en diminue la production : sur une image des 4 au plus, et pas à chaque carte. Jamais pour une simple production d’énergie.' },
    // Point 791 (1er janvier 2027) : couleurs naturelles et plusieurs teintes par image (mesuré : 3 teintes voisines couvraient 94 % des zones
    // colorées de 368 brouillons) ; idée directe plutôt que métaphore. Une règle que l'auteur a réécrite lui-même dans « Ma charte » n'est pas touchée.
    { v: 3, k: 'image', ancien: '- Les couleurs varient d’une image à l’autre : sur 4 images, 4 couleurs dominantes différentes, et une seule au plus tire vers l’orange ou le rouge.', nouveau: '- Les couleurs sont NATURELLES et variées DANS chaque image : chaque chose a sa vraie couleur (feuillage vert, ciel bleu, métal gris, peau, lave orange), avec au moins trois teintes bien distinctes ; jamais une seule teinte qui baigne toute l’image. Le sujet a une autre teinte que le fond. D’une image à l’autre l’ambiance change aussi (heure, lumière, lieu), et une seule image sur 4 au plus tire vers l’orange ou le rouge.' },
    { v: 3, k: 'image', ancien: '- Quatre façons marchent aussi bien : l’ACTION (quelque chose se passe), la CONSÉQUENCE (ce qui reste après), la MÉTAPHORE (le diable pour un forage très profond), l’OBJET SYMBOLE (un seul objet qui dit tout). Varie-les d’une image à l’autre.', nouveau: '- L’idée est FORTE et DIRECTE : on montre la chose elle-même, de la façon la plus parlante. Trois façons directes : l’ACTION (quelque chose se passe), la CONSÉQUENCE (ce qui reste après), l’OBJET SYMBOLE (un seul objet qui dit tout). Varie-les d’une image à l’autre. La MÉTAPHORE (le diable pour un forage très profond) reste l’exception : une image sur 4 au plus, et seulement si elle se comprend à la seconde.' }
  ],
  mettreAJour: function () {
    var vu = Number(lsGet(TMCharte.LS_V)) || 0, max = TMCharte.MAJ.reduce(function (m, x) { return Math.max(m, x.v); }, 0); if (vu >= max) return;
    var o = TMCharte.tout(), change = false;
    TMCharte.MAJ.forEach(function (m) {
      var t = o[m.k]; if (m.v <= vu || typeof t !== 'string' || !t.trim() || t.indexOf(m.nouveau) >= 0) return;
      if (m.ancien) { if (t.indexOf(m.ancien) >= 0) { o[m.k] = t.replace(m.ancien, m.nouveau); change = true; } return; }
      var l = t.split('\n'), i = l.length - 1; while (i >= 0 && !/^\s*- /.test(l[i])) i--;
      l.splice(i < 0 ? l.length : i + 1, 0, m.nouveau); o[m.k] = l.join('\n'); change = true;
    });
    if (change) { Object.keys(o).forEach(function (k) { if (TMCharte.ORIGINE[k] && o[k].trim() === TMCharte.ORIGINE[k].trim()) delete o[k]; }); lsSet(TMCharte.LS, Object.keys(o).length ? JSON.stringify(o) : null); }
    lsSet(TMCharte.LS_V, String(max));
  },
  tout: function () { try { var o = JSON.parse(lsGet(TMCharte.LS) || 'null'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } },
  modifiee: function (k) { return typeof TMCharte.tout()[k] === 'string'; },
  // Texte d'une section tel que l'auteur le voit (le sien s'il l'a modifiée, sinon celui d'origine).
  lire: function (k) { var t = TMCharte.tout()[k]; return typeof t === 'string' ? t : (TMCharte.ORIGINE[k] || ''); },
  // texte === null : retour à la version d'origine de cette section.
  ecrire: function (k, texte) {
    if (!TMCharte.ORIGINE[k]) return;
    var o = TMCharte.tout(); texte = texte == null ? null : String(texte).replace(/\r\n?/g, '\n');
    if (texte === null || texte.trim() === TMCharte.ORIGINE[k].trim()) delete o[k]; else o[k] = texte;
    lsSet(TMCharte.LS, Object.keys(o).length ? JSON.stringify(o) : null);
  },
  origine: function () { lsSet(TMCharte.LS, null); },
  // Ce qui part vraiment à l'IA pour une section : sans espaces inutiles, coupé à MAX caractères.
  envoyee: function (k) { var t = TMCharte.lire(k).replace(/[ \t]+\n/g, '\n').trim(); return t.length > TMCharte.MAX ? t.slice(0, TMCharte.MAX) : t; },
  // sections : liste de clés. Le bloc donné aux IA ; chaîne vide si toutes les sections demandées sont vides.
  pour: function (sections) {
    var l = [];
    TMCharte.SECTIONS.forEach(function (s) { if (sections.indexOf(s[0]) < 0) return; var t = TMCharte.envoyee(s[0]); if (t) l.push('[' + s[1].toUpperCase() + ']\n' + t); });
    if (!l.length) return '';
    if (sections.indexOf('image') >= 0 && window.TMCorrections) { var c = TMCorrections.consigne(); if (c) l.push(c); }   // point 777
    return 'CHARTE DE CRÉATION DE L’AUTEUR. Ce sont SES règles : elles passent avant tes habitudes, et seule une consigne qu’il écrit pour cette carte passe avant elles. Les exemples montrent l’esprit voulu : inspire-t’en, ne les recopie jamais.\n' + l.join('\n') + '\nFIN DE LA CHARTE.\n';
  },
  // Point 747 : le contrôle se fait dans la même demande, sans appel payant de plus. quoi : 'textes' ou 'images'.
  controle: function (quoi) {
    return 'CONTRÔLE AVANT DE RÉPONDRE : relis chaque proposition contre la charte, et REMPLACE avant de répondre ' + (quoi === 'images'
      ? 'toute image qui irait aussi bien à dix autres cartes, qui montre un objet sans lien évident avec le titre ou l’effet, un personnage sans rôle, une scène illogique dans la vraie vie, ou qui ne fait que redessiner les icônes. '
      : 'tout titre qui irait aussi bien à dix autres cartes, qui est une expression toute faite, une référence à expliquer ou qui oublie le décor de la carte ; et tout texte d’ambiance qui redit la carte, qui est flou ou faussement profond, ou qui contredit le sens exact du titre. ');
  }
};
// Point 777 (1er janvier 2027) : les CORRECTIONS D'IMAGE de l'auteur servent aux images suivantes. Quand il écrit ou dicte une correction dans
// « Modifier l'illustration » (à droite de la carte) et que la carte est ensuite validée avec l'image corrigée, la phrase est « gardée ».
// Dès que des corrections gardées viennent d'au moins DEUX cartes, les dernières partent avec la partie Image de la charte : l'IA applique
// d'office celles qui se répètent, pas celles qui ne valaient que pour une carte. Liste visible et effaçable dans ⚙️ Paramètres → « Ma charte ».
// Mémoire : ce navigateur seulement (`tm_corrections_image`), jamais le RAW. { c: carte, t: phrase, i: image obtenue, b: image de départ, g: gardée, d: date }
var TMCorrections = {
  LS: 'tm_corrections_image', MAX: 60, ENVOI: 12,
  lire: function () { try { var l = JSON.parse(lsGet(TMCorrections.LS) || '[]'); return Array.isArray(l) ? l.filter(function (x) { return x && typeof x.t === 'string'; }) : []; } catch (e) { return []; } },
  ecrire: function (l) { lsSet(TMCorrections.LS, l.length ? JSON.stringify(l.slice(-TMCorrections.MAX)) : null); document.dispatchEvent(new CustomEvent('tm-corrections')); },
  noter: function (carte, texte, image, base) {
    texte = String(texte || '').replace(/\s+/g, ' ').trim().slice(0, 240); if (!texte || !carte || !image) return;
    TMCorrections.ecrire(TMCorrections.lire().concat([{ c: carte, t: texte, i: image, b: base || '', g: 0, d: Date.now() }]));
  },
  // La carte est validée avec l'image `image` : cette correction est gardée, et celles dont elle est la suite (correction d'une image déjà corrigée).
  garder: function (carte, image) {
    var l = TMCorrections.lire(), cur = image, change = false, tours = 0;
    while (cur && tours++ < 20) { var e = l.filter(function (x) { return x.c === carte && x.i === cur; })[0]; if (!e) break; if (!e.g) { e.g = 1; change = true; } cur = e.b; }
    if (change) TMCorrections.ecrire(l);
  },
  gardees: function () { return TMCorrections.lire().filter(function (x) { return x.g; }); },
  oublier: function (d) { TMCorrections.ecrire(TMCorrections.lire().filter(function (x) { return x.d !== d; })); },
  consigne: function () {
    var l = TMCorrections.gardees(), cartes = {}; l.forEach(function (x) { cartes[x.c] = 1; });
    if (Object.keys(cartes).length < 2) return '';
    return '[CORRECTIONS DÉJÀ DEMANDÉES PAR L’AUTEUR]\nSur ses dernières images, l’auteur a demandé ces corrections, et il a gardé l’image corrigée : ' + l.slice(-TMCorrections.ENVOI).map(function (x) { return '« ' + x.t + ' »'; }).join(' ; ') +
      '.\nQuand plusieurs disent la même chose, applique-la d’office aux nouvelles images. Une correction qui ne valait que pour sa carte (un objet précis à ajouter ou à retirer) ne se reporte pas.';
  }
};
document.addEventListener('tm-carte-validee', function (e) {
  try { var r = e.detail; if (!r || !r.json || !TMCorrections.lire().some(function (x) { return x.c === r.id && !x.g; })) return;
    JSON.parse(r.json).forEach(function (l) { if (l && l._atlId) TMCorrections.garder(r.id, l._atlId); }); } catch (err) { console.warn('[TM]', err); }
});
try { TMCharte.mettreAJour(); } catch (e) {}   // points 751 et 765 : la charte modifiée par l'auteur reçoit les nouvelles règles, une seule fois
// Point 545 : la couleur de la carte décide du genre de titre (titres, associations, avis, générateur). Règle de Julien gardée hors charte.
var REGLE_COULEUR = 'COULEUR ET TITRE : une carte VERTE ou BLEUE reste en jeu ; son titre nomme quelque chose qui DURE : une entité, un métier, un lieu, une machine, une technologie (« Ferrailleur », « Fonderie orbitale »), jamais une action faite une seule fois (« Ferraille à vendre »). ' +
  'Une carte ROUGE (événement) se joue une fois : son titre nomme un événement ou une action ponctuelle (« Ferraille à vendre », « Pluie de comètes »).';
// Point 751 (remplace le 342) : l'article en début de titre est permis quand il sonne mieux (« Le Monolithe ») : la règle est dans la charte, partie
// Titre, et le site ne retire plus rien du titre proposé. REGLE_ARTICLE n'existe plus ; le champ "reference" des réponses reste lu par compatibilité mais ne change plus rien.
// Point 697 (30 décembre 2026), réécrit pour la charte : la méthode. On part de la règle de la carte ; le titre la dit, l'image colle d'abord au titre.
var REGLE_D_ABORD = 'MÉTHODE : avant toute idée, dis-toi en une phrase simple ce que la règle de la carte change pour le joueur (ce qu’elle permet, donne, retire ou interdit, et ce qu’elle a de particulier). ' +
  'Le TITRE dit cette règle. L’IMAGE colle d’abord au titre, puis à l’esprit de la règle, sans jamais redessiner les icônes. Rien ne part d’un thème voisin ni d’un simple mot de la carte. ' +
  'Exemple validé : une carte permet de réclamer un QUATRIÈME objectif alors que la partie n’en prévoit que trois ; bon dessin : un podium à trois marches et un quatrième qui fait la fête à côté ; mauvais dessin : une fusée ou un trophée, qui iraient à n’importe quelle carte. ';
// Personnes réelles : règle inchangée par la charte (point 749).
var PERSONNES_REELLES = 'PERSONNE RÉELLE : elle garde son vrai nom et elle est évoquée ou montrée avec respect : ni insulte, ni accusation, ni fait inventé qui lui nuirait, jamais ridiculisée ni dans une situation dégradante. ';
// Point 765 (31 décembre 2026) : images trop souvent orangées. La règle de fond est dans la charte (partie Image) ; ici, la MÉMOIRE des couleurs :
// le site mesure la couleur dominante de chaque illustration dessinée (noter, appelé par drawOne) et garde les dernières dans ce navigateur
// (`tm_couleurs_recentes`), comme il garde les styles récents. consigne(nb) les donne à l'IA qui imagine les scènes, pour qu'elle change de dominante.
// Mesure : petite copie de l'image, teinte de chaque point pesée par sa vivacité ; rien n'est envoyé nulle part, rien n'est écrit dans la carte.
var TMCouleurs = {
  LS: 'tm_couleurs_recentes', MAX: 8,
  recentes: function () { try { var l = JSON.parse(lsGet(TMCouleurs.LS) || '[]'); return Array.isArray(l) ? l.filter(function (x) { return typeof x === 'string'; }) : []; } catch (e) { return []; } },
  // Nom de la famille de couleur d'une teinte (0 à 360).
  famille: function (h) { return h < 50 || h >= 335 ? 'orange ou rouge' : h < 75 ? 'jaune' : h < 165 ? 'vert' : h < 200 ? 'turquoise' : h < 265 ? 'bleu' : 'violet ou rose'; },
  // data : pixels RGBA. Rend la famille dominante, ou « gris ou sombre » quand l'image a peu de couleur.
  dominante: function (data) {
    var poids = {}, total = 0, n = 0;
    for (var i = 0; i < data.length; i += 4) {
      var r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; n++;
      if (d < 0.08 || mx < 0.12) continue;
      var h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4, f = TMCouleurs.famille(h * 60), w = d * mx;
      poids[f] = (poids[f] || 0) + w; total += w;
    }
    if (!n || total / n < 0.04) return 'gris ou sombre';
    return Object.keys(poids).sort(function (a, b) { return poids[b] - poids[a]; })[0];
  },
  mesurer: function (url) {
    return new Promise(function (ok) {
      var im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = function () { try { var c = document.createElement('canvas'); c.width = 48; c.height = 32; var x = c.getContext('2d'); x.drawImage(im, 0, 0, 48, 32); ok(TMCouleurs.dominante(x.getImageData(0, 0, 48, 32).data)); } catch (e) { ok(null); } };
      im.onerror = function () { ok(null); }; im.src = url;
    });
  },
  noter: function (url) { return TMCouleurs.mesurer(url).then(function (f) { if (f) lsSet(TMCouleurs.LS, JSON.stringify(TMCouleurs.recentes().concat([f]).slice(-TMCouleurs.MAX))); return f; }); },
  // nb : nombre d'images demandées d'un coup.
  consigne: function (nb) {
    var l = TMCouleurs.recentes(), chaud = l.slice(-3).indexOf('orange ou rouge') >= 0;
    // Point 791 : plus de « n couleurs dominantes différentes » (chaque image devenait monochrome) : couleurs naturelles, plusieurs teintes par image.
    return 'COULEURS (voir la charte) : chaque image a des couleurs NATURELLES et au moins trois teintes bien distinctes (chaque chose garde sa vraie couleur) ; jamais une image baignée d’une seule teinte, et le sujet a une autre teinte ou une autre luminosité que le fond. ' +
      (nb > 1 ? 'L’ambiance change d’une image à l’autre (heure, lumière, lieu), et une seule au plus tire vers l’orange ou le rouge. ' : 'L’ambiance change d’une image à l’autre. ') +
      (l.length ? 'Teinte la plus présente des dernières images dessinées sur ce site, de la plus ancienne à la plus récente : ' + l.join(', ') + '. ' + (chaud ? 'L’orange et le rouge viennent de servir : ' + (nb > 1 ? 'aucune de ces images ne tire vers l’orange ou le rouge, sauf si la carte l’exige vraiment (lave, incendie). ' : 'pas d’image qui tire vers l’orange ou le rouge cette fois, sauf si la carte l’exige vraiment (lave, incendie). ') : 'Change d’ambiance par rapport aux plus récentes. ') : '') +
      'Écris dans la description de chaque scène la lumière et les couleurs des principaux éléments : celle du sujet, celle du fond, et une troisième qui tranche (ex. « a green fern in a white ceramic pot, warm yellow lamp, deep blue window behind »). Jamais de voile coloré sur toute l’image. ';
  }
};
// Point 698 : images lisibles sur une petite carte imprimée (réglage technique : taille d'impression, mots écrits dans l'image).
var IMAGE_PETITE = 'PETITE CARTE IMPRIMÉE : l’image est vue en 6 cm de large et comprise d’un coup d’œil : une seule idée, un sujet assez grand. VARIE la composition d’une image à l’autre : ce n’est pas une recette. ' +
  'Un mot ou une marque écrits dans l’image sont permis s’ils restent discrets, ou s’ils sont la blague elle-même (ex. un panneau « Budget épuisé ») ; donne alors le mot exact entre guillemets dans la description de la scène. Sinon, pas de texte. ';
// Les deux belles images (point 720), réécrites pour la charte : une action ou une idée forte ; un personnage seulement s'il a un rôle.
var IMAGE_BELLE = { action: ' One single clear idea caught at its strongest moment, instantly readable at a glance even in small print. Vivid, saturated, contrasting colours, strong clear lighting, clean uncluttered background.',
  personnage: ' One expressive character who plays a real part in the idea, in a funny situation, clear body language and facial expression, grown-up illustration (not childish, not toy-like), instantly readable at a glance even in small print. Vivid, saturated, contrasting colours, strong clear lighting, clean uncluttered background.' };
// Point 749 (remplace « vrais noms » du 623 et « personnage de fiction jamais nommé » du 121) : comment écrire la description d'une image à référence.
// Si OpenAI refuse, drawOne (aide-ecriture.js) relance seul la même scène avec une créature originale, une seule fois.
var IMAGE_REFERENCES = 'IMAGE À RÉFÉRENCE (voir la charte) : dans la description de la scène, en anglais, NOMME ce qui doit être reconnu : l’œuvre, le personnage parodié, le personnage du domaine public, la marque détournée, le lieu ou la personne réelle (ex. « a parody of the Alien xenomorph, redrawn in our own style, queuing at a Martian immigration desk, holding a paper ticket »). ' +
  'Un personnage protégé n’apparaît QUE en parodie : situation drôle et décalée, dessin à notre façon ; n’écris jamais « exact », « faithful », « identical », « movie still », « official » ni « in the style of » l’œuvre. Sinon, prends la scène culte sans le personnage. ' +
  'Un mème : la situation, rejouée par des personnages originaux. Une marque : un clin d’œil ou un détournement, jamais une publicité ni un produit officiel. Si le générateur d’images refuse, le site relance seul la même scène avec une créature originale. ' + PERSONNES_REELLES;
// Point 692, réécrit pour la charte : pas de quota de références ; les familles permises sont dans la charte.
// nb = 1 : seulement si la référence s'impose.
function melangeImages(nb, mot) {
  var k = Math.max(1, Math.floor(nb / 4));
  return nb > 1 ? 'RÉFÉRENCES, AVEC RETENUE : AU PLUS ' + k + ' des ' + nb + ' ' + mot + ' montre une référence connue, et SOUVENT AUCUNE : seulement si elle s’impose vraiment pour cette carte, jamais pour remplir un quota. ' +
    'Prends-la dans les familles de la charte, en changeant de famille d’une fois à l’autre. Les autres ' + mot + ' sont LIBRES : la meilleure scène pour cette carte. ' +
    'Si le titre de la carte fait déjà une référence, une image peut coller exactement à celle-là. '
    : 'Si le titre de la carte fait une référence connue, l’image colle exactement à elle ; sinon, une référence connue seulement si elle s’impose pour cette carte, ou bien une scène libre. ';
}
function sansArticle(titre) { return String(titre || '').trim(); }
// Points 713 et 724 (31 décembre 2026) : « Ton des textes d'ambiance » (Paramètres, « Ajouter une carte et l'optimiser »), relu à chaque demande.
// Absent = « Au hasard » : tons mélangés, selon la carte. Un ton choisi est imposé à TOUT texte d'ambiance proposé par une IA (Écriture, optimisation
// et préchargement, avis, générateur) ; seule une consigne écrite pour la carte y fait exception.
var TMTon = {
  LS: 'tm_ton_ambiance',
  // Menu principal, puis second menu sous « Humour » : [clé, nom affiché, explication].
  MENU: [
    ['', 'Au hasard', 'les tons sont mélangés, selon la carte.'],
    ['humour', 'Humour', 'des textes drôles ; le second menu précise quel humour.'],
    ['serieux', 'Sérieux', 'sobre, sans humour, comme beaucoup de cartes officielles.'],
    ['poetique', 'Poétique', 'des images et des sensations, un peu de rêve.'],
    ['epique', 'Épique', 'la grandeur de la conquête de Mars, l’exploit, la légende.']
  ],
  HUMOURS: [
    ['humour', 'Tous les humours', 'les humours sont mélangés, sans toujours revenir au même.'],
    ['economique', 'Économique', 'l’argent, les coûts, les budgets, la rentabilité.'],
    ['decale', 'Décalé', 'l’absurde, le quotidien au milieu de la conquête spatiale.'],
    ['cynique', 'Cynique et corporatiste', 'la langue de bois et la mauvaise foi des corporations.']
  ],
  // [clé, étiquette d'une proposition, consigne pour l'IA]. Les clés economique, decale, cynique, serieux datent du point 713 : elles restent lues.
  TONS: [
    ['economique', 'humour économique', 'l’argent, les coûts, les budgets, les factures, les subventions, la rentabilité absurde'],
    ['decale', 'humour décalé', 'l’absurde pince-sans-rire, un détail du quotidien au milieu de la conquête spatiale, un point de vue inattendu'],
    ['cynique', 'humour cynique', 'la voix d’une corporation sans scrupule : langue de bois, communiqué officiel, mauvaise foi, profit avant tout'],
    ['serieux', 'sérieux', 'sobre, évocateur, scientifique, sans aucune blague ni ironie'],
    ['poetique', 'poétique', 'une image ou une sensation, de la douceur ou de la mélancolie, un rythme soigné, sans blague'],
    ['epique', 'épique', 'le souffle de la conquête, l’exploit, la légende qu’on racontera plus tard, sans blague']
  ],
  lire: function () { var v = lsGet(TMTon.LS); return v === 'humour' || TMTon.TONS.some(function (c) { return c[0] === v; }) ? v : ''; },
  // Choix du menu principal pour la valeur gardée (un humour précis = « Humour »).
  categorie: function () { var v = TMTon.lire(); return TMTon.HUMOURS.some(function (h) { return h[0] === v; }) ? 'humour' : v; },
  nom: function () {
    var v = TMTon.lire(), c = TMTon.categorie(), n = function (l, k) { return l.filter(function (x) { return x[0] === k; })[0][1]; };
    return n(TMTon.MENU, c) + (c === 'humour' ? ' (' + n(TMTon.HUMOURS, v).toLowerCase() + ')' : '');
  },
  choisir: function (v) { lsSet(TMTon.LS, v || null); },
  // nb : nombre de textes demandés d'un coup.
  consigne: function (nb) {
    var v = TMTon.lire(), c = TMTon.TONS.filter(function (x) { return x[0] === v; })[0];
    function dit(x) { return x[1] + ' (' + x[2] + ')'; }
    var tete = 'TON IMPOSÉ PAR L’AUTEUR : ' + (nb > 1 ? 'CHAQUE texte d’ambiance que tu écris est' : 'le texte d’ambiance que tu écris est') + ' dans ce ton et aucun autre : ';
    var fin = '. Ce ton passe avant toute autre règle de style ; seule une idée ou une consigne de l’auteur écrite pour cette carte peut en demander un autre.';
    if (v === 'humour') return tete + 'humour. ' + (nb > 1 ? 'VARIE l’humour d’un texte à l’autre' : 'Choisis l’humour qui va le mieux à cette carte') + ' : ' + TMTon.TONS.slice(1, 3).map(dit).join(' ; ') + ', ou tout autre humour qui colle à la carte ; l’humour d’argent (budgets, factures, pots-de-vin) reste rare' + fin + TMTon.sien(nb);
    if (v) return tete + dit(c) + fin + (TMTon.categorie() === 'humour' ? TMTon.sien(nb) : '');
    // Réécrit pour la charte : l'humour d'argent n'est plus un ton à part entière du mélange, la petite histoire entre dans chaque ton.
    return 'TON DES TEXTES D’AMBIANCE : choisis selon la carte parmi : ' + TMTon.TONS.slice(1).map(dit).join(' ; ') + '. Une petite histoire avec une chute va avec chacun de ces tons.' + (nb > 1 ? ' MÉLANGE ces tons d’un texte à l’autre ; l’humour d’argent (' + TMTon.TONS[0][2] + ') reste rare : un texte au plus, classé « ' + TMTon.TONS[0][1] + ' ».' : ' Prends celui qui va le mieux à cette carte ; l’humour d’argent (budgets, factures) reste rare.') + TMTon.sien(nb);
  },
  // ---------- Point 722 : l'humour de l'auteur, sans enfermer ----------
  // Textes d'ambiance écrits à la main sur des cartes validées (rangés par js/journal-apprentissage.js, restent dans ce navigateur). Au plus 3 textes sur 10
  // s'en inspirent, jamais recopiés ; les autres sont libres. Rien pour un ton sans humour, ni pour un texte demandé tout seul.
  LS_SIENS: 'tm_ambiances_main', SIENS_MAX: 150, _tour: null,
  siens: function () { try { var l = JSON.parse(lsGet(TMTon.LS_SIENS) || '[]'); return Array.isArray(l) ? l.filter(function (t) { return typeof t === 'string' && t; }) : []; } catch (e) { return []; } },
  retenir: function (textes) {
    var l = TMTon.siens();
    [].concat(textes || []).forEach(function (t) { t = String(t || '').replace(/\s+/g, ' ').trim(); if (t.length < 8 || t.length > 220) return; l = l.filter(function (x) { return x !== t; }); l.push(t); });
    lsSet(TMTon.LS_SIENS, JSON.stringify(l.slice(-TMTon.SIENS_MAX)));
  },
  sien: function (nb) {
    var k = Math.floor((nb || 1) * 0.3), l = TMTon.siens(), n = Math.min(6, l.length), ex = []; if (!k || l.length < 3) return '';
    // Exemples différents à chaque demande : un pas premier avec la liste parcourt tout avant de revenir.
    if (TMTon._tour === null) TMTon._tour = Math.floor(Date.now() / 60000) % 1000;
    var t = TMTon._tour++; for (var i = 0; i < n; i++) ex.push(l[(t * n + i) % l.length]);
    return ' HUMOUR DE L’AUTEUR, AVEC RETENUE : voici des textes qu’il a écrits lui-même : ' + ex.map(function (x) { return '« ' + x + ' »'; }).join(' ; ') + '. AU PLUS ' + k + ' des ' + nb + ' textes s’inspire' + (k > 1 ? 'nt' : '') + ' de leur ESPRIT (l’angle, le rythme, la chute), sans jamais recopier ni ces phrases, ni leurs mots, ni leur construction. ' +
      'Les ' + (nb - k) + ' autres sont LIBRES et ne leur ressemblent pas : d’autres idées, d’autres constructions, d’autres sortes d’humour ; ne reviens pas toujours à la même blague.';
  }
};
TMTon.NOMS = TMTon.TONS.map(function (c) { return c[1]; });
// Textes par défaut connus pour un rôle (« description », « flavor », « card_name », « effect_action »), en français et en anglais.
function knownTexts(key) {
  var out = [];
  if (I18N.fr["default_" + key]) out.push(I18N.fr["default_" + key]);
  if (typeof DEFAULT_CARD_TEXTS !== "undefined" && DEFAULT_CARD_TEXTS[key]) out = out.concat(DEFAULT_CARD_TEXTS[key]);
  return out;
}

// ---------- Appel à Claude (API Anthropic), le même pour l'import, l'équilibrage, le générateur et l'aide à l'écriture ----------
var TMClaude = {
  URL: 'https://api.anthropic.com/v1/messages',
  VERSION: '2026-10-21',
  // o = { key, model, maxTokens, effort, system : function () → texte de la consigne, schema : function () → schéma JSON de la réponse,
  //       content : function (avecSchema) → contenu du message, signal (facultatif, pour annuler) }
  // Demande d'abord une réponse au format imposé (schéma) ; si l'API refuse ce format, redemande le JSON dans le texte.
  // Renvoie une promesse de { res, data }.
  appeler: function (o) {
    function envoyer(avecSchema) {
      var body = {
        model: o.model,
        max_tokens: o.maxTokens,
        output_config: { effort: o.effort },
        system: [{ type: 'text', text: o.system(), cache_control: { type: 'ephemeral' } }],
        messages: [{ role: 'user', content: o.content(avecSchema) }]
      };
      if (avecSchema) body.output_config.format = { type: 'json_schema', schema: o.schema() };
      return fetch(TMClaude.URL, {
        method: 'POST', signal: o.signal,
        headers: { 'content-type': 'application/json', 'x-api-key': o.key, 'anthropic-version': TMClaude.VERSION, 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify(body)
      }).then(function (res) { return res.json().catch(function () { return {}; }).then(function (data) { return { res: res, data: data }; }); });
    }
    return envoyer(true).then(function (r) {
      if (!r.res.ok && r.res.status === 400 && /output_config|format|schema/i.test(JSON.stringify(r.data))) return envoyer(false);
      // Format imposé non tenu : réponse inutilisable. Redemandée une fois ; les deux appels sont comptés dans le prix.
      if (r.res.ok && r.data.stop_reason === 'schema_enforcement_failed') return envoyer(true).then(function (r2) {
        var u = r.data.usage || {}, v = r2.data.usage || (r2.data.usage = {});
        ['input_tokens', 'output_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens'].forEach(function (k) { v[k] = (v[k] || 0) + (u[k] || 0); });
        if (r2.data.stop_reason === 'schema_enforcement_failed') r2.data.content = [];   // jamais lue : l'appelant dit « réponse illisible »
        return r2;
      });
      return r;
    });
  }
};

// ---------- Point 299 : messages d'erreur des API (OpenAI et Claude) ----------
// Une phrase claire en français, puis le message exact d'origine et le code, pour pouvoir chercher la cause.
// Un 429 n'a pas toujours la même cause : plus de crédit / plafond de dépense (inutile de réessayer) ou trop de demandes
// en peu de temps (réessayer dans une minute). TMErreurApi.lire(fournisseur, status, données) → { texte, plafond, trop, code }.
// TMErreurApi.erreur(...) → objet Error prêt à lancer (status, plafond, trop, stopSerie gardés dessus).
var TMErreurApi = {
  lire: function (fournisseur, status, d) {
    var oai = fournisseur === 'openai', nom = oai ? 'OpenAI' : 'Claude (Anthropic)';
    var er = (d && d.error) || {}, brut = String(er.message || (typeof d === 'string' ? d : '') || '').trim();
    var code = [status, er.code || er.type || ''].filter(Boolean).join(' ');
    var tout = JSON.stringify(d || {}), plafond = false, trop = false, fr;
    if (/insufficient_quota|billing_hard_limit|billing|exceeded your current quota|credit balance|spend(ing)? limit|hard limit/i.test(tout)) {
      plafond = true;
      fr = oai ? 'Plus de crédit sur ta clé OpenAI, ou plafond de dépense atteint : recharge ton compte ou relève ta limite sur le site d’OpenAI.'
        : 'Plus de crédit sur ta clé Claude, ou plafond de dépense atteint : recharge ton compte sur le site d’Anthropic.';
    } else if (status === 429) {
      trop = true;
      fr = 'Trop de demandes envoyées à ' + nom + ' en peu de temps : réessaie dans une minute.';
    } else if (status === 401) fr = 'Clé ' + (oai ? 'OpenAI' : 'Claude') + ' refusée : vérifie-la dans ⚙️ Paramètres → Clés API.';
    else if (status === 403) fr = 'Accès refusé par ' + nom + ' : droits de la clé ou du compte insuffisants.';
    else if (status === 529 || status === 503 || status === 502) fr = nom + ' est surchargé : réessaie dans un instant.';
    else if (status >= 500) fr = nom + ' a eu un problème de son côté : réessaie dans un instant.';
    else fr = nom + ' a refusé la demande.';
    var texte = fr + (brut ? ' Message d’origine : « ' + brut + ' »' : '') + ' (code ' + (code || '?') + ').';
    return { texte: texte, phrase: fr, brut: brut, plafond: plafond, trop: trop, code: code };
  },
  erreur: function (fournisseur, status, d) {
    var x = TMErreurApi.lire(fournisseur, status, d), e = new Error(x.texte);
    e.status = status; e.plafond = x.plafond; e.trop = x.trop; e.code = x.code; e.brut = x.brut;
    if (x.plafond) e.stopSerie = true;
    return e;
  }
};

// ---------- Dépenses d'API (session 5, points 162 et 164) ----------
// Chaque appel payant (Claude ou OpenAI) est noté ici avec son coût ESTIMÉ (jetons utilisés × prix connus, ou prix d'une image).
// Le montant réel facturé reste celui des sites d'Anthropic et d'OpenAI. Gardé dans ce navigateur.
var TMCost = {
  LS: 'tm_depenses_api', MAX: 400,
  NOMS: { import: 'Import d’une carte', equilibrage: 'Avis Claude (équilibrage)', avis_chatgpt: 'Avis ChatGPT (OpenAI)', generateur: 'Générateur de cartes', titres: 'Titres', ambiance: 'Textes d’ambiance',
    verification: 'Vérification titre / texte', idees: 'Idées d’illustrations', serie: 'Analyse de série (pistes de Claude)', images: 'Illustrations (OpenAI)', clarte: 'Clarté du texte', composition: 'Avis sur la composition', associations: 'Propositions titre + ambiance + illustration', icones: 'Icônes proposées', classement: 'Classement des propositions (Claude)', cadrage: 'Centrage du sujet d’une illustration', autre: 'Autre' },
  // Jetons d'un clic (entrée, sortie), utilisés tant qu'il n'y a pas d'appel noté pour ce bouton ; le prix suit le modèle du moment (point 490).
  JETONS: { import: [11000, 1800], equilibrage: [10000, 1250], avis_chatgpt: [6500, 1350], generateur: [9000, 3200], titres: [3700, 1150], ambiance: [2500, 500], verification: [2500, 500], idees: [2500, 500], serie: [6000, 1800],
    clarte: [5000, 1500], icones: [3500, 700], associations: [4500, 1200], classement: [2500, 300], cadrage: [1200, 300], autre: [5000, 1500] },
  // Point 714 : prix qui dépend du nombre de propositions demandées ; les jetons ci-dessus et un prix sans nombre valent pour celui-ci.
  PAR_NOMBRE: { titres: 10, ambiance: 10 },
  DEFAUT: { images: 0.006 },
  // Qui répond pour chaque genre de dépense ; « clarté » et « icônes » dépendent de l'avis d'où part la demande.
  CHATGPT: { avis_chatgpt: 1, associations: 1 },
  // Avant le point 492, un avis était bien plus long : ces anciennes dépenses ne servent plus d'estimation.
  AVIS: { equilibrage: 1, avis_chatgpt: 1, clarte: 1, associations: 1 },
  liste: function () { try { var l = JSON.parse(localStorage.getItem(TMCost.LS) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } },
  // info : { m: modèle, j: [entrée, sortie, écrits en cache, lus en cache], p: nombre de propositions demandées }, notés par TMCost.appel.
  noter: function (genre, usd, n, info) {
    if (!(usd >= 0)) return;
    var e = { t: Date.now(), k: TMCost.NOMS[genre] ? genre : 'autre', usd: usd, n: n || 1 }; if (info) { e.m = info.m; e.j = info.j; if (info.p) e.p = info.p; }
    var l = TMCost.liste(); l.unshift(e);
    try { localStorage.setItem(TMCost.LS, JSON.stringify(l.slice(0, TMCost.MAX))); } catch (e2) { console.warn("[TM]", e2); }
    try { document.dispatchEvent(new CustomEvent('tm-depense')); } catch (e3) { console.warn("[TM]", e3); }
  },
  // Note un appel à Claude ou à ChatGPT avec son modèle ; rend son prix en $. usage : tel que renvoyé par l'API.
  appel: function (genre, modele, usage, nb) {
    var j = TMNiveaux.jetons(usage), usd = TMNiveaux.prix(modele, j);
    TMCost.noter(genre, usd, 1, { m: modele, j: j, p: nb }); return usd;
  },
  vider: function () { try { localStorage.removeItem(TMCost.LS); } catch (e) { console.warn("[TM]", e); } },
  // Prix attendu d'un clic avec CE modèle (point 490) : les 10 derniers appels faits avec lui ; sinon les jetons des appels d'un autre modèle de
  // la même IA, au tarif de celui-ci ; sinon les anciennes dépenses (sans modèle noté) ramenées à son tarif ; sinon l'estimation de départ.
  // Titres et textes d'ambiance : seulement les demandes du même nombre de propositions (une dépense sans nombre date des demandes de 4).
  prixPour: function (genre, modele, nb) {
    var base = TMCost.PAR_NOMBRE[genre]; nb = nb || base;
    var M = TMNiveaux.MODELES, l = TMCost.liste().filter(function (e) { return e.k === genre && (!base || e.p === nb); }), m = M[modele];
    var notes = l.filter(function (e) { return e.j && M[e.m] && M[e.m].f === m.f; }), exacts = notes.filter(function (e) { return e.m === modele; });
    function moy(x, f) { x = x.slice(0, 10); return x.reduce(function (s, e) { return s + f(e) / (e.n || 1); }, 0) / x.length; }
    if (notes.length) return moy(exacts.length ? exacts : notes, function (e) { return TMNiveaux.prix(modele, e.j); });
    var vieux = l.filter(function (e) { return !e.m; });
    if (vieux.length && !TMCost.AVIS[genre] && m.f === 'claude') return moy(vieux, function (e) { return e.usd; }) * m.sortie / M['claude-opus-5-6'].sortie;
    var j = TMCost.JETONS[genre] || TMCost.JETONS.autre;
    return TMNiveaux.prix(modele, base ? [j[0], j[1] * (0.15 + 0.85 * nb / base)] : j);
  },
  // Prix d'un clic sur ce bouton, avec le niveau de modèle choisi. qui : 'gpt' pour une demande à ChatGPT (d'office selon le genre).
  moyenne: function (genre, qui, nb) {
    if (genre === 'images') { var l = TMCost.liste().filter(function (e) { return e.k === genre; }).slice(0, 10); return l.length ? l.reduce(function (s, e) { return s + e.usd / (e.n || 1); }, 0) / l.length : TMCost.DEFAUT.images; }
    return TMCost.prixPour(genre, TMNiveaux.modele(qui || (TMCost.CHATGPT[genre] ? 'chatgpt' : 'claude'), genre), nb);
  },
  // Point 36 (habillage 3) : prix affichés en EUROS. Les montants restent notés en dollars (prix des API) et sont convertis
  // à l'affichage avec un taux fixe approximatif (le même que pour les vignettes de l'Atelier).
  EUR: 0.9,
  format: function (usd) { var v = (Number(usd) || 0) * TMCost.EUR; return (v < 0.1 ? v.toFixed(3) : v.toFixed(2)).replace('.', ',') + ' €'; },
  // Prix composés (« Optimiser », « 4 illustrations »…) : TMCost.CALCULS.nom = fonction. Un prix affiché retient comment il se calcule,
  // pour être refait sur place quand le niveau de modèle change (point 490).
  CALCULS: {},
  valeur: function (genre, n, prix, qui) {
    var u = Array.isArray(prix) ? TMCost.CALCULS[prix[0]].apply(null, prix.slice(1)) : prix != null ? prix : TMCost.moyenne(genre, qui);
    return '≈ ' + TMCost.format(u * (n || 1));
  },
  // Petit texte « ≈ 0,05 € » en bas à droite d'un bouton payant. n = nombre d'unités (ex. 4 images). prix : nombre, ou [nom du calcul, valeurs…].
  indice: function (genre, n, prix, qui) {
    var d = typeof prix === 'number' ? '' : ' data-prix="' + esc(JSON.stringify([genre, n || 1, prix || null, qui || null])) + '"';
    return '<span class="tm-cout"' + d + ' title="Estimation du coût de ce clic (ta clé API). Détail dans ⚙️ Paramètres → Dépenses d’API.">' + TMCost.valeur(genre, n, prix, qui) + '</span>';
  },
  // Tous les prix affichés, refaits tout de suite.
  rafraichir: function () {
    if (TMCost.majBoutons) TMCost.majBoutons();
    document.querySelectorAll('.tm-cout[data-prix]').forEach(function (e) { try { var t = TMCost.valeur.apply(null, JSON.parse(e.getAttribute('data-prix'))); if (e.textContent !== t) e.textContent = t; } catch (x) { console.warn("[TM]", x); } });
  }
};
// Point 69 (14 décembre) : texte affiché en MAJUSCULES (É, È, À compris) sans toucher au texte saisi.
// Point 146 : le titre d'une carte (projet, Prélude, corporation) est TOUJOURS affiché en majuscules, accents gardés
// (é → É), même tapé en minuscules ; le champ de saisie garde le texte tapé.
// Point 312 : filtre « luminosité / contraste » d'une image ({ l, c } de -100 à +100 ; 0 = inchangé). "" = rien à faire.
function lumFiltre(r) {
  if (!r || typeof r !== "object") return "";
  var l = Math.max(-100, Math.min(100, Number(r.l) || 0)), c = Math.max(-100, Math.min(100, Number(r.c) || 0));
  var s = Math.max(-100, Math.min(100, Number(r.s) || 0));   // point 695 : saturation des couleurs (champ facultatif _lum.s ; -100 = noir et blanc)
  return [l || c ? "brightness(" + Math.round(100 + l) + "%) contrast(" + Math.round(100 + c) + "%)" : "", s ? "saturate(" + Math.round(100 + s) + "%)" : ""].filter(Boolean).join(" ");
}
// Réglages d'une image tels qu'ils sont rangés dans la carte : { l, c }, v (vignettage) et s (saturation) seulement s'ils servent ; null = rien.
function lumPropre(r) {
  if (!r || typeof r !== "object" || !(r.l || r.c || r.v || r.s)) return null;
  var o = { l: r.l || 0, c: r.c || 0 }; if (r.v) o.v = r.v; if (r.s) o.s = r.s; return o;
}
// Point 160 (habillage 10) : vignettage d'une illustration (champ facultatif _lum.v, 0 à 100 ; 0 ou absent = rien).
// Sombre sur les bords, clair au centre : ellipse qui SUIT l'image (centrée sur elle, à ses proportions), dessinée par-dessus
// l'image seulement (l'image d'origine reste intacte). Même dessin sur la carte, à l'export et dans l'Atelier.
// Point 159 (habillage 10) : numéro qui ne revient jamais deux fois dans ce navigateur (compteur gardé), pour relier une
// image de la carte à l'Atelier d'images (_atlId). Reproductible dans les essais (pas de hasard ni d'horloge).
function idSuite(prefixe) {
  var n = (Number(lsGet("tm_id_suite")) || 0) + 1;
  lsSet("tm_id_suite", String(n));
  return (prefixe || "") + n;
}
function vignetteForce(r) { var v = r && typeof r === "object" ? Number(r.v) || 0 : 0; return Math.max(0, Math.min(100, v)); }
function vignetteDessin(ctx, x, y, w, h, r) {
  var v = vignetteForce(r); if (!v || !(w > 0) || !(h > 0)) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.translate(x + w / 2, y + h / 2); ctx.scale(w / 2, h / 2);
  var g = ctx.createRadialGradient(0, 0, 0.25, 0, 0, Math.SQRT2);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(0.45, "rgba(0,0,0," + (v / 100 * 0.18).toFixed(3) + ")");
  g.addColorStop(1, "rgba(0,0,0," + (v / 100 * 0.92).toFixed(3) + ")");
  ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}
function capsText(layer, s) {
  s = String(s == null ? "" : s);
  var up = layer && (layer.caps || (window.TMErgo && TMErgo.isTitle && TMErgo.isTitle(layer)));
  if (up) s = s.toLocaleUpperCase("fr-FR");
  return up && layer.font !== "Prototype" && window.TMPolices ? TMPolices.lisible(layer.font, s) : s;   // point 502 : lettres accentuées absentes de la police
}
// Remplit les emplacements « ≈ prix » posés dans la page (boutons fixes du HTML).
TMCost.majBoutons = function () {
  document.querySelectorAll('.tm-cout-slot[data-cout]').forEach(function (el) { el.innerHTML = TMCost.indice(el.getAttribute('data-cout')); });
};
document.addEventListener('tm-depense', TMCost.majBoutons);
// Point 9 (habillage, 19 décembre) : tout bouton qui fait payer (IA : jetons, argent) prend les couleurs de la ressource
// « Data » (classe tm-paye, css/habillage.css). Repéré tout seul : un bouton qui contient un prix « ≈ … € » (tm-cout).
// Le prix approximatif est aussi rappelé au survol. Affichage seulement.
TMCost.marquerPayants = function (root) {
  (root || document).querySelectorAll('.tm-cout, .tm-cout-slot').forEach(function (el) {
    var b = el.closest('button, label.btn, a.btn'); if (!b) return;
    if (!b.classList.contains('tm-paye')) b.classList.add('tm-paye');
    var p = (el.textContent || '').trim(); if (!p) return;
    var t = b.getAttribute('title') || '', lg = 'Coût estimé de ce clic : ' + p + ' (ta clé API).';
    if (t.indexOf(lg) < 0) b.setAttribute('title', (t.replace(/\n?Coût estimé de ce clic : [^\n]*$/, '') + (t ? '\n' : '') + lg).trim());
  });
};
(function () {
  var prevu = false;
  // Point 36 (habillage 3) : marqué tout de suite (l'observateur regroupe déjà les changements) : le prix est placé dans le coin
  // du bouton dès son affichage, sans image intermédiaire où il serait à côté du nom.
  function plus_tard() { if (prevu) return; prevu = true; try { TMCost.marquerPayants(); } catch (e) { console.warn("[TM]", e); } prevu = false; }
  function brancher() { if (!document.body || !window.MutationObserver) return; new MutationObserver(plus_tard).observe(document.body, { childList: true, subtree: true }); plus_tard(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', brancher); else brancher();
})();
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', TMCost.majBoutons); else TMCost.majBoutons();

// ---------- Fenêtres du site à la place des fenêtres grises du navigateur (alert, confirm, prompt) ----------
// TMDialogue.alerte(texte) ; TMDialogue.confirmer(texte, { oui, non }) → promesse de true / false ;
// TMDialogue.demander(texte, valeurParDefaut) → promesse du texte tapé (null si Annuler).
var TMDialogue = (function () {
  var _dlgN = 0;
  function fenetre(titre, texte, champ, boutons) {
    return new Promise(function (ok) {
      var o = document.createElement('div'); o.className = 'overlay tm-dialogue';
      var h = '<div class="modal" style="width:min(480px,94vw)"><h3>' + esc(titre) + '</h3><p style="white-space:pre-line">' + esc(texte) + '</p>' +
        (champ ? '<input type="text" class="tm-dlg-champ" autocomplete="off" spellcheck="false">' : '') + '<div class="mact">';
      // Point 82 (habillage 6) : bouton payant = prix « ≈ … € » en bas à droite du bouton (orange : tm-paye). Point 89 : bouton
      // qui supprime = rouge (tm-danger).
      boutons.forEach(function (b, i) {
        var prix = b.prix != null && window.TMCost ? TMCost.indice('autre', 1, b.prix) : '';
        // Point 156 (habillage 9) : « Supprimer » = rouge plat, même forme et même taille que « Annuler » (comme « Supprimer (0) » de Mes cartes).
        h += '<button type="button" class="btn ' + (b.principal && !b.danger ? 'btn-p' : 'btn-g') + (b.danger ? ' tm-danger' : '') + (prix ? ' tm-paye' : '') + '" data-i="' + i + '">' + esc(b.texte) + prix + '</button>';
      });
      o.innerHTML = h + '</div></div>';
      var fini = false;
      function fin(v) { if (fini) return; fini = true; o.remove(); ok(v); }
      // Fermeture par la croix, le fond ou Échap (js/interface/fenetres.js) = dernier bouton (Annuler).
      var dernier = boutons[boutons.length - 1];
      var fermer = document.createElement('button'); fermer.type = 'button'; fermer.id = 'tm-dlg-' + (++_dlgN) + '-close'; fermer.style.display = 'none';
      fermer.onclick = function () { fin(dernier.valeur === 'champ' ? null : dernier.valeur); };
      o.querySelector('.mact').appendChild(fermer);
      o.querySelectorAll('[data-i]').forEach(function (b) {
        b.onclick = function () { var x = boutons[+b.getAttribute('data-i')]; fin(x.valeur === 'champ' ? o.querySelector('.tm-dlg-champ').value : x.valeur); };
      });
      document.body.appendChild(o);
      var c = o.querySelector('.tm-dlg-champ');
      if (c) { c.value = champ.valeur || ''; c.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') fin(c.value); if (e.key === 'Escape') fin(null); }); setTimeout(function () { c.focus(); c.select(); }, 30); }
      else { var p = o.querySelector('.btn-p'); if (p) setTimeout(function () { p.focus(); }, 30); }
    });
  }
  return {
    alerte: function (texte, titre) { return fenetre(titre || 'Information', texte, null, [{ texte: 'OK', principal: true, valeur: true }]); },
    // o.prix (en $, converti en €) : bouton payant ; o.danger : bouton rouge. Un bouton « Supprimer… », « Effacer… »,
    // « Oublier… » ou « Retirer… » est rouge tout seul (point 89).
    confirmer: function (texte, o) {
      o = o || {};
      var oui = o.oui || 'Continuer', danger = o.danger || /^(Supprimer|Effacer|Oublier|Retirer|Vider)\b/i.test(oui);
      return fenetre(o.titre || 'Confirmation', texte, null, [{ texte: oui, principal: true, valeur: true, prix: o.prix, danger: danger }, { texte: o.non || 'Annuler', valeur: false }]);
    },
    // Point 115 (habillage 7) : choix entre plusieurs boutons → promesse de la valeur du bouton (null si Annuler / fermé).
    choisir: function (texte, choix, titre) {
      var b = (choix || []).map(function (c, i) { return { texte: c.texte, valeur: c.valeur, principal: i === 0 }; });
      b.push({ texte: 'Annuler', valeur: null });
      return fenetre(titre || 'Choisir', texte, null, b);
    },
    demander: function (texte, valeur, titre) { return fenetre(titre || 'À remplir', texte, { valeur: valeur }, [{ texte: 'Valider', principal: true, valeur: 'champ' }, { texte: 'Annuler', valeur: null }]); }
  };
})();
