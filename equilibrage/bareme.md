# Barème d'équilibrage (version 2, 9 décembre 2026)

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
| Tuile spéciale | 4 | |
| Colonie | 13 | projet standard 17 moins 4 |
| Flotte marchande | 5 | |
| Commencez gratuitement (colonies) | 7 | |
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
| 1 carte piochée | 2 | moyenne entre garder (3) et vendre (1) |
| 1 PV | 5 | |
| -1 PV | -5 | |
| Badge Science | 5 | |
| Badge Jovien | 2 | |
| Badge Joker | 7 | |
| Badge Événement | 0 | |
| Autre badge | 1 | |
| 1 PV par badge Jovien | 15 | |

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
   - Microbe : 3,33 (Bactéries Productrices de GES : 3 actions pour +1 température, 10 ÷ 3)
   - Flotteur : 3,5 (Deuterium Export : 2 actions pour +1 production d'énergie, 7 ÷ 2)

## 3. Prix conseillé d'une carte verte ou rouge

Prix réel = coût imprimé + 3 M€ (achat de la carte).

**Coût conseillé = valeur × (1 − réduction grosse carte) × (1 − réduction prérequis) − 3**, arrondi à la fin.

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

### Réduction pour les prérequis (mesurée sur les cartes officielles)

| Type de prérequis | Réduction |
|---|---|
| Température minimum | 35 % |
| Oxygène minimum | 30 % |
| NT minimum | 30 % |
| Badges minimum | 25 % |
| Autre prérequis minimum | 20 % |
| Océans minimum | 15 % |
| Vénus minimum | 10 % |
| Prérequis maximum (à jouer tôt) | 15 % |

Verdict : écart de 1 M€ ou moins = équilibrée ; 2 à 3 = un peu chère ou un peu forte ; plus de 3 = trop chère ou trop forte.

## 4. Cartes à action : « Rentable au bout de X utilisations »

- Une utilisation = une activation de l'action (cycles ramenés par utilisation, voir section 2).
- X = (prix réel − valeur immédiate) ÷ gain par utilisation, arrondi au-dessus.
- Cible : 4 utilisations (équilibrée de 3 à 5) ; 3 avec un prérequis (équilibrée de 2 à 4).
- Référence officielle : Pompage de l'Aquifère (coût 18, 8 M€ → 1 océan) = 4 utilisations.
- **Curseur « nombre d'utilisations »** : part de l'estimation de Claude ; le bilan de la partie (valeur immédiate + gain × utilisations − prix réel) change en direct.
- **Alerte de grosse variance** : affichée si, avec 2 utilisations de moins et 2 de plus, la carte passe de « pas rentable » (bilan négatif) à « très rentable » (bilan au-dessus de la moitié de son prix).

## 5. Préludes

Valeur totale visée : **23 M€**. Équilibré de 21 à 28, un peu faible ou fort au-delà, faible sous 18, trop fort au-dessus de 30.

## 6. Corporations

Valeur totale visée : **60 M€** = M€ de départ + ressources + productions + badges + effet (gain × utilisations, avec le curseur).
Équilibrée de 55 à 65.

## Sources

- Tableau de valeurs de Julien (valeurs-julien.pdf) et décisions prises avec lui le 9 décembre 2026
- Mesures sur les cartes officielles : projet open source terraforming-mars (github.com/terraforming-mars/terraforming-mars, GPL-3.0)
- Analyse coût-bénéfice de TM : https://indianascones.github.io/Terraforming-Mars-cost-benefit-analysis/Terraforming_Mars_cost_benefit_codeless.html
- Valeur des ressources : http://gamesstrategyandtactics.blogspot.com/2018/12/terraforming-mars-valuing-resources.html
