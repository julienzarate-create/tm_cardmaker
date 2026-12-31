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
| `interface/reglages.js` | fenêtre ⚙ Paramètres (ordre des sections, case « Mode expert ») ; le tutoriel a été retiré (point 225) |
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
| `numerotation.js` | série et numéro de la carte (case « B07 » sur la carte), nom des fichiers exportés (`CARTE_B07_Titre.png` pour l’image, `RAW_B07_Titre.png` pour le projet ; les anciens noms `CardB07_…` sont toujours lus), nom affiché à côté de chaque bouton d’export, vérification avant export, numéro suivant, dossier d’arrivée unique (« Enregistrer les deux ») |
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

« 🖼️ Export image » (point 178) range aussi les calques de la carte (sans les images importées) dans un bloc de texte
caché du PNG, nommé `tm_cardmaker` : mêmes règles que le RAW (tête versionnée, clés d’éléments). Bloc facultatif.

Versions du format : 1 = avant le 14 décembre 2026 ; 2 = série et numéro ; **3 (15 décembre 2026)** = cadenas du
modèle (`_tplVerrou` sur la base), Vénus redimensionnée et icônes de la boîte de production à leur taille par rapport à
une ressource. Une carte de version 1 ou 2 rouvre ses anciennes tailles (`_venusLarge` sur Vénus, `_prodAncien` sur la
boîte de production), et les garde quand elle est réenregistrée.

