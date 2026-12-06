# Barème d'équilibrage (version 1, 6 décembre 2026)

Ce document est la base de calcul pour le bouton « Équilibrage de la carte » et le générateur.
Chaque valeur a une fourchette : la borne basse et la borne haute viennent du tableau de Julien et des sources en ligne.
Si un élément de la carte n'est pas dans ce barème, l'équilibrage affiche : « ⚠️ cet élément n'est pas dans la base, valeur estimée par Claude, attention ».

## 1. Valeurs de base (en M€)

| Élément | Julien | Fourchette |
|---|---|---|
| 1 cran de température / oxygène / Vénus | 10 | 10 à 12 |
| 1 NT | 10 | 10 à 11 |
| Tuile océan | 14 | 14 à 15 |
| Tuile forêt | 19 | 19 à 20 |
| Tuile cité | 16 | 16 à 21 |
| Cité dans l'espace | 5 à 8 | 5 à 8 |
| Placement de tuile spéciale | 4 | 4 |
| Production M€ | 5 | 4,5 à 5 |
| Production énergie | 7 | 7 |
| Production chaleur | 6 | 4 à 6 |
| Production plante | 10 | 8 à 10 |
| Production acier | 8 | 7 à 8 |
| Production titane | 10 | 10 à 12 |
| 1 PV | 5 | 2 (début) à 8 (fin) |
| -1 PV | -5 | -5 |
| 1 plante | 2 | 2 à 2,9 |
| 1 acier | 2 | 2 |
| 1 titane | 3 | 3 |
| 1 énergie | 1 à 2 | 1 à 2 |
| 1 chaleur | 1 | 1 à 1,75 |
| 1 carte piochée | 2 | 2 à 4 (carte utile 3, carte inutile 1) |
| Badge science | 4 à 5 | 4 à 5 |
| Badge jovien | 2 | 2 |
| 1 PV par badge jovien | 15 | 15 |
| Badge joker | 7 | 7 |
| Autre badge | 1 | 1 |
| 1 animal | 2,5 à 5 | 2,5 à 5 |
| 1 microbe | 1 à 2,5 | 1 à 2,5 |
| Commencez gratuitement (colonies) | 7 | 7 |
| Placer une colonie | 11 à 15 | 11 à 15 |
| Flotte marchande | 5 | 5 |
| Délégué | 3 à 5 | 3 à 5 (le lobby coûte 5) |
| Corporation | environ 60 au départ | |

Valeur tirée d'un projet standard = prix du projet moins 3 à 4 M€ (le prix d'achat d'une carte).

## 2. Prix réel d'une carte

Prix réel = coût imprimé + 3 M€ (achat de la carte).

## 3. Calibrage mesuré sur les cartes officielles

Mesure faite sur 142 cartes officielles « simples » (sans action ni effet permanent), toutes extensions.
Détail : cartes-officielles-analyse.csv.

- Une carte officielle sans prérequis coûte en moyenne 90 % de sa valeur au barème.
  Prix réel conseillé ≈ valeur × 0,90.

### Décote des grosses cartes (en plus)

| Coût de la carte | Décote |
|---|---|
| 0 à 9 M€ | 0 % |
| 10 à 19 M€ | environ 5 à 6 % |
| 20 à 29 M€ | environ 10 à 11 % |
| 30 M€ et plus | environ 10 à 12 % (seulement 6 cartes mesurées) |

### Réduction pour les prérequis (en pourcentage)

Plus le prérequis est atteint tard dans la partie, plus la réduction est forte.

| Type de prérequis | Réduction mesurée |
|---|---|
| Température minimum | environ 35 % |
| Badges (ex. 3 science) | environ 25 % |
| Océans minimum | environ 15 % |
| Oxygène minimum | environ 30 % (3 cartes) |
| Prérequis maximum (à jouer tôt) | environ 15 à 20 %, jugé au cas par cas |
| Moyenne, tous prérequis minimum | environ 25 % |

Échantillons petits (3 à 21 cartes par type) : ce sont des ordres de grandeur.

Décidé avec Julien : on garde ces réductions des cartes officielles (pas le compromis de 15 à 25 %), même si certaines cartes fan sont plus généreuses.

