# Organisation du code

Le site s'ouvre toujours par `tm_cardmaker.html`, sans rien installer ni fabriquer. Cette page ne contient plus que la
structure (barre de gauche, fenêtres) ; le style est dans `css/`, le code dans `js/`. Les fichiers sont chargés dans
l'ordre de ce tableau.

**Habillage de l'interface** (redesign « plateau de corporation », 19 décembre 2026) : `css/habillage.css`, chargé tout en bas
de la page (après les styles ajoutés par le code, qu'il remplace). Métal brossé, boutons « ressource titane », bouton principal
en pièce M€, mode actif violet, action qui efface en rouge, sélection dorée, plaques cuivrées en police Prototype, texte en
Barlow (`fonts/Barlow-*.woff2`, licence SIL OFL). Il ne change ni les cartes, ni leur export, ni les RAW ; la carte garde
exactement sa place à l'écran (bord de 2 px conservé autour du canevas, sinon les glisser-déposer des tests se décalent).

**Flux de création de séries** (22 décembre 2026) : `css/flux-series.css` (bandeau, écran avant / après, colonnes repliées, mémoire).

**Analyse de série** : `css/analyse-serie.css` (points 344 à 384), chargé après `css/accueil.css`.

**Ergonomie** (habillage 9, points 132 à 156, 20 décembre 2026) : `css/ergonomie.css`, chargé après `css/accueil.css` :
en-tête de la colonne de gauche (logo = Accueil, ↩ ↪), sélecteur unique collé en haut « Un clic place dans : » (Zone badge /
Dans le texte / Prérequis / Points de victoire, `tagMode` "vp" en plus), boutons Écrire / Hauteur / Aimant à gauche de la carte
(`#carte-outils`), menu Fichier (Valider la carte, exports côte à côte, nom de la série), Mes cartes en grand (vignettes 600 px).
Le texte du prérequis existe dès que l'encadré est posé (vide, ou « max ») et se tape en cliquant le prérequis sur la carte.
Rien ne change dans les RAW.

**Habillage 10** (points 158 à 166, 20 décembre 2026) : titre dessiné à la taille de son calque (case « Taille automatique
du titre » dans ⚙️ Paramètres, éteinte, `E.titreAuto`) ; « Peaufiner » dans le calque d'une image (`TMAtelier.ouvrirCouche`),
l'Atelier reprend exactement le cadrage de la carte et « Mettre sur la carte » remet l'image dans le même calque ;
Vignettage (`vignetteDessin`, `_lum.v`) et « Alertes » (blancs cramés / noirs bouchés, à l'écran seulement) dans Peaufiner ;
« 4 illustrations » ne reprend ni les styles ni les idées déjà vus pour la carte ; « Rechercher un style » dans l'Atelier ;
propositions d'écriture gardées par carte dans le navigateur (`tm_propositions_cartes`, jamais dans le RAW) ; avis Claude /
ChatGPT rangés sur le côté (`.tm-cote`) avec boutons « Appliquer » (titre et texte d'ambiance ; `proposition` dans le
schéma de `avis-synthese.js`, le coût n'a plus de bouton depuis le point 580) ; Ctrl+C sur un texte sélectionné copie le texte (plus le calque).

**Pictogrammes de l'interface** (point 26 de « habillage 2 ») : `icones_interface/*.svg`, au trait, acier clair, un par action
(Mes cartes, Charger un fichier RAW, Importer une carte, Avis Claude / ChatGPT, Générer, Analyser une série, Comparer…). Ils
servent seulement aux boutons et menus du site (classe `tm-picto`) : ce ne sont PAS des éléments de carte (rien dans
`catalogue.js`, rien dans les RAW). Une icône du jeu n'est gardée dans un bouton que si elle a un vrai sens (ex. l'outil de
« Peaufiner »). Jamais d'émoji. Les boutons payants (orange Data, `tm-paye`) n'ont aucune icône : texte + prix.

| Fichier | Rôle |
|---|---|
| `ajustement-images.js` | rangement des images de l'utilisateur dans un projet exporté |
| `traductions.js` | tous les textes de l’interface (le site est uniquement en français) |
| `onglets.js` | point 688 : plusieurs onglets du site à la fois : mémoire propre à l'onglet, une carte écrite par un seul onglet (verrou du navigateur), voile « Travailler ici », messages entre onglets (`TMOnglets`) |
| `outils.js` | petites fonctions communes (`$`, `esc`, `lsGet`, `lsSet`), **l'unique appel à Claude** (`TMClaude.appeler`) et les fenêtres du site `TMDialogue.alerte / confirmer / demander` (jamais `alert`, `confirm`, `prompt` du navigateur) |
| `catalogue.js` | **le catalogue des éléments** : une fiche par élément (voir plus bas) |
| `editeur/etat.js` | état de l'éditeur, annuler / refaire |
| `editeur/donnees.js` | réglages prédéfinis (positions, tailles) et modèles de carte |
| `editeur/calques.js` | placement automatique, fenêtres, barre de gauche, liste des calques |
| `editeur/rendu.js` | dessin de la carte sur le canevas |
| `editeur/blocs-et-projets.js` | sauvegarde automatique, boutons de la barre de gauche, ouverture et export des projets |
| `editeur/parametres.js` | panneau de réglages d'un calque, ajout d'un élément, d'un texte, d'une boîte |
| `editeur/images-polices.js` | images et polices de l'utilisateur, lecture d'un projet |
| `editeur/souris-clavier.js` | souris, clavier, glisser-déposer, sélection de groupe |
| `editeur/modeles.js` | changement de modèle, verrous |
| `editeur/divers.js` | données cachées dans l'image, zoom, nom de fichier, largeur des colonnes |
| `editeur/demarrage.js` | démarrage du site. La carte en cours n'est rouverte qu'une fois TOUS les fichiers chargés (`DOMContentLoaded`), et pas du tout s'il en manque un ; rien n'est enregistré avant (`ecritureSuspendue()` dans `blocs-et-projets.js`). Avant le 24 décembre 2026, un chargement lent (Ctrl+F5) pouvait rouvrir la carte à moitié puis garder cette version incomplète |
| `interface/langue.js` | application des textes de l’interface à toute la page |
| `interface/reglages.js` | fenêtre ⚙ Paramètres (ordre des sections, case « Mode expert ») ; l'ancien tutoriel long a été retiré (point 225) ; le guide court d'aujourd'hui est `interface/tutoriel.js` |
| `interface/ressenti.js` | animations de ressenti (points 215, 216, 248) : déroulés, apparition « pop » d'un élément créé à la main ; l'état de l'animation n'est jamais rangé dans le calque (donc jamais dans le RAW) ; tout est coupé si le système demande moins d'animations |
| `interface/calques-vue.js` | liste des calques Allégé / Complet, tuiles compactes, panneau d'un calque (« Taille », boutons qui s'allument, rangée Gras / Italique / alignement) : affichage seulement, ne change ni la carte ni le RAW |
| `interface/recherche.js` | champ de recherche au-dessus de la barre de gauche |
| `interface/copier-zoom-comparer.js` | copier / coller un calque, zoom ; bouton « Auto » du zoom (habillage 6, point 95 : toute la carte visible sans défiler, recalé quand la fenêtre ou les colonnes bougent, coupé en touchant au curseur ; `TMZoomAuto`). La comparaison avec une image (« Comparer avec… ») est retirée (point 91) |
| `interface/accueil-anime.js` | écran d'accueil : page cachée tant que les styles et polices ne sont pas prêts (classe `tm-pret`), arrivée ~2,7 s (passable d'un clic), ciel, places des planètes et caméra. Point 309 : tout l'état tient dans `temps` et `graine0` ; les planètes sont préparées pendant la vitesse lumière, qui dure jusqu'à ce qu'elles soient prêtes (7 s au plus, point 313) ; à l'arrêt, planètes et lunes sont en place, sans fondu ; rien ne tourne dans l'éditeur, onglet caché ou avec « Animation réduite » (`tm_anim_reduite`). `TMAccueilAnime.apercu(secondes, graine)` dessine un instant précis pour vérifier. Immobile si `navigator.webdriver` ou moins d'animations demandé |
| `interface/accueil-astres.js` | Mars, Soleil, Jupiter et Vénus par la carte graphique (WebGL), avec les cartes de couleur et d’altitude de `images/accueil/` (origine : `SOURCES.txt`). `DUREE` (120) = secondes jusqu'à l'état final, qui reste (point 316 : pas de remise à zéro). `TMAstres.etapes(secondes)` = où en est la terraformation (tout avance ensemble ; `poussiere` = tempête qui cache la remise à zéro). Sans WebGL : ancien dessin de Mars et du Soleil, sans terraformation ni événements. |
| `interface/accueil-evenements.js` | point 309 : 25 événements tirés des cartes du jeu (`catalogue`), 24 en deux minutes dans un ordre au hasard (`programme(graine)`), « Zone nucléaire » toujours au milieu, rien après la fin, 3 chutes et 6 effets au plus à la fois ; lunes de Jupiter, Phobos et Déimos, Saturne et Titan (`TMEvenements`) |
| `interface/accueil.js` | boutons de l'accueil (points 49 à 51) : « Créer une carte » → types de carte, choix « Dans quelle série ? » au-dessus des types, « Importer une carte (RAW ou image) » (un ou plusieurs fichiers, glisser-déposer) (`TMAccueil`) |
| `interface/fenetres-avis.js` | points 579 et 644 : fenêtres « Avis Claude », « Avis ChatGPT » et carte officielle (`#off-voir`) à déplacer (par le titre) et à agrandir (par les bords), place gardée dans le navigateur (`tm_fenetres_avis`), double-clic sur le titre = place d'origine (`TMFenetresAvis`) |
| `interface/fenetres.js` | fermeture commune de toutes les fenêtres : croix ✕, clic sur le fond, touche Échap |
| `interface/tutoriel.js` | guide très court (point 31 de « habillage 2 ») : petit encadré fixe en haut à gauche, une consigne à la fois qui avance seule dès que l’action est faite (modèle, badges, prérequis, ressources / production, PV, titre, ambiance, illustration), « Suivant » et petite croix ; s’ouvre seul à la toute première visite (LS `tm_guide_vu`), relancé par « Tutoriel » sur l’accueil ; ne touche ni la carte ni le RAW |
| `import.js` | 📷 import d'une carte : Claude fait l'inventaire (avec positions), la carte est construite comme des clics du panneau de gauche, éléments placés à leur position d'origine, icônes inconnues ciblées, original en calque « Référence » |
| `journal.js` | 📓 journal : icônes inconnues, corrections et actions dans l'éditeur, téléchargeable (⚙ Paramètres) |
| `equilibrage.js` | ⚖️ barème et calcul d'équilibrage |
| `generateur.js` | 🎲 générateur de cartes |
| `generateur-construction.js` | 🎲 construit la carte générée avec les outils de l’éditeur (compteurs, boîtes, prérequis) |
| `ergo/base.js` | ergonomie : zones des modèles, rôles des calques |
| `ergo/texte-mise-en-page.js` | mise en page de la description et du texte d'ambiance |
| `ergo/corps-pv-prerequis.js` | icônes du corps, pastille de PV, encadré de prérequis |
| `ergo/pose-et-presets.js` | pose d'une icône (aimant), cartes de l'écran d'accueil |
| `ergo/quantites-production.js` | quantités (◀ n ▶), boîte de production, barre sous une icône |
| `ergo/description-auto.js` | **description automatique** et textes d'action / d'effet |
| `ergo/entree-equilibrage.js` | lecture de la carte pour l'équilibrage en direct |
| `ergo/asterisque-modes.js` | astérisque, modes de clic, rangée du haut des cartes bleues |
| `ergo/harmoniser-barre-laterale.js` | bouton Harmoniser, rubriques de la barre de gauche |
| `ergo/horizontales.js` | Préludes et corporations (lot B) : zones (effet immédiat / départ, cadres EFFET et ACTION), rangement des icônes, textes automatiques par zone, badges et support, fond à 10 %, logo, variantes de modèle |
| `ergo/extensions.js` | icônes d'extension : rangées en colonne le long du bord gauche (3 au plus), bascule, variantes exclusives, icône automatique Vénus / Colonies / Turmoil |
| `ergo/insertion.js` | glisser une icône pour l’insérer entre deux autres (barre dorée) ou l’inverser avec une autre, dans le corps, les lignes action / effet et la boîte de production (audit G2) |
| `ergo/texte-28.js` | conversion d'une carte ouverte : textes de description / action / effet / ambiance à 27 exactement -> 28, nouvelle mise en page de ces textes, repère `_t28` sur la base, détection des textes qui débordent ou touchent une icône (`E.texte28`, habillage 17) |
| `ergo/pv-libre.js` | icône PV libre (habillage 7, points 120-121) : un élément PV GLISSÉ sur la carte = nouveau PV libre (clé `VPs/blank` + champ facultatif `_pvLibre = { v, per, icone }`), non verrouillé, sans consigne de ligne ; le PV natif n'est pas touché. Petite barre : valeur, −, « / », icône dedans, fond rouge |
| `ergo/illustration.js` | illustration de la carte : pastille de qualité d’impression (dpi) dans la zone du dessin, image glissée depuis l’ordinateur ou collée (Ctrl+V) qui devient l’illustration |
| `ergo/hauteur-image.js` | ↕ hauteur de l’illustration réglable (point 284) : bouton « Régler la hauteur de l’image », poignées visibles d'office, cachées par le bouton (éléments de la page, jamais exportées), modèle redessiné en tranches (bandes sans motif étirées), géométrie `ART` / `BODY_TOP` / `BLUE_TOP` recalculée à chaque dessin |
| `ergo/optimiser-place.js` | bouton « Optimiser la place » à côté d'Harmoniser (22 décembre 2026) : textes et icônes toujours en taille native, badges et effet remontés, bas de carte tassé sur les bords et les lignes, image la plus haute possible ; plusieurs dispositions essayées, la meilleure gardée, une seule annulation (`E.optimiserPlace(muet)`, `E.placeOptimisee`) |
| `ergo/aimant-coupe.js` | aimant désactivé (points 258 et 259) : aucun automatisme ne déplace ni ne redimensionne un élément ; seule une demande explicite (bouton, glissement) agit |
| `ergo/verrou.js` | verrou des icônes et des images (point 738), partie visible de l'illustration (739), nouveau texte au double-clic dans la zone grise (736) |
| `ergo/texte-sur-carte.js` | ✏️ texte modifié directement sur la carte au double-clic (point 290) : zone d’écriture à la place du texte, barre Gras / Italique / Casse, sortie par Échap ou clic dehors ; dessin des textes mis en forme en partie (`_fmt`) |
| `aide-ecriture.js` | colonne de droite : ⚖️ équilibrage en direct et ✍️ écriture (titres, ambiance, illustrations) ; liste des styles d’illustration (`STYLES`, ~140, 6e champ = famille ; identifiants jamais renommés) et vignettes d’exemple (fichiers `custom_assets/styles/<id>.jpg` listés dans `VIGNETTES_SITE`, sinon créées dans le navigateur, IndexedDB `tm_vignettes`) |
| `vignettes-scenes.js` | points 265 à 267 : `TM_VIGNETTES`, une scène par style (clé = identifiant du style), règles de palette communes, scènes de secours en cas de refus d’OpenAI, numéro de version des scènes (une vignette plus ancienne compte comme « manquante »). Jamais de nom de jeu, d’artiste ni de personnage dans ces textes (vérifié par le test `atelier-vignettes-par-style`) |
| `croquis.js` | point 585 : « Faire un croquis » dans l'Atelier d'images : surface de dessin (stylo, ovale, rectangle, ligne, étiquette), image du croquis et description du plan ; l'envoi à OpenAI est dans `atelier-images.js` (`dessinerCroquis`) |
| `atelier-images.js` | 🖼️ Atelier d'images (grande fenêtre « ⚙️ Peaufiner ») : refonte des points 251 à 264 : en haut « Mettre sur la carte » et « Générer la variation » ; à gauche UN champ de message écrit ou dicté (première image et modification de l’image affichée), idées d’après la carte, « Générer » (une image par style coché, jamais grisé d’office), trois « Surprends-moi » ; au centre cadrage en direct (souris sur l’image seulement, fond en damier), « Remplir les zones vides » (image verrouillée, pastille qui tourne), retouche par zone, « Améliorer la résolution » (ESRGAN chargée à la demande depuis jsDelivr) ; à droite la grille continue des styles par famille, bande des styles cochés, boutons provisoires des vignettes ; en bas la bande des images (nouvelles en premier) ; mode logo inchangé ; utilise `TMAssist.img` |
| `icone-proposee.js` | 🔣 section « Iconographie » des deux avis (point 251) : seulement pour une phrase de la carte qui n’a AUCUNE icône, jamais en remplacement d’une icône posée ; icône unique d’un seul tenant, charte visuelle du jeu, dessinée par OpenAI sur fond transparent, « Poser sur la carte » (calque image déplaçable), « Autre icône » ; sinon, bouton « Forcer une iconographie » (point 273 : ChatGPT propose quand même une icône fidèle à la charte du jeu) |
| `icones-inconnues.js` | 🆕 icônes inconnues vues à l’import (points 275 et 276) : « Télécharger l’icône » dans l’encadré rouge, liste gardée dans le navigateur (IndexedDB `tm_icones_inconnues`), écran « Icônes à ajouter au site » (cases à cocher, ZIP, suppression) |
| `pouces.js` | Pouce vert / pouce rouge sur les propositions, séparés pour le titre, le texte d’ambiance et l’image (point 535), et styles graphiques tirés au sort (point 536). Expose `TMPouces` |
| `alertes-ignorees.js` | « Ignorer » sur chaque alerte du site (points 756 et 761) : `TMIgnore.cle / est / ignorer / retablir`, mémoire du navigateur `tm_alertes_ignorees` (carte + signature de l'alerte : elle revient si ce qui l'a déclenchée change) |
| `ergo/icones-texte.js` | alerte « Icônes et texte différents » (point 761) : `TMErgo.iconesTexte()` compare les icônes de la carte à son texte de description (production, gains, pioche, paramètres, océans, NT, PV) et se tait dans le doute ; panneau `#it-alerte` au moment de valider la carte |
| `charte-page.js` | points 745 et 750 : onglet « Ma charte » de Paramètres (`TMChartePage`) : les cinq parties de la charte de création, lisibles et modifiables, et les listes des styles d’image appris |
| `avis-synthese.js` | 🧾 plan commun des deux avis (points 166 à 168) : 1 Équilibrage, 2 Jouer cette carte, 3 Composition, 4 Cohérence (titre, effets, prérequis, icônes, illustration, texte d’ambiance) ; verdict ✔ / ✘, 3 puces au plus, une solution « Je mettrais… » par section, « Détails » repliés |
| `avis-dernier.js` | Point 198 : dernier « Avis Claude » et dernier « Avis ChatGPT » gardés carte par carte (localStorage `tm_avis_dernier`, champ facultatif `avis` en tête du RAW), bouton « Revoir le dernier avis » |
| `avis-demande.js` | point 558 : un seul bouton lance l'« Avis Claude » et l'« Avis ChatGPT » en même temps, chaque fenêtre s'ouvre dès que son avis est prêt (`TMAvisDemande.lancer`) ; l'iconographie reste demandée à part, avec son prix |
| `niveaux-ia.js` | Point 490 : un niveau par clé (Économique, Conseillé, Meilleure qualité), modèles et tarifs (`TMNiveaux`). **Seul endroit où un modèle de texte est nommé** |
| `avis-chatgpt.js` | 🎲 « Avis ChatGPT » sur l'équilibrage (joueur pro à la table, OpenAI `chat-latest`), avis indépendant : il ne reçoit pas l'« Avis Claude » |
| `reconnaissance-image.js` | 🔎 lecture d’une **image** de carte pour « Analyser une série » (points 178 et 179), 100 % locale, sans IA : image exportée par le site = calques lus dans le bloc caché « tm_cardmaker » du PNG (exact) ; autre image = modèle, coût, badges, PV, prérequis et icônes du corps reconnus en redessinant les éléments du catalogue et en comparant les pixels ; renvoie des calques au format RAW |
| `serie-conseils.js` | calculs purs de l’analyse de série (points 344 à 384, aucun affichage) : tolérance réglable (`tolerance`, `verdict`), liste des statistiques (`mesures`), solutions au minimum de cartes (`solutions`), effet des solutions cochées (`appliquer`), ordre des priorités, plan d’action (`plan`). À charger avant `analyse-serie.js` |
| `excel.js` | point 533 : écrit et lit des fichiers `.xlsx` sans bibliothèque (`TMExcel.classeur`, `TMExcel.lire`), textes seulement |
| `series-excel.js` | points 533 et 552 : export Excel d'une série, fichiers Excel branchés comme extensions (IndexedDB `tm_excel`), doublons de titre et d'effet, recherche, carte théorique (`TMSeriesExcel`, événement `tm-excel`) ; depuis le point 680, les séries du site et les cartes officielles servent aussi aux doublons |
| `analyse-serie.js` | 📊 « Analyser une série » (écran d’accueil, points 169 à 177) : lit plusieurs RAW sans toucher à la carte en cours, statistiques comparées aux cartes officielles (`equilibrage/reference-serie.js`, fabriqué par `tests/outils/reference-serie.js`), tri et filtres, une dizaine de solutions chiffrées, bouton facultatif « 🤖 Proposer des pistes » (Claude). **Points 344 à 356 : fenêtre refaite**, voir la section « Points 340 à 356 » |
| `numerotation.js` | série et numéro de la carte (case « B07 » sur la carte), nom des fichiers exportés (`CARTE_B07_Titre.png` pour l’image, `RAW_B07_Titre.png` pour le projet ; les anciens noms `CardB07_…` sont toujours lus), nom affiché à côté de chaque bouton d’export, vérification avant export, numéro suivant, dossier d’arrivée unique (« Enregistrer les deux ») ; bouton « Carte rectifiée » (point 813 : mention grise à gauche de la case, champ facultatif `rectifiee` en tête du RAW) ; tiret dans le nom quand la série finit par un chiffre (point 815 : `CARTE_V2-070_Titre`) |
| `serie-generation.js` | cartes de série créées en arrière-plan (habillage 6, points 106 à 112) : « Générer une carte aléatoire », « Carte complète », « Créer toutes les cartes manquantes », générateur de série (N cartes, thème facultatif, illustrations comprises) ; plan donné par `TMSerie.planifier` ; bandeau « À ne pas toucher » et alerte non bloquante (point 108) (`TMSerieGen`) |
| `series.js` | « Créer / éditer une série » et import de plusieurs cartes (habillage 4, points 42 à 47) : fichiers choisis, numéro repris du nom (B1, B2…), ordre des fichiers, coût estimé puis confirmation, lecture une à une (« Carte 2 sur 3 », barre, Arrêter / Reprendre), chaque carte rangée tout de suite dans Mes cartes (fiche `attente` construite au clic), bandeau « Série : … / Hors série » + « Valider la carte » + « Générer une carte aléatoire » + « Supprimer la carte » (habillage 6 : plus de « Quitter la série », cartes liées à la fiche par `serieId`, cartes lues ouvertes toutes seules en arrière-plan sous un voile d'attente, trous de numéros signalés, « Renuméroter la série », « Renommer la série », icônes d'extension appliquées à toute la série), bande de vignettes repliable en haut avec pastilles ; conversion automatique des icônes inconnues devenues natives (`convertirInconnues`, l'ancien fichier n'est jamais modifié) (`TMSeries`) |
| `clarte-texte.js` | section « ✍️ Clarté du texte » des deux avis (point 699) : champ `clarity` = `{ verdict, remarques, redactions, questions }` : 2 ou 3 rédactions à poser, questions avec phrases-réponses à ajouter ; rien à lire si le texte est clair (`TMClarte`) |
| `conversion-28.js` | bilan du passage des textes de 27 à 28 px (habillage 17, points 206 et 207) : revue unique des cartes de « Mes cartes » encore en 27 (ouvertes en arrière-plan sous un voile, converties, enregistrées), puis UN message « N cartes passées en 28 px » avec les cartes à vérifier (`TMConv28`) |
| `finitions-image.js` | finitions automatiques d'une illustration : sujet trouvé par Claude (`_sujet`) puis mis au centre de la fenêtre visible, luminosité montée jusqu'à la limite des blancs cramés (+40 au plus) ; « Réglage auto » (point 307) : `TMFinitions.reglageAuto(calque)`, mesure locale de la partie visible, règle `_lum.l` et `_lum.c`, jamais `_lum.v` (`TMFinitions`, `E.cadrerSujet`) |
| `optimiser-carte.js` | « Ajouter une carte et l'optimiser » (une ou plusieurs images) et « Optimiser cette carte » : associations titre + ambiance + illustration écrites par ChatGPT à partir de l'image de la carte d'origine, classées par Claude, préparées d'avance (0, 1, 2 ou 4), flèches ◀ ▶, écran avant / après, avis Claude et ChatGPT lancés tout seuls ; session de chaque carte dans IndexedDB `tm_optim`, jamais dans le RAW (`TMOptim`) |
| `image-origine.js` | image d'origine de la carte mise de côté à son premier remplacement, « Remettre l'image d'origine » (`TMOrigine`, IndexedDB `tm_origines`, champ RAW facultatif `imageOrigine`) |
| `zone-rapide.js` | zone toujours collée à droite de la carte (point 264 : replacée dès que la carte, une colonne ou le zoom bouge) : titres, illustrations, « Modifier l'illustration » (point 260 : même moteur que l'Atelier, `TMAtelier.retoucherCarte`, 4 dernières images essayées), luminosité, textes d'ambiance, résumé des avis (`TMZone`). Point 297 : consigne écrite ou dictée sous chaque liste, « Régénérer avec cette consigne », « Revoir les précédentes ». Point 277 : réglages rapides du texte sélectionné (bloc `data-z="texte"`, `texteChoisi`, `reglerTexte`). |
| `interface/boutons-maintenus.js` | − / + maintenus : la valeur défile, un seul « Annuler » (point 741) |
| `dictee.js` | moteur unique de dictée (point 300, `TMMicro`) : micro rouge qui pulse, « J'écoute… », champ entouré, « Micro non autorisé » ; tous les boutons 🎤 du site passent par lui |
| `coulisses.js` | point 296 : chargé en premier ; n'agit que dans la page cachée `#tm-coulisses` (même site, dans une iframe) : rien n'y est écrit (mémoire du navigateur, « Mes cartes », réseau), elle dessine une carte et rend ses fichiers (`TMCoulisses.rendre`). Point 308 : toutes les images cachées et les polices sont préchargées (sinon rien ne démarre), chaque carte attend les siennes, est dessinée deux fois et comparée ; elle rend aussi sa vignette (point 696) |
| `chrono.js` | point 587 : `TMChrono.creer(élément)` : temps écoulé et temps restant, d'après la moyenne des 3 dernières cartes (`carte`, `finie`, `pause`, `fin`) |
| `export-serie.js` | point 296 : « Enregistrer toutes les cartes de la série » en coulisses : deux dossiers demandés au début, « Carte X sur N », Annuler, reprise d'une carte dans une page neuve après un écart, bilan « N cartes enregistrées et vérifiées » ou liste « À regarder », zips en secours (`TMExportSerie`) |
| `vignettes-auto.js` | point 696 : après une mise à jour du site, redessine en coulisses les vignettes de la série affichée, quand personne ne touche à rien (`TMVignettes`) |
| `comparaison-carte.js` | point 310 : `TMComparaison.differences(avant, après)` dit en clair ce qui diffère entre deux cartes, `manques(calques)` repère un encadré de prérequis perdu, `lireRaw(fichier)` relit un RAW. Ne modifie rien |
| `dossier-backup.js` | point 317 : à chaque passage en « Carte validée » (événement `tm-carte-validee`), copie datée de l'image et du RAW dans le dossier choisi (Paramètres › Enregistrement), jamais par-dessus un fichier. Copies en attente gardées dans `tm_backup_attente`, bandeau si le dossier ou l'autorisation manque (`TMBackup`) |
| `sauvegarde-page.js` | point 499 : bloc « Sauvegarde de la page » de l'onglet « Fichier » : bouton, heure du dernier enregistrement, avertissement à la fermeture |
| `polices-titre.js` | point 502 : polices du titre (`TMPolices`) : SpaceX et celles ajoutées par Julien (IndexedDB `tm_polices_titre`), accents dessinés quand la police n'en a pas, place dans le RAW |
| `journal-apprentissage.js` | point 500 : journal d'apprentissage automatique (`TMApprentissage`) : trois états par carte, différences en français, gestes, temps, fichier ZIP |
| `journal-histoire.js` | point 723 : l'histoire de chaque carte (`TMHistoire`) : propositions et images du site, pouces, consignes, conseils, réglages, sort de chaque proposition |
| `regles-apprises.js` | point 501 : règles apprises en local (`TMRegles`) : recherche d'une cause mesurable, proposition, application, suivi et recalage |
| `touches-cartes.js` | point 501 : touches Alt + P, H, V, N, S |
| `fiche-officielle.js` | point 649 : fiche simplifiée d'une carte officielle absente des deux sites (`TMFiche`) ; `FICHES` = effets écrits à la main |
| `cartes-proches.js` | cartes officielles proches et cartes citées par les avis : noms approchés, liste, liens (`TMProches`) |
| `logos-extension.js` | menu Fichier : logos d'extension des nouvelles cartes, posés aussi à l'import et à l'optimisation (`TMLogos` ; champ `icones` de la série, `tm_logos_hors_serie` hors série) |
| `memoire-navigateur.js` | jauge de mémoire dans Paramètres, alerte visible seulement si un enregistrement échoue ou si la limite approche (`TMMemoire`) |
| `colonnes-repliables.js` | boutons ◀ ▶ qui replient la colonne de gauche et la colonne des calques (`TMColonnes`) |
| `mes-cartes.js` | 🗂️ « Mes cartes » (audit D4) : historique automatique dans le navigateur (IndexedDB `tm_mes_cartes` : cartes, images, séries), illustration gardée après F5, pastilles vert / rouge, suppression, séries (icône d’extension, style d’illustration), « Dupliquer pour la carte suivante », export de toute une série (ZIP + planches A4), analyse de série. N’utilise jamais `Date.now` ni `Math.random` (essais reproductibles) |
| `mots-colles.js` | mots collés (point 798) : un mot inconnu du dictionnaire qui se coupe en deux mots connus (« quelleproduction ») est souligné en rouge SUR la carte, à l'écran seulement (calque `#mots-colles` posé sur le canevas, jamais dans l'image exportée) ; un clic propose la correction ou « Ignorer » (`TMIgnore`). Gratuit, sans IA : `donnees/mots-fr.js` (332 000 formes françaises en filtre de Bloom, fabriqué par `node tests/outils/mots-fr.js`, chargé seulement au premier texte à vérifier). N'expose que `TMMots` |

