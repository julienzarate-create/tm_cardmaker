# Organisation du code

Le site s'ouvre toujours par `tm_cardmaker.html`, sans rien installer ni fabriquer. Cette page ne contient plus que la
structure (barre de gauche, fenêtres) ; le style est dans `css/`, le code dans `js/`. Les fichiers sont chargés dans
l'ordre de ce tableau.

| Fichier | Rôle |
|---|---|
| `ajustement-images.js` | rangement des images de l'utilisateur dans un projet exporté |
| `traductions.js` | tous les textes de l’interface (le site est uniquement en français) |
| `outils.js` | petites fonctions communes (`$`, `esc`, `lsGet`, `lsSet`) et **l'unique appel à Claude** (`TMClaude.appeler`) |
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
| `editeur/demarrage.js` | démarrage du site |
| `interface/langue.js` | application des textes de l’interface à toute la page |
| `interface/reglages-tutoriel.js` | fenêtre ⚙ Paramètres, tutoriel |
| `interface/recherche.js` | champ de recherche au-dessus de la barre de gauche |
| `interface/copier-zoom-comparer.js` | copier / coller un calque, zoom, comparaison avec une image |
| `interface/fenetres.js` | fermeture commune de toutes les fenêtres : croix ✕, clic sur le fond, touche Échap |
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
| `ergo/illustration.js` | illustration de la carte : pastille de qualité d’impression (dpi) dans la zone du dessin, image glissée depuis l’ordinateur ou collée (Ctrl+V) qui devient l’illustration |
| `aide-ecriture.js` | colonne de droite : ⚖️ équilibrage en direct et ✍️ écriture (titres, ambiance, illustrations) |
| `atelier-images.js` | 🖼️ Atelier d'images (grande fenêtre « ⚙️ Peaufiner ») : assistant en étapes, cadrage en direct (glisser, zoomer), « Remplir les zones vides », retouche par zone, variation, référence de style, remix, un seul bouton « Générer » (1, 2 ou 4 images), styles en vignettes cochables, « Améliorer la résolution » (IA d’agrandissement ESRGAN chargée à la demande depuis jsDelivr, avant / après), historique, logos gardés ; utilise `TMAssist.img` |
| `avis-chatgpt.js` | 🎲 « Avis ChatGPT » sur l'équilibrage (joueur pro à la table, OpenAI `chat-latest`), qui dit s'il est d'accord avec l'« Avis Claude » quand il existe |

Les fichiers `editeur/`, `interface/` et `ergo/` partagent leurs noms (fonctions et variables globales). Le test
`05-code` refuse qu'un même nom soit déclaré dans deux fichiers. `import.js`, `equilibrage.js`, `generateur.js`,
`aide-ecriture.js`, `atelier-images.js` et `avis-chatgpt.js` sont fermés : ils n'exposent que `TMImport`, `TMBalance`, `TMGenerator`, `TMAssist`, `TMAtelier`, `TMAvisGPT`.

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

## Après chaque modification d'un fichier `css/` ou `js/`

`node tests/outils/version.js` met à jour le tampon `?v=…` dans `tm_cardmaker.html`. Il évite qu'un navigateur
mélange d'anciens fichiers gardés en mémoire avec les nouveaux. Le test `05-code` échoue si on l'oublie.