Champs ajoutés sans changer de version (facultatifs, règle 3) : `_ajouts` sur la base (point 185, ajouts manuels de
l’équilibrage : `[{ l: libellé, v: M€ }]`), `_evitBord` sur un texte (point 193, évitement des bords de carte, 0 par
défaut, de -60 à +60 depuis le point 170 de l’habillage 12). Point 194 : Vénus reprend les proportions de son image (775 × 432) à 79 % de l’ancienne taille ; seules les
cartes de version 1 ou 2 gardent 220 × 123 (`_venusLarge`).
Habillage 15 (21 décembre 2026, point 195) : `_sm.aff` sur une icône (`"chiffre"` = « 3 » + une icône, `"icones"` =
icônes répétées) ; absent = Automatique (règle officielle), donc un RAW plus ancien s’ouvre comme avant.
Habillage 16 (21 décembre 2026) : point 197, un texte créé à neuf reçoit `_evit: -12` et `_evitBord: -4` (un texte
chargé d’un RAW garde ce qu’il a : absent = anciennes valeurs 8 et 0) ; point 198, champ facultatif `avis` en tête du RAW
(`{ claude: { res, sig, when }, gpt: { … } }`, derniers avis de la carte, texte seulement) ; point 201, `_frame`
(`{ h, ty }`, déjà connu pour la description) sur le texte d’ambiance = cadre réglé à la main, texte calé en bas ; absent =
mise en page automatique comme avant.
Habillage 17 (21 décembre 2026, points 205 à 207) : description, action, effet et texte d’ambiance passent de 27 à 28 px
par défaut. Une carte ouverte qui n’a pas le repère facultatif `_t28` sur la base voit ses textes de ces rôles à 27
EXACTEMENT passer à 28 (`ergo/texte-28.js`, appelé par `loadFrom`), puis la base reçoit `_t28: 1` (aucune autre clé
touchée, `FORMAT_RAW` inchangé ; absent = carte d’avant, convertie à l’ouverture). Point 212 : champ facultatif
`icone` dans chaque avis de la tête (`avis.claude.icone` / `avis.gpt.icone` = recette « Proposer une solution » de
l’Iconographie ; absent = pas de proposition gardée).
Flux de création de séries (22 décembre 2026) : `_place` sur la base = « Optimiser la place » a rangé cette carte
(« Harmoniser » défait alors ce rangement) ; repères de ce rangement, pour pouvoir le défaire : `_alignPlace` et `_evitPlace`
sur la description, `_vertPlace` sur une icône ; `_sujet = [x0, y0, x1, y1]` (0 à 1) sur l'illustration = place du sujet
principal, `_sujetPos` = position posée par le centrage automatique (l'image déplacée à la main n'est plus recentrée).
Absents = carte comme avant, `FORMAT_RAW` inchangé.
Points 226 à 259 (22 décembre 2026), champs facultatifs, `FORMAT_RAW` inchangé : `imageOrigine` en tête du RAW (`{ url, nom,
lum, idee, prompt, sujet }`, image mise de côté) ; `_origine` sur l'illustration = c'est l'image d'origine ; `_sujet` peut avoir
6 valeurs (`fx, fy` = point que l'œil regarde) ; `_placeAmb` sur la base = lignes d'ambiance prévues ; `_affPlace` = rangement
« un chiffre + une icône » choisi par « Optimiser la place ». Témoin : `projet-image-origine-sujet-deux-actions.png`.
Points 260 à 274 (23 décembre 2026), champ facultatif : `_sautsMain` sur un texte = retours à la ligne tapés à la main, que « Optimiser
la place » et le texte d'ambiance gardent. Témoin : `projet-retours-tapes-cadre-libre.png`. Rien de neuf dans le RAW pour les
commentaires des propositions (IndexedDB `tm_optim`, effacés à la coche verte) ni pour les images essayées (mémoire de la page).
Passer d'une proposition à l'autre ne change que le titre, l'ambiance et l'illustration (`E.changerAmbiance`, `photoPlace`).
Points 275 à 279 (23 décembre 2026), `FORMAT_RAW` inchangé : `_sm.negIn` sur une pièce M€ = « − » écrit DANS la pièce (−1, −2…),
toujours avec `_sm.neg` : un code qui lit le signe lit seulement `_sm.neg`, donc les textes, l’équilibrage et les avis sont les mêmes que
le moins soit dedans ou devant (absent = « − » devant, comme avant). Titres à 50 seulement dans les modèles (`editeur/donnees.js`) :
la taille enregistrée d’une carte (46, 48) n’est jamais changée. Témoin : `projet-moins-dans-la-piece-titre-50.png`.

Points 280 à 295 (23 décembre 2026), `FORMAT_RAW` inchangé, aucun champ neuf : l'ordre des icônes d'une rangée fait foi pour le
texte (« X » puis Forêt = « une tuile adjacente à une Forêt ») ; un « = » peut être membre d'une rangée flèche ou deux-points
(`_rowA`, comme une icône). `TMErgo.moinsPiece` dessine le « − » court de la pièce M€ ; la lecture d'images
(`reconnaissance-image.js`) compare ce dessin ET l'ancien tiret, pour relire les images déjà exportées. `TMErgo.setAlign` ne bouge
jamais le cadre, `TMErgo.centrerCadre` ne fait que le glisser. La ligne au-dessus de l'ambiance suit le nombre de lignes, sauf si
elle a été déplacée à la main (écart de plus de 12 px) : « Adapter la ligne d'ambiance » la ramène.

**Version 4 (18 décembre 2026, points 281 à 299)** : champs facultatifs nouveaux (un RAW de version 1 à 3 s'ouvre
comme avant) : `_imgH = { tpl, b, t }` sur la base (point 284, hauteur de l'image réglée à la main, valable seulement
pour le modèle `tpl` ; `b` = décalage du bas de l'image, `t` = du haut, cartes bleues) ; `_fmt = { t, r }` sur un texte
(point 290, mise en forme partielle : `r` = `[début, fin, "b" | "i" | "bi" | ""]` dans `data`, `t` = texte au moment
du réglage ; si `data` a changé, les plages suivent) ; `_sm.max` (point 298, limite « (N MAX) ») ; `_reqLibre` sur un
encadré de prérequis glissé depuis la barre de gauche (point 282, calque libre) ; `_frame.ty` sur un texte (point 286).

**Version 5 (18 décembre 2026, points 300 à 313)** : champs facultatifs nouveaux (un RAW de version 1 à 4 s'ouvre
comme avant) : `_lum = { l, c }` sur une image (point 312, Luminosité et Contraste de -100 à +100, appliqués au dessin
seulement, l'image d'origine reste intacte ; absent = 0 / 0 ; `s` = Saturation depuis le point 695) ; `_atlId` sur l'illustration (identifiant de l'image de
l'Atelier, pour que ses réglages suivent). Sans changement de fichier : le titre est mis à l'échelle et centré au dessin
(points 301 et 303, la taille enregistrée reste la taille d'origine) ; `vis` dans une fiche du catalogue (point 311,
partie utile d'une image décentrée, ex. le chasseur) ; le numéro de carte avance tout seul (point 308, déjà dans `num`).

**Version 6 (20 décembre 2026, habillage 10, points 158 à 166)** : champ facultatif nouveau `_lum.v` sur une image
(point 160, Vignettage de 0 à 100 réglé dans Peaufiner, dessiné par-dessus l'image et qui la suit ; absent = 0). Un RAW de
version 1 à 5 s'ouvre comme avant. L'asset perso « Gradient » (`custom_assets/picture_gradient`) est caché de la barre
de gauche (`hidden`), sa fiche reste : une ancienne carte qui l'utilise s'ouvre normalement. Sans changement de fichier :
point 158, le titre est dessiné à la taille de son calque (la réduction automatique des points 301 et 303 n'agit plus que
si la case « Taille automatique du titre » de ⚙️ Paramètres est cochée, éteinte par défaut).

**Habillage 5 (19 décembre 2026, points 55 à 80), sans changement de version** : champ facultatif `_prixCible`
(nombre) sur la base : prix cible d'une carte préparée par « Analyser la série » (point 79) ; présent = le coût n'est
plus recalculé tout seul et « PRIX CIBLE n M€ » est dessiné en rouge sur l'écran (jamais dans l'image exportée).
Le titre d'une carte projet suit maintenant le Y de son calque (points 64 et 64 bis : Y 218 = centre du bandeau) et ne
bouge plus selon sa longueur : un ancien titre long, qui descendait tout seul sous la case du coût, s'ouvre centré dans le
bandeau en police plus petite (descendre son Y pour l'agrandir). `_tplVerrou` reste lu et écrit : il est posé par « Régler la hauteur de l'image » (point 73, plus de bouton
« Modèle libre / verrouillé »). Témoin : `tests/fichiers/projet-habillage-5-prix-cible-titre-y.png`.

**Habillage 14 (20 décembre 2026, points 191 à 193), sans changement de version** : champs facultatifs `_sm.rn` (tuile
Radioactif : 2 = chiffre « 2 » et malus −2 M€, absent = 1) et `_sm.mi` (mini icône en haut à gauche d’une tuile spéciale :
`ville`, `foret` ou `ocean`, absent = aucune), dessinés avec des images sœurs hors catalogue (`tiles/sp_radioactive_2.png`,
`tiles/sp_mini_*.png`). Bonus d’adjacence : `-ressource` dans le champ `adj` = malus (le joueur perd la ressource), sur fond
rouge. Les assets perso « Wilderness » et « Dôme » sont cachés (`hidden`), remplacés par les tuiles spéciales `sp_wilderness`
et `sp_dome` ; leurs fiches restent : une ancienne carte qui les utilise s’ouvre normalement. Témoin :
`tests/fichiers/projet-habillage-14-tuiles-speciales.png`.

Le RAW est allégé (point 155b) : une image importée n'y garde que la partie visible dans la carte + 10 % de marge.

## Après chaque modification d'un fichier `css/` ou `js/`

`node tests/outils/version.js` met à jour le tampon `?v=…` dans `tm_cardmaker.html`. Il évite qu'un navigateur
mélange d'anciens fichiers gardés en mémoire avec les nouveaux. Le test `05-code` échoue si on l'oublie.
Habillage 18 (21 décembre 2026, points 215 à 225), champs facultatifs, `FORMAT_RAW` inchangé : `_ajustCadre` sur le titre
(point 224 : posé sur les NOUVELLES cartes, la police se réduit au dessin seulement si le titre dépasse du bandeau ; absent
= ancien réglage « Taille automatique du titre »), `_autoOff` sur un calque (bouton « Désactiver les automatismes » du
calque Titre : ni ajustement au cadre ni aimant ; absent = automatismes), `_sm.vert` sur une icône répétée (point 217 :
icônes l’une au-dessus de l’autre ; absent = côte à côte) et `_sm.vk` (coefficient de hauteur appliqué au calque empilé).
Point 216 : seuls les calques Titre et Texte d’ambiance d’une NOUVELLE carte arrivent déverrouillés (`locked` des RAW
inchangé). Point 219 : `_imgH.b` peut descendre jusqu’à mettre le bas du bandeau FAN MADE à Y 1090 (un ancien RAW garde
sa valeur). Point 222 : le texte FAN MADE est replacé à la position du modèle (+ décalage) après un réglage de hauteur,
« Harmoniser » et un import (`TMErgo.recalerFanMade`).
Points 301 à 306 (24 décembre 2026), champs facultatifs, `FORMAT_RAW` inchangé : `_tailleForcee` sur le titre (« + » de la zone à
droite de la carte alors que le titre dépasse : taille dessinée telle quelle, 70 au plus ; absent = ajustement automatique) ; `_pm` sur
une boîte de production = marges (absent = boîte d'avant, marges d'origine ; `{}` = marges automatiques resserrées ; `{ h, b, c }` =
vide en px en haut, en bas et sur les côtés, fond rouge compris) ; la taille réglée utilise `_uf`, déjà connu. Témoin :
`projet-titre-force-marges-production.png`. Une boîte d'avant garde ses marges à l'ouverture ; « Par défaut » lui donne les nouvelles.
Évitement du texte (303) : `corde()` et `obstacleDe()` dans `ergo/texte-mise-en-page.js` : chaque ligne suit la forme réelle du rond
des PV, des badges et des tuiles, et ne se resserre que si elle les croise. Une carte rouverte n'est pas remise en page.
Points 307 à 309 (24 décembre 2026), `FORMAT_RAW` inchangé, aucun champ neuf : `_sm.aff` (voir habillage 15) vaut aussi pour une
icône du prérequis (« max 3 » + une icône, bouton « En chiffre » de sa petite barre) ; « Réglage auto » écrit dans `_lum`.

Points 310 à 317 (24 décembre 2026), `FORMAT_RAW` inchangé, aucun champ neuf. **Rouvrir une carte ne corrige rien** : `loadFrom` pose
`_chargementFidele` (sauf pour un modèle), et `addBlock` / `vpBeforeAdd` remettent alors chaque calque tel quel. Avant, chaque encadré
de prérequis relu effaçait le précédent : une carte à deux zones de prérequis en perdait une à chaque ouverture. Un encadré `_reqLibre`
(posé à la main) n'est jamais touché par « Prérequis » ni « Sans prérequis ». Avant un export, `TMCartes.mettreAJour()` n'écrit la carte
affichée que si un changement attend encore. Nouvelles clés du navigateur : `tm_backup_dossier`, `tm_backup_attente`.

Points 318 et 320 à 324 (24 décembre 2026), `FORMAT_RAW` inchangé, aucun champ neuf dans le RAW. `TMComparaison.manques` ne signale
qu'un reste VISIBLE à la place de l'encadré du haut (avant, un encadré posé à la main suffisait à le croire perdu). Bilan d'export :
chaque carte « À regarder » est un bouton (`TMSeries.ouvrirDepuisBilan`). « Ajouter une carte et l'optimiser » accepte plusieurs images :
champ facultatif `aOptimiser` de la fiche de « Mes cartes » (retiré à la première ouverture), carte lue et rangée dans la copie cachée du
site (`TMOptim.lireIci`), une proposition gardée dans `tm_optim` avec `aInstaller`, posée à l'ouverture (`installer`). Une carte `aOptimiser` n'est jamais ouverte toute seule (`ouvrirEnAttente(code, true)`), sauf pour
« Analyser la série ». La lumière posée par l'optimisation est `TMFinitions.reglageAuto` (la même que le bouton). `E.centrerCadre` ne
bouge plus la ligne d'ambiance déjà au milieu. Prérequis : nom de badge toujours au singulier.

Points 325 à 327 (24 décembre 2026), `FORMAT_RAW` inchangé. **Copie cachée du site** (`TMExportSerie.ouvrirCoulisses`) : toujours ouverte
avec `?v=<tampon>` et refusée si sa version n'est pas celle de la page. Chrome garde à part la page d'un cadre : sans cela, F5 après une
mise à jour laissait la copie sur l'ancien code (l'alerte de B83 revenait). **Coche verte** : `TMCartes.signer(fiche)` note `valideSig`
(`TMComparaison.signature`, ce qui se voit) sur la fiche de « Mes cartes », champ facultatif ; une carte validée et inchangée n'est plus
signalée pour ce qu'elle contient (`manques`), mais un fichier différent de la carte l'est toujours. Carte signalée par le bilan :
`TMCartes.devalider(id)`. **Avance** : `CRANS` = 4 propositions après celle affichée (`plan()` dans `optimiser-carte.js`), deux par carte ;
échec relancé une fois en silence, puis proposition suivante (`apresEchec`). **Carte officielle la plus proche** : `TMProches.plusProche()`,
jointe avec ses données aux deux demandes d'avis ; champ facultatif `synthese.proche` = `{ carte, effet, differences, prix }` (`carte` = nom
anglais, écrit par le site), affiché par `TMProches.encadre` dans « Pourquoi ? » et dans l'avis complet.

Points 336, 338 et 339 (24 décembre 2026), `FORMAT_RAW` inchangé. **336** : le bilan de l'export (`bilan` dans `export-serie.js`, clé du
navigateur `tm_bilan_serie`) reste jusqu'à « Fermer » : une ligne par carte, « Réduire », « Enregistrer la liste » (.txt), repris réduit après
F5 ; `TMExportSerie.alerte(id)` = le « ! » de la vignette, retiré à la validation. Cause réparée : `nettoyerImages` effaçait une image que la
session utilisait encore (« une image est introuvable ») ; `clesSession` la protège, et `garderImages` réécrit une image absente de la base.
**338** (remplace la règle `CRANS` du 326) : `parCarte()` propositions (4 d'office) pour la carte affichée, puis autant pour la carte à optimiser
suivante, jamais plus loin. Réglage sous une nouvelle clé `tm_optim_avance_338`. **339** (remplace la carte unique du 325) : `TMProches.trois()`
choisit les cartes, `completer()` range la réponse ; champ facultatif `synthese.proches` = `[{ carte, role, prix, effet, differences, bilan }]`.
La 3e carte dépend du prix proposé par chaque avis. Un avis gardé avec l'ancien champ `proche` s'affiche toujours.

Points 331 à 334 (24 décembre 2026), `FORMAT_RAW` inchangé. 331 : `ecrireRegle()` (`ergo/asterisque-modes.js`) = tout changement de règle
d'une astérisque ; un texte automatique est réécrit, un autre texte (repris d'une image, tapé, ou aimant coupé) ne change que la phrase de
l'icône (`changerPhrase`, puis `E.majTexte(id, neuf)`). `rattacher()` relie une astérisque posée aimant coupé à l'icône qu'elle touche.
332 : `E.changeN(id, d, true)` = ◀ ▶ de la barre : jamais de disparition (Suppr pour enlever) ; M€ d'une boîte de production : 1, −1, −2…
avec le signe devant la pièce (`_sm.psg`). Sans le 3e argument, `changeN` garde son ancien comportement.
333 : la coche d'une vignette passe devant le bandeau « prête », absent de la carte ouverte ; `TMOptim.valideVue(ok)` remontre « Valider la
carte » sous une carte dévalidée. 334 : bouton de Fichier vert pâle, vert foncé une fois la carte validée.

Points 328 à 330 et 335 (textes automatiques, `ergo/description-auto.js`) : `relier()` joint par « et » les effets d'une même rangée (point entre
deux rangées) ; « l'oxygène » au lieu de « le niveau d'oxygène » dans les effets ; prérequis « Nécessite au moins 4% d'oxygène », maximum en
phrase complète (« Le nombre de tuiles Océan en jeu doit être de 3 ou moins »). Une carte déjà écrite ne change que si ses textes sont réécrits.