Les fichiers `editeur/`, `interface/` et `ergo/` partagent leurs noms (fonctions et variables globales). Le test
`05-code` refuse qu'un même nom soit déclaré dans deux fichiers. `import.js`, `equilibrage.js`, `generateur.js`,
`pouces.js`, `aide-ecriture.js`, `croquis.js`, `chrono.js`, `atelier-images.js`, `avis-chatgpt.js`, `avis-dernier.js`, `avis-synthese.js`, `icone-proposee.js`, `serie-conseils.js`, `analyse-serie.js`, `serie-generation.js`, `reconnaissance-image.js`, `numerotation.js`, `icones-inconnues.js`, `series.js`, `clarte-texte.js`, `conversion-28.js`, `finitions-image.js`, `comparaison-carte.js`, `dossier-backup.js`, `optimiser-carte.js`, `memoire-navigateur.js`, `colonnes-repliables.js`, `dictee.js`, `coulisses.js`, `export-serie.js`, `vignettes-auto.js`, `onglets.js` et `mes-cartes.js` sont fermés : ils n'exposent que `TMPouces`, `TMMicro`, `TMCoulisses`, `TMExportSerie`, `TMImport`, `TMBalance`, `TMGenerator`, `TMAssist`, `TMAtelier`, `TMAvisGPT`, `TMSynthese`, `TMIcone`, `TMSerie`, `TMSerieConseils`, `TMSerieGen`, `TMReco`, `TMNum`, `TMCartes`, `TMIconesInconnues`, `TMSeries`, `TMClarte`, `TMAvisDernier`, `TMConv28`, `TMFinitions`, `TMOptim`, `TMMemoire`, `TMColonnes`.

