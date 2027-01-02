# Histoire des lots

Ce que chaque lot a ajouté au code, dans l'ordre où `js/LISEZMOI.md` l'a reçu (rangé ici le 31 décembre 2026, audit A7, sans rien réécrire).
À consulter par numéro de point ou par nom de fonction, pas à lire en entier. Le mode d'emploi court est `js/LISEZMOI.md`.

## Fichiers RAW : versions du format et champs facultatifs, lot par lot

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


## Suite des lots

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


## Points 751 à 767 et audit A1 à A4, A6 à A8 (31 décembre 2026)

`FORMAT_RAW` inchangé, aucun champ neuf dans les RAW, aucune clé d'élément touchée.

**751, 765, charte** : `TMCharte.ORIGINE` reçoit la règle de l'article (« Le Monolithe »), le nouveau « Début de partie » et la règle des couleurs. `TMCharte.MAJ` + `TMCharte.mettreAJour()` (appelée au chargement, clé `tm_charte_v`) portent ces règles dans une charte déjà modifiée par l'auteur, une seule fois, sans toucher au reste de son texte. `REGLE_ARTICLE` n'existe plus ; `sansArticle()` ne retire plus rien.
**765, couleurs** : `TMCouleurs` (`outils.js`) retient la couleur dominante des dernières images dessinées (`tm_couleurs_recentes`, mesurée sur l'image reçue) et écrit la consigne de variété (`consigne(nb)`) pour les idées d'images, l'optimisation et le générateur ; `ART_RULES` interdit le voile orangé.
**752 à 754, pouces** : `TMPouces.gouts(quoi, carte)` = titres et ambiances aimés ou refusés sur les AUTRES cartes, donnés comme exemples de goût (jamais à recopier), ajoutés par `consigne()`. L'Atelier d'images envoie `TMPouces.consigne(['i'])` et tire ses styles par `TMPouces.auHasard`. Un pouce d'image garde l'état du style juste avant lui (`p`) ; `oublier()` le rend quand le pouce est retiré, quel que soit l'ordre.
**756** : `note()` (`serie-conseils.js`) ne plafonne plus à 4 pour une carte morte ; `analyse-serie.js` calcule la note sur les cartes jouables (`noteJouable`, `preparerBandeau`) et montre l'alerte orange, avec « Ignorer », « Tout ignorer » et « Rétablir » (`TMIgnore`).
**759, 760, lecture des séries** : `ressourcesEtPioche()` compte dans « ressources » un gain fait par une action ou un effet et une ressource posée sur une carte ; une carte « révéler et défausser » ou « reprendre en main » n'est pas une pioche ; un paramètre, le NT ou une tuile gagnés par une action comptent dans leur case ; une ressource retirée n'est pas une ressource posée. Côté base officielle (`tests/outils/reference-serie.js`), les cases « ressources », « production » et « paramètres » suivent ce que la base lit elle-même ailleurs (pose, pioche, production nette, crans). Essai permanent : `tests/outils/fiche-officielle.js` construit chaque carte officielle sur le site, `officielles-relues-1` à `4` comparent case par case ; la liste des écarts doit rester vide.
**761** : `ergo/icones-texte.js` (voir le tableau de `LISEZMOI.md`). Liste « Icônes et texte différents » dans « Analyser la série » (`out.alertesIT`).
**762** : `special_tile` et `any_tile` valent 3 (`equilibrage.js`, `equilibrage/bareme.md`).
**763, 764** (`zone-rapide.js`) : la liste ouverte à droite de la carte ne se ferme plus quand on pose une proposition ; sous chaque brouillon d'image, `ameliorer()` (`data-zr="aff-prop"` payant, `ech-prop` gratuit) ; `affinerProposition(it, q, remplace)` et `echangerBrouillon(i)` (`aide-ecriture.js`).
**766** : micros `#crq-msg-mic`, `#crq-nom-mic` (croquis), `#sg-theme-mic` (thème d'une série), `data-charte-mic` (« Ma charte »).
**767** (`ergo/quantites-production.js`) : `MOINS_COURT` et `signeCourt()` : un « − » suivi d'un chiffre devant une icône est court, épais et proche du chiffre. Dessin seulement ; la largeur du calque est recalculée à l'ouverture, centre conservé (`_sg2`). `reconnaissance-image.js` lit l'ancien et le nouveau trait.
**Audit** : A2 `resetProject()` vide les cases de `userImageList` (jamais retirées : un numéro d'image n'est pas réutilisé) ; A3 `TMMemoire.proteger()` (`navigator.storage.persist()`) et ligne dans Paramètres ; A4 garde dans `changeN` ; A6 `tri.png`, deux pictogrammes et 11 fonctions jamais appelées retirés (les 5 images de `productionboxes/` gardées, dans le doute) ; A7 ce fichier ; A8 `tests/outils/serveur.js` sert les fichiers de mémoire.
**Essais** : `tests/scenarios/128-retours-751.js`.


## Points 768 à 786 (1er janvier 2027)

`FORMAT_RAW` inchangé, aucune clé d'élément renommée ni retirée. Champs FACULTATIFS nouveaux dans un RAW : `_sm.seul` (badge seul dans une boîte de production, 774), `_rowA` sur une 2e flèche ou un 2e « : » d'une ligne du haut (772), `_yAuto` sur le titre (781). Un ancien RAW s'ouvre comme avant.

**778, cause trouvée** : `userImageLoaded` (`editeur/images-polices.js`) dessinait le RAW sur le canevas de la carte puis le relisait 50 ms plus tard ; un autre dessin entre les deux rendait la lecture fausse, sans message, et `construire` (`series.js`) écrivait quand même le numéro de la carte sur celle restée à l'écran. Le RAW est maintenant lu sur un canevas à lui, tout de suite. `construire` vérifie que la carte ouverte est bien la sienne (sinon erreur, nouvel essai, jamais d'écriture) ; `mes-cartes.js` prend le numéro dans l'en-tête du RAW qu'il écrit. `TMSeries.memesNumeros(liste)` : deux cartes au même numéro sont signalées dans `#serie-trous` et par un message.
**773** : `classer` (`series.js`) lit l'en-tête du fichier (`TMComparaison.lireRaw`) ; avec « à la suite », un RAW ou une image exportée qui porte un numéro le garde s'il est libre (`numGarde`), sinon va au bout de la série. Le nom du fichier sert de secours (`TMNum.depuisNom`).
**772, 774, import** (`generateur-construction.js`) : `tokens()` : un « + » ou un « − » vaut pour toutes les icônes suivantes dans une boîte de production, pour les icônes identiques ailleurs (`herite`) ; un nombre écrit APRÈS son icône lui est rendu (`apres()`) ; « +1 » dans une valeur garde son « + » ; `plusDevant()` garde un « + » imprimé hors boîte. `lien2()` ajoute une 2e flèche ou un 2e « : » à une ligne du haut (`_rowA` = l'ancre de la ligne ; `isLien2`, `description-auto.js` ; taille dans `asterisque-modes.js`) ; `rowKind` : le premier des deux symboles décide du genre de la ligne. `grouperGains` (`import.js`) ne fusionne plus deux rangées de la zone d'effet. Badge seul dans une boîte de production : pas de « / » (`_sm.seul`, `quantites-production.js`).
**775** : fiche `tiles/sp_nuclear_zone_brune` (variante du jeu de base ; la rouge `tiles/sp_nuclear_zone` ne change pas).
**768, 770, 776, Analyser la série** (`serie-conseils.js`, `analyse-serie.js`, `tests/outils/reference-serie.js`) : bloc `role` « Rôle des badges » (`rb:<badge>` : part des cartes du badge qui tiennent son rôle officiel, `ROLES` ; jamais « trop » ; un clic montre les cartes hors rôle, `horsRole`) ; `ee:ratio` = production d'énergie donnée pour 1 énergie consommée (production retirée + énergies dépensées par une action, `energieAction`, une utilisation par génération ; « X énergies » non compté), avec `ee:retiree` et `ee:action` en information (`role: 'discret'`) ; `es:espace` = événements avec un badge Espace, `es:terre` et `es:seul` en information. Statistique « quotient » généralisée : `moyenne` = numérateur, `den` = dénominateur, unité `ratio` ; tolérance large du ratio d'énergie (`ENERGIE_TOL` = 12 énergies, réglée pour que la note de tirages de cartes officielles ne baisse presque pas). La base officielle compte `ENERGIE_ACTION` (8 cartes, dont l'Usine électrolytique) ; anciens chiffres de référence inchangés.
**777, 779, 780, charte** : quatre règles de plus dans `TMCharte.ORIGINE.image` et `TMCharte.MAJ` (version 2). `TMCorrections` (`outils.js`, `tm_corrections_image`) : une correction écrite dans « Modifier l'illustration » est notée ; elle est « gardée » quand la carte est validée avec l'image corrigée (`tm-carte-validee`) ; dès que deux cartes en ont, `TMCharte.pour(['image', …])` les ajoute. Liste et croix dans « Ma charte » (`charte-page.js`).
**781** (`ergo/optimiser-place.js`, `E.placerTitre`) : hauteur la plus proche du centre du bandeau où le titre garde sa plus grande taille (`TITRE_GAIN` = demi-point ; `TITRE_MONTE`, `TITRE_DESCEND`). Un titre déplacé à la main depuis (`t.y !== t._yAuto`) ne bouge plus. Rien ne tourne à l'ouverture d'une carte.
**782** : `useImage` (`aide-ecriture.js`) note le cadrage et la lumière de l'image qui quitte la carte (`CADRAGES`, par identifiant d'image, le temps de la page) et les rend à celle qui revient ; `opts.cadrageDonne` = cadrage réglé par l'appelant (Atelier). `paire()` (`zone-rapide.js`) : brouillon et version finie côte à côte, dans la liste « Illustrations » et dans le bloc de l'image.
**783** (`journal-apprentissage.js`) : `estIllustration()` reconnaît l'image gardée sans le champ `_art`.
**784** (`zone-rapide.js`, `caserTexte()`) : liste ouverte, le bloc du texte sélectionné reste visible, à droite de la liste (`PLACE_TEXTE` px libres) ou dessous.
**785** : `affinerGalerie(id)` et `data-gal-aff` (« Toutes mes images ») ; `.zr-hors` : « Améliorer cette image » quand l'image de la carte n'est plus dans la liste ouverte.
**786** (`ergo/pose-et-presets.js`) : `tailleOfficielle(layer)` : une icône lâchée hors de toute zone (`afterDrop`, centre gardé) ou posée aimant coupé (`magnetPlace`) prend sa taille imprimée officielle (78 et non 92). Une icône rangée dans une boîte de production, une ligne du haut, le prérequis ou la pastille des PV garde la taille de sa zone.
**Essais** : `tests/scenarios/129-retours-768.js`.


## Points 787, 788, 790, 791, 793 à 798 et 800 (1er janvier 2027)

`FORMAT_RAW` inchangé, aucune clé d'élément renommée ni retirée. Champs FACULTATIFS nouveaux dans un RAW : `_al = "c"` sur une boîte de production (788), `w` et `t` sur les signes de `box._deco` (787), `_regle = { h, ls, al }` sur la description (794), `_large` sur le calque d'illustration (800), `_cale` sur un texte d'effet calé à l'import (796). Un ancien RAW s'ouvre comme avant, sauf ses signes en boîte, redessinés une fois (voulu, voir 787).

**787, signes** (`ergo/quantites-production.js`) : `SIGNE_DIM` donne longueur et épaisseur en part du côté de l'icône : « − » 0,20 / 0,08 ; « + » 0,34 / 0,08 ; boîte qui contient un « − » ET un « + » : les deux 0,34 / 0,085 (`mixte`). Écart signe → icône `SIGN_GAP` = 0,10 ; signe collé à son chiffre (`SIGNE_COLLE`), en boîte aussi. Même longueur avec ou sans chiffre. Dans `arrangeProd` : `ecart()`, `avantIcone()`, `signe()` ; quand une seule des lignes signées porte un chiffre, un élément `pad` de la largeur du chiffre met les icônes l'une sous l'autre, signes alignés à gauche (jamais si cela élargit la boîte). Hors boîte, une icône à fond rouge garde son signe hors du liseré (`fondRouge`). Les signes d'une boîte sont GARDÉS dans le RAW (`box._deco`) : `E.signes787()` (appelée au chargement d'un projet, `editeur/blocs-et-projets.js`) réarrange une seule fois les boîtes dont un signe n'a pas d'épaisseur `t` (= écrit avant ce lot), centre de la boîte gardé. Hors boîte, rien à convertir : le signe est redessiné à chaque fois. `reconnaissance-image.js` : vérifié, il lit les nouveaux signes sans changement (un signe DANS une boîte n'a jamais été lu sur une image).
**788** : `E.prodAlign(box)`, `E.prodAligner(box, "g" | "c")` ; champ `box._al` absent = à gauche. « Centré » centre chaque ligne, signe compris. Boutons `pm-al-g` / `pm-al-c` du bloc « Boîte de production » (`zone-rapide.js`).
**793, remplace le 781** (`ergo/optimiser-place.js`) : `E.placerTitre` ne cherche plus une hauteur : le titre est centré dans son bandeau (`TITRE_CENTRE` = 198, soit y = 221 : titre ENTIER centré, accents compris ; le centrage sur les seules capitales, simulé sur ses 41 cartes validées, tombait 3 à 4 px trop haut sur les titres accentués), puis il prend la plus grande taille qui tient (réglage général « Taille automatique du titre », qui évite aussi la case du coût ; s'il est coupé, `_ajustCadre`, sauf `_tailleForcee`). `TITRE_MONTE`, `TITRE_DESCEND`, `TITRE_GAIN` n'existent plus. `E.titreOuverture()` (appelée par `ouvrirCarte`, `mes-cartes.js`, pour une carte NON validée ; aussi quand une série est enregistrée en coulisses, pour que le fichier soit celui qu'on verrait en ouvrant la carte) ne recale qu'un titre resté à sa place d'office (y = 218, 221 ou `_yAuto`).
**794** (`ergo/texte-mise-en-page.js`) : `E.texteRegle(id, on)`, `E.texteRegleOn(layer)`, `E.texteRegleAuto()` ; `REGLE_STEPS` (35, 33, 31, 30) ; champ `_regle` (garde la taille, l'interligne et l'alignement d'avant pour les rendre). Majuscules, gras, centré, parenthèses retirées (remises quand on éteint). D'office à l'import d'une carte sans icône dans le corps ni ligne du haut, sauf si la description ne dit que le prérequis ou les PV (`import.js`, `finishCreate`). Bouton `regle` du bloc « Description ». `setFrame` (`ergo/base.js`), `centerFrameAt` et `refreshTexts` respectent `_regle`.
**795** (`ergo/asterisque-modes.js`, `E.layoutTopRows`) : mode `serre` essayé avant de couper la partie droite en deux lignes : écarts réduits (`SERRE_F`), astérisque logé dans la barre oblique qui suit, puis toutes les icônes de la rangée un peu plus petites, à taille égale (jusqu'à 0,8).
**796** : `E.boiteEtDescription()` (corps fait seulement de boîtes de production → boîte à côté de la description), `E.calerTextesEffet()` → `E.calerTexteEffet(t)` (largeur la plus étroite qui garde le nombre de lignes, centré ; pose le champ facultatif `_cale`, que `layoutTopRows` respecte ensuite), appelés à l'import seulement ; `shortOK` accepte jusqu'à 5 lignes quand le corps n'a que des boîtes. Le texte de description n'est PAS rééquilibré en largeur (choix du point 205, gardé). `E.lignesPosees(layer)`, `E.largeurTexte(layer, t)` (`ergo/base.js`).
**797** (`ergo/asterisque-modes.js`) : `AST_GAP` = −1 ; `astCoin(t)` + `AST_TUILE` : sur une tuile à six côtés, l'astérisque se loge dans le coin en haut à droite. Vaut partout (création, import, cartes rouvertes : un astérisque lié se rapproche à l'ouverture).
**798** : `mots-colles.js` (voir `LISEZMOI.md`). `drawProject` (`editeur/rendu.js`) appelle `TMMots.apresDessin()` hors export (`TM_CLEAN`). Jamais le titre, jamais un nom propre ni un mot du jeu (`MOTS_JEU`). Piège : un test de bit doit s'écrire `(h | 1) >>> 0` (sans quoi un mot sur deux est « inconnu »).
**790** (`aide-ecriture.js`, `suivreConsigne(nb)`) : avec une consigne écrite, `ideesStyles` ne demande plus « 4 idées VRAIMENT différentes » ni d'éviter les idées déjà proposées : les 4 images montrent ce que la consigne demande, seuls le cadrage, le moment et le style changent. Même règle dans l'Atelier (`ideesVariees`, quand « Ce que tu veux voir » est rempli).
**791** (`outils.js`) : la règle « sur 4 images, 4 couleurs dominantes différentes » devient « couleurs naturelles, au moins trois teintes par image, sujet d'une autre teinte que le fond » (`TMCharte.ORIGINE.image`, `TMCouleurs.consigne`) ; « idée forte et directe », la métaphore devient l'exception. `TMCharte.MAJ` version 3, avec `ancien` : une règle que l'auteur a réécrite lui-même n'est pas touchée.
**800** (`aide-ecriture.js`) : `artCompo(tpl, classique)` demande une scène plus large que la fenêtre, sujet à 40-45 % de la hauteur (`MARQUE_LARGE`) ; `drawOne0` note l'image reçue (`noterLarge`, `largeDe`), `useImage` écrit `_large` (= `ZOOM_LARGE`, 1,43) sur le calque et `finitions-image.js` (`large(l)`) la pose agrandie : environ 15 % dépasse de chaque côté, le sujet garde sa taille. Le cadrage neutre d'une telle image dans l'Atelier est ce zoom (`cadree`, `cad()`). Une retouche de l'Atelier partie de l'image entière garde la marque (`editer`). Pas de scène large pour : Préludes, corporations, cartes de série dessinées en coulisses (`artRules(tpl, true)`, `serie-generation.js`), images d'avant (pas de champ = posées comme avant).
**Essais** : `tests/scenarios/130-retours-787.js` ; témoin `tests/fichiers/projet-signes-centre-texte-de-regle.png`.


## Points 801, 803 à 810 et 812 (2 janvier 2027)

`FORMAT_RAW` inchangé, aucune clé d'élément renommée ni retirée. Champs FACULTATIFS nouveaux dans un RAW : `_tailleMain` sur la description ou un texte d'effet (812), `_regle` désormais possible aussi sur un texte d'effet (809), `_rangF` (810), `_office` (806) et `_caleTout` (805) sur le fond de carte. Fiche de « Mes cartes » : `main = 1` (la carte a été modifiée dans l'éditeur). Un ancien RAW s'ouvre comme avant ; seule différence voulue : un astérisque lié se place un peu plus loin (808).

**801** (`journal-histoire.js`, `bilan`) : l'image déposée par l'auteur (`origineImage` : « fichier … mis par Julien ») qui est sur la carte validée est ajoutée au « sort de chaque proposition » : « gardée sur la carte validée (déposée par Julien) », champ `deposee`. Elle ne compte pas dans « images dessinées / gardées » (propositions du site) : ligne à part dans `RESUME.txt`.
**803, retouche du 793** (`ergo/optimiser-place.js`, `E.placerTitre`) : carte bleue dont le titre porte un accent (`titreAccent`, cédille exclue) : `TITRE_MONTE_ACCENT` = 4 px plus haut que 221. Titre sans accent que la case du coût ou un badge fait rétrécir à 221 : essayé de 1 à `TITRE_DESCEND` = 5 px plus bas, gardé à la première hauteur qui donne la plus grande taille, seulement si elle est plus grande. Les autres : 221. Toujours rien pour un titre déplacé à la main (`t.y !== t._yAuto`). Pas recalculé pendant qu'on tape un titre : à l'ouverture, à l'import et par « Optimiser la place ».
**804, corrige le 796** : corps fait seulement de boîtes de production : toutes d'une ligne (`_nLines < 2`) → boîte centrée au-dessus de la description ; sinon à gauche de la description. Natif : `boiteDessus` dans `E.boiteEtDescription` (`ergo/texte-mise-en-page.js`) ; « Optimiser la place » : `placerBas` met un malus de 1000 sur l'autre famille de dispositions (`mD`, `mC`), qui reste dans les flèches ◀ ▶. Faute de place dessous, la boîte reste à côté.
**805, remplace le choix « description non rééquilibrée » du 796** : `resserrerLignes(t, min)` (`ergo/texte-mise-en-page.js`) : largeur la plus étroite (pas de 12) qui garde le nombre de lignes, centre inchangé. Appelée par `balanceCentered` (toute description centrée sans cadre à la main, carte verticale, hors texte d'exemple : `texteDAttente`), par `E.calerTexteEffet(t, true)` depuis `E.layoutTopRows` (texte d'effet centré ; seulement sur une carte née, lue ou rangée d'office depuis ce lot : champ facultatif `_caleTout` sur le fond, `E.calerTout()` ; une carte plus ancienne se rouvre telle quelle), et par `affiner(d, R)` dans « Optimiser la place ». Trois garde-fous : jamais un `_frame` réglé à la main ; `putDesc` et `layoutTopRows` comparent les lignes RÉELLES (`E.lignesReelles`, le texte peut contourner un rond de PV) et rendent la largeur entière si le resserrage coûte une ligne ; `wrapLines` (`ergo/base.js`) rend sa largeur d'avant à un texte resserré dont le contenu a changé sans remise en page (marque `_serre`, non énumérable, jamais dans le RAW). Préludes et corporations : inchangés.
**806** (`mes-cartes.js`, `ergo/optimiser-place.js`) : `ouvrirCarte` applique `E.officeOuverture()` à la première vraie ouverture d'une carte `jamaisRetouchee(rec)` : ni validée, ni `main`, ni en attente ; sa fiche du journal d'apprentissage (`ficheJournal`, lecture seule de `tm_apprentissage`) n'a ni validation ni 5 s de travail (`TRAVAIL_MIN`) ; sans fiche, carte créée après le 26/12/2026 (`JOURNAL_NE`, naissance du journal) ; journal illisible : rien. Jamais en coulisses (`opts.fiche`, `fidele`, `sansOffice`, `garderCourante`). `officeOuverture` range la carte avec le moteur qui l'avait rangée : carte optimisée (`_place`) → `E.optimiserPlace` à la même disposition (variante 0 si le corps ne porte que des boîtes : règle du 804) ; sinon `texteRegleAuto` / `boiteEtDescription` / `autoDescription`, `layoutTopRows`, `titreOuverture`. `_office = 1` est posé AVANT l'étape d'Annuler : un seul Ctrl+Z rend la carte d'avant, et rien ne recommence. La carte rangée est enregistrée tout de suite, sans `main`.
**807, modifie le choix du 601** (`aide-ecriture.js`) : `cadrageMain(l)` : l'illustration n'est plus là où le site l'a posée (`_cadreAuto`, `_sujetPos`). Dans ce cas `affinerProposition` donne à la version finie le cadrage du brouillon (`n.cad`), et `useImage` ne la recadre pas. Sinon place d'office, comme avant.
**808, retouche du 797** (`ergo/asterisque-modes.js`) : `AST_GAP` −1 → 5, `AST_UP` 4 → 9, `AST_TUILE.y` 0,05 → 0,01 (tuile : 6 px plus à droite, hauteur inchangée, ses gestes sur les tuiles ne montaient pas).
**809** : `E.texteRegle(id, on)` accepte un texte d'action / d'effet : `layoutTopRows` essaie `REGLE_STEPS` puis la taille normale ; `majTexte` / `refreshTexts` (`ergo/entree-equilibrage.js`) gardent le texte sans parenthèses (« ACTION : … »). Bouton « Texte de règle » dans le bloc « Texte d'effet » (`zone-rapide.js`).
**810, méthode du 795** (`ergo/corps-pv-prerequis.js`, `relayoutAuto`) : une rangée du corps qui se couperait en deux (disposition centrée d'office seulement : ni « à gauche », ni « une seule ligne », ni colonne, ni trio de tuiles) est d'abord resserrée (`serreK` dans `gapBetween` : 0,8 puis 0,55), puis toutes ses icônes réduites à la même taille (0,95 à 0,8 ; `base._rangF`, lu par `bodyF()`, effacé par `applyBodyF`). Si rien ne suffit : deux lignes comme avant.
**812, remplace la règle « toujours 28 » du 205** (`ergo/base.js`) : `E.tailleMain(l)`, `E.tailleVoulue(l)`, `E.noterTailleMain(l)` (appelée par `updateValue`, `editeur/parametres.js`), `E.poserTailleMain(id, h)`. `setFrame`, `fitFrame`, `autoDescription`, `boiteEtDescription`, `layoutTopRows`, `centerFrameAt`, `ecrire` partent de la taille voulue (les réductions de dernier recours partent d'elle). Une taille au-dessus de 28 trouvée dans un ancien fichier compte comme choisie à la main. Boutons « − », « + » et « Taille par défaut (28) » dans les blocs « Description » et « Texte d'effet » (`zone-rapide.js`).
**Essais** : `tests/scenarios/131-retours-801.js` ; témoin `tests/fichiers/projet-taille-main-regle-effet-office.png`.


## Points 813 à 817 (2 janvier 2027)

`FORMAT_RAW` inchangé, aucune clé d'élément renommée ni retirée. Champ FACULTATIF nouveau en tête d'un RAW : `rectifiee: true` (813), absent = éteint. Nouvelle clé d'élément : `icons_extensions/25_V2` (814). Nouvelle clé du barème : `card_look` (816).

**813** (`numerotation.js`) : bouton on / off `#num-rectifiee` (« Carte rectifiée », classe `btn-bascule`) à droite du champ « Numéro de la carte ». `carte.rectifiee`, écrit par `tete()`, relu par `depuisSauvegarde` (`tete.rectifiee === true`), éteint par `nouvelleCarte` (donc aussi par « Dupliquer pour la carte suivante »). `TMNum.changeRectifiee(on)` redessine et enregistre ; `TMNum.mention(modèle)` donne `{ texte, taille, x, y }` ou `null`. Dessin dans `dessiner(ctx)` (donc à l'écran, dans l'image exportée et dans les vignettes) : « CARTE RECTIFIÉE », Pagella 17, `#353535` à 47 %, alignée à droite 8 px avant la case, à mi-hauteur de la case (placement A choisi par Julien). Cartes bleues (`MENTION_BLEUE`) : taille 14 et 7 px plus bas, sinon la bande courbe touche le début de la mention. Elle suit `caseRect` (hauteur d'image réglée, Prélude). Pas de case sur une corporation : pas de mention. Sans numéro : la mention reste, à côté de la case vide. Pièges : les appels qui ne passent qu'une partie de la tête à `depuisSauvegarde` éteindraient le bouton : `series.js` (numéro repris du nom du fichier) repasse `rectifiee`, et `resume` de `mes-cartes.js` (carte renumérotée par un autre onglet) le lit aussi.
**814** (`catalogue.js`) : `icons_extensions/25_V2`, « V2 (carte rééquilibrée) », hexagone noir à contour doré, image 160 x 160 tirée de `tier-list/icone-extension-V2-noir-or.png`. Rangée après « J (série perso) » ; mêmes règles que les autres icônes d'extension (`ergo/extensions.js`), sans groupe de variantes.
**815** (`numerotation.js`, `series.js`) : `tiret(serie)` = « - » quand la série finit par un chiffre : `codePour('V2', 70)` = « V2-070 » (fichiers `CARTE_V2-070_Titre`, `RAW_V2-070_Titre`, et partout où le code s'affiche : bande, « Mes cartes », Excel, copies datées). Les autres séries ne changent pas. `depuisNom` lit d'abord « série finissant par un chiffre + tiret + numéro », puis l'ancienne forme (une série nettoyée ne contient jamais de tiret). `plusGrandNumero` cherche avec le tiret. `TMSeries.numeroDe(nom, lettre, serie)` : pour une série qui finit par un chiffre, lit « V2-070 », « V2 12 », et l'ancien nom collé « V2070 » (exactement 3 chiffres) = 70. Limite : `depuisNom` seul (sans connaître la série) lit toujours un ancien « CARTE_V2070_ » comme série V, carte 2070.
**816 et 817** (`equilibrage.js`, `B_DEFAULT`, `equilibrage/bareme.md`) : `card` 2 → 4 ; `card_look` 2 (nouveau : carte regardée que l'on peut acheter ; aucune icône du site ne la pose, elle sert à l'avis de Claude : consigne « CARTES PIOCHÉES » et clés d'une action) ; `card_targeted` 2,5 → 5 ; `card_choice` 4 → 6 ; `card_swap` 1 → 3. Valeurs fixes. Une valeur réglée à la main dans le navigateur reste prioritaire.
**Essais** : `tests/scenarios/132-retours-813.js` ; témoin `tests/fichiers/projet-carte-rectifiee-icone-v2.png`.
