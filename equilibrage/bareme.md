# Barème d'équilibrage (version 3, 9 décembre 2026)

Ce document est la base de calcul pour le bouton « Équilibrage de la carte » et le générateur.
Toutes les valeurs sont **fixes** : plus aucune fourchette. On calcule avec les décimales et on arrondit seulement le résultat final.
Les valeurs sont aussi modifiables dans l'écran d'équilibrage (« Barème utilisé ») ; les changements sont gardés dans le navigateur.
Si un élément de la carte n'est pas dans ce barème, l'équilibrage affiche : « ⚠️ élément absent du barème, valeur estimée par Claude, attention ».

## 1. Valeurs fixes (en M€)

| Élément | Valeur | Remarque |
|---|---|---|
| 1 cran de température / oxygène / Vénus | 10 | |
| 1 NT | 10 | |
| Tuile Océan | 14 | Réservoir Souterrain : prix réel 14 |
| Tuile Forêt | 19 | |
| Tuile Cité | 16 | |
| Cité dans l'espace | 3 | |
| Tuile spéciale | 3 | 4 jusqu'au 31 décembre 2026 (point 762). Avec un astérisque : départ à 3, à régler à la main selon la contrainte |
| Colonie | 13 | projet standard 17 moins 4 |
| Flotte marchande | 3 | |
| Commercez gratuitement (colonies) | 5 | |
| Délégué | 4 | médiane des cartes officielles qui donnent des délégués |
| Production M€ | 5 | |
| Production acier | 8 | |
| Production titane | 10 | |
| Production plantes | 10 | |
| Production énergie | 7 | |
| Production chaleur | 6 | |
| 1 M€ | 1 | |
| 1 acier | 2 | |
| 1 titane | 3 | |
| 1 plante | 2,375 | une Forêt = 8 plantes = 19 |
| 1 énergie | 1,5 | |
| 1 chaleur | 1 | |
| 1 carte piochée | 4 | décidé par Julien le 02/01/2027, point 816 (avant : 2). Vendue 1 M€, ou gardée : 3 M€ économisés + son bénéfice |
| 1 carte regardée avec le droit de l'acheter | 2 | point 816, conséquence de la ligne précédente : il reste 3 M€ à payer (Guilde des inventeurs, Réseau professionnel) |
| 1 carte piochée avec un badge ou un type imposé | 5 | Julien, 02/01/2027, point 817 (avant : 2,5) |
| 1 carte piochée avec un badge au choix | 6 | Julien, 02/01/2027, point 817 (avant : 4) |
| 1 PV | 5 | |
| -1 PV | -5 | |
| Badge Science | 5 | |
| Badge Jovien | 2 | |
| Badge Joker | 7 | |
| Badge Événement | 0 | |
| Autre badge | 1 | |
| 1 PV par badge Jovien | 15 | |

### Ajouts de la session 5 (11 décembre 2026)

| Élément | Valeur | Raison |
|---|---|---|
| Ressource science (sur une autre carte) | 4 | arrondi de 3,83 |
| Astéroïde (sur une autre carte) | 2 | Rotator Impacts : payer 6, dépenser pour Vénus 10, écart 4 en 2 actions |
| Chasseur | 5 | 1 PV par chasseur |
| Hydroélectrique | 5 | |
| Graphène | 4 | |
| Maladie | 4 | |
| Ressource joker (standard) | 3 | |
| Données, minerai, radiation | 3 | |
| Cathédrale | 5 | |
| Carte Prélude | 23 | valeur visée d'un prélude |
| Carte Corporation | 65 | Merger : prélude 23 + 42 payés |
| Colonie +1 (par cran) | 2,75 | Early Colonization |
| Tuile « ? » (n'importe laquelle) | 3 | comme une tuile spéciale |
| Tuile retirée | 0 | |
| Flotte marchande | 3 | |
| Objectif | 8 | |
| Récompense | 20 | |
| Échange de carte | 3 | Julien, 02/01/2027, point 817 (avant : 1) : carte reçue 4 − carte jetée 1 |
| Badges sans prix (Galactique, Infrastructure…) | 1 chacun | |
| Pastilles Projets standards, Génération, croix rouge, partis Turmoil | 0 | |

Influence, chef de parti et président : **pas de valeur pour l'instant** (affichés « non comptés », l'utilisateur peut régler « Ma valeur », gardée dans le navigateur).