## Ajouter un élément (icône, tuile, badge…)

1. Déposer l'image dans le dossier de sa rubrique : `tags/`, `resources/`, `tiles/`, `misc/`…
2. Ajouter **une ligne** dans `js/catalogue.js`, dans la bonne rubrique. Les champs sont expliqués en tête du fichier :
   nom du bouton, description pour l'import, mot de la description automatique, ligne du barème,
   sous-dossier… Tout le site lit cette fiche : barre de gauche, recherche, import, description automatique, équilibrage.
3. Si l'élément demande une tournure de phrase particulière, elle s'écrit dans `ergo/description-auto.js`.
4. `node tests/outils/version.js` puis `node tests/lancer.js` (voir `tests/LISEZMOI.md`).

Un élément est repéré par sa **clé** (`dossier/image`, par exemple `tiles/ocean`). Les projets enregistrés contiennent
cette clé : l'ordre des fiches peut changer librement, mais une clé ne se renomme pas (ou alors l'ancienne se déclare
dans `ANCIENNES_CLES`). Les projets d'avant décembre 2026, qui notaient un numéro, sont convertis à l'ouverture grâce
à la liste figée `ANCIENS_NUMEROS`.

## Fichiers RAW ouvrables à vie (règle permanente, 14 décembre 2026)

