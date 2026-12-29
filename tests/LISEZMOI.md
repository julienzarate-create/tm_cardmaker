# Tests automatiques du site

Ces tests ouvrent le **vrai site** dans un navigateur (Chromium piloté par Playwright), fabriquent des cartes comme le ferait
un utilisateur, puis comparent le résultat à une **référence enregistrée** : les calques, les textes écrits tout seuls,
le calcul d'équilibrage et l'image de la carte au pixel près.

Ils servent à une seule chose : **être sûr qu'une modification du code n'a rien cassé de ce qui marchait**.

## Lancer

```
node tests/lancer.js                 # tout vérifier (environ 1 min 45)
node tests/lancer.js matrice         # seulement les scénarios dont le nom contient « matrice »
node tests/lancer.js --liste         # lister les scénarios
node tests/lancer.js --maj [noms]    # enregistrer le résultat actuel comme nouvelle référence
```

Rien à installer dans le dépôt : il faut seulement Node.js et Playwright (avec Chromium) sur la machine qui lance les tests.
Aucun appel réseau ne sort : les réponses de Claude et d'OpenAI sont simulées, aucune clé API n'est utilisée.

En cas d'échec, le résultat obtenu est écrit dans `tests/_sortie/` (non versionné) pour le comparer à `tests/reference/`.

## Règle d'or

`--maj` ne s'utilise que lorsqu'un changement est **voulu**, après avoir regardé la différence (texte ou image).
Un test qui échoue sans raison voulue = un bug à corriger dans le code, pas une référence à mettre à jour.

## Ce qui est couvert (`tests/scenarios/`)

| Fichier | Contenu |
|---|---|
| `05-code` | le code lui-même : noms déclarés deux fois ou inconnus, fichiers oubliés, tampon de version, catalogue des éléments complet (images, noms, anciens projets) |
| `00-demarrage` | le site s'ouvre sans erreur, l'accueil propose les modèles |
| `10-import` | 16 cartes importées (fiches officielles : verte, bleue, rouge, prélude, corporation, prérequis, PV…) créées directement (construction comme des clics), + positions d'origine, icône inconnue remplacée, calque Référence et journal |
| `20-editeur` | 18 cartes créées dans l'éditeur : clics, glisser-déposer, ◀ n ▶, Harmoniser, changement de modèle, aimant, annuler… |
| `30-matrice` | **chaque élément de la barre de gauche** essayé dans 18 situations (corps, ×3, X, négatif, adversaire, production, prérequis, action, effet, pastille PV…) : description, textes d'effet et équilibrage |
| `40-interface` | barre de gauche et écran d’accueil, recherche d'un élément, panneau de réglages, barre sous une icône, paramètres, tutoriel, équilibrage en direct |
| `50-sauvegardes` | anciens projets (RAW témoins) rouverts à l'identique, aller-retour exporter / ouvrir, reprise automatique (format actuel et ancien format à numéros), ancien format SliceOfBread, élément inconnu ignoré avec message, série / numéro / nom de fichier, export image 600 DPI, RAW allégé, « Analyser une série » (les témoins lus ensemble, carte en cours intacte) |
| `60-api` | requêtes exactes envoyées à Claude et à OpenAI (import, équilibrage, générateur, écriture, illustrations) et affichage des réponses et des erreurs |
| `70-equilibrage` | calculs du barème sur 19 cartes types, fenêtre de résultat, barème modifié, consignes et schémas |
| `119-compte-synchro` | compte et synchro entre deux « ordinateurs » (deux navigateurs) avec un faux Supabase local (`tests/outils/faux-supabase.js`) : premier envoi, ordinateur vide, hors ligne, suppressions, conflits, réunion, compte presque plein, illustrations allégées |

## Ajouter un test

Quand une nouveauté arrive (un nouvel élément, une nouvelle fonction) : ajouter un scénario dans le fichier qui convient,
lancer `node tests/lancer.js --maj <nom>`, **regarder** la référence créée (le `.json` et le `.png`), puis la versionner.
Un nouvel élément de la barre de gauche entre tout seul dans `30-matrice` (il suffit de mettre la référence à jour).

`tests/fichiers/projet-*.png` sont d'anciens projets témoins : ils ne se régénèrent jamais (voir `50-sauvegardes.js`).
Règle permanente : **un témoin de plus à chaque lot** qui touche aux sauvegardes (ajouter sa recette dans `CONSTRUIRE`, puis
`TESTS_CREER_PROJETS=1 node tests/lancer.js sauvegardes--creer`, qui ne crée que les fichiers absents). Voir `js/LISEZMOI.md`.

## Référence officielle de l’« Analyse de série »

`equilibrage/reference-serie.js` est fabriqué (ne pas le modifier à la main) par
`node tests/outils/reference-serie.js chemin/vers/cartes-officielles.csv`, à partir de deux sources :

- `tests/outils/cartes-officielles-tableur.tsv` : la valeur de base depuis le 25 décembre 2026 (points 442 et 448). Couleur, coût,
  badges, prérequis, paramètres et boîte de chaque carte projet. Pour corriger une carte, corriger ce fichier puis relancer la commande.
  L'ancien tableau de badges écrit dans l'outil n'existe plus.
- le CSV : seulement les textes des cartes (production, pioche, attaques, PV), absents du tableur.

L'outil écrit les quatre références (mode strict) et les 32 combinaisons d'extensions (fourchettes). `VOIR=1` et `DETAIL=1` montrent les détails.