**Badges comptés pour une production « par badge »** (mesuré sur les cartes officielles qui donnent une production par badge, arrondi à 0,5) :
Terre 2,5 · Espace 2,5 · Microbe 2,5 · Énergie 3 · Vénus 3,5 · Construction 5 · Plante 1,5 · Jovien (tous joueurs) 2,5 · autres badges 3.
Le prérequis de badge ne relève jamais ce nombre : il baisse seulement le prix.

**Prérequis « types de ressources différents »** : décote 60 % pour 9 types, proportionnelle au nombre (n ÷ 9 × 60 %).

**Quantité X** : réglable (3 par défaut), pour X, 2X, X+2, −X.

**Prix entiers** : le calcul garde les décimales, l'affichage arrondit à la fin. **Écart = valeur − prix réel** : 0 = équilibre parfait, ±1 = équilibrée.

Règle des projets standard : un élément vaut **4 M€ de moins** que le projet standard qui le donne
(océan 18 → 14, forêt 23 → 19, température 14 → 10, cité 25 − 5 de production → 16, colonie 17 → 13).
Exception : le délégué (le lobby n'est pas un vrai projet standard), fixé à 4.

## 2. Ressources de carte (animaux, microbes, flotteurs…)

1. **La ressource reste sur la carte et donne des PV** : 1 ressource = 5 ÷ nombre de ressources pour 1 PV.
   Ex. 1 PV par animal : 1 animal = 5. 1 PV pour 3 microbes : 1 microbe = 1,67. Ces PV ne sont pas comptés une deuxième fois.
2. **La ressource reste sur la carte et sert à autre chose (cycle)** : gain du cycle complet ÷ nombre d'actions du cycle.
   Ex. 3 actions « +1 microbe » puis 1 action « retirez 3 microbes : +1 température » = 10 ÷ 4 = 2,5 par utilisation.
3. **La ressource est ajoutée sur une AUTRE carte** : valeur du meilleur usage officiel, ramenée par action.
   - Animal : 5 (Oiseaux, Poissons, Bétail : 1 PV par animal)
   - Microbe : 2 (valeur fixée par Julien le 18/12/2026, point 313 : entre le meilleur usage officiel, 3,33, et 1 PV pour 3 microbes, 1,67)
   - Flotteur : 2 (valeur fixée par Julien le 26/12/2026 ; avant : 3,5, Deuterium Export : 2 actions pour +1 production d'énergie, 7 ÷ 2)

## 3. Prix conseillé d'une carte verte ou rouge

Prix réel = coût imprimé + 3 M€ (achat de la carte).

**Coût conseillé = (PV + reste × (1 − réduction prérequis)) × (1 − réduction grosse carte) − 3**, arrondi à la fin.

La réduction du prérequis ne s'applique pas aux PV (mesuré : 34 % sur les cartes de production, 11 % sur les cartes surtout en PV).

### Affichage : blocs Coût et Gain

- **Coût** = coût imprimé + 3 (achat) + tout ce que la carte fait payer (pertes de production, PV négatifs, ressources dépensées).
- **Gain** = tout ce que la carte rapporte (ressources, productions, tuiles, PV, badges, action × utilisations), moins la réduction du prérequis et la réduction des grosses cartes.
- **Bilan** = gain − coût, puis le coût conseillé.

L'ancien coefficient « × 0,90 » est supprimé : mesuré à nouveau avec ces valeurs fixes sur 140 cartes officielles simples,
une carte typique coûte exactement sa valeur (rapport médian prix réel ÷ valeur = 1,00).

| Coût de la carte | Rapport médian mesuré |
|---|---|
| 0 à 9 (52 cartes) | 1,09 |
| 10 à 19 (54 cartes) | 1,00 |
| 20 à 29 (25 cartes) | 0,93 |
| 30 et plus (9 cartes) | 1,00 |

### Réduction des grosses cartes

| Coût de la carte | Réduction |
|---|---|
| 0 à 9 M€ | 0 % |
| 10 à 19 M€ | 5 % |
| 20 à 29 M€ | 10 % |
| 30 M€ et plus | 12 % |

### Réduction pour les prérequis (selon la quantité demandée)

**Pistes** : réduction = coefficient × avancement sur la piste (0 au départ, 1 au bout). Coefficients recalés sur la partie hors PV des cartes officielles.

| Prérequis minimum | Piste | Coefficient | Exemple |
|---|---|---|---|
| Température | −30 °C → +8 °C | 66 % | −10 °C : 34,7 % ; +4 °C : 59 % |
| Océans | 0 → 9 | 80 % | 3 océans : 26,7 % |
| Oxygène | 0 → 14 % | 50 % | 7 % : 25 % |
| Vénus | 0 → 30 % | 40 % | 14 % : 18,7 % |
| NT | 20 → 45 | 66 % | |
| Cités à soi | 0 → 4 | 66 % | |
| Cités en jeu (tous joueurs) | 0 → 12 | 66 % | |
| Colonies à soi | 0 → 3 | 66 % | |
| Colonies en jeu (tous joueurs) | 0 → 10 | 66 % | |

Si la quantité n'est pas lue, l'avancement compte pour 50 %.

**Badges** : nombre de cartes à jouer pour les avoir = nombre de badges ÷ part du badge dans le jeu
(Construction 23 %, Espace 21,2 %, Science 13,7 %, Terre 10,4 %, Énergie 8,2 %, Plante 7,6 %, Vénus 7,2 %, Lune 7,1 %, Cité 6,4 %,
Jovien 4,7 %, Microbe 4,6 %, Animal 3,3 %…).

Réduction continue (session 5, point 172) : **réduction = 10 % + 1,15 % × cartes à jouer, plafonnée à 60 %**.
Le prix bouge donc à chaque badge en plus (exemple Science 1 à 7 : 18, 27, 35, 44, 52, 60, 60 %).

**Alerte « hors des cartes officielles »** (point 173) : bandeau orange si un prérequis dépasse les maxima officiels
(badges : Science 7, Terre 4, Énergie 3, Vénus 3, Jovien 2 ; pistes « maximum » : température −20 °C, oxygène 4 %,
océans 3, Vénus 10 %, colonies 1). Un badge sans carte officielle est comparé à 7 badges Science (environ 51 cartes à jouer).

**Réductions fixes** : autre prérequis minimum 20 %, prérequis maximum 20 %.

**Parti au pouvoir (Turmoil)** (point 294, 18 décembre 2026) : **montant fixe de 4 M€** retiré de la valeur hors PV (et non plus 31 %). Mesures sur les cartes officielles Turmoil et Prélude 2 : décote de 2 à 5 M€, médiane environ 3,75, sans lien avec le coût de la carte. Plafond logique : 5 M€ (le prix d'un délégué pour remplir le prérequis).
Les effets sur les adversaires valent 0.

### Production « par … » (par badge, par cité…)

Valeur = valeur par unité × nombre. Un curseur change le nombre, et le site affiche **« Rentable à partir de X … »** : le plus petit nombre pour lequel le bilan est positif ou nul.

Verdict : écart de 1 M€ ou moins = équilibrée ; 2 à 3 = un peu chère ou un peu forte ; plus de 3 = trop chère ou trop forte.

## 4. Cartes à action : « Rentable au bout de X utilisations »

- Une utilisation = une activation de l'action (cycles ramenés par utilisation, voir section 2).
- X = (prix réel − valeur immédiate) ÷ gain par utilisation, arrondi au-dessus.
- Cible : 4 utilisations ; 3 avec un prérequis. Le verdict et l'écart sont toujours calculés à la cible (session 5, point 169).
- Le prérequis ne réduit que la valeur immédiate hors PV, jamais la valeur de l'action (sinon il serait compté deux fois).
- Point 285 (18 décembre 2026) : la **réduction des grosses cartes** s'applique aussi aux cartes à action, sur toute la valeur (immédiate + action), selon le coût imprimé. Elle s'affiche en ligne séparée dans « Réductions » (% et M€).
- Un prérequis de parti (montant fixe) se retire de la valeur totale de la carte, action comprise.
- Plage officielle : les cartes à action sont rentables entre 2 et 6 utilisations ; le rappel ne s'affiche que hors de cette plage.
- Référence officielle : Pompage de l'Aquifère (coût 18, 8 M€ → 1 océan) = 4 utilisations.
- **« Tester avec : ◀ n ▶ utilisations »** : sert seulement à tester, le verdict reste celui de la cible.
- **Valeur demandée à l'action** : si on enlève tout le reste de la carte, l'action doit rapporter (prix réel − valeur immédiate) ÷ cible par utilisation. Quand Claude n'est pas sûr de son estimation, le site le signale et demande si c'est cohérent.
- **Alerte de grosse variance** : affichée si, avec 2 utilisations de moins et 2 de plus, la carte passe de « pas rentable » (bilan négatif) à « très rentable » (bilan au-dessus de la moitié de son prix).

## 5. Préludes

Valeur totale visée : **23 M€** (médiane des Préludes officiels). Décisions de Julien, 13 décembre 2026 (lot B, point 60) :

- **Sur un Prélude, 1 PV vaut 2,5 M€** (le PV d'un tout début de partie vaut peu). Cela vaut pour les PV imprimés et pour la part PV d'un NT ou d'un cran de paramètre global (température, oxygène, Vénus, océan, forêt) : un NT ou un cran vaut 10 − 5 + 2,5 = **7,5 M€**.
- **Fourchette : 18 à 28 M€** (mesurée sur 45 Préludes officiels avec le PV à 2,5 : 10 % sous 17,5, médiane 23, 10 % au-dessus de 28).
- Verdict : moins de 18 = « Prélude beaucoup trop faible » (grosse alerte rouge) ; 18 à 20 = un peu faible ; 21 à 25 = équilibré ; 23 pile = « Équilibre parfait » ; 26 à 28 = un peu fort ; plus de 28 = « Prélude beaucoup trop fort » (grosse alerte rouge).
- Effet ou action d'un Prélude (cadres EFFET / ACTION) : gain par utilisation × 8 utilisations (toute la partie), curseur pour tester.
- Pas de réduction de prérequis (aucun Prélude officiel n'en a).

## 6. Corporations

Valeur totale visée : **65 M€, tout compris** (Merger : prélude 23 + 42 payés) = M€ de départ + ressources + productions + badges + effet ou action (gain × 8 utilisations, curseur pour tester).
Le détail s'affiche en deux sous-totaux : « départ » puis « effet / action ».
Équilibrée de 60 à 70 ; un peu forte ou faible jusqu'à ±10 ; trop forte ou trop faible au-delà.
Le site affiche la valeur que l'effet doit avoir pour atteindre 65 M€, et le nombre d'utilisations pour y arriver.

## Sources

- Tableau de valeurs de Julien (valeurs-julien.pdf) et décisions prises avec lui le 9 décembre 2026
- Mesures sur les cartes officielles : projet open source terraforming-mars (github.com/terraforming-mars/terraforming-mars, GPL-3.0)
- Analyse coût-bénéfice de TM : https://indianascones.github.io/Terraforming-Mars-cost-benefit-analysis/Terraforming_Mars_cost_benefit_codeless.html
- Valeur des ressources : http://gamesstrategyandtactics.blogspot.com/2018/12/terraforming-mars-valuing-resources.html