Un fichier RAW (« 📦 Export RAW ») enregistré par N'IMPORTE QUELLE version du site doit toujours se rouvrir.

1. **Version du format** : chaque RAW (et la sauvegarde automatique) commence par `{ _jz:1, v:FORMAT_RAW, serie, num }`
   (`editeur/blocs-et-projets.js`). `v` absent = fichier d'avant le 14 décembre 2026 (version 1). On augmente
   `FORMAT_RAW` quand le contenu change, et la lecture sait toujours lire toutes les versions précédentes.
2. **Ne jamais renommer ni supprimer une clé d'élément.** Un élément retiré se cache du menu (`hidden`) mais garde sa
   fiche ; une clé renommée se déclare dans `ANCIENNES_CLES`. `ANCIENS_NUMEROS` ne change jamais.
3. **Champs nouveaux toujours facultatifs** : un RAW qui ne les a pas s'ouvre avec la valeur par défaut.
4. **Asset remplacé** = même nom de fichier et mêmes proportions (sinon les anciens RAW seraient déformés : nouveau nom).
5. **Élément inconnu** (retiré, ou venu d'une version plus récente) : ignoré avec un message en français
   (« 1 élément n’existe plus et a été ignoré »), jamais de blocage.
6. **Un RAW témoin par lot** dans `tests/fichiers/projet-*.png`, jamais régénéré ; `tests/scenarios/50-sauvegardes.js`
   les rouvre tous à chaque lancement des tests.


## Histoire des lots

Ce fichier est le mode d'emploi : il se lit en entier avant de coder. L'histoire de chaque lot (champs facultatifs ajoutés aux RAW, fonctions,
clés du navigateur, choix de Julien point par point) est rangée à part dans `js/HISTOIRE-DES-LOTS.md`, dans l'ordre des lots. Elle ne se lit
pas en entier : y chercher le numéro du point ou le nom de la fonction qu'on s'apprête à toucher. Chaque nouveau lot y ajoute sa section à la fin.

Règles qui en sortent et qui valent pour tout lot :

- un champ nouveau dans un calque est toujours facultatif, et son absence garde le comportement d'avant (règle 3 ci-dessus) ;
- toute demande à une IA passe par `TMCharte.pour([...])` (`outils.js`) : aucune règle de goût écrite ailleurs ; une nouvelle règle de Julien
  va dans `TMCharte.ORIGINE`, et dans `TMCharte.MAJ` pour que la charte déjà modifiée par l'auteur la reçoive ;
- aucun bouton existant ne devient payant ; une fonction IA payante part d'un clic explicite, prix affiché (`tm-paye`) ;
- le site est en français seulement ;
- toute alerte du site a un bouton « Ignorer » (`alertes-ignorees.js`, `TMIgnore`) et se tait dans le doute.

## Après chaque modification d'un fichier `css/` ou `js/`

`node tests/outils/version.js` met à jour le tampon `?v=…` dans `tm_cardmaker.html`. Il évite qu'un navigateur
mélange d'anciens fichiers gardés en mémoire avec les nouveaux. Le test `05-code` échoue si on l'oublie.

### Mise en ligne bloquée sur « Queued »

Après une fusion, GitHub met le site en ligne tout seul (onglet Actions, « pages build and deployment »), en 1 à 2 minutes. Si une mise en ligne reste sur « Queued » et que GitHub refuse de l'annuler, une nouvelle fusion sur `master` en lance une autre, qui contient aussi les changements en attente.