Points 340 à 356 (24 décembre 2026), `FORMAT_RAW` inchangé. Nouveau champ **facultatif** du fond de carte : `_consigne` (texte : l'effet attendu
d'une carte préparée par l'analyse, affiché avec `_prixCible` ; absent = rien d'affiché). **340** : `borner()` dans `zone-rapide.js`.
**341** : « Valider la carte » ouvre la carte suivante non validée (`ouvrirProchaine` dans `series.js`), sans sortir du filtre ; réglage
`tm_coche_suivante` : `0` = coupé, absent = actif. **342** : `REGLE_ARTICLE` et `sansArticle(titre, reference)` dans `outils.js` ; seuls les titres
PROPOSÉS y passent, jamais un titre déjà posé. **343** : `quoiFaire()` dans `export-serie.js`. **345** : filtre de la bande, `TMSeries.filtrer({ code, ids,
pastilles, retirer, tout })` ; il ne fait que cacher des vignettes. **344 à 356, « Analyser la série »** : lecture d'une carte et affichage dans
`analyse-serie.js`, calculs dans `serie-conseils.js`, style dans `css/analyse-serie.css`. Règles de Julien : ses cartes sont supposées équilibrées
(jamais « change le coût »), un écart au barème de plus de `ECART_LU` = 10 M€ est une erreur de lecture du site (carte laissée de côté, jamais
nommée), un seul plan (le minimum de cartes), tout en bas. Une statistique a un rôle : `conseil` (solutions et plan), `info` (affichée sans
conseil), `discret` (tuiles posées : ignorée d'office). Réglages du navigateur : `tm_serie_tolerance`, `tm_serie_ignore`. Référence officielle : les
crans ne comptent plus les prérequis ni les actions (39 crans pour 215 cartes Base + Prélude ; l'ancien calcul en trouvait presque deux fois trop).

Points 357 à 384 et prérequis détaillés (25 décembre 2026), `FORMAT_RAW` inchangé. Remplace, pour l'analyse de série, ce que les points 340 à 356
disaient du plan d'action, et pour les textes, la règle « même rangée = et » du point 328.
**357** : `relier()` (`ergo/description-auto.js`) joint par « et » deux productions, ou deux effets de même verbe (verbe non répété) ; un point
partout ailleurs. **358, 369** : mode normal = verdict et action, sans chiffre ; mode expert = tout (les statistiques `avance` n'existent que là).
**362** : tolérance de 1 à 20 %. **365, 366** : toute statistique s'ignore (`tm_serie_ignore`) ; une statistique ignorée ignore ses « dont » (`mere`).
**371** : « Impossible / je ne veux pas » = clé du navigateur `tm_serie_ecartees`, `{ CODE: { idSolution: 1 } }`, par série. **372 à 376, 383** : plus
de plan global (`plan()` n'existe plus) ; `TMSerieConseils.creations(P, R, options, buts)` rend les cartes qui tiennent tous les buts (une
seule case cochée : une carte par but ; plusieurs : voir le point 449), les buts étant ceux des solutions cochées ; « Si tu fais ça » compare les `mesures` avant et après. **368** : fermer la fenêtre garde le filtre de la bande.
**380 à 382** : bloc « Points de victoire ». Les PV variables sont estimés, pareil pour la série et pour l'officiel (`PV_ESTIME` : 4 fois pour une
ressource, 2,5 pour un badge ou une tuile, 2 sinon). **384** : quantités retirées aux autres (`retire.quantites` de la référence).
**Prérequis détaillés** : type (température, oxygène, océans, badges) et moment (`moment(parametre, valeur)` : chaque piste est coupée en trois tiers
égaux, début, milieu, fin), pour les minimums et les maximums. Référence : `prerequis.detail` et `pvTotal`, écrits par `tests/outils/reference-serie.js`.
**378, 379** : l'alerte d'une carte créée par l'analyse passe par `TMSerie.aggrave(code, id, avant, apres)` : seulement si une statistique hors du vert
s'éloigne encore, par rapport à la carte telle qu'elle était à l'ouverture ; jamais sur une autre carte. Coche « Afficher les messages d'alerte » :
champ facultatif `sansAlerte` de la fiche de « Mes cartes ». Corrigé au passage : `_consigne` est de nouveau relu à l'ouverture d'une carte.

Points 386 à 426 (25 décembre 2026), `FORMAT_RAW` inchangé, aucun champ de sauvegarde nouveau. Remplace ce que les points 340 à 384 disaient de la
tolérance, des tableaux et du bouton « Proposer des pistes » (retiré, comme « Tableaux détaillés »).
**405 à 412, règle unique** : `TMSerieConseils.tolerance(ref, v, N)` : vert = ± v % de l'officiel, jamais moins d'une carte et demie (`150 / N`) ; orange =
2,5 fois le vert ; rouge au-delà. La même pour tout, moyennes comprises (sans le minimum, faute de nombre de cartes). Réglage conseillé `TOL` = 10.
Le curseur est aussi gardé en mémoire (`S.tol`), au cas où le navigateur refuse d'enregistrer. Aide « ? Comprendre la tolérance » : `majAide()`.
**386, 387** : 4 colonnes ; « Vue simplifiée » = clé du navigateur `tm_serie_simplifie` (`1` ou `0`). Une ligne « dont » suit sa mère.
**398 à 404, 422, 423** : solution = `cartes` (conseillées) et `toutes` (concernées) ; filtres de la bande `s:<id>` (toutes) et `sc:<id>` (conseillées).
**388 à 397, 424 à 426, statistiques nouvelles** : `y:<ressource>` production nette par carte ; `i:pioche`, `h:action`, `h:effet`, `h:total`, `hb:<badge>`
pioche ; `a:moy`, `a:med` coût ; `cb:<badge>` coût moyen par badge ; `a:valeur` barème. Une moyenne a `moyenne(carte)`, une part a `compte(carte)`.
Référence : `pioches` (suit la référence choisie) et `boites` (production nette et coût par badge, toujours les 356 cartes des boîtes, sans « Ère des
corporations »), écrits par `tests/outils/reference-serie.js` ; `VOIR=1` y montre les pioches douteuses, `PROD=1` les productions lues.
**390 à 394, note sur 10** : `note()`, poids 3, 2, 1 ou 0 (`poidsDe`), 1 point dans le vert, dégressif dans l'orange, 0 dans le rouge ; trop de
paramètres globaux compte double. `problemes()` et `risques()` donnent les trois premiers de chaque.
**411** : la moyenne du coût a une action (« Baisser de 3 M€ le coût de N cartes »), seule exception à « jamais change le coût ».
**415 à 421** : `amelioration(P, R, reglages, avant, vues)` = la carte qui corrige le plus sans rien aggraver (`effetDe`) ; « Autre idée » = au moins
4 critères sur 7 différents de la précédente, dont l'effet ou les badges (`differente`).

Points 427 à 449 (25 décembre 2026), `FORMAT_RAW` inchangé, aucun champ de sauvegarde nouveau.
**442, 448** : la base officielle est `tests/outils/cartes-officielles-tableur.tsv` (voir `tests/LISEZMOI.md`) ; `TM_REFERENCE_SERIE` garde les quatre
références du mode strict, `TM_REFERENCE_COMBOS` (`cles`, `valeurs`) les 32 combinaisons d'extensions (lettres V, C, T, D, P : Vénus, Colonies, Turmoil,
Prélude 2, Promo). Sans Vénus : ni les cartes dont Vénus est le seul badge, ni le badge et les crans de Vénus des autres.
**430 à 436, 444, 445, fourchette** : `TMSerieConseils.fourchette(lettres)` = toutes les combinaisons des extensions cochées ; chaque mesure a `min` et
`max`, et `ref` = le bord le plus proche de la série (la série elle-même si elle est dedans, donc `ecart` 0). Le vert déborde de la tolérance de chaque
côté (`situer`). Une seule référence : `min` = `max`. Bande claire si elle se voit, sinon un trait. Production et coût par badge (`boites`) n'ont qu'une valeur.
Clés du navigateur : `tm_serie_fourchette` (`1` ou `0`), `tm_serie_extensions` (lettres, `-` = aucune), `tm_serie_reference` (mode strict).
`TMSerie.choisirFourchette(lettres)` et `TMSerie.choisirReference(cle)` changent aussi de mode.
**427** : `m.limite` = le vert est tenu par le minimum d'une carte et demie ; `limiteTxt()` l'écrit sur la ligne. **428** : `EXEMPLES` (10 lignes).
**446** : `htmlAideFourch()`. **447** : `PALIERS` sous le curseur et `phraseTol()`, refaits à chaque mouvement (`majPhrase`).
**449** : `creations(P, R, options, buts)` rend `{ n, demandees, specs, groupes, types }`. Plusieurs cases cochées : plus petit nombre de cartes où chaque
case garde son nombre, puis jusqu'à 7 cartes de plus si cela évite d'abîmer des statistiques (une statistique vaut 3 cartes). Une carte garde un seul
effet : deux cases qui demandent deux effets différents ne se partagent donc pas une carte.

Points 450 à 474 (25 décembre 2026), `FORMAT_RAW` inchangé. Nouveau champ **facultatif** du fond de carte : `_horsCompte` (point 465, liste d'identifiants
de statistiques de l'analyse où la carte ne compte pas, par exemple `["g:ocean"]`) ; absent = la carte compte partout.
**465** : `c.hors` dans l'analyse ; `mesures()` rend 0 pour cette carte dans cette seule statistique, et `m.hors` = nombre de cartes exclues.
`TMCartes.modifierFond(id, fn)` change le fond d'une carte, ouverte ou non, sans toucher à la coche verte ni à la vignette.
**455** : la note ne compte plus double les paramètres globaux en trop (remplace les points 390 à 394). Risque nouveau `mortes` (prérequis maximum en trop,
plus grave en début et milieu de partie) ; `prerequis` (minimum en trop) devient un risque léger.
**456 à 458** : `abaisser()` (▼) et `reduire()` ; l'onglet ▲ (`#sr-retour`) ne montre que le nombre de cartes du filtre. **459** : `aMontrer()` garde un
« dont » hors du vert et ajoute sa mère grisée (`m.contexte`). **468** : note avant et après dans « Si tu fais ça ».
**461 à 463** : `tm_serie_ecartees` = `{ CODE: { idSolution: { e: écart } } }` (l'ancienne valeur `1` est toujours lue) ; la solution revient si l'écart
bouge de plus de la moitié et de plus que le vert (`trierEcartees`). `recommencer()` met à `false` les statistiques ignorées d'office.
**464** : plus d'échange de badges. **469** : `ote:m:<min ou max>-<moment>` déplace vers le moment qui manque le plus (`deplacer`), sinon retire.
**466, 467** : `params` d'une carte peut être négatif ; solution `creer:moins:<paramètre>` (but `moins:<paramètre>`, effets `moins_<paramètre>`).
**470 à 474** : `idees(P, R, reglages)` remplace `amelioration()` : `{ liste, bloque }`, dix idées au plus, rang 1 (sans dégât), 2 (proche d'une idée déjà
donnée) ou 3 (abîme une ou deux statistiques, annoncées). Une statistique verte n'attire plus ; un prérequis maximum seulement s'il manque vraiment.
**460** : `TMErgo.prerequisCites()` (textes qui citent un autre prérequis que l'encadré), `alertePrerequis()` (au-dessus des boutons d'avis),
`notePrerequis()` (jointe aux deux demandes d'avis). La signature du jeu (`jeuSig`) contenait déjà le prérequis : elle n'a pas changé.

Points 475 à 492 (25 décembre 2026), `FORMAT_RAW` inchangé. Champs **facultatifs** nouveaux : `_equil` sur le fond de carte (point 477 : utilisations,
compte et ajustements du prix « Auto », absent = valeurs d'office) ; `_brouillon: true` sur une illustration (point 491, absent = image finie).
**477** : `autoCost` ne tourne ni à l'ouverture d'une carte ni dans la copie cachée. **478 à 480** : « − tuile Océan » a sa phrase et compte −1 dans la série.
**475, 476** : `TMProches.liste` ne rend que des cartes du genre de la carte, en deux groupes (même prix, effet proche), quantités comparées.
**485** : `TMSerieConseils.choix()` et `diluer()` : plusieurs façons de régler un excès, avec leur nombre, sans plafond. **489** : une tuile Forêt monte
l'oxygène ; `tm_serie_ignore_489` = les lignes Forêt et Cité décochées autrefois ont retrouvé leur état d'origine (une seule fois).
**490** : `TMNiveaux.modele(ia, genre)` pour tout appel ; clés `tm_niveau_claude` et `tm_niveau_chatgpt` (`eco`, `max`, absent = Conseillé) ;
`tm_import_model` et `tm_avis_modele` ne sont plus lus. `TMCost.indice()` garde sa formule (`data-prix`) : `TMCost.rafraichir()` refait tous les prix affichés.
`tm_optim_avance_490` et `tm_optim_fond_490` remplacent les anciens réglages d'avance d'« Optimiser ».
**491** : toute illustration naît en qualité `low`. `TMAtelier.affiner(it, q)` la retravaille (images/edits, `medium` ou `high`) en gardant le dessin ;
l'original reste, « Revenir au brouillon » le remet. Logos et images à fond transparent : `medium` d'office. `tm_openai_quality` n'est plus lu.
**492** : les deux avis ne demandent plus que verdict, style, changement conseillé, cartes comparées, Équilibrage (avec `details`), Jouer, Cohérence
(`controles` : seulement ce qui cloche) et propositions. Consignes et schéma envoyés à chaque avis, en caractères : Claude 42 800 → 31 600,
ChatGPT 20 000 → 8 800. Le reste se demande dans la fenêtre d'avis (`avis-demande.js`) et se range dans l'avis ; `synthese.composition.demande`
distingue une Composition demandée de celle d'un ancien avis, qui s'affiche toujours avec ses quatre sections.

Points 493 à 502 (26 décembre 2026), `FORMAT_RAW` inchangé. Champ **facultatif** nouveau en tête du RAW : `polices` (point 502, liste de
`{ cle, nom, octets }`, octets en base64), présent seulement si le titre utilise une police ajoutée ou SpaceX ; un RAW doit rester lisible sans elle.
**493** : statistique « Prérequis Science » (nombre de badges Science demandés), référence écrite par `tests/outils/reference-serie.js`.
**495, 496** : `tm_chemin_dossier` = chemin recopié à la main, jamais contrôlé ; `TMNum.cheminTexte(nom)` l'écrit partout où un dossier est nommé.
**498** : la décote d'un badge s'écrit comme sur les cartes officielles (« Effet : Le coût des cartes Terre que vous jouez est réduit de 3 M€ »).
**499** : `TMCartes.sauvegarde()` = `{ attente, quand, ratee }` ; `TMBackup.copier(fiche)` ne recopie pas deux fois la même version.
**500** : IndexedDB `tm_apprentissage` (`cartes`, `images` avec la clé `carte|état`), 200 cartes au plus ; `tm_apprentissage` (navigateur) = compteur du
briefing. États : `origine` (premier enregistrement), `optimisee` (événement `tm-optimisee`, ou « Optimiser la place », « Harmoniser », autre disposition),
`validee`. Les gestes viennent de `TMJournal.action`, qui ne note ni les mots de passe ni les champs de clés ; le site n'envoie rien.
**501** : `tm_regles_apprises` = `{ regles, cas, poses }`. Une règle est proposée après 10 cartes mesurées, si au moins 5 cartes et 80 % des cartes
concernées vont dans le même sens et si les autres cartes ne bougent presque pas (`chercher`). Elle ne s'applique jamais à une carte validée. Trois
corrections sur les cinq dernières cartes : recalée sur la médiane ; trois annulations : arrêtée. `tm_sures_dabord` = « Cartes sûres d'abord ».
**502** : `TMErgo.titreVue` centre une police ajoutée sur ses capitales. Une police retirée de la liste reste dans le navigateur pour les cartes qui s'en servent.

Points 503 à 531 (26 décembre 2026), `FORMAT_RAW` inchangé. Champs **facultatifs** nouveaux : `_nomCarte` sur le fond de carte (point 527, nom d'une
carte dont le titre est une image) ; `_cadreAuto` sur une illustration (`[x, y, largeur, hauteur]` posés par le site, absent = jamais recadrée).
**503** : `SITE.SpaceX.cachee` : plus proposée, mais la clé et le fichier restent pour toujours. **505** : durées annoncées fixes.
**521 à 523** : `js/cartes-proches.js` : acier et titane se valent à moitié ; gain par badge = clé `b:gain:badge`, lu dans `r.parBadge` (non énumérable) ;
même badge et mêmes PV par badge = jamais écartée ; `o.plus` = la carte officielle contient l'effet de la carte et en fait plus.
**526** : à l'import seulement, `productionBox` numérote les boîtes de production ; `unirBoites` réunit les deux lignes d'une même boîte. Une icône posée après
une perte n'est plus comptée comme une perte, sauf si le texte le dit (« Diminuez votre production de… »). Événement `tm-importee` = ce qui a été lu.
**529, 530** : fiche du journal : `attente`, `cout`, `lieux`, `textes`, `consignes`, `avisSuivis`, `ecartsImport`, `ecartsRangement`, `captures` (12 au plus,
images `carte|captureN`). L'interface n'est pas photographiée : le navigateur demanderait une permission à chaque fois.
**531** : `fabriquer()` ne prend que les cartes nouvelles, plus `historique.json` ; `nettoyer()` n'efface les images qu'après la réponse « Oui, il y est ».
**Synthèse du journal** : icônes et texte côte à côte centrés avec un peu d'air (`AIR`) ; sujet d'une illustration : zoom de 1,1 à 1,15 au plus.

Points 535 à 543 (26 décembre 2026), `FORMAT_RAW` inchangé. Champ **facultatif** nouveau : `_artStyle` sur une illustration (nom de son style, point 538).
**535** : `js/pouces.js`. `tm_pouces` (navigateur) = `{ carte: { l: [{ k: 't'|'f'|'i', c, s, v }], d } }`. `TMPouces.consigne(quoi, carte)` est ajouté à toute
demande de titres, d'ambiances ou d'images. Un pouce retire les idées écrites mais pas encore dessinées. Événement `tm-pouce`.
**536** : `TMPouces.tirage(nb)` = trois styles de familles différentes par image, codes `S1`…, les moins récemment servis d'abord (`tm_styles_recents`) ; l'IA
choisit parmi les trois et reçoit la description du style, jamais son nom. Pas de tirage pour une variante ni avec une consigne écrite.
**537** : `TMAtelier.retoucherCarte({ texte, styles, zero })` : une image par style, quatre styles au plus ; rend aussi `toutes` et `manque`.
**538** : style inconnu (image importée) : `TMFinitions.nommer(image)`, une seule fois, à l'ouverture de « Modifier l'illustration ».
**541** : `optimiserPlace` note chaque modèle selon la forme de l'image (`E.formeImage`, `hauteurUtile`). `_cadreAuto` suit l'image quand le modèle change.
**Lumière de départ** : `TMFinitions.reglageAuto` (histogramme), seulement si aucune lumière n'est réglée à la main.
**542** : clé d'une combinaison = lettres des extensions, puis `b` (sans le jeu de base) et `e` (sans l'Ère des Corporations). `tm_serie_extensions` garde ces deux
minuscules seulement quand la case est DÉCOCHÉE : un ancien réglage garde les deux cases cochées.
**543** : `ROND_F` (1,08) : badges ronds du corps et des boîtes de production ; jamais la zone des badges ni celle du prérequis.

Points 539 à 577 (26 décembre 2026), `FORMAT_RAW` inchangé, aucun champ nouveau dans les RAW.
**539** : `e:1` dans `equilibrage/cartes_officielles.js` = carte de l'Ère des Corporations (sa boîte reste « Base »). `tm_reference_sans` = boîtes décochées
dans Paramètres, « Cartes officielles de référence » ; `cartesDeReference()` sert à la comparaison, jamais à reconnaître une carte par son nom.
**540** : un logo d'extension n'est jamais un écart d'import (`iconesDe`, et `sansLogos` pour les anciennes fiches).
**547, 567** : `unknowns` de l'import a `closest` (clé du catalogue qui ressemble). `noterNonReconnus` les garde sans rien demander ; bouton de la bande `.ii-open`.
**553, 573, 575** : `tm_vue_initiale` ('0' = masquée) ; « Voir la carte initiale » ne touche plus aux colonnes repliables.
**561** : `TMNum.caseTexte()` = numéro seul ; `codePour` = lettre et numéro (fichiers, bande).
**562, 564** : une carte compte dans la série de son identifiant, sinon de sa lettre (`parSerie`). Supprimer une série efface ses cartes.
`tm_series_sauvees` = date de modification de chaque carte lors de la sauvegarde : une carte changée depuis rend la sauvegarde périmée.
**565** : `#pouces-carte` (`TMZone.placePouces`) à droite de la carte ; `copier-zoom-comparer.js` lui réserve sa largeur.
**568** : `recette()` de `icone-proposee.js` redemande une fois si l'IA répond « il manque un élément ».
**569** : `harmoniserSelection` : avec des icônes sélectionnées, « Harmoniser » ne change que leur taille. Sans icône sélectionnée : toute la carte.
**574** : `#mini-barre` : bande visible quand la colonne de gauche est repliée. **577** : `triangle:1` au catalogue = astérisque dans le rectangle de l'image.

Points 533, 545 à 560 et 578 à 584 (26 décembre 2026), `FORMAT_RAW` inchangé. Champ **facultatif** nouveau : `_equil.adj.req` sur le fond de carte (réduction
du prérequis réglée à la main, en M€ ; absent = calculée). Témoin : `projet-prerequis-trois-badges-reduction.png`.
**533, 552** : un fichier Excel a 12 colonnes ; la dernière, « Données du site », porte la carte exacte et l'empreinte des colonnes lisibles. Empreinte
différente (fichier retouché) ou colonne absente : la carte est relue depuis ses textes (`depuisTextes`). Fichier **coché** = branché partout (comparaison,
cartes proches, doublons, recherche, générateur) ; **décoché** = ignoré partout. Doublon : même titre, même effet, ou effet proche (`PROCHE` 0,85). Le
générateur reçoit titres et effets déjà pris et recommence une seule fois. Les RAW et images se glissent toujours dans « Analyser une série ».
**545, 582** : `REGLE_COULEUR` (`outils.js`) part avec toute demande de titre ; `TMErgo.applyDuo(titre, ambiance)` pose les deux ensemble.
**548 à 551, 560** : « Générer une carte » et « Importer une carte » sont dans « Créer une carte » ; générer, hors série seulement.
**554 à 557** : `synthese` n'a plus de `composition` (elle est dans `equilibrage`) ; `proches` = `[{ numero, choix }]`. Un ancien avis reste lisible.
**578** : `badgesEcrits` : le nombre écrit dans la phrase du prérequis l'emporte sur le nombre d'icônes lues ; badges répétés jusqu'à 3, presque collés.
**580, 581** : `proposition { titre, ambiance }`, encadré `.sy-prop` ; plus de bouton pour appliquer le coût depuis une fenêtre d'avis.
**583, 584** : panneau « Équilibrage » : une ligne par calcul, nombres réglables ◀ ▶ dans la ligne (mode expert).
**Barème** : flotteur ajouté sur une autre carte = 2 M€. **Illustration** : `VIDE_IMAGE` (23) = air entre l'image et ce qui la borde en bas.

Points 585 à 597 (26 décembre 2026), `FORMAT_RAW` inchangé, aucun champ nouveau dans les RAW.
**585** : `js/croquis.js`. Coordonnées en fractions de la zone : le croquis suit sa hauteur. Page blanche : une image par style coché ; sur l'image
affichée : l'image propre puis l'image annotée partent ensemble (`image[]`). Le croquis vit avec l'Atelier de la carte (`ST.croquis`), pas dans le RAW.
**586, 589, 590** : `mes-cartes.js` compare chaque enregistrement à la version validée (`_touchees`, `vuDe`, `coche`). Une différence due à un geste de Julien
dévalide, aussi pour les autres cartes de la série ; un numéro redonné ou une mise à niveau automatique ne dévalide pas. Validée : pouces et avis cachés.
**587** : `js/chrono.js`. **588** : `_copiedLayer` est une liste (plusieurs éléments) ; `detacherCopie` coupe les liens avec l'original (`LIENS_COPIE`).
**591** : `artSize()` = le vrai ratio de la zone (`artFrameRect`), multiples de 16, même nombre de pixels qu'une 1536 × 1024 ; de 1:3 à 3:1 (les Préludes, plus
larges, dépassent en haut et en bas). Modèle d'image qui refuse : `tailleClassique`. Une image plus ancienne part recadrée au vrai format (`auFormat`).
**592** : `LARGE` (60) = écart maximum entre deux icônes différentes du corps ; `ECART` pour « Optimiser la place ».
**593, 595** : `E.writeAllTexts` : un texte sélectionné = lui seul ; `viderExemples()` : jamais de texte d'exemple sur la carte.
**596** : `tailleLibre` : le titre garde au moins 1 px avec la case du coût (`CASE_COUT`) et les badges (`badgesHaut`), sur les vrais pixels.
**597** : la note de ce point (couleurs 40 %, badges 30 %, reste 30 %) n'existe plus : voir le point 708.
**Journal** : `memeTexte` ignore espaces insécables et apostrophes ; rien n'est capturé pendant la frappe (`enFrappe`).

Points 598 à 619 (27 décembre 2026), `FORMAT_RAW` inchangé. Champs **facultatifs** nouveaux : `_amb` sur le fond de carte (ambiance placée avec les
nouvelles mesures ; absent = anciennes places) et `_equil.adj.b10`, `b20`, `b30` (réduction des cartes à 10-19, 20-29, 30 M€ et plus, en % ; absent =
barème). `_sm.aff` vaut aussi pour Vénus, la température et l'oxygène hors prérequis. Témoin : `projet-venus-en-chiffre-ambiance-reduction.png`.
**598** : `recharger` (`series.js`) : la carte garde identifiant, numéro et place ; le RAW est lu avant la question ; en cas d'échec l'ancienne revient.
**599** : `aDroite` (`zone-rapide.js`) : pouces et boutons partent du bord de la barre de défilement de la carte.
**600** : `tm_atelier_qualite` (`low` d'office, `medium`, `high`) ; ne touche pas aux retouches ni à l'optimisation, toujours en brouillon.
**601** : « Améliorer cette image » demande une NOUVELLE image, d'après la description que Claude fait du brouillon (sans clé Claude : la consigne de
départ). Elle n'hérite ni du cadrage ni de la lumière du brouillon.
**602** : `phraseTuile` (`asterisque-modes.js`) retrouve la règle écrite dans la phrase de la tuile, même tapée à la main : en choisir une autre la remplace.
**603** : `apresValidation` : un geste fait sur une carte validée n'allonge pas son temps. **612** : l'événement `tm-carte-validee` ferme les avis.
**604** : `ZOOM_DEPART` 1,1 et `GLISSE` 15 px à gauche (`finitions-image.js`), pour toute image qui vient d'être posée ; jamais de vide à droite.
**605** : `VIDE_IMAGE` 15. **606** : `flavorY()`, `ligneY()` suivent `_amb`. **607** : ligne d'ambiance et évitements dans la zone à droite de la carte.
**611** : `bigTier`, `bigPerso` (`equilibrage.js`). **613** : plus de comparaison « proche » avec les cartes d'un fichier Excel : même titre ou même effet.
**614 à 616, 618** : `serie-conseils.js` : `b:wild`, `rs:offre`, `rs:moy`, bloc `colonies` (`co:*`, seulement avec l'extension Colonies) et solutions `plus:*`
qui AJOUTENT un badge ou un prérequis. `tests/outils/reference-serie.js` compte aussi les colonies.
**617** : remplacé par 708 : une statistique ignorée ne compte plus du tout. **619** : une seule fenêtre au départ (`#es-fenetre`).

Points 620 et 621 (27 décembre 2026), `FORMAT_RAW` inchangé.
**620** : `IMPORT_ICONS` (`import.js`) = `BODY_ICONS` + Projets standards, Génération, Récompense, Volez, Turmoil, partis, coches… : import d'image et rangées
d'icônes seulement ; le générateur garde `BODY_ICONS`. Un nouvel élément « misc » doit y être ajouté pour être reconnu.
**621** : `misc/standard_projects.png` redessiné (1056 × 492, mêmes proportions, `defW` et `defH` inchangés).

Point 623 (27 décembre 2026), `FORMAT_RAW` inchangé. Règles communes dans `outils.js` : `REFERENCES_FR`, `TITRE_ICONIQUE`, `IMAGE_VRAIS_NOMS`, `melangeImages`.
**Titres** : 4 à référence sur 10 (3 sur une corporation), les autres sobres. **Images** : 2 sur 4 (remplacé par le point 692 : au plus 1 sur 4) ; jamais ajoutées d'office quand Julien a écrit son message
(`iconicRule(nb, true)`). « Optimiser cette carte » : 2 associations sur 4. Le générateur de cartes garde ses règles (jamais de visage réel).
**Plan A / plan B** : `drawOne` envoie le vrai nom ; refus d'OpenAI = `rewriteSafe` (Claude, sinon ChatGPT) retire tous les noms, puis UN seul nouvel essai.
Personnage de fiction protégé : jamais nommé ni reproduit, même en plan A. Personne réelle : illustration, jamais une fausse photo.

Points 624 à 628 (27 décembre 2026), `FORMAT_RAW` inchangé.
**624** : `reqHF` : jauge Vénus du prérequis à 42 px (encadré de 60). **628** : `VENUS_H` 92 (140 × 78 sur la carte) ; proportions dans `VENUS_AR`.
**625** : `moyenneTexte` (`journal-apprentissage.js`), choix gardé dans `tm_moyenne_glissante`.
**626** : `_sm.negIn` vaut aussi pour la pièce M€ d'une boîte de production : le signe reste `_sm.psg`, seul le dessin change (`E.mcBoiteNegIn`).
**627** : `E.tournures(texte)` (`description-auto.js`), appliqué à l'import et aux règles d'astérisque ; une nouvelle tournure s'ajoute là.

Points 629 et 630 (27 décembre 2026), `FORMAT_RAW` inchangé.
**629** : `misc/purification` (« Purification », 1056 × 360, 176 × 60 sur la carte), à côté de Projets standards ; reconnu à l'import (`IMPORT_ICONS`).
**630** : fond rouge « autre joueur » de Vénus : même option que les autres icônes (`otherbg`, `obg`, `obgSize`), mais dessiné par `drawVenusBg`
(`rendu.js`) pour suivre la jauge et le « V » ; épaisseur de départ `obgDefaut` (8 px, 6 ailleurs). Jamais dans l'encadré de prérequis.

Points 631 à 643 (28 décembre 2026), `FORMAT_RAW` inchangé.
**631 à 641** : statistiques de « Analyser une série » en icônes (`analyse-serie.js` : `iconesDe`, `I_FIXE`, `ICO_BLOC`, `petitNom`), choix gardé dans `tm_serie_texte`
(`1` = texte). Une nouvelle statistique doit y avoir son icône. `sur` (`serie-conseils.js`) = ligne du dessus, pour le retrait seulement ; `mere` garde son sens (ignorée avec elle).
**638** : `tags/no_tag` (« Aucun badge », Badges spéciaux) : « une carte sans badge » dans les phrases ; jamais compté parmi les badges de la carte, ni proposé comme tel à l'import.
**642** : `enUnites` : plus de « pts » ; écart × nombre de cartes / 100, en cartes ou en badges.
**643** : `cartes-proches.js` : `url`, `numero`, `voir` ; une seule source, ensonc.com, dans un cadre (`#off-voir`). `NUMEROS` = seulement les numéros différents des nôtres ; vide = carte absente.

Points 644 à 647 (28 décembre 2026), `FORMAT_RAW` inchangé.
**644** : `#off-voir` (`cartes-proches.js`) suit `TMFenetresAvis` (clé `off` de `tm_fenetres_avis`) ; plus de fond noir : le reste du site reste utilisable. `ajuster` = la carte suit la taille de la fenêtre.
**645** : plus de minimum de cartes ; `MIN_CARTES` (20) ne sert qu'à l'avertissement et à l'alerte « cette carte aggrave la série ».
**646** : `accepter(M, G)` (`serie-conseils.js`) marque `m.acceptee` : écart refusé par Julien, compté comme réussi, sauf s'il s'aggrave nettement. `tm_serie_ecartees` garde `m`
= `{ statistique: écart }` ; clé `stat:…` = écart accepté sans solution. `freins(M)` = ce qui retient encore la note (« Si tu fais ça »). `creations` : sans une carte de plus,
les cartes à créer ramènent les couleurs vers le vert ; une demande sur dix au plus peut alors manquer.
**647** : `icons_extensions/24_J` (« J (série perso) »), comme les autres icônes d'extension.

Points 648 à 653 (28 décembre 2026), `FORMAT_RAW` inchangé (champs facultatifs).
**648** : l'icône NT suit `_sm.aff` comme les autres (« 3 [NT] »). `_sm.chiffre` (ancien chiffre écrit sur le logo) n'est plus écrit, mais reste lu : il vaut « En chiffre » (`ntChiffre`).
**649** : `HADRO_CARTES` (`cartes-proches.js`) = cartes absentes d'ensonc.com que hadronikle possède ; sinon, ou si l'image ne répond pas, `TMFiche.html` (`fiche-officielle.js`).
**650** : `misc/card_green`, `card_blue`, `card_red` (rubrique « Assets perso ») : les mêmes fichiers servent aux statistiques (`iCarte`, `analyse-serie.js`).
**651** : `.sr-i-req` (`analyse-serie.css`) reprend les proportions de `reqHF` et `REQ_FS` : si elles changent, changer les deux.
**652** : `_sm.perdu` sur la pièce M€ de l'encadré de prérequis = M€ perdus cette génération (`mcPerdu`) ; ignoré partout ailleurs.
**653** : dans l'encadré de prérequis, `_sm.aff = "chiffre"` vaut aussi pour une quantité de 1 (« max 1 [Science] »).

Point 654 (28 décembre 2026), `FORMAT_RAW` inchangé (aucun champ).
**654** : `chiffreRef` (`quantites-production.js`) : le chiffre à côté de l'océan, de l'oxygène, de la température et de Vénus a la taille de celui du NT ; l'icône ne change pas.
Une carte enregistrée avant s'ouvre avec le nouveau chiffre : la largeur du calque est recalculée une fois au dessin, centre gardé (comme au point 165).

Points 655 et 656 (28 décembre 2026), `FORMAT_RAW` inchangé.
**655** : `misc/action` (« Pastille Action », actions supplémentaires pendant ce tour) ; à ne pas confondre avec `misc/arrow` (« Action », la flèche). **656** : `misc/opponent_pawn` (« Pion adversaire », « pour chaque adversaire »). Les deux : rubrique Divers, sans valeur au barème, reconnus à l'import (`IMPORT_ICONS`).

Points 657 à 673 (28 décembre 2026), `FORMAT_RAW` inchangé (champs facultatifs).
**657** : `NB_PROPS` (4, puis 10 depuis le point 714, `aide-ecriture.js`) titres ou textes d'ambiance par demande, 3 variantes ; un angle sobre change à chaque demande (`titleAngles`). `dejaVus` = tout ce qui a été montré pour la
carte, propositions de l'optimisation comprises (`TMOptim.montres`) : filtré sur place, plus seulement dit à l'IA. Panneau d'optimisation : `listeTitres` (clic = titre + ambiance, l'illustration reste).
**658** : `_larg { w, nat }` sur l'encadré de prérequis = largeur tirée à la main, valable tant que la largeur automatique (`nat`) est la même. `_manSig` sur une boîte de production réglée à la main = son
contenu à ce moment-là ; s'il change, la boîte redevient automatique. **659** : `E.reqLargeur`, `poigneeLargeur`, poignée « e » ; double-clic dans le prérequis = encadré sélectionné ; simple clic = écriture, après 260 ms.
**663, 664, 666, 671** : phrases (`description-auto.js`). `oceanRetireForce` = retrait imposé par la carte ; `oceanRetire` reste pour un coût d'action.
**673** : `E.espacer` (`optimiser-place.js`) = « Espacement harmonieux », dernière disposition des flèches ◀ ▶ : `HMODES` 5 (`harmo`), ou `_placeH` sur une carte optimisée (`_placeN` ne la compte pas).

Points 674 à 678 (28 décembre 2026), `FORMAT_RAW` inchangé (champs facultatifs).
**674** : `misc/research_phase` (« Pastille Phase de recherche », rouge, sans quantité) ; à gauche des deux-points = « Lors de la phase de recherche, … ». **675** : `custom_assets/cube_blanc` (« Cube blanc ») ; `cube_argent` reste le « Cube transparent ».
**676** : `misc/milestone_plate` (« Plaque Objectif ») : mêmes phrases et même ligne du barème que `misc/milestone` (toute phrase changée pour l'un vaut pour l'autre).
**677** : `_sm.free` sur `resources/card` (`carteFree`, bouton « FREE » de la barre) = bandeau dessiné par `drawFree` ; phrase dans `carteGratuite` ; lu à l'import (champ `free` d'une icône). Ignoré dans une boîte, l'encadré de prérequis et la pastille PV.
**678** : image glissée hors de la zone du dessin (carte ou espace autour) = `E.ajouterLogo`, calque marqué `_logo` au-dessus du cadre. `artLayer`, `isArtImage` et l'Atelier l'ignorent : il n'est jamais retiré ni recadré avec l'illustration. Dans la zone du dessin, ou collée (Ctrl+V) : l'illustration, comme avant.

Point 688 (29 décembre 2026), `FORMAT_RAW` inchangé (rien de nouveau dans le RAW).
**688** : `js/onglets.js`. La carte en cours, sa sauvegarde automatique et la série choisie sont lues dans `sessionStorage` (l'onglet) ; `localStorage` garde la dernière paire « carte + sauvegarde »
pour un onglet neuf. `TMCartes.avantReprise` décide quoi reprendre à l'ouverture. Fiche de « Mes cartes » : champ facultatif `onglet` = jeton de la page qui l'a écrite ; si ce n'est pas un jeton connu de l'onglet
(`tm_lignee`), sa sauvegarde est périmée et la fiche gagne. `_ecritureSuspendue.ailleurs` : carte tenue par un autre onglet, rien ne s'écrit ici. **Tout nouveau travail de fond payant passe par `TMOnglets.unSeul`.**

Points 679 à 695 (29 décembre 2026, sans 688 ni 689), `FORMAT_RAW` inchangé (champ facultatif `_lum.s`).
**679, 690, 691** : export Excel (`series-excel.js`) : nom de fichier = nom de la série ; colonnes « Description de l'image » (`_artIdea`, sinon une phrase fixe, jamais d'appel à l'IA) et « Logo d'extension ».
Ces deux colonnes ne comptent pas dans l'empreinte (`SIGNEES`) : un Excel d'avant se relit tel quel.
**680, 686, 687** : doublons cherchés dans `tout()` = séries du site (`lireSite`, relues en fond par `veiller`), Excel cochés et cartes officielles des extensions en boîte, sans rien cocher. `annoncer` = message en bas de l'écran,
une seule fois par doublon, quand le texte ne bouge plus. `branchees()` (la comparaison de l'analyse) reste limité aux Excel cochés.
**681, 682** : `htmlDoublon` (nom de la série des deux côtés) et `afficher` (deux cartes côte à côte, `#xl-voir.deux`). **683** : `reduire` / `revenir` (`analyse-serie.js`), bouton `#sr-retour.sr-accueil`.
**684** : `rienCoche` (Jeu de base et Ère des Corporations compris ; un Excel coché suffit à lancer l'analyse). **685** : `autresSeries`, `choisirSerie` dans la bande ; la série ouverte reste cochée.
**692** : `melangeImages` (`outils.js`) : au plus 1 dessin à référence sur 4, souvent aucun. Les titres et textes d'ambiance gardent leurs règles.
**693** : `tiles/volcanic_area` (« Zone volcanique ») est un lieu, pas un gain : aucune valeur au barème, aucune phrase quand il est seul dans le corps ; prérequis « tuile » (`q.tuile`).
**694** : pièce M€ à 0 = `_sm.x = "0"` (déjà lu par les anciennes versions). ◀ / ▶ : 2, 1, 0, −1 (`mcSuite`, `quantites-production.js`) ; la boîte de production posée dans un prérequis garde 1, 0, X.
**695** : `_lum.s` = « Saturation » (−100 = noir et blanc). « Réglage auto » n'y touche jamais, « Zéro » la remet à 0.

Points 696 à 707 (30 décembre 2026, sans 701 ni 702), `FORMAT_RAW` inchangé (rien de nouveau dans le RAW, six éléments de plus au catalogue).
**696** : l'enregistrement de la série remplace la vignette de chaque carte (`TMCartes.majVignette`) et ne la compare plus. Fiche : champ facultatif `vd` = version du site qui a dessiné la vignette ; `js/vignettes-auto.js` redessine
celles d'une autre version (série affichée, 20 s sans geste, un seul onglet, arrêt au premier geste ; jamais tout seul pendant les tests).
**697, 698** : `REGLE_D_ABORD` et `IMAGE_PETITE` (`outils.js`) partent dans les titres, les idées d'images, l'Atelier et « Optimiser cette carte ». Références : un plafond, plus un quota (2 associations sur 4, 1 titre sur 4).
**699** : `sectionAvis` (`clarte-texte.js`). Une question a sa réponse quand une de ses phrases est sur la carte ; prendre une rédaction garde les phrases ajoutées. Anciens avis gardés : `reecriture`, une seule rédaction, sans couleur.
**700** : `E.setTagMode(m, true)` = pastille changée par un clic sur la carte, non retenue ; `E.modeChoisi` (nouvelle carte, carte ouverte) remet celle choisie à la main. Clic sur le titre, le coût, l'illustration ou l'ambiance : rien ne change.
**703** : `oceanRetireForce`. **704, 705** : `misc/eye` et `misc/arrow_black` : dessin seulement (aucune phrase, aucune valeur) ; la flèche noire n'est pas une flèche d'action. **706** : `custom_assets/cube_blanc` garde sa clé, son bouton s'appelle
« Cube blanc carré » ; `cube_blanc_3d` = « Cube blanc ». **707** : `misc/first_player_marker` a les mêmes phrases que `misc/first_player` (toute phrase changée pour l'un vaut pour l'autre).

Point 708 (30 décembre 2026), `FORMAT_RAW` inchangé (rien de nouveau dans le RAW). La note de « Analyser la série », refaite de zéro (liste validée par Julien : ne changer aucun palier sans lui).
**Question** : « est-ce que ce paquet passe, avec les extensions qu'on va jouer ? ». `note(M, classer(P, jouees))` (`serie-conseils.js`) part de 10 et retire : `NIVEAUX` = points à 25, 50 et 75 % d'écart relatif,
`FAMILLES` = quel niveau pour quel groupe. Dans une famille : la pire statistique, plus la moitié de la suivante, plus le quart… jamais plus que le maximum du niveau. `hasard(m)` : ce qu'un simple tirage expliquerait ne
retire rien (sinon un petit paquet de vraies cartes serait mal noté). 7 et plus = jouable, 5 à 7 = avec réserves, sous 5 = pas jouable. `ignorees` : ignorée ou écart accepté (646) = hors du calcul.
**Blocage** (`blocages`, note à 4 au plus) : extension jouée, couleur, badge important (8 % ou plus) ou paramètre global à plus de moitié d'écart, au-delà du hasard.
**Extensions jouées** : les cases de la ligne « Extensions jouées dans la partie » (`jouees()`). `extDe(id)` : ces statistiques ne regardent que les combinaisons qui contiennent l'extension (plus jamais de minimum 0).
Nouvelles statistiques : `tu:parti`, `tu:politique` (Turmoil), `v:jovien` (PV par badge Jovien). Colonies et Turmoil n'ont de lignes que s'ils sont joués.
**Cartes mortes et bizarres** : `lireTextes` découpe les textes de la carte en effets et note l'extension dont chacun dépend (`depReq`, `effetsDe`) ; `classer` décide. Un badge Vénus ou une « carte Vénus » n'est pas une dépendance ;
les badges d'une carte rouge ne la sauvent pas. Une nouvelle tournure de phrase (prérequis, effet) se corrige dans `DEP`, `REQ_PHRASE`, `IMP`.
**Paquet conseillé** : `paquet` = une série entière + N cartes au hasard des autres, pour retrouver la part « base + cette extension » ; note = milieu de 5 tirages, toujours les mêmes.
**Bandeau** : `#sr-haut` (collé en haut) = `#sr-note` + `#sr-tete`. `--sr-haut` = sa hauteur, pour « Si tu fais ça ».
**Référence** : `boitesEre` = coût et production par badge, prérequis Science avec l'Ère des Corporations ; la fourchette couvre avec et sans. Ressources posées : « Ajoutez 2 microbes à une AUTRE carte » compte ; un badge Microbe, Animal ou
Science ne compte plus comme une ressource posée (`out.pose`).
**Essais** : `tests/scenarios/122-retours-708.js` : boîtes officielles = 10, tirages au hasard bien notés, paquets déséquilibrés sous 5, exemple validé (20 badges Vénus sur 30 cartes : 137 à ajouter).

Points 709, 711 et 712 (30 décembre 2026 ; le 710 est abandonné), `FORMAT_RAW` inchangé (un champ facultatif en tête : `numLettre`).
**709** : « X71 » tapé dans « Numéro de la carte » : `num` reste le nombre 71 (tri, anciens RAW), `numLettre` = « X », propre à la carte. `caseTexte` (case de la carte) et `codeVu` (bande, « Mes cartes ») l'affichent ; `codePour` (noms de
fichiers, Excel) reste série + numéro. La lettre suit « Renuméroter la série » ; une nouvelle carte ou un changement de série n'en a pas.
**711** : `noterSauts` (`parametres.js`) marque tout retour ajouté, déplacé ou retiré à la main (`_sautsMain`), plus seulement un changement du nombre de lignes. **Tout code qui réécrit un texte de la carte passe par `E.avecSauts(calque, neuf)`**
(`entree-equilibrage.js`) : les retours sont reportés entre les mêmes mots. `_sautsMain` sans aucun retour dans le texte = Julien a enlevé ceux du site, qui ne les remet pas. Un nouveau texte choisi (ambiance proposée) repart de zéro.
**712** : onglet `#stab-optim` de Paramètres (il contient aussi les réglages « Optimisation des cartes »), mode dans `tm_optim_mode` (`fidele`, absent = créatif), lu par `cases()` au début de chaque préparation, donc avant tout préchargement.
Mode fidèle : `options.titre` = false, `options.fidele` ; 1re association `image.fidele` = `TMAtelier.embellir` (images/edits, qualité `QUALITE_FIDELE`, au format de la carte préparée, même en coulisses) ; `surOriginal` = vrai au départ : rien n'est posé
sans ▶. Image refusée par OpenAI : l'originale agrandie (`conserver`).

Points 713 et 714 (31 décembre 2026), `FORMAT_RAW` inchangé (rien de nouveau dans le RAW).
**713** : `TMTon` (`outils.js`), `tm_ton_ambiance` (absent = « Au hasard »), relu à chaque demande. **Toute nouvelle demande qui fait écrire un texte d'ambiance à une IA ajoute `TMTon.consigne(nombre de textes)`** ; déjà là : `ask`, `regleAmbiance`,
`askConsigne` (`aide-ecriture.js`), `demande` (`optimiser-carte.js`), la proposition des avis et le générateur (ces deux-là seulement quand un ton est choisi). L'import n'est pas concerné : il traduit.
**714** : `NB_PROPS` = 10 (Écriture et zone à droite de la carte, qui partagent la même liste), `NB_VARIANTES` = 3 ; l'optimisation garde ses 4 associations. Dépenses : champ `p` = nombre de propositions demandées ; le prix d'un bouton de titres ou
d'ambiances ne compte que les demandes du même nombre (`TMCost.PAR_NOMBRE`).

Points 715 à 724 (31 décembre 2026 ; 717, 718 et 721 non validés), `FORMAT_RAW` inchangé (seul champ utilisé : `barre`, qui existait déjà).
**715** : `custom_assets/cube_or_carre`. **716** : `misc/vp_negatif_inconnu`, rangé dans « Points de victoire » (`menuSection`, `VP_RANGEES`) : dessin seulement (aucune phrase, aucune valeur). « Barrer » (petite barre) et « Barré » (panneau) écrivent le même
champ `barre` ; pour cette pastille, `drawBarreRouge` remplace la croix noire. À l'import, une croix rouge lue juste après la pastille la barre.
**719** : `optimiserPlace` note d'abord les icônes du corps (`E._corps`) : une disposition en colonne les montait au-dessus de la zone du corps avant la réécriture de la description, qui perdait leur phrase.
**Images ratées** : `imageLisible(num)` (`blocs-et-projets.js`) rend l'image prête à dessiner ou null ; **ne jamais dessiner `blockList[…].obj` sans elle** (une image « complete » mais cassée arrête tout le dessin). `relancerImage` la redemande.
**720** : associations de l'optimisation : champ `genre` ; `ordonner` met une scène d'action puis un personnage en tête (`image.belle`), dessinés en `QUALITE_BELLE` ; `autoMax` = 2, plus l'image d'origine si elle est gardée ou embellie. Les suivantes sont
des brouillons. `IMAGE_QUI_RACONTE` et `IMAGE_BELLE` (`outils.js`). Sans la case « Illustration » : 4 associations, comme avant.
**722** : `TMTon.retenir` / `TMTon.sien` : textes d'ambiance écrits à la main sur des cartes validées (`tm_ambiances_main`), au plus 3 textes sur 10 s'en inspirent, jamais pour un ton sans humour.
**723** : `js/journal-histoire.js`, fiche `histoire`, limites relevées. **Toute nouvelle façon de proposer un titre, un texte ou une image envoie `tm-propositions` ou `tm-image-proposee`** (`galAdd` le fait pour les images). ZIP : `histoire.txt`, `images/`,
`demandes-ia.json` ; `journal.json` a `sortDesPropositions` et `consignesEtSuites`. Jamais de clé (`masquer`).
**724** : `TMTon.MENU`, `HUMOURS`, `TONS` ; les valeurs gardées du 713 restent lues, `humour` = tous les humours.
**Essais** : `tests/scenarios/125-retours-715.js`.

Points 725 à 741 (31 décembre 2026 ; 730, 731, 734 et 740 abandonnés), `FORMAT_RAW` inchangé : tous les nouveaux champs sont facultatifs.
**725** : `misc/action_banner` prend la place du bouton « Effet (fond) ». `misc/effect` garde sa clé et son image (cadres EFFET / ACTION, anciennes cartes), seulement `noMenu`. **726** : `tiles/nid_19_foret`, `tiles/nid_19_ville`. Dessin seulement : aucune phrase, aucune valeur.
**727** : `TMPouces.auHasard(style)` : familles et styles jamais tirés au sort (enfantins, jouets, jeux vidéo). Ils restent dans `STYLES` et au choix à la main ; un pouce vert en fait revenir un pour cette carte. **Un nouveau style de ce genre s'ajoute à `STYLES_HORS`.**
**728, 729** : `REGLE_AMBIANCE` (jamais de paraphrase de la carte), `IMAGE_UNIVERS` (univers du jeu, sauf image poétique) et `STYLES_ADULTES`, dans `outils.js`. **Toute nouvelle demande d'ambiance ou d'image à une IA les reprend.** Elles remplacent les règles des points 122 et 147.
**732** : `noterImage` / `avecPosee` (`optimiser-carte.js`) : en quittant une proposition, l'illustration posée est notée dans `posee = { url, calque }` (fiche IndexedDB, jamais dans le RAW) et revient telle quelle. Effacée à la coche verte.
**733** : `E.lignesAmbiance()` (1, 2 ou 3) mesure la place libre ; `placeTexte()` (`aide-ecriture.js`) la dit à l'IA. `placerAmbiance` s'écarte des logos du bord gauche. L'optimisation garde la mesure dans `cadrage.ambiance`.
**735** : « MAX 2 » lu ou dit par la règle : `_sm.x = "X"`, `_sm.max = 2` et `_sm.maxDit` (écrit « MAX 2 » à la place du X). `grouperGains` réunit deux rangées au même gain (« acier / titane → 2 M€ ») ; la flèche du corps est une `misc/arrow_black` marquée `_rang` (`flecheRang`), qui suit sa rangée.
**736** : `E.nouveauTexteIci` ; un texte créé ainsi et laissé vide disparaît (`E.texteNeuf`). **737** : `E.policesTexte`, `E.policeOrigine`, `choisirPolice`. **738** : `_verrou: 1` avec `locked: true` : x, y, largeur et hauteur ne s'écrivent plus. Pour les changer
depuis le code : `E.sansVerrou(fn)`. Le cadenas ne se dessine jamais dans un export (`TM_CLEAN`). **739** : `E.imageVisible`, `E.imageCachee`. **741** : nouveaux − / + : ajouter leur sélecteur dans `boutons-maintenus.js`.
**Essais** : `tests/scenarios/126-retours-725.js`.

Points 742 à 750 (31 décembre 2026), `FORMAT_RAW` inchangé. **Rappel permanent : un RAW doit rester ouvrable à vie (jamais renommer ni supprimer une clé d'élément ou un identifiant de style).**
**742** : 7 fiches `tiles/sp_*` de plus dans `catalogue.js` (dossier `special_tiles`, bonus dans `adj`). Images faites par `/mnt/project-files/outils-tuiles/gen742.py`.
**743, 750** : `TMCharte` (`outils.js`) est LA source de tout ce que les IA reçoivent pour proposer un titre, une ambiance, une image ou un texte de règle. `TMCharte.ORIGINE` = la version d'origine, par partie (`image`, `titre`, `ambiance`, `regle`, `references`) ; `tm_charte` (navigateur) = seulement les parties modifiées par l'auteur ; `TMCharte.pour([parties])` = le bloc à mettre dans une consigne ; `TMCharte.controle('images' | 'textes')` = le contrôle avant de répondre (747).
**Toute nouvelle demande à une IA passe par `TMCharte.pour(...)`, relu à CHAQUE demande (jamais recopié dans une constante), et n'ajoute aucune règle de goût à côté : une nouvelle règle de l'auteur va dans `ORIGINE`.** Une partie vidée n'est pas envoyée ; au-delà de `TMCharte.MAX` caractères, le texte envoyé est coupé.
Consignes retirées : `REFERENCES_FR`, `TITRE_ICONIQUE`, `REGLE_AMBIANCE`, `IMAGE_UNIVERS`, `STYLES_ADULTES`, `IMAGE_QUI_RACONTE`, `IMAGE_VRAIS_NOMS`, `SYS`, `SYS_IMG`, `REF_RULE_FR`. Gardées hors charte : `REGLE_ARTICLE`, `REGLE_COULEUR`. Tableau complet avant / après : `/mnt/project-files/notes/consignes-avant-apres.md`.
**744** : `equilibrage/cartes_officielles.js` et `DATA.names` (`import.js`) suivent les cartes Promo imprimées (photos de `cartes-francaises/Promo`).
**745** : `tm_styles_appris` (navigateur) = `{ idDuStyle: { a: 1 si aimé, r: [versions refusées], v: dernière version servie, d } }`. `TMPouces.etatStyle(id)` = `'aime'`, `'autre'` (1 pouce rouge : l'autre version de la consigne est servie), `'rare'` (2 pouces rouges : 1 lot de découverte sur `RARE_SUR`) ou `''`. `tirage` : la moitié des lots part des styles aimés. `auHasard` passe avant tout : un style enfantin, un jouet ou un jeu en 3D n'est jamais tiré au sort, même aimé.
**748** : 7e champ d'un style de `STYLES` = la 2e version de sa consigne ; `TMPouces.consigneStyle(style, version)` est le seul endroit qui donne la consigne d'un style (il ajoute aux familles `jv…` « jamais le personnage ni le logo du jeu »). La famille `jv2d` revient au hasard ; `jv3d` et `jouet` restent dans `FAMILLES_HORS`.
**749** : `IMAGE_REFERENCES` et `PERSONNES_REELLES` (`outils.js`) ; refus de l'IA d'image : `rewriteSafe` (`aide-ecriture.js`) refait la même scène avec une créature originale, une seule fois.
**Essais** : `tests/scenarios/127-retours-742.js`.

### Mise en ligne bloquée sur « Queued »

Après une fusion, GitHub met le site en ligne tout seul (onglet Actions, « pages build and deployment »), en 1 à 2 minutes. Si une mise en ligne reste sur « Queued » et que GitHub refuse de l'annuler, une nouvelle fusion sur `master` en lance une autre, qui contient aussi les changements en attente.
