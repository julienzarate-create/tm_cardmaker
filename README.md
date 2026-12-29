# Créateur de cartes TM

Site pour créer ses propres cartes « fan made » du jeu Terraforming Mars. Tout se passe dans le navigateur, sans serveur (le compte est facultatif) :
on ouvre `tm_cardmaker.html` (dans Chrome ou Edge, sur ordinateur).

Ce site est une version française très retravaillée du créateur de cartes de SliceOfBread
(https://sliceofbread.neocities.org/tm/tm_cardmaker.html).

## Message de Jacob Fryxelius (FryxGames)

Extrait de https://boardgamegeek.com/thread/2433226/article/34902171#34902171 (ce n'est pas un soutien officiel du projet) :
FryxGames se réjouit de la créativité des joueurs. Il demande seulement de marquer toutes les cartes « fan made »,
d'éviter les illustrations protégées si on publie les cartes, et de ne jamais en faire un usage commercial.

## En bref

- **Accueil** : choisir un type de carte (verte, bleue, rouge, Prélude, corporation), ou rouvrir une carte avec 🗂️ Mes cartes.
- **Barre de gauche** : un clic sur un élément le pose au bon endroit (badges, ressources, tuiles, prérequis…).
- **Harmoniser** range la carte comme les cartes officielles ; la description s'écrit toute seule.
- **🗂️ Mes cartes** : toutes les cartes sont gardées dans le navigateur (illustration comprise), même après F5.
- **Mon compte** (facultatif) : cartes, images et réglages retrouvés sur tous ses ordinateurs. Installation : `supabase/installation.sql`.
- **Export** (rubrique Fichier) : `CARTE_B07_Titre.png` (image 600 DPI à imprimer) et `RAW_B07_Titre.png` (projet modifiable,
  à rouvrir avec « Charger un fichier RAW »). Les anciens fichiers (`CardB07_…`) s'ouvrent toujours.
- **Colonne de droite** : ⚖️ Équilibrage (calcul local, sans frais) et ✍️ Écriture (titres, ambiance, illustrations par IA,
  avec ta propre clé API).

Pour les développeurs : `js/LISEZMOI.md` (organisation du code) et `tests/LISEZMOI.md` (essais automatiques).

## Crédits des images (session 8)

Certaines images viennent du jeu en ligne libre Terraforming Mars (https://github.com/terraforming-mars/terraforming-mars),
publié sous licence GPL v3, comme ce site :
- `resources/` : activist, agenda, camp, clone, director, journalism, seed, specialized_robot, supply_chain, tool,
  venusian_habitat, ware, one, policy, handicap ;
- `icons_extensions/off_*.png` : les 18 icônes d'extension officielles ;
- `misc/checkmark.png`.
`misc/shield.png` (redessiné d'après leur bouclier), `misc/circle_checkmark.png`, `misc/first_player.png` (« 1er ») et
`resources/wild_standard.png` (leur « ? » avec un rond à 6 couleurs) ont été redessinés pour ce site.