## 4. Résultat affiché

Le bouton donne une fourchette de prix, le détail ligne par ligne, les éléments absents du barème, 2 ou 3 ajustements proposés et une comparaison avec des cartes officielles proches.

## 5. Préludes (mesuré sur 35 Préludes officiels simples)

Un Prélude n'a pas de coût : sa valeur totale au barème doit tomber dans la cible.

- Valeur médiane : 23 M€
- Fourchette normale : 21 à 28 M€
- En dessous de 18 M€ : Prélude faible. Au-dessus de 30 M€ : Prélude fort.

## 6. Corporations (mesuré sur 84 corporations officielles)

Paquet de départ = M€ de départ + productions + ressources + badges, calculés avec le barème.

- Paquet de départ médian : 48 M€ (fourchette normale 41 à 55 M€)
- Valeur totale visée : environ 60 M€ (la Corporation débutante, sans effet, vaut 62 M€ au barème)
- Valeur de l'effet ou de l'action de la corporation = 60 moins le paquet de départ, soit en général 5 à 20 M€
- Plus l'effet est puissant, plus le paquet de départ doit être petit (exemples : Polaris, Pristar, Odyssey vers 33 M€)

## 7. Cartes bleues : valeur d'une action ou d'un effet

Mesure : prix réel de la carte, corrigé du coefficient 0,90 et des prérequis, moins sa valeur immédiate.
Ce qui reste est ce que vaut l'action ou l'effet.

| Type | Valeur médiane | Fourchette normale |
|---|---|---|
| Action (ex. convertir une ressource) | 12 M€ | 9 à 17 M€ |
| Effet permanent déclenché | 9 M€ | 6 à 16 M€ |
| Réduction de coût sur des cartes | 8 M€ | très variable (0 à 16 M€) |
| 1 PV par animal (+1 animal par action) | 18 M€ | 16 à 21 M€ |
| 1 PV pour 2 animaux | 12 M€ | 12 à 18 M€ |
| 1 PV pour 2 microbes | environ 14 M€ | 10 à 17 M€ (3 cartes) |
| 1 PV pour 3 microbes | environ 10 M€ | 7 à 11 M€ (3 cartes) |
| 1 PV pour 4 microbes | environ 7 M€ | 1 carte |
| 1 PV pour 2 ou 3 flottants | environ 10 à 15 M€ | peu de cartes |

Ces chiffres sont des ordres de grandeur : chaque action est différente, Claude doit expliquer son estimation.

## 8. Cartes à action : « Rentable au bout de X utilisations » (décidé avec Julien)

- Une utilisation = une activation de l'action.
- Une action en plusieurs tours est ramenée à un gain par utilisation (ex. Asteroid Shunting : 6 M€ puis retrait gratuit pour 1 NT = +4 en 2 utilisations, soit +2 par utilisation).
- À rembourser = prix réel (coût + 3) moins la valeur immédiate (PV, badges, effets à la pose).
- X = à rembourser ÷ gain par utilisation, arrondi au-dessus.
- Hypothèse : ces cartes se jouent au tour 1 à 3, partie d'environ 10 générations, donc 7 à 9 utilisations possibles, dans la limite du plateau (9 océans, plafonds de température et d'oxygène).
- Une carte d'action doit devenir non rentable vers le milieu de la partie.
- Référence officielle : Pompage de l'Aquifère (coût 18, 8 M€ → 1 océan) = rentable au bout de 4 utilisations.
- Verdict : 3 à 5 utilisations = équilibrée ; 6 ou plus = trop chère ; 2 ou moins = trop forte.

## Sources

- Tableau de valeurs de Julien (valeurs-julien.pdf)
- Analyse coût-bénéfice de TM : https://indianascones.github.io/Terraforming-Mars-cost-benefit-analysis/Terraforming_Mars_cost_benefit_codeless.html
- Valeur des ressources, des productions et du PV : https://gamesstrategyandtactics.blogspot.com/2018/12/
- Fil Reddit « référence pour créer des cartes » : https://www.reddit.com/r/TerraformingMarsGame/comments/1l7wdo6/
- Liste des cartes officielles : projet open source terraforming-mars (github.com/terraforming-mars/terraforming-mars)
