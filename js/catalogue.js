"use strict";
// ============================================================
// CATALOGUE DES ÉLÉMENTS — une fiche par élément du site (image posable sur une carte)
// ============================================================
// TOUT ce que le site sait d'un élément est écrit ici, sur UNE ligne. Les autres fichiers ne font que lire ces fiches.
// Pour ajouter un élément : déposer son image dans le dossier de sa rubrique (ex. resources/acier.png), ajouter sa
// fiche dans la bonne rubrique ci-dessous, puis lancer « node tests/outils/version.js » et « node tests/lancer.js ».
//
//   putUnder + src  dossier de l'image + nom du fichier sans « .png ». Les deux ensemble forment la CLÉ de l'élément
//                   (ex. "resources/steel"). Les projets sauvegardés retrouvent leurs éléments par cette clé :
//                   ne jamais renommer une clé (ou alors ajouter l'ancienne dans ANCIENNES_CLES, en bas de ce fichier).
//   fr              nom du bouton dans la barre de gauche
//   text            nom fixe (éléments sans traduction) ; pour un fond caché : son identifiant
//   ia              description donnée à Claude pour reconnaître l'élément à l'import d'une carte
//   mot             mot employé dans la description automatique : ["singulier", "pluriel"] pour une ressource,
//                   "Nom" pour un badge, une tuile ou un parti
//   prod            suite de « production … » (ex. "d’acier") : ressource qui peut aller dans une boîte de production
//   surCarte        1 = ressource qui se pose sur les cartes (« Ajoutez 1 animal sur cette carte »)
//   fem             1 = mot féminin (accords : « utilisées », « chacune »)
//   bareme          ligne du barème d'équilibrage qui donne sa valeur en M€
//   qte             1 = symbole de la rubrique Divers qui se compte (1, 2, 3… avec la barre ◀ n ▶)
//   req             1 = symbole de la rubrique Divers accepté dans l'encadré de prérequis
//   otherbg         fond rouge « autre joueur » à utiliser (identifiant d'un fond caché)
//   menuSection     rubrique de la barre de gauche, si ce n'est pas celle du dossier de l'image
//   folderOwner     ce bouton porte le petit « +N » qui ouvre le sous-dossier de ce nom
//   folder          élément rangé dans ce sous-dossier
//   hidden, noMenu  pas de bouton dans la barre de gauche
//   defW, defH      taille de départ (sinon : taille standard de la rubrique)
//   extPos          place fixe d'une icône d'extension ; ca… : réglages des assets perso
//   seul            1 = élément sans quantité (pas de ◀ n ▶), mais lu par la description (pastille « Projets standards »)
//   adj             tuile spéciale : bonus d’adjacence fixe posé sous la tuile avec « Fond jaune » (point 197).
//                   "plant", "heat*2" (2 icônes), "megacredit:2" (M€ chiffré), "plant+microbe" (et), "steel/titanium" (ou)
//   triangle        1 = image pointue en haut : son coin haut droit est vide, l'astérisque s'y pose, DANS le rectangle de l'image (point 577).
//                   À mettre sur toute future image de cette forme
//   coin            1 = ressource qui peut porter un badge en coin (Jovien, Vénus), bouton ◉ de sa barre (session 4, point 117)
//   vis             [x, y, l, h] partie visible de l'image (en pixels de l'image) quand elle n'est pas centrée ou a des
//                   marges : seule cette partie est dessinée, centrée, comme une ressource standard (point 311, Chasseur).
//                   L'image et la clé ne changent pas : les anciens RAW s'ouvrent sans déformation.
//
// L'ordre des fiches est l'ordre des boutons dans chaque rubrique de la barre de gauche.
// Sous-dossiers ouverts par un bouton texte (session 7, points 237, 242, 243) : clé du dossier -> rubrique de la barre de gauche.
// Point 94 (habillage 6) : les icônes d'extension sont toutes dans UNE seule grille (plus de sous-dossier « Autres extensions »),
// dans le même ordre qu'avant (ordre des fiches ci-dessous).
var DOSSIERS_TEXTE = { res_special: "resources", tags_special: "tags", colonies: "extensions", turmoil: "extensions" };
var CATALOGUE = [
  // ---------- MODÈLES DE CARTE ----------
  {putUnder:"templates", src:"green_normal", fr:"Carte Verte"},
  {putUnder:"templates", src:"green_small_bottom", fr:"Verte Petit bas"},
  {putUnder:"templates", src:"green_big_bottom", fr:"Verte Grand bas"},
  {putUnder:"templates", src:"green_xl_text", fr:"Verte Très grand texte"},
  {putUnder:"templates", src:"green_xl_art", fr:"Verte Très grande image"},
  {putUnder:"templates", src:"blue_normal", fr:"Carte Bleue"},
  {putUnder:"templates", src:"blue_big_bottom", fr:"Bleue Grand bas"},
  {putUnder:"templates", src:"blue_mid_top", fr:"Bleue Haut moyen"},
  {putUnder:"templates", src:"blue_big_top", fr:"Bleue Grand haut"},
  {putUnder:"templates", src:"blue_xl_top", fr:"Bleue Grande zone d’actions"},
  {putUnder:"templates", src:"blue_xl_art", fr:"Bleue Très grande image"},
  {putUnder:"templates", src:"red_normal", fr:"Carte Rouge"},
  {putUnder:"templates", src:"red_small_bottom", fr:"Rouge Petit bas"},
  {putUnder:"templates", src:"red_xl_text", fr:"Rouge Très grand texte"},
  {putUnder:"templates", src:"red_xl_art", fr:"Rouge Très grande image"},
  {putUnder:"templates", src:"prelude", fr:"Prélude"},
  {putUnder:"templates", src:"corporation", fr:"Corporation"},

  // ---------- BADGES ----------
  {putUnder:"tags", src:"building", fr:"Construction", ia:"badge Construction", mot:"Construction", otherbg:"tag_otherbg"},
  {putUnder:"tags", src:"space", fr:"Espace", ia:"badge Espace (étoile noire et jaune)", mot:"Espace", otherbg:"tag_otherbg"},
  {putUnder:"tags", src:"science", fr:"Science", ia:"badge Science (atome)", mot:"Science", otherbg:"tag_otherbg"},
  {putUnder:"tags", src:"power", fr:"Énergie", ia:"badge Énergie (éclair violet)", mot:"Énergie", otherbg:"tag_otherbg"},
  {putUnder:"tags", src:"earth", fr:"Terre", ia:"badge Terre", mot:"Terre", otherbg:"tag_otherbg"},
  {putUnder:"tags", src:"event", fr:"Événement", ia:"badge Événement", mot:"Événement", otherbg:"tag_otherbg"},
  {putUnder:"tags", src:"jovian", fr:"Jovien", ia:"badge Jovien", mot:"Jovien", otherbg:"tag_otherbg"},
  {putUnder:"tags", src:"plant", fr:"Plante", ia:"badge Plante", mot:"Plante", otherbg:"tag_otherbg"},
  {putUnder:"tags", src:"microbe", fr:"Microbe", ia:"badge Microbe", mot:"Microbe", otherbg:"tag_otherbg"},
  {putUnder:"tags", src:"animal", fr:"Animal", ia:"badge Animal", mot:"Animal", otherbg:"tag_otherbg"},
  {putUnder:"tags", src:"city", fr:"Cité", ia:"badge Cité", mot:"Cité", otherbg:"tag_otherbg"},
  {putUnder:"tags", src:"venus", fr:"Vénus", ia:"badge Vénus (V bleu)", mot:"Vénus", otherbg:"tag_otherbg"},
  {putUnder:"tags", src:"wild", fr:"Joker", ia:"badge Joker", mot:"Joker", otherbg:"tag_otherbg"},
  {putUnder:"tags", src:"other_player_background", text:"tag_otherbg", hidden:true},
  {putUnder:"tags", src:"galactic", fr:"Galactique", ia:"badge Galactique", mot:"Galactique", otherbg:"tag_otherbg", folder:"tags_special"},
  {putUnder:"tags", src:"infrastructure", fr:"Infrastructure", ia:"badge Infrastructure", mot:"Infrastructure", otherbg:"tag_otherbg", folder:"tags_special"},
  {putUnder:"tags", src:"mars", fr:"Mars", ia:"badge Mars", mot:"Mars", otherbg:"tag_otherbg", folder:"tags_special"},
  {putUnder:"tags", src:"moon", fr:"Lune", ia:"badge Lune", mot:"Lune", otherbg:"tag_otherbg", folder:"tags_special"},
  {putUnder:"tags", src:"mercury", fr:"Mercure", ia:"badge Mercure", mot:"Mercure", otherbg:"tag_otherbg", folder:"tags_special"},
  {putUnder:"tags", src:"radioactive", fr:"Radioactif", ia:"badge Radioactif", mot:"Radioactif", otherbg:"tag_otherbg", folder:"tags_special"},
  {putUnder:"tags", src:"planetary", fr:"Planète", ia:"badge Planétaire", mot:"Planète", otherbg:"tag_otherbg", folder:"tags_special"},
  {putUnder:"tags", src:"multitag", fr:"Badge différent", mot:"différent", ia:"badge différent (multicolore)", otherbg:"tag_otherbg", folder:"tags_special"},
  // Point 638 : « aucun badge » (carte sans badge). N'est jamais compté comme un badge de la carte.
  {putUnder:"tags", src:"no_tag", fr:"Aucun badge", mot:"Aucun badge", ia:"« aucun badge » : rond blanc barré d’une croix rouge (carte sans badge)", otherbg:"tag_otherbg", folder:"tags_special"},

  // ---------- RESSOURCES (dans l’ordre de la barre de gauche) ----------
  {putUnder:"misc", src:"megacredit", fr:"M€", mot:["M€", "M€"], prod:"de M€", bareme:"megacredits", qte:1, req:1, otherbg:"mc_otherbg", menuSection:"resources"},
  {putUnder:"resources", src:"steel", fr:"Acier", ia:"acier (marteau, fond marron)", mot:["acier", "aciers"], prod:"d’acier", bareme:"steel", otherbg:"res_otherbg"},
  {putUnder:"resources", src:"titanium", fr:"Titane", ia:"titane (étoile, fond noir)", mot:["titane", "titanes"], prod:"de titane", bareme:"titanium", otherbg:"res_otherbg"},
  {putUnder:"resources", src:"plant", fr:"Plante", ia:"plante (feuille verte)", mot:["plante", "plantes"], prod:"de plantes", fem:1, bareme:"plants", otherbg:"res_otherbg"},
  {putUnder:"resources", src:"power", fr:"Énergie", ia:"énergie (éclair violet)", mot:["énergie", "énergies"], prod:"d’énergie", fem:1, bareme:"energy", otherbg:"res_otherbg"},
  {putUnder:"resources", src:"heat", fr:"Chaleur", ia:"chaleur", mot:["chaleur", "chaleurs"], prod:"de chaleur", fem:1, bareme:"heat", otherbg:"res_otherbg"},
  {putUnder:"resources", src:"TR", fr:"NT", ia:"NT", mot:["NT", "NT"], bareme:"tr", otherbg:"res_otherbg"},
  {putUnder:"resources", src:"card", fr:"Carte", ia:"carte", mot:["carte", "cartes"], fem:1, bareme:"card", otherbg:"res_otherbg"},
  {putUnder:"resources", src:"animal", fr:"Animal", ia:"ressource animal (patte)", mot:["animal", "animaux"], surCarte:1, bareme:"animal", otherbg:"res_otherbg", coin:1},
  {putUnder:"resources", src:"microbe", fr:"Microbe", ia:"ressource microbe", mot:["microbe", "microbes"], surCarte:1, bareme:"microbe", otherbg:"res_otherbg", coin:1},
  {putUnder:"resources", src:"floater", fr:"Flotteur", ia:"ressource flotteur", mot:["flotteur", "flotteurs"], surCarte:1, bareme:"floater", otherbg:"res_otherbg", coin:1},
  {putUnder:"resources", src:"science", fr:"Science", bareme:"res_science", ia:"ressource science", mot:["ressource Science", "ressources Science"], surCarte:1, fem:1, otherbg:"res_otherbg", coin:1},
  {putUnder:"resources", src:"asteroid", fr:"Astéroïde", bareme:"asteroid", ia:"ressource astéroïde", mot:["astéroïde", "astéroïdes"], surCarte:1, otherbg:"res_otherbg", coin:1},
  {putUnder:"resources", src:"fighter", fr:"Chasseur", bareme:"fighter", ia:"ressource chasseur", fem:1, mot:["ressource chasseur", "ressources chasseurs"], surCarte:1, otherbg:"res_otherbg", coin:1, vis:[19, 0, 312, 312]},
  // Point 280 (16 décembre) : le Joker entre aussi dans une boîte de production (« Augmentez une production de votre choix. »).
  // Session 8, point 250 : Joker (« ? » seul) = n'importe quelle ressource, standard ou spéciale ; « Ressource standard »
  // (« ? » + rond à 6 couleurs centré sur le coin haut droit) = une des 6 ressources du plateau (M€, acier, titane, plante, énergie, chaleur).
  {putUnder:"resources", src:"wild", fr:"Joker", bareme:"wild_res", ia:"ressource joker (carré blanc avec un « ? » seul : n’importe quelle ressource)", mot:["ressource de votre choix", "ressources de votre choix"], prod:"de votre choix", fem:1, otherbg:"res_otherbg", coin:1},
  {putUnder:"resources", src:"wild_standard", fr:"Ressource standard", bareme:"wild_res", ia:"ressource standard au choix (carré blanc « ? » avec un petit rond à 6 couleurs en haut à droite)", mot:["ressource standard", "ressources standard"], prod:"d’une ressource standard", fem:1, otherbg:"res_otherbg"},
  {putUnder:"resources", src:"power_heat", fr:"Énergie ou chaleur", ia:"ressource énergie OU chaleur (carré coupé en deux : éclair violet à gauche, flammes à droite)", mot:["énergie ou chaleur", "énergies ou chaleurs"], prod:"d’énergie ou de chaleur", fem:1, bareme:"energy", otherbg:"res_otherbg", folder:"res_special"},
  {putUnder:"resources", src:"data", fr:"Data", bareme:"data", ia:"ressource données", mot:["ressource donnée", "ressources données"], surCarte:1, fem:1, otherbg:"res_otherbg", coin:1, folder:"res_special"},
  {putUnder:"resources", src:"radiation", fr:"Radiation", bareme:"radiation", ia:"radiation", mot:["ressource radiation", "ressources radiations"], surCarte:1, fem:1, otherbg:"res_otherbg", coin:1, folder:"res_special"},
  {putUnder:"resources", src:"ore", fr:"Minerai", bareme:"ore", ia:"minerai", fem:1, mot:["ressource minerai", "ressources minerais"], surCarte:1, otherbg:"res_otherbg", coin:1, folder:"res_special"},
  {putUnder:"resources", src:"disease", fr:"Maladie", bareme:"disease", ia:"ressource maladie (virus rouge)", mot:["ressource maladie", "ressources maladies"], surCarte:1, fem:1, otherbg:"res_otherbg", coin:1, folder:"res_special"},
  {putUnder:"resources", src:"graphene", fr:"Graphène", bareme:"graphene", ia:"ressource graphène (hexagones)", fem:1, mot:["ressource graphène", "ressources graphènes"], surCarte:1, otherbg:"res_otherbg", coin:1, folder:"res_special"},
  {putUnder:"resources", src:"hydroelectric", fr:"Hydroélectrique", bareme:"hydroelectric", ia:"ressource hydroélectrique (vagues blanches et barrage sur fond bleu)", mot:["ressource hydroélectrique", "ressources hydroélectriques"], surCarte:1, fem:1, otherbg:"res_otherbg", coin:1, folder:"res_special"},
  {putUnder:"resources", src:"cathedral", fr:"Cathédrale", bareme:"cathedral", ia:"ressource Cathédrale (silhouette noire de cathédrale sur fond blanc)", mot:["Cathédrale", "Cathédrales"], fem:1, otherbg:"res_otherbg", folder:"res_special"},
  {putUnder:"resources", src:"diverse", fr:"Types différents", ia:"types de ressources différentes (point d’interrogation sur fond multicolore)", mot:["type de ressource différente", "types de ressources différentes"], fem:1, otherbg:"res_otherbg", coin:1, folder:"res_special"},
  {putUnder:"resources", src:"sauvegarde", fr:"Sauvegarde", ia:"ressource Sauvegarde (carré orange avec un symbole noir en forme de T à crochet)", mot:["ressource de Sauvegarde", "ressources de Sauvegarde"], surCarte:1, fem:1, otherbg:"res_otherbg", coin:1, folder:"res_special"},
  {putUnder:"resources", src:"diplomatie", fr:"Diplomatie", ia:"ressource Diplomatie (carré violet avec une poignée de main)", mot:["ressource Diplomatie", "ressources Diplomatie"], surCarte:1, fem:1, otherbg:"res_otherbg", coin:1, folder:"res_special"},
  {putUnder:"resources", src:"batiment", fr:"Bâtiment", ia:"ressource Bâtiment (carré brun façon acier, maison en forme de pentagone au centre)", mot:["ressource bâtiment", "ressources bâtiment"], fem:1, otherbg:"res_otherbg", coin:1, folder:"res_special"},   // point 59 (après PR 43)
  // Session 8, point 247 : ressources du jeu en ligne officiel (github.com/terraforming-mars/terraforming-mars, GPL v3, comme ce site),
  // noms français de ce projet (src/locales/fr). « Préservation » = notre « Sauvegarde » (même ressource, Pristar) : pas de doublon.
  {putUnder:"resources", src:"activist", fr:"Activiste", ia:"ressource Activiste (carré orange, silhouettes avec pancartes)", fem:1, mot:["ressource activiste", "ressources activistes"], surCarte:1, otherbg:"res_otherbg", coin:1, folder:"res_special"},
  {putUnder:"resources", src:"agenda", fr:"Agenda", ia:"ressource Agenda (carré beige, buste blanc)", fem:1, mot:["ressource agenda", "ressources agendas"], surCarte:1, otherbg:"res_otherbg", coin:1, folder:"res_special"},
  {putUnder:"resources", src:"camp", fr:"Camp", ia:"ressource Camp (carré orange, tente marron)", mot:["ressource de camp", "ressources de camp"], surCarte:1, fem:1, otherbg:"res_otherbg", coin:1, folder:"res_special"},
  {putUnder:"resources", src:"clone", fr:"Clone", ia:"ressource Clone (carré noir, casque blanc de soldat)", fem:1, mot:["ressource clone", "ressources clones"], surCarte:1, otherbg:"res_otherbg", coin:1, folder:"res_special"},
  {putUnder:"resources", src:"director", fr:"Directeur", ia:"ressource Directeur (carré gris foncé, profil de tête gris clair)", mot:["ressource directeur", "ressources directeurs"], surCarte:1, fem:1, otherbg:"res_otherbg", coin:1, folder:"res_special"},
  {putUnder:"resources", src:"journalism", fr:"Journalisme", ia:"ressource Journalisme (carré kaki, lettre gothique « J »)", fem:1, mot:["ressource journalisme", "ressources journalismes"], surCarte:1, otherbg:"res_otherbg", coin:1, folder:"res_special"},
  {putUnder:"resources", src:"seed", fr:"Graine", ia:"ressource Graine (carré blanc, épi noir)", mot:["ressource graine", "ressources graines"], surCarte:1, fem:1, otherbg:"res_otherbg", coin:1, folder:"res_special"},
  {putUnder:"resources", src:"specialized_robot", fr:"Robot spécialisé", ia:"ressource Robot spécialisé (carré blanc, bras robotisé gris)", fem:1, mot:["ressource robot spécialisé", "ressources robots spécialisés"], surCarte:1, otherbg:"res_otherbg", coin:1, folder:"res_special"},
  {putUnder:"resources", src:"supply_chain", fr:"Chaîne d’approvisionnement", ia:"ressource Chaîne d’approvisionnement (carré ocre, caisse sur une chaîne)", mot:["ressource chaîne d’approvisionnement", "ressources chaîne d’approvisionnement"], surCarte:1, fem:1, otherbg:"res_otherbg", coin:1, folder:"res_special"},
  {putUnder:"resources", src:"tool", fr:"Outil", ia:"ressource Outil (carré bleu, clé et marteau)", fem:1, mot:["ressource outil", "ressources outils"], surCarte:1, otherbg:"res_otherbg", coin:1, folder:"res_special"},
  {putUnder:"resources", src:"venusian_habitat", fr:"Habitat vénusien", ia:"ressource Habitat vénusien (carré bleu ciel, coupole dorée flottante)", fem:1, mot:["ressource habitat vénusien", "ressources habitats vénusiens"], surCarte:1, otherbg:"res_otherbg", coin:1, folder:"res_special"},
  {putUnder:"resources", src:"ware", fr:"Article", ia:"ressource Article (carré violet, caisse noire)", fem:1, mot:["ressource article", "ressources articles"], surCarte:1, otherbg:"res_otherbg", coin:1, folder:"res_special"},
  {putUnder:"resources", src:"one", fr:"Un", ia:"carré blanc avec un « 1 » noir", mot:["ressource « 1 »", "ressources « 1 »"], fem:1, otherbg:"res_otherbg", folder:"res_special"},
  {putUnder:"resources", src:"policy", fr:"Politique", ia:"plaque Politique (Turmoil : plaque grise biseautée)", mot:["ressource politique", "ressources politiques"], fem:1, otherbg:"res_otherbg", folder:"res_special", defW:135, defH:92},
  {putUnder:"resources", src:"handicap", fr:"Handicap", ia:"handicap (icône NT avec une pièce orange « 1 » devant)", fem:1, mot:["ressource handicap", "ressources handicaps"], otherbg:"res_otherbg", folder:"res_special", defW:108, defH:92},
  {putUnder:"resources", src:"other_player_background", text:"res_otherbg", hidden:true},

  // ---------- TUILES ----------
  {putUnder:"tiles", src:"city", fr:"Cité", ia:"tuile Cité", mot:"Cité", bareme:"city", otherbg:"tiles_otherbg"},
  {putUnder:"tiles", src:"colony", fr:"Colonie", triangle:1, ia:"colonie", bareme:"colony", otherbg:"tiles_colony_otherbg", folder:"colonies"},
  {putUnder:"tiles", src:"empty", fr:"Vide", ia:"case vide", otherbg:"tiles_otherbg"},
  {putUnder:"tiles", src:"greenery_no_O2", fr:"Forêt sans O₂", ia:"tuile Forêt (sans O2)", mot:"Forêt", bareme:"greenery", otherbg:"tiles_otherbg"},
  {putUnder:"tiles", src:"greenery", fr:"Forêt", ia:"tuile Forêt", mot:"Forêt", bareme:"greenery", otherbg:"tiles_otherbg"},
  {putUnder:"tiles", src:"ocean", fr:"Océan", ia:"tuile Océan", mot:"Océan", bareme:"ocean", otherbg:"tiles_otherbg"},
  {putUnder:"tiles", src:"off-world_city", fr:"Cité hors-monde", ia:"cité hors Mars", mot:"Cité", bareme:"space_city", otherbg:"tiles_otherbg", noMenu:true},
  {putUnder:"tiles", src:"special", fr:"Spéciale", ia:"tuile spéciale (hexagone brun vide)", bareme:"special_tile", otherbg:"tiles_otherbg", folderOwner:"special_tiles"},
  {putUnder:"tiles", src:"trade", fr:"Commerce", triangle:1, ia:"commerce (vaisseau de commerce : commercer avec une colonie)", bareme:"free_trade", otherbg:"tiles_colony_otherbg", folder:"colonies"},
  {putUnder:"tiles", src:"other_player_background", text:"tiles_otherbg", hidden:true},
  {putUnder:"tiles", src:"colony_trade_bg", text:"tiles_colony_otherbg", hidden:true},
  // Point 209 (16 décembre) : tuiles spéciales rangées par type puis par couleur (ordre des boutons du sous-dossier).
  // Villes
  {putUnder:"tiles", src:"sp_capital", adj:"megacredit:2", fr:"Capitale", ia:"tuile spéciale blanche : ville sous un dôme (Capitale)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_oceanic_city", fr:"Cité océanique", ia:"tuile spéciale bleue : ville blanche sous dôme (Cité océanique)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_invak", adj:"plant", fr:"Cité d’Invak", ia:"tuile spéciale VERTE : ville sous un dôme (Cité d’Invak)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  // Habillage 14 (points 191 et 193) : tuiles des fans (Arès et autres) ; clés jamais renommées. Mini icône (ville, forêt,
  // océan) = option du calque (_sm.mi), pas d’élément séparé.
  {putUnder:"tiles", src:"sp_imperative", fr:"Colonie impérative", ia:"tuile spéciale GRIS FONCÉ : ville sous un dôme en noir (Colonie impérative, Imperative Settlement), sans bonus", otherbg:"tiles_otherbg", folder:"special_tiles"},
  // Point 742 (31 décembre 2026) : 7 tuiles spéciales des fans ; clés jamais renommées.
  {putUnder:"tiles", src:"sp_suburbs", adj:"megacredit:1", fr:"Banlieue", ia:"tuile spéciale VERTE : maisons au bord d’une route qui serpente (Banlieue, Suburbs)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  // Grises (une seule teinte de gris)
  {putUnder:"tiles", src:"sp_dome", fr:"Dôme", ia:"tuile spéciale grise : dôme géodésique en traits fins (Dôme)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_neutronia", adj:"power", fr:"Neutronia", ia:"tuile spéciale grise : gratte-ciel autour d’un éclair dans un cercle (Neutronia)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_evacuation", adj:"-microbe+-plant", fr:"Zone d’évacuation", ia:"tuile spéciale grise : bonhomme qui court (Zone d’évacuation), malus d’adjacence", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_industrial_metropolis", adj:"steel", fr:"Métropole industrielle", ia:"tuile spéciale grise : usine et cheminées dans une roue dentée (Métropole industrielle, Industrial Metropolis)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  // Verte
  {putUnder:"tiles", src:"sp_wilderness", fr:"Nature sauvage", ia:"tuile spéciale VERTE : forêt de sapins devant des montagnes (Nature sauvage, Wilderness)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  // Bleues
  {putUnder:"tiles", src:"sp_ocean_farm", adj:"plant", fr:"Ferme océanique", ia:"tuile spéciale bleue : algue blanche (Ferme océanique)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_ocean_sanctuary", adj:"animal", fr:"Sanctuaire océanique", ia:"tuile spéciale bleue : queue de baleine sur des vagues (Sanctuaire océanique)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  // Rouges
  {putUnder:"tiles", src:"sp_nuclear_zone", adj:"megacredit:-2", fr:"Zone nucléaire", ia:"tuile spéciale rouge : symbole radioactif (Zone nucléaire)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  // Point 775 : Zone nucléaire du jeu de base (brune). Variante de la rouge, qui reste telle quelle ; sans le malus d'adjacence −2 M€, propre à Arès.
  {putUnder:"tiles", src:"sp_nuclear_zone_brune", fr:"Zone nucléaire (brune)", ia:"tuile spéciale brune : symbole radioactif (Zone nucléaire du jeu de base)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  // Habillage 14 : Radioactif = UNE tuile, chiffre 1 ou 2 réglé sur le calque (_sm.rn), malus −1 ou −2 M€.
  {putUnder:"tiles", src:"sp_radioactive", adj:"megacredit:-1", fr:"Radioactif", ia:"tuile spéciale rouge : disque noir avec un trèfle radioactif rouge et un chiffre blanc 1 ou 2 (Radioactif)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_radiative_deflux", adj:"-wild", fr:"Défluxeur radiatif", ia:"tuile spéciale rouge : tour de refroidissement avec un trèfle radioactif (Défluxeur radiatif, Radiative Deflux)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_military_base", adj:"megacredit:-3", fr:"Base militaire", ia:"tuile spéciale rouge : bouclier avec une étoile à 4 branches (Base militaire, Military Base)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  // Point 190 (habillage 13) : Ronce (Overgrowth, Arès), tuile rouge, malus d’adjacence -2 M€ comme la Zone nucléaire.
  // Clé tiles/sp_bramble, jamais renommée.
  {putUnder:"tiles", src:"sp_bramble", adj:"megacredit:-2", fr:"Ronce", ia:"tuile spéciale rouge : couronne d’épines / ronces noires en cercle (Ronce, Overgrowth)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_erosion", fr:"Érosion", ia:"tuile danger rouge : falaise qui s’effrite (Érosion)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_dust_storm", fr:"Tempête", ia:"tuile danger rouge : nuage et tourbillons de vent (Tempête de poussière)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_deimos_down", adj:"asteroid+steel", fr:"Destruction de Deimos", ia:"tuile spéciale brune : disque sombre avec 8 rayons clairs (Destruction de Deimos)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  // Marron, bonus de placement
  {putUnder:"tiles", src:"special_antenna", adj:"plant+microbe", fr:"Antenne", ia:"tuile spéciale brune avec une antenne/tour émettrice (ondes en arcs)", bareme:"special_tile", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_dish", adj:"plant+microbe", fr:"Parabole", ia:"tuile spéciale brune : antenne parabolique sur son pied, sans ondes (Parabole), différente de l’Antenne", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_bio_fertilizer", adj:"plant+microbe", fr:"Usine de bio-engrais", ia:"tuile spéciale brune : pousse de plante dans la terre (Bio-Fertilizer Facility)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_commercial_district", adj:"megacredit:2", fr:"Quartier commercial", ia:"tuile spéciale brune : symbole € (Quartier commercial)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_ecological_zone", adj:"animal", fr:"Zone écologique", ia:"tuile spéciale brune : patte d’animal avec halo vert (Zone écologique)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_industrial_center", adj:"steel", fr:"Centre industriel", ia:"tuile spéciale brune : usine avec cheminée (Centre industriel)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_solar_farm", adj:"power*2", fr:"Ferme solaire", ia:"tuile spéciale brune : soleil avec un éclair (Ferme solaire)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_mining_area", adj:"steel/titanium", fr:"Carrière", ia:"tuile spéciale brune : pelle et pioche croisées (Carrière)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_energy_nexus", adj:"power", fr:"Nexus énergétique", ia:"tuile spéciale brune : éclair entre deux flèches en cercle (Nexus énergétique, Energy Nexus)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_massive_solar_farm", adj:"power*2", fr:"Immense ferme solaire", ia:"tuile spéciale brune : champ de panneaux solaires sous un soleil levant (Immense ferme solaire, Massive Solar Farm)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_ghg_factory", adj:"heat*2", fr:"Quartier des usines à GES", ia:"tuile spéciale brune : deux tours d’usine qui fument (Quartier des usines à GES, GHG Factory District)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_great_harbor", adj:"megacredit:3", fr:"Grand port", ia:"tuile spéciale brune : ancre de bateau (Grand port, Great Harbor)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_esoteric", adj:"megacredit:2", fr:"Communauté ésotérique", ia:"tuile spéciale brune : yin-yang (Communauté ésotérique)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_paradise_city", adj:"megacredit:1", fr:"Cité paradisiaque", ia:"tuile spéciale brune : deux palmiers (Cité paradisiaque, Paradise City)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_pumping_hub", adj:"power*2", fr:"Station de pompage de Tharsis", ia:"tuile spéciale brune : robinet (Station de pompage de Tharsis, Tharsis Pumping Hub)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_mobile_biodome", adj:"plant", fr:"Biodôme mobile", ia:"tuile spéciale brune : arbre sous un dôme géodésique en traits fins (Biodôme mobile, Mobile Biodome)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_sedimentary_rocks", adj:"titanium", fr:"Roches sédimentaires", ia:"tuile spéciale brune : pioche et cailloux (Roches sédimentaires, Sedimentary Rocks)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  // Marron, zones et sites
  {putUnder:"tiles", src:"sp_lava_flows", adj:"heat*2", fr:"Fleuves de lave", ia:"tuile spéciale brune : volcan (Fleuves de lave)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_natural_preserve", adj:"megacredit:1", fr:"Préservation de la nature", ia:"tuile spéciale brune : symbole de Mars ♂ (Préservation de la nature)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_primal_park", adj:"megacredit:1", fr:"Parc national primitif", ia:"tuile spéciale brune : symbole de Mars ♂ avec un demi-disque noir dans le rond (Parc national primitif, Primal National Park)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_wetlands", adj:"plant", fr:"Zones humides", ia:"tuile spéciale brune : roseaux / quenouilles (Zones humides, Wetlands)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_crater", adj:"titanium", fr:"Astéroïde métallique", ia:"tuile spéciale brune : astéroïde qui tombe, traînées et couronne de rayons (Astéroïde métallique, ancien nom sur le site : Cratère)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_mohole_area", adj:"heat*2", fr:"Zone de Mohole", ia:"tuile spéciale brune : flèche qui sort d’un trou vers un nuage (Zone de Mohole)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_restricted_area", adj:"card", fr:"Zone interdite", ia:"tuile spéciale brune : panneau sens interdit (Zone interdite)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_giant_dome", adj:"microbe", fr:"Dôme géant", ia:"tuile spéciale brune : dôme géodésique en triangles (Dôme géant)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_mars_wonders", adj:"data", fr:"Merveilles naturelles de Mars", ia:"tuile spéciale brune : mesa / canyon rocheux avec un petit soleil (Merveilles naturelles de Mars)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_floater_office", adj:"floater", fr:"Bureau du projet de flotteurs", ia:"tuile spéciale brune : deux dirigeables (Bureau du projet de flotteurs)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"sp_great_dam", adj:"power*2", fr:"Grand barrage", ia:"tuile spéciale brune : vagues contre un barrage (Grand barrage)", otherbg:"tiles_otherbg", folder:"special_tiles"},
  {putUnder:"tiles", src:"colony_tile", fr:"Tuile colonie", ia:"tuile colonie du plateau Colonies (capsule bleu foncé arrondie avec une planète), différente du marqueur colonie triangulaire", bareme:"colony", folder:"colonies", defW:168, defH:84},
  {putUnder:"tiles", src:"colony_plus1", fr:"Colonie +1", bareme:"colony_track", ia:"tuile colonie (capsule bleu foncé) avec un carré blanc « +1 » au centre : faire progresser toutes les tuiles colonie", folder:"colonies", defW:218, defH:109},
  {putUnder:"tiles", src:"merchant_fleet", fr:"Flotte marchande", triangle:1, bareme:"trade_fleet", ia:"flèche blanche épaisse vers le haut au contour noir (flotte marchande supplémentaire, extension Colonies)", folder:"colonies", defW:118, defH:117},
  {putUnder:"tiles", src:"city_or_special", fr:"Cité ou spéciale", ia:"tuile Cité OU spéciale (hexagone coupé en deux : gris à gauche, brun à droite)", bareme:"special_tile", otherbg:"tiles_otherbg"},
  {putUnder:"tiles", src:"any_tile", fr:"Tuile ?", bareme:"any_tile", ia:"tuile blanche avec un point d’interrogation « ? » (une de vos tuiles, n’importe laquelle)", otherbg:"tiles_otherbg"},
  {putUnder:"tiles", src:"volcanic_area", fr:"Zone volcanique", ia:"case hexagonale BLANCHE à bord brun avec un volcan brun et une coulée de lave orange (zone volcanique : une tuile posée sur une zone volcanique ; fond rouge = la tuile de n’importe quel joueur)", otherbg:"tiles_otherbg"},

  // ---------- PARAMÈTRES GLOBAUX ----------
  {putUnder:"globalparameters", src:"oxygen", fr:"Oxygène", ia:"oxygène"},
  {putUnder:"globalparameters", src:"temperature", fr:"Température", ia:"température"},
  {putUnder:"globalparameters", src:"venus", fr:"Vénus", ia:"Vénus", otherbg:"res_otherbg"},

  // ---------- PARTIS (Turmoil) ----------
  {putUnder:"parties", src:"bureacrats", fr:"Bureaucrates", ia:"plaque ovale grise, enveloppe blanche (parti Bureaucrates)", mot:"Bureaucrates", folder:"turmoil"},
  {putUnder:"parties", src:"centrists", fr:"Centristes", ia:"plaque ovale beige, balance noire (parti Centristes)", mot:"Centristes", folder:"turmoil"},
  {putUnder:"parties", src:"empower", fr:"Émancipateurs", ia:"plaque ovale violette, deux mains blanches et un éclair (parti Émancipateurs)", mot:"Émancipateurs", folder:"turmoil"},
  {putUnder:"parties", src:"greens", fr:"Verts", ia:"plaque ovale verte, flèches blanches vers le haut en forme d’arbre (parti Verts)", mot:"Verts", folder:"turmoil"},
  {putUnder:"parties", src:"kelvinists", fr:"Kelvinistes", ia:"plaque ovale gris foncé, flamme jaune dans un rond rouge (parti Kelvinistes)", mot:"Kelvinistes", folder:"turmoil"},
  {putUnder:"parties", src:"mars_first", fr:"Priorité Mars", ia:"plaque ovale brune, cercle entouré de quatre flèches (parti Priorité Mars)", mot:"Priorité Mars", folder:"turmoil"},
  {putUnder:"parties", src:"populists", fr:"Populistes", ia:"plaque ovale orange, groupe de personnes noires (parti Populistes)", mot:"Populistes", folder:"turmoil"},
  {putUnder:"parties", src:"reds", fr:"Rouges", ia:"plaque ovale rouge foncé, drapeau jaune (parti Rouges)", mot:"Rouges", folder:"turmoil"},
  {putUnder:"parties", src:"scientists", fr:"Scientifiques", ia:"plaque ovale blanche, fiole noire (parti Scientifiques)", mot:"Scientifiques", folder:"turmoil"},
  {putUnder:"parties", src:"spome", fr:"Spome", ia:"plaque ovale vert clair, dôme à facettes (parti Spome)", mot:"Spome", folder:"turmoil"},
  {putUnder:"parties", src:"transhumanists", fr:"Transhumanistes", ia:"plaque ovale turquoise, cœur et signe infini (parti Transhumanistes)", mot:"Transhumanistes", folder:"turmoil"},
  {putUnder:"parties", src:"unity", fr:"Unité", ia:"plaque ovale bleue, anneaux blancs entrelacés (parti Unité)", mot:"Unité", folder:"turmoil"},

  // ---------- DIVERS (symboles, Turmoil, jalons…) ----------
  {putUnder:"misc", src:"other_player_background", text:"mc_otherbg", hidden:true},
  {putUnder:"misc", src:"arrow", fr:"Action"},
  {putUnder:"misc", src:"arrow_black", fr:"Flèche noire", ia:"flèche noire à bord clair, même forme que la flèche rouge d’action (qui, elle, est un symbole « arrow »)", defW:116, defH:55},   // point 705 : dessin seulement, ce n'est pas la flèche d'action
  {putUnder:"misc", src:"asterisc", fr:"Astérisque"},
  {putUnder:"misc", src:"bar", text:"Slash"},
  {putUnder:"misc", src:"chairman", fr:"Président", ia:"personnage blanc à cravate noire sur un fond noir arrondi en haut (Président)", req:1, qte:1, folder:"turmoil"},
  {putUnder:"misc", src:"colon", fr:"Deux-points"},
  {putUnder:"misc", src:"delegate", fr:"Délégué", ia:"personnage blanc sans cravate, sans fond (Délégué)", mot:["délégué","délégués"], bareme:"delegate", req:1, qte:1, folder:"turmoil"},
  {putUnder:"misc", src:"influence", fr:"Influence", ia:"petit personnage blanc dans une étoile noire à pointes (Influence)", req:1, qte:1, folder:"turmoil"},
  {putUnder:"misc", src:"party_leader", fr:"Chef de parti", ia:"personnage blanc à cravate noire, sans fond noir (Chef de parti)", req:1, qte:1, folder:"turmoil"},
  {putUnder:"misc", src:"corp_tag_holder", fr:"Support badge"},
  // Point 77 (14 décembre) : cartes Corporation et Prélude rangées dans Divers (le sous-dossier « Carte » de Ressources disparaît).
  {putUnder:"resources", src:"card_corp", fr:"Carte Corporation", mot:["carte Corporation", "cartes Corporation"], fem:1, bareme:"corp_card", ia:"carte Corporation (mini-carte avec Mars et la Terre)", otherbg:"res_otherbg", menuSection:"misc", defW:125, defH:92},
  {putUnder:"resources", src:"card_prelude", fr:"Carte Prélude", mot:["carte Prélude", "cartes Prélude"], fem:1, bareme:"prelude_card", ia:"carte Prélude (mini-carte avec un dôme sur Mars)", otherbg:"res_otherbg", menuSection:"misc", defW:126, defH:92},
  {putUnder:"misc", src:"effect", fr:"Effet (fond)", noMenu:true},   // point 725 : plus de bouton (remplacé par « Bandeau Action ») ; reste dessiné par les cadres EFFET / ACTION et par les anciennes cartes
  {putUnder:"misc", src:"action_banner", fr:"Bandeau Action", ia:"bandeau bleu brillant, bas légèrement bombé, avec le mot « ACTION » en lettres noires espacées (l’action d’une carte active ; à ne pas confondre avec la pastille orange « Action » ni avec la flèche rouge)", seul:1, defW:234, defH:50},   // point 725
  {putUnder:"misc", src:"plus_minus", fr:"Plus ou moins", ia:"symbole ± (plus ou moins), suivi de son chiffre", qte:1, defW:44, defH:55},
  {putUnder:"misc", src:"milestone", fr:"Objectif", bareme:"milestone", ia:"Objectif (médaille dorée sur une barre, avec « TM »)", defW:230, defH:93},
  {putUnder:"misc", src:"milestone_plate", fr:"Plaque Objectif", bareme:"milestone", ia:"plaque rectangulaire orange à bord rouge « MILESTONE » / « OBJECTIF » (valider un objectif)", defW:209, defH:46},   // point 676 : mêmes textes que « Objectif »
  {putUnder:"misc", src:"equals", fr:"Égal", ia:"signe égal « = »", defW:46, defH:30},
  {putUnder:"misc", src:"or", fr:"OU", ia:"mot « OU » entre deux lignes ou deux icônes", defW:73, defH:46},   // point 196 (habillage 15) : 120 % de l’ancienne taille (61 × 38)
  {putUnder:"misc", src:"steal", fr:"Volez", mot:["vol","vols"], ia:"mot « VOLEZ » en lettres noires avant un montant (voler des ressources à un autre joueur)", defW:272, defH:72},   // point 78 : l’ancien rendu à 179 % devient la taille native (100 %)
  {putUnder:"misc", src:"award", fr:"Récompense", bareme:"award", ia:"plaque orange « RÉCOMPENSE » (financer une récompense)", defW:190, defH:46},
  {putUnder:"misc", src:"standard_projects", fr:"Projets standards", ia:"pastille orange arrondie « PROJETS STANDARDS » (déclencheur : après avoir payé un projet standard)", seul:1, defW:176, defH:82},
  {putUnder:"misc", src:"purification", fr:"Purification", ia:"pastille orange arrondie « PURIFICATION » (le projet standard Purification)", seul:1, defW:176, defH:60},   // point 629
  {putUnder:"misc", src:"action", fr:"Pastille Action", ia:"pastille orange arrondie avec le seul mot « Action » (« +2 [Action] » : actions supplémentaires pendant ce tour ; à ne pas confondre avec « PROJETS STANDARDS » ni avec la flèche rouge d’action)", qte:1, defW:278, defH:69},   // point 655
  {putUnder:"misc", src:"research_phase", fr:"Pastille Phase de recherche", ia:"pastille ROUGE arrondie à bord gris « RESEARCH PHASE » / « Phase de recherche » (début de génération, quand on reçoit 4 cartes ; à ne pas confondre avec « PROJETS STANDARDS », orange)", seul:1, defW:252, defH:82},   // point 674
  {putUnder:"misc", src:"generation", fr:"Génération", ia:"pastille orange arrondie « Génération » ou « Gen N » (à chaque génération / à la génération N)", qte:1, req:1, defW:210, defH:70},
  // Session 8, point 248 : symboles du jeu en ligne officiel (bouclier, premier joueur en français, coches).
  {putUnder:"misc", src:"opponent_pawn", fr:"Pion adversaire", ia:"pion d’un adversaire : silhouette noire (tête ronde, corps carré) à contour rouge ; souvent après un « / » ou un « + » : par adversaire (à ne pas confondre avec le Délégué, blanc)", qte:1, defW:105, defH:137},   // point 656
  {putUnder:"misc", src:"checkmark", fr:"Coche", req:1, ia:"coche noire « ✓ »", defW:70, defH:56},
  {putUnder:"misc", src:"eye", fr:"Œil", ia:"œil blanc à contour noir, pupille noire (révéler, montrer aux autres joueurs)", seul:1, defW:92, defH:56},   // point 704 : aussi large que la pièce M€
  {putUnder:"misc", src:"effet_papillon", fr:"Effet papillon", ia:"bande orange de prérequis avec des tuiles Danger (flèches circulaires, plaques argentées) suivie de « : ±1 » (Effet papillon : déplacer chaque marqueur Danger d’un palier)", defW:680, defH:118},   // point 200
  {putUnder:"misc", src:"req_diagonal", text:"req_diagonal", hidden:true},

  // ---------- ENCADRÉS DE PRÉREQUIS ----------
  {putUnder:"requisites", src:"max_big", fr:"Prérequis maximum"},
  {putUnder:"requisites", src:"min_medium", fr:"Prérequis minimum"},
  {putUnder:"requisites", src:"normal", fr:"Sans prérequis"},

  // ---------- POINTS DE VICTOIRE ----------
  {putUnder:"VPs", src:"1_for", fr:"1 PV par…"},
  {putUnder:"VPs", src:"1", fr:"1 PV"},
  {putUnder:"VPs", src:"2_for", fr:"2 PV par…"},
  {putUnder:"VPs", src:"2", fr:"2 PV"},
  {putUnder:"VPs", src:"3", fr:"3 PV"},
  {putUnder:"VPs", src:"4", fr:"4 PV"},
  {putUnder:"VPs", src:"5", fr:"5 PV"},
  {putUnder:"VPs", src:"blank", fr:"Fond PV", otherbg:"vp_otherbg"},
  {putUnder:"VPs", src:"VPnegative", fr:"−PV"},
  // Point 716 : dessin seulement (aucune valeur, aucune phrase), se pose dans le corps ; « Barrer » = option du calque (layer.barre). Clé dans misc pour ne pas
  // suivre les règles de la pastille PV native.
  {putUnder:"misc", src:"vp_negatif_inconnu", fr:"PV −?", ia:"pastille ronde de points de victoire (planète Mars cerclée de gris) avec « −? » en noir : des PV négatifs, quel que soit leur nombre ; si elle est barrée d’une croix rouge, mettre misc/red_cross juste après", defW:120, defH:120, menuSection:"VPs"},
  {putUnder:"VPs", src:"n_for", fr:"/ PV", hidden:true},   // point 46 (après PR 43) : retiré de la barre, lu dans les anciens projets
  {putUnder:"VPs", src:"vp_bg", text:"vp_otherbg", hidden:true},

  // ---------- BOÎTE DE PRODUCTION ----------
  {putUnder:"productionboxes", src:"nxn", text:"prod_nxn", hidden:true},

  // ---------- ASSETS PERSO ----------
  // Points 212 et 213 (16 décembre) : un bouton direct par cube (plus de sous-dossier « Cubes »). L’ancien « Cube Argent »
  // (cube en fil de fer) s’appelle « Cube transparent » ; même clé, les anciens projets le retrouvent. Vrai cube d’argent : cube_argent_metal.
  {putUnder:"custom_assets", src:"cube_bleu", text:"Cube Bleu", caW:100, caH:95},
  {putUnder:"custom_assets", src:"cube_rouge", text:"Cube Rouge", caW:100, caH:95},
  {putUnder:"custom_assets", src:"cube_bronze", text:"Cube Bronze", caW:100, caH:95},
  {putUnder:"custom_assets", src:"cube_or", text:"Cube Or", caW:100, caH:95},
  {putUnder:"custom_assets", src:"cube_argent_metal", text:"Cube Argent", caW:100, caH:95},
  {putUnder:"custom_assets", src:"cube_blanc", text:"Cube blanc carré", ia:"carré blanc plat vu de face, en relief, à bord gris foncé, sans symbole (cube marqueur d’un joueur)", caW:78, caH:78},   // point 675 ; nom du bouton changé au point 706, clé inchangée
  {putUnder:"custom_assets", src:"cube_or_carre", text:"Cube or carré", ia:"carré jaune doré plat vu de face, en relief, à bord brun foncé, sans symbole ni chiffre (cube marqueur, pas une pièce de M€)", caW:78, caH:78},   // point 715
  // Point 706 : trois vrais cubes, à la taille des autres cubes de couleur.
  {putUnder:"custom_assets", src:"cube_blanc_3d", text:"Cube blanc", ia:"cube blanc en volume (trois faces visibles)", caW:100, caH:95},
  {putUnder:"custom_assets", src:"cube_gris", text:"Cube gris", ia:"cube gris en volume (trois faces visibles)", caW:100, caH:95},
  {putUnder:"custom_assets", src:"cube_multicolore", text:"Cube multicolore", ia:"cube en volume aux faces de plusieurs couleurs", caW:100, caH:95},
  {putUnder:"custom_assets", src:"cube_argent", text:"Cube transparent", caW:100, caH:100},
  // Habillage 14 (point 193) : remplacé par la tuile « Dôme » (tiles/sp_dome) des Tuiles spéciales, pas de doublon. Clé gardée, cachée.
  {putUnder:"custom_assets", src:"dome1", text:"Dôme", caW:130, caH:130, hidden:true},
  // Point 160 (habillage 10) : « Gradient » caché de la barre de gauche, remplacé par le curseur « Vignettage » de Peaufiner
  // (Atelier d'images). Clé gardée : une ancienne carte qui l'utilise s'ouvre toujours.
  {putUnder:"custom_assets", src:"picture_gradient", text:"Gradient", caGradient:true, hidden:true},
  {putUnder:"custom_assets", src:"prelude_back", text:"Dos Prélude", caW:83, caH:58},
  {putUnder:"custom_assets", src:"projet_standars", text:"Proj. Standard", caW:300, caH:81},
  {putUnder:"custom_assets", src:"sanctuaire", text:"Sanctuaire", caW:130, caH:142, hidden:true},
  // Habillage 14 (point 193) : remplacé par la tuile « Nature sauvage » (tiles/sp_wilderness) des Tuiles spéciales. Clé gardée,
  // cachée : une ancienne carte qui l’utilise s’ouvre toujours.
  {putUnder:"custom_assets", src:"wilderness1", text:"Wilderness", caW:130, caH:130, hidden:true},
  {putUnder:"custom_assets", src:"2_ressource_blanc", text:"Ressource Blanc", caW:150, caH:101},
  {putUnder:"custom_assets", src:"25ab", text:"25ab", caW:150, caH:150},
  {putUnder:"custom_assets", src:"cadre", text:"Cadre", caFullCanvas:true},
  {putUnder:"custom_assets", src:"cadre_rouge", text:"Cadre Rouge", caW:150, caH:173},
  {putUnder:"custom_assets", src:"card_border", text:"Card Border", caFullCanvas:true},
  {putUnder:"custom_assets", src:"cercle_rouge_100pct", text:"Cercle Rouge", caW:92, caH:92},
  // Points 210 et 211 (16 décembre) : éléments rangés dans « Assets perso » (clés inchangées : même dossier d’image).
  {putUnder:"tiles", src:"mars_space", fr:"Case de Mars", ia:"case de Mars vide (hexagone au contour noir épais, intérieur transparent)", otherbg:"tiles_otherbg", menuSection:"custom_assets"},
  {putUnder:"tiles", src:"mars_space_group3", fr:"Groupe de 3 cases", ia:"groupe de 3 cases de Mars en nid d’abeille (contours noirs)", menuSection:"custom_assets", defW:230, defH:206},
  {putUnder:"tiles", src:"nid_19_foret", fr:"19 cases, Forêt au centre", ia:"grand nid d’abeille de 19 cases hexagonales brunes avec une tuile Forêt au centre", menuSection:"custom_assets", seul:1, defW:290, defH:269},   // point 726 : dessin seulement (aucune phrase, aucune valeur)
  {putUnder:"tiles", src:"nid_19_ville", fr:"19 cases, Cité au centre", ia:"grand nid d’abeille de 19 cases hexagonales brunes avec une tuile Cité au centre", menuSection:"custom_assets", seul:1, defW:290, defH:269},
  {putUnder:"misc", src:"red_cross", fr:"Croix rouge", req:1, ia:"grande croix rouge posée sur une icône (retirer / annuler) : mettre juste après l’icône barrée", defW:80, defH:80, menuSection:"custom_assets"},
  // Point 650 (28 décembre 2026) : les icônes « carte verte / bleue / rouge » des statistiques d'une série (js/analyse-serie.js lit ces mêmes images).
  {putUnder:"misc", src:"card_green", fr:"Icône carte verte", ia:"petite carte au large bord vert (une carte verte)", mot:["carte verte","cartes vertes"], fem:1, req:1, qte:1, defW:72, defH:92, menuSection:"custom_assets"},
  {putUnder:"misc", src:"card_blue", fr:"Icône carte bleue", ia:"petite carte au large bord bleu (une carte bleue)", mot:["carte bleue","cartes bleues"], fem:1, req:1, qte:1, defW:72, defH:92, menuSection:"custom_assets"},
  {putUnder:"misc", src:"card_red", fr:"Icône carte rouge", ia:"petite carte au large bord rouge (une carte rouge, Événement)", mot:["carte rouge","cartes rouges"], fem:1, req:1, qte:1, defW:72, defH:92, menuSection:"custom_assets"},
  {putUnder:"misc", src:"swap_arrows", fr:"Échange", req:1, bareme:"card_swap", ia:"deux flèches rouges courbes d’échange", defW:96, defH:80, menuSection:"custom_assets"},
  {putUnder:"misc", src:"shield", fr:"Bouclier", req:1, ia:"bouclier noir (protection)", defW:64, defH:70, menuSection:"custom_assets"},
  {putUnder:"misc", src:"first_player", fr:"Premier joueur", ia:"onglet gris « 1er » (premier joueur)", defW:90, defH:60, menuSection:"custom_assets"},
  {putUnder:"misc", src:"first_player_marker", fr:"Marqueur premier joueur", ia:"rond avec la planète Mars et un grand « 1 » blanc (marqueur premier joueur)", defW:106, defH:106, menuSection:"custom_assets"},   // point 707 : mêmes phrases que « Premier joueur »
  {putUnder:"misc", src:"circle_checkmark", fr:"Coche cerclée", req:1, ia:"coche bleue dans un cercle bleu", defW:64, defH:64, menuSection:"custom_assets"},

  // ---------- ICÔNES D’EXTENSION ----------
  // Point 97 (14 décembre) : toujours visibles = les principales ; tout le reste derrière le bouton « Autres extensions ».
  // Les doublons « officiels » ont été retirés (ANCIENNES_CLES). Point 113 : Base, Colonie 2, Vénus 2 / 3 et Violet Vénus
  // passent dans « Autres extensions », Corp Era dans les principales. Point 114 : le « T » vert cerclé n'est PAS Turmoil
  // (icône d'origine inconnue, absente des extensions officielles) ; le vrai Turmoil est « Turmoil 1 » (clé 20_turmoil).
  {putUnder:"icons_extensions", src:"2prelude", text:"Prélude"},
  {putUnder:"icons_extensions", src:"off_prelude2", text:"Prélude 2"},
  {putUnder:"icons_extensions", src:"16_colony", text:"Colonie"},
  {putUnder:"icons_extensions", src:"5_Venus", text:"Vénus"},
  {putUnder:"icons_extensions", src:"20_turmoil", text:"Turmoil 1"},
  {putUnder:"icons_extensions", src:"3T", text:"T vert (non officielle)"},
  {putUnder:"icons_extensions", src:"8_corpera", text:"Corp Era"},
  {putUnder:"icons_extensions", src:"1A", text:"Base"},
  {putUnder:"icons_extensions", src:"19_colony2", text:"Colonie 2"},
  {putUnder:"icons_extensions", src:"7_venus 2", text:"Vénus 2"},
  {putUnder:"icons_extensions", src:"14_venus3", text:"Vénus 3"},
  {putUnder:"icons_extensions", src:"18_violetvenus", text:"Violet Vénus", ia:"rond violet avec un triangle noir pointant à gauche"},
  {putUnder:"icons_extensions", src:"promo", text:"Promo", extPos:{x:56, y:869, w:35}},
  {putUnder:"icons_extensions", src:"4N", text:"Némésis"},
  {putUnder:"icons_extensions", src:"9_moon", text:"Moon"},
  {putUnder:"icons_extensions", src:"off_themoon", text:"La Lune (officielle)"},
  {putUnder:"icons_extensions", src:"17_ares ", text:"Arès"},
  {putUnder:"icons_extensions", src:"off_ares", text:"Arès (officielle)"},
  {putUnder:"icons_extensions", src:"6_violette", text:"Violette", ia:"rond violet foncé avec une spirale (tourbillon) sombre"},
  {putUnder:"icons_extensions", src:"15_violet2", text:"Violet 2", ia:"rond violet vif avec une spirale (tourbillon) blanche"},
  {putUnder:"icons_extensions", src:"10_H", text:"Hydrogène"},
  {putUnder:"icons_extensions", src:"11_silesia", text:"Silésia", ia:"losange violet avec un S blanc"},
  {putUnder:"icons_extensions", src:"12_O", text:"Oxygène"},
  {putUnder:"icons_extensions", src:"13_nuclear", text:"Nucléaire"},
  {putUnder:"icons_extensions", src:"21_epic", text:"Épique", extPos:{x:393, y:1040, w:40}},
  {putUnder:"icons_extensions", src:"22_fighter", text:"Fighter"},
  {putUnder:"icons_extensions", src:"23_B", text:"B", extPos:{x:28, y:1028, w:40}},
  {putUnder:"icons_extensions", src:"24_J", text:"J (série perso)", ia:"hexagone bleu à liseré blanc et rouge avec un J blanc"},
  // Point 814 (2 janvier 2027) : cartes officielles rééquilibrées de Julien (série « V2 », numéro officiel inchangé).
  {putUnder:"icons_extensions", src:"25_V2", text:"V2 (carte rééquilibrée)", ia:"hexagone noir à contour doré avec « V2 » en blanc"},
  {putUnder:"icons_extensions", src:"off_agendas", text:"Agendas (officielle)"},
  {putUnder:"icons_extensions", src:"off_ceo", text:"PDG (officielle)"},
  {putUnder:"icons_extensions", src:"off_community", text:"Communauté (officielle)"},
  {putUnder:"icons_extensions", src:"off_deltaProject", text:"Delta Project (officielle)"},
  {putUnder:"icons_extensions", src:"off_escapeVelocity", text:"Vitesse de libération (officielle)"},
  {putUnder:"icons_extensions", src:"off_extras", text:"Extras (officielle)"},
  {putUnder:"icons_extensions", src:"off_pathfinders", text:"Pathfinders (officielle)"},
  {putUnder:"icons_extensions", src:"off_starwars", text:"Star Wars (officielle)"},
  {putUnder:"icons_extensions", src:"off_underworld", text:"Underworld (officielle)"}
];

// ---------- Lecture du catalogue ----------
var Catalogue = (function () {
  var parCle = {};
  CATALOGUE.forEach(function (f, i) {
    parCle[f.putUnder + "/" + f.src] = i;
    // Nom affiché sur le bouton.
    if (f.text === undefined) f.text = f.fr !== undefined ? f.fr : "";
  });
  return {
    // Clé d'une fiche : "dossier/image".
    cle: function (f) { return f.putUnder + "/" + f.src; },
    // Numéro (place dans CATALOGUE) de l'élément qui porte cette clé, ou -1. Ce numéro ne vaut que pendant la session : ne jamais l'enregistrer.
    numero: function (cle) { if (ANCIENNES_CLES[cle]) cle = ANCIENNES_CLES[cle]; return parCle.hasOwnProperty(cle) ? parCle[cle] : -1; },
    fiche: function (cle) { var n = this.numero(cle); return n < 0 ? null : CATALOGUE[n]; },
    // Table { src: valeur du champ } pour les fiches des rubriques données qui renseignent ce champ.
    table: function (champ, rubriques) {
      var t = {};
      CATALOGUE.forEach(function (f) { if (f[champ] !== undefined && rubriques.indexOf(f.putUnder) !== -1) t[f.src] = f[champ]; });
      return t;
    },
    // Table { clé: valeur du champ } pour toutes les fiches qui renseignent ce champ.
    tableParCle: function (champ) {
      var t = {};
      CATALOGUE.forEach(function (f) { if (f[champ] !== undefined) t[f.putUnder + "/" + f.src] = f[champ]; });
      return t;
    },
    // Calque de type « block » lu dans une sauvegarde → numéro de son élément (-1 : élément inconnu).
    // Nouveau format : le calque porte « cle ». Ancien format (avant décembre 2026) : il porte « iNum », la place de l'élément dans la liste de l'époque.
    numeroEnregistre: function (calque) {
      if (typeof calque.cle === "string") return this.numero(calque.cle);
      if (typeof calque.iNum === "number" && ANCIENS_NUMEROS[calque.iNum]) return this.numero(ANCIENS_NUMEROS[calque.iNum]);
      return -1;
    }
  };
})();

// ---------- Compatibilité avec les anciens projets ----------
// Clé renommée → nouvelle clé. Ex. : "resources/data": "resources/donnee".
var ANCIENNES_CLES = { "custom_assets/1_promo_marker": "icons_extensions/promo",
  // Point 97 (14 décembre) : doublons « officiels » retirés, remplacés par l'icône équivalente.
  "icons_extensions/off_promo": "icons_extensions/promo", "icons_extensions/off_turmoil": "icons_extensions/20_turmoil", "icons_extensions/off_venus": "icons_extensions/14_venus3",
  "icons_extensions/off_prelude": "icons_extensions/2prelude", "icons_extensions/off_colonies": "icons_extensions/16_colony", "icons_extensions/off_corporateEra": "icons_extensions/8_corpera" };
// Jusqu'en décembre 2026, les projets enregistraient chaque élément par son numéro dans la liste de l'époque.
// Cette liste figée (numéro → clé) permet de rouvrir ces projets. NE JAMAIS LA MODIFIER, ne rien y ajouter.
var ANCIENS_NUMEROS = [
  "templates/green_normal", "templates/green_small_bottom", "templates/green_big_bottom", "templates/blue_normal", "templates/blue_big_bottom", "templates/blue_big_top",
  "templates/red_normal", "templates/red_small_bottom", "globalparameters/oxygen", "globalparameters/temperature", "globalparameters/venus", "misc/megacredit",
  "misc/other_player_background", "misc/arrow", "misc/asterisc", "misc/bar", "misc/chairman", "misc/colon",
  "misc/delegate", "misc/influence", "parties/bureacrats", "parties/centrists", "parties/empower", "parties/greens",
  "parties/kelvinists", "parties/mars_first", "parties/populists", "parties/reds", "parties/scientists", "parties/spome",
  "parties/transhumanists", "parties/unity", "productionboxes/nxn", "requisites/max_big", "requisites/min_medium", "requisites/normal",
  "resources/animal", "resources/card", "resources/data", "resources/fighter", "resources/floater", "resources/heat",
  "resources/microbe", "resources/other_player_background", "resources/plant", "resources/power", "resources/radiation", "resources/science",
  "resources/steel", "resources/titanium", "resources/TR", "resources/wild", "tags/animal", "tags/building",
  "tags/city", "tags/earth", "tags/event", "tags/galactic", "tags/infrastructure", "tags/jovian",
  "tags/mars", "tags/microbe", "tags/moon", "tags/other_player_background", "tags/planetary", "tags/plant",
  "tags/power", "tags/radioactive", "tags/science", "tags/space", "tags/venus", "tags/wild",
  "tiles/city", "tiles/colony", "tiles/empty", "tiles/greenery_no_O2", "tiles/greenery", "tiles/ocean",
  "tiles/off-world_city", "tiles/special", "tiles/trade", "VPs/1_for", "VPs/1", "VPs/2_for",
  "VPs/2", "VPs/3", "VPs/4", "VPs/5", "VPs/blank", "VPs/VPnegative",
  "VPs/n_for", "VPs/vp_bg", "misc/party_leader", "templates/prelude", "templates/corporation", "misc/corp_tag_holder",
  "misc/effect", "tags/multitag", "tiles/other_player_background", "tiles/colony_trade_bg", "tags/mercury", "resources/asteroid",
  "resources/ore", "custom_assets/cube_bleu", "custom_assets/cube_rouge", "custom_assets/dome1", "custom_assets/picture_gradient", "custom_assets/prelude_back",
  "custom_assets/projet_standars", "custom_assets/sanctuaire", "custom_assets/wilderness1", "custom_assets/1_promo_marker", "custom_assets/2_ressource_blanc", "custom_assets/25ab",
  "custom_assets/cadre", "custom_assets/cadre_rouge", "custom_assets/card_border", "custom_assets/cercle_rouge_100pct", "icons_extensions/1A", "icons_extensions/2prelude",
  "icons_extensions/3T", "icons_extensions/4N", "icons_extensions/5_Venus", "icons_extensions/6_violette", "icons_extensions/7_venus 2", "icons_extensions/8_corpera",
  "icons_extensions/9_moon", "icons_extensions/10_H", "icons_extensions/11_silesia", "icons_extensions/12_O", "icons_extensions/13_nuclear", "icons_extensions/14_venus3",
  "icons_extensions/15_violet2", "icons_extensions/16_colony", "icons_extensions/17_ares ", "icons_extensions/18_violetvenus", "icons_extensions/19_colony2", "icons_extensions/20_turmoil",
  "icons_extensions/21_epic", "icons_extensions/22_fighter", "tiles/special_antenna", "tiles/mars_space", "tiles/mars_space_group3", "resources/card_corp",
  "resources/card_prelude", "misc/plus_minus", "misc/milestone", "custom_assets/cube_argent", "icons_extensions/23_B", "tiles/sp_bio_fertilizer",
  "tiles/sp_capital", "tiles/sp_commercial_district", "tiles/sp_ecological_zone", "tiles/sp_industrial_center", "tiles/sp_lava_flows", "tiles/sp_natural_preserve",
  "tiles/sp_crater", "tiles/sp_mining_area", "tiles/sp_mohole_area", "tiles/sp_nuclear_zone", "tiles/sp_ocean_farm", "tiles/sp_ocean_sanctuary",
  "tiles/sp_oceanic_city", "tiles/sp_solar_farm", "tiles/sp_restricted_area", "tiles/sp_erosion", "tiles/sp_dust_storm", "tiles/colony_tile",
  "misc/red_cross", "misc/swap_arrows", "resources/disease", "resources/graphene", "resources/power_heat", "resources/diverse",
  "resources/hydroelectric", "tiles/city_or_special", "misc/equals", "misc/or", "resources/cathedral", "misc/award",
  "tiles/any_tile"
];
